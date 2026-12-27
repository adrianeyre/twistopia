import { HALF, upTo } from '../kit/brush.ts';
import { pad, roundel, still } from '../kit/comforts.ts';
import { PAINT } from '../kit/fairground.ts';
import { cuddlyBear } from '../kit/keepsakes.ts';

/** Sixteen lockers in a row of bright colours. One is open, with a bear inside. Faces +Z. */
const COLOURS = ['#e0622f', '#f2b632', '#4aa564', '#2f8fb3', '#8a5cb8', '#d94f86'];
const [FRONT, WIDE, HIGH, FOOT] = [0.52, 0.62, 0.52, 0.24];
const OPEN = 9;

export default still((b) => {
  pad(b, [2.8, 2.2]);
  b.box('gloss', [0, 1.28, 0], [2.6, 2.24, 0.96], '#38434d');
  for (const index of upTo(16)) {
    const [column, row] = [index % 4, Math.floor(index / 4)];
    const [x, y] = [(column - 1.5) * WIDE, FOOT + (row + 0.5) * HIGH];
    const colour = COLOURS[(column + row * 2) % 6] as string;
    if (index === OPEN) {
      b.box('matte', [x, y, FRONT - 0.03], [WIDE - 0.06, HIGH - 0.06, 0.02], '#141a1f');
      if (b.isNear)
        b.part.join(cuddlyBear(b.detail), {
          at: [x, y - 0.03, FRONT + 0.1],
          turn: [0, Math.PI, 0],
          size: 1.35,
        });
      // Its door has swung right round on its hinges.
      b.box(
        'gloss',
        [x - WIDE / 2 + 0.02, y, FRONT + 0.27],
        [0.04, HIGH - 0.06, WIDE - 0.08],
        colour,
      );
      if (b.isNear)
        b.hoop('gold', [x - WIDE / 2 + 0.07, y, FRONT + 0.46], [0.045, 0.012], PAINT.gold, [
          0,
          HALF,
          0,
        ]);
      continue;
    }
    b.box('gloss', [x, y, FRONT], [WIDE - 0.05, HIGH - 0.05, 0.07], colour);
    if (!b.isNear) continue;
    for (const slot of upTo(3))
      b.box(
        'matte',
        [x - 0.04, y + 0.17 - slot * 0.05, FRONT + 0.037],
        [0.3, 0.018, 0.004],
        '#26303a',
      );
    b.can(
      'gold',
      [x + 0.2, y - 0.02, FRONT + 0.045],
      [0.045, 0.045, 0.03],
      PAINT.gold,
      [HALF, 0, 0],
      14,
    );
    b.box('matte', [x - 0.14, y - 0.14, FRONT + 0.037], [0.17, 0.1, 0.006], '#fff6e2');
    // A key on a band hangs from every other door.
    if (index % 2) continue;
    b.rod(
      'gold',
      [x + 0.2, y - 0.04, FRONT + 0.07],
      [x + 0.2, y - 0.14, FRONT + 0.07],
      0.01,
      PAINT.brass,
    );
    b.hoop('gloss', [x + 0.2, y - 0.17, FRONT + 0.07], [0.032, 0.011], '#ffffff');
  }
  b.box('wood', [0, 2.44, 0.02], [2.74, 0.09, 1.16], '#b57a45');
  // Luggage on the top, and a sign with a padlock.
  b.box('wood', [-0.82, 2.62, -0.05], [0.66, 0.26, 0.42], '#8a4f2a', [0, 0.15, 0]);
  b.box('gloss', [0.86, 2.6, -0.08], [0.56, 0.22, 0.4], '#2f8fb3', [0, -0.2, 0]);
  if (b.isNear) {
    for (const x of [-1.0, -0.64])
      b.box('gold', [x, 2.62, 0.0], [0.05, 0.28, 0.45], PAINT.brass, [0, 0.15, 0]);
    b.hoop('wood', [-0.8, 2.75, -0.03], [0.09, 0.018], '#5a321a', [0, 0.15, 0], Math.PI);
    b.hoop('gloss', [0.86, 2.71, -0.08], [0.08, 0.016], '#1f5f78', [0, -0.2, 0], Math.PI);
  }
  roundel(b, [0, 2.62, 0.5], 0.36, '#fff6e2', (sign) => {
    sign.box('gloss', [0, -0.07, 0.06], [0.28, 0.23, 0.06], '#e0622f');
    sign.hoop('metal', [0, 0.05, 0.06], [0.09, 0.026], '#5a646c', undefined, Math.PI);
    sign.can('gloss', [0, -0.05, 0.095], [0.03, 0.03, 0.02], '#38434d', [HALF, 0, 0], 12);
    sign.box('gloss', [0, -0.1, 0.095], [0.025, 0.08, 0.02], '#38434d');
  });
  for (const x of [-1.05, 1.05]) b.box('matte', [x, 0.16, 0.2], [0.3, 0.1, 0.8], '#22292f');
});
