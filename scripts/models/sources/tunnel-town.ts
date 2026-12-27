import { Brush, HALF, TAU, circle, curved, upTo } from '../kit/brush.ts';
import type { Point } from '../kit/brush.ts';
import { nameBoard } from '../kit/dark.ts';
import { PAINT } from '../kit/fairground.ts';
import { pick } from '../kit/part.ts';
import type { Detail, ModelSource, Part } from '../kit/part.ts';
import {
  lampString,
  netFence,
  pipe,
  playground,
  shrub,
  stepsAlong,
  tunnel,
  wayOf,
} from '../kit/play.ts';
import { cosyWindow, house, streetLamp } from '../kit/toytown.ts';

const { ride, stretch } = wayOf('tunnel-town');

const RAINBOW = ['#e2453c', '#f08a34', '#f6c933', '#5fb85a', '#3f9fd8', '#8a62c8'] as const;
const CREAM = '#fff4dc';
const TOWER = '#5a8fc8';
const TOP = 7;

/** An open clock tower with stairs that wind up inside it. */
function clockTower(brush: Brush): void {
  const { detail } = brush;
  const way = stretch([0, 0.4, -1.35], [0, TOP, -1.36]);
  const treads = pick(detail, 34, 34, 17);
  for (const [index, { at }] of stepsAlong(way, treads).entries()) {
    const angle = Math.atan2(at[0], at[2]);
    if (index === treads) continue;
    brush.box(
      'gloss',
      [Math.sin(angle) * 1.22, at[1] - 0.02, Math.cos(angle) * 1.22],
      [0.56, 0.1, 1.5],
      RAINBOW[index % 6] as string,
      [0, angle, 0],
      0,
      0.03,
    );
  }
  brush.can('gloss', [0, 4.3, 0], [0.42, 0.42, 8.6], CREAM, undefined, pick(detail, 20, 12, 6));
  const hand = way.filter((_, index) => index % pick(detail, 6, 12, 24) === 0);
  for (const [up, thick] of [
    [1.0, 0.05],
    [0.5, 0.03],
  ] as const) {
    if (detail === 2 && up < 1) continue;
    pipe(
      brush,
      'gloss',
      hand.map(([x, y, z]): Point => [x * 1.44, y + up, z * 1.44]),
      thick,
      PAINT.yellow,
    );
  }
  // Eight posts, with arches between them, and a ring at each floor.
  for (const [index, [x, , z]] of circle(8, 2.15, 0, Math.PI / 8).entries()) {
    brush.can('gloss', [x, 4.45, z], [0.13, 0.15, 8.9], TOWER, undefined, pick(detail, 10, 7, 4));
    brush.ball('gloss', [x, 0.2, z], 0.24, CREAM);
    if (detail === 2) continue;
    const next = circle(8, 2.15, 0, Math.PI / 8)[(index + 1) % 8] as Point;
    for (const level of [2.9, 5.7, 8.5]) {
      brush.hose(
        'gloss',
        [
          [x, level, z],
          [(x + next[0]) / 2, level + 0.42, (z + next[2]) / 2],
          [next[0], level, next[2]],
        ],
        0.055,
        CREAM,
      );
    }
    // Cross ropes keep people in, except where the ways in and out are.
    const middle = Math.atan2(x + next[0], z + next[2]);
    const isBack = Math.abs(Math.abs(middle) - Math.PI) < 0.3;
    for (const y of [0.3, 1.9, 3.5, 5.1]) {
      if (isBack && y < 1) continue;
      netFence(
        brush,
        [x, y, z],
        [next[0], y, next[2]],
        index % 2 ? '#e2453c' : '#f6c933',
        CREAM,
        0.95,
      );
    }
  }
  for (const y of [2.9, 5.7, 8.5]) {
    brush.hoop('gloss', [0, y, 0], [2.15, 0.1], PAINT.yellow, [HALF, 0, 0]);
  }
  // The deck at the top, from the last step to the slide.
  brush.box('wood', [0, TOP - 0.06, -1.75], [1.7, 0.12, 1.3], '#c99a5c');
  netFence(brush, [-0.85, TOP, -1.2], [-0.85, TOP, -2.35], '#e2453c', CREAM);
  netFence(brush, [0.85, TOP, -1.2], [0.85, TOP, -2.35], '#e2453c', CREAM);
  for (const x of [-0.75, 0.75])
    brush.rod('gloss', [x, 5.7, -2.0], [x, TOP - 0.1, -2.3], 0.07, TOWER);

  // The clock room.
  brush.box('gloss', [0, 9.95, 0], [3.5, 2.1, 3.5], '#f7dfa4', undefined, 0, 0.12);
  brush.box('gloss', [0, 8.95, 0], [3.9, 0.24, 3.9], TOWER, undefined, 0, 0.08);
  brush.box('gloss', [0, 11.0, 0], [3.9, 0.24, 3.9], TOWER, undefined, 0, 0.08);
  for (const [x, , z] of circle(4, 2.47, 0, Math.PI / 4)) {
    brush.can('gloss', [x, 9.95, z], [0.16, 0.16, 2.0], '#e2453c');
    brush.ball('gold', [x, 11.35, z], 0.2, PAINT.gold);
  }
  for (const turn of [0, HALF, Math.PI, -HALF]) {
    const face = brush.fresh();
    face.can(
      'gold',
      [0, 0, 0],
      [0.95, 0.95, 0.12],
      PAINT.gold,
      [HALF, 0, 0],
      pick(detail, 32, 18, 10),
    );
    face.can(
      'bulb',
      [0, 0, 0.035],
      [0.83, 0.83, 0.1],
      '#fff3cf',
      [HALF, 0, 0],
      pick(detail, 32, 18, 10),
    );
    for (const hour of upTo(pick(detail, 12, 12, 0))) {
      const angle = (hour / 12) * TAU;
      face.box(
        'gloss',
        [Math.sin(angle) * 0.69, Math.cos(angle) * 0.69, 0.095],
        [hour % 3 ? 0.045 : 0.08, hour % 3 ? 0.13 : 0.19, 0.03],
        '#3a4a68',
        [0, 0, -angle],
      );
    }
    // The clock at the front has hands that go round. The rest have painted ones.
    if (turn !== 0) {
      face.box('gloss', [0.0, 0.24, 0.11], [0.06, 0.52, 0.03], '#3a4a68');
      face.box('gloss', [0.17, -0.09, 0.11], [0.07, 0.4, 0.03], '#3a4a68', [0, 0, -2.05]);
    }
    brush.put(face, [Math.sin(turn) * 1.76, 9.95, Math.cos(turn) * 1.76], turn);
  }
  // A pointed roof that swoops out at the bottom, with a door for the cuckoo.
  brush.turned(
    'gloss',
    [0, 11.1, 0],
    [
      [2.55, 0],
      [2.0, 0.22],
      [1.45, 0.75],
      [0.95, 1.5],
      [0.42, 2.45],
      [0, 3.0],
    ],
    (_x, y) => (Math.floor(y / 0.32) % 2 ? '#e2453c' : '#d1382f'),
  );
  brush.ball('gold', [0, 14.1, 0], 0.2, PAINT.gold);
  brush.box('gloss', [0, 11.45, 1.35], [0.95, 0.95, 0.75], CREAM, undefined, 0, 0.04);
  brush.box('gloss', [0, 11.42, 1.73], [0.56, 0.6, 0.03], '#3a2c28');
  for (const side of [-1, 1]) {
    brush.box('gloss', [side * 0.29, 12.02, 1.4], [0.85, 0.09, 0.95], TOWER, [0, 0, side * -0.75]);
    brush.box('gloss', [side * 0.44, 11.42, 1.86], [0.04, 0.6, 0.28], '#e2453c', [
      0,
      side * 0.5,
      0,
    ]);
  }
}

function mill(brush: Brush, [x, , z]: Point): void {
  brush.turned(
    'matte',
    [x, 0, z],
    [
      [1.25, 0],
      [1.2, 0.1],
      [0.95, 2.6],
      [0.82, 4.6],
    ],
    CREAM,
  );
  brush.hoop('gloss', [x, 2.6, z], [0.98, 0.07], '#e2453c', [HALF, 0, 0]);
  brush.turned(
    'gloss',
    [x, 4.6, z],
    [
      [1.0, 0],
      [0.98, 0.35],
      [0.7, 0.85],
      [0, 1.15],
    ],
    '#e2453c',
  );
  for (const [y, turn] of [
    [1.3, 0.62],
    [3.4, 0.62],
    [2.1, -0.6],
    [2.1, 1.9],
  ] as const) {
    const out = 1.18 - y * 0.085;
    cosyWindow(
      brush,
      [x + Math.sin(turn) * out, y, z + Math.cos(turn) * out],
      turn,
      [0.42, 0.55],
      '#3f7fb8',
      y > 2 ? undefined : '#ff8ab0',
    );
  }
  brush.rod('wood', [x, 5.2, z], [x + 0.62, 5.2, z + 0.89], 0.12, '#8a5c34');
}

function base(detail: Detail): Part {
  const brush = new Brush(detail);
  const { part } = brush;
  playground(brush, ride, { paths: '#d8a878' });

  // Cobbled streets between the houses.
  for (const [x, z, w, d] of [
    [0.9, 6.9, 12, 1.5],
    [1.2, 3.8, 1.6, 5],
    [1.9, 0.9, 4.2, 1.4],
  ] as const) {
    part.box('matte', [w, 0.06, d], { at: [x, 0.035 + w * 0.0006, z], colour: '#cdbb9d' }, 0.8);
  }
  for (const stone of upTo(pick(detail, 90, 40, 0))) {
    const share = (stone * 0.618) % 1;
    const inCross = stone % 3 === 0;
    const [x, z] = inCross
      ? [0.6 + ((stone * 0.37) % 1) * 1.2, 1.6 + share * 4.4]
      : [-4.9 + share * 11.6, 6.35 + ((stone * 0.755) % 1) * 1.1];
    brush.part.add('matte', brush.gemCan(0.14, 0.15, 0.04, 6), {
      at: [x, 0.075, z],
      turn: [0, stone, 0],
      colour: ['#b9a68a', '#dccdb2', '#c4a98c'][stone % 3] as string,
    });
  }

  // The low tunnel goes in at the front, through three houses, to the foot of the tower.
  const low = stretch([-5.25, 0.32, 5.25], [-0.35, 0.4, -1.95]);
  tunnel(brush, low, 1.12, RAINBOW, { rise: 1.0 });
  for (const share of [0.16, 0.38, 0.6, 0.84]) {
    const [x, y, z] = low[Math.round(share * (low.length - 1))] as Point;
    brush.can('matte', [x, (y - 0.1) / 2, z], [0.8, 0.95, y - 0.05], '#bdb7ad');
  }
  brush.part.add('gloss', brush.wedge([1.7, 0.36, 1.6]), {
    at: [-4.95, 0.0, 5.95],
    turn: [0, 0.5, 0],
    colour: '#5fb85a',
  });

  const along = (share: number): { at: Point; turn: number } => {
    const index = Math.round(share * (low.length - 1));
    const [a, b] = [
      low[Math.max(0, index - 6)] as Point,
      low[Math.min(low.length - 1, index + 6)] as Point,
    ];
    const [x, , z] = low[index] as Point;
    return { at: [x, 0, z], turn: Math.atan2(a[0] - b[0], a[2] - b[2]) };
  };
  const hole = [1.2, 1.38] as const;
  const [post, bakery, school] = [along(0.26), along(0.5), along(0.77)];
  house(brush, post.at, post.turn, {
    size: [3.0, 1.9, 2.75],
    walls: '#f6c3a4',
    roof: '#c9483c',
    trim: CREAM,
    hole,
  });
  house(brush, bakery.at, bakery.turn, {
    size: [3.0, 1.7, 2.85],
    walls: '#bfe0c4',
    roof: '#4f8fc0',
    trim: CREAM,
    hole,
  });
  house(brush, school.at, school.turn, {
    size: [3.1, 1.7, 2.9],
    walls: '#f7e08e',
    roof: '#7a5cb8',
    trim: CREAM,
    hole,
    chimney: false,
  });
  mill(brush, [-7.6, 0, -7.4]);
  // Windows on the sides that face the town.
  for (const [each, flowers] of [
    [post, '#ff6a5a'],
    [bakery, '#ffd84a'],
    [school, '#ff8ac0'],
  ] as const) {
    for (const side of [-1, 1]) {
      const yaw = each.turn + side * HALF;
      const out = 1.55;
      const at: Point = [each.at[0] + Math.sin(yaw) * out, 1.55, each.at[2] + Math.cos(yaw) * out];
      cosyWindow(brush, at, yaw, [0.62, 0.72], CREAM, flowers);
    }
  }

  clockTower(brush);

  // The way home winds down over the roofs.
  const down = stretch([0, 6.95, -2.2], [6.6, 0.65, 6.45]);
  tunnel(brush, down, 0.82, RAINBOW, { rise: 0.62, every: 1.1, solid: 0.44 });
  const steps = stepsAlong(down, 100);
  for (const index of [17, 32, 45, 58, 70, 82, 93]) {
    const { at, right } = steps[index] as (typeof steps)[number];
    const y = at[1] - 0.2;
    for (const side of [-1, 1]) {
      const foot: Point = [at[0] + right[0] * side * 0.95, 0, at[2] + right[2] * side * 0.95];
      brush.rod(
        'gloss',
        foot,
        [at[0] + right[0] * side * 0.62, y + 0.1, at[2] + right[2] * side * 0.62],
        0.08,
        TOWER,
      );
      brush.can('metal', [foot[0], 0.07, foot[2]], [0.13, 0.17, 0.14], '#8d949c');
    }
    if (y > 1.4)
      brush.rod(
        'gloss',
        [at[0] - right[0] * 0.75, y * 0.55, at[2] - right[2] * 0.75],
        [at[0] + right[0] * 0.75, y * 0.55, at[2] + right[2] * 0.75],
        0.05,
        CREAM,
      );
  }
  brush.part.add('gloss', brush.wedge([1.5, 0.3, 1.0]), {
    at: [7.35, 0, 7.45],
    turn: [0, 0.25, 0],
    colour: '#5fb85a',
  });

  // Cottages stand where the slide goes round them.
  house(brush, [4.5, 0, -2.9], 0.35, {
    size: [2.4, 2.4, 1.9],
    walls: '#f4a8b4',
    roof: '#4a9a72',
    trim: CREAM,
    door: '#3f7fb8',
    rise: 1.05,
  });
  house(brush, [7.0, 0, 2.7], -0.5, {
    size: [1.9, 1.9, 1.6],
    walls: '#a9d6ec',
    roof: '#e08a34',
    trim: CREAM,
    door: '#c9483c',
    rise: 0.95,
  });
  house(brush, [-2.7, 0, 3.1], 0.3, {
    size: [2.2, 2.0, 1.75],
    walls: '#f6d8f0',
    roof: '#d8574a',
    trim: CREAM,
    door: '#4a9a72',
    rise: 1.0,
  });
  house(brush, [0.9, 0, -7.4], 0.1, {
    size: [2.4, 1.8, 1.7],
    walls: '#cfe3a4',
    roof: '#4f78b8',
    trim: CREAM,
    door: '#e08a34',
    rise: 1.05,
  });

  // A fountain in the square, and lamps along the street.
  const square: Point = [1.2, 0, 4.4];
  brush.can(
    'matte',
    [square[0], 0.16, square[2]],
    [0.78, 0.85, 0.32],
    '#c9c3b8',
    undefined,
    pick(detail, 20, 12, 7),
  );
  brush.can(
    'gloss',
    [square[0], 0.33, square[2]],
    [0.66, 0.66, 0.02],
    '#6fc4e4',
    undefined,
    pick(detail, 20, 12, 7),
  );
  brush.turned(
    'matte',
    [square[0], 0.3, square[2]],
    [
      [0.16, 0],
      [0.09, 0.4],
      [0.36, 0.56],
      [0.38, 0.62],
      [0, 0.6],
    ],
    '#dcd6ca',
  );
  for (const [x, , z] of circle(pick(detail, 7, 5, 0), 0.3)) {
    brush.twig(
      'glow',
      [
        [square[0], 1.0, square[2]],
        [square[0] + x * 0.8, 1.3, square[2] + z * 0.8],
        [square[0] + x * 1.6, 0.4, square[2] + z * 1.6],
      ],
      0.025,
      '#c8ecfa',
    );
  }
  for (const [x, z] of [
    [-3.3, 7.5],
    [0.1, 5.9],
    [2.5, 5.9],
    [5.4, 7.6],
    [2.9, 0.0],
    [-3.4, 0.6],
  ] as const) {
    streetLamp(brush, [x, 0, z], 2.1, '#3a4a68');
  }

  for (const x of [-1.75, 4.15]) {
    brush.rod('gloss', [x, 0, 8.3], [x, 3.3, 8.3], 0.13, '#e2453c');
    brush.ball('gold', [x, 3.42, 8.3], 0.19, PAINT.gold);
  }
  nameBoard(brush, [1.2, 2.75, 8.35], 'TUNNEL TOWN', 0.55, {
    board: '#3f7fb8',
    letters: '#fff4dc',
    edge: PAINT.yellow,
    pad: 0.32,
  });
  const lamps = ['#ffe6a0', '#ff9a8a', '#9ad8ff', '#b8f0a8'];
  lampString(brush, [-1.75, 3.35, 8.3], [-1.5, 8.6, 1.55], lamps, 1.0);
  lampString(brush, [4.15, 3.35, 8.3], [1.5, 8.6, 1.55], lamps, 1.0);
  lampString(brush, [-1.95, 8.6, -0.8], [-6.0, 4.7, -2.6], lamps, 0.7);

  // Gardens and round green trees, like the ones in a toy box.
  for (const [x, z, high] of [
    [-3.6, -1.6, 2.1],
    [-8.1, 1.7, 2.5],
    [-8.1, 5.6, 2.0],
    [8.2, -7.6, 2.8],
    [3.3, -8.0, 2.4],
    [-3.6, -8.0, 2.2],
    [8.1, 5.0, 1.7],
    [2.6, -4.6, 1.6],
  ] as const) {
    brush.can('wood', [x, high * 0.25, z], [0.11, 0.14, high * 0.5], '#8a5c34');
    for (const [dx, up, dz, wide, tall] of [
      [0, 0.7, 0, 0.26, 0.36],
      [0.1, 0.84, 0.12, 0.17, 0.17],
    ] as const) {
      brush.part.add('leaf', brush.gemBall(1, pick(detail, 14, 9, 5), pick(detail, 9, 6, 4)), {
        at: [x + dx, high * up, z + dz],
        size: [high * wide, high * tall, high * wide],
        colour: dx ? '#69b355' : '#4f9c48',
      });
    }
  }
  for (const [x, z, size, flower] of [
    [-6.8, 7.7, 0.45, '#ff6a5a'],
    [5.7, 8.3, 0.35, '#ffd84a'],
    [-1.0, 4.5, 0.35, '#ff8ac0'],
    [5.7, -1.3, 0.35, '#ffd84a'],
    [3.2, -1.6, 0.35, '#ff6a5a'],
    [-0.6, -8.2, 0.4, '#ff8ac0'],
    [8.2, 1.2, 0.4, '#ff6a5a'],
    [-8.2, -1.2, 0.4, '#ffd84a'],
  ] as const) {
    shrub(brush, [x, 0, z], size, flower);
  }
  return part;
}

/** A hot-air balloon with a bear in its basket. */
function balloon(detail: Detail): Part {
  const brush = new Brush(detail);
  brush.turned(
    'cloth',
    [0, 0, 0],
    curved(
      [
        [0.32, -0.9],
        [0.85, -0.1],
        [1.15, 0.75],
        [0.85, 1.55],
        [0, 1.9],
      ],
      4,
    )
      .getPoints(1)
      .map(({ x, y }) => [Math.max(0, x), y] as const),
    (x, _y, z) => RAINBOW[Math.floor(((Math.atan2(x, z) + Math.PI) / TAU) * 11.999) % 6] as string,
  );
  brush.box('wood', [0, -1.75, 0], [0.6, 0.45, 0.6], '#b98a50');
  brush.hoop('wood', [0, -1.52, 0], [0.36, 0.05], '#8a5c34', [HALF, 0, 0]);
  for (const x of [-0.27, 0.27])
    for (const z of [-0.27, 0.27]) brush.rod('cloth', [x, -1.55, z], [x, -0.85, z], 0.018, CREAM);
  brush.ball('cloth', [0, -1.38, 0], [0.2, 0.22, 0.18], '#a8703c');
  brush.ball('cloth', [0, -1.12, 0.02], 0.17, '#a8703c');
  for (const side of [-1, 1]) {
    brush.bead('cloth', [side * 0.13, -0.98, 0], 0.065, '#a8703c');
    brush.bead('gloss', [side * 0.06, -1.09, 0.17], 0.025, '#1d2230');
    brush.rod('cloth', [side * 0.17, -1.35, 0.05], [side * 0.36, -1.18, 0.2], 0.05, '#a8703c');
  }
  brush.ball('cloth', [0, -1.16, 0.17], [0.08, 0.06, 0.05], '#ecc894');
  return brush.part;
}

export default {
  build: (detail) => {
    const brush = new Brush(detail);
    const hand = (long: number, wide: number) =>
      brush.make((own) => {
        own.cut(
          'gloss',
          curved(
            [
              [-wide, -0.12],
              [-wide * 0.8, long * 0.6],
              [0, long],
              [wide * 0.8, long * 0.6],
              [wide, -0.12],
            ],
            2,
          ),
          0.05,
          [0, 0, 0],
          '#c9483c',
        );
      });
    return {
      static: base(detail),
      hands: brush.make((own) => {
        own.can('gold', [0, 0, 0.05], [0.09, 0.09, 0.16], PAINT.gold, [HALF, 0, 0]);
      }),
      minute: hand(0.7, 0.05),
      hour: hand(0.46, 0.075),
      sails: brush.make((own) => {
        own.can('gold', [0, 0, 0.1], [0.14, 0.2, 0.3], PAINT.gold, [HALF, 0, 0]);
        for (const sail of upTo(4)) {
          const each = own.fresh();
          each.box('wood', [0, 0.95, 0], [0.08, 1.9, 0.07], '#8a5c34');
          each.box('cloth', [0.24, 1.12, 0.0], [0.42, 1.45, 0.03], sail % 2 ? CREAM : '#f6c933');
          for (const rung of upTo(pick(detail, 6, 4, 0)))
            each.box('wood', [0.24, 0.45 + rung * 0.27, 0.03], [0.46, 0.035, 0.035], '#8a5c34');
          own.part.join(each.part, { turn: [0, 0, (sail / 4) * TAU] });
        }
      }),
      balloon: balloon(detail),
      cuckoo: brush.make((own) => {
        own.box('wood', [0, 0.0, -0.4], [0.05, 0.05, 0.9], '#8a5c34');
        own.ball('gloss', [0, 0.14, 0], [0.13, 0.14, 0.2], '#4f9fd8');
        own.ball('gloss', [0, 0.3, 0.12], 0.115, '#4f9fd8');
        own.cone('gloss', [0, 0.29, 0.29], [0.04, 0.14], '#f6c933', [HALF, 0, 0]);
        for (const side of [-1, 1]) {
          own.bead('gloss', [side * 0.07, 0.33, 0.21], 0.025, '#1d2230');
          own.ball('gloss', [side * 0.13, 0.16, -0.03], [0.04, 0.09, 0.16], '#e2453c');
        }
      }),
    };
  },
  shading: 0.5,
} satisfies ModelSource;
