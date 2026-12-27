import {
  belt,
  boots,
  buttons,
  chestForm,
  costume,
  cuffs,
  flare,
  front,
  top,
  trousers,
  sleeves,
} from '../kit/costumes.ts';
import type { Point } from '../kit/costumes.ts';
import { sheet } from '../kit/fairground.ts';
import { pick } from '../kit/part.ts';
import { blend, carve, egg, limb, mirrored, slab } from '../kit/sculpt.ts';

/** An old sea captain, with a parrot on one shoulder and a brass telescope. */
const [COAT, GOLD, BLACK, BEARD] = ['#8e1f2b', '#e0ac3c', '#221d20', '#e9e4da'];

export default costume((c) => {
  const chest = chestForm(0.022);
  top(
    c,
    (x, y, z) =>
      z < 0 && Math.abs(x) < 0.03 + Math.max(0, y) * 0.16
        ? y > 0.2
          ? '#f3ead7'
          : '#c9a25c'
        : COAT,
    0.022,
    'cloth',
    0.6,
  );
  trousers(c, '#3a4468', { ease: 0.008, baggy: 0.012 });
  sleeves(c, COAT, { ease: 0.015 });
  cuffs(c, '#f3ead7', 0.056);
  c.turned(
    'forearm',
    'cloth',
    [
      [0.05, -0.185],
      [0.078, -0.182],
      [0.082, -0.11],
      [0.074, -0.105],
      [0.05, -0.11],
    ],
    BLACK,
  );
  c.hoop('forearm', 'gold', 0.081, 0.005, GOLD, { at: [0, -0.112, 0], turn: [Math.PI / 2, 0, 0] });
  boots(c, BLACK, '#4a3427', 0.25);
  belt(c, '#2e2019', GOLD, 0.166, 0.026);
  flare(c, COAT, { from: 0.1, to: -0.47, wide: [0.172, 0.27], folds: 8, depth: 0.05, open: 0.42 });
  buttons(c, chest, [0.17, 0.1, 0.03], GOLD, 0.0125);
  for (const side of [-1, 1]) {
    const edge = [
      [0.066, 0.39],
      [0.066, 0.26],
      [0.052, 0.14],
      [0.04, 0.0],
    ].map(([x = 0, y = 0]): Point => [side * x, y, front(chest, side * x, y) - 0.001]);
    c.line('chest', 'gold', edge, 0.007, GOLD);
    for (const y of [0.31, 0.22, 0.13])
      c.blob(
        'chest',
        'gold',
        [side * 0.095, y, front(chest, side * 0.095, y) - 0.002],
        [0.012, 0.012, 0.007],
        GOLD,
      );
    c.box(
      'chest',
      'gold',
      [0.1, 0.022, 0.1],
      [side * 0.165, 0.425, 0.005],
      GOLD,
      [0, 0, side * -0.35],
      0.01,
    );
    if (c.detail < 2)
      for (let tassel = 0; tassel < 7; tassel++) {
        const z = -0.045 + tassel * 0.0155;
        c.line(
          'chest',
          'gold',
          [
            [side * 0.212, 0.408, z],
            [side * 0.224, 0.38, z],
            [side * 0.226, 0.36, z],
          ],
          0.0055,
          GOLD,
        );
      }
  }
  c.line(
    'chest',
    'gloss',
    [
      [-0.13, 0.4, -0.09],
      [-0.05, 0.28, -0.155],
      [0.06, 0.14, -0.16],
      [0.15, 0.02, -0.12],
    ],
    0.018,
    '#2e2019',
  );

  // The beard, with one side of the moustache in each hand's direction.
  const beard = carve(
    0.012,
    blend(
      0.03,
      egg([0, 0.045, -0.04], [0.092, 0.075, 0.085]),
      limb([0, 0.0, -0.09], [0, -0.11, -0.105], 0.062, 0.02),
      mirrored(limb([0.092, 0.13, 0.0], [0.085, 0.05, -0.02], 0.022, 0.03)),
    ),
    slab([0, 0.15, -0.12], [0.074, 0.072, 0.1], 0.03),
  );
  c.form(
    'head',
    'matte',
    (x, y, z) => beard(x, y, z) + Math.sin(x * 130 + y * 25) * 0.0022,
    [-0.15, -0.16, -0.19],
    [0.15, 0.2, 0.08],
    BEARD,
    0.7,
  );
  for (const side of [-1, 1])
    c.form(
      'head',
      'matte',
      limb([side * 0.012, 0.082, -0.125], [side * 0.075, 0.062, -0.12], 0.018, 0.007),
      [-0.11, 0.02, -0.17],
      [0.11, 0.13, -0.07],
      '#f6f2ea',
      0.55,
    );
  c.blob('head', 'gloss', [-0.04, 0.129, -0.108], [0.026, 0.024, 0.009], BLACK, [0, 0.25, 0]);
  c.line(
    'head',
    'gloss',
    [
      [-0.06, 0.142, -0.098],
      [-0.1, 0.17, -0.05],
      [-0.112, 0.18, 0.02],
    ],
    0.004,
    BLACK,
  );
  c.line(
    'head',
    'gloss',
    [
      [-0.02, 0.145, -0.114],
      [0.03, 0.18, -0.108],
      [0.07, 0.195, -0.085],
    ],
    0.004,
    BLACK,
  );

  // A hat with its brim turned up on three sides.
  c.form(
    'head',
    'cloth',
    egg([0, 0.2, 0.01], [0.127, 0.1, 0.133]),
    [-0.16, 0.14, -0.16],
    [0.16, 0.33, 0.18],
    BLACK,
  );
  const brim =
    (lift: number) =>
    (u: number, v: number): Point => {
      const angle = u * Math.PI * 2;
      const corner = 0.5 - 0.5 * Math.cos(angle * 3);
      const far = 0.118 + v * (0.05 + corner * 0.09);
      return [
        Math.sin(angle) * far,
        0.19 + v * (1 - corner) * 0.115 + v * 0.012 + lift,
        -Math.cos(angle) * far + 0.01,
      ];
    };
  const [across, along] = [pick(c.detail, 72, 30, 12), pick(c.detail, 7, 4, 1)];
  c.on('head').add('cloth', sheet(across, along, brim(0.004)), { colour: '#2d272b' });
  c.on('head').add('cloth', sheet(across, along, brim(-0.004), true), { colour: BLACK });
  c.line(
    'head',
    'gold',
    Array.from({ length: 37 }, (_, index) => brim(0.002)(index / 36, 1)),
    0.0062,
    GOLD,
  );
  // A skull and crossbones, on the side of the brim that faces forwards and to one side.
  const badge = brim(0)(0, 0.55);
  const [bx, by, bz] = [badge[0] * 1.07, badge[1], badge[2] * 1.07 - 0.004];
  c.blob('head', 'gloss', [bx, by + 0.008, bz], [0.024, 0.023, 0.016], '#f8f4ea', [0, 0, 0]);
  c.blob('head', 'gloss', [bx, by - 0.014, bz], [0.013, 0.011, 0.012], '#f8f4ea');
  for (const side of [-1, 1])
    c.line(
      'head',
      'gloss',
      [
        [bx - side * 0.03, by - 0.028, bz - 0.004],
        [bx + side * 0.03, by + 0.002, bz - 0.004],
      ],
      0.005,
      '#f8f4ea',
    );
  c.line(
    'head',
    'matte',
    [
      [-0.08, 0.27, 0.05],
      [-0.13, 0.36, 0.09],
      [-0.16, 0.38, 0.19],
      [-0.15, 0.32, 0.27],
    ],
    0.021,
    '#f3f0ea',
  );

  // The parrot.
  const at = (x: number, y: number, z: number): Point => [0.19 + x, 0.43 + y, 0.005 + z];
  const bird = blend(
    0.02,
    egg(at(0, 0.075, 0), [0.041, 0.07, 0.044]),
    egg(at(0, 0.158, -0.012), [0.035, 0.035, 0.037]),
    limb(at(0, 0.03, 0.03), at(0, -0.1, 0.075), 0.02, 0.012),
  );
  c.form(
    'chest',
    'gloss',
    bird,
    [0.1, 0.3, -0.09],
    [0.28, 0.65, 0.12],
    (_x, y) => (y < 0.4 ? '#2b6fc4' : y < 0.53 ? '#2fa45a' : '#d83a2c'),
    0.65,
  );
  for (const side of [-1, 1]) {
    c.blob(
      'chest',
      'gloss',
      at(side * 0.036, 0.075, 0.012),
      [0.013, 0.052, 0.03],
      '#e9b52f',
      [0.25, 0, 0],
    );
    c.blob('chest', 'gloss', at(side * 0.024, 0.168, -0.035), [0.0095, 0.0105, 0.0075], '#fbf6ea');
    c.blob('chest', 'gloss', at(side * 0.026, 0.168, -0.041), 0.0052, '#17130f');
  }
  c.form(
    'chest',
    'gloss',
    limb(at(0, 0.156, -0.045), at(0, 0.135, -0.066), 0.0145, 0.004),
    [0.15, 0.53, -0.1],
    [0.23, 0.62, -0.02],
    '#f0c24a',
    0.5,
  );

  const tube = [
    [0, 0.02],
    [0.021, 0.02],
    [0.021, 0.14],
    [0.025, 0.142],
    [0.025, 0.156],
    [0.027, 0.158],
    [0.027, 0.26],
    [0.032, 0.262],
    [0.032, 0.28],
    [0.029, 0.282],
    [0, 0.274],
  ] as const;
  c.turned('prop', 'gold', tube, (_x, y) => (y > 0.03 && y < 0.13 ? '#5a3323' : GOLD), {
    at: [0, -0.03, 0.06],
    turn: [-1.25, 0, 0],
  });
});
