import { TorusGeometry } from 'three';
import { Brush, HALF, TAU, circle, curved, upTo } from '../kit/brush.ts';
import type { Flat, Point } from '../kit/brush.ts';
import {
  crags,
  insideBrush,
  litActors,
  nameBoard,
  outerWalls,
  planOf,
  rooms,
  stars,
  station,
} from '../kit/dark.ts';
import { smooth } from '../kit/buildings.ts';
import { PAINT, barrel } from '../kit/fairground.ts';
import { pick } from '../kit/part.ts';
import type { Detail, ModelSource, Part, Parts } from '../kit/part.ts';
import { clump, sweep } from '../kit/plants.ts';
import { definitionFor, lightUp } from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { faceted } from '../kit/scenery.ts';
import { ball, blend, carve, egg, limb, mirrored } from '../kit/sculpt.ts';

const ride = definitionFor('deep-sea-dive', 'dark-ride');
const plan = planOf(ride);

const SEA = '#2f8fc0';
const DEEP = '#1d5f94';
const FOAM = '#eef9fb';
const SUB = '#f4b92e';
const CORAL = '#f0705a';
const PINK = '#e989b8';
const SAND = '#d9c08c';
const WHALE = '#4a7fae';

const LAMPS: readonly Lamp[] = [
  { at: [6.2, 3.8, 1.8], colour: '#8fe8ff', reach: 4.4, power: 1.1 },
  { at: [9.4, 3.6, 0.6], colour: '#ffd9a0', reach: 3.4, power: 0.6 },
  { at: [5.6, 3.4, -4], colour: '#7fe0d0', reach: 5, power: 1 },
  { at: [3.2, 1.2, -2.4], colour: '#ffd27a', reach: 2.6, power: 1 },
  { at: [0.4, 2.6, -2.6], colour: '#ff9ac0', reach: 4.2, power: 1.1 },
  { at: [0.4, 4.2, -6.4], colour: '#7fb8ff', reach: 4.6, power: 0.9 },
  { at: [8.8, 3, -6.4], colour: '#5fb8e8', reach: 4.6, power: 0.8 },
  { at: [-4.9, 2, -2.6], colour: '#c07bff', reach: 4, power: 1.2 },
  { at: [-7.6, 2.4, -3.2], colour: '#5fd0c0', reach: 3, power: 0.7 },
  { at: [-8, 2, 1.2], colour: '#ffb0d0', reach: 3.6, power: 1.2 },
  { at: [-9.8, 3.6, -6.8], colour: '#5f8fe0', reach: 3.6, power: 0.7 },
  { at: [-3.6, 3.4, 2.2], colour: '#8fe8ff', reach: 4, power: 0.7 },
];
const AMBIENT = '#7f9fc4';

/** A big friendly whale that faces +Z, about 2.6 m long. Its tail ends at z = -1.25. */
function whale(detail: Detail, cell = 0.075): Brush {
  const brush = new Brush(detail);
  brush.form(
    'gloss',
    carve(
      0.02,
      blend(
        0.16,
        egg([0, 0, 0.32], [0.52, 0.45, 0.88]),
        limb([0, -0.02, -0.2], [0, 0.04, -1.22], 0.38, 0.1),
        mirrored(limb([0.44, -0.18, 0.34], [0.92, -0.4, -0.04], 0.09, 0.045)),
        egg([0, 0.42, -0.42], [0.05, 0.13, 0.17]),
      ),
      // The mouth is a long smile on each side.
      mirrored(limb([0.52, -0.06, 0.42], [0.2, -0.1, 1.17], 0.025, 0.03)),
    ),
    [-1.05, -0.6, -1.36],
    [1.05, 0.62, 1.3],
    cell,
    (x, y, z) => {
      const belly = y < -0.1 - Math.max(0, -z - 0.2) * 0.1;
      if (!belly) return WHALE;
      return Math.abs(x) < 0.44 && z > -0.5 && Math.sin(x * 48) > 0.55 ? '#b9ccd6' : '#edf2ec';
    },
  );
  for (const side of [-1, 1]) {
    brush.ball('gloss', [side * 0.475, 0.045, 0.62], 0.052, '#ffffff');
    brush.ball('gloss', [side * 0.51, 0.045, 0.64], 0.032, '#141a26');
  }
  return brush;
}

/** The whale's tail, which hinges at the origin and reaches along -Z. */
function fluke(detail: Detail, cell = 0.06): Part {
  return new Brush(detail).form(
    'gloss',
    blend(
      0.08,
      limb([0, 0, 0.08], [0, 0, -0.14], 0.11, 0.08),
      mirrored(egg([0.26, 0.02, -0.3], [0.33, 0.045, 0.16])),
    ),
    [-0.66, -0.16, -0.54],
    [0.66, 0.18, 0.22],
    cell,
    WHALE,
  ).part;
}

/** A small fish that faces +Z. */
function fish(brush: Brush, at: Point, yaw: number, size: number, colour: string, band: string) {
  const own = brush.fresh();
  own.ball('gloss', [0, 0, 0], [0.075, 0.13, 0.2], (_x, _y, z) =>
    Math.abs(z - 0.03) < 0.045 ? band : colour,
  );
  const tail = curved(
    [
      [0, 0],
      [-0.14, 0.12],
      [-0.09, 0],
      [-0.14, -0.12],
    ],
    2,
  );
  own.cut('gloss', tail, 0.02, [0.01, 0, -0.17], colour, [0, -HALF, 0]);
  own.cone('gloss', [0, 0.14, -0.02], [0.03, 0.12], band, [-0.5, 0, 0]);
  for (const side of [-1, 1]) own.ball('gloss', [side * 0.06, 0.03, 0.13], 0.022, '#10141c');
  brush.put(own, at, yaw, size);
}

/** Blades of weed that sway up from the sand. */
function weed(brush: Brush, [x, y, z]: Point, high: number, colour: string, blades = 5): void {
  for (const blade of upTo(pick(brush.detail, blades, Math.ceil(blades / 2), 1))) {
    const angle = blade * 2.4 + x;
    const [dx, dz] = [Math.sin(angle) * 0.13, Math.cos(angle) * 0.13];
    const tall = high * (0.7 + ((blade * 3) % 4) * 0.12);
    const at = (v: number): Point => [
      x + dx + Math.sin(v * 5 + blade) * 0.09 * v,
      y + tall * v,
      z + dz + Math.cos(v * 4 + blade) * 0.06 * v,
    ];
    for (const flip of [false, true]) {
      brush.skin(
        'leaf',
        [1, 7],
        (u, v) => {
          const [px, py, pz] = at(v);
          const wide = 0.07 * (1 - v * 0.8) * (u - 0.5) * 2;
          return [px + Math.cos(angle) * wide, py, pz - Math.sin(angle) * wide];
        },
        colour,
        flip,
      );
    }
  }
}

/** Branching coral, tube coral or brain coral. */
function coral(
  brush: Brush,
  [x, y, z]: Point,
  size: number,
  kind: 0 | 1 | 2,
  colour: string,
): void {
  const near = pick(brush.detail, 1, 0.6, 0.4);
  if (kind === 0) {
    for (const branch of upTo(Math.ceil(6 * near))) {
      const angle = branch * 2.4;
      const lean = 0.18 + (branch % 3) * 0.16;
      const tip: Point = [
        x + Math.sin(angle) * lean * size * 1.7,
        y + size * (0.95 - (branch % 3) * 0.15),
        z + Math.cos(angle) * lean * size * 1.7,
      ];
      const fork: Point = [x + (tip[0] - x) * 0.45, y + size * 0.42, z + (tip[2] - z) * 0.45];
      brush.twig('matte', [[x, y, z], fork, tip], 0.055 * size, colour);
      brush.twig(
        'matte',
        [
          fork,
          [
            fork[0] + Math.cos(angle) * 0.2 * size,
            fork[1] + 0.32 * size,
            fork[2] - Math.sin(angle) * 0.2 * size,
          ],
        ],
        0.045 * size,
        colour,
      );
      brush.bead('matte', tip, 0.07 * size, '#ffd9c9');
    }
  } else if (kind === 1) {
    for (const pipe of upTo(Math.ceil(8 * near))) {
      const angle = pipe * 2.4;
      const out = 0.05 + pipe * 0.045;
      const high = size * (1 - pipe * 0.08);
      brush.turned(
        'matte',
        [x + Math.sin(angle) * out * size * 2, y, z + Math.cos(angle) * out * size * 2],
        [
          [0.075 * size, 0],
          [0.1 * size, high * 0.92],
          [0.125 * size, high],
          [0.085 * size, high * 0.99],
          [0.06 * size, high * 0.7],
        ],
        (_a, py) => (py > high * 0.95 ? '#fff0c9' : colour),
        [Math.cos(angle) * 0.14, 0, -Math.sin(angle) * 0.14],
      );
    }
  } else {
    brush.part.add(
      'matte',
      clump(
        [0.5 * size, 0.38 * size, 0.46 * size],
        pick(brush.detail, 22, 12, 6),
        pick(brush.detail, 14, 8, 4),
        0.1,
      ),
      {
        at: [x, y + 0.14 * size, z],
        colour: (px, py, pz) =>
          Math.sin(px * 34 + Math.sin(pz * 21) * 2.4 + py * 12) > 0 ? colour : '#f8c9d8',
      },
    );
  }
}

function starfish(brush: Brush, at: Point, turn: Point, size: number, colour: string): void {
  const shape = smooth(
    upTo(10).map((point): Flat => {
      const [angle, out] = [(point / 10) * TAU, point % 2 ? 0.4 : 1];
      return [Math.sin(angle) * out, Math.cos(angle) * out];
    }),
  );
  brush.cut('matte', shape, 0.18, at, colour, turn, size);
}

/** One arm of the octopus. It curls away from the origin along +Z. */
function tentacle(detail: Detail): Part {
  const brush = new Brush(detail);
  const path: Point[] = [
    [0, 0, 0],
    [0, 0.02, 0.45],
    [0.05, -0.22, 0.95],
    [0.12, -0.16, 1.4],
    [0.1, 0.2, 1.72],
    [-0.02, 0.5, 1.6],
    [-0.02, 0.46, 1.38],
  ];
  brush.part.add(
    'gloss',
    sweep({
      path,
      rows: pick(detail, 30, 14, 6),
      sides: pick(detail, 12, 7, 4),
      radius: (along) => 0.2 * (1 - along) ** 0.8 + 0.025,
    }),
    { colour: '#e0567c' },
  );
  for (const cup of upTo(pick(detail, 9, 5, 0))) {
    const share = cup / 9;
    brush.ball(
      'gloss',
      [
        0.03 + share * 0.08,
        0.02 - share * 0.22 + (share > 0.6 ? (share - 0.6) * 0.5 : 0) - 0.15 * (1 - share),
        0.3 + share * 1.15,
      ],
      [0.07 - share * 0.03, 0.035, 0.07 - share * 0.03],
      '#ffd0dc',
    );
  }
  return brush.part;
}

function octopus(detail: Detail): Part {
  const brush = new Brush(detail);
  brush.form(
    'gloss',
    blend(
      0.2,
      egg([0, 1.75, -0.12], [0.86, 0.95, 0.82]),
      egg([0, 0.75, 0], [0.62, 0.5, 0.58]),
      mirrored(ball([0.36, 1.12, 0.5], 0.2)),
    ),
    [-1.05, 0.15, -1.1],
    [1.05, 2.8, 0.95],
    0.095,
    (x, y, z) => {
      const spot = Math.sin(x * 5.3 + 1) * Math.sin(y * 4.7) * Math.sin(z * 5.1 + 2);
      return y > 1.6 && spot > 0.32 ? '#f58aa4' : '#e0567c';
    },
  );
  for (const side of [-1, 1]) {
    brush.ball('gloss', [side * 0.37, 1.16, 0.6], [0.19, 0.2, 0.14], '#fdfaf0');
    brush.ball('gloss', [side * 0.35, 1.14, 0.7], [0.1, 0.13, 0.07], '#1b1530');
    brush.ball('gloss', [side * 0.32, 1.2, 0.765], 0.03, '#ffffff');
    brush.ball('gloss', [side * 0.52, 0.9, 0.52], [0.1, 0.06, 0.05], '#ff9fb4', [0, side * 0.6, 0]);
  }
  brush.hose(
    'matte',
    [
      [-0.17, 0.86, 0.6],
      [-0.08, 0.79, 0.645],
      [0.08, 0.79, 0.645],
      [0.17, 0.86, 0.6],
    ],
    0.022,
    '#7a1f3c',
  );
  // A sailor's hat that it found somewhere.
  brush.can('cloth', [0.28, 2.66, -0.1], [0.4, 0.34, 0.24], '#f8f6ee', [0, 0, -0.3]);
  brush.can('cloth', [0.25, 2.56, -0.1], [0.355, 0.35, 0.1], PAINT.navy, [0, 0, -0.3]);
  return brush.part;
}

/** A submarine for four, open at the top, that faces -Z. */
function submarine(detail: Detail): Part {
  const brush = new Brush(detail);
  const section = (v: number) => {
    const z = -1.08 + v * 2.16;
    const nose = Math.max(0, -z - 0.45) / 0.63;
    const tail = Math.max(0, z - 0.55) / 0.53;
    const size = Math.sqrt(Math.max(0, 1 - Math.max(nose, tail) ** 2.3));
    return { z, size };
  };
  for (const [grow, colour, flip] of [
    [0, SUB, false],
    [-0.05, '#2d6f8c', true],
  ] as const) {
    brush.skin(
      'gloss',
      [20, 18],
      (u, v) => {
        const { z, size } = section(v);
        const angle = (u - 0.5) * Math.PI * 1.14;
        const out = (0.68 + grow) * size;
        const lift = grow === 0 ? 0 : 0.05;
        return [
          Math.sin(angle) * out,
          Math.max(0.07 + lift, 0.66 - Math.cos(angle) * (0.56 + grow) * size),
          z * (1 + grow * 0.6),
        ];
      },
      (_x, y) => (grow === 0 && y < 0.3 ? '#d9523a' : colour),
      flip,
    );
  }
  // Nose and tail are closed over by curved decks, with a rim all the way round.
  const rim = (from: number, to: number): Point[] =>
    upTo(9).map((step) => {
      const { z, size } = section(from + ((to - from) * step) / 8);
      return [Math.sin(1.79) * 0.68 * size, 0.79 + (1 - size) * -0.1, z];
    });
  for (const side of [-1, 1] as const) {
    brush.hose(
      'gold',
      rim(0.02, 0.98).map(([x, y, z]): Point => [x * side, y, z]),
      0.035,
      PAINT.brass,
    );
  }
  for (const [from, to, high] of [
    [0, 0.2, 0.18],
    [0.8, 1, 0.26],
  ] as const) {
    brush.skin(
      'gloss',
      [14, 6],
      (u, v) => {
        const { z, size } = section(from + (to - from) * v);
        const angle = (u - 0.5) * 2 * 1.79;
        const across = Math.sin(angle * 0.5) / Math.sin(0.895);
        return [across * 0.665 * size, 0.78 + (1 - across * across) * high * size, z];
      },
      SUB,
      true,
    );
  }
  // A little conning tower behind the back seats, with a periscope that looks ahead.
  brush.box('gloss', [0, 1.02, 0.76], [0.62, 0.52, 0.2], SUB, [0.08, 0, 0], 0, 0.09);
  brush.can('gloss', [0, 1.3, 0.78], [0.2, 0.24, 0.12], '#d9523a');
  brush.hose(
    'gold',
    [
      [0.12, 1.32, 0.8],
      [0.12, 1.72, 0.8],
      [0.12, 1.82, 0.72],
      [0.12, 1.82, 0.6],
    ],
    0.035,
    PAINT.brass,
  );
  brush.can('bulb', [0.12, 1.82, 0.58], [0.05, 0.05, 0.03], '#fff0b0', [HALF, 0, 0]);
  for (const side of [-1, 1]) {
    for (const z of [-0.45, 0.08, 0.58]) {
      brush.can('bulb', [side * 0.66, 0.56, z], [0.11, 0.11, 0.05], '#bfefff', [0, 0, HALF]);
      brush.hoop('gold', [side * 0.685, 0.56, z], [0.12, 0.026], PAINT.brass, [0, HALF, 0]);
    }
    brush.box('gloss', [side * 0.62, 0.42, 0.86], [0.42, 0.05, 0.24], '#d9523a', [
      0,
      side * -0.25,
      side * 0.25,
    ]);
    brush.ball('bulb', [side * 0.26, 0.56, -0.98], 0.08, '#ffe9a0');
    brush.hoop('gold', [side * 0.26, 0.56, -1], [0.085, 0.02], PAINT.brass);
  }
  brush.box('gloss', [0, 1.06, 0.98], [0.05, 0.42, 0.26], '#d9523a', [0.3, 0, 0]);
  for (const blade of upTo(4)) {
    const angle = (blade / 4) * TAU + 0.4;
    brush.ball(
      'gold',
      [Math.sin(angle) * 0.14, 0.56 + Math.cos(angle) * 0.14, 1.14],
      [0.06, 0.13, 0.02],
      PAINT.brass,
      [0, 0.5, -angle],
    );
  }
  for (const z of [-0.4, 0.38]) {
    brush.box('cloth', [0, 0.52, z], [1.12, 0.16, 0.44], '#d9523a');
    brush.box('cloth', [0, 0.8, z + 0.26], [1.02, 0.44, 0.09], '#d9523a', [0.1, 0, 0]);
  }
  brush.rod('metal', [-0.62, 0.86, -0.68], [0.62, 0.86, -0.68], 0.024, PAINT.steel);
  brush.rod('metal', [-0.6, 0.88, 0.02], [0.6, 0.88, 0.02], 0.02, PAINT.steel);
  return brush.part;
}

/** A crest of water along the top of a wall. Its foot is at y = 0, and it faces +Z. */
function surf(brush: Brush, long: number, high: number, colour: string, start: number): void {
  const waves = Math.round(long / 2.2);
  const points: Flat[] = upTo(9).map((step): Flat => [(step / 8 - 0.5) * long, 0]);
  for (const wave of upTo(waves)) {
    const right = long / 2 - (wave / waves) * long;
    const wide = long / waves;
    // Every wave climbs slowly from the right and curls over at its left.
    points.push(
      [right, high * 0.5],
      [right - wide * 0.4, high * (0.72 + 0.1 * Math.sin(wave * 2 + start))],
      [right - wide * 0.72, high],
      [right - wide * 0.98, high * 0.86],
      [right - wide * 0.86, high * 0.72],
      [right - wide * 0.74, high * 0.62],
    );
  }
  brush.cut('gloss', curved(points, pick(brush.detail, 3, 2, 1)), 0.22, [0, 0, 0], colour);
}

function outside(detail: Detail): Part {
  const brush = new Brush(detail);
  const { part } = brush;
  const { side, front, back, doors, half } = plan;
  station(part, ride, plan, { ground: '#7fa9b4', boards: '#a98a62' }, detail);
  const wallColour = (x: number, y: number) => {
    const wave = Math.sin(x * 0.8) * 0.25 + Math.sin(x * 2.1 + 1) * 0.1;
    return y + wave > 3.3 ? '#8fd0e4' : y + wave > 1.6 ? '#5cb0d6' : SEA;
  };
  outerWalls(
    part,
    plan,
    { high: 5.2, material: 'gloss', colour: (x, y) => wallColour(x, y) },
    detail,
  );
  part.box('matte', [side * 2, 0.14, front - back], {
    at: [0, 5.12, (front + back) / 2],
    colour: '#5fa9c4',
  });
  // Bands of foam round the walls, and rows of surf along the top.
  const walls: [Point, number, number][] = [
    [[0, 0, front], 0, side * 2],
    [[0, 0, back], Math.PI, side * 2],
    [[side, 0, (front + back) / 2], HALF, front - back],
    [[-side, 0, (front + back) / 2], -HALF, front - back],
  ];
  walls.forEach(([at, yaw, long], face) => {
    const crest = brush.fresh();
    surf(crest, long + 0.3, 1.5, DEEP, face);
    const near = brush.fresh();
    surf(near, long + 0.5, 1.05, SEA, face + 2);
    const both = brush.fresh();
    both.put(crest, [0, 4.75, -0.06]);
    both.put(near, [0.7, 4.55, 0.2]);
    if (detail < 2) {
      const foam = brush.fresh();
      surf(foam, long + 0.4, 1.2, FOAM, face + 1);
      both.put(foam, [0.3, 4.66, 0.07]);
    }
    if (face > 0) {
      both.box('gloss', [0, 0.35, 0.08], [long, 0.7, 0.2], '#b39a72');
      for (const window of upTo(Math.round(long / 4))) {
        const x = ((window + 0.5) / Math.round(long / 4) - 0.5) * long;
        porthole(both, [x, 2.4, 0.05], 0.72);
      }
    }
    brush.put(both, at, yaw);
  });

  // Rock and coral climb the front, round the doors of the track.
  const stone = (at: Point, size: Point, shade: number) =>
    part.add(
      'matte',
      faceted(clump([1, 1, 1], pick(detail, 11, 7, 5), pick(detail, 8, 5, 4), 0.2)),
      {
        at,
        size,
        turn: [0, at[0] * 1.3, 0],
        colour: ['#8d7f8f', '#a08e93', '#7a7488'][shade % 3] as string,
        vary: 0.08,
      },
    );
  for (const x of doors) {
    for (const edge of [-1, 1]) {
      for (const [dy, dx, size] of [
        [0.45, 1.62, 0.68],
        [1.35, 1.55, 0.56],
        [2.2, 1.46, 0.52],
        [2.95, 1.08, 0.5],
      ] as const) {
        stone(
          [x + edge * dx, dy, front + 0.16],
          [size, size * 0.95, size * 0.72],
          Math.round(dy * 3 + edge),
        );
      }
      coral(brush, [x + edge * 1.72, 1.0, front + 0.6], 0.62, 1, edge > 0 ? PINK : '#f5a04a');
    }
    stone([x, 3.42, front + 0.2], [0.75, 0.5, 0.3], 1);
    starfish(brush, [x, 3.45, front + 0.6], [-0.15, 0, 0.3], 0.34, '#f08a3c');
    coral(brush, [x - 0.62, 3.6, front + 0.3], 0.8, 0, CORAL);
    coral(brush, [x + 0.65, 3.62, front + 0.3], 0.6, 2, PINK);
  }
  for (const x of [-5.4, -2.7, 0, 2.7, 5.4]) porthole(brush, [x, 1.75, front + 0.03], 0.66);
  for (const [index, x] of [-6.9, -4.05, -1.35, 1.35, 4.05, 6.9].entries()) {
    weed(
      brush,
      [x, 0.08, front + 0.3],
      1.5 + (index % 2) * 0.5,
      index % 2 ? '#3f9a6a' : '#5fb04a',
      4,
    );
  }

  nameBoard(brush, [0, 4.05, front + 0.36], 'DEEP SEA DIVE', 0.82, {
    board: '#123a5e',
    letters: '#fff3c4',
  });
  for (const end of [-1, 1]) {
    // Two scallop shells hold up the ends of the board.
    const shell = brush.fresh();
    scallop(shell, 0.95, '#f6a8b8', '#fbe2dc');
    brush.part.join(shell.part, { at: [end * 5.35, 3.55, front + 0.5], turn: [HALF - 0.1, 0, 0] });
  }

  // The whale leaps out of the roof in a ring of spray.
  const leap = brush.fresh();
  leap.part.join(whale(detail, pick(detail, 0.075, 0.085, 0.1)).part, {
    at: [0, 0.75, 0],
    turn: [-0.62, 0, 0],
  });
  brush.put(leap, [-0.4, 5.1, -2.6], 0.5, 3.5);
  brush.part.join(fluke(detail), { at: [-3.5, 6.2, -7], turn: [1.25, 0.5, 0], size: 3.3 });
  brush.part.add(
    'gloss',
    sweep({
      path: [
        [-3.35, 6.6, -6.75],
        [-3.1, 5.8, -6.3],
        [-2.8, 5, -5.8],
      ],
      rows: 5,
      sides: pick(detail, 14, 8, 5),
      radius: (along) => 0.3 + along * 0.35,
    }),
    { colour: WHALE },
  );
  const splash = (x: number, z: number, radius: number, size: number, count: number) => {
    for (const [index, [dx, , dz]] of circle(
      pick(detail, Math.round(count * 0.8), Math.ceil(count / 2), 5),
      radius,
    ).entries()) {
      const lift = (index % 3) * 0.16;
      brush.part.add(
        'gloss',
        clump([1, 0.6, 1], pick(detail, 10, 7, 5), pick(detail, 7, 5, 4), 0.16),
        {
          at: [x + dx, 5.55 + lift, z + dz],
          size: size * (0.75 + ((index * 5) % 4) * 0.16),
          colour: index % 3 === 0 ? '#bfe6f0' : FOAM,
        },
      );
      if (index % 2 || detail === 2) continue;
      // Drops thrown outwards, each on a stalk of spray.
      const out = 1.32;
      brush.hose(
        'gloss',
        [
          [x + dx, 5.4, z + dz],
          [x + dx * 1.15, 6.5 + lift * 2, z + dz * 1.15],
          [x + dx * out, 6.9 + lift * 2, z + dz * out],
        ],
        size * 0.13,
        '#d9f2f6',
      );
      brush.ball('gloss', [x + dx * out, 6.95 + lift * 2, z + dz * out], size * 0.24, FOAM);
    }
  };
  splash(0.1, -1.7, 2.2, 0.95, 20);
  splash(-3, -6.2, 0.95, 0.5, 10);
  part.box(
    'water',
    [side * 2 - 0.5, 0.06, front - back - 0.5],
    {
      at: [0, 5.24, (front + back) / 2],
      colour: '#3f9fc8',
    },
    1.4,
  );
  // Its spout, falling back on every side.
  const spout: Point = [0.62, 10.15, -0.7];
  for (const [index, [dx, , dz]] of circle(pick(detail, 9, 6, 4), 1).entries()) {
    const high = 1.35 + (index % 2) * 0.35;
    brush.hose(
      'gloss',
      [
        spout,
        [spout[0] + dx * 0.12, spout[1] + high * 0.75, spout[2] + dz * 0.12],
        [spout[0] + dx * 0.5, spout[1] + high, spout[2] + dz * 0.5],
        [spout[0] + dx * 0.9, spout[1] + high * 0.62, spout[2] + dz * 0.9],
      ],
      0.085,
      '#c9ecf4',
    );
    brush.ball(
      'gloss',
      [spout[0] + dx * 0.93, spout[1] + high * 0.55, spout[2] + dz * 0.93],
      0.13,
      FOAM,
    );
  }

  // Sand, shells, a chest and a diver's helmet beside the station.
  for (const [x, turn] of [
    [-half[0] + 2, 1],
    [half[0] - 2, -1],
  ] as const) {
    part.add(
      'matte',
      clump([1.7, 0.34, 1.05], pick(detail, 20, 12, 7), pick(detail, 9, 6, 4), 0.08),
      {
        at: [x, 0.05, half[1] - 1.5],
        colour: SAND,
      },
    );
    coral(brush, [x - 0.9, 0.25, half[1] - 1.8], 0.9, 0, CORAL);
    coral(brush, [x + 1.05, 0.2, half[1] - 1.7], 0.8, 1, turn > 0 ? '#f5a04a' : PINK);
    weed(brush, [x - 0.2, 0.3, half[1] - 2.2], 1.3, '#5fb04a');
    starfish(brush, [x + 0.35, 0.36, half[1] - 1.0], [-1.2, 0, 0.4], 0.24, '#f08a3c');
  }
  helmet(brush, [half[0] - 2.1, 0.32, half[1] - 1.5], 0.62);
  barrel(part, [-half[0] + 2.1, 0.28, half[1] - 1.45], 0.95, detail);
  return part;
}

function porthole(brush: Brush, [x, y, z]: Point, radius: number): void {
  brush.can('gloss', [x, y, z], [radius * 1.18, radius * 1.18, 0.16], '#b98a3c', [HALF, 0, 0]);
  brush.can('bulb', [x, y, z + 0.03], [radius * 0.94, radius * 0.94, 0.16], '#8fe0f8', [
    HALF,
    0,
    0,
  ]);
  brush.part.add(
    'gold',
    new TorusGeometry(
      radius,
      radius * 0.11,
      pick(brush.detail, 6, 4, 3),
      pick(brush.detail, 32, 18, 8),
    ),
    { at: [x, y, z + 0.1], colour: PAINT.brass },
  );
  // A fish swims past the light.
  const swimmer = curved(
    [
      [-0.5, 0],
      [-0.2, 0.2],
      [0.2, 0.14],
      [0.55, 0.26],
      [0.44, 0],
      [0.55, -0.26],
      [0.2, -0.14],
      [-0.2, -0.2],
    ],
    2,
  );
  const isLeft = Math.round(x * 3) % 2 === 0;
  if (brush.isNear) {
    brush.cut(
      'gloss',
      swimmer,
      0.02,
      [x, y + 0.04, z + 0.12],
      isLeft ? CORAL : '#2f7fc0',
      [0, isLeft ? 0 : Math.PI, 0],
      radius,
    );
  }
  if (brush.detail > 0) return;
  for (const [dx, dy] of circle(8, radius * 1.02).map(([a, , b]) => [a, b] as const)) {
    brush.can('gold', [x + dx, y + dy, z + 0.17], [0.03, 0.05, 0.05], PAINT.gold, [HALF, 0, 0], 7);
  }
}

/** Half of a scallop, lying open side down with its hinge at the origin. It reaches along +Z. */
function scallop(
  brush: Brush,
  size: number,
  colour: string,
  rib: string,
  under = colour,
  isLit = false,
): void {
  const at =
    (drop: number) =>
    (u: number, v: number): Point => {
      const angle = (u - 0.5) * 2.5;
      const edge = 1 + 0.045 * Math.cos(u * TAU * 9);
      const out = v * size * edge * (1 - 0.1 * Math.abs(angle) ** 2 * 0.4);
      const ridge = 1 + 0.12 * Math.cos(u * TAU * 9) * v;
      return [
        Math.sin(angle) * out,
        Math.sin(Math.min(1, 0.12 + v * 0.88) * Math.PI) * size * 0.3 * ridge - drop,
        Math.cos(angle) * out + 0.02,
      ];
    };
  const stripes = (u: number) => (Math.cos(u * TAU * 9) > 0.2 ? rib : colour);
  const paint = (x: number, _y: number, z: number) => stripes(Math.atan2(x, z - 0.02) / 2.5 + 0.5);
  brush.skin('gloss', [54, 9], at(0), paint, true);
  brush.skin(isLit ? 'glow' : 'gloss', [54, 9], at(0.05), under);
}

function helmet(brush: Brush, [x, y, z]: Point, size: number): void {
  const own = brush.fresh();
  own.turned(
    'gold',
    [0, 0, 0],
    [
      [0.95, 0],
      [0.98, 0.12],
      [0.72, 0.34],
      [0.62, 0.42],
      [0.74, 0.7],
      [0.78, 1.05],
      [0.64, 1.45],
      [0.34, 1.7],
      [0, 1.76],
    ],
    '#b8793a',
  );
  for (const turn of [0, -HALF * 0.95, HALF * 0.95]) {
    const at: Point = [Math.sin(turn) * 0.74, 1.02, Math.cos(turn) * 0.74];
    own.can('glass', at, [0.32, 0.32, 0.12], '#2f5a66', [HALF, 0, -turn]);
    own.hoop('gold', [at[0] * 1.09, 1.02, at[2] * 1.09], [0.34, 0.06], PAINT.brass, [0, turn, 0]);
  }
  for (const bolt of circle(10, 0.86, 0.24)) own.ball('gold', bolt, 0.055, PAINT.gold);
  brush.put(own, [x, y, z], 0.35, size);
}

function inside(detail: Detail): Part {
  const brush = insideBrush(detail);
  const { part } = brush;
  const water = (_x: number, y: number) =>
    y > 3.4 ? '#4fb0cc' : y > 2 ? '#3a8fb8' : y > 0.9 ? '#2f74a4' : '#2a5f8c';
  rooms(
    part,
    ride,
    {
      floor: { material: 'matte', colour: SAND },
      ceiling: {
        material: 'matte',
        colour: (x: number, _y: number, z: number) =>
          Math.sin(x * 1.9 + Math.sin(z * 1.4) * 1.6) > 0.35 ? '#8fdcec' : '#4aa6c8',
      },
      walls: { material: 'matte', colour: water },
      bed: '#8a7650',
    },
    detail,
  );
  // Uneven rock stands along the foot of every wall.
  const rock = (_x: number, y: number) => (y > 1.2 ? '#7f8fae' : '#6b7596');
  crags(brush, [11.25, 3.2], [11.25, -8.3], [0, 1.5], 0.5, rock, 1, true);
  crags(brush, [11.2, -8.35], [-11.2, -8.35], [0, 1.3], 0.5, rock, 1, true);
  crags(brush, [-11.25, -8.3], [-11.25, 3.2], [0, 1.6], 0.5, rock, 1, true);
  crags(brush, [-1.3, 3.25], [8.5, 3.25], [0, 0.9], 0.35, rock, -1, true);
  crags(brush, [-6.2, -5.1], [-6.2, 3.3], [0, 1.2], 0.35, rock, -1, true);
  crags(brush, [-6.4, -5.1], [-6.4, -1.4], [0, 4.8], 0.45, rock, 1, true);
  crags(brush, [-6.4, -1.2], [-6.4, 3.3], [0, 1.3], 0.35, rock, 1, true);

  // The reef.
  for (const [x, z, size, kind, colour] of [
    [7.9, 2.5, 0.9, 0, CORAL],
    [7.1, 2.9, 1.1, 1, '#f5a04a'],
    [6.3, 2.4, 0.95, 2, PINK],
    [5.6, 2.9, 1.2, 0, '#a86ad8'],
    [4.9, 2.4, 0.8, 1, '#ffd24a'],
    [4.0, 2.7, 1, 2, '#7fd0a0'],
    [3.0, 2.8, 1.1, 0, CORAL],
    [2.1, 2.5, 0.8, 1, PINK],
    [0.9, 2.8, 1, 0, '#f5a04a'],
    [-0.4, 2.7, 0.9, 2, '#a86ad8'],
    [10.6, -3.2, 1, 0, '#f5a04a'],
    [10.3, -5.6, 1.1, 2, CORAL],
    [-5.2, 2.6, 1, 1, '#7fd0ff'],
    [-3.9, 2.8, 0.9, 0, PINK],
    [-2.2, 2.6, 1.0, 2, '#7fd0a0'],
  ] as const) {
    coral(brush, [x, 0.02, z], size, kind, colour);
  }
  for (const [index, [x, z]] of (
    [
      [6.8, 3],
      [4.4, 3],
      [2.6, 3],
      [9.6, -1.9],
      [10.6, -1.7],
      [7.6, -7.6],
      [3.6, -7.8],
      [-1.2, -7.8],
      [2.4, -5.9],
      [-1.0, -3.6],
      [-5.9, -4.7],
      [-5.9, -1.7],
      [-5.8, 0.6],
      [-8.4, 2.9],
      [-10.7, -7.7],
      [-6.8, -7.9],
    ] as const
  ).entries()) {
    weed(brush, [x, 0, z], 1.5 + (index % 3) * 0.6, index % 2 ? '#3fa06a' : '#6fb84a', 6);
  }

  wreck(brush);

  // The octopus sits in a ring of stones, with its collection of bottles and plates.
  for (const [index, [dx, , dz]] of circle(9, 2.25, 0, 0.3).entries()) {
    if (Math.abs(dx) < 0.9 && dz > 0) continue;
    part.add('matte', faceted(clump([1, 0.7, 1], pick(detail, 9, 7, 5), 6, 0.2)), {
      at: [0.4 + dx, 0.1, -4.6 + dz],
      size: 0.32 + (index % 3) * 0.1,
      colour: '#7f86a8',
      vary: 0.1,
    });
  }
  for (const [x, z, colour] of [
    [1.7, -2.6, '#6fc48a'],
    [1.95, -2.85, '#f0c04a'],
    [-0.9, -2.5, '#e0725a'],
  ] as const) {
    brush.turned(
      'gloss',
      [x, 0.03, z],
      [
        [0.1, 0],
        [0.12, 0.26],
        [0.045, 0.38],
        [0.05, 0.5],
        [0, 0.5],
      ],
      colour,
    );
  }

  // Glowing things light the garden and the trench.
  for (const index of upTo(16)) {
    const [x, z] = [-4.3 - ((index * 0.61) % 1.7), -4.9 + index * 0.5];
    const high = 0.22 + (index % 4) * 0.13;
    brush.rod('matte', [x, 0, z], [x, high, z], 0.025, '#7fc4d8');
    brush.ball('glow', [x, high, z], 0.07 + (index % 3) * 0.015, index % 2 ? '#9affea' : '#d6a0ff');
  }
  for (const index of upTo(12)) {
    const [y, z] = [0.5 + ((index * 0.618) % 1) * 3.4, -4.9 + index * 0.3];
    brush.ball('glow', [-6.92, y, z], 0.045, index % 2 ? '#6fffd0' : '#6fc4ff');
  }
  // Sparks of plankton and a bank of coral fill the darkest corner.
  stars(brush, [-11, 0.8, -8.2], [-6, 4.4, -8.2], 60, ['#9affea', '#bfefff', '#d6a0ff'], 0.03);
  stars(
    brush,
    [-11.15, 0.8, -8.2],
    [-11.15, 4.4, 2.8],
    90,
    ['#9affea', '#bfefff', '#d6a0ff'],
    0.03,
  );
  for (const [x, z, size, kind, colour] of [
    [-10.9, -7.9, 1.5, 1, '#c07bff'],
    [-10.1, -8.05, 0.8, 0, '#ff8ac0'],
    [-10.95, -7, 0.7, 2, '#5fd0c0'],
    [-8.6, -8, 1.1, 0, '#5fd0ff'],
    [-7.5, -7.95, 0.8, 1, '#ff8ac0'],
    [-7.4, -5.3, 1.2, 0, '#c07bff'],
    [-8.1, -5, 0.8, 2, '#ff8ac0'],
  ] as const) {
    coral(brush, [x, 0.02, z], size, kind, colour);
  }
  scallopBed(brush);
  return lightUp(part, LAMPS, AMBIENT);
}

/** The lower half of the giant clam, with the soft lining that the pearl lies on. */
function scallopBed(brush: Brush): void {
  const own = brush.fresh();
  scallop(own, 1.25, '#c987b0', '#efc4d8', '#f6dfe8');
  brush.part.join(own.part, { at: [-6.95, 0.42, 1.2], turn: [Math.PI, HALF, 0] });
  brush.ball('cloth', [-7.55, 0.38, 1.2], [0.52, 0.13, 0.62], '#f3b3c8');
  for (const [x, z, size] of [
    [-8.2, 2.5, 0.8],
    [-8.1, -0.3, 0.7],
  ] as const) {
    coral(brush, [x, 0.02, z], size, 0, '#f5a04a');
  }
  starfish(brush, [-8.2, 0.1, 0.6], [-HALF, 0, 0.2], 0.22, '#f08a3c');
}

/** Half of an old ship, lying on its side, with a hole in it and a chest that fell out. */
function wreck(brush: Brush): void {
  const { detail } = brush;
  const own = brush.fresh();
  const hull = (v: number) => 1.15 * Math.sin(Math.min(1, 0.32 + v * 0.75) * HALF) ** 0.8;
  const planksUp = 10;
  // Planks run from end to end. Some have gone, and show the ribs.
  for (const row of upTo(planksUp)) {
    for (const piece of upTo(4)) {
      if ((row === 1 || row === 2) && piece === 2) continue;
      if ((row === 0 && piece === 3) || (row > 7 && piece === 1)) continue;
      const span = 1.18;
      for (const flip of [false, true]) {
        own.skin(
          'wood',
          [6, 1],
          (u, v) => {
            const along = piece * span + u * (span - 0.03);
            const share = along / 4.72;
            const wide = hull(1 - share * 0.55);
            const angle = -1.8 + ((row + v * 0.93) / planksUp) * 3.6;
            return [Math.sin(angle) * wide, -Math.cos(angle) * wide * 1.05 + 1.05, along - 2.36];
          },
          ['#8a6646', '#7a583c', '#96714e'][(row + piece) % 3] as string,
          flip,
        );
      }
    }
  }
  for (const rib of upTo(pick(detail, 7, 5, 3))) {
    const along = 0.3 + rib * 0.7;
    const wide = hull(1 - (along / 4.72) * 0.55) * 0.97;
    own.hose(
      'wood',
      upTo(9).map((step): Point => {
        const angle = -1.9 + (step / 8) * 3.8;
        return [Math.sin(angle) * wide, -Math.cos(angle) * wide * 1.05 + 1.05, along - 2.36];
      }),
      0.05,
      '#5f4430',
    );
  }
  own.box('wood', [0, 1.3, -1.2], [1.9, 0.07, 1.9], '#8a6646');
  own.rod('wood', [0, 0.8, -0.6], [0.25, 3.4, -0.9], 0.09, '#6b4c33');
  own.rod('wood', [-0.9, 2.5, -0.8], [1.1, 2.75, -0.8], 0.05, '#6b4c33');
  for (const flip of [false, true]) {
    own.skin(
      'cloth',
      [8, 6],
      (u, v) => [
        -0.8 + u * 1.75,
        2.55 + u * 0.18 - v * (0.7 + 0.35 * Math.sin(u * 9)),
        -0.78 + Math.sin(u * 5 + v * 3) * 0.08,
      ],
      '#c9bfa4',
      flip,
    );
  }
  brush.part.join(own.part, {
    at: [6.3, -0.2, -5.1],
    turn: [0.06, HALF - 0.25, 0.16],
    size: 1.3,
  });
  // The chest that spilled its gold.
  brush.box('wood', [3, 0.28, -2.7], [0.92, 0.48, 0.6], '#7a4f2e');
  for (const x of [-0.34, 0, 0.34])
    brush.box('gold', [3 + x, 0.28, -2.7], [0.06, 0.5, 0.63], PAINT.brass);
  brush.ball('gold', [3, 0.5, -2.7], [0.38, 0.13, 0.24], PAINT.gold);
  for (const coin of upTo(26)) {
    const angle = coin * 2.4;
    const out = 0.5 + (coin % 7) * 0.09;
    brush.can(
      'gold',
      [3 + Math.sin(angle) * out, 0.05 + (coin % 3) * 0.02, -2.5 + Math.cos(angle) * out * 0.8],
      [0.065, 0.065, 0.02],
      PAINT.gold,
      [(coin % 5) * 0.1, 0, (coin % 4) * 0.12],
      9,
    );
  }
  // An anchor against the rocks.
  brush.rod('metal', [8.6, 0.1, -3], [8.9, 1.7, -3.4], 0.07, '#4a4f5c');
  brush.hoop('metal', [8.92, 1.85, -3.44], [0.15, 0.04], '#4a4f5c');
  brush.hose(
    'metal',
    [
      [7.95, 0.75, -2.8],
      [8.2, 0.2, -2.85],
      [8.6, 0.08, -3],
      [9.0, 0.2, -3.05],
      [9.25, 0.75, -3.1],
    ],
    0.07,
    '#4a4f5c',
  );
}

function build(detail: Detail): Parts {
  const brush = new Brush(detail);
  const make = (paint: (own: Brush) => void) => brush.make(paint);
  const leaf = (side: 1 | -1) =>
    make((own) => {
      own.box('gloss', [side * 0.485, 1.36, 0], [0.97, 2.6, 0.08], '#2d7f9c');
      for (const y of [0.35, 1.05, 2.4])
        own.box('metal', [side * 0.485, y, 0], [0.95, 0.1, 0.12], '#b98a3c');
      own.can('bulb', [side * 0.5, 1.72, 0], [0.24, 0.24, 0.12], '#8fe0f8', [HALF, 0, 0]);
      own.hoop('gold', [side * 0.5, 1.72, 0], [0.26, 0.06], PAINT.brass);
      own.hoop('gold', [side * 0.5, 0.72, 0.09], [0.16, 0.025], PAINT.brass);
      own.hoop('gold', [side * 0.5, 0.72, -0.09], [0.16, 0.025], PAINT.brass);
    });
  const flipper = make((own) => {
    own.ball('gloss', [0.24, 0, 0], [0.3, 0.035, 0.12], '#6fae5a', [0, 0.35, 0]);
  });
  return {
    static: outside(detail),
    inside: inside(detail),
    car: submarine(detail),
    'door-left': leaf(1),
    'door-right': leaf(-1),
    ...litActors(
      ride,
      {
        shoal: make((own) => {
          const colours = ['#ff8a3c', '#ffd24a', '#6fc4ff'];
          for (const index of upTo(pick(detail, 9, 9, 5))) {
            const angle = (index / 9) * TAU;
            const out = 0.62 + (index % 3) * 0.1;
            fish(
              own,
              [Math.sin(angle) * out, Math.sin(index * 2.1) * 0.3, Math.cos(angle) * out],
              angle + HALF,
              1,
              colours[index % 3] as string,
              '#ffffff',
            );
          }
        }),
        turtle: make((own) => {
          own.ball('gloss', [0, 0.06, 0], [0.4, 0.2, 0.48], (x, _y, z) =>
            Math.sin(x * 17) * Math.sin(z * 15) > 0 ? '#5f8a3c' : '#86ad4e',
          );
          own.ball('gloss', [0, 0, 0], [0.42, 0.08, 0.5], '#e4d9a0');
          own.ball('gloss', [0, 0.08, 0.58], [0.13, 0.12, 0.16], '#6fae5a');
          for (const side of [-1, 1]) {
            own.ball('gloss', [side * 0.09, 0.13, 0.67], 0.03, '#141a26');
            own.ball('gloss', [side * 0.24, -0.02, -0.46], [0.11, 0.03, 0.15], '#6fae5a');
          }
        }),
        flipper: [flipper, [7.6, 2.4, 2.6]],
        lid: make((own) => {
          own.can('wood', [0, 0, 0.3], [0.3, 0.3, 0.92], '#7a4f2e', [0, 0, HALF]);
          for (const x of [-0.34, 0, 0.34])
            own.can('gold', [x, 0, 0.3], [0.32, 0.32, 0.06], PAINT.brass, [0, 0, HALF]);
          own.box('gold', [0, 0, 0.62], [0.14, 0.18, 0.05], PAINT.gold);
        }),
        eel: make((own) => {
          own.part.add(
            'gloss',
            sweep({
              path: [
                [0, -0.1, -1],
                [0.1, 0, -0.55],
                [-0.06, 0.04, -0.1],
                [0, 0.05, 0.35],
              ],
              rows: pick(detail, 16, 9, 4),
              sides: pick(detail, 10, 7, 4),
              radius: () => 0.15,
            }),
            { colour: (_x, _y, z) => (Math.sin(z * 26) > 0.4 ? '#3c6a34' : '#8fb84a') },
          );
          own.ball('gloss', [0, 0.09, 0.42], [0.16, 0.13, 0.27], '#8fb84a');
          own.ball('gloss', [0, -0.04, 0.4], [0.13, 0.06, 0.23], '#7aa03c');
          for (const side of [-1, 1]) {
            own.ball('glow', [side * 0.11, 0.16, 0.5], 0.042, '#ffe27a');
            own.ball('gloss', [side * 0.135, 0.165, 0.53], 0.02, '#141a26');
          }
        }),
        whale: whale(detail).part,
        fluke: [fluke(detail), [8, 3.4, -7]],
        octopus: octopus(detail),
        tentacle: [tentacle(detail), [0.4, 0.35, -4]],
        bubble: make((own) => {
          own.ball('glow', [0, 0, 0], 0.09, '#bfefff');
          own.ball('glow', [0.14, 0.13, 0.05], 0.05, '#e4fbff');
        }),
        jellyfish: make((own) => {
          own.turned(
            'glow',
            [0, 0, 0],
            [
              [0.24, 0.02],
              [0.33, 0],
              [0.34, 0.09],
              [0.29, 0.22],
              [0.17, 0.33],
              [0, 0.37],
            ],
            (_x, y) => (y > 0.2 ? '#e0a8ff' : y < 0.03 ? '#ffd9fb' : '#b77cf0'),
          );
          for (const [index, [x, , z]] of circle(pick(detail, 9, 6, 4), 0.21).entries()) {
            own.hose(
              'glow',
              upTo(6).map((step): Point => [
                x * (1 - step * 0.05) + Math.sin(step * 1.5 + index) * 0.045,
                0.03 - step * 0.17,
                z * (1 - step * 0.05) + Math.cos(step * 1.3 + index) * 0.045,
              ]),
              0.016,
              index % 2 ? '#8fd8ff' : '#ffb8ea',
            );
          }
        }),
        angler: make((own) => {
          own.form(
            'gloss',
            carve(
              0.03,
              blend(
                0.1,
                egg([0, 0.05, 0], [0.5, 0.5, 0.62]),
                limb([0, 0.05, -0.5], [0, 0.08, -0.95], 0.18, 0.06),
                mirrored(limb([0.42, -0.02, -0.1], [0.75, 0.05, -0.36], 0.06, 0.03)),
              ),
              egg([0, -0.2, 0.48], [0.43, 0.24, 0.42]),
            ),
            [-0.85, -0.6, -1.1],
            [0.85, 0.7, 0.75],
            0.07,
            (_x, y, z) => (z > 0.15 && y < 0.02 && y > -0.42 ? '#5a2440' : '#55608f'),
          );
          for (const tooth of upTo(9)) {
            const angle = (tooth / 8 - 0.5) * 2;
            own.cone(
              'gloss',
              [Math.sin(angle) * 0.38, -0.05, 0.1 + Math.cos(angle) * 0.42],
              [0.035, 0.2],
              '#fdf8e0',
              [Math.PI, 0, 0],
            );
          }
          for (const side of [-1, 1]) {
            own.ball('glow', [side * 0.25, 0.29, 0.43], 0.1, '#ffef9a');
            own.ball('gloss', [side * 0.26, 0.29, 0.515], 0.045, '#141a26');
          }
          own.box('gloss', [0, 0.14, -0.98], [0.04, 0.5, 0.28], '#55608f', [0.2, 0, 0]);
          own.hose(
            'gloss',
            [
              [0, 0.5, 0.1],
              [0, 0.92, 0.28],
              [0, 0.98, 0.68],
              [0, 0.74, 0.92],
            ],
            0.024,
            '#55608f',
          );
          own.ball('glow', [0, 0.68, 0.94], 0.1, '#c9fff0');
        }),
        jaw: [
          make((own) => {
            own.skin(
              'gloss',
              [14, 5],
              (u, v) => {
                const angle = (u - 0.5) * 2.4;
                const out = 0.44 - v * 0.12 * 3 * v;
                return [Math.sin(angle) * out, -0.06 - v * 0.24, Math.cos(angle) * out * 1.12];
              },
              '#55608f',
            );
            own.skin(
              'gloss',
              [14, 5],
              (u, v) => {
                const angle = (u - 0.5) * 2.4;
                const out = 0.42 - v * 0.12 * 3 * v;
                return [Math.sin(angle) * out, -0.055 - v * 0.2, Math.cos(angle) * out * 1.12];
              },
              '#8a3a5a',
              true,
            );
            for (const tooth of upTo(9)) {
              const angle = (tooth / 8 - 0.5) * 2.1;
              own.cone(
                'gloss',
                [Math.sin(angle) * 0.42, 0.03, Math.cos(angle) * 0.47],
                [0.035, 0.22],
                '#fdf8e0',
              );
            }
          }),
          [-7.2, 1.4, -3.4],
        ],
        eyes: make((own) => {
          for (const side of [-1, 1]) {
            own.ball('glow', [side * 0.13, 0, 0], 0.09, '#d9ff8a');
            own.ball('gloss', [side * 0.13, 0, 0.075], [0.025, 0.06, 0.03], '#141a26');
          }
        }),
        shell: make((own) => scallop(own, 1.25, '#c987b0', '#efc4d8', '#c97fa6', true)),
        pearl: make((own) => {
          own.ball('glow', [0, 0, 0], 0.27, '#fff4ec');
        }),
        seahorse: make((own) => {
          own.form(
            'gloss',
            blend(
              0.05,
              egg([0, 0, 0.02], [0.09, 0.2, 0.12]),
              limb([0, 0.16, 0], [0, 0.32, -0.02], 0.07, 0.06),
              egg([0, 0.37, 0.04], [0.065, 0.075, 0.09]),
              limb([0, 0.36, 0.1], [0, 0.33, 0.23], 0.032, 0.03),
              limb([0, -0.16, 0], [0, -0.36, -0.05], 0.07, 0.04),
              limb([0, -0.36, -0.05], [0, -0.44, 0.08], 0.04, 0.03),
              limb([0, -0.44, 0.08], [0, -0.34, 0.12], 0.03, 0.02),
            ),
            [-0.16, -0.52, -0.18],
            [0.16, 0.5, 0.3],
            0.032,
            (_x, y) => (Math.sin(y * 44) > 0.4 ? '#ffd77a' : '#f59a3c'),
          );
          for (const spike of upTo(5))
            own.cone(
              'gloss',
              [0, 0.42 - spike * 0.1, -0.09 + spike * 0.008],
              [0.03, 0.09],
              CORAL,
              [-1.2, 0, 0],
            );
          for (const side of [-1, 1])
            own.ball('gloss', [side * 0.055, 0.39, 0.08], 0.02, '#141a26');
        }),
      },
      LAMPS,
      AMBIENT,
    ),
  };
}

export default { build, shading: 0.55 } satisfies ModelSource;
