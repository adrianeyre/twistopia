import {
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import type { BufferGeometry, Shape } from 'three';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import { polygon } from './buildings.ts';
import {
  PAINT,
  archway,
  bulb,
  fenceRound,
  lathe,
  planks,
  rounded,
  sheet,
  steps,
  tube,
} from './fairground.ts';
import { Part, between, pick } from './part.ts';
import type { Detail } from './part.ts';
import type { Form } from './sculpt.ts';

/** Shapes for Rides that go round: roofs, panels, lights, signs, chairs and wheels. */

export type Point = readonly [number, number, number];
type Flat = readonly [number, number];

const TURN = Math.PI * 2;

/** A place round the middle. An angle of 0 is at the front, and angles grow towards +X. */
export const polar = (angle: number, radius: number, y: number): [number, number, number] => [
  Math.sin(angle) * radius,
  y,
  Math.cos(angle) * radius,
];

/** Calls back for evenly spaced places round a circle. */
export function around(
  count: number,
  each: (angle: number, index: number) => void,
  offset = 0,
): void {
  for (let index = 0; index < count; index++) each(((index + offset) / count) * TURN, index);
}

/** The next one from a list, starting again at the end. */
export const cycle = <T>(list: readonly T[], index: number): T => list[index % list.length] as T;

export const along = (from: Point, to: Point, share: number): [number, number, number] => [
  from[0] + (to[0] - from[0]) * share,
  from[1] + (to[1] - from[1]) * share,
  from[2] + (to[2] - from[2]) * share,
];

/** Bulbs spaced out along a line, with none at its ends. */
export function lights(
  part: Part,
  from: Point,
  to: Point,
  count: number,
  size: number,
  detail: Detail,
): void {
  for (let index = 1; index < count; index++) {
    bulb(part, along(from, to, index / count), size, detail);
  }
}

/** Bulbs round a level circle. */
export function halo(
  part: Part,
  radius: number,
  y: number,
  count: number,
  size: number,
  detail: Detail,
): void {
  around(count, (angle) => bulb(part, polar(angle, radius, y), size, detail));
}

/** Bulbs round an upright circle that faces +Z. */
export function wreath(
  part: Part,
  [x, y, z]: Point,
  radius: number,
  count: number,
  size: number,
  detail: Detail,
): void {
  around(count, (angle) =>
    bulb(part, [x + Math.sin(angle) * radius, y + Math.cos(angle) * radius, z], size, detail),
  );
}

export interface Roof {
  /** Its outline from the top at 0 to the edge at 1, as a distance out and a height. */
  readonly outline: (share: number) => Flat;
  readonly panels: number;
  readonly material: MaterialName;
  readonly colours: readonly (string | ((down: number) => string))[];
  /** How far each panel bulges between its seams. */
  readonly puff: number;
  /** The colour of its underside where it hangs over the edge, if that can be seen. */
  readonly lining?: string;
  /** How much further the middle of each panel reaches at the edge, which makes a wavy hem. */
  readonly tongue?: number;
}

/** A round roof in panels of cloth, shell or paint. */
export function roof(
  part: Part,
  { outline, panels, material, colours, puff, lining, tongue = 0 }: Roof,
  detail: Detail,
): void {
  const [across, down] = [pick(detail, 6, 3, 1), pick(detail, 14, 6, 3)];
  for (let index = 0; index < panels; index++) {
    const at = (u: number, v: number) => {
      const [radius, height] = outline(v);
      const round = Math.sin(u * Math.PI);
      const reach = radius + round * tongue * v ** 3;
      return polar(((index + u) / panels) * TURN, reach, height + round * puff * v);
    };
    const shape = sheet(across, down, at, true);
    if (lining) {
      const under = sheet(across, 2, (u, v) => at(u, 0.72 + v * 0.28));
      under.translate(0, -0.012, 0);
      part.add(material, under, { colour: lining });
    }
    const colour = cycle(colours, index);
    if (typeof colour === 'string') part.add(material, shape, { colour });
    else {
      const [outer] = outline(1);
      const [inner] = outline(0);
      part.add(material, shape, {
        colour: (x, _, z) =>
          colour(Math.min(1, Math.max(0, (Math.hypot(x, z) - inner) / (outer - inner)))),
      });
    }
  }
}

/** A flat shape with rounded thickness, facing +Z with its middle at z = 0. */
export const plaque = (shape: Shape, thick: number, detail: Detail): BufferGeometry => {
  const bevel = detail === 0 ? thick * 0.3 : 0;
  const geometry = new ExtrudeGeometry(shape, {
    depth: thick - bevel * 2,
    bevelEnabled: detail === 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 1,
    curveSegments: pick(detail, 10, 5, 3),
  });
  geometry.translate(0, 0, bevel - thick / 2);
  return geometry;
};

/** A star with a point at the top. */
export const star = (points: number, outer: number, inner: number): Shape =>
  polygon(
    Array.from({ length: points * 2 }, (_, index) => {
      const [angle, size] = [(index / points) * Math.PI, index % 2 ? inner : outer];
      return [Math.sin(angle) * size, Math.cos(angle) * size] as const;
    }).reverse(),
  );

/**
 * Letters as pen strokes, on a grid four wide and six high. Each pair of figures is a place, and a
 * bar lifts the pen.
 */
const STROKES: Readonly<Record<string, string>> = {
  A: '002640|1232',
  B: '00063645443303|3342413000',
  C: '4536160501103041',
  D: '0006264442201000',
  E: '46060040|0333',
  F: '460600|0333',
  G: '45361605011030414323',
  H: '0006|4640|0343',
  I: '2026',
  J: '4641301001',
  K: '0006|460340',
  L: '060040',
  M: '0006234640',
  N: '00064046',
  O: '163645413010010516',
  P: '00063645443303',
  Q: '163645413010010516|2240',
  R: '00063645443303|2340',
  S: '453616050413334241301001',
  T: '0646|2620',
  U: '060110304146',
  V: '062046',
  W: '0610233046',
  X: '0046|0640',
  Y: '062346|2320',
  Z: '06460040',
  '-': '1333',
};

export interface Lettering {
  readonly at: Point;
  /** Which way it faces, in radians. 0 faces +Z. */
  readonly turn?: number;
  readonly height: number;
  readonly colour: string;
  readonly material?: MaterialName;
}

/** A line of raised capital letters, centred on a place. Far away it is left out. */
export function lettering(
  part: Part,
  text: string,
  { at, turn = 0, height, colour, material = 'gold' }: Lettering,
  detail: Detail,
): void {
  if (detail === 2) return;
  const unit = height / 6;
  const thick = unit * 0.95;
  const wide = (letter: string) => (letter === ' ' ? 3 : letter === 'I' ? 2.2 : 5.6);
  const total = [...text].reduce((sum, letter) => sum + wide(letter), 0) - 1.6;
  const words = new Part();
  let x = -total / 2;
  for (const letter of text) {
    const left = letter === 'I' ? x - 1.7 : x;
    for (const stroke of (STROKES[letter] ?? '').split('|')) {
      const places = (stroke.match(/../g) ?? []).map(
        (pair) => [(left + Number(pair[0])) * unit, (Number(pair[1]) - 3) * unit] as const,
      );
      places.slice(1).forEach(([bx, by], index) => {
        const [ax, ay] = places[index] as Flat;
        const size = Math.hypot(bx - ax, by - ay);
        words.box(
          material,
          [size + thick * 0.9, thick, thick * 0.7],
          {
            at: [(ax + bx) / 2, (ay + by) / 2, 0],
            turn: [0, 0, Math.atan2(by - ay, bx - ax)],
            colour,
          },
          9,
        );
      });
    }
    x += wide(letter);
  }
  part.join(words, { at, turn: [0, turn, 0] });
}

/** A disc or drum on its side, facing +Z. */
export function drum(
  part: Part,
  material: MaterialName,
  at: Point,
  radius: number,
  depth: number,
  colour: string,
  detail: Detail,
): void {
  part.add(material, new CylinderGeometry(radius, radius, depth, pick(detail, 36, 18, 10)), {
    at,
    turn: [Math.PI / 2, 0, 0],
    colour,
  });
}

/** An upright ring, facing +Z. */
export function hoop(
  part: Part,
  material: MaterialName,
  at: Point,
  radius: number,
  thick: number,
  colour: string,
  detail: Detail,
): void {
  const round = pick(detail, radius > 2 ? 96 : 32, radius > 2 ? 48 : 16, radius > 2 ? 24 : 8);
  part.add(material, new TorusGeometry(radius, thick, pick(detail, 8, 5, 3), round), {
    at,
    colour,
  });
}

export const blob = (detail: Detail, sides = 16): SphereGeometry =>
  new SphereGeometry(1, pick(detail, sides, 8, 5), pick(detail, Math.ceil(sides * 0.7), 6, 4));

/** A round, stepped floor with a trimmed edge. `top` is where people stand. */
export function stage(
  part: Part,
  radius: number,
  top: number,
  { edge, floor }: { edge: string; floor: string },
  detail: Detail,
): void {
  const sides = pick(detail, 72, 36, 18);
  part.add(
    'matte',
    lathe(
      [
        [0, 0.02],
        [radius + 0.12, 0.02],
        [radius + 0.12, top * 0.45],
        [radius + 0.02, top * 0.5],
        [radius, top - 0.02],
        [radius - 0.05, top - 0.02],
      ],
      sides,
    ),
    { colour: edge },
  );
  const rings = pick(detail, Math.max(3, Math.round(radius / 0.6)), 3, 1);
  for (let index = 0; index < rings; index++) {
    const inner = (radius * index) / rings;
    const outer = (radius * (index + 1)) / rings - (detail === 0 ? 0.014 : 0);
    const points: Flat[] = [
      [outer, top - 0.03],
      [outer, top],
      [(inner + outer) / 2, top],
      [inner, top],
    ];
    part.add('wood', lathe(points, sides), { colour: floor, vary: 0.13 });
  }
}

/** Fence, arches, and the short path and steps between each arch and the floor. */
export function surroundings(
  part: Part,
  {
    halfWidth,
    halfDepth,
    entrance,
    exit,
    top = 0,
    until,
    round,
    plate,
  }: {
    halfWidth: number;
    halfDepth: number;
    entrance: number;
    exit: number;
    /** Height of the floor that the steps climb to, and where they reach it. */
    top?: number;
    until: number;
    /** For a round floor: its radius. A landing carries people from the steps on to it. */
    round?: number;
    /** The colour of the ground inside the fence. Left out, grass shows. */
    plate?: string;
  },
  detail: Detail,
): void {
  if (plate) {
    part.box(
      'matte',
      [halfWidth * 2 + 0.3, 0.12, halfDepth * 2 + 0.3],
      { at: [0, 0.03, 0], colour: plate },
      1.4,
    );
  }
  fenceRound(part, halfWidth, halfDepth, [entrance, exit], detail);
  archway(part, [entrance, 0, halfDepth], true, detail);
  archway(part, [exit, 0, halfDepth], false, detail);
  const count = Math.max(1, Math.round(top / 0.2));
  const from = top > 0.1 ? until + count * 0.32 : until;
  for (const x of [entrance, exit]) {
    part.box('matte', [1.6, 0.06, halfDepth - from + 0.1], {
      at: [x, plate ? 0.1 : 0.03, (halfDepth + from) / 2],
      colour: '#cbbf9f',
    });
    if (top > 0.1 && round) {
      const back = Math.sqrt(Math.max(0, round ** 2 - (Math.abs(x) + 0.75) ** 2)) - 0.05;
      const [middle, depth] = [(until + back) / 2, until - back];
      planks(part, [x, top - 0.004, middle], [1.5, depth], PAINT.pine, detail);
      for (const side of [-0.68, 0.68]) {
        part.box('wood', [0.1, top - 0.08, depth], {
          at: [x + side, (top - 0.08) / 2, middle],
          colour: PAINT.darkOak,
        });
      }
    }
    if (top > 0.1)
      steps(part, { x, front: from, back: until, width: 1.5, top }, PAINT.pine, detail);
  }
}

/**
 * A long body along a line of places, such as a neck, a tail or a trunk, with ridges round it if
 * wanted. Each place has its own thickness.
 */
export const coil = (
  points: readonly (readonly [...Point, number])[],
  ridges?: { readonly depth: number; readonly each: number },
): Form => {
  const parts = points.slice(1).map((b, index) => {
    const a = points[index] as readonly [...Point, number];
    return { a, b, size: (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 + (b[2] - a[2]) ** 2 };
  });
  return (x, y, z) => {
    let [nearest, place, passed] = [Infinity, 0, 0];
    for (const { a, b, size } of parts) {
      const [px, py, pz] = [x - a[0], y - a[1], z - a[2]];
      const [bx, by, bz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const share = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / size));
      const away =
        Math.hypot(px - bx * share, py - by * share, pz - bz * share) -
        (a[3] + (b[3] - a[3]) * share);
      if (away < nearest) {
        nearest = away;
        place = passed + Math.sqrt(size) * share;
      }
      passed += Math.sqrt(size);
    }
    return ridges
      ? nearest - ridges.depth * Math.abs(Math.cos((place / ridges.each) * Math.PI)) ** 0.7
      : nearest;
  };
};

/** Painted boards round the edge of a roof, with a gold frame and a jewel on each. */
export function boards(
  part: Part,
  {
    radius,
    y,
    height,
    count,
    colours,
    lean = 0.1,
    offset = 0,
  }: {
    radius: number;
    y: number;
    height: number;
    count: number;
    colours: readonly string[];
    lean?: number;
    offset?: number;
  },
  detail: Detail,
): void {
  const wide = 2 * radius * Math.tan(Math.PI / count);
  around(
    count,
    (angle, index) => {
      const turn: [number, number, number] = [lean, angle, 0];
      part.add('gloss', rounded([wide + 0.02, height, 0.08], 0.03, detail), {
        at: polar(angle, radius, y),
        turn,
        colour: cycle(colours, index),
      });
      if (detail === 2) return;
      for (const side of [-1, 1]) {
        part.add('gold', rounded([wide + 0.04, 0.05, 0.12], 0.02, 1), {
          at: polar(angle, radius - Math.sin(lean) * side * height * 0.5, y + side * height * 0.5),
          turn,
          colour: PAINT.gold,
        });
      }
    },
    offset,
  );
}

/** Four thin chains from one pin to the corners of a chair. */
export function chains(
  part: Part,
  { seat, width, front, back }: { seat: number; width: number; front: number; back: number },
  detail: Detail,
): void {
  const spread = 0.13;
  for (const side of [-1, 1]) {
    for (const z of [-front, back]) {
      const from: Point = [side * spread, -0.02, Math.sign(z) * 0.09];
      const to: Point = [side * (width / 2), seat, z];
      const size = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
      if (detail === 2 && z < 0) continue;
      const rod = new CylinderGeometry(0.012, 0.012, size, pick(detail, 5, 4, 3), 1, true);
      part.add('metal', rod, { ...between(from, to), colour: PAINT.steel });
    }
  }
  part.add('metal', rounded([spread * 2 + 0.1, 0.05, 0.24], 0.02, detail), {
    at: [0, -0.02, 0],
    colour: PAINT.iron,
  });
}

/** A curved surface with a picture on it. `colour` paints each place across and up it. */
export function painting(
  across: number,
  up: number,
  at: (u: number, v: number) => Point,
  colour: (u: number, v: number) => string,
  flip = false,
): BufferGeometry {
  const shape = sheet(across, up, at, flip);
  const paint = new Color();
  const colours: number[] = [];
  for (let row = 0; row <= up; row++) {
    for (let column = 0; column <= across; column++) {
      colours.push(...paint.set(colour(column / across, row / up)).toArray());
    }
  }
  shape.setAttribute('color', new Float32BufferAttribute(colours, 3));
  return shape;
}

/** A moulded seat with a curved back, for one person or two. Its cushion is at the origin. */
export function bucket(
  part: Part,
  {
    width,
    colour,
    trim,
    back = 0.56,
  }: { width: number; colour: string; trim: string; back?: number },
  detail: Detail,
): void {
  const [across, along_] = [pick(detail, 10, 6, 3), pick(detail, 14, 8, 4)];
  // From the front lip, back along the seat, round the corner and up the back.
  const profile = (v: number): Flat => {
    if (v < 0.42) return [-0.24 + (v / 0.42) * 0.36, -0.01 - 0.03 * Math.sin((v / 0.42) * Math.PI)];
    const bend = Math.min(1, (v - 0.42) / 0.22);
    const rise = Math.max(0, (v - 0.64) / 0.36);
    return [
      0.12 + Math.sin((bend * Math.PI) / 2) * 0.12 + rise * 0.05,
      0.12 * (1 - Math.cos((bend * Math.PI) / 2)) + rise * (back - 0.12),
    ];
  };
  const shell = (out: number, flip: boolean) =>
    sheet(
      across,
      along_,
      (u, v) => {
        const [z, y] = profile(v);
        const side = u * 2 - 1;
        const round = 1 - 0.18 * Math.max(0, (v - 0.8) / 0.2) ** 2;
        const curl = Math.abs(side) ** 5 * 0.11;
        return [
          side * (width / 2) * round,
          y + curl * (v < 0.6 ? 1 : 0.2) - out * (v < 0.55 ? 1 : 0.3),
          z - (v > 0.55 ? curl * 0.8 : 0) + out * (v > 0.5 ? 1 : 0),
        ];
      },
      flip,
    );
  part.add('gloss', shell(0, true), { colour });
  part.add('gloss', shell(0.035, false), { colour });
  if (detail === 2) return;
  const rim = Array.from({ length: 9 }, (_, index): Point => {
    const angle = (index / 8) * Math.PI;
    return [
      -Math.cos(angle) * (width / 2) * (0.82 + 0.18 * Math.abs(Math.cos(angle))),
      back - 0.03 - 0.32 * Math.abs(Math.cos(angle)) ** 3,
      0.27 - 0.06 * Math.abs(Math.cos(angle)),
    ];
  });
  part.add('gold', tube(rim, 0.018, detail), { colour: trim });
  // The bar that holds people in.
  part.add(
    'metal',
    tube(
      [
        [-width / 2, 0.16, 0.16],
        [-width / 2, 0.24, -0.12],
        [-width / 2 + 0.06, 0.25, -0.3],
        [0, 0.25, -0.33],
        [width / 2 - 0.06, 0.25, -0.3],
        [width / 2, 0.24, -0.12],
        [width / 2, 0.16, 0.16],
      ],
      0.017,
      detail,
    ),
    { colour: PAINT.steel },
  );
}

/** A light bulb for places seen from far off, where there are hundreds of them. */
export function spark(part: Part, at: Point, size: number, detail: Detail): void {
  if (detail === 2) return;
  part.add('bulb', new SphereGeometry(size, 6, 4), { at, colour: PAINT.bulb });
}

/** A place on an upright wheel. An angle of 0 is at the bottom, as for its first cabin. */
export const onWheel = (angle: number, radius: number, z: number): [number, number, number] => [
  Math.sin(angle) * radius,
  -Math.cos(angle) * radius,
  z,
];

/** A pair of legs from an axle down to the ground, on one side of a wheel. */
export function legs(
  part: Part,
  {
    top,
    foot,
    thick,
    colour,
    tie,
  }: { top: Point; foot: Point; thick: number; colour: string; tie?: number },
  detail: Detail,
): void {
  const sides = pick(detail, 20, 10, 6);
  for (const side of [-1, 1]) {
    const from: Point = [foot[0] * side, foot[1], foot[2]];
    const { length, ...placing } = between(from, top);
    part.add(
      'gloss',
      new CylinderGeometry(thick * 0.72, thick, length, sides, pick(detail, 6, 2, 1)),
      { ...placing, colour },
    );
    part.add('matte', rounded([thick * 4.4, 0.34, thick * 4.4], 0.06, detail), {
      at: [from[0], foot[1] + 0.13, foot[2]],
      colour: '#a8a294',
    });
    if (detail < 2) {
      part.add('metal', new CylinderGeometry(thick * 1.35, thick * 1.5, 0.18, sides), {
        at: [from[0], foot[1] + 0.36, foot[2]],
        colour: PAINT.iron,
      });
    }
  }
  if (tie) {
    const at = along([foot[0], foot[1], foot[2]], top, tie);
    part.add('gloss', new CylinderGeometry(thick * 0.55, thick * 0.55, at[0] * 2, sides), {
      at: [0, at[1], at[2]],
      turn: [0, 0, Math.PI / 2],
      colour,
    });
  }
}

/** A wall that goes round a rounded oblong. `heights` runs from its foot to its top. */
export function shell(
  across: number,
  heights: readonly (readonly [grow: number, y: number])[],
  [halfX, halfZ]: Flat,
  square: number,
  flip: boolean,
): BufferGeometry {
  const power = 2 / square;
  const bend = (value: number) => Math.sign(value) * Math.abs(value) ** power;
  return sheet(
    across,
    heights.length - 1,
    (u, v) => {
      const [grow, y] = heights[Math.round(v * (heights.length - 1))] as readonly [number, number];
      const angle = u * TURN;
      return [bend(Math.sin(angle)) * halfX * grow, y, bend(Math.cos(angle)) * halfZ * grow];
    },
    flip,
  );
}
