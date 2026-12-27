import {
  Color,
  ConeGeometry,
  CylinderGeometry,
  OctahedronGeometry,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import {
  PAINT,
  archway,
  bar,
  bulb,
  finial,
  lantern,
  lathe,
  rounded,
  sheet,
} from '../kit/fairground.ts';
import { circle, cutout, hoop, polygon, soft } from '../kit/buildings.ts';
import { character } from '../kit/figures.ts';
import { faceted } from '../kit/scenery.ts';
import { lettering } from '../kit/letters.ts';
import {
  board,
  darkness,
  definitionFor,
  drape,
  lightUp,
  moulding,
  palings,
  pierced,
  roof,
  room,
} from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { Part, between, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts } from '../kit/part.ts';
import { frontRuns } from '../kit/station.ts';

type Point = [number, number, number];
type Flat = [number, number];

const { motion, interior } = definitionFor('mirror-maze', 'walk-through');

const VIOLET = '#5b34a8';
const DEEP = '#33206b';
const LILAC = '#b79bff';
const SILVER = '#e6ecf5';
const CYAN = '#6fe3f0';
const PINK = '#ff7ad0';
const FRONT = 4.05;
const HIGH = 3.7;
const FLOOR = 0.1;
const CELL = 1.8;
const THICK = motion.wall.thick;
/** The middle of each doorway, where the wall leaves a gap. */
const DOORS = [-4.8, 4.8];
const WAYS = [-3, 3] as const;

const LAMPS: readonly Lamp[] = [
  { at: [0, 2.6, -3.3], colour: '#ffffff', reach: 5, power: 1 },
  { at: [-5.4, 2.6, -6.6], colour: PINK, reach: 5.4, power: 1 },
  { at: [5.4, 2.6, -6.6], colour: CYAN, reach: 5.4, power: 1 },
  { at: [-5.4, 2.6, 0.6], colour: CYAN, reach: 5.4, power: 1 },
  { at: [5.4, 2.6, 0.6], colour: LILAC, reach: 5.4, power: 1.1 },
  { at: [0, 2.6, 2.4], colour: PINK, reach: 4.8, power: 0.9 },
];
const AMBIENT = '#c4bcd8';
const lit = (part: Part, at: Point): Part => lightUp(part, LAMPS, AMBIENT, at);

/** Light that drifts from pink to blue as it goes through the maze. */
const strip = (x: number, z: number): string => {
  const share = 0.5 + 0.5 * Math.sin(x * 0.42 + z * 0.31);
  return `#${new Color(PINK).lerp(new Color(CYAN), share).getHexString()}`;
};

/** The walls cut into squares of the maze, each a run along X or along Z. */
const panes = motion.walls
  .filter(({ from: [a, b], to: [c, d] }) => a !== c || b !== d)
  .flatMap(({ from: [a, b], to: [c, d] }) => {
    const long = Math.hypot(c - a, d - b);
    const count = Math.max(1, Math.round(long / CELL));
    return Array.from({ length: count }, (_, index) => {
      const at = (share: number): Flat => [a + (c - a) * share, b + (d - b) * share];
      return { from: at(index / count), to: at((index + 1) / count) };
    });
  });

/** A gem on a short stalk, which stands on its lowest point. */
function gem(
  part: Part,
  [x, y, z]: Point,
  size: Flat,
  colour: string,
  detail: Detail,
  material: 'gloss' | 'glow' = 'gloss',
): void {
  const sides = pick(detail, 8, 6, 5);
  const cut = lathe(
    [
      [0, 0],
      [0.72, 0.62],
      [1, 0.86],
      [0.66, 1],
      [0, 1],
    ],
    sides,
  );
  const dark = new Color('#7fb8f0');
  part.add(material, faceted(cut), {
    at: [x, y, z],
    size: [size[0], size[1], size[0]],
    // A gem that shines still needs light and dark sides for its cuts to show.
    colour:
      material === 'gloss'
        ? colour
        : (_x, _y, _z, { x: nx, y: ny, z: nz }) =>
            dark.clone().lerp(new Color(colour), 0.5 + 0.3 * nx + 0.35 * ny + 0.25 * nz),
  });
}

function inside(detail: Detail): Part {
  const part = new Part();
  const [from, to] = [interior?.from, interior?.to] as [Point, Point];
  const cell = pick(detail, 0.6, 1.2, 3);
  room(
    part,
    [from[0], FLOOR, from[2]],
    to,
    {
      floor: { material: 'gloss', colour: '#4a3a86' },
      ceiling: { material: 'matte', colour: '#3a2c78' },
      walls: { material: 'matte', colour: DEEP },
    },
    DOORS.map((at) => ({ side: 'front' as const, at, width: 0.6, top: 2.4 })),
    cell,
  );
  // Tiles in two colours, turned to a diamond, so that the floor gives nothing away.
  if (detail < 2) {
    const half = 0.45;
    for (let row = 0; row <= 28; row++) {
      for (let column = 0; column <= 16; column++) {
        const x = from[0] + column * 0.9 + (row % 2) * half;
        const z = from[2] + row * half;
        const inside_ = ([px, pz]: Flat): Flat => [
          Math.min(to[0], Math.max(from[0], px)),
          Math.min(to[2], Math.max(from[2], pz)),
        ];
        const corners = (
          [
            [x, z + half],
            [x + half, z],
            [x, z - half],
            [x - half, z],
          ] as Flat[]
        ).map(inside_);
        const [front, right, back, left] = corners as [Flat, Flat, Flat, Flat];
        if (right[0] - left[0] < 0.01 || front[1] - back[1] < 0.01) continue;
        part.add(
          'gloss',
          sheet(1, 1, (u, v) => {
            const [px, pz] = v < 0.5 ? (u < 0.5 ? left : front) : u < 0.5 ? back : right;
            return [px, FLOOR + 0.004, pz];
          }),
          { colour: row % 4 < 2 ? '#d9cdf5' : '#a48be0' },
        );
      }
    }
    // Small lights in the ceiling, like stars.
    const stars = pick(detail, 150, 70, 0);
    for (let star = 0; star < stars; star++) {
      const [u, v] = [(star * 0.61803) % 1, (star * 0.75488) % 1];
      const size = 0.018 + 0.02 * ((star * 0.37) % 1);
      part.add('glow', new CylinderGeometry(size, size, 0.01, 6), {
        at: [from[0] + u * (to[0] - from[0]), to[1] - 0.006, from[2] + v * (to[2] - from[2])],
        colour: star % 3 ? '#ffffff' : LILAC,
      });
    }
  }

  const [low, high] = [FLOOR + 0.1, 2.42];
  const corners = new Map<string, Flat>();
  for (const { from: a, to: b } of panes) {
    for (const [x, z] of [a, b]) corners.set(`${x.toFixed(2)},${z.toFixed(2)}`, [x, z]);
    const isAcross = a[1] === b[1];
    const long = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
    const middle: Flat = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const glow = strip(...middle);
    const block = (
      y: number,
      tall: number,
      deep: number,
      material: 'gold' | 'gloss' | 'glow',
      colour: string,
    ) =>
      part.box(material, isAcross ? [long, tall, deep] : [deep, tall, long], {
        at: [middle[0], y, middle[1]],
        colour,
      });
    block(FLOOR + 0.05, 0.1, THICK + 0.03, 'gold', PAINT.gold);
    block(high + 0.03, 0.06, THICK + 0.02, 'glow', glow);
    // The body of the wall stands a little behind the glass on either side.
    block((low + high) / 2, high - low, THICK - 0.03, 'gloss', DEEP);
    for (const side of [-1, 1]) {
      const out = side * (THICK / 2 - 0.004);
      const [x, z] = isAcross ? [middle[0], middle[1] + out] : [middle[0] + out, middle[1]];
      // Outside walls only have glass on the side that faces in.
      if (x < from[0] || x > to[0] || z < from[2] || z > to[2]) continue;
      part.add('mirror', pierced([-(long - 0.14) / 2, low], [(long - 0.14) / 2, high], [], 9), {
        at: [x, 0, z],
        turn: [0, isAcross ? (side > 0 ? 0 : Math.PI) : (side * Math.PI) / 2, 0],
        colour: '#f2f4ff',
      });
    }
  }
  // A slim column wherever walls meet, and beams overhead on every line of the maze.
  for (const [x, z] of corners.values()) {
    part.add('gloss', new CylinderGeometry(0.085, 0.085, high - FLOOR, pick(detail, 10, 6, 4)), {
      at: [x, (high + FLOOR) / 2, z],
      colour: VIOLET,
    });
    for (const y of [FLOOR + 0.07, high - 0.05])
      part.add('gold', new CylinderGeometry(0.11, 0.11, 0.14, pick(detail, 10, 6, 4)), {
        at: [x, y, z],
        colour: PAINT.gold,
      });
  }
  const beam = (size: Point, at: Point) => {
    part.box('gloss', size, { at, colour: VIOLET }, 1.8);
  };
  for (let line = 0; line <= 8; line++)
    beam(
      [0.13, to[1] - high - 0.06, to[2] - from[2]],
      [from[0] + line * CELL, (to[1] + high + 0.06) / 2, (from[2] + to[2]) / 2],
    );
  for (let line = 0; line <= 7; line++)
    beam(
      [to[0] - from[0], to[1] - high - 0.08, 0.12],
      [0, (to[1] + high + 0.06) / 2, from[2] + line * CELL],
    );
  return lightUp(part, LAMPS, AMBIENT);
}

/** A panel of diamonds, like a jester's coat, on a wall that faces +Z. */
function diamonds(
  part: Part,
  [left, low]: Flat,
  [right, high]: Flat,
  z: number,
  size: Flat,
  colours: readonly string[],
  detail: Detail,
): void {
  if (detail === 2) return;
  const [w, h] = size;
  const [columns, rows] = [Math.floor((right - left) / w), Math.floor((high - low) / h)];
  const [x0, y0] = [(left + right - columns * w) / 2, (low + high - rows * h) / 2];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const diamond = polygon([
        [0, -h * 0.47],
        [w * 0.47, 0],
        [0, h * 0.47],
        [-w * 0.47, 0],
      ]);
      const isGlass = (row + column) % 3 === 0;
      part.add('gloss', cutout(diamond, 0.04, detail), {
        at: [x0 + (column + 0.5) * w, y0 + (row + 0.5) * h, z],
        colour: isGlass ? SILVER : (colours[(row + column) % colours.length] as string),
      });
    }
  }
}

function outside(detail: Detail): Part {
  const part = new Part();
  part.box('matte', [14.8, 0.12, 4.9], { at: [0, 0.04, 6.5], colour: '#cfc6e2' }, 1.2);
  if (detail < 2)
    for (let row = 0; row < 5; row++)
      for (let column = 0; column < 15; column++)
        if ((row + column) % 2 === 0)
          part.box('matte', [0.96, 0.01, 0.94], {
            at: [-6.9 + column * 0.985, 0.102, 4.55 + row * 0.96],
            colour: '#9c86d6',
          });
  darkness(part, [-7.33, 0.015, -8.84], [7.33, 3.6, FRONT - 0.04]);
  const holes = DOORS.map((x) => ({ from: [x - 0.75, 0] as const, to: [x + 0.75, 2.5] as const }));
  const cell = pick(detail, 0.8, 1.4, 3);
  part.add('gloss', pierced([-7.4, 0], [7.4, HIGH], holes, cell), {
    at: [0, 0, FRONT],
    colour: VIOLET,
  });
  part.add('gloss', pierced([-7.4, 0], [7.4, HIGH], [], cell), {
    at: [0, 0, -8.9],
    turn: [0, Math.PI, 0],
    colour: VIOLET,
  });
  for (const side of [-1, 1]) {
    part.add('gloss', pierced([-6.475, 0], [6.475, HIGH], [], cell), {
      at: [side * 7.4, 0, -2.425],
      turn: [0, (side * Math.PI) / 2, 0],
      colour: VIOLET,
    });
    // Tall mirrors with golden frames down each side, and along the back.
    for (let each = 0; each < 5; each++) {
      const pane = new Part();
      pane.add('gold', soft([1.5, 2.5, 0.08], 0.03, detail), {
        at: [0, 1.95, 0.02],
        colour: PAINT.gold,
      });
      pane.add('mirror', pierced([-0.62, 0.82], [0.62, 3.08], [], 9), {
        at: [0, 0, 0.07],
        colour: SILVER,
      });
      part.join(pane, {
        at: [side * 7.4, 0, -7.5 + each * 2.5],
        turn: [0, (side * Math.PI) / 2, 0],
      });
      if (side > 0) part.join(pane, { at: [-5.6 + each * 2.8, 0, -8.9], turn: [0, Math.PI, 0] });
    }
  }
  const line = (
    y: number,
    tall: number,
    deep: number,
    colour: string,
    material: 'gold' | 'gloss',
  ) => {
    moulding(part, [-7.45, FRONT + 0.02], [7.45, FRONT + 0.02], y, [tall, deep], colour, material);
    moulding(part, [-7.45, -8.92], [7.45, -8.92], y, [tall, deep], colour, material);
    for (const side of [-1, 1])
      moulding(part, [side * 7.42, -8.92], [side * 7.42, FRONT], y, [tall, deep], colour, material);
  };
  line(HIGH, 0.22, 0.24, PAINT.gold, 'gold');
  // The bottom rail is left out of the doorways.
  for (const [a, b] of [
    [-7.45, -5.6],
    [-4.0, 4.0],
    [5.6, 7.45],
  ] as Flat[])
    moulding(part, [a, FRONT + 0.04], [b, FRONT + 0.04], 0.3, [0.4, 0.16], DEEP);
  for (const side of [-1, 1])
    moulding(part, [side * 7.44, -8.92], [side * 7.44, FRONT], 0.3, [0.6, 0.14], DEEP);

  // The roof, with a crystal at each corner and one in the middle that can be seen for miles.
  roof(
    part,
    {
      from: [-7.6, -9.0],
      to: [7.6, 4.1],
      eave: HIGH + 0.08,
      ridge: HIGH + 1.7,
      along: 'x',
      hip: 5,
      rows: 9,
      tile: 0.62,
      colour: '#46308f',
      round: true,
    },
    detail,
  );
  for (const x of [-7.05, 7.05])
    for (const z of [FRONT - 0.35, -8.5]) {
      part.add(
        'gold',
        lathe(
          [
            [0, 0],
            [0.42, 0],
            [0.42, 0.2],
            [0.2, 0.42],
            [0.16, 0.8],
            [0, 0.8],
          ],
          pick(detail, 16, 10, 6),
        ),
        {
          at: [x, HIGH + 0.05, z],
          colour: PAINT.gold,
        },
      );
      gem(part, [x, HIGH + 0.75, z], [0.5, 1.15], x < 0 ? PINK : CYAN, detail);
    }

  // The front stands up above the roof as a great fan of mirrors round the name.
  const fan: Flat[] = [];
  for (let point = 0; point <= 12; point++) {
    const angle = (point / 12 - 0.5) * Math.PI;
    fan.push([Math.sin(angle) * 5.1, 3.75 + Math.cos(angle) * 3.5]);
  }
  part.add(
    'gloss',
    cutout(polygon([[5.1, 3.4], ...fan.slice().reverse(), [-5.1, 3.4]]), 0.3, detail),
    {
      at: [0, 0, FRONT - 0.25],
      colour: DEEP,
    },
  );
  for (let blade = 0; blade < 12; blade++) {
    const [a, b] = [fan[blade] as Flat, fan[blade + 1] as Flat];
    const near = (point: Flat, share: number): Flat => [
      point[0] * share,
      3.75 + (point[1] - 3.75) * share,
    ];
    // A sliver of space between blades shows the dark behind them.
    const mid: Flat = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const slim = ([x, y]: Flat): Flat => [x + (mid[0] - x) * 0.07, y + (mid[1] - y) * 0.07];
    const shard = polygon(
      [
        near(slim(a), 0.62),
        near(slim(a), 0.95),
        near(slim(b), 0.95),
        near(slim(b), 0.62),
      ].reverse(),
    );
    part.add('gloss', cutout(shard, 0.05, detail), {
      at: [0, 0, FRONT + 0.04 + (blade % 2) * 0.02],
      colour: blade % 2 ? SILVER : ([PINK, '#8f6be8', CYAN][(blade / 2) % 3] as string),
    });
    bulb(part, [a[0], a[1], FRONT + 0.1], 0.075, detail);
    if (blade === 11) bulb(part, [b[0], b[1], FRONT + 0.1], 0.075, detail);
    bar(
      part,
      'gold',
      [a[0], a[1], FRONT + 0.03],
      [b[0], b[1], FRONT + 0.03],
      0.07,
      PAINT.gold,
      detail,
    );
  }
  gem(part, [0, 7.15, FRONT - 0.1], [0.55, 1.3], LILAC, detail);
  finial(part, [0, 6.95, FRONT - 0.1], 0.3, detail);
  const words = { stroke: 0.19, deep: 0.1, material: 'glow' as const, colour: '#ffc94d' };
  board(part, [0, 4.35, FRONT + 0.16], [5.7, 1.6], VIOLET, detail);
  part.join(lettering('MIRROR', { high: 0.6, ...words }, detail), { at: [0, 4.43, FRONT + 0.25] });
  part.join(lettering('MAZE', { high: 0.6, ...words }, detail), { at: [0, 3.66, FRONT + 0.25] });

  // A tall looking-glass between the doors, and diamonds to each side of it.
  part.add('gold', cutout(hoop(0, 0, 1.12, 0.9), 0.14, detail), {
    at: [0, 1.95, FRONT + 0.03],
    colour: PAINT.gold,
  });
  part.add('mirror', cutout(circle(0, 0, 0.92), 0.05, detail), {
    at: [0, 1.95, FRONT + 0.05],
    colour: SILVER,
  });
  for (let light = 0; light < 16; light++) {
    const angle = (light / 16) * Math.PI * 2;
    bulb(part, [Math.sin(angle) * 1.01, 1.95 + Math.cos(angle) * 1.01, FRONT + 0.2], 0.05, detail);
  }
  for (const side of [-1, 1]) {
    diamonds(
      part,
      [side > 0 ? 1.4 : -3.8, 0.65],
      [side > 0 ? 3.8 : -1.4, 3.3],
      FRONT + 0.01,
      [0.6, 0.88],
      [LILAC, '#8f6be8', PINK],
      detail,
    );
    diamonds(
      part,
      [side > 0 ? 5.8 : -7.3, 0.65],
      [side > 0 ? 7.3 : -5.8, 3.3],
      FRONT + 0.01,
      [0.5, 0.88],
      [LILAC, '#8f6be8', CYAN],
      detail,
    );
  }

  for (const x of DOORS) {
    // Each doorway has a golden frame, and curtains that never quite meet.
    for (const side of [-1, 1]) {
      part.add('gold', new CylinderGeometry(0.1, 0.1, 2.5, pick(detail, 14, 8, 5)), {
        at: [x + side * 0.82, 1.35, FRONT + 0.12],
        colour: PAINT.gold,
      });
      gem(part, [x + side * 0.82, 2.62, FRONT + 0.12], [0.2, 0.42], side > 0 ? CYAN : PINK, detail);
      for (const flip of [0, Math.PI])
        part.add('cloth', drape(0.82, 2.42, 5, 0.035, detail, 0.12), {
          at: [x + side * 0.36, 0.1, FRONT - 0.06],
          turn: [0, side > 0 ? Math.PI + flip : flip, 0],
          size: [flip ? -1 : 1, 1, 1],
          colour: '#26123f',
        });
    }
    part.box('matte', [1.6, 2.42, 0.01], { at: [x, 1.3, FRONT - 0.13], colour: '#0b0614' });
    part.add('gold', rounded([1.95, 0.24, 0.26], 0.06, detail), {
      at: [x, 2.6, FRONT + 0.1],
      colour: PAINT.gold,
    });
    part.add(
      'cloth',
      sheet(
        pick(detail, 30, 16, 6),
        3,
        (u, v) => {
          const drop = 0.28 + 0.1 * Math.abs(Math.sin(u * Math.PI * 4));
          return [(u - 0.5) * 1.6, 2.5 - v * drop, FRONT + 0.03 + 0.02 * Math.sin(u * 40)];
        },
        true,
      ).translate(x, 0, 0),
      { colour: PINK },
    );
  }

  // Obelisks of mirror on the forecourt, and something to queue between.
  for (const side of [-1, 1]) {
    for (const [x, z, high] of [
      [6.6, 5.4, 2.3],
      [6.6, 7.8, 1.7],
      [0.9, 5.1, 1.5],
    ] as const) {
      part.add('gold', soft([0.72, 0.22, 0.72], 0.05, detail), {
        at: [side * x, 0.2, z],
        colour: PAINT.gold,
      });
      part.add('gloss', faceted(new CylinderGeometry(0.2, 0.42, high, 4)), {
        at: [side * x, 0.3 + high / 2, z],
        turn: [0, Math.PI / 4 + side * 0.2, 0],
        colour: SILVER,
      });
      part.add('gloss', faceted(new ConeGeometry(0.2, 0.35, 4)), {
        at: [side * x, 0.3 + high + 0.17, z],
        turn: [0, Math.PI / 4 + side * 0.2, 0],
        colour: SILVER,
      });
    }
    lantern(part, [side * 5.1, 2.3, 8.7], 0.65, detail);
    bar(part, 'metal', [side * 5.1, 0, 8.7], [side * 5.1, 2.3, 8.7], 0.05, DEEP, detail);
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
        [0, 6.2],
      ],
    ],
    { colour: DEEP, tip: PAINT.gold, every: 0.3 },
    detail,
  );
  archway(part, [-3, 0, 8.8], true, detail);
  archway(part, [3, 0, 8.8], false, detail);
  return part;
}

function build(detail: Detail): Parts {
  const make = (paint: (part: Part) => void): Part => {
    const part = new Part();
    paint(part);
    return part;
  };
  const stand = (part: Part) =>
    part.add('gold', new CylinderGeometry(0.2, 0.28, 0.14, pick(detail, 22, 12, 7)), {
      at: [0, 0.07, 0],
      colour: PAINT.gold,
    });
  return {
    static: outside(detail),
    inside: inside(detail),
    'inside-crystal': lit(
      make((part) => {
        part.add(
          'gold',
          lathe(
            [
              [0, 0],
              [0.34, 0],
              [0.34, 0.1],
              [0.2, 0.22],
              [0.12, 0.5],
              [0.16, 0.6],
              [0, 0.6],
            ],
            pick(detail, 26, 14, 8),
          ),
          {
            colour: PAINT.gold,
          },
        );
        gem(part, [0, 0.58, 0], [0.3, 1.0], '#ffffff', detail, 'glow');
        for (let shard = 0; shard < 5; shard++) {
          const angle = (shard / 5) * Math.PI * 2;
          part.add('glow', faceted(new OctahedronGeometry(0.1, 0)), {
            at: [Math.sin(angle) * 0.2, 0.86 + (shard % 2) * 0.1, Math.cos(angle) * 0.2],
            size: [0.7, 2.2, 0.7],
            turn: [0.25 * Math.cos(angle), 0, -0.25 * Math.sin(angle)],
            colour: [PINK, CYAN, LILAC][shard % 3] as string,
          });
        }
      }),
      [0, 0.1, -3.3],
    ),
    'inside-crystal-ring': lit(
      make((part) => {
        part.add(
          'gold',
          new TorusGeometry(0.42, 0.018, pick(detail, 8, 6, 4), pick(detail, 44, 22, 12)),
          {
            turn: [Math.PI / 2, 0, 0],
            colour: PAINT.gold,
          },
        );
        for (let bead = 0; bead < 8; bead++) {
          const angle = (bead / 8) * Math.PI * 2;
          part.add(
            'glow',
            new SphereGeometry(0.04, pick(detail, 10, 7, 5), pick(detail, 8, 5, 4)),
            {
              at: [Math.sin(angle) * 0.42, 0, Math.cos(angle) * 0.42],
              colour: bead % 2 ? CYAN : PINK,
            },
          );
        }
      }),
      [0, 1.8, -3.3],
    ),
    'inside-star': lit(
      make((part) => {
        stand(part);
        bar(part, 'gold', [0, 0.1, 0], [0, 0.95, 0], 0.025, PAINT.gold, detail);
        const points = Array.from({ length: 10 }, (_, index): Flat => {
          const angle = (index / 10) * Math.PI * 2;
          const out = index % 2 ? 0.16 : 0.36;
          return [Math.sin(-angle) * out, Math.cos(angle) * out];
        });
        part.add('glow', cutout(polygon(points), 0.09, detail), {
          at: [0, 1.3, -0.045],
          colour: '#ffd66b',
        });
      }),
      [-6.7, 0.1, 3],
    ),
    'inside-moon': lit(
      make((part) => {
        stand(part);
        bar(part, 'gold', [0, 0.1, 0], [0, 0.95, 0], 0.025, PAINT.gold, detail);
        const crescent = Array.from({ length: 24 }, (_, index): Flat => {
          const share = index / 12;
          const angle = share < 1 ? 0.5 + share * 5.2 : 5.7 - (share - 1) * 5.2;
          const [out, shift] = share < 1 ? [0.36, 0] : [0.29, 0.13];
          return [Math.cos(angle) * out + shift, Math.sin(angle) * out];
        });
        part.add('glow', cutout(polygon(crescent), 0.09, detail), {
          at: [0, 1.3, -0.045],
          colour: '#cfe9ff',
        });
      }),
      [-4.5, 0.1, -2.8],
    ),
    'inside-jester': lit(
      make((part) => {
        character(
          part,
          {
            skin: '#e8b890',
            coat: VIOLET,
            trim: '#ffd66b',
            legs: PINK,
            boots: DEEP,
            hair: '#c9482f',
            skirt: false,
          },
          [
            [-0.42, 1.5, 0.22],
            [0.42, 1.5, 0.22],
          ],
          detail,
        );
        // A cap with three floppy points, each with a bell.
        part.add(
          'cloth',
          new SphereGeometry(
            0.155,
            pick(detail, 18, 10, 6),
            pick(detail, 9, 6, 4),
            0,
            Math.PI * 2,
            0,
            Math.PI / 2,
          ),
          {
            at: [0, 1.65, -0.01],
            colour: VIOLET,
          },
        );
        for (const angle of [-1.5, 0, 1.5]) {
          const [dx, dz] = [Math.sin(angle), -Math.cos(angle) * 0.6];
          const path: Point[] = [
            [dx * 0.05, 1.76, dz * 0.05],
            [dx * 0.2, 1.92, dz * 0.2],
            [dx * 0.36, 1.8, dz * 0.36],
          ];
          path.slice(1).forEach((end, index) => {
            const { length, ...placing } = between(path[index] as Point, end);
            const [thin, thick] = index ? [0.02, 0.055] : [0.05, 0.1];
            part.add(
              'cloth',
              new CylinderGeometry(thin, thick, length * 1.1, pick(detail, 10, 7, 5)),
              {
                ...placing,
                colour: angle === 0 ? PINK : angle < 0 ? '#ffd66b' : CYAN,
              },
            );
          });
          part.add('gold', new SphereGeometry(0.045, 10, 8), {
            at: path[2] as Point,
            colour: PAINT.gold,
          });
        }
      }),
      [-2.7, 0.1, 1.6],
    ),
  };
}

export default { build, shading: 0.5 } satisfies ModelSource;
