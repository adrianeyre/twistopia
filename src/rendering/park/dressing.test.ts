import { describe, expect, it } from 'vitest';
import { groundTiles } from '../../simulation/building/objects.ts';
import { tileAt, tileKey } from '../../simulation/grid.ts';
import { EVENTS } from '../../simulation/seasons.ts';
import { busyPark } from '../../simulation/testing/parks.ts';
import { dressingOf } from './dressing.ts';

describe('the decorations of a seasonal event', () => {
  const park = busyPark();

  it.each(EVENTS)('stand beside the paths at %s, clear of everything', (event) => {
    const { ornaments, garlands } = dressingOf(event, park);
    expect(ornaments.length).toBeGreaterThan(6);
    expect(garlands.length).toBeGreaterThan(20);
    const taken = new Set(park.objects.flatMap((object) => groundTiles(object).map(tileKey)));
    // The pair at the gate stands outside the park.
    const inside = ornaments.filter(({ key }) => !key.includes('gate'));
    expect(ornaments.length - inside.length).toBe(2);
    for (const { position } of inside) {
      const key = tileKey(tileAt(position.x, position.z));
      expect(park.paths[key]).toBeUndefined();
      expect(taken.has(key)).toBe(false);
    }
    expect(new Set(ornaments.map(({ key }) => key)).size).toBe(ornaments.length);
  });

  it('are the same every time, and differ between events', () => {
    const [halloween, christmas] = EVENTS.map((event) => dressingOf(event, park));
    expect(dressingOf('halloween', park)).toEqual(halloween);
    expect(halloween?.ornaments[0]?.model).not.toBe(christmas?.ornaments[0]?.model);
  });
});
