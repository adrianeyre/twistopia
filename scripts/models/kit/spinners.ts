import { CylinderGeometry, Path, Shape, SphereGeometry, TorusGeometry, Vector2 } from 'three';
import type { BufferGeometry } from 'three';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import { cutout, soft } from './buildings.ts';
import { PAINT, lathe, sheet, tube } from './fairground.ts';
import { TURN, around, bulbRing, hoopAt, plot, round, stairs } from './machines.ts';
import type { Point } from './machines.ts';
import { Part, pick } from './part.ts';
import type { Detail } from './part.ts';

/** Shapes shared by spinners and arm lifters: round platforms, inlaid floors, benches and gears. */

type Flat = readonly [number, number];
type Colour = string | ((x: number, y: number, z: number) => string);

/** A piece of a flat ring that lies face up. Angles are from the front, in radians. */
export function inlay(
  part: Part,
  material: MaterialName,
  {
    inner,
    outer,
    from = 0,
    to = TURN,
    y,
    colour,
    rows = 1,
  }: {
    inner: number;
    outer: number;
    from?: number;
    to?: number;
    y: number;
    colour: Colour;
    rows?: number;
  },
  detail: Detail,
): void {
  const steps = Math.max(1, Math.ceil(((to - from) / TURN) * pick(detail, 72, 36, 16)));
  const shape = sheet(steps, rows, (u, v) =>
    round(from + (to - from) * u, outer + (inner - outer) * v, y),
  );
  part.add(material, shape, { colour });
}

/** The ground, the round platform and the steps up to it, with the usual ways in and out. */
export function platform(
  part: Part,
  look: {
    width: number;
    depth: number;
    /** How far the ways in and out are from the middle, across the front. */
    door: number;
    paving: string;
    edge: string;
    radius: number;
    top: number;
    side: string;
    /** The top of the platform. Left out, the Ride paints its own. */
    floor?: string;
    material?: MaterialName;
    /** How far in the top goes, if the middle is open. */
    inner?: number;
    trim?: string;
    steps?: string;
    bulbs?: number;
  },
  detail: Detail,
): void {
  const { width, depth, door, paving, edge, radius, top, side, floor, inner = 0 } = look;
  const front = depth * 1.5 - 0.3;
  const back = Math.sqrt(radius ** 2 - door ** 2) + 0.08;
  plot(part, { width, depth, doors: [-door, door], paving, edge, paths: front - back }, detail);
  part.add(
    'gloss',
    lathe(
      [
        [radius + 0.06, 0.05],
        [radius + 0.06, top * 0.55],
        [radius, top * 0.62],
        [radius, top - 0.03],
        [radius - 0.04, top],
      ],
      pick(detail, 80, 40, 18),
    ),
    { colour: side },
  );
  if (floor) {
    inlay(
      part,
      look.material ?? 'matte',
      { inner, outer: radius - 0.03, y: top, colour: floor, rows: pick(detail, 5, 3, 1) },
      detail,
    );
  }
  hoopAt(part, 'gold', radius + 0.02, 0.035, top - 0.03, look.trim ?? PAINT.gold, detail);
  bulbRing(part, radius + 0.07, top * 0.5, look.bulbs ?? 60, 0.04, detail);
  const reach = Math.min(front - 0.12, back + Math.max(0.7, Math.round(top / 0.2) * 0.3));
  for (const x of [-door, door]) {
    stairs(part, { x, front: reach, back, top, width: 1.6 }, look.steps ?? PAINT.oak, detail);
  }
}

/** A cog that faces +Z, with its back at z = 0. Spokes join its rim to its hub. */
export function gear(
  teeth: number,
  radius: number,
  thick: number,
  detail: Detail,
  spokes = 5,
): BufferGeometry {
  if (detail === 2) {
    return new CylinderGeometry(radius * 0.92, radius * 0.92, thick, 10)
      .rotateX(Math.PI / 2)
      .translate(0, 0, thick / 2);
  }
  const deep = Math.min(radius * 0.2, (TURN * radius) / teeth / 2.2);
  const points: Vector2[] = [];
  for (let tooth = 0; tooth < teeth; tooth++) {
    for (const [share, out] of [
      [0, radius - deep],
      [0.22, radius - deep],
      [0.34, radius],
      [0.66, radius],
      [0.78, radius - deep],
    ] as const) {
      const angle = ((tooth + share) / teeth) * TURN;
      points.push(new Vector2(Math.cos(angle) * out, Math.sin(angle) * out));
    }
  }
  const shape = new Shape(points);
  const [near, far] = [radius * 0.26, radius - deep * 1.9];
  for (let spoke = 0; spoke < spokes; spoke++) {
    const middle = ((spoke + 0.5) / spokes) * TURN;
    const half = Math.PI / spokes;
    const [out, in_] = [half - 0.05 / far - 0.06, half * 0.45];
    const hole = new Path();
    hole.absarc(0, 0, far, middle - out, middle + out, false);
    hole.absarc(0, 0, near, middle + in_, middle - in_, true);
    hole.closePath();
    shape.holes.push(hole);
  }
  return cutout(shape, thick, detail, pick(detail, 5, 3, 1));
}

/** A heap of round puffs, for clouds, steam, foam and bubbles. Each puff is x, y, z and its size. */
export function puffs(
  part: Part,
  at: Point,
  list: readonly (readonly [number, number, number, number])[],
  colour: Colour,
  detail: Detail,
  material: MaterialName = 'matte',
): void {
  for (const [x, y, z, size] of list) {
    if (detail === 2 && size < 0.3) continue;
    const sides = size > 0.35 ? pick(detail, 18, 10, 6) : pick(detail, 10, 6, 4);
    part.add(material, new SphereGeometry(size, sides, Math.ceil(sides * 0.7)), {
      at: [at[0] + x, at[1] + y, at[2] + z],
      colour,
    });
  }
}

/** A bank of cloud in a line, so that two of them never look the same. */
export function cloud(
  part: Part,
  [x, y, z]: Point,
  long: number,
  detail: Detail,
  { colour = '#f7fbff', yaw = 0 }: { colour?: string; yaw?: number } = {},
): void {
  const count = pick(detail, 7, 5, 3);
  const list = Array.from({ length: count }, (_, index) => {
    const share = (index + 0.5) / count;
    const along = (share - 0.5) * long;
    const size =
      long * (0.12 + 0.12 * Math.sin(share * Math.PI)) * (1 + 0.24 * Math.sin(index * 5));
    const off = Math.sin(index * 2.7 + x) * long * 0.07;
    return [
      Math.cos(yaw) * along + Math.sin(yaw) * off,
      size * 0.55,
      -Math.sin(yaw) * along + Math.cos(yaw) * off,
      size,
    ] as const;
  });
  puffs(part, [x, y, z], list, colour, detail);
}

export interface Bench {
  readonly width: number;
  readonly pad: string;
  readonly shell: string;
  /** Height of the back above the seat. */
  readonly back?: number;
  readonly bar?: boolean;
  /** Buttons and seams, one panel to a rider. */
  readonly riders?: number;
}

/** A padded seat for one row of riders. They sit at the origin, and face -Z. */
export function bench(
  { width, pad, shell, back = 0.72, bar = true, riders = 2 }: Bench,
  detail: Detail,
): Part {
  const part = new Part();
  part.add('gloss', soft([width + 0.08, 0.14, 0.52], 0.05, detail), {
    at: [0, -0.14, 0.02],
    colour: shell,
  });
  part.add('gloss', soft([width + 0.08, back, 0.1], 0.045, detail), {
    at: [0, back / 2 - 0.1, 0.29],
    turn: [0.12, 0, 0],
    colour: shell,
  });
  const wide = width / riders;
  for (let rider = 0; rider < (detail === 2 ? 0 : riders); rider++) {
    const x = (rider - (riders - 1) / 2) * wide;
    part.add('cloth', soft([wide - 0.03, 0.1, 0.46], 0.04, detail), {
      at: [x, -0.05, 0],
      colour: pad,
    });
    for (const [y, high] of [
      [back * 0.24, back * 0.4],
      [back * 0.66, back * 0.36],
    ] as const) {
      part.add('cloth', soft([wide - 0.03, high, 0.09], 0.04, detail), {
        at: [x, y, 0.235 + (y - back / 2 + 0.1) * 0.12],
        turn: [0.12, 0, 0],
        colour: pad,
      });
    }
  }
  if (detail === 2) return part;
  if (bar) lapBar(part, width, detail);
  return part;
}

/** The bar across both laps, from sockets at each end of a seat. */
export function lapBar(part: Part, width: number, detail: Detail, [x, y, z]: Point = [0, 0, 0]) {
  const half = width / 2 + 0.02;
  part.add(
    'metal',
    tube(
      [
        [x - half, y - 0.02, z + 0.14],
        [x - half + 0.01, y + 0.2, z - 0.12],
        [x - half + 0.08, y + 0.25, z - 0.26],
        [x, y + 0.26, z - 0.29],
        [x + half - 0.08, y + 0.25, z - 0.26],
        [x + half - 0.01, y + 0.2, z - 0.12],
        [x + half, y - 0.02, z + 0.14],
      ],
      0.024,
      detail === 0 ? 1 : detail,
    ),
    { colour: PAINT.steel },
  );
}

/** A turned shape whose edge goes in and out, as with drips, petals, pleats and broken shell. */
export function fluted(
  sides: number,
  rows: number,
  at: (angle: number, up: number) => Flat,
  flip = false,
): BufferGeometry {
  return sheet(
    sides,
    rows,
    (u, v) => {
      const [radius, y] = at(u * TURN, v);
      return round(u * TURN, radius, y);
    },
    flip,
  );
}

/** Rivets round an upright drum. */
export function rivets(
  part: Part,
  radius: number,
  y: number,
  count: number,
  size: number,
  colour: string,
  detail: Detail,
): void {
  if (detail > 0) return;
  around(count, (angle) =>
    part.add('gold', new SphereGeometry(size, 6, 4), { at: round(angle, radius, y), colour }),
  );
}

/** A steel arm for a car: a tapered tube along -Z with a collar at each end and bulbs on top. */
export function tubeArm(
  part: Part,
  {
    long,
    thick,
    colour,
    trim,
    bulbs = 0,
  }: { long: number; thick: number; colour: string; trim: string; bulbs?: number },
  detail: Detail,
): void {
  const sides = pick(detail, 18, 10, 6);
  part.add('gloss', new CylinderGeometry(thick * 0.6, thick, long, sides, pick(detail, 6, 2, 1)), {
    at: [0, 0, -long / 2],
    turn: [-Math.PI / 2, 0, 0],
    colour,
  });
  part.add('metal', new CylinderGeometry(thick * 1.1, thick * 1.1, thick * 4.4, sides), {
    turn: [0, 0, Math.PI / 2],
    colour: PAINT.steel,
  });
  part.add('metal', new SphereGeometry(thick * 1.15, sides, pick(detail, 10, 6, 4)), {
    at: [0, 0, -long],
    colour: PAINT.steel,
  });
  if (detail === 2) return;
  for (const share of [0.12, 0.5, 0.88]) {
    part.add('gold', new TorusGeometry(thick * (1.06 - share * 0.4), thick * 0.16, 6, sides), {
      at: [0, 0, -long * share],
      colour: trim,
    });
  }
  for (let index = 0; index < bulbs; index++) {
    const share = 0.18 + (index / bulbs) * 0.66;
    part.add('bulb', new SphereGeometry(0.035, pick(detail, 8, 5, 4), pick(detail, 5, 4, 3)), {
      at: [0, thick * (1 - share * 0.4) + 0.015, -long * share],
      colour: PAINT.bulb,
    });
  }
}
