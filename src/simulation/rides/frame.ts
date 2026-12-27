import { cross, normalise } from '../vector.ts';
import type { Vector } from '../vector.ts';
import type { PartPose, SeatPose, Stance } from './engine.ts';

/**
 * A place that is turned some way, such as the end of an arm. Engines start from the ground and
 * move and turn one frame after another, from the base of a machine out to its seats.
 */
export interface Frame {
  readonly at: Vector;
  /** Its own three directions. People and models face along -Z, with Y as up. */
  readonly x: Vector;
  readonly y: Vector;
  readonly z: Vector;
}

export type Axis = 'x' | 'y' | 'z';

export const GROUND: Frame = {
  at: { x: 0, y: 0, z: 0 },
  x: { x: 1, y: 0, z: 0 },
  y: { x: 0, y: 1, z: 0 },
  z: { x: 0, y: 0, z: 1 },
};

const blend = (a: Vector, b: Vector, p: number, q: number): Vector => ({
  x: a.x * p + b.x * q,
  y: a.y * p + b.y * q,
  z: a.z * p + b.z * q,
});

/** Moves along the frame's own directions. */
export function move({ at, x, y, z }: Frame, right: number, up: number, back: number): Frame {
  return {
    at: {
      x: at.x + x.x * right + y.x * up + z.x * back,
      y: at.y + x.y * right + y.y * up + z.y * back,
      z: at.z + x.z * right + y.z * up + z.z * back,
    },
    x,
    y,
    z,
  };
}

/** Turns about one of the frame's own directions, in radians, anticlockwise seen from its tip. */
export function turn(frame: Frame, axis: Axis, angle: number): Frame {
  const { at, x, y, z } = frame;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  if (axis === 'x') return { at, x, y: blend(y, z, cos, sin), z: blend(z, y, cos, -sin) };
  if (axis === 'y') return { at, x: blend(x, z, cos, -sin), y, z: blend(z, x, cos, sin) };
  return { at, x: blend(x, y, cos, sin), y: blend(y, x, cos, -sin), z };
}

/** A frame at a point that faces along `forward`, as near to upright as it can be. */
export function facing(at: Vector, forward: Vector, up: Vector = GROUND.y): Frame {
  const ahead = normalise(forward);
  const x = normalise(cross(ahead, up));
  return { at, x, y: cross(x, ahead), z: { x: -ahead.x, y: -ahead.y, z: -ahead.z } };
}

export const radians = (degrees: number): number => (degrees * Math.PI) / 180;

/** Somebody sitting or standing at the frame, and facing along its -Z. */
export function seatAt({ at, y, z }: Frame, stance: Stance = 'sit', calm?: Vector): SeatPose {
  return {
    position: at,
    forward: { x: -z.x, y: -z.y, z: -z.z },
    up: y,
    stance,
    walked: 0,
    ...(calm && { calm }),
  };
}

/** A moving part of the model whose own origin and directions are the frame's. */
export function partAt(part: string, { at, x, y, z }: Frame): PartPose {
  const pitch = Math.asin(Math.min(1, Math.max(-1, -z.y)));
  // Pointing straight up or down, yaw and roll are the same turn, so it all goes into yaw.
  if (Math.abs(z.y) > 0.999999) {
    return { part, position: at, yaw: Math.atan2(-x.z, x.x), pitch, roll: 0 };
  }
  return {
    part,
    position: at,
    yaw: Math.atan2(z.x, z.z),
    pitch,
    roll: Math.atan2(x.y, y.y),
  };
}
