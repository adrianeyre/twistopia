import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, bar, lathe, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { coil, rope } from '../kit/wild.ts';

const [OAK, DARK, BRASS] = ['#7d4d2b', '#43291a', '#c9973a'];
/** Where the lantern hangs. */
const [X, TOP] = [0.62, 3.42];

/** A six-sided stern lantern. The ring that it hangs from is at the origin. */
function lantern(detail: Detail): Part {
  const part = new Part();
  const six = 6;
  part.add('bulb', new CylinderGeometry(0.21, 0.155, 0.46, six), {
    at: [0, -0.55, 0],
    colour: '#ffdf9a',
  });
  for (const [points, y] of [
    [
      [
        [0.02, 0],
        [0.05, -0.04],
        [0.05, -0.08],
        [0.14, -0.13],
        [0.17, -0.2],
        [0.285, -0.27],
        [0.29, -0.31],
        [0.2, -0.32],
      ],
      -0.02,
    ],
    [
      [
        [0.18, 0],
        [0.2, -0.03],
        [0.14, -0.08],
        [0.05, -0.12],
        [0, -0.2],
      ],
      -0.77,
    ],
  ] as const) {
    part.add('gold', lathe([...points].reverse() as [number, number][], six), {
      at: [0, y, 0],
      colour: BRASS,
    });
  }
  if (detail === 2) return part;
  for (let index = 0; index < six; index++) {
    const angle = (index / six) * Math.PI * 2;
    const [s, c] = [Math.sin(angle), Math.cos(angle)];
    bar(
      part,
      'gold',
      [s * 0.158, -0.78, c * 0.158],
      [s * 0.215, -0.32, c * 0.215],
      0.014,
      BRASS,
      1,
    );
    part.add('gold', new SphereGeometry(0.024, 8, 6), {
      at: [s * 0.29, -0.31, c * 0.29],
      colour: BRASS,
    });
  }
  for (const y of [-0.45, -0.62]) {
    part.add('gold', new TorusGeometry(y === -0.45 ? 0.202 : 0.182, 0.008, 5, six), {
      at: [0, y, 0],
      turn: [Math.PI / 2, 0, Math.PI / 6],
      colour: BRASS,
    });
  }
  return part;
}

function lamp(detail: Detail): Part {
  const part = new Part();
  part.add('wood', rounded([0.56, 0.16, 0.56], 0.04, detail), { at: [0, 0.08, 0], colour: DARK });
  part.add('gold', rounded([0.4, 0.05, 0.4], 0.015, detail), { at: [0, 0.18, 0], colour: BRASS });
  // One great timber that grows out of the ground and bends over, like the bow of a ship.
  part.add(
    'wood',
    sweep({
      path: [
        [-0.06, 0.1, 0],
        [-0.1, 1.1, 0],
        [-0.1, 2.3, 0],
        [0.0, 3.2, 0],
        [0.3, 3.66, 0],
        [0.7, 3.74, 0],
        [0.94, 3.6, 0],
        [0.92, 3.42, 0],
        [0.8, 3.4, 0],
      ],
      rows: pick(detail, 44, 20, 8),
      sides: pick(detail, 12, 7, 4),
      radius: (along) => 0.125 * (1 - along * 0.62),
    }),
    { colour: OAK },
  );
  // Iron bands, and a wooden knee that supports the bend.
  for (const [y, radius] of [
    [0.42, 0.13],
    [1.5, 0.122],
    [2.5, 0.11],
  ] as const) {
    if (detail < 2) {
      part.add('gold', new CylinderGeometry(radius, radius, 0.06, pick(detail, 18, 9, 0)), {
        at: [y > 2.4 ? -0.08 : -0.09, y, 0],
        colour: BRASS,
      });
    }
  }
  part.add(
    'wood',
    sweep({
      path: [
        [-0.06, 2.62, 0],
        [0.18, 2.9, 0],
        [0.42, 3.3, 0],
        [0.52, 3.66, 0],
      ],
      rows: pick(detail, 14, 7, 3),
      sides: pick(detail, 8, 5, 3),
      radius: () => 0.052,
    }),
    { colour: DARK },
  );
  // Chain links from the timber to the lantern.
  if (detail < 2) {
    for (let link = 0; link < 4; link++) {
      part.add('metal', new TorusGeometry(0.036, 0.01, 5, pick(detail, 12, 7, 0)), {
        at: [X, TOP + 0.24 - link * 0.062, 0],
        turn: [0, link % 2 ? Math.PI / 2 : 0, 0],
        size: [0.8, 1.15, 1],
        colour: PAINT.iron,
      });
    }
  }
  part.join(lantern(detail), { at: [X, TOP + 0.02, 0] });
  coil(part, [0.02, 0.17, 0], 0.2, 0.03, detail);
  if (detail < 2) {
    rope(
      part,
      Array.from({ length: 26 }, (_, index) => {
        const angle = index * 0.9;
        return [
          -0.1 + Math.sin(angle) * 0.135,
          0.95 + index * 0.012,
          Math.cos(angle) * 0.135,
        ] as const;
      }),
      0.02,
      detail,
    );
  }
  return part;
}

export default {
  build: (detail) => ({ static: lamp(detail) }),
  shading: 0.4,
} satisfies ModelSource;
