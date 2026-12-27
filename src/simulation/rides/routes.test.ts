import { describe, expect, it } from 'vitest';
import { costOf } from '../building/objects.ts';
import type { PlacedRide } from '../building/objects.ts';
import { applyCommand } from '../commands.ts';
import { rideDefinition } from '../content/catalogue.ts';
import { PARK_EDGE, localTile, tileAt, tileKey, tileWithin } from '../grid.ts';
import type { Tile } from '../grid.ts';
import { ParkLayout } from '../building/layout.ts';
import { deserialise, serialise } from '../save.ts';
import { findObject } from '../state.ts';
import type { ParkState } from '../state.ts';
import { at, build, lineOf, newCareer, newPark, send } from '../testing/parks.ts';
import { distance } from '../vector.ts';
import { motionFor } from './placed.ts';
import { pylonsOf } from './pylons.ts';
import { wayOf } from './way.ts';

const RAILWAY = { kind: 'ride', definition: 'park-railway' } as const;
const MONORAIL = { kind: 'ride', definition: 'monorail' } as const;
const CHAIRLIFT = { kind: 'ride', definition: 'chairlift' } as const;
const TREE = { kind: 'scenery', definition: 'oak-tree' } as const;

/** A longer way round than the usual one, for any of the three. */
const LONG: readonly Tile[] = [
  { x: 11, z: -5 },
  { x: 8, z: -12 },
  { x: -3, z: -12 },
  { x: -6, z: -5 },
];

const rideIn = (state: ParkState, id: number): PlacedRide => {
  const ride = findObject(state, id);
  if (ride?.kind !== 'ride') throw new Error('It has gone');
  return ride;
};
const wayIn = (state: ParkState, id: number) => {
  const way = wayOf(rideIn(state, id));
  if (!way) throw new Error('It has no track');
  return way;
};
/** A tile that the track goes over, well away from the station. */
const tileOnWay = (state: ParkState, id: number, share = 0.5): Tile => {
  const { frames } = wayIn(state, id);
  const { x, z } = (frames[Math.floor(frames.length * share)] as (typeof frames)[number]).position;
  return tileAt(x, z);
};

describe.each([RAILWAY, MONORAIL, CHAIRLIFT])('the route of a $definition', (item) => {
  it('is changed as one step that can be undone, redone and saved', () => {
    const state = newPark();
    const id = build(state, item, at(28, 30));
    const usual = motionFor(rideIn(state, id));
    send(state, { type: 'setRoute', id, course: LONG });
    const changed = motionFor(rideIn(state, id));
    expect(changed.duration).toBeGreaterThan(usual.duration + 3);
    expect(motionFor(rideIn(state, id))).toBe(changed);

    const loaded = deserialise(serialise(state));
    expect(rideIn(loaded, id).course).toEqual(LONG);
    expect(motionFor(rideIn(loaded, id)).duration).toBe(changed.duration);

    send(state, { type: 'undo' });
    expect(rideIn(state, id).course).toBeUndefined();
    expect(motionFor(rideIn(state, id)).duration).toBe(usual.duration);
    send(state, { type: 'redo' });
    expect(rideIn(state, id).course).toEqual(LONG);
  });

  it('costs money for the extra length, and gives it back', () => {
    const state = newCareer();
    state.money = 10_000_000;
    Object.assign(state.research, { done: [item.definition] });
    const id = build(state, item, at(28, 30));
    const [before, cost] = [state.money, costOf(rideIn(state, id))];
    expect(cost).toBe(rideDefinition(item.definition).cost);
    send(state, { type: 'setRoute', id, course: LONG });
    const paid = before - state.money;
    expect(paid).toBeGreaterThan(0);
    expect(costOf(rideIn(state, id)) - cost).toBe(paid);
    const { course } = rideDefinition(item.definition).motion as { course: readonly Tile[] };
    send(state, { type: 'setRoute', id, course });
    expect(state.money).toBe(before);

    state.money = 100;
    expect(applyCommand(state, { type: 'setRoute', id, course: LONG })).toMatch(/^You need £/);
    expect(rideIn(state, id).course).toEqual(course);
  });

  it.each([0, 1, 2, 3] as const)('turns and moves with the Ride (%i quarter turns)', (rotation) => {
    const state = newPark();
    const id = build(state, item, at(28, 30));
    send(state, { type: 'setRoute', id, course: LONG });
    const { length } = wayIn(state, id).route.circuit;
    send(state, { type: 'move', id, spot: at(30, 32, rotation) });
    const ride = rideIn(state, id);
    expect(ride.course).toEqual(LONG);
    expect(wayIn(state, id).route.circuit.length).toBe(length);
    // Each corner is still near the track, wherever it has been turned to.
    const { size } = rideDefinition(item.definition);
    for (const corner of LONG) {
      const { x, z } = localTile(ride, size, corner);
      const spot = { x: (x + 0.5) * 3 - PARK_EDGE, y: 0, z: (z + 0.5) * 3 - PARK_EDGE };
      const nearest = Math.min(
        ...wayIn(state, id).frames.map(({ position }) => distance({ ...position, y: 0 }, spot)),
      );
      expect(nearest).toBeLessThan(4.5);
      expect(tileWithin(ride, size, { x, z })).toEqual(corner);
    }
  });

  it('must stay inside the park', () => {
    const state = newPark();
    const id = build(state, item, at(28, 14));
    const far = LONG.map(({ x, z }) => ({ x, z: z - 4 }));
    expect(applyCommand(state, { type: 'setRoute', id, course: far })).toMatch(/leave the park/);
    expect(applyCommand(state, { type: 'place', item, spot: at(28, 3) })).toMatch(/leave the park/);
  });

  it('keeps clear of what is there, and nothing is built through it later', () => {
    const state = newPark();
    const other = build(state, { kind: 'ride', definition: 'helter-skelter' }, at(30, 15));
    const id = build(state, item, at(28, 30));
    expect(applyCommand(state, { type: 'setRoute', id, course: LONG })).toMatch(
      /Helter Skelter is in the way/,
    );
    send(state, { type: 'delete', id: other });
    send(state, { type: 'setRoute', id, course: LONG });
    const { x, z } = tileOnWay(state, id);
    const name = rideDefinition(item.definition).name;
    expect(
      applyCommand(state, {
        type: 'place',
        item: { kind: 'ride', definition: 'helter-skelter' },
        spot: at(x, z),
      }),
    ).toBe(`${name} is in the way.`);
  });

  it('is only for a Ride that has one', () => {
    const state = newPark();
    const id = build(state, { kind: 'ride', definition: 'gallopers' }, at(10, 10));
    expect(applyCommand(state, { type: 'setRoute', id, course: LONG })).toMatch(/no route/);
    expect(applyCommand(state, { type: 'setRoute', id: 99, course: LONG })).toBeTruthy();
  });
});

describe('a railway', () => {
  it('blocks paths, and needs no pylons', () => {
    const state = newPark();
    const id = build(state, RAILWAY, at(28, 30));
    const { x, z } = tileOnWay(state, id);
    const tiles = lineOf([x, z + 4], [x, z - 4]);
    expect(applyCommand(state, { type: 'layPath', kind: 'path', level: 0, tiles })).toMatch(
      /Park Railway is in the way/,
    );
    expect(pylonsOf(wayIn(state, id))).toEqual([]);
  });
});

describe('the land under a route', () => {
  it.each([RAILWAY, MONORAIL, CHAIRLIFT])('stays as it is once a $definition is there', (item) => {
    const state = newPark();
    const id = build(state, item, at(28, 30));
    const tiles = [tileKey(tileOnWay(state, id))];
    const high = { type: 'shapeLand', action: 'raise', tiles } as const;
    let refusal: string | undefined;
    for (let count = 0; count < 12 && !refusal; count++) refusal = applyCommand(state, high);
    expect(refusal).toMatch(/is in the way|too high|highest/);
    if (item === RAILWAY) {
      expect(applyCommand(state, { type: 'setWater', water: true, tiles })).toMatch(/in the way/);
    }
  });

  it.each(['raise', 'lower'] as const)('must be flat for a railway (%s)', (action) => {
    const known = newPark();
    const tile = tileOnWay(known, build(known, RAILWAY, at(28, 30)));
    const state = newPark();
    send(state, { type: 'shapeLand', action, tiles: [tileKey(tile)] });
    const place = { type: 'place', item: RAILWAY, spot: at(28, 30) } as const;
    expect(applyCommand(state, place)).toMatch(/flat|level|ground/i);
  });

  it('must be dry for a railway', () => {
    const known = newPark();
    const tile = tileOnWay(known, build(known, RAILWAY, at(28, 30)));
    const state = newPark();
    send(state, { type: 'setWater', water: true, tiles: [tileKey(tile)] });
    const place = { type: 'place', item: RAILWAY, spot: at(28, 30) } as const;
    expect(applyCommand(state, place)).toMatch(/water|lake|dry/i);
  });
});

describe.each([MONORAIL, CHAIRLIFT])('a $definition overhead', (item) => {
  it('lets paths and small things go underneath, but not trees', () => {
    const state = newPark();
    const id = build(state, item, at(28, 30));
    const { x, z } = tileOnWay(state, id);
    send(state, {
      type: 'layPath',
      kind: 'path',
      level: 0,
      tiles: lineOf([x, z + 3], [x, z - 3]),
    });
    expect(applyCommand(state, { type: 'place', item: TREE, spot: at(x + 1, z) })).toMatch(
      /is in the way/,
    );
  });

  it('stands on pylons that step off a path laid later', () => {
    const state = newPark();
    const id = build(state, item, at(28, 34));
    const way = wayIn(state, id);
    const pylons = () => {
      const { ground } = new ParkLayout(state);
      const { objects, paths } = state;
      return pylonsOf(way, { objects, paths, ground, own: rideIn(state, id) });
    };
    const before = pylons();
    expect(before.length).toBeGreaterThan(4);
    const moved = before.find(({ foot, wheel }) => {
      const tile = tileKey(tileAt(foot.x, foot.z));
      const path = { type: 'layPath', kind: 'path', level: 0, tiles: [tile] } as const;
      return wheel === undefined && applyCommand(state, path) === undefined;
    });
    if (!moved) throw new Error('No path can be laid under any pylon');
    const under = tileKey(tileAt(moved.foot.x, moved.foot.z));
    const after = pylons();
    expect(after.length).toBeGreaterThan(4);
    for (const { foot } of after) expect(tileKey(tileAt(foot.x, foot.z))).not.toBe(under);
  });
});
