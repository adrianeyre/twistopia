import { ExtrudeGeometry, Shape, ShapeGeometry } from 'three';
import { PAINT, lathe, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/** Nine pickets for each 1.5 m, so that the rhythm carries on past the ends. */
const COUNT = 18;
const PITCH = 3 / COUNT;
const POSTS = [4, 13];

/** A flat board with a pointed top, standing on y = 0 and facing +Z. */
function picket(width: number, height: number, detail: Detail) {
  const half = width / 2;
  const shape = new Shape();
  shape.moveTo(-half, 0);
  shape.lineTo(half, 0);
  shape.lineTo(half, height - 0.105);
  if (detail === 0) {
    // Small shoulders below the point.
    shape.lineTo(half * 0.72, height - 0.085);
    shape.lineTo(half * 0.8, height - 0.06);
    shape.lineTo(0, height);
    shape.lineTo(-half * 0.8, height - 0.06);
    shape.lineTo(-half * 0.72, height - 0.085);
  } else shape.lineTo(0, height);
  shape.lineTo(-half, height - 0.105);
  shape.closePath();
  if (detail === 2) return new ShapeGeometry(shape);
  const bevel = detail === 0 ? 0.004 : 0;
  return new ExtrudeGeometry(shape, {
    depth: 0.022 - bevel * 2,
    bevelEnabled: detail === 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 1,
  });
}

function fence(detail: Detail): Part {
  const part = new Part();
  const board = picket(0.098, 0.84, detail);
  for (let index = 0; index < COUNT; index++) {
    const x = -1.5 + (index + 0.5) * PITCH;
    if (POSTS.includes(index)) continue;
    part.add('gloss', board, {
      at: [x, 0.07, detail === 2 ? 0.044 : 0.022],
      colour: PAINT.white,
      vary: 0.035,
    });
    // From far away a picket is only its two faces.
    if (detail === 2) {
      part.add('gloss', board, {
        at: [x, 0.07, 0.022],
        turn: [0, Math.PI, 0],
        colour: PAINT.white,
      });
    }
  }
  for (const y of [0.27, 0.69]) {
    part.box(
      'gloss',
      [3, 0.085, 0.036],
      { at: [0, y, 0.002], colour: '#efe9da' },
      pick(detail, 0.25, 0.5, 5),
    );
  }
  for (const index of POSTS) {
    const x = -1.5 + (index + 0.5) * PITCH;
    part.add('gloss', rounded([0.115, 0.92, 0.115], 0.01, detail === 2 ? 2 : 1), {
      at: [x, 0.46, 0],
      colour: PAINT.white,
    });
    if (detail === 2) continue;
    part.add('gloss', rounded([0.148, 0.03, 0.148], 0.008, 1), {
      at: [x, 0.915, 0],
      colour: PAINT.white,
    });
    // A pointed cap that sheds the rain.
    part.add(
      'gloss',
      lathe(
        [
          [0.088, 0],
          [0.05, 0.022],
          [0.02, 0.06],
          [0, 0.072],
        ],
        4,
      ),
      { at: [x, 0.928, 0], turn: [0, Math.PI / 4, 0], colour: PAINT.white },
    );
  }
  return part;
}

export default {
  build: (detail) => ({ static: fence(detail) }),
  shading: 0.45,
} satisfies ModelSource;
