import { describe, expect, it } from 'vitest';
import { applyCommand } from '../commands.ts';
import { GATE, TILE_KEYS, WORLD, isInPark, tileKey, tileOf } from '../grid.ts';
import { deserialise, serialise } from '../save.ts';
import { at, newPark, send } from '../testing/parks.ts';
import { trustPark } from '../untrusted.ts';
import { NOT_YOURS } from './land.ts';
import { ALL_PLOTS, HOME_PLOTS, owns, parkBounds, plotCorner, plotPrice } from './plots.ts';

const [NORTH, WEST, CORNER] = [5, 8, 0] as const;
const GALLOPERS = { kind: 'ride', definition: 'gallopers' } as const;
const onPlot = (plot: number, dx = 8, dz = 8) => {
  const { x, z } = plotCorner(plot);
  return at(x + dx, z + dz);
};

describe('the tiles of the world', () => {
  it('each have a number of their own, and those of a new park have the lowest', () => {
    const keys = new Set<number>();
    for (let z = WORLD.z; z < WORLD.z + WORLD.tiles; z++) {
      for (let x = WORLD.x; x < WORLD.x + WORLD.tiles; x++) {
        const key = tileKey({ x, z });
        expect(tileOf(key)).toEqual({ x, z });
        keys.add(key);
      }
    }
    expect(keys.size).toBe(WORLD.tiles ** 2);
    expect(Math.max(...keys)).toBeLessThan(TILE_KEYS);
    expect(tileKey({ x: 5, z: 7 })).toBe(7 * 64 + 5);
    expect(isInPark(tileOf(tileKey({ x: WORLD.x - 1, z: 0 })))).toBe(false);
  });
});

describe('buying land', () => {
  it('starts with the land round the gate', () => {
    const { plots } = newPark();
    expect(plots).toEqual([9, 10, 13, 14]);
    expect(owns(plots, GATE)).toBe(true);
    expect(parkBounds(plots)).toEqual({ minX: -96, maxX: 96, minZ: -96, maxZ: 96 });
  });

  it('lets the Player build on it, and charges more for each plot', () => {
    const state = newPark(42, false);
    const spot = onPlot(NORTH);
    expect(applyCommand(state, { type: 'place', item: GALLOPERS, spot })).toBe(NOT_YOURS);
    const { money } = state;
    const first = plotPrice(state.plots);
    send(state, { type: 'buyPlot', plot: NORTH });
    expect(state.money).toBe(money - first);
    expect(plotPrice(state.plots)).toBeGreaterThan(first);
    send(state, { type: 'place', item: GALLOPERS, spot });
    // What is built can be undone, but the land stays.
    send(state, { type: 'undo' });
    expect(state.plots).toContain(NORTH);
  });

  it('lets things stand across the old edge once both sides are owned', () => {
    const state = newPark();
    const across = at(plotCorner(HOME_PLOTS[0] as number).x + 8, -2);
    expect(applyCommand(state, { type: 'place', item: GALLOPERS, spot: across })).toBe(NOT_YOURS);
    send(state, { type: 'buyPlot', plot: NORTH });
    send(state, { type: 'place', item: GALLOPERS, spot: across });
    const paths = [-3, -2, -1, 0, 1].map((z) => tileKey({ x: 20, z }));
    send(state, { type: 'layPath', kind: 'path', level: 0, tiles: paths });
    send(state, { type: 'shapeLand', action: 'raise', tiles: [tileKey({ x: 26, z: 0 })] });
    send(state, { type: 'setZone', theme: 'pirate', tiles: [tileKey({ x: 26, z: -5 })] });
  });

  it('refuses land that is owned, too far away, unknown or too dear', () => {
    const state = newPark(42, false);
    const buy = (plot: number) => applyCommand(state, { type: 'buyPlot', plot });
    expect(buy(HOME_PLOTS[0] as number)).toContain('yours already');
    expect(buy(CORNER)).toContain('next to your own');
    expect(buy(99)).toContain('no such land');
    expect(buy(1.5)).toContain('no such land');
    state.money = plotPrice(state.plots) - 1;
    expect(buy(WEST)).toBeDefined();
    expect(state.plots).toEqual(HOME_PLOTS);
  });

  it('can reach every plot, and is saved', () => {
    const state = newPark();
    for (const plot of [5, 6, 1, 2, 4, 0, 7, 3, 8, 12, 11, 15]) {
      send(state, { type: 'buyPlot', plot });
    }
    expect(state.plots).toEqual(ALL_PLOTS);
    send(state, { type: 'place', item: GALLOPERS, spot: onPlot(CORNER) });
    const loaded = deserialise(serialise(state));
    expect(loaded).toEqual(state);
    expect(trustPark(loaded)?.plots).toEqual(ALL_PLOTS);
    expect(trustPark({ ...loaded, plots: [9, 10, 13] })).toBeUndefined();
    expect(trustPark({ ...loaded, plots: [9, 10, 13, 14, 14] })).toBeUndefined();
  });
});
