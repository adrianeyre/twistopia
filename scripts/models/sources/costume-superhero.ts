import {
  belt,
  boots,
  cape,
  chestForm,
  costume,
  drawn,
  front,
  gloves,
  top,
  trousers,
  sleeves,
} from '../kit/costumes.ts';
import type { Point } from '../kit/costumes.ts';
import { ball, blend, egg, limb, mirrored } from '../kit/sculpt.ts';

/** A caped hero with a comet on the chest, and a megaphone to call for calm. */
const [BLUE, RED, GOLD, WHITE] = ['#1f56b8', '#d42d32', '#f4be3a', '#fbf8f0'];

export default costume((c) => {
  // Rather more muscle than anybody really has.
  const chest = blend(
    0.05,
    chestForm(0.014),
    mirrored(egg([0.07, 0.3, -0.075], [0.085, 0.07, 0.07])),
    mirrored(ball([0.165, 0.36, 0.0], 0.075)),
  );
  c.form('chest', 'gloss', chest, [-0.29, -0.14, -0.21], [0.29, 0.5, 0.21], BLUE);
  if (c.detail === 2) top(c, BLUE, 0.01);
  trousers(c, BLUE, { ease: 0.007, material: 'gloss' });
  sleeves(c, BLUE, { ease: 0.008, material: 'gloss' });
  c.form(
    'upper-arm',
    'gloss',
    blend(
      0.03,
      limb([0, 0, 0], [0, -0.26, 0], 0.066, 0.056),
      egg([0, -0.14, -0.015], [0.066, 0.085, 0.07]),
    ),
    [-0.1, -0.34, -0.11],
    [0.1, 0.1, 0.1],
    BLUE,
  );
  gloves(c, RED, 1.08, 'gloss');
  c.turned(
    'forearm',
    'gloss',
    [
      [0.046, -0.235],
      [0.05, -0.235],
      [0.075, -0.09],
      [0.078, -0.075],
      [0.07, -0.078],
      [0.05, -0.12],
    ],
    RED,
  );
  c.hoop('forearm', 'gold', 0.075, 0.006, GOLD, { at: [0, -0.078, 0], turn: [Math.PI / 2, 0, 0] });
  boots(c, RED, GOLD, 0.24);
  c.form(
    'hips',
    'gloss',
    (x, y, z) =>
      Math.max(
        blend(
          0.05,
          egg([0, 0.02, 0.008], [0.172, 0.135, 0.132]),
          mirrored(egg([0.08, -0.04, 0], [0.107, 0.115, 0.117])),
        )(x, y, z),
        Math.abs(x) * 0.62 - 0.155 - y,
      ),
    [-0.22, -0.18, -0.18],
    [0.22, 0.18, 0.18],
    RED,
  );
  belt(c, GOLD, '#fbe08a', 0.154, 0.02);
  cape(c, RED, '#a81f27', 1.02, 0.36);
  c.pair('chest', 'gold', [0.105, 0.395, -0.09], [0.024, 0.024, 0.012], GOLD);

  // The badge: a white oval with a comet on it, and a tail of three streaks.
  const oval = (x: number, y: number) => Math.hypot(x / 0.088, (y - 0.27) / 0.062) - 1;
  const badge = (x: number, y: number, z: number) =>
    Math.max(chest(x, y, z) - 0.009, oval(x, y) * 0.06, z);
  c.form(
    'chest',
    'gloss',
    badge,
    [-0.12, 0.18, -0.24],
    [0.12, 0.36, 0],
    (x, y) => (oval(x, y) > -0.14 ? GOLD : WHITE),
    0.55,
  );
  for (const [y, long, colour] of [
    [0.285, 0.06, RED],
    [0.267, 0.068, GOLD],
    [0.249, 0.056, RED],
  ] as const) {
    drawn(
      c,
      badge,
      [0, 0.5, 1].map((share) => [0.02 - long * share, y - 0.014 * share] as const),
      0.0052,
      colour,
      'chest',
    );
  }
  c.star('chest', 'gloss', [0.03, 0.278, front(badge, 0.03, 0.278) - 0.006], 0.036, '#f09a1e');

  // A mask round the eyes, and hair with a curl.
  const face = egg([0, 0.135, 0.005], [0.099, 0.116, 0.111]);
  const mask = (x: number, y: number, z: number) =>
    Math.max(
      face(x, y, z) - 0.004,
      Math.abs(y - 0.13 - Math.abs(x) * 0.14) - 0.031,
      z - 0.02,
      -(Math.hypot((Math.abs(x) - 0.04) / 1.25, y - 0.128) - 0.0165),
    );
  c.form('head', 'gloss', mask, [-0.13, 0.07, -0.14], [0.13, 0.21, 0.05], RED, 0.42);
  c.line(
    'head',
    'matte',
    [
      [0.01, 0.235, -0.085],
      [0.0, 0.215, -0.118],
      [0.02, 0.198, -0.119],
      [0.026, 0.21, -0.113],
    ],
    0.0085,
    '#231a16',
  );

  const cone: Point = [-1.45, 0, 0];
  c.turned(
    'prop',
    'gloss',
    [
      [0, -0.06],
      [0.026, -0.06],
      [0.03, -0.05],
      [0.03, -0.02],
      [0.036, 0.0],
      [0.05, 0.1],
      [0.092, 0.21],
      [0.102, 0.226],
      [0.096, 0.222],
      [0.04, 0.1],
      [0, 0.06],
    ],
    (_x, y) => (y < -0.02 ? '#2b2d33' : y > 0.17 ? RED : WHITE),
    { at: [0, 0.07, -0.02], turn: cone },
  );
  c.line(
    'prop',
    'gloss',
    [
      [0, 0.055, 0.0],
      [0, -0.005, 0.01],
      [0, -0.055, 0.005],
    ],
    0.0145,
    '#2b2d33',
  );
});
