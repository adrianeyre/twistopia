import { SPEEDS, STEPS_PER_SECOND } from '../simulation/calendar.ts';
import type { RideLive } from '../simulation/rides/engine.ts';
import { VISITOR, VISITOR_FIELDS } from '../simulation/snapshot.ts';
import type { AttractionSnapshot, Snapshot } from '../simulation/snapshot.ts';

/** Drawing this far behind the newest snapshot, in real seconds, leaves room for a late one. */
const DELAY_SECONDS = 0.085;
const KEPT_SNAPSHOTS = 20;
/** Share of any timing error that is corrected each second. */
const CORRECTION_PER_SECOND = 1.5;
/** Beyond this error, such as after a hidden tab, jump instead of gliding. In real seconds. */
const JUMP_SECONDS = 0.5;

const mix = (a: number, b: number, amount: number) => a + (b - a) * amount;
const mixAngle = (a: number, b: number, amount: number) =>
  a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * amount;

export interface TrainView {
  readonly distance: number;
  readonly speed: number;
}

/** The moving parts of the park at one instant between two snapshots. */
export interface PlaybackView {
  /** A step number with a fraction. */
  readonly step: number;
  /** The snapshot to use for anything that does not need smoothing. */
  readonly snapshot: Snapshot;
  /** The same numbers as in a snapshot, smoothed. */
  readonly visitors: Float32Array;
  readonly visitorCount: number;
  /** Seconds that a Ride has been running, or 0 while it stands still. */
  rideSeconds(id: number): number;
  /** Seconds since one rider set off. It is below 0 while a car waits to leave. */
  riderSeconds(since: number): number;
  /** The step on which a Ride began to run. */
  rideBegan(id: number): number;
  /** Whatever the Player or other drivers are steering on a Ride. */
  steered(id: number): Pick<RideLive, 'lever' | 'cars'>;
  /** The track's length is needed because distances start again from 0 on each lap. */
  train(id: number, trackLength: number): TrainView | undefined;
  /** Metres from the front of the queue, while the Avatar is in one. */
  readonly avatarQueue: number | undefined;
}

/** All that it takes to draw Rides in motion. A photograph poses these without a park. */
export type MotionView = Pick<
  PlaybackView,
  'rideSeconds' | 'riderSeconds' | 'rideBegan' | 'steered' | 'train'
> & {
  readonly snapshot: Pick<Snapshot, 'litter'> & {
    readonly attractions: readonly Pick<AttractionSnapshot, 'id' | 'riders'>[];
  };
};

/**
 * Plays snapshots back smoothly. Snapshots arrive at uneven times, so playback keeps its own
 * clock, which runs at the park's speed and is nudged gently towards the simulation's.
 */
export class Playback {
  #snapshots: Snapshot[] = [];
  #step: number | undefined;
  #visitors = new Float32Array(0);

  get latest(): Snapshot | undefined {
    return this.#snapshots.at(-1);
  }

  receive(snapshot: Snapshot): void {
    // While paused, a new snapshot replaces the last one, because no time has passed.
    if (this.latest?.step === snapshot.step) this.#snapshots.pop();
    this.#snapshots.push(snapshot);
    if (this.#snapshots.length > KEPT_SNAPSHOTS) this.#snapshots.shift();
  }

  /** Moves the playback clock on by one drawn frame and returns what to draw. */
  advance(elapsedSeconds: number): PlaybackView | undefined {
    const { latest } = this;
    if (!latest) return undefined;
    const rate = SPEEDS[latest.speed] * STEPS_PER_SECOND;
    const target = latest.step - DELAY_SECONDS * rate;
    let step = (this.#step ?? target) + elapsedSeconds * rate;
    const error = target - step;
    // While paused, play on to the exact moment when the park stopped.
    if (rate === 0) step = Math.min(latest.step, step + elapsedSeconds * STEPS_PER_SECOND);
    else if (Math.abs(error) > JUMP_SECONDS * rate) step = target;
    else step += error * Math.min(1, CORRECTION_PER_SECOND * elapsedSeconds);
    // Never play backwards, and never guess beyond the newest snapshot.
    this.#step = Math.min(Math.max(step, this.#step ?? step), latest.step);
    return this.#viewAt(this.#step, latest);
  }

  #viewAt(step: number, latest: Snapshot): PlaybackView {
    const nextIndex = this.#snapshots.findIndex((snapshot) => snapshot.step >= step);
    const b = this.#snapshots[nextIndex] ?? latest;
    const a = this.#snapshots[nextIndex - 1] ?? b;
    const span = b.step - a.step;
    const amount = span > 0 ? Math.min(1, Math.max(0, (step - a.step) / span)) : 1;
    const find = (snapshot: Snapshot, id: number): AttractionSnapshot | undefined =>
      snapshot.attractions.find((attraction) => attraction.id === id);
    return {
      step,
      snapshot: b,
      visitors: this.#visitorsBetween(a, b, amount),
      visitorCount: b.visitorCount,
      rideSeconds: (id) => {
        // Between two snapshots the Ride may have set off or stopped, so ask the right one.
        const later = find(b, id);
        const now = later && later.since <= step ? later : (find(a, id) ?? later);
        return now?.phase === 'running' ? Math.max(0, step - now.since) / STEPS_PER_SECOND : 0;
      },
      riderSeconds: (since) => (step - since) / STEPS_PER_SECOND,
      rideBegan: (id) => find(b, id)?.since ?? 0,
      steered: (id) => steeredBetween(find(a, id), find(b, id), amount),
      train: (id, trackLength) =>
        trainBetween(find(a, id), find(b, id), amount, span / STEPS_PER_SECOND, trackLength),
      avatarQueue:
        b.avatarQueue && a.avatarQueue
          ? mix(a.avatarQueue.at, b.avatarQueue.at, amount)
          : b.avatarQueue?.at,
    };
  }

  /** Both lists are in the order of the Visitors' numbers, so one pass matches them up. */
  #visitorsBetween(a: Snapshot, b: Snapshot, amount: number): Float32Array {
    if (this.#visitors.length < b.visitors.length) {
      this.#visitors = new Float32Array(b.visitors.length * 2);
    }
    const out = this.#visitors;
    const [from, to] = [a.visitors, b.visitors];
    let i = 0;
    for (let j = 0; j < to.length; j += VISITOR_FIELDS) {
      const id = to[j] as number;
      while (i < from.length && (from[i] as number) < id) i += VISITOR_FIELDS;
      for (let field = 0; field < VISITOR_FIELDS; field++) out[j + field] = to[j + field] as number;
      if (from[i] !== id) continue;
      const walkedBefore = from[i + VISITOR.walked] as number;
      const walkedAfter = to[j + VISITOR.walked] as number;
      const moved = Math.hypot(
        (to[j + VISITOR.x] as number) - (from[i + VISITOR.x] as number),
        (to[j + VISITOR.z] as number) - (from[i + VISITOR.z] as number),
      );
      // Getting on or off a Ride can be a jump, which should not be drawn as a dash.
      if (moved > 6) continue;
      for (const field of [VISITOR.x, VISITOR.y, VISITOR.z]) {
        out[j + field] = mix(from[i + field] as number, to[j + field] as number, amount);
      }
      out[j + VISITOR.heading] = mixAngle(
        from[i + VISITOR.heading] as number,
        to[j + VISITOR.heading] as number,
        amount,
      );
      if (walkedAfter >= walkedBefore) {
        out[j + VISITOR.walked] = mix(walkedBefore, walkedAfter, amount);
      }
    }
    return out;
  }
}

function steeredBetween(
  a: AttractionSnapshot | undefined,
  b: AttractionSnapshot | undefined,
  amount: number,
): Pick<RideLive, 'lever' | 'cars'> {
  const { lever = null, cars = null } = b ?? {};
  return {
    lever: lever && a?.lever ? { ...lever, value: mix(a.lever.value, lever.value, amount) } : lever,
    cars:
      cars?.map((car, index) => {
        const before = a?.cars?.[index];
        // Cars go back to their marks in one jump.
        if (!before || Math.hypot(car.x - before.x, car.z - before.z) > 3) return car;
        return {
          ...car,
          x: mix(before.x, car.x, amount),
          z: mix(before.z, car.z, amount),
          heading: mixAngle(before.heading, car.heading, amount),
          steer: mix(before.steer, car.steer, amount),
          // It turns the wheels, and counts from a new place when a car is sent home.
          progress:
            Math.abs(car.progress - before.progress) > 3
              ? car.progress
              : mix(before.progress, car.progress, amount),
        };
      }) ?? null,
  };
}

/** A curve that matches the train's speed at both ends, so its speed never jumps. */
function trainBetween(
  a: AttractionSnapshot | undefined,
  b: AttractionSnapshot | undefined,
  t: number,
  seconds: number,
  length: number,
): TrainView | undefined {
  if (!b?.train) return undefined;
  if (!a?.train) return b.train;
  let travelled = b.train.distance - a.train.distance;
  if (travelled < -length / 2) travelled += length;
  if (travelled > length / 2) travelled -= length;
  // A train put back in the station did not drive there.
  if (Math.abs(travelled) > 60 * Math.max(seconds, 1 / 30)) return b.train;
  const distance =
    a.train.distance +
    (t ** 3 - 2 * t ** 2 + t) * a.train.speed * seconds +
    (3 * t ** 2 - 2 * t ** 3) * travelled +
    (t ** 3 - t ** 2) * b.train.speed * seconds;
  return {
    distance: ((distance % length) + length) % length,
    speed: mix(a.train.speed, b.train.speed, t),
  };
}
