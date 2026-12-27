import { CylinderGeometry, SphereGeometry } from 'three';
import { cutout, polygon, soft } from '../kit/buildings.ts';
import { PAINT, bar, flag, lathe, lantern, sheet, tube } from '../kit/fairground.ts';
import {
  TURN,
  around,
  booth,
  bulbRing,
  bush,
  hoopAt,
  put,
  round,
  shadedApart,
  star,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { faceted } from '../kit/scenery.ts';
import { fluted, inlay, platform, tubeArm } from '../kit/spinners.ts';

/** As in the Ride's definition: the floor, the hinges, and the length of an arm. */
const FLOOR = 0.3;
const HUB = { radius: 1.45, height: 2.1 };
const ARM = 3.75;

const PLUM = '#7a2450';
const TEAL = '#1f8f93';
const DEEP = '#1c4f7c';
const SAND = '#f0dcb2';
const SAFFRON = '#eda32f';
const ROSE = '#d4526e';

/** Tiles round an eight-sided wall, in a pattern that runs across it. */
function tiles(
  part: Part,
  radius: number,
  bottom: number,
  rows: number,
  colours: readonly string[],
  detail: Detail,
): void {
  if (detail === 2) return;
  const flat = radius * Math.cos(Math.PI / 8);
  const wide = 2 * radius * Math.sin(Math.PI / 8);
  const across = Math.max(3, Math.round(wide / 0.17));
  const size = wide / across;
  around(8, (angle) => {
    const turn = angle + Math.PI / 8;
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < across; column++) {
        const x = (column - (across - 1) / 2) * size;
        const pattern = Math.abs(column - (across - 1) / 2) + Math.abs(row - (rows - 1) / 2);
        const [px, , pz] = round(turn, flat + 0.012, 0);
        part.box(
          'gloss',
          [size - 0.018, size - 0.018, 0.03],
          {
            at: [px + Math.cos(turn) * x, bottom + (row + 0.5) * size, pz - Math.sin(turn) * x],
            turn: [0, turn, 0],
            colour: colours[Math.floor(pattern) % colours.length] as string,
          },
          9,
        );
      }
    }
  });
}

/** The outline of a pointed arch that stands on y = 0. */
const arch = (wide: number, high: number) => {
  const half = wide / 2;
  const side = Array.from({ length: 9 }, (_, index): readonly [number, number] => {
    const share = index / 8;
    return [
      half * (1 + 0.12 * Math.sin(share * Math.PI)) * (1 - share ** 2.2),
      high * 0.5 + high * 0.5 * share,
    ];
  });
  return polygon([
    [-half, 0],
    [half, 0],
    ...side,
    ...side
      .slice(0, -1)
      .reverse()
      .map(([x, y]) => [-x, y] as const),
  ]);
};

/** A dome like an onion, with ribs. */
function onion(
  part: Part,
  radius: number,
  y: number,
  high: number,
  colours: readonly [string, string],
  detail: Detail,
): void {
  const ribs = 16;
  const steps = pick(detail, 4, 2, 1);
  const profile = (up: number) =>
    up < 0.42
      ? 0.86 + 0.2 * Math.sin((up / 0.42) * Math.PI * 0.62)
      : (0.86 + 0.2 * Math.sin(0.62 * Math.PI)) *
          Math.max(0, Math.cos(((up - 0.42) / 0.58) * Math.PI * 0.5)) ** 1.35 +
        0.02;
  for (let rib = 0; rib < ribs; rib++) {
    const from = (rib / ribs) * TURN;
    part.add(
      'gloss',
      sheet(steps, pick(detail, 26, 13, 6), (u, v) => {
        const swell = 1 + 0.05 * Math.sin(u * Math.PI);
        // The ribs wind a little on the way up.
        return round(from + (u / ribs) * TURN + v * 0.7, radius * profile(v) * swell, y + v * high);
      }),
      { colour: colours[rib % 2] as string },
    );
  }
}

/** A lamp in the shape of a many-pointed star. Its hook is at the origin. */
function starLamp(size: number, colour: string, detail: Detail): Part {
  const part = new Part();
  bar(part, 'gold', [0, 0, 0], [0, -0.35, 0], 0.018, PAINT.gold, detail === 0 ? 1 : 2);
  const middle = -0.35 - size;
  part.add('glow', new SphereGeometry(size * 0.55, pick(detail, 12, 7, 5), pick(detail, 8, 5, 3)), {
    at: [0, middle, 0],
    colour,
  });
  if (detail === 2) return part;
  for (let point = 0; point < 14; point++) {
    // Points spread evenly over a ball.
    const y = 1 - (2 * (point + 0.5)) / 14;
    const spike = faceted(new CylinderGeometry(0, size * 0.27, size * 0.62, 4))
      .translate(0, size * 0.62, 0)
      .rotateX(Math.acos(y))
      .rotateY(point * 2.4);
    part.add('gold', spike, { at: [0, middle, 0], colour: PAINT.gold });
  }
  return part;
}

function tower(part: Part, detail: Detail): void {
  const eight = (radii: readonly (readonly [number, number])[]) => faceted(lathe(radii, 8));
  part.add(
    'matte',
    eight([
      [2.15, FLOOR],
      [2.15, FLOOR + 0.2],
      [1.95, FLOOR + 0.2],
      [1.95, 1.35],
      [2.05, 1.4],
      [2.05, 1.52],
      [0.8, 1.6],
    ]),
    { colour: SAND },
  );
  tiles(part, 1.95, FLOOR + 0.26, 5, [TEAL, SAND, DEEP, SAFFRON], detail);
  part.add('metal', new CylinderGeometry(0.86, 0.86, 1.6, pick(detail, 32, 16, 8)), {
    at: [0, 2.2, 0],
    colour: PAINT.steel,
  });
  part.add(
    'matte',
    eight([
      [0.9, 2.62],
      [1.42, 2.78],
      [1.46, 2.95],
      [1.32, 3.0],
      [1.32, 6.05],
      [1.55, 6.2],
      [1.95, 6.42],
      [1.98, 6.6],
      [1.3, 6.6],
      [1.3, 7.45],
      [1.5, 7.55],
      [1.5, 7.7],
      [0, 7.7],
    ]),
    { colour: SAND },
  );
  tiles(part, 1.32, 3.05, 4, [DEEP, SAFFRON, TEAL], detail);
  tiles(part, 1.32, 5.35, 4, [PLUM, SAND, ROSE], detail);
  const flat = Math.cos(Math.PI / 8);
  around(8, (angle) => {
    const turn = angle + Math.PI / 8;
    // Tall windows that glow behind a lattice.
    const window = new Part();
    window.add('gold', cutout(arch(0.74, 1.46), 0.06, detail, 1), { colour: PAINT.gold });
    window.add('glow', cutout(arch(0.58, 1.3), 0.03, detail, 1), {
      at: [0, 0.07, 0.05],
      colour: '#ffc46a',
    });
    if (detail < 2) {
      for (const lean of [-1, 1]) {
        for (let line = 0; line < 4; line++) {
          bar(
            window,
            'gold',
            [-0.24 * lean, 0.12 + line * 0.24, 0.09],
            [0.24 * lean, 0.36 + line * 0.24, 0.09],
            0.013,
            PAINT.brass,
            2,
          );
        }
      }
    }
    part.join(window, { at: round(turn, 1.32 * flat, 3.82), turn: [0, turn, 0] });
    const small = new Part();
    small.add('glow', cutout(arch(0.5, 0.66), 0.03, detail, 1), { colour: '#ffc46a' });
    part.join(small, { at: round(turn, 1.3 * flat, 6.72), turn: [0, turn, 0] });
    // A lamp hangs from every corner of the balcony.
    part.join(
      starLamp(
        0.2,
        ['#ffb04a', '#ff7f8e', '#7fe0dc', '#ffe07a'][Math.round((angle / TURN) * 8) % 4] as string,
        detail,
      ),
      {
        at: round(angle, 1.86, 6.42),
      },
    );
    if (detail === 2) return;
    // The balcony's rail.
    const next = angle + TURN / 8;
    const [a, b] = [round(angle, 1.9, 7.0), round(next, 1.9, 7.0)];
    bar(part, 'gold', a, b, 0.032, PAINT.gold, detail);
    for (let post = 0; post < pick(detail, 5, 3, 0); post++) {
      const share = post / pick(detail, 5, 3, 1);
      const at = [a[0] + (b[0] - a[0]) * share, 0, a[2] + (b[2] - a[2]) * share] as const;
      bar(part, 'gold', [at[0], 6.6, at[2]], [at[0], 7.0, at[2]], 0.02, PAINT.gold, 2);
    }
  });
  bulbRing(part, 1.56, 7.62, 24, 0.045, detail);
  bulbRing(part, 2.06, 1.46, 24, 0.045, detail);
  onion(part, 1.5, 7.7, 2.9, [TEAL, '#37b3ae'], detail);
  const sides = pick(detail, 24, 12, 7);
  hoopAt(part, 'gold', 1.34, 0.07, 7.74, PAINT.gold, detail);
  part.add(
    'gold',
    lathe(
      [
        [0.2, 10.35],
        [0.1, 10.6],
        [0.17, 10.72],
        [0.06, 10.85],
        [0.12, 10.94],
        [0.03, 11.05],
        [0, 11.3],
      ],
      sides,
    ),
    { colour: PAINT.gold },
  );
  part.add('gold', star(8, 0.32, 0.15, 0.06), { at: [0, 11.42, -0.03], colour: PAINT.gold });
}

/** An awning in stripes over a counter with something to sell. It faces +Z. */
function shop(stripe: string, goods: 'spice' | 'lamps', detail: Detail): Part {
  const part = new Part();
  part.add('wood', soft([1.9, 0.72, 0.7], 0.03, detail), { at: [0, 0.36, 0], colour: '#9a6238' });
  part.add('cloth', soft([2.0, 0.05, 0.8], 0.02, detail), { at: [0, 0.75, 0], colour: SAND });
  for (const x of [-0.95, 0.95]) {
    bar(part, 'wood', [x, 0, -0.42], [x, 2.2, -0.42], 0.045, PAINT.darkOak, detail);
    bar(part, 'wood', [x, 0, 0.5], [x, 1.75, 0.5], 0.045, PAINT.darkOak, detail);
  }
  const strips = 8;
  for (let strip = 0; strip < strips; strip++) {
    const from = -1.1 + (strip / strips) * 2.2;
    part.add(
      'cloth',
      sheet(1, pick(detail, 7, 4, 2), (u, v) => {
        const over = Math.max(0, v - 0.85) / 0.15;
        return [
          from + (u * 2.2) / strips,
          2.24 - v * 0.5 - over * 0.18 - Math.sin(v * Math.PI) * 0.06,
          -0.5 + Math.min(v, 0.85) * 1.4,
        ];
      }),
      { colour: strip % 2 ? SAND : stripe },
    );
  }
  for (let item = 0; item < 5; item++) {
    const x = -0.76 + item * 0.38;
    if (goods === 'spice') {
      part.add(
        'wood',
        lathe(
          [
            [0.1, 0],
            [0.16, 0.14],
            [0.13, 0.13],
            [0, 0.1],
          ],
          pick(detail, 16, 9, 6),
        ),
        { at: [x, 0.78, 0.1], colour: '#b98a52' },
      );
      part.add(
        'matte',
        lathe(
          [
            [0.135, 0],
            [0.05, 0.13],
            [0, 0.17],
          ],
          pick(detail, 16, 9, 6),
        ),
        {
          at: [x, 0.89, 0.1],
          colour: [SAFFRON, '#b8402c', '#7a8f3a', '#8a4f2a', '#e0c04a'][item] as string,
        },
      );
    } else {
      lantern(part, [x, 0.98, 0.1], 0.36, detail === 0 ? 1 : detail);
    }
  }
  return part;
}

function base(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      width: 5,
      depth: 5,
      door: 3,
      paving: '#e3c48c',
      edge: '#b98a52',
      radius: 6.5,
      top: FLOOR,
      side: PLUM,
      floor: SAND,
      trim: PAINT.gold,
      steps: '#c98f58',
    },
    detail,
  );
  // A star that covers the floor, made of long diamonds in three colours.
  const y = FLOOR + 0.008;
  const diamonds = (
    count: number,
    inner: number,
    middle: number,
    outer: number,
    half: number,
    colour: string,
    lift: number,
    start = 0,
  ) => {
    around(count, (angle) => {
      const at = angle + start;
      const points = [
        round(at, inner, 0),
        round(at + half, middle, 0),
        round(at, outer, 0),
        round(at - half, middle, 0),
      ];
      part.add(
        'matte',
        cutout(polygon(points.map(([x, , z]) => [x, -z] as const)), 0.01, detail, 1),
        {
          at: [0, y + lift, 0],
          turn: [-Math.PI / 2, 0, 0],
          colour,
        },
      );
    });
  };
  inlay(part, 'matte', { inner: 6.0, outer: 6.36, y, colour: TEAL }, detail);
  inlay(part, 'matte', { inner: 5.86, outer: 5.94, y, colour: SAFFRON }, detail);
  diamonds(16, 2.1, 4.2, 5.8, 0.16, DEEP, 0);
  diamonds(16, 2.1, 3.1, 4.4, 0.13, SAFFRON, 0.006, TURN / 32);
  diamonds(16, 5.0, 5.4, 5.8, 0.06, ROSE, 0.006, TURN / 32);
  if (detail < 2) diamonds(16, 3.3, 4.2, 5.2, 0.075, TEAL, 0.012);
  diamonds(32, 6.06, 6.18, 6.3, 0.05, SAND, 0.006);
  tower(part, detail);
  put(part, shop(ROSE, 'spice', detail), [-6.2, 0.06, -6.2], 0.78);
  put(part, shop(TEAL, 'lamps', detail), [6.2, 0.06, -6.2], -0.78);
  // Jars, and a rolled-up rug or two.
  for (const [x, z, size, colour] of [
    [6.5, 5.9, 1, '#c2703f'],
    [5.95, 6.5, 0.75, DEEP],
    [6.75, 5.2, 0.62, TEAL],
  ] as const) {
    part.add(
      'gloss',
      lathe(
        [
          [0, 0],
          [0.2, 0],
          [0.4, 0.35],
          [0.42, 0.6],
          [0.26, 0.92],
          [0.18, 1.02],
          [0.26, 1.12],
          [0.2, 1.12],
          [0.1, 0.95],
          [0, 0.9],
        ],
        pick(detail, 26, 13, 7),
      ),
      {
        at: [x, 0.06, z],
        size,
        colour: (_, height) =>
          height > 0.42 * size + 0.06 && height < 0.62 * size + 0.06 ? SAFFRON : colour,
      },
    );
  }
  put(
    part,
    booth({ wall: TEAL, roof: PLUM, trim: PAINT.gold }, detail),
    [-6.4, 0.02, 6.2],
    0.7,
    0.74,
  );
  bush(part, [-6.75, 0.05, -4.2], 0.6, '#5b8f45', detail, ROSE);
  bush(part, [6.8, 0.05, -4.2], 0.58, '#5b8f45', detail, SAFFRON);
  flag(part, [-6.8, 0.05, 4.6], 3, ROSE, detail);
  flag(part, [6.85, 0.05, 4.4], 3, SAFFRON, detail);
  return part;
}

function hub(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 48, 24, 12);
  part.add(
    'gloss',
    lathe(
      [
        [0.9, -0.3],
        [1.16, -0.3],
        [1.24, -0.16],
        [1.24, 0.16],
        [1.16, 0.3],
        [0.9, 0.3],
      ],
      sides,
    ),
    { at: [0, HUB.height, 0], colour: PLUM },
  );
  for (const y of [-0.26, 0.26])
    hoopAt(part, 'gold', 1.2, 0.04, HUB.height + y, PAINT.gold, detail);
  around(6, (angle) => {
    for (const side of [-1, 1]) {
      part.add('gold', soft([0.07, 0.4, 0.42], 0.03, detail), {
        at: [
          Math.sin(angle) * 1.38 + Math.cos(angle) * side * 0.24,
          HUB.height,
          Math.cos(angle) * 1.38 - Math.sin(angle) * side * 0.24,
        ],
        turn: [0, angle, 0],
        colour: PAINT.gold,
      });
    }
    if (detail === 2) return;
    part.add('gold', star(8, 0.2, 0.1, 0.04), {
      at: round(angle + TURN / 12, 1.24, HUB.height),
      turn: [0, angle + TURN / 12, 0],
      colour: PAINT.gold,
    });
  });
  return part;
}

function arm(detail: Detail): Part {
  const part = new Part();
  tubeArm(part, { long: ARM, thick: 0.13, colour: TEAL, trim: PAINT.gold, bulbs: 0 }, detail);
  // A golden scroll under the arm, and small lamps along it.
  part.add(
    'gold',
    tube(
      [
        [0, -0.1, -0.3],
        [0, -0.34, -0.9],
        [0, -0.3, -1.5],
        [0, -0.16, -1.9],
        [0, -0.1, -2.5],
      ],
      0.035,
      detail,
    ),
    { colour: PAINT.gold },
  );
  for (let lamp = 0; lamp < pick(detail, 4, 4, 0); lamp++) {
    const z = -0.95 - lamp * 0.62;
    bar(part, 'gold', [0, -0.08, z], [0, -0.3 - (lamp === 0 ? 0.08 : 0), z], 0.01, PAINT.gold, 2);
    part.add('bulb', new SphereGeometry(0.06, pick(detail, 10, 6, 4), pick(detail, 7, 4, 3)), {
      at: [0, -0.35 - (lamp === 0 ? 0.08 : 0), z],
      size: [1, 1.3, 1],
      colour: ['#ffb04a', '#ff7f8e', '#7fe0dc', '#ffe07a'][lamp] as string,
    });
  }
  return part;
}

interface Weave {
  readonly field: string;
  readonly border: string;
  readonly line: string;
  readonly seat: string;
}

const HALF = 0.98;
const EDGE = 1.15;

/** Soft waves along the rug, so that it does not look like a board. */
const drape = (x: number, z: number) =>
  0.2 + Math.sin(z * 2.8) * 0.018 + (Math.abs(x) / HALF) ** 4 * 0.05;

/** A flying rug for four, with two padded divans. */
function rug(weave: Weave, detail: Detail): Part {
  const part = new Part();
  const { field, border, line, seat } = weave;
  // The weave is painted by place. A fine grid keeps the pattern's edges crisp.
  const [across, along] = [pick(detail, 40, 20, 4), pick(detail, 46, 23, 4)];
  const pattern = (x: number, z: number): string => {
    const side = HALF - Math.abs(x);
    if (side < 0.06) return line;
    if (side < 0.24)
      return Math.floor((z + 9) / 0.14) % 2 && side > 0.1 && side < 0.2 ? line : border;
    if (side < 0.29) return line;
    const diamond =
      Math.abs(x) / 0.62 + Math.abs(((z + 0.575) % 1.15) - 0.575 + (z < -0.575 ? 1.15 : 0)) / 0.52;
    return diamond < 0.45 ? line : diamond < 0.78 ? border : diamond < 0.92 ? line : field;
  };
  for (let row = 0; row < along; row++) {
    const z = -EDGE + ((row + 0.5) / along) * EDGE * 2;
    let start = 0;
    for (let column = 1; column <= across; column++) {
      const at = (index: number) => pattern(-HALF + ((index + 0.5) / across) * HALF * 2, z);
      if (column < across && at(column) === at(start)) continue;
      const [from, to] = [
        -HALF + (start / across) * HALF * 2,
        -HALF + (column / across) * HALF * 2,
      ];
      part.add(
        'cloth',
        sheet(1, 1, (u, v) => {
          const [x, pz] = [from + (to - from) * u, z + (0.5 - v) * ((EDGE * 2) / along)];
          return [x, drape(x, pz), pz];
        }),
        { colour: at(start) },
      );
      start = column;
    }
  }
  // Piping round the sides, the frame below, and the pin that holds it.
  for (const side of [-1, 1]) {
    part.add(
      'gold',
      tube(
        Array.from({ length: 9 }, (_, index): Point => {
          const z = -EDGE + (index / 8) * EDGE * 2;
          return [side * HALF, drape(HALF, z), z];
        }),
        0.025,
        detail,
      ),
      { colour: PAINT.gold },
    );
    part.add(
      'gold',
      tube(
        [
          [0, 0.02, 0],
          [side * 0.4, 0.06, 0],
          [side * 0.8, 0.17, 0],
        ],
        0.04,
        detail,
      ),
      { colour: PAINT.gold },
    );
    part.add(
      'gold',
      tube(
        [
          [0, 0.02, 0],
          [0, 0.06, side * 0.5],
          [0, 0.17, side * 1.05],
        ],
        0.04,
        detail,
      ),
      { colour: PAINT.gold },
    );
  }
  // Two divans, with cushions and a rail to hold.
  for (const z of [-0.4, 0.62]) {
    part.add('cloth', soft([1.68, 0.34, 0.5], 0.09, detail), {
      at: [0, 0.38, z + 0.04],
      colour: border,
    });
    part.add('cloth', soft([1.68, 0.5, 0.14], 0.06, detail), {
      at: [0, 0.8, z + 0.35],
      turn: [0.12, 0, 0],
      colour: border,
    });
    part.add('gold', new CylinderGeometry(0.05, 0.05, 1.7, pick(detail, 12, 7, 5)), {
      at: [0, 1.06, z + 0.4],
      turn: [0, 0, Math.PI / 2],
      colour: PAINT.gold,
    });
    for (const x of [-0.42, 0.42]) {
      part.add('cloth', soft([0.76, 0.16, 0.5], 0.07, detail), {
        at: [x, 0.6, z],
        colour: x < 0 ? seat : line,
      });
      if (detail < 2)
        part.add('cloth', soft([0.6, 0.34, 0.14], 0.065, detail), {
          at: [x, 0.86, z + 0.25],
          turn: [0.16, 0, 0],
          colour: x < 0 ? line : seat,
        });
    }
    if (detail === 2) continue;
    for (const side of [-1, 1]) {
      // Bolsters with a tassel at each end keep everybody in.
      part.add('cloth', new CylinderGeometry(0.1, 0.1, 0.5, pick(detail, 18, 10, 6)), {
        at: [side * 0.86, 0.72, z + 0.02],
        turn: [Math.PI / 2, 0, 0],
        colour: seat,
      });
      for (const end of [-0.24, 0.28])
        part.add('gold', new SphereGeometry(0.075, 10, 7), {
          at: [side * 0.86, 0.72, z + end],
          size: [1, 1, 0.5],
          colour: PAINT.gold,
        });
    }
    part.add(
      'gold',
      tube(
        [
          [-0.8, 0.72, z - 0.1],
          [-0.76, 0.94, z - 0.24],
          [0, 0.96, z - 0.29],
          [0.76, 0.94, z - 0.24],
          [0.8, 0.72, z - 0.1],
        ],
        0.024,
        1,
      ),
      { colour: PAINT.gold },
    );
  }
  // A lamp swings on a crook at the back.
  const crook = 1.02;
  part.add(
    'gold',
    tube(
      [
        [0, 0.2, crook],
        [0, 1.2, crook + 0.02],
        [0, 1.72, crook - 0.02],
        [0, 1.84, crook + 0.1],
        [0, 1.78, crook + 0.24],
      ],
      0.025,
      detail,
    ),
    { colour: PAINT.gold },
  );
  part.join(starLamp(0.13, '#ffb04a', detail === 0 ? 1 : 2), {
    at: [0, 1.8, crook + 0.24],
    size: 0.95,
  });
  return part;
}

/** An end of the rug, which curls up. Its fold is at the origin, and it runs towards -Z or +Z. */
function curl(way: 1 | -1, detail: Detail): Part {
  const part = new Part();
  const at = (v: number): readonly [number, number] => [
    Math.sin(v * 2.5) * 0.36 + v * 0.06,
    (1 - Math.cos(v * 2.5)) * 0.2,
  ];
  const bands: readonly (readonly [number, number, string])[] = [
    [0, 0.42, PLUM],
    [0.42, 0.52, PAINT.gold],
    [0.52, 0.8, TEAL],
    [0.8, 0.88, PAINT.gold],
    [0.88, 1, PLUM],
  ];
  for (const [from, to, colour] of bands) {
    part.add(
      'cloth',
      sheet(pick(detail, 10, 6, 2), pick(detail, 6, 3, 1), (u, v) => {
        const [out, up] = at(from + (to - from) * v);
        const x = (u - 0.5) * 2 * HALF;
        return [x, up + (Math.abs(x) / HALF) ** 4 * 0.05, out * way];
      }),
      { colour },
    );
  }
  if (detail === 2) return part;
  const [out, up] = at(1);
  bar(
    part,
    'gold',
    [-HALF, up + 0.03, out * way],
    [HALF, up + 0.03, out * way],
    0.022,
    PAINT.gold,
    detail,
  );
  for (let tassel = 0; tassel < pick(detail, 13, 7, 0); tassel++) {
    const x = (tassel / (pick(detail, 13, 7, 2) - 1) - 0.5) * 1.9;
    part.add(
      'cloth',
      fluted(pick(detail, 9, 6, 4), 2, (angle, v) => [
        0.018 + v * 0.03 * (1 + 0.2 * Math.sin(angle * 4)),
        -v * 0.17,
      ]),
      { at: [x, up + 0.01, out * way], colour: '#f5d488' },
    );
  }
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  hub: hub(detail),
  arm: arm(detail),
  'car-0': rug({ field: '#a52c3f', border: DEEP, line: '#f3cf7a', seat: TEAL }, detail),
  'car-1': rug({ field: '#24758a', border: PLUM, line: '#f6dfae', seat: SAFFRON }, detail),
  'car-2': rug({ field: '#5a3580', border: '#c2571f', line: '#f3cf7a', seat: ROSE }, detail),
  'curl-front': curl(-1, detail),
  'curl-back': curl(1, detail),
})) satisfies ModelSource;
