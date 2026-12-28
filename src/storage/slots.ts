import { DamagedSave, SAVE_VERSION, deserialise, serialise } from '../simulation/save.ts';
import { pack, unpack } from './packing.ts';
import type { PackedState } from './packing.ts';
import * as database from './parks.ts';
import { StorageProblem, readSummary } from './parks.ts';
import type { ParkSummary, SavedPark } from './parks.ts';

/**
 * The Player's parks, each in an entry of its own in local storage. Only the page can use local
 * storage, so the Worker sends its saves here.
 *
 * The browser gives a site about 5 MB of it. A park that does not fit goes to the database, where
 * every park was kept before version 1.1, and comes back once there is room (ADR 0011).
 */

export const MOST_PARKS = 10;
const PREFIX = 'twistopia-park-';
const keyOf = (id: string) => PREFIX + id;

export interface PackedPark extends PackedState {
  readonly id: string;
}

const NO_SLOT = `You already have ${MOST_PARKS} parks, which is the most there can be. Export one if you want to keep it, then delete it to make room.`;
const DAMAGED = 'This save is damaged and cannot be opened.';

/** `undefined` where there is no entry, or the browser does not allow local storage. */
function read(id: string): string | undefined {
  try {
    return localStorage.getItem(keyOf(id)) ?? undefined;
  } catch {
    return undefined;
  }
}

function drop(id: string): void {
  try {
    localStorage.removeItem(keyOf(id));
  } catch {
    // Then there is nothing in it either.
  }
}

/** An entry that makes no sense still gives a summary, so that it can be deleted. */
function parse(id: string, text: string): { summary: ParkSummary; park?: PackedPark } {
  try {
    const { summary, version, checksum, packed } = JSON.parse(text) as Record<string, unknown>;
    const known = readSummary({ ...(summary as object), id });
    if (typeof version !== 'number' || typeof checksum !== 'number' || typeof packed !== 'string') {
      return { summary: known };
    }
    return { summary: known, park: { id, version, checksum, packed } };
  } catch {
    return { summary: readSummary({ id }) };
  }
}

function localIds(): string[] {
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .map((key) => key.slice(PREFIX.length));
  } catch {
    return [];
  }
}

const localParks = (): ParkSummary[] =>
  localIds().flatMap((id) => {
    const text = read(id);
    return text === undefined ? [] : [parse(id, text).summary];
  });

/** Newest first. */
export async function listParks(): Promise<ParkSummary[]> {
  const local = localParks();
  let others: ParkSummary[];
  try {
    others = await database.listParks();
  } catch (error) {
    // The parks that can be read are worth more than the reason why others cannot.
    if (local.length === 0) throw error;
    others = [];
  }
  const newest = new Map<string, ParkSummary>();
  for (const each of [...local, ...others]) {
    if (each.savedAt > (newest.get(each.id)?.savedAt ?? -1)) newest.set(each.id, each);
  }
  return [...newest.values()].sort((a, b) => b.savedAt - a.savedAt);
}

/** Throws a `StorageProblem` that the Player can read if the park could not be saved. */
export async function keepPark(park: PackedPark, summary: ParkSummary): Promise<void> {
  const { id, version, checksum, packed } = park;
  // A Player who had more parks than this before there was a limit keeps them all.
  if (read(id) === undefined) {
    const parks = await listParks().catch(() => []);
    if (parks.length >= MOST_PARKS && !parks.some((each) => each.id === id)) {
      throw new StorageProblem(NO_SLOT);
    }
  }
  try {
    // One entry for everything, so that a save happens completely or not at all.
    localStorage.setItem(keyOf(id), JSON.stringify({ summary, version, checksum, packed }));
  } catch {
    await database.savePark({ id, ...(await unpack(park)) }, summary);
    drop(id);
    return;
  }
  // The copy in the database is now the older one. If it stays, the newer one still counts.
  await database.forgetPark(id).catch(() => undefined);
}

export const savePark = async ({ id, ...saved }: SavedPark, summary: ParkSummary): Promise<void> =>
  keepPark({ id, ...(await pack(saved)) }, summary);

export async function loadPark(id: string): Promise<SavedPark | undefined> {
  const text = read(id);
  if (text === undefined) return database.loadPark(id);
  const { summary, park } = parse(id, text);
  // A tab with an older version of the game may have saved to the database since.
  const others = await database.listParks().catch(() => []);
  if (others.some((other) => other.id === id && other.savedAt > summary.savedAt)) {
    return database.loadPark(id);
  }
  if (!park) throw new DamagedSave(DAMAGED);
  try {
    return { id, ...(await unpack(park)) };
  } catch {
    throw new DamagedSave(DAMAGED);
  }
}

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

/** Its earlier months go with it. */
export async function deletePark(id: string): Promise<void> {
  drop(id);
  await database.deletePark(id);
}
