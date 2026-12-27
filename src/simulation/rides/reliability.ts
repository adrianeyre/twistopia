import type { Attraction } from '../building/objects.ts';
import { isAttraction, nameOf } from '../building/objects.ts';
import { STEPS_PER_DAY, STEPS_PER_MONTH } from '../calendar.ts';
import { tell } from '../news.ts';
import { buildingsOf, roll } from '../state.ts';
import type { AttractionState, ParkState } from '../state.ts';

/** Every setting for how Rides wear out. Reliability goes from 0 to 100. */
export const RELIABILITY = {
  /** Lost each day, whether it runs or not. */
  perDay: 0.15,
  /** Lost in a day of running without a stop. */
  perBusyDay: 1,
  /** How much faster an old Ride wears, for each year of age. */
  wearForEachYear: 0.4,
  /** How much less a year of age leaves an inspection able to restore. */
  lostForEachYear: 5,
  oldestLoses: 35,
  /** How much a repair puts back. An inspection puts back everything it can. */
  repair: 25,
  /** The chance of a breakdown on a day when reliability is 0. It falls quickly as it rises. */
  worstDailyChance: 0.8,
  /** The choices for how often to inspect, in days. 0 means never. */
  intervals: [0, 5, 10, 15, 30, 60],
} as const;

const yearsOld = (runtime: AttractionState, step: number) =>
  (step - runtime.builtAt) / STEPS_PER_MONTH / 12;

/** The best that an inspection can do for a Ride of this age. */
export const bestReliability = (runtime: AttractionState, step: number): number =>
  100 - Math.min(RELIABILITY.oldestLoses, yearsOld(runtime, step) * RELIABILITY.lostForEachYear);

export const breakdownChance = (reliability: number): number =>
  ((100 - reliability) / 100) ** 2 * RELIABILITY.worstDailyChance;

export const isWorking = ({ phase, hold }: AttractionState): boolean =>
  phase !== 'broken' && hold !== 'fault';

export const isInspectionDue = (
  { inspectEvery }: Attraction,
  { inspectedAt }: AttractionState,
  step: number,
): boolean => inspectEvery > 0 && step - inspectedAt >= inspectEvery * STEPS_PER_DAY;

/** Wears every Ride by one day, and decides which of them break down. */
export function wearRides(state: ParkState): void {
  for (const object of buildingsOf(state)) {
    const runtime = isAttraction(object) ? state.attractions[object.id] : undefined;
    if (!isAttraction(object) || !runtime) continue;
    const share = Math.min(1, runtime.busy / STEPS_PER_DAY);
    runtime.busy = 0;
    const speed = 1 + yearsOld(runtime, state.step) * RELIABILITY.wearForEachYear;
    const worn = (RELIABILITY.perDay + share * RELIABILITY.perBusyDay) * speed;
    runtime.reliability = Math.max(0, runtime.reliability - worn);
    // Only a Ride that is in use can break.
    if (share === 0 || !object.open || runtime.hold || runtime.phase === 'broken') continue;
    if (roll(state) < breakdownChance(runtime.reliability)) {
      runtime.hold = 'fault';
      runtime.breakdowns++;
    }
  }
}

export function finishRepair(state: ParkState, object: Attraction): void {
  const runtime = state.attractions[object.id];
  if (runtime?.phase !== 'broken') return;
  const best = bestReliability(runtime, state.step);
  runtime.reliability = Math.min(best, runtime.reliability + RELIABILITY.repair);
  runtime.inspectedAt = state.step;
  runtime.hold = null;
  runtime.phase = 'loading';
  runtime.since = state.step;
  tell(state, 'good', `${nameOf(object)} is repaired and running again.`, object.id);
}

export function finishInspection(state: ParkState, id: number): void {
  const runtime = state.attractions[id];
  if (!runtime) return;
  runtime.reliability = bestReliability(runtime, state.step);
  runtime.inspectedAt = state.step;
  releaseHold(state, id);
}

/** Lets a Ride carry on after an inspection, or when its mechanic has been called away. */
export function releaseHold(state: ParkState, id: number): void {
  const runtime = state.attractions[id];
  if (runtime?.hold !== 'inspection') return;
  runtime.hold = null;
  if (runtime.phase === 'inspecting') {
    runtime.phase = 'loading';
    runtime.since = state.step;
  }
}
