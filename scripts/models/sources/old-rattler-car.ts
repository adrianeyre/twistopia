import { ConeGeometry, SphereGeometry } from 'three';
import { cowl, runningGear, sides } from '../kit/coaster.ts';
import type { CarLook } from '../kit/coaster.ts';
import { PAINT, rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blend, carve, egg, limb, mirrored, sculpt, slab } from '../kit/sculpt.ts';

const [SAND, CLAY, DARK, BELLY] = ['#d2a058', '#9c4a24', '#4a2616', '#f0d9a6'];
const LOOK: CarLook = {
  style: 'wooden',
  frame: '#3b2a20',
  wheel: '#26201c',
  seat: '#5a2f1d',
  padding: '#8a4c2b',
  bar: '#1d1a18',
  holds: 'lap',
  floor: 0.7,
};

/** Diamonds down each side, as on the snake that the Coaster is named after. */
const scales = (y: number, z: number): string => {
  if (y < 0.36) return BELLY;
  const place = Math.abs((((z + 1.35) / 0.68) % 1) - 0.5) * 2;
  const height = Math.abs(y - 0.68) / 0.3;
  const from = place + height;
  return from < 0.45 ? DARK : from < 0.78 ? CLAY : from < 0.92 ? BELLY : SAND;
};

function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  sides(
    part,
    {
      edge: [
        [-1.36, 0.8],
        [-1.05, 0.98],
        [-0.7, 0.86],
        [-0.3, 0.84],
        [0, 0.98],
        [0.35, 0.84],
        [0.8, 0.86],
        [1.1, 0.98],
        [1.34, 0.8],
      ],
      bottom: [
        [-1.3, 0.16],
        [1.3, 0.16],
      ],
      half: 0.76,
      colour: SAND,
      trim: BELLY,
      trimMaterial: 'gloss',
    },
    detail,
  );
  // The diamonds are a skin of small scales, laid over the panel in rows.
  const [rows, columns] = [pick(detail, 9, 5, 2), pick(detail, 34, 17, 8)];
  for (const side of [-1, 1]) {
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const y = 0.24 + ((row + 0.5) / rows) * 0.58;
        const z = -1.27 + ((column + (row % 2 ? 0.75 : 0.25)) / columns) * 2.54;
        part.box('gloss', [0.03, (0.62 / rows) * 1.1, 2.5 / columns], {
          at: [side * 0.79, y, z],
          turn: [0, 0, side * 0.1],
          colour: scales(y, z),
          vary: 0.06,
        });
      }
    }
  }
  for (const z of [-1.28, 1.26]) {
    part.add('gloss', rounded([1.46, 0.62, 0.08], 0.03, detail), {
      at: [0, 0.52, z],
      colour: CLAY,
    });
  }
  return part;
}

function nose(detail: Detail): Part {
  const part = new Part();
  const head = carve(
    0.04,
    blend(
      0.1,
      egg([0, 0.62, -1.62], [0.56, 0.28, 0.46]),
      egg([0, 0.58, -2.12], [0.34, 0.17, 0.32]),
      mirrored(egg([0.36, 0.6, -1.55], [0.24, 0.24, 0.32])),
      mirrored(limb([0.2, 0.84, -1.82], [0.4, 0.82, -1.5], 0.07, 0.05)),
      // The lower jaw hangs open, ready to bite.
      limb([0, 0.28, -1.45], [0, 0.16, -2.1], 0.24, 0.15),
      mirrored(limb([0.24, 0.32, -1.4], [0.14, 0.17, -2.06], 0.13, 0.08)),
    ),
    slab([0, 0.36, -1.98], [0.24, 0.07, 0.42], 0.05),
    mirrored(egg([0.1, 0.66, -2.4], [0.03, 0.025, 0.05])),
  );
  part.add(
    'gloss',
    sculpt(
      head,
      [-0.75, -0.08, -2.55],
      [0.75, 1.05, -1.1],
      pick(detail, 0.028, 0.06, 0.13),
      (x, y, z) => {
        if (y < 0.44 && y > 0.24 && z < -1.62 && Math.abs(x) < 0.28) return '#a33a3a';
        if (y < 0.34) return BELLY;
        const stripe = Math.abs(x) + (z + 2.4) * 0.35;
        return stripe > 0.32 && stripe < 0.42 ? DARK : y > 0.78 && z > -1.7 ? CLAY : SAND;
      },
    ),
  );
  for (const side of [-1, 1]) {
    part.add('glow', new SphereGeometry(0.075, pick(detail, 16, 8, 5), pick(detail, 10, 6, 4)), {
      at: [side * 0.36, 0.72, -1.9],
      colour: '#ffb21e',
    });
    if (detail === 2) continue;
    part.add('gloss', rounded([0.02, 0.12, 0.03], 0.01, detail), {
      at: [side * 0.4, 0.72, -1.965],
      turn: [0, side * -0.6, 0],
      colour: '#120d0a',
    });
    part.add('gloss', new ConeGeometry(0.034, 0.26, pick(detail, 12, 6, 4)), {
      at: [side * 0.17, 0.35, -2.24],
      turn: [Math.PI - 0.2, 0, 0],
      colour: PAINT.white,
    });
  }
  if (detail < 2) {
    // A forked tongue, tasting the air.
    const fork = (side: number): [number, number, number][] => [
      [0, 0.27, -1.9],
      [0, 0.25, -2.3],
      [side * 0.02, 0.27, -2.46],
      [side * 0.09, 0.32, -2.62],
    ];
    for (const side of [-1, 1])
      part.add('gloss', tube(fork(side), 0.02, detail), { colour: '#c22b30' });
  }
  return part;
}

/** The rattle on the last car. */
function tail(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    cowl(
      [
        [1.25, 0.5, 0.25, 0.9],
        [1.5, 0.32, 0.36, 0.86],
        [1.8, 0.17, 0.55, 0.88],
        [2.0, 0.13, 0.72, 0.98],
      ],
      detail,
    ),
    { colour: (_, y, z) => (Math.sin(z * 22) > 0.3 ? DARK : y < 0.5 ? BELLY : SAND) },
  );
  for (let ring = 0; ring < 6; ring++) {
    part.add(
      'gloss',
      new SphereGeometry(0.17 - ring * 0.018, pick(detail, 14, 8, 5), pick(detail, 9, 5, 3)),
      {
        at: [0, 0.92 + ring * 0.1, 2.06 + ring * 0.05],
        size: [1, 0.55, 1],
        turn: [0.4, 0, 0],
        colour: ring % 2 ? '#c9a15f' : '#8c6233',
      },
    );
  }
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.6,
} satisfies ModelSource;
