import type { DefinitionFor } from '../content/schema.ts';
import { UP } from '../vector.ts';
import type { Vector } from '../vector.ts';
import { actorFrame, actorPoses, actorProblems } from './actors.ts';
import { easedTravel, smoothstep } from './engine.ts';
import type { PartPose, RideEngine, SeatPose } from './engine.ts';
import { GROUND, move, radians, seatAt, turn } from './frame.ts';
import type { Frame } from './frame.ts';
import { lineThrough } from './line.ts';
import type { Line } from './line.ts';
import { slantedWalls, wallDistance, wallsOf } from './walls.ts';

type Definition = DefinitionFor<'show'>;
type Row = Definition['motion']['rows'][number];

const BEND = 0.35;
/** Seconds to reach walking pace, to turn round in front of a seat, and to sit down. */
const EASE = 0.6;
const TURNING = 0.6;
const SITTING = 0.9;
/** Nobody comes closer than this to somebody else, or to a seat that is not theirs. */
const APART = 0.45;

interface Trip {
  readonly line: Line;
  readonly from: number;
  readonly metres: number;
  readonly sets: number;
  readonly arrives: number;
}

interface Place {
  readonly row: Row;
  /** The seat on a platform that is standing still, facing the show. */
  readonly seat: Frame;
  readonly inward: Trip;
  readonly outward: Trip;
}

interface Programme {
  readonly places: readonly Place[];
  readonly begins: number;
  readonly ends: number;
  readonly seconds: number;
}

const toVector = ([x, y, z]: readonly [number, number, number]): Vector => ({ x, y, z });

/** How much further away a place counts as if it is not level with the row. */
const OUT_OF_LINE = 20;

/**
 * Where people leave a way to walk along a row: the corner that the place comes after, and the
 * place itself. It is level with the row if it can be, because nobody climbs over the seats.
 */
function leaveAt(
  way: readonly Vector[],
  { x, z }: Vector,
  facing: Vector,
): { corner: number; at: Vector } {
  let best = { corner: 0, at: way[0] as Vector };
  let least = Infinity;
  const flat = (at: Vector): [number, number] => {
    const [dx, dz] = [at.x - x, at.z - z];
    return [dx * facing.z - dz * facing.x, (dx * facing.x + dz * facing.z) * OUT_OF_LINE];
  };
  for (let corner = 0; corner < way.length - 1; corner++) {
    const [a, b] = [way[corner] as Vector, way[corner + 1] as Vector];
    const [[ax, az], [bx, bz]] = [flat(a), flat(b)];
    const [dx, dz] = [bx - ax, bz - az];
    const size = dx * dx + dz * dz || 1;
    const share = Math.min(1, Math.max(0, (-ax * dx - az * dz) / size));
    const away = Math.hypot(ax + dx * share, az + dz * share);
    if (away >= least) continue;
    const at = {
      x: a.x + (b.x - a.x) * share,
      y: a.y + (b.y - a.y) * share,
      z: a.z + (b.z - a.z) * share,
    };
    [best, least] = [{ corner, at }, away];
  }
  return best;
}

/** The way as far as a place on it. A corner right beside the place would leave no room to turn. */
const upTo = (way: readonly Vector[], at: Vector): Vector[] => {
  const last = way.at(-1);
  const isBeside = way.length > 1 && last && Math.hypot(last.x - at.x, last.z - at.z) < BEND / 2;
  return [...(isBeside ? way.slice(0, -1) : way), at];
};

const secondsFor = (metres: number, pace: number): number => metres / pace + EASE;

/** Works out everybody's walk. Those who share a way keep the same distance apart all along it. */
function plan({ motion }: Definition): Programme {
  const { pace, spacing, waitsAt, legroom, rows, showSeconds } = motion;
  const [wayIn, wayOut] = [motion.wayIn.map(toVector), motion.wayOut.map(toVector)];
  const seats = rows.flatMap((row) =>
    Array.from({ length: row.seats }, (_, index) => {
      const middle = turn(move(GROUND, row.x, row.y, row.z), 'y', radians(row.faces));
      const seat = move(middle, (index - (row.seats - 1) / 2) * row.gap, 0, 0);
      const front = { ...move(seat, 0, 0, -legroom).at, y: row.floor };
      const facing = seatAt(middle).forward;
      const enter = leaveAt(wayIn, front, facing);
      const leave = leaveAt(wayOut, front, facing);
      return {
        row,
        seat,
        into: lineThrough([...upTo(wayIn.slice(0, enter.corner + 1), enter.at), front], BEND),
        out: lineThrough(
          [front, ...upTo(wayOut.slice(leave.corner + 1).reverse(), leave.at).reverse()],
          BEND,
        ),
      };
    }),
  );
  // Whoever goes furthest leads the way in, and whoever has the shortest way out leaves first.
  const order = (score: (seat: (typeof seats)[number]) => number) => {
    const sorted = [...seats].sort((a, b) => score(a) - score(b));
    return new Map(sorted.map((seat, index) => [seat, index]));
  };
  const inward = order(({ into }) => -into.length);
  const outward = order(({ out }) => out.length);
  const trips = seats.map((seat) => {
    const from = waitsAt - (inward.get(seat) as number) * spacing;
    const metres = seat.into.length - from;
    return { line: seat.into, from, metres, sets: 0, arrives: secondsFor(metres, pace) };
  });
  const begins = Math.max(...trips.map(({ arrives }) => arrives)) + TURNING + SITTING;
  const ends = begins + showSeconds;
  const out = new Map<(typeof seats)[number], Trip>();
  let last = -Infinity;
  for (const [seat, rank] of outward) {
    const { length } = seat.out;
    // The moment of passing any shared place, if everybody walked the whole way at full pace.
    const passes = Math.max(ends + SITTING + TURNING + length / pace, last + spacing / pace);
    last = passes;
    const sets = passes - length / pace;
    const metres = length - rank * spacing;
    out.set(seat, {
      line: seat.out,
      from: 0,
      metres,
      sets,
      arrives: sets + secondsFor(metres, pace),
    });
  }
  return {
    places: seats.map((seat, index) => ({
      row: seat.row,
      seat: seat.seat,
      inward: trips[index] as Trip,
      outward: out.get(seat) as Trip,
    })),
    begins,
    ends,
    seconds: Math.max(...[...out.values()].map(({ arrives }) => arrives)) + 0.2,
  };
}

const known = new WeakMap<Definition, Programme>();
/** When the show begins and ends, and where everybody walks. */
export function programmeOf(definition: Definition): Programme {
  let programme = known.get(definition);
  if (!programme) known.set(definition, (programme = plan(definition)));
  return programme;
}

const showTime = (definition: Definition, seconds: number): number => {
  const { begins } = programmeOf(definition);
  return Math.min(definition.motion.showSeconds, Math.max(0, seconds - begins));
};

function platformAt(definition: Definition, index: number, seconds: number): Frame {
  const { pivot, ride } = definition.motion.platforms[
    index
  ] as Definition['motion']['platforms'][number];
  return actorFrame(ride, showTime(definition, seconds), move(GROUND, ...pivot));
}

function walking({ line, from, metres, sets }: Trip, pace: number, seconds: number): SeatPose {
  const total = secondsFor(metres, pace);
  const walked = from + pace * easedTravel(seconds - sets, total, EASE);
  const { position, forward } = line.at(walked);
  return { position, forward, up: UP, stance: 'walk', walked };
}

/** Turns on the spot, from one level direction to another. */
function turned(from: Vector, to: Vector, share: number): Vector {
  const angle = Math.atan2(from.x * to.z - from.z * to.x, from.x * to.x + from.z * to.z) * share;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return { x: from.x * cos - from.z * sin, y: 0, z: from.z * cos + from.x * sin };
}

function seatPose(definition: Definition, index: number, seconds: number): SeatPose {
  const { begins, ends, places, seconds: whole } = programmeOf(definition);
  const place = places[index];
  if (!place) throw new Error(`${definition.name} has no seat ${index}`);
  const { inward, outward, row, seat } = place;
  const { pace, platforms, legroom } = definition.motion;
  const time = Math.min(whole, Math.max(0, seconds));
  const facing = seatAt(seat).forward;
  const stands = outward.sets - TURNING;
  if (time <= inward.arrives) return walking(inward, pace, time);
  if (time >= outward.sets) return walking(outward, pace, time);
  if (time < inward.arrives + TURNING || time >= stands) {
    const isIn = time < stands;
    const trip = isIn ? inward : outward;
    const pose = walking(trip, pace, isIn ? inward.arrives : outward.sets);
    const share = smoothstep((isIn ? time - inward.arrives : outward.sets - time) / TURNING);
    return { ...pose, forward: turned(pose.forward, facing, share) };
  }
  const sinks = smoothstep((time - inward.arrives - TURNING) / SITTING);
  const seated = Math.min(sinks, smoothstep((stands - time) / SITTING));
  const gaze = radians(row.gaze ?? 0) * seated;
  if (seated < 1 || row.platform === undefined || time < begins || time > ends) {
    // They sit back from exactly where they stood, so that nobody jumps.
    return { ...seatAt(move(seat, 0, 0, -legroom * (1 - seated))), seated, gaze };
  }
  const [x, y, z] = (platforms[row.platform] as (typeof platforms)[number]).pivot;
  const { at } = seat;
  const base = move(platformAt(definition, row.platform, time), at.x - x, at.y - y, at.z - z);
  const { position, forward, up } = seatAt(seat);
  return {
    ...seatAt(turn(base, 'y', radians(row.faces))),
    seated: 1,
    gaze,
    rest: { position, forward, up },
  };
}

const middleSeat = (rows: readonly Row[], index: number): number =>
  rows.slice(0, index).reduce((sum, { seats }) => sum + seats, 0) +
  Math.floor((rows[index] as Row).seats / 2);

export const show: RideEngine<'show'> = {
  flow: 'together',
  interval: () => 0,
  seats: ({ motion }) => motion.rows.reduce((sum, { seats }) => sum + seats, 0),
  duration: (definition) => programmeOf(definition).seconds,
  /** The rows are listed from the front to the back. */
  ends: ({ motion: { rows } }) => ({
    front: middleSeat(rows, 0),
    back: middleSeat(rows, rows.length - 1),
  }),
  seatPose,
  walls: ({ motion }) => wallsOf(motion),

  parts(definition, seconds): PartPose[] {
    const { platforms, actors, house } = definition.motion;
    const time = showTime(definition, seconds);
    return [
      ...platforms.flatMap(({ pivot, ride }) => actorPoses(ride, time, move(GROUND, ...pivot))),
      ...actors.flatMap((actor) => actorPoses(actor, time)),
      ...house.flatMap((actor) => actorPoses(actor, seconds)),
    ];
  },

  problems(definition) {
    const { motion, duration, name } = definition;
    const { platforms, actors, house, showSeconds, rows, waitsAt, spacing } = motion;
    if (rows.some(({ platform }) => platform !== undefined && !platforms[platform])) {
      return ['a row stands on a platform that is not there'];
    }
    const { seconds, places } = programmeOf(definition);
    const problems = [...platforms.map(({ ride }) => ride), ...actors].flatMap((actor) =>
      actorProblems(actor, showSeconds, name),
    );
    problems.push(...slantedWalls(motion.walls));
    problems.push(...house.flatMap((actor) => actorProblems(actor, seconds, name)));
    if (Math.abs(seconds - duration) > 1) {
      problems.push(`the show takes ${seconds.toFixed(1)} seconds, but duration says otherwise`);
    }
    if ((places.length - 1) * spacing > waitsAt + 1e-6) {
      problems.push('the line on the way in is too short for the whole audience');
    }
    if (places.some(({ outward }) => outward.metres < 0)) {
      problems.push('the line on the way out is too short for the whole audience');
    }
    const blocks = wallsOf(motion);
    for (let time = 0; time <= seconds; time += 0.2) {
      const poses = places.map((_, index) => seatPose(definition, index, time));
      for (const { position: at, stance } of poses) {
        const isBlocked = ({ bottom, top }: (typeof blocks)[number]) =>
          bottom < at.y + 1.7 && top > at.y + 0.1;
        if (stance !== 'walk') continue;
        if (blocks.some((wall) => isBlocked(wall) && wallDistance(wall, at.x, at.z) < 0.22)) {
          const where = `${at.x.toFixed(1)}, ${at.z.toFixed(1)}`;
          return [...problems, `the audience would walk into a wall at ${where}`];
        }
      }
      for (const [a, one] of poses.entries()) {
        for (const [b, two] of poses.entries()) {
          if (
            b > a &&
            Math.hypot(one.position.x - two.position.x, one.position.z - two.position.z) < APART
          ) {
            return [
              ...problems,
              `seats ${a} and ${b} get in each other’s way after ${time.toFixed(1)} s`,
            ];
          }
          if (a === b || one.stance !== 'walk') continue;
          const { at } = (places[b] as Place).seat;
          if (Math.hypot(one.position.x - at.x, one.position.z - at.z) < APART) {
            return [...problems, `seat ${a} walks through seat ${b} after ${time.toFixed(1)} s`];
          }
        }
      }
    }
    return problems;
  },
};
