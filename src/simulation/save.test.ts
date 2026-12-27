import { describe, expect, it } from 'vitest';
import { isAttraction, ratingsOf } from './building/objects.ts';
import { stallDefinition } from './content/catalogue.ts';
import { migrate } from './migrate.ts';
import { MIGRATIONS } from './migrate.ts';
import { parkSchema } from './save-schema.ts';
import { OLDEST_VERSION, SAVE_VERSION, deserialise, serialise } from './save.ts';
import type { SavedState } from './save.ts';
import { monthTotal } from './money.ts';
import { attractionOf, run, send } from './testing/parks.ts';
import old from './testing/fixtures/save-version-1.json';
import second from './testing/fixtures/save-version-2.json';

/** One real save from every version. The build finds them by itself. */
const SAMPLES = Object.values(
  import.meta.glob<SavedState>('./testing/fixtures/save-version-*.json', {
    eager: true,
    import: 'default',
  }),
);

describe('every version of the save format', () => {
  it('has a sample file, and one step to the next version', () => {
    const versions = SAMPLES.map(({ version }) => version).sort((a, b) => a - b);
    const all = Array.from(
      { length: SAVE_VERSION - OLDEST_VERSION + 1 },
      (_, index) => OLDEST_VERSION + index,
    );
    expect(versions).toEqual(all);
    expect(MIGRATIONS).toHaveLength(SAVE_VERSION - OLDEST_VERSION);
  });

  it.each(SAMPLES.map((sample) => [sample.version, sample] as const))(
    'version %i opens, matches the schema, and carries on',
    (_, sample) => {
      const state = deserialise(sample);
      const result = parkSchema.safeParse(JSON.parse(JSON.stringify(state)));
      expect(result.error?.issues.slice(0, 3)).toBeUndefined();
      const { step, visitors } = state;
      expect(visitors.length).toBeGreaterThan(20);
      run(state, 60);
      expect(state.step).toBe(step + 3600);
      const again = deserialise(serialise(state));
      expect(again).toEqual(state);
      expect(parkSchema.safeParse(JSON.parse(JSON.stringify(state))).success).toBe(true);
    },
  );
});

describe('a park saved by the first version of the game', () => {
  const open = () => deserialise(old as SavedState);

  it('opens with everything in it, and sensible values for what is new', () => {
    const state = open();
    const before = JSON.parse(old.state) as typeof state;
    expect(state.mode).toBe('sandbox');
    expect(state.name).toBe(before.name);
    expect(state.money).toBe(before.money);
    expect(state.visitors.map(({ id }) => id)).toEqual(before.visitors.map(({ id }) => id));
    expect(state.objects).toHaveLength(before.objects.length);
    for (const object of state.objects) {
      if (object.kind === 'stall') {
        const { stock } = stallDefinition(object.definition).product;
        expect(object.stock).toBe(stock);
        expect(state.stalls[object.id]?.stock).toBe(stock);
      }
      if (!isAttraction(object)) continue;
      expect(state.attractions[object.id]?.reliability).toBe(100);
      expect(object.open).toBe(true);
      expect(ratingsOf(attractionOf(state, object.id)).excitement).toBeGreaterThan(3);
    }
  });

  it('carries on, adds up, and can be changed, undone and saved again', () => {
    const state = open();
    run(state, 400);
    expect(state.visitors.length).toBeGreaterThan(20);
    let balance = state.report[0]?.opening ?? 0;
    for (const month of state.report) balance += monthTotal(month);
    expect(state.money).toBe(balance);
    const edits = state.history.undo.length;
    expect(edits).toBeGreaterThan(5);
    for (let edit = 0; edit < edits; edit++) send(state, { type: 'undo' });
    expect(state.objects).toEqual([]);
    for (let edit = 0; edit < edits; edit++) send(state, { type: 'redo' });
    expect(serialise(state).version).toBe(SAVE_VERSION);
    expect(deserialise(serialise(state))).toEqual(state);
  });
});

describe('a park saved by the second version of the game', () => {
  it('opens with everything in it, and carries on', () => {
    const state = deserialise(second as SavedState);
    const before = JSON.parse(second.state) as typeof state;
    // Every Coaster looked like Timber Fang then, and still does.
    expect(state.objects).toEqual(
      before.objects.map((object) =>
        object.kind === 'coaster' ? { ...object, theme: 'timber-fang' } : object,
      ),
    );
    expect(state.visitors).toHaveLength(before.visitors.length);
    expect(state.money).toBe(before.money);
    expect(state.zones).toEqual({});
    expect(state.visitors.every(({ keeps, games }) => games === 0 && !keeps.head)).toBe(true);
    run(state, 120);
    expect(state.visitors.length).toBeGreaterThan(20);
    expect(deserialise(serialise(state))).toEqual(state);
  });

  it('lets the Avatar keep hold of a drink, and still undoes old changes', () => {
    const park = { ...JSON.parse(second.state), avatarItem: { product: 'drinks-stall', until: 9 } };
    const state = migrate(2, park);
    expect(state.avatarItems).toEqual({ hand: { product: 'drinks-stall', bites: 6 } });
    expect(state).not.toHaveProperty('avatarItem');
    for (let edits = state.history.undo.length; edits > 0; edits--) send(state, { type: 'undo' });
    expect(state.objects).toEqual([]);
  });
});
