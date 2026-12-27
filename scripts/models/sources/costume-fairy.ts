import {
  belt,
  chestForm,
  costume,
  cuffs,
  flare,
  front,
  shoes,
  top,
  trousers,
  sleeves,
  wings,
} from '../kit/costumes.ts';
import { mirrored, limb } from '../kit/sculpt.ts';

/** A woodland fairy with shining wings, a skirt of petals and a star on a wand. */
const [LEAF, PINK, PALE, GOLD] = ['#4fae6a', '#ee86b7', '#fbd3e6', '#f4c64f'];

export default costume((c) => {
  const chest = chestForm(0.012);
  top(
    c,
    (x, y) => (y > 0.36 - Math.abs(Math.sin(x * 32)) * 0.03 ? '#fbeef4' : LEAF),
    0.012,
    'cloth',
    0.5,
  );
  trousers(c, '#f7dcea', { ease: 0.004 });
  sleeves(c, '#fbeef4', { ease: 0.006 });
  c.form(
    'upper-arm',
    'cloth',
    limb([0, -0.01, 0], [0, -0.07, 0], 0.079, 0.07),
    [-0.13, -0.2, -0.13],
    [0.13, 0.11, 0.13],
    LEAF,
  );
  cuffs(c, LEAF, 0.05);
  shoes(c, LEAF, { sole: '#f4c64f' });
  c.blob('foot', 'gloss', [0, 0.0, -0.14], 0.024, PALE);
  belt(c, GOLD, undefined, 0.146, 0.012);
  // Two layers of petals.
  flare(c, PALE, { from: 0.09, to: -0.25, wide: [0.14, 0.33], folds: 14, depth: 0.08 });
  flare(c, (_x, y) => (y < -0.13 ? '#f6a9cd' : PINK), {
    from: 0.1,
    to: -0.17,
    wide: [0.145, 0.31],
    folds: 9,
    depth: 0.13,
  });
  for (const [x, y] of [
    [-0.06, 0.3],
    [0, 0.27],
    [0.06, 0.3],
  ] as const) {
    const z = front(chest, x, y) - 0.006;
    for (let petal = 0; petal < 5; petal++) {
      const angle = (petal / 5) * Math.PI * 2;
      c.blob(
        'chest',
        'gloss',
        [x + Math.cos(angle) * 0.014, y + Math.sin(angle) * 0.014, z],
        [0.01, 0.01, 0.005],
        PINK,
      );
    }
    c.blob('chest', 'gold', [x, y, z - 0.004], 0.0075, GOLD);
  }
  wings(
    c,
    [
      { from: [0.03, 0.27, 0.12], to: [0.47, 0.66, 0.2], wide: 0.17 },
      { from: [0.03, 0.2, 0.12], to: [0.36, -0.1, 0.19], wide: 0.12 },
    ],
    (x, y) =>
      Math.hypot(x, y - 0.24) > 0.4
        ? '#a8e4f4'
        : Math.hypot(x, y - 0.24) > 0.24
          ? '#c9d8fb'
          : '#f0d2f6',
    '#fdf6ff',
  );
  // Ears, and a crown of flowers.
  c.form(
    'head',
    'skin',
    mirrored(limb([0.098, 0.115, 0.012], [0.15, 0.165, 0.035], 0.018, 0.005)),
    [-0.19, 0.07, -0.03],
    [0.19, 0.2, 0.07],
    '#f0c4a2',
    0.55,
  );
  for (let index = 0; index < 13; index++) {
    const angle = (index / 13) * Math.PI * 2;
    const [x, z] = [Math.sin(angle), -Math.cos(angle)];
    const at = [x * 0.118, 0.205 - z * 0.012, 0.01 + z * 0.128] as const;
    const colour = [PINK, '#fdf6ea', '#c08bea'][index % 3] as string;
    for (let petal = 0; petal < 5; petal++) {
      const turn = (petal / 5) * Math.PI * 2;
      const [across, up] = [Math.cos(turn) * 0.0155, Math.sin(turn) * 0.0155];
      c.blob('head', 'gloss', [at[0] - z * across, at[1] + up, at[2] + x * across], 0.0118, colour);
    }
    c.blob('head', 'gold', [at[0] + x * 0.012, at[1], at[2] + z * 0.012], 0.0095, GOLD);
    c.blob(
      'head',
      'leaf',
      [
        (at[0] + Math.sin(angle + 0.24) * 0.118) / 2,
        at[1] - 0.004,
        (at[2] + 0.01 - Math.cos(angle + 0.24) * 0.128) / 2,
      ],
      [0.015, 0.008, 0.015],
      LEAF,
    );
  }

  c.line(
    'prop',
    'gloss',
    [
      [0, -0.1, 0.03],
      [0, 0.1, -0.02],
      [0, 0.29, -0.07],
    ],
    0.0075,
    '#fdf6ff',
  );
  c.star('prop', 'gold', [0, 0.36, -0.09], 0.085, GOLD);
  c.star('prop', 'glow', [0, 0.36, -0.107], 0.04, '#fff3b0');
  for (const side of [-1, 1])
    c.line(
      'prop',
      'gloss',
      [
        [0, 0.27, -0.066],
        [side * 0.05, 0.2, -0.06],
        [side * 0.035, 0.13, -0.07],
        [side * 0.075, 0.05, -0.06],
      ],
      0.006,
      side > 0 ? PINK : '#9ad7f2',
    );
});
