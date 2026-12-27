import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { soft } from '../kit/buildings.ts';
import { PAINT, bar, planks, railings, rounded, sheet } from '../kit/fairground.ts';
import {
  LYING,
  TURN,
  around,
  bulbLine,
  chair,
  hoopAt,
  plot,
  put,
  shadedApart,
  stairs,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { bushes, nameBoard, shadeTree, turned } from '../kit/thrills.ts';

const TOP = 1.2;
const BARK = '#8a5a34';
const PALE = '#e3bd84';
const RED = '#e0452f';
const CREAM = '#fff3d6';
const TEAL = '#1f8f8a';
const STRIPES = [RED, CREAM, '#f5b52e', CREAM, TEAL, CREAM, '#f2803a', CREAM];

/** One arm of the catapult, from the fork to the tip. */
const arm = (side: number): Point[] => [
  [0, 0.9, -3.2],
  [side * 0.35, 1.7, -3.1],
  [side * 2.3, 3.2, -2.9],
  [side * 4.9, 6.4, -1.9],
  [side * 5.95, 10, -0.6],
  [side * 6, 13.3, 0],
];

/** One turn of rope round something upright. */
function rope(part: Part, radius: number, at: Point, detail: Detail): void {
  part.add(
    'cloth',
    new TorusGeometry(radius, 0.05, pick(detail, 7, 4, 3), pick(detail, 26, 14, 8)),
    { at, turn: LYING, colour: CREAM },
  );
}

function catapult(part: Part, detail: Detail): void {
  const grain = (x: number, y: number, z: number) =>
    Math.sin(y * 9 + Math.sin(x * 6 + z * 5) * 1.4) > 0.55 ? '#7a4d2b' : BARK;
  const post = new Part();
  turned(
    post,
    'wood',
    [
      [1.0, 0.05],
      [0.75, 0.25],
      [0.55, 0.7],
      [0.5, 1.3],
      [0.52, 1.75],
      [0.3, 2.05],
      [0, 2.1],
    ],
    BARK,
    detail,
    { sides: 26, hoops: [[0.58, 0.68]] },
  );
  for (const side of [-1, 1]) {
    const path = arm(side);
    part.add(
      'wood',
      sweep({
        path,
        rows: pick(detail, 60, 30, 12),
        sides: pick(detail, 18, 11, 7),
        radius: (along) => 0.42 - along * 0.14,
      }),
      { colour: grain },
    );
    // Pale rings where the bark has been cut, and a cap of gold at the tip.
    const tip = path[5] as Point;
    part.add('wood', new CylinderGeometry(0.3, 0.3, 0.5, pick(detail, 24, 14, 8)), {
      at: [tip[0], tip[1] - 0.45, tip[2] - 0.06],
      colour: PALE,
    });
    part.add('gold', new CylinderGeometry(0.36, 0.36, 0.2, pick(detail, 24, 14, 8)), {
      at: [tip[0], tip[1] - 0.1, tip[2]],
      colour: PAINT.gold,
    });
    part.add('gloss', new SphereGeometry(0.33, pick(detail, 20, 12, 7), pick(detail, 14, 8, 5)), {
      at: [tip[0], tip[1] + 0.16, tip[2]],
      colour: RED,
    });
    // The band is tied on with cord.
    if (detail < 2)
      for (let turn = 0; turn < 5; turn++)
        rope(part, 0.31, [tip[0], tip[1] - 0.34 - turn * 0.09, tip[2] - 0.05], detail);
    // Strings of lights up the arms, and a prop behind each.
    const from = path[3] as Point;
    if (detail < 2)
      for (let light = 0; light < 16; light++) {
        const share = light / 15;
        const at = share < 0.5 ? share * 2 : share * 2 - 1;
        const [a, b] = (share < 0.5 ? [path[2], path[3]] : [path[3], path[4]]) as [Point, Point];
        part.add('bulb', new SphereGeometry(0.075, 8, 6), {
          at: [
            a[0] + (b[0] - a[0]) * at,
            a[1] + (b[1] - a[1]) * at,
            a[2] + (b[2] - a[2]) * at + 0.42,
          ],
          colour: PAINT.bulb,
        });
      }
    bar(
      part,
      'wood',
      [side * 5.9, 0.06, -5.0],
      [from[0], from[1], from[2] - 0.1],
      0.17,
      '#7a4d2b',
      detail,
    );
    part.add('matte', soft([0.9, 0.3, 0.9], 0.08, detail), {
      at: [side * 5.9, 0.15, -5.0],
      colour: '#9a948a',
    });
  }
  // Rope round the fork.
  if (detail < 2)
    for (let turn = 0; turn < 6; turn++) rope(post, 0.55, [0, 1.05 + turn * 0.1, 0], detail);
  part.join(post, { at: [0, 0, -3.2] });
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 5, depth: 4, doors: [-3, 3], paving: '#8db35f', edge: '#e9d6ae', paths: 0.5 },
    detail,
  );
  catapult(part, detail);
  // A target on the grass, under the ball.
  for (const [radius, colour, y] of [
    [1.95, CREAM, 0.1],
    [1.5, RED, 0.12],
    [1.0, CREAM, 0.14],
    [0.5, RED, 0.16],
  ] as const)
    part.add('gloss', new CylinderGeometry(radius, radius, 0.05, pick(detail, 44, 24, 12)), {
      at: [0, y, 0],
      colour,
    });
  // The landing, made from logs and boards.
  planks(part, [0, TOP, 2.85], [7.7, 1.5], '#c4935a', detail);
  for (const x of [-3.7, -1.9, 0, 1.9, 3.7])
    for (const z of [2.25, 3.45])
      bar(part, 'wood', [x, 0.05, z], [x, TOP - 0.06, z], 0.11, BARK, detail);
  for (const z of [2.12, 3.6])
    bar(part, 'wood', [-3.9, TOP - 0.12, z], [3.9, TOP - 0.12, z], 0.09, BARK, detail);
  for (const x of [-3, 3])
    stairs(part, { x, front: 5.2, back: 3.62, top: TOP, width: 1.5 }, '#b07f4b', detail);
  railings(
    part,
    [
      [
        [-2.2, TOP, 3.52],
        [2.2, TOP, 3.52],
      ],
      [
        [-3.78, TOP, 3.52],
        [-3.78, TOP, 2.2],
        [-2.1, TOP, 2.2],
      ],
      [
        [3.78, TOP, 3.52],
        [3.78, TOP, 2.2],
        [2.1, TOP, 2.2],
      ],
    ],
    detail,
  );
  bulbLine(part, [-2.1, TOP - 0.12, 3.71], [2.1, TOP - 0.12, 3.71], 16, 0.045, detail);
  nameBoard(
    part,
    'PING',
    {
      at: [0, 1.75, 4.9],
      high: 0.5,
      board: TEAL,
      trim: PAINT.gold,
      colour: '#fff0b8',
      material: 'bulb',
      posts: 1.65,
    },
    detail,
  );
  // Old cans on a fence, waiting to be knocked off.
  bar(part, 'wood', [3.4, 1.0, -4.6], [5.2, 1.0, -4.6], 0.1, BARK, detail);
  for (const x of [3.6, 5.0]) bar(part, 'wood', [x, 0.05, -4.6], [x, 1.0, -4.6], 0.1, BARK, detail);
  for (const [index, x] of [3.8, 4.3, 4.8].entries()) {
    const can = new Part();
    turned(
      can,
      'metal',
      [
        [0.16, 0],
        [0.17, 0.02],
        [0.17, 0.42],
        [0.16, 0.44],
        [0, 0.44],
      ],
      PAINT.steel,
      detail,
      { sides: 18 },
    );
    can.add('gloss', new CylinderGeometry(0.176, 0.176, 0.26, pick(detail, 18, 11, 6), 1, true), {
      at: [0, 0.22, 0],
      colour: STRIPES[index * 2] as string,
    });
    part.join(can, { at: [x, 1.09, -4.6] });
  }
  shadeTree(part, [-3.4, 0.05, -4.7], 3.0, detail);
  shadeTree(part, [-6.2, 0.05, -2.6], 2.6, detail);
  shadeTree(part, [6.3, 0.05, -2.3], 2.8, detail);
  bushes(
    part,
    [
      [6.5, 4.6, 0.55],
      [5.7, 5.0, 0.4],
      [-6.5, 4.6, 0.55],
      [-5.7, 5.0, 0.4],
      [-1.3, -5.1, 0.5],
      [1.4, -5.1, 0.45],
      [6.6, 1.2, 0.4],
      [-6.6, 1.2, 0.4],
    ],
    detail,
    undefined,
    '#ffe169',
  );
  return part;
}

/** The bar through the ball, with a pouch at each end that the bands are tied to. */
function axle(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    part.add('metal', new CylinderGeometry(0.12, 0.12, 0.34, pick(detail, 18, 11, 6)), {
      at: [side * 1.96, 0, 0],
      turn: [0, 0, Math.PI / 2],
      colour: PAINT.steel,
    });
    part.add('cloth', soft([0.3, 0.62, 0.5], 0.12, detail), {
      at: [side * 2.08, 0.05, 0],
      colour: '#7b3f22',
    });
    part.add('gold', new CylinderGeometry(0.17, 0.17, 0.12, pick(detail, 18, 11, 6)), {
      at: [side * 2.25, 0.05, 0],
      turn: [0, 0, Math.PI / 2],
      colour: PAINT.gold,
    });
  }
  return part;
}

/** The ball: two striped caps, golden hoops between them, and six seats back to back. */
function ball(detail: Detail): Part {
  const part = new Part();
  const size = 1.74;
  const edge = Math.acos(0.97 / size);
  for (const side of [-1, 1]) {
    const cap = new Part();
    const gores = STRIPES.length * 2;
    for (let gore = 0; gore < gores; gore++) {
      const from = (gore / gores) * TURN;
      for (const [radius, isInside] of [
        [size, false],
        [size - 0.05, true],
      ] as const) {
        cap.add(
          'gloss',
          sheet(
            pick(detail, 5, 3, 1),
            pick(detail, 9, 5, 3),
            (u, v) => {
              const [angle, down] = [from + (u * TURN) / gores, 0.1 + v * (edge - 0.1)];
              return [
                Math.sin(angle) * Math.sin(down) * radius,
                Math.cos(down) * radius,
                Math.cos(angle) * Math.sin(down) * radius,
              ];
            },
            !isInside,
          ),
          { colour: isInside ? CREAM : (STRIPES[gore % STRIPES.length] as string) },
        );
      }
    }
    turned(
      cap,
      'gold',
      [
        [0.38, size - 0.09],
        [0.38, size],
        [0.3, size + 0.05],
        [0, size + 0.06],
      ],
      PAINT.gold,
      detail,
      { sides: 28 },
    );
    hoopAt(cap, 'gold', Math.sin(edge) * size, 0.065, 0.97, PAINT.gold, detail);
    if (detail < 2)
      around(20, (angle) =>
        cap.add('bulb', new SphereGeometry(0.05, 8, 6), {
          at: [Math.sin(angle) * 1.52, 0.97, Math.cos(angle) * 1.52],
          colour: PAINT.bulb,
        }),
      );
    part.join(cap, { turn: [0, 0, (side * -Math.PI) / 2] });
  }
  // Two thin hoops, and struts that hold the bench between the caps.
  const hoops = new Part();
  for (const y of [-0.31, 0.31])
    hoopAt(hoops, 'gold', Math.sqrt(size ** 2 - 0.31 ** 2), 0.035, y, PAINT.gold, detail);
  part.join(hoops, { turn: [0, 0, Math.PI / 2] });
  part.add('gloss', rounded([2.3, 0.14, 1.5], 0.05, detail), { at: [0, -0.76, 0], colour: TEAL });
  bar(part, 'metal', [-1.5, -0.86, 0], [1.5, -0.86, 0], 0.09, PAINT.steel, detail);
  part.add('gloss', rounded([2.0, 0.72, 0.18], 0.06, detail), { at: [0, -0.34, 0], colour: TEAL });
  for (const x of [-0.31, 0.31])
    bar(part, 'metal', [x, -0.8, 0], [x, -1.69, 0], 0.05, PAINT.steel, detail);
  for (let seat = 0; seat < 3; seat++)
    for (const face of [1, -1]) {
      put(
        part,
        chair(
          {
            shell: seat === 1 ? RED : '#f5b52e',
            pad: CREAM,
            trim: TEAL,
            bar: 'harness',
            high: 0.94,
          },
          detail,
        ),
        [(seat - 1) * 0.62, -0.6, face * 0.42],
        face > 0 ? Math.PI : 0,
      );
    }
  if (detail < 2)
    part.add('bulb', new SphereGeometry(0.14, 14, 10), { at: [0, 0.95, 0], colour: '#ffe08a' });
  bar(part, 'gold', [-1.35, 0.95, 0], [1.35, 0.95, 0], 0.035, PAINT.gold, detail);
  return part;
}

/** One length of rubber, which stretches along Y. */
function band(detail: Detail): Part {
  const part = new Part();
  part.add('matte', new CylinderGeometry(0.13, 0.13, 1.0, pick(detail, 14, 9, 5), 1, true), {
    colour: RED,
  });
  for (const x of [-0.1, 0.1])
    part.add('matte', new CylinderGeometry(0.05, 0.05, 1.0, pick(detail, 8, 5, 3), 1, true), {
      at: [x, 0, 0.09],
      colour: '#ff8a5c',
    });
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  axle: axle(detail),
  ball: ball(detail),
  band: band(detail),
})) satisfies ModelSource;
