import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, archway, bar, bulb, flag, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import { circle, cutout, polygon, smooth } from '../kit/buildings.ts';
import { lettering } from '../kit/letters.ts';
import {
  darkness,
  definitionFor,
  drape,
  lightUp,
  moulding,
  palings,
  partitions,
  pierced,
  room,
  strips,
  windowOn,
} from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts } from '../kit/part.ts';
import { frontRuns } from '../kit/station.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';

type Point = [number, number, number];
type Flat = [number, number];

const { motion, interior } = definitionFor('fun-house', 'walk-through');

const RED = '#e2402f';
const YELLOW = '#ffc93c';
const BLUE = '#2f8fd8';
const TEAL = '#25b5a5';
const PURPLE = '#8a4fc9';
const CREAM = '#fff4dc';
const SKIN = '#ffe3cf';
const ALL = [RED, YELLOW, BLUE, TEAL, PURPLE];
const FRONT = 4.05;
const HIGH = 6.7;
const FLOOR = 0.1;
const UPPER = 3;
const DOORS = [-5.1, 5.1] as const;
const FACE = -4.5;
const WAYS = [-3, 3] as const;

const LAMPS: readonly Lamp[] = [
  { at: [-4.8, 2.6, 1.6], colour: '#ffd98a', reach: 4.6, power: 1.1 },
  { at: [-4.8, 2.5, -3.8], colour: '#7fd8ff', reach: 4.4, power: 1 },
  { at: [-4.4, 2.6, -7.2], colour: '#ff9ad0', reach: 4.8, power: 1 },
  { at: [0.6, 2.6, -7.0], colour: '#c9a4ff', reach: 4.4, power: 1 },
  { at: [5.6, 2.6, -5.6], colour: '#ffb45a', reach: 4.4, power: 1.1 },
  { at: [3.4, 5.4, -3.6], colour: '#ffe9b0', reach: 5, power: 1 },
  { at: [5, 5.4, 1.4], colour: '#9affc4', reach: 4.8, power: 1 },
  { at: [0, 5.6, 2.2], colour: '#ffe08a', reach: 4.8, power: 1.15 },
  { at: [-4.8, 5.5, 1.6], colour: '#ff9a8a', reach: 4.8, power: 1.1 },
  { at: [-4.8, 5.5, -3.2], colour: '#8fd0ff', reach: 5, power: 1.1 },
  { at: [-3.2, 5.5, -7.0], colour: '#ffc4ec', reach: 5.4, power: 1.1 },
  { at: [0, 5.4, -2.2], colour: '#fff0c0', reach: 5, power: 1.1 },
  { at: [2.4, 2.5, 2.8], colour: '#ffe9b0', reach: 5, power: 1 },
];
const AMBIENT = '#c6c0c8';
const lit = (part: Part, at: Point): Part => lightUp(part, LAMPS, AMBIENT, at);

/** A flat floor that covers a rectangle, painted in squares. */
function checks(
  part: Part,
  [x0, z0]: Flat,
  [x1, z1]: Flat,
  height: (x: number, z: number) => number,
  size: number,
  colours: readonly [string, string],
  detail: Detail,
): void {
  const step = size * pick(detail, 1, 2, 4);
  const [columns, rows] = [
    Math.max(1, Math.round((x1 - x0) / step)),
    Math.max(1, Math.round((z1 - z0) / step)),
  ];
  const [w, d] = [(x1 - x0) / columns, (z1 - z0) / rows];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const [x, z] = [x0 + column * w, z0 + row * d];
      part.add(
        'gloss',
        sheet(1, 1, (u, v): Point => {
          const [px, pz] = [x + u * w, z + (1 - v) * d];
          return [px, height(px, pz), pz];
        }),
        { colour: colours[(row + column) % 2] as string },
      );
    }
  }
}

/** Dots of every colour on a wall that runs from one point to another. */
function dots(
  part: Part,
  a: Flat,
  b: Flat,
  [low, high]: Flat,
  side: 1 | -1,
  start: number,
  detail: Detail,
): void {
  if (detail === 2) return;
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [ax, az] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
  const count = Math.round(long * (high - low) * pick(detail, 0.62, 0.4, 0));
  for (let dot = 0; dot < count; dot++) {
    const size = 0.13 + 0.13 * ((dot * 0.618 + start * 0.3) % 1);
    const along = 0.3 + ((dot * 0.7548 + start * 0.13) % 1) * (long - 0.6);
    const y = low + 0.32 + ((dot * 0.5698 + start * 0.41) % 1) * (high - low - 0.64);
    const out = 0.068 * side;
    part.add('gloss', new CylinderGeometry(size, size, 0.012, pick(detail, 18, 10, 6)), {
      at: [a[0] + ax * along - az * out, y, a[1] + az * along + ax * out],
      turn: [Math.PI / 2, 0, Math.atan2(az, ax)],
      colour: ALL[(dot + start) % 5] as string,
    });
  }
}

function inside(detail: Detail): Part {
  const part = new Part();
  const [from, to] = [interior?.from, interior?.to] as [Point, Point];
  const cell = pick(detail, 0.6, 1.2, 3);
  // The outside walls change colour from the ground floor to the one above.
  const paper = (_x: number, y: number): string => (y < 2.95 ? '#ffc25c' : '#7cc8ea');
  room(
    part,
    [from[0], FLOOR, from[2]],
    to,
    {
      ceiling: { material: 'matte', colour: '#ffd0c0' },
      walls: { material: 'matte', colour: paper },
    },
    [
      { side: 'front', at: DOORS[0], width: 0.6, top: 2.6 },
      { side: 'front', at: DOORS[1], width: 0.6, top: 2.6 },
    ],
    cell,
  );
  // Walls that stand inside, but not the outer ones, the slide or the box.
  const inner = motion.walls.filter(({ from: [a, b], to: [c, d], top = 2.9 }) => {
    const isOuter = (a === c && Math.abs(a) > 7) || (b === d && (b > 3.5 || b < -8.5));
    // People inside the barrel see the barrel, which curves up to meet them.
    const isBarrel =
      Math.max(a, c) <= -2.4 && Math.min(b, d) >= -5.4 && (a === c ? a > -5.6 && a < -4 : b < -2);
    return !isOuter && Math.abs(a) !== 0.62 && !isBarrel && (a !== c || b !== d) && top !== 4;
  });
  const isSlideRail = ({ top = 0 }: { top?: number | undefined }) => top === 4;
  partitions(part, { ...motion, walls: inner }, 'matte', paper, cell);
  // The barrel's own walls are hidden by its ends. The rest are low rails round the drops.
  partitions(
    part,
    {
      ...motion,
      walls: motion.walls.filter((wall) => isSlideRail(wall) && Math.abs(wall.from[0]) !== 0.62),
    },
    'gloss',
    TEAL,
    cell,
  );

  const flat = (height: number) => () => height;
  checks(part, [-7.2, -8.7], [2.4, -5.4], flat(FLOOR), 0.6, [CREAM, PURPLE], detail);
  checks(part, [-7.2, -2.2], [-2.4, 3.9], flat(FLOOR), 0.6, [CREAM, BLUE], detail);
  checks(part, [-7.2, -5.4], [-2.4, -2.2], flat(FLOOR), 0.8, [RED, RED], detail);
  checks(part, [-2.4, -5.4], [2.4, 3.9], flat(FLOOR), 0.6, [CREAM, TEAL], detail);
  checks(part, [2.4, -1.6], [7.2, 3.9], flat(FLOOR), 0.6, [CREAM, TEAL], detail);
  checks(part, [2.4, -8.7], [7.2, -1.6], flat(FLOOR), 0.6, [CREAM, RED], detail);
  // Upstairs, with a gap for the stairs and another for the slide.
  const hump = (x: number) => UPPER + 0.4 * (1 - Math.abs(x) / 2.4);
  checks(part, [2.4, -1.6], [7.2, 3.9], flat(UPPER), 0.6, [CREAM, '#5fc98a'], detail);
  checks(part, [-2.4, 0.5], [2.4, 3.9], hump, 0.4, ['#2a2430', CREAM], detail === 0 ? 0 : 1);
  checks(part, [-7.2, -4.5], [-2.4, 3.9], flat(UPPER), 0.6, [CREAM, '#ff8a7a'], detail);
  checks(part, [-7.2, -8.7], [2.4, -4.5], flat(UPPER), 0.6, [CREAM, '#f28ac0'], detail);
  // The undersides of the upper floors are ceilings for the rooms below.
  for (const [a, b] of [
    [
      [2.4, -1.6],
      [7.2, 3.9],
    ],
    [
      [-7.2, 0.5],
      [2.4, 3.9],
    ],
    [
      [-7.2, -8.7],
      [-2.4, 0.5],
    ],
    [
      [-2.4, -8.7],
      [2.4, -4.5],
    ],
  ] as [Flat, Flat][]) {
    part.box(
      'matte',
      [b[0] - a[0], 0.1, b[1] - a[1]],
      {
        at: [(a[0] + b[0]) / 2, UPPER - 0.07, (a[1] + b[1]) / 2],
        colour: '#fff0d8',
      },
      cell,
    );
  }
  part.box('matte', [2.8, 0.1, 7.1], { at: [5.8, UPPER - 0.07, -5.15], colour: '#fff0d8' }, cell);

  const rows: [Flat, Flat, Flat, 1 | -1][] = [
    [[-7.2, -2.2], [-7.2, 3.9], [0.2, 2.9], -1],
    [[-2.4, -2.2], [-2.4, 3.9], [0.2, 2.9], 1],
    [[-7.2, -8.7], [7.2, -8.7], [0.2, 2.9], 1],
    [[7.2, -8.7], [7.2, -1.6], [0.2, 2.9], 1],
    [[2.4, -5.4], [2.4, -1.6], [3.1, 6], -1],
    [[7.2, -1.6], [7.2, 3.9], [3.1, 6], 1],
    [[-7.2, -5], [-7.2, 3.9], [3.1, 6], -1],
    [[-2.4, -4.5], [-2.4, 0.5], [3.1, 6], 1],
    [[-7.2, -8.7], [2.4, -8.7], [3.1, 6], 1],
    [[2.4, 3.9], [7.2, 3.9], [3.1, 6], -1],
  ];
  // More dots where a wall would be bare.
  dots(part, [2.4, -8.7], [2.4, -4.6], [3.1, 6], 1, 3, detail);
  dots(part, [7.2, -1.6], [7.2, 3.9], [0.2, 2.9], 1, 5, detail);
  dots(part, [-2.4, 3.9], [4.6, 3.9], [0.2, 2.9], -1, 7, detail);
  rows.forEach(([a, b, heights, side], index) => {
    if (index % 2 === 0) dots(part, a, b, heights, side, index, detail);
    else if (detail < 2)
      strips(part, a, b, heights, {
        every: pick(detail, 0.7, 1.4, 1),
        wide: pick(detail, 0.35, 0.7, 1),
        colour: ALL[index % 5] as string,
        side,
      });
  });
  if (detail < 2)
    for (const y of [FLOOR + 0.09, UPPER + 0.09])
      for (const [a, b] of [
        [
          [-7.15, -8.7],
          [-7.15, 3.9],
        ],
        [
          [7.15, -8.7],
          [7.15, 3.9],
        ],
        [
          [-7.2, -8.65],
          [7.2, -8.65],
        ],
        [
          [-4.7, 3.85],
          [4.7, 3.85],
        ],
      ] as [Flat, Flat][])
        if (y < 1 || a[0] < 7) moulding(part, a, b, y, [0.18, 0.05], RED);

  // The box that somebody jumps out of.
  for (const [x, z, turned] of [
    [5.9, -4.83, false],
    [5.9, -3.97, false],
    [5.47, -4.4, true],
    [6.33, -4.4, true],
  ] as const)
    part.add('gloss', rounded(turned ? [0.06, 1.5, 0.92] : [0.92, 1.5, 0.06], 0.02, detail), {
      at: [x, 0.85, z],
      colour: turned ? BLUE : RED,
    });
  // Strings of flags across the rooms, and arrows that do not agree with each other.
  for (const [a, b] of [
    [
      [-7.1, 2.75, -6.2],
      [2.2, 2.75, -6.6],
    ],
    [
      [-7.1, 2.75, 1.4],
      [-2.5, 2.75, 0.2],
    ],
    [
      [-2.3, 2.75, 2.2],
      [7.1, 2.75, 3.0],
    ],
    [
      [2.5, 5.9, -1.4],
      [7.1, 5.9, 3.0],
    ],
    [
      [-7.1, 5.9, 3.2],
      [-2.5, 5.9, 0.8],
    ],
    [
      [-7.1, 5.9, -5.2],
      [2.2, 5.9, -5.0],
    ],
  ] as [Point, Point][])
    bunting(part, a, b, detail);
  for (const [x, y, turn, colour] of [
    [-5.9, 1.55, 0.12, RED],
    [-3.5, 1.7, -0.1, BLUE],
    [3.4, 1.7, Math.PI / 2, YELLOW],
    [1.2, 1.6, 0.08, TEAL],
  ] as const)
    part.add(
      'gloss',
      cutout(
        polygon([
          [-0.75, -0.17],
          [0.15, -0.17],
          [0.15, -0.42],
          [0.8, 0],
          [0.15, 0.42],
          [0.15, 0.17],
          [-0.75, 0.17],
        ]),
        0.08,
        detail,
      ),
      { at: [x, y, -8.66], turn: [0, 0, turn], colour },
    );
  wobbly(part, detail);
  barrelRoom(part, detail);
  stairs(part, detail);
  crooked(part, detail);
  bending(part, detail);
  slide(part, detail);
  return lightUp(part, LAMPS, AMBIENT);
}

/** Little flags on a string that sags in the middle. */
function bunting(part: Part, a: Point, b: Point, detail: Detail): void {
  if (detail === 2) return;
  const count = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / pick(detail, 0.36, 0.6, 1));
  const at = (share: number): Point => [
    a[0] + (b[0] - a[0]) * share,
    a[1] + (b[1] - a[1]) * share - 0.32 * Math.sin(share * Math.PI),
    a[2] + (b[2] - a[2]) * share,
  ];
  const turn = Math.atan2(a[2] - b[2], b[0] - a[0]);
  for (let flag_ = 0; flag_ < count; flag_++) {
    const flap = polygon([
      [-0.13, 0],
      [0, -0.3],
      [0.13, 0],
    ]);
    part.add('cloth', cutout(flap, 0.012, detail), {
      at: at((flag_ + 0.5) / count),
      turn: [0, turn, 0],
      colour: ALL[flag_ % 5] as string,
    });
    bar(part, 'cloth', at(flag_ / count), at((flag_ + 1) / count), 0.008, CREAM, 2);
  }
}

/** Rails beside the boards that rise and fall. */
function wobbly(part: Part, detail: Detail): void {
  for (const x of [-6.95, -2.65]) {
    bar(part, 'gloss', [x, 1.05, 2.3], [x, 1.05, -1.9], 0.05, YELLOW, detail);
    for (const z of [2.3, 0.2, -1.9])
      bar(part, 'gloss', [x, 0.1, z], [x, 1.05, z], 0.045, RED, detail);
  }
}

/** Ends for the barrel: a wall at each side of it with a round hole. */
function barrelRoom(part: Part, detail: Detail): void {
  for (const [z, turn] of [
    [-2.12, 0],
    [-5.48, Math.PI],
  ] as const) {
    const shape = polygon([
      [-2.4, 0],
      [2.4, 0],
      [2.4, 2.8],
      [-2.4, 2.8],
    ]);
    shape.holes.push(circle(0, 1.22, 1.2));
    part.add('gloss', cutout(shape, 0.06, detail, pick(detail, 22, 14, 8)), {
      at: [-4.8, 0.1, z - (turn ? 0 : 0.03)],
      turn: [0, turn, 0],
      colour: BLUE,
    });
    part.add(
      'gold',
      new TorusGeometry(1.22, 0.07, pick(detail, 8, 6, 4), pick(detail, 44, 24, 14)),
      {
        at: [-4.8, 1.32, z + (turn ? -0.05 : 0.05)],
        colour: PAINT.gold,
      },
    );
    for (let star = 0; star < pick(detail, 12, 12, 0); star++) {
      const angle = (star / 12) * Math.PI * 2;
      part.add('bulb', new SphereGeometry(0.055, 10, 7), {
        at: [-4.8 + Math.sin(angle) * 1.4, 1.32 + Math.cos(angle) * 1.4, z + (turn ? -0.08 : 0.06)],
        colour: PAINT.bulb,
      });
    }
  }
}

function stairs(part: Part, detail: Detail): void {
  const count = pick(detail, 16, 16, 8);
  for (let step = 0; step < count; step++) {
    const high = FLOOR + (2.9 * (step + 1)) / count;
    const deep = 4.8 / count;
    part.box('gloss', [1.88, high - FLOOR + 0.02, deep], {
      at: [3.4, (high + FLOOR) / 2 - 0.09, -6.4 + deep * (step + 0.5)],
      colour: ALL[step % 5] as string,
    });
    if (detail === 0)
      part.box('gloss', [1.9, 0.04, 0.05], {
        at: [3.4, high - 0.08, -6.4 + deep * step + 0.02],
        colour: CREAM,
      });
  }
  bar(part, 'gold', [4.28, 1.05, -6.4], [4.28, 3.95, -1.6], 0.035, PAINT.gold, detail);
}

/** A room where nothing hangs straight, on a floor with a hump in it. */
function crooked(part: Part, detail: Detail): void {
  const paint = '#7a4ab0';
  const frame = (
    x: number,
    y: number,
    lean: number,
    size: Flat,
    picture: (inside: Part) => void,
  ) => {
    const whole = new Part();
    whole.add('gold', rounded([size[0] + 0.16, size[1] + 0.16, 0.06], 0.03, detail), {
      colour: PAINT.gold,
    });
    whole.box('gloss', [size[0], size[1], 0.07], { at: [0, 0, 0.005], colour: '#9fdcf0' });
    picture(whole);
    part.join(whole, { at: [x, y, 0.6], turn: [0, 0, lean] });
  };
  frame(-1.5, 4.85, 0.32, [0.7, 0.9], (inner) => {
    inner.add('matte', new SphereGeometry(0.2, 14, 10), {
      at: [0, 0.05, 0.03],
      size: [1, 1.2, 0.3],
      colour: SKIN,
    });
    inner.add('gloss', new SphereGeometry(0.06, 10, 7), { at: [0, 0.04, 0.1], colour: RED });
    for (const side of [-1, 1])
      inner.add('gloss', new SphereGeometry(0.13, 10, 7), {
        at: [side * 0.2, 0.12, 0.02],
        size: [1, 1, 0.4],
        colour: '#ff8a2c',
      });
  });
  frame(0.1, 5.15, -0.25, [1.0, 0.6], (inner) => {
    inner.box('gloss', [0.98, 0.24, 0.02], { at: [0, -0.17, 0.04], colour: '#6fbf5a' });
    inner.add('gloss', new CylinderGeometry(0.11, 0.11, 0.02, 14), {
      at: [0.25, 0.12, 0.04],
      turn: [Math.PI / 2, 0, 0],
      colour: YELLOW,
    });
  });
  // A clock that runs backwards. Its hand is a part of its own.
  part.add('gloss', new CylinderGeometry(0.42, 0.42, 0.06, pick(detail, 28, 16, 9)), {
    at: [1.6, 5.0, 0.58],
    turn: [Math.PI / 2, 0, 0],
    colour: CREAM,
  });
  part.add('gold', new TorusGeometry(0.42, 0.045, 8, pick(detail, 32, 16, 9)), {
    at: [1.6, 5.0, 0.6],
    colour: PAINT.gold,
  });
  if (detail < 2)
    for (let hour = 0; hour < 12; hour++) {
      const angle = (hour / 12) * Math.PI * 2;
      part.box('gloss', [0.03, 0.08, 0.01], {
        at: [1.6 + Math.sin(angle) * 0.33, 5.0 + Math.cos(angle) * 0.33, 0.615],
        turn: [0, 0, -angle],
        colour: '#2a2430',
      });
    }
  // A dresser and a table that lean one way, on the front wall, with a lamp that leans the other.
  const dresser = new Part();
  dresser.add('gloss', rounded([1.0, 1.1, 0.42], 0.05, detail), { at: [0, 0.6, 0], colour: paint });
  for (let drawer = 0; drawer < 3; drawer++) {
    dresser.add('gloss', rounded([0.86, 0.28, 0.05], 0.02, detail), {
      at: [0, 0.28 + drawer * 0.33, -0.21],
      colour: '#a878dc',
    });
    dresser.add('gold', new SphereGeometry(0.035, 10, 7), {
      at: [0, 0.28 + drawer * 0.33, -0.25],
      colour: PAINT.gold,
    });
  }
  part.join(dresser, { at: [-1.3, 3.08, 3.58], turn: [0, 0, 0.2] });
  const lamp = new Part();
  bar(lamp, 'gold', [0, 0, 0], [0, 1.3, 0], 0.03, PAINT.gold, detail);
  lamp.add('gold', new CylinderGeometry(0.16, 0.2, 0.05, 16), {
    at: [0, 0.02, 0],
    colour: PAINT.gold,
  });
  lamp.add('bulb', new CylinderGeometry(0.14, 0.27, 0.32, pick(detail, 18, 10, 6)), {
    at: [0, 1.4, 0],
    colour: '#ffd98a',
  });
  part.join(lamp, { at: [1.55, 3.12, 3.55], turn: [0, 0, -0.24] });
  // Bold chequers on the wall, which run downhill.
  if (detail < 2)
    for (let stripe = 0; stripe < 8; stripe++)
      part.box('gloss', [0.24, 3.4, 0.01], {
        at: [-2.1 + stripe * 0.6, 4.6, 3.885],
        turn: [0, 0, 0.12],
        colour: stripe % 2 ? '#ffd0e4' : '#d4b8f4',
      });
}

/** Bendy mirrors, and one that tells the truth. */
function bending(part: Part, detail: Detail): void {
  const wave = [
    (v: number) => 0.09 * Math.sin(v * Math.PI),
    (v: number) => 0.07 * Math.sin(v * Math.PI * 2),
    (v: number) => -0.08 * Math.sin(v * Math.PI),
  ];
  wave.forEach((bend, index) => {
    const x = -6.4 + index * 1.6;
    part.add('gold', rounded([1.16, 2.3, 0.08], 0.03, detail), {
      at: [x, 4.35, -8.66],
      colour: PAINT.gold,
    });
    part.add(
      'mirror',
      sheet(
        pick(detail, 6, 4, 2),
        pick(detail, 22, 12, 6),
        (u, v) => [
          x + (u - 0.5) * 1.0,
          5.42 - v * 2.14,
          -8.5 + bend(v) + 0.03 * Math.cos((u - 0.5) * 3),
        ],
        true,
      ),
      { colour: '#eef4ff' },
    );
  });
  part.add('gold', rounded([1.5, 2.3, 0.08], 0.03, detail), {
    at: [0.6, 4.35, -8.66],
    colour: PAINT.gold,
  });
  part.add('mirror', pierced([-0.65, 3.28], [0.65, 5.42], [], 9), {
    at: [0.6, 0, -8.6],
    colour: '#eef4ff',
  });
  // Another on the landing upstairs, at the end of a wrong turning.
  part.add('gold', rounded([1.3, 2.3, 0.08], 0.03, detail), {
    at: [6.1, 4.35, -1.5],
    colour: PAINT.gold,
  });
  part.add(
    'mirror',
    sheet(
      pick(detail, 8, 5, 2),
      pick(detail, 22, 12, 6),
      (u, v) => [
        5.55 + u * 1.1,
        5.42 - v * 2.14,
        -1.36 + 0.08 * Math.sin(v * Math.PI * 3) + 0.04 * Math.sin(u * Math.PI),
      ],
      true,
    ),
    { colour: '#eef4ff' },
  );
}

/** A wide slide with three lanes of colour, from the upper floor to the lower one. */
function slide(part: Part, detail: Detail): void {
  const rowsDown = pick(detail, 26, 14, 6);
  // It dips below the straight line that people follow, and never above it.
  const drop = (v: number) => UPPER - 2.9 * v - 0.02 - 0.05 * Math.sin(v * Math.PI);
  [RED, YELLOW, RED].forEach((colour, lane) => {
    part.add(
      'gloss',
      sheet(2, rowsDown, (u, v) => [0.56 - ((lane + u) / 3) * 1.12, drop(v), -4.5 + v * 6]),
      { colour },
    );
  });
  for (const side of [-1, 1]) {
    // Sides that rise above the lanes and go down to the floor.
    part.add(
      'gloss',
      cutout(
        polygon([
          [-4.5, 0.1],
          [1.6, 0.1],
          [1.6, 0.5],
          [-4.5, 3.5],
        ]),
        0.08,
        detail,
      ),
      { at: [side * 0.6 + 0.04, 0, 0], turn: [0, -Math.PI / 2, 0], colour: BLUE },
    );
    bar(part, 'gloss', [side * 0.6, 3.5, -4.5], [side * 0.6, 0.5, 1.6], 0.06, YELLOW, detail);
    bar(part, 'gloss', [side * 0.75, 3, -4.45], [side * 0.75, 4.9, -4.45], 0.08, YELLOW, detail);
  }
  part.add('gloss', rounded([1.9, 0.5, 0.12], 0.05, detail), { at: [0, 4.95, -4.45], colour: RED });
  part.join(
    lettering(
      'SLIDE',
      { high: 0.28, stroke: 0.2, deep: 0.04, material: 'gloss', colour: YELLOW },
      detail,
    ),
    { at: [0, 4.81, -4.52], turn: [0, Math.PI, 0] },
  );
  part.add('cloth', rounded([1.3, 0.08, 0.8], 0.03, detail), {
    at: [0, 0.12, 2.0],
    colour: PURPLE,
  });
}

/** The clown whose mouth is the way in, 5 m tall. */
function clown(part: Part, detail: Detail): void {
  const [x, y] = [FACE, 3.6];
  const dome = (
    radius: number,
    size: Point,
    at: Point,
    colour: string,
    material: 'gloss' | 'matte' | 'cloth' = 'gloss',
  ) =>
    part.add(
      material,
      new SphereGeometry(radius, pick(detail, 30, 16, 9), pick(detail, 20, 11, 6)),
      { at, size, colour },
    );
  // The face stands out from the wall above the doorway, and his cheeks come down on both sides.
  const face = polygon(
    Array.from({ length: 49 }, (_, index): Flat => {
      const angle = -0.28 + (index / 48) * (Math.PI + 0.56);
      return [Math.cos(angle) * 2.3, Math.sin(angle) * 2.55];
    }),
  );
  part.add('gloss', cutout(face, 0.32, detail), { at: [x, y, FRONT], colour: SKIN });
  for (const side of [-1, 1]) {
    // Tufts of orange hair.
    const tuft = [
      [2.15, 0.9, 0.85],
      [2.55, 0.25, 0.75],
      [2.3, 1.65, 0.7],
      [1.8, 2.15, 0.55],
      [2.6, -0.45, 0.6],
    ] as const;
    for (const [dx, dy, size] of tuft)
      dome(size, [1, 1, 0.36], [x + side * dx, y + dy, FRONT + 0.32], '#ff7a1c', 'cloth');
    // Eyes, with a blue star of make-up round each.
    const points = Array.from({ length: 16 }, (_, index): Flat => {
      const angle = (index / 16) * Math.PI * 2;
      const out = index % 2 ? 0.5 : 0.78;
      return [Math.sin(angle) * out * 0.85, Math.cos(angle) * out * 1.15];
    }).reverse();
    part.add('gloss', cutout(polygon(points), 0.05, detail), {
      at: [x + side * 0.88, y + 1.12, FRONT + 0.31],
      colour: BLUE,
    });
    dome(0.42, [0.85, 1.15, 0.35], [x + side * 0.88, y + 1.12, FRONT + 0.36], '#ffffff');
    dome(0.2, [0.9, 1.2, 0.4], [x + side * 0.8, y + 1.02, FRONT + 0.48], '#1b2a4a');
    dome(0.06, [1, 1, 0.5], [x + side * 0.8 + 0.07, y + 1.13, FRONT + 0.56], '#ffffff');
    part.add(
      'gloss',
      tube(
        [
          [x + side * 0.42, y + 1.78, FRONT + 0.4],
          [x + side * 0.9, y + 2.02, FRONT + 0.4],
          [x + side * 1.36, y + 1.8, FRONT + 0.36],
        ],
        0.075,
        detail,
      ),
      { colour: '#3a2018' },
    );
    dome(0.42, [1, 1, 0.45], [x + side * 1.55, y + 0.05, FRONT + 0.28], '#ff9a9a');
  }
  dome(0.52, [1, 0.92, 0.95], [x, y + 0.42, FRONT + 0.62], RED);
  if (detail === 0) dome(0.12, [1.3, 0.8, 0.5], [x - 0.17, y + 0.66, FRONT + 1.02], '#ff9a8a');

  // The mouth: a red lip round the doorway, with a row of teeth along the top.
  const [mx, wide, top] = [DOORS[0], 0.98, 2.75];
  const lip: Point[] = [
    [mx - wide, 0.15, FRONT + 0.34],
    [mx - wide - 0.12, 1.3, FRONT + 0.38],
    [mx - wide + 0.06, 2.35, FRONT + 0.42],
    [mx, top + 0.12, FRONT + 0.46],
    [mx + wide - 0.06, 2.35, FRONT + 0.42],
    [mx + wide + 0.12, 1.3, FRONT + 0.38],
    [mx + wide, 0.15, FRONT + 0.34],
  ];
  part.add('gloss', tube(lip, 0.19, detail), { colour: RED });
  for (let tooth = -2; tooth <= 2; tooth++)
    part.add('gloss', rounded([0.3, 0.36 - Math.abs(tooth) * 0.03, 0.14], 0.05, detail), {
      at: [mx + tooth * 0.31, 2.5 - Math.abs(tooth) * 0.09, FRONT + 0.32],
      colour: '#ffffff',
    });
  // A tongue for a carpet.
  part.add(
    'cloth',
    sheet(
      pick(detail, 8, 4, 2),
      pick(detail, 14, 8, 3),
      (u, v) => {
        const long = v * 2.0;
        const width = v > 0.7 ? 0.75 * Math.sqrt(Math.max(0, 1 - ((v - 0.7) / 0.3) ** 2)) : 0.75;
        return [
          mx + (u - 0.5) * 2 * width,
          0.115 + 0.012 * Math.cos((u - 0.5) * Math.PI),
          FRONT - 0.1 + long,
        ];
      },
      true,
    ),
    { colour: '#ff6a80' },
  );
  // A hat that is far too small for him.
  part.add('gloss', new CylinderGeometry(0.55, 0.62, 0.8, pick(detail, 26, 14, 8)), {
    at: [x + 0.75, y + 2.95, FRONT + 0.46],
    turn: [0, 0, -0.3],
    size: [1, 1, 0.42],
    colour: PURPLE,
  });
  part.add('gloss', new CylinderGeometry(0.98, 0.98, 0.09, pick(detail, 30, 16, 8)), {
    at: [x + 0.63, y + 2.55, FRONT + 0.46],
    turn: [0, 0, -0.3],
    size: [1, 1, 0.42],
    colour: PURPLE,
  });
  part.add('gloss', new CylinderGeometry(0.625, 0.635, 0.18, pick(detail, 26, 14, 8)), {
    at: [x + 0.665, y + 2.68, FRONT + 0.46],
    turn: [0, 0, -0.3],
    size: [1, 1, 0.42],
    colour: YELLOW,
  });
  if (detail < 2) {
    const at: Point = [x + 1.45, y + 3.35, FRONT + 0.5];
    bar(part, 'gloss', [x + 1.0, y + 2.75, FRONT + 0.6], at, 0.03, '#4c8a3a', 1);
    for (let petal = 0; petal < 7; petal++) {
      const angle = (petal / 7) * Math.PI * 2;
      part.add('gloss', new SphereGeometry(0.15, 10, 7), {
        at: [at[0] + Math.sin(angle) * 0.22, at[1] + Math.cos(angle) * 0.22, at[2]],
        size: [1, 1, 0.4],
        colour: '#ffffff',
      });
    }
    part.add('gloss', new SphereGeometry(0.14, 12, 9), { at, colour: YELLOW });
  }
}

function outside(detail: Detail): Part {
  const part = new Part();
  part.box('matte', [14.8, 0.12, 4.9], { at: [0, 0.04, 6.5], colour: '#e8dcc4' }, 1.2);
  darkness(part, [-7.33, 0.015, -8.84], [7.33, HIGH - 0.1, FRONT - 0.04]);
  const holes = DOORS.map((x) => ({ from: [x - 0.85, 0] as const, to: [x + 0.85, 2.6] as const }));
  const cell = pick(detail, 0.9, 1.5, 3);
  part.add('gloss', pierced([-7.4, 0], [7.4, HIGH], holes, cell), {
    at: [0, 0, FRONT],
    colour: YELLOW,
  });
  part.add('gloss', pierced([-7.4, 0], [7.4, HIGH], [], cell), {
    at: [0, 0, -8.9],
    turn: [0, Math.PI, 0],
    colour: YELLOW,
  });
  for (const side of [-1, 1])
    part.add('gloss', pierced([-6.475, 0], [6.475, HIGH], [], cell), {
      at: [side * 7.4, 0, -2.425],
      turn: [0, (side * Math.PI) / 2, 0],
      colour: YELLOW,
    });
  // Sunbeams of red spread out from behind the clown, and stripes go round the other walls.
  if (detail < 2) {
    const beams = 18;
    for (let beam = 0; beam < beams; beam++) {
      if (beam % 2) continue;
      const corner = (angle: number): Flat => {
        // As far as the edge of the wall in that direction.
        const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
        const reachX = dx > 0 ? (7.38 - FACE) / dx : dx < 0 ? (-7.38 - FACE) / dx : 99;
        const reachY = dy > 0 ? (HIGH - 3.6) / dy : dy < 0 ? (0.7 - 3.6) / dy : 99;
        const reach = Math.min(reachX, reachY);
        return [FACE + dx * reach, 3.6 + dy * reach];
      };
      const [a, b] = [(beam / beams) * Math.PI * 2, ((beam + 1) / beams) * Math.PI * 2];
      const ray = polygon([[FACE, 3.6], corner(a), corner(b)]);
      if (corner(a)[1] < 2.7 && corner(a)[0] > 4 && corner(a)[0] < 6.2) continue;
      part.add('gloss', cutout(ray, 0.02, detail), { at: [0, 0, FRONT], colour: RED });
    }
    const stripe = { every: 1.1, wide: 0.55, deep: 0.03, colour: RED, material: 'gloss' as const };
    strips(part, [-7.4, -8.9], [7.4, -8.9], [0.6, HIGH], { ...stripe, side: -1 });
    strips(part, [7.4, -8.9], [7.4, FRONT], [0.6, HIGH], { ...stripe, side: -1 });
    strips(part, [-7.4, -8.9], [-7.4, FRONT], [0.6, HIGH], stripe);
  }
  for (const side of [-1, 1])
    moulding(part, [side * 7.42, -8.92], [side * 7.42, FRONT], 0.3, [0.6, 0.16], BLUE);
  moulding(part, [-7.45, -8.92], [7.45, -8.92], 0.3, [0.6, 0.16], BLUE);
  for (const [a, b] of [
    [-7.45, -6.2],
    [-3.9, 4.1],
    [6.1, 7.45],
  ] as Flat[])
    moulding(part, [a, FRONT + 0.04], [b, FRONT + 0.04], 0.3, [0.6, 0.16], BLUE);

  // A wavy top to the front, and a flat roof with a rail of balls round it.
  const crest: Flat[] = [];
  for (let step = 0; step <= 40; step++) {
    const x = -1.7 + (step / 40) * 9.1;
    crest.push([
      x,
      HIGH + 0.75 + 0.42 * Math.sin((x + 1.7) * 1.38) + 0.32 * Math.exp(-(((x - 2.9) / 1.9) ** 2)),
    ]);
  }
  part.add(
    'gloss',
    cutout(
      polygon([[7.4, HIGH - 0.1], ...crest.slice().reverse(), [-1.7, HIGH - 0.1]]),
      0.3,
      detail,
    ),
    {
      at: [0, 0, FRONT - 0.28],
      colour: TEAL,
    },
  );
  crest.forEach(([x, y], index) => {
    if (index % 2 === 0) bulb(part, [x, y + 0.03, FRONT + 0.02], 0.08, detail);
  });
  part.box('matte', [14.9, 0.14, 12.9], { at: [0, HIGH, -2.45], colour: '#c9573f' }, 2);
  for (let each = 0; each < pick(detail, 13, 13, 7); each++) {
    const z = -8.7 + each * (12.2 / pick(detail, 12, 12, 6));
    for (const side of [-1, 1])
      part.add('gloss', new SphereGeometry(0.26, pick(detail, 16, 9, 6), pick(detail, 12, 7, 4)), {
        at: [side * 7.25, HIGH + 0.28, z],
        colour: ALL[each % 5] as string,
      });
  }
  // The name leans and jumps about over the way out.
  [...'FUN HOUSE'].forEach((letter, index) => {
    if (letter === ' ') return;
    const word = new Part();
    word.join(
      lettering(
        letter,
        {
          high: 1.15,
          stroke: 0.24,
          deep: 0.2,
          material: 'gloss',
          colour: [CREAM, '#fff6c0'][index % 2] as string,
        },
        detail,
      ),
    );
    const isFirst = index < 3;
    const x = isFirst ? 0.55 + index * 1.2 : 0.2 + (index - 4) * 1.32;
    part.join(word, {
      at: [
        x + (isFirst ? 1.1 : 0.35),
        (isFirst ? 5.15 : 3.55) + 0.12 * Math.sin(index * 2.3),
        FRONT + 0.16,
      ],
      turn: [0, 0, 0.13 * Math.sin(index * 1.9)],
    });
  });
  part.add(
    'gloss',
    cutout(
      smooth([
        [-0.35, 5.0],
        [0.6, 6.55],
        [3.6, 6.7],
        [5.6, 6.1],
        [6.6, 4.9],
        [6.5, 3.5],
        [4.8, 3.15],
        [1.4, 3.1],
        [-0.5, 3.5],
      ]),
      0.1,
      detail,
    ),
    {
      at: [0.05, 0, FRONT + 0.04],
      colour: PURPLE,
    },
  );
  for (let light = 0; light < 28; light++) {
    const angle = (light / 28) * Math.PI * 2;
    bulb(
      part,
      [3.05 + Math.cos(angle) * 3.35, 4.85 + Math.sin(angle) * 1.62, FRONT + 0.18],
      0.065,
      detail,
    );
  }

  clown(part, detail);
  // Wonky windows at the side of the name, and a pair of shoes at the way out.
  windowOn(
    part,
    [-0.7, 1.0, FRONT + 0.03],
    [1.0, 1.3],
    { frame: BLUE, panes: [2, 2], glass: '#ffe08a' },
    detail,
  );
  windowOn(
    part,
    [1.7, 0.95, FRONT + 0.03],
    [1.2, 1.4],
    { frame: RED, arched: true, panes: [2, 3], glass: '#ffe08a' },
    detail,
  );
  const ex = DOORS[1];
  for (const side of [-1, 1]) {
    // A leg of stripes at each side of the way out, that ends in a very long shoe.
    for (let band = 0; band < 8; band++)
      part.add('gloss', new CylinderGeometry(0.2, 0.2, 0.31, pick(detail, 18, 10, 6)), {
        at: [ex + side * 1.08, 0.55 + band * 0.31, FRONT + 0.2],
        colour: band % 2 ? '#ffffff' : BLUE,
      });
    const shoe = blend(
      0.12,
      egg([0, 0.24, 0.15], [0.26, 0.24, 0.34]),
      egg([0, 0.24, 0.92], [0.34, 0.26, 0.36]),
      limb([0, 0.18, 0.2], [0, 0.18, 0.85], 0.2, 0.24),
    );
    part.add(
      'gloss',
      sculpt(
        shoe,
        [-0.42, -0.02, -0.3],
        [0.42, 0.62, 1.4],
        pick(detail, 0.055, 0.09, 0.18),
        (_x, py) => (py < 0.08 ? '#2a2430' : RED),
      ),
      { at: [ex + side * 1.12, 0.1, FRONT + 0.12], turn: [0, side * 0.2, 0] },
    );
  }
  part.add('gloss', rounded([2.7, 0.36, 0.4], 0.12, detail), {
    at: [ex, 3.0, FRONT + 0.18],
    colour: BLUE,
  });
  for (const [x, colour] of [
    [DOORS[0], '#4a1420'],
    [DOORS[1], '#1c3a5a'],
  ] as const) {
    part.box('matte', [1.75, 2.6, 0.01], { at: [x, 1.35, FRONT - 0.14], colour: '#0c0708' });
    for (const side of [-1, 1])
      for (const flip of [0, Math.PI])
        part.add('cloth', drape(0.9, 2.5, 5, 0.035, detail, 0.1), {
          at: [x + side * 0.42, 0.1, FRONT - 0.07],
          turn: [0, side > 0 ? Math.PI + flip : flip, 0],
          size: [flip ? -1 : 1, 1, 1],
          colour,
        });
  }
  palings(
    part,
    [
      ...frontRuns(7.35, 8.8, WAYS, 0.8),
      [
        [7.35, 8.8],
        [7.35, 4.2],
      ],
      [
        [-7.35, 8.8],
        [-7.35, 4.2],
      ],
      [
        [0, 8.8],
        [0, 6.4],
      ],
    ],
    { colour: BLUE, tip: YELLOW, every: 0.3 },
    detail,
  );
  archway(part, [-3, 0, 8.8], true, detail);
  archway(part, [3, 0, 8.8], false, detail);
  for (const x of [-7.35, 0, 7.35]) flag(part, [x, 0, 8.8], 3.4, x === 0 ? RED : TEAL, detail);
  // Balls to climb on, piled at each side.
  for (const [x, z, size, colour] of [
    [6.6, 7.9, 0.5, RED],
    [6.7, 6.9, 0.38, BLUE],
    [-6.6, 7.9, 0.45, TEAL],
    [-6.75, 7.0, 0.34, YELLOW],
    [0.9, 5.0, 0.4, PURPLE],
  ] as const) {
    for (let wedge = 0; wedge < 6; wedge++)
      part.add(
        'gloss',
        new SphereGeometry(size, 4, pick(detail, 14, 8, 5), (wedge * Math.PI) / 3, Math.PI / 3),
        {
          at: [x, 0.1 + size, z],
          turn: [0.3, 0.4, 0.5],
          colour: wedge % 2 ? '#ffffff' : colour,
        },
      );
    part.add('gold', new CylinderGeometry(size * 0.5, size * 0.65, 0.12, 14), {
      at: [x, 0.12, z],
      colour: PAINT.gold,
    });
  }
  for (const [x, y] of [
    [3.4, 7.5],
    [6.3, 6.9],
  ] as const)
    bar(part, 'gold', [x, y - 1.2, 3.95], [x, y, 4.2], 0.05, PAINT.gold, detail);
  return part;
}

function build(detail: Detail): Parts {
  const make = (paint: (part: Part) => void): Part => {
    const part = new Part();
    paint(part);
    return part;
  };
  const bag = (colour: string) =>
    make((part) => {
      // It hangs from the ceiling, 2.6 m long, and is soft enough to push past.
      bar(part, 'cloth', [0, 0, 0], [0, -0.7, 0], 0.025, '#5a4a40', detail);
      for (let band = 0; band < 5; band++)
        part.add(
          'cloth',
          new CylinderGeometry(0.27, 0.27, 0.36, pick(detail, 20, 12, 7), 1, true),
          {
            at: [0, -0.9 - band * 0.36, 0],
            colour: band % 2 ? CREAM : colour,
          },
        );
      for (const [y, flat] of [
        [-0.72, 0.5],
        [-2.52, 0.5],
      ] as const)
        part.add(
          'cloth',
          new SphereGeometry(0.27, pick(detail, 20, 12, 7), pick(detail, 10, 6, 4)),
          {
            at: [0, y, 0],
            size: [1, flat, 1],
            colour,
          },
        );
    });
  return {
    static: outside(detail),
    inside: inside(detail),
    pinwheel: make((part) => {
      for (let blade = 0; blade < 8; blade++) {
        const angle = (blade / 8) * Math.PI * 2;
        for (const flip of [false, true])
          part.add(
            'gloss',
            sheet(
              3,
              4,
              (u, v) => {
                const out = 0.12 + v * 0.85;
                const turn = angle + u * (0.75 - v * 0.2);
                return [Math.sin(turn) * out, Math.cos(turn) * out, 0.02 + 0.16 * u * v];
              },
              flip,
            ),
            { colour: ALL[blade % 5] as string },
          );
      }
      part.add('gold', new SphereGeometry(0.14, 14, 10), { colour: PAINT.gold });
    }),
    'inside-board': lit(
      make((part) => {
        part.add('gloss', rounded([4.6, 0.12, 0.56], 0.04, detail), {
          at: [0, -0.06, 0],
          colour: YELLOW,
        });
        for (let chevron = 0; chevron < pick(detail, 8, 8, 0); chevron++)
          part.box('gloss', [0.26, 0.01, 0.5], {
            at: [-2 + chevron * 0.57, 0.004, 0],
            turn: [0, 0.35, 0],
            colour: RED,
          });
        for (const x of [-2, 2])
          part.add('metal', new CylinderGeometry(0.09, 0.09, 0.2, 10), {
            at: [x, -0.14, 0],
            colour: PAINT.steel,
          });
      }),
      [-4.8, 0.18, 0.2],
    ),
    'inside-barrel': lit(
      make((part) => {
        const staves = pick(detail, 16, 16, 8);
        for (let stave = 0; stave < staves; stave++) {
          const around = pick(detail, 4, 2, 1);
          for (const flip of [true, false]) {
            const radius = flip ? 1.215 : 1.25;
            part.add(
              'gloss',
              sheet(
                around,
                6,
                (u, v) => {
                  const angle = ((stave + u) / staves) * Math.PI * 2;
                  return [Math.cos(angle) * radius, Math.sin(angle) * radius, 1.56 - v * 3.12];
                },
                !flip,
              ),
              { colour: [RED, CREAM, BLUE, CREAM][stave % 4] as string },
            );
          }
        }
      }),
      [-4.8, 1.32, -3.8],
    ),
    'inside-turntable': lit(
      make((part) => {
        const arms = 8;
        for (let arm = 0; arm < arms; arm++)
          part.add(
            'gloss',
            sheet(
              pick(detail, 5, 3, 1),
              pick(detail, 10, 6, 3),
              (u, v) => {
                const angle = ((arm + u) / arms) * Math.PI * 2 + v * 1.6;
                return [Math.sin(angle) * v * 1.35, 0.012, Math.cos(angle) * v * 1.35];
              },
              true,
            ),
            { colour: arm % 2 ? '#2a2430' : CREAM },
          );
        part.add('gold', new TorusGeometry(1.36, 0.03, 5, pick(detail, 48, 26, 14)), {
          turn: [Math.PI / 2, 0, 0],
          colour: PAINT.gold,
        });
      }),
      [-1.1, 0.1, -7.1],
    ),
    'inside-jack': lit(
      make((part) => {
        // A spring, with somebody very pleased to see you on top of it.
        const coil = Array.from(
          { length: pick(detail, 40, 24, 12) },
          (_, index, list = pick(detail, 40, 24, 12)): Point => {
            const share = index / (list - 1);
            const angle = share * Math.PI * 10;
            return [Math.sin(angle) * 0.17, -0.85 + share * 0.85, Math.cos(angle) * 0.17];
          },
        );
        part.add('metal', tube(coil, 0.022, detail === 0 ? 1 : 2), { colour: PAINT.steel });
        const form = blend(
          0.05,
          egg([0, 0.12, 0], [0.22, 0.17, 0.18]),
          egg([0, 0.42, 0], [0.2, 0.22, 0.2]),
          mirrored(limb([0.18, 0.16, 0.05], [0.36, 0.3, 0.2], 0.06, 0.055)),
          mirrored(ball([0.38, 0.32, 0.22], 0.07)),
        );
        part.add(
          'gloss',
          sculpt(
            form,
            [-0.5, -0.1, -0.28],
            [0.5, 0.7, 0.4],
            pick(detail, 0.042, 0.07, 0.14),
            (x, y) =>
              y > 0.27 || Math.abs(x) > 0.32 ? SKIN : Math.sin(x * 40) > 0 ? BLUE : YELLOW,
          ),
        );
        for (const side of [-1, 1]) {
          part.add('cloth', new SphereGeometry(0.13, 12, 9), {
            at: [side * 0.22, 0.48, -0.03],
            colour: '#ff7a1c',
          });
          part.add('gloss', new SphereGeometry(0.045, 10, 7), {
            at: [side * 0.075, 0.48, 0.175],
            colour: '#ffffff',
          });
          part.add('gloss', new SphereGeometry(0.022, 8, 6), {
            at: [side * 0.07, 0.48, 0.215],
            colour: '#1b2a4a',
          });
        }
        part.add('gloss', new SphereGeometry(0.06, 12, 9), { at: [0, 0.41, 0.22], colour: RED });
        part.add(
          'gloss',
          tube(
            [
              [-0.1, 0.33, 0.185],
              [0, 0.29, 0.2],
              [0.1, 0.33, 0.185],
            ],
            0.016,
            detail,
          ),
          { colour: RED },
        );
        part.add(
          'cloth',
          lathe(
            [
              [0.21, 0],
              [0.1, 0.2],
              [0, 0.42],
            ],
            pick(detail, 16, 10, 6),
          ),
          { at: [0, 0.58, 0], colour: PURPLE },
        );
        part.add('gold', new SphereGeometry(0.045, 10, 7), { at: [0, 1.0, 0], colour: PAINT.gold });
      }),
      [5.9, 1.6, -4.4],
    ),
    'inside-jack-lid': lit(
      make((part) => {
        part.add('gloss', rounded([0.92, 0.08, 0.92], 0.03, detail), {
          at: [0, 0, -0.42],
          colour: YELLOW,
        });
      }),
      [5.9, 1.6, -4.4],
    ),
    'inside-clock-hand': lit(
      make((part) => {
        part.box('gloss', [0.035, 0.32, 0.012], { at: [0, 0.13, 0.02], colour: RED });
        part.add('gloss', new CylinderGeometry(0.04, 0.04, 0.03, 12), {
          at: [0, 0, 0.02],
          turn: [Math.PI / 2, 0, 0],
          colour: RED,
        });
      }),
      [1.6, 5, 0.6],
    ),
    'inside-bag-red': lit(bag(RED), [-3.6, 4.4, -1.6]),
    'inside-bag-blue': lit(bag(BLUE), [-6, 4.4, -1.6]),
    'inside-glove': lit(
      make((part) => {
        // A big foam hand on the wall, waving.
        const form = blend(
          0.05,
          egg([0, 0.42, 0.14], [0.2, 0.2, 0.09]),
          limb([-0.13, 0.55, 0.14], [-0.19, 0.78, 0.14], 0.07, 0.065),
          limb([0, 0.58, 0.14], [0, 0.86, 0.14], 0.07, 0.065),
          limb([0.13, 0.55, 0.14], [0.19, 0.78, 0.14], 0.07, 0.065),
          limb([0.17, 0.4, 0.14], [0.34, 0.5, 0.14], 0.065, 0.06),
          limb([0, 0.05, 0.12], [0, 0.3, 0.14], 0.1, 0.1),
        );
        part.add(
          'cloth',
          sculpt(
            form,
            [-0.36, -0.1, -0.02],
            [0.46, 1.0, 0.3],
            pick(detail, 0.045, 0.07, 0.14),
            (_x, y) => (y < 0.2 ? RED : '#ffffff'),
          ),
        );
      }),
      [-7, 1.9, 0.4],
    ),
  };
}

export default { build, shading: 0.55 } satisfies ModelSource;
