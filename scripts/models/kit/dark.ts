import { OctahedronGeometry } from 'three';
import type { DefinitionFor } from '../../../src/simulation/content/schema.ts';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import { Brush, HALF, upTo } from './brush.ts';
import type { Flat, Point } from './brush.ts';
import { PAINT, archway, fenceRound, planks, rounded, steps } from './fairground.ts';
import { darkness, lightUp, moulding, palings, partitions, pierced, rails, room } from './rooms.ts';
import type { Hole, Lamp } from './rooms.ts';
import { roundWithGaps } from './rooms.ts';
import { Part, pick } from './part.ts';
import type { Detail } from './part.ts';
import { lettering } from './round.ts';

/** What every dark ride has: a station in front, black walls behind the outside, and lit rooms. */

type DarkRide = DefinitionFor<'dark-ride'>;
type Paint = string | ((x: number, y: number, z: number) => string);

export interface Plan {
  /** Half the width and depth of the whole plot. */
  readonly half: Flat;
  /** The outside of the building: its half width, its front and its back. */
  readonly side: number;
  readonly front: number;
  readonly back: number;
  /** Where the track goes in and out, and where people do. */
  readonly doors: Flat;
  readonly gates: Flat;
  /** The middle line of the track in the station. */
  readonly track: number;
  readonly high: number;
}

/** Reads the shape of the building from the definition, so that the two always agree. */
export function planOf({ size, interior, motion, entrance, exit }: DarkRide): Plan {
  if (!interior) throw new Error('A dark ride needs an interior');
  const xs = motion.track.map(([x]) => x);
  const gate = (x: number) => (x + 0.5) * 3 - size.width * 1.5;
  return {
    half: [size.width * 1.5, size.depth * 1.5],
    side: interior.to[0] + 0.2,
    front: interior.to[2] + 0.21,
    back: interior.from[2] - 0.21,
    doors: [Math.min(...xs), Math.max(...xs)],
    gates: [gate(entrance.x), gate(exit.x)],
    track: (motion.track[0] as Flat)[1],
    high: interior.to[1],
  };
}

/** The outside walls, with holes for the doors, and the dark behind them. */
export function outerWalls(
  part: Part,
  plan: Plan,
  {
    high,
    material = 'matte',
    colour,
    holes = [],
  }: {
    readonly high: number;
    readonly material?: MaterialName;
    readonly colour: Paint;
    readonly holes?: readonly Hole[];
  },
  detail: Detail,
): void {
  const cell = pick(detail, 1, 2, 6);
  const { side, front, back, doors } = plan;
  darkness(part, [-side + 0.05, 0.015, back + 0.05], [side - 0.05, plan.high + 0.1, front - 0.05]);
  const ways = doors.map((x): Hole => ({ from: [x - 1, 0], to: [x + 1, 2.7] }));
  part.add(material, pierced([-side, 0], [side, high], [...ways, ...holes], cell), {
    at: [0, 0, front],
    colour,
  });
  part.add(material, pierced([-side, 0], [side, high], [], cell), {
    at: [0, 0, back],
    turn: [0, Math.PI, 0],
    colour,
  });
  const deep = front - back;
  for (const face of [-1, 1]) {
    part.add(material, pierced([-deep / 2, 0], [deep / 2, high], [], cell), {
      at: [face * side, 0, (front + back) / 2],
      turn: [0, face * HALF, 0],
      colour,
    });
  }
}

export interface StationLook {
  /** The ground between the building and the fence. */
  readonly ground: string;
  readonly boards: string;
  readonly rail?: string;
  /** Iron palings in this colour. Left out, the fence is the usual white railings. */
  readonly palings?: { readonly colour: string; readonly tip: string };
}

/** The track in front, a platform beside it, steps, a fence, and the ways in and out. */
export function station(
  part: Part,
  ride: DarkRide,
  plan: Plan,
  look: StationLook,
  detail: Detail,
): void {
  const { half, front, gates, track } = plan;
  const [edge, fence] = [half[1] - 0.35, half[0] - 0.25];
  part.box(
    'matte',
    [fence * 2 + 0.1, 0.1, edge - front],
    { at: [0, 0.03, (edge + front) / 2], colour: look.ground },
    pick(detail, 1.4, 3, 9),
  );
  rails(part, ride.motion, detail, (_x, z) => z > front - 0.35, {
    rail: look.rail ?? PAINT.steel,
    bed: '#2b2622',
  });
  const top = 0.42;
  const wide = Math.max(Math.abs(gates[0]), Math.abs(gates[1])) + 2.2;
  const [near, far] = [track + ride.motion.car.width / 2 + 0.16, edge - 0.85];
  const [middle, deep] = [(near + far) / 2, far - near];
  planks(part, [0, top, middle], [wide * 2, deep], look.boards, detail);
  for (const z of [near + 0.05, far - 0.05]) {
    part.box('wood', [wide * 2, top - 0.08, 0.1], { at: [0, top / 2, z], colour: PAINT.darkOak });
  }
  for (const x of [-wide, wide]) {
    part.box('wood', [0.1, top - 0.08, deep], { at: [x, top / 2, middle], colour: PAINT.darkOak });
  }
  if (detail < 2) {
    part.box('matte', [wide * 2 - 0.1, 0.012, 0.09], {
      at: [0, top + 0.004, near + 0.16],
      colour: PAINT.yellow,
    });
  }
  for (const x of gates) {
    steps(part, { x, front: edge - 0.15, back: far, width: 1.5, top }, look.boards, detail);
  }
  const inner: Flat[][] = [];
  let from = -wide;
  for (const x of [...gates].sort((a, b) => a - b)) {
    inner.push([
      [from, far - 0.06],
      [x - 0.85, far - 0.06],
    ]);
    from = x + 0.85;
  }
  inner.push([
    [from, far - 0.06],
    [wide, far - 0.06],
  ]);
  if (look.palings) {
    palings(part, inner, { ...look.palings, high: 1.35, every: 0.3 }, detail);
    palings(
      part,
      roundWithGaps(
        fence,
        edge,
        [...gates].sort((a, b) => a - b),
        0.8,
      ),
      { ...look.palings, every: 0.3 },
      detail,
    );
  } else {
    fenceRound(part, fence, edge, gates, detail);
    for (const run of inner) {
      const [a, b] = run as [Flat, Flat];
      moulding(part, a, b, 1.35, [0.07, 0.07], PAINT.white, 'metal');
      if (detail === 2) continue;
      const count = Math.max(1, Math.round((b[0] - a[0]) / 0.75));
      for (const post of upTo(count + 1)) {
        part.box('metal', [0.05, 1.35, 0.05], {
          at: [a[0] + ((b[0] - a[0]) * post) / count, 0.68, a[1]],
          colour: PAINT.white,
        });
      }
    }
  }
  archway(part, [gates[0], 0, edge], true, detail);
  archway(part, [gates[1], 0, edge], false, detail);
}

export interface RoomLook {
  readonly floor: { readonly material: MaterialName; readonly colour: Paint };
  readonly ceiling: { readonly material: MaterialName; readonly colour: Paint };
  readonly walls: { readonly material: MaterialName; readonly colour: Paint };
  readonly rail?: string;
  readonly bed?: string;
}

/** The empty rooms: floor, ceiling, walls, the walls between scenes, and the track. */
export function rooms(part: Part, ride: DarkRide, look: RoomLook, detail: Detail): void {
  const { interior, motion } = ride;
  if (!interior) return;
  const plan = planOf(ride);
  const [from, to] = [interior.from as Point, interior.to as Point];
  const cell = pick(detail, 0.5, 1.1, 4);
  room(
    part,
    [from[0], 0.03, from[2]],
    to,
    look,
    plan.doors.map((at) => ({ side: 'front' as const, at, width: 2, top: 2.7 })),
    cell,
  );
  const isOuter = ([a, b]: readonly number[], [c, d]: readonly number[]) =>
    (a === c && Math.abs(a as number) > to[0]) ||
    (b === d && ((b as number) > to[2] || (b as number) < from[2]));
  const inner = motion.walls.filter((wall) => !isOuter(wall.from, wall.to));
  partitions(part, { ...motion, walls: inner }, look.walls.material, look.walls.colour, cell);
  rails(part, motion, detail, (_x, z) => z < plan.front - 0.05, {
    rail: look.rail ?? PAINT.steel,
    bed: look.bed ?? '#2b2622',
  });
}

/** Paints lamplight on to a set of moving parts, each as it is where its scene begins. */
export function litParts(
  parts: Readonly<Record<string, readonly [Part, Point]>>,
  lamps: readonly Lamp[],
  ambient: string,
): Record<string, Part> {
  return Object.fromEntries(
    Object.entries(parts).map(([name, [part, at]]) => [
      `inside-${name}`,
      lightUp(part, lamps, ambient, at),
    ]),
  );
}

/** Where each actor first stands, so that it is lit as its surroundings are. */
export function placesOf(ride: DarkRide): (name: string) => Point {
  const actors = ride.motion.scenes.flatMap((scene) => scene.actors);
  return (name) => {
    const actor = actors.find(({ part }) => part === `inside-${name}`);
    if (!actor) throw new Error(`No scene has an actor called ${name}`);
    const { x = 0, y = 0, z = 0 } = actor.keys?.[0] ?? {};
    return [x, y, z];
  };
}

/** Lights every named part where its scene has it. Parts that are not actors need a place. */
export function litActors(
  ride: DarkRide,
  parts: Readonly<Record<string, Part | readonly [Part, Point]>>,
  lamps: readonly Lamp[],
  ambient: string,
): Record<string, Part> {
  const place = placesOf(ride);
  return litParts(
    Object.fromEntries(
      Object.entries(parts).map(([name, value]) => [
        name,
        value instanceof Part ? ([value, place(name)] as const) : value,
      ]),
    ),
    lamps,
    ambient,
  );
}

/** A name on a board with a gold edge and a row of bulbs above and below. */
export function nameBoard(
  brush: Brush,
  at: Point,
  words: string,
  high: number,
  {
    board,
    letters,
    material = 'gloss',
    edge = PAINT.gold,
    bulbs = true,
    turn = 0,
    pad = 0.5,
  }: {
    readonly board?: string;
    readonly letters: string;
    readonly material?: MaterialName;
    readonly edge?: string;
    readonly bulbs?: boolean;
    readonly turn?: number;
    readonly pad?: number;
  },
): void {
  const { detail } = brush;
  const part = new Part();
  const wide = wordsWide(words, high);
  if (board !== undefined) {
    const size = [wide + pad * 2, high + pad * 1.1] as const;
    part.add('gold', rounded([size[0] + 0.14, size[1] + 0.14, 0.12], 0.05, detail), {
      at: [0, 0, -0.05],
      colour: edge,
    });
    part.add('gloss', rounded([size[0], size[1], 0.16], 0.05, detail), {
      at: [0, 0, -0.03],
      colour: board,
    });
    if (bulbs && detail < 2) {
      const count = Math.round(size[0] / 0.42);
      const lamps = new Brush(detail, part);
      for (const side of [-1, 1]) {
        for (const lamp of upTo(count + 1)) {
          lamps.ball(
            'bulb',
            [(lamp / count - 0.5) * size[0], side * (size[1] / 2 + 0.06), 0.05],
            0.045,
            PAINT.bulb,
          );
        }
      }
    }
  }
  spell(part, words, high, letters, material, detail);
  brush.part.join(part, { at, turn: [0, turn, 0] });
}

const wide = (letter: string) =>
  letter === '’' ? 1.7 : letter === ' ' ? 3 : letter === 'I' ? 2.2 : 5.6;

/** How wide some words are at a height. */
export const wordsWide = (words: string, high: number): number =>
  (([...words].reduce((sum, letter) => sum + wide(letter), 0) - 1.6) * high) / 6;

/** Words that may have an apostrophe in them, centred on the origin and facing +Z. */
export function spell(
  part: Part,
  words: string,
  high: number,
  colour: string,
  material: MaterialName,
  detail: Detail,
): void {
  const at = words.indexOf('’');
  const common = { height: high, colour, material };
  if (at < 0) return lettering(part, words, { at: [0, 0, 0.08], ...common }, detail);
  const [before, after] = [words.slice(0, at), words.slice(at + 1)];
  const [left, right] = [wordsWide(before, high), wordsWide(after, high)];
  const all = wordsWide(words, high);
  lettering(part, before, { at: [(left - all) / 2, 0, 0.08], ...common }, detail);
  lettering(part, after, { at: [(all - right) / 2, 0, 0.08], ...common }, detail);
  if (detail === 2) return;
  part.box(material, [high * 0.15, high * 0.32, high * 0.11], {
    at: [left - all / 2 + high * 0.27, high * 0.42, 0.08],
    turn: [0, 0, -0.2],
    colour,
  });
}

/** For the insides of buildings, which nobody ever sees from far away. */
export const insideBrush = (detail: Detail): Brush =>
  new Brush(detail, new Part(), pick(detail, 0, 0.09, 1.2));

/** Small stars, or any other specks of light, spread over an upright or level rectangle. */
export function stars(
  brush: Brush,
  from: Point,
  to: Point,
  count: number,
  colours: readonly string[] = ['#ffffff', '#bfe4ff', '#ffe6b0'],
  size = 0.022,
): void {
  for (const index of upTo(pick(brush.detail, count, Math.round(count / 2), 0))) {
    const [u, v] = [(index * 0.618) % 1, (index * 0.367 + 0.13) % 1];
    // On a level surface, both shares run along the ground.
    const w = from[1] === to[1] ? v : u;
    brush.part.add('glow', new OctahedronGeometry(size * (0.7 + ((index * 7) % 5) * 0.28)), {
      at: [
        from[0] + (to[0] - from[0]) * u,
        from[1] + (to[1] - from[1]) * v,
        from[2] + (to[2] - from[2]) * w,
      ],
      colour: colours[index % colours.length] as string,
    });
  }
}

/** Rock that covers a stretch of wall, standing out unevenly from it. A broken top is uneven too. */
export function crags(
  brush: Brush,
  from: Flat,
  to: Flat,
  [low, high]: Flat,
  deep: number,
  colour: Paint,
  side: 1 | -1 = 1,
  isBroken = false,
): void {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const [ax, az] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
  const cell = pick(brush.detail, 0.46, 0.9, 3);
  const [across, up] = [Math.ceil(long / cell), Math.ceil((high - low) / cell)];
  const lump = (a: number, b: number) =>
    0.5 +
    0.28 * Math.sin(a * 2.1 + b * 1.3) +
    0.22 * Math.sin(a * 4.7 - b * 3.1 + 1) +
    0.12 * Math.sin(b * 7.3 + a);
  brush.skin(
    'matte',
    [across / pick(brush.detail, 1, 0.55, 0.25), up / pick(brush.detail, 1, 0.55, 0.25)],
    (u, v) => {
      const along = u * long;
      const uneven = isBroken ? 0.62 + 0.5 * lump(along * 1.7 + from[1], 0) : 1;
      const y = low + (high - low) * v * uneven;
      const lean = isBroken ? 1 - v ** 4 * 1.1 : 1;
      const out = deep * lump(along + from[0], y + from[1]) * side * lean;
      return [from[0] + ax * along - az * out, y, from[1] + az * along + ax * out];
    },
    colour as string,
    side < 0,
  );
}
