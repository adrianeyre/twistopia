import { CylinderGeometry, TorusGeometry } from 'three';
import { nameboard, turned } from '../kit/boats.ts';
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
  gable,
  platform,
  roof,
  trimEnd,
} from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { PAINT, bar, bulb, lathe, rounded } from '../kit/fairground.ts';
import { lettering } from '../kit/letters.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob } from '../kit/round.ts';

const [WHITE, RED, BLUE, YELLOW, STEEL] = ['#f4f7f9', '#e2382c', '#24478f', '#ffc21f', '#a9b5bf'];

/** The roof sweeps up over the platform, like a wing. */
const LINE: readonly Flat[] = [
  [LEFT - 0.55, EAVES + 0.62],
  [LEFT + 0.2, EAVES + 0.22],
  [LEFT + 1.4, EAVES + 0.12],
  [MIDDLE + 0.4, EAVES + 0.3],
  [RIGHT - 1.0, EAVES + 0.8],
  [RIGHT + 0.1, EAVES + 1.42],
  [RIGHT + 0.7, EAVES + 1.95],
];

/** A model rocket, ready to go. */
function model(part: Part, at: Point, size: number, detail: Detail): void {
  const own = new Part();
  turned(
    own,
    [
      [
        WHITE,
        [
          [0, 0],
          [0.18, 0],
          [0.26, 0.3],
          [0.27, 0.8],
          [0.2, 1.3],
        ],
      ],
      [
        RED,
        [
          [0.2, 1.3],
          [0.08, 1.65],
          [0, 1.75],
        ],
      ],
    ],
    pick(detail, 24, 12, 7),
  );
  for (let fin = 0; fin < 3; fin++) {
    const angle = (fin / 3) * Math.PI * 2;
    own.add('gloss', rounded([0.05, 0.5, 0.34], 0.02, detail), {
      at: [Math.sin(angle) * 0.32, 0.08, Math.cos(angle) * 0.32],
      turn: [0, angle, 0],
      colour: RED,
    });
  }
  own.add('glow', blob(detail, 12), {
    at: [0, 0.95, 0.24],
    size: [0.1, 0.1, 0.04],
    colour: '#9fe6ff',
  });
  part.join(own, { at, size });
}

/** A water tank on its side, with pipes. */
function tank(part: Part, [x, y, z]: Point, colour: string, detail: Detail): void {
  part.add('gloss', new CylinderGeometry(0.3, 0.3, 1.0, pick(detail, 24, 12, 6)), {
    at: [x, y + 0.36, z],
    turn: [Math.PI / 2, 0, 0],
    colour,
  });
  for (const end of [-0.5, 0.5]) {
    part.add('gloss', blob(detail), { at: [x, y + 0.36, z + end], size: [0.3, 0.3, 0.14], colour });
    if (detail === 2) continue;
    part.add('metal', new TorusGeometry(0.31, 0.025, 6, 22), {
      at: [x, y + 0.36, z + end * 0.6],
      colour: STEEL,
    });
    block(part, 'metal', [0.5, 0.12, 0.08], [x, y + 0.06, z + end * 0.6], STEEL, detail);
  }
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#b9bebf',
      floor: 'slabs',
      deck: '#dfe5e8',
      skirt: BLUE,
      skirtMaterial: 'gloss',
      line: YELLOW,
      step: '#c5cdd2',
      desk: RED,
    },
    detail,
  );
  const [left, right] = POST_X;
  for (const z of bays(5)) {
    // Smooth pylons, with a red band and a ring of light.
    for (const [x, high] of [
      [left, EAVES + 0.24],
      [right, EAVES + 1.3],
    ] as const) {
      turned(
        part,
        [
          [
            RED,
            [
              [0.24, 0],
              [0.24, 0.2],
              [0.13, 0.5],
            ],
          ],
          [
            WHITE,
            [
              [0.13, 0.5],
              [0.1, 1.8],
              [0.1, high - 0.5],
              [0.2, high - 0.08],
              [0, high - 0.06],
            ],
          ],
        ],
        pick(detail, 22, 11, 6),
        { at: [x, 0.05, z] },
      );
      if (detail === 2) continue;
      part.add('gloss', new CylinderGeometry(0.125, 0.125, 0.34, 18), {
        at: [x, 2.95, z],
        colour: RED,
      });
      part.add('glow', new TorusGeometry(0.13, 0.03, 8, 22), {
        at: [x, 3.24, z],
        turn: [Math.PI / 2, 0, 0],
        colour: '#9fe6ff',
      });
    }
    LINE.slice(2).forEach(([bx, by], index) => {
      const [ax, ay] = LINE[index + 1] as Flat;
      bar(part, 'gloss', [ax, ay - 0.1, z], [bx, by - 0.1, z], 0.075, STEEL, detail);
    });
  }
  roof(
    part,
    { line: LINE, material: 'gloss', colour: WHITE, tile: 1.5, rows: 1, vary: 0.03 },
    detail,
  );
  // A red stripe along both edges.
  for (const [x, y] of [LINE[0] as Flat, LINE[LINE.length - 1] as Flat]) {
    bar(part, 'gloss', [x, y, 0.15], [x, y, -LENGTH - 0.15], 0.1, RED, detail);
    if (detail === 2) continue;
    for (let light = 0; light < 30; light++)
      bulb(part, [x, y + 0.1, -0.3 - light * 0.6], 0.045, detail);
  }
  for (const [z, facing] of [
    [0.1, 1],
    [-LENGTH - 0.1, -1],
  ] as const) {
    trimEnd(part, LINE, z + facing * 0.05, RED, {}, detail);
    // A countdown on a board across the front.
    gable(
      part,
      [
        [LEFT - 0.05, EAVES + 0.24],
        [MIDDLE + 0.4, EAVES + 0.3],
        [RIGHT - 1.0, EAVES + 0.8],
        [RIGHT + 0.1, EAVES + 1.36],
      ],
      z - facing * 0.06,
      'gloss',
      BLUE,
      detail,
    );
  }
  nameboard(
    part,
    {
      text: 'RAPIDS ROCKET',
      high: 0.5,
      board: BLUE,
      edge: YELLOW,
      letters: WHITE,
      material: 'gloss',
    },
    [RIGHT + 0.78, EAVES + 1.25, -LENGTH / 2],
    Math.PI / 2,
    detail,
  );
  for (const z of [-5.6, -12.4])
    bar(
      part,
      'metal',
      [RIGHT - 0.1, EAVES + 0.9, z],
      [RIGHT + 0.72, EAVES + 1.25, z],
      0.05,
      STEEL,
      detail,
    );
  // Three, two, one: panels hang from the roof beside the train, and light up in turn.
  for (const [index, z] of [-3.4, -9, -14.6].entries()) {
    const x = 3.3;
    part.add('gloss', rounded([0.16, 0.86, 0.8], 0.05, detail), {
      at: [x, EAVES + 0.12, z],
      colour: '#1c2430',
    });
    bar(part, 'metal', [x, EAVES + 0.5, z], [x, EAVES + 0.88, z], 0.03, STEEL, detail);
    for (const side of [-1, 1]) {
      part.join(
        lettering(
          `${3 - index}`,
          {
            high: 0.56,
            colour: ['#ff5a3c', '#ffc21f', '#6be07a'][index] as string,
            material: 'glow',
            deep: 0.03,
          },
          detail,
        ),
        { at: [x + side * 0.085, EAVES - 0.16, z], turn: [0, (side * Math.PI) / 2, 0] },
      );
    }
  }
  if (detail < 2) {
    // Strips of light under the roof.
    for (let index = 0; index < 5; index++) {
      const z = -2 - index * 3.5;
      block(part, 'glow', [0.16, 0.05, 2.2], [2.1, EAVES + 0.24, z], '#fff3cf', detail);
      block(part, 'metal', [0.26, 0.04, 2.3], [2.1, EAVES + 0.28, z], STEEL, detail);
    }
  }
  model(part, [3.85, TOP, -1.3], 0.8, detail);
  model(part, [3.85, TOP, -16.8], 0.8, detail);
  tank(part, [3.9, TOP, -7.3], YELLOW, detail);
  tank(part, [3.9, TOP, -11.0], RED, detail);
  tank(part, [3.9, TOP + 0.6, -11.0], BLUE, detail);
  // A low white wall with a stripe, beside the water.
  part.add('gloss', rounded([0.16, 0.62, LENGTH - 0.8], 0.05, detail), {
    at: [LEFT, 0.42, -LENGTH / 2],
    colour: WHITE,
  });
  part.add('gloss', rounded([0.18, 0.14, LENGTH - 0.8], 0.04, detail), {
    at: [LEFT, 0.5, -LENGTH / 2],
    colour: RED,
  });
  // A round dish listens for news from the launch pad.
  const [dx, dz] = [LEFT + 1.4, -LENGTH + 2.2];
  bar(part, 'metal', [dx, EAVES + 0.1, dz], [dx, EAVES + 1.0, dz], 0.07, STEEL, detail);
  part.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [0.4, 0.07],
        [0.72, 0.28],
        [0.7, 0.31],
        [0.38, 0.12],
        [0, 0.05],
      ],
      pick(detail, 30, 15, 8),
    ),
    { at: [dx, EAVES + 1.0, dz], turn: [0.5, 0, 0.7], colour: WHITE },
  );
  part.add('glow', blob(detail, 10), {
    at: [dx - 0.32, EAVES + 1.42, dz + 0.24],
    size: 0.08,
    colour: '#ff5a3c',
  });
  part.add('gloss', blob(detail, 10), {
    at: [dx, EAVES + 0.98, dz],
    size: 0.13,
    colour: PAINT.red,
  });
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.5,
} satisfies ModelSource;
