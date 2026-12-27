import type { DefinitionFor } from '../content/schema.ts';
import { createRandom, nextRandom } from '../random.ts';
import { UP } from '../vector.ts';
import type { Vector } from '../vector.ts';
import { actorPoses } from './actors.ts';
import type { Inside, RideEngine, SeatPose } from './engine.ts';
import { facing, radians, seatAt } from './frame.ts';
import { lineThrough } from './line.ts';
import type { Line } from './line.ts';
import { slantedWalls, wallDistance, wallsOf } from './walls.ts';

type Definition = DefinitionFor<'walk-through'>;
type Floor = Definition['motion']['floors'][number];

/** How tightly people walk round a corner. */
const BEND = 0.45;
/** Speeds at the top and the bottom of a slide, in metres per second. */
const SLIDE = [1, 3.6] as const;
/** The highest step up that still counts as the same floor. Matches what the Avatar can climb. */
const STEP_UP = 0.45;
/** Room that a walking person needs on each side. */
const SHOULDERS = 0.22;
const HEAD = 1.7;
/** Metres each side of somebody that decide which way they face, which rounds off sharp turns. */
const TURNS_OVER = [-0.3, -0.15, 0, 0.15, 0.3];

/** One stretch of a walk, or a pause where `from` and `to` are the same place. */
interface Leg {
  readonly begins: number;
  readonly seconds: number;
  readonly from: number;
  readonly to: number;
  readonly slides: boolean;
}

interface Walk {
  readonly places: readonly string[];
  readonly line: Line;
  readonly legs: readonly Leg[];
  readonly seconds: number;
}

interface Building {
  readonly walks: readonly Walk[];
  readonly inside: Inside;
}

function heightOf({ from, to, height, slope, bobs }: Floor, x: number, z: number, clock?: number) {
  let y = height;
  if (slope) {
    const axis = slope.along === 'x' ? 0 : 1;
    const share = ((axis === 0 ? x : z) - from[axis]) / (to[axis] - from[axis]);
    y += (slope.height - height) * Math.min(1, Math.max(0, share));
  }
  if (bobs && clock !== undefined) {
    y += bobs.amount * Math.sin((clock / bobs.period + (bobs.offset ?? 0)) * Math.PI * 2);
  }
  return y;
}

const covers = ({ from, to }: Floor, x: number, z: number): boolean =>
  x >= Math.min(from[0], to[0]) - 1e-6 &&
  x <= Math.max(from[0], to[0]) + 1e-6 &&
  z >= Math.min(from[1], to[1]) - 1e-6 &&
  z <= Math.max(from[1], to[1]) + 1e-6;

/** The highest floor that somebody at this height could be standing on. */
export function floorAt(
  floors: readonly Floor[],
  x: number,
  z: number,
  from: number,
  clock?: number,
): number {
  let best = -Infinity;
  for (const floor of floors) {
    if (!covers(floor, x, z)) continue;
    // Whether it is within reach must not depend on how far a moving floor has risen.
    if (heightOf(floor, x, z) <= from + STEP_UP + (floor.bobs?.amount ?? 0)) {
      best = Math.max(best, heightOf(floor, x, z, clock));
    }
  }
  // Nobody can step off the edge of a floor.
  return best === -Infinity ? Infinity : best;
}

/** Every way on from each place, and how many places away the end is. */
function mapOf({ motion: { links, end } }: Definition) {
  const ways = new Map<string, { to: string; slides: boolean }[]>();
  const add = (from: string, to: string, slides: boolean) =>
    void ways.set(from, [...(ways.get(from) ?? []), { to, slides }]);
  for (const { from, to, slide = false } of links) {
    add(from, to, slide);
    if (!slide) add(to, from, false);
  }
  const far = new Map([[end, 0]]);
  for (const place of far.keys()) {
    for (const [from, onward] of ways) {
      if (far.has(from) || !onward.some(({ to }) => to === place)) continue;
      far.set(from, (far.get(place) as number) + 1);
    }
  }
  return { ways, far };
}

/**
 * Chooses a way through, like somebody who has never been here before. They sometimes take a wrong
 * turning, and walk back when there is nothing new ahead. They never try the same way twice, so
 * they always get out in the end.
 */
function explore(definition: Definition, run: number): string[] {
  const { start, end, wrong } = definition.motion;
  const { ways, far } = mapOf(definition);
  let random = createRandom(run * 7919 + 17);
  const roll = () => {
    const next = nextRandom(random);
    random = next.state;
    return next.value;
  };
  roll();
  const seen = new Set([start]);
  const walk = [start];
  let trail = [start];
  while (trail.length > 0 && trail.at(-1) !== end) {
    const here = trail.at(-1) as string;
    const options = (ways.get(here) ?? []).filter(({ to }) => !seen.has(to));
    if (options.length === 0) {
      trail.pop();
      const back = trail.at(-1);
      if (back !== undefined) walk.push(back);
      continue;
    }
    const nearest = Math.min(...options.map(({ to }) => far.get(to) ?? Infinity));
    const good = options.filter(({ to }) => (far.get(to) ?? Infinity) === nearest);
    const others = options.filter((option) => !good.includes(option));
    const list = others.length > 0 && roll() < wrong ? others : good;
    const next = list[Math.floor(roll() * list.length)] as (typeof options)[number];
    seen.add(next.to);
    walk.push(next.to);
    // There is no going back up a slide.
    trail = next.slides ? [next.to] : [...trail, next.to];
  }
  return walk;
}

/** Moves a walk to the left of the middle, and works out when people get to each part of it. */
function plan(definition: Definition, run: number): Walk {
  const { places, lane, links, pace, pauses = {} } = definition.motion;
  const names = explore(definition, run);
  const spots = names.map((name): Vector => {
    const [x, y, z] = places[name] as [number, number, number];
    return { x, y, z };
  });
  const slidesFrom = (index: number) =>
    links.some(({ from, to, slide }) => slide && from === names[index] && to === names[index + 1]);
  /** The direction to the left of one stretch of the walk. */
  const left = (index: number) => {
    const [a, b] = [spots[index] as Vector, spots[index + 1] as Vector];
    const size = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    return { x: (b.z - a.z) / size, z: -(b.x - a.x) / size };
  };
  const corners: Vector[] = [];
  const cornerOf: number[] = [];
  spots.forEach((spot, index) => {
    const isEnd = index === 0 || index === spots.length - 1;
    if (isEnd || slidesFrom(index) || slidesFrom(index - 1)) {
      cornerOf.push(corners.length);
      corners.push(spot);
      return;
    }
    const [a, b] = [left(index - 1), left(index)];
    const agree = a.x * b.x + a.z * b.z;
    const shifted = (x: number, z: number) => ({
      x: spot.x + x * lane,
      y: spot.y,
      z: spot.z + z * lane,
    });
    if (agree < -0.5) corners.push(shifted(a.x, a.z), shifted(b.x, b.z));
    else corners.push(shifted((a.x + b.x) / (1 + agree), (a.z + b.z) / (1 + agree)));
    cornerOf.push(corners.length - 1);
  });
  const line = lineThrough(corners, BEND);

  // Stops along the line where something changes: slides, and places to look at something.
  const legs: Leg[] = [];
  let [begins, from] = [0, 0];
  const add = (to: number, slides: boolean, seconds: number) => {
    if (seconds <= 0) return;
    legs.push({ begins, seconds, from, to, slides });
    begins += seconds;
    from = to;
  };
  /** Finds a corner on the finished line, looking only at what is still ahead. */
  const metresTo = (index: number): number => {
    const spot = corners[cornerOf[index] as number] as Vector;
    let [best, least] = [from, Infinity];
    let before = 0;
    for (let corner = 1; corner <= (cornerOf[index] as number); corner++) {
      const [a, b] = [corners[corner - 1] as Vector, corners[corner] as Vector];
      before += Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    }
    // Rounded corners make the line shorter than the straight way, but only by a little.
    for (let metres = Math.max(from, before * 0.8 - 2); metres <= before + 0.05; metres += 0.02) {
      const { position } = line.at(metres);
      const away = Math.hypot(position.x - spot.x, position.y - spot.y, position.z - spot.z);
      if (away < least - 1e-6) [best, least] = [metres, away];
    }
    return best;
  };
  names.forEach((name, index) => {
    const pause = names.indexOf(name) === index ? pauses[name] : undefined;
    if (pause) {
      const to = metresTo(index);
      add(to, false, (to - from) / pace);
      add(to, false, pause * (0.6 + ((run * 0.37) % 0.8)));
    }
    if (!slidesFrom(index)) return;
    const top = metresTo(index);
    add(top, false, (top - from) / pace);
    const bottom = metresTo(index + 1);
    add(bottom, true, (2 * (bottom - top)) / (SLIDE[0] + SLIDE[1]));
  });
  add(line.length, false, (line.length - from) / pace);
  return { places: names, line, legs, seconds: begins };
}

const buildingOf = (() => {
  const known = new WeakMap<Definition, Building>();
  return (definition: Definition): Building => {
    let building = known.get(definition);
    if (!building) known.set(definition, (building = survey(definition)));
    return building;
  };
})();

function survey(definition: Definition): Building {
  const { motion } = definition;
  const { avatar, floors, variety } = motion;
  const [x, y, z] = avatar.start;
  const faces = radians(avatar.faces);
  return {
    walks: Array.from({ length: variety }, (_, run) => plan(definition, run)),
    inside: {
      walls: wallsOf(motion),
      start: { x, y, z },
      forward: { x: -Math.sin(faces), y: 0, z: -Math.cos(faces) },
      out: { x: avatar.out[0], z: avatar.out[1], within: avatar.within },
      heightAt: (px, pz, from, clock) => floorAt(floors, px, pz, from, clock),
    },
  };
}

/** The walk that somebody takes. Every one of them is used in turn. */
export function walkOf(definition: Definition, run: number): Walk {
  const { walks } = buildingOf(definition);
  return walks[((run % walks.length) + walks.length) % walks.length] as Walk;
}

function placeOn({ line, legs, seconds }: Walk, pace: number, time: number) {
  const now = Math.min(seconds, Math.max(0, time));
  const leg = legs.findLast(({ begins }) => begins <= now) ?? (legs[0] as Leg);
  const spent = Math.min(leg.seconds, now - leg.begins);
  const metres = leg.slides
    ? SLIDE[0] * spent + ((SLIDE[1] - SLIDE[0]) * spent * spent) / (2 * leg.seconds)
    : Math.min(leg.to - leg.from, pace * spent);
  const along = Math.min(leg.to, leg.from + metres);
  const way = TURNS_OVER.map((metres) => line.at(along + metres).forward).reduce((a, b) => ({
    x: a.x + b.x,
    y: 0,
    z: a.z + b.z,
  }));
  const size = Math.hypot(way.x, way.z);
  const { position, forward } = line.at(along);
  return {
    position,
    along,
    slides: leg.slides,
    forward: size > 0.05 ? { x: way.x / size, y: 0, z: way.z / size } : forward,
  };
}

export const walkThrough: RideEngine<'walk-through'> = {
  flow: 'one-by-one',
  interval: ({ motion }) => motion.interval,
  /** As many as fit inside at once, with the interval kept between them. */
  seats: (definition) =>
    Math.floor(walkThrough.duration(definition) / definition.motion.interval) + 1,
  duration: (definition) => Math.max(...buildingOf(definition).walks.map(({ seconds }) => seconds)),
  runTime: (definition, run) => walkOf(definition, run).seconds,

  seatPose(definition, _seat, seconds, live): SeatPose {
    const { floors, pace } = definition.motion;
    const walk = walkOf(definition, live?.run ?? 0);
    const { position, along, forward, slides } = placeOn(walk, pace, seconds);
    if (slides) {
      const { position: ahead } = walk.line.at(along + 0.3);
      const { position: behind } = walk.line.at(along - 0.3);
      const down = { x: ahead.x - behind.x, y: ahead.y - behind.y, z: ahead.z - behind.z };
      return { ...seatAt(facing(position, down), 'slide'), walked: along };
    }
    const floor = floorAt(floors, position.x, position.z, position.y, live?.clock);
    return {
      position: { ...position, y: Number.isFinite(floor) ? floor : position.y },
      forward,
      up: UP,
      stance: 'walk',
      walked: along,
    };
  },

  parts: ({ motion }, seconds) => motion.actors.flatMap((actor) => actorPoses(actor, seconds)),
  inside: (definition) => buildingOf(definition).inside,

  problems(definition) {
    const { motion } = definition;
    const { links, places, start, end, floors, pace } = motion;
    const problems = slantedWalls(motion.walls);
    const named = [start, end, ...links.flatMap(({ from, to }) => [from, to])];
    const lost = named.filter((name) => !places[name]);
    if (lost.length > 0) return [...problems, `there is no place called ${lost.join(', ')}`];
    const { far } = mapOf(definition);
    const stuck = Object.keys(places).filter((name) => !far.has(name));
    if (stuck.length > 0) return [...problems, `nobody could get out from ${stuck.join(', ')}`];
    const real = walkThrough.duration(definition);
    if (Math.abs(real - definition.duration) > 1) {
      problems.push(
        `the longest walk takes ${real.toFixed(1)} seconds, but duration says otherwise`,
      );
    }
    const { walks, inside } = buildingOf(definition);
    const found = new Set<string>();
    for (const walk of walks) {
      for (let time = 0; time < walk.seconds; time += 0.15) {
        const { position, slides } = placeOn(walk, pace, time);
        const { x, z } = position;
        const floor = floorAt(floors, x, z, position.y);
        const where = `${x.toFixed(1)}, ${z.toFixed(1)}`;
        if (!slides && Math.abs(floor - position.y) > 0.5) found.add(`no floor at ${where}`);
        const isBlocked = inside.walls.some(
          (wall) =>
            wall.top > position.y + 0.1 &&
            wall.bottom < position.y + HEAD &&
            wallDistance(wall, x, z) < SHOULDERS,
        );
        if (isBlocked) found.add(`people would walk into a wall at ${where}`);
      }
    }
    const { start: first, forward } = inside;
    if (
      inside.walls.some((wall) => wallDistance(wall, first.x + forward.x * 0.1, first.z) < 0.36)
    ) {
      problems.push('the Avatar would start in a wall');
    }
    return [...problems, ...[...found].slice(0, 6)];
  },
};
