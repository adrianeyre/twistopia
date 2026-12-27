import { CylinderGeometry, OctahedronGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, lathe, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blend, carve, egg, limb, sculpt } from '../kit/sculpt.ts';
import { fern } from '../kit/scenery.ts';
import { making } from '../kit/shows.ts';
import type { Flat } from '../kit/shows.ts';
import { mossy, tufts, worn } from '../kit/wild.ts';
import { heap, rubble } from '../kit/zones.ts';

const FLOWERS = ['#f4f1e6', '#f0c14b', '#8a6fd8'] as const;

/** The sword, with its guard at the origin and its blade below. */
const sword = (detail: Detail): Part =>
  making((part) => {
    const edge: Flat[] = [
      [0.075, -0.95],
      [0.085, 0],
    ];
    part.add('metal', lathe(edge, 4), { size: [1, 1, 0.3], colour: '#e6ebf3' });
    // The guard droops at its ends, and a red stone sits in the middle.
    part.add(
      'gold',
      tube(
        [
          [-0.33, -0.07, 0],
          [-0.2, 0.0, 0],
          [0, 0.025, 0],
          [0.2, 0.0, 0],
          [0.33, -0.07, 0],
        ],
        0.036,
        detail,
      ),
      { colour: PAINT.gold },
    );
    const ball = [pick(detail, 16, 9, 5), pick(detail, 11, 7, 4)] as const;
    for (const side of [-1, 1])
      part.add('gold', new SphereGeometry(0.055, ...ball), {
        at: [side * 0.34, -0.075, 0],
        colour: '#f0b83a',
      });
    part.add('gold', new SphereGeometry(0.085, ...ball), {
      size: [1, 0.9, 0.8],
      colour: PAINT.gold,
    });
    part.add('cloth', new CylinderGeometry(0.036, 0.04, 0.34, pick(detail, 14, 8, 5)), {
      at: [0, 0.22, 0],
      colour: '#23539c',
    });
    if (detail < 2)
      for (let turn = 0; turn < 6; turn++)
        part.add('gold', new TorusGeometry(0.041, 0.007, 5, pick(detail, 16, 8, 4)), {
          at: [0, 0.09 + turn * 0.052, 0],
          turn: [Math.PI / 2 + 0.25, 0, 0],
          colour: '#f0b83a',
        });
    part.add('gold', new SphereGeometry(0.075, ...ball), {
      at: [0, 0.45, 0],
      size: [1, 1, 0.62],
      colour: PAINT.gold,
    });
    for (const [y, z, size] of [
      [0.45, 0.045, 0.034],
      [0, 0.065, 0.04],
    ] as const)
      for (const side of [-1, 1])
        part.add('glow', new OctahedronGeometry(size, pick(detail, 1, 0, 0)), {
          at: [0, y, side * z],
          size: [1, 1, 0.6],
          colour: '#ff4a56',
        });
  });

function scene(detail: Detail): Part {
  const part = new Part();
  heap(part, [1.36, 0.14, 1.32], ['#7f9a4e', '#64803c'], detail);
  const stone = carve(
    0.03,
    blend(
      0.25,
      egg([0, 0.36, 0], [0.82, 0.62, 0.7]),
      egg([-0.42, 0.24, 0.28], [0.52, 0.4, 0.46]),
      egg([0.5, 0.2, -0.2], [0.5, 0.42, 0.5]),
      egg([0.1, 0.72, -0.05], [0.42, 0.26, 0.36]),
    ),
    // The crack that the blade went into.
    limb([-0.2, 1.02, 0.05], [0.42, 0.98, -0.02], 0.035),
    limb([0.0, 1.02, 0.02], [0.14, 0.62, 0.62], 0.028, 0.012),
  );
  part.add(
    'matte',
    sculpt(
      worn(stone, pick(detail, 0.055, 0.055, 0.02), 0.32),
      [-1.12, -0.1, -0.95],
      [1.12, 1.2, 0.95],
      pick(detail, 0.055, 0.1, 0.2),
      () => '#ffffff',
    ),
    { colour: mossy('#aaa598', '#6c8a3f', 0.2) },
  );
  part.join(sword(detail), { at: [0.08, 1.55, 0], turn: [0.05, 0.15, -0.09] });
  fern(part, [-0.98, 0.03, -0.42], 0.55, '#5d9440', detail, 9);
  fern(part, [0.92, 0.02, 0.55], 0.46, '#6aa348', detail, 8);
  tufts(
    part,
    [
      [-0.62, 0.05, 0.88],
      [0.35, 0.06, 0.95],
      [1.12, 0.02, -0.2],
      [0.2, 0.05, -1.0],
      [-1.12, 0.02, 0.35],
    ],
    detail,
    { tall: 0.28 },
  );
  rubble(
    part,
    [
      [0.72, 0.92, 0.09],
      [-0.25, 1.08, 0.12],
      [-0.7, -0.95, 0.1],
      [1.05, -0.62, 0.13],
    ],
    ['#9d978a', '#b3ad9f'],
    detail,
  );
  if (detail === 2) return part;
  // Small flowers, for a sword that has waited a long time.
  for (const [index, [x, z]] of (
    [
      [-0.85, 0.72],
      [-0.72, 0.98],
      [0.1, 1.12],
      [0.55, 0.82],
      [0.98, 0.12],
      [0.62, -0.9],
      [-1.1, 0.05],
    ] as const
  ).entries()) {
    const y = 0.17 + (index % 3) * 0.03;
    part.add('leaf', new CylinderGeometry(0.008, 0.008, y, 5), {
      at: [x, y / 2 + 0.02, z],
      colour: '#4f7a35',
    });
    part.add('gloss', new SphereGeometry(0.02, 8, 6), { at: [x, y + 0.03, z], colour: '#f0a72e' });
    for (let petal = 0; petal < 5; petal++) {
      const angle = (petal / 5) * Math.PI * 2;
      part.add('gloss', new SphereGeometry(0.026, pick(detail, 8, 5, 4), pick(detail, 6, 4, 3)), {
        at: [x + Math.sin(angle) * 0.036, y + 0.024, z + Math.cos(angle) * 0.036],
        size: [1, 0.4, 1],
        colour: FLOWERS[index % 3] as string,
      });
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: scene(detail) }),
  shading: 0.4,
} satisfies ModelSource;
