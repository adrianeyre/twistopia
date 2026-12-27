import type { DefinitionFor } from '../content/schema.ts';
import { carTimes, smoothstep } from './engine.ts';
import type { RideEngine } from './engine.ts';
import { GROUND, move, partAt, radians, seatAt, turn } from './frame.ts';
import type { Frame } from './frame.ts';

type Definition = DefinitionFor<'big-wheel'>;

type Point = { readonly x: number; readonly y: number };

const TURN = Math.PI * 2;

/** How many wheels share the cabins. */
const wheelsOf = ({ motion }: Definition) => (motion.pair ? 2 : 1);

/**
 * How far round from the bottom a cabin is, in radians, when it set off `seconds` ago. The wheel
 * either stops while each cabin loads, or keeps turning slowly enough to step in.
 */
export function wheelAngle(definition: Definition, seconds: number): number {
  const { boarding, loading } = definition.motion;
  // Two wheels take turns to load, so each has half of the cabins and twice as long for each.
  const interval = definition.motion.interval * wheelsOf(definition);
  const cabins = definition.motion.cabins / wheelsOf(definition);
  if (loading === 'moving') return ((seconds + boarding / 2) / (interval * cabins)) * TURN;
  const stops = Math.floor(seconds / interval);
  const share = smoothstep((seconds - stops * interval) / (interval - boarding));
  return ((stops + share) / cabins) * TURN;
}

/** The axle of a wheel. In a pair, the first is on the left. */
const axleX = ({ motion }: Definition, wheel: number) =>
  motion.pair ? (wheel - 0.5) * motion.pair.apart : 0;

/** The second wheel of a pair is a reflection of the first. */
const wayOf = (wheel: number) => (wheel === 0 ? 1 : -1);

/** The pin that a cabin hangs from. It never tips, so the cabin stays level. */
function cabinAt(definition: Definition, seconds: number, run: number): Frame {
  const { radius, axleHeight, spins = 0 } = definition.motion;
  // Cabins that set off before the count began have a run below zero.
  const wheels = wheelsOf(definition);
  const wheel = ((run % wheels) + wheels) % wheels;
  const angle = wheelAngle(definition, seconds);
  const x = axleX(definition, wheel) + Math.sin(angle) * radius * wayOf(wheel);
  const pin = move(GROUND, x, axleHeight - Math.cos(angle) * radius, 0);
  return spins ? turn(pin, 'y', angle * spins) : pin;
}

export const bigWheel: RideEngine<'big-wheel'> = {
  flow: 'by-car',
  interval: ({ motion }) => motion.interval,
  seats: ({ motion }) => motion.seats.length,
  cars: ({ motion }) => motion.cabins,
  boarding: ({ motion }) => motion.boarding,
  /** Once round, less the time that the cabin takes to load again. */
  duration: ({ motion }) => motion.interval * motion.cabins - motion.boarding,

  seatPose(definition, seat, seconds, live) {
    const place = definition.motion.seats[seat];
    if (!place) throw new Error(`${definition.name} has no seat ${seat}`);
    const cabin = cabinAt(definition, seconds, live?.run ?? 0);
    return seatAt(turn(move(cabin, place.x, place.y, place.z), 'y', radians(place.faces)));
  },

  parts(definition, seconds) {
    const { motion } = definition;
    const { axleHeight, shapes, interval, gears = [] } = motion;
    return [
      ...Array.from({ length: wheelsOf(definition) }, (_, wheel) => {
        const angle = wheelAngle(definition, seconds - wheel * interval) * wayOf(wheel);
        return partAt(
          'wheel',
          turn(move(GROUND, axleX(definition, wheel), axleHeight, 0), 'z', angle),
        );
      }),
      ...gears.map(({ x, y, z, turns }, index) =>
        partAt(
          `gear-${index}`,
          turn(move(GROUND, x, y, z), 'z', wheelAngle(definition, seconds) * turns),
        ),
      ),
      ...carTimes(seconds, { ...motion, cars: motion.cabins }).map(({ car, seconds: since }) =>
        partAt(`cabin-${car % shapes}`, cabinAt(definition, since, car)),
      ),
    ];
  },

  problems(definition) {
    const { motion } = definition;
    const problems: string[] = [];
    const { radius, axleHeight, cabin, gap, spins, pair } = motion;
    const cabins = motion.cabins / wheelsOf(definition);
    if (!Number.isInteger(cabins)) problems.push('two wheels cannot share an odd number of cabins');
    if (pair && pair.apart - radius * 2 < cabin.width + 0.1)
      problems.push('the cabins of one wheel would touch the other');
    if (axleHeight - radius - cabin.below < 0.1) problems.push('a cabin would touch the ground');
    // The rims turn on either side of the cabins, and nothing else reaches out as far as they do.
    const across = spins ? Math.max(cabin.width, cabin.depth) : cabin.depth;
    if (gap - across < 0.1) problems.push('a cabin would touch the wheel');
    if (
      motion.seats.some(
        ({ x, z }) => Math.abs(x) > cabin.width / 2 || Math.abs(z) > cabin.depth / 2,
      )
    )
      problems.push('a seat is outside its cabin');
    // Cabins stay upright, so two of them touch only if they are close both across and in height.
    const step = TURN / cabins;
    for (let turned = 0; turned < cabins; turned += 0.02) {
      const [a, b] = [turned * step, (turned + 1) * step].map((extra) => ({
        x: Math.sin(extra) * radius,
        y: Math.cos(extra) * radius,
      })) as [Point, Point];
      const isClose =
        Math.abs(a.x - b.x) < cabin.width + 0.1 &&
        Math.abs(a.y - b.y) < cabin.above + cabin.below + 0.1;
      if (isClose) return [...problems, 'two cabins would touch'];
    }
    return problems;
  },
};
