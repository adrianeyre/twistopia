import { Brush, upTo } from '../kit/brush.ts';
import type { ModelSource } from '../kit/part.ts';
import { cartWheel } from '../kit/zones.ts';
import { rope } from '../kit/wild.ts';

/** Split rails, with half a wagon wheel sunk in the ground between the posts. */
const [WOOD, DARK] = ['#9a7146', '#6f4d2d'];

export default {
  build: (detail) => {
    const b = new Brush(detail);
    for (const x of [-0.75, 0.75]) {
      b.can('wood', [x, 0.58, 0], [0.075, 0.095, 1.16], DARK, [0, x, 0.02], detail === 0 ? 8 : 5);
      b.cone('wood', [x, 1.2, 0], [0.078, 0.09], WOOD);
      if (b.isNear)
        for (const y of [0.42, 0.93])
          rope(
            b.part,
            [
              [x - 0.1, y - 0.05, 0.05],
              [x, y, 0.105],
              [x + 0.1, y + 0.05, 0.05],
              [x, y, -0.105],
              [x - 0.1, y - 0.05, 0.05],
            ],
            0.016,
            detail,
          );
    }
    // The rails run on past the ends. Each is a little crooked, but meets the next one.
    for (const [y, sag] of [
      [0.42, 0.03],
      [0.93, -0.035],
    ] as const)
      b.hose(
        'wood',
        [
          [-1.5, y, 0],
          [-0.75, y - sag, 0.012],
          [0, y + sag, -0.012],
          [0.75, y - sag * 0.6, 0.012],
          [1.5, y, 0],
        ],
        0.062,
        WOOD,
      );
    if (detail === 2) return { static: b.part };
    cartWheel(b.part, [0, 0.28, 0.1], 0.5, detail);
    for (const [index, x] of upTo(6).map((index) => [index, -1.3 + index * 0.52] as const)) {
      if (Math.abs(x) < 0.5) continue;
      for (const lean of [-0.3, 0, 0.35])
        b.part.add('leaf', b.gemCone(0.018, 0.2, 3), {
          at: [x + lean * 0.1, 0.09, 0.07 - (index % 2) * 0.14],
          turn: [0, index, -lean],
          colour: '#a8a457',
        });
    }
    return { static: b.part };
  },
} satisfies ModelSource;
