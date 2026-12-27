import { Brush, upTo } from '../kit/brush.ts';
import type { Point } from '../kit/brush.ts';
import { pick } from '../kit/part.ts';
import type { ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { rope } from '../kit/wild.ts';

/** Ribs stand in a row and lean outwards, tied to two long bones. */
const [BONE, OLD] = ['#ece0c0', '#dccba4'];

export default {
  build: (detail) => {
    const b = new Brush(detail);
    const bone = (from: Point, to: Point, wide: number, colour = BONE) => {
      // In several lengths, so that it is not in shadow from end to end.
      const path = upTo(3).map(
        (step) =>
          from.map((each, axis) => each + ((to[axis] as number) - each) * (step / 2)) as [
            number,
            number,
            number,
          ],
      );
      b.part.add(
        'matte',
        sweep({
          path,
          rows: pick(detail, 8, 4, 2),
          sides: pick(detail, 8, 5, 4),
          radius: (along) => wide * (0.85 + 0.3 * Math.abs(along - 0.5)),
        }),
        { colour },
      );
      if (!b.isNear) return;
      // Two knuckles at each end.
      const isUpright = Math.abs(to[1] - from[1]) > Math.abs(to[0] - from[0]);
      for (const at of [from, to])
        for (const side of [-1, 1])
          b.ball(
            'matte',
            isUpright
              ? [at[0] + side * wide * 0.8, at[1], at[2]]
              : [at[0], at[1] + side * wide * 0.8, at[2]],
            wide * 1.25,
            colour,
          );
    };
    for (const x of [-0.75, 0.75]) bone([x, 0.02, 0], [x, 1.14, 0], 0.075, OLD);
    for (const y of [0.36, 0.78]) {
      bone([-0.68, y, 0], [0.68, y, 0], 0.042);
      // The bone that joins two lengths of fence: half of it is in each.
      for (const side of [-1, 1]) {
        b.rod('matte', [side * 0.82, y, 0], [side * 1.5, y, 0], 0.042, BONE);
        if (b.isNear)
          for (const knuckle of [-1, 1])
            b.ball('matte', [side * 0.84, y + knuckle * 0.034, 0], 0.052, BONE);
      }
    }
    for (const index of upTo(10)) {
      const x = -1.35 + index * 0.3;
      if (Math.abs(Math.abs(x) - 0.75) < 0.1) continue;
      const high = 0.98 + (index % 2) * 0.12;
      b.part.add(
        'matte',
        sweep({
          path: [
            [x, 0, 0.05],
            [x, high * 0.45, 0.075],
            [x, high * 0.8, 0.05],
            [x, high, -0.06],
          ],
          rows: pick(detail, 10, 5, 2),
          sides: pick(detail, 7, 4, 3),
          radius: (along) => 0.036 * (1 - along * 0.88),
        }),
        { colour: index % 3 ? BONE : OLD },
      );
    }
    if (!b.isNear) return { static: b.part };
    for (const x of [-0.75, 0.75])
      for (const y of [0.36, 0.78])
        rope(
          b.part,
          [
            [x - 0.09, y - 0.06, 0.05],
            [x, y, 0.095],
            [x + 0.09, y + 0.06, 0.05],
            [x, y, -0.09],
            [x - 0.09, y - 0.06, 0.05],
          ],
          0.017,
          detail,
          '#8a5f38',
        );
    return { static: b.part };
  },
} satisfies ModelSource;
