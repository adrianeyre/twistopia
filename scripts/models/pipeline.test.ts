import { Document } from '@gltf-transform/core';
import { SphereGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { factsOf } from '../model-rules.ts';
import { compress, createIO, documentFromCode, documentFromFile } from './pipeline.ts';
import oak from './sources/oak-tree.ts';

/** Stands in for a model downloaded from elsewhere: one ball, with one material. */
function ball(): Document {
  const document = new Document();
  const buffer = document.createBuffer();
  const geometry = new SphereGeometry(1, 48, 32);
  const accessor = (name: 'position' | 'normal') =>
    document
      .createAccessor()
      .setType('VEC3')
      .setArray(Float32Array.from(geometry.getAttribute(name).array))
      .setBuffer(buffer);
  const primitive = document
    .createPrimitive()
    .setMaterial(document.createMaterial('gloss'))
    .setAttribute('POSITION', accessor('position'))
    .setAttribute('NORMAL', accessor('normal'))
    .setIndices(
      document
        .createAccessor()
        .setType('SCALAR')
        .setArray(Uint32Array.from(geometry.getIndex()?.array ?? []))
        .setBuffer(buffer),
    );
  const node = document
    .createNode('static')
    .setMesh(document.createMesh('static').addPrimitive(primitive));
  document.createScene('ball').addChild(node);
  return document;
}

describe('building models', () => {
  it.each([
    ['code', () => Promise.resolve(documentFromCode(oak))],
    ['a glTF file', () => documentFromFile(ball())],
  ] as const)('turns %s into three compressed levels that get simpler', async (_, make) => {
    // `compress` writes a new document, so the uncompressed size is measured first.
    const io = await createIO();
    const loose = await io.writeBinary(await make());
    const packed = await io.writeBinary(await compress(await make()));
    expect(packed.length).toBeLessThan(loose.length / 2);

    const { levels } = factsOf(await io.readBinary(packed), packed.length);
    expect(levels).toHaveLength(3);
    const [full = 0, middle = 0, far = 0] = levels.map(({ triangles }) => triangles);
    expect(middle).toBeLessThan(full * 0.6);
    expect(far).toBeLessThan(middle * 0.6);
    for (const { parts } of levels) expect(parts).toContain('static');
  });
});
