import { HEAD_HIGH, HEAD_LOW, bigHead, costume, eyes, front, suit } from '../kit/costumes.ts';
import type { Point } from '../kit/costumes.ts';
import { blend, egg, limb, mirrored } from '../kit/sculpt.ts';

/** A friendly green dinosaur with a long tail, and a bunch of flowers. */
const [GREEN, BELLY, SPIKE] = ['#4fa94d', '#f0e3a2', '#f08a34'];

export default costume((c) => {
  suit(c, { fur: GREEN, belly: BELLY, pads: '#fbf6ea', fat: 0.045 });
  // Bands across the tummy.
  for (const [y, wide] of [
    [0.27, 0.075],
    [0.19, 0.1],
    [0.11, 0.108],
    [0.03, 0.095],
  ] as const) {
    const tummy = egg([0, 0.13, -0.05], [0.157, 0.215, 0.16]);
    c.line(
      'chest',
      'cloth',
      [-1, -0.5, 0, 0.5, 1].map((share): Point => [
        share * wide,
        y + share * share * 0.012,
        front(tummy, share * wide, y) - 0.0005,
      ]),
      0.0045,
      '#d3bf74',
    );
  }
  const tail = blend(
    0.05,
    limb([0, -0.02, 0.1], [0, -0.16, 0.3], 0.12, 0.085),
    limb([0, -0.16, 0.3], [0, -0.3, 0.5], 0.085, 0.05),
    limb([0, -0.3, 0.5], [0, -0.3, 0.68], 0.05, 0.018),
  );
  c.form('hips', 'cloth', tail, [-0.17, -0.42, -0.02], [0.17, 0.14, 0.74], GREEN);
  const spike = (joint: 'head' | 'chest' | 'hips', at: Point, size: number, lean: number) =>
    c.form(
      joint,
      'gloss',
      limb(
        at,
        [0, at[1] + Math.cos(lean) * size, at[2] + Math.sin(lean) * size],
        size * 0.42,
        size * 0.1,
      ),
      [-0.08, at[1] - 0.09, at[2] - 0.09],
      [0.08, at[1] + 0.17, at[2] + 0.17],
      SPIKE,
      0.8,
    );
  for (const [y, z] of [
    [0.36, 0.15],
    [0.23, 0.18],
    [0.1, 0.185],
  ] as const)
    spike('chest', [0, y, z], 0.085, 1.2);
  for (const [y, z] of [
    [0.0, 0.21],
    [-0.09, 0.34],
    [-0.19, 0.47],
    [-0.25, 0.59],
  ] as const)
    spike('hips', [0, y, z], 0.062, 0.7);

  const skull = blend(
    0.06,
    bigHead(0.19, 0.18, 0.185),
    egg([0, 0.095, -0.17], [0.135, 0.09, 0.135]),
    mirrored(egg([0.085, 0.27, -0.05], [0.06, 0.062, 0.06])),
  );
  c.form(
    'head',
    'cloth',
    blend(0.03, skull, limb([0, 0, 0], [0, -0.06, 0], 0.13, 0.15)),
    HEAD_LOW,
    HEAD_HIGH,
    (_x, y, z) => (y < 0.05 && z < -0.03 ? BELLY : GREEN),
  );
  eyes(c, skull, { x: 0.083, y: 0.268, size: 0.036, iris: '#e0922b', lid: '#2f7a35' });
  const mouth = [-1, -0.7, -0.35, 0, 0.35, 0.7, 1].map((share): Point => {
    const [x, y] = [share * 0.118, 0.078 + share * share * 0.028];
    return [x, y, front(skull, x, y) - 0.001];
  });
  c.line('head', 'gloss', mouth, 0.006, '#23492a');
  for (const x of [-0.085, -0.045, 0.045, 0.085]) {
    const y = 0.079 + (x / 0.118) ** 2 * 0.028;
    c.cone('head', 'gloss', 0.0125, 0.028, [x, y - 0.012, front(skull, x, y) - 0.005], '#fdfaf0', [
      Math.PI,
      0,
      0,
    ]);
  }
  c.pair(
    'head',
    'gloss',
    [0.036, 0.15, front(skull, 0.036, 0.15) + 0.002],
    [0.0105, 0.0085, 0.007],
    '#23492a',
  );
  c.pair(
    'head',
    'gloss',
    [0.125, 0.125, front(skull, 0.125, 0.125) + 0.004],
    [0.026, 0.02, 0.01],
    '#f2a27a',
    [0, -0.9, 0],
  );
  for (const [y, z] of [
    [0.335, -0.01],
    [0.33, 0.08],
    [0.27, 0.16],
    [0.17, 0.195],
  ] as const)
    spike('head', [0, y, z], 0.082, Math.atan2(z, y - 0.1));

  // Daisies and tulips, in paper.
  c.turned(
    'prop',
    'matte',
    [
      [0.012, -0.1],
      [0.02, -0.06],
      [0.07, 0.09],
      [0.09, 0.12],
      [0.084, 0.121],
      [0.06, 0.09],
      [0, 0.07],
    ],
    '#f7e6cf',
    { turn: [-0.25, 0, 0] },
  );
  c.hoop('prop', 'gloss', 0.026, 0.008, '#d8322a', {
    at: [0, -0.035, 0.008],
    turn: [Math.PI / 2 - 0.25, 0, 0],
  });
  for (let index = 0; index < 9; index++) {
    const angle = index * 2.4;
    const far = 0.02 + index * 0.0075;
    const at: Point = [Math.cos(angle) * far, 0.18 - index * 0.006, Math.sin(angle) * far - 0.045];
    c.line(
      'prop',
      'leaf',
      [[0, 0.02, -0.005], [at[0] * 0.6, 0.1, at[2] * 0.7], at],
      0.004,
      '#3f9b57',
    );
    const colour = ['#fdfaf0', '#ee5f8f', '#f6c02c'][index % 3] as string;
    for (let petal = 0; petal < 7; petal++) {
      const turn = (petal / 7) * Math.PI * 2;
      c.blob(
        'prop',
        'gloss',
        [at[0] + Math.cos(turn) * 0.018, at[1] + 0.006, at[2] + Math.sin(turn) * 0.018],
        [0.011, 0.007, 0.011],
        colour,
      );
    }
    c.blob(
      'prop',
      'gloss',
      [at[0], at[1] + 0.011, at[2]],
      0.0105,
      index % 3 === 2 ? '#a8622a' : '#f2b32a',
    );
  }
});
