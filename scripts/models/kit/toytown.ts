import { Path, Shape } from 'three';
import { Brush, HALF, upTo } from './brush.ts';
import type { Flat, Point } from './brush.ts';
import { cutout, tiles } from './buildings.ts';
import { PAINT } from './fairground.ts';
import { pick } from './part.ts';
import { lift, mixed } from './play.ts';

/** Little houses for toy towns, some of which have a tunnel going through them. */

export interface House {
  /** Along X, along Z, and up to the eaves. */
  readonly size: Point;
  readonly walls: string;
  readonly roof: string;
  readonly trim: string;
  readonly door?: string;
  /** How much higher the ridge is than the eaves. The ridge goes along Z. */
  readonly rise?: number;
  /** A round hole through both ends: its radius, and the height of its middle. */
  readonly hole?: Flat;
  readonly chimney?: boolean;
}

/** An end wall with its gable, facing +Z, with a hole for a tunnel if there is one. */
function endWall([wide, , high]: Point, rise: number, hole?: Flat): Shape {
  const x = wide / 2;
  const shape = new Shape();
  shape
    .moveTo(-x, 0)
    .lineTo(x, 0)
    .lineTo(x, high)
    .lineTo(0, high + rise)
    .lineTo(-x, high);
  shape.closePath();
  if (hole) {
    const round = new Path();
    round.absarc(0, hole[1], hole[0], 0, Math.PI * 2, true);
    shape.holes.push(round);
  }
  return shape;
}

/** A crooked little window with lit panes, a frame and a box of flowers. */
export function cosyWindow(
  brush: Brush,
  at: Point,
  turn: number,
  [wide, high]: Flat,
  trim: string,
  flowers?: string,
): void {
  if (!brush.isNear) return;
  const own = brush.fresh();
  own.box('wood', [0, 0, 0], [wide + 0.16, high + 0.16, 0.1], trim);
  own.box('bulb', [0, 0, 0.035], [wide, high, 0.06], '#ffe6a8');
  own.box('wood', [0, 0, 0.07], [0.05, high, 0.04], trim);
  own.box('wood', [0, 0, 0.07], [wide, 0.05, 0.04], trim);
  if (flowers !== undefined) {
    own.box('wood', [0, -high / 2 - 0.13, 0.14], [wide + 0.1, 0.17, 0.22], '#9a6a40');
    for (const index of upTo(pick(brush.detail, 5, 3, 0))) {
      const x = (index / 4 - 0.5) * wide;
      own.bead('leaf', [x, -high / 2 + 0.0, 0.14], 0.1, '#5a9c45');
      own.bead('gloss', [x + 0.03, -high / 2 + 0.09, 0.18], 0.065, flowers);
    }
  }
  brush.put(own, at, turn);
}

export function house(brush: Brush, at: Point, turn: number, spec: House): void {
  const { size, walls, roof, trim, door, rise = size[0] * 0.55, hole, chimney = true } = spec;
  const { detail } = brush;
  const [wide, deep, high] = size;
  const own = brush.fresh();
  for (const end of [-1, 1]) {
    own.part.add('matte', cutout(endWall(size, rise, hole), 0.12, detail), {
      at: [0, 0, end * (deep / 2) - (end > 0 ? 0.12 : 0)],
      colour: walls,
    });
    own.box('matte', [end * (wide / 2 - 0.06), high / 2, 0], [0.12, high, deep - 0.02], walls);
    // Painted corners, and a stone foot.
    for (const z of [-1, 1]) {
      own.box('wood', [end * (wide / 2), high / 2, z * (deep / 2)], [0.16, high, 0.16], trim);
    }
    own.box('matte', [end * (wide / 2 + 0.02), 0.16, 0], [0.14, 0.32, deep + 0.06], '#a9a49c');
    // The roof, which hangs over on every side.
    const [low, out]: [number, number] = [high - 0.24 * (rise / (wide / 2)), wide / 2 + 0.24];
    const z = deep / 2 + 0.24;
    const corner = (dx: number, y: number, dz: number): Point => [dx, y, dz];
    const [a, b] = [corner(end * out, low, end * z), corner(end * out, low, -end * z)];
    const [c, d] = [corner(0, high + rise, end * z), corner(0, high + rise, -end * z)];
    if (detail < 2) {
      tiles(
        own.part,
        {
          eave: [a, b],
          ridge: [c, d],
          rows: pick(detail, 6, 4, 1),
          tile: pick(detail, 0.42, 0.7, 1),
          material: 'gloss',
          colour: roof,
          round: true,
        },
        detail,
      );
    }
    const plain = (down: number, colour: string, flip: boolean) =>
      own.skin(
        'matte',
        [1, 1],
        (u, v) => lift(mixed(mixed(a, b, u), mixed(c, d, u), v), down),
        colour,
        flip,
      );
    plain(detail === 2 ? 0.02 : -0.02, roof, false);
    plain(-0.06, trim, true);
    // Boards along the edges of the gable.
    for (const side of [-1, 1]) {
      own.rod('wood', [side * out, low - 0.02, end * z], [0, high + rise, end * z], 0.06, trim);
    }
    if (hole) {
      own.hoop('gloss', [0, hole[1], end * (deep / 2 + 0.04)], [hole[0] + 0.05, 0.1], trim);
    }
  }
  own.rod(
    'wood',
    [0, high + rise + 0.05, -deep / 2 - 0.26],
    [0, high + rise + 0.05, deep / 2 + 0.26],
    0.08,
    trim,
  );
  if (door !== undefined) {
    own.box('wood', [0, 0.72, deep / 2 + 0.03], [0.86, 1.44, 0.08], trim);
    own.box('wood', [0, 0.7, deep / 2 + 0.07], [0.7, 1.32, 0.08], door);
    own.can('wood', [0, 1.36, deep / 2 + 0.07], [0.35, 0.35, 0.08], door, [HALF, 0, 0]);
    own.bead('gold', [0.24, 0.72, deep / 2 + 0.14], 0.05, PAINT.gold);
    own.box('matte', [0, 0.06, deep / 2 + 0.3], [1.0, 0.12, 0.45], '#bdb7ad');
  }
  if (chimney) {
    const x = wide * 0.24;
    own.box('matte', [x, high + rise * 0.9, -deep * 0.2], [0.34, 0.95, 0.34], '#b5654a');
    own.can('matte', [x, high + rise * 0.9 + 0.58, -deep * 0.2], [0.1, 0.13, 0.26], '#d8875f');
  }
  brush.put(own, at, turn);
}

/** A street lamp with a round shade. */
export function streetLamp(brush: Brush, at: Point, high: number, colour: string): void {
  brush.can('metal', lift(at, 0.1), [0.1, 0.17, 0.2], colour);
  brush.rod('metal', at, lift(at, high), 0.045, colour);
  brush.ball('bulb', lift(at, high + 0.16), 0.19, PAINT.bulb);
  brush.can('metal', lift(at, high + 0.36), [0.04, 0.2, 0.1], colour);
}
