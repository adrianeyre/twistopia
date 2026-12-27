import { block, cowl, runningGear } from '../kit/coaster.ts';
import type { CarLook } from '../kit/coaster.ts';
import { PAINT, bar, rounded, tube } from '../kit/fairground.ts';
import { Part } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [BLUE, WHITE, ORANGE] = ['#1d7fb4', '#f4f8fa', '#f07a26'];
const LOOK: CarLook = {
  style: 'steel',
  frame: '#2c3a44',
  wheel: '#22303a',
  seat: '#26323c',
  padding: '#3c4d5a',
  bar: ORANGE,
  holds: 'shoulder',
  floor: 0.66,
};
type Point = [number, number, number];

/** Slanting bands of colour, as on a racing bobsleigh. */
const stripes = (y: number, z: number): string => {
  const place = z + y * 0.9;
  if (place > 0.55 && place < 0.78) return ORANGE;
  if (place > 0.78 && place < 0.9) return WHITE;
  return y < 0.34 ? WHITE : BLUE;
};

function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  const open = { from: 0.46, to: 1.04 };
  part.add(
    'gloss',
    cowl(
      [
        [-1.36, 0.6, 0.1, 1.24],
        [-0.9, 0.8, 0.06, 1.36],
        [0.2, 0.84, 0.06, 1.36],
        [1.0, 0.8, 0.08, 1.4],
        [1.36, 0.7, 0.14, 1.3],
      ],
      detail,
      2.5,
      open,
    ),
    { colour: (_, y, z) => stripes(y, z) },
  );
  part.add('gloss', rounded([1.1, 0.6, 0.07], 0.03, detail), {
    at: [0, 0.48, -1.32],
    colour: BLUE,
  });
  part.add('gloss', rounded([1.3, 0.6, 0.07], 0.03, detail), { at: [0, 0.5, 1.32], colour: BLUE });
  for (const side of [-1, 1]) {
    // A steel runner curls up at the front of every sleigh.
    const runner: Point[] = [
      [side * 0.8, 0.34, -1.52],
      [side * 0.8, 0.1, -1.4],
      [side * 0.82, 0.0, -1.1],
      [side * 0.82, 0.0, 1.1],
      [side * 0.8, 0.06, 1.3],
    ];
    part.add('metal', tube(runner, 0.035, detail), { colour: PAINT.steel });
    if (detail === 2) continue;
    for (const z of [-0.8, 0.1, 0.95]) {
      bar(
        part,
        'metal',
        [side * 0.62, 0.24, z],
        [side * 0.82, 0.02, z],
        0.025,
        PAINT.steel,
        detail,
      );
    }
    // Push handles.
    part.add(
      'metal',
      tube(
        [
          [side * 0.82, 0.62, -0.16],
          [side * 0.93, 0.68, -0.12],
          [side * 0.93, 0.68, 0.16],
          [side * 0.82, 0.62, 0.2],
        ],
        0.022,
        detail,
      ),
      { colour: ORANGE },
    );
  }
  return part;
}

function nose(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    cowl(
      [
        [-2.62, 0.02, 0.34, 0.4],
        [-2.5, 0.2, 0.2, 0.54],
        [-2.1, 0.42, 0.1, 0.78],
        [-1.7, 0.54, 0.08, 0.96],
        [-1.32, 0.62, 0.1, 0.98],
      ],
      detail,
      2.2,
    ),
    {
      colour: (x, y, z) =>
        z < -2.44 ? ORANGE : Math.abs(x) < 0.1 && y > 0.4 ? WHITE : y < 0.3 ? WHITE : BLUE,
    },
  );
  // A low screen that keeps the snow off.
  part.add(
    'glass',
    cowl(
      [
        [-1.98, 0.02, 0.82, 0.84],
        [-1.7, 0.3, 0.8, 1.04],
        [-1.42, 0.42, 0.8, 1.1],
      ],
      detail,
      2.2,
    ),
    { colour: '#a9d8ea' },
  );
  for (const side of [-1, 1]) {
    block(part, 'glow', [0.05, 0.05, 0.34], [side * 0.44, 0.42, -2.04], '#bff0ff', detail, [
      0,
      side * -0.26,
      0,
    ]);
    part.add(
      'metal',
      tube(
        [
          [side * 0.44, 0.44, -2.62],
          [side * 0.46, 0.14, -2.56],
          [side * 0.48, 0.02, -2.2],
          [side * 0.5, 0.04, -1.5],
        ],
        0.035,
        detail,
      ),
      { colour: PAINT.steel },
    );
  }
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail) }),
  shading: 0.55,
} satisfies ModelSource;
