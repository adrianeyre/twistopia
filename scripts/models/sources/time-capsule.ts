import {
  Color,
  ConeGeometry,
  CylinderGeometry,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { cutout, polygon, smooth, soft } from '../kit/buildings.ts';
import { PAINT, bar, lathe, sheet, tube } from '../kit/fairground.ts';
import { character } from '../kit/figures.ts';
import type { Costume } from '../kit/figures.ts';
import { bush } from '../kit/grounds.ts';
import { definitionFor, lightUp, pierced } from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts } from '../kit/part.ts';
import { lettering, lights, star } from '../kit/round.ts';
import { blend, egg, limb, mirrored, sculpt, slab } from '../kit/sculpt.ts';
import {
  GOLDEN,
  TURN,
  bucketSeats,
  globe,
  grounds,
  handrail,
  making,
  scattered,
  spark,
} from '../kit/shows.ts';
import type { Flat, Point } from '../kit/shows.ts';
import { ropes } from '../kit/theatre.ts';

const { motion } = definitionFor('time-capsule', 'show');

/** The middle of the turning floor, its size, and how far the round wall is from it. */
const C = -1.5;
const FLOOR = 3.4;
const ROOM = 8.15;
const CEILING = 6;
/** The straight wall between the theatre and the foyer, and the front of the foyer. */
const WALL = 3.55;
const FRONT = 7.7;
const DECK = 0.6;
const DOORS = [-6, 6] as const;
const DRUM = 8.75;

const COPPER = '#b8743a';
const BRASS = '#d8a548';
const CREAM = '#f6ecd4';
const TEAL = '#1f6f74';
const OAK = '#6e4426';
const DARK = '#2a221e';
const GOLD = PAINT.gold;
const small = (detail: Detail): Detail => (detail === 0 ? 1 : detail);

/** A place in the round room. An angle of 0 is the back, and 90 is on the left. In degrees. */
const place = (angle: number, radius: number, y: number): Point => {
  const turned = (angle * Math.PI) / 180;
  return [-Math.sin(turned) * radius, y, C - Math.cos(turned) * radius];
};
/** Puts something there, so that what it shows along +Z looks at the audience. */
const stands = (
  part: Part,
  other: Part,
  angle: number,
  radius: number,
  y = 0.1,
  turn = 0,
  size = 1,
) =>
  part.join(other, {
    at: place(angle, radius, y),
    turn: [0, ((angle + turn) * Math.PI) / 180, 0],
    size,
  });

/** The walls between the scenes stand at these angles. */
const EDGES = { study: [-45, 45], past: [45, 112], future: [248, 315] } as const;

const lampAt = (
  angle: number,
  radius: number,
  y: number,
  colour: string,
  reach: number,
  power: number,
): Lamp => ({ at: place(angle, radius, y), colour, reach, power });
const LAMPS: readonly Lamp[] = [
  lampAt(-18, 5, 4.4, '#ffd49a', 5.5, 1.3),
  lampAt(20, 5, 4.4, '#ffd49a', 5.5, 1.3),
  lampAt(8, 5.0, 1.8, '#9affea', 2.6, 0.9),
  lampAt(60, 5, 4.4, '#ffd08a', 5.5, 1.35),
  lampAt(97, 5, 4.4, '#ffb878', 5.5, 1.35),
  lampAt(80, 6.6, 1.4, '#ff8a4a', 3.4, 0.8),
  lampAt(180, 3.8, 3.2, '#c8a8ff', 4.6, 1.1),
  lampAt(263, 5, 4.4, '#a8c8ff', 5.5, 1.35),
  lampAt(300, 5, 4.4, '#d8a8ff', 5.5, 1.35),
  lampAt(281, 6.4, 1.2, '#5fe8ff', 3.6, 0.8),
  { at: [-4.6, 3.6, 5.8], colour: '#ffd9a0', reach: 5.5, power: 1.3 },
  { at: [4.6, 3.6, 5.8], colour: '#ffd9a0', reach: 5.5, power: 1.3 },
  { at: [0, 5.2, C], colour: '#ffe4c0', reach: 5, power: 0.75 },
];
const lit = (part: Part, at: Point = [0, 0, 0], turn = 0): Part => {
  // A part that stands at an angle has to be turned before it is lit, and then turned back.
  if (!turn) return lightUp(part, LAMPS, '#a09aa0', at);
  const [s, c] = [Math.sin((turn * Math.PI) / 180), Math.cos((turn * Math.PI) / 180)];
  const lamps = LAMPS.map((lamp): Lamp => {
    const [x, y, z] = [lamp.at[0] - at[0], lamp.at[1] - at[1], lamp.at[2] - at[2]];
    return { ...lamp, at: [x * c - z * s, y, x * s + z * c] };
  });
  return lightUp(part, lamps, '#a09aa0');
};
const litAt = (part: Part, angle: number, radius: number, y = 0.1): Part =>
  lit(part, place(angle, radius, y), angle);

/** A wheel with teeth, a rim and spokes. It faces +Z. */
function gear(
  part: Part,
  radius: number,
  teeth: number,
  thick: number,
  colour: string,
  detail: Detail,
): void {
  const outline: Flat[] = [];
  const count = detail === 2 ? Math.round(teeth / 2) : teeth;
  for (let tooth = 0; tooth < count; tooth++)
    for (const [share, out] of [
      [0, 0.92],
      [0.22, 1.08],
      [0.5, 1.08],
      [0.72, 0.92],
    ] as const) {
      const angle = ((tooth + share) / count) * TURN;
      outline.push([Math.cos(angle) * radius * out, Math.sin(angle) * radius * out]);
    }
  const shape = polygon(outline);
  const holes = detail === 2 ? 0 : 5;
  for (let hole = 0; hole < holes; hole++) {
    const [from, to] = [((hole + 0.14) / holes) * TURN, ((hole + 0.86) / holes) * TURN];
    const ring: Flat[] = [];
    for (let step = 0; step <= 6; step++)
      ring.push([
        Math.cos(from + ((to - from) * step) / 6) * radius * 0.74,
        Math.sin(from + ((to - from) * step) / 6) * radius * 0.74,
      ]);
    for (let step = 3; step >= 0; step--)
      ring.push([
        Math.cos(from + ((to - from) * step) / 3) * radius * 0.3,
        Math.sin(from + ((to - from) * step) / 3) * radius * 0.3,
      ]);
    shape.holes.push(polygon(ring));
  }
  part.add('gold', cutout(shape, thick, detail, 1), { at: [0, 0, -thick / 2], colour });
  part.add(
    'gold',
    new CylinderGeometry(radius * 0.2, radius * 0.24, thick * 1.8, pick(detail, 20, 12, 7)),
    { turn: [Math.PI / 2, 0, 0], colour: BRASS },
  );
  if (detail < 2)
    part.add('gold', new TorusGeometry(radius * 0.83, thick * 0.22, 5, pick(detail, 36, 20, 10)), {
      at: [0, 0, thick / 2],
      colour: BRASS,
    });
}

/** A clock face with twelve marks, which faces +Z. */
function clockFace(
  part: Part,
  radius: number,
  detail: Detail,
  face = CREAM,
  material: 'gloss' | 'glow' | 'bulb' = 'gloss',
): void {
  const sides = pick(detail, 44, 24, 12);
  part.add(material, new CylinderGeometry(radius, radius, radius * 0.08, sides), {
    turn: [Math.PI / 2, 0, 0],
    colour: face,
  });
  part.add('gold', new TorusGeometry(radius * 1.02, radius * 0.075, pick(detail, 8, 5, 4), sides), {
    colour: BRASS,
  });
  for (let mark = 0; mark < pick(detail, 12, 12, 4); mark++) {
    const angle = (mark / pick(detail, 12, 12, 4)) * TURN;
    const long = mark % 3 ? 0.13 : 0.24;
    part.box('gloss', [radius * (mark % 3 ? 0.05 : 0.08), radius * long, radius * 0.03], {
      at: [
        Math.sin(angle) * radius * (0.88 - long / 2),
        Math.cos(angle) * radius * (0.88 - long / 2),
        radius * 0.045,
      ],
      turn: [0, 0, -angle],
      colour: DARK,
    });
  }
}

function hand(part: Part, long: number, wide: number, detail: Detail, colour = DARK): void {
  part.add(
    'gloss',
    cutout(
      polygon([
        [-wide * 0.5, -long * 0.2],
        [wide * 0.5, -long * 0.2],
        [wide * 0.35, long * 0.6],
        [wide, long * 0.66],
        [0, long],
        [-wide, long * 0.66],
        [-wide * 0.35, long * 0.6],
      ]),
      wide * 0.35,
      detail,
      1,
    ),
    { colour },
  );
  part.add(
    'gold',
    new CylinderGeometry(wide * 0.9, wide * 0.9, wide * 0.7, pick(detail, 16, 10, 6)),
    { at: [0, 0, wide * 0.2], turn: [Math.PI / 2, 0, 0], colour: BRASS },
  );
}

// The turning floor ---------------------------------------------------------------------------

/** The part of the round floor that lies behind a line, as a flat shape. */
function behind(line: number, radius: number, detail: Detail): Flat[] {
  const start = Math.asin(line / radius);
  const steps = pick(detail, 40, 22, 10);
  return Array.from({ length: steps + 1 }, (_, step): Flat => {
    const angle = start + (step / steps) * (Math.PI - 2 * start);
    return [Math.cos(angle) * radius, -Math.sin(angle) * radius];
  }).reverse();
}

function platform(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 72, 36, 16);
  part.add('gloss', new CylinderGeometry(FLOOR, FLOOR, 0.12, sides), {
    at: [0, -0.06, 0],
    colour: OAK,
  });
  for (const [high, line] of [
    [0.25, -0.87],
    [0.5, 0.43],
  ] as const) {
    // Drawn from above, so that forward is up the page.
    part.add('cloth', cutout(polygon(behind(line, FLOOR - 0.02, detail)), high, detail, 1), {
      turn: [-Math.PI / 2, 0, 0],
      colour: (_x, y) => (y > high - 0.02 ? TEAL : OAK),
    });
    const half = Math.sqrt(FLOOR ** 2 - line ** 2) - 0.04;
    part.box('gold', [half * 2, 0.035, 0.05], { at: [0, high - 0.005, line], colour: BRASS });
    if (detail < 2)
      lights(
        part,
        [-half, high - 0.1, line - 0.015],
        [half, high - 0.1, line - 0.015],
        16,
        0.028,
        2,
      );
  }
  part.add('gold', new TorusGeometry(FLOOR - 0.03, 0.045, 6, sides), {
    turn: [Math.PI / 2, 0, 0],
    colour: BRASS,
  });
  bucketSeats(
    part,
    motion,
    0,
    { shell: '#8a4a2c', pad: '#c23f34', trim: BRASS, bar: 'none', high: 0.78 },
    detail,
    [0, 0.1, C],
  );
  // A rail round the back, with a gap at each side where people come and go.
  const rail = (from: number, to: number) =>
    handrail(
      part,
      Array.from({ length: 7 }, (_, step): Point => {
        const angle = from + ((to - from) * step) / 6;
        return [Math.sin(angle) * (FLOOR - 0.12), 0.5, Math.cos(angle) * (FLOOR - 0.12)];
      }),
      BRASS,
      detail,
      0.72,
    );
  rail(-0.42, 0.42);
  return lit(part, [0, 0.1, C]);
}

// The room ------------------------------------------------------------------------------------

const arcSheet = (
  from: number,
  to: number,
  radius: number,
  low: number,
  high: number,
  detail: Detail,
  up = 6,
) =>
  sheet(
    Math.max(2, Math.round((to - from) / pick(detail, 4, 8, 16))),
    pick(detail, up, Math.ceil(up / 2), 1),
    (u, v) => place(from + (to - from) * u, radius, high - (high - low) * v),
  );
const floorSheet = (from: number, to: number, detail: Detail) =>
  sheet(
    Math.max(2, Math.round((to - from) / pick(detail, 3, 7, 15))),
    pick(detail, 8, 4, 1),
    (u, v) => place(from + (to - from) * u, FLOOR + 0.06 + (ROOM - FLOOR - 0.06) * v, 0.1),
    true,
  );

function inside(detail: Detail): Part {
  const part = new Part();
  // Overhead: a dark blue ceiling with rings of gold, like the works of a great clock.
  part.add(
    'matte',
    new RingGeometry(0.01, ROOM + 0.05, pick(detail, 48, 24, 12), pick(detail, 8, 4, 1)),
    { at: [0, CEILING, C], turn: [Math.PI / 2, 0, 0], colour: '#1c2440' },
  );
  for (const radius of [1.6, 3.6, 5.6])
    part.add('gold', new TorusGeometry(radius, 0.05, 5, pick(detail, 56, 28, 12)), {
      at: [0, CEILING - 0.03, C],
      turn: [Math.PI / 2, 0, 0],
      colour: BRASS,
    });
  for (let mark = 0; mark < pick(detail, 12, 12, 0); mark++) {
    const angle = (mark / 12) * 360;
    part.box('gold', [0.12, 0.05, mark % 3 ? 0.6 : 1.3], {
      at: place(angle, 4.6, CEILING - 0.03),
      turn: [0, (angle * Math.PI) / 180, 0],
      colour: BRASS,
    });
    part.add('bulb', new SphereGeometry(0.09, 10, 7), {
      at: place(angle + 15, 5.6, CEILING - 0.08),
      colour: '#ffe0a0',
    });
  }
  if (detail < 2)
    for (const [angle, radius, size, teeth] of [
      [20, 2.6, 0.9, 16],
      [75, 2.5, 0.6, 11],
      [200, 2.6, 0.9, 16],
      [255, 2.5, 0.6, 11],
      [320, 2.6, 0.75, 13],
    ] as const) {
      const own = new Part();
      gear(own, size, teeth, 0.08, COPPER, small(detail));
      part.join(own, { at: place(angle, radius, CEILING - 0.08), turn: [Math.PI / 2, 0, angle] });
    }
  dividers(part, detail);
  study(part, detail);
  past(part, detail);
  future(part, detail);
  tunnel(part, detail);
  foyer(part, detail);
  return lit(part);
}

/** Walls that run out from the turning floor, each with a tall brass clock pillar on its end. */
function dividers(part: Part, detail: Detail): void {
  for (const angle of [45, 112, 248, 315]) {
    const own = new Part();
    // Built along +Z, and then turned.
    const [near, far] = [3.95, ROOM + 0.05];
    own.box(
      'matte',
      [0.16, CEILING - 0.1, far - near],
      { at: [0, CEILING / 2 + 0.05, (near + far) / 2], colour: '#3a2a26' },
      pick(detail, 1.2, 2.4, 6),
    );
    own.add(
      'gold',
      lathe(
        [
          [0.26, 0],
          [0.26, 0.25],
          [0.17, 0.35],
          [0.15, 1.6],
          [0.2, 1.7],
          [0.15, 1.8],
          [0.14, 5.2],
          [0.24, 5.4],
          [0.24, 5.9],
        ],
        pick(detail, 18, 10, 6),
      ),
      { at: [0, 0.1, near], colour: BRASS },
    );
    if (detail < 2) {
      for (const y of [2.6, 3.6])
        own.add('gloss', new TorusGeometry(0.155, 0.045, 6, 16), {
          at: [0, y, near],
          turn: [Math.PI / 2, 0, 0],
          colour: COPPER,
        });
      own.add('bulb', new SphereGeometry(0.13, 14, 10), {
        at: [0, 4.6, near - 0.2],
        colour: '#ffdf9e',
      });
    }
    part.join(own, { at: [0, 0, C], turn: [0, ((angle + 180) * Math.PI) / 180, 0] });
  }
}

/** The inventor's room, with oak panels, books, a desk, and clocks of every size. */
function study(part: Part, detail: Detail): void {
  const [from, to] = EDGES.study;
  part.add('wood', floorSheet(from, to, detail), { colour: '#8a5a34' });
  part.add('matte', arcSheet(from, to, ROOM, 1.4, CEILING, detail), { colour: '#3f6a5c' });
  part.add('wood', arcSheet(from, to, ROOM - 0.04, 0.1, 1.4, detail, 2), { colour: OAK });
  part.add('gold', arcSheet(from, to, ROOM - 0.08, 1.36, 1.46, detail, 1), { colour: BRASS });
  // A rug.
  const rug = new Part();
  rug.add('cloth', new CylinderGeometry(1.1, 1.1, 0.02, pick(detail, 34, 18, 10)), {
    colour: (x, _y, z) => (Math.hypot(x, z) > 0.9 ? BRASS : '#9a2f34'),
    size: [1.5, 1, 0.8],
  });
  stands(part, rug, -14, 5.2, 0.115);
  // Bookcases at both sides.
  for (const angle of [-26, 27]) {
    const shelf = new Part();
    shelf.box('wood', [1.9, 3.3, 0.1], { at: [0, 1.65, -0.2], colour: '#4a2c18' }, 1);
    for (const x of [-0.95, 0.95])
      shelf.add('wood', soft([0.1, 3.4, 0.46], 0.02, detail), { at: [x, 1.7, 0], colour: OAK });
    shelf.add('wood', soft([2.15, 0.14, 0.54], 0.04, detail), { at: [0, 3.42, 0], colour: OAK });
    for (let row = 0; row < 5; row++) {
      shelf.box('wood', [1.86, 0.06, 0.42], { at: [0, 0.12 + row * 0.64, 0], colour: OAK });
      if (detail === 2) {
        shelf.box('cloth', [1.7, 0.4, 0.26], {
          at: [0, 0.36 + row * 0.64, 0],
          colour: ['#8a3230', '#2f5f7a', '#a8803a'][row % 3] as string,
        });
        continue;
      }
      let x = -0.86;
      for (let book = 0; x < 0.76; book++) {
        const share = scattered(row * 31 + book + angle);
        const wide = 0.07 + 0.06 * share;
        const high = 0.34 + 0.18 * scattered(book + row * 7, 0.37);
        if (scattered(book * 3 + row, 0.29) > 0.12)
          shelf.box('cloth', [wide * 0.94, high, 0.28], {
            at: [x + wide / 2, 0.15 + row * 0.64 + high / 2, 0.02],
            colour: ['#8a3230', '#2f5f7a', '#a8803a', '#3f6f4a', '#6a3f7a', '#c9b48a'][
              Math.floor(share * 6)
            ] as string,
          });
        x += wide;
      }
    }
    stands(part, shelf, angle, 7.75);
  }
  // The desk, covered in plans, with the great lever beside it.
  const desk = new Part();
  desk.add('wood', soft([1.7, 0.1, 0.8], 0.03, detail), { at: [0, 0.8, 0], colour: OAK });
  for (const x of [-0.6, 0.6])
    desk.add('wood', soft([0.42, 0.74, 0.66], 0.03, detail), {
      at: [x, 0.38, 0],
      colour: '#5a361c',
    });
  if (detail < 2) {
    desk.box('matte', [0.7, 0.012, 0.5], {
      at: [-0.2, 0.86, 0.05],
      turn: [0, 0.2, 0],
      colour: '#cfe0ee',
    });
    desk.add('gloss', new TorusGeometry(0.14, 0.012, 4, 20), {
      at: [-0.2, 0.872, 0.05],
      turn: [Math.PI / 2, 0, 0],
      colour: '#2f5f9a',
    });
    for (const x of [-0.6, 0.6])
      for (const y of [0.25, 0.5])
        desk.add('gold', new SphereGeometry(0.03, 8, 6), { at: [x, y, 0.34], colour: BRASS });
    desk.add(
      'gold',
      lathe(
        [
          [0.1, 0],
          [0.03, 0.05],
          [0.025, 0.36],
        ],
        12,
      ),
      { at: [0.6, 0.85, 0], colour: BRASS },
    );
    desk.add(
      'glow',
      lathe(
        [
          [0.2, 0],
          [0.1, 0.16],
          [0, 0.17],
        ],
        16,
      ),
      { at: [0.6, 1.16, 0], colour: '#8fe0a8' },
    );
    for (let book = 0; book < 3; book++)
      desk.box('cloth', [0.34, 0.06, 0.24], {
        at: [-0.62, 0.88 + book * 0.06, -0.14],
        turn: [0, book * 0.3, 0],
        colour: ['#8a3230', '#2f5f7a', '#a8803a'][book] as string,
      });
  }
  stands(part, desk, -27, 6.6);
  const stand = new Part();
  stand.add(
    'gold',
    lathe(
      [
        [0.26, 0],
        [0.24, 0.1],
        [0.12, 0.18],
        [0.1, 0.78],
        [0.2, 0.86],
        [0.2, 0.94],
      ],
      pick(detail, 20, 12, 7),
    ),
    { colour: BRASS },
  );
  stands(part, stand, -3.5, 5.5);
  // A tall clock, whose pendulum is a part of its own, and more clocks on the wall.
  const tall = new Part();
  tall.add('wood', soft([0.8, 0.5, 0.5], 0.03, detail), { at: [0, 0.25, 0], colour: OAK });
  tall.box('wood', [0.6, 1.7, 0.1], { at: [0, 1.35, -0.16], colour: '#2c1a10' });
  for (const x of [-0.31, 0.31])
    tall.add('wood', soft([0.1, 1.75, 0.42], 0.02, detail), { at: [x, 1.35, 0], colour: OAK });
  tall.add('wood', soft([0.86, 0.9, 0.52], 0.04, detail), { at: [0, 2.66, 0], colour: OAK });
  tall.add(
    'wood',
    cutout(
      smooth([
        [-0.45, 0],
        [0.45, 0],
        [0.4, 0.16],
        [0.12, 0.2],
        [0, 0.42],
        [-0.12, 0.2],
        [-0.4, 0.16],
      ]),
      0.4,
      detail,
    ),
    { at: [0, 3.1, -0.2], colour: OAK },
  );
  const dialAt = new Part();
  clockFace(dialAt, 0.32, small(detail));
  if (detail < 2) {
    hand(dialAt, 0.24, 0.035, 2);
  }
  tall.join(dialAt, { at: [0, 2.68, 0.27] });
  stands(part, tall, -37, 7.0);
  for (const [angle, y, radius, turn] of [
    [-10, 4.4, 0.52, 0.7],
    [3, 4.9, 0.36, 2.1],
    [14, 4.3, 0.44, -0.9],
    [-16, 3.2, 0.3, 1.5],
    [15, 3.1, 0.3, 2.8],
    [-1, 3.75, 0.34, -2.2],
  ] as const) {
    const own = new Part();
    clockFace(own, radius, small(detail), scattered(radius * 100) > 0.5 ? CREAM : '#dfeee8');
    if (detail < 2) {
      for (const [long, spin] of [
        [0.62, turn],
        [0.42, turn * 2.3],
      ] as const) {
        const pointer = new Part();
        hand(pointer, radius * long * 1.2, radius * 0.09, 2);
        own.join(pointer, { at: [0, 0, radius * 0.06], turn: [0, 0, spin] });
      }
    }
    stands(part, own, angle, ROOM - 0.14, y);
  }
  // The stand of the time machine.
  const base = new Part();
  base.add(
    'gold',
    lathe(
      [
        [1.25, 0],
        [1.25, 0.14],
        [1.0, 0.24],
        [0.6, 0.3],
        [0.42, 0.42],
        [0, 0.44],
      ],
      pick(detail, 40, 20, 10),
    ),
    { colour: COPPER },
  );
  for (let foot = 0; foot < 8; foot++)
    base.add('bulb', new SphereGeometry(0.06, 9, 6), {
      at: [Math.sin((foot / 8) * TURN) * 1.13, 0.2, Math.cos((foot / 8) * TURN) * 1.13],
      colour: '#9affea',
    });
  for (const x of [-1, 1]) {
    base.add(
      'gold',
      tube(
        [
          [x * 0.95, 0.15, 0],
          [x * 1.42, 0.8, 0],
          [x * 1.42, 1.65, 0],
        ],
        0.06,
        detail,
      ),
      { colour: BRASS },
    );
    base.add('gold', new SphereGeometry(0.13, pick(detail, 14, 9, 5), pick(detail, 10, 7, 4)), {
      at: [x * 1.42, 1.65, 0],
      colour: COPPER,
    });
    base.add(
      'gold',
      tube(
        [
          [x * 1.42, 1.65, 0],
          [x * 1.42, 2.8, 0],
          [x * 0.7, 3.2, 0],
          [0, 3.25, 0],
        ],
        0.05,
        detail,
      ),
      { colour: BRASS },
    );
  }
  base.add(
    'gold',
    lathe(
      [
        [0, 0],
        [0.24, 0.05],
        [0.2, 0.2],
        [0.07, 0.3],
        [0.05, 0.6],
        [0, 0.62],
      ],
      pick(detail, 18, 10, 6),
    ),
    { at: [0, 3.2, 0], colour: COPPER },
  );
  stands(part, base, 8, 6.1);
}

/** A fern, or a palm if it is given a trunk. */
function fronds(
  part: Part,
  at: Point,
  size: number,
  count: number,
  trunk: number,
  colour: string,
  detail: Detail,
): void {
  if (trunk)
    part.add(
      'wood',
      tube(
        [
          [at[0], at[1], at[2]],
          [at[0] + 0.12 * trunk, at[1] + trunk * 0.5, at[2]],
          [at[0] + 0.05 * trunk, at[1] + trunk, at[2]],
        ],
        0.1 + trunk * 0.018,
        detail === 0 ? 1 : 2,
      ),
      { colour: '#7a5634' },
    );
  const top: Point = [at[0] + 0.05 * trunk, at[1] + trunk, at[2]];
  const total = pick(detail, count, Math.ceil(count * 0.7), 5);
  for (let leaf = 0; leaf < total; leaf++) {
    const angle = leaf * GOLDEN;
    const long = size * (0.8 + 0.4 * scattered(leaf + count));
    const lift = trunk ? 0.35 : 0.75;
    part.add(
      'leaf',
      sheet(pick(detail, 6, 4, 2), 1, (u, v): Point => {
        const wide = Math.sin(Math.min(1, u * 1.05) * Math.PI) * size * 0.17 * (v - 0.5) * 2;
        const out = u * long;
        const up = lift * size * u * 1.5 - size * 1.25 * u * u;
        return [
          top[0] + Math.sin(angle) * out + Math.cos(angle) * wide,
          top[1] + up - Math.abs(wide) * 0.4,
          top[2] + Math.cos(angle) * out - Math.sin(angle) * wide,
        ];
      }),
      { colour, vary: 0.2 },
    );
  }
}

/** Long ago: a volcano over a jungle, a nest, and three sorts of dinosaur. */
function past(part: Part, detail: Detail): void {
  const [from, to] = EDGES.past;
  part.add('matte', floorSheet(from, to, detail), {
    colour: (x, _y, z) => (Math.sin(x * 2.3) * Math.sin(z * 2.1) > 0.1 ? '#5f8a3c' : '#7a9a48'),
  });
  const [top, middle, low] = [new Color('#3a4a94'), new Color('#ff9a5a'), new Color('#ffd98a')];
  part.add('glow', arcSheet(from, to, ROOM, 0.1, CEILING, detail, 12), {
    colour: (_x, y) =>
      (y < 2.6
        ? low.clone().lerp(middle, Math.max(0, y - 1) / 1.6)
        : middle.clone().lerp(top, Math.min(1, (y - 2.6) / 3))
      ).multiplyScalar(0.86),
  });
  // Hills, and the volcano with lava that runs down it.
  const ridge = (radius: number, high: number, colour: string, start: number) => {
    const steps = pick(detail, 34, 18, 9);
    part.add(
      'matte',
      sheet(steps, 2, (u, v) => {
        const angle = from + (to - from) * u;
        const y =
          high + 0.32 * Math.sin(angle * 0.13 + start) + 0.12 * Math.sin(angle * 0.41 + start);
        return place(angle, radius - v * 0.25, 0.1 + (y - 0.1) * (1 - v));
      }),
      { colour },
    );
  };
  ridge(7.95, 1.75, '#7a6a86', 0);
  const volcano = new Part();
  const sides = pick(detail, 22, 13, 8);
  volcano.add(
    'matte',
    lathe(
      [
        [1.9, 0],
        [1.35, 0.8],
        [0.85, 1.75],
        [0.5, 2.75],
        [0.36, 2.8],
        [0.3, 2.6],
      ],
      sides,
    ),
    {
      size: [1, 1, 0.4],
      colour: (x, y) => (Math.sin(Math.atan2(x, 1) * 9 + y * 3) > 0.4 ? '#6a4a4c' : '#5a3e44'),
    },
  );
  volcano.add('glow', new CylinderGeometry(0.33, 0.33, 0.04, sides), {
    at: [0, 2.7, 0],
    size: [1, 1, 0.4],
    colour: '#ffb03a',
  });
  for (const [x, y, long, lean] of [
    [0.08, 1.95, 1.6, 0.2],
    [-0.42, 1.75, 1.3, -0.32],
    [0.5, 1.7, 1.0, 0.36],
  ] as const)
    volcano.add('glow', soft([0.13, long, 0.1], 0.05, small(detail)), {
      at: [x, y, 0.29 + (2.2 - y) * 0.16],
      turn: [-0.17, 0, lean],
      colour: '#ff6a2a',
    });
  for (let puff = 0; puff < pick(detail, 6, 5, 3); puff++)
    volcano.add(
      'cloth',
      new SphereGeometry(0.3 + puff * 0.07, pick(detail, 12, 8, 5), pick(detail, 9, 6, 4)),
      {
        at: [0.12 * puff * (puff % 2 ? 1 : -0.5), 3.0 + puff * 0.32, 0],
        size: [1.2, 0.85, 0.4],
        colour: '#d8a8a0',
      },
    );
  stands(part, volcano, 77, 7.6);
  ridge(7.0, 0.95, '#4f7a44', 2);
  // The body of the long-necked dinosaur, whose neck is a part of its own.
  const body = new Part();
  const form = blend(
    0.25,
    egg([0.75, 1.15, -0.1], [1.05, 0.72, 0.6]),
    limb([-0.1, 1.25, 0], [0.15, 1.35, 0], 0.4, 0.5),
    limb([1.5, 1.1, -0.2], [2.7, 0.55, -0.5], 0.42, 0.1),
    limb([0.2, 0.9, 0.3], [0.15, 0.1, 0.34], 0.26, 0.2),
    limb([1.25, 0.9, 0.3], [1.3, 0.1, 0.32], 0.28, 0.21),
  );
  body.add(
    'matte',
    sculpt(form, [-0.7, 0, -0.9], [2.9, 2.0, 0.8], pick(detail, 0.1, 0.16, 0.3), (x, y) =>
      Math.sin(x * 7) * Math.sin(y * 8 + x) > 0.55 ? '#3f7f8a' : y < 0.75 ? '#8fc4b0' : '#5fa3a0',
    ),
  );
  stands(part, body, 64, 6.4, 0.1, 8);
  // Plants, rocks and a nest.
  for (const [angle, radius, size, trunk] of [
    [50, 6.6, 1.0, 2.7],
    [55, 7.2, 1.1, 3.4],
    [88, 7.0, 1.0, 2.5],
    [107, 5.8, 1.0, 2.9],
  ] as const)
    fronds(part, place(angle, radius, 0.1), size, 12, trunk, '#3f8f44', detail);
  for (const [angle, radius, size] of [
    [52, 5.0, 0.7],
    [70, 5.3, 0.55],
    [90, 4.9, 0.6],
    [103, 5.0, 0.7],
    [84, 6.3, 0.8],
    [60, 5.2, 0.5],
    [108, 4.6, 0.55],
  ] as const)
    fronds(part, place(angle, radius, 0.1), size, 11, 0, angle % 3 ? '#4fa04a' : '#6fb04a', detail);
  for (const [angle, radius, size] of [
    [74, 6.2, 0.4],
    [94, 5.4, 0.3],
    [57, 4.6, 0.26],
    [100, 4.5, 0.22],
  ] as const)
    part.add('matte', new SphereGeometry(size, pick(detail, 9, 7, 5), pick(detail, 6, 5, 3)), {
      at: place(angle, radius, 0.16),
      size: [1.3, 0.8, 1],
      colour: '#8a8078',
      vary: 0.2,
    });
  const nest = new Part();
  for (let twig = 0; twig < pick(detail, 26, 14, 6); twig++) {
    const angle = twig * GOLDEN;
    nest.add('wood', new CylinderGeometry(0.022, 0.03, 0.55, 5), {
      at: [Math.sin(angle) * 0.46, 0.05 + (twig % 4) * 0.045, Math.cos(angle) * 0.46],
      turn: [Math.PI / 2, 0, -angle + 1.2 + 0.4 * (twig % 3)],
      colour: twig % 2 ? '#a87c48' : '#8a6236',
    });
  }
  for (const [x, z] of [
    [-0.26, 0.1],
    [0.27, 0.14],
    [0.05, -0.28],
  ] as const)
    nest.add('gloss', new SphereGeometry(0.14, pick(detail, 14, 9, 6), pick(detail, 11, 7, 4)), {
      at: [x, 0.17, z],
      size: [1, 1.3, 1],
      colour: (px, py) => (Math.sin(px * 40) * Math.sin(py * 44) > 0.45 ? '#c8a878' : '#f2e6cc'),
    });
  // The egg that hatches: only its lower half is left.
  nest.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [0.13, 0.05],
        [0.17, 0.16],
        [0.16, 0.24],
      ],
      pick(detail, 16, 10, 6),
    ),
    { at: [0, 0.03, 0], colour: '#f2e6cc' },
  );
  stands(part, nest, 79, 4.85);
}

/** The far future: bright towers by night, with a road in the air. */
function future(part: Part, detail: Detail): void {
  const [from, to] = EDGES.future;
  part.add('gloss', floorSheet(from, to, detail), { colour: '#222a52' });
  const [top, low] = [new Color('#1a1450'), new Color('#e05aa8')];
  part.add('glow', arcSheet(from, to, ROOM, 0.1, CEILING, detail, 10), {
    colour: (_x, y) =>
      low
        .clone()
        .lerp(top, Math.min(1, Math.max(0, y / 3.6)) ** 0.7)
        .multiplyScalar(0.8),
  });
  for (let each = 0; each < pick(detail, 40, 20, 0); each++)
    spark(
      part,
      place(
        from + 2 + scattered(each, 0.618) * (to - from - 4),
        ROOM - 0.06,
        3.4 + scattered(each) * 2.4,
      ),
      0.03,
      '#ffffff',
    );
  // Lines of light in the floor.
  for (const radius of [4.0, 5.0, 6.0])
    part.add(
      'glow',
      sheet(
        pick(detail, 26, 14, 6),
        1,
        (u, v) => place(from + (to - from) * u, radius + v * 0.05, 0.112),
        true,
      ),
      { colour: '#4fe0f0' },
    );
  for (let line = 0; line < 9; line++)
    part.add(
      'glow',
      sheet(
        1,
        1,
        (u, v) =>
          place(from + 3 + line * 7.6 + (u * 0.9) / (0.4 + v), FLOOR + 0.2 + v * 4.2, 0.111),
        true,
      ),
      { colour: '#4fe0f0' },
    );
  // Towers: round ones, tall ones and one like a leaf.
  const tower = (
    angle: number,
    radius: number,
    high: number,
    wide: number,
    colour: string,
    kind: number,
  ) => {
    const own = new Part();
    const sides = pick(detail, 20, 12, 7);
    if (kind === 0) {
      own.add(
        'gloss',
        lathe(
          [
            [wide * 0.5, 0],
            [wide * 0.36, high * 0.5],
            [wide * 0.5, high * 0.78],
            [wide * 0.62, high * 0.84],
            [wide * 0.4, high * 0.92],
            [0.03, high * 0.96],
            [0.02, high * 1.16],
          ],
          sides,
        ),
        { colour },
      );
      own.add('glow', new CylinderGeometry(wide * 0.63, wide * 0.6, high * 0.04, sides), {
        at: [0, high * 0.82, 0],
        colour: '#ffe07a',
      });
    } else if (kind === 1) {
      own.add(
        'gloss',
        cutout(
          smooth([
            [-wide / 2, 0],
            [wide / 2, 0],
            [wide * 0.55, high * 0.5],
            [wide * 0.12, high],
            [-wide * 0.4, high * 0.6],
          ]),
          wide * 0.5,
          detail,
        ),
        { at: [0, 0, -wide / 4], colour },
      );
    } else {
      own.add('gloss', soft([wide, high, wide * 0.7], 0.12, small(detail)), {
        at: [0, high / 2, 0],
        colour,
      });
      own.add('glow', new TorusGeometry(wide * 0.75, 0.05, 6, sides), {
        at: [0, high * 0.86, 0],
        turn: [Math.PI / 2 - 0.2, 0, 0],
        colour: '#7af0ff',
      });
    }
    if (detail < 2)
      for (let row = 0; row < Math.floor(high / 0.22) - 2; row++)
        for (const x of [-0.18, 0, 0.18]) {
          if (scattered(row * 7 + x * 50 + angle, 0.317) < 0.3) continue;
          const reach =
            kind === 0
              ? wide * (0.5 - 0.2 * Math.min(1, (row * 0.22) / (high * 0.5))) * 0.96
              : kind === 1
                ? wide * 0.25
                : wide * 0.35;
          if (kind === 0 && row * 0.22 > high * 0.62) continue;
          own.box('glow', [wide * 0.13, 0.09, 0.04], {
            at: [x * wide * (kind === 1 ? 0.8 : 1.4), 0.3 + row * 0.22, reach],
            colour: ['#ffe9a0', '#8ff0ff', '#ffb8e8'][((row + angle) % 3) | 0] as string,
          });
        }
    stands(part, own, angle, radius);
  };
  tower(252, 7.3, 3.4, 0.95, '#5a4ab0', 2);
  tower(262, 7.55, 4.6, 0.95, '#3f6fc8', 0);
  tower(272, 7.3, 3.0, 1.1, '#7a4ac0', 1);
  tower(282, 7.6, 5.0, 1.0, '#4a4aa8', 2);
  tower(292, 7.35, 3.7, 1.0, '#2f8fb8', 0);
  tower(301, 7.55, 4.5, 1.2, '#6a3fa8', 1);
  tower(309, 7.2, 3.1, 0.95, '#3f5fc0', 2);
  // A road in the air, on slim legs.
  part.add(
    'gloss',
    sheet(
      pick(detail, 30, 16, 7),
      1,
      (u, v) => place(from + (to - from) * u, 6.15 + v * 0.5, 1.9 + 0.25 * Math.sin(u * 5)),
      true,
    ),
    { colour: '#c8d4f0' },
  );
  part.add(
    'gloss',
    sheet(pick(detail, 30, 16, 7), 1, (u, v) =>
      place(from + (to - from) * u, 6.14, 1.9 + 0.25 * Math.sin(u * 5) - v * 0.14),
    ),
    { colour: '#8fa0d8' },
  );
  part.add(
    'glow',
    sheet(pick(detail, 30, 16, 7), 1, (u, v) =>
      place(from + (to - from) * u, 6.12, 1.86 + 0.25 * Math.sin(u * 5) - v * 0.05),
    ),
    { colour: '#ff7ad0' },
  );
  for (const angle of [256, 270, 284, 298, 311])
    bar(part, 'metal', place(angle, 6.4, 0.1), place(angle, 6.4, 1.9), 0.05, '#aab4d8', detail);
  // Domes with gardens in them, and the table that the hologram floats over.
  for (const angle of [257, 306]) {
    const own = new Part();
    own.add('gloss', new CylinderGeometry(0.62, 0.7, 0.18, pick(detail, 26, 14, 8)), {
      at: [0, 0.09, 0],
      colour: '#e8ecf8',
    });
    own.add('glow', new TorusGeometry(0.63, 0.03, 5, pick(detail, 26, 14, 8)), {
      at: [0, 0.18, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: '#7affc8',
    });
    fronds(own, [0, 0.16, 0], 0.42, 9, 0.2, '#5fd08a', detail);
    own.add(
      'glass',
      new SphereGeometry(
        0.58,
        pick(detail, 24, 14, 8),
        pick(detail, 10, 6, 4),
        0,
        TURN,
        0,
        Math.PI / 2,
      ),
      { at: [0, 0.18, 0], colour: '#d8f4ff' },
    );
    stands(part, own, angle, 5.35);
  }
  const table = new Part();
  table.add(
    'gloss',
    lathe(
      [
        [0.42, 0],
        [0.4, 0.08],
        [0.14, 0.18],
        [0.12, 0.6],
        [0.36, 0.78],
        [0.38, 0.86],
        [0, 0.86],
      ],
      pick(detail, 24, 14, 8),
    ),
    { colour: '#e8ecf8' },
  );
  table.add('glow', new CylinderGeometry(0.3, 0.3, 0.02, pick(detail, 24, 14, 8)), {
    at: [0, 0.87, 0],
    colour: '#7af0ff',
  });
  stands(part, table, 266, 4.7);
}

/** The wall with the way through time in it, and the doors on both sides. */
function tunnel(part: Part, detail: Detail): void {
  const half = 6.45;
  part.add(
    'cloth',
    pierced(
      [-half, 0.1],
      [half, CEILING],
      [-1, 1].map((side) => ({
        from: [side * 5.3 - 0.8, 0.1] as Flat,
        to: [side * 5.3 + 0.8, 3.0] as Flat,
      })),
      pick(detail, 0.6, 1.2, 3),
    ),
    { at: [0, 0, WALL], turn: [0, Math.PI, 0], colour: '#2c1f56' },
  );
  // The round walls at both sides of the doors.
  part.add('cloth', arcSheet(112, 128.4, ROOM, 0.1, CEILING, detail, 2), { colour: '#2c1f56' });
  part.add('cloth', arcSheet(231.6, 248, ROOM, 0.1, CEILING, detail, 2), { colour: '#2c1f56' });
  for (let each = 0; each < pick(detail, 60, 30, 0); each++) {
    const [x, y] = [-6 + scattered(each, 0.618) * 12, 0.9 + scattered(each) * 4.8];
    if (Math.hypot(x, y - 3) < 2.7 || (Math.abs(Math.abs(x) - 5.3) < 1.1 && y < 3.3)) continue;
    spark(part, [x, y, WALL - 0.03], 0.035, each % 2 ? '#bfa8ff' : '#8fe0ff');
  }
  // A thick ring round it with the twelve hours.
  for (const [radius, thick, colour] of [
    [2.45, 0.13, BRASS],
    [2.68, 0.06, COPPER],
  ] as const)
    part.add(
      'gold',
      new TorusGeometry(radius, thick, pick(detail, 9, 6, 4), pick(detail, 64, 32, 14)),
      { at: [0, 3, WALL - 0.12], colour },
    );
  for (let hour = 0; hour < 12; hour++) {
    const angle = (hour / 12) * TURN;
    part.add('gold', soft([0.13, hour % 3 ? 0.26 : 0.42, 0.14], 0.03, small(detail)), {
      at: [Math.sin(angle) * 2.57, 3 + Math.cos(angle) * 2.57, WALL - 0.2],
      turn: [0, 0, -angle],
      colour: hour % 3 ? COPPER : GOLD,
    });
  }
  // The floor by the doors is as high as the back of the turning floor.
  const steps = pick(detail, 40, 20, 10);
  const edge: Flat[] = [
    [-6.45, WALL],
    [-7.35, 1.5],
  ];
  for (let step = 0; step <= steps; step++) {
    const angle = 112 + (136 * step) / steps;
    const [x, , z] = place(angle, FLOOR + 0.06, 0);
    edge.push([x, z]);
  }
  edge.push([7.35, 1.5], [6.45, WALL]);
  part.add(
    'cloth',
    cutout(polygon(edge.map(([x, z]): Flat => [x, -z]).reverse()), DECK - 0.1, detail, 1),
    { at: [0, 0.1, 0], turn: [-Math.PI / 2, 0, 0], colour: TEAL },
  );
  for (const side of [-1, 1]) {
    for (const edgeAt of [-0.88, 0.88])
      part.add('gold', soft([0.14, 2.5, 0.14], 0.04, detail), {
        at: [side * 5.3 + edgeAt, 1.85, WALL - 0.05],
        colour: BRASS,
      });
    part.add('gold', soft([2.0, 0.18, 0.2], 0.05, detail), {
      at: [side * 5.3, 3.1, WALL - 0.05],
      colour: BRASS,
    });
    handrail(
      part,
      [
        [side * 1.6, DECK, 2.35],
        [side * 3.0, DECK, 2.75],
        [side * 4.2, DECK, 3.3],
      ],
      BRASS,
      detail,
      0.9,
    );
  }
}

/** Where people wait: warm panels, a ramp on each side, and pictures of other times. */
function foyer(part: Part, detail: Detail): void {
  const [half, high, cell] = [7.9, 4.3, pick(detail, 0.7, 1.4, 4)];
  part.box(
    'cloth',
    [half * 2, 0.02, FRONT - WALL],
    { at: [0, 0.09, (FRONT + WALL) / 2], colour: '#7a2f2c' },
    1.5,
  );
  part.add(
    'matte',
    sheet(6, 3, (u, v): Point => [(u - 0.5) * 2 * half, high, WALL + v * (FRONT - WALL)], false),
    { colour: '#caa878' },
  );
  const paint = (_x: number, y: number) => (y < 1.2 ? OAK : '#a8683c');
  part.add(
    'matte',
    pierced(
      [-half, 0.1],
      [half, high],
      [-1, 1].map((side) => ({
        from: [side * 5.3 - 0.8, 0.1] as Flat,
        to: [side * 5.3 + 0.8, 3.0] as Flat,
      })),
      cell,
    ),
    { at: [0, 0, WALL + 0.1], colour: paint },
  );
  part.add(
    'matte',
    pierced(
      [-half, 0.1],
      [half, high],
      DOORS.map((x) => ({ from: [x - 0.9, 0.1] as Flat, to: [x + 0.9, 2.7] as Flat })),
      cell,
    ),
    { at: [0, 0, FRONT], turn: [0, Math.PI, 0], colour: paint },
  );
  for (const side of [-1, 1]) {
    part.add('matte', pierced([-(FRONT - WALL) / 2, 0.1], [(FRONT - WALL) / 2, high], [], cell), {
      at: [side * half, 0, (FRONT + WALL) / 2],
      turn: [0, (-side * Math.PI) / 2, 0],
      colour: paint,
    });
    // The wall down the middle keeps those who come apart from those who go.
    part.add('matte', pierced([-(FRONT - WALL) / 2, 0.1], [(FRONT - WALL) / 2, high], [], cell), {
      at: [side * 0.1, 0, (FRONT + WALL) / 2],
      turn: [0, (side * Math.PI) / 2, 0],
      colour: paint,
    });
    // Up to the level of the doors.
    const run = Math.hypot(3, DECK - 0.1);
    part.box(
      'cloth',
      [run, 0.1, 1.5],
      {
        at: [side * 3.1, (0.1 + DECK) / 2 - 0.05, 4.95],
        turn: [0, 0, side * Math.atan2(DECK - 0.1, 3)],
        colour: TEAL,
      },
      cell,
    );
    part.box(
      'cloth',
      [3.3, DECK - 0.1, 2.05],
      { at: [side * 6.25, (DECK + 0.1) / 2, 4.68], colour: TEAL },
      cell,
    );
    ropes(
      part,
      [
        [side * 1.6, 0.1, 5.8],
        [side * 3.1, 0.35, 5.78],
        [side * 4.6, DECK, 5.76],
        [side * 6.2, DECK, 5.66],
        [side * 7.7, DECK, 5.66],
      ],
      '#2f7f84',
      detail,
    );
    // Clocks and pictures.
    const own = new Part();
    clockFace(own, 0.62, detail);
    if (detail < 2)
      for (const [long, spin] of [
        [0.5, 0.9],
        [0.34, -1.2],
      ] as const) {
        const pointer = new Part();
        hand(pointer, long, 0.05, detail);
        own.join(pointer, { at: [0, 0, 0.04], turn: [0, 0, spin] });
      }
    part.join(own, { at: [side * 2.7, 2.7, WALL + 0.16] });
    part.add('bulb', new SphereGeometry(0.14, pick(detail, 14, 9, 5), pick(detail, 10, 7, 4)), {
      at: [side * 4.0, 2.9, WALL + 0.3],
      colour: '#ffdf9e',
    });
    part.add('bulb', new SphereGeometry(0.14, pick(detail, 14, 9, 5), pick(detail, 10, 7, 4)), {
      at: [side * 1.2, 2.9, WALL + 0.3],
      colour: '#ffdf9e',
    });
  }
}

// The cast ------------------------------------------------------------------------------------

const PROFESSOR: Costume = {
  skin: '#e8b98f',
  coat: '#f4f0e6',
  trim: '#8a5a2c',
  legs: '#5a4a3c',
  boots: '#3a2a1c',
  hair: '#e8e6e0',
  beard: true,
};

function longneck(detail: Detail): Part {
  // Measured from the shoulders. The head looks along +Z and to the side.
  const part = new Part();
  const form = blend(
    0.14,
    limb([0, 0, 0], [-0.35, 1.0, 0.25], 0.42, 0.25),
    limb([-0.35, 1.0, 0.25], [-0.55, 2.05, 0.4], 0.25, 0.17),
    egg([-0.6, 2.25, 0.62], [0.21, 0.18, 0.33]),
    egg([-0.6, 2.17, 0.85], [0.17, 0.11, 0.16]),
  );
  part.add(
    'matte',
    sculpt(
      form,
      [-1.1, -0.5, -0.5],
      [0.5, 2.6, 1.15],
      pick(detail, 0.075, 0.12, 0.24),
      (x, y, z) =>
        Math.sin(y * 9) * Math.sin(x * 10 + z * 6) > 0.6
          ? '#3f7f8a'
          : z > 0.1 + (2.2 - y) * 0.16 && y < 2.2
            ? '#8fc4b0'
            : '#5fa3a0',
    ),
  );
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.075, 14, 10), {
      at: [-0.6 + side * 0.165, 2.33, 0.68],
      colour: '#fdf6dc',
    });
    part.add('gloss', new SphereGeometry(0.045, 10, 8), {
      at: [-0.6 + side * 0.205, 2.34, 0.72],
      colour: DARK,
    });
    part.add('gloss', new SphereGeometry(0.02, 6, 5), {
      at: [-0.6 + side * 0.07, 2.25, 0.985],
      colour: '#2c4a50',
    });
  }
  part.add(
    'gloss',
    tube(
      [
        [-0.75, 2.13, 0.92],
        [-0.6, 2.09, 1.0],
        [-0.45, 2.13, 0.92],
      ],
      0.012,
      detail,
    ),
    { colour: '#2c4a50' },
  );
  // A mouthful of leaves.
  for (let leaf = 0; leaf < 5; leaf++)
    part.add('leaf', new SphereGeometry(0.09, 7, 5), {
      at: [-0.78 + leaf * 0.09, 2.06, 0.98],
      size: [0.5, 1.2, 0.3],
      turn: [0, 0, leaf * 0.5 - 1],
      colour: '#5fae4a',
    });
  return part;
}

function rex(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.065, 0.11, 0.2);
  const form = blend(
    0.14,
    egg([0, 0.95, -0.15], [0.36, 0.44, 0.52]),
    limb([0, 1.2, 0.1], [0, 1.6, 0.2], 0.27, 0.22),
    slab([0, 1.8, 0.52], [0.25, 0.17, 0.42], 0.15),
    limb([0, 0.85, -0.5], [0.15, 0.55, -1.5], 0.28, 0.06),
    mirrored(limb([0.26, 0.8, -0.1], [0.32, 0.42, 0.08], 0.2, 0.12)),
    mirrored(limb([0.32, 0.42, 0.08], [0.32, 0.1, -0.05], 0.11, 0.09)),
    mirrored(limb([0.32, 0.07, -0.05], [0.33, 0.05, 0.25], 0.09, 0.07)),
    mirrored(limb([0.24, 1.12, 0.25], [0.24, 0.98, 0.46], 0.07, 0.045)),
  );
  part.add(
    'matte',
    sculpt(form, [-0.65, -0.05, -1.7], [0.65, 2.1, 1.1], cell, (x, y, z) =>
      z > 0.12 && y < 1.4 && y > 0.6 && Math.abs(x) < 0.2
        ? '#f0d08a'
        : Math.sin(z * 9 + y * 3) > 0.62 && y > 0.7
          ? '#b8482c'
          : '#e07a3c',
    ),
  );
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.085, 14, 10), {
      at: [side * 0.19, 1.96, 0.42],
      colour: '#fff6d8',
    });
    part.add('gloss', new SphereGeometry(0.05, 10, 8), {
      at: [side * 0.225, 1.97, 0.48],
      colour: DARK,
    });
    for (let tooth = 0; tooth < 5; tooth++)
      part.add('gloss', new ConeGeometry(0.03, 0.09, 5), {
        at: [side * 0.19, 1.62, 0.5 + tooth * 0.09],
        turn: [Math.PI, 0, 0],
        colour: '#fffaf0',
      });
    for (const x of [-0.05, 0.05])
      part.add('gloss', new ConeGeometry(0.022, 0.07, 5), {
        at: [side * 0.33 + x, 0.03, 0.33],
        turn: [Math.PI / 2, 0, 0],
        colour: '#fffaf0',
      });
    part.add('gloss', new SphereGeometry(0.02, 6, 5), {
      at: [side * 0.09, 1.9, 0.93],
      colour: '#6a2a1c',
    });
  }
  for (let spine = 0; spine < 7; spine++)
    part.add('matte', new ConeGeometry(0.07, 0.17, 5), {
      at: [0, 1.62 - spine * 0.12, -0.03 - spine * 0.13],
      turn: [-0.8, 0, 0],
      colour: '#8a2f24',
    });
  return part;
}

function flyer(colour: string, detail: Detail): Part {
  // A car without wheels. It faces +Z.
  const part = new Part();
  const sides = pick(detail, 22, 12, 7);
  part.add('gloss', new SphereGeometry(1, sides, pick(detail, 14, 8, 5)), {
    size: [0.3, 0.13, 0.56],
    colour,
  });
  part.add('glass', new SphereGeometry(1, sides, pick(detail, 10, 6, 4)), {
    at: [0, 0.09, -0.02],
    size: [0.2, 0.15, 0.27],
    colour: '#c8f4ff',
  });
  part.add('glow', new TorusGeometry(0.3, 0.02, 5, sides), {
    at: [0, -0.05, 0],
    turn: [Math.PI / 2, 0, 0],
    size: [1, 1.8, 1],
    colour: '#7af0ff',
  });
  for (const x of [-0.24, 0.24]) {
    part.add(
      'gloss',
      cutout(
        polygon([
          [0, 0],
          [0.26, 0],
          [0.34, 0.2],
          [0.14, 0.12],
        ]),
        0.025,
        2,
        1,
      ),
      { at: [x, 0.02, -0.22], turn: [0, Math.PI / 2, 0], colour },
    );
    part.add('bulb', new SphereGeometry(0.045, 9, 6), {
      at: [x * 0.55, 0.01, 0.5],
      colour: '#fff6d8',
    });
    part.add('glow', new ConeGeometry(0.05, 0.34, 7), {
      at: [x * 0.6, 0, -0.66],
      turn: [-Math.PI / 2, 0, 0],
      colour: '#ffb04a',
    });
  }
  return part;
}

function robot(detail: Detail): Part {
  const part = new Part();
  const white = '#eef2fb';
  const sides = pick(detail, 28, 15, 8);
  part.add('gloss', new SphereGeometry(0.34, sides, pick(detail, 20, 11, 6)), {
    at: [0, 0.36, 0],
    size: [1, 0.75, 1],
    colour: '#5f7fe0',
  });
  part.add(
    'gloss',
    lathe(
      [
        [0, 0.52],
        [0.22, 0.54],
        [0.34, 0.8],
        [0.34, 1.1],
        [0.24, 1.3],
        [0, 1.34],
      ],
      sides,
    ),
    { colour: white },
  );
  part.add('gloss', soft([0.72, 0.52, 0.56], 0.2, detail), { at: [0, 1.66, 0], colour: white });
  part.add('gloss', soft([0.56, 0.34, 0.08], 0.035, detail), {
    at: [0, 1.66, 0.26],
    colour: '#1c2448',
  });
  for (const side of [-1, 1]) {
    part.add('glow', new SphereGeometry(0.062, 14, 10), {
      at: [side * 0.13, 1.7, 0.3],
      size: [1, 1.2, 0.4],
      colour: '#7af0ff',
    });
    part.add('gloss', new SphereGeometry(0.1, 14, 10), {
      at: [side * 0.38, 1.66, 0],
      colour: '#5f7fe0',
    });
  }
  part.add(
    'glow',
    tube(
      [
        [-0.1, 1.59, 0.305],
        [0, 1.555, 0.305],
        [0.1, 1.59, 0.305],
      ],
      0.014,
      detail,
    ),
    { colour: '#7af0ff' },
  );
  part.add('glow', cutout(star(5, 0.12, 0.05), 0.03, detail), {
    at: [0, 0.98, 0.33],
    colour: '#ffd45a',
  });
  bar(part, 'metal', [0, 1.9, 0], [0, 2.1, 0], 0.015, '#aab4d8', detail);
  part.add('bulb', new SphereGeometry(0.055, 12, 8), { at: [0, 2.13, 0], colour: '#ff8ad0' });
  part.add(
    'gloss',
    tube(
      [
        [-0.33, 1.12, 0],
        [-0.5, 0.92, 0.03],
        [-0.46, 0.7, 0.12],
      ],
      0.055,
      detail,
    ),
    { colour: '#5f7fe0' },
  );
  part.add('gloss', new SphereGeometry(0.09, 12, 9), { at: [-0.46, 0.66, 0.13], colour: white });
  return part;
}

/** A spiral of light. It faces -Z, towards the audience, and it never stops turning. */
function vortex(detail: Detail): Part {
  const part = new Part();
  const colours = ['#7a4ae0', '#3fc8f0', '#2c1f7a', '#f07ac8', '#2c1f7a', '#ffe08a'].map(
    (colour) => new Color(colour),
  );
  const arms = 12;
  for (let arm = 0; arm < arms; arm++) {
    const colour = colours[arm % colours.length] as Color;
    part.add(
      'glow',
      sheet(
        pick(detail, 5, 3, 1),
        pick(detail, 26, 14, 7),
        (u, v): Point => {
          const radius = 2.36 * v ** 1.15;
          const angle = ((arm + u) / arms) * TURN + (1 - v) * 3.4;
          return [Math.sin(angle) * radius, Math.cos(angle) * radius, 0.0];
        },
        true,
      ),
      {
        colour: (x, y) =>
          colour.clone().lerp(new Color('#ffffff'), Math.max(0, 0.9 - Math.hypot(x, y) * 1.1)),
      },
    );
  }
  return part;
}

// Outside -------------------------------------------------------------------------------------

function outside(detail: Detail): Part {
  const part = new Part();
  grounds(
    part,
    {
      width: 7,
      depth: 8,
      doors: [-6, 6],
      paving: '#c4b49a',
      edge: '#7a5a3c',
      fence: ['#4a3426', BRASS],
    },
    detail,
  );
  drum(part, detail);
  facade(part, detail);
  // The dome, of copper sheets between brass ribs, with the stand for the hourglass on it.
  const round = pick(detail, 72, 36, 18);
  const [base, high] = [6.35, 3.5];
  const at = (angle: number, tilt: number, out = 0): Point => [
    Math.sin(angle) * Math.cos(tilt) * (DRUM + 0.1 + out),
    base + Math.sin(tilt) * (high + out),
    C + Math.cos(angle) * Math.cos(tilt) * (DRUM + 0.1 + out),
  ];
  part.add(
    'gold',
    sheet(round, pick(detail, 14, 8, 4), (u, v) => at(u * TURN, 1.42 * (1 - v)), true),
    {
      colour: (x, y, z) =>
        Math.floor((Math.atan2(x, z - C) / TURN) * 24 + 24) % 2 === Math.floor(y * 1.15) % 2
          ? '#b06a34'
          : '#c27c40',
    },
  );
  for (let rib = 0; rib < 12; rib++) {
    const angle = ((rib + 0.5) / 12) * TURN;
    part.add(
      'gold',
      tube(
        Array.from({ length: 6 }, (_, step) => at(angle, (step / 5) * 1.4, 0.02)),
        0.09,
        small(detail),
      ),
      { colour: BRASS },
    );
    if (detail < 2)
      for (let rivet = 1; rivet < 8; rivet++)
        spark(part, at(angle + 0.03, rivet * 0.17, 0.03), 0.06, '#8a5226', 'gold');
  }
  for (const [y, radius, thick] of [
    [base, DRUM + 0.12, 0.2],
    [base + high - 0.02, 1.55, 0.12],
  ] as const)
    part.add('gold', new TorusGeometry(radius, thick, pick(detail, 8, 5, 4), round), {
      at: [0, y, C],
      turn: [Math.PI / 2, 0, 0],
      colour: BRASS,
    });
  part.add(
    'gold',
    lathe(
      [
        [1.6, 0],
        [1.6, 0.16],
        [1.3, 0.24],
        [1.2, 0.34],
        [0, 0.34],
      ],
      pick(detail, 40, 20, 10),
    ),
    { at: [0, base + high - 0.05, C], colour: COPPER },
  );
  for (const z of [-0.82, 0.82]) {
    part.add(
      'gold',
      cutout(
        polygon([
          [-0.75, 0],
          [0.75, 0],
          [0.16, 1.35],
          [0.16, 1.62],
          [-0.16, 1.62],
          [-0.16, 1.35],
        ]),
        0.12,
        detail,
        1,
      ),
      { at: [0, base + high + 0.12, C + z - 0.06], colour: BRASS },
    );
    part.add('gold', new CylinderGeometry(0.2, 0.2, 0.26, pick(detail, 18, 10, 6)), {
      at: [0, 11.35, C + z],
      turn: [Math.PI / 2, 0, 0],
      colour: COPPER,
    });
  }
  return part;
}

function drum(part: Part, detail: Detail): void {
  const round = pick(detail, 72, 36, 18);
  const wall = (
    low: number,
    high: number,
    radius: number,
    colour: string,
    material: 'gold' | 'gloss' = 'gloss',
  ) =>
    part.add(
      material,
      new CylinderGeometry(
        radius,
        radius,
        high - low,
        round,
        high - low > 1 ? pick(detail, 4, 2, 1) : 1,
        true,
      ),
      { at: [0, (low + high) / 2, C], colour },
    );
  wall(0, 6.35, DRUM, TEAL);
  wall(0, 0.7, DRUM + 0.18, '#4a3426');
  part.add('gold', new RingGeometry(DRUM - 0.05, DRUM + 0.18, round), {
    at: [0, 0.7, C],
    turn: [-Math.PI / 2, 0, 0],
    colour: BRASS,
  });
  for (const y of [1.1, 5.1, 5.9]) {
    wall(y - 0.13, y + 0.13, DRUM + 0.07, COPPER, 'gold');
    for (let rivet = 0; rivet < pick(detail, 64, 32, 0); rivet++) {
      const angle = (rivet / pick(detail, 64, 32, 1)) * TURN;
      if (Math.cos(angle) > 0.72) continue;
      spark(
        part,
        [Math.sin(angle) * (DRUM + 0.08), y, C + Math.cos(angle) * (DRUM + 0.08)],
        0.07,
        BRASS,
        'gold',
      );
    }
  }
  // Portholes that show the time in other places, with pipes between them.
  for (let bay = 0; bay < 11; bay++) {
    const angle = 1.3 + (bay / 10) * (TURN - 2.6);
    const own = new Part();
    clockFace(own, 0.85, small(detail), '#ffe2a0', 'bulb');
    if (detail < 2)
      for (const [long, spin] of [
        [0.62, bay * 1.7],
        [0.42, bay * 0.6 + 2],
      ] as const) {
        const pointer = new Part();
        hand(pointer, long, 0.07, 2);
        own.join(pointer, { at: [0, 0, 0.06], turn: [0, 0, spin] });
      }
    part.join(own, {
      at: [Math.sin(angle) * (DRUM + 0.05), 3.1, C + Math.cos(angle) * (DRUM + 0.05)],
      turn: [0, angle, 0],
    });
    if (bay === 10) continue;
    const between = angle + (TURN - 2.6) / 20;
    for (const off of [-0.035, 0.035]) {
      const [s, c] = [Math.sin(between + off), Math.cos(between + off)];
      const pipe = (y: number, out: number): Point => [s * (DRUM + out), y, C + c * (DRUM + out)];
      part.add(
        'gold',
        tube(
          [pipe(0.6, 0.3), pipe(2.6, 0.3), pipe(4.6, 0.3), pipe(4.95, 0.05)],
          0.1,
          small(detail),
        ),
        { colour: off < 0 ? COPPER : BRASS },
      );
      if (detail < 2)
        for (const y of [1.7, 3.4])
          part.add('gold', new CylinderGeometry(0.15, 0.15, 0.14, 12), {
            at: pipe(y, 0.3),
            colour: BRASS,
          });
    }
  }
}

function facade(part: Part, detail: Detail): void {
  const [half, high, front] = [8.1, 6.3, 7.9];
  const cell = pick(detail, 1.1, 2.2, 7);
  part.add(
    'gloss',
    pierced(
      [-half, 0],
      [half, high],
      DOORS.map((x) => ({ from: [x - 0.9, 0] as Flat, to: [x + 0.9, 2.7] as Flat })),
      cell,
    ),
    { at: [0, 0, front], colour: '#8a4a2c' },
  );
  for (const side of [-1, 1]) {
    part.add('gloss', pierced([-2.9, 0], [2.9, high], [], cell), {
      at: [side * half, 0, front - 2.9],
      turn: [0, (side * Math.PI) / 2, 0],
      colour: '#8a4a2c',
    });
    for (const x of [half - 0.2, 4.45, 3.55]) {
      part.add('gold', soft([0.36, high, 0.26], 0.06, detail), {
        at: [side * x, high / 2, front + 0.08],
        colour: x > 4.4 ? BRASS : COPPER,
      });
      if (detail < 2)
        for (let rivet = 0; rivet < 8; rivet++)
          spark(part, [side * x, 0.5 + rivet * 0.72, front + 0.22], 0.05, '#7a4a22', 'gold');
    }
  }
  part.add('gloss', soft([half * 2 + 0.5, 0.34, 6.3], 0.08, detail), {
    at: [0, high + 0.1, front - 2.95],
    colour: '#4a3426',
  });
  part.add('gold', soft([half * 2 + 0.6, 0.16, 0.5], 0.05, detail), {
    at: [0, high - 0.04, front + 0.12],
    colour: BRASS,
  });
  // Doorways, dark inside.
  for (const x of DOORS) {
    part.box('matte', [1.9, 2.8, 0.02], { at: [x, 1.4, front - 0.17], colour: '#0c0908' });
    for (const side of [-1, 1]) {
      part.add('gold', soft([0.2, 2.8, 0.3], 0.05, detail), {
        at: [x + side * 0.98, 1.4, front + 0.08],
        colour: COPPER,
      });
      part.box('matte', [0.02, 2.7, 0.2], {
        at: [x + side * 0.9, 1.35, front - 0.1],
        colour: '#0c0908',
      });
    }
    part.add('gold', soft([2.3, 0.26, 0.36], 0.06, detail), {
      at: [x, 2.84, front + 0.1],
      colour: COPPER,
    });
    lights(
      part,
      [x - 1.05, 2.84, front + 0.3],
      [x + 1.05, 2.84, front + 0.3],
      pick(detail, 8, 6, 3),
      0.055,
      small(detail),
    );
  }
  // The name, under the great clock.
  part.add('gold', soft([7.3, 1.22, 0.24], 0.08, detail), {
    at: [0, 4.3, front + 0.16],
    colour: BRASS,
  });
  part.add('gloss', soft([7.0, 0.94, 0.3], 0.08, detail), {
    at: [0, 4.3, front + 0.18],
    colour: '#241a34',
  });
  lettering(
    part,
    'TIME CAPSULE',
    { at: [0, 4.3, front + 0.36], height: 0.6, colour: '#ffe2a0', material: 'bulb' },
    detail,
  );
  for (const y of [3.76, 4.84])
    lights(
      part,
      [-3.6, y, front + 0.3],
      [3.6, y, front + 0.3],
      pick(detail, 19, 14, 5),
      0.055,
      small(detail),
    );
  const tower = new Part();
  const arch = polygon([
    [-2.5, 0],
    [2.5, 0],
    [2.5, 2.1],
    ...Array.from({ length: 13 }, (_, step): Flat => [
      Math.cos((step / 12) * Math.PI) * 2.25,
      2.2 + Math.sin((step / 12) * Math.PI) * 2.0,
    ]),
    [-2.5, 2.1],
  ]);
  tower.add('gloss', cutout(arch, 0.7, detail), { colour: '#8a4a2c' });
  tower.add(
    'gold',
    tube(
      [
        [-2.5, 2.1, 0.7],
        ...Array.from({ length: 13 }, (_, step): Point => [
          -Math.cos((step / 12) * Math.PI) * 2.25,
          2.2 + Math.sin((step / 12) * Math.PI) * 2.0,
          0.7,
        ]),
        [2.5, 2.1, 0.7],
      ],
      0.12,
      detail,
    ),
    { colour: BRASS },
  );
  part.join(tower, { at: [0, 5.05, front - 0.45] });
  const face = new Part();
  clockFace(face, 1.72, detail, '#fff2cc', 'bulb');
  part.join(face, { at: [0, 7.0, front + 0.42] });
  if (detail < 2)
    for (let lamp = 0; lamp < 24; lamp++) {
      const angle = (lamp / 24) * TURN;
      part.add('bulb', new SphereGeometry(0.06, 7, 5), {
        at: [Math.sin(angle) * 1.98, 7 + Math.cos(angle) * 1.98, front + 0.38],
        colour: '#fff0c0',
      });
    }
  // Panels between the doors: three times, in three pictures.
  for (const [index, x] of [-2.3, 0, 2.3].entries()) {
    part.add('gold', soft([1.9, 2.5, 0.12], 0.05, detail), {
      at: [x, 2.0, front + 0.06],
      colour: BRASS,
    });
    part.box('gloss', [1.66, 2.26, 0.06], {
      at: [x, 2.0, front + 0.11],
      colour: ['#f0a860', '#2f7f84', '#5a3fa8'][index] as string,
    });
    if (detail === 2) continue;
    const own = new Part();
    if (index === 0) {
      own.add(
        'gloss',
        cutout(
          smooth([
            [-0.62, -0.75],
            [0.1, -0.8],
            [0.42, -0.5],
            [0.3, 0.1],
            [0.34, 0.6],
            [0.62, 0.68],
            [0.6, 0.86],
            [0.2, 0.88],
            [0.05, 0.5],
            [-0.05, 0],
            [-0.45, -0.3],
          ]),
          0.05,
          detail,
          4,
        ),
        { colour: '#3f7f5a' },
      );
      own.add('gloss', new SphereGeometry(0.04, 8, 6), { at: [0.32, 0.77, 0.06], colour: CREAM });
    } else if (index === 1) {
      gear(own, 0.55, 12, 0.06, BRASS, 1);
      const top = new Part();
      gear(top, 0.3, 8, 0.06, COPPER, 1);
      own.join(top, { at: [0.38, 0.78, 0.02] });
    } else {
      own.add(
        'gloss',
        cutout(
          smooth([
            [-0.2, -0.6],
            [0.2, -0.6],
            [0.28, 0],
            [0.16, 0.6],
            [0, 0.95],
            [-0.16, 0.6],
            [-0.28, 0],
          ]),
          0.05,
          detail,
          5,
        ),
        { colour: CREAM },
      );
      own.add(
        'gloss',
        cutout(
          polygon([
            [-0.2, -0.3],
            [-0.52, -0.75],
            [-0.18, -0.6],
          ]),
          0.04,
          2,
          1,
        ),
        { colour: '#e0503c' },
      );
      own.add(
        'gloss',
        cutout(
          polygon([
            [0.2, -0.3],
            [0.18, -0.6],
            [0.52, -0.75],
          ]),
          0.04,
          2,
          1,
        ),
        { colour: '#e0503c' },
      );
      own.add('glow', new CylinderGeometry(0.11, 0.11, 0.05, 16), {
        at: [0, 0.3, 0.05],
        turn: [Math.PI / 2, 0, 0],
        colour: '#8ff0ff',
      });
    }
    part.join(own, { at: [x, 2.0, front + 0.14] });
  }
  // Lamps, bushes and a sundial in front.
  for (const x of [-3.4, 3.4]) {
    part.add(
      'metal',
      lathe(
        [
          [0.2, 0],
          [0.18, 0.1],
          [0.07, 0.2],
          [0.06, 2.0],
          [0.12, 2.1],
        ],
        pick(detail, 14, 8, 5),
      ),
      { at: [x, 0.08, 10.2], colour: '#3a2a20' },
    );
    part.add('bulb', new SphereGeometry(0.24, pick(detail, 18, 11, 6), pick(detail, 13, 8, 5)), {
      at: [x, 2.4, 10.2],
      colour: '#ffe8b8',
    });
    part.add('gold', new TorusGeometry(0.245, 0.025, 5, pick(detail, 20, 12, 7)), {
      at: [x, 2.4, 10.2],
      colour: BRASS,
    });
  }
  part.add(
    'matte',
    lathe(
      [
        [0.85, 0],
        [0.85, 0.16],
        [0.6, 0.2],
        [0.36, 0.3],
        [0.32, 0.85],
        [0.62, 1.0],
        [0.62, 1.1],
        [0, 1.1],
      ],
      pick(detail, 28, 15, 8),
    ),
    { at: [0, 0.08, 10.2], colour: '#d8cdb8' },
  );
  part.add('gold', new CylinderGeometry(0.52, 0.52, 0.03, pick(detail, 28, 15, 8)), {
    at: [0, 1.2, 10.2],
    colour: BRASS,
  });
  part.add(
    'gold',
    cutout(
      polygon([
        [-0.1, 0],
        [0.42, 0],
        [-0.1, 0.42],
      ]),
      0.03,
      2,
      1,
    ),
    { at: [0.015, 1.2, 10.2], turn: [0, -Math.PI / 2, 0], colour: COPPER },
  );
  for (const [x, z, size] of [
    [1.7, 10.4, 0.6],
    [2.4, 10.8, 0.45],
    [-1.7, 10.4, 0.6],
    [-2.4, 10.8, 0.45],
    [9.3, 9.0, 0.8],
    [-9.3, 9.0, 0.8],
    [9.2, -9.6, 0.95],
    [-9.2, -9.6, 0.95],
    [8.2, -10.7, 0.75],
    [-8.2, -10.7, 0.75],
  ] as const)
    bush(part, [x, 0.06, z], size, small(detail));
}

function build(detail: Detail): Parts {
  return {
    static: outside(detail),
    'hour-hand': making((part) => hand(part, 1.0, 0.13, detail)),
    'minute-hand': making((part) => hand(part, 1.5, 0.1, detail, '#8a2f24')),
    'gear-large': making((part) => gear(part, 1.2, 16, 0.2, COPPER, detail)),
    'gear-small': making((part) => gear(part, 0.75, 10, 0.18, '#a8b0a4', detail)),
    hourglass: making((part) => {
      const sides = pick(detail, 30, 16, 9);
      for (const end of [-1, 1]) {
        part.add(
          'gold',
          lathe(
            [
              [0, -0.08],
              [0.72, -0.08],
              [0.76, 0],
              [0.72, 0.08],
              [0, 0.08],
            ],
            sides,
          ),
          { at: [0, end * 1.25, 0], colour: BRASS },
        );
        part.add(
          'glow',
          lathe(
            end < 0
              ? [
                  [0, -1.12],
                  [0.5, -1.08],
                  [0.46, -0.75],
                  [0, -0.45],
                ]
              : [
                  [0, 0.1],
                  [0.24, 0.42],
                  [0.44, 0.7],
                  [0, 0.72],
                ],
            sides,
          ),
          { colour: '#ffcf6a' },
        );
      }
      part.add(
        'glass',
        lathe(
          [
            [0.5, -1.17],
            [0.6, -0.9],
            [0.48, -0.5],
            [0.1, -0.08],
            [0.1, 0.08],
            [0.48, 0.5],
            [0.6, 0.9],
            [0.5, 1.17],
          ],
          sides,
        ),
        { colour: '#dff2ff' },
      );
      for (let post = 0; post < 4; post++) {
        const angle = ((post + 0.5) / 4) * TURN;
        bar(
          part,
          'gold',
          [Math.sin(angle) * 0.66, -1.2, Math.cos(angle) * 0.66],
          [Math.sin(angle) * 0.66, 1.2, Math.cos(angle) * 0.66],
          0.05,
          COPPER,
          detail,
        );
      }
      part.add('gold', new TorusGeometry(0.68, 0.07, 6, sides), {
        turn: [Math.PI / 2, 0, 0],
        colour: BRASS,
      });
    }),
    inside: inside(detail),
    'inside-platform': platform(detail),
    'inside-professor': litAt(
      making((part) => {
        character(
          part,
          PROFESSOR,
          [
            [-0.42, 1.1, 0.28],
            [0.42, 1.25, 0.26],
          ],
          detail,
        );
        // Goggles pushed up on his forehead.
        for (const side of [-1, 1]) {
          part.add('gold', new CylinderGeometry(0.06, 0.06, 0.05, pick(detail, 14, 9, 5)), {
            at: [side * 0.065, 1.73, 0.11],
            turn: [Math.PI / 2 - 0.4, 0, 0],
            colour: BRASS,
          });
          part.add('glow', new CylinderGeometry(0.045, 0.045, 0.055, pick(detail, 14, 9, 5)), {
            at: [side * 0.065, 1.732, 0.112],
            turn: [Math.PI / 2 - 0.4, 0, 0],
            colour: '#7fe8d8',
          });
        }
        part.add('gold', soft([0.12, 0.16, 0.04], 0.01, detail), {
          at: [0.42, 1.36, 0.32],
          colour: COPPER,
        });
      }),
      -18,
      5.9,
    ),
    'inside-machine': litAt(
      making((part) => {
        // Pillars of light at the foot. The rings turn round them.
        for (let coil = 0; coil < pick(detail, 5, 4, 2); coil++)
          part.add(
            'glow',
            new TorusGeometry(0.3 - coil * 0.03, 0.022, 5, pick(detail, 24, 14, 8)),
            { at: [0, 0.5 + coil * 0.08, 0], turn: [Math.PI / 2, 0, 0], colour: '#6fe8d8' },
          );
      }),
      8,
      6.1,
    ),
    'inside-ring-a': making((part) => {
      part.add(
        'gold',
        new TorusGeometry(1.18, 0.06, pick(detail, 8, 5, 4), pick(detail, 56, 28, 14)),
        { colour: BRASS },
      );
      for (let stud = 0; stud < pick(detail, 12, 8, 0); stud++)
        part.add('bulb', new SphereGeometry(0.05, 8, 6), {
          at: [Math.sin((stud / 12) * TURN) * 1.18, Math.cos((stud / 12) * TURN) * 1.18, 0.06],
          colour: '#9affea',
        });
    }),
    'inside-ring-b': making((part) =>
      part.add(
        'gold',
        new TorusGeometry(0.93, 0.06, pick(detail, 8, 5, 4), pick(detail, 48, 24, 12)),
        { colour: COPPER },
      ),
    ),
    'inside-core': making((part) => {
      part.add('glow', new SphereGeometry(0.36, pick(detail, 20, 12, 7), pick(detail, 14, 9, 5)), {
        colour: (x, y, z) =>
          Math.sin(x * 16 + y * 11) * Math.sin(z * 14 - y * 9) > 0.1 ? '#d8fff6' : '#5fe0d0',
      });
      for (let ray = 0; ray < pick(detail, 14, 9, 5); ray++) {
        const up = 1 - ((ray + 0.5) / pick(detail, 14, 9, 5)) * 2;
        const [angle, out] = [ray * GOLDEN, Math.sqrt(1 - up * up)];
        spark(
          part,
          [Math.sin(angle) * out * 0.52, up * 0.52, Math.cos(angle) * out * 0.52],
          0.05,
          '#ffffff',
        );
      }
    }),
    'inside-lever': making((part) => {
      bar(part, 'gold', [0, 0, 0], [0, 0.62, 0], 0.028, BRASS, detail);
      part.add('gloss', new SphereGeometry(0.085, pick(detail, 14, 9, 5), pick(detail, 10, 7, 4)), {
        at: [0, 0.68, 0],
        colour: '#d8362c',
      });
    }),
    'inside-pendulum': making((part) => {
      bar(part, 'gold', [0, 0, 0], [0, -1.35, 0], 0.014, BRASS, detail);
      part.add('gold', new CylinderGeometry(0.16, 0.16, 0.04, pick(detail, 22, 13, 7)), {
        at: [0, -1.42, 0],
        turn: [Math.PI / 2, 0, 0],
        colour: GOLD,
      });
    }),
    'inside-longneck': litAt(longneck(detail), 64, 6.4, 1.5),
    'inside-rex': litAt(rex(detail), 96, 5.9),
    'inside-rex-jaw': making((part) => {
      part.add('matte', soft([0.4, 0.12, 0.62], 0.05, detail), {
        at: [0, -0.04, 0.24],
        colour: '#d06c34',
      });
      part.add('gloss', soft([0.24, 0.05, 0.46], 0.02, detail), {
        at: [0, 0.03, 0.22],
        colour: '#e0707a',
      });
      for (const side of [-1, 1])
        for (let tooth = 0; tooth < pick(detail, 5, 5, 0); tooth++)
          part.add('gloss', new ConeGeometry(0.026, 0.08, 5), {
            at: [side * 0.17, 0.05, 0.08 + tooth * 0.1],
            colour: '#fffaf0',
          });
    }),
    'inside-hatchling': litAt(
      making((part) => {
        const form = blend(
          0.05,
          egg([0, 0.1, 0], [0.11, 0.15, 0.11]),
          limb([0, 0.2, 0], [0, 0.34, 0.03], 0.055),
          egg([0, 0.4, 0.05], [0.095, 0.085, 0.12]),
        );
        part.add(
          'matte',
          sculpt(
            form,
            [-0.18, -0.1, -0.18],
            [0.18, 0.54, 0.24],
            pick(detail, 0.027, 0.045, 0.09),
            (_x, y, z) => (z > 0.05 && y < 0.24 ? '#e4f0b0' : '#8fce5a'),
          ),
        );
        for (const side of [-1, 1]) {
          part.add('gloss', new SphereGeometry(0.034, 10, 8), {
            at: [side * 0.065, 0.44, 0.115],
            colour: '#ffffff',
          });
          part.add('gloss', new SphereGeometry(0.02, 8, 6), {
            at: [side * 0.072, 0.445, 0.14],
            colour: DARK,
          });
        }
        // It still wears a piece of its shell.
        part.add('gloss', new SphereGeometry(0.12, pick(detail, 14, 9, 6), 5, 0, TURN, 0, 1.1), {
          at: [0, 0.42, 0.02],
          turn: [0, 0, 0.2],
          colour: '#f2e6cc',
        });
      }),
      79,
      4.85,
    ),
    'inside-pterosaur': making((part) => {
      part.add(
        'matte',
        sculpt(
          blend(
            0.05,
            egg([0, 0, 0], [0.1, 0.09, 0.24]),
            limb([0, 0.04, 0.2], [0, 0.12, 0.34], 0.05),
            limb([0, 0.13, 0.34], [0, 0.09, 0.68], 0.07, 0.015),
            limb([0, 0.16, 0.34], [0, 0.26, 0.12], 0.045, 0.015),
          ),
          [-0.2, -0.15, -0.35],
          [0.2, 0.35, 0.75],
          pick(detail, 0.035, 0.06, 0.11),
          (_x, _y, z) => (z > 0.42 ? '#f0c05a' : '#7a5aa8'),
        ),
      );
      for (const side of [-1, 1]) {
        const wing = smooth([
          [0, 0.12],
          [0.45, 0.24],
          [0.95, 0.06],
          [0.7, -0.02],
          [0.42, -0.16],
          [0, -0.2],
        ]);
        part.add('cloth', cutout(wing, 0.015, detail, 4), {
          turn: [Math.PI / 2, side < 0 ? Math.PI : 0, side * 0.12],
          size: [1, 1, 1],
          colour: '#a07ac8',
        });
      }
    }),
    'inside-ember': making((part) => spark(part, [0, 0, 0], 0.11, '#ff9a3a')),
    'inside-vortex': vortex(detail),
    'inside-clock': making((part) => clockFace(part, 0.42, small(detail), '#fff0c8', 'glow')),
    'inside-hand': making((part) => hand(part, 0.34, 0.04, detail)),
    'inside-robot': litAt(robot(detail), 280, 5.1),
    'inside-robot-arm': making((part) => {
      part.add(
        'gloss',
        tube(
          [
            [0, 0, 0],
            [0.24, 0.16, 0],
            [0.32, 0.5, 0],
          ],
          0.055,
          detail,
        ),
        { colour: '#5f7fe0' },
      );
      part.add('gloss', new SphereGeometry(0.095, pick(detail, 14, 9, 5), pick(detail, 10, 7, 4)), {
        at: [0.33, 0.56, 0],
        colour: '#eef2fb',
      });
      for (const x of [-0.06, 0, 0.06])
        bar(
          part,
          'gloss',
          [0.33 + x * 0.6, 0.6, 0],
          [0.33 + x * 1.4, 0.72, 0],
          0.024,
          '#eef2fb',
          2,
        );
    }),
    'inside-flyer-red': flyer('#f0506a', detail),
    'inside-flyer-blue': flyer('#4a9af0', detail),
    'inside-hologram': making((part) => {
      globe(
        part,
        0.26,
        (x, y, z) =>
          Math.sin(x * 5) * Math.sin(y * 6) + Math.sin(z * 5) * 0.5 > 0.3 ? '#7affc8' : '#3fa0e8',
        small(detail),
        { dark: 0.6 },
      );
      for (const tilt of [0.5, -0.6])
        part.add('glow', new TorusGeometry(0.4, 0.012, 4, pick(detail, 36, 20, 10)), {
          turn: [Math.PI / 2 + tilt, 0, 0],
          colour: '#c8f8ff',
        });
    }),
  };
}

export default { build, shading: 0.5 } satisfies ModelSource;
