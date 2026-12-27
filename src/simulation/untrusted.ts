import { capacityOf, isAttraction, nameOf } from './building/objects.ts';
import type { PlacedObject } from './building/objects.ts';
import {
  BLUEPRINTS,
  FACILITIES,
  RIDES,
  SCENARIOS,
  SCENERY,
  STALLS,
  THEMES,
} from './content/catalogue.ts';
import { suitsStyle } from './coaster/stations.ts';
import { HOME_PLOTS } from './building/plots.ts';
import { parkSchema } from './save-schema.ts';
import { takeLayout, takeSnapshot } from './snapshot.ts';
import { AVATAR } from './state.ts';
import type { ParkState } from './state.ts';
import { stepSimulation } from './step.ts';

/**
 * Checks for a park that came from a stranger. The schema proves its shape. The rest proves that
 * its parts fit together, because the simulation trusts its own state and would stop on a bad one.
 */

const idsIn = (list: readonly { readonly id: string }[]) => new Set(list.map(({ id }) => id));
const KNOWN = {
  ride: idsIn(RIDES),
  stall: idsIn(STALLS),
  facility: idsIn(FACILITIES),
  scenery: idsIn(SCENERY),
  theme: idsIn(THEMES),
  blueprint: idsIn(BLUEPRINTS),
  scenario: idsIn(SCENARIOS),
} as const;

/** Far more buildings than fit in a park, but few enough to work with. */
const MOST_BUILDINGS = 1_000;
/** Seconds to run a copy of the park for, before it is trusted. */
const TRIAL_SECONDS = 3;

const isKnown = (object: PlacedObject): boolean =>
  object.kind === 'coaster'
    ? KNOWN.blueprint.has(object.theme) &&
      (object.station === undefined || suitsStyle(object.station, object.style)) &&
      object.pieces[0]?.kind === 'station'
    : KNOWN[object.kind].has(object.definition);

const isRising = (numbers: readonly number[]): boolean =>
  numbers.every((number, index) => index === 0 || number > (numbers[index - 1] as number));

const sameKeys = (table: object, ids: readonly number[]): boolean =>
  Object.keys(table).length === ids.length && ids.every((id) => Object.hasOwn(table, id));

/** The Avatar and every rider have to be on a Ride that exists, in a seat that it has. */
function ridersFit({ avatar, objects, attractions }: ParkState): boolean {
  if (avatar.status !== 'walking') {
    const runtime = Object.hasOwn(attractions, avatar.attraction)
      ? attractions[avatar.attraction]
      : undefined;
    const list = avatar.status === 'riding' ? runtime?.riders : runtime?.queue;
    if (!list?.some(({ who }) => who === AVATAR)) return false;
    if (avatar.status === 'riding' && !hasSeat(objects, avatar.attraction, avatar.seat)) {
      return false;
    }
  }
  return Object.entries(attractions).every(([id, { riders }]) =>
    riders.every(({ seat }) => hasSeat(objects, Number(id), seat)),
  );
}

function hasSeat(objects: readonly PlacedObject[], id: number, seat: number): boolean {
  const object = objects.find((other) => other.id === id);
  return object !== undefined && isAttraction(object) && seat < capacityOf(object);
}

/** Everything that names something else has to name something that exists. */
function partsFit(state: ParkState): boolean {
  const { objects, visitors, history, mode, challenge } = state;
  const buildings = objects.filter(({ kind }) => kind !== 'scenery');
  const idsOf = (is: (object: PlacedObject) => boolean) => objects.filter(is).map(({ id }) => id);
  const edited = [...history.undo, ...history.redo].flatMap(({ objects: changes }) =>
    changes.flatMap(({ before, after }) => [before, after].filter((side) => side !== null)),
  );
  const products = visitors.flatMap(({ carrying, keeps }) => [
    ...(carrying ? [carrying.product] : []),
    ...Object.values(keeps),
  ]);
  products.push(...Object.values(state.avatarItems).map(({ product }) => product));
  const zones = [
    ...Object.values(state.zones),
    ...[...history.undo, ...history.redo].flatMap(({ zones: changes }) =>
      changes.flatMap(({ before, after }) => [before, after].filter((side) => side !== null)),
    ),
  ];
  const hasChallenge = challenge !== null && KNOWN.scenario.has(challenge.scenario);
  return (
    buildings.length <= MOST_BUILDINGS &&
    [...objects, ...edited].every(isKnown) &&
    products.every((product) => KNOWN.stall.has(product)) &&
    zones.every((theme) => KNOWN.theme.has(theme)) &&
    isRising(objects.map(({ id }) => id)) &&
    isRising(state.plots) &&
    HOME_PLOTS.every((plot) => state.plots.includes(plot)) &&
    objects.every(({ id }) => id > 0 && id < state.nextId) &&
    isRising(visitors.map(({ id }) => id)) &&
    visitors.every(({ id }) => id > 0 && id < state.nextVisitor) &&
    sameKeys(state.attractions, idsOf(isAttraction)) &&
    sameKeys(
      state.stalls,
      idsOf(({ kind }) => kind === 'stall'),
    ) &&
    sameKeys(
      state.facilities,
      idsOf(({ kind }) => kind === 'facility'),
    ) &&
    ridersFit(state) &&
    (mode === 'challenge' ? hasChallenge : challenge === null)
  );
}

/** Characters that take no space or turn the text round, which could make a name look like another. */
const HIDDEN = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;
export const plainName = (name: string): string => name.replace(HIDDEN, '').trim().slice(0, 40);

/** Returns the park if it is safe to open, or undefined if any part of it is wrong. */
export function trustPark(value: unknown): ParkState | undefined {
  const result = parkSchema.safeParse(value);
  if (!result.success) return undefined;
  const state = result.data as ParkState;
  if (!partsFit(state)) return undefined;
  state.name = plainName(state.name) || 'My park';
  state.objects = state.objects.map((object) =>
    object.kind === 'coaster' ? { ...object, name: plainName(object.name) || 'Coaster' } : object,
  );
  try {
    // A copy runs for a moment, because only that shows that every part of it works.
    const trial = structuredClone(state);
    trial.speed = 'normal';
    trial.objects.forEach(nameOf);
    for (let step = 0; step < TRIAL_SECONDS * 60; step++) stepSimulation(trial);
    takeLayout(trial);
    takeSnapshot(trial, [...KNOWN.stall], null);
    return state;
  } catch {
    return undefined;
  }
}
