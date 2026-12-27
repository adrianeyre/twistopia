import { SphereGeometry } from 'three';
import { bark, root, toadstool } from '../kit/burrow.ts';
import type { Point } from '../kit/coaster.ts';
import { tube } from '../kit/fairground.ts';
import { fern } from '../kit/landscape.ts';
import { rubble } from '../kit/masonry.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { ball, blend, carve, egg, limb, sculpt } from '../kit/sculpt.ts';
import type { Form } from '../kit/sculpt.ts';
import { crown, tufts, vine, worn } from '../kit/wild.ts';

/**
 * The oldest tree in the park, standing on its roots like fingers. The train goes under it, down
 * into the earth, so nothing may touch the ground within 3 m of the middle of the way through.
 */
const BARK = bark('#6b4a32', '#8f6844', '#5f7f3a', 1.4, 3);

/** Where every root goes: over the way of the train, and down on one side of it. */
const ROOTS: readonly (readonly Point[])[] = [
  [
    [1.2, 7.6, 1.2],
    [3.4, 7, 3.4],
    [4.9, 4.2, 5.4],
    [5.6, 1.6, 7.2],
    [6.4, -0.4, 8.8],
  ],
  [
    [1.5, 7.4, 0.2],
    [4.6, 6.4, 1],
    [6.9, 3.2, 1.8],
    [8, 1, 2.6],
    [9.8, -0.3, 3.4],
  ],
  [
    [1.4, 7.4, -0.9],
    [4.2, 6.2, -2.2],
    [6.3, 3, -3.6],
    [7.6, 1, -4.2],
    [9.6, -0.3, -5.2],
  ],
  [
    [0.8, 7.6, -1.4],
    [2.8, 7, -4.2],
    [4.6, 4.2, -6.4],
    [5.4, 1.4, -8],
    [6.4, -0.4, -9.4],
  ],
  [
    [-1.2, 7.6, 1.2],
    [-3.2, 6.8, 3.8],
    [-4.8, 4, 6],
    [-5.4, 1.4, 7.8],
    [-6.2, -0.4, 9.4],
  ],
  [
    [-1.5, 7.4, 0.2],
    [-4.4, 6.2, 1.4],
    [-6.6, 3, 2.2],
    [-7.8, 1, 2.4],
    [-9.6, -0.3, 1.8],
  ],
  [
    [-1.4, 7.4, -0.9],
    [-4.4, 6.4, -1.8],
    [-6.7, 3.2, -3],
    [-7.9, 1.1, -4],
    [-9.6, -0.3, -4.6],
  ],
  [
    [-0.8, 7.6, -1.4],
    [-2.8, 7, -4],
    [-4.7, 4.1, -6],
    [-5.6, 1.4, -7.4],
    [-6.8, -0.4, -9],
  ],
];

const BRANCHES: readonly { end: Point; radius: number }[] = [
  { end: [6, 17.4, 1.8], radius: 3.5 },
  { end: [2.4, 18.4, 5.6], radius: 3.4 },
  { end: [-3.6, 17.8, 5], radius: 3.5 },
  { end: [-6.2, 17.2, -0.6], radius: 3.5 },
  { end: [-2.8, 18.2, -5.4], radius: 3.4 },
  { end: [3.6, 17.6, -4.8], radius: 3.5 },
  { end: [0, 20, 0], radius: 4 },
];

function trunk(detail: Detail): Part {
  const part = new Part();
  // From far away, thin roots would fall apart, so they are drawn as plain tubes.
  if (detail === 2) for (const path of ROOTS) root(part, path, [0.95, 0.25], BARK, detail);
  const limbs: Form[] = ROOTS.flatMap((path) =>
    path.slice(1, detail === 2 ? 2 : undefined).map((to, index) => {
      const from = path[index] as Point;
      const thick = [0.95, 0.72, 0.55, 0.42, 0.2];
      return limb(from, to, thick[index] as number, thick[index + 1] as number);
    }),
  );
  const body = blend(
    0.55,
    limb([0, 8, 0], [0.2, 14.6, 0], 2.15, 1.35),
    egg([0, 7.7, 0], [2.3, 1.3, 2.3]),
    // The brows, nose and chin of a face that has been here for a thousand years.
    limb([-1.6, 12.35, 1.35], [-0.35, 11.75, 2.15], 0.32, 0.42),
    limb([1.6, 12.35, 1.35], [0.35, 11.75, 2.15], 0.32, 0.42),
    limb([0, 11.6, 1.75], [0, 10.4, 2.5], 0.3, 0.46),
    limb([-0.95, 8.7, 1.9], [0.95, 8.7, 1.9], 0.4),
    ...limbs,
  );
  const form = carve(
    0.2,
    body,
    ball([0.85, 11.15, 2.05], 0.6),
    ball([-0.85, 11.15, 2.05], 0.6),
    limb([-1.05, 9.8, 2.1], [0, 9.5, 2.4], 0.38),
    limb([1.05, 9.8, 2.1], [0, 9.5, 2.4], 0.38),
  );
  part.add(
    'wood',
    sculpt(
      detail === 2 ? form : worn(form, 0.07, 0.6),
      [-10.4, -0.6, -10.2],
      [10.4, 15.2, 10.2],
      pick(detail, 0.24, 0.42, 0.95),
      () => '#ffffff',
    ),
    { colour: BARK },
  );
  for (const side of [-1, 1])
    part.add('glow', new SphereGeometry(0.34, pick(detail, 16, 10, 6), pick(detail, 12, 8, 5)), {
      at: [side * 0.82, 11.08, 1.42],
      colour: '#ffcf6a',
    });
  part.add(
    'glow',
    tube(
      [
        [-1, 9.78, 1.62],
        [-0.5, 9.58, 1.86],
        [0, 9.5, 1.95],
        [0.5, 9.58, 1.86],
        [1, 9.78, 1.62],
      ],
      0.17,
      detail,
    ),
    {
      colour: '#ff9a3a',
    },
  );
  return part;
}

function tree(detail: Detail): Part {
  const part = new Part();
  part.join(trunk(detail));
  // Teeth made of old roots, and a beard of moss.
  if (detail < 2) {
    for (let tooth = 0; tooth < 5; tooth++)
      root(
        part,
        [
          [-0.8 + tooth * 0.4, 10.1, 2],
          [-0.8 + tooth * 0.4, 9.8, 2.14],
          [-0.78 + tooth * 0.4, 9.5, 2.12],
        ],
        [0.11, 0.03],
        '#cdb68a',
        detail,
      );
    for (let lock = 0; lock < pick(detail, 15, 8, 0); lock++) {
      const x = -1.25 + lock * (2.5 / pick(detail, 14, 7, 1));
      const long = 1.7 - Math.abs(x) * 0.6 + 0.3 * Math.sin(lock * 2.2);
      const z = 2.2 - Math.abs(x) * 0.25;
      vine(
        part,
        [
          [x, 8.65, z],
          [x * 0.96, 8.65 - long * 0.5, z + 0.16],
          [x * 0.88, 8.65 - long, z + 0.05],
        ],
        detail,
        { thick: 0.05, leaves: 18, size: 0.26 },
      );
    }
  }
  for (const {
    end: [x, y, z],
  } of BRANCHES)
    root(
      part,
      [
        [x * 0.06, 13.4, z * 0.06],
        [x * 0.35, 15, z * 0.35],
        [x * 0.75, y - 1.8, z * 0.75],
        [x, y, z],
      ],
      [0.8, 0.2],
      BARK,
      detail,
    );
  crown(
    part,
    {
      clumps: BRANCHES.flatMap(
        ({ end: [x, y, z], radius }, index): [number, number, number, number][] => {
          const angle = index * 2.1;
          return [
            [x, y + 0.6, z, radius],
            [
              x * 1.1 + Math.sin(angle) * 1.4,
              y - 0.3,
              z * 1.1 + Math.cos(angle) * 1.4,
              radius * 0.62,
            ],
            [
              x * 0.7 - Math.sin(angle) * 1.6,
              y + 1.5,
              z * 0.7 - Math.cos(angle) * 1.6,
              radius * 0.6,
            ],
          ];
        },
      ),
      each: detail === 2 ? 60 : 300,
      size: 0.62,
      greens: ['#5f9a3c', '#78ad48', '#4d8536', '#94bd55'],
      dark: ['#47762f', '#2f5426'],
      squash: 0.66,
    },
    detail,
  );
  for (let index = 0; index < pick(detail, 16, 8, 0); index++) {
    const angle = index * 2.4;
    const out = 4 + (index % 4) * 1.2;
    const [x, z] = [Math.sin(angle) * out, Math.cos(angle) * out];
    const long = 4 + (index % 5) * 1.1;
    vine(
      part,
      [
        [x, 17, z],
        [x + 0.2, 17 - long * 0.4, z],
        [x - 0.15, 17 - long * 0.75, z + 0.15],
        [x, 17 - long, z],
      ],
      detail,
      { thick: 0.05, leaves: 22, size: 0.36 },
    );
  }
  // Lanterns made from seed pods, and toadstools that shine, light the way down.
  ROOTS.forEach((path, index) => {
    const [x, y, z] = path[2] as Point;
    const lean = Math.sign(x);
    const low: Point = [x - lean * 0.5, y - 1.5, z];
    if (detail < 2)
      part.add(
        'leaf',
        tube([[x - lean * 0.2, y - 0.4, z], [x - lean * 0.45, y - 0.9, z], low], 0.03, detail),
        { colour: '#4a6a2f' },
      );
    part.add('glow', new SphereGeometry(0.24, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
      at: [low[0], low[1] - 0.25, low[2]],
      size: [1, 1.35, 1],
      colour: '#ffcf8a',
    });
    const [fx, , fz] = path[4] as Point;
    toadstool(
      part,
      [fx * 0.86, 0, fz * 0.8 + 1],
      1.3 + (index % 3) * 0.5,
      {
        cap: ['#d9573c', '#e0a13a', '#ff9f6a'][index % 3] as string,
        spots: '#fff3dc',
        lean: 0.1 * lean,
        glows: index % 3 === 2,
      },
      detail,
    );
    toadstool(
      part,
      [fx * 0.98, 0, fz * 0.72 - 0.6],
      0.8,
      { cap: '#ffc46a', spots: '#fff3dc', lean: -0.12 * lean, glows: true },
      detail,
    );
    fern(part, [fx * 0.74, 0, fz * 0.94], 1.5, detail);
    fern(part, [fx * 0.92, 0, fz * 1.02 - 1.6], 1.2, detail);
  });
  rubble(
    part,
    [
      [5, 9.6, 0.9],
      [-4.6, 9.9, 0.7],
      [8.6, 7, 0.8],
      [-8.9, 6.4, 1],
      [8.8, -8, 0.8],
      [-8.6, -8.2, 0.7],
    ],
    ['#7d776a', '#8d8778'],
    detail,
  );
  tufts(
    part,
    Array.from({ length: 40 }, (_, index): Point => {
      const angle = index * 2.4;
      const x = Math.sin(angle) * (6.5 + (index % 5) * 0.8);
      return [Math.abs(x) < 4 ? Math.sign(x || 1) * 4.6 : x, 0, Math.cos(angle) * 9.4];
    }),
    detail,
    { tall: 0.6, each: 9 },
  );
  return part;
}

export default {
  build: (detail) => ({ static: tree(detail) }),
  shading: 0.45,
} satisfies ModelSource;
