import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { block, runningGear, sides } from '../kit/coaster.ts';
import type { CarLook } from '../kit/coaster.ts';
import { PAINT, bar, lathe, rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [RED, BLUE, YELLOW, CREAM] = ['#d1382c', '#2f73c8', '#f7c331', '#fbf1d8'];
const LOOK: CarLook = {
  style: 'junior',
  frame: '#3a3f45',
  wheel: YELLOW,
  seat: '#8a5a34',
  padding: '#b27a48',
  bar: RED,
  holds: 'lap',
  floor: 0.5,
};

/** An open carriage, painted like a wooden toy. */
function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  sides(
    part,
    {
      edge: [
        [-1.02, 0.92],
        [-0.78, 0.94],
        [-0.55, 0.74],
        [0.35, 0.74],
        [0.6, 0.94],
        [1.02, 0.92],
      ],
      bottom: [
        [-1.02, 0.18],
        [1.02, 0.18],
      ],
      half: 0.64,
      colour: (_, y) => (y > 0.52 ? CREAM : BLUE),
      trim: RED,
      trimMaterial: 'gloss',
    },
    detail,
  );
  for (const z of [-1, 1]) {
    part.add('gloss', rounded([1.24, 0.74, 0.08], 0.035, detail), {
      at: [0, 0.55, z],
      colour: BLUE,
    });
    if (detail < 2) block(part, 'gloss', [1.0, 0.1, 0.02], [0, 0.72, z * 1.045], YELLOW, detail);
  }
  for (const side of [-1, 1]) {
    for (const z of [-0.62, 0.62]) {
      // Big round wheels, like those on a pull-along train.
      const segments = pick(detail, 28, 14, 8);
      part.add('gloss', new CylinderGeometry(0.24, 0.24, 0.08, segments), {
        at: [side * 0.71, 0.24, z],
        turn: [0, 0, Math.PI / 2],
        colour: RED,
      });
      part.add('gloss', new TorusGeometry(0.2, 0.03, pick(detail, 8, 5, 3), segments), {
        at: [side * 0.752, 0.24, z],
        turn: [0, Math.PI / 2, 0],
        colour: YELLOW,
      });
      part.add('gloss', new SphereGeometry(0.06, pick(detail, 12, 7, 5), pick(detail, 8, 5, 3)), {
        at: [side * 0.755, 0.24, z],
        colour: YELLOW,
      });
    }
    if (detail < 2) {
      part.add('gloss', rounded([0.02, 0.05, 1.7], 0.01, detail), {
        at: [side * 0.672, 0.52, 0],
        colour: YELLOW,
      });
    }
  }
  return part;
}

/** The little engine, with a face that is pleased to be on time. */
function nose(detail: Detail): Part {
  const part = new Part();
  const segments = pick(detail, 36, 18, 10);
  const turn = [Math.PI / 2, 0, 0] as const;
  part.add('gloss', new CylinderGeometry(0.4, 0.4, 0.9, segments), {
    at: [0, 0.6, -1.6],
    turn,
    colour: RED,
  });
  part.add('gold', new TorusGeometry(0.4, 0.035, pick(detail, 8, 5, 3), segments), {
    at: [0, 0.6, -2.05],
    colour: YELLOW,
  });
  part.add('gold', new TorusGeometry(0.405, 0.022, pick(detail, 8, 5, 3), segments), {
    at: [0, 0.6, -1.5],
    colour: YELLOW,
  });
  part.add(
    'gloss',
    lathe(
      [
        [0, 0.12],
        [0.2, 0.1],
        [0.34, 0.05],
        [0.4, 0],
      ],
      segments,
    ),
    {
      at: [0, 0.6, -2.05],
      turn: [-Math.PI / 2, 0, 0],
      colour: CREAM,
    },
  );
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(1, pick(detail, 14, 8, 5), pick(detail, 9, 6, 4)), {
      at: [side * 0.14, 0.7, -2.13],
      size: [0.05, 0.075, 0.03],
      colour: '#20262c',
    });
    part.add('gloss', new SphereGeometry(1, pick(detail, 12, 7, 5), pick(detail, 8, 5, 3)), {
      at: [side * 0.24, 0.55, -2.105],
      size: [0.06, 0.045, 0.02],
      colour: '#f2958a',
    });
    part.add('gloss', new CylinderGeometry(0.2, 0.2, 0.08, segments), {
      at: [side * 0.5, 0.2, -1.8],
      turn: [0, 0, Math.PI / 2],
      colour: BLUE,
    });
    part.add('gloss', rounded([0.14, 0.14, 0.1], 0.03, detail), {
      at: [side * 0.34, 0.2, -2.26],
      colour: PAINT.iron,
    });
  }
  if (detail < 2) {
    part.add(
      'gloss',
      tube(
        [
          [-0.13, 0.52, -2.15],
          [0, 0.46, -2.175],
          [0.13, 0.52, -2.15],
        ],
        0.018,
        detail,
      ),
      {
        colour: '#7a2320',
      },
    );
  }
  part.add('gloss', rounded([1.0, 0.16, 1.1], 0.04, detail), { at: [0, 0.2, -1.68], colour: BLUE });
  part.add(
    'gloss',
    lathe(
      [
        [0.1, 0],
        [0.1, 0.16],
        [0.16, 0.26],
        [0.17, 0.3],
        [0.1, 0.3],
        [0, 0.26],
      ],
      segments,
    ),
    {
      at: [0, 0.96, -1.84],
      colour: BLUE,
    },
  );
  part.add(
    'gold',
    lathe(
      [
        [0.12, 0],
        [0.12, 0.08],
        [0.06, 0.15],
        [0, 0.16],
      ],
      segments,
    ),
    {
      at: [0, 0.97, -1.4],
      colour: YELLOW,
    },
  );
  part.add('bulb', new SphereGeometry(0.075, pick(detail, 14, 8, 5), pick(detail, 9, 6, 4)), {
    at: [0, 1.0, -2.08],
    colour: PAINT.bulb,
  });
  bar(part, 'gold', [0, 0.92, -2.0], [0, 0.97, -2.06], 0.03, YELLOW, detail);
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail) }),
  shading: 0.55,
} satisfies ModelSource;
