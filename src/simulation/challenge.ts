import { isAttraction, ratingsOf } from './building/objects.ts';
import type { Buildable } from './building/objects.ts';
import { STEPS_PER_MONTH, STEPS_PER_SECOND } from './calendar.ts';
import { testCoaster } from './coaster/validation.ts';
import { Occupancy } from './building/occupancy.ts';
import { applyCommand } from './commands.ts';
import type { Command } from './commands.ts';
import { scenarioDefinition } from './content/catalogue.ts';
import type { Goal, Scenario } from './content/schema.ts';
import { tileKey } from './grid.ts';
import { formatMoney, monthProfit, newMonth } from './money.ts';
import { tell } from './news.ts';
import { buildingsOf, createPark, findObject, replaceObject } from './state.ts';
import type { NewPark, ParkState } from './state.ts';

/** Challenge mode: parks to rescue or finish, each with goals, a budget and a time limit. */

type Corner = readonly [number, number];
type Block = { readonly from: Corner; readonly to: Corner };

/** The tiles of straight lines between corners, in the order they are walked. */
function alongCorners(corners: readonly Corner[]): number[] {
  const keys: number[] = [];
  corners.forEach(([x, z], index) => {
    const [beforeX, beforeZ] = corners[index - 1] ?? [x, z];
    const steps = Math.max(Math.abs(x - beforeX), Math.abs(z - beforeZ));
    for (let step = index === 0 ? 0 : 1; step <= steps; step++) {
      const share = steps === 0 ? 0 : step / steps;
      keys.push(
        tileKey({
          x: Math.round(beforeX + (x - beforeX) * share),
          z: Math.round(beforeZ + (z - beforeZ) * share),
        }),
      );
    }
  });
  return keys;
}

function inBlock({ from, to }: Block): number[] {
  const keys: number[] = [];
  for (let z = from[1]; z <= to[1]; z++) {
    for (let x = from[0]; x <= to[0]; x++) keys.push(tileKey({ x, z }));
  }
  return keys;
}

/** Builds the park that a scenario starts with, by the same commands that a Player gives. */
export function createChallenge({
  scenario: id,
  name,
}: {
  readonly scenario: string;
  readonly name: string;
}): ParkState {
  const scenario = scenarioDefinition(id);
  const { park: plan } = scenario;
  const state = createPark({ mode: 'sandbox', seed: plan.seed, name, unlimitedMoney: true });
  const send = (command: Command) => {
    const refusal = applyCommand(state, command);
    if (refusal) throw new Error(`${scenario.name}: ${JSON.stringify(command)}: ${refusal}`);
  };
  for (const { action, ...block } of plan.land) {
    if (action === 'fill') send({ type: 'setWater', water: true, tiles: inBlock(block) });
    else send({ type: 'shapeLand', action, tiles: inBlock(block) });
  }
  const placed = plan.buildings.map((building) => {
    const { kind, definition, x, z, rotation } = building;
    const item: Buildable = { kind, definition };
    send({ type: 'place', item, spot: { x, z, rotation, level: 0 } });
    return { ...building, id: state.nextId - 1 };
  });
  for (const { kind, corners } of plan.paths) {
    send({ type: 'layPath', kind, level: 0, tiles: alongCorners(corners) });
  }
  for (const { theme, ...block } of plan.zones) {
    send({ type: 'setZone', theme, tiles: inBlock(block) });
  }
  for (const role of plan.staff) send({ type: 'hire', role });
  for (const { id: number, isOpen, price, wear } of placed) {
    const object = findObject(state, number);
    if (!object || !('open' in object)) continue;
    const tested =
      object.kind === 'coaster'
        ? { ...object, test: testCoaster(object, new Occupancy(state, number)) }
        : object;
    replaceObject(state, { ...tested, open: isOpen, price: price ?? object.price });
    const runtime = state.attractions[number];
    if (runtime && wear > 0) runtime.reliability = 100 - wear;
  }
  if (plan.litter > 0) {
    // Not under the gate, where everybody comes in.
    const dirty = Object.keys(state.paths).filter((_, index) => index % 3 === 1);
    state.litter = Object.fromEntries(dirty.map((key) => [key, { litter: plan.litter, sick: 0 }]));
  }
  return {
    ...state,
    mode: 'challenge',
    challenge: { scenario: id, outcome: 'playing', endedAt: null },
    unlimitedMoney: false,
    open: plan.isOpen,
    money: scenario.budget,
    loan: scenario.loan,
    entryPrice: plan.entryPrice,
    // A scenario lists everything that can be built in it.
    research: { ...state.research, done: scenario.available },
    report: [newMonth(0, scenario.budget)],
    history: { undo: [], redo: [] },
  };
}

/** Makes the park that a Player asked for, in any mode. */
export const startPark = (park: NewPark): ParkState =>
  park.mode === 'challenge' && park.scenario !== undefined
    ? createChallenge({ scenario: park.scenario, name: park.name })
    : createPark(park);

export interface GoalProgress {
  readonly text: string;
  /** How things stand now, in words. */
  readonly now: string;
  /** From 0 to 1. */
  readonly share: number;
  readonly done: boolean;
}

const people = (count: number) => `${count} Visitor${count === 1 ? '' : 's'}`;
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

/** The goal in words, before or during play. */
export function goalText(goal: Goal): string {
  switch (goal.kind) {
    case 'visitors':
      return `Have ${people(goal.least)} in the park at once`;
    case 'happiness':
      return `Reach an average happiness of ${goal.least}, with at least ${people(goal.visitors)}`;
    case 'balance':
      return `Have ${formatMoney(goal.least)} in the bank`;
    case 'profit':
      return `Make a profit of ${formatMoney(goal.least)} in one full month`;
    case 'loan':
      return 'Repay the whole loan';
    case 'coaster':
      return `Open a Coaster with an excitement rating of ${goal.excitement}`;
    case 'sales':
      return `Sell ${formatMoney(goal.least)} from Stalls in one full month`;
    case 'rides':
      return `Have ${plural(goal.least, 'Ride')} open`;
    case 'zone':
      return `Have ${plural(goal.pieces, 'piece')} of scenery inside a zone`;
  }
}

/** Compares a number with its target. */
const towards = (now: number, target: number, words: string) => ({
  now: words,
  share: Math.min(1, Math.max(0, now / target)),
  done: now >= target,
});

/** The last month that has finished, or undefined in the first month. */
const lastMonth = (state: ParkState) => state.report.at(-2);
const averageHappiness = ({ visitors }: ParkState): number =>
  visitors.length === 0
    ? 0
    : visitors.reduce((sum, { happiness }) => sum + happiness, 0) / visitors.length;

export function goalProgress(state: ParkState, goal: Goal): GoalProgress {
  const text = goalText(goal);
  switch (goal.kind) {
    case 'visitors': {
      const count = state.visitors.length;
      return { text, ...towards(count, goal.least, people(count)) };
    }
    case 'happiness': {
      const [happiness, count] = [averageHappiness(state), state.visitors.length];
      const crowd = towards(count, goal.visitors, '');
      const mood = towards(happiness, goal.least, '');
      return {
        text,
        now: `${Math.floor(happiness)}, with ${people(count)}`,
        share: Math.min(crowd.share, mood.share),
        done: crowd.done && mood.done,
      };
    }
    case 'balance':
      return { text, ...towards(state.money, goal.least, formatMoney(state.money)) };
    case 'profit': {
      const month = lastMonth(state);
      const profit = month ? monthProfit(month) : 0;
      return { text, ...towards(profit, goal.least, `${formatMoney(profit)} last month`) };
    }
    case 'loan': {
      const { loan } = scenarioOf(state) ?? { loan: 0 };
      const share = loan === 0 ? 1 : Math.max(0, 1 - state.loan / loan);
      return {
        text,
        now: `${formatMoney(state.loan)} still owed`,
        share,
        done: state.loan === 0,
      };
    }
    case 'coaster': {
      const best = buildingsOf(state).reduce(
        (most, object) =>
          object.kind === 'coaster' && object.open && object.test?.passed
            ? Math.max(most, ratingsOf(object).excitement)
            : most,
        0,
      );
      const now = best > 0 ? `${best.toFixed(1)} is the best so far` : 'No Coaster is open';
      return { text, ...towards(best, goal.excitement, now) };
    }
    case 'sales': {
      const sales = lastMonth(state)?.totals.stalls ?? 0;
      return { text, ...towards(sales, goal.least, `${formatMoney(sales)} last month`) };
    }
    case 'rides': {
      const count = buildingsOf(state).filter(
        (object) => isAttraction(object) && object.open,
      ).length;
      return { text, ...towards(count, goal.least, `${count} open`) };
    }
    case 'zone': {
      const count = state.objects.filter(
        ({ kind, x, z }) => kind === 'scenery' && state.zones[tileKey({ x, z })] !== undefined,
      ).length;
      return { text, ...towards(count, goal.pieces, plural(count, 'piece')) };
    }
  }
}

export const scenarioOf = ({ challenge }: Pick<ParkState, 'challenge'>): Scenario | undefined =>
  challenge ? scenarioDefinition(challenge.scenario) : undefined;

export interface ChallengeSnapshot {
  readonly scenario: string;
  readonly outcome: 'playing' | 'won' | 'lost';
  readonly goals: readonly GoalProgress[];
  /** Steps until the time runs out. */
  readonly stepsLeft: number;
  /** How long it took to win or lose, in steps. */
  readonly endedAt: number | null;
}

export function takeChallenge(state: ParkState): ChallengeSnapshot | null {
  const scenario = scenarioOf(state);
  if (!state.challenge || !scenario) return null;
  return {
    ...state.challenge,
    goals: scenario.goals.map((goal) => goalProgress(state, goal)),
    stepsLeft: Math.max(0, scenario.months * STEPS_PER_MONTH - state.step),
  };
}

/** Looks for the end of a scenario: all goals met together, no time left, or too long in debt. */
export function stepChallenge(state: ParkState): void {
  const scenario = scenarioOf(state);
  if (!scenario || state.challenge?.outcome !== 'playing') return;
  const end = (outcome: 'won' | 'lost') => {
    state.challenge = { scenario: scenario.id, outcome, endedAt: state.step };
    state.speed = 'paused';
  };
  if (state.failed) {
    end('lost');
    return;
  }
  // Goals can wait for the next second, because some of them look at the whole crowd.
  const isLate = state.step >= scenario.months * STEPS_PER_MONTH;
  if (!isLate && state.step % STEPS_PER_SECOND !== 0) return;
  if (scenario.goals.every((goal) => goalProgress(state, goal).done)) {
    end('won');
    tell(state, 'good', `You have finished ${scenario.name}.`);
  } else if (isLate) {
    end('lost');
    state.failed = true;
    tell(state, 'bad', 'Time has run out before every goal was met.');
  }
}
