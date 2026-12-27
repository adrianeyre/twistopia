import { boat, feather, foredeck, pelicanHead } from '../kit/boats.ts';
import type { BoatLook, Hull } from '../kit/boats.ts';
import type { Point } from '../kit/coaster.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob, coil } from '../kit/round.ts';
import { blend, egg, sculpt } from '../kit/sculpt.ts';

/** A boat that is a pelican. Its wings are folded along its sides. */
const [WHITE, SOFT, GREY, DARK] = ['#fbfaf5', '#dfe6ea', '#8d9aa8', '#46525f'];
const [BEAK, POUCH, NAVY, SKY] = ['#ff9a2e', '#ffc861', '#24507f', '#58a8dc'];
const HULL: Hull = {
  half: 0.88,
  bowHeight: 0.7,
  sternHeight: 0.66,
  side: 0.56,
  transom: 0.8,
  taper: 0.36,
  square: 2.7,
};
const LOOK: BoatLook = {
  style: 'water',
  frame: NAVY,
  wheel: BEAK,
  seat: SKY,
  padding: '#fff1cc',
  bar: BEAK,
  holds: 'lap',
  floor: 0.7,
  hull: HULL,
  outside: (down) => (down > 0.62 ? SKY : down > 0.56 ? NAVY : WHITE),
  sternBoard: WHITE,
  inside: '#cfe6f3',
  boards: '#d9b78a',
  trim: WHITE,
  trimMaterial: 'gloss',
};

function car(detail: Detail): Part {
  const part = new Part();
  boat(part, LOOK, detail);
  foredeck(part, HULL, -1.42, 0.12, WHITE, detail);
  // Three rows of feathers. The long dark ones at the back cross over the tail.
  for (const side of [-1, 1]) {
    const row = (
      count: number,
      from: Point,
      to: Point,
      size: readonly [number, number],
      drop: number,
      colour: (share: number) => string,
    ) => {
      for (let index = count - 1; index >= 0; index--) {
        const share = index / (count - 1);
        const spot = from.map((value, axis) => value + ((to[axis] as number) - value) * share);
        feather(
          part,
          [side * (spot[0] as number), spot[1] as number, spot[2] as number],
          [side * -0.02, drop, 1],
          [side, 0.25, 0],
          size,
          colour(share),
          detail,
        );
      }
    };
    row(pick(detail, 8, 5, 3), [0.88, 0.36, -0.5], [0.84, 0.5, 1.2], [1.15, 0.2], 0.12, (at) =>
      at > 0.5 ? DARK : GREY,
    );
    row(
      pick(detail, 9, 6, 3),
      [0.92, 0.46, -1.0],
      [0.88, 0.54, 0.9],
      [0.85, 0.22],
      0.05,
      () => SOFT,
    );
    if (detail < 2) row(9, [0.9, 0.55, -1.25], [0.89, 0.6, 0.75], [0.6, 0.2], 0, () => WHITE);
    part.add('gloss', blob(detail, 18), {
      at: [side * 0.84, 0.5, -1.05],
      size: [0.13, 0.17, 0.36],
      colour: WHITE,
    });
  }
  return part;
}

function nose(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    sculpt(
      blend(
        0.16,
        egg([0, 0.5, -1.86], [0.36, 0.3, 0.42]),
        coil([
          [0, 0.56, -1.98, 0.24],
          [0, 0.76, -2.2, 0.17],
          [0, 0.95, -2.24, 0.15],
        ]),
      ),
      [-0.5, 0.1, -2.6],
      [0.5, 1.25, -1.3],
      pick(detail, 0.045, 0.08, 0.16),
      () => WHITE,
    ),
  );
  part.join(pelicanHead({ white: WHITE, beak: BEAK, pouch: POUCH, cap: [WHITE, NAVY] }, detail), {
    at: [0, 1.02, -2.28],
    turn: [-0.2, Math.PI, 0],
    size: 0.37,
  });
  return part;
}

/** A fan of tail feathers. */
function tail(detail: Detail): Part {
  const part = new Part();
  const count = pick(detail, 9, 7, 4);
  for (const [row, size, colour] of [
    [0, 0.62, DARK],
    [1, 0.46, WHITE],
  ] as const) {
    for (let index = 0; index < count; index++) {
      const lean = ((index / (count - 1)) * 2 - 1) * 0.75;
      feather(
        part,
        [lean * 0.5, 0.56 + row * 0.05, 1.95],
        [lean, 0.62 - Math.abs(lean) * 0.2, 0.75],
        [0, 1, -0.8],
        [size, 0.2],
        colour,
        detail,
      );
    }
  }
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.45,
} satisfies ModelSource;
