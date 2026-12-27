import { HALF, TAU, upTo } from '../kit/brush.ts';
import type { Point } from '../kit/brush.ts';
import { still } from '../kit/comforts.ts';
import { PAINT, bulb } from '../kit/fairground.ts';
import { pick } from '../kit/part.ts';
import { cuddlyMole } from '../kit/snacks.ts';
import { EARTH, heap } from '../kit/zones.ts';

/** A table of molehills under a grass roof, with the champion on top. It faces +Z. */
const [GREEN, DEEP, SOIL, WOOD] = ['#6fb03c', '#4f8a2c', '#6b4528', '#a8713f'];
/** The table slopes up, away from the person who plays. */
const top = (z: number) => 1.02 + (0.95 - z) * 0.24;

export default still((b) => {
  const { part, detail } = b;
  heap(part, [1.46, 0.16, 1.46], EARTH, detail);
  // Boarded sides, with a white fence painted along the front.
  b.box('wood', [0, 0.56, 0.05], [2.36, 0.96, 1.86], WOOD);
  b.box('gloss', [0, 0.55, 0.985], [2.4, 0.92, 0.05], DEEP);
  if (b.isNear)
    for (const index of upTo(11)) {
      const x = -1.05 + index * 0.21;
      b.box('gloss', [x, 0.46, 1.025], [0.13, 0.56, 0.03], PAINT.white);
      b.part.add('gloss', b.gemCone(0.092, 0.1, 4), {
        at: [x, 0.79, 1.025],
        turn: [0, Math.PI / 4, 0],
        size: [1, 1, 0.24],
        colour: PAINT.white,
      });
    }
  b.box('leaf', [0, top(0.05) - 0.02, 0.05], [2.4, 0.09, 1.95], GREEN, [0.236, 0, 0]);
  b.box('wood', [0, 1.02, 1.03], [2.5, 0.12, 0.14], WOOD);
  // Three rows of holes. The moles are up, down, or only just looking.
  const LIFT = [0.2, 0.02, 0.24, -0.4, 0.22, 0.08];
  for (const index of upTo(6)) {
    const [column, row] = [index % 3, Math.floor(index / 3)];
    const [x, z] = [(column - 1) * 0.74 + (row ? 0 : 0), 0.52 - row * 0.72];
    const y = top(z) + 0.02;
    b.turned(
      'matte',
      [x, y, z],
      [
        [0.33, 0],
        [0.31, 0.05],
        [0.23, 0.09],
        [0.2, 0.06],
        [0.19, 0.0],
      ],
      SOIL,
      [0.236, 0, 0],
    );
    b.can('matte', [x, y + 0.03, z], [0.2, 0.2, 0.02], '#241509', [0.236, 0, 0]);
    const lift = LIFT[index] as number;
    if (lift > -0.3 && b.isNear)
      part.join(cuddlyMole(detail === 0 && index === 0 ? 0 : 1, false), {
        at: [x, y + lift, z],
        turn: [0.1, Math.PI + (column - 1) * 0.2, 0],
        size: 2.15,
      });
  }
  // The mallet lies ready, on a cord.
  b.can('wood', [0.98, top(0.86) + 0.17, 0.72], [0.12, 0.12, 0.3], '#d23f3a', [HALF, 0, 0.5]);
  b.rod('wood', [0.98, top(0.86) + 0.17, 0.72], [0.42, top(0.92) + 0.09, 0.92], 0.028, PAINT.pine);
  // Posts and a back wall with a scoreboard.
  for (const x of [-1.16, 1.16]) {
    b.box('wood', [x, 1.75, 0.92], [0.11, 1.7, 0.11], WOOD);
    b.box('wood', [x, 1.75, -0.86], [0.11, 1.7, 0.11], WOOD);
  }
  b.box('gloss', [0, 1.95, -0.88], [2.34, 1.4, 0.07], '#8fd0ec');
  if (b.isNear) {
    for (const [x, y, size] of [
      [-0.72, 2.3, 0.15],
      [0.76, 2.2, 0.13],
    ] as const)
      for (const puff of upTo(3))
        b.ball(
          'matte',
          [x + (puff - 1) * size, y + (puff % 2) * size * 0.4, -0.86],
          [size, size * 0.8, 0.05],
          '#ffffff',
        );
    b.box('gloss', [0, 2.2, -0.82], [0.66, 0.34, 0.08], '#26303a');
    for (const x of [-0.16, 0.16]) {
      for (const y of [2.1, 2.2, 2.3]) b.box('glow', [x, y, -0.775], [0.13, 0.03, 0.01], '#ff7a3c');
      for (const y of [2.15, 2.25])
        b.box('glow', [x + (y > 2.2 ? 0.065 : -0.065), y, -0.775], [0.03, 0.1, 0.01], '#ff7a3c');
    }
    // Prizes hang in a row under the front of the roof.
    for (const x of [-0.78, -0.26, 0.26, 0.78]) {
      b.rod('matte', [x, 2.56, 0.86], [x, 2.42, 0.86], 0.008, '#e8dcc0');
      part.join(cuddlyMole(1), { at: [x, 2.26, 0.86], turn: [0, Math.PI, 0], size: 1.25 });
    }
  }
  // A roof of turf, humped like a molehill.
  b.box('wood', [0, 2.6, 0.02], [2.64, 0.12, 2.16], WOOD);
  b.dome('leaf', [0, 2.64, 0.02], [1.36, 0.52, 1.12], GREEN);
  if (b.isNear) {
    for (const index of upTo(pick(detail, 46, 20, 0))) {
      const angle = index * 2.4;
      const out = 0.45 + ((index * 7) % 10) * 0.055;
      const at: Point = [
        Math.sin(angle) * out * 1.36,
        2.64 + 0.52 * Math.sqrt(1 - out * out),
        Math.cos(angle) * out * 1.12 + 0.02,
      ];
      if (index % 5)
        b.part.add('leaf', b.gemCone(0.03, 0.16, 3), {
          at: [at[0], at[1] + 0.05, at[2]],
          turn: [0.2, angle, 0.1],
          colour: index % 2 ? DEEP : '#86c84c',
        });
      else {
        b.bead('gloss', [at[0], at[1] + 0.06, at[2]], 0.045, '#ffd23f');
        for (const petal of upTo(6))
          b.bead(
            'gloss',
            [
              at[0] + Math.sin((petal / 6) * TAU) * 0.065,
              at[1] + 0.05,
              at[2] + Math.cos((petal / 6) * TAU) * 0.065,
            ],
            0.035,
            '#ffffff',
          );
      }
    }
    for (const index of upTo(9)) bulb(part, [-1.12 + index * 0.28, 2.6, 1.13], 0.038, detail);
  }
  b.turned(
    'matte',
    [0, 3.06, 0.05],
    [
      [0.52, 0],
      [0.46, 0.12],
      [0.3, 0.22],
      [0, 0.24],
    ],
    SOIL,
  );
  part.join(cuddlyMole(detail), { at: [0, 3.68, 0.08], turn: [0, Math.PI, 0], size: 4.3 });
  // Its own mallet, held up in triumph.
  b.rod('wood', [0.37, 3.45, 0.34], [0.62, 4.2, 0.3], 0.035, PAINT.pine);
  b.can('gloss', [0.64, 4.27, 0.3], [0.17, 0.17, 0.42], '#d23f3a', [0, 0, HALF - 0.32]);
}, 0.45);
