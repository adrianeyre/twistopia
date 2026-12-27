import { Brush, HALF, TAU, upTo } from '../kit/brush.ts';
import type { Point } from '../kit/brush.ts';
import { nameBoard } from '../kit/dark.ts';
import { PAINT } from '../kit/fairground.ts';
import { patches } from '../kit/hides.ts';
import { pick } from '../kit/part.ts';
import type { Detail, ModelSource, Part } from '../kit/part.ts';
import {
  chute,
  cushion,
  deck,
  lampString,
  netFence,
  playground,
  shrub,
  stairs,
  wayOf,
} from '../kit/play.ts';
import { ball, blend, carve, egg, limb, mirrored, slab } from '../kit/sculpt.ts';
import { blades, bough, crown } from '../kit/wood.ts';

const { ride, stretch } = wayOf('drop-slide');

const COAT = patches(1.25, '#c9782e', '#f8dfa4', 0.17);
const CREAM = '#f8e4b4';
const HOOF = '#6a4630';
const TOP = 10.2;
const TIE = '#d8372f';

/** The giraffe sits with its forelegs stretched out on each side of the slide. */
function giraffe(brush: Brush): void {
  const neck = blend(
    0.7,
    limb([0, 3.2, 0.5], [0, 9.6, -0.3], 1.8, 1.32),
    limb([0, 9.6, -0.3], [0, 13.2, -0.3], 1.32, 1.12),
    egg([0, 2.9, -2.5], [2.1, 2.2, 3.0]),
    ball([0, 2.7, 0.7], 2.0),
  );
  const body = blend(
    0.45,
    neck,
    mirrored(limb([1.5, 1.9, 1.0], [1.95, 0.75, 3.4], 0.85, 0.55)),
    mirrored(limb([1.95, 0.75, 3.4], [2.0, 0.55, 6.3], 0.55, 0.42)),
    mirrored(egg([1.9, 1.5, -3.2], [1.0, 1.5, 1.6])),
    mirrored(limb([2.2, 0.5, -3.6], [2.4, 0.5, -0.9], 0.55, 0.42)),
  );
  // A doorway in its neck, with a deck in it, opens to the front and to the bridge.
  const door = slab([1.65, TOP + 1.12, 0.95], [2.3, 1.16, 1.4], 0.35);
  brush.form(
    'gloss',
    carve(0.08, body, door, limb([0, 11.2, 1.45], [0, 8.7, 2.1], 0.66)),
    [-3.2, -0.1, -5.8],
    [3.2, 13.7, 7.0],
    pick(brush.detail, 0.14, 0.14, 0.17),
    (x, y, z) => {
      if (z > 6.1 || (z > -1.2 && z < -0.4 && Math.abs(x) > 1.8 && y < 1)) return HOOF;
      if (y > TOP + 0.05 && y < TOP + 2.3 && z > -0.42 && x > -0.62 && Math.hypot(x, z) < 1.12)
        return '#8a4a26';
      return Math.abs(x) < 1.1 && z > 1.2 && y < 4 ? CREAM : COAT(x, y, z);
    },
  );
  // A mane runs down the back of its neck.
  for (const tuft of upTo(pick(brush.detail, 26, 14, 6))) {
    const share = tuft / pick(brush.detail, 25, 13, 5);
    const y = 13.2 - share * 8;
    const z = y > 9.6 ? -0.25 * ((y - 9.6) / 3.6) - 1.3 : -1.36 - (9.6 - y) * 0.02;
    brush.part.add('cloth', brush.spike(0.24, 0.9), {
      at: [0, y, z],
      size: [0.6, 1, 1],
      turn: [-2.1, 0, 0],
      colour: tuft % 2 ? '#7a4526' : '#8f5530',
    });
  }
}

function head(detail: Detail): Part {
  const brush = new Brush(detail);
  const coat = patches(0.8, '#c9782e', '#f8dfa4', 0.17);
  brush.form(
    'gloss',
    carve(
      0.05,
      blend(
        0.25,
        limb([0, -0.35, 0], [0, 0.6, 0.15], 1.02, 0.95),
        egg([0, 0.95, 0.35], [0.98, 0.9, 1.05]),
        limb([0, 0.75, 1.1], [0, 0.6, 2.05], 0.72, 0.68),
        mirrored(ball([0.55, 1.35, 0.75], 0.36)),
      ),
      mirrored(ball([0.24, 0.95, 2.72], 0.13)),
    ),
    [-1.3, -0.5, -1.1],
    [1.3, 2.0, 2.95],
    0.125,
    (x, y, z) => (z > 1.25 + Math.sin(x * 3) * 0.08 ? CREAM : coat(x, y, z)),
  );
  for (const side of [-1, 1]) {
    brush.ball('gloss', [side * 0.62, 1.42, 0.98], [0.27, 0.32, 0.2], '#ffffff', [
      0,
      side * 0.4,
      0,
    ]);
    brush.ball('gloss', [side * 0.63, 1.4, 1.13], [0.15, 0.2, 0.09], '#2a1a12', [0, side * 0.4, 0]);
    brush.bead('gloss', [side * 0.6, 1.49, 1.22], 0.05, '#ffffff');
    for (const lash of [-1, 0, 1]) {
      brush.rod(
        'gloss',
        [side * (0.68 + lash * 0.13), 1.68, 1.02],
        [side * (0.76 + lash * 0.2), 1.88, 1.16],
        0.028,
        '#2a1a12',
      );
    }
    brush.rod('gloss', [side * 0.32, 1.7, 0.25], [side * 0.42, 2.45, 0.12], 0.13, '#e8a84c');
    brush.ball('cloth', [side * 0.43, 2.55, 0.1], 0.24, '#7a4526');
    brush.ball('gloss', [side * 0.62, 0.62, 2.1], [0.12, 0.14, 0.14], '#f2a08a');
  }
  brush.hose(
    'gloss',
    [
      [-0.5, 0.5, 2.42],
      [-0.26, 0.34, 2.62],
      [0, 0.3, 2.68],
      [0.26, 0.34, 2.62],
      [0.5, 0.5, 2.42],
    ],
    0.045,
    '#8a4a34',
  );
  brush.ball('gloss', [0.12, 0.2, 2.62], [0.2, 0.2, 0.07], '#e8647a', [0.25, 0, 0]);
  return brush.part;
}

/** A thorn tree with a flat top. */
function acacia(brush: Brush, [x, y, z]: Point, high: number): void {
  const [bark, dark] = ['#9a7048', '#7d5838'];
  bough(
    brush,
    [
      [x, y, z],
      [x + 0.12, y + high * 0.4, z],
      [x - 0.1, y + high * 0.62, z],
    ],
    [0.2, 0.14],
    bark,
    dark,
  );
  for (const [index, [dx, dy, dz, size]] of (
    [
      [0, 0.1, 0, 1.15],
      [0.85, -0.12, 0.25, 0.8],
      [-0.85, -0.05, -0.15, 0.85],
      [0.1, -0.15, 0.8, 0.75],
      [-0.1, -0.2, -0.8, 0.75],
    ] as const
  ).entries()) {
    if (index > 0) {
      bough(
        brush,
        [
          [x - 0.1, y + high * 0.58, z],
          [x + dx * 0.5, y + high * 0.76, z + dz * 0.5],
          [x + dx * 0.9, y + high * 0.95 + dy, z + dz * 0.9],
        ],
        [0.11, 0.05],
        bark,
        dark,
      );
    }
    crown(
      brush,
      [x + dx, y + high + dy, z + dz],
      [size, size * 0.36, size],
      ['#6fa040', '#83b04a', '#5f9038'][index % 3] as string,
    );
  }
}

function base(detail: Detail): Part {
  const brush = new Brush(detail);
  const { part } = brush;
  const { half } = playground(brush, ride, { paths: '#d8b06a' });
  giraffe(brush);

  // The slide is its necktie: striped, with a knot below the chin.
  const way = stretch([0, TOP, 0.75], [0, 0.55, 9]);
  chute(brush, way, (metres) => (Math.floor(metres / 0.55) % 3 === 2 ? '#ffd24a' : TIE), {
    wide: 0.56,
    wall: 0.42,
    rim: '#a8221f',
    under: '#a8221f',
    each: 0.18,
  });
  for (const side of [-1, 1]) {
    brush.ball('cloth', [side * 1.05, TOP - 0.15, 1.12], [0.62, 0.34, 0.24], TIE, [
      0,
      side * 0.35,
      side * 0.2,
    ]);
  }
  for (const [y, z] of [
    [1.0, 5.6],
    [0.55, 7.7],
  ] as const) {
    for (const side of [-1, 1]) {
      brush.rod('gloss', [side * 0.55, 0, z], [side * 0.5, y, z], 0.07, '#ffd24a');
    }
    brush.rod('gloss', [-0.55, y - 0.16, z], [0.55, y - 0.16, z], 0.06, '#ffd24a');
  }

  // Three flights of stairs climb round the back.
  const look = {
    tread: (index: number) => (index % 2 ? '#c98a4a' : '#b97a3e'),
    side: '#2f8f7a',
    rail: '#f6e7c2',
  };
  stairs(
    brush,
    [
      [-4.5, 0, 5],
      [-4.5, 4.4, -5.2],
    ],
    1.15,
    look,
  );
  stairs(
    brush,
    [
      [-3.4, 4.4, -7.2],
      [3.4, 7.4, -7.2],
    ],
    1.15,
    look,
  );
  stairs(
    brush,
    [
      [4.5, 7.4, -6.2],
      [4.5, 10.2, -0.9],
    ],
    1.15,
    look,
  );
  const floor = { boards: '#c98a4a', trim: '#2f8f7a' };
  deck(brush, [-4.45, 4.4, -6.7], [2.1, 3.0], { ...floor, post: '#2f8f7a', thick: 0.12 });
  deck(brush, [4.45, 7.4, -7.05], [2.1, 1.75], { ...floor, post: '#2f8f7a', thick: 0.12 });
  deck(brush, [2.05, TOP, 0.0], [6.3, 1.75], floor);
  for (const [x, z] of [
    [5.05, 0.75],
    [3.95, 0.75],
    [5.05, -0.75],
  ] as const) {
    brush.rod('gloss', [x, 0, z], [x, TOP - 0.1, z], 0.13, '#2f8f7a');
    brush.can('metal', [x, 0.1, z], [0.24, 0.3, 0.2], '#8d949c');
  }
  // Braces tie the tall posts together.
  for (const y of [3.4, 6.8]) {
    brush.rod('gloss', [5.05, y, 0.75], [5.05, y, -0.75], 0.06, '#f6e7c2');
    brush.rod('gloss', [5.05, y, 0.75], [3.95, y, 0.75], 0.06, '#f6e7c2');
    brush.rod('gloss', [5.05, y - 3.2, 0.75], [5.05, y, -0.75], 0.05, '#f6e7c2');
    brush.rod('gloss', [5.05, y - 3.2, 0.75], [3.95, y, 0.75], 0.05, '#f6e7c2');
  }
  for (const [x, z, y] of [
    [-5.08, 0, 2.05],
    [-3.92, 0, 2.05],
    [0, -7.78, 5.72],
    [0, -6.62, 5.72],
  ] as const) {
    brush.rod('gloss', [x, 0, z], [x, y, z], 0.1, '#2f8f7a');
  }
  const fences: readonly (readonly [Point, Point])[] = [
    [
      [-5.45, 4.4, -5.25],
      [-5.45, 4.4, -8.15],
    ],
    [
      [-5.45, 4.4, -8.15],
      [-3.45, 4.4, -8.15],
    ],
    [
      [-3.45, 4.4, -5.25],
      [-3.45, 4.4, -6.55],
    ],
    [
      [3.45, 7.4, -7.88],
      [5.45, 7.4, -7.88],
    ],
    [
      [5.45, 7.4, -7.88],
      [5.45, 7.4, -6.25],
    ],
    [
      [5.15, TOP, -0.85],
      [5.15, TOP, 0.82],
    ],
    [
      [5.15, TOP, 0.82],
      [1.35, TOP, 0.82],
    ],
    [
      [3.9, TOP, -0.82],
      [1.4, TOP, -0.82],
    ],
  ];
  for (const [from, to] of fences) netFence(brush, from, to, '#ffd24a');

  // A soft landing between its hooves, under an arch with the name.
  part.box('matte', [3.2, 0.16, 5.0], { at: [0, 0.08, 7.4], colour: '#ecd08c' }, 0.6);
  for (const side of [-1, 1]) {
    for (const bag of upTo(4)) {
      cushion(
        brush,
        [side * 1.62, 0.2, 7.55 + bag * 0.62],
        [0.36, 0.4, 0.6],
        bag % 2 ? TIE : '#ffd24a',
      );
    }
    const x = side * 3.05;
    brush.rod('wood', [x, 0, 7.9], [x, 3.65, 7.9], 0.15, '#9a6a3c');
    brush.ball('gold', [x, 3.78, 7.9], 0.2, PAINT.gold);
    brush.box('bulb', [x, 2.3, 8.12], [0.2, 0.3, 0.16], PAINT.bulb);
    brush.can('gold', [x, 2.52, 8.12], [0.04, 0.2, 0.14], PAINT.gold, undefined, 4);
  }
  nameBoard(brush, [0, 3.05, 7.95], 'DROP SLIDE', 0.62, {
    board: '#2f8f7a',
    letters: '#fff2c4',
    edge: '#ffd24a',
  });
  lampString(brush, [5.1, TOP + 1.1, 0.9], [3.05, 3.9, 7.9], ['#ffe9a8', '#ffb45a'], 0.8);
  lampString(brush, [-5.4, 5.6, -5.25], [-3.05, 3.9, 7.9], ['#ffe9a8', '#ffb45a'], 0.8);

  // Dry grass, thorn trees and a zebra-striped rock or two.
  acacia(brush, [4.6, 0, 4.6], 3.1);
  acacia(brush, [-2.7, 0, 8.6], 1.7);
  for (const [x, z, size] of [
    [5.2, 7.9, 0.5],
    [-5.3, 7.9, 0.42],
    [3.4, 2.6, 0.55],
    [-2.9, 3.3, 0.5],
    [3.2, -5.2, 0.6],
    [-5.3, -9.6, 0.6],
    [0.6, -9.5, 0.7],
    [5.2, -9.4, 0.65],
  ] as const) {
    shrub(brush, [x, 0, z], size, x > 0 ? '#ffb43c' : '#ff7a5a');
  }
  const dry = ['#c9b04a', '#a8b04a', '#dcc466'];
  blades(brush, [-3.6, -9.9], [5.6, -8.3], 60, dry, 0.5);
  blades(brush, [2.9, -4.4], [3.7, 7.4], 40, dry, 0.45);
  blades(brush, [-3.7, -4.6], [-2.8, 7.6], 40, dry, 0.45);
  blades(brush, [2.6, 6.2], [half[0] - 0.4, half[1] - 0.5], 34, dry, 0.45);
  return part;
}

export default {
  build: (detail) => {
    const brush = new Brush(detail);
    const ear = (side: 1 | -1) =>
      brush.make((own) => {
        own.ball('gloss', [side * 0.5, 0.08, 0], [0.56, 0.24, 0.12], '#d58a3a', [
          0,
          side * -0.25,
          side * 0.2,
        ]);
        own.ball('gloss', [side * 0.52, 0.08, 0.07], [0.4, 0.14, 0.08], '#f6c8a0', [
          0,
          side * -0.25,
          side * 0.2,
        ]);
      });
    return {
      static: base(detail),
      head: head(detail),
      'ear-left': ear(1),
      'ear-right': ear(-1),
      tail: brush.make((own) => {
        own.hose(
          'gloss',
          [
            [0, 0, 0.2],
            [0, 0.05, -0.45],
            [0, -0.7, -0.8],
            [0, -1.7, -0.75],
          ],
          0.09,
          '#d58a3a',
        );
        own.turned(
          'cloth',
          [0, -2.5, -0.75],
          [
            [0, 0],
            [0.2, 0.25],
            [0.16, 0.6],
            [0.06, 0.9],
          ],
          '#7a4526',
          [HALF * 0.05, TAU / 8, 0],
        );
      }),
    };
  },
  shading: 0.5,
} satisfies ModelSource;
