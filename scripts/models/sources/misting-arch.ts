import { HALF, upTo } from '../kit/brush.ts';
import type { Point } from '../kit/brush.ts';
import { still } from '../kit/comforts.ts';
import { PAINT } from '../kit/fairground.ts';
import { random } from '../kit/part.ts';
import { fern } from '../kit/scenery.ts';

/** Two rings of pipe, bent over like a wave, that blow cool mist. People stand between them. */
const [TEAL, PALE] = ['#1fa3b5', '#f3fbfc'];
const SPAN = 1.16;
const arch = (angle: number, z: number, grow = 1): Point => [
  -Math.cos(angle) * SPAN * grow,
  0.75 + Math.sin(angle) ** 0.8 * 1.72 * grow,
  z,
];

export default still((b) => {
  b.box('matte', [0, 0.05, 0], [2.8, 0.1, 1.9], '#d9cdb4');
  for (const index of b.isNear ? upTo(8) : [])
    b.box('wood', [-1.05 + index * 0.3, 0.115, 0], [0.27, 0.04, 1.5], '#b98a58', undefined, 0.12);
  for (const z of [-0.45, 0.45]) {
    const path = [
      [-SPAN, 0.1, z] as Point,
      ...upTo(11).map((step) => arch((step / 10) * Math.PI, z)),
      [SPAN, 0.1, z] as Point,
    ];
    b.hose('gloss', path, 0.085, TEAL);
    for (const side of [-1, 1]) {
      b.turned(
        'gold',
        [side * SPAN, 0.1, z],
        [
          [0.19, 0],
          [0.19, 0.05],
          [0.11, 0.1],
          [0.11, 0.2],
        ],
        PAINT.brass,
      );
      b.can('gloss', [side * SPAN, 0.72, z], [0.115, 0.115, 0.1], PALE);
    }
    for (const step of [1, 3, 5, 7, 9]) {
      const angle = (step / 10) * Math.PI;
      const from = arch(angle, z);
      const to = arch(angle, z, 0.86);
      b.rod('metal', from, to, 0.034, '#c9d3d8');
      b.ball('gold', to, 0.05, PAINT.brass);
      // A cone of fine drops from each nozzle.
      if (b.isNear)
        for (const drop of upTo(b.detail === 0 ? 20 : 7)) {
          const reach = 0.08 + (drop / 20) * 0.62;
          const wide = reach * 0.42;
          const [dx, dy] = [Math.cos(angle), -Math.sin(angle)];
          const off = (random() - 0.5) * 2 * wide;
          b.bead(
            'water',
            [
              to[0] + dx * reach - dy * off,
              to[1] + dy * reach + dx * off,
              z + (random() - 0.5) * 2 * wide,
            ],
            0.012 + random() * 0.014,
            '#dff6fc',
          );
        }
    }
  }
  // Rungs join the two pipes, with a wave of blue between them.
  for (const step of upTo(9)) {
    const angle = ((step + 1) / 10) * Math.PI;
    b.rod('gloss', arch(angle, -0.45), arch(angle, 0.45), 0.034, PALE);
  }
  // A strip of blue cloth rides along the top, with a white edge to each side.
  const cloth = (wide: number, lift: number, colour: string) =>
    b.skin(
      'cloth',
      [30, 3],
      (u, v) => {
        const [x, y] = arch(Math.PI * (0.13 + u * 0.74), 0, 1.045 + lift);
        return [x, y, (v - 0.5) * wide];
      },
      colour,
      true,
    );
  cloth(1.02, 0, '#f3fbfc');
  cloth(0.72, 0.006, '#55c7d8');
  // A sun with dark glasses, who has never felt better.
  b.put(
    b.make((sun) => {
      sun.can('gloss', [0, 0, 0], [0.32, 0.32, 0.1], '#ffc93c', [HALF, 0, 0]);
      for (const ray of upTo(12)) {
        const angle = (ray / 12) * Math.PI * 2;
        sun.cone(
          'gloss',
          [Math.sin(angle) * 0.41, Math.cos(angle) * 0.41, 0],
          [0.07, 0.17],
          '#ff9d2e',
          [0, 0, -angle],
        );
      }
      for (const side of [-1, 1])
        sun.box('gloss', [side * 0.11, 0.07, 0.06], [0.18, 0.12, 0.04], '#1d2530');
      sun.box('gloss', [0, 0.1, 0.06], [0.42, 0.025, 0.04], '#1d2530');
      sun.hoop('gloss', [0, -0.05, 0.055], [0.12, 0.018], '#a8501a', [0, 0, Math.PI], Math.PI);
    }),
    [0, 2.86, 0.5],
  );
  for (const [x, z] of [
    [-1.22, 0.02],
    [1.22, -0.02],
  ] as const) {
    b.can('gloss', [x, 0.26, z], [0.2, 0.15, 0.32], '#e58a4a');
    if (b.isNear) fern(b.part, [x, 0.38, z], 0.42, '#4f9c4a', b.detail, 10);
  }
});
