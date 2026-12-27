import { Euler, Quaternion, Vector3 } from 'three';
import { HOME_BOUNDS } from '../simulation/building/plots.ts';
import type { Bounds } from '../simulation/building/plots.ts';
import type { Buried, Look } from './follow-camera.ts';
import { lookDirection } from './follow-camera.ts';

/** The camera of photo mode, which goes wherever the Player likes, near the park. */

export const PHOTO = {
  /** Metres past the fence, and above the ground. */
  beyond: 40,
  highest: 90,
  lowest: 0.35,
  /** Metres per second. */
  speed: 9,
  /** Degrees, from the longest lens to the widest. */
  narrowest: 14,
  widest: 90,
} as const;

export interface PhotoMove {
  readonly right: number;
  readonly forward: number;
  readonly up: number;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export class PhotoCamera {
  position: Vector3;
  fieldOfView: number;
  readonly #bounds: Bounds;

  /** `bounds` is the park's own land. */
  constructor(position: Vector3, fieldOfView: number, bounds = HOME_BOUNDS) {
    this.#bounds = bounds;
    this.position = position.clone();
    this.fieldOfView = clamp(fieldOfView, PHOTO.narrowest, PHOTO.widest);
  }

  /** Moves the way that it looks, so that looking up and going forward climbs. */
  advance(move: PhotoMove, look: Look, seconds: number, isBuried: Buried): void {
    const { right, forward, up } = move;
    if (right || forward || up) {
      const ahead = lookDirection(look);
      const metres = PHOTO.speed * seconds;
      const next = this.position.clone();
      next.x += (ahead.x * forward + Math.cos(look.yaw) * right) * metres;
      next.y += (ahead.y * forward + up) * metres;
      next.z += (ahead.z * forward - Math.sin(look.yaw) * right) * metres;
      const { minX, maxX, minZ, maxZ } = this.#bounds;
      next.x = clamp(next.x, minX - PHOTO.beyond, maxX + PHOTO.beyond);
      next.y = Math.min(PHOTO.highest, next.y);
      next.z = clamp(next.z, minZ - PHOTO.beyond, maxZ + PHOTO.beyond);
      // Hills push it up, one step at a time, so that it can never get stuck in one.
      for (let step = 0; step < 60 && isBuried(next, PHOTO.lowest); step++) next.y += 0.25;
      this.position = next;
    }
  }

  /** `share` below 1 zooms in. */
  zoom(share: number): void {
    this.zoomTo(this.fieldOfView * share);
  }

  zoomTo(degrees: number): void {
    this.fieldOfView = clamp(degrees, PHOTO.narrowest, PHOTO.widest);
  }

  rotation({ yaw, pitch }: Look): Quaternion {
    return new Quaternion().setFromEuler(new Euler(pitch, yaw, 0, 'YXZ'));
  }
}
