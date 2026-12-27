import { describe, expect, it } from 'vitest';
import { createObject } from '../simulation/building/objects.ts';
import { PARK_EDGE, tileKey, tileMiddle } from '../simulation/grid.ts';
import { at, newPark } from '../simulation/testing/parks.ts';
import { BuildCamera, CAMERA_LIMITS } from './camera.ts';
import { dragLine, objectUnder, pathUnder, tileUnder } from './picking.ts';

const camera = () => new BuildCamera({ x: 0, z: 0, yaw: 0.6, tilt: 0.8, distance: 50 });

describe('the build camera', () => {
  it('orbits and zooms, but stays above the ground and inside its limits', () => {
    const { lowest, highest, nearest, furthest } = CAMERA_LIMITS;
    const view = camera();
    for (const [down, notches] of [
      [-90_000, -90_000],
      [90_000, 90_000],
    ] as const) {
      view.orbit(40, down);
      view.zoom(notches);
      view.advance(0, true);
      expect(view.now.tilt).toBeGreaterThanOrEqual(lowest);
      expect(view.now.tilt).toBeLessThanOrEqual(highest);
      expect(view.now.distance).toBeGreaterThanOrEqual(nearest);
      expect(view.now.distance).toBeLessThanOrEqual(furthest);
      expect(view.position.y).toBeGreaterThan(1);
    }
  });

  it('cannot pan away from the park', () => {
    const view = camera();
    view.pan(1e6, 1e6, 800);
    expect(Math.abs(view.goal.x)).toBeLessThanOrEqual(PARK_EDGE);
    expect(Math.abs(view.goal.z)).toBeLessThanOrEqual(PARK_EDGE);
  });

  it('keeps the ground under the mouse while it pans', () => {
    const view = new BuildCamera({ x: 0, z: 0, yaw: 0, tilt: 1.5, distance: 50 });
    const before = view.now;
    view.pan(100, 0, 800);
    // The camera goes left, so the ground goes right.
    expect(view.goal.x).toBeLessThan(before.x);
    expect(view.goal.z).toBeCloseTo(before.z, 6);
  });

  it('glides after its goal, or jumps there when motion is reduced', () => {
    const view = camera();
    view.lookAt(20, 0);
    view.advance(1 / 60);
    expect(view.now.x).toBeGreaterThan(0);
    expect(view.now.x).toBeLessThan(20);
    view.advance(1 / 60, true);
    expect(view.now.x).toBe(20);
  });
});

describe('pointing at the park', () => {
  it('finds the tile in the middle of the screen', () => {
    const middle = tileMiddle({ x: 20, z: 30 });
    const view = new BuildCamera({ ...middle, yaw: 1, tilt: 0.7, distance: 40 });
    expect(tileUnder(view.ray(0, 0, 1.6), 0)).toEqual({ x: 20, z: 30 });
  });

  it('finds nothing in the sky or outside the park', () => {
    const view = new BuildCamera({ x: 0, z: 0, yaw: 0, tilt: 0.2, distance: 40 });
    expect(tileUnder(view.ray(0, 1, 1.6), 0)).toBeUndefined();
  });

  it('finds paths and objects, nearest first', () => {
    const { paths } = newPark();
    const gate = tileMiddle({ x: 32, z: 62 });
    const down = new BuildCamera({ ...gate, yaw: 0, tilt: 1.5, distance: 40 });
    expect(pathUnder(down.ray(0, 0, 1), paths)).toBe(tileKey({ x: 32, z: 62 }));

    const tree = createObject(1, { kind: 'scenery', definition: 'oak-tree' }, at(20, 20));
    const ride = createObject(2, { kind: 'ride', definition: 'gallopers' }, at(18, 12));
    const over = new BuildCamera({
      ...tileMiddle({ x: 20, z: 20 }),
      yaw: 0,
      tilt: 0.6,
      distance: 40,
    });
    expect(objectUnder(over.ray(0, 0, 1), [ride, tree])).toBe(1);
    expect(objectUnder(over.ray(0, 0, 1), [ride])).not.toBe(1);
  });

  it('draws lines that never skip a tile or cut a corner', () => {
    const line = dragLine({ x: 3, z: 9 }, { x: 8, z: 6 });
    expect(line).toHaveLength(9);
    line.slice(1).forEach(({ x, z }, index) => {
      const before = line[index] ?? { x: 0, z: 0 };
      expect(Math.abs(x - before.x) + Math.abs(z - before.z)).toBe(1);
    });
    expect(dragLine({ x: 1, z: 1 }, { x: 1, z: 1 })).toEqual([{ x: 1, z: 1 }]);
  });
});
