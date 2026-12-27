import {
  BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from 'three';
import { Shape } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COASTER_STYLES } from '../../../src/simulation/coaster/styles.ts';
import type { CoasterStyleName } from '../../../src/simulation/coaster/styles.ts';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import { cutout, polygon, soft } from './buildings.ts';
import {
  PAINT,
  archway,
  bar,
  barrel,
  bulb,
  finial,
  lantern,
  planks,
  railings,
  rounded,
  sheet,
  tube,
} from './fairground.ts';
import { Part, pick } from './part.ts';
import type { Detail, Placing } from './part.ts';

/**
 * What every Coaster has in common: the running gear and seats of a car, and the platform of a
 * station. Each Coaster adds its own body, roof and decoration.
 *
 * Cars face -Z, with the top of the rails at a height of 0. The track at a station runs along -Z
 * from the origin, with the platform on its right.
 */

export type Point = readonly [number, number, number];
export type Flat = readonly [number, number];
type Paint = Placing['colour'];

/** Where the riders sit comes from the rules of the game, so the models always agree with it. */
const seatsOf = (style: CoasterStyleName) => COASTER_STYLES[style].seats;

export interface CarLook {
  readonly style: CoasterStyleName;
  readonly frame: string;
  readonly wheel: string;
  readonly seat: string;
  readonly padding: string;
  readonly bar: string;
  /** `lap` is a bar across the knees, and `shoulder` comes down over each rider's head. */
  readonly holds: 'lap' | 'shoulder';
  /** Half the width of the floor. */
  readonly floor: number;
}

/** The wheels, frame, floor, seats and safety bars of one car. */
export function runningGear(part: Part, look: CarLook, detail: Detail): void {
  const { style, frame, wheel, floor } = look;
  const { build, train } = COASTER_STYLES[style];
  const { gauge } = build;
  const half = train.carSpacing / 2 - 0.25;
  const size = Math.min(0.15, gauge * 0.28);
  part.box('metal', [floor * 2, 0.07, half * 2], { at: [0, 0.21, 0], colour: frame });
  for (const x of [-gauge, gauge]) {
    if (detail < 2)
      part.box('metal', [0.09, 0.1, half * 1.85], { at: [x, 0.13, 0], colour: frame });
    for (const z of [-half * 0.72, half * 0.72]) {
      part.add('metal', new CylinderGeometry(size, size, 0.09, pick(detail, 20, 10, 6)), {
        at: [x, size, z],
        turn: [0, 0, Math.PI / 2],
        colour: PAINT.steel,
      });
      if (detail === 2) continue;
      part.add('gloss', new TorusGeometry(size * 0.92, size * 0.2, 6, pick(detail, 20, 10, 6)), {
        at: [x, size, z],
        turn: [0, Math.PI / 2, 0],
        colour: wheel,
      });
      // The small wheels that grip the rail from the side and below.
      const out = x + Math.sign(x) * 0.12;
      part.add(
        'metal',
        new CylinderGeometry(size * 0.48, size * 0.48, 0.05, pick(detail, 12, 8, 4)),
        {
          at: [out, -0.06, z],
          colour: PAINT.iron,
        },
      );
      part.box('metal', [0.05, 0.24, 0.2], {
        at: [x + Math.sign(x) * 0.1, 0.05, z],
        colour: frame,
      });
    }
  }
  if (detail < 2) {
    bar(part, 'metal', [0, 0.15, half], [0, 0.15, half + 0.5], 0.04, PAINT.iron, detail);
  }
  for (const seat of seatsOf(style)) seatFor(part, look, seat, detail);
  if (look.holds === 'lap') lapBars(part, look, detail);
}

/** One seat, with its back and whatever holds the rider in. */
export function seatFor(
  part: Part,
  { seat, padding, holds, bar: colour }: CarLook,
  { x, y, z }: { readonly x: number; readonly y: number; readonly z: number },
  detail: Detail,
): void {
  const wide = Math.min(0.62, Math.abs(x) * 1.78);
  const isTall = holds === 'shoulder';
  part.add('gloss', rounded([wide, 0.13, 0.5], 0.05, detail), {
    at: [x, y - 0.06, z],
    colour: seat,
  });
  part.add('gloss', rounded([wide, isTall ? 1.02 : 0.62, 0.12], 0.05, detail), {
    at: [x, y + (isTall ? 0.46 : 0.28), z + 0.31 + (isTall ? 0.03 : 0)],
    turn: [-0.14, 0, 0],
    colour: seat,
  });
  if (detail < 2) {
    for (const step of isTall ? [0.14, 0.32, 0.5, 0.68] : [0.16, 0.3, 0.44]) {
      part.add('gloss', rounded([wide * 0.86, 0.13, 0.05], 0.025, detail), {
        at: [x, y + step, z + 0.25 + (step - 0.16) * 0.14],
        turn: [-0.14, 0, 0],
        colour: padding,
      });
    }
  }
  if (!isTall) return;
  for (const side of [-1, 1]) {
    // Wings beside the head, and a padded bar over each shoulder.
    if (detail < 2) {
      part.add('gloss', rounded([0.07, 0.34, 0.24], 0.03, detail), {
        at: [x + side * wide * 0.5, y + 0.76, z + 0.26],
        colour: seat,
      });
    }
    part.add(
      'gloss',
      tube(
        [
          [x + side * 0.17, y + 0.86, z + 0.36],
          [x + side * 0.18, y + 0.78, z + 0.12],
          [x + side * 0.18, y + 0.5, z - 0.12],
          [x + side * 0.1, y + 0.2, z - 0.2],
        ],
        pick(detail, 0.05, 0.05, 0.04),
        detail,
      ),
      { colour },
    );
  }
  bar(
    part,
    'metal',
    [x - 0.13, y + 0.21, z - 0.2],
    [x + 0.13, y + 0.21, z - 0.2],
    0.03,
    PAINT.steel,
    detail,
  );
}

function lapBars(part: Part, { style, bar: colour }: CarLook, detail: Detail): void {
  const seats = seatsOf(style);
  if (detail === 2) return;
  for (const z of new Set(seats.map((seat) => seat.z))) {
    const row = seats.filter((seat) => seat.z === z);
    const y = row[0]?.y ?? 0.5;
    const out = Math.max(...row.map(({ x }) => Math.abs(x))) + 0.3;
    part.add(
      'metal',
      tube(
        [
          [-out, y - 0.06, z - 0.02],
          [-out + 0.02, y + 0.2, z - 0.28],
          [0, y + 0.23, z - 0.31],
          [out - 0.02, y + 0.2, z - 0.28],
          [out, y - 0.06, z - 0.02],
        ],
        0.026,
        detail,
      ),
      { colour: PAINT.steel },
    );
    for (const { x } of row) {
      part.add(
        'gloss',
        new CylinderGeometry(0.045, 0.045, Math.abs(x) * 1.1, pick(detail, 12, 8, 4)),
        {
          at: [x, y + 0.225, z - 0.3],
          turn: [0, 0, Math.PI / 2],
          colour,
        },
      );
    }
  }
}

/** Two matching side panels. The edge runs from the front to the back: distance along, and height. */
export function sides(
  part: Part,
  {
    edge,
    bottom,
    half,
    material = 'gloss',
    colour,
    trim,
    trimMaterial = 'gold',
  }: {
    readonly edge: readonly Flat[];
    readonly bottom: readonly Flat[];
    /** Distance from the middle of the car to the outside of each panel. */
    readonly half: number;
    readonly material?: MaterialName;
    readonly colour: Paint;
    readonly trim?: string;
    readonly trimMaterial?: MaterialName;
  },
  detail: Detail,
): void {
  const outline = new Shape();
  const [first] = edge;
  if (!first) return;
  outline.moveTo(...first);
  outline.splineThru(edge.slice(1).map(([z, y]) => new Vector2(z, y)));
  for (const [z, y] of [...bottom].reverse()) outline.lineTo(z, y);
  outline.closePath();
  for (const side of [-1, 1]) {
    const panel = new ExtrudeGeometry(outline, {
      depth: 0.05,
      bevelEnabled: detail === 0,
      bevelSize: 0.015,
      bevelThickness: 0.015,
      bevelSegments: 2,
      curveSegments: pick(detail, 6, 3, 1),
    });
    part.add(material, panel, {
      at: [side * (half - 0.025) + 0.025, 0, 0],
      turn: [0, -Math.PI / 2, 0],
      ...(colour !== undefined && { colour }),
    });
    if (detail === 2 || trim === undefined) continue;
    const line = edge.map(([z, y]): Point => [side * (half - 0.025), y + 0.01, z]);
    part.add(trimMaterial, tube(line, 0.03, detail), { colour: trim });
  }
}

/** One cross-section of a smooth body: where it is, half its width, and its lowest and highest. */
export type Section = readonly [z: number, half: number, low: number, high: number];

/**
 * A smooth closed body, such as the nose of a sleek train. `square` is 2 for an oval section, and
 * more for one with flatter sides.
 */
export function cowl(
  sections: readonly Section[],
  detail: Detail,
  square = 2.6,
  { from = 0, to = 1 }: { readonly from?: number; readonly to?: number } = {},
): BufferGeometry {
  const along = (sections.length - 1) * pick(detail, 6, 3, 1);
  const smooth = (index: number, share: number, field: 0 | 1 | 2 | 3): number => {
    const at = (i: number) =>
      (sections[Math.min(sections.length - 1, Math.max(0, i))] as Section)[field];
    const [a, b, c, d] = [at(index - 1), at(index), at(index + 1), at(index + 2)];
    const [t, u] = [share, share * share];
    return (
      b + ((c - a) * t + (2 * a - 5 * b + 4 * c - d) * u + (3 * b - a - 3 * c + d) * u * t) / 2
    );
  };
  const isForwards = (sections[0]?.[0] ?? 0) > (sections[sections.length - 1]?.[0] ?? 0);
  const across = pick(detail, 28, 14, 8);
  /** A point on the body: `u` round it, `v` along it, and `reach` from its middle to its skin. */
  const point = (u: number, v: number, inset: number, reach = 1): Point => {
    const place = v * (sections.length - 1);
    const index = Math.min(sections.length - 2, Math.floor(place));
    const share = place - index;
    const angle = (from + (to - from) * u) * Math.PI * 2;
    const bend = (value: number) => Math.sign(value) * Math.abs(value) ** (2 / square);
    const half = Math.max(0, smooth(index, share, 1) - inset);
    const [low, high] = [smooth(index, share, 2) + inset, smooth(index, share, 3) - inset];
    return [
      bend(Math.cos(angle)) * half * reach,
      (low + high) / 2 + ((bend(Math.sin(angle)) * Math.max(0, high - low)) / 2) * reach,
      smooth(index, share, 0),
    ];
  };
  const skins = [sheet(across, along, (u, v) => point(u, v, 0), isForwards)];
  if (to - from >= 1) {
    // A whole body is solid, so a flat face closes each end that does not come to a point.
    for (const end of [0, 1]) {
      const width = (sections[end * (sections.length - 1)] as Section)[1];
      if (width < 0.05) continue;
      skins.push(sheet(across, 1, (u, v) => point(u, end, 0, v), (end === 1) !== isForwards));
    }
  } else if (detail < 2) {
    // Riders can see the inside of a body that is open at the top.
    skins.push(sheet(across, along, (u, v) => point(u, v, 0.03), !isForwards));
  }
  return mergeGeometries(skins);
}

/** Headlights, one on each side. */
export function headlights(part: Part, [x, y, z]: Point, radius: number, detail: Detail): void {
  for (const side of [-1, 1]) {
    part.add(
      'metal',
      new CylinderGeometry(radius * 1.3, radius, radius * 1.4, pick(detail, 16, 9, 5)),
      {
        at: [side * x, y, z + radius * 0.6],
        turn: [-Math.PI / 2, 0, 0],
        colour: PAINT.steel,
      },
    );
    part.add('bulb', new SphereGeometry(radius, pick(detail, 14, 8, 5), pick(detail, 9, 5, 4)), {
      at: [side * x, y, z - radius * 0.1],
      size: [1, 1, 0.5],
      colour: PAINT.bulb,
    });
  }
}

// ---------------------------------------------------------------------------------------------
// Stations

export const LENGTH = 18;
/** The platform is level with the floor of the train. */
export const TOP = 1.25;
export const [LEFT, RIGHT] = [-1.42, 4.42];
export const MIDDLE = (LEFT + RIGHT) / 2;
/** Nothing may hang lower than this over the train, where riders hold their arms up. */
export const EAVES = 3.95;
/** Middles of the ways in and out. */
export const DOORS = [-4.5, -13.5] as const;

export interface PlatformLook {
  readonly ground: string;
  /** Boards, or a smooth floor in slabs. */
  readonly floor: 'boards' | 'slabs';
  readonly deck: string;
  readonly skirt: string;
  readonly skirtMaterial?: MaterialName;
  readonly line: string;
  readonly step: string;
  readonly desk: string;
}

/** The platform, with steps, fences, arches over the ways in and out, and the operator's desk. */
export function platform(part: Part, look: PlatformLook, detail: Detail): void {
  const { ground, floor, deck, skirt, skirtMaterial = 'wood', line, step, desk } = look;
  part.box('matte', [6, 0.14, LENGTH], { at: [1.5, 0.05, -LENGTH / 2], colour: ground }, 1.5);
  const lay = (x: number, z: number, wide: number, long: number) => {
    if (floor === 'boards') {
      planks(part, [x, TOP, z], [wide, long], deck, detail);
      return;
    }
    const rows = pick(
      detail,
      Math.max(1, Math.round(long / 1.5)),
      Math.max(1, Math.round(long / 3)),
      1,
    );
    for (let row = 0; row < rows; row++) {
      part.box('matte', [wide - 0.015, 0.08, long / rows - (detail === 0 ? 0.02 : 0)], {
        at: [x, TOP - 0.04, z + long * ((row + 0.5) / rows - 0.5)],
        colour: deck,
        vary: 0.05,
      });
    }
  };
  lay(2.2, -LENGTH / 2, 2, LENGTH - 0.1);
  const [first, last] = DOORS;
  const runs: Flat[] = [
    [-0.05, first + 0.85],
    [first - 0.85, last + 0.85],
    [last - 0.85, -LENGTH + 0.05],
  ];
  for (const [from, to] of runs) {
    lay(3.8, (from + to) / 2, 1.2, from - to);
    railings(
      part,
      [
        [
          [4.36, TOP, from - 0.05],
          [4.36, TOP, to + 0.05],
        ],
      ],
      detail,
    );
  }
  for (const z of DOORS) {
    for (let index = 0; index < 6; index++) {
      const height = (TOP * (index + 1)) / 6;
      part.box(floor === 'boards' ? 'wood' : 'matte', [0.24, detail === 0 ? 0.07 : height, 1.6], {
        at: [4.4 - index * 0.2, detail === 0 ? height - 0.035 : height / 2, z],
        colour: step,
        vary: 0.08,
      });
    }
    for (const side of [-0.84, 0.84]) {
      railings(
        part,
        [
          [
            [4.4, 0.05, z + side],
            [3.2, TOP, z + side],
          ],
        ],
        detail,
      );
    }
  }
  // The edge facing the train, with a painted line to stand behind.
  for (const x of [1.22, 4.44]) {
    part.box(
      skirtMaterial,
      [0.08, TOP - 0.1, LENGTH - 0.1],
      { at: [x, TOP / 2 - (x > 2 ? 0.05 : 0), -LENGTH / 2], colour: skirt },
      1.2,
    );
  }
  part.box('gloss', [0.1, 0.015, LENGTH - 0.2], {
    at: [1.42, TOP + 0.005, -LENGTH / 2],
    colour: line,
  });
  DOORS.forEach((z, index) => {
    const gate = new Part();
    archway(gate, [0, 0, 0], index === 0, detail);
    part.join(gate, { at: [4.48, 0, z], turn: [0, Math.PI / 2, 0] });
  });
  if (detail === 2) return;
  part.add('gloss', rounded([0.5, 1, 0.8], 0.05, detail), {
    at: [3.5, TOP + 0.5, -9],
    colour: desk,
  });
  part.add('metal', rounded([0.48, 0.06, 0.74], 0.02, detail), {
    at: [3.48, TOP + 1.03, -9],
    turn: [0, 0, 0.2],
    colour: PAINT.steel,
  });
  [PAINT.red, PAINT.yellow, PAINT.green].forEach((colour, index) => {
    part.add('gloss', rounded([0.09, 0.06, 0.09], 0.02, detail), {
      at: [3.42, TOP + 1.07, -9.2 + index * 0.2],
      colour,
    });
  });
}

export interface RoofLook {
  /** The line of the roof from its left edge to its right, seen from the front. */
  readonly line: readonly Flat[];
  readonly material: MaterialName;
  readonly colour: string;
  /** Colours for boards in turn, in place of the one colour. */
  readonly stripes?: readonly string[];
  /** Width of a board or tile along the station, and how many go up each metre of slope. */
  readonly tile: number;
  readonly rows: number;
  readonly vary?: number;
  readonly from?: number;
  readonly to?: number;
}

/** A roof the length of the station, with a cross-section of any shape. */
export function roof(part: Part, look: RoofLook, detail: Detail): void {
  const { line, material, colour, stripes, tile, rows, vary = 0.14 } = look;
  const { from = 0.12, to = -LENGTH - 0.12 } = look;
  const long = from - to;
  line.slice(1).forEach(([x1, y1], index) => {
    const [x0, y0] = line[index] as Flat;
    const wide = Math.hypot(x1 - x0, y1 - y0);
    const slope = Math.atan2(y1 - y0, x1 - x0);
    const courses = Math.max(
      1,
      pick(detail, Math.round(wide * rows), Math.round(wide * rows * 0.5), 1),
    );
    const across = stripes
      ? Math.round(long / tile)
      : pick(detail, Math.round(long / tile), Math.round(long / tile / 2.5), 1);
    // The lower edge of each course lies over the one below it.
    const lap = detail === 0 && courses > 1 ? 0.035 * Math.sign(slope || 1) : 0;
    for (let row = 0; row < courses; row++) {
      const share = (row + 0.5) / courses;
      for (let column = 0; column < across; column++) {
        part.box(
          material,
          [
            wide / courses + (courses > 1 ? 0.06 : 0),
            0.05,
            long / across - (detail === 0 ? 0.012 : 0),
          ],
          {
            at: [
              x0 + (x1 - x0) * share,
              y0 + (y1 - y0) * share,
              from - (column + 0.5) * (long / across),
            ],
            turn: [0, 0, slope - lap],
            colour: stripes?.[column % stripes.length] ?? colour,
            vary: stripes ? 0.03 : vary,
          },
          4,
        );
      }
    }
  });
}

/** Fills the end of a roof, from its edges up to its line. */
export function gable(
  part: Part,
  line: readonly Flat[],
  z: number,
  material: MaterialName,
  colour: Paint,
  detail: Detail,
  thick = 0.08,
): void {
  const [first, last] = [line[0] as Flat, line[line.length - 1] as Flat];
  const low = Math.min(first[1], last[1]);
  const shape = polygon(
    [[last[0], low], ...[...line].reverse(), [first[0], low]].filter((point, index, list) => {
      const [x, y] = point as Flat;
      const before = list[index - 1] as Flat | undefined;
      return !before || before[0] !== x || before[1] !== y;
    }) as Flat[],
  );
  part.add(material, cutout(shape, thick, detail), {
    at: [0, 0, z - thick / 2],
    ...(colour !== undefined && { colour }),
  });
}

/** Lights along the line of a roof, at one end of the station. */
export function trimEnd(
  part: Part,
  line: readonly Flat[],
  z: number,
  colour: string,
  { lights = true, width = 0.09 }: { readonly lights?: boolean; readonly width?: number },
  detail: Detail,
): void {
  line.slice(1).forEach(([x1, y1], index) => {
    const [x0, y0] = line[index] as Flat;
    bar(part, 'gloss', [x0, y0 + 0.03, z], [x1, y1 + 0.03, z], width, colour, detail);
    if (!lights || detail === 2) return;
    const count = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 0.38));
    for (let light = 0; light < count; light++) {
      const share = (light + 0.5) / count;
      const out = z + Math.sign(z + LENGTH / 2) * (width + 0.02);
      bulb(part, [x0 + (x1 - x0) * share, y0 + (y1 - y0) * share + 0.05, out], 0.045, detail);
    }
  });
}

/** Where the posts of a station stand, from one end to the other. */
export const bays = (count = 6): number[] =>
  Array.from({ length: count + 1 }, (_, index) => -0.25 - (index * (LENGTH - 0.5)) / count);
export const POST_X = [LEFT, RIGHT - 0.1] as const;

/** Lamps down the middle of the platform. */
export function lamps(part: Part, y: number, detail: Detail, count = 6): void {
  if (detail === 2) return;
  for (let index = 0; index < count; index++) {
    const z = -((index + 0.5) * LENGTH) / count;
    lantern(part, [2.5, y, z], 0.42, detail);
    bar(part, 'metal', [2.5, y + 0.24, z], [2.5, y + 0.5, z], 0.02, PAINT.iron, detail);
  }
}

/** Things to look at while waiting, in the corners where nobody walks. */
export function barrels(part: Part, detail: Detail): void {
  if (detail === 2) return;
  barrel(part, [3.7, TOP, -7.4], 0.9, detail);
  barrel(part, [3.9, TOP, -16.8], 0.9, detail);
}

/** A sign standing over the front of a roof, seen from both sides. */
export function crest(part: Part, build: (part: Part) => void, at: Point, size = 1): void {
  const sign = new Part();
  build(sign);
  part.join(sign, { at, size });
}

/** A star, with its first point at the top. */
export const star = (points: number, outer: number, inner: number): Shape =>
  polygon(
    Array.from({ length: points * 2 }, (_, index): Flat => {
      const angle = (index / (points * 2)) * Math.PI * 2 + Math.PI / 2;
      const radius = index % 2 === 0 ? outer : inner;
      return [Math.cos(angle) * radius, Math.sin(angle) * radius];
    }),
  );

/** A crystal with six sides and a point, growing up from its base. */
export function crystal(
  part: Part,
  at: Point,
  turn: Point,
  tall: number,
  radius: number,
  colour: string,
  material: MaterialName = 'glow',
): void {
  const sides = 6;
  const positions: number[] = [];
  const point = (side: number, r: number, y: number): number[] => {
    const angle = (side / sides) * Math.PI * 2;
    return [Math.cos(angle) * r, y, Math.sin(angle) * r];
  };
  for (let side = 0; side < sides; side++) {
    const [a, b] = [point(side, radius * 0.72, 0), point(side + 1, radius * 0.72, 0)];
    const [c, d] = [point(side, radius, tall * 0.72), point(side + 1, radius, tall * 0.72)];
    positions.push(...a, ...c, ...b, ...b, ...c, ...d, ...c, 0, tall, 0, ...d);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  part.add(material, geometry, { at, turn, colour, vary: 0.12 });
}

/** A softened box, for the many small things that need one. */
export function block(
  part: Part,
  material: MaterialName,
  size: Point,
  at: Point,
  colour: string,
  detail: Detail,
  turn: Point = [0, 0, 0],
): void {
  part.add(material, soft(size, Math.min(0.04, Math.min(...size) * 0.3), detail), {
    at,
    turn,
    colour,
    vary: 0.05,
  });
}

/** Gold knobs on both ends of a ridge. */
export function finials(part: Part, x: number, y: number, size: number, detail: Detail): void {
  for (const z of [0, -LENGTH]) finial(part, [x, y, z], size, detail);
}

/** Gives every face of a shape its own flat shading, as on broken rock. */
export function faceted(shape: BufferGeometry): BufferGeometry {
  const flat = shape.index ? shape.toNonIndexed() : shape.clone();
  flat.deleteAttribute('normal');
  flat.computeVertexNormals();
  return flat;
}
