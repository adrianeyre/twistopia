import { HALF, TAU, upTo } from '../kit/brush.ts';
import type { Point } from '../kit/brush.ts';
import { roundCounter, shell, still } from '../kit/comforts.ts';
import { PAINT, bulb } from '../kit/fairground.ts';
import { menuBoard } from '../kit/kiosk.ts';
import { pick } from '../kit/part.ts';
import { pizzaSlice } from '../kit/snacks.ts';
import { flames, pillow } from '../kit/zones.ts';

/** A brick oven that is large enough for a cook to stand in. It serves towards +Z. */
const BRICKS = ['#b5563c', '#c4644a', '#a84c35', '#cc7355'];
const [SILL, LINTEL, HALF_GAP, TOP] = [1.04, 2.05, 0.82, 3.15];
/** Upright at first, and then a dome. */
const wide = (y: number) =>
  y < 1.55 ? 1.24 : 1.24 * Math.sqrt(Math.max(0, 1 - ((y - 1.55) / 1.62) ** 2.3));

export default still((b) => {
  const { part, detail } = b;
  b.turned(
    'matte',
    [0, 0, 0],
    [
      [1.42, 0],
      [1.42, 0.1],
      [1.37, 0.15],
      [0, 0.15],
    ],
    PAINT.concrete,
  );
  shell(b, {
    material: 'matte',
    colour: detail === 2 ? (BRICKS[0] as string) : '#d9b99a',
    lining: '#6d4030',
    radius: (y) => wide(y) - (detail === 2 ? 0 : 0.035),
    from: 0.15,
    to: TOP - 0.1,
    window: [HALF_GAP, SILL, LINTEL],
    thick: 0.14,
    rows: 26,
  });
  // Rings of bricks, which get smaller towards the top.
  const rows = pick(detail, 19, 13, 0);
  for (const row of upTo(rows)) {
    const high = (TOP - 0.28) / rows;
    const y = 0.16 + (row + 0.5) * high;
    const out = wide(y);
    const count = Math.max(6, Math.round((TAU * out) / pick(detail, 0.34, 0.5, 1)));
    const lean = Math.atan2(wide(y - 0.05) - wide(y + 0.05), 0.1);
    for (const index of upTo(count)) {
      const angle = ((index + (row % 2) / 2) / count) * TAU;
      const near = Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
      if (near < HALF_GAP + 0.1 && y > SILL - 0.05 && y < LINTEL + 0.06) continue;
      part.add('matte', pillow((TAU * out) / count - 0.022, high / Math.cos(lean) - 0.02, 0.05), {
        at: [Math.sin(angle) * out, y, Math.cos(angle) * out],
        turn: [0, angle, 0],
        size: 1,
        colour: BRICKS[(index * 3 + row * 5) % 4] as string,
        vary: 0.08,
      });
    }
  }
  // A pale stone arch frames the window.
  for (const index of upTo(pick(detail, 11, 9, 0))) {
    const count = pick(detail, 11, 9, 1);
    const angle = -HALF_GAP - 0.02 + (index / (count - 1)) * (HALF_GAP * 2 + 0.04);
    b.box(
      'matte',
      [
        Math.sin(angle) * (wide(LINTEL) + 0.02),
        LINTEL + 0.1,
        Math.cos(angle) * (wide(LINTEL) + 0.02),
      ],
      [0.21, 0.22, 0.12],
      index % 2 ? '#efe2c6' : '#e2d2b0',
      [0, angle, 0],
    );
  }
  roundCounter(part, b, { radius: 1.27, y: 1.1, half: HALF_GAP + 0.12, colour: '#9a6a3c' });
  // The fire at the back, behind a low wall, in a mouth of its own.
  b.box('matte', [0, 1.05, -0.72], [1.35, 0.14, 0.5], '#8b7a68');
  b.box('matte', [0, 1.5, -0.98], [1.3, 0.9, 0.06], '#2a1712');
  if (b.isNear) {
    flames(part, [-0.3, 1.12, -0.78], 0.24, detail);
    flames(part, [0.28, 1.12, -0.78], 0.2, detail);
    for (const x of [-0.4, 0, 0.36])
      b.can('wood', [x, 1.15, -0.62], [0.05, 0.05, 0.42], '#6b4527', [0, 0.4 + x, HALF]);
  }
  // Two whole pizzas wait on the counter, and a third is on its way out on a paddle.
  const pizza = ([x, y, z]: Point, size: number) => {
    b.can('matte', [x, y + 0.02, z], [size, size * 0.96, 0.035], '#c98a3f');
    b.can('matte', [x, y + 0.032, z], [size * 0.88, size * 0.88, 0.022], '#ffcb57');
    if (!b.isNear) return;
    for (const top of upTo(8)) {
      const [angle, out] = [top * 2.4, size * (0.2 + (top / 8) * 0.55)];
      b.can(
        'gloss',
        [x + Math.sin(angle) * out, y + 0.048, z + Math.cos(angle) * out],
        [size * 0.15, size * 0.15, 0.012],
        top % 3 === 2 ? '#4a9a3c' : '#b8332a',
        undefined,
        10,
      );
    }
  };
  pizza([-0.42, 1.12, 1.12], 0.2);
  pizza([0.06, 1.12, 1.24], 0.2);
  b.box('wood', [0.12, 1.3, -0.05], [0.42, 0.025, 0.42], '#d9b27a', [0, 0.2, 0]);
  b.rod('wood', [0.16, 1.3, 0.12], [0.42, 1.24, 1.15], 0.022, '#b98a58');
  pizza([0.12, 1.31, -0.05], 0.18);
  if (b.isNear) {
    menuBoard(part, [1.0, 1.62, 0.84], 0.9, detail);
    for (const index of upTo(6)) {
      const angle = (index - 2.5) * 0.27;
      bulb(part, [Math.sin(angle) * 1.24, LINTEL - 0.03, Math.cos(angle) * 1.24], 0.04, detail);
    }
  }
  // The chimney, and a slice that nobody could finish.
  b.box('matte', [-0.62, 3.05, -0.45], [0.36, 0.95, 0.36], BRICKS[0] as string);
  b.box('matte', [-0.62, 3.55, -0.45], [0.46, 0.1, 0.46], '#efe2c6');
  b.dome('matte', [0, 2.94, 0], [wide(2.92) + 0.03, 0.2, wide(2.92) + 0.03], BRICKS[2] as string);
  b.can('gold', [0, 3.17, 0], [0.2, 0.32, 0.1], PAINT.brass);
  part.join(pizzaSlice(detail), {
    at: [0.05, 3.55, 0.05],
    turn: [0, 0.12, 0.08],
    size: 6.2,
  });
}, 0.45);
