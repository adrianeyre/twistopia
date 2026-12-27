import type { Vector } from '../vector.ts';

/** A line on the ground with rounded corners, which cars and people follow. */
export interface Line {
  readonly length: number;
  /** The place at a distance along it, and the level direction that the line runs in there. */
  at(distance: number): { readonly position: Vector; readonly forward: Vector };
  /** The distance of the nearest place on the line. */
  nearest(point: { readonly x: number; readonly z: number }): number;
}

/** Radians between the points that a bend is made from. */
const BEND_STEP = 0.1;

interface Joint {
  readonly position: Vector;
  readonly x: number;
  readonly z: number;
}

/** Joins some points, and rounds off each corner to the given radius where there is room. */
export function lineThrough(corners: readonly Vector[], bend: number, isLoop = false): Line {
  const count = corners.length;
  const corner = (index: number) => corners[((index % count) + count) % count] as Vector;
  const joints: Joint[] = [];
  for (let index = 0; index < count; index++) {
    const here = corner(index);
    const isEnd = !isLoop && (index === 0 || index === count - 1);
    const [before, after] = [corner(index - 1), corner(index + 1)];
    const into = isEnd && index === 0 ? way(here, after) : way(before, here);
    const onward = isEnd && index > 0 ? into : way(here, after);
    const angle = Math.atan2(into.x * onward.z - into.z * onward.x, dotFlat(into, onward));
    const isStraight = isEnd || bend === 0 || Math.abs(angle) < 0.01;
    // Turning right round leaves nothing to round off.
    if (isStraight || Math.abs(angle) > 3) {
      joints.push({ position: here, x: into.x, z: into.z });
      if (!isStraight) joints.push({ position: here, x: onward.x, z: onward.z });
      continue;
    }
    const half = Math.abs(Math.tan(angle / 2));
    const room = Math.min(into.length, onward.length) / 2;
    const reach = Math.min(bend * half, room);
    const radius = reach / half;
    const side = Math.sign(angle);
    const start = { x: here.x - into.x * reach, z: here.z - into.z * reach };
    const steps = Math.max(2, Math.ceil(Math.abs(angle) / BEND_STEP));
    const centre = { x: start.x - into.z * radius * side, z: start.z + into.x * radius * side };
    // The height changes evenly along the way in to the corner, and along the way out of it.
    const [low, high] = [
      here.y - (into.rise * reach) / into.length,
      here.y + (onward.rise * reach) / onward.length,
    ];
    for (let step = 0; step <= steps; step++) {
      const turned = (angle * step) / steps;
      const [cos, sin] = [Math.cos(turned), Math.sin(turned)];
      const [x, z] = [into.x * cos - into.z * sin, into.z * cos + into.x * sin];
      const y = low + ((high - low) * step) / steps;
      joints.push({
        position: { x: centre.x + z * radius * side, y, z: centre.z - x * radius * side },
        x,
        z,
      });
    }
  }
  if (isLoop) joints.push(joints[0] as Joint);
  const lengths = [0];
  joints.slice(1).forEach(({ position }, index) => {
    const from = (joints[index] as Joint).position;
    const size = Math.hypot(position.x - from.x, position.y - from.y, position.z - from.z);
    lengths.push((lengths[index] as number) + size);
  });
  const length = lengths.at(-1) as number;

  const at = (distance: number) => {
    const along = Math.min(length, Math.max(0, distance));
    let [low, high] = [0, lengths.length - 1];
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if ((lengths[middle] as number) <= along) low = middle;
      else high = middle;
    }
    const [a, b] = [joints[low] as Joint, joints[high] as Joint];
    const [from, to] = [lengths[low] as number, lengths[high] as number];
    const share = to > from ? (along - from) / (to - from) : 0;
    const [x, z] = [a.x + (b.x - a.x) * share, a.z + (b.z - a.z) * share];
    const size = Math.hypot(x, z) || 1;
    return {
      position: {
        x: a.position.x + (b.position.x - a.position.x) * share,
        y: a.position.y + (b.position.y - a.position.y) * share,
        z: a.position.z + (b.position.z - a.position.z) * share,
      },
      forward: { x: x / size, y: 0, z: z / size },
    };
  };

  return {
    length,
    at,
    nearest({ x, z }) {
      let [best, least] = [0, Infinity];
      for (let index = 1; index < joints.length; index++) {
        const [a, b] = [(joints[index - 1] as Joint).position, (joints[index] as Joint).position];
        const [dx, dz] = [b.x - a.x, b.z - a.z];
        const size = dx * dx + dz * dz;
        const wanted = size > 0 ? ((x - a.x) * dx + (z - a.z) * dz) / size : 0;
        const share = Math.min(1, Math.max(0, wanted));
        const away = Math.hypot(a.x + dx * share - x, a.z + dz * share - z);
        if (away >= least - 1e-9) continue;
        const from = lengths[index - 1] as number;
        [best, least] = [from + ((lengths[index] as number) - from) * share, away];
      }
      return best;
    },
  };
}

function way(a: Vector, b: Vector) {
  const [x, z] = [b.x - a.x, b.z - a.z];
  const length = Math.hypot(x, z) || 1;
  return { x: x / length, z: z / length, length, rise: b.y - a.y };
}

const dotFlat = (a: { x: number; z: number }, b: { x: number; z: number }) => a.x * b.x + a.z * b.z;
