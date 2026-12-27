import { SphereGeometry } from 'three';
import { Brush, HALF, TAU, circle, upTo } from './brush.ts';
import type { Point } from './brush.ts';
import { PAINT } from './fairground.ts';
import { pick } from './part.ts';
import { clump, sweep } from './plants.ts';
import { faceted } from './scenery.ts';

/** Things for storybook woods: toadstools, old trees, moss and flowers. */

/** A toadstool with spots. Give it a door colour and it is a house. */
export function toadstool(
  brush: Brush,
  at: Point,
  [high, radius]: readonly [number, number],
  cap: string,
  {
    turn = 0,
    door,
    lean = 0,
    glows = false,
  }: {
    readonly turn?: number;
    readonly door?: string;
    readonly lean?: number;
    readonly glows?: boolean;
  } = {},
): void {
  if (brush.detail === 2 && radius < 0.35) return;
  // Only the big ones need every detail.
  const detail = radius < 0.7 && brush.detail === 0 ? 1 : brush.detail;
  const own = new Brush(detail, undefined, Math.min(brush.least, 0.03));
  const stem = door ? radius * 0.62 : radius * 0.28;
  own.turned(
    'matte',
    [0, 0, 0],
    [
      [stem * 1.25, 0],
      [stem, high * 0.18],
      [stem * 0.86, high * 0.5],
      [stem * 0.8, high * 0.78],
    ],
    '#f4ead2',
  );
  const top = high * 0.7;
  own.turned(
    'matte',
    [0, top, 0],
    [
      [stem * 0.7, radius * 0.06],
      [radius * 0.96, 0],
      [radius, radius * 0.05],
    ],
    (x, _y, z) => (Math.sin(Math.atan2(x, z) * 16) > 0 ? '#e3d2b0' : '#f6ecd6'),
  );
  own.turned(
    glows ? 'glow' : 'gloss',
    [0, top, 0],
    [
      [radius, radius * 0.05],
      [radius * 0.98, radius * 0.2],
      [radius * 0.78, radius * 0.5],
      [radius * 0.42, radius * 0.7],
      [0, radius * 0.76],
    ],
    cap,
  );
  for (const index of upTo(pick(detail, 11, 7, 0))) {
    const angle = index * 2.4;
    const share = index === 0 ? 0 : 0.3 + ((index * 0.37) % 1) * 0.6;
    const y = radius * (0.76 - 0.62 * share ** 2.2);
    own.part.add('matte', new SphereGeometry(1, 6, 4), {
      at: [Math.sin(angle) * share * radius, top + y, Math.cos(angle) * share * radius],
      size: [radius * 0.13, radius * 0.045, radius * 0.13],
      turn: [Math.cos(angle) * share * 1.1, 0, -Math.sin(angle) * share * 1.1],
      colour: '#fff8e8',
    });
  }
  if (door) {
    const [w, h] = [stem * 0.66, high * 0.42];
    own.box('wood', [0, h / 2, stem * 0.98], [w, h, 0.08], door);
    own.can('wood', [0, h, stem * 0.98], [w / 2, w / 2, 0.08], door, [HALF, 0, 0]);
    own.bead('gold', [w * 0.28, h * 0.55, stem * 0.98 + 0.06], 0.025 + w * 0.03, PAINT.gold);
    for (const angle of [-1.1, 1.1]) {
      const out = stem * 0.9;
      const pane: Point = [Math.sin(angle) * out, high * 0.42, Math.cos(angle) * out];
      const window = own.fresh();
      window.can('wood', [0, 0, 0], [stem * 0.27, stem * 0.27, 0.06], '#8a5c34', [HALF, 0, 0]);
      window.can('bulb', [0, 0, 0.02], [stem * 0.21, stem * 0.21, 0.06], PAINT.bulb, [HALF, 0, 0]);
      window.box('wood', [0, 0, 0.055], [stem * 0.4, 0.025, 0.02], '#8a5c34');
      window.box('wood', [0, 0, 0.055], [0.025, stem * 0.4, 0.02], '#8a5c34');
      own.put(window, pane, angle);
    }
    // A crooked chimney.
    own.can(
      'matte',
      [radius * 0.45, top + radius * 0.72, -radius * 0.1],
      [radius * 0.09, radius * 0.11, radius * 0.5],
      '#b98a6a',
      [0, 0, -0.12],
    );
  }
  brush.part.join(own.part, { at, turn: [0, turn, lean] });
}

/** A twisting trunk or branch, thick at the first point and thin at the last. */
export function bough(
  brush: Brush,
  path: readonly Point[],
  [thick, thin]: readonly [number, number],
  colour: string,
  dark: string,
): void {
  const sides = pick(brush.detail, thick > 0.3 ? 11 : 7, thick > 0.3 ? 8 : 5, 4);
  if (brush.detail === 2 && thick < 0.12) return;
  brush.part.add(
    'wood',
    sweep({
      path: path as Point[],
      rows: Math.max(2, Math.round(path.length * pick(brush.detail, 3, 2, 1))),
      sides,
      radius: (along, side) =>
        (thick + (thin - thick) * along ** 0.8) * (1 + (side % 2 ? 0.09 : -0.07)),
      twist: 0.25,
    }),
    { colour: (x, y, z) => (Math.sin(x * 9 + z * 11 + y * 1.5) > 0.2 ? colour : dark) },
  );
}

/** A cloud of leaves. */
export function crown(
  brush: Brush,
  at: Point,
  size: number | Point,
  colour: string,
  vary = 0.1,
): void {
  const most = typeof size === 'number' ? size : Math.max(...size);
  const near = most > 1.2 ? [14, 9] : [9, 6];
  brush.part.add(
    'leaf',
    faceted(
      clump(
        [1, 0.82, 1],
        pick(brush.detail, near[0] as number, 9, 5),
        pick(brush.detail, near[1] as number, 6, 4),
        0.16,
      ),
    ),
    { at, size, colour, vary, turn: [0, at[0] * 2.3 + at[2], 0] },
  );
}

/** A tree with a crown of several clouds, and roots that spread. For woods seen from close by. */
export function oldTree(
  brush: Brush,
  [x, y, z]: Point,
  high: number,
  { bark, dark, leaves }: { bark: string; dark: string; leaves: readonly string[] },
  spread = high * 0.3,
): void {
  const thick = high * 0.055 + 0.06;
  const sway = Math.sin(x * 3 + z) * 0.25;
  bough(
    brush,
    [
      [x, y - 0.05, z],
      [x + sway * 0.6, y + high * 0.3, z + sway * 0.3],
      [x - sway * 0.4, y + high * 0.6, z],
      [x + sway * 0.5, y + high * 0.85, z],
    ],
    [thick * 1.35, thick * 0.6],
    bark,
    dark,
  );
  for (const [rx, , rz] of circle(pick(brush.detail, 4, 3, 0), thick * 3.4, 0, x)) {
    bough(
      brush,
      [
        [x + rx * 0.15, y + thick * 2.4, z + rz * 0.15],
        [x + rx * 0.55, y + thick * 0.8, z + rz * 0.55],
        [x + rx, y - 0.02, z + rz],
      ],
      [thick * 0.6, thick * 0.12],
      bark,
      dark,
    );
  }
  const clouds = pick(brush.detail, 6, 4, 2);
  for (const index of upTo(clouds)) {
    const angle = (index / clouds) * TAU + x;
    const out = index === 0 ? 0 : spread * 0.7;
    crown(
      brush,
      [
        x + sway * 0.4 + Math.sin(angle) * out,
        y + high * (index === 0 ? 0.98 : 0.84 + (index % 2) * 0.08),
        z + Math.cos(angle) * out,
      ],
      spread * (index === 0 ? 0.85 : 0.66),
      leaves[index % leaves.length] as string,
    );
  }
}

/** Tufts of grass or a drift of fallen leaves over a rectangle. */
export function blades(
  brush: Brush,
  from: readonly [number, number],
  to: readonly [number, number],
  count: number,
  colours: readonly string[],
  high = 0.22,
  ground: (x: number, z: number) => number = () => 0,
): void {
  for (const index of upTo(pick(brush.detail, count, Math.round(count * 0.35), 0))) {
    const x = from[0] + (to[0] - from[0]) * ((index * 0.618034) % 1);
    const z = from[1] + (to[1] - from[1]) * ((index * 0.754878) % 1);
    const tall = high * (0.7 + ((index * 5) % 4) * 0.2);
    for (const lean of [-1, 0, 1]) {
      brush.part.add('leaf', brush.spike(0.03, tall), {
        at: [x + lean * 0.05, ground(x, z) + tall / 2, z + (index % 3) * 0.03],
        turn: [0, index, lean * 0.35],
        colour: colours[index % colours.length] as string,
      });
    }
  }
}
