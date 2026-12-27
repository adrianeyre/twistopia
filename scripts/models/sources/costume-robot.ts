import { costume } from '../kit/costumes.ts';
import type { Point } from '../kit/costumes.ts';
import { slab } from '../kit/sculpt.ts';

/** A tin robot with glowing eyes, and a radio to dance to. */
const [TIN, DARK, TEAL, ORANGE, GLOW] = ['#b9c7cf', '#4b5963', '#2f9a9c', '#ef7d2b', '#7df3ea'];
const FLAT: Point = [Math.PI / 2, 0, 0];

export default costume((c) => {
  const body = slab([0, 0.18, 0], [0.205, 0.235, 0.15], 0.05);
  c.form('chest', 'metal', body, [-0.25, -0.09, -0.2], [0.25, 0.46, 0.2], TIN);
  c.box('chest', 'gloss', [0.3, 0.27, 0.02], [0, 0.2, -0.15], TEAL, [0, 0, 0], 0.02);
  c.box('chest', 'gloss', [0.24, 0.08, 0.014], [0, 0.275, -0.163], '#17282d');
  // A row of lamps, a dial and a grille.
  for (let index = 0; index < 5; index++) {
    c.blob(
      'chest',
      'glow',
      [-0.084 + index * 0.042, 0.275, -0.171],
      0.0125,
      [GLOW, '#ffd257', '#ff7a5c', '#ffd257', GLOW][index] as string,
    );
  }
  c.cylinder('chest', 'gloss', [0.045, 0.045, 0.012], [-0.075, 0.145, -0.163], '#f8f4ea', FLAT);
  c.hoop('chest', 'metal', 0.045, 0.006, DARK, { at: [-0.075, 0.145, -0.169] });
  c.line(
    'chest',
    'gloss',
    [
      [-0.075, 0.145, -0.173],
      [-0.054, 0.169, -0.173],
    ],
    0.004,
    '#d8322a',
  );
  for (let slot = 0; slot < 4; slot++)
    c.box('chest', 'gloss', [0.1, 0.011, 0.012], [0.07, 0.178 - slot * 0.022, -0.162], '#17282d');
  for (const x of [-0.17, 0.17])
    for (const y of [0.02, 0.36])
      c.blob('chest', 'metal', [x, y, -0.15], [0.012, 0.012, 0.008], DARK);
  // A key to wind it up with.
  c.cylinder('chest', 'gold', [0.013, 0.013, 0.09], [0, 0.23, 0.18], '#e0ac3c', FLAT);
  for (const x of [-0.045, 0.045])
    c.hoop('chest', 'gold', 0.034, 0.012, '#e0ac3c', { at: [x, 0.23, 0.235] });
  c.form(
    'hips',
    'metal',
    slab([0, 0.0, 0.005], [0.17, 0.085, 0.13], 0.04),
    [-0.21, -0.12, -0.17],
    [0.21, 0.12, 0.18],
    DARK,
  );
  c.hoop('hips', 'gloss', 0.13, 0.022, ORANGE, {
    at: [0, 0.09, 0.005],
    turn: FLAT,
    size: [1.15, 0.92, 1],
  });

  // Bendy arms and legs, made of rings.
  const rings = (
    joint: 'upper-arm' | 'forearm' | 'thigh' | 'shin',
    from: number,
    to: number,
    radius: number,
    count: number,
  ) => {
    c.cylinder(
      joint,
      'gloss',
      [radius * 0.86, radius * 0.86, from - to],
      [0, (from + to) / 2, 0],
      DARK,
    );
    for (let index = 0; index < count; index++) {
      c.hoop(joint, 'metal', radius * 0.86, radius * 0.27, TIN, {
        at: [0, from + ((to - from) * (index + 0.5)) / count, 0],
        turn: FLAT,
      });
    }
  };
  rings('upper-arm', 0, -0.26, 0.055, 9);
  c.blob('upper-arm', 'gloss', [0, 0.005, 0], 0.085, ORANGE);
  rings('forearm', 0.01, -0.13, 0.053, 5);
  c.cylinder('forearm', 'gloss', [0.06, 0.072, 0.09], [0, -0.175, 0], TEAL);
  c.blob('forearm', 'metal', [0, -0.26, 0], [0.042, 0.048, 0.05], TIN);
  for (const [z, turn] of [
    [-0.04, 0.35],
    [0.04, -0.35],
  ] as const)
    c.box('forearm', 'metal', [0.034, 0.095, 0.022], [0, -0.325, z], TIN, [turn, 0, 0], 0.01);
  rings('thigh', -0.02, -0.4, 0.075, 11);
  rings('shin', 0.0, -0.22, 0.068, 7);
  c.cylinder('shin', 'gloss', [0.075, 0.098, 0.16], [0, -0.3, 0], TEAL);
  c.blob('shin', 'gloss', [0, 0.015, 0], 0.075, ORANGE);
  c.form(
    'foot',
    'gloss',
    (x, y, z) =>
      Math.max(slab([0, -0.04, -0.045], [0.088, 0.06, 0.155], 0.045)(x, y, z), -0.08 - y),
    [-0.12, -0.11, -0.23],
    [0.12, 0.05, 0.14],
    ORANGE,
  );
  c.box('foot', 'gloss', [0.18, 0.022, 0.31], [0, -0.07, -0.045], '#23282c');

  c.form(
    'head',
    'metal',
    slab([0, 0.155, 0], [0.175, 0.145, 0.15], 0.05),
    [-0.22, -0.02, -0.2],
    [0.22, 0.35, 0.2],
    TIN,
  );
  c.cylinder('head', 'gloss', [0.07, 0.085, 0.07], [0, -0.01, 0], DARK);
  c.box('head', 'gloss', [0.28, 0.115, 0.02], [0, 0.19, -0.15], '#17282d', [0, 0, 0], 0.03);
  for (const x of [-0.07, 0.07]) {
    c.hoop('head', 'metal', 0.04, 0.0075, TIN, { at: [x, 0.19, -0.162] });
    c.blob('head', 'glow', [x, 0.19, -0.157], [0.036, 0.036, 0.016], GLOW);
    c.blob('head', 'gloss', [x * 0.94, 0.19, -0.172], [0.013, 0.016, 0.006], '#10333a');
  }
  c.box('head', 'gloss', [0.17, 0.052, 0.014], [0, 0.082, -0.151], '#17282d', [0, 0, 0], 0.02);
  for (let tooth = 0; tooth < 7; tooth++)
    c.box(
      'head',
      'glow',
      [0.013, 0.012 + Math.sin((tooth / 6) * Math.PI) * 0.022, 0.008],
      [-0.06 + tooth * 0.02, 0.082, -0.158],
      '#ffd257',
    );
  for (const side of [-1, 1]) {
    c.cylinder('head', 'gloss', [0.05, 0.05, 0.03], [side * 0.185, 0.165, 0], ORANGE, [
      0,
      0,
      Math.PI / 2,
    ]);
    c.cylinder('head', 'metal', [0.026, 0.026, 0.03], [side * 0.205, 0.165, 0], DARK, [
      0,
      0,
      Math.PI / 2,
    ]);
  }
  c.cylinder('head', 'gloss', [0.045, 0.06, 0.03], [0, 0.31, 0], TEAL);
  c.line(
    'head',
    'metal',
    [
      [0, 0.32, 0],
      [0, 0.42, 0],
    ],
    0.008,
    DARK,
  );
  c.blob('head', 'bulb', [0, 0.435, 0], 0.03, '#ff5a43');

  // The radio hangs below the hand by its handle.
  c.line(
    'prop',
    'metal',
    [
      [0, -0.09, -0.14],
      [0, -0.02, -0.13],
      [0, 0.0, -0.08],
      [0, 0.0, 0.08],
      [0, -0.02, 0.13],
      [0, -0.09, 0.14],
    ],
    0.0095,
    DARK,
  );
  c.box('prop', 'gloss', [0.1, 0.19, 0.38], [0, -0.18, 0], '#d8322a', [0, 0, 0], 0.022);
  for (const side of [-1, 1]) {
    for (const z of [-0.115, 0.115]) {
      c.cylinder('prop', 'gloss', [0.062, 0.062, 0.012], [side * 0.051, -0.195, z], '#1d2226', [
        0,
        0,
        Math.PI / 2,
      ]);
      c.hoop('prop', 'metal', 0.062, 0.006, TIN, {
        at: [side * 0.057, -0.195, z],
        turn: [0, Math.PI / 2, 0],
      });
      c.blob('prop', 'metal', [side * 0.056, -0.195, z], [0.009, 0.024, 0.024], TIN);
    }
    c.box('prop', 'glow', [0.006, 0.03, 0.09], [side * 0.051, -0.125, 0], '#ffe3a0');
    c.box('prop', 'gloss', [0.008, 0.05, 0.075], [side * 0.051, -0.2, 0], '#f8f4ea');
  }
});
