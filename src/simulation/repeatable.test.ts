import { describe, expect, it } from 'vitest';
import type { Command } from './commands.ts';
import { nextRandom } from './random.ts';
import { DamagedSave, deserialise, serialise } from './save.ts';
import type { ParkState } from './state.ts';
import { stepSimulation } from './step.ts';
import { at, build, busyPark, connect, passTest, runUntil, send } from './testing/parks.ts';

const STEPS = 10_000;
const COMMANDS: ReadonlyMap<number, readonly Command[]> = new Map([
  [100, [{ type: 'joinQueue', id: 1, seat: 'front' }]],
  [2_000, [{ type: 'skipRide' }]],
  [2_500, [{ type: 'setPrice', id: 2, price: 100 }]],
  [4_000, [{ type: 'delete', id: 3 }]],
  [4_100, [{ type: 'undo' }]],
  [5_000, [{ type: 'setOpen', id: 1, open: false }]],
]);

function run(state: ParkState, steps = STEPS): ParkState {
  for (let step = 0; step < steps; step++) stepSimulation(state, COMMANDS.get(state.step));
  return state;
}

function fullPark(seed = 42): ParkState {
  const state = busyPark(seed);
  const id = build(state, { kind: 'blueprint', definition: 'timber-fang' }, at(34, 16));
  passTest(state, id);
  connect(state, id);
  send(state, { type: 'setOpen', id, open: true });
  return state;
}

describe('repeatable simulation', () => {
  it('gives identical results for the same start, seed and commands over 10,000 steps', () => {
    const first = run(busyPark());
    expect(run(busyPark())).toEqual(first);
    // The run is only a useful test if something happened in it.
    expect(first.visitors.length).toBeGreaterThan(50);
    const cycles = Object.values(first.attractions).map((attraction) => attraction.cycles);
    expect(Math.max(...cycles)).toBeGreaterThan(5);
  });

  it('gives different results for a different seed', () => {
    expect(run(busyPark(43), 2_000).visitors).not.toEqual(run(busyPark(42), 2_000).visitors);
  });

  it('carries on from a save exactly as if it had never been saved', () => {
    const state = fullPark();
    // Save at a moment when everything is under way, including the Coaster.
    run(state, 3_000);
    expect(runUntil(state, () => state.attractions[7]?.phase === 'running', 300)).toBe(true);
    run(state, 600);
    expect(state.visitors.some(({ activity }) => activity === 'queueing')).toBe(true);
    const loaded = deserialise(JSON.parse(JSON.stringify(serialise(state))));
    expect(loaded).toEqual(state);
    expect(run(loaded, 6_000)).toEqual(run(state, 6_000));
  });

  it('refuses a save that is damaged or from another version', () => {
    const saved = serialise(busyPark());
    const damaged = { ...saved, state: saved.state.replace('"money":', '"m0ney":') };
    expect(() => deserialise(damaged)).toThrow(DamagedSave);
    expect(() => deserialise({ ...saved, state: saved.state.slice(0, 900) })).toThrow(/damaged/);
    expect(() => deserialise({ ...saved, version: 99 })).toThrow(/newer version/);
  });

  it('produces random numbers spread evenly from 0 to 1', () => {
    let state = 7;
    let sum = 0;
    for (let index = 0; index < 10_000; index++) {
      const next = nextRandom(state);
      expect(next.value).toBeGreaterThanOrEqual(0);
      expect(next.value).toBeLessThan(1);
      sum += next.value;
      state = next.state;
    }
    expect(sum / 10_000).toBeCloseTo(0.5, 1);
  });
});
