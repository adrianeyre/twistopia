import {
  HEAD_HIGH,
  HEAD_LOW,
  bigHead,
  buttons,
  costume,
  cuffs,
  drawn,
  eyes,
  front,
  gloves,
  sleeves,
  suit,
} from '../kit/costumes.ts';
import type { Point } from '../kit/costumes.ts';
import { ball, blend, egg, limb, mirrored } from '../kit/sculpt.ts';

/** A lion dressed as a bandmaster, with a baton. */
const [TAWNY, MANE, CREAM, RED, GOLD, INK] = [
  '#dda047',
  '#a4511f',
  '#f8e6bd',
  '#c02a30',
  '#eab640',
  '#2a1a14',
];

export default costume((c) => {
  suit(c, { fur: TAWNY, pads: '#7b3f1c', fat: 0.03 });
  // A red coat with gold braid.
  const coat = blend(
    0.08,
    egg([0, 0.12, -0.005], [0.212, 0.23, 0.188]),
    egg([0, 0.28, 0], [0.198, 0.18, 0.152]),
    mirrored(ball([0.15, 0.345, 0.005], 0.088)),
  );
  c.form(
    'chest',
    'cloth',
    (x, y, z) => Math.max(coat(x, y, z), 0.0 - y),
    [-0.33, -0.05, -0.28],
    [0.33, 0.5, 0.28],
    RED,
  );
  sleeves(c, RED, { ease: 0.032 });
  cuffs(c, GOLD, 0.074, 'gold');
  gloves(c, '#fbf8f0', 1.45);
  c.hoop('chest', 'gloss', 0.196, 0.022, '#fbf8f0', {
    at: [0, 0.02, 0],
    turn: [Math.PI / 2, 0, 0],
    size: [1.08, 0.96, 1.4],
  });
  buttons(c, coat, [0.32, 0.24, 0.16, 0.08], GOLD, 0.015);
  for (const y of [0.32, 0.24, 0.16, 0.08]) {
    for (const side of [-1, 1]) {
      const reach = 0.07 + y * 0.12;
      c.line(
        'chest',
        'gold',
        [0.015, 0.6, 1].map((share): Point => [
          side * reach * share,
          y + share * 0.008,
          front(coat, side * reach * share, y) - 0.002,
        ]),
        0.0062,
        GOLD,
      );
      c.blob(
        'chest',
        'gold',
        [side * reach, y + 0.008, front(coat, side * reach, y) - 0.002],
        [0.011, 0.011, 0.008],
        GOLD,
      );
    }
  }
  c.pair('chest', 'gold', [0.178, 0.405, 0.005], [0.075, 0.026, 0.07], GOLD, [0, 0, -0.38]);
  const tail = blend(
    0.02,
    limb([0, -0.02, 0.13], [0, -0.22, 0.27], 0.028, 0.02),
    limb([0, -0.22, 0.27], [0.03, -0.12, 0.42], 0.02, 0.018),
  );
  c.form('hips', 'cloth', tail, [-0.08, -0.3, 0.08], [0.1, 0.05, 0.47], TAWNY, 0.8);
  c.blob('hips', 'cloth', [0.037, -0.09, 0.45], [0.045, 0.045, 0.058], MANE, [0.6, 0, 0]);

  // Two rings of soft tufts make the mane.
  const tufts = (count: number, far: number, size: number, z: number, twist: number) =>
    Array.from({ length: count }, (_, index) => {
      const angle = ((index + twist) / count) * Math.PI * 2;
      return egg(
        [Math.sin(angle) * far, 0.15 + Math.cos(angle) * far * 1.02, z],
        [size, size, size * 1.3],
      );
    });
  c.form(
    'head',
    'cloth',
    blend(
      0.022,
      egg([0, 0.15, 0.06], [0.23, 0.235, 0.16]),
      ...tufts(13, 0.225, 0.062, 0.0, 0),
      ...tufts(11, 0.2, 0.07, 0.1, 0.5),
    ),
    [-0.34, -0.17, -0.12],
    [0.34, 0.48, 0.28],
    (x, y, z) => (z < -0.03 || Math.hypot(x, y - 0.15) < 0.2 ? '#bf6a2a' : MANE),
  );
  const skull = blend(
    0.05,
    bigHead(0.178, 0.17, 0.175),
    mirrored(egg([0.07, 0.085, -0.05], [0.1, 0.085, 0.11])),
  );
  c.form(
    'head',
    'cloth',
    blend(0.02, skull, mirrored(egg([0.135, 0.315, -0.02], [0.056, 0.058, 0.034]))),
    HEAD_LOW,
    HEAD_HIGH,
    TAWNY,
  );
  c.pair('head', 'cloth', [0.137, 0.317, -0.045], [0.033, 0.035, 0.014], CREAM);
  eyes(c, skull, { x: 0.064, y: 0.185, size: 0.029, iris: '#7a4a1c', lid: '#8f4a1f' });
  const muzzle = blend(
    0.028,
    egg([0, 0.08, -0.165], [0.08, 0.055, 0.06]),
    mirrored(egg([0.035, 0.092, -0.185], [0.046, 0.04, 0.044])),
  );
  c.form('head', 'cloth', muzzle, [-0.12, 0, -0.27], [0.12, 0.17, -0.08], CREAM, 0.8);
  c.form(
    'head',
    'gloss',
    blend(
      0.012,
      mirrored(egg([0.014, 0.128, -0.222], [0.022, 0.015, 0.016])),
      egg([0, 0.116, -0.224], [0.013, 0.014, 0.014]),
    ),
    [-0.05, 0.09, -0.26],
    [0.05, 0.16, -0.19],
    '#6b2f22',
    0.5,
  );
  drawn(
    c,
    muzzle,
    [
      [0, 0.108],
      [0, 0.09],
      [0, 0.074],
    ],
    0.0042,
    INK,
  );
  drawn(
    c,
    muzzle,
    [
      [-0.05, 0.08],
      [-0.028, 0.066],
      [0, 0.073],
      [0.028, 0.066],
      [0.05, 0.08],
    ],
    0.0042,
    INK,
  );
  for (const side of [-1, 1])
    for (const [x, y] of [
      [0.045, 0.1],
      [0.058, 0.088],
      [0.044, 0.084],
    ] as const)
      c.blob('head', 'gloss', [side * x, y, front(muzzle, side * x, y) + 0.001], 0.0042, '#a4511f');

  c.line(
    'prop',
    'gloss',
    [
      [0, -0.05, 0.02],
      [0, 0.12, -0.05],
      [0, 0.3, -0.12],
    ],
    0.0065,
    '#fbf8f0',
  );
  c.blob('prop', 'gloss', [0, -0.045, 0.018], [0.018, 0.034, 0.018], '#6b2f22', [-0.38, 0, 0]);
  c.blob('prop', 'gold', [0, 0.303, -0.121], 0.0115, GOLD);
});
