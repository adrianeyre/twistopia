import { HALF, upTo } from '../kit/brush.ts';
import type { Point } from '../kit/brush.ts';
import { still } from '../kit/comforts.ts';
import { PAINT, bulb, sheet } from '../kit/fairground.ts';
import { pick, random } from '../kit/part.ts';
import { kernel, popcorn } from '../kit/snacks.ts';

/** A box of popcorn with a hatch in its front. It serves towards +Z. */
const [RED, WHITE] = ['#d2322c', PAINT.white];
const [FOOT, MOUTH, HIGH, LOW] = [0.98, 1.26, 3.0, 0.14];
/** The bottom and the top of the hatch. */
const [SILL, LINTEL] = [1.04, 2.12];
const half = (y: number) => FOOT + (MOUTH - FOOT) * ((y - LOW) / (HIGH - LOW));

export default still((b) => {
  const { part, detail } = b;
  b.box('matte', [0, 0.07, 0], [2.6, 0.14, 2.6], PAINT.concrete);
  const stripes = 7;
  for (const side of upTo(4)) {
    const angle = side * HALF;
    const wall = (
      from: number,
      to: number,
      low: number,
      high: number,
      colour: string,
      isTop = false,
    ) => {
      for (const inset of [0, 0.07])
        part.add(
          'gloss',
          sheet(
            isTop ? pick(detail, 6, 3, 1) : 1,
            2,
            (u, v): Point => {
              const y = low + (high + (isTop ? 0.2 * Math.sin(u * Math.PI) : 0) - low) * v;
              const [x, z] = [(from + (to - from) * u) * half(y), half(y) - inset];
              return [
                x * Math.cos(angle) + z * Math.sin(angle),
                y,
                z * Math.cos(angle) - x * Math.sin(angle),
              ];
            },
            inset > 0,
          ),
          { colour: inset > 0 ? '#f0d9c0' : colour },
        );
    };
    for (const stripe of upTo(stripes)) {
      const [from, to] = [(stripe / stripes) * 2 - 1, ((stripe + 1) / stripes) * 2 - 1];
      const colour = stripe % 2 ? WHITE : RED;
      // The hatch takes the middle five stripes out of the front.
      if (side === 0 && stripe > 0 && stripe < 6) {
        wall(from, to, LOW, SILL, colour);
        wall(from, to, LINTEL, HIGH, colour, true);
      } else wall(from, to, LOW, HIGH, colour, true);
    }
  }
  b.box('gloss', [0, 2.96, 0], [2.3, 0.06, 2.3], '#f0d48a');
  // The frame of the hatch, its counter, and a small striped blind.
  const front = half(1.1);
  b.box('wood', [0, 1.07, front + 0.02], [1.9, 0.07, 0.5], PAINT.oak);
  b.box('gold', [0, LINTEL + 0.02, half(LINTEL) + 0.02], [1.76, 0.08, 0.08], PAINT.gold);
  for (const side of [-1, 1])
    b.box(
      'gold',
      [side * 0.86, 1.6, half(1.6) + 0.015],
      [0.07, 1.06, 0.07],
      PAINT.gold,
      [-0.1, 0, 0],
    );
  if (b.isNear)
    for (const index of upTo(8))
      bulb(part, [-0.77 + index * 0.22, LINTEL + 0.02, half(LINTEL) + 0.08], 0.036, detail);
  // A machine with glass sides, full of popcorn, and a kettle that tips over.
  b.box('gloss', [-0.12, 1.2, 0.2], [0.98, 0.2, 0.62], RED);
  b.box('gloss', [-0.12, 2.02, 0.2], [1.02, 0.12, 0.66], RED);
  b.box('matte', [-0.12, 1.62, -0.1], [0.94, 0.7, 0.03], '#ffe9b0');
  if (b.isNear) {
    for (const x of [-0.6, 0.36])
      for (const z of [-0.09, 0.49]) b.box('gold', [x, 1.62, z], [0.045, 0.72, 0.045], PAINT.brass);
    b.can('metal', [-0.12, 1.78, 0.2], [0.17, 0.14, 0.18], '#c9d0d4', [0, 0, 0.45]);
    b.rod('metal', [-0.12, 1.88, 0.2], [-0.12, 1.98, 0.2], 0.02, '#8f999f');
    for (const index of upTo(pick(detail, 60, 40, 0))) {
      const [x, z] = [(random() - 0.5) * 0.86, (random() - 0.5) * 0.5];
      kernel(
        b,
        [x - 0.12, 1.33 + random() * 0.13 * (1.4 - Math.abs(x)), 0.2 + z],
        0.052,
        index % 3 ? '#fff4d2' : '#ffe6a3',
      );
    }
    // Boxes to take away, filled and empty.
    for (const [x, z, size] of [
      [0.58, 1.12, 2.3],
      [0.76, 1.02, 2.1],
      [-0.72, 1.12, 2.3],
    ] as const)
      part.join(popcorn(x > 0.7 ? 1 : detail), { at: [x, 1.1 + 0.072 * size, z], size });
  }
  // The heap on top, piled up in the middle.
  b.dome('matte', [0, 2.94, 0], [1.16, 0.82, 1.16], '#f0d48a');
  for (const index of upTo(pick(detail, 170, 110, 26))) {
    const count = pick(detail, 170, 110, 26);
    const angle = index * 2.4;
    const out = Math.sqrt((index + 0.4) / count) * 1.16;
    const y = 2.96 + 0.86 * Math.sqrt(Math.max(0, 1 - (out / 1.22) ** 2)) + (random() - 0.5) * 0.1;
    const at: Point = [Math.sin(angle) * out, y, Math.cos(angle) * out];
    if (detail === 2) b.ball('matte', at, 0.26, index % 3 ? '#fff1c8' : '#ffe19a');
    else kernel(b, at, 0.16, index % 3 ? '#fff4d2' : '#ffe6a3');
  }
  // Two pieces that jumped out.
  if (b.isNear)
    for (const [x, z] of [
      [1.12, 1.14],
      [-1.05, 1.2],
      [1.2, 0.7],
    ] as const)
      kernel(b, [x, 0.2, z], 0.08, '#fff4d2');
}, 0.45);
