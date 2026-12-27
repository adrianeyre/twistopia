import type { PlacedStall } from './building/objects.ts';
import { nameOf } from './building/objects.ts';
import { QUEUE_SPACING } from './building/layout.ts';
import { pointOnLine } from './building/layout.ts';
import { STEPS_PER_DAY, STEPS_PER_SECOND, STEP_SECONDS } from './calendar.ts';
import { stallDefinition } from './content/catalogue.ts';
import type { Product } from './content/schema.ts';
import { canAfford, formatMoney, moneyProblem, post } from './money.ts';
import { tell } from './news.ts';
import { buildingsOf, findObject, layoutOf, roll } from './state.ts';
import type { ParkState, StallState } from './state.ts';
import { sendBackToPath, visitorOf } from './visitors/crowd.ts';
import { NEED_NAMES, NEEDS, reliefFrom, within } from './visitors/needs.ts';
import { think } from './visitors/thoughts.ts';
import { moveTowards } from './visitors/visitor.ts';
import type { Visitor } from './visitors/visitor.ts';

/** The most that any Stall can keep. */
export const MOST_STOCK = 200;
/** Days between deliveries. The Player can also pay for one at any time. */
export const DELIVERY_EVERY = 10;

/** A new Stall is full, and its first stock is part of its price. */
export const createStallRuntime = (stock: number): StallState => ({
  queue: [],
  serving: null,
  sold: 0,
  refused: 0,
  stock,
  takings: 0,
  costs: 0,
  passed: 0,
});

export function isStallFull(state: ParkState, id: number): boolean {
  const layout = layoutOf(state).stall(id);
  const runtime = state.stalls[id];
  return !layout || !runtime || runtime.queue.length >= layout.line.capacity;
}

export function clearStallQueue(state: ParkState, id: number): void {
  const runtime = state.stalls[id];
  if (!runtime) return;
  for (const who of runtime.queue.splice(0)) sendBackToPath(state, who);
  runtime.serving = null;
}

/** What it costs to fill a Stall up to the level that the Player chose, in pennies. */
export const restockCost = (stall: PlacedStall, { stock }: Pick<StallState, 'stock'>): number =>
  Math.max(0, stall.stock - stock) * stallDefinition(stall.definition).product.cost;

function fill(state: ParkState, stall: PlacedStall, runtime: StallState): void {
  const cost = restockCost(stall, runtime);
  post(state, 'stock', -cost);
  runtime.costs += cost;
  runtime.stock = Math.max(runtime.stock, stall.stock);
}

export function restock(state: ParkState, id: number): string | undefined {
  const stall = findObject(state, id);
  const runtime = state.stalls[id];
  if (stall?.kind !== 'stall' || !runtime) return 'That is no longer there.';
  const cost = restockCost(stall, runtime);
  if (cost === 0) return `${nameOf(stall)} is already full.`;
  const problem = moneyProblem(state, cost);
  if (problem) return problem;
  fill(state, stall, runtime);
  return undefined;
}

/** Brings the regular deliveries, as long as there is money to pay for them. */
export function deliverStock(state: ParkState): void {
  if (Math.round(state.step / STEPS_PER_DAY) % DELIVERY_EVERY !== 0) return;
  for (const stall of buildingsOf(state)) {
    const runtime = stall.kind === 'stall' ? state.stalls[stall.id] : undefined;
    if (stall.kind !== 'stall' || !runtime || !stall.open) continue;
    const cost = restockCost(stall, runtime);
    if (cost === 0) continue;
    if (canAfford(state, cost)) fill(state, stall, runtime);
    else if (runtime.stock === 0) {
      tell(
        state,
        'bad',
        `${nameOf(stall)} is still empty. A delivery costs ${formatMoney(cost)}.`,
        stall.id,
      );
    }
  }
}

/** Gives a Visitor what they paid for. Returns false if they played a game and lost. */
function handOver(
  state: ParkState,
  stall: string,
  product: Product,
  visitor: Visitor,
  name: string,
): boolean {
  const { treat, keepsake, wonPrize, lostGame } = NEEDS.events;
  const cheer = (change: number) => {
    visitor.happiness = within(visitor.happiness + change);
  };
  if (product.kind === 'food' || product.kind === 'drink') {
    visitor.carrying = { product: stall, until: state.step + product.lasts * STEPS_PER_SECOND };
    const { needs } = visitor;
    for (const need of NEED_NAMES) needs[need] = within(needs[need] - reliefFrom(product, need));
    needs.toilet = within(needs.toilet + NEEDS.toiletAfterTreat);
    cheer(treat + (product.delight ?? 0));
    return true;
  }
  if (product.kind === 'game') {
    visitor.games++;
    if (roll(state) >= product.chance) {
      cheer(lostGame);
      think(state, visitor, 'nearly-won', name);
      return false;
    }
    cheer(wonPrize);
    think(state, visitor, 'won', name);
  } else {
    cheer(keepsake);
    think(state, visitor, 'keepsake', name);
  }
  visitor.keeps = { ...visitor.keeps, [product.place]: stall };
  return true;
}

function serve(state: ParkState, stall: PlacedStall, runtime: StallState, who: number): void {
  const visitor = visitorOf(state, who);
  runtime.queue.shift();
  runtime.serving = null;
  if (!visitor) return;
  const { product } = stallDefinition(stall.definition);
  const name = nameOf(stall);
  if (stall.price <= visitor.money && stall.price <= product.worth * visitor.generosity) {
    visitor.money -= stall.price;
    post(state, 'stalls', stall.price);
    runtime.takings += stall.price;
    runtime.sold++;
    // A game only gives something away when somebody wins.
    if (handOver(state, stall.definition, product, visitor, name)) runtime.stock--;
    if (stall.price < product.worth * 0.8) think(state, visitor, 'treat', name);
    if (runtime.stock === 0) runOut(state, stall, runtime);
  } else {
    runtime.refused++;
    think(state, visitor, 'too-dear', name);
  }
  sendBackToPath(state, who);
}

function runOut(state: ParkState, stall: PlacedStall, runtime: StallState): void {
  const name = nameOf(stall);
  tell(state, 'bad', `${name} has run out of stock.`, stall.id);
  for (const who of runtime.queue) {
    const visitor = visitorOf(state, who);
    if (!visitor) continue;
    visitor.happiness = within(visitor.happiness + NEEDS.events.soldOut);
    think(state, visitor, 'sold-out', name);
  }
  clearStallQueue(state, stall.id);
}

export function stepStalls(state: ParkState): void {
  for (const object of buildingsOf(state)) {
    if (object.kind !== 'stall') continue;
    const runtime = state.stalls[object.id];
    const layout = layoutOf(state).stall(object.id);
    if (!runtime || !layout) continue;
    let servedNext = false;
    runtime.queue.forEach((who, index) => {
      const visitor = visitorOf(state, who);
      if (!visitor) return;
      const place = pointOnLine(layout.line, index * QUEUE_SPACING);
      const arrived = moveTowards(visitor, place, visitor.pace * STEP_SECONDS);
      if (!arrived) return;
      const counter = pointOnLine(layout.line, 0);
      const back = pointOnLine(layout.line, 1);
      const wanted = Math.atan2(-(counter.x - back.x), -(counter.z - back.z));
      visitor.heading +=
        Math.atan2(Math.sin(wanted - visitor.heading), Math.cos(wanted - visitor.heading)) * 0.15;
      if (index === 0) servedNext = true;
    });
    const first = runtime.queue[0];
    if (first === undefined || !servedNext) continue;
    if (runtime.stock <= 0) {
      clearStallQueue(state, object.id);
      continue;
    }
    runtime.serving ??= state.step;
    const { serviceSeconds } = stallDefinition(object.definition);
    if (state.step - runtime.serving >= serviceSeconds * STEPS_PER_SECOND) {
      serve(state, object, runtime, first);
    }
  }
}
