import { BufferGeometry, Color, Float32BufferAttribute, IcosahedronGeometry, Vector3 } from 'three';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blend, limb, sculpt } from '../kit/sculpt.ts';

type Point = [number, number, number];

/** Clumps of leaves: middle, then radius. */
const CLUMPS: readonly (readonly [...Point, number])[] = [
  [0, 5.35, 0, 1.35],
  [1.05, 4.6, 0.35, 1.1],
  [-1.0, 4.7, -0.3, 1.12],
  [0.25, 4.5, -1.1, 1.05],
  [-0.2, 4.4, 1.1, 1.08],
  [0.95, 3.75, -0.8, 0.8],
  [-1.15, 3.7, 0.75, 0.82],
  [0.55, 6.1, 0.25, 0.78],
  [-0.55, 5.9, -0.35, 0.8],
];

const GREENS = ['#4f8f3a', '#5d9c3f', '#417c36', '#6fa94a'];

/** Single leaves, each lit as if it were part of a soft, round clump. */
function leaves(detail: Detail): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const colours: number[] = [];
  const each = pick(detail, 230, 64, 0);
  const size = pick(detail, 0.17, 0.3, 0);
  const paint = new Color();
  for (const [x, y, z, radius] of CLUMPS) {
    for (let index = 0; index < each; index++) {
      const out = new Vector3(random() - 0.5, random() - 0.42, random() - 0.5).normalize();
      const middle = out
        .clone()
        .multiplyScalar(radius * (0.86 + random() * 0.2))
        .add(new Vector3(x, y, z));
      const along = new Vector3(random() - 0.5, random() - 0.7, random() - 0.5)
        .addScaledVector(out, 0.35)
        .normalize();
      const across = new Vector3().crossVectors(along, out).normalize();
      const half = size * (0.7 + random() * 0.6);
      const corners = [
        middle.clone().addScaledVector(along, -half),
        middle
          .clone()
          .addScaledVector(across, half * 0.5)
          .addScaledVector(out, half * 0.14),
        middle.clone().addScaledVector(along, half),
        middle
          .clone()
          .addScaledVector(across, -half * 0.5)
          .addScaledVector(out, half * 0.14),
      ];
      const light = 0.72 + 0.34 * Math.max(0, out.y * 0.5 + 0.5) + (random() - 0.5) * 0.18;
      paint.set(GREENS[Math.floor(random() * GREENS.length)] as string).multiplyScalar(light);
      // Both sides are drawn, with the same light on each.
      for (const corner of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) {
        const point = corners[corner] as Vector3;
        positions.push(point.x, point.y, point.z);
        const soft = out
          .clone()
          .addScaledVector(new Vector3(0, 1, 0), 0.25)
          .normalize();
        normals.push(soft.x, soft.y, soft.z);
        colours.push(paint.r, paint.g, paint.b);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
  return geometry;
}

function tree(detail: Detail): Part {
  const part = new Part();
  const trunk = blend(
    0.16,
    limb([0, -0.1, 0], [0.05, 1.6, 0.02], 0.3, 0.2),
    limb([0.05, 1.6, 0.02], [0.0, 4.6, 0], 0.2, 0.08),
    limb([0.05, 2.0, 0], [0.95, 3.9, 0.3], 0.12, 0.05),
    limb([0.03, 2.3, 0], [-0.95, 4.1, -0.25], 0.12, 0.05),
    limb([0.03, 2.6, 0], [0.2, 4.1, -0.95], 0.1, 0.04),
    limb([0.03, 2.2, 0], [-0.3, 3.9, 0.95], 0.1, 0.04),
    // Roots spread out at the bottom.
    ...[0.4, 1.7, 2.9, 4.1, 5.3].map((angle) =>
      limb(
        [Math.sin(angle) * 0.18, 0.28, Math.cos(angle) * 0.18],
        [Math.sin(angle) * 0.55, -0.06, Math.cos(angle) * 0.55],
        0.13,
        0.05,
      ),
    ),
  );
  part.add(
    'wood',
    sculpt(trunk, [-1.2, -0.2, -1.2], [1.2, 4.8, 1.2], pick(detail, 0.075, 0.13, 0.24), (_, y) =>
      y < 0.25 ? '#5d6b3a' : '#6d5138',
    ),
  );
  for (const [x, y, z, radius] of CLUMPS) {
    // A solid middle stops the sky from showing through.
    part.add(
      'leaf',
      new IcosahedronGeometry(radius * (detail === 2 ? 1 : 0.88), pick(detail, 2, 1, 1)),
      {
        at: [x, y, z],
        turn: [x, y, z],
        colour: (_, py) =>
          detail === 2 ? (py > y ? '#5c983f' : '#417a35') : py > y ? '#3f7a33' : '#2d5b29',
        vary: 0.08,
      },
    );
  }
  if (detail < 2) part.add('leaf', leaves(detail));
  return part;
}

export default {
  build: (detail) => ({ static: tree(detail) }),
  shading: 0.35,
} satisfies ModelSource;
