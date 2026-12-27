import { definitionOf } from './building/objects.ts';
import { migrate } from './migrate.ts';
import type { ParkState } from './state.ts';

/**
 * Goes up whenever the saved form of a park changes. `migrate.ts` brings older saves up to date.
 * CONTRIBUTING.md explains what else has to change with it.
 */
export const SAVE_VERSION = 7;
export const OLDEST_VERSION = 1;

/** A short number that changes if any part of the text does, so damage is noticed. */
export function checksum(text: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index++) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193);
  }
  return hash >>> 0;
}

export interface SavedState {
  readonly version: number;
  readonly checksum: number;
  /** The whole park as JSON. */
  readonly state: string;
}

export function serialise(state: ParkState): SavedState {
  const text = JSON.stringify(state);
  return { version: SAVE_VERSION, checksum: checksum(text), state: text };
}

export class DamagedSave extends Error {}

/** Reads a saved park. Throws `DamagedSave`, with a reason the Player can read, if it cannot. */
export function deserialise(saved: SavedState): ParkState {
  if (saved.version < OLDEST_VERSION || saved.version > SAVE_VERSION) {
    throw new DamagedSave(
      saved.version > SAVE_VERSION
        ? 'This park was saved by a newer version of the game. Reload the page to update, then try again.'
        : 'This park was saved by a different version of the game.',
    );
  }
  if (typeof saved.state !== 'string' || checksum(saved.state) !== saved.checksum) {
    throw new DamagedSave('This save is damaged and cannot be opened.');
  }
  try {
    const parsed: unknown = JSON.parse(saved.state);
    const state =
      saved.version === SAVE_VERSION ? (parsed as ParkState) : migrate(saved.version, parsed);
    // Fails if the save names something that this version of the game does not have.
    for (const object of state.objects) if (object.kind !== 'coaster') definitionOf(object);
    return state;
  } catch {
    throw new DamagedSave('This save is damaged and cannot be opened.');
  }
}
