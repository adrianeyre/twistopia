import { definitionOf } from '../building/objects.ts';
import type { Attraction, PlacedCoaster, PlacedRide } from '../building/objects.ts';
import { STEPS_PER_SECOND } from '../calendar.ts';
import { seatsPerTrain, styleOf } from '../coaster/styles.ts';
import type { CoasterSeat } from '../coaster/styles.ts';
import { spinAt } from '../coaster/spin.ts';
import { carDistance } from '../coaster/train.ts';
import { frameAt } from '../coaster/track.ts';
import type { Track } from '../coaster/track.ts';
import { circuitOf } from '../coaster/validation.ts';
import { rotateFlat, toPark } from '../grid.ts';
import { add, scale } from '../vector.ts';
import type { Vector } from '../vector.ts';
import type { SeatPose } from './engine.ts';
import type { RideLive } from './engine.ts';
import { motionFor } from './placed.ts';
import type { AttractionState, Rider, SeatChoice } from '../state.ts';

/** Finds a seat on a train whose front car is `distance` along the track. */
export function trainSeatPose(
  coaster: PlacedCoaster,
  track: Track,
  distance: number,
  seat: number,
): SeatPose {
  const style = styleOf(coaster.style);
  const car = Math.floor(seat / style.seats.length);
  const place = style.seats[seat % style.seats.length] as CoasterSeat;
  const along = carDistance(track, style.train, distance, car);
  const { position, forward, up, right, calm } = frameAt(track, along);
  /** Where the seat is once the car has turned this far to its left, in radians. */
  const turned = (angle: number) => {
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const [x, z] = [place.x * cos + place.z * sin, place.z * cos - place.x * sin];
    const facing = angle + ((place.turn ?? 0) * Math.PI) / 180;
    return {
      position: add(position, add(scale(right, x), add(scale(up, place.y), scale(forward, -z)))),
      forward: add(scale(forward, Math.cos(facing)), scale(right, -Math.sin(facing))),
      up,
    };
  };
  if (style.prone) {
    // Face down and head first, looking up at the way ahead.
    const level = Math.hypot(forward.x, forward.z);
    return {
      position: turned(0).position,
      forward: scale(up, -1),
      up: forward,
      stance: 'fly',
      walked: 0,
      gaze: LOOKING_AHEAD,
      calm: calm ?? { x: forward.x / level, y: 0, z: forward.z / level },
    };
  }
  return {
    ...turned(spinAt(style, track, along, car)),
    stance: 'sit',
    walked: 0,
    ...(calm && { calm }),
    ...(style.spin !== undefined && { rest: turned(0) }),
  };
}

/** How far somebody who lies face down lifts their head, in radians. */
const LOOKING_AHEAD = 1.3;

/** Finds a seat in the park. `seconds` counts from when the Ride, or that rider, set off. */
export function rideSeatPose(
  object: PlacedRide,
  seat: number,
  seconds: number,
  live?: RideLive,
): SeatPose {
  const pose = motionFor(object).seatPose(seat, seconds, live);
  const turn = (vector: Vector): Vector => ({
    ...rotateFlat(vector.x, vector.z, object.rotation),
    y: vector.y,
  });
  return {
    ...pose,
    position: toPark(object, definitionOf(object).size, pose.position),
    forward: turn(pose.forward),
    up: turn(pose.up),
    ...(pose.calm && { calm: turn(pose.calm) }),
    ...(pose.rest && {
      rest: {
        position: toPark(object, definitionOf(object).size, pose.rest.position),
        forward: turn(pose.rest.forward),
        up: turn(pose.rest.up),
      },
    }),
  };
}

/** Seconds since the Ride set off, or 0 while it stands still. */
export const rideSeconds = (runtime: AttractionState, step: number): number =>
  runtime.phase === 'running' ? (step - runtime.since) / STEPS_PER_SECOND : 0;

/** Where a rider is at the given step. */
export function riderPose(
  object: Attraction,
  runtime: AttractionState,
  rider: Rider,
  step: number,
): SeatPose | undefined {
  if (object.kind === 'coaster') {
    const track = circuitOf(object);
    return track && runtime.train
      ? trainSeatPose(object, track, runtime.train.distance, rider.seat)
      : undefined;
  }
  const { flow } = motionFor(object);
  const seconds =
    flow === 'together' ? rideSeconds(runtime, step) : (step - rider.since) / STEPS_PER_SECOND;
  const { lever, cars } = runtime;
  return rideSeatPose(object, rider.seat, seconds, {
    lever,
    cars,
    run: runOf(object, runtime.since, rider.since),
    clock: rideSeconds(runtime, step),
  });
}

/** Which departure somebody is on. `began` is the step on which the Ride began running. */
export function runOf(object: PlacedRide, began: number, since: number): number {
  const { flow, interval } = motionFor(object);
  if (flow === 'together') return began;
  const from = flow === 'by-car' ? began : 0;
  return Math.round((since - from) / (interval * STEPS_PER_SECOND));
}

export const seatsOn = (object: Attraction): number =>
  object.kind === 'coaster' ? seatsPerTrain(styleOf(object.style)) : motionFor(object).seats;

/** The seat at one end of the Ride, or undefined where all seats are alike. */
export function endSeat(object: Attraction, choice: SeatChoice): number | undefined {
  if (object.kind === 'coaster') {
    const { seats, train } = styleOf(object.style);
    return choice === 'front' ? 0 : (train.cars - 1) * seats.length + seats.length - 2;
  }
  return motionFor(object).ends?.[choice];
}
