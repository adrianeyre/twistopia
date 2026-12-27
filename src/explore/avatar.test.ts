import { describe, expect, it } from 'vitest';
import { AVATAR_RADIUS, WALKING_SPEED, isFree, walk } from './avatar.ts';
import type { GroundPosition, Park, WalkInput } from './avatar.ts';
import { box, cylinder } from './colliders.ts';
import { ParkLayout } from '../simulation/building/layout.ts';
import { PARK_EDGE, tileKey, tileMiddle } from '../simulation/grid.ts';
import { at, build, busyPark, newPark, send } from '../simulation/testing/parks.ts';
import { wayOf } from '../simulation/rides/way.ts';
import { findObject } from '../simulation/state.ts';
import type { ParkState } from '../simulation/state.ts';
import { Walkable } from './walkable.ts';

const FORWARD: WalkInput = { forward: 1, right: 0 };
const field = (...colliders: Park['colliders']): Park => ({
  bounds: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 },
  colliders,
});

function walkFor(
  seconds: number,
  fps: number,
  park: Park,
  { start = { x: 0, z: 0 }, input = FORWARD, yaw = 0 } = {},
): GroundPosition {
  let position: GroundPosition = start;
  for (let frame = 0; frame < seconds * fps; frame++) {
    position = walk(position, input, yaw, 1 / fps, park);
  }
  return position;
}

describe('walking', () => {
  it.each([30, 60, 120])('covers the same ground at %i fps', (fps) => {
    const { x, z } = walkFor(4, fps, field());
    expect(x).toBeCloseTo(0, 6);
    expect(z).toBeCloseTo(-4 * WALKING_SPEED, 6);
  });

  it('is no faster diagonally', () => {
    const { x, z } = walkFor(2, 60, field(), { input: { forward: 1, right: 1 } });
    expect(Math.hypot(x, z)).toBeCloseTo(2 * WALKING_SPEED, 6);
  });

  it('goes the way the camera looks', () => {
    const left = walkFor(1, 60, field(), { yaw: Math.PI / 2 });
    expect(left.x).toBeCloseTo(-WALKING_SPEED, 6);
    expect(left.z).toBeCloseTo(0, 6);
  });

  it('moves in the very first frame', () => {
    expect(walk({ x: 0, z: 0 }, FORWARD, 0, 1 / 60, field()).z).toBeLessThan(0);
  });

  it.each([4, 30, 60, 120])('stops at boxes and cylinders at %i fps', (fps) => {
    const wall = field(box(0, -5, 10, 0.3, 3));
    expect(walkFor(6, fps, wall).z).toBeCloseTo(-5 + 0.15 + AVATAR_RADIUS, 2);
    const pole = field(cylinder(0, -5, 0.5, 0, 3));
    expect(walkFor(1.2, fps, pole).z).toBeGreaterThan(-5 + 0.5 + AVATAR_RADIUS - 0.01);
  });

  it('slides along a wall and passes under high objects', () => {
    const wall = field(box(0, -5, 40, 0.3, 3));
    const { x, z } = walkFor(3, 60, wall, { input: { forward: 1, right: 1 } });
    expect(x).toBeGreaterThan(6);
    expect(z).toBeGreaterThan(-5);
    expect(walkFor(3, 60, field(box(0, -5, 10, 2, 1, 2.5))).z).toBeLessThan(-10);
  });

  it.each([0, 1, 2, 3])('cannot leave the park (direction %i)', (quarter) => {
    const { x, z } = walkFor(30, 30, field(), { yaw: (quarter * Math.PI) / 2 });
    expect(Math.max(Math.abs(x), Math.abs(z))).toBeLessThanOrEqual(50);
    expect(Math.max(Math.abs(x), Math.abs(z))).toBeGreaterThan(49);
  });
});

const walkableOf = (state: ParkState) => new Walkable(new ParkLayout(state), state.objects);

describe('walking in a park that the Player built', () => {
  const state = busyPark();
  build(state, { kind: 'blueprint', definition: 'timber-fang' }, at(33, 13));
  const park = walkableOf(state);

  it('never lets the Avatar into something solid or out of the park, whichever way it goes', () => {
    let position = park.safePlace({ x: 0, z: 0 });
    expect(park.isSafe(position)).toBe(true);
    for (let frame = 0; frame < 4_000; frame++) {
      const yaw = Math.sin(frame * 0.0031) * 9 + Math.sin(frame * 0.017) * 2;
      position = walk(position, FORWARD, yaw, 1 / 30, park);
      expect(isFree(position, park)).toBe(true);
      expect(Math.max(Math.abs(position.x), Math.abs(position.z))).toBeLessThan(PARK_EDGE);
    }
  });

  it('finds a safe place on a path from anywhere, even inside a Ride', () => {
    for (const { x, z } of state.objects) {
      const inside = tileMiddle({ x: x + 1, z: z + 1 });
      expect(park.isSafe(park.safePlace(inside))).toBe(true);
    }
  });

  it('climbs onto a raised path only by its slope, and stands at the right height', () => {
    const raised = newPark();
    const [x, z] = [32, 57];
    send(raised, { type: 'layPath', kind: 'path', level: 1, tiles: [tileKey({ x, z })] });
    const hill = walkableOf(raised);
    const top = tileMiddle({ x, z });
    expect(hill.heightAt(top.x, top.z)).toBeGreaterThan(0.4);
    // From the side, the edge of the path is too high to step up.
    const side = walkFor(3, 60, hill, { start: { x: top.x - 6, z: top.z }, yaw: -Math.PI / 2 });
    expect(hill.heightAt(side.x, side.z)).toBe(0);
  });

  it('walks up and down hills, and stops at the edge of a lake', () => {
    const state = newPark();
    const tiles = [
      [20, 40],
      [21, 40],
      [20, 41],
      [21, 41],
    ].map(([x = 0, z = 0]) => tileKey({ x, z }));
    for (let level = 0; level < 3; level++) {
      send(state, { type: 'shapeLand', action: 'raise', tiles });
    }
    send(state, { type: 'setWater', water: true, tiles: [tileKey({ x: 20, z: 28 })] });
    const hill = walkableOf(state);
    const start = tileMiddle({ x: 20, z: 47 });
    let place: GroundPosition = start;
    let highest = 0;
    for (let frame = 0; frame < 30 * 20; frame++) {
      place = walk(place, FORWARD, 0, 1 / 30, hill);
      expect(place.y).toBeCloseTo(hill.heightAt(place.x, place.z), 6);
      highest = Math.max(highest, place.y ?? 0);
    }
    expect(highest).toBeGreaterThan(2.8);
    // It has walked over the hill, down the far side, and as far as the lake.
    expect(place.z).toBeCloseTo(tileMiddle({ x: 20, z: 28 }).z + 1.5, 0);
  });

  it('walks through a tunnel, or over the hill above it', () => {
    const state = newPark();
    const square = [30, 31, 32, 33, 34].flatMap((x) =>
      [28, 29, 30, 31, 32].map((z) => tileKey({ x, z })),
    );
    for (let level = 0; level < 5; level++) {
      send(state, { type: 'shapeLand', action: 'raise', tiles: square });
    }
    const tiles = Array.from({ length: 27 }, (_, index) => tileKey({ x: 32, z: 44 - index }));
    send(state, { type: 'layPath', kind: 'path', level: 0, keepLevel: true, tiles });
    const hill = walkableOf(state);
    const crossing = (x: number) => {
      let place: GroundPosition = tileMiddle({ x, z: 44 });
      let highest = 0;
      for (let frame = 0; frame < 30 * 17; frame++) {
        place = walk(place, FORWARD, 0, 1 / 30, hill);
        highest = Math.max(highest, place.y ?? 0);
      }
      expect(place.z).toBeLessThan(tileMiddle({ x: 32, z: 22 }).z);
      return highest;
    };
    expect(crossing(32)).toBeLessThan(0.1);
    expect(crossing(34)).toBeGreaterThan(4.5);
    // On top of the hill, right over the tunnel.
    const top = tileMiddle({ x: 32, z: 30 });
    expect(walk({ ...top, y: 5 }, FORWARD, 0, 1 / 30, hill).y).toBeCloseTo(5, 1);
  });

  it.each([
    ['park-railway', false],
    ['monorail', true],
    ['chairlift', true],
  ])('meets the way of the %s (walks past: %s)', (definition, passes) => {
    const state = newPark();
    const ride = findObject(state, build(state, { kind: 'ride', definition }, at(28, 34)));
    const way = ride && wayOf(ride);
    if (!way) throw new Error('It has no track');
    // From the middle of the loop, straight on to the far side of it.
    const far = way.frames.reduce((a, b) => (b.position.z < a.position.z ? b : a)).position;
    const start = { x: far.x, z: far.z + 5 };
    const { z } = walkFor(6, 30, walkableOf(state), { start });
    if (passes) expect(z).toBeLessThan(far.z - 3);
    else expect(z).toBeGreaterThan(far.z);
  });
});
