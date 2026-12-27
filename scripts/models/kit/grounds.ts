import { BufferGeometry, Color, SphereGeometry, Vector3 } from 'three';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import type { Course } from '../../../src/simulation/rides/course.ts';
import { PAINT, bar, bulb, lathe, rounded, sheet } from './fairground.ts';
import { Part, pick, random } from './part.ts';
import type { Detail } from './part.ts';
import { Blades, clump, spread } from './plants.ts';

/** Things that stand round a Ride: roads, edges, lettering, tyres, bushes, bales and trees. */

type Point = readonly [number, number, number];
type Flat = readonly [number, number];

// Lettering

/** Each letter is drawn with a few strokes, in a box 0.7 wide and 1 high. */
const LETTERS: Readonly<Record<string, readonly (readonly Flat[])[]>> = {
  A: [
    [
      [0, 0],
      [0.35, 1],
      [0.7, 0],
    ],
    [
      [0.14, 0.36],
      [0.56, 0.36],
    ],
  ],
  B: [
    [
      [0, 0],
      [0, 1],
      [0.46, 1],
      [0.62, 0.86],
      [0.62, 0.66],
      [0.46, 0.53],
      [0, 0.53],
    ],
    [
      [0.46, 0.53],
      [0.68, 0.36],
      [0.68, 0.15],
      [0.5, 0],
      [0, 0],
    ],
  ],
  C: [
    [
      [0.68, 0.8],
      [0.5, 1],
      [0.2, 1],
      [0, 0.8],
      [0, 0.2],
      [0.2, 0],
      [0.5, 0],
      [0.68, 0.2],
    ],
  ],
  D: [
    [
      [0, 0],
      [0, 1],
      [0.42, 1],
      [0.68, 0.74],
      [0.68, 0.26],
      [0.42, 0],
      [0, 0],
    ],
  ],
  E: [
    [
      [0.64, 1],
      [0, 1],
      [0, 0],
      [0.64, 0],
    ],
    [
      [0, 0.52],
      [0.5, 0.52],
    ],
  ],
  G: [
    [
      [0.68, 0.8],
      [0.5, 1],
      [0.2, 1],
      [0, 0.8],
      [0, 0.2],
      [0.2, 0],
      [0.5, 0],
      [0.68, 0.2],
      [0.68, 0.46],
      [0.4, 0.46],
    ],
  ],
  I: [
    [
      [0.35, 0],
      [0.35, 1],
    ],
  ],
  K: [
    [
      [0, 0],
      [0, 1],
    ],
    [
      [0.66, 1],
      [0, 0.42],
    ],
    [
      [0.2, 0.6],
      [0.68, 0],
    ],
  ],
  L: [
    [
      [0, 1],
      [0, 0],
      [0.62, 0],
    ],
  ],
  M: [
    [
      [0, 0],
      [0, 1],
      [0.36, 0.42],
      [0.72, 1],
      [0.72, 0],
    ],
  ],
  O: [
    [
      [0.2, 0],
      [0, 0.2],
      [0, 0.8],
      [0.2, 1],
      [0.5, 1],
      [0.7, 0.8],
      [0.7, 0.2],
      [0.5, 0],
      [0.2, 0],
    ],
  ],
  P: [
    [
      [0, 0],
      [0, 1],
      [0.48, 1],
      [0.67, 0.84],
      [0.67, 0.6],
      [0.48, 0.45],
      [0, 0.45],
    ],
  ],
  R: [
    [
      [0, 0],
      [0, 1],
      [0.48, 1],
      [0.67, 0.84],
      [0.67, 0.62],
      [0.48, 0.48],
      [0, 0.48],
    ],
    [
      [0.38, 0.48],
      [0.7, 0],
    ],
  ],
  S: [
    [
      [0.65, 0.82],
      [0.48, 1],
      [0.2, 1],
      [0.02, 0.84],
      [0.02, 0.66],
      [0.2, 0.53],
      [0.5, 0.47],
      [0.68, 0.34],
      [0.68, 0.16],
      [0.5, 0],
      [0.18, 0],
      [0, 0.18],
    ],
  ],
  T: [
    [
      [0, 1],
      [0.7, 1],
    ],
    [
      [0.35, 1],
      [0.35, 0],
    ],
  ],
  1: [
    [
      [0.12, 0.78],
      [0.38, 1],
      [0.38, 0],
    ],
    [
      [0.12, 0],
      [0.64, 0],
    ],
  ],
  2: [
    [
      [0.02, 0.78],
      [0.2, 1],
      [0.5, 1],
      [0.67, 0.82],
      [0.67, 0.62],
      [0, 0],
      [0.68, 0],
    ],
  ],
  3: [
    [
      [0.03, 0.85],
      [0.2, 1],
      [0.48, 1],
      [0.65, 0.84],
      [0.65, 0.66],
      [0.46, 0.53],
      [0.24, 0.53],
    ],
    [
      [0.46, 0.53],
      [0.68, 0.36],
      [0.68, 0.16],
      [0.5, 0],
      [0.18, 0],
      [0, 0.16],
    ],
  ],
  4: [
    [
      [0.52, 0],
      [0.52, 1],
      [0, 0.32],
      [0.7, 0.32],
    ],
  ],
  5: [
    [
      [0.62, 1],
      [0.06, 1],
      [0.03, 0.55],
      [0.44, 0.6],
      [0.68, 0.42],
      [0.68, 0.18],
      [0.48, 0],
      [0.18, 0],
      [0, 0.15],
    ],
  ],
  6: [
    [
      [0.6, 0.92],
      [0.42, 1],
      [0.2, 0.92],
      [0.02, 0.6],
      [0.02, 0.2],
      [0.2, 0],
      [0.5, 0],
      [0.68, 0.18],
      [0.68, 0.38],
      [0.5, 0.55],
      [0.2, 0.55],
      [0.02, 0.38],
    ],
  ],
};

export interface Lettering {
  readonly at: Point;
  readonly turn?: Point;
  readonly height: number;
  readonly colour: string;
  readonly material?: MaterialName;
  /** Light bulbs along every stroke. */
  readonly bulbs?: boolean;
}

/** Raised words that face +Z, centred on a point. */
export function letters(
  part: Part,
  text: string,
  { at, turn = [0, 0, 0], height, colour, material = 'gloss', bulbs = false }: Lettering,
  detail: Detail,
): void {
  const step = 0.98;
  const word = new Part();
  const start = (-(text.length - 1) * step - 0.7) / 2;
  [...text].forEach((letter, index) => {
    const left = start + index * step;
    for (const stroke of LETTERS[letter] ?? []) {
      stroke.slice(1).forEach(([x, y], next) => {
        const [fromX, fromY] = stroke[next] as Flat;
        const [dx, dy] = [x - fromX, y - fromY];
        const size = Math.hypot(dx, dy);
        const middle: Point = [left + (x + fromX) / 2, (y + fromY) / 2 - 0.5, 0];
        word.box(
          material,
          [size + 0.13, 0.16, 0.12],
          { at: middle, turn: [0, 0, Math.atan2(dy, dx)], colour },
          9,
        );
        if (!bulbs || detail > 0) return;
        const lamps = Math.max(1, Math.round(size / 0.24));
        for (let lamp = 0; lamp < lamps; lamp++) {
          const share = (lamp + 0.5) / lamps;
          bulb(word, [left + fromX + dx * share, fromY + dy * share - 0.5, 0.075], 0.045, 1);
        }
      });
    }
  });
  part.join(word, { at, turn, size: height });
}

// Roads

/** A place beside a course, for shapes that follow a road. */
export const beside = (course: Course, metres: number, right: number, y: number): Point => {
  const { x, z, heading } = course.at(metres);
  return [
    x + Math.cos(heading) * right,
    y + course.heightAt(metres),
    z - Math.sin(heading) * right,
  ];
};

export interface Strip {
  readonly from: number;
  readonly to: number;
  /** Metres to the right of the middle. */
  readonly left: number;
  readonly right: number;
  /** Height of the left and right edges. */
  readonly y: number | Flat;
}

/** A ribbon laid along a course, seen from above. */
export function ribbon(course: Course, { from, to, left, right, y }: Strip, step: number) {
  const [yLeft, yRight] = typeof y === 'number' ? [y, y] : y;
  const along = Math.max(1, Math.round((to - from) / step));
  return sheet(Math.max(1, Math.round((right - left) / 1.2)), along, (u, v) =>
    beside(course, from + (to - from) * v, left + (right - left) * u, yLeft + (yRight - yLeft) * u),
  );
}

/** A long low shape along a course, such as a barrier. Its outline runs up one side and down. */
export function edging(
  course: Course,
  { from, to }: Pick<Strip, 'from' | 'to'>,
  outline: readonly Flat[],
  step: number,
): BufferGeometry {
  const along = Math.max(1, Math.round((to - from) / step));
  return sheet(outline.length - 1, along, (u, v) => {
    const place = u * (outline.length - 1);
    const index = Math.min(outline.length - 2, Math.floor(place));
    const [a, b] = [outline[index], outline[index + 1]] as [Flat, Flat];
    const share = place - index;
    return beside(
      course,
      from + (to - from) * v,
      a[0] + (b[0] - a[0]) * share,
      a[1] + (b[1] - a[1]) * share,
    );
  });
}

// Things to stand about

/** Tyres lying in a stack. Each one can have its own colour. */
export function tyreStack(
  part: Part,
  [x, y, z]: Point,
  count: number,
  radius: number,
  colours: readonly string[],
  detail: Detail,
): void {
  const tall = radius * 0.62;
  const outline: Flat[] = Array.from({ length: count }, (_, index): Flat[] => {
    const low = index * tall;
    return detail === 0
      ? [
          [radius * 0.84, low],
          [radius * 0.98, low + tall * 0.2],
          [radius, low + tall * 0.6],
          [radius * 0.84, low + tall * 0.98],
        ]
      : [
          [radius * 0.88, low],
          [radius, low + tall * 0.5],
        ];
  }).flat();
  const top = count * tall;
  part.add(
    'matte',
    lathe(
      [...outline, [radius * 0.8, top], [radius * 0.5, top - 0.01], [radius * 0.42, top - tall]],
      pick(detail, 14, 9, 6),
    ),
    {
      at: [x + spread(-0.02, 0.02), y, z + spread(-0.02, 0.02)],
      colour: (_, height) =>
        colours[
          Math.min(count - 1, Math.max(0, Math.floor((height - y + 0.002) / tall))) % colours.length
        ] ?? '#222222',
      vary: 0.06,
    },
  );
}

export const LEAVES = ['#4f8a3c', '#5d9845', '#437a35', '#6aa24c'] as const;

/** A round bush: soft lumps, with leaves standing out from them. */
export function bush(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  const lumps = pick(detail, 5, 3, 1);
  const leaves = new Blades();
  for (let index = 0; index < lumps; index++) {
    const angle = index * 2.4;
    const out = index === 0 ? 0 : 0.42;
    const grow = index === 0 ? 1 : spread(0.55, 0.78);
    const [dx, dy, dz] = [Math.sin(angle) * out, 0.42 * grow, Math.cos(angle) * out];
    const lump: Point = [0.62 * grow * size, 0.52 * grow * size, 0.6 * grow * size];
    part.add('leaf', clump(lump, pick(detail, 10, 7, 6), pick(detail, 7, 5, 4), 0.1), {
      at: [x + dx * size, y + dy * size, z + dz * size],
      colour: (_, py) => LEAVES[py - y > 0.5 * size ? 1 : index % 3] ?? LEAVES[0],
      vary: 0.12,
    });
    if (detail > 0) continue;
    for (let leaf = 0; leaf < 20; leaf++) {
      const [turn, tilt] = [random() * 6.3, spread(0.1, 1.4)];
      const facing = new Vector3(
        Math.sin(turn) * Math.cos(tilt),
        Math.sin(tilt),
        Math.cos(turn) * Math.cos(tilt),
      );
      const base = new Vector3(x + dx * size, y + dy * size, z + dz * size).add(
        facing
          .clone()
          .multiply(new Vector3(...lump))
          .multiplyScalar(0.96),
      );
      const tip = base
        .clone()
        .addScaledVector(facing, 0.07 * size)
        .add(new Vector3(spread(-0.09, 0.09), spread(-0.02, 0.1), spread(-0.09, 0.09)));
      const colour = new Color(LEAVES[leaf % 4]).multiplyScalar(spread(0.85, 1.25));
      leaves.add({ base, tip, width: 0.075 * size, facing, colour });
    }
  }
  if (detail === 0) part.add('leaf', leaves.geometry());
}

/** A small orchard tree. `fruit` is the colour of what grows on it, if anything does. */
export function orchardTree(
  part: Part,
  [x, y, z]: Point,
  size: number,
  detail: Detail,
  fruit?: string,
): void {
  bar(part, 'wood', [x, y, z], [x + 0.06, y + 1.5 * size, z], 0.12 * size, '#6b4a35', detail);
  if (detail < 2) {
    for (const angle of [0.6, 2.7, 4.6]) {
      bar(
        part,
        'wood',
        [x + 0.04, y + 1.1 * size, z],
        [x + Math.sin(angle) * 0.6 * size, y + 1.8 * size, z + Math.cos(angle) * 0.6 * size],
        0.06 * size,
        '#6b4a35',
        1,
      );
    }
  }
  for (const [dx, dy, dz, grow] of [
    [0, 1.75, 0, 1.45],
    [0.55, 1.45, 0.25, 0.95],
    [-0.5, 1.5, 0.3, 1],
    [0.05, 1.5, -0.55, 0.95],
  ] as const) {
    if (detail === 2 && dx !== 0) continue;
    bush(part, [x + dx * size, y + dy * size, z + dz * size], grow * size, detail);
  }
  if (!fruit || detail === 2) return;
  for (let index = 0; index < 16; index++) {
    const angle = index * 2.4;
    const height = 1.75 + (index % 5) * 0.24;
    const out = 0.95 - Math.abs(height - 2.1) * 0.35;
    part.add(
      'gloss',
      new SphereGeometry(0.075 * size, detail === 0 ? 10 : 6, detail === 0 ? 7 : 4),
      {
        at: [x + Math.sin(angle) * out * size, y + height * size, z + Math.cos(angle) * out * size],
        colour: fruit,
        vary: 0.1,
      },
    );
  }
}

/** Blades of grass and flowers in a loose patch. */
export function tufts(
  part: Part,
  spots: readonly Flat[],
  y: number,
  detail: Detail,
  flowers: readonly string[] = [],
): void {
  if (detail > 0) return;
  const grass = new Blades();
  spots.forEach(([x, z], spot) => {
    for (let index = 0; index < 7; index++) {
      const base = new Vector3(x + spread(-0.12, 0.12), y, z + spread(-0.12, 0.12));
      const tip = base
        .clone()
        .add(new Vector3(spread(-0.13, 0.13), spread(0.12, 0.3), spread(-0.13, 0.13)));
      const facing = new Vector3(spread(-1, 1), 0.7, spread(-1, 1)).normalize();
      grass.add({
        base,
        tip,
        width: 0.035,
        facing,
        colour: LEAVES[(index + spot) % 4] ?? '#5d9845',
      });
    }
    const colour = flowers[spot % Math.max(1, flowers.length)];
    if (!colour) return;
    const up = new Vector3(spread(-0.2, 0.2), 1, spread(0, 0.4)).normalize();
    grass.bloom(new Vector3(x, y + 0.27, z), up, 0.085, 5, colour, '#f2c53a');
  });
  part.add('leaf', grass.geometry());
}

/** A bale of straw, tied with string. */
export function bale(part: Part, at: Point, turn: number, detail: Detail, size = 1): void {
  const straw = new Part();
  straw.add('cloth', rounded([1, 0.46, 0.5], 0.05, detail), {
    at: [0, 0.23, 0],
    colour: (x, y, z) =>
      Math.sin(x * 37 + z * 23) * Math.cos(y * 41 + z * 13) > 0 ? '#d9b45a' : '#c99f45',
    vary: 0.08,
  });
  if (detail === 0) {
    const stalks = new Blades();
    for (let index = 0; index < 60; index++) {
      const side = index % 3;
      const [u, v] = [spread(-0.48, 0.48), spread(0.03, 0.43)];
      const w = spread(-0.23, 0.23);
      const facing = [new Vector3(0, 0, 1), new Vector3(0, 0, -1), new Vector3(0, 1, 0)][
        side
      ] as Vector3;
      const base =
        side === 2 ? new Vector3(u, 0.46, w) : new Vector3(u, v, side === 0 ? 0.25 : -0.25);
      const tip = base
        .clone()
        .add(new Vector3(spread(-0.12, 0.12), spread(-0.03, 0.05), 0))
        .addScaledVector(facing, spread(0.01, 0.05));
      stalks.add({ base, tip, width: 0.012, facing, colour: index % 2 ? '#e8cb78' : '#b98d38' });
    }
    straw.add('cloth', stalks.geometry());
  }
  if (detail < 2) {
    for (const x of [-0.27, 0.27]) {
      straw.box('cloth', [0.02, 0.475, 0.515], { at: [x, 0.23, 0], colour: '#7a4a28' });
    }
  }
  part.join(straw, { at, turn: [0, turn, 0], size });
}

/** A board of black and white squares that faces +Z. */
export function chequers(
  part: Part,
  at: Point,
  [width, height]: Flat,
  square: number,
  turn: number,
  detail: Detail,
): void {
  const board = new Part();
  const [across, up] = [Math.round(width / square), Math.round(height / square)];
  if (detail === 2) {
    board.box('gloss', [width, height, 0.05], { colour: '#8d8a84' }, 9);
  } else {
    board.box('gloss', [width, height, 0.05], { colour: PAINT.white }, 9);
    for (let column = 0; column < across; column++) {
      for (let row = 0; row < up; row++) {
        if ((column + row) % 2) continue;
        board.box(
          'gloss',
          [width / across, height / up, 0.056],
          {
            at: [((column + 0.5) / across - 0.5) * width, ((row + 0.5) / up - 0.5) * height, 0],
            colour: '#1b1c20',
          },
          9,
        );
      }
    }
  }
  part.join(board, { at, turn: [0, turn, 0] });
}

/** A flat piece of ground with softened colour, a little above the park's own grass. */
export function lawn(part: Part, width: number, depth: number, y: number, detail: Detail): void {
  part.box(
    'matte',
    [width, 0.1, depth],
    {
      at: [0, y - 0.05, 0],
      colour: (x, _, z) =>
        Math.sin(x * 0.9 + Math.sin(z * 0.7) * 2) + Math.sin(z * 1.3 + x * 0.4) > 0.3
          ? '#6f9b4c'
          : '#7aa655',
    },
    pick(detail, 0.8, 1.6, 6),
  );
}
