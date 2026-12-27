import {
  belt,
  boots,
  chestForm,
  costume,
  cuffs,
  front,
  top,
  trousers,
  sleeves,
} from '../kit/costumes.ts';
import type { Point } from '../kit/costumes.ts';
import { sheet } from '../kit/fairground.ts';
import { pick } from '../kit/part.ts';
import { blend, egg, limb, mirrored, slab } from '../kit/sculpt.ts';

/** A cowhand in a waistcoat and chaps, with a coil of rope. */
const [LEATHER, HAT, RED, DENIM, STEEL] = ['#7b4a27', '#b98852', '#c9322c', '#3b5a86', '#d5dce0'];

export default costume((c) => {
  const check = (x: number, y: number, z: number) => {
    const across = Math.floor((Math.atan2(x, -z) * 0.16 + 1) / 0.034) % 2;
    const down = Math.floor((y + 2) / 0.034) % 2;
    return across && down ? '#8f1f1d' : across || down ? RED : '#f3e6d2';
  };
  top(c, check, 0.01, 'cloth', 0.6);
  sleeves(c, check, { ease: 0.011, fine: 0.6 });
  cuffs(c, RED, 0.053);
  trousers(c, DENIM, { ease: 0.006 });
  // The waistcoat is open at the front.
  const vest = chestForm(0.026);
  c.form(
    'chest',
    'gloss',
    (x, y, z) =>
      Math.max(
        vest(x, y, z),
        -chestForm(0.006)(x, y, z),
        z < 0 ? 0.045 + Math.max(0, y - 0.1) * 0.1 - Math.abs(x) : -1,
        -0.02 - y - (z < 0 ? Math.abs(x) * 0.2 : 0),
        -(Math.hypot(y - 0.32, z) - 0.075) * (Math.abs(x) > 0.16 ? 1 : 0) -
          (Math.abs(x) > 0.16 ? 0 : 1),
      ),
    [-0.28, -0.08, -0.2],
    [0.28, 0.46, 0.2],
    LEATHER,
    0.75,
  );
  c.star('chest', 'gold', [-0.115, 0.285, front(vest, -0.115, 0.285) - 0.008], 0.036, '#f0c04a');
  c.box(
    'chest',
    'gloss',
    [0.07, 0.008, 0.006],
    [0.112, 0.27, front(vest, 0.112, 0.27) - 0.002],
    '#4e2d17',
    [0, -0.35, 0],
  );
  belt(c, '#4e2d17', '#e8c25a', 0.15, 0.021);
  // Chaps cover the front of each leg.
  const flap = (joint: 'thigh' | 'shin', length: number, a: number, b: number) =>
    c.form(
      joint,
      'gloss',
      (x, y, z) =>
        Math.max(limb([0, 0.02, 0], [0, -length, 0], a, b)(x, y, z), z - 0.045, y - 0.05),
      [-0.16, -length - 0.14, -0.15],
      [0.16, 0.08, 0.1],
      LEATHER,
    );
  flap('thigh', 0.4, 0.103, 0.088);
  flap('shin', 0.25, 0.088, 0.094);
  boots(c, '#5d3419', undefined, 0.16);
  c.hoop('foot', 'metal', 0.058, 0.0062, STEEL, { at: [0, 0.0, 0.012], turn: [Math.PI / 2, 0, 0] });
  c.star('foot', 'metal', [0, 0, 0.095], 0.026, STEEL, 8);

  // The neckerchief, tied at the back.
  c.form(
    'chest',
    'cloth',
    blend(
      0.02,
      (x, y, z) => Math.hypot(Math.hypot(x, z) - 0.075, y - 0.415) - 0.022,
      (x, y, z) =>
        Math.max(
          Math.abs(x) + (0.42 - y) * 0.75 - 0.105,
          Math.abs(z + 0.122 + (y - 0.4) * -0.16) - 0.008,
          y - 0.42,
          0.28 - y,
        ),
    ),
    [-0.14, 0.26, -0.17],
    [0.14, 0.46, 0.12],
    '#2f7fb8',
    0.7,
  );

  // The hat: a dented crown, and a brim that curls up at both sides.
  const crown = (x: number, y: number, z: number) =>
    blend(0.03, egg([0, 0.24, 0.01], [0.112, 0.1, 0.128]))(x, y, z) +
    0.016 * Math.exp(-((x / 0.026) ** 2)) * Math.max(0, (y - 0.26) / 0.08) +
    0.0;
  c.form(
    'head',
    'cloth',
    (x, y, z) => Math.max(crown(x, y, z), 0.18 - y),
    [-0.16, 0.15, -0.17],
    [0.16, 0.37, 0.19],
    HAT,
  );
  const brim =
    (lift: number) =>
    (u: number, v: number): Point => {
      const angle = u * Math.PI * 2;
      const [x, z] = [Math.sin(angle), -Math.cos(angle)];
      const far = 0.105 + v * 0.115;
      return [
        x * far * 1.05,
        0.198 + x * x * v * v * 0.075 - z * z * v * 0.014 + lift,
        z * far * 1.14 + 0.01,
      ];
    };
  const grid = [pick(c.detail, 60, 26, 10), pick(c.detail, 8, 4, 1)] as const;
  c.on('head').add('cloth', sheet(...grid, brim(0.004)), { colour: HAT });
  c.on('head').add('cloth', sheet(...grid, brim(-0.004), true), { colour: '#9c6f3f' });
  c.line(
    'head',
    'cloth',
    Array.from({ length: 33 }, (_, index) => brim(0)(index / 32, 1)),
    0.0058,
    '#8a5f33',
  );
  c.hoop('head', 'gloss', 0.113, 0.0105, '#4e2d17', {
    at: [0, 0.212, 0.01],
    turn: [Math.PI / 2, 0, 0],
    size: [1, 1.13, 1.3],
  });
  c.form(
    'head',
    'matte',
    mirrored(limb([0.006, 0.083, -0.122], [0.052, 0.07, -0.112], 0.0135, 0.006)),
    [-0.08, 0.04, -0.16],
    [0.08, 0.11, -0.07],
    '#5c3a22',
    0.5,
  );
  c.form(
    'chest',
    'gloss',
    slab([0, 0.413, -0.098], [0.018, 0.014, 0.012], 0.006),
    [-0.03, 0.38, -0.12],
    [0.03, 0.44, -0.07],
    '#e8c25a',
    0.5,
  );

  // Several turns of rope, with the end hanging down.
  for (let turn = 0; turn < 6; turn++) {
    const [radius, lean] = [0.135 + (turn % 3) * 0.012, (turn - 2.5) * 0.07];
    c.hoop('prop', 'cloth', radius, 0.0092, turn % 2 ? '#d9bd84' : '#c8a96c', {
      at: [lean * 0.12, -radius, 0],
      turn: [lean * 0.5, Math.PI / 2 + lean, 0],
    });
  }
  c.line(
    'prop',
    'cloth',
    [
      [0.01, 0.01, 0],
      [0.035, -0.12, -0.03],
      [0.03, -0.3, -0.05],
      [0.04, -0.4, -0.02],
    ],
    0.0092,
    '#d9bd84',
  );
  c.blob('prop', 'cloth', [0.04, -0.405, -0.02], 0.016, '#b08f52');
});
