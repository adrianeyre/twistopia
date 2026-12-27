import type { Point } from '../kit/coaster.ts';
import { bar, sheet } from '../kit/fairground.ts';
import { FALCON, FALCON_ENDS, FALCON_PLUMES } from '../kit/falconry.ts';
import { birdOfPrey } from '../kit/hanging.ts';
import { bush, tree, tufts } from '../kit/landscape.ts';
import { ground, rubble } from '../kit/masonry.ts';
import { nest } from '../kit/moonlight.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sculpt } from '../kit/sculpt.ts';
import type { Form } from '../kit/sculpt.ts';
import { lumps } from '../kit/wild.ts';

/**
 * A narrow canyon between two red cliffs. The rails are 4 m up, and the walls stay 2.4 m away from
 * the middle as far as 6 m up. Above that they lean in, and a bridge of rock joins them.
 */
const BANDS = ['#b0593a', '#c9774a', '#d99663', '#a34e35', '#c0683f'];
const TOP: Record<-1 | 1, number> = { [-1]: 16.2, [1]: 12.4 };

/** The way through winds a little, but never comes closer than this. */
const inner = (side: number, y: number, z: number): number => {
  const ledge =
    0.42 * Math.max(-0.4, Math.sin(y * 1.35 + side)) + 0.16 * Math.sin(y * 3.9 + z * 0.3);
  const lean = y > 6.4 ? -Math.min(0.9, (y - 6.4) * 0.22) : 0.35 * Math.max(0, 1 - y / 2);
  return 3.35 + ledge + lean + 0.45 * Math.sin(z * 0.5 + side * 1.4);
};

const cliff =
  (side: -1 | 1): Form =>
  (x, y, z) => {
    const out = x * side;
    const top =
      TOP[side] -
      2.6 * (Math.abs(z) / 12.5) ** 3 +
      0.9 * Math.sin(z * 0.8 + side) -
      (out > 5.5 ? (out - 5.5) * 0.9 : 0);
    const outside =
      7.35 - 0.13 * y + 0.32 * Math.sin(y * 1.35 + 1) + 0.4 * Math.sin(z * 0.75 + side * 2);
    const end = 12.1 - 0.17 * y + 0.35 * Math.sin(y * 1.35 + 2);
    const wall = Math.max(inner(side, y, z) - out, out - outside, Math.abs(z) - end, y - top);
    return wall * 0.72 + lumps(x, y * 0.5, z, 1.1) * 0.16;
  };

/** A natural bridge, high above the train. */
const bridge: Form = (x, y, z) => {
  const middle = 10.1 + 0.8 * Math.cos(x * 0.42);
  return (
    (Math.hypot((y - middle) * 1.15, z + 3.2 + Math.sin(x) * 0.3) - 1.25 - Math.abs(x) * 0.12) *
      0.75 +
    lumps(x, y, z, 0.8) * 0.12
  );
};

/** How high the rock is at a place, looking down from the sky. */
const topAt = (x: number, z: number): number => {
  const rock = cliff(x < 0 ? -1 : 1);
  for (let y = 18; y > 0; y -= 0.05)
    if (rock(x, y, z) < 0 || (Math.abs(x) < 5 && bridge(x, y, z) < 0)) return y;
  return 0.1;
};

function cliffs(detail: Detail): Part {
  const part = new Part();
  ground(part, [7.8, 12.8], ['#c9976a', '#b98358'], detail);
  const paint = (x: number, y: number, z: number) =>
    BANDS[
      Math.floor(Math.max(0, y * 0.95 + 0.35 * lumps(x, 0, z, 2) + 5)) % BANDS.length
    ] as string;
  const cell = pick(detail, 0.42, 0.66, 1.5);
  const left = cliff(-1);
  const right = cliff(1);
  part.add(
    'matte',
    sculpt(
      (x, y, z) => Math.min(left(x, y, z), Math.abs(x) < 5 ? bridge(x, y, z) : 9),
      [-7.95, -0.5, -12.9],
      [detail === 2 ? 0.7 : 0.4, 18, 12.9],
      cell,
      paint,
    ),
  );
  part.add(
    'matte',
    sculpt(
      (x, y, z) => Math.min(right(x, y, z), Math.abs(x) < 5 ? bridge(x, y, z) : 9),
      [detail === 2 ? -0.7 : -0.4, -0.5, -12.9],
      [7.95, 15, 12.9],
      cell,
      paint,
    ),
  );
  // A thin fall of water down the taller side, into a pool.
  part.add(
    'water',
    sheet(
      pick(detail, 6, 3, 2),
      pick(detail, 20, 10, 4),
      (u, v): Point => {
        const y = 15.2 - v * 15;
        const z = 4.6 + (u - 0.5) * (1.1 + v * 0.7);
        return [-inner(-1, Math.max(0.4, y), 4.6) + 0.26 + (v < 0.05 ? -0.9 : 0), y, z];
      },
      true,
    ),
    { colour: '#8fd0de' },
  );
  // Nests on the ledges, with their owners at home.
  const bird = { head: FALCON, plumes: FALCON_PLUMES, ends: FALCON_ENDS, legs: '#e8b23a' };
  const homes = [
    [-5, -1.5, 1.1, 0.6],
    [4.9, 3.5, 1, 2.6],
    [0, -3.2, 0.9, 3.3],
    [4.9, -8, 0.9, -1],
  ] as const;
  homes.forEach(([x, z, size, turn], index) => {
    const y = topAt(x, z) - 0.12;
    nest(part, [x, y, z], size, detail);
    part.join(birdOfPrey(bird, detail === 0 ? (index === 1 ? 0 : 1) : 2), {
      at: [x, y + size * 1.55, z],
      turn: [0.28, turn, 0],
      size: size * 1.15,
    });
  });
  for (const [x, z, high] of [
    [-5.4, 6.4, 3],
    [-4.9, -7.4, 2.6],
    [5.4, -2.6, 3.2],
    [5, 8.4, 2.6],
  ] as const)
    tree(part, 'pine', [x, topAt(x, z) - 0.25, z], high, detail);
  for (const [x, z, size] of [
    [-4.6, 1.6, 0.9],
    [4.8, 0.6, 0.9],
    [-2.6, -12.3, 0.7],
    [1.4, -3, 0.6],
  ] as const)
    bush(part, [x, topAt(x, z), z], size, detail, ['#7f9a4a', '#93ad58', '#6d8840']);
  // An old rope ladder up to one of the nests.
  if (detail < 2) {
    const at = (up: number): Point => [inner(1, 2 + up * 8, 3.5) - 0.12, 0.4 + up * 9.6, 3.4];
    for (let rung = 0; rung < 18; rung++) {
      const [a, b] = [at(rung / 18), at((rung + 1) / 18)];
      for (const side of [-0.28, 0.28])
        bar(
          part,
          'wood',
          [a[0] - 0.55, a[1], a[2] + side],
          [b[0] - 0.55, b[1], b[2] + side],
          0.025,
          '#c9ab72',
          1,
        );
      bar(
        part,
        'wood',
        [a[0] - 0.55, a[1], a[2] - 0.32],
        [a[0] - 0.55, a[1], a[2] + 0.32],
        0.035,
        '#7a5233',
        1,
      );
    }
  }
  rubble(
    part,
    [
      [2.9, 8.6, 0.7],
      [-3, 9.6, 0.8],
      [2.6, -6.4, 0.8],
      [-2.7, -8.4, 0.9],
      [-2.6, 1.4, 0.7],
      [2.7, 0.4, 0.6],
      [-3.6, 12.1, 0.8],
      [-3.3, -12.2, 1],
    ],
    BANDS,
    detail,
  );
  tufts(
    part,
    Array.from(
      { length: 26 },
      (_, index) =>
        [(index % 2 ? 1 : -1) * (1.9 + (index % 5) * 0.2), 0.12, -12 + index * 0.95] as const,
    ),
    detail,
    ['#a8a058', '#b9b066', '#93904c'],
  );
  return part;
}

export default {
  build: (detail) => ({ static: cliffs(detail) }),
  shading: 0.5,
} satisfies ModelSource;
