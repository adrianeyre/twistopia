import { ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';
import { root } from '../kit/burrow.ts';
import type { Point } from '../kit/coaster.ts';
import { lathe, tube } from '../kit/fairground.ts';
import { hangingChairs } from '../kit/hanging.ts';
import type { HangingLook } from '../kit/hanging.ts';
import { Part, between, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import { vine } from '../kit/wild.ts';

/** A mole with a miner's lamp and very large hands, pulling its riders through the roots. */
const LOOK: HangingLook = {
  style: 'inverted',
  frame: '#6b4a32',
  wheel: '#3a2f28',
  seat: '#5a3f2a',
  padding: '#7fa64a',
  bar: '#d98b3a',
};
const [FUR, SOFT, PINK, CLAW] = ['#4a3f45', '#6a5a5e', '#eb9a92', '#f3e6cc'];

function car(detail: Detail): Part {
  const part = new Part();
  hangingChairs(part, LOOK, detail);
  // Two roots twisted round each other, with a few leaves that did not want to let go.
  for (const phase of [0, Math.PI]) {
    const path = Array.from({ length: 9 }, (_, index): Point => {
      const angle = phase + index * 0.785;
      return [Math.cos(angle) * 0.1, -0.4 + Math.sin(angle) * 0.07, -1.06 + index * 0.265];
    });
    root(part, path, [0.09, 0.09], phase ? '#8a6240' : '#6f4c30', detail);
  }
  for (const side of [-1, 1]) {
    root(
      part,
      [
        [side * 0.05, -0.38, 0.62],
        [side * 0.5, -0.24, 0.72],
        [side * 0.88, -0.3, 0.62],
        [side * 1.02, -0.5, 0.42],
        [side * 0.98, -0.66, 0.36],
      ],
      [0.07, 0.02],
      '#7c5638',
      detail,
    );
    vine(
      part,
      [
        [side * 0.3, -0.27, 0.72],
        [side * 0.7, -0.24, 0.72],
        [side * 0.98, -0.42, 0.52],
      ],
      detail,
      { thick: 0.012, leaves: 12, size: 0.13 },
    );
  }
  return part;
}

/** A broad pink hand with five digging claws, reaching forwards. */
function paw(side: number, detail: Detail): Part {
  const part = new Part();
  part.add(
    'skin',
    sculpt(
      blend(
        0.05,
        egg([0, 0, 0], [0.19, 0.08, 0.17]),
        limb([0, 0.02, 0.1], [0, 0.06, 0.4], 0.1, 0.13),
      ),
      [-0.26, -0.16, -0.24],
      [0.26, 0.24, 0.6],
      pick(detail, 0.03, 0.05, 0.1),
      (_x, _y, z) => (z > 0.2 ? FUR : PINK),
    ),
  );
  for (let claw = 0; claw < 5; claw++) {
    const swing = (claw - 2) * 0.3;
    const from: Point = [Math.sin(swing) * 0.15, -0.01, -Math.cos(swing) * 0.13];
    const to: Point = [Math.sin(swing) * 0.36, -0.07, -Math.cos(swing) * 0.4];
    const { length, ...place } = between(from, to);
    part.add('gloss', new ConeGeometry(0.042, length, pick(detail, 9, 6, 4)), {
      ...place,
      colour: CLAW,
    });
  }
  return new Part().join(part, { turn: [0, side * -0.18, side * -0.25] });
}

function nose(detail: Detail): Part {
  const part = new Part();
  part.add(
    'matte',
    sculpt(
      blend(
        0.12,
        egg([0, 0, 0], [0.36, 0.31, 0.38]),
        limb([0, -0.05, -0.3], [0, -0.09, -0.62], 0.2, 0.09),
        mirrored(egg([0.17, -0.1, -0.24], [0.13, 0.11, 0.14])),
        limb([0, 0.02, 0.2], [0, 0.06, 0.75], 0.27, 0.18),
      ),
      [-0.52, -0.46, -0.84],
      [0.52, 0.42, 1.02],
      pick(detail, 0.036, 0.06, 0.13),
      (x, y, z) =>
        y < -0.08 && z < 0.1 ? SOFT : Math.sin(x * 30 + z * 22) > 0.86 ? '#574a50' : FUR,
    ),
    { at: [0, -0.52, -1.72] },
  );
  part.add('skin', new SphereGeometry(0.1, pick(detail, 18, 10, 6), pick(detail, 14, 8, 5)), {
    at: [0, -0.61, -2.42],
    size: [1.2, 0.95, 0.9],
    colour: PINK,
  });
  for (const side of [-1, 1]) {
    // Small eyes behind round spectacles, since moles do not see well.
    part.add('gloss', new SphereGeometry(0.05, 12, 9), {
      at: [side * 0.135, -0.42, -2.03],
      colour: '#1d1a1c',
    });
    if (detail < 2) {
      part.add(
        'gold',
        tube(
          Array.from({ length: 12 }, (_, step): Point => {
            const angle = (step / 12) * Math.PI * 2;
            return [
              side * 0.14 + Math.cos(angle) * 0.1,
              -0.42 + Math.sin(angle) * 0.1,
              -2.1 - Math.cos(angle) * side * 0.02,
            ];
          }),
          0.014,
          detail,
          true,
        ),
        { colour: '#e0b04a' },
      );
      for (const lift of [0.05, -0.03, -0.1])
        part.add(
          'gloss',
          tube(
            [
              [side * 0.1, -0.64, -2.26],
              [side * 0.3, -0.62 + lift, -2.24],
              [side * 0.46, -0.66 + lift * 2, -2.14],
            ],
            0.007,
            detail,
          ),
          { colour: '#e8dccb' },
        );
    }
    part.join(paw(side, detail), { at: [side * 0.72, -0.62, -1.95], size: 1.1 });
    root(
      part,
      [
        [side * 0.22, -0.46, -1.45],
        [side * 0.55, -0.44, -1.4],
        [side * 0.72, -0.55, -1.55],
      ],
      [0.13, 0.13],
      FUR,
      detail,
    );
  }
  // The helmet and its lamp.
  const round = pick(detail, 26, 14, 8);
  part.add(
    'gloss',
    lathe(
      [
        [0.42, 0],
        [0.36, 0.03],
        [0.34, 0.12],
        [0.25, 0.23],
        [0.1, 0.29],
        [0, 0.3],
      ],
      round,
    ),
    {
      at: [0, -0.33, -1.72],
      turn: [0.08, 0, 0],
      size: [0.92, 0.72, 0.98],
      colour: '#d98b3a',
    },
  );
  part.add('metal', new CylinderGeometry(0.085, 0.065, 0.1, round), {
    at: [0, -0.21, -2.06],
    turn: [-Math.PI / 2, 0, 0],
    colour: '#b8bcc0',
  });
  part.add('bulb', new CylinderGeometry(0.07, 0.07, 0.02, round), {
    at: [0, -0.21, -2.12],
    turn: [-Math.PI / 2, 0, 0],
    colour: '#fff2b8',
  });
  return part;
}

function tail(detail: Detail): Part {
  const part = new Part();
  part.add(
    'matte',
    sculpt(
      egg([0, 0, 0], [0.3, 0.26, 0.42]),
      [-0.4, -0.36, -0.52],
      [0.4, 0.36, 0.52],
      pick(detail, 0.045, 0.08, 0.15),
      () => FUR,
    ),
    { at: [0, -0.46, 1.25] },
  );
  part.add(
    'skin',
    tube(
      [
        [0, -0.44, 1.6],
        [0, -0.42, 1.78],
        [0.03, -0.34, 1.94],
      ],
      0.045,
      detail,
    ),
    { colour: PINK },
  );
  for (const side of [-1, 1])
    part.join(paw(side, detail), {
      at: [side * 0.34, -0.66, 1.55],
      turn: [0, Math.PI, 0],
      size: 0.62,
    });
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.4,
} satisfies ModelSource;
