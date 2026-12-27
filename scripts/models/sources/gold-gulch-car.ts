import { CylinderGeometry, DodecahedronGeometry, SphereGeometry, TorusGeometry } from 'three';
import { block, runningGear, sides } from '../kit/coaster.ts';
import type { CarLook } from '../kit/coaster.ts';
import { PAINT, bar, lathe, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [PLANK, IRON, GREEN, BRASS] = ['#8f5f34', '#34373c', '#2d5d43', '#d2a03f'];
const LOOK: CarLook = {
  style: 'mine',
  frame: '#2b2723',
  wheel: '#4a3a2c',
  seat: '#5a3a22',
  padding: '#7d5330',
  bar: '#231c17',
  holds: 'lap',
  floor: 0.62,
};

/** A plank-sided ore cart with iron bands. */
function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  sides(
    part,
    {
      edge: [
        [-1.26, 0.9],
        [-0.8, 0.84],
        [-0.3, 0.78],
        [0.05, 0.86],
        [0.4, 0.78],
        [0.9, 0.86],
        [1.26, 0.94],
      ],
      bottom: [
        [-1.12, 0.2],
        [1.12, 0.2],
      ],
      half: 0.7,
      material: 'wood',
      colour: PLANK,
      trim: IRON,
      trimMaterial: 'metal',
    },
    detail,
  );
  for (const z of [-1.2, 1.2]) {
    part.box('wood', [1.34, 0.66, 0.07], {
      at: [0, 0.54, z],
      turn: [z * 0.09, 0, 0],
      colour: PLANK,
    });
  }
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    for (const y of [0.32, 0.46, 0.6]) {
      block(
        part,
        'wood',
        [0.03, 0.11, 2.36],
        [side * 0.725, y, 0],
        y === 0.46 ? '#a06d3e' : PLANK,
        detail,
      );
    }
    for (const z of [-0.95, -0.32, 0.32, 0.95]) {
      block(part, 'metal', [0.03, 0.62, 0.07], [side * 0.745, 0.5, z], IRON, detail);
      for (const y of [0.3, 0.5, 0.7]) {
        part.add('metal', new SphereGeometry(0.02, 7, 5), {
          at: [side * 0.765, y, z],
          colour: '#767b82',
        });
      }
    }
  }
  // Nuggets that fell in at the last stop.
  for (let index = 0; index < 5; index++) {
    part.add('gold', new DodecahedronGeometry(0.055 + (index % 3) * 0.014), {
      at: [-0.24 + index * 0.13, 0.92, 1.18],
      turn: [index, index * 2, 0],
      colour: '#f0b93a',
    });
  }
  return part;
}

/** A small steam engine, pushed along by the carts behind it. */
function nose(detail: Detail): Part {
  const part = new Part();
  const segments = pick(detail, 32, 16, 9);
  const turn = [Math.PI / 2, 0, 0] as const;
  part.add('gloss', new CylinderGeometry(0.34, 0.34, 1.0, segments), {
    at: [0, 0.6, -1.78],
    turn,
    colour: GREEN,
  });
  for (const z of [-2.26, -1.96, -1.6, -1.3]) {
    part.add('gold', new TorusGeometry(0.345, 0.02, pick(detail, 8, 5, 3), segments), {
      at: [0, 0.6, z],
      colour: BRASS,
    });
  }
  part.add(
    'metal',
    lathe(
      [
        [0, 0.12],
        [0.2, 0.1],
        [0.32, 0.03],
        [0.34, 0],
      ],
      segments,
    ),
    {
      at: [0, 0.6, -2.28],
      turn: [-Math.PI / 2, 0, 0],
      colour: '#23262a',
    },
  );
  // A wide chimney that catches the sparks. It is short, so that the front row can see over it.
  part.add(
    'metal',
    lathe(
      [
        [0.09, 0],
        [0.09, 0.12],
        [0.2, 0.28],
        [0.21, 0.32],
        [0.13, 0.4],
        [0, 0.4],
      ],
      segments,
    ),
    { at: [0, 0.9, -2.08], colour: '#23262a' },
  );
  part.add(
    'gold',
    lathe(
      [
        [0.13, 0],
        [0.13, 0.1],
        [0.07, 0.17],
        [0, 0.19],
      ],
      segments,
    ),
    {
      at: [0, 0.92, -1.62],
      colour: BRASS,
    },
  );
  part.add('bulb', new SphereGeometry(0.1, pick(detail, 16, 9, 5), pick(detail, 10, 6, 4)), {
    at: [0, 0.74, -2.44],
    size: [1, 1, 0.6],
    colour: PAINT.bulb,
  });
  part.add('gold', new CylinderGeometry(0.15, 0.13, 0.12, segments), {
    at: [0, 0.74, -2.4],
    turn,
    colour: BRASS,
  });
  part.add('gloss', rounded([1.04, 0.16, 1.1], 0.03, detail), {
    at: [0, 0.24, -1.8],
    colour: '#8f2a20',
  });
  // The cowcatcher.
  for (let slat = 0; slat < pick(detail, 9, 7, 3); slat++) {
    const share = slat / (pick(detail, 9, 7, 3) - 1) - 0.5;
    bar(
      part,
      'gloss',
      [share * 0.5, 0.3, -2.32],
      [share * 1.1, 0.02, -2.72 + Math.abs(share) * 0.6],
      0.025,
      '#8f2a20',
      detail,
    );
  }
  for (const side of [-1, 1]) {
    bar(part, 'gloss', [0, 0.03, -2.72], [side * 0.56, 0.03, -2.42], 0.03, '#8f2a20', detail);
    bar(
      part,
      'metal',
      [side * 0.46, 0.2, -2.1],
      [side * 0.46, 0.2, -1.5],
      0.03,
      PAINT.steel,
      detail,
    );
    part.add('metal', new CylinderGeometry(0.1, 0.1, 0.3, segments), {
      at: [side * 0.46, 0.34, -2.12],
      turn,
      colour: '#23262a',
    });
  }
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail) }),
  shading: 0.6,
} satisfies ModelSource;
