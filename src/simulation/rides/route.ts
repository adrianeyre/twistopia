import type { Actor, DefinitionFor, RouteMotion } from '../content/schema.ts';
import { UP, length, mix, normalise, subtract } from '../vector.ts';
import type { Vector } from '../vector.ts';
import { actorPoses, actorProblems } from './actors.ts';
import type { RideEngine, SeatPose, Trip } from './engine.ts';
import { facing, partAt } from './frame.ts';

type Definition = DefinitionFor<'route'>;
type Section = RouteMotion['sections'][number];
type Moving = Exclude<Section, { kind: 'gather' }>;

/** One section of the route, as one lane sees it. */
interface Way {
  readonly section: Section;
  /** Seconds for the quickest rider. A wait is worked out later. */
  readonly seconds: number;
  readonly metres: number;
  readonly walkedBefore: number;
  /** `share` runs from 0 to 1 by distance. */
  at(share: number): Vector;
}

interface Leg extends Way {
  readonly begins: number;
  /** For a race: how far a rider gets ahead of an even pace part-way down, then back to it. */
  readonly surge: number;
}

function helixAt(from: Vector, section: Extract<Section, { kind: 'helix' }>, share: number) {
  const angle = Math.atan2(from.x, from.z) + section.turns * Math.PI * 2 * share;
  const radius = Math.hypot(from.x, from.z);
  const along = radius + (section.endRadius - radius) * share;
  return {
    x: Math.sin(angle) * along,
    y: from.y + (section.endHeight - from.y) * share,
    z: Math.cos(angle) * along,
  };
}

/** A smooth curve through every point, with places found by distance. */
function curveThrough(points: readonly Vector[]): (share: number) => Vector {
  const each = 40;
  const slope = (index: number): Vector => {
    const [a, b] = [
      points[Math.max(0, index - 1)] as Vector,
      points[Math.min(points.length - 1, index + 1)] as Vector,
    ];
    return subtract(b, a);
  };
  /** Slopes are for each metre, so that points need not be evenly spaced. */
  const slopes = points.map((_, index) => {
    const way = slope(index);
    const from = points[Math.max(0, index - 1)] as Vector;
    const here = points[index] as Vector;
    const to = points[Math.min(points.length - 1, index + 1)] as Vector;
    const size = length(subtract(here, from)) + length(subtract(to, here));
    return { x: way.x / size, y: way.y / size, z: way.z / size };
  });
  const line: Vector[] = [];
  points.slice(1).forEach((b, index) => {
    const a = points[index] as Vector;
    const [from, to] = [slopes[index] as Vector, slopes[index + 1] as Vector];
    const size = length(subtract(b, a));
    for (let step = index === 0 ? 0 : 1; step <= each; step++) {
      const t = step / each;
      const [h0, h1] = [2 * t ** 3 - 3 * t ** 2 + 1, t ** 3 - 2 * t ** 2 + t];
      const [h2, h3] = [3 * t ** 2 - 2 * t ** 3, t ** 3 - t ** 2];
      const along = (axis: 'x' | 'y' | 'z') =>
        a[axis] * h0 + from[axis] * size * h1 + b[axis] * h2 + to[axis] * size * h3;
      line.push({ x: along('x'), y: along('y'), z: along('z') });
    }
  });
  const reached = [0];
  line.slice(1).forEach((point, index) => {
    reached.push((reached[index] as number) + length(subtract(point, line[index] as Vector)));
  });
  const total = reached.at(-1) as number;
  return (share) => {
    const wanted = Math.min(1, Math.max(0, share)) * total;
    let [low, high] = [0, line.length - 1];
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if ((reached[middle] as number) <= wanted) low = middle;
      else high = middle;
    }
    const [from, to] = [reached[low] as number, reached[high] as number];
    const between = to > from ? (wanted - from) / (to - from) : 0;
    return mix(line[low] as Vector, line[high] as Vector, between);
  };
}

function measure(at: (share: number) => Vector): number {
  const pieces = 400;
  let total = 0;
  for (let piece = 0; piece < pieces; piece++) {
    total += length(subtract(at((piece + 1) / pieces), at(piece / pieces)));
  }
  return total;
}

const lanesOf = ({ motion }: Definition): readonly number[] => motion.lanes ?? [0];

function shapeOf(from: Vector, section: Moving, lane: number): (share: number) => Vector {
  const place = ([x, y, z]: readonly [number, number, number]) => ({ x: x + lane, y, z });
  if (section.kind === 'helix') return (share) => helixAt(from, section, share);
  if (section.kind === 'line') return (share) => mix(from, place(section.to), share);
  return curveThrough([from, ...section.through.map(place)]);
}

/** Every section for one lane, before anybody waits or races. */
const waysOf = (() => {
  const known = new WeakMap<Definition, Map<number, readonly Way[]>>();
  return (definition: Definition, lane: number): readonly Way[] => {
    let lanes = known.get(definition);
    if (!lanes) known.set(definition, (lanes = new Map()));
    const before = lanes.get(lane);
    if (before) return before;
    const [x, y, z] = definition.motion.start;
    let from: Vector = { x, y, z };
    let walkedBefore = 0;
    const ways = definition.motion.sections.map((section): Way => {
      const start = from;
      if (section.kind === 'gather') {
        return { section, seconds: 0, metres: 0, walkedBefore, at: () => start };
      }
      const isLaned = 'laned' in section && section.laned === true;
      const at = shapeOf(start, section, isLaned ? (lanesOf(definition)[lane] as number) : 0);
      const metres = measure(at);
      const seconds = (2 * metres) / (section.speed + section.endSpeed);
      const way: Way = { section, seconds, metres, walkedBefore, at };
      from = at(1);
      if (section.stance === 'walk') walkedBefore += metres;
      return way;
    });
    lanes.set(lane, ways);
    return ways;
  };
})();

/** A number from 0 to 1 that is always the same for the same rider, but different for the next. */
function luck(run: number, salt: number): number {
  let mixed = Math.imul(run + 1, 0x9e3779b1) ^ Math.imul(salt + 7, 0x85ebca6b);
  mixed = Math.imul(mixed ^ (mixed >>> 15), 0x2c1b3c6d);
  mixed = Math.imul(mixed ^ (mixed >>> 12), 0x297a2d39);
  return ((mixed ^ (mixed >>> 15)) >>> 0) / 4294967296;
}

/** The whole route of one rider, with the time that each section begins. */
function timeLegs(definition: Definition, run: number): readonly Leg[] {
  const { interval } = definition.motion;
  const lanes = lanesOf(definition).length;
  const lane = run % lanes;
  const group = run - lane;
  /** When each lane reaches the current section, counted from when the group's first rider left. */
  const clocks = Array.from({ length: lanes }, (_, each) => each * interval);
  return waysOf(definition, lane).map((way, index): Leg => {
    const begins = (clocks[lane] as number) - lane * interval;
    const { section } = way;
    if (section.kind === 'gather') {
      const ready = Math.max(...clocks) + section.seconds;
      clocks.forEach((_, each) => (clocks[each] = ready + each * (section.apart ?? 0)));
      const ends = (clocks[lane] as number) - lane * interval;
      return { ...way, begins, seconds: ends - begins, surge: 0 };
    }
    const race = section.kind === 'curve' ? (section.race ?? 0) : 0;
    const slowed = (each: number) => 1 + race * luck(group + each, index);
    clocks.forEach((_, each) => {
      const { seconds } = waysOf(definition, each)[index] as Way;
      clocks[each] = (clocks[each] as number) + seconds * slowed(each);
    });
    const surge = race * (luck(run, index + 100) - 0.5) * 1.6;
    return { ...way, begins, seconds: way.seconds * slowed(lane), surge };
  });
}

/** Routes of recent riders. Every rider of a Ride with no lanes has the same one. */
const legsOf = (() => {
  const known = new WeakMap<Definition, Map<number, readonly Leg[]>>();
  const kept = 128;
  return (definition: Definition, run: number): readonly Leg[] => {
    let runs = known.get(definition);
    if (!runs) known.set(definition, (runs = new Map()));
    const key = definition.motion.lanes ? run : 0;
    let legs = runs.get(key);
    if (!legs) {
      if (runs.size >= kept) runs.clear();
      runs.set(key, (legs = timeLegs(definition, key)));
    }
    return legs;
  };
})();

const secondsOf = (definition: Definition, run: number): number => {
  const last = legsOf(definition, run).at(-1) as Leg;
  return last.begins + last.seconds;
};

/** How far off the ground somebody is who hops along a section. */
function hopAt(section: Moving, along: number): number {
  if (section.kind === 'helix' || !section.hops) return 0;
  const { count, height } = section.hops;
  const hop = (along * count) % 1;
  return 4 * height * hop * (1 - hop);
}

function placeAt(definition: Definition, run: number, seconds: number) {
  const legs = legsOf(definition, run);
  const leg = legs.findLast(({ begins }) => begins <= seconds) ?? (legs[0] as Leg);
  const { section } = leg;
  if (section.kind === 'gather') {
    return { position: leg.at(0), stance: section.stance, walked: leg.walkedBefore };
  }
  const elapsed = Math.min(leg.seconds, Math.max(0, seconds - leg.begins));
  const even = leg.seconds > 0 ? elapsed / leg.seconds : 1;
  const share = even + (leg.surge * Math.sin(even * Math.PI * 2)) / (Math.PI * 2);
  const { speed, endSpeed, stance } = section;
  // The usual sum for a steady change of speed, as a share of the section's length.
  const along = (share * (2 * speed + (endSpeed - speed) * share)) / (speed + endSpeed);
  const ground = leg.at(leg.metres > 0 ? Math.min(1, along) : 1);
  const hop = hopAt(section, along);
  return {
    position: hop > 0 ? { ...ground, y: ground.y + hop } : ground,
    stance,
    walked: leg.walkedBefore + (stance === 'walk' ? along * leg.metres : 0),
  };
}

/** Looking a little behind and ahead rounds off the corners where two sections meet. */
const TURN_SECONDS = 0.3;

function poseAt(definition: Definition, run: number, seconds: number): SeatPose {
  const time = Math.min(secondsOf(definition, run), Math.max(0, seconds));
  const { position, stance, walked } = placeAt(definition, run, time);
  const way = subtract(
    placeAt(definition, run, time + TURN_SECONDS).position,
    placeAt(definition, run, time - TURN_SECONDS).position,
  );
  const flat = length({ ...way, y: 0 });
  const ahead = flat > 1e-6 ? way : { x: 0, y: 0, z: 1 };
  if (stance !== 'slide') {
    return { position, forward: normalise({ ...ahead, y: 0 }), up: UP, stance, walked };
  }
  const forward = normalise(ahead);
  const level = Math.hypot(forward.x, forward.z);
  // Leaning back with the slope of the slide.
  const up = {
    x: (-forward.x / level) * forward.y,
    y: level,
    z: (-forward.z / level) * forward.y,
  };
  return { position, forward, up, stance, walked };
}

/** When the first slide begins. */
const slideStart = (definition: Definition, run: number): number =>
  legsOf(definition, run).find(({ section }) => section.stance === 'slide')?.begins ?? 0;

/** Scenery never stops, so its keys must loop and its movements may take any time. */
function sceneryProblems({ limbs = [], ...actor }: Actor): string[] {
  return [actor, ...limbs].flatMap(({ part, keys, loops }) => {
    if (!keys) return [];
    if (!loops) return [`${part} must loop, because the Ride never begins again`];
    return actorProblems({ part, keys, loops }, keys.at(-1)?.at ?? 0, 'the scenery');
  });
}

export const route: RideEngine<'route'> = {
  flow: 'one-by-one',
  interval: ({ motion }) => motion.interval,
  onBeat: ({ motion }) => motion.lanes !== undefined,
  /** As many as fit on the route at once, with the interval kept between them. */
  seats: (definition) => Math.floor(route.duration(definition) / definition.motion.interval) + 1,

  /** The longest that anybody could take. */
  duration(definition) {
    const slowest = definition.motion.sections.reduce((sum, section, index) => {
      if (section.kind !== 'curve') return sum;
      return sum + (section.race ?? 0) * (waysOf(definition, 0)[index] as Way).seconds;
    }, 0);
    const runs = lanesOf(definition).map((_, run) => secondsOf(definition, run));
    return Math.max(...runs) + slowest;
  },

  runTime: secondsOf,
  seatPose: (definition, _seat, seconds, live) => poseAt(definition, live?.run ?? 0, seconds),

  parts(definition, seconds, live) {
    const { mat, actors = [] } = definition.motion;
    const scenery = actors.flatMap((actor) => actorPoses(actor, seconds));
    if (!mat) return scenery;
    // With nobody to follow, one lies ready at the top of each lane.
    const waiting = (): Trip[] =>
      lanesOf(definition).map((_, run) => ({ run, seconds: slideStart(definition, run) }));
    const mats = (live?.trips ?? waiting()).flatMap(({ run, seconds: since }) => {
      const { position, forward, up, stance } = poseAt(definition, run, since);
      return stance === 'slide' ? [partAt(mat, facing(position, forward, up))] : [];
    });
    return [...scenery, ...mats];
  },

  problems(definition) {
    const problems: string[] = [];
    const real = route.duration(definition);
    if (Math.abs(real - definition.duration) > 1) {
      problems.push(`the route takes ${real.toFixed(1)} seconds, but duration says otherwise`);
    }
    const { lanes, interval, sections, actors = [] } = definition.motion;
    problems.push(...actors.flatMap(sceneryProblems));
    if (lanes && Math.abs(interval * 60 - Math.round(interval * 60)) > 1e-6) {
      problems.push('the interval must be a whole number of steps, which are 1/60 of a second');
    }
    if (!lanes && sections.some((section) => section.kind === 'gather')) {
      problems.push('riders can gather only on a Ride with lanes');
    }
    return problems;
  },
};
