import { Matrix4, Quaternion, Vector3 } from 'three';
import type { SeatPose } from '../simulation/rides/engine.ts';
import { EYE_HEIGHTS } from './ride-camera.ts';

/** Chooses when to take a picture of the Avatar on a Ride, as a camera beside the track would. */

export const MOMENTS = {
  most: 4,
  /** Seconds between two pictures, and before the first. */
  apart: 5,
  settle: 2,
  /** How steeply a rider must point down, where 1 is straight down. */
  steep: 0.42,
  /** Metres per second for a drop or a bend to be worth a picture. */
  quick: 7,
  /** Metres per second for a Ride to have begun. */
  moving: 0.3,
  /** Seconds after which a gentle Ride gets its pictures anyway. */
  gentle: [9, 24],
} as const;

export type Moment = 'drop' | 'upside down' | 'gentle';

export class MomentWatcher {
  #seconds = 0;
  #last = -Infinity;
  #taken = 0;
  #gentle = 0;
  #before: Vector3 | undefined;
  #wasSteep = false;
  #wasOver = false;

  /** Looks at one frame of a ride. Returns why a picture should be taken now, if it should. */
  watch({ position, up }: SeatPose, seconds: number): Moment | undefined {
    if (seconds <= 0) return undefined;
    const now = new Vector3(position.x, position.y, position.z);
    const moved = this.#before
      ? now.clone().sub(this.#before).divideScalar(seconds)
      : new Vector3();
    this.#before = now;
    const speed = moved.length();
    // Waiting in the station is not worth a picture.
    if (speed > MOMENTS.moving) this.#seconds += seconds;
    const isSteep = speed > MOMENTS.quick && moved.y / speed < -MOMENTS.steep;
    const isOver = up.y < -0.35;
    const isNewDrop = isSteep && !this.#wasSteep;
    const isNewTurn = isOver && !this.#wasOver;
    [this.#wasSteep, this.#wasOver] = [isSteep, isOver];
    if (this.#taken >= MOMENTS.most || this.#seconds < MOMENTS.settle) return undefined;
    if (this.#seconds - this.#last < MOMENTS.apart) return undefined;
    const due = MOMENTS.gentle[this.#gentle];
    const isDue = due !== undefined && this.#seconds > due && this.#taken <= this.#gentle;
    const why = isNewTurn ? 'upside down' : isNewDrop ? 'drop' : isDue ? 'gentle' : undefined;
    if (due !== undefined && this.#seconds > due) this.#gentle++;
    if (!why) return undefined;
    this.#last = this.#seconds;
    this.#taken++;
    return why;
  }
}

/** Where the camera beside the track is: ahead of the rider, a little up and to one side. */
export function portraitOf({ position, forward, up, stance }: SeatPose): {
  position: Vector3;
  rotation: Quaternion;
  fieldOfView: number;
} {
  const [ahead, above] = [new Vector3().copy(forward), new Vector3().copy(up)];
  const side = ahead.clone().cross(above);
  const face = new Vector3().copy(position).addScaledVector(above, EYE_HEIGHTS[stance] - 0.12);
  const from = face
    .clone()
    .addScaledVector(ahead, 2.5)
    .addScaledVector(above, 0.85)
    .addScaledVector(side, 0.7);
  const rotation = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(from, face, above));
  return { position: from, rotation, fieldOfView: 52 };
}
