import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  SphereGeometry,
} from 'three';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import { PAINT, bar, lathe, sheet } from './fairground.ts';
import { cutout, polygon } from './buildings.ts';
import { faceted } from './scenery.ts';
import { TURN, scattered } from './shows.ts';
import type { Flat, Point } from './shows.ts';
import { pick } from './part.ts';
import type { Detail, Part } from './part.ts';
import { lumps } from './wild.ts';

/** Shapes for the scenery of zones: patches of ground, laid stone, wheels, flames and shields. */

/** The dust of a moon, and the trodden earth of a castle yard. */
export const MOON_DUST: readonly [string, string] = ['#aaa5ba', '#857fa0'];
export const EARTH: readonly [string, string] = ['#a98f63', '#84704a'];
export const STONE = ['#b3aa97', '#a59c89', '#bdb5a3', '#999181'] as const;
export const OAK = '#80552f';
export const IRON = '#3b3d42';

/** A low heap of loose ground that runs out to nothing at its edge. */
export function heap(
  part: Part,
  [wide, tall, deep]: Point,
  [pale, dark]: readonly [string, string],
  detail: Detail,
  at: Point = [0, 0, 0],
): void {
  const [light, shade] = [new Color(pale), new Color(dark)];
  part.add(
    'matte',
    sheet(pick(detail, 44, 22, 12), pick(detail, 8, 4, 2), (u, v): Point => {
      const angle = u * TURN;
      const edge = 0.93 + 0.05 * Math.sin(angle * 3 + 1) + 0.02 * Math.sin(angle * 8);
      const out = (1 - v) * edge;
      const height = tall * (1 - (1 - v) ** 2) * (1 + 0.12 * Math.sin(angle * 5 + v * 3));
      return [Math.sin(angle) * out * wide, height - 0.012, Math.cos(angle) * out * deep];
    }),
    { at, colour: (x, y, z) => light.clone().lerp(shade, 0.5 + 0.5 * lumps(x, y, z, 0.3)) },
  );
}

/** Loose stones with flat faces. Each one is a place on the ground and a size. */
export function rubble(
  part: Part,
  stones: readonly (readonly [x: number, z: number, size: number])[],
  colours: readonly string[],
  detail: Detail,
): void {
  if (detail === 2) return;
  for (const [index, [x, z, size]] of stones.entries())
    part.add('matte', faceted(new SphereGeometry(size, 6, 4)), {
      at: [x, size * 0.35, z],
      size: [1, 0.72, 0.86],
      turn: [0.3, index * 1.9, 0.2],
      colour: colours[index % colours.length] as string,
      vary: 0.12,
    });
}

/** The face of one laid stone, which slopes away to the mortar on every side. It faces +Z. */
export function pillow(wide: number, high: number, deep: number): BufferGeometry {
  const slope = Math.min(0.045, wide * 0.2, high * 0.2);
  const corner = (index: number, inset: number, z: number): Point => [
    (index === 1 || index === 2 ? 1 : -1) * (wide / 2 - inset),
    (index > 1 ? 1 : -1) * (high / 2 - inset),
    z,
  ];
  const quads: Point[][] = [[0, 1, 2, 3].map((index) => corner(index, slope, 0))];
  for (let index = 0; index < 4; index++) {
    const next = (index + 1) % 4;
    quads.push([
      corner(index, 0, -deep),
      corner(next, 0, -deep),
      corner(next, slope, 0),
      corner(index, slope, 0),
    ]);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(quads.flat(2), 3));
  geometry.setIndex(quads.flatMap((_, quad) => [0, 1, 2, 0, 2, 3].map((at) => quad * 4 + at)));
  geometry.computeVertexNormals();
  return geometry;
}

/** Rings of laid stones round an upright wall, which can lean in or out as it rises. */
export function masonry(
  part: Part,
  {
    at = [0, 0, 0],
    radius,
    from,
    to,
    rows,
    stones,
    thick = 0.16,
    skip,
  }: {
    readonly at?: Point;
    /** How far out the face of the wall is, for a height. */
    readonly radius: (y: number) => number;
    readonly from: number;
    readonly to: number;
    readonly rows: number;
    /** In each ring. */
    readonly stones: number;
    readonly thick?: number;
    /** Leaves a gap for a door or a window. */
    readonly skip?: (angle: number, y: number) => boolean;
  },
  detail: Detail,
): void {
  const high = (to - from) / rows;
  // Mortar behind the stones, which is all that shows from far away.
  // A wall spreads most at its foot, so most of the steps are there.
  const steps = pick(detail, 9, 7, 4);
  const wall = Array.from({ length: steps + 1 }, (_, index): Flat => {
    const y = from + (to - from) * (index / steps) ** 1.7;
    return [radius(y) - (detail === 2 ? 0 : thick * 0.32), y];
  });
  part.add('matte', lathe(wall, pick(detail, Math.min(48, stones * 2), 20, 12)), {
    at,
    colour: detail === 2 ? STONE[1] : '#8b8374',
  });
  if (detail === 2) return;
  for (let row = 0; row < rows; row++) {
    const y = from + (row + 0.5) * high;
    for (let index = 0; index < stones; index++) {
      const angle = ((index + (row % 2) / 2) / stones) * TURN;
      if (skip?.(angle, y)) continue;
      const tone = Math.floor(scattered(row * stones + index) * STONE.length);
      const face = radius(y) + scattered(row * 7 + index, 0.367) * thick * 0.14;
      const [wide, deep] = [(TURN * face) / stones - 0.03, thick * 0.4];
      part.add('matte', pillow(wide, high - 0.03, deep), {
        at: [at[0] + Math.sin(angle) * face, at[1] + y, at[2] + Math.cos(angle) * face],
        turn: [0, angle, 0],
        colour: STONE[tone] as string,
        vary: 0.07,
      });
    }
  }
}

/** A pointed roof, covered in rings of slates that overlap. */
export function slates(
  part: Part,
  [x, y, z]: Point,
  { radius, high, rows, colour }: { radius: number; high: number; rows: number; colour: string },
  detail: Detail,
): void {
  const sides = pick(detail, 32, 18, 9);
  // It flares at its eaves, so it is wider there than a plain cone.
  const out = (share: number) => radius * (1 - share) * (1 + 0.16 * (1 - share) ** 4);
  const count = pick(detail, 8, 5, 3);
  const cone = Array.from({ length: count + 1 }, (_, index): Flat => {
    const share = index / count;
    return [out(share), high * share];
  });
  part.add('gloss', lathe([[0, 0.06], ...cone], sides), { at: [x, y, z], colour });
  if (detail === 2) return;
  const tone = new Color(colour);
  for (let row = 0; row < rows; row++) {
    const [low, up] = [row / rows, (row + 1.25) / rows].map((share) =>
      Math.min(0.985, share),
    ) as Flat;
    const around = Math.max(5, Math.round((TURN * out(low)) / pick(detail, 0.27, 0.45, 1)));
    const [foot, head] = [out(low) + 0.035, out(up) + 0.008];
    const long = Math.hypot(foot - head, high * (up - low));
    const lean = Math.atan2(foot - head, high * (up - low));
    for (let index = 0; index < around; index++) {
      const angle = ((index + (row % 2) / 2) / around) * TURN;
      const middle = (foot + head) / 2;
      // Each slate narrows towards its top, as the ring above it is smaller.
      const slate = new BoxGeometry((TURN * foot) / around - 0.012, long, 0.028);
      const place = slate.getAttribute('position');
      for (let point = 0; point < place.count; point++)
        if (place.getY(point) > 0) place.setX(point, (place.getX(point) * head) / foot);
      // Nobody sees its back or its top edge.
      const faces = [...(slate.index?.array ?? [])];
      slate.setIndex(faces.filter((_, corner) => ![2, 5].includes(Math.floor(corner / 6))));
      slate.rotateX(-lean);
      part.add('gloss', slate, {
        at: [
          x + Math.sin(angle) * middle,
          y + high * ((low + up) / 2),
          z + Math.cos(angle) * middle,
        ],
        turn: [0, angle, 0],
        colour: tone.getStyle(),
        vary: 0.16,
      });
    }
  }
}

/** A wooden wheel with spokes and an iron tyre, on an axle along X. */
export function cartWheel(part: Part, [x, y, z]: Point, radius: number, detail: Detail): void {
  const sides = pick(detail, 28, 16, 9);
  const turn: Point = [0, 0, -Math.PI / 2];
  const rim = (outer: number, inner: number, half: number): Flat[] => [
    [inner, -half],
    [outer, -half],
    [outer, half],
    [inner, half],
    [inner, -half],
  ];
  const creased = (points: readonly Flat[]) =>
    points.flatMap((point, index) => (index % (points.length - 1) ? [point, point] : [point]));
  part.add('wood', lathe(creased(rim(radius * 0.97, radius * 0.8, 0.045)), sides), {
    at: [x, y, z],
    turn,
    colour: '#8f6237',
  });
  part.add('metal', lathe(creased(rim(radius, radius * 0.955, 0.052)), sides), {
    at: [x, y, z],
    turn,
    colour: IRON,
  });
  const spokes = pick(detail, 10, 8, 4);
  for (let index = 0; index < spokes; index++) {
    const angle = (index / spokes) * TURN;
    const [up, out] = [Math.cos(angle), Math.sin(angle)];
    bar(
      part,
      'wood',
      [x, y + up * 0.06, z + out * 0.06],
      [x, y + up * radius * 0.84, z + out * radius * 0.84],
      radius * 0.052,
      '#a37444',
      detail,
    );
  }
  part.add(
    'wood',
    new CylinderGeometry(radius * 0.19, radius * 0.19, 0.2, pick(detail, 16, 9, 6)),
    {
      at: [x, y, z],
      turn,
      colour: '#6f4826',
    },
  );
  if (detail === 2) return;
  part.add(
    'metal',
    new CylinderGeometry(radius * 0.11, radius * 0.11, 0.26, pick(detail, 12, 7, 5)),
    {
      at: [x, y, z],
      turn,
      colour: IRON,
    },
  );
}

/** A steady fire: tongues that lean on each other, pale in the middle and red at the tips. */
export function flames(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  const [base, tip] = [new Color('#ffd76a'), new Color('#ff5a1c')];
  const count = pick(detail, 9, 6, 3);
  for (let index = 0; index < count; index++) {
    const angle = index * 2.4;
    const out = index === 0 ? 0 : 0.34 * size;
    const tall = size * (index === 0 ? 1.7 : 0.75 + scattered(index) * 0.65);
    const foot: Point = [x + Math.sin(angle) * out, y, z + Math.cos(angle) * out];
    const tongue = new ConeGeometry(0.3 * size, tall, pick(detail, 9, 6, 4), pick(detail, 6, 3, 1));
    const place = tongue.getAttribute('position');
    for (let point = 0; point < place.count; point++) {
      const share = place.getY(point) / tall + 0.5;
      // Full in the belly, narrow where it starts, and bent over at the top.
      const belly = 0.62 + 1.5 * share * (1 - share) + share * 0.38;
      const bend = Math.sin(share * 3.2 + index) * 0.13 * size * share;
      place.setX(point, place.getX(point) * belly + bend);
      place.setZ(point, place.getZ(point) * belly + bend * Math.cos(index));
    }
    tongue.computeVertexNormals();
    part.add('glow', tongue, {
      at: [foot[0], foot[1] + tall / 2, foot[2]],
      colour: (_, py) => base.clone().lerp(tip, Math.min(1, (Math.max(0, py - y) / tall) * 1.1)),
    });
  }
}

/** The outline of a shield, with a flat top and a point at its foot. */
const shieldShape = (wide: number, high: number) => {
  const side = Array.from({ length: 7 }, (_, index): Flat => {
    const share = index / 6;
    return [(wide / 2) * Math.cos((share * Math.PI) / 2) ** 0.75, high * (0.1 - share * 0.6)];
  });
  return polygon([
    [-wide / 2, high * 0.5],
    ...side.slice(0, 6).map(([x, y]): Flat => [-x, y]),
    [0, -high * 0.5],
    ...side.slice(0, 6).reverse(),
    [wide / 2, high * 0.5],
  ]);
};

/** A painted shield in quarters, with a gold rim and a boss. It faces +Z before it is turned. */
export function shield(
  part: Part,
  at: Point,
  wide: number,
  [first, second]: readonly [string, string],
  detail: Detail,
  turn: Point = [0, 0, 0],
): void {
  const high = wide * 1.25;
  const set = new (part.constructor as new () => Part)();
  set.add('gold', cutout(shieldShape(wide * 1.12, high * 1.1), 0.03, detail), {
    colour: PAINT.brass,
  });
  set.add('gloss', cutout(shieldShape(wide, high), 0.012, detail), {
    at: [0, 0, 0.026],
    colour: first,
  });
  if (detail < 2) {
    for (const [x, y] of [
      [-1, 1],
      [1, -1],
    ] as const) {
      const low = y > 0 ? 0 : -high * 0.3;
      set.box('gloss', [wide * 0.47, y > 0 ? high * 0.48 : high * 0.3, 0.01], {
        at: [x * wide * (y > 0 ? 0.245 : 0.16), low + (y > 0 ? high * 0.24 : high * 0.15), 0.04],
        size: [y > 0 ? 1 : 0.66, 1, 1],
        colour: second,
      });
    }
    set.add(
      'gold',
      new SphereGeometry(wide * 0.13, pick(detail, 14, 8, 5), pick(detail, 8, 5, 4)),
      {
        at: [0, 0, 0.04],
        size: [1, 1, 0.6],
        colour: PAINT.gold,
      },
    );
  }
  part.join(set, { at, turn });
}

/** Small round heads of bolts, facing up unless they are turned. */
export function bolts(
  part: Part,
  places: readonly Point[],
  size: number,
  detail: Detail,
  { material = 'metal', colour = '#8d939d' }: { material?: MaterialName; colour?: string } = {},
): void {
  if (detail > 0) return;
  for (const at of places) part.add(material, new SphereGeometry(size, 7, 5), { at, colour });
}
