import type { DefinitionFor } from '../content/schema.ts';
import type { RideEngine } from './engine.ts';
import { GROUND, move, partAt, radians, seatAt, turn } from './frame.ts';
import type { Frame } from './frame.ts';
import { keyProblems, valueAt } from './thrill.ts';

type Definition = DefinitionFor<'drop-tower'>;

const TURN = Math.PI * 2;
/** The hardest that riders may be pushed as they slow down, in metres per second each second. */
export const HARDEST_BRAKING = 20;

/** One movement from rest to rest. */
interface Leg {
  readonly kind: Definition['motion']['moves'][number]['kind'];
  readonly from: number;
  readonly to: number;
  readonly start: number;
  readonly seconds: number;
  readonly speedUp: number;
  readonly slowDown: number;
  readonly turned: number;
  readonly turns: number;
}

/** Rises, drops and bounces, written out one after another. */
export const legsOf = (() => {
  const known = new WeakMap<Definition, readonly Leg[]>();
  return (definition: Definition): readonly Leg[] => {
    let legs = known.get(definition);
    if (!legs) {
      legs = writeOut(definition);
      known.set(definition, legs);
    }
    return legs;
  };
})();

function writeOut({ motion }: Definition): Leg[] {
  const legs: Leg[] = [];
  let [start, height, turned] = [0, 0, 0];
  const go = (leg: Pick<Leg, 'kind' | 'to' | 'seconds' | 'speedUp' | 'slowDown' | 'turns'>) => {
    legs.push({ ...leg, from: height, start, turned });
    start += leg.seconds;
    height = leg.to;
    turned += leg.turns;
  };
  for (const item of motion.moves) {
    const { kind, seconds } = item;
    if (kind === 'pause') {
      go({ kind, to: height, seconds, speedUp: 0.5, slowDown: 0.5, turns: 0 });
    } else if (kind === 'bounce') {
      const bottom = height;
      for (let time = 0; time < item.times; time++) {
        const half = { kind, seconds: seconds / 2, speedUp: 0.5, slowDown: 0.5, turns: 0 };
        go({ ...half, to: bottom + item.height * item.keeps ** time });
        go({ ...half, to: bottom });
      }
    } else go({ ...item, kind, turns: item.turns ?? 0 });
  }
  return legs;
}

/** How much of a movement is done. Its speed eases up from nothing, holds, then eases back. */
function done(share: number, { speedUp, slowDown }: Leg): number {
  const ramp = (t: number, long: number) => long * (t ** 3 - t ** 4 / 2);
  const whole = 1 - (speedUp + slowDown) / 2;
  if (share <= 0) return 0;
  if (share >= 1) return 1;
  if (share < speedUp) return ramp(share / speedUp, speedUp) / whole;
  if (share > 1 - slowDown) return 1 - ramp((1 - share) / slowDown, slowDown) / whole;
  return (share - speedUp / 2) / whole;
}

/** How high the carriage is above where people get on, and how far round it has turned. */
export function carriageAt(definition: Definition, seconds: number) {
  const legs = legsOf(definition);
  const leg = legs.findLast(({ start }) => start <= seconds) ?? (legs[0] as Leg);
  const share = done((seconds - leg.start) / leg.seconds, leg);
  return {
    height: leg.from + (leg.to - leg.from) * share,
    angle: (leg.turned + leg.turns * share) * TURN,
  };
}

function carriageFrame(definition: Definition, seconds: number): Frame {
  const { height, angle } = carriageAt(definition, seconds);
  return turn(move(GROUND, 0, definition.motion.base + height, 0), 'y', angle);
}

/** The most that riders are pushed while they slow down on one movement. */
const braking = ({ from, to, seconds, speedUp, slowDown }: Leg): number => {
  const fastest = Math.abs(to - from) / (seconds * (1 - (speedUp + slowDown) / 2));
  // Speed follows smoothstep, which is steepest in the middle, at one and a half times the mean.
  return (1.5 * fastest) / (slowDown * seconds);
};

export const dropTower: RideEngine<'drop-tower'> = {
  flow: 'together',
  interval: () => 0,
  seats: ({ motion: { rings = [], benches = [] } }) =>
    [...rings, ...benches].reduce((sum, { seats }) => sum + seats, 0),
  duration: (definition) => legsOf(definition).reduce((sum, { seconds }) => sum + seconds, 0),

  seatPose(definition, seat, seconds) {
    const { rings = [], benches = [] } = definition.motion;
    const carriage = carriageFrame(definition, seconds);
    let index = seat;
    for (const { seats, radius, height } of rings) {
      if (index < seats) {
        const round = turn(carriage, 'y', ((index + 0.5) / seats) * TURN);
        return seatAt(move(round, 0, height, -radius));
      }
      index -= seats;
    }
    for (const { seats, width, height, z } of benches) {
      if (index < seats) {
        const x = ((index + 0.5) / seats - 0.5) * width;
        return seatAt(turn(move(carriage, x, height, z), 'y', Math.PI));
      }
      index -= seats;
    }
    throw new Error(`${definition.name} has no seat ${seat}`);
  },

  parts: (definition, seconds) => [
    partAt('carriage', carriageFrame(definition, seconds)),
    ...(definition.motion.trims ?? []).map(({ part, place, kind, axis, keys }) => {
      const at = move(GROUND, ...place);
      const moved = valueAt(keys, seconds);
      if (kind === 'turn') return partAt(part, turn(at, axis, radians(moved)));
      const along = (own: string) => (own === axis ? moved : 0);
      return partAt(part, move(at, along('x'), along('y'), along('z')));
    }),
  ],

  problems(definition) {
    const { motion, duration } = definition;
    const { base, carriage, tower, rings = [], benches = [] } = motion;
    const legs = legsOf(definition);
    const problems: string[] = [];
    const end = legs.at(-1) as Leg;
    for (const { part, kind, keys } of motion.trims ?? []) {
      problems.push(
        ...keyProblems(keys, { kind, duration }).map((problem) => `${part} ${problem}`),
      );
    }
    if (rings.length + benches.length === 0) problems.push('it has no seats');
    if (Math.abs(end.start + end.seconds - duration) > 0.01) {
      problems.push(`its moves take ${(end.start + end.seconds).toFixed(2)} seconds`);
    }
    if (end.to !== 0) problems.push('it does not end where people got on');
    if (Math.abs(end.turned + end.turns - Math.round(end.turned + end.turns)) > 1e-6) {
      problems.push('it must make whole turns, so that it ends facing the way that it began');
    }
    for (const leg of legs) {
      if (leg.speedUp + leg.slowDown > 1)
        problems.push('a move slows down before it is up to speed');
      if (leg.kind === 'rise' && leg.to <= leg.from) problems.push('a rise does not go up');
      if (leg.kind === 'drop' && leg.to >= leg.from) problems.push('a drop does not go down');
      if (braking(leg) > HARDEST_BRAKING) problems.push('riders would not slow down smoothly');
    }
    if (base - carriage.below < 0.1) problems.push('the carriage would touch the ground');
    if (carriage.inner - tower.radius < 0.05) problems.push('the carriage would touch the tower');
    if (base + Math.max(...legs.map(({ to }) => to)) + carriage.above > tower.top) {
      problems.push('the carriage would go past the top of the tower');
    }
    if (rings.some(({ radius }) => radius < carriage.inner)) {
      problems.push('a ring of seats is inside the tower');
    }
    if (benches.length > 0 && legs.some(({ turns }) => turns !== 0)) {
      problems.push('only rings of seats can turn round the tower');
    }
    return [...new Set(problems)];
  },
};
