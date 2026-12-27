import { afterEach, describe, expect, it } from 'vitest';
import { addRideForTest, rideDefinition } from '../content/catalogue.ts';
import type { RideDefinition } from '../content/schema.ts';
import { findObject } from '../state.ts';
import { at, build, connect, lineOf, newPark, run, runUntil, send } from '../testing/parks.ts';
import { deserialise, serialise } from '../save.ts';
import { distance } from '../vector.ts';
import { motionOf } from './engines.ts';
import { riderPose } from './seats.ts';

const wheel = (loading: 'stopped' | 'moving'): RideDefinition => {
  return {
    ...rideDefinition('gallopers'),
    id: 'test-wheel',
    name: 'Test Wheel',
    size: { width: 5, depth: 3 },
    height: 14,
    capacity: 12,
    duration: 60,
    entrance: { x: 1, z: 3 },
    exit: { x: 3, z: 3 },
    engine: 'big-wheel',
    motion: {
      interval: 10,
      boarding: 6,
      radius: 5,
      axleHeight: 7.2,
      cabins: 6,
      loading,
      shapes: 1,
      seats: [
        { x: -0.4, y: -1.4, z: 0, faces: -90 },
        { x: 0.4, y: -1.4, z: 0, faces: 90 },
      ],
      cabin: { width: 1.6, depth: 1.4, above: 0.2, below: 1.9 },
      gap: 1.8,
    },
  };
};

describe.each(['stopped', 'moving'] as const)('a Ride whose cars load while %s', (loading) => {
  let forget: (() => void) | undefined;
  afterEach(() => forget?.());

  const open = () => {
    forget = addRideForTest(wheel(loading));
    const state = newPark();
    send(state, { type: 'layPath', kind: 'path', level: 0, tiles: lineOf([32, 63], [32, 50]) });
    const id = build(state, { kind: 'ride', definition: 'test-wheel' }, at(35, 50));
    connect(state, id, 3);
    send(state, { type: 'setOpen', id, open: true });
    send(state, { type: 'setParkOpen', open: true });
    return { state, id };
  };

  it('fits its definition', () => {
    expect(motionOf(wheel(loading)).problems()).toEqual([]);
  });

  it('looks the same after every lap, so that it can stop without a jump', () => {
    const motion = motionOf(wheel(loading));
    const lap = motion.interval * motion.cars;
    for (const time of [0, 3, 17.5]) {
      const [now, later] = [motion.parts(time), motion.parts(time + lap)];
      now.forEach(({ position }, index) => {
        expect(distance(position, later[index]?.position ?? position)).toBeLessThan(1e-6);
      });
    }
  });

  it('fills cars in turn, keeps riders in the car that is drawn, and empties when it closes', () => {
    const { state, id } = open();
    const runtime = () => {
      const now = state.attractions[id];
      if (!now) throw new Error('It has gone');
      return now;
    };
    const cars = () => new Set(runtime().riders.map(({ since }) => since));
    expect(runUntil(state, () => cars().size >= 3, 400)).toBe(true);
    const object = findObject(state, id);
    if (object?.kind !== 'ride') throw new Error('It has gone');
    for (let turn = 0; turn < 200; turn++) {
      run(state, 0.2);
      const seconds = (state.step - runtime().since) / 60;
      const cabins = motionOf(wheel(loading))
        .parts(seconds)
        .filter(({ part }) => part !== 'wheel');
      const middle = { x: (35 + 2.5 - 32) * 3, z: (50 + 1.5 - 32) * 3 };
      for (const rider of runtime().riders) {
        const pose = riderPose(object, runtime(), rider, state.step);
        const near = cabins.map(({ position }) =>
          distance(
            { x: position.x + middle.x, y: position.y - 1.4, z: position.z + middle.z },
            pose?.position ?? position,
          ),
        );
        expect(Math.min(...near)).toBeCloseTo(0.4, 5);
      }
      const places = runtime().riders.map(({ seat, since }) => `${seat} ${since}`);
      expect(new Set(places).size).toBe(places.length);
    }
    expect(deserialise(serialise(state))).toEqual(state);
    send(state, { type: 'setOpen', id, open: false });
    expect(runUntil(state, () => runtime().phase === 'loading', 200)).toBe(true);
    expect(runtime().riders).toEqual([]);
    expect(runtime().cycles).toBeGreaterThan(5);
  });

  it('carries the Avatar once round', () => {
    const { state, id } = open();
    send(state, { type: 'joinQueue', id, seat: 'front' });
    expect(runUntil(state, () => state.avatar.status === 'riding', 60)).toBe(true);
    const began = state.step;
    expect(runUntil(state, () => state.avatar.status === 'walking', 100)).toBe(true);
    expect((state.step - began) / 60).toBeGreaterThan(50);
  });
});
