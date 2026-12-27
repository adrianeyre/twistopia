import { describe, expect, it } from 'vitest';
import { edgeOf } from '../simulation/building/edges.ts';
import { facing } from '../simulation/building/ground.ts';
import { createObject } from '../simulation/building/objects.ts';
import { tileKey, tileMiddle } from '../simulation/grid.ts';
import type { Spot } from '../simulation/grid.ts';
import { at, build, connect, lineOf, newPark, send } from '../simulation/testing/parks.ts';
import { applyCommand } from '../simulation/commands.ts';
import { facePath, fencesAlong, snapDecoration, snapFence } from './snapping.ts';

const fence = { kind: 'scenery', definition: 'picket-fence' } as const;
const NORTH = 0;
const EAST = 1;
const SOUTH = 2;

function parkWithPath() {
  const state = newPark();
  send(state, { type: 'layPath', kind: 'path', level: 0, tiles: lineOf([10, 20], [20, 20]) });
  return state;
}

describe('fences', () => {
  it('snap to the edge of a path that the Player points near', () => {
    const state = parkWithPath();
    const tile = { x: 15, z: 19 };
    const { x, z } = tileMiddle(tile);
    // A little nearer to the east side, but the path is to the south.
    const spot = snapFence(state, tile, { x: x + 0.6, z: z + 0.2 });
    expect(facing(spot.rotation)).toBe(SOUTH);
    // Away from any path, the nearest side wins.
    const alone = { x: 40, z: 40 };
    const middle = tileMiddle(alone);
    const free = snapFence(state, alone, { x: middle.x + 1.2, z: middle.z });
    expect(facing(free.rotation)).toBe(EAST);
  });

  it('run down one side of a path in one drag, and can all be built', () => {
    const state = parkWithPath();
    const tiles = lineOf([10, 20], [19, 20]).map((key) => ({
      x: key % 64,
      z: Math.floor(key / 64),
    }));
    const [start] = tiles;
    if (!start) throw new Error('The drag is empty');
    const { x, z } = tileMiddle(start);
    const spots = fencesAlong(state, tiles, snapFence(state, start, { x, z: z - 1.2 }));
    expect(spots).toHaveLength(10);
    for (const { rotation } of spots) expect(facing(rotation)).toBe(NORTH);
    expect(applyCommand(state, { type: 'placeMany', item: fence, spots })).toBeUndefined();
    const edges = new Set(state.objects.map(edgeOf));
    expect(edges.size).toBe(10);
  });

  it('go round the outside of a corner without gaps, and never double up', () => {
    const state = newPark();
    const path = lineOf([10, 20], [15, 20], [15, 26]);
    send(state, { type: 'layPath', kind: 'path', level: 0, tiles: path });
    const tiles = path.map((key) => ({ x: key % 64, z: Math.floor(key / 64) }));
    for (const direction of [NORTH, SOUTH]) {
      const first: Spot = { x: 10, z: 20, level: 0, rotation: 0 };
      const { x, z } = tileMiddle(first);
      const snapped = snapFence(state, first, { x, z: z + (direction === NORTH ? -1.2 : 1.2) });
      const spots = fencesAlong(state, tiles, snapped);
      const edges = spots.map((spot, index) => edgeOf(createObject(index + 1, fence, spot)));
      expect(new Set(edges).size).toBe(edges.length);
      // The outside of a corner has one side more than the drag has tiles, and the inside one less.
      expect(spots).toHaveLength(tiles.length + (direction === NORTH ? 1 : -1));
    }
  });
});

describe('queue decorations and Facilities', () => {
  it('attach to the queue line, and face the people walking up it', () => {
    const state = parkWithPath();
    const id = build(state, { kind: 'ride', definition: 'gallopers' }, at(12, 8));
    connect(state, id, 3);
    const queue = Object.keys(state.paths)
      .map(Number)
      .filter((key) => state.paths[key]?.kind === 'queue');
    for (const key of queue) {
      const spot = snapDecoration(state, { x: key % 64, z: Math.floor(key / 64) }, 1);
      expect(tileKey(spot)).toBe(key);
      const item = { kind: 'scenery', definition: 'queue-bunting' } as const;
      expect(applyCommand(state, { type: 'place', item, spot })).toBeUndefined();
    }
    expect(queue.length).toBeGreaterThan(0);
  });

  it('turn a bench to face the path beside it', () => {
    const state = parkWithPath();
    // The front is the side opposite the one that the rotation faces.
    expect((facing(facePath(state, { x: 15, z: 19 }, 1)) + 2) & 3).toBe(SOUTH);
    expect((facing(facePath(state, { x: 15, z: 21 }, 1)) + 2) & 3).toBe(NORTH);
    expect(facePath(state, { x: 40, z: 40 }, 3)).toBe(3);
  });
});
