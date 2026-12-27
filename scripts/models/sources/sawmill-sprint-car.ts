import { CylinderGeometry } from 'three';
import { cutout } from '../kit/buildings.ts';
import { block, cowl, runningGear } from '../kit/coaster.ts';
import type { CarLook } from '../kit/coaster.ts';
import { lined, saw } from '../kit/coasters.ts';
import { PAINT, lantern, rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sawn } from '../kit/rustic.ts';

const [BARK, GROOVE, PALE, RED, STEEL] = ['#8a5a35', '#6b4327', '#e3b97c', '#c8352b', '#c9d0d6'];
const LOOK: CarLook = {
  style: 'wooden',
  frame: '#3d4248',
  wheel: RED,
  seat: '#a86a38',
  padding: '#2f6b46',
  bar: RED,
  holds: 'lap',
  floor: 0.66,
};
/** Bark has long grooves, which wander a little on their way along the log. */
const bark = (x: number, y: number, z: number): string =>
  Math.sin(Math.atan2(y - 0.7, x) * 17 + Math.sin(z * 2.3 + x * 3) * 1.4) > 0.35 ? GROOVE : BARK;

/** Half of a hollowed log, with iron bands round it. */
function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  part.add(
    'wood',
    cowl(
      [
        [-1.3, 0.79, 0.08, 1.34],
        [-0.6, 0.83, 0.05, 1.36],
        [0.1, 0.8, 0.09, 1.32],
        [0.7, 0.84, 0.05, 1.36],
        [1.3, 0.8, 0.08, 1.34],
      ],
      detail,
      2.3,
      { from: 0.465, to: 1.035 },
    ),
    { colour: lined(bark, PALE) },
  );
  for (const z of [-1.24, 0.2, 1.24]) {
    part.add('wood', rounded([1.36, 0.6, 0.09], 0.03, detail), {
      at: [0, 0.52, z],
      colour: PALE,
      vary: 0.06,
    });
  }
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    for (const z of [-0.92, 0.94]) {
      part.add(
        'metal',
        tube(
          [
            [side * 0.4, 0.14, z],
            [side * 0.76, 0.3, z],
            [side * 0.86, 0.62, z],
            [side * 0.83, 0.86, z],
          ],
          0.03,
          detail,
        ),
        { colour: '#33383d' },
      );
    }
    // The pale, bare edge where the top was cut away.
    part.add(
      'wood',
      tube(
        [
          [side * 0.8, 0.85, -1.28],
          [side * 0.84, 0.86, -0.4],
          [side * 0.82, 0.86, 0.4],
          [side * 0.8, 0.85, 1.28],
        ],
        0.045,
        detail,
      ),
      { colour: PALE },
    );
    // A stub of a branch, sawn off short.
    const z = side * 0.42;
    part.add('wood', new CylinderGeometry(0.09, 0.12, 0.22, pick(detail, 12, 8, 5)), {
      at: [side * 0.9, 0.5, z],
      turn: [0, 0, -side * 1.35],
      colour: BARK,
    });
    sawn(part, [side * 1.01, 0.525, z], 0.085, [0, 0, -side * 1.35], detail, 0.02);
  }
  return part;
}

/** The sawn end of the log, with a circular saw leading the way. */
function nose(detail: Detail): Part {
  const part = new Part();
  part.add(
    'wood',
    cowl(
      [
        [-1.86, 0.68, 0.14, 0.94],
        [-1.6, 0.74, 0.1, 0.98],
        [-1.28, 0.78, 0.08, 1.0],
      ],
      detail,
      2.1,
    ),
    { colour: bark },
  );
  sawn(part, [0, 0.54, -1.87], 0.36, [Math.PI / 2, 0, 0], detail, 0.05);
  part.add('metal', cutout(saw(0.5, pick(detail, 26, 16, 8)), 0.035, detail), {
    at: [-0.018, 0.6, -2.02],
    turn: [0, Math.PI / 2, 0],
    colour: STEEL,
  });
  // The guard over the top of the blade.
  const guard: [number, number, number][] = Array.from({ length: 9 }, (_, index) => {
    const angle = 0.35 + (index / 8) * 1.75;
    return [0, 0.6 + Math.sin(angle) * 0.56, -2.02 + Math.cos(angle) * 0.56];
  });
  for (const x of [-0.06, 0.06]) {
    part.add(
      'gloss',
      tube(
        guard.map(([, y, z]) => [x, y, z] as const),
        0.055,
        detail,
      ),
      {
        colour: RED,
      },
    );
  }
  block(part, 'gloss', [0.3, 0.16, 0.34], [0, 0.98, -1.62], RED, detail);
  part.add('metal', new CylinderGeometry(0.11, 0.11, 0.16, pick(detail, 16, 9, 6)), {
    at: [0, 0.6, -2.02],
    turn: [0, 0, Math.PI / 2],
    colour: '#565d64',
  });
  part.add('gloss', rounded([1.36, 0.16, 0.16], 0.05, detail), {
    at: [0, 0.2, -1.92],
    colour: RED,
  });
  for (const x of [-0.52, 0.52]) lantern(part, [x, 0.98, -1.72], 0.32, detail);
  return part;
}

/** Fresh planks tied on behind. */
function tail(detail: Detail): Part {
  const part = new Part();
  block(part, 'wood', [1.3, 0.1, 0.7], [0, 0.26, 1.62], GROOVE, detail);
  for (let layer = 0; layer < 3; layer++) {
    for (let plank = 0; plank < 4 - layer; plank++) {
      block(
        part,
        'wood',
        [0.26, 0.1, 0.92 - layer * 0.08],
        [(plank - (3 - layer) / 2) * 0.29, 0.37 + layer * 0.115, 1.66],
        plank % 2 ? '#e8c48c' : PALE,
        detail,
      );
    }
  }
  if (detail < 2) {
    block(part, 'metal', [1.2, 0.36, 0.06], [0, 0.5, 1.5], PAINT.iron, detail);
  }
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.6,
} satisfies ModelSource;
