import { SphereGeometry } from 'three';
import { block, cowl, crystal, runningGear, sides } from '../kit/coaster.ts';
import type { CarLook } from '../kit/coaster.ts';
import { PAINT, bar, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [SLATE, IRON, VIOLET, PINK, ICE] = ['#4a4368', '#8a86a3', '#b26bff', '#ff8fe0', '#7fd8ff'];
const LOOK: CarLook = {
  style: 'mine',
  frame: '#28243b',
  wheel: '#6e4fa8',
  seat: '#2c2640',
  padding: '#54487d',
  bar: '#c9c4e0',
  holds: 'lap',
  floor: 0.62,
};

/** A dark iron cart cut with sharp edges, like the stone that it was dug out of. */
function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  sides(
    part,
    {
      edge: [
        [-1.3, 1.0],
        [-0.86, 0.9],
        [-0.36, 0.76],
        [0.02, 0.92],
        [0.42, 0.76],
        [0.9, 0.9],
        [1.28, 1.02],
      ],
      bottom: [
        [-1.05, 0.2],
        [1.05, 0.2],
      ],
      half: 0.7,
      colour: SLATE,
      trim: IRON,
      trimMaterial: 'metal',
    },
    detail,
  );
  part.add('gloss', rounded([1.34, 0.7, 0.08], 0.02, detail), {
    at: [0, 0.55, -1.18],
    turn: [-0.16, 0, 0],
    colour: SLATE,
  });
  part.add('gloss', rounded([1.34, 0.72, 0.08], 0.02, detail), {
    at: [0, 0.56, 1.18],
    turn: [0.16, 0, 0],
    colour: SLATE,
  });
  for (const side of [-1, 1]) {
    // Crystals set in the sides, in clusters of three.
    for (const [z, colour] of [
      [-0.72, VIOLET],
      [0, ICE],
      [0.72, PINK],
    ] as const) {
      for (const [lean, tall] of [
        [-0.55, 0.26],
        [0, 0.4],
        [0.55, 0.28],
      ] as const) {
        if (detail === 2 && lean !== 0) continue;
        crystal(part, [side * 0.735, 0.3, z], [lean, 0, 0], tall, 0.055, colour);
      }
      if (detail < 2) block(part, 'metal', [0.05, 0.06, 0.3], [side * 0.74, 0.29, z], IRON, detail);
    }
  }
  return part;
}

/** A drill head made of crystals, with a lamp on each side. */
function nose(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    cowl(
      [
        [-1.95, 0.34, 0.2, 0.7],
        [-1.6, 0.52, 0.14, 0.86],
        [-1.24, 0.66, 0.18, 0.92],
      ],
      detail,
      3.4,
    ),
    { colour: SLATE },
  );
  const spikes: [number, number, number, number, string][] = [
    [0, 0, 0.86, 0.17, VIOLET],
    [0.5, 0.2, 0.6, 0.12, ICE],
    [0.5, 2.3, 0.62, 0.12, PINK],
    [0.5, 4.4, 0.56, 0.12, VIOLET],
    [0.85, 1.3, 0.42, 0.1, PINK],
    [0.85, 3.4, 0.42, 0.1, ICE],
    [0.85, 5.5, 0.4, 0.1, VIOLET],
  ];
  for (const [lean, round, tall, radius, colour] of spikes) {
    const spike = new Part();
    crystal(spike, [0, 0, 0], [0, 0, lean], tall, radius, colour);
    const turned = new Part();
    turned.join(spike, { turn: [0, round, 0] });
    part.join(turned, { at: [0, 0.46, -1.88], turn: [-Math.PI / 2, 0, 0] });
  }
  for (const side of [-1, 1]) {
    part.add('bulb', new SphereGeometry(0.09, pick(detail, 14, 8, 5), pick(detail, 9, 6, 4)), {
      at: [side * 0.5, 0.78, -1.86],
      colour: PAINT.bulb,
    });
    if (detail < 2)
      bar(part, 'metal', [side * 0.5, 0.56, -1.7], [side * 0.5, 0.72, -1.86], 0.03, IRON, detail);
  }
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail) }),
  shading: 0.55,
} satisfies ModelSource;
