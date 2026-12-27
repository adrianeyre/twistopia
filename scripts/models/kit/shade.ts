import { BufferGeometry, DoubleSide, Ray, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';
import type { Parts } from './part.ts';

const RAYS = 40;
const REACH = 1.6;

/** Directions spread evenly over half a sphere, facing +Z. */
const DIRECTIONS = Array.from({ length: RAYS }, (_, index) => {
  const height = Math.sqrt((index + 0.5) / RAYS);
  const round = index * 2.399963;
  const flat = Math.sqrt(1 - height * height);
  return new Vector3(Math.cos(round) * flat, Math.sin(round) * flat, height);
});

/**
 * Darkens corners and gaps, as soft daylight does. It is baked into the vertex colours, so it
 * costs nothing while the game runs.
 */
export function shade(parts: Parts, strength: number): void {
  if (strength <= 0) return;
  const shapes = Object.values(parts).flatMap(({ shapes: byMaterial }) =>
    [...byMaterial.values()].flat(),
  );
  const everything = mergeGeometries(
    shapes.map((shape) => {
      const bare = new BufferGeometry();
      const plain = shape.index ? shape.toNonIndexed() : shape;
      bare.setAttribute('position', plain.getAttribute('position').clone());
      return bare;
    }),
  );
  const tree = new MeshBVH(everything);
  const ray = new Ray();
  const [normal, across, along] = [new Vector3(), new Vector3(), new Vector3()];
  for (const shape of shapes) {
    const position = shape.getAttribute('position');
    const normals = shape.getAttribute('normal');
    const colour = shape.getAttribute('color');
    for (let index = 0; index < position.count; index++) {
      normal.fromBufferAttribute(normals, index).normalize();
      across.set(Math.abs(normal.y) < 0.9 ? 0 : 1, Math.abs(normal.y) < 0.9 ? 1 : 0, 0);
      across.cross(normal).normalize();
      along.crossVectors(normal, across);
      let hidden = 0;
      for (const { x, y, z } of DIRECTIONS) {
        ray.direction
          .set(0, 0, 0)
          .addScaledVector(across, x)
          .addScaledVector(along, y)
          .addScaledVector(normal, z);
        ray.origin.fromBufferAttribute(position, index).addScaledVector(normal, 0.012);
        const hit = tree.raycastFirst(ray, DoubleSide, 0, REACH);
        if (hit) hidden += 1 - hit.distance / REACH;
      }
      const light = 1 - strength * Math.min(1, (hidden / RAYS) * 1.5);
      colour.setXYZ(
        index,
        colour.getX(index) * light,
        colour.getY(index) * light,
        colour.getZ(index) * light,
      );
    }
  }
}
