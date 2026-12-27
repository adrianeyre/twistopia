import { ConeGeometry, Shape, SphereGeometry, TorusGeometry } from 'three';
import { cutout } from './buildings.ts';
import { bar } from './fairground.ts';
import { Part, pick, random } from './part.ts';
import type { Detail } from './part.ts';
import { blend, egg, limb, mirrored, sculpt } from './sculpt.ts';

/** Moons, nests and bats, for Coasters that fly at night. */

type Point = readonly [number, number, number];

/** A new moon that stands in the plane of X and Y, facing +Z, with its horns to the right. */
export function crescent(
  part: Part,
  radius: number,
  thick: number,
  colour: string,
  detail: Detail,
): void {
  const shape = new Shape();
  const steps = pick(detail, 40, 20, 10);
  const horn = 0.72;
  // Out round the edge of the moon, and back along the edge of the shadow on it.
  for (let step = 0; step <= steps; step++) {
    const angle = horn + (step / steps) * (Math.PI * 2 - horn * 2);
    const [x, y] = [Math.cos(angle) * radius, Math.sin(angle) * radius];
    if (step === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const middle = radius * 0.42;
  const inner = Math.hypot(Math.cos(horn) * radius - middle, Math.sin(horn) * radius);
  const from = Math.atan2(-Math.sin(horn) * radius, Math.cos(horn) * radius - middle);
  for (let step = 1; step < steps; step++) {
    const angle = from - (step / steps) * (Math.PI * 2 + 2 * from);
    shape.lineTo(middle + Math.cos(angle) * inner, Math.sin(angle) * inner);
  }
  shape.closePath();
  part.add('glow', cutout(shape, thick, detail), { at: [0, 0, -thick / 2], colour });
}

/** A nest of crossed sticks with three speckled eggs in it. */
export function nest(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  const sticks = pick(detail, 90, 36, 10);
  for (let stick = 0; stick < sticks; stick++) {
    const angle = (stick / sticks) * Math.PI * 2 * 5.3;
    const layer = stick / sticks;
    const out = size * (0.72 + layer * 0.34 + random() * 0.08);
    const reach = 0.42 + random() * 0.16;
    const rise = y + size * (0.06 + layer * 0.5);
    bar(
      part,
      'wood',
      [
        x + Math.cos(angle - reach) * out,
        rise + (random() - 0.5) * 0.16 * size,
        z + Math.sin(angle - reach) * out,
      ],
      [
        x + Math.cos(angle + reach) * out,
        rise + (random() - 0.5) * 0.16 * size,
        z + Math.sin(angle + reach) * out,
      ],
      size * 0.05,
      ['#5a4636', '#6d5641', '#473629'][stick % 3] as string,
      detail === 0 ? 1 : 2,
    );
  }
  for (let egg = 0; egg < 3; egg++) {
    const angle = egg * 2.1 + 0.4;
    part.add(
      'gloss',
      new SphereGeometry(0.24 * size, pick(detail, 16, 10, 6), pick(detail, 12, 8, 5)),
      {
        at: [x + Math.cos(angle) * 0.3 * size, y + 0.42 * size, z + Math.sin(angle) * 0.3 * size],
        size: [1, 1.3, 1],
        colour: '#a9c4e0',
      },
    );
  }
}

export interface BatLook {
  readonly fur: string;
  readonly face: string;
  readonly ear: string;
  readonly wing: string;
  /** Wings spread out, or wrapped round it while it hangs asleep. */
  readonly pose: 'flying' | 'asleep';
}

/** The friendly face of a bat that looks along -Z, about half a metre across without its ears. */
export function batHead({ fur, face, ear, pose }: BatLook, detail: Detail): Part {
  const part = new Part();
  part.add(
    'matte',
    sculpt(
      blend(
        0.08,
        egg([0, 0, 0], [0.25, 0.23, 0.22]),
        egg([0, -0.06, -0.15], [0.14, 0.1, 0.12]),
        mirrored(egg([0.13, -0.07, -0.12], [0.09, 0.08, 0.09])),
      ),
      [-0.36, -0.34, -0.36],
      [0.36, 0.32, 0.32],
      pick(detail, 0.03, 0.055, 0.12),
      (x, y, z) => (z < -0.08 && y < 0.03 + Math.abs(x) * 0.3 ? face : fur),
    ),
  );
  part.add('gloss', new SphereGeometry(0.045, pick(detail, 12, 8, 5), pick(detail, 8, 6, 4)), {
    at: [0, -0.03, -0.275],
    size: [1.25, 0.8, 0.8],
    colour: '#3a2530',
  });
  for (const side of [-1, 1]) {
    const shell = new Part();
    const round = pick(detail, 14, 9, 5);
    // A tall ear, hollow at the front.
    shell.add('matte', new ConeGeometry(0.15, 0.42, round), {
      at: [0, 0.2, 0],
      size: [1, 1, 0.5],
      colour: fur,
    });
    shell.add('matte', new ConeGeometry(0.105, 0.31, round), {
      at: [0, 0.165, -0.036],
      size: [1, 1, 0.5],
      colour: ear,
    });
    part.join(shell, { at: [side * 0.15, 0.14, 0], turn: [0.1, side * -0.2, side * -0.32] });
    if (pose === 'asleep') {
      if (detail < 2)
        part.add('gloss', new TorusGeometry(0.05, 0.012, 5, 10, Math.PI), {
          at: [side * 0.1, 0.06, -0.21],
          turn: [0.2, side * -0.4, Math.PI],
          colour: '#2a1a24',
        });
      continue;
    }
    part.add('gloss', new SphereGeometry(0.082, pick(detail, 16, 9, 6), pick(detail, 12, 7, 5)), {
      at: [side * 0.1, 0.055, -0.175],
      colour: '#fffaf0',
    });
    part.add('gloss', new SphereGeometry(0.046, pick(detail, 12, 7, 5), pick(detail, 10, 6, 4)), {
      at: [side * 0.092, 0.057, -0.225],
      colour: '#221822',
    });
    if (detail === 2) continue;
    part.add('glow', new SphereGeometry(0.013, 6, 5), {
      at: [side * 0.078, 0.078, -0.266],
      colour: '#ffffff',
    });
    // Two tiny teeth in a smile.
    part.add('gloss', new ConeGeometry(0.014, 0.045, 5), {
      at: [side * 0.045, -0.125, -0.25],
      turn: [Math.PI, 0, 0],
      colour: '#ffffff',
    });
  }
  if (detail < 2)
    part.add('gloss', new TorusGeometry(0.08, 0.01, 5, 14, Math.PI), {
      at: [0, -0.075, -0.262],
      turn: [-0.75, 0, Math.PI],
      size: [1, 0.62, 1],
      colour: '#3a2530',
    });
  return part;
}

/** The skin of one bat's wing with its long fingers, for each side. */
export function batWings(
  part: Part,
  {
    at,
    span,
    deep,
    lean,
    colour,
    bone,
  }: {
    readonly at: Point;
    readonly span: number;
    readonly deep: number;
    readonly lean: number;
    readonly colour: string;
    readonly bone: string;
  },
  detail: Detail,
): void {
  // Each finger ends at a point, and the skin hangs in a curve between one and the next.
  const tips: readonly (readonly [number, number])[] = [
    [1, -0.12],
    [0.86, 0.46],
    [0.6, 0.78],
    [0.3, 0.86],
    [0, 0.66],
  ];
  for (const side of [-1, 1]) {
    const shape = new Shape().moveTo(0, 0.3).lineTo(0.42, 0.42).lineTo(1, 0.12);
    tips.slice(1).forEach(([x, back], index) => {
      const [px, pb] = tips[index] as readonly [number, number];
      shape.quadraticCurveTo(((px + x) / 2) * 0.9, -((pb + back) / 2) * 0.72, x, -back);
    });
    const wing = new Part();
    wing.add('cloth', cutout(shape.closePath(), 0.01, detail, pick(detail, 6, 3, 1)), {
      size: [side * span, deep, 1],
      colour: (x, y) =>
        Math.abs(Math.sin(Math.atan2(y - deep * 0.4, Math.abs(x)) * 9)) > 0.75 ? bone : colour,
    });
    if (detail < 2) {
      const wrist: Point = [side * 0.42 * span, 0.42 * deep, 0.005];
      bar(wing, 'matte', [0, 0.3 * deep, 0.005], wrist, 0.03, bone, detail);
      for (const [x, back] of tips.slice(0, 4))
        bar(wing, 'matte', wrist, [side * x * span, -back * deep, 0.005], 0.018, bone, detail);
      wing.add('gloss', new ConeGeometry(0.02, 0.09, 5), {
        at: [wrist[0], wrist[1] + 0.05, 0],
        colour: '#efe3d0',
      });
    }
    // Lie the wing flat, with its fingers pointing back along +Z.
    const flat = new Part();
    flat.join(wing, { turn: [-Math.PI / 2, 0, 0] });
    part.join(flat, { at: [side * at[0], at[1], at[2]], turn: [0, 0, side * lean] });
  }
}

/** A whole bat. One in flight looks along -Z, and one asleep hangs from its feet at the origin. */
export function bat(look: BatLook, detail: Detail): Part {
  const { fur, face, wing, pose } = look;
  const part = new Part();
  const cell = pick(detail, 0.045, 0.08, 0.16);
  if (pose === 'flying') {
    part.add(
      'matte',
      sculpt(
        egg([0, -0.06, 0.34], [0.2, 0.19, 0.34]),
        [-0.3, -0.34, -0.1],
        [0.3, 0.22, 0.78],
        cell,
        (_x, y) => (y < -0.12 ? face : fur),
      ),
    );
    part.join(batHead(look, detail), { at: [0, 0.04, -0.06] });
    batWings(
      part,
      { at: [0.1, 0.02, 0.3], span: 1.15, deep: 0.62, lean: 0.22, colour: wing, bone: fur },
      detail,
    );
    return part;
  }
  // Wrapped up in its own wings like a parcel.
  part.add(
    'matte',
    sculpt(
      blend(
        0.1,
        egg([0, -0.52, 0], [0.24, 0.42, 0.2]),
        limb([0, -0.05, 0], [0, -0.3, 0], 0.07, 0.16),
      ),
      [-0.36, -1.02, -0.32],
      [0.36, 0.08, 0.32],
      cell,
      (x, _y, z) => (z < 0 && Math.abs(x) < 0.035 ? face : Math.sin(x * 34) > 0.6 ? fur : wing),
    ),
  );
  part.join(batHead(look, detail), { at: [0, -1.02, -0.02], turn: [0, 0, Math.PI] });
  for (const side of [-1, 1])
    bar(part, 'matte', [side * 0.05, 0.02, 0], [side * 0.05, -0.14, 0], 0.022, fur, detail);
  return part;
}
