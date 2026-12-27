import {
  HEAD_HIGH,
  HEAD_LOW,
  bigHead,
  collar,
  costume,
  drawn,
  eyes,
  front,
  smile,
  suit,
} from '../kit/costumes.ts';
import type { Point } from '../kit/costumes.ts';
import { ball, blend, egg, limb, mirrored } from '../kit/sculpt.ts';

/** A white unicorn with a rainbow mane, and ribbons on a stick. */
const [WHITE, PINK, GOLD] = ['#fbf7f8', '#f4a3c4', '#f3c552'];
const RAINBOW = ['#ee5f8f', '#f79a4a', '#f7d04e', '#62c98a', '#55b0ea', '#a77be6'];

export default costume((c) => {
  suit(c, { fur: WHITE, belly: '#fdeaf2', paw: '#c9a4e8', foot: '#c9a4e8', fat: 0.032 });
  const lock = (joint: 'head' | 'hips', path: Point[], colour: string, size: number) => {
    const pieces = path
      .slice(1)
      .map((point, index) =>
        limb(path[index] as Point, point, size * (1 - index * 0.18), size * (0.82 - index * 0.18)),
      );
    const reach = (axis: 0 | 1 | 2, best: typeof Math.min, pad: number) =>
      best(...path.map((point) => point[axis])) + pad;
    c.form(
      joint,
      'cloth',
      blend(0.02, ...pieces),
      [reach(0, Math.min, -0.07), reach(1, Math.min, -0.07), reach(2, Math.min, -0.07)],
      [reach(0, Math.max, 0.07), reach(1, Math.max, 0.07), reach(2, Math.max, 0.07)],
      colour,
      0.85,
    );
  };
  RAINBOW.forEach((colour, index) => {
    const x = (index - 2.5) * 0.024;
    lock(
      'hips',
      [
        [x * 0.5, 0.04, 0.14],
        [x, 0.03, 0.26],
        [x * 1.6, -0.14, 0.34],
        [x * 1.9, -0.32, 0.31],
        [x * 2.4, -0.42, 0.36],
      ],
      colour,
      0.028,
    );
  });

  const skull = blend(
    0.07,
    bigHead(0.178, 0.18, 0.18),
    egg([0, 0.085, -0.15], [0.112, 0.085, 0.115]),
  );
  c.form(
    'head',
    'cloth',
    blend(
      0.02,
      skull,
      limb([0, 0, 0], [0, -0.06, 0], 0.12, 0.14),
      mirrored(limb([0.115, 0.29, 0.0], [0.16, 0.395, 0.0], 0.042, 0.012)),
    ),
    HEAD_LOW,
    HEAD_HIGH,
    (_x, y, z) => (z < -0.165 && y < 0.14 ? '#fbd9e6' : WHITE),
  );
  c.pair('head', 'cloth', [0.137, 0.335, -0.031], [0.0155, 0.042, 0.012], PINK, [0, 0, -0.4]);
  eyes(c, skull, { x: 0.078, y: 0.19, size: 0.034, iris: '#8a5bd0', lash: '#3a2a4a' });
  c.pair(
    'head',
    'gloss',
    [0.04, 0.115, front(skull, 0.04, 0.115) + 0.002],
    [0.01, 0.013, 0.006],
    '#d9819f',
  );
  drawn(c, skull, smile(0.072, 0.05, 0.018), 0.0046, '#8d4a63');
  c.pair(
    'head',
    'gloss',
    [0.118, 0.125, front(skull, 0.118, 0.125) + 0.004],
    [0.027, 0.02, 0.01],
    '#f9b6cb',
    [0, -0.85, 0],
  );
  // The horn, with a groove that winds up it.
  const [base, tip]: [Point, Point] = [
    [0, 0.3, -0.1],
    [0, 0.53, -0.2],
  ];
  const horn = limb(base, tip, 0.036, 0.005);
  c.form(
    'head',
    'gold',
    (x, y, z) =>
      horn(x, y, z) +
      Math.sin((y - 0.3) * 150 + Math.atan2(x, z + 0.1 + (y - 0.3) * 0.43)) * 0.0028,
    [-0.06, 0.25, -0.24],
    [0.06, 0.56, -0.04],
    GOLD,
    0.55,
  );
  // The mane falls down the back, and over one eye.
  RAINBOW.forEach((colour, index) => {
    const side = index % 2 ? 1 : -1;
    const step = index / 5;
    lock(
      'head',
      [
        [side * 0.018, 0.33 - step * 0.01, -0.09 + step * 0.16],
        [side * 0.07, 0.36 - step * 0.04, 0.0 + step * 0.17],
        [side * 0.08, 0.2 - step * 0.03, 0.15 + step * 0.05],
        [side * 0.11, 0.04, 0.19],
        [side * 0.13, -0.08, 0.2],
      ],
      colour,
      0.05,
    );
  });
  lock(
    'head',
    [
      [0.0, 0.335, -0.06],
      [-0.05, 0.325, -0.13],
      [-0.1, 0.27, -0.15],
    ],
    '#ee5f8f',
    0.036,
  );
  lock(
    'head',
    [
      [0.01, 0.34, -0.05],
      [0.055, 0.325, -0.125],
      [0.1, 0.275, -0.145],
    ],
    '#55b0ea',
    0.033,
  );
  collar(c, '#a77be6', 0.94);
  c.star('head', 'gold', [0, -0.05, -0.155], 0.034, GOLD);
  c.form(
    'chest',
    'gold',
    ball([0, 0.36, -0.15], 0.001),
    [-0.01, 0.35, -0.16],
    [0.01, 0.37, -0.14],
    GOLD,
  );

  c.line(
    'prop',
    'gloss',
    [
      [0, -0.09, 0.02],
      [0, 0.28, -0.08],
    ],
    0.0085,
    WHITE,
  );
  c.blob('prop', 'gold', [0, 0.285, -0.082], 0.017, GOLD);
  RAINBOW.forEach((colour, index) => {
    const out = 0.06 + index * 0.016;
    c.line(
      'prop',
      'gloss',
      Array.from({ length: 12 }, (_, step): Point => {
        const share = step / 11;
        return [
          Math.sin(share * 8 + index * 0.25) * out * (0.4 + share),
          0.28 - share * 0.52 + index * 0.012,
          -0.09 - Math.sin(share * 3) * 0.08 + Math.cos(share * 8 + index * 0.25) * 0.03,
        ];
      }),
      0.0088,
      colour,
    );
  });
});
