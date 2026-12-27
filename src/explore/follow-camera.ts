import type { Vector } from '../simulation/vector.ts';
import { clearShare } from './colliders.ts';
import type { Collider } from './colliders.ts';

export interface Look {
  /** Radians. 0 looks along -Z, and positive turns left. */
  readonly yaw: number;
  /** Radians. Positive looks up. */
  readonly pitch: number;
}

const RADIANS_PER_PIXEL = 0.0022;
const MAX_PITCH = 1.3;
/** Space kept between the camera and solid objects. Less than the Avatar's radius. */
const CAMERA_MARGIN = 0.25;
const LOWEST_CAMERA = 0.3;

export function turn(look: Look, pixelsRight: number, pixelsDown: number): Look {
  const pitch = look.pitch - pixelsDown * RADIANS_PER_PIXEL;
  return {
    yaw: look.yaw - pixelsRight * RADIANS_PER_PIXEL,
    pitch: Math.min(MAX_PITCH, Math.max(-MAX_PITCH, pitch)),
  };
}

export function lookDirection({ yaw, pitch }: Look): Vector {
  return {
    x: -Math.sin(yaw) * Math.cos(pitch),
    y: Math.sin(pitch),
    z: -Math.cos(yaw) * Math.cos(pitch),
  };
}

/** Says whether a point is inside the ground, with some room to spare. */
export type Buried = (point: Vector, margin: number) => boolean;
const FLAT: Buried = ({ y }, margin) => y < margin;
/** Metres between checks for hills in the way. */
const GROUND_STEP = 0.2;

/** Places a camera behind a point, moving it closer if anything solid or any hill is in the way. */
export function placeBehind(
  pivot: Vector,
  look: Look,
  distance: number,
  colliders: readonly Collider[],
  isBuried: Buried = FLAT,
): Vector {
  const direction = lookDirection(look);
  const behind = (length: number): Vector => ({
    x: pivot.x - direction.x * length,
    y: pivot.y - direction.y * length,
    z: pivot.z - direction.z * length,
  });
  const share = clearShare(pivot, behind(distance), colliders, CAMERA_MARGIN);
  const furthest = distance * share;
  if (isBuried(pivot, LOWEST_CAMERA)) return behind(furthest);
  // Slide in along the line instead of going underground.
  let clear = 0;
  for (let length = GROUND_STEP; clear < furthest; length += GROUND_STEP) {
    const next = Math.min(furthest, length);
    if (!isBuried(behind(next), LOWEST_CAMERA)) {
      clear = next;
      continue;
    }
    let blocked = next;
    for (let turn = 0; turn < 24; turn++) {
      const middle = (clear + blocked) / 2;
      if (isBuried(behind(middle), LOWEST_CAMERA)) blocked = middle;
      else clear = middle;
    }
    break;
  }
  return behind(clear);
}
