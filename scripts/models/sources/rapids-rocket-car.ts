import { CylinderGeometry, TorusGeometry } from 'three';
import { boat, foredeck, gunwale } from '../kit/boats.ts';
import type { BoatLook, Hull } from '../kit/boats.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import { block, cowl } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { PAINT, lathe, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob } from '../kit/round.ts';

const [WHITE, RED, BLUE, YELLOW, SILVER] = ['#f4f7f9', '#e2382c', '#24478f', '#ffc21f', '#b9c4cd'];
const HULL: Hull = {
  bowHeight: 0.7,
  sternHeight: 0.66,
  side: 0.6,
  transom: 0.94,
  taper: 0.52,
  square: 3.4,
};
const LOOK: BoatLook = {
  style: 'water',
  frame: SILVER,
  wheel: RED,
  seat: BLUE,
  padding: YELLOW,
  bar: RED,
  holds: 'lap',
  floor: 0.7,
  hull: HULL,
  outside: (down) => (down < 0.12 ? WHITE : down < 0.29 ? RED : down < 0.35 ? BLUE : WHITE),
  sternBoard: BLUE,
  inside: '#dfe6eb',
  boards: '#8d99a4',
  trim: SILVER,
  trimMaterial: 'metal',
};

/** A white speedboat with the fins of a rocket. */
function car(detail: Detail): Part {
  const part = new Part();
  boat(part, LOOK, detail);
  foredeck(part, HULL, -1.4, 0.1, RED, detail);
  for (const side of [-1, 1]) {
    // A fin on each side of the stern, leaning out over the rim of the channel.
    const fin = polygon([
      [0, 0],
      [0.95, 0],
      [1.12, 0.62],
      [0.8, 0.62],
    ]);
    part.add('gloss', cutout(fin, 0.05, detail), {
      at: [side * 0.83 + 0.025, 0.62, 0.92],
      turn: [0, -Math.PI / 2, 0],
      colour: RED,
    });
    if (detail === 2) continue;
    part.add(
      'gloss',
      tube(
        [
          [side * 0.83, 1.24, 1.7],
          [side * 0.83, 1.25, 1.88],
          [side * 0.83, 1.24, 2.05],
        ],
        0.05,
        detail,
      ),
      { colour: YELLOW },
    );
    // Portholes that glow.
    const line = gunwale(HULL, side, 40, -0.05, 0.004);
    for (const place of [15, 21, 27, 33]) {
      const [x, , z] = line[place] as Point;
      part.add('metal', new TorusGeometry(0.07, 0.016, 6, pick(detail, 16, 9, 5)), {
        at: [x, 0.33, z],
        turn: [0, Math.PI / 2, 0],
        colour: SILVER,
      });
      part.add('glow', new CylinderGeometry(0.062, 0.062, 0.02, 14), {
        at: [x, 0.33, z],
        turn: [0, 0, Math.PI / 2],
        colour: '#9fe6ff',
      });
    }
  }
  if (detail < 2) block(part, 'gloss', [0.5, 0.02, 0.12], [0, 0.78, -1.62], YELLOW, detail);
  return part;
}

/** The nose cone, with a low windscreen behind it. */
function nose(detail: Detail): Part {
  const part = new Part();
  // Three cones in one line, each with its own colour.
  const sections = [
    [-1.7, 0.4, 0.3, 0.74],
    [-2.05, 0.4, 0.24, 0.84],
    [-2.34, 0.325, 0.25, 0.8],
    [-2.42, 0.3, 0.265, 0.785],
    [-2.8, 0.14, 0.36, 0.64],
    [-3.0, 0.03, 0.46, 0.52],
  ] as const;
  for (const [from, to, colour] of [
    [0, 3, RED],
    [2, 4, WHITE],
    [3, 6, YELLOW],
  ] as const) {
    part.add('gloss', cowl(sections.slice(from, to), detail, 2.1), { colour });
  }
  part.add(
    'glass',
    cowl(
      [
        [-1.42, 0.62, 0.7, 1.0],
        [-1.62, 0.5, 0.7, 0.96],
        [-1.85, 0.24, 0.72, 0.86],
      ],
      detail,
      2.2,
      { from: 0.03, to: 0.47 },
    ),
    { colour: '#a8dcf0' },
  );
  for (const side of [-1, 1]) {
    part.add('bulb', blob(detail, 14), {
      at: [side * 0.25, 0.6, -2.42],
      size: [0.075, 0.075, 0.06],
      colour: PAINT.bulb,
    });
  }
  return part;
}

/** Two engines, which are full of water. */
function tail(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    part.add(
      'metal',
      lathe(
        [
          [0.13, 0],
          [0.15, 0.06],
          [0.12, 0.12],
          [0.14, 0.18],
          [0.24, 0.42],
          [0.21, 0.42],
          [0.1, 0.16],
          [0, 0.16],
        ],
        pick(detail, 28, 14, 7),
      ),
      { at: [side * 0.42, 0.24, 1.98], turn: [Math.PI / 2, 0, 0], colour: SILVER },
    );
    part.add('glow', new CylinderGeometry(0.15, 0.06, 0.1, pick(detail, 20, 10, 6)), {
      at: [side * 0.42, 0.24, 2.3],
      turn: [Math.PI / 2, 0, 0],
      colour: '#7fd8ff',
    });
    if (detail < 2) {
      part.add('gloss', new TorusGeometry(0.155, 0.02, 6, 22), {
        at: [side * 0.42, 0.24, 2.06],
        colour: YELLOW,
      });
    }
  }
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.5,
} satisfies ModelSource;
