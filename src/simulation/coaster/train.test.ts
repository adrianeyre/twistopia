import { describe, expect, it } from 'vitest';
import { blueprint } from '../content/catalogue.ts';
import { at, build, newPark } from '../testing/parks.ts';
import { findObject } from '../state.ts';
import { dot, length, normalise, scale, subtract } from '../vector.ts';
import type { Vector } from '../vector.ts';
import { COASTER_STYLES } from './styles.ts';
import { frameAt, frameFrom } from './track.ts';
import type { Track } from './track.ts';
import {
  GRAVITY,
  carDistance,
  createTrain,
  dispatchTrain,
  gForcesAt,
  placeTrain,
  stepTrain,
} from './train.ts';
import type { TrainDesign, TrainState } from './train.ts';
import { circuitOf } from './validation.ts';

const DT = 1 / 60;
const TEST_TRAIN = COASTER_STYLES.wooden.train;
const FRICTIONLESS: TrainDesign = { ...TEST_TRAIN, rollingFriction: 0, airResistance: 0 };

function timberFang(): Track {
  const state = newPark();
  const id = build(state, { kind: 'blueprint', definition: 'timber-fang' }, at(34, 16));
  const coaster = findObject(state, id);
  const track = coaster?.kind === 'coaster' ? circuitOf(coaster) : undefined;
  if (!track) throw new Error('Timber Fang is not a closed circuit');
  return track;
}
const TEST_CIRCUIT = timberFang();

/** A level circle with one hill on its far side, and no lift, brakes or station in reach. */
function hillTrack(hillHeight: number): Track {
  const place = (share: number): Vector => {
    const angle = share * Math.PI * 2;
    const hill = Math.max(0, Math.cos(angle - Math.PI)) ** 4 * hillHeight;
    return { x: Math.cos(angle) * 70, y: 2 + hill, z: Math.sin(angle) * 70 };
  };
  // Measure the curve, then place frames at equal distances along it.
  const samples = Array.from({ length: 40_000 }, (_, index) => place(index / 40_000));
  const total = samples.reduce(
    (sum, point, index) => sum + length(subtract(samples[(index + 1) % 40_000] as Vector, point)),
    0,
  );
  const count = Math.round(total / 0.25);
  const points: Vector[] = [];
  let travelled = 0;
  samples.forEach((point, index) => {
    if (travelled >= (points.length * total) / count && points.length < count) points.push(point);
    travelled += length(subtract(samples[(index + 1) % 40_000] as Vector, point));
  });
  const step = total / count;
  const near = (index: number) => points[(index + count) % count] as Vector;
  const frames = points.map((point, index) => {
    const [before, after] = [near(index - 4), near(index + 4)];
    const forward = normalise(subtract(after, before));
    const bend = scale(
      subtract(subtract(after, point), subtract(point, before)),
      1 / (4 * step) ** 2,
    );
    // Only the part across the track counts as bending.
    return frameFrom(point, forward, 0, subtract(bend, scale(forward, dot(bend, forward))));
  });
  const nowhere = { from: -2, to: -1 };
  const station = { ...nowhere, stopAt: -1 };
  return { length: total, frames, station, lifts: [], brakes: [], launches: [] };
}

function energy(track: Track, design: TrainDesign, train: TrainState): number {
  let height = 0;
  for (let car = 0; car < design.cars; car++) {
    height += frameAt(track, carDistance(track, design, train.distance, car)).position.y;
  }
  return train.speed ** 2 / 2 + (GRAVITY * height) / design.cars;
}

function run(track: Track, design: TrainDesign, start: TrainState, seconds: number): TrainState[] {
  const states = [start];
  for (let step = 0; step < seconds / DT; step++) {
    states.push(stepTrain(track, design, states.at(-1) as TrainState, DT));
  }
  return states;
}

describe('energy', () => {
  const track = hillTrack(12);

  it('is kept when there is no friction', () => {
    const states = run(track, FRICTIONLESS, placeTrain(track, FRICTIONLESS, 0, 18), 120);
    const start = energy(track, FRICTIONLESS, states[0] as TrainState);
    for (const state of states) {
      expect(Math.abs(energy(track, FRICTIONLESS, state) / start - 1)).toBeLessThan(0.01);
    }
  });

  it('is only ever lost without a lift, so the train gains no speed overall', () => {
    const states = run(track, TEST_TRAIN, placeTrain(track, TEST_TRAIN, 0, 18), 60);
    const energies = states.map((state) => energy(track, TEST_TRAIN, state));
    energies.forEach((value, index) => {
      expect(value).toBeLessThanOrEqual((energies[index - 1] ?? value) + 0.02);
    });
    expect(energies.at(-1)).toBeLessThan((energies[0] ?? 0) * 0.8);
  });

  it('is added by a lift', () => {
    const lifted: Track = { ...track, lifts: [{ from: 0, to: track.length, speed: 5 }] };
    const states = run(lifted, TEST_TRAIN, placeTrain(lifted, TEST_TRAIN, 100, 0), 20);
    expect(states.at(-1)?.speed).toBeGreaterThanOrEqual(5);
    expect(energy(lifted, TEST_TRAIN, states.at(-1) as TrainState)).toBeGreaterThan(
      energy(lifted, TEST_TRAIN, states[0] as TrainState),
    );
  });
});

describe('friction', () => {
  it('slows a train on level track to a stop, and keeps it there', () => {
    const level = hillTrack(0);
    const states = run(level, TEST_TRAIN, placeTrain(level, TEST_TRAIN, 0, 8), 90);
    states.forEach((state, index) => {
      expect(state.speed).toBeLessThanOrEqual((states[index - 1] ?? state).speed);
      expect(state.speed).toBeGreaterThanOrEqual(0);
    });
    expect(states.at(-1)).toMatchObject({ speed: 0, stalled: true });
  });

  it('slows a fast train more than a slow one, because of the air', () => {
    const level = hillTrack(0);
    const loss = (speed: number) =>
      speed - stepTrain(level, TEST_TRAIN, placeTrain(level, TEST_TRAIN, 0, speed), DT).speed;
    expect(loss(25)).toBeGreaterThan(loss(5));
  });
});

describe('a train without enough speed for a hill', () => {
  it('rolls back, never passes the top, and comes to rest', () => {
    const track = hillTrack(12);
    const top = track.length / 2;
    const states = run(track, TEST_TRAIN, placeTrain(track, TEST_TRAIN, 60, 9), 400);
    expect(Math.min(...states.map((state) => state.speed))).toBeLessThan(-1);
    const last = states.at(-1) as TrainState;
    expect(last).toMatchObject({ speed: 0, stalled: true, lapsCompleted: 0 });
    expect(Math.max(...states.slice(0, 600).map((state) => state.distance))).toBeLessThan(top);
  });

  it('is held by the ratchet if it stops on a lift', () => {
    const states = run(TEST_CIRCUIT, TEST_TRAIN, placeTrain(TEST_CIRCUIT, TEST_TRAIN, 70, 0), 1);
    states.forEach((state) => expect(state.speed).toBeGreaterThanOrEqual(0));
    expect(states.at(-1)?.distance).toBeGreaterThan(70);
  });
});

describe('G-forces', () => {
  const level = frameAt(hillTrack(0), 0);

  it('are 1 G straight down when standing still on level track', () => {
    const { vertical, sideways, forward } = gForcesAt(level, 0, 0);
    expect(vertical).toBeCloseTo(1, 5);
    expect(sideways).toBeCloseTo(0, 5);
    expect(forward).toBeCloseTo(0, 5);
  });

  it('match v²/r sideways on a flat curve, and the acceleration forwards', () => {
    // The oval runs from +X towards +Z, which is a right-hand turn of about 70 m radius.
    const { sideways, forward } = gForcesAt(level, 20, GRAVITY / 2);
    expect(sideways).toBeCloseTo(20 ** 2 / 70 / GRAVITY, 1);
    expect(forward).toBeCloseTo(0.5, 5);
  });
});

describe('Timber Fang', () => {
  const laps: TrainState[] = [];
  let train = createTrain(TEST_CIRCUIT, TEST_TRAIN);
  for (let lap = 0; lap < 3; lap++) {
    train = dispatchTrain(train);
    for (let step = 0; step < 60 * 120 && train.phase === 'running'; step++) {
      train = stepTrain(TEST_CIRCUIT, TEST_TRAIN, train, DT);
      laps.push(train);
    }
  }

  it('is completed three times, each ending parked at the same place in the station', () => {
    const stops = laps.filter((state) => state.phase === 'parked');
    expect(stops.map((state) => state.lapsCompleted)).toEqual([1, 2, 3]);
    for (const stop of stops) {
      expect(stop.distance).toBe(TEST_CIRCUIT.station.stopAt);
      expect(stop.speed).toBe(0);
    }
    expect(laps.some((state) => state.stalled)).toBe(false);
  });

  it('never jumps: the train moves only as far as its speed allows', () => {
    laps.forEach((state, index) => {
      const before = laps[index - 1];
      if (!before) return;
      const moved = (state.distance - before.distance + TEST_CIRCUIT.length) % TEST_CIRCUIT.length;
      expect(moved).toBeLessThanOrEqual(Math.max(state.speed, before.speed) * DT + 0.03);
    });
  });

  it('keeps every car on the track and evenly spaced over curves and hills', () => {
    for (let distance = 0; distance < TEST_CIRCUIT.length; distance += 0.5) {
      for (let car = 1; car < TEST_TRAIN.cars; car++) {
        const ahead = frameAt(
          TEST_CIRCUIT,
          carDistance(TEST_CIRCUIT, TEST_TRAIN, distance, car - 1),
        );
        const behind = frameAt(TEST_CIRCUIT, carDistance(TEST_CIRCUIT, TEST_TRAIN, distance, car));
        const gap = length(subtract(ahead.position, behind.position));
        expect(Math.abs(gap - TEST_TRAIN.carSpacing)).toBeLessThan(0.05);
      }
    }
  });

  it('gives G-forces for every car at every step, within safe limits', () => {
    for (const { gForces } of laps) {
      expect(gForces).toHaveLength(TEST_TRAIN.cars);
      for (const { vertical, sideways, forward } of gForces) {
        expect(vertical).toBeGreaterThan(-0.8);
        expect(vertical).toBeLessThan(4);
        expect(Math.abs(sideways)).toBeLessThan(1.75);
        expect(Math.abs(forward)).toBeLessThan(1);
      }
    }
  });

  it('leaves a safe gap wherever the track crosses itself', () => {
    const { frames, length: total } = TEST_CIRCUIT;
    const spacing = total / frames.length;
    const places = frames.filter((_, index) => index % 4 === 0);
    places.forEach((a, first) => {
      places.slice(first).forEach((b, apart) => {
        const along = apart * 4 * spacing;
        if (Math.min(along, total - along) < 25) return;
        expect(length(subtract(a.position, b.position))).toBeGreaterThan(3);
      });
    });
  });

  it('stays above the ground', () => {
    for (const { position } of TEST_CIRCUIT.frames) expect(position.y).toBeGreaterThan(0.6);
  });

  it('is named in the build menu with its own stats', () => {
    expect(blueprint('timber-fang')).toMatchObject({ name: 'Timber Fang', capacity: 20 });
  });
});
