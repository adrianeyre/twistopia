import { SphereGeometry } from 'three';
import { PAINT, lathe, rounded } from '../kit/fairground.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const PETALS = ['#e0463f', '#f3c13c', '#f4eee0', '#d96aa0', '#7c62c4'];

function planter(detail: Detail): Part {
  const part = new Part();
  const sides = 12;
  // A tub made from upright boards with two hoops.
  for (let index = 0; index < sides; index++) {
    const angle = (index / sides) * Math.PI * 2;
    part.add('wood', rounded([0.5, 0.66, 0.08], 0.02, detail), {
      at: [Math.sin(angle) * 0.88, 0.36, Math.cos(angle) * 0.88],
      turn: [-0.1, angle, 0],
      colour: PAINT.oak,
      vary: 0.16,
    });
  }
  for (const height of detail === 2 ? [] : [0.18, 0.56]) {
    const radius = 0.925 + (height - 0.36) * 0.1;
    part.add(
      'metal',
      lathe(
        [
          [radius, height - 0.03],
          [radius + 0.02, height - 0.03],
          [radius + 0.02, height + 0.03],
          [radius, height + 0.03],
        ],
        pick(detail, 12, 12, 8),
      ),
      {
        turn: [0, Math.PI / 12, 0],
        colour: PAINT.iron,
      },
    );
  }
  part.add(
    'matte',
    lathe(
      [
        [0.9, 0.6],
        [0.5, 0.68],
        [0, 0.72],
      ],
      pick(detail, 24, 12, 8),
    ),
    { colour: '#4a3423' },
  );
  const plants = pick(detail, 70, 40, 16);
  for (let index = 0; index < plants; index++) {
    const angle = index * 2.39996;
    const out = Math.sqrt((index + 0.5) / plants) * 0.84;
    const [x, z] = [Math.sin(angle) * out, Math.cos(angle) * out];
    const height = 1.18 - out * out * 0.42 + random() * 0.12;
    part.add(
      'leaf',
      new SphereGeometry(
        pick(detail, 0.13, 0.17, 0.27),
        pick(detail, 7, 5, 4),
        pick(detail, 5, 4, 3),
      ),
      {
        at: [x, height - 0.2, z],
        size: [1, 1.3, 1],
        colour: '#4d8a3b',
        vary: 0.2,
      },
    );
    const colour = PETALS[(index * 7) % PETALS.length] as string;
    if (detail > 0) {
      part.add('matte', new SphereGeometry(detail === 1 ? 0.075 : 0.13, 5, 4), {
        at: [x, height, z],
        size: [1, 0.7, 1],
        colour,
      });
      continue;
    }
    for (let petal = 0; petal < 6; petal++) {
      const spin = (petal / 6) * Math.PI * 2;
      part.add('matte', new SphereGeometry(0.036, 6, 4), {
        at: [x + Math.sin(spin) * 0.05, height + 0.012, z + Math.cos(spin) * 0.05],
        size: [1, 0.45, 1],
        colour,
        vary: 0.08,
      });
    }
    part.add('matte', new SphereGeometry(0.026, 7, 5), {
      at: [x, height + 0.018, z],
      colour: '#f2bf3a',
    });
  }
  return part;
}

export default {
  build: (detail) => ({ static: planter(detail) }),
  shading: 0.5,
} satisfies ModelSource;
