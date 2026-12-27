import { block, runningGear, sides } from '../kit/coaster.ts';
import type { CarLook, Point } from '../kit/coaster.ts';
import { drum, mushrooms, wire } from '../kit/coasters.ts';
import { bar, beam, lantern, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [TEAL, PATINA, RUST, PLANK, DARK] = ['#5f7f78', '#7fa399', '#8f5638', '#8f8263', '#4d4a42'];
const LOOK: CarLook = {
  style: 'mine',
  frame: '#3a3730',
  wheel: RUST,
  seat: '#4a3f30',
  padding: '#6b7a5a',
  bar: '#b0a48a',
  holds: 'lap',
  floor: 0.62,
};

/** An old iron tub. Rust climbs from its foot, and boards cover the holes. */
function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  sides(
    part,
    {
      edge: [
        [-1.28, 0.98],
        [-0.8, 0.93],
        [-0.2, 0.9],
        [0.3, 0.86],
        [0.8, 0.93],
        [1.28, 0.99],
      ],
      bottom: [
        [-1.0, 0.18],
        [1.0, 0.18],
      ],
      half: 0.72,
      material: 'metal',
      colour: TEAL,
      trim: DARK,
      trimMaterial: 'metal',
    },
    detail,
  );
  for (const [z, turn] of [
    [-1.14, -0.18],
    [1.14, 0.18],
  ] as const) {
    part.add('metal', rounded([1.38, 0.8, 0.07], 0.02, detail), {
      at: [0, 0.57, z],
      turn: [turn, 0, 0],
      colour: TEAL,
    });
  }
  for (const side of [-1, 1]) {
    const x = side * 0.735;
    // A rusty skirt, held with rivets.
    block(part, 'metal', [0.06, 0.2, 2.1], [x, 0.27, 0], RUST, detail);
    if (detail === 2) continue;
    for (let rivet = 0; rivet < 9; rivet++) {
      block(
        part,
        'metal',
        [0.04, 0.045, 0.045],
        [side * 0.77, 0.3, -0.92 + rivet * 0.23],
        DARK,
        detail,
      );
    }
    for (const z of [-0.98, 0.98]) {
      block(part, 'metal', [0.05, 0.72, 0.1], [x + side * 0.01, 0.56, z], PATINA, detail, [
        Math.sign(z) * 0.24,
        0,
        0,
      ]);
    }
    // Odd boards nailed over the holes.
    for (const [y, z, turn, long] of [
      [0.6, -0.36, 0.16, 0.92],
      [0.76, -0.2, -0.1, 0.78],
      [0.58, 0.56, -0.24, 0.66],
    ] as const) {
      block(part, 'wood', [0.05, 0.13, long], [side * 0.765, y, z], PLANK, detail, [turn, 0, 0]);
      for (const end of [-1, 1]) {
        const reach = end * (long / 2 - 0.07);
        block(
          part,
          'metal',
          [0.03, 0.03, 0.03],
          [side * 0.795, y - Math.sin(turn) * reach, z + Math.cos(turn) * reach],
          DARK,
          detail,
        );
      }
    }
    const shelf = new Part();
    mushrooms(shelf, [0, 0, 0], 0.17, detail);
    part.join(shelf, { at: [side * 0.79, 0.37, 0.74], turn: [0, side * 0.6, 0] });
  }
  return part;
}

/** A timber buffer, with the lamp that the last miner left behind. */
function nose(detail: Detail): Part {
  const part = new Part();
  for (const x of [-0.4, 0.4]) {
    beam(part, [x, 0.34, -1.1], [x, 0.34, -1.98], 0.17, '#7a6a4c');
  }
  for (const [y, shade] of [
    [0.3, PLANK],
    [0.55, '#7f7356'],
    [0.8, '#9a8c6a'],
  ] as const) {
    block(
      part,
      'wood',
      [1.36 - Math.abs(y - 0.55) * 0.5, 0.22, 0.14],
      [0, y, -1.96],
      shade,
      detail,
    );
  }
  block(part, 'metal', [0.12, 0.78, 0.05], [-0.46, 0.55, -2.05], RUST, detail);
  block(part, 'metal', [0.12, 0.78, 0.05], [0.46, 0.55, -2.05], RUST, detail);
  for (const x of [-0.44, 0.44]) {
    beam(part, [x, 0.8, -1.9], [x * 0.9, 0.42, -1.24], 0.1, '#7a6a4c');
  }
  // The lamp hangs in front, from a bent hook.
  part.add(
    'metal',
    wire(
      [
        [0, 0.86, -1.94],
        [0, 1.16, -1.98],
        [0, 1.28, -2.12],
        [0, 1.22, -2.28],
        [0, 1.12, -2.3],
      ],
      0.028,
      detail,
    ),
    { colour: DARK },
  );
  lantern(part, [0, 0.84, -2.3], 0.42, detail);
  if (detail === 2) return part;
  // Two old picks lie across the top.
  for (const side of [-1, 1]) {
    bar(
      part,
      'wood',
      [side * 0.42, 0.95, -1.35],
      [side * -0.12, 0.97, -1.85],
      0.028,
      '#a08a62',
      detail,
    );
    part.add(
      'metal',
      wire(
        [
          [side * 0.3 - 0.22 * side, 0.98, -2.02],
          [side * -0.14, 1.0, -1.86],
          [side * -0.38, 0.98, -1.76],
        ],
        0.035,
        detail,
      ),
      { colour: '#8f9a96' },
    );
  }
  block(part, 'wood', [0.92, 0.06, 0.7], [0, 0.9, -1.55], '#7f7356', detail);
  mushrooms(part, [-0.5, 0.9, -1.92], 0.17, detail);
  mushrooms(part, [0.52, 0.9, -1.9], 0.2, detail);
  return part;
}

/** A coil of old rope, and more mushrooms than anybody planted. */
function tail(detail: Detail): Part {
  const part = new Part();
  for (const x of [-0.4, 0.4]) {
    beam(part, [x, 0.3, 1.1], [x, 0.3, 1.95], 0.15, '#7a6a4c');
  }
  block(part, 'wood', [1.16, 0.08, 0.84], [0, 0.42, 1.6], PLANK, detail);
  const turns = pick(detail, 5, 3, 1);
  for (let turn = 0; turn < turns; turn++) {
    const points: Point[] = Array.from({ length: 17 }, (_, index) => {
      const angle = (index / 16) * Math.PI * 2;
      const radius = 0.29 + (turn % 2) * 0.02;
      return [
        Math.cos(angle) * radius - 0.1,
        0.51 + (turn * 0.34) / turns,
        1.6 + Math.sin(angle) * radius,
      ];
    });
    part.add('cloth', wire(points, pick(detail, 0.045, 0.06, 0.16), detail), {
      colour: turn % 2 ? '#c2ac7c' : '#ad9768',
    });
  }
  mushrooms(part, [-0.1, 0.46, 1.6], 0.42, detail);
  mushrooms(part, [0.42, 0.46, 1.78], 0.22, detail);
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    drum(part, 'metal', [side * 0.4, 0.3, 1.98], 0.11, 0.08, RUST, detail);
    part.add('bulb', rounded([0.09, 0.09, 0.05], 0.03, detail), {
      at: [side * 0.4, 0.3, 2.03],
      colour: '#ff7a5a',
    });
  }
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.6,
} satisfies ModelSource;
