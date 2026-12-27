import { PAINT } from './fairground.ts';
import { Part } from './part.ts';
import type { Detail } from './part.ts';
import type { MaterialName } from '../../../src/rendering/material-names.ts';

/** Block letters for the signs on buildings, made of straight strokes. Capitals and digits only. */

type Flat = readonly [number, number];

/** Part of an ellipse. Angles are in degrees, anticlockwise from the right. */
const arc = (
  [x, y]: Flat,
  [across, up]: Flat,
  from: number,
  to: number,
  steps = 7,
): readonly Flat[] =>
  Array.from({ length: steps + 1 }, (_, step) => {
    const angle = ((from + ((to - from) * step) / steps) * Math.PI) / 180;
    return [x + Math.cos(angle) * across, y + Math.sin(angle) * up] as const;
  });

interface Letter {
  readonly wide: number;
  readonly strokes: readonly (readonly Flat[])[];
}

const letter = (wide: number, ...strokes: (readonly Flat[])[]): Letter => ({ wide, strokes });
const bowl = (y: number, up: number, wide = 0.56): readonly Flat[] => [
  [0, y + up],
  [wide - up, y + up],
  ...arc([wide - up, y], [up, up], 80, -80),
  [0, y - up],
];

/** Each is one unit high. */
const LETTERS: Readonly<Record<string, Letter>> = {
  A: letter(
    0.68,
    [
      [0, 0],
      [0.34, 1],
      [0.68, 0],
    ],
    [
      [0.13, 0.34],
      [0.55, 0.34],
    ],
  ),
  B: letter(
    0.58,
    [[0, 0], [0, 1], [0.26, 1], ...arc([0.26, 0.77], [0.26, 0.23], 80, -80, 6), [0, 0.54]],
    [[0.26, 0.54], ...arc([0.26, 0.27], [0.32, 0.27], 80, -80, 6), [0, 0]],
  ),
  C: letter(0.66, arc([0.36, 0.5], [0.36, 0.5], 48, 312, 11)),
  D: letter(0.64, [[0, 0], [0, 1], [0.26, 1], ...arc([0.24, 0.5], [0.4, 0.5], 80, -80, 8), [0, 0]]),
  E: letter(
    0.52,
    [
      [0.52, 0],
      [0, 0],
      [0, 1],
      [0.52, 1],
    ],
    [
      [0, 0.52],
      [0.44, 0.52],
    ],
  ),
  F: letter(
    0.5,
    [
      [0, 0],
      [0, 1],
      [0.5, 1],
    ],
    [
      [0, 0.52],
      [0.42, 0.52],
    ],
  ),
  G: letter(0.68, [...arc([0.36, 0.5], [0.36, 0.5], 48, 340, 11), [0.7, 0.46], [0.42, 0.46]]),
  H: letter(
    0.62,
    [
      [0, 0],
      [0, 1],
    ],
    [
      [0.62, 0],
      [0.62, 1],
    ],
    [
      [0, 0.52],
      [0.62, 0.52],
    ],
  ),
  I: letter(0.01, [
    [0, 0],
    [0, 1],
  ]),
  K: letter(
    0.6,
    [
      [0, 0],
      [0, 1],
    ],
    [
      [0.58, 1],
      [0, 0.42],
    ],
    [
      [0.2, 0.6],
      [0.6, 0],
    ],
  ),
  L: letter(0.5, [
    [0, 1],
    [0, 0],
    [0.5, 0],
  ]),
  M: letter(0.78, [
    [0, 0],
    [0, 1],
    [0.39, 0.34],
    [0.78, 1],
    [0.78, 0],
  ]),
  N: letter(0.62, [
    [0, 0],
    [0, 1],
    [0.62, 0],
    [0.62, 1],
  ]),
  O: letter(0.72, arc([0.36, 0.5], [0.36, 0.5], 0, 360, 14)),
  P: letter(
    0.56,
    [
      [0, 0],
      [0, 1],
    ],
    bowl(0.74, 0.26),
  ),
  R: letter(
    0.58,
    [
      [0, 0],
      [0, 1],
    ],
    bowl(0.74, 0.26),
    [
      [0.26, 0.48],
      [0.58, 0],
    ],
  ),
  S: letter(0.56, [
    ...arc([0.28, 0.745], [0.27, 0.255], 25, 265, 8),
    ...arc([0.28, 0.255], [0.28, 0.255], 80, -155, 8),
  ]),
  T: letter(
    0.62,
    [
      [0, 1],
      [0.62, 1],
    ],
    [
      [0.31, 1],
      [0.31, 0],
    ],
  ),
  U: letter(0.62, [[0, 1], [0, 0.32], ...arc([0.31, 0.31], [0.31, 0.31], 180, 360, 8), [0.62, 1]]),
  V: letter(0.66, [
    [0, 1],
    [0.33, 0],
    [0.66, 1],
  ]),
  W: letter(0.92, [
    [0, 1],
    [0.23, 0],
    [0.46, 0.72],
    [0.69, 0],
    [0.92, 1],
  ]),
  Y: letter(
    0.64,
    [
      [0, 1],
      [0.32, 0.48],
      [0.64, 1],
    ],
    [
      [0.32, 0.48],
      [0.32, 0],
    ],
  ),
  Z: letter(0.58, [
    [0, 1],
    [0.58, 1],
    [0, 0],
    [0.58, 0],
  ]),
  '4': letter(0.6, [
    [0.44, 0],
    [0.44, 1],
    [0, 0.32],
    [0.62, 0.32],
  ]),
};
const SPACE = 0.42;
const BETWEEN = 0.24;

export interface Lettering {
  /** Height of the letters, the width of their strokes as a share of that, and how deep they are. */
  readonly high: number;
  readonly stroke?: number;
  readonly deep?: number;
  readonly colour?: string | ((index: number) => string);
  readonly material?: MaterialName;
  /** Bends the line up in the middle by this much. */
  readonly arch?: number;
}

export const lettersWide = (text: string, high: number): number =>
  ([...text].reduce((sum, each) => sum + (LETTERS[each]?.wide ?? SPACE) + BETWEEN, 0) - BETWEEN) *
  high;

/** Words that stand up from a sign, centred on x = 0 with their feet at y = 0, and facing +Z. */
export function lettering(
  text: string,
  { high, stroke = 0.17, deep = 0.08, colour = PAINT.gold, material = 'gold', arch = 0 }: Lettering,
  detail: Detail,
): Part {
  const part = new Part();
  if (detail === 2) return part;
  const whole = lettersWide(text, high);
  let x = -whole / 2;
  [...text].forEach((each, index) => {
    const known = LETTERS[each];
    const wide = (known?.wide ?? SPACE) * high;
    const middle = (x + wide / 2) / (whole / 2);
    const lift = arch * (1 - middle * middle);
    const lean = Math.atan((-2 * arch * middle) / (whole / 2));
    const paint = typeof colour === 'function' ? colour(index) : colour;
    for (const points of known?.strokes ?? []) {
      points.slice(1).forEach(([bx, by], at) => {
        const [ax, ay] = points[at] as Flat;
        const [dx, dy] = [(bx - ax) * high, (by - ay) * high];
        // Strokes overlap at their ends, which fills the corners between them.
        const long = Math.hypot(dx, dy) + stroke * high * 0.72;
        const [px, py] = [((ax + bx) / 2) * high - wide / 2, ((ay + by) / 2) * high];
        const [cos, sin] = [Math.cos(lean), Math.sin(lean)];
        // A little closer for each stroke, so that no two faces share a plane.
        const near = (at % 2) * 0.004;
        part.box(
          material,
          [long, stroke * high, deep + near],
          {
            at: [x + wide / 2 + px * cos - py * sin, lift + py * cos + px * sin, deep / 2],
            turn: [0, 0, Math.atan2(dy, dx) + lean],
            colour: paint,
          },
          9,
        );
      });
    }
    x += wide + BETWEEN * high;
  });
  return part;
}
