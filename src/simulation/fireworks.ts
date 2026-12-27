import type { PlacedObject, PlacedScenery } from './building/objects.ts';
import { STEPS_PER_MONTH, STEPS_PER_SECOND } from './calendar.ts';
import { sceneryDefinition } from './content/catalogue.ts';
import { hourAt } from './daylight.ts';
import { spotMiddle } from './grid.ts';
import { canAfford, formatMoney, post } from './money.ts';
import { tell } from './news.ts';
import type { ParkState } from './state.ts';
import type { Vector } from './vector.ts';
import { NEEDS, within } from './visitors/needs.ts';
import { think } from './visitors/thoughts.ts';

/** Displays of fireworks, on every night that the park has a Firework Battery to fire them. */

export interface Fireworks {
  /** True to hold a display every night. */
  readonly nightly: boolean;
  /** The step on which the display now under way ends, or null while there is none. */
  readonly until: number | null;
}

/** Every setting for displays, and the only place to change them. */
export const FIREWORKS = {
  /** The hour at which a display begins, long after the last light has gone. */
  begins: 21,
  /** How long it lasts, in hours of the park's day. */
  hours: 3,
  /** Metres from a battery to the furthest people who enjoy it. */
  reach: 55,
} as const;

const batteries = new WeakMap<readonly PlacedObject[], readonly PlacedScenery[]>();

/** Everything in the park that can send up fireworks. */
export function batteriesOf({
  objects,
}: {
  readonly objects: readonly PlacedObject[];
}): readonly PlacedScenery[] {
  let found = batteries.get(objects);
  if (!found) {
    found = objects.filter(
      (object): object is PlacedScenery =>
        object.kind === 'scenery' && sceneryDefinition(object.definition).fireworks !== undefined,
    );
    batteries.set(objects, found);
  }
  return found;
}

export const batteryMiddle = (battery: PlacedScenery): Vector =>
  spotMiddle(battery, sceneryDefinition(battery.definition).size);

/** What one night's display costs, in pennies. */
export const displayCost = (state: { readonly objects: readonly PlacedObject[] }): number =>
  batteriesOf(state).reduce(
    (sum, { definition }) => sum + (sceneryDefinition(definition).fireworks?.cost ?? 0),
    0,
  );

const isStartingHour = (step: number) =>
  hourAt(step) >= FIREWORKS.begins && hourAt(step - 1) < FIREWORKS.begins;

function begin(state: ParkState): void {
  const cost = displayCost(state);
  if (cost === 0) return;
  if (!canAfford(state, cost)) {
    tell(state, 'bad', `There are no fireworks tonight. They would cost ${formatMoney(cost)}.`);
    return;
  }
  post(state, 'shows', -cost);
  const length = Math.round((FIREWORKS.hours / 24) * STEPS_PER_MONTH);
  state.fireworks = { ...state.fireworks, until: state.step + length };
}

/** Starts and ends each display, and cheers up everybody who can see it. */
export function stepFireworks(state: ParkState): void {
  const { nightly, until } = state.fireworks;
  if (until !== null && (state.step >= until || batteriesOf(state).length === 0)) {
    state.fireworks = { nightly, until: null };
    return;
  }
  if (until === null) {
    if (nightly && state.open && isStartingHour(state.step)) begin(state);
    return;
  }
  if (state.step % STEPS_PER_SECOND !== 0) return;
  const places = batteriesOf(state).map(batteryMiddle);
  for (const visitor of state.visitors) {
    if (visitor.activity === 'inside' || visitor.activity === 'arriving') continue;
    const isNear = places.some(
      ({ x, z }) => Math.hypot(visitor.x - x, visitor.z - z) < FIREWORKS.reach,
    );
    if (!isNear) continue;
    visitor.happiness = within(visitor.happiness + NEEDS.events.fireworks);
    think(state, visitor, 'fireworks');
  }
}
