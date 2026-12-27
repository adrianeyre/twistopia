import { CylinderGeometry, SphereGeometry } from 'three';
import { PAINT, bar, bulb, rounded, sheet } from './fairground.ts';
import { Part, pick } from './part.ts';
import type { Detail } from './part.ts';

type Point = [number, number, number];

export interface Kiosk {
  readonly main: string;
  readonly trim: string;
  /** The model that stands on the roof as a sign, and its size there. */
  readonly sign: (detail: Detail) => Part;
  readonly signSize: number;
  readonly signLift: number;
  /** Adds what is behind the counter. The counter top is at a height of 1.08. */
  readonly inside: (part: Part, detail: Detail) => void;
}

export const COUNTER = 1.08;

/** A Stall one tile square, which serves from the side facing +Z. */
export function kiosk(
  { main, trim, sign, signSize, signLift, inside }: Kiosk,
  detail: Detail,
): Part {
  const part = new Part();
  const half = 1.24;
  const [front, back] = [0.95, -1.2];
  const top = 2.66;
  part.add('matte', rounded([2.8, 0.14, 2.7], 0.03, detail), {
    at: [0, 0.07, -0.08],
    colour: PAINT.concrete,
  });
  part.box('wood', [2.4, 0.04, 2.1], { at: [0, 0.15, -0.12], colour: PAINT.pine });

  // Panelled walls: solid at the back, and open above the counter at the front.
  const wall = (from: Point, to: Point, low: number, high: number, turn: number) => {
    const wide = Math.hypot(to[0] - from[0], to[2] - from[2]);
    const at: Point = [(from[0] + to[0]) / 2, (low + high) / 2, (from[2] + to[2]) / 2];
    part.box('gloss', [wide, high - low, 0.08], { at, turn: [0, turn, 0], colour: main }, 0.7);
    if (detail === 2) return;
    const panels = Math.max(1, Math.round(wide / 0.62));
    for (let index = 0; index < panels; index++) {
      const share = (index + 0.5) / panels;
      for (const side of [1, -1]) {
        part.add(
          'gloss',
          rounded([wide / panels - 0.14, Math.min(0.72, high - low - 0.16), 0.03], 0.012, detail),
          {
            at: [
              from[0] + (to[0] - from[0]) * share + Math.sin(turn) * 0.045 * side,
              low + Math.min(0.72, high - low - 0.16) / 2 + 0.09,
              from[2] + (to[2] - from[2]) * share + Math.cos(turn) * 0.045 * side,
            ],
            turn: [0, turn, 0],
            colour: PAINT.cream,
          },
        );
      }
    }
  };
  wall([-half, 0, back], [half, 0, back], 0.14, top, 0);
  wall([-half, 0, front], [half, 0, front], 0.14, COUNTER - 0.04, 0);
  for (const side of [-1, 1]) {
    wall([side * half, 0, front], [side * half, 0, back], 0.14, COUNTER - 0.04, Math.PI / 2);
    // The upper half of each side is open towards the front.
    wall([side * half, 0, -0.35], [side * half, 0, back], COUNTER - 0.04, top, Math.PI / 2);
    for (const z of [front, back]) {
      part.add('gloss', rounded([0.14, top - 0.1, 0.14], 0.03, detail), {
        at: [side * half, top / 2 + 0.05, z],
        colour: PAINT.cream,
      });
      if (detail < 2) {
        part.add('gold', new SphereGeometry(0.09, pick(detail, 16, 8, 5), pick(detail, 12, 6, 4)), {
          at: [side * half, top + 0.24, z],
          colour: PAINT.gold,
        });
      }
    }
  }
  part.add('wood', rounded([2.72, 0.07, 0.62], 0.025, detail), {
    at: [0, COUNTER - 0.02, front],
    colour: PAINT.oak,
  });
  part.add('gloss', rounded([2.78, 0.2, 2.44], 0.04, detail), {
    at: [0, top + 0.06, -0.12],
    colour: trim,
  });
  if (detail < 2) {
    part.add('gold', rounded([2.84, 0.05, 2.5], 0.02, detail), {
      at: [0, top + 0.17, -0.12],
      colour: PAINT.gold,
    });
  }

  // A striped awning that shades the counter.
  const stripes = 9;
  const reach = (u: number, v: number): Point => [
    (u - 0.5) * 2.74,
    top - 0.02 - 0.42 * v ** 1.35,
    front + 0.02 + 0.62 * v,
  ];
  for (let index = 0; index < stripes; index++) {
    const colour = index % 2 ? PAINT.cream : main;
    part.add(
      'cloth',
      sheet(1, pick(detail, 6, 3, 1), (u, v) => reach((index + u) / stripes, v)),
      { colour },
    );
    const middle = reach((index + 0.5) / stripes, 1);
    if (detail < 2) {
      part.add(
        'cloth',
        new CylinderGeometry(0.153, 0.153, 0.012, 14, 1, false, -Math.PI / 2, Math.PI),
        {
          at: [middle[0], middle[1] + 0.01, middle[2]],
          turn: [Math.PI / 2, 0, 0],
          colour,
        },
      );
      bulb(part, [middle[0], top + 0.06, front + 0.18], 0.035, detail);
    }
  }
  if (detail < 2) {
    for (const x of [-1.33, 1.33]) {
      bar(
        part,
        'metal',
        [x, 1.75, front],
        [x, reach(0, 1)[1], front + 0.6],
        0.018,
        PAINT.iron,
        detail,
      );
    }
  }
  inside(part, detail);

  // The sign stands on a drum in the middle of the roof.
  part.add('gloss', new CylinderGeometry(0.5, 0.58, 0.22, pick(detail, 32, 16, 8)), {
    at: [0, top + 0.28, -0.1],
    colour: PAINT.cream,
  });
  if (detail < 2) {
    for (let index = 0; index < 14; index++) {
      const angle = (index / 14) * Math.PI * 2;
      bulb(part, [Math.sin(angle) * 0.55, top + 0.3, -0.1 + Math.cos(angle) * 0.55], 0.035, detail);
    }
  }
  part.join(sign(detail), { at: [0, top + 0.39 + signLift, -0.1], size: signSize });
  return part;
}

/** Shelves on the back wall. Returns the height of each shelf. */
export function shelves(part: Part, detail: Detail): number[] {
  const heights = [1.35, 1.8, 2.22];
  for (const height of heights) {
    part.add('wood', rounded([2.2, 0.04, 0.26], 0.012, detail), {
      at: [0, height, -1.02],
      colour: PAINT.oak,
    });
  }
  return heights;
}

/** A price board, with painted lines in place of words. */
export function menuBoard(part: Part, [x, y, z]: Point, turn: number, detail: Detail): void {
  if (detail === 2) return;
  const board = new Part();
  board.add('wood', rounded([0.56, 0.78, 0.05], 0.02, detail), { colour: PAINT.darkOak });
  board.add('matte', rounded([0.48, 0.7, 0.05], 0.01, detail), {
    at: [0, 0, 0.008],
    colour: '#26302c',
  });
  [0.24, 0.12, 0.02, -0.08, -0.18].forEach((height, index) => {
    board.box('matte', [index === 0 ? 0.3 : 0.24, index === 0 ? 0.05 : 0.025, 0.004], {
      at: [index === 0 ? 0 : -0.08, height, 0.036],
      colour: index === 0 ? PAINT.yellow : PAINT.cream,
    });
    if (index > 0)
      board.box('matte', [0.07, 0.03, 0.004], { at: [0.16, height, 0.036], colour: PAINT.yellow });
  });
  part.join(board, { at: [x, y, z], turn: [0, turn, 0] });
}
