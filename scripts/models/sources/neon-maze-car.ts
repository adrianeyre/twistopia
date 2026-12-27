import { block, runningGear } from '../kit/coaster.ts';
import type { CarLook, Point } from '../kit/coaster.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import { bar, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [INK, SLATE, PINK, CYAN, LEMON] = ['#15102a', '#2b2150', '#ff3fcf', '#2ee9ff', '#f5f04a'];
const LOOK: CarLook = {
  style: 'indoor',
  frame: '#0e0a1c',
  wheel: PINK,
  seat: '#1b1533',
  padding: '#3b2d6b',
  bar: CYAN,
  holds: 'shoulder',
  floor: 0.62,
};
type Flat = readonly [number, number];

/** Two flat plates with sharp corners, and a line of light along every edge that is asked for. */
function plates(
  part: Part,
  outline: readonly Flat[],
  half: number,
  lit: readonly number[],
  detail: Detail,
): void {
  for (const side of [-1, 1]) {
    // Drawn from the side, with distance along the track running to the right.
    part.add('gloss', cutout(polygon(outline), 0.07, detail), {
      at: [side * half + (side > 0 ? 0 : 0.07) - 0.035, 0, 0],
      turn: [0, -Math.PI / 2, 0],
      colour: side > 0 ? INK : INK,
    });
    lit.forEach((corner, index) => {
      const [a, b] = [outline[corner] as Flat, outline[(corner + 1) % outline.length] as Flat];
      const at = ([z, y]: Flat): Point => [side * (half + 0.045), y, z];
      bar(part, 'glow', at(a), at(b), 0.024, index % 2 ? PINK : CYAN, detail);
    });
  }
}

function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  plates(
    part,
    [
      [-1.28, 0.12],
      [1.28, 0.12],
      [1.28, 1.1],
      [0.92, 1.22],
      [0.62, 0.78],
      [-0.02, 0.78],
      [-0.2, 1.0],
      [-0.46, 0.66],
      [-1.28, 0.66],
    ],
    0.8,
    [0, 2, 3, 4, 5, 6, 7],
    detail,
  );
  part.add('gloss', rounded([1.5, 0.52, 0.08], 0.02, detail), {
    at: [0, 0.4, -1.24],
    colour: SLATE,
  });
  part.add('gloss', rounded([1.5, 0.92, 0.08], 0.02, detail), {
    at: [0, 0.6, 1.24],
    colour: SLATE,
  });
  if (detail === 2) return part;
  // Big square dots on the back of each car make a picture for the riders behind: an arrow.
  ['..#..', '.###.', '#.#.#', '..#..'].forEach((row, line) =>
    [...row].forEach((each, column) => {
      if (each === '#')
        block(
          part,
          'glow',
          [0.13, 0.13, 0.02],
          [(column - 2) * 0.16, 0.92 - line * 0.16, 1.29],
          LEMON,
          detail,
        );
    }),
  );
  for (const side of [-1, 1]) {
    // Three blocks like the lives that are left in a game, and wedges over the wheels.
    for (let life = 0; life < 3; life++) {
      block(
        part,
        'glow',
        [0.02, 0.12, 0.12],
        [side * 0.845, 0.42, -0.96 + life * 0.2],
        life === 2 ? SLATE : LEMON,
        detail,
      );
    }
    for (const z of [-0.78, 0.78])
      block(part, 'gloss', [0.16, 0.16, 0.52], [side * 0.88, 0.16, z], SLATE, detail);
    for (let line = 0; line < 4; line++) {
      block(
        part,
        'glow',
        [0.02, 0.03, 0.34 - line * 0.06],
        [side * 0.845, 0.3 + line * 0.09, 0.86],
        PINK,
        detail,
      );
    }
  }
  return part;
}

/** The front is a spaceship made of blocks, stepped like something drawn on a very old screen. */
function nose(detail: Detail): Part {
  const part = new Part();
  const steps: readonly (readonly [number, number, number, number])[] = [
    // Half its width, how high it is, where it is and how long it is.
    [0.72, 0.5, -1.42, 0.3],
    [0.58, 0.44, -1.7, 0.3],
    [0.42, 0.38, -1.98, 0.3],
    [0.26, 0.3, -2.26, 0.3],
    [0.12, 0.22, -2.52, 0.26],
  ];
  steps.forEach(([half, high, z, long], index) => {
    part.add('gloss', rounded([half * 2, high, long], 0.015, detail), {
      at: [0, 0.18 + high / 2, z],
      colour: index % 2 ? SLATE : INK,
    });
    const top = 0.19 + high;
    const front = z - long / 2;
    if (detail === 2 && index % 2) return;
    block(
      part,
      'glow',
      [half * 2 + 0.02, 0.035, 0.035],
      [0, top, front],
      index % 2 ? PINK : CYAN,
      detail,
    );
    for (const side of [-1, 1]) {
      block(
        part,
        'glow',
        [0.03, 0.035, long],
        [side * half, top, z],
        index % 2 ? PINK : CYAN,
        detail,
      );
      if (detail < 2)
        block(
          part,
          'glow',
          [0.03, high, 0.03],
          [side * half, 0.18 + high / 2, front],
          index % 2 ? PINK : CYAN,
          detail,
        );
    }
  });
  for (const side of [-1, 1]) {
    // Wings, each a little further back than the last.
    for (let step = 0; step < pick(detail, 3, 3, 1); step++) {
      const x = side * (0.72 + step * 0.13);
      part.add('gloss', rounded([0.14, 0.2, 0.62 - step * 0.14], 0.015, detail), {
        at: [x, 0.36, -1.52 + step * 0.13],
        colour: step % 2 ? INK : SLATE,
      });
      if (detail < 2)
        block(
          part,
          'glow',
          [0.05, 0.05, 0.62 - step * 0.14],
          [x, 0.48, -1.52 + step * 0.13],
          step % 2 ? CYAN : PINK,
          detail,
        );
    }
    block(part, 'glow', [0.12, 0.12, 0.06], [side * 0.34, 0.5, -2.14], LEMON, detail);
  }
  return part;
}

/** A row of square flames. */
function tail(detail: Detail): Part {
  const part = new Part();
  part.add('gloss', rounded([1.3, 0.6, 0.3], 0.02, detail), { at: [0, 0.48, 1.42], colour: INK });
  for (const x of [-0.42, 0, 0.42]) {
    const long = x === 0 ? 4 : 3;
    for (let step = 0; step < long; step++) {
      const size = 0.3 - step * 0.06;
      block(
        part,
        'glow',
        [size, size, 0.16],
        [x, 0.48, 1.64 + step * 0.16],
        [LEMON, '#ff9a3c', PINK, PINK][step] as string,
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
