import { CylinderGeometry, TorusGeometry } from 'three';
import type { Flat, Point } from '../kit/coaster.ts';
import { lathe, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob } from '../kit/round.ts';
import { SEAT, cabSeats, chassis, lining, wall } from '../kit/spinners-coaster.ts';

/** A china cup that the wind has carried off, with the spoon still in it. */
const [CHINA, ROSE, PLUM, SAGE, GOLD, SILVER] = [
  '#fdf8ee',
  '#ec9fb4',
  '#7d6db4',
  '#7fae7d',
  '#e2b13c',
  '#cfd8e0',
];
const CUP: readonly Flat[] = [
  [0.7, 0.16],
  [1.04, 0.165],
  [1.09, 0.24],
  [1.075, 0.42],
  [1.085, 0.62],
  [1.09, 0.78],
  [1.11, 0.93],
];

/** A rose with two leaves, painted so thickly that it stands out from the cup. */
function rose(part: Part, angle: number, y: number, size: number, colour: string, detail: Detail) {
  const own = new Part();
  own.add('gloss', blob(detail, 12), { size: [1, 1, 0.3], colour });
  for (let petal = 0; petal < 5; petal++) {
    const turn = (petal / 5) * Math.PI * 2;
    own.add('gloss', blob(detail, 10), {
      at: [Math.sin(turn) * 0.8, Math.cos(turn) * 0.8, -0.05],
      size: [0.62, 0.62, 0.25],
      colour,
      vary: 0.05,
    });
  }
  own.add('gold', blob(detail, 8), { at: [0, 0, 0.25], size: [0.36, 0.36, 0.16], colour: GOLD });
  for (const side of [-1, 1]) {
    own.add('gloss', blob(detail, 10), {
      at: [side * 1.9, -0.5, -0.12],
      turn: [0, side * 0.12, side * -0.5],
      size: [0.85, 0.36, 0.16],
      colour: SAGE,
    });
  }
  part.join(own, {
    at: [Math.sin(angle) * 1.085, y, Math.cos(angle) * 1.085],
    turn: [0, angle, 0],
    size,
  });
}

function car(detail: Detail): Part {
  const part = new Part();
  chassis(part, { frame: PLUM, wheel: ROSE, trim: GOLD }, detail);
  // The saucer stays still while the cup turns on it.
  part.add(
    'gloss',
    lathe(
      [
        [0.5, 0.12],
        [0.9, 0.11],
        [1.14, 0.17],
        [1.14, 0.185],
        [0.9, 0.14],
        [0.5, 0.14],
      ],
      pick(detail, 48, 24, 12),
    ),
    { colour: CHINA },
  );
  part.add('gold', new TorusGeometry(1.14, 0.018, 6, pick(detail, 56, 28, 12)), {
    at: [0, 0.18, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: GOLD,
  });
  return part;
}

function shell(detail: Detail): Part {
  const part = new Part();
  const around = pick(detail, 72, 36, 16);
  wall(part, CUP, [around, pick(detail, 24, 12, 6)], (round, high) => {
    if (high > 0.9) return PLUM;
    if (high > 0.42 && high < 0.5) return ROSE;
    // Fluting round the foot of the cup.
    return high < 0.42 && Math.floor(round * around) % 6 < 3 ? '#f7dbe2' : CHINA;
  });
  lining(part, CUP, '#fff7f2', { colour: GOLD, thick: 0.035 }, detail);
  if (detail < 2) {
    for (let index = 0; index < 8; index++) {
      const angle = ((index + 0.5) / 8) * Math.PI * 2;
      rose(part, angle, 0.7, index % 2 ? 0.075 : 0.095, index % 2 ? PLUM : '#e2607f', detail);
    }
  }
  // The handle.
  part.add(
    'gloss',
    tube(
      [
        [0, 0.82, -1.06],
        [0, 0.9, -1.17],
        [0, 0.78, -1.26],
        [0, 0.56, -1.24],
        [0, 0.42, -1.15],
        [0, 0.4, -1.04],
      ],
      0.055,
      detail,
    ),
    { colour: CHINA },
  );
  // The spoon stands up between the backs of the seats.
  part.add(
    'metal',
    tube(
      [
        [0.05, SEAT, 0],
        [0.0, 1.3, 0],
        [-0.12, 1.78, 0],
        [-0.3, 2.05, 0],
      ],
      0.035,
      detail,
    ),
    { colour: SILVER },
  );
  part.add('metal', blob(detail, 18), {
    at: [-0.36, 2.12, 0],
    turn: [0, 0, 0.85],
    size: [0.1, 0.2, 0.04],
    colour: SILVER,
  });
  part.add('gloss', blob(detail, 12), {
    at: [-0.36, 2.12, 0.04],
    size: [0.055, 0.055, 0.03],
    colour: '#e2607f',
  });
  // Lumps of sugar on the shelf between the seats.
  if (detail < 2) {
    for (const [x, turn] of [
      [0.36, 0.3],
      [-0.5, 0.8],
      [0.58, 1.1],
    ] as const) {
      part.box('matte', [0.11, 0.11, 0.11], {
        at: [x, SEAT + 0.62, 0],
        turn: [0, turn, 0],
        colour: '#ffffff',
      });
    }
    part.add('gloss', new CylinderGeometry(0.035, 0.035, 1.3, 10), {
      at: [0, SEAT + 0.54, 0],
      turn: [0, 0, Math.PI / 2],
      colour: PLUM,
    });
  }
  return part;
}

/** The teapot leads the way. */
function nose(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 32, 16, 8);
  const at: Point = [0, 0.2, -2.12];
  const pot = new Part();
  pot.add(
    'gloss',
    lathe(
      [
        [0.18, 0],
        [0.3, 0.05],
        [0.4, 0.22],
        [0.38, 0.4],
        [0.24, 0.54],
        [0.2, 0.56],
      ],
      sides,
    ),
    { colour: PLUM },
  );
  pot.add('gold', new TorusGeometry(0.21, 0.025, 6, sides), {
    at: [0, 0.56, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: GOLD,
  });
  pot.add(
    'gloss',
    lathe(
      [
        [0.21, 0.56],
        [0.16, 0.64],
        [0.05, 0.68],
        [0.04, 0.72],
        [0, 0.72],
      ],
      sides,
    ),
    { colour: ROSE },
  );
  pot.add('gold', blob(detail, 14), { at: [0, 0.76, 0], size: 0.06, colour: GOLD });
  pot.add(
    'gloss',
    tube(
      [
        [0, 0.16, -0.32],
        [0, 0.24, -0.52],
        [0, 0.46, -0.6],
        [0, 0.58, -0.72],
      ],
      0.06,
      detail,
    ),
    { colour: PLUM },
  );
  for (const side of [-1, 1]) {
    pot.add('gloss', blob(detail, 14), {
      at: [side * 0.36, 0.28, -0.08],
      turn: [0, side * 1.3, 0],
      size: [0.11, 0.11, 0.04],
      colour: CHINA,
    });
    pot.add('gold', blob(detail, 10), {
      at: [side * 0.4, 0.28, -0.08],
      turn: [0, side * 1.3, 0],
      size: [0.04, 0.04, 0.03],
      colour: GOLD,
    });
  }
  part.join(pot, { at });
  part.add('gloss', new CylinderGeometry(0.32, 0.26, 0.08, sides), {
    at: [0, 0.17, -2.12],
    colour: CHINA,
  });
  part.add(
    'gloss',
    tube(
      [
        [0, 0.12, -1.5],
        [0, 0.12, -2.12],
      ],
      0.07,
      detail,
    ),
    { colour: PLUM },
  );
  return part;
}

const cab = (detail: Detail): Part =>
  cabSeats(shell(detail), { floor: '#c98d5a', seat: ROSE, padding: '#fff1f4', bar: PLUM }, detail);

export default {
  build: (detail) => ({ car: car(detail), cab: cab(detail), nose: nose(detail) }),
  shading: 0.45,
} satisfies ModelSource;
