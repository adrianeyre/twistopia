import { ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { block, runningGear, sides } from '../kit/coaster.ts';
import type { CarLook } from '../kit/coaster.ts';
import { PAINT, bar, lantern, rounded, tube } from '../kit/fairground.ts';
import { rough } from '../kit/indoor.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blend, carve, egg, limb, mirrored, sculpt, slab } from '../kit/sculpt.ts';

const [STONE, PALE, SHADOW, BRONZE, JADE] = ['#a08a66', '#c4ad82', '#5d4c37', '#b0803c', '#3fd6b0'];
const LOOK: CarLook = {
  style: 'indoor',
  frame: '#3a3027',
  wheel: '#6b4a2c',
  seat: '#5c2f26',
  padding: '#7b4334',
  bar: BRONZE,
  holds: 'lap',
  floor: 0.62,
};

/** A stone chest on wheels. Whoever it was carved for is not using it. */
function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  sides(
    part,
    {
      edge: [
        [-1.22, 0.96],
        [-0.7, 0.8],
        [-0.1, 0.8],
        [0.4, 0.8],
        [0.9, 0.98],
        [1.22, 1.14],
      ],
      bottom: [
        [-1.02, 0.18],
        [1.02, 0.18],
      ],
      half: 0.78,
      material: 'matte',
      colour: (x, y, z) =>
        Math.sin(z * 9 + y * 4) + Math.sin(x + y * 17) > 1.2 ? '#93805e' : STONE,
      trim: BRONZE,
      trimMaterial: 'metal',
    },
    detail,
  );
  for (const [z, high] of [
    [-1.12, 0.72],
    [1.14, 0.9],
  ] as const) {
    part.add('matte', rounded([1.46, high, 0.12], 0.03, detail), {
      at: [0, 0.22 + high / 2, z],
      turn: [z > 0 ? 0.12 : -0.12, 0, 0],
      colour: STONE,
    });
  }
  for (const side of [-1, 1]) {
    // Bronze straps with big rivets.
    for (const z of [-0.84, 0.06, 0.8]) {
      block(part, 'metal', [0.05, 0.6, 0.12], [side * 0.8, 0.48, z], BRONZE, detail);
      if (detail === 2) continue;
      for (const y of [0.26, 0.48, 0.7]) {
        part.add('metal', new SphereGeometry(0.032, 8, 6), {
          at: [side * 0.83, y, z],
          colour: '#d9a75c',
        });
      }
    }
    if (detail === 2) continue;
    // Signs cut into the stone, with a cold light at the bottom of them.
    for (let sign = 0; sign < 6; sign++) {
      const z = -0.62 + (sign % 3) * 0.23 + (sign > 2 ? 0.87 : 0);
      for (let stroke = 0; stroke < 3; stroke++) {
        const isFlat = rough(sign, stroke) > 0.5;
        const shift = (stroke - 1) * 0.07;
        block(
          part,
          'glow',
          isFlat ? [0.012, 0.022, 0.13] : [0.012, 0.15, 0.022],
          [side * 0.807, 0.48 + (isFlat ? shift : 0), z + (isFlat ? 0 : shift)],
          JADE,
          detail,
        );
      }
    }
    // A lantern swings from an iron hook at the back corner.
    part.add(
      'metal',
      tube(
        [
          [side * 0.76, 0.9, 1.2],
          [side * 0.8, 1.35, 1.24],
          [side * 0.88, 1.5, 1.24],
          [side * 0.95, 1.42, 1.24],
        ],
        0.02,
        detail,
      ),
      { colour: PAINT.iron },
    );
    lantern(part, [side * 0.95, 1.26, 1.24], 0.26, detail);
  }
  return part;
}

/** The stone face of a guardian, which clears the way. */
function nose(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.036, 0.06, 0.12);
  const face = carve(
    0.03,
    blend(
      0.07,
      slab([0, 0.52, -1.62], [0.62, 0.4, 0.46], 0.14),
      egg([0, 0.5, -1.98], [0.44, 0.42, 0.3]),
      mirrored(limb([0.06, 0.68, -2.2], [0.42, 0.78, -2.05], 0.075, 0.06)),
      limb([0, 0.7, -2.22], [0, 0.48, -2.32], 0.06, 0.085),
      limb([-0.2, 0.2, -2.12], [0.2, 0.2, -2.12], 0.11),
    ),
    mirrored(egg([0.2, 0.6, -2.28], [0.12, 0.07, 0.1])),
    limb([-0.2, 0.345, -2.28], [0.2, 0.345, -2.28], 0.035),
  );
  part.add(
    'matte',
    sculpt(face, [-0.75, 0.02, -2.5], [0.75, 1.05, -1.1], cell, (x, y, z) =>
      z < -2.1 && Math.hypot(Math.abs(x) - 0.2, (y - 0.6) * 1.6) < 0.11 ? SHADOW : PALE,
    ),
  );
  for (const side of [-1, 1]) {
    part.add('glow', new SphereGeometry(0.05, pick(detail, 12, 8, 5), pick(detail, 8, 5, 4)), {
      at: [side * 0.2, 0.6, -2.2],
      size: [1.3, 0.8, 0.8],
      colour: JADE,
    });
    // Curled horns like those of a ram, and bronze plates down the cheeks.
    part.add(
      'metal',
      tube(
        Array.from({ length: 9 }, (_, step): [number, number, number] => {
          const angle = step * 0.62 - 0.3;
          const radius = 0.3 - step * 0.022;
          return [
            side * (0.56 + step * 0.022),
            0.66 + Math.sin(angle) * radius,
            -1.72 + Math.cos(angle) * radius * -1,
          ];
        }),
        0.07,
        detail,
      ),
      { colour: BRONZE },
    );
    if (detail < 2) {
      block(part, 'metal', [0.05, 0.4, 0.1], [side * 0.43, 0.42, -2.06], BRONZE, detail, [
        0,
        side * 0.5,
        0,
      ]);
    }
  }
  // A band across the forehead with a stone set in it.
  part.add(
    'metal',
    new TorusGeometry(0.46, 0.04, pick(detail, 8, 5, 3), pick(detail, 26, 14, 8), Math.PI),
    {
      at: [0, 0.84, -1.86],
      turn: [Math.PI / 2, 0, Math.PI],
      size: [1, 0.86, 1],
      colour: BRONZE,
    },
  );
  part.add('glow', new CylinderGeometry(0.075, 0.075, 0.07, pick(detail, 8, 6, 4)), {
    at: [0, 0.87, -2.26],
    turn: [Math.PI / 2, 0, 0],
    colour: '#ff9a3c',
  });
  if (detail < 2) {
    for (let tooth = -2; tooth <= 2; tooth++) {
      part.add('matte', new ConeGeometry(0.04, 0.11, 6), {
        at: [tooth * 0.08, 0.34, -2.26 + Math.abs(tooth) * 0.02],
        turn: [tooth % 2 ? 0 : Math.PI, 0, 0],
        colour: '#efe2c2',
      });
    }
    bar(part, 'metal', [-0.5, 0.14, -1.8], [0.5, 0.14, -1.8], 0.05, PAINT.iron, detail);
  }
  return part;
}

/** A heavy lid that has slid half-way off the back. */
function tail(detail: Detail): Part {
  const part = new Part();
  part.add('matte', rounded([1.2, 0.14, 0.72], 0.04, detail), {
    at: [0, 0.7, 1.44],
    turn: [0.95, 0, 0.06],
    colour: PALE,
  });
  block(part, 'metal', [0.12, 0.05, 0.74], [0, 0.76, 1.5], BRONZE, detail, [0.95, 0, 0.06]);
  part.add('glow', new CylinderGeometry(0.13, 0.13, 0.05, pick(detail, 16, 10, 6)), {
    at: [0, 0.79, 1.53],
    turn: [0.95, 0, 0.06],
    colour: JADE,
  });
  for (const side of [-1, 1]) {
    bar(
      part,
      'metal',
      [side * 0.5, 0.34, 1.2],
      [side * 0.42, 0.36, 1.62],
      0.03,
      PAINT.iron,
      detail,
    );
  }
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.55,
} satisfies ModelSource;
