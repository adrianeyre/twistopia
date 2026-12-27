import { Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createObject, trackOf } from '../simulation/building/objects.ts';
import type { PlacedCoaster } from '../simulation/building/objects.ts';
import { ParkLayout } from '../simulation/building/layout.ts';
import { layTrack } from '../simulation/coaster/pieces.ts';
import { TUNNEL, scenesOf } from '../simulation/coaster/scenes.ts';
import { frameAt } from '../simulation/coaster/track.ts';
import { circuitOf } from '../simulation/coaster/validation.ts';
import type { SeatPose } from '../simulation/rides/engine.ts';
import { at, busyPark } from '../simulation/testing/parks.ts';
import { cross } from '../simulation/vector.ts';
import { box, clearShare, cylinder } from './colliders.ts';
import { placeBehind, turn } from './follow-camera.ts';

import { EYE_HEIGHTS, FIELD_OF_VIEW, rideCamera, seatAngles } from './ride-camera.ts';
import type { ComfortOptions } from './ride-camera.ts';
import { Walkable, enclosuresOf, stationRoof } from './walkable.ts';

const AHEAD = { yaw: 0, pitch: 0 };
const coaster = createObject(
  1,
  { kind: 'blueprint', definition: 'timber-fang' },
  at(20, 20),
) as PlacedCoaster;
const circuit = circuitOf(coaster);
if (!circuit) throw new Error('The Blueprint is not a closed circuit');
/** A seat that sits squarely on the track. */
const seatAt = (distance: number): SeatPose => {
  const { position, forward, up } = frameAt(circuit, distance);
  return { position, forward, up, stance: 'sit', walked: 0 };
};
const steepest = Array.from({ length: Math.floor(circuit.length) }, (_, metre) =>
  seatAt(metre),
).reduce((most, seat) =>
  Math.abs(seatAngles(seat).roll) > Math.abs(seatAngles(most).roll) ? seat : most,
);
const PIVOT = { x: 0, y: 1.6, z: 0 };

describe('the walking camera', () => {
  it('sits behind the Avatar', () => {
    expect(placeBehind(PIVOT, AHEAD, 5, [])).toEqual({ x: 0, y: 1.6, z: 5 });
  });

  it('comes closer rather than passing through a wall or a pole', () => {
    expect(placeBehind(PIVOT, AHEAD, 5, [box(0, 3, 4, 0.2, 3)]).z).toBeCloseTo(2.65, 5);
    expect(placeBehind(PIVOT, AHEAD, 5, [cylinder(0, 3, 0.5, 0, 3)]).z).toBeCloseTo(2.25, 5);
  });

  it('ignores objects above, below and beyond it', () => {
    const clear = [box(0, 3, 4, 1, 1, 4), box(0, 3, 4, 1, 0.5), box(0, 9, 4, 1, 3)];
    expect(placeBehind(PIVOT, AHEAD, 5, clear).z).toBe(5);
  });

  it('stays above the ground when looking up', () => {
    const camera = placeBehind(PIVOT, { yaw: 0, pitch: 1.2 }, 5, []);
    expect(camera.y).toBeCloseTo(0.3, 5);
  });

  it('never has anything solid between it and the Avatar, all around the park', () => {
    const state = busyPark();
    const { colliders } = new Walkable(new ParkLayout(state), state.objects);
    for (let index = 0; index < 400; index++) {
      const pivot = { x: -90 + (index % 20) * 9, y: 1.6, z: -50 + Math.floor(index / 20) * 5.5 };
      const inside = clearShare(pivot, pivot, colliders, 0.25) < 1;
      if (inside) continue;
      const camera = placeBehind(pivot, { yaw: index, pitch: -0.3 }, 5, colliders);
      expect(clearShare(pivot, camera, colliders, 0.2)).toBeGreaterThan(0.999);
    }
  });

  it('turns right and down with the mouse, but never upside down', () => {
    const look = turn(AHEAD, 100, 100);
    expect(look.yaw).toBeLessThan(0);
    expect(look.pitch).toBeLessThan(0);
    expect(turn(AHEAD, 0, -100_000).pitch).toBeLessThan(Math.PI / 2);
  });
});

describe('the ride camera', () => {
  const FULL: ComfortOptions = { reducedShake: false, reducedMotion: false };
  const banked = steepest;
  const view = (comfort: ComfortOptions, speed: number, seconds = 1, frame = banked) =>
    rideCamera('first-person', frame, AHEAD, speed, seconds, comfort, []);
  const lean = (rotation: Quaternion) => new Vector3(1, 0, 0).applyQuaternion(rotation).y;

  it('tilts exactly with the track in first person', () => {
    for (const distance of [30, 120, 175, 200, 305, 420, 470]) {
      const frame = seatAt(distance);
      const { rotation } = view(FULL, 0, 1, frame);
      const up = new Vector3(0, 1, 0).applyQuaternion(rotation);
      const forward = new Vector3(0, 0, -1).applyQuaternion(rotation);
      expect(up.distanceTo(new Vector3().copy(frame.up))).toBeLessThan(1e-6);
      expect(forward.distanceTo(new Vector3().copy(frame.forward))).toBeLessThan(1e-6);
    }
  });

  describe('through inversions', () => {
    const level = { turn: 0, slope: 0, bank: 0 };
    const twisted = layTrack({ x: 30, z: 60, level: 0, rotation: 0 }, [
      { kind: 'station', length: 18, ...level },
      { kind: 'loop', length: 90, ...level, turn: 1 },
      { kind: 'track', length: 10, ...level },
      { kind: 'corkscrew', length: 60, ...level, turn: 1 },
      { kind: 'track', length: 10, ...level },
      { kind: 'barrel-roll', length: 60, ...level, turn: 1 },
      { kind: 'track', length: 10, ...level },
    ]).frames.map((frame): SeatPose => ({ ...frame, stance: 'sit', walked: 0 }));

    it('goes upside down with the train, without ever flipping or jumping', () => {
      let lowest = 1;
      twisted.forEach((pose, index) => {
        const { rotation } = view(FULL, 0, 1, pose);
        const up = new Vector3(0, 1, 0).applyQuaternion(rotation);
        lowest = Math.min(lowest, up.y);
        expect(up.distanceTo(new Vector3().copy(pose.up))).toBeLessThan(1e-5);
        const before = twisted[index - 1];
        if (!before) return;
        const last = view(FULL, 0, 1, before);
        expect(last.rotation.angleTo(rotation)).toBeLessThan(0.05);
        expect(last.position.distanceTo(view(FULL, 0, 1, pose).position)).toBeLessThan(0.35);
      });
      expect(lowest).toBeLessThan(-0.95);
    });

    it.each(['first-person', 'third-person'] as const)(
      'stays level with reduced motion in %s, and never jumps',
      (mode) => {
        const reduced: ComfortOptions = { reducedShake: true, reducedMotion: true };
        const steady = (pose: SeatPose) => rideCamera(mode, pose, AHEAD, 20, 1, reduced, []);
        twisted.forEach((pose, index) => {
          const { position, rotation } = steady(pose);
          expect(new Vector3(0, 1, 0).applyQuaternion(rotation).y).toBeGreaterThan(0.9);
          const before = twisted[index - 1];
          if (!before) return;
          expect(steady(before).rotation.angleTo(rotation)).toBeLessThan(0.05);
          expect(steady(before).position.distanceTo(position)).toBeLessThan(0.35);
        });
      },
    );
  });

  it('lets the Player look around', () => {
    const { rotation } = rideCamera(
      'first-person',
      banked,
      { yaw: Math.PI / 2, pitch: 0 },
      0,
      1,
      FULL,
      [],
    );
    const forward = new Vector3(0, 0, -1).applyQuaternion(rotation);
    expect(
      forward.distanceTo(new Vector3().copy(cross(banked.forward, banked.up)).negate()),
    ).toBeLessThan(1e-6);
  });

  it('shakes and widens at speed', () => {
    expect(view(FULL, 20, 1).position.distanceTo(view(FULL, 20, 1.03).position)).toBeGreaterThan(0);
    expect(view(FULL, 20).fieldOfView).toBeGreaterThan(FIELD_OF_VIEW + 5);
    expect(view(FULL, 0, 1).position).toEqual(view(FULL, 0, 1.03).position);
  });

  it('shakes much less with reduced shake', () => {
    const shake = (comfort: ComfortOptions) =>
      Math.max(
        ...Array.from({ length: 50 }, (_, index) =>
          view(comfort, 20, index / 60).position.distanceTo(view(comfort, 0).position),
        ),
      );
    expect(shake({ ...FULL, reducedShake: true })).toBeLessThan(shake(FULL) * 0.2);
  });

  it('keeps the horizon steadier with reduced motion, with no shake or wider view', () => {
    const reduced: ComfortOptions = { reducedShake: false, reducedMotion: true };
    expect(Math.abs(seatAngles(banked).roll)).toBeGreaterThan(0.8);
    expect(Math.abs(lean(view(reduced, 20).rotation))).toBeLessThan(
      Math.abs(lean(view(FULL, 20).rotation)) * 0.2,
    );
    expect(view(reduced, 20, 1).position).toEqual(view(reduced, 20, 1.03).position);
    expect(view(reduced, 20, 1).rotation).toEqual(view(reduced, 20, 1.03).rotation);
    expect(view(reduced, 25).fieldOfView).toBe(FIELD_OF_VIEW);
  });

  it('follows from behind and above in third person, with a level horizon', () => {
    const { position, rotation } = rideCamera('third-person', banked, AHEAD, 15, 1, FULL, []);
    const offset = position.clone().sub(new Vector3().copy(banked.position));
    expect(offset.dot(new Vector3().copy(banked.forward))).toBeLessThan(-5);
    expect(offset.y).toBeGreaterThan(1);
    expect(lean(rotation)).toBeCloseTo(0, 6);
  });

  it('follows more closely on a Ride that asks for it', () => {
    const { position } = rideCamera('third-person', banked, AHEAD, 15, 1, FULL, [], undefined, 3);
    const { x, y, z } = banked.position;
    const pivot = new Vector3(x, y + EYE_HEIGHTS[banked.stance] + 0.4, z);
    expect(position.distanceTo(pivot)).toBeCloseTo(3, 6);
  });

  it('stays out of the station roof as the train leaves, whichever way the station faces', () => {
    for (const rotation of [0, 1, 2, 3] as const) {
      const coaster = createObject(
        1,
        { kind: 'blueprint', definition: 'timber-fang' },
        { ...at(30, 30), rotation },
      ) as PlacedCoaster;
      const roof = stationRoof(coaster);
      const track = circuitOf(coaster);
      if (roof.shape !== 'box' || !track) throw new Error('The roof is a box over a circuit');
      for (let distance = 6; distance < 34; distance += 0.5) {
        const { position, forward, up } = frameAt(track, distance);
        const seat: SeatPose = { position, forward, up, stance: 'sit', walked: 0 };
        const view = rideCamera('third-person', seat, AHEAD, 3, 1, FULL, [roof]);
        const isInside = (['x', 'y', 'z'] as const).every(
          (axis) => view.position[axis] > roof.min[axis] && view.position[axis] < roof.max[axis],
        );
        expect(isInside).toBe(false);
        expect(view.position.distanceTo(new Vector3().copy(position))).toBeGreaterThan(3);
      }
    }
  });

  it('stays in a tunnel with the train, and does not ride over the top of it', () => {
    const mine = createObject(
      1,
      { kind: 'blueprint', definition: 'crystal-cavern' },
      at(30, 30),
    ) as PlacedCoaster;
    const track = circuitOf(mine);
    const tunnel = scenesOf(mine).find(({ scene }) => scene.kind === 'tunnel');
    if (!track || !tunnel) throw new Error('Crystal Cavern has a circuit with a tunnel');
    const { from, to } = tunnel.stretch;
    // Once the whole view is inside.
    for (let distance = from + 10; distance < to; distance += 1) {
      const { position, forward, up } = frameAt(track, distance);
      const seat: SeatPose = { position, forward, up, stance: 'sit', walked: 0 };
      const view = rideCamera('third-person', seat, AHEAD, 5, 1, FULL, enclosuresOf(mine));
      const { x, y, z } = view.position;
      const nearest = trackOf(mine).frames.reduce((best, frame) =>
        Math.hypot(frame.position.x - x, frame.position.z - z) <
        Math.hypot(best.position.x - x, best.position.z - z)
          ? frame
          : best,
      );
      expect(y).toBeLessThan(nearest.position.y + TUNNEL.above);
    }
  });
});
