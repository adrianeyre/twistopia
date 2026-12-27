import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { block, runningGear, sides } from '../kit/coaster.ts';
import type { CarLook } from '../kit/coaster.ts';
import { PAINT, bar, lathe, rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [GREEN, DARK, CREAM, IRON, SPIRIT] = ['#24493f', '#16302a', '#d8cda6', '#262b2c', '#8effd2'];
const LOOK: CarLook = {
  style: 'indoor',
  frame: IRON,
  wheel: '#6b2f2a',
  seat: '#5a2430',
  padding: '#7c3644',
  bar: PAINT.brass,
  holds: 'lap',
  floor: 0.66,
};

/** An open carriage in faded green and cream, with brass lamps at its corners. */
function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  sides(
    part,
    {
      edge: [
        [-1.24, 1.08],
        [-1.05, 0.98],
        [-0.62, 0.78],
        [-0.1, 0.84],
        [0.12, 0.98],
        [0.5, 0.78],
        [0.98, 0.98],
        [1.24, 1.16],
      ],
      bottom: [
        [-1.24, 0.14],
        [1.24, 0.14],
      ],
      half: 0.82,
      colour: GREEN,
      trim: PAINT.brass,
    },
    detail,
  );
  for (const z of [-1.2, 1.2]) {
    part.add('wood', rounded([1.56, z > 0 ? 0.98 : 0.86, 0.08], 0.03, detail), {
      at: [0, z > 0 ? 0.64 : 0.58, z],
      colour: DARK,
    });
    if (detail < 2) {
      bar(
        part,
        'gold',
        [-0.74, z > 0 ? 1.15 : 1.03, z],
        [0.74, z > 0 ? 1.15 : 1.03, z],
        0.03,
        PAINT.brass,
        detail,
      );
    }
  }
  for (const side of [-1, 1]) {
    // Panels with thin gold lines, as on an old railway carriage.
    if (detail < 2) {
      bar(
        part,
        'gold',
        [side * 0.86, 0.6, -1.2],
        [side * 0.86, 0.6, 1.2],
        0.014,
        PAINT.brass,
        detail,
      );
      for (const z of [-0.88, -0.3, 0.3, 0.88]) {
        const out = side * 0.862;
        for (const [a, b] of [
          [
            [-0.22, 0.2],
            [0.22, 0.2],
          ],
          [
            [-0.22, 0.52],
            [0.22, 0.52],
          ],
          [
            [-0.22, 0.2],
            [-0.22, 0.52],
          ],
          [
            [0.22, 0.2],
            [0.22, 0.52],
          ],
        ] as const) {
          bar(part, 'gold', [out, a[1], z + a[0]], [out, b[1], z + b[0]], 0.009, PAINT.brass, 1);
        }
      }
      block(part, 'gloss', [0.02, 0.1, 2.42], [side * 0.852, 0.665, 0], CREAM, detail);
      // A footboard, and a grab rail beside each door.
      block(part, 'wood', [0.16, 0.05, 2.2], [side * 0.9, 0.12, 0], '#5a4433', detail);
      for (const z of [-0.02, 1.02]) {
        part.add(
          'gold',
          tube(
            [
              [side * 0.86, 0.5, z],
              [side * 0.93, 0.56, z],
              [side * 0.93, 0.84, z],
              [side * 0.86, 0.9, z],
            ],
            0.014,
            detail,
          ),
          { colour: PAINT.brass },
        );
      }
    }
    // Lamps with a cold light, on the back corners where nobody reaches them.
    part.add('metal', new CylinderGeometry(0.02, 0.02, 0.22, pick(detail, 8, 5, 4)), {
      at: [side * 0.78, 1.22, 1.22],
      colour: IRON,
    });
    part.add('glow', new CylinderGeometry(0.07, 0.055, 0.17, pick(detail, 10, 7, 5)), {
      at: [side * 0.78, 1.4, 1.22],
      colour: SPIRIT,
    });
    part.add('gold', new CylinderGeometry(0.02, 0.1, 0.08, pick(detail, 10, 7, 5)), {
      at: [side * 0.78, 1.52, 1.22],
      colour: PAINT.brass,
    });
  }
  return part;
}

/** The front of a small steam engine, kept low so that the riders can see over it. */
function nose(detail: Detail): Part {
  const part = new Part();
  const round = pick(detail, 32, 18, 9);
  part.add('gloss', new CylinderGeometry(0.42, 0.42, 1.0, round), {
    at: [0, 0.6, -1.76],
    turn: [Math.PI / 2, 0, 0],
    colour: GREEN,
  });
  part.add('gloss', new CylinderGeometry(0.45, 0.45, 0.34, round), {
    at: [0, 0.6, -2.3],
    turn: [Math.PI / 2, 0, 0],
    colour: IRON,
  });
  part.add(
    'gloss',
    lathe(
      [
        [0.42, 0],
        [0.38, 0.06],
        [0.2, 0.12],
        [0, 0.14],
      ],
      round,
    ),
    {
      at: [0, 0.6, -2.46],
      turn: [-Math.PI / 2, 0, 0],
      colour: '#363c3d',
    },
  );
  for (const z of [-2.12, -1.72, -1.34]) {
    part.add('gold', new TorusGeometry(0.43, 0.022, pick(detail, 8, 5, 3), round), {
      at: [0, 0.6, z],
      colour: PAINT.brass,
    });
  }
  // Chimney, dome, and a headlamp with a face of green light.
  part.add(
    'gloss',
    lathe(
      [
        [0.12, 0],
        [0.1, 0.06],
        [0.09, 0.2],
        [0.14, 0.3],
        [0.12, 0.32],
        [0, 0.3],
      ],
      pick(detail, 18, 10, 6),
    ),
    {
      at: [0, 0.98, -2.28],
      colour: IRON,
    },
  );
  part.add('gold', new SphereGeometry(0.13, pick(detail, 18, 10, 6), pick(detail, 10, 6, 4)), {
    at: [0, 1.0, -1.74],
    size: [1, 0.9, 1],
    colour: PAINT.brass,
  });
  part.add('metal', new CylinderGeometry(0.19, 0.16, 0.2, pick(detail, 20, 12, 7)), {
    at: [0, 0.62, -2.62],
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.brass,
  });
  part.add('glow', new SphereGeometry(0.16, pick(detail, 18, 10, 6), pick(detail, 10, 6, 4)), {
    at: [0, 0.62, -2.72],
    size: [1, 1, 0.4],
    colour: SPIRIT,
  });
  part.box('metal', [1.5, 0.16, 0.16], { at: [0, 0.2, -2.38], colour: '#7a2b26' });
  part.box('metal', [1.3, 0.1, 1.1], { at: [0, 0.2, -1.85], colour: IRON });
  for (const side of [-1, 1]) {
    // Buffers, and a cylinder with its rod low on each side.
    bar(
      part,
      'metal',
      [side * 0.55, 0.22, -2.44],
      [side * 0.55, 0.22, -2.66],
      0.05,
      PAINT.steel,
      detail,
    );
    part.add('metal', new CylinderGeometry(0.13, 0.13, 0.05, pick(detail, 18, 10, 6)), {
      at: [side * 0.55, 0.22, -2.68],
      turn: [Math.PI / 2, 0, 0],
      colour: PAINT.steel,
    });
    part.add('gloss', new CylinderGeometry(0.13, 0.13, 0.5, pick(detail, 16, 9, 6)), {
      at: [side * 0.62, 0.36, -2.06],
      turn: [Math.PI / 2, 0, 0],
      colour: GREEN,
    });
    if (detail < 2) {
      bar(
        part,
        'metal',
        [side * 0.62, 0.36, -1.82],
        [side * 0.62, 0.32, -1.3],
        0.03,
        PAINT.steel,
        detail,
      );
      bar(
        part,
        'gold',
        [side * 0.46, 0.78, -2.3],
        [side * 0.46, 0.78, -1.3],
        0.016,
        PAINT.brass,
        detail,
      );
    }
  }
  if (detail < 2) {
    // The slats of a cowcatcher.
    for (let slat = -4; slat <= 4; slat++) {
      bar(
        part,
        'metal',
        [slat * 0.15, 0.16, -2.44],
        [slat * 0.1, -0.02 + Math.abs(slat) * 0.012, -2.66],
        0.018,
        '#7a2b26',
        detail,
      );
    }
  }
  return part;
}

/** A small platform at the back, with a rail and a red lamp for whatever follows. */
function tail(detail: Detail): Part {
  const part = new Part();
  part.box('wood', [1.5, 0.07, 0.55], { at: [0, 0.24, 1.5], colour: '#5a4433' });
  for (const [a, b] of [
    [
      [-0.74, 0.86, 1.24],
      [-0.74, 0.86, 1.74],
    ],
    [
      [0.74, 0.86, 1.24],
      [0.74, 0.86, 1.74],
    ],
    [
      [-0.74, 0.86, 1.74],
      [0.74, 0.86, 1.74],
    ],
  ] as const) {
    bar(part, 'gold', a, b, 0.024, PAINT.brass, detail);
  }
  for (let post = 0; post <= pick(detail, 10, 5, 2); post++) {
    const x = -0.74 + (post / pick(detail, 10, 5, 2)) * 1.48;
    bar(part, 'metal', [x, 0.26, 1.74], [x, 0.86, 1.74], 0.014, IRON, detail);
  }
  part.add('metal', new CylinderGeometry(0.13, 0.13, 0.12, pick(detail, 16, 10, 6)), {
    at: [0, 0.6, 1.8],
    turn: [Math.PI / 2, 0, 0],
    colour: IRON,
  });
  part.add('glow', new SphereGeometry(0.105, pick(detail, 14, 9, 6), pick(detail, 9, 6, 4)), {
    at: [0, 0.6, 1.87],
    size: [1, 1, 0.4],
    colour: '#ff5a48',
  });
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.55,
} satisfies ModelSource;
