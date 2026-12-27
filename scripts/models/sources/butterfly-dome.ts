import { Color, ConeGeometry, CylinderGeometry, Shape, SphereGeometry, TorusGeometry } from 'three';
import {
  forecourt,
  garland,
  ground,
  make,
  mottled,
  rumple,
  speck,
  tapered,
} from '../kit/explore-rooms.ts';
import { archway, bar, bulb, lathe, railings, rounded, sheet, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts, Placing } from '../kit/part.ts';
import { definitionFor } from '../kit/rooms.ts';
import { lettering, plaque } from '../kit/round.ts';
import { boulder, bump, fern, palm, vine } from '../kit/scenery.ts';
import { frontRuns } from '../kit/station.ts';

type Point = [number, number, number];
type Flat = [number, number];

const { motion } = definitionFor('butterfly-dome', 'walk-through');
const HALF: Flat = [10.2, 10.2];
const WAYS = [-3, 3] as const;
/** The middle of the dome, how far out it goes, and how far up from the top of its low wall. */
const MIDDLE = -1.5;
const WIDE = 8.2;
const BASE = 0.6;
const RISE = 5.9;
const PORCH = 7.3;
const SOIL = 0.5;
const WHITE = '#f6f3ea';
const STONE = '#c9bfae';
const EARTH = '#6a4a34';
const GOLD = '#e2a93b';

/** How far out the paths go on each stretch of the garden, from the back to the front. */
const PATHS: readonly (readonly [number, number, number])[] = [
  [-8, -6.6, 3.5],
  [-6.6, -5, 5],
  [-5, 2.4, 6.2],
  [2.4, 4.6, 4.9],
];
const isPath = (x: number, z: number, room = 0): boolean =>
  PATHS.some(([from, to, out]) => z > from - room && z < to + room && Math.abs(x) < out + room) ||
  (z > 4.6 && Math.abs(Math.abs(x) - 3) < 1.25 + room);
/** Beds that people walk round. */
const ISLANDS = motion.walls
  .filter(({ thick = 0 }) => thick > 0.5)
  .map(({ from, to, thick = 0, top = 0 }) => ({
    from: [from[0] - thick / 2, from[1] - thick / 2] as Flat,
    to: [to[0] + thick / 2, to[1] + thick / 2] as Flat,
    top,
  }));

/** A point on the dome. `turn` 0 faces the front, and `up` goes from 0 at the wall to 1 at the top. */
const onDome = (turn: number, up: number, out = 0): Point => {
  const tilt = (up * Math.PI) / 2;
  const r = (WIDE + out) * Math.cos(tilt);
  return [Math.sin(turn) * r, BASE + Math.sin(tilt) * (RISE + out), MIDDLE + Math.cos(turn) * r];
};

const RIBS = 16;
const ribAt = (rib: number) => ((rib + 0.5) / RIBS) * Math.PI * 2;
/** The two spaces between ribs that the porches pass through. */
const isDoorway = (bay: number) => bay === 0 || bay === RIBS - 2;

function dome(part: Part, detail: Detail): void {
  const steps = pick(detail, 18, 9, 4);
  for (let rib = 0; rib < RIBS; rib++) {
    const turn = ribAt(rib);
    part.add(
      'gloss',
      tube(
        Array.from({ length: pick(detail, 6, 5, 4) }, (_, step) =>
          onDome(turn, (step / pick(detail, 5, 4, 3)) * 0.93),
        ),
        0.085,
        detail === 0 ? 1 : 2,
      ),
      { colour: WHITE },
    );
  }
  const levels = [0.17, 0.38, 0.6, 0.79, 0.93];
  for (const [level, up] of levels.entries())
    for (let bay = 0; bay < RIBS; bay++) {
      if (level === 0 && isDoorway(bay)) continue;
      const [a, b] = [ribAt(bay), ribAt(bay + 1)];
      const count = Math.max(1, Math.round(steps / 6));
      for (let piece = 0; piece < count; piece++)
        bar(
          part,
          'gloss',
          onDome(a + ((b - a) * piece) / count, up),
          onDome(a + ((b - a) * (piece + 1)) / count, up),
          level === 4 ? 0.09 : 0.05,
          WHITE,
          2,
        );
    }
  // Slim bars cross between the levels, so each space is a pair of tall diamonds.
  if (detail < 2)
    for (let bay = 0; bay < RIBS; bay++) {
      const [a, b] = [ribAt(bay), ribAt(bay + 1)];
      for (let level = isDoorway(bay) ? 2 : 1; level < 4; level++) {
        const [low, high] = [levels[level - 1] as number, levels[level] as number];
        for (const [from, to] of [
          [a, b],
          [b, a],
        ] as const) {
          const middle = onDome((from + to) / 2, (low + high) / 2, 0.02);
          bar(part, 'gloss', onDome(from, low), middle, 0.024, WHITE, 2);
          bar(part, 'gloss', middle, onDome(to, high), 0.024, WHITE, 2);
        }
      }
    }
  // Coloured panes. The rest of the glass is so clean that nobody can see it.
  const tints = ['#58c4b0', '#f08fb0', '#f4c95c', '#8f9cf0'];
  const pane = (bay: number, low: number, high: number, colour: string, inset = 0.012) => {
    const [a, b] = [ribAt(bay), ribAt(bay + 1)];
    const cut = (b - a) * 0.05;
    part.add(
      'glass',
      sheet(pick(detail, 3, 2, 1), pick(detail, 3, 2, 1), (u, v) =>
        onDome(a + cut + (b - a - cut * 2) * u, low + inset + (high - low - inset * 2) * v),
      ),
      { colour },
    );
  };
  for (let bay = 0; bay < RIBS; bay++) {
    pane(bay, 0.79, 0.93, tints[bay % 4] as string);
    // A diamond in each of the tall spaces.
    const [a, b] = [ribAt(bay), ribAt(bay + 1)];
    const middle = (a + b) / 2;
    for (const [low, high, shift] of [
      [0.38, 0.6, 1],
      [0.6, 0.79, 2],
    ] as const) {
      const half = (b - a) * 0.24;
      const centre = (low + high) / 2;
      const tall = (high - low) * 0.24;
      part.add(
        'glass',
        sheet(2, 2, (u, v) => {
          // A square stood on its corner.
          const [p, q] = [u - 0.5, v - 0.5];
          return onDome(middle + (p - q) * half * 2 * 0.5 * 2, centre + (p + q) * tall * 2, 0.01);
        }),
        { colour: tints[(bay + shift) % 4] as string },
      );
    }
    if (bay % 2 === 0 || detail === 0) bulb(part, onDome(a, 0.38, 0.12), 0.07, detail);
    bulb(part, onDome(a, 0.79, 0.12), 0.07, detail);
  }
  // The low wall, with a rail on top. It leaves room for the porches.
  const wall = pick(detail, 6, 4, 2);
  for (let bay = 0; bay < RIBS; bay++) {
    if (isDoorway(bay)) continue;
    const [a, b] = [ribAt(bay), ribAt(bay + 1)];
    for (const [r, flip] of [
      [WIDE + 0.12, false],
      [WIDE - 0.12, true],
    ] as const)
      part.add(
        'matte',
        sheet(
          wall,
          2,
          (u, v): Point => {
            const turn = a + (b - a) * u;
            return [Math.sin(turn) * r, v * BASE, MIDDLE + Math.cos(turn) * r];
          },
          flip,
        ),
        { colour: STONE },
      );
    part.add(
      'gloss',
      tube(
        Array.from({ length: 4 }, (_, step) => onDome(a + ((b - a) * step) / 3, 0)),
        0.15,
        detail === 0 ? 1 : 2,
      ),
      { colour: WHITE },
    );
  }
  for (const side of [-1, 1])
    for (const x of [1.75, 4.25]) {
      const z = MIDDLE + Math.sqrt(WIDE ** 2 - x ** 2);
      part.add('gloss', rounded([0.34, 0.95, 0.34], 0.05, detail), {
        at: [side * x, 0.47, z],
        colour: WHITE,
      });
    }
  // A crown, on which the great butterfly rests.
  part.add(
    'gold',
    new TorusGeometry(
      WIDE * Math.cos((0.93 * Math.PI) / 2) + 0.05,
      0.12,
      pick(detail, 8, 6, 4),
      pick(detail, 32, 18, 10),
    ),
    {
      at: [0, BASE + RISE * Math.sin((0.93 * Math.PI) / 2) + 0.04, MIDDLE],
      turn: [Math.PI / 2, 0, 0],
      colour: GOLD,
    },
  );
  part.add(
    'gloss',
    lathe(
      [
        [0.94, 0],
        [0.86, 0.14],
        [0.5, 0.34],
        [0.24, 0.5],
        [0.15, 1.0],
        [0.24, 1.2],
        [0, 1.3],
      ],
      pick(detail, 28, 16, 9),
    ),
    {
      at: [0, BASE + RISE * Math.sin((0.93 * Math.PI) / 2), MIDDLE],
      colour: '#58b8a4',
    },
  );
}

/** One side of a butterfly, spread flat and facing +Z, with its shoulder at the middle. */
function wing(
  part: Part,
  size: number,
  side: 1 | -1,
  [edge, main, second, spot]: readonly [string, string, string, string],
  detail: Detail,
  thick = 0.05,
): void {
  const outline = (points: readonly (readonly [number, number])[], shrink = 0): Shape => {
    const [mx, my] = [0, 1].map(
      (axis) => points.reduce((sum, point) => sum + (point[axis] as number), 0) / points.length,
    ) as Flat;
    const at = points.map(([x, y]) => [
      side * (mx + (x - mx) * (1 - shrink)),
      my + (y - my) * (1 - shrink),
    ]);
    const [first, ...others] = side > 0 ? at : at.reverse();
    const shape = new Shape();
    shape.moveTo(first?.[0] as number, first?.[1] as number);
    shape.splineThru(others.map(([x, y]) => ({ x, y })) as Parameters<Shape['splineThru']>[0]);
    shape.closePath();
    return shape;
  };
  const upper = [
    [0, 0],
    [0.28, 0.42],
    [0.78, 0.92],
    [1.16, 1.0],
    [1.24, 0.72],
    [1.02, 0.34],
    [0.62, 0.02],
    [0.2, -0.06],
  ] as const;
  const lower = [
    [0, -0.04],
    [0.42, -0.02],
    [0.8, -0.16],
    [0.9, -0.46],
    [0.7, -0.72],
    [0.46, -0.74],
    [0.24, -0.5],
    [0.08, -0.22],
  ] as const;
  const own = new Part();
  const flat = detail === 0 ? 1 : detail;
  own.add('gloss', plaque(outline(upper), thick, flat), { colour: edge });
  own.add('gloss', plaque(outline(lower), thick * 0.9, flat), { colour: edge });
  own.add('gloss', plaque(outline(upper, 0.2), thick * 1.5, flat), { colour: main });
  own.add('gloss', plaque(outline(lower, 0.24), thick * 1.5, flat), { colour: second });
  if (detail < 2) {
    own.add('gloss', plaque(outline(upper, 0.62), thick * 1.9, flat), { colour: second });
    own.add('gloss', plaque(outline(lower, 0.64), thick * 1.9, flat), { colour: spot });
  }
  if (detail < 2)
    for (const [x, y, r] of [
      [1.11, 0.86, 0.05],
      [1.1, 0.66, 0.042],
      [0.98, 0.45, 0.036],
      [0.79, -0.32, 0.045],
      [0.73, -0.54, 0.04],
    ] as const)
      own.add('gloss', new SphereGeometry(r, 7, 5), {
        at: [side * x, y, 0],
        size: [1, 1, thick * 14],
        colour: WHITE,
      });
  part.join(own, { size: [size, size, 1] });
}

/** Its body, upright, with the head at the top. */
function body(part: Part, size: number, detail: Detail, colour: string): void {
  const own = new Part();
  own.add('gloss', new SphereGeometry(0.1, pick(detail, 14, 8, 6), pick(detail, 12, 7, 5)), {
    at: [0, 0.12, 0],
    size: [1, 1.9, 1],
    colour,
  });
  own.add('gloss', new SphereGeometry(0.075, pick(detail, 12, 8, 5), pick(detail, 12, 7, 5)), {
    at: [0, -0.28, 0],
    size: [1, 3.4, 1],
    colour,
  });
  own.add('gloss', new SphereGeometry(0.09, pick(detail, 12, 8, 5), pick(detail, 9, 6, 4)), {
    at: [0, 0.38, 0],
    colour,
  });
  if (detail < 2)
    for (const side of [-1, 1]) {
      own.add(
        'gloss',
        tube(
          [
            [side * 0.03, 0.44, 0],
            [side * 0.12, 0.66, 0.02],
            [side * 0.26, 0.8, 0.04],
          ],
          0.013,
          2,
        ),
        { colour },
      );
      own.add('gloss', new SphereGeometry(0.03, 7, 5), {
        at: [side * 0.27, 0.81, 0.04],
        colour: GOLD,
      });
    }
  part.join(own, { size });
}

/** A flower with broad petals. It faces up, and `turn` tips it. */
function bloom(
  part: Part,
  at: Point,
  size: number,
  colour: string,
  turn: Point,
  detail: Detail,
): void {
  const own = new Part();
  const petals = 5;
  for (let petal = 0; petal < petals; petal++) {
    const a = (petal / petals) * Math.PI * 2;
    own.add('cloth', new SphereGeometry(0.5, pick(detail, 7, 5, 4), pick(detail, 5, 4, 3)), {
      at: [Math.sin(a) * 0.48, 0.12, Math.cos(a) * 0.48],
      turn: [-0.42, a, 0],
      size: [0.72, 0.13, 1],
      colour,
      vary: 0.06,
    });
  }
  own.add(
    'cloth',
    lathe(
      [
        [0.12, 0],
        [0.07, 0.35],
        [0.1, 0.5],
        [0, 0.56],
      ],
      pick(detail, 8, 6, 4),
    ),
    { at: [0, 0.05, 0], colour: '#ffd45e' },
  );
  part.join(own, { at, turn, size });
}

/** Broad, glossy leaves on tall stems, like a banana plant. */
function broadleaf(
  part: Part,
  [x, y, z]: Point,
  high: number,
  detail: Detail,
  colour: string,
): void {
  const leaves = pick(detail, 7, 5, 3);
  for (let leaf = 0; leaf < leaves; leaf++) {
    const a = leaf * 2.4 + x;
    const reach = high * (0.34 + 0.12 * (leaf % 3));
    const top = high * (0.72 + 0.1 * (leaf % 4));
    const [dx, dz] = [Math.sin(a), Math.cos(a)];
    const centre = (v: number): Point => [
      x + dx * reach * v * 1.35,
      y + top * (0.45 + v * 0.75 - v * v * 0.5),
      z + dz * reach * v * 1.35,
    ];
    bar(part, 'leaf', [x, y, z], centre(0.02), 0.026, '#7ba857', 2);
    const blade = (flip: boolean) =>
      sheet(
        2,
        pick(detail, 6, 4, 2),
        (u, v): Point => {
          const [cx, cy, cz] = centre(v);
          const wide = high * 0.15 * Math.sin(Math.PI * (0.06 + v * 0.94)) ** 0.7;
          const off = (u - 0.5) * 2 * wide;
          return [cx + dz * off, cy + Math.abs(u - 0.5) * wide * 0.7, cz - dx * off];
        },
        flip,
      );
    const shade = (px: number, py: number, pz: number) =>
      new Color(colour).multiplyScalar(0.9 + 0.22 * bump(px * 4, py * 4, pz * 4));
    part.add('leaf', blade(false), { colour: shade });
    if (detail < 2) part.add('leaf', blade(true), { colour: shade });
  }
}

/** Low walls round the beds, just where the definition says that nobody can pass. */
function kerb(part: Part, detail: Detail): void {
  const cap = (size: Point, round: number, placing: Placing) => {
    if (detail === 2) part.box('matte', size, placing, 9);
    else part.add('matte', rounded(size, round, 1), placing);
  };
  for (const { from, to, thick = motion.wall.thick, top = 0 } of motion.walls) {
    if (top !== 0.65) continue;
    const size: Point = [
      Math.abs(to[0] - from[0]) + thick,
      top - 0.12,
      Math.abs(to[1] - from[1]) + thick,
    ];
    const at: Point = [(from[0] + to[0]) / 2, (top - 0.12) / 2, (from[1] + to[1]) / 2];
    part.box(
      'matte',
      size,
      { at, colour: mottled('#bdb09a', '#a39783', 3) },
      pick(detail, 0.4, 0.9, 9),
    );
    cap([size[0] + 0.06, 0.12, size[2] + 0.06], 0.04, {
      at: [at[0], top - 0.06, at[2]],
      colour: '#ded5c2',
    });
  }
  for (const { from, to, top } of ISLANDS) {
    const [w, d] = [to[0] - from[0], to[1] - from[1]];
    const [x, z] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
    const isStream = top === 0.5;
    for (const [sx, sz, px, pz] of [
      [w, 0.2, x, from[1] + 0.1],
      [w, 0.2, x, to[1] - 0.1],
      [0.2, d - 0.4, from[0] + 0.1, z],
      [0.2, d - 0.4, to[0] - 0.1, z],
    ] as const) {
      part.box(
        'matte',
        [sx, top - 0.1, sz],
        { at: [px, (top - 0.1) / 2, pz], colour: mottled('#bdb09a', '#a39783', 3) },
        pick(detail, 0.4, 0.9, 9),
      );
      cap([sx + 0.04, 0.1, sz + 0.04], 0.035, {
        at: [px, top - 0.05, pz],
        colour: '#ded5c2',
      });
    }
    if (isStream)
      part.box('water', [w - 0.3, 0.04, d - 0.3], { at: [x, 0.36, z], colour: '#5cc4cf' }, 0.4);
    else
      ground(
        part,
        [from[0] + 0.1, from[1] + 0.1],
        [to[0] - 0.1, to[1] - 0.1],
        top - 0.12,
        mottled(EARTH, '#54402c', 3),
        0.4,
      );
  }
}

function beds(part: Part, detail: Detail): void {
  const reach = (z: number) => Math.sqrt(Math.max(0, (WIDE - 0.12) ** 2 - (z - MIDDLE) ** 2));
  const strip = (z0: number, z1: number, low: number, high?: number) => {
    for (const side of [-1, 1])
      part.add(
        'matte',
        sheet(pick(detail, 4, 2, 1), pick(detail, 6, 3, 2), (u, v): Point => {
          const z = z1 + (z0 - z1) * v;
          const out = Math.max(low, high ?? reach(z));
          const share = side > 0 ? u : 1 - u;
          const x = side * (low + (out - low) * share);
          return [x, SOIL + 0.05 * bump(x * 2, 0, z * 2), z];
        }),
        { colour: mottled(EARTH, '#54402c', 3) },
      );
  };
  strip(-9.6, -8, 0);
  for (const [from, to, out] of PATHS) strip(from, to, out);
  strip(4.6, 6.3, 0, 1.75);
  strip(4.6, 5.3, 4.25);
  // Planting, thick at the back and low at the front.
  const spots: Flat[] = [];
  const total = pick(detail, 420, 260, 64);
  for (let index = 0; index < total; index++) {
    const [a, r] = [index * 2.39996, Math.sqrt((index + 0.5) / total) * 7.55];
    const [x, z] = [Math.sin(a) * r, MIDDLE + Math.cos(a) * r];
    if (!isPath(x, z, 0.32) && !(Math.abs(x) < 1.7 && z < -7.9)) spots.push([x, z]);
  }
  const greens = ['#4f9440', '#6bab4c', '#3f8246', '#86b84e'];
  const petals = ['#f26a8d', '#ffb13d', '#b07cf0', '#ff7a4d', '#fdf4e0', '#4fb4e8'];
  spots.forEach(([x, z], index) => {
    const y = SOIL;
    const kind = index % 9;
    const green = greens[index % 4] as string;
    const roof = BASE + RISE * Math.sqrt(1 - Math.min(1, (Math.hypot(x, z - MIDDLE) / WIDE) ** 2));
    const isFront = z > 2;
    const isDeep = Math.hypot(x, z - MIDDLE) > 6.75;
    if (kind === 0 && !isFront && !isDeep && roof > 2.4)
      broadleaf(part, [x, y, z], Math.min(2.1, roof - 0.9), detail, green);
    else if (kind === 4 && !isDeep && roof > 2.9 && detail < 2)
      palm(part, [x, y, z], Math.min(1.9, roof - 1.7), 0.15, detail === 0 ? 1 : 2);
    else if (kind % 3 === 1) fern(part, [x, y, z], 0.62 + (index % 4) * 0.08, green, detail, 8);
    else if (detail < 2) {
      const colour = petals[(index * 5) % petals.length] as string;
      const count = pick(detail, 4, 3, 0);
      for (let flower = 0; flower < count; flower++) {
        const a = flower * 1.9 + index;
        const top: Point = [
          x + Math.sin(a) * 0.22,
          y + 0.42 + (flower % 3) * 0.16,
          z + Math.cos(a) * 0.22,
        ];
        bar(
          part,
          'leaf',
          [x + Math.sin(a) * 0.08, y, z + Math.cos(a) * 0.08],
          top,
          0.013,
          '#4f8a40',
          2,
        );
        bloom(
          part,
          top,
          0.13,
          colour,
          [0.55 * Math.cos(a), 0, -0.55 * Math.sin(a)],
          detail === 0 ? 1 : 2,
        );
      }
    }
  });
}

/** The great tree in the middle, whose boughs fill the top of the dome. */
function tree(part: Part, detail: Detail): void {
  const [cx, cz] = [0, -1.6];
  const y = 0.62;
  const trunks: readonly (readonly [readonly Point[], number, number])[] = [
    [
      [
        [0, 0, 0],
        [0.12, 0.9, 0.05],
        [-0.08, 1.8, -0.05],
        [0.1, 2.7, 0],
        [0, 3.6, 0],
      ],
      0.42,
      0.18,
    ],
    [
      [
        [0.02, 1.7, 0],
        [0.7, 2.4, 0.3],
        [1.3, 2.9, 0.4],
        [1.9, 3.3, 0.3],
      ],
      0.2,
      0.07,
    ],
    [
      [
        [-0.02, 1.9, 0],
        [-0.7, 2.5, 0.2],
        [-1.4, 2.9, 0.1],
        [-1.9, 3.4, -0.1],
      ],
      0.2,
      0.07,
    ],
    [
      [
        [0, 2.0, 0],
        [0.1, 2.6, -0.7],
        [-0.2, 3.1, -1.3],
        [0, 3.5, -1.7],
      ],
      0.17,
      0.06,
    ],
    [
      [
        [0, 2.2, 0],
        [-0.1, 2.8, 0.7],
        [0.2, 3.2, 1.2],
        [0.1, 3.6, 1.6],
      ],
      0.17,
      0.06,
    ],
  ];
  for (const [points, thick, thin] of trunks)
    part.add(
      'wood',
      tapered(
        points.map(([a, b, c]): Point => [cx + a, y + b, cz + c]),
        thick,
        thin,
        detail,
      ),
      { colour: mottled('#8a6a4c', '#6f523a', 3) },
    );
  for (let root = 0; root < pick(detail, 9, 7, 4); root++) {
    const a = root * 0.7 + 0.2;
    const far = 1.05 + (root % 3) * 0.2;
    part.add(
      'wood',
      tapered(
        [
          [cx + Math.sin(a) * 0.06, y + 1.0, cz + Math.cos(a) * 0.06],
          [cx + Math.sin(a) * 0.48, y + 0.35, cz + Math.cos(a) * 0.48],
          [cx + Math.sin(a) * far, y - 0.06, cz + Math.cos(a) * far],
        ],
        0.17,
        0.05,
        detail,
      ),
      { colour: '#7d5f44' },
    );
  }
  const clumps: readonly (readonly [number, number, number, number])[] = [
    [0, 4.1, 0, 1.15],
    [1.75, 3.55, 0.35, 0.85],
    [-1.8, 3.6, 0, 0.9],
    [0.05, 3.65, -1.6, 0.85],
    [0.1, 3.75, 1.5, 0.85],
    [1.1, 4.0, -0.95, 0.75],
    [-1.05, 4.0, 0.95, 0.75],
  ];
  for (const [x, up, z, r] of clumps) {
    const at: Point = [cx + x, y + up, cz + z];
    const clump = new SphereGeometry(1, pick(detail, 20, 12, 7), pick(detail, 13, 8, 5));
    clump.scale(r, r * 0.62, r);
    part.add('leaf', rumple(clump, at, pick(detail, 0.2, 0.18, 0.1), 5.2), {
      colour: (px, py, pz) =>
        new Color('#2f7440').lerp(
          new Color('#8cc257'),
          Math.min(1, Math.max(0, (py - at[1]) / r + 0.55 + 0.25 * bump(px * 4, py * 4, pz * 4))),
        ),
    });
    for (let flower = 0; flower < pick(detail, 9, 5, 0); flower++) {
      const [a, tilt] = [flower * 2.4 + x, 0.35 + (flower % 4) * 0.42];
      const normal: Point = [
        Math.sin(a) * Math.sin(tilt),
        Math.cos(tilt),
        Math.cos(a) * Math.sin(tilt),
      ];
      const face = flower % 3 === 2 ? -1 : 1;
      bloom(
        part,
        [
          at[0] + normal[0] * r * 1.02,
          at[1] + face * normal[1] * r * 0.64,
          at[2] + normal[2] * r * 1.02,
        ],
        0.15,
        flower % 2 ? '#ff9ac0' : '#fff0d8',
        face > 0
          ? [tilt * Math.cos(a), 0, -tilt * Math.sin(a)]
          : [Math.PI - tilt * Math.cos(a), 0, tilt * Math.sin(a)],
        2,
      );
    }
    if (detail < 2)
      for (let hang = 0; hang < 3; hang++) {
        const a = hang * 2.1 + z;
        vine(
          part,
          [at[0] + Math.sin(a) * r * 0.7, at[1] - r * 0.35, at[2] + Math.cos(a) * r * 0.7],
          0.8 + (hang % 3) * 0.22,
          detail,
        );
      }
  }
  for (let index = 0; index < pick(detail, 16, 10, 0); index++) {
    const a = index * 0.78;
    fern(
      part,
      [cx + Math.sin(a) * 1.55, 0.66, cz + Math.cos(a) * 1.25],
      0.55,
      index % 2 ? '#5ba145' : '#7ab84e',
      detail,
      7,
    );
  }
}

/** Rocks at the back, with water that falls to the stream. The stream runs under the bridge. */
function waterfall(part: Part, detail: Detail): void {
  const rocks: readonly (readonly [number, number, number, number, number, number])[] = [
    [-1.05, 0.3, -8.55, 0.75, 0.95, 0.6],
    [1.05, 0.3, -8.55, 0.75, 0.9, 0.6],
    [-0.75, 1.1, -8.75, 0.62, 0.8, 0.5],
    [0.78, 1.1, -8.75, 0.6, 0.75, 0.5],
    [0, 0.6, -8.95, 0.9, 1.3, 0.5],
    [-1.6, 0.3, -8.3, 0.45, 0.45, 0.4],
    [1.65, 0.3, -8.35, 0.45, 0.4, 0.4],
    [0, 1.9, -8.95, 0.55, 0.32, 0.32],
  ];
  for (const [index, [x, y, z, w, h, d]] of rocks.entries())
    boulder(part, [x, y, z], [w, h, d], index % 2 ? '#8f8a80' : '#a29b8e', detail);
  const fall = (wide: number, out: number, colour: string) =>
    part.add(
      'water',
      sheet(pick(detail, 6, 4, 2), pick(detail, 12, 7, 3), (u, v): Point => {
        const drop = 1 - v;
        const x = (u - 0.5) * wide * (0.75 + drop * 0.35);
        return [
          x,
          0.38 + 1.72 * (1 - drop ** 1.8),
          -8.42 + out + 0.62 * Math.sqrt(drop) + 0.03 * Math.sin(u * 17 + v * 3),
        ];
      }),
      { colour },
    );
  fall(1.15, 0, '#8fdce4');
  fall(0.5, 0.05, '#dff7f7');
  for (let foam = 0; foam < pick(detail, 14, 8, 0); foam++) {
    const a = foam * 2.4;
    part.add('matte', new SphereGeometry(0.09 + (foam % 3) * 0.03, 8, 6), {
      at: [Math.sin(a) * 0.55, 0.39, -7.72 + Math.cos(a) * 0.14],
      size: [1, 0.5, 1],
      colour: '#f4fbfb',
    });
  }
  // Water lilies on both pools.
  for (const [x, z] of [
    [-0.5, -6.6],
    [0.45, -6.95],
    [-0.35, -4.0],
    [0.4, -3.6],
  ] as const) {
    part.add(
      'leaf',
      new CylinderGeometry(0.2, 0.2, 0.02, pick(detail, 16, 10, 6), 1, false, 0.3, Math.PI * 1.85),
      { at: [x, 0.392, z], colour: '#5ba145' },
    );
    if (detail < 2) bloom(part, [x + 0.04, 0.4, z], 0.13, '#ffc2d8', [0, 0, 0], detail);
  }
}

/** A humpbacked bridge over the stream. Its deck is as steep as the floor in the definition. */
function bridge(part: Part, detail: Detail): void {
  const [z0, z1] = [-6, -4.65];
  const height = (x: number) => 0.1 + 0.4 * Math.min(1, Math.max(0, (2.3 - Math.abs(x)) / 1.2));
  const planks = pick(detail, 30, 16, 6);
  for (let plank = 0; plank < planks; plank++) {
    const x = -2.3 + ((plank + 0.5) * 4.6) / planks;
    part.box(
      'wood',
      [4.6 / planks - 0.012, 0.06, z1 - z0],
      {
        at: [x, height(x) - 0.03, (z0 + z1) / 2],
        turn: [0, 0, Math.abs(x) > 1.1 ? -Math.sign(x) * Math.atan(0.4 / 1.2) : 0],
        colour: '#b9855a',
        vary: 0.12,
      },
      0.7,
    );
  }
  for (const z of [z0, z1]) {
    const rail = (lift: number) =>
      Array.from({ length: 7 }, (_, step): Point => {
        const x = -1.7 + (step / 6) * 3.4;
        return [x, 0.5 + lift + 0.12 * Math.cos((x / 1.7) * 1.3), z];
      });
    part.add('gloss', tube(rail(0.75), 0.05, detail), { colour: '#c8484f' });
    part.add('gloss', tube(rail(0.36), 0.03, detail), { colour: '#c8484f' });
    for (let post = 0; post < pick(detail, 7, 5, 3); post++) {
      const x = -1.7 + (post / (pick(detail, 7, 5, 3) - 1)) * 3.4;
      bar(
        part,
        'gloss',
        [x, 0.2, z],
        [x, 1.25 + 0.12 * Math.cos((x / 1.7) * 1.3), z],
        0.045,
        '#c8484f',
        detail === 0 ? 1 : 2,
      );
    }
    for (const x of [-1.7, 1.7])
      part.add('gold', new SphereGeometry(0.085, 10, 7), { at: [x, 1.36, z], colour: GOLD });
    part.box('wood', [2.6, 0.2, 0.1], { at: [0, 0.36, z], colour: '#8a5a36' });
  }
}

/** A stand with slices of fruit, where butterflies come to feed. */
function feeder(part: Part, [x, z]: Flat, detail: Detail): void {
  bar(part, 'wood', [x, 0.6, z], [x, 1.35, z], 0.05, '#8a5a36', detail);
  part.add('wood', new CylinderGeometry(0.42, 0.36, 0.06, pick(detail, 24, 14, 8)), {
    at: [x, 1.37, z],
    colour: '#a8713f',
  });
  if (detail === 2) return;
  for (const [a, colour, rind] of [
    [0.3, '#ff9f3d', '#f07f1f'],
    [2.4, '#ff6b6b', '#5b9c4a'],
    [4.4, '#ffe27a', '#e8b83a'],
  ] as const) {
    const at: Point = [x + Math.sin(a) * 0.22, 1.43, z + Math.cos(a) * 0.22];
    part.add('gloss', new CylinderGeometry(0.13, 0.13, 0.05, 14), { at, colour: rind });
    part.add('gloss', new CylinderGeometry(0.11, 0.11, 0.056, 14), { at, colour });
  }
  for (const [a, colours] of [
    [0.3, PINK],
    [2.6, BLUE],
  ] as const) {
    const own = new Part();
    for (const side of [-1, 1] as const) {
      const flap = new Part();
      wing(flap, 0.2, side, colours, 2, 0.012);
      own.join(flap, { turn: [0, side * -0.9, 0] });
    }
    body(own, 0.2, 1, '#33262a');
    part.join(own, {
      at: [x + Math.sin(a) * 0.2, 1.62, z + Math.cos(a) * 0.2],
      turn: [-0.5, a, 0],
    });
  }
}

const BLUE = ['#1f2a4a', '#3f8ff0', '#7fd4ff', '#fff0b0'] as const;
const ORANGE = ['#3a2420', '#ff8a2a', '#ffc24a', '#fff0d0'] as const;
const PINK = ['#4a2348', '#f0609a', '#ffb0d0', '#fff0b0'] as const;

function porches(part: Part, detail: Detail): void {
  for (const middle of WAYS) {
    const [front, back] = [PORCH + 0.1, 4.5];
    for (const side of [-1, 1]) {
      const x = middle + side * 1.25;
      part.box(
        'wood',
        [0.16, 0.85, front - back],
        { at: [x, 0.43, (front + back) / 2], colour: '#58a894' },
        0.8,
      );
      part.box('gloss', [0.22, 0.08, front - back + 0.04], {
        at: [x, 0.88, (front + back) / 2],
        colour: WHITE,
      });
      part.box('gloss', [0.2, 0.12, front - back + 0.04], {
        at: [x, 2.45, (front + back) / 2],
        colour: WHITE,
      });
      for (let post = 0; post < 5; post++)
        part.box('gloss', [0.14, 1.6, 0.1], {
          at: [x, 1.66, back + 0.05 + (post * (front - back - 0.1)) / 4],
          colour: WHITE,
        });
      if (detail < 2)
        for (let post = 0; post < 4; post++) {
          const [a, b] = [post, post + 1].map(
            (step) => back + 0.05 + (step * (front - back - 0.1)) / 4,
          ) as Flat;
          bar(part, 'gloss', [x, 0.92, a], [x, 2.4, b], 0.02, WHITE, 2);
          bar(part, 'gloss', [x, 0.92, b], [x, 2.4, a], 0.02, WHITE, 2);
        }
    }
    // A round roof of coloured glass over each porch.
    const hoops = pick(detail, 5, 5, 3);
    const roof = (angle: number, z: number, out = 0): Point => [
      middle - Math.cos(angle) * (1.28 + out),
      2.48 + Math.sin(angle) * (0.95 + out),
      z,
    ];
    for (let hoop = 0; hoop < hoops; hoop++) {
      const z = back + (hoop * (front - back)) / (hoops - 1);
      part.add(
        'gloss',
        tube(
          Array.from({ length: 7 }, (_, step) => roof((step / 6) * Math.PI, z)),
          0.055,
          detail === 0 ? 1 : 2,
        ),
        { colour: WHITE },
      );
      if (hoop === hoops - 1) continue;
      for (let strip = 0; strip < 6; strip++)
        part.add(
          'glass',
          sheet(1, pick(detail, 3, 2, 1), (u, v) =>
            roof(
              ((strip + 0.04 + v * 0.92) / 6) * Math.PI,
              z + u * ((front - back) / (hoops - 1)),
              -0.02,
            ),
          ),
          { colour: ['#58c4b0', '#f4c95c', '#f08fb0'][(strip + hoop) % 3] as string },
        );
    }
    const bulbs = pick(detail, 11, 9, 5);
    for (let lamp = 0; lamp < bulbs; lamp++)
      bulb(part, roof(((lamp + 0.5) / bulbs) * Math.PI, front + 0.09, 0.03), 0.07, detail);
    // A small butterfly over the way in, and over the way out.
    const badge = new Part();
    for (const side of [-1, 1] as const)
      wing(badge, 0.52, side, middle < 0 ? BLUE : ORANGE, detail, 0.05);
    body(badge, 0.6, detail, '#33262a');
    part.join(badge, { at: [middle, 3.72, front + 0.12] });
  }
  part.add('gloss', rounded([3.1, 1.15, 0.16], 0.07, detail), {
    at: [0, 2.75, PORCH + 0.1],
    colour: '#2f7f70',
  });
  for (const y of [2.15, 3.35])
    part.box('gold', [3.2, 0.07, 0.22], { at: [0, y, PORCH + 0.1], colour: GOLD });
  lettering(
    part,
    'BUTTERFLY',
    { at: [0, 3.0, PORCH + 0.22], height: 0.4, colour: '#fff0c8', material: 'bulb' },
    detail,
  );
  lettering(
    part,
    'DOME',
    { at: [0, 2.47, PORCH + 0.22], height: 0.4, colour: '#fff0c8', material: 'bulb' },
    detail,
  );
  for (const x of [-1.45, 1.45])
    bar(
      part,
      'gloss',
      [x, 0, PORCH + 0.05],
      [x, 2.2, PORCH + 0.05],
      0.06,
      WHITE,
      detail === 0 ? 1 : 2,
    );
}

function garden(detail: Detail): Part {
  const part = new Part();
  // Paths of pale stone, laid as six-sided flags.
  for (const [from, to, out] of PATHS)
    ground(
      part,
      [-out, from],
      [out, to],
      0.085,
      detail === 2 ? '#d9cbb0' : '#9a8a70',
      pick(detail, 0.8, 1.6, 6),
    );
  for (const x of WAYS)
    ground(
      part,
      [x - 1.25, 4.6],
      [x + 1.25, PORCH],
      0.085,
      detail === 2 ? '#d9cbb0' : '#9a8a70',
      pick(detail, 0.8, 1.6, 6),
    );

  const flag = pick(detail, 0.31, 0.62, 9);
  const rows = detail === 2 ? 0 : Math.ceil(15.2 / (flag * 1.5));
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < 12.6 / (flag * 1.732); column++) {
      const x = -6.2 + (column + (row % 2) * 0.5) * flag * 1.732;
      const z = -8 + row * flag * 1.5;
      if (!isPath(x, z, 0.12) || z > PORCH - 0.2) continue;
      if (
        ISLANDS.some(
          ({ from, to }) =>
            x > from[0] + 0.1 && x < to[0] - 0.1 && z > from[1] + 0.1 && z < to[1] - 0.1,
        )
      )
        continue;
      if (Math.abs(x) < 2.2 && z > -5.9 && z < -4.75) continue;
      part.add('matte', new CylinderGeometry(flag * 0.96, flag * 0.96, 0.03, 6), {
        at: [x, 0.087, z],
        colour:
          (row * 3 + column * 5) % 11 === 0
            ? '#8fc4b4'
            : (row + column * 2) % 5 === 0
              ? '#e8c9a4'
              : '#d9cbb0',
        vary: 0.05,
      });
    }
  // Under the stream it is dark.
  part.box('water', [1.7, 0.04, 1.5], { at: [0, 0.2, -5.32], colour: '#3f9fae' });
  dome(part, detail);
  porches(part, detail);
  kerb(part, detail);
  beds(part, detail);
  tree(part, detail);
  waterfall(part, detail);
  bridge(part, detail);
  // The bed down the middle holds a feeding stand among tall flowers.
  feeder(part, [0, 1.6], detail);
  feeder(part, [0, 3.7], detail);
  const petals = ['#ff7a4d', '#b07cf0', '#f26a8d', '#ffb13d'];
  for (let index = 0; index < pick(detail, 20, 12, 0); index++) {
    const z = 0.95 + (index * 3.4) / pick(detail, 20, 12, 5);
    const x = index % 2 ? 0.42 : -0.42;
    const top: Point = [x * 1.1, 1.15 + (index % 4) * 0.13, z];
    bar(part, 'leaf', [x * 0.8, 0.65, z], top, 0.02, '#4f8a40', 2);
    bloom(
      part,
      top,
      0.2,
      petals[index % 4] as string,
      [0.3 * Math.sin(index), 0, x > 0 ? -0.7 : 0.7],
      detail === 0 ? 1 : 2,
    );
    if (index % 2 === 0) fern(part, [-x * 0.5, 0.66, z + 0.1], 0.42, '#6bab4c', detail, 6);
  }
  for (const side of [-1, 1]) {
    for (const [index, z] of [-3.0, -2.1, -1.2, -0.35].entries()) {
      if (index % 2) broadleaf(part, [side * 4.1, 0.66, z], 0.95, detail, '#4f9a4a');
      else fern(part, [side * 4.1, 0.66, z], 0.75, '#7ab84e', detail, 10);
      for (let flower = 0; flower < pick(detail, 5, 3, 0); flower++) {
        const a = flower * 1.4 + index;
        const top: Point = [
          side * 4.1 + Math.sin(a) * 0.3,
          1.2 + (flower % 3) * 0.2,
          z + 0.45 + Math.cos(a) * 0.25,
        ];
        bar(part, 'leaf', [side * 4.1, 0.65, z + 0.45], top, 0.018, '#4f8a40', 2);
        bloom(
          part,
          top,
          0.17,
          petals[(flower + index) % 4] as string,
          [0.6 * Math.cos(a), 0, -0.6 * Math.sin(a)],
          detail === 0 ? 1 : 2,
        );
      }
    }
    // Lanterns on the corners of the beds, and lamps on a string over the paths.
    for (const [x, z] of [
      [4.9, 2.4],
      [6.2, -5],
      [3.5, -8],
    ] as const) {
      part.add('gloss', new CylinderGeometry(0.1, 0.13, 0.12, 8), {
        at: [side * x, 0.71, z],
        colour: '#2f7f70',
      });
      part.add('bulb', new SphereGeometry(0.15, pick(detail, 12, 8, 5), pick(detail, 9, 6, 4)), {
        at: [side * x, 0.9, z],
        colour: '#ffe2a0',
      });
      part.add('gloss', new ConeGeometry(0.17, 0.14, 8), {
        at: [side * x, 1.08, z],
        colour: '#2f7f70',
      });
    }
    if (detail < 2)
      garland(
        part,
        [side * 1.9, 4.1, -1.3],
        onDome((side * Math.PI) / 2, 0.38, -0.1),
        pick(detail, 12, 7, 0),
        ['#ffe2a0', '#ffc2d8', '#bff4e4'],
        detail,
        0.35,
      );
  }
  // Outside: a lawn, tubs of flowers, and the fence.
  part.box(
    'leaf',
    [HALF[0] * 2, 0.07, HALF[1] + PORCH],
    { at: [0, 0.035, (PORCH - HALF[1]) / 2], colour: '#7dad52' },
    2,
  );
  forecourt(part, HALF, PORCH, WAYS, '#d9cbb0', '#b9855a', detail);
  for (const [x, z] of [
    [-6.2, 8.7],
    [6.2, 8.7],
    [0, 8.8],
    [-8.8, 8.7],
    [8.8, 8.7],
  ] as const) {
    part.add(
      'gloss',
      lathe(
        [
          [0.36, 0],
          [0.42, 0.1],
          [0.34, 0.18],
          [0.5, 0.5],
          [0.54, 0.58],
          [0.44, 0.58],
        ],
        pick(detail, 20, 12, 7),
      ),
      { at: [x, 0.08, z], colour: '#58a894' },
    );
    fern(part, [x, 0.6, z], 0.6, '#5ba145', detail, 9);
    for (let flower = 0; flower < pick(detail, 8, 5, 0); flower++) {
      const a = flower * 0.785;
      bloom(
        part,
        [x + Math.sin(a) * 0.36, 0.85 + (flower % 2) * 0.14, z + Math.cos(a) * 0.36],
        0.17,
        petals[flower % 4] as string,
        [0.7 * Math.cos(a), 0, -0.7 * Math.sin(a)],
        detail === 0 ? 1 : 2,
      );
    }
  }
  const runs: Flat[][] = [
    ...frontRuns(HALF[0], HALF[1], WAYS, 0.95),
    [HALF, [HALF[0], 5]],
    [
      [-HALF[0], HALF[1]],
      [-HALF[0], 5],
    ],
  ];
  railings(
    part,
    runs.map((run) => run.map(([x, z]): Point => [x, 0, z])),
    detail,
  );
  WAYS.forEach((x, index) => archway(part, [x, 0, HALF[1]], index === 0, detail));
  return part;
}

function build(detail: Detail): Parts {
  const flying = (['blue', 'orange', 'pink'] as const).flatMap((name) => {
    const colours = { blue: BLUE, orange: ORANGE, pink: PINK }[name];
    if (detail === 2)
      return [`flyer-${name}`, `wing-${name}-left`, `wing-${name}-right`].map(
        (part) => [part, new Part().join(speck(), { size: 0.05 })] as const,
      );
    const spread = (side: 1 | -1) =>
      make((part) => {
        // Laid flat, with the head towards -Z, which is the way that it flies.
        const own = new Part();
        wing(own, 0.36, side, colours, 1, 0.014);
        part.join(own, { turn: [-Math.PI / 2, 0, 0] });
      });
    return [
      [
        `flyer-${name}`,
        make((part) => {
          const own = new Part();
          body(own, 0.36, 1, '#33262a');
          part.join(own, { at: [1, 0, 0], turn: [-Math.PI / 2, 0, 0] });
        }),
      ],
      [`wing-${name}-left`, spread(-1)],
      [`wing-${name}-right`, spread(1)],
    ] as const;
  });
  return {
    static: garden(detail),
    ...Object.fromEntries(flying),
    giant: make((part) => {
      body(part, 2.1, detail, '#3a2c44');
      part.add('gold', new TorusGeometry(0.24, 0.05, 7, pick(detail, 20, 12, 8)), {
        at: [0, -0.12, 0],
        turn: [Math.PI / 2, 0, 0],
        colour: GOLD,
      });
      bar(part, 'gold', [0, -1.3, 0], [0, -0.4, 0], 0.09, GOLD, detail);
    }),
    'giant-left': make((part) =>
      wing(part, 2.5, -1, ['#33284a', '#3fa8e8', '#ff8fc0', '#ffd45e'], detail, 0.12),
    ),
    'giant-right': make((part) =>
      wing(part, 2.5, 1, ['#33284a', '#3fa8e8', '#ff8fc0', '#ffd45e'], detail, 0.12),
    ),
  };
}

export default { build, shading: 0.5 } satisfies ModelSource;
