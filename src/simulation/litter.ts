import { facilityDefinition } from './content/catalogue.ts';
import { takesRubbish } from './services.ts';
import { buildingsOf, findObject, layoutOf } from './state.ts';
import type { Litter, ParkState } from './state.ts';

const CLEAN: Litter = { litter: 0, sick: 0 };
/** A tile never looks any worse than this. */
const MOST = 5;

/** Adds rubbish, or worse, to a path tile. */
export function makeMess(state: ParkState, tile: number, kind: keyof Litter): void {
  if (!state.paths[tile]) return;
  const before = state.litter[tile] ?? CLEAN;
  state.litter = {
    ...state.litter,
    [tile]: { ...before, [kind]: Math.min(MOST, before[kind] + 1) },
  };
}

/** Rubbish goes when the path under it does. */
export function settleLitter(state: ParkState): void {
  const kept = Object.entries(state.litter).filter(([key]) => state.paths[Number(key)]);
  if (kept.length < Object.keys(state.litter).length) state.litter = Object.fromEntries(kept);
}

export function isBinFull(state: ParkState, id: number): boolean {
  const object = findObject(state, id);
  if (object?.kind !== 'facility') return true;
  const { capacity } = facilityDefinition(object.definition);
  return (state.facilities[id]?.rubbish ?? 0) >= capacity;
}

/** Finds a bin with room in it that is reached from a tile. */
export function binAt(state: ParkState, tile: number): number | undefined {
  return buildingsOf(state).find(
    (object) =>
      object.kind === 'facility' &&
      takesRubbish(facilityDefinition(object.definition).serves) &&
      layoutOf(state).facility(object.id)?.entry === tile &&
      !isBinFull(state, object.id),
  )?.id;
}
