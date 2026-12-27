import { SAVE_VERSION, deserialise, serialise } from '../simulation/save.ts';
import type { SavedState } from '../simulation/save.ts';
import type { Mode } from '../simulation/modes.ts';

/**
 * Parks kept in the browser's own database. Each write happens in one transaction, which either
 * finishes completely or changes nothing, so an interrupted save leaves the last one intact.
 */

const DATABASE = 'twistopia';
const STORE = 'parks';
const SUMMARIES = 'summaries';
export const BLUEPRINTS = 'blueprints';

/** What the park list shows. Kept apart, so the list never has to read whole parks. */
export interface ParkSummary {
  readonly id: string;
  readonly name: string;
  /** The in-game date, in words. */
  readonly date: string;
  /** When it was saved, in milliseconds since 1970. */
  readonly savedAt: number;
  readonly version: number;
  readonly mode?: Mode;
  /** Set for an earlier save of a park, to the ID of that park. */
  readonly of?: string;
}

/** Months to keep an earlier save for. */
const CHECKPOINTS = 6;
/** Months take turns to use each place, so that old ones are written over. */
export const checkpointId = (park: string, month: number): string =>
  `${park}#${month % CHECKPOINTS}`;

export interface SavedPark extends SavedState {
  readonly id: string;
}

/** A failure that the Player can be told about in these words. */
export class StorageProblem extends Error {}

const FULL =
  'The browser has no room left to save. Delete an old park or free some space. You can keep playing, but changes will be lost when you close the page.';
const UNAVAILABLE =
  'This browser is not letting the game save, perhaps because of a private window. You can keep playing, but the park will be lost when you close the page.';
const OUTDATED =
  'A newer version of the game has been opened in this browser, so this tab can no longer save. Reload the page to update.';

function explain(error: unknown): StorageProblem {
  const name = error instanceof DOMException ? error.name : '';
  const words =
    name === 'QuotaExceededError' ? FULL : name === 'VersionError' ? OUTDATED : UNAVAILABLE;
  return new StorageProblem(words, { cause: error });
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 2);
    // Version 1 had no Blueprints. Everything that is there already stays as it is.
    request.onupgradeneeded = () => {
      const { objectStoreNames } = request.result;
      for (const store of [STORE, SUMMARIES, BLUEPRINTS]) {
        if (!objectStoreNames.contains(store)) {
          request.result.createObjectStore(store, { keyPath: 'id' });
        }
      }
    };
    request.onsuccess = () => {
      // Lets another tab with a newer version of the game upgrade the database.
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
    request.onerror = () => reject(request.error ?? new Error('The database did not open'));
    request.onblocked = () => reject(new Error('Another tab is holding the database'));
  });
}

/** Does some work in one transaction. Throws a `StorageProblem` if it cannot be finished. */
export async function inStores<T>(
  stores: readonly string[],
  mode: IDBTransactionMode,
  work: (transaction: IDBTransaction) => IDBRequest<T> | undefined,
): Promise<T | undefined> {
  let database: IDBDatabase | undefined;
  try {
    // Reading the name can throw as well, where storage is switched off.
    database = await open();
    const connection = database;
    return await new Promise<T | undefined>((resolve, reject) => {
      const transaction = connection.transaction([...stores], mode, {
        durability: 'strict',
      });
      const request = work(transaction);
      transaction.oncomplete = () => resolve(request?.result);
      transaction.onabort = () => reject(transaction.error ?? new Error('The save was stopped'));
      transaction.onerror = () => reject(transaction.error ?? request?.error);
    });
  } catch (error) {
    throw explain(error);
  } finally {
    database?.close();
  }
}

const transact = <T>(
  mode: IDBTransactionMode,
  work: (parks: IDBObjectStore, summaries: IDBObjectStore) => IDBRequest<T> | undefined,
): Promise<T | undefined> =>
  inStores([STORE, SUMMARIES], mode, (transaction) =>
    work(transaction.objectStore(STORE), transaction.objectStore(SUMMARIES)),
  );

export async function savePark(park: SavedPark, summary: ParkSummary): Promise<void> {
  await transact('readwrite', (parks, summaries) => {
    parks.put(park);
    summaries.put(summary);
    return undefined;
  });
}

export async function loadPark(id: string): Promise<SavedPark | undefined> {
  return transact<SavedPark>('readonly', (parks) => parks.get(id));
}

async function allSummaries(): Promise<ParkSummary[]> {
  const found =
    (await transact<Partial<ParkSummary>[]>('readonly', (_, summaries) => summaries.getAll())) ??
    [];
  return found
    .map((summary) => ({
      id: String(summary.id),
      name: typeof summary.name === 'string' ? summary.name : 'Unknown park',
      date: typeof summary.date === 'string' ? summary.date : 'Unknown date',
      savedAt: typeof summary.savedAt === 'number' ? summary.savedAt : 0,
      version: typeof summary.version === 'number' ? summary.version : 0,
      ...(summary.mode && { mode: summary.mode }),
      ...(summary.of !== undefined && { of: summary.of }),
    }))
    .sort((a, b) => b.savedAt - a.savedAt);
}

/** Newest first. An entry that makes no sense is still listed, so that it can be deleted. */
export const listParks = async (): Promise<ParkSummary[]> =>
  (await allSummaries()).filter(({ of }) => of === undefined);

/** The earlier saves of one park, newest first. */
export const listCheckpoints = async (park: string): Promise<ParkSummary[]> =>
  (await allSummaries()).filter(({ of }) => of === park);

/** Throws `DamagedSave` if the park cannot be read, and leaves it as it was. */
export async function renamePark(summary: ParkSummary, name: string): Promise<void> {
  const saved = await loadPark(summary.id);
  if (!saved) throw new StorageProblem('This park could not be found.');
  const state = deserialise(saved);
  state.name = name.trim().slice(0, 40) || state.name;
  await savePark(
    { id: summary.id, ...serialise(state) },
    { ...summary, name: state.name, version: SAVE_VERSION },
  );
}

export async function deletePark(id: string): Promise<void> {
  await transact('readwrite', (parks, summaries) => {
    const checkpoints = Array.from({ length: CHECKPOINTS }, (_, month) => checkpointId(id, month));
    for (const each of [id, ...checkpoints]) {
      parks.delete(each);
      summaries.delete(each);
    }
    return undefined;
  });
}

/** Asks the browser not to clear parks when it runs short of space. It may say no. */
export async function askToKeepParks(): Promise<boolean> {
  try {
    return (
      (await navigator.storage?.persisted?.()) || ((await navigator.storage?.persist?.()) ?? false)
    );
  } catch {
    return false;
  }
}
