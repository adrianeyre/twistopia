import { CylinderGeometry, SphereGeometry } from 'three';
import {
  EAVES,
  LEFT,
  LENGTH,
  MIDDLE,
  POST_X,
  RIGHT,
  TOP,
  bays,
  block,
  platform,
} from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { bar, lantern, lathe, rounded, tube } from '../kit/fairground.ts';
import { fireBowl, guardian, nameOver, rough } from '../kit/indoor.ts';
import type { Stone } from '../kit/indoor.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';

const [STONE, PALE, SHADOW, BRONZE, JADE, IVY] = [
  '#a89068',
  '#cdb78a',
  '#6b583e',
  '#b0803c',
  '#3fd6b0',
  '#56753a',
];
const FIGURE: Stone = { body: STONE, dark: SHADOW, trim: PALE, eyes: JADE };

/** A thick pillar with rings at its foot, and leaves of stone at the top. */
function pillar(part: Part, x: number, z: number, detail: Detail): void {
  const round = pick(detail, 22, 12, 7);
  const flutes = pick(detail, 1, 1, 0);
  part.add('matte', rounded([0.62, 0.34, 0.62], 0.04, detail), { at: [x, 0.2, z], colour: SHADOW });
  part.add(
    'matte',
    lathe(
      [
        [0.29, 0.36],
        [0.29, 0.5],
        [0.23, 0.58],
        [0.2, 1.6],
        [0.21, EAVES - 0.85],
        [0.25, EAVES - 0.78],
        [0.21, EAVES - 0.7],
        [0.33, EAVES - 0.3],
        [0.37, EAVES - 0.18],
        [0, EAVES - 0.18],
      ],
      round,
    ),
    { at: [x, 0, z], colour: STONE, vary: 0.05 },
  );
  part.add('matte', rounded([0.76, 0.2, 0.76], 0.03, detail), {
    at: [x, EAVES - 0.1, z],
    colour: PALE,
  });
  if (!flutes) return;
  for (let leaf = 0; leaf < 8; leaf++) {
    const angle = (leaf / 8) * Math.PI * 2;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    part.add(
      'matte',
      tube(
        [
          [x + c * 0.2, EAVES - 0.68, z + s * 0.2],
          [x + c * 0.29, EAVES - 0.42, z + s * 0.29],
          [x + c * 0.4, EAVES - 0.3, z + s * 0.4],
        ],
        0.045,
        1,
      ),
      { colour: PALE },
    );
  }
  for (const y of [1.95, 2.75])
    part.add('metal', new CylinderGeometry(0.222, 0.222, 0.07, round), {
      at: [x, y, z],
      colour: BRONZE,
    });
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#8f7b58',
      floor: 'slabs',
      deck: '#b9a67e',
      skirt: STONE,
      skirtMaterial: 'matte',
      line: BRONZE,
      step: '#a8946c',
      desk: SHADOW,
    },
    detail,
  );
  for (const z of bays(6)) for (const x of POST_X) pillar(part, x, z, detail);
  // Great slabs of stone, stepped back twice, with a broad lip.
  const wide = RIGHT - LEFT;
  const layers: readonly (readonly [number, number, number, string])[] = [
    [wide + 0.9, 0.34, EAVES + 0.17, PALE],
    [wide + 0.3, 0.42, EAVES + 0.55, STONE],
    [wide - 1.2, 0.36, EAVES + 0.94, PALE],
    [wide - 2.6, 0.4, EAVES + 1.32, STONE],
  ];
  layers.forEach(([across, high, y, colour], layer) => {
    const long = LENGTH + 0.4 - layer * 0.7;
    const count = pick(detail, 12, 7, 1);
    for (let slab = 0; slab < count; slab++) {
      const share = long / count;
      part.add(
        'matte',
        rounded(
          [across - rough(slab, layer) * 0.06, high, share - (detail === 2 ? 0 : 0.025)],
          0.045,
          detail,
        ),
        {
          at: [
            MIDDLE,
            y + rough(slab, layer + 5) * 0.025,
            -LENGTH / 2 + long / 2 - (slab + 0.5) * share,
          ],
          colour,
          vary: 0.07,
        },
      );
    }
  });
  // Small blocks under the lip.
  if (detail < 2) {
    for (let index = 0; index < 34; index++) {
      const z = -0.25 - index * 0.53;
      for (const x of [LEFT - 0.32, RIGHT + 0.32])
        block(part, 'matte', [0.2, 0.2, 0.24], [x, EAVES - 0.08, z], STONE, detail);
    }
  }
  nameOver(
    part,
    'CRYPT RUNNER',
    {
      at: [RIGHT + 0.6, EAVES + 0.66, -LENGTH / 2],
      height: 0.74,
      colour: '#ffbe5c',
      board: SHADOW,
      boardMaterial: 'matte',
      edge: BRONZE,
      edgeMaterial: 'metal',
    },
    detail,
  );
  for (const z of [-5.5, -12.5])
    block(part, 'matte', [0.5, 0.24, 0.4], [RIGHT + 0.32, EAVES + 0.3, z], STONE, detail);
  // Two guardians on the roof, back from the edge, and fire at its corners.
  for (const z of [-3.1, -14.9]) {
    part.join(guardian(FIGURE, detail), {
      at: [MIDDLE + 0.3, EAVES + 1.46, z],
      turn: [0, Math.PI / 2, 0],
      size: 0.62,
    });
  }
  for (const [x, z] of [
    [RIGHT + 0.02, -0.2],
    [RIGHT + 0.02, -LENGTH + 0.2],
    [LEFT - 0.02, -0.2],
    [LEFT - 0.02, -LENGTH + 0.2],
  ] as const) {
    fireBowl(part, [x, EAVES + 0.72, z], 0.62, 0.78, SHADOW, detail);
  }
  // A great jade eye between them, open.
  const eye: Point = [MIDDLE + 0.2, EAVES + 2.05, -LENGTH / 2];
  part.add('matte', rounded([0.5, 1.2, 3.6], 0.12, detail), {
    at: [MIDDLE + 0.1, eye[1], eye[2]],
    colour: PALE,
  });
  for (const side of [-1, 1]) {
    part.add('matte', new SphereGeometry(0.62, pick(detail, 26, 14, 8), pick(detail, 16, 9, 6)), {
      at: [eye[0] + side * 0.1 - 0.1, eye[1], eye[2]],
      size: [0.42, 0.62, 1.6],
      colour: SHADOW,
    });
    part.add('glow', new SphereGeometry(0.34, pick(detail, 22, 12, 7), pick(detail, 14, 8, 5)), {
      at: [eye[0] - 0.1 + side * 0.3, eye[1], eye[2]],
      size: [0.4, 1, 1],
      colour: JADE,
    });
    part.add('matte', new SphereGeometry(0.15, pick(detail, 14, 8, 5), pick(detail, 9, 6, 4)), {
      at: [eye[0] - 0.1 + side * 0.41, eye[1], eye[2]],
      size: [0.4, 1.5, 0.7],
      colour: '#1a1510',
    });
  }
  if (detail === 2) return part;
  for (let index = 0; index < 6; index++) {
    const z = -1.72 - index * 2.92;
    bar(part, 'metal', [2.6, EAVES, z], [2.6, EAVES - 0.36, z], 0.014, '#2f2a24', detail);
    lantern(part, [2.6, EAVES - 0.62, z], 0.46, detail);
  }
  // Urns in the quiet corners, some of them broken, and bits of wall behind the train.
  for (const [z, size] of [
    [-0.9, 0.62],
    [-1.75, 0.46],
    [-7.1, 0.7],
    [-11.1, 0.6],
    [-11.8, 0.42],
    [-16.9, 0.74],
  ] as const) {
    part.add(
      'matte',
      lathe(
        [
          [0, 0],
          [0.2, 0],
          [0.24, 0.08],
          [0.44, 0.5],
          [0.42, 0.8],
          [0.2, 1.08],
          [0.18, 1.16],
          [0.27, 1.26],
          [0.22, 1.27],
          [0.13, 1.1],
          [0, 1.0],
        ],
        22,
      ),
      { at: [3.9, TOP, z], size, colour: size > 0.6 ? '#9c5a3c' : '#4f7a70' },
    );
    for (const y of [0.42, 0.78])
      part.add('metal', new CylinderGeometry(0.445 * size, 0.445 * size, 0.04, 22), {
        at: [3.9, TOP + y * size, z],
        colour: BRONZE,
      });
  }
  for (let index = 0; index < 15; index++) {
    const z = -0.7 - index * 1.18;
    const high = 0.4 + rough(index, 4) * 0.85;
    part.add('matte', rounded([0.34, high, 1.1], 0.05, detail), {
      at: [LEFT - 0.16, high / 2 + 0.05, z],
      colour: index % 2 ? STONE : SHADOW,
      vary: 0.08,
    });
    if (index % 3 === 0) {
      part.add('leaf', clump([0.22, 0.16, 0.4], 9, 6, 0.3), {
        at: [LEFT - 0.18, high + 0.08, z],
        colour: IVY,
      });
    }
  }
  // Ivy trails down from the edge of the roof on the side towards the building.
  for (let vine = 0; vine < 12; vine++) {
    const z = -0.8 - vine * 1.48;
    const long = 0.4 + rough(vine, 8) * 1.1;
    for (let leaf = 0; leaf < Math.round(long * 7); leaf++) {
      part.add('leaf', new SphereGeometry(0.07, 6, 4), {
        at: [
          LEFT - 0.5 + (rough(leaf, vine) - 0.5) * 0.1,
          EAVES + 0.3 - leaf * 0.14,
          z + (rough(vine, leaf) - 0.5) * 0.18,
        ],
        size: [0.5, 1, 1],
        colour: leaf % 2 ? IVY : '#6d8f48',
      });
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.6,
} satisfies ModelSource;
