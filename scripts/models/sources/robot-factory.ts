import { Brush, HALF, TAU, circle, curved, outline, upTo } from '../kit/brush.ts';
import type { Flat, Point } from '../kit/brush.ts';
import {
  insideBrush,
  litActors,
  nameBoard,
  outerWalls,
  planOf,
  rooms,
  station,
} from '../kit/dark.ts';
import { PAINT, barrel } from '../kit/fairground.ts';
import { figure } from '../kit/folk.ts';
import type { Look } from '../kit/folk.ts';
import { pick } from '../kit/part.ts';
import type { Detail, ModelSource, Part, Parts } from '../kit/part.ts';
import { definitionFor, lightUp } from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';

const ride = definitionFor('robot-factory', 'dark-ride');
const plan = planOf(ride);

const STEEL = '#b9c3cc';
const DARK = '#59646f';
const TEAL = '#3f9aa8';
const ORANGE = '#f08a34';
const YELLOW = '#f6c437';
const RED = '#e0503f';
const GREEN = '#6cb85a';
const CREAM = '#f6eeda';
const COPPER = '#c9774a';
const CYAN = '#8ff0ff';
const JET = '#22262e';

const LAMPS: readonly Lamp[] = [
  { at: [6.4, 4, 2.4], colour: '#fff0d0', reach: 4.6, power: 1.2 },
  { at: [4.8, 2, 0.6], colour: '#ffc070', reach: 3, power: 0.9 },
  { at: [6.2, 3.8, -2.8], colour: '#ff9a6a', reach: 4, power: 1.1 },
  { at: [3.6, 4.2, -5.2], colour: '#fff0f8', reach: 4.6, power: 1.4 },
  { at: [-0.8, 4, -1.6], colour: '#8fe8ff', reach: 5, power: 1.3 },
  { at: [1.8, 1, -1.4], colour: '#7fd0ff', reach: 3.4, power: 0.8 },
  { at: [-6.2, 4, -3.4], colour: '#ff9ae0', reach: 4.8, power: 1.4 },
  { at: [-8.6, 3, -6.6], colour: '#8f9aff', reach: 4, power: 1 },
  { at: [-4.6, 4, 1.6], colour: '#fff0d0', reach: 4.8, power: 1.2 },
  { at: [-8.6, 3.6, 1], colour: '#8fe8ff', reach: 3.6, power: 0.7 },
  { at: [8.8, 3.6, -7], colour: '#8fe8ff', reach: 4, power: 0.8 },
];
const AMBIENT = '#929cab';

interface Kind {
  readonly shell: string;
  readonly trim: string;
  readonly eye?: string;
  /** What sits on its head. */
  readonly top?: 'aerial' | 'funnel' | 'bulb' | 'bolts';
  readonly mouth?: 'smile' | 'grille';
}

/** A robot 1.5 m tall that stands on the origin and faces +Z. Its arms bend forwards. */
function robot(
  brush: Brush,
  { shell, trim, eye = CYAN, top = 'aerial', mouth = 'smile' }: Kind,
  hands: readonly (Point | null)[] = [
    [-0.42, 0.62, 0.2],
    [0.42, 0.62, 0.2],
  ],
  hasLegs = true,
): void {
  if (hasLegs) {
    for (const side of [-1, 1]) {
      brush.box('gloss', [side * 0.15, 0.07, 0.04], [0.21, 0.14, 0.32], trim, undefined, 0, 0.04);
      brush.can('metal', [side * 0.15, 0.27, 0], [0.055, 0.055, 0.3], DARK);
      for (const y of [0.2, 0.27, 0.34]) {
        brush.can('metal', [side * 0.15, y, 0], [0.075, 0.075, 0.03], STEEL, undefined, 10);
      }
    }
  }
  brush.can('metal', [0, 0.44, 0], [0.24, 0.16, 0.09], DARK);
  brush.box('gloss', [0, 0.73, 0], [0.56, 0.5, 0.4], shell, undefined, 0, 0.1);
  brush.box('metal', [0, 0.75, 0.2], [0.34, 0.26, 0.03], DARK);
  for (const [index, colour] of [RED, YELLOW, GREEN].entries()) {
    brush.bead('glow', [-0.1 + index * 0.1, 0.81, 0.22], 0.032, colour);
  }
  brush.can('gloss', [0, 0.7, 0.215], [0.055, 0.055, 0.02], CREAM, [HALF, 0, 0]);
  brush.can('metal', [0, 1.01, 0], [0.1, 0.12, 0.1], DARK);
  brush.box('gloss', [0, 1.24, 0], [0.5, 0.38, 0.38], shell, undefined, 0, 0.09);
  brush.box('gloss', [0, 1.25, 0.185], [0.4, 0.26, 0.03], JET, undefined, 0, 0.01);
  for (const side of [-1, 1]) {
    brush.ball('glow', [side * 0.1, 1.29, 0.2], [0.055, 0.06, 0.02], eye);
    brush.can('metal', [side * 0.27, 1.24, 0], [0.075, 0.075, 0.07], trim, [0, 0, HALF]);
  }
  if (mouth === 'smile') {
    brush.twig(
      'glow',
      [
        [-0.09, 1.19, 0.205],
        [0, 1.155, 0.207],
        [0.09, 1.19, 0.205],
      ],
      0.013,
      eye,
    );
  } else {
    for (const x of upTo(5)) {
      brush.box('glow', [-0.08 + x * 0.04, 1.175, 0.204], [0.018, 0.05, 0.01], eye);
    }
  }
  if (top === 'aerial') {
    brush.rod('metal', [0, 1.42, 0], [0, 1.62, 0], 0.015, STEEL);
    brush.bead('glow', [0, 1.64, 0], 0.045, RED);
  } else if (top === 'funnel') {
    brush.can('metal', [0, 1.51, 0], [0.03, 0.16, 0.18], trim);
    brush.can('metal', [0, 1.63, 0], [0.03, 0.03, 0.1], trim);
  } else if (top === 'bulb') {
    brush.can('metal', [0, 1.45, 0], [0.07, 0.08, 0.05], DARK);
    brush.ball('glow', [0, 1.54, 0], [0.08, 0.1, 0.08], '#ffe89a');
  } else {
    for (const side of [-1, 1]) {
      brush.can('metal', [side * 0.14, 1.46, 0], [0.04, 0.04, 0.07], trim, undefined, 6);
    }
  }
  hands.forEach((hand, index) => {
    if (hand) robotArm(brush, [index === 0 ? -0.33 : 0.33, 0.9, 0], hand, trim);
  });
}

/** An arm like a ribbed hose, with a claw. */
function robotArm(brush: Brush, from: Point, hand: Point, trim: string): void {
  const side = Math.sign(from[0]) || 1;
  const elbow: Point = [
    (from[0] + hand[0]) / 2 + side * 0.09,
    (from[1] + hand[1]) / 2 - 0.06,
    (from[2] + hand[2]) / 2 - 0.03,
  ];
  brush.ball('gloss', from, 0.085, trim);
  brush.twig('metal', [from, elbow, hand], 0.045, DARK);
  brush.bead('metal', elbow, 0.065, STEEL);
  brush.can('gloss', hand, [0.07, 0.06, 0.08], trim, [HALF, 0, 0], 9);
  for (const grip of [-1, 1]) {
    brush.box(
      'metal',
      [hand[0] + grip * 0.045, hand[1], hand[2] + 0.09],
      [0.025, 0.06, 0.12],
      STEEL,
      [0, grip * -0.25, 0],
    );
  }
}

/** A gear wheel round the origin that faces +Z. */
function gear(brush: Brush, radius: number, teeth: number, thick: number, colour: string): void {
  const points: Flat[] = upTo(teeth * 4).map((step) => {
    const angle = ((step - 0.5) / (teeth * 4)) * TAU;
    const out = step % 4 < 2 ? radius : radius * 0.82;
    return [Math.sin(angle) * out, Math.cos(angle) * out];
  });
  brush.cut('metal', outline(points), thick, [0, 0, -thick / 2], colour);
  brush.can('metal', [0, 0, 0], [radius * 0.55, radius * 0.55, thick * 1.3], DARK, [HALF, 0, 0]);
  brush.can('gold', [0, 0, 0], [radius * 0.2, radius * 0.2, thick * 1.7], PAINT.brass, [
    HALF,
    0,
    0,
  ]);
  if (!brush.isNear) return;
  for (const [x, , y] of circle(5, radius * 0.38)) {
    brush.can(
      'metal',
      [x, y, 0],
      [radius * 0.075, radius * 0.075, thick * 1.5],
      STEEL,
      [HALF, 0, 0],
      6,
    );
  }
}

/** Slanted warning stripes along a bar that runs along X and faces +Z. */
function hazard(brush: Brush, [x, y, z]: Point, [long, high]: Flat, turn = 0, thick = 0.05): void {
  const own = brush.fresh();
  own.box('gloss', [0, 0, 0], [long, high, thick], YELLOW);
  const count = Math.floor(long / (high * 1.5));
  if (brush.isNear) {
    for (const stripe of upTo(count)) {
      const at = ((stripe + 0.5) / count - 0.5) * long;
      own.cut(
        'gloss',
        outline([
          [-high * 0.6, -high / 2],
          [-high * 0.05, -high / 2],
          [high * 0.6, high / 2],
          [high * 0.05, high / 2],
        ]),
        0.012,
        [at, 0, thick / 2],
        JET,
      );
    }
  }
  brush.put(own, [x, y, z], turn);
}

/** A pipe with collars where it bends. */
function pipe(brush: Brush, points: readonly Point[], radius: number, colour: string): void {
  for (const index of upTo(points.length - 1)) {
    brush.rod('metal', points[index] as Point, points[index + 1] as Point, radius, colour);
  }
  if (!brush.isNear) return;
  for (const at of points) brush.ball('metal', at, radius * 1.25, colour);
}

function outside(detail: Detail): Part {
  const brush = new Brush(detail);
  const { part } = brush;
  const { side, front, back, doors, half } = plan;
  station(part, ride, plan, { ground: '#a9b0b4', boards: '#8f9aa3', rail: '#6b7480' }, detail);
  const high = 5.6;
  const middle = (front + back) / 2;
  outerWalls(
    part,
    plan,
    { high, material: 'gloss', colour: (_x, y) => (y < 1.1 ? '#357f8c' : TEAL) },
    detail,
  );
  part.box('metal', [side * 2, 0.16, front - back], { at: [0, high - 0.06, middle], colour: DARK });
  // Steel panels, with a frame, rivets and round windows on every side.
  const faces: readonly [Point, number, number][] = [
    [[0, 0, front], 0, side * 2],
    [[0, 0, back], Math.PI, side * 2],
    [[side, 0, middle], HALF, front - back],
    [[-side, 0, middle], -HALF, front - back],
  ];
  faces.forEach(([at, yaw, long], face) => {
    const own = brush.fresh();
    const count = Math.round(long / 2.5);
    for (const post of upTo(count + 1)) {
      const x = (post / count - 0.5) * long;
      if (face === 0 && doors.some((door) => Math.abs(door - x) < 1.2)) continue;
      own.box('metal', [x, high / 2, 0.05], [0.18, high, 0.12], STEEL);
      for (const row of upTo(pick(detail, 9, 0, 0))) {
        own.can('metal', [x, 0.4 + row * 0.6, 0.12], [0.03, 0.045, 0.03], DARK, [HALF, 0, 0], 6);
      }
    }
    own.box('metal', [0, high - 0.05, 0.12], [long + 0.4, 0.3, 0.4], STEEL);
    own.box('metal', [0, 3.35, 0.06], [long, 0.14, 0.12], STEEL);
    if (face === 0) {
      hazard(own, [0, 0.5, 0.07], [13.6, 0.42]);
    } else {
      hazard(own, [0, 0.5, 0.07], [long, 0.42]);
      const windows = Math.round(long / 2.5);
      for (const window of upTo(windows)) {
        const x = ((window + 0.5) / windows - 0.5) * long;
        own.can('metal', [x, 2.1, 0.03], [0.68, 0.68, 0.14], ORANGE, [HALF, 0, 0]);
        own.can('bulb', [x, 2.1, 0.06], [0.52, 0.52, 0.14], '#ffe6a8', [HALF, 0, 0]);
        own.box('metal', [x, 2.1, 0.15], [1.04, 0.06, 0.04], STEEL);
        own.box('metal', [x, 2.1, 0.15], [0.06, 1.04, 0.04], STEEL);
      }
    }
    brush.put(own, at, yaw);
  });
  // Wheels turn behind the front windows, between the doors.
  for (const [x, y, radius, colour] of [
    [-5.4, 2.1, 0.82, ORANGE],
    [-4.05, 2.55, 0.62, COPPER],
    [-2.75, 1.9, 0.78, YELLOW],
    [5.4, 2.1, 0.82, ORANGE],
    [4.05, 2.55, 0.62, COPPER],
    [2.75, 1.9, 0.78, YELLOW],
  ] as const) {
    const wheel = brush.fresh();
    gear(wheel, radius, 12, 0.14, colour);
    brush.put(wheel, [x, y, front + 0.16]);
  }
  for (const [index, x] of [-1.15, 0, 1.15].entries()) {
    brush.box('metal', [x, 2.05, front + 0.05], [0.98, 1.5, 0.12], STEEL, undefined, 0, 0.05);
    brush.box(
      'bulb',
      [x, 2.05, front + 0.08],
      [0.8, 1.3, 0.12],
      index === 1 ? '#a8ecff' : '#ffe6a8',
    );
    brush.box('metal', [x, 2.05, front + 0.16], [0.8, 0.05, 0.04], STEEL);
  }

  // Doorways: an arch of steel with lamps round it.
  for (const x of doors) {
    for (const end of [-1, 1]) {
      brush.box(
        'metal',
        [x + end * 1.2, 1.55, front + 0.14],
        [0.34, 3.1, 0.4],
        ORANGE,
        undefined,
        0,
        0.05,
      );
      for (const row of upTo(5)) {
        brush.bead('bulb', [x + end * 1.2, 0.5 + row * 0.55, front + 0.37], 0.075, PAINT.bulb);
      }
    }
    brush.box('metal', [x, 3.08, front + 0.14], [2.76, 0.42, 0.44], ORANGE, undefined, 0, 0.05);
    hazard(brush, [x, 3.08, front + 0.38], [2.3, 0.26]);
  }

  // The giant himself: the factory is his body, and he leans his elbows on its roof.
  const deep = front - 2.6;
  brush.box('gloss', [0, high + 0.75, deep], [9.4, 1.7, 3.6], ORANGE, undefined, 0, 0.5);
  brush.box('metal', [0, high + 0.1, deep], [9.8, 0.3, 3.9], STEEL);
  for (const end of [-1, 1]) {
    brush.ball('gloss', [end * 4.9, high + 0.95, deep], [1.25, 1.25, 1.35], YELLOW);
    brush.can('metal', [end * 4.9, high + 0.95, deep + 1.2], [0.4, 0.4, 0.4], DARK, [HALF, 0, 0]);
    // Upper arm, elbow, lower arm, and a hand that holds on to the edge above the door.
    const elbow: Point = [end * 7.9, high + 2.0, deep - 0.3];
    const wrist: Point = [end * 8.1, high + 0.95, front - 0.6];
    brush.rod('metal', [end * 5.4, high + 1.2, deep], elbow, 0.42, DARK);
    for (const ring of upTo(5)) {
      const share = 0.2 + ring * 0.16;
      brush.ball(
        'metal',
        [end * (5.4 + 2.5 * share), high + 1.2 + 0.8 * share, deep - 0.3 * share],
        [0.2, 0.56, 0.56],
        STEEL,
        [0, 0, end * 0.32],
      );
    }
    brush.ball('gloss', elbow, 0.7, YELLOW);
    brush.rod('gloss', elbow, wrist, 0.52, ORANGE);
    brush.ball('metal', wrist, [0.62, 0.5, 0.62], DARK);
    brush.box(
      'gloss',
      [end * 8.1, high + 0.5, front - 0.1],
      [1.9, 0.62, 0.9],
      YELLOW,
      undefined,
      0,
      0.16,
    );
    for (const finger of upTo(3)) {
      const x = end * 8.1 + (finger - 1) * 0.62;
      brush.box(
        'gloss',
        [x, high + 0.42, front + 0.42],
        [0.46, 0.42, 0.7],
        YELLOW,
        undefined,
        0,
        0.12,
      );
      brush.box(
        'metal',
        [x, high - 0.14, front + 0.62],
        [0.4, 0.86, 0.34],
        STEEL,
        [0.08, 0, 0],
        0,
        0.1,
      );
    }
  }
  const head = high + 1.6;
  brush.can('metal', [0, head + 0.2, deep], [1.1, 1.3, 0.7], DARK);
  for (const y of [0.05, 0.3]) brush.can('metal', [0, head + y, deep], [1.35, 1.35, 0.12], STEEL);
  brush.box('gloss', [0, head + 2.35, deep], [4.6, 3.6, 3.5], TEAL, undefined, 0, 0.55);
  brush.box('metal', [0, head + 2.55, deep + 1.72], [3.7, 2.3, 0.16], STEEL, undefined, 0, 0.07);
  brush.box('gloss', [0, head + 2.55, deep + 1.78], [3.4, 2.0, 0.14], JET, undefined, 0, 0.05);
  for (const end of [-1, 1]) {
    // Big round eyes with a bright ring, which light up at night.
    brush.can('bulb', [end * 0.86, head + 2.8, deep + 1.86], [0.56, 0.56, 0.12], '#a8f2ff', [
      HALF,
      0,
      0,
    ]);
    brush.can('gloss', [end * 0.8, head + 2.78, deep + 1.93], [0.24, 0.24, 0.05], JET, [
      HALF,
      0,
      0,
    ]);
    brush.ball('bulb', [end * 0.8 + 0.09, head + 2.88, deep + 1.96], 0.07, '#ffffff');
    brush.hoop('gold', [end * 0.86, head + 2.8, deep + 1.9], [0.6, 0.07], PAINT.brass);
    // Ears like dishes, each with a coil.
    brush.can('metal', [end * 2.45, head + 2.4, deep], [0.7, 0.55, 0.36], DARK, [
      0,
      0,
      end * -HALF,
    ]);
    brush.can('gloss', [end * 2.7, head + 2.4, deep], [0.5, 0.7, 0.3], YELLOW, [0, 0, end * -HALF]);
    brush.can('metal', [end * 3.0, head + 2.4, deep], [0.16, 0.16, 0.5], STEEL, [0, 0, HALF]);
    brush.ball('bulb', [end * 3.3, head + 2.4, deep], 0.22, '#ffd27a');
    for (const [y, z] of [
      [0.95, 1.5],
      [3.75, 1.5],
    ] as const) {
      brush.can(
        'metal',
        [end * 2.0, head + y, deep + z + 0.23],
        [0.09, 0.12, 0.08],
        STEEL,
        [HALF, 0, 0],
        8,
      );
    }
  }
  // A grin made of piano keys.
  const teeth = 9;
  for (const tooth of upTo(teeth)) {
    const u = tooth / (teeth - 1) - 0.5;
    brush.box(
      'bulb',
      [u * 1.9, head + 1.78 + u * u * 0.9, deep + 1.86],
      [0.17, 0.3, 0.07],
      '#fff2c8',
      [0, 0, u * 0.9],
    );
  }
  brush.can('metal', [0, head + 4.25, deep], [0.75, 1.0, 0.35], DARK);
  brush.can('gloss', [0, head + 4.5, deep], [0.5, 0.7, 0.3], ORANGE);
  brush.rod('metal', [0, head + 4.6, deep], [0, head + 6.1, deep], 0.09, STEEL);
  brush.ball('bulb', [0, head + 6.3, deep], 0.34, '#ff8a6a');
  for (const ring of upTo(3)) {
    brush.hoop(
      'gold',
      [0, head + 4.95 + ring * 0.38, deep],
      [0.42 - ring * 0.09, 0.05],
      PAINT.brass,
      [HALF, 0, 0],
    );
  }
  nameBoard(brush, [0, 4.35, front + 0.3], 'ROBOT FACTORY', 0.88, {
    board: '#26343f',
    letters: '#ffd46a',
    edge: '#c9774a',
  });

  // Behind him: chimneys with rings of steam, tanks and pipes.
  for (const [x, z, tall, radius] of [
    [-6.6, back + 2, 4.6, 0.62],
    [-4.7, back + 1.7, 3.6, 0.5],
    [6.4, back + 1.9, 4.1, 0.62],
  ] as const) {
    brush.can('metal', [x, high + tall / 2, z], [radius * 0.8, radius, tall], COPPER);
    for (const share of [0.12, 0.5, 0.94]) {
      brush.can('metal', [x, high + tall * share, z], [radius * 1.08, radius * 1.08, 0.18], DARK);
    }
    for (const puff of upTo(3)) {
      brush.ball(
        'matte',
        [x + puff * 0.35, high + tall + 0.45 + puff * 0.55, z - puff * 0.12],
        0.34 + puff * 0.13,
        '#f0f3f4',
      );
    }
  }
  brush.can('metal', [3.4, high + 0.95, back + 1.9], [0.95, 0.95, 3.6], STEEL, [0, 0, HALF]);
  for (const x of [1.6, 5.2]) {
    brush.ball('metal', [x, high + 0.95, back + 1.9], [0.35, 0.95, 0.95], STEEL);
  }
  for (const x of [2.4, 3.4, 4.4]) {
    brush.can('metal', [x, high + 0.95, back + 1.9], [0.98, 0.98, 0.1], ORANGE, [0, 0, HALF]);
  }
  pipe(
    brush,
    [
      [1.4, high + 0.6, back + 1.9],
      [-1.6, high + 0.6, back + 1.9],
      [-1.6, high + 0.6, back - 0.3],
      [-1.6, 0.2, back - 0.3],
    ],
    0.18,
    COPPER,
  );
  pipe(
    brush,
    [
      [side - 2, high + 0.4, -3],
      [side + 0.3, high + 0.4, -3],
      [side + 0.3, 1.4, -3],
      [side + 0.3, 1.4, -5.4],
      [side + 0.3, 0.1, -5.4],
    ],
    0.16,
    YELLOW,
  );

  // Two robots greet people beside the station, with crates and drums of oil.
  for (const [end, kind] of [
    [-1, { shell: RED, trim: YELLOW, top: 'bulb' }],
    [1, { shell: YELLOW, trim: TEAL, top: 'funnel', mouth: 'grille' }],
  ] as const) {
    const own = brush.fresh();
    robot(own, kind, [
      [-0.56, end < 0 ? 1.36 : 0.6, 0.14],
      [0.56, end > 0 ? 1.36 : 0.6, 0.14],
    ]);
    const x = end * (half[0] - 1.5);
    brush.can('metal', [x, 0.16, half[1] - 1.5], [0.85, 0.95, 0.24], DARK);
    brush.put(own, [x, 0.27, half[1] - 1.5], end * -0.3, 1.5);
    barrel(part, [end * (half[0] - 2.9), 0.08, half[1] - 1.2], 0.85, detail);
  }
  return part;
}

/** A trolley for three with a grin on the front, that faces -Z. */
function trolley(detail: Detail): Part {
  const brush = new Brush(detail);
  brush.box('metal', [0, 0.24, 0], [1.6, 0.1, 1.34], DARK);
  brush.box('gloss', [0, 0.52, -0.6], [1.72, 0.52, 0.24], YELLOW, undefined, 0, 0.09);
  brush.box('gloss', [0, 0.72, 0.66], [1.72, 0.94, 0.16], TEAL, undefined, 0, 0.06);
  for (const side of [-1, 1]) {
    brush.cut(
      'gloss',
      curved(
        [
          [-0.7, 0.27],
          [-0.7, 0.68],
          [-0.3, 0.72],
          [0.1, 0.78],
          [0.42, 1.1],
          [0.72, 1.14],
          [0.72, 0.27],
          [0, 0.25],
        ],
        3,
      ),
      0.1,
      [side * 0.84 - 0.05, 0, 0],
      TEAL,
      [0, -HALF, 0],
    );
    for (const z of [-0.42, 0.42]) {
      brush.can('gloss', [side * 0.74, 0.2, z], [0.2, 0.2, 0.14], JET, [0, 0, HALF]);
      brush.can('metal', [side * 0.82, 0.2, z], [0.11, 0.11, 0.03], STEEL, [0, 0, HALF]);
    }
    const wheel = brush.fresh();
    gear(wheel, 0.2, 9, 0.05, ORANGE);
    brush.put(wheel, [side * 0.9, 0.56, 0.3], HALF);
    // Its eyes are its lamps.
    brush.can('metal', [side * 0.5, 0.84, -0.6], [0.2, 0.2, 0.2], STEEL, [HALF, 0, 0]);
    brush.can('bulb', [side * 0.5, 0.84, -0.71], [0.15, 0.15, 0.03], CYAN, [HALF, 0, 0]);
    brush.can('gloss', [side * 0.47, 0.83, -0.73], [0.06, 0.06, 0.02], JET, [HALF, 0, 0]);
  }
  brush.box('gloss', [0, 0.52, -0.725], [0.86, 0.2, 0.02], JET);
  for (const tooth of upTo(7)) {
    brush.box('gloss', [-0.33 + tooth * 0.11, 0.52, -0.735], [0.085, 0.13, 0.02], CREAM);
  }
  hazard(brush, [0, 0.3, -0.75], [1.66, 0.12], Math.PI, 0.04);
  brush.box('cloth', [0, 0.49, 0.1], [1.56, 0.17, 0.5], ORANGE);
  for (const x of [-0.54, 0, 0.54]) {
    brush.box('cloth', [x, 0.86, 0.46], [0.5, 0.62, 0.14], ORANGE, [0.12, 0, 0]);
    brush.box('metal', [x, 1.16, 0.52], [0.34, 0.09, 0.12], STEEL);
  }
  brush.rod('metal', [-0.78, 0.85, -0.26], [0.78, 0.85, -0.26], 0.028, STEEL);
  brush.rod('metal', [0.68, 1.1, 0.68], [0.68, 1.55, 0.72], 0.014, STEEL);
  brush.bead('bulb', [0.68, 1.57, 0.72], 0.05, RED);
  return brush.part;
}

const ENGINEER: Look = {
  skin: '#c98f66',
  coat: '#f2f4f6',
  trim: ORANGE,
  legs: '#3f5a78',
  hat: 'hard',
  hatColour: YELLOW,
  hair: '#2a1a14',
};

function inside(detail: Detail): Part {
  const brush = insideBrush(detail);
  const { part } = brush;
  const { front, back, side } = plan;
  rooms(
    part,
    ride,
    {
      floor: {
        material: 'gloss',
        colour: (x, _y, z) =>
          (Math.floor(x / 1.5) + Math.floor(z / 1.5)) % 2 ? '#8d98a2' : '#7f8a95',
      },
      ceiling: { material: 'metal', colour: '#59646f' },
      walls: { material: 'gloss', colour: (_x, y) => (y < 1.3 ? '#4a7f8c' : '#a8bcc2') },
      bed: '#4a525c',
    },
    detail,
  );
  const [f, b, s] = [front - 0.22, back + 0.22, side - 0.21];
  const walls: readonly [Point, number, number][] = [
    [[0, 0, b], 0, s * 2],
    [[s, 0, (f + b) / 2], -HALF, f - b],
    [[-s, 0, (f + b) / 2], HALF, f - b],
    [[0, 0, f], Math.PI, 13.8],
    [[-1.22, 0, 2.05], HALF, 2.8],
    [[-1.38, 0, 2.05], -HALF, 2.8],
  ];
  walls.forEach(([at, turn, long]) => {
    const own = brush.fresh();
    hazard(own, [0, 1.4, 0.03], [long, 0.24], 0, 0.04);
    for (const post of upTo(Math.round(long / 2.4) + 1)) {
      const x = (post / Math.round(long / 2.4) - 0.5) * long;
      own.part.box('metal', [0.14, 5.1, 0.08], { at: [x, 2.6, 0.04], colour: DARK });
      for (const row of upTo(pick(detail, 5, 0, 0))) {
        own.part.box('metal', [0.05, 0.05, 0.03], {
          at: [x, 0.6 + row, 0.09],
          colour: STEEL,
        });
      }
    }
    brush.put(own, at, turn);
  });
  // Girders and lamps overhead.
  for (const x of [-7, -3.5, 0, 3.5, 7]) {
    for (const y of [4.95, 5.12]) {
      part.box('metal', [0.3, 0.05, f - b], { at: [x, y, (f + b) / 2], colour: ORANGE });
    }
    part.box('metal', [0.06, 0.2, f - b], { at: [x, 5.03, (f + b) / 2], colour: ORANGE });
  }
  for (const [x, z] of [
    [6.4, 2.2],
    [6.4, -1],
    [6.2, -3.8],
    [3.6, -5.2],
    [0.4, -3.4],
    [-1, 0.2],
    [-4.8, 1.6],
    [-6.2, -3.2],
  ] as const) {
    brush.rod('metal', [x, 5, z], [x, 4.5, z], 0.02, DARK);
    brush.can('gloss', [x, 4.42, z], [0.1, 0.36, 0.22], ORANGE);
    brush.dome('glow', [x, 4.32, z], [0.22, 0.12, 0.22], '#fff2c8', [Math.PI, 0, 0]);
  }
  pipe(
    brush,
    [
      [-9.4, 3.9, 3],
      [-9.4, 3.9, -7.9],
      [9.4, 3.9, -7.9],
      [9.4, 3.9, 3],
    ],
    0.12,
    COPPER,
  );
  pipe(
    brush,
    [
      [-9.5, 3.55, 3],
      [-9.5, 3.55, -8.0],
      [9.5, 3.55, -8.0],
      [9.5, 3.55, 3],
    ],
    0.08,
    YELLOW,
  );

  // The belt, on rollers, with a tunnel at each end that the robots come and go through.
  brush.box('metal', [6.1, 0.62, -0.8], [1.0, 0.16, 8.2], JET);
  for (const x of [5.56, 6.64]) {
    brush.box('gloss', [x, 0.66, -0.8], [0.1, 0.26, 8.2], ORANGE);
  }
  for (const z of upTo(6)) {
    for (const x of [5.62, 6.58]) {
      brush.box('metal', [x, 0.28, 2.8 - z * 1.45], [0.1, 0.56, 0.14], DARK);
    }
  }
  for (const line of upTo(pick(detail, 22, 11, 0))) {
    part.box('metal', [0.96, 0.02, 0.05], { at: [6.1, 0.705, 3 - line * 0.36], colour: DARK });
  }
  for (const [z, turn] of [
    [2.85, 0],
    [-4.75, 0],
  ] as const) {
    const own = brush.fresh();
    for (const x of [-0.78, 0.78]) own.box('gloss', [x, 1.35, 0], [0.3, 2.7, 0.9], TEAL);
    own.box('gloss', [0, 2.6, 0], [1.9, 0.5, 0.94], TEAL);
    own.box('gloss', [0, 1.4, 0], [1.3, 2.3, 0.3], JET);
    hazard(own, [0, 2.6, z > 0 ? -0.49 : 0.49], [1.7, 0.26], z > 0 ? Math.PI : 0);
    brush.put(own, [6.1, 0.02, z], turn);
  }
  // The frame of the press.
  brush.box('metal', [5.3, 1.8, -2.7], [0.24, 3.6, 0.8], DARK);
  brush.box('metal', [6.1, 4.6, -2.7], [0.9, 1.1, 0.7], DARK);
  brush.box('gloss', [6.1, 3.75, -2.7], [2.1, 0.8, 1.1], RED, undefined, 0, 0.1);
  hazard(brush, [7.17, 3.75, -2.7], [1.0, 0.3], HALF);
  brush.can('metal', [6.1, 3.1, -2.7], [0.2, 0.2, 1.1], STEEL);
  // Shelves of heads that wait for bodies, beyond the belt.
  for (const y of [1.2, 2.1, 3.0]) {
    brush.box('metal', [3.4, y, 3.0], [3.4, 0.07, 0.6], DARK);
    for (const index of upTo(4)) {
      const own = brush.fresh();
      const shell = [RED, YELLOW, TEAL, GREEN, ORANGE, CREAM][
        (index + Math.round(y * 3)) % 6
      ] as string;
      own.box('gloss', [0, 0.24, 0], [0.5, 0.4, 0.4], shell, undefined, 0, 0.09);
      own.box('gloss', [0, 0.25, 0.2], [0.4, 0.26, 0.03], JET);
      for (const eye of [-1, 1]) {
        own.ball(
          index % 2 ? 'glow' : 'gloss',
          [eye * 0.1, 0.28, 0.22],
          [0.05, 0.05, 0.02],
          '#7fa0a8',
        );
      }
      brush.put(own, [2.2 + index * 0.8, y, 3.0], Math.PI - 0.2 + index * 0.12);
    }
  }
  brush.box('metal', [1.75, 1.8, 3.0], [0.07, 3.6, 0.6], DARK);
  brush.box('metal', [5.08, 1.8, 3.0], [0.07, 3.6, 0.6], DARK);
  // A cabinet for the two big gears.
  brush.box('metal', [4.45, 2.2, -2.5], [0.14, 3.6, 2.6], DARK);

  // The paint shop: turntables under a rail, drums of paint, and splashes on the floor.
  brush.rod('metal', [2, 3.4, -4.1], [5.2, 3.4, -4.1], 0.06, STEEL);
  for (const x of [2, 5.2]) brush.rod('metal', [x, 3.4, -4.1], [x, 5, -4.1], 0.04, DARK);
  for (const [x, colour] of [
    [4.6, RED],
    [2.6, GREEN],
  ] as const) {
    brush.can('metal', [x, 0.17, -4.6], [0.62, 0.7, 0.3], DARK);
    brush.can('gold', [x, 0.31, -4.6], [0.64, 0.64, 0.03], PAINT.brass);
    for (const drop of upTo(7)) {
      const angle = drop * 2.4;
      brush.can(
        'gloss',
        [
          x + Math.sin(angle) * (0.8 + drop * 0.05),
          0.045,
          -4.6 + Math.cos(angle) * (0.75 + drop * 0.04),
        ],
        [0.1 + (drop % 3) * 0.05, 0.1 + (drop % 3) * 0.05, 0.012],
        colour,
        undefined,
        10,
      );
    }
  }
  for (const [index, colour] of [RED, YELLOW, GREEN, TEAL, ORANGE].entries()) {
    const at: Point = [
      0.4 + (index % 3) * 0.55 - (index > 2 ? -0.28 : 0),
      index > 2 ? 0.82 : 0.32,
      -4.5,
    ];
    brush.can('metal', at, [0.25, 0.25, 0.5], STEEL);
    brush.can('gloss', [at[0], at[1] - 0.02, at[2]], [0.255, 0.255, 0.26], colour);
    brush.can('gloss', [at[0], at[1] + 0.25, at[2]], [0.2, 0.2, 0.02], colour);
  }

  // The giant sits on the floor against a frame, plugged in to the wall.
  const giant = brush.fresh();
  giant.box('gloss', [0, 1.3, 0], [2.1, 2.0, 1.4], ORANGE, undefined, 0, 0.3);
  giant.box('metal', [0, 1.45, 0.7], [1.3, 1.0, 0.08], DARK, undefined, 0, 0.03);
  for (const [index, colour] of [CYAN, YELLOW, RED, GREEN].entries()) {
    giant.can('glow', [-0.45 + index * 0.3, 1.72, 0.76], [0.1, 0.1, 0.05], colour, [HALF, 0, 0]);
  }
  giant.can('gloss', [0, 1.3, 0.76], [0.24, 0.24, 0.05], CREAM, [HALF, 0, 0]);
  giant.box('gloss', [0.06, 1.36, 0.8], [0.18, 0.025, 0.02], RED, [0, 0, 0.7]);
  giant.can('metal', [0, 2.42, 0], [0.42, 0.5, 0.4], DARK);
  for (const end of [-1, 1]) {
    giant.ball('gloss', [end * 1.35, 1.95, 0], [0.42, 0.48, 0.48], YELLOW);
    giant.can('metal', [end * 0.62, 0.42, 0.95], [0.26, 0.26, 1.2], DARK, [HALF, 0, 0]);
    giant.ball('gloss', [end * 0.62, 0.46, 1.4], 0.36, YELLOW);
    giant.can('metal', [end * 0.62, 0.32, 1.95], [0.24, 0.24, 0.9], DARK, [HALF, 0, 0]);
    giant.box('gloss', [end * 0.62, 0.42, 2.35], [0.6, 0.78, 0.34], ORANGE, undefined, 0, 0.12);
  }
  // The arm that stays still rests on his knee.
  giant.hose(
    'metal',
    [
      [-1.4, 1.9, 0],
      [-1.75, 1.3, 0.3],
      [-1.15, 0.95, 1.1],
    ],
    0.17,
    DARK,
  );
  giant.box('gloss', [-0.95, 0.9, 1.3], [0.5, 0.26, 0.5], YELLOW, undefined, 0, 0.1);
  brush.put(giant, [1.7, 0.02, -1.4], -HALF);
  brush.box('metal', [2.75, 2.4, -1.4], [0.3, 4.8, 2.8], DARK);
  for (const [index, z] of [-2.4, -1.8, -1.0, -0.4].entries()) {
    brush.hose(
      'gloss',
      [
        [2.6, 4.2, z],
        [2.1, 4.4, z],
        [2.0, 3.0, z * 0.4 - 0.84],
      ],
      0.05,
      [RED, YELLOW, GREEN, CYAN][index] as string,
    );
  }
  // A desk of levers for the engineer.
  brush.box('metal', [0.5, 0.45, -3.6], [1.1, 0.9, 0.5], TEAL);
  brush.box('metal', [0.5, 0.98, -3.6], [1.1, 0.1, 0.6], DARK, [0.3, 0, 0]);

  // The stage for the band.
  brush.box('metal', [-6.6, 0.2, -5.6], [5.2, 0.38, 3.2], DARK);
  hazard(brush, [-6.6, 0.24, -3.98], [5.2, 0.24]);
  for (const x of upTo(9)) {
    brush.bead('glow', [-9 + x * 0.6, 0.45, -4.04], 0.06, x % 2 ? '#ff9ae0' : CYAN);
  }
  for (const x of [-8.6, -4.5]) {
    for (const y of upTo(3)) {
      brush.box('gloss', [x, 0.8 + y * 0.82, -7.2], [0.9, 0.78, 0.6], JET, undefined, 0, 0.05);
      brush.can('metal', [x, 0.8 + y * 0.82, -6.89], [0.3, 0.3, 0.04], STEEL, [HALF, 0, 0]);
      brush.can('gloss', [x, 0.8 + y * 0.82, -6.86], [0.22, 0.22, 0.04], '#3a404a', [HALF, 0, 0]);
    }
  }
  brush.can('gold', [-6.3, 0.52, -6.6], [0.45, 0.45, 0.28], PAINT.brass);
  for (const [x, z, radius, y] of [
    [-6.3, -5.85, 0.36, 0.85],
    [-6.85, -6.0, 0.22, 1.12],
    [-5.75, -6.0, 0.22, 1.12],
  ] as const) {
    const turn: Point = [y < 1 ? HALF : 0.3, 0, 0];
    brush.can('gloss', [x, y, z], [radius, radius, 0.3], RED, turn);
    brush.can(
      'gloss',
      [x, y + (y < 1 ? 0 : 0.155), z + (y < 1 ? 0.16 : 0.05)],
      [radius * 0.94, radius * 0.94, 0.02],
      CREAM,
      turn,
    );
  }
  for (const x of [-7.35, -5.25]) {
    brush.rod('metal', [x, 0.4, -6.2], [x, 1.6, -6.2], 0.02, STEEL);
    brush.can('gold', [x, 1.62, -6.2], [0.02, 0.3, 0.05], PAINT.gold, [0.15, 0, 0]);
  }
  // Coloured panels light up behind them.
  for (const index of upTo(18)) {
    const [column, row] = [index % 6, Math.floor(index / 6)];
    brush.box(
      'glow',
      [-7.75 + column * 0.5, 3.0 + row * 0.5, b + 0.06],
      [0.42, 0.42, 0.05],
      ['#ff7ac8', '#7fe0ff', '#ffe27a', '#a98aff'][(index * 3 + row) % 4] as string,
    );
  }

  // The yard at the end: a heap of spare parts, a kennel and oil drums.
  const kennel = brush.fresh();
  kennel.box('gloss', [0, 0.42, 0], [1.0, 0.84, 0.9], RED);
  kennel.ball('gloss', [0, 0.36, 0.44], [0.28, 0.36, 0.04], JET);
  for (const lean of [-1, 1]) {
    kennel.box('metal', [lean * 0.3, 1.02, 0], [0.84, 0.07, 1.06], STEEL, [0, 0, lean * -0.65]);
  }
  kennel.box('gloss', [0, 0.86, 0.47], [0.46, 0.16, 0.03], CREAM);
  brush.put(kennel, [-2.3, 0.02, 0.4], -HALF * 0.7);
  for (const index of upTo(pick(detail, 16, 9, 0))) {
    const angle = index * 2.4;
    const out = 0.16 * Math.sqrt(index);
    const at: Point = [
      -4.7 + Math.sin(angle) * out * 1.9,
      0.2 + Math.max(0, 0.9 - out * 1.5),
      3.0 + Math.cos(angle) * out * 0.5,
    ];
    if (index % 3 === 0) {
      const wheel = brush.fresh();
      gear(wheel, 0.26, 8, 0.08, [ORANGE, COPPER, STEEL][index % 3] as string);
      brush.part.join(wheel.part, { at, turn: [index, index * 0.7, 0] });
    } else if (index % 3 === 1) {
      brush.can('metal', at, [0.08, 0.08, 0.7], STEEL, [index, 0, 1.2]);
    } else {
      brush.box('gloss', at, [0.34, 0.26, 0.26], [RED, TEAL, YELLOW][index % 3] as string, [
        index,
        index * 0.4,
        0,
      ]);
    }
  }
  for (const [x, z] of [
    [-9.2, -1.9],
    [9.2, -7.6],
    [-1.9, -7.9],
    [0.6, 2.6],
    [-0.1, 2.9],
  ] as const) {
    brush.can('gloss', [x, 0.45, z], [0.34, 0.34, 0.86], ORANGE);
    for (const y of [0.1, 0.45, 0.8]) brush.can('metal', [x, y, z], [0.36, 0.36, 0.05], DARK);
  }
  for (const [x, y, z] of [
    [2.6, 0.32, 1.4],
    [3.3, 0.32, 1.2],
    [2.95, 0.92, 1.3],
    [1.4, 0.32, 2.4],
  ] as const) {
    brush.box('wood', [x, y, z], [0.62, 0.6, 0.62], '#c99a5c', [0, x, 0]);
  }
  return lightUp(part, LAMPS, AMBIENT);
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
      own.box('metal', [side * 0.485, 1.33, 0], [0.96, 2.6, 0.08], STEEL);
      for (const face of [-1, 1]) {
        const turn = face > 0 ? 0 : Math.PI;
        hazard(own, [side * 0.485, 0.45, face * 0.045], [0.94, 0.3], turn, 0.02);
        own.can('bulb', [side * 0.485, 1.85, face * 0.04], [0.24, 0.24, 0.03], '#a8ecff', [
          HALF,
          0,
          0,
        ]);
        own.hoop('metal', [side * 0.485, 1.85, face * 0.05], [0.26, 0.04], ORANGE);
        own.box('metal', [side * 0.86, 1.2, face * 0.08], [0.05, 0.4, 0.05], DARK);
      }
    });
  return {
    static: outside(detail),
    inside: inside(detail),
    car: trolley(detail),
    'door-left': leaf(1),
    'door-right': leaf(-1),
    ...litActors(
      ride,
      {
        chassis: sized(0.95, (own) =>
          robot(own, { shell: STEEL, trim: ORANGE, top: 'bolts' }, [], false),
        ),
        welder: make((own) => {
          own.can('metal', [0, 0.05, 0], [0.3, 0.34, 0.12], DARK);
          own.can('gloss', [0, 0.3, 0], [0.2, 0.26, 0.42], ORANGE);
          own.box('gloss', [0, 0.85, 0.06], [0.2, 1.0, 0.24], ORANGE, [0.12, 0, 0], 0, 0.07);
          own.can('metal', [0, 1.35, 0.12], [0.16, 0.16, 0.34], DARK, [0, 0, HALF]);
          own.twig(
            'gloss',
            [
              [0.14, 0.4, -0.1],
              [0.24, 0.9, -0.14],
              [0.12, 1.4, 0.05],
            ],
            0.025,
            JET,
          );
        }),
        forearm: [
          make((own) => {
            own.box('gloss', [0, -0.02, 0.36], [0.16, 0.18, 0.8], ORANGE, [0.12, 0, 0], 0, 0.06);
            own.can('metal', [0, -0.07, 0.78], [0.09, 0.09, 0.18], DARK, [HALF, 0, 0]);
            own.cone('metal', [0, -0.18, 0.86], [0.05, 0.24], COPPER, [Math.PI, 0, 0]);
            own.bead('glow', [0, -0.32, 0.86], 0.06, '#bff4ff');
          }),
          [5, 1.9, 1.7],
        ],
        press: make((own) => {
          own.can('metal', [0, 0.4, 0], [0.12, 0.12, 0.9], STEEL);
          own.box('metal', [0, -0.05, 0], [1.2, 0.36, 0.9], DARK, undefined, 0, 0.05);
          hazard(own, [0.61, -0.02, 0], [0.86, 0.2], HALF, 0.03);
          own.box('metal', [0, -0.27, 0], [0.8, 0.12, 0.6], STEEL);
        }),
        cog: make((own) => gear(own, 0.6, 12, 0.12, COPPER)),
        'painted-red': sized(1.15, (own) => robot(own, { shell: RED, trim: CREAM, top: 'aerial' })),
        'painted-green': sized(1.15, (own) =>
          robot(own, { shell: GREEN, trim: YELLOW, top: 'funnel', mouth: 'grille' }),
        ),
        sprayer: make((own) => {
          own.rod('metal', [0, 0.1, 0], [0, 0.62, 0.0], 0.05, DARK);
          own.box('gloss', [0, 0, 0], [0.3, 0.26, 0.34], YELLOW, undefined, 0, 0.07);
          own.cone('metal', [0, -0.02, 0.26], [0.09, 0.26], STEEL, [-HALF, 0, 0]);
          for (const drop of upTo(9)) {
            const angle = drop * 2.4;
            const out = 0.05 + drop * 0.02;
            own.bead(
              'glow',
              [Math.sin(angle) * out, -0.03 + Math.cos(angle) * out, 0.42 + drop * 0.045],
              0.025,
              '#ff9a8a',
            );
          }
        }),
        giant: make((own) => {
          // His head turns about the top of his neck.
          own.box('gloss', [0, 0.72, 0], [1.6, 1.3, 1.3], TEAL, undefined, 0, 0.22);
          own.box('gloss', [0, 0.78, 0.63], [1.3, 0.8, 0.08], JET, undefined, 0, 0.03);
          for (const side of [-1, 1]) {
            own.can('glow', [side * 0.31, 0.88, 0.67], [0.2, 0.2, 0.05], CYAN, [HALF, 0, 0]);
            own.can('gloss', [side * 0.29, 0.87, 0.7], [0.085, 0.085, 0.03], JET, [HALF, 0, 0]);
            own.can('metal', [side * 0.88, 0.75, 0], [0.24, 0.24, 0.2], YELLOW, [0, 0, HALF]);
            own.ball('glow', [side * 1.02, 0.75, 0], 0.08, '#ffd27a');
          }
          own.twig(
            'glow',
            [
              [-0.3, 0.6, 0.68],
              [0, 0.5, 0.69],
              [0.3, 0.6, 0.68],
            ],
            0.035,
            CYAN,
          );
          own.rod('metal', [0, 1.36, 0], [0, 1.72, 0], 0.03, STEEL);
          own.ball('glow', [0, 1.78, 0], 0.1, RED);
        }),
        'giant-arm': make((own) => {
          own.hose(
            'metal',
            [
              [0, 0, 0],
              [0.12, -0.55, 0.05],
              [0.05, -1.15, 0.25],
            ],
            0.16,
            DARK,
          );
          own.ball('gloss', [0.12, -0.58, 0.05], 0.24, YELLOW);
          own.box('gloss', [0.04, -1.32, 0.3], [0.5, 0.42, 0.3], YELLOW, undefined, 0, 0.1);
          for (const finger of upTo(3)) {
            own.box(
              'metal',
              [-0.12 + finger * 0.17, -1.64, 0.32],
              [0.12, 0.34, 0.14],
              STEEL,
              undefined,
              0,
              0.04,
            );
          }
          own.box('metal', [0.36, -1.32, 0.32], [0.3, 0.14, 0.14], STEEL, [0, 0, 0.6], 0, 0.04);
        }),
        engineer: figure(
          detail,
          1.3,
          ENGINEER,
          [
            [-0.3, 0.88, 0.08],
            [0.2, 0.44, 0.2],
          ],
          (own) => {
            own.box('wood', [0.17, 0.46, 0.24], [0.2, 0.02, 0.26], '#c99a5c', [0.5, 0, 0]);
            own.box('matte', [0.17, 0.475, 0.245], [0.17, 0.012, 0.22], '#ffffff', [0.5, 0, 0]);
          },
        ),
        singer: sized(1.2, (own) => {
          robot(own, { shell: '#e87ac0', trim: CREAM, top: 'bulb' }, [[-0.2, 0.98, 0.36], null]);
          own.rod('metal', [-0.18, 0.94, 0.42], [-0.12, 1.08, 0.38], 0.03, JET);
          own.bead('metal', [-0.1, 1.12, 0.36], 0.055, STEEL);
        }),
        'singer-arm': [
          sized(1.2, (own) => robotArm(own, [0.02, 0, 0], [0.24, 0.32, 0.1], CREAM)),
          [-5.8, 1.4, -4.5],
        ],
        guitarist: sized(1.2, (own) => {
          robot(own, { shell: '#7a6ad8', trim: YELLOW, top: 'bolts', mouth: 'grille' }, [
            [-0.16, 0.66, 0.34],
            [0.52, 0.9, 0.3],
          ]);
          own.cut(
            'gloss',
            curved(
              [
                [-0.26, 0],
                [-0.2, 0.17],
                [0, 0.1],
                [0.16, 0.15],
                [0.2, 0],
                [0.16, -0.15],
                [0, -0.1],
                [-0.2, -0.17],
              ],
              3,
            ),
            0.06,
            [-0.08, 0.64, 0.24],
            RED,
            [0, 0, 0.35],
          );
          own.box('wood', [0.32, 0.79, 0.28], [0.66, 0.05, 0.03], '#8a5c34', [0, 0, 0.35]);
        }),
        drummer: sized(1.1, (own) =>
          robot(own, { shell: YELLOW, trim: RED, top: 'funnel' }, [], false),
        ),
        beat: [
          make((own) => {
            robotArm(own, [0, 0, 0], [0, -0.14, 0.32], RED);
            own.rod('wood', [0, -0.1, 0.34], [0, -0.04, 0.7], 0.015, '#c99a5c');
          }),
          [-6.3, 1.4, -6.4],
        ],
        dancer: sized(1.05, (own) =>
          robot(own, { shell: CYAN, trim: ORANGE, eye: '#ffe27a' }, [
            [-0.52, 1.25, 0.1],
            [0.5, 0.6, 0.2],
          ]),
        ),
        dog: make((own) => {
          own.box('gloss', [0, 0.42, -0.02], [0.32, 0.28, 0.62], STEEL, undefined, 0, 0.08);
          own.box('gloss', [0, 0.68, 0.34], [0.32, 0.28, 0.28], ORANGE, undefined, 0, 0.07);
          own.box('gloss', [0, 0.61, 0.53], [0.2, 0.15, 0.2], CREAM, undefined, 0, 0.05);
          own.bead('gloss', [0, 0.65, 0.64], 0.04, JET);
          for (const side of [-1, 1]) {
            own.bead('glow', [side * 0.08, 0.74, 0.485], 0.035, CYAN);
            own.box('gloss', [side * 0.17, 0.8, 0.28], [0.05, 0.22, 0.13], DARK, [
              0,
              0,
              side * -0.35,
            ]);
            for (const z of [-0.22, 0.2]) {
              own.can('metal', [side * 0.12, 0.17, z], [0.04, 0.04, 0.3], DARK);
              own.box('gloss', [side * 0.12, 0.04, z + 0.03], [0.1, 0.08, 0.16], ORANGE);
            }
          }
          own.can('gloss', [0, 0.52, 0.24], [0.12, 0.12, 0.05], RED, [HALF * 0.7, 0, 0]);
        }),
        wag: [
          make((own) => {
            own.twig(
              'metal',
              [
                [0, 0, 0],
                [0, 0.12, -0.12],
                [0, 0.28, -0.16],
              ],
              0.025,
              DARK,
            );
            own.bead('glow', [0, 0.3, -0.16], 0.045, RED);
          }),
          [-3.4, 0.55, 1.4],
        ],
        ball: make((own) =>
          own.ball('gloss', [0, 0, 0], 0.18, (x) => (Math.sin(x * 26) > 0 ? RED : CREAM)),
        ),
        sweeper: make((own) => {
          own.can('gloss', [0, 0.2, 0], [0.36, 0.42, 0.28], CREAM);
          own.can('gloss', [0, 0.36, 0], [0.24, 0.36, 0.08], TEAL);
          own.box('glow', [0, 0.27, 0.38], [0.24, 0.06, 0.05], CYAN);
          own.can('cloth', [0, 0.05, 0], [0.44, 0.48, 0.07], JET);
          own.rod('metal', [0, 0.36, -0.1], [0, 0.66, -0.14], 0.014, STEEL);
          own.bead('glow', [0, 0.68, -0.14], 0.04, YELLOW);
        }),
      },
      LAMPS,
      AMBIENT,
    ),
  };
}

export default { build, shading: 0.55 } satisfies ModelSource;
