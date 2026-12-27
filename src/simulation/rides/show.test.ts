import { describe, expect, it } from 'vitest';
import { RIDES } from '../content/catalogue.ts';
import type { Actor, DefinitionFor } from '../content/schema.ts';
import { distance } from '../vector.ts';
import type { Vector } from '../vector.ts';
import { actorFrame } from './actors.ts';
import { motionOf } from './engines.ts';
import { programmeOf } from './show.ts';

type Show = DefinitionFor<'show'>;
const SHOWS = RIDES.filter((ride): ride is Show => ride.engine === 'show');
/** These have no hall with a foyer in it, so everybody waits outside, on the way to the seats. */
const OPEN = ['stunt-arena', 'submarine-sim'];
const degrees = (radians: number) => (radians * 180) / Math.PI;

describe.each(SHOWS.map((ride) => [ride.name, ride] as const))('%s', (_, ride) => {
  const motion = motionOf(ride);
  const { begins, ends, seconds } = programmeOf(ride);
  const seats = Array.from({ length: motion.seats }, (_, seat) => seat);

  const facing = (seat: number) => {
    const rows = ride.motion.rows.flatMap((row) => Array.from({ length: row.seats }, () => row));
    const angle = ((rows[seat]?.faces ?? NaN) * Math.PI) / 180;
    return { x: -Math.sin(angle), z: -Math.cos(angle) };
  };

  it('starts everybody in the foyer and lets them out together', () => {
    expect(motion.flow).toBe('together');
    for (const seat of seats) {
      const [first, last] = [motion.seatPose(seat, 0), motion.seatPose(seat, seconds)];
      expect(first.stance).toBe('walk');
      expect(last.stance).toBe('walk');
      if (!OPEN.includes(ride.id)) expect(first.position.z).toBeGreaterThan(2.7);
      expect(distance(first.position, motion.seatPose(seat, begins).position)).toBeGreaterThan(1);
    }
  });

  it('seats the whole audience before the show begins, and until it ends', () => {
    for (let time = begins; time <= ends; time += 0.5) {
      for (const seat of seats) {
        const pose = motion.seatPose(seat, time);
        expect(pose.stance).toBe('sit');
        expect(pose.seated ?? 1).toBeGreaterThan(0.99);
        // They face the way that their row does, or are carried round to it on a platform.
        const { forward } = pose.rest ?? pose;
        expect(forward.x * facing(seat).x + forward.z * facing(seat).z).toBeGreaterThan(0.9);
      }
    }
  });

  it('sends nobody through a seat, a wall or another person', () => {
    expect(motion.problems()).toEqual([]);
  });

  it('has more than 30 seconds of its own to show, with something always moving', () => {
    expect(ride.motion.showSeconds).toBeGreaterThanOrEqual(30);
    const others = SHOWS.filter((other) => other !== ride).flatMap(({ motion: { actors } }) =>
      actors.map(({ keys }) => JSON.stringify(keys)),
    );
    for (const { keys } of ride.motion.actors) {
      if ((keys?.length ?? 0) > 2) expect(others).not.toContain(JSON.stringify(keys));
    }
    for (let time = begins; time < ends - 1; time += 1) {
      const [now, later] = [motion.parts(time), motion.parts(time + 1)];
      const isMoving = now.some(
        ({ position, yaw, roll, pitch = 0 }, index) =>
          distance(position, later[index]?.position ?? position) > 0.01 ||
          Math.abs(yaw - (later[index]?.yaw ?? yaw)) > 0.01 ||
          Math.abs(roll - (later[index]?.roll ?? roll)) > 0.01 ||
          Math.abs(pitch - (later[index]?.pitch ?? pitch)) > 0.01,
      );
      expect(isMoving).toBe(true);
    }
  });

  it('is ready to begin again when it ends', () => {
    const [first, last] = [motion.parts(0), motion.parts(seconds)];
    first.forEach(({ position, yaw }, index) => {
      const end = last[index];
      expect(distance(position, end?.position ?? position)).toBeLessThan(1e-3);
      expect(Math.cos(yaw - (end?.yaw ?? yaw))).toBeCloseTo(1, 5);
    });
  });
});

describe('platforms in shows', () => {
  const flight = SHOWS.find(({ id }) => id === 'flight-over-peaks') as Show;
  const motion = motionOf(flight);
  const { begins, ends } = programmeOf(flight);
  const times = Array.from({ length: 400 }, (_, step) => begins + (step / 400) * (ends - begins));

  it('pitch, roll and heave as the definition says', () => {
    const poses = times.map((time) => motion.seatPose(0, time));
    const pitch = poses.map(({ forward }) => degrees(Math.asin(forward.y)));
    const roll = poses.map(({ up }) => degrees(Math.asin(up.x)));
    const middle = times.map((time) => {
      const part = motion.parts(time).find((each) => each.part === 'inside-platform');
      return part?.position.y ?? NaN;
    });
    for (const [list, least] of [
      [pitch, 8],
      [roll, 10],
      [middle, 0.12],
    ] as const) {
      expect(Math.max(...list) - Math.min(...list)).toBeGreaterThan(least);
    }
  });

  it('keep every seat in its place on the platform', () => {
    const still = motion.seatPose(7, begins).position;
    const pivot = flight.motion.platforms[0]?.pivot ?? [0, 0, 0];
    const reach = Math.hypot(still.x - pivot[0], still.y - pivot[1], still.z - pivot[2]);
    for (const time of times) {
      const part = motion.parts(time).find((each) => each.part === 'inside-platform');
      const { position } = motion.seatPose(7, time);
      expect(distance(position, part?.position ?? position)).toBeCloseTo(reach, 5);
    }
  });

  it('are rejected if they would jump at the end, or if a row stands on one that is missing', () => {
    const jumpy = structuredClone(flight);
    const last = jumpy.motion.platforms[0]?.ride.keys?.at(-1);
    if (last) last.y = 0.4;
    expect(motionOf(jumpy).problems().join()).toMatch(/does not end where it began/);
    const lost = structuredClone(flight);
    (lost.motion.rows[0] as Show['motion']['rows'][number]).platform = 4;
    expect(motionOf(lost).problems()).toEqual(['a row stands on a platform that is not there']);
  });
});

describe('actors that flow', () => {
  const thrown = {
    part: 'ball',
    keys: [
      { at: 0, x: 0, y: 0 },
      { at: 1, x: 2, y: 3 },
      { at: 2, x: 4, y: 4 },
      { at: 3, x: 6, y: 3 },
      { at: 4, x: 8, y: 0 },
    ],
  };
  const at = (seconds: number, flows: boolean) => actorFrame({ ...thrown, flows }, seconds).at;

  it('pass through every key without stopping there', () => {
    for (const { at: time, x, y } of thrown.keys) {
      expect(at(time, true).x).toBeCloseTo(x, 6);
      expect(at(time, true).y).toBeCloseTo(y, 6);
    }
    const speed = (flows: boolean) => (at(1.01, flows).x - at(0.99, flows).x) / 0.02;
    expect(speed(true)).toBeCloseTo(2, 1);
    expect(speed(false)).toBeLessThan(0.1);
  });

  it('never overshoot a key', () => {
    for (let time = 0; time <= 4; time += 0.05) {
      expect(at(time, true).y).toBeLessThanOrEqual(4 + 1e-9);
      expect(at(time, true).y).toBeGreaterThanOrEqual(-1e-9);
    }
  });
});

describe('actors that glide', () => {
  it('go steadily, and begin again after each period', () => {
    const belt: Actor = {
      part: 'belt',
      moves: [{ kind: 'glide', axis: 'x', amount: 6, period: 3 }],
    };
    const x = (seconds: number) => actorFrame(belt, seconds).at.x;
    [0, 1, 2, 5, 0, 2].forEach((metres, index) => {
      expect(x([0, 0.5, 1, 2.5, 3, 4][index] as number)).toBeCloseTo(metres, 9);
    });
  });
});

describe('limbs of a platform', () => {
  it('ride on it', () => {
    const flight = structuredClone(SHOWS.find(({ id }) => id === 'flight-over-peaks') as Show);
    const [platform] = flight.motion.platforms;
    if (platform) platform.ride.limbs = [{ part: 'lever', keys: [{ at: 0, z: 2 }] }];
    const motion = motionOf(flight);
    const { begins } = programmeOf(flight);
    const poses = motion.parts(begins + 9);
    const [plate, lever] = ['inside-platform', 'lever'].map(
      (part) => poses.find((pose) => pose.part === part)?.position ?? { x: 0, y: 0, z: 0 },
    ) as [Vector, Vector];
    expect(distance(plate, lever)).toBeCloseTo(2, 5);
    expect(lever.y).not.toBeCloseTo(plate.y, 2);
  });
});
