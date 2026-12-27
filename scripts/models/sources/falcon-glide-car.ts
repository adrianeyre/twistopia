import { CylinderGeometry } from 'three';
import { rounded, tube } from '../kit/fairground.ts';
import { FALCON, FALCON_ENDS, FALCON_PLUMES, bell } from '../kit/falconry.ts';
import { birdHead, flyingBeds, tailFan, talon, wings } from '../kit/hanging.ts';
import type { HangingLook } from '../kit/hanging.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blend, egg, limb, sculpt } from '../kit/sculpt.ts';

/** A falcon in a glide. Each row of riders has its own long, narrow wings above it. */
const LOOK: HangingLook = {
  style: 'flying',
  frame: '#8c3a2a',
  wheel: '#3b2f28',
  seat: '#7a4a2f',
  padding: '#e3c79a',
  bar: '#c9a26a',
};

function car(detail: Detail): Part {
  const part = new Part();
  flyingBeds(part, LOOK, detail);
  wings(
    part,
    {
      root: [0.1, -0.42, -0.72],
      tip: [1.4, -0.3, 0.1],
      arch: 0.13,
      chord: [0.95, 0.78],
      colours: FALCON_PLUMES,
      ends: FALCON_ENDS,
      material: 'matte',
      count: 11,
      fan: 0.35,
    },
    detail,
  );
  part.add('matte', rounded([0.34, 0.16, 2.3], 0.07, detail), {
    at: [0, -0.42, 0.1],
    colour: '#4d5a6b',
  });
  for (const side of [-1, 1]) bell(part, [side * 0.84, -0.86, 0.72], 0.05, detail);
  return part;
}

function nose(detail: Detail): Part {
  const part = new Part();
  part.add(
    'matte',
    sculpt(
      blend(
        0.14,
        egg([0, 0, 0], [0.36, 0.27, 0.62]),
        limb([0, 0, -0.4], [0, 0.04, -0.85], 0.24, 0.2),
      ),
      [-0.46, -0.4, -1.12],
      [0.46, 0.4, 0.74],
      pick(detail, 0.045, 0.075, 0.15),
      (x, y, z) => {
        // Dark bars across a cream breast.
        if (y < -0.05) return Math.sin(z * 30 + Math.abs(x) * 9) > 0.45 ? '#7a6a58' : '#f3e6c8';
        return '#4d5a6b';
      },
    ),
    { at: [0, -0.5, -1.35] },
  );
  part.join(birdHead({ ...FALCON, neck: [0, -0.02, 0.4], material: 'matte' }, detail), {
    at: [0, -0.44, -2.25],
    size: 1.05,
  });
  wings(
    part,
    {
      root: [0.24, -0.42, -1.75],
      tip: [1.45, -0.26, -0.75],
      arch: 0.18,
      chord: [0.85, 0.95],
      colours: FALCON_PLUMES,
      ends: FALCON_ENDS,
      material: 'matte',
      count: 12,
      fan: 0.3,
    },
    detail,
  );
  for (const side of [-1, 1]) {
    part.join(talon('#e8b23a', '#2b2622', detail), {
      at: [side * 0.16, -0.66, -1.72],
      turn: [1.3, 0, 0],
      size: 0.7,
    });
    bell(part, [side * 0.16, -0.76, -1.62], 0.05, detail);
    part.add(
      'cloth',
      tube(
        [
          [side * 0.16, -0.72, -1.6],
          [side * 0.18, -0.8, -1.35],
          [side * 0.2, -0.76, -1.1],
        ],
        0.014,
        detail,
      ),
      { colour: '#8c3a2a' },
    );
  }
  part.add('gold', new CylinderGeometry(0.255, 0.27, 0.07, pick(detail, 26, 14, 8)), {
    at: [0, -0.46, -1.9],
    turn: [Math.PI / 2, 0, 0],
    colour: '#d9a92f',
  });
  return part;
}

function tail(detail: Detail): Part {
  const part = new Part();
  part.add('matte', rounded([0.26, 0.14, 0.6], 0.06, detail), {
    at: [0, -0.42, 1.4],
    colour: '#4d5a6b',
  });
  tailFan(
    part,
    [0, -0.42, 1.55],
    { long: 1.35, wide: 0.75, count: 8, colours: ['#4d5a6b', '#6f7f90'] },
    detail,
  );
  tailFan(part, [0, -0.39, 1.5], { long: 0.6, wide: 0.8, count: 6, colours: ['#93a2ae'] }, detail);
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.4,
} satisfies ModelSource;
