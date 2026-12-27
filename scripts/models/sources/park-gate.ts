import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, bulb, finial, flag, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

type Point = [number, number, number];

/** The way in to the park. People walk along Z, through the middle. */
function gate(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 28, 14, 8);
  for (const side of [-1, 1]) {
    const x = side * 2.5;
    // A small round tower with a striped roof on each side.
    part.add(
      'matte',
      lathe(
        [
          [0.92, 0],
          [0.92, 0.35],
          [0.84, 0.42],
          [0.8, 0.42],
        ],
        sides,
      ),
      { at: [x, 0, 0], colour: PAINT.concrete },
    );
    const stripes = 12;
    for (let index = 0; index < stripes; index++) {
      const from = (index / stripes) * Math.PI * 2;
      part.add(
        'gloss',
        sheet(pick(detail, 3, 2, 1), pick(detail, 5, 2, 1), (u, v) => {
          const angle = from + (u * Math.PI * 2) / stripes;
          return [x + Math.sin(angle) * 0.8, 0.4 + v * 3.3, Math.cos(angle) * 0.8];
        }),
        { colour: index % 2 ? PAINT.cream : PAINT.red },
      );
      part.add(
        'gloss',
        sheet(pick(detail, 3, 2, 1), pick(detail, 8, 4, 2), (u, v) => {
          const angle = from + (u * Math.PI * 2) / stripes;
          const radius = 1.08 * (1 - v) ** 1.25 + 0.02;
          return [x + Math.sin(angle) * radius, 3.75 + v * 1.9, Math.cos(angle) * radius];
        }),
        { colour: index % 2 ? PAINT.yellow : PAINT.blue },
      );
      if (detail < 2)
        bulb(part, [x + Math.sin(from) * 1.08, 3.74, Math.cos(from) * 1.08], 0.05, detail);
    }
    part.add(
      'gold',
      lathe(
        [
          [0.8, 3.55],
          [0.95, 3.62],
          [1.1, 3.74],
          [0.4, 3.78],
        ],
        sides,
      ),
      { at: [x, 0, 0], colour: PAINT.gold },
    );
    part.add(
      'gold',
      lathe(
        [
          [0.8, 1.2],
          [0.85, 1.22],
          [0.85, 1.32],
          [0.8, 1.34],
        ],
        sides,
      ),
      { at: [x, 0, 0], colour: PAINT.gold },
    );
    if (detail < 2) {
      for (const face of [-1, 1]) {
        part.add('gold', rounded([0.62, 0.66, 0.08], 0.03, detail), {
          at: [x, 2.35, face * 0.8],
          colour: PAINT.gold,
        });
        part.add('bulb', rounded([0.48, 0.52, 0.1], 0.02, detail), {
          at: [x, 2.35, face * 0.8],
          colour: '#ffdf9a',
        });
        part.add('wood', rounded([0.05, 0.52, 0.12], 0.01, detail), {
          at: [x, 2.35, face * 0.8],
          colour: PAINT.oak,
        });
        part.add('wood', rounded([0.95, 0.1, 0.3], 0.03, detail), {
          at: [x, 1.97, face * 0.86],
          colour: PAINT.oak,
        });
      }
    }
    flag(part, [x, 5.55, 0], 1.3, side > 0 ? PAINT.red : PAINT.yellow, detail);
  }
  // The arch between them is a loop of Coaster track.
  const arch = (radius: number, z: number): Point[] =>
    Array.from({ length: 17 }, (_, index) => {
      const angle = Math.PI * (index / 16);
      return [-Math.cos(angle) * (radius - 0.0), 3.5 + Math.sin(angle) * radius * 0.62, z];
    });
  for (const z of [-0.32, 0.32]) {
    part.add('gloss', tube(arch(2.0, z), 0.07, detail), { colour: PAINT.red });
    part.add('gloss', tube(arch(1.72, z), 0.05, detail), { colour: PAINT.cream });
  }
  const ties = pick(detail, 22, 14, 7);
  for (let index = 1; index < ties; index++) {
    const angle = Math.PI * (index / ties);
    const at = (radius: number): Point => [
      -Math.cos(angle) * radius,
      3.5 + Math.sin(angle) * radius * 0.62,
      0,
    ];
    part.add('wood', rounded([0.3, 0.05, 0.78], 0.015, detail), {
      at: at(1.86),
      turn: [0, 0, Math.PI / 2 - angle * 0.8 - 0.3],
      colour: PAINT.oak,
      vary: 0.12,
    });
    if (detail < 2) bulb(part, [at(2.1)[0], at(2.1)[1], 0.32], 0.05, detail);
  }
  // A star in the middle.
  part.add('gold', new CylinderGeometry(0.52, 0.52, 0.2, pick(detail, 32, 16, 8)), {
    at: [0, 4.75, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.gold,
  });
  for (const face of [-1, 1]) {
    part.add('gloss', new CylinderGeometry(0.44, 0.44, 0.06, pick(detail, 32, 16, 8)), {
      at: [0, 4.75, face * 0.1],
      turn: [Math.PI / 2, 0, 0],
      colour: PAINT.navy,
    });
    if (detail === 2) continue;
    for (let point = 0; point < 5; point++) {
      const angle = (point / 5) * Math.PI * 2;
      part.add('gold', new SphereGeometry(0.1, 8, 6), {
        at: [Math.sin(angle) * 0.17, 4.75 + Math.cos(angle) * 0.17, face * 0.13],
        turn: [0, 0, -angle],
        size: [0.75, 1.9, 0.35],
        colour: PAINT.yellow,
      });
    }
    part.add('gold', new TorusGeometry(0.46, 0.035, 8, pick(detail, 32, 16, 8)), {
      at: [0, 4.75, face * 0.13],
      colour: PAINT.gold,
    });
  }
  finial(part, [0, 5.2, 0], 0.2, detail);
  return part;
}

export default {
  build: (detail) => ({ static: gate(detail) }),
  shading: 0.5,
} satisfies ModelSource;
