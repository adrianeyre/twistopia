import { CylinderGeometry, TorusGeometry } from 'three';
import { cutout, polygon } from '../kit/buildings.ts';
import type { Flat } from '../kit/coaster.ts';
import { bar, rounded, tube } from '../kit/fairground.ts';
import { lettering } from '../kit/letters.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob } from '../kit/round.ts';
import { SEAT, cabSeats, chassis, lining, wall } from '../kit/spinners-coaster.ts';

/** A painted wooden top with its string still wound round the handle. */
const [RED, BLUE, YELLOW, GREEN, CREAM, WOOD] = [
  '#e23b32',
  '#2f73c8',
  '#f7c531',
  '#3fa35a',
  '#fff3d8',
  '#d9ab6c',
];
const BODY: readonly Flat[] = [
  [0.7, 0.175],
  [1.04, 0.18],
  [1.09, 0.28],
  [1.125, 0.48],
  [1.125, 0.6],
  [1.06, 0.74],
  [1.03, 0.9],
];

function car(detail: Detail): Part {
  const part = new Part();
  chassis(part, { frame: BLUE, wheel: YELLOW, trim: RED }, detail);
  const sides = pick(detail, 48, 24, 12);
  part.add('gloss', new CylinderGeometry(0.98, 1.1, 0.07, sides), {
    at: [0, 0.1, 0],
    colour: GREEN,
  });
  part.add('gloss', new TorusGeometry(1.06, 0.035, 6, sides), {
    at: [0, 0.12, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: YELLOW,
  });
  return part;
}

function shell(detail: Detail): Part {
  const part = new Part();
  const around = pick(detail, 64, 32, 16);
  wall(
    part,
    BODY,
    [around, 24],
    (round, high) => {
      if (high < 0.26) return RED;
      if (high < 0.32) return CREAM;
      if (high < 0.66) {
        // The stripes slant, so they seem to climb as the top turns.
        return [YELLOW, BLUE, YELLOW, GREEN][Math.floor(round * 16) % 4] as string;
      }
      if (high < 0.72) return CREAM;
      return high < 0.92 ? RED : BLUE;
    },
    { twist: 0.14 },
  );
  lining(part, BODY, WOOD, { colour: YELLOW, thick: 0.045, material: 'gloss' }, detail);
  if (detail < 2) {
    for (let index = 0; index < 16; index++) {
      const angle = (index / 16) * Math.PI * 2;
      part.add('gloss', blob(detail, 10), {
        at: [Math.sin(angle) * 1.045, 0.82, Math.cos(angle) * 1.045],
        size: 0.042,
        colour: CREAM,
      });
    }
  }
  // The handle, with its knob.
  const sides = pick(detail, 20, 10, 6);
  bar(part, 'wood', [0, SEAT, 0], [0, 2.1, 0], 0.06, WOOD, detail);
  for (const [y, radius, colour] of [
    [1.5, 0.12, RED],
    [1.56, 0.1, YELLOW],
    [2.02, 0.12, BLUE],
  ] as const) {
    part.add('gloss', new CylinderGeometry(radius, radius, 0.06, sides), { at: [0, y, 0], colour });
  }
  part.add('gloss', blob(detail, 18), { at: [0, 2.2, 0], size: [0.17, 0.15, 0.17], colour: RED });
  if (detail === 2) return part;
  for (let turn = 0; turn < 8; turn++) {
    part.add('cloth', new TorusGeometry(0.075, 0.024, 6, 14), {
      at: [0, 1.62 + turn * 0.045, 0],
      turn: [Math.PI / 2 + 0.08, 0, 0],
      colour: turn % 2 ? '#ffffff' : '#ffd9d2',
    });
  }
  part.add(
    'cloth',
    tube(
      [
        [0.08, 1.95, 0],
        [0.3, 1.9, 0.04],
        [0.5, 1.68, 0],
        [0.62, 1.42, -0.03],
      ],
      0.02,
      detail,
    ),
    { colour: '#ffffff' },
  );
  part.add('gloss', blob(detail, 10), { at: [0.63, 1.38, -0.03], size: 0.05, colour: YELLOW });
  return part;
}

/** A letter block at the front. */
function nose(detail: Detail): Part {
  const part = new Part();
  part.add('gloss', rounded([0.72, 0.62, 0.5], 0.05, detail), {
    at: [0, 0.4, -1.84],
    colour: YELLOW,
  });
  part.add('gloss', rounded([0.56, 0.48, 0.05], 0.02, detail), {
    at: [0, 0.4, -2.09],
    colour: CREAM,
  });
  part.join(lettering('T', { high: 0.34, colour: RED, material: 'gloss', deep: 0.03 }, detail), {
    at: [0, 0.23, -2.115],
    turn: [0, Math.PI, 0],
  });
  for (const side of [-1, 1]) {
    part.add('gloss', rounded([0.05, 0.46, 0.38], 0.02, detail), {
      at: [side * 0.36, 0.4, -1.84],
      colour: CREAM,
    });
    part.join(
      lettering(
        side < 0 ? 'O' : 'P',
        { high: 0.3, colour: BLUE, material: 'gloss', deep: 0.03 },
        detail,
      ),
      { at: [side * 0.385, 0.25, -1.84], turn: [0, (side * Math.PI) / 2, 0] },
    );
  }
  return part;
}

/** The key that winds it all up. */
function tail(detail: Detail): Part {
  const part = new Part();
  bar(part, 'metal', [0, 0.3, 1.4], [0, 0.3, 1.9], 0.05, '#c9d2da', detail);
  part.add('gloss', rounded([0.5, 0.36, 0.2], 0.06, detail), { at: [0, 0.3, 1.5], colour: BLUE });
  const loop = polygon(
    Array.from({ length: 24 }, (_, index): Flat => {
      const angle = (index / 24) * Math.PI * 2;
      const reach = 0.13 + 0.17 * Math.abs(Math.cos(angle)) ** 0.8;
      return [Math.cos(angle) * reach * 1.25, Math.sin(angle) * (reach * 0.9)];
    }),
  );
  part.add('metal', cutout(loop, 0.06, detail), { at: [0, 0.3, 1.88], colour: '#e2b13c' });
  for (const side of [-1, 1]) {
    part.add('matte', new CylinderGeometry(0.075, 0.075, 0.068, 14), {
      at: [side * 0.21, 0.3, 1.91],
      turn: [Math.PI / 2, 0, 0],
      colour: '#5a4316',
    });
  }
  return part;
}

const cab = (detail: Detail): Part =>
  cabSeats(shell(detail), { floor: '#c39155', seat: BLUE, padding: '#ffe9a8', bar: RED }, detail);

export default {
  build: (detail) => ({
    car: car(detail),
    cab: cab(detail),
    nose: nose(detail),
    tail: tail(detail),
  }),
  shading: 0.45,
} satisfies ModelSource;
