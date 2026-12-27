import { SphereGeometry } from 'three';
import { PAINT, lathe, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { rope } from '../kit/wild.ts';

/** Ten turned posts for each length, so that the rhythm carries on into the next one. */
const COUNT = 12;
const PITCH = 3 / COUNT;
const POSTS = [2.5, 8.5];
const [OAK, DARK] = ['#8a5530', '#4c2f1c'];

function fence(detail: Detail): Part {
  const part = new Part();
  part.add('wood', rounded([3, 0.085, 0.19], 0.03, detail), { at: [0, 0.98, 0], colour: OAK });
  part.box('wood', [3, 0.05, 0.12], { at: [0, 0.915, 0], colour: DARK }, 0.75);
  part.box('wood', [3, 0.1, 0.16], { at: [0, 0.07, 0], colour: DARK }, 0.75);
  part.box('gold', [3, 0.018, 0.13], { at: [0, 0.88, 0], colour: PAINT.brass }, 1.5);
  const spindle = lathe(
    detail === 2
      ? [
          [0.03, 0.1],
          [0.055, 0.34],
          [0.03, 0.9],
        ]
      : [
          [0.045, 0.12],
          [0.045, 0.17],
          [0.024, 0.2],
          [0.05, 0.29],
          [0.058, 0.36],
          [0.046, 0.46],
          [0.026, 0.62],
          [0.022, 0.72],
          [0.04, 0.755],
          [0.024, 0.79],
          [0.045, 0.83],
          [0.045, 0.9],
        ],
    pick(detail, 12, 7, 4),
  );
  for (let index = 0; index < COUNT; index++) {
    const x = -1.5 + (index + 0.5) * PITCH;
    if (POSTS.some((post) => Math.abs(post - index) < 0.6)) continue;
    part.add('wood', spindle, { at: [x, 0, 0], colour: '#a86a3a', vary: 0.08 });
  }
  for (const post of POSTS) {
    const x = -1.5 + (post + 0.5) * PITCH;
    part.add('wood', rounded([0.15, 1.08, 0.15], 0.025, detail), { at: [x, 0.54, 0], colour: OAK });
    part.add('gold', rounded([0.18, 0.04, 0.18], 0.012, detail), {
      at: [x, 1.09, 0],
      colour: PAINT.brass,
    });
    part.add('gold', new SphereGeometry(0.062, pick(detail, 16, 8, 5), pick(detail, 10, 6, 4)), {
      at: [x, 1.15, 0],
      colour: PAINT.brass,
    });
    if (detail === 2) continue;
    // Rope tied round each post holds up the swag in between.
    for (const y of [0.74, 0.77, 0.8]) {
      rope(
        part,
        [0, 1, 2, 3, 4, 5, 6, 7, 8].map((step) => {
          const angle = (step / 8) * Math.PI * 2;
          return [x + Math.sin(angle) * 0.1, y, Math.cos(angle) * 0.1] as const;
        }),
        0.017,
        detail === 0 ? 1 : 2,
      );
    }
  }
  if (detail === 2) return part;
  const swag = (from: number, to: number) =>
    rope(
      part,
      [0, 0.17, 0.33, 0.5, 0.67, 0.83, 1].map((share) => [
        from + (to - from) * share,
        0.79 - Math.sin(share * Math.PI) * 0.2,
        0.1,
      ]),
      0.021,
      detail,
    );
  const [left, right] = POSTS.map((post) => -1.5 + (post + 0.5) * PITCH) as [number, number];
  swag(left, right);
  // Half of the swag that joins this length to the next.
  for (const side of [-1, 1]) {
    const near = side < 0 ? left : right;
    rope(
      part,
      [0, 0.25, 0.5, 0.75, 1].map((share) => [
        near + (side * 1.5 - near) * share,
        0.79 - Math.sin((share * Math.PI) / 2) * 0.2,
        0.1,
      ]),
      0.021,
      detail,
    );
  }
  return part;
}

export default {
  build: (detail) => ({ static: fence(detail) }),
  shading: 0.4,
} satisfies ModelSource;
