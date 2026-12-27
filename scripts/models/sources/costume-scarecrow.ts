import {
  chestForm,
  costume,
  drawn,
  flare,
  front,
  shoes,
  sleeves,
  top,
  trousers,
} from '../kit/costumes.ts';
import type { Point, Worn } from '../kit/costumes.ts';
import { blend, egg, limb } from '../kit/sculpt.ts';

/** A scarecrow stuffed with straw, with a crow for company and a pumpkin lantern. */
const [SACK, STRAW, SHIRT, DENIM, INK] = ['#d9b77c', '#e8c04c', '#b5482f', '#4c6489', '#3a261a'];

export default costume((c) => {
  const plaid = (x: number, y: number, z: number) => {
    const across = Math.abs((((Math.atan2(x, -z) * 0.16 + 1) / 0.062) % 1) - 0.5) < 0.12;
    const down = Math.abs((((y + 2) / 0.062) % 1) - 0.5) < 0.12;
    return across || down ? '#e9b04a' : SHIRT;
  };
  const chest = chestForm(0.02);
  top(c, plaid, 0.02, 'cloth', 0.6);
  sleeves(c, plaid, { ease: 0.014, baggy: 0.012, fine: 0.6 });
  trousers(c, DENIM, { ease: 0.01, baggy: 0.016 });
  shoes(c, '#6b4a2f', { wide: 0.008 });
  flare(c, plaid, { from: 0.1, to: -0.08, wide: [0.158, 0.19], folds: 8, depth: 0.06 });
  c.line(
    'hips',
    'cloth',
    Array.from({ length: 25 }, (_, index): Point => [
      Math.sin((index / 24) * Math.PI * 2) * 0.178,
      0.09,
      -Math.cos((index / 24) * Math.PI * 2) * 0.152 + 0.006,
    ]),
    0.0095,
    STRAW,
  );
  for (const side of [-1, 1])
    c.line(
      'hips',
      'cloth',
      [
        [0.02, 0.09, -0.152],
        [0.02 + side * 0.03, 0.03, -0.175],
        [0.02 + side * 0.035, -0.05, -0.18],
      ],
      0.0075,
      STRAW,
    );
  // Patches, sewn on with big stitches.
  const patch = (
    joint: Worn,
    x: number,
    y: number,
    z: number,
    turn: Point,
    colour: string,
    size = 0.07,
  ) => {
    c.box(joint, 'cloth', [size, size, 0.008], [x, y, z], colour, turn);
    if (c.detail > 0) return;
    for (let stitch = 0; stitch < 8; stitch++) {
      const [across, up] = [
        [-1, -0.3],
        [-1, 0.3],
        [1, -0.3],
        [1, 0.3],
        [-0.3, 1],
        [0.3, 1],
        [-0.3, -1],
        [0.3, -1],
      ][stitch] as [number, number];
      c.box(
        joint,
        'cloth',
        [Math.abs(across) === 1 ? 0.013 : 0.004, Math.abs(up) === 1 ? 0.013 : 0.004, 0.011],
        [
          x + across * size * 0.48 * Math.cos(turn[1]),
          y + up * size * 0.48,
          z - across * size * 0.48 * Math.sin(turn[1]),
        ],
        '#f7efdc',
        turn,
      );
    }
  };
  patch('chest', -0.09, 0.24, front(chest, -0.09, 0.24) - 0.001, [-0.05, 0.35, 0], '#4f8f63');
  patch('chest', 0.075, 0.1, front(chest, 0.075, 0.1) - 0.001, [0.05, -0.3, 0], '#e0a63c', 0.055);
  patch('thigh', 0, -0.33, -0.094, [0.04, 0, 0], '#c9563a', 0.075);

  // Straw at the neck, the wrists and the ankles.
  const straw = (
    joint: Worn,
    y: number,
    near: number,
    far: number,
    drop: number,
    count: number,
  ) => {
    if (c.detail === 2) return;
    const total = c.detail === 0 ? count : Math.round(count / 2);
    for (let index = 0; index < total; index++) {
      const angle = (index / total) * Math.PI * 2;
      const reach = far * (0.85 + ((index * 7) % 5) * 0.08);
      const twist = ((index * 3) % 4) * 0.09 - 0.13;
      c.line(
        joint,
        'matte',
        [
          [Math.sin(angle) * near, y, Math.cos(angle) * near],
          [
            Math.sin(angle + twist) * reach,
            y + drop * (0.75 + ((index * 5) % 4) * 0.12),
            Math.cos(angle + twist) * reach,
          ],
        ],
        0.0056,
        index % 3 ? STRAW : '#cf9f35',
      );
    }
  };
  straw('forearm', -0.19, 0.045, 0.075, -0.075, 22);
  straw('shin', -0.33, 0.06, 0.1, -0.07, 24);
  straw('chest', 0.4, 0.07, 0.15, 0.0, 26);

  const skull = blend(
    0.04,
    egg([0, 0.135, 0], [0.128, 0.138, 0.128]),
    limb([0, 0.02, 0], [0, -0.03, 0], 0.075, 0.09),
  );
  c.form(
    'head',
    'cloth',
    (x, y, z) => skull(x, y, z) + Math.sin(x * 70 + y * 20) * 0.0015,
    [-0.17, -0.13, -0.17],
    [0.17, 0.31, 0.17],
    SACK,
  );
  c.hoop('head', 'cloth', 0.082, 0.011, STRAW, { at: [0, 0.005, 0], turn: [Math.PI / 2, 0, 0] });
  // Button eyes, a patch for a nose, and a stitched smile.
  for (const [x, colour] of [
    [-0.05, '#2f66b0'],
    [0.05, '#c23a30'],
  ] as const) {
    const z = front(skull, x, 0.155);
    c.cylinder('head', 'gloss', [0.025, 0.025, 0.011], [x, 0.155, z - 0.002], colour, [
      Math.PI / 2 - 0.05,
      0,
      x * 5,
    ]);
    for (const [a, b] of [
      [-0.007, -0.007],
      [0.007, 0.007],
      [-0.007, 0.007],
      [0.007, -0.007],
    ] as const)
      c.blob('head', 'gloss', [x + a, 0.155 + b, z - 0.009], [0.0036, 0.0036, 0.002], '#fbf6ea');
  }
  c.cone('head', 'cloth', 0.028, 0.06, [0, 0.112, -0.143], '#e07a2c', [-Math.PI / 2, 0, 0]);
  drawn(
    c,
    skull,
    [
      [-0.072, 0.088],
      [-0.04, 0.066],
      [0, 0.057],
      [0.04, 0.066],
      [0.072, 0.088],
    ],
    0.0046,
    INK,
  );
  for (const x of [-0.055, -0.028, 0, 0.028, 0.055]) {
    const y = 0.057 + (x / 0.072) ** 2 * 0.031;
    drawn(
      c,
      skull,
      [
        [x - 0.002, y - 0.012],
        [x + 0.002, y + 0.012],
      ],
      0.0034,
      INK,
    );
  }
  c.pair(
    'head',
    'cloth',
    [0.085, 0.1, front(skull, 0.085, 0.1) + 0.003],
    [0.022, 0.022, 0.007],
    '#e5836a',
    [0, -0.75, 0],
  );
  if (c.detail < 2)
    for (let index = 0; index < 18; index++) {
      const angle = 1.0 + (index / 17) * (Math.PI * 2 - 2.0);
      c.line(
        'head',
        'matte',
        [
          [Math.sin(angle) * 0.115, 0.205, -Math.cos(angle) * 0.115],
          [Math.sin(angle) * 0.15, 0.13, -Math.cos(angle) * 0.15],
          [Math.sin(angle) * 0.155, 0.07 + (index % 3) * 0.015, -Math.cos(angle) * 0.155],
        ],
        0.0062,
        index % 2 ? STRAW : '#cf9f35',
      );
    }
  const hat = { at: [0, 0.205, 0.005] as Point, turn: [0.07, 0, 0.08] as Point };
  c.turned(
    'head',
    'cloth',
    [
      [0.12, 0],
      [0.215, -0.024],
      [0.225, -0.02],
      [0.2, -0.004],
      [0.13, 0.018],
      [0.118, 0.05],
      [0.095, 0.125],
      [0.06, 0.15],
      [0, 0.152],
    ],
    (_x, y) =>
      y > 0.02 && y < 0.048 ? '#b5482f' : Math.floor(y / 0.011) % 2 ? '#cfa243' : '#dcb458',
    hat,
  );

  // The crow sits on the brim of the hat.
  const at = (x: number, y: number, z: number): Point => [0.045 + x, 0.36 + y, 0.01 + z];
  c.form(
    'head',
    'gloss',
    blend(
      0.015,
      egg(at(0, 0.035, 0.01), [0.034, 0.038, 0.055]),
      egg(at(0, 0.088, -0.028), [0.028, 0.028, 0.03]),
      limb(at(0, 0.03, 0.05), at(0, 0.02, 0.115), 0.018, 0.012),
    ),
    [-0.02, 0.32, -0.08],
    [0.12, 0.5, 0.16],
    '#262833',
    0.6,
  );
  c.cone('head', 'gloss', 0.0115, 0.042, at(0, 0.084, -0.07), '#f0a531', [-Math.PI / 2, 0, 0]);
  for (const side of [-1, 1])
    c.blob('head', 'gloss', at(side * 0.018, 0.097, -0.045), 0.0062, '#fbf6ea');

  // The pumpkin.
  const ribs = (x: number, y: number, z: number) =>
    egg([0, -0.17, 0], [0.115, 0.092, 0.115])(x, y, z) -
    Math.abs(Math.cos(Math.atan2(x, z) * 5)) * 0.009;
  c.form('prop', 'gloss', ribs, [-0.15, -0.29, -0.15], [0.15, -0.05, 0.15], '#ee7d22');
  c.line(
    'prop',
    'wood',
    [
      [0, -0.08, 0],
      [0.008, -0.055, 0.004],
      [0.02, -0.04, 0.004],
    ],
    0.0125,
    '#5b7a35',
  );
  c.line(
    'prop',
    'metal',
    [
      [0, -0.15, -0.115],
      [0, -0.04, -0.075],
      [0, 0.005, 0],
      [0, -0.04, 0.075],
      [0, -0.15, 0.115],
    ],
    0.0042,
    '#4b4038',
  );
  for (const side of [-1, 1]) {
    c.on('prop');
    c.cone(
      'prop',
      'glow',
      0.021,
      0.034,
      [side * 0.043, -0.15, front(ribs, side * 0.043, -0.15) + 0.002],
      '#ffd45c',
      [0.25, 0, 0],
    );
  }
  c.line(
    'prop',
    'glow',
    [-0.06, -0.03, 0, 0.03, 0.06].map((x): Point => [
      x,
      -0.205 + (x / 0.06) ** 2 * 0.018,
      front(ribs, x, -0.205) - 0.001,
    ]),
    0.0085,
    '#ffd45c',
  );
});
