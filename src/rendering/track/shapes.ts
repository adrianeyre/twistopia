import { BufferGeometry, Color, Float32BufferAttribute } from 'three';
import type { TrackFrame } from '../../simulation/coaster/track.ts';
import type { Vector } from '../../simulation/vector.ts';

/** Long shapes that follow a Coaster's track, such as rails and spines. */

/** A point beside the track: metres to the right, and metres up out of the seat. */
export const beside = (
  { position, right, up }: TrackFrame,
  across: number,
  above: number,
): Vector => ({
  x: position.x + right.x * across + up.x * above,
  y: position.y + right.y * across + up.y * above,
  z: position.z + right.z * across + up.z * above,
});

/** Builds a mesh from loose lists, in white, with everything that the shared materials need. */
export function meshOf(
  positions: readonly number[],
  normals: readonly number[] | undefined,
  indices: number[],
): BufferGeometry {
  const geometry = new BufferGeometry();
  const count = positions.length / 3;
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  if (normals) geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  else geometry.computeVertexNormals();
  geometry.setAttribute(
    'color',
    new Float32BufferAttribute(new Float32Array(count * 3).fill(1), 3),
  );
  geometry.setAttribute(
    'instanceFade',
    new Float32BufferAttribute(new Float32Array(count).fill(1), 1),
  );
  return geometry;
}

/** Paints a whole shape one colour. `shade` makes it a little darker or lighter. */
export function tint(geometry: BufferGeometry, paint: string, shade = 1): BufferGeometry {
  const colour = geometry.getAttribute('color');
  const { r, g, b } = new Color(paint).multiplyScalar(shade);
  for (let index = 0; index < colour.count; index++) colour.setXYZ(index, r, g, b);
  return geometry;
}

/** A bar with a square section that follows the track, such as a rail. */
export function strip(
  frames: readonly TrackFrame[],
  across: number,
  above: number,
  width: number,
  height: number,
): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const faces = [
    { normal: [0, 1], from: [-1, 1], to: [1, 1] },
    { normal: [1, 0], from: [1, 1], to: [1, -1] },
    { normal: [0, -1], from: [1, -1], to: [-1, -1] },
    { normal: [-1, 0], from: [-1, -1], to: [-1, 1] },
  ] as const;
  for (const { normal, from, to } of faces) {
    const first = positions.length / 3;
    frames.forEach((frame, ring) => {
      const { right, up } = frame;
      for (const [side, top] of [from, to]) {
        const { x, y, z } = beside(frame, across + (side * width) / 2, above + (top * height) / 2);
        positions.push(x, y, z);
        normals.push(
          right.x * normal[0] + up.x * normal[1],
          right.y * normal[0] + up.y * normal[1],
          right.z * normal[0] + up.z * normal[1],
        );
      }
      if (ring === frames.length - 1) return;
      const a = first + ring * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    });
  }
  return meshOf(positions, normals, indices);
}

/** A round pipe that follows the track, such as a steel rail. */
export function pipe(
  frames: readonly TrackFrame[],
  across: number,
  above: number,
  radius: number,
  sides: number,
): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  frames.forEach((frame, ring) => {
    const { right, up } = frame;
    for (let side = 0; side < sides; side++) {
      const angle = (side / sides) * Math.PI * 2;
      const [u, v] = [Math.cos(angle), Math.sin(angle)];
      const { x, y, z } = beside(frame, across + u * radius, above + v * radius);
      positions.push(x, y, z);
      normals.push(right.x * u + up.x * v, right.y * u + up.y * v, right.z * u + up.z * v);
      if (ring === frames.length - 1) continue;
      const [a, b] = [ring * sides + side, ring * sides + ((side + 1) % sides)];
      indices.push(a, a + sides, b, b, a + sides, b + sides);
    }
  });
  return meshOf(positions, normals, indices);
}
