import { TorusGeometry } from 'three';
import { lathe } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { Blades } from '../kit/plants.ts';
import { rope, tufts } from '../kit/wild.ts';
import { Color, Vector3 } from 'three';

const CANES = ['#c9ad5a', '#b99a4b', '#d3bb6c', '#a8a052'];
const CORD = '#6a4427';

/** One cane, standing at the origin, with a swollen ring wherever a leaf once grew. */
function cane(tall: number, radius: number, detail: Detail) {
  const points: [number, number][] = [[radius, 0]];
  if (detail < 2) {
    for (let y = 0.17; y < tall - 0.06; y += 0.29) {
      points.push([radius * 0.95, y - 0.022], [radius * 1.17, y], [radius * 0.95, y + 0.022]);
    }
  }
  // The top is cut straight, and the cane is hollow.
  points.push([radius, tall], [radius * 0.68, tall], [radius * 0.6, tall - 0.05], [0, tall - 0.05]);
  return lathe(
    detail === 2
      ? [
          [radius, 0],
          [radius, tall],
          [0, tall],
        ]
      : points,
    pick(detail, 12, 7, 4),
  );
}

/** One side of a tile: three metres along X, with its middle at the origin. */
function fence(detail: Detail): Part {
  const part = new Part();
  const count = 24;
  for (let index = 0; index < count; index++) {
    const x = -1.5 + ((index + 0.5) / count) * 3;
    const tall = 1.02 + 0.13 * Math.sin(index * 1.9) + 0.08 * Math.sin(index * 4.7 + 1);
    part.add('wood', cane(tall, 0.05 + 0.008 * Math.sin(index * 2.7), detail), {
      at: [x, 0, (index % 2) * 0.018 - 0.009],
      turn: [0.02 * Math.sin(index * 3.3), index, 0.018 * Math.sin(index * 5.1)],
      colour: CANES[(index * 7) % 4] as string,
      vary: 0.09,
    });
  }
  // Two thicker posts stand in front, with a cane lashed across them at two heights.
  for (const x of [-0.75, 0.75]) {
    part.add('wood', cane(1.34, 0.074, detail), { at: [x, 0, 0.13], colour: '#8f7a3a' });
  }
  for (const [y, z] of [
    [0.32, 0.1],
    [0.82, 0.1],
    [0.82, -0.1],
  ] as const) {
    part.add('wood', cane(3, 0.042, detail), {
      at: [1.5, y, z],
      turn: [0, 0, Math.PI / 2],
      colour: '#ab8f45',
      vary: 0.06,
    });
  }
  if (detail === 2) return part;
  // Cord goes in and out of the canes, and in a cross round the posts.
  for (const y of [0.32, 0.82]) {
    for (const x of [-0.75, 0.75]) {
      for (const lean of [-0.6, 0.6]) {
        part.add(
          'cloth',
          new TorusGeometry(0.092, 0.013, pick(detail, 6, 4, 0), pick(detail, 20, 10, 0)),
          {
            at: [x, y, 0.115],
            turn: [Math.PI / 2 + lean, lean, 0],
            size: [1, 1.12, 1],
            colour: CORD,
          },
        );
      }
    }
    for (let index = 0; index < 11; index++) {
      const x = -1.375 + index * 0.275;
      part.add(
        'cloth',
        new TorusGeometry(0.075, 0.009, pick(detail, 5, 3, 0), pick(detail, 14, 8, 0)),
        {
          at: [x, y, 0.052],
          turn: [0.35, Math.PI / 2 + 0.5, 0],
          size: [1.35, 1, 1],
          colour: CORD,
        },
      );
    }
  }
  rope(
    part,
    [
      [0.75, 0.86, 0.21],
      [0.78, 0.7, 0.24],
      [0.76, 0.55, 0.22],
    ],
    0.012,
    1,
    CORD,
  );
  // A few canes are still alive.
  const blades = new Blades();
  for (const [x, y, way] of [
    [-1.18, 0.98, 1],
    [-1.18, 0.7, -1],
    [0.32, 1.02, 1],
    [1.3, 0.92, -1],
  ] as const) {
    for (const [reach, rise] of [
      [0.2, 0.08],
      [0.17, -0.06],
      [0.1, 0.16],
    ] as const) {
      blades.add({
        base: new Vector3(x, y, 0.06),
        tip: new Vector3(x + way * reach, y + rise, 0.16),
        width: 0.045,
        facing: new Vector3(0, 0.5, 0.85).normalize(),
        colour: new Color('#7fae48'),
        widest: 0.3,
        lift: 0.02,
      });
    }
  }
  part.add('leaf', blades.geometry());
  tufts(
    part,
    [
      [-1.2, 0, 0.12],
      [0.2, 0, -0.1],
      [1.15, 0, 0.12],
    ],
    detail,
    { tall: 0.24, each: 7 },
  );
  return part;
}

export default {
  build: (detail) => ({ static: fence(detail) }),
  shading: 0.5,
} satisfies ModelSource;
