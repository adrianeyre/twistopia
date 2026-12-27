import { describe, expect, it } from 'vitest';
import { STEPS_PER_MONTH } from './calendar.ts';
import { applyCommand } from './commands.ts';
import { BLUEPRINTS, FACILITIES, RIDES, STALLS, rideDefinition } from './content/catalogue.ts';
import { monthsLeft } from './debt.ts';
import { MODES } from './modes.ts';
import { monthProfit, monthTotal } from './money.ts';
import {
  HIGHEST_BUDGET,
  RESEARCH_TREE,
  isUnlocked,
  isWithinReach,
  lockReason,
  outOfReach,
  researchItem,
} from './research.ts';
import type { ResearchItem } from './research.ts';
import type { ParkState } from './state.ts';
import {
  at,
  build,
  connect,
  lineOf,
  newCareer,
  newPark,
  run,
  runUntil,
  send,
} from './testing/parks.ts';

const MONTH = STEPS_PER_MONTH / 60;
const news = (state: ParkState) => state.news.map(({ text }) => text);

describe('loans', () => {
  it('can be taken up to the limit, cost interest each month, and be repaid early', () => {
    const state = newCareer();
    const { limit, monthlyRate, step } = MODES.career.loan;
    send(state, { type: 'borrow', pennies: 500_000 });
    expect(state.loan).toBe(500_000);
    expect(state.money).toBe(MODES.career.startingMoney + 500_000);
    expect(applyCommand(state, { type: 'borrow', pennies: limit })).toMatch(/at most/);
    expect(applyCommand(state, { type: 'borrow', pennies: step + 1 })).toMatch(/in steps of/);
    expect(applyCommand(state, { type: 'borrow', pennies: -step })).toMatch(/in steps of/);
    run(state, MONTH + 1);
    expect(state.report[1]?.totals.interest).toBe(-500_000 * monthlyRate);
    expect(applyCommand(state, { type: 'repay', pennies: 600_000 })).toMatch(/only owe/);
    send(state, { type: 'repay', pennies: 500_000 });
    expect(state.loan).toBe(0);
    run(state, MONTH);
    expect(state.report[2]?.totals.interest ?? 0).toBe(0);
    // Borrowed money is not profit.
    const first = state.report[0];
    if (!first) throw new Error('There is no report');
    expect(monthTotal(first)).toBe(500_000);
    expect(monthProfit(first)).toBe(0);
  });

  it('follow the rules of the game mode', () => {
    const { sandbox, career } = MODES;
    expect(sandbox.loan.limit).toBeGreaterThan(career.loan.limit);
    const state = newPark(1, false);
    send(state, { type: 'borrow', pennies: career.loan.limit + career.loan.step });
    expect(state.loan).toBeGreaterThan(career.loan.limit);
  });

  it('cannot be repaid with money that is not there', () => {
    const state = newCareer();
    send(state, { type: 'borrow', pennies: 100_000 });
    state.money = 50_000;
    expect(applyCommand(state, { type: 'repay', pennies: 100_000 })).toMatch(/You need/);
  });
});

describe('research', () => {
  it('can unlock every Ride, Coaster, Stall and Facility', () => {
    const ids = new Set(RESEARCH_TREE.map(({ id }) => id));
    for (const { id } of [...RIDES, ...BLUEPRINTS, ...STALLS, ...FACILITIES]) {
      expect(ids.has(id), id).toBe(true);
    }
    for (const { research } of RESEARCH_TREE) {
      if (research === 'start') continue;
      for (const before of research.after) expect(ids.has(before), before).toBe(true);
    }
    expect(outOfReach(RESEARCH_TREE)).toEqual([]);
  });

  it('notices anything that never could be unlocked', () => {
    const lost = (id: string, ...after: string[]): ResearchItem => ({
      id,
      name: id,
      kind: 'Ride',
      research: { cost: 1, after },
    });
    const tree = [...RESEARCH_TREE, lost('a', 'b'), lost('b', 'a'), lost('c', 'nowhere')];
    expect(outOfReach(tree)).toEqual(['a', 'b', 'c']);
  });

  it('is paid for each month from the budget, then unlocks what the Player chose', () => {
    const state = newCareer();
    const item = { kind: 'ride', definition: 'helter-skelter' } as const;
    const place = { type: 'place', item, spot: at(10, 10) } as const;
    expect(applyCommand(state, place)).toMatch(/Choose this in Research/);
    expect(lockReason(state, 'pirate-galleon')).toBe('Research Helter Skelter first, then this.');
    expect(applyCommand(state, { type: 'chooseResearch', id: 'pirate-galleon' })).toMatch(
      /cannot be researched yet/,
    );
    send(state, { type: 'setResearchBudget', pennies: 30_000 });
    run(state, 60);
    expect(state.report[0]?.totals.research).toBe(0);
    send(state, { type: 'chooseResearch', id: 'helter-skelter' });
    expect(runUntil(state, () => isUnlocked(state, 'helter-skelter'), MONTH * 2)).toBe(true);
    const cost = researchItem('helter-skelter')?.research;
    const spent = state.report.reduce((sum, { totals }) => sum + totals.research, 0);
    expect(spent).toBe(cost === 'start' ? 0 : -(cost?.cost ?? 0));
    expect(state.research.current).toBeNull();
    expect(news(state).at(-1)).toMatch(/Helter Skelter is unlocked/);
    send(state, place);
  });

  it('covers special track as well', () => {
    const state = newCareer();
    state.research.done = ['wooden'];
    const id = build(state, { kind: 'new-coaster', style: 'wooden' }, at(20, 40));
    const launch = { kind: 'launch', length: 12, turn: 0, slope: 0, bank: 0, speed: 12 } as const;
    expect(applyCommand(state, { type: 'addPiece', id, piece: launch })).toMatch(/Research/);
    state.research.done = ['wooden', 'launch'];
    send(state, { type: 'addPiece', id, piece: launch });
  });

  it('is not needed in Sandbox, where everything is unlocked', () => {
    const state = newPark();
    for (const { id } of RESEARCH_TREE) expect(isUnlocked(state, id)).toBe(true);
  });
});

describe('a Career park in debt', () => {
  /** A park that earns nothing and starts below zero. */
  const broke = () => {
    const state = newCareer();
    send(state, { type: 'hire', role: 'cleaner' });
    state.money = -10_000;
    run(state, 1);
    return state;
  };

  it('cannot buy anything new, but still pays its bills', () => {
    const state = broke();
    const tree = { kind: 'scenery', definition: 'oak-tree' } as const;
    expect(applyCommand(state, { type: 'place', item: tree, spot: at(1, 1) })).toMatch(
      /balance is below zero/,
    );
    expect(applyCommand(state, { type: 'hire', role: 'cleaner' })).toMatch(/below zero/);
    expect(applyCommand(state, { type: 'layPath', kind: 'path', level: 0, tiles: [100] })).toMatch(
      /below zero/,
    );
    run(state, MONTH);
    expect(state.report.at(-1)?.totals.wages).toBeLessThan(0);
  });

  it('is warned each month, and is safe again as soon as the balance recovers', () => {
    const state = broke();
    expect(news(state)).toEqual(['Your balance is below zero. You have 3 months to put it right.']);
    run(state, MONTH);
    expect(news(state).at(-1)).toMatch(/You have 2 months/);
    run(state, MONTH);
    expect(news(state).at(-1)).toMatch(/You have 1 month /);
    expect(monthsLeft(state)).toBe(1);
    // A loan is one way out.
    send(state, { type: 'borrow', pennies: 100_000 });
    run(state, 1);
    expect(monthsLeft(state)).toBeUndefined();
    expect(news(state).at(-1)).toMatch(/back above zero/);
    run(state, MONTH * 2);
    expect(state.failed).toBe(false);
    // The count starts again from three.
    state.money = -1;
    run(state, 1);
    expect(monthsLeft(state)).toBe(3);
  });

  it('fails after three months in a row, and nothing more can happen in it', () => {
    const state = broke();
    run(state, MONTH * 3 - 2);
    expect(state.failed).toBe(false);
    run(state, 2);
    expect(state.failed).toBe(true);
    const { step } = state;
    run(state, 5);
    expect(state.step).toBe(step);
    expect(applyCommand(state, { type: 'setSpeed', speed: 'normal' })).toMatch(/earlier save/);
  });

  it('never happens in Sandbox', () => {
    const state = newPark(1, false);
    state.money = -900_000;
    run(state, MONTH * 4);
    expect(state.failed).toBe(false);
    expect(news(state)).toEqual([]);
  });

  it('cannot be avoided with unlimited money', () => {
    expect(applyCommand(newCareer(), { type: 'setUnlimitedMoney', unlimited: true })).toMatch(
      /Only Sandbox/,
    );
  });
});

describe('a whole Career', () => {
  const costOf = ({ research }: ResearchItem) => (research === 'start' ? 0 : research.cost);

  it('has a research tree that the highest budget pays for within four years', () => {
    const total = RESEARCH_TREE.reduce((sum, item) => sum + costOf(item), 0);
    expect(total / HIGHEST_BUDGET).toBeLessThan(48);
  });

  it('lets a careful Player start small, and grow until the park can afford all of it', () => {
    const state = newCareer(11);
    const path = lineOf([32, 57], [32, 46], [6, 46], [54, 46]);
    send(state, { type: 'layPath', kind: 'path', level: 0, tiles: path });
    const open = (id: number) => {
      connect(state, id);
      send(state, { type: 'setOpen', id, open: true });
    };
    open(build(state, { kind: 'ride', definition: 'gallopers' }, at(26, 37)));
    const facing = (kind: 'stall' | 'facility', definition: string, x: number) =>
      build(state, { kind, definition }, at(x, 47, 2));
    facing('stall', 'ice-cream-stall', 30);
    facing('stall', 'drinks-stall', 34);
    facing('facility', 'toilets', 28);
    facing('facility', 'bench', 27);
    facing('facility', 'bin', 29);
    send(state, { type: 'hire', role: 'mechanic' });
    send(state, { type: 'hire', role: 'cleaner' });
    send(state, { type: 'setResearchBudget', pennies: 30_000 });
    send(state, { type: 'setParkOpen', open: true });
    const plans = new Map([
      ['helter-skelter', at(36, 38)],
      ['chair-o-planes', at(42, 37)],
      ['pirate-galleon', at(16, 37)],
      ['sea-horses', at(9, 37)],
      ['banana-boat', at(48, 38)],
      ['kite-swings', at(30, 30)],
      ['wave-swinger', at(40, 28)],
      ['ghost-manor', at(18, 28)],
      ['octopus', at(10, 28)],
      ['waltzer', at(50, 28)],
    ]);
    const isWanted = (id: string) => plans.has(id) && !isUnlocked(state, id);
    // A month that paid for the highest budget, and still made a profit.
    // The newest month in the report has only just begun.
    const profit = () => {
      const month = state.report.at(-2);
      // Counts the whole budget, even if some of it waited for something to be chosen.
      return month ? monthProfit(month) - month.totals.research - HIGHEST_BUDGET : 0;
    };
    const isEstablished = () => state.research.budget === HIGHEST_BUDGET && profit() > 0;
    for (let month = 0; month < 60 && !isEstablished(); month++) {
      for (let part = 0; part < 4; part++) {
        run(state, MONTH / 4);
        if (state.research.current === null) {
          const [next] = RESEARCH_TREE.filter(({ id }) => isWithinReach(state, id)).sort(
            (a, b) => Number(isWanted(b.id)) - Number(isWanted(a.id)) || costOf(a) - costOf(b),
          );
          if (next) send(state, { type: 'chooseResearch', id: next.id });
        }
        for (const [definition, spot] of plans) {
          if (!isUnlocked(state, definition)) continue;
          const place = { type: 'place', item: { kind: 'ride', definition }, spot } as const;
          // Keep enough back for paths and wages.
          if (state.money < rideDefinition(definition).cost + 100_000) continue;
          if (applyCommand(state, place)) continue;
          plans.delete(definition);
          open(state.nextId - 1);
        }
      }
      if (plans.size === 0) {
        send(state, { type: 'setResearchBudget', pennies: HIGHEST_BUDGET });
      } else if (state.research.budget < 60_000 && plans.size < 4) {
        send(state, { type: 'setResearchBudget', pennies: 60_000 });
      }
    }
    expect(state.failed).toBe(false);
    expect([...plans.keys()]).toEqual([]);
    expect(isEstablished()).toBe(true);
    expect(state.money).toBeGreaterThan(0);
  }, 240_000);
});
