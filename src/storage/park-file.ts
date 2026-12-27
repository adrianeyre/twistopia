import { dateAt, formatDate } from '../simulation/calendar.ts';
import { SAVE_VERSION, checksum, deserialise, serialise } from '../simulation/save.ts';
import type { SavedState } from '../simulation/save.ts';
import { trustPark } from '../simulation/untrusted.ts';
import type { ParkState } from '../simulation/state.ts';
import type { ParkSummary, SavedPark } from './parks.ts';

/**
 * Park files, which hold one whole park. A file may come from a stranger, so nothing in it is
 * trusted until every check here has passed. The page loads this code only when it is needed.
 */

const FORMAT = 'twistopia-park';
export const FILE_ENDING = '.twistopia';
const MEGABYTE = 1024 * 1024;
export const LARGEST_FILE = 10 * MEGABYTE;
/** A tiny file can unpack into something huge, so this is counted while it unpacks. */
export const LARGEST_CONTENTS = 60 * MEGABYTE;

/** A reason in words that the Player can read. */
export class ParkFileProblem extends Error {}

const NOT_A_PARK = 'This is not a Twistopia park file.';
const DAMAGED =
  'This park file is damaged, or something in it is not allowed. Nothing was imported.';
const TOO_BIG = 'This file is too big to be a park. Nothing was imported.';
const TOO_NEW =
  'This park file comes from a newer version of the game. Reload the page to update, then try again.';

export async function packPark({ version, checksum: sum, state }: SavedState): Promise<Blob> {
  if (checksum(state) !== sum) {
    throw new ParkFileProblem('This save is damaged, so it cannot be exported.');
  }
  const text = JSON.stringify({ format: FORMAT, version, checksum: sum, state });
  const packed = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
  const bytes = await new Response(packed).arrayBuffer();
  return new Blob([bytes], { type: 'application/octet-stream' });
}

/** Unpacks a file, and stops as soon as it turns out to be too big. */
async function textOf(file: Blob): Promise<string> {
  const reader = file.stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const parts: string[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > LARGEST_CONTENTS) {
      await reader.cancel();
      throw new ParkFileProblem(TOO_BIG);
    }
    parts.push(decoder.decode(value, { stream: true }));
  }
  return parts.join('') + decoder.decode();
}

/** Reads a park file. Throws a `ParkFileProblem` if anything about it is wrong. */
export async function unpackPark(file: Blob): Promise<ParkState> {
  if (file.size > LARGEST_FILE) throw new ParkFileProblem(TOO_BIG);
  let contents: unknown;
  try {
    contents = JSON.parse(await textOf(file));
  } catch (error) {
    throw error instanceof ParkFileProblem ? error : new ParkFileProblem(NOT_A_PARK);
  }
  const {
    format,
    version,
    checksum: sum,
    state,
    ...others
  } = (contents ?? {}) as Record<string, unknown>;
  if (format !== FORMAT || typeof version !== 'number') throw new ParkFileProblem(NOT_A_PARK);
  if (version > SAVE_VERSION) throw new ParkFileProblem(TOO_NEW);
  if (typeof state !== 'string' || typeof sum !== 'number' || Object.keys(others).length > 0) {
    throw new ParkFileProblem(DAMAGED);
  }
  try {
    const park = trustPark(deserialise({ version, checksum: sum, state }));
    if (park) return park;
  } catch {
    // The reason is for programmers. The Player only needs to know that it will not open.
  }
  throw new ParkFileProblem(DAMAGED);
}

/** Turns an imported park into a save with an ID of its own, so that it never replaces another. */
export function asNewSave(state: ParkState): { park: SavedPark; summary: ParkSummary } {
  const id = crypto.randomUUID();
  const date = formatDate(dateAt(state.step));
  const { name, mode } = state;
  return {
    park: { id, ...serialise(state) },
    summary: { id, name, mode, date, savedAt: Date.now(), version: SAVE_VERSION },
  };
}

/** A file name that every system accepts. */
export function fileNameFor(park: string): string {
  const safe = park
    .normalize('NFKD')
    .replace(/[^\p{Letter}\p{Number}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  return `${safe || 'park'}${FILE_ENDING}`;
}
