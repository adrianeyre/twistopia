import { Brush, HALF, TAU, circle, curved, outline, upTo } from './brush.ts';
import type { Flat, Point } from './brush.ts';
import { PAINT } from './fairground.ts';
import { pick } from './part.ts';

/** Stone walls, towers, torches and banners, for castles and forts. */

export interface Stone {
  /** Three shades of one stone, the middle one first. */
  readonly shades: readonly [string, string, string];
  /** What the caps, ledges and window frames are made of. */
  readonly trim: string;
}

const shade = ({ shades }: Stone, index: number): string => shades[index % 3] as string;

/** Shades a plain wall in courses, so that it looks built even from far away. */
export const courses =
  (stone: Stone, high = 0.5) =>
  (x: number, y: number, z: number): string => {
    const row = Math.floor(y / high);
    return shade(stone, Math.abs(Math.floor((x + z + (row % 2) * 0.7) / 1.4) * 5 + row * 7));
  };

/** Single blocks that stand out here and there from a wall that runs from one place to another. */
export function blocks(
  brush: Brush,
  from: Flat,
  to: Flat,
  [low, high]: Flat,
  count: number,
  stone: Stone,
  isClear: (along: number, y: number) => boolean = () => true,
): void {
  if (!brush.isNear) return;
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const yaw = Math.atan2(-(to[1] - from[1]), to[0] - from[0]);
  for (const index of upTo(pick(brush.detail, count, Math.round(count * 0.4), 0))) {
    const [u, v] = [(index * 0.618 + 0.07) % 1, (index * 0.367 + 0.21) % 1];
    const y = low + Math.round(((high - low) * v) / 0.36) * 0.36;
    if (!isClear(u * long, y)) continue;
    const wide = 0.45 + ((index * 7) % 5) * 0.08;
    brush.part.box('matte', [wide, 0.3, 0.1], {
      at: [from[0] + (to[0] - from[0]) * u, y, from[1] + (to[1] - from[1]) * u],
      turn: [0, yaw, 0],
      colour: shade(stone, index),
      vary: 0.08,
    });
  }
}

/** The teeth along the top of a wall, on a ledge. */
export function battlements(
  brush: Brush,
  from: Flat,
  to: Flat,
  y: number,
  stone: Stone,
  { high = 0.75, thick = 0.4, wide = 0.7 } = {},
): void {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const yaw = Math.atan2(-(to[1] - from[1]), to[0] - from[0]);
  const count = Math.max(2, Math.round(long / (wide * 1.75)));
  const own = brush.fresh();
  own.part.box('matte', [long, 0.22, thick + 0.16], { colour: stone.trim, at: [0, 0.05, 0] });
  own.part.box('matte', [long, high * 0.45, thick], {
    colour: stone.shades[0],
    at: [0, 0.1 + high * 0.225, 0],
  });
  for (const tooth of upTo(count)) {
    const x = ((tooth + 0.5) / count - 0.5) * long;
    own.box('matte', [x, high * 0.72, 0], [wide, high * 0.62, thick], shade(stone, tooth));
    if (brush.isNear) {
      own.part.box('matte', [wide + 0.1, 0.08, thick + 0.1], {
        at: [x, high * 1.05, 0],
        colour: stone.trim,
      });
    }
  }
  brush.part.join(own.part, {
    at: [(from[0] + to[0]) / 2, y, (from[1] + to[1]) / 2],
    turn: [0, yaw, 0],
  });
}

/** A round tower with teeth round the top. Give it a roof colour for a pointed roof as well. */
export function roundTower(
  brush: Brush,
  [x, y, z]: Point,
  [radius, high]: Flat,
  stone: Stone,
  roof?: { readonly colour: string; readonly peak: number },
): void {
  const own = brush.fresh();
  const sides = pick(brush.detail, 24, 14, 8);
  const paint = courses(stone);
  own.turned(
    'matte',
    [0, 0, 0],
    [
      [radius * 1.12, 0],
      [radius * 1.02, high * 0.12],
      [radius, high * 0.4],
      [radius, high * 0.7],
      [radius, high - 0.5],
      [radius * 1.18, high],
    ],
    (px, py, pz) => paint(Math.atan2(px, pz) * radius, py, 0),
  );
  own.can('matte', [0, high + 0.1, 0], [radius * 1.24, radius * 1.24, 0.22], stone.trim);
  const teeth = pick(brush.detail, 9, 9, 5);
  for (const [index, [px, , pz]] of circle(teeth, radius * 1.1).entries()) {
    own.box(
      'matte',
      [px, high + 0.5, pz],
      [(radius * 1.1 * TAU) / teeth / 1.7, 0.62, radius * 0.24],
      shade(stone, index),
      [0, Math.atan2(px, pz), 0],
    );
  }
  if (brush.isNear) {
    for (const index of upTo(pick(brush.detail, Math.round(high * radius * 2.4), 8, 0))) {
      const angle = index * 2.4;
      const py = 0.7 + ((index * 0.618) % 1) * (high - 1.6);
      own.part.box('matte', [0.46, 0.28, 0.1], {
        at: [Math.sin(angle) * radius * 1.01, py, Math.cos(angle) * radius * 1.01],
        turn: [0, angle, 0],
        colour: shade(stone, index),
        vary: 0.08,
      });
    }
  }
  if (roof) {
    const wide = radius * 0.98;
    own.turned(
      'gloss',
      [0, high + 0.18, 0],
      [
        [wide * 1.1, 0],
        [wide * 0.98, roof.peak * 0.12],
        [wide * 0.62, roof.peak * 0.42],
        [wide * 0.26, roof.peak * 0.78],
        [0, roof.peak],
      ],
      roof.colour,
    );
    for (const ring of upTo(pick(brush.detail, 5, 3, 0))) {
      const share = 0.12 + ring * 0.16;
      own.part.add('gloss', new Brush(brush.detail).ringOf(wide * (1.02 - share), 0.035, sides), {
        at: [0, high + 0.18 + roof.peak * share, 0],
        turn: [HALF, 0, 0],
        colour: roof.colour,
        vary: 0.15,
      });
    }
    own.ball('gold', [0, high + 0.2 + roof.peak, 0], 0.12, PAINT.gold);
  }
  brush.put(own, [x, y, z]);
}

/** A tall narrow window with a pointed top and a light in it, facing +Z. */
export function lancet(
  brush: Brush,
  at: Point,
  [wide, high]: Flat,
  stone: Stone,
  turn = 0,
  light = PAINT.bulb,
): void {
  const own = brush.fresh();
  const arch = (w: number, h: number): Flat[] => [
    [-w / 2, 0],
    [w / 2, 0],
    [w / 2, h * 0.68],
    [w * 0.33, h * 0.86],
    [0, h],
    [-w * 0.33, h * 0.86],
    [-w / 2, h * 0.68],
  ];
  own.cut('matte', outline(arch(wide + 0.24, high + 0.2)), 0.12, [0, -0.1, 0], stone.trim);
  own.cut('bulb', outline(arch(wide, high)), 0.13, [0, 0, 0.01], light);
  if (brush.isNear) {
    own.box('metal', [0, high * 0.48, 0.15], [0.04, high * 0.94, 0.03], '#2b2a30');
    own.box('metal', [0, high * 0.5, 0.15], [wide, 0.04, 0.03], '#2b2a30');
  }
  brush.put(own, at, turn);
}

/** A burning torch on a bracket, facing +Z from a wall. */
export function torch(brush: Brush, at: Point, turn = 0, size = 1): void {
  const own = brush.fresh();
  own.box('metal', [0, 0, 0.03], [0.12, 0.3, 0.05], '#3a3640');
  own.rod('metal', [0, -0.05, 0.05], [0, -0.02, 0.26], 0.025, '#3a3640');
  own.can('wood', [0, 0.06, 0.27], [0.055, 0.035, 0.42], '#6b4426', [0.18, 0, 0]);
  own.can('metal', [0, 0.27, 0.31], [0.09, 0.06, 0.1], '#3a3640', [0.18, 0, 0]);
  own.cone('glow', [0, 0.46, 0.33], [0.09, 0.36], '#ff8a2c');
  own.cone('glow', [0.03, 0.42, 0.36], [0.055, 0.24], '#ffd76a', [0.1, 0, -0.1]);
  brush.put(own, at, turn, size);
}

/** A long banner with a pointed foot, hanging from a pole, facing +Z. */
export function banner(
  brush: Brush,
  at: Point,
  [wide, high]: Flat,
  [cloth, sign]: readonly [string, string],
  turn = 0,
): void {
  const own = brush.fresh();
  const half = wide / 2;
  own.cut(
    'cloth',
    outline([
      [-half, 0],
      [-half, -high * 0.82],
      [-half * 0.5, -high * 0.9],
      [0, -high],
      [half * 0.5, -high * 0.9],
      [half, -high * 0.82],
      [half, 0],
    ]),
    0.06,
    [0, 0, 0],
    cloth,
  );
  if (brush.isNear) {
    own.rod('gold', [-half - 0.12, 0.02, 0.04], [half + 0.12, 0.02, 0.04], 0.035, PAINT.gold);
    for (const side of [-1, 1]) {
      own.bead('gold', [side * (half + 0.14), 0.02, 0.04], 0.06, PAINT.gold);
      own.box('gold', [side * half * 0.84, -high * 0.4, 0.065], [0.04, high * 0.78, 0.01], sign);
    }
    // A little shield with a dot, as on a coat of arms.
    const shield = curved(
      [
        [-0.3, 0.3],
        [0, 0.34],
        [0.3, 0.3],
        [0.28, -0.05],
        [0, -0.4],
        [-0.28, -0.05],
      ],
      3,
    );
    own.cut('gloss', shield, 0.03, [0, -high * 0.45, 0.05], sign, undefined, wide * 0.8);
    own.cut('gloss', shield, 0.03, [0, -high * 0.45, 0.065], cloth, undefined, wide * 0.5);
  }
  brush.put(own, at, turn);
}

/** A suit of armour, 1.9 m tall, that stands guard and faces +Z. Its right hand is left free. */
export function armour(brush: Brush, plume: string): void {
  const [steel, dark] = ['#b4bcc8', '#7c8593'];
  brush.box('matte', [0, 0.06, 0], [0.7, 0.12, 0.6], '#5a4a44');
  for (const side of [-1, 1]) {
    const x = side * 0.13;
    brush.ball('metal', [x, 0.17, 0.05], [0.085, 0.06, 0.16], steel);
    brush.can('metal', [x, 0.4, 0], [0.085, 0.065, 0.4], steel);
    brush.ball('metal', [x, 0.62, 0.02], 0.095, dark);
    brush.can('metal', [x, 0.82, 0], [0.11, 0.085, 0.36], steel);
    brush.ball('metal', [side * 0.29, 1.42, 0], [0.13, 0.11, 0.13], steel);
    brush.can('metal', [side * 0.33, 1.2, 0], [0.07, 0.06, 0.34], steel);
    brush.ball('metal', [side * 0.34, 1.02, 0.02], 0.08, dark);
    brush.can('metal', [side * 0.33, 0.93, 0.13], [0.055, 0.065, 0.3], steel, [HALF * 0.85, 0, 0]);
    brush.ball('metal', [side * 0.33, 0.9, 0.28], 0.075, dark);
  }
  brush.turned(
    'metal',
    [0, 0.92, 0],
    [
      [0.27, 0],
      [0.19, 0.16],
      [0.25, 0.38],
      [0.22, 0.54],
      [0.08, 0.6],
      [0, 0.6],
    ],
    steel,
    undefined,
    [1, 1, 0.78],
  );
  brush.ball('metal', [0, 1.68, 0], [0.15, 0.18, 0.165], steel);
  brush.box('gloss', [0, 1.7, 0.14], [0.2, 0.025, 0.06], '#16161c');
  brush.cone('metal', [0, 1.62, 0.16], [0.09, 0.16], dark, [HALF, 0, 0]);
  brush.twig(
    'cloth',
    [
      [0, 1.84, 0.02],
      [0, 2.02, -0.06],
      [0, 1.98, -0.2],
      [0, 1.8, -0.27],
    ],
    0.055,
    plume,
  );
}
