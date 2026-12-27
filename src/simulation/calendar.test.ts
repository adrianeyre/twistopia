import { describe, expect, it } from 'vitest';
import { STEPS_PER_MONTH, dateAt, formatDate, isNewDay } from './calendar.ts';
import { SimulationRunner } from './runner.ts';
import { busyPark, newPark } from './testing/parks.ts';

describe('the calendar', () => {
  it('begins on 1 March in year 1', () => {
    expect(formatDate(dateAt(0))).toBe('1 March, year 1');
  });

  it('changes month, then year', () => {
    expect(formatDate(dateAt(STEPS_PER_MONTH - 1))).toBe('31 March, year 1');
    expect(formatDate(dateAt(STEPS_PER_MONTH))).toBe('1 April, year 1');
    expect(formatDate(dateAt(STEPS_PER_MONTH * 10 - 1))).toBe('31 December, year 1');
    expect(formatDate(dateAt(STEPS_PER_MONTH * 10))).toBe('1 January, year 2');
    expect(formatDate(dateAt(STEPS_PER_MONTH * 12 - 1))).toBe('28 February, year 2');
  });

  it('starts each day once', () => {
    const days = Array.from({ length: STEPS_PER_MONTH }, (_, step) => step + 1).filter(isNewDay);
    expect(days).toHaveLength(31);
  });
});

describe('speed', () => {
  it.each([
    ['paused', 0],
    ['normal', 60],
    ['fast', 180],
    ['very fast', 480],
  ] as const)('%s takes %i fixed steps a second', (speed, steps) => {
    const runner = new SimulationRunner(newPark());
    runner.send({ type: 'setSpeed', speed });
    let taken = 0;
    for (let call = 0; call < 60; call++) taken += runner.advance(1 / 60);
    expect(taken).toBe(steps);
  });

  it('does not change what happens, only how soon', () => {
    const [slow, quick] = [new SimulationRunner(busyPark()), new SimulationRunner(busyPark())];
    quick.send({ type: 'setSpeed', speed: 'very fast' });
    for (let call = 0; call < 60 * 40; call++) slow.advance(1 / 60);
    for (let call = 0; call < 60 * 5; call++) quick.advance(1 / 60);
    slow.send({ type: 'setSpeed', speed: 'very fast' });
    expect(slow.state.step).toBe(2_400);
    expect(quick.state).toEqual(slow.state);
  });

  it('paused stops Visitors, Rides and money, but building still works', () => {
    const runner = new SimulationRunner(busyPark());
    for (let call = 0; call < 60 * 60; call++) runner.advance(1 / 60);
    runner.send({ type: 'setSpeed', speed: 'paused' });
    const before = structuredClone(runner.state);
    for (let call = 0; call < 600; call++) runner.advance(1 / 60);
    expect(runner.state).toEqual(before);

    const spot = { x: 2, z: 2, level: 0, rotation: 0 } as const;
    const item = { kind: 'scenery', definition: 'oak-tree' } as const;
    expect(runner.send({ type: 'place', item, spot })).toBeUndefined();
    expect(runner.state.objects).toHaveLength(before.objects.length + 1);
    expect(runner.state.step).toBe(before.step);
  });

  it('does not race to catch up after a long pause', () => {
    expect(new SimulationRunner(newPark()).advance(3_600)).toBe(15);
  });
});
