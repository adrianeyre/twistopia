import { cowl, runningGear } from '../kit/coaster.ts';
import type { CarLook, Point } from '../kit/coaster.ts';
import { globe, hoop, smile, spiral, wire } from '../kit/coasters.ts';
import { tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [SKIN, FOOT, SHELL, CREAM, PINK] = ['#d8c4f0', '#a98fd0', '#c9824f', '#fbe9cf', '#f2a0c0'];
const LOOK: CarLook = {
  style: 'junior',
  frame: '#5a4678',
  wheel: SHELL,
  seat: '#8a6fb0',
  padding: '#efe6fa',
  bar: CREAM,
  holds: 'lap',
  floor: 0.5,
};

/** A shell with the top cut away for two riders. A long soft foot runs under it. */
function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  part.add(
    'gloss',
    cowl(
      [
        [-1.1, 0.4, 0.26, 1.0],
        [-0.82, 0.62, 0.14, 1.24],
        [0, 0.74, 0.08, 1.36],
        [0.82, 0.62, 0.14, 1.24],
        [1.1, 0.4, 0.26, 1.0],
      ],
      detail,
      2.2,
      { from: 0.44, to: 1.06 },
    ),
    { colour: SHELL },
  );
  for (const z of [-0.86, 0.86]) {
    part.add('gloss', globe(detail, 24), {
      at: [0, 0.54, z],
      size: [0.6, 0.42, 0.24],
      colour: SHELL,
    });
  }
  for (const side of [-1, 1]) {
    // The foot shows as a frill along each side.
    const frill = Array.from({ length: detail === 0 ? 23 : 9 }, (_, index): Point => {
      const share = index / (detail === 0 ? 22 : 8);
      const z = -1.1 + share * 2.2;
      return [
        side * (0.52 + Math.sqrt(1 - (z / 1.3) ** 2) * 0.26),
        0.2 + Math.sin(share * Math.PI * 8) * 0.025,
        z,
      ];
    });
    part.add('gloss', wire(frill, 0.095, detail), { colour: SKIN });
    // The turn of the shell stands out from the side.
    const middle: Point = [side * 0.7, 0.56, 0.05];
    part.add('gloss', globe(detail, 30), {
      at: middle,
      size: [0.17, 0.4, 0.42],
      colour: '#d8955f',
    });
    if (detail < 2) {
      part.add(
        'gloss',
        wire(
          spiral([0, 0, 0], 0.385, 0.03, 2.6, pick(detail, 44, 26, 10), 0.6).map(
            ([a, b]): Point => {
              const out = Math.sqrt(Math.max(0, 1 - (a / 0.42) ** 2 - (b / 0.4) ** 2));
              return [middle[0] + side * (0.17 * out + 0.008), middle[1] + b, middle[2] + a];
            },
          ),
          0.032,
          detail,
        ),
        { colour: CREAM },
      );
    }
    part.add(
      'gloss',
      tube(
        [
          [side * 0.56, 0.88, -0.96],
          [side * 0.71, 0.87, -0.5],
          [side * 0.75, 0.87, 0],
          [side * 0.71, 0.87, 0.5],
          [side * 0.56, 0.88, 0.96],
        ],
        0.045,
        detail,
      ),
      { colour: CREAM },
    );
    for (const z of [-0.96, 0.96]) {
      part.add('gloss', globe(detail, 12), {
        at: [side * 0.56, 0.88, z],
        size: 0.062,
        colour: CREAM,
      });
    }
  }
  return part;
}

/** A shy smile, and eyes on stalks that can see round the next bend. */
function nose(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    cowl(
      [
        [-2.06, 0.2, 0.36, 0.7],
        [-1.94, 0.42, 0.2, 0.88],
        [-1.65, 0.56, 0.1, 0.98],
        [-1.25, 0.58, 0.1, 0.92],
        [-0.95, 0.5, 0.14, 0.84],
      ],
      detail,
      2.1,
    ),
    { colour: SKIN },
  );
  part.add('gloss', globe(detail, 14), {
    at: [0, 0.55, -2.08],
    size: [0.3, 0.2, 0.1],
    colour: SKIN,
  });
  for (const side of [-1, 1]) {
    part.add(
      'gloss',
      tube(
        [
          [side * 0.22, 0.86, -1.7],
          [side * 0.29, 1.05, -1.78],
          [side * 0.34, 1.2, -1.92],
        ],
        0.055,
        detail,
      ),
      { colour: SKIN },
    );
    part.add('gloss', globe(detail, 20), {
      at: [side * 0.35, 1.26, -1.95],
      size: 0.14,
      colour: '#ffffff',
    });
    part.add('gloss', globe(detail, 14), {
      at: [side * 0.345, 1.25, -2.065],
      size: [0.065, 0.08, 0.035],
      colour: '#2a2036',
    });
    part.add('gloss', globe(detail, 14), {
      at: [side * 0.37, 0.52, -1.92],
      size: [0.08, 0.06, 0.05],
      colour: PINK,
    });
    if (detail === 2) continue;
    part.add(
      'gloss',
      wire(
        [
          [side * 0.13, 0.42, -2.0],
          [side * 0.19, 0.36, -2.12],
          [side * 0.24, 0.36, -2.2],
        ],
        0.035,
        detail,
      ),
      { colour: FOOT },
    );
    part.add('glow', globe(1, 10), {
      at: [side * 0.25, 0.36, -2.22],
      size: 0.05,
      colour: '#ffe9b0',
    });
    part.add('gloss', globe(1, 8), {
      at: [side * 0.32, 1.29, -2.095],
      size: 0.02,
      colour: '#ffffff',
    });
  }
  smile(part, [0, 0.53, -2.165], 0.2, '#7a4a8a', detail);
  return part;
}

/** The end of the foot. It leaves a silver trail. */
function tail(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    cowl(
      [
        [0.9, 0.5, 0.14, 0.8],
        [1.25, 0.44, 0.14, 0.62],
        [1.6, 0.28, 0.14, 0.42],
        [1.98, 0.03, 0.15, 0.2],
      ],
      detail,
      2.2,
    ),
    { colour: SKIN },
  );
  for (const [z, size] of [
    [1.35, 0.1],
    [1.55, 0.075],
    [1.72, 0.055],
  ] as const) {
    if (detail === 2) break;
    part.add('gloss', globe(1, 12), {
      at: [0, 0.6 - (z - 1.25) * 0.62, z],
      size: [size, 0.03, size],
      turn: [0.5, 0, 0],
      colour: FOOT,
    });
  }
  for (const side of [-1, 1]) {
    part.add('gloss', hoop(0.075, 0.025, detail, 16), {
      at: [side * 0.3, 0.42, 1.56],
      colour: CREAM,
    });
    part.add('bulb', globe(detail, 12), {
      at: [side * 0.3, 0.42, 1.56],
      size: 0.07,
      colour: '#ff9a8a',
    });
  }
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.5,
} satisfies ModelSource;
