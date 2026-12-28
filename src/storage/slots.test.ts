import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deserialise, serialise } from '../simulation/save.ts';
import { busyPark, run } from '../simulation/testing/parks.ts';
import { pack, unpack } from './packing.ts';
import * as database from './parks.ts';
import type { ParkSummary } from './parks.ts';
import { MOST_PARKS, deletePark, listParks, loadPark, renamePark, savePark } from './slots.ts';

const summary = (id: string, savedAt = 1): ParkSummary => ({
  id,
  name: `Park ${id}`,
  date: '1 March, year 1',
  savedAt,
  version: 1,
});
const save = serialise(busyPark());

/** As much of local storage as the game uses. The entries are its own keys, as in a browser. */
class FakeStorage {
  getItem(key: string): string | null {
    return Object.entries(this).find(([name]) => name === key)?.[1] ?? null;
  }
  setItem(key: string, value: string): void {
    Object.assign(this, { [key]: value });
  }
  removeItem(key: string): void {
    Reflect.deleteProperty(this, key);
  }
}
const fill = () =>
  vi.spyOn(FakeStorage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Too big', 'QuotaExceededError');
  });

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  vi.stubGlobal('localStorage', new FakeStorage());
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('packing', () => {
  it('makes a park much smaller, and loses nothing', async () => {
    const packed = await pack(save);
    expect(packed.packed.length).toBeLessThan(save.state.length / 2);
    expect(await unpack(packed)).toEqual(save);
  });

  it('keeps names in any alphabet', async () => {
    const park = { version: 1, checksum: 2, state: '{"name":"Парк 🎡 公園"}' };
    expect(await unpack(await pack(park))).toEqual(park);
  });
});

describe('the slots for parks', () => {
  it('give back each park exactly as it was, from local storage alone', async () => {
    const state = busyPark();
    run(state, 90);
    await savePark({ id: 'a', ...serialise(state) }, summary('a'));
    expect(localStorage.getItem('twistopia-park-a')).toContain('Park a');
    expect(await database.listParks()).toEqual([]);
    const saved = await loadPark('a');
    expect(saved && deserialise(saved)).toEqual(state);
  });

  it('are listed newest first, and emptied one at a time', async () => {
    await savePark({ id: 'old', ...save }, summary('old', 1));
    await savePark({ id: 'new', ...save }, summary('new', 2));
    expect((await listParks()).map(({ id }) => id)).toEqual(['new', 'old']);
    await deletePark('new');
    expect((await listParks()).map(({ id }) => id)).toEqual(['old']);
    expect(await loadPark('new')).toBeUndefined();
  });

  it(`hold ${MOST_PARKS} parks and no more, but those can still be saved again`, async () => {
    for (let index = 0; index < MOST_PARKS; index++) {
      await savePark({ id: `${index}`, ...save }, summary(`${index}`, index));
    }
    await expect(savePark({ id: 'more', ...save }, summary('more'))).rejects.toThrow(
      /already have 10 parks/,
    );
    await savePark({ id: '3', ...save }, summary('3', 99));
    expect((await listParks())[0]?.id).toBe('3');
    await deletePark('5');
    await savePark({ id: 'more', ...save }, summary('more'));
    expect(await listParks()).toHaveLength(MOST_PARKS);
  });

  it('take over a park from the database, and leave its earlier months there', async () => {
    await database.savePark({ id: 'a', ...save }, summary('a', 1));
    const month = database.checkpointId('a', 0);
    await database.savePark({ id: month, ...save }, { ...summary(month), of: 'a' });
    expect((await listParks()).map(({ id }) => id)).toEqual(['a']);
    expect(await loadPark('a')).toEqual({ id: 'a', ...save });
    await savePark({ id: 'a', ...save }, summary('a', 2));
    expect(await database.listParks()).toEqual([]);
    expect(await listParks()).toEqual([summary('a', 2)]);
    expect(await database.listCheckpoints('a')).toHaveLength(1);
    await deletePark('a');
    expect(await database.listCheckpoints('a')).toEqual([]);
  });

  it('never take a park away from a Player who already had more', async () => {
    for (let index = 0; index < MOST_PARKS + 2; index++) {
      await database.savePark({ id: `${index}`, ...save }, summary(`${index}`, index));
    }
    await savePark({ id: '0', ...save }, summary('0', 50));
    expect(await listParks()).toHaveLength(MOST_PARKS + 2);
  });

  it('put a park that does not fit in the database, and bring it back later', async () => {
    await savePark({ id: 'a', ...save }, summary('a', 1));
    const full = fill();
    await savePark({ id: 'a', ...save }, summary('a', 2));
    expect(localStorage.getItem('twistopia-park-a')).toBeNull();
    expect(await listParks()).toEqual([summary('a', 2)]);
    expect(await loadPark('a')).toEqual({ id: 'a', ...save });
    full.mockRestore();
    await savePark({ id: 'a', ...save }, summary('a', 3));
    expect(await database.listParks()).toEqual([]);
    expect(await listParks()).toEqual([summary('a', 3)]);
  });

  it('use whichever copy is newer', async () => {
    await savePark({ id: 'a', ...save }, summary('a', 5));
    const later = serialise(busyPark(9));
    await database.savePark({ id: 'a', ...later }, summary('a', 6));
    expect(await listParks()).toEqual([summary('a', 6)]);
    expect(await loadPark('a')).toEqual({ id: 'a', ...later });
    await database.savePark({ id: 'a', ...later }, summary('a', 4));
    expect(await loadPark('a')).toEqual({ id: 'a', ...save });
  });

  it('say why nothing can be saved, and lose nothing', async () => {
    await savePark({ id: 'a', ...save }, summary('a', 1));
    fill();
    vi.spyOn(indexedDB, 'open').mockImplementation(() => {
      throw new DOMException('Not allowed', 'SecurityError');
    });
    await expect(savePark({ id: 'a', ...save }, summary('a', 2))).rejects.toThrow(
      /not letting the game save/,
    );
    expect(await listParks()).toEqual([summary('a', 1)]);
    expect(await loadPark('a')).toEqual({ id: 'a', ...save });
  });

  it('can be renamed, in the list and in the park itself', async () => {
    await savePark({ id: 'a', ...save }, summary('a'));
    await renamePark(summary('a'), '  Sunny Sands ');
    expect((await listParks())[0]?.name).toBe('Sunny Sands');
    const saved = await loadPark('a');
    expect(saved && deserialise(saved).name).toBe('Sunny Sands');
  });

  it('list a damaged park, so that it can be deleted, but do not open or rename it', async () => {
    localStorage.setItem('twistopia-park-a', '{"summary":{"name":"Broken');
    expect(await listParks()).toMatchObject([{ id: 'a', name: 'Unknown park' }]);
    await expect(loadPark('a')).rejects.toThrow(/damaged/);
    await expect(renamePark(summary('a'), 'New')).rejects.toThrow(/damaged/);
    expect(localStorage.getItem('twistopia-park-a')).toContain('Broken');
    await deletePark('a');
    expect(await listParks()).toEqual([]);
  });
});
