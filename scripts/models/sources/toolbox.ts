import { CylinderGeometry } from 'three';
import { cutout, polygon, soft } from '../kit/buildings.ts';
import { PAINT, bar, rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/** A mechanic's red toolbox. The handle is in the hand, and the box hangs below it, front to back. */
const X = 0.02;
const GRIP = -0.035;
const [WIDE, LONG] = [0.15, 0.38];
const LID = GRIP - 0.075;
const RED = '#c62a22';

function toolbox(detail: Detail): Part {
  const part = new Part();
  const body = 0.125;
  part.add('gloss', rounded([WIDE, body, LONG], 0.012, detail === 0 ? 0 : 2), {
    at: [X, LID - 0.05 - body / 2, 0],
    colour: RED,
  });
  // A lid that slopes up to a flat top.
  const half = WIDE / 2 + 0.005;
  const lid = polygon([
    [-half, 0],
    [half, 0],
    [half, 0.018],
    [half * 0.45, 0.05],
    [-half * 0.45, 0.05],
    [-half, 0.018],
  ]);
  part.add('gloss', cutout(lid, LONG + 0.01, detail), {
    at: [X, LID - 0.05, -LONG / 2 - 0.005],
    colour: '#d63a2e',
  });
  const grip = LONG * 0.2;
  if (detail === 2) {
    part.box('metal', [0.02, 0.02, grip * 2], { at: [X, GRIP, 0], colour: PAINT.iron });
    for (const side of [-1, 1]) {
      part.box('metal', [0.012, 0.08, 0.012], {
        at: [X, GRIP - 0.035, side * grip],
        colour: PAINT.steel,
      });
    }
    return part;
  }
  part.add(
    'metal',
    tube(
      [
        [X, LID - 0.004, -grip - 0.02],
        [X, GRIP - 0.02, -grip - 0.008],
        [X, GRIP, -grip + 0.012],
        [X, GRIP, grip - 0.012],
        [X, GRIP - 0.02, grip + 0.008],
        [X, LID - 0.004, grip + 0.02],
      ],
      0.0065,
      detail,
    ),
    { colour: PAINT.steel },
  );
  bar(part, 'gloss', [X, GRIP, -0.055], [X, GRIP, 0.055], 0.0135, '#23262a', detail);
  for (const side of [-1, 1]) {
    part.add('metal', soft([0.05, 0.01, 0.045], 0.003, detail), {
      at: [X, LID + 0.002, side * (grip + 0.02)],
      colour: PAINT.steel,
    });
    // Clasps on both sides, steel corners, and a band round the bottom.
    for (const z of [-0.1, 0.1]) {
      part.add('metal', soft([0.012, 0.055, 0.032], 0.004, detail), {
        at: [X + side * (WIDE / 2 + 0.006), LID - 0.055, z],
        colour: PAINT.steel,
      });
    }
    part.add('gloss', soft([0.008, 0.045, 0.1], 0.003, detail), {
      at: [X + side * (WIDE / 2 + 0.001), LID - 0.115, 0],
      colour: PAINT.yellow,
    });
    for (const z of [-1, 1]) {
      part.add('metal', soft([0.024, body + 0.004, 0.024], 0.006, detail), {
        at: [X + side * (WIDE / 2 - 0.008), LID - 0.05 - body / 2, z * (LONG / 2 - 0.008)],
        colour: PAINT.steel,
      });
    }
  }
  // A hinge along the lid, and a spanner's end pokes out of a loop.
  part.add('metal', new CylinderGeometry(0.006, 0.006, LONG - 0.08, pick(detail, 8, 5, 0)), {
    at: [X - WIDE / 2 - 0.004, LID - 0.05, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.steel,
  });
  return part;
}

export default {
  build: (detail) => ({ item: toolbox(detail) }),
  shading: 0.3,
} satisfies ModelSource;
