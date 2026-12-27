import { CylinderGeometry, SphereGeometry } from 'three';
import { PAINT, barrel, lathe, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import { coil, rope } from '../kit/wild.ts';

const [PINE, DARK] = ['#a87c4c', '#6b4527'];

/** A slatted crate with a frame round every face. The middle of its foot is at the origin. */
function crate(size: number, detail: Detail): Part {
  const part = new Part();
  part.box('wood', [size - 0.05, size - 0.05, size - 0.05], { at: [0, size / 2, 0], colour: DARK });
  if (detail === 2) {
    part.box('wood', [size, size, size], { at: [0, size / 2, 0], colour: PINE });
    return part;
  }
  const slats = 4;
  const wide = size / slats;
  for (const turn of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const face = new Part();
    for (let slat = 0; slat < slats; slat++) {
      face.box('wood', [size - 0.02, wide - 0.014, 0.03], {
        at: [0, (slat + 0.5) * wide, size / 2 - 0.02],
        colour: PINE,
        vary: 0.14,
      });
    }
    for (const x of [-1, 1]) {
      face.box('wood', [0.09, size, 0.035], {
        at: [x * (size / 2 - 0.045), size / 2, size / 2 + 0.008],
        colour: PINE,
        vary: 0.1,
      });
      face.add('metal', new SphereGeometry(0.012, 6, 4), {
        at: [x * (size / 2 - 0.045), size * 0.12, size / 2 + 0.028],
        colour: PAINT.iron,
      });
      face.add('metal', new SphereGeometry(0.012, 6, 4), {
        at: [x * (size / 2 - 0.045), size * 0.88, size / 2 + 0.028],
        colour: PAINT.iron,
      });
    }
    face.box('wood', [size * 1.16, 0.08, 0.03], {
      at: [0, size / 2, size / 2 + 0.008],
      turn: [0, 0, 0.72],
      colour: PINE,
      vary: 0.1,
    });
    part.join(face, { turn: [0, turn, 0] });
  }
  for (let slat = 0; slat < slats; slat++) {
    part.box('wood', [wide - 0.014, 0.03, size], {
      at: [(slat + 0.5) * wide - size / 2, size - 0.012, 0],
      colour: PINE,
      vary: 0.14,
    });
  }
  return part;
}

/** A red, blue and yellow parrot, perched with its feet at the origin. It faces +Z. */
function parrot(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.013, 0.024, 0.055);
  const body = blend(
    0.035,
    egg([0, 0.17, 0], [0.078, 0.13, 0.08]),
    ball([0, 0.31, 0.022], 0.068),
    limb([0, 0.08, -0.04], [0, -0.17, -0.14], 0.045, 0.018),
    mirrored(limb([0.07, 0.23, -0.01], [0.062, 0.03, -0.075], 0.035, 0.014)),
  );
  part.add(
    'matte',
    sculpt(body, [-0.14, -0.24, -0.22], [0.14, 0.42, 0.14], cell, (x, y, z) => {
      if (Math.abs(x) > 0.052 && y < 0.25) return y > 0.17 ? '#f2c230' : '#2465b8';
      if (y < 0.04 && z < -0.05) return y < -0.08 ? '#2465b8' : '#c8241f';
      if (y > 0.28 && z > 0.055 && Math.abs(x) > 0.018) return '#f7f3ea';
      return '#d32a22';
    }),
  );
  if (detail === 2) return part;
  part.add(
    'gloss',
    sculpt(
      blend(
        0.012,
        egg([0, 0.315, 0.096], [0.022, 0.026, 0.032]),
        limb([0, 0.31, 0.115], [0, 0.272, 0.118], 0.014, 0.006),
      ),
      [-0.05, 0.24, 0.04],
      [0.05, 0.37, 0.16],
      cell * 0.6,
      () => '#2a2623',
    ),
  );
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.011, 8, 6), {
      at: [side * 0.05, 0.335, 0.062],
      colour: '#15110e',
    });
    part.add('matte', new SphereGeometry(0.02, 8, 5), {
      at: [side * 0.03, 0.03, 0.03],
      size: [0.8, 0.6, 1.6],
      colour: '#6b6560',
    });
  }
  return part;
}

function cargo(detail: Detail): Part {
  const part = new Part();
  part.join(crate(0.92, detail), { at: [-0.6, 0, -0.48], turn: [0, 0.12, 0] });
  part.join(crate(0.66, detail), { at: [-0.64, 0.92, -0.46], turn: [0, -0.22, 0] });
  part.join(crate(0.58, detail), { at: [0.86, 0, 0.72], turn: [0, 0.45, 0] });
  for (const [x, z, turn] of [
    [0.34, -0.62, 0],
    [1.02, -0.36, 1],
  ] as const) {
    const cask = new Part();
    barrel(cask, [0, 0, 0], 1.12, detail);
    part.join(cask, { at: [x, 0, z], turn: [0, turn, 0] });
  }
  // One barrel lies on its side, with a tap in it.
  const lying = new Part();
  barrel(lying, [0, 0, 0], 1.0, detail);
  if (detail < 2) {
    lying.add('gold', new CylinderGeometry(0.03, 0.03, 0.12, 10), {
      at: [0, 0.93, 0.16],
      colour: PAINT.brass,
    });
    lying.add('gold', new CylinderGeometry(0.018, 0.024, 0.1, 8), {
      at: [0, 0.97, 0.2],
      turn: [Math.PI / 2, 0, 0],
      colour: PAINT.brass,
    });
  }
  part.join(lying, { at: [-0.92, 0.37, 0.76], turn: [Math.PI / 2, 0, -Math.PI / 2 + 0.2] });
  if (detail < 2) {
    for (const x of [-0.72, -0.18]) {
      for (const way of [-1, 1]) {
        part.add('wood', new CylinderGeometry(0.09, 0.09, 0.14, 3), {
          at: [x, 0.05, 0.66 + way * 0.29 + (x + 0.4) * -0.2],
          turn: [0, 0, Math.PI / 2],
          colour: DARK,
        });
      }
    }
    // Bottles, and a lamp that nobody has lit, on top of the barrels.
    for (const [x, z, colour, y] of [
      [0.28, -0.52, '#2f5f3a', 0.985],
      [0.44, -0.66, '#5b3420', 0.985],
      [0.78, 0.66, '#2f5f3a', 0.585],
    ] as const) {
      part.add(
        'gloss',
        lathe(
          [
            [0, 0],
            [0.055, 0],
            [0.058, 0.02],
            [0.058, 0.17],
            [0.022, 0.23],
            [0.02, 0.31],
            [0.026, 0.32],
            [0.026, 0.34],
            [0, 0.34],
          ],
          pick(detail, 16, 8, 0),
        ),
        { at: [x, y, z], colour },
      );
      part.add('matte', rounded([0.075, 0.08, 0.004], 0.001, 2), {
        at: [x, y + 0.1, z + 0.058],
        colour: '#eadfbd',
      });
    }
  }
  // Rope over the crates, tied down at both sides.
  rope(
    part,
    [
      [-0.62, 0.03, 0.04],
      [-0.62, 0.9, 0.02],
      [-0.63, 0.96, -0.1],
      [-0.64, 1.58, -0.11],
      [-0.64, 1.61, -0.45],
      [-0.64, 1.58, -0.82],
      [-0.62, 0.95, -0.86],
      [-0.6, 0.03, -0.98],
    ],
    0.026,
    detail,
  );
  coil(part, [0.1, 0, 0.72], 0.24, 0.036, detail);
  part.join(parrot(detail), { at: [1.02, 1.0, -0.3], turn: [0, 0.35, 0], size: 1.35 });
  return part;
}

export default {
  build: (detail) => ({ static: cargo(detail) }),
  shading: 0.5,
} satisfies ModelSource;
