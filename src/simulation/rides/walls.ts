import type { Wall } from './engine.ts';

interface Listed {
  readonly from: readonly [number, number];
  readonly to: readonly [number, number];
  readonly thick?: number | undefined;
  readonly bottom?: number | undefined;
  readonly top?: number | undefined;
}

/** Turns walls that are written as lines into solid blocks, with square ends that fill corners. */
export const wallsOf = (motion: {
  readonly wall: { readonly thick: number; readonly height: number };
  readonly walls: readonly Listed[];
}): Wall[] =>
  motion.walls.map(({ from, to, thick = motion.wall.thick, bottom = 0, top }) => ({
    x: (from[0] + to[0]) / 2,
    z: (from[1] + to[1]) / 2,
    width: Math.abs(to[0] - from[0]) + thick,
    depth: Math.abs(to[1] - from[1]) + thick,
    bottom,
    top: top ?? bottom + motion.wall.height,
  }));

/** Rides are turned by quarter turns, and a wall at any other angle could not be turned with them. */
export const slantedWalls = (walls: readonly Listed[]): string[] =>
  walls
    .filter(({ from, to }) => from[0] !== to[0] && from[1] !== to[1])
    .map(({ from, to }) => `the wall from ${from.join()} to ${to.join()} is at an angle`);

/** How far a point is from a wall, seen from above. Below 0 is inside it. */
export function wallDistance(wall: Wall, x: number, z: number): number {
  const dx = Math.abs(x - wall.x) - wall.width / 2;
  const dz = Math.abs(z - wall.z) - wall.depth / 2;
  return Math.hypot(Math.max(0, dx), Math.max(0, dz)) + Math.min(0, Math.max(dx, dz));
}
