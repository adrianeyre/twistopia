import { CylinderGeometry, SphereGeometry } from 'three';
import { PAINT, rounded } from '../kit/fairground.ts';
import { drink } from '../kit/food.ts';
import { COUNTER, kiosk, menuBoard, shelves } from '../kit/kiosk.ts';
import { pick } from '../kit/part.ts';
import type { Detail, ModelSource, Part } from '../kit/part.ts';

const BOTTLES = ['#e0607e', '#f0a02c', '#62a944', '#2f8fb3', '#8a5fb0'];

function inside(part: Part, detail: Detail): void {
  const heights = shelves(part, detail);
  if (detail === 2) return;
  const sides = pick(detail, 14, 8, 5);
  heights.forEach((height, row) => {
    for (let index = 0; index < 10; index++) {
      const [x, colour] = [
        -0.97 + index * 0.215,
        BOTTLES[(index + row) % BOTTLES.length] as string,
      ];
      part.add('gloss', new CylinderGeometry(0.05, 0.05, 0.2, sides), {
        at: [x, height + 0.12, -1.02],
        colour,
      });
      part.add('gloss', new CylinderGeometry(0.018, 0.045, 0.07, sides), {
        at: [x, height + 0.255, -1.02],
        colour,
      });
      part.add('metal', new CylinderGeometry(0.022, 0.022, 0.03, sides), {
        at: [x, height + 0.3, -1.02],
        colour: PAINT.gold,
      });
    }
  });
  // Two juice tanks with taps, a bowl of oranges and a tower of cups.
  for (const [x, colour] of [
    [-0.95, '#f0a02c'],
    [-0.6, '#e0607e'],
  ] as const) {
    part.add('gloss', rounded([0.28, 0.14, 0.3], 0.02, detail), {
      at: [x, COUNTER + 0.09, 0.72],
      colour: PAINT.white,
    });
    part.add('gloss', new CylinderGeometry(0.13, 0.13, 0.38, sides * 2), {
      at: [x, COUNTER + 0.35, 0.72],
      colour,
    });
    part.add('metal', new CylinderGeometry(0.14, 0.14, 0.04, sides * 2), {
      at: [x, COUNTER + 0.55, 0.72],
      colour: PAINT.steel,
    });
    part.add('metal', new CylinderGeometry(0.014, 0.014, 0.09, 8), {
      at: [x, COUNTER + 0.12, 0.9],
      colour: PAINT.steel,
    });
  }
  part.add('wood', new CylinderGeometry(0.19, 0.12, 0.1, sides * 2), {
    at: [0.1, COUNTER + 0.07, 0.95],
    colour: PAINT.oak,
  });
  for (let index = 0; index < 8; index++) {
    const angle = index * 2.4;
    const out = index < 6 ? 0.1 : 0.03;
    part.add('gloss', new SphereGeometry(0.055, sides, 8), {
      at: [
        0.1 + Math.sin(angle) * out,
        COUNTER + (index < 6 ? 0.14 : 0.21),
        0.95 + Math.cos(angle) * out,
      ],
      colour: index % 3 ? '#ef8f22' : '#f2cb3c',
    });
  }
  for (let index = 0; index < 6; index++) {
    part.add('matte', new CylinderGeometry(0.032, 0.041, 0.12, sides, 1, true), {
      at: [0.52, COUNTER + 0.08 + index * 0.035, 1.0],
      colour: index % 2 ? PAINT.white : '#2f8fb3',
    });
  }
  menuBoard(part, [0.92, 1.95, 0.93], 0, detail);
}

export default {
  build: (detail) => ({
    static: kiosk(
      { main: '#2f8fb3', trim: PAINT.yellow, sign: drink, signSize: 4.6, signLift: 0.24, inside },
      detail,
    ),
  }),
  shading: 0.55,
} satisfies ModelSource;
