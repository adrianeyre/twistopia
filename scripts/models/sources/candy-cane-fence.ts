import { Brush, upTo } from '../kit/brush.ts';
import type { ModelSource } from '../kit/part.ts';
import { SWEET, gumdrop, icing, rockStick } from '../kit/sweets.ts';

const WHITE = '#fffaf5';

/** Canes in pairs that lean together to make hearts, between posts with sugared tops. */
export default {
  build: (detail) => {
    const b = new Brush(detail);
    const canes: readonly [string, string] = [SWEET.cherry, WHITE];
    for (const x of [-0.75, 0.75]) {
      rockStick(
        b.part,
        [
          [x, 0, 0],
          [x, 1.0, 0],
        ],
        0.075,
        [SWEET.pink, WHITE],
        detail,
      );
      gumdrop(b.part, [x, 0.98, 0], 0.13, x < 0 ? SWEET.mint : SWEET.lemon, detail);
    }
    b.box('matte', [0, 0.17, 0], [3, 0.11, 0.09], '#7a4526');
    if (detail === 2) {
      b.box('gloss', [0, 0.6, 0], [3, 0.09, 0.05], SWEET.cherry);
      return { static: b.part };
    }
    icing(b.part, [0, 0.225, 0.0], 3, 0.06, WHITE, detail);
    // Two hooks that face each other make each heart.
    for (const middle of [-1.25, -0.25, 0.25, 1.25])
      for (const side of [-1, 1]) {
        const at = (x: number, y: number) => [middle + side * x, y, 0] as [number, number, number];
        rockStick(
          b.part,
          [
            at(0.0, 0.2),
            at(0.05, 0.42),
            at(0.19, 0.66),
            at(0.2, 0.82),
            at(0.11, 0.89),
            at(0.02, 0.8),
          ],
          0.032,
          canes,
          detail,
        );
      }
    for (const [index, x] of upTo(4).map(
      (index) => [index, [-1.25, -0.25, 0.25, 1.25][index] as number] as const,
    ))
      b.ball(
        'gloss',
        [x, 0.62, 0],
        0.065,
        [SWEET.lemon, SWEET.mint, SWEET.sky, SWEET.pink][index] as string,
      );
    return { static: b.part };
  },
} satisfies ModelSource;
