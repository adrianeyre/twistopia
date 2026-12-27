import { describe, expect, it } from 'vitest';
import { STEPS_PER_MONTH } from './calendar.ts';
import { costOf, runningCostOf } from './building/objects.ts';
import { applyCommand } from './commands.ts';
import { stallDefinition } from './content/catalogue.ts';
import { MODES } from './modes.ts';
import { formatMoney, monthTotal } from './money.ts';
import { rideWorth } from './rides/operate.ts';
import { findObject, layoutOf } from './state.ts';
import type { ParkState } from './state.ts';
import { stepSimulation } from './step.ts';
import {
  at,
  attractionOf,
  build,
  busyPark,
  lineOf,
  newPark,
  run,
  runUntil,
  send,
} from './testing/parks.ts';
import { entryWorth } from './visitors/visitors.ts';

const sum = (state: ParkState, category: keyof ParkState['report'][number]['totals']) =>
  state.report.reduce((total, month) => total + month.totals[category], 0);

/** The balance must be exactly what the report says, month by month. */
function expectReportToAddUp(state: ParkState): void {
  let balance: number = MODES.sandbox.startingMoney;
  for (const month of state.report) {
    expect(month.opening).toBe(balance);
    balance += monthTotal(month);
  }
  expect(state.money).toBe(balance);
}

describe('the income report', () => {
  it('accounts for every change to the balance, at every step, for three months', () => {
    const state = busyPark();
    for (let step = 0; step < STEPS_PER_MONTH * 3; step++) {
      stepSimulation(state);
      if (step === 9_000) send(state, { type: 'delete', id: 3 });
      if (step === 9_500) send(state, { type: 'undo' });
      if (step === 20_000) send(state, { type: 'move', id: 1, spot: at(2, 2) });
      if (step === 20_100) send(state, { type: 'undo' });
      if (step === 30_000) send(state, { type: 'deletePath', tiles: lineOf([40, 46], [54, 46]) });
      if (step % 50 === 0) expectReportToAddUp(state);
    }
    expect(state.report.map(({ month }) => month)).toEqual(
      [0, 1, 2, 3].slice(0, state.report.length),
    );
    expect(state.report.length).toBeGreaterThanOrEqual(3);
    for (const category of ['entry', 'rides', 'stalls', 'salvage'] as const) {
      expect(sum(state, category)).toBeGreaterThan(0);
    }
    for (const category of ['building', 'running', 'stock'] as const) {
      expect(sum(state, category)).toBeLessThan(0);
    }
  });

  it('charges running costs once a day, only for what is open', () => {
    const state = newPark();
    const id = build(state, { kind: 'ride', definition: 'gallopers' }, at(10, 10));
    run(state, 60);
    expect(sum(state, 'running')).toBe(0);
    send(state, { type: 'setOpen', id, open: true });
    run(state, 97);
    const cost = runningCostOf(attractionOf(state, id));
    expect(sum(state, 'running') / -cost).toBeGreaterThanOrEqual(9);
    expect(sum(state, 'running') / -cost).toBeLessThanOrEqual(11);
  });

  it('records what building costs, and half of it back when something is removed', () => {
    const state = newPark();
    const id = build(state, { kind: 'ride', definition: 'gallopers' }, at(10, 10));
    const cost = costOf(attractionOf(state, id));
    expect(sum(state, 'building')).toBe(-cost);
    send(state, { type: 'delete', id });
    expect(sum(state, 'salvage')).toBe(cost / 2);
    expectReportToAddUp(state);
  });
});

describe('prices', () => {
  const rideIncome = (price: number) => {
    const state = busyPark();
    for (const id of [1, 2, 3]) send(state, { type: 'setPrice', id, price });
    run(state, 240);
    return state;
  };

  it('are paid by Visitors, who turn down a Ride that costs too much', () => {
    const cheap = rideIncome(100);
    expect(sum(cheap, 'rides')).toBeGreaterThan(3_000);
    expect(sum(cheap, 'rides') % 100).toBe(0);
    const dear = rideIncome(5_000);
    expect(sum(dear, 'rides')).toBe(0);
    expect(dear.attractions[1]?.cycles).toBe(0);
    expect(dear.attractions[1]?.refused).toBeGreaterThan(20);
  });

  it('never leave a Visitor owing money', () => {
    const state = rideIncome(300);
    expect(Math.min(...state.visitors.map(({ money }) => money))).toBeGreaterThanOrEqual(0);
  });

  it('are paid at the gate, and turn people away if they are too high', () => {
    const state = busyPark();
    send(state, { type: 'setEntryPrice', price: Math.round(entryWorth(state) * 1.6) });
    run(state, 120);
    expect(sum(state, 'entry')).toBe(0);
    expect(state.refusedEntry).toBeGreaterThan(10);
    send(state, { type: 'setEntryPrice', price: 300 });
    run(state, 60);
    expect(sum(state, 'entry')).toBeGreaterThan(0);
    expect(sum(state, 'entry') % 300).toBe(0);
  });

  it('must be sensible amounts', () => {
    const state = busyPark();
    for (const price of [-1, 1.5, 10_001, Number.NaN]) {
      expect(applyCommand(state, { type: 'setPrice', id: 1, price })).toMatch(/Choose a price/);
      expect(applyCommand(state, { type: 'setEntryPrice', price })).toMatch(/Choose a price/);
    }
  });

  it('start at a level that most Visitors accept', () => {
    const state = busyPark();
    for (const id of [1, 2, 3]) {
      const ride = attractionOf(state, id);
      expect(ride.price).toBeLessThan(rideWorth(ride));
    }
  });
});

describe('Sandbox', () => {
  it('never fails, however far below zero the balance goes', () => {
    const state = busyPark();
    send(state, { type: 'setUnlimitedMoney', unlimited: false });
    state.money = -900_000;
    state.report.splice(0, state.report.length);
    run(state, 400);
    expect(state.open).toBe(true);
    expect(state.visitors.length).toBeGreaterThan(50);
    // Only new purchases stop.
    const tree = { kind: 'scenery', definition: 'oak-tree' } as const;
    expect(applyCommand(state, { type: 'place', item: tree, spot: at(1, 1) })).toMatch(
      /below zero/,
    );
  });

  it('with unlimited money allows any purchase, and still records it', () => {
    const state = newPark(1, true);
    for (let index = 0; index < 9; index++) {
      build(
        state,
        { kind: 'ride', definition: 'pirate-galleon' },
        at(1 + (index % 3) * 8, 1 + Math.floor(index / 3) * 5),
      );
    }
    expect(state.money).toBeLessThan(0);
    expectReportToAddUp(state);
  });

  it('shows money in pounds', () => {
    expect([formatMoney(250), formatMoney(-123_400), formatMoney(5_000_000)]).toEqual([
      '£2.50',
      '-£1,234',
      '£50,000',
    ]);
  });
});

describe('Stalls', () => {
  it('sell to Visitors, who queue, pay and carry what they bought', () => {
    const state = busyPark();
    const queued = () => Object.values(state.stalls).some(({ queue }) => queue.length > 1);
    expect(runUntil(state, queued, 400)).toBe(true);
    run(state, 200);
    const sold = Object.values(state.stalls).reduce((total, stall) => total + stall.sold, 0);
    expect(sold).toBeGreaterThan(10);
    expect(sum(state, 'stalls')).toBeGreaterThan(0);
    // Each delivery pays for exactly what has been sold up to then.
    const cost = state.objects.reduce((total, object) => {
      const stall = state.stalls[object.id];
      if (object.kind !== 'stall' || !stall) return total;
      const delivered = stall.sold - (object.stock - stall.stock);
      return total + delivered * stallDefinition(object.definition).product.cost;
    }, 0);
    expect(cost).toBeGreaterThan(0);
    expect(sum(state, 'stock')).toBe(-cost);
    const carried = new Set(state.visitors.map(({ carrying }) => carrying?.product));
    expect(carried.size).toBeGreaterThan(1);
    // Everything is finished in the end.
    send(state, { type: 'setEntryPrice', price: 10_000 });
    for (const id of [4, 5, 6]) send(state, { type: 'setOpen', id, open: false });
    run(state, 70);
    expect(state.visitors.every(({ carrying }) => carrying === null)).toBe(true);
  });

  it('follow the price that the Player sets, and can be closed or deleted with a queue', () => {
    const state = busyPark();
    send(state, { type: 'setPrice', id: 4, price: 9_000 });
    const busy = () => (state.stalls[5]?.queue.length ?? 0) > 0;
    expect(runUntil(state, busy, 400)).toBe(true);
    send(state, { type: 'setOpen', id: 5, open: false });
    expect(state.stalls[5]?.queue).toEqual([]);
    expect(runUntil(state, () => (state.stalls[6]?.queue.length ?? 0) > 0, 400)).toBe(true);
    send(state, { type: 'delete', id: 6 });
    run(state, 60);
    expect(state.visitors.some(({ activity }) => activity === 'buying')).toBe(false);
    expect(state.stalls[4]?.sold).toBe(0);
    expect(findObject(state, 6)).toBeUndefined();
  });

  it('warn the Player if the counter does not face a path', () => {
    const state = newPark();
    build(state, { kind: 'stall', definition: 'burger-stall' }, at(5, 5));
    expect(layoutOf(state).stall(1)?.warnings[0]).toMatch(/counter does not face a path/);
    send(state, { type: 'move', id: 1, spot: at(32, 57, 2) });
    expect(layoutOf(state).stall(1)?.warnings).toHaveLength(1);
    send(state, { type: 'move', id: 1, spot: at(31, 60, 1) });
    expect(layoutOf(state).stall(1)?.warnings).toEqual([]);
  });
});
