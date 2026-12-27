import { SphereGeometry } from 'three';
import { cowl, runningGear } from '../kit/coaster.ts';
import type { CarLook } from '../kit/coaster.ts';
import { rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [GREEN, LIME, YELLOW, RED] = ['#58b338', '#a4d94a', '#f7d23e', '#e2463f'];
const LOOK: CarLook = {
  style: 'junior',
  frame: '#3c6b2c',
  wheel: RED,
  seat: RED,
  padding: '#f0726b',
  bar: YELLOW,
  holds: 'lap',
  floor: 0.5,
};
const ball = (detail: Detail) =>
  new SphereGeometry(1, pick(detail, 24, 14, 8), pick(detail, 16, 9, 6));

/** One round segment of the caterpillar, with the top cut away for two riders. */
function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  const open = { from: 0.44, to: 1.06 };
  part.add(
    'gloss',
    cowl(
      [
        [-1.08, 0.4, 0.24, 1.0],
        [-0.8, 0.64, 0.12, 1.24],
        [0, 0.76, 0.06, 1.36],
        [0.8, 0.64, 0.12, 1.24],
        [1.08, 0.4, 0.24, 1.0],
      ],
      detail,
      2.1,
      open,
    ),
    { colour: (_, y, z) => (y < 0.34 ? LIME : Math.abs(z) > 0.72 ? LIME : GREEN) },
  );
  // The front and back are closed, so nobody can slip out.
  for (const z of [-0.86, 0.86]) {
    part.add('gloss', ball(detail), { at: [0, 0.54, z], size: [0.6, 0.42, 0.24], colour: GREEN });
  }
  for (const side of [-1, 1]) {
    // Spots, and three pairs of feet in little red shoes.
    for (const [z, size] of [
      [-0.34, 0.11],
      [0.1, 0.15],
      [0.5, 0.1],
    ] as const) {
      part.add('gloss', ball(detail), {
        at: [side * 0.735, 0.6, z],
        size: [0.035, size, size],
        colour: YELLOW,
      });
    }
    for (const z of detail === 2 ? [0] : [-0.5, 0, 0.5]) {
      part.add(
        'gloss',
        tube(
          [
            [side * 0.62, 0.3, z],
            [side * 0.78, 0.22, z],
            [side * 0.8, 0.04, z - 0.02],
          ],
          0.05,
          detail,
        ),
        {
          colour: LIME,
        },
      );
      part.add('gloss', ball(detail), {
        at: [side * 0.82, -0.01, z - 0.06],
        size: [0.085, 0.07, 0.13],
        colour: RED,
      });
    }
    part.add(
      'gloss',
      tube(
        [
          [side * 0.7, 0.86, -0.72],
          [side * 0.77, 0.84, 0],
          [side * 0.7, 0.86, 0.72],
        ],
        0.04,
        detail,
      ),
      {
        colour: YELLOW,
      },
    );
  }
  return part;
}

/** A smiling face. It sits low, so that the smallest riders can see over it. */
function nose(detail: Detail): Part {
  const part = new Part();
  part.add('gloss', ball(detail), {
    at: [0, 0.52, -1.5],
    size: [0.66, 0.54, 0.52],
    colour: (_x, y) => (y < 0.24 ? LIME : YELLOW),
  });
  part.add('gloss', ball(detail), { at: [0, 0.52, -2.02], size: [0.11, 0.09, 0.09], colour: RED });
  for (const side of [-1, 1]) {
    part.add('gloss', ball(detail), {
      at: [side * 0.24, 0.74, -1.9],
      size: [0.15, 0.19, 0.1],
      colour: '#ffffff',
    });
    part.add('gloss', ball(detail), {
      at: [side * 0.21, 0.72, -1.985],
      size: [0.07, 0.1, 0.04],
      colour: '#1d2a18',
    });
    part.add('gloss', ball(detail), {
      at: [side * 0.42, 0.46, -1.88],
      size: [0.1, 0.07, 0.06],
      colour: '#f59a6a',
    });
    // Springy feelers with a light on the end of each.
    part.add(
      'gloss',
      tube(
        [
          [side * 0.2, 0.98, -1.5],
          [side * 0.3, 1.16, -1.56],
          [side * 0.4, 1.26, -1.7],
        ],
        0.028,
        detail,
      ),
      { colour: GREEN },
    );
    part.add('bulb', ball(detail), {
      at: [side * 0.41, 1.28, -1.73],
      size: 0.075,
      colour: '#ffd98a',
    });
  }
  if (detail < 2) {
    part.add(
      'gloss',
      tube(
        [
          [-0.3, 0.42, -1.945],
          [-0.16, 0.31, -1.99],
          [0, 0.275, -2.0],
          [0.16, 0.31, -1.99],
          [0.3, 0.42, -1.945],
        ],
        0.028,
        detail,
      ),
      { colour: '#7a2320' },
    );
    for (let index = 0; index < 5; index++) {
      const angle = -0.5 + index * 0.25;
      part.add('gloss', rounded([0.06, 0.16, 0.05], 0.02, detail), {
        at: [Math.sin(angle) * 0.3, 1.02 + Math.cos(angle) * 0.04, -1.36],
        turn: [0, 0, -angle],
        colour: GREEN,
      });
    }
  }
  return part;
}

/** The last segment ends in a point. */
function tail(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    cowl(
      [
        [0.95, 0.52, 0.18, 0.92],
        [1.25, 0.4, 0.26, 0.86],
        [1.6, 0.2, 0.42, 0.84],
        [1.85, 0.03, 0.72, 0.8],
      ],
      detail,
      2.1,
    ),
    { colour: (_x, _y, z) => (Math.floor(z * 6) % 2 ? LIME : GREEN) },
  );
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.5,
} satisfies ModelSource;
