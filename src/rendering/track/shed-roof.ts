import { Color, Float32BufferAttribute } from 'three';
import type { BufferGeometry } from 'three';
import type { Shed } from '../../simulation/coaster/shed.ts';
import { TILE, tileAt, tileKey, tileMiddle, tileOf } from '../../simulation/grid.ts';
import { meshOf } from './shapes.ts';

/**
 * The top of the building over an indoor Coaster. Most Players look down on it, so it curves,
 * slopes or drifts in from every edge instead of being one flat sheet.
 */

/** How a roof goes up from its edges. Distances are in metres from the nearest edge. */
export interface RoofShape {
  /** Height over the ceiling, for a distance from the edge and a place in the park. */
  readonly rise: (distance: number, x: number, z: number) => number;
  /** The paint, for the same, with how steep the roof is there from 0 to 1. */
  readonly paint: (distance: number, x: number, z: number, steep: number) => Color;
  /** Flat faces, as on ice, in place of a smooth curve. */
  readonly isFaceted?: true;
}

/** Squares along each side of a tile. */
const SPLIT = 4;
/** No roof slopes further in than this. */
export const DEEPEST = TILE * 2;

/** The distance from a place on one tile to the nearest edge of its roof, up to `DEEPEST`. */
export function fromEdge({ tops }: Shed, key: number, x: number, z: number): number {
  const tile = tileOf(key);
  const top = tops.get(key) as number;
  let nearest = DEEPEST;
  for (let dx = -2; dx <= 2; dx++) {
    for (let dz = -2; dz <= 2; dz++) {
      const other = { x: tile.x + dx, z: tile.z + dz };
      // A higher part of the building is a wall to stand against, and not an edge.
      if ((tops.get(tileKey(other)) ?? -Infinity) > top - 0.01) continue;
      const middle = tileMiddle(other);
      const [ax, az] = [Math.abs(x - middle.x), Math.abs(z - middle.z)];
      const [gapX, gapZ] = [Math.max(0, ax - TILE / 2), Math.max(0, az - TILE / 2)];
      // The larger of the two keeps corners square, so that slopes meet along a clean line.
      nearest = Math.min(nearest, Math.max(gapX, gapZ));
    }
  }
  return nearest;
}

/** The top of the building, as one shape. */
export function roofOf(shed: Shed, shape: RoofShape): BufferGeometry {
  const [positions, colours, indices]: [number[], number[], number[]] = [[], [], []];
  const step = TILE / SPLIT;
  for (const [key, top] of shed.tops) {
    const middle = tileMiddle(tileOf(key));
    const corners = Array.from({ length: (SPLIT + 1) ** 2 }, (_, index) => {
      const x = middle.x - TILE / 2 + (index % (SPLIT + 1)) * step;
      const z = middle.z - TILE / 2 + Math.floor(index / (SPLIT + 1)) * step;
      const distance = fromEdge(shed, key, x, z);
      return { x, z, distance, y: top + shape.rise(distance, x, z) };
    });
    for (let index = 0; index < SPLIT * SPLIT; index++) {
      const a = Math.floor(index / SPLIT) * (SPLIT + 1) + (index % SPLIT);
      const square = [a, a + SPLIT + 1, a + 1, a + SPLIT + 2].map(
        (corner) => corners[corner] as (typeof corners)[number],
      );
      const mean = (field: 'x' | 'z' | 'distance') =>
        square.reduce((sum, corner) => sum + corner[field], 0) / 4;
      const ys = square.map(({ y }) => y);
      const steep = Math.min(1, (Math.max(...ys) - Math.min(...ys)) / step);
      const { r, g, b } = shape.paint(mean('distance'), mean('x'), mean('z'), steep);
      const first = positions.length / 3;
      const order = shape.isFaceted ? [0, 1, 2, 2, 1, 3] : [0, 1, 2, 3];
      for (const corner of order) {
        const { x, y, z } = square[corner] as (typeof corners)[number];
        positions.push(x, y, z);
        colours.push(r, g, b);
      }
      if (shape.isFaceted) {
        indices.push(first, first + 1, first + 2, first + 3, first + 4, first + 5);
      } else indices.push(first, first + 1, first + 2, first + 2, first + 1, first + 3);
    }
  }
  const geometry = meshOf(
    positions,
    shape.isFaceted ? undefined : slopes(shed, shape, positions),
    indices,
  );
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
  return geometry;
}

/** Normals worked out from the shape itself, so that there are no seams between squares. */
function slopes(shed: Shed, { rise }: RoofShape, positions: readonly number[]): number[] {
  const near = 0.2;
  const normals: number[] = [];
  for (let index = 0; index < positions.length; index += 3) {
    const [x, z] = [positions[index] as number, positions[index + 2] as number];
    // Four corners in a row belong to one square, so their middle says which tile they are on.
    const first = Math.floor(index / 12) * 12;
    const middle = (axis: number) =>
      ((positions[first + axis] as number) + (positions[first + 9 + axis] as number)) / 2;
    const key = tileKey(tileAt(middle(0), middle(2)));
    const at = (px: number, pz: number) => rise(fromEdge(shed, key, px, pz), px, pz);
    const dx = (at(x + near, z) - at(x - near, z)) / (near * 2);
    const dz = (at(x, z + near) - at(x, z - near)) / (near * 2);
    const size = Math.hypot(dx, 1, dz);
    normals.push(-dx / size, 1 / size, -dz / size);
  }
  return normals;
}
