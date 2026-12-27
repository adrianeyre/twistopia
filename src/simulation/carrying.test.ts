import { describe, expect, it } from 'vitest';
import { applyCommand } from './commands.ts';
import { STALLS, stallDefinition } from './content/catalogue.ts';
import { deserialise, serialise } from './save.ts';
import { at, busyPark, build, newPark, run, runUntil, send } from './testing/parks.ts';
import type { ParkState } from './state.ts';

/** A park with one of each Stall that a test needs, and no Visitors. */
function parkWith(...definitions: string[]): { state: ParkState; ids: number[] } {
  const state = newPark();
  const ids = definitions.map((definition, index) =>
    build(state, { kind: 'stall', definition }, at(5 + index * 2, 5)),
  );
  return { state, ids };
}

describe('what the Avatar carries', () => {
  it('can be something from any Stall, one in each place', () => {
    const { state, ids } = parkWith(...STALLS.map(({ id }) => id));
    for (const [index, id] of ids.entries()) {
      send(state, { type: 'takeItem', id });
      const { product, id: stall } = STALLS[index] as (typeof STALLS)[number];
      const place = 'place' in product ? product.place : 'hand';
      expect(state.avatarItems[place]?.product).toBe(stall);
    }
    expect(Object.keys(state.avatarItems).sort()).toEqual(['arm', 'balloon', 'hand', 'head']);
    expect(deserialise(serialise(state)).avatarItems).toEqual(state.avatarItems);
  });

  it('is eaten bite by bite, and hats and balloons are not', () => {
    const { state, ids } = parkWith('chip-stall', 'hat-stall');
    for (const id of ids) send(state, { type: 'takeItem', id });
    const { product } = stallDefinition('chip-stall');
    const bites = 'bites' in product ? product.bites : 0;
    for (let left = bites; left > 0; left--) {
      expect(state.avatarItems.hand?.bites).toBe(left);
      send(state, { type: 'takeBite' });
    }
    expect(state.avatarItems).toEqual({ head: { product: 'hat-stall', bites: null } });
    expect(applyCommand(state, { type: 'takeBite' })).toMatch(/nothing to eat/);
    // Food does not go off, however long the Avatar takes.
    run(state, 200);
    expect(state.avatarItems.head).toBeDefined();
  });

  it('can be thrown away', () => {
    const { state, ids } = parkWith('balloon-stall');
    send(state, { type: 'takeItem', id: ids[0] as number });
    send(state, { type: 'discardItem', place: 'balloon' });
    expect(state.avatarItems).toEqual({});
    expect(applyCommand(state, { type: 'discardItem', place: 'balloon' })).toMatch(/not carrying/);
  });

  it('is put away on a Ride, and is all there afterwards', () => {
    const state = busyPark();
    send(state, { type: 'takeItem', id: 4 });
    const items = state.avatarItems;
    send(state, { type: 'joinQueue', id: 1, seat: 'front' });
    expect(runUntil(state, () => state.avatar.status === 'riding', 90)).toBe(true);
    expect(applyCommand(state, { type: 'takeBite' })).toMatch(/put away/);
    expect(applyCommand(state, { type: 'takeItem', id: 5 })).toMatch(/ride is over/);
    expect(runUntil(state, () => state.avatar.status === 'walking', 200)).toBe(true);
    expect(state.avatarItems).toEqual(items);
  });

  it('has no effect on money, stock, sales or what the Visitors do', () => {
    const [plain, greedy] = [busyPark(), busyPark()];
    for (let round = 0; round < 40; round++) {
      for (const id of [4, 5, 6]) {
        send(greedy, { type: 'takeItem', id });
        send(greedy, { type: 'takeBite' });
      }
      send(greedy, { type: 'discardItem', place: 'hand' });
      run(plain, 2);
      run(greedy, 2);
    }
    expect(plain.visitors.length).toBeGreaterThan(3);
    expect(greedy).toEqual(plain);
  });
});
