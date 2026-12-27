import {
  CylinderGeometry,
  ExtrudeGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from 'three';
import type { BufferGeometry } from 'three';
import { soft } from './buildings.ts';
import {
  PAINT,
  archway,
  bar,
  bulb,
  fenceRound,
  finial,
  lathe,
  ring,
  sheet,
  steps,
  tube,
} from './fairground.ts';
import { Part, pick } from './part.ts';
import type { Detail, ModelSource, Parts, Placing } from './part.ts';
import { clump } from './plants.ts';
import { shade } from './shade.ts';

/** Shapes shared by machines that turn, lift and drop: seats, platforms, drums and booths. */

export type Point = [number, number, number];

export const TURN = Math.PI * 2;

/** A point round the middle. An angle of 0 is at the front, +Z. */
export const round = (angle: number, radius: number, y: number): Point => [
  Math.sin(angle) * radius,
  y,
  Math.cos(angle) * radius,
];

/** Lies a flat ring or star down on the ground. */
export const LYING: Point = [Math.PI / 2, 0, 0];

/**
 * Shades each part by itself. Every part is built round its own middle, so shading them together
 * would darken a car with the shadow of a tower that it never goes near.
 */
export const shadedApart = (build: (detail: Detail) => Parts, strength = 0.55): ModelSource => ({
  build: (detail) => {
    const parts = build(detail);
    for (const [name, part] of Object.entries(parts)) shade({ [name]: part }, strength);
    return parts;
  },
  shading: 0,
});

/** Repeats something evenly round a circle. */
export function around(count: number, place: (angle: number, index: number) => void): void {
  for (let index = 0; index < count; index++) place((index / count) * TURN, index);
}

/** One of many bulbs in a row, which is lighter than a bulb that stands alone. */
function pearl(part: Part, at: Point, radius: number, detail: Detail): void {
  part.add('bulb', new SphereGeometry(radius, pick(detail, 8, 5, 4), pick(detail, 5, 4, 3)), {
    at,
    colour: PAINT.bulb,
  });
}

/** A ring of bulbs that lies flat. */
export function bulbRing(
  part: Part,
  radius: number,
  y: number,
  count: number,
  size: number,
  detail: Detail,
): void {
  if (detail === 2) return;
  around(detail === 0 ? count : Math.ceil(count / 2), (angle) =>
    pearl(part, round(angle, radius, y), size, detail),
  );
}

/** Bulbs along a line. */
export function bulbLine(
  part: Part,
  from: Point,
  to: Point,
  count: number,
  size: number,
  detail: Detail,
): void {
  if (detail === 2) return;
  const all = detail === 0 ? count : Math.ceil(count / 2);
  for (let index = 0; index < all; index++) {
    const share = (index + 0.5) / all;
    pearl(
      part,
      [0, 1, 2].map(
        (axis) => (from[axis] as number) + ((to[axis] as number) - (from[axis] as number)) * share,
      ) as Point,
      size,
      detail,
    );
  }
}

/** A flat star with a raised middle, facing +Z. */
export function star(points: number, outer: number, inner: number, thick: number): BufferGeometry {
  const shape = new Shape();
  for (let index = 0; index < points * 2; index++) {
    const angle = (index / (points * 2)) * TURN;
    const radius = index % 2 ? inner : outer;
    const [x, y] = [Math.sin(angle) * radius, Math.cos(angle) * radius];
    if (index === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const bevel = thick * 0.6;
  return new ExtrudeGeometry(shape, {
    depth: thick * 0.4,
    bevelEnabled: true,
    bevelSize: Math.min(bevel, inner * 0.3),
    bevelThickness: bevel,
    bevelSegments: 1,
    curveSegments: 1,
  });
}

/** A round floor of boards laid in rings, each a little different, from its top down. */
export function ringBoards(
  part: Part,
  { inner, outer, top, colour }: { inner: number; outer: number; top: number; colour: string },
  detail: Detail,
): void {
  const rings = detail === 0 ? Math.round((outer - inner) / 0.45) : detail === 1 ? 3 : 1;
  for (let index = 0; index < rings; index++) {
    const from = inner + ((outer - inner) * index) / rings;
    const to = inner + ((outer - inner) * (index + 1)) / rings - (detail === 0 ? 0.014 : 0);
    part.add(
      'wood',
      lathe(
        [
          [from, top - 0.1],
          [to, top - 0.1],
          [to, top],
          [(from + to) / 2, top],
          [from, top],
        ],
        pick(detail, 64, 32, 16),
      ),
      { colour, vary: 0.13 },
    );
  }
}

/** A painted drum with gold bands and raised panels, as on the side of an old fairground ride. */
export function panelledDrum(
  part: Part,
  {
    radius,
    bottom,
    top,
    panels,
    colours,
    badge,
  }: {
    radius: number;
    bottom: number;
    top: number;
    panels: number;
    colours: readonly [string, string];
    /** Decorates the middle of each panel. It faces +Z. */
    badge?: (index: number) => {
      material: 'gloss' | 'gold';
      shape: BufferGeometry;
      colour: string;
    };
  },
  detail: Detail,
): void {
  const high = top - bottom;
  part.add(
    'gloss',
    new CylinderGeometry(radius, radius, high, pick(detail, panels * 3, panels * 2, panels), 1),
    { at: [0, (top + bottom) / 2, 0], colour: colours[0] },
  );
  for (const y of [bottom, top]) {
    part.add('gold', ring(radius + 0.01, detail === 2 ? 0.03 : 0.045, detail), {
      at: [0, y, 0],
      turn: LYING,
      colour: PAINT.gold,
    });
  }
  if (detail === 2) return;
  const wide = (TURN * radius) / panels;
  around(panels, (angle, index) => {
    const turn: Point = [0, angle, 0];
    part.add('gloss', soft([wide * 0.74, high * 0.7, 0.05], 0.018, detail), {
      at: round(angle, radius + 0.005, (top + bottom) / 2),
      turn,
      colour: colours[1],
    });
    const edge = angle + TURN / panels / 2;
    part.add('gold', new CylinderGeometry(0.03, 0.03, high, pick(detail, 8, 5, 4)), {
      at: round(edge, radius + 0.01, (top + bottom) / 2),
      colour: PAINT.gold,
    });
    if (badge) {
      const { material, shape, colour } = badge(index);
      part.add(material, shape, {
        at: round(angle, radius + 0.03, (top + bottom) / 2),
        turn,
        colour,
      });
    }
  });
}

export interface SeatLook {
  readonly shell: string;
  readonly pad: string;
  readonly trim: string;
  /** What holds the rider in. */
  readonly bar: 'lap' | 'harness' | 'none';
  readonly high: number;
}

/**
 * One moulded seat. The place that a rider sits is at the origin, and it faces -Z. A harness comes
 * down over both shoulders from the top of the back.
 */
export function chair(look: SeatLook, detail: Detail): Part {
  const part = new Part();
  const { shell, pad, trim, high } = look;
  part.add('gloss', soft([0.54, 0.12, 0.5], 0.05, detail), { at: [0, -0.08, 0], colour: shell });
  part.add('gloss', soft([0.54, high, 0.12], 0.055, detail), {
    at: [0, high / 2 - 0.08, 0.27],
    turn: [0.1, 0, 0],
    colour: shell,
  });
  if (detail === 2) return part;
  part.add('cloth', soft([0.4, 0.06, 0.4], 0.028, detail), { at: [0, -0.02, -0.02], colour: pad });
  part.add('cloth', soft([0.38, high * 0.56, 0.06], 0.028, detail), {
    at: [0, high * 0.4, 0.205],
    turn: [0.1, 0, 0],
    colour: pad,
  });
  part.add('cloth', soft([0.3, 0.2, 0.09], 0.04, detail), {
    at: [0, high - 0.2, 0.235],
    turn: [0.1, 0, 0],
    colour: pad,
  });
  for (const side of [-1, 1]) {
    part.add('gloss', soft([0.06, 0.26, 0.46], 0.028, detail), {
      at: [side * 0.27, 0.05, 0.02],
      colour: shell,
    });
    if (look.bar === 'harness') {
      part.add(
        'cloth',
        tube(
          [
            [side * 0.15, 0.7, 0.24],
            [side * 0.17, 0.72, 0.04],
            [side * 0.17, 0.52, -0.18],
            [side * 0.13, 0.3, -0.27],
          ],
          0.04,
          detail,
        ),
        { colour: trim },
      );
    }
  }
  if (look.bar === 'harness') {
    bar(part, 'metal', [-0.17, 0.32, -0.28], [0.17, 0.32, -0.28], 0.024, PAINT.steel, detail);
  }
  if (look.bar === 'lap') {
    part.add(
      'metal',
      tube(
        [
          [-0.29, 0.05, 0.1],
          [-0.27, 0.27, -0.24],
          [0, 0.29, -0.28],
          [0.27, 0.27, -0.24],
          [0.29, 0.05, 0.1],
        ],
        0.022,
        detail,
      ),
      { colour: PAINT.steel },
    );
  }
  return part;
}

/** The ground of a Ride: paving in two shades, a fence with gaps, and the ways in and out. */
export function plot(
  part: Part,
  {
    width,
    depth,
    doors,
    paving,
    edge,
    paths,
  }: {
    /** In tiles. */
    width: number;
    depth: number;
    /** Where the entrance and the exit are, across the front. */
    doors: readonly [number, number];
    paving: string;
    edge: string;
    /** How far in from the front the paths go. */
    paths: number;
  },
  detail: Detail,
): void {
  const [halfWidth, halfDepth] = [width * 1.5 - 0.3, depth * 1.5 - 0.3];
  part.box('matte', [halfWidth * 2, 0.1, halfDepth * 2], { at: [0, 0.03, 0], colour: paving }, 1);
  for (const [size, at] of [
    [
      [halfWidth * 2, 0.14, 0.26],
      [0, 0.05, halfDepth - 0.13],
    ],
    [
      [halfWidth * 2, 0.14, 0.26],
      [0, 0.05, -halfDepth + 0.13],
    ],
    [
      [0.26, 0.14, halfDepth * 2 - 0.52],
      [halfWidth - 0.13, 0.05, 0],
    ],
    [
      [0.26, 0.14, halfDepth * 2 - 0.52],
      [-halfWidth + 0.13, 0.05, 0],
    ],
  ] as [Point, Point][]) {
    part.box('matte', size, { at, colour: edge }, 1);
  }
  fenceRound(part, halfWidth, halfDepth, doors, detail);
  doors.forEach((x, index) => {
    archway(part, [x, 0.05, halfDepth], index === 0, detail);
    if (detail === 2) return;
    // Flagstones from the gate to the Ride.
    const rows = Math.max(1, Math.round(paths / 0.5));
    for (let row = 0; row < rows; row++) {
      for (const column of [-1, 0, 1]) {
        part.add('matte', soft([0.46, 0.05, 0.46], 0.015, detail), {
          at: [x + column * 0.49, 0.09, halfDepth - 0.35 - row * 0.5],
          colour: edge,
          vary: 0.07,
        });
      }
    }
  });
  for (const x of [-halfWidth, halfWidth]) {
    for (const z of [-halfDepth, halfDepth]) finial(part, [x, 1.05, z], 0.2, detail);
  }
}

/** Steps up to a platform, with a rail on each side. */
export function stairs(
  part: Part,
  {
    x,
    front,
    back,
    top,
    width = 1.5,
  }: { x: number; front: number; back: number; top: number; width?: number },
  colour: string,
  detail: Detail,
): void {
  steps(part, { x, front, back, width, top }, colour, detail);
  if (detail === 2) return;
  for (const side of [-1, 1]) {
    const reach = x + side * (width / 2 + 0.03);
    const [low, high]: [Point, Point] = [
      [reach, 0.05, front],
      [reach, top, back],
    ];
    for (const [px, y, z] of [low, high]) {
      bar(part, 'gold', [px, y, z], [px, y + 0.95, z], 0.03, PAINT.brass, detail);
      part.add('gold', new SphereGeometry(0.055, pick(detail, 10, 6, 4), pick(detail, 8, 4, 3)), {
        at: [px, y + 0.98, z],
        colour: PAINT.gold,
      });
    }
    bar(
      part,
      'gold',
      [low[0], low[1] + 0.9, low[2]],
      [high[0], high[1] + 0.9, high[2]],
      0.025,
      PAINT.brass,
      detail,
    );
  }
}

/** The little hut that the Ride is worked from. It looks along +Z. */
export function booth(
  { wall, roof, trim }: { wall: string; roof: string; trim: string },
  detail: Detail,
): Part {
  const part = new Part();
  part.add('matte', soft([1.5, 0.12, 1.5], 0.03, detail), {
    at: [0, 0.1, 0],
    colour: PAINT.concrete,
  });
  part.add('gloss', soft([1.26, 0.95, 1.26], 0.03, detail), { at: [0, 0.62, 0], colour: wall });
  part.add('glass', soft([1.16, 0.86, 1.16], 0.02, detail), {
    at: [0, 1.5, 0],
    colour: '#bcd6de',
  });
  for (const x of [-0.6, 0.6]) {
    for (const z of [-0.6, 0.6]) {
      part.add('gloss', soft([0.1, 0.95, 0.1], 0.02, detail), {
        at: [x, 1.52, z],
        colour: trim,
      });
    }
  }
  part.add('gloss', soft([1.42, 0.12, 1.42], 0.04, detail), { at: [0, 2, 0], colour: trim });
  part.add(
    'gloss',
    lathe(
      [
        [0.98, 0],
        [0.95, 0.06],
        [0.62, 0.28],
        [0.3, 0.62],
        [0.08, 0.74],
        [0, 0.76],
      ],
      pick(detail, 4, 4, 4),
    ),
    { at: [0, 2.06, 0], turn: [0, Math.PI / 4, 0], colour: roof },
  );
  if (detail === 2) return part;
  finial(part, [0, 2.78, 0], 0.16, detail);
  part.add('gold', soft([1.32, 0.05, 1.32], 0.02, detail), {
    at: [0, 1.08, 0],
    colour: PAINT.gold,
  });
  for (const face of [0, 1, 2, 3]) {
    const turn = (face * Math.PI) / 2;
    part.add('gloss', soft([0.8, 0.56, 0.05], 0.02, detail), {
      at: round(turn, 0.635, 0.6),
      turn: [0, turn, 0],
      colour: trim,
    });
    for (let index = 0; index < 5; index++) {
      const [x, , z] = round(turn, 0.74, 0);
      const along = (index - 2) * 0.28;
      bulb(part, [x + Math.cos(turn) * along, 2.02, z - Math.sin(turn) * along], 0.035, detail);
    }
  }
  // The levers and dials on its desk.
  for (const [x, colour] of [
    [-0.25, PAINT.red],
    [0, PAINT.green],
    [0.25, PAINT.yellow],
  ] as const) {
    bar(part, 'metal', [x, 1.05, 0.35], [x, 1.32, 0.42], 0.018, PAINT.steel, detail);
    part.add('gloss', new SphereGeometry(0.045, 8, 6), { at: [x, 1.34, 0.425], colour });
  }
  return part;
}

/** A low, rounded bush, with flowers if a colour is given. */
export function bush(
  part: Part,
  at: Point,
  size: number,
  colour: string,
  detail: Detail,
  flower?: string,
): void {
  for (const [x, y, z, scale] of [
    [0, 0.42, 0, 1],
    [0.42, 0.3, 0.2, 0.72],
    [-0.38, 0.3, 0.24, 0.76],
    [0.05, 0.28, -0.4, 0.7],
  ] as const) {
    if (detail === 2 && scale < 1) continue;
    part.add(
      'leaf',
      clump(
        [0.52 * scale, 0.46 * scale, 0.52 * scale],
        pick(detail, 16, 9, 6),
        pick(detail, 11, 6, 4),
        0.16,
      ),
      {
        at: [at[0] + x * size, at[1] + y * size, at[2] + z * size],
        size,
        colour,
        vary: 0.1,
      },
    );
  }
  if (!flower || detail === 2) return;
  around(detail === 0 ? 11 : 5, (angle, index) => {
    const rise = 0.42 + (index % 3) * 0.17;
    const out = 0.62 - (index % 3) * 0.14;
    const [x, y, z] = round(angle * 1.9, out * size, rise * size);
    part.add('gloss', new SphereGeometry(0.055 * size, 7, 5), {
      at: [at[0] + x, at[1] + y, at[2] + z],
      size: [1.3, 0.8, 1.3],
      colour: flower,
    });
  });
}

/** A flat hoop round something upright, with its face to the sky. */
export function hoopAt(
  part: Part,
  material: 'gold' | 'metal' | 'gloss',
  radius: number,
  thick: number,
  y: number,
  colour: string,
  detail: Detail,
): void {
  part.add(
    material,
    new TorusGeometry(radius, thick, pick(detail, 8, 5, 4), pick(detail, 48, 24, 12)),
    { at: [0, y, 0], turn: LYING, colour },
  );
}

/** Joins a finished shape on to another at a place, turned about the upright. */
export const put = (part: Part, other: Part, at: Point, yaw = 0, size: Placing['size'] = 1): Part =>
  part.join(other, { at, turn: [0, yaw, 0], size });

/** Sets copies of a seat round a ring, facing outwards, where the ride engines expect them. */
export function seatRing(
  part: Part,
  count: number,
  radius: number,
  height: number,
  seat: (index: number) => Part,
): void {
  around(count, (_, index) => {
    const angle = ((index + 0.5) / count) * TURN;
    put(part, seat(index), [-Math.sin(angle) * radius, height, -Math.cos(angle) * radius], angle);
  });
}

/** A big curled leaf that can be seen from both sides. It grows from the origin towards -Z. */
export function leafBlade(
  part: Part,
  {
    long,
    wide,
    rise,
    droop,
    colour,
    vein,
  }: { long: number; wide: number; rise: number; droop: number; colour: string; vein: string },
  detail: Detail,
  placing: Placing = {},
): void {
  const at = (u: number, v: number): Point => {
    const half = wide * 0.5 * Math.sin(Math.PI * Math.min(1, v * 0.97 + 0.03) ** 0.75) ** 0.8;
    const across = u * 2 - 1;
    return [
      across * half,
      rise * Math.sin(v * Math.PI * 0.62) - droop * v * v + Math.abs(across) ** 1.6 * half * 0.35,
      -long * v,
    ];
  };
  const leaf = new Part();
  const [across, along] = [pick(detail, 8, 4, 2), pick(detail, 14, 7, 3)];
  for (const flip of [false, true]) {
    leaf.add('leaf', sheet(across, along, at, flip), { colour, vary: 0.06 });
  }
  if (detail < 2) {
    const spine = Array.from({ length: 6 }, (_, index) => {
      const [x, y, z] = at(0.5, index / 5.3);
      return [x, y + 0.012, z] as Point;
    });
    leaf.add('leaf', tube(spine, 0.022 * Math.max(1, long), detail), { colour: vein });
  }
  part.join(leaf, placing);
}

/** A flat wedge of a ring, whose own middle is at `middle` metres out along its -Z. */
export function wedge(
  { inner, outer, half, middle }: { inner: number; outer: number; half: number; middle: number },
  thick: number,
  detail: Detail,
): BufferGeometry {
  const steps_ = pick(detail, 8, 4, 2);
  const edge = (radius: number, from: number, to: number) =>
    Array.from({ length: steps_ + 1 }, (_, index) => {
      const angle = from + ((to - from) * index) / steps_;
      return new Vector2(Math.sin(angle) * radius, Math.cos(angle) * radius - middle);
    });
  const shape = new Shape([...edge(outer, half, -half), ...edge(inner, -half, half)]);
  const geometry = new ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
  // The shape's own Y becomes -Z, and its thickness goes down from the top.
  return geometry.rotateX(-Math.PI / 2).translate(0, -thick, 0);
}

/** A turned shape that goes only part of the way round. Its middle is at +Z. */
export const latheArc = (
  points: readonly (readonly [number, number])[],
  sides: number,
  half: number,
): BufferGeometry =>
  sheet(sides, points.length - 1, (u, v) => {
    const [radius, y] = points[Math.round(v * (points.length - 1))] as readonly [number, number];
    return round((u * 2 - 1) * half, radius, y);
  });
