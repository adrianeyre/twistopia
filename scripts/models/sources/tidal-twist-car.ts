import { TorusGeometry } from 'three';
import { boat, foredeck, gunwale, skin } from '../kit/boats.ts';
import type { BoatLook, Hull } from '../kit/boats.ts';
import type { Point } from '../kit/coaster.ts';
import { lathe, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob } from '../kit/round.ts';

const [CORAL, SHELL, CREAM, TEAL, PEARL] = ['#ff8a70', '#ffc2a8', '#fff1dd', '#2a9d96', '#fdf7ff'];
const HULL: Hull = {
  bowHeight: 0.78,
  sternHeight: 0.74,
  side: 0.58,
  transom: 0.74,
  taper: 0.46,
  square: 2.1,
};
const LOOK: BoatLook = {
  style: 'water',
  frame: TEAL,
  wheel: CORAL,
  seat: TEAL,
  padding: '#8fe0d6',
  bar: CORAL,
  holds: 'lap',
  floor: 0.7,
  hull: HULL,
  // Bands of colour run round it, as they do on a real shell.
  outside: (_, back) => [CORAL, SHELL, CREAM, SHELL][Math.floor(back * 17) % 4] as string,
  sternBoard: SHELL,
  inside: PEARL,
  boards: '#e9d3b0',
  trim: CREAM,
  trimMaterial: 'gloss',
};

/** The ribbed fan of a scallop, standing on its hinge and facing -Z. */
function scallop(part: Part, [x, y, z]: Point, size: number, lean: number, detail: Detail): void {
  const ribs = 9;
  const own = new Part();
  const at =
    (inset: number) =>
    (u: number, v: number): Point => {
      const angle = (u - 0.5) * 2.5;
      const ridge = Math.abs(Math.sin(u * ribs * Math.PI));
      const reach = v * (0.94 + 0.06 * ridge);
      return [
        Math.sin(angle) * reach,
        Math.cos(angle) * reach,
        0.34 * v * v - 0.05 * ridge * v + inset,
      ];
    };
  const [across, up] = [ribs * pick(detail, 6, 3, 1), pick(detail, 8, 4, 2)];
  const band = (px: number, py: number) =>
    [CORAL, SHELL, CREAM, SHELL][Math.floor(Math.hypot(px, py) * 9) % 4] as string;
  own.add('gloss', skin(across, up, at(0), [0, 0.5, 9]), { colour: (px, py) => band(px, py) });
  own.add('gloss', skin(across, up, at(0.02), [0, 0.5, -9]), { colour: PEARL });
  part.join(own, { at: [x, y, z], turn: [lean, 0, 0], size });
}

/** A shell of a boat, with a fan at the back. */
function car(detail: Detail): Part {
  const part = new Part();
  boat(part, LOOK, detail);
  foredeck(part, HULL, -1.42, 0.12, SHELL, detail);
  scallop(part, [0, 0.42, 1.92], 0.78, 0.25, detail);
  if (detail < 2) {
    // Pearls along both sides.
    for (const side of [-1, 1]) {
      const line = gunwale(HULL, side, 26, 0.035, -0.02);
      for (const [index, at] of line.entries()) {
        if (index < 2 || index % 2) continue;
        part.add('gloss', blob(detail, 12), { at, size: 0.062, colour: PEARL });
      }
    }
  }
  return part;
}

/** An open clam with a glowing pearl, and a starfish that came along for the ride. */
function nose(detail: Detail): Part {
  const part = new Part();
  const shell = (flip: number) => {
    const own = new Part();
    const at =
      (inset: number) =>
      (u: number, v: number): Point => {
        const angle = u * Math.PI * 2;
        const wave = 1 + 0.055 * Math.sin(angle * 11) * v;
        const reach = 0.36 * Math.sin((v * Math.PI) / 2) * wave;
        return [
          Math.sin(angle) * reach,
          0.17 * Math.cos((v * Math.PI) / 2) * flip - inset * flip,
          Math.cos(angle) * reach,
        ];
      };
    const [round, out] = [pick(detail, 66, 33, 12), pick(detail, 8, 4, 2)];
    own.add('gloss', skin(round, out, at(0), [0, -flip * 2, 0]), {
      colour: (x, _, z) => (Math.floor(Math.hypot(x, z) * 16) % 2 ? CORAL : SHELL),
    });
    own.add('gloss', skin(round, out, at(0.025), [0, flip * 2, 0]), { colour: PEARL });
    return own;
  };
  part.join(shell(-1), { at: [0, 0.62, -2.34], size: 0.85 });
  part.join(shell(1), { at: [0, 0.77, -2.22], turn: [0.55, 0, 0], size: 0.85 });
  part.add('glow', blob(detail, 20), { at: [0, 0.665, -2.42], size: 0.115, colour: '#fff3d6' });
  // It stands on a curl of sea foam.
  part.add(
    'gloss',
    lathe(
      [
        [0.2, 0],
        [0.13, 0.12],
        [0.1, 0.3],
        [0.18, 0.46],
        [0, 0.46],
      ],
      pick(detail, 18, 10, 6),
    ),
    { at: [0, 0.06, -2.32], colour: TEAL },
  );
  const star = new Part();
  for (let arm = 0; arm < 5; arm++) {
    const angle = (arm / 5) * Math.PI * 2;
    star.add('gloss', blob(detail, 12), {
      at: [Math.sin(angle) * 0.13, 0, Math.cos(angle) * 0.13],
      turn: [0, angle, 0],
      size: [0.06, 0.04, 0.14],
      colour: '#ffb52e',
    });
  }
  star.add('gloss', blob(detail, 12), { size: [0.09, 0.055, 0.09], colour: '#ffb52e' });
  part.join(star, { at: [0.32, 0.88, -1.66], turn: [0, 0.4, -0.1] });
  return part;
}

/** The tail of a fish, which steers. */
function tail(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    part.add(
      'gloss',
      skin(
        pick(detail, 12, 6, 3),
        pick(detail, 10, 5, 2),
        (u, v) => [
          side * (0.03 + 0.05 * (1 - v)),
          0.35 + (u - 0.5) * (0.14 + 0.85 * v ** 1.4) + 0.04 * Math.sin(u * 14) * v,
          2.0 + v * (0.42 - 0.2 * Math.sin(u * Math.PI)),
        ],
        [-side * 5, 0.35, 2.2],
      ),
      { colour: (_x, _y, z) => (z > 2.24 ? '#8fe0d6' : TEAL) },
    );
  }
  part.add('gloss', new TorusGeometry(0.16, 0.05, 6, pick(detail, 18, 9, 5)), {
    at: [0, 0.35, 2.0],
    colour: CREAM,
  });
  if (detail < 2) {
    for (const y of [0.2, 0.35, 0.5]) {
      part.add(
        'gloss',
        tube(
          [
            [0, y, 2.04],
            [0, 0.35 + (y - 0.35) * 2.6, 2.3],
          ],
          0.075 / 2,
          detail,
        ),
        { colour: CORAL },
      );
    }
  }
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.45,
} satisfies ModelSource;
