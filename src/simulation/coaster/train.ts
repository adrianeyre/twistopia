import { UP, add, dot, scale } from '../vector.ts';
import { frameAt, isWithin, wrapDistance } from './track.ts';
import type { Track, TrackFrame } from './track.ts';

export const GRAVITY = 9.81;

export interface TrainDesign {
  readonly cars: number;
  /** Distance along the track between the middles of neighbouring cars, in metres. */
  readonly carSpacing: number;
  /** Friction from the wheels, as a share of the train's weight. */
  readonly rollingFriction: number;
  /** Air resistance: deceleration in m/s² = this × speed². */
  readonly airResistance: number;
}

/** What a rider feels, as multiples of normal gravity. Standing still on level track is 0, 0, 1. */
export interface GForces {
  /** Positive presses the rider into the seat. */
  readonly vertical: number;
  /** Positive pushes the rider towards the left side of the car, as in a right-hand turn. */
  readonly sideways: number;
  /** Positive presses the rider into the seat back. */
  readonly forward: number;
}

export interface TrainState {
  /** How far the middle of the front car is along the track, from 0 to the track's length. */
  readonly distance: number;
  /** Metres per second. Negative while rolling backwards. */
  readonly speed: number;
  /** Change of speed along the track during the last step, in m/s². */
  readonly acceleration: number;
  /** `parked` means held in the station until it is dispatched. */
  readonly phase: 'parked' | 'running';
  /** True when the train has come to rest somewhere other than the station. */
  readonly stalled: boolean;
  readonly lapsCompleted: number;
  /** One entry for each car, from front to back. */
  readonly gForces: readonly GForces[];
}

const LIFT_ACCELERATION = 4;
const BRAKE_DECELERATION = 5;
/** The station's drive wheels. */
const STATION_ACCELERATION = 1.5;
const STATION_DEPARTURE_SPEED = 3.5;
const STATION_CREEP_SPEED = 0.6;
const STATION_BRAKING = 2.5;
const STOP_TOLERANCE = 0.02;

export function carDistance(track: Track, design: TrainDesign, train: number, car: number): number {
  return wrapDistance(track, train - car * design.carSpacing);
}

function carFrames(track: Track, design: TrainDesign, distance: number): TrackFrame[] {
  return Array.from({ length: design.cars }, (_, car) =>
    frameAt(track, carDistance(track, design, distance, car)),
  );
}

export function gForcesAt(frame: TrackFrame, speed: number, acceleration: number): GForces {
  // Acceleration from the curve and along the track, plus the push that holds the rider up.
  const felt = add(
    add(scale(frame.curvature, speed * speed), scale(frame.forward, acceleration)),
    scale(UP, GRAVITY),
  );
  return {
    vertical: dot(felt, frame.up) / GRAVITY,
    sideways: dot(felt, frame.right) / GRAVITY,
    forward: dot(felt, frame.forward) / GRAVITY,
  };
}

/** Pull of gravity along the track, averaged over the cars. */
function slopeAcceleration(track: Track, design: TrainDesign, distance: number): number {
  let sum = 0;
  for (let car = 0; car < design.cars; car++) {
    sum += frameAt(track, carDistance(track, design, distance, car)).forward.y;
  }
  return (-GRAVITY * sum) / design.cars;
}

function resistance(design: TrainDesign, speed: number): number {
  return design.rollingFriction * GRAVITY + design.airResistance * speed * speed;
}

/** Speed after coasting for one step under gravity and friction alone. */
function coast(speed: number, slope: number, drag: number, dt: number): number {
  const pushed = speed + slope * dt;
  // Friction can stop the train, but it can never push it the other way.
  if (Math.abs(pushed) <= drag * dt) return 0;
  return pushed - Math.sign(pushed) * drag * dt;
}

const towards = (value: number, target: number, change: number): number =>
  value < target ? Math.min(target, value + change) : Math.max(target, value - change);

export function createTrain(track: Track, design: TrainDesign): TrainState {
  return placeTrain(track, design, track.station.stopAt, 0, 'parked');
}

export function placeTrain(
  track: Track,
  design: TrainDesign,
  distance: number,
  speed: number,
  phase: TrainState['phase'] = 'running',
): TrainState {
  return {
    distance: wrapDistance(track, distance),
    speed,
    acceleration: 0,
    phase,
    stalled: false,
    lapsCompleted: 0,
    gForces: carFrames(track, design, distance).map((frame) => gForcesAt(frame, speed, 0)),
  };
}

export function dispatchTrain(train: TrainState): TrainState {
  return train.phase === 'parked' ? { ...train, phase: 'running' } : train;
}

export function stepTrain(
  track: Track,
  design: TrainDesign,
  train: TrainState,
  dt: number,
): TrainState {
  if (train.phase === 'parked') return train;

  const { distance } = train;
  const { station } = track;
  // Work out the slope half a step ahead, which keeps energy errors very small.
  const slope = slopeAcceleration(track, design, distance + (train.speed * dt) / 2);
  let speed = coast(train.speed, slope, resistance(design, train.speed), dt);

  // The chain pulls for as long as any car is on it, so the last ones are not left hanging.
  const trainLength = (design.cars - 1) * design.carSpacing;
  const lift = track.lifts.find(({ from, to }) => distance >= from && distance - trainLength <= to);
  if (lift && speed < lift.speed) {
    // The chain pulls the train up to its own speed, and its ratchet stops the train rolling back.
    speed = Math.min(lift.speed, Math.max(speed, train.speed + LIFT_ACCELERATION * dt, 0));
  }

  // A launch only ever speeds the train up, so arriving faster does no harm.
  const launch = track.launches.find((stretch) => isWithin(stretch, distance));
  if (launch && speed < launch.speed) {
    speed = Math.min(launch.speed, Math.max(speed, train.speed + launch.push * dt));
  }

  const brake = track.brakes.find((stretch) => isWithin(stretch, distance));
  if (brake && speed > brake.speed) {
    speed = Math.max(brake.speed, speed - BRAKE_DECELERATION * dt);
  }

  let parked = false;
  if (isWithin(station, distance)) {
    const remaining = station.stopAt - distance;
    if (remaining > STOP_TOLERANCE) {
      const target = Math.max(STATION_CREEP_SPEED, Math.sqrt(2 * STATION_BRAKING * remaining));
      const change = speed > target ? BRAKE_DECELERATION * dt : STATION_ACCELERATION * dt;
      // Only push a slow train. A faster one keeps rolling until it needs the brakes.
      if (speed > target || speed < STATION_DEPARTURE_SPEED) {
        speed = towards(train.speed, Math.min(target, STATION_DEPARTURE_SPEED), change);
      }
      if (speed * dt >= remaining - STOP_TOLERANCE) {
        speed = remaining / dt;
        parked = true;
      }
    } else {
      speed = towards(train.speed, STATION_DEPARTURE_SPEED, STATION_ACCELERATION * dt);
    }
  }

  const next = wrapDistance(track, distance + (parked ? speed : (train.speed + speed) / 2) * dt);
  if (parked) speed = 0;
  const acceleration = (speed - train.speed) / dt;
  return {
    distance: parked ? station.stopAt : next,
    speed,
    acceleration: parked ? 0 : acceleration,
    phase: parked ? 'parked' : 'running',
    stalled: !parked && speed === 0 && train.speed === 0,
    lapsCompleted: train.lapsCompleted + (parked ? 1 : 0),
    gForces: carFrames(track, design, next).map((frame) =>
      gForcesAt(frame, speed, parked ? 0 : acceleration),
    ),
  };
}
