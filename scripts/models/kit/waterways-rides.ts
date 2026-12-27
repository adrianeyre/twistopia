import {
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  CylinderGeometry,
  SphereGeometry,
  SplineCurve,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import { cutout, polygon, smooth, soft } from './buildings.ts';
import {
  PAINT,
  archway,
  bar,
  bulb,
  fenceRound,
  finial,
  lathe,
  rounded,
  sheet,
  tube,
} from './fairground.ts';
import { tree, fern } from './landscape.ts';
import { Part, pick, random } from './part.ts';
import type { Detail, Placing } from './part.ts';
import { Blades, clump } from './plants.ts';
import { coil, lettering, roof } from './round.ts';
import { frontFence } from './rustic.ts';
import { bump, faceted } from './scenery.ts';
import { sculpt } from './sculpt.ts';
import type { Form } from './sculpt.ts';
import { WATER, lay } from './waterways.ts';
import type { Waterway } from './waterways.ts';

/** Shapes for boats, lakes, stations and vehicles, shared by the Rides that float or travel. */

export type Point = [number, number, number];
type Flat = readonly [number, number];
type Colour = NonNullable<Placing['colour']>;

export const LYING: Point = [Math.PI / 2, 0, 0];
export const ACROSS: Point = [0, 0, Math.PI / 2];
const TURN = Math.PI * 2;

/** A channel that looks wider than the one that boats keep to, such as a lake. */
export const widened = (way: Waterway, halfWidth: number): Waterway => ({
  ...way,
  motion: { ...way.motion, halfWidth },
});

export interface Hull {
  readonly length: number;
  readonly width: number;
  /** Heights of the edge, the bottom and the floor inside, from the top of the water. */
  readonly rim: number;
  readonly keel: number;
  readonly floor: number;
  /** How far the edge rises at the bow and at the stern. */
  readonly sheer?: readonly [bow: number, stern: number];
  /** How narrow each end is, as a share of the width. 0 comes to a point. */
  readonly ends?: readonly [bow: number, stern: number];
  /** The share of the length that each end takes to narrow. */
  readonly taper?: readonly [bow: number, stern: number];
  /** 2 is a round bottom, and more is a flatter one. */
  readonly square?: number;
  readonly thick?: number;
  readonly outside: Colour;
  readonly inside: Colour;
  readonly edge: string;
  readonly material?: MaterialName;
  readonly edgeMaterial?: MaterialName;
}

/** Half the width and the height of the edge of a hull, `v` of the way from its bow. */
export function gunwale(hull: Hull, v: number): { half: number; rim: number } {
  const { width, rim, sheer = [0, 0], ends = [0, 0.7], taper = [0.4, 0.3] } = hull;
  const [bow, stern] = [Math.max(0, 1 - v / taper[0]), Math.max(0, 1 - (1 - v) / taper[1])];
  const narrow = (away: number, end: number) => 1 - (1 - end) * away ** 2;
  return {
    half: (width / 2) * narrow(bow, ends[0]) * narrow(stern, ends[1]),
    rim: rim + sheer[0] * bow ** 2 + sheer[1] * stern ** 2,
  };
}

/** An open boat with a rounded hull, a floor and a trimmed edge. Its bow is at -Z. */
export function hullOf(part: Part, hull: Hull, detail: Detail): void {
  const { length, keel, floor, thick = 0.07, square = 2.6, material = 'gloss' } = hull;
  const [across, along] = [pick(detail, 18, 10, 4), pick(detail, 28, 16, 6)];
  const power = 2 / square;
  const curve = (value: number) => Math.sign(value) * Math.abs(value) ** power;
  const skin = (inset: number, low: number) => (u: number, v: number) => {
    const { half, rim } = gunwale(hull, v);
    const angle = (u - 0.5) * Math.PI;
    // The keel sweeps up towards a pointed bow.
    const lift = (rim - low) * 0.45 * Math.max(0, 1 - v / 0.22) ** 2;
    return [
      curve(Math.sin(angle)) * Math.max(0.004, half - inset),
      rim - (rim - low - lift) * curve(Math.cos(angle)),
      (v - 0.5) * (length - inset * 2),
    ] as Point;
  };
  const outer = skin(0, keel);
  const inner = skin(thick, floor);
  part.add(material, sheet(across, along, outer), { colour: hull.outside });
  part.add(material, sheet(across, along, inner, true), { colour: hull.inside });
  // Both ends are closed, inside and out.
  for (const [skinned, flip, colour] of [
    [outer, false, hull.outside],
    [inner, true, hull.inside],
  ] as const) {
    for (const end of [0, 1]) {
      const { rim } = gunwale(hull, end);
      const face = (u: number, v: number): Point => {
        const [x, y, z] = skinned(u, end);
        return [x * v, rim + (y - rim) * v, z];
      };
      part.add(material, sheet(across, 1, face, (end === 1) !== flip), { colour });
    }
  }
  const places = pick(detail, 17, 9, 5);
  const round = Array.from({ length: places }, (_, index): Point => {
    const v = index / (places - 1);
    const { half, rim } = gunwale(hull, v);
    return [Math.max(0.004, half - thick / 2), rim + 0.005, (v - 0.5) * (length - thick)];
  });
  const left = round.map(([x, y, z]): Point => [-x, y, z]);
  for (const line of [round, left]) {
    part.add(hull.edgeMaterial ?? 'wood', tube(line, thick * 0.62, detail === 0 ? 1 : 2), {
      colour: hull.edge,
    });
  }
  for (const end of [round[0], round.at(-1)] as Point[]) {
    if (end[0] > 0.02) {
      bar(
        part,
        hull.edgeMaterial ?? 'wood',
        [-end[0], end[1], end[2]],
        end,
        thick * 0.62,
        hull.edge,
        detail,
      );
    }
  }
}

/** A padded seat with a back. The place that people sit is at `y`, and it faces -Z. */
export function seat(
  part: Part,
  {
    at: [x, y, z],
    width,
    back = 0.5,
    colour,
    trim = PAINT.gold,
    turn = 0,
    legs = 0,
  }: {
    at: Point;
    width: number;
    back?: number;
    colour: string;
    trim?: string;
    turn?: number;
    /** How far the box under it goes down. */
    legs?: number;
  },
  detail: Detail,
): void {
  const own = new Part();
  own.add('gloss', rounded([width, 0.09, 0.44], 0.04, detail), { at: [0, -0.045, 0.02], colour });
  if (back > 0) {
    own.add('gloss', rounded([width, back, 0.08], 0.035, detail), {
      at: [0, back / 2 + 0.03, 0.28],
      turn: [0.13, 0, 0],
      colour,
    });
    if (detail < 2) {
      own.add('gold', soft([width + 0.04, 0.035, 0.06], 0.012, detail), {
        at: [0, back + 0.03, 0.31],
        colour: trim,
      });
    }
  }
  if (legs > 0) {
    own.box('wood', [width - 0.06, legs - 0.08, 0.3], {
      at: [0, -legs / 2 - 0.04, 0.05],
      colour: '#7a5233',
    });
  }
  part.join(own, { at: [x, y, z], turn: [0, turn, 0] });
}

/** A framed board with raised letters on the front, and bulbs along its top and bottom. */
export function sign(
  part: Part,
  text: string,
  {
    at,
    wide,
    high,
    turn = [0, 0, 0],
    board = PAINT.navy,
    frame = PAINT.gold,
    letters = PAINT.cream,
    size = high * 0.5,
    lights = Math.round(wide / 0.32),
    both = false,
  }: {
    at: Point;
    wide: number;
    high: number;
    turn?: Point;
    board?: string;
    frame?: string;
    letters?: string;
    size?: number;
    lights?: number;
    /** Has the letters on its back too. */
    both?: boolean;
  },
  detail: Detail,
): void {
  const own = new Part();
  own.add('gold', rounded([wide, high, 0.1], 0.05, detail), { colour: frame });
  own.add('gloss', rounded([wide - 0.14, high - 0.14, 0.13], 0.04, detail), { colour: board });
  for (const face of both ? [0, Math.PI] : [0]) {
    lettering(
      own,
      text,
      {
        at: [0, 0, face ? -0.085 : 0.085],
        turn: face,
        height: size,
        colour: letters,
        material: 'gloss',
      },
      detail,
    );
  }
  for (let index = 0; index < lights; index++) {
    const x = ((index + 0.5) / lights - 0.5) * wide;
    for (const side of [-1, 1]) bulb(own, [x, (side * high) / 2, 0.04], 0.042, detail);
  }
  part.join(own, { at, turn });
}

/** A lamp post with one globe, or with two on arms. */
export function lamp(
  part: Part,
  [x, y, z]: Point,
  high: number,
  detail: Detail,
  { colour = PAINT.green, globes = 1 }: { colour?: string; globes?: 1 | 2 } = {},
): void {
  part.add(
    'gloss',
    lathe(
      [
        [0.17, 0],
        [0.17, 0.08],
        [0.1, 0.2],
        [0.085, 0.5],
        [0.055, 0.62],
        [0.04, high - 0.1],
        [0.075, high],
      ],
      pick(detail, 14, 8, 5),
    ),
    { at: [x, y, z], colour },
  );
  const tops: Point[] =
    globes === 1
      ? [[x, y + high + 0.15, z]]
      : [
          [x - 0.34, y + high - 0.05, z],
          [x + 0.34, y + high - 0.05, z],
        ];
  if (globes === 2) {
    part.add(
      'gloss',
      tube(
        [
          [x - 0.34, y + high - 0.2, z],
          [x - 0.2, y + high - 0.34, z],
          [x, y + high - 0.12, z],
          [x + 0.2, y + high - 0.34, z],
          [x + 0.34, y + high - 0.2, z],
        ],
        0.028,
        detail,
      ),
      { colour },
    );
  }
  for (const at of tops) {
    part.add('bulb', new SphereGeometry(0.16, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
      at,
      colour: PAINT.bulb,
    });
    if (detail < 2) {
      part.add('gold', new ConeGeometry(0.05, 0.12, 8), {
        at: [at[0], at[1] + 0.2, at[2]],
        colour: PAINT.gold,
      });
    }
  }
}

/** Lily pads that float at a height, with a flower on some of them. */
export function lilies(
  part: Part,
  places: readonly Flat[],
  y: number,
  detail: Detail,
  flower = '#f4b6cc',
): void {
  places.forEach(([x, z], group) => {
    for (let pad = 0; pad < pick(detail, 5, 3, 1); pad++) {
      const turn = group * 1.7 + pad * 2.4;
      const out = pad ? 0.34 + (pad % 3) * 0.13 : 0;
      const size = 0.17 + ((group + pad * 3) % 4) * 0.035;
      const at: Point = [
        x + Math.sin(turn) * out,
        y + 0.015 + pad * 0.002,
        z + Math.cos(turn) * out,
      ];
      // A round leaf with a notch cut out of it.
      part.add(
        'leaf',
        new CylinderGeometry(size, size, 0.014, pick(detail, 12, 7, 5), 1, false, 0, 5.7),
        {
          at,
          turn: [0, turn * 3, 0],
          colour: pad % 2 ? '#4f8f45' : '#5fa04e',
        },
      );
      if (pad !== 1 || detail === 2) continue;
      for (let petal = 0; petal < 8; petal++) {
        const angle = (petal / 8) * TURN;
        part.add('gloss', new ConeGeometry(0.035, 0.13, 4), {
          at: [at[0] + Math.sin(angle) * 0.05, y + 0.08, at[2] + Math.cos(angle) * 0.05],
          turn: [Math.cos(angle) * 0.7, 0, -Math.sin(angle) * 0.7],
          colour: petal % 2 ? flower : PAINT.white,
        });
      }
      part.add('gloss', new SphereGeometry(0.035, 6, 5), {
        at: [at[0], y + 0.08, at[2]],
        colour: PAINT.yellow,
      });
    }
  });
}

/** Bulrushes and long leaves at the edge of the water. */
export function rushes(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  fern(part, [x, y, z], size, detail === 0 ? 1 : 2, { wide: 0.1, upright: 0.95 });
  if (detail === 2) return;
  for (let stem = 0; stem < pick(detail, 4, 2, 0); stem++) {
    const [dx, dz] = [(random() - 0.5) * size * 0.6, (random() - 0.5) * size * 0.6];
    const top = y + size * (1 + random() * 0.4);
    bar(part, 'leaf', [x + dx * 0.4, y, z + dz * 0.4], [x + dx, top, z + dz], 0.012, '#6c9c48', 2);
    part.add('matte', new CylinderGeometry(0.035, 0.035, 0.2, 6), {
      at: [x + dx, top, z + dz],
      colour: '#6b4527',
    });
  }
}

/** Water thrown through the air from one place to another, getting wider and paler on the way. */
export function jet(
  part: Part,
  from: Point,
  to: Point,
  rise: number,
  thick: readonly [start: number, end: number],
  detail: Detail,
): void {
  const [around, along] = [pick(detail, 8, 5, 3), pick(detail, 20, 9, 4)];
  const middle = (v: number): Point => [
    from[0] + (to[0] - from[0]) * v,
    from[1] + (to[1] - from[1]) * v + 4 * rise * v * (1 - v),
    from[2] + (to[2] - from[2]) * v,
  ];
  const flat = Math.hypot(to[0] - from[0], to[2] - from[2]) || 1;
  const [ax, az] = [(to[0] - from[0]) / flat, (to[2] - from[2]) / flat];
  part.add(
    'gloss',
    sheet(
      around,
      along,
      (u, v) => {
        const [x, y, z] = middle(v);
        const slope = (to[1] - from[1] + 4 * rise * (1 - 2 * v)) / flat;
        const size = (thick[0] + (thick[1] - thick[0]) * v) * (1 + 0.16 * Math.sin(v * 40 + u * 9));
        const [side, up] = [Math.cos(u * TURN) * size, Math.sin(u * TURN) * size];
        const tilt = Math.hypot(1, slope);
        const [lean, stand] = [(-slope / tilt) * up, up / tilt];
        return [x - az * side + ax * lean, y + stand, z + ax * side + az * lean];
      },
      true,
    ),
    { colour: (_, y) => (y > from[1] + rise * 0.55 ? '#e6f5f6' : '#b4e0e6') },
  );
  for (let drop = 0; drop < pick(detail, 22, 8, 0); drop++) {
    const [x, y, z] = middle(0.35 + random() * 0.65);
    const off = () => (random() - 0.5) * thick[1] * 4.5;
    part.add('matte', new SphereGeometry(0.018 + random() * 0.028, 5, 4), {
      at: [x + off(), y + off(), z + off()],
      colour: WATER.foam,
    });
  }
}

/** Railings round a Ride. From far off they are only posts and a rail. */
export function fence(
  part: Part,
  [halfWidth, halfDepth]: Flat,
  gaps: readonly [number, number],
  detail: Detail,
): void {
  if (detail < 2) {
    fenceRound(part, halfWidth, halfDepth, gaps, detail);
    return;
  }
  const [first, second] = [Math.min(...gaps), Math.max(...gaps)];
  const runs: [Flat, Flat][] = [
    [
      [-halfWidth, halfDepth],
      [first - 0.8, halfDepth],
    ],
    [
      [first + 0.8, halfDepth],
      [second - 0.8, halfDepth],
    ],
    [
      [second + 0.8, halfDepth],
      [halfWidth, halfDepth],
    ],
    [
      [halfWidth, halfDepth],
      [halfWidth, -halfDepth],
    ],
    [
      [halfWidth, -halfDepth],
      [-halfWidth, -halfDepth],
    ],
    [
      [-halfWidth, -halfDepth],
      [-halfWidth, halfDepth],
    ],
  ];
  for (const [[ax, az], [bx, bz]] of runs) {
    const long = Math.hypot(bx - ax, bz - az);
    const size: Point = ax === bx ? [0.08, 0.08, long] : [long, 0.08, 0.08];
    for (const y of [0.16, 1.02]) {
      part.box('metal', size, { at: [(ax + bx) / 2, y, (az + bz) / 2], colour: PAINT.white }, 99);
    }
    const posts = Math.max(1, Math.round(long / 3));
    for (let post = 0; post < posts; post++) {
      const share = post / posts;
      part.box('metal', [0.11, 1.15, 0.11], {
        at: [ax + (bx - ax) * share, 0.57, az + (bz - az) * share],
        colour: PAINT.white,
      });
    }
  }
}

/** A flat pool of any shape, drawn from its middle outwards. */
export const pool = (
  middle: Flat,
  edge: (angle: number) => Flat,
  y: number,
  detail: Detail,
  rings = pick(detail, 8, 4, 2),
) =>
  sheet(pick(detail, 72, 36, 18), rings, (u, v) => {
    const [x, z] = edge(u * TURN);
    return [middle[0] + (x - middle[0]) * v, y, middle[1] + (z - middle[1]) * v];
  });

export interface Tyre {
  readonly radius: number;
  readonly width: number;
  readonly spokes: number;
  readonly rim: string;
  readonly hub: string;
  readonly tyre?: string;
  /** A solid disc in place of spokes. */
  readonly disc?: string;
}

/** A wheel that rolls along -Z. Its axle is at the origin, and lies along X. */
export function roadWheel(look: Tyre, detail: Detail): Part {
  const { radius, width, spokes, rim, hub, tyre = '#2a2826', disc } = look;
  const part = new Part();
  const sides = pick(detail, 30, 16, 9);
  const thick = width / 2;
  const upright: Point = [0, Math.PI / 2, 0];
  part.add('matte', new TorusGeometry(radius - thick, thick, pick(detail, 10, 6, 4), sides), {
    turn: upright,
    colour: tyre,
  });
  part.add(
    'gloss',
    new CylinderGeometry(radius - thick * 1.7, radius - thick * 1.7, width * 0.8, sides, 1, true),
    {
      turn: ACROSS,
      colour: rim,
    },
  );
  if (disc) {
    part.add(
      'gloss',
      new CylinderGeometry(radius - thick * 1.6, radius - thick * 1.6, width * 0.55, sides),
      {
        turn: ACROSS,
        colour: disc,
      },
    );
  }
  part.add(
    'gold',
    new CylinderGeometry(radius * 0.17, radius * 0.17, width * 1.25, pick(detail, 14, 8, 5)),
    {
      turn: ACROSS,
      colour: hub,
    },
  );
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    part.add('gloss', new TorusGeometry(radius - thick * 1.75, thick * 0.3, 6, sides), {
      at: [side * width * 0.38, 0, 0],
      turn: upright,
      colour: rim,
    });
  }
  for (let spoke = 0; spoke < (disc ? 0 : spokes); spoke++) {
    const angle = (spoke / spokes) * TURN;
    const out = radius - thick * 1.6;
    bar(
      part,
      'wood',
      [0, 0, 0],
      [0, Math.cos(angle) * out, Math.sin(angle) * out],
      radius * 0.045,
      rim,
      1,
    );
  }
  if (disc) {
    for (let bolt = 0; bolt < 5; bolt++) {
      const angle = (bolt / 5) * TURN;
      for (const side of [-1, 1]) {
        part.add('metal', new SphereGeometry(radius * 0.06, 6, 5), {
          at: [
            side * width * 0.29,
            Math.cos(angle) * radius * 0.36,
            Math.sin(angle) * radius * 0.36,
          ],
          colour: PAINT.steel,
        });
      }
    }
  }
  return part;
}

/** A propeller that spins about Z, with a nose at -Z or +Z. */
export function propeller(
  radius: number,
  blades: number,
  { blade, tip, hub, nose = 1 }: { blade: string; tip: string; hub: string; nose?: 1 | -1 },
  detail: Detail,
): Part {
  const part = new Part();
  for (let index = 0; index < blades; index++) {
    const own = new Part();
    // Each blade twists along its length.
    const [across, along] = [pick(detail, 6, 4, 2), pick(detail, 12, 6, 3)];
    for (const side of [-1, 1]) {
      own.add(
        'wood',
        sheet(
          across,
          along,
          (u, v) => {
            const wide = radius * 0.13 * Math.sin(Math.PI * (0.18 + 0.78 * v)) ** 0.7;
            const twist = 0.9 - v * 0.62;
            const x = (u * 2 - 1) * wide;
            const thick = side * 0.018 * (1 - (u * 2 - 1) ** 2);
            return [
              x * Math.cos(twist) - thick * Math.sin(twist),
              radius * (0.06 + 0.94 * v),
              x * Math.sin(twist) + thick * Math.cos(twist),
            ];
          },
          side > 0,
        ),
        { colour: (_, y) => (y > radius * 0.84 ? tip : blade) },
      );
    }
    part.join(own, { turn: [0, 0, (index / blades) * TURN] });
  }
  part.add(
    'gold',
    new SphereGeometry(radius * 0.15, pick(detail, 16, 9, 6), pick(detail, 10, 6, 4)),
    {
      at: [0, 0, nose * radius * 0.05],
      size: [1, 1, 1.6],
      colour: hub,
    },
  );
  return part;
}

/** A smooth outline through some points, as [distance out, height], turned about the upright. */
export function turned(points: readonly Flat[], detail: Detail, sides = 40) {
  const curve = new SplineCurve(points.map(([x, y]) => new Vector2(Math.max(0, x), y)));
  const steps = points.length * pick(detail, 5, 3, 1);
  return lathe(
    curve.getPoints(steps).map(({ x, y }) => [Math.max(0, x), y] as const),
    pick(detail, sides, Math.ceil(sides / 2), Math.max(6, Math.ceil(sides / 4))),
  );
}

/** A window: a frame, lit glass and bars. It faces +Z before it is turned. */
export function pane(
  part: Part,
  {
    at,
    wide,
    high,
    turn = 0,
    frame = PAINT.cream,
    bars = [1, 1],
    arch = false,
    glass = '#ffcf7d',
  }: {
    at: Point;
    wide: number;
    high: number;
    turn?: number;
    frame?: string;
    /** Bars down it, and across it. */
    bars?: readonly [number, number];
    arch?: boolean;
    glass?: string;
  },
  detail: Detail,
): void {
  const own = new Part();
  const shape = (grow: number) => {
    const [w, h] = [wide / 2 + grow, high / 2 + grow];
    if (!arch) {
      return polygon([
        [-w, -h],
        [w, -h],
        [w, h],
        [-w, h],
      ]);
    }
    const steps = pick(detail, 10, 6, 3);
    return polygon([
      [-w, -h],
      [w, -h],
      ...Array.from({ length: steps + 1 }, (_, index): Flat => {
        const angle = (index / steps) * Math.PI;
        return [Math.cos(angle) * w, h - w + Math.sin(angle) * w];
      }),
    ]);
  };
  own.add('gloss', cutout(shape(0.08), 0.06, detail), { colour: frame });
  own.add('bulb', cutout(shape(0), 0.075, detail), { colour: glass });
  if (detail < 2) {
    const [down, over] = bars;
    for (let index = 1; index <= down; index++) {
      own.box('gloss', [0.045, high, 0.1], {
        at: [(index / (down + 1) - 0.5) * wide, 0, 0.045],
        colour: frame,
      });
    }
    for (let index = 1; index <= over; index++) {
      own.box('gloss', [wide, 0.045, 0.1], {
        at: [0, (index / (over + 1) - 0.5) * high, 0.047],
        colour: frame,
      });
    }
    own.add('gloss', soft([wide + 0.26, 0.09, 0.2], 0.02, detail), {
      at: [0, -high / 2 - 0.1, 0.08],
      colour: frame,
    });
  }
  part.join(own, { at, turn: [0, turn, 0] });
}

/** A round bush with bright flowers, which is light enough to use dozens of times. */
export function posy(
  part: Part,
  [x, y, z]: Point,
  size: number,
  detail: Detail,
  flower?: string,
  green = '#437f3e',
): void {
  part.add(
    'leaf',
    clump([size, size * 0.74, size], pick(detail, 10, 7, 5), pick(detail, 7, 5, 3), 0.18),
    { at: [x, y + size * 0.36, z], colour: green, vary: 0.1 },
  );
  if (detail === 2) return;
  const blades = new Blades();
  const start = random() * 6;
  const out = (index: number, rise: number) => {
    const turn = start + index * 2.4;
    const flat = Math.sqrt(1 - rise * rise * 0.9);
    return new Vector3(Math.sin(turn) * flat, rise * 0.8, Math.cos(turn) * flat);
  };
  for (let leaf = 0; leaf < pick(detail, 20, 9, 0); leaf++) {
    const way = out(leaf, random());
    const base = new Vector3(x, y + size * 0.32, z).addScaledVector(way, size * 0.84);
    blades.add({
      base,
      tip: base.clone().addScaledVector(way, size * (0.2 + random() * 0.2)),
      width: size * 0.26,
      facing: way
        .clone()
        .add(new Vector3(0, 0.6, 0))
        .normalize(),
      colour: leaf % 2 ? '#5a9a4c' : '#386f37',
    });
  }
  part.add('leaf', blades.geometry());
  if (!flower) return;
  for (let head = 0; head < pick(detail, 9, 5, 0); head++) {
    const way = out(head + 0.5, 0.2 + (head / 9) * 0.8).multiplyScalar(size * 1.02);
    part.add('gloss', new SphereGeometry(size * 0.15, 5, 4), {
      at: [x + way.x, y + size * 0.36 + way.y, z + way.z],
      size: [1, 0.7, 1],
      colour: flower,
      vary: 0.1,
    });
  }
}

/** Little flags on a string that sags between two places. */
export function bunting(
  part: Part,
  from: Point,
  to: Point,
  sag: number,
  colours: readonly string[],
  detail: Detail,
): void {
  if (detail === 2) return;
  const place = (share: number): Point => [
    from[0] + (to[0] - from[0]) * share,
    from[1] + (to[1] - from[1]) * share - 4 * sag * share * (1 - share),
    from[2] + (to[2] - from[2]) * share,
  ];
  const line = Array.from({ length: 9 }, (_, index) => place(index / 8));
  part.add('cloth', tube(line, 0.013, 1), { colour: PAINT.cream });
  const count = Math.round(
    Math.hypot(to[0] - from[0], to[2] - from[2]) / pick(detail, 0.42, 0.7, 1),
  );
  for (let flag = 0; flag < count; flag++) {
    const [a, b] = [place((flag + 0.15) / count), place((flag + 0.85) / count)];
    for (const flip of [false, true]) {
      part.add(
        'cloth',
        sheet(
          1,
          1,
          (u, v) => [
            a[0] + (b[0] - a[0]) * (0.5 + (u - 0.5) * (1 - v)),
            (a[1] + b[1]) / 2 - v * 0.3,
            a[2] + (b[2] - a[2]) * (0.5 + (u - 0.5) * (1 - v)),
          ],
          flip,
        ),
        { colour: colours[flag % colours.length] ?? PAINT.red },
      );
    }
  }
}

/** A long smooth body through some places, each with its own thickness, such as a neck or a tail. */
export function sinew(places: readonly (readonly [...Point, number])[], pieces = 5): Form {
  const way = new CatmullRomCurve3(places.map(([x, y, z]) => new Vector3(x, y, z)));
  const count = (places.length - 1) * pieces;
  return coil(
    Array.from({ length: count + 1 }, (_, index) => {
      const { x, y, z } = way.getPoint(index / count);
      const place = index / pieces;
      const [a, b] = [
        places[Math.floor(place)],
        places[Math.min(places.length - 1, Math.ceil(place))],
      ];
      const [from, to] = [a?.[3] ?? 0, b?.[3] ?? 0];
      return [x, y, z, from + (to - from) * (place % 1)] as const;
    }),
  );
}

/** A heart, which stands on its point and faces +Z. */
export const heart = (size: number, thick: number, detail: Detail) =>
  cutout(
    smooth(
      (
        [
          [0, -0.62],
          [0.42, -0.16],
          [0.62, 0.22],
          [0.38, 0.52],
          [0, 0.26],
          [-0.38, 0.52],
          [-0.62, 0.22],
          [-0.42, -0.16],
        ] as const
      ).map(([x, y]) => [x * size, y * size] as const),
    ),
    thick,
    detail,
  );

/** Places round an oblong with rounded corners, from the front right and round by the back. */
export function oblong([halfWidth, halfDepth]: Flat, corner: number, each: number): Flat[] {
  const [x, z] = [halfWidth - corner, halfDepth - corner];
  const corners = [
    [x, z],
    [x, -z],
    [-x, -z],
    [-x, z],
  ] as const;
  return corners.flatMap(([cx, cz], quarter) =>
    Array.from({ length: each + 1 }, (_, index): Flat => {
      const angle = ((quarter - 1 + index / each) * Math.PI) / 2;
      return [cx + Math.cos(angle) * corner, cz - Math.sin(angle) * corner];
    }),
  );
}

/** A band round the outside of a closed line of places. Its outline is [distance out, height]. */
export function hem(line: readonly Flat[], outline: readonly Flat[], flip = false) {
  const count = line.length;
  const at = (index: number) => line[((index % count) + count) % count] as Flat;
  return sheet(
    outline.length - 1,
    count,
    (u, v) => {
      const index = Math.round(v * count);
      const [x, z] = at(index);
      const [before, after] = [at(index - 1), at(index + 1)];
      const [dx, dz] = [after[0] - before[0], after[1] - before[1]];
      const size = Math.hypot(dx, dz) || 1;
      const [out, y] = outline[Math.round(u * (outline.length - 1))] as Flat;
      return [x - (dz / size) * out, y, z + (dx / size) * out];
    },
    flip,
  );
}

/** Works out how far a place is from the middle of a channel. */
export function awayFrom(way: Waterway): (x: number, z: number) => number {
  const places = Array.from({ length: Math.ceil(way.length / 0.5) }, (_, index) =>
    way.at(index * 0.5, 0, 0),
  );
  return (x, z) => Math.min(...places.map(([px, , pz]) => Math.hypot(px - x, pz - z)));
}

/** Two eyes that look along -Z, each with a pupil and a glint. */
export function eyes(
  part: Part,
  [x, y, z]: Point,
  size: number,
  detail: Detail,
  { iris = '#17130f', facing = -1 }: { iris?: string; facing?: 1 | -1 } = {},
): void {
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(size, pick(detail, 14, 9, 5), pick(detail, 10, 7, 4)), {
      at: [side * x, y, z],
      colour: PAINT.white,
    });
    if (detail === 2) continue;
    part.add('gloss', new SphereGeometry(size * 0.6, 10, 8), {
      at: [side * x, y, z + facing * size * 0.55],
      colour: iris,
    });
    part.add('gloss', new SphereGeometry(size * 0.18, 5, 4), {
      at: [side * x + size * 0.2, y + size * 0.3, z + facing * size * 1.05],
      colour: PAINT.white,
    });
  }
}

/** A raised basin for the level part of a channel: tiled walls with a coping along the top. */
export function basin(
  part: Part,
  way: Waterway,
  [from, to]: readonly [number, number],
  {
    half,
    level,
    wall,
    tile,
    coping,
    above = 0.24,
  }: {
    half: number;
    /** The height of the water above the ground. */
    level: number;
    wall: string;
    tile: string;
    coping: string;
    above?: number;
  },
  detail: Detail,
): void {
  const step = pick(detail, 0.5, 0.9, 1.8);
  const pieces = pick(detail, 0.62, 1.4, 99);
  for (const side of [-1, 1]) {
    const flat = (rows: readonly Flat[]) =>
      (side > 0 ? rows : [...rows].reverse()).map(([x, y]) => [x * side, y] as const);
    // Tiles in two rows down the outside, then a lip that hangs over them.
    for (const [low, high, colour] of [
      [-level, -level * 0.45, wall],
      [-level * 0.45, above - 0.06, tile],
    ] as const) {
      lay(part, way, from, to, {
        material: 'gloss',
        colour,
        step,
        board: pieces,
        vary: 0.1,
        profile: flat([
          [half + 0.14, high],
          [half + 0.14, low],
        ]),
      });
    }
    lay(part, way, from, to, {
      material: 'gloss',
      colour: tile,
      step,
      profile: flat([
        [half, -0.4],
        [half, above],
      ]),
    });
    lay(part, way, from, to, {
      material: 'gloss',
      colour: coping,
      step,
      board: pick(detail, 1.6, 3.2, 99),
      vary: 0.05,
      profile: flat([
        [half - 0.05, above - 0.06],
        [half - 0.05, above + 0.03],
        [half + 0.02, above + 0.07],
        [half + 0.14, above + 0.07],
        [half + 0.21, above + 0.03],
        [half + 0.21, above - 0.06],
        [half + 0.14, above - 0.06],
      ]),
    });
  }
}

/** A hoop round a channel, square to it, which goes under the trough as well as over the boats. */
export function hoopRound(
  part: Part,
  way: Waterway,
  place: number,
  {
    radius,
    middle,
    thick,
    colour,
  }: { radius: number; middle: number; thick: number; colour: string },
  detail: Detail,
): void {
  const count = pick(detail, 24, 14, 8);
  const line = Array.from({ length: count }, (_, index): Point => {
    const angle = (index / count) * TURN;
    return way.at(place, Math.cos(angle) * radius, middle + Math.sin(angle) * radius);
  });
  part.add('gloss', tube(line, thick, detail, true), { colour });
}

/** A dome that swells out over its foot, in ribbed panels, with a golden spike on top. */
export function dome(
  part: Part,
  [x, y, z]: Point,
  radius: number,
  high: number,
  {
    colours,
    ribs = 12,
    spike = radius * 0.5,
  }: { colours: string[]; ribs?: number; spike?: number },
  detail: Detail,
): void {
  const own = new Part();
  const outline = (share: number): Flat => {
    const swell = Math.sin(Math.min(1, share * 1.08) * Math.PI) * 0.2 * radius * share;
    return [
      radius * (0.03 + 0.97 * Math.sin((share * Math.PI) / 2) ** 1.25) + swell,
      high * (1 - share) ** 0.82,
    ];
  };
  roof(own, { outline, panels: ribs, material: 'gloss', colours, puff: 0.03 }, detail);
  own.add('gold', new TorusGeometry(radius, radius * 0.05, pick(detail, 8, 5, 3), ribs * 2), {
    at: [0, 0, 0],
    turn: LYING,
    colour: PAINT.gold,
  });
  if (detail < 2) {
    for (let rib = 0; rib < ribs; rib++) {
      const angle = (rib / ribs) * TURN;
      const line = Array.from({ length: 7 }, (_, index): Point => {
        const [out, up] = outline(index / 6);
        return [Math.sin(angle) * (out + 0.01), up + 0.01, Math.cos(angle) * (out + 0.01)];
      });
      own.add('gold', tube(line, radius * 0.018, detail === 0 ? 1 : 2), { colour: PAINT.gold });
    }
  }
  finial(own, [0, high - 0.02, 0], spike, detail);
  part.join(own, { at: [x, y, z] });
}

/** Arches between a row of columns, seen from both sides. Everything over the arch is filled. */
export function arcade(
  part: Part,
  from: Point,
  to: Point,
  {
    bays,
    high,
    colour,
    trim = PAINT.gold,
    thick = 0.22,
    column = 0.13,
    open = [],
  }: {
    bays: number;
    /** From the floor to the top of the filling. */
    high: number;
    colour: string;
    trim?: string;
    thick?: number;
    column?: number;
    /** Columns to leave out, so that something can go through. */
    open?: readonly number[];
  },
  detail: Detail,
): void {
  const own = new Part();
  const long = Math.hypot(to[0] - from[0], to[2] - from[2]);
  const bay = long / bays;
  const steps = pick(detail, 12, 7, 4);
  const spring = high - 0.25 - Math.min(bay / 2, 1);
  const missing = new Set(open);
  for (let index = 0; index <= bays; index++) {
    if (missing.has(index)) continue;
    const x = index * bay;
    own.add('gloss', new CylinderGeometry(column * 0.86, column, spring, pick(detail, 16, 9, 5)), {
      at: [x, spring / 2, 0],
      colour,
    });
    if (detail === 2) continue;
    for (const [y, size] of [
      [0.08, 1.5],
      [spring, 1.45],
    ] as const) {
      own.add('gold', new CylinderGeometry(column * size, column * size, 0.13, 14), {
        at: [x, y, 0],
        colour: trim,
      });
    }
  }
  let start = 0;
  for (let index = 1; index <= bays; index++) {
    if (missing.has(index)) continue;
    const [left, right] = [start * bay, index * bay];
    start = index;
    const half = (right - left) / 2;
    const rise = high - 0.25 - spring;
    const under = (u: number) => {
      const across = u * 2 - 1;
      return spring + rise * Math.sqrt(Math.max(0, 1 - across ** 2));
    };
    for (const side of [-1, 1]) {
      own.add(
        'gloss',
        sheet(
          steps,
          1,
          (u, v) => [left + half * 2 * u, under(u) + (high - under(u)) * v, (side * thick) / 2],
          side > 0,
        ),
        { colour },
      );
    }
    own.add(
      'gloss',
      sheet(steps, 1, (u, v) => [left + half * 2 * u, under(u), (v - 0.5) * thick]),
      { colour: trim },
    );
  }
  part.join(own, { at: from, turn: [0, -Math.atan2(to[2] - from[2], to[0] - from[0]), 0] });
}

/** A round basin with a tier above it, and water that spills from both. */
export function fountain(
  part: Part,
  at: Point,
  size: number,
  { stone = '#e6dcc6', jets = 8 }: { stone?: string; jets?: number },
  detail: Detail,
): void {
  const own = new Part();
  const sides = pick(detail, 44, 24, 12);
  own.add(
    'matte',
    turned(
      [
        [0, 0.02],
        [1.62, 0],
        [1.72, 0.12],
        [1.6, 0.3],
        [1.74, 0.5],
        [1.6, 0.58],
        [1.48, 0.46],
        [1.4, 0.2],
      ],
      detail === 0 ? 1 : detail,
      sides,
    ),
    { colour: stone },
  );
  own.add('water', new CylinderGeometry(1.5, 1.5, 0.02, sides), {
    at: [0, 0.43, 0],
    colour: WATER.deep,
  });
  own.add(
    'matte',
    turned(
      [
        [0.42, 0.2],
        [0.2, 0.6],
        [0.16, 0.95],
        [0.3, 1.16],
        [0.86, 1.4],
        [0.8, 1.46],
        [0.3, 1.34],
        [0.13, 1.6],
        [0.2, 1.8],
        [0.05, 1.98],
        [0, 2],
      ],
      detail === 0 ? 1 : detail,
      pick(detail, 26, 14, 8),
    ),
    { colour: stone },
  );
  for (let index = 0; index < (detail === 2 ? jets / 2 : jets); index++) {
    const angle = (index / (detail === 2 ? jets / 2 : jets)) * TURN;
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    jet(
      own,
      [sin * 0.08, 1.95, cos * 0.08],
      [sin * 1.12, 0.45, cos * 1.12],
      0.55,
      [0.02, 0.055],
      detail === 0 ? 1 : 2,
    );
  }
  part.join(own, { at, size });
}

type Corners = readonly [Point, Point, Point, Point];

/** A place on a flat piece with four corners, `lift` metres in front of it. */
export function onLeaf([a, b, c, d]: Corners, s: number, t: number, lift = 0): Point {
  const across = new Vector3(...b)
    .sub(new Vector3(...a))
    .add(new Vector3(...c))
    .sub(new Vector3(...d));
  const up = new Vector3(...d)
    .sub(new Vector3(...a))
    .add(new Vector3(...c))
    .sub(new Vector3(...b));
  const out = across.cross(up).normalize().multiplyScalar(lift);
  const mix = (axis: 0 | 1 | 2) =>
    (a[axis] * (1 - s) + b[axis] * s) * (1 - t) + (d[axis] * (1 - s) + c[axis] * s) * t;
  return [mix(0) + out.x, mix(1) + out.y, mix(2) + out.z];
}

/** A flat piece with four corners, seen from both sides, with its back in another colour. */
export function leaf(
  part: Part,
  corners: Corners,
  colour: string,
  back: string,
  material: MaterialName = 'cloth',
): void {
  part.add(
    material,
    sheet(1, 1, (s, t) => onLeaf(corners, s, t, 0.012)),
    { colour },
  );
  part.add(
    material,
    sheet(1, 1, (s, t) => onLeaf(corners, s, t, -0.012), true),
    { colour: back },
  );
}

/** Rock carved from a form, with flat faces, grass on its ledges and snow above a height. */
export function crag(
  part: Part,
  form: Form,
  [low, high]: readonly [Point, Point],
  cell: number,
  {
    stone = '#8f887a',
    pale = '#aaa294',
    grass = '#7da050',
    snow = Infinity,
  }: { stone?: string; pale?: string; grass?: string; snow?: number },
): void {
  const rough: Form = (x, y, z) =>
    form(x, y, z) + bump(x * 1.1, y * 1.1, z * 1.1) * 0.34 + bump(x * 2.7, y * 2.3, z * 2.7) * 0.1;
  const [dark, light, tint] = [new Color(stone), new Color(pale), new Color()];
  part.add('matte', faceted(sculpt(rough, low, high, cell, () => stone)), {
    colour: (x, y, z, normal) => {
      if (y > snow + bump(x, y, z) * 0.7 && normal.y > 0.15) return '#f4f7f8';
      if (normal.y > 0.8 && y > 0.5) return grass;
      return tint
        .copy(dark)
        .lerp(
          light,
          Math.min(1, Math.max(0, 0.45 + normal.y * 0.5 + bump(x * 0.6, y * 2.4, z) * 0.4)),
        );
    },
  });
}

/** The parts of the front fence, and the two archways, of a station that vehicles run through. */
export function frontage(
  part: Part,
  halfWidth: number,
  [back, front]: Flat,
  [wayIn, wayOut]: Flat,
  detail: Detail,
): void {
  if (detail < 2) frontFence(part, halfWidth, [back, front], [wayIn, wayOut], detail);
  else {
    const [first, second] = [Math.min(wayIn, wayOut), Math.max(wayIn, wayOut)];
    for (const [from, to] of [
      [-halfWidth, first - 0.8],
      [first + 0.8, second - 0.8],
      [second + 0.8, halfWidth],
    ] as const) {
      for (const y of [0.16, 1.02]) {
        part.box(
          'metal',
          [to - from, 0.08, 0.08],
          {
            at: [(from + to) / 2, y, front],
            colour: PAINT.white,
          },
          99,
        );
      }
    }
  }
  archway(part, [wayIn, 0, front], true, detail);
  archway(part, [wayOut, 0, front], false, detail);
}

export interface Block {
  readonly left: number;
  readonly right: number;
  readonly front: number;
  readonly back: number;
  readonly low: number;
  readonly high: number;
  readonly brick: string;
  /** The colour of the corners, the foot and the ledge along the top. */
  readonly trim: string;
}

/** A brick building: a plain block with odd bricks picked out, stone corners, a foot and a ledge. */
export function bricked(part: Part, block: Block, detail: Detail): void {
  const { left, right, front, back, low, high, brick, trim } = block;
  const [wide, tall, deep] = [right - left, high - low, front - back];
  const middle: Point = [(left + right) / 2, (low + high) / 2, (front + back) / 2];
  part.box('matte', [wide, tall, deep], { at: middle, colour: brick }, detail === 2 ? 99 : 1.2);
  part.add('matte', soft([wide + 0.2, 0.4, deep + 0.2], 0.05, detail), {
    at: [middle[0], low + 0.2, middle[2]],
    colour: trim,
  });
  part.add('gloss', soft([wide + 0.34, 0.2, deep + 0.34], 0.05, detail), {
    at: [middle[0], high, middle[2]],
    colour: trim,
  });
  if (detail === 2) return;
  const courses = Math.floor((tall - 0.5) / 0.42);
  for (let course = 0; course < courses; course++) {
    for (const x of [left, right]) {
      for (const z of [front, back]) {
        const long = course % 2 ? 0.46 : 0.3;
        part.add('matte', soft([long, 0.36, 0.76 - long], 0.03, 1), {
          at: [
            x + (x === left ? 1 : -1) * (long / 2 - 0.05),
            low + 0.62 + course * 0.42,
            z + (z === front ? -1 : 1) * ((0.76 - long) / 2 - 0.05),
          ],
          colour: trim,
          vary: 0.06,
        });
      }
    }
  }
  const odd = Math.round(wide * tall * pick(detail, 1.5, 0.6, 0));
  for (let index = 0; index < odd; index++) {
    const row = Math.floor(random() * ((tall - 0.6) / 0.15));
    const x = left + 0.6 + Math.round((random() * (wide - 1.4)) / 0.3) * 0.3 + (row % 2) * 0.15;
    for (const z of [front, back]) {
      part.box(
        'matte',
        [0.27, 0.12, 0.03],
        {
          at: [x, low + 0.5 + row * 0.15, z],
          colour: brick,
          vary: 0.28,
        },
        9,
      );
    }
  }
}

/** Slabs laid in rows, each a slightly different shade, on a level place. */
export function paving(
  part: Part,
  [left, right]: Flat,
  [back, front]: Flat,
  top: number,
  slab: number,
  colours: readonly [string, string],
  detail: Detail,
): void {
  const [wide, deep] = [right - left, front - back];
  part.box(
    'matte',
    [wide, top, deep],
    {
      at: [(left + right) / 2, top / 2 - 0.012, (front + back) / 2],
      colour: colours[1],
    },
    detail === 2 ? 99 : 2,
  );
  if (detail === 2) return;
  const [columns, rows] = [Math.round(wide / slab), Math.round(deep / slab)];
  for (let column = 0; column < columns; column++) {
    for (let row = 0; row < rows; row++) {
      part.box(
        'matte',
        [wide / columns - 0.03, 0.04, deep / rows - 0.03],
        {
          at: [
            left + ((column + 0.5) / columns) * wide,
            top - 0.018,
            back + ((row + 0.5) / rows) * deep,
          ],
          colour: colours[(column + row) % 2] ?? colours[0],
          vary: 0.05,
        },
        9,
      );
    }
  }
}

/** A round clock face on one side, which shows a time in hours. It faces +Z before it is turned. */
export function clockFace(
  part: Part,
  at: Point,
  radius: number,
  time: number,
  detail: Detail,
  turn = 0,
): void {
  const own = new Part();
  const sides = pick(detail, 32, 18, 10);
  own.add('gold', new TorusGeometry(radius, radius * 0.1, pick(detail, 8, 5, 3), sides), {
    colour: PAINT.gold,
  });
  own.add('bulb', new CylinderGeometry(radius, radius, 0.05, sides), {
    turn: LYING,
    colour: '#fdf3d8',
  });
  for (let hour = 0; hour < (detail === 2 ? 0 : 12); hour++) {
    const angle = (hour / 12) * TURN;
    own.box('gloss', [radius * 0.06, radius * (hour % 3 ? 0.12 : 0.22), 0.02], {
      at: [Math.sin(angle) * radius * 0.8, Math.cos(angle) * radius * 0.8, 0.035],
      turn: [0, 0, -angle],
      colour: PAINT.navy,
    });
  }
  for (const [angle, long, thick] of [
    [(time / 12) * TURN, 0.5, 0.075],
    [(time % 1) * TURN, 0.74, 0.05],
  ] as const) {
    own.box('gloss', [radius * thick, radius * long, 0.02], {
      at: [(Math.sin(angle) * radius * long) / 2, (Math.cos(angle) * radius * long) / 2, 0.05],
      turn: [0, 0, -angle],
      colour: PAINT.navy,
    });
  }
  part.join(own, { at, turn: [0, turn, 0] });
}

/** A ship's wheel that faces +Z. */
export function helm(radius: number, detail: Detail): Part {
  const part = new Part();
  const spokes = pick(detail, 8, 8, 4);
  part.add(
    'wood',
    new TorusGeometry(radius, radius * 0.11, pick(detail, 8, 5, 3), pick(detail, 36, 18, 10)),
    { colour: '#8a5530' },
  );
  part.add('gold', new TorusGeometry(radius, radius * 0.03, 3, pick(detail, 36, 18, 10)), {
    at: [0, 0, radius * 0.1],
    colour: PAINT.gold,
  });
  for (let spoke = 0; spoke < spokes; spoke++) {
    const angle = (spoke / spokes) * Math.PI * 2;
    const at = (reach: number): Point => [Math.cos(angle) * reach, Math.sin(angle) * reach, 0];
    bar(part, 'wood', [0, 0, 0], at(radius * 1.22), radius * 0.05, '#8a5530', detail);
    bar(part, 'wood', at(radius * 1.16), at(radius * 1.42), radius * 0.085, '#8a5530', detail);
  }
  part.add(
    'gold',
    new SphereGeometry(radius * 0.2, pick(detail, 16, 9, 6), pick(detail, 10, 6, 4)),
    { size: [1, 1, 0.7], colour: PAINT.gold },
  );
  return part;
}

/** A round-headed tree that is only a trunk and two clumps of leaves from far away. */
export function shadeTree(part: Part, [x, y, z]: Point, high: number, detail: Detail): void {
  if (detail < 2) return tree(part, 'oak', [x, y, z], high, detail);
  part.add('wood', new CylinderGeometry(high * 0.03, high * 0.05, high * 0.55, 5), {
    at: [x, y + high * 0.27, z],
    colour: '#7a5233',
  });
  for (const [dx, up, size] of [
    [-0.06, 0.62, 0.3],
    [0.1, 0.78, 0.22],
  ] as const) {
    part.add('leaf', clump([size * high, size * high * 0.85, size * high], 9, 6, 0.12), {
      at: [x + dx * high, y + up * high, z],
      colour: '#4b8a3f',
    });
  }
}
