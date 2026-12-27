import {
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import type { BufferGeometry } from 'three';
import type { Vector } from '../../simulation/vector.ts';
import { materialFor } from '../models/materials.ts';
import type { MaterialName } from '../material-names.ts';

/** Each one is a metre across and a metre long, along Z. */
const SHAPES = {
  square: new BoxGeometry(1, 1, 1),
  round: new CylinderGeometry(0.5, 0.5, 1, 10).rotateX(Math.PI / 2),
  /** A crystal, with its point at +Z. */
  spike: new ConeGeometry(0.5, 1, 6).rotateX(Math.PI / 2).toNonIndexed(),
  /** A hoop to pass through. */
  hoop: new TorusGeometry(0.5, 0.035, 8, 40),
  ball: new SphereGeometry(0.5, 20, 14),
  /** Small enough to use by the thousand. */
  spark: new IcosahedronGeometry(0.5, 0),
} satisfies Record<string, BufferGeometry>;
SHAPES.spike.computeVertexNormals();
export type TimberShape = keyof typeof SHAPES;

const [start, along, side, up] = Array.from({ length: 4 }, () => new Vector3()) as [
  Vector3,
  Vector3,
  Vector3,
  Vector3,
];
const matrix = new Matrix4();
const basis = new Matrix4();
const turn = new Quaternion();

/** Collects many straight pieces of wood or metal, then draws them all at once. */
export class Timbers {
  readonly #matrices: number[] = [];
  readonly #colours: number[] = [];
  readonly #colour = new Color();
  readonly #shape: TimberShape;
  readonly #vary: number;
  #seed = 1;

  /** `vary` is how much the shade changes from one to the next. Paint varies less than wood. */
  constructor(shape: TimberShape = 'square', vary = 0.24) {
    this.#shape = shape;
    this.#vary = vary;
  }

  /** A bar from one point to another. `face` is roughly the way that its height points. */
  bar(
    from: Vector,
    to: Vector,
    width: number,
    height: number,
    colour: string,
    face?: Vector,
  ): void {
    start.copy(from);
    along.copy(to).sub(start);
    const length = along.length();
    if (length < 0.01) return;
    along.divideScalar(length);
    if (face) up.copy(face);
    else up.set(0, 1, 0);
    if (Math.abs(up.dot(along)) > 0.98) up.set(1, 0, 0);
    side.crossVectors(up, along).normalize();
    up.crossVectors(along, side);
    basis.makeBasis(side, up, along);
    turn.setFromRotationMatrix(basis);
    start.addScaledVector(along, length / 2);
    matrix.compose(start, turn, side.set(width, height, length));
    this.#matrices.push(...matrix.elements);
    // Each plank is its own shade, always the same for the same layout.
    this.#seed = (Math.imul(this.#seed, 48271) >>> 0) % 2147483647;
    const shade = 1 - this.#vary * 0.58 + (this.#seed / 2147483647) * this.#vary;
    this.#colour.set(colour).multiplyScalar(shade);
    this.#colours.push(this.#colour.r, this.#colour.g, this.#colour.b);
  }

  get count(): number {
    return this.#matrices.length / 16;
  }

  build(material: MaterialName): InstancedMesh {
    const { count } = this;
    const geometry = SHAPES[this.#shape].clone();
    geometry.setAttribute('color', whiteFor(geometry.getAttribute('position').count));
    geometry.setAttribute(
      'instanceFade',
      new InstancedBufferAttribute(new Float32Array(Math.max(1, count)).fill(1), 1),
    );
    const mesh = new InstancedMesh(geometry, materialFor(material, false), Math.max(1, count));
    mesh.count = count;
    mesh.instanceMatrix.array.set(this.#matrices);
    mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(Math.max(3, count * 3)), 3);
    mesh.instanceColor.array.set(this.#colours);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    return mesh;
  }
}

const whiteFor = (count: number) =>
  new Float32BufferAttribute(new Float32Array(count * 3).fill(1), 3);
