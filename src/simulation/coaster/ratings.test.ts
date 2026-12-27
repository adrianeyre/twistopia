import { describe, expect, it } from 'vitest';
import { blueprint } from '../content/catalogue.ts';
import type { TrackPiece } from '../content/schema.ts';
import { Occupancy } from '../building/occupancy.ts';
import { ratingsOf } from '../building/objects.ts';
import type { PlacedCoaster } from '../building/objects.ts';
import { applyCommand } from '../commands.ts';
import { deserialise, serialise } from '../save.ts';
import { findObject, layoutOf } from '../state.ts';
import type { ParkState } from '../state.ts';
import {
  at,
  attractionOf,
  build,
  connect,
  newPark,
  passTest,
  run,
  runUntil,
  send,
} from '../testing/parks.ts';
import { endSeat } from '../rides/seats.ts';
import { LIMITS } from './limits.ts';
import { STATION_PIECE, layTrack } from './pieces.ts';
import { circuitOf, testCoaster } from './validation.ts';

const piece = (
  kind: TrackPiece['kind'],
  length: number,
  turn = 0,
  slope = 0,
  bank = 0,
): TrackPiece => ({ kind, length, turn, slope, bank });
const launch = (length: number, speed: number): TrackPiece => ({
  ...piece('launch', length),
  speed,
});

/** Turns left, which keeps the station on the outside. `wider` makes room for a loop, which comes out to one side of where it went in. */
const oval = (away: readonly TrackPiece[], back: readonly TrackPiece[], bank = 10, wider = 0) => [
  STATION_PIECE,
  ...away,
  piece('track', 24, -90, 0, -bank),
  piece('track', 24, -90, 0, -bank),
  ...back,
  piece('track', 24 + wider, -90, 0, -bank / 3),
  piece('track', 24 + wider, -90, 0, 0),
  piece('close', 0),
];
const LOOP_ROOM = 3.14;
const GENTLE = oval([launch(12, 9)], [piece('track', 24), piece('brakes', 14)], 5);
const EVERY_NEW_PIECE = oval(
  [launch(24, 24), piece('loop', 78, -1), piece('corkscrew', 60, 1), piece('track', 8, 0, 0, -58)],
  [piece('track', 8), piece('barrel-roll', 60, 1), piece('track', 39), piece('brakes', 36)],
  58,
  LOOP_ROOM,
);

function coasterWith(state: ParkState, pieces: readonly TrackPiece[], x = 16, z = 51): number {
  const id = build(state, { kind: 'new-coaster', style: 'wooden' }, at(x, z));
  for (const next of pieces.slice(1)) send(state, { type: 'addPiece', id, piece: next });
  return id;
}
const testOf = (state: ParkState, id: number) => {
  const coaster = findObject(state, id) as PlacedCoaster;
  return testCoaster(coaster, new Occupancy(state, id));
};

describe('Coaster ratings', () => {
  it('match the ones recorded for Timber Fang', () => {
    const state = newPark();
    const id = build(state, { kind: 'blueprint', definition: 'timber-fang' }, at(34, 16));
    expect(ratingsOf(attractionOf(state, id))).toEqual({ excitement: 0, intensity: 0, nausea: 0 });
    passTest(state, id);
    const { excitement, intensity, nausea } = blueprint('timber-fang');
    expect(ratingsOf(attractionOf(state, id))).toEqual({ excitement, intensity, nausea });
  });

  it('say what made each score, and are cleared by a change to the track', () => {
    const state = newPark();
    const id = build(state, { kind: 'blueprint', definition: 'timber-fang' }, at(34, 16));
    passTest(state, id);
    const coaster = findObject(state, id) as PlacedCoaster;
    for (const { reasons } of Object.values(coaster.test?.ratings ?? {})) {
      expect(reasons).toHaveLength(3);
      for (const reason of reasons) expect(reason).toMatch(/\d/);
    }
    expect(coaster.test?.seconds).toBeGreaterThan(30);
    send(state, { type: 'removePiece', id });
    expect((findObject(state, id) as PlacedCoaster).test).toBeNull();
  });

  it('are the same every time for the same track, wherever it stands', () => {
    const ratings = [16, 24].map((x) => {
      const state = newPark(x);
      return testOf(state, coasterWith(state, GENTLE, x)).ratings;
    });
    expect(ratings[0]).not.toBeNull();
    expect(ratings[0]).toEqual(ratings[1]);
  });

  it('give a gentle Coaster less intensity than an extreme one', () => {
    const state = newPark();
    const gentle = testOf(state, coasterWith(state, GENTLE)).ratings;
    const other = newPark();
    const extreme = testOf(other, coasterWith(other, EVERY_NEW_PIECE)).ratings;
    expect(gentle?.intensity.score).toBeLessThan(4);
    expect(extreme?.intensity.score).toBeGreaterThan(7);
    expect(extreme?.nausea.score).toBeGreaterThan(gentle?.nausea.score ?? 10);
  });
});

describe('launches and inversions', () => {
  it('make a circuit with every new piece, which passes its test and carries Visitors', () => {
    const state = newPark();
    const id = coasterWith(state, EVERY_NEW_PIECE);
    const report = testOf(state, id);
    expect(report.problems).toEqual([]);
    expect(report.passed).toBe(true);
    passTest(state, id);
    connect(state, id);
    send(state, { type: 'setOpen', id, open: true });
    send(state, { type: 'setParkOpen', open: true });
    expect(runUntil(state, () => (state.attractions[id]?.cycles ?? 0) > 0, 900)).toBe(true);
    // The front seat is upside down at some point on the way.
    const track = circuitOf(attractionOf(state, id) as PlacedCoaster);
    expect(Math.min(...(track?.frames ?? []).map(({ up }) => up.y))).toBeLessThan(-0.95);
    expect(endSeat(attractionOf(state, id), 'front')).toBe(0);
  });

  it('push the train up to the speed that the Player chose, and no further', () => {
    for (const speed of [8, 14]) {
      const state = newPark();
      const id = coasterWith(
        state,
        oval([launch(24, speed)], [piece('track', 32), piece('brakes', 18)]),
      );
      passTest(state, id);
      connect(state, id);
      send(state, { type: 'setOpen', id, open: true });
      send(state, { type: 'setParkOpen', open: true });
      let fastest = 0;
      for (let step = 0; step < 60 * 400; step++) {
        run(state, 1 / 60);
        fastest = Math.max(fastest, state.attractions[id]?.train?.speed ?? 0);
      }
      expect(fastest).toBeGreaterThan(speed - 0.1);
      expect(fastest).toBeLessThan(speed + 0.5);
    }
  });

  it('refuse speeds outside the limits, and track that is not level first', () => {
    const state = newPark();
    const id = coasterWith(state, [STATION_PIECE]);
    const { least, most } = LIMITS.launchSpeed;
    for (const speed of [least - 1, most + 1, Number.NaN]) {
      expect(applyCommand(state, { type: 'addPiece', id, piece: launch(10, speed) })).toMatch(
        /outside the limits/,
      );
    }
    expect(applyCommand(state, { type: 'addPiece', id, piece: piece('loop', 30, 1) })).toMatch(
      /wrong length/,
    );
    send(state, { type: 'addPiece', id, piece: piece('track', 10, 0, 10) });
    expect(applyCommand(state, { type: 'addPiece', id, piece: piece('loop', 78, 1) })).toMatch(
      /level and not banked/,
    );
  });

  it.each(['loop', 'corkscrew', 'barrel-roll'] as const)(
    'fail a train too slow for a %s',
    (kind) => {
      const state = newPark();
      const id = coasterWith(
        state,
        kind === 'loop'
          ? oval(
              [launch(9, 7), piece(kind, 78, -1)],
              [piece('track', 60), piece('track', 3)],
              10,
              LOOP_ROOM,
            )
          : oval([launch(9, 5), piece(kind, 78, -1)], [piece('track', 60), piece('track', 50)]),
      );
      const stall = testOf(state, id).problems.find(({ rule }) => rule === 'stall');
      expect(stall?.explanation).toMatch(/too slow for this (loop|corkscrew|barrel roll)/);
    },
  );

  it('never flip or jump from one frame to the next', () => {
    const { frames } = layTrack(at(16, 51), EVERY_NEW_PIECE);
    frames.slice(1).forEach((frame, index) => {
      const before = frames[index] as typeof frame;
      for (const axis of ['forward', 'up', 'right'] as const) {
        const [a, b] = [before[axis], frame[axis]];
        expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeLessThan(0.05);
        expect(Math.hypot(b.x, b.y, b.z)).toBeCloseTo(1, 5);
      }
      // The view that never rolls stays level, and points the way the element was entered.
      if (frame.calm) expect(frame.calm.y).toBe(0);
    });
  });

  it('are saved, and count against tunnels and other track in the usual way', () => {
    const state = newPark();
    coasterWith(state, EVERY_NEW_PIECE);
    expect(deserialise(serialise(state))).toEqual(state);
    expect(layoutOf(state).ground.digs.size).toBe(0);
  });
});
