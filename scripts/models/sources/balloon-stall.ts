import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, bar, bulb, lathe, rounded, tube } from '../kit/fairground.ts';
import { roundBalloon } from '../kit/keepsakes.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { spread } from '../kit/plants.ts';
import { board, knob, wheel } from '../kit/stands.ts';

/** A painted barrow, with bottles of gas and a great cloud of balloons tied to it. */

type Point = [number, number, number];
const COLOURS = [
  '#d8342c',
  '#f2b632',
  '#2c7fd0',
  '#3fa65a',
  '#e8568f',
  '#7d4fb8',
  '#f07f2a',
  '#4dbccb',
];

function barrow(part: Part, detail: Detail): void {
  const [half, deep] = [0.92, 0.5];
  const [low, high] = [0.56, 1.0];
  // The tray leans out towards the top.
  for (const [z, turn] of [
    [deep, 0.12],
    [-deep, -0.12],
  ] as const) {
    part.add('gloss', rounded([half * 2, high - low, 0.05], 0.015, detail), {
      at: [0, (low + high) / 2, z],
      turn: [turn, 0, 0],
      colour: PAINT.blue,
    });
  }
  for (const side of [-1, 1]) {
    part.add('gloss', rounded([0.05, high - low, deep * 2], 0.015, detail), {
      at: [side * half, (low + high) / 2, 0],
      turn: [0, 0, side * -0.1],
      colour: PAINT.blue,
    });
    part.add('wood', rounded([0.06, 0.07, 1.0], 0.025, detail), {
      at: [side * 0.7, 0.72, -0.98],
      turn: [0.18, 0, 0],
      colour: PAINT.oak,
    });
    if (detail < 2) knob(part, [side * 0.7, 0.81, -1.47], 0.05, detail);
    bar(part, 'metal', [side * 0.74, 0, 0.46], [side * 0.74, 0.58, 0.4], 0.03, PAINT.iron, detail);
    wheel(part, [side * (half + 0.12), 0.5, -0.1], 0.5, PAINT.red, detail, 8);
  }
  bar(part, 'metal', [-half - 0.18, 0.5, -0.1], [half + 0.18, 0.5, -0.1], 0.03, PAINT.iron, detail);
  part.box('wood', [half * 2, 0.05, deep * 2], { at: [0, low, 0], colour: PAINT.darkOak });
  part.add('wood', rounded([half * 2 + 0.16, 0.05, deep * 2 + 0.2], 0.02, detail), {
    at: [0, high, 0],
    colour: PAINT.oak,
  });
  board(part, [0, 0.79, deep + 0.045], [1.44, 0.26], PAINT.cream, detail);
  if (detail === 2) return;
  for (let index = 0; index < 7; index++) {
    part.add('gloss', new SphereGeometry(0.062, pick(detail, 14, 8, 0), pick(detail, 9, 5, 0)), {
      at: [-0.57 + index * 0.19, 0.8 + (index % 2) * 0.03, deep + 0.08],
      size: [1, 1.15, 0.3],
      colour: COLOURS[index % COLOURS.length] as string,
    });
  }
}

function gas(part: Part, detail: Detail): void {
  const sides = pick(detail, 22, 12, 7);
  for (const [x, z, colour, tall] of [
    [0.5, -0.08, '#d0572c', 0.95],
    [0.72, 0.18, '#3a8f7a', 0.75],
  ] as const) {
    part.add(
      'gloss',
      lathe(
        [
          [0, 0],
          [0.13, 0],
          [0.13, tall * 0.8],
          [0.1, tall * 0.92],
          [0.05, tall * 0.97],
          [0.05, tall],
        ],
        sides,
      ),
      { at: [x, 1.02, z], colour },
    );
    if (detail === 2) continue;
    part.add('gold', new CylinderGeometry(0.035, 0.035, 0.1, 10), {
      at: [x, 1.05 + tall, z],
      colour: PAINT.brass,
    });
    part.add('metal', new TorusGeometry(0.055, 0.012, 6, pick(detail, 16, 8, 0)), {
      at: [x, 1.11 + tall, z],
      turn: [Math.PI / 2, 0, 0],
      colour: '#c9302b',
    });
    part.add('gloss', new CylinderGeometry(0.132, 0.132, 0.06, sides, 1, true), {
      at: [x, 1.02 + tall * 0.55, z],
      colour: PAINT.white,
    });
  }
  if (detail === 2) return;
  part.add(
    'matte',
    tube(
      [
        [0.5, 2.0, -0.04],
        [0.44, 1.9, 0.18],
        [0.3, 1.4, 0.3],
        [0.12, 1.1, 0.34],
      ],
      0.014,
      detail,
    ),
    { colour: '#26282b' },
  );
  // A box of balloons that are waiting to be filled, and reels of string.
  part.add('wood', rounded([0.5, 0.12, 0.34], 0.02, detail), {
    at: [-0.5, 1.09, 0.24],
    colour: PAINT.pine,
  });
  for (let index = 0; index < pick(detail, 22, 9, 0); index++) {
    part.add('gloss', new SphereGeometry(0.04, 8, 5), {
      at: [-0.5 + spread(-0.2, 0.2), 1.155, 0.24 + spread(-0.12, 0.12)],
      size: [1.3, 0.45, 0.8],
      turn: [0, random() * 3, 0],
      colour: COLOURS[index % COLOURS.length] as string,
    });
  }
  for (const [x, colour] of [
    [-0.12, '#f4f0e6'],
    [0.06, '#e8568f'],
  ] as const) {
    part.add('cloth', new CylinderGeometry(0.055, 0.055, 0.12, pick(detail, 16, 8, 0)), {
      at: [x, 1.085, 0.32],
      colour,
    });
  }
}

/** Where each balloon of the cloud floats: closest together in the middle. */
function cloud(count: number): Point[] {
  return Array.from({ length: count }, (_, index) => {
    const share = (index + 0.5) / count;
    const up = Math.acos(1 - 1.62 * share);
    const angle = index * 2.39996;
    return [
      Math.sin(up) * Math.cos(angle) * 0.98,
      3.35 + Math.cos(up) * 0.92,
      Math.sin(up) * Math.sin(angle) * 0.98,
    ];
  });
}

function stall(detail: Detail): Part {
  const part = new Part();
  part.add('matte', rounded([2.6, 0.05, 2.5], 0.02, detail), {
    at: [0, 0.015, -0.1],
    colour: '#c9bda6',
  });
  barrow(part, detail);
  gas(part, detail);
  // Every string is tied to a striped pole in the middle of the barrow.
  const knot: Point = [-0.2, 2.05, -0.12];
  const bands = pick(detail, 12, 8, 4);
  for (let index = 0; index < bands; index++) {
    const tall = (knot[1] - 1) / bands;
    part.add('gloss', new CylinderGeometry(0.045, 0.045, tall, pick(detail, 16, 8, 5), 1, true), {
      at: [knot[0], 1 + (index + 0.5) * tall, knot[2]],
      colour: index % 2 ? PAINT.white : PAINT.red,
    });
  }
  knob(part, knot, 0.09, detail);
  const balloons = cloud(pick(detail, 30, 30, 16));
  balloons.forEach(([x, y, z], index) => {
    const size = detail === 2 ? 0.34 : 0.25 + 0.03 * Math.sin(index * 4.1);
    roundBalloon(part, COLOURS[(index * 3) % COLOURS.length] as string, size, [x, y, z], detail);
    if (detail === 2) return;
    part.add(
      'matte',
      tube(
        [
          knot,
          [
            knot[0] + (x - knot[0]) * 0.45,
            knot[1] + (y - size * 1.3 - knot[1]) * 0.62,
            knot[2] + (z - knot[2]) * 0.45,
          ],
          [x, y - size * 1.3, z],
        ],
        0.0045,
        2,
      ),
      { colour: '#f4f0e6' },
    );
  });
  // A few low ones at the corner posts, where children can reach them.
  for (const [index, x] of [-0.98, 0.98].entries()) {
    bar(part, 'gold', [x, 1, 0.5], [x, 1.5, 0.52], 0.018, PAINT.brass, detail);
    roundBalloon(part, COLOURS[index * 3 + 1] as string, 0.19, [x, 1.76, 0.52], detail);
    bulb(part, [x, 1.02, 0.6], 0.045, detail);
  }
  return part;
}

export default {
  build: (detail) => ({ static: stall(detail) }),
  shading: 0.35,
} satisfies ModelSource;
