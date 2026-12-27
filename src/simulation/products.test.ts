import { describe, expect, it } from 'vitest';
import { STALLS, stallDefinition } from './content/catalogue.ts';
import { tileKey } from './grid.ts';
import { deserialise, serialise } from './save.ts';
import type { ParkState } from './state.ts';
import { at, build, lineOf, newPark, run, runUntil, send } from './testing/parks.ts';
import { placeOnTile } from './visitors/crowd.ts';
import type { Needs } from './visitors/needs.ts';
import type { Visitor } from './visitors/visitor.ts';
import { createVisitor } from './visitors/visitors.ts';

const NEW_STALLS = STALLS.map(({ id }) => id).filter(
  (id) => !['burger-stall', 'drinks-stall', 'ice-cream-stall'].includes(id),
);

const SELL_IN_RAIN = new Set(['coffee-stall', 'tea-stall', 'umbrella-stall']);

/** A step that no test reaches. Infinity cannot be saved. */
const FAR_OFF = 1e9;

/** One Stall beside a straight path. */
function parkWith(definition: string): { state: ParkState; id: number } {
  const state = newPark(5);
  send(state, { type: 'layPath', kind: 'path', level: 0, tiles: lineOf([32, 57], [32, 44]) });
  const id = build(state, { kind: 'stall', definition }, at(31, 52, 1));
  state.open = true;
  state.entryPrice = 10_000;
  return { state, id };
}

function arrive(state: ParkState, needs: Partial<Needs> = {}): Visitor {
  const visitor = createVisitor(state);
  const tile = tileKey({ x: 32, z: 50 });
  Object.assign(visitor, placeOnTile(state, visitor.id, tile), {
    activity: 'walking',
    route: [],
    tile,
    previous: tile,
    goHomeAt: FAR_OFF,
    money: 20_000,
    happiness: 80,
  });
  Object.assign(visitor.needs, { hunger: 0, thirst: 0, tiredness: 0, nausea: 0, toilet: 0 }, needs);
  return visitor;
}

const setWeather = (state: ParkState, kind: 'sunny' | 'rainy') => {
  state.weather = Array.from({ length: 4 }, () => ({ kind, until: FAR_OFF }));
};

describe('the Stalls after the first three', () => {
  it('has seventeen, with a different model for each Stall and each product', () => {
    expect(NEW_STALLS).toHaveLength(17);
    const models = STALLS.flatMap(({ model, product }) => [model, product.model]);
    expect(new Set(models).size).toBe(models.length);
  });

  it.each(NEW_STALLS)('%s sells to Visitors who want what it has', (definition) => {
    const { state, id } = parkWith(definition);
    setWeather(state, SELL_IN_RAIN.has(definition) ? 'rainy' : 'sunny');
    for (let count = 0; count < 25; count++) arrive(state, { hunger: 50, thirst: 50 });
    expect(runUntil(state, () => (state.stalls[id]?.sold ?? 0) >= 3, 240)).toBe(true);
    expect(deserialise(serialise(state))).toEqual(state);
  });
});

describe('food and drink', () => {
  it('changes needs in a different way for each product', () => {
    const effects = STALLS.flatMap(({ product }) =>
      'satisfies' in product ? [JSON.stringify(product.satisfies)] : [],
    );
    expect(effects).toHaveLength(12);
    expect(new Set(effects).size).toBe(12);
  });

  it('brings a tired Visitor to coffee, which wakes them up', () => {
    const { state, id } = parkWith('coffee-stall');
    setWeather(state, 'rainy');
    const visitor = arrive(state, { tiredness: 70 });
    expect(runUntil(state, () => visitor.carrying?.product === 'coffee-stall', 120)).toBe(true);
    expect(visitor.needs.tiredness).toBeLessThan(45);
    expect(state.stalls[id]?.sold).toBe(1);
  });

  it('sells more coffee in the rain, and more slush in the sun', () => {
    const sold = (definition: string, weather: 'sunny' | 'rainy') => {
      const { state, id } = parkWith(definition);
      setWeather(state, weather);
      for (let count = 0; count < 20; count++) arrive(state, { thirst: 15 + count * 2 });
      run(state, 60);
      return state.stalls[id]?.sold ?? 0;
    };
    expect(sold('coffee-stall', 'rainy')).toBeGreaterThan(sold('coffee-stall', 'sunny'));
    expect(sold('slush-stall', 'sunny')).toBeGreaterThan(sold('slush-stall', 'rainy'));
  });
});

describe('games', () => {
  it.each(['hook-a-duck', 'coconut-shy', 'mole-mallet'])(
    'at %s are sometimes won',
    (definition) => {
      const { state, id } = parkWith(definition);
      setWeather(state, 'sunny');
      const players = Array.from({ length: 60 }, () => arrive(state));
      const { product, name } = stallDefinition(definition);
      const winner = () => players.find(({ keeps }) => keeps.arm === definition);
      expect(runUntil(state, () => winner() !== undefined, 400)).toBe(true);
      expect(winner()?.thoughts.some(({ kind, about }) => kind === 'won' && about === name)).toBe(
        true,
      );
      run(state, 500);
      const winners = players.filter(({ keeps }) => keeps.arm === definition);
      const played = players.reduce((total, { games }) => total + games, 0);
      const earned = (key: 'stalls' | 'stock') =>
        state.report.reduce((total, { totals }) => total + totals[key], 0);
      expect(winners.length).toBeGreaterThan(0);
      expect(played).toBeGreaterThan(winners.length);
      expect(state.stalls[id]?.sold).toBe(played);
      // Only prizes leave the shelves, so only prizes cost money.
      const left = state.stalls[id]?.stock ?? 0;
      expect(earned('stock') / -product.cost + product.stock - left).toBe(winners.length);
      expect(earned('stalls')).toBe(played * product.price);
    },
  );
});

describe('balloons, hats and souvenirs', () => {
  it.each([
    ['balloon-stall', 'balloon'],
    ['hat-stall', 'head'],
    ['souvenir-stall', 'arm'],
  ] as const)('from %s stay with some Visitors, who buy only one', (definition, place) => {
    const { state, id } = parkWith(definition);
    setWeather(state, 'sunny');
    const visitors = Array.from({ length: 30 }, () => arrive(state));
    run(state, 400);
    const owners = visitors.filter(({ keeps }) => keeps[place] === definition);
    expect(owners.length).toBeGreaterThan(3);
    expect(owners.length).toBeLessThan(27);
    expect(state.stalls[id]?.sold).toBe(owners.length);
  });

  it('are not bought by somebody who is unhappy or short of money', () => {
    const { state, id } = parkWith('hat-stall');
    for (let count = 0; count < 20; count++) arrive(state).money = 1_000;
    for (let count = 0; count < 20; count++) arrive(state).happiness = 30;
    run(state, 30);
    expect(state.stalls[id]?.sold).toBe(0);
  });

  it('sell umbrella hats in the rain, which stop it from spoiling the day', () => {
    const { state, id } = parkWith('umbrella-stall');
    setWeather(state, 'rainy');
    const crowd = Array.from({ length: 30 }, () => arrive(state));
    run(state, 120);
    expect(state.stalls[id]?.sold).toBeGreaterThan(3);
    const average = (isOwner: boolean) => {
      const some = crowd.filter(({ keeps }) => (keeps.head !== undefined) === isOwner);
      return some.reduce((sum, { happiness }) => sum + happiness, 0) / some.length;
    };
    expect(average(true)).toBeGreaterThan(average(false));
  });

  it('sell mint tea to somebody who feels sick, and it helps', () => {
    const { state } = parkWith('tea-stall');
    setWeather(state, 'rainy');
    const visitor = arrive(state, { nausea: 60, thirst: 40 });
    expect(runUntil(state, () => visitor.carrying?.product === 'tea-stall', 120)).toBe(true);
    expect(visitor.needs.nausea).toBeLessThan(25);
  });
});
