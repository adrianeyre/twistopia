import { describe, expect, it } from 'vitest';
import { RIDES } from '../content/catalogue.ts';
import type { DefinitionFor } from '../content/schema.ts';
import { distance } from '../vector.ts';
import { carFrame, sceneSeconds } from './dark-ride.ts';
import { motionOf } from './engines.ts';

type DarkRide = DefinitionFor<'dark-ride'>;
const DARK_RIDES = RIDES.filter((ride): ride is DarkRide => ride.engine === 'dark-ride');
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z);

/** The moment that a car gets to somewhere along the track, to the nearest twentieth of a second. */
const arrival = (ride: DarkRide, scene: DarkRide['motion']['scenes'][number]): number => {
  const { interval } = ride.motion;
  for (let time = 0; time < ride.duration; time += 0.05) {
    const [before, after] = [time, time + 0.05].map((each) => sceneSeconds(ride, scene, each));
    const isReset = (before as number) > (after as number);
    // Each scene begins again for every car, so take the time when this car is beside it.
    if (isReset && Math.floor(time / interval) === Math.floor(progress(ride, scene) / interval))
      return time + 0.05;
  }
  return NaN;
};
/** Roughly when the first car is at a scene, found by walking along the track. */
const progress = (ride: DarkRide, { at }: DarkRide['motion']['scenes'][number]): number => {
  let metres = 0;
  let last = carFrame(ride, 0).at;
  for (let time = 0; time < ride.duration; time += 0.05) {
    const next = carFrame(ride, time).at;
    metres += flat(last, next);
    last = next;
    if (metres >= at) return time;
  }
  return NaN;
};

describe.each(DARK_RIDES.map((ride) => [ride.name, ride] as const))('%s', (_, ride) => {
  const motion = motionOf(ride);
  const { interval, cars, scenes } = ride.motion;

  it('has at least five scenes, each with actors of its own', () => {
    expect(scenes.length).toBeGreaterThanOrEqual(5);
    const casts = scenes.map(({ actors }) => JSON.stringify(actors));
    expect(new Set(casts).size).toBe(scenes.length);
    for (const { actors } of scenes) expect(actors.length).toBeGreaterThan(0);
  });

  it('begins every scene as a car arrives at it', () => {
    for (const scene of scenes) {
      const time = arrival(ride, scene);
      expect(Math.abs(time - progress(ride, scene))).toBeLessThan(0.3);
      expect(sceneSeconds(ride, scene, time)).toBeLessThan(0.1);
      // It begins again for the next car.
      expect(sceneSeconds(ride, scene, time + interval)).toBeLessThan(0.1);
    }
  });

  it('looks the same after every lap', () => {
    const lap = interval * cars;
    const [now, later] = [motion.parts(4.3), motion.parts(4.3 + lap)];
    now.forEach(({ part, position }, index) => {
      expect(later[index]?.part).toBe(part);
      expect(distance(position, later[index]?.position ?? position)).toBeLessThan(1e-3);
    });
  });

  it('stands still while people board, and brings everybody back to the platform', () => {
    const { boarding } = ride.motion;
    const back = carFrame(ride, interval * cars - boarding).at;
    expect(distance(carFrame(ride, 0).at, back)).toBeLessThan(0.02);
  });

  it('is drawn only from inside, and gives a following camera walls to stay within', () => {
    expect(ride.interior).toBeDefined();
    const parts = new Set(scenes.flatMap(({ actors }) => actors.map(({ part }) => part)));
    for (const part of parts) expect(part).toMatch(/^inside-/);
    expect(motion.walls.length).toBeGreaterThan(3);
    expect(motion.problems()).toEqual([]);
  });
});

describe('dark rides', () => {
  const [ride] = DARK_RIDES as [DarkRide];

  it('turn a car towards what it should look at', () => {
    const looking = DARK_RIDES.flatMap((each) =>
      each.motion.scenes.flatMap((scene) => (scene.look ? [[each, scene] as const] : [])),
    );
    expect(looking.length).toBeGreaterThan(3);
    for (const [each, scene] of looking) {
      const [x, z] = scene.look as [number, number];
      const middle = { ...scene, at: (scene.at + scene.until) / 2 };
      const { at, z: back } = carFrame(each, progress(each, middle));
      const size = Math.hypot(x - at.x, z - at.z);
      const agree = (-back.x * (x - at.x) - back.z * (z - at.z)) / size;
      expect(agree).toBeGreaterThan(0.9);
    }
  });

  it('are rejected if a car would touch a wall, or a scene would jump', () => {
    const tight = structuredClone(ride);
    const { at } = carFrame(ride, 20);
    tight.motion.walls.push({ from: [at.x - 1, at.z], to: [at.x + 1, at.z] });
    expect(motionOf(tight).problems().join()).toMatch(/touch the wall/);
    const jumpy = structuredClone(ride);
    jumpy.motion.scenes[0]?.actors.push({
      part: 'inside-jumpy',
      keys: [
        { at: 0, x: 0, y: 0, z: 0 },
        { at: 1, x: 1, y: 0, z: 0 },
      ],
    });
    expect(motionOf(jumpy).problems().join()).toMatch(/does not end where it began/);
  });
});
