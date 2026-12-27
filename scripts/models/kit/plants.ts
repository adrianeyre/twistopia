import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  Float32BufferAttribute,
  SphereGeometry,
  Vector3,
} from 'three';
import { random } from './part.ts';

type Point = readonly [number, number, number];

/** Shapes for things that grow: leaves, petals, trunks and stems. */

export const spread = (low: number, high: number): number => low + random() * (high - low);
export const choose = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)] as T;

export interface Blade {
  readonly base: Vector3;
  readonly tip: Vector3;
  readonly width: number;
  /** Which way the light treats it as facing. Leaves that share a clump should agree. */
  readonly facing: Vector3;
  readonly colour: Color | string;
  /** Where along its length it is widest, from 0 to 1. */
  readonly widest?: number;
  /** How far its middle lifts above the straight line, which bends it over. */
  readonly lift?: number;
  /** How wide the tip is, as a share of the width. A petal has a blunt tip. */
  readonly blunt?: number;
}

/** Collects many flat leaves or petals into one shape. Every one can be seen from both sides. */
export class Blades {
  readonly #positions: number[] = [];
  readonly #normals: number[] = [];
  readonly #colours: number[] = [];
  readonly #paint = new Color();

  /** One triangle, seen from the side where its corners run anticlockwise. */
  triangle(corners: readonly Vector3[], facing: Vector3, colour: Color | string): void {
    this.#paint.set(colour);
    for (const corner of corners) {
      this.#positions.push(corner.x, corner.y, corner.z);
      this.#normals.push(facing.x, facing.y, facing.z);
      this.#colours.push(this.#paint.r, this.#paint.g, this.#paint.b);
    }
  }

  add({ base, tip, width, facing, colour, widest = 0.45, lift = 0, blunt = 0 }: Blade): void {
    const along = tip.clone().sub(base);
    const across = new Vector3().crossVectors(along, facing);
    if (across.lengthSq() < 1e-10) across.set(1, 0, 0);
    across.normalize().multiplyScalar(width / 2);
    const middle = base.clone().addScaledVector(along, widest).addScaledVector(facing, lift);
    const [left, right] = [middle.clone().sub(across), middle.clone().add(across)];
    const faces = [[base, right, left]];
    if (blunt > 0) {
      const [tipLeft, tipRight] = [
        tip.clone().addScaledVector(across, -blunt),
        tip.clone().addScaledVector(across, blunt),
      ];
      faces.push([left, right, tipRight], [left, tipRight, tipLeft]);
    } else faces.push([left, right, tip]);
    const light = facing.clone().normalize();
    for (const [a, b, c] of faces as [Vector3, Vector3, Vector3][]) {
      this.triangle([a, b, c], light, colour);
      this.triangle([a, c, b], light, colour);
    }
  }

  /** An open flower with petals round a raised middle, facing along `up`. */
  bloom(at: Vector3, up: Vector3, radius: number, petals: number, colour: string, eye: string) {
    const side = new Vector3(0.3, 0.1, 1).cross(up).normalize();
    const front = new Vector3().crossVectors(up, side);
    const round = (angle: number, out: number, rise: number) =>
      at
        .clone()
        .addScaledVector(side, Math.sin(angle) * out)
        .addScaledVector(front, Math.cos(angle) * out)
        .addScaledVector(up, rise);
    const start = random() * 6;
    for (let petal = 0; petal < petals; petal++) {
      const angle = start + (petal / petals) * Math.PI * 2;
      const light = 0.86 + random() * 0.2;
      this.add({
        base: round(angle, radius * 0.12, 0),
        tip: round(angle, radius, radius * 0.2),
        width: (radius * 5.2) / petals,
        facing: round(angle, 0.35, 1).sub(at).normalize(),
        colour: new Color(colour).multiplyScalar(light),
        widest: 0.66,
        blunt: 0.5,
      });
    }
    const sides = petals > 5 ? 6 : 4;
    const top = round(0, 0, radius * 0.3);
    for (let index = 0; index < sides; index++) {
      const edge = (offset: number) =>
        round(((index + offset) / sides) * Math.PI * 2, radius * 0.34, radius * 0.1);
      this.triangle([top, edge(1), edge(0)], up, eye);
    }
  }

  geometry(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.#positions, 3));
    geometry.setAttribute('normal', new Float32BufferAttribute(this.#normals, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(this.#colours, 3));
    return geometry;
  }
}

export interface Sweep {
  readonly path: readonly Point[];
  readonly rows: number;
  readonly sides: number;
  /** How thick it is, for a place along it from 0 to 1, and for each side. */
  readonly radius: (along: number, side: number, row: number) => number;
  /** Whole turns that the sides make along the length, as in a rope. */
  readonly twist?: number;
  /** Which sides to include. Leaving some out allows stripes of another colour. */
  readonly only?: (side: number) => boolean;
}

/** A long round shape along a curve, such as a trunk, a rope or a striped pole. */
export function sweep({ path, rows, sides, radius, twist = 0, only }: Sweep): BufferGeometry {
  const curve = new CatmullRomCurve3(path.map((point) => new Vector3(...point)));
  const { normals, binormals } = curve.computeFrenetFrames(rows);
  const [positions, indices]: [number[], number[]] = [[], []];
  for (let row = 0; row <= rows; row++) {
    const along = row / rows;
    const centre = curve.getPointAt(along);
    for (let side = 0; side < sides; side++) {
      const angle = (side / sides + along * twist) * Math.PI * 2;
      const size = radius(along, side, row);
      const point = centre
        .clone()
        .addScaledVector(normals[row] as Vector3, Math.cos(angle) * size)
        .addScaledVector(binormals[row] as Vector3, Math.sin(angle) * size);
      positions.push(point.x, point.y, point.z);
      if (row === rows || (only && !only(side))) continue;
      const [a, b] = [row * sides + side, row * sides + ((side + 1) % sides)];
      indices.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Trims the corners of an outline, so that a turned shape keeps its edges crisp. */
export function crisp(
  points: readonly (readonly [number, number])[],
  trim = 0.005,
): (readonly [number, number])[] {
  return points.flatMap((point, index) => {
    const [before, after] = [points[index - 1], points[index + 1]];
    if (!before || !after) return [point];
    const towards = (other: readonly [number, number]) => {
      const [x, y] = [other[0] - point[0], other[1] - point[1]];
      const share = Math.min(0.4, trim / Math.hypot(x, y));
      return [point[0] + x * share, point[1] + y * share] as const;
    };
    return [towards(before), towards(after)];
  });
}

/** A lumpy ball that stands for a clump of leaves from far away. */
export function clump(size: Point, sides: number, rows: number, rough: number): BufferGeometry {
  const geometry = new SphereGeometry(1, sides, rows);
  const position = geometry.getAttribute('position');
  for (let index = 0; index < position.count; index++) {
    const [x, y, z] = [position.getX(index), position.getY(index), position.getZ(index)];
    // The same place always moves by the same amount, so that the seam stays closed.
    const wave = Math.sin(x * 5.1 + size[0] * 40) * Math.cos(z * 4.3 + y * 3.7 + size[1] * 30);
    const lump = 1 + rough * wave;
    position.setXYZ(index, x * lump * size[0], y * lump * size[1], z * lump * size[2]);
  }
  return geometry;
}
