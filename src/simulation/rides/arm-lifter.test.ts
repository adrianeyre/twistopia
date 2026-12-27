import { describe, expect, it } from 'vitest';
import { rideDefinition } from '../content/catalogue.ts';
import type { DefinitionFor } from '../content/schema.ts';
import { deserialise, serialise } from '../save.ts';
import { AVATAR } from '../state.ts';
import type { ParkState } from '../state.ts';
import { stepSimulation } from '../step.ts';
import {
  MAIN_PATH,
  at,
  attractionOf,
  build,
  connect,
  newPark,
  runUntil,
  send,
} from '../testing/parks.ts';
import type { Vector } from '../vector.ts';
import { distance } from '../vector.ts';
import type { RideLive } from './engine.ts';
import { motionOf } from './engines.ts';
import { riderPose } from './seats.ts';

type Lifter = DefinitionFor<'arm-lifter'>;

const lifterOf = (id: string): Lifter => {
  const definition = rideDefinition(id);
  if (definition.engine !== 'arm-lifter') throw new Error(`${id} has another engine`);
  return definition;
};
const LIFTERS = ['biplanes', 'pterosaur-perch', 'bumblebees'].map(lifterOf);
const biplanes = LIFTERS[0] as Lifter;
const STEP = 1 / 60;

describe.each(LIFTERS.map((ride) => [ride.name, ride] as const))('%s', (_, ride) => {
  const motion = motionOf(ride);
  const heightAt = (time: number, live?: RideLive) => motion.seatPose(0, time, live).position.y;

  it('raises the cars by themselves, out of step with each other', () => {
    const each = ride.motion.seats.length;
    const heights = Array.from(
      { length: ride.motion.arms.count },
      (_, car) => motion.seatPose(car * each, ride.duration / 2).position.y,
    );
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(1);
  });

  it.each([0, 0.35, 1])('comes down smoothly with the lever left at %f', (value) => {
    const live = { lever: { seat: 0, value } } as RideLive;
    const ground = heightAt(0);
    expect(heightAt(ride.duration, live)).toBeCloseTo(ground, 6);
    let before = heightAt(ride.duration / 2, live);
    for (let time = ride.duration / 2; time <= ride.duration; time += STEP) {
      const height = heightAt(time, live);
      expect(Math.abs(height - before) / STEP).toBeLessThan(2);
      // It has all but stopped falling by the time that it lands.
      if (ride.duration - time < 0.25) {
        expect(Math.abs(height - before) / STEP).toBeLessThan(0.3);
      }
      before = height;
    }
  });

  it('moves only the car with the lever', () => {
    const live = { lever: { seat: 0, value: 1 } } as RideLive;
    const each = ride.motion.seats.length;
    const time = ride.duration / 2;
    expect(heightAt(time, live)).toBeGreaterThan(
      heightAt(time, { ...live, lever: { seat: 0, value: 0 } }) + 1.5,
    );
    for (let seat = each; seat < motion.seats; seat++) {
      expect(motion.seatPose(seat, time, live)).toEqual(motion.seatPose(seat, time));
    }
  });

  it('takes the lever at the height that the car already has', () => {
    for (let time = 0; time < ride.duration; time += 1.7) {
      const value = motion.lever?.start(0, time) ?? -1;
      expect(heightAt(time, { lever: { seat: 0, value } } as RideLive)).toBeCloseTo(
        heightAt(time),
        9,
      );
    }
  });
});

describe('arm lifters', () => {
  const problemsWith = (more: Partial<Lifter['motion']>) =>
    motionOf({ ...biplanes, motion: { ...biplanes.motion, ...more } })
      .problems()
      .join();

  it('are rejected if the cars would land too hard', () => {
    expect(problemsWith({ settleSeconds: 1 })).toMatch(/not come down smoothly/);
  });

  it('are rejected if two cars could touch at any two heights', () => {
    const { car } = biplanes.motion;
    expect(problemsWith({ car: { ...car, length: car.length * 2 } })).toMatch(
      /two cars would touch/,
    );
  });
});

describe('the lever, in a real park', () => {
  const aboard = (id = 'biplanes'): { state: ParkState; ride: number } => {
    const state = newPark();
    send(state, { type: 'layPath', kind: 'path', level: 0, tiles: MAIN_PATH });
    const ride = build(state, { kind: 'ride', definition: id }, at(8, 36));
    connect(state, ride);
    send(state, { type: 'setOpen', id: ride, open: true });
    send(state, { type: 'setParkOpen', open: true });
    send(state, { type: 'joinQueue', id: ride, seat: 'front' });
    const isRunning = () =>
      state.avatar.status === 'riding' && state.attractions[ride]?.phase === 'running';
    if (!runUntil(state, isRunning, 300)) throw new Error('The Avatar never got on');
    return { state, ride };
  };
  const avatarAt = (state: ParkState, ride: number): Vector => {
    const runtime = state.attractions[ride];
    const rider = runtime?.riders.find(({ who }) => who === AVATAR);
    if (!runtime || !rider) throw new Error('The Avatar is not on the Ride');
    const pose = riderPose(attractionOf(state, ride), runtime, rider, state.step);
    if (!pose) throw new Error('The Avatar has no seat');
    return pose.position;
  };
  /** Steers for a while, and returns the furthest that the car went in one step. */
  const steer = (state: ParkState, ride: number, ahead: number, seconds: number): number => {
    send(state, { type: 'steerRide', right: 0, ahead });
    let furthest = 0;
    let before = avatarAt(state, ride);
    for (let step = 0; step < seconds * 60; step++) {
      stepSimulation(state);
      const now = avatarAt(state, ride);
      furthest = Math.max(furthest, distance(now, before));
      before = now;
    }
    return furthest;
  };

  it.each(LIFTERS.map(({ id }) => id))(
    'lets the Avatar of %s choose a height, with no jump',
    (id) => {
      const { state, ride } = aboard(id);
      expect(steer(state, ride, 0, 15)).toBeLessThan(10 * STEP);
      expect(state.attractions[ride]?.lever).toBeNull();
      // Taking control, letting go and going the other way are all as smooth as the Ride itself.
      expect(steer(state, ride, 1, 5)).toBeLessThan(10 * STEP);
      expect(state.attractions[ride]?.lever?.value).toBe(1);
      const high = avatarAt(state, ride).y;
      expect(steer(state, ride, 0, 3)).toBeLessThan(10 * STEP);
      expect(avatarAt(state, ride).y).toBeCloseTo(high, 1);
      expect(steer(state, ride, -1, 5)).toBeLessThan(10 * STEP);
      expect(state.attractions[ride]?.lever?.value).toBe(0);
      expect(avatarAt(state, ride).y).toBeLessThan(high - 1.5);
    },
  );

  it('brings the Avatar down with the lever still held up, and then lets go of it', () => {
    const { state, ride } = aboard();
    send(state, { type: 'steerRide', right: 0, ahead: 1 });
    const lowest = motionOf(biplanes).seatPose(0, 0).position.y;
    let last = Infinity;
    const isOver = () => {
      const isAboard =
        state.avatar.status === 'riding' && state.attractions[ride]?.phase === 'running';
      if (isAboard) last = avatarAt(state, ride).y;
      return !isAboard;
    };
    expect(runUntil(state, isOver, 300)).toBe(true);
    expect(last).toBeCloseTo(lowest, 1);
    expect(runUntil(state, () => state.avatar.status === 'walking', 60)).toBe(true);
    expect(state.attractions[ride]?.lever).toBeNull();
  });

  it('gives the same park again from the same commands, and after a save', () => {
    const play = (isSavedHalfway: boolean): string => {
      const start = aboard();
      const { ride } = start;
      let { state } = start;
      steer(state, ride, 1, 12);
      if (isSavedHalfway) state = deserialise(serialise(state));
      steer(state, ride, -0.5, 4);
      steer(state, ride, 0, 30);
      return JSON.stringify(state);
    };
    const once = play(false);
    expect(play(false)).toBe(once);
    expect(play(true)).toBe(once);
  });
});
