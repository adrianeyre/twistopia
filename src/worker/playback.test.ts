import { beforeAll, describe, expect, it } from 'vitest';
import { SimulationRunner } from '../simulation/runner.ts';
import { VISITOR, VISITOR_FIELDS, takeSnapshot } from '../simulation/snapshot.ts';
import type { Snapshot } from '../simulation/snapshot.ts';
import type { ParkState } from '../simulation/state.ts';
import { circuitOf } from '../simulation/coaster/validation.ts';
import { findObject } from '../simulation/state.ts';
import {
  at,
  build,
  busyPark,
  connect,
  passTest,
  runUntil,
  send,
} from '../simulation/testing/parks.ts';
import { Playback } from './playback.ts';

const COASTER = 7;
let ready: ParkState;
let trackLength = 0;
const snap = (state: ParkState): Snapshot => takeSnapshot(state, []);

beforeAll(() => {
  ready = busyPark();
  const id = build(ready, { kind: 'blueprint', definition: 'timber-fang' }, at(34, 16));
  passTest(ready, id);
  connect(ready, id);
  send(ready, { type: 'setOpen', id, open: true });
  runUntil(ready, () => ready.attractions[id]?.phase === 'running', 400);
  const coaster = findObject(ready, id);
  trackLength = (coaster?.kind === 'coaster' && circuitOf(coaster)?.length) || 0;
});

describe('playback between snapshots', () => {
  it.each(['normal', 'fast', 'very fast'] as const)(
    'moves trains, Rides and Visitors smoothly at %s speed, even with uneven snapshots',
    (speed) => {
      const runner = new SimulationRunner(structuredClone(ready));
      runner.send({ type: 'setSpeed', speed });
      const rate = { normal: 1, fast: 3, 'very fast': 8 }[speed];
      const playback = new Playback();
      playback.receive(snap(runner.state));
      let previous: { distance: number; speed: number; walked: Map<number, number> } | undefined;
      let moved = 0;
      let waiting = 0;
      for (let frame = 0; frame < 60 * 20; frame++) {
        waiting += 1 / 60;
        // Snapshots come after 1, 2 or 3 frames, in an uneven but repeating pattern.
        if ([0, 1, 4, 6, 7].includes(frame % 10)) {
          runner.advance(waiting);
          waiting = 0;
          playback.receive(snap(runner.state));
        }
        const view = playback.advance(1 / 60);
        const train = view?.train(COASTER, trackLength);
        if (!view || !train) throw new Error('There is nothing to draw');
        const walked = new Map<number, number>();
        for (let row = 0; row < view.visitorCount; row++) {
          const at_ = row * VISITOR_FIELDS;
          walked.set(view.visitors[at_] as number, view.visitors[at_ + VISITOR.walked] as number);
        }
        if (previous && frame > 30) {
          let step = train.distance - previous.distance;
          if (step < -trackLength / 2) step += trackLength;
          // Each frame moves the train by its speed, give or take a little.
          const expected = (((train.speed + previous.speed) / 2) * rate) / 60;
          expect(Math.abs(step - expected)).toBeLessThan(0.07 * rate);
          moved += step;
          for (const [id, metres] of walked) {
            const before = previous.walked.get(id) ?? metres;
            expect(metres).toBeGreaterThanOrEqual(before - 1e-3);
            expect(metres - before).toBeLessThan(0.06 * rate);
          }
        }
        previous = { ...train, walked };
      }
      expect(moved).toBeGreaterThan(40);
    },
  );

  it('stops exactly where the park stops when it is paused', () => {
    const runner = new SimulationRunner(structuredClone(ready));
    const playback = new Playback();
    for (let frame = 0; frame < 60; frame++) {
      runner.advance(1 / 60);
      playback.receive(snap(runner.state));
      playback.advance(1 / 60);
    }
    runner.send({ type: 'setSpeed', speed: 'paused' });
    playback.receive(snap(runner.state));
    let last = playback.advance(1 / 60)?.step ?? 0;
    for (let frame = 0; frame < 30; frame++) {
      const step = playback.advance(1 / 60)?.step ?? 0;
      expect(step).toBeGreaterThanOrEqual(last);
      last = step;
    }
    expect(last).toBe(runner.state.step);
  });

  it('jumps to the present after a long gap instead of replaying it', () => {
    const runner = new SimulationRunner(structuredClone(ready));
    const playback = new Playback();
    playback.receive(snap(runner.state));
    playback.advance(1 / 60);
    for (let step = 0; step < 300; step++) runner.advance(1 / 60);
    playback.receive(snap(runner.state));
    expect(playback.advance(1 / 60)?.step).toBeGreaterThan(runner.state.step - 10);
  });

  it('draws nothing before the first snapshot', () => {
    expect(new Playback().advance(1 / 60)).toBeUndefined();
  });
});
