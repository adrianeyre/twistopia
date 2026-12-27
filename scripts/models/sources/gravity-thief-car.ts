import { CylinderGeometry } from 'three';
import { bar } from '../kit/fairground.ts';
import { hangingChairs } from '../kit/hanging.ts';
import type { HangingLook } from '../kit/hanging.ts';
import { arm, burglarHead, sack, striped } from '../kit/heist.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/** A burglar at full stretch, hanging on to the rails with everything he could carry. */
const LOOK: HangingLook = {
  style: 'inverted',
  frame: '#46545f',
  wheel: '#1f242b',
  seat: '#2b333c',
  padding: '#e0a92a',
  bar: '#f2f0e6',
};

function car(detail: Detail): Part {
  const part = new Part();
  hangingChairs(part, LOOK, detail);
  striped(
    part,
    [
      [0, -0.4, -1.05],
      [0, -0.4, 1.05],
    ],
    0.17,
    8,
    detail,
  );
  for (const side of [-1, 1]) {
    // A sack slung on the outside of every seat.
    part.join(sack(detail === 0 ? 1 : detail, false), {
      at: [side * 0.98, -1.18, 0.22],
      size: 0.62,
      turn: [0, side * 0.35 + (side < 0 ? Math.PI : 0) + Math.PI / 2, side * 0.06],
    });
    bar(
      part,
      'metal',
      [side * 0.98, -0.62, 0.22],
      [side * 0.7, -0.3, 0.2],
      0.022,
      '#c9a227',
      detail,
    );
    bar(part, 'metal', [side * 0.7, -0.3, 0.2], [0, -0.28, 0.2], 0.03, '#c9a227', detail);
  }
  return part;
}

function nose(detail: Detail): Part {
  const part = new Part();
  striped(
    part,
    [
      [0, -0.4, -0.9],
      [0, -0.43, -1.45],
    ],
    0.21,
    3,
    detail,
  );
  part.join(burglarHead(detail), { at: [0, -0.44, -1.8], size: 1.35, turn: [0.05, 0, 0] });
  // One hand lights the way and the other will not let go of the loot.
  arm(part, [-0.2, -0.38, -1.3], [-0.68, -0.36, -1.6], [-0.74, -0.42, -2.15], 0.095, detail);
  arm(part, [0.2, -0.38, -1.3], [0.68, -0.34, -1.6], [0.74, -0.38, -2.1], 0.095, detail);
  const sides = pick(detail, 16, 9, 5);
  part.add('metal', new CylinderGeometry(0.06, 0.06, 0.4, sides), {
    at: [-0.74, -0.42, -2.25],
    turn: [Math.PI / 2, 0, 0],
    colour: '#c23b32',
  });
  part.add('metal', new CylinderGeometry(0.07, 0.11, 0.14, sides), {
    at: [-0.74, -0.42, -2.5],
    turn: [Math.PI / 2, 0, 0],
    colour: '#c9a227',
  });
  part.add('bulb', new CylinderGeometry(0.095, 0.095, 0.03, sides), {
    at: [-0.74, -0.42, -2.58],
    turn: [Math.PI / 2, 0, 0],
    colour: '#fff2b8',
  });
  part.join(sack(detail), { at: [0.75, -0.86, -2.14], size: 0.52, turn: [0, 0.15, 0] });
  return part;
}

function tail(detail: Detail): Part {
  const part = new Part();
  // His legs stream out behind him.
  for (const side of [-1, 1]) {
    bar(part, 'matte', [side * 0.1, -0.4, 1], [side * 0.2, -0.42, 1.65], 0.115, '#2b333c', detail);
    bar(
      part,
      'matte',
      [side * 0.2, -0.42, 1.65],
      [side * 0.26, -0.3, 2.2],
      0.095,
      '#2b333c',
      detail,
    );
    part.add('gloss', new CylinderGeometry(0.1, 0.13, 0.36, pick(detail, 14, 8, 5)), {
      at: [side * 0.27, -0.42, 2.28],
      size: [1, 1, 0.75],
      colour: '#6a4630',
    });
  }
  part.join(sack(detail), { at: [0, -1.02, 1.5], size: 0.62, turn: [0, Math.PI, 0.1] });
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.4,
} satisfies ModelSource;
