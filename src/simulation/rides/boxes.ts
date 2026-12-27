import { cross, dot, length, subtract } from '../vector.ts';
import type { Vector } from '../vector.ts';
import type { Frame } from './frame.ts';

/** The space that something solid fills. Used to prove that moving things never meet. */
export interface Box {
  /** Its middle, and the way that it is turned. */
  readonly frame: Frame;
  /** Half its size along the frame's X, Y and Z. */
  readonly half: readonly [number, number, number];
}

const axes = ({ frame }: Box): [Vector, Vector, Vector] => [frame.x, frame.y, frame.z];

/** How far a box reaches from its middle along a direction. */
const reach = (box: Box, along: Vector): number =>
  axes(box).reduce(
    (sum, axis, index) => sum + Math.abs(dot(axis, along)) * (box.half[index] ?? 0),
    0,
  );

/**
 * Whether two boxes overlap. If there is a flat gap between them, it can always be seen by looking
 * along a side of one of them, or across an edge of each.
 */
export function overlap(a: Box, b: Box): boolean {
  const apart = subtract(b.frame.at, a.frame.at);
  // Most pairs are nowhere near each other.
  if (length(apart) > Math.hypot(...a.half) + Math.hypot(...b.half)) return false;
  const [mine, yours] = [axes(a), axes(b)];
  const ways = [
    ...mine,
    ...yours,
    ...mine.flatMap((one) => yours.map((other) => cross(one, other))),
  ];
  return ways.every(
    (way) => length(way) < 1e-6 || Math.abs(dot(apart, way)) < reach(a, way) + reach(b, way),
  );
}

/** The eight corners of a box. */
export function corners({ frame: { at, x, y, z }, half }: Box): Vector[] {
  return Array.from({ length: 8 }, (_, index) => {
    const [p, q, r] = half.map((size, axis) => (index & (1 << axis) ? size : -size)) as [
      number,
      number,
      number,
    ];
    return {
      x: at.x + x.x * p + y.x * q + z.x * r,
      y: at.y + x.y * p + y.y * q + z.y * r,
      z: at.z + x.z * p + y.z * q + z.z * r,
    };
  });
}
