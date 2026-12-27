import { BoxGeometry, Color, CylinderGeometry, OctahedronGeometry, SphereGeometry } from 'three';
import type { BufferGeometry } from 'three';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import type { DefinitionFor } from '../../../src/simulation/content/schema.ts';
import { PAINT, archway, bar, lathe, rounded, sheet } from './fairground.ts';
import { chair } from './machines.ts';
import type { SeatLook } from './machines.ts';
import { Part, pick } from './part.ts';
import type { Detail } from './part.ts';
import type { Form } from './sculpt.ts';
import { palings, roundWithGaps, strips } from './rooms.ts';
import { HALL } from './theatre.ts';

/** Shapes for shows that are not in the usual hall: cabins, domes, arenas and turning theatres. */

export type Point = [number, number, number];
export type Flat = [number, number];
type Motion = DefinitionFor<'show'>['motion'];
type Row = Motion['rows'][number];

export const TURN = Math.PI * 2;
/** An even spread of angles that never lines up. */
export const GOLDEN = 2.399963;

export const making = (paint: (part: Part) => void): Part => {
  const part = new Part();
  paint(part);
  return part;
};

/** A share from 0 to 1 that looks random, and is the same every time. */
export const scattered = (index: number, step = 0.7548777): number => (index * step) % 1;

/** Builds something for every seat in a row, facing -Z about its own cushion, and turns the row. */
function rowOf(part: Part, row: Row, [ox, oy, oz]: Point, seat: (index: number) => Part): void {
  const line = new Part();
  for (let index = 0; index < row.seats; index++)
    line.join(seat(index), { at: [(index - (row.seats - 1) / 2) * row.gap, 0, 0] });
  part.join(line, {
    at: [row.x - ox, row.y - oy, row.z - oz],
    turn: [0, (row.faces * Math.PI) / 180, 0],
  });
}

/** Moulded seats for everybody on one platform, or on the floor. Measured from `origin`. */
export function bucketSeats(
  part: Part,
  { rows }: Motion,
  platform: number | undefined,
  look: SeatLook,
  detail: Detail,
  origin: Point = [0, 0, 0],
): void {
  for (const row of rows) {
    if (row.platform !== platform) continue;
    rowOf(part, row, origin, () => {
      const seat = chair(look, detail);
      // A foot under each seat, so that none of them floats.
      const high = row.y - row.floor;
      seat.box('metal', [0.3, high - 0.1, 0.3], {
        at: [0, -(high + 0.1) / 2, 0.02],
        colour: '#33363d',
      });
      if (detail < 2)
        seat.add('metal', rounded([0.5, 0.04, 0.46], 0.015, detail), {
          at: [0, 0.02 - high, 0.02],
          colour: '#4b505a',
        });
      return seat;
    });
  }
}

export interface Grounds {
  /** In tiles. */
  readonly width: number;
  readonly depth: number;
  /** Where the entrance and the exit are, across the front. */
  readonly doors: readonly [number, number];
  readonly paving: string;
  readonly edge: string;
  readonly fence: readonly [colour: string, tip: string];
}

/** Paving with a kerb, a fence round it, and the arches where people come and go. */
export function grounds(part: Part, look: Grounds, detail: Detail): void {
  const { width, depth, doors, paving, edge, fence } = look;
  const [half, deep] = [width * 1.5 - 0.25, depth * 1.5 - 0.25];
  part.box(
    'matte',
    [half * 2, 0.1, deep * 2],
    { at: [0, 0.03, 0], colour: paving },
    pick(detail, 1.4, 3, 12),
  );
  for (const side of [-1, 1]) {
    part.box('matte', [half * 2, 0.13, 0.24], {
      at: [0, 0.045, side * (deep - 0.12)],
      colour: edge,
    });
    part.box('matte', [0.24, 0.13, deep * 2 - 0.48], {
      at: [side * (half - 0.12), 0.045, 0],
      colour: edge,
    });
  }
  const sorted = [...doors].sort((a, b) => a - b);
  palings(
    part,
    roundWithGaps(half, deep, sorted),
    { colour: fence[0], tip: fence[1], every: 0.32 },
    detail,
  );
  archway(part, [doors[0], 0.05, deep], true, detail);
  archway(part, [doors[1], 0.05, deep], false, detail);
}

/** A rail on posts along some points, with a second one half-way up. */
export function handrail(
  part: Part,
  points: readonly Point[],
  colour: string,
  full: Detail,
  high = 1,
): void {
  // Rails are thin, so they need fewer sides than most things.
  const detail = pick(full, 1, 2, 2) as Detail;
  points.forEach((at, index) => {
    bar(part, 'metal', at, [at[0], at[1] + high, at[2]], 0.032, colour, detail);
    if (full < 2)
      part.add('metal', new SphereGeometry(0.05, pick(detail, 10, 6, 4), pick(detail, 8, 5, 3)), {
        at: [at[0], at[1] + high + 0.02, at[2]],
        colour,
      });
    const next = points[index + 1];
    if (!next) return;
    for (const y of full === 2 ? [high] : [high, high * 0.52])
      bar(
        part,
        'metal',
        [at[0], at[1] + y, at[2]],
        [next[0], next[1] + y, next[2]],
        y === high ? 0.03 : 0.018,
        colour,
        detail,
      );
  });
}

/** Steps along X or Z from one place up or down to another, closed underneath. */
export function flight(
  part: Part,
  from: Point,
  to: Point,
  wide: number,
  { tread, side, rail }: { tread: string; side: string; rail?: string },
  detail: Detail,
): void {
  const [low, high] = from[1] < to[1] ? [from, to] : [to, from];
  const [dx, dz] = [high[0] - low[0], high[2] - low[2]];
  const long = Math.hypot(dx, dz);
  const rise = high[1] - low[1];
  const count = pick(detail, Math.max(2, Math.round(rise / 0.19)), Math.round(rise / 0.38) || 1, 2);
  const steps = new Part();
  // Built up towards +X, and then turned to face the right way.
  for (let step = 0; step < count; step++) {
    const x = ((step + 0.5) / count) * long;
    const y = ((step + 1) / count) * rise;
    steps.box('matte', [long / count, y, wide], { at: [x, y / 2, 0], colour: side }, 2);
    steps.box('metal', [long / count + 0.03, 0.05, wide + 0.04], {
      at: [x - 0.015, y, 0],
      colour: tread,
    });
    if (detail === 0)
      steps.box('gloss', [0.05, 0.052, wide + 0.05], {
        at: [x - long / count / 2 + 0.01, y, 0],
        colour: PAINT.yellow,
      });
  }
  if (rail)
    for (const edge of [-1, 1])
      handrail(
        steps,
        [0, 0.5, 1].map((share): Point => [share * long, share * rise, (edge * wide) / 2]),
        rail,
        detail,
      );
  part.join(steps, { at: low, turn: [0, Math.atan2(-dz, dx), 0] });
}

/**
 * The inside of a round shell that shines: a sky, or deep space. `from` and `to` are the angles it
 * covers round the upright, where 0 is +Z and angles grow towards +X. `rise` is in radians.
 */
export function backdrop(
  part: Part,
  { at, radii, from = 0, to = TURN, low = -0.6, high = Math.PI / 2 }: Shell,
  colour: (x: number, y: number, z: number) => string | Color,
  detail: Detail,
  material: MaterialName = 'glow',
): void {
  part.add(
    material,
    sheet(pick(detail, 56, 28, 12), pick(detail, 22, 12, 6), (u, v): Point => {
      const [angle, tilt] = [from + (to - from) * u, low + (high - low) * (1 - v)];
      const out = Math.cos(tilt);
      return [
        at[0] + Math.sin(angle) * out * radii[0],
        at[1] + Math.sin(tilt) * radii[1],
        at[2] + Math.cos(angle) * out * radii[2],
      ];
    }),
    { colour },
  );
}

export interface Shell {
  readonly at: Point;
  readonly radii: Point;
  readonly from?: number;
  readonly to?: number;
  readonly low?: number;
  readonly high?: number;
}

/** A tiny star that shines. Hundreds of them cost very little. */
export function spark(
  part: Part,
  at: Point,
  size: number | Point,
  colour: string,
  material: MaterialName = 'glow',
): void {
  part.add(material, new OctahedronGeometry(1, 0), { at, size, colour });
}

const STARLIGHT = ['#ffffff', '#cfe4ff', '#fff1cc', '#bcd2ff', '#ffe0c4'] as const;
/** Stars spread evenly over part of a shell, just in front of it. */
export function starsOn(
  part: Part,
  { at, radii, from = 0, to = TURN, low = -0.6, high = Math.PI / 2 }: Shell,
  count: number,
  size: number,
): void {
  const [bottom, top] = [Math.sin(low), Math.sin(high)];
  for (let index = 0; index < count; index++) {
    const angle = from + (to - from) * scattered(index + 0.5, 0.618034);
    const up = bottom + (top - bottom) * scattered(index + 0.5);
    const out = Math.sqrt(1 - up * up) * 0.985;
    spark(
      part,
      [
        at[0] + Math.sin(angle) * out * radii[0],
        at[1] + up * 0.985 * radii[1],
        at[2] + Math.cos(angle) * out * radii[2],
      ],
      size * (0.5 + 1.1 * scattered(index, 0.367) ** 3),
      STARLIGHT[index % STARLIGHT.length] as string,
    );
  }
}

/** A world seen from space. Bands of cloud run round it, and it has a light side and a dark side. */
export function globe(
  part: Part,
  radius: number,
  paint: (x: number, y: number, z: number) => string,
  detail: Detail,
  { light = [-0.5, 0.6, 0.6], dark = 0.16 }: { light?: Point; dark?: number } = {},
): void {
  const size = Math.hypot(...light);
  part.add('glow', new SphereGeometry(radius, pick(detail, 48, 26, 12), pick(detail, 32, 18, 8)), {
    colour: (x, y, z) => {
      const facing = (x * light[0] + y * light[1] + z * light[2]) / (radius * size);
      const bright = dark + (1 - dark) * Math.max(0, Math.min(1, facing * 0.9 + 0.35));
      return new Color(paint(x / radius, y / radius, z / radius)).multiplyScalar(bright);
    },
  });
}

/** Flat rings round a planet, seen from both sides. */
export function planetRings(
  part: Part,
  [inner, outer]: Flat,
  colours: readonly string[],
  detail: Detail,
): void {
  const bands = pick(detail, colours.length, colours.length, Math.min(3, colours.length));
  for (let band = 0; band < bands; band++) {
    const at = (share: number) => inner + ((outer - inner) * share) / bands;
    const [near, far] = [at(band + 0.06), at(band + 0.94)];
    for (const flip of [false, true])
      part.add(
        'glow',
        sheet(
          pick(detail, 72, 36, 18),
          1,
          (u, v): Point => {
            const radius = near + (far - near) * v;
            return [Math.sin(u * TURN) * radius, 0, Math.cos(u * TURN) * radius];
          },
          flip,
        ),
        { colour: colours[band] as string },
      );
  }
}

/** A dial with a coloured face, for control panels. It faces +Z. */
export function dial(
  part: Part,
  at: Point,
  radius: number,
  colour: string,
  needle: number,
  detail: Detail,
  turn: Point = [0, 0, 0],
): void {
  if (detail === 2) return;
  const face = new Part();
  const sides = pick(detail, 20, 12, 6);
  face.add('metal', new CylinderGeometry(radius, radius, 0.03, sides), {
    turn: [Math.PI / 2, 0, 0],
    colour: '#c2c8d0',
  });
  face.add('glow', new CylinderGeometry(radius * 0.82, radius * 0.82, 0.034, sides), {
    turn: [Math.PI / 2, 0, 0],
    colour,
  });
  face.box('gloss', [radius * 0.09, radius * 0.7, 0.012], {
    at: [Math.sin(needle) * radius * 0.3, Math.cos(needle) * radius * 0.3, 0.02],
    turn: [0, 0, -needle],
    colour: '#1c1f26',
  });
  part.join(face, { at, turn });
}

/** Small lit buttons in rows, on a panel that faces +Z. */
export function buttons(
  part: Part,
  [x, y, z]: Point,
  [across, up]: Flat,
  gap: number,
  colours: readonly string[],
  detail: Detail,
): void {
  if (detail === 2) return;
  for (let index = 0; index < across * up; index++) {
    const [column, row] = [index % across, Math.floor(index / across)];
    part.add('glow', new BoxGeometry(gap * 0.6, gap * 0.45, 0.02), {
      at: [x + (column - (across - 1) / 2) * gap, y + row * gap * 0.8, z],
      colour: colours[(index * 5 + row) % colours.length] as string,
    });
  }
}

/** Alternating stripes along a straight edge, as a warning. Built along X from its middle. */
export function hazard(
  part: Part,
  at: Point,
  [long, high, deep]: Point,
  detail: Detail,
  turn = 0,
  colours: readonly [string, string] = ['#ffc23c', '#22262c'],
): void {
  const strip = new Part();
  const count = pick(detail, Math.max(2, Math.round(long / 0.3)), 0, 0);
  if (count === 0) strip.box('gloss', [long, high, deep], { colour: colours[0] });
  for (let index = 0; index < count; index++)
    strip.box('gloss', [long / count, high, deep], {
      at: [((index + 0.5) / count - 0.5) * long, 0, 0],
      colour: colours[index % 2] as string,
    });
  part.join(strip, { at, turn: [0, turn, 0] });
}

/** Joins a shape to a part many times, without building it again. */
export const stamp = (
  part: Part,
  material: MaterialName,
  shape: BufferGeometry,
  places: readonly { at: Point; turn?: Point; size?: number | Point; colour: string }[],
): void => places.forEach((placing) => void part.add(material, shape, placing));

/** Where a line crosses the surface of a form, going out from inside it. */
function crossing(isInside: (at: number) => boolean, far: number): number {
  let [near, away] = [0, far];
  for (let step = 0; step < 22; step++) {
    const middle = (near + away) / 2;
    if (isInside(middle)) near = middle;
    else away = middle;
  }
  return near;
}

/**
 * A thin skin that follows both sides of a hull, such as a stripe or a window, with clean edges. It
 * runs along X between two heights. Nobody sees it from inside the hull.
 */
export function skin(
  part: Part,
  material: MaterialName,
  form: Form,
  {
    from,
    to,
    low,
    high,
    out = 0.03,
    colour,
    pieces,
  }: {
    readonly from: number;
    readonly to: number;
    readonly low: (x: number) => number;
    readonly high: (x: number) => number;
    readonly out?: number;
    readonly colour: string;
    /** Along it and up it, in full detail. */
    readonly pieces: Flat;
  },
  detail: Detail,
): void {
  const [along, up] = pieces.map((count) =>
    Math.max(1, Math.round(count * pick(detail, 1, 0.5, 0.25))),
  ) as Flat;
  const place = (u: number, v: number): Point => {
    const x = from + (to - from) * u;
    const top = crossing((y) => form(x, y, 0) < out, 9);
    const [bottom, most] = [Math.min(top, low(x)), Math.min(top, high(x))];
    const y = bottom + (most - bottom) * v;
    return [x, y, crossing((z) => form(x, y, z) < out, 9)];
  };
  for (const side of [-1, 1])
    part.add(
      material,
      sheet(
        along,
        up,
        (u, v): Point => {
          const [x, y, z] = place(u, v);
          return [x, y, z * side];
        },
        side < 0,
      ),
      { colour },
    );
}

/** How far out from the middle the side of a hull is, for something that is fixed to it. */
export const sideOf = (form: Form, x: number, y: number): number =>
  crossing((z) => form(x, y, z) < 0, 9);

/**
 * A round window on a hull, facing +Z, with a raised rim. It has no back at all, so nobody inside
 * the hull ever sees it.
 */
export function hullWindow(
  part: Part,
  [x, y, z]: Point,
  radius: number,
  { rim, glass, side }: { rim: string; glass: string; side: 1 | -1 },
  detail: Detail,
): void {
  const thick = radius * 0.2;
  const sides = pick(detail, 30, 16, 8);
  const turn: Point = [(side * Math.PI) / 2, 0, 0];
  const bumps = pick(detail, 6, 4, 2);
  part.add(
    'gold',
    lathe(
      Array.from({ length: bumps + 1 }, (_, index): Flat => {
        const angle = (index / bumps) * Math.PI;
        return [radius + thick * Math.cos(angle), thick * 0.4 * Math.sin(angle)];
      }),
      sides,
    ),
    { at: [x, y, z], turn, colour: rim },
  );
  part.add(
    'glow',
    lathe(
      [
        [radius * 0.96, 0.012],
        [radius * 0.5, 0.03],
        [0, 0.036],
      ],
      sides,
    ),
    { at: [x, y, z], turn, colour: glass },
  );
}

/** A wheel with a tyre, on an axle along Z. Its middle is at `at`. */
export function tyre(
  part: Part,
  at: Point,
  radius: number,
  wide: number,
  hub: string,
  detail: Detail,
): void {
  const half = wide / 2;
  const sides = pick(detail, 26, 14, 8);
  const outline: Flat[] = [
    [radius * 0.6, -half],
    [radius * 0.9, -half],
    [radius, -half * 0.6],
    [radius, half * 0.6],
    [radius * 0.9, half],
    [radius * 0.6, half],
    [radius * 0.55, half * 0.6],
  ];
  part.add(
    'matte',
    lathe(detail === 2 ? [[0, -half], ...outline.slice(1, 5), [0, half]] : outline, sides),
    {
      at,
      turn: [Math.PI / 2, 0, 0],
      colour: '#24262b',
    },
  );
  if (detail === 2) return;
  part.add('metal', new CylinderGeometry(radius * 0.6, radius * 0.6, wide * 0.7, sides), {
    at,
    turn: [Math.PI / 2, 0, 0],
    colour: hub,
  });
  for (let spoke = 0; spoke < 5; spoke++)
    part.box('gloss', [radius * 1.05, radius * 0.12, wide * 0.76], {
      at,
      turn: [0, 0, (spoke / 5) * Math.PI],
      colour: '#f2f0ea',
    });
}

/** Pilasters that stand out from the sides and the back of a hall, over those that are flush. */
export function pilasters(part: Part, high: number, colour: string, detail: Detail): void {
  if (detail === 2) return;
  const [wide, near, far] = [HALL.half + 0.05, HALL.front + 0.06, HALL.far - 0.05];
  const corners: Flat[] = [
    [wide, near],
    [wide, far],
    [-wide, far],
    [-wide, near],
  ];
  corners.slice(1).forEach((end, index) =>
    strips(part, corners[index] as Flat, end, [0.5, high - 0.4], {
      every: 2.8,
      wide: 0.46,
      deep: 0.08,
      colour,
    }),
  );
}
