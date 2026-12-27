import {
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from 'three';
import { PAINT, bar, rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { ball, blend, carve, egg, limb, mirrored, sculpt, slab } from '../kit/sculpt.ts';

type Point = [number, number, number];

/** The top edge of the car's side, from the front to the back: distance along, and height. */
const TOP_EDGE: readonly (readonly [number, number])[] = [
  [-1.34, 0.72],
  [-1.2, 0.98],
  [-1.0, 0.94],
  [-0.75, 0.78],
  [-0.4, 0.74],
  [-0.12, 0.98],
  [0.08, 1.0],
  [0.3, 0.8],
  [0.7, 0.76],
  [1.02, 1.02],
  [1.22, 1.02],
  [1.32, 0.8],
];

/** One car. It faces -Z, with the top of the rails at a height of 0. */
function car(detail: Detail): Part {
  const part = new Part();
  const outline = new Shape();
  // Drawn with the car's length as X, then stood on edge.
  outline.moveTo(1.28, 0.14);
  outline.lineTo(-1.22, 0.14);
  outline.quadraticCurveTo(-1.4, 0.3, -1.34, 0.72);
  outline.splineThru(TOP_EDGE.slice(1).map(([z, y]) => new Vector2(z, y)));
  outline.closePath();
  for (const side of [-1, 1]) {
    const panel = new ExtrudeGeometry(outline, {
      depth: 0.05,
      bevelEnabled: detail === 0,
      bevelSize: 0.015,
      bevelThickness: 0.015,
      bevelSegments: 2,
      curveSegments: pick(detail, 6, 3, 1),
    });
    part.add('gloss', panel, {
      at: [side * 0.74 + 0.025, 0, 0],
      turn: [0, -Math.PI / 2, 0],
      colour: (_, y) => (y < 0.34 ? PAINT.cream : PAINT.red),
    });
    if (detail === 2) continue;
    const edge = TOP_EDGE.map(([z, y]): Point => [side * 0.74, y + 0.01, z]);
    part.add('gold', tube(edge, 0.03, detail), { colour: PAINT.gold });
    bar(
      part,
      'gold',
      [side * 0.785, 0.36, -1.28],
      [side * 0.785, 0.36, 1.24],
      0.016,
      PAINT.gold,
      detail,
    );
    // A painted slash like a claw mark.
    for (const shift of [0, 0.16, 0.32]) {
      part.add('gold', rounded([0.012, 0.3, 0.05], 0.005, detail), {
        at: [side * 0.782, 0.56, 0.2 + shift],
        turn: [0.5, 0, 0],
        colour: PAINT.gold,
      });
    }
  }
  part.box('wood', [1.44, 0.07, 2.5], { at: [0, 0.2, 0], colour: PAINT.pine });
  part.add('gloss', rounded([1.46, 0.66, 0.08], 0.03, detail), {
    at: [0, 0.5, -1.3],
    turn: [-0.08, 0, 0],
    colour: PAINT.red,
  });
  part.add('gloss', rounded([1.46, 0.72, 0.08], 0.03, detail), {
    at: [0, 0.52, 1.27],
    colour: PAINT.red,
  });

  for (const z of [-0.42, 0.72]) {
    for (const x of [-0.36, 0.36]) {
      part.add('gloss', rounded([0.64, 0.13, 0.5], 0.05, detail), {
        at: [x, 0.5, z + 0.01],
        colour: '#2b211d',
      });
      part.add('gloss', rounded([0.64, 0.62, 0.12], 0.05, detail), {
        at: [x, 0.84, z + 0.32],
        turn: [-0.14, 0, 0],
        colour: '#2b211d',
      });
      if (detail === 2) continue;
      for (const y of [0.72, 0.86, 1.0]) {
        part.add('gloss', rounded([0.56, 0.1, 0.05], 0.025, detail), {
          at: [x, y, z + 0.255 + (y - 0.72) * 0.14],
          turn: [-0.14, 0, 0],
          colour: '#4a352c',
        });
      }
    }
    part.box('wood', [1.4, 0.86, 0.05], {
      at: [0, 0.62, z + 0.4],
      turn: [-0.14, 0, 0],
      colour: PAINT.oak,
    });
    if (detail === 2) continue;
    // The shared lap bar, hinged at the sides.
    part.add(
      'metal',
      tube(
        [
          [-0.68, 0.5, z - 0.02],
          [-0.67, 0.76, z - 0.3],
          [0, 0.79, z - 0.33],
          [0.67, 0.76, z - 0.3],
          [0.68, 0.5, z - 0.02],
        ],
        0.026,
        detail,
      ),
      { colour: PAINT.steel },
    );
    for (const x of [-0.36, 0.36]) {
      part.add('matte', new CylinderGeometry(0.045, 0.045, 0.42, pick(detail, 12, 8, 4)), {
        at: [x, 0.785, z - 0.325],
        turn: [0, 0, Math.PI / 2],
        colour: '#1d1a18',
      });
    }
  }

  // Under the floor: the frame, the running wheels and the coupling.
  for (const x of [-0.55, 0.55]) {
    if (detail < 2) part.box('metal', [0.09, 0.1, 2.3], { at: [x, 0.12, 0], colour: PAINT.iron });
    for (const z of [-0.92, 0.92]) {
      part.add('metal', new CylinderGeometry(0.15, 0.15, 0.09, pick(detail, 20, 10, 6)), {
        at: [x, 0.15, z],
        turn: [0, 0, Math.PI / 2],
        colour: PAINT.steel,
      });
      if (detail === 2) continue;
      part.add('matte', new TorusGeometry(0.14, 0.03, 6, pick(detail, 20, 10, 6)), {
        at: [x, 0.15, z],
        turn: [0, Math.PI / 2, 0],
        colour: '#26282b',
      });
      // The small wheels that grip the rail from the side and below.
      part.add('metal', new CylinderGeometry(0.07, 0.07, 0.05, 10), {
        at: [x + Math.sign(x) * 0.12, -0.06, z],
        colour: PAINT.iron,
      });
      part.box('metal', [0.05, 0.26, 0.2], {
        at: [x + Math.sign(x) * 0.1, 0.04, z],
        colour: PAINT.iron,
      });
    }
  }
  if (detail < 2) bar(part, 'metal', [0, 0.14, 1.2], [0, 0.14, 1.75], 0.045, PAINT.iron, detail);
  return part;
}

/** The carved wolf on the front of the train. */
/** Keeps the head out of the front riders' view of the track. */
function lowered(part: Part, metres: number): Part {
  for (const list of part.shapes.values()) for (const shape of list) shape.translate(0, -metres, 0);
  return part;
}

function nose(detail: Detail): Part {
  const part = new Part();
  const head = carve(
    0.05,
    blend(
      0.09,
      egg([0, 0.72, -1.5], [0.4, 0.34, 0.32]),
      limb([0, 0.72, -1.62], [0, 0.62, -2.05], 0.23, 0.12),
      egg([0, 0.71, -2.1], [0.1, 0.075, 0.08]),
      // The lower jaw hangs open.
      limb([0, 0.42, -1.5], [0, 0.32, -1.92], 0.19, 0.09),
      mirrored(limb([0.19, 0.95, -1.42], [0.27, 1.13, -1.38], 0.11, 0.02)),
      mirrored(limb([0.07, 0.885, -1.86], [0.26, 0.97, -1.66], 0.055, 0.05)),
      mirrored(limb([0.28, 0.68, -1.4], [0.46, 0.5, -1.25], 0.15, 0.05)),
      mirrored(limb([0.24, 0.5, -1.4], [0.38, 0.28, -1.25], 0.13, 0.04)),
    ),
    slab([0, 0.475, -1.9], [0.13, 0.055, 0.36], 0.04),
    mirrored(limb([0.22, 1.0, -1.5], [0.26, 1.07, -1.47], 0.035, 0.015)),
    mirrored(ball([0.16, 0.82, -1.86], 0.045)),
  );
  part.add(
    'wood',
    sculpt(
      head,
      [-0.65, 0.1, -2.3],
      [0.65, 1.35, -1.05],
      pick(detail, 0.026, 0.055, 0.12),
      (x, y, z) =>
        z < -2.13 && y > 0.66
          ? '#241a15'
          : y < 0.62 && z < -1.5 && Math.abs(x) < 0.13 && y > 0.4
            ? '#7b2320'
            : '#7b5230',
    ),
  );
  for (const side of [-1, 1]) {
    part.add('bulb', new SphereGeometry(0.045, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
      at: [side * 0.155, 0.825, -1.79],
      colour: '#ffb52e',
    });
    if (detail === 2) continue;
    part.add('gloss', new SphereGeometry(0.018, 10, 8), {
      at: [side * 0.15, 0.82, -1.832],
      colour: '#15100c',
    });
    // Fangs: long pairs at the front, with smaller teeth behind.
    const teeth: [number, number, number, number, number][] = [
      [0.085, 0.51, -2.02, 0.17, Math.PI],
      [0.1, 0.52, -1.88, 0.08, Math.PI],
      [0.11, 0.52, -1.78, 0.08, Math.PI],
      [0.06, 0.45, -1.93, 0.13, 0],
      [0.085, 0.44, -1.8, 0.07, 0],
    ];
    for (const [x, y, z, size, turn] of teeth) {
      part.add('gloss', new ConeGeometry(size * 0.2, size, pick(detail, 10, 6, 4)), {
        at: [side * x, y + (turn ? -size / 2 + 0.04 : size / 2 - 0.04), z],
        turn: [turn, 0, 0],
        colour: PAINT.white,
      });
    }
  }
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: lowered(nose(detail), 0.2) }),
  shading: 0.6,
} satisfies ModelSource;
