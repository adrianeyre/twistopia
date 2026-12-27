import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { soft } from '../kit/buildings.ts';
import { PAINT, bar, lathe, sheet, tube } from '../kit/fairground.ts';
import { tree } from '../kit/landscape.ts';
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
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { lettering } from '../kit/round.ts';
import { boulder, rockFace } from '../kit/scenery.ts';
import { blend, egg, limb, sculpt } from '../kit/sculpt.ts';
import { bench, inlay, platform, tubeArm } from '../kit/spinners.ts';

/** As in the Ride's definition: the floor, the hinges, and the length of an arm. */
const FLOOR = 0.3;
const HUB = { radius: 1.3, height: 2.7 };
const ARM = 5.2;

const GRASS = '#7fb556';
const ROCK = '#8f8a86';
const DARK = '#6f6b6c';
const SNOW = '#f7fbff';
const ORANGE = '#ee7f2d';
const CREAM = '#fbf3df';
const NAVY = '#24406b';
const RED = '#cf3a32';

/** How wide the mountain is, for each height. It is slim where the arms turn, and swings clear of them. */
const RIDGE: readonly (readonly [number, number])[] = [
  [3.15, 1.02],
  [3.5, 1.45],
  [4.6, 1.85],
  [5.6, 1.75],
  [6.8, 1.6],
  [8.0, 1.25],
  [9.2, 0.92],
  [10.2, 0.62],
  [10.9, 0.44],
];

function widthAt(y: number): number {
  for (let index = 1; index < RIDGE.length; index++) {
    const [[low, a], [high, b]] = [
      RIDGE[index - 1] as readonly [number, number],
      RIDGE[index] as readonly [number, number],
    ];
    if (y <= high) return a + ((b - a) * Math.max(0, y - low)) / (high - low);
  }
  return 0.44;
}

/** Bumps that repeat round the mountain, so that its seam closes. */
const crag = (angle: number, y: number) =>
  1 +
  0.1 * Math.sin(angle * 3 + y * 0.9) +
  0.07 * Math.sin(angle * 7 - y * 2.1) +
  0.05 * Math.sin(angle * 11 + y * 4.3);

function mountain(part: Part, detail: Detail): void {
  const around_ = pick(detail, 34, 22, 11);
  // The foot of the mountain, under the arms.
  part.add(
    'matte',
    rockFace(around_, pick(detail, 9, 6, 3), (u, v) => {
      const angle = u * TURN;
      const y = FLOOR - 0.02 + v * 1.62;
      const radius = 3.3 * (1 - v) ** 1.5 + 0.98;
      return round(angle, v === 0 || v === 1 ? radius : radius * crag(angle, y * 2), y);
    }),
    {
      colour: (x, y, z) =>
        y < 0.75 + 0.25 * Math.sin(Math.atan2(x, z) * 5)
          ? '#6f9f4c'
          : Math.sin(x * 3 + y * 5 + z * 2) > 0.3
            ? DARK
            : ROCK,
    },
  );
  part.add('metal', new CylinderGeometry(0.86, 0.9, 1.7, pick(detail, 32, 16, 8)), {
    at: [0, 2.5, 0],
    colour: PAINT.steel,
  });
  // The crag above them, with snow on its shoulders.
  const [low, high] = [3.15, 10.9];
  part.add(
    'matte',
    rockFace(around_, pick(detail, 30, 18, 8), (u, v) => {
      const angle = u * TURN;
      const y = low + (high - low) * v;
      return round(angle, widthAt(y) * (v === 0 ? 1 : crag(angle, y)), y);
    }),
    {
      colour: (x, y, z) => {
        const line =
          8.6 + 0.7 * Math.sin(Math.atan2(x, z) * 4) + 0.4 * Math.sin(Math.atan2(x, z) * 9);
        if (y > line) return SNOW;
        return Math.sin(x * 4 + y * 3.1 + z * 2.3) > 0.35 ? DARK : ROCK;
      },
    },
  );
  part.add(
    'matte',
    lathe(
      [
        [1.05, 3.15],
        [0, 3.15],
      ],
      12,
    ),
    { colour: DARK },
  );
  part.add('matte', new SphereGeometry(0.47, pick(detail, 14, 9, 6), pick(detail, 8, 5, 4)), {
    at: [0, 10.86, 0],
    size: [1, 0.35, 1],
    colour: SNOW,
  });
  // Grassy ledges with small pines.
  const ledges: readonly (readonly [number, number, number])[] = [
    [0.5, 5.0, 1.15],
    [2.5, 6.0, 1.05],
    [4.4, 5.3, 1.2],
    [1.5, 7.4, 0.8],
    [3.6, 7.8, 0.75],
    [5.5, 7.1, 0.85],
  ];
  for (const [angle, y, size] of ledges) {
    const [x, , z] = round(angle, widthAt(y) * 0.96, 0);
    part.add('matte', new SphereGeometry(0.62, pick(detail, 14, 9, 6), pick(detail, 9, 6, 4)), {
      at: [x, y - 0.02, z],
      size: [size, 0.34 * size, size],
      colour: GRASS,
    });
    part.add('matte', new SphereGeometry(0.56, pick(detail, 10, 7, 5), pick(detail, 7, 5, 3)), {
      at: [x * 0.93, y - 0.3 * size, z * 0.93],
      size: [size, 0.7 * size, size],
      colour: DARK,
    });
    for (const [turn, high_, out] of [
      [0.16, 1.15, 0.28],
      ...(detail < 2 ? [[-0.22, 0.85, 0.18] as const] : []),
      ...(detail === 0 ? [[-0.02, 0.6, 0.42] as const] : []),
    ] as const) {
      const [px, , pz] = round(angle + turn, widthAt(y) * 0.96 + out * size, 0);
      tree(part, 'pine', [px, y + 0.08, pz], high_ * size, 2);
    }
  }
  // A thread of water that falls from the snow into a small pool.
  if (detail < 2) {
    const fall = Array.from({ length: 13 }, (_, index): Point => {
      const y = 8.3 - index * 0.36;
      return round(3.05 + 0.05 * Math.sin(index), widthAt(y) * crag(3.05, y) + 0.02, y);
    });
    part.add('gloss', tube(fall, 0.1, detail === 0 ? 1 : 2), { colour: '#a9dcee' });
  }
  // A wooden deck from which a glider could leap.
  const deck = new Part();
  deck.add('wood', soft([1.0, 0.09, 1.1], 0.02, detail), { at: [0, 0, 0.45], colour: '#b98a52' });
  for (const side of [-1, 1]) {
    bar(
      deck,
      'wood',
      [side * 0.42, -0.04, 0.85],
      [side * 0.3, -0.75, 0.05],
      0.05,
      PAINT.darkOak,
      detail,
    );
    bar(
      deck,
      'wood',
      [side * 0.46, 0, 0.92],
      [side * 0.46, 0.45, 0.92],
      0.03,
      PAINT.darkOak,
      detail,
    );
    bar(
      deck,
      'wood',
      [side * 0.46, 0.43, 0.0],
      [side * 0.46, 0.43, 0.94],
      0.025,
      PAINT.darkOak,
      detail,
    );
  }
  part.join(deck, { at: round(0, 0.95, 8.75) });
  // A windsock on the deck.
  bar(part, 'metal', [0.42, 8.75, 1.75], [0.42, 10.1, 1.75], 0.026, PAINT.white, detail);
  for (let band = 0; band < 5; band++) {
    const [a, b] = [0.17 - band * 0.018, 0.17 - (band + 1) * 0.018];
    part.add('cloth', new CylinderGeometry(b, a, 0.2, pick(detail, 16, 9, 6), 1, true), {
      at: [0.52 + band * 0.19, 10.0 - band * band * 0.012, 1.75],
      turn: [0, 0, -Math.PI / 2 - band * 0.05],
      colour: band % 2 ? CREAM : ORANGE,
    });
  }
  part.join(goat(detail), { at: [0, 10.95, 0], turn: [0, 2.6, 0], size: 1.15 });
}

/** A mountain goat, proud of how high it has climbed. It faces -Z. */
function goat(detail: Detail): Part {
  const part = new Part();
  const form = blend(
    0.07,
    egg([0, 0.68, 0.05], [0.21, 0.23, 0.4]),
    limb([0, 0.78, -0.25], [0, 1.08, -0.42], 0.14, 0.1),
    egg([0, 1.13, -0.5], [0.095, 0.1, 0.15]),
    egg([0, 1.07, -0.63], [0.065, 0.06, 0.08]),
    limb([0, 1.0, -0.58], [0, 0.86, -0.62], 0.05, 0.012),
    limb([0, 0.8, 0.42], [0, 0.93, 0.5], 0.055, 0.03),
    ...[-1, 1].flatMap((side) => [
      limb([side * 0.11, 0.55, -0.2], [side * 0.1, 0.04, -0.16], 0.08, 0.045),
      limb([side * 0.12, 0.55, 0.28], [side * 0.11, 0.04, 0.2], 0.09, 0.045),
      limb([side * 0.07, 1.16, -0.44], [side * 0.2, 1.13, -0.4], 0.03, 0.025),
    ]),
  );
  part.add(
    'skin',
    sculpt(form, [-0.32, 0, -0.76], [0.32, 1.3, 0.6], pick(detail, 0.034, 0.06, 0.13), (_, y, z) =>
      y < 0.09 ? '#4a4340' : z < -0.62 ? '#e2cfc0' : '#fffaf0',
    ),
  );
  if (detail === 2) {
    // The legs are too thin for the coarse shape above.
    for (const [x, z] of [
      [-0.1, -0.17],
      [0.1, -0.17],
      [-0.11, 0.22],
      [0.11, 0.22],
    ] as const)
      bar(part, 'skin', [x, 0, z], [x, 0.6, z], 0.06, '#fffaf0', 2);
  }
  for (const side of [-1, 1]) {
    part.add(
      'gloss',
      tube(
        [
          [side * 0.045, 1.2, -0.46],
          [side * 0.07, 1.36, -0.4],
          [side * 0.1, 1.43, -0.27],
          [side * 0.12, 1.39, -0.15],
        ],
        0.026,
        detail === 0 ? 1 : 2,
      ),
      { colour: '#6b5a48' },
    );
    if (detail < 2)
      part.add('gloss', new SphereGeometry(0.02, 8, 6), {
        at: [side * 0.082, 1.16, -0.57],
        colour: '#1f1c1a',
      });
  }
  if (detail < 2) {
    part.add('cloth', new TorusGeometry(0.115, 0.028, 7, 18), {
      at: [0, 0.96, -0.35],
      turn: [1.05, 0, 0],
      colour: RED,
    });
    part.add(
      'gold',
      lathe(
        [
          [0.065, 0],
          [0.05, 0.07],
          [0, 0.1],
        ],
        12,
      ),
      { at: [0, 0.78, -0.47], colour: PAINT.gold },
    );
  }
  return part;
}

function base(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      width: 6,
      depth: 6,
      door: 4.5,
      paving: '#8dbb62',
      edge: '#a89c88',
      radius: 8.0,
      top: FLOOR,
      side: '#8a6a45',
      floor: GRASS,
      trim: CREAM,
      bulbs: 84,
    },
    detail,
  );
  // Mown rings in the meadow, and a target to land on in front.
  inlay(part, 'matte', { inner: 5.0, outer: 6.4, y: FLOOR + 0.007, colour: '#8ec163' }, detail);
  const [tx, , tz] = round(0, 6.0, 0);
  [ORANGE, CREAM, ORANGE, CREAM].forEach((colour, index) => {
    part.add(
      'matte',
      new CylinderGeometry(
        1.45 - index * 0.36,
        1.45 - index * 0.36,
        0.012,
        pick(detail, 40, 20, 12),
      ),
      { at: [tx, FLOOR + 0.012 + index * 0.006, tz], colour },
    );
  });
  mountain(part, detail);
  // Alpine flowers in drifts, boulders round the foot, and pines in the corners.
  if (detail < 2) {
    const flowers = pick(detail, 190, 80, 0);
    for (let index = 0; index < flowers; index++) {
      const angle = index * 2.39996;
      const reach = 4.0 + ((index * 0.7548) % 1) * 3.7;
      if (
        Math.sin(angle * 5 + reach) < -0.1 ||
        (Math.abs(Math.sin(angle / 2)) < 0.17 && reach > 4.3)
      )
        continue;
      const [x, , z] = round(angle, reach, 0);
      const high = 0.09 + (index % 4) * 0.03;
      bar(part, 'leaf', [x, FLOOR, z], [x, FLOOR + high, z], 0.012, '#5b8f45', 2);
      part.add('leaf', new SphereGeometry(0.05, 6, 4), {
        at: [x, FLOOR + high + 0.02, z],
        size: [1.25, 0.65, 1.25],
        colour: ['#f7fbff', '#f2c33a', '#7a6fd0', '#e8638c'][index % 4] as string,
      });
    }
  }
  for (const [angle, reach, size] of [
    [0.7, 3.9, 0.5],
    [1.75, 4.1, 0.38],
    [2.6, 3.8, 0.55],
    [3.9, 4.0, 0.42],
    [4.9, 3.85, 0.5],
    [5.6, 4.15, 0.34],
  ] as const) {
    boulder(
      part,
      round(angle, reach, FLOOR),
      [size, size * 0.75, size * 0.85],
      angle > 3 ? ROCK : DARK,
      detail,
    );
  }
  for (const [x, z, high] of [
    [-7.7, -7.7, 3.6],
    [-6.5, -8.0, 2.7],
    [-8.05, -6.4, 2.4],
    [7.8, -7.8, 3.3],
    [8.0, 7.9, 3.0],
    [7.0, 8.15, 2.1],
  ] as const) {
    tree(part, 'pine', [x, 0.05, z], high, detail === 0 ? 0 : 2);
  }
  // A signpost and a trestle where wings are mended.
  const post = new Part();
  bar(post, 'wood', [0, 0, 0], [0, 2.1, 0], 0.07, PAINT.darkOak, detail);
  for (const [y, yaw, colour, words] of [
    [1.8, 0.25, ORANGE, 'UP'],
    [1.36, -0.35, NAVY, 'DOWN'],
  ] as const) {
    const plank = new Part();
    plank.add('wood', soft([1.25, 0.34, 0.07], 0.025, detail), { at: [0.12, 0, 0.09], colour });
    lettering(
      plank,
      words,
      { at: [0.12, 0, 0.13], height: 0.22, colour: CREAM, material: 'matte' },
      detail,
    );
    post.join(plank, { at: [0, y, 0], turn: [0, yaw, 0] });
  }
  put(part, post, [6.7, 0.05, -8.0], -0.4);
  put(
    part,
    booth({ wall: '#a4703c', roof: RED, trim: CREAM }, detail),
    [-7.7, 0.02, 7.6],
    0.7,
    0.85,
  );
  bush(part, [-8.2, 0.05, 5.6], 0.7, '#5b8f45', detail, '#e8638c');
  bush(part, [8.15, 0.05, -5.8], 0.7, '#5b8f45', detail, '#f2c33a');
  return part;
}

function hub(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 48, 24, 12);
  part.add(
    'wood',
    lathe(
      [
        [0.9, -0.3],
        [1.1, -0.3],
        [1.14, 0],
        [1.1, 0.3],
        [0.9, 0.3],
      ],
      sides,
    ),
    { at: [0, HUB.height, 0], colour: '#b98a52' },
  );
  for (const y of [-0.26, 0.26]) hoopAt(part, 'metal', 1.13, 0.05, HUB.height + y, ORANGE, detail);
  bulbRing(part, 1.17, HUB.height + 0.27, 24, 0.04, detail);
  around(8, (angle) => {
    for (const side of [-1, 1]) {
      part.add('metal', soft([0.06, 0.4, 0.42], 0.025, detail), {
        at: [
          Math.sin(angle) * 1.24 + Math.cos(angle) * side * 0.22,
          HUB.height,
          Math.cos(angle) * 1.24 - Math.sin(angle) * side * 0.22,
        ],
        turn: [0, angle, 0],
        colour: PAINT.steel,
      });
    }
  });
  return part;
}

/** Two timbers with steel lattice between them. */
function arm(detail: Detail): Part {
  const part = new Part();
  tubeArm(
    part,
    { long: ARM, thick: 0.12, colour: CREAM, trim: ORANGE, bulbs: pick(detail, 12, 6, 0) },
    detail,
  );
  const under = (z: number) => -0.36 * (1 - z / ARM) - 0.06;
  bar(
    part,
    'metal',
    [0, under(0.3), -0.3],
    [0, under(ARM - 0.25), -ARM + 0.25],
    0.045,
    ORANGE,
    detail,
  );
  const struts = pick(detail, 11, 7, 0);
  for (let index = 0; index < struts; index++) {
    const [a, b] = [0.3 + (index / struts) * 4.4, 0.3 + ((index + 1) / struts) * 4.4];
    bar(
      part,
      'metal',
      index % 2 ? [0, under(a), -a] : [0, -0.02, -a],
      index % 2 ? [0, -0.02, -b] : [0, under(b), -b],
      0.02,
      PAINT.steel,
      detail === 0 ? 1 : 2,
    );
  }
  return part;
}

const NOSE = -1.24;

/** Where the cloth of the wing is, for a place from the middle to a tip, and from front to back. */
function wingAt(side: number, out: number, back: number): Point {
  const front = NOSE + out * 1.55;
  const rear = 0.78 + out * 0.36 - 0.14 * Math.sin(out * Math.PI);
  const billow = Math.sin(out * Math.PI) * Math.sin(Math.PI * back ** 0.7) * 0.17;
  return [side * out * 1.64, 2.17 + out * 0.17 + billow, front + (rear - front) * back];
}

/** A hang glider for two, who sit under its wing and face -Z. */
function glider(colours: readonly [string, string, string], pad: string, detail: Detail): Part {
  const part = new Part();
  const [main, second, edge] = colours;
  // Panels of cloth, from the middle of the wing to each tip.
  const panels: readonly (readonly [number, number, number, number, string])[] = [
    [0, 1, 0, 0.1, edge],
    [0, 0.24, 0.1, 1, main],
    [0.24, 0.42, 0.1, 1, second],
    [0.42, 0.68, 0.1, 1, main],
    [0.68, 0.84, 0.1, 1, second],
    [0.84, 1, 0.1, 1, edge],
  ];
  for (const side of [-1, 1]) {
    for (const [from, to, front, rear, colour] of panels) {
      const across = Math.max(1, Math.ceil((to - from) * pick(detail, 26, 13, 5)));
      part.add(
        'cloth',
        sheet(across, front === 0 ? 1 : pick(detail, 10, 5, 2), (u, v) =>
          wingAt(side, from + (to - from) * u, front + (rear - front) * v),
        ),
        { colour },
      );
    }
    // The frame: a tube down each front edge, a cross-bar, battens and wires.
    const lead = (out: number): Point => {
      const [x, y, z] = wingAt(side, out, 0);
      return [x, y - 0.02, z];
    };
    bar(part, 'metal', lead(0), lead(1), 0.035, PAINT.steel, detail);
    bar(part, 'metal', [0, 2.1, -0.2], lead(0.66), 0.024, PAINT.steel, detail);
    part.add('bulb', new SphereGeometry(0.055, pick(detail, 10, 6, 4), pick(detail, 7, 4, 3)), {
      at: wingAt(side, 1, 0.5),
      colour: PAINT.bulb,
    });
    // The triangle in front of the riders, which steers a real one.
    bar(part, 'metal', [0, 2.14, -0.62], [side * 0.56, 1.06, -0.78], 0.024, PAINT.steel, detail);
    // Straps from the keel to the seat.
    bar(
      part,
      'metal',
      [side * 0.1, 2.12, 0.32],
      [side * 0.6, 0.72, 0.3],
      0.03,
      PAINT.steel,
      detail,
    );
    if (detail === 2) continue;
    for (const out of [0.24, 0.42, 0.68, 0.84]) {
      const batten = Array.from({ length: 6 }, (_, index): Point => {
        const [x, y, z] = wingAt(side, out, 0.06 + index * 0.188);
        return [x, y + 0.008, z];
      });
      part.add('metal', tube(batten, 0.011, 1), { colour: '#e9edef' });
    }
    bar(part, 'metal', [side * 0.56, 1.06, -0.78], lead(0.66), 0.007, PAINT.iron, 2);
    bar(part, 'metal', [side * 0.56, 1.06, -0.78], [0, 2.12, 0.72], 0.007, PAINT.iron, 2);
    bar(part, 'metal', [side * 0.56, 1.06, -0.78], lead(0.02), 0.007, PAINT.iron, 2);
    for (let bulb = 1; bulb < pick(detail, 8, 5, 0); bulb++) {
      const [x, y, z] = lead(bulb / pick(detail, 8, 5, 1));
      part.add('bulb', new SphereGeometry(0.032, 8, 5), {
        at: [x, y + 0.01, z - 0.035],
        colour: PAINT.bulb,
      });
    }
  }
  bar(part, 'metal', [0, 2.13, NOSE - 0.02], [0, 2.13, 0.98], 0.035, PAINT.steel, detail);
  bar(part, 'metal', [-0.56, 1.06, -0.78], [0.56, 1.06, -0.78], 0.03, edge, detail);
  part.add('gloss', new SphereGeometry(0.07, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
    at: [0, 2.15, NOSE],
    colour: edge,
  });
  // The seat, in a light shell with a foot-rest, which the arm holds from below.
  put(part, bench({ width: 1.1, pad, shell: main, back: 0.72 }, detail), [0, 0.66, -0.05]);
  part.add('gloss', soft([1.12, 0.12, 0.36], 0.05, detail), {
    at: [0, 0.12, -0.62],
    turn: [0.12, 0, 0],
    colour: edge,
  });
  for (const side of [-1, 1]) {
    part.add(
      'metal',
      tube(
        [
          [side * 0.57, 0.15, -0.72],
          [side * 0.58, 0.16, -0.2],
          [side * 0.58, 0.4, 0.22],
          [side * 0.58, 0.85, 0.32],
        ],
        0.034,
        detail,
      ),
      { colour: PAINT.steel },
    );
    bar(part, 'metal', [0, 0.02, 0], [side * 0.58, 0.17, -0.12], 0.035, PAINT.steel, detail);
  }
  bar(part, 'metal', [0, 0, 0], [0, 0.5, 0], 0.07, PAINT.steel, detail);
  if (detail === 2) return part;
  // Ribbons stream from the back of the keel.
  for (const side of [-1, 1]) {
    part.add(
      'cloth',
      sheet(1, 9, (u, v) => [
        side * 0.05 + (u - 0.5) * 0.07 + side * v * 0.09,
        2.11 - v * 0.17 + Math.sin(v * 8 + side) * 0.03,
        0.96 + v * 0.32,
      ]),
      { colour: side < 0 ? second : edge },
    );
  }
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  hub: hub(detail),
  arm: arm(detail),
  'car-0': glider([ORANGE, CREAM, RED], NAVY, detail),
  'car-1': glider(['#2f8fc4', '#f7d64a', NAVY], '#d2452f', detail),
  'car-2': glider(['#5aa648', CREAM, '#2b6b45'], '#f0b13c', detail),
  'car-3': glider(['#8a55b0', '#f59ab4', '#4f2f7d'], '#2f8f8a', detail),
})) satisfies ModelSource;
