import { describe, expect, it } from 'vitest';
import { createObject } from '../building/objects.ts';
import type { PlacedCoaster } from '../building/objects.ts';
import { BLUEPRINTS } from '../content/catalogue.ts';
import { at } from '../testing/parks.ts';
import { risesOf, shedOf, wallsOf } from './shed.ts';

/** The building over an indoor Coaster, which is higher over the parts of the track that are. */

const indoor = BLUEPRINTS.filter(({ style }) => style === 'indoor').map(({ id, name }) => ({
  name,
  coaster: createObject(1, { kind: 'blueprint', definition: id }, at(32, 32)) as PlacedCoaster,
}));

describe.each(indoor)('the building of $name', ({ coaster }) => {
  const shed = shedOf(coaster);

  it('has a ceiling over every tile, and none above its highest one', () => {
    expect([...(shed?.tops.keys() ?? [])].sort()).toEqual([...(shed?.tiles ?? [])].sort());
    expect(Math.max(...(shed?.tops.values() ?? []))).toBe(shed?.top);
  });

  it('has walls that reach the ceiling beside them', () => {
    const tops = new Set(shed?.tops.values());
    for (const { top } of wallsOf(coaster)) expect(tops).toContain(top);
  });

  it('closes every step between a low ceiling and a high one', () => {
    const rises = risesOf(coaster);
    expect(rises.length).toBeGreaterThan(0);
    for (const { bottom, top } of rises) expect(top).toBeGreaterThan(bottom);
  });
});
