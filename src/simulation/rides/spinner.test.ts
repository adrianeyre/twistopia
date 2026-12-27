import { describe, expect, it } from 'vitest';
import { rideDefinition } from '../content/catalogue.ts';
import type { DefinitionFor } from '../content/schema.ts';
import { distance, dot, length, subtract } from '../vector.ts';
import { motionOf } from './engines.ts';

type Spinner = DefinitionFor<'spinner'>;
type Stage = Spinner['motion']['stages'][number];

const spinnerOf = (id: string): Spinner => {
  const definition = rideDefinition(id);
  if (definition.engine !== 'spinner') throw new Error(`${id} has another engine`);
  return definition;
};
const [waltzer, teacups, octopus] = ['waltzer', 'teacups', 'octopus'].map(spinnerOf) as [
  Spinner,
  Spinner,
  Spinner,
];
const changed = (ride: Spinner, change: (stage: Stage, index: number) => Stage): string =>
  motionOf({ ...ride, motion: { ...ride.motion, stages: ride.motion.stages.map(change) } })
    .problems()
    .join();
/** The middle of each car's space at one moment. */
const carsAt = (ride: Spinner, seconds: number) => {
  const last = ride.motion.stages.at(-1)?.part ?? '';
  return motionOf(ride)
    .parts(seconds)
    .filter(({ part }) => part.startsWith(last));
};

describe.each([waltzer, teacups, octopus].map((ride) => [ride.name, ride] as const))(
  '%s',
  (_, ride) => {
    const space = ride.motion.stages.at(-1)?.space;
    if (!space) throw new Error('Its cars have no space');

    it('never lets two cars touch, at moments that the check did not try', () => {
      expect(motionOf(ride).problems()).toEqual([]);
      for (let time = 0.0137; time < ride.duration; time += 0.0713) {
        const cars = carsAt(ride, time).map(({ position }) => position);
        cars.forEach((a, index) => {
          for (const b of cars.slice(index + 1)) {
            const apart = Math.hypot(a.x - b.x, a.z - b.z) > space.radius * 2;
            const over = Math.abs(a.y - b.y) > space.above + space.below;
            expect(apart || over).toBe(true);
          }
        });
      }
    });

    it('starts and stops gently, and ends where it began', () => {
      const motion = motionOf(ride);
      for (const seat of [0, motion.seats - 1]) {
        const at = (time: number) => motion.seatPose(seat, time).position;
        expect(distance(at(0), at(0.02)) / 0.02).toBeLessThan(0.1);
        expect(distance(at(ride.duration - 0.02), at(ride.duration)) / 0.02).toBeLessThan(0.1);
        expect(distance(at(0), at(ride.duration))).toBeLessThan(0.01);
      }
    });

    it('keeps everybody at the same place in their own car', () => {
      const motion = motionOf(ride);
      const each = ride.motion.seats.length;
      for (let time = 0; time < ride.duration; time += 3.1) {
        carsAt(ride, time).forEach(({ position }, car) => {
          for (let seat = 0; seat < each; seat++) {
            const own = ride.motion.seats[seat] as Spinner['motion']['seats'][number];
            const pose = motion.seatPose(car * each + seat, time);
            expect(length(subtract(pose.position, position))).toBeCloseTo(
              Math.hypot(own.x, own.y, own.z),
              5,
            );
          }
        });
      }
    });
  },
);

describe('spinners', () => {
  it('turn one part on top of another, each at its own speed', () => {
    const motion = motionOf(teacups);
    const parts = new Set(motion.parts(20).map(({ part }) => part.replace(/-\d+$/, '')));
    expect(parts.size).toBeGreaterThanOrEqual(3);
    const turns = teacups.motion.stages.map((stage) => stage.turns);
    expect(new Set(turns).size).toBe(turns.length);
  });

  it('roll the Waltzer over hills, and lean the riders with them', () => {
    const motion = motionOf(waltzer);
    const poses = Array.from({ length: 400 }, (_, index) => motion.seatPose(0, 10 + index * 0.05));
    const heights = poses.map(({ position }) => position.y);
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(0.4);
    expect(Math.min(...poses.map(({ up }) => up.y))).toBeLessThan(0.995);
  });

  it('raise the arms of the Octopus out of step, with the shells kept level', () => {
    const cars = carsAt(octopus, octopus.duration / 2).map(({ position }) => position.y);
    expect(Math.max(...cars) - Math.min(...cars)).toBeGreaterThan(1);
    const { up } = motionOf(octopus).seatPose(0, 25);
    expect(dot(up, { x: 0, y: 1, z: 0 })).toBeGreaterThan(0.99);
  });

  it('are rejected if two cars would touch', () => {
    const wider = (stage: Stage): Stage =>
      stage.space
        ? { ...stage, space: { ...stage.space, radius: stage.space.radius * 2.6 } }
        : stage;
    for (const ride of [waltzer, teacups, octopus]) {
      expect(changed(ride, wider)).toMatch(/two cars would touch/);
    }
  });

  it('are rejected if two arms would touch, or a car would hit the floor', () => {
    const thicker = (stage: Stage): Stage =>
      stage.arm ? { ...stage, arm: { ...stage.arm, radius: 1.2 } } : stage;
    const lower = (stage: Stage): Stage =>
      stage.arm ? { ...stage, arm: { ...stage.arm, low: -60 } } : stage;
    expect(changed(octopus, thicker)).toMatch(/two arms would touch/);
    expect(changed(octopus, lower)).toMatch(/touch the floor/);
  });

  const plain = (stage: Partial<Stage>): Spinner => ({
    ...teacups,
    capacity: stage.count ?? 1,
    motion: {
      easeSeconds: 9,
      stages: [
        {
          part: 'car',
          count: 1,
          radius: 0,
          height: 2,
          turns: 4,
          space: { radius: 1, below: 0.1, above: 2 },
          ...stage,
        },
      ],
      seats: [{ x: 0, y: 0, z: 0, faces: 0 }],
      bounds: { inner: 0, outer: 9, floor: 0 },
    },
  });

  it('can climb and lean over, and are level again at both ends', () => {
    const ride = plain({ count: 1, lift: 1.5, tilt: { degrees: 20, turns: 3 }, radius: 3 });
    const motion = motionOf(ride);
    expect(motion.problems()).toEqual([]);
    const middle = motion.seatPose(0, ride.duration / 2);
    expect(middle.position.y).toBeCloseTo(3.5, 5);
    expect(middle.up.y).toBeCloseTo(Math.cos((20 * Math.PI) / 180), 5);
    for (const end of [0, ride.duration]) {
      expect(motion.seatPose(0, end).up.y).toBeCloseTo(1, 5);
      expect(motion.seatPose(0, end).position.y).toBeCloseTo(2, 5);
    }
    // The low edge has to clear the floor, not only the middle.
    const low = plain({ height: 0.3, tilt: { degrees: 20, turns: 3 } });
    expect(motionOf(low).problems().join()).toMatch(/touch the floor/);
  });

  it('can run round an oval, and whip at its ends', () => {
    const ride = plain({ count: 6, radius: 2.5, turns: 5, oval: { straight: 4, whip: 40 } });
    const motion = motionOf(ride);
    expect(motion.problems()).toEqual([]);
    const poses = Array.from({ length: 6000 }, (_, index) => motion.seatPose(0, index / 90));
    let yawed = 0;
    poses.forEach(({ position: { x, z }, forward }, index) => {
      // Always 2.5 metres from the line down the middle.
      const across = Math.max(0, Math.abs(x) - 2);
      expect(Math.hypot(across, z)).toBeCloseTo(2.5, 5);
      const next = poses[index + 1]?.forward;
      if (next) expect(dot(forward, next)).toBeGreaterThan(Math.cos(0.09));
      const out = { x: (Math.sign(x) * across) / 2.5, y: 0, z: z / 2.5 };
      yawed = Math.max(yawed, Math.acos(Math.min(1, dot(forward, out))));
    });
    expect(yawed).toBeCloseTo((40 * Math.PI) / 180, 1);
    expect(distance(motion.seatPose(0, 0).position, motion.seatPose(0, 66).position)).toBeLessThan(
      1e-6,
    );
    expect(changed(ride, (stage) => ({ ...stage, hills: { count: 2, height: 1 } }))).toMatch(
      /an oval cannot/,
    );
  });
});
