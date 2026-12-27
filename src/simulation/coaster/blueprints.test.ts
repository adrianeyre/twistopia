import { describe, expect, it } from 'vitest';
import { createObject, costOf, runningCostOf, trackOf } from '../building/objects.ts';
import type { PlacedCoaster } from '../building/objects.ts';
import { Occupancy } from '../building/occupancy.ts';
import { BLUEPRINTS, blueprint } from '../content/catalogue.ts';
import type { Blueprint } from '../content/schema.ts';
import { PARK_TILES, TILE, tileAt, tileMiddle } from '../grid.ts';
import type { Spot } from '../grid.ts';
import { findObject } from '../state.ts';
import { at, build, newPark, send } from '../testing/parks.ts';
import { CHOOSING, fitFor } from '../visitors/needs.ts';
import { isInversion } from './inversions.ts';
import { TUNNEL, scenesOf } from './scenes.ts';
import { COASTER_STYLES, styleOf } from './styles.ts';
import { testCoaster } from './validation.ts';

/** Every Blueprint must work exactly as it is supplied. A new one is checked by itself. */

/** Where to start each one, so that its track is in the middle of the park. */
function middleSpot(definition: string): Spot {
  const { frames } = trackOf(
    createObject(1, { kind: 'blueprint', definition }, at(0, 0)) as PlacedCoaster,
  );
  const start = tileMiddle({ x: 0, z: 0 });
  const shift = (axis: 'x' | 'z') => {
    const places = frames.map(({ position }) => position[axis] - start[axis]);
    return Math.round((Math.max(...places) + Math.min(...places)) / 2 / TILE);
  };
  // A little to the north, clear of the gate.
  return at(PARK_TILES / 2 - shift('x'), PARK_TILES / 2 - 1 - shift('z'));
}
const placed = (definition: string): PlacedCoaster =>
  createObject(1, { kind: 'blueprint', definition }, middleSpot(definition)) as PlacedCoaster;
const ofStyle = (style: Blueprint['style']) =>
  BLUEPRINTS.filter((each) => each.style === style).map((each) => [each.name, each] as const);
const every = BLUEPRINTS.map((each) => [each.name, each] as const);

describe.each(every)('%s', (_, supplied) => {
  const coaster = placed(supplied.id);

  it('passes its test run as supplied, with the figures that it states', () => {
    const report = testCoaster(coaster, new Occupancy({ ...newPark(), paths: {} }));
    expect(report.problems).toEqual([]);
    expect(report.passed).toBe(true);
    const scores = Object.fromEntries(
      Object.entries(report.ratings ?? {}).map(([name, { score }]) => [name, score]),
    );
    const { excitement, intensity, nausea } = supplied;
    expect(scores).toEqual({ excitement, intensity, nausea });
    expect(costOf(coaster)).toBe(supplied.cost);
    expect(costOf({ ...coaster, x: 3, z: 50, rotation: 1 })).toBe(supplied.cost);
    expect(runningCostOf(coaster)).toBe(supplied.runningCost);
    const { seats, train } = styleOf(supplied.style);
    expect(supplied.capacity).toBe(seats.length * train.cars);
  });

  it('fits in a park, with room for paths', () => {
    const xs = trackOf(coaster).frames.map(({ position }) => position.x);
    const zs = trackOf(coaster).frames.map(({ position }) => position.z);
    const sides = [xs, zs].map((places) => (Math.max(...places) - Math.min(...places)) / TILE);
    expect(Math.max(...sides)).toBeLessThan(PARK_TILES - 3);
    expect(Math.min(...sides)).toBeLessThan(PARK_TILES - 12);
  });

  it('has a clear way through and past its own scenery', () => {
    const { frames, distances } = trackOf(coaster);
    for (const { scene, position, forward, right, stretch } of scenesOf(coaster)) {
      if (scene.kind !== 'model') continue;
      const [half, reach] = [scene.width / 2, scene.length / 2];
      frames.forEach((frame, index) => {
        const [dx, dz] = [frame.position.x - position.x, frame.position.z - position.z];
        const a = Math.abs(dx * right.x + dz * right.z);
        const b = Math.abs(dx * forward.x + dz * forward.z);
        if (a > half || b > reach || frame.position.y > position.y + scene.height) return;
        const distance = distances[index] ?? 0;
        // Only its own piece of track goes inside, down the middle.
        expect(scene.across).toBe(0);
        expect(distance).toBeGreaterThan(stretch.from - reach);
        expect(distance).toBeLessThan(stretch.to + reach);
        expect(a).toBeLessThan(0.5);
        expect(frame.position.y - position.y + TUNNEL.above).toBeLessThan(scene.height);
      });
    }
  });
});

const item = ({ id }: Blueprint) => ({ kind: 'blueprint', definition: id }) as const;

describe('the look of a Coaster', () => {
  it('is different for every Blueprint: its train, its station and its colours', () => {
    for (const look of [
      (each: Blueprint) => each.theme.car,
      (each: Blueprint) => each.theme.station,
      (each: Blueprint) => JSON.stringify(each.theme.track),
      (each: Blueprint) => JSON.stringify(each.pieces),
    ]) {
      expect(new Set(BLUEPRINTS.map(look)).size).toBe(BLUEPRINTS.length);
    }
  });

  it('stays when its track is changed', () => {
    const state = newPark();
    const id = build(
      state,
      item(blueprint('caterpillar-capers')),
      middleSpot('caterpillar-capers'),
    );
    send(state, { type: 'removePiece', id });
    send(state, { type: 'removePiece', id });
    send(state, { type: 'rename', id, name: 'Wiggles' });
    expect((findObject(state, id) as PlacedCoaster).theme).toBe('caterpillar-capers');
  });

  it('is the usual one for its style when it is built from nothing', () => {
    for (const [style, { theme }] of Object.entries(COASTER_STYLES)) {
      const state = newPark();
      const named = style as Blueprint['style'];
      const id = build(state, { kind: 'new-coaster', style: named }, at(30, 30));
      expect((findObject(state, id) as PlacedCoaster).theme).toBe(theme);
      expect(blueprint(theme).style).toBe(style);
    }
  });
});

describe('each kind of Coaster', () => {
  it.each(ofStyle('steel'))('%s turns its riders upside down', (_, { pieces }) => {
    expect(pieces.some(({ kind }) => isInversion(kind))).toBe(true);
  });

  it.each(ofStyle('launched'))('%s begins with a launch, and has no lift hill', (_, { pieces }) => {
    expect(pieces[0]?.kind).toBe('station');
    expect(pieces[1]?.kind).toBe('launch');
    expect(pieces.some(({ kind }) => kind === 'lift')).toBe(false);
  });

  it('gives each launched Coaster a launch of its own', () => {
    const launches = ofStyle('launched').map(([, { pieces }]) =>
      pieces.flatMap(({ kind, speed, push }) => (kind === 'launch' ? [[speed, push]] : [])),
    );
    // Some have one hard push, some have two stages, and some build up in three or more.
    const stages = new Set(launches.map((each) => each.length));
    expect([1, 2, 3].filter((count) => !stages.has(count))).toEqual([]);
    // No two begin the same way, so each feels different from the moment that it sets off.
    expect(new Set(launches.map((each) => JSON.stringify(each[0]))).size).toBe(launches.length);
  });

  it.each(ofStyle('mine'))('%s goes through a tunnel or a themed scene', (_, { id }) => {
    expect(scenesOf(placed(id)).length).toBeGreaterThan(0);
  });

  it.each(ofStyle('junior'))('%s suits Visitors who like gentle Rides', (_, { intensity }) => {
    // The fussiest Visitor who still likes Rides on the gentle side.
    const gentle = { likes: 2, tolerance: CHOOSING.tolerance.least };
    expect(fitFor(gentle, intensity)).toBeGreaterThan(0.6);
    expect(fitFor(gentle, blueprint('timber-fang').intensity)).toBeLessThan(0.1);
    expect(intensity).toBeLessThan(3);
  });
});

it('keeps everything else off the ground that its scenery stands on', () => {
  const state = newPark();
  const id = build(state, item(blueprint('puffin-flyer')), middleSpot('puffin-flyer'));
  const [lighthouse] = scenesOf(findObject(state, id) as PlacedCoaster);
  const { x, z } = lighthouse?.position ?? { x: 0, z: 0 };
  const tree = { kind: 'scenery', definition: 'oak-tree' } as const;
  const tile = tileAt(x, z);
  expect(() => build(state, tree, at(tile.x, tile.z))).toThrow('Puffin Flyer is in the way');
});
