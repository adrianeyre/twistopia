import { TAU, circle, upTo } from '../kit/brush.ts';
import { spray, still } from '../kit/comforts.ts';
import { PAINT } from '../kit/fairground.ts';
import { pick } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';

/** A tiled fountain with a bowl on every side and a brass fish on top. Taps face +Z too. */
const [STONE, PALE, BLUE, WATER] = ['#cfc5b2', '#e6ddca', '#2f7fa8', '#6fc3df'];

export default still((b) => {
  b.turned(
    'matte',
    [0, 0, 0],
    [
      [1.12, 0],
      [1.12, 0.09],
      [1.08, 0.13],
      [0.86, 0.13],
      [0.84, 0.25],
      [0.8, 0.28],
      [0, 0.28],
    ],
    STONE,
  );
  b.turned(
    'gloss',
    [0, 0.28, 0],
    [
      [0.46, 0],
      [0.46, 0.06],
      [0.36, 0.1],
      [0.32, 0.5],
      [0.36, 0.56],
      [0.4, 0.6],
    ],
    BLUE,
  );
  // Bands of glazed tiles round the column.
  if (b.isNear)
    for (const row of [0, 1, 2])
      circle(12, 0.345, 0.45 + row * 0.12).forEach(([x, y, z], index) =>
        b.box(
          'gloss',
          [x, y, z],
          [0.13, 0.095, 0.03],
          ['#f5efdf', '#f2b632', '#3fa3b8'][(index + row) % 3] as string,
          [0, (index / 12) * TAU, 0],
        ),
      );
  b.turned(
    'matte',
    [0, 0.84, 0],
    [
      [0.2, 0],
      [0.6, 0.05],
      [0.84, 0.2],
      [0.87, 0.24],
      [0.84, 0.27],
      [0.76, 0.26],
      [0.6, 0.14],
      [0, 0.12],
    ],
    PALE,
  );
  b.can('water', [0, 1.04, 0], [0.74, 0.74, 0.03], WATER);
  b.turned(
    'matte',
    [0, 1.02, 0],
    [
      [0.17, 0],
      [0.13, 0.08],
      [0.11, 0.3],
      [0.2, 0.36],
      [0.34, 0.42],
      [0.36, 0.45],
      [0.3, 0.45],
      [0, 0.42],
    ],
    STONE,
  );
  b.can('water', [0, 1.46, 0], [0.3, 0.3, 0.02], WATER);
  // Water falls from the small bowl, and rises from a brass tap in front of each place.
  for (const at of circle(6, 0.33, 1.47, TAU / 12))
    spray(b, at, [at[0] * 1.62, 1.06, at[2] * 1.62], 0.05);
  for (const at of circle(6, 0.7, 1.07)) {
    b.rod('gold', at, [at[0], 1.17, at[2]], 0.024, PAINT.brass);
    b.ball('gold', [at[0], 1.18, at[2]], 0.04, PAINT.gold);
    spray(b, [at[0], 1.19, at[2]], [at[0] * 0.66, 1.06, at[2] * 0.66], 0.13, 0.016);
    b.box('gold', [at[0] * 1.16, 0.99, at[2] * 1.16], [0.09, 0.09, 0.05], PAINT.brass, [
      0,
      Math.atan2(at[0], at[2]),
      0,
    ]);
  }
  // A brass fish, curving up out of the water.
  b.part.add(
    'gold',
    sweep({
      path: [
        [0, 1.5, 0.2],
        [0, 1.6, 0.13],
        [0, 1.66, 0],
        [0, 1.67, -0.13],
        [0, 1.74, -0.24],
      ],
      rows: pick(b.detail, 18, 9, 4),
      sides: pick(b.detail, 14, 8, 5),
      radius: (along) => 0.018 + 0.1 * Math.sin(Math.PI * Math.min(1, along * 0.92 + 0.13)) ** 0.8,
    }),
    { colour: PAINT.gold },
  );
  b.ball('gold', [0, 1.53, 0.19], [0.062, 0.062, 0.07], PAINT.gold);
  for (const side of [-1, 1]) {
    b.ball('gold', [side * 0.07, 1.86, -0.27], [0.045, 0.13, 0.018], PAINT.brass, [
      -0.3,
      0,
      side * -0.65,
    ]);
    b.ball('gold', [side * 0.13, 1.6, 0.04], [0.08, 0.016, 0.05], PAINT.brass, [0, 0, side * -0.5]);
    b.bead('gloss', [side * 0.058, 1.56, 0.2], 0.019, '#20160f');
  }
  b.ball('gold', [0, 1.78, -0.04], [0.016, 0.07, 0.1], PAINT.brass, [0.2, 0, 0]);
  if (b.detail === 0)
    for (const index of upTo(7)) {
      const angle = index * 2.4;
      b.ball(
        'gold',
        [Math.sin(angle) * 0.4, 1.062, Math.cos(angle) * 0.4],
        [0.026, 0.006, 0.026],
        PAINT.gold,
      );
    }
});
