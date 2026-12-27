import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import type { BufferGeometry, Shape } from 'three';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import { polygon } from './buildings.ts';
import {
  PAINT,
  bar,
  bulb,
  lathe,
  planks,
  railings,
  ring,
  rounded,
  sheet,
  steps,
  tube,
} from './fairground.ts';
import { Part, pick } from './part.ts';
import type { Detail, Placing } from './part.ts';
import { around, blob, cycle, lettering, onWheel, polar } from './round.ts';
import type { Point } from './round.ts';
import { ball, blend, carve, egg, limb, mirrored, sculpt, slab } from './sculpt.ts';
import type { Form } from './sculpt.ts';

/** Shapes shared by carousels and big wheels: decks, mounts, saddles, rims, benches and signs. */

export const TURN = Math.PI * 2;
/** Lies a flat ring down on the ground. */
export const FLAT: Point = [Math.PI / 2, 0, 0];

type Flat = readonly [number, number];

/** A shape turned on a lathe, with a sensible number of sides for its detail level. */
export function turned(
  part: Part,
  material: MaterialName,
  points: readonly Flat[],
  colour: Placing['colour'],
  detail: Detail,
  at: Point = [0, 0, 0],
  sides = 48,
): void {
  part.add(
    material,
    lathe(points, pick(detail, sides, Math.ceil(sides / 2), Math.max(6, Math.ceil(sides / 4)))),
    {
      at,
      ...(colour !== undefined && { colour }),
    },
  );
}

/** A level ring, such as a band of gold round a roof. */
export function band(
  part: Part,
  material: MaterialName,
  radius: number,
  y: number,
  thick: number,
  colour: string,
  detail: Detail,
): void {
  part.add(material, ring(radius, thick, detail), { at: [0, y, 0], turn: FLAT, colour });
}

/** The fixed kerb round a turning deck, and the dark pit below it. `radius` is the deck's. */
export function kerb(
  part: Part,
  { radius, colour, pit, lip }: { radius: number; colour: string; pit: string; lip?: string },
  detail: Detail,
): void {
  turned(
    part,
    'matte',
    [
      [0, 0.02],
      [radius + 0.75, 0.02],
      [radius + 0.75, 0.15],
      [radius + 0.67, 0.2],
      [radius + 0.24, 0.2],
      [radius + 0.24, 0.34],
      [radius + 0.17, 0.37],
      [radius + 0.1, 0.2],
    ],
    colour,
    detail,
    [0, 0, 0],
    64,
  );
  part.add(
    'matte',
    new CylinderGeometry(radius - 0.15, radius - 0.15, 0.1, pick(detail, 48, 24, 12)),
    {
      at: [0, 0.2, 0],
      colour: pit,
    },
  );
  if (lip) band(part, 'gloss', radius + 0.72, 0.17, 0.05, lip, detail);
}

/** A floor of boards in rings. The colours repeat from the middle outwards. */
export function deckRings(
  part: Part,
  {
    inner,
    outer,
    colours,
    rings = 8,
    material = 'wood',
    y = 0,
  }: {
    inner: number;
    outer: number;
    colours: readonly string[];
    rings?: number;
    material?: MaterialName;
    y?: number;
  },
  detail: Detail,
): void {
  const count = pick(detail, rings, Math.ceil(rings / 2), 2);
  for (let index = 0; index < count; index++) {
    const from = inner + ((outer - inner) * index) / count;
    const to = inner + ((outer - inner) * (index + 1)) / count - (detail === 0 ? 0.014 : 0);
    part.add(
      material,
      lathe(
        [
          [to, y - 0.1],
          [to, y],
          [(from + to) / 2, y],
          [from, y],
        ],
        pick(detail, 60, 30, 14),
      ),
      { colour: cycle(colours, index), vary: 0.08 },
    );
  }
}

/** How many sixths of its height a line of raised letters is wide. */
const unitsOf = (text: string) =>
  [...text].reduce((sum, each) => sum + (each === ' ' ? 3 : each === 'I' ? 2.2 : 5.6), 0) - 1.6;

/** The name of the Ride on a framed board that faces the queue. */
export function nameBoard(
  part: Part,
  text: string,
  {
    at: [x, y, z],
    wide,
    high = 0.66,
    board,
    ink,
    edge = PAINT.gold,
    material = 'gloss',
    letters = 'gold',
  }: {
    at: Point;
    wide: number;
    high?: number;
    board: string;
    ink: string;
    edge?: string;
    material?: MaterialName;
    letters?: MaterialName;
  },
  detail: Detail,
): void {
  part.add(material, rounded([wide, high, 0.12], 0.05, detail), { at: [x, y, z], colour: board });
  const height = Math.min(high * 0.56, ((wide - 0.36) / unitsOf(text)) * 6);
  lettering(part, text, { at: [x, y, z + 0.085], height, colour: ink, material: letters }, detail);
  if (detail === 2) return;
  const edgeOn = edge === PAINT.gold ? 'gold' : 'gloss';
  for (const side of [-1, 1]) {
    part.add(edgeOn, rounded([wide + 0.1, 0.06, 0.18], 0.025, 1), {
      at: [x, y + (side * high) / 2, z],
      colour: edge,
    });
    bar(
      part,
      edgeOn,
      [x + side * (wide / 2 - 0.02), 0, z],
      [x + side * (wide / 2 - 0.02), y + high / 2 + 0.12, z],
      0.05,
      edge,
      1,
    );
    part.add(edgeOn, blob(1), {
      at: [x + side * (wide / 2 - 0.02), y + high / 2 + 0.17, z],
      size: 0.09,
      colour: edge,
    });
  }
}

/** A pair of eyes, which look a little outwards. */
export function eyes(
  part: Part,
  [x, y, z]: Point,
  size: number,
  detail: Detail,
  { white = false, colour = '#17120e' }: { white?: boolean; colour?: string } = {},
): void {
  if (detail === 2) return;
  for (const side of [-1, 1]) {
    if (white)
      part.add('gloss', new SphereGeometry(1, 12, 9), {
        at: [side * x, y, z],
        size: [size * 1.6, size * 1.8, size * 1.6],
        colour: PAINT.white,
      });
    const out = white ? size * 0.9 : 0;
    part.add('gloss', new SphereGeometry(1, 10, 8), {
      at: [side * (x + out * 0.35), y, z - out],
      size,
      colour,
    });
    part.add('gloss', new SphereGeometry(1, 6, 5), {
      at: [side * (x + out * 0.35 + size * 0.4), y + size * 0.45, z - out - size * 0.62],
      size: size * 0.3,
      colour: PAINT.white,
    });
  }
}

/** A dished saddle with a raised front and back. The rider sits at the origin. */
export function saddle(part: Part, colour: string, detail: Detail): void {
  const seat = carve(
    0.04,
    blend(
      0.05,
      egg([0, -0.06, 0.02], [0.2, 0.085, 0.3]),
      limb([-0.12, 0.05, 0.27], [0.12, 0.05, 0.27], 0.05),
      limb([-0.05, 0.05, -0.2], [0.05, 0.05, -0.2], 0.045),
    ),
    egg([0, 0.12, 0.05], [0.16, 0.11, 0.17]),
  );
  part.add(
    'gloss',
    sculpt(
      seat,
      [-0.3, -0.2, -0.36],
      [0.3, 0.18, 0.42],
      pick(detail, 0.044, 0.06, 0.12),
      () => colour,
    ),
  );
}

/** Straps and stirrups on both sides of a saddle. */
export function stirrups(part: Part, detail: Detail, wide = 0.28): void {
  if (detail === 2) return;
  for (const side of [-1, 1]) {
    part.add('metal', new CylinderGeometry(0.01, 0.01, 0.42, 5), {
      at: [side * (wide - 0.005), -0.28, -0.05],
      colour: PAINT.iron,
    });
    part.add('gold', new TorusGeometry(0.06, 0.013, 5, 12), {
      at: [side * wide, -0.53, -0.05],
      turn: [0, Math.PI / 2, 0],
      colour: PAINT.brass,
    });
  }
}

export interface Coat {
  readonly body: string | ((x: number, y: number, z: number) => string);
  readonly mane: string;
  readonly saddle: string;
  readonly cloth: string;
  readonly hoof: string;
  /** Both front legs tucked up and both hind legs stretched out, as over a jump. */
  readonly isLeaping?: boolean;
}

/** A carved fairground horse, with a saddle at the origin. It faces -Z. */
export function horse(coat: Coat, detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.042, 0.066, 0.125);
  const front = (side: number, reach: number) => [
    limb([side * 0.1, -0.4, -0.4], [side * 0.11, -0.6, -0.62 - reach], 0.095, 0.055),
    limb([side * 0.11, -0.6, -0.62 - reach], [side * 0.11, -0.8, -0.5 - reach * 1.2], 0.05, 0.038),
  ];
  const hind = (side: number, reach: number) => [
    limb([side * 0.11, -0.34, 0.42], [side * 0.12, -0.58, 0.5 + reach], 0.15, 0.07),
    limb([side * 0.12, -0.58, 0.5 + reach], [side * 0.12, -0.74, 0.7 + reach], 0.06, 0.04),
    limb([side * 0.12, -0.74, 0.7 + reach], [side * 0.12, -0.88, 0.74 + reach], 0.04, 0.038),
  ];
  const [ahead, near, long, short] = coat.isLeaping
    ? [0.16, 0.1, 0.2, 0.14]
    : [0.1, -0.02, 0.06, -0.04];
  const form = blend(
    0.03,
    carve(
      0.05,
      blend(
        0.09,
        limb([0, -0.29, 0.34], [0, -0.27, -0.3], 0.235, 0.215),
        egg([0, -0.26, 0.42], [0.23, 0.24, 0.24]),
        egg([0, -0.28, -0.4], [0.19, 0.23, 0.2]),
        limb([0, -0.16, -0.46], [0, 0.28, -0.74], 0.165, 0.1),
        limb([0, 0.34, -0.76], [0, 0.1, -1.04], 0.1, 0.064),
        egg([0, 0.28, -0.8], [0.085, 0.12, 0.12]),
        ball([0, 0.08, -1.05], 0.07),
        ...front(-1, ahead),
        ...front(1, near),
        ...hind(-1, long),
        ...hind(1, short),
      ),
      slab([0, 0.05, -1.13], [0.05, 0.01, 0.06], 0.004),
    ),
    mirrored(limb([0.05, 0.42, -0.72], [0.065, 0.54, -0.74], 0.036, 0.012)),
  );
  const { body } = coat;
  part.add(
    'gloss',
    sculpt(form, [-0.34, -1, -1.24], [0.34, 0.62, 1.06], cell, (x, y, z) =>
      y < -0.8 || (y < -0.72 && z < 0)
        ? coat.hoof
        : typeof body === 'string'
          ? body
          : body(x, y, z),
    ),
  );
  const locks = [
    ...Array.from({ length: 7 }, (_, index) => {
      const share = index / 6;
      const [y, z] = [0.46 - share * 0.52, -0.72 + share * 0.34];
      return limb([0.02, y, z], [0.1, y - 0.13, z + 0.07], 0.058, 0.024);
    }),
    limb([0, 0.46, -0.76], [0.01, 0.36, -0.9], 0.048, 0.024),
  ];
  const tail = [
    limb([0, -0.14, 0.62], [0, -0.1, 0.8], 0.05, 0.07),
    limb([0, -0.1, 0.8], [0, -0.42, 0.95], 0.07, 0.075),
    limb([0, -0.42, 0.95], [0, -0.68, 0.88], 0.075, 0.025),
  ];
  part.add(
    'gloss',
    sculpt(
      blend(0.045, ...locks),
      [-0.13, -0.27, -1.02],
      [0.24, 0.62, -0.2],
      cell,
      () => coat.mane,
    ),
  );
  part.add(
    'gloss',
    sculpt(blend(0.05, ...tail), [-0.18, -0.82, 0.48], [0.18, 0.08, 1.14], cell, () => coat.mane),
  );
  saddle(part, coat.saddle, detail);
  if (detail === 2) return part;
  part.add('cloth', new CylinderGeometry(0.264, 0.264, 0.62, 20, 2, true, -1.5, 3), {
    at: [0, -0.28, 0.04],
    turn: [Math.PI / 2, 0, Math.PI],
    colour: coat.cloth,
  });
  for (const [size, thick, at, lean] of [
    [0.264, 0.017, [0, -0.28, -0.27], 0],
    [0.268, 0.017, [0, -0.28, 0.35], 0],
    [0.086, 0.012, [0, 0.17, -0.965], 0.75],
    [0.117, 0.012, [0, 0.31, -0.79], 0.75],
    [0.204, 0.02, [0, -0.1, -0.52], 0.95],
  ] as const) {
    part.add('gold', new TorusGeometry(size, thick, 5, 20), {
      at,
      turn: [lean, 0, 0],
      colour: PAINT.gold,
    });
  }
  eyes(part, [0.077, 0.32, -0.86], 0.022, detail);
  for (const side of [-1, 1]) {
    part.add(
      'gloss',
      tube(
        [
          [side * 0.085, 0.16, -0.98],
          [side * 0.15, 0.16, -0.62],
          [side * 0.06, 0.12, -0.3],
        ],
        0.011,
        1,
      ),
      { colour: coat.saddle },
    );
  }
  stirrups(part, detail);
  return part;
}

/** Four legs in mid-stride, each with a hip, a knee and a foot. */
export const legsOf = ({
  x,
  hip,
  knee,
  foot,
  front,
  back,
  thick,
  thin,
}: Readonly<
  Record<'x' | 'hip' | 'knee' | 'foot' | 'front' | 'back' | 'thick' | 'thin', number>
>): Form[] =>
  (
    [
      [-1, front, -0.17],
      [1, front, 0.12],
      [-1, back, 0.13],
      [1, back, -0.13],
    ] as const
  ).flatMap(([side, z, swing]) => {
    const bend = z + swing * 0.45 + (z === back ? 0.05 : -0.05);
    return [
      limb([side * x, hip, z], [side * x * 1.02, knee, bend], thick, thin * 1.1),
      limb([side * x * 1.02, knee, bend], [side * x, foot, z + swing], thin, thin * 0.95),
    ];
  });

/** A crescent that opens towards +X. `cut` and `shift` are the size and place of the bite. */
export function crescent(radius: number, cut: number, shift: number, steps = 24): Shape {
  const x = (radius ** 2 - cut ** 2 + shift ** 2) / (2 * shift);
  const y = Math.sqrt(Math.max(0, radius ** 2 - x ** 2));
  const [outer, inner] = [Math.atan2(y, x), Math.atan2(y, x - shift)];
  const arc = (size: number, middle: number, from: number, to: number) =>
    Array.from({ length: steps + 1 }, (_, index): Flat => {
      const angle = from + ((to - from) * index) / steps;
      return [middle + Math.cos(angle) * size, Math.sin(angle) * size];
    });
  return polygon([
    ...arc(radius, 0, outer, TURN - outer),
    ...arc(cut, shift, TURN - inner, inner).slice(1, -1),
  ]);
}

/** A soft white cloud made of round lumps. */
export function cloud(
  part: Part,
  [x, y, z]: Point,
  size: number,
  detail: Detail,
  { top = '#ffffff', under = '#cfd9e8' }: { top?: string; under?: string } = {},
): void {
  for (const [dx, dy, dz, radius] of [
    [-0.95, 0.28, 0, 0.5],
    [-0.35, 0.55, 0.1, 0.72],
    [0.4, 0.45, -0.05, 0.64],
    [0.98, 0.25, 0.05, 0.44],
    [0, 0.22, 0.42, 0.42],
  ] as const) {
    if (detail === 2 && radius < 0.6) continue;
    part.add('matte', blob(detail, 14), {
      at: [x + dx * size, y + dy * size, z + dz * size],
      size: [radius * size, radius * size * 0.82, radius * size * 0.72],
      colour: (_, py) => (py > y + 0.35 * size ? top : under),
    });
  }
}

/** Two rims of an upright wheel, with lattice, spokes, bearings for the cabins and bulbs. */
export function rims(
  part: Part,
  {
    radius,
    half,
    cabins,
    depth,
    colour,
    lattice,
    material = 'gloss',
    thick = 0.11,
    lights = 3,
  }: {
    radius: number;
    /** From the middle of the wheel out to each rim. */
    half: number;
    cabins: number;
    /** From the outer hoop to the inner one. */
    depth: number;
    colour: string;
    lattice: string;
    material?: MaterialName;
    thick?: number;
    /** Bulbs between one bay of the lattice and the next. */
    lights?: number;
  },
  detail: Detail,
): void {
  const bays = cabins * 2;
  const sides = pick(detail, 6, 5, 3);
  const round = pick(detail, bays * 3, bays * 2, bays);
  const step = TURN / bays;
  const slim = detail === 0 ? 1 : 2;
  for (const side of [-1, 1]) {
    const z = side * half;
    for (const [size, wide] of [
      [radius, thick],
      [radius - depth, thick * 0.8],
    ] as const)
      part.add(material, new TorusGeometry(size, wide, sides, round), { at: [0, 0, z], colour });
    for (let bay = 0; bay < bays; bay++) {
      const angle = bay * step;
      if (detail < 2 || bay % 2 === 0)
        bar(
          part,
          'metal',
          onWheel(angle, radius, z),
          onWheel(angle, radius - depth, z),
          0.05,
          lattice,
          2,
        );
      if (detail === 2) continue;
      bar(
        part,
        'metal',
        onWheel(angle, radius - depth, z),
        onWheel(angle + step / 2, radius, z),
        0.035,
        lattice,
        slim,
      );
      bar(
        part,
        'metal',
        onWheel(angle + step / 2, radius, z),
        onWheel(angle + step, radius - depth, z),
        0.035,
        lattice,
        slim,
      );
      for (let light = 0; light < lights; light++)
        glint(
          part,
          onWheel(angle + (step * light) / lights, radius + thick, z + side * thick * 0.6),
          0.075,
          detail,
        );
    }
    if (detail === 2) continue;
    around(cabins, (angle) =>
      part.add('metal', new CylinderGeometry(0.17, 0.17, 0.16, 10), {
        at: onWheel(angle, radius, side * (half - thick * 0.6)),
        turn: [Math.PI / 2, 0, 0],
        colour: PAINT.iron,
      }),
    );
  }
}

/** One of hundreds of small lights. A glow keeps its own colour, and a bulb is always warm. */
export function glint(part: Part, at: Point, size: number, detail: Detail, colour?: string): void {
  if (detail === 2) return;
  part.add(
    colour ? 'glow' : 'bulb',
    new SphereGeometry(size, detail === 0 ? 6 : 4, detail === 0 ? 4 : 3),
    {
      at,
      colour: colour ?? PAINT.bulb,
    },
  );
}

/** A padded bench whose cushion is at y. It faces along -Z before `turn`. */
export function bench(
  part: Part,
  {
    at: [x, y, z],
    turn = 0,
    wide,
    cushion,
    frame,
    back = 0.5,
    floor = 0.42,
  }: {
    at: Point;
    turn?: number;
    wide: number;
    cushion: string;
    frame: string;
    /** Height of its back, or 0 for none. */
    back?: number;
    /** How far down its legs reach. */
    floor?: number;
  },
  detail: Detail,
): void {
  const seat = new Part();
  seat.add('cloth', rounded([wide, 0.12, 0.46], 0.05, detail), {
    at: [0, -0.06, 0.02],
    colour: cushion,
  });
  if (detail < 2)
    seat.box('gloss', [wide * 0.94, floor - 0.12, 0.34], {
      at: [0, -0.12 - (floor - 0.12) / 2, 0.06],
      colour: frame,
    });
  if (back)
    seat.add('cloth', rounded([wide, back, 0.1], 0.045, detail), {
      at: [0, back / 2 + 0.02, 0.27],
      turn: [0.12, 0, 0],
      colour: cushion,
    });
  part.join(seat, { at: [x, y, z], turn: [0, turn, 0] });
}

/** A surface that can be seen from both sides, in any material. */
export function twoSided(
  part: Part,
  material: MaterialName,
  across: number,
  along: number,
  at: (u: number, v: number) => Point,
  placing: Placing = {},
): void {
  for (const flip of [false, true]) part.add(material, sheet(across, along, at, flip), placing);
}

/** Bulbs or small shapes hung evenly round a level circle. */
export function fringe(
  part: Part,
  radius: number,
  y: number,
  count: number,
  shape: (index: number) => { geometry: BufferGeometry; material: MaterialName; colour: string },
): void {
  around(count, (angle, index) => {
    const { geometry, material, colour } = shape(index);
    part.add(material, geometry, { at: polar(angle, radius, y), turn: [0, angle, 0], colour });
  });
}

/** A globe lamp on a post. */
export function globeLamp(
  part: Part,
  [x, y, z]: Point,
  high: number,
  colour: string,
  detail: Detail,
): void {
  bar(part, 'metal', [x, y, z], [x, y + high, z], 0.05, colour, detail);
  if (detail === 2) return;
  turned(
    part,
    'metal',
    [
      [0.2, 0],
      [0.18, 0.08],
      [0.07, 0.2],
    ],
    colour,
    detail,
    [x, y, z],
    14,
  );
  bulb(part, [x, y + high + 0.17, z], 0.19, detail);
  part.add('gold', new TorusGeometry(0.1, 0.025, 5, 14), {
    at: [x, y + high + 0.02, z],
    turn: FLAT,
    colour: PAINT.gold,
  });
}

/**
 * The low deck under a big wheel, with steps at the front. The cabins pass through the middle of
 * it, between two rails that stop short of the `mouth` where people step in.
 */
export function boardingDeck(
  part: Part,
  {
    half,
    front,
    back,
    top,
    mouth,
    middles = [0],
    guard,
    ways,
    edge,
    boards: floor,
    mat = '#3b4656',
    material = 'gloss',
  }: {
    half: number;
    front: number;
    back: number;
    top: number;
    /** Half the width of each gap in the inner rail. */
    mouth: number;
    /** Where the wheels are, from left to right. */
    middles?: readonly number[];
    /** How far the inner rail is in front of the wheel. */
    guard: number;
    /** Where the entrance and exit are, from left to right. */
    ways: readonly [number, number];
    edge: string;
    boards: string;
    mat?: string;
    material?: MaterialName;
  },
  detail: Detail,
): void {
  const [middle, depth] = [(front + back) / 2, front - back];
  part.add(material, rounded([half * 2 + 0.1, top - 0.06, depth + 0.1], 0.05, detail), {
    at: [0, (top - 0.06) / 2, middle],
    colour: edge,
  });
  if (detail === 2)
    part.box('wood', [half * 2, 0.08, depth], { at: [0, top - 0.04, middle], colour: floor }, 20);
  else planks(part, [0, top, middle], [half * 2, depth], floor, detail);
  for (const x of middles)
    part.add('gloss', rounded([mouth * 1.7, 0.05, guard * 2 - 0.2], 0.02, detail), {
      at: [x, top + 0.01, 0],
      colour: mat,
    });
  for (const x of ways)
    steps(part, { x, front: front + 0.75, back: front, width: 1.6, top }, floor, detail);
  const [left, right] = ways;
  const [side, rail] = [half - 0.1, front - 0.1];
  const lines: readonly (readonly [number, number, number])[] = [
    [-side, left - 0.9, rail],
    [left + 0.9, right - 0.9, rail],
    [right + 0.9, side, rail],
    ...[...middles, Infinity].map((x, index): [number, number, number] => [
      index ? (middles[index - 1] as number) + mouth : -side,
      Math.min(side, x - mouth),
      guard,
    ]),
  ];
  railings(
    part,
    [
      ...(detail === 2 ? [] : lines)
        .filter(([from, to]) => to - from > 0.4)
        .map(([from, to, z]): Point[] => [
          [from, top, z],
          [to, top, z],
        ]),
      [
        [-side, top, rail],
        [-side, top, back + 0.1],
        [side, top, back + 0.1],
        [side, top, rail],
      ],
    ],
    detail,
  );
}
