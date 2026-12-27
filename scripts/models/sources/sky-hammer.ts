import { CylinderGeometry, SphereGeometry } from 'three';
import { polygon } from '../kit/buildings.ts';
import { PAINT, bar, barrel, beam, flag, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import { character } from '../kit/figures.ts';
import { booth } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import {
  around,
  blob,
  bucket,
  cycle,
  drum,
  hoop,
  legs,
  lettering,
  painting,
  plaque,
  polar,
  spark,
  star,
  surroundings,
} from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import {
  bandedPost,
  frontDeck,
  halo,
  harness,
  legLights,
  lights,
  nameBoard,
  sagging,
} from '../kit/swings.ts';

/** These follow the Ride's definition. */
const AXLE = 12.8;
const ARM = 9.4;
const LEG = 3.2;
const FOOT = 5;
const TOP = 2.9;
const COLUMNS = [-1.02, -0.36, 0.36, 1.02] as const;
const PLACES = [-1.5, -0.5, 0.5, 1.5] as const;
/** The barrel of the mallet: its size, and how far its middle is below the seats. */
const [ROUND, DROP, HALF] = [1.42, 0.3, 2.92];

const FAIR = {
  red: '#cf2f2a',
  deep: '#8f1d1f',
  cream: '#fbeecb',
  gold: '#e8b03a',
  yellow: '#fbc531',
  blue: '#2563a8',
  navy: '#1d2f5c',
  teal: '#2ba7a0',
  purple: '#6b3fa0',
  wood: '#b67a42',
  dark: '#6b4224',
} as const;

/** The mallet that people sit in. It is open along the top. */
function mallet(detail: Detail): Part {
  const part = new Part();
  const rim = Math.PI / 2 + 0.42;
  const place = (x: number, angle: number, out: number): Point => [
    x,
    -DROP - Math.cos(angle) * (ROUND + out),
    Math.sin(angle) * (ROUND + out),
  ];
  const staves = pick(detail, 22, 22, 11);
  const inside = 2.28;
  // Wooden staves, like a barrel's.
  for (let stave = 0; stave < staves; stave++) {
    const [from, to] = [stave / staves, (stave + 1) / staves].map(
      (share) => (share * 2 - 1) * rim,
    ) as [number, number];
    part.add(
      'wood',
      sheet(pick(detail, 6, 3, 1), pick(detail, 2, 1, 1), (u, v) =>
        place(
          (u - 0.5) * 2 * inside,
          from + (to - from) * v,
          detail < 2 ? 0.012 * Math.sin(v * Math.PI) : 0,
        ),
      ),
      { colour: stave % 2 ? FAIR.wood : '#c68a50', vary: 0.06 },
    );
  }
  part.add(
    'gloss',
    sheet(
      2,
      pick(detail, 26, 14, 8),
      (u, v) => place((u - 0.5) * 2 * inside, (v * 2 - 1) * rim, -0.07),
      true,
    ),
    { colour: FAIR.deep },
  );
  for (const side of [-1, 1]) {
    const [, y, z] = place(0, side * rim, -0.035);
    part.add('gold', rounded([inside * 2, 0.1, 0.16], 0.04, detail), {
      at: [0, y, z],
      colour: FAIR.gold,
    });
    if (detail < 2)
      lights(
        part,
        [-inside, y + 0.05, z + side * 0.07],
        [inside, y + 0.05, z + side * 0.07],
        18,
        0.045,
        detail,
      );
  }
  // Two solid ends, bound in gold, with a face that has struck many a bell.
  const sides = pick(detail, 44, 22, 12);
  for (const end of [-1, 1]) {
    const head = new Part();
    head.add(
      'gloss',
      lathe(
        [
          [0, inside - 0.02],
          [ROUND * 0.98, inside - 0.02],
          [ROUND + 0.05, inside + 0.06],
          [ROUND + 0.05, HALF - 0.16],
          [ROUND - 0.12, HALF],
          [0, HALF],
        ],
        sides,
      ),
      { colour: FAIR.red },
    );
    for (const at of [inside + 0.1, HALF - 0.2])
      head.add('gold', new CylinderGeometry(ROUND + 0.09, ROUND + 0.09, 0.1, sides), {
        at: [0, at, 0],
        colour: FAIR.gold,
      });
    if (detail < 2) {
      halo(head, ROUND + 0.07, (inside + HALF) / 2 - 0.05, 26, 0.055, detail);
      for (const [radius, colour, lift] of [
        [1.12, FAIR.cream, 0.006],
        [0.94, FAIR.red, 0.014],
      ] as const)
        head.add('gloss', new CylinderGeometry(radius, radius, 0.02, sides), {
          at: [0, HALF + lift, 0],
          colour,
        });
    }
    head.add('gold', plaque(star(5, 0.78, 0.34), 0.08, detail), {
      at: [0, HALF + 0.05, 0],
      turn: [-Math.PI / 2, 0, end > 0 ? Math.PI / 2 : -Math.PI / 2],
      colour: FAIR.gold,
    });
    part.join(head, { at: [0, -DROP, 0], turn: [0, 0, (-end * Math.PI) / 2] });
  }

  // A floor, and sixteen seats that all look along +X.
  part.box('wood', [inside * 2, 0.07, 2.5], { at: [0, -0.52, 0], colour: FAIR.dark });
  for (const [row, x] of PLACES.entries())
    for (const [column, z] of COLUMNS.entries()) {
      const seat = new Part();
      bucket(
        seat,
        {
          width: 0.58,
          colour: cycle([FAIR.blue, FAIR.teal], row + column),
          trim: FAIR.gold,
          back: 0.94,
        },
        detail === 0 ? 1 : 2,
      );
      seat.box('metal', [0.3, 0.42, 0.26], { at: [0, -0.28, 0.06], colour: PAINT.iron });
      harness(seat, FAIR.yellow, detail);
      part.join(seat, { at: [x, 0, z], turn: [0, -Math.PI / 2, 0] });
    }
  for (const side of [-1, 1]) {
    drum(part, 'gold', [0, 0, side * (ROUND + 0.05)], 0.5, 0.12, FAIR.gold, detail);
    drum(part, 'metal', [0, 0, side * (ROUND + 0.1)], 0.22, 0.3, PAINT.iron, detail);
  }
  return part;
}

/** The handle. It forks so that it can hold both sides of the mallet. */
function handle(detail: Detail): Part {
  const part = new Part();
  const fork = -ARM + 2.35;
  const sides = pick(detail, 20, 12, 6);
  // Red and cream stripes wind down it, as on a stick of rock.
  part.add(
    'gloss',
    painting(
      pick(detail, 32, 16, 8),
      pick(detail, 84, 36, 8),
      (u, v) => {
        const angle = u * Math.PI * 2;
        const thick = 0.27 + 0.07 * v;
        return [Math.sin(angle) * thick, 0.9 + (fork - 0.9) * v, Math.cos(angle) * thick];
      },
      (u, v) => ((((u * 2 + v * 6.5) % 1) + 1) % 1 < 0.5 ? FAIR.red : FAIR.cream),
      true,
    ),
    {},
  );
  for (const y of [0.92, -1.3, -3.1, -4.9, fork + 0.28])
    part.add('gold', new CylinderGeometry(0.4, 0.4, 0.16, sides), {
      at: [0, y, 0],
      colour: FAIR.gold,
    });
  part.add('gold', blob(detail), { at: [0, 1.12, 0], size: [0.34, 0.26, 0.34], colour: FAIR.gold });
  if (detail < 2) for (const y of [-1.3, -3.1, -4.9]) halo(part, 0.42, y, 10, 0.05, detail);
  const yoke: Point[] = [
    [0, -ARM - 0.05, -1.6],
    [0, -ARM + 1.35, -1.6],
    [0, -ARM + 2.0, -1.42],
    [0, fork, -0.85],
    [0, fork + 0.1, 0],
    [0, fork, 0.85],
    [0, -ARM + 2.0, 1.42],
    [0, -ARM + 1.35, 1.6],
    [0, -ARM - 0.05, 1.6],
  ];
  part.add('gloss', tube(yoke, 0.17, detail), { colour: FAIR.navy });
  for (const side of [-1, 1]) {
    drum(part, 'gloss', [0, -ARM, side * 1.62], 0.36, 0.2, FAIR.navy, detail);
    drum(part, 'gold', [0, -ARM, side * 1.7], 0.2, 0.1, FAIR.gold, detail);
    if (detail < 2)
      lights(part, [0, -ARM + 0.3, side * 1.77], [0, -ARM + 1.5, side * 1.77], 6, 0.05, detail);
  }
  drum(part, 'gloss', [0, 0, 0], 0.66, 1.1, FAIR.navy, detail);
  for (const side of [-1, 1]) {
    hoop(part, 'gold', [0, 0, side * 0.55], 0.66, 0.07, FAIR.gold, detail);
    drum(part, 'metal', [0, 0, side * 0.95], 0.3, 0.8, PAINT.steel, detail);
  }
  return part;
}

/** A golden bell on a small arch. The origin is the foot of the arch. */
function bell(part: Part, at: Point, detail: Detail): void {
  const one = new Part();
  one.add(
    'gloss',
    tube(
      [
        [-0.95, 0, 0],
        [-0.98, 0.9, 0],
        [-0.6, 1.62, 0],
        [0, 1.85, 0],
        [0.6, 1.62, 0],
        [0.98, 0.9, 0],
        [0.95, 0, 0],
      ],
      0.1,
      detail,
    ),
    { colour: FAIR.red },
  );
  one.add(
    'gold',
    lathe(
      [
        [0.02, 1.62],
        [0.2, 1.58],
        [0.34, 1.42],
        [0.4, 1.1],
        [0.48, 0.78],
        [0.7, 0.52],
        [0.72, 0.44],
        [0.6, 0.46],
        [0.02, 0.9],
      ].reverse() as [number, number][],
      pick(detail, 36, 18, 10),
    ),
    { colour: '#f7c24a' },
  );
  one.add('gold', blob(detail), { at: [0, 0.42, 0], size: 0.15, colour: FAIR.gold });
  bar(one, 'gold', [0, 0.45, 0], [0, 0.95, 0], 0.03, FAIR.gold, detail);
  if (detail < 2)
    around(9, (angle, index) => {
      if (index > 6) return;
      const turn = (index / 6 - 0.5) * 2.6;
      spark(
        one,
        [Math.sin(turn) * 1.05, 0.95 + Math.cos(turn) * 0.98, 0.08 + angle * 0],
        0.06,
        detail,
      );
    });
  part.join(one, { at });
}

/** The scale up the front of the frame, from a mouse at the bottom to the sky at the top. */
const MARKS = [
  ['MOUSE', FAIR.teal],
  ['CAT', '#4aa84e'],
  ['LION', FAIR.yellow],
  ['BEAR', '#ef8a2c'],
  ['GIANT', FAIR.red],
  ['SKY', FAIR.purple],
] as const;

function scale(part: Part, side: number, detail: Detail): void {
  const board = new Part();
  const [low, high] = [5.1, 11.7];
  const z = LEG + 0.52;
  const each = (high - low) / MARKS.length;
  board.add('gloss', rounded([1.56, high - low + 0.24, 0.12], 0.05, detail), {
    at: [0, (low + high) / 2, z - 0.05],
    colour: FAIR.navy,
  });
  for (const [index, [word, colour]] of MARKS.entries()) {
    const y = low + (index + 0.5) * each;
    board.add('gloss', rounded([1.36, each - 0.06, 0.1], 0.03, detail), { at: [0, y, z], colour });
    lettering(
      board,
      word,
      { at: [0, y, z + 0.07], height: 0.25, colour: FAIR.cream, material: 'gloss' },
      detail,
    );
    if (detail === 2) continue;
    for (const end of [-1, 1])
      for (let tick = 0; tick < 5; tick++)
        board.box('gloss', [tick === 2 ? 0.17 : 0.1, 0.03, 0.03], {
          at: [end * 0.57, y + (tick - 2) * 0.2, z + 0.055],
          colour: FAIR.cream,
        });
  }
  if (detail < 2)
    for (const end of [-1, 1])
      lights(
        board,
        [end * 0.75, low - 0.1, z + 0.03],
        [end * 0.75, high + 0.1, z + 0.03],
        28,
        0.06,
        detail,
      );
  for (const y of [low + 0.25, 8.6])
    beam(board, [0, y, LEG - 0.1], [0, y, z - 0.08], 0.16, FAIR.navy);
  part.join(board, { turn: [0, side > 0 ? 0 : Math.PI, 0] });
}

function frame(part: Part, detail: Detail): void {
  for (const side of [-1, 1]) {
    const top: Point = [0, AXLE, side * LEG];
    legs(
      part,
      { top, foot: [FOOT, 0.1, side * LEG], thick: 0.36, colour: FAIR.blue, tie: 0.41 },
      detail,
    );
    legLights(part, { top, foot: [FOOT, 1, side * LEG], out: 0.35, count: 27 }, detail);
    bar(part, 'gloss', [-1.7, 8.6, side * LEG], [1.7, 8.6, side * LEG], 0.17, FAIR.blue, detail);
    drum(part, 'gloss', top, 0.68, 0.9, FAIR.red, detail);
    hoop(part, 'gold', [0, AXLE, side * (LEG + 0.45)], 0.68, 0.07, FAIR.gold, detail);
    hoop(part, 'gold', [0, AXLE, side * (LEG - 0.45)], 0.68, 0.07, FAIR.gold, detail);
    part.add('gold', plaque(star(5, 0.56, 0.24), 0.1, detail), {
      at: [0, AXLE, side * (LEG + 0.5)],
      turn: [0, side > 0 ? 0 : Math.PI, 0],
      colour: FAIR.gold,
    });
    bar(part, 'metal', [0, AXLE, side * 0.6], [0, AXLE, side * LEG], 0.22, PAINT.steel, detail);
    bell(part, [0, AXLE + 0.55, side * LEG], detail);
    scale(part, side, detail);
  }
}

/** The pad that the mallet almost hits. */
function pad(part: Part, detail: Detail): void {
  const sides = pick(detail, 48, 24, 12);
  part.add(
    'gloss',
    lathe(
      [
        [2.7, 0.08],
        [2.7, 0.3],
        [2.3, 0.42],
        [2.2, 0.78],
        [2.1, 0.86],
        [0, 0.86],
      ],
      sides,
    ),
    { colour: FAIR.navy },
  );
  for (const [index, radius] of [1.9, 1.45, 1, 0.52].entries())
    part.add('gloss', new CylinderGeometry(radius, radius, 0.04, sides), {
      at: [0, 0.875 + index * 0.012, 0],
      colour: index % 2 ? FAIR.cream : FAIR.red,
    });
  halo(part, 2.5, 0.4, 30, 0.06, detail);
}

function balloons(part: Part, [x, y, z]: Point, detail: Detail): void {
  const colours = [FAIR.red, FAIR.yellow, FAIR.teal, FAIR.purple, '#ef7fa8', FAIR.blue];
  around(pick(detail, 9, 9, 4), (angle, index) => {
    const out = index % 3 ? 0.42 : 0.12;
    const at: Point = [
      x + Math.sin(angle * 2.2) * out,
      y + 2 + (index % 4) * 0.27,
      z + Math.cos(angle * 2.2) * out,
    ];
    part.add('gloss', blob(detail, 14), {
      at,
      size: [0.24, 0.3, 0.24],
      colour: cycle(colours, index),
    });
    if (detail < 2)
      bar(part, 'cloth', [at[0], at[1] - 0.29, at[2]], [x, y + 0.5, z], 0.008, PAINT.white, 2);
  });
  part.add('gloss', new CylinderGeometry(0.2, 0.26, 0.55, pick(detail, 16, 10, 6)), {
    at: [x, y + 0.27, z],
    colour: FAIR.red,
  });
}

/** A striped stall that sells candy floss. */
function stall(part: Part, at: Point, turn: number, detail: Detail): void {
  const one = new Part();
  one.add('gloss', rounded([2.1, 1.0, 1.3], 0.05, detail), { at: [0, 0.5, 0], colour: '#f08bb0' });
  one.add('gloss', rounded([2.3, 0.1, 1.5], 0.04, detail), {
    at: [0, 1.05, 0],
    colour: FAIR.cream,
  });
  for (const x of [-1, 1])
    for (const z of [-0.6, 0.6])
      bar(one, 'gloss', [x, 1, z], [x, 2.35, z], 0.045, FAIR.cream, detail);
  const stripes = pick(detail, 10, 10, 5);
  for (let stripe = 0; stripe < stripes; stripe++)
    for (const back of [false, true])
      one.add(
        'cloth',
        sheet(
          1,
          pick(detail, 8, 5, 2),
          (u, v) => {
            const wide = 2.5 / stripes;
            const x = -1.25 + (stripe + u) * wide;
            const over = (v - 0.5) * 2;
            const drop = Math.abs(over) > 0.86 ? 0.1 : 0;
            return [x, 2.9 - 0.62 * Math.abs(over) ** 1.6 - drop - (back ? 0.015 : 0), over * 0.92];
          },
          !back,
        ),
        { colour: stripe % 2 ? FAIR.cream : '#e8508a' },
      );
  if (detail < 2) {
    for (const [index, x] of [-0.75, -0.35, 0.05, 0.45, 0.85].entries()) {
      bar(one, 'wood', [x, 1.05, 0.45], [x, 1.45, 0.45], 0.018, PAINT.cream, 2);
      one.add('cloth', blob(1), {
        at: [x, 1.62, 0.45],
        size: [0.17, 0.23, 0.17],
        colour: cycle(['#ffb3d1', '#a9dcff', '#ffd9ec'], index),
      });
    }
    lights(one, [-1.25, 2.2, 0.95], [1.25, 2.2, 0.95], 12, 0.045, detail);
  }
  part.join(one, { at, turn: [0, turn, 0] });
}

function strongman(part: Part, at: Point, turn: number, detail: Detail): void {
  const one = new Part();
  character(
    one,
    {
      skin: '#d99a72',
      coat: '#e0a04a',
      trim: FAIR.red,
      legs: '#e8b98f',
      boots: FAIR.red,
      hair: '#2c1b12',
    },
    [
      [-0.55, 2.02, 0.05],
      [0.55, 2.02, 0.05],
    ],
    detail,
  );
  bar(one, 'metal', [-1, 2.02, 0.07], [1, 2.02, 0.07], 0.03, PAINT.steel, detail);
  for (const side of [-1, 1])
    one.add('metal', blob(detail, 18), {
      at: [side * 1.05, 2.02, 0.07],
      size: 0.3,
      colour: PAINT.iron,
    });
  if (detail < 2) {
    one.add(
      'gloss',
      tube(
        [
          [-0.13, 1.57, 0.12],
          [-0.07, 1.545, 0.15],
          [0, 1.56, 0.155],
          [0.07, 1.545, 0.15],
          [0.13, 1.57, 0.12],
        ],
        0.016,
        1,
      ),
      { colour: '#2c1b12' },
    );
  }
  one.add('gloss', new CylinderGeometry(0.62, 0.72, 0.4, pick(detail, 28, 14, 8)), {
    at: [0, -0.22, 0],
    colour: FAIR.red,
  });
  one.add('gold', new CylinderGeometry(0.66, 0.66, 0.06, pick(detail, 28, 14, 8)), {
    at: [0, -0.02, 0],
    colour: FAIR.gold,
  });
  part.join(one, { at: [at[0], at[1] + 0.6, at[2]], turn: [0, turn, 0], size: 1.4 });
}

/** A small one for children, with a mallet that anyone may pick up. */
function striker(part: Part, at: Point, turn: number, detail: Detail): void {
  const one = new Part();
  one.add('gloss', rounded([0.62, 3.4, 0.16], 0.05, detail), {
    at: [0, 1.8, 0],
    colour: FAIR.purple,
  });
  for (let mark = 0; mark < pick(detail, 9, 9, 0); mark++)
    one.box('gloss', [0.44, 0.26, 0.03], {
      at: [0, 0.6 + mark * 0.31, 0.09],
      colour: cycle([FAIR.teal, FAIR.yellow, FAIR.red], mark),
    });
  one.add(
    'gold',
    new SphereGeometry(0.24, pick(detail, 18, 10, 6), 8, 0, Math.PI * 2, 0, Math.PI / 2),
    { at: [0, 3.52, 0.02], colour: FAIR.gold },
  );
  one.add('gloss', new CylinderGeometry(0.34, 0.4, 0.24, pick(detail, 20, 12, 6)), {
    at: [0, 0.12, 0.6],
    colour: FAIR.red,
  });
  if (detail < 2) {
    bar(one, 'wood', [0.62, 0.1, 0.5], [0.36, 1.2, 0.16], 0.03, FAIR.wood, detail);
    bar(one, 'wood', [0.42, 0.16, 0.36], [0.8, 0.2, 0.62], 0.13, FAIR.dark, detail);
    for (const side of [-1, 1])
      lights(one, [side * 0.31, 0.3, 0.07], [side * 0.31, 3.4, 0.07], 12, 0.035, detail);
  }
  part.join(one, { at, turn: [0, turn, 0] });
}

function base(detail: Detail): Part {
  const part = new Part();
  const [halfWidth, halfDepth] = [11.7, 7.2];
  surroundings(
    part,
    { halfWidth, halfDepth, entrance: -4.5, exit: 4.5, until: 7, plate: '#d9c59a' },
    detail,
  );
  // Rays of colour spread out from the pad.
  const rays = 20;
  for (let ray = 0; ray < rays; ray += 2) {
    const [from, to] = [ray, ray + 1].map((step) => (step / rays) * Math.PI * 2) as [
      number,
      number,
    ];
    part.add(
      'matte',
      sheet(
        1,
        pick(detail, 5, 3, 1),
        (u, v) => {
          const angle = from + (to - from) * u;
          const out = 2.6 + v * 2.9;
          return polar(angle, out, 0.115 - (v > 0.99 ? 0.002 : 0));
        },
        true,
      ),
      { colour: '#d9705c' },
    );
  }
  pad(part, detail);
  frame(part, detail);
  frontDeck(
    part,
    {
      top: TOP,
      half: 5.4,
      back: 2.05,
      front: 4.5,
      foot: 7,
      doors: [-4.5, 4.5],
      boards: '#c99a62',
      timber: FAIR.navy,
    },
    detail,
  );
  nameBoard(
    part,
    'SKY HAMMER',
    {
      at: [0, 1.95, 4.85],
      high: 0.62,
      board: FAIR.red,
      trim: FAIR.gold,
      ink: FAIR.cream,
      inkIs: 'gloss',
      posts: FAIR.navy,
    },
    detail,
  );
  strongman(part, [-9.3, 0.1, 4.6], 0.35, detail);
  stall(part, [9.3, 0.08, 4.4], -0.4, detail);
  striker(part, [-7.3, 0.08, 5.3], 0.2, detail);
  balloons(part, [7.2, 0.08, 5.9], detail);
  part.join(booth({ wall: FAIR.blue, roof: FAIR.red, trim: FAIR.cream }, detail), {
    at: [9.4, 0.04, -5],
    turn: [0, -0.5, 0],
  });
  // Tall striped poles with bunting between them.
  const poles: readonly Point[] = [
    [-11, 0.08, -6.4],
    [-3.8, 0.08, -6.4],
    [3.8, 0.08, -6.4],
    [11, 0.08, -6.4],
  ];
  for (const [index, at] of poles.entries()) {
    bandedPost(
      part,
      at,
      3.9,
      0.1,
      index % 2 ? [FAIR.cream, FAIR.red] : [FAIR.cream, FAIR.blue],
      detail,
    );
    flag(part, [at[0], 3.95, at[2]], 1, cycle([FAIR.red, FAIR.yellow], index), detail);
    const next = poles[index + 1];
    if (!next || detail === 2) continue;
    const line = sagging([at[0], 3.75, at[2]], [next[0], 3.75, next[2]], 0.7, 14);
    part.add('cloth', tube(line, 0.014, 1), { colour: PAINT.cream });
    for (const [flagIndex, spot] of line.entries())
      if (flagIndex % 14)
        part.add(
          'cloth',
          plaque(
            polygon([
              [-0.17, 0],
              [0, -0.42],
              [0.17, 0],
            ]),
            0.02,
            1,
          ),
          {
            at: spot,
            colour: cycle([FAIR.red, FAIR.yellow, FAIR.teal, FAIR.blue], flagIndex),
          },
        );
  }
  if (detail < 2) {
    for (const [x, z, size] of [
      [-9.8, -4.9, 1.1],
      [-9, -5.2, 0.9],
      [-9.6, -4, 0.85],
    ] as const)
      barrel(part, [x, 0.09, z], size, detail);
    // Weights that the strongman has put down.
    for (const [x, z, size] of [
      [-10.6, 3, 0.36],
      [-10.4, 5.9, 0.28],
    ] as const) {
      part.add('metal', blob(detail), { at: [x, 0.09 + size * 0.9, z], size, colour: PAINT.iron });
      hoop(part, 'metal', [x, 0.12 + size * 2.05, z], size * 0.42, size * 0.13, PAINT.iron, detail);
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: base(detail), swing: handle(detail), cradle: mallet(detail) }),
  shading: 0.6,
  isApart: true,
} satisfies ModelSource;
