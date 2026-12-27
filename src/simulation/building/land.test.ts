import { describe, expect, it } from 'vitest';
import { applyCommand } from '../commands.ts';
import type { TrackPiece } from '../content/schema.ts';
import { tileKey, tileMiddle } from '../grid.ts';
import { deserialise, serialise } from '../save.ts';
import { findObject, layoutOf } from '../state.ts';
import type { ParkState } from '../state.ts';
import { at, build, busyPark, lineOf, newPark, run, send } from '../testing/parks.ts';
import { sendBackToPath } from '../visitors/crowd.ts';
import { landLevel } from './land.ts';

const block = (x: number, z: number, size: number) =>
  Array.from({ length: size * size }, (_, index) =>
    tileKey({ x: x + (index % size), z: z + Math.floor(index / size) }),
  );
const raise = (state: ParkState, tiles: readonly number[], times = 1) => {
  for (let time = 0; time < times; time++)
    send(state, { type: 'shapeLand', action: 'raise', tiles });
};
const TREE = { kind: 'scenery', definition: 'oak-tree' } as const;
const GALLOPERS = { kind: 'ride', definition: 'gallopers' } as const;
/** A flat-topped hill, high enough for a tunnel. */
const withHill = () => {
  const state = newPark();
  raise(state, block(8, 8, 9), 5);
  return state;
};

describe('shaping land', () => {
  it('raises, lowers and flattens it, and pulls the ground round it along', () => {
    const state = newPark();
    raise(state, block(10, 10, 3), 2);
    const levels = [6, 7, 8, 9, 10, 11].map((x) => landLevel(state.land, { x, z: 11 }));
    expect(levels).toEqual([0, 0, 0, 1, 2, 2]);
    send(state, { type: 'shapeLand', action: 'lower', tiles: [tileKey({ x: 11, z: 11 })] });
    expect(landLevel(state.land, { x: 11, z: 11 })).toBe(1);
    send(state, {
      type: 'shapeLand',
      action: 'flatten',
      tiles: [tileKey({ x: 3, z: 3 }), ...block(8, 8, 7)],
    });
    expect(state.land).toEqual({});
  });

  it('stops at the limits, and keeps level with the fence', () => {
    const state = newPark();
    const refusals: (string | undefined)[] = [];
    for (let time = 0; time < 9; time++) {
      refusals.push(
        applyCommand(state, { type: 'shapeLand', action: 'raise', tiles: block(30, 20, 1) }),
      );
    }
    expect(refusals.at(-1)).toBe('The land cannot be any higher.');
    expect(refusals.slice(0, 8)).toEqual(Array(8).fill(undefined));
    raise(state, block(0, 0, 1));
    expect(
      applyCommand(state, { type: 'shapeLand', action: 'raise', tiles: block(0, 0, 1) }),
    ).toMatch(/further from the fence/);
  });

  it('costs money, can be undone and is saved', () => {
    const state = newPark();
    const before = state.money;
    raise(state, block(10, 10, 2));
    expect(state.money).toBe(before - 4 * 500);
    expect(state.report[0]?.totals.land).toBe(-2_000);
    send(state, { type: 'setWater', water: true, tiles: block(30, 30, 3) });
    expect(state.money).toBe(before - 2_000 - 9 * 1_500);
    expect(deserialise(serialise(state)).land).toEqual(state.land);
    send(state, { type: 'undo' });
    send(state, { type: 'undo' });
    expect(state.land).toEqual({});
    expect(state.money).toBe(before);
    send(state, { type: 'redo' });
    expect(landLevel(state.land, { x: 10, z: 10 })).toBe(1);
  });

  it('is refused under buildings and paths, but not under a tunnel', () => {
    const state = newPark();
    build(state, GALLOPERS, at(10, 10));
    expect(
      applyCommand(state, { type: 'shapeLand', action: 'raise', tiles: block(11, 11, 1) }),
    ).toBe('Gallopers is in the way.');
    expect(
      applyCommand(state, { type: 'shapeLand', action: 'lower', tiles: lineOf([32, 60]) }),
    ).toBe('A path is in the way.');
    // The ground round a building can still change, by one step.
    raise(state, block(9, 10, 1));
  });
});

describe('lakes', () => {
  it('need flat ground round them, and can be filled in again', () => {
    const state = newPark();
    raise(state, block(10, 10, 1));
    expect(applyCommand(state, { type: 'setWater', water: true, tiles: block(9, 9, 1) })).toMatch(
      /Flatten the land first/,
    );
    send(state, { type: 'setWater', water: true, tiles: block(20, 20, 3) });
    expect(
      applyCommand(state, { type: 'shapeLand', action: 'raise', tiles: block(19, 20, 1) }),
    ).toMatch(/lake is in the way/);
    send(state, { type: 'setWater', water: false, tiles: block(20, 20, 3) });
    raise(state, block(19, 20, 1));
  });

  it('cannot be built on, except by a bridge', () => {
    const state = newPark();
    send(state, { type: 'setWater', water: true, tiles: block(20, 20, 3) });
    const lake = 'There is a lake here.';
    for (const item of [
      TREE,
      { kind: 'stall', definition: 'burger-stall' },
      { kind: 'facility', definition: 'bench' },
      { kind: 'scenery', definition: 'picket-fence' },
    ] as const) {
      expect(applyCommand(state, { type: 'place', item, spot: at(21, 21) })).toBe(lake);
    }
    expect(applyCommand(state, { type: 'place', item: GALLOPERS, spot: at(18, 18) })).toBe(lake);
    const across = lineOf([18, 21], [24, 21]);
    const path = { type: 'layPath', kind: 'path', tiles: across } as const;
    expect(applyCommand(state, { ...path, level: 0 })).toMatch(/Raise the path to cross it/);
    send(state, { ...path, level: 1 });
    expect(state.paths[tileKey({ x: 21, z: 21 })]?.level).toBe(1);
  });

  it('are walked round by Visitors, never through', () => {
    const state = busyPark();
    send(state, { type: 'setWater', water: true, tiles: block(30, 47, 2) });
    send(state, { type: 'setWater', water: true, tiles: block(27, 49, 4) });
    run(state, 20);
    const visitor = state.visitors.find(({ activity }) => activity === 'walking');
    if (!visitor) throw new Error('Nobody came');
    // South of the lake, and nearer to the main path on the other side than to any other.
    visitor.goHomeAt = Infinity;
    Object.assign(visitor, tileMiddle({ x: 28, z: 53 }));
    sendBackToPath(state, visitor.id);
    for (let step = 0; step < 1_800 && visitor.activity === 'returning'; step++) {
      run(state, 1 / 60);
      const key = tileKey({
        x: Math.floor((visitor.x + 96) / 3),
        z: Math.floor((visitor.z + 96) / 3),
      });
      expect(state.land[key]?.water ?? false).toBe(false);
    }
    expect(visitor.activity).not.toBe('returning');
  });
});

describe('building on slopes', () => {
  it('needs flat ground for Rides and Stalls, and says so', () => {
    const state = newPark();
    raise(state, block(10, 10, 3));
    const uneven = 'The ground is not flat here. Flatten the land first.';
    expect(applyCommand(state, { type: 'place', item: GALLOPERS, spot: at(11, 11, 0, 1) })).toBe(
      uneven,
    );
    const station = { kind: 'new-coaster', style: 'wooden' } as const;
    expect(applyCommand(state, { type: 'place', item: station, spot: at(10, 14) })).toBe(uneven);
    // Things stand on the ground, never inside it.
    expect(applyCommand(state, { type: 'place', item: TREE, spot: at(11, 11) })).toMatch(
      /Choose a height/,
    );
    build(state, TREE, at(11, 11, 0, 1));
  });

  it('lets a path follow the ground, and Visitors walk up and down it', () => {
    const state = newPark();
    raise(state, block(30, 45, 5), 3);
    send(state, { type: 'layPath', kind: 'path', level: 0, tiles: lineOf([32, 58], [32, 36]) });
    expect(state.paths[tileKey({ x: 32, z: 47 })]?.level).toBe(3);
    send(state, { type: 'setParkOpen', open: true });
    let highest = 0;
    for (let step = 0; step < 60 * 60; step++) {
      run(state, 1 / 60);
      for (const { x, y, z, activity } of state.visitors) {
        if (activity !== 'walking') continue;
        expect(y).toBeCloseTo(layoutOf(state).ground.heightAt(x, z), 5);
        highest = Math.max(highest, y);
      }
    }
    expect(highest).toBe(3);
  });
});

describe('tunnels', () => {
  it('take a path through a hill, with the ground still whole on top', () => {
    const state = withHill();
    const tiles = lineOf([1, 12], [24, 12]);
    send(state, { type: 'layPath', kind: 'path', level: 0, keepLevel: true, tiles });
    const { ground } = layoutOf(state);
    const middle = tileKey({ x: 12, z: 12 });
    expect(state.paths[middle]?.level).toBe(0);
    expect(ground.digs.get(middle)?.ceiling).toBeGreaterThan(2.6);
    // Near the edge of the hill there is too little ground above, so it is open to the sky.
    expect(ground.isCutting(tileKey({ x: 5, z: 12 }))).toBe(true);
    const { x, z } = tileMiddle({ x: 12, z: 12 });
    expect(ground.heightAt(x, z)).toBe(0);
    expect(ground.heightAt(x, z, 0.2)).toBe(0);
    expect(ground.heightAt(x, z, 4.8)).toBe(5);
    // Something can stand on the hill over the tunnel, but not over the cutting.
    build(state, TREE, at(12, 12, 0, 5));
    expect(applyCommand(state, { type: 'place', item: TREE, spot: at(5, 12, 0, 2) })).toBe(
      'A path is in the way.',
    );
    expect(
      applyCommand(state, {
        type: 'shapeLand',
        action: 'flatten',
        tiles: [0, tileKey({ x: 11, z: 12 })],
      }),
    ).toMatch(/in the way/);
  });

  it('take Coaster track through a hill, and never under a building', () => {
    const state = withHill();
    const id = build(state, { kind: 'new-coaster', style: 'wooden' }, at(12, 26));
    const straight: TrackPiece = { kind: 'track', length: 60, turn: 0, slope: 0, bank: 0 };
    send(state, { type: 'addPiece', id, piece: straight });
    const { digs } = layoutOf(state).ground;
    expect(digs.get(tileKey({ x: 12, z: 11 }))?.ceiling).toBeGreaterThan(3);
    expect(findObject(state, id)?.kind).toBe('coaster');
    build(state, TREE, at(12, 11, 0, 5));
    // A path at the same height would meet the train.
    expect(
      applyCommand(state, {
        type: 'layPath',
        kind: 'path',
        level: 0,
        keepLevel: true,
        tiles: lineOf([1, 12], [24, 12]),
      }),
    ).toMatch(/Wooden Coaster \d+ is in the way/);
  });
});
