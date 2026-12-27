import { describe, expect, it } from 'vitest';
import { RIDES } from '../content/catalogue.ts';
import type { DefinitionFor } from '../content/schema.ts';
import { distance } from '../vector.ts';
import type { Inside } from './engine.ts';
import { motionOf } from './engines.ts';
import { walkOf } from './walk-through.ts';
import { wallDistance } from './walls.ts';

type WalkThrough = DefinitionFor<'walk-through'>;
const WALK_THROUGHS = RIDES.filter((ride): ride is WalkThrough => ride.engine === 'walk-through');
const live = (run: number, clock = 0) => ({ run, clock }) as never;

describe.each(WALK_THROUGHS.map((ride) => [ride.name, ride] as const))('%s', (_, ride) => {
  const motion = motionOf(ride);
  const runs = Array.from({ length: ride.motion.variety }, (_, run) => run);

  it('lets every Visitor out by the exit, never through a wall', () => {
    const [ex, , ez] = ride.motion.places[ride.motion.end] as [number, number, number];
    for (const run of runs) {
      const seconds = motion.runTime(run);
      let before = motion.seatPose(0, 0, live(run));
      for (let time = 0.05; time <= seconds; time += 0.05) {
        const pose = motion.seatPose(0, time, live(run, time));
        const { x, y, z } = pose.position;
        // No jumps, even on a floor that moves, or on the way down a slide.
        expect(distance(pose.position, before.position)).toBeLessThan(0.3);
        const wall = motion.walls.find(
          ({ bottom, top, ...rest }) =>
            bottom < y + 1.7 && top > y + 0.1 && wallDistance({ bottom, top, ...rest }, x, z) < 0.2,
        );
        expect(wall).toBeUndefined();
        before = pose;
      }
      expect(Math.hypot(before.position.x - ex, before.position.z - ez)).toBeLessThan(0.3);
    }
  });

  it('is explored in different ways, wrong turnings and all', () => {
    const walks = runs.map((run) => walkOf(ride, run));
    expect(new Set(walks.map(({ places }) => places.join())).size).toBeGreaterThan(3);
    const times = walks.map(({ seconds }) => seconds);
    expect(Math.max(...times) - Math.min(...times)).toBeGreaterThan(10);
    // Somebody comes back past a place that they have been to already.
    expect(walks.some(({ places }) => new Set(places).size < places.length)).toBe(true);
  });

  it('is the same every time for the same run', () => {
    expect(walkOf(structuredClone(ride), 5).places).toEqual(walkOf(ride, 5).places);
  });

  it('is sound', () => {
    // One in the open air has no dark inside, but then its walls or leaves are close to the camera.
    if (!ride.interior) expect(ride.follow).toBeLessThan(5);
    expect(motion.problems()).toEqual([]);
  });
});

describe('walk-throughs', () => {
  const [ride] = WALK_THROUGHS as [WalkThrough];

  it('are rejected if somebody would get stuck or walk into a wall', () => {
    const lonely = structuredClone(ride);
    lonely.motion.places.nowhere = [0, 0.1, 0];
    expect(motionOf(lonely).problems().join()).toMatch(/nobody could get out from nowhere/);
    const blocked = structuredClone(ride);
    const { position } = motionOf(ride).seatPose(0, 12, live(0));
    const { x, z } = position;
    blocked.motion.walls.push({ from: [x - 0.5, z], to: [x + 0.5, z] });
    expect(motionOf(blocked).problems().join()).toMatch(/walk into a wall/);
  });

  it('carry whoever stands on a floor that moves', () => {
    const moving = WALK_THROUGHS.flatMap((each) =>
      each.motion.floors.flatMap((floor) => (floor.bobs ? [[each, floor] as const] : [])),
    );
    expect(moving.length).toBeGreaterThan(5);
    for (const [each, { from, to, height, bobs }] of moving) {
      const inside = motionOf(each).inside as Inside;
      const [x, z] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
      const heights = Array.from({ length: 40 }, (_, step) =>
        inside.heightAt(x, z, height, (step / 40) * (bobs?.period ?? 1)),
      );
      const swing = Math.max(...heights) - Math.min(...heights);
      expect(swing).toBeGreaterThan((bobs?.amount ?? 0) * 1.8);
    }
  });
});
