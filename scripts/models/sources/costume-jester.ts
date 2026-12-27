import { CapsuleGeometry } from 'three';
import {
  belt,
  buttons,
  chestForm,
  costume,
  cuffs,
  flare,
  front,
  gloves,
  top,
  trousers,
  sleeves,
} from '../kit/costumes.ts';
import type { Point } from '../kit/costumes.ts';
import { pick } from '../kit/part.ts';
import { blend, carve, egg, limb, slab } from '../kit/sculpt.ts';

/** A jester in red and purple, with a bell on every point, and three juggling clubs. */
const [RED, PURPLE, GOLD] = ['#cf2b3c', '#5b2f98', '#f2bd3e'];
const halves = (x: number) => (x > 0 ? RED : PURPLE);

export default costume((c) => {
  const diamonds = (x: number, y: number, z: number) => {
    const angle = Math.atan2(x, -z) * 2.55;
    const [a, b] = [Math.floor(angle + y * 9), Math.floor(angle - y * 9)];
    return (a + b) % 2 === 0 ? halves(x) : halves(-x);
  };
  top(c, diamonds, 0.016, 'cloth', 0.6);
  trousers(c, (x) => halves(-x), { ease: 0.01 });
  sleeves(c, PURPLE, { ease: 0.012, baggy: 0.012 });
  cuffs(c, GOLD, 0.064);
  gloves(c, '#f6efe2', 1.08);
  belt(c, '#3a2417', '#f2bd3e', 0.156);
  buttons(c, chestForm(0.016), [0.32, 0.24, 0.16], GOLD, 0.014);

  // Points round the waist and the shoulders, each with a bell.
  const points = (
    joint: 'hips' | 'chest',
    y: number,
    near: number,
    far: number,
    drop: number,
    count: number,
    deep: number,
  ) => {
    for (let index = 0; index < count; index++) {
      const angle = ((index + 0.5) / count) * Math.PI * 2;
      const [x, z] = [Math.sin(angle), -Math.cos(angle)];
      const tip: Point = [x * far * 1.1, y - drop, z * far * deep];
      c.form(
        joint,
        'cloth',
        limb([x * near * 1.1, y, z * near * deep], tip, 0.046, 0.008),
        [-0.36, y - drop - 0.05, -0.32],
        [0.36, y + 0.07, 0.32],
        index % 2 ? RED : PURPLE,
        0.8,
      );
      c.blob(joint, 'gold', [tip[0], tip[1] - 0.014, tip[2]], 0.0155, GOLD);
    }
  };
  points('chest', 0.395, 0.09, 0.2, 0.09, 8, 0.82);
  points('hips', 0.05, 0.15, 0.215, 0.17, 10, 0.86);
  flare(c, (x) => halves(x), {
    from: 0.09,
    to: -0.06,
    wide: [0.152, 0.185],
    folds: 10,
    depth: 0.05,
  });

  // Shoes that curl up at the toe.
  c.form(
    'foot',
    'cloth',
    (x, y, z) =>
      Math.max(
        blend(
          0.03,
          limb([0, 0.02, 0.01], [0, -0.03, 0.005], 0.056),
          limb([0, -0.036, 0.03], [0, -0.038, -0.13], 0.048, 0.034),
          limb([0, -0.038, -0.13], [0, 0.0, -0.21], 0.032, 0.018),
          limb([0, 0.0, -0.21], [0, 0.045, -0.2], 0.017, 0.012),
        )(x, y, z),
        -0.08 - y,
      ),
    [-0.08, -0.11, -0.26],
    [0.08, 0.1, 0.11],
    GOLD,
  );
  c.blob('foot', 'gold', [0, 0.06, -0.19], 0.017, GOLD);

  // The hood, with three long points.
  const face = slab([0, 0.08, -0.13], [0.078, 0.112, 0.09], 0.055);
  const hood = carve(
    0.012,
    blend(
      0.02,
      egg([0, 0.14, 0.012], [0.121, 0.135, 0.13]),
      limb([0, 0.02, 0.01], [0, -0.03, 0.01], 0.1, 0.12),
    ),
    face,
  );
  c.form('head', 'cloth', hood, [-0.17, -0.13, -0.18], [0.17, 0.32, 0.19], halves);
  const horn = (path: Point[], colour: string) => {
    const sizes = [0.075, 0.062, 0.043, 0.016];
    const pieces = path
      .slice(1)
      .map((point, index) =>
        limb(path[index] as Point, point, sizes[index] as number, sizes[index + 1] as number),
      );
    c.form('head', 'cloth', blend(0.03, ...pieces), [-0.4, 0.02, -0.2], [0.4, 0.5, 0.36], colour);
    const tip = path.at(-1) as Point;
    c.blob('head', 'gold', [tip[0], tip[1] - 0.022, tip[2]], 0.026, GOLD);
  };
  horn(
    [
      [0.06, 0.2, 0],
      [0.16, 0.33, 0],
      [0.26, 0.31, 0],
      [0.31, 0.2, -0.01],
    ],
    RED,
  );
  horn(
    [
      [-0.06, 0.2, 0],
      [-0.16, 0.33, 0],
      [-0.26, 0.31, 0],
      [-0.31, 0.2, -0.01],
    ],
    PURPLE,
  );
  horn(
    [
      [0, 0.2, 0.05],
      [0, 0.36, 0.09],
      [0, 0.36, 0.2],
      [0, 0.25, 0.28],
    ],
    GOLD,
  );
  for (const side of [-1, 1]) {
    c.blob(
      'head',
      'gloss',
      [
        side * 0.07,
        0.083,
        front(egg([0, 0.135, 0.005], [0.098, 0.115, 0.108]), side * 0.07, 0.083) - 0.0005,
      ],
      [0.017, 0.017, 0.006],
      '#e0605a',
      [0, side * -0.75, 0],
    );
  }

  for (const [x, z, lean, turn, colour] of [
    [0, 0, 0.1, 0, RED],
    [0.035, 0.02, -0.28, 0.4, GOLD],
    [-0.03, 0.025, 0.42, -0.4, '#2d9ab3'],
  ] as const) {
    const place = { at: [x, -0.1, z] as Point, turn: [-0.35, turn, lean] as Point };
    c.turned(
      'prop',
      'gloss',
      [
        [0, -0.012],
        [0.017, -0.008],
        [0.017, 0.004],
        [0.011, 0.02],
        [0.012, 0.14],
        [0.02, 0.2],
        [0.041, 0.27],
        [0.044, 0.32],
        [0.034, 0.385],
        [0.022, 0.405],
        [0, 0.41],
      ],
      (_x, y) => (y < 0.12 ? '#f6efe2' : Math.floor((y - 0.12) / 0.05) % 2 ? '#fbf6ee' : colour),
      place,
    );
  }
  if (c.detail === 0)
    c.on('head').add('gold', new CapsuleGeometry(0.004, 0.1, 3, pick(c.detail, 8, 5, 3)), {
      at: [0, 0.198, -0.112],
      turn: [0, 0, Math.PI / 2],
      colour: GOLD,
    });
});
