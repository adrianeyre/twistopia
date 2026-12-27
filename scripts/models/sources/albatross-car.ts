import { CylinderGeometry } from 'three';
import { rounded } from '../kit/fairground.ts';
import { birdHead, flyingBeds, tailFan, wings } from '../kit/hanging.ts';
import type { HangingLook } from '../kit/hanging.ts';
import { ALBATROSS, ALBATROSS_PLUMES, lifeRing } from '../kit/harbour.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blend, egg, limb, sculpt } from '../kit/sculpt.ts';

/** A great white bird of the ocean, with a sailor's scarf and the longest wings in the park. */
const LOOK: HangingLook = {
  style: 'flying',
  frame: '#1f3b57',
  wheel: '#c23b32',
  seat: '#f7f7f2',
  padding: '#2f6f9f',
  bar: '#e0b04a',
};

function car(detail: Detail): Part {
  const part = new Part();
  flyingBeds(part, LOOK, detail);
  part.add('matte', rounded([0.36, 0.18, 2.4], 0.08, detail), {
    at: [0, -0.43, 0],
    colour: '#fbfaf5',
  });
  wings(
    part,
    {
      root: [0.14, -0.4, -0.5],
      tip: [1.42, -0.3, -0.12],
      arch: 0.15,
      chord: [0.62, 0.5],
      colours: ALBATROSS_PLUMES,
      material: 'matte',
      count: 11,
      fan: 0.7,
    },
    detail,
  );
  // A life ring lies on the back of every pair of beds.
  const ring = new Part();
  lifeRing(ring, [0, 0, 0], 0.24, 0, detail);
  for (const side of [-1, 1])
    part.join(ring, { at: [side * 0.55, -0.66, 0.62], turn: [-Math.PI / 2, 0, 0] });
  return part;
}

function nose(detail: Detail): Part {
  const part = new Part();
  part.add(
    'matte',
    sculpt(
      blend(
        0.16,
        egg([0, 0, 0], [0.29, 0.21, 0.72]),
        limb([0, 0.02, -0.5], [0, 0.03, -1], 0.19, 0.16),
      ),
      [-0.48, -0.42, -1.24],
      [0.48, 0.44, 0.86],
      pick(detail, 0.045, 0.075, 0.15),
      () => '#fbfaf5',
    ),
    { at: [0, -0.41, -1.35] },
  );
  part.join(birdHead({ ...ALBATROSS, neck: [0, -0.02, 0.4], material: 'matte' }, detail), {
    at: [0, -0.37, -2.36],
    size: 0.92,
  });
  wings(
    part,
    {
      root: [0.26, -0.42, -1.72],
      tip: [1.45, -0.2, -1.05],
      arch: 0.26,
      chord: [0.62, 0.72],
      colours: ALBATROSS_PLUMES,
      material: 'matte',
      count: 13,
      fan: 0.55,
    },
    detail,
  );
  // A blue scarf, knotted under the throat.
  part.add('gloss', new CylinderGeometry(0.2, 0.22, 0.12, pick(detail, 28, 15, 8)), {
    at: [0, -0.39, -2.05],
    turn: [Math.PI / 2, 0, 0],
    colour: '#2f6f9f',
  });
  for (const side of [-1, 1])
    part.add('gloss', rounded([0.1, 0.04, 0.26], 0.02, detail), {
      at: [side * 0.08, -0.62, -1.96],
      turn: [0.35, side * 0.45, 0],
      colour: '#2f6f9f',
    });
  part.add('gloss', rounded([0.1, 0.08, 0.1], 0.04, detail), {
    at: [0, -0.6, -2.08],
    colour: '#c23b32',
  });
  return part;
}

function tail(detail: Detail): Part {
  const part = new Part();
  part.add('matte', rounded([0.3, 0.16, 0.5], 0.07, detail), {
    at: [0, -0.43, 1.35],
    colour: '#fbfaf5',
  });
  tailFan(
    part,
    [0, -0.43, 1.5],
    { long: 0.85, wide: 1.1, count: 7, colours: ['#fbfaf5', '#d5dbe0'] },
    detail,
  );
  tailFan(
    part,
    [0, -0.45, 1.5],
    { long: 0.98, wide: 1.06, count: 6, colours: ['#2b3038'] },
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.4,
} satisfies ModelSource;
