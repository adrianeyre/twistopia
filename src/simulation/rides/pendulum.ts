import type { DefinitionFor } from '../content/schema.ts';
import { easedTravel, smoothstep } from './engine.ts';
import type { RideEngine } from './engine.ts';
import { GROUND, move, partAt, radians, seatAt, turn } from './frame.ts';
import type { Frame } from './frame.ts';

type Definition = DefinitionFor<'pendulum'>;
type Disc = NonNullable<Definition['motion']['disc']>;
type Floor = NonNullable<Disc['floor']>;
type Cradle = NonNullable<Definition['motion']['cradle']>;

/** The swing from hanging straight down, in radians. Positive lifts the +X end. */
export function swingAngle({ motion, duration }: Definition, seconds: number): number {
  const time = Math.min(duration, Math.max(0, seconds));
  const buildUp = smoothstep(time / motion.buildUpSeconds);
  // Brakes take a steady share of the height, so the swing dies away without a jolt.
  const slowDown = smoothstep((duration - time) / motion.slowDownSeconds);
  const largest = (motion.maxAngle * Math.PI) / 180;
  return largest * buildUp * slowDown * Math.sin((time / motion.period) * Math.PI * 2);
}

const rowsOf = ({ motion }: Definition) => motion.rows ?? [];

function seatPlace(definition: Definition, seat: number) {
  let index = seat;
  for (const row of rowsOf(definition)) {
    if (index < row.seats) {
      return { x: row.x, y: row.y, z: ((index + 0.5) / row.seats - 0.5) * row.width };
    }
    index -= row.seats;
  }
  throw new Error(`There is no seat ${seat}`);
}

const seatsBefore = (definition: Definition, row: number) =>
  rowsOf(definition)
    .slice(0, row)
    .reduce((sum, { seats }) => sum + seats, 0);

/** The axle, turned with the arm that swings from it. */
const armFrame = (definition: Definition, seconds: number): Frame =>
  turn(move(GROUND, 0, definition.motion.axleHeight, 0), 'z', swingAngle(definition, seconds));

/** How far a disc has spun, in radians. */
export function spinAngle({ motion, duration }: Definition, seconds: number): number {
  const { disc } = motion;
  if (!disc) return 0;
  const share = easedTravel(seconds, duration, disc.easeSeconds) / (duration - disc.easeSeconds);
  return share * disc.turns * Math.PI * 2;
}

/** The middle of a ring of seats. It spins on the end of the arm. */
const discFrame = (definition: Definition, disc: Disc, seconds: number): Frame =>
  turn(move(armFrame(definition, seconds), 0, disc.y, 0), 'y', spinAngle(definition, seconds));

/** How far through its turns a turning part of the frame is, from 0 to 1. */
function turnedShare({ motion, duration }: Definition, seconds: number): number {
  const ease = Math.min(motion.buildUpSeconds, motion.slowDownSeconds, duration / 2);
  return easedTravel(seconds, duration, ease) / (duration - ease);
}

/** Height of the floor that people board a disc from. */
function floorHeight({ duration }: Definition, floor: Floor, seconds: number): number {
  const near = Math.min(seconds, duration - seconds);
  return floor.height - floor.drop * smoothstep(near / floor.seconds);
}

/** The pins of a cradle, for one angle of its arms. It tips by less than they do. */
function cradleFrame({ motion }: Definition, { arm, level }: Cradle, angle: number): Frame {
  const pins = move(turn(move(GROUND, 0, motion.axleHeight, 0), 'z', angle), 0, -arm, 0);
  return turn(pins, 'z', -angle * level);
}

/** Somewhere to sit in one row out of several, counting along each row in turn. */
function cradleSeat({ rows }: Cradle, seat: number) {
  let index = seat;
  for (const row of rows) {
    if (index < row.seats) return { row, x: ((index + 0.5) / row.seats - 0.5) * row.width };
    index -= row.seats;
  }
  throw new Error(`There is no seat ${seat}`);
}

const FEET = { ahead: 0.65, below: 0.4 };

function discProblems(definition: Definition, disc: Disc): string[] {
  const { motion, duration } = definition;
  // Feet reach furthest where people face out, and backs where they face in.
  const reach = disc.radius + (disc.faces === 'out' ? FEET.ahead : 0.35);
  const isInside =
    Math.hypot(disc.y - FEET.below, reach) <= motion.hull.below && reach <= motion.hull.halfWidth;
  const problems = isInside ? [] : ['the ring of seats is outside the hull'];
  const { floor } = disc;
  if (!floor) return problems;
  const steps = Math.ceil(duration * 10);
  const isStruck = Array.from({ length: steps + 1 }, (_, step) => (step / steps) * duration).some(
    (seconds) => {
      const angle = Math.abs(swingAngle(definition, seconds));
      const lowest = (FEET.below - disc.y) * Math.cos(angle) + reach * Math.sin(angle);
      return motion.axleHeight - lowest < floorHeight(definition, floor, seconds) + 0.02;
    },
  );
  return isStruck ? [...problems, 'the ring of seats would touch the floor'] : problems;
}

/** Tries every angle, because a cradle that stays part-level does not move in a plain circle. */
function cradleProblems(definition: Definition, cradle: Cradle): string[] {
  const problems = new Set<string>();
  const { motion, size } = definition;
  const { halfLength, halfWidth } = motion.hull;
  for (let degrees = -motion.maxAngle; degrees <= motion.maxAngle; degrees += 0.5) {
    const frame = cradleFrame(definition, cradle, radians(degrees));
    for (const x of [-halfLength, halfLength]) {
      for (const y of [-cradle.below, cradle.above]) {
        const { at } = move(frame, x, y, 0);
        if (at.y < 0.3) problems.add('the moving part would touch the ground');
        if (Math.abs(at.x) > (size.width * 3) / 2) problems.add('it would swing outside the Ride');
      }
    }
    // The axle, seen from the cradle, has to stay outside it.
    const [dx, dy] = [-frame.at.x, motion.axleHeight - frame.at.y];
    const across = Math.abs(dx * frame.x.x + dy * frame.x.y);
    const up = dx * frame.y.x + dy * frame.y.y;
    if (across < halfLength + 0.3 && up < cradle.above + 0.3 && up > -cradle.below - 0.3) {
      problems.add('the moving part would touch its axle');
    }
  }
  for (const { width, y, z } of cradle.rows) {
    if (width / 2 > halfLength || Math.abs(z) > halfWidth || y > cradle.above || y < -cradle.below)
      problems.add('a row of seats is outside the hull');
  }
  return [...problems];
}

export const pendulum: RideEngine<'pendulum'> = {
  flow: 'together',
  interval: () => 0,
  seats: (definition) =>
    definition.motion.disc?.seats ??
    definition.motion.cradle?.rows.reduce((sum, { seats }) => sum + seats, 0) ??
    seatsBefore(definition, rowsOf(definition).length),
  duration: ({ duration }) => duration,
  ends: (definition) =>
    definition.motion.rows && {
      front: seatsBefore(definition, definition.motion.rows.length - 1),
      back: 0,
    },

  seatPose(definition, seat, seconds) {
    const { disc, cradle } = definition.motion;
    if (disc) {
      const round = (seat / disc.seats) * Math.PI * 2;
      const place = turn(discFrame(definition, disc, seconds), 'y', round);
      const facing = disc.faces === 'out' ? Math.PI : 0;
      return seatAt(turn(move(place, 0, 0, disc.radius), 'y', facing));
    }
    if (cradle) {
      const { row, x } = cradleSeat(cradle, seat);
      const frame = cradleFrame(definition, cradle, swingAngle(definition, seconds));
      return seatAt(turn(move(frame, x, row.y, row.z), 'y', radians(row.faces)));
    }
    const { x, y, z } = seatPlace(definition, seat);
    // Both ends face the middle, as on a real swinging ship.
    const facing = x > 0 ? Math.PI / 2 : -Math.PI / 2;
    return seatAt(turn(move(armFrame(definition, seconds), x, y, z), 'y', facing));
  },

  parts(definition, seconds) {
    const { disc, cradle, turning = [] } = definition.motion;
    return [
      partAt('swing', armFrame(definition, seconds)),
      ...(disc ? [partAt('disc', discFrame(definition, disc, seconds))] : []),
      ...(disc?.floor
        ? [partAt('floor', move(GROUND, 0, floorHeight(definition, disc.floor, seconds), 0))]
        : []),
      ...(cradle
        ? [partAt('cradle', cradleFrame(definition, cradle, swingAngle(definition, seconds)))]
        : []),
      ...turning.map(({ part, place, axis, turns }) =>
        partAt(
          part,
          turn(
            move(GROUND, ...place),
            axis,
            turnedShare(definition, seconds) * turns * Math.PI * 2,
          ),
        ),
      ),
    ];
  },

  problems(definition) {
    const { motion, duration } = definition;
    const problems: string[] = [];
    const { hull, frame, axleHeight, rows, disc, cradle } = motion;
    if ([rows, disc, cradle].filter(Boolean).length !== 1) {
      problems.push('it needs either rows, a disc or a cradle');
    }
    if (motion.buildUpSeconds + motion.slowDownSeconds > duration) {
      problems.push('it slows down before it has finished building up');
    }
    // The hull stays within a circle round the axle, so it clears the ground at every angle.
    if (!cradle && axleHeight - hull.below < 0.3) {
      problems.push('the moving part would touch the ground');
    }
    if (frame.legZ - hull.halfWidth < 0.3) problems.push('the moving part would touch its frame');
    if (rows?.some(({ x, y }) => Math.hypot(x, y) > hull.below)) {
      problems.push('a row of seats is outside the hull');
    }
    if (disc && disc.easeSeconds * 2 > duration) {
      problems.push('easeSeconds leaves no time at full speed');
    }
    if (disc) problems.push(...discProblems(definition, disc));
    if (cradle) problems.push(...cradleProblems(definition, cradle));
    return problems;
  },
};
