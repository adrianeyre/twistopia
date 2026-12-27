import { SphereGeometry } from 'three';
import { PAINT, finial, lathe, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { crisp, sweep } from '../kit/plants.ts';

type Point = readonly [number, number, number];

const IRON = '#22304a';
const GLOBES: readonly (readonly [Point, number])[] = [
  [[0, 3.46, 0], 0.21],
  [[-0.46, 2.93, 0], 0.17],
  [[0.46, 2.93, 0], 0.17],
];

function lamp(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 24, 12, 6);
  if (detail === 2) {
    part.add(
      'metal',
      lathe(
        [
          [0.27, 0],
          [0.2, 0.2],
          [0.08, 0.62],
          [0.045, 3.3],
        ],
        5,
      ),
      { colour: IRON },
    );
    part.box('metal', [0.92, 0.05, 0.05], { at: [0, 2.75, 0], colour: IRON }, 2);
  } else {
    part.add(
      'metal',
      lathe(
        crisp([
          [0.28, 0],
          [0.28, 0.07],
          [0.25, 0.1],
          [0.25, 0.17],
          [0.2, 0.21],
          [0.15, 0.3],
          [0.125, 0.48],
          [0.15, 0.56],
          [0.15, 0.61],
          [0.09, 0.68],
          [0.074, 0.76],
        ]),
        sides,
      ),
      { colour: IRON },
    );
    // A fluted column, with a groove at every other side.
    part.add(
      'metal',
      sweep({
        path: [
          [0, 0.74, 0],
          [0, 2, 0],
          [0, 3.19, 0],
        ],
        rows: pick(detail, 8, 3, 0),
        sides: pick(detail, 20, 8, 0),
        radius: (along, side) => (0.072 - along * 0.027) * (detail === 0 && side % 2 ? 0.84 : 1),
      }),
      { colour: IRON },
    );
    for (const [y, radius] of [
      [0.585, 0.155],
      [1.5, 0.07],
      [2.52, 0.06],
      [2.84, 0.056],
    ] as const) {
      part.add(
        'gold',
        lathe(
          [
            [radius * 0.7, -0.035],
            [radius, -0.018],
            [radius + 0.012, 0],
            [radius, 0.018],
            [radius * 0.7, 0.035],
          ],
          sides,
        ),
        { at: [0, y, 0], colour: PAINT.gold },
      );
    }
  }

  for (const [[x, y, z], radius] of GLOBES) {
    const bottom = y - radius;
    part.add('bulb', new SphereGeometry(radius, pick(detail, 20, 10, 6), pick(detail, 14, 7, 4)), {
      at: [x, y, z],
      colour: '#fff1cf',
    });
    if (detail === 2) continue;
    // A gallery that holds the globe, and a small crown on top.
    part.add(
      'gold',
      lathe(
        [
          [0.02, -0.09],
          [0.045, -0.07],
          [0.035, -0.045],
          [radius * 0.55, 0],
          [radius * 0.68, 0.05],
          [radius * 0.62, 0.05],
        ],
        sides,
      ),
      { at: [x, bottom, z], colour: PAINT.gold },
    );
    part.add(
      'metal',
      lathe(
        [
          [radius * 0.5, -0.035],
          [radius * 0.46, -0.005],
          [0.03, 0.025],
          [0, 0.03],
        ],
        sides,
      ),
      { at: [x, y + radius, z], colour: IRON },
    );
    finial(part, [x, y + radius + 0.02, z], x === 0 ? 0.075 : 0.055, detail);
    if (x === 0) continue;
    const side = Math.sign(x);
    // The arm swings out and up, with a curl beneath it.
    part.add(
      'metal',
      tube(
        [
          [0, 2.5, 0],
          [side * 0.2, 2.46, 0],
          [side * 0.4, 2.52, 0],
          [side * 0.46, 2.68, 0],
        ],
        0.021,
        detail,
      ),
      { colour: IRON },
    );
    part.add(
      'metal',
      tube(
        [
          [side * 0.03, 2.84, 0],
          [side * 0.17, 2.78, 0],
          [side * 0.27, 2.64, 0],
          [side * 0.2, 2.53, 0],
          [side * 0.11, 2.58, 0],
          [side * 0.14, 2.66, 0],
        ],
        0.012,
        detail === 0 ? 1 : detail,
      ),
      { colour: IRON },
    );
    part.add('gold', new SphereGeometry(0.024, pick(detail, 10, 6, 0), pick(detail, 7, 4, 0)), {
      at: [side * 0.145, 2.665, 0],
      colour: PAINT.gold,
    });
  }
  return part;
}

export default {
  build: (detail) => ({ static: lamp(detail) }),
  shading: 0.3,
} satisfies ModelSource;
