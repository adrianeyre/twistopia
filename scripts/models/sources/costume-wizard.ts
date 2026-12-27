import {
  belt,
  cape,
  chestForm,
  costume,
  flare,
  front,
  shoes,
  top,
  trousers,
} from '../kit/costumes.ts';
import type { Point } from '../kit/costumes.ts';
import { blend, carve, egg, limb, mirrored, slab } from '../kit/sculpt.ts';

/** A wizard with stars on a midnight robe, and a crystal on a crooked staff. */
const [ROBE, INSIDE, GOLD, BEARD] = ['#3b3490', '#7a4fc0', '#f3c14b', '#f0eee8'];

export default costume((c) => {
  const chest = chestForm(0.024);
  top(c, ROBE, 0.024);
  trousers(c, '#2c2770', { ease: 0.006 });
  shoes(c, '#6b4426', { long: 0.03 });
  c.form(
    'upper-arm',
    'cloth',
    limb([0, 0, 0], [0, -0.26, 0], 0.078, 0.072),
    [-0.12, -0.38, -0.12],
    [0.12, 0.11, 0.12],
    ROBE,
  );
  // Wide sleeves that hang open at the wrist.
  c.turned(
    'forearm',
    'cloth',
    [
      [0.045, 0.06],
      [0.075, 0.03],
      [0.078, -0.03],
      [0.092, -0.12],
      [0.115, -0.205],
      [0.119, -0.215],
      [0.111, -0.212],
      [0.08, -0.12],
      [0.05, -0.06],
    ],
    (_x, y) => (y < -0.185 ? GOLD : ROBE),
  );
  c.turned(
    'forearm',
    'cloth',
    [
      [0.111, -0.211],
      [0.08, -0.12],
      [0.04, -0.07],
    ],
    INSIDE,
  );
  flare(c, (_x, y) => (y < -0.655 ? GOLD : ROBE), {
    from: 0.11,
    to: -0.7,
    wide: [0.168, 0.35],
    folds: 10,
    depth: 0.075,
  });
  belt(c, GOLD, undefined, 0.168, 0.013);
  c.line(
    'hips',
    'gold',
    [
      [0.04, 0.09, -0.155],
      [0.05, -0.05, -0.2],
      [0.05, -0.2, -0.235],
    ],
    0.008,
    GOLD,
  );
  c.blob('hips', 'gold', [0.05, -0.22, -0.24], [0.016, 0.026, 0.016], GOLD);
  cape(c, ROBE, INSIDE, 0.55, 0.3);
  for (const [x, y, size] of [
    [0.11, 0.3, 0.026],
    [-0.12, 0.2, 0.03],
    [0.1, 0.11, 0.022],
  ] as const)
    c.star('chest', 'gold', [x, y, front(chest, x, y) - 0.004], size, GOLD);
  for (const [angle, y, size] of [
    [0.35, -0.12, 0.03],
    [-0.5, -0.3, 0.04],
    [0.55, -0.46, 0.034],
    [-0.15, -0.52, 0.026],
  ] as const) {
    const far = 0.168 + 0.182 * ((0.11 - y) / 0.81) ** 0.8 + 0.02;
    c.star(
      'hips',
      'gold',
      [Math.sin(angle) * far * 1.05, y, -Math.cos(angle) * far * 0.9],
      size,
      GOLD,
    );
  }

  const beard = carve(
    0.012,
    blend(
      0.035,
      egg([0, 0.05, -0.04], [0.094, 0.08, 0.085]),
      limb([0, 0.0, -0.095], [0, -0.24, -0.16], 0.07, 0.016),
      mirrored(limb([0.094, 0.15, 0.0], [0.087, 0.05, -0.02], 0.022, 0.032)),
    ),
    slab([0, 0.153, -0.12], [0.074, 0.068, 0.1], 0.03),
  );
  c.form(
    'head',
    'matte',
    (x, y, z) => beard(x, y, z) + Math.sin(x * 120 + Math.sin(y * 30) * 1.2) * 0.0026,
    [-0.15, -0.29, -0.22],
    [0.15, 0.2, 0.08],
    BEARD,
    0.72,
  );
  for (const side of [-1, 1]) {
    c.form(
      'head',
      'matte',
      limb([side * 0.01, 0.083, -0.127], [side * 0.082, 0.03, -0.13], 0.0185, 0.006),
      [-0.12, 0.0, -0.18],
      [0.12, 0.13, -0.07],
      '#fbfaf6',
      0.55,
    );
    c.form(
      'head',
      'matte',
      limb([side * 0.02, 0.163, -0.113], [side * 0.068, 0.17, -0.1], 0.0125, 0.006),
      [-0.1, 0.13, -0.15],
      [0.1, 0.2, -0.06],
      '#fbfaf6',
      0.5,
    );
  }
  // A tall hat with a bend in it.
  const hat = blend(
    0.03,
    limb([0, 0.23, 0.01], [0, 0.4, 0.02], 0.112, 0.07),
    limb([0, 0.4, 0.02], [-0.03, 0.52, 0.05], 0.07, 0.042),
    limb([-0.03, 0.52, 0.05], [-0.11, 0.59, 0.09], 0.042, 0.012),
  );
  c.form(
    'head',
    'cloth',
    (x, y, z) => Math.max(hat(x, y, z), 0.19 - y),
    [-0.17, 0.16, -0.14],
    [0.15, 0.64, 0.17],
    ROBE,
  );
  c.turned(
    'head',
    'cloth',
    [
      [0.1, 0.012],
      [0.16, 0.008],
      [0.235, -0.006],
      [0.24, -0.002],
      [0.235, 0.004],
      [0.16, 0.022],
      [0.11, 0.034],
    ],
    ROBE,
    { at: [0, 0.196, 0.01], turn: [0.06, 0, 0] },
  );
  c.turned(
    'head',
    'cloth',
    [
      [0.117, 0.018],
      [0.123, 0.02],
      [0.119, 0.058],
      [0.112, 0.06],
    ],
    GOLD,
    { at: [0, 0.196, 0.01], turn: [0.06, 0, 0] },
  );
  for (const [x, y, size] of [
    [0.02, 0.32, 0.032],
    [-0.045, 0.41, 0.022],
    [0.04, 0.45, 0.018],
  ] as const)
    c.star('head', 'gold', [x, y, front(hat, x, y) - 0.004], size, GOLD);
  c.blob('head', 'gold', [-0.118, 0.592, 0.093], 0.02, GOLD);

  const wood = blend(
    0.012,
    limb([0, -0.72, 0], [0.01, -0.2, 0.0], 0.014, 0.016),
    limb([0.01, -0.2, 0], [-0.005, 0.35, 0], 0.016, 0.019),
    limb([-0.005, 0.35, 0], [0.05, 0.47, 0], 0.018, 0.015),
    limb([0.05, 0.47, 0], [0.03, 0.58, 0], 0.015, 0.01),
    limb([-0.005, 0.35, 0], [-0.06, 0.46, 0], 0.016, 0.013),
    limb([-0.06, 0.46, 0], [-0.045, 0.56, 0], 0.013, 0.008),
  );
  c.form('prop', 'wood', wood, [-0.1, -0.76, -0.05], [0.1, 0.63, 0.05], '#7a5330', 0.62);
  c.blob('prop', 'glow', [-0.005, 0.485, 0], [0.045, 0.052, 0.045], '#8fe9ff');
  c.hoop('prop', 'gold', 0.021, 0.006, GOLD, {
    at: [-0.002, 0.3, 0],
    turn: [Math.PI / 2, 0, 0] as Point,
  });
});
