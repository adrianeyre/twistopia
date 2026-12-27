import { cutout, smooth } from '../kit/buildings.ts';
import { cowl, headlights, runningGear } from '../kit/coaster.ts';
import type { CarLook, Point } from '../kit/coaster.ts';
import { drum, lined, wire } from '../kit/coasters.ts';
import { rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [BLACK, PLUM, PINK, CYAN, CHROME] = ['#1d1829', '#3b3152', '#ff2e88', '#45e6ff', '#cfd3e2'];
const LOOK: CarLook = {
  style: 'steel',
  frame: '#14111d',
  wheel: PINK,
  seat: '#2a2338',
  padding: PINK,
  bar: CHROME,
  holds: 'shoulder',
  floor: 0.7,
};
/** One heartbeat, from the front of a car to the back: distance along, and height. */
const BEAT = [
  [-1.33, 0.5],
  [-0.72, 0.5],
  [-0.58, 0.6],
  [-0.44, 0.5],
  [-0.3, 0.5],
  [-0.2, 0.4],
  [-0.06, 0.76],
  [0.08, 0.28],
  [0.18, 0.5],
  [0.36, 0.5],
  [0.54, 0.62],
  [0.72, 0.5],
  [1.33, 0.5],
] as const;

/** Straight bars of light joined end to end, so that every peak stays sharp. */
function beat(part: Part, side: number, detail: Detail): void {
  BEAT.slice(1).forEach(([z, y], index) => {
    const [z0, y0] = BEAT[index] as (typeof BEAT)[number];
    part.add('glow', rounded([0.03, 0.045, Math.hypot(z - z0, y - y0) + 0.03], 0.012, detail), {
      at: [side * 0.872, (y + y0) / 2, (z + z0) / 2],
      turn: [Math.atan2(y0 - y, z - z0), 0, 0],
      colour: PINK,
    });
  });
}

/** A low black car. One line of light runs from the first car to the last. */
function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  part.add(
    'gloss',
    cowl(
      [
        [-1.33, 0.82, 0.1, 1.28],
        [0, 0.86, 0.08, 1.3],
        [1.33, 0.82, 0.1, 1.28],
      ],
      detail,
      3.8,
      { from: 0.475, to: 1.025 },
    ),
    { colour: lined((_x, y) => (y < 0.24 ? PLUM : BLACK), PLUM) },
  );
  for (const z of [-1.28, 0.14, 1.28]) {
    part.add('gloss', rounded([1.5, 0.5, 0.07], 0.03, detail), { at: [0, 0.46, z], colour: BLACK });
  }
  for (const side of [-1, 1]) {
    beat(part, side, detail);
    if (detail === 2) continue;
    part.add(
      'metal',
      tube(
        [
          [side * 0.83, 0.76, -1.32],
          [side * 0.87, 0.77, 0],
          [side * 0.83, 0.76, 1.32],
        ],
        0.028,
        detail,
      ),
      { colour: CHROME },
    );
    part.add('glow', rounded([0.02, 0.03, 2.5], 0.008, detail), {
      at: [side * 0.8, 0.17, 0],
      colour: CYAN,
    });
  }
  return part;
}

const heart = (size: number) =>
  smooth(
    Array.from({ length: 28 }, (_, index) => {
      const t = (index / 28) * Math.PI * 2;
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      return [Math.sin(t) ** 3 * 16 * size, y * size] as const;
    }),
  );

/** A wedge with a heart of light at the front. */
function nose(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    cowl(
      [
        [-2.5, 0.3, 0.16, 0.34],
        [-2.3, 0.56, 0.1, 0.56],
        [-1.9, 0.74, 0.08, 0.82],
        [-1.3, 0.83, 0.1, 0.94],
      ],
      detail,
      3.4,
    ),
    { colour: (x, y) => (Math.abs(x) < 0.1 && y > 0.4 ? PLUM : BLACK) },
  );
  headlights(part, [0.5, 0.36, -2.34], 0.06, detail);
  const badge = new Part();
  badge.add('metal', cutout(heart(0.0165), 0.05, detail), { colour: CHROME });
  badge.add('glow', cutout(heart(0.0132), 0.05, detail), { at: [0, 0, 0.025], colour: PINK });
  part.join(badge, { at: [0, 0.77, -2.08], turn: [-0.98, Math.PI, 0] });
  for (const side of [-1, 1]) {
    part.add(
      'glow',
      tube(
        [
          [side * 0.845, 0.5, -1.3],
          [side * 0.77, 0.46, -1.85],
          [side * 0.6, 0.4, -2.24],
          [side * 0.3, 0.3, -2.51],
        ],
        0.022,
        detail,
      ),
      { colour: PINK },
    );
  }
  return part;
}

/** Two loudspeakers face the way it came. */
function tail(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    cowl(
      [
        [1.3, 0.82, 0.1, 0.94],
        [1.6, 0.76, 0.14, 0.9],
        [1.82, 0.66, 0.2, 0.82],
      ],
      detail,
      3.4,
    ),
    { colour: BLACK },
  );
  for (const side of [-1, 1]) {
    for (const [radius, z, colour] of [
      [0.27, 1.83, CHROME],
      [0.235, 1.85, PLUM],
      [0.09, 1.88, CHROME],
    ] as const) {
      drum(part, 'gloss', [side * 0.32, 0.51, z], radius, 0.06, colour, detail);
    }
    if (detail === 2) continue;
    const ring = Array.from({ length: pick(detail, 25, 13, 0) }, (_, index): Point => {
      const angle = (index / (pick(detail, 25, 13, 2) - 1)) * Math.PI * 2;
      return [side * 0.32 + Math.cos(angle) * 0.17, 0.51 + Math.sin(angle) * 0.17, 1.885];
    });
    part.add('glow', wire(ring, 0.016, detail), { colour: side > 0 ? PINK : CYAN });
  }
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.5,
} satisfies ModelSource;
