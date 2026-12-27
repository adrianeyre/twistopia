import { CylinderGeometry, SphereGeometry } from 'three';
import {
  LEFT,
  LENGTH,
  MIDDLE,
  POST_X,
  RIGHT,
  TOP,
  bays,
  gable,
  platform,
  roof,
} from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { bar, beam, rounded, tube } from '../kit/fairground.ts';
import { CORNERS, HANGING_EAVES, hangers, nameBoard, plates } from '../kit/hanging.ts';
import { blossom, paperLantern, stoneLantern } from '../kit/orient.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { scaly, serpentHead } from '../kit/serpents.ts';

/** A palace of red pillars and two jade roofs with corners that curl up, hung with lanterns. */
const [RED, JADE, GOLD, DARK] = ['#b3202a', '#1f7a5c', '#e0ac3a', '#5a1a1e'];
const E = HANGING_EAVES;
const HIDE = { back: '#b3202a', side: '#d9452f', belly: '#f1cf6a' };
const UPPER = E + 2.05;

const LOWER: readonly Flat[] = [
  [LEFT - 0.95, E + 0.28],
  [LEFT - 0.3, E + 0.12],
  [LEFT + 0.6, E + 0.42],
  [MIDDLE - 1.55, E + 1.35],
  [MIDDLE + 1.55, E + 1.35],
  [RIGHT - 0.6, E + 0.42],
  [RIGHT + 0.3, E + 0.12],
  [RIGHT + 0.95, E + 0.28],
];
const TIP: readonly Flat[] = [
  [MIDDLE - 2.6, UPPER + 0.2],
  [MIDDLE - 2.05, UPPER],
  [MIDDLE - 1.2, UPPER + 0.35],
  [MIDDLE, UPPER + 1.5],
  [MIDDLE + 1.2, UPPER + 0.35],
  [MIDDLE + 2.05, UPPER],
  [MIDDLE + 2.6, UPPER + 0.2],
];

/** Gold along the edges of a roof, with a curl at every corner. */
function edges(
  part: Part,
  line: readonly Flat[],
  [from, to]: readonly [number, number],
  detail: Detail,
): void {
  const [first, last] = [line[0], line[line.length - 1]] as [Flat, Flat];
  for (const [z, out] of [
    [from, 1],
    [to, -1],
  ] as const) {
    part.add(
      'gold',
      tube(
        line.map(([x, y]): Point => [x, y + 0.07, z]),
        0.08,
        detail,
      ),
      { colour: GOLD },
    );
    for (const [[x, y], side] of [
      [first, -1],
      [last, 1],
    ] as const)
      part.add(
        'gold',
        tube(
          [
            [x - side * 0.1, y + 0.05, z - out * 0.12],
            [x + side * 0.22, y + 0.12, z + out * 0.2],
            [x + side * 0.42, y + 0.36, z + out * 0.38],
            [x + side * 0.36, y + 0.6, z + out * 0.34],
            [x + side * 0.2, y + 0.58, z + out * 0.2],
          ],
          0.075,
          detail,
        ),
        { colour: GOLD },
      );
  }
  for (const [x, y] of [first, last])
    bar(part, 'gold', [x, y + 0.02, from], [x, y + 0.02, to], 0.06, GOLD, detail);
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#a8a290',
      floor: 'slabs',
      deck: '#c9b48c',
      skirt: DARK,
      skirtMaterial: 'gloss',
      line: '#ff9a4a',
      step: '#b8ab8c',
      desk: JADE,
    },
    detail,
  );
  const sides = pick(detail, 20, 12, 6);
  for (const z of bays(6))
    for (const x of POST_X) {
      const low = x > 0 ? TOP - 0.1 : 0.05;
      part.add('gloss', new CylinderGeometry(0.155, 0.155, E - low, sides), {
        at: [x, (E + low) / 2, z],
        colour: RED,
      });
      part.add('matte', new CylinderGeometry(0.19, 0.28, 0.22, sides), {
        at: [x, low + 0.1, z],
        colour: '#d9d2bd',
      });
      for (const y of [low + 0.27, E - 0.62])
        part.add('gold', new CylinderGeometry(0.175, 0.175, 0.09, sides), {
          at: [x, y, z],
          colour: GOLD,
        });
      if (detail === 2) continue;
      // Brackets stacked up like steps, wider and wider towards the roof.
      for (const [step, wide] of [0.34, 0.56, 0.8].entries()) {
        part.add(
          'gloss',
          rounded([x > 0 ? wide * 1.1 : 0.4 + step * 0.06, 0.09, 0.13], 0.02, detail),
          { at: [x, E - 0.46 + step * 0.13, z], colour: step % 2 ? GOLD : JADE },
        );
        part.add('gloss', rounded([0.13, 0.09, wide * 1.2], 0.02, detail), {
          at: [x, E - 0.46 + step * 0.13, z],
          colour: step % 2 ? GOLD : JADE,
        });
      }
    }
  plates(part, 'gloss', RED, detail, 0.24);
  hangers(
    part,
    { style: 'flying', beam: JADE, hanger: GOLD, material: 'gloss', thick: 0.24 },
    detail,
  );
  roof(
    part,
    { line: LOWER, material: 'gloss', colour: JADE, tile: 0.42, rows: 1.5, vary: 0.14 },
    detail,
  );
  edges(part, LOWER, [0.14, -LENGTH - 0.14], detail);
  const [front, back] = [-2.2, -LENGTH + 2.2];
  // The upper hall has a row of glowing paper screens.
  part.box('gloss', [3.1, 0.75, front - back], {
    at: [MIDDLE, E + 1.68, (front + back) / 2],
    colour: DARK,
  });
  const screens = pick(detail, 13, 13, 5);
  for (let index = 0; index < screens; index++) {
    const each = (front - back) / screens;
    const z = front - (index + 0.5) * each;
    for (const side of [-1, 1]) {
      part.box('glow', [0.04, 0.5, each - 0.22], {
        at: [MIDDLE + side * 1.56, E + 1.68, z],
        colour: '#ffd98a',
      });
      if (detail === 2) continue;
      for (const shift of [-0.25, 0, 0.25])
        part.box('gloss', [0.05, 0.52, 0.035], {
          at: [MIDDLE + side * 1.575, E + 1.68, z + shift * each],
          colour: RED,
        });
      part.box('gloss', [0.05, 0.035, each - 0.2], {
        at: [MIDDLE + side * 1.575, E + 1.68, z],
        colour: RED,
      });
    }
  }
  roof(
    part,
    {
      line: TIP,
      material: 'gloss',
      colour: JADE,
      tile: 0.42,
      rows: 1.5,
      vary: 0.14,
      from: front + 0.75,
      to: back - 0.75,
    },
    detail,
  );
  edges(part, TIP, [front + 0.77, back - 0.77], detail);
  bar(
    part,
    'gold',
    [MIDDLE, UPPER + 1.56, front + 0.9],
    [MIDDLE, UPPER + 1.56, back - 0.9],
    0.12,
    GOLD,
    detail,
  );
  for (const [z, out] of [
    [0, 1],
    [-LENGTH, -1],
  ] as const) {
    gable(part, LOWER.slice(1, 7), z, 'gloss', RED, detail);
    const inner = out > 0 ? front : back;
    gable(part, TIP.slice(1, 6), inner + out * 0.4, 'gloss', RED, detail);
    // The end of each gable has a gold sun on it.
    part.add('gold', new CylinderGeometry(0.42, 0.42, 0.08, pick(detail, 28, 14, 8)), {
      at: [MIDDLE, UPPER + 0.62, inner + out * 0.46],
      turn: [Math.PI / 2, 0, 0],
      colour: GOLD,
    });
    part.add('gloss', new CylinderGeometry(0.3, 0.3, 0.1, pick(detail, 28, 14, 8)), {
      at: [MIDDLE, UPPER + 0.62, inner + out * 0.47],
      turn: [Math.PI / 2, 0, 0],
      colour: JADE,
    });
    for (const x of [LEFT + 0.9, MIDDLE - 1.1, MIDDLE + 1.1, RIGHT - 0.9])
      paperLantern(
        part,
        [x, E + 0.02, z + out * 0.42],
        0.72,
        x < MIDDLE ? '#ff6a3a' : '#ffb23a',
        detail,
      );
    beam(part, [LEFT, E + 0.05, z + out * 0.42], [RIGHT, E + 0.05, z + out * 0.42], 0.1, RED, 0.02);
    for (const x of [LEFT + 0.2, RIGHT - 0.2])
      beam(part, [x, E + 0.05, z], [x, E + 0.05, z + out * 0.45], 0.1, RED, 0.02);
  }
  // Two small dragons run towards a pearl in the middle of the ridge.
  const ridge = UPPER + 1.72;
  for (const side of [-1, 1]) {
    const dragon = new Part();
    scaly(
      dragon,
      {
        path: [
          [0, 0, 3.4],
          [0.12, 0.5, 2.7],
          [-0.1, 0.05, 1.9],
          [0.1, 0.6, 1.1],
          [0, 0.2, 0.4],
          [0, 0.55, -0.15],
        ],
        radius: (along) => 0.05 + 0.15 * Math.sin(Math.PI * Math.min(1, along * 0.7 + 0.08)),
        hide: HIDE,
        spines: { high: () => 0.14, colour: '#2f9a78' },
      },
      detail,
    );
    dragon.join(
      serpentHead(
        {
          ...HIDE,
          eye: '#fff07a',
          horns: 'antlers',
          horn: '#e8b84a',
          whiskers: '#f1c14b',
          mane: ['#2f9a78', '#57bd8f'],
          roar: 0.8,
        },
        Math.min(2, detail + 1) as Detail,
      ),
      { at: [0, 0.66, -0.42], size: 0.95 },
    );
    part.join(dragon, {
      at: [MIDDLE, ridge, -9 + side * 1.35],
      turn: [0, side > 0 ? 0 : Math.PI, 0],
    });
  }
  part.add('glow', new SphereGeometry(0.34, pick(detail, 26, 14, 8), pick(detail, 18, 10, 6)), {
    at: [MIDDLE, ridge + 0.62, -9],
    colour: '#fff6dc',
  });
  part.add('gold', new CylinderGeometry(0.1, 0.24, 0.4, sides), {
    at: [MIDDLE, ridge + 0.12, -9],
    colour: GOLD,
  });
  nameBoard(
    part,
    'DRAGON DRIFT',
    {
      at: [RIGHT + 1.22, E + 0.62, -9],
      wide: 7,
      high: 1,
      board: DARK,
      frame: GOLD,
      letters: '#ffdf8a',
      frameMaterial: 'gold',
    },
    detail,
  );
  // Lanterns down the platform, in place of lamps.
  for (const [index, z] of bays(6).entries()) {
    if (index === 6) continue;
    paperLantern(part, [2.75, E - 0.12, z - 1.46], 0.62, index % 2 ? '#ffb23a' : '#ff6a3a', detail);
    bar(part, 'gloss', [2.75, E - 0.12, z - 1.46], [2.75, E + 0.3, z - 1.46], 0.02, RED, 2);
  }
  if (detail < 2)
    bar(part, 'gloss', [2.75, E - 0.1, -0.25], [2.75, E - 0.1, -LENGTH + 0.25], 0.04, RED, detail);
  if (detail === 2) return part;
  for (const [index, z] of CORNERS.entries()) {
    stoneLantern(part, [3.82, TOP, z], 0.62, detail);
    if (index % 2 === 0)
      blossom(
        part,
        [LEFT - 0.45, 0.08, z + 0.95],
        2.3,
        ['#f7b3c8', '#fbd3de', '#ee92b0'],
        2,
        index,
      );
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.5,
} satisfies ModelSource;
