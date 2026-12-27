import { Brush, HALF, TAU, circle, curved, outline, upTo } from '../kit/brush.ts';
import type { Flat, Point } from '../kit/brush.ts';
import {
  insideBrush,
  litActors,
  nameBoard,
  outerWalls,
  planOf,
  rooms,
  spell,
  station,
} from '../kit/dark.ts';
import { PAINT, bulb } from '../kit/fairground.ts';
import { arm, doll, figure, standing } from '../kit/folk.ts';
import type { Look } from '../kit/folk.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts } from '../kit/part.ts';
import { definitionFor, gable, lightUp, roof } from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { star } from '../kit/round.ts';
import { blend, egg, limb, mirrored } from '../kit/sculpt.ts';

const ride = definitionFor('toy-attic', 'dark-ride');
const plan = planOf(ride);

const RED = '#e0483c';
const BLUE = '#3f86c8';
const GREEN = '#5aa84a';
const YELLOW = '#f5c23c';
const PURPLE = '#8f5ac0';
const CREAM = '#fbeed0';
const BRIGHT = [RED, BLUE, YELLOW, GREEN, PURPLE] as const;
const bright = (index: number): string => BRIGHT[Math.abs(index) % 5] as string;

const LAMPS: readonly Lamp[] = [
  { at: [4.4, 3.4, 0], colour: '#ffdca0', reach: 4.6, power: 1.2 },
  { at: [4.3, 3.2, -4], colour: '#ffd0a0', reach: 4.6, power: 1.2 },
  { at: [0, 3.4, -3.4], colour: '#ffe6b8', reach: 4.8, power: 1.2 },
  { at: [0, 2.8, 0.6], colour: '#ffdca0', reach: 3.8, power: 0.9 },
  { at: [-4.2, 3.2, -4], colour: '#ffb8d8', reach: 4.6, power: 1.2 },
  { at: [-4.4, 3.2, 0.4], colour: '#ffdca0', reach: 4.4, power: 1.1 },
  { at: [7.6, 3, -5.6], colour: '#a8c4ff', reach: 3.6, power: 0.7 },
  { at: [-7.6, 3, -5.6], colour: '#a8c4ff', reach: 3.6, power: 0.7 },
];
const AMBIENT = '#a3939a';

const SOLDIER: Look = {
  skin: '#f3c9a4',
  coat: '#d8392f',
  trim: '#f6f0e0',
  legs: '#2f4a86',
  boots: '#22202a',
  hat: 'busby',
  hatColour: '#2a2630',
  cloth: 'gloss',
};
const JACK: Look = {
  skin: '#fbe0c4',
  coat: BLUE,
  trim: YELLOW,
  hair: '#e8702c',
  hat: 'point',
  hatColour: RED,
  cloth: 'gloss',
};

/** A toy block with a letter or a shape on every side that shows. */
function block(
  brush: Brush,
  at: Point,
  size: number,
  colour: string,
  letter: string,
  yaw = 0,
): void {
  const own = brush.fresh();
  own.box('gloss', [0, size / 2, 0], [size, size, size], CREAM, undefined, 0, size * 0.09);
  for (const side of upTo(4)) {
    const face = own.fresh();
    const inner = size * 0.8;
    face.box('gloss', [0, 0, 0], [inner, inner, 0.03], colour);
    face.box('gloss', [0, 0, 0.012], [inner * 0.86, inner * 0.86, 0.03], CREAM);
    if (side % 2 === 0) {
      const sign = new Part();
      spell(sign, letter, inner * 0.6, colour, 'gloss', brush.detail);
      face.part.join(sign, { at: [0, 0, -0.03] });
    } else if (brush.isNear) {
      face.cut('gloss', star(5, inner * 0.34, inner * 0.15), 0.05, [0, 0, 0], colour);
    }
    const turn = side * HALF;
    own.part.join(face.part, {
      at: [(Math.sin(turn) * size) / 2, size / 2, (Math.cos(turn) * size) / 2],
      turn: [0, turn, 0],
    });
  }
  brush.put(own, at, yaw);
}

/** A pencil that stands on its end, point upwards. */
function pencil(brush: Brush, at: Point, [radius, high]: Flat, colour: string): void {
  const own = brush.fresh();
  own.can('gloss', [0, high * 0.45, 0], [radius, radius, high * 0.8], colour, undefined, 6);
  own.can('metal', [0, high * 0.05, 0], [radius * 1.04, radius * 1.04, high * 0.08], '#c9ccd4');
  own.can(
    'wood',
    [0, high * 0.92, 0],
    [radius * 0.3, radius, high * 0.14],
    '#ecc890',
    undefined,
    6,
  );
  own.cone('gloss', [0, high * 1.02, 0], [radius * 0.32, high * 0.07], '#33323a');
  brush.put(own, at);
}

/** A spring with even turns, from the origin up. */
function spring(brush: Brush, [radius, high]: Flat, turns: number, thick: number, colour: string) {
  const steps = pick(brush.detail, 10, 7, 4) * turns;
  brush.hose(
    'metal',
    upTo(steps + 1).map((step): Point => {
      const angle = (step / steps) * turns * TAU;
      return [Math.sin(angle) * radius, (step / steps) * high, Math.cos(angle) * radius];
    }),
    thick,
    colour,
  );
}

/** The top half of a jack in the box, without his spring. His waist is at the origin. */
function jackDoll(brush: Brush, size: number): void {
  const own = brush.fresh();
  doll(own, { ...JACK, skirt: true }, [
    [-0.36, 0.7, 0.06],
    [0.36, 0.7, 0.06],
  ]);
  // A ruff in points round the neck, and a round red nose.
  for (const [index, [x, , z]] of circle(10, 0.15).entries()) {
    own.part.add('gloss', new Brush(brush.detail).spike(0.06, 0.18), {
      at: [x, 0.55, z],
      turn: [HALF + 0.3, 0, -Math.atan2(x, z)],
      colour: index % 2 ? YELLOW : RED,
    });
  }
  own.ball('gloss', [0, 0.725, 0.175], 0.045, RED);
  brush.part.join(own.part, { at: [0, -0.3 * size, 0], size });
}

/** A teddy bear that sits on the origin and faces +Z, about 0.95 m tall. */
function teddy(brush: Brush, fur: string, pale: string, bow: string, cell = 0.05): void {
  brush.form(
    'cloth',
    blend(
      0.05,
      egg([0, 0.28, 0], [0.25, 0.3, 0.22]),
      egg([0, 0.7, 0.03], [0.23, 0.21, 0.2]),
      egg([0, 0.65, 0.21], [0.1, 0.08, 0.07]),
      mirrored(egg([0.17, 0.89, 0], [0.085, 0.085, 0.05])),
      mirrored(limb([0.2, 0.45, 0.04], [0.33, 0.28, 0.2], 0.08, 0.075)),
      mirrored(limb([0.13, 0.12, 0.08], [0.2, 0.1, 0.36], 0.1, 0.09)),
    ),
    [-0.45, -0.05, -0.28],
    [0.45, 1.02, 0.5],
    cell,
    (x, y, z) => {
      if (z > 0.4) return pale;
      if (y > 0.55 && z > 0.22 && Math.abs(x) < 0.13) return pale;
      return y < 0.5 && z > 0.13 && Math.abs(x) < 0.15 ? pale : fur;
    },
  );
  brush.ball('gloss', [0, 0.69, 0.275], [0.045, 0.03, 0.025], '#2a1c18');
  for (const side of [-1, 1]) {
    brush.bead('gloss', [side * 0.09, 0.76, 0.2], 0.028, '#1c1512');
    brush.ball('cloth', [side * 0.09, 0.51, 0.2], [0.08, 0.05, 0.035], bow, [0, 0, side * 0.3]);
  }
  brush.bead('cloth', [0, 0.51, 0.215], 0.035, bow);
}

/** A tin car for two, wound up by a key, that faces -Z. */
function tinCar(detail: Detail): Part {
  const brush = new Brush(detail);
  const side = curved(
    [
      [-0.92, 0.2],
      [-0.94, 0.5],
      [-0.6, 0.66],
      [-0.26, 0.68],
      [-0.1, 0.5],
      [0.26, 0.5],
      [0.44, 0.9],
      [0.72, 0.92],
      [0.93, 0.6],
      [0.92, 0.2],
      [0, 0.16],
    ],
    4,
  );
  // Both sides, and between them a bonnet, a floor and a round back.
  for (const face of [-1, 1]) {
    brush.cut('gloss', side, 0.09, [face * 0.66 - 0.045, 0, 0], RED, [0, -HALF, 0]);
    for (const z of [-0.56, 0.56]) {
      const x = face * 0.69;
      brush.can('gloss', [x, 0.24, z], [0.24, 0.24, 0.12], '#33323a', [0, 0, HALF]);
      brush.can('gloss', [x + face * 0.05, 0.24, z], [0.15, 0.15, 0.05], CREAM, [0, 0, HALF]);
      brush.can('gold', [x + face * 0.075, 0.24, z], [0.06, 0.06, 0.05], PAINT.gold, [0, 0, HALF]);
      brush.hoop('gloss', [face * 0.71, 0.27, z], [0.29, 0.045], BLUE, [0, HALF, 0], Math.PI);
    }
    brush.cut('gloss', star(5, 0.12, 0.055), 0.03, [face * 0.71, 0.4, 0.02], YELLOW, [
      0,
      face * HALF,
      0,
    ]);
    brush.ball('bulb', [face * 0.42, 0.52, -0.94], [0.12, 0.12, 0.07], PAINT.bulb);
    brush.hoop('gold', [face * 0.42, 0.52, -0.96], [0.12, 0.025], PAINT.brass);
  }
  const over = (from: Flat, to: Flat, mid: Flat) =>
    brush.skin(
      'gloss',
      [8, 6],
      (u, v) => {
        const share = (1 - v) ** 2;
        const [b, c] = [2 * v * (1 - v), v * v];
        const z = share * from[0] + b * mid[0] + c * to[0];
        const y = share * from[1] + b * mid[1] + c * to[1];
        return [(u - 0.5) * 1.3, y + 0.07 * (1 - (2 * u - 1) ** 2), z];
      },
      RED,
      true,
    );
  over([-0.95, 0.2], [-0.2, 0.68], [-1.0, 0.7]);
  over([0.46, 0.9], [0.95, 0.2], [0.98, 1.0]);
  brush.box('gloss', [0, 0.24, 0], [1.26, 0.08, 1.7], '#9a2f28');
  brush.box('gloss', [0, 0.45, -0.23], [1.26, 0.42, 0.06], YELLOW);
  brush.box('cloth', [0, 0.44, 0.14], [1.2, 0.2, 0.5], CREAM);
  brush.box('cloth', [0, 0.75, 0.42], [1.18, 0.5, 0.12], CREAM, [0.12, 0, 0]);
  brush.box('metal', [0, 0.4, -0.99], [0.62, 0.2, 0.06], '#c9ccd4');
  brush.box('metal', [0, 0.2, -1], [1.35, 0.09, 0.08], '#c9ccd4');
  brush.rod('metal', [-0.25, 0.66, -0.22], [-0.29, 0.82, -0.08], 0.02, '#55535e');
  brush.hoop('gloss', [-0.3, 0.84, -0.07], [0.13, 0.02], '#33323a', [-0.7, 0, 0]);
  // The key in its back.
  brush.rod('gold', [0, 0.72, 0.8], [0, 0.8, 1.12], 0.035, PAINT.brass);
  for (const turn of [-1, 1]) {
    brush.hoop('gold', [turn * 0.13, 0.82, 1.14], [0.1, 0.03], PAINT.gold);
  }
  return brush.part;
}

function outside(detail: Detail): Part {
  const brush = new Brush(detail);
  const { part } = brush;
  const { side, front, back, doors, half } = plan;
  station(part, ride, plan, { ground: '#d7b98a', boards: '#c98f4e' }, detail);
  const high = 4.5;
  // Painted boards, like the front of a dolls' house.
  outerWalls(
    part,
    plan,
    {
      high,
      material: 'gloss',
      colour: (_x, y) => (y < 0.9 ? '#e58f7a' : '#fbe3a8'),
    },
    detail,
  );
  const faces: readonly [Point, number, number][] = [
    [[0, 0, front], 0, side * 2],
    [[0, 0, back], Math.PI, side * 2],
    [[side, 0, (front + back) / 2], HALF, front - back],
    [[-side, 0, (front + back) / 2], -HALF, front - back],
  ];
  faces.forEach(([at, yaw, long], face) => {
    const own = brush.fresh();
    const isFront = face === 0;
    const spans: Flat[] = isFront
      ? [
          [-side, doors[0] - 1.25],
          [doors[0] + 1.25, doors[1] - 1.25],
          [doors[1] + 1.25, side],
        ]
      : [[-long / 2, long / 2]];
    for (const [a, b] of spans) {
      own.box('gloss', [(a + b) / 2, 0.95, 0.05], [b - a, 0.14, 0.12], CREAM);
      own.box('gloss', [(a + b) / 2, 0.08, 0.05], [b - a, 0.16, 0.14], CREAM);
      for (const row of upTo(pick(detail, 6, 3, 0))) {
        own.box('gloss', [(a + b) / 2, 1.45 + row * 0.5, 0.015], [b - a, 0.035, 0.03], '#e2c17c');
      }
    }
    own.box('gloss', [0, high - 0.1, 0.12], [long + 0.4, 0.26, 0.3], CREAM);
    const windows = isFront
      ? [-3.6, -1.2, 1.2, 3.6]
      : face === 1
        ? [-5.4, -1.8, 1.8, 5.4]
        : [-2.2, 2.2];
    for (const x of windows) shutters(own, [x, 2.35, 0.04], bright(Math.round(x + face)));
    brush.put(own, at, yaw);
  });

  // A steep roof of bright tiles, with a big round window in each end.
  const [eave, ridge] = [high + 0.05, high + 4.3];
  const middle = (front + back) / 2;
  roof(
    part,
    {
      from: [-side - 0.45, back - 0.45],
      to: [side + 0.45, front + 0.45],
      eave,
      ridge,
      along: 'x',
      rows: 9,
      tile: 0.95,
      colour: '#d2604a',
      round: true,
    },
    detail,
  );
  for (const face of [-1, 1]) {
    const deep = front - back;
    const at: Point = [face * (side - 0.1), high, middle];
    gable(part, at, deep + 0.3, 4.05, 'gloss', '#fbe3a8', face * HALF);
    const window = brush.fresh();
    window.can('bulb', [0, 0, 0], [0.85, 0.85, 0.12], PAINT.bulb, [HALF, 0, 0]);
    window.hoop('gloss', [0, 0, 0.06], [0.88, 0.12], RED);
    window.box('gloss', [0, 0, 0.08], [1.7, 0.08, 0.06], CREAM);
    window.box('gloss', [0, 0, 0.08], [0.08, 1.7, 0.06], CREAM);
    brush.part.join(window.part, {
      at: [face * (side + 0.06), high + 1.5, middle],
      turn: [0, face * HALF, 0],
    });
    for (const slope of [-1, 1]) {
      const long = Math.hypot(deep / 2 + 0.45, 4.25);
      part.box('gloss', [0.16, 0.3, long + 0.1], {
        at: [face * (side + 0.42), high + 2.05, middle + (slope * (deep / 2 + 0.45)) / 2],
        turn: [slope * Math.atan2(4.25, deep / 2 + 0.45), 0, 0],
        colour: CREAM,
      });
    }
  }

  // The giant jack in his box, which has come up through the roof.
  const [box, base] = [3.5, high + 0.4];
  const front2 = front - 1.55;
  brush.box('gloss', [0, base + box / 2, front2], [box, box, box], BLUE, undefined, 0, 0.12);
  for (const turn of [0, HALF, Math.PI, -HALF]) {
    const face = brush.fresh();
    for (const [x, y, w, h] of [
      [0, box / 2 - 0.12, box + 0.08, 0.26],
      [0, -box / 2 + 0.12, box + 0.08, 0.26],
      [box / 2 - 0.12, 0, 0.26, box],
      [-box / 2 + 0.12, 0, 0.26, box],
    ] as const) {
      face.box('gloss', [x, y, 0], [w, h, 0.12], YELLOW);
    }
    if (turn !== 0) face.cut('gloss', star(5, 1.05, 0.48), 0.1, [0, 0, 0], CREAM);
    brush.part.join(face.part, {
      at: [(Math.sin(turn) * box) / 2, base + box / 2, front2 + (Math.cos(turn) * box) / 2],
      turn: [0, turn, 0],
    });
  }
  const sign: Point = [0, base + 2.12, front2 + box / 2 + 0.12];
  nameBoard(brush, sign, 'TOY', 0.92, { letters: '#fff6d8', bulbs: false });
  nameBoard(brush, [0, base + 1.0, sign[2]], 'ATTIC', 0.66, { letters: '#fff6d8', bulbs: false });
  if (detail < 2) {
    for (const lamp of upTo(28)) {
      const [edge, share] = [Math.floor(lamp / 7), ((lamp % 7) / 7 - 0.5) * (box - 0.26)];
      const places: readonly Flat[] = [
        [share, box / 2 - 0.13],
        [box / 2 - 0.13, -share],
        [-share, -box / 2 + 0.13],
        [-box / 2 + 0.13, share],
      ];
      const at = places[edge] as Flat;
      bulb(part, [at[0], base + box / 2 + at[1], front2 + box / 2 + 0.09], 0.06, detail);
    }
  }
  const lid = brush.fresh();
  lid.box('gloss', [0, box / 2, 0], [box + 0.1, box, 0.18], RED, undefined, 0, 0.06);
  lid.cut('gloss', star(5, 1.05, 0.48), 0.1, [0, box / 2, 0.06], YELLOW);
  brush.part.join(lid.part, {
    at: [0, base + box, front2 - box / 2],
    turn: [-0.35, 0, 0],
  });
  const jack = brush.fresh();
  spring(jack, [0.62, 1.7], 5, 0.09, '#c9ccd4');
  const top = jack.fresh();
  jackDoll(top, 4.1);
  jack.part.join(top.part, { at: [0, 2.1, 0.1], turn: [0.08, 0, 0.06] });
  brush.part.join(jack.part, { at: [0, base + box - 0.7, front2 + 0.1] });
  // A crank on the side of the box.
  brush.rod(
    'gold',
    [box / 2, base + 1.6, front2],
    [box / 2 + 0.5, base + 1.6, front2],
    0.1,
    PAINT.brass,
  );
  brush.rod(
    'gold',
    [box / 2 + 0.45, base + 1.6, front2],
    [box / 2 + 0.45, base + 2.4, front2 + 0.35],
    0.09,
    PAINT.brass,
  );
  brush.ball('gloss', [box / 2 + 0.72, base + 2.4, front2 + 0.35], [0.32, 0.17, 0.17], RED);

  // Toy blocks are piled up round both doors, and pencils stand at the corners.
  const letters = ['A', 'B', 'C', 'T', 'O', 'Y', 'P', 'L', 'M', 'E'];
  doors.forEach((x, door) => {
    for (const end of [-1, 1]) {
      for (const row of upTo(3)) {
        const index = door * 5 + (end + 1) * 2 + row;
        block(
          brush,
          [x + end * (1.5 + (row % 2) * 0.05), 0.08 + row * 0.92, front + 0.5],
          0.9,
          bright(index + row),
          letters[index % 10] as string,
          (row - 1) * 0.12 * end,
        );
      }
    }
    brush.box(
      'gloss',
      [x, 3.12, front + 0.4],
      [4.1, 0.55, 0.7],
      bright(door + 1),
      undefined,
      0,
      0.1,
    );
    brush.cut(
      'gloss',
      curved(
        [
          [-1, 0],
          [-0.75, 0.6],
          [0, 0.92],
          [0.75, 0.6],
          [1, 0],
          [0, -0.02],
        ],
        4,
      ),
      0.6,
      [x, 3.4, front - 0.02],
      bright(door + 2),
    );
  });
  for (const [index, [x, z]] of (
    [
      [-side - 0.1, back - 0.1],
      [side + 0.1, back - 0.1],
    ] as const
  ).entries()) {
    pencil(brush, [x, 0, z], [0.32, 5.4], index ? GREEN : PURPLE);
  }

  // Beside the station: a ball, a spinning top, a stack of rings and a sleeping bear.
  brush.ball('gloss', [half[0] - 1.35, 0.68, half[1] - 1.25], 0.62, (x) =>
    bright(Math.floor((x - half[0] + 2) * 4)),
  );
  const rings = half[0] - 1.1;
  for (const row of upTo(5)) {
    brush.hoop(
      'gloss',
      [-rings, 0.2 + row * 0.22, half[1] - 1.2],
      [0.5 - row * 0.075, 0.13],
      bright(row),
      [HALF, 0, 0],
    );
  }
  brush.ball('gloss', [-rings, 1.36, half[1] - 1.2], 0.17, YELLOW);
  const bear = brush.fresh();
  teddy(bear, '#b98048', '#ecd0a0', RED, 0.07);
  brush.put(bear, [-half[0] + 2.35, 0.06, half[1] - 1.3], 0.35, 1.25);
  const pink = brush.fresh();
  teddy(pink, '#e59ab4', '#fbe2ea', BLUE, 0.07);
  brush.put(pink, [half[0] - 2.6, 0.06, half[1] - 1.3], -0.35, 1.05);
  return part;
}

/** A window with a pair of shutters, facing +Z. */
function shutters(brush: Brush, [x, y, z]: Point, colour: string): void {
  brush.box('gloss', [x, y, z], [1.02, 1.3, 0.1], CREAM);
  brush.box('bulb', [x, y, z + 0.02], [0.82, 1.1, 0.1], PAINT.bulb);
  if (!brush.isNear) return;
  brush.box('gloss', [x, y, z + 0.06], [0.82, 0.05, 0.06], CREAM);
  brush.box('gloss', [x, y, z + 0.06], [0.05, 1.1, 0.06], CREAM);
  for (const side of [-1, 1]) {
    brush.box('gloss', [x + side * 0.74, y, z + 0.02], [0.42, 1.24, 0.07], colour);
    const heart = curved(
      [
        [0, -0.13],
        [0.12, 0.02],
        [0.07, 0.11],
        [0, 0.05],
        [-0.07, 0.11],
        [-0.12, 0.02],
      ],
      2,
    );
    brush.cut('gloss', heart, 0.03, [x + side * 0.74, y + 0.1, z + 0.045], CREAM);
  }
  brush.box('wood', [x, y - 0.78, z + 0.14], [1.1, 0.2, 0.26], '#c98f4e');
  for (const flower of upTo(5)) {
    brush.bead('matte', [x - 0.42 + flower * 0.21, y - 0.6, z + 0.16], 0.1, bright(flower));
    brush.bead('leaf', [x - 0.32 + flower * 0.21, y - 0.66, z + 0.18], 0.08, GREEN);
  }
}

function inside(detail: Detail): Part {
  const brush = insideBrush(detail);
  const { part } = brush;
  const { front, back } = plan;
  rooms(
    part,
    ride,
    {
      floor: {
        material: 'wood',
        colour: (_x, _y, z) => (Math.floor(z / 0.5) % 2 ? '#a9764a' : '#9a683e'),
      },
      ceiling: { material: 'wood', colour: '#8a6644' },
      walls: {
        material: 'matte',
        colour: (_x, y) => (y < 0.9 ? '#c98a72' : '#e2c795'),
      },
      bed: '#7a5232',
    },
    detail,
  );
  // Striped wallpaper with stars, a skirting board and a rail.
  const wall = (from: Flat, to: Flat, turn: number) => {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const own = brush.fresh();
    own.part.box('gloss', [long, 0.28, 0.06], { at: [0, 0.14, 0.03], colour: CREAM });
    own.part.box('gloss', [long, 0.1, 0.07], { at: [0, 0.95, 0.03], colour: CREAM });
    const count = Math.round(long / 0.8);
    for (const stripe of upTo(detail === 2 ? 0 : count)) {
      const x = ((stripe + 0.5) / count - 0.5) * long;
      own.part.box('matte', [0.34, 3.1, 0.012], { at: [x, 2.55, 0.008], colour: '#d3a878' });
      if (detail > 0) continue;
      for (const row of upTo(3)) {
        own.cut('matte', star(5, 0.09, 0.04), 0.02, [x + 0.4, 1.5 + row * 0.95, 0], '#f7ecc8');
      }
    }
    brush.put(own, [(from[0] + to[0]) / 2, 0, (from[1] + to[1]) / 2], turn);
  };
  const [b, f] = [back + 0.22, front - 0.22];
  wall([-8.2, b], [8.2, b], 0);
  wall([8.19, b], [8.19, f], -HALF);
  wall([-8.19, b], [-8.19, f], HALF);
  wall([-5.5, f], [5.5, f], Math.PI);
  for (const x of [-6.6, -3.3, 0, 3.3, 6.6]) {
    brush.box('wood', [x, 4.08, (b + f) / 2], [0.24, 0.24, f - b], '#6f4c30');
  }
  // Round windows show the night.
  for (const x of [-7.1, 1.5, 7.1]) {
    brush.can('matte', [x, 2.9, b + 0.03], [0.62, 0.62, 0.06], '#2b3f78', [HALF, 0, 0]);
    brush.hoop('gloss', [x, 2.9, b + 0.07], [0.64, 0.08], CREAM);
    brush.box('gloss', [x, 2.9, b + 0.08], [1.24, 0.05, 0.04], CREAM);
    brush.box('gloss', [x, 2.9, b + 0.08], [0.05, 1.24, 0.04], CREAM);
    brush.ball('glow', [x + 0.24, 3.12, b + 0.06], [0.13, 0.13, 0.03], '#fff3c4');
  }

  // Jack's own box.
  const box = brush.fresh();
  for (const turn of [0, HALF, Math.PI, -HALF]) {
    const face = brush.fresh();
    face.box('gloss', [0, 0.57, 0.62], [1.3, 1.14, 0.08], YELLOW);
    face.box('gloss', [0, 1.1, 0.64], [1.34, 0.12, 0.1], RED);
    face.box('gloss', [0, 0.08, 0.64], [1.34, 0.14, 0.1], RED);
    face.cut('gloss', star(5, 0.36, 0.16), 0.03, [0, 0.6, 0.655], RED);
    box.put(face, [0, 0, 0], turn);
  }
  brush.put(box, [4.1, 0.03, 0.75]);

  // A rug and a tablecloth for the bears.
  brush.can(
    'cloth',
    [4.3, 0.045, -4.7],
    [2.1, 2.1, 0.03],
    '#7a9ad0',
    undefined,
    pick(detail, 40, 20, 8),
  );
  brush.can(
    'cloth',
    [4.3, 0.06, -4.7],
    [1.8, 1.8, 0.03],
    '#f3e2c0',
    undefined,
    pick(detail, 40, 20, 8),
  );
  brush.can('gloss', [4.4, 0.62, -4.5], [0.72, 0.6, 0.08], CREAM);
  brush.can('cloth', [4.4, 0.52, -4.5], [0.74, 0.86, 0.24], '#f2f6f8');
  brush.can('wood', [4.4, 0.24, -4.5], [0.12, 0.3, 0.44], '#9a683e');
  for (const [index, [x, , z]] of circle(4, 0.46, 0, 0.5).entries()) {
    const at: Point = [4.4 + x, 0.66, -4.5 + z];
    if (index === 3) {
      brush.can('matte', [at[0], 0.74, at[2]], [0.17, 0.17, 0.16], '#8a4a2c');
      brush.can('gloss', [at[0], 0.84, at[2]], [0.18, 0.17, 0.05], '#f7c6d4');
      brush.bead('gloss', [at[0], 0.9, at[2]], 0.045, RED);
      continue;
    }
    brush.can('gloss', [at[0], 0.67, at[2]], [0.13, 0.08, 0.02], '#cfe3f2');
    brush.turned(
      'gloss',
      at,
      [
        [0.04, 0.02],
        [0.075, 0.08],
        [0.08, 0.15],
        [0.065, 0.14],
        [0, 0.1],
      ],
      '#cfe3f2',
    );
  }
  for (const [x, z, turn] of [
    [3, -4.6, 0.9],
    [4.3, -5.6, 0],
    [5.6, -4.6, -0.9],
  ] as const) {
    const seat = brush.fresh();
    seat.box('gloss', [0, 0.36, 0], [0.62, 0.1, 0.56], RED);
    for (const sx of [-0.24, 0.24]) {
      for (const sz of [-0.2, 0.2]) seat.box('gloss', [sx, 0.17, sz], [0.08, 0.32, 0.08], RED);
      seat.box('gloss', [sx, 0.72, -0.26], [0.07, 0.75, 0.06], RED);
    }
    seat.box('gloss', [0, 0.98, -0.26], [0.6, 0.18, 0.06], YELLOW);
    seat.box('gloss', [0, 0.7, -0.26], [0.5, 0.1, 0.05], YELLOW);
    brush.put(seat, [x, 0.03, z], turn);
  }
  // Shelves of books and a pile of blocks behind the party.
  const books = (x: number, y: number, z: number, count: number) => {
    for (const index of upTo(count)) {
      const tall = 0.55 + ((index * 5) % 4) * 0.08;
      brush.box(
        'cloth',
        [x + index * 0.17, y + tall / 2, z],
        [0.14, tall, 0.42],
        bright(index * 3 + 1),
      );
      brush.box(
        'gold',
        [x + index * 0.17, y + tall * 0.75, z + 0.215],
        [0.13, 0.03, 0.01],
        PAINT.gold,
      );
    }
  };
  for (const [x, wide] of [
    [4.3, 3],
    [-4.3, 3],
  ] as const) {
    brush.box('wood', [x, 1.95, b + 0.28], [wide, 0.09, 0.5], '#8a5c34');
    books(x - wide / 2 + 0.2, 2, b + 0.3, 8);
    standing(brush, [x + 0.75, 2, b + 0.32], 0, 0.85, x > 0 ? SOLDIER : { ...JACK, skirt: true });
  }
  block(brush, [6.4, 0.03, -6.0], 0.8, GREEN, 'B', 0.4);
  block(brush, [7.4, 0.03, -6.1], 0.8, RED, 'A', -0.2);
  block(brush, [6.9, 0.83, -6.05], 0.75, BLUE, 'C', 0.2);
  block(brush, [7.6, 0.03, 0.9], 0.6, PURPLE, 'T', 0.2);

  // A fort made of blocks for the tin soldiers, with their drum.
  for (const [x, high, colour] of [
    [-1.8, 3, RED],
    [-0.6, 2, YELLOW],
    [0.6, 2, BLUE],
    [1.8, 3, GREEN],
  ] as const) {
    for (const row of upTo(high)) {
      brush.box(
        'gloss',
        [x, 0.33 + row * 0.6, -6.1],
        [1.16, 0.58, 0.7],
        row % 2 ? CREAM : colour,
        undefined,
        0,
        0.06,
      );
    }
    if (high === 3) {
      brush.can('gloss', [x, 2.35, -6.1], [0, 0.72, 0.9], RED, [0, Math.PI / 4, 0], 4);
    } else {
      for (const tooth of [-0.36, 0.36]) {
        brush.box('gloss', [x + tooth, 1.4, -6.1], [0.34, 0.34, 0.6], colour);
      }
    }
  }
  // The railway that the train runs round, with a tunnel made of books and a small station.
  for (const radius of [0.88, 1.12]) {
    brush.hoop('metal', [0, 0.06, 0.62], [radius, 0.018], '#8d95a3', [HALF, 0, 0]);
  }
  for (const [x, , z] of circle(pick(detail, 26, 14, 0), 1)) {
    brush.box('wood', [x, 0.045, 0.62 + z], [0.09, 0.025, 0.36], '#6f4c30', [
      0,
      Math.atan2(x, z) + HALF,
      0,
    ]);
  }
  pencil(brush, [0, 0.03, 0.62], [0.09, 1.3], YELLOW);
  for (const index of upTo(5)) {
    const [x, , z] = circle(5, 0.42)[index] as Point;
    brush.can('leaf', [x, 0.25, 0.62 + z], [0, 0.16, 0.42], '#4f9a4a', undefined, 8);
  }

  // The musical box: a round stage with a mirror and curtains.
  brush.can('gloss', [-4.2, 0.45, -4.7], [1.15, 1.25, 0.84], '#d88ab0');
  for (const y of [0.1, 0.88]) {
    brush.can('gold', [-4.2, y, -4.7], [1.2, 1.24, 0.09], PAINT.gold);
  }
  for (const [x, y, z] of circle(12, 1.24, 0.48)) {
    brush.bead('glow', [-4.2 + x, y, -4.7 + z], 0.055, '#ffe9a8');
  }
  brush.box('gloss', [-4.2, 1.9, -5.95], [2.5, 2.1, 0.12], '#d88ab0');
  brush.box('mirror', [-4.2, 1.9, -5.88], [2.1, 1.7, 0.04], '#e4eef8');
  for (const side of [-1, 1]) {
    for (const fold of upTo(4)) {
      brush.can(
        'cloth',
        [-4.2 + side * (0.78 + fold * 0.13), 1.95, -5.8],
        [0.07, 0.1, 1.85],
        fold % 2 ? '#a83a6a' : '#c04a7e',
        undefined,
        7,
      );
    }
  }
  brush.box('gold', [-4.2, 2.95, -5.86], [2.6, 0.12, 0.2], PAINT.gold);

  // Round the rocking horse: a dolls' pram, crayons, cotton reels and a giant button.
  crayons(brush, [-3.0, 0.03, 1.4]);
  for (const [x, z, size, colour] of [
    [-5.2, 1.5, 0.42, BLUE],
    [-7.6, -5.9, 0.6, RED],
    [-6.5, -6.2, 0.5, GREEN],
    [2.9, 1.4, 0.36, PURPLE],
  ] as const) {
    const own = brush.fresh();
    for (const y of [0.06, 0.94]) own.can('wood', [0, y, 0], [0.5, 0.5, 0.12], '#d9ab6c');
    own.can('cloth', [0, 0.5, 0], [0.4, 0.4, 0.78], colour);
    for (const row of upTo(pick(detail, 6, 3, 0))) {
      own.part.add('cloth', own.ringOf(0.4, 0.035, 18), {
        at: [0, 0.2 + row * 0.12, 0],
        turn: [HALF, 0, 0],
        colour,
        vary: 0.1,
      });
    }
    brush.put(own, [x, 0.03, z], 0, size * 1.7);
  }
  for (const [x, z, colour] of [
    [-7.4, 0.9, BLUE],
    [-7.7, -1.0, YELLOW],
    [7.5, -3.6, RED],
  ] as const) {
    brush.can('gloss', [x, 0.29, z], [0.34, 0.34, 0.08], colour, [HALF - 0.3, 0.6, 0]);
    brush.hoop('gloss', [x, 0.3, z + 0.05], [0.3, 0.035], colour, [-0.3, 0.6, 0]);
  }
  // Paper chains hang across the attic.
  for (const [z, from, to] of [
    [-2.6, -6.6, 6.6],
    [0.2, -6.6, -2.4],
    [0.2, 2.4, 6.6],
  ] as const) {
    const count = pick(detail, Math.round((to - from) / 0.42), Math.round((to - from) / 0.8), 0);
    for (const link of upTo(count)) {
      const share = (link + 0.5) / count;
      const drop = 0.7 * (1 - (((share * (to - from)) % 3.3) / 1.65 - 1) ** 2);
      part.add('cloth', new Brush(detail).ringOf(0.16, 0.035, 9), {
        at: [from + (to - from) * share, 3.85 - drop, z],
        turn: [0, link % 2 ? 0 : HALF, 0],
        colour: bright(link),
      });
    }
  }
  return lightUp(part, LAMPS, AMBIENT);
}

function crayons(brush: Brush, [x, y, z]: Point): void {
  brush.box('matte', [x, y + 0.5, z], [1.2, 1, 0.36], YELLOW);
  brush.box('matte', [x, y + 0.55, z - 0.185], [1.0, 0.4, 0.02], GREEN);
  for (const index of upTo(6)) {
    const at = x - 0.48 + index * 0.19;
    const tall = 1.05 + (index % 3) * 0.12;
    brush.can('matte', [at, y + tall - 0.1, z], [0.08, 0.08, 0.5], bright(index), undefined, 9);
    brush.cone('matte', [at, y + tall + 0.24, z], [0.07, 0.2], bright(index));
  }
}

function top(brush: Brush, one: string, two: string): void {
  brush.turned(
    'gloss',
    [0, 0, 0],
    [
      [0, 0],
      [0.05, 0.1],
      [0.42, 0.42],
      [0.5, 0.56],
      [0.42, 0.68],
      [0.1, 0.84],
      [0.05, 0.95],
      [0.05, 1.12],
      [0, 1.16],
    ],
    (_x, y) => (y > 0.5 && y < 0.62 ? CREAM : y > 0.8 ? PAINT.gold : y > 0.6 ? one : two),
  );
  for (const [index, [x, , z]] of circle(6, 0.34).entries()) {
    brush.bead('gloss', [x, 0.745, z], 0.05, bright(index));
  }
  brush.ball('gloss', [0, 1.2, 0], 0.08, RED);
}

/** An engine and two trucks on a circle one metre in radius, about the origin. */
function train(brush: Brush): void {
  const on = (angle: number, paint: (own: Brush) => void) => {
    const own = brush.fresh();
    paint(own);
    for (const side of [-1, 1]) {
      for (const z of [-0.13, 0.13]) {
        own.can('gloss', [side * 0.12, 0.08, z], [0.07, 0.07, 0.03], '#33323a', [0, 0, HALF], 10);
      }
    }
    brush.put(own, [Math.sin(angle), 0, Math.cos(angle)], angle + HALF);
  };
  on(0, (own) => {
    own.box('gloss', [0, 0.14, 0], [0.24, 0.08, 0.5], RED);
    own.can('gloss', [0, 0.28, 0.08], [0.1, 0.1, 0.34], BLUE, [HALF, 0, 0]);
    own.box('gloss', [0, 0.33, -0.15], [0.24, 0.32, 0.2], BLUE);
    own.box('gloss', [0, 0.5, -0.15], [0.3, 0.04, 0.27], RED);
    own.can('gold', [0, 0.43, 0.18], [0.05, 0.03, 0.14], PAINT.gold);
    own.ball('gold', [0, 0.39, 0.03], 0.045, PAINT.gold);
  });
  for (const [index, angle] of [-0.62, -1.2].entries()) {
    on(angle, (own) => {
      own.box('gloss', [0, 0.22, 0], [0.26, 0.18, 0.42], index ? GREEN : YELLOW);
      for (const load of upTo(4)) {
        own.bead(
          'gloss',
          [(load % 2) * 0.12 - 0.06, 0.34, load * 0.09 - 0.13],
          0.075,
          bright(load + index),
        );
      }
    });
  }
}

/** A rocking horse that faces +Z, whose rockers touch the ground at the origin. */
function rockingHorse(brush: Brush): void {
  const dapple = (x: number, y: number, z: number) =>
    Math.sin(x * 17) * Math.sin(y * 15) * Math.sin(z * 13) > 0.28 ? '#b9b2ae' : '#f3ece0';
  brush.form(
    'gloss',
    blend(
      0.06,
      egg([0, 1.0, 0], [0.24, 0.26, 0.5]),
      limb([0, 1.1, 0.34], [0, 1.62, 0.6], 0.19, 0.12),
      limb([0, 1.66, 0.62], [0, 1.5, 0.95], 0.13, 0.085),
      mirrored(limb([0.14, 0.9, 0.34], [0.2, 0.26, 0.62], 0.09, 0.055)),
      mirrored(limb([0.14, 0.9, -0.34], [0.2, 0.26, -0.6], 0.1, 0.055)),
    ),
    [-0.35, 0.15, -0.75],
    [0.35, 1.9, 1.12],
    0.06,
    dapple,
  );
  for (const side of [-1, 1]) {
    brush.hose(
      'gloss',
      upTo(9).map((step): Point => {
        const share = step / 8 - 0.5;
        return [side * 0.24, 0.05 + share * share * 1.35, share * 2.3];
      }),
      0.055,
      RED,
    );
    brush.cone('gloss', [side * 0.07, 1.84, 0.57], [0.045, 0.16], '#f3ece0');
    brush.bead('gloss', [side * 0.115, 1.65, 0.74], 0.03, '#1c1512');
    brush.rod('gold', [side * 0.1, 1.5, 0.86], [side * 0.14, 1.3, 0.28], 0.015, PAINT.gold);
    brush.box('metal', [side * 0.3, 0.72, 0.03], [0.03, 0.12, 0.14], '#c9ccd4');
  }
  for (const z of [-0.6, 0.62]) {
    brush.rod('gloss', [-0.24, 0.24, z], [0.24, 0.24, z], 0.04, YELLOW);
  }
  brush.ball('cloth', [0, 1.2, -0.02], [0.27, 0.12, 0.3], RED);
  brush.box('gold', [0, 1.02, 0.02], [0.51, 0.08, 0.1], PAINT.gold);
  for (const lock of upTo(6)) {
    brush.ball(
      'cloth',
      [0, 1.8 - lock * 0.1, 0.5 - lock * 0.055],
      [0.06, 0.1, 0.12],
      lock % 2 ? '#e0a83c' : '#f2c25a',
    );
  }
  brush.hose(
    'cloth',
    [
      [0, 1.14, -0.45],
      [0, 1.22, -0.68],
      [0, 0.95, -0.82],
      [0, 0.62, -0.78],
    ],
    0.08,
    '#f2c25a',
  );
}

function build(detail: Detail): Parts {
  const brush = new Brush(detail);
  const make = (paint: (own: Brush) => void) => brush.make(paint);
  const leaf = (side: 1 | -1) =>
    make((own) => {
      own.box('gloss', [side * 0.485, 1.33, 0], [0.96, 2.6, 0.09], side > 0 ? BLUE : GREEN);
      for (const face of [-1, 1]) {
        for (const y of [0.7, 1.95]) {
          own.box('gloss', [side * 0.485, y, face * 0.045], [0.68, 0.95, 0.03], YELLOW);
        }
        own.cut(
          'gloss',
          star(5, 0.27, 0.12),
          0.03,
          [side * 0.485, 1.95, face > 0 ? 0.06 : -0.09],
          RED,
        );
        own.bead('gold', [side * 0.86, 1.3, face * 0.09], 0.055, PAINT.gold);
      }
    });
  const bearOf = (fur: string, pale: string, bow: string) =>
    make((own) => {
      const small = own.fresh();
      teddy(small, fur, pale, bow);
      own.part.join(small.part, { size: 1.1 });
    });
  return {
    static: outside(detail),
    inside: inside(detail),
    car: tinCar(detail),
    'door-left': leaf(1),
    'door-right': leaf(-1),
    ...litActors(
      ride,
      {
        jack: [
          make((own) => {
            const coil = own.fresh();
            spring(coil, [0.24, 1.1], 5, 0.035, '#c9ccd4');
            own.part.join(coil.part, { at: [0, -0.75, 0] });
            const body = own.fresh();
            jackDoll(body, 1.35);
            own.part.join(body.part, { at: [0, 0.62, 0] });
          }),
          [4.4, 1.2, 0.75],
        ],
        lid: make((own) => {
          own.box('gloss', [0, 0, 0.65], [1.36, 0.1, 1.34], RED);
          own.cut('gloss', star(5, 0.42, 0.19), 0.03, [0, 0.05, 0.65], YELLOW, [-HALF, 0, 0]);
        }),
        teddy: bearOf('#b98048', '#ecd0a0', RED),
        'teddy-pink': bearOf('#e59ab4', '#fbe2ea', BLUE),
        'teddy-blue': bearOf('#7fa8d8', '#e2edf8', YELLOW),
        teapot: make((own) => {
          own.ball('gloss', [0, 0, 0], [0.2, 0.17, 0.2], '#cfe3f2');
          own.can('gloss', [0, 0.16, 0], [0.09, 0.12, 0.04], BLUE);
          own.bead('gold', [0, 0.21, 0], 0.035, PAINT.gold);
          own.hose(
            'gloss',
            [
              [0, -0.04, 0.16],
              [0, 0.02, 0.3],
              [0, 0.14, 0.36],
            ],
            0.04,
            '#cfe3f2',
          );
          own.hoop('gloss', [0, 0.01, -0.22], [0.1, 0.025], BLUE, [0, HALF, 0]);
          for (const [x, , z] of circle(6, 0.198)) own.bead('gloss', [x, 0.02, z], 0.028, RED);
        }),
        drummer: figure(
          detail,
          1.3,
          { ...SOLDIER, coat: BLUE, legs: '#f3ece0', hatColour: RED },
          [
            [-0.17, 0.42, 0.24],
            [0.17, 0.42, 0.24],
          ],
          (own) => {
            own.can('gloss', [0, 0.3, 0.27], [0.15, 0.15, 0.17], RED);
            for (const y of [0.22, 0.385]) {
              own.can('gold', [0, y, 0.27], [0.16, 0.16, 0.025], PAINT.gold);
            }
            own.can('gloss', [0, 0.395, 0.27], [0.145, 0.145, 0.02], CREAM);
            for (const side of [-1, 1]) {
              own.rod(
                'wood',
                [side * 0.17, 0.42, 0.24],
                [side * 0.04, 0.45, 0.36],
                0.012,
                '#8a5c34',
              );
            }
          },
        ),
        soldier: figure(detail, 1.35, SOLDIER, [null, [0.2, 0.36, 0.1]], (own) => {
          own.rod('wood', [0.2, 0.3, 0.12], [0.23, 0.98, 0.02], 0.02, '#8a5c34');
          for (const side of [-1, 1]) {
            own.box('gold', [side * 0.15, 0.565, 0], [0.09, 0.025, 0.11], PAINT.gold);
          }
        }),
        salute: [
          make((own) => {
            const limbs = own.fresh();
            arm(limbs, [-0.03, -0.2, 0.05], [-0.01, 0, 0], SOLDIER);
            own.part.join(limbs.part, { size: 1.35 });
          }),
          [0, 0.7, -4.4],
        ],
        train: make(train),
        dancer: make((own) => {
          const look: Look = {
            skin: '#8a5a3c',
            coat: '#f3a8c8',
            trim: '#fff0f6',
            legs: '#fbe8f0',
            boots: '#f07aa8',
            hair: '#2a1a14',
          };
          const small = own.fresh();
          doll(small, look, [
            [-0.13, 1.0, 0.02],
            [0.13, 1.0, 0.02],
          ]);
          for (const [index, [x, , z]] of circle(14, 0.22).entries()) {
            small.ball(
              'cloth',
              [x, 0.31 + (index % 2) * 0.02, z],
              [0.075, 0.02, 0.12],
              index % 2 ? '#fbd6e6' : '#f3a8c8',
              [0, Math.atan2(x, z), 0],
            );
          }
          small.ball('matte', [0, 0.96, -0.04], 0.07, look.hair as string);
          small.can('gold', [0, 0.9, 0.02], [0.13, 0.15, 0.03], PAINT.gold);
          own.part.join(small.part, { size: 1.3 });
        }),
        top: make((own) => top(own, RED, BLUE)),
        'top-green': make((own) => top(own, GREEN, YELLOW)),
        horse: make(rockingHorse),
        plane: make((own) => {
          // It flies round a wire, half a metre out from the middle.
          const own2 = own.fresh();
          own2.turned(
            'gloss',
            [0, 0, 0],
            [
              [0, -0.45],
              [0.06, -0.4],
              [0.13, 0.05],
              [0.13, 0.26],
              [0.05, 0.36],
              [0, 0.37],
            ],
            RED,
            [HALF, 0, 0],
          );
          for (const y of [-0.06, 0.24]) {
            own2.box('gloss', [0, y, 0.12], [1.15, 0.03, 0.24], YELLOW);
          }
          for (const side of [-1, 1])
            own2.rod('wood', [side * 0.42, -0.06, 0.12], [side * 0.42, 0.24, 0.12], 0.015, CREAM);
          own2.box('gloss', [0, 0.02, -0.4], [0.42, 0.025, 0.14], YELLOW);
          own2.cut(
            'gloss',
            outline([
              [0, 0],
              [0.16, 0],
              [0.13, 0.2],
              [0.04, 0.2],
            ]),
            0.025,
            [0.012, 0.03, -0.48],
            BLUE,
            [0, -HALF, 0],
          );
          own2.box('wood', [0, 0, 0.39], [0.44, 0.05, 0.02], '#8a5c34', [0, 0, 0.6]);
          own2.ball('matte', [0, 0.15, 0], 0.08, '#b98048');
          own.put(own2, [0.75, 0, 0]);
          own.rod('metal', [0, 0.55, 0], [0.75, 0.13, 0], 0.008, '#55535e');
        }),
      },
      LAMPS,
      AMBIENT,
    ),
  };
}

export default { build, shading: 0.55 } satisfies ModelSource;
