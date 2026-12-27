import type { DefinitionFor } from '../content/schema.ts';
import { add, cross, distance, length, normalise, scale, subtract } from '../vector.ts';
import type { Vector } from '../vector.ts';
import { gapBetween } from './clearance.ts';
import type { Line } from './clearance.ts';
import type { PartPose, RideEngine } from './engine.ts';
import { GROUND, facing, move, partAt, radians, seatAt, turn } from './frame.ts';
import type { Axis, Frame } from './frame.ts';

type Definition = DefinitionFor<'thrill'>;
type Joint = Definition['motion']['joints'][number];
type Key = NonNullable<Joint['keys']>[number];

const TURN = Math.PI * 2;
/** The hardest that riders may be pushed, in metres per second each second. Four and a half g. */
export const HARDEST_PUSH = 45;

/**
 * The speed at which a joint passes through each of its keys. It stops for a moment wherever it
 * turns back, and at both ends, and never goes further than a key. This is the usual rule for
 * smooth curves that must not overshoot (Fritsch and Carlson's).
 */
const speedsOf = (() => {
  const known = new WeakMap<readonly Key[], readonly number[]>();
  return (keys: readonly Key[]): readonly number[] => {
    let speeds = known.get(keys);
    if (!speeds) {
      speeds = keys.map(({ at, to }, index) => {
        const [before, after] = [keys[index - 1], keys[index + 1]];
        if (!before || !after) return 0;
        const [near, far] = [at - before.at, after.at - at];
        const [a, b] = [(to - before.to) / near, (after.to - to) / far];
        if (a * b <= 0) return 0;
        const [p, q] = [2 * far + near, far + 2 * near];
        return (p + q) / (p / a + q / b);
      });
      known.set(keys, speeds);
    }
    return speeds;
  };
})();

/** How far a joint has moved, in degrees or metres. */
export function valueAt(keys: readonly Key[], seconds: number): number {
  const next = keys.findIndex(({ at }) => at > seconds);
  if (next === 0) return keys[0]?.to ?? 0;
  if (next < 0) return keys.at(-1)?.to ?? 0;
  const [a, b] = [keys[next - 1] as Key, keys[next] as Key];
  const speeds = speedsOf(keys);
  const span = b.at - a.at;
  const t = (seconds - a.at) / span;
  const [leave, arrive] = [speeds[next - 1] as number, speeds[next] as number];
  return (
    a.to * (1 + 2 * t) * (1 - t) ** 2 +
    b.to * t * t * (3 - 2 * t) +
    span * (leave * t * (1 - t) ** 2 + arrive * t * t * (t - 1))
  );
}

/** What is wrong with a list of keys, in words that follow the name of what they move. */
export function keyProblems(
  keys: readonly Key[],
  { kind, late = 0, duration }: { kind: 'turn' | 'slide'; late?: number; duration: number },
): string[] {
  const problems: string[] = [];
  const [first, last] = [keys[0], keys.at(-1)];
  if (!first || !last) return problems;
  if (first.at !== 0 || first.to !== 0) problems.push('does not begin at rest');
  if (keys.some(({ at }, index) => index > 0 && at <= (keys[index - 1] as Key).at)) {
    problems.push('has keys that are out of order');
  }
  if (last.at + late > duration) problems.push('does not stop in time');
  if (kind === 'turn' ? last.to % 360 !== 0 : last.to !== 0) {
    problems.push('does not end where it began');
  }
  return problems;
}

/** Turns a frame about one of its own directions until it is as near to upright as it can be. */
const upright = (frame: Frame, axis: Axis): Frame =>
  turn(
    frame,
    axis,
    axis === 'x' ? Math.atan2(frame.z.y, frame.y.y) : Math.atan2(-frame.x.y, frame.y.y),
  );

/** One copy of a joint, after it has moved. */
interface Held {
  readonly frame: Frame;
  /** The same joint with every lean and tumble left out, which gives the level way to face. */
  readonly level: Frame;
}

function jointsAt({ motion }: Definition, seconds: number): Map<string, Held[]> {
  const all = new Map<string, Held[]>([['ground', [{ frame: GROUND, level: GROUND }]]]);
  let last = 'ground';
  for (const {
    name,
    on,
    copies = 1,
    place,
    tilt,
    hangs,
    kind,
    axis,
    keys,
    lag = 0,
  } of motion.joints) {
    const carriers = all.get(on ?? last) ?? [];
    all.set(
      name,
      carriers.flatMap((carrier) =>
        Array.from({ length: copies }, (_, copy) => {
          const round = (copy / copies) * TURN;
          let frame = move(turn(carrier.frame, 'y', round), ...place);
          let level = turn(carrier.level, 'y', round);
          if (tilt) frame = turn(frame, 'x', radians(tilt));
          if (hangs) {
            frame = upright(frame, axis);
            level = frame;
          }
          const moved = keys ? valueAt(keys, seconds - copy * lag) : 0;
          if (kind === 'slide') {
            const along = (own: string) => (own === axis ? moved : 0);
            frame = move(frame, along('x'), along('y'), along('z'));
          } else {
            frame = turn(frame, axis, radians(moved));
            if (axis === 'y') level = turn(level, 'y', radians(moved));
          }
          return { frame, level };
        }),
      ),
    );
    last = name;
  }
  return all;
}

/** Every link of every cord. */
function linksAt({ motion }: Definition, joints: ReadonlyMap<string, readonly Held[]>): PartPose[] {
  return (motion.cords ?? []).flatMap(({ part, from, to, links }) => {
    const near = joints.get(from.on) ?? [];
    return (joints.get(to.on) ?? []).flatMap(({ frame }, copy) => {
      const a = move((near[copy % near.length] as Held).frame, ...from.at).at;
      const along = subtract(move(frame, ...to.at).at, a);
      const way = normalise(along);
      // Any direction across the cord will do, as long as it is not the cord's own.
      const ahead = cross(way, Math.abs(way.z) < 0.9 ? GROUND.z : GROUND.x);
      return Array.from({ length: links }, (_, link) =>
        partAt(part, facing(add(a, scale(along, (link + 0.5) / links)), ahead, way)),
      );
    });
  });
}

const seatedOn = (definition: Definition, seconds: number): readonly Held[] =>
  jointsAt(definition, seconds).get(definition.motion.joints.at(-1)?.name ?? '') ?? [];

interface Body {
  readonly on: string;
  readonly radius: number;
  readonly line: Line;
}

function bodiesAt(definition: Definition, seconds: number): Body[] {
  const joints = jointsAt(definition, seconds);
  return definition.motion.bodies.flatMap(({ on, from, to, radius }) =>
    (joints.get(on) ?? []).map(({ frame }) => ({
      on,
      radius,
      line: [move(frame, ...from).at, move(frame, ...to).at] as const,
    })),
  );
}

const SAMPLES_EACH_SECOND = 40;

function clearanceProblems(definition: Definition): string[] {
  const { duration, motion, size, height } = definition;
  const problems = new Set<string>();
  // A joint may touch only what it is hinged to.
  const hinged = new Set(
    motion.joints.flatMap(({ name, on }, index) => {
      const carrier = on ?? motion.joints[index - 1]?.name ?? 'ground';
      return [`${name} ${carrier}`, `${carrier} ${name}`];
    }),
  );
  let before = bodiesAt(definition, 0);
  for (let sample = 1; sample <= duration * SAMPLES_EACH_SECOND; sample++) {
    const now = bodiesAt(definition, sample / SAMPLES_EACH_SECOND);
    // Between two moments, things can get closer by no more than half of what they moved.
    const strayed = now.map(({ line }, index) => {
      const old = (before[index] as Body).line;
      return Math.max(distance(line[0], old[0]), distance(line[1], old[1])) / 2;
    });
    now.forEach((a, i) => {
      if (a.on === 'ground') return;
      for (const { x, y, z } of a.line) {
        if (y - a.radius - (strayed[i] as number) < 0)
          problems.add(`${a.on} would go into the ground`);
        if (y + a.radius > height) problems.add(`${a.on} goes higher than the height given`);
        if (
          Math.abs(x) + a.radius > size.width * 1.5 ||
          Math.abs(z) + a.radius > size.depth * 1.5
        ) {
          problems.add(`${a.on} goes outside the Ride`);
        }
      }
      now.forEach((b, j) => {
        // Two bodies that are not on the ground are compared once only.
        if ((b.on !== 'ground' && j <= i) || hinged.has(`${a.on} ${b.on}`)) return;
        // Bars on one copy of a joint never move apart. Those of other copies must stay clear.
        if (a.on === b.on && isSameCopy(definition, now, i, j)) return;
        const gap = gapBetween(a.line, b.line) - (strayed[i] as number) - (strayed[j] as number);
        if (gap < a.radius + b.radius)
          problems.add(
            `${a.on} would hit ${b.on === 'ground' ? 'something that stands still' : b.on}`,
          );
      });
    });
    before = now;
  }
  return [...problems];
}

/** Copies of one body are next to each other, so a place in its run says which copy it is on. */
function isSameCopy(definition: Definition, all: readonly Body[], i: number, j: number): boolean {
  const { on } = all[i] as Body;
  const own = definition.motion.bodies.filter((body) => body.on === on).length;
  const first = all.findIndex((body) => body.on === on);
  const copies = all.filter((body) => body.on === on).length / own;
  return (i - first) % copies === (j - first) % copies;
}

function pushProblems(definition: Definition): string[] {
  const step = 1 / 30;
  // Not every joint carries riders, so the seats themselves say how many there are.
  const last = thrill.seats(definition) - 1;
  for (const seat of [0, definition.motion.seats.length - 1, last]) {
    const at = (time: number): Vector => thrill.seatPose(definition, seat, time).position;
    for (let time = step; time < definition.duration; time += step) {
      const bend = subtract(add(at(time - step), at(time + step)), scale(at(time), 2));
      if (length(bend) / step ** 2 > HARDEST_PUSH) return ['riders would be pushed too hard'];
    }
  }
  return [];
}

export const thrill: RideEngine<'thrill'> = {
  flow: 'together',
  interval: () => 0,
  seats: (definition) => seatedOn(definition, 0).length * definition.motion.seats.length,
  duration: ({ duration }) => duration,

  seatPose(definition, seat, seconds) {
    const { seats, stance } = definition.motion;
    const held = seatedOn(definition, seconds)[Math.floor(seat / seats.length)];
    const place = seats[seat % seats.length];
    if (!held || !place) throw new Error(`${definition.name} has no seat ${seat}`);
    const [frame, level] = [held.frame, held.level].map((own) =>
      turn(move(own, place.x, place.y, place.z), 'y', radians(place.faces)),
    ) as [Frame, Frame];
    // It is given all through the ride, so that a level view never jumps as somebody goes over.
    return seatAt(frame, stance, scale(level.z, -1));
  },

  parts(definition, seconds) {
    const joints = jointsAt(definition, seconds);
    return [
      ...definition.motion.joints.flatMap(({ name, part }) =>
        part ? (joints.get(name) ?? []).map(({ frame }) => partAt(part, frame)) : [],
      ),
      ...linksAt(definition, joints),
    ];
  },

  problems(definition) {
    const { motion, duration } = definition;
    const problems: string[] = [];
    const names = new Set(['ground']);
    for (const { name, on, keys = [], kind, axis, hangs, copies = 1, lag = 0 } of motion.joints) {
      if (names.has(name)) problems.push(`two joints are called ${name}`);
      if (on && !names.has(on)) problems.push(`${name} is on ${on}, which is not before it`);
      names.add(name);
      if (hangs && (kind !== 'turn' || axis === 'y')) {
        problems.push(`${name} cannot hang unless it turns about its X or Z axis`);
      }
      const late = lag * (copies - 1);
      problems.push(
        ...keyProblems(keys, { kind, late, duration }).map((problem) => `${name} ${problem}`),
      );
    }
    for (const { part, from, to } of motion.cords ?? []) {
      for (const { on } of [from, to]) {
        if (!names.has(on)) problems.push(`${part} is fixed to ${on}, which is not a joint`);
      }
    }
    for (const { on } of motion.bodies) {
      if (!names.has(on)) problems.push(`a body is on ${on}, which is not a joint`);
    }
    if (problems.length > 0) return problems;
    return [...clearanceProblems(definition), ...pushProblems(definition)];
  },
};
