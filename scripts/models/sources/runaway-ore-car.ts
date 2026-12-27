import { CylinderGeometry, DodecahedronGeometry, SphereGeometry } from 'three';
import { block, headlights, runningGear, sides } from '../kit/coaster.ts';
import type { CarLook } from '../kit/coaster.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import { PAINT, bar, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [GREEN, RUST, IRON, YELLOW] = ['#4c6b58', '#8c4a2b', '#4a4f50', '#e0a526'];
const LOOK: CarLook = {
  style: 'mine',
  frame: '#33302c',
  wheel: RUST,
  seat: '#3a332c',
  padding: '#5f5243',
  bar: YELLOW,
  holds: 'lap',
  floor: 0.6,
};

/** A steel tipper with ribs, streaked with rust. */
function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  const worn = (_x: number, y: number, z: number): string =>
    Math.sin(z * 9 + Math.sin(z * 23) * 2) * 0.12 + 0.36 > y ? RUST : GREEN;
  sides(
    part,
    {
      edge: [
        [-1.34, 0.96],
        [-0.7, 0.96],
        [-0.6, 0.8],
        [0.0, 0.8],
        [0.1, 0.92],
        [0.4, 0.8],
        [0.95, 0.84],
        [1.34, 0.96],
      ],
      bottom: [
        [-0.95, 0.18],
        [0.95, 0.18],
      ],
      half: 0.68,
      material: 'matte',
      colour: worn,
      trim: IRON,
      trimMaterial: 'metal',
    },
    detail,
  );
  for (const [z, turn] of [
    [-1.16, -0.45],
    [1.16, 0.45],
  ] as const) {
    part.add('matte', rounded([1.3, 0.84, 0.07], 0.02, detail), {
      at: [0, 0.56, z],
      turn: [turn, 0, 0],
      colour: GREEN,
    });
  }
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    for (let rib = 0; rib < 6; rib++) {
      const z = -0.85 + rib * 0.34;
      block(part, 'metal', [0.06, 0.6, 0.05], [side * 0.72, 0.5, z], IRON, detail);
      for (const y of [0.28, 0.44, 0.6, 0.74]) {
        part.add('metal', new SphereGeometry(0.017, 6, 4), {
          at: [side * 0.725, y, z + 0.11],
          colour: '#7a6a58',
        });
      }
    }
    // The pivot that it tips on.
    part.add('metal', new CylinderGeometry(0.13, 0.13, 0.08, pick(detail, 20, 10, 6)), {
      at: [side * 0.77, 0.36, 0],
      turn: [0, 0, Math.PI / 2],
      colour: YELLOW,
    });
  }
  return part;
}

/** A heap of ore behind a striped snowplough, on its way without a driver. */
function nose(detail: Detail): Part {
  const part = new Part();
  part.add('matte', rounded([1.2, 0.56, 0.9], 0.05, detail), {
    at: [0, 0.42, -1.66],
    colour: RUST,
  });
  const lumps = pick(detail, 30, 16, 7);
  for (let index = 0; index < lumps; index++) {
    const round = index * 2.4;
    const out = Math.sqrt(index / lumps);
    part.add('matte', new DodecahedronGeometry(0.1 + ((index * 7) % 5) * 0.018), {
      at: [Math.cos(round) * out * 0.5, 0.88 - out * 0.2, -1.66 + Math.sin(round) * out * 0.24],
      turn: [round, index, 0],
      colour: ['#6b5a4c', '#7f8a86', '#594a40', '#b07b3c'][index % 4] as string,
      vary: 0.1,
    });
  }
  for (const side of [-1, 1]) {
    const blade = polygon([
      [0, -0.02],
      [0.72, -0.02],
      [0.72, 0.42],
      [0, 0.58],
    ]);
    const half = new Part();
    half.add('gloss', cutout(blade, 0.06, detail), { colour: YELLOW });
    for (let stripe = 0; stripe < pick(detail, 4, 4, 0); stripe++) {
      const x = 0.06 + stripe * 0.17;
      half.add(
        'gloss',
        cutout(
          polygon([
            [x, 0],
            [x + 0.08, 0],
            [x + 0.16, 0.4],
            [x + 0.08, 0.41],
          ]),
          0.012,
          detail,
        ),
        {
          at: [0, 0, 0.06],
          colour: '#24262a',
        },
      );
      half.add(
        'gloss',
        cutout(
          polygon([
            [x, 0],
            [x + 0.08, 0],
            [x + 0.16, 0.4],
            [x + 0.08, 0.41],
          ]),
          0.012,
          detail,
        ),
        {
          at: [0, 0, -0.012],
          colour: '#24262a',
        },
      );
    }
    part.join(half, { at: [0, 0.06, -2.5], turn: [0, side > 0 ? -0.6 : Math.PI + 0.6, 0] });
    bar(part, 'metal', [side * 0.4, 0.3, -2.0], [side * 0.4, 0.3, -2.28], 0.04, IRON, detail);
  }
  headlights(part, [0.42, 0.78, -2.16], 0.09, detail);
  part.add('glow', new SphereGeometry(0.08, pick(detail, 14, 8, 5), pick(detail, 8, 5, 3)), {
    at: [0, 1.02, -1.66],
    colour: '#ff9a2e',
  });
  part.add('metal', new CylinderGeometry(0.09, 0.11, 0.06, pick(detail, 16, 8, 5)), {
    at: [0, 0.95, -1.66],
    colour: PAINT.iron,
  });
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail) }),
  shading: 0.65,
} satisfies ModelSource;
