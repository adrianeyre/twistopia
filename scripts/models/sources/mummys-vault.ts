import { Brush, HALF, TAU, circle, curved, outline, upTo } from '../kit/brush.ts';
import type { Flat, Point } from '../kit/brush.ts';
import { courses } from '../kit/castle.ts';
import type { Stone } from '../kit/castle.ts';
import {
  crags,
  insideBrush,
  litActors,
  nameBoard,
  outerWalls,
  planOf,
  rooms,
  station,
} from '../kit/dark.ts';
import { treasure } from '../kit/dragon.ts';
import { PAINT } from '../kit/fairground.ts';
import { arm, doll, figure } from '../kit/folk.ts';
import type { Look } from '../kit/folk.ts';
import { pick } from '../kit/part.ts';
import type { Detail, ModelSource, Part, Parts } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';
import { definitionFor, lightUp } from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { palm } from '../kit/scenery.ts';
import { blend, carve, egg, limb, mirrored } from '../kit/sculpt.ts';

const ride = definitionFor('mummys-vault', 'dark-ride');
const plan = planOf(ride);

const SAND: Stone = { shades: ['#dcb676', '#d2a967', '#e4c287'], trim: '#efd6a2' };
const TOMB: Stone = { shades: ['#c79f68', '#bd945d', '#d0aa74'], trim: '#e0c08a' };
const GOLD = '#eab63c';
const LAPIS = '#2a4fa0';
const TEAL = '#2f9a94';
const BRICK = '#b8452f';
const JET = '#2a2632';
const LINEN = '#e9dfc4';

const LAMPS: readonly Lamp[] = [
  { at: [11, 3, 3], colour: '#ffc070', reach: 4, power: 0.9 },
  { at: [7, 3.2, 1.4], colour: '#ffb860', reach: 4.4, power: 1.3 },
  { at: [2.4, 2.8, 3.6], colour: '#8fe0c0', reach: 3.8, power: 1.1 },
  { at: [2, 3.2, 0.6], colour: '#ffb860', reach: 4, power: 1 },
  { at: [-3.2, 3, 1.2], colour: '#a8e070', reach: 4.2, power: 1.2 },
  { at: [-7, 3.2, 3], colour: '#ffb860', reach: 4, power: 0.9 },
  { at: [-7.6, 3.2, -2.6], colour: '#ffb860', reach: 3.6, power: 0.8 },
  { at: [-2.4, 2.6, -3.7], colour: '#9fc8ff', reach: 4.2, power: 1.3 },
  { at: [3.4, 3, -3.9], colour: '#ffd27a', reach: 4.2, power: 1.5 },
  { at: [3.4, 2.6, -1.6], colour: '#ffb860', reach: 3.6, power: 0.8 },
  { at: [10.4, 3.4, -3], colour: '#ff9a5a', reach: 4.6, power: 1.2 },
  { at: [10.4, 3.6, -7.4], colour: '#ffb860', reach: 4.4, power: 1.1 },
  { at: [2, 3, -7.4], colour: '#ff9ac8', reach: 4.4, power: 1.3 },
  { at: [-6.6, 2.6, -7], colour: '#ffa048', reach: 4.4, power: 1.5 },
  { at: [-11, 3, -5.6], colour: '#ffb860', reach: 4, power: 0.9 },
  { at: [-11, 3, 1], colour: '#ffb860', reach: 4.6, power: 1 },
];
const AMBIENT = '#94858a';

const PHARAOH: Look = {
  skin: '#b87b4a',
  coat: '#f4ecd8',
  trim: LAPIS,
  hat: 'pharaoh',
  skirt: true,
};
const FANNER: Look = {
  skin: '#8a5634',
  coat: '#f4ecd8',
  trim: TEAL,
  hair: '#16121a',
  skirt: true,
};
const PIPER: Look = {
  skin: '#a56c42',
  coat: BRICK,
  trim: GOLD,
  hair: '#1f1614',
  skirt: true,
};
const RUNNER: Look = {
  skin: '#f0c49c',
  coat: '#c9a36a',
  trim: '#8a6238',
  legs: '#8a7048',
  hair: '#6b3f20',
  hat: 'cap',
  hatColour: '#8a6238',
};

/** Picture writing: rows of simple signs on a wall, facing +Z. The middle of the top is `at`. */
function writing(
  brush: Brush,
  at: Point,
  [across, rows]: Flat,
  size: number,
  turn = 0,
  start = 0,
): void {
  if (brush.detail > 0) return;
  const own = brush.fresh();
  const paints = [LAPIS, BRICK, TEAL, JET];
  for (const row of upTo(rows)) {
    for (const column of upTo(across)) {
      const index = start + row * 7 + column * 3 + ((row * column) % 5);
      const [x, y] = [(column - (across - 1) / 2) * size * 1.35, -row * size * 1.45];
      const paint = paints[index % 4] as string;
      const s = size;
      const bar = (dx: number, dy: number, w: number, h: number, lean = 0) =>
        own.part.box('matte', [w * s, h * s, 0.02], {
          at: [x + dx * s, y + dy * s, 0.005],
          turn: [0, 0, lean],
          colour: paint,
        });
      const ring = (dx: number, dy: number, r: number) =>
        own.part.add('matte', own.ringOf(r * s, 0.05 * s, 9), {
          at: [x + dx * s, y + dy * s, 0.012],
          colour: paint,
        });
      const kind = index % 7;
      if (kind === 0) {
        ring(0, 0.24, 0.17);
        bar(0, -0.2, 0.11, 0.5);
        bar(0, -0.02, 0.46, 0.1);
      } else if (kind === 1) {
        ring(0, 0, 0.2);
        bar(0, 0.3, 0.66, 0.08, 0.12);
        bar(0.12, -0.33, 0.08, 0.26, 0.4);
      } else if (kind === 2) {
        for (const wave of [-0.28, 0, 0.28]) {
          bar(wave, 0.1, 0.2, 0.08, 0.7);
          bar(wave + 0.13, 0.1, 0.2, 0.08, -0.7);
          bar(wave, -0.18, 0.2, 0.08, 0.7);
          bar(wave + 0.13, -0.18, 0.2, 0.08, -0.7);
        }
      } else if (kind === 3) {
        bar(0, 0.05, 0.5, 0.2, 0.35);
        bar(0.24, 0.26, 0.18, 0.16);
        bar(-0.05, -0.24, 0.06, 0.3);
        bar(0.08, -0.24, 0.06, 0.3);
      } else if (kind === 4) {
        for (const step of upTo(3)) bar(0, -0.26 + step * 0.22, 0.66 - step * 0.2, 0.18);
      } else if (kind === 5) {
        ring(0, 0.05, 0.24);
        bar(0, 0.05, 0.14, 0.14, 0.78);
      } else {
        bar(-0.2, 0, 0.1, 0.7);
        bar(0, 0, 0.1, 0.5);
        bar(0.2, 0, 0.1, 0.7);
      }
    }
  }
  brush.put(own, at, turn);
}

/** A great column with a painted capital like an open flower. */
function column(brush: Brush, at: Point, high: number, radius: number): void {
  brush.turned(
    'matte',
    at,
    [
      [radius * 1.4, 0],
      [radius * 1.4, 0.16],
      [radius * 1.05, 0.2],
      [radius, high * 0.7],
      [radius * 1.1, high * 0.72],
      [radius * 1.02, high * 0.78],
      [radius * 1.65, high - 0.14],
      [radius * 1.65, high],
    ],
    (_x, y) => {
      const share = y / high;
      if (share > 0.77) return share > 0.95 ? GOLD : TEAL;
      if (share > 0.68) return GOLD;
      return SAND.shades[Math.floor(y / 0.5) % 3] as string;
    },
  );
  if (!brush.isNear) return;
  for (const [y, colour] of [
    [high * 0.62, BRICK],
    [high * 0.57, LAPIS],
    [0.5, LAPIS],
  ] as const) {
    brush.can('matte', [at[0], at[1] + y, at[2]], [radius * 1.04, radius * 1.05, 0.12], colour);
  }
}

/** A bowl of fire on a tall stand. */
function brazier(brush: Brush, at: Point, high: number): void {
  const own = brush.fresh();
  for (const [x, , z] of circle(3, 0.3)) {
    own.rod('gold', [x, 0, z], [x * -0.4, high, z * -0.4], 0.035, PAINT.brass);
  }
  own.turned(
    'gold',
    [0, high - 0.08, 0],
    [
      [0.06, 0],
      [0.26, 0.08],
      [0.38, 0.3],
      [0.32, 0.29],
      [0, 0.2],
    ],
    PAINT.gold,
  );
  own.cone('glow', [0, high + 0.5, 0], [0.24, 0.62], '#ff8a2c');
  own.cone('glow', [0.08, high + 0.42, 0.1], [0.14, 0.42], '#ffd76a');
  brush.put(own, at);
}

/** A sitting jackal, in black and gold, that faces +Z. About 1.5 units tall. */
function jackalSeat(brush: Brush, cell = 0.07): void {
  brush.form(
    'gloss',
    blend(
      0.08,
      egg([0, 0.55, -0.22], [0.26, 0.42, 0.36]),
      egg([0, 0.86, 0.02], [0.2, 0.32, 0.2]),
      limb([0, 1.02, 0.04], [0, 1.32, 0.14], 0.13, 0.12),
      limb([0, 1.4, 0.16], [0, 1.32, 0.52], 0.13, 0.05),
      mirrored(limb([0.12, 0.7, 0.12], [0.14, 0.06, 0.24], 0.085, 0.06)),
      mirrored(limb([0.2, 0.3, -0.24], [0.22, 0.06, 0.12], 0.14, 0.07)),
      mirrored(limb([0.085, 1.46, 0.08], [0.14, 1.84, 0.02], 0.06, 0.025)),
    ),
    [-0.42, -0.04, -0.66],
    [0.42, 1.92, 0.62],
    cell,
    JET,
  );
  brush.can('gold', [0, 1.05, 0.05], [0.16, 0.22, 0.16], GOLD, [0.25, 0, 0]);
  for (const side of [-1, 1]) {
    brush.ball('glow', [side * 0.09, 1.43, 0.26], [0.03, 0.024, 0.04], '#ffe27a');
    brush.ball('gold', [side * 0.125, 1.68, 0.075], [0.03, 0.11, 0.02], GOLD, [0, 0, side * -0.14]);
  }
}

/** The face of a king, with a striped cloth over his hair. It faces +Z and is 5.6 m tall. */
function mask(brush: Brush): void {
  const { detail } = brush;
  // The cloth spreads to the shoulders in stripes of gold and blue.
  const stripes = pick(detail, 13, 9, 5);
  for (const row of upTo(stripes)) {
    const share = row / (stripes - 1);
    const y = 5.0 - share * 4.7;
    const wide = share < 0.25 ? 1.35 + share * 2.6 : 2.0 + (share - 0.25) * 1.15;
    const deep = share < 0.25 ? 0.9 + share : 1.15;
    const tall = 4.9 / stripes;
    const colour = row % 2 ? LAPIS : GOLD;
    if (share < 0.3) {
      brush.can('gloss', [0, y, -0.35], [wide * 0.96, wide, tall], colour);
      continue;
    }
    for (const side of [-1, 1]) {
      brush.box(
        'gloss',
        [side * (wide - 0.62), y, -0.2],
        [1.3, tall, deep],
        colour,
        [0, side * 0.22, 0],
        0,
        0.06,
      );
    }
  }
  brush.box('gloss', [0, 2.4, -0.7], [2.6, 4.6, 0.8], LAPIS);
  brush.dome('gloss', [0, 5.1, -0.35], [1.3, 0.62, 1.3], GOLD);
  brush.can('gold', [0, 4.3, -0.16], [1.36, 1.42, 0.34], GOLD);
  brush.form(
    'gold',
    carve(
      0.04,
      blend(
        0.16,
        egg([0, 2.95, 0.15], [1.05, 1.45, 0.95]),
        egg([0, 1.8, 0.42], [0.55, 0.45, 0.6]),
        limb([0, 3.4, 1.05], [0, 2.85, 1.28], 0.12, 0.2),
        mirrored(egg([0.17, 2.8, 1.12], [0.13, 0.1, 0.13])),
        mirrored(limb([0.18, 3.62, 0.98], [0.82, 3.55, 0.62], 0.1, 0.08)),
        egg([0, 2.34, 1.02], [0.36, 0.1, 0.16]),
        egg([0, 2.2, 1.0], [0.3, 0.09, 0.15]),
      ),
      mirrored(egg([0.46, 3.28, 1.02], [0.3, 0.13, 0.14])),
      limb([-0.36, 2.27, 1.2], [0.36, 2.27, 1.2], 0.025, 0.025),
    ),
    [-1.3, 1.2, -0.4],
    [1.3, 4.5, 1.6],
    pick(detail, 0.085, 0.1, 0.12),
    '#f0be48',
  );
  for (const side of [-1, 1]) {
    // Painted eyes, with the long line that goes out from each corner.
    brush.ball('glow', [side * 0.46, 3.28, 0.86], [0.27, 0.12, 0.13], '#fff4d0');
    brush.ball('gloss', [side * 0.44, 3.28, 0.965], [0.1, 0.12, 0.05], JET);
    brush.hose(
      'gloss',
      [
        [side * 0.16, 3.26, 1.02],
        [side * 0.46, 3.44, 1.02],
        [side * 0.8, 3.3, 0.78],
        [side * 1.08, 3.22, 0.42],
      ],
      0.045,
      LAPIS,
    );
    brush.hose(
      'gloss',
      [
        [side * 0.2, 3.7, 1.08],
        [side * 0.52, 3.8, 0.98],
        [side * 0.88, 3.66, 0.66],
      ],
      0.06,
      LAPIS,
    );
    brush.ball('gold', [side * 1.1, 2.95, 0.0], [0.14, 0.32, 0.2], '#f0be48');
  }
  // The false beard, in plaits, and a broad collar of beads.
  for (const row of upTo(pick(detail, 6, 4, 2))) {
    brush.can(
      'gloss',
      [0, 1.36 - row * 0.2, 0.86 + row * 0.03],
      [0.24 - row * 0.012, 0.26 - row * 0.012, 0.19],
      row % 2 ? GOLD : LAPIS,
    );
  }
  // A cobra and a vulture rise over the brow.
  for (const [x, head] of [
    [-0.2, '#2f9a94'],
    [0.2, GOLD],
  ] as const) {
    brush.hose(
      'gold',
      [
        [x, 4.35, 1.1],
        [x, 4.75, 1.32],
        [x, 5.15, 1.22],
        [x, 5.3, 1.42],
      ],
      0.1,
      GOLD,
    );
    brush.ball('gloss', [x, 4.95, 1.33], [0.2, 0.28, 0.07], head);
    brush.ball('gold', [x, 5.32, 1.48], [0.09, 0.08, 0.15], GOLD);
  }
}

function outside(detail: Detail): Part {
  const brush = new Brush(detail);
  const { part } = brush;
  const { side, front, back, doors, half } = plan;
  station(part, ride, plan, { ground: '#e3c78e', boards: '#a9783f' }, detail);
  const paint = courses(SAND, 0.62);
  const high = 5;
  outerWalls(part, plan, { high, colour: (x, y, z) => paint(x, y, z) }, detail);
  const depth = front - back;
  const middle = (front + back) / 2;
  // Each step of the pyramid is a course of great blocks, with a lip.
  const steps: readonly [number, number][] = upTo(5).map((step) => [
    side + 0.12 - step * 2.15,
    depth / 2 + 0.12 - step * 1.45,
  ]);
  const rise = 1.75;
  steps.forEach(([wide, deep], step) => {
    const y = high + (step - 1) * rise;
    const centre = middle - step * 0.12;
    if (step > 0) {
      part.box(
        'matte',
        [wide * 2, rise, deep * 2],
        { at: [0, y + rise / 2, centre], colour: (px, py, pz) => paint(px, py, pz) },
        pick(detail, 1.3, 2.6, 9),
      );
    }
    part.box('matte', [wide * 2 + 0.24, 0.2, deep * 2 + 0.24], {
      at: [0, y + rise - 0.02, centre],
      colour: SAND.trim,
    });
    if (detail === 2) return;
    // Loose blocks stand out from the face, and joints run between the courses.
    for (const index of upTo(pick(detail, 34 - step * 5, 12 - step * 2, 0))) {
      const face = index % 4;
      const share = ((index * 0.618) % 1) * 1.8 - 0.9;
      const tall = 0.4 + (index % 3) * 0.55;
      const onSide = face > 1;
      const sign = face % 2 ? 1 : -1;
      const x = onSide ? sign * wide : share * wide;
      const z = centre + (onSide ? share * deep : sign * deep);
      if (!onSide && sign > 0 && step === 0 && (Math.abs(x) < 5.8 || Math.abs(x) > 9)) continue;
      part.box('matte', onSide ? [0.14, 0.5, 1.05] : [1.05, 0.5, 0.14], {
        at: [x, y + tall, z],
        colour: SAND.shades[index % 3] as string,
        vary: 0.07,
      });
    }
  });
  const crown = high + 4 * rise;
  // The golden top, which shines at night.
  brush.can('gold', [0, crown + 1.25, middle - 0.5], [0, 2.1, 2.5], GOLD, [0, Math.PI / 4, 0], 4);
  brush.ball('glow', [0, crown + 2.6, middle - 0.5], 0.24, '#fff0b0');

  // The king's face looks out from the front of the pyramid, between two jackals.
  const king = brush.fresh();
  mask(king);
  brush.part.join(king.part, { at: [0, high + 0.1, front - 1.35], size: 1.12 });
  for (const end of [-1, 1]) {
    const jackal = brush.fresh();
    jackalSeat(jackal, 0.075);
    brush.box('matte', [end * 7.2, high + 0.42, front - 0.75], [1.5, 0.7, 1.7], SAND.trim);
    brush.put(jackal, [end * 7.2, high + 0.76, front - 0.75], 0, 1.75);
    brazier(brush, [end * 4.3, high + 0.12, front - 0.7], 1.1);
    brazier(brush, [end * 11.2, high + 0.12, front - 0.8], 1.1);
  }

  // Doorways: leaning jambs, a deep lintel with a winged sun, and picture writing.
  for (const x of doors) {
    for (const end of [-1, 1]) {
      brush.box('matte', [x + end * 1.36, 1.5, front + 0.14], [0.66, 3, 0.5], SAND.trim, [
        0,
        0,
        end * 0.05,
      ]);
      writing(brush, [x + end * 1.36, 2.55, front + 0.4], [1, 5], 0.34, 0, end + 3);
    }
    brush.box('matte', [x, 3.12, front + 0.18], [3.7, 0.56, 0.62], SAND.trim);
    brush.box('gloss', [x, 3.52, front + 0.22], [4, 0.26, 0.8], LAPIS);
    brush.ball('gold', [x, 3.12, front + 0.52], [0.24, 0.24, 0.1], GOLD);
    for (const end of [-1, 1]) {
      for (const feather of upTo(4)) {
        brush.box(
          'gloss',
          [x + end * (0.62 + feather * 0.04), 3.24 - feather * 0.09, front + 0.51],
          [1.0 - feather * 0.2, 0.075, 0.04],
          [TEAL, BRICK, LAPIS, GOLD][feather] as string,
          [0, 0, end * 0.1],
        );
      }
    }
  }
  nameBoard(brush, [0, 4.2, front + 0.24], 'MUMMY’S VAULT', 0.86, {
    board: '#23366e',
    letters: '#ffdc82',
  });
  // Between the doors, painted pillars and panels of writing.
  for (const x of [-9, -6.2, -3.1, 0, 3.1, 6.2, 9]) {
    column(brush, [x, 0.05, front + 0.3], 3.2, 0.22);
  }
  brush.box('gloss', [0, 3.34, front + 0.3], [18.8, 0.2, 0.62], TEAL);
  brush.box('gold', [0, 3.48, front + 0.3], [18.9, 0.09, 0.7], GOLD);
  for (const [index, x] of [-7.6, -4.65, -1.55, 1.55, 4.65, 7.6].entries()) {
    writing(brush, [x, 2.65, front + 0.03], [4, 4], 0.42, 0, index * 5);
  }
  for (const face of [-1, 1]) {
    for (const [index, z] of [-7.6, -4.2, -0.8, 2.6].entries()) {
      brush.box('matte', [face * (side + 0.04), 2.3, z], [0.12, 2.6, 2.1], SAND.trim);
      writing(brush, [face * (side + 0.11), 3.1, z], [3, 4], 0.44, face * HALF, index * 4);
    }
  }
  for (const [index, x] of [-9.6, -4.8, 0, 4.8, 9.6].entries()) {
    brush.box('matte', [x, 2.3, back - 0.04], [2.4, 2.6, 0.12], SAND.trim);
    writing(brush, [x, 3.1, back - 0.11], [3, 4], 0.44, Math.PI, index * 4 + 1);
  }

  // Sand has blown against the walls, and palms and pots stand by the station.
  for (const [x, z, wide, deep] of [
    [-side + 1, back - 0.1, 2.6, 0.42],
    [side - 3, back - 0.1, 3.2, 0.42],
    [side + 0.15, -4, 0.42, 2.6],
    [-side - 0.15, 1, 0.42, 3],
  ] as const) {
    part.add(
      'matte',
      clump([wide, 0.55, deep], pick(detail, 18, 10, 6), pick(detail, 8, 5, 3), 0.08),
      {
        at: [x, 0.02, z],
        colour: '#ecd29a',
      },
    );
  }
  for (const end of [-1, 1]) {
    const x = end * (half[0] - 1.5);
    const z = half[1] - 1.5;
    part.add('matte', clump([1.35, 0.3, 1], pick(detail, 18, 10, 6), pick(detail, 8, 5, 3), 0.08), {
      at: [x, 0.05, z],
      colour: '#ecd29a',
    });
    palm(part, [x + end * 0.2, 0.2, z - 0.1], 3.5, end * -0.35, detail);
    obelisk(brush, [end * (half[0] - 3.3), 0.05, half[1] - 1.4], 3.7);
    for (const [dx, dz, size] of [
      [-0.75, 0.35, 0.8],
      [-0.25, 0.62, 0.55],
    ] as const) {
      pot(brush, [x + end * dx, 0.24, z + dz], size, dx < -0.5 ? '#c4683a' : TEAL);
    }
  }
  return part;
}

function obelisk(brush: Brush, at: Point, high: number): void {
  const own = brush.fresh();
  own.box('matte', [0, 0.16, 0], [0.86, 0.32, 0.86], SAND.trim);
  own.can('matte', [0, high / 2, 0], [0.3, 0.46, high - 0.5], '#d8967a', [0, Math.PI / 4, 0], 4);
  own.can('gold', [0, high - 0.02, 0], [0, 0.3, 0.5], GOLD, [0, Math.PI / 4, 0], 4);
  const signs = own.fresh();
  writing(signs, [0, 0, 0], [1, 6], 0.32, 0, 2);
  own.part.join(signs.part, { at: [0, high * 0.8, 0.245], turn: [-0.036, 0, 0] });
  brush.put(own, at);
}

function pot(brush: Brush, at: Point, high: number, colour: string): void {
  brush.turned(
    'gloss',
    at,
    (
      [
        [0.14, 0],
        [0.34, 0.26],
        [0.38, 0.5],
        [0.2, 0.78],
        [0.17, 0.88],
        [0.25, 1],
        [0.17, 0.97],
        [0, 0.8],
      ] as const
    ).map(([x, y]): Flat => [x * high, y * high]),
    (_x, y) => (y > high * 0.44 && y < high * 0.6 ? '#f0d9a8' : colour),
  );
}

/** A golden barge for four, with a high prow like a lotus, that faces -Z. */
function barge(detail: Detail): Part {
  const brush = new Brush(detail);
  const wide = (v: number) => 0.66 * Math.max(0, 1 - Math.abs(2 * v - 1) ** 3.4) ** 0.6;
  const keel = (v: number) => 0.16 + Math.abs(2 * v - 1) ** 3 * 0.42;
  const rim = (v: number) => 0.68 + Math.abs(2 * v - 1) ** 3 * 0.34;
  const point = (u: number, v: number, inset: number): Point => {
    const angle = (u - 0.5) * Math.PI;
    const low = keel(v) + inset;
    return [
      Math.sin(angle) * Math.max(0, wide(v) - inset),
      low + (rim(v) - low) * (1 - Math.cos(angle)) ** 1.0,
      (v - 0.5) * 2.16 * (1 - inset * 0.5),
    ];
  };
  brush.skin(
    'gloss',
    [16, 20],
    (u, v) => point(u, v, 0),
    (_x, y, z) => {
      const line = y - Math.abs(z / 1.18) ** 3 * 0.34;
      return line > 0.56 ? GOLD : line > 0.44 ? LAPIS : '#f0c45a';
    },
  );
  brush.skin('gloss', [16, 20], (u, v) => point(u, v, 0.045), '#8a4a2c', true);
  for (const side of [-1, 1]) {
    brush.hose(
      'gold',
      upTo(11).map((step): Point => {
        const v = 0.02 + (step / 10) * 0.96;
        return [side * wide(v), rim(v), (v - 0.5) * 2.16];
      }),
      0.035,
      PAINT.gold,
    );
    // The eye that watches the way ahead.
    brush.ball('gloss', [side * 0.53, 0.6, -0.8], [0.03, 0.06, 0.12], '#fff6e0', [
      0,
      side * 0.42,
      0,
    ]);
    brush.ball('gloss', [side * 0.555, 0.6, -0.8], [0.02, 0.05, 0.05], JET, [0, side * 0.42, 0]);
    brush.twig(
      'gloss',
      [
        [side * 0.44, 0.66, -0.96],
        [side * 0.56, 0.69, -0.8],
        [side * 0.63, 0.63, -0.62],
        [side * 0.655, 0.57, -0.45],
      ],
      0.018,
      JET,
    );
    for (const jewel of upTo(6)) {
      brush.bead(
        'gloss',
        [side * 0.668, 0.62, -0.32 + jewel * 0.2],
        0.032,
        jewel % 2 ? BRICK : TEAL,
      );
    }
  }
  // Prow and stern curve up into flowers.
  for (const [end, high] of [
    [-1, 0.93],
    [1, 1.3],
  ] as const) {
    const flower: Point = [0, high, end * 0.97];
    brush.hose(
      'gold',
      [[0, 0.55, end * 0.97], [0, 0.72, end * 1.05], [0, high - 0.1, end * 1.05], flower],
      0.06,
      GOLD,
    );
    for (const [petal, colour] of [TEAL, GOLD, BRICK, GOLD, TEAL].entries()) {
      const lean = (petal - 2) * 0.42;
      brush.ball(
        'gloss',
        [flower[0] + Math.sin(lean) * 0.08, flower[1] + Math.cos(lean) * 0.08, flower[2]],
        [0.03, 0.08, 0.03],
        colour,
        [0, 0, -lean],
      );
    }
  }
  for (const z of [-0.4, 0.44]) {
    brush.box('cloth', [0, 0.5, z + 0.02], [1.14, 0.18, 0.44], BRICK);
    brush.box('cloth', [0, 0.8, z + 0.28], [1.08, 0.48, 0.09], BRICK, [0.1, 0, 0]);
    brush.box('gold', [0, 1.05, z + 0.31], [1.1, 0.05, 0.11], GOLD);
  }
  brush.box('wood', [0, 0.3, 0], [0.9, 0.05, 1.7], '#8a5c34');
  brush.rod('gold', [-0.6, 0.82, -0.7], [0.6, 0.82, -0.7], 0.024, PAINT.brass);
  brush.rod('gold', [-0.62, 0.86, 0.14], [0.62, 0.86, 0.14], 0.022, PAINT.brass);
  return brush.part;
}

/** A painted coffin that stands up, with an open front. Its foot is at the origin, facing +Z. */
const coffinShape = (size: number): Flat[] =>
  (
    [
      [-0.3, 0],
      [0.3, 0],
      [0.5, 1.35],
      [0.3, 1.6],
      [0.24, 2],
      [-0.24, 2],
      [-0.3, 1.6],
      [-0.5, 1.35],
    ] as const
  ).map(([x, y]): Flat => [x * size, 1 + (y - 1) * size]);

function mummyBody(brush: Brush, isDancing = false): void {
  const wrap = (x: number, y: number, z: number) => {
    const band = Math.sin((y + x * 0.35 + z * 0.2) * 25);
    return band > 0.55 ? '#b5a680' : band < -0.5 ? '#f4ecd6' : LINEN;
  };
  const arms = isDancing
    ? blend(
        0.03,
        limb([0.2, 1.2, 0], [0.5, 1.28, 0.05], 0.07, 0.06),
        limb([0.5, 1.28, 0.05], [0.52, 1.66, 0.12], 0.06, 0.065),
        limb([-0.2, 1.2, 0], [-0.5, 1.12, 0.05], 0.07, 0.06),
        limb([-0.5, 1.12, 0.05], [-0.55, 0.74, 0.12], 0.06, 0.065),
      )
    : mirrored(
        blend(
          0.03,
          limb([0.2, 1.2, 0.02], [0.25, 1.04, 0.16], 0.07, 0.06),
          limb([0.25, 1.04, 0.16], [0.19, 1.3, 0.3], 0.06, 0.06),
        ),
      );
  brush.form(
    'cloth',
    blend(
      0.05,
      egg([0, 1.0, 0], [0.24, 0.34, 0.17]),
      egg([0, 1.55, 0.02], [0.18, 0.2, 0.18]),
      mirrored(limb([0.1, 0.75, 0], [0.13, 0.1, 0.02], 0.1, 0.075)),
      mirrored(limb([0.13, 0.06, 0], [0.14, 0.05, 0.16], 0.07, 0.06)),
      arms,
    ),
    [-0.7, -0.03, -0.26],
    [0.7, 1.82, 0.74],
    0.055,
    wrap,
  );
  brush.box('gloss', [0, 1.57, 0.17], [0.27, 0.085, 0.07], '#3a3030');
  for (const side of [-1, 1]) {
    brush.bead('glow', [side * 0.065, 1.57, 0.21], 0.03, '#ffe27a');
  }
  // Loose ends of bandage.
  brush.twig(
    'cloth',
    [
      [0.16, 1.68, -0.05],
      [0.26, 1.6, -0.12],
      [0.24, 1.42, -0.16],
    ],
    0.022,
    LINEN,
  );
  brush.twig(
    'cloth',
    [
      [-0.2, 0.95, -0.1],
      [-0.3, 0.8, -0.14],
      [-0.27, 0.6, -0.1],
    ],
    0.022,
    LINEN,
  );
}

function inside(detail: Detail): Part {
  const brush = insideBrush(detail);
  const { part } = brush;
  const paint = courses(TOMB, 0.6);
  rooms(
    part,
    ride,
    {
      floor: { material: 'matte', colour: '#d2ae74' },
      ceiling: { material: 'matte', colour: '#7a6a72' },
      walls: { material: 'matte', colour: (x, y, z) => paint(x, y, z) },
      bed: '#8a6a44',
    },
    detail,
  );
  // Bands of colour run along the top and foot of every wall.
  const trims: readonly [Point, number, number][] = [
    [[3.85, 0, -0.42], 0, 18],
    [[3.85, 0, -0.58], Math.PI, 18],
    [[-1.6, 0, -5.57], 0, 15],
    [[-1.6, 0, -5.73], Math.PI, 15],
    [[-9.02, 0, -0.35], HALF, 10.5],
    [[-9.18, 0, -0.35], -HALF, 10.5],
    [[1.0, 0, 4.92], Math.PI, 18],
    [[0, 0, -9.88], 0, 25.4],
    [[12.78, 0, -2.5], -HALF, 14.6],
    [[-12.78, 0, -2.5], HALF, 14.6],
  ];
  trims.forEach(([at, turn, long], index) => {
    const own = brush.fresh();
    for (const [y, high, colour] of [
      [0.16, 0.32, BRICK],
      [0.38, 0.09, GOLD],
      [4.2, 0.12, GOLD],
      [4.36, 0.2, LAPIS],
      [4.52, 0.1, GOLD],
    ] as const) {
      own.part.box('matte', [long, high, 0.05], { at: [0, y, 0.025], colour });
    }
    brush.put(own, at, turn);
    // Writing goes high, where the scenes leave the wall bare.
    const count = Math.floor(long / 5);
    for (const panel of upTo(count)) {
      const along = ((panel + 0.5) / count - 0.5) * long;
      writing(
        brush,
        [at[0] + Math.cos(turn) * along, 3.75, at[2] - Math.sin(turn) * along],
        [3, 2],
        0.5,
        turn,
        index * 3 + panel * 5,
      );
    }
  });
  for (const [x, z] of [
    [9.6, -0.15],
    [4.2, -0.15],
    [0.4, -0.15],
    [-5.0, -0.5],
    [-5.2, -5.3],
    [0.5, -5.3],
    [5.9, -5.65],
    [-9.1, -5.65],
    [5.3, 4.6],
    [-0.4, 4.6],
    [-6, 4.6],
    [6.4, -9.65],
    [-3.2, -9.65],
  ] as const) {
    column(brush, [x, 0.02, z], 4.62, 0.27);
  }

  // The scarabs' hole in the wall, in a heap of sand.
  part.add('matte', clump([2.7, 0.24, 0.95], pick(detail, 20, 10, 5), pick(detail, 8, 5, 3), 0.1), {
    at: [2.4, 0.0, 4.4],
    colour: '#e2c284',
  });
  brush.ball('matte', [2.4, 1.2, 4.95], [1.2, 1.1, 0.12], '#4a3a3e');
  for (const [index, [dx, dy]] of [
    [-1.15, 0.5],
    [-1.05, 1.5],
    [-0.45, 2.15],
    [0.45, 2.2],
    [1.1, 1.55],
    [1.15, 0.55],
  ].entries()) {
    brush.box(
      'matte',
      [2.4 + (dx as number), dy as number, 4.86],
      [0.6, 0.44, 0.24],
      TOMB.shades[index % 3] as string,
      [0, 0, index * 0.6],
    );
  }

  // Baskets for the snakes, with a carpet under the player.
  for (const x of [-1.7, -3.1, -4.5]) {
    brush.turned(
      'matte',
      [x, 0.02, 0.35],
      [
        [0.3, 0],
        [0.42, 0.22],
        [0.4, 0.46],
        [0.33, 0.56],
        [0.27, 0.54],
        [0.3, 0.3],
        [0, 0.24],
      ],
      (px, y) => (Math.floor(y * 14) % 2 ? '#b9803f' : Math.sin(px * 40) > 0 ? '#d9a55a' : BRICK),
    );
  }
  brush.box('cloth', [-4.9, 0.04, 4.0], [1.6, 0.03, 1.4], BRICK);
  brush.box('cloth', [-4.9, 0.055, 4.0], [1.2, 0.02, 1.0], GOLD);
  for (const [x, z, size, colour] of [
    [-3.7, 4.5, 0.9, TEAL],
    [-3.1, 4.55, 0.65, '#c4683a'],
    [-7.8, 4.4, 1.1, '#c4683a'],
    [-8.4, 3.8, 0.8, LAPIS],
    [8.8, 4.5, 1, '#c4683a'],
    [8.1, 4.6, 0.7, TEAL],
    [7.4, 4.55, 0.85, LAPIS],
    [-8.4, -5.0, 0.9, TEAL],
    [12.2, -0.9, 1, '#c4683a'],
    [-12.1, -9.3, 1.1, LAPIS],
  ] as const) {
    pot(brush, [x, 0.02, z], size, colour);
  }

  // Coffins against the wall, for the mummies to step out of.
  for (const x of [-4, -2.4, -0.8]) {
    const own = brush.fresh();
    own.box('matte', [0, 0.06, 0.06], [1.1, 0.12, 0.72], TOMB.trim);
    own.cut('gloss', outline(coffinShape(0.9)), 0.1, [0, 0.17, -0.28], '#3a2a30');
    // The sides, as one hollow edge.
    const edge = coffinShape(0.9);
    edge.forEach((a, index) => {
      const b = edge[(index + 1) % edge.length] as Flat;
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      own.box(
        'gloss',
        [(a[0] + b[0]) / 2, 0.17 + (a[1] + b[1]) / 2, 0],
        [long + 0.05, 0.08, 0.56],
        index % 2 ? GOLD : LAPIS,
        [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])],
      );
    });
    brush.put(own, [x, 0, -5.27]);
  }

  // The throne, on a stepped stand, with heaps of gold on both sides.
  brush.box('matte', [3.4, 0.16, -5.0], [2.6, 0.3, 1.25], TOMB.trim);
  brush.box('matte', [3.4, 0.42, -5.1], [1.6, 0.24, 1.0], '#f0d9a8');
  brush.box('gold', [3.4, 0.84, -5.2], [0.9, 0.62, 0.62], GOLD);
  brush.box('gold', [3.4, 1.65, -5.5], [0.95, 1.9, 0.12], GOLD);
  brush.box('gloss', [3.4, 1.7, -5.43], [0.7, 1.5, 0.05], LAPIS);
  brush.ball('gold', [3.4, 2.66, -5.48], [0.34, 0.34, 0.08], '#ffd35a');
  for (const side of [-1, 1]) {
    brush.box('gold', [3.4 + side * 0.42, 1.2, -5.1], [0.1, 0.12, 0.6], GOLD);
    brush.ball('gold', [3.4 + side * 0.42, 1.24, -4.78], [0.09, 0.11, 0.12], GOLD);
  }
  treasure(brush, [1.35, 0.02, -5.2], [0.6, 0.45, 0.4], 46);
  treasure(brush, [5.4, 0.02, -5.2], [0.5, 0.4, 0.4], 40);
  brush.box('cloth', [3.4, 0.05, -1.35], [1.2, 0.05, 0.8], TEAL);

  // A steep passage, down which the great stone rolls, between rough walls.
  const ramp = outline([
    [0, 0],
    [7.2, 0],
    [7.2, 1.75],
    [6.4, 1.6],
    [1.4, 0.12],
  ]);
  brush.cut('matte', ramp, 2.5, [9.75, 0.02, -2.5], TOMB.shades[1], [0, HALF, 0]);
  crags(brush, [12.75, -0.65], [12.75, -9.8], [0, 4.6], 0.4, (_x, y) =>
    y > 2 ? '#b08a5a' : '#94704a',
  );
  for (const [x, z, size] of [
    [9.4, -1.0, 0.5],
    [12, -1.2, 0.6],
    [10.4, -0.9, 0.34],
    [9.3, -9.4, 0.7],
  ] as const) {
    part.add('matte', clump([1, 0.8, 1], pick(detail, 9, 6, 4), pick(detail, 6, 4, 3), 0.2), {
      at: [x, size * 0.4, z],
      size,
      colour: TOMB.shades[0],
    });
  }

  // For the ball: strings of lamps, a rug, and jars to drum on.
  brush.box('cloth', [2, 0.045, -6.55], [5, 0.03, 1.5], BRICK);
  brush.box('cloth', [2, 0.06, -6.55], [4.6, 0.02, 1.1], '#e9c98a');
  for (const index of upTo(pick(detail, 22, 11, 0))) {
    const share = index / 21;
    const drop = 0.55 * (1 - (((share * 3) % 1) * 2 - 1) ** 2);
    brush.bead(
      'glow',
      [-0.7 + share * 5.6, 3.9 - drop, -5.95],
      0.07,
      ['#ffd76a', '#ff8ab0', '#7fe0d0'][index % 3] as string,
    );
  }
  // The river under the setting sun, with reeds.
  brush.box('gloss', [-6.6, 0.12, -6.15], [4.2, 0.2, 0.9], '#2f7fa8');
  brush.box('matte', [-6.6, 2.4, -5.78], [4.4, 3.4, 0.04], '#e8854a');
  for (const [x, wide, tall] of [
    [-7.9, 1.5, 1.3],
    [-5.4, 1.9, 1.6],
  ] as const) {
    brush.cut(
      'matte',
      outline([
        [-wide / 2, 0],
        [wide / 2, 0],
        [0, tall],
      ]),
      0.05,
      [x, 0.22, -5.86],
      '#a85a38',
      [0, Math.PI, 0],
    );
  }
  for (const reed of upTo(pick(detail, 26, 12, 0))) {
    const x = -8.7 + ((reed * 0.618) % 1) * 4.2;
    const high = 0.5 + ((reed * 7) % 5) * 0.12;
    const z = -6.5 - (reed % 3) * 0.08;
    brush.twig(
      'leaf',
      [
        [x, 0.05, z],
        [x + 0.03, high * 0.6, z],
        [x + 0.08 * (reed % 2 ? 1 : -1), high, z],
      ],
      0.018,
      '#5a8a3c',
    );
    if (reed % 3 === 0)
      brush.can('matte', [x, high, z], [0.035, 0.035, 0.18], '#7a4a28', undefined, 6);
  }
  for (const [x, z] of [
    [9.9, 1.3],
    [-7.9, 0.9],
    [-10, -5.3],
    [-12, 3.6],
    [10.2, 4.2],
    [8.8, -9.3],
    [-0.6, -9.4],
    [-6.2, -9.45],
  ] as const) {
    if (Math.abs(x) > 9 && z > 0.5 && z < 1.5) continue;
    brazier(brush, [x, 0.02, z], 1.2);
  }
  return lightUp(part, LAMPS, AMBIENT);
}

function scarab(brush: Brush, size: number, shell: string): void {
  const own = brush.fresh();
  own.ball('gloss', [0, 0.09, -0.04], [0.15, 0.1, 0.2], shell);
  own.box('gold', [0, 0.17, -0.06], [0.015, 0.05, 0.3], GOLD);
  own.ball('gloss', [0, 0.08, 0.16], [0.11, 0.07, 0.07], JET);
  for (const side of [-1, 1]) {
    own.bead('glow', [side * 0.055, 0.11, 0.21], 0.018, '#ffe27a');
    for (const leg of [-0.14, 0, 0.12]) {
      own.twig(
        'gloss',
        [
          [side * 0.1, 0.07, leg],
          [side * 0.22, 0.12, leg * 1.4],
          [side * 0.27, 0.0, leg * 1.7],
        ],
        0.014,
        JET,
      );
    }
  }
  brush.put(own, [0, 0, 0], 0, size);
}

function build(detail: Detail): Parts {
  const brush = new Brush(detail);
  const make = (paint: (own: Brush) => void) => brush.make(paint);
  const leaf = (side: 1 | -1) =>
    make((own) => {
      own.box('matte', [side * 0.485, 1.33, 0], [0.96, 2.6, 0.12], '#b98a4e');
      for (const face of [-1, 1]) {
        own.box('gold', [side * 0.485, 2.45, face * 0.06], [0.9, 0.1, 0.03], GOLD);
        own.box('gold', [side * 0.485, 0.2, face * 0.06], [0.9, 0.1, 0.03], GOLD);
        writing(
          own,
          [side * 0.485, 2.1, face * 0.065],
          [2, 4],
          0.32,
          face > 0 ? 0 : Math.PI,
          side + 2,
        );
      }
    });
  const sized = (size: number, paint: (own: Brush) => void) =>
    make((own) => {
      const small = own.fresh();
      paint(small);
      own.part.join(small.part, { size });
    });
  const flying = (side: 1 | -1) =>
    make((own) => {
      const blade = curved(
        [
          [0, -0.05],
          [side * 0.4, 0.12],
          [side * 0.9, 0.06],
          [side * 0.85, -0.12],
          [side * 0.4, -0.2],
        ],
        3,
      );
      own.cut('gloss', blade, 0.03, [0, 0, 0], TEAL);
      own.cut('gold', blade, 0.02, [0, -0.02, -0.015], GOLD, undefined, 1.08);
    });
  return {
    static: outside(detail),
    inside: inside(detail),
    car: barge(detail),
    'door-left': leaf(1),
    'door-right': leaf(-1),
    ...litActors(
      ride,
      {
        jackal: make((own) => {
          own.box('matte', [0, 0.1, 0], [1.05, 0.2, 0.9], TOMB.trim);
          own.form(
            'gloss',
            blend(
              0.06,
              egg([0, 1.38, 0], [0.28, 0.34, 0.18]),
              limb([0, 1.66, 0], [0, 1.95, 0.02], 0.1, 0.1),
              egg([0, 2.08, 0.05], [0.14, 0.14, 0.16]),
              limb([0, 2.06, 0.14], [0, 2.0, 0.42], 0.085, 0.045),
              mirrored(limb([0.08, 2.16, 0], [0.13, 2.5, -0.03], 0.055, 0.025)),
              mirrored(limb([0.14, 0.95, 0], [0.16, 0.28, 0.02], 0.12, 0.085)),
              mirrored(limb([0.16, 0.25, 0], [0.17, 0.25, 0.2], 0.075, 0.06)),
              mirrored(limb([0.3, 1.55, 0], [0.42, 1.2, 0.05], 0.085, 0.07)),
              mirrored(limb([0.42, 1.2, 0.05], [0.45, 1.05, 0.34], 0.065, 0.055)),
            ),
            [-0.56, 0.16, -0.24],
            [0.56, 2.56, 0.5],
            0.065,
            JET,
          );
          own.turned(
            'cloth',
            [0, 0.62, 0],
            [
              [0.32, 0],
              [0.27, 0.42],
              [0.24, 0.5],
            ],
            (x) => (Math.sin(x * 40) > 0 ? '#f4ecd8' : GOLD),
            undefined,
            [1, 1, 0.75],
          );
          own.can('gold', [0, 1.68, 0.02], [0.17, 0.33, 0.16], GOLD);
          own.can('gloss', [0, 1.62, 0.02], [0.3, 0.35, 0.05], LAPIS);
          own.can('gold', [0, 1.13, 0], [0.26, 0.27, 0.08], GOLD);
          for (const side of [-1, 1]) {
            own.ball('glow', [side * 0.075, 2.11, 0.19], [0.03, 0.025, 0.03], '#ffe27a');
            own.can('gold', [side * 0.4, 1.3, 0.02], [0.1, 0.1, 0.09], GOLD);
          }
        }),
        staff: [
          make((own) => {
            own.rod('gold', [0, -0.85, 0], [0, 1.15, 0], 0.028, GOLD);
            own.hoop('gold', [0, 1.32, 0], [0.13, 0.035], GOLD);
            own.box('gold', [0, 1.13, 0], [0.34, 0.06, 0.06], GOLD);
          }),
          [7, 1.1, 0.7],
        ],
        scarab: make((own) => scarab(own, 1, TEAL)),
        'king-scarab': make((own) => {
          const body = own.fresh();
          scarab(body, 2, LAPIS);
          own.part.join(body.part, { turn: [-HALF, 0, 0], at: [0, 0.1, 0] });
          own.ball('glow', [0, 0.72, 0.1], [0.2, 0.2, 0.1], '#ffc84a');
        }),
        wing: [flying(1), [2.4, 1, 4.3]],
        'wing-left': [flying(-1), [2.4, 1, 4.3]],
        cobra: sized(1.3, (own) => {
          const scales = (_x: number, y: number) =>
            Math.sin(y * 34) > 0.3 ? '#4a7a34' : '#7fb04a';
          own.hose(
            'gloss',
            [
              [0, -0.2, 0],
              [0.08, 0.15, 0.02],
              [-0.05, 0.45, -0.03],
              [0, 0.75, 0],
              [0, 0.98, 0.05],
              [0, 1.06, 0.16],
            ],
            0.075,
            scales,
          );
          own.ball('gloss', [0, 0.8, -0.015], [0.21, 0.26, 0.05], '#7fb04a');
          own.ball('gloss', [0, 0.8, 0.02], [0.13, 0.2, 0.045], '#f0d98a');
          own.ball('gloss', [0, 1.09, 0.18], [0.095, 0.07, 0.14], '#7fb04a');
          for (const side of [-1, 1]) {
            own.bead('glow', [side * 0.065, 1.13, 0.25], 0.026, '#ffe27a');
            own.twig(
              'gloss',
              [
                [0, 1.06, 0.3],
                [side * 0.01, 1.05, 0.4],
                [side * 0.04, 1.05, 0.46],
              ],
              0.008,
              '#e0344a',
            );
          }
        }),
        piper: sized(1.2, (own) => {
          doll(own, PIPER, [
            [-0.06, 0.56, 0.3],
            [0.06, 0.52, 0.34],
          ]);
          own.turned(
            'cloth',
            [0, 0.84, 0],
            [
              [0.17, 0],
              [0.2, 0.06],
              [0.14, 0.14],
              [0, 0.17],
            ],
            '#f4ecd8',
          );
          own.bead('gloss', [0, 0.92, 0.17], 0.035, BRICK);
          own.rod('wood', [0, 0.66, 0.16], [0, 0.47, 0.46], 0.02, '#8a5c34');
          own.can('wood', [0, 0.46, 0.475], [0.03, 0.055, 0.08], '#8a5c34', [-1, 0, 0]);
        }),
        case: make((own) => {
          // The lid hinges at its left edge, so its middle is to the right.
          const lid = own.fresh();
          lid.cut('gloss', outline(coffinShape(0.94)), 0.12, [0, 0, 0], GOLD);
          lid.cut('gloss', outline(coffinShape(0.8)), 0.14, [0, 0, 0.02], LAPIS);
          for (const row of upTo(5)) {
            lid.box(
              'gloss',
              [0, 0.32 + row * 0.18, 0.165],
              [0.52 + row * 0.055, 0.075, 0.03],
              row % 2 ? GOLD : BRICK,
            );
          }
          lid.ball('gold', [0, 1.65, 0.16], [0.17, 0.21, 0.1], '#f3c65a');
          for (const side of [-1, 1]) {
            lid.ball('gloss', [side * 0.065, 1.68, 0.255], [0.035, 0.018, 0.015], JET);
            lid.box('gloss', [side * 0.2, 1.52, 0.15], [0.11, 0.42, 0.09], GOLD, [
              0,
              0,
              side * 0.1,
            ]);
            lid.hose(
              'gold',
              [
                [side * 0.34, 1.32, 0.17],
                [side * 0.1, 1.2, 0.22],
                [side * -0.12, 1.3, 0.2],
              ],
              0.045,
              '#f3c65a',
            );
          }
          own.part.join(lid.part, { at: [0.42, 0, 0] });
        }),
        mummy: make((own) => mummyBody(own)),
        dancer: make((own) => mummyBody(own, true)),
        pharaoh: sized(1.25, (own) => {
          doll(own, PHARAOH, [[-0.24, 0.4, 0.14], null]);
          own.can('gold', [0, 0.545, 0.01], [0.12, 0.185, 0.07], GOLD);
          own.can('gloss', [0, 0.52, 0.01], [0.17, 0.19, 0.025], TEAL);
          own.can('gloss', [0, 0.57, 0.165], [0.025, 0.03, 0.14], LAPIS);
        }),
        sceptre: [
          sized(1.25, (own) => {
            arm(own, [-0.02, -0.12, 0.22], [0.01, 0, 0], PHARAOH);
            own.twig(
              'gold',
              [
                [-0.02, -0.4, 0.2],
                [-0.02, 0.2, 0.25],
                [-0.02, 0.34, 0.27],
                [-0.02, 0.36, 0.36],
                [-0.02, 0.28, 0.39],
              ],
              0.02,
              GOLD,
            );
          }),
          [3.6, 1.4, -4.9],
        ],
        fan: sized(1.3, (own) => {
          doll(own, FANNER, [
            [-0.05, 0.5, 0.2],
            [0.08, 0.36, 0.2],
          ]);
          own.rod('wood', [0, 0.1, 0.2], [0, 1.25, 0.2], 0.016, '#8a5c34');
          for (const plume of upTo(7)) {
            const lean = (plume - 3) * 0.36;
            own.ball(
              'cloth',
              [Math.sin(lean) * 0.24, 1.28 + Math.cos(lean) * 0.24, 0.2],
              [0.05, 0.19, 0.015],
              [TEAL, '#f4ecd8', LAPIS][plume % 3] as string,
              [0, 0, -lean],
            );
          }
          own.ball('gold', [0, 1.27, 0.21], [0.09, 0.09, 0.03], GOLD);
        }),
        cat: make((own) => {
          own.form(
            'gloss',
            blend(
              0.05,
              egg([0, 0.24, -0.08], [0.16, 0.24, 0.2]),
              egg([0, 0.42, 0.04], [0.11, 0.2, 0.11]),
              egg([0, 0.7, 0.08], [0.12, 0.11, 0.11]),
              mirrored(limb([0.07, 0.35, 0.1], [0.08, 0.03, 0.16], 0.05, 0.04)),
              mirrored(limb([0.07, 0.78, 0.06], [0.09, 0.9, 0.05], 0.045, 0.015)),
            ),
            [-0.24, -0.02, -0.34],
            [0.24, 0.95, 0.28],
            0.045,
            JET,
          );
          own.can('gold', [0, 0.57, 0.06], [0.1, 0.125, 0.07], GOLD);
          for (const side of [-1, 1]) {
            own.ball('glow', [side * 0.05, 0.72, 0.18], [0.024, 0.018, 0.012], '#b8f27a');
          }
        }),
        'cat-tail': [
          make((own) => {
            own.hose(
              'gloss',
              [
                [0, 0, 0],
                [0, 0.02, -0.18],
                [0, 0.16, -0.34],
                [0, 0.36, -0.36],
              ],
              0.032,
              JET,
            );
          }),
          [3.4, 0.2, -1.1],
        ],
        boulder: make((own) => {
          own.part.add(
            'matte',
            clump([1.08, 1.08, 1.08], pick(detail, 24, 14, 7), pick(detail, 16, 9, 5), 0.05),
            {
              colour: (x, y, z) =>
                Math.sin(x * 5 + y * 3) * Math.sin(z * 6 - y * 2) > 0.25 ? '#a07c50' : '#c79f68',
            },
          );
          own.part.add('gold', own.ringOf(1.07, 0.06, pick(detail, 36, 18, 9)), {
            turn: [0, HALF, 0],
            colour: GOLD,
          });
          for (const index of upTo(7)) {
            const angle = (index / 7) * TAU;
            for (const side of [-1, 1]) {
              const signs = own.fresh();
              writing(signs, [0, 0, 0], [1, 1], 0.4, 0, index * 2);
              own.part.join(signs.part, {
                at: [side * 0.55, Math.cos(angle) * 0.93, Math.sin(angle) * 0.93],
                turn: [angle - HALF, side * 0.5, 0],
              });
            }
          }
        }),
        runner: figure(
          detail,
          1.2,
          RUNNER,
          [
            [-0.3, 0.86, 0.05],
            [0.3, 0.82, 0.05],
          ],
          (own) => {
            own.can('cloth', [0, 0.87, 0], [0.25, 0.25, 0.02], '#8a6238');
            own.box('cloth', [0, 0.42, -0.19], [0.22, 0.26, 0.12], '#6b7a3c');
          },
        ),
        drummer: make((own) => {
          mummyBody(own, false);
          own.turned(
            'wood',
            [0, 0.3, 0.52],
            [
              [0.2, 0],
              [0.14, 0.24],
              [0.26, 0.52],
              [0.24, 0.53],
              [0, 0.53],
            ],
            (_x, y) => (y > 0.5 ? '#f4ecd8' : y > 0.4 ? BRICK : '#a9683a'),
          );
        }),
        beat: [
          make((own) => {
            own.rod('wood', [0, 0.1, 0.5], [0, 0.32, 0.62], 0.018, '#8a5c34');
            own.bead('cloth', [0, 0.33, 0.63], 0.05, BRICK);
          }),
          [2, 0.9, -6.6],
        ],
        sun: make((own) => {
          own.can('glow', [0, 0, 0], [0.72, 0.72, 0.08], '#ffb13a', [HALF, 0, 0]);
          own.hoop('gold', [0, 0, 0.03], [0.74, 0.05], GOLD);
          for (const ray of upTo(14)) {
            const angle = (ray / 14) * TAU;
            own.part.add('gold', own.spike(0.09, 0.34), {
              at: [Math.sin(angle) * 0.95, Math.cos(angle) * 0.95, 0],
              turn: [0, 0, -angle],
              colour: ray % 2 ? GOLD : '#ff8a3c',
            });
          }
        }),
        bird: make((own) => {
          own.ball('gloss', [0, 0, 0], [0.09, 0.09, 0.26], '#f4ecd8');
          own.hose(
            'gloss',
            [
              [0, 0.03, 0.2],
              [0, 0.12, 0.34],
              [0, 0.14, 0.46],
            ],
            0.03,
            '#f4ecd8',
          );
          own.bead('gloss', [0, 0.15, 0.48], 0.045, JET);
          own.cone('gloss', [0, 0.11, 0.6], [0.02, 0.22], JET, [HALF + 0.3, 0, 0]);
          own.ball('gloss', [0, 0.02, -0.28], [0.07, 0.02, 0.12], JET);
        }),
        feather: [
          make((own) => {
            own.cut(
              'gloss',
              curved(
                [
                  [0, -0.09],
                  [0.3, -0.13],
                  [0.62, -0.04],
                  [0.5, 0.08],
                  [0.25, 0.1],
                  [0, 0.08],
                ],
                2,
              ),
              0.02,
              [0, 0, 0],
              '#f4ecd8',
              [-HALF, 0, 0],
            );
          }),
          [-6.6, 2.8, -6.5],
        ],
      },
      LAMPS,
      AMBIENT,
    ),
  };
}

export default { build, shading: 0.55 } satisfies ModelSource;
