import { SphereGeometry } from 'three';
import { Brush, HALF, TAU, circle, curved, outline, upTo } from '../kit/brush.ts';
import type { Flat, Point } from '../kit/brush.ts';
import {
  crags,
  insideBrush,
  litActors,
  nameBoard,
  outerWalls,
  planOf,
  rooms,
  stars,
  station,
} from '../kit/dark.ts';
import { PAINT, lantern } from '../kit/fairground.ts';
import { arm, doll, figure, posy } from '../kit/folk.ts';
import type { Look } from '../kit/folk.ts';
import { pick } from '../kit/part.ts';
import type { Detail, ModelSource, Part, Parts } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';
import { definitionFor, lightUp } from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { faceted } from '../kit/scenery.ts';
import { ball, blend, carve, egg, limb, mirrored } from '../kit/sculpt.ts';
import { blades, bough, crown, oldTree, toadstool } from '../kit/wood.ts';

const ride = definitionFor('enchanted-wood', 'dark-ride');
const plan = planOf(ride);

const BARK = '#8a6446';
const BARK_DARK = '#6b4a33';
const NIGHT = { bark: '#8f7466', dark: '#6b5650', leaves: ['#3f9a78', '#4fae7a', '#3a8a86'] };
const RED = '#e0483c';
const PINK = '#f08ab4';
const VIOLET = '#9a6ae0';
const MOSS = '#6fa84a';
const GREENS = ['#5f9e44', '#74b04f', '#4f8c40'] as const;

const LAMPS: readonly Lamp[] = [
  { at: [6.4, 2.2, -0.9], colour: '#ffcf8a', reach: 4.2, power: 1.3 },
  { at: [7.4, 3.6, 2.4], colour: '#9fe8c0', reach: 4, power: 0.8 },
  { at: [4.4, 3, -4.6], colour: '#b8f29a', reach: 4.2, power: 1.4 },
  { at: [8.6, 3, -6.4], colour: '#7fc8ff', reach: 4.4, power: 0.8 },
  { at: [-1, 1.4, -2.6], colour: '#f0b0ff', reach: 4, power: 1.4 },
  { at: [-0.8, 3.4, 1.6], colour: '#9fe8c0', reach: 4, power: 0.8 },
  { at: [-0.8, 3.6, -7.2], colour: '#ffe6a0', reach: 3.8, power: 1.2 },
  { at: [-7, 3, -4], colour: '#c8e8ff', reach: 4.8, power: 1.5 },
  { at: [-10.2, 2, -6.4], colour: '#8fd8ff', reach: 4, power: 1 },
  { at: [-6, 3, 1.2], colour: '#c8f08a', reach: 4.4, power: 1.3 },
  { at: [-10, 3, 1.6], colour: '#9fe8c0', reach: 4, power: 0.8 },
  { at: [10.6, 3, -0.6], colour: '#9fe8c0', reach: 3.6, power: 0.7 },
];
const AMBIENT = '#8497a6';

const gnomeOf = (coat: string, hatColour: string): Look => ({
  skin: '#f3c6a0',
  coat,
  trim: '#f6ecd2',
  legs: '#6b5a48',
  hat: 'point',
  hatColour,
  beard: '#f6f2ea',
});
const GREEN_GNOME = gnomeOf('#4f8f4a', RED);
const BLUE_GNOME = gnomeOf('#3f78b8', '#f0b43c');
const RED_GNOME = gnomeOf('#c9483c', '#4f8f4a');

/** The height of the grass that covers the building. */
function hill(x: number, z: number): number {
  const { side, front, back } = plan;
  const u = x / (side + 0.5);
  const v = (z - (front + back) / 2) / ((front - back) / 2 + 0.5);
  const edge = (1 - u ** 4) * (1 - v ** 4);
  return 4.7 + 2.5 * Math.max(0, edge) ** 0.6 + 0.18 * Math.sin(x * 1.3) * Math.cos(z * 1.6);
}

/** The great tree on top of the hill. */
function greatTree(brush: Brush, foot: Point): void {
  const { detail } = brush;
  const own = brush.fresh();
  const face = blend(
    0.5,
    limb([0, 0, 0], [0.3, 3, 0], 1.45, 1.05),
    limb([0.3, 3, 0], [-0.1, 5.2, 0], 1.05, 0.95),
    limb([-0.1, 5, 0], [-2.6, 7.4, 0.3], 0.75, 0.34),
    limb([-0.1, 5, 0], [2.5, 7.2, -0.3], 0.75, 0.34),
    limb([-0.1, 5.2, 0], [0.2, 8, -0.8], 0.7, 0.34),
    limb([0.7, 0.5, 0.6], [1.7, -0.3, 2.7], 0.55, 0.22),
    limb([-0.6, 0.6, 0.4], [-2.6, -0.4, 1.7], 0.55, 0.22),
    limb([0.6, 0.6, 0.2], [2.8, -0.4, 1.0], 0.55, 0.22),
    limb([0.4, 0.6, -0.6], [1.6, -0.4, -2.2], 0.55, 0.22),
    limb([-0.4, 0.6, -0.6], [-1.8, -0.4, -2.2], 0.55, 0.22),
  );
  own.form('wood', face, [-3.2, -0.8, -2.7], [3.2, 8.4, 3.3], 0.3, (x, y, z) =>
    Math.sin(Math.atan2(x, z) * 9 + y * 0.8) > 0.1 ? BARK : BARK_DARK,
  );
  // A round door, a balcony and lit windows show that somebody lives there.
  own.can('wood', [0.1, 1.15, 1.32], [0.68, 0.68, 0.24], '#5b3d28', [HALF, 0, 0]);
  own.can('gloss', [0.1, 1.15, 1.4], [0.57, 0.57, 0.2], RED, [HALF, 0, 0]);
  own.bead('gold', [0.42, 1.12, 1.53], 0.07, PAINT.gold);
  for (const [x, y, z, r] of [
    [-0.15, 3.15, 1.0, 0.36],
    [0.95, 3.7, 0.72, 0.26],
    [-0.8, 4.4, 0.72, 0.28],
  ] as const) {
    const turn: Point = [HALF, 0, -Math.atan2(x, z)];
    own.can('wood', [x, y, z], [r * 1.25, r * 1.25, 0.24], '#5b3d28', turn);
    own.can('bulb', [x * 1.05, y, z * 1.05], [r, r, 0.24], PAINT.bulb, turn);
  }
  const colours = ['#4f9c4c', '#69b355', '#3f8a52', '#8cc65a', '#f0a0c4'];
  const clouds: readonly [Point, number][] = [
    [[0.2, 9.2, -0.4], 2.0],
    [[-2.7, 8.2, 0.4], 1.75],
    [[2.7, 8.1, -0.2], 1.75],
    [[-1.3, 8.6, 1.5], 1.4],
    [[1.5, 8.5, 1.3], 1.45],
    [[0.1, 8.0, 1.9], 1.05],
    [[-1.4, 8.6, -1.8], 1.5],
    [[1.6, 8.5, -1.9], 1.5],
    [[-4.1, 7.6, 0.2], 1.15],
    [[4.1, 7.5, -0.4], 1.15],
    [[0.9, 10.3, -0.3], 1.2],
    [[-0.9, 10.1, 0.3], 1.1],
    [[-3.3, 7.3, 1.4], 0.9],
    [[3.4, 7.2, 1.0], 0.9],
  ];
  clouds.forEach(([at, size], index) => crown(own, at, size, colours[index % 5] as string));
  for (const index of upTo(pick(detail, 46, 18, 0))) {
    const [at, size] = clouds[index % clouds.length] as [Point, number];
    const angle = index * 2.4;
    const up = Math.sin(index * 1.7) * 0.6;
    const flat = Math.cos(up) * size * 1.02;
    own.bead(
      index % 3 ? 'leaf' : 'bulb',
      [
        at[0] + Math.sin(angle) * flat,
        at[1] + Math.sin(up) * size * 0.8,
        at[2] + Math.cos(angle) * flat,
      ],
      index % 3 ? 0.17 : 0.13,
      index % 3 ? '#f7b6d2' : '#fff0a8',
    );
  }
  // Lanterns hang from the boughs.
  for (const [x, y, z] of [
    [-3.4, 5.6, 0.8],
    [3.3, 5.5, 0.5],
    [-1.9, 5.5, 1.6],
    [2.0, 5.4, 1.5],
  ] as const) {
    own.rod('metal', [x, y + 0.3, z], [x, 7.3, z], 0.03, '#4a4038');
    lantern(own.part, [x, y, z], 0.75, detail);
  }
  brush.put(own, foot);
}

function outside(detail: Detail): Part {
  const brush = new Brush(detail);
  const { part } = brush;
  const { side, front, back, doors, half } = plan;
  station(part, ride, plan, { ground: '#8fb862', boards: '#a9783f' }, detail);
  outerWalls(
    part,
    plan,
    {
      high: 5,
      colour: (x, y, z) =>
        Math.sin(x * 2.1 + z * 1.7) + Math.sin(y * 3.1) > 0.4 ? '#8a7a5c' : '#75684e',
    },
    detail,
  );
  // Grass covers the roof and hangs over the walls in an uneven fringe.
  const [w, d] = [side + 0.5, (front - back) / 2 + 0.5];
  const middle = (front + back) / 2;
  brush.skin(
    'leaf',
    [34, 24],
    (u, v) => {
      const [x, z] = [(u - 0.5) * 2 * w, middle + (v - 0.5) * 2 * d];
      return [x, hill(x, z), z];
    },
    (x, y, z) =>
      GREENS[Math.abs(Math.round(Math.sin(x * 2.3) * 2 + Math.cos(z * 2.9) * 2 + y)) % 3] as string,
    true,
  );
  const fringe = (from: Flat, to: Flat, turn: number) => {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const count = Math.round(long / pick(detail, 0.7, 1.2, 4));
    for (const index of upTo(count)) {
      const share = (index + 0.5) / count;
      const [x, z] = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
      const drop = 0.5 + ((index * 7) % 5) * 0.13;
      part.add(
        'leaf',
        faceted(clump([1, 1, 1], pick(detail, 8, 6, 4), pick(detail, 6, 4, 3), 0.16)),
        {
          at: [x, 4.72 - drop * 0.35, z],
          size: [(long / count) * 0.72, drop, 0.34],
          turn: [0, turn, 0],
          colour: GREENS[index % 3] as string,
          vary: 0.08,
        },
      );
    }
  };
  fringe([-w, front + 0.32], [w, front + 0.32], 0);
  fringe([-w, back - 0.32], [w, back - 0.32], 0);
  fringe([side + 0.32, back], [side + 0.32, front], HALF);
  fringe([-side - 0.32, back], [-side - 0.32, front], HALF);

  for (const x of [-w, w]) {
    for (const z of [front + 0.2, back - 0.2]) {
      crown(brush, [x, 4.65, z], [0.75, 0.6, 0.75], GREENS[0]);
    }
  }

  // Roots run down the walls like the legs of a table, with moss between them.
  const roots = (count: number, place: (share: number, y: number, out: number) => Point) => {
    for (const root of upTo(count)) {
      const share = (root + 0.5) / count;
      const lean = Math.sin(root * 2.7) * 0.05;
      const thick = 0.17 + ((root * 3) % 4) * 0.05;
      bough(
        brush,
        [
          place(share + lean, 5.0, 0.34),
          place(share - lean * 0.6, 3.2, 0.36),
          place(share + lean * 0.7, 1.4, 0.34),
          place(share - lean * 0.4, 0, 0.52),
        ],
        [thick * 0.8, thick * 1.2],
        BARK,
        BARK_DARK,
      );
    }
  };
  // Those at the front stop below the name.
  roots(9, (share, y, out) => [-7.4 + share * 14.8, y * 0.58, front + out]);
  roots(12, (share, y, out) => [-side + share * side * 2, y, back - out]);
  roots(7, (share, y, out) => [side + out, y, back + share * (front - back)]);
  roots(7, (share, y, out) => [-side - out, y, back + share * (front - back)]);
  for (const index of upTo(pick(detail, 70, 34, 8))) {
    const share = (index * 0.618) % 1;
    const y = 0.2 + ((index * 0.367) % 1) ** 1.5 * 3.6;
    const face = index % 4;
    const at: Point =
      face === 0
        ? [-7.2 + share * 14.4, y, front + 0.03]
        : face === 1
          ? [-side + share * side * 2, y, back - 0.03]
          : [(face === 2 ? 1 : -1) * (side + 0.03), y, back + share * (front - back)];
    const onSide = face > 1;
    part.add('leaf', faceted(clump([1, 1, 1], pick(detail, 7, 5, 4), pick(detail, 5, 4, 3), 0.2)), {
      at,
      size: onSide ? [0.11, 0.32, 0.45] : [0.45, 0.32, 0.11],
      colour: [MOSS, '#5a8f40', '#86b85c'][index % 3] as string,
    });
  }

  // Each way in is a hollow log set on its end, wreathed with roots and flowers.
  for (const [index, x] of doors.entries()) {
    const ring = 13;
    for (const piece of upTo(ring)) {
      const share = piece / (ring - 1);
      const angle = (share - 0.5) * Math.PI;
      const low = Math.abs(share - 0.5) > 0.42;
      part.add(
        'wood',
        faceted(clump([1, 1, 1], pick(detail, 9, 7, 4), pick(detail, 6, 5, 3), 0.08)),
        {
          at: [x + Math.sin(angle) * 1.42, low ? 1.9 : 1.75 + Math.cos(angle) * 1.45, front + 0.24],
          size: [0.36, 0.42, 0.32],
          turn: [0, 0, -angle],
          colour: piece % 2 ? BARK : BARK_DARK,
        },
      );
    }
    for (const end of [-1, 1]) {
      bough(
        brush,
        [
          [x + end * 1.44, 2.1, front + 0.26],
          [x + end * 1.36, 1.1, front + 0.24],
          [x + end * 1.62, 0.02, front + 0.42],
        ],
        [0.34, 0.42],
        BARK,
        BARK_DARK,
      );
      toadstool(brush, [x + end * 1.75, 0.05, front + 0.72], [0.62, 0.3], index ? '#f0a03c' : RED);
      toadstool(brush, [x + end * 1.46, 0.05, front + 0.85], [0.38, 0.18], index ? '#f0a03c' : RED);
      lantern(part, [x + end * 1.66, 2.5, front + 0.68], 0.42, detail);
    }
    for (const flower of upTo(pick(detail, 9, 5, 0))) {
      const angle = (flower / 8 - 0.5) * 2.4;
      posy(
        brush,
        [x + Math.sin(angle) * 1.5, 1.8 + Math.cos(angle) * 1.62, front + 0.56],
        0.17,
        [PINK, '#ffffff', VIOLET][flower % 3] as string,
        PAINT.yellow,
        [0, 0, 0],
      );
    }
  }
  nameBoard(brush, [0, 3.75, front + 0.55], 'ENCHANTED WOOD', 0.86, {
    board: '#6b4426',
    letters: '#ffe9a8',
    material: 'gloss',
    edge: '#8fbf4a',
  });
  for (const end of [-1, 1]) {
    brush.can('wood', [end * 5.85, 3.75, front + 0.5], [0.24, 0.24, 1.7], BARK_DARK);
  }
  // Round windows peep out from between the roots.
  for (const x of [-4.95, -1.65, 1.65, 4.95]) {
    brush.can('wood', [x, 1.75, front + 0.1], [0.62, 0.62, 0.24], '#5b3d28', [HALF, 0, 0]);
    brush.can('bulb', [x, 1.75, front + 0.14], [0.5, 0.5, 0.24], '#ffe29a', [HALF, 0, 0]);
    brush.box('wood', [x, 1.75, front + 0.28], [1.0, 0.07, 0.04], '#5b3d28');
    brush.box('wood', [x, 1.75, front + 0.28], [0.07, 1.0, 0.04], '#5b3d28');
  }

  const top: Point = [0.4, hill(0.4, -2.6) - 0.15, -2.6];
  greatTree(brush, top);
  // Toadstool houses stand round the tree, joined by a path of stones.
  for (const [x, z, tall, wide, colour, turn] of [
    [-6.6, 0.4, 2.5, 1.35, RED, 0.2],
    [6.9, 0.2, 2.9, 1.5, '#f0a03c', -0.2],
    [8.4, -4.6, 1.9, 1.05, PINK, 0.6],
    [-8, -4.8, 2.2, 1.15, VIOLET, -0.5],
  ] as const) {
    toadstool(brush, [x, hill(x, z) - 0.12, z], [tall, wide], colour, { turn, door: '#4f7a3c' });
  }
  for (const [x, z] of [
    [-4.4, 1.4],
    [4.3, 1.8],
    [-9.4, -1.2],
    [9.6, -1.6],
    [-3.4, -6.4],
    [5.2, -6.6],
  ] as const) {
    toadstool(brush, [x, hill(x, z) - 0.06, z], [0.9, 0.42], RED);
    toadstool(brush, [x + 0.55, hill(x + 0.55, z) - 0.06, z + 0.1], [0.55, 0.26], RED);
  }
  for (const step of upTo(pick(detail, 22, 12, 0))) {
    const share = step / 21;
    const x = -5.6 + share * 11.6;
    const z = 1.7 - Math.sin(share * Math.PI) * 1.4 + Math.sin(step) * 0.12;
    if (Math.abs(x - 0.4) < 0.5) continue;
    part.add('matte', faceted(clump([1, 0.3, 1], 7, 4, 0.14)), {
      at: [x, hill(x, z) + 0.03, z],
      size: 0.27,
      colour: '#c9bfa8',
      vary: 0.1,
    });
  }
  blades(brush, [-side, back + 0.6], [side, front - 0.4], 190, GREENS, 0.34, hill);
  for (const index of upTo(pick(detail, 24, 12, 0))) {
    const x = -side + 0.8 + ((index * 0.618 + 0.2) % 1) * (side * 2 - 1.6);
    const z = back + 0.8 + ((index * 0.7549 + 0.4) % 1) * (front - back - 1.6);
    if (Math.hypot(x - 0.4, z + 2.6) < 2.2) continue;
    posy(
      brush,
      [x, hill(x, z) + 0.2, z],
      0.2,
      ['#ffffff', PINK, VIOLET, '#ffe27a'][index % 4] as string,
      PAINT.yellow,
    );
  }

  // Beside the station: clumps of fern, stones and a gnome on each side.
  for (const end of [-1, 1]) {
    const [x, z] = [end * (half[0] - 1.5), half[1] - 1.4];
    part.add(
      'leaf',
      faceted(clump([1.35, 0.4, 0.95], pick(detail, 14, 9, 5), pick(detail, 7, 5, 3), 0.1)),
      {
        at: [x, 0.05, z],
        colour: MOSS,
      },
    );
    toadstool(brush, [x + end * 0.55, 0.25, z - 0.3], [1.5, 0.66], end < 0 ? RED : VIOLET);
    toadstool(brush, [x - end * 0.95, 0.15, z - 0.35], [0.7, 0.32], end < 0 ? RED : VIOLET);
    const gnome = brush.fresh();
    doll(gnome, end < 0 ? RED_GNOME : BLUE_GNOME, [
      [-0.28, end < 0 ? 0.8 : 0.36, 0.08],
      [0.28, end > 0 ? 0.8 : 0.36, 0.08],
    ]);
    brush.put(gnome, [x - end * 0.3, 0.38, z + 0.15], end * -0.25, 1.05);
    blades(brush, [x - 1.2, z - 0.8], [x + 1.2, z + 0.8], 26, GREENS, 0.4, () => 0.2);
  }
  return part;
}

/** A snail that faces -Z, with a saddle for two in front of its shell. */
function snail(detail: Detail): Part {
  const brush = new Brush(detail);
  const skin = '#e9c489';
  brush.form(
    'gloss',
    blend(
      0.1,
      limb([0, 0.27, 0.92], [0, 0.3, 0.2], 0.1, 0.25),
      limb([-0.28, 0.32, 0.3], [-0.28, 0.32, -0.35], 0.24, 0.24),
      limb([0.28, 0.32, 0.3], [0.28, 0.32, -0.35], 0.24, 0.24),
      limb([0, 0.34, -0.4], [0, 0.6, -0.78], 0.26, 0.2),
      egg([0, 0.7, -0.84], [0.25, 0.22, 0.21]),
    ),
    [-0.62, 0.05, -1.1],
    [0.62, 1.0, 1.05],
    0.105,
    (_x, y) => (y < 0.2 ? '#d3a05e' : skin),
  );
  for (const side of [-1, 1]) {
    brush.twig(
      'gloss',
      [
        [side * 0.1, 0.84, -0.84],
        [side * 0.16, 1.0, -0.9],
        [side * 0.2, 1.1, -0.9],
      ],
      0.032,
      skin,
    );
    brush.ball('gloss', [side * 0.21, 1.14, -0.91], 0.075, '#ffffff');
    brush.ball('gloss', [side * 0.21, 1.14, -0.965], [0.04, 0.045, 0.03], '#1c1512');
    brush.bead('matte', [side * 0.17, 0.66, -1.0], 0.05, '#f08a78');
    // Leaves make the sides of the seat.
    brush.ball('leaf', [side * 0.58, 0.72, -0.02], [0.05, 0.22, 0.44], '#6fb04a', [
      0,
      0,
      side * -0.18,
    ]);
    brush.twig(
      'leaf',
      [
        [side * 0.63, 0.7, -0.4],
        [side * 0.665, 0.76, 0],
        [side * 0.63, 0.72, 0.38],
      ],
      0.018,
      '#4f8c3a',
    );
  }
  brush.twig(
    'gloss',
    [
      [-0.09, 0.63, -1.035],
      [0, 0.6, -1.05],
      [0.09, 0.63, -1.035],
    ],
    0.013,
    '#8a4a2c',
  );
  brush.box('cloth', [0, 0.6, -0.02], [1.1, 0.15, 0.5], RED);
  brush.box('cloth', [0, 0.92, 0.26], [1.06, 0.55, 0.12], RED, [0.1, 0, 0]);
  brush.rod('wood', [-0.5, 0.95, -0.42], [0.5, 0.95, -0.42], 0.028, BARK);
  // The shell is a coil that turns in on itself on each side.
  const coils = pick(detail, 24, 17, 9);
  const path: Point[] = upTo(coils + 1).map((step) => {
    const share = step / coils;
    const angle = share * TAU * 1.9 - 0.4;
    const out = 0.42 * (1 - share * 0.93);
    return [0, 0.98 + Math.cos(angle) * out, 0.63 + Math.sin(angle) * out];
  });
  path.forEach((at, index) => {
    const share = index / coils;
    const size = 0.27 * (1 - share * 0.6);
    brush.part.add('gloss', new SphereGeometry(1, pick(detail, 14, 9, 5), pick(detail, 8, 6, 4)), {
      at,
      size: [0.34 + share * 0.1, size, size],
      colour: index % 4 < 2 ? '#c96a8a' : '#f3c0a0',
    });
  });
  return brush.part;
}

function unicornBody(brush: Brush, isFoal: boolean): void {
  const white = '#fbf6fb';
  brush.form(
    'gloss',
    blend(
      0.07,
      egg([0, 1.0, 0], [0.24, 0.27, 0.5]),
      limb([0, 1.05, 0.3], [0, 1.18, 0.44], 0.22, 0.19),
      mirrored(limb([0.13, 0.9, 0.34], [0.14, 0.45, 0.36], 0.1, 0.055)),
      mirrored(limb([0.14, 0.45, 0.36], [0.14, 0.06, 0.34], 0.055, 0.065)),
      mirrored(limb([0.14, 0.92, -0.34], [0.15, 0.48, -0.44], 0.13, 0.06)),
      mirrored(limb([0.15, 0.48, -0.44], [0.15, 0.06, -0.38], 0.06, 0.065)),
      ...(isFoal
        ? [
            limb([0, 1.18, 0.44], [0, 1.6, 0.66], 0.16, 0.1),
            limb([0, 1.62, 0.68], [0, 1.5, 0.94], 0.125, 0.08),
          ]
        : []),
    ),
    [-0.35, -0.02, -0.7],
    [0.35, isFoal ? 1.85 : 1.45, isFoal ? 1.08 : 0.72],
    isFoal ? 0.075 : 0.06,
    (_x, y) => (y < 0.12 ? '#e0b04a' : white),
  );
  const mane = ['#f08ac0', '#9a8af0', '#7fd0f0'];
  for (const lock of upTo(3)) {
    brush.hose(
      'gloss',
      [
        [(lock - 1) * 0.05, 1.1, -0.45],
        [(lock - 1) * 0.09, 1.16, -0.68],
        [(lock - 1) * 0.12, 0.8, -0.82],
        [(lock - 1) * 0.1, 0.45, -0.74],
      ],
      0.055,
      mane[lock] as string,
    );
  }
  if (isFoal) unicornFace(brush, [0, 1.62, 0.7], 0.85);
}

/** Eyes, ears, horn and forelock for a head whose brow is at `at`. */
function unicornFace(brush: Brush, at: Point, size: number): void {
  const own = brush.fresh();
  for (const side of [-1, 1]) {
    own.ball('gloss', [side * 0.105, 0.0, 0.05], [0.025, 0.04, 0.035], '#2a2040');
    own.cone('gloss', [side * 0.08, 0.17, -0.08], [0.04, 0.15], '#fbf6fb', [0, 0, side * -0.25]);
  }
  own.part.add('glow', own.spike(0.04, 0.42), {
    at: [0, 0.28, 0.08],
    turn: [0.4, 0, 0],
    colour: '#ffe08a',
  });
  const mane = ['#f08ac0', '#9a8af0', '#7fd0f0'];
  for (const lock of upTo(5)) {
    own.ball(
      'gloss',
      [0.03 * (lock % 2 ? 1 : -1), 0.12 - lock * 0.13, -0.13 - lock * 0.045],
      [0.07, 0.11, 0.08],
      mane[lock % 3] as string,
    );
  }
  brush.part.join(own.part, { at, size });
}

function inside(detail: Detail): Part {
  const brush = insideBrush(detail);
  const { part } = brush;
  const { front, back, side } = plan;
  const [f, b, s] = [front - 0.22, back + 0.22, side - 0.21];
  rooms(
    part,
    ride,
    {
      floor: {
        material: 'leaf',
        colour: (x, _y, z) => (Math.sin(x * 1.9) * Math.cos(z * 1.6) > 0.1 ? '#5f8f52' : '#4d7c4a'),
      },
      ceiling: { material: 'matte', colour: '#22395e' },
      walls: {
        material: 'matte',
        colour: (_x, y) => (y < 1 ? '#2f6a62' : y < 2.4 ? '#2f5f74' : '#2b4a78'),
      },
      bed: '#6b5a44',
    },
    detail,
  );
  stars(brush, [-11, 5.12, b + 0.4], [11, 5.12, f - 0.4], 150, undefined, 0.03);
  // Trees in layers stand against every wall, painted flat and dim at the back.
  const silhouettes = (from: Flat, to: Flat, turn: number, start: number) => {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
    for (const layer of [0, 1]) {
      const count = Math.round(long / (layer ? 1.7 : 1.25));
      for (const tree of upTo(count)) {
        const share = (tree + 0.5 + layer * 0.3) / count;
        if (share > 0.99) continue;
        const [x, z] = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
        const tall = 2.6 + ((tree * 7 + start) % 5) * 0.38 - layer * 0.7;
        const wide = 0.9 + ((tree * 3 + start) % 3) * 0.22;
        const pine: Flat[] = [
          [-0.08, 0],
          [0.08, 0],
          [0.08, tall * 0.18],
          [wide * 0.6, tall * 0.18],
          [wide * 0.26, tall * 0.46],
          [wide * 0.44, tall * 0.46],
          [wide * 0.16, tall * 0.74],
          [wide * 0.28, tall * 0.74],
          [0, tall],
        ];
        const shape = outline([
          ...pine,
          ...pine
            .slice(2, -1)
            .reverse()
            .map(([a, c]): Flat => [-a, c]),
        ]);
        brush.part.add('matte', brush.flat(shape), {
          at: [
            x + Math.sin(turn) * (0.03 + layer * 0.06),
            0,
            z + Math.cos(turn) * (0.03 + layer * 0.06),
          ],
          turn: [0, turn, 0],
          colour: layer ? '#2f7a68' : '#285e68',
        });
      }
    }
  };
  silhouettes([-s, b], [s, b], 0, 0);
  silhouettes([s, b], [s, f], -HALF, 3);
  silhouettes([-s, b], [-s, f], HALF, 1);
  silhouettes([-8.3, f], [8.3, f], Math.PI, 4);

  // Real trees, whose crowns reach the ceiling.
  for (const [x, z, high] of [
    [8.6, 2.6, 4.4],
    [5.6, 2.7, 4.1],
    [2.2, 2.5, 4.5],
    [10.7, -4.4, 4.4],
    [8.8, -7.6, 4.3],
    [3.9, -7.7, 4.2],
    [-1.2, 1.9, 4.4],
    [-3.2, 2.7, 4.0],
    [-6.2, -7.6, 4.4],
    [-10.5, -2.2, 4.3],
    [-8.4, 3.0, 4.0],
    [0.3, -5.0, 4.0],
  ] as const) {
    oldTree(brush, [x, 0, z], high, NIGHT, 1.25);
  }

  // The village: three houses, a well, a washing line and a cooking pot.
  toadstool(brush, [7.7, 0.02, -3.4], [2.1, 1.15], RED, { door: '#4f7a3c' });
  toadstool(brush, [6.0, 0.02, -3.9], [2.7, 1.2], '#f0a03c', { door: '#3f78b8', turn: -0.1 });
  toadstool(brush, [9.4, 0.02, -2.2], [1.7, 0.95], VIOLET, { door: '#b8452f', turn: -0.5 });
  for (const [x, , z] of circle(7, 0.3)) {
    brush.part.add('matte', faceted(clump([1, 0.8, 1], 6, 4, 0.2)), {
      at: [5.52 + x, 0.09, -1.25 + z],
      size: 0.13,
      colour: '#a9a2a0',
    });
  }
  brush.cone('glow', [5.52, 0.2, -1.25], [0.17, 0.34], '#ff9a3c');
  for (const lean of [-1, 1]) {
    brush.rod('wood', [5.52 + lean * 0.42, 0, -1.25], [5.52, 0.95, -1.25], 0.025, BARK);
  }
  brush.turned(
    'metal',
    [5.52, 0.36, -1.25],
    [
      [0, 0],
      [0.18, 0.04],
      [0.24, 0.16],
      [0.2, 0.28],
      [0.22, 0.31],
      [0.18, 0.28],
      [0, 0.24],
    ],
    (_x, y) => (y > 0.22 && y < 0.27 ? '#c9e07a' : '#4a4852'),
  );
  // Strings of lamps go from roof to roof.
  for (const lamp of upTo(pick(detail, 13, 8, 0))) {
    const share = lamp / 12;
    brush.bead(
      'glow',
      [5.0 + share * 4.4, 2.3 - Math.sin(share * TAU) ** 2 * 0.4, -2.0 - Math.sin(share * 3) * 0.3],
      0.06,
      ['#ffe08a', '#ff9ac0', '#a8f0c0'][lamp % 3] as string,
    );
  }
  for (const [x, z] of [
    [4.0, -1.5],
    [8.7, -1.0],
  ] as const) {
    for (const post of upTo(4)) {
      brush.box('wood', [x + post * 0.18, 0.2, z], [0.12, 0.4, 0.04], '#e9dcc0');
    }
    brush.box('wood', [x + 0.27, 0.22, z - 0.03], [0.72, 0.05, 0.03], '#e9dcc0');
  }

  // The oldest tree has a face as wide as a door.
  const old = brush.fresh();
  old.form(
    'wood',
    carve(
      0.05,
      blend(
        0.25,
        limb([0, 0, -0.1], [0, 4.6, -0.2], 1.05, 0.8),
        limb([0.5, 0.5, 0.1], [1.6, -0.1, 0.9], 0.4, 0.15),
        limb([-0.5, 0.5, 0.1], [-1.5, -0.1, 0.8], 0.4, 0.15),
        limb([0, 0.4, 0.4], [0.3, -0.1, 1.4], 0.35, 0.12),
        limb([0.5, 3.4, 0], [1.7, 4.5, 0.4], 0.35, 0.18),
        limb([-0.5, 3.4, 0], [-1.6, 4.6, 0.3], 0.35, 0.18),
        limb([0, 2.25, 0.8], [0, 1.78, 1.12], 0.13, 0.22),
        mirrored(ball([0.42, 1.75, 0.74], 0.24)),
      ),
      mirrored(ball([0.38, 2.28, 0.95], 0.22)),
      egg([0, 1.32, 0.95], [0.5, 0.2, 0.4]),
    ),
    [-1.8, -0.2, -1.3],
    [1.9, 4.9, 1.6],
    0.14,
    (x, y, z) => {
      if (z > 0.55 && y > 1.14 && y < 1.5 && Math.abs(x) < 0.46) return '#4a2c26';
      return Math.sin(Math.atan2(x, z + 0.2) * 13 + y * 1.4) > 0.05 ? '#a07a5c' : '#7c5c46';
    },
  );
  for (const side of [-1, 1]) {
    old.ball('glow', [side * 0.38, 2.27, 0.8], 0.17, '#eaffb0');
    old.ball('gloss', [side * 0.36, 2.26, 0.94], [0.075, 0.09, 0.05], '#2a1a14');
  }
  for (const [index, [x, y, z]] of (
    [
      [-0.95, 0.9, 0.35],
      [0.92, 3.1, 0.35],
      [-0.75, 3.3, 0.5],
      [1.0, 0.7, 0.3],
    ] as const
  ).entries()) {
    old.part.add(
      'leaf',
      faceted(clump([1, 0.7, 0.5], pick(detail, 9, 6, 4), pick(detail, 6, 4, 3), 0.2)),
      {
        at: [x, y, z],
        size: 0.32 + (index % 2) * 0.08,
        colour: MOSS,
      },
    );
  }
  brush.put(old, [6.0, 0, -5.5], -Math.PI / 3);
  toadstool(brush, [4.4, 0.02, -5.9], [0.95, 0.42], RED);
  toadstool(brush, [4.75, 0.02, -4.1], [0.6, 0.26], RED);
  toadstool(brush, [4.0, 0.02, -5.1], [0.45, 0.2], RED);

  // The fairies' pond, in a ring of toadstools that glow.
  brush.can(
    'water',
    [-1, 0.045, -2.8],
    [1.35, 1.35, 0.03],
    '#5fc0d8',
    undefined,
    pick(detail, 36, 18, 8),
  );
  for (const [index, [x, , z]] of circle(11, 1.52, 0, 0.2).entries()) {
    toadstool(
      brush,
      [-1 + x, 0.02, -2.8 + z],
      [0.34 + (index % 3) * 0.12, 0.17 + (index % 3) * 0.04],
      ['#ff9ad0', '#9adcff', '#c8a0ff'][index % 3] as string,
      { glows: true },
    );
  }
  for (const [x, z] of [
    [-1.5, -2.4],
    [-0.5, -3.2],
    [-0.7, -2.2],
  ] as const) {
    brush.can('leaf', [x, 0.07, z], [0.2, 0.2, 0.02], '#5fae5a', undefined, 12);
    posy(brush, [x + 0.05, 0.13, z], 0.13, '#ffd6ea', '#ffe27a', [-HALF, 0, 0]);
  }

  // The owls' branch, with a hollow and a big yellow moon behind it.
  bough(
    brush,
    [
      [1.4, 0, -8.0],
      [1.25, 1.4, -8.0],
      [0.9, 2.0, -7.9],
      [-0.6, 2.05, -7.8],
      [-2.4, 2.3, -7.9],
    ],
    [0.3, 0.07],
    NIGHT.bark,
    NIGHT.dark,
  );
  brush.can(
    'glow',
    [-1.0, 3.35, -8.28],
    [0.95, 0.95, 0.05],
    '#fff0b8',
    [HALF, 0, 0],
    pick(detail, 36, 20, 10),
  );
  for (const [x, y] of [
    [-2.2, 2.45],
    [-1.9, 2.2],
    [0.6, 2.2],
  ] as const) {
    crown(brush, [x, y, -7.9], 0.24, NIGHT.leaves[1] as string);
  }

  // The unicorn's pool below a waterfall that comes down over mossy rock.
  crags(
    brush,
    [-11.2, -1.8],
    [-11.2, -8.3],
    [0, 3.6],
    0.95,
    (x, y) => (Math.sin(y * 3 + x) > 0.5 ? '#6f9a6a' : '#7f8a94'),
    -1,
    true,
  );
  crags(
    brush,
    [-11.2, -8.2],
    [-6.4, -8.2],
    [0, 2.8],
    0.8,
    (x, y) => (Math.sin(y * 3 + x) > 0.4 ? '#6f9a6a' : '#7f8a94'),
    1,
    true,
  );
  const fall = brush.fresh();
  for (const strand of upTo(pick(detail, 9, 6, 3))) {
    const x = (strand - 4) * 0.13;
    fall.hose(
      'glow',
      [
        [x, 3.3 - Math.abs(strand - 4) * 0.05, 0],
        [x, 2.9, 0.34],
        [x * 1.15, 1.4, 0.46 + (strand % 2) * 0.05],
        [x * 1.3, 0.1, 0.5],
      ],
      0.075,
      strand % 3 ? '#a8dcf8' : '#e8f8ff',
    );
  }
  brush.put(fall, [-10.5, 0, -6.9], 0.85);
  brush.can(
    'water',
    [-9.5, 0.05, -5.9],
    [1.5, 1.6, 0.05],
    '#5fb8e0',
    undefined,
    pick(detail, 30, 16, 8),
  );
  for (const [index, [x, , z]] of circle(13, 1.62).entries()) {
    brush.part.add(
      'matte',
      faceted(clump([1, 0.7, 1], pick(detail, 7, 5, 4), pick(detail, 5, 4, 3), 0.2)),
      {
        at: [-9.5 + x, 0.08, -5.9 + z],
        size: 0.24 + (index % 3) * 0.07,
        colour: index % 4 ? '#8f98a0' : '#7fa07a',
        vary: 0.08,
      },
    );
  }

  // A humped stone bridge over a dry ditch, where the troll lives.
  const span = brush.fresh();
  for (const stone of upTo(11)) {
    const share = stone / 10;
    const y = 0.35 + Math.sin(share * Math.PI) * 0.62;
    const x = -1.75 + share * 3.5;
    span.box(
      'matte',
      [x, y, 0],
      [0.42, 0.22, 1.05],
      ['#9a9490', '#87827f', '#aaa49e'][stone % 3] as string,
      [0, 0, Math.cos(share * Math.PI) * 0.5],
    );
    for (const edge of [-0.48, 0.48]) {
      if (stone % 2 === 0) {
        span.box('matte', [x, y + 0.24, edge], [0.3, 0.3, 0.14], '#9a9490', [
          0,
          0,
          Math.cos(share * Math.PI) * 0.5,
        ]);
      }
    }
  }
  brush.put(span, [-7.0, 0, 2.3]);
  brush.can('gloss', [-5.2, 0.045, 2.0], [0.85, 0.85, 0.03], '#4a3a30', undefined, 18);
  for (const [x, z] of [
    [-4.4, 1.6],
    [-4.6, 2.6],
    [-5.9, 1.4],
  ] as const) {
    toadstool(brush, [x, 0.02, z], [0.5, 0.22], '#f0a03c');
  }
  brush.box('wood', [-3.9, 0.55, 3.1], [0.06, 1.1, 0.06], BARK);
  brush.box('wood', [-3.9, 0.95, 3.06], [0.9, 0.36, 0.05], '#c99a5c');
  for (const line of upTo(3)) {
    brush.box(
      'matte',
      [-3.9, 1.04 - line * 0.09, 3.03],
      [0.62 - line * 0.12, 0.025, 0.01],
      '#5b3d28',
    );
  }

  // Grass, flowers and fireflies everywhere that the track is not.
  const isClear = (x: number, z: number) => {
    const near = (a: Flat, c: Flat) => {
      const along = Math.max(
        0,
        Math.min(
          1,
          ((x - a[0]) * (c[0] - a[0]) + (z - a[1]) * (c[1] - a[1])) /
            ((c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2),
        ),
      );
      return Math.hypot(x - a[0] - (c[0] - a[0]) * along, z - a[1] - (c[1] - a[1]) * along) < 1.05;
    };
    const { track } = ride.motion;
    return (
      Math.hypot(x + 1, z + 2.8) > 1.5 &&
      Math.hypot(x + 5.2, z - 2) > 1.3 &&
      !track.some((at, index) => near(at as Flat, track[(index + 1) % track.length] as Flat))
    );
  };
  for (const index of upTo(pick(detail, 210, 80, 0))) {
    const x = -11 + ((index * 0.618034) % 1) * 22;
    const z = b + 0.3 + ((index * 0.754878) % 1) * (f - b - 0.6);
    if (!isClear(x, z)) continue;
    if (index % 9 === 0) {
      posy(brush, [x, 0.2, z], 0.14, [PINK, '#ffffff', VIOLET][index % 3] as string, '#ffe27a');
      brush.twig(
        'leaf',
        [
          [x, 0, z],
          [x, 0.18, z],
        ],
        0.012,
        '#5fae5a',
      );
    } else {
      for (const lean of [-1, 0, 1]) {
        part.add('leaf', brush.spike(0.03, 0.3), {
          at: [x + lean * 0.05, 0.14, z],
          turn: [0, index, lean * 0.35],
          colour: ['#6fae5a', '#5a9a5a', '#7fbf6a'][index % 3] as string,
        });
      }
    }
  }
  for (const index of upTo(pick(detail, 44, 20, 0))) {
    const x = -10.5 + ((index * 0.618034 + 0.3) % 1) * 21;
    const z = b + 0.5 + ((index * 0.754878 + 0.1) % 1) * (f - b - 1);
    if (!isClear(x, z)) continue;
    brush.part.add('glow', brush.gem(0.028), {
      at: [x, 0.7 + ((index * 0.367) % 1) * 2.6, z],
      colour: index % 3 ? '#f6ff9a' : '#b8ffd0',
    });
  }
  return lightUp(part, LAMPS, AMBIENT);
}

function owl(brush: Brush, feathers: string, pale: string): void {
  brush.form(
    'matte',
    blend(
      0.05,
      egg([0, 0.32, 0], [0.24, 0.32, 0.2]),
      egg([0, 0.66, 0.02], [0.23, 0.18, 0.19]),
      mirrored(limb([0.13, 0.78, 0], [0.2, 0.93, -0.01], 0.06, 0.02)),
    ),
    [-0.32, -0.04, -0.26],
    [0.32, 0.98, 0.26],
    0.05,
    (x, y, z) =>
      z > 0.1 && y < 0.52 && Math.abs(x) < 0.16
        ? Math.sin(y * 42) * Math.cos(x * 30) > 0
          ? pale
          : '#d9b88a'
        : feathers,
  );
  for (const side of [-1, 1]) {
    brush.ball('matte', [side * 0.095, 0.69, 0.16], [0.105, 0.11, 0.05], pale);
    brush.ball('glow', [side * 0.095, 0.69, 0.2], [0.065, 0.07, 0.025], '#ffd84a');
    brush.ball('gloss', [side * 0.09, 0.69, 0.222], [0.032, 0.036, 0.015], '#1c1512');
    brush.ball('gloss', [side * 0.09, 0.02, 0.1], [0.06, 0.03, 0.08], '#e8a03c');
  }
  brush.cone('gloss', [0, 0.62, 0.22], [0.035, 0.1], '#e8a03c', [Math.PI - 0.5, 0, 0]);
}

function build(detail: Detail): Parts {
  const brush = new Brush(detail);
  const make = (paint: (own: Brush) => void) => brush.make(paint);
  const sized = (size: number, paint: (own: Brush) => void) =>
    make((own) => {
      const small = own.fresh();
      paint(small);
      own.part.join(small.part, { size });
    });
  const leaf = (side: 1 | -1) =>
    make((own) => {
      for (const plank of upTo(3)) {
        own.box(
          'wood',
          [side * (0.17 + plank * 0.32), 1.33, 0],
          [0.3, 2.55 - Math.abs(plank - 0) * 0.02, 0.1],
          ['#9a6f48', '#85603f', '#a97c52'][plank] as string,
          undefined,
          0.05,
        );
      }
      for (const face of [-1, 1]) {
        for (const y of [0.5, 2.1]) {
          own.box('metal', [side * 0.485, y, face * 0.06], [0.9, 0.09, 0.03], '#4f7a3c');
        }
        own.ball('leaf', [side * 0.485, 1.35, face * 0.06], [0.2, 0.32, 0.03], '#6fb04a', [
          0,
          0,
          side * 0.3,
        ]);
        own.bead('gold', [side * 0.86, 1.2, face * 0.09], 0.055, PAINT.gold);
      }
    });
  return {
    static: outside(detail),
    inside: inside(detail),
    car: snail(detail),
    'door-left': leaf(1),
    'door-right': leaf(-1),
    ...litActors(
      ride,
      {
        gnome: figure(detail, 1.05, GREEN_GNOME, [[-0.25, 0.34, 0.06], null]),
        wave: [
          sized(1.05, (own) => arm(own, [0.16, 0.24, 0.03], [0.01, 0, 0], GREEN_GNOME)),
          [7.9, 0.7, -1.6],
        ],
        'gnome-blue': figure(
          detail,
          1.05,
          BLUE_GNOME,
          [
            [-0.08, 0.5, 0.28],
            [0.08, 0.46, 0.28],
          ],
          (own) => own.box('cloth', [0, 0.36, 0.14], [0.2, 0.26, 0.02], '#ffffff', [-0.05, 0, 0]),
        ),
        spoon: [
          make((own) => {
            own.rod('wood', [0, 0.1, 0], [0.09, -0.28, 0.14], 0.018, '#c99a5c');
          }),
          [5.5, 0.6, -1.4],
        ],
        'gnome-red': figure(detail, 0.95, RED_GNOME, [
          [-0.25, 0.78, 0.08],
          [0.25, 0.36, 0.1],
        ]),
        jaw: make((own) => {
          // The lower lip of the tree, which hinges behind its mouth.
          own.form(
            'wood',
            blend(
              0.06,
              egg([0, -0.24, 0.72], [0.52, 0.13, 0.36]),
              egg([0, -0.36, 0.86], [0.26, 0.2, 0.22]),
            ),
            [-0.62, -0.66, 0.2],
            [0.62, 0, 1.2],
            0.08,
            (x, y, z) => (Math.sin(x * 11 + z * 5 + y * 3) > 0 ? '#a07a5c' : '#8a6850'),
          );
          for (const moss of upTo(5)) {
            own.part.add(
              'leaf',
              faceted(clump([1, 1.5, 0.7], pick(detail, 7, 5, 4), pick(detail, 5, 4, 3), 0.2)),
              {
                at: [(moss - 2) * 0.16, -0.56 - (moss % 2) * 0.1, 0.92],
                size: 0.15,
                colour: moss % 2 ? '#8fc46a' : MOSS,
              },
            );
          }
        }),
        brow: make((own) => {
          for (const side of [-1, 1]) {
            own.part.add(
              'leaf',
              faceted(clump([1.6, 0.6, 0.7], pick(detail, 9, 6, 4), pick(detail, 6, 4, 3), 0.2)),
              {
                at: [side * 0.4, 0.06, 0.92],
                size: 0.2,
                turn: [0, 0, side * 0.2],
                colour: '#8fc46a',
              },
            );
          }
        }),
        branch: make((own) => {
          bough(
            own,
            [
              [0, -0.1, -0.4],
              [0.05, 0.05, 0.3],
              [-0.1, 0.02, 0.85],
              [0.05, 0.3, 1.25],
            ],
            [0.18, 0.06],
            '#a07a5c',
            '#7c5c46',
          );
          for (const twig of [-1, 0, 1]) {
            bough(
              own,
              [
                [0.0, 0.18, 1.08],
                [twig * 0.16, 0.36, 1.32],
                [twig * 0.3, 0.42, 1.5],
              ],
              [0.05, 0.02],
              '#a07a5c',
              '#7c5c46',
            );
            crown(own, [twig * 0.3, 0.46, 1.52], 0.13, '#5fb07a');
          }
        }),
        squirrel: make((own) => {
          own.form(
            'matte',
            blend(
              0.04,
              egg([0, 0.15, 0], [0.09, 0.14, 0.1]),
              egg([0, 0.33, 0.04], [0.075, 0.07, 0.085]),
              limb([0, 0.08, -0.08], [0, 0.3, -0.2], 0.05, 0.085),
              limb([0, 0.3, -0.2], [0, 0.46, -0.14], 0.085, 0.05),
              mirrored(limb([0.04, 0.38, 0.02], [0.055, 0.45, 0.01], 0.025, 0.008)),
              mirrored(limb([0.06, 0.2, 0.06], [0.03, 0.2, 0.14], 0.025, 0.02)),
            ),
            [-0.14, -0.02, -0.32],
            [0.14, 0.54, 0.18],
            0.035,
            (_x, y, z) => (z > 0.06 && y < 0.24 ? '#f6e2c4' : '#c9703c'),
          );
          own.bead('wood', [0, 0.21, 0.16], 0.04, '#8a5c34');
          for (const side of [-1, 1])
            own.bead('gloss', [side * 0.045, 0.35, 0.105], 0.014, '#1c1512');
        }),
        fairy: make((own) => {
          const small = own.fresh();
          doll(
            small,
            {
              skin: '#f0c6a4',
              coat: '#f59ac8',
              trim: '#fff0fa',
              legs: '#f0c6a4',
              boots: '#f59ac8',
              hair: '#f0c45a',
              skirt: true,
            },
            [
              [-0.3, 0.62, 0.08],
              [0.24, 0.7, 0.14],
            ],
          );
          small.rod('gold', [0.24, 0.66, 0.16], [0.3, 0.92, 0.24], 0.012, PAINT.gold);
          small.part.add('glow', small.gem(0.055), { at: [0.31, 0.96, 0.25], colour: '#fff6a8' });
          own.part.join(small.part, { at: [0, 0.3, 1.1], turn: [0.15, HALF, 0], size: 0.62 });
        }),
        'fairy-wing': [
          make((own) => {
            const wing = curved(
              [
                [0, 0],
                [0.14, 0.24],
                [0.38, 0.3],
                [0.36, 0.06],
                [0.24, -0.04],
                [0.26, -0.2],
                [0.1, -0.16],
              ],
              3,
            );
            own.cut('glow', wing, 0.012, [0, 0, 0], '#c8f4ff', [0, HALF * 0.75, 0]);
          }),
          [-1, 1.9, -1.8],
        ],
        sparkle: make((own) => {
          for (const index of upTo(16)) {
            const angle = index * 2.4;
            const out = 0.4 + (index % 5) * 0.17;
            own.part.add('glow', own.gem(0.028 + (index % 3) * 0.01), {
              at: [Math.sin(angle) * out, (index % 7) * 0.2 - 0.4, Math.cos(angle) * out],
              colour: ['#ffd0f0', '#fff6a8', '#c8f4ff'][index % 3] as string,
            });
          }
        }),
        owl: make((own) => owl(own, '#9a7050', '#f6e6c8')),
        'owl-small': sized(0.62, (own) => owl(own, '#8f86a8', '#f4f0f8')),
        'owl-wing': [
          make((own) => {
            own.ball('matte', [0.04, -0.12, -0.02], [0.05, 0.24, 0.13], '#7f5a40', [0, 0, 0.12]);
          }),
          [-0.2, 2.4, -7.7],
        ],
        unicorn: sized(1.12, (own) => unicornBody(own, false)),
        neck: [
          sized(1.12, (own) => {
            own.form(
              'gloss',
              blend(
                0.06,
                limb([0, -0.05, -0.02], [0, 0.48, 0.24], 0.19, 0.115),
                limb([0, 0.54, 0.26], [0, 0.4, 0.58], 0.135, 0.08),
              ),
              [-0.26, -0.3, -0.28],
              [0.26, 0.75, 0.74],
              0.055,
              (_x, y, z) => (z > 0.5 && y < 0.5 ? '#f3d6e2' : '#fbf6fb'),
            );
            unicornFace(own, [0, 0.55, 0.3], 1);
          }),
          [-7, 1.3, -4.1],
        ],
        foal: sized(0.62, (own) => unicornBody(own, true)),
        butterfly: make((own) => {
          own.ball('gloss', [0.5, 0, 0], [0.075, 0.015, 0.015], '#4a3a5a');
        }),
        flutter: [
          make((own) => {
            const wing = curved(
              [
                [-0.05, 0],
                [-0.09, 0.14],
                [0.02, 0.2],
                [0.06, 0.1],
                [0.1, 0.12],
                [0.07, 0],
              ],
              2,
            );
            own.cut('glow', wing, 0.01, [0, 0, 0], '#ffb45a', [HALF, 0, 0]);
          }),
          [-6, 1.8, -4],
        ],
        troll: make((own) => {
          own.form(
            'matte',
            blend(
              0.08,
              egg([0, 0.55, 0], [0.46, 0.55, 0.38]),
              egg([0, 1.18, 0.05], [0.38, 0.32, 0.34]),
              mirrored(limb([0.36, 1.2, 0], [0.66, 1.34, -0.04], 0.1, 0.03)),
              limb([0, 1.18, 0.34], [0, 1.02, 0.58], 0.09, 0.13),
              mirrored(limb([0.42, 0.75, 0.05], [0.62, 0.42, 0.35], 0.13, 0.11)),
              mirrored(ball([0.62, 0.4, 0.42], 0.15)),
              egg([0, 0.98, 0.26], [0.27, 0.09, 0.14]),
            ),
            [-0.85, 0, -0.5],
            [0.85, 1.62, 0.8],
            0.08,
            (x, y, z) =>
              y < 0.7 && Math.abs(x) < 0.45
                ? Math.sin(x * 9 + y * 6) > 0
                  ? '#8a6a48'
                  : '#7a5c3e'
                : z > 0.44 && y > 0.85
                  ? '#8fb87a'
                  : '#7fa868',
          );
          for (const side of [-1, 1]) {
            own.ball('glow', [side * 0.15, 1.3, 0.34], [0.085, 0.09, 0.05], '#fff6d0');
            own.ball('gloss', [side * 0.14, 1.29, 0.385], [0.035, 0.045, 0.02], '#1c1512');
            own.cone('gloss', [side * 0.13, 1.04, 0.39], [0.03, 0.11], '#fff6e0');
            own.ball('leaf', [side * 0.15, 1.42, 0.32], [0.12, 0.035, 0.05], '#4f7a3c', [
              0,
              0,
              side * -0.25,
            ]);
          }
          for (const tuft of upTo(7)) {
            own.part.add('leaf', own.spike(0.06, 0.34), {
              at: [(tuft - 3) * 0.09, 1.56 - Math.abs(tuft - 3) * 0.025, -0.03],
              turn: [0.1, 0, (tuft - 3) * -0.2],
              colour: tuft % 2 ? '#4f7a3c' : '#63924a',
            });
          }
        }),
        goat: sized(0.62, (own) => {
          own.form(
            'matte',
            blend(
              0.06,
              egg([0, 0.72, 0], [0.22, 0.24, 0.42]),
              limb([0, 0.85, 0.3], [0, 1.15, 0.48], 0.13, 0.1),
              limb([0, 1.18, 0.5], [0, 1.08, 0.74], 0.115, 0.07),
              mirrored(limb([0.12, 0.6, 0.28], [0.13, 0.05, 0.28], 0.07, 0.05)),
              mirrored(limb([0.12, 0.6, -0.28], [0.13, 0.05, -0.28], 0.08, 0.05)),
              limb([0, 0.85, -0.4], [0, 1.0, -0.52], 0.06, 0.03),
              limb([0, 1.02, 0.66], [0, 0.82, 0.68], 0.045, 0.012),
              mirrored(limb([0.09, 1.2, 0.44], [0.24, 1.16, 0.4], 0.04, 0.025)),
            ),
            [-0.32, -0.02, -0.62],
            [0.32, 1.38, 0.9],
            0.07,
            (_x, y) => (y < 0.14 ? '#5a4a44' : '#f3ede2'),
          );
          for (const side of [-1, 1]) {
            own.twig(
              'gloss',
              [
                [side * 0.06, 1.27, 0.46],
                [side * 0.09, 1.45, 0.38],
                [side * 0.12, 1.5, 0.24],
              ],
              0.03,
              '#b9a284',
            );
            own.bead('gloss', [side * 0.095, 1.2, 0.6], 0.025, '#1c1512');
          }
          own.can('gold', [0, 0.86, 0.5], [0.05, 0.07, 0.1], PAINT.gold);
        }),
      },
      LAMPS,
      AMBIENT,
    ),
  };
}

export default { build, shading: 0.55 } satisfies ModelSource;
