import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import type { SeatPose, Stance } from '../simulation/rides/engine.ts';
import { cross, mix, normalise } from '../simulation/vector.ts';
import type { Buried, Look } from './follow-camera.ts';
import { placeBehind } from './follow-camera.ts';
import type { Collider } from './colliders.ts';

export type RideCameraMode = 'first-person' | 'third-person';

export interface ComfortOptions {
  readonly reducedShake: boolean;
  readonly reducedMotion: boolean;
}

export interface CameraView {
  readonly position: Vector3;
  readonly rotation: Quaternion;
  /** Vertical field of view in degrees. */
  readonly fieldOfView: number;
}

export const FIELD_OF_VIEW = 68;
/** Height of a rider's eyes above the seat, or above the floor for a rider who is standing. */
export const EYE_HEIGHTS: Readonly<Record<Stance, number>> = {
  stand: 1.62,
  walk: 1.62,
  sit: 0.76,
  astride: 0.78,
  saddle: 0.78,
  slide: 0.72,
  fly: 0.72,
};

const FAST = 22;
const WIDER_WHEN_FAST = 14;
const SHAKE_METRES = 0.022;
const SHAKE_RADIANS = 0.006;
const REDUCED_SHAKE = 0.15;
/** Share of the track's slope and banking that is kept when motion is reduced. */
const REDUCED_PITCH = 0.4;
const REDUCED_ROLL = 0.1;
export const CHASE_DISTANCE = 8;
const CHASE_PITCH = -0.22;

/** Heading, slope and lean of a seat, in radians. */
export function seatAngles({ forward, up }: Pick<SeatPose, 'forward' | 'up'>) {
  const right = cross(forward, up);
  const pitch = Math.asin(Math.min(1, Math.max(-1, forward.y)));
  return {
    heading: Math.atan2(-forward.x, -forward.z),
    pitch,
    roll: Math.asin(Math.min(1, Math.max(-1, right.y / Math.cos(pitch)))),
  };
}

function shakeAmount(speed: number, { reducedMotion, reducedShake }: ComfortOptions): number {
  if (reducedMotion) return 0;
  return Math.min(1.2, Math.abs(speed) / FAST) ** 2 * (reducedShake ? REDUCED_SHAKE : 1);
}

function fieldOfView(speed: number, { reducedMotion }: ComfortOptions): number {
  if (reducedMotion) return FIELD_OF_VIEW;
  return FIELD_OF_VIEW + WIDER_WHEN_FAST * Math.min(1, Math.abs(speed) / FAST) ** 1.5;
}

/**
 * How the seat is turned. It comes straight from the track, and not from angles, because angles
 * jump when a train points straight up or hangs upside down.
 */
function seatTurn(pose: SeatPose, isSteady: boolean): Quaternion {
  if (!isSteady) {
    const { forward, up } = pose;
    const back = new Vector3().copy(forward).negate();
    const basis = new Matrix4().makeBasis(
      new Vector3().copy(cross(forward, up)),
      new Vector3().copy(up),
      back,
    );
    return new Quaternion().setFromRotationMatrix(basis);
  }
  const { heading, pitch, roll } = steadyAngles(pose);
  return new Quaternion().setFromEuler(
    new Euler(pitch * REDUCED_PITCH, heading, roll * REDUCED_ROLL, 'YXZ'),
  );
}

/** Looks level and straight ahead all the way through an inversion. */
function steadyAngles(pose: SeatPose) {
  if (!pose.calm) return seatAngles(pose);
  return { heading: Math.atan2(-pose.calm.x, -pose.calm.z), pitch: 0, roll: 0 };
}

/** The share of a moving platform's movement that is left when only shaking is reduced. */
const REDUCED_PLATFORM = 0.4;

/** Takes some or all of a moving platform's pitching and rolling out of the view. */
function steadied(pose: SeatPose, { reducedMotion, reducedShake }: ComfortOptions): SeatPose {
  const { rest } = pose;
  if (!rest || (!reducedMotion && !reducedShake)) return pose;
  const kept = reducedMotion ? 0 : REDUCED_PLATFORM;
  const forward = normalise(mix(rest.forward, pose.forward, kept));
  const right = normalise(cross(forward, mix(rest.up, pose.up, kept)));
  return {
    ...pose,
    position: mix(rest.position, pose.position, kept),
    forward,
    up: cross(right, forward),
  };
}

/** Somebody who is half-way into a seat has their eyes half-way down. */
const eyesOf = ({ stance, seated = 1 }: SeatPose): number =>
  EYE_HEIGHTS[stance] + (1 - seated) * STANDING_UP;
/** How much higher the eyes are, above the seat, when somebody stands up from it. */
const STANDING_UP = 0.41;

/** A quick, uneven wobble from -1 to 1. `seed` keeps the directions out of step. */
const wobble = (time: number, seed: number) =>
  (Math.sin(time * 61 + seed) + Math.sin(time * 97 + seed * 2.3) + Math.sin(time * 37 + seed * 4)) /
  3;

export function rideCamera(
  mode: RideCameraMode,
  moving: SeatPose,
  look: Look,
  speed: number,
  seconds: number,
  comfort: ComfortOptions,
  colliders: readonly Collider[],
  isBuried?: Buried,
  /** How far behind a rider the camera follows, if there is room. */
  chase = CHASE_DISTANCE,
): CameraView {
  const pose = steadied(moving, comfort);
  const eyes = eyesOf(pose);

  if (mode === 'third-person') {
    const track = steadyAngles(pose);
    const follow = comfort.reducedMotion ? 0 : 0.5;
    const aim: Look = {
      yaw: track.heading + look.yaw,
      pitch: Math.min(1.3, Math.max(-1.3, CHASE_PITCH + track.pitch * follow + look.pitch)),
    };
    const pivot = {
      x: pose.position.x,
      y: pose.position.y + eyes + 0.4,
      z: pose.position.z,
    };
    const { x, y, z } = placeBehind(pivot, aim, chase, colliders, isBuried);
    return {
      position: new Vector3(x, y, z),
      rotation: new Quaternion().setFromEuler(new Euler(aim.pitch, aim.yaw, 0, 'YXZ')),
      fieldOfView: fieldOfView(speed, comfort),
    };
  }

  const shake = shakeAmount(speed, comfort);
  const seat = seatTurn(pose, comfort.reducedMotion).multiply(
    new Quaternion().setFromEuler(
      new Euler(
        wobble(seconds, 1) * shake * SHAKE_RADIANS,
        0,
        wobble(seconds, 5) * shake * SHAKE_RADIANS,
        'YXZ',
      ),
    ),
  );
  // A view that must not roll is level already, whichever way the rider's body points.
  const isLevel = comfort.reducedMotion && pose.calm !== undefined;
  const gaze = isLevel ? 0 : (pose.gaze ?? 0);
  const head = new Quaternion().setFromEuler(new Euler(look.pitch + gaze, look.yaw, 0, 'YXZ'));
  const { position: base } = pose;
  // With less motion, the eyes stay above the seat instead of swinging round under it.
  const up = isLevel ? { x: 0, y: pose.up.y, z: 0 } : pose.up;
  const right = cross(pose.forward, pose.up);
  const across = wobble(seconds, 2) * shake * SHAKE_METRES;
  const above = eyes + wobble(seconds, 3) * shake * SHAKE_METRES;
  return {
    position: new Vector3(
      base.x + up.x * above + right.x * across,
      base.y + up.y * above + right.y * across,
      base.z + up.z * above + right.z * across,
    ),
    rotation: seat.multiply(head),
    fieldOfView: fieldOfView(speed, comfort),
  };
}
