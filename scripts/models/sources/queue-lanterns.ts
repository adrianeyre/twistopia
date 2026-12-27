import {
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';
import { PAINT, rounded, sheet } from '../kit/fairground.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { Blades, choose, spread, sweep } from '../kit/plants.ts';

type Point = [number, number, number];

const TIMBER = '#c49a68';
const [X, Z, FOOT, RISE] = [1.38, 0.45, 2.42, 0.86];
/** Where each paper lantern hangs: middle, radius and colour. */
const LANTERNS: readonly (readonly [...Point, number, string])[] = [
  [0, 2.88, 0.14, 0.19, '#e8431c'],
  [-0.46, 2.79, -0.2, 0.155, '#e59a12'],
  [0.46, 2.79, -0.16, 0.155, '#d92f5c'],
  [-0.88, 2.72, 0.18, 0.125, '#2c9a5a'],
  [0.88, 2.72, 0.2, 0.125, '#3560cc'],
];

/** The middle of the arch's timber, from one foot at 0 to the other at 1. */
const arch = (share: number, grow = 0): [number, number] => {
  const angle = Math.PI * share;
  return [-Math.cos(angle) * (X + grow), FOOT + Math.sin(angle) * (RISE + grow)];
};
const archHeight = (x: number) => FOOT + RISE * Math.sqrt(Math.max(0, 1 - (x / X) ** 2));

function curve(detail: Detail): ExtrudeGeometry {
  const steps = pick(detail, 24, 12, 5);
  const shape = new Shape();
  for (let index = 0; index <= steps; index++) {
    const [x, y] = arch(index / steps, 0.045);
    if (index === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let index = steps; index >= 0; index--) shape.lineTo(...arch(index / steps, -0.045));
  shape.closePath();
  return new ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false });
}

/** A paper lantern: a ribbed, glowing globe between two dark rings, with a tassel. */
function lantern(
  part: Part,
  [x, y, z, radius, colour]: (typeof LANTERNS)[number],
  detail: Detail,
): void {
  const ribs = pick(detail, 9, 5, 0);
  const tall = radius * 0.86;
  if (detail === 2) {
    for (let side = 0; side < 4; side++) {
      const outline = [
        new Vector2(radius * 0.5, radius * -0.82),
        new Vector2(radius, 0),
        new Vector2(radius * 0.5, radius * 0.82),
      ];
      const quarter = new LatheGeometry(outline, 1, (side * Math.PI) / 2, Math.PI / 2);
      part.add(side % 2 ? 'cloth' : 'bulb', quarter, {
        at: [x, y, z],
        colour: side % 2 ? colour : PAINT.bulb,
      });
    }
    return;
  }
  const outline: [number, number][] = [];
  const rows = detail === 0 ? ribs * 2 : ribs;
  for (let index = 0; index <= rows; index++) {
    const angle = Math.PI * (0.1 + (index / rows) * 0.8);
    const pinch = detail === 0 && index % 2 === 0 ? 0.955 : 1;
    outline.push([Math.sin(angle) * radius * pinch, -Math.cos(angle) * tall]);
  }
  // Coloured paper and plain, glowing paper take turns round the lantern.
  const gores = 8;
  const profile = outline.map(([out, up]) => new Vector2(out, up));
  for (let gore = 0; gore < gores; gore++) {
    const wide = (Math.PI * 2) / gores;
    const steps = pick(detail, 2, 1, 0);
    part.add(gore % 2 ? 'cloth' : 'bulb', new LatheGeometry(profile, steps, gore * wide, wide), {
      at: [x, y, z],
      colour: gore % 2 ? colour : '#fff0c8',
    });
  }
  const [ring, end] = [radius * 0.36, tall * Math.cos(Math.PI * 0.1)];
  for (const side of [-1, 1]) {
    part.add('gloss', new CylinderGeometry(ring, ring, 0.028, pick(detail, 14, 7, 0)), {
      at: [x, y + side * end, z],
      colour: PAINT.darkRed,
    });
  }
  part.add('cloth', new CylinderGeometry(0.014, 0.024, 0.085, pick(detail, 8, 4, 0)), {
    at: [x, y - end - 0.055, z],
    colour: PAINT.gold,
  });
  const top = archHeight(x);
  part.add('metal', new CylinderGeometry(0.006, 0.006, top - y - end, 4, 1, true), {
    at: [x, (top + y + end) / 2, z],
    colour: PAINT.iron,
  });
}

/** Ivy that winds up the legs and along the arch. */
function ivy(part: Part, detail: Detail): void {
  const leaves = new Blades();
  const vines = [
    { side: -1, z: Z, reach: 0.44, start: 0 },
    { side: 1, z: -Z, reach: 0.47, start: 2 },
    { side: 1, z: Z, reach: 0.2, start: 4 },
    { side: -1, z: -Z, reach: 0.22, start: 1 },
  ];
  for (const { side, z, reach, start } of vines) {
    const total = 2.4 + reach * 4.2;
    const place = (share: number): Vector3 => {
      const far = share * total;
      const turn = start + far * 5.5;
      const out = 0.062;
      if (far < FOOT) {
        return new Vector3(side * X + Math.sin(turn) * out, far, z + Math.cos(turn) * out);
      }
      const along = ((far - FOOT) / (total - FOOT)) * reach;
      const [x, y] = arch(along, Math.sin(turn) * out);
      return new Vector3(side * -x, y, z + Math.cos(turn) * out);
    };
    part.add(
      'wood',
      sweep({
        path: Array.from({ length: 31 }, (_, index) => place(index / 30).toArray()),
        rows: pick(detail, 48, 18, 0),
        sides: 3,
        radius: (along) => 0.013 * (1 - along * 0.6),
      }),
      { colour: '#5d5a35' },
    );
    const count = Math.round(total * pick(detail, 40, 17, 0));
    for (let index = 0; index < count; index++) {
      const base = place((index + 0.5) / count);
      const inwards = base.y < FOOT ? side * X : 0;
      const out = new Vector3(base.x - inwards, base.y < FOOT ? 0.02 : base.y - 1.9, base.z - z);
      out.normalize();
      const length = pick(detail, 0.105, 0.135, 0) * spread(0.7, 1.15);
      const facing = out
        .clone()
        .add(new Vector3(spread(-0.4, 0.4), 0.35, spread(-0.4, 0.4)))
        .normalize();
      const hang = new Vector3(spread(-1, 1), spread(-1, 0.2), spread(-1, 1));
      const tip = base.clone().add(
        hang
          .addScaledVector(facing, -hang.dot(facing) + 0.2)
          .normalize()
          .multiplyScalar(length),
      );
      // Nobody should walk into the leaves.
      if (tip.y < 2.5) tip.x = side * Math.max(1.27, Math.min(1.48, Math.abs(tip.x)));
      tip.x = Math.max(-1.48, Math.min(1.48, tip.x));
      leaves.add({
        base: base.addScaledVector(out, 0.012),
        tip,
        width: length * 0.85,
        facing,
        colour: new Color(choose(['#4c8a3a', '#5d9d45', '#3d7634', '#7db155'])).multiplyScalar(
          spread(0.85, 1.12),
        ),
        widest: 0.36,
        lift: length * 0.1,
      });
      if (detail === 0 && random() < 0.07) {
        leaves.bloom(
          base.clone().addScaledVector(out, 0.05),
          facing,
          0.045,
          5,
          '#fbf4e8',
          '#f2bf3a',
        );
      }
    }
  }
  part.add('leaf', leaves.geometry());
}

function frame(part: Part, detail: Detail): void {
  const near = detail === 2 ? 2 : 1;
  const bow = curve(detail);
  for (const z of [-Z, Z]) {
    part.add('wood', bow, { at: [0, 0, z - 0.035], colour: TIMBER });
    for (const side of [-1, 1]) {
      part.add('wood', rounded([0.085, FOOT + 0.02, 0.085], 0.012, near), {
        at: [side * X, FOOT / 2, z],
        colour: TIMBER,
        vary: 0.05,
      });
      if (detail === 2) continue;
      part.add('gloss', rounded([0.125, 0.12, 0.125], 0.015, near), {
        at: [side * X, 0.06, z],
        colour: PAINT.white,
      });
      part.add('gloss', rounded([0.12, 0.05, 0.12], 0.015, near), {
        at: [side * X, FOOT - 0.02, z],
        colour: PAINT.white,
      });
    }
  }
  // Slats join the two bows, and carry the lanterns.
  const xs = detail === 2 ? [-0.88, 0, 0.88] : [-1.24, -0.88, -0.46, 0, 0.46, 0.88, 1.24];
  for (const x of xs) {
    const lean = Math.atan2(-(x / X) * RISE, Math.sqrt(Math.max(0.05, 1 - (x / X) ** 2)) * X);
    part.add('wood', rounded([0.075, 0.04, Z * 2 + 0.3], 0.01, near), {
      at: [x + Math.sin(-lean) * 0.055, archHeight(x) + Math.cos(lean) * 0.055, 0],
      turn: [0, 0, lean],
      colour: TIMBER,
      vary: 0.1,
    });
  }
  if (detail === 2) return;
  // Crossed laths fill each side.
  for (const side of [-1, 1]) {
    for (const [low, high] of [
      [0.35, 1.15],
      [1.15, 1.95],
    ] as const) {
      for (const lean of [-1, 1]) {
        part.box('wood', [0.016, Math.hypot(high - low, Z * 2), 0.03], {
          at: [side * (X + lean * 0.009), (low + high) / 2, 0],
          turn: [lean * Math.atan2(Z * 2, high - low), 0, 0],
          colour: '#d8b382',
          vary: 0.08,
        });
      }
    }
    for (const y of [0.33, 1.15, 1.97]) {
      part.box('wood', [0.04, 0.04, Z * 2], { at: [side * X, y, 0], colour: TIMBER, vary: 0.08 });
    }
  }
}

/** A ribbon tied round the front of the arch in loops. */
function ribbon(part: Part, detail: Detail): void {
  const loops = 6;
  const steps = pick(detail, 48, 24, 0);
  part.add(
    'cloth',
    sheet(steps, 1, (u, v) => {
      const share = 0.1 + u * 0.8;
      const [x, y] = arch(share);
      const drape = Math.abs(Math.sin(u * Math.PI * loops));
      return [x, y - 0.02 - drape * 0.12 + (v - 0.5) * 0.06, Z + 0.05 + drape * 0.035];
    }),
    { colour: PAINT.red },
  );
  for (let index = 0; index <= loops; index++) {
    const [x, y] = arch(0.1 + (index / loops) * 0.8);
    part.add('gold', new SphereGeometry(0.026, pick(detail, 10, 5, 0), pick(detail, 7, 4, 0)), {
      at: [x, y - 0.02, Z + 0.058],
      colour: PAINT.gold,
    });
  }
}

function decoration(detail: Detail): Part {
  const part = new Part();
  frame(part, detail);
  for (const one of LANTERNS) lantern(part, one, detail);
  if (detail < 2) {
    ribbon(part, detail);
    ivy(part, detail);
  } else {
    // A ragged green line stands for the ivy.
    for (const side of [-1, 1]) {
      part.add(
        'leaf',
        sweep({
          path: [
            [side * X, 0.1, side * -Z],
            [side * X, 1.3, side * -Z],
            [side * X, 2.4, side * -Z],
          ],
          rows: 3,
          sides: 3,
          radius: (_, corner) => (corner ? 0.075 : 0.09),
          twist: 0.4,
        }),
        { colour: '#4c8a3a' },
      );
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: decoration(detail) }),
  shading: 0.35,
} satisfies ModelSource;
