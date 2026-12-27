import { clearFacility, createFacilityRuntime } from '../facilities.ts';
import { settleLitter } from '../litter.ts';
import { moneyProblem, post } from '../money.ts';
import type { Category } from '../money.ts';
import { createRuntime, evacuate } from '../rides/operate.ts';
import { clearStallQueue, createStallRuntime } from '../stalls.ts';
import { settleStaff } from '../staff/staff.ts';
import { findObject, replaceObject } from '../state.ts';
import type { ParkState } from '../state.ts';
import { settleVisitors } from '../visitors/visitors.ts';
import { isAttraction } from './objects.ts';
import { withChanges } from './land.ts';
import type { LandTile } from './land.ts';
import type { PlacedObject } from './objects.ts';
import type { PathTile } from './paths.ts';
import { withZones } from './zones.ts';
import type { ZoneChange } from './zones.ts';

/** One thing the Player built, moved or removed. It holds enough to go in either direction. */
export interface Edit {
  /** A missing side means that the object did not exist. */
  readonly objects: { before: PlacedObject | null; after: PlacedObject | null }[];
  readonly paths: readonly {
    readonly key: number;
    readonly before: PathTile | null;
    readonly after: PathTile | null;
  }[];
  readonly land: readonly {
    readonly key: number;
    readonly before: LandTile;
    readonly after: LandTile;
  }[];
  readonly zones: readonly ZoneChange[];
  /** What it did to the balance. */
  readonly money: { readonly category: Category; readonly pennies: number };
}

export interface History {
  undo: Edit[];
  redo: Edit[];
}

/** Older steps are forgotten, so that saves stay small. */
export const UNDO_STEPS = 100;
/** The share of its price that comes back when something is removed. */
export const SALVAGE = 0.5;

/** Keeps the choices made since an edit, such as a new price, when that edit is undone. */
function keepChoices(target: PlacedObject, live: PlacedObject): PlacedObject {
  if (target.kind === 'coaster' && live.kind === 'coaster') {
    const open = live.open && target.test?.passed === true;
    const { price, name, inspectEvery } = live;
    return { ...target, price, name, inspectEvery, open };
  }
  if (target.kind === 'ride' && live.kind === 'ride') {
    return { ...target, price: live.price, open: live.open, inspectEvery: live.inspectEvery };
  }
  if (target.kind === 'stall' && live.kind === 'stall') {
    return { ...target, price: live.price, open: live.open, stock: live.stock };
  }
  return target;
}

/** Riders have to get off before the thing they are on disappears. */
function empty(state: ParkState, id: number): void {
  evacuate(state, id);
  clearStallQueue(state, id);
  clearFacility(state, id);
}

function removeObject(state: ParkState, id: number): void {
  empty(state, id);
  state.objects = state.objects.filter((object) => object.id !== id);
  Reflect.deleteProperty(state.attractions, id);
  Reflect.deleteProperty(state.stalls, id);
  Reflect.deleteProperty(state.facilities, id);
}

function addObject(state: ParkState, object: PlacedObject): void {
  state.objects = [...state.objects, object].sort((a, b) => a.id - b.id);
  if (isAttraction(object)) state.attractions[object.id] = createRuntime(state.step);
  if (object.kind === 'stall') {
    state.stalls[object.id] = createStallRuntime(object.stock);
  }
  if (object.kind === 'facility') state.facilities[object.id] = createFacilityRuntime();
}

function apply(state: ParkState, edit: Edit, forwards: boolean): void {
  for (const change of edit.objects) {
    const { before, after } = change;
    const from = forwards ? before : after;
    const to = forwards ? after : before;
    const live = from && findObject(state, from.id);
    if (live) {
      // Remember the object as it is now, including any price set since it was built.
      if (forwards) change.before = live;
      else change.after = live;
    }
    if (live && to) {
      empty(state, live.id);
      replaceObject(state, keepChoices(to, live));
    } else if (live) removeObject(state, live.id);
    else if (to) addObject(state, to);
  }
  for (const { key, before, after } of edit.paths) {
    const tile = forwards ? after : before;
    if (tile) state.paths[key] = tile;
    else Reflect.deleteProperty(state.paths, key);
  }
  if (edit.land.length > 0) {
    const changes = edit.land.map(({ key, before, after }) => [key, forwards ? after : before]);
    state.land = withChanges(state.land, new Map(changes as [number, LandTile][]));
  }
  if (edit.zones.length > 0) {
    state.zones = withZones(state.zones, edit.zones, forwards ? 'after' : 'before');
  }
  post(state, edit.money.category, forwards ? edit.money.pennies : -edit.money.pennies);
  state.layoutVersion++;
  settleVisitors(state);
  settleStaff(state);
  settleLitter(state);
}

/** Makes a change and remembers it. The caller has already checked that it is allowed. */
export function makeEdit(state: ParkState, edit: Edit): void {
  apply(state, edit, true);
  state.history.undo.push(edit);
  if (state.history.undo.length > UNDO_STEPS) state.history.undo.shift();
  state.history.redo = [];
}

/** Undoing puts everything back exactly where it was, so only the money needs a check. */
export function undo(state: ParkState): string | undefined {
  const edit = state.history.undo.at(-1);
  if (!edit) return 'There is nothing to undo.';
  const problem = moneyProblem(state, edit.money.pennies);
  if (problem) return problem;
  state.history.undo.pop();
  apply(state, edit, false);
  state.history.redo.push(edit);
  return undefined;
}

export function redo(state: ParkState): string | undefined {
  const edit = state.history.redo.at(-1);
  if (!edit) return 'There is nothing to redo.';
  const problem = moneyProblem(state, -edit.money.pennies);
  if (problem) return problem;
  state.history.redo.pop();
  apply(state, edit, true);
  state.history.undo.push(edit);
  return undefined;
}
