import type {
  Blueprint,
  FacilityDefinition,
  RideDefinition,
  Scenario,
  SceneryDefinition,
  StallDefinition,
  Theme,
} from './schema.ts';

/**
 * Every definition in the game. Files are found by looking in the folders, so adding one needs no
 * change here. `pnpm run check` tests each file against the schema.
 */
const load = <T>(files: Record<string, unknown>): readonly T[] =>
  Object.keys(files)
    .sort()
    .map((path) => files[path] as T);

export const RIDES = load<RideDefinition>(
  import.meta.glob('./rides/*.json', { eager: true, import: 'default' }),
);
export const STALLS = load<StallDefinition>(
  import.meta.glob('./stalls/*.json', { eager: true, import: 'default' }),
);
export const FACILITIES = load<FacilityDefinition>(
  import.meta.glob('./facilities/*.json', { eager: true, import: 'default' }),
);
export const SCENERY = load<SceneryDefinition>(
  import.meta.glob('./scenery/*.json', { eager: true, import: 'default' }),
);
export const THEMES = load<Theme>(
  import.meta.glob('./themes/*.json', { eager: true, import: 'default' }),
);
export const BLUEPRINTS = load<Blueprint>(
  import.meta.glob('./blueprints/*.json', { eager: true, import: 'default' }),
);

/** In the order that the list shows them. */
export const SCENARIOS = load<Scenario>(
  import.meta.glob('./scenarios/*.json', { eager: true, import: 'default' }),
).toSorted((a, b) => a.order - b.order);

const extraRides: RideDefinition[] = [];
/** Adds a Ride for one test, to prove that a definition alone is enough. Not used by the game. */
export function addRideForTest(definition: RideDefinition): () => void {
  extraRides.push(definition);
  return () => void extraRides.splice(extraRides.indexOf(definition), 1);
}

function find<T extends { readonly id: string }>(items: readonly T[], id: string, what: string): T {
  const found = items.find((item) => item.id === id);
  if (!found) throw new Error(`There is no ${what} called "${id}"`);
  return found;
}

export const rideDefinition = (id: string): RideDefinition =>
  extraRides.find((ride) => ride.id === id) ?? find(RIDES, id, 'Ride');
export const stallDefinition = (id: string): StallDefinition => find(STALLS, id, 'Stall');
export const facilityDefinition = (id: string): FacilityDefinition =>
  find(FACILITIES, id, 'Facility');
export const sceneryDefinition = (id: string): SceneryDefinition => find(SCENERY, id, 'scenery');
/** Undefined for ground that is in no zone. */
export const themeOf = (id: string | undefined): Theme | undefined =>
  id === undefined ? undefined : find(THEMES, id, 'theme');
export const scenarioDefinition = (id: string): Scenario => find(SCENARIOS, id, 'scenario');
export const blueprint = (id: string): Blueprint => find(BLUEPRINTS, id, 'Blueprint');
