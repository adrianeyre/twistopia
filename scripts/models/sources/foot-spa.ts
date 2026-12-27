import { HALF, circle, outline, upTo } from '../kit/brush.ts';
import { puffs, roundel, still } from '../kit/comforts.ts';
import { PAINT } from '../kit/fairground.ts';
import { fern } from '../kit/scenery.ts';

/** Three seats over three copper tubs. The seats are 0.45 high, at z = 0.62. It faces +Z. */
const [WOOD, DARK, COPPER] = ['#c08a54', '#7a5030', '#d98a5a'];

export default still((b) => {
  b.box('wood', [0, 0.05, 0.05], [2.8, 0.1, 2.6], DARK);
  if (b.isNear)
    for (const row of upTo(13))
      b.box('wood', [0, 0.105, -1.13 + row * 0.197], [2.76, 0.03, 0.18], WOOD, undefined, 0.12);
  // The seat and its back, with a cushion for everybody.
  b.box('wood', [0, 0.26, 0.36], [2.4, 0.3, 0.62], DARK);
  b.box('wood', [0, 0.42, 0.42], [2.5, 0.05, 0.8], WOOD);
  for (const row of upTo(4))
    b.box(
      'wood',
      [0, 0.62 + row * 0.16, 0.06 - row * 0.03],
      [2.4, 0.12, 0.05],
      WOOD,
      [-0.18, 0, 0],
      0.12,
    );
  for (const [index, colour] of ['#e58fa6', '#fff1d6', '#6fc0b8'].entries()) {
    const x = (index - 1) * 0.75;
    b.box('cloth', [x, 0.8, 0.12], [0.5, 0.36, 0.12], colour, [-0.18, 0, 0], 0, 0.05);
    // The tub, with hoops round it, warm water and plenty of foam.
    b.turned(
      'gold',
      [x, 0.12, 1.06],
      [
        [0.25, 0],
        [0.27, 0.02],
        [0.33, 0.24],
        [0.355, 0.26],
        [0.34, 0.275],
        [0.31, 0.25],
        [0.29, 0.14],
        [0, 0.13],
      ],
      COPPER,
    );
    b.can('water', [x, 0.33, 1.06], [0.31, 0.31, 0.02], '#8fdcec');
    b.hoop('gold', [x, 0.2, 1.06], [0.292, 0.012], PAINT.brass, [HALF, 0, 0]);
    if (!b.isNear) continue;
    puffs(
      b,
      circle(7, 0.22, 0.35, index).map(
        (at, foam) =>
          [
            [x + at[0], at[1], 1.06 + at[2]],
            0.055 + 0.03 * Math.abs(Math.sin(foam * 2 + index)),
          ] as const,
      ),
      '#ffffff',
      'gloss',
    );
    for (const bubble of upTo(5))
      b.bead(
        'glass',
        [
          x + Math.sin(bubble * 2.1) * 0.2,
          0.44 + bubble * 0.07,
          1.06 + Math.cos(bubble * 3.1) * 0.18,
        ],
        0.028 - bubble * 0.003,
        '#d9f3fb',
      );
    b.rod('gold', [x + 0.12, 0.3, 0.8], [x + 0.12, 0.56, 0.8], 0.02, PAINT.brass);
    b.twig(
      'gold',
      [
        [x + 0.12, 0.55, 0.8],
        [x + 0.12, 0.62, 0.84],
        [x + 0.12, 0.58, 0.92],
      ],
      0.02,
      PAINT.brass,
    );
  }
  // Posts carry a roof of cloth, in three soft waves.
  for (const x of [-1.24, 1.24])
    for (const z of [-1.05, 1.2]) b.can('wood', [x, 1.3, z], [0.055, 0.06, 2.4], DARK);
  for (const z of [-1.05, 1.2]) b.box('wood', [0, 2.46, z], [2.76, 0.09, 0.09], DARK);
  for (const [index, colour] of ['#e58a5a', '#fff1d6', '#e58a5a', '#fff1d6', '#e58a5a'].entries())
    b.skin(
      'cloth',
      [3, 16],
      (u, v) => [
        -1.3 + (index + u) * 0.52,
        2.52 - Math.abs(Math.sin(v * Math.PI * 3)) * 0.16,
        1.28 - v * 2.4,
      ],
      colour,
    );
  roundel(b, [0, 2.6, 1.28], 0.3, '#6fc0b8', (sign) => {
    // The sole of a foot.
    sign.cut(
      'gloss',
      outline([
        [-0.07, 0.07],
        [-0.09, -0.02],
        [-0.05, -0.1],
        [-0.06, -0.17],
        [0, -0.21],
        [0.06, -0.17],
        [0.055, -0.06],
        [0.09, 0.02],
        [0.07, 0.09],
      ]),
      0.02,
      [0, -0.01, 0.045],
      '#fff6e2',
    );
    for (const toe of upTo(5))
      sign.ball(
        'gloss',
        [-0.09 + toe * 0.045, 0.135 - Math.abs(toe - 1.2) * 0.012, 0.055],
        0.03 - toe * 0.0025,
        '#fff6e2',
      );
  });
  if (!b.isNear) return;
  // Rolled towels and plants at the back.
  b.box('wood', [0, 0.5, -0.75], [1.5, 0.8, 0.4], WOOD);
  for (const index of upTo(9)) {
    const [row, column] = [Math.floor(index / 5), index % 5];
    b.can(
      'cloth',
      [-0.5 + column * 0.25 + row * 0.12, 1.0 + row * 0.19, -0.75],
      [0.11, 0.11, 0.36],
      ['#ffffff', '#f7c9b0', '#bfe5e0'][index % 3] as string,
      [HALF, 0, 0],
      14,
    );
  }
  for (const x of [-1.05, 1.05]) {
    b.can('gloss', [x, 0.32, -0.75], [0.22, 0.16, 0.42], '#3f8f8a');
    fern(b.part, [x, 0.48, -0.75], 0.55, '#5aa64f', b.detail, 11);
  }
});
