import { CylinderGeometry } from 'three';
import { circle, cutout, soft } from '../kit/buildings.ts';
import {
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
import type { Flat } from '../kit/coaster.ts';
import { bulb, lathe } from '../kit/fairground.ts';
import { CORNERS, HANGING_EAVES, hangers, nameBoard, plates } from '../kit/hanging.ts';
import { arm, burglarHead, goldBars, poundSign, sack, striped } from '../kit/heist.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/** A very grand bank with marble columns, and somebody on its roof who should not be there. */
const [MARBLE, SHADE, NAVY, GOLD, COPPER] = ['#efeadd', '#cfc8b6', '#24333f', '#d9a92f', '#4f8f80'];
const E = HANGING_EAVES;
const LINE: readonly Flat[] = [
  [LEFT - 0.62, E + 0.62],
  [MIDDLE, E + 2.15],
  [RIGHT + 0.62, E + 0.62],
];

function column(detail: Detail, high: number): Part {
  const part = new Part();
  const sides = pick(detail, 14, 9, 6);
  part.add(
    'matte',
    lathe(
      [
        [0, 0],
        [0.3, 0],
        [0.3, 0.12],
        [0.25, 0.2],
        [0.2, 0.26],
        [0.19, high * 0.5],
        [0.165, high - 0.36],
        [0.24, high - 0.24],
        [0.24, high - 0.18],
        [0.19, high - 0.16],
      ],
      pick(detail, 28, 18, 6),
    ),
    { colour: MARBLE },
  );
  // Fluting: thin ribs that catch the light all the way up.
  if (detail < 2)
    for (let rib = 0; rib < sides; rib++) {
      const angle = (rib / sides) * Math.PI * 2;
      part.add('matte', new CylinderGeometry(0.018, 0.022, high - 0.68, 5), {
        at: [Math.cos(angle) * 0.185, high / 2 - 0.05, Math.sin(angle) * 0.185],
        colour: '#fbf7ec',
      });
    }
  part.add('matte', soft([0.52, 0.16, 0.52], 0.03, detail), {
    at: [0, high - 0.08, 0],
    colour: MARBLE,
  });
  part.add('gold', new CylinderGeometry(0.215, 0.215, 0.05, sides * 2), {
    at: [0, high - 0.42, 0],
    colour: GOLD,
  });
  return part;
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#8b8d8c',
      floor: 'slabs',
      deck: '#d9d2c0',
      skirt: SHADE,
      skirtMaterial: 'matte',
      line: '#ffcf3a',
      step: MARBLE,
      desk: '#7a2630',
    },
    detail,
  );
  for (const z of bays(6))
    for (const x of POST_X) {
      const low = x > 0 ? TOP - 0.1 : 0.05;
      part.join(column(detail, E - low - 0.05), { at: [x, low, z] });
    }
  plates(part, 'matte', MARBLE, detail, 0.3);
  hangers(
    part,
    { style: 'inverted', beam: SHADE, hanger: GOLD, material: 'matte', thick: 0.26 },
    detail,
  );
  // The frieze, with a row of small blocks under the edge of the roof.
  for (const [x, out] of [
    [LEFT - 0.12, -1],
    [RIGHT + 0.1, 1],
  ] as const) {
    part.box('matte', [0.4, 0.62, LENGTH + 0.4], {
      at: [x, E + 0.28, -LENGTH / 2],
      colour: MARBLE,
    });
    part.box('gold', [0.44, 0.05, LENGTH + 0.44], { at: [x, E - 0.02, -LENGTH / 2], colour: GOLD });
    if (detail < 2)
      for (let index = 0; index < 45; index++)
        part.add('matte', soft([0.14, 0.14, 0.2], 0.02, detail), {
          at: [x + out * 0.27, E + 0.52, -0.1 - index * 0.404],
          colour: SHADE,
        });
  }
  part.box('matte', [RIGHT - LEFT + 0.5, 0.06, LENGTH], {
    at: [MIDDLE, E + 0.1, -LENGTH / 2],
    colour: '#7f8f98',
  });
  roof(
    part,
    {
      line: LINE,
      material: 'metal',
      colour: COPPER,
      tile: detail === 2 ? 3 : 0.6,
      rows: 0.9,
      vary: 0.12,
    },
    detail,
  );
  for (const [z, out] of [
    [0.05, 1],
    [-LENGTH - 0.05, -1],
  ] as const) {
    part.box('matte', [RIGHT - LEFT + 1, 0.62, 0.36], {
      at: [MIDDLE, E + 0.28, z],
      colour: MARBLE,
    });
    gable(part, LINE, z, 'matte', NAVY, detail, 0.12);
    trimEnd(part, LINE, z + out * 0.16, MARBLE, { width: 0.16 }, detail);
    const coin = new Part();
    const round = pick(detail, 36, 18, 8);
    coin.add('gold', cutout(circle(0, 0, 0.58), 0.1, detail, round), { colour: GOLD });
    coin.add('gold', cutout(circle(0, 0, 0.46), 0.13, detail, round), { colour: '#f6cd5c' });
    coin.join(poundSign(0.62, '#8a5a14', detail), { at: [0, 0, 0.14] });
    part.join(coin, {
      at: [MIDDLE, E + 1.18, z + out * 0.08],
      turn: [0, out > 0 ? 0 : Math.PI, 0],
    });
  }
  nameBoard(
    part,
    'GRAVITY THIEF',
    {
      at: [RIGHT + 0.72, E + 0.42, -9],
      wide: 7,
      board: NAVY,
      frame: GOLD,
      letters: '#ffe27a',
      frameMaterial: 'gold',
    },
    detail,
  );
  // He is half way out of the skylight, with a sack in each hand.
  const thief = new Part();
  striped(
    thief,
    [
      [0, -0.3, 0],
      [0, 0.75, 0],
    ],
    0.34,
    7,
    detail,
  );
  thief.join(burglarHead(detail), { at: [0, 1.12, -0.03], size: 1.25 });
  arm(thief, [-0.28, 0.6, 0], [-0.75, 0.55, -0.1], [-0.95, 1.05, -0.2], 0.13, detail);
  arm(thief, [0.28, 0.6, 0], [0.72, 0.35, -0.2], [0.8, 0.55, -0.62], 0.13, detail);
  thief.join(sack(detail), { at: [-0.95, 1.08, -0.2], size: 0.95 });
  thief.join(sack(detail), { at: [0.82, 0.12, -0.72], size: 0.75 });
  part.join(thief, { at: [MIDDLE, E + 1.95, -9], turn: [0, -Math.PI / 2, 0], size: 1.25 });
  part.box('metal', [1.7, 0.7, 1.9], { at: [MIDDLE, E + 1.75, -9], colour: NAVY });
  part.box('glow', [1.5, 0.04, 1.7], { at: [MIDDLE, E + 2.12, -9], colour: '#ffe9a8' });
  lamps(part, E - 0.3, detail);
  if (detail === 2) return part;
  for (const [index, z] of CORNERS.entries()) {
    if (index % 2) goldBars(part, [3.75, TOP, z], 4, 0, detail, 0.8);
    else part.join(sack(detail), { at: [3.8, TOP, z], size: 0.85, turn: [0, -Math.PI / 2, 0] });
  }
  // Alarm lamps on the corners. Nobody seems to have noticed them.
  for (const z of [0.05, -LENGTH - 0.05])
    for (const x of [LEFT - 0.3, RIGHT + 0.3]) {
      part.add('metal', new CylinderGeometry(0.14, 0.16, 0.1, 14), {
        at: [x, E + 0.78, z],
        colour: NAVY,
      });
      part.add(
        'glow',
        lathe(
          [
            [0.12, 0],
            [0.12, 0.12],
            [0.07, 0.2],
            [0, 0.22],
          ],
          14,
        ),
        { at: [x, E + 0.82, z], colour: '#ff4a3a' },
      );
      bulb(part, [x, E + 1.05, z], 0.03, detail);
    }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.5,
} satisfies ModelSource;
