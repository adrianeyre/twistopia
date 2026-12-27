import { HALF, circle, upTo } from '../kit/brush.ts';
import { still } from '../kit/comforts.ts';
import { PAINT } from '../kit/fairground.ts';
import { pick } from '../kit/part.ts';
import { ball, blend, carve, egg, limb, mirrored, sculpt, slab } from '../kit/sculpt.ts';
import { lumps, sand } from '../kit/wild.ts';

/** It lies along the tile and looks out at +Z. */
const [STONE, DARK, BLUE] = ['#dcb56c', '#c0924a', '#1f5fa8'];

export default still((b) => {
  const { part, detail } = b;
  sand(part, [0, 0, 0], [2.7, 0.16, 2.65], detail);
  b.box('matte', [0, 0.2, 0], [3.7, 0.4, 5.6], '#cfa45a', undefined, 0.08);
  b.box('matte', [0, 0.45, -0.02], [3.45, 0.14, 5.35], '#e6c382');
  if (b.isNear)
    for (const side of [-1, 1])
      for (const z of upTo(9))
        b.box(
          'gloss',
          [side * 1.86, 0.22, -2.4 + z * 0.6],
          [0.02, 0.2, 0.36],
          z % 2 ? BLUE : '#1c8a8a',
        );
  const y = 0.5;
  const body = blend(
    0.16,
    slab([0, y + 0.85, -0.75], [0.72, 0.5, 1.45], 0.42),
    egg([0, y + 1.1, 0.6], [0.78, 0.92, 0.72]),
    mirrored(egg([0.78, y + 0.72, -1.7], [0.42, 0.72, 0.72])),
    mirrored(limb([0.86, y + 0.2, -1.6], [0.9, y + 0.2, -0.65], 0.21, 0.2)),
  );
  const legs = mirrored(
    blend(
      0.08,
      limb([0.72, y + 0.8, 0.55], [0.72, y + 0.26, 1.0], 0.34, 0.26),
      slab([0.72, y + 0.25, 1.65], [0.23, 0.24, 0.8], 0.16),
      ball([0.72, y + 0.23, 2.4], 0.27),
    ),
  );
  // Joints between the courses of stone are cut into it.
  const courses = (h: number) => Math.max(0, 0.022 - Math.abs(((h * 2.6) % 1) - 0.5) * 0.11);
  const whole = blend(0.1, body, legs);
  const cell = pick(detail, 0.085, 0.15, 0.42);
  part.add(
    'matte',
    sculpt(
      (x, h, z) => whole(x, h, z) + (detail === 0 ? courses(h) : 0) + lumps(x, h, z, 0.7) * 0.012,
      [-1.5, 0.4, -2.75],
      [1.5, 2.9, 2.85],
      cell,
      (x, h, z) => (lumps(x, h, z, 0.9) > 0.45 ? DARK : STONE),
    ),
  );
  // Toes.
  if (b.isNear)
    for (const side of [-1, 1])
      for (const toe of [-1, 0, 1])
        b.ball('matte', [side * 0.72 + toe * 0.155, y + 0.13, 2.6], [0.085, 0.13, 0.13], STONE);
  // The head: a long face between the wings of a striped cloth.
  const neck = y + 1.95;
  const hood = (grow: number) =>
    blend(
      0.14,
      egg([0, neck + 0.95, 0.42], [0.74 + grow, 0.72 + grow, 0.56 + grow]),
      mirrored(limb([0.6, neck + 0.75, 0.42], [0.86, neck - 0.1, 0.5], 0.26 + grow, 0.2 + grow)),
      slab([0, neck + 0.2, 0.2], [0.62, 0.6, 0.36], 0.2),
    );
  const head = carve(0.06, hood(0), egg([0, neck + 0.72, 1.0], [0.46, 0.62, 0.34]));
  part.add(
    'matte',
    sculpt(
      head,
      [-1.3, neck - 0.6, -0.4],
      [1.3, neck + 1.85, 1.15],
      pick(detail, 0.055, 0.11, 0.34),
      (x, h, z) =>
        Math.abs((((h + Math.abs(x) * 0.55 - z * 0.3) * 4.2) % 1) - 0.5) < 0.23 ? BLUE : '#f0c04a',
    ),
  );
  const face = blend(
    0.05,
    egg([0, neck + 0.72, 0.68], [0.42, 0.57, 0.36]),
    limb([0, neck + 0.86, 1.0], [0, neck + 0.66, 1.08], 0.055, 0.085),
    egg([0, neck + 0.36, 0.93], [0.17, 0.1, 0.1]),
    mirrored(egg([0.23, neck + 0.62, 0.9], [0.13, 0.12, 0.1])),
  );
  part.add(
    'matte',
    sculpt(
      face,
      [-0.55, neck, 0.2],
      [0.55, neck + 1.4, 1.25],
      pick(detail, 0.04, 0.075, 0.26),
      () => '#e6bd76',
    ),
  );
  b.box('gold', [0, neck + 1.25, 0.8], [0.88, 0.13, 0.36], PAINT.gold, [-0.35, 0, 0]);
  // Its beard, and the cobra on its brow.
  b.can('gloss', [0, neck - 0.0, 0.98], [0.12, 0.085, 0.56], BLUE, [-0.08, 0, 0]);
  if (!b.isNear) return;
  for (const band of upTo(4))
    b.hoop(
      'gold',
      [0, neck - 0.2 + band * 0.13, 0.965 + band * 0.012],
      [0.1 + band * 0.008, 0.018],
      PAINT.gold,
      [HALF, 0, 0],
    );
  b.hose(
    'gold',
    [
      [0, neck + 1.25, 0.96],
      [0, neck + 1.4, 1.08],
      [0, neck + 1.52, 1.0],
      [0, neck + 1.66, 1.05],
    ],
    0.05,
    PAINT.gold,
  );
  b.ball('gold', [0, neck + 1.55, 1.01], [0.13, 0.15, 0.045], PAINT.gold);
  for (const side of [-1, 1]) {
    b.ball('gloss', [side * 0.175, neck + 0.84, 0.985], [0.105, 0.05, 0.045], '#fbf3df', [
      0,
      side * 0.35,
      0,
    ]);
    b.ball('gloss', [side * 0.17, neck + 0.84, 1.018], [0.042, 0.045, 0.022], '#1a1a22', [
      0,
      side * 0.35,
      0,
    ]);
    b.hose(
      'gloss',
      [
        [side * 0.06, neck + 0.84, 1.03],
        [side * 0.17, neck + 0.905, 1.03],
        [side * 0.29, neck + 0.845, 0.955],
        [side * 0.4, neck + 0.84, 0.86],
      ],
      0.016,
      BLUE,
    );
    b.hose(
      'gloss',
      [
        [side * 0.07, neck + 0.95, 1.03],
        [side * 0.18, neck + 1.0, 1.01],
        [side * 0.3, neck + 0.96, 0.92],
      ],
      0.022,
      BLUE,
    );
  }
  b.hose(
    'matte',
    [
      [-0.15, neck + 0.4, 1.02],
      [0, neck + 0.365, 1.055],
      [0.15, neck + 0.4, 1.02],
    ],
    0.014,
    '#8a5a2c',
  );
  // A collar of blue, red and gold.
  for (const [ring, colour] of [BLUE, '#c23a2a', '#f0c04a', '#1c8a8a'].entries())
    b.hoop(
      'gloss',
      [0, neck - 0.3 - ring * 0.085, 0.72 + ring * 0.035],
      [0.42 + ring * 0.075, 0.048],
      colour,
      [HALF + 0.75, 0, 0],
    );
  // A small temple door between the paws, and jars beside it.
  b.box('matte', [0, y + 0.42, 1.42], [0.6, 0.84, 0.2], '#e6c382');
  b.box('matte', [0, y + 0.36, 1.53], [0.32, 0.66, 0.02], '#3a2414');
  b.box('gold', [0, y + 0.9, 1.43], [0.76, 0.1, 0.28], PAINT.gold);
  for (const side of [-1, 1])
    b.can('gloss', [side * 0.24, y + 0.38, 1.54], [0.05, 0.05, 0.74], BLUE);
  // Its tail curls round one side.
  b.hose(
    'matte',
    [
      [0.3, y + 0.5, -2.35],
      [0.95, y + 0.2, -2.45],
      [1.42, y + 0.14, -1.9],
      [1.42, y + 0.14, -1.2],
      [1.25, y + 0.3, -0.9],
    ],
    0.085,
    STONE,
  );
  b.ball('matte', [1.22, y + 0.36, -0.86], [0.14, 0.16, 0.2], DARK);
  for (const [index, [x, , z]] of circle(3, 0.2).entries())
    b.turned(
      'gloss',
      [2.3 + x * 1.5, 0.1, 2.1 + z * 1.5],
      [
        [0.08, 0],
        [0.17, 0.2],
        [0.16, 0.34],
        [0.07, 0.46],
        [0.1, 0.52],
        [0.07, 0.53],
        [0, 0.44],
      ],
      ['#c0693a', '#1c8a8a', '#d8a04a'][index] as string,
    );
}, 0.4);
