import { describe, expect, it } from 'vitest';
import { darknessAt, formatHour, hourAt, skyShareAt } from './daylight.ts';
import { STEPS_PER_MONTH } from './calendar.ts';
import type { ParkState } from './state.ts';
import {
  at,
  build,
  busyPark,
  connect,
  newPark,
  passTest,
  run,
  runUntil,
  send,
} from './testing/parks.ts';
import { WEATHER_SETTINGS, weatherNow } from './weather.ts';
import type { WeatherKind } from './weather.ts';

/** Keeps the same weather for the whole test. */
const always = (state: ParkState, kind: WeatherKind) => {
  state.weather = Array.from({ length: 4 }, () => ({ kind, until: Infinity }));
  return state;
};

describe('weather', () => {
  it('changes between all three kinds, with a forecast that comes true', () => {
    const state = newPark();
    const seen = new Set<WeatherKind>();
    run(state, 1);
    for (let change = 0; change < 12; change++) {
      expect(state.weather).toHaveLength(WEATHER_SETTINGS.forecast + 1);
      const [now, next] = state.weather;
      if (!now || !next) throw new Error('There is no forecast');
      seen.add(now.kind);
      expect(runUntil(state, () => state.step >= now.until, 200)).toBe(true);
      expect(weatherNow(state)).toBe(next.kind);
    }
    expect([...seen].sort()).toEqual(['cloudy', 'rainy', 'sunny']);
  });

  it('comes from the park seed, so it can be repeated', () => {
    const [a, b, c] = [newPark(1), newPark(1), newPark(2)];
    for (const state of [a, b, c]) run(state, 200);
    expect(a.weather).toEqual(b.weather);
    expect(a.weather).not.toEqual(c.weather);
  });

  it('puts people off Coasters when it rains', () => {
    const riders = (kind: WeatherKind) => {
      const state = always(busyPark(), kind);
      const id = build(state, { kind: 'blueprint', definition: 'timber-fang' }, at(34, 16));
      passTest(state, id);
      connect(state, id);
      send(state, { type: 'setOpen', id, open: true });
      // The same crowd for both, so only their choices differ.
      let chose = 0;
      const seen = new Map<number, string>();
      for (let second = 0; second < 400; second++) {
        run(state, 1);
        for (const { id: who, goal } of state.visitors) {
          const now = goal.kind === 'attraction' ? String(goal.id) : goal.kind;
          if (now === String(id) && seen.get(who) !== now) chose++;
          seen.set(who, now);
        }
      }
      return chose / state.nextVisitor;
    };
    expect(riders('rainy')).toBeLessThan(riders('sunny') * 0.6);
  });

  it('sells more ice cream in the sun', () => {
    const soldBy = (kind: WeatherKind, seed: number) => {
      const state = always(busyPark(seed), kind);
      // A small crowd, so that the Stall never has more customers than it can serve.
      for (const id of [1, 2]) send(state, { type: 'setOpen', id, open: false });
      send(state, { type: 'setStock', id: 4, stock: 200 });
      send(state, { type: 'restock', id: 4 });
      run(state, 500);
      return state.stalls[4]?.sold ?? 0;
    };
    const sold = (kind: WeatherKind) => soldBy(kind, 1) + soldBy(kind, 2);
    const [sunny, cloudy, rainy] = [sold('sunny'), sold('cloudy'), sold('rainy')];
    expect(sunny).toBeGreaterThan(cloudy);
    expect(cloudy).toBeGreaterThan(rainy);
  });
});

describe('the time of day', () => {
  it('starts in the morning, and goes round once a month', () => {
    expect(formatHour(0)).toBe('09:00');
    expect(darknessAt(0)).toBe(0);
    expect(hourAt(STEPS_PER_MONTH)).toBeCloseTo(hourAt(0));
    const night = Array.from({ length: 200 }, (_, index) => (index / 200) * STEPS_PER_MONTH);
    expect(Math.max(...night.map(darknessAt))).toBe(1);
  });

  it('changes the light smoothly', () => {
    for (let step = 0; step < STEPS_PER_MONTH; step += 6) {
      // Over a tenth of a second, so there is no flicker at any speed of the game.
      expect(Math.abs(darknessAt(step + 6) - darknessAt(step))).toBeLessThan(0.02);
      const { share } = skyShareAt(step);
      expect(share).toBeGreaterThanOrEqual(0);
      expect(share).toBeLessThanOrEqual(1);
    }
  });
});
