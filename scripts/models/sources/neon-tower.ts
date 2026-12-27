import { HALF, TAU, upTo } from '../kit/brush.ts';
import type { Brush, Flat, Point } from '../kit/brush.ts';
import { still } from '../kit/comforts.ts';
import { pick } from '../kit/part.ts';

/** A narrow tower in the middle of a night out. Its best side is +Z. */
const [WALL, DARK, FRAME] = ['#23263a', '#151726', '#3b4060'];
const [PINK, CYAN, LIME, AMBER, VIOLET] = ['#ff3fa4', '#29e0ff', '#8dff4a', '#ffb02e', '#a45cff'];

export default still((b) => {
  const { part, detail } = b;
  b.box('matte', [0, 0.08, 0], [5.5, 0.16, 5.5], '#2c2f45');
  // Three blocks, one on the other, each narrower and turned round to a new colour.
  const blocks = [
    [2.1, 0.16, 3.6],
    [1.72, 3.76, 3.1],
    [1.3, 6.86, 2.0],
  ] as const;
  for (const [index, [half, low, high]] of blocks.entries()) {
    b.box(
      'gloss',
      [0, low + high / 2, 0],
      [half * 2, high, half * 2],
      index % 2 ? '#1d2032' : WALL,
    );
    const edge = [PINK, CYAN, VIOLET][index] as string;
    for (const y of [low + high]) {
      b.box('matte', [0, y + 0.06, 0], [half * 2 + 0.24, 0.14, half * 2 + 0.24], FRAME);
      for (const side of [-1, 1]) {
        b.box('glow', [0, y - 0.05, side * (half + 0.03)], [half * 2 + 0.1, 0.07, 0.05], edge);
        b.box('glow', [side * (half + 0.03), y - 0.05, 0], [0.05, 0.07, half * 2 + 0.1], edge);
      }
    }
    if (b.isNear)
      for (const x of [-1, 1])
        for (const z of [-1, 1])
          b.box(
            'glow',
            [x * (half + 0.01), low + high / 2, z * (half + 0.01)],
            [0.05, high - 0.3, 0.05],
            edge,
          );
    // Windows, some of which are lit.
    const [rows, across] = [Math.floor(high / 0.62), pick(detail, 5, 5, 0)];
    for (const side of upTo(4))
      for (const row of upTo(rows))
        for (const column of upTo(across)) {
          if (index === 0 && side === 0) continue;
          const angle = side * HALF;
          const x = ((column + 0.5) / across - 0.5) * half * 1.75;
          const y = low + 0.42 + row * 0.62;
          const [px, pz] = [
            x * Math.cos(angle) + (half + 0.012) * Math.sin(angle),
            (half + 0.012) * Math.cos(angle) - x * Math.sin(angle),
          ];
          const isLit = (column * 7 + row * 5 + side * 3 + index) % 4 < 2;
          b.box(
            isLit ? 'glow' : 'gloss',
            [px, y, pz],
            [(half * 1.75) / across - 0.14, 0.38, 0.03],
            isLit ? (['#ffe7a0', '#9fe8ff', '#ffc4e6'][(row + column) % 3] as string) : '#0e1020',
            [0, angle, 0],
          );
        }
  }
  const tube = (c: Brush, points: readonly Flat[], colour: string, wide = 0.035, closed = false) =>
    c.hose(
      'glow',
      points.map(([x, y]): Point => [x, y, 0]),
      wide,
      colour,
      closed,
    );
  // The noodle bar on the ground floor, open to the street.
  const front = blocks[0][0];
  b.box('glow', [0, 1.45, front + 0.01], [2.9, 1.5, 0.03], '#ffcf7a');
  b.box('wood', [0, 0.95, front + 0.28], [3.2, 0.1, 0.55], '#8a3a3a');
  b.box('matte', [0, 0.55, front + 0.12], [3.0, 0.76, 0.25], DARK);
  if (b.isNear) {
    for (const x of upTo(5)) {
      b.can('gloss', [-1.2 + x * 0.6, 0.58, front + 0.72], [0.14, 0.14, 0.07], PINK);
      b.can('metal', [-1.2 + x * 0.6, 0.36, front + 0.72], [0.03, 0.03, 0.4], '#aeb8c8');
      b.box(
        'cloth',
        [-1.2 + x * 0.6, 2.0, front + 0.08],
        [0.52, 0.46, 0.03],
        x % 2 ? '#e8364e' : '#fff1dc',
      );
      b.can('gloss', [-1.2 + x * 0.6, 1.06, front + 0.32], [0.13, 0.08, 0.11], '#f7f3ea');
    }
    for (const x of [-1.62, 1.62]) {
      b.ball('glow', [x, 2.0, front + 0.36], [0.21, 0.26, 0.21], '#ff5a3c');
      for (const y of [1.74, 2.26]) b.can('gloss', [x, y, front + 0.36], [0.1, 0.1, 0.05], DARK);
      b.rod('metal', [x, 2.28, front + 0.36], [x, 2.5, front + 0.1], 0.015, FRAME);
    }
  }
  b.box('gloss', [0, 2.42, front + 0.4], [3.7, 0.12, 0.8], '#e8364e', [0.16, 0, 0]);
  // A great bowl of noodles over the bar, drawn in light.
  const bowl = b.make((c) => {
    c.box('gloss', [0, 0.42, -0.08], [2.1, 1.75, 0.1], DARK);
    tube(
      c,
      [
        [-0.72, 0.3],
        [-0.6, -0.08],
        [-0.28, -0.3],
        [0.28, -0.3],
        [0.6, -0.08],
        [0.72, 0.3],
      ],
      PINK,
      0.05,
    );
    tube(
      c,
      [
        [-0.82, 0.3],
        [0.82, 0.3],
      ],
      PINK,
      0.05,
    );
    for (const strand of upTo(4))
      tube(
        c,
        upTo(7).map((step): Flat => [
          -0.5 + strand * 0.28 + Math.sin(step * 1.6) * 0.06,
          0.34 + step * 0.05 + (strand % 2) * 0.03,
        ]),
        AMBER,
        0.032,
      );
    for (const x of [0, 0.14])
      tube(
        c,
        [
          [0.22 + x, 0.32],
          [0.62 + x, 1.12],
        ],
        CYAN,
        0.03,
      );
    for (const x of [-0.45, -0.15])
      tube(
        c,
        upTo(5).map((step): Flat => [x + Math.sin(step * 1.7) * 0.07, 0.76 + step * 0.1]),
        '#ffffff',
        0.024,
      );
  });
  part.join(bowl, { at: [0, 4.6, blocks[1][0] + 0.24], turn: [-0.04, 0, 0], size: 1.18 });
  // A cat, on a sign that stands out from the side.
  const cat = b.make((c) => {
    c.box('gloss', [0, 0, 0], [1.5, 1.6, 0.12], DARK);
    for (const side of [-1, 1]) {
      const d = c.make((e) => {
        tube(
          e,
          [
            [-0.46, -0.1],
            [-0.5, 0.52],
            [-0.24, 0.32],
            [0.24, 0.32],
            [0.5, 0.52],
            [0.46, -0.1],
            [0.24, -0.44],
            [-0.24, -0.44],
          ],
          LIME,
          0.042,
          true,
        );
        for (const x of [-0.19, 0.19]) e.ball('glow', [x, 0.06, 0], [0.055, 0.09, 0.03], CYAN);
        tube(
          e,
          [
            [-0.14, -0.12],
            [-0.07, -0.19],
            [0, -0.13],
            [0.07, -0.19],
            [0.14, -0.12],
          ],
          PINK,
          0.026,
        );
        for (const x of [-1, 1])
          for (const y of [-0.05, -0.16])
            tube(
              e,
              [
                [x * 0.26, y],
                [x * 0.64, y * 1.6 + 0.04],
              ],
              '#ffffff',
              0.016,
            );
      });
      c.part.join(d, { at: [0, 0, side * 0.09], turn: [0, side > 0 ? 0 : Math.PI, 0] });
    }
  });
  part.join(cat, { at: [2.0, 7.75, 0.5], size: 1.05 });
  for (const y of [7.2, 8.3]) b.rod('metal', [1.2, y, 0.5], [1.4, y, 0.5], 0.04, FRAME);
  // An arrow down the other side that points at the door.
  const arrow = b.make((c) => {
    c.box('gloss', [0, 0, -0.07], [0.7, 2.7, 0.08], DARK);
    tube(
      c,
      [
        [0, 1.15],
        [0, -0.55],
      ],
      AMBER,
      0.05,
    );
    for (const step of upTo(3))
      tube(
        c,
        [
          [-0.24, -0.35 - step * 0.26],
          [0, -0.62 - step * 0.26],
          [0.24, -0.35 - step * 0.26],
        ],
        step % 2 ? PINK : AMBER,
        0.045,
      );
  });
  part.join(arrow, { at: [-1.78, 2.62, front + 0.2], size: 0.9 });
  // The roof: a ring that turns to the sky, a mast and a tank.
  const top = 8.98;
  b.can('gloss', [0, top + 0.12, 0], [0.7, 0.85, 0.22], FRAME);
  for (const [tilt, colour, size] of [
    [0.35, CYAN, 0.86],
    [-0.5, PINK, 0.68],
  ] as const)
    b.hoop('glow', [0, top + 0.95, 0], [size, 0.045], colour, [HALF + tilt, tilt, 0]);
  b.ball('glow', [0, top + 0.95, 0], 0.32, VIOLET);
  b.rod('metal', [0, top + 0.2, 0], [0, top + 1.62, 0], 0.045, '#aeb8c8');
  if (!b.isNear) return;
  b.ball('glow', [0, top + 1.62, 0], 0.06, '#ff4040');
  for (const [x, z] of [
    [-2.35, 2.35],
    [2.35, 2.35],
    [-2.35, -2.35],
    [2.35, -2.35],
  ] as const) {
    b.can('gloss', [x, 0.42, z], [0.12, 0.16, 0.54], FRAME);
    b.can('glow', [x, 0.72, z], [0.13, 0.13, 0.08], x > 0 ? CYAN : PINK);
  }
  for (const index of upTo(3)) {
    const angle = (index / 3) * TAU + 0.5;
    b.box(
      'metal',
      [Math.sin(angle) * 0.95, top + 0.14, Math.cos(angle) * 0.95],
      [0.32, 0.26, 0.24],
      '#7c86a0',
      [0, angle, 0],
    );
  }
}, 0.35);
