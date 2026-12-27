import { ConeGeometry, SphereGeometry } from 'three';
import { PAINT, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/**
 * Five balloons on strings. The hand is at the origin, and the balloons float in front of it and to
 * the right, so that neither they nor the strings touch the head of whoever holds them.
 */
const BALLOONS = [
  { at: [0.05, 1.78, -0.12], size: 1, colour: '#e0332c', lean: 0 },
  { at: [-0.16, 1.54, -0.2], size: 0.95, colour: '#f4b52a', lean: 0.2 },
  { at: [0.3, 1.58, -0.1], size: 1, colour: '#2f86d6', lean: -0.24 },
  { at: [0.13, 1.5, -0.36], size: 0.92, colour: '#3fae5a', lean: -0.06 },
  { at: [0.1, 1.4, 0.06], size: 0.9, colour: '#a55bd0', lean: -0.04 },
] as const;
const RADIUS = 0.15;

/** A ball that narrows towards the knot. */
function skin(detail: Detail): SphereGeometry {
  const geometry = new SphereGeometry(RADIUS, pick(detail, 22, 12, 6), pick(detail, 16, 9, 5));
  const position = geometry.getAttribute('position');
  for (let index = 0; index < position.count; index++) {
    const y = position.getY(index) / RADIUS;
    const narrow = y < 0 ? 1 - 0.26 * y * y : 1;
    position.setXYZ(
      index,
      position.getX(index) * narrow,
      y * RADIUS * (y < 0 ? 1.28 : 1.06),
      position.getZ(index) * narrow,
    );
  }
  return geometry;
}

function bunch(detail: Detail): Part {
  const part = new Part();
  for (const { at, size, colour, lean } of BALLOONS) {
    const [x, y, z] = at;
    part.add('gloss', skin(detail), { at, turn: [0, 0, lean], size, colour });
    const drop = RADIUS * 1.28 * size;
    const knot = [x + Math.sin(lean) * drop, y - Math.cos(lean) * drop, z] as const;
    if (detail < 2) {
      part.add('gloss', new ConeGeometry(0.02, 0.028, pick(detail, 10, 5, 0)), {
        at: [knot[0], knot[1] - 0.008, z],
        turn: [0, 0, lean],
        colour,
      });
    }
    // The strings meet a little above the hand, and hang below it.
    part.add(
      'matte',
      tube(
        [
          [0, 0.03, 0],
          [knot[0] * 0.12, 0.3, z * 0.22],
          [knot[0] * 0.55, knot[1] * 0.62, z * 0.7],
          [knot[0], knot[1] - 0.015, z],
        ],
        pick(detail, 0.0022, 0.003, 0.004),
        detail === 0 ? 1 : 2,
      ),
      { colour: '#f4efe2' },
    );
  }
  if (detail < 2) {
    part.add(
      'matte',
      tube(
        [
          [0, 0.04, 0],
          [0, -0.05, 0],
          [0.012, -0.13, -0.01],
          [-0.006, -0.2, 0.006],
        ],
        0.0042,
        1,
      ),
      { colour: '#f4efe2' },
    );
    part.add('gloss', new SphereGeometry(0.013, pick(detail, 10, 6, 0), pick(detail, 8, 4, 0)), {
      at: [0, 0.036, 0],
      colour: PAINT.gold,
    });
  }
  return part;
}

export default {
  build: (detail) => ({ item: bunch(detail) }),
  shading: 0.2,
} satisfies ModelSource;
