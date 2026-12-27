import { CylinderGeometry, SphereGeometry } from 'three';
import { PAINT, bar, rounded } from '../kit/fairground.ts';
import { iceCream } from '../kit/food.ts';
import { COUNTER, kiosk, menuBoard, shelves } from '../kit/kiosk.ts';
import { pick } from '../kit/part.ts';
import type { Detail, ModelSource, Part } from '../kit/part.ts';

const FLAVOURS = ['#f6b8c6', '#fff0cf', '#7b4b2e', '#a9d8a4', '#e0607e', '#f3d06a'];

function inside(part: Part, detail: Detail): void {
  const heights = shelves(part, detail);
  if (detail === 2) return;
  // Tubs of ice cream on the shelves, and an open freezer behind the counter.
  heights.slice(0, 2).forEach((height, row) => {
    for (let index = 0; index < 6; index++) {
      const x = -0.9 + index * 0.36;
      part.add('gloss', new CylinderGeometry(0.12, 0.1, 0.2, pick(detail, 18, 10, 6)), {
        at: [x, height + 0.12, -1.02],
        colour: PAINT.white,
      });
      part.add('gloss', new SphereGeometry(0.115, pick(detail, 16, 9, 6), 8), {
        at: [x, height + 0.21, -1.02],
        size: [1, 0.6, 1],
        colour: FLAVOURS[(index + row * 2) % FLAVOURS.length] as string,
      });
    }
  });
  // A stack of cones in a holder, and a soft-serve machine.
  for (const [x, count] of [
    [0.86, 5],
    [1.02, 4],
  ] as const) {
    for (let index = 0; index < count; index++) {
      part.add('matte', new CylinderGeometry(0.045, 0.008, 0.16, pick(detail, 14, 8, 5), 1, true), {
        at: [x, COUNTER + 0.1 + index * 0.05, 0.86],
        turn: [Math.PI, 0, 0],
        colour: '#d79a55',
      });
    }
  }
  part.add('metal', rounded([0.5, 0.8, 0.46], 0.05, detail), {
    at: [-0.82, COUNTER + 0.32, 0.55],
    colour: '#dfe5e8',
  });
  part.add('gloss', rounded([0.4, 0.2, 0.03], 0.01, detail), {
    at: [-0.82, COUNTER + 0.55, 0.785],
    colour: PAINT.pink,
  });
  for (const x of [-0.95, -0.82, -0.69]) {
    bar(
      part,
      'metal',
      [x, COUNTER + 0.34, 0.8],
      [x, COUNTER + 0.2, 0.83],
      0.018,
      PAINT.steel,
      detail,
    );
    part.add('gloss', new SphereGeometry(0.026, 10, 8), {
      at: [x, COUNTER + 0.38, 0.81],
      colour: '#23262a',
    });
  }
  menuBoard(part, [0.92, 1.95, 0.93], 0, detail);
}

export default {
  build: (detail) => ({
    static: kiosk(
      { main: '#e58fa6', trim: PAINT.teal, sign: iceCream, signSize: 4.4, signLift: 0.2, inside },
      detail,
    ),
  }),
  shading: 0.55,
} satisfies ModelSource;
