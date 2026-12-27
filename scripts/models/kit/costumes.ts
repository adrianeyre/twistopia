import {
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import { lathe, rounded, sheet, tube } from './fairground.ts';
import { Part, pick } from './part.ts';
import type { Detail, Parts } from './part.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from './sculpt.ts';
import type { Form } from './sculpt.ts';
import { shade } from './shade.ts';

/**
 * Costumes for staff. Each is worn over the body in `person.ts`, so its parts are named after the
 * joints that they hang from, and are measured from there. People face -Z, so their right hand is
 * on the +X side. `prop` is measured from the hand that holds it.
 */
export type Point = [number, number, number];
export type Worn =
  'head' | 'chest' | 'hips' | 'upper-arm' | 'forearm' | 'thigh' | 'shin' | 'foot' | 'prop';
type Colour = string | ((x: number, y: number, z: number) => string);

/** Anything smaller than this is left out of the simplest level. In metres. */
const TINY = 0.03;

export class Costume {
  readonly parts: Parts = {};
  readonly detail: Detail;

  constructor(detail: Detail) {
    this.detail = detail;
  }

  on(name: Worn): Part {
    return (this.parts[name] ??= new Part());
  }

  /** A sculpted shape. `fine` below 1 gives it more detail than usual. */
  form(
    name: Worn,
    material: MaterialName,
    form: Form,
    low: Point,
    high: Point,
    colour: Colour,
    fine = 1,
  ): this {
    const cell = pick(this.detail, 0.0155, 0.03, 0.06) * (this.detail === 0 ? fine : 1);
    const paint = typeof colour === 'string' ? () => colour : colour;
    const shape = sculpt(form, low, high, cell, paint);
    if (shape.getAttribute('position').count > 0) this.on(name).add(material, shape);
    return this;
  }

  /** A ball, or an egg if it is given three sizes. */
  blob(
    name: Worn,
    material: MaterialName,
    at: Point,
    size: number | Point,
    colour: string,
    turn: Point = [0, 0, 0],
  ): this {
    const most = typeof size === 'number' ? size : Math.max(...size);
    if (this.detail === 2 && most < TINY) return this;
    const small = most < 0.03;
    this.on(name).add(
      material,
      new SphereGeometry(
        1,
        pick(this.detail, small ? 14 : 24, small ? 7 : 11, 6),
        pick(this.detail, small ? 10 : 16, small ? 5 : 8, 4),
      ),
      { at, size: typeof size === 'number' ? [size, size, size] : size, turn, colour },
    );
    return this;
  }

  /** The same on the left and the right. `turn` is for the +X side. */
  pair(
    name: Worn,
    material: MaterialName,
    [x, y, z]: Point,
    size: number | Point,
    colour: string,
    [a, b, c]: Point = [0, 0, 0],
  ): this {
    this.blob(name, material, [x, y, z], size, colour, [a, b, c]);
    return this.blob(name, material, [-x, y, z], size, colour, [a, -b, -c]);
  }

  /** A soft rod through some points. */
  line(name: Worn, material: MaterialName, points: Point[], radius: number, colour: string): this {
    if (this.detail === 2 && radius < 0.008) return this;
    this.on(name).add(
      material,
      tube(points, radius, this.detail === 2 ? 2 : radius < 0.006 ? 1 : this.detail),
      { colour },
    );
    return this;
  }

  /** A shape turned on a wheel: each point is how far out it is, and how high. */
  turned(
    name: Worn,
    material: MaterialName,
    points: readonly (readonly [number, number])[],
    colour: Colour,
    placing: { at?: Point; turn?: Point; size?: number | Point } = {},
  ): this {
    this.on(name).add(material, lathe(points, pick(this.detail, 40, 16, 7)), {
      ...placing,
      colour,
    });
    return this;
  }

  hoop(
    name: Worn,
    material: MaterialName,
    radius: number,
    thick: number,
    colour: string,
    placing: { at?: Point; turn?: Point; size?: Point } = {},
  ): this {
    if (this.detail === 2 && thick < 0.008) return this;
    this.on(name).add(
      material,
      new TorusGeometry(radius, thick, pick(this.detail, 10, 6, 3), pick(this.detail, 40, 16, 7)),
      { ...placing, colour },
    );
    return this;
  }

  box(
    name: Worn,
    material: MaterialName,
    size: Point,
    at: Point,
    colour: string,
    turn: Point = [0, 0, 0],
    round = 0.006,
  ): this {
    if (this.detail === 2 && Math.max(...size) < TINY * 1.5) return this;
    const radius = Math.min(round, Math.min(...size) * 0.45);
    this.on(name).add(material, rounded(size, radius, this.detail), { at, turn, colour });
    return this;
  }

  cylinder(
    name: Worn,
    material: MaterialName,
    [top, bottom, height]: Point,
    at: Point,
    colour: string,
    turn: Point = [0, 0, 0],
  ): this {
    if (this.detail === 2 && Math.max(top, bottom, height) < TINY) return this;
    this.on(name).add(
      material,
      new CylinderGeometry(top, bottom, height, pick(this.detail, 28, 12, 6)),
      { at, turn, colour },
    );
    return this;
  }

  cone(
    name: Worn,
    material: MaterialName,
    radius: number,
    height: number,
    at: Point,
    colour: string,
    turn: Point = [0, 0, 0],
  ): this {
    if (this.detail === 2 && height < TINY) return this;
    this.on(name).add(material, new ConeGeometry(radius, height, pick(this.detail, 20, 9, 5)), {
      at,
      turn,
      colour,
    });
    return this;
  }

  /** A flat star that faces -Z, with a raised middle. */
  star(name: Worn, material: MaterialName, at: Point, size: number, colour: string, points = 5) {
    if (this.detail === 2 && size < TINY) return this;
    const face = (side: 1 | -1) =>
      sheet(
        points * 2,
        1,
        (u, v) => {
          const angle = u * Math.PI * 2 + Math.PI / 2;
          const far = v * size * (Math.round(u * points * 2) % 2 === 0 ? 1 : 0.45);
          return [Math.cos(angle) * far, Math.sin(angle) * far, side * (1 - v) * size * 0.28];
        },
        side < 0,
      );
    this.on(name).add(material, face(1), { at, colour });
    this.on(name).add(material, face(-1), { at, colour });
    return this;
  }

  /** Darkens the creases, each part by itself, since they are never drawn where they are built. */
  finish(): Parts {
    for (const [name, part] of Object.entries(this.parts)) shade({ [name]: part }, 0.3);
    return this.parts;
  }
}

export const costume = (make: (costume: Costume) => void) => ({
  build: (detail: Detail): Parts => {
    const made = new Costume(detail);
    make(made);
    return made.finish();
  },
  shading: 0,
});

/** How far forward a shape reaches at a place, looking at it from the front. */
export function front(form: Form, x: number, y: number, from = -0.6): number {
  let z = from;
  while (z < 0.2 && form(x, y, z) > 0) z += 0.001;
  return z;
}
/** How far back a shape reaches. */
export function behind(form: Form, x: number, y: number): number {
  let z = 0.6;
  while (z > -0.2 && form(x, y, z) > 0) z -= 0.001;
  return z;
}

/** The body's own shape, let out by `ease`. */
export const chestForm = (ease: number): Form =>
  blend(
    0.06,
    egg([0, 0.05, 0], [0.147 + ease, 0.13 + ease, 0.107 + ease]),
    egg([0, 0.25, -0.005], [0.174 + ease, 0.19 + ease, 0.124 + ease]),
    mirrored(ball([0.152, 0.355, 0.005], 0.06 + ease)),
    limb([0, 0.37, 0], [0, 0.4, 0], 0.068 + ease),
  );
export const hipsForm = (ease: number): Form =>
  blend(
    0.05,
    egg([0, 0.02, 0.008], [0.157 + ease, 0.12 + ease, 0.117 + ease]),
    mirrored(egg([0.08, -0.04, 0], [0.092 + ease, 0.1 + ease, 0.102 + ease])),
  );

export function top(
  c: Costume,
  colour: Colour,
  ease = 0.01,
  material: MaterialName = 'cloth',
  /** Below 1 for a pattern with sharp edges. */
  fine = 1,
): void {
  const [low, high]: [Point, Point] = [
    [-0.28, -0.14, -0.2],
    [0.28, 0.5, 0.2],
  ];
  c.form('chest', material, chestForm(ease), low, high, colour, fine);
}
/** Round spots all over a shape that stands upright, such as a leg. */
export function spots(
  c: Costume,
  name: Worn,
  form: Form,
  { from, to, step, round }: { from: number; to: number; step: number; round: number },
  size: number,
  colours: readonly string[],
): void {
  let count = 0;
  for (let row = 0; from - row * step >= to; row++) {
    const y = from - row * step;
    for (let index = 0; index < round; index++) {
      const angle = ((index + (row % 2) / 2) / round) * Math.PI * 2;
      const [x, z] = [Math.sin(angle), -Math.cos(angle)];
      let far = 0.4;
      while (far > 0.02 && form(x * far, y, z * far) > 0) far -= 0.001;
      const colour = colours[count++ % colours.length] as string;
      c.blob(name, 'cloth', [x * far, y, z * far], [size, size, 0.006], colour, [0, -angle, 0]);
    }
  }
}
export function trousers(
  c: Costume,
  colour: Colour,
  { ease = 0.01, baggy = 0, material = 'cloth' as MaterialName } = {},
): void {
  const leg = 0.084 + ease + baggy * 0.5;
  c.form(
    'hips',
    material,
    hipsForm(ease + baggy * 0.3),
    [-0.24, -0.2, -0.2],
    [0.24, 0.2, 0.2],
    colour,
  );
  c.form(
    'thigh',
    material,
    limb([0, 0, 0], [0, -0.41, 0], leg, 0.063 + ease + baggy),
    [-0.16, -0.56, -0.16],
    [0.16, 0.14, 0.16],
    colour,
  );
  c.form(
    'shin',
    material,
    limb([0, 0, 0], [0, -0.33, 0.005], 0.063 + ease + baggy, 0.055 + ease + baggy * 0.7),
    [-0.14, -0.44, -0.14],
    [0.14, 0.12, 0.14],
    colour,
  );
}
export function sleeves(
  c: Costume,
  colour: Colour,
  { ease = 0.01, baggy = 0, material = 'cloth' as MaterialName, fine = 1 } = {},
): void {
  c.form(
    'upper-arm',
    material,
    limb([0, 0, 0], [0, -0.265, 0], 0.06 + ease, 0.05 + ease + baggy),
    [-0.12, -0.38, -0.12],
    [0.12, 0.1, 0.12],
    colour,
    fine,
  );
  c.form(
    'forearm',
    material,
    limb([0, 0, 0], [0, -0.185, 0], 0.048 + ease + baggy, 0.041 + ease + baggy),
    [-0.12, -0.29, -0.12],
    [0.12, 0.11, 0.12],
    colour,
    fine,
  );
}
/** A band round each wrist. */
export function cuffs(c: Costume, colour: string, size = 0.052, material: MaterialName = 'cloth') {
  c.turned(
    'forearm',
    material,
    [
      [size - 0.012, -0.232],
      [size + 0.004, -0.23],
      [size + 0.007, -0.21],
      [size + 0.004, -0.185],
      [size - 0.012, -0.18],
    ],
    colour,
  );
}
/** Tall boots, with a turned top if `cuff` is given. */
export function boots(c: Costume, colour: string, cuff?: string, height = 0.22): void {
  c.form(
    'shin',
    'gloss',
    limb([0, -0.38 + height, 0], [0, -0.38, 0.004], 0.09, 0.075),
    [-0.12, -0.46, -0.12],
    [0.12, 0.04, 0.12],
    colour,
  );
  if (cuff) {
    const y = -0.38 + height + 0.045;
    c.turned(
      'shin',
      'gloss',
      [
        [0.08, y - 0.03],
        [0.098, y - 0.028],
        [0.108, y + 0.03],
        [0.1, y + 0.034],
        [0.08, y + 0.02],
      ],
      cuff,
    );
  }
  shoes(c, colour);
}
/** Shoes or boots over the foot. Clowns have long ones. */
export function shoes(c: Costume, colour: string, { long = 0, wide = 0, sole = '#2b2320' } = {}) {
  const form = blend(
    0.035,
    limb([0, 0.012, 0.01], [0, -0.025, 0.006], 0.055),
    limb([0, -0.034, 0.035], [0, -0.034 + wide * 0.35, -0.125 - long], 0.049, 0.047 + wide),
  );
  c.form(
    'foot',
    'gloss',
    (x, y, z) => Math.max(form(x, y, z), -0.076 - y),
    [-0.09 - wide, -0.11, -0.21 - long - wide],
    [0.09 + wide, 0.09, 0.12],
    colour,
  );
  c.box(
    'foot',
    'gloss',
    [0.074 + wide * 1.5, 0.016, 0.21 + long + wide],
    [0, -0.072, -0.043 - long / 2 - wide * 0.3],
    sole,
    [0, 0, 0],
    0.009,
  );
}
/** Mittens or gloves, with a thumb. */
export function gloves(c: Costume, colour: string, size = 1, material: MaterialName = 'cloth') {
  c.form(
    'forearm',
    material,
    blend(
      0.02,
      egg([0, -0.285, 0], [0.03 * size, 0.058 * size, 0.044 * size]),
      limb([0, -0.25, -0.03 * size], [0, -0.285, -0.055 * size], 0.018 * size, 0.016 * size),
    ),
    [-0.08, -0.38, -0.1],
    [0.08, -0.18, 0.08],
    colour,
    0.75,
  );
}

export function belt(c: Costume, colour: string, buckle?: string, size = 0.142, thick = 0.02) {
  c.hoop('hips', 'gloss', size, thick, colour, {
    at: [0, 0.095, 0.006],
    turn: [Math.PI / 2, 0, 0],
    size: [1.13, 0.86, 1.6],
  });
  if (buckle)
    c.box('hips', 'gold', [0.06, 0.05, 0.016], [0, 0.095, -0.142 * (size / 0.142)], buckle);
}

/** Buttons, or anything else in a row down the front. */
export function buttons(c: Costume, form: Form, heights: number[], colour: string, size = 0.012) {
  for (const y of heights) {
    c.blob('chest', 'gold', [0, y, front(form, 0, y) - 0.001], [size, size, size * 0.55], colour);
  }
}

/** A skirt, a robe or the bottom of a coat, open at the front if `open` is above 0. In radians. */
export function flare(
  c: Costume,
  colour: Colour,
  {
    from = 0.1,
    to = -0.2,
    wide = [0.15, 0.24] as readonly [number, number],
    folds = 9,
    depth = 0.05,
    open = 0,
    material = 'cloth' as MaterialName,
  } = {},
): void {
  const at = (lining: number) => (u: number, v: number) => {
    // Angle 0 is the front, so an open coat is open there.
    const angle = open + u * (Math.PI * 2 - open * 2);
    const wave = 1 + Math.sin(angle * folds) * depth * v;
    const far = (wide[0] + (wide[1] - wide[0]) * v ** 0.8) * wave - lining;
    return [
      Math.sin(angle) * far * 1.05,
      from + (to - from) * v,
      -Math.cos(angle) * far * 0.9 + 0.006,
    ] as Point;
  };
  const [across, along] = [pick(c.detail, 72, 26, 10), pick(c.detail, 10, 4, 1)];
  c.on('hips').add(material, sheet(across, along, at(0), true), { colour });
  c.on('hips').add(material, sheet(across, along, at(0.004)), { colour });
}

/** A cape that hangs from the shoulders. */
export function cape(c: Costume, outside: string, inside: string, length = 0.95, wide = 0.3) {
  const at = (lift: number) => (u: number, v: number) => {
    const side = u * 2 - 1;
    const fold = Math.cos(side * 11) * 0.016 * v;
    const x = side * (0.17 + (wide - 0.17) * v ** 0.7);
    const wrap = (1 - v) ** 3 * side * side * 0.12;
    return [
      x,
      0.42 - Math.abs(side) ** 3 * 0.045 - v * length,
      0.105 + v * 0.17 - wrap - side * side * 0.03 + fold + lift,
    ] as Point;
  };
  const [across, along] = [pick(c.detail, 44, 18, 6), pick(c.detail, 26, 10, 3)];
  c.on('chest').add('cloth', sheet(across, along, at(0.004)), { colour: outside });
  c.on('chest').add('cloth', sheet(across, along, at(-0.004), true), { colour: inside });
}

/** A pleated collar. */
export function ruff(c: Costume, colour: string, edge: string, y = 0.425, wide = 0.17): void {
  const around = pick(c.detail, 96, 40, 12);
  const at = (lift: number) => (u: number, v: number) => {
    const angle = u * Math.PI * 2;
    const far = 0.06 + v * (wide - 0.06);
    return [
      Math.sin(angle) * far,
      y + Math.sin(angle * 16) * 0.022 * v - v * 0.03 + lift,
      Math.cos(angle) * far,
    ] as Point;
  };
  const paint = (x: number, _y: number, z: number) =>
    Math.hypot(x, z) > wide - 0.02 ? edge : colour;
  const along = pick(c.detail, 5, 3, 1);
  c.on('chest').add('cloth', sheet(around, along, at(0.004), true), { colour: paint });
  c.on('chest').add('cloth', sheet(around, along, at(-0.004)), { colour: paint });
}

/** The painted eyes of a mascot. `size` is half of the width of one eye. */
export function eyes(
  c: Costume,
  skull: Form,
  {
    x = 0.07,
    y = 0.18,
    size = 0.034,
    iris = '#3b6ea8',
    white = '#fdfbf5',
    lash = undefined as string | undefined,
    lid = undefined as string | undefined,
  } = {},
): void {
  const z = front(skull, x, y);
  c.pair(
    'head',
    'gloss',
    [x, y, z + 0.006],
    [size, size * 1.28, size * 0.55],
    white,
    [0.06, -0.3, 0],
  );
  const out = z + 0.006 - size * 0.42;
  c.pair(
    'head',
    'gloss',
    [x * 0.94, y - size * 0.05, out],
    [size * 0.64, size * 0.8, size * 0.24],
    iris,
    [0.06, -0.2, 0],
  );
  c.pair(
    'head',
    'gloss',
    [x * 0.925, y - size * 0.05, out - size * 0.14],
    [size * 0.4, size * 0.54, size * 0.16],
    '#1b1512',
  );
  if (c.detail > 0) return;
  for (const side of [-1, 1]) {
    c.blob(
      'head',
      'gloss',
      [side * x * 0.925 - size * 0.16, y + size * 0.22, out - size * 0.27],
      size * 0.15,
      '#ffffff',
    );
    if (lash) {
      const arc = [-0.95, -0.4, 0.2, 0.8, 1.15].map((share): Point => [
        side * (x + share * size),
        y + Math.cos(share * 0.95) * size * 1.36,
        front(skull, x + share * size, y + size) - size * 0.32,
      ]);
      c.line('head', 'gloss', arc, size * 0.12, lash);
    }
    if (lid) {
      c.line(
        'head',
        'gloss',
        [-0.8, 0, 0.8].map((share): Point => [
          side * (x + share * size),
          y + size * (1.75 - Math.abs(share) * 0.35),
          front(skull, x + share * size, y + size * 1.6) - 0.002,
        ]),
        size * 0.17,
        lid,
      );
    }
  }
}

/** A line drawn on the front of a shape. */
export function drawn(
  c: Costume,
  form: Form,
  points: readonly (readonly [number, number])[],
  radius: number,
  colour: string,
  name: Worn = 'head',
): void {
  c.line(
    name,
    'gloss',
    points.map(([x, y]): Point => [x, y, front(form, x, y) - radius * 0.3]),
    radius,
    colour,
  );
}

export const smile = (y: number, wide: number, deep: number) =>
  [-1, -0.5, 0, 0.5, 1].map((share) => [share * wide, y - (1 - share * share) * deep] as const);

/** A whole-body suit for an animal, with a big soft tummy, paws and feet. */
export function suit(
  c: Costume,
  {
    fur,
    belly,
    paw = fur,
    foot = paw,
    pads,
    fat = 0.035,
    material = 'cloth' as MaterialName,
    pattern,
  }: {
    fur: string;
    belly?: string;
    paw?: string;
    foot?: string;
    pads?: string;
    fat?: number;
    material?: MaterialName;
    pattern?: (y: number, joint: Worn) => string;
  },
): void {
  const paint = (joint: Worn): Colour => (pattern ? (_x, y) => pattern(y, joint) : fur);
  const body = blend(
    0.08,
    egg([0, 0.12, -0.005], [0.17 + fat, 0.25, 0.145 + fat]),
    egg([0, 0.28, 0], [0.165 + fat * 0.7, 0.17, 0.12 + fat * 0.7]),
    mirrored(ball([0.15, 0.345, 0.005], 0.07 + fat * 0.3)),
  );
  c.form('chest', material, body, [-0.33, -0.2, -0.28], [0.33, 0.5, 0.28], paint('chest'));
  if (belly) {
    const patch = egg([0, 0.13, -0.05], [0.145 + fat * 0.75, 0.235, 0.118 + fat]);
    c.form('chest', material, patch, [-0.25, -0.13, -0.26], [0.25, 0.4, 0.0], belly);
  }
  c.form('hips', material, hipsForm(fat), [-0.28, -0.23, -0.24], [0.28, 0.24, 0.24], paint('hips'));
  c.form(
    'thigh',
    material,
    limb([0, 0, 0], [0, -0.41, 0], 0.092 + fat * 0.5, 0.075 + fat * 0.5),
    [-0.15, -0.55, -0.15],
    [0.15, 0.15, 0.15],
    paint('thigh'),
  );
  c.form(
    'shin',
    material,
    limb([0, 0, 0], [0, -0.35, 0], 0.075 + fat * 0.5, 0.078 + fat * 0.5),
    [-0.14, -0.48, -0.14],
    [0.14, 0.13, 0.14],
    paint('shin'),
  );
  c.form(
    'upper-arm',
    material,
    limb([0, 0, 0], [0, -0.265, 0], 0.068 + fat * 0.3, 0.06 + fat * 0.4),
    [-0.13, -0.38, -0.13],
    [0.13, 0.12, 0.13],
    paint('upper-arm'),
  );
  c.form(
    'forearm',
    material,
    limb([0, 0, 0], [0, -0.2, 0], 0.06 + fat * 0.4, 0.054 + fat * 0.4),
    [-0.12, -0.32, -0.12],
    [0.12, 0.12, 0.12],
    paint('forearm'),
  );
  gloves(c, paw, 1.45, material);
  const feet = blend(
    0.04,
    limb([0, 0.0, 0.0], [0, -0.03, 0], 0.075),
    egg([0, -0.045, -0.07], [0.095, 0.07, 0.15]),
    ...[-0.055, 0, 0.055].map((x) => ball([x, -0.045, -0.19 + Math.abs(x) * 0.5], 0.04)),
  );
  c.form(
    'foot',
    material,
    (x, y, z) => Math.max(feet(x, y, z), -0.08 - y),
    [-0.14, -0.13, -0.27],
    [0.14, 0.1, 0.13],
    foot,
  );
  if (!pads) return;
  for (const x of [-0.055, 0, 0.055]) {
    c.blob('foot', 'gloss', [x, -0.045, -0.222 + Math.abs(x) * 0.5], [0.014, 0.018, 0.014], pads);
  }
}

/** The usual size of a mascot's head, which covers a head and its hair. */
export const bigHead = (wide = 0.2, high = 0.19, deep = 0.195): Form =>
  egg([0, 0.155, 0], [wide, high, deep]);
export const HEAD_LOW: Point = [-0.34, -0.12, -0.42];
export const HEAD_HIGH: Point = [0.34, 0.52, 0.34];

/** A scarf or collar that hides where a mascot's head ends. */
export function collar(c: Costume, colour: string, size = 1): void {
  c.turned(
    'head',
    'cloth',
    [
      [0.05, -0.075],
      [0.13, -0.085],
      [0.15, -0.065],
      [0.145, -0.035],
      [0.12, -0.005],
      [0.08, 0.02],
    ],
    colour,
    { size: [1.08 * size, 1, 0.98 * size] },
  );
}

/** A wing with a rounded tip, made of a thin bent sheet. */
export function wings(
  c: Costume,
  shapes: readonly { from: Point; to: Point; wide: number }[],
  colour: Colour,
  edge: string,
  material: MaterialName = 'gloss',
): void {
  for (const { from, to, wide } of shapes) {
    for (const side of [-1, 1]) {
      const [a, b] = [new Vector3(...from), new Vector3(...to)];
      const along = b.clone().sub(a);
      const across = new Vector3(-along.y, along.x, 0).normalize();
      const at = (u: number, v: number): Point => {
        // Narrow where it joins the back, and round at the tip.
        const reach = Math.sin(Math.PI * Math.min(1, v * 0.92 + 0.04)) ** 0.75 * (0.45 + v * 0.65);
        const place = a
          .clone()
          .addScaledVector(along, v)
          .addScaledVector(across, (u * 2 - 1) * wide * reach);
        return [side * place.x, place.y, place.z + Math.cos((u * 2 - 1) * 1.4) * 0.02];
      };
      const [columns, rows] = [pick(c.detail, 12, 6, 2), pick(c.detail, 18, 8, 3)];
      c.on('chest').add(material, sheet(columns, rows, at, side > 0), { colour });
      c.on('chest').add(material, sheet(columns, rows, at, side < 0), { colour });
      if (c.detail === 2) continue;
      const rim = [
        ...Array.from({ length: 9 }, (_, index) => at(0, index / 8)),
        ...Array.from({ length: 9 }, (_, index) => at(1, 1 - index / 8)),
      ];
      const curve = new CatmullRomCurve3(rim.map((point) => new Vector3(...point)));
      c.line(
        'chest',
        'gloss',
        curve.getPoints(pick(c.detail, 40, 16, 0)).map((point): Point => point.toArray()),
        0.0055,
        edge,
      );
    }
  }
}
