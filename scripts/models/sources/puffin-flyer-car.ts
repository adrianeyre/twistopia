import { SphereGeometry } from 'three';
import { cowl, runningGear } from '../kit/coaster.ts';
import type { CarLook } from '../kit/coaster.ts';
import { rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';

const [BLACK, WHITE, ORANGE, YELLOW] = ['#27313b', '#f5f3ea', '#ef7a26', '#f6c445'];
const LOOK: CarLook = {
  style: 'junior',
  frame: '#46545f',
  wheel: ORANGE,
  seat: '#2f7fa3',
  padding: '#5aa7c7',
  bar: YELLOW,
  holds: 'lap',
  floor: 0.5,
};

/** A puffin on the water: a black back, a white front, and wings spread for take-off. */
function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  const open = { from: 0.45, to: 1.05 };
  part.add(
    'gloss',
    cowl(
      [
        [-1.1, 0.34, 0.26, 0.98],
        [-0.7, 0.66, 0.1, 1.26],
        [0.1, 0.72, 0.08, 1.3],
        [0.75, 0.56, 0.16, 1.2],
        [1.1, 0.3, 0.36, 1.02],
      ],
      detail,
      2.2,
      open,
    ),
    { colour: (_, y, z) => (y < 0.42 - z * 0.08 ? WHITE : BLACK) },
  );
  part.add('gloss', new SphereGeometry(1, pick(detail, 22, 12, 7), pick(detail, 14, 8, 5)), {
    at: [0, 0.54, -0.84],
    size: [0.52, 0.42, 0.24],
    colour: WHITE,
  });
  part.add('gloss', rounded([0.9, 0.5, 0.1], 0.04, detail), { at: [0, 0.6, 0.84], colour: BLACK });
  for (const side of [-1, 1]) {
    // Feathers overlap towards the back of each wing.
    const feathers = pick(detail, 7, 5, 2);
    for (let feather = 0; feather < feathers; feather++) {
      const share = feather / (feathers - 1);
      part.add('gloss', new SphereGeometry(1, pick(detail, 14, 8, 5), pick(detail, 8, 5, 4)), {
        at: [side * (0.78 + share * 0.1), 0.62 - share * 0.05, -0.36 + share * 0.72],
        size: [0.05, 0.17 - share * 0.03, 0.34],
        turn: [0.16, side * 0.24, side * -0.18],
        colour: share > 0.75 ? '#55626d' : BLACK,
        vary: 0.1,
      });
    }
    // Orange feet tucked up underneath.
    if (detail < 2) {
      for (const toe of [-0.09, 0, 0.09]) {
        part.add(
          'gloss',
          tube(
            [
              [side * 0.62, 0.16, 0.3],
              [side * (0.68 + toe * 0.4), 0.06, 0.12 + toe],
            ],
            0.03,
            detail,
          ),
          {
            colour: ORANGE,
          },
        );
      }
    }
  }
  return part;
}

/** The head of the leading puffin, with its bright striped beak. */
function nose(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    sculpt(
      blend(
        0.12,
        egg([0, 0.72, -1.42], [0.38, 0.4, 0.4]),
        limb([0, 0.36, -1.1], [0, 0.6, -1.32], 0.42, 0.34),
        mirrored(egg([0.2, 0.7, -1.56], [0.2, 0.22, 0.22])),
      ),
      [-0.7, -0.1, -2.0],
      [0.7, 1.25, -0.7],
      pick(detail, 0.034, 0.065, 0.14),
      (x, y, z) => {
        const cheek = Math.hypot((y - 0.72) / 0.24, (z + 1.54) / 0.28);
        if (cheek < 1 && Math.abs(x) > 0.14) return WHITE;
        return y < 0.42 && z < -1.0 ? WHITE : BLACK;
      },
    ),
  );
  // The beak is tall, thin and striped.
  const bands: [number, string][] = [
    [-1.7, '#4b6377'],
    [-1.84, YELLOW],
    [-1.92, ORANGE],
    [-2.04, YELLOW],
    [-2.1, ORANGE],
  ];
  part.add(
    'gloss',
    cowl(
      [
        [-2.36, 0.012, 0.44, 0.52],
        [-2.2, 0.06, 0.42, 0.74],
        [-1.95, 0.11, 0.42, 0.9],
        [-1.7, 0.15, 0.46, 0.94],
      ],
      detail,
      2.2,
    ),
    { colour: (_x, _y, z) => bands.find(([from]) => z > from)?.[1] ?? ORANGE },
  );
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.06, pick(detail, 14, 8, 5), pick(detail, 9, 6, 4)), {
      at: [side * 0.35, 0.8, -1.62],
      colour: '#14181c',
    });
    if (detail === 2) continue;
    part.add('gloss', new SphereGeometry(0.02, 8, 6), {
      at: [side * 0.395, 0.825, -1.655],
      colour: '#ffffff',
    });
    part.add(
      'gloss',
      tube(
        [
          [side * 0.36, 0.87, -1.56],
          [side * 0.35, 0.9, -1.64],
          [side * 0.33, 0.86, -1.71],
        ],
        0.016,
        detail,
      ),
      {
        colour: ORANGE,
      },
    );
  }
  return part;
}

/** A short tail that points up. */
function tail(detail: Detail): Part {
  const part = new Part();
  for (const [x, turn] of [
    [-0.16, 0.24],
    [0, 0],
    [0.16, -0.24],
  ] as const) {
    part.add('gloss', new SphereGeometry(1, pick(detail, 14, 8, 5), pick(detail, 9, 6, 4)), {
      at: [x, 0.78, 1.28],
      size: [0.12, 0.04, 0.34],
      turn: [-0.5, turn * -1, 0],
      colour: BLACK,
      vary: 0.1,
    });
  }
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.5,
} satisfies ModelSource;
