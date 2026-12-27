import { describe, expect, it } from 'vitest';
import { rideDefinition } from '../content/catalogue.ts';
import type { DefinitionFor } from '../content/schema.ts';
import { add, cross, distance, dot, length, scale, subtract } from '../vector.ts';
import { motionOf } from './engines.ts';
import { HARDEST_PUSH, valueAt } from './thrill.ts';

type Thrill = DefinitionFor<'thrill'>;
type Joint = Thrill['motion']['joints'][number];

const thrillOf = (id: string): Thrill => {
  const definition = rideDefinition(id);
  if (definition.engine !== 'thrill') throw new Error(`${id} has another engine`);
  return definition;
};
const RIDES = ['catapult', 'loop-swing', 'top-scan'].map(thrillOf);
const swing = thrillOf('loop-swing');
const STEP = 1 / 60;
const cordEnd = ([x, y, z]: readonly [number, number, number]) => ({ x, y, z });

describe('a programme of keys', () => {
  const keys = [
    { at: 0, to: 0 },
    { at: 2, to: 90 },
    { at: 3, to: 100 },
    { at: 5, to: -40 },
    { at: 8, to: 0 },
  ];

  it('passes through every key, and never goes further than one', () => {
    for (const { at, to } of keys) expect(valueAt(keys, at)).toBeCloseTo(to, 9);
    for (let time = 0; time < 8; time += 0.01) {
      const next = keys.findIndex(({ at }) => at > time);
      const ends = [keys[next - 1]?.to ?? 0, keys[next]?.to ?? 0];
      expect(valueAt(keys, time)).toBeGreaterThanOrEqual(Math.min(...ends) - 1e-9);
      expect(valueAt(keys, time)).toBeLessThanOrEqual(Math.max(...ends) + 1e-9);
    }
  });

  it('has no sudden change of speed, and is at rest at both ends', () => {
    const speed = (time: number) =>
      (valueAt(keys, time + 1e-4) - valueAt(keys, time - 1e-4)) / 2e-4;
    for (const { at } of keys) {
      expect(Math.abs(speed(at + 1e-3) - speed(at - 1e-3))).toBeLessThan(1);
    }
    expect(Math.abs(speed(1e-3))).toBeLessThan(1);
    expect(Math.abs(speed(8 - 1e-3))).toBeLessThan(1);
    expect([valueAt(keys, -1), valueAt(keys, 99)]).toEqual([0, 0]);
  });
});

describe.each(RIDES.map((ride) => [ride.name, ride] as const))('%s', (_, ride) => {
  const motion = motionOf(ride);
  const seats = [0, Math.floor(motion.seats / 2), motion.seats - 1];

  it('goes upside down, and never pushes riders too hard', () => {
    let lowest = 1;
    for (const seat of seats) {
      const at = (time: number) => motion.seatPose(seat, time).position;
      for (let time = STEP; time < ride.duration - STEP; time += STEP) {
        lowest = Math.min(lowest, motion.seatPose(seat, time).up.y);
        const bend = subtract(add(at(time - STEP), at(time + STEP)), scale(at(time), 2));
        expect(length(bend) / STEP ** 2).toBeLessThan(HARDEST_PUSH * 1.05);
      }
    }
    expect(lowest).toBeLessThan(-0.95);
  });

  it('starts at rest, and brings everybody back the right way up', () => {
    for (const seat of seats) {
      const [first, last] = [motion.seatPose(seat, 0), motion.seatPose(seat, ride.duration)];
      expect(distance(first.position, motion.seatPose(seat, 0.02).position)).toBeLessThan(0.002);
      expect(distance(first.position, last.position)).toBeLessThan(1e-6);
      expect(last.up.y).toBeCloseTo(1, 6);
    }
  });

  it('always says which level way to face, and that way never jumps', () => {
    for (const seat of seats) {
      let before = motion.seatPose(seat, 0).calm;
      for (let time = 0; time <= ride.duration; time += STEP) {
        const { calm, forward } = motion.seatPose(seat, time);
        if (!calm || !before) throw new Error('There is no level way to face');
        expect(calm.y).toBeCloseTo(0, 6);
        expect(length(calm)).toBeCloseTo(1, 6);
        expect(dot(calm, before)).toBeGreaterThan(Math.cos(0.15));
        if (time === 0) expect(dot(calm, forward)).toBeCloseTo(1, 6);
        before = calm;
      }
    }
  });

  it('turns a seat only by turning it, with no mirror image', () => {
    for (let time = 0; time < ride.duration; time += 0.37) {
      const { forward, up } = motion.seatPose(0, time);
      expect(length(cross(forward, up))).toBeCloseTo(1, 6);
    }
  });
});

describe('thrill machines', () => {
  const joint = (name: string, more: Partial<Joint>): Thrill => ({
    ...swing,
    motion: {
      ...swing.motion,
      joints: swing.motion.joints.map((own) => (own.name === name ? { ...own, ...more } : own)),
    },
  });
  const problemsOf = (ride: Thrill) => motionOf(ride).problems().join();

  it('can slide a joint as well as turn it', () => {
    const keys = [
      { at: 0, to: 0 },
      { at: 30, to: 1 },
      { at: 60, to: 0 },
    ];
    const ride = joint('moon', { kind: 'slide', axis: 'y', keys });
    const still = joint('swing', { keys: undefined });
    const both: Thrill = {
      ...ride,
      motion: {
        ...ride.motion,
        joints: [still.motion.joints[0], ride.motion.joints[1]] as Joint[],
      },
    };
    const heightAt = (time: number) => motionOf(both).seatPose(0, time).position.y;
    expect(heightAt(30) - heightAt(0)).toBeCloseTo(1, 6);
  });

  it('are rejected if anything would hit the ground or something else', () => {
    expect(problemsOf(joint('swing', { place: [0, 7.6, 0] }))).toMatch(
      /moon would go into the ground/,
    );
    expect(problemsOf(joint('swing', { place: [0, 9.8, 1.2] }))).toMatch(
      /something that stands still/,
    );
  });

  it('are rejected if they stop upside down or start with a jolt', () => {
    const [first, ...rest] = swing.motion.joints[0]?.keys ?? [];
    if (!first) throw new Error('It has no keys');
    const last = rest.at(-1) ?? first;
    expect(problemsOf(joint('swing', { keys: [first, { ...last, to: 180 }] }))).toMatch(
      /does not end where it began/,
    );
    expect(problemsOf(joint('swing', { keys: [{ at: 0, to: 20 }, ...rest] }))).toMatch(
      /does not begin at rest/,
    );
  });

  it('are rejected if they push riders too hard', () => {
    const keys = swing.motion.joints[0]?.keys?.map(({ at, to }) => ({ at: at / 2, to }));
    expect(problemsOf(joint('swing', { keys }))).toMatch(/pushed too hard/);
  });

  it('can hang a joint upright, whatever turns above it', () => {
    const ride = joint('moon', { hangs: true });
    const motion = motionOf(ride);
    for (let time = 0; time < ride.duration; time += 0.5) {
      const { up, calm } = motion.seatPose(0, time);
      expect(up.y).toBeCloseTo(1, 6);
      expect(calm?.y).toBeCloseTo(0, 6);
    }
    expect(problemsOf(joint('moon', { hangs: true, axis: 'y' }))).toMatch(/cannot hang/);
  });

  it('counts only its own seats when a part without riders has copies', () => {
    const extra: Joint = {
      name: 'flags',
      on: 'ground',
      place: [0, 9, 0],
      kind: 'turn',
      axis: 'y',
      keys: [
        { at: 0, to: 0 },
        { at: swing.duration, to: 0 },
      ],
      copies: 5,
    };
    const ride: Thrill = {
      ...swing,
      motion: { ...swing.motion, joints: [...swing.motion.joints, extra] },
    };
    expect(motionOf(ride).seats).toBe(motionOf(swing).seats);
    expect(problemsOf(ride)).toBe(problemsOf(swing));
  });

  it('can stand riders up instead of sitting them down', () => {
    const ride: Thrill = { ...swing, motion: { ...swing.motion, stance: 'stand' } };
    expect(motionOf(ride).seatPose(0, 1).stance).toBe('stand');
    expect(motionOf(swing).seatPose(0, 1).stance).toBe('sit');
  });

  it('can stretch a cord between two places', () => {
    const cord = {
      part: 'cord',
      from: { on: 'ground', at: [6, 12, 0] as [number, number, number] },
      to: { on: 'moon', at: [0, 0, 0] as [number, number, number] },
      links: 4,
    };
    const ride: Thrill = { ...swing, motion: { ...swing.motion, cords: [cord] } };
    for (const time of [0, 11, 27]) {
      const parts = motionOf(ride).parts(time);
      const moon = parts.find(({ part }) => part === 'moon');
      const links = parts.filter(({ part }) => part === 'cord');
      expect(links).toHaveLength(4);
      if (!moon) throw new Error('It has no moon');
      const whole = distance(cordEnd(cord.from.at), moon.position);
      links.forEach(({ position }, index) => {
        expect(distance(position, moon.position)).toBeCloseTo((whole * (3.5 - index)) / 4, 6);
      });
    }
    const loose = { ...cord, to: { ...cord.to, on: 'nothing' } };
    expect(problemsOf({ ...swing, motion: { ...swing.motion, cords: [loose] } })).toMatch(
      /cord is fixed to nothing/,
    );
  });
});
