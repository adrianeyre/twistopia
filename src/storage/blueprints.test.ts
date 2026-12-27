import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import { applyCommand } from '../simulation/commands.ts';
import { designFigures, designOf } from '../simulation/coaster/design.ts';
import type { CoasterDesign, PlacedCoaster } from '../simulation/building/objects.ts';
import { blueprint } from '../simulation/content/catalogue.ts';
import { findObject } from '../simulation/state.ts';
import type { ParkState } from '../simulation/state.ts';
import { at, build, newCareer, newPark, passTest, send } from '../simulation/testing/parks.ts';
import {
  MOST_BLUEPRINTS,
  deleteBlueprint,
  listBlueprints,
  renameBlueprint,
  saveBlueprint,
} from './blueprints.ts';
import { StorageProblem, listParks, loadPark } from './parks.ts';

const SPOT = at(34, 16);
const coasterIn = (state: ParkState, id: number): PlacedCoaster => {
  const object = findObject(state, id);
  if (object?.kind !== 'coaster') throw new Error('That is not a Coaster');
  return object;
};
const saved = (design: CoasterDesign, id = 'a') => ({ id, savedAt: 1, design });
const first = async () => {
  const [found] = await listBlueprints();
  if (!found) throw new Error('Nothing was saved');
  return found;
};
/** A park with Timber Fang in it. */
function withCoaster() {
  const state = newPark();
  return { state, id: build(state, { kind: 'blueprint', definition: 'timber-fang' }, SPOT) };
}

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

describe('saved Blueprints', () => {
  it('build the same Coaster in another park, ready for its test run', async () => {
    const { state, id } = withCoaster();
    await saveBlueprint(saved(designOf(coasterIn(state, id))));
    const other = newPark(7);
    const { design } = await first();
    const copy = build(other, { kind: 'saved-blueprint', design }, SPOT);
    expect(coasterIn(other, copy).pieces).toEqual(coasterIn(state, id).pieces);
    passTest(other, copy);
  });

  it('never change when a placed Coaster is edited, nor change one', async () => {
    const { state, id } = withCoaster();
    await saveBlueprint(saved(designOf(coasterIn(state, id))));
    const before = await first();
    const other = newPark(7);
    const copy = build(other, { kind: 'saved-blueprint', design: before.design }, SPOT);
    send(other, { type: 'removePiece', id: copy });
    send(state, { type: 'removePiece', id });
    expect(await first()).toEqual(before);
    const placed = coasterIn(other, copy);
    await deleteBlueprint(before.id);
    expect(await listBlueprints()).toEqual([]);
    expect(coasterIn(other, copy)).toEqual(placed);
  });

  it('can be renamed, and are listed by name', async () => {
    const design = designOf(coasterIn(...toPair(withCoaster())));
    await saveBlueprint(saved({ ...design, name: 'Zigzag' }, 'z'));
    await saveBlueprint(saved({ ...design, name: 'Mole Hill' }, 'm'));
    await renameBlueprint(await first(), '  Wobble  ');
    expect((await listBlueprints()).map((each) => each.design.name)).toEqual(['Wobble', 'Zigzag']);
    await expect(renameBlueprint(await first(), '   ')).rejects.toThrow('Enter a name');
  });

  it('stop at a sensible number, and leave out any that cannot be read', async () => {
    const design = designOf(coasterIn(...toPair(withCoaster())));
    for (let index = 0; index < MOST_BLUEPRINTS; index++) {
      await saveBlueprint(saved(design, `${index}`));
    }
    await expect(saveBlueprint(saved(design, 'more'))).rejects.toThrow(StorageProblem);
    await deleteBlueprint('0');
    await saveBlueprint(saved({ ...design, style: 'paper' as 'wooden' }, 'odd'));
    expect(await listBlueprints()).toHaveLength(MOST_BLUEPRINTS - 1);
  });

  it('show the price and size that the Coaster really has', () => {
    const { cost, runningCost } = blueprint('timber-fang');
    const figures = designFigures(designOf(coasterIn(...toPair(withCoaster()))));
    expect(figures).toMatchObject({ cost, runningCost });
    expect(figures.wide).toBeGreaterThan(5);
    expect(figures.deep).toBeGreaterThan(5);
  });

  it('cannot be placed in a Career that has not unlocked their track, and say why', () => {
    const design = designOf(coasterIn(...toPair(withCoaster())));
    const state = newCareer();
    const place = () =>
      applyCommand(state, { type: 'place', item: { kind: 'saved-blueprint', design }, spot: SPOT });
    expect(place()).toMatch(/^It needs Wooden Coaster\. Research .* first/);
    state.money = 10_000_000;
    state.research.done = ['wooden', 'pirate-galleon'];
    expect(place()).toBeUndefined();
    const loop = { kind: 'loop' as const, length: 80, turn: 45, slope: 0, bank: 0 };
    const [station, ...rest] = design.pieces;
    if (!station) throw new Error('It has no station');
    const looping = { ...design, pieces: [station, loop, ...rest] };
    expect(
      applyCommand(state, {
        type: 'place',
        item: { kind: 'saved-blueprint', design: looping },
        spot: SPOT,
      }),
    ).toMatch(/^It needs Loop\. /);
  });

  it('are refused if they have been damaged', () => {
    const { state, id } = withCoaster();
    const design = designOf(coasterIn(state, id));
    const broken: CoasterDesign[] = [
      { ...design, pieces: design.pieces.slice(0, -1) },
      { ...design, pieces: design.pieces.map((piece) => ({ ...piece, length: NaN })) },
      { ...design, price: -5 },
      { ...design, style: 'paper' as 'wooden' },
    ];
    for (const each of broken) {
      const item = { kind: 'saved-blueprint' as const, design: each };
      expect(applyCommand(state, { type: 'place', item, spot: at(10, 40) })).toMatch(/damaged/);
    }
  });
});

describe('the database of the first version of the game', () => {
  it('gains a place for Blueprints, and keeps its parks', async () => {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open('twistopia', 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('parks', { keyPath: 'id' }).put({ id: 'old', state: 'x' });
        request.result
          .createObjectStore('summaries', { keyPath: 'id' })
          .put({ id: 'old', name: 'Old park' });
      };
      request.onsuccess = () => {
        request.result.close();
        resolve();
      };
      request.onerror = () => reject(new Error('The database did not open'));
    });
    expect((await listParks()).map(({ name }) => name)).toEqual(['Old park']);
    expect(await loadPark('old')).toMatchObject({ state: 'x' });
    expect(await listBlueprints()).toEqual([]);
  });
});

const toPair = ({ state, id }: { state: ParkState; id: number }) => [state, id] as const;
