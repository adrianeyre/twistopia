import { BufferGeometry, Color, Float32BufferAttribute } from 'three';

/**
 * Sculpts smooth, rounded shapes, such as animals and people. A shape is a function that gives the
 * distance from any point to its surface, negative inside. Shapes blend into each other softly.
 */
export type Form = (x: number, y: number, z: number) => number;
type Point = readonly [number, number, number];

export const ball =
  ([cx, cy, cz]: Point, radius: number): Form =>
  (x, y, z) =>
    Math.hypot(x - cx, y - cy, z - cz) - radius;

export const egg =
  ([cx, cy, cz]: Point, [rx, ry, rz]: Point): Form =>
  (x, y, z) => {
    const [px, py, pz] = [(x - cx) / rx, (y - cy) / ry, (z - cz) / rz];
    const inside = Math.hypot(px, py, pz);
    const slope = Math.hypot(px / rx, py / ry, pz / rz);
    return slope < 1e-9 ? -Math.min(rx, ry, rz) : (inside * (inside - 1)) / slope;
  };

/** A limb between two points, which can be thicker at one end. */
export const limb = (a: Point, b: Point, ra: number, rb = ra): Form => {
  const [bx, by, bz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const size = bx * bx + by * by + bz * bz;
  return (x, y, z) => {
    const [px, py, pz] = [x - a[0], y - a[1], z - a[2]];
    const along = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / size));
    const radius = ra + (rb - ra) * along;
    return Math.hypot(px - bx * along, py - by * along, pz - bz * along) - radius;
  };
};

export const slab =
  ([cx, cy, cz]: Point, [hx, hy, hz]: Point, round: number): Form =>
  (x, y, z) => {
    const dx = Math.abs(x - cx) - hx + round;
    const dy = Math.abs(y - cy) - hy + round;
    const dz = Math.abs(z - cz) - hz + round;
    return (
      Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)) +
      Math.min(Math.max(dx, dy, dz), 0) -
      round
    );
  };

/** Joins shapes, blending the seams over the given distance. */
export const blend =
  (softness: number, ...forms: readonly Form[]): Form =>
  (x, y, z) => {
    let distance = Infinity;
    for (const form of forms) {
      const next = form(x, y, z);
      const share = Math.max(0, softness - Math.abs(distance - next)) / softness;
      distance = Math.min(distance, next) - (share * share * softness) / 4;
    }
    return distance;
  };

export const carve =
  (softness: number, form: Form, ...cuts: readonly Form[]): Form =>
  (x, y, z) => {
    let distance = form(x, y, z);
    for (const cut of cuts) {
      const away = -cut(x, y, z);
      const share = Math.max(0, softness - Math.abs(distance - away)) / softness;
      distance = Math.max(distance, away) + (share * share * softness) / 4;
    }
    return distance;
  };

/** The same shape on both sides, reflected left to right. */
export const mirrored =
  (form: Form): Form =>
  (x, y, z) =>
    form(Math.abs(x), y, z);

const CORNERS = Array.from({ length: 8 }, (_, index) => [index & 1, (index >> 1) & 1, index >> 2]);
const EDGES: [number, number][] = [];
for (let a = 0; a < 8; a++) {
  for (const bit of [1, 2, 4]) if (!(a & bit)) EDGES.push([a, a | bit]);
}

/** Turns a form into a mesh with the "surface nets" method. `cell` is the size of its detail. */
export function sculpt(
  form: Form,
  low: Point,
  high: Point,
  cell: number,
  colour: (x: number, y: number, z: number) => string,
): BufferGeometry {
  const count = [0, 1, 2].map(
    (axis) => Math.ceil(((high[axis] as number) - (low[axis] as number)) / cell) + 1,
  ) as [number, number, number];
  const [nx, ny, nz] = count;
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const field = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        field[at(i, j, k)] = form(low[0] + i * cell, low[1] + j * cell, low[2] + k * cell);
      }
    }
  }
  const vertexOf = new Int32Array(nx * ny * nz).fill(-1);
  const positions: number[] = [];
  for (let k = 0; k < nz - 1; k++) {
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        const values = CORNERS.map(
          ([a, b, c]) => field[at(i + (a ?? 0), j + (b ?? 0), k + (c ?? 0))] as number,
        );
        const inside = values.filter((value) => value < 0).length;
        if (inside === 0 || inside === 8) continue;
        const sum = [0, 0, 0];
        let crossings = 0;
        for (const [a, b] of EDGES) {
          const [va, vb] = [values[a] as number, values[b] as number];
          if (va < 0 === vb < 0) continue;
          const share = va / (va - vb);
          const [ca, cb] = [CORNERS[a] as number[], CORNERS[b] as number[]];
          for (let axis = 0; axis < 3; axis++) {
            const start = ca[axis] as number;
            sum[axis] = (sum[axis] as number) + start + ((cb[axis] as number) - start) * share;
          }
          crossings++;
        }
        vertexOf[at(i, j, k)] = positions.length / 3;
        [i, j, k].forEach((index, axis) => {
          positions.push(
            (low[axis] as number) + (index + (sum[axis] as number) / crossings) * cell,
          );
        });
      }
    }
  }
  const indices: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) indices.push(a, c, b, a, d, c);
    else indices.push(a, b, c, a, c, d);
  };
  const v = (i: number, j: number, k: number) => vertexOf[at(i, j, k)] as number;
  for (let k = 1; k < nz - 1; k++) {
    for (let j = 1; j < ny - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const here = (field[at(i, j, k)] as number) < 0;
        if (here !== (field[at(i + 1, j, k)] as number) < 0) {
          quad(v(i, j - 1, k - 1), v(i, j, k - 1), v(i, j, k), v(i, j - 1, k), !here);
        }
        if (here !== (field[at(i, j + 1, k)] as number) < 0) {
          quad(v(i - 1, j, k - 1), v(i - 1, j, k), v(i, j, k), v(i, j, k - 1), !here);
        }
        if (here !== (field[at(i, j, k + 1)] as number) < 0) {
          quad(v(i - 1, j - 1, k), v(i, j - 1, k), v(i, j, k), v(i - 1, j, k), !here);
        }
      }
    }
  }
  const normals: number[] = [];
  const colours: number[] = [];
  const step = cell * 0.25;
  const paint = new Color();
  for (let index = 0; index < positions.length; index += 3) {
    const [x, y, z] = positions.slice(index, index + 3) as [number, number, number];
    // Slide each vertex on to the true surface, which removes the last steps of the grid.
    const slope = [
      form(x + step, y, z) - form(x - step, y, z),
      form(x, y + step, z) - form(x, y - step, z),
      form(x, y, z + step) - form(x, y, z - step),
    ] as const;
    const size = Math.hypot(...slope) || 1;
    const off = Math.max(-cell / 2, Math.min(cell / 2, form(x, y, z)));
    positions[index] = x - (slope[0] / size) * off;
    positions[index + 1] = y - (slope[1] / size) * off;
    positions[index + 2] = z - (slope[2] / size) * off;
    normals.push(slope[0] / size, slope[1] / size, slope[2] / size);
    colours.push(...paint.set(colour(x, y, z)).toArray());
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
  geometry.setIndex(indices);
  return geometry;
}
