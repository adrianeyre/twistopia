import { describe, expect, it } from 'vitest';
import { STEPS_PER_MONTH } from './calendar.ts';
import { sceneryDefinition } from './content/catalogue.ts';
import { hourAt } from './daylight.ts';
import { FIREWORKS, displayCost } from './fireworks.ts';
import type { ParkState } from './state.ts';
import { at, build, busyPark, newCareer, run, runUntil, send } from './testing/parks.ts';

const COST = sceneryDefinition('firework-battery').fireworks?.cost ?? 0;

/** A busy park late in the evening, just before a display would begin. */
function evening(withBattery = true): ParkState {
  const state = busyPark();
  if (withBattery) build(state, { kind: 'scenery', definition: 'firework-battery' }, at(20, 48));
  runUntil(state, () => hourAt(state.step) >= FIREWORKS.begins - 0.1, 400);
  return state;
}
const spent = (state: ParkState) => state.report.at(-1)?.totals.shows ?? 0;

describe('fireworks', () => {
  it('go up at night, are paid for once, and end', () => {
    const state = evening();
    expect(state.fireworks.until).toBeNull();
    run(state, 5);
    expect(state.fireworks.until).not.toBeNull();
    expect(spent(state)).toBe(-COST);
    const seconds = ((FIREWORKS.hours / 24) * STEPS_PER_MONTH) / 60;
    run(state, seconds);
    expect(state.fireworks.until).toBeNull();
  });

  it('make people nearby happier', () => {
    const [lit, dark] = [evening(), evening()];
    send(dark, { type: 'setFireworks', nightly: false });
    for (const state of [lit, dark]) run(state, 25);
    const happiness = ({ visitors }: ParkState) =>
      visitors.reduce((sum, visitor) => sum + visitor.happiness, 0) / visitors.length;
    expect(dark.fireworks.until).toBeNull();
    expect(spent(dark)).toBe(0);
    expect(happiness(lit)).toBeGreaterThan(happiness(dark) + 2);
    expect(
      lit.visitors.some(({ thoughts }) => thoughts.some(({ kind }) => kind === 'fireworks')),
    ).toBe(true);
  });

  it('need a Firework Battery and an open park', () => {
    const none = evening(false);
    run(none, 5);
    expect(none.fireworks.until).toBeNull();
    const closed = evening();
    send(closed, { type: 'setParkOpen', open: false });
    run(closed, 5);
    expect(closed.fireworks.until).toBeNull();
  });

  it('do not go up when the park cannot pay', () => {
    const state = newCareer();
    build(state, { kind: 'scenery', definition: 'firework-battery' }, at(20, 48));
    send(state, { type: 'setParkOpen', open: true });
    runUntil(state, () => hourAt(state.step) >= FIREWORKS.begins - 0.01, 400);
    state.money = displayCost(state) - 1;
    runUntil(state, () => hourAt(state.step) >= FIREWORKS.begins + 0.1, 400);
    expect(state.fireworks.until).toBeNull();
    expect(state.news.at(-1)?.text).toContain('no fireworks');
  });

  it('stop when the last battery goes', () => {
    const state = evening();
    run(state, 5);
    const battery = state.objects.find((object) => object.kind === 'scenery');
    send(state, { type: 'delete', id: battery?.id ?? 0 });
    run(state, 1);
    expect(state.fireworks.until).toBeNull();
  });
});
