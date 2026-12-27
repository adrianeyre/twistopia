import { upTo } from '../kit/brush.ts';
import { still } from '../kit/comforts.ts';
import { canopy } from '../kit/stands.ts';

/** A table for four. The seats are 0.45 high, with their middles at z = 0.98 and -0.98. */
const [WOOD, DARK] = ['#b57a45', '#8a5a30'];
const TOP = 0.76;

export default still((b) => {
  for (const index of upTo(5))
    b.box('wood', [0, TOP, -0.36 + index * 0.18], [2.1, 0.05, 0.165], WOOD, undefined, 0.12);
  for (const side of [-1, 1]) {
    for (const row of [0, 1])
      b.box(
        'wood',
        [0, 0.425, side * (0.89 + row * 0.18)],
        [2.1, 0.05, 0.165],
        WOOD,
        undefined,
        0.12,
      );
    // An A-frame at each end carries both the table and the seats.
    const x = side * 0.8;
    for (const way of [-1, 1])
      b.box('wood', [x, 0.37, way * 0.5], [0.09, 0.88, 0.12], DARK, [way * -0.52, 0, 0]);
    b.box('wood', [x, 0.36, 0], [0.08, 0.1, 2.2], DARK);
    b.box('wood', [x, 0.69, 0], [0.08, 0.1, 0.86], DARK);
  }
  // A checked cloth down the middle of the table.
  if (b.isNear)
    for (const x of upTo(9))
      for (const z of upTo(3))
        b.box(
          'cloth',
          [-0.64 + x * 0.16, TOP + 0.031, -0.16 + z * 0.16],
          [0.16, 0.012, 0.16],
          (x + z) % 2 ? '#fff6e6' : '#d23f3a',
        );
  b.rod('wood', [0, 0.02, 0], [0, 2.86, 0], 0.035, '#f0e4cc');
  b.can('metal', [0, 0.06, 0], [0.2, 0.3, 0.12], '#4a5056');
  canopy(
    b.part,
    {
      at: [0, 2.2, 0],
      radius: 1.42,
      rise: 0.58,
      colours: ['#d23f3a', '#fff6e6'],
      panels: 12,
      hem: 0.2,
    },
    b.detail,
  );
  b.ball('gold', [0, 2.86, 0], 0.06, '#e2a93b');
  // Lunch: a basket, plates, a jug and a cake with one slice gone.
  const table = TOP + 0.04;
  b.box('wood', [-0.72, table + 0.12, 0.02], [0.42, 0.22, 0.3], '#c99653', [0, 0.25, 0]);
  if (!b.isNear) return;
  for (const row of upTo(4))
    b.box(
      'wood',
      [-0.72, table + 0.05 + row * 0.052, 0.02],
      [0.44, 0.022, 0.32],
      '#a8743a',
      [0, 0.25, 0],
    );
  b.hoop('wood', [-0.72, table + 0.22, 0.02], [0.17, 0.016], '#8a5a30', [0, 0.25, 0], Math.PI);
  b.ball('cloth', [-0.68, table + 0.23, 0.04], [0.16, 0.05, 0.11], '#fff6e6');
  for (const [x, z] of [
    [-0.3, 0.3],
    [0.45, 0.3],
    [-0.3, -0.3],
    [0.45, -0.3],
  ] as const) {
    b.can('gloss', [x, table + 0.01, z], [0.13, 0.09, 0.018], '#f7f3ea');
    b.box('matte', [x - 0.02, table + 0.045, z], [0.12, 0.05, 0.1], '#e8c27e', [0, x + z, 0]);
    b.box('leaf', [x - 0.02, table + 0.046, z], [0.13, 0.014, 0.11], '#6fae48', [0, x + z, 0]);
    b.can('gloss', [x + 0.2, table + 0.06, z], [0.04, 0.032, 0.11], '#4aa7c9');
  }
  b.can('gloss', [0.74, table + 0.08, 0], [0.16, 0.16, 0.13], '#6b3f22', undefined, 20);
  b.can('gloss', [0.74, table + 0.155, 0], [0.17, 0.165, 0.03], '#f7b6cd', undefined, 20);
  for (const index of upTo(6))
    b.bead(
      'gloss',
      [0.74 + Math.sin(index) * 0.12, table + 0.185, Math.cos(index) * 0.12],
      0.024,
      '#d9263a',
    );
});
