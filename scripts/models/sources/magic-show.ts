import { ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { cutout, polygon, smooth, soft } from '../kit/buildings.ts';
import { PAINT, bar, bulb, lathe, sheet, tube } from '../kit/fairground.ts';
import { character } from '../kit/figures.ts';
import type { Costume } from '../kit/figures.ts';
import { bush } from '../kit/grounds.ts';
import { definitionFor, lightUp } from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts } from '../kit/part.ts';
import { lettering, lights, star } from '../kit/round.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import { GOLDEN, TURN, making, pilasters, scattered, spark } from '../kit/shows.ts';
import type { Flat, Point } from '../kit/shows.ts';
import { HALL, canopy, curtain, hall, hallOutside, seatsOf, stageFront } from '../kit/theatre.ts';

const { motion } = definitionFor('magic-show', 'show');

const NIGHT = '#231a4a';
const PURPLE = '#5b2f9c';
const VIOLET = '#8a55cf';
const TEAL = '#1f8f97';
const CREAM = '#fff3dc';
const RED = '#d8303c';
const INK = '#1b1826';
const GOLD = PAINT.gold;
/** Bulbs are too small to need every side, and there are a great many of them. */
const small = (detail: Detail): Detail => (detail === 0 ? 1 : detail);
/** The top of the stage, and the opening in front of it. */
const STAGE = 1.0;
const OPENING = { z: -4.0, half: 4.4, high: 5.15 } as const;
const BACK = -8.5;
const FRONT = HALL.front + 0.06;

const LAMPS: readonly Lamp[] = [
  { at: [-4.4, 4.4, 4.4], colour: '#e8c8ff', reach: 6, power: 1.3 },
  { at: [4.4, 4.4, 4.4], colour: '#e8c8ff', reach: 6, power: 1.3 },
  { at: [-6.6, 3.6, 0.4], colour: '#d8b0ff', reach: 5, power: 0.8 },
  { at: [6.6, 3.6, 0.4], colour: '#d8b0ff', reach: 5, power: 0.8 },
  { at: [-6.6, 3.6, -3], colour: '#c8a0ff', reach: 4.6, power: 0.8 },
  { at: [6.6, 3.6, -3], colour: '#c8a0ff', reach: 4.6, power: 0.8 },
  { at: [0, 5.2, -0.6], colour: '#e0d0ff', reach: 6, power: 0.7 },
  // The lights of the stage.
  { at: [0, 4.9, -4.3], colour: '#fff2dc', reach: 6.5, power: 1.4 },
  { at: [-3.4, 1.9, -4.2], colour: '#ffd9a8', reach: 4.6, power: 0.8 },
  { at: [3.4, 1.9, -4.2], colour: '#ffd9a8', reach: 4.6, power: 0.8 },
  { at: [-2.6, 4.2, -2.4], colour: '#ffe8d0', reach: 4.6, power: 0.9 },
  { at: [2.6, 4.2, -2.4], colour: '#ffe8d0', reach: 4.6, power: 0.9 },
];
const lit = (part: Part, at: Point): Part => lightUp(part, LAMPS, '#a49cb8', at);

/** The four signs on playing cards, about one unit high. */
const SUITS = {
  heart: smooth([
    [0, -0.5],
    [0.3, -0.18],
    [0.48, 0.16],
    [0.32, 0.44],
    [0.1, 0.4],
    [0, 0.22],
    [-0.1, 0.4],
    [-0.32, 0.44],
    [-0.48, 0.16],
    [-0.3, -0.18],
  ]),
  spade: smooth([
    [0, 0.5],
    [0.26, 0.2],
    [0.46, -0.08],
    [0.32, -0.3],
    [0.1, -0.24],
    [0.06, -0.3],
    [0.18, -0.5],
    [-0.18, -0.5],
    [-0.06, -0.3],
    [-0.1, -0.24],
    [-0.32, -0.3],
    [-0.46, -0.08],
    [-0.26, 0.2],
  ]),
  diamond: polygon([
    [0, -0.5],
    [0.36, 0],
    [0, 0.5],
    [-0.36, 0],
  ]),
  club: smooth([
    [0, 0.5],
    [0.2, 0.38],
    [0.16, 0.12],
    [0.38, 0.12],
    [0.46, -0.1],
    [0.3, -0.28],
    [0.08, -0.2],
    [0.18, -0.5],
    [-0.18, -0.5],
    [-0.08, -0.2],
    [-0.3, -0.28],
    [-0.46, -0.1],
    [-0.38, 0.12],
    [-0.16, 0.12],
    [-0.2, 0.38],
  ]),
} as const;
type Suit = keyof typeof SUITS;
const inkOf = (suit: Suit): string => (suit === 'heart' || suit === 'diamond' ? RED : INK);

/** A playing card that faces +Z, with its middle at the origin. */
function card(suit: Suit, high: number, thick: number, detail: Detail, back = '#6a3fb0'): Part {
  const part = new Part();
  const wide = high * 0.68;
  part.add('gloss', soft([wide, high, thick], Math.min(0.04, thick * 0.45), detail), {
    colour: CREAM,
  });
  if (detail === 2) return part;
  part.box('gloss', [wide * 0.86, high * 0.9, thick * 0.2], {
    at: [0, 0, -thick * 0.45],
    colour: back,
  });
  part.add('gold', cutout(star(8, high * 0.24, high * 0.12), thick * 0.15, detail), {
    at: [0, 0, -thick * 0.62],
    colour: GOLD,
  });
  const sign = cutout(SUITS[suit], 0.02, detail, 3);
  part.add('gloss', sign, {
    at: [0, 0, thick / 2 - 0.012],
    size: [high * 0.46, high * 0.46, 1],
    colour: inkOf(suit),
  });
  for (const side of [-1, 1])
    part.add('gloss', sign, {
      at: [side * wide * 0.35, -side * high * -0.38, thick / 2 - 0.012],
      turn: [0, 0, side > 0 ? 0 : Math.PI],
      size: [high * 0.13, high * 0.13, 1],
      colour: inkOf(suit),
    });
  return part;
}

/** A hat with its opening at the top, as a magician holds it. It stands on y = 0. */
function upturnedHat(part: Part, radius: number, high: number, brim: number, detail: Detail): void {
  const sides = pick(detail, 56, 28, 14);
  part.add(
    'cloth',
    lathe(
      [
        [0, 0],
        [radius * 1.06, 0],
        [radius * 1.08, high * 0.05],
        [radius * 0.98, high * 0.4],
        [radius, high * 0.92],
        [brim, high * 0.99],
        [brim * 1.02, high * 1.03],
        [brim, high * 1.06],
        [radius * 0.93, high],
        [radius * 0.9, high * 0.9],
        [radius * 0.88, high * 0.12],
        [0, high * 0.12],
      ],
      sides,
    ),
    {
      colour: (x, y, z) =>
        Math.hypot(x, z) < radius * 0.94 && y > high * 0.1 && y < high * 0.99
          ? '#7a2f8f'
          : '#26222f',
    },
  );
  part.add(
    'gloss',
    new CylinderGeometry(radius * 1.025, radius * 1.01, high * 0.17, sides, 1, true),
    { at: [0, high * 0.8, 0], colour: RED },
  );
  part.add('gold', new TorusGeometry(brim * 1.01, brim * 0.012, 6, sides), {
    at: [0, high * 1.045, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: GOLD,
  });
}

/** A white rabbit that stands 1.75 m tall to the tips of its ears, and faces +Z. */
function rabbit(detail: Detail, waistcoat: string, hasHat = false): Part {
  const part = new Part();
  const cell = pick(detail, 0.045, 0.075, 0.15);
  const fur = '#fbf8f4';
  const body = blend(
    0.09,
    egg([0, 0.4, 0], [0.27, 0.36, 0.22]),
    egg([0, 0.72, 0.02], [0.17, 0.2, 0.15]),
    egg([0, 1.03, 0.04], [0.215, 0.205, 0.2]),
    mirrored(egg([0.085, 0.975, 0.2], [0.085, 0.065, 0.07])),
    mirrored(limb([0.15, 0.09, 0.04], [0.16, 0.06, 0.3], 0.1, 0.075)),
    mirrored(limb([0.08, 1.18, 0], [0.13, 1.62, -0.03], 0.062, 0.05)),
    ball([0, 0.32, -0.24], 0.1),
  );
  part.add(
    'cloth',
    sculpt(body, [-0.4, -0.05, -0.4], [0.4, 1.75, 0.42], cell, (x, y, z) =>
      y < 0.8 && y > 0.3 && Math.abs(z) < 0.4 && !(z > 0.1 && Math.abs(x) < 0.06 + (y - 0.3) * 0.18)
        ? waistcoat
        : fur,
    ),
  );
  for (const side of [-1, 1]) {
    part.add(
      'cloth',
      tube(
        [
          [side * 0.16, 0.76, 0.03],
          [side * 0.34, 0.68, 0.1],
          [side * 0.3, 0.84, 0.27],
        ],
        0.062,
        detail,
      ),
      { colour: fur },
    );
    part.add('cloth', new SphereGeometry(0.085, pick(detail, 12, 8, 5), pick(detail, 9, 6, 4)), {
      at: [side * 0.3, 0.87, 0.28],
      colour: fur,
    });
    if (detail === 2) continue;
    part.add('cloth', new SphereGeometry(0.045, 10, 8), {
      at: [side * 0.107, 1.42, 0.042],
      size: [0.75, 4.2, 0.45],
      turn: [-0.07, 0, -side * 0.11],
      colour: '#f2a9b8',
    });
    part.add('gloss', new SphereGeometry(0.042, 12, 9), {
      at: [side * 0.092, 1.09, 0.212],
      size: [0.9, 1.25, 0.6],
      colour: '#231a2c',
    });
    part.add('gloss', new SphereGeometry(0.013, 6, 5), {
      at: [side * 0.08, 1.11, 0.24],
      colour: '#ffffff',
    });
    for (const tilt of [-0.14, 0.1])
      bar(
        part,
        'metal',
        [side * 0.1, 0.99, 0.25],
        [side * 0.34, 0.99 + tilt * 0.6, 0.24],
        0.004,
        '#b8b0b8',
        2,
      );
  }
  if (detail < 2) {
    part.add('gloss', new SphereGeometry(0.032, 10, 8), {
      at: [0, 1.03, 0.272],
      size: [1.3, 0.9, 0.8],
      colour: '#ee8ba0',
    });
    part.box('gloss', [0.07, 0.075, 0.02], { at: [0, 0.9, 0.235], colour: '#ffffff' });
    for (const y of [0.42, 0.54])
      part.add('gold', new SphereGeometry(0.024, 8, 6), { at: [0.1, y, 0.215], colour: GOLD });
  }
  for (const side of [-1, 1])
    part.add('gloss', new ConeGeometry(0.075, 0.15, pick(detail, 10, 6, 4)), {
      at: [side * 0.075, 0.82, 0.18],
      turn: [0, 0, side * Math.PI * 0.5],
      size: [1, 1, 0.5],
      colour: RED,
    });
  if (hasHat) {
    const hat = new Part();
    hat.add(
      'cloth',
      lathe(
        [
          [0.2, 0],
          [0.2, 0.02],
          [0.12, 0.03],
          [0.11, 0.2],
          [0.13, 0.27],
          [0, 0.27],
        ],
        pick(detail, 22, 12, 7),
      ),
      { colour: '#26222f' },
    );
    hat.add('gloss', new CylinderGeometry(0.122, 0.122, 0.05, pick(detail, 22, 12, 7), 1, true), {
      at: [0, 0.06, 0],
      colour: RED,
    });
    part.join(hat, { at: [0, 1.2, 0.05], turn: [0.05, 0, 0.12] });
  }
  return part;
}

function inside(detail: Detail): Part {
  const part = new Part();
  hall(
    part,
    motion,
    {
      walls: '#33256a',
      panel: '#45338a',
      carpet: '#2a1f58',
      trim: '#d8ae5a',
      ceiling: '#171238',
      seat: '#7a2f8f',
    },
    detail,
  );
  seatsOf(part, motion, undefined, { seat: '#7d3fb5', trim: '#caa04c' }, small(detail));
  for (let each = 0; each < pick(detail, 60, 30, 0); each++)
    part.add('bulb', cutout(star(each % 4 ? 5 : 8, 0.07 + (each % 3) * 0.035, 0.03), 0.01, 2), {
      at: [-7.8 + scattered(each, 0.618) * 15.6, HALL.ceiling - 0.03, -3.6 + scattered(each) * 6],
      turn: [Math.PI / 2, 0, each],
      colour: each % 2 ? '#ffe9a8' : '#d8e4ff',
    });
  const { z, half, high } = OPENING;
  stageFront(part, { z, half, low: STAGE, high }, '#33256a', detail);
  // Gold rays spread out over the wall from behind the stage.
  const rays = pick(detail, 22, 14, 0);
  for (let ray = 0; ray < rays; ray++) {
    const angle = ((ray + 0.5) / rays - 0.5) * Math.PI * 1.06;
    const [s, c] = [Math.sin(angle), Math.cos(angle)];
    const reach = Math.min(8.05 / Math.max(1e-6, Math.abs(s)), 3.7 / Math.max(0.001, c));
    const near = Math.min(4.75 / Math.max(1e-6, Math.abs(s)), 3.25 / Math.max(0.001, c));
    if (reach - near < 0.35) continue;
    const place = (at: number, off: number): Flat => [s * at + c * off, 2.2 + c * at - s * off];
    part.add(
      'gold',
      cutout(
        polygon(
          [
            place(near, -0.05),
            place(near, 0.05),
            place(reach - 0.1, 0.17),
            place(reach - 0.1, -0.17),
          ].reverse(),
        ),
        0.04,
        2,
      ),
      { at: [0, 0, z + 0.005], colour: ray % 2 ? '#c8963c' : GOLD },
    );
  }
  // The frame round the stage, set with lamps.
  const frame = 0.34;
  for (const side of [-1, 1]) {
    part.add('gloss', soft([frame, high - STAGE + 0.35, 0.4], 0.08, detail), {
      at: [side * (half + frame / 2), (high + STAGE) / 2 + 0.12, z + 0.06],
      colour: TEAL,
    });
    for (const edge of [0.02, frame - 0.02])
      part.add('gold', soft([0.07, high - STAGE + 0.4, 0.46], 0.03, detail), {
        at: [side * (half + edge), (high + STAGE) / 2 + 0.12, z + 0.06],
        colour: GOLD,
      });
    lights(
      part,
      [side * (half + frame / 2), STAGE, z + 0.3],
      [side * (half + frame / 2), high + 0.2, z + 0.3],
      pick(detail, 13, 9, 3),
      0.06,
      small(detail),
    );
    // A giant card on each side, set at an angle.
    part.join(card(side < 0 ? 'spade' : 'heart', 2.1, 0.09, detail), {
      at: [side * 6.25, 2.75, z + 0.22],
      turn: [0, 0, -side * 0.13],
    });
    part.join(card(side < 0 ? 'diamond' : 'club', 1.7, 0.07, detail), {
      at: [side * 7.2, 2.5, z + 0.12],
      turn: [0, 0, -side * 0.36],
    });
  }
  part.add('gloss', soft([half * 2 + 0.9, 0.38, 0.42], 0.08, detail), {
    at: [0, high + 0.2, z + 0.07],
    colour: TEAL,
  });
  part.add('gold', soft([half * 2 + 1, 0.07, 0.48], 0.03, detail), {
    at: [0, high + 0.41, z + 0.07],
    colour: GOLD,
  });
  part.add('gold', soft([half * 2 + 0.1, 0.07, 0.48], 0.03, detail), {
    at: [0, high + 0.0, z + 0.07],
    colour: GOLD,
  });
  lights(
    part,
    [-half, high + 0.2, z + 0.31],
    [half, high + 0.2, z + 0.31],
    pick(detail, 24, 16, 6),
    0.06,
    small(detail),
  );
  // A crest in the middle: a hat with two wands behind it.
  const crest = new Part();
  crest.add('gold', new CylinderGeometry(0.52, 0.52, 0.09, pick(detail, 34, 18, 10)), {
    turn: [Math.PI / 2, 0, 0],
    colour: GOLD,
  });
  crest.add('gloss', new CylinderGeometry(0.45, 0.45, 0.12, pick(detail, 34, 18, 10)), {
    turn: [Math.PI / 2, 0, 0],
    colour: PURPLE,
  });
  for (const side of [-1, 1])
    bar(crest, 'gloss', [-side * 0.42, -0.36, 0.1], [side * 0.42, 0.4, 0.1], 0.028, CREAM, detail);
  crest.add(
    'cloth',
    cutout(
      polygon([
        [-0.17, -0.2],
        [0.17, -0.2],
        [0.18, 0.14],
        [0.3, 0.14],
        [0.3, 0.2],
        [-0.3, 0.2],
        [-0.3, 0.14],
        [-0.18, 0.14],
      ]),
      0.06,
      detail,
    ),
    { at: [0, 0, 0.12], colour: INK },
  );
  crest.box('gloss', [0.36, 0.07, 0.07], { at: [0, 0.08, 0.15], colour: RED });
  part.join(crest, { at: [0, high + 0.3, z + 0.36] });
  // A short curtain across the top, which hides what waits overhead.
  curtain(part, [0, high - 0.62, z - 0.12], [half * 2, 0.7], RED, detail, {
    folds: 24,
    depth: 0.05,
  });
  stage(part, detail);
  posters(part, detail);
  return lit(part, [0, 0, 0]);
}

function stage(part: Part, detail: Detail): void {
  const front = -3.25;
  // Boards, with the light of the lamps on them.
  part.box(
    'wood',
    [15.8, 0.08, OPENING.z - BACK],
    { at: [0, STAGE - 0.04, (OPENING.z + BACK) / 2], colour: '#7a4a3a' },
    pick(detail, 0.8, 1.6, 4),
  );
  const apron = polygon([
    [-5.0, 4.0],
    [-4.6, 3.35],
    [-3, 3.25],
    [3, 3.25],
    [4.6, 3.35],
    [5.0, 4.0],
  ]);
  part.add('wood', cutout(apron, 0.08, detail), {
    at: [0, STAGE - 0.08, 0],
    turn: [-Math.PI / 2, 0, 0],
    colour: '#7a4a3a',
  });
  part.box(
    'cloth',
    [9.2, STAGE - 0.18, 0.08],
    { at: [0, STAGE / 2 + 0.02, front - 0.14], colour: NIGHT },
    1,
  );
  part.add('gold', soft([9.3, 0.1, 0.12], 0.03, detail), {
    at: [0, STAGE - 0.05, front - 0.08],
    colour: GOLD,
  });
  for (let index = 0; index < pick(detail, 9, 9, 0); index++)
    part.add('gold', cutout(star(5, 0.2, 0.085), 0.03, detail), {
      at: [(index - 4) * 1, 0.52, front - 0.1],
      colour: index % 2 ? '#d8e0f0' : GOLD,
    });
  for (let lamp = 0; lamp < pick(detail, 12, 12, 0); lamp++) {
    const x = (lamp - 5.5) * 0.7;
    part.add('metal', new CylinderGeometry(0.09, 0.11, 0.1, 10), {
      at: [x, STAGE + 0.04, front - 0.16],
      colour: INK,
    });
    part.add('bulb', new SphereGeometry(0.06, 9, 6), {
      at: [x, STAGE + 0.09, front - 0.18],
      colour: '#fff0c8',
    });
  }
  // The sky at the back, with a spiral of stars.
  part.add(
    'matte',
    sheet(
      pick(detail, 20, 10, 4),
      pick(detail, 10, 5, 2),
      (u, v): Point => [(u - 0.5) * 13, 6 - v * 5, BACK],
      true,
    ),
    { colour: (_x, y) => (y > 4 ? '#1c1650' : y > 2.4 ? '#33248a' : '#5a35a8') },
  );
  for (let each = 0; each < pick(detail, 90, 45, 0); each++) {
    const [angle, out] = [each * 0.33, 0.25 + each * 0.05];
    const [x, y] = [Math.cos(angle) * out, 3.2 + Math.sin(angle) * out * 0.55];
    if (y > 5.8 || y < 1.1 || Math.abs(x) > 5) continue;
    spark(
      part,
      [x, y, BACK + 0.04],
      0.03 + 0.03 * scattered(each),
      each % 3 ? '#cfd8ff' : '#ffe9a8',
    );
  }
  // Curtains at each side that overlap, so that nobody sees what waits behind them.
  for (const side of [-1, 1])
    for (const [from, to] of [
      [-4.2, -5.7],
      [-5.5, -7.0],
      [-6.8, -8.45],
    ] as const) {
      const long = to - from;
      for (const flip of [false, true])
        part.add(
          'cloth',
          sheet(
            pick(detail, 26, 13, 5),
            pick(detail, 3, 2, 1),
            (u, v): Point => [
              side * (4.72 - 0.12 * u + 0.05 * Math.sin(u * 32)) + (flip ? 0.004 : 0),
              5.95 - v * 4.95,
              from + long * u,
            ],
            flip,
          ),
          { colour: '#8f2440' },
        );
    }
}

/** Bills about the show on the walls of the foyer, and a glass case of tricks. */
function posters(part: Part, detail: Detail): void {
  (
    [
      [-3, 2.92, 0, 'heart'],
      [3, 2.92, 0, 'spade'],
      [-8.2, 4.7, Math.PI / 2, 'club'],
    ] as const
  ).forEach(([x, z, turn, suit], index) => {
    const bill = new Part();
    bill.add('gold', soft([1.25, 1.65, 0.05], 0.02, detail), { colour: GOLD });
    bill.box('matte', [1.1, 1.5, 0.06], {
      at: [0, 0, 0.005],
      colour: ['#f2c14e', '#7fc8d8', '#f0a0b8'][index] as string,
    });
    if (detail < 2) {
      bill.add('matte', cutout(star(16, 0.52, 0.34), 0.01, 2), {
        at: [0, 0.08, 0.036],
        colour: CREAM,
      });
      bill.join(card(suit, 0.62, 0.02, 1), { at: [0, 0.08, 0.06], turn: [0, 0, 0.15] });
      bill.box('matte', [0.86, 0.16, 0.01], { at: [0, -0.58, 0.04], colour: PURPLE });
    }
    part.join(bill, { at: [x, 2.5, z], turn: [0, turn, 0] });
  });
  const [x, z] = [-7.2, 4.95];
  part.add('gloss', soft([1.7, 0.85, 0.5], 0.05, detail), { at: [x, 0.52, z], colour: PURPLE });
  part.add('gold', soft([1.76, 0.06, 0.56], 0.02, detail), { at: [x, 0.96, z], colour: GOLD });
  part.box('glass', [1.6, 0.5, 0.44], { at: [x, 1.24, z], colour: '#cfe4ff' });
  if (detail === 2) return;
  for (let ringAt = 0; ringAt < 3; ringAt++)
    part.add('metal', new TorusGeometry(0.13, 0.014, 6, 20), {
      at: [x - 0.5 + ringAt * 0.14, 1.16, z],
      turn: [0, ringAt, 0],
      colour: '#d8dce8',
    });
  for (const [index, suit] of (['heart', 'club', 'diamond', 'spade'] as const).entries())
    part.join(card(suit, 0.3, 0.012, 1), {
      at: [x + 0.1 + index * 0.1, 1.17 + index * 0.01, z + index * 0.02],
      turn: [0, 0, 0.4 - index * 0.27],
    });
}

const MAGICIAN: Costume = {
  skin: '#d9a077',
  coat: '#2b2440',
  trim: GOLD,
  legs: '#2b2440',
  boots: INK,
  hair: '#1f1712',
  beard: true,
};
const ASSISTANT: Costume = {
  skin: '#8a5636',
  coat: '#22a0a8',
  trim: '#ffe08a',
  legs: '#22a0a8',
  boots: CREAM,
  hair: '#20140f',
  hat: 'crown',
  skirt: true,
};

function magician(detail: Detail): Part {
  const part = new Part();
  character(
    part,
    MAGICIAN,
    [
      [-0.4, 1.36, 0.3],
      [0.44, 1.3, 0.24],
    ],
    detail,
  );
  part.add(
    'cloth',
    lathe(
      [
        [0.25, 0],
        [0.25, 0.02],
        [0.15, 0.04],
        [0.14, 0.24],
        [0.17, 0.36],
        [0, 0.36],
      ],
      pick(detail, 26, 14, 7),
    ),
    { at: [0, 1.71, -0.01], colour: INK },
  );
  part.add('gloss', new CylinderGeometry(0.152, 0.152, 0.07, pick(detail, 26, 14, 7), 1, true), {
    at: [0, 1.79, -0.01],
    colour: RED,
  });
  part.box('gloss', [0.13, 0.05, 0.03], { at: [0, 1.43, 0.13], colour: RED });
  // A cape with a red lining, open at the front.
  for (const isLining of [false, true])
    part.add(
      'cloth',
      sheet(
        pick(detail, 28, 16, 8),
        pick(detail, 8, 4, 2),
        (u, v): Point => {
          const angle = Math.PI * (0.42 + 1.16 * u);
          const wide =
            0.2 + 0.36 * v ** 0.8 + 0.035 * Math.sin(u * 40) * v - (isLining ? 0.012 : 0);
          return [Math.sin(angle) * wide, 1.42 - v * 1.24, Math.cos(angle) * wide * 0.8 - 0.03];
        },
        isLining,
      ),
      { colour: isLining ? RED : NIGHT },
    );
  part.add('gold', new TorusGeometry(0.2, 0.025, 6, pick(detail, 22, 12, 7), Math.PI * 1.2), {
    at: [0, 1.42, -0.03],
    turn: [Math.PI / 2, 0, -Math.PI * 1.1],
    size: [1, 0.8, 1],
    colour: GOLD,
  });
  return lit(part, [-1.5, STAGE, -5.3]);
}

/** Half of a long box on wheels. The head end reaches from -X to the cut, and the feet end follows it. */
function box(isHead: boolean, detail: Detail): Part {
  const part = new Part();
  const [low, high] = [0.72, 1.34];
  const paint = isHead ? RED : TEAL;
  part.add('gloss', soft([0.96, high - low, 0.74], 0.03, detail), {
    at: [0, (low + high) / 2, 0],
    colour: paint,
  });
  for (const y of [low, high])
    part.add('gold', soft([1.0, 0.06, 0.79], 0.02, detail), { at: [0, y, 0], colour: GOLD });
  for (const x of [-0.47, 0.47])
    part.add('gold', soft([0.05, high - low, 0.79], 0.02, detail), {
      at: [x, (low + high) / 2, 0],
      colour: GOLD,
    });
  for (const face of [-1, 1])
    part.add('gold', cutout(star(5, 0.21, 0.09), 0.02, detail), {
      at: [0, 1.03, face > 0 ? 0.37 : -0.39],
      colour: CREAM,
    });
  for (const x of [-0.38, 0.38])
    for (const z of [-0.27, 0.27]) {
      bar(part, 'metal', [x, 0.1, z], [x, low, z], 0.03, '#c8ccd8', detail);
      part.add('gloss', new SphereGeometry(0.07, 10, 7), { at: [x, 0.07, z], colour: INK });
    }
  if (isHead) {
    // Only the head shows. It lies on its back, so that it looks up at the ceiling.
    const head = new Part();
    const cell = pick(detail, 0.035, 0.06, 0.12);
    head.add(
      'matte',
      sculpt(
        blend(
          0.03,
          egg([0, 0, 0], [0.125, 0.15, 0.135]),
          ball([0, -0.015, 0.145], 0.026),
          mirrored(ball([0.128, 0, 0], 0.028)),
        ),
        [-0.2, -0.2, -0.2],
        [0.2, 0.2, 0.24],
        cell,
        () => '#e8b48c',
      ),
    );
    head.add(
      'matte',
      sculpt(
        blend(0.05, egg([0, 0.05, -0.04], [0.145, 0.14, 0.13]), ball([0, 0.17, -0.02], 0.07)),
        [-0.2, -0.2, -0.24],
        [0.2, 0.28, 0.2],
        cell,
        () => '#c4532c',
      ),
    );
    if (detail < 2) {
      for (const side of [-1, 1]) {
        head.add('gloss', new SphereGeometry(0.023, 8, 6), {
          at: [side * 0.048, 0.02, 0.118],
          colour: '#fdfaf0',
        });
        head.add('gloss', new SphereGeometry(0.013, 6, 5), {
          at: [side * 0.047, 0.02, 0.137],
          colour: INK,
        });
      }
      head.add('gloss', new SphereGeometry(0.035, 10, 7), {
        at: [0, -0.075, 0.115],
        size: [1.1, 0.8, 0.5],
        colour: '#7a2d28',
      });
    }
    // Turned so that its face is towards the audience, with its crown to the left.
    part.join(head, { at: [-0.62, 1.05, 0], turn: [-0.45, 0, Math.PI / 2] });
  }
  return lit(part, [0, STAGE, -5.7]);
}

function build(detail: Detail): Parts {
  const curtainSide = (side: 1 | -1) =>
    lit(
      making((part) => {
        curtain(part, [0, 0, 0], [4.75, 4.6], '#b3243c', detail, { folds: 17, depth: 0.07 });
        if (detail < 2) {
          part.box('gold', [4.7, 0.09, 0.16], { at: [0, 0.14, 0], colour: GOLD });
          for (let index = 0; index < 8; index++)
            part.add('gold', cutout(star(5, 0.2, 0.085), 0.02, detail), {
              at: [((index % 4) - 1.5) * 1.15, index < 4 ? 1.5 : 3.1, 0.08],
              colour: GOLD,
            });
        }
      }),
      [side * 2.35, STAGE, -4.35],
    );
  return {
    static: outside(detail),
    'hat-rabbit': making((part) =>
      part.join(rabbit(detail === 0 ? 1 : detail, PURPLE), { size: 1.85 }),
    ),
    inside: inside(detail),
    'inside-curtain-left': curtainSide(-1),
    'inside-curtain-right': curtainSide(1),
    'inside-magician': magician(detail),
    'inside-wand': making((part) => {
      bar(part, 'gloss', [0, -0.08, 0], [0, 0.34, 0], 0.014, INK, detail);
      bar(part, 'gloss', [0, 0.34, 0], [0, 0.42, 0], 0.016, CREAM, detail);
      part.add('glow', cutout(star(8, 0.1, 0.028), 0.012, 2), {
        at: [0, 0.45, 0],
        colour: '#fff2b0',
      });
      for (let index = 0; index < pick(detail, 7, 4, 0); index++) {
        const angle = index * GOLDEN;
        spark(
          part,
          [Math.sin(angle) * 0.15, 0.45 + Math.cos(angle) * 0.13, 0.05 * Math.sin(index)],
          0.016,
          index % 2 ? '#ffd0f4' : '#bfe8ff',
        );
      }
    }),
    'inside-table': lit(
      making((part) => {
        part.add(
          'cloth',
          sheet(pick(detail, 48, 24, 12), 3, (u, v): Point => {
            const angle = u * TURN;
            const wide = 0.42 + 0.12 * v + 0.035 * v * Math.sin(u * TURN * 9);
            return [Math.sin(angle) * wide, 0.92 - v * 0.9, Math.cos(angle) * wide];
          }),
          { colour: (_x, y) => (y < 0.1 ? GOLD : VIOLET) },
        );
        part.add('gold', new CylinderGeometry(0.44, 0.44, 0.04, pick(detail, 34, 18, 10)), {
          at: [0, 0.93, 0],
          colour: GOLD,
        });
        const hat = new Part();
        upturnedHat(hat, 0.24, 0.42, 0.38, detail);
        part.join(hat, { at: [0, 0.95, 0] });
      }),
      [0.35, STAGE, -5.3],
    ),
    'inside-rabbit': lit(
      making((part) => part.join(rabbit(detail, VIOLET), { at: [0, -0.32, 0], size: 0.5 })),
      [0.35, 2, -5.3],
    ),
    'inside-dove': making((part) => {
      const cell = pick(detail, 0.022, 0.04, 0.08);
      part.add(
        'cloth',
        sculpt(
          blend(
            0.03,
            egg([0, 0, 0], [0.065, 0.065, 0.13]),
            ball([0, 0.075, 0.11], 0.05),
            limb([0, 0.01, -0.1], [0, 0.03, -0.22], 0.04, 0.02),
          ),
          [-0.12, -0.12, -0.28],
          [0.12, 0.16, 0.2],
          cell,
          () => '#ffffff',
        ),
      );
      part.add('cloth', new ConeGeometry(0.08, 0.18, 6), {
        at: [0, 0.03, -0.25],
        turn: [Math.PI / 2, 0, 0],
        size: [1, 1, 0.25],
        colour: '#f0f0fa',
      });
      part.add('gloss', new ConeGeometry(0.014, 0.05, 6), {
        at: [0, 0.07, 0.175],
        turn: [Math.PI / 2, 0, 0],
        colour: '#f0a04c',
      });
    }),
    ...Object.fromEntries(
      ([-1, 1] as const).map((side) => [
        `inside-dove-${side < 0 ? 'left' : 'right'}`,
        making((part) => {
          const wing = smooth(
            [
              [0, 0.09],
              [0.2, 0.12],
              [0.36, 0.02],
              [0.3, -0.08],
              [0.16, -0.11],
              [0, -0.08],
            ]
              .map(([x, y]) => [(x as number) * side, y as number] as Flat)
              .slice(0)
              .sort((a, b) => 0 * (a[0] - b[0])),
          );
          part.add('cloth', cutout(wing, 0.012, detail, 4), {
            turn: [Math.PI / 2, 0, 0],
            colour: '#ffffff',
          });
        }),
      ]),
    ),
    'inside-couch': lit(
      making((part) => {
        part.add('gloss', soft([2.1, 0.12, 0.72], 0.05, detail), {
          at: [0, 0.58, 0],
          colour: PURPLE,
        });
        part.add('cloth', soft([2.0, 0.16, 0.66], 0.07, detail), {
          at: [0, 0.7, 0],
          colour: '#e8588a',
        });
        part.add('gold', soft([2.16, 0.05, 0.78], 0.02, detail), { at: [0, 0.6, 0], colour: GOLD });
        part.add('cloth', soft([0.34, 0.13, 0.5], 0.06, detail), {
          at: [-0.82, 0.83, 0],
          colour: CREAM,
        });
        for (const x of [-0.85, 0.85])
          for (const z of [-0.26, 0.26])
            part.add(
              'gold',
              lathe(
                [
                  [0.03, 0],
                  [0.05, 0.08],
                  [0.03, 0.2],
                  [0.06, 0.4],
                  [0.04, 0.53],
                ],
                pick(detail, 12, 7, 5),
              ),
              { at: [x, 0, z], colour: GOLD },
            );
      }),
      [0.35, STAGE, -6],
    ),
    'inside-assistant': lit(
      making((part) =>
        character(
          part,
          ASSISTANT,
          [
            [-0.3, 0.82, 0.08],
            [0.3, 0.82, 0.08],
          ],
          detail,
        ),
      ),
      [1.2, STAGE, -5.6],
    ),
    'inside-hoop': making((part) => {
      part.add(
        'gold',
        new TorusGeometry(0.72, 0.035, pick(detail, 8, 6, 4), pick(detail, 44, 24, 12)),
        { turn: [0, Math.PI / 2, 0], colour: GOLD },
      );
      for (let index = 0; index < pick(detail, 12, 8, 0); index++)
        spark(
          part,
          [0, Math.cos((index / 12) * TURN) * 0.72, Math.sin((index / 12) * TURN) * 0.72],
          0.05,
          '#fff2b0',
        );
    }),
    'inside-box-head': box(true, detail),
    'inside-box-feet': box(false, detail),
    'inside-foot': making((part) => {
      part.add('gloss', new SphereGeometry(0.085, pick(detail, 14, 9, 5), pick(detail, 10, 7, 4)), {
        at: [0.05, 0.08, 0],
        size: [0.75, 1.5, 0.85],
        colour: '#ffd45a',
      });
      part.add('cloth', new CylinderGeometry(0.055, 0.06, 0.16, 10), {
        at: [0, -0.02, 0],
        turn: [0, 0, Math.PI / 2],
        colour: CREAM,
      });
    }),
    'inside-saw': making((part) => {
      const teeth: Flat[] = [
        [-0.95, 0.16],
        [-0.95, 0],
      ];
      const count = pick(detail, 24, 24, 8);
      for (let tooth = 0; tooth < count; tooth++)
        teeth.push(
          [-0.95 + ((tooth + 0.5) / count) * 1.7, -0.06],
          [-0.95 + ((tooth + 1) / count) * 1.7, 0],
        );
      teeth.push([0.75, 0.32]);
      part.add('metal', cutout(polygon(teeth), 0.02, detail), {
        at: [0.01, 0, 0],
        turn: [0, Math.PI / 2, 0],
        colour: '#e4e8f2',
      });
      part.add('wood', new TorusGeometry(0.16, 0.05, 7, pick(detail, 18, 11, 7)), {
        at: [0, 0.16, -0.92],
        turn: [0, Math.PI / 2, 0],
        size: [1, 1.25, 1],
        colour: '#b8702c',
      });
      lit(part, [0, 2.5, -5.7]);
    }),
    'inside-drape': lit(
      making((part) => {
        for (const flip of [false, true])
          part.add(
            'cloth',
            sheet(
              pick(detail, 54, 27, 12),
              pick(detail, 8, 4, 2),
              (u, v): Point => {
                const angle = u * TURN;
                const wide =
                  0.1 +
                  0.62 * Math.min(1, v * 3) ** 0.6 +
                  0.12 * v +
                  0.05 * Math.sin(angle * 11) * v;
                return [Math.sin(angle) * wide, 2.45 * (1 - v), Math.cos(angle) * wide];
              },
              flip,
            ),
            { colour: (_x, y) => (y < 0.16 ? GOLD : '#c81f6a') },
          );
        part.add('gold', new SphereGeometry(0.13, 14, 10), { at: [0, 2.5, 0], colour: GOLD });
        for (let index = 0; index < pick(detail, 16, 10, 0); index++) {
          const angle = index * GOLDEN;
          spark(
            part,
            [Math.sin(angle) * 0.82, 0.4 + 1.5 * scattered(index), Math.cos(angle) * 0.82],
            [0.06, 0.06, 0.06],
            '#ffe9a8',
            'gold',
          );
        }
      }),
      [0, STAGE, -5.5],
    ),
    'inside-bunny': lit(
      making((part) => part.join(rabbit(detail, PURPLE, true), { size: 1.22 })),
      [0, STAGE, -5.5],
    ),
    'inside-moon': making((part) => {
      const curve: Flat[] = [];
      for (let step = 0; step <= 14; step++) {
        const a = -0.6 + (step / 14) * (Math.PI + 1.2);
        curve.push([-Math.sin(a) * 0.62, Math.cos(a) * 0.62]);
      }
      for (let step = 14; step >= 0; step--) {
        const a = -0.42 + (step / 14) * (Math.PI + 0.84);
        curve.push([0.17 - Math.sin(a) * 0.46, Math.cos(a) * 0.5]);
      }
      part.add('glow', cutout(polygon(curve.reverse()), 0.08, detail), { colour: '#ffe9a0' });
      bar(part, 'metal', [0, 0.6, 0.04], [0, 2.2, 0.04], 0.008, '#9a90c0', 2);
    }),
    'inside-card-red': card('heart', 0.62, 0.02, detail),
    'inside-card-black': card('spade', 0.62, 0.02, detail, RED),
  };
}

function outside(detail: Detail): Part {
  const part = new Part();
  hallOutside(
    part,
    {
      wall: (_x, y) => (y > 3.2 ? '#33257a' : '#3d2c8c'),
      trim: '#c99a42',
      paving: '#c3b8d8',
      cloth: '#a8204c',
      fence: ['#3d2c8c', '#f2c65a'],
    },
    detail,
  );
  const { half, far, front } = HALL;
  pilasters(part, 6.4, '#c99a42', detail);
  // Stars over the walls.
  const wallStar = (x: number, y: number, z: number, turn: number, index: number) =>
    part.add(
      'gold',
      cutout(star(index % 3 ? 5 : 8, 0.16 + 0.1 * scattered(index), 0.07), 0.05, 2),
      {
        at: [x, y, z],
        turn: [0, turn, scattered(index, 0.33)],
        colour: index % 2 ? '#f2e2b0' : GOLD,
      },
    );
  if (detail < 2) {
    for (let index = 0; index < 22; index++)
      wallStar(
        -7.6 + scattered(index, 0.618) * 15.2,
        1.0 + scattered(index) * 4.6,
        far - 0.06,
        Math.PI,
        index,
      );
    for (const side of [-1, 1])
      for (let index = 0; index < 20; index++)
        wallStar(
          side * (half + 0.05),
          1.0 + scattered(index + 3) * 4.6,
          far + 0.8 + scattered(index, 0.618) * 12,
          (side * Math.PI) / 2,
          index,
        );
    for (let index = 0; index < 16; index++) {
      const x = -7.8 + scattered(index + 1, 0.618) * 15.6;
      if (Math.abs(x) > 5.8) wallStar(x, 3.3 + scattered(index + 2) * 2.5, FRONT, 0, index);
    }
  }
  // The roof, with a gold edge, and steps up to the hat.
  part.box(
    'matte',
    [half * 2 + 0.3, 0.16, front - far + 0.3],
    { at: [0, 6.44, (front + far) / 2], colour: '#2c2066' },
    pick(detail, 2, 4, 9),
  );
  const middle = -1.6;
  const sides = pick(detail, 64, 32, 14);
  part.add(
    'gloss',
    lathe(
      [
        [6.2, 0],
        [6.2, 0.18],
        [5.5, 0.18],
        [5.5, 0.38],
        [0, 0.38],
      ],
      sides,
    ),
    { at: [0, 6.5, middle], colour: TEAL },
  );
  for (const [radius, y] of [
    [6.2, 6.68],
    [5.5, 6.88],
  ] as const)
    part.add('gold', new TorusGeometry(radius, 0.06, 6, sides), {
      at: [0, y, middle],
      turn: [Math.PI / 2, 0, 0],
      colour: GOLD,
    });
  if (detail < 2)
    for (let lamp = 0; lamp < 36; lamp++)
      bulb(
        part,
        [Math.sin((lamp / 36) * TURN) * 5.85, 6.74, middle + Math.cos((lamp / 36) * TURN) * 5.85],
        0.085,
        1,
      );
  const hat = new Part();
  upturnedHat(hat, 3.5, 3.9, 5.3, detail);
  part.join(hat, { at: [0, 6.86, middle] });
  // A great wand leans on the hat, with a star at its tip.
  const [foot, tip]: [Point, Point] = [
    [7.2, 6.55, 3.2],
    [3.3, 13.0, 0.6],
  ];
  const share = (at: number): Point => [
    foot[0] + (tip[0] - foot[0]) * at,
    foot[1] + (tip[1] - foot[1]) * at,
    foot[2] + (tip[2] - foot[2]) * at,
  ];
  bar(part, 'gloss', foot, share(0.12), 0.2, CREAM, detail);
  bar(part, 'gloss', share(0.12), share(0.86), 0.19, INK, detail);
  bar(part, 'gloss', share(0.86), tip, 0.2, CREAM, detail);
  part.add('bulb', cutout(star(8, 0.75, 0.24), 0.12, detail), {
    at: [tip[0] - 0.1, tip[1] + 0.2, tip[2]],
    colour: '#fff0a8',
  });
  for (let index = 0; index < pick(detail, 16, 10, 0); index++) {
    const at = 0.7 + index * 0.13;
    part.add('bulb', cutout(star(5, 0.13 + 0.06 * scattered(index), 0.05), 0.04, 2), {
      at: [
        tip[0] - 0.4 - Math.cos(index * 0.7) * at * 0.8 - index * 0.12,
        tip[1] + 0.2 + Math.sin(index * 0.7) * at * 0.5,
        tip[2] + 0.3,
      ],
      colour: index % 2 ? '#ffd0f4' : '#ffe9a8',
    });
  }
  facade(part, detail);
  return part;
}

function facade(part: Part, detail: Detail): void {
  const z = FRONT;
  canopy(part, { y: 3.55, wide: 6.6, deep: 1.5, colour: '#a8204c', trim: GOLD }, detail);
  // The name, on a board with rows of lamps.
  part.add('gold', soft([9.7, 1.62, 0.2], 0.08, detail), { at: [0, 5.2, z + 0.14], colour: GOLD });
  part.add('gloss', soft([9.4, 1.34, 0.26], 0.08, detail), {
    at: [0, 5.2, z + 0.16],
    colour: '#1f1648',
  });
  lettering(
    part,
    'MAGIC SHOW',
    { at: [0, 5.2, z + 0.33], height: 0.86, colour: '#ffeab0', material: 'bulb' },
    detail,
  );
  for (const y of [4.52, 5.88])
    lights(
      part,
      [-4.85, y, z + 0.27],
      [4.85, y, z + 0.27],
      pick(detail, 24, 18, 6),
      0.06,
      small(detail),
    );
  // A fan of cards over each end of the board.
  const suits: readonly Suit[] = ['club', 'diamond', 'spade', 'heart'];
  for (const side of [-1, 1])
    for (let index = 0; index < 4; index++) {
      const angle = side * (0.55 - index * 0.3);
      const own = new Part();
      own.join(card(suits[side < 0 ? index : 3 - index] as Suit, 1.9, 0.06, detail), {
        at: [0, 1.35, 0],
      });
      part.join(own, { at: [side * 6.6, 6.35, z - 0.25 + index * 0.1], turn: [0, 0, -angle] });
    }
  // Two cards as tall as a person stand guard by the path.
  for (const side of [-1, 1]) {
    const own = card(side < 0 ? 'heart' : 'spade', 2.5, 0.14, detail);
    part.join(own, { at: [side * 2.3, 1.42, 6.75], turn: [0, -side * 0.22, 0] });
    part.add('gloss', soft([1.9, 0.22, 0.6], 0.06, detail), {
      at: [side * 2.3, 0.16, 6.75],
      turn: [0, -side * 0.22, 0],
      colour: PURPLE,
    });
    for (const [x, zAt, size] of [
      [7.7, 7.6, 0.75],
      [7.9, 6.5, 0.6],
      [3.4, 8.2, 0.42],
      [1.1, 8.2, 0.42],
    ] as const)
      bush(part, [side * x, 0.06, zAt], size, detail === 0 ? 1 : detail);
  }
  // A ticket desk under the canopy, with a crystal ball on it.
  part.add('gloss', soft([2.0, 1.0, 0.7], 0.06, detail), { at: [0, 0.58, 6.1], colour: TEAL });
  part.add('gold', soft([2.12, 0.08, 0.82], 0.03, detail), { at: [0, 1.1, 6.1], colour: GOLD });
  part.add('gold', cutout(star(8, 0.34, 0.15), 0.04, detail), {
    at: [0, 0.58, 6.44],
    colour: GOLD,
  });
  part.add(
    'gold',
    lathe(
      [
        [0.24, 0],
        [0.2, 0.08],
        [0.13, 0.14],
        [0.17, 0.2],
      ],
      pick(detail, 20, 12, 7),
    ),
    { at: [0, 1.13, 6.1], colour: GOLD },
  );
  part.add('glow', new SphereGeometry(0.29, pick(detail, 26, 14, 8), pick(detail, 18, 10, 6)), {
    at: [0, 1.55, 6.1],
    colour: (x, y) => (Math.sin(x * 14 + y * 9) > 0.3 ? '#f4d8ff' : '#b88af0'),
  });
}

export default { build, shading: 0.5 } satisfies ModelSource;
