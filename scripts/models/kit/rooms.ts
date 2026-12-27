import { readFileSync } from 'node:fs';
import {
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Shape,
} from 'three';
import type {
  DefinitionFor,
  EngineName,
  RideDefinition,
} from '../../../src/simulation/content/schema.ts';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import { lineThrough } from '../../../src/simulation/rides/line.ts';
import { PAINT, bar, rounded, sheet } from './fairground.ts';
import { cutout, soft, tiles } from './buildings.ts';
import { Part, pick } from './part.ts';
import type { Detail } from './part.ts';

/** Shapes for Rides that are buildings: walls with doorways, roofs, rooms, and light inside them. */

type Point = readonly [number, number, number];
type Flat = readonly [number, number];
type Paint = string | ((x: number, y: number, z: number) => string);

/** A Ride's own definition, so that its walls and floors are never out of step with its model. */
export function definitionFor<E extends EngineName>(id: string, engine: E): DefinitionFor<E> {
  const path = new URL(`../../../src/simulation/content/rides/${id}.json`, import.meta.url);
  const definition = JSON.parse(readFileSync(path, 'utf8')) as RideDefinition;
  if (definition.engine !== engine) throw new Error(`${id} has another engine`);
  return definition as DefinitionFor<E>;
}

export interface Hole {
  readonly from: Flat;
  readonly to: Flat;
}

/** An upright sheet facing +Z, from low to high corner, with rectangular holes in it. */
export function pierced(
  [left, low]: Flat,
  [right, high]: Flat,
  holes: readonly Hole[],
  cell: number,
): BufferGeometry {
  const lines = (from: number, to: number, stops: readonly number[]) => {
    const edges = [from, ...stops.filter((stop) => stop > from && stop < to), to];
    const sorted = [...new Set(edges)].sort((a, b) => a - b);
    return sorted.flatMap((edge, index) => {
      const next = sorted[index + 1];
      if (next === undefined) return [edge];
      const pieces = Math.max(1, Math.round((next - edge) / cell));
      return Array.from({ length: pieces }, (_, at) => edge + ((next - edge) * at) / pieces);
    });
  };
  const across = lines(
    left,
    right,
    holes.flatMap(({ from, to }) => [from[0], to[0]]),
  );
  const up = lines(
    low,
    high,
    holes.flatMap(({ from, to }) => [from[1], to[1]]),
  );
  const positions = up.flatMap((y) => across.flatMap((x) => [x, y, 0]));
  const indices: number[] = [];
  for (let row = 0; row < up.length - 1; row++) {
    for (let column = 0; column < across.length - 1; column++) {
      const x = ((across[column] as number) + (across[column + 1] as number)) / 2;
      const y = ((up[row] as number) + (up[row + 1] as number)) / 2;
      const isOpen = holes.some(
        ({ from, to }) => x > from[0] && x < to[0] && y > from[1] && y < to[1],
      );
      if (isOpen) continue;
      const a = row * across.length + column;
      const c = a + across.length;
      indices.push(a, a + 1, c, c, a + 1, c + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export type Side = 'front' | 'back' | 'left' | 'right';
/** Ways out through one side of a room: where its middle is along that side, and its size. */
export interface Doorway {
  readonly side: Side;
  readonly at: number;
  readonly width: number;
  readonly top: number;
  readonly bottom?: number;
}

export interface Surfaces {
  readonly floor?: { readonly material: MaterialName; readonly colour: Paint };
  readonly ceiling?: { readonly material: MaterialName; readonly colour: Paint };
  readonly walls?: { readonly material: MaterialName; readonly colour: Paint };
}

/** The inside of a box: a room, seen only by somebody who is in it. */
export function room(
  part: Part,
  from: Point,
  to: Point,
  surfaces: Surfaces,
  doorways: readonly Doorway[],
  cell: number,
): void {
  const [wide, high, deep] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const [x, z] = [(from[0] + to[0]) / 2, (from[2] + to[2]) / 2];
  const flat = (up: boolean) =>
    pierced([-wide / 2, -deep / 2], [wide / 2, deep / 2], [], cell).rotateX(
      up ? -Math.PI / 2 : Math.PI / 2,
    );
  if (surfaces.floor) {
    part.add(surfaces.floor.material, flat(true), {
      at: [x, from[1], z],
      colour: surfaces.floor.colour,
    });
  }
  if (surfaces.ceiling) {
    part.add(surfaces.ceiling.material, flat(false), {
      at: [x, to[1], z],
      colour: surfaces.ceiling.colour,
    });
  }
  if (!surfaces.walls) return;
  const { material, colour } = surfaces.walls;
  const sides: readonly [Side, number, Point, number][] = [
    ['back', 0, [x, 0, from[2]], wide],
    ['front', Math.PI, [x, 0, to[2]], wide],
    ['left', Math.PI / 2, [from[0], 0, z], deep],
    ['right', -Math.PI / 2, [to[0], 0, z], deep],
  ];
  for (const [side, turn, at, long] of sides) {
    // Each side is made facing +Z and then turned, so places along it may run the other way.
    const along = { back: 1, front: -1, left: -1, right: 1 }[side];
    const middle = side === 'back' || side === 'front' ? x : z;
    const holes = doorways
      .filter((doorway) => doorway.side === side)
      .map(({ at: place, width, top, bottom = from[1] }): Hole => {
        const centre = (place - middle) * along;
        return { from: [centre - width / 2, bottom], to: [centre + width / 2, top] };
      });
    part.add(
      material,
      pierced([-long / 2, from[1]], [long / 2, to[1]], holes, Math.min(cell, high)),
      { at, turn: [0, turn, 0], colour },
    );
  }
}

/** Walls written as lines, as in a Ride's definition, each a solid block. */
export function partitions(
  part: Part,
  {
    wall,
    walls,
  }: {
    readonly wall: { readonly thick: number; readonly height: number };
    readonly walls: readonly {
      readonly from: Flat;
      readonly to: Flat;
      readonly thick?: number | undefined;
      readonly bottom?: number | undefined;
      readonly top?: number | undefined;
    }[];
  },
  material: MaterialName,
  colour: Paint,
  cell: number,
): void {
  for (const { from, to, thick = wall.thick, bottom = 0, top = bottom + wall.height } of walls) {
    part.box(
      material,
      [Math.abs(to[0] - from[0]) + thick, top - bottom, Math.abs(to[1] - from[1]) + thick],
      { at: [(from[0] + to[0]) / 2, (bottom + top) / 2, (from[1] + to[1]) / 2], colour },
      cell,
    );
  }
}

/** A lamp whose light is painted on to whatever is near it. */
export interface Lamp {
  readonly at: Point;
  readonly colour: string;
  /** How far it reaches, in metres, and how bright it is close by. */
  readonly reach: number;
  readonly power?: number;
}

const WHITE = new Color('#ffffff');
const SHINES: readonly string[] = ['bulb', 'glow', 'mirror'];

/**
 * Paints lamplight on to a room, or on to something in it. The game has one sun and no other real
 * lights, so the light in a dark building is part of its paint, and costs nothing to draw.
 */
export function lightUp(
  part: Part,
  lamps: readonly Lamp[],
  ambient: string,
  /** Where the part stands, for a part that is made round its own middle. */
  [ox, oy, oz]: Point = [0, 0, 0],
): Part {
  const base = new Color(ambient);
  const paints = lamps.map(({ colour, power = 1 }) =>
    // A little white in every lamp, so that nothing is left wholly black by a strong colour.
    new Color(colour).lerp(WHITE, 0.2).multiplyScalar(power * 1.7),
  );
  for (const [material, shapes] of part.shapes) {
    if (SHINES.includes(material)) continue;
    for (const shape of shapes) {
      const [position, normal, colour] = ['position', 'normal', 'color'].map((name) =>
        shape.getAttribute(name),
      ) as [Float32BufferAttribute, Float32BufferAttribute, Float32BufferAttribute];
      for (let index = 0; index < position.count; index++) {
        const [x, y, z] = [position.getX(index), position.getY(index), position.getZ(index)];
        let [r, g, b] = [base.r, base.g, base.b];
        lamps.forEach(({ at, reach }, lamp) => {
          const [dx, dy, dz] = [at[0] - x - ox, at[1] - y - oy, at[2] - z - oz];
          const away = Math.hypot(dx, dy, dz);
          if (away >= reach) return;
          const facing =
            (dx * normal.getX(index) + dy * normal.getY(index) + dz * normal.getZ(index)) /
            Math.max(away, 0.05);
          // Light creeps a little way round corners, as it does in a small room.
          const strength = (1 - (away / reach) ** 2) ** 2 * Math.max(0, (facing + 0.35) / 1.35);
          const paint = paints[lamp] as Color;
          r += paint.r * strength;
          g += paint.g * strength;
          b += paint.b * strength;
        });
        colour.setXYZ(
          index,
          colour.getX(index) * r,
          colour.getY(index) * g,
          colour.getZ(index) * b,
        );
      }
    }
  }
  return part;
}

/** Black walls just behind the outside of a building, so that an open door shows only the dark. */
export function darkness(part: Part, from: Point, to: Point, isCeilingLeftOut = false): void {
  const black = { material: 'matte', colour: '#040405' } as const;
  room(
    part,
    from,
    to,
    { floor: black, walls: black, ...(!isCeilingLeftOut && { ceiling: black }) },
    [{ side: 'front', at: (from[0] + to[0]) / 2, width: to[0] - from[0], top: to[1] }],
    9,
  );
}

export interface Roofing {
  readonly from: Flat;
  readonly to: Flat;
  readonly eave: number;
  readonly ridge: number;
  /** Which way the ridge runs. */
  readonly along: 'x' | 'z';
  /** How far the ridge stops short of each end. 0 leaves an upright gable. */
  readonly hip?: number;
  readonly rows: number;
  readonly tile: number;
  readonly colour: string;
  readonly material?: MaterialName;
  readonly round?: boolean;
}

/** A tiled roof over a rectangle, with two or four sides. */
export function roof(part: Part, roofing: Roofing, detail: Detail): void {
  const {
    from,
    to,
    eave,
    ridge,
    along,
    hip = 0,
    colour,
    material = 'gloss',
    round = false,
  } = roofing;
  const [x0, z0, x1, z1] = [from[0], from[1], to[0], to[1]];
  const common = { rows: roofing.rows, tile: roofing.tile, material, colour, round };
  const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const [a, b]: [Point, Point] =
    along === 'x'
      ? [
          [x0 + hip, ridge, mz],
          [x1 - hip, ridge, mz],
        ]
      : [
          [mx, ridge, z1 - hip],
          [mx, ridge, z0 + hip],
        ];
  const [frontLeft, frontRight, backRight, backLeft]: Point[] = [
    [x0, eave, z1],
    [x1, eave, z1],
    [x1, eave, z0],
    [x0, eave, z0],
  ] as Point[] as [Point, Point, Point, Point];
  const slope = (left: Point | undefined, right: Point | undefined, p: Point, q: Point) => {
    if (left && right) tiles(part, { eave: [left, right], ridge: [p, q], ...common }, detail);
  };
  if (along === 'x') {
    slope(frontLeft, frontRight, a, b);
    slope(backRight, backLeft, b, a);
    if (hip) {
      slope(frontRight, backRight, b, b);
      slope(backLeft, frontLeft, a, a);
    }
  } else {
    slope(frontRight, backRight, a, b);
    slope(backLeft, frontLeft, b, a);
    if (hip) {
      slope(frontLeft, frontRight, a, a);
      slope(backRight, backLeft, b, b);
    }
  }
  if (detail === 2) return;
  bar(part, material, a, b, 0.09, colour, detail);
}

/** The upright triangle under the end of a roof, facing +Z. */
export function gable(
  part: Part,
  [x, y, z]: Point,
  wide: number,
  high: number,
  material: MaterialName,
  colour: string,
  turn = 0,
): void {
  const shape = new Shape();
  shape.moveTo(-wide / 2, 0);
  shape.lineTo(wide / 2, 0);
  shape.lineTo(0, high);
  part.add(material, cutout(shape, 0.12, 0, 1), { at: [x, y, z], turn: [0, turn, 0], colour });
}

export interface Glazing {
  readonly frame: string;
  readonly glass?: string;
  readonly material?: MaterialName;
  readonly arched?: boolean;
  /** Panes across and up. */
  readonly panes?: Flat;
  readonly sill?: string;
}

/** A window on a wall that faces +Z. `at` is the middle of its foot, on the face of the wall. */
export function windowOn(
  part: Part,
  [x, y, z]: Point,
  [wide, high]: Flat,
  { frame, glass = PAINT.bulb, material = 'bulb', arched = false, panes = [2, 3], sill }: Glazing,
  detail: Detail,
  turn = 0,
): void {
  const pane = new Part();
  const outline = (grow: number): Shape => {
    const [half, tall] = [wide / 2 + grow, high + (arched ? 0 : grow)];
    const shape = new Shape();
    shape.moveTo(-half, -grow);
    shape.lineTo(half, -grow);
    if (arched) {
      shape.lineTo(half, tall - wide / 2);
      shape.absarc(0, tall - wide / 2, half, 0, Math.PI, false);
    } else {
      shape.lineTo(half, tall);
      shape.lineTo(-half, tall);
    }
    return shape;
  };
  const curve = pick(detail, 8, 4, 2);
  pane.add('gloss', cutout(outline(0.09), 0.07, detail, curve), { colour: frame });
  pane.add(material, cutout(outline(0), 0.03, detail, curve), { at: [0, 0, 0.055], colour: glass });
  if (detail < 2) {
    for (let index = 1; index < panes[0]; index++) {
      pane.box('gloss', [0.05, high - (arched ? 0.04 : 0), 0.05], {
        at: [(index / panes[0] - 0.5) * wide, high / 2, 0.08],
        colour: frame,
      });
    }
    for (let index = 1; index < panes[1]; index++) {
      pane.box('gloss', [wide, 0.05, 0.05], {
        at: [0, (index / panes[1]) * high, 0.081],
        colour: frame,
      });
    }
    pane.add('gloss', soft([wide + 0.36, 0.1, 0.22], 0.03, detail), {
      at: [0, -0.13, 0.1],
      colour: sill ?? frame,
    });
  }
  part.join(pane, { at: [x, y, z], turn: [0, turn, 0] });
}

/** Curtains gathered in folds. `at` gives the place across it and down it, each from 0 to 1. */
export const drape = (
  wide: number,
  high: number,
  folds: number,
  depth: number,
  detail: Detail,
  /** How far the foot is pulled in towards the left, from 0 to 1. */
  tied = 0,
): BufferGeometry =>
  sheet(folds * pick(detail, 8, 4, 2), pick(detail, 8, 4, 1), (u, v) => {
    const pull = 1 - tied * Math.sin(Math.min(1, v * 1.15) * Math.PI * 0.5) ** 2;
    return [
      (u - 0.5) * wide * pull - (wide * (1 - pull)) / 2,
      high * (1 - v),
      Math.sin(u * folds * Math.PI * 2) * depth * (0.7 + 0.3 * v) * (0.4 + 0.6 * pull),
    ];
  });

/** A round tower with a pointed roof. */
export function turret(
  part: Part,
  [x, y, z]: Point,
  {
    radius,
    high,
    peak,
    colour,
    roofColour,
    sides = 12,
  }: {
    readonly radius: number;
    readonly high: number;
    readonly peak: number;
    readonly colour: string;
    readonly roofColour: string;
    readonly sides?: number;
  },
  detail: Detail,
): void {
  const round = pick(detail, sides, sides, 6);
  part.add(
    'matte',
    new CylinderGeometry(radius, radius, high, round, pick(detail, 4, 2, 1), true),
    {
      at: [x, y + high / 2, z],
      colour,
    },
  );
  const cone = (at: number, wide: number, tall: number) =>
    part.add('gloss', new ConeGeometry(wide, tall, round, pick(detail, 5, 2, 1), true), {
      at: [x, at + tall / 2, z],
      colour: roofColour,
    });
  cone(y + high - 0.05, radius * 1.28, peak);
  if (detail === 2) return;
  part.add('gloss', new CylinderGeometry(radius * 1.3, radius * 1.08, 0.24, round), {
    at: [x, y + high - 0.1, z],
    colour: roofColour,
  });
  // Rings of slates, which break up the cone.
  for (let ring = 1; ring < pick(detail, 9, 5, 0); ring++) {
    const share = ring / pick(detail, 9, 5, 1);
    const wide = radius * 1.28 * (1 - share) + 0.035;
    part.add('gloss', new CylinderGeometry(wide - 0.03, wide + 0.02, 0.05, round, 1, true), {
      at: [x, y + high - 0.05 + peak * share, z],
      colour: roofColour,
      vary: 0.15,
    });
  }
}

/** A painted board that holds lettering, with a gold edge. */
export function board(
  part: Part,
  [x, y, z]: Point,
  [wide, high]: Flat,
  colour: string,
  detail: Detail,
  words?: Part,
): void {
  part.add('gold', rounded([wide + 0.14, high + 0.14, 0.1], 0.05, detail), {
    at: [x, y, z],
    colour: PAINT.gold,
  });
  part.add('gloss', rounded([wide, high, 0.14], 0.05, detail), { at: [x, y, z + 0.02], colour });
  if (!words) return;
  const heights = [...words.shapes.values()].flat().flatMap((shape) => {
    shape.computeBoundingBox();
    return shape.boundingBox ? [shape.boundingBox.min.y, shape.boundingBox.max.y] : [];
  });
  if (heights.length === 0) return;
  part.join(words, { at: [x, y - (Math.min(...heights) + Math.max(...heights)) / 2, z + 0.09] });
}

/** Two rails along the track of a dark ride, wherever `isHere` says that this part has them. */
export function rails(
  part: Part,
  { track, bend, rail }: DefinitionFor<'dark-ride'>['motion'],
  detail: Detail,
  isHere: (x: number, z: number) => boolean,
  colours: { readonly rail: string; readonly bed: string } = { rail: PAINT.steel, bed: '#2b2622' },
): void {
  const line = lineThrough(
    track.map(([x, z]) => ({ x, y: 0, z })),
    bend,
    true,
  );
  const step = pick(detail, 0.25, 0.5, 1.4);
  const count = Math.round(line.length / step);
  const strip = (
    across: number,
    half: number,
    low: number,
    high: number,
    material: MaterialName,
    colour: string,
  ) => {
    let run: Point[][] = [];
    const flush = () => {
      if (run.length > 1) {
        const rows = run;
        const face = (a: number, b: number) =>
          part.add(
            material,
            sheet(1, rows.length - 1, (u, v) => {
              const row = rows[Math.round(v * (rows.length - 1))] as Point[];
              return row[u < 0.5 ? a : b] as Point;
            }),
            { colour },
          );
        face(0, 1);
        face(1, 2);
        face(2, 3);
      }
      run = [];
    };
    for (let index = 0; index <= count; index++) {
      const { position, forward } = line.at((index / count) * line.length);
      if (!isHere(position.x, position.z)) {
        flush();
        continue;
      }
      const place = (out: number, y: number): Point => [
        position.x - forward.z * out,
        y,
        position.z + forward.x * out,
      ];
      run.push([
        place(across + half, low),
        place(across + half, high),
        place(across - half, high),
        place(across - half, low),
      ]);
    }
    flush();
  };
  strip(0, 0.62, 0, rail * 0.45, 'matte', colours.bed);
  if (detail === 2) return;
  for (const side of [-0.38, 0.38]) strip(side, 0.035, rail * 0.45, rail, 'metal', colours.rail);
}

/** Upright strips along a wall, for panelling, wallpaper or bamboo. */
export function strips(
  part: Part,
  from: Flat,
  to: Flat,
  [low, high]: Flat,
  {
    every,
    wide,
    deep = 0.02,
    colour,
    material = 'matte',
    side = 1,
  }: {
    readonly every: number;
    readonly wide: number;
    readonly deep?: number;
    readonly colour: Paint;
    readonly material?: MaterialName;
    /** Which side of the line they stand on. */
    readonly side?: 1 | -1;
  },
): void {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const count = Math.max(1, Math.round(long / every));
  const [ax, az] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
  for (let index = 0; index < count; index++) {
    const along = ((index + 0.5) / count) * long;
    part.box(
      material,
      [wide, high - low, deep],
      {
        at: [
          from[0] + ax * along - (az * deep * side) / 2,
          (low + high) / 2,
          from[1] + az * along + (ax * deep * side) / 2,
        ],
        turn: [0, Math.atan2(-az, ax), 0],
        colour,
        vary: 0.08,
      },
      0.9,
    );
  }
}

/** A long moulding, such as a skirting board, along one side of a wall. */
export function moulding(
  part: Part,
  from: Flat,
  to: Flat,
  y: number,
  [high, deep]: Flat,
  colour: Paint,
  material: MaterialName = 'gloss',
): void {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  part.box(
    material,
    [long, high, deep],
    {
      at: [(from[0] + to[0]) / 2, y, (from[1] + to[1]) / 2],
      turn: [0, Math.atan2(from[1] - to[1], to[0] - from[0]), 0],
      colour,
    },
    0.6,
  );
}

/** Iron palings along some lines, each a run of points on the ground. */
export function palings(
  part: Part,
  runs: readonly (readonly Flat[])[],
  {
    colour,
    tip,
    high = 1.05,
    every = 0.22,
  }: {
    readonly colour: string;
    readonly tip: string;
    readonly high?: number;
    readonly every?: number;
  },
  detail: Detail,
): void {
  for (const run of runs) {
    run.slice(1).forEach((end, index) => {
      const start = run[index] as Flat;
      const long = Math.hypot(end[0] - start[0], end[1] - start[1]);
      for (const y of [0.18, high - 0.16]) {
        moulding(part, start, end, y, [0.05, 0.04], colour, 'metal');
      }
      const count = Math.max(1, Math.round(long / (every * pick(detail, 1, 2, 7))));
      const posts = Math.max(1, Math.round(long / 2));
      const place = (share: number): Flat => [
        start[0] + (end[0] - start[0]) * share,
        start[1] + (end[1] - start[1]) * share,
      ];
      for (let each = 1; each < count; each++) {
        const [x, z] = place(each / count);
        part.add('metal', new CylinderGeometry(0.013, 0.013, high, 4, 1, true), {
          at: [x, high / 2, z],
          colour,
        });
        if (detail > 0) continue;
        part.add('gold', new ConeGeometry(0.035, 0.12, 4), {
          at: [x, high + 0.05, z],
          colour: tip,
        });
      }
      for (let post = 0; post <= posts; post++) {
        const [x, z] = place(post / posts);
        part.box('metal', [0.1, high + 0.14, 0.1], {
          at: [x, (high + 0.14) / 2, z],
          colour,
        });
        if (detail < 2) {
          part.add('gold', new ConeGeometry(0.08, 0.2, 6), {
            at: [x, high + 0.24, z],
            colour: tip,
          });
        }
      }
    });
  }
}

/** The usual three sides and a front with gaps in it, for `palings`. */
export const roundWithGaps = (
  wide: number,
  deep: number,
  gaps: readonly number[],
  half = 0.8,
): Flat[][] => {
  const front: Flat[][] = [];
  let from = -wide;
  for (const gap of gaps) {
    front.push([
      [from, deep],
      [gap - half, deep],
    ]);
    from = gap + half;
  }
  return [
    ...front,
    [
      [from, deep],
      [wide, deep],
    ],
    [
      [wide, deep],
      [wide, -deep],
      [-wide, -deep],
      [-wide, deep],
    ],
  ];
};
