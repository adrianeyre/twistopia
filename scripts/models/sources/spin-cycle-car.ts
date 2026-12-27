import { CylinderGeometry, TorusGeometry } from 'three';
import type { Flat, Point } from '../kit/coaster.ts';
import { bar, rounded, tube } from '../kit/fairground.ts';
import { sock } from '../kit/laundry.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob } from '../kit/round.ts';
import { SEAT, cabSeats, chassis, lining, wall } from '../kit/spinners-coaster.ts';

/** The drum of a washing machine, full of foam, with an airer of odd socks over it. */
const [WHITE, BLUE, PINK, STEEL, MINT, YELLOW] = [
  '#f6fafc',
  '#2f9fd8',
  '#ff8fb8',
  '#c3ced8',
  '#7fd8c0',
  '#ffd23f',
];
const DRUM: readonly Flat[] = [
  [0.7, 0.17],
  [1.06, 0.17],
  [1.1, 0.23],
  [1.1, 0.44],
  [1.1, 0.62],
  [1.1, 0.8],
  [1.12, 0.9],
];

function car(detail: Detail): Part {
  const part = new Part();
  chassis(part, { frame: WHITE, wheel: BLUE, trim: PINK }, detail);
  part.add('gloss', new CylinderGeometry(1.12, 1.12, 0.09, pick(detail, 48, 24, 12)), {
    at: [0, 0.095, 0],
    colour: BLUE,
  });
  part.add('gloss', new TorusGeometry(1.08, 0.045, 6, pick(detail, 56, 28, 12)), {
    at: [0, 0.14, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: '#dff1fa',
  });
  return part;
}

function shell(detail: Detail): Part {
  const part = new Part();
  wall(part, DRUM, [pick(detail, 48, 24, 16), 12], (_, high) => (high > 0.84 ? PINK : STEEL), {
    material: 'metal',
  });
  lining(part, DRUM, '#e8eef3', { colour: WHITE, thick: 0.05, material: 'gloss' }, detail);
  if (detail < 2) {
    // Rows of holes, as in any drum.
    const count = pick(detail, 30, 18, 0);
    for (let row = 0; row < 3; row++) {
      for (let index = 0; index < count; index++) {
        const angle = ((index + (row % 2) / 2) / count) * Math.PI * 2;
        part.add('matte', new CylinderGeometry(0.032, 0.032, 0.012, pick(detail, 9, 6, 4)), {
          at: [Math.sin(angle) * 1.1, 0.37 + row * 0.14, Math.cos(angle) * 1.1],
          turn: [Math.PI / 2, 0, -angle],
          colour: '#4c5a68',
        });
      }
    }
  }
  // Foam spills over the rim at the sides, away from the riders' knees.
  for (let index = 0; index < pick(detail, 34, 22, 10); index++) {
    const side = index % 2 ? 1 : -1;
    const lean = Math.sin(index * 2.7) * 0.95;
    const angle = (side * Math.PI) / 2 + lean;
    const size = 0.075 + 0.045 * Math.sin(index * 5.3) ** 2;
    const reach = 1.03 - (index % 3) * 0.03;
    part.add('gloss', blob(detail, 12), {
      at: [Math.sin(angle) * reach, 0.93 + (index % 4) * 0.028, Math.cos(angle) * reach],
      size,
      colour: index % 5 === 0 ? '#d8f0ff' : '#ffffff',
    });
  }
  // The airer: a mast, four arms and two rounds of line.
  bar(part, 'metal', [0, SEAT, 0], [0, 2.42, 0], 0.04, WHITE, detail);
  part.add('gloss', blob(detail, 14), { at: [0, 2.45, 0], size: 0.075, colour: PINK });
  const ends: Point[] = [];
  for (let arm = 0; arm < 4; arm++) {
    const angle = ((arm + 0.5) / 4) * Math.PI * 2;
    const end: Point = [Math.sin(angle) * 1.3, 2.36, Math.cos(angle) * 1.3];
    ends.push(end);
    bar(part, 'metal', [0, 2.12, 0], end, 0.022, WHITE, detail);
  }
  for (const [ring, share] of [1, 0.62].entries()) {
    if (detail === 2 && ring === 1) continue;
    for (let arm = 0; arm < 4; arm++) {
      const [from, to] = [ends[arm] as Point, ends[(arm + 1) % 4] as Point];
      const on = (at: number): Point => [
        (from[0] + (to[0] - from[0]) * at) * share,
        2.12 + 0.24 * share - 0.05 * Math.sin(at * Math.PI),
        (from[2] + (to[2] - from[2]) * at) * share,
      ];
      part.add('cloth', tube([on(0), on(0.5), on(1)], 0.01, 2), { colour: '#ffffff' });
      if (ring === 1) continue;
      const count = pick(detail, 3, 3, 2);
      for (let index = 0; index < count; index++) {
        const at = on((index + 0.8) / (count + 0.6));
        sock(
          part,
          at,
          Math.atan2(to[0] - from[0], to[2] - from[2]),
          0.34,
          [
            [PINK, WHITE],
            [YELLOW, BLUE],
            [MINT, '#e8503a'],
            [WHITE, PINK],
            [BLUE, YELLOW],
          ][(arm * 3 + index) % 5] as [string, string],
          detail,
        );
      }
    }
  }
  return part;
}

/** The front of the machine, with its round door and its dials. */
function nose(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 36, 18, 10);
  part.add('gloss', rounded([1.3, 0.86, 0.34], 0.1, detail), {
    at: [0, 0.52, -1.75],
    colour: WHITE,
  });
  part.add('gloss', rounded([1.18, 0.16, 0.06], 0.03, detail), {
    at: [0, 0.83, -1.91],
    colour: BLUE,
  });
  part.add('metal', new TorusGeometry(0.27, 0.055, 8, sides), {
    at: [0, 0.42, -1.92],
    colour: STEEL,
  });
  part.add('glow', blob(detail, 24), {
    at: [0, 0.42, -1.91],
    size: [0.26, 0.26, 0.07],
    colour: '#8fdcff',
  });
  if (detail === 2) return part;
  for (const [x, y, size] of [
    [-0.08, 0.35, 0.07],
    [0.09, 0.39, 0.05],
    [0.0, 0.5, 0.045],
  ] as const) {
    part.add('gloss', blob(detail, 12), {
      at: [x, y, -1.965],
      size: [size, size, 0.02],
      colour: '#ffffff',
    });
  }
  for (const [x, colour] of [
    [-0.42, YELLOW],
    [0.42, PINK],
  ] as const) {
    part.add('gloss', new CylinderGeometry(0.06, 0.07, 0.07, 18), {
      at: [x, 0.83, -1.95],
      turn: [Math.PI / 2, 0, 0],
      colour,
    });
  }
  for (const x of [-0.18, 0, 0.18]) {
    part.add('bulb', blob(detail, 10), { at: [x, 0.83, -1.945], size: 0.035, colour: '#ffe9b0' });
  }
  return part;
}

const cab = (detail: Detail): Part =>
  cabSeats(shell(detail), { floor: '#9fd2ec', seat: BLUE, padding: '#e2f6ff', bar: PINK }, detail);

export default {
  build: (detail) => ({ car: car(detail), cab: cab(detail), nose: nose(detail) }),
  shading: 0.4,
} satisfies ModelSource;
