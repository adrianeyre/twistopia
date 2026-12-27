import {
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Euler,
  Float32BufferAttribute,
  Matrix4,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import type { BufferGeometry } from 'three';
import { COASTER_STYLES } from '../../../src/simulation/coaster/styles.ts';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import { cutout, polygon } from './buildings.ts';
import { block, cowl, seatFor } from './coaster.ts';
import type { CarLook, Point } from './coaster.ts';
import { PAINT, bar, lathe, sheet, tube } from './fairground.ts';
import { lettering, lettersWide } from './letters.ts';
import { Part, pick } from './part.ts';
import type { Detail, Placing } from './part.ts';
import { clump } from './plants.ts';
import { coil as pipe } from './round.ts';
import { faceted } from './scenery.ts';
import { ball, blend, egg, mirrored, sculpt } from './sculpt.ts';

/**
 * Boats that float in the channel of a water Coaster, and shapes for the pools they splash into.
 *
 * A boat faces -Z. The rails are at a height of 0, the water is at -0.14 and the bed of the channel
 * is at -0.4. The rims of the channel are 1 m to each side, up to a height of 0.35.
 */

type Paint = Placing['colour'];

/** The water, measured from the rails. */
export const WATERLINE = -0.14;
const { seats } = COASTER_STYLES.water;
const ROWS = [...new Set(seats.map(({ z }) => z))];

/** Which way round a skin is wound depends on its shape, so this asks the shape itself. */
export function skin(
  across: number,
  along: number,
  at: (u: number, v: number) => Point,
  middle: Point,
  isInside = false,
): BufferGeometry {
  const shape = sheet(across, along, at);
  const [position, normal] = [shape.getAttribute('position'), shape.getAttribute('normal')];
  let out = 0;
  for (let index = 0; index < position.count; index++) {
    out +=
      (position.getX(index) - middle[0]) * normal.getX(index) +
      (position.getY(index) - middle[1]) * normal.getY(index) +
      (position.getZ(index) - middle[2]) * normal.getZ(index);
  }
  return out > 0 === isInside ? sheet(across, along, at, true) : shape;
}

/** Colours each cell of a sheet by itself, so that stripes have clean edges. */
export function painted(
  shape: BufferGeometry,
  across: number,
  along: number,
  colour: (u: number, v: number) => string,
): BufferGeometry {
  const flat = shape.toNonIndexed();
  const count = flat.getAttribute('position').count;
  const colours = new Float32Array(count * 3);
  const paint = new Color();
  for (let vertex = 0; vertex < count; vertex++) {
    const cell = Math.floor(vertex / 6);
    paint.set(colour(((cell % across) + 0.5) / across, (Math.floor(cell / across) + 0.5) / along));
    paint.toArray(colours, vertex * 3);
  }
  return flat.setAttribute('color', new Float32BufferAttribute(colours, 3));
}

/** A turned shape in bands. Each band has its own outline, from its foot to its top. */
export function turned(
  part: Part,
  bands: readonly (readonly [colour: string, points: readonly (readonly [number, number])[]])[],
  sides: number,
  placing: Placing = {},
  material: MaterialName = 'gloss',
): void {
  for (const [colour, points] of bands)
    part.add(material, lathe(points, sides), { ...placing, colour });
}

export interface Hull {
  /** Half its width at the widest, at most 0.93 so that it stays inside the channel. */
  readonly half?: number;
  /** Its two ends. A boat fits between -2.1 and 2.1. */
  readonly bow?: number;
  readonly stern?: number;
  /** How wide the stern is, as a share of the middle. */
  readonly transom?: number;
  /** Height of the sides in the middle, at the bow and at the stern. */
  readonly side?: number;
  readonly bowHeight?: number;
  readonly sternHeight?: number;
  /** How much of the length the bow takes to reach the full width. */
  readonly taper?: number;
  /** 2 is a round bottom, and more is a flat one. */
  readonly square?: number;
}

const shapeOf = ({
  half = 0.92,
  bow = -2.08,
  stern = 2,
  transom = 0.82,
  side = 0.56,
  bowHeight = 0.86,
  sternHeight = 0.7,
  taper = 0.34,
  square = 2.6,
}: Hull) => ({ half, bow, stern, transom, side, bowHeight, sternHeight, taper, square });

/** Half the width of a hull, and the height of its side, at a place along it from 0 to 1. */
function sectionOf(hull: Hull, v: number): { half: number; top: number; z: number } {
  const { half, bow, stern, transom, side, bowHeight, sternHeight, taper } = shapeOf(hull);
  const front = Math.min(1, v / taper);
  const back = Math.max(0, (v - 0.55) / 0.45);
  const wide = Math.sqrt(1 - (1 - front) ** 2.1) * (1 - (1 - transom) * back * back);
  const top = side + (bowHeight - side) * (1 - front) ** 1.8 + (sternHeight - side) * back ** 2.4;
  return { half: Math.max(0.015, half * wide), top, z: bow + (stern - bow) * v };
}

/** The line of the top of one side, for trim, shields, fenders or bulbs. */
export function gunwale(hull: Hull, side: number, steps: number, lift = 0, out = 0): Point[] {
  return Array.from({ length: steps + 1 }, (_, index): Point => {
    const { half, top, z } = sectionOf(hull, index / steps);
    return [side * (half + out), top + lift, z];
  });
}

export interface BoatLook extends CarLook {
  readonly hull: Hull;
  /**
   * Paint for the outside. `down` is 0 along the top of the side and 1 at the keel, and `back` is 0
   * at the bow and 1 at the stern.
   */
  readonly outside: (down: number, back: number) => string;
  /** The board across the stern. */
  readonly sternBoard: string;
  readonly material?: MaterialName;
  readonly inside: string;
  readonly boards: string;
  readonly trim: string;
  readonly trimMaterial?: MaterialName;
}

/** The hull, its floor, three rows of seats and the bars that hold the riders in. */
export function boat(part: Part, look: BoatLook, detail: Detail): void {
  const { hull, outside, inside, material = 'gloss', trim, trimMaterial = 'gold', boards } = look;
  const { bow, stern, square, transom, half, sternHeight } = shapeOf(hull);
  const [across, along] = [pick(detail, 36, 18, 8), pick(detail, 34, 17, 7)];
  const point =
    (inset: number, floor: number) =>
    (u: number, v: number): Point => {
      const { half: wide, top, z } = sectionOf(hull, v);
      const angle = Math.PI * u;
      const bend = (value: number) => Math.sign(value) * Math.abs(value) ** (2 / square);
      // The keel rises towards the bow, so that the boat rides over the water.
      const keel = floor + 0.34 * Math.max(0, 1 - v / 0.24) ** 2;
      return [
        bend(Math.cos(angle)) * Math.max(0.004, wide - inset),
        top - bend(Math.sin(angle)) * (top - keel),
        Math.max(bow + inset, Math.min(stern - inset, z)),
      ];
    };
  const middle: Point = [0, 0.3, (bow + stern) / 2];
  part.add(
    material,
    painted(skin(across, along, point(0, -0.36), middle), across, along, (u, v) =>
      outside(1 - Math.abs(u * 2 - 1), v),
    ),
  );
  part.add('gloss', skin(across, along, point(0.05, -0.02), middle, true), { colour: inside });
  // The stern board closes the back.
  const back = (inset: number, z: number, flip: boolean) =>
    skin(
      across,
      2,
      (u, v) => {
        const [x, y] = point(inset, inset > 0 ? -0.02 : -0.36)(u, 1);
        return [x * v, sternHeight + (y - sternHeight) * v, z];
      },
      [0, 0.2, flip ? stern + 1 : stern - 1],
    );
  part.add(material, back(0, stern, false), { colour: look.sternBoard });
  part.add('gloss', back(0.05, stern - 0.05, true), { colour: inside });
  for (const side of [-1, 1]) {
    part.add(trimMaterial, tube(gunwale(hull, side, 16, 0, -0.025), 0.045, detail), {
      colour: trim,
    });
  }
  part.add(trimMaterial, new SphereGeometry(0.075, pick(detail, 14, 8, 5), pick(detail, 9, 6, 4)), {
    at: [0, shapeOf(hull).bowHeight, bow + 0.03],
    colour: trim,
  });
  bar(
    part,
    trimMaterial,
    [-half * transom + 0.03, sternHeight, stern - 0.02],
    [half * transom - 0.03, sternHeight, stern - 0.02],
    0.045,
    trim,
    detail,
  );
  if (detail < 2) {
    for (let index = 0; index < 4; index++) {
      block(
        part,
        'wood',
        [0.28, 0.03, 2.7],
        [(index - 1.5) * 0.29, 0.02 + (index % 2) * 0.002, 0.1],
        boards,
        detail,
      );
    }
  }
  for (const seat of seats) seatFor(part, look, seat, detail);
  for (const z of ROWS) handBar(part, look, z, detail);
}

/** A bar across the knees of one row, on a post at each end. */
function handBar(part: Part, { bar: colour }: CarLook, z: number, detail: Detail): void {
  if (detail === 2) return;
  const y = seats[0].y;
  part.add(
    'metal',
    tube(
      [
        [-0.74, y - 0.05, z - 0.04],
        [-0.72, y + 0.2, z - 0.27],
        [0, y + 0.23, z - 0.31],
        [0.72, y + 0.2, z - 0.27],
        [0.74, y - 0.05, z - 0.04],
      ],
      0.026,
      detail,
    ),
    { colour: PAINT.steel },
  );
  for (const x of [-0.4, 0.4]) {
    part.add('gloss', new CylinderGeometry(0.046, 0.046, 0.44, pick(detail, 12, 8, 4)), {
      at: [x, y + 0.225, z - 0.3],
      turn: [0, 0, Math.PI / 2],
      colour,
    });
  }
}

/** A deck over the front of the boat, as far back as `to`, arched a little. */
export function foredeck(
  part: Part,
  hull: Hull,
  to: number,
  arch: number,
  colour: Paint,
  detail: Detail,
  material: MaterialName = 'gloss',
): void {
  const { bow, stern } = shapeOf(hull);
  const share = (to - bow) / (stern - bow);
  const at = (u: number, v: number): Point => {
    const { half, top, z } = sectionOf(hull, v * share);
    const x = (u * 2 - 1) * Math.max(0.004, half - 0.03);
    return [x, top + arch * (1 - (u * 2 - 1) ** 2) * Math.min(1, half * 1.4) - 0.01, z];
  };
  part.add(material, skin(pick(detail, 12, 6, 3), pick(detail, 12, 6, 3), at, [0, -2, to]), {
    ...(colour !== undefined && { colour }),
  });
  // Its back edge drops down inside, so that nobody sees under it.
  part.add(
    material,
    skin(
      pick(detail, 12, 6, 3),
      1,
      (u, v) => {
        const [x, y, z] = at(u, 1);
        return [x, y + (0.05 - y) * v, z];
      },
      [0, 0.3, to - 2],
    ),
    { ...(colour !== undefined && { colour }) },
  );
}

export interface Nameboard {
  readonly text: string;
  /** Height of the letters. */
  readonly high: number;
  readonly board: string;
  readonly edge: string;
  readonly letters: string | ((index: number) => string);
  readonly material?: MaterialName;
  readonly boardMaterial?: MaterialName;
}

/** A painted board with a name on it, seen from the front. `turn` is about the upright. */
export function nameboard(part: Part, look: Nameboard, at: Point, turn: number, detail: Detail) {
  const { text, high, board, edge, letters, material = 'gold', boardMaterial = 'gloss' } = look;
  const own = new Part();
  const half = lettersWide(text, high) / 2 + high * 0.75;
  const tall = high * 0.95;
  const plate = (grow: number) =>
    polygon([
      [-half - grow - high * 0.35, 0],
      [-half - grow * 0.6, -tall - grow],
      [half + grow * 0.6, -tall - grow],
      [half + grow + high * 0.35, 0],
      [half + grow * 0.6, tall + grow],
      [-half - grow * 0.6, tall + grow],
    ]);
  own.add(boardMaterial, cutout(plate(high * 0.16), 0.1, detail), {
    at: [0, 0, -0.1],
    colour: edge,
  });
  own.add(boardMaterial, cutout(plate(0), 0.05, detail), { at: [0, 0, -0.02], colour: board });
  own.join(lettering(text, { high, colour: letters, material, deep: 0.05 }, detail), {
    at: [0, -high / 2, 0.03],
  });
  part.join(own, { at, turn: [0, turn, 0] });
}

// ---------------------------------------------------------------------------------------------
// Things that live in the water

export interface Arm {
  readonly path: readonly Point[];
  /** Thickness at the root and at the tip. */
  readonly from: number;
  readonly to: number;
  /** Which way its suckers face. */
  readonly belly: Point;
  readonly skin: Paint;
  readonly pale: string;
  /** Pairs of suckers for each metre. None are drawn at 0. */
  readonly suckers?: number;
}

const [HIDE, HIDE_DARK, HIDE_LIGHT] = ['#8d3f63', '#74305a', '#a9566f'];
/** The blotched skin of the Kraken, which is the same wherever one of its arms turns up. */
export const hide = (x: number, y: number, z: number): string => {
  const mark =
    Math.sin(x * 2.3 + 1) * Math.cos(y * 2.1 + z) + Math.sin(z * 2.7 - y * 1.6 + 2) * 0.6;
  return mark > 0.8 ? HIDE_LIGHT : mark < -0.7 ? HIDE_DARK : HIDE;
};

/** A long arm that tapers, with a pale belly and rows of suckers. */
export function tentacle(part: Part, arm: Arm, detail: Detail): void {
  const { path, from, to, belly, skin: colour, pale, suckers = 1.6 } = arm;
  const curve = new CatmullRomCurve3(
    path.map((point) => new Vector3(...point)),
    false,
    'centripetal',
  );
  const length = curve.getLength();
  const rows = Math.max(4, Math.round(path.length * pick(detail, 7, 4, 2)));
  const sides = pick(detail, 16, 9, 5);
  const wanted = new Vector3(...belly).normalize();
  const frame = (v: number) => {
    const middle = curve.getPointAt(Math.min(1, v));
    const ahead = curve.getTangentAt(Math.min(1, v));
    const down = wanted.clone().addScaledVector(ahead, -wanted.dot(ahead));
    if (down.lengthSq() < 0.01) down.set(ahead.y, -ahead.x, 0);
    down.normalize();
    return { middle, down, side: new Vector3().crossVectors(ahead, down) };
  };
  const radius = (v: number) => (from + (to - from) * v ** 0.8) * (v > 0.98 ? 0.4 : 1);
  const rings = Array.from({ length: rows + 1 }, (_, row) => ({
    ...frame(row / rows),
    size: radius(row / rows),
  }));
  const at = (u: number, v: number): Point => {
    const ring = rings[Math.round(v * rows)] as (typeof rings)[number];
    const angle = u * Math.PI * 2;
    // A little flatter underneath, where the suckers are.
    const flat = Math.cos(angle) > 0 ? 0.86 : 1;
    const spot = ring.middle
      .clone()
      .addScaledVector(ring.down, Math.cos(angle) * ring.size * flat)
      .addScaledVector(ring.side, Math.sin(angle) * ring.size);
    return [spot.x, spot.y, spot.z];
  };
  for (const light of [false, true]) {
    // Two skins share their edges, so each has its own clean colour.
    const [low, high] = light ? [-0.18, 0.18] : [0.18, 0.82];
    const count = Math.max(2, Math.round(sides * (high - low)));
    const own = (flip: boolean) =>
      sheet(count, rows, (u, v) => at(low + (high - low) * u, v), flip);
    const shape = own(false);
    // Any one place says which way the whole skin faces.
    const position = shape.getAttribute('position');
    const normal = shape.getAttribute('normal');
    const index = Math.floor(count / 2);
    const out = new Vector3().fromBufferAttribute(position, index).sub(rings[0]?.middle as Vector3);
    const faces = new Vector3().fromBufferAttribute(normal, index);
    part.add('gloss', out.dot(faces) > 0 ? shape : own(true), {
      ...(light ? { colour: pale } : colour !== undefined && { colour }),
    });
  }
  if (detail === 2 || suckers === 0) return;
  const pairs = Math.round(length * suckers * pick(detail, 1, 0.5, 0));
  for (let pair = 0; pair < pairs; pair++) {
    const v = (pair + 0.5) / pairs;
    const { middle, down, side } = frame(v);
    const size = radius(v);
    for (const across of [-1, 1]) {
      const spot = middle
        .clone()
        .addScaledVector(down, size * 0.8)
        .addScaledVector(side, across * size * 0.36);
      const facing = down
        .clone()
        .addScaledVector(side, across * 0.4)
        .normalize();
      const turn = turnTo(facing);
      part.add('gloss', new TorusGeometry(size * 0.2, size * 0.075, 5, pick(detail, 9, 6, 4)), {
        at: [spot.x, spot.y, spot.z],
        turn,
        colour: pale,
        vary: 0.06,
      });
    }
  }
}

/** The turn that makes something which faces +Z face the given way instead. */
export function turnTo({ x, y, z }: Vector3): Point {
  return [-Math.asin(Math.max(-1, Math.min(1, y))), Math.atan2(x, z), 0].map(
    (angle) => angle,
  ) as unknown as Point;
}

export interface Pool {
  /** Half its size across and along the track. */
  readonly half: readonly [number, number];
  readonly water: string;
  readonly foam: string;
  readonly rocks: readonly [string, string];
  /** Half the width of the gap that the channel goes through at each end. */
  readonly gap?: number;
  /** Height of the water above the ground. */
  readonly level?: number;
}

/** How far the edge of a pool is from its middle, in a given direction. */
export const poolEdge = ([wide, long]: readonly [number, number], angle: number): number => {
  const [x, z] = [Math.sin(angle) / wide, Math.cos(angle) / long];
  const round = 1 / (Math.abs(x) ** 2.8 + Math.abs(z) ** 2.8) ** (1 / 2.8);
  return round * (0.93 + 0.05 * Math.sin(angle * 5 + 1) + 0.02 * Math.sin(angle * 9));
};

/** A pool with a rocky shore, low enough to go under the channel, with foam round its edge. */
export function pool(part: Part, look: Pool, detail: Detail): void {
  const { half, water, foam, rocks, gap = 1.9, level = 0.2 } = look;
  const round = pick(detail, 72, 36, 16);
  const disc = (inner: number, outer: number, y: number) =>
    skin(
      round,
      inner === 0 ? 4 : 1,
      (u, v) => {
        const angle = u * Math.PI * 2;
        const reach = poolEdge(half, angle) * (inner + (outer - inner) * v);
        return [Math.sin(angle) * reach, y, Math.cos(angle) * reach];
      },
      [0, -50, 0],
    );
  part.add('water', disc(0, 1, level), { colour: water });
  part.add('matte', disc(0.9, 0.955, level + 0.012), { colour: foam });
  part.add('matte', disc(0.985, 1.045, level - 0.09), { colour: rocks[1] });
  const count = Math.round((half[0] + half[1]) * pick(detail, 3.1, 2.2, 0.9));
  for (let index = 0; index < count; index++) {
    const angle = (index / count) * Math.PI * 2 + Math.sin(index * 5.1) * 0.02;
    const reach = poolEdge(half, angle) * (1.01 + Math.sin(index * 3.3) * 0.015);
    const [x, z] = [Math.sin(angle) * reach, Math.cos(angle) * reach];
    const isLow = Math.abs(x) < gap;
    const size = (isLow ? 0.3 : 0.52 + 0.2 * Math.sin(index * 2.7)) * pick(detail, 1, 1.25, 2.4);
    part.add(
      'matte',
      faceted(
        clump(
          [size * 1.15, size * (isLow ? 0.5 : 0.85), size],
          pick(detail, 8, 6, 5),
          pick(detail, 6, 5, 3),
          0.22,
        ),
      ),
      {
        at: [x, isLow ? 0.06 : 0.16, z],
        turn: [0, index * 1.7, 0],
        colour: rocks[index % 3 === 0 ? 1 : 0],
        vary: 0.1,
      },
    );
  }
}

/** Ripples round something that stands in a pool. */
export function ripple(
  part: Part,
  [x, y, z]: Point,
  radius: number,
  colour: string,
  detail: Detail,
): void {
  for (const grow of detail === 0 ? [1, 1.32] : [1.1]) {
    part.add(
      'matte',
      new TorusGeometry(radius * grow, radius * 0.045, 4, pick(detail, 28, 14, 8)),
      {
        at: [x, y + 0.01, z],
        turn: [Math.PI / 2, 0, 0],
        size: [1, 1, 0.3],
        colour,
      },
    );
  }
}

// ---------------------------------------------------------------------------------------------
// The seaside

/** A starfish with rounded arms that lies flat, or on a wall if it is turned. */
export function starfish(
  part: Part,
  at: Point,
  turn: Point,
  size: number,
  colour: string,
  detail: Detail,
): void {
  const own = new Part();
  const ball = new SphereGeometry(1, pick(detail, 14, 8, 5), pick(detail, 9, 5, 3));
  for (let arm = 0; arm < 5; arm++) {
    const angle = (arm / 5) * Math.PI * 2;
    own.add('gloss', ball, {
      at: [Math.sin(angle) * 0.52, 0.06, Math.cos(angle) * 0.52],
      turn: [0, angle, 0],
      size: [0.24, 0.16, 0.56],
      colour,
    });
    if (detail > 0) continue;
    for (const reach of [0.3, 0.52, 0.74]) {
      own.add('gloss', new SphereGeometry(0.055, 6, 4), {
        at: [Math.sin(angle) * reach, 0.225 - reach * 0.06, Math.cos(angle) * reach],
        colour: '#fff1dd',
      });
    }
  }
  own.add('gloss', ball, { at: [0, 0.07, 0], size: [0.34, 0.2, 0.34], colour });
  part.join(own, { at, turn, size });
}

/** A branch of coral that forks as it grows. */
export function coral(
  part: Part,
  [x, y, z]: Point,
  tall: number,
  colour: string,
  detail: Detail,
  seed = x * 3 + z,
): void {
  const grow = (
    from: Point,
    angle: number,
    lean: number,
    long: number,
    wide: number,
    left: number,
  ) => {
    const to: Point = [
      from[0] + Math.sin(angle) * Math.sin(lean) * long,
      from[1] + Math.cos(lean) * long,
      from[2] + Math.cos(angle) * Math.sin(lean) * long,
    ];
    bar(part, 'gloss', from, to, wide, colour, detail === 0 ? 1 : 2);
    part.add(
      'gloss',
      new SphereGeometry(wide * 1.12, pick(detail, 9, 6, 4), pick(detail, 6, 4, 3)),
      {
        at: to,
        colour,
      },
    );
    if (left === 0) return;
    const forks = left > 1 ? 3 : 2;
    for (let fork = 0; fork < forks; fork++) {
      const turn = angle + (fork / forks) * Math.PI * 2 + 0.6;
      grow(to, turn, 0.42 + 0.12 * Math.sin(seed + fork * 2), long * 0.72, wide * 0.74, left - 1);
    }
  };
  grow([x, y - 0.05, z], seed, 0.08, tall * 0.38, tall * 0.085, pick(detail, 2, 2, 1));
}

/** A sea anemone: a soft stump with a crown of arms. */
export function anemone(
  part: Part,
  [x, y, z]: Point,
  size: number,
  [body, arms]: readonly [string, string],
  detail: Detail,
): void {
  part.add(
    'gloss',
    new CylinderGeometry(size * 0.5, size * 0.62, size * 0.6, pick(detail, 16, 9, 6)),
    {
      at: [x, y + size * 0.28, z],
      colour: body,
    },
  );
  const count = pick(detail, 18, 11, 6);
  for (let arm = 0; arm < count; arm++) {
    const angle = (arm / count) * Math.PI * 2;
    const lean = arm % 2 ? 0.5 : 0.95;
    const [out, up] = [Math.sin(lean) * size * 0.62, Math.cos(lean) * size * 0.62];
    const root: Point = [
      x + Math.sin(angle) * size * 0.3,
      y + size * 0.55,
      z + Math.cos(angle) * size * 0.3,
    ];
    const tip: Point = [
      root[0] + Math.sin(angle) * out,
      root[1] + up,
      root[2] + Math.cos(angle) * out,
    ];
    bar(part, 'gloss', root, tip, size * 0.075, arms, detail === 0 ? 1 : 2);
    if (detail < 2) {
      part.add('gloss', new SphereGeometry(size * 0.11, 7, 5), { at: tip, colour: '#fff1dd' });
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Birds of the harbour

/** One feather from its root, along `way`, with its flat side facing `flat`. */
export function feather(
  part: Part,
  root: Point,
  way: Point,
  flat: Point,
  [long, wide]: readonly [number, number],
  colour: string,
  detail: Detail,
): void {
  const along = new Vector3(...way).normalize();
  const face = new Vector3(...flat);
  face.addScaledVector(along, -face.dot(along)).normalize();
  const across = new Vector3().crossVectors(along, face);
  const { x, y, z } = new Euler().setFromRotationMatrix(
    new Matrix4().makeBasis(across, along, face),
  );
  const middle = new Vector3(...root).addScaledVector(along, long / 2);
  part.add('gloss', new SphereGeometry(1, pick(detail, 14, 8, 4), pick(detail, 9, 6, 3)), {
    at: [middle.x, middle.y, middle.z],
    turn: [x, y, z],
    size: [wide / 2, long / 2, wide * 0.13],
    colour,
    vary: 0.04,
  });
}

/**
 * The head of a pelican, which faces +Z. The middle of its head is at the origin, its head is about
 * 1 m across, and its beak reaches to 2.6 m.
 */
export function pelicanHead(
  {
    white,
    beak,
    pouch,
    cap,
  }: Readonly<Record<'white' | 'beak' | 'pouch', string>> & {
    readonly cap?: readonly [string, string];
  },
  detail: Detail,
): Part {
  const part = new Part();
  const ball = new SphereGeometry(1, pick(detail, 26, 14, 7), pick(detail, 18, 10, 5));
  part.add('gloss', ball, { size: [0.47, 0.5, 0.58], colour: white });
  part.add(
    'gloss',
    cowl(
      [
        [0.3, 0.3, -0.16, 0.16],
        [0.8, 0.22, -0.13, 0.08],
        [1.5, 0.17, -0.12, 0.0],
        [2.2, 0.15, -0.13, -0.01],
        [2.55, 0.07, -0.16, -0.05],
        [2.62, 0.01, -0.14, -0.1],
      ],
      detail,
    ),
    { colour: beak },
  );
  part.add('gloss', ball, { at: [0, -0.2, 2.52], size: [0.06, 0.13, 0.08], colour: '#e2562f' });
  part.add(
    'gloss',
    cowl(
      [
        [0.18, 0.2, -0.4, -0.12],
        [0.55, 0.27, -0.72, -0.13],
        [1.0, 0.25, -0.74, -0.13],
        [1.5, 0.19, -0.5, -0.13],
        [2.05, 0.12, -0.26, -0.14],
        [2.45, 0.02, -0.17, -0.15],
      ],
      detail,
      2.1,
    ),
    { colour: pouch },
  );
  for (const side of [-1, 1]) {
    part.add('gloss', ball, {
      at: [side * 0.33, 0.13, 0.3],
      size: [0.13, 0.17, 0.17],
      colour: '#ffd36b',
    });
    part.add('gloss', ball, {
      at: [side * 0.4, 0.14, 0.35],
      size: [0.075, 0.105, 0.105],
      colour: '#1d2430',
    });
    if (detail < 2) {
      part.add('gloss', ball, {
        at: [side * 0.455, 0.19, 0.4],
        size: 0.028,
        colour: '#ffffff',
      });
    }
  }
  for (let index = 0; index < pick(detail, 5, 5, 2); index++) {
    const spread = (index - 2) * 0.2;
    feather(
      part,
      [spread * 0.4, 0.3 - Math.abs(spread) * 0.3, -0.4],
      [spread, 0.5, -1],
      [0, 1, 0.4],
      [0.62 - Math.abs(spread) * 0.4, 0.17],
      white,
      detail,
    );
  }
  if (!cap) return part;
  // A harbour master's cap.
  const [top, peak] = cap;
  const sides = pick(detail, 28, 14, 7);
  const hat = new Part();
  hat.add('gloss', new CylinderGeometry(0.4, 0.38, 0.18, sides), { colour: peak });
  hat.add('cloth', ball, { at: [0, 0.2, 0], size: [0.56, 0.17, 0.56], colour: top });
  hat.add('gloss', ball, { at: [0, -0.06, 0.3], size: [0.36, 0.045, 0.32], colour: '#1d2430' });
  hat.add('gold', ball, { at: [0, 0.05, 0.4], size: [0.09, 0.09, 0.04], colour: PAINT.gold });
  part.join(hat, { at: [0, 0.5, -0.04], turn: [-0.08, 0, 0.12] });
  return part;
}

// ---------------------------------------------------------------------------------------------
// The temple in the rains

/**
 * The head of an elephant with its trunk held up, facing +Z. The middle of its head is at the
 * origin, its head is about 1 m across, and its ears are 2 m across. `cell` is as in `sculpt`.
 */
export function elephantHead(
  part: Part,
  {
    hide: skinned,
    ear,
    tusk,
    gold,
    jewel,
  }: Readonly<Record<'hide' | 'ear' | 'tusk' | 'gold' | 'jewel', string>>,
  {
    cell,
    material = 'gloss',
    placing,
  }: {
    readonly cell: number;
    readonly material?: MaterialName;
    readonly placing: Placing;
  },
  detail: Detail,
): void {
  const own = new Part();
  const form = blend(
    0.2,
    egg([0, 0.08, 0], [0.5, 0.56, 0.52]),
    mirrored(ball([0.2, 0.42, 0.02], 0.27)),
    mirrored(egg([0.34, -0.2, 0.22], [0.2, 0.26, 0.24])),
    pipe([
      [0, -0.02, 0.4, 0.27],
      [0, -0.3, 0.72, 0.21],
      [0, -0.34, 1.04, 0.17],
      [0, -0.06, 1.3, 0.14],
      [0, 0.28, 1.36, 0.12],
      [0, 0.5, 1.22, 0.11],
    ]),
    egg([0, -0.42, 0.3], [0.2, 0.16, 0.26]),
  );
  own.add(
    material,
    sculpt(form, [-0.75, -0.8, -0.7], [0.75, 0.9, 1.65], cell, () => skinned),
  );
  for (const side of [-1, 1]) {
    for (const front of [true, false]) {
      const at = (u: number, v: number): Point => {
        const angle = -0.5 + u * 3.5;
        const reach = v * (0.62 + 0.1 * Math.cos(angle * 2 - 1.2));
        return [
          side * (0.36 + Math.sin(angle) * reach * 1.0),
          0.2 + Math.cos(angle) * reach * 0.95 - 0.1 * v,
          -0.08 - 0.22 * v * v + 0.05 * Math.sin(u * 14) * v + (front ? 0.025 : -0.025),
        ];
      };
      own.add(
        material,
        skin(pick(detail, 24, 12, 6), pick(detail, 6, 3, 2), at, [side * 0.6, 0, front ? -9 : 9]),
        { colour: front ? ear : skinned },
      );
    }
    own.add(
      'gloss',
      tube(
        [
          [side * 0.25, -0.26, 0.42],
          [side * 0.36, -0.42, 0.74],
          [side * 0.36, -0.34, 1.02],
          [side * 0.31, -0.18, 1.18],
        ],
        0.07,
        detail,
      ),
      { colour: tusk },
    );
    own.add('gold', new TorusGeometry(0.082, 0.03, 6, pick(detail, 16, 9, 5)), {
      at: [side * 0.355, -0.41, 0.7],
      turn: [0.45, 0.2, 0],
      colour: gold,
    });
    const orb = new SphereGeometry(1, pick(detail, 14, 8, 5), pick(detail, 9, 6, 4));
    own.add('gloss', orb, { at: [side * 0.36, 0.1, 0.38], size: 0.085, colour: '#fff6e0' });
    own.add('gloss', orb, { at: [side * 0.385, 0.1, 0.42], size: 0.058, colour: '#20160f' });
  }
  // A headdress lies over its brow, with a jewel in the middle.
  const cloth = (u: number, v: number): Point => {
    const x = (u * 2 - 1) * 0.36 * (1 - v * 0.72);
    const y = 0.72 - v * 0.62;
    // It rests on the forehead, which bulges.
    return [x, y, 0.3 + 0.27 * Math.sin(v * 1.9 + 0.2) - x * x * 0.9];
  };
  own.add('gold', skin(pick(detail, 12, 6, 3), pick(detail, 10, 5, 2), cloth, [0, 0.2, -9]), {
    colour: gold,
  });
  const gem = new SphereGeometry(1, pick(detail, 14, 8, 5), pick(detail, 9, 6, 4));
  own.add('glow', gem, { at: [0, 0.4, 0.55], size: [0.09, 0.12, 0.05], colour: jewel });
  if (detail < 2) {
    for (const x of [-0.24, -0.12, 0, 0.12, 0.24]) {
      const [px, py, pz] = cloth(0.5 + x / 0.72, 0.12);
      own.add('gloss', gem, { at: [px, py, pz], size: 0.045, colour: '#c8322b' });
    }
  }
  part.join(own, placing);
}
