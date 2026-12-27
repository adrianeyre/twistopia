import { CylinderGeometry, SphereGeometry } from 'three';
import { block } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { PAINT, rounded } from '../kit/fairground.ts';
import { rough } from '../kit/indoor.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { lettering } from '../kit/round.ts';

const [INK, SLATE, PURPLE, PINK, CYAN, LEMON, LIME] = [
  '#15102a',
  '#2b2150',
  '#6a3fd0',
  '#ff3fcf',
  '#2ee9ff',
  '#f5f04a',
  '#7dff5a',
];
const LIGHTS = [PINK, CYAN, LEMON, LIME] as const;

/** The maze on the screen. `#` is a wall, `o` the light that a train leaves behind,
 * `T` the train, `X` a hazard and `E` the way out. */
const MAZE = [
  '#################',
  '#       #   ooo #',
  '# ### # # # o#o##',
  '# #   #   # o#o #',
  '# # #######oo#o #',
  '#   #  X  #o# oE#',
  '### # ### #o### #',
  '#ooooo# # ooooo #',
  '#o###o# ### ##o##',
  '#o#  ooooT# ooo #',
  '#o# ### # # o## #',
  '#o  #   #   #X  #',
  '#################',
];

/** An arcade machine as tall as a house, ready for the next player. It faces +Z here. */
function machine(detail: Detail): Part {
  const part = new Part();
  const LEAN = -0.13;
  // Two side panels cut to the well-known shape, in steps, so that they look like pixels.
  const steps: readonly (readonly [number, number, number, number])[] = [
    [-2.2, 1.6, -2, 1.55],
    [1.6, 2.35, -2, 2.35],
    [2.35, 3.0, -2, 1.9],
    [3.0, 6.2, -2, 0.75],
    [6.2, 7.9, -2, 1.75],
  ];
  for (const [from, to, back, front] of steps) {
    part.add('gloss', rounded([5.2, to - from, front - back], 0.05, detail), {
      at: [0, (from + to) / 2, (front + back) / 2],
      colour: INK,
    });
    for (const side of [-1, 1]) {
      part.add('gloss', rounded([0.34, to - from + 0.02, front - back + 0.32], 0.05, detail), {
        at: [side * 2.72, (from + to) / 2, (front + back) / 2 + 0.05],
        colour: PURPLE,
      });
      // Light round the edge of the shape.
      block(
        part,
        'glow',
        [0.12, to - from, 0.09],
        [side * 2.72, (from + to) / 2, front + 0.24],
        PINK,
        detail,
      );
    }
  }
  for (const side of [-1, 1]) {
    for (const [y, from, to] of [
      [1.6, 1.55, 2.35],
      [2.35, 1.9, 2.35],
      [3.0, 0.75, 1.9],
      [6.2, 0.75, 1.75],
      [7.93, -2, 1.75],
    ] as const) {
      block(
        part,
        'glow',
        [0.12, 0.09, to - from + 0.1],
        [side * 2.72, y, (from + to) / 2 + 0.24],
        PINK,
        detail,
      );
    }
    // A zigzag of coloured blocks down each side.
    if (detail < 2) {
      for (let row = 0; row < 26; row++) {
        const across = Math.abs((row % 8) - 4) - 2;
        for (let band = 0; band < 3; band++) {
          block(
            part,
            'glow',
            [0.05, 0.24, 0.26],
            [side * 2.91, 0.35 + row * 0.28, -0.75 + across * 0.26 - band * 0.34],
            [CYAN, LEMON, PINK][band] as string,
            detail,
          );
        }
      }
    }
  }
  // The screen and the maze.
  const screen = new Part();
  part.add('gloss', rounded([5.0, 0.16, 0.8], 0.04, detail), { at: [0, 6.18, 1.0], colour: SLATE });
  screen.add('gloss', rounded([4.9, 3.45, 0.16], 0.04, detail), {
    at: [0, 0, 0],
    colour: '#070511',
  });
  const cell = 0.262;
  MAZE.forEach((row, line) =>
    [...row].forEach((each, column) => {
      const at: Point = [(column - 8) * cell, (6 - line) * cell * 0.96, 0.1];
      if (each === '#') {
        if (detail === 2 && (line + column) % 2) return;
        block(
          screen,
          'glow',
          [cell * (detail === 2 ? 1.6 : 0.98), cell * 0.5, 0.09],
          at,
          '#7a45f0',
          detail,
        );
        if (detail < 2 && MAZE[line + 1]?.[column] === '#')
          block(
            screen,
            'glow',
            [cell * 0.5, cell, 0.09],
            [at[0], at[1] - cell * 0.48, at[2]],
            '#7a45f0',
            detail,
          );
      } else if (each === 'o') {
        block(screen, 'glow', [cell * 1.02, cell * 0.34, 0.05], at, CYAN, detail);
      } else if (each === 'E')
        block(screen, 'bulb', [cell * 0.9, cell * 0.9, 0.14], at, LIME, detail);
      else if (each === 'T')
        block(screen, 'bulb', [cell * 0.86, cell * 0.72, 0.14], at, LEMON, detail);
      else if (each === 'X')
        block(screen, 'glow', [cell * 0.9, cell * 0.9, 0.14], at, PINK, detail);
    }),
  );
  part.join(screen, { at: [0, 4.55, 1.0], turn: [LEAN, 0, 0] });
  // The name over the top is lit from inside.
  part.add('glow', rounded([4.9, 1.35, 0.14], 0.04, detail), {
    at: [0, 7.1, 1.78],
    colour: '#5b2fc4',
  });
  lettering(
    part,
    'PLAY',
    { at: [0, 7.1, 1.92], height: 0.95, colour: LEMON, material: 'glow' },
    detail,
  );
  // A stick as tall as a person, and buttons to jump on.
  part.add('gloss', rounded([5.0, 0.2, 2.1], 0.05, detail), {
    at: [0, 2.62, 1.6],
    turn: [0.24, 0, 0],
    colour: SLATE,
  });
  const round = pick(detail, 28, 16, 8);
  part.add('metal', new CylinderGeometry(0.5, 0.58, 0.16, round), {
    at: [-1.35, 2.72, 1.7],
    turn: [0.24, 0, 0],
    colour: PAINT.steel,
  });
  part.add('metal', new CylinderGeometry(0.11, 0.11, 1.25, round), {
    at: [-1.35, 3.25, 1.9],
    turn: [0.28, 0, 0.12],
    colour: PAINT.steel,
  });
  part.add('gloss', new SphereGeometry(0.46, round, pick(detail, 18, 11, 6)), {
    at: [-1.43, 3.95, 2.08],
    colour: '#ff3b4d',
  });
  [
    [0.1, 1.45],
    [0.95, 1.3],
    [1.8, 1.25],
    [0.25, 2.2],
    [1.1, 2.05],
    [1.95, 2.0],
  ].forEach(([x = 0, z = 0], index) => {
    const y = 2.72 - (z - 1.6) * 0.245;
    part.add('gloss', new CylinderGeometry(0.33, 0.36, 0.12, round), {
      at: [x, y, z],
      turn: [0.24, 0, 0],
      colour: INK,
    });
    part.add('glow', new CylinderGeometry(0.26, 0.28, 0.24, round), {
      at: [x, y + 0.08, z],
      turn: [0.24, 0, 0],
      colour: LIGHTS[index % 4] as string,
    });
  });
  // Slots for coins, and a coin on its way in.
  for (const x of [-0.75, 0.75]) {
    part.add('metal', rounded([0.95, 1.05, 0.12], 0.04, detail), {
      at: [x, 0.85, 1.6],
      colour: PAINT.steel,
    });
    block(part, 'glow', [0.13, 0.5, 0.08], [x, 0.92, 1.66], '#ff5a3c', detail);
  }
  part.add('gold', new CylinderGeometry(0.52, 0.52, 0.12, round), {
    at: [0.75, 0.95, 2.2],
    turn: [0, 0, Math.PI / 2],
    colour: PAINT.gold,
  });
  // The back has a grid of small lights, for everybody on the other side of the park.
  if (detail < 2) {
    for (let index = 0; index < 12 * 17; index++) {
      const [column, row] = [index % 12, Math.floor(index / 12)];
      const wave = Math.sin(column * 0.9 + row * 0.55) + Math.sin(row * 0.8 - column * 0.4);
      if (wave < 0.25) continue;
      block(
        part,
        'glow',
        [0.3, 0.3, 0.06],
        [(column - 5.5) * 0.41, 0.75 + row * 0.41, -2.03],
        LIGHTS[Math.floor(row / 4.3) % 4] as string,
        detail,
      );
    }
  }
  return part;
}

function crown(detail: Detail): Part {
  const part = new Part();
  // A stepped stand, edged with light.
  for (const [half, from, to, colour] of [
    [3.9, -2.2, 0.25, CYAN],
    [3.35, 0.2, 0.6, LEMON],
  ] as const) {
    part.add('gloss', rounded([half * 1.7, to - from, half * 2], 0.05, detail), {
      at: [0, (from + to) / 2, 0],
      colour: SLATE,
    });
    for (const side of [-1, 1]) {
      block(part, 'glow', [half * 1.7, 0.08, 0.08], [0, to, side * half], colour, detail);
      block(part, 'glow', [0.08, 0.08, half * 2], [side * half * 0.85, to, 0], colour, detail);
    }
  }
  part.join(machine(detail), { at: [0, 0.55, 0], turn: [0, Math.PI / 2, 0] });
  // Blocks that have come out of the game.
  for (let index = 0; index < pick(detail, 22, 14, 6); index++) {
    const size = 0.25 + rough(index, 1) * 0.5;
    const side = index % 2 ? 1 : -1;
    const at: Point = [
      (rough(index, 3) - 0.5) * 5.4,
      0.25 + size / 2 + (rough(index, 5) > 0.6 ? size : 0),
      side * (3.55 + rough(index, 4) * 0.7),
    ];
    part.add('gloss', rounded([size, size, size], 0.03, detail), { at, colour: INK });
    for (const face of [-1, 1]) {
      block(
        part,
        'glow',
        [size * 0.6, size * 0.6, 0.04],
        [at[0], at[1], at[2] + (face * size) / 2],
        LIGHTS[index % 4] as string,
        detail,
      );
      block(
        part,
        'glow',
        [0.04, size * 0.6, size * 0.6],
        [at[0] + (face * size) / 2, at[1], at[2]],
        LIGHTS[index % 4] as string,
        detail,
      );
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: crown(detail) }),
  shading: 0.4,
} satisfies ModelSource;
