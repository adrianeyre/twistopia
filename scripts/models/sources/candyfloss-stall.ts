import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, bar, beam, bulb, finial, lathe, rounded } from '../kit/fairground.ts';
import { COUNTER } from '../kit/kiosk.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { board, canopy, knob, wheel } from '../kit/stands.ts';
import { candyfloss } from '../kit/treats.ts';

/** An old wooden cart with two tall wheels, a spinning pan of sugar and a striped parasol. */

const [ROSE, SKY] = ['#e2609f', '#6cc3dc'];
const [HALF, DEEP] = [0.98, 0.56];
const BASE = 0.62;

function cart(part: Part, detail: Detail): void {
  part.add('gloss', rounded([HALF * 2, COUNTER - BASE, DEEP * 2], 0.03, detail), {
    at: [0, (COUNTER + BASE) / 2, 0],
    colour: ROSE,
  });
  part.add('wood', rounded([HALF * 2 + 0.2, 0.06, DEEP * 2 + 0.2], 0.02, detail), {
    at: [0, COUNTER + 0.01, 0],
    colour: PAINT.oak,
  });
  part.add('wood', rounded([HALF * 2 + 0.08, 0.07, DEEP * 2 + 0.08], 0.02, detail), {
    at: [0, BASE, 0],
    colour: PAINT.darkOak,
  });
  for (const side of [-1, 1])
    wheel(part, [side * (HALF + 0.12), 0.6, -0.08], 0.6, PAINT.cream, detail, 12);
  bar(
    part,
    'metal',
    [-HALF - 0.2, 0.6, -0.08],
    [HALF + 0.2, 0.6, -0.08],
    0.035,
    PAINT.iron,
    detail,
  );
  // Legs at the front, and handles to push it by at the back.
  for (const side of [-1, 1]) {
    beam(part, [side * 0.8, 0, 0.42], [side * 0.8, BASE, 0.42], 0.08, PAINT.darkOak);
    if (detail < 2) knob(part, [side * 0.8, 0.03, 0.42], 0.055, detail);
    part.add('wood', rounded([0.07, 0.07, 0.6], 0.025, detail), {
      at: [side * 0.72, 0.86, -0.84],
      turn: [0.14, 0, 0],
      colour: PAINT.oak,
    });
  }
  bar(part, 'wood', [-0.76, 0.9, -1.12], [0.76, 0.9, -1.12], 0.04, PAINT.oak, detail);
  board(part, [0, 0.86, DEEP + 0.01], [1.5, 0.26], SKY, detail);
  if (detail === 2) return;
  // Painted swags of sugar on the front board.
  for (let index = 0; index < 5; index++) {
    part.add('gloss', new SphereGeometry(0.07, pick(detail, 16, 8, 0), pick(detail, 10, 5, 0)), {
      at: [-0.56 + index * 0.28, 0.87 + (index % 2) * 0.03, DEEP + 0.045],
      size: [1.35, 0.85, 0.25],
      colour: index % 2 ? PAINT.white : '#ffb4dc',
    });
  }
}

function machine(part: Part, detail: Detail): void {
  const sides = pick(detail, 36, 18, 10);
  const at: [number, number, number] = [-0.38, COUNTER + 0.04, 0.02];
  part.add('gloss', rounded([0.62, 0.2, 0.62], 0.04, detail), {
    at: [at[0], at[1] + 0.1, at[2]],
    colour: PAINT.white,
  });
  // The pan has a wide rim and a deep middle, where the sugar flies out.
  part.add(
    'metal',
    lathe(
      [
        [0.14, 0.24],
        [0.4, 0.26],
        [0.46, 0.44],
        [0.48, 0.45],
        [0.44, 0.44],
        [0.38, 0.28],
        [0.1, 0.265],
      ],
      sides,
    ),
    { at, colour: '#dfe5e8' },
  );
  part.add('metal', new CylinderGeometry(0.09, 0.12, 0.16, sides), {
    at: [at[0], at[1] + 0.33, at[2]],
    colour: '#b7c0c5',
  });
  if (detail === 2) return;
  part.add('matte', new TorusGeometry(0.29, 0.06, pick(detail, 8, 5, 0), sides), {
    at: [at[0], at[1] + 0.33, at[2]],
    turn: [Math.PI / 2, 0, 0],
    colour: '#ffc3e2',
  });
  part.join(candyfloss(1), {
    at: [at[0] + 0.2, at[1] + 0.42, at[2] + 0.14],
    turn: [0.2, 0, -0.5],
    size: 1.7,
  });
  for (const [x, colour] of [
    [-0.16, '#c9302b'],
    [0.16, '#2f7d47'],
  ] as const) {
    part.add('gloss', new CylinderGeometry(0.028, 0.028, 0.03, 12), {
      at: [at[0] + x, at[1] + 0.1, at[2] + 0.32],
      turn: [Math.PI / 2, 0, 0],
      colour,
    });
  }
}

function stall(detail: Detail): Part {
  const part = new Part();
  part.add('matte', rounded([2.5, 0.05, 2.3], 0.02, detail), {
    at: [0, 0.015, 0],
    colour: '#c9bda6',
  });
  cart(part, detail);
  machine(part, detail);
  // A stand with finished sticks, pale pink, blue and lemon.
  const kinds = [
    ['#ffb4dc', '#ff8fc8'],
    ['#b8e4f4', '#86cdea'],
    ['#fbeeb0', '#f3dc80'],
  ];
  const spots = pick(detail, 9, 6, 3);
  part.add('wood', rounded([0.72, 0.1, 0.44], 0.02, detail), {
    at: [0.5, COUNTER + 0.09, 0.1],
    colour: PAINT.pine,
  });
  for (let index = 0; index < spots; index++) {
    const [column, row] = [index % 3, Math.floor(index / 3)];
    part.join(candyfloss(detail === 0 ? 1 : 2, kinds[(column + row) % 3]), {
      at: [0.27 + column * 0.23, COUNTER + 0.2 + row * 0.05, 0.24 - row * 0.15],
      turn: [0, index, 0],
      size: 1.35,
    });
  }
  // The parasol grows from the middle of the cart.
  part.add('gold', new CylinderGeometry(0.035, 0.035, 2.75, pick(detail, 14, 8, 5)), {
    at: [0, 2.4, -0.3],
    colour: PAINT.brass,
  });
  canopy(
    part,
    {
      at: [0, 3.0, -0.1],
      radius: 1.42,
      rise: 0.72,
      colours: ['#f08fc0', PAINT.white],
      panels: 12,
      hem: 0.26,
      curve: 1.12,
    },
    detail,
  );
  finial(part, [0, 3.66, -0.1], 0.3, detail);
  part.join(candyfloss(detail), { at: [0, 3.82, -0.1], size: 2.6 });
  for (let index = 0; index < 12; index++) {
    const angle = (index / 12) * Math.PI * 2;
    bulb(part, [Math.sin(angle) * 1.4, 2.98, -0.1 + Math.cos(angle) * 1.4], 0.036, detail);
  }
  return part;
}

export default {
  build: (detail) => ({ static: stall(detail) }),
  shading: 0.45,
} satisfies ModelSource;
