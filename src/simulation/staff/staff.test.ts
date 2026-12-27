import { describe, expect, it } from 'vitest';
import { STEPS_PER_MONTH } from '../calendar.ts';
import { applyCommand } from '../commands.ts';
import { tileKey, tileOf } from '../grid.ts';
import { breakdownChance } from '../rides/reliability.ts';
import type { ParkState } from '../state.ts';
import {
  at,
  build,
  busyPark,
  connect,
  lineOf,
  newPark,
  passTest,
  run,
  runUntil,
  send,
} from '../testing/parks.ts';
import { ACTS } from './acts.ts';
import { STAFF_SETTINGS, isInArea, staffName } from './staff.ts';

const MONTH = STEPS_PER_MONTH / 60;
const runtimeOf = (state: ParkState, id: number) => {
  const runtime = state.attractions[id];
  if (!runtime) throw new Error('That is not a Ride');
  return runtime;
};
const news = (state: ParkState) => state.news.map(({ text }) => text).join(' ');

describe('breakdowns', () => {
  it('get more likely as a Ride is used and grows old', () => {
    const state = busyPark();
    send(state, { type: 'setOpen', id: 3, open: false });
    run(state, 200);
    const [used, idle] = [runtimeOf(state, 2).reliability, runtimeOf(state, 3).reliability];
    expect(used).toBeLessThan(idle);
    expect(idle).toBeLessThan(100);
    expect(breakdownChance(used)).toBeGreaterThan(breakdownChance(idle));
    // The same month of work wears an old Ride faster.
    const wearOf = (years: number) => {
      const park = busyPark();
      Object.assign(runtimeOf(park, 2), { builtAt: -years * 12 * STEPS_PER_MONTH });
      run(park, 200);
      return 100 - runtimeOf(park, 2).reliability;
    };
    expect(wearOf(10)).toBeGreaterThan(wearOf(0) * 1.5);
  });

  it.each([
    ['a Ride', 2],
    ['a Ride that people go on one by one', 3],
    ['a Coaster', 7],
  ])('stop %s safely, with everybody off, and wait for a mechanic', (_, id) => {
    const state = busyPark();
    if (id === 7) {
      build(state, { kind: 'blueprint', definition: 'timber-fang' }, at(34, 16));
      passTest(state, id);
      connect(state, id);
      send(state, { type: 'setOpen', id, open: true });
    }
    const runtime = runtimeOf(state, id);
    // The Avatar is on it too.
    const isRiding = () => state.avatar.status === 'riding';
    applyCommand(state, { type: 'joinQueue', id, seat: 'front' });
    expect(runUntil(state, () => isRiding() && runtime.phase === 'running', 400)).toBe(true);
    run(state, 5);
    const riders = runtime.riders.map(({ who }) => who);
    expect(riders).toContain(0);
    runtime.hold = 'fault';
    expect(runUntil(state, () => runtime.phase === 'broken', 200)).toBe(true);
    expect(runtime.riders).toEqual([]);
    expect(state.avatar.status).toBe('walking');
    for (const who of riders.filter((rider) => rider !== 0)) {
      expect(state.visitors.find((visitor) => visitor.id === who)?.activity).not.toBe('riding');
    }
    expect(news(state)).toMatch(/has broken down\. Hire a mechanic/);
    expect(applyCommand(state, { type: 'joinQueue', id, seat: 'front' })).toMatch(/broken down/);
    run(state, 60);
    expect(runtime.phase).toBe('broken');
    send(state, { type: 'hire', role: 'mechanic' });
    expect(runUntil(state, () => runtime.phase !== 'broken', 200)).toBe(true);
    expect(news(state)).toMatch(/is repaired/);
    const cycles = runtime.cycles;
    expect(runUntil(state, () => runtime.cycles > cycles, 600)).toBe(true);
  });

  it('are rarer when mechanics inspect often', () => {
    const breakdowns = (days: number) => {
      let total = 0;
      for (const seed of [1, 2]) {
        const state = busyPark(seed);
        for (let count = 0; count < 2; count++) send(state, { type: 'hire', role: 'mechanic' });
        for (const id of [1, 2, 3]) send(state, { type: 'setInspections', id, days });
        run(state, MONTH * 3);
        for (const id of [1, 2, 3]) total += runtimeOf(state, id).breakdowns;
      }
      return total;
    };
    const [often, never] = [breakdowns(10), breakdowns(0)];
    expect(never).toBeGreaterThan(3);
    expect(often).toBeLessThan(never / 2);
  });
});

describe('staff', () => {
  it('are paid each month, and for the days they worked when they are dismissed', () => {
    const state = newPark();
    for (const role of ['mechanic', 'cleaner', 'entertainer'] as const) {
      send(state, { type: 'hire', role });
    }
    run(state, MONTH + 1);
    const { mechanic, cleaner, entertainer } = STAFF_SETTINGS;
    const wages = -(mechanic.wage + cleaner.wage + entertainer.wage);
    expect(state.report[1]?.totals.wages).toBe(wages);
    run(state, MONTH / 2 - 1);
    send(state, { type: 'dismiss', id: 1 });
    expect(state.report[1]?.totals.wages).toBeCloseTo(wages - mechanic.wage / 2, -2);
    expect(state.staff).toHaveLength(2);
  });

  it('includes cleaners, who sweep, mop and empty bins', () => {
    const state = busyPark();
    const path = lineOf([8, 46], [50, 46]);
    const bin = build(state, { kind: 'facility', definition: 'bin' }, at(28, 47, 2));
    Object.assign(state.facilities[bin] ?? {}, { rubbish: 20 });
    send(state, { type: 'setParkOpen', open: false });
    state.litter = Object.fromEntries(
      path.filter((_, index) => index % 6 === 0).map((key) => [key, { litter: 2, sick: 1 }]),
    );
    run(state, 60);
    expect(Object.keys(state.litter)).toHaveLength(8);
    send(state, { type: 'hire', role: 'cleaner' });
    const isClean = () => Object.keys(state.litter).length === 0;
    expect(runUntil(state, isClean, 240)).toBe(true);
    expect(runUntil(state, () => state.facilities[bin]?.rubbish === 0, 120)).toBe(true);
  });

  it('includes entertainers, who cheer up a queue', () => {
    const happiness = (entertained: boolean) => {
      const state = busyPark();
      if (entertained) {
        for (let count = 0; count < 3; count++) send(state, { type: 'hire', role: 'entertainer' });
      }
      let [sum, count] = [0, 0];
      run(state, 100);
      for (let second = 0; second < 150; second++) {
        run(state, 1);
        for (const { activity, happiness: how } of state.visitors) {
          if (activity !== 'queueing') continue;
          sum += how;
          count++;
        }
      }
      return sum / count;
    };
    expect(happiness(true)).toBeGreaterThan(happiness(false) + 3);
  });

  it('includes 20 different entertainers to choose from', () => {
    const state = newPark();
    send(state, { type: 'hire', role: 'entertainer', act: 'wizard' });
    // Without a choice, everybody else comes once before anybody comes twice.
    for (let count = 1; count < ACTS.length; count++) {
      send(state, { type: 'hire', role: 'entertainer' });
    }
    expect(ACTS).toHaveLength(20);
    expect(new Set(state.staff.map(({ act }) => act)).size).toBe(20);
    expect(new Set(state.staff.map(staffName)).size).toBe(20);
    expect(state.staff[0]?.act).toBe('wizard');
    send(state, { type: 'hire', role: 'cleaner', act: 'wizard' });
    expect(state.staff.at(-1)).toMatchObject({ role: 'cleaner', act: null });
    expect(
      applyCommand(state, { type: 'hire', role: 'entertainer', act: 'nobody' as never }),
    ).toMatch(/no such entertainer/);
  });

  it('keep to the area they are given', () => {
    for (const role of ['mechanic', 'cleaner', 'entertainer'] as const) {
      const state = busyPark();
      send(state, { type: 'hire', role });
      const area = { from: { x: 20, z: 40 }, to: { x: 30, z: 50 } };
      // The corners can be given in any order.
      send(state, { type: 'setArea', id: 1, area: { from: area.to, to: area.from } });
      state.litter = { [tileKey({ x: 45, z: 46 })]: { litter: 3, sick: 0 } };
      runtimeOf(state, 1).inspectedAt = -STEPS_PER_MONTH;
      run(state, 60);
      for (let second = 0; second < 90; second++) {
        run(state, 1);
        const tile = state.staff[0]?.tile ?? 0;
        expect(isInArea(area, tile), JSON.stringify(tileOf(tile))).toBe(true);
      }
      expect(state.litter[tileKey({ x: 45, z: 46 })]).toBeDefined();
    }
  });

  it('find their way back when the path under them is taken away', () => {
    const state = busyPark();
    send(state, { type: 'hire', role: 'cleaner' });
    run(state, 60);
    send(state, { type: 'deletePath', tiles: lineOf([6, 46], [54, 46]) });
    run(state, 90);
    const { tile = -1 } = state.staff[0] ?? {};
    expect(state.paths[tile]).toBeDefined();
  });
});
