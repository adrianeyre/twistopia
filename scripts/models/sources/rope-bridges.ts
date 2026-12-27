import { CylinderGeometry, SphereGeometry } from 'three';
import definition from '../../../src/simulation/content/rides/rope-bridges.json' with { type: 'json' };
import { tiles } from '../kit/buildings.ts';
import {
  PAINT,
  archway,
  bar,
  barrel,
  beam,
  bulb,
  fenceRound,
  flag,
  lantern,
  planks,
  rounded,
  sheet,
  tube,
} from '../kit/fairground.ts';
import { bird } from '../kit/farm.ts';
import { bush, lawn, letters, orchardTree, tufts } from '../kit/grounds.ts';
import { Part, between, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';
import { carried, heightAlong, slideOf, walkBetween } from '../kit/way.ts';

type Point = readonly [number, number, number];
type Flat = readonly [number, number];

const ROPE = '#cdb07a';
const LOG = '#7d5433';
const BARK = '#6b4a35';

/** A platform: its floor, the height of its roof's edge, and where its sides are open. */
interface Tower {
  readonly west: number;
  readonly east: number;
  readonly north: number;
  readonly south: number;
  readonly y: number;
  readonly eave?: number;
  readonly roof?: string;
}

const NET: Tower = {
  west: -7.3,
  east: -4.7,
  north: 2.2,
  south: 4.9,
  y: 2.6,
  eave: 5.75,
  roof: '#4e7d3a',
};
const TREE: Tower = { west: -2.1, east: 1.5, north: -1.45, south: 2.5, y: 3.4 };
const LOOKOUT: Tower = {
  west: -7.5,
  east: -4.25,
  north: -6.95,
  south: -3.9,
  y: 4.2,
  eave: 7.35,
  roof: '#9a4a2c',
};
const SLIDES: Tower = {
  west: 3.4,
  east: 6.7,
  north: -6.95,
  south: -3.65,
  y: 4.8,
  eave: 7.95,
  roof: '#c98a2c',
};

const BRIDGES: readonly (readonly [Point, Point])[] = [
  [
    [-4.7, 2.6, 3.1],
    [-2.1, 3.4, 1.7],
  ],
  [
    [-2.1, 3.4, -0.5],
    [-5.3, 4.2, -3.9],
  ],
  [
    [-4.25, 4.2, -5.4],
    [3.4, 4.8, -5.4],
  ],
];

const rope = (part: Part, from: Point, to: Point, thick = 0.018, colour: string = ROPE) =>
  bar(part, 'cloth', from, to, thick, colour, 1);

const mix = (a: Point, b: Point, share: number): Point => [
  a[0] + (b[0] - a[0]) * share,
  a[1] + (b[1] - a[1]) * share,
  a[2] + (b[2] - a[2]) * share,
];
const lift = ([x, y, z]: Point, up: number): Point => [x, y + up, z];

/** A round log, a little thicker at one end, with pale sawn ends. */
function log(part: Part, from: Point, to: Point, radius: number, detail: Detail, colour = LOG) {
  const { length, ...placing } = between(from, to);
  const sides = pick(detail, 12, 7, 5);
  part.add(
    'wood',
    new CylinderGeometry(radius * 0.94, radius, length, sides, pick(detail, 4, 1, 1)),
    { ...placing, colour, vary: 0.1 },
  );
  if (detail > 0) return;
  part.add('wood', new CylinderGeometry(radius * 0.8, radius * 0.8, length + 0.012, sides), {
    ...placing,
    colour: '#d3ab72',
  });
}

/** Rope wound round a joint. */
function lashing(part: Part, at: Point, radius: number, detail: Detail): void {
  if (detail > 0) return;
  for (let turn = 0; turn < 4; turn++) {
    part.add('cloth', new CylinderGeometry(radius, radius, 0.04, 12, 1, false), {
      at: lift(at, (turn - 1.5) * 0.045),
      size: [1 + (turn % 2) * 0.05, 1, 1 + (turn % 2) * 0.05],
      colour: turn % 2 ? '#d8bd8a' : '#bd9d66',
    });
  }
}

/** A side of a platform, closed with a hand rope and a net of diamonds. */
function netting(part: Part, from: Point, to: Point, detail: Detail, tall = 1.05): void {
  const size = Math.hypot(to[0] - from[0], to[2] - from[2]);
  rope(part, lift(from, tall), lift(to, tall), 0.032);
  if (detail === 2) return;
  rope(part, lift(from, 0.12), lift(to, 0.12), 0.024);
  const cells = Math.max(1, Math.round(size / pick(detail, 0.32, 0.6, 1)));
  const rows = pick(detail, 3, 2, 1);
  const knot = (column: number, row: number): Point =>
    lift(mix(from, to, column / cells), 0.12 + ((tall - 0.12) * row) / rows);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < cells; column++) {
      const isUp = (row + column) % 2 === 0;
      rope(part, knot(column + (isUp ? 0 : 1), row), knot(column + (isUp ? 1 : 0), row + 1), 0.013);
    }
  }
}

function floor(part: Part, tower: Tower, detail: Detail): void {
  const { west, east, north, south, y } = tower;
  const [x, z] = [(west + east) / 2, (north + south) / 2];
  planks(part, [x, y, z], [east - west, south - north], PAINT.pine, detail);
  for (const at of [north + 0.12, south - 0.12]) {
    log(part, [west - 0.2, y - 0.2, at], [east + 0.2, y - 0.2, at], 0.11, detail);
  }
  if (detail === 2) return;
  for (const at of [west + 0.12, x, east - 0.12]) {
    log(part, [at, y - 0.38, north - 0.15], [at, y - 0.38, south + 0.15], 0.09, detail);
  }
}

/** Four tall logs with braces, a floor, and a shingled roof with a flag. */
function tower(part: Part, tower_: Tower, colour: string, detail: Detail): void {
  const { west, east, north, south, y, eave = 0, roof = LOG } = tower_;
  floor(part, tower_, detail);
  const corners: readonly Point[] = [
    [west, 0, north],
    [east, 0, north],
    [east, 0, south],
    [west, 0, south],
  ];
  for (const [index, corner] of corners.entries()) {
    log(part, corner, [corner[0], eave, corner[2]], 0.13, detail);
    lashing(part, [corner[0], y - 0.28, corner[2]], 0.155, detail);
    lashing(part, [corner[0], eave - 0.16, corner[2]], 0.15, detail);
    if (detail === 2) continue;
    // Braces cross below the floor on every side.
    const next = corners[(index + 1) % 4] as Point;
    log(part, lift(corner, 0.35), lift(next, y - 0.5), 0.055, detail);
    log(part, lift(next, 0.35), lift(corner, y - 0.5), 0.055, detail);
  }
  // The roof: four shingled sides that meet at a point, over a plain lining.
  const out = 0.45;
  const [w, e, n, s] = [west - out, east + out, north - out, south + out];
  const top: Point = [(w + e) / 2, eave + 1.45, (n + s) / 2];
  const low = eave - 0.22;
  const edges: readonly Point[] = [
    [w, low, s],
    [e, low, s],
    [e, low, n],
    [w, low, n],
  ];
  edges.forEach((left, index) => {
    const right = edges[(index + 1) % 4] as Point;
    if (detail < 2) {
      tiles(
        part,
        {
          eave: [left, right],
          ridge: [top, top],
          rows: pick(detail, 9, 5, 1),
          tile: pick(detail, 0.3, 0.6, 1),
          material: 'wood',
          colour: roof,
          round: false,
        },
        detail,
      );
    }
    for (const under of [false, true]) {
      if (!under && detail < 2) continue;
      part.add(
        'wood',
        sheet(1, 1, (u, v) => lift(mix(mix(left, right, u), top, v), under ? -0.05 : 0), under),
        { colour: under ? '#8a6238' : roof },
      );
    }
    log(part, left, lift(top, 0.02), 0.06, detail, BARK);
    if (detail < 2) {
      log(part, lift(left, -0.02), lift(right, -0.02), 0.06, detail, BARK);
      // Near the corners, where nobody walks into them.
      lantern(part, lift(mix(left, right, 0.13), -0.4), 0.34, detail);
      rope(part, lift(mix(left, right, 0.13), -0.2), lift(mix(left, right, 0.13), 0), 0.012);
    }
  });
  flag(part, lift(top, -0.05), 0.95, colour, detail);
}

/** A bridge of boards hung from ropes, which follows the way that riders walk. */
function bridge(part: Part, [from, to]: readonly [Point, Point], detail: Detail): void {
  const way = walkBetween(definition, from, to);
  const reached = [0];
  way.slice(1).forEach((point, index) => {
    const before = way[index] as Point;
    reached.push(
      (reached[index] as number) +
        Math.hypot(point[0] - before[0], point[1] - before[1], point[2] - before[2]),
    );
  });
  const total = reached.at(-1) as number;
  const along = (metres: number): Point => {
    const next = Math.max(
      1,
      reached.findIndex((each) => each >= metres),
    );
    const [a, b] = [reached[next - 1] as number, reached[next] as number];
    return mix(way[next - 1] as Point, way[next] as Point, (metres - a) / (b - a));
  };
  const side = (metres: number, out: number, up: number): Point => {
    const [a, b] = [along(Math.max(0, metres - 0.1)), along(Math.min(total, metres + 0.1))];
    const [x, y, z] = along(metres);
    const flat = Math.hypot(b[0] - a[0], b[2] - a[2]);
    return [x - ((b[2] - a[2]) / flat) * out, y + up, z + ((b[0] - a[0]) / flat) * out];
  };
  const half = 0.47;
  const boards = Math.round(total / pick(detail, 0.27, 0.27, 1.1));
  for (let index = 0; index < boards; index++) {
    const metres = (total * (index + 0.5)) / boards;
    const wobble = detail === 0 ? Math.sin(index * 2.7) * 0.025 : 0;
    const { length, ...placing } = between(
      side(metres, -half - wobble, -0.035),
      side(metres, half - wobble, -0.035),
    );
    const [a, b] = [along(Math.max(0, metres - 0.1)), along(Math.min(total, metres + 0.1))];
    part.box(
      'wood',
      [length, 0.05, (total / boards) * (detail === 2 ? 1 : 0.84)],
      {
        at: placing.at as Point,
        turn: [0, Math.atan2(b[0] - a[0], b[2] - a[2]), 0],
        colour: index % 3 ? '#b98a55' : '#a67747',
        vary: 0.16,
      },
      2,
    );
  }
  const steps = Math.max(6, Math.round(total / pick(detail, 0.35, 0.8, 1.6)));
  for (const out of [-half, half]) {
    /** The hand rope hangs lower between its posts, but never low enough to fall over. */
    const hand = (share: number) => 1.12 - Math.sin(share * Math.PI) * 0.16;
    const line = (up: (share: number) => number, thick: number) =>
      part.add(
        'cloth',
        tube(
          Array.from({ length: steps + 1 }, (_, index) =>
            side((total * index) / steps, out * 1.04, up(index / steps)),
          ),
          thick,
          detail === 0 ? 1 : 2,
        ),
        { colour: ROPE },
      );
    line(hand, 0.034);
    line(() => -0.05, 0.032);
    if (detail < 2) line((share) => hand(share) * 0.52, 0.018);
    const ties = Math.round(total / pick(detail, 0.27, 0.6, 1.6));
    for (let tie = 1; tie < ties; tie++) {
      const share = tie / ties;
      const foot = side(total * share, out * 1.04, -0.05);
      // They lean one way and then the other, like a net.
      const lean = detail === 0 ? (tie % 2 ? 0.07 : -0.07) / total : 0;
      rope(part, foot, side(total * (share + lean), out * 1.04, hand(share)), 0.013);
      if (detail < 2 && tie % 4 === 0) {
        bulb(part, side(total * share, out * 1.1, hand(share) + 0.05), 0.05, detail);
      }
    }
    for (const end of [0, total]) {
      const post = side(end, out * 1.12, -0.3);
      log(part, post, lift(post, 1.62), 0.075, detail);
      lashing(part, lift(post, 1.4), 0.095, detail);
    }
  }
}

/** The way up: a net pulled tight over log rungs, with a rope to hold at each side. */
function scramble(part: Part, detail: Detail): void {
  const [low, high]: [Point, Point] = [
    [-6, 0.06, 7.72],
    [-6, 2.58, 4.9],
  ];
  const half = 0.78;
  const at = (across: number, share: number): Point => {
    const [x, y, z] = mix(low, high, share);
    return [x + across, y, z];
  };
  for (const side of [-half, half]) {
    log(part, at(side, -0.02), at(side, 1), 0.09, detail);
    for (const share of [0, 0.5]) {
      const foot = at(side * 1.08, share);
      log(part, [foot[0], 0, foot[2]], lift(foot, 1.05), 0.07, detail);
      if (detail < 2) lashing(part, lift(foot, 0.95), 0.09, detail);
    }
    rope(part, lift(at(side * 1.08, 0), 0.98), lift(at(side * 1.08, 1), 0.98), 0.034);
    if (detail < 2) rope(part, lift(at(side * 1.08, 0), 0.5), lift(at(side * 1.08, 1), 0.5), 0.02);
  }
  const rungs = pick(detail, 11, 11, 6);
  for (let rung = 1; rung < rungs; rung++) {
    log(part, at(-half, rung / rungs), at(half, rung / rungs), 0.045, detail, '#a67747');
  }
  if (detail === 2) return;
  const [across, up] = [pick(detail, 7, 4, 1), pick(detail, 16, 8, 1)];
  for (let line = 1; line < across; line++) {
    const x = -half + (half * 2 * line) / across;
    rope(part, lift(at(x, 0), 0.045), lift(at(x, 1), 0.045), 0.016);
  }
  for (let line = 1; line < up; line++) {
    rope(part, lift(at(-half, line / up), 0.05), lift(at(half, line / up), 0.05), 0.014);
  }
}

/** The old oak in the middle, with a platform built round its trunk. */
function treeHouse(part: Part, detail: Detail): void {
  const { west, east, north, south, y } = TREE;
  floor(part, TREE, detail);
  const trunk: Point = [0.35, 0, 0.55];
  const sides = pick(detail, 20, 10, 6);
  const bark = (lowRadius: number, highRadius: number, tall: number, from: number) =>
    part.add('wood', new CylinderGeometry(highRadius, lowRadius, tall, sides, 3), {
      at: [trunk[0], from + tall / 2, trunk[2]],
      colour: (x, _, z) =>
        Math.sin(Math.atan2(z - trunk[2], x - trunk[0]) * 9) > 0 ? '#75523a' : '#5f422f',
      vary: 0.05,
    });
  bark(0.62, 0.5, 3.6, 0);
  bark(0.5, 0.36, 3.5, 3.6);
  // Roots spread at its foot, and branches hold up the leaves.
  for (let index = 0; index < 6; index++) {
    const angle = index * 1.05 + 0.3;
    const [dx, dz] = [Math.sin(angle), Math.cos(angle)];
    if (detail < 2) {
      log(
        part,
        [trunk[0] + dx * 0.35, 0.55, trunk[2] + dz * 0.35],
        [trunk[0] + dx * 1.15, -0.02, trunk[2] + dz * 1.15],
        0.16,
        1,
        '#6b4a35',
      );
    }
    log(
      part,
      [trunk[0], 5.9 + (index % 3) * 0.3, trunk[2]],
      [trunk[0] + dx * 1.5, 7.35 + (index % 2) * 0.35, trunk[2] + dz * 1.5],
      0.13,
      Math.max(1, detail) as Detail,
      '#6b4a35',
    );
  }
  for (const [dx, dy, dz, size] of [
    [0, 7.4, 0, 2.4],
    [1.35, 6.75, 0.5, 1.7],
    [-1.4, 6.85, 0.45, 1.6],
    [0.35, 6.7, 1.4, 1.6],
    [-0.3, 6.8, -1.4, 1.6],
    [1, 7.3, -0.95, 1.5],
  ] as const) {
    bush(part, [trunk[0] + dx, dy + 0.35, trunk[2] + dz], size, detail);
  }
  const corners: readonly Point[] = [
    [west, 0, north],
    [east, 0, north],
    [east, 0, south],
    [west, 0, south],
    [west, 0, 0.72],
  ];
  for (const corner of corners) {
    log(part, corner, lift(corner, y + 1.15), 0.11, detail);
    lashing(part, lift(corner, y - 0.28), 0.135, detail);
    // Struts lean in to the trunk.
    if (detail < 2) {
      log(
        part,
        lift(corner, y - 0.45),
        [trunk[0] + (corner[0] - trunk[0]) * 0.15, 1.5, trunk[2] + (corner[2] - trunk[2]) * 0.15],
        0.06,
        detail,
      );
    }
  }
  const up = (index: number) => lift(corners[index] as Point, y);
  netting(part, up(0), up(1), detail);
  netting(part, up(1), up(2), detail);
  netting(part, up(2), up(3), detail);
  if (detail === 2) return;
  // A rope ladder and a swinging tyre-shaped ring hang below for show.
  const ladder = 1.52;
  for (const z of [1.5, 1.95]) rope(part, [ladder, 0.2, z], [ladder, y, z], 0.02);
  for (let rung = 0; rung < 9; rung++) {
    log(part, [ladder, 0.4 + rung * 0.34, 1.45], [ladder, 0.4 + rung * 0.34, 2], 0.025, 1);
  }
}

const WAY = slideOf(definition);
const surface = (z: number) => heightAlong(WAY, z) - 0.045;
const [TOP, FOOT] = [SLIDES.south - 0.02, 6.5];

/** Two slides side by side, down to soft bark. */
function slides(part: Part, detail: Detail): void {
  const count = pick(detail, 64, 28, 12);
  const places = Array.from({ length: count + 1 }, (_, i) => TOP + ((FOOT - TOP) * i) / count);
  const xs = definition.motion.lanes.map((lane) => 5 + lane);
  xs.forEach((x, lane) => {
    const outline: Flat[] =
      detail === 2
        ? [
            [x - 0.58, 0.32],
            [x - 0.5, 0],
            [x + 0.5, 0],
            [x + 0.58, 0.32],
          ]
        : [
            [x - 0.58, 0.34],
            [x - 0.53, 0.12],
            [x - 0.42, 0.015],
            [x - 0.25, 0],
            [x + 0.25, 0],
            [x + 0.42, 0.015],
            [x + 0.53, 0.12],
            [x + 0.58, 0.34],
          ];
    const colour = lane ? '#e8862a' : '#3f9a4c';
    part.add('gloss', carried(outline, places, surface, true), { colour });
    const under = outline.map(([a, up]): Flat => [x + (a - x) * 1.05, up - 0.05]);
    part.add('gloss', carried(under, places, surface), { colour, vary: 0.05 });
    if (detail === 2) return;
    for (const side of [-0.59, 0.59]) {
      part.add(
        'gloss',
        tube(
          places
            .filter((_, index) => index % 2 === 0)
            .map((z): Point => [x + side, surface(z) + 0.33, z]),
          0.04,
          detail === 0 ? 1 : 2,
        ),
        { colour: PAINT.yellow },
      );
    }
  });
  for (const z of [-1.6, 0.6, 2.6]) {
    const y = surface(z) - 0.12;
    log(part, [3.75, y, z], [6.25, y, z], 0.075, detail);
    for (const x of [3.85, 6.15]) {
      log(part, [x, 0, z], [x, y + 0.1, z], 0.085, detail);
      lashing(part, [x, y, z], 0.11, detail);
    }
  }
  // Logs round a bed of bark, which rises to meet the end of the slides.
  part.add(
    'matte',
    sheet(
      pick(detail, 12, 6, 2),
      pick(detail, 8, 4, 2),
      (u, v) => {
        const z = 6 + 2 * v;
        const y = Math.max(0.05, Math.min(0.27, 0.27 - (z - 6.5) * 0.24));
        return [3.7 + 3.3 * u, y, z];
      },
      true,
    ),
    { colour: (x, _, z) => (Math.sin(x * 9) * Math.sin(z * 11) > 0 ? '#8f6239' : '#7d5330') },
  );
  for (const x of [3.66, 7.04]) log(part, [x, 0.12, 5.6], [x, 0.12, 7.9], 0.13, detail);
}

/** A sign carved in wood, between two posts by the front fence. */
function sign(part: Part, detail: Detail): void {
  const [y, z] = [2.15, 7.9];
  for (const x of [-3.3, 3.3]) {
    log(part, [x, 0, z], [x, 3.05, z], 0.13, detail);
    lashing(part, [x, 2.55, z], 0.155, detail);
    lashing(part, [x, 1.78, z], 0.155, detail);
    if (detail < 2) lantern(part, [x, 3.28, z], 0.42, detail);
  }
  for (let board = 0; board < 3; board++) {
    part.add('wood', rounded([6.5 - (board % 2) * 0.16, 0.335, 0.1], 0.04, detail), {
      at: [0, y + (board - 1) * 0.34, z],
      colour: '#8a5a34',
      vary: 0.12,
    });
  }
  for (const [face, turn] of [
    [0.05, 0],
    [-0.05, Math.PI],
  ] as const) {
    letters(
      part,
      'ROPE BRIDGES',
      { at: [0, y, z + face], turn: [0, turn, 0], height: 0.5, colour: PAINT.cream },
      detail,
    );
  }
}

/** A pool with stones, lily pads and ducks, under the long bridge. */
function pool(part: Part, detail: Detail): void {
  const [x, z] = [-0.4, -5.3];
  const edge = (angle: number, grow: number): Flat => {
    const wave = 1 + Math.sin(angle * 3 + 1) * 0.1 + Math.sin(angle * 5) * 0.05;
    return [x + Math.cos(angle) * 2.75 * grow * wave, z + Math.sin(angle) * 1.75 * grow * wave];
  };
  const sides = pick(detail, 40, 20, 12);
  const disc = (grow: number, y: number, colour: string, material: 'gloss' | 'matte') =>
    part.add(
      material,
      sheet(sides, 1, (u, v) => {
        const [px, pz] = edge(u * Math.PI * 2, grow * (0.02 + 0.98 * v));
        return [px, y, pz];
      }),
      { colour },
    );
  disc(1.1, 0.04, '#b79a68', 'matte');
  disc(0.98, 0.055, '#2f86ad', 'gloss');
  const stones = pick(detail, 26, 14, 8);
  for (let index = 0; index < stones; index++) {
    const [px, pz] = edge((index / stones) * Math.PI * 2, 1.04);
    const size = 0.17 + ((index * 7) % 5) * 0.035;
    part.add('matte', clump([size, size * 0.65, size * 0.85], pick(detail, 9, 6, 5), 5, 0.16), {
      at: [px, 0.08, pz],
      turn: [0, index * 1.7, 0],
      colour: index % 3 ? '#9a9a92' : '#83857f',
      vary: 0.12,
    });
  }
  if (detail === 2) return;
  for (const [dx, dz, size] of [
    [-1.6, 0.3, 0.24],
    [-1.25, 0.65, 0.18],
    [1.5, -0.5, 0.25],
    [1.15, -0.8, 0.17],
    [0.2, 0.95, 0.2],
  ] as const) {
    part.add('leaf', new CylinderGeometry(size, size, 0.015, 14, 1, false, 0.3, 5.7), {
      at: [x + dx, 0.07, z + dz],
      turn: [0, dx * 3, 0],
      colour: '#4d8f45',
      vary: 0.1,
    });
  }
  for (const [dx, dz, turn] of [
    [0.7, 0.35, 0.6],
    [-0.4, -0.4, 2.2],
    [-0.05, -0.75, 2.6],
  ] as const) {
    part.join(bird('duck', detail), { at: [x + dx, 0.05, z + dz], turn: [0, turn, 0] });
  }
}

function toadstool(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  part.add('matte', new CylinderGeometry(0.05, 0.08, 0.26, pick(detail, 10, 6, 4)), {
    at: [x, y + 0.13 * size, z],
    size,
    colour: PAINT.cream,
  });
  part.add(
    'gloss',
    new SphereGeometry(0.2, pick(detail, 16, 9, 6), pick(detail, 8, 5, 3), 0, Math.PI * 2, 0, 1.6),
    { at: [x, y + 0.22 * size, z], size: [size, size * 0.8, size], colour: '#c8372b' },
  );
  if (detail > 0) return;
  for (let spot = 0; spot < 7; spot++) {
    const [turn, tilt] = [spot * 2.4, 0.35 + (spot % 3) * 0.35];
    part.add('gloss', new SphereGeometry(0.032, 7, 5), {
      at: [
        x + Math.sin(turn) * Math.sin(tilt) * 0.2 * size,
        y + (0.22 + Math.cos(tilt) * 0.16) * size,
        z + Math.cos(turn) * Math.sin(tilt) * 0.2 * size,
      ],
      size,
      colour: PAINT.white,
    });
  }
}

function grounds(part: Part, detail: Detail): void {
  lawn(part, 20.7, 17.7, 0.03, detail);
  // Bark paths from the way in and to the way out.
  for (const x of [-6, 6]) {
    part.box(
      'matte',
      [1.9, 0.05, x < 0 ? 1.3 : 1.2],
      { at: [x, 0.025, x < 0 ? 8.2 : 8.3], colour: '#8f6239' },
      0.5,
    );
  }
  fenceRound(part, 10.3, 8.8, [-6, 6], detail);
  archway(part, [-6, 0, 8.8], true, detail);
  archway(part, [6, 0, 8.8], false, detail);
  for (const [x, z, size] of [
    [-8.8, 6.1, 1.2],
    [-8.7, -1, 1.25],
    [-8.8, -7, 1.15],
    [8.7, -6.9, 1.25],
    [8.8, 0.6, 1.2],
    [8.9, 6.6, 1.1],
  ] as const) {
    orchardTree(part, [x, 0, z], size, detail);
  }
  for (const [x, z, size] of [
    [-3.2, 6.9, 0.85],
    [2.4, 6.7, 0.8],
    [-9.3, 2.7, 0.8],
    [8.9, -3.4, 0.95],
    [2.2, -7.9, 0.75],
    [-3.6, -7.7, 0.95],
    [2.6, 3, 0.75],
    [8.6, 3.8, 0.8],
    [-4.2, 0.2, 0.7],
  ] as const) {
    bush(part, [x, 0.03, z], size, detail);
  }
  for (const [x, z, size] of [
    [-3.9, 5.7, 1.3],
    [-3.55, 5.95, 0.85],
    [2.1, 4.6, 1.15],
    [2.45, 4.35, 0.75],
    [-8.3, -3.1, 1.2],
    [8.2, -1.6, 1.25],
    [8.5, -1.35, 0.8],
  ] as const) {
    toadstool(part, [x, 0.03, z], size, detail);
  }
  for (const [x, z, size] of [
    [-7.9, 7.6, 0.85],
    [3.3, -3, 0.9],
    [2.75, -3.2, 0.75],
  ] as const) {
    barrel(part, [x, 0.03, z], size, detail);
  }
  // A camp fire that is only for show, with logs to sit on.
  if (detail < 2) {
    const [x, z] = [-0.6, 5.3];
    for (let index = 0; index < 9; index++) {
      const angle = (index / 9) * Math.PI * 2;
      part.add('matte', clump([0.13, 0.1, 0.12], 7, 5, 0.15), {
        at: [x + Math.sin(angle) * 0.48, 0.08, z + Math.cos(angle) * 0.48],
        colour: '#8d8c86',
        vary: 0.12,
      });
    }
    for (let index = 0; index < 5; index++) {
      const angle = (index / 5) * Math.PI * 2;
      log(
        part,
        [x + Math.sin(angle) * 0.34, 0.08, z + Math.cos(angle) * 0.34],
        [x + Math.sin(angle) * 0.03, 0.62, z + Math.cos(angle) * 0.03],
        0.05,
        detail,
        BARK,
      );
    }
    log(part, [x - 1.5, 0.2, z - 0.6], [x - 1.3, 0.2, z + 0.75], 0.17, detail);
    log(part, [x + 1.3, 0.2, z - 0.7], [x + 1.5, 0.2, z + 0.65], 0.17, detail);
  }
  tufts(
    part,
    Array.from({ length: 70 }, (_, index): Flat => {
      const angle = index * 2.4;
      const out = Math.sqrt((index + 3) / 73);
      return [Math.sin(angle) * out * 9.7, Math.cos(angle) * out * 8.3];
    }).filter(
      ([x, z]) =>
        Math.hypot((x + 0.4) / 3.3, (z + 5.3) / 2.2) > 1 &&
        !(Math.abs(Math.abs(x) - 6) < 1.3 && z > 5) &&
        Math.hypot(x - 0.35, z - 0.55) > 1.2,
    ),
    0.03,
    detail,
    ['#f2c53a', PAINT.white, '#d9629a', '#7a6bc9'],
  );
}

function rails(part: Part, detail: Detail): void {
  const run = (tower_: Tower, from: Flat, to: Flat) =>
    netting(part, [from[0], tower_.y, from[1]], [to[0], tower_.y, to[1]], detail);
  // Each platform is closed all round, apart from where riders step on and off.
  const { west: aw, east: ae, north: an, south: as } = NET;
  run(NET, [aw, as], [aw, an]);
  run(NET, [aw, an], [ae, an]);
  run(NET, [ae, 3.75], [ae, as]);
  run(NET, [aw, as], [-6.85, as]);
  run(NET, [-5.15, as], [ae, as]);
  const { west: bw, east: be, north: bn, south: bs } = LOOKOUT;
  run(LOOKOUT, [bw, bs], [bw, bn]);
  run(LOOKOUT, [bw, bn], [be, bn]);
  run(LOOKOUT, [be, bn], [be, -5.95]);
  run(LOOKOUT, [be, -4.85], [be, bs]);
  run(LOOKOUT, [bw, bs], [-6, bs]);
  const { west: cw, east: ce, north: cn, south: cs } = SLIDES;
  run(SLIDES, [cw, cs], [cw, -4.85]);
  run(SLIDES, [cw, -5.95], [cw, cn]);
  run(SLIDES, [cw, cn], [ce, cn]);
  run(SLIDES, [ce, cn], [ce, cs]);
  // Posts and a high bar over the tops of the slides, to hold while sitting down.
  const { y } = SLIDES;
  beam(part, [cw, y + 2.1, cs], [ce, y + 2.1, cs], 0.12, BARK);
  log(part, [5, y - 0.3, cs], [5, y + 2.1, cs], 0.06, detail);
}

function build(detail: Detail): Part {
  const part = new Part();
  grounds(part, detail);
  pool(part, detail);
  scramble(part, detail);
  tower(part, NET, PAINT.green, detail);
  treeHouse(part, detail);
  tower(part, LOOKOUT, PAINT.red, detail);
  tower(part, SLIDES, PAINT.yellow, detail);
  rails(part, detail);
  for (const ends of BRIDGES) bridge(part, ends, detail);
  slides(part, detail);
  sign(part, detail);
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.55,
} satisfies ModelSource;
