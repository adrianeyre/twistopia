import { rounded } from '../kit/fairground.ts';
import { soft } from '../kit/buildings.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { scattered } from '../kit/shows.ts';
import { tufts } from '../kit/wild.ts';
import { STONE, shield } from '../kit/zones.ts';

/** A low wall whose stones and battlements carry on into the next length. */
const ROWS = 3;
const ROW = 0.24;
const MERLONS = 4;

function wall(detail: Detail): Part {
  const part = new Part();
  const top = 0.06 + ROWS * ROW;
  part.box('matte', [3, top, pick(detail, 0.24, 0.24, 0.3)], {
    at: [0, top / 2, 0],
    colour: detail === 2 ? STONE[1] : '#8b8374',
  });
  if (detail < 2)
    for (let row = 0; row < ROWS; row++) {
      // Every other row starts half a stone later, with half stones at the ends.
      const shift = row % 2;
      const stones = 6;
      for (let index = 0; index < stones + shift; index++) {
        const [from, to] = [index - shift / 2, index + 1 - shift / 2].map(
          (place) => (Math.min(stones, Math.max(0, place)) / stones) * 3 - 1.5,
        ) as [number, number];
        const tone = Math.floor(scattered(row * 9 + index) * STONE.length);
        part.add(
          'matte',
          soft(
            [to - from - 0.022, ROW - 0.022, 0.3 + scattered(index + row * 5) * 0.03],
            0.035,
            detail,
          ),
          {
            at: [(from + to) / 2, 0.06 + (row + 0.5) * ROW, 0],
            colour: STONE[tone] as string,
            vary: 0.07,
          },
        );
      }
    }
  part.add('matte', soft([3, 0.08, 0.38], 0.025, detail), { at: [0, 0.04, 0], colour: '#8f8776' });
  part.add('matte', soft([3, 0.07, 0.38], 0.025, detail), {
    at: [0, top + 0.03, 0],
    colour: '#c2b9a5',
  });
  for (let index = 0; index < MERLONS; index++) {
    const x = ((index + 0.5) / MERLONS) * 3 - 1.5;
    part.add('matte', soft([0.42, 0.26, 0.31], 0.035, detail), {
      at: [x, top + 0.19, 0],
      colour: STONE[index % STONE.length] as string,
      vary: 0.05,
    });
    part.add('matte', rounded([0.47, 0.06, 0.36], 0.02, detail), {
      at: [x, top + 0.34, 0],
      colour: '#c2b9a5',
    });
  }
  for (const [x, colours] of [
    [-0.75, ['#b3242a', '#f0c14b']],
    [0.75, ['#23539c', '#f2f0e6']],
  ] as const)
    for (const side of [-1, 1])
      shield(part, [x, 0.5, side * 0.165], 0.4, [...colours], detail, [
        0,
        side < 0 ? Math.PI : 0,
        0,
      ]);
  tufts(
    part,
    [
      [-1.2, 0, 0.2],
      [-0.2, 0, -0.21],
      [0.28, 0, 0.21],
      [1.25, 0, -0.2],
    ],
    detail,
    { tall: 0.2, each: 7 },
  );
  return part;
}

export default {
  build: (detail) => ({ static: wall(detail) }),
  shading: 0.4,
} satisfies ModelSource;
