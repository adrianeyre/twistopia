import { boots, costume, gloves, hipsForm } from '../kit/costumes.ts';
import type { Point } from '../kit/costumes.ts';
import { sheet } from '../kit/fairground.ts';
import { pick } from '../kit/part.ts';
import { ball, blend, egg, limb, mirrored, slab } from '../kit/sculpt.ts';

/** An astronaut in a full space suit, with a golden visor and a flag to plant. */
const [WHITE, GREY, ORANGE, BLUE] = ['#f3f4f2', '#9aa5ad', '#ee7426', '#2f66b0'];
const FLAT: Point = [Math.PI / 2, 0, 0];

export default costume((c) => {
  const body = blend(
    0.07,
    egg([0, 0.1, 0], [0.19, 0.2, 0.155]),
    egg([0, 0.28, 0], [0.195, 0.17, 0.155]),
    mirrored(ball([0.16, 0.345, 0], 0.085)),
  );
  c.form(
    'chest',
    'cloth',
    (x, y, z) => body(x, y, z) + Math.cos(y * 75) * 0.0025,
    [-0.3, -0.14, -0.22],
    [0.3, 0.5, 0.22],
    WHITE,
  );
  c.form('hips', 'cloth', hipsForm(0.034), [-0.27, -0.23, -0.23], [0.27, 0.23, 0.23], WHITE);
  c.hoop('hips', 'gloss', 0.172, 0.018, ORANGE, {
    at: [0, 0.095, 0.005],
    turn: FLAT,
    size: [1.1, 0.88, 1.2],
  });
  // Each limb is padded, with a coloured band.
  const padded = (from: number, to: number, a: number, b: number) => {
    const shape = limb([0, from, 0], [0, to, 0], a, b);
    return (x: number, y: number, z: number) => shape(x, y, z) + Math.cos(y * 95) * 0.0035;
  };
  c.form(
    'upper-arm',
    'cloth',
    padded(0, -0.26, 0.082, 0.072),
    [-0.12, -0.37, -0.12],
    [0.12, 0.12, 0.12],
    WHITE,
  );
  c.form(
    'forearm',
    'cloth',
    padded(0, -0.17, 0.072, 0.066),
    [-0.12, -0.28, -0.12],
    [0.12, 0.1, 0.12],
    WHITE,
  );
  c.form(
    'thigh',
    'cloth',
    padded(0, -0.41, 0.106, 0.094),
    [-0.15, -0.54, -0.15],
    [0.15, 0.14, 0.15],
    WHITE,
  );
  c.form(
    'shin',
    'cloth',
    padded(0, -0.3, 0.094, 0.084),
    [-0.14, -0.42, -0.14],
    [0.14, 0.13, 0.14],
    WHITE,
  );
  c.hoop('upper-arm', 'gloss', 0.072, 0.013, BLUE, { at: [0, -0.13, 0], turn: FLAT });
  c.hoop('forearm', 'metal', 0.062, 0.014, GREY, { at: [0, -0.215, 0], turn: FLAT });
  c.hoop('thigh', 'gloss', 0.094, 0.013, ORANGE, { at: [0, -0.22, 0], turn: FLAT });
  gloves(c, GREY, 1.4);
  boots(c, GREY, undefined, 0.12);

  // The panel on the chest, and the pack on the back that it works.
  c.box('chest', 'gloss', [0.2, 0.13, 0.05], [0, 0.2, -0.165], '#dfe4e6', [-0.05, 0, 0], 0.014);
  for (const [x, y, colour] of [
    [-0.065, 0.225, '#d8322a'],
    [-0.035, 0.225, '#f2b32a'],
    [-0.005, 0.225, '#3f9b57'],
  ] as const)
    c.blob('chest', 'glow', [x, y, -0.191], [0.0105, 0.0105, 0.006], colour);
  c.box('chest', 'gloss', [0.062, 0.05, 0.008], [0.055, 0.215, -0.191], '#17282d');
  c.line(
    'chest',
    'glow',
    [
      [0.032, 0.212, -0.197],
      [0.048, 0.212, -0.197],
      [0.055, 0.228, -0.197],
      [0.063, 0.2, -0.197],
      [0.078, 0.213, -0.197],
    ],
    0.0028,
    '#7df3ea',
  );
  for (const x of [-0.06, -0.025, 0.01])
    c.cylinder('chest', 'metal', [0.01, 0.01, 0.012], [x, 0.172, -0.189], GREY, FLAT);
  c.form(
    'chest',
    'gloss',
    slab([0, 0.21, 0.215], [0.165, 0.235, 0.075], 0.035),
    [-0.2, -0.05, 0.11],
    [0.2, 0.48, 0.32],
    '#e4e8e9',
  );
  for (const side of [-1, 1]) {
    c.cylinder(
      'chest',
      'gloss',
      [0.042, 0.042, 0.34],
      [side * 0.1, 0.2, 0.3],
      side > 0 ? ORANGE : BLUE,
    );
    c.blob('chest', 'metal', [side * 0.1, 0.375, 0.3], [0.042, 0.03, 0.042], GREY);
    c.line(
      'chest',
      'gloss',
      [
        [side * 0.075, 0.17, -0.18],
        [side * 0.15, 0.1, -0.17],
        [side * 0.225, 0.12, -0.05],
        [side * 0.2, 0.15, 0.16],
      ],
      0.0125,
      '#4b5963',
    );
  }
  // A flag of the park on one shoulder.
  c.box('upper-arm', 'gloss', [0.01, 0.045, 0.06], [0.083, -0.06, 0], '#2a8f9c', [0, 0, 0.05]);
  c.box('upper-arm', 'gloss', [0.01, 0.045, 0.06], [-0.083, -0.06, 0], '#2a8f9c', [0, 0, -0.05]);

  const helmet = ball([0, 0.15, 0.005], 0.205);
  const opening = egg([0, 0.15, -0.12], [0.152, 0.125, 0.14]);
  c.form(
    'head',
    'gloss',
    (x, y, z) => Math.max(helmet(x, y, z), -opening(x, y, z)),
    [-0.24, -0.09, -0.24],
    [0.24, 0.39, 0.25],
    WHITE,
  );
  c.form(
    'head',
    'gold',
    egg([0, 0.15, -0.035], [0.158, 0.132, 0.166]),
    [-0.2, -0.01, -0.23],
    [0.2, 0.31, 0.02],
    '#f0b94a',
    0.8,
  );
  c.hoop('head', 'metal', 0.135, 0.022, GREY, { at: [0, -0.035, 0], turn: FLAT });
  for (const side of [-1, 1]) {
    c.cylinder('head', 'gloss', [0.048, 0.055, 0.035], [side * 0.208, 0.15, 0.02], ORANGE, [
      0,
      0,
      (side * -Math.PI) / 2,
    ]);
    c.blob('head', 'bulb', [side * 0.14, 0.318, -0.05], [0.024, 0.02, 0.03], '#fff3cf');
  }
  c.line(
    'head',
    'metal',
    [
      [0.215, 0.17, 0.03],
      [0.235, 0.3, 0.05],
      [0.235, 0.42, 0.055],
    ],
    0.006,
    GREY,
  );
  c.blob('head', 'glow', [0.235, 0.43, 0.055], 0.014, '#ff5a43');

  c.line(
    'prop',
    'metal',
    [
      [0, -0.72, 0],
      [0, 0.62, 0],
    ],
    0.0125,
    '#dfe4e6',
  );
  c.blob('prop', 'gold', [0, 0.635, 0], 0.025, '#e0ac3c');
  const wave =
    (lift: number) =>
    (u: number, v: number): Point => [
      0.012 + u * 0.4,
      0.6 - v * 0.26,
      Math.sin(u * 7) * 0.02 * u + lift,
    ];
  const paint = (x: number, y: number) =>
    Math.hypot(x - 0.21, y - 0.47) < 0.075
      ? '#fbf6ea'
      : Math.abs(y - 0.47) < 0.02
        ? '#f2b32a'
        : '#2a8f9c';
  const grid = [pick(c.detail, 48, 18, 4), pick(c.detail, 32, 12, 2)] as const;
  c.on('prop').add('cloth', sheet(...grid, wave(0.003)), { colour: paint });
  c.on('prop').add('cloth', sheet(...grid, wave(-0.003), true), { colour: paint });
});
