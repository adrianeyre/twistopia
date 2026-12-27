import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { rideDefinition } from '../simulation/content/catalogue.ts';
import type { SeatPose } from '../simulation/rides/engine.ts';
import { motionOf } from '../simulation/rides/engines.ts';
import { rideCamera } from './ride-camera.ts';
import type { ComfortOptions } from './ride-camera.ts';

const AHEAD = { yaw: 0, pitch: 0 };
const FULL: ComfortOptions = { reducedShake: false, reducedMotion: false };
const REDUCED: ComfortOptions = { reducedShake: true, reducedMotion: true };
const STEP = 1 / 60;

/** Machines that turn people upside down, seen from the seat all the way through a ride. */
describe.each(['catapult', 'loop-swing', 'top-scan'])('the camera on %s', (id) => {
  const definition = rideDefinition(id);
  const motion = motionOf(definition);
  const poses = (seat: number): SeatPose[] =>
    Array.from({ length: Math.floor(definition.duration / STEP) }, (_, index) =>
      motion.seatPose(seat, index * STEP),
    );
  const all = [0, motion.seats - 1].map(poses);

  it('stays the right way round in the seat through every inversion', () => {
    for (const seat of all) {
      let lowest = 1;
      let last = rideCamera('first-person', seat[0] as SeatPose, AHEAD, 0, 0, FULL, []);
      for (const pose of seat) {
        const view = rideCamera('first-person', pose, AHEAD, 0, 0, FULL, []);
        const up = new Vector3(0, 1, 0).applyQuaternion(view.rotation);
        const forward = new Vector3(0, 0, -1).applyQuaternion(view.rotation);
        expect(up.distanceTo(new Vector3().copy(pose.up))).toBeLessThan(1e-5);
        expect(forward.distanceTo(new Vector3().copy(pose.forward))).toBeLessThan(1e-5);
        // The eyes stay over the seat, on the rider's own side of it.
        const eyes = view.position.clone().sub(new Vector3().copy(pose.position));
        expect(eyes.dot(up)).toBeCloseTo(eyes.length(), 5);
        expect(last.rotation.angleTo(view.rotation)).toBeLessThan(0.2);
        lowest = Math.min(lowest, up.y);
        last = view;
      }
      expect(lowest).toBeLessThan(-0.95);
    }
  });

  it.each(['first-person', 'third-person'] as const)(
    'stays level with reduced motion in %s, and never jumps',
    (mode) => {
      for (const seat of all) {
        let last = rideCamera(mode, seat[0] as SeatPose, AHEAD, 15, 1, REDUCED, []);
        for (const pose of seat) {
          const view = rideCamera(mode, pose, AHEAD, 15, 1, REDUCED, []);
          expect(new Vector3(0, 1, 0).applyQuaternion(view.rotation).y).toBeGreaterThan(0.9);
          expect(last.rotation.angleTo(view.rotation)).toBeLessThan(0.15);
          expect(last.position.distanceTo(view.position)).toBeLessThan(1.2);
          last = view;
        }
      }
    },
  );
});
