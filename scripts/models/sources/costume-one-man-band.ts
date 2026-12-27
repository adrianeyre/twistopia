import {
  belt,
  chestForm,
  costume,
  cuffs,
  drawn,
  front,
  shoes,
  sleeves,
  top,
  trousers,
} from '../kit/costumes.ts';
import type { Point } from '../kit/costumes.ts';
import { egg, limb, slab } from '../kit/sculpt.ts';

/** A whole band in one: a drum and cymbals behind, an accordion in front, and a tambourine. */
const [RED, CREAM, GOLD, GREEN, INK] = ['#c22f2c', '#f7ecd2', '#e7b341', '#2d7a56', '#241d1c'];
const FACING: Point = [Math.PI / 2, 0, 0];

export default costume((c) => {
  top(
    c,
    (x, _y, z) => (Math.floor((Math.atan2(x, -z) * 0.17 + 5) / 0.03) % 2 ? RED : CREAM),
    0.013,
    'cloth',
    0.6,
  );
  sleeves(c, '#fbf6ea', { ease: 0.012, baggy: 0.01 });
  cuffs(c, CREAM, 0.06);
  for (const y of [-0.12])
    c.hoop('upper-arm', 'cloth', 0.066, 0.009, RED, { at: [0, y, 0], turn: FACING });
  trousers(c, '#4b3a5e', { ease: 0.009, baggy: 0.008 });
  shoes(c, INK, { sole: '#8a5a35' });
  belt(c, INK, GOLD, 0.15);

  // The drum stands on a frame behind the shoulders.
  const drum: Point = [0, 0.32, 0.31];
  c.cylinder('chest', 'gloss', [0.265, 0.265, 0.2], drum, RED, FACING);
  for (const z of [0.205, 0.415]) {
    c.cylinder('chest', 'matte', [0.25, 0.25, 0.012], [0, drum[1], z], CREAM, FACING);
    c.hoop('chest', 'gold', 0.262, 0.0145, GOLD, { at: [0, drum[1], z] });
  }
  if (c.detail < 2)
    for (let rope = 0; rope < 12; rope++) {
      const [a, b] = [(rope / 12) * Math.PI * 2, ((rope + 0.5) / 12) * Math.PI * 2];
      const at = (angle: number, z: number): Point => [
        Math.cos(angle) * 0.269,
        drum[1] + Math.sin(angle) * 0.269,
        z,
      ];
      c.line('chest', 'cloth', [at(a, 0.21), at(b, 0.41)], 0.0055, '#fbf6ea');
      c.line('chest', 'cloth', [at(b, 0.41), at(a + Math.PI / 6, 0.21)], 0.0055, '#fbf6ea');
    }
  c.star('chest', 'gold', [0, drum[1], 0.42], 0.13, GOLD);
  // Cymbals above it, and a horn to each side.
  c.line(
    'chest',
    'metal',
    [
      [0, 0.55, 0.31],
      [0, 0.72, 0.31],
    ],
    0.011,
    '#9aa5ad',
  );
  for (const [y, turn] of [
    [0.71, 0],
    [0.735, Math.PI],
  ] as const)
    c.turned(
      'chest',
      'gold',
      [
        [0, 0.03],
        [0.03, 0.028],
        [0.04, 0.01],
        [0.15, 0],
        [0.152, -0.003],
        [0.04, 0.004],
        [0, 0.02],
      ],
      GOLD,
      { at: [0, y, 0.31], turn: [turn, 0, 0.0] },
    );
  for (const side of [-1, 1]) {
    c.line(
      'chest',
      'gold',
      [
        [side * 0.13, 0.3, 0.16],
        [side * 0.27, 0.36, 0.16],
        [side * 0.31, 0.5, 0.14],
      ],
      0.014,
      GOLD,
    );
    c.turned(
      'chest',
      'gold',
      [
        [0.014, 0],
        [0.02, 0.05],
        [0.036, 0.085],
        [0.075, 0.115],
        [0.078, 0.12],
        [0.068, 0.114],
        [0.03, 0.082],
        [0, 0.05],
      ],
      GOLD,
      { at: [side * 0.31, 0.49, 0.14], turn: [-0.35, 0, side * -0.25] },
    );
    c.line(
      'chest',
      'gloss',
      [
        [side * 0.1, 0.42, 0.13],
        [side * 0.115, 0.44, 0],
        [side * 0.11, 0.35, -0.135],
        [side * 0.12, 0.24, -0.15],
      ],
      0.017,
      '#5a3323',
    );
  }

  // The accordion.
  const y = 0.14;
  for (let fold = 0; fold < 9; fold++)
    c.box(
      'chest',
      'cloth',
      [0.013, 0.19 - (fold % 2) * 0.022, 0.115 - (fold % 2) * 0.02],
      [-0.064 + fold * 0.016, y, -0.21],
      fold % 2 ? '#5b1715' : '#f0d9a8',
      [0, 0, 0],
      0.003,
    );
  for (const side of [-1, 1]) {
    c.box(
      'chest',
      'gloss',
      [0.05, 0.23, 0.14],
      [side * 0.105, y, -0.21],
      GREEN,
      [0, side * 0.06, 0],
      0.012,
    );
    c.box('chest', 'gold', [0.054, 0.012, 0.144], [side * 0.105, y + 0.09, -0.21], GOLD, [
      0,
      side * 0.06,
      0,
    ]);
    c.box('chest', 'gold', [0.054, 0.012, 0.144], [side * 0.105, y - 0.09, -0.21], GOLD, [
      0,
      side * 0.06,
      0,
    ]);
  }
  for (let key = 0; key < 7; key++) {
    c.box(
      'chest',
      'gloss',
      [0.012, 0.0215, 0.06],
      [0.136, y - 0.072 + key * 0.024, -0.255],
      '#fbf8f0',
      [0, 0, 0],
      0.003,
    );
    c.blob('chest', 'gloss', [-0.136, y - 0.066 + key * 0.022, -0.25], 0.0072, '#fbf8f0');
  }

  // A mouth organ on a wire, a bowler hat and big whiskers.
  c.box('head', 'metal', [0.09, 0.022, 0.024], [0, 0.03, -0.155], '#c9d2d6');
  c.line(
    'head',
    'metal',
    [
      [-0.045, 0.03, -0.155],
      [-0.12, 0.0, -0.1],
      [-0.12, -0.06, 0.0],
    ],
    0.0042,
    '#9aa5ad',
  );
  c.line(
    'head',
    'metal',
    [
      [0.045, 0.03, -0.155],
      [0.12, 0.0, -0.1],
      [0.12, -0.06, 0.0],
    ],
    0.0042,
    '#9aa5ad',
  );
  const face = egg([0, 0.09, -0.012], [0.08, 0.09, 0.098]);
  for (const side of [-1, 1]) {
    drawn(
      c,
      face,
      [
        [side * 0.003, 0.084],
        [side * 0.03, 0.08],
        [side * 0.055, 0.086],
        [side * 0.068, 0.1],
      ],
      0.0085,
      '#a8552a',
    );
    c.form(
      'head',
      'matte',
      limb([side * 0.096, 0.14, 0.0], [side * 0.092, 0.07, -0.02], 0.016, 0.022),
      [-0.13, 0.03, -0.06],
      [0.13, 0.17, 0.04],
      '#a8552a',
      0.6,
    );
  }
  c.form(
    'head',
    'cloth',
    (x, yy, z) => Math.max(egg([0, 0.2, 0.01], [0.121, 0.115, 0.13])(x, yy, z), 0.19 - yy),
    [-0.16, 0.16, -0.16],
    [0.16, 0.34, 0.18],
    INK,
  );
  c.turned(
    'head',
    'cloth',
    [
      [0.11, 0],
      [0.16, 0.004],
      [0.172, 0.018],
      [0.165, 0.02],
      [0.15, 0.012],
      [0.11, 0.012],
    ],
    INK,
    { at: [0, 0.186, 0.01], size: [1, 1, 1.08] },
  );
  c.hoop('head', 'gloss', 0.12, 0.011, RED, {
    at: [0, 0.208, 0.01],
    turn: FACING,
    size: [1, 1.07, 1.5],
  });
  c.line(
    'head',
    'matte',
    [
      [0.115, 0.21, 0.02],
      [0.15, 0.29, 0.04],
      [0.145, 0.36, 0.09],
    ],
    0.013,
    '#3fa95c',
  );
  c.blob(
    'chest',
    'gloss',
    [0, 0.405, front(chestForm(0.013), 0, 0.4) - 0.004],
    [0.04, 0.02, 0.013],
    GREEN,
  );

  // The tambourine is held by its edge.
  const middle: Point = [0, 0.13, -0.03];
  c.hoop('prop', 'wood', 0.125, 0.017, '#b9793c', { at: middle, size: [1, 1, 1.7] });
  c.cylinder('prop', 'matte', [0.12, 0.12, 0.006], [0, 0.13, -0.05], CREAM, FACING);
  c.star('prop', 'gloss', [0, 0.13, -0.055], 0.06, RED);
  for (let jingle = 0; jingle < 8; jingle++) {
    const angle = ((jingle + 0.5) / 8) * Math.PI * 2;
    const at = (z: number): Point => [Math.cos(angle) * 0.14, 0.13 + Math.sin(angle) * 0.14, z];
    for (const z of [-0.022, -0.036])
      c.cylinder('prop', 'gold', [0.021, 0.021, 0.004], at(z), GOLD, FACING);
  }
  c.form(
    'chest',
    'gloss',
    slab([0, 0.02, 0.17], [0.15, 0.02, 0.05], 0.01),
    [-0.18, -0.02, 0.1],
    [0.18, 0.06, 0.24],
    '#5a3323',
  );
});
