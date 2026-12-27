import {
  BoxGeometry,
  BufferGeometry,
  Color,
  Euler,
  Float32BufferAttribute,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { MaterialName } from '../../../src/rendering/material-names.ts';

/** 0 is full quality. Each level after that is simpler. */
export type Detail = 0 | 1 | 2;
export const DETAILS: readonly Detail[] = [0, 1, 2];

/** Picks a number for the detail level, such as how many sides a post has. */
export const pick = (detail: Detail, full: number, middle: number, far: number): number =>
  [full, middle, far][detail] as number;

export interface Placing {
  readonly at?: readonly [number, number, number];
  /** Radians about X, then Y, then Z. */
  readonly turn?: readonly [number, number, number];
  readonly size?: number | readonly [number, number, number];
  readonly colour?: string | ((x: number, y: number, z: number, normal: Vector3) => string | Color);
  /** Varies the brightness of the whole shape a little, as with separate planks. From 0 to 1. */
  readonly vary?: number;
}

const matrixOf = ({ at = [0, 0, 0], turn = [0, 0, 0], size = 1 }: Placing): Matrix4 =>
  new Matrix4().compose(
    new Vector3(...at),
    new Quaternion().setFromEuler(new Euler(...turn)),
    typeof size === 'number' ? new Vector3(size, size, size) : new Vector3(...size),
  );

/** Repeatable, so that building a model twice gives the same file. */
let seed = 1;
const random = () => {
  seed = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9;
  return ((seed ^ (seed >>> 13)) >>> 0) / 4294967296;
};
export const resetRandom = (): void => void (seed = 1);
export { random };

export interface Extra {
  readonly name: string;
  readonly value: number;
}

/** One piece of a model that moves as a whole. Shapes are joined by material. */
export class Part {
  readonly shapes = new Map<MaterialName, BufferGeometry[]>();

  add(
    material: MaterialName,
    geometry: BufferGeometry,
    placing: Placing = {},
    extras: readonly Extra[] = [],
  ): this {
    const shape = geometry.clone();
    if (!shape.getAttribute('normal')) shape.computeVertexNormals();
    shape.applyMatrix4(matrixOf(placing));
    const position = shape.getAttribute('position');
    const normal = shape.getAttribute('normal');
    const tone = 1 + (random() - 0.5) * 2 * (placing.vary ?? 0);
    const colours = new Float32Array(position.count * 3);
    const existing = placing.colour === undefined ? shape.getAttribute('color') : undefined;
    const colour = new Color();
    const facing = new Vector3();
    for (let index = 0; index < position.count; index++) {
      if (existing) colour.fromBufferAttribute(existing, index);
      else if (typeof placing.colour === 'function') {
        facing.fromBufferAttribute(normal, index);
        colour.set(
          placing.colour(position.getX(index), position.getY(index), position.getZ(index), facing),
        );
      } else colour.set(placing.colour ?? '#ffffff');
      colour.multiplyScalar(tone).toArray(colours, index * 3);
    }
    const clean = new BufferGeometry();
    clean.setAttribute('position', position.clone());
    clean.setAttribute('normal', normal.clone());
    clean.setAttribute('color', new Float32BufferAttribute(colours, 3));
    for (const { name, value } of extras) {
      clean.setAttribute(
        name,
        new Float32BufferAttribute(new Float32Array(position.count).fill(value), 1),
      );
    }
    if (shape.index) clean.setIndex(shape.index.clone());
    const list = this.shapes.get(material);
    if (list) list.push(clean);
    else this.shapes.set(material, [clean]);
    return this;
  }

  /** A box whose sides are split up, so that soft shading has somewhere to go. */
  box(
    material: MaterialName,
    [width, height, depth]: readonly [number, number, number],
    placing: Placing = {},
    grid = 1.2,
  ): this {
    const split = (size: number) => Math.min(24, Math.max(1, Math.round(size / grid)));
    return this.add(
      material,
      new BoxGeometry(width, height, depth, split(width), split(height), split(depth)),
      placing,
    );
  }

  /** Adds everything from another part, moved as one. */
  join(other: Part, placing: Placing = {}): this {
    const matrix = matrixOf(placing);
    for (const [material, shapes] of other.shapes) {
      const list = this.shapes.get(material) ?? [];
      list.push(...shapes.map((shape) => shape.clone().applyMatrix4(matrix)));
      this.shapes.set(material, list);
    }
    return this;
  }
}

export type Parts = Record<string, Part>;

export interface ModelSource {
  /** Builds every moving part at one detail level. */
  build(detail: Detail): Parts;
  /** How strongly corners and gaps are darkened, from 0 to 1. */
  readonly shading?: number;
  /** The parts are never drawn where they are built, so none of them darkens another. */
  readonly isApart?: boolean;
}

/** Joins vertices that are the same, which makes smaller files. */
export const weld = (geometry: BufferGeometry): BufferGeometry => mergeVertices(geometry, 1e-4);

/** A straight bar between two points. */
export function between(
  from: readonly [number, number, number],
  to: readonly [number, number, number],
): Placing & { length: number } {
  const start = new Vector3(...from);
  const along = new Vector3(...to).sub(start);
  const length = along.length();
  const middle = start.clone().addScaledVector(along, 0.5);
  const turn = new Euler().setFromQuaternion(
    new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), along.normalize()),
  );
  return { at: [middle.x, middle.y, middle.z], turn: [turn.x, turn.y, turn.z], length };
}
