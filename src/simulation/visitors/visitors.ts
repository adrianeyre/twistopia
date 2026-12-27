import { isAttraction, nameOf, ratingsOf } from '../building/objects.ts';
import type { Attraction, PlacedFacility, PlacedStall } from '../building/objects.ts';
import { pointOnLine } from '../building/layout.ts';
import type { Line } from '../building/layout.ts';
import { GATE_KEY } from '../building/paths.ts';
import { STEPS_PER_MONTH, STEPS_PER_SECOND, STEP_SECONDS } from '../calendar.ts';
import { facilityDefinition, stallDefinition } from '../content/catalogue.ts';
import type { Product } from '../content/schema.ts';
import { clearFacility, enterFacility } from '../facilities.ts';
import type { Service } from '../facilities.ts';
import { FAST_PASS, offerPass } from '../fast-pass.ts';
import { PARK_EDGE, TILE } from '../grid.ts';
import { binAt, isBinFull } from '../litter.ts';
import { post } from '../money.ts';
import { expectedWait, isQueueFull, joinQueue, rideWorth } from '../rides/operate.ts';
import { isWorking } from '../rides/reliability.ts';
import { EVENT_CROWD, eventAt } from '../seasons.ts';
import { AVATAR, buildingsOf, findObject, layoutOf, roll } from '../state.ts';
import type { ParkState } from '../state.ts';
import { isStallFull } from '../stalls.ts';
import type { Vector } from '../vector.ts';
import { WEATHER_SETTINGS, rideDemand, stallDemand, weatherNow } from '../weather.ts';
import { placeOnTile, sendBackToPath, visitorOf } from './crowd.ts';
import { CHOOSING, NEEDS, NEED_NAMES, fitFor, reliefFrom, within } from './needs.ts';
import { think } from './thoughts.ts';
import { fancyOf, hardinessOf, laneOf, moveTowards } from './visitor.ts';
import type { Visitor, VisitorGoal } from './visitor.ts';

/** The most Visitors in one park for now. The aim for version 1.0 is 2,000. */
export const MOST_VISITORS = 2_000;
/** Visits last between these times, in seconds at normal speed. */
const SHORTEST_VISIT = 240;
const LONGEST_VISIT = 600;
/** How long Visitors look around before choosing something to do, in seconds. */
const LOOK_AROUND = 6;
/** Roughly how long an empty park takes to fill, in seconds. */
const FILLING_TIME = 70;

/** How long Visitors carry their rubbish while they look for a bin, in seconds. */
const CARRY_RUBBISH = 25;

const seconds = (count: number) => Math.round(count * STEPS_PER_SECOND);

const outsideGate = (state: ParkState, id: number): Vector => {
  const gate = layoutOf(state).middleOf(GATE_KEY);
  return { x: gate.x + laneOf(id).x, y: 0, z: PARK_EDGE + TILE * 2.5 };
};

/** Creates a Visitor who is not yet in the park. */
export function createVisitor(state: ParkState): Visitor {
  const id = state.nextVisitor++;
  const start = outsideGate(state, id);
  const between = ({ least, most }: { readonly least: number; readonly most: number }) =>
    least + roll(state) * (most - least);
  const visitor: Visitor = {
    id,
    ...start,
    heading: 0,
    walked: 0,
    activity: 'arriving',
    goal: { kind: 'wander' },
    tile: GATE_KEY,
    previous: GATE_KEY,
    route: [placeOnTile(state, id, GATE_KEY)],
    money: 5_000 + Math.floor(roll(state) * 100) * 100,
    generosity: 0.75 + roll(state) * 0.65,
    pace: 1.25 + roll(state) * 0.55,
    goHomeAt: state.step + seconds(SHORTEST_VISIT + roll(state) * (LONGEST_VISIT - SHORTEST_VISIT)),
    chooseAt: state.step,
    lastRide: 0,
    happiness: NEEDS.arrivingHappiness,
    needs: {
      hunger: roll(state) * NEEDS.atGate.hunger,
      thirst: roll(state) * NEEDS.atGate.thirst,
      tiredness: roll(state) * NEEDS.atGate.tiredness,
      nausea: NEEDS.atGate.nausea,
      toilet: roll(state) * NEEDS.atGate.toilet,
    },
    thoughts: [],
    likes: between(CHOOSING.likes),
    tolerance: between(CHOOSING.tolerance),
    patience: between(CHOOSING.patience),
    waited: 0,
    entertainedAt: -STEPS_PER_MONTH,
    knowsPark: false,
    dropAt: null,
    carrying: null,
    keeps: {},
    fastPass: false,
    games: 0,
  };
  state.visitors.push(visitor);
  return visitor;
}

/** What a Visitor of average generosity pays to come in, given what there is to do. */
export function entryWorth(state: ParkState): number {
  return buildingsOf(state).reduce(
    (sum, object) =>
      isAttraction(object) && object.open ? sum + ratingsOf(object).excitement * 140 : sum,
    600,
  );
}

/** How many Visitors the park attracts. */
function popularity(state: ParkState): number {
  const wanted = buildingsOf(state).reduce((sum, object) => {
    if (isAttraction(object) && object.open) return sum + 16 + ratingsOf(object).excitement * 8;
    return object.kind === 'stall' && object.open ? sum + 8 : sum;
  }, 14);
  const crowd = eventAt(state.step, state.event) ? EVENT_CROWD : 1;
  return Math.min(MOST_VISITORS, wanted * crowd * WEATHER_SETTINGS.visitors[weatherNow(state)]);
}

export function welcomeVisitors(state: ParkState): void {
  if (!state.open) return;
  const wanted = popularity(state);
  if (state.visitors.length >= wanted) return;
  if (roll(state) < wanted / FILLING_TIME / STEPS_PER_SECOND) createVisitor(state);
}

function enter(state: ParkState, visitor: Visitor): void {
  const price = state.entryPrice;
  const tooDear = price > entryWorth(state) * visitor.generosity || price > visitor.money;
  if (!state.open || tooDear) {
    if (state.open) state.refusedEntry++;
    leave(state, visitor);
    return;
  }
  visitor.money -= price;
  post(state, 'entry', price);
  offerPass(state, visitor);
  visitor.activity = 'walking';
  visitor.chooseAt = state.step + seconds(roll(state) * LOOK_AROUND);
}

function leave(state: ParkState, visitor: Visitor): void {
  visitor.activity = 'departing';
  visitor.goal = { kind: 'home' };
  visitor.route = [outsideGate(state, visitor.id)];
}

interface Choice {
  readonly goal: VisitorGoal;
  readonly weight: number;
}

/** How many tiles away something is, or undefined if there is no way there. */
const tilesTo = (state: ParkState, visitor: Visitor, entry: number): number | undefined =>
  layoutOf(state).distancesTo(entry).get(visitor.tile);

/** Things nearby are more tempting than things on the far side of the park. */
const nearness = (tiles: number) => 1 / (1 + tiles / 14);

function rideChoice(state: ParkState, visitor: Visitor, object: Attraction): Choice | undefined {
  const layout = layoutOf(state).attraction(object.id);
  const runtime = state.attractions[object.id];
  if (!object.open || layout?.entry === undefined || layout.exit === undefined) return undefined;
  if (!runtime || !isWorking(runtime) || isQueueFull(state, object.id)) return undefined;
  const tiles = tilesTo(state, visitor, layout.entry);
  if (tiles === undefined || (!visitor.knowsPark && tiles > CHOOSING.sight)) return undefined;
  const { excitement, intensity } = ratingsOf(object);
  const fit = fitFor(visitor, intensity);
  if (object.price > rideWorth(object) * visitor.generosity || object.price > visitor.money) {
    runtime.refused++;
    if (fit > 0.4) think(state, visitor, 'too-dear', nameOf(object));
    return undefined;
  }
  const wait = expectedWait(object, runtime) * (visitor.fastPass ? FAST_PASS.wait : 1);
  if (wait > visitor.patience) {
    if (fit > 0.4) think(state, visitor, 'long-queue', nameOf(object));
    return undefined;
  }
  const again = visitor.lastRide === object.id ? 0.35 : 1;
  const queasy = 1 - visitor.needs.nausea / 110;
  if (hardinessOf(visitor.id) >= rideDemand(object, weatherNow(state))) return undefined;
  return {
    goal: { kind: 'attraction', id: object.id },
    weight: (3 + excitement * 1.6) * fit * again * queasy,
  };
}

/** How much a Visitor wants what a Stall sells, where 0 is not at all. */
function urgeFor(
  visitor: Visitor,
  { definition, price }: PlacedStall,
  product: Product,
  demand: number,
): number {
  if (product.kind === 'food' || product.kind === 'drink') {
    // The worst need that it would meet. A small snack does less for somebody who is very hungry.
    const wanted = Math.max(
      ...NEED_NAMES.map(
        (need) =>
          visitor.needs[need] *
          Math.min(1, Math.max(0, reliefFrom(product, need) / CHOOSING.worthwhile)),
      ),
    );
    if (wanted * demand < 30) return 0;
    // From the point where they start to look for food or drink, it matters more than any Ride.
    return wanted < NEEDS.seekAt.hunger ? wanted / 12 : wanted / 3;
  }
  // Nobody buys a second hat, or plays for a prize that they have no hand for.
  if (visitor.keeps[product.place] !== undefined) return 0;
  const { spendsFrom, keepsBack, temptation, playAgain } = CHOOSING;
  if (visitor.happiness < spendsFrom || visitor.money < price * (1 + keepsBack)) return 0;
  const again = product.kind === 'game' ? playAgain ** visitor.games : 1;
  return fancyOf(visitor.id, definition) < product.appeal * demand * again ? temptation : 0;
}

function stallChoice(state: ParkState, visitor: Visitor, stall: PlacedStall): Choice | undefined {
  const layout = layoutOf(state).stall(stall.id);
  const runtime = state.stalls[stall.id];
  if (!stall.open || layout?.entry === undefined || !runtime) return undefined;
  if (visitor.carrying || visitor.dropAt !== null || isStallFull(state, stall.id)) return undefined;
  const { product } = stallDefinition(stall.definition);
  const demand = stallDemand(stall, weatherNow(state));
  const urge = urgeFor(visitor, stall, product, demand);
  if (urge === 0) return undefined;
  if (runtime.stock <= 0) {
    if (think(state, visitor, 'sold-out', nameOf(stall))) {
      visitor.happiness = within(visitor.happiness + NEEDS.events.soldOut);
    }
    return undefined;
  }
  if (stall.price > product.worth * visitor.generosity || stall.price > visitor.money) {
    runtime.refused++;
    think(state, visitor, 'too-dear', nameOf(stall));
    return undefined;
  }
  const tiles = tilesTo(state, visitor, layout.entry);
  if (tiles === undefined) return undefined;
  const value = 1.6 - stall.price / (product.worth * visitor.generosity);
  return {
    goal: { kind: 'stall', id: stall.id },
    weight: urge * value * nearness(tiles) * demand,
  };
}

/** What a Visitor wants from a Facility just now, from 0 to 100. */
function wantOf({ needs, knowsPark }: Visitor, serves: Service): number {
  switch (serves) {
    case 'toilet':
      return needs.toilet >= NEEDS.seekAt.toilet ? needs.toilet : 0;
    case 'rest':
      return needs.tiredness >= NEEDS.seekAt.tiredness ? needs.tiredness : 0;
    case 'first-aid':
      return needs.nausea >= NEEDS.seekAt.nausea ? needs.nausea : 0;
    case 'map':
      return knowsPark ? 0 : 25;
    case 'litter':
      // Rubbish is dealt with on the way past, so nobody plans a trip to a bin.
      return 0;
  }
}

function facilityChoice(
  state: ParkState,
  visitor: Visitor,
  facility: PlacedFacility,
): Choice | undefined {
  const entry = layoutOf(state).facility(facility.id)?.entry;
  const { serves } = facilityDefinition(facility.definition);
  const wanted = wantOf(visitor, serves);
  if (entry === undefined || wanted === 0) return undefined;
  const tiles = tilesTo(state, visitor, entry);
  if (tiles === undefined) return undefined;
  return { goal: { kind: 'facility', id: facility.id }, weight: (wanted / 3) * nearness(tiles) };
}

/** Picks something to do. The better it suits them, the more likely. */
function chooseGoal(state: ParkState, visitor: Visitor): void {
  visitor.chooseAt = state.step + seconds(LOOK_AROUND * (0.7 + roll(state)));
  const choices: Choice[] = [{ goal: { kind: 'wander' }, weight: 2 }];
  let best = 0;
  let isTooFar = false;
  for (const object of buildingsOf(state)) {
    if (isAttraction(object)) {
      const entry = object.open ? layoutOf(state).attraction(object.id)?.entry : undefined;
      const tiles = entry === undefined ? undefined : tilesTo(state, visitor, entry);
      if (tiles !== undefined) best = Math.max(best, fitFor(visitor, ratingsOf(object).intensity));
      isTooFar ||= tiles !== undefined && tiles > CHOOSING.sight && !visitor.knowsPark;
    }
    const choice = isAttraction(object)
      ? rideChoice(state, visitor, object)
      : object.kind === 'stall'
        ? stallChoice(state, visitor, object)
        : facilityChoice(state, visitor, object);
    if (choice) choices.push(choice);
  }
  if (best > 0 && best < 0.2) think(state, visitor, 'nothing-for-me');
  if (isTooFar && roll(state) < 0.2) think(state, visitor, 'no-map');
  let left = roll(state) * choices.reduce((sum, { weight }) => sum + weight, 0);
  visitor.goal = (
    choices.find(({ weight }) => (left -= weight) < 0) ?? (choices[0] as Choice)
  ).goal;
}

/** The tile that a goal is reached from, or undefined if it is no longer possible. */
function goalTile(state: ParkState, { goal }: Visitor): number | undefined {
  if (goal.kind === 'home') return GATE_KEY;
  if (goal.kind === 'wander') return undefined;
  const layout = layoutOf(state);
  if (goal.kind === 'facility') return layout.facility(goal.id)?.entry;
  const object = findObject(state, goal.id);
  if (!object || !('open' in object) || !object.open) return undefined;
  if (goal.kind === 'stall') {
    return (state.stalls[goal.id]?.stock ?? 0) > 0 ? layout.stall(goal.id)?.entry : undefined;
  }
  const runtime = state.attractions[goal.id];
  return runtime && isWorking(runtime) ? layout.attraction(goal.id)?.entry : undefined;
}

function wanderOn(state: ParkState, visitor: Visitor): void {
  const neighbours = layoutOf(state).neighbours(visitor.tile);
  const onward = neighbours.filter((key) => key !== visitor.previous && key !== GATE_KEY);
  const next =
    onward.length > 0
      ? onward[Math.floor(roll(state) * onward.length)]
      : neighbours.find((key) => key !== GATE_KEY);
  // With nowhere to go, they stand where they are until something is built.
  visitor.previous = visitor.tile;
  if (next !== undefined) visitor.tile = next;
}

/** Notices what is on, and beside, the tile that they have reached. */
function lookAround(state: ParkState, visitor: Visitor): boolean {
  const mess = state.litter[visitor.tile];
  if (mess) {
    const { litter, sick } = NEEDS.events;
    visitor.happiness = within(visitor.happiness + mess.litter * litter + mess.sick * sick);
    if (roll(state) < 0.3) think(state, visitor, mess.sick > 0 ? 'sick' : 'litter');
  }
  for (const stall of buildingsOf(state)) {
    if (stall.kind !== 'stall' || layoutOf(state).stall(stall.id)?.entry !== visitor.tile) continue;
    const runtime = state.stalls[stall.id];
    if (!runtime) continue;
    runtime.passed++;
    // Passing the counter is a temptation, which is why a busy path is a good place for a Stall.
    if (visitor.goal.kind !== 'wander') continue;
    const choice = stallChoice(state, visitor, stall);
    if (choice && roll(state) < choice.weight / 25) visitor.goal = choice.goal;
  }
  if (visitor.dropAt === null || visitor.goal.kind === 'home') return false;
  const bin = binAt(state, visitor.tile);
  const object = bin === undefined ? undefined : findObject(state, bin);
  return object?.kind === 'facility' && enterFacility(state, object, visitor);
}

/** Somebody with rubbish goes out of their way to a bin, but not very far. */
function lookForBin(state: ParkState, visitor: Visitor): void {
  let least = CHOOSING.binReach + 1;
  for (const object of buildingsOf(state)) {
    if (object.kind !== 'facility') continue;
    if (facilityDefinition(object.definition).serves !== 'litter') continue;
    const entry = layoutOf(state).facility(object.id)?.entry;
    const tiles = entry === undefined ? undefined : tilesTo(state, visitor, entry);
    if (tiles === undefined || tiles >= least || isBinFull(state, object.id)) continue;
    least = tiles;
    visitor.goal = { kind: 'facility', id: object.id };
  }
}

/** Decides what a Visitor does on reaching the middle of a path tile. */
function arriveAtTile(state: ParkState, visitor: Visitor): void {
  if (lookAround(state, visitor)) return;
  if (state.step >= visitor.goHomeAt || !state.open) visitor.goal = { kind: 'home' };
  else if (visitor.goal.kind === 'wander' && visitor.dropAt !== null) lookForBin(state, visitor);
  else if (visitor.goal.kind === 'wander' && state.step >= visitor.chooseAt) {
    chooseGoal(state, visitor);
  }
  const target = goalTile(state, visitor);
  if (target === undefined) {
    visitor.goal = { kind: 'wander' };
    wanderOn(state, visitor);
    return;
  }
  if (visitor.tile !== target) {
    const next = layoutOf(state).towards(visitor.tile, target);
    if (next === undefined) sendBackToPath(state, visitor.id);
    else {
      visitor.previous = visitor.tile;
      visitor.tile = next;
    }
    return;
  }
  const { goal } = visitor;
  if (goal.kind === 'home') {
    leave(state, visitor);
    return;
  }
  if (!begin(state, visitor, goal)) {
    visitor.goal = { kind: 'wander' };
    wanderOn(state, visitor);
  }
}

/** Starts what they came for. Returns false if there is no room after all. */
function begin(state: ParkState, visitor: Visitor, goal: VisitorGoal): boolean {
  if (goal.kind === 'attraction') {
    if (!joinQueue(state, goal.id, visitor.id)) return false;
    visitor.activity = 'queueing';
    visitor.waited = 0;
    return true;
  }
  if (goal.kind === 'stall') {
    if (isStallFull(state, goal.id)) return false;
    state.stalls[goal.id]?.queue.push(visitor.id);
    visitor.activity = 'buying';
    return true;
  }
  const facility = goal.kind === 'facility' ? findObject(state, goal.id) : undefined;
  return facility?.kind === 'facility' && enterFacility(state, facility, visitor);
}

/** Follows the edge of a queue line closely, but steps smoothly into it from the path. */
function standInLine(visitor: Visitor, line: Line, metres: number): void {
  const target = pointOnLine(line, metres);
  if (!moveTowards(visitor, target, 1.6 * STEP_SECONDS)) return;
  const ahead = pointOnLine(line, Math.max(0, metres - 0.5));
  const [dx, dz] = [ahead.x - target.x, ahead.z - target.z];
  if (Math.hypot(dx, dz) < 0.01) return;
  const wanted = Math.atan2(-dx, -dz);
  visitor.heading +=
    Math.atan2(Math.sin(wanted - visitor.heading), Math.cos(wanted - visitor.heading)) * 0.1;
}

/** Follows the points of a route. Returns true at the end. */
function followRoute(visitor: Visitor): boolean {
  const target = visitor.route[0];
  if (target && moveTowards(visitor, target, visitor.pace * STEP_SECONDS)) visitor.route.shift();
  return visitor.route.length === 0;
}

function stepVisitor(state: ParkState, visitor: Visitor): boolean {
  if (visitor.carrying && state.step >= visitor.carrying.until) {
    visitor.carrying = null;
    visitor.dropAt = state.step + seconds(CARRY_RUBBISH);
  }
  switch (visitor.activity) {
    case 'arriving':
      if (followRoute(visitor)) enter(state, visitor);
      break;
    case 'walking': {
      const target = placeOnTile(state, visitor.id, visitor.tile);
      const arrived = moveTowards(visitor, target, visitor.pace * STEP_SECONDS);
      visitor.y = layoutOf(state).heightAt(visitor.x, visitor.z);
      if (arrived) arriveAtTile(state, visitor);
      break;
    }
    case 'returning':
    case 'alighting': {
      const isThere = followRoute(visitor);
      if (visitor.activity === 'returning') {
        // They may start from a seat high up, but they never sink into a hill on the way.
        const ground = layoutOf(state).heightAt(visitor.x, visitor.z, visitor.y);
        if (visitor.y < ground) visitor.y = ground;
      }
      if (isThere) {
        visitor.activity = 'walking';
        visitor.chooseAt = state.step + seconds(roll(state) * LOOK_AROUND);
      }
      break;
    }
    case 'boarding':
      if (followRoute(visitor)) {
        visitor.activity = 'riding';
        for (const runtime of Object.values(state.attractions)) {
          const rider = runtime.riders.find(({ who }) => who === visitor.id);
          if (rider) rider.seated = true;
        }
      }
      break;
    case 'departing':
      return !followRoute(visitor);
    case 'queueing':
    case 'buying':
    case 'using':
    case 'sitting':
    case 'inside':
    case 'riding':
      // Moved by whatever they are waiting for, or riding on.
      break;
  }
  return true;
}

function placeQueues(state: ParkState): void {
  const layout = layoutOf(state);
  for (const [id, { queue }] of Object.entries(state.attractions)) {
    const line = layout.attraction(Number(id))?.line;
    for (const { who, at } of queue) {
      const visitor = who === AVATAR ? undefined : visitorOf(state, who);
      if (visitor && line) standInLine(visitor, line, at);
    }
  }
}

export function stepVisitors(state: ParkState): void {
  placeQueues(state);
  let someoneLeft = false;
  for (const visitor of state.visitors) {
    if (!stepVisitor(state, visitor)) {
      visitor.goal = { kind: 'home' };
      visitor.tile = -1;
      someoneLeft = true;
    }
  }
  if (someoneLeft) state.visitors = state.visitors.filter(({ tile }) => tile !== -1);
}

/** Makes sure that nobody is left standing where a path, queue line or Stall used to be. */
export function settleVisitors(state: ParkState): void {
  const layout = layoutOf(state);
  for (const [id, runtime] of Object.entries(state.attractions)) {
    const own = layout.attraction(Number(id));
    const fits = own?.entry === undefined ? 0 : own.line.capacity;
    for (const { who } of runtime.queue.splice(fits)) {
      if (who === AVATAR) state.avatar = { status: 'walking' };
      else sendBackToPath(state, who);
    }
    for (const place of runtime.queue) place.at = Math.min(place.at, own?.line.length ?? 0);
  }
  for (const [id, runtime] of Object.entries(state.stalls)) {
    if (layout.stall(Number(id))?.entry !== undefined) continue;
    for (const who of runtime.queue.splice(0)) sendBackToPath(state, who);
    runtime.serving = null;
  }
  for (const id of Object.keys(state.facilities).map(Number)) {
    if (layout.facility(id)?.entry === undefined) clearFacility(state, id);
  }
  for (const visitor of state.visitors) {
    const onPath = ['walking', 'returning', 'alighting'].includes(visitor.activity);
    if (onPath && !layout.connected.has(visitor.tile)) sendBackToPath(state, visitor.id);
  }
}
