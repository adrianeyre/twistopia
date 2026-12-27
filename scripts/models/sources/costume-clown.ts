import {
  chestForm,
  costume,
  cuffs,
  drawn,
  front,
  gloves,
  ruff,
  shoes,
  smile,
  trousers,
  sleeves,
  top,
  hipsForm,
  spots,
} from '../kit/costumes.ts';
import { ball, blend, egg, limb } from '../kit/sculpt.ts';

/** A clown in a baggy yellow suit, with a horn that has a big rubber bulb. */
const GREEN = '#3fa95c';
const [YELLOW, RED, BLUE, ORANGE, WHITE] = ['#f6c02c', '#d8322a', '#2f7fd0', '#ee6a1f', '#fbf6ee'];

export default costume((c) => {
  const colours = [RED, BLUE, GREEN];
  top(c, YELLOW, 0.032);
  trousers(c, YELLOW, { ease: 0.016, baggy: 0.026 });
  sleeves(c, YELLOW, { ease: 0.014, baggy: 0.016 });
  spots(
    c,
    'chest',
    chestForm(0.032),
    { from: 0.36, to: -0.02, step: 0.1, round: 7 },
    0.027,
    colours,
  );
  spots(c, 'hips', hipsForm(0.024), { from: 0.05, to: -0.06, step: 0.1, round: 8 }, 0.027, colours);
  const arm = limb([0, 0, 0], [0, -0.265, 0], 0.074, 0.08);
  spots(c, 'upper-arm', arm, { from: -0.03, to: -0.25, step: 0.085, round: 4 }, 0.023, colours);
  const lower = limb([0, 0, 0], [0, -0.185, 0], 0.078, 0.071);
  spots(c, 'forearm', lower, { from: -0.03, to: -0.15, step: 0.085, round: 4 }, 0.023, colours);
  const leg = limb([0, 0, 0], [0, -0.41, 0], 0.113, 0.105);
  spots(c, 'thigh', leg, { from: -0.08, to: -0.4, step: 0.095, round: 5 }, 0.026, colours);
  const shin = limb([0, 0, 0], [0, -0.33, 0.005], 0.105, 0.089);
  spots(c, 'shin', shin, { from: -0.06, to: -0.34, step: 0.095, round: 5 }, 0.026, colours);
  cuffs(c, RED, 0.07);
  gloves(c, WHITE, 1.2);
  shoes(c, RED, { long: 0.1, wide: 0.03, sole: WHITE });
  ruff(c, WHITE, RED, 0.43, 0.2);
  for (const [y, colour] of [
    [0.3, RED],
    [0.19, BLUE],
    [0.08, GREEN],
  ] as const) {
    c.blob('chest', 'cloth', [0, y, front(chestForm(0.032), 0, y) - 0.012], 0.031, colour);
  }

  // A white face, with everything painted on much too large.
  const face = blend(
    0.03,
    egg([0, 0.128, -0.006], [0.106, 0.124, 0.116]),
    egg([0, 0.06, -0.035], [0.074, 0.058, 0.078]),
  );
  c.form(
    'head',
    'gloss',
    (x, y, z) => Math.max(face(x, y, z), z - 0.03),
    [-0.15, -0.03, -0.18],
    [0.15, 0.29, 0.08],
    WHITE,
    0.7,
  );
  c.form(
    'head',
    'gloss',
    egg([0, 0.062, -0.052], [0.062, 0.031, 0.069]),
    [-0.09, 0.01, -0.16],
    [0.09, 0.12, 0.05],
    RED,
    0.6,
  );
  drawn(
    c,
    egg([0, 0.062, -0.052], [0.062, 0.031, 0.069]),
    smile(0.068, 0.045, 0.015),
    0.0045,
    '#3a1512',
  );
  c.blob('head', 'gloss', [0, 0.112, -0.137], 0.03, RED);
  for (const side of [-1, 1]) {
    const x = side * 0.043;
    c.blob('head', 'gloss', [x, 0.152, front(face, x, 0.152) + 0.004], [0.02, 0.043, 0.009], BLUE, [
      -0.12,
      side * -0.3,
      0,
    ]);
    c.blob(
      'head',
      'gloss',
      [x, 0.146, front(face, x, 0.146) - 0.003],
      [0.0155, 0.02, 0.009],
      WHITE,
      [0, side * -0.3, 0],
    );
    c.blob(
      'head',
      'gloss',
      [x * 0.96, 0.144, front(face, x, 0.144) - 0.01],
      [0.008, 0.0105, 0.005],
      '#1b1512',
    );
    drawn(
      c,
      face,
      [
        [side * 0.024, 0.204],
        [side * 0.045, 0.216],
        [side * 0.064, 0.205],
      ],
      0.005,
      '#3a1512',
    );
    c.blob(
      'head',
      'gloss',
      [side * 0.076, 0.092, front(face, side * 0.076, 0.092) + 0.003],
      [0.018, 0.018, 0.008],
      '#f08a80',
      [0, side * -0.7, 0],
    );
  }
  // Two great puffs of hair, and a hat that is far too small.
  const puff = blend(
    0.012,
    ...Array.from({ length: 26 }, (_, index) => {
      const height = 1 - ((index + 0.5) / 26) * 2;
      const [flat, angle] = [Math.sqrt(1 - height * height), index * 2.39996];
      return ball(
        [
          0.135 + Math.sin(angle) * flat * 0.055,
          0.165 + height * 0.075,
          0.015 + Math.cos(angle) * flat * 0.075,
        ],
        0.033,
      );
    }),
  );
  c.form(
    'head',
    'matte',
    (x, y, z) => puff(Math.abs(x), y, z),
    [-0.26, 0.03, -0.12],
    [0.26, 0.3, 0.16],
    ORANGE,
  );
  c.form(
    'head',
    'gloss',
    (x, y, z) =>
      Math.max(
        egg([0, 0.15, 0.012], [0.112, 0.12, 0.118])(x, y, z),
        0.17 - y + Math.max(0, -z) * 0.5,
      ),
    [-0.15, 0.12, -0.15],
    [0.15, 0.3, 0.16],
    WHITE,
  );
  const hat = {
    at: [0.035, 0.262, -0.02] as [number, number, number],
    turn: [-0.1, 0, -0.26] as [number, number, number],
  };
  c.turned(
    'head',
    'cloth',
    [
      [0, 0],
      [0.088, 0],
      [0.092, 0.006],
      [0.088, 0.012],
      [0.056, 0.014],
      [0.05, 0.085],
      [0.047, 0.09],
      [0, 0.092],
    ],
    BLUE,
    hat,
  );
  c.turned(
    'head',
    'cloth',
    [
      [0.0555, 0.014],
      [0.0575, 0.016],
      [0.0565, 0.034],
      [0.054, 0.036],
    ],
    YELLOW,
    hat,
  );
  c.line(
    'head',
    'leaf',
    [
      [0.07, 0.29, -0.05],
      [0.085, 0.33, -0.055],
      [0.08, 0.37, -0.06],
    ],
    0.004,
    '#3f9b57',
  );
  for (let petal = 0; petal < 6; petal++) {
    const angle = (petal / 6) * Math.PI * 2;
    c.blob(
      'head',
      'gloss',
      [0.08 + Math.cos(angle) * 0.021, 0.375 + Math.sin(angle) * 0.021, -0.063],
      [0.013, 0.013, 0.006],
      WHITE,
    );
  }
  c.blob('head', 'gloss', [0.08, 0.375, -0.067], 0.011, YELLOW);

  // The horn points forwards and up.
  c.blob('prop', 'gloss', [0, -0.02, 0.045], [0.048, 0.048, 0.062], '#23201f');
  c.line(
    'prop',
    'gold',
    [
      [0, -0.02, 0.0],
      [0, 0, -0.06],
      [0, 0.03, -0.12],
      [0.03, 0.055, -0.13],
      [0.03, 0.05, -0.08],
      [0, 0.035, -0.09],
      [0, 0.05, -0.17],
      [0, 0.07, -0.22],
    ],
    0.012,
    '#e0ac3c',
  );
  c.turned(
    'prop',
    'gold',
    [
      [0.012, 0],
      [0.018, 0.05],
      [0.034, 0.085],
      [0.066, 0.108],
      [0.07, 0.112],
      [0.062, 0.108],
      [0.03, 0.082],
      [0.008, 0.04],
    ],
    '#e6b548',
    { at: [0, 0.062, -0.2], turn: [-1.2, 0, 0] },
  );
});
