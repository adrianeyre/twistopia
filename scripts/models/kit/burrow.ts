import { CylinderGeometry, SphereGeometry } from 'three';
import type { Color } from 'three';
import type { Point } from './coaster.ts';
import { lathe } from './fairground.ts';
import { pick } from './part.ts';
import type { Detail, Part } from './part.ts';
import { sweep } from './plants.ts';
import { lumps } from './wild.ts';

/** Bark, roots and toadstools, for Coasters that go underground. */

/** Old bark with moss low down and pale ridges. `scale` is how big the patches are. */
export const bark =
  (dark: string, light: string, moss: string, scale: number, mossTo: number) =>
  (x: number, y: number, z: number): string | Color => {
    const patch = lumps(x, y * 0.35, z, scale);
    if (y < mossTo * (0.6 + patch * 0.8) && lumps(z, x, y, scale) > -0.2) return moss;
    return patch > 0.18 ? light : dark;
  };

/** A root or branch that tapers and wanders. */
export function root(
  part: Part,
  path: readonly Point[],
  [from, to]: readonly [number, number],
  colour: string | ((x: number, y: number, z: number) => string | Color),
  detail: Detail,
): void {
  part.add(
    'wood',
    sweep({
      path,
      rows: (path.length - 1) * pick(detail, 6, 3, 2),
      sides: pick(detail, 10, 7, 4),
      radius: (along, side) =>
        (from + (to - from) * along) * (1 + 0.12 * Math.sin(side * 2.5 + along * 7)),
    }),
    { colour },
  );
}

/** A toadstool with spots. The light ones glow at night. */
export function toadstool(
  part: Part,
  [x, y, z]: Point,
  size: number,
  {
    cap,
    spots,
    lean = 0,
    glows = false,
  }: { cap: string; spots: string; lean?: number; glows?: boolean },
  detail: Detail,
): void {
  const round = pick(detail, 20, 11, 6);
  const at = (up: number): Point => [
    x + Math.sin(lean) * up * size,
    y + Math.cos(lean) * up * size,
    z,
  ];
  part.add(
    'matte',
    lathe(
      [
        [0.17, 0],
        [0.12, 0.25],
        [0.1, 0.6],
        [0.13, 0.75],
      ],
      pick(detail, 12, 8, 5),
    ),
    {
      at: [x, y, z],
      turn: [0, 0, -lean],
      size,
      colour: '#f1e6cf',
    },
  );
  part.add(
    glows ? 'glow' : 'gloss',
    lathe(
      [
        [0.1, 0.02],
        [0.44, -0.06],
        [0.48, 0.02],
        [0.42, 0.17],
        [0.25, 0.3],
        [0, 0.35],
      ],
      round,
    ),
    { at: at(0.68), turn: [0, 0, -lean], size, colour: cap },
  );
  if (detail === 2) return;
  for (let spot = 0; spot < 7; spot++) {
    const angle = spot * 2.4;
    const [out, up] = spot === 0 ? [0, 0.35] : spot < 3 ? [0.22, 0.31] : [0.38, 0.2];
    part.add('gloss', new SphereGeometry(0.06, 8, 5), {
      at: [
        at(0.68)[0] + Math.cos(angle) * out * size,
        at(0.68)[1] + up * size,
        z + Math.sin(angle) * out * size,
      ],
      size: [size, size * 0.45, size],
      colour: spots,
    });
  }
}

/** The stump of a tree, with its rings on top. */
export function stump(
  part: Part,
  [x, y, z]: Point,
  radius: number,
  high: number,
  detail: Detail,
): void {
  part.add(
    'wood',
    sweep({
      path: [
        [x, y - 0.05, z],
        [x, y + high * 0.4, z],
        [x, y + high, z],
      ],
      rows: pick(detail, 6, 3, 1),
      sides: pick(detail, 16, 10, 6),
      radius: (along, side) =>
        radius * (1.35 - 0.4 * Math.min(1, along * 2.2)) * (1 + 0.06 * Math.sin(side * 2.4)),
    }),
    { colour: '#6b4a32' },
  );
  for (const [share, up, colour] of [
    [0.97, 0, '#c99f6a'],
    [0.7, 0.012, '#a87f4e'],
    [0.6, 0.02, '#d2aa76'],
    [0.32, 0.028, '#a87f4e'],
    [0.24, 0.034, '#d2aa76'],
  ] as const)
    if (detail < 2 || share > 0.9)
      part.add(
        'wood',
        new CylinderGeometry(radius * share, radius * share, 0.02, pick(detail, 16, 10, 6)),
        {
          at: [x, y + high + up, z],
          colour,
        },
      );
}
