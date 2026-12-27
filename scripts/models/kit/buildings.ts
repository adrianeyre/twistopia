import {
  BoxGeometry,
  BufferGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Path,
  Shape,
  Vector2,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { pick } from './part.ts';
import type { Detail, Part } from './part.ts';
import type { MaterialName } from '../../../src/rendering/material-names.ts';

/** Shapes for small buildings and signs: softened boxes, roof tiles and flat cut-outs. */

type Point = readonly [number, number, number];
type Flat = readonly [number, number];

/** A box with softened edges that is light enough to use dozens of times. */
export const soft = (size: Point, radius: number, detail: Detail): BufferGeometry =>
  detail === 0 ? new RoundedBoxGeometry(...size, 1, radius) : new BoxGeometry(...size);

/** A smooth closed outline through some points. */
export const smooth = (points: readonly Flat[]): Shape =>
  new Shape()
    .moveTo(...(points[0] as Flat))
    .splineThru([...points.slice(1), points[0] as Flat].map(([x, y]) => new Vector2(x, y)));

export const polygon = (points: readonly Flat[]): Shape =>
  new Shape(points.map(([x, y]) => new Vector2(x, y)));

export const circle = (x: number, y: number, radius: number): Shape =>
  new Shape().absarc(x, y, radius, 0, Math.PI * 2, false);

export const hoop = (x: number, y: number, radius: number, inner: number): Shape => {
  const shape = circle(x, y, radius);
  shape.holes.push(new Path().absarc(x, y, inner, 0, Math.PI * 2, true));
  return shape;
};

/** A plain cross, as on a first aid sign. */
export const cross = (size: number, thick: number): Shape => {
  const [far, near] = [size / 2, thick / 2];
  return polygon([
    ...([
      [near, far],
      [-near, far],
      [-near, near],
      [-far, near],
    ] as const),
    ...([
      [-far, -near],
      [-near, -near],
      [-near, -far],
      [near, -far],
    ] as const),
    ...([
      [near, -near],
      [far, -near],
      [far, near],
      [near, near],
    ] as const),
  ]);
};

/** A flat shape cut from a sheet. It faces +Z, with its back at z = 0. */
export const cutout = (
  shape: Shape,
  thick: number,
  detail: Detail,
  curveSegments = pick(detail, 9, 5, 2),
): BufferGeometry =>
  new ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments });

/** One flat side of a roof, seen from outside. */
export interface Slope {
  readonly eave: readonly [left: Point, right: Point];
  readonly ridge: readonly [left: Point, right: Point];
  readonly rows: number;
  /** Width of one tile. */
  readonly tile: number;
  readonly material: MaterialName;
  readonly colour: string;
  /** Fish-scale tiles, or square ones like shingles. */
  readonly round: boolean;
}

/** Covers one side of a roof in overlapping tiles. Tiles are trimmed where the side gets narrower. */
export function tiles(part: Part, slope: Slope, detail: Detail): void {
  const { eave, ridge, tile, material, colour, round } = slope;
  const [a, b, c, d] = [...eave, ...ridge].map((point) => new Vector3(...point)) as [
    Vector3,
    Vector3,
    Vector3,
    Vector3,
  ];
  const along = b.clone().sub(a).normalize();
  const width = b.distanceTo(a);
  const up = c.clone().sub(a);
  const normal = along.clone().cross(up).normalize();
  const [leftTop, rightTop] = [c.clone().sub(a).dot(along), d.clone().sub(a).dot(along)];
  const place = (s: number, v: number, lift: number): Vector3 => {
    const [left, right] = [leftTop * v, width + (rightTop - width) * v];
    return a
      .clone()
      .addScaledVector(up, v)
      .addScaledVector(along, Math.min(right, Math.max(left, s)) - left)
      .addScaledVector(normal, lift);
  };
  const add = (corners: Vector3[], vary: number) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute(
      'position',
      new Float32BufferAttribute(
        corners.flatMap((point) => point.toArray()),
        3,
      ),
    );
    geometry.computeVertexNormals();
    part.add(material, geometry, { colour, vary });
  };
  const flat = (v0: number, v1: number, lift: number) => {
    const [p, q] = [place(-9, v0, lift), place(99, v0, lift)];
    const [r, s] = [place(-9, v1, lift), place(99, v1, lift)];
    return [p, q, s, p, s, r];
  };
  add(flat(0, 1, 0), 0);
  if (detail === 2) return;

  const rows = detail === 0 ? slope.rows : Math.ceil(slope.rows * 0.7);
  const wide = detail === 0 ? tile : tile * 1.5;
  const thick = pick(detail, 0.028, 0.034, 0);
  // The lower edge of a tile, from left to right, as shares of its width and height.
  const edge: readonly Flat[] =
    round && detail === 0
      ? [
          [0, 0.46],
          [0.12, 0.17],
          [0.36, 0.01],
          [0.64, 0.01],
          [0.88, 0.17],
          [1, 0.46],
        ]
      : round
        ? [
            [0, 0.4],
            [0.25, 0.02],
            [0.75, 0.02],
            [1, 0.4],
          ]
        : [
            [0.02, 0],
            [0.98, 0],
          ];
  const count = Math.ceil(width / wide) + 1;
  for (let row = 0; row < rows; row++) {
    const low = row / rows;
    const tall = Math.min(1 - low, 1.5 / rows);
    for (let index = 0; index < count; index++) {
      const start = (width - count * wide) / 2 + (index + (row % 2 ? 0.25 : -0.25)) * wide;
      const outline = edge.map(([x, y]) => {
        const v = low + (y / rows) * 1.5;
        return [start + x * wide, v, thick * (1 - (y * 1.5) / rows / tall)] as const;
      });
      const middle = low + tall / 2;
      if (start + wide * 0.95 < leftTop * middle) continue;
      if (start + wide * 0.05 > width + (rightTop - width) * middle) continue;
      const top = [
        place(start + wide * (round ? 1 : 0.98), low + tall, 0.002),
        place(start + wide * (round ? 0 : 0.02), low + tall, 0.002),
      ] as const;
      const face = outline.map(([s, v, lift]) => place(s, v, lift));
      const corners: Vector3[] = [];
      for (let step = 1; step < face.length; step++) {
        corners.push(top[1], face[step - 1] as Vector3, face[step] as Vector3);
      }
      corners.push(top[1], face[face.length - 1] as Vector3, top[0]);
      // The thickness of the tile, along its lower edge.
      const under = outline.map(([s, v]) => place(s, v, -0.002));
      for (let step = 1; step < face.length; step++) {
        const [p, q] = [face[step - 1] as Vector3, face[step] as Vector3];
        const [r, t] = [under[step - 1] as Vector3, under[step] as Vector3];
        corners.push(r, t, q, r, q, p);
      }
      add(corners, 0.13);
    }
  }
}
