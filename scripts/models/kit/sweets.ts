import { CylinderGeometry, Shape, SphereGeometry, Vector2 } from 'three';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import { lathe, sheet } from './fairground.ts';
import { cutout, smooth } from './buildings.ts';
import { Part, pick } from './part.ts';
import type { Detail } from './part.ts';
import { sweep } from './plants.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from './sculpt.ts';

/** Sweets big enough to build with. */

type Point = [number, number, number];
type Flat = [number, number];

export const SWEET = {
  pink: '#f58ab4',
  rose: '#d94f86',
  cream: '#fff3dc',
  mint: '#9fe0c0',
  lemon: '#ffd95a',
  sky: '#7fcdf0',
  grape: '#a77bdc',
  cherry: '#e0303f',
  orange: '#ff9a3c',
  chocolate: '#5a321f',
  toffee: '#c67a34',
  biscuit: '#c98a4c',
} as const;

/** A flat round lolly with a swirl on both faces. Its middle is at `at`, and it faces +Z. */
export function lolly(
  part: Part,
  [x, y, z]: Point,
  radius: number,
  colours: readonly string[],
  detail: Detail,
  { turn = 0, stick = radius * 2.2 }: { readonly turn?: number; readonly stick?: number } = {},
): void {
  const whole = new Part();
  const stripes = pick(detail, 8, 8, colours.length * 2);
  const twist = 2.4;
  for (const face of [-1, 1]) {
    for (let stripe = 0; stripe < stripes; stripe++) {
      whole.add(
        'gloss',
        sheet(
          pick(detail, 4, 2, 1),
          pick(detail, 9, 5, 2),
          (u, v) => {
            const angle = ((stripe + u) / stripes) * Math.PI * 2 + v * twist * face;
            const bulge = Math.sqrt(Math.max(0, 1 - v ** 3)) * 0.22;
            return [
              Math.sin(angle) * v * radius,
              Math.cos(angle) * v * radius,
              face * bulge * radius,
            ];
          },
          face < 0,
        ),
        { colour: colours[stripe % colours.length] as string },
      );
    }
  }
  if (stick > 0) {
    whole.add(
      'matte',
      new CylinderGeometry(radius * 0.07, radius * 0.07, stick, pick(detail, 9, 6, 4)),
      {
        at: [0, -radius * 0.9 - stick / 2, 0],
        colour: SWEET.cream,
      },
    );
  }
  part.join(whole, { at: [x, y, z], turn: [0, turn, 0] });
}

/** A stick of rock along a path, in two colours that wind round each other. */
export function rockStick(
  part: Part,
  path: readonly Point[],
  thick: number,
  colours: readonly [string, string],
  detail: Detail,
  twist = 2.4,
): void {
  const sides = pick(detail, 16, 12, 6);
  colours.forEach((colour, which) => {
    part.add(
      'gloss',
      sweep({
        path,
        rows: pick(detail, 44, 22, 8),
        sides,
        radius: () => thick,
        twist,
        only: (side) => Math.floor((side / sides) * 6) % 2 === which,
      }),
      { colour },
    );
  });
}

/** A cane with a hook at the top, standing at `at`. */
export function cane(
  part: Part,
  [x, y, z]: Point,
  high: number,
  colours: readonly [string, string],
  detail: Detail,
  hook: 1 | -1 = 1,
): void {
  const wide = high * 0.17;
  const path: Point[] = [
    [0, 0, 0],
    [0, high * 0.35, 0],
    [0, high * 0.72, 0],
    [hook * wide * 0.32, high * 0.9, 0],
    [hook * wide * 1.05, high * 0.97, 0],
    [hook * wide * 1.8, high * 0.88, 0],
    [hook * wide * 2.02, high * 0.72, 0],
  ];
  rockStick(
    part,
    path.map(([px, py, pz]): Point => [x + px, y + py, z + pz]),
    high * 0.045,
    colours,
    detail,
    high * 0.9,
  );
}

/** A soft sweet with sugar on it. */
export function gumdrop(
  part: Part,
  [x, y, z]: Point,
  size: number,
  colour: string,
  detail: Detail,
): void {
  part.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [0.5, 0],
        [0.52, 0.1],
        [0.46, 0.42],
        [0.34, 0.68],
        [0.16, 0.82],
        [0, 0.85],
      ],
      pick(detail, 18, 10, 6),
    ),
    { at: [x, y, z], size, colour },
  );
  if (detail > 0 || size < 0.6) return;
  for (let grain = 0; grain < 14; grain++) {
    const angle = grain * 2.4;
    const high = 0.15 + ((grain * 0.37) % 0.6);
    const out = 0.5 - high * high * 0.45;
    part.box('matte', [0.035, 0.035, 0.035], {
      at: [x + Math.sin(angle) * out * size, y + high * size, z + Math.cos(angle) * out * size],
      turn: [angle, angle, 0],
      size,
      colour: '#ffffff',
    });
  }
}

/** Icing that runs over an edge and hangs down in drips. Its top edge is on y = 0. */
export function icing(
  part: Part,
  [x, y, z]: Point,
  long: number,
  drop: number,
  colour: string,
  detail: Detail,
  turn = 0,
  material: MaterialName = 'gloss',
): void {
  const drips = Math.max(2, Math.round(long / (drop * 1.5)));
  const points: [number, number][] = [
    [-long / 2, 0.12],
    [-long / 2, -drop * 0.35],
  ];
  for (let drip = 0; drip < drips; drip++) {
    const deep = drop * (0.62 + 0.38 * Math.sin(drip * 2.6 + x));
    const at = (share: number) => -long / 2 + ((drip + share) / drips) * long;
    points.push(
      [at(0.28), -deep],
      [at(0.5), -deep * 1.06],
      [at(0.72), -deep],
      [at(1), -drop * 0.3],
    );
  }
  points.push([long / 2, 0.12]);
  // Straight along the top and down each end, and curved only where it drips.
  const shape = new Shape();
  const [start, corner, ...rest] = points as [Flat, Flat, ...Flat[]];
  const end = rest.pop() as Flat;
  shape.moveTo(...start);
  shape.lineTo(...corner);
  shape.splineThru(rest.map(([px, py]) => new Vector2(px, py)));
  shape.lineTo(...end);
  part.add(material, cutout(shape, 0.1, detail, pick(detail, 5, 3, 1)), {
    at: [x, y, z],
    turn: [0, turn, 0],
    colour,
  });
}

/** A jelly bear that sits up and faces +Z. It is one unit tall. */
export function bear(part: Part, colour: string, detail: Detail): void {
  const form = blend(
    0.05,
    egg([0, 0.34, 0], [0.24, 0.3, 0.2]),
    egg([0, 0.76, 0.02], [0.2, 0.19, 0.18]),
    mirrored(ball([0.15, 0.93, 0], 0.075)),
    egg([0, 0.71, 0.18], [0.09, 0.07, 0.07]),
    mirrored(limb([0.19, 0.46, 0.08], [0.17, 0.4, 0.24], 0.075, 0.07)),
    mirrored(limb([0.14, 0.12, 0.08], [0.18, 0.09, 0.3], 0.1, 0.09)),
  );
  part.add(
    'gloss',
    sculpt(
      form,
      [-0.36, -0.03, -0.28],
      [0.36, 1.06, 0.45],
      pick(detail, 0.045, 0.075, 0.15),
      () => colour,
    ),
  );
  if (detail === 2) return;
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.026, 9, 7), {
      at: [side * 0.075, 0.8, 0.185],
      colour: '#3a1420',
    });
  }
}

/** A biscuit man with icing for his clothes. Feet at the origin, facing +Z, 1 m tall. */
export function gingerbread(part: Part, trim: string, detail: Detail): void {
  const half: [number, number][] = [
    [0, 1.02],
    [0.13, 0.99],
    [0.19, 0.86],
    [0.15, 0.72],
    [0.13, 0.68],
    [0.3, 0.69],
    [0.4, 0.64],
    [0.38, 0.55],
    [0.18, 0.5],
    [0.17, 0.36],
    [0.25, 0.14],
    [0.26, 0.02],
    [0.13, 0],
    [0.05, 0.2],
    [0, 0.26],
  ];
  const outline = [
    ...half,
    ...half
      .slice(1, -1)
      .reverse()
      .map(([x, y]): [number, number] => [-x, y]),
  ];
  part.add('matte', cutout(smooth(outline), 0.09, detail, pick(detail, 5, 3, 1)), {
    at: [0, 0, -0.045],
    colour: SWEET.biscuit,
  });
  for (const face of detail === 2 ? [] : [-1, 1]) {
    const z = face * 0.05;
    const dot = (x: number, y: number, size: number, colour: string) =>
      part.add('gloss', new SphereGeometry(size, 10, 7), {
        at: [x, y, z],
        size: [1, 1, 0.55],
        colour,
      });
    for (const y of [0.42, 0.52, 0.62]) dot(0, y, 0.03, trim);
    if (face > 0) {
      dot(-0.065, 0.88, 0.024, SWEET.chocolate);
      dot(0.065, 0.88, 0.024, SWEET.chocolate);
      for (let each = -3; each <= 3; each++)
        dot(each * 0.022, 0.78 + each * each * 0.0035, 0.013, SWEET.cherry);
    }
    for (const side of [-1, 1]) {
      for (let each = -2; each <= 2; each++) {
        dot(side * 0.32 + each * 0.004, 0.62 + each * 0.026, 0.015, SWEET.cream);
        dot(side * 0.185 + each * 0.028, 0.1 + (each % 2) * 0.012, 0.015, SWEET.cream);
      }
    }
  }
}
