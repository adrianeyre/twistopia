import { describe, expect, it } from 'vitest';
import { applyCommand } from './commands.ts';
import { stallDefinition } from './content/catalogue.ts';
import { layoutOf } from './state.ts';
import { at, build, busyPark, newPark, run, runUntil, send } from './testing/parks.ts';

const DRINKS = 6;

describe('stock', () => {
  it('runs out, which stops sales and is told to the Player', () => {
    const state = busyPark();
    send(state, { type: 'setStock', id: DRINKS, stock: 0 });
    const stall = state.stalls[DRINKS];
    if (!stall) throw new Error('There is no Stall');
    stall.stock = 3;
    expect(runUntil(state, () => stall.stock === 0, 400)).toBe(true);
    expect(state.news.at(-1)?.text).toBe('Drinks Kiosk has run out of stock.');
    const { sold } = stall;
    expect(sold).toBe(3);
    run(state, 200);
    expect(stall.sold).toBe(sold);
    expect(stall.queue).toEqual([]);
    expect(applyCommand(state, { type: 'takeItem', id: DRINKS })).toMatch(/run out/);
    // Nobody is stuck, and people have noticed.
    expect(
      state.visitors.some(({ thoughts }) => thoughts.some(({ kind }) => kind === 'sold-out')),
    ).toBe(true);
    send(state, { type: 'setStock', id: DRINKS, stock: 20 });
    send(state, { type: 'restock', id: DRINKS });
    expect(runUntil(state, () => stall.sold > sold, 300)).toBe(true);
  });

  it('is bought at the level that the Player chooses, and costs money', () => {
    const state = newPark();
    const id = build(state, { kind: 'stall', definition: 'burger-stall' }, at(31, 60, 1));
    const { cost, stock } = stallDefinition('burger-stall').product;
    expect(state.stalls[id]?.stock).toBe(stock);
    expect(applyCommand(state, { type: 'restock', id })).toMatch(/already full/);
    send(state, { type: 'setStock', id, stock: stock + 25 });
    const before = state.money;
    send(state, { type: 'restock', id });
    expect(state.money).toBe(before - 25 * cost);
    expect(state.report[0]?.totals.stock).toBe(-25 * cost);
    // Regular deliveries do the same.
    Object.assign(state.stalls[id] ?? {}, { stock: 0 });
    run(state, 120);
    expect(state.stalls[id]?.stock).toBe(stock + 25);
    for (const level of [-1, 201, 1.5]) {
      expect(applyCommand(state, { type: 'setStock', id, stock: level })).toMatch(/stock level/);
    }
  });

  it('is not delivered while the balance is below zero', () => {
    const state = newPark(1, false);
    const id = build(state, { kind: 'stall', definition: 'burger-stall' }, at(31, 60, 1));
    Object.assign(state.stalls[id] ?? {}, { stock: 0 });
    state.money = -1;
    run(state, 120);
    expect(state.stalls[id]?.stock).toBe(0);
    expect(state.news.some(({ text }) => /still empty/.test(text))).toBe(true);
  });
});

describe('sales', () => {
  it('depend on where a Stall is and how many people pass it', () => {
    const state = busyPark();
    // One by the main path near the Rides, and one at the end of a branch that leads nowhere.
    send(state, { type: 'delete', id: DRINKS });
    const branch = Array.from({ length: 14 }, (_, index) => (47 + index) * 64 + 52);
    send(state, { type: 'layPath', kind: 'path', level: 0, tiles: branch });
    const item = { kind: 'stall', definition: 'drinks-stall' } as const;
    const busy = build(state, item, at(29, 47, 2));
    const quiet = build(state, item, at(51, 60, 1));
    expect(layoutOf(state).stall(quiet)?.warnings).toEqual([]);
    for (const id of [busy, quiet]) {
      send(state, { type: 'setStock', id, stock: 200 });
      send(state, { type: 'restock', id });
    }
    run(state, 280);
    const [near, far] = [state.stalls[busy], state.stalls[quiet]];
    expect(near?.passed).toBeGreaterThan((far?.passed ?? 0) * 2);
    expect(near?.sold).toBeGreaterThan((far?.sold ?? 0) * 1.5);
    expect(near?.takings).toBe((near?.sold ?? 0) * 320);
    expect(near?.costs).toBeGreaterThan(0);
  });

  it('fall as the price goes up', () => {
    const sold = (price: number) => {
      const state = busyPark();
      send(state, { type: 'setPrice', id: DRINKS, price });
      send(state, { type: 'setStock', id: DRINKS, stock: 200 });
      send(state, { type: 'restock', id: DRINKS });
      run(state, 400);
      return state.stalls[DRINKS]?.sold ?? 0;
    };
    const [cheap, dear] = [sold(150), sold(460)];
    expect(dear).toBeGreaterThan(0);
    expect(cheap).toBeGreaterThan(dear * 1.5);
  });
});
