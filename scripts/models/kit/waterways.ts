import { CylinderGeometry, IcosahedronGeometry, SphereGeometry } from 'three';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import type { DefinitionFor } from '../../../src/simulation/content/schema.ts';
import { channelOf } from '../../../src/simulation/rides/water.ts';
import type { Channel } from '../../../src/simulation/rides/water.ts';
import { beam, sheet } from './fairground.ts';
import { Part, pick, random } from './part.ts';
import type { Detail } from './part.ts';

/**
 * Channels for water rides. They are laid along the same circuit that the boats follow, straight
 * from the Ride's definition, so that the water is always where the boats are.
 */

type Point = [number, number, number];
type Motion = DefinitionFor<'water'>['motion'];

export const WATER = { deep: '#2b7f8f', light: '#59b3b8', foam: '#eef8f8' } as const;

export interface Waterway {
  readonly motion: Motion;
  readonly channel: Channel;
  readonly length: number;
  /** A place beside the middle of the water, and above its surface. */
  at(distance: number, across: number, above: number): Point;
  /** Metres along the channel to one of the corners in the definition. */
  corner(index: number): number;
  isLift(distance: number): boolean;
  /** How steep it is: metres up for each metre along. */
  slope(distance: number): number;
}

export function waterway({ motion }: { readonly motion: unknown }): Waterway {
  // A definition is checked when the content is, so a model may trust it.
  const known = motion as Motion;
  const channel = channelOf(known);
  const { circuit, stretch } = channel;
  return {
    motion: known,
    channel,
    length: circuit.length,
    at: (distance, across, above) => {
      const { at, x, y } = circuit.frame(distance);
      return [
        at.x + x.x * across + y.x * above,
        at.y + x.y * across + y.y * above,
        at.z + x.z * across + y.z * above,
      ];
    },
    corner: (index) => circuit.bends[index]?.distance ?? 0,
    isLift: (distance) => stretch(distance).lift === true,
    slope: (distance) => circuit.at(distance).forward.y,
  };
}

/** The parts of the channel for which something is true, as distances from and to. */
export function runs(way: Waterway, test: (distance: number) => boolean): [number, number][] {
  const found: [number, number][] = [];
  const step = 0.1;
  let from: number | undefined;
  for (let distance = 0; distance < way.length; distance += step) {
    if (test(distance)) from ??= distance;
    else if (from !== undefined) {
      found.push([from, distance]);
      from = undefined;
    }
  }
  if (from !== undefined) found.push([from, way.length]);
  return found;
}

export interface Lay {
  readonly material: MaterialName;
  readonly colour: string | ((x: number, y: number, z: number) => string);
  /** Metres between the rows of points along the channel. */
  readonly step: number;
  /** Cuts the length into boards, each a slightly different shade. */
  readonly board?: number;
  readonly vary?: number;
  /** Which rows of points to have, from the left to the right. They face up, or inwards. */
  readonly profile: readonly (readonly [number, number])[];
  /** Rounds off the edges of the profile. */
  readonly isSmooth?: boolean;
}

/** Lays a shape along the channel, such as a wall or the water itself. */
export function lay(part: Part, way: Waterway, from: number, to: number, how: Lay): void {
  const { profile, step, board = Infinity, isSmooth = false } = how;
  const pieces = Math.max(1, Math.round((to - from) / board));
  const strips = isSmooth
    ? [profile]
    : profile.slice(1).map((point, index) => [profile[index] as readonly [number, number], point]);
  for (let piece = 0; piece < pieces; piece++) {
    const start = from + ((to - from) * piece) / pieces;
    const size = (to - from) / pieces;
    for (const strip of strips) {
      const across = strip.length - 1;
      part.add(
        how.material,
        sheet(across, Math.max(1, Math.ceil(size / step)), (u, v) => {
          const [x, y] = strip[Math.round(u * across)] as readonly [number, number];
          return way.at(start + size * v, x, y);
        }),
        { colour: how.colour, vary: how.vary ?? 0 },
      );
    }
  }
}

/** The surface of the water. It is lighter where it is quick, and along its edges. */
export function surface(
  part: Part,
  way: Waterway,
  halfWidth: number,
  detail: Detail,
  where: (distance: number) => boolean = () => true,
): void {
  const calm = (distance: number) => !way.isLift(distance) && where(distance);
  const columns = pick(detail, 6, 4, 2);
  const profile = Array.from(
    { length: columns + 1 },
    (_, index) => [(index / columns) * 2 * halfWidth - halfWidth, 0] as const,
  );
  for (const [from, to] of runs(way, calm)) {
    lay(part, way, from, to, {
      material: 'water',
      colour: WATER.deep,
      step: pick(detail, 0.45, 0.9, 1.6),
      profile,
      isSmooth: true,
    });
  }
}

/** A wooden trough with boards along its sides, and ribs round it. */
export function trough(
  part: Part,
  way: Waterway,
  [from, to]: readonly [number, number],
  detail: Detail,
  { wall = '#9a6b3d', rib = '#6b4527', edge = '#b98550', above = 0.38, below = 0.5 } = {},
): void {
  const half = way.motion.halfWidth;
  const step = pick(detail, 0.5, 0.9, 1.8);
  const boards = pick(detail, 3, 1, 1);
  const tall = (above + below) / boards;
  for (let board = 0; board < boards; board++) {
    const low = -below + tall * board;
    const high = low + tall - (detail === 0 ? 0.015 : 0);
    const common = {
      material: 'wood',
      colour: wall,
      step,
      board: pick(detail, 2.6, 6, 99),
    } as const;
    const vary = 0.13;
    lay(part, way, from, to, {
      ...common,
      vary,
      profile: [
        [-half, high],
        [-half, low],
      ],
    });
    lay(part, way, from, to, {
      ...common,
      vary,
      profile: [
        [half, low],
        [half, high],
      ],
    });
    lay(part, way, from, to, {
      ...common,
      vary,
      profile: [
        [-half - 0.09, low],
        [-half - 0.09, high],
      ],
    });
    lay(part, way, from, to, {
      ...common,
      vary,
      profile: [
        [half + 0.09, high],
        [half + 0.09, low],
      ],
    });
  }
  // The bottom, from below and from above.
  const flat = { material: 'wood', colour: rib, step } as const;
  lay(part, way, from, to, {
    ...flat,
    profile: [
      [-half, -below],
      [half, -below],
    ],
  });
  lay(part, way, from, to, {
    ...flat,
    profile: [
      [half + 0.09, -below],
      [-half - 0.09, -below],
    ],
  });
  for (const side of [-1, 1]) {
    const [inner, outer] = [side * half - side * 0.05, side * half + side * 0.15];
    const [left, right] = [Math.min(inner, outer), Math.max(inner, outer)];
    lay(part, way, from, to, {
      material: 'wood',
      colour: edge,
      step,
      board: pick(detail, 2.6, 6, 99),
      vary: 0.1,
      profile: [
        [left, above],
        [left, above + 0.07],
        [right, above + 0.07],
        [right, above],
      ],
    });
  }
  if (detail === 2) return;
  const gap = pick(detail, 1.3, 2.6, 0);
  const count = Math.max(1, Math.round((to - from) / gap));
  for (let index = 0; index < count; index++) {
    const place = from + ((index + 0.5) / count) * (to - from);
    for (const side of [-1, 1]) {
      const out = side * (half + 0.15);
      beam(part, way.at(place, out, -below - 0.1), way.at(place, out, above), 0.12, rib);
    }
    beam(
      part,
      way.at(place, -half - 0.3, -below - 0.08),
      way.at(place, half + 0.3, -below - 0.08),
      0.13,
      rib,
    );
  }
}

/** A belt with cleats that carries boats up. The bottom of a boat rests on it. */
export function conveyor(
  part: Part,
  way: Waterway,
  [from, to]: readonly [number, number],
  { halfWidth, under }: { readonly halfWidth: number; readonly under: number },
  detail: Detail,
): void {
  lay(part, way, from, to, {
    material: 'matte',
    colour: '#33363a',
    step: pick(detail, 0.6, 1.2, 2.4),
    profile: [
      [-halfWidth, -under],
      [halfWidth, -under],
    ],
  });
  if (detail === 2) return;
  const count = Math.round((to - from) / pick(detail, 0.42, 1, 0));
  for (let index = 0; index < count; index++) {
    const place = from + ((index + 0.5) / count) * (to - from);
    beam(
      part,
      way.at(place, -halfWidth * 0.96, -under + 0.015),
      way.at(place, halfWidth * 0.96, -under + 0.015),
      0.055,
      index % 2 ? '#a9793f' : '#8a5f31',
    );
  }
  for (const side of [-1, 1]) {
    lay(part, way, from, to, {
      material: 'metal',
      colour: '#8d959c',
      step: 1.2,
      profile: [
        [side * halfWidth - 0.05, -under + 0.06],
        [side * halfWidth + 0.05, -under + 0.06],
      ],
    });
  }
}

/** Timber legs that lean outwards, with cross-braces, down to the ground. */
export function trestles(
  part: Part,
  way: Waterway,
  places: readonly number[],
  detail: Detail,
  {
    under = 0.62,
    colour = '#8a5f37',
    ground = () => 0,
  }: {
    readonly under?: number;
    readonly colour?: string;
    readonly ground?: (x: number, z: number) => number;
  } = {},
): void {
  const half = way.motion.halfWidth + 0.12;
  for (const place of places) {
    const tops = [-1, 1].map((side) => way.at(place, side * half, -under)) as [Point, Point];
    const height = tops[0][1];
    if (height < 0.4) continue;
    const spread = Math.min(0.9, height * 0.1);
    const feet = [-1, 1].map((side) => {
      const [x, , z] = way.at(place, side * (half + spread), -under);
      return [x, ground(x, z), z] as Point;
    }) as [Point, Point];
    tops.forEach((top, index) => beam(part, feet[index] as Point, top, 0.2, colour));
    beam(
      part,
      way.at(place, -half - 0.25, -under),
      way.at(place, half + 0.25, -under),
      0.2,
      colour,
    );
    const share = (index: 0 | 1, at: number): Point => {
      const [foot, top] = [feet[index], tops[index]];
      return [0, 1, 2].map(
        (axis) => (foot[axis] as number) + ((top[axis] as number) - (foot[axis] as number)) * at,
      ) as Point;
    };
    const floors = Math.max(1, Math.round(height / pick(detail, 2.1, 3, 9)));
    for (let floor = 0; floor < floors; floor++) {
      const [low, high] = [floor / floors, (floor + 1) / floors];
      if (floor > 0) beam(part, share(0, low), share(1, low), 0.13, colour);
      if (detail === 2 || height < 1.2) continue;
      beam(part, share(0, low), share(1, high), 0.1, colour);
      if (detail === 0) beam(part, share(1, low), share(0, high), 0.1, colour);
    }
    if (detail > 0) continue;
    for (const [x, y, z] of feet) {
      part.add('matte', new CylinderGeometry(0.24, 0.3, 0.22, 8), {
        at: [x, y + 0.06, z],
        colour: '#a8a294',
      });
    }
  }
}

/** Water thrown up in front of a boat. Its foot is at the water, and it faces along -Z. */
export function bowWave(halfWidth: number, height: number, detail: Detail): Part {
  const part = new Part();
  const [across, up] = [pick(detail, 30, 14, 6), pick(detail, 8, 4, 2)];
  // A curved wall that leans outwards, as high as the boat is quick, with a torn edge.
  const wall = (u: number, v: number, thick: number): Point => {
    const angle = (u - 0.5) * Math.PI * 1.15;
    const torn = 0.76 + 0.24 * Math.sin(u * 31) * Math.sin(u * 17 + 1);
    const tall = height * (0.55 + 0.45 * Math.abs(Math.sin(angle)) ** 0.8) * torn;
    const out = halfWidth * (0.82 + 0.75 * v ** 1.6) - thick * (1 - v * 0.85);
    return [
      Math.sin(angle) * out,
      -0.12 + v * tall - Math.max(0, v - 0.8) * 0.9 * tall * 0.35,
      -Math.cos(angle) * out * 0.95 + 0.25,
    ];
  };
  const colour = (_: number, y: number) =>
    y > height * 0.42 ? WATER.foam : y > height * 0.16 ? '#bfe3e4' : WATER.light;
  part.add(
    'water',
    sheet(across, up, (u, v) => wall(u, v, 0), true),
    { colour },
  );
  part.add(
    'water',
    sheet(across, up, (u, v) => wall(u, v, 0.22)),
    { colour },
  );
  const drops = pick(detail, 34, 12, 0);
  for (let drop = 0; drop < drops; drop++) {
    const [x, y, z] = wall(random(), 0.8 + random() * 0.45, 0);
    part.add('matte', new IcosahedronGeometry(0.016 + random() * 0.03, 0), {
      at: [x, Math.min(height, y), z],
      colour: WATER.foam,
    });
  }
  return part;
}

/** A handful of drops that fly together. */
export function sprayParts(detail: Detail): Record<string, Part> {
  return Object.fromEntries(
    [0, 1, 2].map((kind) => {
      const part = new Part();
      const drops = pick(detail, 17, 8, 3);
      for (let drop = 0; drop < drops; drop++) {
        const away = 0.32 * Math.cbrt(random());
        const [turn, tilt] = [random() * 6.28, (random() - 0.5) * 3];
        const size = (0.014 + random() ** 2 * (0.034 + kind * 0.01)) * pick(detail, 1, 1.3, 2);
        part.add('matte', new IcosahedronGeometry(size, 0), {
          at: [
            Math.cos(turn) * Math.cos(tilt) * away,
            Math.sin(tilt) * away * 1.3,
            Math.sin(turn) * Math.cos(tilt) * away,
          ],
          size: [1, 1.35, 1],
          colour: drop % 3 ? WATER.foam : '#cfeaec',
        });
      }
      return [`spray-${kind}`, part];
    }),
  );
}

/** Flecks of foam that lie on the water. */
export function foamParts(size: number, detail: Detail): Record<string, Part> {
  return Object.fromEntries(
    [0, 1].map((kind) => {
      const part = new Part();
      // Uneven flecks in a loose trail, as long as the water has pulled them.
      const flecks = pick(detail, 13, 6, 2);
      for (let fleck = 0; fleck < flecks; fleck++) {
        const along = (fleck / Math.max(1, flecks - 1)) * 2 - 1;
        const wander = Math.sin(along * 4 + kind * 2) * 0.35 + (random() - 0.5) * 0.9;
        const radius = size * (0.09 + random() ** 2 * 0.27) * (1.15 - Math.abs(along) * 0.6);
        part.add('matte', new SphereGeometry(radius, pick(detail, 8, 6, 4), 2), {
          at: [wander * size, 0, along * size * 2],
          size: [0.8 + random() * 0.5, 0.06, 1.2 + random()],
          turn: [0, random() - 0.5, 0],
          colour: fleck % 3 ? '#d3ebec' : WATER.foam,
        });
      }
      return [`foam-${kind}`, part];
    }),
  );
}

export interface Fall {
  /** Where the water comes over the edge. */
  readonly from: Point;
  /** Which way it falls, in radians about the upright. 0 is towards +X. */
  readonly turn: number;
  /** The height of the water that it falls into. */
  readonly foot: number;
  /** Metres that it runs along the top, and then falls outwards. */
  readonly over: number;
  readonly out: number;
  readonly wide: number;
}

/** Water that pours off a height, with foam where it lands. */
export function waterfall(
  part: Part,
  { from, turn, foot, over, out, wide }: Fall,
  detail: Detail,
): void {
  const own = new Part();
  const drop = from[1] - foot;
  const [columns, rows] = [pick(detail, 10, 5, 2), pick(detail, 22, 10, 5)];
  own.add(
    'water',
    sheet(columns, rows, (u, v) => {
      // It runs over the edge, then drops in a curve.
      const [run, fall] = [Math.min(1, v / 0.3), Math.max(0, (v - 0.3) / 0.7)];
      return [
        over * run + out * fall ** 0.4 - Math.abs(u - 0.5) * 0.35,
        Math.max(-drop, -0.18 * run - drop * fall ** 1.6),
        (u - 0.5) * 2 * wide * (0.75 + 0.35 * v),
      ];
    }),
    { colour: (_, y) => (y < 0.5 - drop ? WATER.foam : WATER.light) },
  );
  for (let index = 0; index < pick(detail, 26, 12, 0); index++) {
    own.add('matte', new SphereGeometry(0.07 + random() * 0.13, 7, 5), {
      at: [over + out + (random() - 0.2) * 0.5, 0.02 - drop, (random() - 0.5) * 2.4 * wide],
      size: [1.2, 0.6, 1.2],
      colour: WATER.foam,
    });
  }
  part.join(own, { at: from, turn: [0, turn, 0] });
}
