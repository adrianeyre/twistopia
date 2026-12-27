import {
  boots,
  chestForm,
  costume,
  cuffs,
  front,
  gloves,
  sleeves,
  trousers,
} from '../kit/costumes.ts';
import type { Point } from '../kit/costumes.ts';
import { sheet } from '../kit/fairground.ts';
import { pick } from '../kit/part.ts';
import { blend, egg, limb } from '../kit/sculpt.ts';

/** A cap, rubber gloves and boots, and a belt with a spray bottle, worn with the green vest. */
const [GREEN, DARK, CREAM, RUBBER, STEEL] = ['#3f9b57', '#2f6f41', '#f1ecdf', '#f2b832', '#c4ced5'];

export default costume((c) => {
  trousers(c, '#3d4a3f', { ease: 0.012, baggy: 0.01 });
  sleeves(c, CREAM, { ease: 0.011 });
  cuffs(c, GREEN, 0.055);
  gloves(c, RUBBER, 1.12, 'gloss');
  c.turned(
    'forearm',
    'gloss',
    [
      [0.04, -0.245],
      [0.048, -0.24],
      [0.058, -0.2],
      [0.064, -0.17],
      [0.057, -0.17],
      [0.04, -0.2],
    ],
    RUBBER,
  );
  boots(c, DARK, '#5fb878', 0.2);
  c.hoop('thigh', 'gloss', 0.083, 0.011, '#dfe6ea', {
    at: [0, -0.33, 0],
    turn: [Math.PI / 2, 0, 0],
  });

  // The collar of the shirt, and a badge with a name on it.
  c.form(
    'chest',
    'cloth',
    blend(
      0.012,
      ...[-1, 1].map((side) =>
        limb([side * 0.014, 0.375, -0.118], [side * 0.078, 0.42, -0.035], 0.02, 0.018),
      ),
      (x, y, z) => Math.hypot(Math.hypot(x, z) - 0.076, y - 0.427) - 0.016,
    ),
    [-0.12, 0.32, -0.16],
    [0.12, 0.47, 0.12],
    CREAM,
    0.7,
  );
  const vest = chestForm(0.02);
  const pin = front(vest, 0.095, 0.3) - 0.004;
  c.box('chest', 'gloss', [0.07, 0.036, 0.009], [0.095, 0.295, pin], '#fbf8f0', [-0.1, -0.3, 0]);
  c.box(
    'chest',
    'gloss',
    [0.05, 0.007, 0.004],
    [0.093, 0.301, pin - 0.0055],
    DARK,
    [-0.1, -0.3, 0],
  );
  c.box(
    'chest',
    'gloss',
    [0.036, 0.005, 0.004],
    [0.091, 0.288, pin - 0.0052],
    '#8f9aa2',
    [-0.1, -0.3, 0],
  );

  // A belt over the vest, with a bottle, a cloth and a brush.
  c.hoop('hips', 'gloss', 0.176, 0.016, '#2b2d33', {
    at: [0, 0.075, 0.004],
    turn: [Math.PI / 2, 0, 0],
    size: [1.1, 0.9, 2],
  });
  c.box('hips', 'metal', [0.052, 0.044, 0.014], [0, 0.075, -0.168], STEEL);
  c.turned(
    'hips',
    'gloss',
    [
      [0, -0.07],
      [0.034, -0.07],
      [0.038, -0.062],
      [0.038, 0.01],
      [0.03, 0.03],
      [0.014, 0.045],
      [0.014, 0.06],
      [0, 0.06],
    ],
    '#55b0ea',
    { at: [0.2, 0.05, -0.05] },
  );
  c.box('hips', 'gloss', [0.026, 0.028, 0.062], [0.2, 0.125, -0.062], '#fbf8f0');
  c.box('hips', 'gloss', [0.012, 0.036, 0.01], [0.2, 0.1, -0.078], '#d8322a', [0.35, 0, 0]);
  c.box('hips', 'gloss', [0.006, 0.05, 0.05], [0.236, 0.02, -0.05], '#fbf8f0');
  const cloth =
    (lift: number) =>
    (u: number, v: number): Point => [
      -0.185 - lift - Math.sin(v * 2) * 0.012,
      0.085 - v * 0.2,
      -0.09 + u * 0.1 + Math.sin(v * 6 + u * 3) * 0.006,
    ];
  const grid = [pick(c.detail, 14, 7, 2), pick(c.detail, 14, 7, 2)] as const;
  const checks = (_x: number, y: number, z: number) =>
    (Math.floor((y + 1) / 0.022) + Math.floor((z + 1) / 0.022)) % 2 ? '#fbf8f0' : '#e86a5a';
  c.on('hips').add('cloth', sheet(...grid, cloth(0.003), true), { colour: checks });
  c.on('hips').add('cloth', sheet(...grid, cloth(-0.003)), { colour: checks });

  // The cap, with a leaf on the front.
  const cap = egg([0, 0.158, 0.01], [0.12, 0.118, 0.128]);
  c.form(
    'head',
    'cloth',
    (x, y, z) =>
      Math.max(
        cap(x, y, z) + 0.0025 * Math.exp(-((Math.sin(Math.atan2(x, z) * 3) / 0.12) ** 2)),
        0.166 - y,
      ),
    [-0.15, 0.14, -0.15],
    [0.15, 0.3, 0.17],
    GREEN,
    0.85,
  );
  c.form(
    'head',
    'cloth',
    (x, y, z) =>
      Math.max(egg([0, 0.172 - x * x * 1.1, -0.125], [0.088, 0.0095, 0.115])(x, y, z), z + 0.09),
    [-0.12, 0.13, -0.26],
    [0.12, 0.2, -0.06],
    DARK,
    0.7,
  );
  c.blob('head', 'cloth', [0, 0.279, 0.01], [0.012, 0.007, 0.012], DARK);
  c.blob(
    'head',
    'gloss',
    [0, 0.215, front(cap, 0, 0.215) + 0.002],
    [0.029, 0.029, 0.009],
    '#fbf8f0',
    [-0.35, 0, 0],
  );
  c.blob(
    'head',
    'gloss',
    [0, 0.215, front(cap, 0, 0.215) - 0.006],
    [0.01, 0.019, 0.005],
    GREEN,
    [-0.35, 0, 0.5],
  );
});
