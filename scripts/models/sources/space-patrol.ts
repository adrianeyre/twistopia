import { definitionFor, lightUp } from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { Brush, HALF, TAU, circle, upTo } from '../kit/brush.ts';
import type { Point } from '../kit/brush.ts';
import {
  insideBrush,
  litActors,
  nameBoard,
  outerWalls,
  planOf,
  rooms,
  stars,
  station,
} from '../kit/dark.ts';
import { PAINT, finial } from '../kit/fairground.ts';
import { cow } from '../kit/farm.ts';
import { booth } from '../kit/machines.ts';
import type { Detail, ModelSource, Part, Parts } from '../kit/part.ts';
import { pick } from '../kit/part.ts';
import { star } from '../kit/round.ts';
import { faceted } from '../kit/scenery.ts';
import { ball, blend, egg, limb, mirrored } from '../kit/sculpt.ts';
import { clump } from '../kit/plants.ts';

const ride = definitionFor('space-patrol', 'dark-ride');
const plan = planOf(ride);

const HULL = '#e6ebf2';
const PANEL = '#c3ccd9';
const NAVY = '#1e2f5c';
const ORANGE = '#ef7a2b';
const NEON = '#59e0ff';
const LIME = '#9be84a';
const MOON = '#a9a6b8';

const LAMPS: readonly Lamp[] = [
  { at: [5.2, 2.6, 2], colour: '#ffb45a', reach: 4.2, power: 1.1 },
  { at: [7.8, 3.6, 0.6], colour: '#8fc8ff', reach: 3.6, power: 0.7 },
  { at: [5.3, 3, -3.4], colour: '#b9c4ff', reach: 4.2, power: 1.1 },
  { at: [6.2, 0.9, -4.6], colour: '#9be84a', reach: 2.6, power: 0.8 },
  { at: [0, 3.4, -2.4], colour: '#a56bff', reach: 5, power: 1 },
  { at: [0.4, 1.4, -5.8], colour: '#ff7ab8', reach: 4.2, power: 0.9 },
  { at: [0, 3, 2.2], colour: '#7fe6ff', reach: 4, power: 1.1 },
  { at: [-5.3, 2.5, -3.4], colour: '#7dff9a', reach: 3.4, power: 1.3 },
  { at: [-7.6, 3.4, -4], colour: '#8fa4ff', reach: 3.4, power: 0.6 },
  { at: [-6.4, 2, 1.2], colour: '#ff5fd0', reach: 3.8, power: 1 },
  { at: [-8.8, 2.4, 0.4], colour: '#5fb8ff', reach: 3, power: 0.9 },
];
const AMBIENT = '#9497bd';

/** Three legs, a slim body and a round window. Its feet are on the origin. */
function rocket(brush: Brush, size: number, fins = ORANGE): void {
  const at = (points: readonly Point[]): Point[] =>
    points.map(([x, y, z]) => [x * size, y * size, z * size]);
  brush.turned(
    'gloss',
    [0, 0, 0],
    [
      [0, 0.18],
      [0.13, 0.18],
      [0.2, 0.3],
      [0.29, 0.62],
      [0.32, 0.95],
      [0.29, 1.3],
      [0.215, 1.62],
    ],
    HULL,
    undefined,
    size,
  );
  brush.turned(
    'gloss',
    [0, 0, 0],
    [
      [0.215, 1.62],
      [0.13, 1.88],
      [0.05, 2.05],
      [0, 2.1],
    ],
    fins,
    undefined,
    size,
  );
  brush.turned(
    'metal',
    [0, 0, 0],
    [
      [0.17, 0.02],
      [0.12, 0.12],
      [0.1, 0.2],
    ],
    '#59606e',
    undefined,
    size,
  );
  for (const y of [0.55, 1.42]) {
    brush.hoop('gloss', [0, y * size, 0], [(y < 1 ? 0.282 : 0.27) * size, 0.022 * size], NAVY, [
      HALF,
      0,
      0,
    ]);
  }
  brush.ball('glow', [0, 1.12 * size, 0.27 * size], 0.115 * size, '#7fe3ff');
  brush.hoop('gold', [0, 1.12 * size, 0.29 * size], [0.125 * size, 0.026 * size], PAINT.brass);
  for (const [x, , z] of circle(3, 1, 0, 0.5)) {
    const angle = Math.atan2(x, z);
    brush.skin(
      'gloss',
      [2, 6],
      (u, v) => {
        // A swept fin, thickest where it joins the body.
        const out = 0.2 + v * 0.36;
        const high = (0.62 - v * 0.62) * (1 - u) + (0.16 - v * 0.16) * u;
        return [
          (Math.sin(angle) * out + Math.cos(angle) * 0.02) * size,
          high * size,
          (Math.cos(angle) * out - Math.sin(angle) * 0.02) * size,
        ];
      },
      fins,
    );
    brush.skin(
      'gloss',
      [2, 6],
      (u, v) => {
        const out = 0.2 + v * 0.36;
        const high = (0.62 - v * 0.62) * (1 - u) + (0.16 - v * 0.16) * u;
        return [
          (Math.sin(angle) * out - Math.cos(angle) * 0.02) * size,
          high * size,
          (Math.cos(angle) * out + Math.sin(angle) * 0.02) * size,
        ];
      },
      fins,
      true,
    );
    brush.hose(
      'gloss',
      at([
        [x * 0.24, 0.66, z * 0.24],
        [x * 0.42, 0.38, z * 0.42],
        [x * 0.56, 0, z * 0.56],
      ]),
      0.04 * size,
      fins,
    );
  }
}

/** A dish on a stalk, looking up along +Z. */
function radar(brush: Brush, size: number): void {
  brush.turned(
    'gloss',
    [0, 0, 0],
    [
      [0.02, 0],
      [0.4, 0.06],
      [0.75, 0.2],
      [1, 0.44],
      [0.97, 0.47],
      [0.7, 0.25],
      [0.38, 0.11],
      [0, 0.06],
    ],
    HULL,
    [1.1, 0, 0],
    size,
  );
  brush.rod('metal', [0, 0, 0], [0, 0.35 * size, 0.68 * size], 0.03 * size, PAINT.steel);
  brush.ball('glow', [0, 0.36 * size, 0.7 * size], 0.09 * size, '#ff6a4a');
}

/** A little green pilot, about 1.2 m tall, standing at the origin and facing +Z. */
function alien(detail: Detail, skin = LIME): Part {
  const brush = new Brush(detail);
  brush.form(
    'gloss',
    blend(
      0.07,
      egg([0, 0.42, 0], [0.19, 0.26, 0.16]),
      egg([0, 0.88, 0], [0.27, 0.23, 0.22]),
      mirrored(limb([0.08, 0.25, 0], [0.1, 0.05, 0.02], 0.07, 0.08)),
      mirrored(limb([0.16, 0.5, 0], [0.34, 0.66, 0.12], 0.05, 0.045)),
      mirrored(ball([0.36, 0.69, 0.13], 0.065)),
      mirrored(limb([0.1, 1.05, 0], [0.17, 1.27, 0], 0.03, 0.022)),
      mirrored(ball([0.18, 1.31, 0], 0.055)),
    ),
    [-0.5, -0.03, -0.3],
    [0.5, 1.42, 0.35],
    0.05,
    (_x, y, z) => (y > 0.24 && y < 0.6 && z > 0.06 ? '#d9f7a8' : skin),
  );
  if (detail === 2) return brush.part;
  for (const [x, y, size] of [
    [-0.115, 0.93, 0.085],
    [0.115, 0.93, 0.085],
    [0, 1.02, 0.07],
  ] as const) {
    brush.ball('gloss', [x, y, 0.185], size, '#ffffff');
    brush.ball('gloss', [x * 0.95, y, 0.185 + size * 0.72], size * 0.5, '#1b1530');
  }
  brush.hose(
    'matte',
    [
      [-0.09, 0.775, 0.19],
      [0, 0.735, 0.215],
      [0.09, 0.775, 0.19],
    ],
    0.014,
    '#3b5c14',
  );
  return brush.part;
}

/** Somebody in a white suit, floating with their middle at the origin. Faces +Z. */
function astronaut(detail: Detail): Part {
  const brush = new Brush(detail);
  brush.form(
    'cloth',
    blend(
      0.05,
      egg([0, 0.05, 0], [0.24, 0.29, 0.18]),
      egg([0, 0.5, 0], [0.21, 0.21, 0.21]),
      mirrored(limb([0.2, 0.2, 0], [0.42, 0.1, 0.16], 0.09, 0.075)),
      mirrored(limb([0.42, 0.1, 0.16], [0.44, 0.34, 0.34], 0.075, 0.07)),
      mirrored(limb([0.11, -0.2, 0], [0.18, -0.52, 0.1], 0.11, 0.09)),
      mirrored(limb([0.18, -0.52, 0.1], [0.2, -0.8, -0.08], 0.09, 0.1)),
    ),
    [-0.6, -0.95, -0.3],
    [0.6, 0.78, 0.5],
    0.052,
    (x, y, z) =>
      Math.abs(y + 0.18) < 0.035 || (Math.abs(x) > 0.36 && y > 0.18 && y < 0.23) || y < -0.72
        ? ORANGE
        : z > 0.14 && Math.abs(x) < 0.09 && y > 0 && y < 0.15
          ? '#47536e'
          : '#f1f1ee',
  );
  brush.ball('glass', [0, 0.51, 0.08], [0.17, 0.155, 0.16], '#e8a93a');
  brush.box('gloss', [0, 0.14, -0.23], [0.36, 0.48, 0.17], PANEL);
  brush.rod('metal', [0.44, 0.3, 0.3], [0.44, 0.56, 0.52], 0.022, PAINT.steel);
  brush.hoop('metal', [0.44, 0.6, 0.55], [0.055, 0.02], PAINT.steel, [0.6, 0, 0], 5);
  return brush.part;
}

/** A saucer for two that faces -Z, with a clear shield in front of its seats. */
function saucer(detail: Detail): Part {
  const brush = new Brush(detail);
  brush.turned(
    'gloss',
    [0, 0, 0],
    [
      [0, 0.1],
      [0.4, 0.1],
      [0.62, 0.17],
      [0.84, 0.36],
      [0.86, 0.42],
    ],
    NAVY,
  );
  brush.turned(
    'gloss',
    [0, 0, 0],
    [
      [0.86, 0.42],
      [0.82, 0.5],
      [0.72, 0.57],
      [0.68, 0.6],
      [0.64, 0.57],
      [0.62, 0.36],
      [0, 0.35],
    ],
    HULL,
  );
  brush.hoop('gold', [0, 0.43, 0], [0.855, 0.024], PAINT.brass, [HALF, 0, 0]);
  for (const at of circle(pick(detail, 16, 12, 0), 0.8, 0.53)) {
    brush.ball('bulb', at, 0.032, PAINT.bulb);
  }
  // A high back that curls round behind both seats.
  brush.skin(
    'gloss',
    [18, 5],
    (u, v) => {
      const angle = (u - 0.5) * 2.5;
      const out = 0.66 + 0.05 * v;
      const high = 0.55 + v * 0.62 * Math.cos(angle * 0.62) ** 1.4;
      return [Math.sin(angle) * out, high, Math.cos(angle) * out];
    },
    ORANGE,
  );
  brush.skin(
    'gloss',
    [18, 5],
    (u, v) => {
      const angle = (u - 0.5) * 2.5;
      const out = 0.61 + 0.05 * v;
      const high = 0.55 + v * 0.62 * Math.cos(angle * 0.62) ** 1.4;
      return [Math.sin(angle) * out, high, Math.cos(angle) * out];
    },
    NAVY,
    true,
  );
  brush.hose(
    'gold',
    upTo(9).map((index): Point => {
      const angle = (index / 8 - 0.5) * 2.5;
      return [
        Math.sin(angle) * 0.69,
        0.55 + 0.62 * Math.cos(angle * 0.62) ** 1.4,
        Math.cos(angle) * 0.69,
      ];
    }),
    0.03,
    PAINT.gold,
  );
  brush.box('cloth', [0, 0.42, 0.13], [1.14, 0.15, 0.5], '#3d66c4');
  brush.box('cloth', [0, 0.72, 0.42], [0.86, 0.5, 0.1], '#3d66c4', [0.12, 0, 0]);
  // A low shield, and a stick for each hand.
  brush.hose(
    'metal',
    upTo(7).map((index): Point => {
      const angle = Math.PI + (index / 6 - 0.5) * 2;
      return [Math.sin(angle) * 0.67, 0.78, Math.cos(angle) * 0.67];
    }),
    0.02,
    PAINT.steel,
  );
  for (const side of [-1, 1]) {
    brush.rod('metal', [side * 0.56, 0.56, -0.4], [side * 0.56, 0.78, -0.37], 0.018, PAINT.steel);
    brush.rod('metal', [side * 0.3, 0.36, -0.42], [side * 0.3, 0.66, -0.34], 0.018, PAINT.steel);
    brush.ball('gloss', [side * 0.3, 0.69, -0.335], 0.045, ORANGE);
    brush.ball('bulb', [side * 0.3, 0.42, -0.8], 0.075, '#ffe2a0');
  }
  brush.box('glow', [0, 0.52, -0.6], [0.36, 0.06, 0.03], NEON, [-0.4, 0, 0]);
  return brush.part;
}

/** A dome of panels with ribs between them, and a warm light inside. */
function dome(brush: Brush, at: Point, radius: number, glass: string): void {
  const [x, y, z] = at;
  brush.dome('glow', at, radius, glass);
  const ribs = pick(brush.detail, 12, 8, 6);
  for (const rib of upTo(ribs / 2)) {
    const angle = (rib / ribs) * TAU;
    brush.hose(
      'gloss',
      upTo(13).map((step): Point => {
        const lean = (step / 12 - 0.5) * Math.PI;
        const out = Math.sin(lean) * radius * 1.01;
        return [
          x + Math.sin(angle) * out,
          y + Math.cos(lean) * radius * 1.01,
          z + Math.cos(angle) * out,
        ];
      }),
      radius * 0.03,
      HULL,
    );
  }
  for (const lift of [0, 0.45, 0.78]) {
    brush.hoop(
      'gloss',
      [x, y + lift * radius, z],
      [Math.sqrt(1 - lift * lift) * radius * 1.01, radius * (lift === 0 ? 0.06 : 0.026)],
      lift === 0 ? ORANGE : HULL,
      [HALF, 0, 0],
    );
  }
}

/** A planet on a pole, with a ring round it. */
function planet(brush: Brush, at: Point, size: number, colour: string, stripe: string): void {
  brush.ball('gloss', at, size, (_x, y) => (Math.sin((y / size) * 9) > 0.35 ? stripe : colour));
  brush.turned(
    'gloss',
    at,
    [
      [1.35, 0],
      [1.36, 0.02],
      [1.85, 0.02],
      [1.86, 0],
      [1.85, -0.02],
      [1.36, -0.02],
      [1.35, 0],
    ],
    '#f2d79a',
    [0.35, 0, 0.25],
    size,
  );
}

function outside(detail: Detail): Part {
  const brush = new Brush(detail);
  const { part } = brush;
  const { side, front, back, doors } = plan;
  station(part, ride, plan, { ground: '#8f97a8', boards: '#a7b0bf', rail: NEON }, detail);
  outerWalls(part, plan, { high: 4.6, material: 'gloss', colour: HULL }, detail);

  // Plates with rounded edges, a navy foot and an orange line all round.
  const wall = (from: number, to: number, z: number, turn: number, wide: boolean) => {
    const isFar = detail === 2;
    const count = Math.max(1, Math.round((to - from) / 1.7));
    const size = (to - from) / count;
    for (const index of upTo(isFar ? 0 : count)) {
      const along = from + (index + 0.5) * size;
      const place = (y: number, out: number): Point =>
        turn === 0
          ? [along, y, z + out]
          : turn === Math.PI
            ? [along, y, z - out]
            : [z + Math.sign(z) * out, y, along];
      const face: Point = [0, turn, 0];
      brush.box(
        'gloss',
        place(1.75, 0.03),
        [size - 0.1, 1.9, 0.09],
        index % 2 ? HULL : PANEL,
        face,
      );
      brush.box(
        'gloss',
        place(3.72, 0.03),
        [size - 0.1, 1.5, 0.09],
        index % 2 ? PANEL : HULL,
        face,
      );
      if (!wide || index % 2) continue;
      brush.can('gloss', place(1.95, 0.1), [0.5, 0.5, 0.1], NAVY, [HALF, 0, -turn]);
      brush.can('bulb', place(1.95, 0.13), [0.38, 0.38, 0.1], '#a9ecff', [HALF, 0, -turn]);
    }
    const [middle, long] = [(from + to) / 2, to - from];
    const run = (y: number, high: number, out: number, colour: string, glow = false) =>
      brush.box(
        glow ? 'glow' : 'gloss',
        turn === 0
          ? [middle, y, z + out]
          : turn === Math.PI
            ? [middle, y, z - out]
            : [z + Math.sign(z) * out, y, middle],
        [long, high, 0.16],
        colour,
        [0, turn, 0],
      );
    run(0.4, 0.8, 0.05, NAVY);
    run(2.84, 0.16, 0.06, ORANGE);
  };
  const [left, right] = doors;
  wall(-side, left - 1.35, front, 0, false);
  wall(left + 1.35, right - 1.35, front, 0, true);
  wall(right + 1.35, side, front, 0, false);
  wall(-side, side, back, Math.PI, true);
  wall(back, front, side, HALF, true);
  wall(back, front, -side, -HALF, true);
  // Corners like fat pipes, and a thick rounded edge round a flat roof.
  for (const x of [-side, side]) {
    for (const z of [back, front]) {
      brush.can('gloss', [x, 2.35, z], [0.38, 0.42, 4.7], NAVY);
      brush.dome('gloss', [x, 4.98, z], 0.44, ORANGE);
    }
  }
  part.box('gloss', [side * 2, 0.16, front - back], {
    at: [0, 4.62, (front + back) / 2],
    colour: '#9aa5b8',
  });
  for (const [a, b] of [
    [
      [-side, front],
      [side, front],
    ],
    [
      [-side, back],
      [side, back],
    ],
    [
      [-side, back],
      [-side, front],
    ],
    [
      [side, back],
      [side, front],
    ],
  ] as const) {
    brush.rod('gloss', [a[0], 4.72, a[1]], [b[0], 4.72, b[1]], 0.27, HULL);
    brush.rod(
      'glow',
      [a[0] * 1.022, 4.5, a[1] + Math.sign(a[1]) * 0.1],
      [b[0] * 1.022, 4.5, b[1] + Math.sign(b[1]) * 0.1],
      0.06,
      NEON,
    );
  }

  // Airlocks round the doors of the track.
  for (const x of doors) {
    brush.skin(
      'gloss',
      [28, 3],
      (u, v) => {
        const angle = (u - 0.5) * Math.PI;
        const out = [1.03, 1.03, 1.42, 1.5][Math.round(v * 3)] as number;
        const deep = [0, 0.34, 0.3, 0][Math.round(v * 3)] as number;
        const squared = (value: number) => Math.sign(value) * Math.abs(value) ** 0.6;
        return [
          x + squared(Math.sin(angle)) * out,
          Math.max(0, squared(Math.cos(angle)) * (2.7 + (out - 1.03))),
          front + deep + 0.02,
        ];
      },
      NAVY,
      true,
    );
    brush.box('gloss', [x, 2.72, front + 0.03], [2.1, 0.12, 0.1], NAVY);
    for (const lamp of upTo(7)) {
      const angle = (lamp / 6 - 0.5) * 2.6;
      const squared = (value: number) => Math.sign(value) * Math.abs(value) ** 0.6;
      brush.ball(
        'bulb',
        [x + squared(Math.sin(angle)) * 1.24, squared(Math.cos(angle)) * 2.92, front + 0.36],
        0.07,
        PAINT.bulb,
      );
    }
    // Black and yellow stripes beside each airlock warn that saucers are coming.
    for (const edge of [-1, 1]) {
      for (const stripe of upTo(6)) {
        brush.box(
          'gloss',
          [x + edge * 1.03, 0.22 + stripe * 0.42, front - 0.09],
          [0.07, 0.4, 0.22],
          stripe % 2 ? '#1c1f28' : PAINT.yellow,
        );
      }
    }
  }

  // Mission control: a great dome, with its windows lit, on a drum over the front.
  const top = 4.7;
  brush.turned(
    'gloss',
    [0, top, -1.6],
    [
      [3.75, 0],
      [3.75, 0.7],
      [3.55, 0.95],
      [3.2, 1],
      [0, 1],
    ],
    HULL,
  );
  for (const at of circle(pick(detail, 20, 14, 0), 3.76, top + 0.42)) {
    const angle = Math.atan2(at[0], at[2]);
    brush.box('bulb', [at[0], at[1], at[2] - 1.6], [0.62, 0.36, 0.06], '#ffdf9a', [0, angle, 0]);
  }
  dome(brush, [0, top + 0.95, -1.6], 3.05, '#3f9fd8');
  brush.can('gloss', [0, top + 4.1, -1.6], [0.2, 0.34, 0.36], ORANGE);
  brush.rod('metal', [0, top + 4.2, -1.6], [0, top + 5.7, -1.6], 0.045, PAINT.steel);
  brush.ball('glow', [0, top + 5.75, -1.6], 0.16, '#ff6a4a');

  // The rocket, on its pad, with a tower of girders and an arm that reaches its hatch.
  const pad: Point = [6.4, top, -3.4];
  brush.can('metal', [pad[0], top + 0.12, pad[2]], [2.1, 2.3, 0.3], '#6d7688');
  brush.hoop('gloss', [pad[0], top + 0.3, pad[2]], [1.85, 0.09], PAINT.yellow, [HALF, 0, 0]);
  const tall = brush.fresh();
  rocket(tall, 4.6);
  brush.put(tall, [pad[0], top + 0.26, pad[2]], 0.5);
  const [gx, gz] = [pad[0] + 2.05, pad[2] - 0.8];
  for (const [dx, dz] of [
    [-0.45, -0.45],
    [0.45, -0.45],
    [0.45, 0.45],
    [-0.45, 0.45],
  ] as const) {
    brush.rod('metal', [gx + dx, top, gz + dz], [gx + dx, top + 8, gz + dz], 0.06, '#d8452f');
  }
  for (const level of upTo(8)) {
    const y = top + level;
    for (const [ax, az, bx, bz] of [
      [-1, -1, 1, -1],
      [1, -1, 1, 1],
      [1, 1, -1, 1],
      [-1, 1, -1, -1],
    ] as const) {
      const from: Point = [gx + ax * 0.45, y, gz + az * 0.45];
      const to: Point = [gx + bx * 0.45, y + 1, gz + bz * 0.45];
      brush.rod('metal', from, to, 0.03, '#d8452f');
      brush.rod('metal', [to[0], y + 1, to[2]], [from[0], y + 1, from[2]], 0.035, '#d8452f');
    }
  }
  for (const y of [top + 3.2, top + 5.4]) {
    brush.box('metal', [pad[0] + 1.35, y, gz + 0.45], [1.2, 0.12, 0.34], '#d8452f', [0, 0.35, 0]);
  }
  brush.ball('bulb', [gx, top + 8.15, gz], 0.14, '#ff7a5a');

  // Two dishes and a planet share the other end of the roof.
  brush.can('gloss', [-6.7, top + 0.6, -4.2], [0.34, 0.6, 1.3], NAVY);
  const dish = brush.fresh();
  radar(dish, 1.9);
  brush.put(dish, [-6.7, top + 1.35, -4.2], 0.5);
  brush.can('gloss', [-7.9, top + 0.3, 1.2], [0.18, 0.34, 0.7], NAVY);
  const little = brush.fresh();
  radar(little, 0.95);
  brush.put(little, [-7.9, top + 0.72, 1.2], -0.5);
  brush.rod('metal', [-4.7, top, 1.9], [-4.7, top + 1.9, 1.9], 0.06, PAINT.steel);
  planet(brush, [-4.7, top + 2.4, 1.9], 0.72, '#c65ad0', '#e89ae0');
  brush.rod('metal', [4.4, top, 2.2], [4.4, top + 1.1, 2.2], 0.05, PAINT.steel);
  planet(brush, [4.4, top + 1.5, 2.2], 0.46, '#f0a03c', '#f8ca72');

  // Panels that drink in the sun, and vents.
  for (const [x, z] of [
    [-4.4, -6.4],
    [-1.6, -6.9],
    [1.4, -6.9],
  ] as const) {
    brush.rod('metal', [x, top, z], [x, top + 0.8, z], 0.07, PAINT.steel);
    brush.box('gloss', [x, top + 0.95, z], [2.3, 0.08, 1.5], '#27468f', [0.45, 0, 0]);
    for (const line of upTo(4)) {
      brush.box(
        'metal',
        [x - 0.86 + line * 0.575, top + 0.96, z],
        [0.04, 0.1, 1.5],
        PAINT.white,
        [0.45, 0, 0],
      );
    }
    brush.box('metal', [x, top + 0.96, z], [2.3, 0.1, 0.04], PAINT.white, [0.45, 0, 0]);
  }
  for (const x of [-3.2, 3.6]) {
    brush.can('gloss', [x, top + 0.3, 1.6], [0.3, 0.3, 0.6], PANEL);
    brush.dome('gloss', [x, top + 0.62, 1.6], [0.44, 0.24, 0.44], ORANGE);
  }

  // The name, on a fin of its own over the platform.
  brush.box('gloss', [0, 3.75, front + 0.2], [9.8, 1.6, 0.3], NAVY);
  for (const y of [2.98, 4.52])
    brush.rod('glow', [-4.8, y, front + 0.37], [4.8, y, front + 0.37], 0.045, NEON);
  for (const end of [-1, 1]) {
    brush.cut('gold', star(5, 0.36, 0.16), 0.1, [end * 4.36, 3.75, front + 0.36], PAINT.gold);
    brush.rod(
      'glow',
      [end * 4.2, 2.98, front + 0.37],
      [end * 4.2, 4.52, front + 0.37],
      0.045,
      NEON,
    );
  }
  nameBoard(brush, [0, 3.75, front + 0.34], 'SPACE PATROL', 0.78, {
    letters: '#ffffff',
    material: 'glow',
  });

  // The station: a control hut, and craters with visitors looking out of them.
  brush.put(booth({ wall: NAVY, roof: ORANGE, trim: HULL }, detail), [6.9, 0.08, 7.5], Math.PI);
  for (const [x, z, size] of [
    [-8.4, 7.2, 1.15],
    [-6.6, 7.9, 0.7],
    [9, 7.6, 0.75],
  ] as const) {
    brush.turned(
      'matte',
      [x, 0.05, z],
      [
        [1, 0],
        [0.86, 0.2],
        [0.7, 0.3],
        [0.6, 0.27],
        [0.5, 0.1],
        [0, 0.06],
      ],
      MOON,
      undefined,
      size,
    );
  }
  brush.put(alien(detail), [-8.4, 0.02, 7.2], 0.5, 1.05);
  brush.put(alien(detail, '#c99bff'), [9, 0, 7.6], -0.6, 0.72);
  for (const [x, z, size] of [
    [-9.6, 6.1, 0.4],
    [-7.2, 6.9, 0.26],
    [-9.4, 8.1, 0.32],
    [8.3, 8.2, 0.26],
    [9.7, 6.7, 0.34],
  ] as const) {
    brush.part.add('matte', faceted(clump([1, 0.75, 1], pick(detail, 9, 7, 5), 6, 0.2)), {
      at: [x, 0.1, z],
      size,
      colour: MOON,
      vary: 0.12,
    });
  }
  finial(part, [0, top + 5.8, -1.6], 0.12, detail);
  return part;
}

/** Deep blue with stars, and clouds of colour that drift between them. */
const sky = (x: number, y: number, z: number): string => {
  const cloud = Math.sin(x * 0.55 + z * 0.4) * Math.cos(y * 0.9 - z * 0.3 + x * 0.2);
  return cloud > 0.45 ? '#6a4a9c' : cloud > 0.1 ? '#46438c' : cloud < -0.5 ? '#2a5a92' : '#33386f';
};

/** Grey ground with craters in it. */
function moonscape(
  brush: Brush,
  [x0, z0]: readonly [number, number],
  [x1, z1]: readonly [number, number],
  craters: readonly (readonly [number, number, number])[],
): void {
  brush.skin(
    'matte',
    [Math.ceil((x1 - x0) / 0.28), Math.ceil((z1 - z0) / 0.28)],
    (u, v) => {
      const [x, z] = [x0 + (x1 - x0) * u, z0 + (z1 - z0) * v];
      const edge = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 9);
      return [x, 0.04 + edge * (0.09 + 0.05 * Math.sin(x * 2.3) * Math.sin(z * 2.9)), z];
    },
    MOON,
    true,
  );
  for (const [x, z, size] of craters) {
    brush.turned(
      'matte',
      [x, 0.08, z],
      [
        [1.05, 0],
        [0.88, 0.2],
        [0.74, 0.26],
        [0.62, 0.2],
        [0.52, 0.05],
        [0, 0.03],
      ],
      (_a, y) => (y > 0.15 ? '#c9c6d6' : y < 0.06 ? '#3a3850' : '#8f8ca2'),
      undefined,
      size,
    );
  }
}

function inside(detail: Detail): Part {
  const brush = insideBrush(detail);
  const { part } = brush;
  rooms(
    part,
    ride,
    {
      floor: { material: 'gloss', colour: '#6d7ab0' },
      ceiling: { material: 'matte', colour: '#2b2f5e' },
      walls: { material: 'matte', colour: sky },
      rail: '#7fe6ff',
      bed: '#232a4a',
    },
    detail,
  );
  stars(brush, [9.77, 0.6, -8.2], [9.77, 4.2, 3], 70);
  stars(brush, [-9.77, 0.6, -8.2], [-9.77, 4.2, 3], 70);
  stars(brush, [-9.6, 0.5, -8.37], [9.6, 4.2, -8.37], 130);
  stars(brush, [-3.9, 0.4, 3.41], [3.9, 4.2, 3.41], 50);
  stars(brush, [-9, 4.37, -8], [9, 4.37, 3], 90);
  stars(brush, [4.09, 1.4, -5.2], [4.09, 4.2, -1.3], 26);
  stars(brush, [-4.09, 1.6, -5.2], [-4.09, 4.2, 3.3], 46);
  stars(brush, [3.91, 0.6, -5.2], [3.91, 4.2, 3.3], 40);
  stars(brush, [-3.91, 0.6, -5.2], [-3.91, 4.2, 3.3], 40);

  // The launch bay: a pad, two gantries and a desk with a great many lights.
  brush.can('metal', [5, 0.17, 1.4], [1, 1.12, 0.3], '#7d8698');
  brush.hoop('gloss', [5, 0.33, 1.4], [0.9, 0.05], PAINT.yellow, [HALF, 0, 0]);
  for (const x of [4.35, 5.75]) {
    const z = x < 5 ? 2.55 : 2.75;
    for (const dx of [-0.16, 0.16])
      brush.rod('metal', [x + dx, 0, z], [x + dx, 4.3, z], 0.035, '#d8452f');
    for (const step of upTo(9)) {
      brush.rod(
        'metal',
        [x - 0.16, step * 0.48, z],
        [x + 0.16, step * 0.48 + 0.44, z],
        0.018,
        '#d8452f',
      );
      brush.box('metal', [x, step * 0.48, z], [0.4, 0.035, 0.06], '#d8452f');
    }
  }
  brush.box('gloss', [5.4, 0.45, -0.75], [1.5, 0.9, 0.5], HULL);
  brush.box('gloss', [5.4, 1.0, -0.72], [1.56, 0.1, 0.62], NAVY, [0.35, 0, 0]);
  for (const button of upTo(18)) {
    const [column, row] = [button % 6, Math.floor(button / 6)];
    brush.ball(
      'glow',
      [4.85 + column * 0.22, 1.13 - row * 0.055, -0.88 + row * 0.16],
      0.035,
      ['#ff6a4a', '#ffd24a', '#7dff9a', '#7fe6ff'][(button * 5) % 4] as string,
    );
  }
  for (const [x, colour] of [
    [4.75, '#1c5f8c'],
    [5.75, '#1c7a5a'],
  ] as const) {
    brush.box('gloss', [x, 2.05, -1.08], [0.9, 0.66, 0.08], '#232a4a');
    brush.box('glow', [x, 2.05, -1.02], [0.78, 0.54, 0.03], colour);
    brush.hose(
      'glow',
      upTo(7).map((step): Point => [
        x - 0.33 + step * 0.11,
        2.05 + Math.sin(step * 1.7 + x) * 0.14,
        -0.99,
      ]),
      0.012,
      '#d6ffe8',
    );
  }

  // The moon base.
  moonscape(
    brush,
    [4.08, -5.3],
    [6.95, -1.3],
    [
      [5, -2.4, 0.62],
      [5.6, -3.8, 0.66],
      [4.75, -4.7, 0.6],
      [6.4, -5, 0.3],
    ],
  );
  dome(brush, [4.55, 0.1, -3.45], 0.55, '#ffd27a');
  brush.rod('metal', [6.5, 0, -4.3], [6.5, 1.5, -4.3], 0.02, PAINT.white);
  brush.box('cloth', [6.5, 1.32, -4.05], [0.02, 0.34, 0.5], ORANGE);
  brush.cut('cloth', star(5, 0.12, 0.05), 0.03, [6.49, 1.32, -4.05], '#ffffff', [0, HALF, 0]);

  // Rocks lie under the asteroids, and a runway of lights crosses the repair dock.
  for (const [x, z, size] of [
    [0.2, -3.2, 0.42],
    [-0.7, -5.9, 0.5],
    [0.8, -6.5, 0.34],
    [0.6, -1.4, 0.3],
    [-0.8, -0.9, 0.26],
  ] as const) {
    part.add('matte', faceted(clump([1, 0.7, 1], pick(detail, 10, 7, 5), 7, 0.22)), {
      at: [x, 0.1, z],
      size,
      colour: '#7d6a92',
      vary: 0.12,
    });
  }
  brush.box('metal', [0, 0.12, 2.65], [7.6, 0.22, 1.4], '#6d7690');
  brush.box('gloss', [0, 0.25, 1.98], [7.6, 0.06, 0.1], PAINT.yellow);
  for (const x of upTo(12)) brush.ball('bulb', [-3.5 + x * 0.64, 0.3, 2.12], 0.045, '#9fe8ff');
  for (const [x, turn] of [
    [-3.1, 0.3],
    [3.1, -0.3],
  ] as const) {
    // Robot arms reach out from the wall.
    brush.can('gloss', [x, 1.05, 3.1], [0.22, 0.3, 1.7], ORANGE);
    brush.ball('metal', [x, 1.95, 3.1], 0.24, '#59606e');
    brush.rod('gloss', [x, 1.95, 3.1], [x - turn * 2.2, 2.9, 2.75], 0.1, HULL);
    brush.ball('metal', [x - turn * 2.2, 2.9, 2.75], 0.16, '#59606e');
    brush.rod('gloss', [x - turn * 2.2, 2.9, 2.75], [x - turn * 4.4, 2.35, 2.5], 0.08, HULL);
    for (const claw of [-1, 1]) {
      brush.rod(
        'metal',
        [x - turn * 4.4, 2.35, 2.5],
        [x - turn * 5, 2.2 + claw * 0.13, 2.45],
        0.03,
        PAINT.steel,
      );
    }
  }
  brush.hose(
    'cloth',
    [
      [-3.1, 1.9, 3.0],
      [-2.4, 0.9, 2.7],
      [-1.8, 1.7, 2.9],
      [-1.35, 1.2, 2.75],
    ],
    0.03,
    '#f2d79a',
  );

  // A field with a fence, where the visitors have found a cow.
  part.box('matte', [2.9, 0.08, 4], { at: [-5.55, 0.05, -3.3], colour: '#5f9a48' }, 0.35);
  for (const x of upTo(5)) {
    brush.box('wood', [-6.8 + x * 0.66, 0.4, -5.1], [0.08, 0.8, 0.06], '#8a6238');
  }
  for (const y of [0.35, 0.65]) brush.box('wood', [-5.5, y, -5.1], [2.8, 0.09, 0.05], '#a5784a');
  for (const [x, z] of [
    [-6.6, -2.2],
    [-4.6, -2.1],
    [-4.5, -4.5],
    [-6.7, -3.6],
  ] as const) {
    for (const blade of upTo(6)) {
      const angle = blade * 1.05;
      brush.cone(
        'leaf',
        [x + Math.sin(angle) * 0.07, 0.2, z + Math.cos(angle) * 0.07],
        [0.03, 0.26],
        '#7fbf55',
        [Math.cos(angle) * 0.35, 0, -Math.sin(angle) * 0.35],
      );
    }
  }

  // The wormhole's own light on the floor.
  for (const [ring, z] of upTo(5).map((index) => [index, -0.9 + index * 0.85] as const)) {
    brush.box('glow', [-6.55, 0.05, z], [0.5, 0.03, 0.09], ring % 2 ? '#ff5fd0' : '#5fb8ff');
    brush.box('glow', [-9.35, 0.05, z], [0.5, 0.03, 0.09], ring % 2 ? '#ff5fd0' : '#5fb8ff');
  }
  return lightUp(part, LAMPS, AMBIENT);
}

function build(detail: Detail): Parts {
  const brush = new Brush(detail);
  const make = (paint: (own: Brush) => void) => brush.make(paint);
  const leaf = (side: 1 | -1) =>
    make((own) => {
      own.box('gloss', [side * 0.485, 1.36, 0], [0.97, 2.6, 0.08], '#8b97ad');
      own.box('gloss', [side * 0.485, 1.36, 0], [0.7, 2.2, 0.11], PANEL);
      own.can('bulb', [side * 0.5, 1.9, 0], [0.2, 0.2, 0.13], '#a9ecff', [HALF, 0, 0]);
      own.hoop('gloss', [side * 0.5, 1.9, 0], [0.22, 0.04], NAVY);
      for (const stripe of upTo(4)) {
        own.box(
          'gloss',
          [side * (0.17 + stripe * 0.21), 0.35, 0],
          [0.1, 0.4, 0.13],
          stripe % 2 ? PAINT.yellow : '#1c1f28',
          [0, 0, 0.5],
        );
      }
    });
  const rock = (size: number, colour: string) =>
    make((own) => {
      own.part.add(
        'matte',
        faceted(clump([1, 0.8, 0.9], pick(detail, 13, 8, 5), pick(detail, 9, 6, 4), 0.24)),
        { size, colour, vary: 0.1 },
      );
      for (const [x, y, z] of [
        [0.5, 0.35, 0.6],
        [-0.6, 0.2, 0.5],
        [0.1, -0.5, -0.6],
      ] as const) {
        own.ball('matte', [x * size, y * size, z * size], size * 0.2, '#4a3a5e');
      }
    });
  const pilot = alien(detail, '#ff9ad0');
  return {
    static: outside(detail),
    inside: inside(detail),
    car: saucer(detail),
    'door-left': leaf(1),
    'door-right': leaf(-1),
    ...litActors(
      ride,
      {
        rocket: make((own) => rocket(own, 1)),
        flame: make((own) => {
          for (const [index, [x, , z]] of circle(5, 0.12).entries()) {
            own.turned(
              'glow',
              [x, -0.42, z],
              [
                [0, 0],
                [0.06, 0.12],
                [0.09, 0.32],
                [0.05, 0.5],
              ],
              index % 2 ? '#ff9a3c' : '#ffd95a',
            );
          }
          for (const [index, [x, , z]] of circle(9, 0.34).entries()) {
            own.ball(
              'cloth',
              [x, -0.36 + (index % 3) * 0.06, z],
              0.15 + (index % 2) * 0.05,
              '#f2ece6',
            );
          }
        }),
        controller: alien(detail, '#7fd0ff'),
        dish: make((own) => {
          own.rod('metal', [0, 0.75, 0], [0, 0, 0], 0.03, PAINT.steel);
          radar(own, 0.5);
        }),
        alien: alien(detail),
        rover: make((own) => {
          own.box('gloss', [0, 0.36, 0], [0.62, 0.16, 1.05], HULL);
          own.box('gold', [0, 0.5, -0.25], [0.5, 0.18, 0.4], PAINT.brass);
          for (const x of [-0.36, 0.36]) {
            for (const z of [-0.36, 0.36]) {
              own.can('matte', [x, 0.2, z], [0.2, 0.2, 0.16], '#2b2d38', [0, 0, HALF]);
              own.can('gloss', [x * 1.02, 0.2, z], [0.1, 0.1, 0.17], ORANGE, [0, 0, HALF]);
            }
          }
          own.rod('metal', [0.18, 0.5, 0.3], [0.18, 1.0, 0.36], 0.022, PAINT.steel);
          own.box('gloss', [0.18, 1.04, 0.38], [0.24, 0.14, 0.14], NAVY);
          own.ball('glow', [0.18, 1.04, 0.46], 0.05, NEON);
        }),
        asteroid: rock(0.62, '#8f7aa8'),
        'asteroid-small': rock(0.3, '#a58a72'),
        ringed: make((own) => planet(own, [0, 0, 0], 0.68, '#ef8a4a', '#ffc27a')),
        comet: make((own) => {
          own.ball('glow', [0, 0, 0], 0.17, '#e8fbff');
          for (const step of upTo(7)) {
            own.ball(
              'glow',
              [0.2 + step * 0.17, step * 0.02, 0],
              0.13 - step * 0.016,
              step < 3 ? '#9fe8ff' : '#5f8fe0',
            );
          }
        }),
        astronaut: astronaut(detail),
        satellite: make((own) => {
          own.can('gold', [0, 0, 0], [0.24, 0.24, 0.6], PAINT.brass);
          own.dome('gloss', [0, 0.3, 0], 0.24, HULL);
          for (const side of [-1, 1]) {
            own.rod('metal', [0, 0, 0], [side * 0.42, 0, 0], 0.025, PAINT.steel);
            own.box('gloss', [side * 0.8, 0, 0], [0.78, 0.44, 0.04], '#2c4c9c');
            for (const line of upTo(4))
              own.box('metal', [side * (0.5 + line * 0.2), 0, 0], [0.02, 0.46, 0.06], PAINT.steel);
          }
          own.rod('metal', [0, 0.5, 0], [0, 0.85, 0], 0.014, PAINT.steel);
          own.ball('glow', [0, 0.88, 0], 0.045, '#ff6a4a');
        }),
        spark: make((own) => {
          for (const ray of upTo(6)) {
            own.box('glow', [0, 0, 0], [0.3 - (ray % 2) * 0.1, 0.018, 0.018], '#fff2b0', [
              0,
              0,
              (ray / 6) * Math.PI,
            ]);
          }
        }),
        mothership: make((own) => {
          own.turned(
            'gloss',
            [0, 0, 0],
            [
              [0.3, -0.16],
              [0.72, -0.12],
              [1.18, 0.02],
              [1.2, 0.07],
              [0.8, 0.22],
              [0.42, 0.28],
            ],
            '#b9a7e8',
          );
          own.dome('glow', [0, 0.25, 0], [0.44, 0.38, 0.44], '#7dffb0');
          own.can('glow', [0, -0.16, 0], [0.3, 0.3, 0.05], '#d6ffb0');
          for (const [index, at] of circle(12, 1.08, -0.05).entries()) {
            own.ball('glow', at, 0.075, index % 2 ? '#ffd24a' : '#ff7ab8');
          }
        }),
        cow: cow('#4a3428', detail === 0 ? 1 : 2),
        beam: make((own) => {
          // Rings of light, because nothing in the park is half see-through.
          for (const step of upTo(8)) {
            const y = 0.12 + step * 0.36;
            own.hoop('glow', [0, y, 0], [0.92 - step * 0.075, 0.018], '#b6ff7a', [HALF, 0, 0]);
          }
        }),
        pilot,
        ring: make((own) => {
          own.hoop('glow', [0, 0, 0], [1.62, 0.055], '#5fb8ff');
          for (const step of upTo(24)) {
            const angle = (step / 24) * TAU;
            own.ball(
              'glow',
              [Math.sin(angle) * 1.62, Math.cos(angle) * 1.62, 0],
              0.09,
              step % 2 ? '#ff5fd0' : '#ffffff',
            );
          }
        }),
        galaxy: make((own) => {
          own.ball('glow', [0, 0, 0], [0.24, 0.24, 0.05], '#fff2c9');
          for (const arm of upTo(3)) {
            for (const step of upTo(16)) {
              const angle = (arm / 3) * TAU + step * 0.2;
              const out = 0.22 + step * 0.07;
              const size = 0.1 - step * 0.0045;
              own.ball(
                'glow',
                [Math.sin(angle) * out, Math.cos(angle) * out, 0],
                [size, size, 0.03],
                ['#ffb0ea', '#c08aff', '#7fb8ff'][Math.floor(step / 5.4)] as string,
              );
            }
          }
        }),
      },
      LAMPS,
      AMBIENT,
    ),
  };
}

export default { build, shading: 0.55 } satisfies ModelSource;
