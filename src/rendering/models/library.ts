import { Box3, Float32BufferAttribute, Sphere } from 'three';
import type { BufferGeometry, Mesh, Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { addressOf } from '../../addresses.ts';
import { beginLoading, endLoading } from '../../stores/loading.ts';

export interface Shape {
  readonly geometry: BufferGeometry;
  /** The surface's name, from `material-names.ts`. */
  readonly surface: string;
}

export interface ModelLevel {
  readonly parts: ReadonlyMap<string, readonly Shape[]>;
  readonly triangles: number;
}

export interface Model {
  readonly name: string;
  /** From full quality to simplest. */
  readonly levels: readonly ModelLevel[];
  /** Encloses the parts where they were modelled. */
  readonly bounds: Sphere;
}

export type ModelState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly model: Model }
  | { readonly status: 'failed' };

/** Full-size positions keep surface patterns the right size, whatever the file's compression. */
function unpack(mesh: Mesh): BufferGeometry {
  mesh.updateWorldMatrix(true, false);
  const geometry = mesh.geometry.clone();
  for (const name of ['position', 'normal'] as const) {
    const packed = geometry.getAttribute(name);
    const plain = new Float32Array(packed.count * 3);
    for (let index = 0; index < packed.count; index++) {
      plain[index * 3] = packed.getX(index);
      plain[index * 3 + 1] = packed.getY(index);
      plain[index * 3 + 2] = packed.getZ(index);
    }
    geometry.setAttribute(name, new Float32BufferAttribute(plain, 3));
  }
  geometry.applyMatrix4(mesh.matrixWorld);
  return geometry;
}

function readPart(part: Object3D): Shape[] {
  const shapes: Shape[] = [];
  part.traverse((child) => {
    const mesh = child as Mesh;
    if (!mesh.isMesh) return;
    const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    shapes.push({ geometry: unpack(mesh), surface: material?.name ?? 'matte' });
  });
  return shapes;
}

/** The loader renames nodes that share a name, such as the same part at each level. */
const nameOf = (node: Object3D): string =>
  typeof node.userData['name'] === 'string' ? node.userData['name'] : node.name;

export function readModel(name: string, scene: Object3D): Model {
  const levels = scene.children
    .filter((child) => /^lod\d$/.test(child.name))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((level): ModelLevel => {
      const parts = new Map(level.children.map((part) => [nameOf(part), readPart(part)] as const));
      let triangles = 0;
      for (const { geometry } of [...parts.values()].flat()) {
        triangles += (geometry.index ?? geometry.getAttribute('position')).count / 3;
      }
      return { parts, triangles };
    });
  if (levels.length === 0) throw new Error(`${name} has no detail levels`);
  const box = new Box3();
  for (const { geometry } of [...(levels[0]?.parts.values() ?? [])].flat()) {
    geometry.computeBoundingBox();
    if (geometry.boundingBox) box.union(geometry.boundingBox);
  }
  return { name, levels, bounds: box.getBoundingSphere(new Sphere()) };
}

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const states = new Map<string, ModelState>();
const listeners = new Set<(name: string) => void>();

/** Runs a function whenever a model fails to load. Returns a function that stops. */
export function onModelFailed(listener: (name: string) => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Returns a model, and begins loading it the first time that anything asks. */
export function requestModel(name: string): ModelState {
  const known = states.get(name);
  if (known) return known;
  states.set(name, { status: 'loading' });
  beginLoading();
  loader
    .loadAsync(addressOf(`models/${name}.glb`))
    .then(({ scene }) => states.set(name, { status: 'ready', model: readModel(name, scene) }))
    .catch(() => {
      states.set(name, { status: 'failed' });
      for (const listener of listeners) listener(name);
    })
    .finally(endLoading);
  return { status: 'loading' };
}
