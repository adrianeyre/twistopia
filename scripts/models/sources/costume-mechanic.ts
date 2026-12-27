import {
  belt,
  boots,
  buttons,
  chestForm,
  costume,
  cuffs,
  front,
  gloves,
  hipsForm,
  sleeves,
  top,
  trousers,
} from '../kit/costumes.ts';
import type { Point, Worn } from '../kit/costumes.ts';
import { ball, blend, egg, limb, slab } from '../kit/sculpt.ts';

/** Overalls with pockets and bright bands, work boots, and a belt full of tools. */
const [BLUE, DEEP, HIGH, SILVER, LEATHER] = ['#2b5d9b', '#214a7e', '#f2a51f', '#dfe6ea', '#7b4a27'];

export default costume((c) => {
  const chest = chestForm(0.014);
  top(c, BLUE, 0.014);
  trousers(c, BLUE, { ease: 0.012, baggy: 0.008 });
  sleeves(c, BLUE, { ease: 0.011, baggy: 0.004 });
  cuffs(c, DEEP, 0.056);
  gloves(c, '#e2b04a', 1.14);
  boots(c, '#5c3a22', undefined, 0.1);
  for (const [y, z] of [
    [-0.012, -0.075],
    [0.008, -0.062],
  ] as const)
    c.line(
      'foot',
      'gloss',
      [
        [-0.03, y, z],
        [0.03, y, z],
      ],
      0.0045,
      '#e9d9b0',
    );
  // A silver band with orange edges, all the way round.
  const band = (joint: Worn, y: number, radius: number, size: Point = [1, 1, 1]) => {
    const at: Point = [0, y, 0];
    c.turned(
      joint,
      'gloss',
      [
        [radius - 0.004, -0.025],
        [radius + 0.003, -0.024],
        [radius + 0.003, 0.024],
        [radius - 0.004, 0.025],
      ],
      HIGH,
      { at, size },
    );
    c.turned(
      joint,
      'gloss',
      [
        [radius, -0.013],
        [radius + 0.0055, -0.012],
        [radius + 0.0055, 0.012],
        [radius, 0.013],
      ],
      SILVER,
      { at, size },
    );
  };
  band('upper-arm', -0.16, 0.067);
  band('forearm', -0.13, 0.056);
  band('thigh', -0.34, 0.084);
  band('shin', -0.2, 0.079);

  // A collar, a zip, and a pocket on each side with a flap.
  c.form(
    'chest',
    'cloth',
    blend(
      0.012,
      ...[-1, 1].map((side) =>
        limb([side * 0.012, 0.375, -0.115], [side * 0.075, 0.42, -0.035], 0.021, 0.018),
      ),
      (x, y, z) => Math.hypot(Math.hypot(x, z) - 0.074, y - 0.425) - 0.017,
    ),
    [-0.12, 0.32, -0.16],
    [0.12, 0.47, 0.12],
    DEEP,
    0.7,
  );
  c.line(
    'chest',
    'metal',
    [-0.05, 0.05, 0.15, 0.25, 0.35].map((y): Point => [0, y, front(chest, 0, y) - 0.0005]),
    0.0052,
    '#c9d2d6',
  );
  c.box(
    'chest',
    'metal',
    [0.011, 0.026, 0.006],
    [0, 0.335, front(chest, 0, 0.335) - 0.006],
    '#e4eaed',
  );
  for (const side of [-1, 1]) {
    const x = side * 0.092;
    const z = front(chest, x, 0.25);
    c.box('chest', 'cloth', [0.088, 0.088, 0.014], [x, 0.235, z + 0.001], DEEP, [
      -0.06,
      side * -0.34,
      0,
    ]);
    c.box(
      'chest',
      'cloth',
      [0.094, 0.028, 0.02],
      [x, 0.275, front(chest, x, 0.275) + 0.001],
      '#2f69ae',
      [-0.1, side * -0.34, 0],
    );
    c.blob(
      'chest',
      'gold',
      [x, 0.268, front(chest, x, 0.27) - 0.011],
      [0.0075, 0.0075, 0.004],
      '#e0ac3c',
    );
  }
  // Pens in one pocket, and a badge over the other.
  for (const [x, colour] of [
    [-0.108, '#d8322a'],
    [-0.092, '#f4efe2'],
  ] as const)
    c.line(
      'chest',
      'gloss',
      [
        [x, 0.26, front(chest, x, 0.27) - 0.008],
        [x, 0.312, front(chest, x, 0.3) - 0.006],
      ],
      0.0048,
      colour,
    );
  c.box(
    'chest',
    'gloss',
    [0.062, 0.026, 0.008],
    [0.092, 0.318, front(chest, 0.092, 0.318) - 0.001],
    HIGH,
    [-0.25, -0.34, 0],
  );
  buttons(c, chest, [], SILVER);

  belt(c, LEATHER, '#d9dfe2', 0.158, 0.024);
  // Pouches and tools hang from the belt.
  const hips = hipsForm(0.02);
  for (const side of [-1, 1]) {
    const pouch = slab([side * 0.165, 0.035, -0.055], [0.036, 0.055, 0.05], 0.014);
    c.form(
      'hips',
      'gloss',
      pouch,
      [side * 0.165 - 0.06, -0.04, -0.13],
      [side * 0.165 + 0.06, 0.11, 0.02],
      LEATHER,
      0.7,
    );
    c.box(
      'hips',
      'gloss',
      [0.08, 0.03, 0.108],
      [side * 0.167, 0.08, -0.055],
      '#5d3419',
      [0, 0, 0],
      0.01,
    );
    c.blob('hips', 'gold', [side * 0.172, 0.068, -0.111], [0.0085, 0.0085, 0.005], '#e0ac3c');
  }
  // A screwdriver, a hammer and a spanner.
  c.line(
    'hips',
    'gloss',
    [
      [0.178, 0.09, -0.075],
      [0.182, 0.155, -0.078],
    ],
    0.0125,
    '#d8322a',
  );
  c.line(
    'hips',
    'gloss',
    [
      [0.165, 0.09, -0.03],
      [0.168, 0.145, -0.03],
    ],
    0.0115,
    '#f2b32a',
  );
  c.line(
    'hips',
    'wood',
    [
      [-0.2, -0.17, 0.05],
      [-0.195, 0.075, 0.05],
    ],
    0.0115,
    '#c79a5c',
  );
  c.box('hips', 'metal', [0.032, 0.036, 0.105], [-0.195, 0.09, 0.05], '#8f9aa2');
  c.line(
    'hips',
    'metal',
    [
      [-0.175, 0.08, -0.075],
      [-0.18, 0.15, -0.078],
    ],
    0.0085,
    '#c4ced5',
  );
  c.hoop('hips', 'metal', 0.017, 0.0085, '#c4ced5', {
    at: [-0.181, 0.168, -0.079],
    turn: [0, Math.PI / 2, 0],
  });
  c.box(
    'hips',
    'cloth',
    [0.07, 0.17, 0.014],
    [0.07, 0.0, -front(hips, 0.07, 0.0) + 0.012],
    '#d8322a',
    [0.1, 0, 0.12],
  );
  // Ear defenders, round the neck.
  c.line(
    'head',
    'gloss',
    [
      [-0.115, 0.13, 0.02],
      [-0.155, 0.2, 0.02],
      [-0.12, 0.3, 0.02],
      [0, 0.35, 0.02],
      [0.12, 0.3, 0.02],
      [0.155, 0.2, 0.02],
      [0.115, 0.13, 0.02],
    ],
    0.0085,
    '#2b2d33',
  );
  c.form(
    'head',
    'gloss',
    (x, y, z) => egg([0.128, 0.115, 0.01], [0.032, 0.05, 0.042])(Math.abs(x), y, z),
    [-0.18, 0.05, -0.05],
    [0.18, 0.18, 0.07],
    '#d8322a',
    0.7,
  );
  c.form(
    'head',
    'gloss',
    (x, y, z) => ball([0.11, 0.115, 0.01], 0.001)(Math.abs(x), y, z),
    [-0.12, 0.1, 0],
    [0.12, 0.13, 0.02],
    '#2b2d33',
  );
});
