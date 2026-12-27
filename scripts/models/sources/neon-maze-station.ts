import { CylinderGeometry, SphereGeometry } from 'three';
import { EAVES, LEFT, LENGTH, MIDDLE, RIGHT, TOP, bays, block, platform } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { PAINT, bar, rounded } from '../kit/fairground.ts';
import { nameOver, rough } from '../kit/indoor.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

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

/** Pictures in square dots for the screens of the machines. */
const SCREENS: readonly (readonly string[])[] = [
  ['#####', '#...#', '#.###', '#.#..', '#.###'],
  ['..#..', '.###.', '#####', '.#.#.', '#...#'],
  ['.#.#.', '#####', '#####', '.###.', '..#..'],
];

/** A game that stands on the platform. It faces the train, along -X. */
function machine(colour: string, picture: readonly string[], detail: Detail): Part {
  const part = new Part();
  part.add('gloss', rounded([0.62, 1.0, 0.7], 0.03, detail), { at: [0, 0.5, 0], colour: INK });
  part.add('gloss', rounded([0.5, 0.86, 0.7], 0.03, detail), {
    at: [0.06, 1.36, 0],
    turn: [0, 0, -0.12],
    colour: INK,
  });
  part.add('gloss', rounded([0.56, 0.26, 0.74], 0.03, detail), { at: [-0.02, 1.86, 0], colour });
  for (const side of [-0.36, 0.36]) {
    block(part, 'glow', [0.03, 0.9, 0.03], [-0.29, 0.5, side], colour, detail);
    block(part, 'glow', [0.03, 0.8, 0.03], [-0.2, 1.36, side], colour, detail, [0, 0, -0.12]);
  }
  block(part, 'gloss', [0.03, 0.56, 0.56], [-0.2, 1.4, 0], '#0a0716', detail, [0, 0, -0.12]);
  part.add('gloss', rounded([0.36, 0.08, 0.7], 0.02, detail), {
    at: [-0.32, 1.02, 0],
    turn: [0, 0, 0.2],
    colour: SLATE,
  });
  if (detail === 2) return part;
  // Lightning down the back, which is the side that people on the path see.
  for (let step = 0; step < 4; step++) {
    block(
      part,
      'glow',
      [0.03, 0.05, 0.3],
      [0.32, 0.25 + step * 0.2, (step % 2) * 0.16 - 0.08],
      colour,
      detail,
    );
  }
  picture.forEach((row, line) =>
    [...row].forEach((each, column) => {
      if (each !== '#') return;
      const y = 1.58 - line * 0.092;
      block(
        part,
        'glow',
        [0.02, 0.08, 0.08],
        [-0.24 + (y - 1.36) * 0.12, y, (column - 2) * 0.092],
        LIGHTS[(line + column) % 4] as string,
        detail,
      );
    }),
  );
  bar(part, 'metal', [-0.34, 1.05, -0.18], [-0.34, 1.2, -0.18], 0.014, PAINT.steel, detail);
  part.add('gloss', new SphereGeometry(0.045, 12, 8), {
    at: [-0.34, 1.23, -0.18],
    colour: PAINT.red,
  });
  for (let button = 0; button < 3; button++) {
    part.add('glow', new CylinderGeometry(0.032, 0.032, 0.04, 12), {
      at: [-0.34, 1.07, 0.04 + button * 0.1],
      colour: LIGHTS[button] as string,
    });
  }
  return part;
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#241c40',
      floor: 'slabs',
      deck: '#4a3d78',
      skirt: INK,
      skirtMaterial: 'gloss',
      line: CYAN,
      step: '#3d3168',
      desk: PURPLE,
    },
    detail,
  );
  // Square frames, each in a colour of its own, that step up towards the way out.
  const frames = bays(6);
  const topOf = (bay: number) => EAVES + 0.3 + bay * 0.2;
  frames.forEach((z, bay) => {
    const [top, colour] = [topOf(bay), LIGHTS[bay % 4] as string];
    for (const x of [LEFT, RIGHT]) {
      const inset = x === LEFT ? 0 : -0.1;
      part.add('gloss', rounded([0.24, top - 0.05, 0.3], 0.03, detail), {
        at: [x + inset, top / 2 + 0.05, z],
        colour: INK,
      });
      for (const face of [-1, 1])
        block(
          part,
          'glow',
          [0.07, top - 0.1, 0.03],
          [x + inset, top / 2 + 0.05, z + face * 0.155],
          colour,
          detail,
        );
    }
    part.add('gloss', rounded([RIGHT - LEFT + 0.5, 0.28, 0.3], 0.03, detail), {
      at: [MIDDLE, top + 0.1, z],
      colour: INK,
    });
    for (const face of [-1, 1])
      block(
        part,
        'glow',
        [RIGHT - LEFT + 0.1, 0.07, 0.03],
        [MIDDLE, top + 0.1, z + face * 0.155],
        colour,
        detail,
      );
  });
  // The roof is made of big square tiles, each step a little higher than the one before.
  frames.slice(0, -1).forEach((z, bay) => {
    const next = frames[bay + 1] as number;
    const y = topOf(bay) + 0.26;
    const [columns, rows] = [pick(detail, 6, 6, 3), pick(detail, 3, 3, 1)];
    const wide = (RIGHT - LEFT + 0.7) / columns;
    const long = (z - next) / rows;
    for (let index = 0; index < columns * rows; index++) {
      const [column, row] = [index % columns, Math.floor(index / columns)];
      const isRaised = rough(index + bay * 31, 2) > 0.78;
      part.add(
        'gloss',
        rounded([wide - 0.03, isRaised ? 0.3 : 0.12, long - 0.03], 0.02, detail === 0 ? 0 : 2),
        {
          at: [
            LEFT - 0.35 + (column + 0.5) * wide,
            y + (isRaised ? 0.09 : 0),
            z - (row + 0.5) * long,
          ],
          colour: (column + row + bay) % 2 ? SLATE : '#3b2d6b',
        },
      );
      if (isRaised && detail < 2) {
        block(
          part,
          'glow',
          [wide * 0.7, 0.03, long * 0.7],
          [LEFT - 0.35 + (column + 0.5) * wide, y + 0.25, z - (row + 0.5) * long],
          LIGHTS[(index + bay) % 4] as string,
          detail,
        );
      }
    }
    for (const x of [LEFT - 0.38, RIGHT + 0.38]) {
      block(
        part,
        'glow',
        [0.05, 0.08, z - next],
        [x, y, (z + next) / 2],
        LIGHTS[(bay + 1) % 4] as string,
        detail,
      );
    }
    if (detail < 2) {
      // Strips of light over the platform.
      block(
        part,
        'bulb',
        [0.16, 0.06, 1.8],
        [2.6, topOf(bay) - 0.12, (z + next) / 2],
        PAINT.bulb,
        detail,
      );
      for (const shift of [-0.7, 0.7])
        bar(
          part,
          'metal',
          [2.6, topOf(bay) - 0.1, (z + next) / 2 + shift],
          [2.6, y, (z + next) / 2 + shift],
          0.012,
          PAINT.steel,
          detail,
        );
    }
  });
  nameOver(
    part,
    'NEON MAZE',
    {
      at: [RIGHT + 0.62, EAVES + 1.3, -LENGTH / 2],
      height: 1.0,
      colour: LEMON,
      board: INK,
      edge: PINK,
      edgeMaterial: 'glow',
    },
    detail,
  );
  for (const z of [-6, -12])
    bar(
      part,
      'metal',
      [RIGHT + 0.45, EAVES + 0.9, z],
      [RIGHT - 0.1, EAVES + 0.7, z],
      0.05,
      PAINT.steel,
      detail,
    );
  // Squares of light along the edge, like a counter that runs down.
  if (detail < 2) {
    for (let dot = 0; dot < 18; dot++) {
      block(
        part,
        'glow',
        [0.05, 0.12, 0.12],
        [RIGHT + 0.5, EAVES + 0.42, -1.6 - dot * 0.86],
        dot % 6 === 5 ? PINK : '#efe9ff',
        detail,
      );
    }
    // Walls of the maze on the back of the platform's edge.
    let y = 0;
    for (let cell = 0; cell < 22; cell++) {
      const z = -0.5 - cell * 0.78;
      const next = Math.round(rough(cell, 9) * 2) * 0.26;
      if (z > -5.5 && z < -3.5) continue;
      if (z > -14.5 && z < -12.5) continue;
      block(part, 'glow', [0.03, 0.05, 0.8], [RIGHT + 0.07, 0.36 + y, z - 0.39], CYAN, detail);
      if (next !== y)
        block(
          part,
          'glow',
          [0.03, Math.abs(next - y) + 0.05, 0.05],
          [RIGHT + 0.07, 0.36 + (y + next) / 2, z - 0.78],
          CYAN,
          detail,
        );
      y = next;
    }
  }
  // Machines to play while waiting, out of the way of the doors.
  const machines: readonly (readonly [number, string, number])[] = [
    [-0.95, PINK, 0],
    [-1.85, CYAN, 1],
    [-6.6, LEMON, 2],
    [-7.5, LIME, 1],
    [-11.0, PINK, 2],
    [-16.2, CYAN, 0],
    [-17.1, LEMON, 1],
  ];
  for (const [z, colour, picture] of machines) {
    part.join(machine(colour, SCREENS[picture] as readonly string[], detail), {
      at: [3.92, TOP, z],
    });
  }
  // A stack of coins as tall as a person at each end.
  for (const [x, z, count] of [
    [LEFT - 0.55, -1.2, 11],
    [LEFT - 0.55, -LENGTH + 1.2, 8],
    [LEFT - 0.6, -LENGTH / 2, 14],
  ] as const) {
    for (let coin = 0; coin < pick(detail, count, count, 1); coin++) {
      const high = detail === 2 ? count * 0.13 : 0.12;
      const at: Point = [
        x + (rough(coin, x) - 0.5) * 0.1,
        detail === 2 ? high / 2 + 0.1 : 0.16 + coin * 0.13,
        z + (rough(coin, z) - 0.5) * 0.1,
      ];
      part.add('gold', new CylinderGeometry(0.4, 0.4, high, pick(detail, 24, 14, 7)), {
        at,
        colour: PAINT.gold,
      });
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.45,
} satisfies ModelSource;
