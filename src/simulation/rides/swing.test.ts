import { describe, expect, it } from 'vitest';
import { RIDES } from '../content/catalogue.ts';
import type { DefinitionFor, RideDefinition } from '../content/schema.ts';
import { dot, length, subtract } from '../vector.ts';
import { corners, overlap } from './boxes.ts';
import { motionOf } from './engines.ts';
import { GROUND, move, turn } from './frame.ts';
import { chairBoxes, chairFrame, ringSpeed } from './swing.ts';

type Swing = DefinitionFor<'swing'>;
type SwingRow = Swing['motion']['rows'][number];
const isSwing = (ride: RideDefinition): ride is Swing => ride.engine === 'swing';
const swings = RIDES.filter(isSwing);
const named = (id: string): Swing => {
  const found = swings.find((ride) => ride.id === id);
  if (!found) throw new Error(`There is no ${id}`);
  return found;
};
const times = (duration: number, step: number) =>
  Array.from({ length: Math.floor(duration / step) + 1 }, (_, index) => index * step);
/** How far a chair leans out from hanging straight down, in degrees. */
const lean = (ride: Swing, seconds: number, row = 0, index = 0) => {
  const { y } = chairFrame(ride, ride.motion.rows[row] as SwingRow, index, seconds);
  return (Math.acos(Math.min(1, y.y)) * 180) / Math.PI;
};

describe.each(swings.map((ride) => [ride.name, ride] as const))('%s', (_, ride) => {
  const motion = motionOf(ride);

  it('hangs straight down at both ends, in the same place', () => {
    expect(lean(ride, 0)).toBeLessThan(0.05);
    expect(lean(ride, ride.duration)).toBeLessThan(0.05);
    const [first, last] = [motion.parts(0), motion.parts(ride.duration)];
    first.forEach(({ position, part }, index) => {
      expect(last[index]?.part).toBe(part);
      expect(length(subtract(position, last[index]?.position ?? GROUND.at))).toBeLessThan(1e-6);
    });
  });

  it('swings outwards as the speed rises, and settles as it falls', () => {
    const rising = times(ride.motion.easeSeconds, 0.5).map((time) => lean(ride, time));
    rising.slice(3).forEach((angle, index) => {
      expect(angle).toBeGreaterThan((rising[index + 2] as number) - 0.35);
    });
    expect(Math.max(...rising)).toBeGreaterThan(20);
    const falling = times(ride.motion.easeSeconds, 0.5).map((time) =>
      lean(ride, ride.duration - ride.motion.easeSeconds + time),
    );
    falling.slice(1).forEach((angle, index) => {
      expect(angle).toBeLessThan((falling[index] as number) + 0.35);
    });
  });

  it('balances the outward push of its real speed against gravity', () => {
    // Without a lean or a climb, the tangent of the angle is speed squared, times the distance
    // from the middle, over gravity.
    const plain = structuredClone(ride);
    delete plain.motion.tilt;
    delete plain.motion.climb;
    const time = ride.duration / 2;
    const row = plain.motion.rows[0] as SwingRow;
    const { at, y } = chairFrame(plain, row, 0, time);
    const seat = { x: at.x - y.x * row.chain, z: at.z - y.z * row.chain };
    const speed = ringSpeed(plain, time);
    const push = (speed ** 2 * Math.hypot(seat.x, seat.z)) / 9.81;
    expect(Math.tan((lean(plain, time) * Math.PI) / 180)).toBeCloseTo(push, 3);
  });

  it('never jolts: speed changes by little from one step to the next', () => {
    const step = 1 / 60;
    let [before, speed] = [motion.seatPose(0, 0), 0];
    for (const time of times(ride.duration, step).slice(1)) {
      const now = motion.seatPose(0, time);
      const next = length(subtract(now.position, before.position)) / step;
      expect(Math.abs(next - speed)).toBeLessThan(0.05);
      // The seat always hangs from its chains, so the rider is pushed into it and not sideways.
      expect(dot(now.up, before.up)).toBeGreaterThan(0.999);
      [before, speed] = [now, next];
    }
  });

  it('keeps every chair clear of the others, of the tower and of the floor', () => {
    expect(motion.problems()).toEqual([]);
    // The engine's own proof looks at boxes. This one measures between the riders themselves.
    for (const time of times(ride.duration, 1.7)) {
      const riders = Array.from({ length: motion.seats }, (_, seat) => motion.seatPose(seat, time));
      riders.forEach(({ position }, index) => {
        expect(Math.hypot(position.x, position.z)).toBeGreaterThan(ride.motion.tower.radius + 0.3);
        for (const other of riders.slice(index + 1)) {
          expect(length(subtract(position, other.position))).toBeGreaterThan(0.55);
        }
      });
    }
  });
});

describe('swing rides', () => {
  it('are rejected if chairs could meet, or could hit the tower, floor or fence', () => {
    const change = (edit: (motion: Swing['motion'], rows: [SwingRow, SwingRow]) => void) => {
      const ride = structuredClone(named('chair-o-planes'));
      edit(ride.motion, ride.motion.rows as [SwingRow, SwingRow]);
      return motionOf(ride).problems().join();
    };
    expect(change((_, rows) => void (rows[0].chairs = 24))).toMatch(/two chairs would touch/);
    // A long inner chain swings its chairs into the chains of the outer row.
    expect(change((_, rows) => void (rows[1].radius = 3))).toMatch(/two chairs would touch/);
    expect(change((motion) => void (motion.tower.radius = 1.9))).toMatch(/touch the tower/);
    expect(change((motion) => void (motion.ringHeight = 4.2))).toMatch(/touch the floor/);
    expect(change((motion) => void (motion.turns = 20))).toMatch(/outside the Ride/);
    expect(change((motion) => void (motion.easeSeconds = 40))).toMatch(/no time at full speed/);
  });

  it('can lean the ring, which lifts and drops the chairs as they go round', () => {
    const heights = (ride: Swing) => {
      const seats = times(8, 0.1).map((time) => motionOf(ride).seatPose(0, 42 + time).position.y);
      return Math.max(...seats) - Math.min(...seats);
    };
    expect(heights(named('wave-swinger'))).toBeGreaterThan(1.5);
    expect(heights(named('chair-o-planes'))).toBeLessThan(0.01);
  });

  it('can climb a tower and come down again', () => {
    const ride = named('tower-swings');
    const height = (time: number) => motionOf(ride).seatPose(0, time).position.y;
    expect(height(0)).toBeLessThan(1.5);
    expect(height(ride.duration / 2)).toBeGreaterThan(20);
    expect(height(ride.duration)).toBeCloseTo(height(0), 6);
  });

  it('put a chair and its chains in one line', () => {
    const ride = named('chair-o-planes');
    const { chair, chains } = chairBoxes(ride, ride.motion.rows[0] as SwingRow, 0, 30);
    expect(chains.half[1] + chair.half[1]).toBeCloseTo((3.65 + 0.45) / 2, 6);
    expect(corners(chair)).toHaveLength(8);
  });
});

describe('boxes', () => {
  const box = (frame = GROUND) => ({ frame, half: [1, 1, 1] as const });
  it('overlap only when there is no gap, however they are turned', () => {
    expect(overlap(box(), box(move(GROUND, 1.9, 0, 0)))).toBe(true);
    expect(overlap(box(), box(move(GROUND, 2.1, 0, 0)))).toBe(false);
    // A box on its corner reaches further.
    expect(overlap(box(), box(turn(move(GROUND, 2.3, 0, 0), 'y', Math.PI / 4)))).toBe(true);
    expect(overlap(box(), box(turn(move(GROUND, 2.5, 0, 0), 'y', Math.PI / 4)))).toBe(false);
    expect(overlap(box(), box(turn(turn(move(GROUND, 1.5, 1.5, 1.5), 'y', 0.8), 'x', 0.7)))).toBe(
      true,
    );
  });
});
