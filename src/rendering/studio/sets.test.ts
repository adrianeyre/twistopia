import { describe, expect, it } from 'vitest';
import { trackOf } from '../../simulation/building/objects.ts';
import { BLUEPRINTS } from '../../simulation/content/catalogue.ts';
import { isInPark, tileAt } from '../../simulation/grid.ts';
import { setFor } from './sets.ts';

describe('the stage for a picture', () => {
  it.each(BLUEPRINTS.map(({ id }) => id))('has ground under the whole of %s', (definition) => {
    const { star } = setFor({ kind: 'place', item: { kind: 'blueprint', definition } });
    if (star?.kind !== 'coaster') throw new Error('That is not a Coaster.');
    const outside = trackOf(star).frames.filter(
      ({ position: { x, z } }) => !isInPark(tileAt(x, z)),
    );
    expect(outside).toEqual([]);
  });
});
