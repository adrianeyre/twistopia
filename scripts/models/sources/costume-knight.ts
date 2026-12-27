import { chestForm, costume, flare, front, hipsForm } from '../kit/costumes.ts';
import type { Point } from '../kit/costumes.ts';
import { sheet } from '../kit/fairground.ts';
import { pick } from '../kit/part.ts';
import { ball, blend, egg, limb, mirrored, slab } from '../kit/sculpt.ts';

/** A knight in shining armour, with a red plume and a banner on a lance. */
const [STEEL, DARK, RED, GOLD, BLUE] = ['#c4ced5', '#59656e', '#c22a30', '#e6b340', '#24539c'];
const FLAT: Point = [Math.PI / 2, 0, 0];

export default costume((c) => {
  // The breastplate has a ridge down the middle.
  const plate = blend(0.05, chestForm(0.026), egg([0, 0.24, -0.04], [0.16, 0.17, 0.14]));
  c.form(
    'chest',
    'metal',
    (x, y, z) => plate(x, y, z) - (z < 0 ? 0.012 * Math.exp(-((x / 0.03) ** 2)) : 0),
    [-0.3, -0.15, -0.24],
    [0.3, 0.5, 0.22],
    STEEL,
  );
  // A surcoat over it, in the colours of the park.
  const cloth = (x: number, y: number, z: number) =>
    Math.max(plate(x, y, z) - 0.02, Math.abs(x) - 0.088, y - 0.36, z > 0.0 ? 1 : -1);
  c.form(
    'chest',
    'cloth',
    cloth,
    [-0.12, -0.16, -0.27],
    [0.12, 0.42, 0.03],
    (x) => (x > 0 ? RED : BLUE),
    0.8,
  );
  for (const x of [-0.09, 0.09])
    c.line(
      'chest',
      'gold',
      [-0.05, 0.08, 0.2, 0.3, 0.355].map((y): Point => [x, y, front(cloth, x * 0.94, y) - 0.001]),
      0.0068,
      GOLD,
    );
  const crest = front(cloth, 0.01, 0.22);
  c.form(
    'chest',
    'gold',
    (x, y, z) =>
      Math.max(
        Math.abs(x) - 0.052 + Math.max(0, 0.2 - y) * 0.75,
        Math.abs(z - crest) - 0.013,
        y - 0.265,
        0.13 - y,
      ),
    [-0.08, 0.1, crest - 0.03],
    [0.08, 0.3, crest + 0.03],
    GOLD,
    0.6,
  );
  c.star('chest', 'gloss', [0, 0.212, crest - 0.015], 0.036, '#fbf8f0');

  c.form('hips', 'metal', hipsForm(0.016), [-0.24, -0.2, -0.2], [0.24, 0.2, 0.2], DARK);
  flare(c, (x) => (x > 0 ? RED : BLUE), {
    from: 0.1,
    to: -0.27,
    wide: [0.164, 0.215],
    folds: 8,
    depth: 0.05,
    open: 0.0,
  });
  c.hoop('hips', 'gloss', 0.168, 0.02, '#4a2f1c', {
    at: [0, 0.095, 0.004],
    turn: FLAT,
    size: [1.1, 0.9, 1.5],
  });
  c.box('hips', 'gold', [0.066, 0.054, 0.018], [0, 0.095, -0.163], GOLD);

  // Overlapping plates on the arms and legs.
  const plates = (
    joint: 'upper-arm' | 'thigh',
    from: number,
    count: number,
    step: number,
    wide: number,
  ) => {
    for (let index = 0; index < count; index++)
      c.turned(
        joint,
        'metal',
        [
          [wide - index * 0.004 - 0.02, from - index * step + 0.02],
          [wide - index * 0.004, from - index * step],
          [wide + 0.012 - index * 0.004, from - index * step - step * 1.15],
          [wide - 0.004 - index * 0.004, from - index * step - step * 1.1],
        ],
        index % 2 ? '#b4bfc7' : STEEL,
      );
  };
  c.form(
    'upper-arm',
    'metal',
    blend(0.02, egg([0.012, 0.0, 0], [0.105, 0.085, 0.105])),
    [-0.14, -0.11, -0.14],
    [0.15, 0.12, 0.14],
    STEEL,
  );
  c.hoop('upper-arm', 'gold', 0.1, 0.0075, GOLD, { at: [0.008, -0.03, 0], turn: FLAT });
  plates('upper-arm', -0.05, 3, 0.055, 0.07);
  c.form(
    'upper-arm',
    'metal',
    limb([0, -0.18, 0], [0, -0.265, 0], 0.056, 0.056),
    [-0.09, -0.35, -0.09],
    [0.09, -0.1, 0.09],
    DARK,
  );
  c.blob('forearm', 'metal', [0, 0.0, 0.01], [0.066, 0.06, 0.072], STEEL);
  c.turned(
    'forearm',
    'metal',
    [
      [0.05, -0.035],
      [0.062, -0.04],
      [0.054, -0.15],
      [0.062, -0.19],
      [0.078, -0.235],
      [0.07, -0.236],
      [0.045, -0.2],
    ],
    STEEL,
  );
  c.hoop('forearm', 'gold', 0.0755, 0.006, GOLD, { at: [0, -0.232, 0], turn: FLAT });
  c.form(
    'forearm',
    'metal',
    blend(
      0.012,
      egg([0, -0.285, 0], [0.034, 0.058, 0.047]),
      limb([0, -0.25, -0.03], [0, -0.285, -0.056], 0.019, 0.016),
    ),
    [-0.08, -0.38, -0.1],
    [0.08, -0.19, 0.08],
    DARK,
    0.75,
  );
  c.form(
    'thigh',
    'metal',
    limb([0, 0, 0], [0, -0.38, 0], 0.096, 0.076),
    [-0.13, -0.5, -0.13],
    [0.13, 0.13, 0.13],
    DARK,
  );
  plates('thigh', -0.1, 4, 0.066, 0.099);
  c.form(
    'shin',
    'metal',
    blend(
      0.02,
      egg([0, 0.0, -0.022], [0.08, 0.078, 0.078]),
      limb([0, -0.08, 0], [0, -0.35, 0], 0.074, 0.062),
    ),
    [-0.12, -0.46, -0.13],
    [0.12, 0.12, 0.12],
    STEEL,
  );
  c.line(
    'shin',
    'metal',
    [
      [0, -0.08, -0.076],
      [0, -0.22, -0.074],
      [0, -0.35, -0.066],
    ],
    0.0085,
    '#e2e9ed',
  );
  c.blob('shin', 'gold', [0, 0.0, -0.1], [0.02, 0.02, 0.01], GOLD);
  const shoe = blend(
    0.03,
    limb([0, 0.012, 0.01], [0, -0.025, 0], 0.057),
    limb([0, -0.034, 0.03], [0, -0.042, -0.14], 0.053, 0.03),
  );
  c.form(
    'foot',
    'metal',
    (x, y, z) => Math.max(shoe(x, y, z) + Math.sin(z * 110) * 0.002, -0.078 - y),
    [-0.09, -0.11, -0.21],
    [0.09, 0.09, 0.11],
    STEEL,
  );

  // The visor is up, so that people can see who it is.
  const helm = blend(
    0.02,
    egg([0, 0.145, 0.01], [0.13, 0.15, 0.14]),
    limb([0, 0.02, 0.012], [0, -0.03, 0.012], 0.105, 0.115),
  );
  const gap = slab([0, 0.105, -0.13], [0.076, 0.085, 0.1], 0.04);
  c.form(
    'head',
    'metal',
    (x, y, z) =>
      Math.max(
        helm(x, y, z) - 0.011 * Math.exp(-((x / 0.012) ** 2)) * (y > 0.15 ? 1 : 0),
        -gap(x, y, z),
      ),
    [-0.17, -0.15, -0.18],
    [0.17, 0.33, 0.19],
    STEEL,
    0.85,
  );
  const visor = (x: number, y: number, z: number) =>
    Math.max(
      egg([0, 0.23, -0.07], [0.139, 0.075, 0.118])(x, y, z),
      -egg([0, 0.215, -0.04], [0.128, 0.072, 0.11])(x, y, z),
      z + 0.02,
    );
  c.form('head', 'metal', visor, [-0.17, 0.13, -0.22], [0.17, 0.33, 0.02], '#b4bfc7', 0.72);
  if (c.detail < 2)
    for (const x of [-0.06, -0.03, 0, 0.03, 0.06])
      c.box(
        'head',
        'gloss',
        [0.007, 0.036, 0.008],
        [x, 0.235, front(visor, x, 0.235) + 0.001],
        '#20262b',
        [-0.2, x * -4, 0],
      );
  for (const side of [-1, 1])
    c.cylinder('head', 'gold', [0.021, 0.021, 0.016], [side * 0.136, 0.17, -0.02], GOLD, [
      0,
      0,
      Math.PI / 2,
    ]);
  c.hoop('head', 'gold', 0.112, 0.0085, GOLD, { at: [0, -0.045, 0.012], turn: FLAT });
  const plume = blend(
    0.03,
    limb([0, 0.29, 0.03], [0, 0.4, 0.06], 0.024, 0.045),
    limb([0, 0.4, 0.06], [0, 0.4, 0.17], 0.045, 0.048),
    limb([0, 0.4, 0.17], [0, 0.25, 0.25], 0.048, 0.04),
    limb([0, 0.25, 0.25], [0, 0.09, 0.245], 0.04, 0.012),
  );
  c.form(
    'head',
    'cloth',
    (x, y, z) => plume(x, y, z) + Math.sin(Math.atan2(y - 0.24, z - 0.07) * 26) * 0.005,
    [-0.08, 0.05, -0.02],
    [0.08, 0.48, 0.33],
    RED,
  );
  c.form(
    'chest',
    'metal',
    mirrored(ball([0.155, 0.37, 0], 0.09)),
    [-0.27, 0.26, -0.11],
    [0.27, 0.48, 0.11],
    STEEL,
  );

  c.line(
    'prop',
    'wood',
    [
      [0, -0.72, 0],
      [0, 0.72, 0],
    ],
    0.0165,
    '#8f5c32',
  );
  c.cone('prop', 'metal', 0.032, 0.12, [0, 0.78, 0], STEEL);
  c.blob('prop', 'gold', [0, 0.715, 0], [0.03, 0.02, 0.03], GOLD);
  const banner =
    (lift: number) =>
    (u: number, v: number): Point => [
      0.015 + u * 0.36 * (1 - Math.abs(v - 0.5) * -0.35 * u),
      0.68 - v * 0.32 * (1 - u * 0.0),
      Math.sin(u * 6) * 0.018 * u + lift,
    ];
  const paint = (x: number, y: number) =>
    Math.abs(y - 0.52) < 0.022 || Math.abs(x - 0.13) < 0.022
      ? GOLD
      : x < 0.13 === y > 0.52
        ? RED
        : BLUE;
  const grid = [pick(c.detail, 40, 16, 4), pick(c.detail, 36, 14, 2)] as const;
  c.on('prop').add('cloth', sheet(...grid, banner(0.003)), { colour: paint });
  c.on('prop').add('cloth', sheet(...grid, banner(-0.003), true), { colour: paint });
});
