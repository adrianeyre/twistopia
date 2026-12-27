import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import definition from '../../../src/simulation/content/rides/tractor-trail.json' with { type: 'json' };
import { courseOf } from '../../../src/simulation/rides/course.ts';
import {
  PAINT,
  archway,
  bar,
  barrel,
  beam,
  fenceRound,
  lantern,
  lathe,
  planks,
  railings,
  rounded,
  sheet,
  steps,
  tube,
} from '../kit/fairground.ts';
import { barn, bird, cow, cropRow, fieldFence, pig, scarecrow, sheep, silo } from '../kit/farm.ts';
import type { Crop } from '../kit/farm.ts';
import {
  bale,
  beside,
  bush,
  edging,
  lawn,
  letters,
  orchardTree,
  ribbon,
  tufts,
} from '../kit/grounds.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blend, carve, egg, sculpt, slab } from '../kit/sculpt.ts';

type Point = [number, number, number];

const { motion } = definition;
const { ground, floor: FLOOR } = motion;
const course = courseOf(ground);
const LAP = course.length;
const HALF = ground.width / 2;
const BRIDGE = ground.humps[0] as { at: number; length: number; height: number };
const GRASS = 0.03;

function trail(part: Part, detail: Detail): void {
  const step = pick(detail, 0.6, 1.2, 3);
  part.add(
    'matte',
    ribbon(
      course,
      { from: 0, to: LAP, left: -HALF - 0.12, right: HALF + 0.12, y: FLOOR - 0.012 },
      step,
    ),
    {
      colour: (x, _, z) => (Math.sin(x * 3.1 + z) * Math.sin(z * 2.7) > 0 ? '#a98558' : '#b28f62'),
    },
  );
  if (detail === 2) return;
  // Two ruts, with a strip of grass between them.
  for (const side of [-1, 1]) {
    const middle = side * 0.56;
    part.add(
      'matte',
      ribbon(
        course,
        { from: 0, to: LAP, left: middle - 0.17, right: middle + 0.17, y: FLOOR },
        step,
      ),
      { colour: '#8a6843' },
    );
  }
  part.add(
    'matte',
    ribbon(course, { from: 0, to: LAP, left: -0.16, right: 0.16, y: FLOOR + 0.004 }, step),
    { colour: '#7c9a50' },
  );
  // Logs along both sides, except where the bridge has walls and where people climb aboard.
  const size = 1.9;
  const count = Math.round(LAP / size);
  for (let index = 0; index < count; index++) {
    const [from, to] = [(index / count) * LAP, ((index + 0.96) / count) * LAP];
    for (const side of [-1, 1]) {
      if (Math.abs((from + to) / 2 - BRIDGE.at) < BRIDGE.length / 2) continue;
      if (side > 0 && from > LAP - 21) continue;
      const round = Array.from(
        { length: detail === 0 ? 7 : 5 },
        (_, corner, last = detail === 0 ? 6 : 4) => {
          const angle = (corner / last) * Math.PI * 1.3 - 0.47;
          return [
            side * (HALF + 0.24) - Math.cos(angle) * 0.1,
            FLOOR + 0.05 + Math.sin(angle) * 0.1,
          ] as const;
        },
      );
      part.add('wood', edging(course, { from, to }, round, 1), { colour: '#7d5a39', vary: 0.16 });
    }
  }
}

/** The pond, a stream that leaves it, and a hump-backed bridge over the stream. */
function water(part: Part, detail: Detail): void {
  const [x, z] = [2.5, -4.6];
  const round = pick(detail, 40, 22, 12);
  const shore = (angle: number) => 1 + 0.12 * Math.sin(angle * 3 + 1) + 0.06 * Math.sin(angle * 5);
  const pond = (grow: number, y: number) =>
    sheet(
      round,
      1,
      (u, v) => {
        const angle = u * Math.PI * 2;
        const reach = shore(angle) * v;
        return [
          x + Math.sin(angle) * (1.5 + grow) * reach,
          y,
          z + Math.cos(angle) * (2.15 + grow) * reach,
        ];
      },
      true,
    );
  part.add('matte', pond(0.2, GRASS + 0.008), { colour: '#b59a6a' });
  part.add('glass', pond(0, GRASS + 0.016), { colour: '#3f87a6' });
  // The stream goes under the bridge to a drinking pool in the field.
  for (const [wide, y, material, colour] of [
    [0.62, GRASS + 0.01, 'matte', '#b59a6a'],
    [0.45, GRASS + 0.02, 'glass', '#3f87a6'],
  ] as const) {
    part.add(
      material,
      sheet(1, pick(detail, 14, 7, 3), (u, v) => {
        const along = 1.4 - v * 5;
        const bend = Math.sin(along * 1.3) * 0.16;
        const grow = wide * (1 + Math.max(0, v - 0.72) * 2.4);
        return [along, y, z + 0.1 + bend + (0.5 - u) * 2 * grow];
      }),
      { colour },
    );
  }
  // Parapets of warm stone follow the hump.
  const stones = pick(detail, 13, 9, 3);
  for (const side of [-1, 1]) {
    for (let stone = 0; stone < stones; stone++) {
      const at = BRIDGE.at + ((stone + 0.5) / stones - 0.5) * BRIDGE.length * 0.94;
      const spot = beside(course, at, side * (HALF + 0.24), 0);
      const { heading } = course.at(at);
      const top = spot[1] + 0.42;
      part.box('matte', [0.24, top + 0.05, (BRIDGE.length * 0.94) / stones - 0.012], {
        at: [spot[0], top / 2, spot[2]],
        turn: [0, heading, 0],
        colour: stone % 2 ? '#b5a88f' : '#a79a82',
        vary: 0.08,
      });
      part.box('matte', [0.34, 0.08, (BRIDGE.length * 0.94) / stones - 0.01], {
        at: [spot[0], top + 0.03, spot[2]],
        turn: [0, heading, 0],
        colour: '#c9bda4',
      });
    }
    // The dark mouth of the arch.
    const mouth = beside(course, BRIDGE.at, side * (HALF + 0.365), 0);
    part.add(
      'matte',
      new CylinderGeometry(0.42, 0.42, 0.03, pick(detail, 20, 12, 8), 1, false, 0, Math.PI),
      {
        at: [mouth[0], GRASS + 0.02, z + 0.1],
        turn: [0, 0, Math.PI / 2],
        colour: '#2c2a26',
      },
    );
  }
  if (detail === 2) return;
  // Reeds, bulrushes and lilies.
  for (const [angle, count] of [
    [0.4, 5],
    [2.5, 4],
    [5.5, 5],
  ] as const) {
    for (let reed = 0; reed < count; reed++) {
      const turn = angle + reed * 0.13;
      const reach = shore(turn) * 0.98;
      const at: Point = [
        x + Math.sin(turn) * 1.5 * reach,
        GRASS,
        z + Math.cos(turn) * 2.15 * reach,
      ];
      const tall = 0.62 + (reed % 3) * 0.16;
      bar(part, 'leaf', at, [at[0] + 0.03, tall, at[2]], 0.012, '#6b8f3e', 2);
      part.add('wood', new CylinderGeometry(0.03, 0.03, 0.16, 7), {
        at: [at[0] + 0.03, tall, at[2]],
        colour: '#5f3a20',
      });
    }
  }
  for (const [dx, dz, size] of [
    [0.5, 1.1, 0.2],
    [0.75, 0.8, 0.14],
    [-0.6, -1.2, 0.18],
    [-0.3, -1.45, 0.13],
  ] as const) {
    part.add(
      'leaf',
      new CylinderGeometry(size, size, 0.012, pick(detail, 14, 8, 6), 1, false, 0.3, 5.7),
      {
        at: [x + dx, GRASS + 0.03, z + dz],
        colour: '#5f9a4c',
      },
    );
    part.add('cloth', new SphereGeometry(size * 0.32, 8, 5), {
      at: [x + dx, GRASS + 0.05, z + dz],
      colour: '#f3b6c6',
    });
  }
}

function animals(part: Part, detail: Detail): void {
  const put = (what: Part, x: number, z: number, turn: number, size = 1, y = GRASS) =>
    part.join(what, { at: [x, y, z], turn: [0, turn, 0], size });
  // Cows in the long field between two legs of the trail.
  fieldFence(
    part,
    [
      [-4.85, GRASS, 2.9],
      [-2.35, GRASS, 2.9],
      [-2.35, GRASS, -2.2],
    ],
    detail,
  );
  fieldFence(
    part,
    [
      [-4.85, GRASS, 2.9],
      [-4.85, GRASS, -7],
      [-2.35, GRASS, -7],
      [-2.35, GRASS, -6.6],
    ],
    detail,
  );
  put(cow('#2b2623', detail), -3.7, 1.2, -1.9, 0.92);
  put(cow('#8a4f2c', detail), -3.5, -1.8, 2.6, 0.92);
  put(cow('#2b2623', detail), -3.9, -6, 3.6, 0.72);
  // Sheep share the orchard.
  fieldFence(
    part,
    [
      [7.35, GRASS, 1.4],
      [10.65, GRASS, 1.4],
      [10.65, GRASS, -7.4],
      [7.35, GRASS, -7.4],
      [7.35, GRASS, 1.4],
    ],
    detail,
  );
  for (const [x, z, turn, size] of [
    [8.1, 0.5, 0.7, 1],
    [9.7, -0.6, -1.4, 0.95],
    [8.3, -3, 2.4, 1.05],
    [9.9, -5, -0.6, 0.9],
    [8.1, -5.9, 1.9, 0.62],
    [8.6, -6.5, 1.2, 0.6],
  ] as const) {
    put(sheep(detail), x, z, turn, size);
  }
  orchardTree(part, [9.1, GRASS, -1.8], 0.85, detail, PAINT.red);
  orchardTree(part, [9.6, GRASS, -6.6], 0.75, detail, PAINT.red);
  // Pigs in a muddy sty beside the barn.
  part.add(
    'matte',
    sheet(
      pick(detail, 22, 12, 8),
      1,
      (u, v) => {
        const angle = u * Math.PI * 2;
        const reach = v * (1 + 0.1 * Math.sin(angle * 4));
        return [
          -11.3 + Math.sin(angle) * 1.9 * reach,
          GRASS + 0.01,
          -2.1 + Math.cos(angle) * 0.95 * reach,
        ];
      },
      true,
    ),
    { colour: '#7d5d42' },
  );
  fieldFence(
    part,
    [
      [-13.7, GRASS, -1],
      [-8.7, GRASS, -1],
      [-8.7, GRASS, -3.3],
      [-13.7, GRASS, -3.3],
      [-13.7, GRASS, -1],
    ],
    detail,
  );
  put(pig(detail), -12, -1.9, 0.6);
  put(pig(detail), -10.6, -2.4, -2.2, 0.9);
  put(pig(detail), -9.6, -1.7, 1.7, 0.5);
  put(pig(detail), -9.9, -2.9, 1.1, 0.48);
  // Ducks on the pond, and hens round the barn.
  for (const [x, z, turn, size] of [
    [2.6, -3.9, 0.7, 1.15],
    [3.1, -5.2, 2.2, 1.1],
    [2.2, -5.4, 2.6, 0.6],
    [1.9, -5.1, 2.4, 0.6],
    [1.85, -5.6, 2.8, 0.6],
  ] as const) {
    put(bird('duck', detail), x, z, turn, size, GRASS - 0.02);
  }
  for (const [x, z, turn] of [
    [-9.2, -6.4, 0.4],
    [-9.7, -5.4, 2.2],
    [-8.7, -5.2, -1.1],
    [6.5, 9.9, 0.8],
    [7.2, 10.3, -2],
  ] as const) {
    put(bird('hen', detail), x, z, turn, 1.1);
  }
}

function fields(part: Part, detail: Detail): void {
  const row = (crop: Crop, x: number, z: number, length: number, turn = Math.PI / 2) =>
    part.join(cropRow(crop, length, detail), { at: [x, GRASS, z], turn: [0, turn, 0] });
  // In the strips between the bends and the station.
  row('sunflower', 2.4, 2.45, 7.4);
  row('pumpkin', 2.4, 3.3, 7.6);
  row('cabbage', 2.4, 4.1, 7.8);
  row('corn', -8.8, 2.5, 4.2);
  row('corn', -8.8, 3.3, 4.2);
  row('cabbage', -8.8, 4.1, 4.4);
  row('corn', 1.6, -10.6, 4.6);
  row('corn', 1.6, -9.8, 4.6);
  row('corn', 1.6, -9, 4.6);
  part.join(scarecrow(detail), { at: [4.4, GRASS, -9.9], turn: [0, 0.5, 0], size: 1.1 });
  for (const [x, z, turn, y] of [
    [-13.4, -10.2, 0.05, 0],
    [-12.3, -10.2, -0.05, 0],
    [-11.2, -10.25, 0.1, 0],
    [-12.8, -10.2, 0, 0.46],
    [-11.8, -10.2, 0.1, 0.46],
    [-12.3, -10.2, 0, 0.92],
    [9, 3, 0.1, 0],
    [9.9, 3.5, 0.9, 0],
    [8.3, 3.7, -0.2, 0],
  ] as const) {
    bale(part, [x, GRASS + y, z], turn, detail);
  }
  part.join(barn(detail), { at: [-12.2, GRASS, -6.6] });
  part.join(silo(detail), { at: [-8.95, GRASS, -8.7] });
  for (const [x, z, size] of [
    [14, -10.6, 0.9],
    [13.9, 9.6, 0.8],
    [-14, 10.6, 0.9],
    [-8.4, -10.8, 0.7],
    [-3.4, -10.9, 0.95],
    [-4.8, -11.1, 0.75],
    [7.4, -11.1, 0.7],
    [10.4, -11.1, 0.85],
    [-14.1, 4.6, 0.6],
  ] as const) {
    bush(part, [x, GRASS, z], size, detail);
  }
  tufts(
    part,
    Array.from({ length: 90 }, (_, index) => {
      const [x, z, wide, deep] = [
        [-3.6, -2, 0.9, 4.6],
        [9, -3, 1.3, 4],
        [2.6, -1.4, 1.5, 0.35],
        [-2, 11, 1.8, 0.4],
        [0, -11, 14, 0.3],
        [2.5, -7.6, 1.6, 0.5],
      ][index % 6] as [number, number, number, number];
      return [x + Math.sin(index * 12.9) * wide, z + Math.sin(index * 7.3 + 1) * deep] as const;
    }),
    GRASS,
    detail,
    [PAINT.white, PAINT.yellow, '#e98ba3', PAINT.red],
  );
}

/** A long wooden platform beside the trail, with a sign and bunting. */
function station(part: Part, detail: Detail): void {
  const [left, right, near, far, top] = [-12.2, 10.6, HALF + 6.2 + 0.32, 9.5, 0.42];
  const middle = (left + right) / 2;
  planks(
    part,
    [middle, top, (near + far) / 2],
    [right - left, far - near],
    PAINT.pine,
    detail,
    0.09,
  );
  for (const z of [near + 0.08, far - 0.06]) {
    part.box(
      'wood',
      [right - left, top - 0.1, 0.1],
      { at: [middle, top / 2 - 0.04, z], colour: PAINT.darkOak },
      1.5,
    );
  }
  for (const x of [-4.5, 4.5]) {
    steps(part, { x, front: 10.5, back: far, width: 1.7, top }, PAINT.pine, detail);
  }
  railings(
    part,
    [
      [
        [left, top, near + 0.1],
        [left, top, far - 0.05],
        [-5.5, top, far - 0.05],
      ],
      [
        [-3.5, top, far - 0.05],
        [3.5, top, far - 0.05],
      ],
      [
        [5.5, top, far - 0.05],
        [right, top, far - 0.05],
        [right, top, near + 0.1],
      ],
    ],
    detail,
  );
  // Posts carry a rope of bunting along the back of the platform.
  const posts = [-12, -8.25, -5.6, -3.4, 0, 3.4, 5.6, 8.1, 10.4];
  posts.forEach((x, index) => {
    beam(part, [x, top, far - 0.05], [x, 2.75, far - 0.05], 0.12, PAINT.oak);
    if (index % 2 === 0) lantern(part, [x, 2.98, far - 0.05], 0.42, detail);
    const next = posts[index + 1];
    if (next === undefined) return;
    const sag = (share: number): Point => [
      x + (next - x) * share,
      2.68 - Math.sin(share * Math.PI) * 0.26,
      far - 0.05,
    ];
    if (detail < 2) {
      part.add('cloth', tube([sag(0), sag(0.25), sag(0.5), sag(0.75), sag(1)], 0.012, 2), {
        colour: PAINT.white,
      });
    }
    const flags = Math.round((next - x) / 0.34);
    for (let each = 0; each < flags; each++) {
      if (detail === 2) break;
      const [a, b] = [sag((each + 0.12) / flags), sag((each + 0.88) / flags)];
      const tip: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.27, far - 0.02];
      const colour = [PAINT.red, PAINT.cream, PAINT.green, PAINT.yellow][each % 4] ?? PAINT.red;
      for (const back of [false, true]) {
        part.add(
          'cloth',
          sheet(1, 1, (u, v) => (v === 1 ? (u ? tip : tip) : u ? b : a), !back),
          { colour },
        );
      }
    }
  });
  // The name, on boards between two posts.
  part.add('wood', rounded([7.7, 1, 0.12], 0.05, detail), {
    at: [0, 3.3, far - 0.05],
    colour: '#7a4a28',
  });
  part.add('gold', rounded([7.86, 1.12, 0.07], 0.04, detail), {
    at: [0, 3.3, far - 0.07],
    colour: '#e2c17a',
  });
  for (const x of [-3.95, 3.95])
    beam(part, [x, top, far - 0.06], [x, 4, far - 0.06], 0.17, PAINT.oak);
  for (const face of [0, Math.PI]) {
    letters(
      part,
      'TRACTOR TRAIL',
      {
        at: [0, 3.31, far - 0.05 + (face ? -0.08 : 0.08)],
        turn: [0, face, 0],
        height: 0.57,
        colour: PAINT.cream,
      },
      detail,
    );
  }
  if (detail === 2) return;
  // Milk churns, crates of apples and barrels.
  for (const [x, z, size] of [
    [-11.5, 8.95, 1],
    [-11.05, 9.05, 0.9],
    [9.9, 8.95, 1],
  ] as const) {
    part.add(
      'metal',
      lathe(
        [
          [0, 0],
          [0.17, 0],
          [0.18, 0.05],
          [0.18, 0.42],
          [0.1, 0.55],
          [0.1, 0.62],
          [0.14, 0.64],
          [0.14, 0.7],
          [0, 0.71],
        ],
        pick(detail, 18, 10, 6),
      ),
      { at: [x, top, z], size, colour: '#aab2b7' },
    );
  }
  for (const [x, z] of [
    [-1.6, 9],
    [-0.8, 9.05],
    [1.5, 9],
  ] as const) {
    part.box('wood', [0.62, 0.3, 0.42], { at: [x, top + 0.15, z], colour: PAINT.pine, vary: 0.1 });
    for (let apple = 0; apple < 12; apple++) {
      part.add('gloss', new SphereGeometry(0.06, detail === 0 ? 8 : 5, detail === 0 ? 6 : 4), {
        at: [x - 0.21 + (apple % 4) * 0.14, top + 0.33, z - 0.13 + Math.floor(apple / 4) * 0.13],
        colour: apple % 5 ? PAINT.red : '#7fae3c',
      });
    }
  }
  barrel(part, [7.2, top, 9.05], 0.62, detail);
  barrel(part, [-7.4, top, 9.05], 0.62, detail);
}

function farm(detail: Detail): Part {
  const part = new Part();
  lawn(part, 29.6, 23.6, GRASS, detail);
  trail(part, detail);
  water(part, detail);
  fields(part, detail);
  animals(part, detail);
  station(part, detail);
  part.box('matte', [1.9, 0.05, 1.7], { at: [-4.5, GRASS, 11], colour: '#b9a176' });
  part.box('matte', [1.9, 0.05, 1.7], { at: [4.5, GRASS, 11], colour: '#b9a176' });
  fenceRound(part, 14.7, 11.7, [-4.5, 4.5], detail);
  archway(part, [-4.5, 0, 11.7], true, detail);
  archway(part, [4.5, 0, 11.7], false, detail);
  return part;
}

/** A small tractor with a seat for two behind the driver. Its wheels are separate. */
function tractor(body: string, trim: string, detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.05, 0.08, 0.16);
  const bonnet = carve(
    0.03,
    blend(
      0.05,
      slab([0, 0.72, -0.78], [0.25, 0.23, 0.5], 0.09),
      egg([0, 0.86, -0.7], [0.21, 0.13, 0.54]),
      slab([0, 0.78, -0.26], [0.3, 0.3, 0.07], 0.05),
    ),
    slab([0, 0.72, -1.32], [0.18, 0.17, 0.06], 0.02),
  );
  part.add(
    'gloss',
    sculpt(bonnet, [-0.4, 0.4, -1.36], [0.4, 1.16, -0.1], cell, (x, y, z) =>
      z < -1.24 && Math.abs(x) < 0.19 && y < 0.9
        ? '#2a2c30'
        : Math.abs(y - 0.72) < 0.035
          ? trim
          : body,
    ),
  );
  part.box('metal', [0.3, 0.2, 1.1], { at: [0, 0.42, -0.72], colour: '#3b3f45' });
  part.box('metal', [0.94, 0.06, 0.06], { at: [0, 0.29, -0.92], colour: '#3b3f45' });
  part.add('metal', new CylinderGeometry(0.13, 0.13, 0.9, pick(detail, 14, 8, 6)), {
    at: [0, 0.47, 0.34],
    turn: [0, 0, Math.PI / 2],
    colour: '#3b3f45',
  });
  // The floor, and a mudguard over each back wheel.
  part.box('gloss', [0.76, 0.05, 0.6], { at: [0, 0.47, -0.04], colour: trim });
  for (const side of [-1, 1]) {
    const arch = (u: number, v: number): Point => {
      const angle = -1.35 + v * 2.5;
      return [
        side * (0.43 + u * 0.23),
        0.47 + Math.cos(angle) * 0.56,
        0.34 + Math.sin(angle) * 0.56,
      ];
    };
    for (const flip of [false, true]) {
      part.add('gloss', sheet(pick(detail, 3, 2, 1), pick(detail, 12, 7, 4), arch, flip), {
        colour: body,
      });
    }
    part.box('gloss', [0.03, 0.42, 0.62], { at: [side * 0.42, 0.78, 0.36], colour: body });
  }
  // The driver's seat.
  const seat = carve(
    0.03,
    blend(
      0.05,
      slab([0, 0.86, 0.18], [0.23, 0.05, 0.2], 0.045),
      slab([0, 1.02, 0.38], [0.21, 0.17, 0.04], 0.035),
    ),
    egg([0, 1, 0.16], [0.16, 0.09, 0.15]),
  );
  part.add(
    'gloss',
    sculpt(seat, [-0.3, 0.74, -0.1], [0.3, 1.24, 0.5], cell, () => '#24262b'),
  );
  bar(part, 'metal', [0, 0.45, 0.18], [0, 0.84, 0.18], 0.04, '#3b3f45', detail);
  // The bench behind, on a little wooden cart.
  part.box('wood', [1.12, 0.07, 0.86], { at: [0, 0.47, 0.96], colour: PAINT.pine });
  part.box('wood', [1.06, 0.33, 0.4], { at: [0, 0.66, 1.1], colour: PAINT.oak });
  part.add('gloss', rounded([1.04, 0.09, 0.44], 0.035, detail), {
    at: [0, 0.82, 1.08],
    colour: trim,
  });
  part.add('gloss', rounded([1.04, 0.36, 0.08], 0.035, detail), {
    at: [0, 1.06, 1.33],
    colour: trim,
  });
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    part.add(
      'wood',
      tube(
        [
          [side * 0.55, 0.5, 0.66],
          [side * 0.56, 0.86, 0.7],
          [side * 0.56, 1.06, 0.84],
          [side * 0.56, 1.1, 1.28],
          [side * 0.55, 0.5, 1.36],
        ],
        0.026,
        detail === 0 ? 1 : 2,
      ),
      { colour: PAINT.darkOak },
    );
    // Lamps, and rivets round the grille.
    part.add('metal', new CylinderGeometry(0.075, 0.05, 0.1, pick(detail, 14, 9, 6)), {
      at: [side * 0.3, 0.86, -1.14],
      turn: [-Math.PI / 2, 0, 0],
      colour: PAINT.steel,
    });
    part.add('bulb', new SphereGeometry(0.064, pick(detail, 12, 7, 5), pick(detail, 8, 5, 4)), {
      at: [side * 0.3, 0.86, -1.185],
      size: [1, 1, 0.45],
      colour: PAINT.bulb,
    });
  }
  for (let slat = 0; slat < 6; slat++) {
    part.box('metal', [0.34, 0.016, 0.02], {
      at: [0, 0.6 + slat * 0.048, -1.275],
      colour: PAINT.steel,
    });
  }
  part.add('gloss', rounded([0.5, 0.14, 0.1], 0.04, detail), {
    at: [0, 0.42, -1.32],
    colour: trim,
  });
  // A chimney with a flap, the driver's steps and the column up to the wheel.
  bar(part, 'metal', [0.15, 0.95, -0.82], [0.15, 1.5, -0.82], 0.032, '#3b3f45', detail);
  part.add('metal', new CylinderGeometry(0.05, 0.05, 0.22, pick(detail, 12, 8, 5)), {
    at: [0.15, 1.17, -0.82],
    colour: PAINT.steel,
  });
  part.add('metal', new CylinderGeometry(0.042, 0.042, 0.012, 10), {
    at: [0.15, 1.53, -0.8],
    turn: [0.6, 0, 0],
    colour: '#3b3f45',
  });
  const { y, z } = motion.car.steering;
  bar(part, 'metal', [0, 0.95, -0.42], [0, y - 0.015, z - 0.015], 0.02, '#3b3f45', detail);
  for (const x of [-0.12, 0, 0.12]) {
    part.add('glass', new CylinderGeometry(0.04, 0.04, 0.015, 12), {
      at: [x, 0.98, -0.185],
      turn: [Math.PI / 2, 0, 0],
      colour: '#f1ead6',
    });
  }
  // A small basket of flowers on the back.
  part.box('wood', [0.5, 0.18, 0.05], { at: [0, 0.6, 1.4], colour: PAINT.darkOak });
  return part;
}

/** A tyre with deep treads, on a painted wheel. It turns about its X axis. */
function wheel(radius: number, wide: number, lugs: number, colour: string, detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 30, 16, 9);
  part.add('matte', new TorusGeometry(radius * 0.76, radius * 0.2, pick(detail, 8, 6, 4), sides), {
    turn: [0, Math.PI / 2, 0],
    size: [1, 1, (wide / radius) * 2.3],
    colour: '#26272a',
  });
  part.add(
    'gloss',
    lathe(
      [
        [radius * 0.6, -wide * 0.36],
        [radius * 0.5, -wide * 0.12],
        [radius * 0.2, -wide * 0.16],
        [radius * 0.16, -wide * 0.42],
        [0, -wide * 0.44],
      ],
      sides,
    ),
    { turn: [0, 0, Math.PI / 2], colour },
  );
  part.add(
    'gloss',
    lathe(
      [
        [0, wide * 0.44],
        [radius * 0.16, wide * 0.42],
        [radius * 0.2, wide * 0.16],
        [radius * 0.5, wide * 0.12],
        [radius * 0.6, wide * 0.36],
      ],
      sides,
    ),
    { turn: [0, 0, Math.PI / 2], colour },
  );
  if (detail === 2) return part;
  for (let lug = 0; lug < lugs; lug++) {
    for (const side of [-1, 1]) {
      const angle = ((lug + (side > 0 ? 0.5 : 0)) / lugs) * Math.PI * 2;
      part.box('matte', [wide * 0.5, radius * 0.07, radius * 0.13], {
        at: [
          side * wide * 0.24,
          Math.cos(angle) * radius * 0.955,
          Math.sin(angle) * radius * 0.955,
        ],
        turn: [angle, side * 0.5, 0],
        colour: '#202124',
      });
    }
  }
  for (const side of [-1, 1]) {
    for (let bolt = 0; bolt < 6; bolt++) {
      const angle = (bolt / 6) * Math.PI * 2;
      part.add('gold', new SphereGeometry(radius * 0.05, 6, 4), {
        at: [side * wide * 0.16, Math.cos(angle) * radius * 0.35, Math.sin(angle) * radius * 0.35],
        colour: PAINT.gold,
      });
    }
  }
  return part;
}

function steeringWheel(detail: Detail): Part {
  const part = new Part();
  part.add(
    'matte',
    new TorusGeometry(0.16, 0.018, pick(detail, 8, 5, 4), pick(detail, 28, 14, 8)),
    { colour: '#222327' },
  );
  part.add('gloss', new CylinderGeometry(0.035, 0.035, 0.03, pick(detail, 12, 8, 5)), {
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.red,
  });
  for (const angle of [Math.PI / 2, -Math.PI / 6, (-5 * Math.PI) / 6]) {
    bar(
      part,
      'metal',
      [0, 0, 0],
      [Math.cos(angle) * 0.155, Math.sin(angle) * 0.155, 0],
      0.01,
      PAINT.steel,
      detail === 0 ? 1 : 2,
    );
  }
  return part;
}

export default {
  build: (detail) => ({
    static: farm(detail),
    'front-wheel': wheel(0.27, 0.15, 9, PAINT.cream, detail),
    'back-wheel': wheel(0.47, 0.2, 13, PAINT.cream, detail),
    'steering-wheel': steeringWheel(detail),
    'car-0': tractor(PAINT.red, PAINT.cream, detail),
    'car-1': tractor('#2f8a4a', PAINT.yellow, detail),
    'car-2': tractor('#2a6cb0', PAINT.cream, detail),
  }),
  shading: 0.6,
} satisfies ModelSource;
