import { describe, expect, it } from 'vitest';
import { applyCommand } from '../simulation/commands.ts';
import type { TrackPiece } from '../simulation/content/schema.ts';
import { tileAt, tileKey, tileMiddle, tileOf } from '../simulation/grid.ts';
import { walk } from './avatar.ts';
import type { GroundPosition } from './avatar.ts';
import { Walkable } from './walkable.ts';
import { trackOf } from '../simulation/building/objects.ts';
import { inspectTrack } from '../simulation/coaster/validation.ts';
import { findObject, layoutOf } from '../simulation/state.ts';
import type { ParkState } from '../simulation/state.ts';
import { at, build, lineOf, newPark, passTest, send } from '../simulation/testing/parks.ts';
import type { CrossingKind } from '../simulation/building/crossing.ts';
import { Occupancy, tilesOverTrack } from '../simulation/building/occupancy.ts';

const KINDS = ['bridge', 'underpass'] as const;
const STRAIGHT: TrackPiece = { kind: 'track', length: 60, turn: 0, slope: 0, bank: 0 };

/** Level track that runs north along column 12, close to the ground. */
const withTrack = () => {
  const state = newPark();
  const id = build(state, { kind: 'new-coaster', style: 'wooden' }, at(12, 40));
  send(state, { type: 'addPiece', id, piece: STRAIGHT });
  return { state, id };
};
const cross = (state: ParkState, over: CrossingKind, from: number, to: number, z = 24) =>
  applyCommand(state, { type: 'layCrossing', over, tiles: lineOf([from, z], [to, z]) });
const row = (state: ParkState, z = 24) =>
  Object.entries(state.paths)
    .map(([key, { level }]) => ({ key: Number(key), level }))
    .filter(({ key }) => Math.floor(key / 64) === z)
    .map(({ level }) => level);

describe('bridges and underpasses', () => {
  it.each(KINDS)('take a path from one side of a track to the other with a %s', (over) => {
    const { state, id } = withTrack();
    expect(cross(state, over, 9, 15)).toBeUndefined();
    const levels = row(state);
    const up = over === 'bridge' ? 1 : -1;
    // Both ends are on the ground, and it is one level at most from each tile to the next.
    expect([levels[0], levels.at(-1)]).toEqual([0, 0]);
    expect(Math.max(...levels.map((level) => level * up))).toBeGreaterThanOrEqual(4);
    levels.slice(1).forEach((level, index) => {
      expect(Math.abs(level - (levels[index] as number))).toBeLessThanOrEqual(1);
    });
    const coaster = findObject(state, id);
    if (coaster?.kind !== 'coaster') throw new Error('The Coaster has gone');
    const problems = inspectTrack(coaster, new Occupancy(state, id)).map(({ rule }) => rule);
    expect(problems).toEqual(['open-circuit']);
    const { ground } = layoutOf(state);
    const { x, z } = tileMiddle({ x: 12, z: 24 });
    expect(Math.sign(ground.heightAt(x, z))).toBe(up);
    // One undo takes all of it away.
    send(state, { type: 'undo' });
    expect(row(state)).toEqual([]);
  });

  it('leaves out the legs of a bridge over the track, and nowhere else', () => {
    const { state } = withTrack();
    cross(state, 'bridge', 9, 15);
    const over = tilesOverTrack(state);
    expect(over.has(tileKey({ x: 12, z: 24 }))).toBe(true);
    expect(over.has(tileKey({ x: 9, z: 24 }))).toBe(false);
  });

  it('lets track be built under a bridge that is there already, but not a building', () => {
    const state = newPark();
    expect(cross(state, 'bridge', 7, 17)).toBeUndefined();
    const id = build(state, { kind: 'new-coaster', style: 'wooden' }, at(12, 40));
    send(state, { type: 'addPiece', id, piece: STRAIGHT });
    const coaster = findObject(state, id);
    if (coaster?.kind !== 'coaster') throw new Error('The Coaster has gone');
    const problems = inspectTrack(coaster, new Occupancy(state, id)).map(({ rule }) => rule);
    expect(problems).toEqual(['open-circuit']);
    expect(
      applyCommand(state, {
        type: 'place',
        item: { kind: 'stall', definition: 'burger-stall' },
        spot: at(11, 24),
      }),
    ).toBe('A path is in the way.');
  });

  it.each(KINDS)('joins a %s to the paths at its ends, and grows only where it can', (over) => {
    const { state } = withTrack();
    send(state, { type: 'layPath', kind: 'path', level: 0, tiles: lineOf([8, 24], [8, 30]) });
    expect(cross(state, over, 8, 14)).toBeUndefined();
    expect(state.paths[tileKey({ x: 7, z: 24 })]).toBeUndefined();
    expect(row(state)[0]).toBe(0);
  });

  it('says what is wrong when there is no room', () => {
    const { state } = withTrack();
    for (const x of [10, 14]) {
      send(state, { type: 'layPath', kind: 'path', level: 0, tiles: lineOf([x, 20], [x, 28]) });
    }
    expect(cross(state, 'bridge', 10, 14)).toMatch(/Start and end further/);
    expect(cross(state, 'bridge', 12, 12)).toMatch(/Drag from one side/);
  });

  it.each(KINDS)('is walked from end to end, with a Coaster at work in the middle: %s', (over) => {
    const state = newPark();
    const id = build(state, { kind: 'blueprint', definition: 'timber-fang' }, at(34, 16));
    const coaster = findObject(state, id);
    if (coaster?.kind !== 'coaster') throw new Error('The Coaster has gone');
    // A place where low track runs along the grid, some way from the station.
    const tile = trackOf(coaster)
      .frames.filter(({ position: { y }, forward }) => y < 3 && Math.abs(forward.z) > 0.99)
      .map(({ position }) => tileAt(position.x, position.z))
      .find(({ x, z }) => cross(state, over, x - 3, x + 3, z) === undefined);
    if (!tile) throw new Error('There is nowhere to cross');
    if (over === 'bridge') expect(tilesOverTrack(state).size).toBeGreaterThan(0);
    passTest(state, id);

    const layout = layoutOf(state);
    const walkable = new Walkable(layout, state.objects);
    const keys = Object.keys(state.paths)
      .map(Number)
      .filter((key) => tileOf(key).z === tile.z);
    const [first, last] = [Math.min(...keys), Math.max(...keys)].map((key) =>
      tileMiddle(tileOf(key)),
    );
    if (!first || !last) throw new Error('There is no crossing');
    let place: GroundPosition = first;
    let furthest = 0;
    for (let frame = 0; frame < 60 * 30 && place.x < last.x; frame++) {
      place = walk(place, { forward: 1, right: 0 }, -Math.PI / 2, 1 / 60, walkable);
      furthest = Math.max(furthest, Math.abs(place.y ?? 0));
    }
    expect(place.x).toBeGreaterThanOrEqual(last.x);
    expect(furthest).toBeCloseTo(4);
  });
});
