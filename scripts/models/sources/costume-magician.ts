import {
  belt,
  buttons,
  cape,
  chestForm,
  costume,
  cuffs,
  drawn,
  flare,
  front,
  gloves,
  shoes,
  top,
  trousers,
  sleeves,
} from '../kit/costumes.ts';
import type { Point } from '../kit/costumes.ts';
import { blend, egg, limb, mirrored } from '../kit/sculpt.ts';

/** A magician in evening dress, with a rabbit that has just come out of a hat. */
const [BLACK, RED, WHITE, GOLD] = ['#1d1b22', '#b3202c', '#f8f4ea', '#e0ac3c'];
const HAT = [
  [0, 0],
  [0.165, 0.004],
  [0.176, 0.016],
  [0.17, 0.02],
  [0.118, 0.012],
  [0.108, 0.03],
  [0.11, 0.1],
  [0.122, 0.2],
  [0.12, 0.208],
  [0, 0.21],
] as const;

export default costume((c) => {
  const chest = chestForm(0.016);
  // The front of the shirt shows between the lapels, down to a red waistcoat.
  top(
    c,
    (x, y, z) =>
      z < 0 && Math.abs(x) < Math.max(0, (y - 0.12) * 0.26)
        ? WHITE
        : z < 0 && Math.abs(x) < 0.062
          ? RED
          : BLACK,
    0.016,
    'cloth',
    0.6,
  );
  trousers(c, BLACK, { ease: 0.008 });
  sleeves(c, BLACK, { ease: 0.011 });
  cuffs(c, WHITE, 0.053);
  gloves(c, WHITE, 1.06);
  shoes(c, '#17151a');
  belt(c, RED, undefined, 0.15, 0.028);
  flare(c, (_x, _y, z) => (z > 0 ? BLACK : BLACK), {
    from: 0.1,
    to: -0.42,
    wide: [0.158, 0.2],
    folds: 6,
    depth: 0.03,
    open: 1.15,
  });
  buttons(c, chest, [0.09, 0.03], GOLD, 0.011);
  for (const y of [0.31, 0.25, 0.19])
    c.blob('chest', 'gloss', [0, y, front(chest, 0, y) - 0.001], [0.006, 0.006, 0.004], BLACK);
  for (const side of [-1, 1]) {
    const lapel = [
      [0.045, 0.4],
      [0.085, 0.33],
      [0.075, 0.22],
      [0.05, 0.1],
    ].map(([x = 0, y = 0]): Point => [side * x, y, front(chest, side * x, y) - 0.002]);
    c.line('chest', 'gloss', lapel, 0.013, '#33303d');
    c.blob('chest', 'gloss', [side * 0.034, 0.402, -0.098], [0.032, 0.021, 0.013], RED, [
      0,
      side * -0.2,
      side * 0.12,
    ]);
  }
  c.blob('chest', 'gloss', [0, 0.402, -0.104], [0.012, 0.014, 0.012], '#8d1720');
  c.blob(
    'chest',
    'gloss',
    [-0.1, 0.3, front(chest, -0.1, 0.3) - 0.004],
    [0.02, 0.02, 0.012],
    '#e23c48',
  );
  cape(c, BLACK, RED, 0.9, 0.34);
  c.line(
    'chest',
    'gold',
    [
      [-0.13, 0.4, -0.075],
      [-0.05, 0.362, -0.135],
      [0.05, 0.362, -0.135],
      [0.13, 0.4, -0.075],
    ],
    0.005,
    GOLD,
  );

  const placing = { at: [0, 0.196, 0.01] as Point, turn: [0.08, 0, -0.06] as Point };
  c.turned('head', 'gloss', HAT, BLACK, placing);
  c.turned(
    'head',
    'gloss',
    [
      [0.11, 0.018],
      [0.1135, 0.022],
      [0.1145, 0.06],
      [0.111, 0.064],
    ],
    RED,
    placing,
  );
  // A moustache that curls up at both ends.
  const face = egg([0, 0.09, -0.012], [0.08, 0.09, 0.098]);
  for (const side of [-1, 1]) {
    drawn(
      c,
      face,
      [
        [side * 0.003, 0.082],
        [side * 0.025, 0.078],
        [side * 0.046, 0.083],
        [side * 0.058, 0.098],
      ],
      0.0065,
      '#2a1d18',
    );
  }
  c.form(
    'head',
    'matte',
    limb([0, 0.045, -0.095], [0, 0.012, -0.1], 0.013, 0.004),
    [-0.03, -0.01, -0.13],
    [0.03, 0.07, -0.06],
    '#2a1d18',
    0.5,
  );

  // The hat is held by its brim, upside down.
  const held = {
    at: [0, 0.075, -0.09] as Point,
    turn: [Math.PI - 0.12, 0, 0] as Point,
    size: 0.92,
  };
  c.turned('prop', 'gloss', [[0.108, 0.006], ...HAT.slice(1)], BLACK, held);
  c.turned(
    'prop',
    'gloss',
    [
      [0.11, 0.018],
      [0.1135, 0.022],
      [0.1145, 0.06],
      [0.111, 0.064],
    ],
    RED,
    held,
  );
  c.turned(
    'prop',
    'cloth',
    [
      [0, 0.028],
      [0.106, 0.026],
      [0.11, 0.006],
    ],
    '#6f1420',
    { ...held, turn: [Math.PI - 0.12, 0, 0] },
  );
  const rabbit = blend(
    0.02,
    egg([0, 0.17, -0.1], [0.056, 0.054, 0.056]),
    egg([0, 0.1, -0.09], [0.062, 0.07, 0.058]),
    mirrored(egg([0.026, 0.158, -0.142], [0.024, 0.02, 0.02])),
    mirrored(limb([0.024, 0.21, -0.095], [0.042, 0.31, -0.085], 0.015, 0.017)),
    mirrored(egg([0.05, 0.082, -0.155], [0.02, 0.018, 0.028])),
  );
  c.form('prop', 'matte', rabbit, [-0.12, 0.03, -0.22], [0.12, 0.36, 0], WHITE, 0.72);
  c.pair('prop', 'gloss', [0.026, 0.186, -0.15], [0.0085, 0.0115, 0.006], '#33181a');
  c.blob('prop', 'gloss', [0, 0.17, -0.163], [0.0085, 0.006, 0.006], '#e9808a');
  c.pair('prop', 'gloss', [0.036, 0.27, -0.105], [0.0075, 0.036, 0.005], '#f0a7ac', [0, 0, -0.17]);
});
