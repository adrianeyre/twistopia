import { describe, expect, it } from 'vitest';
import { FAST_PASS, offerPass, passPlace, passWorth } from './fast-pass.ts';
import { joinQueue } from './rides/operate.ts';
import type { ParkState } from './state.ts';
import { at, build, busyPark, connect, newPark, run, send } from './testing/parks.ts';
import { MAIN_PATH } from './testing/parks.ts';
import { createVisitor } from './visitors/visitors.ts';
import type { Visitor } from './visitors/visitor.ts';

/** A closed-in Ride with nobody at it yet. */
function quietRide(): { state: ParkState; id: number } {
  const state = newPark();
  send(state, { type: 'layPath', kind: 'path', level: 0, tiles: MAIN_PATH });
  const id = build(state, { kind: 'ride', definition: 'gallopers' }, at(8, 36));
  connect(state, id, 6);
  send(state, { type: 'setOpen', id, open: true });
  return { state, id };
}

const person = (state: ParkState, hasPass = false): Visitor => {
  const visitor = createVisitor(state);
  visitor.fastPass = hasPass;
  visitor.happiness = 60;
  return visitor;
};
const queueOf = (state: ParkState, id: number) =>
  (state.attractions[id]?.queue ?? []).map(({ who }) => who);

describe('buying a fast pass', () => {
  it('is only offered while the park sells them', () => {
    const { state } = quietRide();
    const visitor = person(state);
    visitor.money = 100_000;
    offerPass(state, visitor);
    expect(visitor.fastPass).toBe(false);
    send(state, { type: 'setFastPass', price: 100 });
    offerPass(state, visitor);
    expect(visitor.fastPass).toBe(true);
    expect(visitor.money).toBe(99_900);
    expect(state.fastPass.sold).toBe(1);
    expect(state.report.at(-1)?.totals.passes).toBe(100);
  });

  it('is refused when it costs too much, or would leave too little for the Rides', () => {
    const { state } = quietRide();
    const visitor = person(state);
    visitor.money = 1_000_000;
    send(state, { type: 'setFastPass', price: passWorth(visitor) + 1 });
    offerPass(state, visitor);
    expect(visitor.fastPass).toBe(false);
    send(state, { type: 'setFastPass', price: 500 });
    visitor.money = 900;
    offerPass(state, visitor);
    expect(visitor.fastPass).toBe(false);
  });

  it('is worth more to somebody in a hurry', () => {
    const { state } = quietRide();
    const visitor = person(state);
    const patient = passWorth({ ...visitor, patience: visitor.patience * 1.2 });
    expect(passWorth({ ...visitor, patience: visitor.patience * 0.8 })).toBeGreaterThan(patient);
  });

  it('refuses a price that is not one', () => {
    const { state } = quietRide();
    expect(() => send(state, { type: 'setFastPass', price: -1 })).toThrow();
    expect(() => send(state, { type: 'setFastPass', price: 1.5 })).toThrow();
  });
});

describe('queueing with a fast pass', () => {
  it('goes in front of people without one, but never in front of the first', () => {
    const { state, id } = quietRide();
    const others = [person(state), person(state), person(state)];
    for (const { id: who } of others) joinQueue(state, id, who);
    const fast = person(state, true);
    joinQueue(state, id, fast.id);
    const [first, second, third] = others.map(({ id: who }) => who);
    expect(queueOf(state, id)).toEqual([first, fast.id, second, third]);
  });

  it('lets somebody without a pass go between two people with one', () => {
    const { state, id } = quietRide();
    const others = Array.from({ length: 4 }, () => person(state));
    for (const { id: who } of others) joinQueue(state, id, who);
    const fast = [person(state, true), person(state, true)];
    for (const { id: who } of fast) joinQueue(state, id, who);
    const line = queueOf(state, id);
    expect(line.indexOf(fast[1]?.id ?? 0)).toBe(line.indexOf(fast[0]?.id ?? 0) + 2);
    expect(passPlace(state, [])).toBe(0);
  });

  it('makes those who are passed a little less happy, but not others with a pass', () => {
    const { state, id } = quietRide();
    const [first, second] = [person(state), person(state)];
    const paid = person(state, true);
    for (const { id: who } of [first, second]) joinQueue(state, id, who);
    joinQueue(state, id, paid.id);
    expect(first.happiness).toBe(60);
    expect(second.happiness).toBeCloseTo(60 + FAST_PASS.overtaken);
    expect(second.thoughts.map(({ kind }) => kind)).toContain('overtaken');
    expect(paid.happiness).toBe(60);
  });

  it('keeps a space between everybody after somebody has come in', () => {
    const { state, id } = quietRide();
    for (let count = 0; count < 5; count++) joinQueue(state, id, person(state).id);
    joinQueue(state, id, person(state, true).id);
    const places = (state.attractions[id]?.queue ?? []).map(({ at: place }) => place);
    expect(places).toEqual([...places].sort((a, b) => a - b));
  });
});

it('earns money in a busy park, and the report says so', () => {
  const state = busyPark();
  send(state, { type: 'setFastPass', price: FAST_PASS.usualPrice });
  run(state, 200);
  expect(state.report.at(-1)?.totals.passes).toBeGreaterThan(0);
  expect(state.report.at(-1)?.totals.passes).toBe(state.fastPass.sold * FAST_PASS.usualPrice);
  expect(state.visitors.some(({ fastPass }) => fastPass)).toBe(true);
});
