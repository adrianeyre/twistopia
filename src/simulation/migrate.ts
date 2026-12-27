import { Occupancy } from './building/occupancy.ts';
import type { PlacedCoaster } from './building/objects.ts';
import { styleOf } from './coaster/styles.ts';
import { circuitOf, startTest, testCoaster } from './coaster/validation.ts';
import { placeOf, productOf } from './carrying.ts';
import { stallDefinition } from './content/catalogue.ts';
import { nextRandom } from './random.ts';
import type { ParkState } from './state.ts';

/**
 * Brings parks from older versions of the game up to date. There is one step for each version, and
 * each step only knows about the version it starts from and the next one.
 *
 * Once a version is released, its step never changes. So a step writes out the values it adds,
 * instead of asking the rest of the game for them, because the game will move on.
 */

type Old = Record<string, unknown>;
type Step = (park: Old) => Old;
type Table = Record<string, Old>;
type OldEdit = Old & { objects: { before: Old | null; after: Old | null }[] };

const changeAll = (table: unknown, change: (entry: Old, key: string) => Old): Table =>
  Object.fromEntries(
    Object.entries(table as Table).map(([key, entry]) => [key, change(entry, key)]),
  );

/** Changes both sides of every edit that can be undone or done again. */
function changeHistory(park: Old, change: (edit: Old) => Old): Old {
  const { undo, redo } = park.history as { undo: Old[]; redo: Old[] };
  return { undo: undo.map(change), redo: redo.map(change) };
}

const without = (old: Old, ...keys: string[]): Old =>
  Object.fromEntries(Object.entries(old).filter(([key]) => !keys.includes(key)));

/** Fills in what each object lacked in version 1. */
function stockedAndInspected(old: Old): Old {
  if (old.kind === 'stall') {
    return { ...old, stock: stallDefinition(old.definition as string).product.stock };
  }
  if (old.kind === 'ride') return { ...old, inspectEvery: 15 };
  if (old.kind !== 'coaster') return old;
  const test = old.test as Old | null;
  return {
    ...without(old, 'excitement', 'intensity', 'nausea'),
    inspectEvery: 15,
    test: test && { ...test, ratings: null, seconds: 0 },
  };
}

/** Ratings were new in version 2, so each Coaster that had passed is tested again on the spot. */
function rateCoasters(park: Old): void {
  const state = park as unknown as ParkState;
  const tested = (coaster: PlacedCoaster): PlacedCoaster => {
    if (!coaster.test?.passed) return coaster;
    const test = testCoaster(coaster, new Occupancy(state, coaster.id));
    return { ...coaster, test, open: coaster.open && test.passed };
  };
  state.objects = state.objects.map((object) =>
    object.kind === 'coaster' ? tested(object) : object,
  );
  // A test that was under way starts again.
  for (const object of state.objects) {
    const runtime = state.attractions[object.id];
    const track = object.kind === 'coaster' && runtime?.test ? circuitOf(object) : undefined;
    if (object.kind === 'coaster' && runtime && track) runtime.test = startTest(object, track);
  }
}

/**
 * Version 1 had no land, needs, staff, stock, loans, research or weather. The park carries on as a
 * Sandbox park with sensible starting values for all of them.
 */
const fromVersion1: Step = (old) => {
  const step = old.step as number;
  let random = step;
  const between = (least: number, most: number) => {
    const next = nextRandom(random);
    random = next.state;
    return least + next.value * (most - least);
  };
  const objects = (old.objects as Old[]).map(stockedAndInspected);
  const park: Old = {
    ...old,
    mode: 'sandbox',
    loan: 0,
    belowSince: null,
    failed: false,
    research: { budget: 0, current: null, spent: {}, done: [] },
    weather: [],
    news: [],
    land: {},
    facilities: {},
    litter: {},
    staff: [],
    nextStaff: 1,
    objects,
    report: (old.report as { totals: Old }[]).map((month) => ({
      ...month,
      totals: {
        ...{ entry: 0, rides: 0, stalls: 0, salvage: 0, borrowed: 0, building: 0, land: 0 },
        ...{ running: 0, wages: 0, stock: 0, research: 0, interest: 0, repaid: 0 },
        ...month.totals,
      },
    })),
    history: changeHistory(old, ({ object, ...edit }) => {
      const change = object as { before: Old | null; after: Old | null } | null;
      const both = change && {
        before: change.before && stockedAndInspected(change.before),
        after: change.after && stockedAndInspected(change.after),
      };
      return { ...edit, land: [], objects: both ? [both] : [] };
    }),
    // Everything counts as newly inspected, so that nothing breaks the moment the park opens.
    attractions: changeAll(old.attractions, (ride) => ({
      ...{ refused: 0, reliability: 100, hold: null, builtAt: step, inspectedAt: step },
      ...{ breakdowns: 0, busy: 0 },
      ...ride,
    })),
    stalls: changeAll(old.stalls, (stall, id) => ({
      stock: objects.find((object) => String(object.id) === id)?.stock ?? 0,
      ...{ takings: 0, costs: 0, passed: 0 },
      ...stall,
    })),
    visitors: (old.visitors as Old[]).map((visitor) => ({
      happiness: 70,
      needs: {
        hunger: between(0, 45),
        thirst: between(0, 45),
        tiredness: between(0, 15),
        nausea: 0,
        toilet: between(0, 30),
      },
      thoughts: [],
      likes: between(1, 9),
      tolerance: between(1.4, 3),
      patience: between(60, 240),
      ...{ waited: 0, entertainedAt: -18_000, knowsPark: false, dropAt: null },
      ...without(visitor, 'hungryAt'),
    })),
  };
  rateCoasters(park);
  return park;
};

/** Every Coaster used to look the same as Timber Fang. */
const withTheme = (object: Old): Old =>
  object.kind === 'coaster' && !('theme' in object)
    ? { ...object, theme: styleOf((object as unknown as PlacedCoaster).style).theme }
    : object;

/**
 * Version 2 had no Rides that the Player could steer, no zones, nothing to keep or wear, and one
 * look for all Coasters.
 */
const fromVersion2: Step = (old) => {
  const held = old.avatarItem as { product: string } | null | undefined;
  const items: Old = {};
  if (held) {
    const product = productOf(held.product);
    const bites = 'bites' in product ? product.bites : null;
    items[placeOf(product)] = { product: held.product, bites };
  }
  return {
    ...without(old, 'avatarItem'),
    zones: {},
    steering: { right: 0, ahead: 0 },
    avatarItems: items,
    attractions: changeAll(old.attractions, (ride) => ({ lever: null, cars: null, ...ride })),
    visitors: (old.visitors as Old[]).map((visitor) => ({ ...visitor, keeps: {}, games: 0 })),
    objects: (old.objects as Old[]).map(withTheme),
    history: changeHistory(old, (edit) => ({
      ...edit,
      zones: [],
      objects: (edit as OldEdit).objects.map(({ before, after }) => ({
        before: before && withTheme(before),
        after: after && withTheme(after),
      })),
    })),
  };
};

/** Version 3 had no Challenge mode. */
const fromVersion3: Step = (old) => ({ ...old, challenge: null });

/** Version 4 had one kind of entertainer, who wore the head of a bear. */
const fromVersion4: Step = (old) => ({
  ...old,
  staff: (old.staff as Old[]).map((member) => ({
    ...member,
    act: member.role === 'entertainer' ? 'bear' : null,
  })),
});

/** Version 5 had no fast passes, seasonal events or fireworks. */
const fromVersion5: Step = (old) => ({
  ...old,
  fastPass: { price: null, sold: 0 },
  event: 'calendar',
  fireworks: { nightly: true, until: null },
  report: (old.report as { totals: Old }[]).map((month) => ({
    ...month,
    totals: { passes: 0, shows: 0, ...month.totals },
  })),
  visitors: (old.visitors as Old[]).map((visitor) => ({ ...visitor, fastPass: false })),
});

/** In version 6 every park had the same land, which was these four plots. */
const fromVersion6: Step = (old) => ({ ...old, plots: [9, 10, 13, 14] });

/** The step at 0 takes a park from version 1 to version 2, and so on. */
export const MIGRATIONS: readonly Step[] = [
  fromVersion1,
  fromVersion2,
  fromVersion3,
  fromVersion4,
  fromVersion5,
  fromVersion6,
];

/** Takes a park of an older version through every step up to this one. */
export function migrate(version: number, park: unknown): ParkState {
  return MIGRATIONS.slice(version - 1).reduce(
    (state, step) => step(state),
    park as Old,
  ) as unknown as ParkState;
}
