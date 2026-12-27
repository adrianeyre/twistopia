import type { Vector } from '../simulation/vector.ts';

/** Solid shapes that stop the Avatar and the camera. All of them stand upright. */
export type Collider =
  | {
      readonly shape: 'box';
      readonly min: Vector;
      readonly max: Vector;
    }
  | {
      readonly shape: 'cylinder';
      readonly x: number;
      readonly z: number;
      readonly radius: number;
      readonly bottom: number;
      readonly top: number;
    };

export function box(
  x: number,
  z: number,
  width: number,
  depth: number,
  height: number,
  bottom = 0,
): Collider {
  return {
    shape: 'box',
    min: { x: x - width / 2, y: bottom, z: z - depth / 2 },
    max: { x: x + width / 2, y: bottom + height, z: z + depth / 2 },
  };
}

export function cylinder(
  x: number,
  z: number,
  radius: number,
  bottom: number,
  top: number,
): Collider {
  return { shape: 'cylinder', x, z, radius, bottom, top };
}

const verticalRange = (collider: Collider) =>
  collider.shape === 'box'
    ? { bottom: collider.min.y, top: collider.max.y }
    : { bottom: collider.bottom, top: collider.top };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Moves an upright body of the given size out of one collider, if they overlap. */
export function pushOut(
  position: { x: number; z: number },
  radius: number,
  height: number,
  collider: Collider,
  /** The height that the body stands at. */
  floor = 0,
): { x: number; z: number } {
  const { bottom, top } = verticalRange(collider);
  if (bottom >= floor + height || top <= floor) return position;

  const { x, z } = position;
  let nearestX: number;
  let nearestZ: number;
  let reach = radius;
  if (collider.shape === 'box') {
    const { min, max } = collider;
    nearestX = clamp(x, min.x, max.x);
    nearestZ = clamp(z, min.z, max.z);
    if (nearestX === x && nearestZ === z) {
      // The middle of the body is inside the box, so leave by the nearest side.
      const exits = [
        { distance: x - min.x, x: min.x - radius, z },
        { distance: max.x - x, x: max.x + radius, z },
        { distance: z - min.z, x, z: min.z - radius },
        { distance: max.z - z, x, z: max.z + radius },
      ];
      return exits.reduce((best, exit) => (exit.distance < best.distance ? exit : best));
    }
  } else {
    nearestX = collider.x;
    nearestZ = collider.z;
    reach += collider.radius;
  }
  const awayX = x - nearestX;
  const awayZ = z - nearestZ;
  const distance = Math.hypot(awayX, awayZ);
  if (distance >= reach) return position;
  if (distance === 0) return { x: x + reach, z };
  return { x: nearestX + (awayX / distance) * reach, z: nearestZ + (awayZ / distance) * reach };
}

/** Where a line enters and leaves a range on one axis, as shares of the line's length. */
function crossing(from: number, change: number, min: number, max: number): [number, number] {
  if (change === 0)
    return from >= min && from <= max ? [-Infinity, Infinity] : [Infinity, -Infinity];
  const a = (min - from) / change;
  const b = (max - from) / change;
  return a < b ? [a, b] : [b, a];
}

/**
 * Follows a straight line and returns how far along it the first collider is met, from 0 to 1.
 * Returns 1 if the way is clear. `margin` makes every collider that much bigger.
 */
export function clearShare(
  from: Vector,
  to: Vector,
  colliders: readonly Collider[],
  margin: number,
): number {
  const change = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z };
  let clear = 1;
  for (const collider of colliders) {
    const { bottom, top } = verticalRange(collider);
    const ranges = [crossing(from.y, change.y, bottom - margin, top + margin)];
    if (collider.shape === 'box') {
      const { min, max } = collider;
      ranges.push(crossing(from.x, change.x, min.x - margin, max.x + margin));
      ranges.push(crossing(from.z, change.z, min.z - margin, max.z + margin));
    } else {
      const radius = collider.radius + margin;
      const x = from.x - collider.x;
      const z = from.z - collider.z;
      const a = change.x ** 2 + change.z ** 2;
      const b = x * change.x + z * change.z;
      const c = x ** 2 + z ** 2 - radius ** 2;
      if (a === 0) {
        if (c > 0) continue;
      } else {
        const root = b ** 2 - a * c;
        if (root < 0) continue;
        ranges.push([(-b - Math.sqrt(root)) / a, (-b + Math.sqrt(root)) / a]);
      }
    }
    const enter = Math.max(...ranges.map(([start]) => start));
    const leave = Math.min(...ranges.map(([, end]) => end));
    if (enter <= leave && leave >= 0 && enter < clear) clear = Math.max(0, enter);
  }
  return clear;
}
