import { SphereGeometry } from 'three';
import { cowl, headlights, runningGear, star } from '../kit/coaster.ts';
import type { CarLook } from '../kit/coaster.ts';
import { cutout } from '../kit/buildings.ts';
import { PAINT, rounded, tube } from '../kit/fairground.ts';
import { Part } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [SILVER, NAVY, ICE] = ['#d5dce4', '#22386a', '#bfe0ff'];
const LOOK: CarLook = {
  style: 'steel',
  frame: '#3d4756',
  wheel: '#1c2f52',
  seat: NAVY,
  padding: '#3a5699',
  bar: SILVER,
  holds: 'shoulder',
  floor: 0.7,
};

/** The lower half of a silver tube, with the riders sitting in it. */
function shell(detail: Detail, from: number, to: number): Part {
  const part = new Part();
  const line = (y: number): string => (y > 0.7 ? SILVER : y > 0.6 ? NAVY : y > 0.55 ? ICE : SILVER);
  part.add(
    'gloss',
    cowl(
      [
        [from, 0.82, 0.1, 1.3],
        [(from + to) / 2, 0.86, 0.08, 1.32],
        [to, 0.82, 0.1, 1.3],
      ],
      detail,
      3.4,
      { from: 0.475, to: 1.025 },
    ),
    { colour: (_, y) => line(y) },
  );
  for (const side of [-1, 1]) {
    part.add(
      'metal',
      tube(
        [
          [side * 0.84, 0.76, from],
          [side * 0.87, 0.77, 0],
          [side * 0.84, 0.76, to],
        ],
        0.03,
        detail,
      ),
      {
        colour: '#eef3f8',
      },
    );
  }
  return part;
}

function car(detail: Detail): Part {
  const part = shell(detail, -1.32, 1.32);
  runningGear(part, LOOK, detail);
  for (const z of [-1.28, 0.14, 1.28]) {
    part.add('gloss', rounded([1.5, 0.52, 0.07], 0.03, detail), {
      at: [0, 0.48, z],
      colour: SILVER,
    });
  }
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    // A comet with a tail of stars on each side.
    part.add('gloss', cutout(star(5, 0.17, 0.075), 0.025, detail), {
      at: [side * 0.862, 0.4, -0.75],
      turn: [0, (side * Math.PI) / 2, 0],
      colour: PAINT.white,
    });
    for (let spark = 0; spark < 5; spark++) {
      part.add('glow', new SphereGeometry(0.035 - spark * 0.004, 8, 6), {
        at: [side * 0.865, 0.4 + Math.sin(spark * 1.7) * 0.05, -0.42 + spark * 0.32],
        colour: ICE,
      });
    }
  }
  return part;
}

function nose(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    cowl(
      [
        [-2.45, 0.02, 0.42, 0.46],
        [-2.38, 0.24, 0.26, 0.66],
        [-2.1, 0.52, 0.12, 0.88],
        [-1.7, 0.74, 0.08, 0.98],
        [-1.3, 0.82, 0.1, 0.94],
      ],
      detail,
      2.3,
    ),
    {
      colour: (x, y, z) =>
        Math.abs(x) < 0.07 && y > 0.5 ? NAVY : y > 0.48 && y < 0.56 && z > -2.36 ? ICE : SILVER,
    },
  );
  headlights(part, [0.36, 0.42, -2.26], 0.08, detail);
  part.add('gold', cutout(star(8, 0.2, 0.08), 0.05, detail), {
    at: [0, 0.8, -2.12],
    turn: [-1.0, Math.PI, 0],
    colour: PAINT.gold,
  });
  return part;
}

/** Streaks of light behind the last car. */
function tail(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    cowl(
      [
        [1.3, 0.8, 0.1, 0.94],
        [1.6, 0.66, 0.2, 0.92],
        [1.95, 0.3, 0.4, 0.8],
        [2.1, 0.04, 0.58, 0.64],
      ],
      detail,
      2.4,
    ),
    { colour: SILVER },
  );
  for (const [x, y, size] of [
    [0, 0.86, 0.9],
    [-0.34, 0.7, 0.7],
    [0.34, 0.7, 0.7],
    [-0.5, 0.44, 0.5],
    [0.5, 0.44, 0.5],
  ] as const) {
    part.add(
      'glow',
      cowl(
        [
          [1.6, 0.05, y - 0.05, y + 0.05],
          [1.7 + size * 0.4, 0.04, y - 0.04, y + 0.04],
          [1.7 + size, 0.005, y, y + 0.01],
        ],
        detail,
      ),
      { colour: ICE, at: [x, 0, 0] },
    );
  }
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.55,
} satisfies ModelSource;
