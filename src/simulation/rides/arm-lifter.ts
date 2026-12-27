import type { DefinitionFor } from '../content/schema.ts';
import { flat, gapBetween } from './clearance.ts';
import type { Line } from './clearance.ts';
import { easedTravel, smoothstep } from './engine.ts';
import type { PartPose, RideEngine, RideLive } from './engine.ts';
import { GROUND, move, partAt, radians, seatAt, turn } from './frame.ts';
import type { Frame } from './frame.ts';

type Definition = DefinitionFor<'arm-lifter'>;

const TURN = Math.PI * 2;
/** The fastest that a car may take off or land, in metres per second. */
const GENTLEST_LANDING = 1.6;

/** How much of all its turning the Ride has done, from 0 to 1. */
const progress = ({ duration, motion }: Definition, seconds: number): number =>
  easedTravel(seconds, duration, motion.easeSeconds) / (duration - motion.easeSeconds);

/** How high a car that nobody controls would like to be, from 0 to 1. */
function ownHeight(definition: Definition, car: number, seconds: number): number {
  const { rises, waves, arms } = definition.motion;
  const share = rises * progress(definition, seconds) + (waves * car) / arms.count;
  return 0.5 - 0.5 * Math.cos(share * TURN);
}

/**
 * The share of the chosen height that a car may have. It is nothing at both ends of the ride, so
 * every car takes off and lands smoothly, wherever the Avatar has left the lever.
 */
function allowed({ duration, motion }: Definition, seconds: number): number {
  const { settleSeconds } = motion;
  return smoothstep(seconds / settleSeconds) * smoothstep((duration - seconds) / settleSeconds);
}

const carOf = ({ motion }: Definition, seat: number): number =>
  Math.floor(seat / motion.seats.length);

interface Car {
  readonly hinge: Frame;
  readonly frame: Frame;
}

/** An arm at a given angle up from level, and the car on the end of it. */
function carAt({ motion }: Definition, round: number, lift: number, lean: number): Car {
  const { hub, arms } = motion;
  const hinge = turn(move(turn(GROUND, 'y', round), 0, hub.height, -hub.radius), 'x', lift);
  // A second bar under the arm keeps the car level, and it faces the way that it goes.
  const end = turn(turn(move(hinge, 0, 0, -arms.length), 'x', -lift), 'y', Math.PI / 2);
  return { hinge, frame: turn(end, 'z', lean) };
}

function carNow(definition: Definition, car: number, seconds: number, live?: RideLive): Car {
  const { motion, duration } = definition;
  const { arms, turns, easeSeconds } = motion;
  const lever = live?.lever;
  const height =
    lever && carOf(definition, lever.seat) === car
      ? lever.value
      : ownHeight(definition, car, seconds);
  const lift = arms.low + (arms.high - arms.low) * height * allowed(definition, seconds);
  const fast = smoothstep(seconds / easeSeconds) * smoothstep((duration - seconds) / easeSeconds);
  const round = (progress(definition, seconds) * turns + car / arms.count) * TURN;
  return carAt(definition, round, radians(lift), radians(motion.lean) * fast);
}

function trimsOf({ motion }: Definition, { frame }: Car, turned: number): PartPose[] {
  return (motion.trims ?? []).map(({ part, x, y, z, kind, axis, amount, perTurn }) => {
    const angle = turned * perTurn * TURN;
    const swing = kind === 'turn' ? angle * Math.sign(amount) : radians(amount) * Math.sin(angle);
    return partAt(part, turn(move(frame, x, y, z), axis, swing));
  });
}

/** Cars rise by themselves or with a lever, so this tries every height against every other. */
function touching(definition: Definition): boolean {
  const { arms, car } = definition.motion;
  const lifts = Array.from({ length: 13 }, (_, index) =>
    radians(arms.low + ((arms.high - arms.low) * index) / 12),
  );
  const reach = Math.max(0, car.length - car.width) / 2;
  const shape = (round: number, lift: number) => {
    const { hinge, frame } = carAt(definition, round, lift, 0);
    const body: Line = [flat(move(frame, 0, 0, -reach).at), flat(move(frame, 0, 0, reach).at)];
    const arm: Line = [flat(hinge.at), flat(frame.at)];
    return { body, arm };
  };
  const next = TURN / arms.count;
  return lifts.some((one) =>
    lifts.some((other) => {
      const [a, b] = [shape(0, one), shape(next, other)];
      return (
        gapBetween(a.body, b.body) < car.width + 0.1 ||
        gapBetween(a.body, b.arm) < car.width / 2 + arms.radius + 0.05 ||
        gapBetween(a.arm, b.body) < car.width / 2 + arms.radius + 0.05
      );
    }),
  );
}

export const armLifter: RideEngine<'arm-lifter'> = {
  flow: 'together',
  interval: () => 0,
  seats: ({ motion }) => motion.arms.count * motion.seats.length,
  duration: ({ duration }) => duration,

  seatPose(definition, seat, seconds, live) {
    const { seats, stance } = definition.motion;
    const car = carOf(definition, seat);
    const place = seats[seat % seats.length];
    if (!place || car >= definition.motion.arms.count) {
      throw new Error(`${definition.name} has no seat ${seat}`);
    }
    const { frame } = carNow(definition, car, seconds, live);
    return seatAt(turn(move(frame, place.x, place.y, place.z), 'y', radians(place.faces)), stance);
  },

  parts(definition, seconds, live) {
    const { motion } = definition;
    const turned = progress(definition, seconds) * motion.turns;
    return [
      partAt('hub', turn(GROUND, 'y', turned * TURN)),
      ...Array.from({ length: motion.arms.count }, (_, index) => {
        const car = carNow(definition, index, seconds, live);
        return [
          partAt('arm', car.hinge),
          partAt(`car-${index % motion.shapes}`, car.frame),
          ...trimsOf(definition, car, turned),
        ];
      }).flat(),
    ];
  },

  lever: {
    start: (definition, seat, seconds) => ownHeight(definition, carOf(definition, seat), seconds),
    perSecond: ({ motion }) => 1 / motion.leverSeconds,
  },

  problems(definition) {
    const { motion, duration } = definition;
    const { arms, hub, car, settleSeconds, floor, middle } = motion;
    const problems: string[] = [];
    if (motion.easeSeconds * 2 > duration) {
      problems.push('easeSeconds leaves no time at full speed');
    }
    if (settleSeconds * 2 > duration)
      problems.push('it comes down before it has finished going up');
    if (arms.low >= arms.high) problems.push('the arms have to rise from low to high');
    const [low, high] = [arms.low, arms.high].map((angle) => {
      const rise = Math.sin(radians(angle)) * arms.length;
      return {
        height: hub.height + rise,
        out: hub.radius + Math.cos(radians(angle)) * arms.length,
      };
    }) as [{ height: number; out: number }, { height: number; out: number }];
    // Smoothstep is steepest in the middle, at one and a half times its mean.
    if ((1.5 * (high.height - low.height)) / settleSeconds > GENTLEST_LANDING) {
      problems.push('the cars would not come down smoothly');
    }
    const dip = (Math.sin(radians(motion.lean)) * car.width) / 2;
    if (low.height - car.below - dip - floor < 0.05) {
      problems.push('a car would touch the platform');
    }
    if (Math.min(low.out, high.out) - car.width / 2 < middle + 0.1) {
      problems.push('a car would touch the middle');
    }
    if (touching(definition)) problems.push('two cars would touch');
    return problems;
  },
};
