import { CylinderGeometry, TorusGeometry } from 'three';
import type { Flat, Point } from '../kit/coaster.ts';
import { bar, lathe, rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob } from '../kit/round.ts';
import { SEAT, cabSeats, chassis, lining, wall } from '../kit/spinners-coaster.ts';

/** A satellite wrapped in gold foil, with solar panels held high over the riders. */
const [FOIL, DEEP, WHITE, VIOLET, NIGHT, CYAN, PINK] = [
  '#f0b83c',
  '#c98a1e',
  '#eef2fb',
  '#8a63ea',
  '#23265c',
  '#8fdcff',
  '#ff7ad0',
];
const HULL: readonly Flat[] = [
  [0.7, 0.175],
  [1.04, 0.18],
  [1.09, 0.26],
  [1.11, 0.42],
  [1.11, 0.68],
  [1.06, 0.84],
  [1.06, 0.9],
];

function car(detail: Detail): Part {
  const part = new Part();
  chassis(part, { frame: NIGHT, wheel: PINK, trim: VIOLET }, detail);
  part.add('metal', new CylinderGeometry(1.06, 0.9, 0.07, pick(detail, 48, 24, 12)), {
    at: [0, 0.1, 0],
    colour: '#474d86',
  });
  part.add('glow', new TorusGeometry(1.06, 0.03, 6, pick(detail, 56, 28, 12)), {
    at: [0, 0.13, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: CYAN,
  });
  return part;
}

function shell(detail: Detail): Part {
  const part = new Part();
  // Crinkled foil: every little square catches the light in its own way.
  const [around, up] = [pick(detail, 48, 24, 16), pick(detail, 18, 9, 6)];
  wall(
    part,
    HULL,
    [around, up],
    (round, high) => {
      if (high > 0.86) return WHITE;
      if (high > 0.7) return NIGHT;
      const [column, row] = [Math.floor(round * around), Math.floor(high * up)];
      return (column * 7 + row * 5 + ((column * row) % 3)) % 4 < 2 ? FOIL : DEEP;
    },
    { material: 'gold' },
  );
  lining(part, HULL, '#3a3f80', { colour: WHITE, thick: 0.045, material: 'gloss' }, detail);
  if (detail < 2) {
    // Round windows with a light behind them.
    for (let index = 0; index < 12; index++) {
      const angle = ((index + 0.5) / 12) * Math.PI * 2;
      const at: Point = [Math.sin(angle) * 1.095, 0.72, Math.cos(angle) * 1.095];
      part.add('glow', blob(detail, 12), {
        at,
        turn: [0, angle, 0],
        size: [0.06, 0.06, 0.02],
        colour: index % 2 ? CYAN : PINK,
      });
    }
  }
  // Four small engines.
  for (let index = 0; index < 4; index++) {
    const angle = ((index + 0.5) / 4) * Math.PI * 2;
    const engine = new Part();
    engine.add(
      'metal',
      lathe(
        [
          [0.03, 0],
          [0.05, 0.05],
          [0.11, 0.16],
          [0.09, 0.16],
          [0.03, 0.06],
        ],
        pick(detail, 16, 9, 5),
      ),
      { turn: [Math.PI / 2, 0, 0], colour: '#aeb8d8' },
    );
    part.join(engine, {
      at: [Math.sin(angle) * 0.98, 0.5, Math.cos(angle) * 0.98],
      turn: [0, angle, 0],
    });
  }
  // The mast carries a dish and two panels, well above everybody's heads.
  bar(part, 'metal', [0, SEAT, 0], [0, 2.32, 0], 0.05, WHITE, detail);
  bar(part, 'metal', [-1.35, 2.2, 0], [1.35, 2.2, 0], 0.03, WHITE, detail);
  for (const side of [-1, 1]) {
    part.add('metal', rounded([0.92, 0.03, 0.62], 0.012, detail), {
      at: [side * 0.86, 2.2, 0],
      turn: [0.35, 0, 0],
      colour: '#dfe6f7',
    });
    for (let cell = 0; cell < (detail === 2 ? 1 : 8); cell++) {
      const [column, row] = [cell % 4, Math.floor(cell / 4)];
      const size: Point = detail === 2 ? [0.84, 0.05, 0.54] : [0.19, 0.045, 0.25];
      const [x, z] = detail === 2 ? [0, 0] : [(column - 1.5) * 0.215, (row - 0.5) * 0.28];
      part.add('mirror', rounded(size, 0.008, detail), {
        at: [side * 0.86 + x, 2.2 - Math.sin(0.35) * z, Math.cos(0.35) * z],
        turn: [0.35, 0, 0],
        colour: '#3f63c9',
      });
    }
  }
  const dish = new Part();
  dish.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [0.16, 0.03],
        [0.3, 0.13],
        [0.28, 0.14],
        [0.15, 0.05],
        [0, 0.02],
      ],
      pick(detail, 28, 14, 8),
    ),
    { colour: WHITE },
  );
  bar(dish, 'metal', [0, 0, 0], [0, 0.22, 0], 0.012, '#aeb8d8', detail);
  dish.add('glow', blob(detail, 12), { at: [0, 0.23, 0], size: 0.04, colour: PINK });
  part.join(dish, { at: [0, 2.34, 0], turn: [-0.6, 0, 0.15] });
  return part;
}

/** A probe with an antenna, which finds the way. */
function nose(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 28, 14, 8);
  part.add(
    'gloss',
    lathe(
      [
        [0.34, 0],
        [0.33, 0.2],
        [0.24, 0.5],
        [0.1, 0.7],
        [0, 0.74],
      ],
      sides,
    ),
    { at: [0, 0.32, -1.5], turn: [-Math.PI / 2, 0, 0], colour: WHITE },
  );
  part.add('glow', new TorusGeometry(0.335, 0.03, 6, sides), {
    at: [0, 0.32, -1.62],
    colour: CYAN,
  });
  part.add('gold', new TorusGeometry(0.25, 0.025, 6, sides), {
    at: [0, 0.32, -1.98],
    colour: FOIL,
  });
  bar(part, 'metal', [0, 0.32, -2.2], [0, 0.32, -2.55], 0.018, '#aeb8d8', detail);
  part.add('glow', blob(detail, 12), { at: [0, 0.32, -2.57], size: 0.05, colour: PINK });
  for (const side of [-1, 1]) {
    part.add(
      'gloss',
      tube(
        [
          [side * 0.3, 0.3, -1.6],
          [side * 0.52, 0.24, -1.75],
          [side * 0.55, 0.24, -2.05],
        ],
        0.045,
        detail,
      ),
      { colour: VIOLET },
    );
    part.add('bulb', blob(detail, 12), {
      at: [side * 0.55, 0.24, -2.08],
      size: 0.07,
      colour: '#e6f6ff',
    });
  }
  return part;
}

const cab = (detail: Detail): Part =>
  cabSeats(
    shell(detail),
    { floor: '#2c2f73', seat: VIOLET, padding: '#d8ccff', bar: PINK },
    detail,
  );

export default {
  build: (detail) => ({ car: car(detail), cab: cab(detail), nose: nose(detail) }),
  shading: 0.4,
} satisfies ModelSource;
