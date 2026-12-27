import { passPlace, upsetThoseBehind } from '../fast-pass.ts';
import { capacityOf, isAttraction, nameOf, ratingsOf } from '../building/objects.ts';
import type { Attraction, PlacedCoaster, PlacedRide } from '../building/objects.ts';
import { Occupancy } from '../building/occupancy.ts';
import { QUEUE_SPACING } from '../building/layout.ts';
import { STEPS_PER_SECOND, STEP_SECONDS } from '../calendar.ts';
import { styleOf } from '../coaster/styles.ts';
import { createTrain, dispatchTrain, stepTrain } from '../coaster/train.ts';
import {
  circuitOf,
  failedInspection,
  inspectTrack,
  reportOf,
  startTest,
  stepTest,
} from '../coaster/validation.ts';
import { post } from '../money.ts';
import { tell } from '../news.ts';
import { buildingsOf, AVATAR, findObject, layoutOf, replaceObject, roll } from '../state.ts';
import type { AttractionState, ParkState, Rider, SeatChoice } from '../state.ts';
import type { Visitor } from '../visitors/visitor.ts';
import { sendBackToPath, visitorOf } from '../visitors/crowd.ts';
import { NEEDS, fitFor, within } from '../visitors/needs.ts';
import { think } from '../visitors/thoughts.ts';
import type { SeatPose } from './engine.ts';
import { motionFor } from './placed.ts';
import { isWorking } from './reliability.ts';
import { endSeat, riderPose, runOf, seatsOn } from './seats.ts';

/** A Ride leaves this long after the first person sits down, even if it is not full. */
const LONGEST_WAIT = 20 * STEPS_PER_SECOND;
/** With nobody left in the queue, there is less reason to wait. */
const EMPTY_QUEUE_WAIT = 8 * STEPS_PER_SECOND;
/** The Player should not have to sit and wait. */
const AVATAR_WAIT = 4 * STEPS_PER_SECOND;
/** Time for riders to get clear before the next ones board. */
const UNLOADING = 3 * STEPS_PER_SECOND;
/** Steps between one person boarding and the next. */
const BOARDING_GAP = 0.4 * STEPS_PER_SECOND;
/** The pace at which a queue shuffles forward, in metres per step. */
const SHUFFLE = 1.3 * STEP_SECONDS;
/** Nobody gets into a car that is about to leave. */
const LAST_CALL = 0.75 * STEPS_PER_SECOND;

export const createRuntime = (step: number): AttractionState => ({
  phase: 'loading',
  since: step,
  lastBoarding: 0,
  queue: [],
  riders: [],
  cycles: 0,
  train: null,
  test: null,
  refused: 0,
  reliability: 100,
  hold: null,
  builtAt: step,
  inspectedAt: step,
  breakdowns: 0,
  busy: 0,
  lever: null,
  cars: null,
});

export const isQueueFull = (state: ParkState, id: number): boolean => {
  const layout = layoutOf(state).attraction(id);
  const queue = state.attractions[id]?.queue;
  return !layout || !queue || queue.length >= layout.line.capacity;
};

/** How long one full cycle takes, with time to get on and off, in seconds. */
function cycleSeconds(object: Attraction): number {
  const running =
    object.kind === 'coaster' ? (object.test?.seconds ?? 0) : motionFor(object).duration;
  const boarding = Math.min(LONGEST_WAIT, capacityOf(object) * BOARDING_GAP);
  return running + (boarding + UNLOADING) / STEPS_PER_SECOND;
}

/** Roughly how long somebody who joins the queue now will wait, in seconds. */
export function expectedWait(object: Attraction, { queue, phase }: AttractionState): number {
  if (object.kind === 'ride') {
    const { flow, interval, seats } = motionFor(object);
    if (flow === 'one-by-one') return Math.round(queue.length * interval);
    if (flow === 'by-car') return Math.round((Math.floor(queue.length / seats) + 0.5) * interval);
  }
  const cycle = cycleSeconds(object);
  const fullCycles = Math.floor(queue.length / capacityOf(object));
  return Math.round(fullCycles * cycle + (phase === 'loading' ? 0 : cycle / 2));
}

/** The most a Visitor of average generosity pays for a Ride. */
export const rideWorth = (object: Attraction): number =>
  Math.round(250 + ratingsOf(object).excitement * 180);

function setPhase(runtime: AttractionState, phase: AttractionState['phase'], step: number): void {
  runtime.phase = phase;
  runtime.since = step;
}

/** Puts somebody at the back of the queue. */
export function joinQueue(state: ParkState, id: number, who: number): boolean {
  const layout = layoutOf(state).attraction(id);
  const runtime = state.attractions[id];
  if (!layout || !runtime) return false;
  // The Avatar may stand behind a full line, so the Player never has to race for a place.
  if (who !== AVATAR && isQueueFull(state, id)) return false;
  const { queue } = runtime;
  if (who !== AVATAR && visitorOf(state, who)?.fastPass) {
    const index = passPlace(state, queue);
    if (index < queue.length) {
      const at = (queue[index - 1]?.at ?? 0) + QUEUE_SPACING;
      queue.splice(index, 0, { who, at });
      upsetThoseBehind(state, queue.slice(index + 1));
      return true;
    }
  }
  const last = queue.at(-1);
  // The end of the line is where the path meets it, but nobody pushes in front of the last person.
  runtime.queue.push({ who, at: Math.max(layout.line.length, (last?.at ?? 0) + QUEUE_SPACING) });
  return true;
}

export function leaveQueue(state: ParkState, who: number): void {
  for (const runtime of Object.values(state.attractions)) {
    const index = runtime.queue.findIndex((place) => place.who === who);
    if (index >= 0) runtime.queue.splice(index, 1);
  }
}

/** Sends everybody in the queue back to the path. */
export function clearQueue(state: ParkState, id: number): void {
  const runtime = state.attractions[id];
  if (!runtime) return;
  for (const { who } of runtime.queue.splice(0)) {
    if (who === AVATAR) state.avatar = { status: 'walking' };
    else sendBackToPath(state, who);
  }
}

/** Gets everybody off at once, wherever they are, and leaves the Ride empty and still. */
export function evacuate(state: ParkState, id: number): void {
  const runtime = state.attractions[id];
  if (!runtime) return;
  clearQueue(state, id);
  for (const { who } of runtime.riders.splice(0)) {
    if (who === AVATAR) state.avatar = { status: 'walking' };
    else sendBackToPath(state, who);
  }
  runtime.train = null;
  runtime.test = null;
  runtime.cars = runtime.lever = null;
  // Getting everybody off does not mend it.
  if (runtime.phase !== 'broken') setPhase(runtime, 'loading', state.step);
}

/** How a Ride leaves somebody feeling. */
function feelRide(state: ParkState, object: Attraction, visitor: Visitor): void {
  const { excitement, intensity, nausea } = ratingsOf(object);
  const { needs } = visitor;
  const { rideForEachPoint, wrongRide } = NEEDS.events;
  const fit = fitFor(visitor, intensity);
  const name = nameOf(object);
  visitor.happiness = within(
    visitor.happiness + excitement * rideForEachPoint * fit + wrongRide * (1 - fit),
  );
  needs.nausea = within(needs.nausea + nausea * NEEDS.nauseaForEachPoint);
  needs.tiredness = within(needs.tiredness - NEEDS.restOnRide);
  if (fit > 0.5) think(state, visitor, 'great-ride', name);
  else if (fit < 0.25) {
    think(state, visitor, intensity > visitor.likes ? 'too-intense' : 'too-gentle', name);
  }
}

/** Lets a rider off by the exit. */
function alight(state: ParkState, object: Attraction, rider: Rider, pose?: SeatPose): void {
  if (rider.who === AVATAR) {
    state.avatar = { status: 'walking' };
    return;
  }
  const visitor = visitorOf(state, rider.who);
  if (!visitor) return;
  const layout = layoutOf(state).attraction(object.id);
  if (pose) {
    visitor.x = pose.position.x;
    visitor.y = pose.position.y;
    visitor.z = pose.position.z;
    visitor.heading = Math.atan2(-pose.forward.x, -pose.forward.z);
  }
  visitor.lastRide = object.id;
  feelRide(state, object, visitor);
  if (layout?.exit === undefined || !layout.doorways) {
    sendBackToPath(state, rider.who);
    return;
  }
  visitor.activity = 'alighting';
  visitor.goal = { kind: 'wander' };
  visitor.tile = layout.exit;
  visitor.previous = layout.exit;
  visitor.route = [layout.doorways.exit.gate, layoutOf(state).middleOf(layout.exit)];
}

/** The Avatar leaves its seat part-way round. The Ride carries on without it. */
export function avatarLeavesRide(state: ParkState): void {
  if (state.avatar.status !== 'riding') return;
  const runtime = state.attractions[state.avatar.attraction];
  if (runtime) {
    runtime.riders = runtime.riders.filter(({ who }) => who !== AVATAR);
    runtime.lever = null;
  }
  state.avatar = { status: 'walking' };
}

function chooseSeat(
  state: ParkState,
  object: Attraction,
  { queue, riders }: AttractionState,
  who: number,
  leaves: number | undefined,
): number | undefined {
  const together = riders.filter(({ since }) => leaves === undefined || since === leaves);
  const taken = new Set(together.map(({ seat }) => seat));
  const drive = object.kind === 'ride' ? motionFor(object).drive : undefined;
  // Where cars are steered, the Player always gets a wheel.
  const wish = (choice: SeatChoice) => endSeat(object, choice) ?? (drive ? 0 : undefined);
  if (who === AVATAR && state.avatar.status === 'queueing') {
    const seat = wish(state.avatar.seat);
    if (seat !== undefined && !taken.has(seat)) return seat;
  } else if (state.avatar.status === 'queueing' && queue.some((place) => place.who === AVATAR)) {
    // Nobody takes the seat that the Avatar is waiting for, as long as there is another.
    const seat = wish(state.avatar.seat);
    if (seat !== undefined) taken.add(seat);
  }
  const free = Array.from({ length: seatsOn(object) }, (_, seat) => seat).filter(
    (seat) => !taken.has(seat),
  );
  if (free.length === 0) return undefined;
  if (object.kind === 'ride' && motionFor(object).flow === 'one-by-one') {
    return free[0];
  }
  // Nobody wants to be driven round while there is a wheel to take.
  const wheels = drive ? free.filter((seat) => drive.steers(seat)) : [];
  const wanted = wheels.length > 0 ? wheels : free;
  return wanted[Math.floor(roll(state) * wanted.length)];
}

/** `leaves` is the step on which the car at the platform sets off, for a Ride that goes by car. */
function boardNext(
  state: ParkState,
  object: Attraction,
  runtime: AttractionState,
  leaves?: number,
): void {
  const first = runtime.queue[0];
  if (!first || first.at > 0.05 || runtime.riders.length >= capacityOf(object)) return;
  const seat = chooseSeat(state, object, runtime, first.who, leaves);
  if (seat === undefined) return;

  const rider: Rider = { who: first.who, seat, since: leaves ?? state.step, seated: true };
  if (first.who === AVATAR) {
    state.avatar = { status: 'riding', attraction: object.id, seat };
    state.steering = { right: 0, ahead: 0 };
  } else {
    const visitor = visitorOf(state, first.who);
    if (!visitor) {
      runtime.queue.shift();
      return;
    }
    // The price may have gone up since they joined the queue.
    if (object.price > rideWorth(object) * visitor.generosity || object.price > visitor.money) {
      runtime.queue.shift();
      runtime.refused++;
      sendBackToPath(state, visitor.id);
      return;
    }
    visitor.money -= object.price;
    post(state, 'rides', object.price);
    const isWaiting = object.kind === 'coaster' || motionFor(object).flow !== 'one-by-one';
    const pose = isWaiting ? riderPose(object, runtime, rider, state.step) : undefined;
    if (pose) {
      visitor.activity = 'boarding';
      visitor.route = [pose.position];
      rider.seated = false;
    } else {
      visitor.activity = 'riding';
    }
  }
  runtime.queue.shift();
  runtime.riders.push(rider);
  runtime.lastBoarding = state.step;
}

/** Moves the queue up, keeping everybody in order and apart. */
function shuffleQueue({ queue }: AttractionState): void {
  queue.forEach((place, index) => {
    const ahead = queue[index - 1];
    const target = Math.max(index * QUEUE_SPACING, ahead ? ahead.at + QUEUE_SPACING * 0.9 : 0);
    if (place.at > target) place.at = Math.max(target, place.at - SHUFFLE);
    // Somebody with a fast pass has come in just ahead, so they make room.
    else if (place.at < target) place.at = Math.min(target, place.at + SHUFFLE);
  });
}

function isReadyToLeave(state: ParkState, object: Attraction, runtime: AttractionState): boolean {
  const { riders, queue, lastBoarding, since } = runtime;
  if (riders.length === 0 || riders.some(({ seated }) => !seated)) return false;
  if (riders.length >= capacityOf(object)) return true;
  if (state.avatar.status === 'riding' && state.avatar.attraction === object.id) {
    return state.step - lastBoarding >= AVATAR_WAIT || state.step - since >= LONGEST_WAIT * 2;
  }
  if (queue.length === 0) return state.step - lastBoarding >= EMPTY_QUEUE_WAIT;
  return state.step - since >= LONGEST_WAIT && state.step - lastBoarding >= BOARDING_GAP * 2;
}

function unload(state: ParkState, object: Attraction, runtime: AttractionState): void {
  for (const rider of runtime.riders.splice(0)) {
    // Some Rides put people down in a different place from where they got on.
    const pose = riderPose(object, runtime, rider, state.step);
    alight(state, object, rider, pose);
  }
  runtime.cycles++;
  runtime.lever = null;
  setPhase(runtime, 'unloading', state.step);
}

function stepLoading(state: ParkState, object: Attraction, runtime: AttractionState): void {
  if (!object.open || runtime.hold) {
    // Closed while loading, so everybody gets off again.
    if (runtime.riders.length > 0) unload(state, object, runtime);
    return;
  }
  if (state.step - runtime.lastBoarding >= BOARDING_GAP) boardNext(state, object, runtime);
  if (runtime.riders.length === 0) runtime.since = state.step;
  if (isReadyToLeave(state, object, runtime)) {
    setPhase(runtime, 'running', state.step);
    if (runtime.train) runtime.train = dispatchTrain(runtime.train);
  }
}

/** Lets off everybody whose own time is up. */
function letOff(
  state: ParkState,
  object: PlacedRide,
  runtime: AttractionState,
  avatarStays = false,
): void {
  const motion = motionFor(object);
  const isDone = ({ who, since }: Rider) =>
    !(who === AVATAR && avatarStays) &&
    state.step - since >= motion.runTime(runOf(object, runtime.since, since)) * STEPS_PER_SECOND;
  const done = runtime.riders.filter(isDone);
  if (done.length === 0) return;
  runtime.riders = runtime.riders.filter((rider) => !done.includes(rider));
  for (const rider of done) {
    alight(state, object, rider, riderPose(object, runtime, rider, state.step));
    runtime.cycles++;
  }
}

/** Runs a Ride whose cars leave at regular times, whether or not anybody is in them. */
function stepByCar(state: ParkState, object: PlacedRide, runtime: AttractionState): void {
  const { interval, boarding, cars } = motionFor(object);
  const gap = Math.round(interval * STEPS_PER_SECOND);
  const isBoarding = object.open && !runtime.hold;
  if (runtime.phase !== 'running') {
    if (!isBoarding) return;
    setPhase(runtime, 'running', state.step);
  }
  letOff(state, object, runtime);
  const running = state.step - runtime.since;
  // The car goes on time, so anybody still climbing in sits straight down.
  for (const rider of runtime.riders) {
    if (rider.seated || rider.since !== state.step) continue;
    rider.seated = true;
    const visitor = visitorOf(state, rider.who);
    if (visitor) visitor.activity = 'riding';
  }
  if (!isBoarding) {
    // It stops only when every car is back where it began, so that none of them jumps.
    if (runtime.riders.length === 0 && running % (gap * cars) === 0) {
      setPhase(runtime, 'loading', state.step);
    }
    return;
  }
  const leaves = runtime.since + (Math.floor(running / gap) + 1) * gap;
  const left = leaves - state.step;
  const isOpen = left <= boarding * STEPS_PER_SECOND && left > LAST_CALL;
  if (isOpen && state.step - runtime.lastBoarding >= BOARDING_GAP) {
    boardNext(state, object, runtime, leaves);
  }
}

/** Moves whatever the Player can control on by one step. */
function steer(state: ParkState, object: PlacedRide, runtime: AttractionState): void {
  const { lever, drive } = motionFor(object);
  const { avatar, steering } = state;
  const isAboard = avatar.status === 'riding' && avatar.attraction === object.id;
  const seconds = (state.step - runtime.since) / STEPS_PER_SECOND;
  if (lever && isAboard && runtime.phase === 'running') {
    if (!runtime.lever && steering.ahead !== 0) {
      runtime.lever = { seat: avatar.seat, value: lever.start(avatar.seat, seconds) };
    }
    if (runtime.lever) {
      const value = runtime.lever.value + steering.ahead * lever.perSecond * STEP_SECONDS;
      runtime.lever = { seat: avatar.seat, value: Math.min(1, Math.max(0, value)) };
    }
  }
  if (!drive) return;
  if (runtime.phase !== 'running') runtime.cars ??= drive.begin();
  else {
    const driver = isAboard ? { seat: avatar.seat, steering } : undefined;
    const taken = runtime.riders.map(({ seat }) => seat);
    const now = runtime.cars ?? drive.begin();
    runtime.cars = drive.step(now, seconds, driver, taken, () => roll(state));
  }
}

function stepOneByOne(state: ParkState, object: PlacedRide, runtime: AttractionState): void {
  const { interval, inside, onBeat } = motionFor(object);
  if (runtime.phase !== 'running') setPhase(runtime, 'running', state.step);
  const isBoarding = object.open && !runtime.hold;
  // The Avatar looks round for as long as the Player likes, until everybody has to go.
  letOff(state, object, runtime, inside !== undefined);
  const isLast = runtime.riders.every(({ who }) => who === AVATAR);
  if (inside && !isBoarding && isLast) avatarLeavesRide(state);
  const gap = interval * STEPS_PER_SECOND;
  const isTime = state.step - runtime.lastBoarding >= gap;
  if (isBoarding && isTime && (!onBeat || state.step % Math.round(gap) === 0)) {
    boardNext(state, object, runtime);
  }
}

/** Runs the checks that need no train, then sends an empty train round. */
export function beginTest(state: ParkState, coaster: PlacedCoaster): string | undefined {
  const runtime = state.attractions[coaster.id];
  if (!runtime) return 'That Coaster is no longer there.';
  if (!isWorking(runtime)) return 'Wait for a mechanic to repair it first.';
  const problems = inspectTrack(coaster, new Occupancy(state, coaster.id));
  const track = circuitOf(coaster);
  if (problems.length > 0 || !track) {
    replaceObject(state, { ...coaster, open: false, test: failedInspection(problems) });
    return 'The track has problems to fix before a test run.';
  }
  evacuate(state, coaster.id);
  replaceObject(state, { ...coaster, open: false, test: null });
  runtime.test = startTest(coaster, track);
  setPhase(runtime, 'testing', state.step);
  return undefined;
}

function stepCoaster(state: ParkState, coaster: PlacedCoaster, runtime: AttractionState): void {
  const track = circuitOf(coaster);
  if (!track) return;
  const design = styleOf(coaster.style).train;

  if (runtime.phase === 'testing' && runtime.test) {
    runtime.test = stepTest(coaster, track, runtime.test);
    runtime.train = runtime.test.train;
    if (runtime.test.finished) {
      replaceObject(state, { ...coaster, test: reportOf(coaster, runtime.test) });
      runtime.test = null;
      runtime.train = null;
      setPhase(runtime, 'loading', state.step);
    }
    return;
  }
  runtime.train ??= createTrain(track, design);
  if (runtime.phase !== 'running') return;
  runtime.train = stepTrain(track, design, runtime.train, STEP_SECONDS);
  if (runtime.train.phase === 'parked') unload(state, coaster, runtime);
  else if (runtime.train.stalled) {
    // A tested Coaster never does this. If it ever did, everybody is brought back safely.
    evacuate(state, coaster.id);
    replaceObject(state, { ...coaster, open: false, test: null });
  }
}

/** Stops a Ride once it is empty, if it has a fault or a mechanic is waiting to inspect it. */
function stopIfHeld(state: ParkState, object: Attraction, runtime: AttractionState): boolean {
  if (runtime.phase === 'broken' || runtime.phase === 'inspecting') return true;
  const isStill = runtime.riders.length === 0 && runtime.phase !== 'testing';
  const isMoving =
    runtime.phase === 'running' &&
    (object.kind === 'coaster' || motionFor(object).flow !== 'one-by-one');
  if (!runtime.hold || !isStill || isMoving) return false;
  if (runtime.hold === 'inspection') {
    setPhase(runtime, 'inspecting', state.step);
    return true;
  }
  runtime.hold = null;
  setPhase(runtime, 'broken', state.step);
  const name = nameOf(object);
  for (const { who } of runtime.queue) {
    const visitor = visitorOf(state, who);
    if (visitor) think(state, visitor, 'broken', name);
  }
  clearQueue(state, object.id);
  const canBeRepaired = state.staff.some(({ role }) => role === 'mechanic');
  tell(
    state,
    'bad',
    `${name} has broken down. ${canBeRepaired ? 'A mechanic will repair it.' : 'Hire a mechanic to repair it.'}`,
    object.id,
  );
  return true;
}

export function stepAttractions(state: ParkState): void {
  for (const object of buildingsOf(state)) {
    if (!isAttraction(object)) continue;
    const runtime = state.attractions[object.id];
    if (!runtime) continue;
    shuffleQueue(runtime);
    if (runtime.phase === 'running' && runtime.riders.length > 0) runtime.busy++;
    if (stopIfHeld(state, object, runtime)) continue;
    if (object.kind === 'ride') steer(state, object, runtime);
    if (object.kind === 'coaster') stepCoaster(state, object, runtime);
    else if (motionFor(object).flow === 'by-car') {
      stepByCar(state, object, runtime);
      continue;
    } else if (motionFor(object).flow === 'one-by-one') {
      stepOneByOne(state, object, runtime);
      continue;
    } else if (
      runtime.phase === 'running' &&
      state.step - runtime.since >= motionFor(object).duration * STEPS_PER_SECOND
    ) {
      unload(state, object, runtime);
    }
    if (runtime.phase === 'unloading' && state.step - runtime.since >= UNLOADING) {
      setPhase(runtime, 'loading', state.step);
    }
    const current = findObject(state, object.id);
    if (runtime.phase === 'loading' && current && isAttraction(current)) {
      stepLoading(state, current, runtime);
    }
  }
}
