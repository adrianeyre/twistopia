import { Shape } from 'three';
import { cutout, soft } from './buildings.ts';
import type { Flat, Point } from './coaster.ts';
import { rounded } from './fairground.ts';
import { Part, pick, random } from './part.ts';
import type { Detail } from './part.ts';

/** Walls of upright boards, bales of hay, and other things from an old barn. */

/** How high a line of points is at one place across it. */
export const lineAt = (line: readonly Flat[], x: number): number => {
  for (let index = 1; index < line.length; index++) {
    const [[x0, y0], [x1, y1]] = [line[index - 1], line[index]] as [Flat, Flat];
    if (x <= x1 || index === line.length - 1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return 0;
};

/** Boards side by side along X from the origin's plane, facing both ways. */
export function boardWall(
  {
    from,
    to,
    low,
    high,
    colour,
    wide = 0.3,
    thick = 0.09,
  }: {
    readonly from: number;
    readonly to: number;
    readonly low: (x: number) => number;
    readonly high: (x: number) => number;
    readonly colour: string;
    readonly wide?: number;
    readonly thick?: number;
  },
  detail: Detail,
): Part {
  const part = new Part();
  const count = Math.max(1, Math.round((to - from) / (wide * pick(detail, 1, 2, 4))));
  const each = (to - from) / count;
  for (let index = 0; index < count; index++) {
    const x = from + (index + 0.5) * each;
    const [bottom, top] = [low(x), high(x)];
    if (top - bottom < 0.05) continue;
    part.box(
      'wood',
      [each - (detail === 2 ? 0 : 0.018), top - bottom, thick + (index % 2) * 0.012],
      { at: [x, (top + bottom) / 2, 0], colour, vary: 0.12 },
      3,
    );
  }
  return part;
}

/** A bale of hay, tied twice. */
export function bale(part: Part, [x, y, z]: Point, turn: number, detail: Detail, size = 1): void {
  const hay = new Part();
  hay.add('matte', rounded([1.05, 0.5, 0.52], 0.07, detail), {
    at: [0, 0.25, 0],
    colour: (px, py, pz) =>
      Math.sin(px * 31 + pz * 17) * Math.sin(py * 43 + pz * 29) > 0.1 ? '#e2bf5e' : '#cda345',
  });
  if (detail < 2) {
    for (const side of [-0.28, 0.28])
      hay.add('matte', soft([0.035, 0.53, 0.55], 0.01, detail), {
        at: [side, 0.25, 0],
        colour: '#8a5a34',
      });
    for (let straw = 0; straw < pick(detail, 26, 8, 0); straw++) {
      const end = straw % 2 ? 1 : -1;
      hay.box('matte', [0.16, 0.012, 0.012], {
        at: [end * 0.55, 0.08 + random() * 0.36, (random() - 0.5) * 0.46],
        turn: [random(), random() - 0.5, random() - 0.5],
        colour: '#efd27a',
      });
    }
  }
  part.join(hay, { at: [x, y, z], turn: [0, turn, 0], size });
}

/** A loose heap of hay with straws sticking out. */
export function haystack(
  part: Part,
  [x, y, z]: Point,
  [wide, high, deep]: Point,
  detail: Detail,
): void {
  const count = pick(detail, 170, 70, 22);
  for (let index = 0; index < count; index++) {
    const angle = index * 2.4;
    const up = (index + 0.5) / count;
    const out = Math.sqrt(1 - up) * (0.9 + random() * 0.14);
    part.box(
      'matte',
      [pick(detail, 0.55, 0.8, 1.3) * (0.6 + random() * 0.5), 0.1, pick(detail, 0.24, 0.4, 0.8)],
      {
        at: [x + Math.cos(angle) * out * wide, y + up * high, z + Math.sin(angle) * out * deep],
        turn: [0.5 * Math.sin(angle), -angle + Math.PI / 2, 0.35 * Math.sin(index)],
        colour: ['#e2bf5e', '#d4ad4d', '#efd27a', '#c99f42'][index % 4] as string,
        vary: 0.08,
      },
      9,
    );
  }
}

/** A flat board with a wavy edge, for the trim under a roof. It runs along X and faces +Z. */
export const scallops = (long: number, high: number, each: number, detail: Detail) => {
  const count = Math.round(long / each);
  const shape = new Shape().moveTo(-long / 2, 0).lineTo(-long / 2, -high * 0.5);
  for (let index = 0; index < count; index++) {
    const left = -long / 2 + (index * long) / count;
    shape.quadraticCurveTo(left + long / count / 2, -high * 1.4, left + long / count, -high * 0.5);
  }
  return cutout(shape.lineTo(long / 2, 0).closePath(), 0.05, detail, pick(detail, 4, 2, 1));
};
