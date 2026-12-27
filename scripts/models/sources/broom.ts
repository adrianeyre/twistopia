import { CylinderGeometry } from 'three';
import { soft } from '../kit/buildings.ts';
import { PAINT, bar, lathe } from '../kit/fairground.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/**
 * A street sweeper's brush, held upright. The hand is at the origin, and `GROUND` is how far the
 * hand of a typical adult is above the ground. The brush runs front to back, clear of the feet.
 */
const GROUND = -0.84;
const TOP = 0.62;

function broom(detail: Detail): Part {
  const part = new Part();
  const neck = GROUND + 0.2;
  bar(part, 'wood', [0, neck, 0], [0, TOP, 0], 0.0145, '#c08a4e', detail === 0 ? 0 : detail);
  const length = 0.32;
  part.add('wood', soft([0.062, 0.045, length], 0.012, detail), {
    at: [0, GROUND + 0.145, 0],
    colour: PAINT.red,
  });
  if (detail === 2) {
    part.box('matte', [0.07, 0.125, length + 0.02], {
      at: [0, GROUND + 0.0625, 0],
      colour: '#d9b15f',
    });
    return part;
  }
  part.add(
    'metal',
    lathe(
      [
        [0.034, GROUND + 0.162],
        [0.034, GROUND + 0.18],
        [0.021, GROUND + 0.2],
        [0.019, GROUND + 0.27],
        [0.0145, GROUND + 0.275],
      ],
      pick(detail, 14, 7, 0),
    ),
    { colour: PAINT.steel },
  );
  // Rounded end, with a grip in the park's colours.
  part.add(
    'gloss',
    lathe(
      [
        [0.0145, TOP - 0.2],
        [0.0185, TOP - 0.195],
        [0.0185, TOP - 0.02],
        [0.013, TOP - 0.004],
        [0, TOP],
      ],
      pick(detail, 12, 7, 0),
    ),
    { colour: PAINT.red },
  );
  // Tufts of bristles, which spread out towards the ground.
  const [rows, columns] = detail === 0 ? [3, 13] : [2, 6];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const across = (row / (rows - 1) - 0.5) * 2;
      const along = ((column + 0.5) / columns - 0.5) * 2;
      const tall = 0.128 - random() * 0.008;
      const size = pick(detail, 0.0135, 0.026, 0);
      part.add(
        'matte',
        new CylinderGeometry(size * 0.75, size * 1.15, tall, pick(detail, 6, 4, 0), 1),
        {
          at: [across * 0.028, GROUND + 0.128 - tall / 2, along * (length / 2 - 0.006)],
          turn: [-along * 0.16, 0, across * 0.16],
          colour: '#d9b15f',
          vary: 0.14,
        },
      );
    }
  }
  return part;
}

export default {
  build: (detail) => ({ item: broom(detail) }),
  shading: 0.3,
} satisfies ModelSource;
