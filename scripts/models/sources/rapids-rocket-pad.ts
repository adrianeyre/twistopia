import { CylinderGeometry, TorusGeometry } from 'three';
import { ripple, turned } from '../kit/boats.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import { block } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { PAINT, bar, lathe, sheet } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob } from '../kit/round.ts';

/** A rocket on its launch table. The channel runs underneath, and its engines are full of water. */
const [WHITE, RED, BLUE, YELLOW, STEEL] = ['#f4f7f9', '#e2382c', '#24478f', '#ffc21f', '#a9b5bf'];
const [CONCRETE, WATER, FOAM] = ['#c3c6c4', '#3f9fbf', '#eef8fb'];
/** The table that the rocket stands on. A boat needs 4.2 m under it. */
const [UNDER, TABLE] = [5.6, 6.3];
const FOOT = 7.9;
const BOOSTER = 3.35;

/** Radius of the rocket at a height above its foot. */
const BODY: readonly (readonly [number, number])[] = [
  [0, 0],
  [1.0, 0],
  [1.42, 0.7],
  [1.62, 2.2],
  [1.68, 4.4],
  [1.6, 6.6],
  [1.36, 8.8],
  [0.98, 10.7],
  [0.6, 12.1],
  [0.24, 13.2],
  [0.06, 13.8],
  [0, 13.85],
];

function rocket(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 48, 24, 12);
  turned(
    part,
    [
      [BLUE, BODY.slice(0, 3)],
      [WHITE, BODY.slice(2, 8)],
      [RED, BODY.slice(7)],
    ],
    sides,
  );
  // Two rows of squares round the bottom.
  const squares = pick(detail, 16, 16, 8);
  for (let row = 0; row < 2; row++) {
    for (let index = row; index < squares; index += 2) {
      const [from, to] = [(index / squares) * Math.PI * 2, ((index + 1) / squares) * Math.PI * 2];
      part.add(
        'gloss',
        sheet(pick(detail, 4, 2, 1), 1, (u, v) => {
          const angle = from + (to - from) * u;
          return [Math.sin(angle) * 1.69, 1.5 + (row + v) * 0.62, Math.cos(angle) * 1.69];
        }),
        { colour: BLUE },
      );
    }
  }
  for (const [y, radius] of [
    [0.75, 1.46],
    [2.85, 1.67],
    [10.6, 1.02],
  ] as const) {
    part.add('metal', new TorusGeometry(radius, 0.06, 6, sides), {
      at: [0, y, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: STEEL,
    });
  }
  // Round windows, one above another on each side.
  for (const angle of [0, Math.PI]) {
    for (const [y, size] of [
      [8.4, 0.42],
      [6.6, 0.5],
      [4.8, 0.42],
    ] as const) {
      const radius = y > 8 ? 1.42 : y > 6 ? 1.6 : 1.67;
      const at: Point = [Math.sin(angle) * radius, y, Math.cos(angle) * radius];
      part.add('gloss', new TorusGeometry(size, 0.09, 8, pick(detail, 26, 14, 8)), {
        at,
        turn: [0, angle, 0],
        colour: YELLOW,
      });
      part.add('glow', blob(detail, 18), {
        at,
        turn: [0, angle, 0],
        size: [size, size, 0.12],
        colour: '#9fe6ff',
      });
    }
  }
  // Four swept fins.
  const fin = polygon([
    [1.2, 0.5],
    [2.9, -0.9],
    [3.1, 0.6],
    [2.4, 2.2],
    [1.5, 3.6],
  ]);
  for (let index = 0; index < 4; index++) {
    part.add('gloss', cutout(fin, 0.16, detail), {
      turn: [0, (index / 4) * Math.PI * 2 + Math.PI / 4, 0],
      colour: index % 2 ? BLUE : RED,
    });
  }
  part.add('bulb', blob(detail, 14), { at: [0, 13.95, 0], size: 0.2, colour: PAINT.bulb });
  return part;
}

/** A small rocket at the side, with water rushing out of it. */
function booster(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 28, 14, 7);
  turned(
    part,
    [
      [
        BLUE,
        [
          [0, 0],
          [0.5, 0],
          [0.62, 0.3],
        ],
      ],
      [
        WHITE,
        [
          [0.62, 0.3],
          [0.62, 4.6],
        ],
      ],
      [
        RED,
        [
          [0.62, 4.6],
          [0.46, 5.5],
          [0.2, 6.2],
          [0, 6.4],
        ],
      ],
    ],
    sides,
  );
  for (const y of [0.9, 4.1]) {
    part.add('gloss', new CylinderGeometry(0.64, 0.64, 0.3, sides, 1, true), {
      at: [0, y, 0],
      colour: YELLOW,
    });
  }
  part.add(
    'metal',
    lathe(
      [
        [0.3, 0],
        [0.34, -0.3],
        [0.58, -0.95],
        [0.52, -0.95],
        [0.28, -0.3],
      ],
      sides,
    ),
    { colour: STEEL },
  );
  return part;
}

/** Water that pours down out of an engine. */
function plume(part: Part, [x, , z]: Point, from: number, detail: Detail): void {
  const [across, down] = [pick(detail, 26, 14, 7), pick(detail, 12, 6, 2)];
  part.add(
    'water',
    sheet(
      across,
      down,
      (u, v) => {
        const angle = u * Math.PI * 2;
        const wave = 1 + 0.09 * Math.sin(angle * 5 + v * 5);
        const radius = (0.42 + 0.42 * v ** 1.6) * wave;
        return [
          x + Math.sin(angle) * radius,
          from + (0.2 - from) * v,
          z + Math.cos(angle) * radius,
        ];
      },
      true,
    ),
    { colour: WATER },
  );
  // White water, where it lands.
  const lumps = pick(detail, 22, 12, 5);
  for (let index = 0; index < lumps; index++) {
    const angle = index * 2.4;
    const reach = 0.62 + (index % 4) * 0.13;
    const size = 0.17 + (index % 3) * 0.08;
    part.add('matte', blob(detail, 10), {
      at: [x + Math.sin(angle) * reach, 0.3 + (index % 5) * 0.07, z + Math.cos(angle) * reach],
      size: [size, size * 0.8, size],
      colour: FOAM,
    });
  }
}

/** The tower beside the rocket, made of steel bars, with arms that hold on to it. */
function gantry(part: Part, detail: Detail): void {
  const [x, z, half, top] = [-5.5, 0, 0.72, 20.4];
  const corners: readonly (readonly [number, number])[] = [
    [-half, -half],
    [half, -half],
    [half, half],
    [-half, half],
  ];
  for (const [dx, dz] of corners) {
    bar(part, 'gloss', [x + dx, 0.1, z + dz], [x + dx, top, z + dz], 0.085, RED, detail);
  }
  const floors = pick(detail, 13, 13, 5);
  for (let floor = 0; floor <= floors; floor++) {
    const y = 0.4 + ((top - 0.4) * floor) / floors;
    const next = y + (top - 0.4) / floors;
    corners.forEach(([ax, az], index) => {
      const [bx, bz] = corners[(index + 1) % 4] as readonly [number, number];
      bar(part, 'gloss', [x + ax, y, z + az], [x + bx, y, z + bz], 0.05, RED, detail);
      if (floor === floors || detail === 2) return;
      const [from, to] =
        floor % 2
          ? [
              [ax, az],
              [bx, bz],
            ]
          : [
              [bx, bz],
              [ax, az],
            ];
      bar(
        part,
        'gloss',
        [x + (from?.[0] ?? 0), y, z + (from?.[1] ?? 0)],
        [x + (to?.[0] ?? 0), next, z + (to?.[1] ?? 0)],
        0.035,
        RED,
        1,
      );
    });
    if (detail < 2 && floor % 3 === 2) {
      block(part, 'metal', [half * 2.3, 0.08, half * 2.3], [x, y, z], STEEL, detail);
      for (const side of [-1, 1])
        part.add('bulb', blob(detail, 10), {
          at: [x + half * 1.1, y + 0.2, z + side * half * 1.1],
          size: 0.11,
          colour: PAINT.bulb,
        });
    }
  }
  for (const y of [10.4, 14.2, 17.4]) {
    const reach = y > 17 ? -1.3 : -1.62;
    block(
      part,
      'gloss',
      [reach - (x + half), 0.36, 0.5],
      [(x + half + reach) / 2, y, z],
      YELLOW,
      detail,
    );
  }
  bar(part, 'metal', [x, top, z], [x, top + 2.4, z], 0.05, STEEL, detail);
  part.add('glow', blob(detail, 12), { at: [x, top + 2.5, z], size: 0.18, colour: '#ff5a3c' });
}

function build(detail: Detail): Part {
  const part = new Part();
  part.box('matte', [13.6, 0.14, 15.6], { at: [0, 0.05, 0], colour: CONCRETE }, 1.4);
  // Yellow and black edges warn people to keep back.
  const stripes = pick(detail, 26, 14, 0);
  for (let index = 0; index < stripes; index++) {
    const z = -7.5 + (index + 0.5) * (15 / stripes);
    for (const side of [-1, 1]) {
      block(
        part,
        'gloss',
        [0.36, 0.03, (15 / stripes) * 0.98],
        [side * 6.5, 0.125, z],
        index % 2 ? YELLOW : '#23272c',
        detail,
      );
    }
  }
  // The table, on four legs that lean out.
  part.box('gloss', [9.6, TABLE - UNDER, 6.6], { at: [0, (TABLE + UNDER) / 2, 0], colour: BLUE });
  part.box('gloss', [9.9, 0.16, 6.9], { at: [0, TABLE, 0], colour: YELLOW });
  part.box('metal', [9.4, 0.06, 6.4], { at: [0, TABLE + 0.1, 0], colour: STEEL });
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const [top, foot]: [Point, Point] = [
        [side * 4.3, UNDER, end * 2.9],
        [side * 5.0, 0.3, end * 6.2],
      ];
      bar(part, 'gloss', top, foot, 0.32, WHITE, detail);
      part.add('gloss', new CylinderGeometry(0.62, 0.8, 0.4, pick(detail, 20, 10, 6)), {
        at: [foot[0], 0.28, foot[2]],
        colour: RED,
      });
      if (detail < 2) {
        bar(
          part,
          'gloss',
          [side * 4.62, 3.2, end * 4.4],
          [side * 4.62, 3.2, 0],
          0.12,
          STEEL,
          detail,
        );
      }
    }
    block(part, 'gloss', [0.3, 0.3, 5.8], [side * 4.3, UNDER - 0.35, 0], WHITE, detail);
    // A pool under each engine.
    part.add('metal', new TorusGeometry(1.45, 0.14, 8, pick(detail, 40, 20, 10)), {
      at: [side * BOOSTER, 0.16, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: STEEL,
    });
    part.add('water', new CylinderGeometry(1.42, 1.42, 0.1, pick(detail, 40, 20, 10)), {
      at: [side * BOOSTER, 0.15, 0],
      colour: WATER,
    });
    ripple(part, [side * BOOSTER, 0.2, 0], 0.95, FOAM, detail);
    part.join(booster(detail), { at: [side * BOOSTER, TABLE + 1.0, 0] });
    plume(part, [side * BOOSTER, 0, 0], TABLE + 0.1, detail);
    if (detail < 2) {
      for (let light = 0; light < 9; light++) {
        part.add('bulb', blob(detail, 10), {
          at: [side * 4.98, TABLE - 0.05, -3 + light * 0.75],
          size: 0.09,
          colour: PAINT.bulb,
        });
      }
    }
  }
  // The rocket stands on its four fins, with clamps round them.
  part.join(rocket(detail), { at: [0, FOOT, 0] });
  for (let index = 0; index < 4; index++) {
    const angle = (index / 4) * Math.PI * 2 + Math.PI / 4;
    const [x, z] = [Math.cos(angle) * 2.8, -Math.sin(angle) * 2.8];
    block(part, 'gloss', [0.7, 0.7, 0.7], [x, TABLE + 0.42, z], RED, detail, [0, angle, 0]);
  }
  part.add(
    'metal',
    lathe(
      [
        [0.5, 1.5],
        [0.55, 1.2],
        [1.05, 0.12],
        [0.95, 0.12],
        [0.4, 1.3],
      ],
      pick(detail, 32, 16, 8),
    ),
    { at: [0, TABLE + 0.12, 0], colour: '#8b97a1' },
  );
  gantry(part, detail);
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.5,
} satisfies ModelSource;
