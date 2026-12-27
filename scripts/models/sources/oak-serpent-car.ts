import { cowl, runningGear } from '../kit/coaster.ts';
import type { CarLook } from '../kit/coaster.ts';
import { globe, lined } from '../kit/coasters.ts';
import { rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { blend, carve, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';

const [GREEN, MOSS, BELLY, GOLD, WOOD] = ['#3f7a3d', '#2c5930', '#d9b46a', '#d9a441', '#7a5230'];
const LOOK: CarLook = {
  style: 'wooden',
  frame: '#3a2f24',
  wheel: '#5b4630',
  seat: '#6b4427',
  padding: '#8a9a4a',
  bar: '#4a3320',
  holds: 'lap',
  floor: 0.66,
};
/** Pale saddles cross each flank, edged with dark green, over a ribbed belly. */
const hide = (_x: number, y: number, z: number): string => {
  if (y < 0.34) return Math.sin(z * 26) > 0.72 ? '#b98f4c' : BELLY;
  const saddle = Math.cos((z / 0.9) * Math.PI * 2) + (y - 0.7) * 0.9;
  return saddle > 0.55 ? GOLD : saddle > -0.1 ? MOSS : GREEN;
};

/** One length of the serpent, carved from oak and painted. */
function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  part.add(
    'gloss',
    cowl(
      [
        [-1.36, 0.72, 0.12, 1.26],
        [-0.8, 0.84, 0.05, 1.36],
        [0, 0.8, 0.07, 1.32],
        [0.8, 0.84, 0.05, 1.36],
        [1.36, 0.72, 0.12, 1.26],
      ],
      detail,
      2.3,
      { from: 0.465, to: 1.035 },
    ),
    { colour: lined(hide, WOOD) },
  );
  for (const z of [-1.24, 0.2, 1.24]) {
    part.add('wood', rounded([1.36, 0.62, 0.1], 0.04, detail), {
      at: [0, 0.52, z],
      colour: WOOD,
    });
  }
  // Scales stand up from the skin in rows, like tiles.
  const [columns, rows] = [pick(detail, 13, 7, 0), pick(detail, 2, 1, 0)];
  for (const side of [-1, 1]) {
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const z = -1.2 + ((column + (row % 2) * 0.5) / columns) * 2.45;
        part.add('gloss', globe(detail, 10), {
          at: [side * (0.815 - row * 0.035), 0.88 - row * 0.52, z],
          size: [0.035, 0.1, 0.14],
          turn: [0.25, 0, side * (row ? -0.35 : 0.1)],
          colour: row ? '#c79f58' : column % 2 ? GREEN : '#569a4c',
          vary: 0.08,
        });
      }
    }
    if (detail === 2) continue;
    part.add(
      'wood',
      tube(
        [
          [side * 0.74, 0.93, -1.3],
          [side * 0.82, 0.97, -0.6],
          [side * 0.8, 0.95, 0.4],
          [side * 0.74, 0.93, 1.3],
        ],
        0.045,
        detail,
      ),
      { colour: '#9a6b3c' },
    );
  }
  return part;
}

/** The serpent's head, low enough to see over, with a crown of oak leaves. */
function nose(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    sculpt(
      carve(
        0.05,
        blend(
          0.16,
          limb([0, 0.5, -1.2], [0, 0.56, -1.7], 0.5, 0.46),
          egg([0, 0.62, -1.95], [0.52, 0.36, 0.5]),
          egg([0, 0.5, -2.38], [0.36, 0.25, 0.42]),
          mirrored(egg([0.33, 0.86, -1.98], [0.16, 0.13, 0.22])),
          mirrored(egg([0.14, 0.62, -2.68], [0.09, 0.07, 0.09])),
        ),
        // The mouth, open in a smile.
        egg([0, 0.4, -2.62], [0.5, 0.055, 0.55]),
        mirrored(egg([0.15, 0.65, -2.78], [0.035, 0.03, 0.05])),
      ),
      [-0.75, -0.15, -2.95],
      [0.75, 1.15, -0.95],
      pick(detail, 0.034, 0.07, 0.15),
      (x, y, z) => {
        if (y < 0.37) return BELLY;
        if (z < -2.1 && Math.abs(y - 0.4) < 0.05) return '#7a2a2a';
        const spots = Math.sin(x * 13) * Math.sin(z * 11 + 1);
        return spots > 0.45 ? '#569a4c' : y > 0.84 ? MOSS : GREEN;
      },
    ),
  );
  for (const side of [-1, 1]) {
    part.add('gold', globe(detail, 18), {
      at: [side * 0.37, 0.87, -2.1],
      size: [0.11, 0.12, 0.1],
      colour: '#f3c545',
    });
    part.add('gloss', globe(detail, 12), {
      at: [side * 0.425, 0.88, -2.17],
      size: [0.045, 0.085, 0.04],
      colour: '#15160f',
    });
    if (detail === 2) continue;
    part.add('gloss', globe(detail, 8), {
      at: [side * 0.44, 0.925, -2.2],
      size: 0.018,
      colour: '#ffffff',
    });
    // A forked tongue.
    part.add(
      'gloss',
      tube(
        [
          [0, 0.4, -2.6],
          [0, 0.36, -2.85],
          [side * 0.03, 0.37, -2.95],
          [side * 0.11, 0.41, -3.06],
        ],
        0.022,
        detail,
      ),
      { colour: '#d2323a' },
    );
  }
  const leaves = pick(detail, 9, 5, 0);
  for (let leaf = 0; leaf < leaves; leaf++) {
    const angle = (leaf / (leaves - 1) - 0.5) * 2.5;
    part.add('gold', globe(detail, 10), {
      at: [Math.sin(angle) * 0.4, 0.8 + Math.cos(angle) * 0.26, -1.55],
      size: [0.07, 0.15, 0.035],
      turn: [0.5, 0, -angle],
      colour: leaf % 2 ? '#c98f35' : GOLD,
    });
  }
  return part;
}

/** The end of the tail curls up behind the last row. */
function tail(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    sweep({
      path: [
        [0, 0.5, 1.2],
        [0, 0.48, 1.6],
        [0.05, 0.6, 1.95],
        [0.02, 0.92, 2.08],
        [-0.08, 1.14, 1.92],
        [-0.1, 1.06, 1.76],
      ],
      rows: pick(detail, 34, 16, 7),
      sides: pick(detail, 18, 10, 6),
      radius: (along) => 0.44 * (1 - along) ** 0.85 + 0.035,
    }),
    { colour: (_x, _y, z) => (Math.floor(z * 7) % 2 ? GREEN : MOSS) },
  );
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.55,
} satisfies ModelSource;
