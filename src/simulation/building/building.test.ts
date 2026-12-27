import { describe, expect, it } from 'vitest';
import { applyCommand } from '../commands.ts';
import { GATE, MAX_LEVEL, PARK_TILES, tileKey } from '../grid.ts';
import { NOT_YOURS } from './land.ts';
import { findObject, layoutOf } from '../state.ts';
import {
  at,
  attractionOf,
  build,
  busyPark,
  connect,
  lineOf,
  newPark,
  run,
  send,
} from '../testing/parks.ts';
import { doorwaysOf } from './objects.ts';
import { GATE_KEY, pathHeight, queueLine } from './paths.ts';

const TREE = { kind: 'scenery', definition: 'oak-tree' } as const;
const GALLOPERS = { kind: 'ride', definition: 'gallopers' } as const;

describe('placing objects', () => {
  it('refuses overlaps, and says what is in the way', () => {
    const state = newPark();
    build(state, GALLOPERS, at(10, 10));
    for (const [x, z] of [
      [10, 10],
      [14, 14],
      [12, 8],
    ] as const) {
      expect(applyCommand(state, { type: 'place', item: GALLOPERS, spot: at(x, z) })).toBe(
        'Gallopers is in the way.',
      );
    }
    expect(state.objects).toHaveLength(1);
    build(state, GALLOPERS, at(15, 10));
    expect(state.objects).toHaveLength(2);
  });

  it('refuses paths under objects, and objects on paths', () => {
    const state = newPark();
    build(state, TREE, at(5, 5));
    expect(
      applyCommand(state, {
        type: 'layPath',
        kind: 'path',
        level: 0,
        tiles: lineOf([4, 5], [6, 5]),
      }),
    ).toBe('Oak Tree is in the way.');
    expect(applyCommand(state, { type: 'place', item: TREE, spot: at(GATE.x, GATE.z - 1) })).toBe(
      'A path is in the way.',
    );
  });

  it.each([
    ['west', -1, 10],
    ['north', 10, -1],
    ['east', PARK_TILES - 4, 10],
    ['south', 10, PARK_TILES - 4],
  ])('keeps objects inside the %s edge', (_, x, z) => {
    expect(applyCommand(newPark(), { type: 'place', item: GALLOPERS, spot: at(x, z) })).toBe(
      NOT_YOURS,
    );
  });

  it('allows stepped heights up to the limit, and keeps the gate clear', () => {
    const state = newPark();
    build(state, TREE, at(5, 5, 0, MAX_LEVEL));
    expect(findObject(state, 1)?.level).toBe(MAX_LEVEL);
    for (const level of [MAX_LEVEL + 1, -1, 0.5]) {
      expect(applyCommand(state, { type: 'place', item: TREE, spot: at(8, 8, 0, level) })).toMatch(
        /height/,
      );
    }
    expect(applyCommand(state, { type: 'deletePath', tiles: [GATE_KEY] })).toMatch(/no path/);
  });

  it('turns the entrance with the Ride', () => {
    const state = newPark();
    const id = build(state, { kind: 'ride', definition: 'pirate-galleon' }, at(20, 20));
    const spots = [0, 1, 2, 3].map((rotation) => {
      send(state, { type: 'move', id, spot: at(20, 20, rotation as 0 | 1 | 2 | 3) });
      return doorwaysOf(attractionOf(state, id))?.entrance.tile;
    });
    expect(spots).toEqual([
      { x: 22, z: 24 },
      { x: 24, z: 24 },
      { x: 24, z: 19 },
      { x: 19, z: 22 },
    ]);
  });

  it('checks the price, unless money is unlimited', () => {
    const state = newPark(1, false);
    state.money = 100;
    expect(applyCommand(state, { type: 'place', item: TREE, spot: at(3, 3) })).toBe(
      'You need £60 for that.',
    );
    send(state, { type: 'setUnlimitedMoney', unlimited: true });
    build(state, TREE, at(3, 3));
    expect(state.money).toBe(100 - 6_000);
  });
});

describe('undo and redo', () => {
  it('covers placing, moving, turning and deleting, for objects and paths', () => {
    const state = newPark();
    const before = structuredClone({
      objects: state.objects,
      paths: state.paths,
      money: state.money,
    });
    const id = build(state, GALLOPERS, at(10, 10));
    send(state, { type: 'move', id, spot: at(20, 12, 1, 2) });
    send(state, { type: 'layPath', kind: 'path', level: 0, tiles: lineOf([5, 5], [9, 5]) });
    send(state, { type: 'layPath', kind: 'queue', level: 0, tiles: lineOf([5, 6], [5, 9]) });
    send(state, { type: 'deletePath', tiles: lineOf([7, 5], [8, 5]) });
    send(state, { type: 'delete', id });
    const after = structuredClone({
      objects: state.objects,
      paths: state.paths,
      money: state.money,
    });

    for (let step = 0; step < 6; step++) send(state, { type: 'undo' });
    expect({ objects: state.objects, paths: state.paths, money: state.money }).toEqual(before);
    expect(applyCommand(state, { type: 'undo' })).toBe('There is nothing to undo.');
    for (let step = 0; step < 6; step++) send(state, { type: 'redo' });
    expect({ objects: state.objects, paths: state.paths, money: state.money }).toEqual(after);
    expect(applyCommand(state, { type: 'redo' })).toBe('There is nothing to redo.');
  });

  it('remembers at least 50 steps', () => {
    const state = newPark();
    for (let index = 0; index < 60; index++)
      build(state, TREE, at(index % 30, Math.floor(index / 30)));
    for (let index = 0; index < 60; index++) send(state, { type: 'undo' });
    expect(state.objects).toEqual([]);
  });

  it('brings back a deleted Ride in working order, with its price', () => {
    const state = busyPark();
    run(state, 90);
    send(state, { type: 'setPrice', id: 1, price: 111 });
    send(state, { type: 'delete', id: 1 });
    expect(findObject(state, 1)).toBeUndefined();
    run(state, 5);
    send(state, { type: 'undo' });
    expect(findObject(state, 1)).toMatchObject({ price: 111, open: true, x: 8, z: 36 });
    const cycles = state.attractions[1]?.cycles ?? 0;
    run(state, 240);
    expect(state.attractions[1]?.cycles).toBeGreaterThan(cycles);
  });

  it('keeps a price that was set after the change being undone', () => {
    const state = newPark();
    const id = build(state, GALLOPERS, at(10, 10));
    send(state, { type: 'move', id, spot: at(20, 10) });
    send(state, { type: 'setPrice', id, price: 123 });
    send(state, { type: 'undo' });
    expect(findObject(state, id)).toMatchObject({ x: 10, price: 123 });
  });
});

describe('paths', () => {
  it('join up with their neighbours automatically', () => {
    const state = newPark();
    send(state, { type: 'layPath', kind: 'path', level: 0, tiles: lineOf([GATE.x, 60], [20, 60]) });
    expect(layoutOf(state).connected.has(tileKey({ x: 20, z: 60 }))).toBe(true);
    send(state, { type: 'deletePath', tiles: [tileKey({ x: 25, z: 60 })] });
    expect(layoutOf(state).connected.has(tileKey({ x: 20, z: 60 }))).toBe(false);
    expect(layoutOf(state).connected.has(tileKey({ x: 26, z: 60 }))).toBe(true);
  });

  it('slope evenly between heights that are one step apart, and no more', () => {
    const state = newPark();
    [0, 1, 2, 4].forEach((level, index) => {
      send(state, { type: 'layPath', kind: 'path', level, tiles: lineOf([10 + index, 5]) });
    });
    const height = (tiles: number) =>
      pathHeight(state.paths, (10.5 + tiles) * 3 - 96, 5.5 * 3 - 96);
    for (const share of [0, 0.25, 0.5, 0.75, 1, 1.5, 2])
      expect(height(share)).toBeCloseTo(share, 5);
    const layout = layoutOf(state);
    expect(layout.neighbours(tileKey({ x: 12, z: 5 }))).toEqual([tileKey({ x: 11, z: 5 })]);
  });

  it('keep the order of a queue line that folds back beside itself', () => {
    const state = newPark();
    const folded = lineOf([5, 5], [9, 5], [9, 6], [5, 6], [5, 7], [9, 7]);
    send(state, { type: 'layPath', kind: 'queue', level: 0, tiles: folded });
    expect(queueLine(state.paths, folded[0] as number)).toEqual(folded);
  });

  it('let a queue line be drawn in several strokes, from either end', () => {
    const state = newPark();
    send(state, { type: 'layPath', kind: 'queue', level: 0, tiles: lineOf([9, 5], [5, 5]) });
    send(state, { type: 'layPath', kind: 'queue', level: 0, tiles: lineOf([9, 6], [9, 8]) });
    expect(queueLine(state.paths, tileKey({ x: 5, z: 5 }))).toEqual(lineOf([5, 5], [9, 5], [9, 8]));
  });
});

describe('connecting a Ride', () => {
  it('warns about each doorway until it is joined to a path', () => {
    const state = newPark();
    send(state, {
      type: 'layPath',
      kind: 'path',
      level: 0,
      tiles: lineOf([GATE.x, 62], [GATE.x, 40], [20, 40]),
    });
    const id = build(state, GALLOPERS, at(20, 30));
    expect(layoutOf(state).attraction(id)?.warnings).toEqual([
      'Its entrance is not connected to a path from the gate.',
      'Its exit is not connected to a path from the gate.',
    ]);
    send(state, { type: 'layPath', kind: 'queue', level: 0, tiles: lineOf([21, 35], [21, 37]) });
    expect(layoutOf(state).attraction(id)?.warnings[0]).toMatch(/queue line does not reach/);
    send(state, { type: 'undo' });
    connect(state, id);
    expect(layoutOf(state).attraction(id)?.warnings).toEqual([]);
  });
});
