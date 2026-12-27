import { FIELD_OF_VIEW } from '../explore/ride-camera.ts';
import { landHeight } from '../simulation/building/land.ts';
import { HOME_BOUNDS } from '../simulation/building/plots.ts';
import type { Bounds } from '../simulation/building/plots.ts';
import type { Land } from '../simulation/building/land.ts';
import type { Vector } from '../simulation/vector.ts';

/** How far the camera may go. It always stays above the ground and looks at the park. */
export const CAMERA_LIMITS = {
  nearest: 7,
  furthest: 190,
  /** Radians above the horizon. */
  lowest: 0.16,
  highest: 1.5,
} as const;

const TURN_PER_PIXEL = 0.0052;
const ZOOM_PER_NOTCH = 0.0013;
/** Higher follows the mouse more tightly. */
const FOLLOW = 16;

export interface BuildCameraState {
  /** The point on the ground that the camera looks at. */
  readonly x: number;
  readonly z: number;
  /** Radians. 0 looks along -Z, and positive turns left. */
  readonly yaw: number;
  /** Radians above the horizon. */
  readonly tilt: number;
  readonly distance: number;
}

export interface Ray {
  readonly from: Vector;
  readonly along: Vector;
}

/** Room kept between the camera and any hill under it, in metres. */
const ABOVE_HILLS = 1.5;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** `bounds` holds the point that the camera looks at. */
export function limit(
  { x, z, yaw, tilt, distance }: BuildCameraState,
  { minX, maxX, minZ, maxZ }: Bounds,
): BuildCameraState {
  const { nearest, furthest, lowest, highest } = CAMERA_LIMITS;
  return {
    x: clamp(x, minX, maxX),
    z: clamp(z, minZ, maxZ),
    yaw,
    tilt: clamp(tilt, lowest, highest),
    distance: clamp(distance, nearest, furthest),
  };
}

/** The camera of build view: it circles, slides and zooms round a point on the ground. */
export class BuildCamera {
  goal: BuildCameraState;
  /** What is drawn, which glides after the goal. */
  now: BuildCameraState;
  /** The ground that it circles over. */
  land: Land = {};
  /** The park's own land, which it stays over. */
  bounds: Bounds = HOME_BOUNDS;
  /** Height of the point that it looks at. */
  #height = 0;

  constructor(start: BuildCameraState) {
    this.goal = limit(start, this.bounds);
    this.now = this.goal;
  }

  orbit(pixelsRight: number, pixelsDown: number): void {
    this.goal = limit(
      {
        ...this.goal,
        yaw: this.goal.yaw - pixelsRight * TURN_PER_PIXEL,
        tilt: this.goal.tilt + pixelsDown * TURN_PER_PIXEL,
      },
      this.bounds,
    );
  }

  /** Slides the ground with the mouse. `screenHeight` is in pixels. */
  pan(pixelsRight: number, pixelsDown: number, screenHeight: number): void {
    const metres =
      (2 * this.now.distance * Math.tan((FIELD_OF_VIEW * Math.PI) / 360)) / screenHeight;
    this.slide(
      -pixelsRight * metres,
      (pixelsDown * metres) / Math.max(0.35, Math.sin(this.now.tilt)),
    );
  }

  /** Moves by metres to the camera's right, and forwards. */
  slide(right: number, forward: number): void {
    const { x, z, yaw } = this.goal;
    this.goal = limit(
      {
        ...this.goal,
        x: x + right * Math.cos(yaw) - forward * Math.sin(yaw),
        z: z - right * Math.sin(yaw) - forward * Math.cos(yaw),
      },
      this.bounds,
    );
  }

  zoom(notches: number): void {
    this.goal = limit(
      {
        ...this.goal,
        distance: this.goal.distance * Math.exp(notches * ZOOM_PER_NOTCH),
      },
      this.bounds,
    );
  }

  /** Follows two fingers, so that the ground stays under them. */
  pinch(spread: number, twist: number): void {
    const { yaw, distance } = this.goal;
    this.goal = limit({ ...this.goal, yaw: yaw + twist, distance: distance / spread }, this.bounds);
  }

  lookAt(x: number, z: number, distance = this.goal.distance): void {
    this.goal = limit({ ...this.goal, x, z, distance }, this.bounds);
  }

  /** Follows the goal. `isInstant` is for Players who asked for less motion. */
  advance(seconds: number, isInstant = false): void {
    const share = isInstant ? 1 : 1 - Math.exp(-FOLLOW * seconds);
    const mix = (key: keyof BuildCameraState) =>
      this.now[key] + (this.goal[key] - this.now[key]) * share;
    this.now = {
      x: mix('x'),
      z: mix('z'),
      yaw: mix('yaw'),
      tilt: mix('tilt'),
      distance: mix('distance'),
    };
    this.#height += (landHeight(this.land, this.goal.x, this.goal.z) - this.#height) * share;
  }

  get position(): Vector {
    const { yaw, tilt, distance } = this.now;
    const x = this.now.x + Math.sin(yaw) * Math.cos(tilt) * distance;
    const z = this.now.z + Math.cos(yaw) * Math.cos(tilt) * distance;
    const lowest = landHeight(this.land, x, z) + ABOVE_HILLS;
    return { x, y: Math.max(lowest, this.#height + Math.sin(tilt) * distance), z };
  }

  /** The line from the camera through a place on the screen. Both run from -1 to 1. */
  ray(across: number, up: number, aspect: number): Ray {
    const { yaw, tilt } = this.now;
    const high = Math.tan((FIELD_OF_VIEW * Math.PI) / 360) * up;
    const wide = Math.tan((FIELD_OF_VIEW * Math.PI) / 360) * aspect * across;
    const [cosTilt, sinTilt] = [Math.cos(tilt), Math.sin(tilt)];
    // Forward, right and up of a camera that looks down by the tilt.
    const flat = cosTilt + high * sinTilt;
    const along = {
      x: -Math.sin(yaw) * flat + Math.cos(yaw) * wide,
      y: -sinTilt + high * cosTilt,
      z: -Math.cos(yaw) * flat - Math.sin(yaw) * wide,
    };
    const size = Math.hypot(along.x, along.y, along.z);
    return {
      from: this.position,
      along: { x: along.x / size, y: along.y / size, z: along.z / size },
    };
  }
}
