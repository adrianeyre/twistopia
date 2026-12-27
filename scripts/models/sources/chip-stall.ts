import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, bar, rounded, sheet } from '../kit/fairground.ts';
import { COUNTER, menuBoard } from '../kit/kiosk.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { jar, lights } from '../kit/stands.ts';
import { chips } from '../kit/treats.ts';

/** An old chip van, parked for good. It serves from its side, which faces +Z. */

const MUSTARD = '#e0a526';
const [HALF, FRONT, BACK] = [1.36, 0.86, -0.98];
/** The hatch, from left to right, and the walls below and above it. */
const [LEFT, RIGHT, LINTEL, ROOF] = [-0.62, 1.12, 2.02, 2.36];
const FLOOR = 0.42;

function body(part: Part, detail: Detail): void {
  const wall = (x0: number, x1: number, y0: number, y1: number, z: number, colour: string) =>
    part.add('gloss', rounded([x1 - x0, y1 - y0, 0.08], 0.02, detail), {
      at: [(x0 + x1) / 2, (y0 + y1) / 2, z],
      colour,
    });
  wall(-HALF, HALF, FLOOR, COUNTER - 0.02, FRONT, MUSTARD);
  wall(-HALF, LEFT, COUNTER - 0.02, ROOF, FRONT, PAINT.cream);
  wall(RIGHT, HALF, COUNTER - 0.02, ROOF, FRONT, PAINT.cream);
  wall(LEFT, RIGHT, LINTEL, ROOF, FRONT, PAINT.cream);
  wall(-HALF, HALF, FLOOR, COUNTER - 0.02, BACK, MUSTARD);
  wall(-HALF, HALF, COUNTER - 0.02, ROOF, BACK, PAINT.cream);
  const deep = FRONT - BACK;
  const middle = (FRONT + BACK) / 2;
  for (const side of [-1, 1]) {
    part.add('gloss', rounded([0.08, COUNTER - FLOOR, deep], 0.02, detail), {
      at: [side * HALF, (COUNTER + FLOOR) / 2, middle],
      colour: MUSTARD,
    });
    part.add('gloss', rounded([0.08, ROOF - COUNTER, deep], 0.02, detail), {
      at: [side * HALF, (COUNTER + ROOF) / 2, middle],
      colour: PAINT.cream,
    });
  }
  part.box('metal', [HALF * 2, 0.06, deep], { at: [0, FLOOR, middle], colour: '#6d757c' });
  // Ribs pressed into the metal, as on vans of the time.
  const ribs = pick(detail, 34, 14, 0);
  for (let index = 0; index < ribs; index++) {
    const x = -HALF + 0.05 + ((index + 0.5) / ribs) * (HALF * 2 - 0.1);
    for (const z of [FRONT + 0.045, BACK - 0.045]) {
      part.box('gloss', [0.028, COUNTER - FLOOR - 0.12, 0.022], {
        at: [x, (COUNTER + FLOOR) / 2 - 0.02, z],
        colour: MUSTARD,
      });
    }
  }
  // A red line where the colours meet.
  for (const z of [FRONT + 0.045, BACK - 0.045]) {
    part.box('gloss', [HALF * 2 + 0.03, 0.05, 0.03], {
      at: [0, COUNTER - 0.03, z],
      colour: PAINT.red,
    });
  }
  // The roof is rounded from front to back, with a rain gutter all round.
  part.add(
    'gloss',
    sheet(1, pick(detail, 14, 7, 4), (u, v) => {
      const angle = (v - 0.5) * Math.PI;
      return [
        (u - 0.5) * (HALF * 2 + 0.1),
        ROOF + Math.cos(angle) ** 0.7 * 0.3,
        middle - Math.sin(angle) * (deep / 2 + 0.05),
      ];
    }),
    { colour: PAINT.cream },
  );
  for (const side of [-1, 1]) {
    const cap = sheet(pick(detail, 14, 7, 4), 1, (u, v) => {
      const angle = (u - 0.5) * Math.PI;
      return [
        side * (HALF + 0.05),
        ROOF + Math.cos(angle) ** 0.7 * 0.3 * v,
        middle - side * Math.sin(angle) * (deep / 2 + 0.05),
      ];
    });
    part.add('gloss', cap, { colour: MUSTARD });
  }
  part.add('metal', rounded([HALF * 2 + 0.14, 0.05, deep + 0.14], 0.02, detail), {
    at: [0, ROOF, middle],
    colour: '#c9cdd0',
  });
}

function nose(part: Part, detail: Detail): void {
  // The cab is at the left end, with two lamps, a windscreen and a badge.
  const x = -HALF - 0.045;
  const middle = (FRONT + BACK) / 2;
  part.add('glass', rounded([0.03, 0.62, 1.36], 0.012, detail), {
    at: [x, 1.72, middle],
    colour: '#38474f',
  });
  if (detail === 2) return;
  part.box('gloss', [0.045, 0.66, 0.05], { at: [x - 0.005, 1.72, middle], colour: PAINT.cream });
  for (const side of [-1, 1]) {
    const z = middle + side * 0.62;
    part.add(
      'metal',
      new TorusGeometry(0.13, 0.026, pick(detail, 8, 5, 0), pick(detail, 24, 12, 0)),
      {
        at: [x - 0.02, 0.82, z],
        turn: [0, Math.PI / 2, 0],
        colour: '#d6dadd',
      },
    );
    part.add('bulb', new SphereGeometry(0.115, pick(detail, 16, 8, 0), pick(detail, 10, 5, 0)), {
      at: [x, 0.82, z],
      size: [0.45, 1, 1],
      colour: '#fff3cf',
    });
  }
  for (let slat = 0; slat < 5; slat++) {
    part.add('metal', rounded([0.03, 0.03, 0.72], 0.01, detail), {
      at: [x - 0.01, 0.66 + slat * 0.075, middle],
      colour: '#d6dadd',
    });
  }
  part.add('metal', rounded([0.09, 0.1, 1.9], 0.03, detail), {
    at: [x - 0.02, 0.48, middle],
    colour: '#c9cdd0',
  });
  // The door of the cab, seen from the front.
  part.add('glass', rounded([0.48, 0.5, 0.02], 0.02, detail), {
    at: [-1.0, 1.72, FRONT + 0.042],
    colour: '#38474f',
  });
  part.add('gold', rounded([0.1, 0.03, 0.03], 0.01, detail), {
    at: [-0.82, 1.3, FRONT + 0.06],
    colour: PAINT.brass,
  });
  part.box('matte', [0.012, 0.96, 0.02], { at: [-0.72, 1.6, FRONT + 0.034], colour: '#b9ab86' });
}

function wheels(part: Part, detail: Detail): void {
  for (const x of [-0.86, 0.86]) {
    for (const [z, face] of [
      [FRONT - 0.04, 1],
      [BACK + 0.04, -1],
    ] as const) {
      part.add('matte', new CylinderGeometry(0.31, 0.31, 0.2, pick(detail, 28, 14, 8)), {
        at: [x, 0.31, z],
        turn: [Math.PI / 2, 0, 0],
        colour: '#26282b',
      });
      part.add('metal', new CylinderGeometry(0.19, 0.17, 0.05, pick(detail, 20, 10, 6)), {
        at: [x, 0.31, z + face * 0.1],
        turn: [(face * Math.PI) / 2, 0, 0],
        colour: '#d8dcdf',
      });
      if (detail === 2) continue;
      part.add('gloss', new CylinderGeometry(0.09, 0.1, 0.05, pick(detail, 16, 8, 0)), {
        at: [x, 0.31, z + face * 0.13],
        turn: [(face * Math.PI) / 2, 0, 0],
        colour: PAINT.red,
      });
      // The arch over the wheel.
      part.add(
        'gloss',
        new TorusGeometry(0.36, 0.045, pick(detail, 8, 5, 0), pick(detail, 18, 9, 0), Math.PI),
        { at: [x, 0.34, z + face * 0.08], colour: PAINT.red },
      );
    }
  }
  // Bricks under one end show that it is not going anywhere.
  part.box('matte', [0.34, 0.3, 0.34], { at: [0.05, 0.15, FRONT - 0.3], colour: '#8d4a38' });
}

function kitchen(part: Part, detail: Detail): void {
  part.add('wood', rounded([RIGHT - LEFT + 0.16, 0.06, 0.5], 0.02, detail), {
    at: [(LEFT + RIGHT) / 2, COUNTER, FRONT + 0.12],
    colour: PAINT.oak,
  });
  part.box('matte', [2.5, 0.9, 0.04], { at: [0, 1.6, BACK + 0.08], colour: '#d8e2de' });
  // The range: a steel fryer with a hood, and baskets of chips.
  part.add('metal', rounded([1.6, 0.95, 0.5], 0.03, detail), {
    at: [0.25, 0.9, BACK + 0.36],
    colour: '#c5ccd0',
  });
  part.add('metal', rounded([1.5, 0.22, 0.4], 0.03, detail), {
    at: [0.25, 2.1, BACK + 0.32],
    colour: '#aeb7bc',
  });
  if (detail === 2) return;
  for (const [index, x] of [-0.2, 0.25, 0.7].entries()) {
    part.box('matte', [0.36, 0.03, 0.36], { at: [x, 1.385, BACK + 0.36], colour: '#c98a2c' });
    part.add('metal', new TorusGeometry(0.2, 0.012, 4, 4), {
      at: [x, 1.41, BACK + 0.36],
      turn: [Math.PI / 2, 0, Math.PI / 4],
      colour: '#e4e8ea',
    });
    for (let chip = 0; chip < pick(detail, 16, 6, 0); chip++) {
      part.box('matte', [0.024, 0.024, 0.13], {
        at: [
          x - 0.12 + (chip % 4) * 0.08,
          1.42 + (chip % 3) * 0.018,
          BACK + 0.27 + Math.floor(chip / 4) * 0.06,
        ],
        turn: [0.2, chip * 1.3 + index, 0.1],
        colour: '#f0bd4c',
        vary: 0.14,
      });
    }
  }
  for (const [x, colour] of [
    [-0.42, '#b51d18'],
    [-0.3, '#f2c230'],
    [-0.18, '#5b3420'],
  ] as const) {
    jar(
      part,
      [x, COUNTER + 0.03, FRONT + 0.2],
      { wide: 0.045, tall: 0.2 },
      [colour, colour],
      detail,
    );
  }
  for (const x of [0.62, 0.88]) {
    part.join(chips(detail === 0 ? 1 : 2), { at: [x, COUNTER + 0.17, FRONT + 0.14], size: 1.9 });
  }
  menuBoard(part, [1.24, 1.6, FRONT + 0.06], 0, detail);
}

function van(detail: Detail): Part {
  const part = new Part();
  body(part, detail);
  nose(part, detail);
  wheels(part, detail);
  kitchen(part, detail);
  // The hatch is propped open to make a striped roof over the counter.
  const stripes = 8;
  for (let index = 0; index < stripes; index++) {
    part.add(
      'cloth',
      sheet(1, pick(detail, 5, 2, 1), (u, v) => [
        LEFT - 0.08 + ((index + u) / stripes) * (RIGHT - LEFT + 0.16),
        LINTEL + 0.06 - 0.24 * v ** 1.4,
        FRONT + 0.05 + 0.6 * v,
      ]),
      { colour: index % 2 ? PAINT.white : PAINT.red },
    );
  }
  if (detail < 2) {
    for (const x of [LEFT - 0.06, RIGHT + 0.06]) {
      bar(
        part,
        'metal',
        [x, 1.5, FRONT + 0.05],
        [x, LINTEL - 0.17, FRONT + 0.62],
        0.014,
        PAINT.iron,
        detail,
      );
    }
    lights(
      part,
      [LEFT - 0.05, LINTEL - 0.2, FRONT + 0.66],
      [RIGHT + 0.05, LINTEL - 0.2, FRONT + 0.66],
      { sag: 0.03, count: 9 },
      detail,
    );
  }
  // The chimney of the range, with a cowl.
  bar(part, 'metal', [0.98, ROOF, -0.55], [0.98, 3.2, -0.55], 0.075, '#aeb7bc', detail);
  part.add('metal', new CylinderGeometry(0.02, 0.17, 0.12, pick(detail, 16, 8, 5)), {
    at: [0.98, 3.31, -0.55],
    colour: '#8f999f',
  });
  // Chips by the bucket, on the roof, as the sign.
  part.add('gloss', rounded([0.95, 0.12, 0.7], 0.04, detail), {
    at: [-0.3, ROOF + 0.32, -0.06],
    colour: PAINT.red,
  });
  part.join(chips(detail), { at: [-0.3, ROOF + 0.86, -0.06], size: 6.6 });
  return part;
}

export default {
  build: (detail) => ({ static: van(detail) }),
  shading: 0.5,
} satisfies ModelSource;
