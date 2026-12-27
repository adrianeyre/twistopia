import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, bar, lathe, sheet, tube } from '../kit/fairground.ts';
import {
  TURN,
  around,
  booth,
  bulbRing,
  bush,
  hoopAt,
  latheArc,
  put,
  round,
  shadedApart,
  wedge,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { fluted, inlay, platform } from '../kit/spinners.ts';

/** As in the Ride's definition: the floor, the boards of honeycomb on it, and the low hills. */
const FLOOR = 0.4;
const BOARDS = { count: 8, middle: 3.15, inner: 2.02, outer: 4.28 };
const HILLS = { count: 3, height: 0.34 };

const HONEY = '#f0a01c';
const AMBER = '#c86f12';
const WAX = '#f7cf5e';
const CREAM = '#fbf0d6';
const CLAY = '#c06a3f';

type Flat = readonly [number, number];

const hill = (angle: number) => HILLS.height * (0.5 - 0.5 * Math.cos(angle * HILLS.count));

/** A wax cell: a six-sided ring with honey in it. It lies flat, with its top at the origin. */
function cell(part: Part, at: Point, size: number, detail: Detail, isFull = true, spin = 0): void {
  part.add('gloss', new CylinderGeometry(size, size, 0.05, 6), {
    at: [at[0], at[1] - 0.02, at[2]],
    turn: [0, spin, 0],
    colour: WAX,
  });
  if (detail === 2) return;
  part.add('gloss', new CylinderGeometry(size * 0.76, size * 0.76, 0.05, 6), {
    at: [at[0], at[1] - 0.012, at[2]],
    turn: [0, spin, 0],
    colour: isFull ? HONEY : '#9a5710',
  });
}

/** Honey that has run over the edge of a pot and down its side in uneven drips. */
function drips(
  part: Part,
  {
    radius,
    y,
    long,
    count,
    lip,
  }: { radius: (y: number) => number; y: number; long: number; count: number; lip: number },
  detail: Detail,
  half = Math.PI,
): void {
  const drip = (angle: number) =>
    long *
    (0.3 +
      0.7 *
        Math.abs(Math.sin(angle * count * 0.5)) ** 3 *
        (0.55 + 0.45 * Math.sin(angle * 3.3 + 1)));
  part.add(
    'gloss',
    sheet(
      pick(detail, count * 7, count * 4, count * 2),
      pick(detail, 8, 4, 2),
      (u, v) => {
        const angle = (u * 2 - 1) * half;
        const down = y - drip(angle) * v;
        const thick = lip * (0.55 + 0.45 * Math.sin(v * Math.PI * 0.9)) * (v > 0.97 ? 0 : 1);
        return round(angle, radius(down) + thick, down);
      },
      true,
    ),
    { colour: HONEY },
  );
}

/** A bee on a wire, no bigger than a football. */
function bee(part: Part, from: Point, at: Point, face: number, detail: Detail): void {
  part.add(
    'metal',
    tube([from, [(from[0] + at[0]) / 2, at[1] + 0.35, (from[2] + at[2]) / 2], at], 0.014, 2),
    { colour: PAINT.iron },
  );
  const own = new Part();
  const sides = pick(detail, 16, 9, 6);
  for (const [z, size, colour] of [
    [-0.2, 0.15, '#2b2320'],
    [-0.06, 0.2, '#f4c22e'],
    [0.07, 0.21, '#2b2320'],
    [0.19, 0.17, '#f4c22e'],
    [0.29, 0.1, '#2b2320'],
  ] as const) {
    own.add('gloss', new SphereGeometry(size, sides, pick(detail, 10, 6, 4)), {
      at: [0, 0, z],
      size: [1, 1, 0.75],
      colour,
    });
  }
  for (const side of [-1, 1]) {
    own.add('glass', new SphereGeometry(0.2, sides, pick(detail, 8, 5, 3)), {
      at: [side * 0.2, 0.2, 0.05],
      size: [1, 0.12, 0.6],
      turn: [0, side * 0.35, side * 0.45],
      colour: '#e8f4f8',
    });
    if (detail === 2) continue;
    own.add('gloss', new SphereGeometry(0.035, 8, 6), {
      at: [side * 0.07, 0.04, -0.3],
      colour: '#ffffff',
    });
  }
  part.join(own, { at, turn: [0, face, 0] });
}

/** Red clover or a foxglove, with leaves. */
function clover(part: Part, [x, y, z]: Point, high: number, colour: string, detail: Detail): void {
  part.add(
    'leaf',
    sweep({
      path: [
        [x, y, z],
        [x + 0.05, y + high * 0.5, z],
        [x - 0.06, y + high, z + 0.05],
      ],
      rows: pick(detail, 8, 4, 2),
      sides: pick(detail, 7, 5, 3),
      radius: () => 0.045,
    }),
    { colour: '#5b9a43' },
  );
  const head: Point = [x - 0.06, y + high, z + 0.05];
  part.add('gloss', new SphereGeometry(0.24, pick(detail, 12, 8, 5), pick(detail, 9, 6, 4)), {
    at: head,
    colour,
  });
  if (detail === 2) return;
  for (let index = 0; index < pick(detail, 26, 10, 0); index++) {
    const [turn, rise] = [index * 2.4, 1 - (index / 26) * 1.5];
    const flat = Math.sqrt(Math.max(0, 1 - rise * rise));
    part.add('gloss', new SphereGeometry(0.07, 6, 4), {
      at: [
        head[0] + Math.sin(turn) * flat * 0.23,
        head[1] + rise * 0.24,
        head[2] + Math.cos(turn) * flat * 0.23,
      ],
      colour: index % 3 ? colour : CREAM,
    });
  }
  around(3, (angle) => {
    part.add('leaf', new SphereGeometry(0.2, 9, 6), {
      at: [x + Math.sin(angle) * 0.2, y + high * 0.32, z + Math.cos(angle) * 0.2],
      size: [1, 0.12, 1],
      turn: [0.3 * Math.cos(angle), 0, -0.3 * Math.sin(angle)],
      colour: '#6bab4c',
    });
  });
}

function base(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      width: 4,
      depth: 4,
      door: 1.5,
      paving: '#8db45f',
      edge: '#e8dcc0',
      radius: 5.1,
      top: FLOOR,
      side: '#a85f2a',
      floor: '#d9a860',
      material: 'wood',
      inner: 4.42,
      bulbs: 48,
    },
    detail,
  );
  // The hills, which show at the edge of the boards as dark timber.
  const track = pick(detail, 84, 42, 18);
  for (const flip of [false, true]) {
    part.add(
      'matte',
      sheet(track, 1, (u, v) => round(u * TURN, 4.42 - v * 2.6, 0.2 + hill(u * TURN) * 0.85), flip),
      { colour: '#4a2c17' },
    );
  }
  part.add('wood', new CylinderGeometry(4.42, 4.42, 0.32, track, 1, true), {
    at: [0, 0.23, 0],
    colour: '#4a2c17',
  });
  // Stepping cells of honeycomb in the grass, big and small.
  if (detail < 2) {
    for (const [x, z, size, full] of [
      [-4.9, -4.75, 0.5, true],
      [-4.05, -5.25, 0.44, false],
      [-5.25, -3.9, 0.4, true],
      [4.9, 4.9, 0.46, true],
      [5.25, 4.1, 0.38, false],
      [4.05, 5.2, 0.36, true],
    ] as const) {
      cell(part, [x, 0.12, z], size, detail, full, 0.4);
    }
  }
  clover(part, [-5.15, 0.08, -5.05], 1.7, '#c65a8a', detail);
  clover(part, [-4.35, 0.08, -5.2], 1.15, '#d978a4', detail);
  clover(part, [5.2, 0.08, 4.9], 1.35, '#c65a8a', detail);
  clover(part, [5.3, 0.08, -3.3], 1.2, '#9d6cc4', detail);
  bush(part, [-5.15, 0.05, -3.7], 0.6, '#5c9a4c', detail, '#fff3dc');
  bush(part, [5.2, 0.05, 3.5], 0.55, '#5c9a4c', detail, '#f4c22e');
  // Jars of honey for sale, one of them on its side.
  const jar = (at: Point, turn: Point, size: number) => {
    const own = new Part();
    const sides = pick(detail, 22, 12, 7);
    own.add(
      'gloss',
      lathe(
        [
          [0, 0],
          [0.4, 0.02],
          [0.46, 0.12],
          [0.46, 0.7],
          [0.36, 0.84],
          [0.36, 0.9],
        ],
        sides,
      ),
      { colour: HONEY },
    );
    own.add('cloth', new CylinderGeometry(0.42, 0.52, 0.2, sides), {
      at: [0, 0.96, 0],
      colour: '#c8433a',
    });
    if (detail < 2) {
      own.add(
        'cloth',
        latheArc(
          [
            [0.47, 0.22],
            [0.47, 0.6],
          ],
          10,
          0.7,
        ),
        { colour: CREAM },
      );
      own.add('gold', new TorusGeometry(0.42, 0.025, 6, 20), {
        at: [0, 0.9, 0],
        turn: [Math.PI / 2, 0, 0],
        colour: PAINT.gold,
      });
    }
    part.join(own, { at, turn, size });
  };
  jar([4.75, 0.08, -4.95], [0, 0.6, 0], 1.25);
  jar([5.3, 0.08, -4.35], [0, -0.5, 0], 0.85);
  jar([4.0, 0.42, -5.2], [Math.PI / 2, 0, 0.9], 0.8);
  put(part, booth({ wall: WAX, roof: AMBER, trim: CREAM }, detail), [-4.95, 0.02, 4.9], 0.7, 0.6);
  return part;
}

/** The biggest pot, which turns with the floor, and the dipper that stands in it. */
function deck(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 48, 24, 12);
  inlay(part, 'wood', { inner: 1.0, outer: 1.98, y: 0.08, colour: '#d9a860', rows: 2 }, detail);
  part.add('wood', new CylinderGeometry(1.99, 1.99, 0.3, sides, 1, true), {
    at: [0, -0.07, 0],
    colour: AMBER,
  });
  const belly = (y: number) =>
    0.86 + 0.52 * Math.sin(Math.min(1, Math.max(0, y / 2.75)) * Math.PI * 0.86 + 0.12);
  part.add(
    'gloss',
    lathe(
      [
        [0, 0.08],
        [0.9, 0.08],
        ...Array.from({ length: 14 }, (_, index) => {
          const y = 0.12 + (index / 13) * 2.55;
          return [belly(y), y] as const;
        }),
        [1.12, 2.76],
        [1.16, 2.88],
        [1.08, 2.95],
        [0.95, 2.88],
        [0.9, 2.72],
        [0, 2.72],
      ],
      sides,
    ),
    { colour: (_, y) => (y > 2.3 || y < 0.35 ? CLAY : CREAM) },
  );
  for (const y of [0.38, 2.28]) hoopAt(part, 'gloss', belly(y) + 0.01, 0.04, y, AMBER, detail);
  part.add('gloss', new CylinderGeometry(1.0, 1.0, 0.06, sides), {
    at: [0, 2.86, 0],
    colour: HONEY,
  });
  drips(
    part,
    { radius: (y) => (y > 2.7 ? 1.16 : belly(y) + 0.02), y: 2.93, long: 1.5, count: 9, lip: 0.075 },
    detail,
  );
  bulbRing(part, 1.6, 0.12, 24, 0.04, detail);
  // Honeycomb painted round its belly.
  if (detail < 2) {
    around(12, (angle, index) => {
      const y = index % 2 ? 0.98 : 1.32;
      part.add('gloss', new CylinderGeometry(0.2, 0.2, 0.05, 6), {
        at: round(angle, belly(y) + 0.005, y),
        turn: [Math.PI / 2, 0, -angle],
        colour: index % 2 ? WAX : HONEY,
      });
    });
    for (const side of [-1, 1]) {
      part.add('gloss', new TorusGeometry(0.4, 0.085, 10, pick(detail, 24, 12, 8)), {
        at: [side * 1.42, 1.85, 0],
        turn: [0, 0, 0],
        colour: CLAY,
      });
    }
  }
  // The dipper, tipped over a little, with honey running from its grooves.
  const dipper = new Part();
  dipper.add('wood', new CylinderGeometry(0.1, 0.13, 2.7, pick(detail, 16, 9, 6)), {
    at: [0, 0.9, 0],
    colour: '#b97a3c',
  });
  const rings = pick(detail, 8, 6, 3);
  for (let index = 0; index < rings; index++) {
    const share = (index + 0.5) / rings;
    const wide = 0.32 + 0.36 * Math.sin(share * Math.PI);
    dipper.add(
      'gloss',
      new TorusGeometry(wide - 0.07, 0.085, pick(detail, 9, 6, 4), pick(detail, 30, 16, 8)),
      {
        at: [0, 2.2 + share * 1.35, 0],
        turn: [Math.PI / 2, 0, 0],
        colour: '#d59a55',
      },
    );
  }
  dipper.add('gloss', new CylinderGeometry(0.34, 0.34, 1.4, pick(detail, 20, 10, 6)), {
    at: [0, 2.86, 0],
    colour: HONEY,
  });
  dipper.add(
    'gloss',
    fluted(
      pick(detail, 48, 24, 10),
      pick(detail, 10, 5, 2),
      (angle, up) => {
        const drip = 0.72 + 0.28 * Math.sin(angle * 5) * Math.sin(angle * 2 + 0.6);
        return [0.76 * Math.sin(Math.min(1.5, up * 2.6)) - up * 0.04, 3.72 - up * drip * 1.25];
      },
      true,
    ),
    { colour: HONEY },
  );
  part.join(dipper, { at: [0, 2.8, 0], turn: [0, 0, -0.14] });
  const threads = pick(detail, 2, 2, 0);
  for (let index = 0; index < threads; index++) {
    const angle = index * 1.9 + 0.4;
    const [x, , z] = round(angle, 0.55, 0);
    bar(part, 'gloss', [x + 0.36, 5.15, z], [x * 0.95 + 0.32, 2.9, z * 0.95], 0.022, HONEY, 1);
  }
  bee(part, [0.3, 5.6, 0.1], [1.15, 6.2, 0.5], 0.8, detail);
  bee(part, [0.2, 5.2, -0.3], [-0.9, 5.7, -0.75], 2.8, detail);
  bee(part, [-0.7, 2.9, 0.7], [-1.35, 3.8, 1.05], -1.9, detail);
  return part;
}

/** One hinged board of honeycomb. */
function comb(detail: Detail): Part {
  const part = new Part();
  const { inner, outer, middle, count } = BOARDS;
  const half = Math.PI / count;
  part.add('gloss', wedge({ inner, outer, half: half - 0.006, middle }, 0.1, detail), {
    colour: WAX,
  });
  for (const [radius, long] of [
    [outer + 0.01, 0.34],
    [inner - 0.01, 0.3],
  ] as const) {
    part.add(
      'gloss',
      sheet(
        pick(detail, 12, 6, 2),
        1,
        (u, v) => {
          const angle = (u * 2 - 1) * half;
          const wave = 1 - 0.3 * Math.abs(Math.sin(u * Math.PI * 3));
          return [
            Math.sin(angle) * radius,
            0.004 - v * long * wave,
            middle - Math.cos(angle) * radius,
          ];
        },
        radius < middle,
      ),
      { colour: AMBER },
    );
  }
  if (detail === 2) return part;
  // Cells wherever they fit, clear of the plate that the pot stands on.
  const size = 0.25;
  for (let row = -7; row <= 7; row++) {
    for (let column = -7; column <= 7; column++) {
      const x = (column + (row % 2 ? 0.5 : 0)) * size * 1.78;
      const z = row * size * 1.54;
      const out = Math.hypot(x, middle - z);
      const angle = Math.atan2(x, middle - z);
      if (out > outer - 0.24 || out < inner + 0.24) continue;
      if (out * (half - Math.abs(angle)) < 0.24 || Math.hypot(x, z) < 0.72) continue;
      part.add('gloss', new CylinderGeometry(size * 0.84, size * 0.84, 0.024, 6), {
        at: [x, 0.004, z],
        colour: (row * 3 + column * 5) % 4 ? HONEY : '#a8600f',
      });
    }
  }
  part.add('gloss', new CylinderGeometry(0.72, 0.76, 0.07, pick(detail, 32, 16, 8)), {
    at: [0, 0.03, 0],
    colour: AMBER,
  });
  return part;
}

interface Glaze {
  readonly body: string;
  readonly band: string;
  readonly pad: string;
}

/** A pot for three. The way in is at -Z. */
function pot({ body, band, pad }: Glaze, detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 44, 22, 11);
  const half = Math.PI - 0.42;
  const outline = [
    [0.6, 0.02],
    [0.72, 0.12],
    [0.88, 0.36],
    [0.94, 0.62],
    [0.91, 0.86],
    [0.84, 1.0],
    [0.87, 1.08],
    [0.93, 1.13],
    [0.9, 1.19],
    [0.84, 1.18],
    [0.8, 1.06],
    [0.84, 0.8],
    [0.83, 0.5],
    [0.68, 0.18],
  ] as const;
  part.add('gloss', latheArc(outline, sides, half), {
    colour: (x, y, z) => {
      const out = Math.hypot(x, z);
      if (out < 0.85 && y > 0.15 && y < 1.04) return CREAM;
      return y > 0.97 || y < 0.14 ? band : body;
    },
  });
  part.add('gloss', new CylinderGeometry(0.7, 0.62, 0.08, sides), {
    at: [0, 0.1, 0],
    colour: band,
  });
  part.add(
    'cloth',
    latheArc(
      [
        [0.4, 0.14],
        [0.38, 0.42],
        [0.44, 0.5],
        [0.82, 0.48],
      ],
      sides,
      half - 0.04,
    ),
    { colour: pad },
  );
  // A small dipper in the middle for everyone to hold and turn.
  part.add('wood', new CylinderGeometry(0.045, 0.06, 0.62, pick(detail, 12, 7, 4)), {
    at: [0, 0.44, 0],
    colour: '#b97a3c',
  });
  for (const [index, y] of [0.74, 0.8, 0.86].entries()) {
    part.add(
      'wood',
      new TorusGeometry(
        0.1 + (index % 2) * 0.03,
        0.035,
        pick(detail, 7, 5, 3),
        pick(detail, 20, 10, 6),
      ),
      {
        at: [0, y, 0],
        turn: [Math.PI / 2, 0, 0],
        colour: '#d59a55',
      },
    );
  }
  if (detail === 2) return part;
  const outer = (y: number) => {
    const next = outline.findIndex(([, high]) => high >= y);
    const [a, b] = [outline[Math.max(0, next - 1)], outline[next]] as [Flat, Flat];
    return a[0] + ((b[0] - a[0]) * (y - a[1])) / Math.max(0.01, b[1] - a[1]);
  };
  drips(part, { radius: outer, y: 1.17, long: 0.62, count: 9, lip: 0.045 }, detail, half - 0.05);
  // The two ends of the wall are rounded off.
  for (const side of [-1, 1]) {
    part.add(
      'gloss',
      tube(
        [
          round(side * half, 0.88, 1.15),
          round(side * half, 0.81, 1.03),
          round(side * half, 0.89, 0.66),
          round(side * half, 0.84, 0.36),
          round(side * half, 0.68, 0.1),
        ],
        0.05,
        1,
      ),
      { colour: band },
    );
    part.add('gloss', new TorusGeometry(0.17, 0.045, 8, 18), {
      at: [side * 1.05, 0.7, 0],
      colour: band,
    });
  }
  // A label on the back: a cell with a drop of honey.
  part.add('gloss', new CylinderGeometry(0.2, 0.2, 0.04, 6), {
    at: [0, 0.42, 0.9],
    turn: [Math.PI / 2 + 0.2, 0, 0],
    colour: CREAM,
  });
  part.add('gloss', new SphereGeometry(0.085, 12, 8), {
    at: [0, 0.42, 0.92],
    size: [1, 1.3, 0.4],
    colour: AMBER,
  });
  return part;
}

const GLAZES: readonly Glaze[] = [
  { body: '#d98a52', band: '#8d4a26', pad: '#5c9a4c' },
  { body: '#5f9fb8', band: '#2c5f7c', pad: '#c8433a' },
  { body: '#f3e3bd', band: '#c06a3f', pad: '#7d5aa0' },
  { body: '#86ae62', band: '#44702f', pad: '#c86f12' },
];

export default shadedApart((detail) => ({
  static: base(detail),
  deck: deck(detail),
  comb: comb(detail),
  ...Object.fromEntries(GLAZES.map((glaze, index) => [`pot-${index}`, pot(glaze, detail)])),
})) satisfies ModelSource;
