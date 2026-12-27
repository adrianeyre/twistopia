import { PAINT, lathe } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';

const POSTS = [-0.75, 0.75];

/** Ropes hang between posts 1.5 m apart, so they are lowest, and level, where fences join. */
const sag = (x: number, drop: number) => {
  const fromPost = Math.abs(Math.abs(x) - 0.75) / 0.75;
  return -drop * (1 - (1 - fromPost) ** 2);
};

function rope(part: Part, height: number, drop: number, detail: Detail): void {
  const count = pick(detail, 48, 24, 8);
  const path = Array.from({ length: count + 1 }, (_, index) => {
    const x = -1.5 + (index / count) * 3;
    return [x, height + sag(x, drop), 0] as const;
  });
  // Six sides that twist, every other one raised, make three strands wound together.
  part.add(
    'cloth',
    sweep({
      path,
      rows: pick(detail, 100, 30, 8),
      sides: pick(detail, 6, 4, 3),
      twist: detail === 0 ? 12 : 0,
      radius: (_, side) => (detail > 0 ? 0.03 : side % 2 ? 0.024 : 0.034),
    }),
    { colour: '#cda96f' },
  );
}

function fence(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 16, 8, 5);
  for (const x of POSTS) {
    part.add(
      'wood',
      lathe(
        detail === 2
          ? [
              [0.068, 0],
              [0.058, 0.8],
              [0.066, 0.88],
              [0, 0.95],
            ]
          : [
              [0.074, 0],
              [0.074, 0.17],
              [0.062, 0.19],
              [0.072, 0.215],
              [0.056, 0.245],
              [0.05, 0.3],
              [0.06, 0.42],
              [0.06, 0.52],
              [0.052, 0.62],
              [0.07, 0.645],
              [0.07, 0.775],
              [0.05, 0.795],
              [0.042, 0.815],
              [0.066, 0.85],
              [0.07, 0.885],
              [0.056, 0.925],
              [0.028, 0.946],
              [0, 0.95],
            ],
        sides,
      ),
      { at: [x, 0, 0], colour: PAINT.oak, vary: 0.05 },
    );
    if (detail === 2) continue;
    // Brass eyes where the ropes pass through.
    for (const y of [0.71, 0.42]) {
      const out = y > 0.6 ? 0.07 : 0.06;
      for (const side of [-1, 1]) {
        part.add(
          'gold',
          lathe(
            [
              [0.052, 0],
              [0.052, 0.01],
              [0.034, 0.018],
            ],
            pick(detail, 14, 7, 0),
          ),
          {
            at: [x + side * (out - 0.006), y, 0],
            turn: [0, 0, (-side * Math.PI) / 2],
            colour: PAINT.brass,
          },
        );
      }
    }
  }
  rope(part, 0.71, 0.15, detail);
  rope(part, 0.42, 0.13, detail);
  return part;
}

export default {
  build: (detail) => ({ static: fence(detail) }),
  shading: 0.55,
} satisfies ModelSource;
