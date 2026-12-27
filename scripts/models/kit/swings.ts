import { CylinderGeometry, SphereGeometry } from 'three';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import {
  PAINT,
  bar,
  lathe,
  planks,
  railings,
  ring,
  rounded,
  sheet,
  steps,
  tube,
} from './fairground.ts';
import { Part, pick } from './part.ts';
import type { Detail } from './part.ts';
import { along, around, blob, lettering, polar, spark } from './round.ts';
import type { Point } from './round.ts';

/** Shapes that swing rides and pendulums share: name boards, boarding decks, frames and gardens. */

const FLAT: Point = [Math.PI / 2, 0, 0];

/** A hoop that lies level round the middle. */
export function level(
  part: Part,
  material: MaterialName,
  radius: number,
  thick: number,
  y: number,
  colour: string,
  detail: Detail,
): void {
  part.add(material, ring(radius, thick, detail), { at: [0, y, 0], turn: FLAT, colour });
}

/** Small bulbs round a level circle, light enough to use by the hundred. */
export function halo(
  part: Part,
  radius: number,
  y: number,
  count: number,
  size: number,
  detail: Detail,
): void {
  around(count, (angle) => spark(part, polar(angle, radius, y), size, detail));
}

/** Small bulbs spaced out along a line, with none at its ends. */
export function lights(
  part: Part,
  from: Point,
  to: Point,
  count: number,
  size: number,
  detail: Detail,
): void {
  for (let index = 1; index < count; index++)
    spark(part, along(from, to, index / count), size, detail);
}

export interface NameBoard {
  /** The middle of the board. */
  readonly at: Point;
  /** Height of the letters. */
  readonly high: number;
  readonly board: string;
  readonly trim: string;
  readonly ink: string;
  readonly inkIs?: MaterialName;
  readonly posts: string;
  readonly turn?: number;
}

/** How wide the board for a name is. */
export const boardWide = (text: string, high: number): number =>
  ([...text].reduce((sum, letter) => sum + (letter === ' ' ? 3 : letter === 'I' ? 2.2 : 5.6), 0) *
    high) /
    6 +
  0.5;

/** The Ride's name on a board with two posts, a gilded edge and bulbs along the top. */
export function nameBoard(
  part: Part,
  text: string,
  { at, high, board, trim, ink, inkIs = 'gold', posts, turn = 0 }: NameBoard,
  detail: Detail,
): void {
  const sign = new Part();
  const [wide, tall] = [boardWide(text, high), high * 2];
  for (const side of [-1, 1]) {
    const x = side * (wide / 2 - 0.35);
    bar(sign, 'gloss', [x, -at[1], -0.1], [x, tall / 2 + 0.12, -0.1], 0.07, posts, detail);
    if (detail < 2)
      sign.add('gold', blob(1), { at: [x, tall / 2 + 0.16, -0.1], size: 0.11, colour: PAINT.gold });
  }
  sign.add('gloss', rounded([wide + 0.14, tall + 0.14, 0.1], 0.05, detail), { colour: trim });
  sign.add('gloss', rounded([wide, tall, 0.12], 0.05, detail), {
    at: [0, 0, 0.012],
    colour: board,
  });
  lettering(sign, text, { at: [0, 0, 0.1], height: high, colour: ink, material: inkIs }, detail);
  if (detail < 2) {
    const count = Math.round(wide / 0.3);
    for (let index = 0; index <= count; index++)
      spark(sign, [(index / count - 0.5) * wide, tall / 2 + 0.1, 0.03], 0.042, detail);
  }
  part.join(sign, { at, turn: [0, turn, 0] });
}

/** A deck in front of a pendulum, with steps at both doors, posts under it and railings. */
export function frontDeck(
  part: Part,
  {
    top,
    half,
    back,
    front,
    foot,
    doors,
    boards = PAINT.pine,
    timber = PAINT.darkOak,
  }: {
    top: number;
    /** Half of its width. */
    half: number;
    /** Where its back and front edges are. */
    back: number;
    front: number;
    /** Where the steps reach the ground. */
    foot: number;
    doors: readonly [number, number];
    boards?: string;
    timber?: string;
  },
  detail: Detail,
): void {
  planks(part, [0, top, (back + front) / 2], [half * 2, front - back], boards, detail);
  part.box('wood', [half * 2, 0.2, 0.09], { at: [0, top - 0.18, front - 0.06], colour: timber });
  part.box('wood', [half * 2, 0.2, 0.09], { at: [0, top - 0.18, back + 0.06], colour: timber });
  const posts = pick(detail, Math.round(half), Math.round(half), 1);
  for (let index = 0; index <= posts; index++) {
    const x = (index / posts - 0.5) * (half * 2 - 0.2);
    for (const z of [back + 0.1, front - 0.12])
      part.box('wood', [0.15, top - 0.1, 0.15], { at: [x, (top - 0.1) / 2, z], colour: timber });
  }
  for (const x of doors) {
    steps(part, { x, front: foot, back: front, width: 1.5, top }, boards, detail);
    railings(
      part,
      [-0.8, 0.8].map(
        (side) =>
          [
            [x + side, 0.05, foot - 0.05],
            [x + side, top, front],
          ] as [Point, Point],
      ),
      detail,
    );
  }
  const [left, right] = [Math.min(...doors), Math.max(...doors)];
  const edge = half - 0.06;
  railings(
    part,
    [
      [
        [left + 0.8, top, front - 0.02],
        [right - 0.8, top, front - 0.02],
      ],
      [
        [-edge, top, back + 0.08],
        [-edge, top, front - 0.02],
        ...(left - 0.8 > -edge + 0.2 ? [[left - 0.8, top, front - 0.02] as Point] : []),
      ],
      [
        [edge, top, back + 0.08],
        [edge, top, front - 0.02],
        ...(right + 0.8 < edge - 0.2 ? [[right + 0.8, top, front - 0.02] as Point] : []),
      ],
    ],
    detail,
  );
}

/** Bulbs along both legs of a frame, just proud of them. */
export function legLights(
  part: Part,
  { top, foot, out, count }: { top: Point; foot: Point; out: number; count: number },
  detail: Detail,
): void {
  if (detail === 2) return;
  const face = Math.sign(foot[2]) * out;
  for (const side of [-1, 1])
    lights(
      part,
      [foot[0] * side, foot[1], foot[2] + face],
      // The legs are thinner at the top.
      [top[0], top[1], top[2] + face * 0.76],
      count,
      0.06,
      detail,
    );
}

/** Soft round puffs that make a cloud. Each is a place and a size. */
export function cloud(
  part: Part,
  puffs: readonly (readonly [number, number, number, number])[],
  colour: string | ((y: number) => string),
  detail: Detail,
  squash = 0.8,
): void {
  for (const [index, [x, y, z, size]] of puffs.entries()) {
    if (detail === 2 && index % 2) continue;
    part.add('matte', blob(detail, 22), {
      at: [x, y, z],
      size: [size, size * squash, size],
      colour: typeof colour === 'string' ? colour : (_, height) => colour(height),
    });
  }
}

/** A flower with round petals, facing up from the origin of its own size. */
export function flower(
  {
    petals,
    colour,
    eye,
    rows = 1,
    cup = 0.25,
  }: { petals: number; colour: string; eye: string; rows?: number; cup?: number },
  detail: Detail,
): Part {
  const part = new Part();
  if (detail === 2) {
    // From far away it is one round spot of its colour.
    part.add('gloss', new SphereGeometry(1, 6, 3), { size: [0.86, 0.12, 0.86], colour });
    return part;
  }
  for (let row = 0; row < rows; row++) {
    const [reach, tilt] = [0.56 - row * 0.13, cup + row * 0.38];
    around(
      petals,
      (angle) => {
        const petal = new Part();
        petal.add('gloss', new SphereGeometry(1, pick(detail, 10, 7, 5), pick(detail, 7, 5, 4)), {
          at: [0, 0, reach],
          size: [Math.min(0.32, 1.9 / petals), 0.055, 0.46 - row * 0.06],
          colour,
        });
        const lifted = new Part().join(petal, { turn: [-tilt, 0, 0] });
        part.join(lifted, { turn: [0, angle, 0], at: [0, 0.03 * row, 0] });
      },
      row * 0.5,
    );
  }
  part.add('gloss', new SphereGeometry(1, pick(detail, 14, 8, 6), pick(detail, 9, 6, 4)), {
    at: [0, 0.07, 0],
    size: [0.24, 0.13, 0.24],
    colour: eye,
  });
  return part;
}

/** Padded bars over both shoulders, for seats that go a long way over. The seat faces -Z. */
export function harness(seat: Part, colour: string, detail: Detail, back = 0.92): void {
  if (detail === 2) return;
  for (const side of [-1, 1])
    seat.add(
      'gloss',
      tube(
        [
          [side * 0.2, back, 0.24],
          [side * 0.2, back, 0],
          [side * 0.2, 0.74, -0.2],
          [side * 0.19, 0.42, -0.25],
          [side * 0.12, 0.24, -0.26],
        ],
        0.043,
        1,
      ),
      { colour },
    );
  seat.add('gloss', rounded([0.34, 0.08, 0.1], 0.03, 1), { at: [0, 0.23, -0.26], colour });
}

/** A round-ended post with bands of colour, such as a mooring post or a painted pole. */
export function bandedPost(
  part: Part,
  [x, y, z]: Point,
  height: number,
  radius: number,
  colours: readonly [string, string],
  detail: Detail,
): void {
  const sides = pick(detail, 18, 10, 6);
  part.add(
    'gloss',
    lathe(
      [
        [radius * 1.25, 0],
        [radius * 1.2, 0.12],
        [radius, 0.16],
        [radius, height - radius],
        [radius * 0.8, height - radius * 0.4],
        [radius * 0.4, height - radius * 0.08],
        [0, height],
      ],
      sides,
    ),
    { at: [x, y, z], colour: colours[0] },
  );
  if (detail === 2) return;
  for (const share of [0.3, 0.62])
    part.add('gloss', new CylinderGeometry(radius * 1.03, radius * 1.03, height * 0.14, sides), {
      at: [x, y + height * share, z],
      colour: colours[1],
    });
}

/** Points from one place to another that sag in the middle, for bunting, ropes and chains. */
export const sagging = (from: Point, to: Point, drop: number, count: number): Point[] =>
  Array.from({ length: count + 1 }, (_, index) => {
    const share = index / count;
    const [x, y, z] = along(from, to, share);
    return [x, y - drop * 4 * share * (1 - share), z];
  });

/** A chain with real links, each a quarter turn from the last. */
export function links(
  part: Part,
  path: readonly Point[],
  size: number,
  colour: string,
  detail: Detail,
): void {
  if (detail === 2) {
    part.add('metal', tube(path, size * 0.4, 2), { colour });
    return;
  }
  for (let index = 1; index < path.length; index++) {
    const [from, to] = [path[index - 1] as Point, path[index] as Point];
    const length = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const count = Math.max(1, Math.round(length / (size * 1.55)));
    for (let link = 0; link < count; link++) {
      const [a, b] = [along(from, to, link / count), along(from, to, (link + 1) / count)];
      const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const long = Math.hypot(dx, dy, dz);
      const one = new Part();
      const half = long / 2 + size * 0.2;
      const round: Point[] = [
        [0, -half, 0],
        [size * 0.42, -half * 0.55, 0],
        [size * 0.42, half * 0.55, 0],
        [0, half, 0],
        [-size * 0.42, half * 0.55, 0],
        [-size * 0.42, -half * 0.55, 0],
      ];
      const shape = tube(round, size * 0.15, 1, true);
      one.add('metal', shape, { turn: [0, (link + index) % 2 ? Math.PI / 2 : 0, 0], colour });
      const lean = Math.acos(Math.min(1, Math.max(-1, dy / long)));
      const tipped = new Part().join(one, { turn: [lean, 0, 0] });
      part.join(tipped, { at: along(a, b, 0.5), turn: [0, Math.atan2(dx, dz), 0] });
    }
  }
}

/** A painted board cut into curling waves, with foam along its crests. It runs along X. */
export function waveBoard(
  part: Part,
  {
    half,
    z,
    high,
    colour,
    shift = 0,
    pitch = 1.8,
    middle = 0,
    foam = PAINT.white,
  }: {
    half: number;
    z: number;
    high: number;
    colour: string;
    shift?: number;
    pitch?: number;
    middle?: number;
    foam?: string;
  },
  detail: Detail,
): void {
  const steps_ = Math.round((half * 2 * pick(detail, 18, 9, 4)) / pitch);
  for (const back of [false, true]) {
    const face = back ? -0.035 : 0.035;
    const strip = (low: number, tall: number, out: number) =>
      sheet(
        steps_,
        1,
        (u, v) => {
          const x = (u - 0.5) * half * 2;
          const roll = (((x / pitch + shift) % 1) + 1) % 1;
          const crest = roll < 0.72 ? (roll / 0.72) ** 1.8 : 1 - ((roll - 0.72) / 0.28) ** 0.8;
          // The board runs out to nothing at both ends.
          const end = Math.min(1, (1 - Math.abs(u * 2 - 1)) * 5);
          const top = high * (0.6 + 0.4 * crest) * (0.35 + 0.65 * end);
          const y = low < 0 ? top + low + v * tall : 0.06 + v * (top - 0.06);
          return [middle + x + crest * (y / high) * 0.12 * pitch, y, z + face * out];
        },
        back,
      );
    part.add('gloss', strip(0, 0, 1), { colour });
    if (detail < 2) part.add('gloss', strip(-0.03, 0.12, 1.3), { colour: foam });
  }
}

/**
 * A bench across a swinging boat, for riders who face the middle, with a footboard and a lap bar.
 * `x` and `y` are the middle of the seat.
 */
export function benchRow(
  part: Part,
  { x, y, width, seats }: { x: number; y: number; width: number; seats: number },
  { pad, wood, trim }: { pad: string; wood: string; trim: string },
  detail: Detail,
): void {
  const back = Math.sign(x);
  part.add('gloss', rounded([0.44, 0.1, width], 0.04, detail), {
    at: [x - back * 0.03, y - 0.05, 0],
    colour: pad,
  });
  part.add('wood', rounded([0.08, 0.72, width + 0.08], 0.03, detail), {
    at: [x + back * 0.33, y + 0.22, 0],
    turn: [0, 0, -back * 0.12],
    colour: wood,
  });
  part.box('wood', [0.4, 0.3, width], { at: [x, y - 0.25, 0], colour: wood });
  for (let seat = 0; seat < seats; seat++) {
    const z = ((seat + 0.5) / seats - 0.5) * width;
    part.add('gloss', rounded([0.1, 0.62, width / seats - 0.03], 0.045, detail === 0 ? 1 : 2), {
      at: [x + back * 0.25, y + 0.27, z],
      turn: [0, 0, -back * 0.12],
      colour: pad,
    });
  }
  if (detail === 2) return;
  bar(
    part,
    'gold',
    [x + back * 0.3, y + 0.62, -width / 2],
    [x + back * 0.3, y + 0.62, width / 2],
    0.032,
    trim,
    detail,
  );
  const reach = x - back * 0.36;
  part.add(
    'metal',
    tube(
      [
        [x + back * 0.1, y - 0.05, -width / 2 - 0.05],
        [reach, y + 0.24, -width / 2 - 0.02],
        [reach, y + 0.27, 0],
        [reach, y + 0.24, width / 2 + 0.02],
        [x + back * 0.1, y - 0.05, width / 2 + 0.05],
      ],
      0.028,
      detail,
    ),
    { colour: PAINT.steel },
  );
}

/** A log from one place to another, with rough bark and pale sawn ends. */
export function trunk(
  part: Part,
  from: Point,
  to: Point,
  thick: number,
  detail: Detail,
  bark = '#7a5233',
): void {
  const [dx, dy, dz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const long = Math.hypot(dx, dy, dz);
  const sides = pick(detail, 16, 9, 6);
  const rows = pick(detail, Math.max(3, Math.round(long * 1.6)), 3, 1);
  const log = new Part();
  log.add(
    'wood',
    sheet(
      sides * (detail === 0 ? 2 : 1),
      rows,
      (u, v) => {
        const angle = u * Math.PI * 2;
        const y = (v - 0.5) * long;
        const rough =
          1 + (detail === 2 ? 0 : 0.05 * Math.sin(angle * 9 + y * 2.1) + 0.03 * Math.sin(y * 3.7));
        return [
          Math.sin(angle) * thick * rough * (1.06 - v * 0.12),
          y,
          Math.cos(angle) * thick * rough * (1.06 - v * 0.12),
        ];
      },
      false,
    ),
    { colour: bark, vary: 0.08 },
  );
  for (const end of [-1, 1])
    for (const [size, colour, out] of [
      [1, '#dcb27a', 0],
      [0.62, '#c08d54', 0.006],
      [0.34, '#dcb27a', 0.012],
    ] as const) {
      if (detail === 2 && size < 1) continue;
      log.add('wood', new CylinderGeometry(thick * size, thick * size, 0.05, sides), {
        at: [0, end * (long / 2 - 0.012 + out), 0],
        colour,
      });
    }
  const lean = Math.acos(Math.min(1, Math.max(-1, dy / long)));
  part.join(new Part().join(log, { turn: [lean, 0, 0] }), {
    at: along(from, to, 0.5),
    turn: [0, Math.atan2(dx, dz), 0],
  });
}

/** A seagull that stands and looks about. Its feet are at the origin, and it faces +Z. */
export function gull(detail: Detail): Part {
  const part = new Part();
  if (detail === 2) {
    part.add('gloss', blob(2), { at: [0, 0.3, 0], size: [0.13, 0.17, 0.27], colour: PAINT.white });
    return part;
  }
  part.add('gloss', blob(detail, 14), {
    at: [0, 0.29, -0.02],
    turn: [0.25, 0, 0],
    size: [0.13, 0.14, 0.27],
    colour: PAINT.white,
  });
  part.add('gloss', blob(1), {
    at: [0, 0.42, 0.13],
    size: [0.075, 0.13, 0.08],
    colour: PAINT.white,
  });
  part.add('gloss', blob(detail, 12), { at: [0, 0.53, 0.17], size: 0.095, colour: PAINT.white });
  part.add('gloss', blob(1), {
    at: [0, 0.505, 0.29],
    size: [0.025, 0.03, 0.075],
    colour: '#f0a52c',
  });
  for (const side of [-1, 1]) {
    part.add('gloss', blob(1), {
      at: [side * 0.115, 0.31, -0.08],
      turn: [0.15, 0, 0],
      size: [0.035, 0.1, 0.27],
      colour: '#8f9aa8',
    });
    part.add('gloss', blob(1), {
      at: [side * 0.075, 0.555, 0.215],
      size: 0.018,
      colour: '#15130f',
    });
    bar(part, 'gloss', [side * 0.055, 0, 0.02], [side * 0.05, 0.2, 0], 0.012, '#f0a52c', 2);
    part.box('gloss', [0.07, 0.015, 0.1], { at: [side * 0.055, 0.008, 0.05], colour: '#f0a52c' });
  }
  return part;
}

/** Two rows of seats that share one back, for riders who face out along +Z and -Z. */
export function doubleBench(
  part: Part,
  { y, z, width, seats }: { y: number; z: number; width: number; seats: number },
  { pad, wood, over }: { pad: string; wood: string; over?: string },
  detail: Detail,
): void {
  for (const side of [-1, 1]) {
    part.box('wood', [width + 0.06, 0.1, 0.46], { at: [0, y - 0.13, side * z], colour: wood });
    if (detail === 2) {
      part.box('gloss', [width, 0.62, 0.1], { at: [0, y + 0.27, side * (z - 0.25)], colour: pad });
      continue;
    }
    for (let seat = 0; seat < seats; seat++) {
      const x = ((seat + 0.5) / seats - 0.5) * width;
      part.add('gloss', rounded([width / seats - 0.05, 0.09, 0.44], 0.035, 1), {
        at: [x, y - 0.045, side * z],
        colour: pad,
      });
      part.add('gloss', rounded([width / seats - 0.05, 0.64, 0.08], 0.03, 1), {
        at: [x, y + 0.29, side * (z - 0.25)],
        colour: pad,
      });
      if (!over) continue;
      const belt = new Part();
      harness(belt, over, detail, 0.86);
      part.join(belt, { at: [x, y, side * z], turn: [0, side > 0 ? Math.PI : 0, 0] });
    }
    if (over) continue;
    // One lap bar for the whole row, on an arm at each end.
    const [edge, out] = [width / 2 + 0.03, side * (z + 0.34)];
    part.add(
      'metal',
      tube(
        [
          [-edge, y - 0.06, side * (z - 0.1)],
          [-edge + 0.02, y + 0.2, out],
          [-edge + 0.18, y + 0.27, out],
          [0, y + 0.27, out],
          [edge - 0.18, y + 0.27, out],
          [edge - 0.02, y + 0.2, out],
          [edge, y - 0.06, side * (z - 0.1)],
        ],
        0.028,
        detail,
      ),
      { colour: PAINT.steel },
    );
  }
}
