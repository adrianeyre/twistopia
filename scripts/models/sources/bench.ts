import { CatmullRomCurve3, SphereGeometry, TubeGeometry, Vector3 } from 'three';
import { soft } from '../kit/buildings.ts';
import { PAINT, bar } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/**
 * A park bench for three. The places are at x = -0.6, 0 and 0.6, so only the ends have armrests.
 * The seat is 0.45 high and its middle is at z = 0.75.
 */
const IRON = '#23423a';
const SEAT = 0.45;
const Z = 0.75;
const END = 0.94;

/** The seat's slats, from front to back, and then the back's, from the bottom up. */
const SLATS: readonly (readonly [y: number, z: number, lean: number])[] = [
  [SEAT - 0.032, Z + 0.215, 0.32],
  [SEAT - 0.019, Z + 0.125, 0],
  [SEAT - 0.019, Z + 0.035, 0],
  [SEAT - 0.021, Z - 0.055, 0],
  [SEAT - 0.021, Z - 0.145, 0],
  [SEAT + 0.13, Z - 0.232, 1.38],
  [SEAT + 0.235, Z - 0.254, 1.36],
  [SEAT + 0.34, Z - 0.28, 1.32],
  [SEAT + 0.445, Z - 0.312, 1.28],
];

function end(part: Part, x: number, detail: Detail): void {
  /** A bent iron rod. Its points are heights and distances from the seat's middle. */
  const line = (points: readonly (readonly [number, number])[], radius: number, curls = false) => {
    const curve = new CatmullRomCurve3(points.map(([y, z]) => new Vector3(x, y, Z + z)));
    const along =
      detail === 2 ? points.length - 1 : curls ? pick(detail, 14, 7, 0) : pick(detail, 17, 10, 0);
    const sides = curls ? pick(detail, 5, 4, 0) : pick(detail, 8, 5, 4);
    part.add('metal', new TubeGeometry(curve, along, radius, sides), { colour: IRON });
  };
  // The back leg runs up into the back. The front leg curls into the armrest.
  line(
    [
      [0, -0.3],
      [0.2, -0.215],
      [SEAT - 0.03, -0.2],
      [SEAT + 0.25, -0.283],
      [SEAT + 0.51, -0.36],
    ],
    0.023,
  );
  line(
    [
      [0, 0.25],
      [0.16, 0.185],
      [SEAT - 0.08, 0.2],
      [SEAT + 0.1, 0.225],
      [SEAT + 0.215, 0.215],
      [SEAT + 0.24, 0.12],
      [SEAT + 0.215, -0.08],
      [SEAT + 0.235, -0.275],
    ],
    0.021,
  );
  line(
    [
      [SEAT - 0.055, 0.22],
      [SEAT - 0.06, 0],
      [SEAT - 0.055, -0.2],
    ],
    0.021,
  );
  if (detail === 2) return;
  // Scrolls below the seat and below the armrest.
  const curl = (y: number, z: number, size: number, way: number, from: number) =>
    line(
      Array.from({ length: pick(detail, 9, 6, 0) }, (_, index, all = pick(detail, 9, 6, 0)) => {
        const share = index / (all - 1);
        const angle = from + share * way * 5.4;
        const radius = size * (1 - share * 0.72);
        return [y + Math.sin(angle) * radius, z + Math.cos(angle) * radius] as const;
      }),
      0.011,
      true,
    );
  curl(0.27, 0.085, 0.105, 1, 0);
  curl(0.27, -0.11, 0.1, -1, Math.PI);
  curl(SEAT + 0.105, 0.12, 0.085, 1, 0);
  curl(SEAT + 0.105, -0.075, 0.085, -1, Math.PI);
  for (const z of [0.25, -0.3]) {
    part.add('metal', new SphereGeometry(0.036, pick(detail, 12, 6, 4), pick(detail, 6, 4, 3)), {
      at: [x, 0.016, Z + z],
      size: [1, 0.55, 1.2],
      colour: IRON,
    });
  }
  part.add('gold', new SphereGeometry(0.034, pick(detail, 14, 7, 4), pick(detail, 10, 5, 3)), {
    at: [x, SEAT + 0.535, Z - 0.367],
    colour: PAINT.gold,
  });
}

function bench(detail: Detail): Part {
  const part = new Part();
  if (detail === 2) {
    part.box('wood', [1.98, 0.04, 0.42], { at: [0, SEAT - 0.02, Z + 0.03], colour: PAINT.oak }, 9);
    part.box(
      'wood',
      [1.98, 0.4, 0.035],
      { at: [0, SEAT + 0.29, Z - 0.27], turn: [-0.24, 0, 0], colour: PAINT.oak },
      9,
    );
  } else {
    SLATS.forEach(([y, z, lean], index) => {
      part.add('wood', soft([2, 0.036, index < 5 ? 0.08 : 0.088], 0.01, detail), {
        at: [0, y, z],
        turn: [lean, 0, 0],
        colour: '#a8713f',
        vary: 0.12,
      });
      // Brass bolts where each slat meets the iron.
      for (const x of detail === 0 ? [-END, END] : []) {
        const out = 0.019;
        part.add('gold', new SphereGeometry(0.009, 5, 3), {
          at: [x, y + Math.cos(lean) * out, z + Math.sin(lean) * out],
          colour: PAINT.brass,
        });
      }
    });
  }
  for (const x of [-END, END]) end(part, x, detail);
  if (detail < 2) {
    // A plain leg in the middle, and a rail along the back that stiffens it.
    bar(part, 'metal', [0, SEAT - 0.05, Z + 0.2], [0, SEAT - 0.05, Z - 0.2], 0.016, IRON, detail);
    for (const side of [-1, 1]) {
      bar(
        part,
        'metal',
        [0, SEAT - 0.05, Z + side * 0.12],
        [0, 0, Z + side * 0.22],
        0.016,
        IRON,
        detail,
      );
    }
    bar(part, 'metal', [0, SEAT - 0.05, Z - 0.2], [0, SEAT + 0.47, Z - 0.342], 0.013, IRON, detail);
    bar(part, 'metal', [-END, 0.2, Z - 0.215], [END, 0.2, Z - 0.215], 0.012, IRON, detail);
  }
  return part;
}

export default {
  build: (detail) => ({ static: bench(detail) }),
  shading: 0.5,
} satisfies ModelSource;
