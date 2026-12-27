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
  gable,
  lamps,
  platform,
  roof,
  trimEnd,
} from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { bar, flag, lathe, rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';

const [CLAY, ADOBE, TILE, LOG, SAGE] = ['#d99a63', '#e2ae7a', '#b9502b', '#7a4c2b', '#5d8a4a'];
const LINE: readonly Flat[] = [
  [LEFT - 0.25, EAVES],
  [MIDDLE, EAVES + 0.95],
  [RIGHT + 0.2, EAVES],
];

/** A tall cactus with bent arms, in a clay pot. */
function cactus(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  const ribs = pick(detail, 20, 12, 6);
  const limb = (path: readonly Point[], radius: number) =>
    part.add(
      'leaf',
      sweep({
        path,
        rows: pick(detail, 14, 7, 3),
        sides: ribs,
        radius: (along, side) =>
          radius * (side % 2 ? 0.86 : 1.05) * Math.min(1, Math.sqrt((1.02 - along) * 9)),
      }),
      { colour: SAGE },
    );
  const at = (dx: number, dy: number, dz = 0): Point => [
    x + dx * size,
    y + dy * size,
    z + dz * size,
  ];
  limb([at(0, 0.2), at(0, 0.9), at(0, 1.7)], 0.15 * size);
  limb([at(0, 0.8), at(0, 0.86, 0.26), at(0, 1.0, 0.34), at(0, 1.35, 0.34)], 0.09 * size);
  limb([at(0, 0.65), at(0, 0.7, -0.24), at(0, 0.82, -0.3), at(0, 1.15, -0.3)], 0.085 * size);
  part.add(
    'matte',
    lathe(
      [
        [0, 0],
        [0.2, 0],
        [0.27, 0.3],
        [0.3, 0.34],
        [0.24, 0.34],
        [0, 0.3],
      ],
      pick(detail, 22, 12, 7),
    ),
    {
      at: [x, y, z],
      size,
      colour: TILE,
    },
  );
  if (detail === 2) return;
  for (const [dy, dz] of [
    [1.72, 0],
    [1.38, 0.34],
    [1.18, -0.3],
  ] as const) {
    part.add('gloss', new SphereGeometry(0.06 * size, 8, 6), {
      at: at(0, dy, dz),
      colour: '#e85a7a',
    });
  }
}

/** A rattlesnake lying along the ridge, with its head over the front. */
function snake(part: Part, detail: Detail): void {
  const ridge = EAVES + 1.02;
  const path: Point[] = [];
  for (let index = 0; index <= 18; index++) {
    path.push([MIDDLE + Math.sin(index * 0.95) * 0.42, ridge + 0.12, -15.5 + index * 0.85]);
  }
  path.push([MIDDLE, ridge + 0.26, 0.2], [MIDDLE, ridge + 0.12, 0.62]);
  part.add(
    'gloss',
    sweep({
      path,
      rows: pick(detail, 150, 60, 24),
      sides: pick(detail, 14, 8, 5),
      radius: (along) => 0.05 + 0.15 * Math.min(1, along * 5) * (along > 0.96 ? 1.25 : 1),
    }),
    {
      colour: (_x, y, z) => {
        const band = Math.abs((((z + 40) / 0.9) % 1) - 0.5);
        if (y < ridge + 0.06) return '#f0d9a6';
        return band < 0.13 ? '#4a2616' : band < 0.22 ? '#9c4a24' : '#d2a058';
      },
    },
  );
  for (const side of [-1, 1]) {
    part.add('glow', new SphereGeometry(0.055, 10, 7), {
      at: [MIDDLE + side * 0.16, ridge + 0.3, 0.46],
      colour: '#ffb21e',
    });
  }
  if (detail === 2) return;
  for (let ring = 0; ring < 5; ring++) {
    part.add('gloss', new SphereGeometry(0.1 - ring * 0.012, 10, 7), {
      at: [MIDDLE, ridge + 0.16 + ring * 0.06, -15.6 - ring * 0.1],
      colour: ring % 2 ? '#c9a15f' : '#8c6233',
    });
  }
  for (const side of [-1, 1]) {
    part.add(
      'gloss',
      tube(
        [
          [MIDDLE, ridge + 0.08, 0.7],
          [MIDDLE, ridge, 0.95],
          [MIDDLE + side * 0.07, ridge + 0.02, 1.08],
        ],
        0.018,
        detail,
      ),
      {
        colour: '#c22b30',
      },
    );
  }
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#d8b483',
      floor: 'boards',
      deck: '#b98a55',
      skirt: ADOBE,
      skirtMaterial: 'matte',
      line: '#f2b632',
      step: '#a87443',
      desk: TILE,
    },
    detail,
  );
  for (const z of bays(5)) {
    for (const x of POST_X) {
      // Thick earth posts, wider at the foot.
      part.add(
        'matte',
        lathe(
          [
            [0.26, 0],
            [0.25, 0.5],
            [0.2, 1.5],
            [0.18, 3.2],
            [0.24, 3.75],
            [0.24, 3.95],
            [0, 3.95],
          ],
          pick(detail, 18, 9, 5),
        ),
        {
          at: [x, 0.05, z],
          colour: CLAY,
        },
      );
    }
    // Log ends stick out past the walls.
    bar(
      part,
      'wood',
      [LEFT - 0.42, EAVES - 0.06, z],
      [RIGHT + 0.36, EAVES - 0.06, z],
      0.11,
      LOG,
      detail,
    );
  }
  for (const x of POST_X)
    bar(part, 'wood', [x, EAVES + 0.06, 0.1], [x, EAVES + 0.06, -LENGTH - 0.1], 0.1, LOG, detail);
  roof(
    part,
    { line: LINE, material: 'matte', colour: TILE, tile: 0.42, rows: 2.2, vary: 0.2 },
    detail,
  );
  if (detail < 2) {
    // Rounded ridge tiles.
    const count = pick(detail, 34, 14, 1);
    for (let index = 0; index < count; index++) {
      part.add('matte', new CylinderGeometry(0.11, 0.13, LENGTH / count + 0.05, 10), {
        at: [MIDDLE, EAVES + 0.98, -((index + 0.5) * LENGTH) / count],
        turn: [Math.PI / 2, 0, 0],
        colour: TILE,
        vary: 0.15,
      });
    }
  }
  for (const z of [0, -LENGTH]) {
    gable(part, LINE, z, 'matte', ADOBE, detail);
    trimEnd(part, LINE, z + (z === 0 ? 0.08 : -0.08), '#8a4b2c', {}, detail);
    if (detail === 2) continue;
    // Zigzags painted on the plaster.
    const out = z === 0 ? 0.05 : -LENGTH - 0.05;
    for (let step = 0; step < 9; step++) {
      const x = MIDDLE - 1.6 + step * 0.4;
      part.add('gloss', rounded([0.05, 0.28, 0.03], 0.01, detail), {
        at: [x, EAVES + 0.2, out],
        turn: [0, 0, step % 2 ? 0.8 : -0.8],
        colour: step % 3 ? '#2f8a86' : TILE,
      });
    }
  }
  snake(part, detail);
  lamps(part, EAVES - 0.55, detail, 5);
  cactus(part, [3.95, TOP, -1.2], 0.95, detail);
  cactus(part, [3.95, TOP, -9.9], 0.75, detail);
  cactus(part, [3.95, TOP, -16.9], 1, detail);
  flag(part, [LEFT, EAVES + 0.1, -0.2], 1.3, '#2f8a86', detail);
  flag(part, [LEFT, EAVES + 0.1, -LENGTH + 0.2], 1.3, '#d9792c', detail);
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.6,
} satisfies ModelSource;
