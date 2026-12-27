import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { soft } from '../kit/buildings.ts';
import { PAINT, bar, flag, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import {
  LYING,
  TURN,
  around,
  bulbLine,
  bulbRing,
  chair,
  hoopAt,
  plot,
  put,
  round,
  shadedApart,
  star,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { bear } from '../kit/sweets.ts';
import { flowerBed, mast, nameBoard, rays, shadeTree, turned } from '../kit/thrills.ts';

/** The top of the mast, as in the Ride's definition. The steel flower opens above it. */
const MAST = 24.6;
/** From the middle out to the seats, and up to the edge of a parachute from its basket. */
const OUT = 4;
const EDGE = 4.0;
const CANOPIES = 6;
const CREAM = '#fbf2dc';
const TEAL = '#1f8f8c';
const RED = '#d8392f';
const SILKS = [
  ['#e2453b', CREAM],
  ['#f3a52c', CREAM],
  ['#2c8fc9', CREAM],
  ['#3f9f5a', CREAM],
  ['#e2453b', '#f6c63c'],
  ['#6b54b5', CREAM],
] as const;

/** Where the middle of each basket is, as an angle from the front. */
const basketAngle = (index: number): number => ((index + 0.5) / CANOPIES) * TURN;

/** The steel flower at the top: curved ribs, a ring of bulbs, and a star on a spire. */
function flower(part: Part, detail: Detail): void {
  turned(
    part,
    'gloss',
    [
      [0.9, MAST - 0.1],
      [1.35, MAST + 0.15],
      [1.35, MAST + 0.6],
      [1.1, MAST + 0.75],
      [0.8, MAST + 1.3],
      [0.7, MAST + 2.1],
      [0.95, MAST + 2.25],
      [0.95, MAST + 2.4],
      [0.5, MAST + 2.6],
      [0.16, MAST + 3.3],
      [0.06, MAST + 4.3],
      [0, MAST + 4.35],
    ],
    (_, y) => (y > MAST + 2.2 ? RED : CREAM),
    detail,
    {
      sides: 36,
      hoops: [
        [1.36, MAST + 0.2],
        [1.36, MAST + 0.56],
        [0.96, MAST + 2.32],
      ],
    },
  );
  around(CANOPIES * 2, (angle, index) => {
    const long = index % 2 ? 1 : 0;
    const spin = angle + TURN / 24;
    const at = (share: number): Point =>
      round(
        spin,
        1.0 + share * 3.6,
        MAST + 0.45 + Math.sin(share * Math.PI * 0.8) * 1.5 - share * 0.5,
      );
    if (long || detail < 2)
      part.add(
        'gloss',
        tube([at(0), at(0.25), at(0.5), at(0.75), at(1)], long ? 0.11 : 0.07, detail === 0 ? 1 : 2),
        { colour: long ? TEAL : CREAM },
      );
    part.add(
      'bulb',
      new SphereGeometry(long ? 0.16 : 0.11, pick(detail, 12, 7, 4), pick(detail, 8, 5, 3)),
      { at: at(1.02), colour: PAINT.bulb },
    );
    if (detail < 2)
      for (let lamp = 1; lamp < 8; lamp++) {
        const [x, y, z] = at(lamp / 8);
        part.add('bulb', new SphereGeometry(0.05, 7, 5), {
          at: [x, y + 0.13, z],
          colour: PAINT.bulb,
        });
      }
  });
  hoopAt(part, 'gloss', 3.05, 0.07, MAST + 1.46, RED, detail);
  hoopAt(part, 'gloss', 4.6, 0.09, MAST + 0.83, RED, detail);
  bulbRing(part, 4.7, MAST + 0.83, 56, 0.06, detail);
  for (const face of [0, Math.PI])
    part.add('bulb', star(5, 0.55, 0.23, 0.13), {
      at: [0, MAST + 4.75, face ? -0.02 : 0.02],
      turn: [0, face, 0],
      colour: PAINT.bulb,
    });
}

/** A hut like a little aerodrome's, with a balcony on its roof. */
function hut(detail: Detail): Part {
  const part = new Part();
  part.add('gloss', rounded([2.0, 1.75, 1.5], 0.12, detail), { at: [0, 0.92, 0], colour: CREAM });
  part.add('gloss', rounded([2.16, 0.16, 1.66], 0.06, detail), { at: [0, 1.82, 0], colour: TEAL });
  part.add('gloss', rounded([2.06, 0.2, 1.56], 0.05, detail), { at: [0, 0.2, 0], colour: TEAL });
  part.add('gloss', soft([0.55, 1.2, 0.06], 0.03, detail), {
    at: [-0.5, 0.75, 0.75],
    colour: TEAL,
  });
  part.add('bulb', soft([0.75, 0.55, 0.06], 0.03, detail), {
    at: [0.42, 1.15, 0.75],
    colour: '#ffe2a0',
  });
  part.add('glass', new CylinderGeometry(0.55, 0.62, 0.7, pick(detail, 8, 8, 6)), {
    at: [0.2, 2.25, 0],
    colour: '#bfe0e8',
  });
  part.add(
    'gloss',
    lathe(
      [
        [0.72, 0],
        [0.68, 0.1],
        [0.2, 0.34],
        [0, 0.36],
      ],
      pick(detail, 16, 8, 6),
    ),
    { at: [0.2, 2.58, 0], colour: RED },
  );
  return part;
}

/** A windsock, filled by the wind. */
function windsock(part: Part, [x, , z]: Point, detail: Detail): void {
  bar(part, 'metal', [x, 0.05, z], [x, 4.4, z], 0.06, CREAM, detail);
  for (let band = 0; band < 5; band++) {
    const [a, b] = [0.36 - band * 0.045, 0.36 - (band + 1) * 0.045];
    part.add('cloth', new CylinderGeometry(b, a, 0.42, pick(detail, 16, 9, 6), 1, true), {
      at: [x + 0.3 + band * 0.41, 4.25 - band * 0.05 - band * band * 0.012, z],
      turn: [0, 0, -Math.PI / 2 - 0.1],
      colour: band % 2 ? CREAM : '#ee6f2a',
    });
  }
  if (detail < 2)
    part.add('metal', new TorusGeometry(0.36, 0.025, 6, 20), {
      at: [x + 0.1, 4.27, z],
      turn: [0, Math.PI / 2, 0],
      colour: PAINT.steel,
    });
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 5, depth: 5, doors: [-3, 3], paving: '#84b25c', edge: '#efe4c8', paths: 1.2 },
    detail,
  );
  // The landing ground: rays of light and dark grass, with a target under every parachute.
  part.add('matte', new CylinderGeometry(6.1, 6.1, 0.03, pick(detail, 64, 32, 16)), {
    at: [0, 0.085, 0],
    colour: '#e6d6ad',
  });
  rays(part, { radius: 5.95, count: 24, colours: ['#97c46b', '#74a550'], y: 0.1 }, detail);
  for (let index = 0; index < CANOPIES; index++) {
    const [x, , z] = round(basketAngle(index), OUT, 0);
    for (const [radius, colour, y] of [
      [1.55, CREAM, 0.125],
      [1.18, SILKS[index]?.[0] ?? RED, 0.14],
      [0.78, CREAM, 0.155],
      [0.4, SILKS[index]?.[0] ?? RED, 0.17],
    ] as const) {
      part.add('gloss', new CylinderGeometry(radius, radius, 0.03, pick(detail, 40, 20, 10)), {
        at: [x, y, z],
        colour,
      });
    }
  }
  turned(
    part,
    'gloss',
    [
      [1.75, 0.1],
      [1.75, 0.28],
      [1.6, 0.38],
      [1.0, 0.42],
    ],
    CREAM,
    detail,
    { sides: 40, hoops: [[1.76, 0.24]] },
  );
  bulbRing(part, 1.68, 0.38, 26, 0.05, detail);
  mast(
    part,
    { at: [0, 0.2, 0], high: MAST, half: 0.68, bays: 16, colour: CREAM, brace: TEAL, thick: 0.085 },
    detail,
  );
  part.add('metal', new CylinderGeometry(0.2, 0.2, MAST, pick(detail, 14, 8, 5)), {
    at: [0, MAST / 2 + 0.2, 0],
    colour: '#7c868d',
  });
  around(4, (angle) => {
    const [x, , z] = round(angle + TURN / 8, 1.06, 0);
    bulbLine(part, [x, 1, z], [x, MAST, z], 44, 0.055, detail);
  });
  flower(part, detail);
  put(part, hut(detail), [-5.7, 0.05, 5.2], 0.5);
  windsock(part, [5.9, 0, 5.6], detail);
  nameBoard(
    part,
    'PARACHUTE',
    {
      at: [0, 2.6, 6.85],
      high: 0.42,
      board: TEAL,
      trim: CREAM,
      colour: '#ffe39a',
      material: 'bulb',
      posts: 2.2,
    },
    detail,
  );
  flowerBed(
    part,
    [0, 0.05, 6.6],
    [3.2, 0.7],
    '#e4d6b4',
    ['#e8433c', '#f6c637', '#ffffff', '#f08bb0'],
    detail,
  );
  flowerBed(part, [6.6, 0.05, 0], [0.7, 3.2], '#e4d6b4', ['#e8433c', '#f6c637', '#ffffff'], detail);
  flowerBed(
    part,
    [-6.6, 0.05, 0],
    [0.7, 3.2],
    '#e4d6b4',
    ['#2c8fc9', '#f6c637', '#ffffff'],
    detail,
  );
  flowerBed(
    part,
    [0, 0.05, -6.6],
    [3.2, 0.7],
    '#e4d6b4',
    ['#f08bb0', '#f6c637', '#ffffff'],
    detail,
  );
  shadeTree(part, [-5.6, 0.05, -5.6], 3.6, detail);
  shadeTree(part, [5.7, 0.05, -5.6], 3.2, detail);
  flag(part, [-6.7, 0.08, 6.7], 3.2, RED, detail);
  return part;
}

/** One parachute with its basket for two. The basket is at the origin, and faces +Z. */
function parachute(silk: readonly [string, string], detail: Detail): Part {
  const part = new Part();
  const gores = pick(detail, 12, 12, 6);
  const wide = 1.76;
  const crown = (u: number, v: number, gore: number): Point => {
    const angle = ((gore + u) / gores) * TURN;
    const puff = 1 + Math.sin(u * Math.PI) * 0.055 * v;
    const lean = v * Math.PI * 0.53;
    const scallop = Math.sin(u * Math.PI) * 0.13 * v ** 5;
    return [
      Math.sin(angle) * Math.sin(lean) * wide * puff,
      EDGE + 0.1 + Math.cos(lean) * 1.42 + scallop,
      Math.cos(angle) * Math.sin(lean) * wide * puff,
    ];
  };
  const [across, down] = [pick(detail, 4, 2, 1), pick(detail, 9, 5, 2)];
  for (let gore = 0; gore < gores; gore++) {
    const colour = silk[gore % 2] as string;
    part.add(
      'cloth',
      sheet(across, down, (u, v) => crown(u, v, gore)),
      { colour },
    );
    part.add(
      'cloth',
      sheet(
        across,
        Math.ceil(down / 2),
        (u, v) => {
          const [x, y, z] = crown(u, v, gore);
          return [x * 0.985, y - 0.02, z * 0.985];
        },
        true,
      ),
      { colour },
    );
    // Lines from every seam down to the ring over the basket.
    const [x, y, z] = crown(0, 1, gore);
    if (detail < 2)
      bar(
        part,
        'cloth',
        [x * 0.99, y, z * 0.99],
        [x * 0.19, 1.95, z * 0.19],
        0.014,
        '#efe6cc',
        detail === 0 ? 1 : 2,
      );
  }
  part.add('gold', new SphereGeometry(0.17, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
    at: [0, EDGE + 1.54, 0],
    colour: PAINT.gold,
  });
  part.add('gold', new TorusGeometry(0.34, 0.045, pick(detail, 8, 6, 4), pick(detail, 24, 14, 8)), {
    at: [0, 1.93, 0],
    turn: LYING,
    colour: PAINT.gold,
  });
  // Four straps hold the basket.
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      bar(
        part,
        'cloth',
        [x * 0.24, 1.93, z * 0.24],
        [x * 0.42, -0.4, z * 0.4],
        0.026,
        '#7a5230',
        detail,
      );
  // A hamper for a picnic in the air, and a bear who has come along for it.
  part.add('wood', rounded([0.62, 0.36, 0.4], 0.04, detail), {
    at: [0, -0.24, 0],
    colour: '#c99a5b',
  });
  if (detail < 2) {
    part.add('cloth', soft([0.66, 0.05, 0.44], 0.02, detail), {
      at: [0, -0.05, 0],
      colour: silk[0],
    });
    const own = new Part();
    bear(own, '#a8703f', 1);
    part.join(own, { at: [0, -0.03, 0], size: 0.5 });
  }
  // The basket: a wicker shell round a bench, with a padded rim.
  const weave = (u: number, v: number): Point => {
    const angle = u * TURN;
    const power = (value: number) => Math.sign(value) * Math.abs(value) ** 0.55;
    const swell = 1 - 0.09 * (1 - v) ** 2;
    const front = Math.cos(angle) > 0.25 ? 1 : 0;
    const rim = 0.2 - front * 0.36 * Math.min(1, (Math.cos(angle) - 0.25) * 2.2);
    return [
      power(Math.sin(angle)) * 1.52 * swell,
      -0.46 + v * (rim + 0.46),
      power(Math.cos(angle)) * 0.5 * swell + 0.02,
    ];
  };
  const [round_, rows] = [pick(detail, 44, 22, 10), pick(detail, 5, 2, 1)];
  part.add('wood', sheet(round_, rows, weave), {
    colour: (x, y, z) =>
      (Math.floor((x + z) * 9) + Math.floor(y * 13)) % 2 ? '#b98a50' : '#9c7040',
  });
  part.add(
    'wood',
    sheet(
      round_,
      1,
      (u, v) => {
        const [x, y, z] = weave(u, v);
        return [x * 0.97, y, z * 0.95];
      },
      true,
    ),
    { colour: '#80592f' },
  );
  part.add('wood', rounded([2.9, 0.06, 0.92], 0.02, detail), {
    at: [0, -0.45, 0.02],
    colour: '#80592f',
  });
  const rim = Array.from(
    { length: pick(detail, 20, 12, 8) },
    (_, index, all = pick(detail, 20, 12, 8)) => weave(index / all, 1),
  );
  if (detail < 2)
    part.add('cloth', tube(rim, 0.05, detail === 0 ? 1 : 2, true), { colour: silk[0] });
  return part;
}

function carriage(detail: Detail): Part {
  const part = new Part();
  // The collar that runs on the mast, with an arm out to the crown of each parachute.
  const top = EDGE + 1.1;
  for (const y of [top, top + 1.3])
    turned(
      part,
      'gloss',
      [
        [1.12, y - 0.2],
        [1.4, y - 0.2],
        [1.46, y - 0.12],
        [1.46, y + 0.12],
        [1.4, y + 0.2],
        [1.12, y + 0.2],
        [1.12, y - 0.2],
      ],
      RED,
      detail,
      { sides: 36, hoops: [[1.47, y]] },
    );
  bulbRing(part, 1.5, top + 1.42, 24, 0.05, detail);
  for (let index = 0; index < CANOPIES; index++) {
    const angle = basketAngle(index);
    const [end, start, high]: Point[] = [
      round(angle, OUT, EDGE + 1.6),
      round(angle, 1.4, top + 0.45),
      round(angle, 1.4, top + 1.3),
    ];
    bar(part, 'gloss', start as Point, end as Point, 0.07, CREAM, detail);
    bar(part, 'gloss', high as Point, end as Point, 0.05, CREAM, detail);
    bar(part, 'gloss', round(angle, 1.4, top), round(angle, 1.4, top + 1.3), 0.06, CREAM, detail);
    put(
      part,
      parachute(SILKS[index] ?? SILKS[0], detail),
      round(angle, OUT * Math.cos(TURN / 24), 0),
      angle,
    );
  }
  // Two seats in each basket, exactly where the riders are.
  around(CANOPIES * 2, (_, index) => {
    const angle = ((index + 0.5) / (CANOPIES * 2)) * TURN;
    const silk = SILKS[Math.floor(index / 2)] ?? SILKS[0];
    put(
      part,
      chair({ shell: CREAM, pad: silk[0], trim: TEAL, bar: 'lap', high: 0.78 }, detail),
      round(angle, OUT, 0),
      angle + Math.PI,
    );
  });
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  carriage: carriage(detail),
})) satisfies ModelSource;
