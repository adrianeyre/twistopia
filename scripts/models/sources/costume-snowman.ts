import { costume, front, hipsForm } from '../kit/costumes.ts';
import type { Point } from '../kit/costumes.ts';
import { blend, egg, limb, mirrored } from '../kit/sculpt.ts';

/** A round snowman with a carrot for a nose, and a candy cane. */
const [SNOW, COAL, CARROT, RED, GREEN] = ['#f4f8fb', '#25262b', '#ef7d2b', '#cf2f33', '#2f8a55'];

export default costume((c) => {
  // Snow is never quite smooth.
  const lumpy =
    (form: (x: number, y: number, z: number) => number) => (x: number, y: number, z: number) =>
      form(x, y, z) + (Math.sin(x * 41) * Math.sin(y * 37) + Math.sin(z * 43 + x * 17)) * 0.0022;
  const body = blend(
    0.04,
    egg([0, 0.04, 0], [0.272, 0.235, 0.252]),
    egg([0, 0.31, 0], [0.206, 0.165, 0.19]),
    mirrored(egg([0.16, 0.345, 0], [0.085, 0.08, 0.085])),
  );
  c.form('chest', 'matte', lumpy(body), [-0.33, -0.25, -0.31], [0.33, 0.52, 0.31], SNOW);
  c.form(
    'hips',
    'matte',
    lumpy(blend(0.05, hipsForm(0.05), egg([0, 0.0, 0], [0.235, 0.19, 0.215]))),
    [-0.3, -0.26, -0.28],
    [0.3, 0.25, 0.28],
    SNOW,
  );
  c.form(
    'thigh',
    'matte',
    lumpy(limb([0, 0, 0], [0, -0.4, 0], 0.115, 0.098)),
    [-0.16, -0.54, -0.16],
    [0.16, 0.16, 0.16],
    SNOW,
  );
  c.form(
    'shin',
    'matte',
    lumpy(limb([0, 0, 0], [0, -0.34, 0], 0.098, 0.105)),
    [-0.16, -0.48, -0.16],
    [0.16, 0.14, 0.16],
    SNOW,
  );
  c.form(
    'foot',
    'matte',
    (x, y, z) => Math.max(egg([0, -0.03, -0.045], [0.115, 0.08, 0.165])(x, y, z), -0.08 - y),
    [-0.15, -0.12, -0.25],
    [0.15, 0.08, 0.16],
    '#e4eef5',
  );
  c.form(
    'upper-arm',
    'matte',
    lumpy(limb([0, 0, 0], [0, -0.26, 0], 0.08, 0.068)),
    [-0.13, -0.37, -0.13],
    [0.13, 0.12, 0.13],
    SNOW,
  );
  c.form(
    'forearm',
    'matte',
    lumpy(limb([0, 0, 0], [0, -0.18, 0], 0.068, 0.062)),
    [-0.12, -0.28, -0.12],
    [0.12, 0.11, 0.12],
    SNOW,
  );
  // Woolly mittens.
  c.form(
    'forearm',
    'cloth',
    blend(
      0.02,
      egg([0, -0.285, 0], [0.045, 0.078, 0.06]),
      limb([0, -0.25, -0.045], [0, -0.285, -0.08], 0.025, 0.021),
    ),
    [-0.09, -0.39, -0.13],
    [0.09, -0.17, 0.1],
    GREEN,
    0.8,
  );
  c.hoop('forearm', 'cloth', 0.057, 0.0185, '#f7efdc', {
    at: [0, -0.205, 0],
    turn: [Math.PI / 2, 0, 0],
  });
  for (const y of [0.32, 0.21, 0.09, -0.03])
    c.blob('chest', 'matte', [0, y, front(body, 0, y) + 0.002], [0.026, 0.026, 0.018], COAL);

  c.hoop('chest', 'cloth', 0.135, 0.045, RED, {
    at: [0, 0.44, 0],
    turn: [Math.PI / 2, 0, 0],
    size: [1.12, 1.02, 0.95],
  });
  c.form(
    'chest',
    'cloth',
    blend(
      0.02,
      limb([-0.09, 0.43, -0.17], [-0.12, 0.29, -0.215], 0.038, 0.042),
      limb([-0.12, 0.29, -0.215], [-0.13, 0.14, -0.265], 0.042, 0.046),
    ),
    [-0.22, 0.05, -0.34],
    [0.0, 0.5, -0.09],
    (_x, y) => (Math.floor((y + 1) / 0.036) % 3 ? RED : '#fbf6ea'),
    0.8,
  );

  const skull = egg([0, 0.15, 0], [0.202, 0.19, 0.198]);
  c.form('head', 'matte', lumpy(skull), [-0.24, -0.07, -0.24], [0.24, 0.37, 0.24], SNOW);
  for (const side of [-1, 1]) {
    c.blob(
      'head',
      'gloss',
      [side * 0.07, 0.19, front(skull, 0.07, 0.19) + 0.005],
      [0.027, 0.032, 0.018],
      COAL,
    );
    if (c.detail === 0)
      c.blob(
        'head',
        'gloss',
        [side * 0.07 - 0.007, 0.202, front(skull, 0.07, 0.19) - 0.0115],
        0.0066,
        '#ffffff',
      );
    c.blob(
      'head',
      'matte',
      [side * 0.125, 0.115, front(skull, 0.125, 0.115) + 0.006],
      [0.03, 0.022, 0.012],
      '#f3b9b4',
      [0, side * -0.7, 0],
    );
  }
  for (const x of [-0.078, -0.047, -0.016, 0.016, 0.047, 0.078]) {
    const y = 0.072 + (x / 0.078) ** 2 * 0.03;
    c.blob('head', 'matte', [x, y, front(skull, x, y) + 0.002], [0.0125, 0.0125, 0.0095], COAL);
  }
  const carrot = limb([0, 0.14, -0.18], [0.012, 0.128, -0.345], 0.031, 0.007);
  c.form(
    'head',
    'gloss',
    (x, y, z) => carrot(x, y, z) + Math.max(0, Math.sin(z * 190)) * 0.0022,
    [-0.06, 0.08, -0.38],
    [0.06, 0.2, -0.13],
    CARROT,
    0.55,
  );

  const hat = { at: [0, 0.29, 0.01] as Point, turn: [0.05, 0, -0.1] as Point };
  c.turned(
    'head',
    'cloth',
    [
      [0.1, -0.004],
      [0.225, 0.0],
      [0.235, 0.01],
      [0.226, 0.018],
      [0.142, 0.016],
      [0.137, 0.03],
      [0.142, 0.19],
      [0.138, 0.2],
      [0, 0.204],
    ],
    COAL,
    hat,
  );
  c.turned(
    'head',
    'cloth',
    [
      [0.139, 0.02],
      [0.1455, 0.022],
      [0.146, 0.062],
      [0.139, 0.066],
    ],
    RED,
    hat,
  );
  // Holly in the band.
  for (const [x, turn] of [
    [-0.035, 0.5],
    [0.035, -0.5],
  ] as const)
    c.blob('head', 'leaf', [0.03 + x, 0.345, -0.147], [0.037, 0.016, 0.008], GREEN, [0, 0, turn]);
  for (const [x, y] of [
    [0.02, 0.345],
    [0.042, 0.35],
    [0.03, 0.33],
  ] as const)
    c.blob('head', 'gloss', [x, y, -0.158], 0.0115, RED);

  // The cane, with a stripe that winds round it.
  const path: Point[] = [
    [0, -0.7, 0],
    [0, 0.2, 0],
    [0, 0.29, -0.02],
    [0, 0.34, -0.075],
    [0, 0.31, -0.135],
    [0, 0.24, -0.15],
  ];
  const rod = blend(
    0.012,
    ...path.slice(1).map((point, index) => limb(path[index] as Point, point, 0.0235)),
  );
  c.form(
    'prop',
    'gloss',
    rod,
    [-0.05, -0.75, -0.2],
    [0.05, 0.4, 0.05],
    (x, y, z) =>
      Math.sin(y * 62 + Math.atan2(x, z + (y > 0.2 ? 0.07 : 0))) > 0.15 ? RED : '#fdfaf4',
    0.62,
  );
  c.form(
    'prop',
    'gloss',
    blend(
      0.01,
      mirrored(egg([0.045, 0.12, -0.03], [0.042, 0.028, 0.016])),
      egg([0, 0.12, -0.035], [0.016, 0.018, 0.016]),
    ),
    [-0.11, 0.07, -0.07],
    [0.11, 0.17, 0.01],
    GREEN,
    0.6,
  );
});
