import { Brush, HALF, TAU, curved, upTo } from '../kit/brush.ts';
import type { Flat, Point } from '../kit/brush.ts';
import { nameBoard } from '../kit/dark.ts';
import { PAINT, lantern } from '../kit/fairground.ts';
import { pick } from '../kit/part.ts';
import type { Detail, ModelSource, Part } from '../kit/part.ts';
import {
  cushion,
  deck,
  lampString,
  lift,
  netFence,
  netOver,
  pipe,
  playground,
  shrub,
  stairs,
  wayOf,
} from '../kit/play.ts';
import { blend, egg, limb, mirrored } from '../kit/sculpt.ts';
import { fern, palm, boulder } from '../kit/scenery.ts';
import { blades, crown, bough } from '../kit/wood.ts';

const { ride, stretch } = wayOf('zip-line');

const POST = '#8a5a34';
const BOARD = '#c08a50';
const TEAL = '#1f9a94';
const YELLOW = '#ffc93a';
const RED = '#e2472f';
/** How far the cable is above the seat. */
const CABLE = 2.0;

const OUT = stretch([-2.6, 8.15, 14.3], [-2.6, 6.1, -13.8]);
const BACK = stretch([2.7, 7.75, -13.9], [2.7, 1.75, 14.2]);

/** A tall post of several logs tied together. */
function mast(brush: Brush, [x, z]: Flat, high: number, thick = 0.15): void {
  const { detail } = brush;
  brush.part.add('wood', brush.gemCan(thick * 0.86, thick, high, pick(detail, 11, 7, 4)), {
    at: [x, high / 2, z],
    colour: POST,
    vary: 0.12,
  });
  if (detail === 2) return;
  brush.can('matte', [x, 0.12, z], [thick * 1.7, thick * 2.1, 0.24], '#a39c90', undefined, 9);
  for (const y of upTo(Math.floor(high / 2.4))) {
    brush.can(
      'cloth',
      [x, 1.9 + y * 2.4, z],
      [thick * 1.12, thick * 1.12, 0.22],
      '#e4cd9a',
      undefined,
      10,
    );
  }
}

/** A round roof of palm leaves in shaggy layers. */
function thatch(brush: Brush, [x, y, z]: Point, radius: number, high: number): void {
  const { detail } = brush;
  const layers = pick(detail, 4, 3, 1);
  for (const layer of upTo(layers)) {
    const share = layer / layers;
    const low = 1 - share;
    const top = Math.max(0.02, 1 - (layer + 1.35) / layers);
    const sides = pick(detail, 44, 24, 10);
    brush.skin(
      'cloth',
      [sides, 1],
      (u, v) => {
        const angle = u * TAU;
        const ragged = v < 0.5 ? 1 + Math.sin(u * sides * 2.2) * 0.035 : 1;
        const out = radius * (v < 0.5 ? low : top) * ragged;
        const up = high * (1 - (v < 0.5 ? low : top)) - (v < 0.5 ? 0.16 : 0);
        return [x + Math.sin(angle) * out, y + up, z + Math.cos(angle) * out];
      },
      (px, _y, pz) => (Math.sin(Math.atan2(px - x, pz - z) * 31) > 0 ? '#d9b25c' : '#c49a48'),
    );
  }
  brush.part.add('cloth', brush.gemCone(radius * 0.97, high * 0.94, pick(detail, 20, 12, 8)), {
    at: [x, y + high * 0.44, z],
    colour: '#a17a38',
  });
  brush.ball('gloss', [x, y + high, z], 0.2, RED);
}

/** A toucan, whose beak is a part of its own. */
function toucan(detail: Detail): Part {
  const brush = new Brush(detail);
  brush.form(
    'matte',
    blend(
      0.14,
      egg([0, 0.45, -0.05], [0.44, 0.56, 0.44]),
      egg([0, 1.0, 0.22], [0.36, 0.36, 0.38]),
      limb([0, 0.2, -0.35], [0, -0.35, -0.95], 0.2, 0.1),
      mirrored(limb([0.38, 0.6, 0], [0.42, 0.1, -0.5], 0.15, 0.06)),
    ),
    [-0.7, -0.6, -1.2],
    [0.7, 1.5, 0.75],
    0.08,
    (x, y, z) =>
      z > 0.2 && y > 0.55 && Math.abs(x) < 0.32 ? '#fff2cc' : y < -0.05 ? RED : '#23303c',
  );
  for (const side of [-1, 1]) {
    brush.ball('gloss', [side * 0.29, 1.12, 0.36], [0.07, 0.13, 0.13], '#5ac0e8');
    brush.ball('gloss', [side * 0.335, 1.12, 0.38], [0.04, 0.06, 0.06], '#14181e');
    brush.ball('gloss', [side * 0.18, -0.1, 0.12], [0.1, 0.06, 0.16], '#5a8cc0');
  }
  return brush.part;
}

const beak = (detail: Detail): Part =>
  new Brush(detail).make((brush) => {
    brush.form(
      'gloss',
      blend(
        0.1,
        limb([0, 0, -0.28], [0, 0.05, 0.35], 0.21, 0.19),
        limb([0, 0.05, 0.35], [0, -0.2, 0.8], 0.19, 0.06),
      ),
      [-0.35, -0.4, -0.6],
      [0.35, 0.4, 1.0],
      0.06,
      (_x, y, z) => (z > 0.62 ? '#23303c' : y > 0.06 ? YELLOW : z > 0.2 ? RED : '#ff8f2a'),
    );
  });

/** A parrot that flies along the cable with a seat under it. It faces -Z, from the seat. */
function parrot(detail: Detail): Part {
  const brush = new Brush(detail);
  const y = 1.52;
  brush.form(
    'gloss',
    blend(
      0.08,
      egg([0, y, 0.05], [0.2, 0.18, 0.42]),
      egg([0, y + 0.12, -0.42], [0.17, 0.17, 0.18]),
      limb([0, y, 0.4], [0, y - 0.04, 1.1], 0.12, 0.05),
    ),
    [-0.3, y - 0.3, -0.75],
    [0.3, y + 0.4, 1.25],
    0.07,
    (_x, _y, z) => (z > 0.75 ? '#2f7fd8' : z > 0.45 ? YELLOW : RED),
  );
  brush.form(
    'gloss',
    blend(
      0.04,
      limb([0, y + 0.16, -0.58], [0, y + 0.1, -0.7], 0.09, 0.06),
      limb([0, y + 0.1, -0.7], [0, y, -0.7], 0.06, 0.02),
    ),
    [-0.14, y - 0.05, -0.85],
    [0.14, y + 0.3, -0.45],
    0.045,
    '#f2ead6',
  );
  for (const side of [-1, 1]) {
    brush.ball('gloss', [side * 0.125, y + 0.17, -0.5], [0.05, 0.08, 0.08], '#ffffff');
    brush.ball('gloss', [side * 0.16, y + 0.17, -0.52], [0.03, 0.04, 0.04], '#14181e');
    // Three rows of feathers make each wing.
    for (const [row, colour] of [RED, YELLOW, '#2f7fd8'].entries()) {
      const reach = 0.72 + row * 0.22;
      const outline: readonly Flat[] = [
        [0, 0.2 - row * 0.04],
        [reach * 0.55, 0.3 - row * 0.05],
        [reach, 0.1 - row * 0.06],
        [reach * 0.9, -0.16 - row * 0.1],
        [reach * 0.55, -0.12 - row * 0.12],
        [reach * 0.25, -0.2 - row * 0.12],
        [0, -0.16 - row * 0.08],
      ];
      brush.cut(
        'gloss',
        curved(
          outline.map(([x, up]): Flat => [x * side, up]),
          pick(detail, 3, 2, 1),
        ),
        0.03,
        [side * 0.1, y + 0.09 - row * 0.03, 0],
        colour,
        [-HALF, side * -0.16, 0],
      );
    }
    // Straps to the seat.
    brush.rod('cloth', [side * 0.16, y - 0.08, 0.02], [side * 0.36, 0.05, 0.06], 0.025, '#2b3440');
    brush.rod('cloth', [side * 0.36, 0.05, 0.22], [side * 0.36, 0.05, -0.3], 0.03, '#2b3440');
  }
  brush.box('gloss', [0, -0.035, -0.06], [0.8, 0.07, 0.6], TEAL, undefined, 0, 0.03);
  brush.rod('metal', [-0.42, 0.62, -0.32], [0.42, 0.62, -0.32], 0.03, YELLOW);
  for (const side of [-1, 1])
    brush.rod('cloth', [side * 0.4, 0.62, -0.32], [side * 0.15, y - 0.1, -0.05], 0.018, '#2b3440');
  // Two wheels run on the cable.
  brush.box('metal', [0, 1.86, 0], [0.06, 0.32, 0.5], '#6d7680');
  for (const z of [-0.2, 0.2]) {
    brush.can('metal', [0, CABLE + 0.09, z], [0.1, 0.1, 0.09], '#c4ccd4', [0, 0, HALF]);
  }
  return brush.part;
}

function crocodile(brush: Brush, at: Point, turn: number): void {
  const own = brush.fresh();
  own.form(
    'gloss',
    blend(
      0.12,
      egg([0, 0.1, 0], [0.42, 0.28, 1.0]),
      limb([0, 0.14, 0.8], [0, 0.12, 2.0], 0.28, 0.17),
      limb([0, 0.08, -0.8], [0.35, 0.05, -2.2], 0.24, 0.05),
      mirrored(limb([0.17, 0.3, 1.05], [0.17, 0.36, 1.08], 0.12, 0.11)),
    ),
    [-0.7, -0.15, -2.4],
    [0.7, 0.6, 2.3],
    0.11,
    (_x, y, z) => (y > 0.2 ? '#4f8a3c' : z > 1.2 && y < 0.1 ? '#d8d68a' : '#6aa24c'),
  );
  for (const side of [-1, 1]) {
    own.ball('gloss', [side * 0.18, 0.42, 1.16], 0.075, YELLOW);
    own.ball('gloss', [side * 0.18, 0.43, 1.22], [0.025, 0.06, 0.03], '#14181e');
    for (const tooth of upTo(5)) {
      own.part.add('gloss', own.spike(0.03, 0.09), {
        at: [side * (0.235 - tooth * 0.018), 0.13, 1.25 + tooth * 0.15],
        turn: [Math.PI, 0, 0],
        colour: '#ffffff',
      });
    }
  }
  for (const ridge of upTo(9)) {
    own.part.add('gloss', own.spike(0.07, 0.16), {
      at: [ridge > 7 ? 0.12 : 0, 0.38 - Math.abs(ridge - 3) * 0.035, 0.7 - ridge * 0.25],
      colour: '#3f7430',
    });
  }
  brush.put(own, at, turn);
}

/** The first lookout, with stairs that wind up inside its posts. */
function lookout(brush: Brush): void {
  const look = {
    tread: (index: number) => (index % 2 ? BOARD : '#b07c44'),
    side: POST,
    rail: YELLOW,
  };
  const floor = { boards: BOARD, trim: POST };
  stairs(
    brush,
    [
      [-4.5, 0, 16.2],
      [-4.5, 3.2, 10.6],
    ],
    1.15,
    look,
  );
  stairs(
    brush,
    [
      [-3.5, 3.2, 9.4],
      [-1.1, 4.6, 9.4],
    ],
    1.15,
    look,
  );
  stairs(
    brush,
    [
      [0, 4.6, 10.4],
      [0, 7.6, 15.2],
    ],
    1.15,
    look,
  );
  deck(brush, [-4.45, 3.2, 9.7], [1.95, 1.85], floor);
  deck(brush, [-0.1, 4.6, 9.6], [2.0, 1.7], floor);
  deck(brush, [-1.45, 7.6, 15.95], [4.3, 1.9], floor);
  deck(brush, [-2.65, 7.6, 14.55], [1.5, 0.95], floor);
  for (const [at, high] of [
    [[-5.35, 8.85], 4.4],
    [[-5.35, 10.55], 4.4],
    [[-3.55, 8.85], 4.4],
    [[-1.0, 8.85], 5.8],
    [[0.85, 8.85], 5.8],
    [[0.85, 10.35], 5.8],
    [[-3.55, 16.85], 10.6],
    [[0.65, 16.85], 10.6],
    [[-3.55, 14.15], 10.6],
    [[0.75, 14.95], 10.6],
  ] as const) {
    mast(brush, at, high);
  }
  const fence = (a: Point, b: Point) => netFence(brush, a, b, TEAL);
  fence([-5.35, 3.2, 10.55], [-5.35, 3.2, 8.85]);
  fence([-5.35, 3.2, 8.85], [-3.55, 3.2, 8.85]);
  fence([-1.0, 4.6, 8.8], [0.85, 4.6, 8.8]);
  fence([0.85, 4.6, 8.8], [0.85, 4.6, 10.35]);
  fence([-3.55, 7.6, 16.85], [0.65, 7.6, 16.85]);
  fence([0.7, 7.6, 16.85], [0.7, 7.6, 15.0]);
  fence([-3.5, 7.6, 14.2], [-3.5, 7.6, 16.85]);
  fence([-0.7, 7.6, 15.0], [-1.85, 7.6, 15.0]);
  thatch(brush, [-1.45, 10.5, 15.6], 3.15, 2.2);
}

/** The second lookout, where riders climb a little and set off home. */
function outpost(brush: Brush): void {
  const floor = { boards: BOARD, trim: POST };
  deck(brush, [-2.5, 5.6, -14.95], [2.3, 3.5], floor);
  deck(brush, [2.65, 7.2, -15.35], [1.9, 2.2], floor);
  stairs(
    brush,
    [
      [-1.4, 5.6, -15.8],
      [1.6, 7.2, -15.8],
    ],
    1.15,
    {
      tread: (index) => (index % 2 ? BOARD : '#b07c44'),
      side: POST,
      rail: YELLOW,
    },
  );
  for (const [at, high] of [
    [[-3.6, -13.25], 6.9],
    [[-1.4, -13.25], 6.9],
    [[-3.6, -16.65], 9.0],
    [[-1.4, -16.65], 6.9],
    [[1.75, -14.3], 10.2],
    [[3.55, -14.3], 10.2],
    [[1.75, -16.45], 10.2],
    [[3.55, -16.45], 10.2],
  ] as const) {
    mast(brush, at, high);
  }
  const fence = (a: Point, b: Point) => netFence(brush, a, b, TEAL);
  fence([-3.6, 5.6, -13.3], [-3.6, 5.6, -16.65]);
  fence([-3.6, 5.6, -16.65], [-1.4, 5.6, -16.65]);
  fence([-1.4, 5.6, -13.3], [-1.4, 5.6, -15.15]);
  fence([3.55, 7.2, -14.3], [3.55, 7.2, -16.45]);
  fence([3.55, 7.2, -16.45], [1.75, 7.2, -16.45]);
  // A soft wall for anybody who arrives too fast.
  for (const pad of upTo(3)) {
    cushion(
      brush,
      [-2.5, 5.95 + pad * 0.42, -16.4],
      [2.0, 0.42, 0.3],
      [RED, YELLOW, TEAL][pad] as string,
    );
  }
  thatch(brush, [2.65, 10.1, -15.4], 2.35, 1.75);
}

function base(detail: Detail): Part {
  const brush = new Brush(detail);
  const { part } = brush;
  playground(brush, ride, { paths: '#c99a5c' });
  lookout(brush);
  outpost(brush);

  // Two cables, each with its own end posts, follow the way that the seats go.
  for (const [line, ends, colour] of [
    [
      OUT,
      [
        [-2.6, 10.45, 17.1],
        [-2.6, 8.3, -16.9],
      ],
      '#3d4650',
    ],
    [
      BACK,
      [
        [2.7, 10.2, -16.9],
        [2.7, 4.35, 17.0],
      ],
      '#3d4650',
    ],
  ] as const) {
    const cable = [
      ends[0] as Point,
      ...line
        .filter((_, index) => index % pick(detail, 12, 24, 60) === 0)
        .map((at) => lift(at, CABLE)),
      ends[1] as Point,
    ];
    pipe(brush, 'metal', cable, pick(detail, 0.035, 0.04, 0.05), colour, pick(detail, 5, 4, 3));
  }
  for (const [x, z, high] of [
    [-2.6, 17.15, 10.9],
    [-2.6, -17.0, 8.8],
    [2.7, -17.0, 10.6],
    [2.7, 17.05, 4.8],
  ] as const) {
    mast(brush, [x, z], high, 0.19);
    brush.ball('gloss', [x, high + 0.1, z], 0.26, RED);
  }

  // The landing: a low deck with a soft wall, and steps down to the way out.
  deck(brush, [3.45, 1.2, 14.6], [3.6, 2.6], { boards: BOARD, trim: POST });
  for (const x of [1.8, 5.1]) {
    for (const z of [13.45, 15.75]) mast(brush, [x, z], x < 3 || z < 14 ? 2.4 : 1.25, 0.12);
  }
  stairs(
    brush,
    [
      [4.5, 0, 17.0],
      [4.5, 1.2, 15.9],
    ],
    1.15,
    { tread: BOARD, side: POST, rail: YELLOW },
  );
  netFence(brush, [5.15, 1.2, 13.4], [5.15, 1.2, 15.8], TEAL);
  for (const pad of upTo(3)) {
    cushion(
      brush,
      [2.7, 1.45 + pad * 0.42, 15.95],
      [1.7, 0.42, 0.34],
      [YELLOW, RED, TEAL][pad] as string,
    );
  }
  // A net to catch hats and shoes under the last stretch.
  netOver(
    brush,
    [6, 14],
    (u, v) => [1.7 + u * 2, 0.95 - Math.sin(u * Math.PI) * 0.25, 6.2 + v * 7],
    '#f4ead0',
    0.024,
  );
  for (const x of [1.7, 3.7]) {
    for (const z of [6.2, 9.7, 13.2]) mast(brush, [x, z], 1.25, 0.09);
    brush.rod('cloth', [x, 0.98, 6.2], [x, 0.98, 13.2], 0.05, YELLOW);
  }

  // A river winds under the cables, with crocodiles who hope for the best.
  const bank = (z: number) => Math.sin(z * 0.32) * 0.75;
  const river = (wide: number, y: number, material: 'matte' | 'gloss', colour: string) =>
    brush.skin(
      material,
      [2, 40],
      (u, v) => {
        const z = 7.6 - v * 19.6;
        const end = Math.min(1, v * 9, (1 - v) * 9) ** 0.5;
        return [bank(z) - (u - 0.5) * 2 * wide * end, y, z];
      },
      colour,
      true,
    );
  river(2.0, 0.045, 'matte', '#c9b07a');
  river(1.65, 0.06, 'gloss', '#3f9fb8');
  crocodile(brush, [bank(3) + 0.1, 0.02, 3], 0.4);
  crocodile(brush, [bank(-6) - 0.2, 0.02, -6], 2.7);
  for (const index of upTo(pick(detail, 34, 18, 8))) {
    const z = 7.2 - ((index * 0.6) % 19);
    const side = index % 2 ? 1 : -1;
    boulder(
      part,
      [bank(z) + side * (1.85 + (index % 3) * 0.12), 0.06, z],
      [0.26, 0.2, 0.24],
      index % 3 ? '#9a9a8c' : '#84857a',
      detail,
    );
  }
  for (const [x, z, y] of [
    [0.7, 0.4, 0],
    [-0.8, -2.2, 1],
    [0.2, -9.4, 2],
  ] as const) {
    brush.can(
      'leaf',
      [bank(z) + x * 0.7, 0.085, z],
      [0.36, 0.36, 0.03],
      '#5fae4a',
      undefined,
      pick(detail, 12, 8, 5),
    );
    if (y !== 1) brush.ball('gloss', [bank(z) + x * 0.7, 0.18, z], [0.15, 0.12, 0.15], '#ff9ac0');
  }

  // Jungle: palms, broad trees kept below the cables, ferns and flowers.
  const greens = ['#3f8f3c', '#57a845', '#2f7a3a'];
  for (const [x, z, high] of [
    [-4.9, 4.8, 4.2],
    [-4.7, -4.6, 4.6],
    [4.9, -3.4, 4.6],
    [5.0, -10.6, 5.4],
    [-4.8, -10.4, 3.8],
    [0.2, -12.4, 4.4],
  ] as const) {
    palm(part, [x, 0, z], high, 0.6, detail);
  }
  for (const [x, z, high, size] of [
    [-3.1, 0.6, 3.0, 1.05],
    [-3.6, -7.6, 2.8, 1.0],
    [3.8, -7.0, 2.6, 0.95],
    [4.9, 2.2, 2.7, 0.8],
  ] as const) {
    bough(
      brush,
      [
        [x, 0, z],
        [x + 0.15, high * 0.4, z],
        [x - 0.05, high * 0.8, z],
      ],
      [0.24, 0.12],
      '#7d5636',
      '#64422a',
    );
    for (const each of upTo(4)) {
      const angle = each * 2.1;
      crown(
        brush,
        [
          x + Math.sin(angle) * size * 0.55,
          high + (each % 2) * 0.25,
          z + Math.cos(angle) * size * 0.55,
        ],
        [size * 0.8, size * 0.55, size * 0.8],
        greens[each % 3] as string,
      );
    }
  }
  for (const index of upTo(pick(detail, 30, 18, 0))) {
    const side = index % 2 ? 1 : -1;
    const z = 7.4 - index * 0.68;
    fern(
      part,
      [side * (3.3 + ((index * 0.618) % 1) * 2.1), 0, z],
      0.55 + (index % 3) * 0.14,
      greens[index % 3] as string,
      detail,
      6,
    );
  }
  for (const [x, z, flower] of [
    [-5.3, 1.5, '#ff6a4a'],
    [5.3, 0, YELLOW],
    [-5.2, -7.6, '#ff8ac0'],
    [5.3, -13, '#ff6a4a'],
    [-0.2, 12.6, YELLOW],
    [-5.3, -16.6, YELLOW],
    [1.0, 16.9, '#ff8ac0'],
    [5.2, 10.6, '#ff6a4a'],
  ] as const) {
    shrub(brush, [x, 0, z], 0.5, flower);
  }
  // Torches light the river at night.
  for (const [x, z] of [
    [-2.4, 6.6],
    [2.5, 4.4],
    [-2.6, -1.6],
    [2.9, -3.4],
    [-2.0, -9.2],
    [2.7, -9.6],
  ] as const) {
    brush.rod('wood', [x, 0, z], [x, 1.5, z], 0.055, POST);
    brush.can('wood', [x, 1.55, z], [0.14, 0.07, 0.26], '#5b3a22');
    brush.ball('glow', [x, 1.8, z], [0.11, 0.2, 0.11], '#ffb04a');
  }
  blades(brush, [-5.6, -17.4], [5.6, 11], 120, greens, 0.4);

  for (const x of [-3.0, 2.0]) mast(brush, [x, 17.55], 3.6, 0.13);
  nameBoard(brush, [-0.5, 2.95, 17.6], 'ZIP LINE', 0.72, {
    board: '#1c6f6a',
    letters: '#fff2c4',
    edge: YELLOW,
  });
  for (const [x, y, z] of [
    [-3.3, 9.9, 14.4],
    [0.5, 9.9, 15.1],
    [1.95, 9.55, -14.5],
    [3.4, 9.55, -14.5],
    [1.8, 2.75, 13.45],
    [-3.6, 7.2, -13.25],
    [-1.4, 7.2, -13.25],
  ] as const) {
    lantern(part, [x, y, z], 0.42, detail);
  }
  lampString(brush, [0.65, 10.2, 16.85], [2.7, 4.9, 17.05], [PAINT.bulb, YELLOW], 0.7);
  lampString(brush, [-1.4, 6.8, -16.65], [1.75, 9.9, -16.45], [PAINT.bulb, YELLOW], 0.5);
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    mat: parrot(detail),
    toucan: toucan(detail),
    beak: beak(detail),
    vane: new Brush(detail).make((brush) => {
      // An arrow with a fish for a tail, which turns with the wind.
      brush.rod('metal', [0, -0.3, 0], [0, 0.55, 0], 0.035, '#5a636c');
      brush.rod('gold', [0, 0.45, -0.7], [0, 0.45, 0.6], 0.035, PAINT.gold);
      brush.cone('gold', [0, 0.45, 0.72], [0.13, 0.3], PAINT.gold, [HALF, 0, 0]);
      brush.ball('gold', [0, 0.45, -0.6], [0.05, 0.2, 0.34], PAINT.gold);
      brush.ball('gold', [0, 0.45, -0.98], [0.04, 0.2, 0.1], PAINT.gold);
    }),
  }),
  shading: 0.45,
} satisfies ModelSource;
