import { TorusGeometry } from 'three';
import { cowl, runningGear } from '../kit/coaster.ts';
import type { CarLook } from '../kit/coaster.ts';
import { drum, globe, lined, spiral, wire } from '../kit/coasters.ts';
import { rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { ball, blend, carve, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';

const [IRON, DARK, COPPER, VERDIGRIS, PALE] = [
  '#5d727e',
  '#2f3d46',
  '#c77a45',
  '#6fae9c',
  '#d5e2e8',
];
const LOOK: CarLook = {
  style: 'steel',
  frame: '#2b353c',
  wheel: COPPER,
  seat: DARK,
  padding: '#7a4a35',
  bar: COPPER,
  holds: 'shoulder',
  floor: 0.68,
};

/** Riveted plates, with a copper keel and a round window on each side. */
function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  part.add(
    'metal',
    cowl(
      [
        [-1.32, 0.8, 0.1, 1.3],
        [0, 0.86, 0.06, 1.34],
        [1.32, 0.8, 0.1, 1.3],
      ],
      detail,
      3.6,
      { from: 0.472, to: 1.028 },
    ),
    { colour: lined((_x, y) => (y < 0.26 ? COPPER : IRON), DARK) },
  );
  for (const z of [-1.27, 0.14, 1.27]) {
    part.add('metal', rounded([1.48, 0.56, 0.07], 0.03, detail), {
      at: [0, 0.5, z],
      colour: IRON,
    });
  }
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    part.add(
      'metal',
      tube(
        [
          [side * 0.82, 0.8, -1.32],
          [side * 0.87, 0.82, 0],
          [side * 0.82, 0.8, 1.32],
        ],
        0.04,
        detail,
      ),
      { colour: COPPER },
    );
    // Seams between the plates, each with its row of rivets.
    for (const z of [-0.94, -0.02, 0.92]) {
      part.add('metal', rounded([0.03, 0.56, 0.1], 0.012, detail), {
        at: [side * 0.858, 0.5, z],
        colour: '#475a65',
      });
      for (let rivet = 0; rivet < pick(detail, 6, 3, 0); rivet++) {
        for (const edge of [-0.075, 0.075]) {
          part.add('metal', globe(detail, 7), {
            at: [side * 0.868, 0.27 + rivet * 0.092, z + edge],
            size: 0.018,
            colour: PALE,
          });
        }
      }
    }
    // A swirl of wind in copper on each plate.
    for (const z of [-0.48, 0.45]) {
      const swirl = spiral([0, 0, 0], 0.19, 0.03, 1.7, pick(detail, 22, 12, 0), Math.PI);
      part.add(
        'metal',
        wire(
          swirl.map(([a, b]) => [side * 0.872, 0.52 + b, z + a * side] as const),
          0.018,
          detail,
        ),
        { colour: COPPER },
      );
    }
  }
  return part;
}

/** The North Wind, cast in iron, with cheeks puffed out and hair streaming back. */
function nose(detail: Detail): Part {
  const part = new Part();
  part.add(
    'metal',
    cowl(
      [
        [-1.85, 0.62, 0.14, 0.94],
        [-1.6, 0.74, 0.1, 1.0],
        [-1.3, 0.82, 0.1, 0.96],
      ],
      detail,
      2.6,
    ),
    { colour: IRON },
  );
  part.add(
    'metal',
    sculpt(
      carve(
        0.03,
        blend(
          0.1,
          egg([0, 0.56, -1.95], [0.5, 0.46, 0.36]),
          mirrored(ball([0.25, 0.44, -2.2], 0.2)),
          egg([0, 0.62, -2.34], [0.075, 0.12, 0.12]),
          mirrored(limb([0.1, 0.8, -2.26], [0.34, 0.77, -2.13], 0.055, 0.035)),
          limb([0, 0.4, -2.28], [0, 0.4, -2.42], 0.12, 0.1),
        ),
        limb([0, 0.4, -2.36], [0, 0.4, -2.7], 0.055, 0.07),
        mirrored(egg([0.19, 0.69, -2.3], [0.085, 0.055, 0.07])),
      ),
      [-0.62, -0.05, -2.62],
      [0.62, 1.1, -1.55],
      pick(detail, 0.027, 0.055, 0.12),
      (x, y, z) => {
        if (Math.hypot(x, y - 0.4) < 0.07 && z < -2.3) return DARK;
        return Math.hypot(Math.abs(x) - 0.25, y - 0.44) < 0.15 && z < -2.2 ? COPPER : '#8ea3ad';
      },
    ),
  );
  for (const side of [-1, 1]) {
    part.add('glow', globe(detail, 10), {
      at: [side * 0.19, 0.69, -2.255],
      size: [0.055, 0.035, 0.03],
      colour: '#d9f3ff',
    });
    const locks = pick(detail, 6, 4, 2);
    for (let lock = 0; lock < locks; lock++) {
      const angle = 0.1 + (lock / (locks - 1)) * 1.35;
      const [out, up] = [Math.cos(angle) * 0.46, 0.58 + Math.sin(angle) * 0.42];
      part.add(
        'metal',
        sweep({
          path: [
            [side * out * 0.86, up, -2.08],
            [side * (out + 0.1), up + 0.09, -1.85],
            [side * (out + 0.18), up + 0.02, -1.6],
            [side * (out + 0.26), up + 0.09, -1.36],
            [side * (out + 0.2), up + 0.17, -1.26],
          ],
          rows: pick(detail, 16, 8, 3),
          sides: pick(detail, 9, 6, 4),
          radius: (along) => 0.075 * (1 - along) ** 0.6 + 0.012,
        }),
        { colour: lock % 2 ? VERDIGRIS : PALE },
      );
    }
  }
  return part;
}

/** The flights of an arrow, as on a weather vane. */
function tail(detail: Detail): Part {
  const part = new Part();
  part.add(
    'metal',
    cowl(
      [
        [1.3, 0.8, 0.12, 0.96],
        [1.7, 0.42, 0.34, 0.86],
        [2.0, 0.1, 0.55, 0.72],
      ],
      detail,
      2.5,
    ),
    { colour: IRON },
  );
  for (const turn of [0, 1, 2]) {
    const flight = new Part();
    flight.add('metal', rounded([0.035, 0.42, 0.52], 0.014, detail), {
      at: [0, 0.27, 0],
      turn: [-0.35, 0, 0],
      colour: turn ? VERDIGRIS : COPPER,
    });
    part.join(flight, { at: [0, 0.62, 1.88], turn: [0, 0, (turn * Math.PI * 2) / 3] });
  }
  if (detail < 2) {
    part.add('metal', new TorusGeometry(0.2, 0.03, 8, 24), {
      at: [0, 0.62, 1.84],
      colour: COPPER,
    });
    drum(part, 'glow', [0, 0.62, 2.04], 0.07, 0.06, '#ffb36b', detail);
  }
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.55,
} satisfies ModelSource;
