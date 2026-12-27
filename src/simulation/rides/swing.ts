import type { DefinitionFor } from '../content/schema.ts';
import { cross, normalise } from '../vector.ts';
import { corners, overlap } from './boxes.ts';
import type { Box } from './boxes.ts';
import { easedTravel, smoothstep } from './engine.ts';
import type { RideEngine } from './engine.ts';
import { GROUND, move, partAt, radians, seatAt, turn } from './frame.ts';
import type { Frame } from './frame.ts';

type Definition = DefinitionFor<'swing'>;
type Row = Definition['motion']['rows'][number];

const TURN = Math.PI * 2;
const GRAVITY = 9.81;

/** Radians turned at full speed in each second. */
const fullSpeed = ({ motion, duration }: Definition) =>
  (motion.turns * TURN) / (duration - motion.easeSeconds);

/** How far the ring has turned, in radians. */
export const ringAngle = (definition: Definition, seconds: number): number =>
  easedTravel(seconds, definition.duration, definition.motion.easeSeconds) * fullSpeed(definition);

/** How fast the ring is turning, in radians a second. */
export const ringSpeed = (definition: Definition, seconds: number): number => {
  const { duration, motion } = definition;
  const ramp = (left: number) => smoothstep(left / motion.easeSeconds);
  return fullSpeed(definition) * ramp(seconds) * ramp(duration - seconds);
};

/**
 * Eases from 0 to 1 so gently that even the push on a rider begins and ends at nothing. A plain
 * `smoothstep` would change the weight of the chairs at once, and jerk them on their chains.
 */
const gently = (value: number): number => {
  const t = Math.min(1, Math.max(0, value));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

/** From 0 to 1 and back again: how much of a climb or a lean there is. */
const shareOf = (
  { duration }: Definition,
  { after, seconds: over }: { after: number; seconds: number },
  seconds: number,
) => gently((seconds - after) / over) * gently((duration - after - seconds) / over);

const liftOf = (definition: Definition, seconds: number): number => {
  const { climb } = definition.motion;
  return climb ? climb.height * shareOf(definition, climb, seconds) : 0;
};

/** The middle of the ring, level with the pins, leaning but not turned. */
function ringFrame(definition: Definition, seconds: number): Frame {
  const { ringHeight, tilt } = definition.motion;
  const middle = move(GROUND, 0, ringHeight + liftOf(definition, seconds), 0);
  if (!tilt) return middle;
  const way = (seconds / definition.duration) * tilt.turns * TURN;
  const lean = radians(tilt.degrees) * shareOf(definition, tilt, seconds);
  return turn(turn(turn(middle, 'y', way), 'x', lean), 'y', -way);
}

/** The pin that a chair hangs from. */
function pinAt(definition: Definition, row: Row, index: number, seconds: number): Frame {
  const angle = ringAngle(definition, seconds) + ((index + row.offset) / row.chairs) * TURN;
  return move(turn(ringFrame(definition, seconds), 'y', angle), 0, 0, row.radius);
}

/**
 * How far out from the middle a chair settles, in metres. The chain points along the pull that the
 * rider feels: gravity downwards, and outwards the speed squared times the distance out. Swinging
 * out makes that distance longer, so it works outwards until the two agree.
 */
function settle(pin: number, chain: number, speed: number, weight: number): number {
  let out = pin;
  for (let turn_ = 0; turn_ < 60; turn_++) {
    const pull = speed * speed * out;
    const next = pin + (chain * pull) / Math.hypot(pull, weight);
    if (next - out < 1e-7) return next;
    out = next;
  }
  return out;
}

/** The frame of a chair's chains: its origin is the pin, and the chair is straight below it. */
export function chairFrame(
  definition: Definition,
  row: Row,
  index: number,
  seconds: number,
): Frame {
  const { at } = pinAt(definition, row, index, seconds);
  // On a leaning or climbing ring, the pin also speeds up and slows down on its way up and down.
  const gap = 0.05;
  const [before, after] = [-gap, gap].map(
    (shift) => pinAt(definition, row, index, seconds + shift).at.y,
  ) as [number, number];
  const weight = GRAVITY + (before + after - 2 * at.y) / gap ** 2;
  const speed = ringSpeed(definition, seconds);
  const gain = ringSpeed(definition, seconds + gap) - ringSpeed(definition, seconds - gap);
  const pin = Math.hypot(at.x, at.z);
  const [outX, outZ] = [at.x / pin, at.z / pin];
  const out = settle(pin, row.chain, speed, weight);
  const [inward, along] = [speed * speed * out, (gain / (gap * 2)) * out];
  // Riders travel towards +X where they are in front of the middle.
  const ahead = { x: outZ, y: 0, z: -outX };
  const y = normalise({
    x: ahead.x * along - outX * inward,
    y: weight,
    z: ahead.z * along - outZ * inward,
  });
  const x = normalise(cross(ahead, y));
  return { at, x, y, z: cross(x, y) };
}

const chairsOf = ({ motion }: Definition) =>
  motion.rows.flatMap((row) => Array.from({ length: row.chairs }, (_, index) => ({ row, index })));

/** The space that a chair and its riders fill, and the space that its chains fill. */
export function chairBoxes(definition: Definition, row: Row, index: number, seconds: number) {
  const { width, above, below, ahead, behind } = definition.motion.chair;
  const frame = chairFrame(definition, row, index, seconds);
  const box = (from: number, to: number, wide: number, front: number, back: number): Box => ({
    frame: move(frame, 0, (from + to) / 2, (back - front) / 2),
    half: [wide / 2, (to - from) / 2, (back + front) / 2],
  });
  const seat = -row.chain;
  return {
    chair: box(seat - below, seat + above, width, ahead, behind),
    chains: box(seat + above, 0, width * 0.6, 0.2, 0.2),
  };
}

export const swing: RideEngine<'swing'> = {
  flow: 'together',
  interval: () => 0,
  seats: ({ motion }) =>
    motion.rows.reduce((sum, { chairs }) => sum + chairs, 0) * motion.chair.riders,
  duration: ({ duration }) => duration,

  seatPose(definition, seat, seconds) {
    const { riders, width } = definition.motion.chair;
    const chair = chairsOf(definition)[Math.floor(seat / riders)];
    if (!chair) throw new Error(`${definition.name} has no seat ${seat}`);
    const right = (((seat % riders) + 0.5) / riders - 0.5) * width;
    const frame = chairFrame(definition, chair.row, chair.index, seconds);
    return seatAt(move(frame, right, -chair.row.chain, 0));
  },

  parts(definition, seconds) {
    const { motion } = definition;
    return [
      partAt('ring', turn(ringFrame(definition, seconds), 'y', ringAngle(definition, seconds))),
      ...(motion.climb
        ? [partAt('lift', move(GROUND, 0, motion.ringHeight + liftOf(definition, seconds), 0))]
        : []),
      ...chairsOf(definition).map(({ row, index }) =>
        partAt(
          `chair-${motion.rows.indexOf(row) * motion.shapes + (index % motion.shapes)}`,
          chairFrame(definition, row, index, seconds),
        ),
      ),
    ];
  },

  problems(definition) {
    const { motion, duration, size } = definition;
    if (motion.easeSeconds * 2 > duration) return ['easeSeconds leaves no time at full speed'];
    for (const change of [motion.climb, motion.tilt]) {
      if (change && (change.after + change.seconds) * 2 > duration) {
        return ['it starts to come down before it has finished going up'];
      }
    }
    const problems = new Set<string>();
    if (motion.rows.some(({ chain }) => chain <= motion.chair.above)) {
      problems.add('a chain is too short for a rider to sit under it');
    }
    const edge = (Math.min(size.width, size.depth) * 3) / 2;
    const steps = Math.ceil(duration * 4);
    const chairs = chairsOf(definition);
    for (let step = 0; step <= steps; step++) {
      const seconds = (step / steps) * duration;
      const boxes = chairs.map(({ row, index }) => chairBoxes(definition, row, index, seconds));
      for (const [index, { chair, chains }] of boxes.entries()) {
        for (const { x, y, z } of corners(chair)) {
          const out = Math.hypot(x, z);
          if (y < motion.floor + 0.04) problems.add('a chair would touch the floor');
          if (out < motion.tower.radius + 0.1) problems.add('a chair would touch the tower');
          if (out > edge) problems.add('a chair would swing outside the Ride');
        }
        // Each pair needs to be looked at only once.
        for (const other of boxes.slice(index + 1)) {
          if (
            overlap(chair, other.chair) ||
            overlap(chair, other.chains) ||
            overlap(chains, other.chair)
          ) {
            problems.add('two chairs would touch');
          }
        }
      }
    }
    return [...problems];
  },
};
