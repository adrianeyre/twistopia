import { CylinderGeometry } from 'three';
import { PAINT, bar, rounded } from '../kit/fairground.ts';
import { burger } from '../kit/food.ts';
import { COUNTER, kiosk, menuBoard, shelves } from '../kit/kiosk.ts';
import { pick } from '../kit/part.ts';
import type { Detail, ModelSource, Part } from '../kit/part.ts';

function inside(part: Part, detail: Detail): void {
  const heights = shelves(part, detail);
  if (detail === 2) return;
  const sides = pick(detail, 16, 9, 6);
  heights.forEach((height, row) => {
    for (let index = 0; index < 7; index++) {
      const x = -0.92 + index * 0.31;
      if (row === 0) {
        // Buns, waiting on the lowest shelf.
        part.add('gloss', new CylinderGeometry(0.075, 0.1, 0.1, sides), {
          at: [x, height + 0.07, -1.02],
          colour: '#d9984b',
          vary: 0.1,
        });
      } else {
        part.add('gloss', new CylinderGeometry(0.05, 0.05, 0.24, sides), {
          at: [x, height + 0.14, -1.02],
          colour: index % 2 ? '#b8241f' : '#e3a92c',
        });
        part.add('gloss', new CylinderGeometry(0.012, 0.045, 0.08, sides), {
          at: [x, height + 0.3, -1.02],
          colour: PAINT.white,
        });
      }
    }
  });
  // The grill, with burgers on it and a hood above.
  part.add('metal', rounded([1.0, 0.24, 0.5], 0.03, detail), {
    at: [-0.62, COUNTER + 0.02, 0.45],
    colour: '#4a4f55',
  });
  for (let index = 0; index < 8; index++) {
    part.add('matte', new CylinderGeometry(0.075, 0.075, 0.03, sides), {
      at: [-1.0 + (index % 4) * 0.25, COUNTER + 0.155, 0.33 + Math.floor(index / 4) * 0.22],
      colour: '#5f3420',
      vary: 0.15,
    });
  }
  bar(part, 'metal', [-0.62, 2.2, 0.3], [-0.62, 2.6, 0.3], 0.13, PAINT.steel, detail);
  part.add('metal', new CylinderGeometry(0.18, 0.52, 0.26, 4), {
    at: [-0.62, 2.12, 0.3],
    turn: [0, Math.PI / 4, 0],
    colour: PAINT.steel,
  });
  for (const [index, colour] of ['#c8322a', '#e3a92c', '#6b3a20'].entries()) {
    part.add('gloss', new CylinderGeometry(0.035, 0.04, 0.17, sides), {
      at: [0.4 + index * 0.11, COUNTER + 0.1, 1.0],
      colour,
    });
    part.add('gloss', new CylinderGeometry(0.008, 0.03, 0.06, sides), {
      at: [0.4 + index * 0.11, COUNTER + 0.21, 1.0],
      colour,
    });
  }
  menuBoard(part, [0.92, 1.95, 0.93], 0, detail);
}

export default {
  build: (detail) => ({
    static: kiosk(
      { main: '#d9622b', trim: PAINT.darkRed, sign: burger, signSize: 8.2, signLift: 0.12, inside },
      detail,
    ),
  }),
  shading: 0.55,
} satisfies ModelSource;
