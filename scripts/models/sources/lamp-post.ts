import { PAINT, bar, finial, lantern, lathe, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const IRON = '#23423a';

function lamp(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 20, 10, 6);
  part.add(
    'metal',
    lathe(
      [
        [0.26, 0],
        [0.26, 0.12],
        [0.2, 0.16],
        [0.17, 0.42],
        [0.19, 0.48],
        [0.12, 0.56],
        [0.085, 0.7],
        [0.07, 1.5],
        [0.095, 1.54],
        [0.095, 1.6],
        [0.062, 1.66],
        [0.05, 3.1],
        [0.09, 3.16],
        [0.06, 3.24],
        [0, 3.26],
      ],
      sides,
    ),
    { colour: IRON },
  );
  if (detail < 2) {
    for (const side of [-1, 1]) {
      part.add(
        'metal',
        tube(
          [
            [0, 2.75, 0],
            [side * 0.3, 2.72, 0],
            [side * 0.42, 2.92, 0],
            [side * 0.3, 3.05, 0],
            [side * 0.2, 2.94, 0],
          ],
          0.022,
          detail,
        ),
        { colour: IRON },
      );
    }
    bar(part, 'gold', [-0.36, 2.62, 0], [0.36, 2.62, 0], 0.025, PAINT.gold, detail);
  }
  lantern(part, [0, 3.62, 0], 0.85, detail);
  finial(part, [0, 4.18, 0], 0.1, detail);
  return part;
}

export default {
  build: (detail) => ({ static: lamp(detail) }),
  shading: 0.4,
} satisfies ModelSource;
