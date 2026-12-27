import type { Point } from '../kit/coaster.ts';
import { ground } from '../kit/masonry.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import {
  anemone,
  brainCoral,
  clam,
  kelp,
  rockArch,
  seaFan,
  shoal,
  sponge,
  staghorn,
  starfish,
  turtle,
} from '../kit/reef.ts';
import { bar } from '../kit/fairground.ts';
import { pebbles, sand } from '../kit/wild.ts';

/**
 * A coral reef with an arch of rock over it. The rails are 3.6 m up, so nothing taller than 1.5 m
 * grows within 2 m of the middle, and the arch leaves 6 m clear.
 */
const ROCK: readonly [string, string] = ['#8a7f8f', '#a99aa6'];

function reef(detail: Detail): Part {
  const part = new Part();
  ground(part, [8.9, 9.9], ['#ecd8a4', '#dcc48a'], detail);
  for (const [x, z, wide, tall, deep] of [
    [-5, 4, 3.4, 0.7, 4.4],
    [5.2, -3, 3.2, 0.8, 5],
    [-5.4, -5, 2.8, 0.6, 3.6],
    [5.2, 6, 3, 0.5, 3],
  ] as const)
    sand(part, [x, 0.1, z], [wide, tall, deep], detail);
  part.add('matte', rockArch(5.9, 7.3, 1.05, ROCK, detail), { at: [0, 0, -1.2] });
  part.add('matte', rockArch(4.6, 6.6, 0.75, ROCK, detail), {
    at: [-0.4, 0, -5.2],
    turn: [0, 0.22, 0],
  });
  // Corals on the arches, where the light is best.
  const crowns: readonly [Point, number, string, string][] = [
    [[0.2, 7.75, -1.1], 1.9, '#e0567a', '#ffb0c4'],
    [[-2.6, 7.05, -1.2], 1.6, '#f08a3c', '#ffd09a'],
    [[2.7, 6.95, -1], 1.5, '#8a5cc0', '#d9b8ff'],
    [[-4.7, 5.3, -1.1], 1.4, '#e0567a', '#ffb0c4'],
  ];
  crowns.forEach(([at, high, colour, tip], index) =>
    staghorn(part, at, high, colour, tip, detail, index),
  );
  seaFan(part, [4.7, 5.5, -1], 1.8, 0.4, '#c23b6a', detail);
  seaFan(part, [1.1, 7, -5.4], 1.9, 0.1, '#f0a13c', detail);
  seaFan(part, [-2.4, 6.5, -5], 1.6, -0.3, '#a04fb0', detail);
  // The garden on both sides.
  const horns: readonly [number, number, number, string, string][] = [
    [-3.4, 6.6, 3, '#f08a3c', '#ffd09a'],
    [-6.6, 2.8, 3.8, '#e0567a', '#ffb0c4'],
    [3.6, 3.4, 3.2, '#8a5cc0', '#d9b8ff'],
    [7, 5.6, 3.4, '#f08a3c', '#ffd09a'],
    [6.6, -6.4, 4, '#e0567a', '#ffb0c4'],
    [-6.8, -7.4, 3.4, '#8a5cc0', '#d9b8ff'],
  ];
  horns.forEach(([x, z, high, colour, tip], index) =>
    staghorn(part, [x, 0.2, z], high, colour, tip, detail, index * 1.3 + 0.5),
  );
  brainCoral(part, [-4.4, 0.1, 3.9], 1.35, '#e6b85a', '#b0793a', detail);
  brainCoral(part, [4.6, 0.1, 6.6], 1.1, '#7fc08a', '#4a8a63', detail);
  brainCoral(part, [4.2, 0.1, -7.2], 1.5, '#e6b85a', '#b0793a', detail);
  brainCoral(part, [-3.6, 0.1, -8], 1.1, '#e08f9a', '#a8566a', detail);
  sponge(part, [-6.8, 0.2, 5.8], 2.1, '#8a5cc0', detail, 7);
  sponge(part, [6.4, 0.2, 2.2], 2.3, '#e0893c', detail, 7);
  sponge(part, [-4, 0.2, -3.9], 1.7, '#3fa8a0', detail, 5);
  sponge(part, [3.2, 0.2, -4.2], 1.4, '#c05a9a', detail, 5);
  seaFan(part, [-5.2, 0.2, 7.7], 2.7, 0.5, '#c23b6a', detail);
  seaFan(part, [5.6, 0.2, 8.4], 2.5, -0.4, '#a04fb0', detail);
  seaFan(part, [7.4, 0.2, -0.4], 2.8, -0.9, '#f0a13c', detail);
  const soft: readonly [number, number, number, string, string][] = [
    [-2.8, 1.9, 1.5, '#c05a9a', '#ffd0f0'],
    [2.9, 1, 1.3, '#3f9f8a', '#b8ffe0'],
    [-2.7, 8.3, 1.3, '#3f9f8a', '#b8ffe0'],
    [2.8, 8.2, 1.5, '#c05a9a', '#ffd0f0'],
    [2.6, -8.8, 1.3, '#d9793c', '#ffe3a0'],
  ];
  for (const [x, z, size, colour, tip] of soft)
    anemone(part, [x, 0.12, z], size, colour, tip, detail);
  for (const [index, [x, z, high]] of (
    [
      [-7.9, -1.6, 6.5],
      [-7.4, -2.7, 7.8],
      [-8, -3.7, 5.8],
      [7.9, -3.4, 7],
      [7.6, -4.6, 5.6],
      [-7.9, 0.6, 5],
      [7.8, 3.8, 5.4],
      [-7.2, 8.2, 4.6],
    ] as const
  ).entries())
    kelp(part, [x, 0.1, z], high, detail, index * 1.7);
  clam(part, [-3.3, 0.12, 0], 2.1, -2.3, '#ff9f8a', detail, 0.8);
  clam(part, [5.4, 0.12, 4.6], 1.6, 2.4, '#a9c8f0', detail, 0.6);
  for (const [x, z, size, colour] of [
    [-1.5, 5.4, 0.9, '#ff8f5a'],
    [1.7, 6.6, 0.8, '#e0567a'],
    [1.5, -2.6, 0.9, '#ff8f5a'],
    [-1.6, -7, 0.8, '#8a5cc0'],
  ] as const)
    starfish(part, [x, 0.2, z], size, colour, detail, [0, x * 2, 0]);
  // Two shoals, one on each side of the train, and a turtle that keeps well above it.
  const ringOf = (cx: number, cz: number, y: number, count: number): [Point, number][] =>
    Array.from({ length: count }, (_, index) => {
      const angle = (index / count) * Math.PI * 1.5 + cx;
      return [
        [
          cx + Math.cos(angle) * (1 + (index % 2) * 0.4),
          y + (index % 3) * 0.55,
          cz + Math.sin(angle) * (1.5 + (index % 2) * 0.5),
        ],
        -angle + Math.PI,
      ];
    });
  shoal(part, ringOf(-5, 6, 3.4, pick(detail, 9, 9, 6)), ['#ffb52e', '#ffffff'], 1.5, detail);
  shoal(part, ringOf(5.3, -4.6, 3.8, pick(detail, 9, 9, 6)), ['#2f7fd0', '#ffe04a'], 1.4, detail);
  bar(part, 'metal', [-2.9, 5.6, -4.7], [-3, 9.5, -4.4], 0.05, '#8fb6c2', detail);
  part.join(turtle(detail), { at: [-3, 9.7, -4.4], turn: [-0.15, 2.4, 0.2], size: 1.6 });
  pebbles(
    part,
    Array.from(
      { length: 26 },
      (_, index) =>
        [
          Math.cos(index * 2.4) * (2.4 + (index % 6) * 1),
          Math.sin(index * 2.4) * (3 + (index % 6) * 1.1),
          0.14 + (index % 4) * 0.06,
        ] as const,
    ),
    ['#b8a9b0', '#f4ead8', '#d99a8a'],
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: reef(detail) }),
  shading: 0.45,
} satisfies ModelSource;
