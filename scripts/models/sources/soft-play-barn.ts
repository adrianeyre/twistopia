import { Brush, HALF, circle, curved, upTo } from '../kit/brush.ts';
import type { Flat, Point } from '../kit/brush.ts';
import { tiles } from '../kit/buildings.ts';
import { nameBoard } from '../kit/dark.ts';
import { PAINT, lantern } from '../kit/fairground.ts';
import { pick } from '../kit/part.ts';
import type { Detail, ModelSource, Part } from '../kit/part.ts';
import {
  chute,
  cushion,
  lampString,
  lift,
  mixed,
  netFence,
  pipe,
  playground,
  roll,
  shrub,
  wayOf,
} from '../kit/play.ts';
import { ball, blend, egg, limb, mirrored } from '../kit/sculpt.ts';

const { ride, stretch } = wayOf('soft-play-barn');

const RED = '#c5382e';
const CREAM = '#fbf1dc';
const HAY = '#f2c84c';
const GREEN = '#6cbf5a';
const SKY = '#62b8e0';
const PINK = '#f5a3b4';
const FOAMS = [RED, HAY, GREEN, SKY, '#a57be0', '#f08a34'] as const;
const LOFT = 2.75;
/** The barn's frame: how far it reaches to each side, and from back to front. */
const BARN = { side: 7.55, back: -6.1, front: 3.75, eave: 5.1 };
/** One side of the roof, from the eave to the ridge: how far out, and how high. */
const ROOF: readonly Flat[] = [
  [8.05, 4.75],
  [5.3, 7.55],
  [0, 9.35],
];
/** Only the back of the barn has its roof on, so that everybody can see in. */
const ROOF_FRONT = -1.9;

function frame(brush: Brush): void {
  const { detail } = brush;
  const { side, back, front, eave } = BARN;
  const beam = (from: Point, to: Point, thick = 0.24, colour = CREAM) => {
    const own = brush.fresh();
    const [dx, dy, dz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
    const flat = Math.hypot(dx, dz);
    own.box(
      'wood',
      [0, 0, 0],
      [thick, thick, Math.hypot(flat, dy)],
      colour,
      [-Math.atan2(dy, flat), 0, 0],
      0.05,
    );
    brush.put(own, mixed(from, to, 0.5), Math.atan2(dx, dz));
  };
  for (const z of [back, ROOF_FRONT, front]) {
    for (const x of [-side, side]) {
      brush.box('wood', [x, eave / 2, z], [0.3, eave, 0.3], RED, undefined, 0.05);
      cushion(brush, [x, 0.75, z], [0.52, 1.4, 0.52], HAY);
      beam([x, eave - 1.1, z], [x - Math.sign(x) * 1.1, eave + 0.1, z], 0.16);
    }
    // A rafter follows the roof on both sides.
    for (const x of [-1, 1]) {
      beam([x * (ROOF[0] as Flat)[0], (ROOF[0] as Flat)[1] - 0.12, z], [x * 5.3, 7.4, z], 0.26);
      beam([x * 5.3, 7.4, z], [0, 9.2, z], 0.26);
    }
    if (z < front) beam([-side, eave, z], [side, eave, z], 0.24, RED);
    beam([-5.3, 7.4, z], [5.3, 7.4, z], 0.2);
  }
  // The hens hang from a beam at the front.
  beam([-5.3, 7.4, 2.0], [5.3, 7.4, 2.0], 0.2);
  for (const [x, y] of [
    [-side, eave],
    [side, eave],
    [-5.3, 7.4],
    [5.3, 7.4],
    [0, 9.2],
  ] as const) {
    beam([x, y, back], [x, y, front], 0.22, y === eave ? RED : CREAM);
  }

  // Red boards and white crosses close the back, and part of each side.
  const boards = pick(detail, 34, 18, 6);
  for (const board of upTo(boards)) {
    const x = -side + ((board + 0.5) / boards) * side * 2;
    const reach = Math.abs(x);
    const top = reach > 5.3 ? 7.4 - ((reach - 5.3) / 2.75) * 2.7 : 9.2 - (reach / 5.3) * 1.8;
    brush.box(
      'wood',
      [x, top / 2, back - 0.06],
      [((side * 2) / boards) * (detail === 2 ? 1 : 0.96), top, 0.1],
      RED,
      undefined,
      0.09,
    );
  }
  for (const x of [-side, side]) {
    const count = pick(detail, 10, 6, 2);
    for (const board of upTo(count)) {
      const z = back + ((board + 0.5) / count) * (ROOF_FRONT - back);
      brush.box(
        'wood',
        [x + Math.sign(x) * 0.06, eave / 2, z],
        [0.1, eave, ((ROOF_FRONT - back) / count) * 0.96],
        RED,
        undefined,
        0.09,
      );
    }
    const out = x + Math.sign(x) * 0.14;
    for (const [from, to] of [
      [
        [out, 0.4, back + 0.2],
        [out, 2.6, ROOF_FRONT - 0.2],
      ],
      [
        [out, 2.6, back + 0.2],
        [out, 0.4, ROOF_FRONT - 0.2],
      ],
      [
        [out, 2.7, back],
        [out, 2.7, ROOF_FRONT],
      ],
    ] as const) {
      beam(from, to, 0.13);
    }
    // Round windows let the light in.
    brush.can('bulb', [out, 3.8, -4], [0.5, 0.5, 0.1], '#ffe6a8', [0, 0, HALF]);
    brush.hoop('wood', [out, 3.8, -4], [0.52, 0.09], CREAM, [0, HALF, 0]);
  }
  for (const [from, to] of [
    [
      [-6.6, 0.4, back - 0.16],
      [-0.3, 4.4, back - 0.16],
    ],
    [
      [-6.6, 4.4, back - 0.16],
      [-0.3, 0.4, back - 0.16],
    ],
    [
      [0.3, 0.4, back - 0.16],
      [6.6, 4.4, back - 0.16],
    ],
    [
      [0.3, 4.4, back - 0.16],
      [6.6, 0.4, back - 0.16],
    ],
    [
      [-7, 4.55, back - 0.16],
      [7, 4.55, back - 0.16],
    ],
  ] as const) {
    beam(from, to, 0.13);
  }

  // The roof, with a patchwork of soft tiles.
  for (const x of [-1, 1]) {
    ROOF.slice(1).forEach((top, index) => {
      const low = ROOF[index] as Flat;
      const [a, b]: [Point, Point] = [
        [x * low[0], low[1], x < 0 ? back - 0.35 : ROOF_FRONT + 0.3],
        [x * low[0], low[1], x < 0 ? ROOF_FRONT + 0.3 : back - 0.35],
      ];
      const [c, d]: [Point, Point] = [
        [x * top[0], top[1], a[2]],
        [x * top[0], top[1], b[2]],
      ];
      if (detail < 2) {
        tiles(
          brush.part,
          {
            eave: [a, b],
            ridge: [c, d],
            rows: pick(detail, 6, 4, 1),
            tile: pick(detail, 0.42, 0.8, 1),
            material: 'wood',
            colour: '#8f4a3a',
            round: true,
          },
          detail,
        );
      }
      const plain = (down: number, colour: string, flip: boolean) =>
        brush.skin(
          'wood',
          [1, 1],
          (u, v) => lift(mixed(mixed(a, b, u), mixed(c, d, u), v), down),
          colour,
          flip,
        );
      plain(detail === 2 ? 0 : -0.03, '#8f4a3a', false);
      plain(-0.07, '#d9b98a', true);
    });
  }
  roll(brush, [0, 9.38, back - 0.35], [0, 9.38, ROOF_FRONT + 0.3], 0.14, CREAM, 'wood');
  // A little lantern tower on the ridge, for the weather vane.
  brush.box('wood', [0, 9.65, -4], [1.0, 0.8, 1.0], CREAM);
  brush.box('bulb', [0, 9.68, -4], [1.04, 0.4, 0.6], PAINT.bulb);
  brush.cone('wood', [0, 10.35, -4], [0.95, 0.75], RED, [0, Math.PI / 4, 0]);
}

/** A big soft cow, lying down. Its head is a part of its own. */
function cow(brush: Brush): void {
  const own = brush.fresh();
  own.form(
    'gloss',
    blend(
      0.2,
      egg([0, 0.95, -0.3], [1.15, 0.95, 1.5]),
      limb([0, 1.2, 0.8], [0, 1.5, 1.3], 0.62, 0.5),
      mirrored(limb([0.8, 0.45, 0.6], [0.75, 0.3, 1.7], 0.38, 0.3)),
      mirrored(limb([1.0, 0.45, -1.2], [1.35, 0.3, -0.3], 0.42, 0.28)),
    ),
    [-1.8, -0.05, -2.0],
    [1.8, 2.3, 2.1],
    0.14,
    (x, y, z) => {
      if (z > 1.6 && y < 0.7) return '#5a4640';
      return Math.sin(x * 2.6 + 1) + Math.sin(z * 2.4 + y * 1.3) + Math.sin(y * 3 + x) > 0.75
        ? '#4a4048'
        : CREAM;
    },
  );
  own.hose(
    'gloss',
    [
      [0, 1.3, -1.7],
      [0.3, 1.2, -2.0],
      [0.7, 0.5, -2.0],
    ],
    0.08,
    CREAM,
  );
  own.ball('cloth', [0.75, 0.35, -2.0], [0.17, 0.26, 0.17], '#4a4048');
  own.ball('gold', [0, 0.95, 1.72], [0.2, 0.22, 0.2], PAINT.gold);
  brush.put(own, [-3.0, 0.08, -2.2]);
}

function cowHead(detail: Detail): Part {
  const brush = new Brush(detail);
  brush.form(
    'gloss',
    blend(
      0.16,
      egg([0, 0.45, 0.1], [0.62, 0.62, 0.6]),
      egg([0, 0.18, 0.62], [0.55, 0.42, 0.42]),
      mirrored(limb([0.5, 0.62, 0], [1.05, 0.5, 0.05], 0.18, 0.12)),
    ),
    [-1.3, -0.4, -0.65],
    [1.3, 1.25, 1.2],
    0.09,
    (x, y, z) => (z > 0.52 && y < 0.52 ? PINK : x > 0.12 && y > 0.35 ? '#4a4048' : CREAM),
  );
  for (const side of [-1, 1]) {
    brush.ball('gloss', [side * 0.27, 0.72, 0.58], [0.15, 0.2, 0.1], '#ffffff');
    brush.ball('gloss', [side * 0.25, 0.71, 0.66], [0.07, 0.11, 0.05], '#1d2230');
    brush.ball('gloss', [side * 0.2, 0.28, 1.03], [0.07, 0.1, 0.04], '#c9657c');
    brush.hose(
      'gloss',
      [
        [side * 0.34, 0.95, 0],
        [side * 0.58, 1.12, 0],
        [side * 0.56, 1.36, 0],
      ],
      0.09,
      '#f0dca8',
    );
  }
  brush.hose(
    'gloss',
    [
      [-0.25, 0.03, 0.98],
      [0, -0.05, 1.03],
      [0.25, 0.03, 0.98],
    ],
    0.03,
    '#a84a60',
  );
  brush.twig(
    'leaf',
    [
      [0.2, 0.0, 1.0],
      [0.45, -0.05, 1.2],
      [0.6, 0.1, 1.35],
    ],
    0.02,
    '#6a9c3c',
  );
  brush.ball('gloss', [0.62, 0.13, 1.37], [0.09, 0.09, 0.05], '#ffffff');
  return brush.part;
}

function pig(brush: Brush, at: Point, turn: number, size: number): void {
  const own = brush.fresh();
  own.form(
    'gloss',
    blend(
      0.15,
      egg([0, 0.75, -0.2], [0.75, 0.7, 1.0]),
      egg([0, 0.95, 0.75], [0.52, 0.5, 0.45]),
      limb([0, 0.85, 1.1], [0, 0.85, 1.32], 0.24, 0.24),
      mirrored(limb([0.45, 0.4, 0.5], [0.48, 0.1, 0.55], 0.22, 0.2)),
      mirrored(limb([0.45, 0.4, -0.8], [0.48, 0.1, -0.8], 0.24, 0.2)),
      mirrored(limb([0.3, 1.35, 0.7], [0.46, 1.62, 0.78], 0.17, 0.06)),
    ),
    [-1, -0.12, -1.35],
    [1, 1.8, 1.65],
    0.12,
    (_x, y, z) => (z > 1.42 ? '#e8788e' : y < 0.12 ? '#c9657c' : PINK),
  );
  for (const side of [-1, 1]) {
    own.ball('gloss', [side * 0.22, 1.14, 1.1], [0.07, 0.1, 0.06], '#1d2230');
    own.ball('gloss', [side * 0.09, 0.86, 1.55], [0.045, 0.07, 0.03], '#a84a60');
  }
  own.hose(
    'gloss',
    upTo(9).map((step): Point => [
      Math.sin(step * 1.2) * 0.12,
      0.95 + Math.cos(step * 1.2) * 0.12,
      -1.15 - step * 0.035,
    ]),
    0.05,
    '#e8788e',
  );
  brush.put(own, at, turn, size);
}

function sheep(brush: Brush, at: Point, turn: number, size: number): void {
  const own = brush.fresh();
  own.ball('cloth', [0, 0.72, 0], [0.55, 0.48, 0.68], '#fffaf0');
  for (const index of upTo(pick(brush.detail, 20, 12, 5))) {
    const [angle, up] = [index * 2.4, 0.95 - (index / 19) * 1.5];
    const out = Math.cos(up);
    own.ball(
      'cloth',
      [Math.sin(angle) * out * 0.52, 0.72 + Math.sin(up) * 0.45, Math.cos(angle) * out * 0.64],
      0.23,
      '#fffaf0',
    );
  }
  own.ball('gloss', [0, 0.95, 0.78], [0.24, 0.3, 0.26], '#4a4048');
  own.ball('cloth', [0, 1.2, 0.7], [0.26, 0.16, 0.22], '#fffaf0');
  for (const side of [-1, 1]) {
    own.ball('gloss', [side * 0.27, 1.05, 0.72], [0.15, 0.07, 0.06], '#4a4048', [
      0,
      0,
      side * -0.4,
    ]);
    own.ball('gloss', [side * 0.1, 1.02, 1.0], [0.06, 0.08, 0.04], '#ffffff');
    own.bead('gloss', [side * 0.095, 1.01, 1.035], 0.03, '#1d2230');
    for (const z of [-0.35, 0.35])
      own.can('gloss', [side * 0.26, 0.17, z], [0.1, 0.1, 0.36], '#4a4048');
  }
  brush.put(own, at, turn, size);
}

function base(detail: Detail): Part {
  const brush = new Brush(detail);
  playground(brush, ride, { paths: '#e0b46a' });

  // Foam floor tiles, fitted together.
  const [columns, rows] = [pick(detail, 15, 15, 5), pick(detail, 10, 10, 3)];
  for (const column of upTo(columns)) {
    for (const row of upTo(rows)) {
      const [w, d] = [15.2 / columns, 10 / rows];
      brush.part.box(
        'matte',
        [w * 0.985, 0.08, d * 0.985],
        {
          at: [-7.6 + (column + 0.5) * w, 0.05, -6.1 + (row + 0.5) * d],
          colour: ['#8fd07a', '#f7dc7a', '#8accea', '#f5a98a'][(column + row * 3) % 4] as string,
        },
        9,
      );
    }
  }
  frame(brush);

  // Trampolines let into a row of hay bales.
  brush.box('cloth', [-6.4, 0.18, 0], [1.75, 0.32, 7.4], '#3f7a4a');
  for (const pad of upTo(4)) {
    const z = 2.42 - pad * 1.55;
    brush.can(
      'cloth',
      [-6.4, 0.35, z],
      [0.68, 0.68, 0.02],
      '#2c3440',
      undefined,
      pick(detail, 24, 14, 8),
    );
    brush.hoop('gloss', [-6.4, 0.35, z], [0.7, 0.07], [SKY, HAY, RED, '#a57be0'][pad] as string, [
      HALF,
      0,
      0,
    ]);
  }
  for (const bale of upTo(5)) {
    const z = 2.9 - bale * 1.45;
    brush.box('cloth', [-5.25, 0.42, z], [0.55, 0.75, 1.3], HAY, undefined, 0, 0.09);
    for (const band of [-0.32, 0.32])
      brush.box('cloth', [-5.25, 0.42, z + band], [0.57, 0.77, 0.06], '#c9912e');
  }
  brush.part.add('gloss', brush.wedge([1.5, 0.34, 1.6]), {
    at: [-5.6, 0.08, 4.05],
    turn: [0, 0.75, 0],
    colour: RED,
  });
  cushion(brush, [-6.1, 0.2, -4.9], [2.3, 0.3, 1.5], SKY);

  // Big foam steps up to the hay loft.
  const flights = 8;
  for (const step of upTo(flights)) {
    const y = 0.35 + (2.4 * (step + 1)) / flights;
    cushion(
      brush,
      [-5.4 + (4 * (step + 0.5)) / flights, y / 2 + 0.03, -4.9],
      [4 / flights + 0.02, y - 0.03, 1.5],
      FOAMS[step % 6] as string,
    );
  }
  brush.box('cloth', [-0.7, LOFT / 2, -4.9], [1.45, LOFT, 1.6], HAY, undefined, 0, 0.09);
  brush.box('cloth', [6.1, LOFT / 2, -4.75], [2.2, LOFT, 1.9], HAY, undefined, 0, 0.09);
  for (const y of [0.7, 1.4, 2.1]) {
    brush.box('cloth', [6.1, y, -4.75], [2.23, 0.07, 1.93], '#c9912e');
    brush.box('cloth', [-0.7, y, -4.9], [1.48, 0.07, 1.63], '#c9912e');
  }
  netFence(brush, [-5.3, 0.6, -5.72], [-1.4, 3.0, -5.72], RED);
  netFence(brush, [-1.4, LOFT, -5.72], [0, LOFT, -5.72], RED);
  netFence(brush, [-1.35, LOFT, -4.12], [0, LOFT, -4.12], RED);
  netFence(brush, [5.05, LOFT, -5.65], [7.1, LOFT, -5.65], RED);
  netFence(brush, [7.12, LOFT, -5.65], [7.12, LOFT, -3.85], RED);
  netFence(brush, [5.05, LOFT, -3.82], [5.8, LOFT, -3.82], RED);

  // A bridge of foam logs on two ropes, over the pond.
  const bridge = stretch([0, LOFT, -4.9], [4.8, LOFT, -4.9]);
  const logs = 17;
  for (const log of upTo(logs)) {
    const [x, y, z] = bridge[Math.round(((log + 0.5) / logs) * (bridge.length - 1))] as Point;
    roll(brush, [x, y - 0.17, z - 0.55], [x, y - 0.17, z + 0.55], 0.15, FOAMS[log % 6] as string);
  }
  for (const side of [-0.62, 0.62]) {
    const rope = (up: number, thick: number, colour: string) =>
      pipe(
        brush,
        'cloth',
        bridge
          .filter((_, index) => index % pick(detail, 6, 12, 24) === 0)
          .map(([x, y, z]): Point => [x, y + up, z + side]),
        thick,
        colour,
      );
    rope(1.0, 0.045, RED);
    rope(0.5, 0.03, CREAM);
    rope(-0.17, 0.05, RED);
    for (const tie of upTo(pick(detail, 11, 6, 0))) {
      const [x, y, z] = bridge[Math.round(((tie + 0.5) / 11) * (bridge.length - 1))] as Point;
      brush.rod('cloth', [x, y - 0.17, z + side], [x, y + 1.0, z + side], 0.022, CREAM);
    }
  }
  brush.can(
    'gloss',
    [2.4, 0.11, -4.7],
    [1.5, 1.5, 0.04],
    '#5fb8e0',
    undefined,
    pick(detail, 30, 18, 8),
  );
  for (const [x, , z] of circle(pick(detail, 12, 12, 6), 1.55)) {
    cushion(brush, [2.4 + x, 0.2, -4.7 + z], [0.62, 0.34, 0.5], '#b7bcc4', [
      0,
      Math.atan2(x, z),
      0,
    ]);
  }

  // The slide home is a long pink tongue, out of the mouth of a barn cat.
  const way = stretch([6.4, LOFT, -3.9], [6.4, 0.35, 3]);
  chute(brush, way, (metres) => (Math.floor(metres / 0.7) % 2 ? '#f58aa0' : PINK), {
    rim: '#e8647a',
    under: '#d9536c',
    wide: 0.58,
    wall: 0.4,
    each: 0.16,
  });
  for (const [z, y] of [
    [-2.3, 1.75],
    [-0.4, 1.05],
    [1.2, 0.45],
  ] as const) {
    cushion(brush, [6.4, y / 2, z], [0.95, y, 0.6], GREEN);
  }
  cushion(brush, [6.4, 0.16, 3.5], [1.6, 0.24, 0.9], SKY);
  const cat = brush.fresh();
  for (const side of [-1, 1]) {
    cushion(cat, [side * 0.95, 1.0, 0], [0.42, 2.3, 0.5], '#f0963c');
    cat.cone('gloss', [side * 0.72, 2.95, 0], [0.34, 0.75], '#f0963c', [0, 0, side * -0.2]);
    cat.cone('gloss', [side * 0.71, 2.9, 0.1], [0.2, 0.5], PINK, [0, 0, side * -0.2]);
    cat.ball('gloss', [side * 0.42, 2.3, 0.3], [0.17, 0.22, 0.1], '#ffffff');
    cat.ball('gloss', [side * 0.4, 2.29, 0.38], [0.05, 0.16, 0.05], '#2c5a34');
    for (const hair of [-1, 0, 1])
      cat.rod(
        'cloth',
        [side * 0.35, 1.96, 0.3],
        [side * 1.25, 1.96 + hair * 0.17, 0.42],
        0.018,
        '#ffffff',
      );
  }
  cushion(cat, [0, 2.3, 0], [2.2, 0.95, 0.55], '#f0963c');
  cat.ball('gloss', [0, 2.02, 0.32], [0.13, 0.09, 0.09], '#e8647a');
  for (const stripe of [-0.28, 0, 0.28])
    cat.box('gloss', [stripe, 2.68, 0.2], [0.1, 0.26, 0.2], '#c96a22');
  brush.put(cat, [6.4, LOFT - 0.15, -3.75]);

  cow(brush);
  pig(brush, [3.3, 0.08, -1.4], -0.5, 0.95);
  pig(brush, [4.75, 0.08, 0.3], -1.1, 0.55);
  sheep(brush, [-3.9, 0.08, 1.9], 0.7, 0.85);
  sheep(brush, [4.1, 0.08, 2.4], -0.4, 0.75);
  sheep(brush, [-1.2, 0.08, 3.0], -0.5, 0.65);

  // Loose foam blocks to build with.
  for (const [x, y, z, size, turn] of [
    [2.2, 0.36, 3.0, 0.55, 0.3],
    [2.7, 0.33, 3.4, 0.48, 0.9],
    [2.4, 0.85, 3.15, 0.42, 0.6],
    [-2.6, 0.34, 3.2, 0.5, 0.2],
    [-3.0, 0.31, 2.6, 0.44, 1.1],
    [1.7, 0.32, -2.9, 0.46, 0.5],
    [0.9, 0.36, -3.1, 0.55, 1.2],
  ] as const) {
    cushion(
      brush,
      [x, y, z],
      [size, size, size],
      FOAMS[Math.round(size * 100 + x * 3 + 20) % 6] as string,
      [0, turn, 0],
    );
  }
  // The foot of the turning ducks.
  brush.can(
    'gloss',
    [0.2, 0.17, 0.6],
    [1.95, 2.0, 0.16],
    CREAM,
    undefined,
    pick(detail, 40, 22, 10),
  );

  nameBoard(brush, [0, 6.5, 3.95], 'SOFT PLAY BARN', 0.6, {
    board: RED,
    letters: '#fff6de',
    edge: HAY,
  });
  for (const x of [-3, 3]) brush.rod('metal', [x, 6.75, 3.88], [x, 7.35, 3.8], 0.05, '#5a636c');
  for (const x of [-7.1, 7.1]) lantern(brush.part, [x, 4.3, 3.95], 0.5, detail);
  const lamps = ['#ffe6a0', '#ffb08a', '#b8f0a8'];
  lampString(brush, [-7.5, 5.0, 3.75], [-5.3, 7.3, 3.75], lamps, 0.4);
  lampString(brush, [7.5, 5.0, 3.75], [5.3, 7.3, 3.75], lamps, 0.4);
  lampString(brush, [-7.5, 5.0, 3.75], [-7.5, 5.0, -1.9], lamps, 0.5);
  lampString(brush, [7.5, 5.0, 3.75], [7.5, 5.0, -1.9], lamps, 0.5);
  lampString(brush, [-7.5, 5.0, -1.9], [7.5, 5.0, -1.9], lamps, 0.5);

  for (const [x, z, size, flower] of [
    [-7.9, 6.6, 0.5, RED],
    [-1.6, 6.7, 0.45, HAY],
    [0.4, 6.8, 0.5, RED],
    [2.5, 6.7, 0.42, HAY],
    [7.8, 6.6, 0.5, RED],
    [8.3, 1.2, 0.36, HAY],
    [-8.3, 1.4, 0.36, HAY],
    [0, -6.85, 0.4, HAY],
  ] as const) {
    shrub(brush, [x, 0, z], size, flower);
  }
  return brush.part;
}

/** A stuffed hen on a rope, whose top is fixed to the beam above. */
function hen(detail: Detail, colour: string): Part {
  const whole = new Brush(detail);
  const brush = whole.fresh();
  // The part begins at the beam, so that it swings from there.
  brush.rod('cloth', [0, 2.05, 0], [0, -1.6, 0], 0.035, '#d8bd8a');
  brush.form(
    'cloth',
    blend(
      0.1,
      egg([0, -2.05, 0], [0.42, 0.42, 0.55]),
      ball([0, -1.6, 0.36], 0.25),
      limb([0, -1.95, -0.4], [0, -1.55, -0.72], 0.2, 0.07),
    ),
    [-0.55, -2.55, -0.9],
    [0.55, -1.25, 0.7],
    0.1,
    colour,
  );
  brush.cone('gloss', [0, -1.62, 0.68], [0.08, 0.2], '#f2b23a', [HALF, 0, 0]);
  for (const comb of upTo(3))
    brush.ball('gloss', [0, -1.33 - Math.abs(comb - 1) * 0.04, 0.24 + comb * 0.11], 0.075, RED);
  for (const side of [-1, 1]) {
    brush.bead('gloss', [side * 0.17, -1.52, 0.52], 0.045, '#1d2230');
    brush.ball('cloth', [side * 0.4, -2.0, -0.05], [0.09, 0.24, 0.34], '#ffffff');
    brush.twig(
      'gloss',
      [
        [side * 0.14, -2.42, 0.05],
        [side * 0.15, -2.72, 0.05],
        [side * 0.15, -2.74, 0.2],
      ],
      0.03,
      '#f2b23a',
    );
  }
  return whole.put(brush, [0, -2.05, 0]).part;
}

function ducks(detail: Detail): Part {
  const brush = new Brush(detail);
  brush.can('gloss', [0, 0.04, 0], [1.85, 1.85, 0.08], SKY, undefined, pick(detail, 40, 22, 10));
  brush.turned(
    'gloss',
    [0, 0.05, 0],
    [
      [0.5, 0],
      [0.34, 0.3],
      [0.22, 1.0],
      [0.34, 1.5],
      [0, 1.6],
    ],
    (_x, y) => (Math.floor(y / 0.28) % 2 ? RED : CREAM),
  );
  brush.cut(
    'gloss',
    curved(
      [
        [0, 0.1],
        [0.3, 0.42],
        [0.62, 0.2],
        [0, -0.55],
        [-0.62, 0.2],
        [-0.3, 0.42],
      ],
      3,
    ),
    0.14,
    [0, 2.1, -0.07],
    RED,
  );
  for (const [index, [x, , z]] of circle(6, 1.3).entries()) {
    const own = brush.fresh();
    own.form(
      'gloss',
      blend(
        0.1,
        egg([0, 0.3, 0], [0.3, 0.27, 0.42]),
        ball([0, 0.72, 0.24], 0.23),
        limb([0, 0.4, -0.3], [0, 0.55, -0.55], 0.13, 0.04),
      ),
      [-0.4, 0, -0.7],
      [0.4, 1.0, 0.6],
      0.1,
      index % 2 ? HAY : '#ffffff',
    );
    own.ball('gloss', [0, 0.68, 0.49], [0.13, 0.05, 0.12], '#f08a2c');
    for (const side of [-1, 1]) own.bead('gloss', [side * 0.12, 0.79, 0.4], 0.04, '#1d2230');
    brush.put(own, [x, 0.08, z], (index / 6) * Math.PI * 2 + HALF);
  }
  return brush.part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    'cow-head': cowHead(detail),
    ducks: ducks(detail),
    hen: hen(detail, '#e8a05a'),
    'hen-two': hen(detail, '#fff6e6'),
    'hen-three': hen(detail, '#c96a4a'),
    vane: new Brush(detail).make((brush) => {
      brush.rod('metal', [0, -0.4, 0], [0, 0.7, 0], 0.035, '#5a636c');
      brush.rod('gold', [0, 0.3, -0.6], [0, 0.3, 0.6], 0.03, PAINT.gold);
      brush.cone('gold', [0, 0.3, 0.68], [0.11, 0.26], PAINT.gold, [HALF, 0, 0]);
      // A cockerel cut from a sheet of metal.
      brush.cut(
        'gold',
        curved(
          [
            [-0.5, 0.35],
            [-0.6, 0.85],
            [-0.3, 0.55],
            [0.05, 0.5],
            [0.22, 0.95],
            [0.42, 0.85],
            [0.34, 0.45],
            [0.1, 0.1],
            [-0.2, 0.08],
          ],
          3,
        ),
        0.05,
        [0.025, 0.55, 0],
        PAINT.gold,
        [0, -HALF, 0],
      );
    }),
  }),
  shading: 0.5,
} satisfies ModelSource;
