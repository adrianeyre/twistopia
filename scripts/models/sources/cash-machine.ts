import { HALF, outline, upTo } from '../kit/brush.ts';
import { pad, still } from '../kit/comforts.ts';
import { PAINT } from '../kit/fairground.ts';
import { coins, poundSign, sack } from '../kit/heist.ts';

/** A tiny bank with a machine on each side of its middle column. It faces +Z. */
const [STONE, SHADE, GREEN, DARK] = ['#f1e9d6', '#d8ccb2', '#2f6f4f', '#1f4a36'];
const FRONT = 0.62;

export default still((b) => {
  pad(b, [2.7, 2.4]);
  b.box('matte', [0, 0.2, -0.1], [2.5, 0.16, 2.0], SHADE);
  b.box('matte', [0, 1.18, -0.28], [2.2, 1.9, 1.5], STONE);
  // Four columns hold up the front of the roof.
  for (const x of [-1.05, 0, 1.05]) {
    b.turned(
      'matte',
      [x, 0.28, 0.72],
      [
        [0.15, 0],
        [0.15, 0.06],
        [0.11, 0.1],
        [0.095, 1.6],
        [0.14, 1.66],
        [0.16, 1.72],
      ],
      STONE,
    );
    b.box('matte', [x, 2.02, 0.72], [0.36, 0.07, 0.36], SHADE);
  }
  b.box('matte', [0, 2.16, -0.05], [2.56, 0.22, 2.0], STONE);
  b.box('gold', [0, 2.29, -0.05], [2.64, 0.05, 2.08], PAINT.gold);
  const gable = outline([
    [-1.32, 0],
    [1.32, 0],
    [0, 0.62],
  ]);
  b.cut('matte', gable, 2.0, [0, 2.31, -1.05], STONE);
  b.cut('gloss', gable, 0.02, [0, 2.36, 0.95], GREEN, undefined, [0.8, 0.8, 1]);
  for (const side of [-1, 1])
    b.box('gloss', [side * 0.68, 2.66, -0.05], [1.5, 0.06, 2.12], DARK, [0, 0, side * -0.44]);
  if (b.isNear) b.part.join(poundSign(0.32, PAINT.gold, b.detail, 'gold'), { at: [0, 2.44, 0.98] });
  for (const x of [-0.52, 0.52]) {
    b.box('gloss', [x, 1.12, FRONT - 0.1], [0.78, 1.66, 0.24], GREEN);
    b.box('metal', [x, 1.45, FRONT + 0.02], [0.62, 0.5, 0.05], '#30383c');
    b.box('glow', [x, 1.45, FRONT + 0.05], [0.52, 0.4, 0.02], '#3fd08a');
    b.box('gloss', [x, 1.86, FRONT + 0.03], [0.74, 0.16, 0.1], DARK);
    if (!b.isNear) continue;
    // What the screen shows: a hand of notes and two lines of writing.
    b.box('glow', [x - 0.1, 1.46, FRONT + 0.062], [0.2, 0.12, 0.004], '#e8fff2', [0, 0, 0.25]);
    b.box('glow', [x + 0.13, 1.51, FRONT + 0.062], [0.16, 0.025, 0.004], '#e8fff2');
    b.box('glow', [x + 0.13, 1.45, FRONT + 0.062], [0.12, 0.025, 0.004], '#e8fff2');
    // A sloping shelf with keys, a slot for the card, and notes on their way out.
    b.box('metal', [x, 1.08, FRONT + 0.1], [0.62, 0.05, 0.26], '#aab3b8', [0.35, 0, 0]);
    for (const key of upTo(12))
      b.box(
        'gloss',
        [
          x - 0.2 + (key % 3) * 0.075,
          1.155 - Math.floor(key / 3) * 0.02,
          FRONT + 0.02 + Math.floor(key / 3) * 0.055,
        ],
        [0.055, 0.03, 0.04],
        key === 9 ? '#d9453b' : key === 11 ? '#3fa65a' : '#f3f1ea',
        [0.35, 0, 0],
      );
    b.box('metal', [x + 0.18, 1.14, FRONT + 0.06], [0.16, 0.03, 0.05], '#22282c', [0.35, 0, 0]);
    b.box('metal', [x, 0.86, FRONT + 0.03], [0.46, 0.09, 0.03], '#22282c');
    for (const note of upTo(3))
      b.box(
        'matte',
        [x + note * 0.012, 0.862 + note * 0.014, FRONT + 0.1 + note * 0.02],
        [0.36, 0.008, 0.2],
        ['#8fd0a5', '#e6b8c8', '#a7c6e8'][note] as string,
        [0.18, note * 0.08, 0],
      );
    b.bead('bulb', [x + 0.3, 1.86, FRONT + 0.09], 0.028, PAINT.bulb);
    b.bead('bulb', [x - 0.3, 1.86, FRONT + 0.09], 0.028, PAINT.bulb);
  }
  if (!b.isNear) return;
  b.part.join(sack(b.detail), { at: [1.08, 0.14, 1.02], size: 0.62 });
  coins(b.part, [-1.12, 0.14, 1.0], 0.09, 0.2, 7, b.detail);
  coins(b.part, [-0.92, 0.14, 1.06], 0.09, 0.1, 4, b.detail);
  // Round windows down the sides.
  for (const side of [-1, 1]) {
    b.can('gold', [side * 1.1, 1.5, -0.3], [0.32, 0.32, 0.06], PAINT.gold, [0, 0, HALF]);
    b.can('glass', [side * 1.12, 1.5, -0.3], [0.26, 0.26, 0.06], '#7fa8b8', [0, 0, HALF]);
  }
});
