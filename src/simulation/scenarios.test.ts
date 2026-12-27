import { describe, expect, it } from 'vitest';
import { STEPS_PER_MONTH } from './calendar.ts';
import { createChallenge, goalProgress, goalText, startPark, takeChallenge } from './challenge.ts';
import { applyCommand } from './commands.ts';
import { SCENARIOS, scenarioDefinition } from './content/catalogue.ts';
import { lockReason } from './research.ts';
import { deserialise, serialise } from './save.ts';
import { findObject } from './state.ts';
import { at, run, runUntil, send } from './testing/parks.ts';
import { PLAYERS } from './testing/scenario-players.ts';

const MONTH = STEPS_PER_MONTH / 60;
const start = (scenario: string) => createChallenge({ scenario, name: 'Test' });

describe('scenarios', () => {
  it('are five, from easy to hard, each with a title and a different main goal', () => {
    expect(SCENARIOS).toHaveLength(5);
    expect(SCENARIOS.map(({ order }) => order)).toEqual([1, 2, 3, 4, 5]);
    const levels = SCENARIOS.map(({ difficulty }) =>
      ['easy', 'medium', 'hard'].indexOf(difficulty),
    );
    expect(levels).toEqual(levels.toSorted());
    expect(new Set(levels).size).toBe(3);
    expect(new Set(SCENARIOS.map(({ goals }) => goals[0]?.kind)).size).toBe(5);
    expect(new Set(SCENARIOS.map(({ park }) => JSON.stringify(park))).size).toBe(5);
    for (const { name, introduction } of SCENARIOS) {
      expect(name.length).toBeGreaterThan(3);
      expect(introduction.length).toBeGreaterThan(40);
    }
  });

  it.each(SCENARIOS.map(({ id }) => id))('%s starts as its definition says, unfinished', (id) => {
    const scenario = scenarioDefinition(id);
    const state = start(id);
    expect(state).toMatchObject({ mode: 'challenge', money: scenario.budget, loan: scenario.loan });
    expect(state.objects).toHaveLength(scenario.park.buildings.length);
    expect(deserialise(serialise(state))).toEqual(state);
    const progress = scenario.goals.map((goal) => goalProgress(state, goal));
    expect(progress.some(({ done }) => !done)).toBe(true);
    for (const { text, now } of progress) expect(text && now).toBeTruthy();
    // Everything in the park works from the first day.
    run(state, 30);
    expect(state.challenge?.outcome).toBe('playing');
  });

  it.each(SCENARIOS.map(({ id }) => id))('%s is lost by somebody who does nothing', (id) => {
    const state = start(id);
    runUntil(state, () => state.failed, MONTH * 61);
    expect(state.challenge?.outcome).toBe('lost');
  });

  it.each(Object.keys(PLAYERS))('%s can be won', (id) => {
    const { state } = (PLAYERS[id] as NonNullable<(typeof PLAYERS)[string]>)();
    expect(state.challenge?.outcome).toBe('won');
  });
});

describe('Challenge mode', () => {
  it('can be started like any other park, and started again exactly the same', () => {
    const park = {
      mode: 'challenge',
      scenario: 'rusty-sands',
      name: 'Mine',
      seed: 5,
      unlimitedMoney: true,
    } as const;
    const state = startPark(park);
    expect(state.name).toBe('Mine');
    expect(state.unlimitedMoney).toBe(false);
    run(state, 60);
    expect(startPark(park)).toEqual(startPark(park));
    expect(applyCommand(state, { type: 'setUnlimitedMoney', unlimited: true })).toMatch(/Only/);
  });

  it('only lets the Player build what the scenario includes', () => {
    const state = start('hungry-crowd');
    const item = { kind: 'ride', definition: 'gallopers' } as const;
    expect(applyCommand(state, { type: 'place', item, spot: at(10, 20) })).toMatch(
      /cannot build this in this scenario/,
    );
    expect(lockReason(state, 'burger-stall')).toBeUndefined();
    expect(lockReason(state, 'loop')).toMatch(/this scenario/);
  });

  it('is won when every goal is met together, and the park can carry on', () => {
    const state = start('empty-field');
    // Meets the goal without waiting for a crowd.
    const visitors = scenarioDefinition('empty-field').goals[0];
    if (visitors?.kind !== 'visitors') throw new Error('Its goal has changed');
    const other = startPark({ ...PARK, scenario: 'rusty-sands' });
    run(other, 60);
    const [one] = other.visitors;
    if (!one) throw new Error('Nobody came');
    state.visitors = Array.from({ length: visitors.least }, (_, id) => ({ ...one, id: id + 1 }));
    expect(runUntil(state, () => state.challenge?.outcome === 'won', 2)).toBe(true);
    expect(state.failed).toBe(false);
    expect(state.speed).toBe('paused');
    expect(state.news.at(-1)?.text).toBe('You have finished Empty Field.');
    // The time limit no longer matters.
    state.step = STEPS_PER_MONTH * 20;
    run(state, 5);
    expect(state.challenge?.outcome).toBe('won');
    expect(state.failed).toBe(false);
  });

  it('is lost when time runs out', () => {
    const state = start('empty-field');
    state.step = STEPS_PER_MONTH * scenarioDefinition('empty-field').months - 10;
    run(state, 1);
    expect(state.challenge).toMatchObject({ outcome: 'lost' });
    expect(state.failed).toBe(true);
    expect(state.news.at(-1)?.text).toMatch(/Time has run out/);
    const { step } = state;
    run(state, 1);
    expect(state.step).toBe(step);
  });

  it('is lost after three months in debt, by the same rules as Career', () => {
    const state = start('empty-field');
    send(state, { type: 'hire', role: 'cleaner' });
    state.money = -10_000;
    run(state, MONTH * 3 - 1);
    expect(state.challenge?.outcome).toBe('playing');
    expect(takeChallenge(state)?.stepsLeft).toBeGreaterThan(0);
    run(state, 2);
    expect(state.failed).toBe(true);
    expect(state.challenge?.outcome).toBe('lost');
    expect(findObject(state, 1)).toBeUndefined();
  });

  it('describes every goal in plain words', () => {
    expect(goalText({ kind: 'balance', least: 500_000 })).toBe('Have £5,000 in the bank');
    expect(goalText({ kind: 'rides', least: 1 })).toBe('Have 1 Ride open');
  });
});

const PARK = { mode: 'challenge', name: 'Test', seed: 1, unlimitedMoney: false } as const;
