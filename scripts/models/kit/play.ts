import { rideSchema } from '../../../src/simulation/content/schema.ts';
import type { DefinitionFor } from '../../../src/simulation/content/schema.ts';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import { motionOf } from '../../../src/simulation/rides/engines.ts';
import { definitionFor } from './rooms.ts';
import { Brush, HALF, TAU, upTo } from './brush.ts';
import type { Flat, Point } from './brush.ts';
import { soft } from './buildings.ts';
import { PAINT, archway, fenceRound, sheet } from './fairground.ts';
import { lawn } from './grounds.ts';
import { clump } from './plants.ts';
import { pick } from './part.ts';
import { faceted } from './scenery.ts';

/** Slides, stairs, nets, cushions and tunnels for playgrounds, built along the way riders go. */

export type RouteRide = DefinitionFor<'route'>;

export const lift = ([x, y, z]: Point, up: number): Point => [x, y + up, z];
export const mixed = (a: Point, b: Point, share: number): Point => [
  a[0] + (b[0] - a[0]) * share,
  a[1] + (b[1] - a[1]) * share,
  a[2] + (b[2] - a[2]) * share,
];
const far = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Reads a Ride's definition, and can give any stretch of the way that riders go. */
export function wayOf(id: string) {
  const ride = definitionFor(id, 'route');
  const motion = motionOf(rideSchema.parse(ride));
  const seen = new Map<number, readonly Point[]>();
  const places = (run: number): readonly Point[] => {
    let points = seen.get(run);
    if (!points) {
      const found: Point[] = [];
      for (let step = 0; step <= motion.runTime(run) * 60; step++) {
        const { position } = motion.seatPose(0, step / 60, { run });
        const place: Point = [position.x, position.y, position.z];
        const last = found.at(-1);
        if (!last || far(place, last) > 0.04) found.push(place);
      }
      seen.set(run, (points = found));
    }
    return points;
  };
  /** Where one rider goes between two places, `run` being which lane they are in. */
  const stretch = (from: Point, to: Point, run = 0): readonly Point[] => {
    const all = places(run);
    const nearest = (place: Point): number => {
      const gaps = all.map((each) => far(each, place));
      return gaps.indexOf(Math.min(...gaps));
    };
    return all.slice(nearest(from), nearest(to) + 1);
  };
  return { ride, stretch };
}

interface Step {
  readonly at: Point;
  /** To the right of somebody going along the way, and always level. */
  readonly right: Point;
  /** Away from the surface that they are on. */
  readonly up: Point;
  readonly metres: number;
}

/** Places spread evenly along a line of points, with the way that each one faces. */
export function stepsAlong(points: readonly Point[], count: number): readonly Step[] {
  const reached = [0];
  points.slice(1).forEach((point, index) => {
    reached.push((reached[index] as number) + far(point, points[index] as Point));
  });
  const total = reached.at(-1) as number;
  const place = (metres: number): Point => {
    const wanted = Math.min(total, Math.max(0, metres));
    const next = Math.max(
      1,
      reached.findIndex((each) => each >= wanted - 1e-9),
    );
    const [a, b] = [reached[next - 1] as number, reached[next] as number];
    return mixed(points[next - 1] as Point, points[next] as Point, (wanted - a) / (b - a || 1));
  };
  let right: Point = [1, 0, 0];
  return upTo(count + 1).map((index) => {
    const metres = (total * index) / count;
    const [a, b] = [place(metres - 0.12), place(metres + 0.12)];
    const way: Point = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const flat = Math.hypot(way[0], way[2]);
    if (flat > 1e-4) right = [-way[2] / flat, 0, way[0] / flat];
    const long = Math.hypot(...way) || 1;
    const [tx, ty, tz] = [way[0] / long, way[1] / long, way[2] / long];
    const up: Point = [
      right[1] * tz - right[2] * ty,
      right[2] * tx - right[0] * tz,
      right[0] * ty - right[1] * tx,
    ];
    return { at: place(metres), right, up, metres };
  });
}

const beside = ({ at, right, up }: Step, out: number, high: number): Point => [
  at[0] + right[0] * out + up[0] * high,
  at[1] + right[1] * out + up[1] * high,
  at[2] + right[2] * out + up[2] * high,
];

const lengthOf = (points: readonly Point[]): number =>
  points.slice(1).reduce((sum, point, index) => sum + far(point, points[index] as Point), 0);

type Striped = string | ((metres: number) => string);
const tint = (colour: Striped, metres: number): string =>
  typeof colour === 'string' ? colour : colour(metres);

/** A surface that carries an outline of [out, up] along a way. */
function carry(
  brush: Brush,
  material: MaterialName,
  steps: readonly Step[],
  outline: readonly Flat[],
  colour: Striped,
  flip = false,
): void {
  const rows = steps.length - 1;
  // Each colour is a separate piece, so that stripes have clean edges.
  let from = 0;
  while (from < rows) {
    const own = tint(colour, (steps[from] as Step).metres);
    let to = from + 1;
    while (to < rows && tint(colour, (steps[to] as Step).metres) === own) to++;
    const start = from;
    const count = to - from;
    brush.part.add(
      material,
      stripOf(
        outline.length - 1,
        count,
        (across, along) => {
          const [out, high] = outline[across] as Flat;
          return beside(steps[start + along] as Step, out, high);
        },
        flip,
      ),
      { colour: own },
    );
    from = to;
  }
}

function stripOf(
  across: number,
  along: number,
  at: (across: number, along: number) => Point,
  flip: boolean,
) {
  return sheet(across, along, (u, v) => at(Math.round(u * across), Math.round(v * along)), flip);
}

/** An open slide with rolled edges, just under where riders sit. */
export function chute(
  brush: Brush,
  way: readonly Point[],
  colour: Striped,
  {
    wide = 0.55,
    wall = 0.36,
    rim = PAINT.yellow,
    under = colour,
    each = 0.22,
    drop = 0.045,
  }: {
    readonly wide?: number;
    readonly wall?: number;
    readonly rim?: string;
    readonly under?: Striped;
    readonly each?: number;
    readonly drop?: number;
  } = {},
): void {
  const { detail } = brush;
  const count = Math.max(4, Math.round(lengthOf(way) / pick(detail, each, each * 2, each * 4.5)));
  const steps = stepsAlong(way, count);
  const full: readonly Flat[] = [
    [-wide * 1.06, wall],
    [-wide, wall * 0.4],
    [-wide * 0.8, 0.05],
    [-wide * 0.45, 0],
    [wide * 0.45, 0],
    [wide * 0.8, 0.05],
    [wide, wall * 0.4],
    [wide * 1.06, wall],
  ];
  const outline = (
    detail === 2 ? full.filter((_, index) => index % 7 === 0 || index === 3 || index === 4) : full
  ).map(([out, high]): Flat => [out, high - drop]);
  carry(brush, 'gloss', steps, outline, colour);
  carry(
    brush,
    'gloss',
    steps,
    outline.map(([out, high]): Flat => [out * 1.07, high - 0.07]),
    under,
    true,
  );
  if (detail === 2) return;
  for (const side of [-1, 1]) {
    pipe(
      brush,
      'gloss',
      steps.map((step) => beside(step, side * wide * 1.09, wall - drop)),
      0.055,
      rim,
    );
  }
}

/** A tube that goes through every point given, with no smoothing, so it can follow a slide. */
export function pipe(
  brush: Brush,
  material: MaterialName,
  points: readonly Point[],
  radius: number,
  colour: string,
  sides = pick(brush.detail, 6, 4, 3),
): void {
  const steps = pointFrames(points);
  brush.part.add(
    material,
    stripOf(
      sides,
      points.length - 1,
      (across, along) => {
        const angle = (across / sides) * TAU;
        return beside(steps[along] as Step, Math.cos(angle) * radius, Math.sin(angle) * radius);
      },
      true,
    ),
    { colour },
  );
}

function pointFrames(points: readonly Point[]): readonly Step[] {
  let right: Point = [1, 0, 0];
  return points.map((at, index) => {
    const [a, b] = [
      points[Math.max(0, index - 1)] as Point,
      points[Math.min(points.length - 1, index + 1)] as Point,
    ];
    const way: Point = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const flat = Math.hypot(way[0], way[2]);
    if (flat > 1e-4) right = [-way[2] / flat, 0, way[0] / flat];
    const long = Math.hypot(...way) || 1;
    const [tx, ty, tz] = [way[0] / long, way[1] / long, way[2] / long];
    const up: Point = [-right[2] * ty, right[2] * tx - right[0] * tz, right[0] * ty];
    return { at, right, up, metres: 0 };
  });
}

/**
 * A round tunnel that people can be seen in: solid up to their knees, and hoops and bars above. Its
 * middle is `rise` above the way.
 */
export function tunnel(
  brush: Brush,
  way: readonly Point[],
  radius: number,
  colours: readonly string[],
  {
    rise = radius * 0.86,
    every = 0.9,
    solid = 0.36,
  }: { readonly rise?: number; readonly every?: number; readonly solid?: number } = {},
): void {
  const { detail } = brush;
  const long = lengthOf(way);
  const count = Math.max(3, Math.round(long / pick(detail, 0.34, 0.6, 1.6)));
  const steps = stepsAlong(way, count);
  const colourAt = (metres: number) =>
    colours[Math.floor((metres + 0.01) / every) % colours.length] as string;
  const arc = (from: number, to: number, grow: number): Flat[] => {
    const pieces = pick(detail, 8, 5, 2);
    return upTo(pieces + 1).map((piece): Flat => {
      const angle = (from + ((to - from) * piece) / pieces) * TAU;
      return [-Math.sin(angle) * radius * grow, rise - Math.cos(angle) * radius * grow];
    });
  };
  carry(brush, 'gloss', steps, arc(solid / 2, -solid / 2, 1), colourAt);
  carry(brush, 'gloss', steps, arc(solid / 2, -solid / 2, 1.05), colourAt, true);
  // The bars, evenly spread over the open part.
  const bars = pick(detail, 7, 5, 2);
  for (const index of upTo(bars)) {
    const angle = (solid / 2 + ((1 - solid) * index) / (bars - 1)) * TAU;
    pipe(
      brush,
      'gloss',
      steps.map((step) =>
        beside(step, -Math.sin(angle) * radius * 1.02, rise - Math.cos(angle) * radius * 1.02),
      ),
      index === 0 || index === bars - 1 ? 0.05 : 0.026,
      index === 0 || index === bars - 1 ? PAINT.cream : '#dfe7ec',
      pick(detail, 5, 3, 3),
    );
  }
  const hoops = Math.max(1, Math.round(long / (every * pick(detail, 1, 1, 5))));
  for (const index of upTo(hoops + 1)) {
    const step = steps[Math.round((index / hoops) * count)] as Step;
    const sides = pick(detail, 18, 12, 6);
    const ends = index === 0 || index === hoops;
    pipe(
      brush,
      'gloss',
      upTo(sides + 1).map((side) => {
        const angle = (side / sides) * TAU;
        return beside(
          step,
          Math.sin(angle) * radius * 1.03,
          rise - Math.cos(angle) * radius * 1.03,
        );
      }),
      ends ? 0.1 : 0.06,
      colourAt(step.metres + (ends ? every : 0)),
      pick(detail, 5, 4, 3),
    );
  }
}

/** Treads up a sloping stretch of the way, between two sides, with a hand rail on each. */
export function stairs(
  brush: Brush,
  [from, to]: readonly [Point, Point],
  wide: number,
  {
    tread,
    side,
    rail,
    material = 'wood',
    riser = 0.2,
    rails = [-1, 1],
  }: {
    readonly tread: Striped;
    readonly side: string;
    readonly rail: string;
    readonly material?: MaterialName;
    readonly riser?: number;
    readonly rails?: readonly number[];
  },
): void {
  const { detail } = brush;
  const steps = stepsAlong([from, to], 1);
  const { right } = steps[0] as Step;
  const high = to[1] - from[1];
  const run = Math.hypot(to[0] - from[0], to[2] - from[2]);
  const count = Math.max(1, Math.round(high / (riser * pick(detail, 1, 1, 2.5))));
  const yaw = Math.atan2(to[0] - from[0], to[2] - from[2]);
  const out = (point: Point, x: number, y: number): Point => [
    point[0] + right[0] * x,
    point[1] + y,
    point[2] + right[2] * x,
  ];
  for (const index of upTo(count)) {
    const place = mixed(from, to, (index + 0.5) / count);
    brush.box(
      material,
      [place[0], from[1] + (high * (index + 1)) / count - 0.09, place[2]],
      [wide, 0.09, (run / count) * 1.12],
      tint(tread, index),
      [0, yaw, 0],
      0.06,
    );
  }
  for (const edge of [-1, 1]) {
    const x = (edge * wide) / 2;
    slope(brush, material, out(from, x, -0.16), out(to, x, -0.16), [0.09, 0.3], side);
    if (!rails.includes(edge)) continue;
    brush.rod('gloss', out(from, x, 1), out(to, x, 1), 0.045, rail);
    if (detail < 2) brush.rod('gloss', out(from, x, 0.52), out(to, x, 0.52), 0.028, rail);
    const posts = Math.max(1, Math.round(run / pick(detail, 1.1, 1.8, 6)));
    for (const post of upTo(posts + 1)) {
      const foot = out(mixed(from, to, post / posts), x, 0);
      brush.rod('gloss', lift(foot, -0.1), lift(foot, 1.03), 0.04, rail);
      brush.bead('gloss', lift(foot, 1.06), 0.07, rail);
    }
  }
}

/** A plank that slopes from one place to another, standing on its edge. */
export function slope(
  brush: Brush,
  material: MaterialName,
  from: Point,
  to: Point,
  [thick, deep]: Flat,
  colour: string,
): void {
  const [dx, dy, dz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const flat = Math.hypot(dx, dz);
  const own = brush.fresh();
  own.box(
    material,
    [0, 0, 0],
    [thick, deep, Math.hypot(flat, dy)],
    colour,
    [-Math.atan2(dy, flat), 0, 0],
    0.05,
  );
  brush.put(own, mixed(from, to, 0.5), Math.atan2(dx, dz));
}

/** A boarded floor whose top is at `y`, with a trim, on posts that go down to `foot`. */
export function deck(
  brush: Brush,
  [x, y, z]: Point,
  [wide, deep]: Flat,
  {
    boards,
    trim,
    post,
    foot = 0,
    thick = 0.09,
    inset = 0.1,
    material = 'wood',
  }: {
    readonly boards: string;
    readonly trim: string;
    readonly post?: string;
    readonly foot?: number;
    readonly thick?: number;
    readonly inset?: number;
    readonly material?: MaterialName;
  },
): void {
  const { detail } = brush;
  const count = Math.max(1, Math.round(wide / pick(detail, 0.26, 0.6, 9)));
  for (const index of upTo(count)) {
    brush.box(
      material,
      [x - wide / 2 + (wide * (index + 0.5)) / count, y - 0.03, z],
      [(wide / count) * (detail === 2 ? 1 : 0.95), 0.06, deep],
      boards,
      undefined,
      0.1,
    );
  }
  for (const side of [-1, 1]) {
    brush.box(material, [x, y - 0.17, z + side * (deep / 2)], [wide + 0.12, 0.24, 0.1], trim);
    brush.box(material, [x + side * (wide / 2), y - 0.17, z], [0.1, 0.24, deep], trim);
  }
  if (post === undefined) return;
  for (const px of [-1, 1]) {
    for (const pz of [-1, 1]) {
      const at: Flat = [x + px * (wide / 2 - inset), z + pz * (deep / 2 - inset)];
      brush.rod('gloss', [at[0], foot, at[1]], [at[0], y - 0.1, at[1]], thick, post);
      if (detail < 2)
        brush.can(
          'metal',
          [at[0], foot + 0.06, at[1]],
          [thick * 1.5, thick * 1.8, 0.12],
          '#8d949c',
        );
    }
  }
}

/** A rail with a net of diamonds beneath it, between two places on a floor. */
export function netFence(
  brush: Brush,
  from: Point,
  to: Point,
  colour: string,
  cord = '#f4ead0',
  tall = 1.05,
): void {
  const { detail } = brush;
  brush.rod('gloss', lift(from, tall), lift(to, tall), 0.055, colour);
  for (const end of [from, to]) {
    brush.rod('gloss', lift(end, -0.05), lift(end, tall + 0.08), 0.06, colour);
    brush.bead('gloss', lift(end, tall + 0.12), 0.09, PAINT.yellow);
  }
  if (detail === 2) return;
  brush.rod('gloss', lift(from, 0.1), lift(to, 0.1), 0.035, colour);
  const cells = Math.max(1, Math.round(far(from, to) / pick(detail, 0.32, 0.65, 1)));
  const rows = pick(detail, 3, 2, 1);
  const knot = (column: number, row: number): Point =>
    lift(mixed(from, to, column / cells), 0.1 + ((tall - 0.1) * row) / rows);
  for (const row of upTo(rows)) {
    for (const column of upTo(cells)) {
      const lean = (row + column) % 2;
      cordOf(brush, knot(column + lean, row), knot(column + 1 - lean, row + 1), 0.014, cord);
    }
  }
}

/** One thin cord. There can be hundreds, so it has only three sides. */
export function cordOf(brush: Brush, from: Point, to: Point, radius: number, colour: string): void {
  if (!brush.isNear) return;
  pipe(brush, 'cloth', [from, to], radius, colour, 3);
}

/** A net stretched over any surface. */
export function netOver(
  brush: Brush,
  [across, along]: Flat,
  at: (u: number, v: number) => Point,
  colour: string,
  radius = 0.02,
): void {
  const { detail } = brush;
  const share = pick(detail, 1, 0.5, 0.25);
  const [columns, rows] = [
    Math.max(1, Math.round(across * share)),
    Math.max(1, Math.round(along * share)),
  ];
  const bend = pick(detail, 2, 1, 1);
  for (const column of upTo(columns + 1)) {
    pipe(
      brush,
      'cloth',
      upTo(rows * bend + 1).map((row) => at(column / columns, row / (rows * bend))),
      radius * pick(detail, 1, 1.2, 2.2),
      colour,
      pick(detail, 4, 3, 3),
    );
  }
  for (const row of upTo(rows + 1)) {
    pipe(
      brush,
      'cloth',
      upTo(columns + 1).map((column) => at(column / columns, row / rows)),
      radius * pick(detail, 1, 1.2, 2.2),
      colour,
      pick(detail, 4, 3, 3),
    );
  }
}

/** A stuffed cushion with a plump shape. */
export function cushion(
  brush: Brush,
  at: Point,
  size: Point,
  colour: string,
  turn: Point = [0, 0, 0],
  material: MaterialName = 'gloss',
): void {
  const least = Math.min(...size);
  if (Math.max(...size) < brush.least) return;
  brush.part.add(material, soft(size, least * 0.42, brush.detail), {
    at,
    turn,
    colour,
    vary: 0.04,
  });
}

/** A roll of foam or a blown-up tube between two places, with round ends. */
export function roll(
  brush: Brush,
  from: Point,
  to: Point,
  radius: number,
  colour: string,
  material: MaterialName = 'gloss',
): void {
  brush.rod(material, from, to, radius, colour);
  if (radius * 2 < brush.least) return;
  for (const end of [from, to]) brush.ball(material, end, radius, colour);
}

/** Plastic balls, lying as close as they can over an area. `surface` is where their tops are. */
export function ballSea(
  brush: Brush,
  [west, north]: Flat,
  [east, south]: Flat,
  surface: (x: number, z: number) => number,
  colours: readonly string[],
  size = 0.12,
): void {
  const { detail } = brush;
  const own = size * pick(detail, 1, 1.7, 3.4);
  const [gap, row] = [own * 1.86, own * 1.62];
  let count = 0;
  for (let z = north + own; z < south - own * 0.5; z += row) {
    const shift = count % 2 ? gap / 2 : 0;
    for (let x = west + own + shift; x < east - own * 0.5; x += gap) {
      const wave = Math.sin(x * 12.9 + z * 78.2) * 43758.5;
      const luck = wave - Math.floor(wave);
      const y = surface(x, z);
      if (Number.isNaN(y)) continue;
      brush.part.add('gloss', brush.gemBall(own, detail === 0 ? 7 : 5, detail === 0 ? 5 : 4), {
        at: [x + (luck - 0.5) * own * 0.5, y - own + luck * own * 0.7, z],
        turn: [luck * 3, luck * 5, 0],
        colour: colours[Math.floor(luck * 997) % colours.length] as string,
      });
    }
    count++;
  }
}

/** Grass, fences and the ways in and out, which every open-air Ride on foot has. */
export function playground(
  brush: Brush,
  ride: RouteRide,
  { grass = true, paths = '#d9a45c' }: { readonly grass?: boolean; readonly paths?: string } = {},
): { readonly half: Flat; readonly ways: readonly [number, number] } {
  const { part, detail } = brush;
  const half: Flat = [ride.size.width * 1.5, ride.size.depth * 1.5];
  const ways: [number, number] = [
    (ride.entrance.x + 0.5) * 3 - half[0],
    (ride.exit.x + 0.5) * 3 - half[0],
  ];
  if (grass) lawn(part, half[0] * 2 - 0.3, half[1] * 2 - 0.3, 0.03, detail);
  fenceRound(part, half[0] - 0.12, half[1] - 0.12, ways, detail);
  ways.forEach((x, index) => {
    archway(part, [x, 0, half[1] - 0.12], index === 0, detail);
    brush.box('matte', [x, 0.03, half[1] - 0.75], [1.7, 0.06, 1.4], paths);
  });
  return { half, ways };
}

/** A rounded bush of a few clumps, with flowers if a colour is given. */
export function shrub(brush: Brush, [x, y, z]: Point, size: number, flower?: string): void {
  const { detail } = brush;
  const greens = ['#4f9440', '#63aa4c', '#417f38'];
  for (const index of upTo(pick(detail, 5, 4, 2))) {
    const angle = index * 2.4 + x;
    const out = index === 0 ? 0 : size * 0.55;
    const own = size * (index === 0 ? 0.8 : 0.55);
    brush.part.add(
      'leaf',
      faceted(clump([1, 0.85, 1], pick(detail, 9, 7, 5), pick(detail, 6, 5, 3), 0.15)),
      {
        at: [x + Math.sin(angle) * out, y + own * 0.6, z + Math.cos(angle) * out],
        size: own,
        turn: [0, angle, 0],
        colour: greens[index % 3] as string,
        vary: 0.08,
      },
    );
  }
  if (flower === undefined) return;
  for (const index of upTo(pick(detail, 10, 5, 0))) {
    const angle = index * 2.4 + z;
    const up = 0.35 + ((index * 0.37) % 1) * 0.75;
    const out = size * 1.02 * Math.cos(up * 0.9);
    brush.bead(
      'gloss',
      [x + Math.sin(angle) * out, y + size * 1.1 * Math.sin(up), z + Math.cos(angle) * out],
      size * 0.1,
      flower,
    );
  }
}

/** Lamps strung between two places, hanging a little in the middle. */
export function lampString(
  brush: Brush,
  from: Point,
  to: Point,
  colours: readonly string[] = [PAINT.bulb],
  sag = 0.35,
): void {
  if (!brush.isNear) return;
  const long = far(from, to);
  const count = Math.max(2, Math.round(long / pick(brush.detail, 0.5, 0.9, 1)));
  const at = (share: number): Point =>
    lift(mixed(from, to, share), -Math.sin(share * Math.PI) * sag);
  pipe(
    brush,
    'cloth',
    upTo(count + 1).map((index) => at(index / count)),
    0.014,
    '#3c4048',
    3,
  );
  for (const index of upTo(count - 1)) {
    brush.bead(
      'bulb',
      lift(at((index + 1) / count), -0.07),
      0.065,
      colours[index % colours.length] as string,
    );
  }
}

/** A pennant on a pole. The cloth points along +X before it is turned. */
export function pennant(brush: Brush, at: Point, high: number, colour: string, turn = 0): void {
  brush.rod('metal', at, lift(at, high), 0.04, PAINT.white);
  brush.bead('gold', lift(at, high + 0.05), 0.09, PAINT.gold);
  const cloth = (u: number, v: number): Point => {
    const out = u * high * 0.75;
    const wave = Math.sin(u * 6) * 0.09 * u;
    const y = high - 0.05 - high * 0.42 * (u * 0.5 + v * (1 - u));
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    return [at[0] + out * c + wave * s, at[1] + y, at[2] - out * s + wave * c];
  };
  brush.skin('cloth', [6, 1], cloth, colour);
  brush.skin('cloth', [6, 1], cloth, colour, true);
}

/** Turns for shapes that lie along X or Z instead of standing up. */
export const LAID = { alongX: [0, 0, HALF] as Point, alongZ: [HALF, 0, 0] as Point };
