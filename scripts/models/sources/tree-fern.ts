import { Color, Vector3 } from 'three';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { Blades, spread, sweep } from '../kit/plants.ts';
import { frond, pebbles, tufts } from '../kit/wild.ts';

type Point = [number, number, number];
const GREENS = ['#3f8f45', '#57a552', '#357d3e'];
const TOP = 3.0;

function fern(detail: Detail): Part {
  const part = new Part();
  const path: Point[] = [
    [0.12, -0.05, 0],
    [0.16, 0.8, 0.04],
    [0.06, 1.9, 0.04],
    [0, TOP, 0],
  ];
  part.add(
    'wood',
    sweep({
      path,
      rows: pick(detail, 44, 16, 5),
      sides: pick(detail, 14, 8, 5),
      twist: 0.8,
      radius: (along, side, row) =>
        (0.115 + 0.12 * (1 - along) ** 4 + 0.025 * Math.sin(along * Math.PI)) *
        (detail === 0 ? 1 + 0.1 * ((side + row) % 2) : 1),
    }),
    {
      colour: (x, y, z) => (Math.sin(y * 34 + Math.atan2(z, x) * 3) > 0.2 ? '#4a3322' : '#33241a'),
    },
  );
  const blades = new Blades();
  if (detail < 2) {
    // The feet of old leaves stick out of the trunk, thickest near the top.
    const stubs = pick(detail, 130, 44, 0);
    for (let stub = 0; stub < stubs; stub++) {
      const y = 0.15 + (stub / stubs) ** 0.8 * (TOP - 0.2);
      const angle = stub * 2.39996;
      const out = new Vector3(Math.sin(angle), 0, Math.cos(angle));
      const middle = new Vector3(0.13 * Math.cos(y * 0.55), y, 0.03);
      blades.add({
        base: middle.clone().addScaledVector(out, 0.1),
        tip: middle
          .clone()
          .addScaledVector(out, 0.2)
          .add(new Vector3(0, 0.16, 0)),
        width: 0.07,
        facing: out,
        colour: new Color('#6a4a2c').multiplyScalar(spread(0.7, 1.15)),
        lift: 0.01,
      });
    }
    // Dead leaves hang in a skirt below the living ones.
    for (let index = 0; index < 9; index++) {
      frond(
        part,
        blades,
        {
          from: new Vector3(0, TOP - 0.1, 0),
          angle: index * 2.4 + 0.5,
          length: 0.72,
          rise: 0.12,
          fall: 1.35,
          leaflets: 14,
          wide: 0.17,
          greens: ['#a8824a', '#8f6c3b'],
        },
        detail,
      );
    }
  }
  const rings = [
    { many: 13, length: 1.72, rise: 0.72, fall: 1.05, wide: 0.42 },
    { many: 10, length: 1.5, rise: 1.25, fall: 0.62, wide: 0.38 },
    { many: 5, length: 0.95, rise: 1.5, fall: 0.2, wide: 0.27 },
  ];
  for (const [ring, { many, ...shape }] of rings.entries()) {
    for (let index = 0; index < many; index++) {
      frond(
        part,
        blades,
        {
          ...shape,
          from: new Vector3(0, TOP, 0),
          angle: ((index + ring * 0.4) / many) * Math.PI * 2 + spread(-0.08, 0.08),
          leaflets: 40,
          greens: ring === 2 ? ['#7cbd58', '#69ad4c'] : GREENS,
        },
        detail,
      );
    }
  }
  if (detail < 2) {
    // New leaves uncurl from the middle, like the top of a violin.
    for (let index = 0; index < 4; index++) {
      const angle = index * 1.7 + 0.4;
      const [s, c] = [Math.sin(angle), Math.cos(angle)];
      const curl = Array.from({ length: 16 }, (_, step): Point => {
        if (step < 5) return [s * 0.05 * step * 0.4, TOP + step * 0.17, c * 0.05 * step * 0.4];
        const turn = (step - 5) * 0.62;
        const size = 0.13 * (1 - (step - 5) / 13);
        const out = 0.1 + 0.13 - Math.cos(turn) * size;
        return [s * out, TOP + 0.72 + Math.sin(turn) * size, c * out];
      });
      part.add(
        'leaf',
        sweep({
          path: curl,
          rows: pick(detail, 34, 16, 0),
          sides: pick(detail, 6, 4, 0),
          radius: (along) => 0.034 * (1 - along * 0.55),
        }),
        { colour: '#93b957' },
      );
    }
  }
  part.add('leaf', blades.geometry());
  // Small ferns grow round the foot.
  const young = new Blades();
  for (const [x, z] of [
    [-0.75, 0.45],
    [0.82, -0.35],
    [0.5, 0.75],
  ] as const) {
    for (let index = 0; index < 7; index++) {
      frond(
        part,
        young,
        {
          from: new Vector3(x, 0.02, z),
          angle: index * 0.9 + x,
          length: 0.55,
          rise: 0.42,
          fall: 0.28,
          leaflets: 15,
          wide: 0.17,
          greens: GREENS,
        },
        detail === 0 ? 0 : 2,
      );
    }
  }
  part.add('leaf', young.geometry());
  tufts(
    part,
    [
      [0.45, 0, 0.1],
      [-0.3, 0, -0.3],
    ],
    detail,
    { tall: 0.3 },
  );
  pebbles(
    part,
    [
      [-0.35, 0.55, 0.12],
      [0.25, -0.6, 0.1],
      [0.9, 0.35, 0.08],
    ],
    ['#7d8570', '#969b88'],
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: fern(detail) }),
  shading: 0.4,
} satisfies ModelSource;
