import {
  HEAD_HIGH,
  HEAD_LOW,
  bigHead,
  costume,
  drawn,
  eyes,
  front,
  smile,
  suit,
  wings,
} from '../kit/costumes.ts';
import type { Point } from '../kit/costumes.ts';
import { blend, egg, limb } from '../kit/sculpt.ts';

/** A plump bee with striped fur, and a pot of honey. */
const [YELLOW, BLACK, HONEY] = ['#f7c22e', '#2b2422', '#e8951f'];

export default costume((c) => {
  suit(c, {
    fur: YELLOW,
    paw: BLACK,
    foot: BLACK,
    fat: 0.062,
    pattern: (y, joint) =>
      joint === 'chest' || joint === 'hips'
        ? Math.floor((y + (joint === 'hips' ? 0.085 : 0) + 1) / 0.085) % 2
          ? YELLOW
          : BLACK
        : BLACK,
  });
  c.cone('hips', 'gloss', 0.035, 0.11, [0, -0.03, 0.24], BLACK, [Math.PI / 2 + 0.25, 0, 0]);
  // A ruff of soft fur round the neck.
  c.form(
    'chest',
    'cloth',
    blend(
      0.015,
      ...Array.from({ length: 14 }, (_, index) => {
        const angle = (index / 14) * Math.PI * 2;
        return egg([Math.sin(angle) * 0.14, 0.41, Math.cos(angle) * 0.125], [0.05, 0.046, 0.05]);
      }),
    ),
    [-0.23, 0.32, -0.21],
    [0.23, 0.49, 0.21],
    '#fbe6a4',
  );
  wings(
    c,
    [
      { from: [0.03, 0.31, 0.17], to: [0.45, 0.6, 0.27], wide: 0.15 },
      { from: [0.03, 0.24, 0.17], to: [0.36, 0.12, 0.26], wide: 0.11 },
    ],
    (x, y) => (Math.hypot(x - 0.3, y - 0.45) < 0.12 ? '#f4fbff' : '#cfe9f7'),
    '#7f9fb5',
  );

  const skull = bigHead(0.2, 0.19, 0.192);
  c.form(
    'head',
    'cloth',
    blend(0.03, skull, limb([0, 0, 0], [0, -0.06, 0], 0.12, 0.13)),
    HEAD_LOW,
    HEAD_HIGH,
    (_x, y, z) => (y > 0.225 - z * 0.3 || z > 0.05 ? BLACK : YELLOW),
  );
  eyes(c, skull, { x: 0.077, y: 0.165, size: 0.042, iris: '#4b8f3a', lash: BLACK });
  c.blob(
    'head',
    'gloss',
    [0, 0.118, front(skull, 0, 0.118) + 0.001],
    [0.017, 0.012, 0.011],
    '#a8622a',
  );
  drawn(c, skull, smile(0.094, 0.055, 0.028), 0.0052, '#4a2a1a');
  c.pair(
    'head',
    'gloss',
    [0.135, 0.098, front(skull, 0.135, 0.098) + 0.005],
    [0.028, 0.02, 0.01],
    '#f58f5c',
    [0, -0.85, 0],
  );
  for (const side of [-1, 1]) {
    c.line(
      'head',
      'gloss',
      [
        [side * 0.06, 0.32, -0.05],
        [side * 0.09, 0.42, -0.07],
        [side * 0.14, 0.475, -0.12],
      ],
      0.0105,
      BLACK,
    );
    c.blob('head', 'gloss', [side * 0.147, 0.482, -0.127], 0.031, YELLOW);
  }

  // Honey runs down the side of the pot, and a dipper stands in it.
  const pot: Point = [0, 0.03, -0.045];
  c.turned(
    'prop',
    'gloss',
    [
      [0, -0.09],
      [0.06, -0.09],
      [0.085, -0.06],
      [0.096, 0.0],
      [0.085, 0.05],
      [0.07, 0.07],
      [0.08, 0.082],
      [0.08, 0.094],
      [0.068, 0.095],
      [0.066, 0.08],
      [0, 0.078],
    ],
    (_x, y) => (y > 0.066 ? '#b96f35' : '#d88b45'),
    { at: pot },
  );
  c.cylinder('prop', 'gloss', [0.067, 0.067, 0.01], [0, pot[1] + 0.085, pot[2]], HONEY);
  for (const [angle, drop] of [
    [3.0, 0.075],
    [2.55, 0.05],
    [3.5, 0.045],
    [1.6, 0.06],
    [4.7, 0.055],
  ] as const) {
    const at = (y: number, far: number): Point => [
      Math.sin(angle) * far,
      pot[1] + y,
      pot[2] + Math.cos(angle) * far,
    ];
    c.line(
      'prop',
      'gloss',
      [at(0.092, 0.07), at(0.09, 0.084), at(0.05, 0.088), at(0.095 - drop - 0.02, 0.095)],
      0.0105,
      HONEY,
    );
  }
  c.box('prop', 'matte', [0.095, 0.045, 0.01], [0, pot[1] - 0.02, pot[2] - 0.091], '#fbf6e2');
  c.line(
    'prop',
    'wood',
    [
      [0.01, 0.1, -0.05],
      [0.045, 0.25, -0.03],
    ],
    0.0075,
    '#d9b27a',
  );
  for (let ring = 0; ring < 4; ring++)
    c.blob(
      'prop',
      'wood',
      [0.045 + ring * 0.0032, 0.255 + ring * 0.0145, -0.0295 + ring * 0.002],
      [0.024 - Math.abs(ring - 1.5) * 0.004, 0.0062, 0.024 - Math.abs(ring - 1.5) * 0.004],
      '#c79a5c',
      [0, 0, -0.2],
    );
});
