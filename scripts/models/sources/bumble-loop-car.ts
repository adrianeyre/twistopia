import { cowl, runningGear } from '../kit/coaster.ts';
import type { CarLook, Section } from '../kit/coaster.ts';
import { globe, smile } from '../kit/coasters.ts';
import { lathe, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [YELLOW, BROWN, CREAM, PINK] = ['#f7c62e', '#4a3420', '#fff3cf', '#f59a7a'];
const LOOK: CarLook = {
  style: 'junior',
  frame: BROWN,
  wheel: '#8fc95a',
  seat: '#8a5a34',
  padding: '#fff3cf',
  bar: '#8fc95a',
  holds: 'lap',
  floor: 0.5,
};
const OPEN = { from: 0.44, to: 1.06 };

/** The round body of a bee, at any place along it. */
const girth = (z: number): Section => {
  const round = Math.sqrt(Math.max(0, 1 - (z / 1.34) ** 2));
  return [z, 0.2 + round * 0.56, 0.42 - round * 0.36, 0.74 + round * 0.62];
};

/** One stripe of the body, in a single clean colour. */
function stripe(part: Part, from: number, to: number, colour: string, detail: Detail): void {
  part.add('gloss', cowl([girth(from), girth((from + to) / 2), girth(to)], detail, 2.2, OPEN), {
    colour,
  });
}

function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  const edges = [-1.08, -0.78, -0.47, -0.16, 0.16, 0.47, 0.78, 1.08];
  edges.slice(1).forEach((to, index) => {
    stripe(part, edges[index] as number, to, index % 2 ? BROWN : YELLOW, detail);
  });
  for (const z of [-0.86, 0.86]) {
    part.add('gloss', globe(detail, 24), {
      at: [0, 0.54, z],
      size: [0.6, 0.42, 0.22],
      colour: YELLOW,
    });
  }
  for (const side of [-1, 1]) {
    part.add(
      'cloth',
      tube(
        [
          [side * 0.56, 0.87, -0.98],
          [side * 0.72, 0.87, -0.5],
          [side * 0.77, 0.87, 0],
          [side * 0.72, 0.87, 0.5],
          [side * 0.56, 0.87, 0.98],
        ],
        0.05,
        detail,
      ),
      { colour: CREAM },
    );
    for (const z of [-0.98, 0.98]) {
      part.add('cloth', globe(detail, 12), {
        at: [side * 0.56, 0.87, z],
        size: 0.066,
        colour: CREAM,
      });
    }
    // Two small wings on each side, much too small to lift anybody.
    for (const [z, long, turn] of [
      [0.5, 0.36, 0.35],
      [0.74, 0.25, -0.1],
    ] as const) {
      part.add('gloss', globe(detail, 20), {
        at: [side * 0.88, 1.06 - (0.74 - z) * 0.1, z],
        size: [0.2, 0.022, long],
        turn: [0.25, side * turn, side * 0.75],
        colour: '#e9f7ff',
      });
    }
  }
  return part;
}

/** The first bee has a face. It keeps low, so that small riders can see over it. */
function nose(detail: Detail): Part {
  const part = new Part();
  part.add('gloss', globe(detail, 30), {
    at: [0, 0.53, -1.5],
    size: [0.64, 0.54, 0.52],
    colour: YELLOW,
  });
  part.add('gloss', globe(detail, 26), {
    at: [0, 0.68, -1.4],
    size: [0.6, 0.43, 0.44],
    colour: BROWN,
  });
  for (const side of [-1, 1]) {
    part.add('gloss', globe(detail, 20), {
      at: [side * 0.23, 0.66, -1.9],
      size: [0.145, 0.19, 0.1],
      colour: '#ffffff',
    });
    part.add('gloss', globe(detail, 16), {
      at: [side * 0.205, 0.64, -1.98],
      size: [0.075, 0.105, 0.035],
      colour: '#241810',
    });
    part.add('gloss', globe(detail, 14), {
      at: [side * 0.42, 0.42, -1.85],
      size: [0.1, 0.07, 0.06],
      colour: PINK,
    });
    part.add(
      'gloss',
      tube(
        [
          [side * 0.18, 1.02, -1.52],
          [side * 0.24, 1.2, -1.62],
          [side * 0.38, 1.24, -1.82],
        ],
        0.03,
        detail,
      ),
      { colour: BROWN },
    );
    part.add('bulb', globe(detail, 14), {
      at: [side * 0.4, 1.23, -1.87],
      size: 0.08,
      colour: '#ffdf7a',
    });
    if (detail < 2) {
      part.add('gloss', globe(1, 8), {
        at: [side * 0.18, 0.69, -2.01],
        size: 0.022,
        colour: '#ffffff',
      });
    }
  }
  smile(part, [0, 0.42, -2.0], 0.2, '#7a3a20', detail);
  return part;
}

/** The last bee has a sting, but it is only a soft one. */
function tail(detail: Detail): Part {
  const part = new Part();
  const taper = (z: number): Section => {
    const share = (z - 0.95) / 0.85;
    const half = 0.56 * Math.sqrt(Math.max(0, 1 - share * share)) + 0.04;
    return [z, half, 0.58 - half * 0.72, 0.58 + half * 0.7];
  };
  const edges = [0.95, 1.18, 1.4, 1.6, 1.78];
  edges.slice(1).forEach((to, index) => {
    const from = edges[index] as number;
    part.add('gloss', cowl([taper(from), taper((from + to) / 2), taper(to)], detail, 2.1), {
      colour: index % 2 ? YELLOW : BROWN,
    });
  });
  part.add(
    'gloss',
    lathe(
      [
        [0.1, 0],
        [0.07, 0.12],
        [0.025, 0.24],
        [0, 0.27],
      ],
      pick(detail, 16, 9, 5),
    ),
    { at: [0, 0.58, 1.74], turn: [Math.PI / 2, 0, 0], colour: BROWN },
  );
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.5,
} satisfies ModelSource;
