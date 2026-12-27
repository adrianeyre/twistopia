import { Vector3 } from 'three';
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
  platform,
  roof,
} from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { ENDS, backWall, eaveGlow, flowers, globe, snail, wire } from '../kit/coasters.ts';
import { bar, lathe, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { Blades } from '../kit/plants.ts';

const [SHELL, CLAY, CREAM, LILAC, PLUM, GREEN] = [
  '#c9824f',
  '#d8955f',
  '#fbe9cf',
  '#d8c4f0',
  '#8a6fb0',
  '#7fb85a',
];
const HALF = (RIGHT - LEFT + 0.7) / 2;
const HIGH = 2.15;
/** The curve of a shell, higher towards the platform. */
const LINE: readonly Flat[] = Array.from({ length: 13 }, (_, index): Flat => {
  const angle = Math.PI * (1 - index / 12);
  return [MIDDLE + Math.cos(angle) * HALF, EAVES + 0.05 + Math.sin(angle) ** 0.8 * HIGH];
});

/** A flowerpot, with its rim at the top. */
function flowerpot(part: Part, at: Point, size: number, detail: Detail, colour = CLAY): void {
  part.add(
    'matte',
    lathe(
      [
        [0, 0],
        [0.2, 0],
        [0.28, 0.42],
        [0.34, 0.42],
        [0.35, 0.58],
        [0.29, 0.58],
        [0.28, 0.5],
        [0, 0.5],
      ],
      pick(detail, 22, 11, 6),
    ),
    { at, size, colour },
  );
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#9cc476',
      floor: 'slabs',
      deck: '#e9dcf5',
      skirt: PLUM,
      skirtMaterial: 'gloss',
      line: CREAM,
      step: LILAC,
      desk: SHELL,
    },
    detail,
  );
  backWall(
    part,
    { material: 'gloss', colours: [LILAC, '#e6daf4'], boards: 26, top: 1.1, cap: PLUM },
    detail,
  );
  for (const z of bays(5)) {
    for (const x of POST_X) {
      // Each post is a stack of flowerpots, upside down.
      const pots = pick(detail, 7, 7, 1);
      if (detail === 2) {
        bar(part, 'matte', [x, 0.08, z], [x, EAVES + 0.1, z], 0.13, CLAY, detail);
        continue;
      }
      const tall = (EAVES + 0.05) / pots;
      for (let index = 0; index < pots; index++) {
        // The skirt of the platform hides the lowest pots.
        if (x !== LEFT && 0.05 + (index + 0.5) * tall < TOP) continue;
        part.add(
          'matte',
          lathe(
            [
              [0.19, 0],
              [0.2, 0.13],
              [0.16, 0.14],
              [0.12, tall],
              [0, tall],
            ],
            pick(detail, 16, 8, 5),
          ),
          { at: [x, 0.05 + index * tall, z], colour: index % 2 ? CREAM : CLAY },
        );
      }
    }
    part.add(
      'gloss',
      tube(
        LINE.filter((_, index) => index % 2 === 0).map(([x, y]): Point => [x, y - 0.09, z]),
        0.075,
        detail,
      ),
      { colour: PLUM },
    );
  }
  roof(
    part,
    {
      line: LINE,
      material: 'gloss',
      colour: SHELL,
      stripes: [SHELL, CLAY, SHELL, '#b8713f'],
      tile: 0.75,
      rows: 0.05,
    },
    detail,
  );
  eaveGlow(part, LINE, '#f3e4ff', detail);
  // Pale bands cross the shell, as they do on a real one.
  for (const z of [-0.1, -3.6, -7.2, -10.8, -14.4, -17.9]) {
    part.add(
      'gloss',
      wire(
        LINE.map(([x, y]): Point => [x, y + 0.03, z]),
        0.1,
        detail,
      ),
      { colour: CREAM },
    );
  }
  for (const [z, facing] of ENDS) {
    gable(part, LINE, z - facing * 0.05, 'gloss', CLAY, detail);
    // The great spiral, with lights that follow it to the middle.
    const count = pick(detail, 84, 46, 20);
    const turns = 2.7;
    const path = Array.from({ length: count }, (_, index): Point => {
      const share = index / (count - 1);
      const angle = Math.PI - share * turns * Math.PI * 2;
      const size = 1 - share * 0.96;
      const up = Math.sin(angle);
      return [
        MIDDLE + Math.cos(angle) * (HALF - 0.75) * size,
        EAVES + 1.06 + up * 0.92 * size,
        z + facing * (0.09 + share * 0.1),
      ];
    });
    part.add('gloss', wire(path, 0.095, detail), { colour: CREAM });
    const lights = pick(detail, 26, 14, 0);
    for (let light = 0; light < lights; light++) {
      const share = 1 - (1 - (light + 0.5) / lights) ** 1.0;
      const [x, y, front] = path[
        Math.min(count - 1, Math.round(share ** 0.75 * (count - 1)))
      ] as Point;
      part.add('bulb', globe(detail === 0 ? 1 : detail, 10), {
        at: [x, y, front + facing * 0.11],
        size: 0.06,
        colour: '#fff0c4',
      });
    }
    part.box('gloss', [HALF * 2 - 0.2, 0.16, 0.14], {
      at: [MIDDLE, EAVES + 0.06, z + facing * 0.06],
      colour: PLUM,
    });
  }
  // Three snails race along the ridge. Nobody has won yet.
  for (const [z, side, colour] of [
    [-3.4, -0.35, '#7fb0d8'],
    [-8.6, 0.3, SHELL],
    [-13.4, -0.1, '#e58aa8'],
  ] as const) {
    snail(
      part,
      { at: [MIDDLE + side, EAVES + HIGH + 0.05, z], turn: [0, side * 0.6, 0], size: 1.7 },
      detail,
      colour,
    );
  }
  part.add(
    'glass',
    wire(
      Array.from({ length: 20 }, (_, index): Point => [
        MIDDLE + Math.sin(index * 0.9) * 0.28,
        EAVES + HIGH + 0.09,
        -0.4 - index * 0.9,
      ]),
      0.05,
      detail,
    ),
    { colour: '#eef6ff' },
  );
  if (detail === 2) return part;
  // Big leaves shade the way in and the way out.
  const blades = new Blades();
  for (let index = 0; index < 22; index++) {
    const z = -0.5 - index * 0.81;
    const base = new Vector3(RIGHT + 0.3, EAVES + 0.02, z);
    blades.add({
      base,
      tip: new Vector3(
        RIGHT + 0.62,
        EAVES - 0.42 - (index % 3) * 0.12,
        z + Math.sin(index * 1.7) * 0.12,
      ),
      width: 0.52,
      facing: new Vector3(0.8, 0.6, 0),
      colour: [GREEN, '#93c86a', '#6aa348'][index % 3] ?? GREEN,
      lift: 0.09,
    });
  }
  part.add('leaf', blades.geometry());
  // Flowerpots hang upside down as lamps.
  for (let index = 0; index < 6; index++) {
    const z = -1.5 - index * 3;
    bar(part, 'metal', [2.5, EAVES + 1.7, z], [2.5, EAVES + 0.5, z], 0.016, PLUM, detail);
    part.add(
      'matte',
      lathe(
        [
          [0.3, 0],
          [0.3, 0.12],
          [0.25, 0.12],
          [0.17, 0.5],
          [0, 0.5],
        ],
        pick(detail, 20, 10, 6),
      ),
      { at: [2.5, EAVES, z], colour: CLAY },
    );
    part.add('bulb', globe(detail, 14), {
      at: [2.5, EAVES - 0.0, z],
      size: 0.17,
      colour: '#fff0c4',
    });
  }
  for (const [z, size, petals, colour] of [
    [-7.0, 0.95, '#ffffff', CLAY],
    [-8.0, 0.7, '#ff8fb4', PLUM],
    [-10.0, 0.7, '#ffd34d', LILAC],
    [-11.0, 0.95, '#b58cf0', CLAY],
    [-1.1, 0.9, '#ff8fb4', CLAY],
    [-16.9, 0.9, '#ffffff', CLAY],
  ] as const) {
    flowerpot(part, [3.87, TOP, z], size, detail, colour);
    part.add('matte', globe(detail, 16), {
      at: [3.87, TOP + 0.5 * size, z],
      size: [0.27 * size, 0.04, 0.27 * size],
      colour: '#5f4630',
    });
    flowers(
      part,
      Array.from({ length: 5 }, (_, index) => {
        const angle = index * 1.26;
        return [
          [
            3.87 + Math.cos(angle) * 0.12 * size,
            TOP + 0.5 * size,
            z + Math.sin(angle) * 0.16 * size,
          ],
          (0.42 + (index % 3) * 0.13) * size,
          petals,
        ] as const;
      }),
      detail,
      0.13 * size,
    );
  }
  snail(part, { at: [3.8, TOP, -9.0], turn: [0, 0.5, 0], size: 0.75 }, detail, '#7fb0d8');
  // A silver trail wanders along the wall behind the train, with the snail that made it.
  part.add(
    'glow',
    wire(
      Array.from({ length: 34 }, (_, index): Point => [
        LEFT + 0.05,
        0.62 + Math.sin(index * 0.7) * 0.2,
        -1.6 - index * 0.46,
      ]),
      0.025,
      detail,
    ),
    { colour: '#f3ecff' },
  );
  bar(
    part,
    'gloss',
    [LEFT + 0.03, 0.2, -0.3],
    [LEFT + 0.03, 0.2, -LENGTH + 0.3],
    0.05,
    PLUM,
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.5,
} satisfies ModelSource;
