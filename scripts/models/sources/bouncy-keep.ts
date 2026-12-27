import { Brush, HALF, TAU, circle, upTo } from '../kit/brush.ts';
import type { Flat, Point } from '../kit/brush.ts';
import { nameBoard } from '../kit/dark.ts';
import { pick } from '../kit/part.ts';
import type { Detail, ModelSource, Part } from '../kit/part.ts';
import {
  chute,
  cushion,
  lampString,
  pennant,
  pipe,
  playground,
  roll,
  shrub,
  wayOf,
} from '../kit/play.ts';
import { ball, blend, egg, limb, mirrored } from '../kit/sculpt.ts';

const { ride, stretch } = wayOf('bouncy-keep');

const BLUE = '#3f7fd8';
const RED = '#e2453c';
const YELLOW = '#ffc933';
const LILAC = '#a57be0';
const FLOOR = 0.75;
const AREA = { west: -6.7, east: 3.9, north: -5.3, south: 3.7 };

/** A blown-up tower: fat rings one on top of another, with notches and a pointed hat. */
function tower(detail: Detail, high: number, wide: number, hat: string): Part {
  const brush = new Brush(detail);
  const rings = Math.round(high / pick(detail, 0.62, 0.62, 1.24));
  const each = high / rings;
  // One outline goes in and out for every ring, as air pushes the cloth out between its seams.
  const outline: Flat[] = [[0, 0]];
  const bends = pick(detail, 5, 3, 1);
  for (const ring of upTo(rings)) {
    for (const bend of upTo(bends + 1)) {
      const share = bend / bends;
      outline.push([wide * (0.9 + 0.13 * Math.sin(share * Math.PI)), (ring + share) * each]);
    }
  }
  outline.push([0, high]);
  brush.turned('gloss', [0, 0, 0], outline, (_x, y) => (Math.floor(y / each) % 2 ? YELLOW : BLUE));
  for (const [x, , z] of circle(pick(detail, 7, 7, 4), wide * 0.86)) {
    brush.ball('gloss', [x, high + 0.14, z], [0.27, 0.34, 0.27], RED);
  }
  brush.turned(
    'gloss',
    [0, high + 0.05, 0],
    [
      [wide * 0.62, 0],
      [wide * 0.72, 0.18],
      [wide * 0.6, 0.55],
      [wide * 0.36, 1.05],
      [wide * 0.12, 1.5],
      [0, 1.6],
    ],
    hat,
  );
  brush.ball('gloss', [0, high + 1.68, 0], 0.17, YELLOW);
  // A window that glows, on the side that faces out.
  for (const turn of [0, HALF, -HALF]) {
    const [x, z] = [Math.sin(turn) * wide, Math.cos(turn) * wide];
    brush.ball('gloss', [x, high * 0.62, z], [0.3, 0.42, 0.3], RED);
    brush.ball('bulb', [x * 1.12, high * 0.62, z * 1.12], [0.22, 0.33, 0.24], '#ffe6a0');
  }
  pennant(brush, [0, high + 1.75, 0], 0.85, hat === RED ? BLUE : RED, 0.4);
  return brush.part;
}

/** A wall of long blown-up tubes, one above another. */
function wall(brush: Brush, from: Flat, to: Flat, tubes: number, first: number): void {
  for (const tube of upTo(tubes)) {
    const y = FLOOR + 0.22 + tube * 0.56;
    roll(
      brush,
      [from[0], y, from[1]],
      [to[0], y, to[1]],
      0.34,
      [RED, YELLOW, BLUE][(tube + first) % 3] as string,
    );
  }
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const teeth = Math.round(long / 1.05);
  for (const tooth of upTo(teeth)) {
    const share = (tooth + 0.5) / teeth;
    const at: Point = [
      from[0] + (to[0] - from[0]) * share,
      FLOOR + 0.42 + tubes * 0.56,
      from[1] + (to[1] - from[1]) * share,
    ];
    cushion(brush, at, [0.6, 0.62, 0.6], tooth % 2 ? LILAC : YELLOW);
  }
}

function king(detail: Detail): Part {
  const brush = new Brush(detail);
  // Mostly his head and hands show over the wall.
  brush.form(
    'gloss',
    blend(
      0.12,
      egg([0, 0.55, 0], [0.92, 0.95, 0.82]),
      ball([0, 0.45, 0.85], 0.24),
      mirrored(ball([0.92, 0.5, 0], 0.22)),
    ),
    [-1.25, -0.5, -0.95],
    [1.25, 1.6, 1.2],
    0.11,
    (_x, _y, z) => (z > 0.92 ? '#f08a78' : '#f6cba6'),
  );
  // His robe goes down behind the wall.
  brush.ball('gloss', [0, -1.75, 0.1], [1.35, 1.5, 0.6], LILAC);
  brush.ball('gloss', [0, -0.55, 0.05], [1.15, 0.34, 0.62], '#fbf6ee');
  // A great beard and moustache of round puffs.
  for (const [x, y, z, size] of [
    [0, -0.22, 0.6, 0.46],
    [-0.45, -0.05, 0.55, 0.42],
    [0.45, -0.05, 0.55, 0.42],
    [-0.8, 0.22, 0.3, 0.36],
    [0.8, 0.22, 0.3, 0.36],
    [0, -0.55, 0.45, 0.36],
    [-0.3, 0.27, 0.86, 0.23],
    [0.3, 0.27, 0.86, 0.23],
    [-0.56, 0.31, 0.76, 0.16],
    [0.56, 0.31, 0.76, 0.16],
  ] as const) {
    brush.ball('gloss', [x, y, z], size, '#fbf6ee');
  }
  for (const side of [-1, 1]) {
    brush.ball('gloss', [side * 0.33, 0.8, 0.68], [0.17, 0.22, 0.12], '#ffffff');
    brush.ball('gloss', [side * 0.31, 0.79, 0.78], [0.08, 0.12, 0.05], '#1d2230');
    brush.ball('gloss', [side * 0.36, 1.12, 0.66], [0.22, 0.08, 0.1], '#fbf6ee', [
      0,
      0,
      side * -0.2,
    ]);
    cushion(brush, [side * 1.55, -0.32, 0.42], [0.62, 0.5, 0.5], '#f6cba6');
    cushion(brush, [side * 1.55, -0.66, 0.3], [0.72, 0.3, 0.6], LILAC);
  }
  brush.can('gloss', [0, 1.42, 0], [0.86, 0.8, 0.42], YELLOW);
  for (const [index, [x, , z]] of circle(8, 0.82).entries()) {
    brush.cone('gloss', [x, 1.85, z], [0.26, 0.56], YELLOW);
    brush.ball('gloss', [x * 1.02, 2.16, z * 1.02], 0.11, index % 2 ? RED : BLUE);
    brush.bead('glow', [x * 1.06, 1.42, z * 1.06], 0.1, index % 2 ? '#7ad0ff' : '#ff8a8a');
  }
  brush.dome('gloss', [0, 1.55, 0], [0.76, 0.5, 0.76], RED);
  return brush.part;
}

function duck(brush: Brush, at: Point, turn: number, size: number): void {
  const own = brush.fresh();
  own.form(
    'gloss',
    blend(
      0.1,
      egg([0, 0.22, 0], [0.32, 0.25, 0.42]),
      ball([0, 0.62, 0.22], 0.24),
      limb([0, 0.35, -0.35], [0, 0.48, -0.55], 0.14, 0.04),
    ),
    [-0.45, -0.05, -0.75],
    [0.45, 0.95, 0.6],
    0.09,
    YELLOW,
  );
  own.ball('gloss', [0, 0.58, 0.48], [0.13, 0.05, 0.13], '#f08a2c');
  for (const side of [-1, 1]) own.bead('gloss', [side * 0.13, 0.7, 0.39], 0.045, '#1d2230');
  brush.put(own, at, turn, size);
}

function base(detail: Detail): Part {
  const brush = new Brush(detail);
  playground(brush, ride, { paths: '#e8b25c' });
  const { west, east, north, south } = AREA;

  // A mattress of long tubes to bounce on.
  const tubes = pick(detail, 22, 14, 8);
  const across = (east - west) / tubes;
  brush.skin(
    'gloss',
    [tubes * 4, 3],
    (u, v) => {
      const x = west + (east - west) * u;
      const swell = Math.abs(Math.sin(((x - west) / across) * Math.PI));
      return [x, FLOOR - 0.13 + swell * 0.12, south + (north - south) * v];
    },
    (x) => (Math.floor((x - west - 0.001) / across) % 2 ? '#5fa0ee' : '#77b4f6'),
  );
  roll(brush, [west - 0.1, 0.32, south], [-3.75, 0.32, south], 0.33, RED);
  roll(brush, [-2.25, 0.32, south], [east, 0.32, south], 0.33, RED);
  roll(brush, [west, 0.32, north], [west, 0.32, south], 0.33, RED);
  roll(brush, [east, 0.32, north], [east, 0.32, south], 0.33, RED);
  roll(brush, [west, 0.32, north], [east, 0.32, north], 0.33, RED);

  wall(brush, [west + 0.9, north], [east - 1.6, north], 4, 0);
  wall(brush, [west, north + 1.4], [west, south - 0.9], 3, 1);
  wall(brush, [east, north + 3.3], [east, south - 0.7], 2, 2);
  wall(brush, [west + 0.9, south], [-4.15, south], 1, 0);
  wall(brush, [-1.85, south], [east - 0.8, south], 2, 0);

  // The way in: a soft ramp, and an arch to go under.
  brush.part.add('gloss', brush.wedge([1.45, FLOOR + 0.02, 1.5]), {
    at: [-3, 0, 4.35],
    colour: LILAC,
  });
  for (const side of [-1, 1]) {
    for (const puff of upTo(4)) {
      brush.ball(
        'gloss',
        [-3 + side * 1.0, 0.4 + puff * 0.6, south + 0.05],
        [0.3, 0.36, 0.3],
        puff % 2 ? BLUE : YELLOW,
      );
    }
  }
  for (const puff of upTo(8)) {
    const angle = (puff / 7) * Math.PI;
    brush.ball(
      'gloss',
      [-3 - Math.cos(angle) * 1.0, 2.72 + Math.sin(angle) * 0.72, south + 0.05],
      0.32,
      [RED, YELLOW, BLUE, LILAC][puff % 4] as string,
    );
  }

  // Things to bounce round: blown-up posts with faces.
  for (const [x, z, colour, high] of [
    [-1.3, -0.1, RED, 1.5],
    [2.7, -0.4, LILAC, 1.7],
    [-5.7, 1.5, '#4fb05a', 1.3],
    [0.6, 2.1, '#f08a34', 1.4],
  ] as const) {
    brush.can('gloss', [x, FLOOR + high / 2, z], [0.32, 0.36, high], colour);
    brush.dome('gloss', [x, FLOOR + high, z], 0.32, colour);
    for (const side of [-1, 1]) {
      brush.ball(
        'gloss',
        [x + side * 0.12, FLOOR + high * 0.92, z + 0.29],
        [0.08, 0.11, 0.05],
        '#ffffff',
      );
      brush.ball(
        'gloss',
        [x + side * 0.11, FLOOR + high * 0.91, z + 0.33],
        [0.04, 0.06, 0.03],
        '#1d2230',
      );
    }
    brush.twig(
      'gloss',
      [
        [x - 0.13, FLOOR + high * 0.72, z + 0.33],
        [x, FLOOR + high * 0.66, z + 0.36],
        [x + 0.13, FLOOR + high * 0.72, z + 0.33],
      ],
      0.022,
      '#1d2230',
    );
    brush.hoop('gloss', [x, FLOOR + 0.12, z], [0.38, 0.13], YELLOW, [HALF, 0, 0]);
  }

  // Squashy stairs up the right side, and the landing at the top.
  const flights = 8;
  for (const step of upTo(flights)) {
    const share = (step + 1) / flights;
    const y = FLOOR + 2.6 * share;
    const x = 2.6 + 3.4 * ((step + 0.5) / flights);
    cushion(
      brush,
      [x, y / 2, -3.7],
      [3.4 / flights + 0.03, y, 1.5],
      [YELLOW, BLUE][step % 2] as string,
    );
  }
  cushion(brush, [6.15, 1.67, -3.3], [1.55, 3.34, 2.3], RED);
  for (const z of [-4.62, -2.78]) {
    roll(brush, [2.7, 1.55, z], [5.3, 3.7, z], 0.24, LILAC);
    if (z < -3) roll(brush, [5.3, 3.7, z], [6.9, 3.7, z], 0.24, LILAC);
  }
  roll(brush, [6.95, 3.7, -4.6], [6.95, 3.7, -2.4], 0.24, LILAC);
  roll(brush, [6.95, 4.2, -4.6], [6.95, 4.2, -2.6], 0.22, YELLOW);
  roll(brush, [5.3, 4.2, -4.62], [6.9, 4.2, -4.62], 0.22, YELLOW);

  // The slide goes over a moat with ducks.
  const way = stretch([6, 3.35, -2.6], [6, 0.45, 4]);
  chute(brush, way, (metres) => (Math.floor(metres / 0.5) % 2 ? YELLOW : '#ffe07a'), {
    rim: RED,
    under: BLUE,
    wide: 0.58,
    wall: 0.4,
    each: 0.18,
  });
  for (const side of [-1, 1]) {
    // Fat tubes hold up the slide on each side.
    const line = way.filter((_, index) => index % 12 === 0);
    pipe(
      brush,
      'gloss',
      line.map(([x, y, z]): Point => [x + side * 0.52, Math.max(0.2, y - 0.3), z]),
      0.22,
      BLUE,
      pick(detail, 12, 7, 4),
    );
  }
  for (const [z, high] of [
    [-1.2, 1.9],
    [0.6, 1.0],
  ] as const) {
    cushion(brush, [6, high / 2, z], [0.9, high, 0.5], LILAC);
  }
  brush.box('gloss', [5.75, 0.05, 0.6], [2.9, 0.06, 4.9], '#4fb0d8');
  for (const [from, to] of [
    [
      [4.35, 0.12, -1.9],
      [4.35, 0.12, 3.1],
    ],
    [
      [7.15, 0.12, -1.9],
      [7.15, 0.12, 3.1],
    ],
    [
      [4.35, 0.12, 3.1],
      [7.15, 0.12, 3.1],
    ],
  ] as const) {
    roll(brush, from, to, 0.16, '#f2f6fa');
  }
  duck(brush, [4.85, 0.07, 1.9], 0.5, 0.75);
  duck(brush, [4.85, 0.07, -0.6], 2.6, 0.6);
  duck(brush, [6.95, 0.07, 1.4], -0.7, 0.55);
  cushion(brush, [6, 0.12, 4.35], [1.5, 0.24, 1.1], RED);

  // The fan that keeps it up, humming behind the back wall.
  brush.box('gloss', [-5.6, 0.45, -5.72], [0.8, 0.8, 0.35], '#f08a34');
  brush.hoop('metal', [-5.6, 0.45, -5.9], [0.27, 0.04], '#3c434c');
  nameBoard(brush, [0.32, 1.35, south + 0.42], 'BOUNCY KEEP', 0.4, {
    board: '#2a4f9a',
    letters: '#fff2c4',
    edge: YELLOW,
    pad: 0.2,
  });

  for (const [x, z, size] of [
    [-7.0, 5.4, 0.35],
    [2.6, 5.3, 0.4],
    [-0.4, 5.4, 0.35],
    [7.0, -5.4, 0.35],
  ] as const) {
    shrub(brush, [x, 0, z], size, RED);
  }
  lampString(brush, [-3, 3.5, south], [3.4, 3.4, 3.9], ['#ffe6a0', '#ff9a8a', '#9ad8ff'], 0.35);
  lampString(brush, [-3, 3.5, south], [-6.2, 3.4, 3.9], ['#ffe6a0', '#ff9a8a', '#9ad8ff'], 0.25);
  return brush.part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    tower: tower(detail, 4.6, 1.05, RED),
    'tower-front': tower(detail, 2.8, 0.82, LILAC),
    king: king(detail),
    ball: new Brush(detail).make((brush) => {
      brush.ball(
        'gloss',
        [0, 0, 0],
        0.5,
        (x, _y, z) => {
          const slice = Math.floor(((Math.atan2(x, z) + Math.PI) / TAU) * 6 - 1e-6);
          return [RED, '#ffffff', BLUE, '#ffffff', YELLOW, '#ffffff'][
            ((slice % 6) + 6) % 6
          ] as string;
        },
        [0.4, 0, 0.3],
      );
    }),
  }),
  shading: 0.45,
} satisfies ModelSource;
