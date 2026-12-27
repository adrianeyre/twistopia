import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { block, runningGear, sides } from '../kit/coaster.ts';
import type { CarLook } from '../kit/coaster.ts';
import { PAINT, bar, lathe, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [MAROON, IRON, BRASS, OAK] = ['#74261f', '#3b3f46', '#c9963f', '#8a5a33'];
const LOOK: CarLook = {
  style: 'launched',
  frame: '#2a2c31',
  wheel: '#5b3a20',
  seat: '#2b2320',
  padding: '#574036',
  bar: BRASS,
  holds: 'shoulder',
  floor: 0.7,
};

/** A gun carriage with iron straps and spoked wheels. */
function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  sides(
    part,
    {
      // Stepped down towards the back, like the cheeks of a ship's gun.
      edge: [
        [-1.5, 0.98],
        [-0.95, 0.98],
        [-0.9, 0.86],
        [-0.25, 0.86],
        [-0.2, 0.78],
        [0.3, 0.78],
        [0.42, 0.9],
        [1.05, 0.9],
        [1.5, 0.82],
      ],
      bottom: [
        [-1.5, 0.18],
        [1.5, 0.18],
      ],
      half: 0.8,
      material: 'wood',
      colour: MAROON,
      trim: IRON,
      trimMaterial: 'metal',
    },
    detail,
  );
  for (const z of [-1.46, 0.16, 1.46]) {
    part.box('wood', [1.52, 0.7, 0.08], { at: [0, 0.54, z], colour: OAK });
  }
  for (const side of [-1, 1]) {
    for (const z of [-1.05, 1.05]) {
      // Decorative wheels on the outside, which clear the platform.
      const wheel = new Part();
      const segments = pick(detail, 32, 16, 9);
      wheel.add('wood', new TorusGeometry(0.29, 0.05, pick(detail, 8, 5, 4), segments), {
        colour: OAK,
      });
      wheel.add('metal', new TorusGeometry(0.34, 0.022, pick(detail, 6, 4, 3), segments), {
        colour: IRON,
      });
      for (let spoke = 0; spoke < pick(detail, 10, 6, 0); spoke++) {
        const angle = (spoke / pick(detail, 10, 6, 1)) * Math.PI * 2;
        bar(
          wheel,
          'wood',
          [0, 0, 0],
          [Math.cos(angle) * 0.28, Math.sin(angle) * 0.28, 0],
          0.022,
          OAK,
          detail,
        );
      }
      wheel.add('gold', new SphereGeometry(0.075, pick(detail, 14, 8, 5), pick(detail, 8, 5, 3)), {
        size: [1, 1, 0.7],
        colour: BRASS,
      });
      part.join(wheel, { at: [side * 0.9, 0.42, z], turn: [0, Math.PI / 2, 0] });
    }
    if (detail === 2) continue;
    for (const z of [-0.5, 0, 0.5]) {
      block(part, 'metal', [0.03, 0.66, 0.09], [side * 0.83, 0.5, z], IRON, detail);
      for (const y of [0.26, 0.5, 0.74]) {
        part.add('metal', new SphereGeometry(0.024, 7, 5), {
          at: [side * 0.85, y, z],
          colour: '#6b7078',
        });
      }
    }
  }
  return part;
}

/** A brass muzzle, with the shot about to leave it. */
function nose(detail: Detail): Part {
  const part = new Part();
  const barrel = lathe(
    [
      [0, 0],
      [0.44, 0],
      [0.46, 0.06],
      [0.46, 0.16],
      [0.41, 0.2],
      [0.4, 0.6],
      [0.44, 0.64],
      [0.44, 0.72],
      [0.38, 0.78],
      [0.36, 1.0],
      [0.42, 1.08],
      [0.48, 1.16],
      [0.48, 1.22],
      [0.4, 1.26],
      [0.33, 1.24],
      [0.31, 1.0],
      [0, 0.98],
    ],
    pick(detail, 44, 20, 10),
  );
  part.add('gold', barrel, { at: [0, 0.54, -1.46], turn: [-Math.PI / 2, 0, 0], colour: BRASS });
  part.add('metal', new SphereGeometry(0.29, pick(detail, 28, 14, 8), pick(detail, 18, 10, 6)), {
    at: [0, 0.54, -2.66],
    colour: '#2c2f35',
  });
  part.box('wood', [1.1, 0.14, 1.1], { at: [0, 0.16, -1.9], colour: MAROON });
  for (const side of [-1, 1]) {
    part.add('wood', rounded([0.12, 0.42, 1.0], 0.04, detail), {
      at: [side * 0.52, 0.34, -1.92],
      colour: MAROON,
    });
    part.add('gold', new CylinderGeometry(0.07, 0.07, 0.24, pick(detail, 16, 8, 5)), {
      at: [side * 0.52, 0.54, -1.9],
      turn: [0, 0, Math.PI / 2],
      colour: BRASS,
    });
    part.add('bulb', new SphereGeometry(0.075, pick(detail, 12, 8, 5), pick(detail, 8, 5, 4)), {
      at: [side * 0.62, 0.62, -2.4],
      colour: PAINT.bulb,
    });
    bar(part, 'metal', [side * 0.56, 0.44, -2.3], [side * 0.62, 0.56, -2.4], 0.02, IRON, detail);
  }
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail) }),
  shading: 0.6,
} satisfies ModelSource;
