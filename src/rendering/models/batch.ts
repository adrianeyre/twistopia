import { Color, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh } from 'three';
import type { Matrix4 } from 'three';
import type { Model } from './library.ts';
import { materialFor } from './materials.ts';

const FIRST_CAPACITY = 4;

/** Colours for one copy of a model whose clothes and skin differ from copy to copy. */
export interface Tint {
  readonly skin: Color;
  readonly cloth: Color;
}

const PLAIN = new Color('#ffffff');
const tintFor = (surface: string, tint: Tint): Color =>
  surface === 'skin' ? tint.skin : surface === 'cloth' || surface === 'matte' ? tint.cloth : PLAIN;

/** Every copy of one shape, drawn together in a single call. */
class ShapeBatch {
  mesh: InstancedMesh;
  readonly #parent: Group;
  readonly #surface: string;
  #fades: InstancedBufferAttribute;
  #count = 0;

  constructor(parent: Group, mesh: InstancedMesh, surface: string) {
    this.#parent = parent;
    this.#surface = surface;
    this.mesh = mesh;
    this.#fades = new InstancedBufferAttribute(new Float32Array(FIRST_CAPACITY), 1);
    this.#adopt(mesh, FIRST_CAPACITY);
  }

  begin(): void {
    this.#count = 0;
  }

  add(matrix: Matrix4, fade: number, tint: Tint | undefined): void {
    if (this.#count >= this.mesh.instanceMatrix.count) this.#grow();
    if (tint) this.mesh.setColorAt(this.#count, tintFor(this.#surface, tint));
    this.mesh.setMatrixAt(this.#count, matrix);
    this.#fades.array[this.#count] = fade;
    this.#count++;
  }

  end(): void {
    this.mesh.count = this.#count;
    this.mesh.visible = this.#count > 0;
    if (this.#count === 0) return;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.#fades.needsUpdate = true;
  }

  #adopt(mesh: InstancedMesh, capacity: number): void {
    this.#fades = new InstancedBufferAttribute(new Float32Array(capacity), 1);
    this.#fades.setUsage(DynamicDrawUsage);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.geometry.setAttribute('instanceFade', this.#fades);
    // Copies are spread over the park, so one shared outline would be of no use.
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.#parent.add(mesh);
  }

  #grow(): void {
    const old = this.mesh;
    const fades = this.#fades.array;
    const capacity = old.instanceMatrix.count * 2;
    const mesh = new InstancedMesh(old.geometry, old.material, capacity);
    mesh.instanceMatrix.array.set(old.instanceMatrix.array);
    if (old.instanceColor) {
      mesh.setColorAt(0, PLAIN);
      mesh.instanceColor?.array.set(old.instanceColor.array);
    }
    this.mesh = mesh;
    this.#adopt(mesh, capacity);
    this.#fades.array.set(fades);
    this.#parent.remove(old);
    old.dispose();
  }
}

/** Draws every copy of one model, at every detail level. */
export class ModelBatch extends Group {
  readonly model: Model;
  readonly #levels: ReadonlyMap<string, readonly ShapeBatch[]>[];

  constructor(model: Model) {
    super();
    this.model = model;
    this.#levels = model.levels.map(
      ({ parts }, level) =>
        new Map(
          [...parts].map(([part, shapes]) => [
            part,
            shapes.map(
              ({ geometry, surface }) =>
                new ShapeBatch(
                  this,
                  new InstancedMesh(
                    // The geometry's data is shared, but each batch adds an attribute of its own.
                    geometry.clone(),
                    materialFor(surface, level === 0),
                    FIRST_CAPACITY,
                  ),
                  surface,
                ),
            ),
          ]),
        ),
    );
  }

  begin(): void {
    for (const shape of this.#shapes()) shape.begin();
  }

  place(level: number, part: string, matrix: Matrix4, fade = 1, tint?: Tint): void {
    for (const shape of this.#levels[level]?.get(part) ?? []) shape.add(matrix, fade, tint);
  }

  end(): void {
    for (const shape of this.#shapes()) shape.end();
  }

  override dispose(): void {
    for (const { mesh } of this.#shapes()) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
  }

  *#shapes(): Generator<ShapeBatch> {
    for (const level of this.#levels) for (const shapes of level.values()) yield* shapes;
  }
}
