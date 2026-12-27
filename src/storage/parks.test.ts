import 'fake-indexeddb/auto';
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deserialise, serialise } from '../simulation/save.ts';
import type { SavedState } from '../simulation/save.ts';
import old from '../simulation/testing/fixtures/save-version-1.json';
import { busyPark, run } from '../simulation/testing/parks.ts';
import {
  StorageProblem,
  checkpointId,
  deletePark,
  listCheckpoints,
  listParks,
  loadPark,
  renamePark,
  savePark,
} from './parks.ts';
import type { ParkSummary } from './parks.ts';

const summary = (id: string, savedAt = 1): ParkSummary => ({
  id,
  name: `Park ${id}`,
  date: '1 March, year 1',
  savedAt,
  version: 1,
});

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});
afterEach(() => vi.restoreAllMocks());

describe('saved parks', () => {
  it('come back exactly as they were, and carry on as if never saved', async () => {
    const state = busyPark();
    run(state, 90);
    await savePark({ id: 'a', ...serialise(state) }, summary('a'));
    const saved = await loadPark('a');
    if (!saved) throw new Error('The park was not saved');
    const loaded = deserialise(saved);
    expect(loaded).toEqual(state);
    run(loaded, 60);
    run(state, 60);
    expect(loaded).toEqual(state);
  });

  it('are listed newest first, and can be deleted one at a time', async () => {
    const save = serialise(busyPark());
    await savePark({ id: 'old', ...save }, summary('old', 1));
    await savePark({ id: 'new', ...save }, summary('new', 2));
    expect((await listParks()).map(({ id }) => id)).toEqual(['new', 'old']);
    await deletePark('new');
    expect((await listParks()).map(({ id }) => id)).toEqual(['old']);
    expect(await loadPark('new')).toBeUndefined();
    expect(await loadPark('old')).toBeDefined();
  });

  it('keep earlier months beside them, which are listed apart and deleted with the park', async () => {
    const save = serialise(busyPark());
    await savePark({ id: 'a', ...save }, summary('a'));
    for (let month = 0; month < 8; month++) {
      const id = checkpointId('a', month);
      await savePark({ id, ...save }, { ...summary(id, month), of: 'a' });
    }
    expect((await listParks()).map(({ id }) => id)).toEqual(['a']);
    // Only the newest six months are kept.
    expect((await listCheckpoints('a')).map(({ savedAt }) => savedAt)).toEqual([7, 6, 5, 4, 3, 2]);
    await deletePark('a');
    expect(await listCheckpoints('a')).toEqual([]);
  });

  it('can be renamed, in the list and in the park itself', async () => {
    await savePark({ id: 'a', ...serialise(busyPark()) }, summary('a'));
    await renamePark(summary('a'), '  Sunny Sands ');
    expect((await listParks())[0]?.name).toBe('Sunny Sands');
    const saved = await loadPark('a');
    expect(saved && deserialise(saved).name).toBe('Sunny Sands');
  });

  it('are left alone if a damaged one is renamed', async () => {
    const damaged = { id: 'a', ...serialise(busyPark()), state: '{"name":' };
    await savePark(damaged, summary('a'));
    await expect(renamePark(summary('a'), 'New')).rejects.toThrow(/damaged/);
    expect(await loadPark('a')).toEqual(damaged);
  });

  it('survive a later save that is interrupted', async () => {
    const first = { id: 'a', ...serialise(busyPark(1)) };
    await savePark(first, summary('a', 1));
    const put = IDBObjectStore.prototype.put;
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (
      this: IDBObjectStore,
      ...args
    ) {
      const request = put.apply(this, args);
      // Stop once the park is written, but before its summary is.
      if (this.name === 'summaries') this.transaction.abort();
      return request;
    });
    const second = { id: 'a', ...serialise(busyPark(2)) };
    await expect(savePark(second, summary('a', 2))).rejects.toThrow(StorageProblem);
    vi.restoreAllMocks();
    expect(await loadPark('a')).toEqual(first);
    expect((await listParks())[0]?.savedAt).toBe(1);
  });

  it('keep the save of an older version until the upgraded one is written', async () => {
    const original = { id: 'old', ...(old as SavedState) };
    await savePark(original, summary('old'));
    const upgraded = { id: 'old', ...serialise(deserialise(original)) };
    expect(upgraded.version).toBeGreaterThan(original.version);
    const put = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw new DOMException('Too big', 'QuotaExceededError');
    });
    await expect(savePark(upgraded, summary('old'))).rejects.toThrow(StorageProblem);
    expect(await loadPark('old')).toEqual(original);
    put.mockRestore();
    await savePark(upgraded, summary('old'));
    expect(await loadPark('old')).toEqual(upgraded);
  });

  it('explain clearly when a newer version of the game has changed the database', async () => {
    await new Promise((resolve) => (indexedDB.open('twistopia', 99).onsuccess = resolve));
    await expect(listParks()).rejects.toThrow(/newer version.*Reload the page/);
  });

  it('explain clearly when storage is full or switched off', async () => {
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw new DOMException('Too big', 'QuotaExceededError');
    });
    const park = { id: 'a', ...serialise(busyPark()) };
    await expect(savePark(park, summary('a'))).rejects.toThrow(/no room left.*keep playing/);
    vi.restoreAllMocks();
    vi.spyOn(indexedDB, 'open').mockImplementation(() => {
      throw new DOMException('Not allowed', 'SecurityError');
    });
    await expect(savePark(park, summary('a'))).rejects.toThrow(/not letting the game save/);
  });
});
