import type { MaterialName } from '../../../src/rendering/material-names.ts';
import { Brush, HALF, TAU, upTo } from './brush.ts';
import type { Flat, Point } from './brush.ts';
import { PAINT, sheet } from './fairground.ts';
import { pick } from './part.ts';
import type { ModelSource, Part, Placing } from './part.ts';

/** Pieces for small buildings that people stop at: floors, signs, screens and round walls. */

type Colour = NonNullable<Placing['colour']>;

/** A model with one part that never moves, painted with a brush. */
export const still = (paint: (brush: Brush) => void, shading = 0.5): ModelSource => ({
  build: (detail) => ({ static: new Brush(detail).make(paint) }),
  shading,
});

/** A paved floor with a kerb round it. */
export function pad(
  brush: Brush,
  [wide, deep]: Flat,
  colour: string = PAINT.concrete,
  z = 0,
): void {
  brush.box('matte', [0, 0.06, z], [wide, 0.12, deep], colour);
  if (!brush.isNear) return;
  brush.box('matte', [0, 0.125, z], [wide - 0.24, 0.02, deep - 0.24], '#d8d0c0');
}

/** A round sign with a gold rim that faces +Z. `paint` draws on its face, from z = 0. */
export function roundel(
  brush: Brush,
  at: Point,
  radius: number,
  colour: string,
  paint?: (brush: Brush) => void,
): void {
  const sign = brush.make((b) => {
    b.can('gold', [0, 0, -0.02], [radius * 1.09, radius * 1.09, 0.07], PAINT.gold, [HALF, 0, 0]);
    b.can('gloss', [0, 0, 0.01], [radius, radius, 0.07], colour, [HALF, 0, 0]);
    if (b.isNear) paint?.(b);
  });
  brush.put(sign, at);
}

/** Uneven puffs of steam, foam or smoke that hold still. */
export function puffs(
  brush: Brush,
  places: readonly (readonly [Point, number])[],
  colour = '#ffffff',
  material: MaterialName = 'matte',
): void {
  for (const [at, size] of places) brush.ball(material, at, [size, size * 0.86, size], colour);
}

export interface Shell {
  readonly material: MaterialName;
  readonly colour: Colour;
  /** The radius at a height. */
  readonly radius: (y: number) => number;
  readonly from: number;
  readonly to: number;
  /** An opening at the front: half its angle, and its bottom and top. */
  readonly window?: readonly [half: number, from: number, to: number];
  readonly thick?: number;
  readonly rows?: number;
  /** Paints the inside in a colour of its own. */
  readonly lining?: string;
}

/** A round building with walls that can bulge, and a wide window at the front to serve through. */
export function shell(brush: Brush, look: Shell): void {
  const { material, colour, radius, from, to, window, thick = 0.08, rows = 24, lining } = look;
  const { part, detail } = brush;
  const across = pick(detail, 56, 26, 12);
  const wall = (low: number, high: number, gap: number) => {
    if (high - low < 0.001) return;
    const up = Math.max(
      1,
      Math.round((rows * pick(detail, 1, 0.5, 0.25) * (high - low)) / (to - from)),
    );
    const place =
      (inset: number) =>
      (u: number, v: number): Point => {
        const angle = gap + u * (TAU - gap * 2);
        const y = low + (high - low) * v;
        const out = Math.max(0, radius(y) - inset);
        return [Math.sin(angle) * out, y, Math.cos(angle) * out];
      };
    part.add(material, sheet(across, up, place(0)), { colour });
    if (gap > 0 || window)
      part.add(material, sheet(across, up, place(thick), true), { colour: lining ?? colour });
    for (const edge of gap > 0 ? [0, 1] : [])
      part.add(
        material,
        sheet(1, up, (u, v) => place(thick * u)(edge, v), edge === 1),
        { colour },
      );
  };
  if (!window) {
    wall(from, to, 0);
    return;
  }
  const [half, sill, lintel] = window;
  wall(from, sill, 0);
  wall(sill, lintel, half);
  wall(lintel, to, 0);
  // The thickness of the wall, along the top and bottom of the window.
  for (const [y, isUnder] of [
    [sill, false],
    [lintel, true],
  ] as const)
    part.add(
      material,
      sheet(
        pick(detail, 14, 7, 3),
        1,
        (u, v): Point => {
          const angle = -half + u * half * 2;
          const out = radius(y) - thick * v;
          return [Math.sin(angle) * out, y, Math.cos(angle) * out];
        },
        isUnder,
      ),
      { colour },
    );
}

/** A curved counter that follows a round wall at the front. */
export function roundCounter(
  part: Part,
  brush: Brush,
  { radius, y, half, colour }: { radius: number; y: number; half: number; colour: string },
): void {
  const wide = 0.42;
  const steps = pick(brush.detail, 22, 10, 5);
  const at = (u: number, out: number, up: number): Point => {
    const angle = (u - 0.5) * 2 * half;
    return [Math.sin(angle) * out, up, Math.cos(angle) * out];
  };
  const [inner, outer] = [radius - 0.18, radius - 0.18 + wide];
  part.add(
    'wood',
    sheet(steps, 1, (u, v) => at(u, outer - v * wide, y)),
    { colour },
  );
  part.add(
    'wood',
    sheet(steps, 1, (u, v) => at(u, outer, y - 0.07 + v * 0.07)),
    { colour },
  );
  part.add(
    'wood',
    sheet(steps, 1, (u, v) => at(u, outer - v * wide, y - 0.07), true),
    { colour },
  );
  for (const end of [0, 1])
    part.add(
      'wood',
      sheet(1, 1, (u, v) => at(end, inner + u * wide, y - 0.07 + v * 0.07), end === 1),
      { colour },
    );
}

/** Soft drops of water along a curve that falls from one place to another. */
export function spray(brush: Brush, from: Point, to: Point, high: number, radius = 0.022): void {
  const path = upTo(9).map((step): Point => {
    const share = step / 8;
    return [
      from[0] + (to[0] - from[0]) * share,
      from[1] + (to[1] - from[1]) * share + Math.sin(share * Math.PI) * high,
      from[2] + (to[2] - from[2]) * share,
    ];
  });
  brush.twig('water', path, radius, '#bfe9f7');
}
