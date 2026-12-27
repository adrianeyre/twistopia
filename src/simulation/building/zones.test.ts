import { describe, expect, it } from 'vitest';
import { applyCommand } from '../commands.ts';
import { THEMES } from '../content/catalogue.ts';
import { tileKey } from '../grid.ts';
import { deserialise, serialise } from '../save.ts';
import { takeLayout } from '../snapshot.ts';
import { newPark, send } from '../testing/parks.ts';

const tiles = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => tileKey({ x: from + index, z: 20 }));

describe('zones', () => {
  it('can be marked, painted over, cleared, undone and redone, all for free', () => {
    const state = newPark(1, false);
    const { money } = state;
    send(state, { type: 'setZone', theme: 'pirate', tiles: tiles(10, 15) });
    send(state, { type: 'setZone', theme: 'jungle', tiles: tiles(14, 18) });
    send(state, { type: 'setZone', theme: null, tiles: tiles(10, 11) });
    const zones = () => tiles(10, 18).map((key) => state.zones[key] ?? null);
    const [p, j] = ['pirate', 'jungle'];
    expect(zones()).toEqual([null, null, p, p, j, j, j, j, j]);
    expect(state.money).toBe(money);
    send(state, { type: 'undo' });
    expect(zones()).toEqual([p, p, p, p, j, j, j, j, j]);
    send(state, { type: 'undo' });
    expect(zones()).toEqual([p, p, p, p, p, p, null, null, null]);
    send(state, { type: 'undo' });
    expect(state.zones).toEqual({});
    for (let edit = 0; edit < 3; edit++) send(state, { type: 'redo' });
    expect(zones()).toEqual([null, null, p, p, j, j, j, j, j]);
  });

  it('are saved, and sent to the page', () => {
    const state = newPark();
    send(state, { type: 'setZone', theme: 'jungle', tiles: tiles(4, 6) });
    expect(deserialise(serialise(state))).toEqual(state);
    expect(takeLayout(state).zones).toEqual(state.zones);
  });

  it('refuse what changes nothing, what is outside the park, and unknown themes', () => {
    const state = newPark();
    const zone = (theme: string | null, keys: number[]) =>
      applyCommand(state, { type: 'setZone', theme, tiles: keys });
    expect(zone(null, tiles(1, 3))).toMatch(/no zone here/);
    expect(zone('pirate', [-5, 1_000_000])).toBeDefined();
    expect(zone('nowhere', tiles(1, 3))).toMatch(/no such theme/);
    expect(zone('pirate', tiles(1, 3))).toBeUndefined();
    expect(zone('pirate', tiles(1, 3))).toMatch(/already/);
  });

  it('have themes that look different, though they can share some scenery', () => {
    const all = THEMES.flatMap(({ fence, lamp, scenery }) => [fence, lamp, ...scenery]);
    expect(THEMES.length).toBe(11);
    for (const { fence, lamp, scenery } of THEMES) {
      const pieces = [fence, lamp, ...scenery];
      expect(new Set(pieces).size).toBe(pieces.length);
      expect(scenery.length).toBeGreaterThanOrEqual(8);
      // At least two pieces that belong to no other theme.
      const own = pieces.filter((piece) => all.filter((each) => each === piece).length === 1);
      expect(own.length).toBeGreaterThanOrEqual(2);
    }
    for (const look of [
      THEMES.map(({ colour }) => colour),
      THEMES.map(({ paving }) => JSON.stringify(paving.path)),
      THEMES.map(({ paving }) => JSON.stringify(paving.queue)),
      THEMES.map(({ fence, lamp }) => `${fence} ${lamp}`),
    ])
      expect(new Set(look).size).toBe(THEMES.length);
  });
});
