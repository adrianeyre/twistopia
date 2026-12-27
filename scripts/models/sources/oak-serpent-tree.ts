import { globe } from '../kit/coasters.ts';
import type { Point } from '../kit/coaster.ts';
import { PAINT, bar, tube } from '../kit/fairground.ts';
import { fern, rock, tufts } from '../kit/landscape.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { Blades, choose, clump, spread, sweep } from '../kit/plants.ts';
import { blend, carve, limb, sculpt } from '../kit/sculpt.ts';
import { Vector3 } from 'three';

/**
 * The oldest oak in the park, hollow from front to back. The rails go through at 1.6 m, and the
 * way through leaves room for raised arms.
 */
const [BARK, DEEP, HEART, MOSS] = ['#7d5d3e', '#5b4029', '#b98a55', '#7b9a4c'];
const LEAVES = ['#4b7f38', '#5f9440', '#6fa348', '#3f7033'] as const;

/** Where the branches end, and how big a cloud of leaves each one carries. */
const CLOUDS: readonly (readonly [Point, number])[] = [
  [[0, 16.4, 0], 3.4],
  [[-3.4, 14.2, 1.2], 2.5],
  [[3.3, 14.4, 1.0], 2.6],
  [[0.4, 14.0, -3.2], 2.5],
  [[-0.6, 13.6, 3.4], 2.3],
  [[-3.2, 12.2, -2.4], 2.1],
  [[3.5, 12.0, -2.3], 2.1],
  [[3.3, 11.4, 3.2], 1.8],
];

function trunk(part: Part, detail: Detail): void {
  const grooves = (x: number, y: number, z: number) =>
    Math.sin(Math.atan2(z, x) * 15 + Math.sin(y * 0.8) * 1.6 + Math.sin(y * 2.1) * 0.4) * 0.09;
  const roots = Array.from({ length: 9 }, (_, index) => {
    const angle = 0.35 + (index / 9) * Math.PI * 2;
    // None of them crosses the way through.
    const isClear = Math.abs(Math.cos(angle)) > 0.62;
    const reach = isClear ? 4.9 : 3.0;
    return limb(
      [Math.cos(angle) * 2.5, 2.4, Math.sin(angle) * 2.2],
      [Math.cos(angle) * reach, 0.05, Math.sin(angle) * (isClear ? 4.4 : 2.6)],
      1.0,
      0.35,
    );
  });
  const body = blend(
    1.3,
    limb([0, 0.5, 0], [0, 6.5, 0], 3.35, 2.75),
    limb([0, 6, 0], [0.1, 10.2, 0], 2.7, 1.5),
    ...roots,
  );
  const hollow = blend(
    0.4,
    limb([0, 3.6, -9], [0, 3.6, 9], 1.95),
    limb([0, 1.2, -9], [0, 1.2, 9], 1.85),
  );
  part.add(
    'wood',
    sculpt(
      carve(0.25, (x, y, z) => body(x, y, z) + grooves(x, y, z), hollow),
      [-5.6, -0.3, -5.0],
      [5.6, 11.4, 5.0],
      pick(detail, 0.17, 0.34, 0.72),
      (x, y, z) => {
        if (hollow(x, y, z) < 0.1) return Math.sin(y * 9 + z * 0.8) > 0.3 ? '#a37746' : HEART;
        if (y < 0.7 + Math.sin(x * 1.9 + z * 2.6) * 0.75) return MOSS;
        return grooves(x, y, z) > 0.03 ? DEEP : BARK;
      },
    ),
  );
}

function branches(part: Part, detail: Detail): void {
  for (const [[x, y, z], size] of CLOUDS.slice(1)) {
    part.add(
      'wood',
      sweep({
        path: [
          [x * 0.12, 8.2, z * 0.12],
          [x * 0.42, 9.6 + (y - 12) * 0.2, z * 0.42],
          [x * 0.82, y - size * 0.6, z * 0.82],
          [x, y, z],
        ],
        rows: pick(detail, 16, 8, 3),
        sides: pick(detail, 10, 7, 4),
        radius: (along) => 0.72 * (1 - along) ** 0.8 + 0.12,
      }),
      { colour: BARK, vary: 0.05 },
    );
  }
  bar(part, 'wood', [0.1, 9.5, 0], [0, 14, 0], 0.7, BARK, detail);
  for (const [[x, y, z], size] of CLOUDS) {
    // Each cloud is a few lumps, with loose leaves standing out all over them.
    const lumps = pick(detail, 5, 3, 1);
    for (let lump = 0; lump < lumps; lump++) {
      const angle = lump * 2.4 + x;
      const out = lump === 0 ? 0 : size * 0.45;
      const own = lump === 0 ? size * (detail === 2 ? 1.05 : 0.86) : size * 0.55;
      part.add(
        'leaf',
        clump([own, own * 0.72, own], pick(detail, 16, 10, 7), pick(detail, 11, 7, 5), 0.13),
        {
          at: [
            x + Math.cos(angle) * out,
            y + (lump % 2 ? 0.45 : -0.3) * (lump ? 1 : 0),
            z + Math.sin(angle) * out,
          ],
          colour: LEAVES[lump % LEAVES.length] ?? LEAVES[0],
          vary: 0.08,
        },
      );
    }
    const blades = new Blades();
    const count = pick(detail, 190, 50, 0);
    for (let leaf = 0; leaf < count; leaf++) {
      const rise = spread(-0.55, 1);
      const flat = Math.sqrt(1 - Math.min(1, rise * rise));
      const turn = leaf * 2.4;
      const out = new Vector3(Math.sin(turn) * flat, rise * 0.74, Math.cos(turn) * flat);
      const base = new Vector3(x, y, z).addScaledVector(out, size * spread(0.84, 0.98));
      blades.add({
        base,
        tip: base
          .clone()
          .addScaledVector(out, spread(0.3, 0.55))
          .add(new Vector3(0, -0.06, 0)),
        width: 0.34,
        facing: out
          .clone()
          .add(new Vector3(0, 0.5, 0))
          .normalize(),
        colour: choose(LEAVES),
        blunt: 0.4,
      });
    }
    if (count > 0) part.add('leaf', blades.geometry());
  }
}

function tree(detail: Detail): Part {
  const part = new Part();
  trunk(part, detail);
  branches(part, detail);
  if (detail === 2) return part;
  // Lanterns light the inside, where they are out of reach.
  for (const z of [-2.2, 0, 2.2]) {
    bar(part, 'metal', [0, 5.6, z], [0, 5.25, z], 0.03, PAINT.iron, detail);
    part.add('bulb', globe(detail, 14), { at: [0, 5.12, z], size: 0.16, colour: '#ffd98a' });
  }
  // Shelves of fungus climb the bark on both sides of each doorway, and shine at night.
  for (const facing of [-1, 1]) {
    for (let index = 0; index < 11; index++) {
      const side = index % 2 ? 1 : -1;
      const y = 1.4 + index * 0.42;
      const size = 0.42 - (index % 3) * 0.09;
      part.add(index % 3 === 1 ? 'glow' : 'gloss', globe(detail, 16), {
        at: [side * (2.35 - index * 0.03), y, facing * (2.55 - index * 0.075)],
        size: [size, 0.1, size * 0.8],
        colour: index % 3 === 1 ? '#c8ff8a' : '#e6b069',
      });
    }
  }
  // An owl looks out of a knot hole over each doorway.
  for (const facing of [-1, 1]) {
    const z = facing * 2.72;
    part.add('matte', globe(detail, 18), {
      at: [0, 7.0, z - facing * 0.12],
      size: [0.62, 0.74, 0.3],
      colour: '#2d2018',
    });
    part.add('matte', clump([0.4, 0.52, 0.3], 16, 11, 0.04), {
      at: [0, 6.85, z + facing * 0.1],
      colour: '#a5794f',
    });
    for (const side of [-1, 1]) {
      part.add('gloss', globe(detail, 14), {
        at: [side * 0.16, 7.04, z + facing * 0.34],
        size: [0.16, 0.16, 0.06],
        colour: '#f4e4c2',
      });
      part.add('bulb', globe(detail, 12), {
        at: [side * 0.16, 7.04, z + facing * 0.38],
        size: [0.085, 0.085, 0.05],
        colour: '#ffc64a',
      });
      part.add(
        'matte',
        tube(
          [
            [side * 0.2, 7.22, z + facing * 0.2],
            [side * 0.32, 7.44, z + facing * 0.24],
          ],
          0.05,
          detail,
        ),
        { colour: '#7d5836' },
      );
    }
    part.add('gloss', clump([0.05, 0.09, 0.06], 8, 6, 0), {
      at: [0, 6.92, z + facing * 0.4],
      colour: '#e0902f',
    });
  }
  for (const [x, z, size] of [
    [-4.9, 3.6, 0.5],
    [4.9, -3.8, 0.6],
    [-4.8, -4.2, 0.4],
    [5.1, 3.4, 0.4],
  ] as const) {
    rock(part, [x, 0.12, z], size, detail, ['#7f7c70', '#8fa05e']);
  }
  for (const [x, z] of [
    [-3.6, 4.6],
    [3.5, 4.7],
    [-3.5, -4.7],
    [3.7, -4.6],
    [5.2, 0.4],
    [-5.2, -0.6],
  ] as const) {
    fern(part, [x, 0, z], 0.9, detail);
  }
  tufts(
    part,
    Array.from({ length: 40 }, (_, index): Point => {
      const angle = index * 2.4;
      return [Math.cos(angle) * 5.2, 0, Math.sin(angle) * 5.2];
    }).filter(([x]) => Math.abs(x) > 2),
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: tree(detail) }),
  shading: 0.6,
} satisfies ModelSource;
