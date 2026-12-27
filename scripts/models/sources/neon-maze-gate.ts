import { block } from '../kit/coaster.ts';
import { rounded } from '../kit/fairground.ts';
import { rough } from '../kit/indoor.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [INK, PINK, CYAN, LEMON, LIME] = ['#15102a', '#ff3fcf', '#2ee9ff', '#f5f04a', '#7dff5a'];
const LIGHTS = [PINK, CYAN, LEMON, LIME] as const;

/** Creatures of the maze, in square dots. An `o` is an eye. */
const CREATURES: readonly (readonly string[])[] = [
  ['#..##..#', '.######.', '##o##o##', '########', '.#.##.#.', '#.#..#.#'],
  ['..####..', '.######.', '#o####o#', '########', '##.##.##', '#..##..#'],
  ['#......#', '##.##.##', '########', '#oo##oo#', '.######.', '..#..#..'],
];

/** Four square frames, each made of blocks of light, with creatures of the maze on both sides. */
function gate(detail: Detail): Part {
  const part = new Part();
  const frames: readonly (readonly [number, number, number, string])[] = [
    [3.0, 6.3, 3.4, PINK],
    [2.6, 5.7, 1.2, CYAN],
    [2.6, 5.7, -1.2, LEMON],
    [3.0, 6.3, -3.4, LIME],
  ];
  for (const [half, top, z, colour] of frames) {
    for (const side of [-1, 1]) {
      part.add('gloss', rounded([0.62, top, 0.7], 0.04, detail), {
        at: [side * (half + 0.3), top / 2, z],
        colour: INK,
      });
      for (const face of [-1, 1]) {
        block(
          part,
          'glow',
          [0.13, top - 0.2, 0.05],
          [side * (half + 0.08), top / 2, z + face * 0.36],
          colour,
          detail,
        );
        block(
          part,
          'glow',
          [0.05, top - 0.2, 0.05],
          [side * (half + 0.5), top / 2, z + face * 0.36],
          colour,
          detail,
        );
      }
    }
    part.add('gloss', rounded([half * 2 + 1.2, 0.62, 0.7], 0.04, detail), {
      at: [0, top - 0.05, z],
      colour: INK,
    });
    for (const face of [-1, 1]) {
      block(part, 'glow', [half * 2, 0.13, 0.05], [0, top - 0.28, z + face * 0.36], colour, detail);
      block(
        part,
        'glow',
        [half * 2 + 1.1, 0.05, 0.05],
        [0, top + 0.18, z + face * 0.36],
        colour,
        detail,
      );
    }
    // Steps of blocks on the corners.
    for (const side of [-1, 1]) {
      for (const [x, y, size] of [
        [half + 0.2, top + 0.5, 0.6],
        [half - 0.5, top + 0.44, 0.46],
        [half - 1.05, top + 0.38, 0.32],
      ] as const) {
        part.add('gloss', rounded([size, size, 0.6], 0.03, detail), {
          at: [side * x, y, z],
          colour: INK,
        });
        for (const face of [-1, 1])
          block(
            part,
            'glow',
            [size * 0.5, size * 0.5, 0.05],
            [side * x, y, z + face * 0.31],
            colour,
            detail,
          );
      }
    }
  }
  // Lines of light run from frame to frame along the floor and the top.
  for (const side of [-1, 1]) {
    for (const [y, colour] of [
      [0.12, CYAN],
      [2.2, PINK],
      [4.3, LEMON],
    ] as const)
      block(part, 'glow', [0.07, 0.07, 6.8], [side * 3.45, y, 0], colour, detail);
    block(part, 'gloss', [1.0, 0.1, 7.6], [side * 3.4, 0.03, 0], INK, detail);
  }
  // Creatures hang over the train at both ends, and stand between the frames.

  const draw = (
    rows: readonly string[],
    [x, y, z]: readonly [number, number, number],
    size: number,
    colour: string,
    turn: number,
  ) => {
    const creature = new Part();
    rows.forEach((row, line) => {
      if (detail === 2) {
        if (line % 2 === 0)
          block(
            creature,
            'glow',
            [size * 6.4, size * 1.9, size * 1.4],
            [0, (2.5 - line) * size - size / 2, 0],
            colour,
            detail,
          );
        return;
      }
      [...row].forEach((each, column) => {
        if (each === '.') return;
        const at = [(column - 3.5) * size, (2.5 - line) * size, 0] as const;
        if (each === 'o') {
          block(creature, 'gloss', [size * 0.96, size * 0.96, size], at, INK, detail);
          for (const face of [-1, 1])
            block(
              creature,
              'bulb',
              [size * 0.5, size * 0.5, size * 0.2],
              [at[0], at[1], face * size * 0.55],
              '#ffffff',
              detail,
            );
          return;
        }
        creature.add('glow', rounded([size * 0.94, size * 0.94, size * 1.5], size * 0.08, 1), {
          at,
          colour,
        });
      });
    });
    part.join(creature, { at: [x, y, z], turn: [0, turn, 0] });
  };
  draw(CREATURES[0] as readonly string[], [0, 7.3, 3.4], 0.27, PINK, 0);
  draw(CREATURES[1] as readonly string[], [0, 7.3, -3.4], 0.27, LIME, 0);
  for (const side of [-1, 1]) {
    draw(
      CREATURES[2] as readonly string[],
      [side * 3.75, 3.2, 2.3],
      0.17,
      LEMON,
      (side * Math.PI) / 2,
    );
    draw(
      CREATURES[0] as readonly string[],
      [side * 3.75, 3.2, 0],
      0.17,
      side > 0 ? CYAN : PINK,
      (side * Math.PI) / 2,
    );
    draw(
      CREATURES[1] as readonly string[],
      [side * 3.75, 3.2, -2.3],
      0.17,
      CYAN,
      (side * Math.PI) / 2,
    );
  }
  // Loose dots of light float round it all.
  for (let dot = 0; dot < pick(detail, 40, 22, 0); dot++) {
    const size = 0.09 + rough(dot, 1) * 0.12;
    const side = dot % 2 ? 1 : -1;
    block(
      part,
      'glow',
      [size, size, size],
      [side * (2.9 + rough(dot, 2) * 1.35), 0.6 + rough(dot, 3) * 6.6, (rough(dot, 4) - 0.5) * 7.4],
      LIGHTS[dot % 4] as string,
      detail,
    );
  }
  return part;
}

export default {
  build: (detail) => ({ static: gate(detail) }),
  shading: 0.3,
} satisfies ModelSource;
