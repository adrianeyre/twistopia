import { expect, it } from 'vitest';
import { createObject, trackOf } from '../../simulation/building/objects.ts';
import type { PlacedCoaster } from '../../simulation/building/objects.ts';
import { shedOf } from '../../simulation/coaster/shed.ts';
import { BLUEPRINTS } from '../../simulation/content/catalogue.ts';
import { tileMiddle, tileOf } from '../../simulation/grid.ts';
import { interiorAt } from './interiors.ts';

const indoor = BLUEPRINTS.filter(({ style }) => style === 'indoor').map(({ id }) => id);

it.each(indoor)('%s is dark all the way through its building, and light at its station', (id) => {
  const spot = { x: 32, z: 32, level: 0, rotation: 0 } as const;
  const coaster = createObject(1, { kind: 'blueprint', definition: id }, spot) as PlacedCoaster;
  for (const key of shedOf(coaster)?.tiles ?? []) {
    const { x, z } = tileMiddle(tileOf(key));
    expect(interiorAt([coaster], { x, y: 2, z })?.brightness).toBeLessThan(0.5);
  }
  const start = trackOf(coaster).frames[20]?.position ?? { x: 0, y: 0, z: 0 };
  expect(interiorAt([coaster], start)).toBeUndefined();
});
