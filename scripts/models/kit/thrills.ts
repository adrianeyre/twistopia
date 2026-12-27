import { CylinderGeometry, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import { soft } from './buildings.ts';
import { PAINT, bar, lathe, railings, ring, rounded } from './fairground.ts';
import { orchardTree } from './grounds.ts';
import { bush, tree } from './landscape.ts';
import { lettering, lettersWide } from './letters.ts';
import {
  LYING,
  TURN,
  around,
  bulbLine,
  bulbRing,
  panelledDrum,
  ringBoards,
  round,
  stairs,
} from './machines.ts';
import type { Point } from './machines.ts';
import { Part, pick } from './part.ts';
import type { Detail } from './part.ts';
import { Blades, choose, clump, spread } from './plants.ts';

/** Shapes shared by the drop towers and the thrill machines that came after version 1.0. */

/** The round platform that a ring of riders gets on from: a drum, boards, steps and railings. */
export function boarding(
  part: Part,
  look: {
    readonly radius: number;
    /** The hole in the middle. */
    readonly inner: number;
    readonly top: number;
    readonly doors: readonly number[];
    /** Where the steps begin. */
    readonly front: number;
    readonly colours: readonly [string, string];
    readonly floor: string;
    readonly step: string;
    readonly panels?: number;
    readonly badge?: Parameters<typeof panelledDrum>[1]['badge'];
    /** Radians each side of the front that have no railings. */
    readonly open?: number;
  },
  detail: Detail,
): void {
  const { radius, inner, top, doors, front, colours, floor, step, panels = 24, open = 1 } = look;
  panelledDrum(
    part,
    { radius, bottom: 0.08, top, panels, colours, ...(look.badge && { badge: look.badge }) },
    detail,
  );
  ringBoards(part, { inner, outer: radius, top: top + 0.03, colour: floor }, detail);
  bulbRing(part, radius + 0.05, top + 0.03, Math.round(radius * 17), 0.035, detail);
  for (const x of doors) {
    const back = Math.sqrt(Math.max(0, radius ** 2 - (Math.abs(x) + 0.75) ** 2)) - 0.1;
    stairs(part, { x, front, back, top }, step, detail);
  }
  railings(part, [arc(open, TURN - open, 12, radius - 0.09, top)], detail === 0 ? 1 : detail);
}

/** Points along part of a circle, from one angle to another. */
export const arc = (from: number, to: number, pieces: number, radius: number, y: number): Point[] =>
  Array.from({ length: pieces + 1 }, (_, index) =>
    round(from + ((to - from) * index) / pieces, radius, y),
  );

/** Wedges of two colours laid on the ground round the middle, like the rays of the sun. */
export function rays(
  part: Part,
  {
    radius,
    count,
    colours,
    y = 0.085,
  }: {
    radius: number;
    count: number;
    colours: readonly string[];
    y?: number;
  },
  detail: Detail,
): void {
  if (detail === 2) return;
  around(count, (angle, index) => {
    part.add(
      'matte',
      new CylinderGeometry(
        radius,
        radius,
        0.02,
        pick(detail, 4, 2, 1),
        1,
        false,
        angle,
        TURN / count,
      ),
      { at: [0, y, 0], colour: colours[index % colours.length] as string },
    );
  });
}

/** A long low planter with an edge of stone, full of leaves and flowers. */
export function flowerBed(
  part: Part,
  [x, y, z]: Point,
  [wide, deep]: readonly [number, number],
  edge: string,
  flowers: readonly string[],
  detail: Detail,
  yaw = 0,
): void {
  const bed = new Part();
  bed.add('matte', rounded([wide, 0.3, deep], 0.05, detail), { at: [0, 0.15, 0], colour: edge });
  bed.add('matte', soft([wide - 0.16, 0.06, deep - 0.16], 0.02, detail), {
    at: [0, 0.29, 0],
    colour: '#5b4331',
  });
  if (detail === 2) {
    bed.add('leaf', clump([wide * 0.44, 0.22, deep * 0.38], 7, 4, 0.1), {
      at: [0, 0.36, 0],
      colour: '#4f8f45',
    });
  } else {
    const blades = new Blades();
    const count = Math.round(wide * deep * pick(detail, 70, 24, 0));
    for (let index = 0; index < count; index++) {
      const base = new Vector3(
        spread(-0.5, 0.5) * (wide - 0.3),
        0.3,
        spread(-0.5, 0.5) * (deep - 0.3),
      );
      const out = new Vector3(spread(-1, 1), 1.4, spread(-1, 1)).normalize();
      const tip = base.clone().addScaledVector(out, spread(0.16, 0.36));
      if (index % 3 === 0) {
        blades.bloom(tip, out, spread(0.075, 0.11), 5, choose(flowers), '#f7d154');
      } else {
        blades.add({
          base,
          tip,
          width: 0.09,
          facing: out,
          colour: choose(['#3f7d3c', '#4f9146', '#5da552']),
        });
      }
    }
    bed.add('leaf', blades.geometry());
  }
  part.join(bed, { at: [x, y, z], turn: [0, yaw, 0] });
}

/** A board with raised words and a border of bulbs, on two posts. It faces +Z. */
export function nameBoard(
  part: Part,
  text: string,
  look: {
    readonly at: Point;
    readonly high: number;
    readonly board: string;
    readonly trim: string;
    readonly colour: string | ((index: number) => string);
    readonly material?: MaterialName;
    /** How long its posts are. Left out, it has none. */
    readonly posts?: number;
    readonly yaw?: number;
    readonly bothSides?: boolean;
  },
  detail: Detail,
): void {
  const { at, high, board, trim, colour, material = 'gloss', posts, yaw = 0 } = look;
  const own = new Part();
  const wide = lettersWide(text, high) + high * 1.1;
  const tall = high * 1.7;
  own.add('gloss', rounded([wide, tall, 0.12], 0.05, detail), { colour: board });
  for (const side of [-1, 1]) {
    own.add('gloss', rounded([wide + 0.14, 0.09, 0.2], 0.03, detail), {
      at: [0, (side * tall) / 2, 0],
      colour: trim,
    });
    own.add('gloss', rounded([0.09, tall + 0.09, 0.2], 0.03, detail), {
      at: [(side * wide) / 2, 0, 0],
      colour: trim,
    });
    if (posts) {
      const x = side * wide * 0.36;
      bar(own, 'metal', [x, -tall / 2 - posts, 0], [x, -tall / 2, 0], 0.06, trim, detail);
    }
  }
  for (const face of look.bothSides ? [0, Math.PI] : [0]) {
    const front = new Part();
    front.join(lettering(text, { high, colour, material, deep: 0.05 }, detail), {
      at: [0, -high / 2, 0.06],
    });
    for (const side of [-1, 1]) {
      const [y, z] = [(side * tall) / 2, 0.11];
      const count = Math.max(4, Math.round(wide / 0.2));
      bulbLine(front, [-wide / 2, y, z], [wide / 2, y, z], count, 0.032, detail);
    }
    own.join(front, { turn: [0, face, 0] });
  }
  part.join(own, { at, turn: [0, yaw, 0] });
}

/** Little flags on a cord that sags between two points. */
export function bunting(
  part: Part,
  from: Point,
  to: Point,
  colours: readonly string[],
  detail: Detail,
  sag = 0.35,
): void {
  if (detail === 2) return;
  const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const count = Math.max(3, Math.round(long / 0.32));
  const at = (share: number): Vector3 =>
    new Vector3(
      from[0] + (to[0] - from[0]) * share,
      from[1] + (to[1] - from[1]) * share - sag * 4 * share * (1 - share),
      from[2] + (to[2] - from[2]) * share,
    );
  const flags = new Blades();
  const facing = new Vector3(-(to[2] - from[2]), 0, to[0] - from[0]).normalize();
  for (let index = 0; index < count; index++) {
    const [a, b] = [at((index + 0.12) / count), at((index + 0.88) / count)];
    const tip = a.clone().add(b).multiplyScalar(0.5);
    tip.y -= 0.27;
    const colour = colours[index % colours.length] as string;
    flags.triangle([a, tip, b], facing, colour);
    flags.triangle([a, b, tip], facing, colour);
  }
  part.add('cloth', flags.geometry());
  const pieces = pick(detail, 8, 4, 1);
  for (let index = 0; index < pieces; index++) {
    const [a, b] = [at(index / pieces), at((index + 1) / pieces)];
    bar(part, 'cloth', a.toArray(), b.toArray(), 0.014, PAINT.cream, 1);
  }
}

/** Soft heaps that make a cloud, steam or smoke. Each puff is a place and a radius. */
export function puffs(
  part: Part,
  all: readonly (readonly [x: number, y: number, z: number, radius: number])[],
  colour: (x: number, y: number, z: number, up: number) => string,
  detail: Detail,
  material: MaterialName = 'matte',
): void {
  for (const [x, y, z, radius] of all) {
    if (detail === 2 && radius < 0.7) continue;
    part.add(
      material,
      clump([radius, radius * 0.84, radius], pick(detail, 16, 10, 6), pick(detail, 11, 7, 4), 0.09),
      { at: [x, y, z], colour: (px, py, pz, normal) => colour(px, py, pz, normal.y) },
    );
  }
}

/** Leafy bushes in several places at once. */
export function bushes(
  part: Part,
  all: readonly (readonly [x: number, z: number, size: number])[],
  detail: Detail,
  greens?: readonly string[],
  flower?: string,
): void {
  for (const [x, z, size] of all) bush(part, [x, 0.06, z], size, detail, greens, flower);
}

/** A mast of four posts and crossed braces, which stands on `at`. */
export function mast(
  part: Part,
  {
    at: [x, y, z],
    high,
    half,
    bays,
    colour,
    brace,
    thick = 0.07,
  }: {
    at: Point;
    high: number;
    half: number;
    bays: number;
    colour: string;
    brace: string;
    thick?: number;
  },
  detail: Detail,
): void {
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const;
  const all = pick(detail, bays, bays, Math.ceil(bays / 3));
  const light = detail === 0 ? 1 : 2;
  corners.forEach(([sx, sz], index) => {
    const [nx, nz] = corners[(index + 1) % 4] as readonly [number, number];
    bar(
      part,
      'gloss',
      [x + sx * half, y, z + sz * half],
      [x + sx * half, y + high, z + sz * half],
      thick,
      colour,
      detail === 0 ? 1 : detail,
    );
    for (let bay = 0; bay < all; bay++) {
      const [low, top] = [y + (bay * high) / all, y + ((bay + 1) * high) / all];
      const from = (height: number): Point => [x + sx * half, height, z + sz * half];
      const to = (height: number): Point => [x + nx * half, height, z + nz * half];
      bar(
        part,
        'gloss',
        bay % 2 ? from(low) : to(low),
        bay % 2 ? to(top) : from(top),
        thick * 0.5,
        brace,
        light,
      );
      if (detail < 2) bar(part, 'gloss', from(top), to(top), thick * 0.62, colour, light);
    }
  });
}

/** A turned shape with a hoop of gold wherever one is asked for. */
export function turned(
  part: Part,
  material: MaterialName,
  outline: readonly (readonly [radius: number, y: number])[],
  colour: string | ((x: number, y: number, z: number) => string),
  detail: Detail,
  {
    sides = 48,
    hoops = [],
    thick = 0.04,
    hoop = PAINT.gold,
  }: {
    sides?: number;
    hoops?: readonly (readonly [radius: number, y: number])[];
    thick?: number;
    hoop?: string;
  } = {},
): void {
  part.add(
    material,
    lathe(outline, pick(detail, sides, Math.ceil(sides / 2), Math.ceil(sides / 4))),
    {
      colour,
    },
  );
  for (const [radius, y] of hoops) {
    if (detail === 2) continue;
    part.add('gold', ring(radius, thick, detail === 0 && radius < 1 ? 1 : detail), {
      at: [0, y, 0],
      turn: LYING,
      colour: hoop,
    });
  }
}

/** A ring window with a lit pane, facing +Z. */
export function porthole(
  part: Part,
  at: Point,
  turn: Point,
  radius: number,
  pane: string,
  detail: Detail,
) {
  if (detail === 2) return;
  const own = new Part();
  own.add('gold', new TorusGeometry(radius, radius * 0.2, 6, pick(detail, 20, 12, 6)), {
    colour: PAINT.gold,
  });
  own.add('bulb', new SphereGeometry(radius, pick(detail, 16, 9, 6), pick(detail, 8, 5, 4)), {
    size: [1, 1, 0.3],
    colour: pane,
  });
  part.join(own, { at, turn });
}

/** A round bolt head, for plates of iron. Rows of them make a seam. */
export function rivets(
  part: Part,
  all: readonly Point[],
  size: number,
  colour: string,
  detail: Detail,
) {
  if (detail > 0) return;
  for (const at of all) part.add('metal', new SphereGeometry(size, 6, 4), { at, colour });
}

/** Banded lamp posts with a globe on top. */
export function globes(
  part: Part,
  all: readonly Point[],
  high: number,
  colour: string,
  detail: Detail,
) {
  for (const [x, y, z] of all) {
    bar(part, 'metal', [x, y, z], [x, y + high, z], 0.05, colour, detail);
    part.add('metal', new CylinderGeometry(0.09, 0.15, 0.24, pick(detail, 12, 8, 5)), {
      at: [x, y + 0.12, z],
      colour,
    });
    part.add('bulb', new SphereGeometry(0.18, pick(detail, 16, 9, 6), pick(detail, 12, 7, 4)), {
      at: [x, y + high + 0.14, z],
      colour: PAINT.bulb,
    });
  }
}

/** An oak, which is only a trunk and one lump of leaves from far away. */
export function shadeTree(part: Part, at: Point, high: number, detail: Detail): void {
  if (detail < 2) tree(part, 'oak', at, high, detail);
  else orchardTree(part, at, high / 2.6, detail);
}

/** Joins a shape that faces +Z on to something round, leaning back by so many radians first. */
export function leaning(part: Part, other: Part, at: Point, angle: number, lean: number): void {
  const own = new Part();
  own.join(other, { turn: [-lean, 0, 0] });
  part.join(own, { at, turn: [0, angle, 0] });
}
