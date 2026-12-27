import { afterEach, describe, expect, it } from 'vitest';
import { RIDES, addRideForTest, rideDefinition } from '../content/catalogue.ts';
import type { RideDefinition } from '../content/schema.ts';
import { findObject } from '../state.ts';
import { at, build, connect, lineOf, newPark, runUntil, send } from '../testing/parks.ts';
import { cross, dot, length, subtract } from '../vector.ts';
import { deckAngle } from './carousel.ts';
import { motionOf } from './engines.ts';
import { swingAngle } from './pendulum.ts';

const only = <E extends RideDefinition['engine']>(id: string, engine: E) => {
  const definition = rideDefinition(id);
  if (definition.engine !== engine) throw new Error(`${id} has another engine`);
  return definition as Extract<RideDefinition, { engine: E }>;
};
const times = (duration: number, step: number) =>
  Array.from({ length: Math.ceil(duration / step) + 1 }, (_, index) => index * step);

describe('every Ride', () => {
  it.each(RIDES.map((ride) => [ride.name, ride] as const))(
    '%s moves riders smoothly, and stays inside its own space',
    (_, ride) => {
      const motion = motionOf(ride);
      const step = 1 / 60;
      for (const seat of [0, motion.seats - 1]) {
        let before = motion.seatPose(seat, 0);
        for (const time of times(motion.duration, step)) {
          const pose = motion.seatPose(seat, time);
          // No jumps: nobody moves faster than 35 metres a second.
          expect(length(subtract(pose.position, before.position))).toBeLessThan(35 * step);
          expect(length(pose.forward)).toBeCloseTo(1, 5);
          expect(length(pose.up)).toBeCloseTo(1, 5);
          expect(dot(pose.forward, pose.up)).toBeCloseTo(0, 5);
          // A Ride with a route goes out across the park. transport.test.ts keeps it on its track.
          if (ride.engine !== 'transport') {
            const { width, depth } = ride.size;
            expect(Math.abs(pose.position.x)).toBeLessThanOrEqual((width * 3) / 2 + 0.01);
            expect(Math.abs(pose.position.z)).toBeLessThanOrEqual((depth * 3) / 2 + 0.01);
          }
          expect(pose.position.y).toBeGreaterThanOrEqual(0);
          expect(pose.position.y).toBeLessThan(ride.height);
          before = pose;
        }
      }
    },
  );
});

describe('carousels', () => {
  const gallopers = only('gallopers', 'carousel');

  it('speed up and slow down gently, and end where they began', () => {
    const turned = (time: number) => deckAngle(gallopers, time);
    const { duration } = gallopers;
    expect(turned(0)).toBe(0);
    expect(turned(duration)).toBeCloseTo(gallopers.motion.turns * Math.PI * 2, 6);
    const speed = (time: number) => (turned(time + 0.01) - turned(time)) / 0.01;
    expect(speed(0)).toBeLessThan(0.001);
    expect(speed(duration - 0.02)).toBeLessThan(0.001);
    let fastest = 0;
    for (const time of times(duration, 0.1)) {
      fastest = Math.max(fastest, speed(time));
      expect(Math.abs(speed(time + 0.1) - speed(time))).toBeLessThan(0.02);
    }
    expect(fastest).toBeGreaterThan(0.6);
  });

  it('raise and lower each horse, with neighbours out of step', () => {
    const motion = motionOf(gallopers);
    const heights = (seat: number) =>
      times(75, 0.1).map((time) => motion.seatPose(seat, time).position.y);
    const [first, second] = [heights(0), heights(1)];
    expect(Math.max(...first) - Math.min(...first)).toBeCloseTo(0.52, 1);
    expect(Math.max(...first.map((y, i) => Math.abs(y - (second[i] ?? 0))))).toBeGreaterThan(0.3);
  });

  it('have riders face the way they travel', () => {
    const motion = motionOf(gallopers);
    const [a, b] = [motion.seatPose(3, 30), motion.seatPose(3, 30.05)];
    const way = subtract(b.position, a.position);
    expect(dot(way, a.forward) / length(way)).toBeGreaterThan(0.85);
  });
});

describe('pendulums', () => {
  const galleon = only('pirate-galleon', 'pendulum');

  it('build up their swing, then slow down naturally', () => {
    const peaks: number[] = [];
    let before = 0;
    let rising = true;
    for (const time of times(galleon.duration, 1 / 60)) {
      const size = Math.abs(swingAngle(galleon, time));
      if (rising && size < before) peaks.push(before);
      rising = size >= before;
      before = size;
    }
    const top = peaks.indexOf(Math.max(...peaks));
    const largest = (galleon.motion.maxAngle * Math.PI) / 180;
    expect(peaks[top]).toBeCloseTo(largest, 1);
    peaks.slice(1, top).forEach((peak, i) => expect(peak).toBeGreaterThan(peaks[i] as number));
    const last = peaks.slice(-7);
    last.slice(1).forEach((peak, i) => expect(peak).toBeLessThan(last[i] as number));
    expect(swingAngle(galleon, galleon.duration)).toBeCloseTo(0, 6);
  });

  it('are rejected if the moving part could touch the frame or the ground', () => {
    const wide = structuredClone(galleon);
    wide.motion.hull.halfWidth = 2.7;
    expect(motionOf(wide).problems().join()).toMatch(/touch its frame/);
    const low = structuredClone(galleon);
    low.motion.axleHeight = 9;
    expect(motionOf(low).problems().join()).toMatch(/touch the ground/);
  });

  it('sit riders with their backs to the ends of the ship', () => {
    const motion = motionOf(galleon);
    expect(motion.seatPose(motion.ends?.back ?? -1, 0).forward.x).toBe(1);
    expect(motion.seatPose(motion.ends?.front ?? -1, 0).forward.x).toBe(-1);
  });
});

describe('route Rides', () => {
  const helter = only('helter-skelter', 'route');
  const motion = motionOf(helter);

  it('climb inside, slide down the outside and walk off', () => {
    const poses = times(motion.duration, 0.5).map((time) => motion.seatPose(0, time));
    expect(Math.max(...poses.map(({ position }) => position.y))).toBeCloseTo(10, 1);
    const slides = poses.filter(({ stance }) => stance === 'slide');
    expect(slides.length).toBeGreaterThan(20);
    for (const { position } of slides) {
      expect(Math.hypot(position.x, position.z)).toBeGreaterThan(2.4);
    }
    expect(poses[0]?.stance).toBe('walk');
    expect(poses.at(-1)?.stance).toBe('walk');
    expect(poses.at(-1)?.position.y).toBeCloseTo(0, 5);
  });

  it('keep several riders apart all the way', () => {
    for (const first of times(motion.interval, 0.1)) {
      const riders = Array.from({ length: motion.seats }, (_, index) => first + index * 5)
        .filter((time) => time < motion.duration)
        .map((time) => motion.seatPose(0, time).position);
      riders.forEach((a, i) =>
        riders.slice(i + 1).forEach((b) => {
          const flat = Math.hypot(a.x - b.x, a.z - b.z);
          expect(flat > 0.9 || Math.abs(a.y - b.y) > 1.9).toBe(true);
        }),
      );
    }
  });

  it('lean sliders back with the slope', () => {
    const pose = motion.seatPose(0, 40);
    expect(pose.stance).toBe('slide');
    expect(pose.forward.y).toBeLessThan(0);
    expect(cross(pose.forward, pose.up).y).toBeCloseTo(0, 6);
  });
});

describe('a new definition on an existing engine', () => {
  let forget: (() => void) | undefined;
  afterEach(() => forget?.());

  it('works with no new code', () => {
    // Used only by this test: a small, quick, two-row carousel.
    const teacups: RideDefinition = {
      ...only('gallopers', 'carousel'),
      id: 'test-carousel',
      name: 'Test Carousel',
      size: { width: 3, depth: 4 },
      capacity: 5,
      duration: 12,
      entrance: { x: -1, z: 1 },
      exit: { x: 3, z: 2 },
      motion: {
        turns: 2,
        easeSeconds: 3,
        deckHeight: 0.2,
        rows: [
          { radius: 3, seats: 3, offset: 0, saddleHeight: 0.8, rise: 0.1, risesPerTurn: 2 },
          { radius: 1.5, seats: 2, offset: 0, saddleHeight: 0.8, rise: 0, risesPerTurn: 0 },
        ],
      },
    };
    forget = addRideForTest(teacups);
    expect(motionOf(teacups).problems()).toEqual([]);

    const state = newPark();
    send(state, { type: 'layPath', kind: 'path', level: 0, tiles: lineOf([32, 63], [32, 50]) });
    const id = build(state, { kind: 'ride', definition: 'test-carousel' }, at(34, 50));
    connect(state, id, 2);
    send(state, { type: 'setOpen', id, open: true });
    send(state, { type: 'setParkOpen', open: true });
    expect(runUntil(state, () => (state.attractions[id]?.cycles ?? 0) >= 2, 300)).toBe(true);
    send(state, { type: 'delete', id });
    expect(findObject(state, id)).toBeUndefined();
  });
});
