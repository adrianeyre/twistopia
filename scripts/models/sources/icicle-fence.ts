import { Brush, upTo } from '../kit/brush.ts';
import { icicles } from '../kit/explore-snow.ts';
import type { ModelSource } from '../kit/part.ts';

/** Dark green rails that hold up snow and icicles, with a snowflake in each gap. */
const [GREEN, SNOW, ICE] = ['#2f5d3a', '#f6fbff', '#d3efff'];

export default {
  build: (detail) => {
    const b = new Brush(detail);
    for (const x of [-0.75, 0.75]) {
      b.box('wood', [x, 0.56, 0], [0.13, 1.12, 0.13], GREEN);
      b.ball('matte', [x, 1.16, 0], [0.14, 0.1, 0.14], SNOW);
      if (b.isNear) {
        b.ball('gold', [x, 0.86, 0.085], 0.035, '#d9303c');
        for (const side of [-1, 1])
          b.ball('leaf', [x + side * 0.06, 0.88, 0.075], [0.065, 0.028, 0.014], '#3f9a50', [
            0,
            0,
            side * 0.4,
          ]);
      }
    }
    for (const y of [0.24, 0.96]) b.box('wood', [0, y, 0], [3, 0.075, 0.07], GREEN);
    // Snow lies along the top, in uneven lumps that meet at the ends.
    b.box('matte', [0, 1.015, 0], [3, 0.05, 0.12], SNOW);
    if (!b.isNear) return { static: b.part };
    for (const index of upTo(15))
      b.ball(
        'matte',
        [-1.4 + index * 0.2, 1.025, 0],
        [0.14, 0.035 + ((index * 7) % 4) * 0.009, 0.068],
        SNOW,
      );
    icicles(b.part, [-1.48, 0.93, 0.02], [-0.84, 0.93, 0.02], 8, 0.24, detail);
    icicles(b.part, [-0.66, 0.93, 0.02], [0.66, 0.93, 0.02], 15, 0.26, detail);
    icicles(b.part, [0.84, 0.93, 0.02], [1.48, 0.93, 0.02], 8, 0.24, detail);
    const flake = (x: number, size: number, arms: readonly number[]) => {
      for (const arm of arms) {
        const angle = (arm / 6) * Math.PI * 2;
        const [dx, dy] = [Math.sin(angle), Math.cos(angle)];
        const at = (out: number, side = 0) =>
          [x + (dx * out + dy * side) * size, 0.5 + (dy * out - dx * side) * size, 0] as const;
        b.rod('gloss', at(0), at(1), 0.013, ICE);
        for (const side of [-1, 1])
          for (const out of [0.45, 0.7])
            b.rod('gloss', at(out), at(out + 0.24, side * 0.22), 0.009, ICE);
      }
      b.ball('gloss', [x, 0.5, 0], 0.03, ICE);
    };
    flake(0, 0.22, upTo(6));
    // Half of one at each end: the next fence along holds the other half.
    flake(-1.5, 0.22, [0, 1, 2, 3]);
    flake(1.5, 0.22, [3, 4, 5, 6]);
    for (const x of [-0.75, 0.75]) b.ball('matte', [x, 0.02, 0], [0.24, 0.09, 0.17], SNOW);
    return { static: b.part };
  },
} satisfies ModelSource;
