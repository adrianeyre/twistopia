import { describe, expect, it } from 'vitest';
import { FACILITIES } from './content/catalogue.ts';
import { tileKey } from './grid.ts';
import { layoutOf } from './state.ts';
import type { ParkState } from './state.ts';
import { at, build, busyPark, lineOf, newPark, run, runUntil, send } from './testing/parks.ts';
import { createVisitor } from './visitors/visitors.ts';

const park = () => {
  const state = newPark(3);
  send(state, { type: 'layPath', kind: 'path', level: 0, tiles: lineOf([32, 57], [32, 40]) });
  return state;
};
/** Somebody on the path with a wrapper in their hand. */
const litterer = (state: ParkState) => {
  const visitor = createVisitor(state);
  const tile = tileKey({ x: 32, z: 50 });
  Object.assign(visitor, layoutOf(state).middleOf(tile), {
    ...{ activity: 'walking', route: [], tile, previous: tile, goHomeAt: Infinity },
    carrying: { product: 'burger-stall', until: state.step + 1 },
  });
  state.open = true;
  state.entryPrice = 10_000;
  return visitor;
};

describe('Facilities', () => {
  it('can all be placed facing a path, and used', () => {
    expect(new Set(FACILITIES.map(({ serves }) => serves))).toEqual(
      new Set(['toilet', 'rest', 'litter', 'map', 'first-aid']),
    );
    const state = busyPark();
    FACILITIES.forEach(({ id }, index) => {
      build(state, { kind: 'facility', definition: id }, at(26 + index, 47, 2));
    });
    const ids = state.objects.filter(({ kind }) => kind === 'facility').map(({ id }) => id);
    for (const id of ids) expect(layoutOf(state).facility(id)?.warnings).toEqual([]);
    send(state, { type: 'hire', role: 'mechanic' });
    const isUsed = () => ids.every((id) => (state.facilities[id]?.used ?? 0) > 0);
    expect(runUntil(state, isUsed, 900)).toBe(true);
    // Taking them away sends everybody who is using them back to the path.
    for (const id of ids) send(state, { type: 'delete', id });
    expect(
      state.visitors.some(({ activity }) => ['using', 'sitting', 'inside'].includes(activity)),
    ).toBe(false);
  });

  it('keep the paths clean where there is a bin', () => {
    const state = park();
    const visitor = litterer(state);
    expect(runUntil(state, () => Object.keys(state.litter).length > 0, 60)).toBe(true);
    expect(visitor.thoughts.map(({ kind }) => kind)).toContain('no-bin');

    const tidy = park();
    for (const z of [42, 45, 48, 51])
      build(tidy, { kind: 'facility', definition: 'bin' }, at(31, z, 1));
    litterer(tidy);
    run(tidy, 60);
    expect(tidy.litter).toEqual({});
    expect(Object.values(tidy.facilities).reduce((sum, { rubbish }) => sum + rubbish, 0)).toBe(1);
  });

  it('lose their use when a bin is full', () => {
    const state = park();
    const bins = [42, 45, 48, 51].map((z) =>
      build(state, { kind: 'facility', definition: 'bin' }, at(31, z, 1)),
    );
    for (const id of bins) Object.assign(state.facilities[id] ?? {}, { rubbish: 20 });
    litterer(state);
    expect(runUntil(state, () => Object.keys(state.litter).length > 0, 60)).toBe(true);
  });

  it('matter, because litter makes Visitors less happy', () => {
    const [clean, dirty] = [park(), park()];
    dirty.litter = Object.fromEntries(
      lineOf([32, 57], [32, 40]).map((key) => [key, { litter: 3, sick: 1 }]),
    );
    const [a, b] = [litterer(clean), litterer(dirty)];
    run(clean, 20);
    run(dirty, 20);
    expect(b.happiness).toBeLessThan(a.happiness - 10);
  });

  it('show Visitors the way to Rides that are far off', () => {
    const rides = (withMap: boolean) => {
      const state = newPark(9);
      const way = lineOf([32, 57], [32, 50], [2, 50], [2, 20], [32, 20]);
      send(state, { type: 'layPath', kind: 'path', level: 0, tiles: way });
      const id = build(state, { kind: 'ride', definition: 'gallopers' }, at(28, 14));
      const doors = layoutOf(state).attraction(id)?.doorways;
      if (!doors) throw new Error('No doors');
      for (const { tile } of [doors.exit, doors.entrance]) {
        const column = lineOf([tile.x, tile.z], [tile.x, 20]);
        send(state, { type: 'layPath', kind: 'path', level: 0, tiles: column });
      }
      if (withMap) build(state, { kind: 'facility', definition: 'park-map' }, at(31, 55, 1));
      send(state, { type: 'setOpen', id, open: true });
      const crowd = Array.from({ length: 40 }, () => litterer(state));
      for (const visitor of crowd) Object.assign(visitor, { carrying: null, likes: 2 });
      let going = new Set<number>();
      for (let second = 0; second < 40; second++) {
        run(state, 1);
        const keen = crowd.filter(({ goal }) => goal.kind === 'attraction').map((each) => each.id);
        going = new Set([...going, ...keen]);
      }
      return going.size;
    };
    expect(rides(false)).toBe(0);
    expect(rides(true)).toBeGreaterThan(5);
  });
});
