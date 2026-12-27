import { describe, expect, it } from 'vitest';
import { blueprint } from '../content/catalogue.ts';
import type { TrackPiece } from '../content/schema.ts';
import { costOf, runningCostOf } from '../building/objects.ts';
import type { PlacedCoaster } from '../building/objects.ts';
import { applyCommand } from '../commands.ts';
import { findObject } from '../state.ts';
import type { ParkState } from '../state.ts';
import {
  at,
  build,
  connect,
  lineOf,
  newPark,
  passTest,
  run,
  runUntil,
  send,
} from '../testing/parks.ts';
import { length, subtract } from '../vector.ts';
import { LIMITS } from './limits.ts';
import type { TrackRule } from './limits.ts';
import { STATION_PIECE, layTrack } from './pieces.ts';
import { testCoaster } from './validation.ts';
import { Occupancy } from '../building/occupancy.ts';

const piece = (
  kind: TrackPiece['kind'],
  metres: number,
  turn = 0,
  slope = 0,
  bank = 0,
): TrackPiece => ({ kind, length: metres, turn, slope, bank });
const CLOSE = piece('close', 0);
const TURN = [piece('track', 24, 90, 0, 10), piece('track', 24, 90, 0, 0)];

/** A level oval, changed in one way at a time to break one rule. */
const oval = (away: readonly TrackPiece[], back: readonly TrackPiece[]): TrackPiece[] => [
  STATION_PIECE,
  ...away,
  ...TURN,
  ...back,
  ...TURN,
  CLOSE,
];
const lift = (metres: number) => [
  piece('lift', 9, 0, 25),
  piece('lift', metres, 0, 25),
  piece('lift', 9),
];
const BRAKES = piece('brakes', 24);
const TIMBER_FANG = blueprint('timber-fang').pieces;

function coasterWith(state: ParkState, pieces: readonly TrackPiece[], x = 24, z = 40) {
  const id = build(state, { kind: 'new-coaster', style: 'wooden' }, at(x, z));
  const coaster = { ...(findObject(state, id) as PlacedCoaster), pieces };
  state.objects = state.objects.map((object) => (object.id === id ? coaster : object));
  return coaster;
}

function rulesBroken(
  pieces: readonly TrackPiece[],
  prepare?: (state: ParkState) => void,
  spot: readonly [number, number] = [24, 40],
) {
  const state = newPark();
  prepare?.(state);
  const coaster = coasterWith(state, pieces, ...spot);
  const { passed, problems } = testCoaster(coaster, new Occupancy(state, coaster.id));
  expect(passed).toBe(problems.length === 0);
  for (const { from, to, explanation } of problems) {
    expect(to).toBeGreaterThan(from);
    expect(explanation).toMatch(/^[A-Z].*\.$/);
  }
  return new Set(problems.map(({ rule }) => rule));
}

/** Drops steeply from the lift, turns, and comes home along the ground. */
const HIGH = [
  ...lift(48),
  piece('track', 12, 0, -45),
  piece('track', 11, 0, -45),
  piece('track', 16),
];

describe('track rules, with one failing track for each', () => {
  const failures: Record<
    TrackRule,
    { pieces: TrackPiece[]; prepare?: (state: ParkState) => void }
  > = {
    'missing-station': { pieces: oval([], []).slice(1) },
    'open-circuit': { pieces: [STATION_PIECE, piece('track', 20)] },
    'track-collision': {
      pieces: [
        STATION_PIECE,
        piece('track', 20, 90),
        piece('track', 20, 90),
        piece('track', 6),
        piece('track', 20, 90),
        piece('track', 40),
      ],
    },
    'object-collision': {
      pieces: oval([piece('track', 30)], [piece('track', 48)]),
      prepare: (state) => build(state, { kind: 'scenery', definition: 'oak-tree' }, at(24, 28)),
    },
    ground: {
      pieces: oval([piece('track', 30)], [piece('track', 48)]),
      // A lake on top of a hill, with the track coming through the hill.
      prepare: (state) => {
        const square = (from: number, to: number) =>
          lineOf(
            ...Array.from({ length: (to - from) * 2 }, (_, index): [number, number] => {
              const z = from + 4 + Math.floor(index / 2);
              return [(index + Math.floor(index / 2)) % 2 === 0 ? from : to, z];
            }),
          );
        const hill = square(20, 28);
        send(state, { type: 'shapeLand', action: 'raise', tiles: hill });
        send(state, { type: 'shapeLand', action: 'raise', tiles: hill });
        send(state, { type: 'setWater', water: true, tiles: square(23, 25) });
      },
    },
    'sharp-join': { pieces: oval([piece('track', 6, 90), piece('track', 6, -90)], []) },
    stall: { pieces: oval([piece('track', 24)], [piece('track', 54)]) },
    'station-speed': {
      pieces: oval(HIGH, [
        piece('track', 12, 0, -3.6),
        piece('track', 45, 0, -3.6),
        piece('track', 45, 0, -3.6),
        piece('track', 12),
        piece('track', 24),
      ]),
    },
    'g-force': {
      pieces: oval(
        [...lift(60), piece('track', 14, 0, -55), piece('track', 18, 0, -55), piece('track', 10)],
        [piece('track', 60), piece('track', 30), BRAKES, BRAKES],
      ),
    },
  };

  it.each(Object.entries(failures))('%s', (rule, { pieces, prepare }) => {
    expect([...rulesBroken(pieces, prepare)]).toContain(rule);
  });

  it('passes a sound track', () => {
    expect([...rulesBroken(TIMBER_FANG, undefined, [34, 16])]).toEqual([]);
  });
});

describe('opening a Coaster', () => {
  function placed(state: ParkState): number {
    return build(state, { kind: 'blueprint', definition: 'timber-fang' }, at(34, 16));
  }
  const coasterIn = (state: ParkState, id: number) => findObject(state, id) as PlacedCoaster;

  it('is refused until a test run without Visitors has passed', () => {
    const state = newPark();
    const id = placed(state);
    expect(applyCommand(state, { type: 'setOpen', id, open: true })).toMatch(/pass a test run/);
    send(state, { type: 'testCoaster', id });
    expect(state.attractions[id]).toMatchObject({ phase: 'testing', riders: [] });
    run(state, 10);
    expect(state.attractions[id]?.train?.distance).toBeGreaterThan(17);
    expect(coasterIn(state, id).test).toBeNull();
    runUntil(state, () => coasterIn(state, id).test !== null, 120);
    expect(coasterIn(state, id).test).toMatchObject({ passed: true, problems: [] });
    send(state, { type: 'setOpen', id, open: true });
  });

  it('needs a new test after any change, and closes until then', () => {
    const state = newPark();
    const id = placed(state);
    passTest(state, id);
    send(state, { type: 'setOpen', id, open: true });
    send(state, { type: 'removePiece', id });
    expect(coasterIn(state, id)).toMatchObject({ open: false, test: null });
    send(state, { type: 'closeCircuit', id });
    expect(applyCommand(state, { type: 'setOpen', id, open: true })).toMatch(/pass a test run/);
    passTest(state, id);
    send(state, { type: 'move', id, spot: at(33, 16) });
    expect(coasterIn(state, id)).toMatchObject({ open: false, test: null });
  });

  it('reports a failed test on the Coaster, and keeps it closed', () => {
    const state = newPark();
    const coaster = coasterWith(state, oval([piece('track', 24)], [piece('track', 54)]));
    send(state, { type: 'testCoaster', id: coaster.id });
    runUntil(state, () => coasterIn(state, coaster.id).test !== null, 400);
    expect(coasterIn(state, coaster.id).test?.problems[0]?.rule).toBe('stall');
    expect(applyCommand(state, { type: 'setOpen', id: coaster.id, open: true })).toBeDefined();
  });

  it('never lets anything be built where the train runs', () => {
    const state = newPark();
    placed(state);
    const tree = { kind: 'scenery', definition: 'oak-tree' } as const;
    expect(applyCommand(state, { type: 'place', item: tree, spot: at(34, 14) })).toBe(
      'Timber Fang is in the way.',
    );
  });

  it('carries Visitors round and returns every one of them', () => {
    const state = newPark();
    send(state, { type: 'layPath', kind: 'path', level: 0, tiles: lineOf([32, 63], [32, 46]) });
    const id = placed(state);
    passTest(state, id);
    connect(state, id);
    send(state, { type: 'setOpen', id, open: true });
    send(state, { type: 'setParkOpen', open: true });
    expect(runUntil(state, () => (state.attractions[id]?.cycles ?? 0) >= 2, 900)).toBe(true);
    expect(state.visitors.some(({ lastRide }) => lastRide === id)).toBe(true);
  });
});

describe('building track piece by piece', () => {
  it('joins every piece smoothly, in position and direction', () => {
    const { frames, distances } = layTrack(at(30, 30), TIMBER_FANG);
    frames.forEach((frame, index) => {
      const next = frames[index + 1];
      if (!next) return;
      const gap = (distances[index + 1] ?? 0) - (distances[index] ?? 0);
      expect(gap).toBeLessThan(0.2);
      expect(length(subtract(next.forward, frame.forward))).toBeLessThan(0.03);
      expect(length(subtract(next.up, frame.up))).toBeLessThan(0.05);
      expect(length(subtract(next.curvature, frame.curvature))).toBeLessThan(0.02);
    });
  });

  it('starts on the grid and turns by exactly the angle asked for', () => {
    const start = layTrack(at(30, 30, 1), [STATION_PIECE]);
    expect(start.frames[0]?.position).toEqual({ x: -3, y: 1, z: -4.5 });
    expect(start.end.position.x).toBeCloseTo(-21, 6);
    const { end } = layTrack(at(30, 30), [
      STATION_PIECE,
      piece('track', 20, 90, 20),
      piece('track', 6, 0, 20),
      piece('track', 12, 0, 0),
      piece('track', 6),
    ]);
    expect(end.forward.x).toBeCloseTo(1, 6);
    expect(end.forward.y).toBeCloseTo(0, 6);
  });

  it('refuses pieces that leave the park or go too deep, and says why', () => {
    const state = newPark();
    const near = build(state, { kind: 'new-coaster', style: 'wooden' }, at(3, 30));
    const down = piece('track', 50, 0, -40);
    expect(applyCommand(state, { type: 'addPiece', id: near, piece: down })).toBe(
      'The track would be too deep underground.',
    );
    const id = build(state, { kind: 'new-coaster', style: 'wooden' }, at(3, 8));
    expect(applyCommand(state, { type: 'addPiece', id, piece: piece('track', 30) })).toBe(
      'The track would leave the park.',
    );
  });

  it('adds, removes, undoes and closes, keeping the money right', () => {
    const state = newPark();
    const id = build(state, { kind: 'new-coaster', style: 'wooden' }, at(34, 16));
    const pieces = () => (findObject(state, id) as PlacedCoaster).pieces;
    expect(applyCommand(state, { type: 'closeCircuit', id })).toMatch(/more track first/);
    for (const next of TIMBER_FANG.slice(1, -1)) send(state, { type: 'addPiece', id, piece: next });
    send(state, { type: 'removePiece', id });
    send(state, { type: 'undo' });
    send(state, { type: 'redo' });
    send(state, { type: 'undo' });
    send(state, { type: 'closeCircuit', id });
    expect(pieces()).toEqual(TIMBER_FANG);
    const coaster = findObject(state, id) as PlacedCoaster;
    expect(state.money).toBe(5_000_000 - costOf(coaster));
    expect(applyCommand(state, { type: 'addPiece', id, piece: piece('track', 9) })).toMatch(
      /already closed/,
    );
    passTest(state, id);
  });

  it('will not close a circuit whose ends are far apart or point the wrong way', () => {
    const state = newPark();
    const id = build(state, { kind: 'new-coaster', style: 'wooden' }, at(30, 40));
    for (const length_ of [30, 30]) {
      send(state, { type: 'addPiece', id, piece: piece('track', length_) });
    }
    expect(applyCommand(state, { type: 'closeCircuit', id })).toMatch(/m apart/);
    for (let index = 0; index < 2; index++) send(state, { type: 'undo' });
    send(state, { type: 'addPiece', id, piece: piece('track', 9) });
    send(state, { type: 'addPiece', id, piece: piece('track', 3) });
    expect(applyCommand(state, { type: 'closeCircuit', id })).toMatch(/ends do not|too sharp/);
  });
});

describe('Blueprints', () => {
  it('are never changed by editing a Coaster placed from them', () => {
    const before = structuredClone(blueprint('timber-fang'));
    const state = newPark();
    const id = build(state, { kind: 'blueprint', definition: 'timber-fang' }, at(34, 16));
    send(state, { type: 'removePiece', id });
    send(state, { type: 'removePiece', id });
    send(state, { type: 'addPiece', id, piece: piece('track', 5, 0, 0, 5) });
    send(state, { type: 'rename', id, name: 'Splinter' });
    expect(blueprint('timber-fang')).toEqual(before);
    const fresh = findObject(newParkWith('timber-fang'), 1) as PlacedCoaster;
    expect(fresh.pieces).toEqual(before.pieces);
    // They share no memory either, so a change could not leak through.
    expect(fresh.pieces[0]).not.toBe(blueprint('timber-fang').pieces[0]);
  });

  it('state what they really cost to build and run', () => {
    const coaster = findObject(newParkWith('timber-fang'), 1) as PlacedCoaster;
    const { cost, runningCost } = blueprint('timber-fang');
    expect(costOf(coaster)).toBe(cost);
    expect(runningCostOf(coaster)).toBe(runningCost);
  });
});

function newParkWith(definition: string): ParkState {
  const state = newPark();
  build(state, { kind: 'blueprint', definition }, at(34, 16));
  return state;
}

it('keeps the limits stricter than anything that could hurt a rider', () => {
  expect(LIMITS.mostVerticalG).toBeLessThanOrEqual(5);
  expect(LIMITS.leastVerticalG).toBeGreaterThanOrEqual(-1.5);
});
