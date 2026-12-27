import type { Flat, Point } from '../kit/coaster.ts';
import { polygon, cutout } from '../kit/buildings.ts';
import { bar, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob } from '../kit/round.ts';
import { cabSeats, chassis, lining, wall } from '../kit/spinners-coaster.ts';

/** A plump mouse on a round of cheese. The next piece of cheese is always just out of reach. */
const [FUR, SOFT, PINK, CHEESE, RIND, HOLE, RED] = [
  '#8d98a8',
  '#c9d0d9',
  '#ffa3b1',
  '#ffcb3d',
  '#e8912a',
  '#dd9a22',
  '#e2463f',
];
const BODY: readonly Flat[] = [
  [0.7, 0.175],
  [1.02, 0.18],
  [1.08, 0.26],
  [1.11, 0.46],
  [1.12, 0.68],
  [1.07, 0.84],
  [1.02, 0.9],
];

function car(detail: Detail): Part {
  const part = new Part();
  chassis(part, { frame: '#6c737c', wheel: RED, trim: RIND }, detail);
  const cheese: Flat[] = [
    [0.4, 0.06],
    [1.08, 0.06],
    [1.12, 0.1],
    [1.12, 0.14],
    [1.06, 0.165],
    [0.4, 0.165],
  ];
  wall(part, cheese, [pick(detail, 48, 24, 12), 5], (_, high) => (high > 0.8 ? CHEESE : RIND));
  return part;
}

function shell(detail: Detail): Part {
  const part = new Part();
  wall(part, BODY, [pick(detail, 72, 36, 16), pick(detail, 18, 9, 6)], (_, high) =>
    high < 0.42 ? SOFT : FUR,
  );
  lining(part, BODY, '#eef1f5', { colour: SOFT, thick: 0.06, material: 'gloss' }, detail);
  for (const side of [-1, 1]) {
    // Ears stand up beside the riders, where nobody has to look through them.
    const ear = (inset: number, size: number, colour: string) =>
      part.add('gloss', blob(detail, 24), {
        at: [side * 0.92, 1.54, inset],
        turn: [0, side * -0.25, side * -0.22],
        size: [size, size * 1.05, 0.055],
        colour,
      });
    ear(0, 0.38, FUR);
    ear(-0.035, 0.27, PINK);
    ear(0.035, 0.27, PINK);
    bar(part, 'gloss', [side * 0.98, 0.8, 0], [side * 0.9, 1.25, 0], 0.09, FUR, detail);
    part.add('gloss', blob(detail, 18), {
      at: [side * 0.36, 0.72, -1.02],
      size: [0.13, 0.17, 0.1],
      colour: '#ffffff',
    });
    part.add('gloss', blob(detail, 14), {
      at: [side * 0.33, 0.7, -1.1],
      size: [0.07, 0.1, 0.05],
      colour: '#20242c',
    });
    if (detail < 2) {
      part.add('gloss', blob(detail, 8), {
        at: [side * 0.31, 0.745, -1.145],
        size: 0.022,
        colour: '#ffffff',
      });
      for (const [rise, back] of [
        [0.1, 0.02],
        [0, 0.06],
        [-0.1, 0.02],
      ] as const) {
        bar(
          part,
          'gloss',
          [side * 0.12, 0.5 + rise * 0.3, -1.2],
          [side * 0.55, 0.5 + rise, -1.18 + back],
          0.009,
          '#4a525e',
          2,
        );
      }
    }
  }
  part.add('gloss', blob(detail, 20), {
    at: [0, 0.48, -1.07],
    size: [0.3, 0.21, 0.18],
    colour: SOFT,
  });
  part.add('gloss', blob(detail, 14), {
    at: [0, 0.57, -1.23],
    size: [0.085, 0.07, 0.07],
    colour: PINK,
  });
  part.box('gloss', [0.1, 0.1, 0.03], { at: [0, 0.31, -1.2], colour: '#ffffff' });
  // Its tail curls up at the back.
  part.add(
    'gloss',
    tube(
      [
        [0, 0.36, 1.02],
        [0.1, 0.34, 1.18],
        [0.3, 0.5, 1.24],
        [0.2, 0.78, 1.25],
        [-0.05, 0.84, 1.26],
        [-0.12, 0.68, 1.26],
        [0.0, 0.6, 1.255],
      ],
      0.045,
      detail,
    ),
    { colour: PINK },
  );
  // A bright scarf.
  part.add(
    'cloth',
    tube(
      Array.from({ length: 25 }, (_, index): Point => {
        const angle = (index / 24) * Math.PI * 2;
        return [Math.sin(angle) * 1.075, 0.84, Math.cos(angle) * 1.075];
      }),
      0.05,
      detail === 0 ? 1 : detail,
    ),
    { colour: RED },
  );
  return part;
}

/** A wedge of cheese on a stick, in front of the first mouse. */
function nose(detail: Detail): Part {
  const part = new Part();
  part.add(
    'metal',
    tube(
      [
        [0, 0.12, -1.42],
        [0, 0.16, -1.8],
        [0, 0.36, -2.1],
      ],
      0.045,
      detail,
    ),
    { colour: '#aab3bd' },
  );
  const wedge = polygon([
    [-0.38, 0],
    [0.42, 0],
    [0.42, 0.34],
    [-0.38, 0.06],
  ]);
  const own = new Part();
  own.add('gloss', cutout(wedge, 0.5, detail), { at: [0, 0, -0.25], colour: CHEESE });
  own.box('gloss', [0.04, 0.35, 0.52], { at: [0.43, 0.17, 0], colour: RED });
  if (detail < 2) {
    for (const [x, y, z, size] of [
      [0.22, 0.12, 0.25, 0.08],
      [0.0, 0.1, 0.25, 0.05],
      [0.3, 0.24, 0.25, 0.045],
      [0.18, 0.14, -0.25, 0.08],
      [0.33, 0.1, -0.25, 0.05],
      [-0.05, 0.07, -0.25, 0.045],
    ] as const) {
      own.add('gloss', blob(detail, 12), {
        at: [x, y, z],
        size: [size, size, 0.014],
        colour: HOLE,
      });
    }
  }
  part.join(own, { at: [0, 0.34, -2.16], turn: [0, -Math.PI / 2, 0] });
  return part;
}

const cab = (detail: Detail): Part =>
  cabSeats(
    shell(detail),
    { floor: '#b98a55', seat: RED, padding: '#ffe3a0', bar: '#ffcb3d' },
    detail,
  );

export default {
  build: (detail) => ({ car: car(detail), cab: cab(detail), nose: nose(detail) }),
  shading: 0.45,
} satisfies ModelSource;
