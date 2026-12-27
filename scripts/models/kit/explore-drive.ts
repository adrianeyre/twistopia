import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import type { BufferGeometry, Color, Vector3 } from 'three';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import type { Course } from '../../../src/simulation/rides/course.ts';
import { PAINT, bar, lathe, rounded, sheet, tube } from './fairground.ts';
import { beside, edging, ribbon } from './grounds.ts';
import { faceted } from './scenery.ts';
import { Part, pick } from './part.ts';
import type { Detail, Placing } from './part.ts';

/** Shapes shared by Rides whose cars are steered: tyres, lamps, wild ground and the way round it. */

export type Point = [number, number, number];
export type Flat = [number, number];
type Shade = (x: number, y: number, z: number, normal: Vector3) => string | Color;

export const smooth = (from: number, to: number, value: number): number => {
  const share = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return share * share * (3 - 2 * share);
};

// Cars

export interface Tyre {
  readonly radius: number;
  readonly wide: number;
  readonly hub: string;
  readonly rubber?: string;
  /** Blocks of tread on each side. None for a smooth racing tyre. */
  readonly lugs?: number;
  /** How far the tread stands out, as a share of the radius. */
  readonly deep?: number;
  readonly spokes?: number;
}

/** A fat tyre on a dished hub. It turns about its X axis, and its outside is `radius` away. */
export function tyre(look: Tyre, detail: Detail): Part {
  const { radius, wide, hub, rubber = '#232428', lugs = 0, deep = 0.07, spokes = 5 } = look;
  const part = new Part();
  const sides = pick(detail, 26, 14, 8);
  const body = lugs > 0 ? radius * (1 - deep) : radius;
  const w = wide / 2;
  const outline: Flat[] = [
    [radius * 0.52, -w * 0.8],
    [radius * 0.6, -w * 0.98],
    [body * 0.86, -w],
    [body * 0.97, -w * 0.78],
    [body, -w * 0.4],
    [body, w * 0.4],
    [body * 0.97, w * 0.78],
    [body * 0.86, w],
    [radius * 0.6, w * 0.98],
    [radius * 0.52, w * 0.8],
  ];
  const lying: Placing = { turn: [0, 0, -Math.PI / 2] };
  const simple = detail === 2 ? outline.filter((_, index) => index % 3 === 0) : outline;
  part.add('matte', lathe(simple, sides), { ...lying, colour: rubber });
  part.add(
    'metal',
    lathe(
      [
        [0, -w * 0.5],
        [radius * 0.2, -w * 0.5],
        [radius * 0.26, -w * 0.3],
        [radius * 0.44, -w * 0.36],
        [radius * 0.54, -w * 0.82],
        [radius * 0.54, w * 0.82],
        [radius * 0.44, w * 0.36],
        [radius * 0.26, w * 0.3],
        [radius * 0.2, w * 0.5],
        [0, w * 0.5],
      ],
      sides,
    ),
    { ...lying, colour: hub },
  );
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    for (let bolt = 0; bolt < spokes; bolt++) {
      const angle = (bolt / spokes) * Math.PI * 2;
      part.box('metal', [wide * 0.08, radius * 0.11, radius * 0.11], {
        at: [side * w * 0.38, Math.cos(angle) * radius * 0.34, Math.sin(angle) * radius * 0.34],
        turn: [angle, 0, 0],
        colour: PAINT.iron,
      });
    }
    if (detail > 0) continue;
    for (let lug = 0; lug < lugs; lug++) {
      const angle = ((lug + (side > 0 ? 0.5 : 0)) / lugs) * Math.PI * 2;
      const out = radius * (1 - deep * 0.7);
      part.box('matte', [w * 0.86, radius * deep * 1.4, (radius * 2.6) / lugs], {
        at: [side * w * 0.46, Math.cos(angle) * out, Math.sin(angle) * out],
        turn: [angle, side * 0.35, 0],
        colour: rubber,
      });
    }
  }
  return part;
}

/** A steering wheel with three spokes. It faces +Z. */
export function steering(radius: number, badge: string, detail: Detail, rim = '#222327'): Part {
  const part = new Part();
  part.add(
    'matte',
    new TorusGeometry(radius, radius * 0.12, pick(detail, 7, 5, 3), pick(detail, 24, 12, 7)),
    { colour: rim },
  );
  part.add(
    'gloss',
    new CylinderGeometry(radius * 0.28, radius * 0.28, 0.03, pick(detail, 14, 8, 5)),
    {
      turn: [Math.PI / 2, 0, 0],
      colour: badge,
    },
  );
  if (detail === 2) return part;
  for (const angle of [Math.PI * 1.5, Math.PI / 6, (Math.PI * 5) / 6]) {
    bar(
      part,
      'metal',
      [0, 0, 0],
      [Math.cos(angle) * radius, Math.sin(angle) * radius, 0],
      radius * 0.07,
      PAINT.steel,
      1,
    );
  }
  return part;
}

/** Handlebars with grips and a small dial. They face +Z, towards the rider. */
export function handlebars(grips: string, detail: Detail): Part {
  const part = new Part();
  part.add(
    'metal',
    tube(
      [
        [-0.34, 0.02, 0.06],
        [-0.2, 0.03, 0],
        [-0.08, -0.04, -0.03],
        [0.08, -0.04, -0.03],
        [0.2, 0.03, 0],
        [0.34, 0.02, 0.06],
      ],
      0.017,
      detail,
    ),
    { colour: '#2f3338' },
  );
  for (const side of [-1, 1]) {
    bar(
      part,
      'matte',
      [side * 0.22, 0.03, 0.005],
      [side * 0.36, 0.02, 0.07],
      0.026,
      grips,
      detail === 0 ? 0 : 2,
    );
  }
  part.add('gloss', rounded([0.13, 0.1, 0.05], 0.02, detail), {
    at: [0, 0.01, -0.03],
    colour: '#1d2024',
  });
  if (detail < 2) {
    part.add('glow', new CylinderGeometry(0.034, 0.034, 0.012, 12), {
      at: [0, 0.015, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: '#bfe9d2',
    });
  }
  return part;
}

/** A headlamp in a bright ring. `facing` is -1 for the front of a car, and 1 for its back. */
export function headlamp(
  part: Part,
  [x, y, z]: Point,
  radius: number,
  detail: Detail,
  {
    facing = -1,
    colour = PAINT.bulb,
    ring = PAINT.steel,
  }: { readonly facing?: 1 | -1; readonly colour?: string; readonly ring?: string } = {},
): void {
  const turn: Point = [(facing * Math.PI) / 2, 0, 0];
  part.add(
    'metal',
    new CylinderGeometry(radius * 1.18, radius * 0.8, radius * 0.9, pick(detail, 14, 8, 5)),
    {
      at: [x, y, z],
      turn,
      colour: ring,
    },
  );
  if (detail === 2) return;
  part.add('bulb', new SphereGeometry(radius, pick(detail, 12, 7, 5), pick(detail, 6, 4, 3)), {
    at: [x, y, z + facing * radius * 0.42],
    size: [1, 1, 0.35],
    colour,
  });
}

/** A lamp that spins on a roof: a mirror inside a coloured dome. It turns about its Y axis. */
export function beacon(colour: string, detail: Detail, radius = 0.07): Part {
  const part = new Part();
  part.add('glow', new SphereGeometry(radius, pick(detail, 12, 7, 5), pick(detail, 8, 5, 3)), {
    at: [0, radius * 0.9, 0],
    size: [1, 1.25, 1],
    colour: (x) => (x > 0 ? colour : '#5a1512'),
  });
  part.add(
    'metal',
    new CylinderGeometry(radius * 1.15, radius * 1.3, radius * 0.5, pick(detail, 12, 7, 5)),
    {
      colour: PAINT.iron,
    },
  );
  return part;
}

// Ground

/** How far any place is from the middle of the road. */
export function fromRoad(course: Course): (x: number, z: number) => number {
  const points = Array.from({ length: Math.ceil(course.length / 0.6) }, (_, index) =>
    course.at(index * 0.6),
  );
  return (x, z) => {
    let best = Infinity;
    for (const point of points) best = Math.min(best, (point.x - x) ** 2 + (point.z - z) ** 2);
    return Math.sqrt(best);
  };
}

export interface Land {
  /** Half the width and half the depth. */
  readonly half: Flat;
  readonly height: (x: number, z: number) => number;
  readonly colour: Shade | string;
  readonly cell: number;
  readonly flat?: boolean;
  readonly material?: MaterialName;
}

/** Ground that rises and falls. Its edges reach down to the park's own grass. */
export function land(part: Part, look: Land, detail: Detail): void {
  const { half, height, colour, flat = false, material = 'matte' } = look;
  const cell = look.cell * pick(detail, 1, 1.8, 3.6);
  const [columns, rows] = [Math.ceil((half[0] * 2) / cell), Math.ceil((half[1] * 2) / cell)];
  const surface = sheet(columns, rows, (u, v): Point => {
    const [x, z] = [(u * 2 - 1) * half[0], (1 - v * 2) * half[1]];
    const isEdge = u === 0 || v === 0 || u === 1 || v === 1;
    return [x, isEdge ? 0 : height(x, z), z];
  });
  part.add(material, flat ? faceted(surface) : surface, { colour });
}

/** A road with a soft shoulder. `paint` gives its colour at any place. */
export function road(
  part: Part,
  course: Course,
  {
    half,
    y,
    colour,
    shoulder,
    out = 0.5,
    material = 'matte',
  }: {
    readonly half: number;
    readonly y: number;
    readonly colour: Shade | string;
    readonly shoulder: string;
    readonly out?: number;
    readonly material?: MaterialName;
  },
  detail: Detail,
): void {
  const step = pick(detail, 0.7, 1.4, 2.6);
  const all = { from: 0, to: course.length };
  part.add(
    material,
    ribbon(course, { ...all, left: -half - out, right: half + out, y: y - 0.025 }, step),
    { colour: shoulder },
  );
  part.add(material, ribbon(course, { ...all, left: -half, right: half, y }, step), { colour });
}

/** A stripe along the road, such as a rut or a painted line. */
export const stripe = (
  part: Part,
  course: Course,
  [left, right]: Flat,
  y: number,
  colour: string,
  detail: Detail,
  [from, to]: Flat = [0, course.length],
  material: MaterialName = 'matte',
) =>
  part.add(material, ribbon(course, { from, to, left, right, y }, pick(detail, 0.7, 1.4, 2.6)), {
    colour,
  });

/** A long low bank or kerb on one side of the road, cut into pieces of alternating colours. */
export function kerbs(
  part: Part,
  course: Course,
  {
    outline,
    side,
    long,
    colours,
    material = 'gloss',
    isOpen = () => false,
    vary = 0.05,
  }: {
    /** Metres outwards from the middle, and up from the road. */
    readonly outline: readonly Flat[];
    readonly side: 1 | -1;
    readonly long: number;
    readonly colours: readonly string[];
    readonly material?: MaterialName;
    readonly isOpen?: (from: number, to: number) => boolean;
    readonly vary?: number;
  },
  detail: Detail,
): void {
  const count = Math.max(8, Math.round(course.length / (long * pick(detail, 1, 1, 3))));
  const placed = outline.map(([out, y]): Flat => [side * out, y]);
  for (let index = 0; index < count; index++) {
    const [from, to] = [index, index + 1].map((each) => (each / count) * course.length) as Flat;
    if (isOpen(from, to)) continue;
    part.add(
      material,
      edging(
        course,
        { from, to },
        side > 0 ? placed : placed.toReversed(),
        pick(detail, 0.8, 1.6, 5),
      ),
      { colour: colours[index % colours.length] as string, vary },
    );
  }
}

/** Calls back for places along the road, with the way that it runs there. */
export function along(
  course: Course,
  every: number,
  right: number,
  y: number,
  place: (at: Point, heading: number, metres: number, index: number) => void,
): void {
  const count = Math.round(course.length / every);
  for (let index = 0; index < count; index++) {
    const metres = (index / count) * course.length;
    place([...beside(course, metres, right, y)], course.at(metres).heading, metres, index);
  }
}

// Things that stand about

/** A flame with a hot middle. Its foot is at the origin. */
export function flame(high: number, detail: Detail, colours = ['#ff6a1f', '#ffd24a']): Part {
  const part = new Part();
  colours.forEach((colour, index) => {
    const size = 1 - index * 0.38;
    part.add(
      'glow',
      sheet(pick(detail, 12, 7, 5), pick(detail, 7, 4, 2), (u, v): Point => {
        const angle = u * Math.PI * 2;
        const wide = 0.3 * high * size * Math.sin(Math.PI * Math.min(1, v * 0.86 + 0.1)) ** 0.8;
        const lick = 1 + 0.16 * Math.sin(angle * 3 + v * 4);
        const lean = Math.sin(v * 5 + index) * 0.06 * high * v;
        return [
          Math.sin(angle) * wide * lick * (1 - v * 0.55) + lean,
          high * size * v ** 0.92,
          Math.cos(angle) * wide * lick * (1 - v * 0.55) + index * 0.09 * high,
        ];
      }),
      { colour },
    );
  });
  return part;
}

/** A shape seen from both sides, for thin cloth and leaves. */
export function twoSided(
  part: Part,
  material: MaterialName,
  make: (flip: boolean) => BufferGeometry,
  placing: Placing,
): void {
  part.add(material, make(false), placing);
  part.add(material, make(true), placing);
}

/** An open steel mast or beam with four corners and zigzag braces. It runs up from its foot. */
export function truss(
  long: number,
  wide: number,
  colour: string,
  detail: Detail,
  { every = wide * 1.3, thick = 0.035, material = 'metal' as MaterialName } = {},
): Part {
  const part = new Part();
  const half = wide / 2;
  const corners: Flat[] = [
    [-half, -half],
    [half, -half],
    [half, half],
    [-half, half],
  ];
  if (detail === 2) {
    part.box(material, [wide, long, wide], { at: [0, long / 2, 0], colour }, 99);
    return part;
  }
  for (const [x, z] of corners) {
    bar(part, material, [x, 0, z], [x, long, z], thick, colour, detail === 0 ? 1 : 2);
  }
  const rows = Math.max(1, Math.round(long / (every * pick(detail, 1, 2, 4))));
  for (let row = 0; row < rows; row++) {
    const [low, high] = [(row / rows) * long, ((row + 1) / rows) * long];
    corners.forEach(([ax, az], index) => {
      const [bx, bz] = corners[(index + 1) % 4] as Flat;
      const isUp = (row + index) % 2 === 0;
      bar(
        part,
        material,
        [ax, isUp ? low : high, az],
        [bx, isUp ? high : low, bz],
        thick * 0.6,
        colour,
        2,
      );
      if (detail === 0) bar(part, material, [ax, high, az], [bx, high, bz], thick * 0.6, colour, 2);
    });
  }
  return part;
}

/** Diagonal stripes of two colours on a board that faces +Z. */
export function hazard(
  part: Part,
  [x, y, z]: Point,
  [wide, high]: Flat,
  colours: readonly [string, string],
  detail: Detail,
  turn = 0,
): void {
  const board = new Part();
  board.box('gloss', [wide, high, 0.04], { colour: colours[0] }, 99);
  if (detail < 2) {
    const count = Math.max(1, Math.round(wide / (high * 1.5)));
    const step = wide / count;
    for (let index = 0; index < count; index++) {
      const left = -wide / 2 + step * (index + 0.1);
      board.add(
        'gloss',
        sheet(1, 1, (u, v) => [left + u * step * 0.42 + v * step * 0.38, (v - 0.5) * high, 0.0225]),
        { colour: colours[1] },
      );
    }
  }
  part.join(board, { at: [x, y, z], turn: [0, turn, 0] });
}

/** The edge of an open floor, as a course that runs round it with the outside on its right. */
export const edgeOf = ({
  halfWidth,
  halfDepth,
  corner,
}: {
  readonly halfWidth: number;
  readonly halfDepth: number;
  readonly corner: number;
}): { readonly corners: { x: number; z: number; radius: number }[] } => ({
  corners: [
    { x: -halfWidth, z: halfDepth, radius: corner },
    { x: halfWidth, z: halfDepth, radius: corner },
    { x: halfWidth, z: -halfDepth, radius: corner },
    { x: -halfWidth, z: -halfDepth, radius: corner },
  ],
});

/** The far-off look of any low fence: two rails and a few posts. */
export function farFence(
  part: Part,
  runs: readonly (readonly Flat[])[],
  high: number,
  colour: string,
  material: MaterialName = 'wood',
): void {
  for (const run of runs) {
    run.slice(1).forEach((end, index) => {
      const start = run[index] as Flat;
      const [dx, dz] = [end[0] - start[0], end[1] - start[1]];
      const long = Math.hypot(dx, dz);
      const middle: Point = [start[0] + dx / 2, 0, start[1] + dz / 2];
      for (const y of [high * 0.45, high * 0.9])
        part.box(
          material,
          [long, 0.09, 0.07],
          { at: [middle[0], y, middle[2]], turn: [0, Math.atan2(-dz, dx), 0], colour },
          99,
        );
      const posts = Math.max(1, Math.round(long / 3.5));
      for (let post = 0; post <= posts; post++)
        part.box(
          material,
          [0.1, high, 0.1],
          {
            at: [start[0] + (dx * post) / posts, high / 2, start[1] + (dz * post) / posts],
            colour,
          },
          99,
        );
    });
  }
}

/** Seven strokes make any digit, as on a real scoreboard. */
export function digit(
  part: Part,
  value: number,
  [x, y, z]: Point,
  high: number,
  colour: string,
  unlit: string | null = '#2a2f55',
  material: MaterialName = 'glow',
): void {
  const lit = [
    'abcdef',
    'bc',
    'abged',
    'abgcd',
    'fgbc',
    'afgcd',
    'afgedc',
    'abc',
    'abcdefg',
    'abcdfg',
  ][value] as string;
  const [w, h, t] = [high * 0.5, high / 2, high * 0.12];
  const strokes: Record<string, [number, number, boolean]> = {
    a: [0, h, true],
    g: [0, 0, true],
    d: [0, -h, true],
    f: [-w / 2, h / 2, false],
    b: [w / 2, h / 2, false],
    e: [-w / 2, -h / 2, false],
    c: [w / 2, -h / 2, false],
  };
  for (const [name, [dx, dy, flat]] of Object.entries(strokes)) {
    const isLit = lit.includes(name);
    if (!isLit && !unlit) continue;
    part.box(
      isLit ? material : 'matte',
      flat ? [w - t, t, 0.04] : [t, h - t, 0.04],
      { at: [x + dx, y + dy, z], colour: isLit ? colour : (unlit ?? colour) },
      99,
    );
  }
}

/** Some digits side by side, with their middle at `at`. */
export function digits(
  part: Part,
  text: string,
  [x, y, z]: Point,
  high: number,
  colour: string,
  material: MaterialName = 'glow',
): void {
  [...text].forEach((character, index) => {
    const across = (index - (text.length - 1) / 2) * high * 0.76;
    digit(part, Number(character), [x + across, y, z], high, colour, null, material);
  });
}
