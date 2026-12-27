import { Document, NodeIO } from '@gltf-transform/core';
import type { Node } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { cloneDocument, dedup, meshopt, prune, simplify, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DETAILS, resetRandom, weld as weldShape } from './kit/part.ts';
import type { ModelSource, Parts } from './kit/part.ts';
import { shade } from './kit/shade.ts';

/**
 * Turns a source model into the file that the game loads: one compressed glTF with a node called
 * `lod0`, `lod1` and so on for each detail level, each holding one node for every moving part.
 */

export const LEVELS = DETAILS.length;
/** For a model that comes as a glTF: the share of its triangles kept at each level. */
const KEPT = [1, 0.35, 0.08];
/** How far each level may stray from the original, as a share of the model's size. */
const ERROR = [0, 0.004, 0.03];

export async function createIO(): Promise<NodeIO> {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
  return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder,
  });
}

function addParts(document: Document, level: Node, parts: Parts): void {
  const buffer = document.getRoot().listBuffers()[0] ?? document.createBuffer();
  for (const [name, { shapes }] of Object.entries(parts)) {
    const mesh = document.createMesh(name);
    for (const [materialName, list] of shapes) {
      const merged = mergeGeometries(
        list.map((shape) => (shape.index ? shape.toNonIndexed() : shape)),
      );
      const geometry = weldShape(merged);
      const material =
        document
          .getRoot()
          .listMaterials()
          .find((known) => known.getName() === materialName) ??
        document.createMaterial(materialName);
      const primitive = document.createPrimitive().setMaterial(material);
      const index = geometry.getIndex();
      if (index) {
        primitive.setIndices(
          document
            .createAccessor()
            .setType('SCALAR')
            .setArray(Uint32Array.from(index.array))
            .setBuffer(buffer),
        );
      }
      for (const [key, attribute] of Object.entries(geometry.attributes)) {
        const semantic = { position: 'POSITION', normal: 'NORMAL', color: 'COLOR_0' }[key];
        const isColour = semantic === 'COLOR_0';
        const values = Float32Array.from(attribute.array);
        const accessor = document
          .createAccessor()
          .setType(attribute.itemSize === 3 ? 'VEC3' : 'SCALAR')
          .setBuffer(buffer);
        if (isColour) {
          accessor
            .setArray(Uint16Array.from(values, (value) => Math.min(1, Math.max(0, value)) * 65535))
            .setNormalized(true);
        } else accessor.setArray(semantic ? values : Uint8Array.from(values));
        // Names that glTF does not know must begin with an underscore.
        primitive.setAttribute(semantic ?? `_${key.toUpperCase()}`, accessor);
      }
      mesh.addPrimitive(primitive);
    }
    level.addChild(document.createNode(name).setMesh(mesh));
  }
}

/** Builds every level from code. */
export function documentFromCode(source: ModelSource): Document {
  const document = new Document();
  document.createBuffer();
  const scene = document.createScene('model');
  for (const detail of DETAILS) {
    resetRandom();
    const parts = source.build(detail);
    const groups = source.isApart
      ? Object.entries(parts).map(([name, part]) => ({ [name]: part }))
      : [parts];
    for (const group of groups) shade(group, source.shading ?? 0.6);
    const level = document.createNode(`lod${detail}`);
    addParts(document, level, parts);
    scene.addChild(level);
  }
  return document;
}

/** Makes simpler levels of a finished glTF model by removing triangles that matter least. */
export async function documentFromFile(original: Document): Promise<Document> {
  const document = new Document();
  const scene = document.createScene('model');
  const { mergeDocuments } = await import('@gltf-transform/functions');
  for (const detail of DETAILS) {
    const copy = cloneDocument(original);
    await copy.transform(weld());
    if (detail > 0) {
      await copy.transform(
        simplify({
          simplifier: MeshoptSimplifier,
          ratio: KEPT[detail] as number,
          error: ERROR[detail] as number,
        }),
      );
    }
    const before = new Set(document.getRoot().listScenes());
    mergeDocuments(document, copy);
    const level = document.createNode(`lod${detail}`);
    for (const added of document.getRoot().listScenes()) {
      if (before.has(added)) continue;
      for (const node of added.listChildren()) level.addChild(node);
      added.dispose();
    }
    scene.addChild(level);
  }
  // A GLB file holds a single buffer.
  const [buffer, ...others] = document.getRoot().listBuffers();
  if (buffer) {
    for (const accessor of document.getRoot().listAccessors()) accessor.setBuffer(buffer);
  }
  for (const other of others) other.dispose();
  return document;
}

export async function compress(document: Document): Promise<Document> {
  await document.transform(
    dedup({ keepUniqueNames: true }),
    prune({ keepLeaves: true, keepAttributes: true }),
    meshopt({
      encoder: MeshoptEncoder,
      level: 'medium',
      quantizePosition: 14,
      quantizeNormal: 10,
      quantizeColor: 10,
      quantizeGeneric: 8,
    }),
  );
  return document;
}

export function trianglesIn(node: Node): number {
  let count = 0;
  node.traverse((child) => {
    for (const primitive of child.getMesh()?.listPrimitives() ?? []) {
      const vertices = primitive.getIndices() ?? primitive.getAttribute('POSITION');
      count += (vertices?.getCount() ?? 0) / 3;
    }
  });
  return count;
}

export interface LevelFacts {
  readonly name: string;
  readonly triangles: number;
  readonly parts: readonly string[];
}

export function levelsOf(document: Document): LevelFacts[] {
  return (document.getRoot().listScenes()[0]?.listChildren() ?? [])
    .filter((node) => /^lod\d$/.test(node.getName()))
    .map((node) => ({
      name: node.getName(),
      triangles: trianglesIn(node),
      parts: node.listChildren().map((part) => part.getName()),
    }));
}
