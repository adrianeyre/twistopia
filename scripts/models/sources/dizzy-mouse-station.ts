import { CylinderGeometry } from 'three';
import { nameboard } from '../kit/boats.ts';
import { CHEDDAR, holed, melt, mouse } from '../kit/cheese.ts';
import type { MouseLook } from '../kit/cheese.ts';
import { EAVES, LEFT, LENGTH, POST_X, RIGHT, TOP, bays, block, platform } from '../kit/coaster.ts';
import type { Form } from '../kit/sculpt.ts';
import { bar, bulb } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob } from '../kit/round.ts';
import { sculpt } from '../kit/sculpt.ts';

/** A larder. The roof is one long wedge of cheese, and the mice have already found it. */
const [RED, GINGHAM, CREAM, STEEL] = ['#e2463f', '#ffe7c2', '#fff1cc', '#aab3bd'];
const [FROM, TO] = [LEFT - 0.35, RIGHT + 0.7];
const LOW = EAVES + 0.12;
const MICE: readonly MouseLook[] = [
  { fur: '#8d98a8', belly: '#e6eaef', scarf: '#2f73c8' },
  { fur: '#b58a62', belly: '#f3e2c8', scarf: RED },
  { fur: '#f1ede6', belly: '#ffffff', scarf: '#3fa35a' },
];

/** The top of the wedge, which is thick over the platform and thin over the track. */
const top = (x: number) => LOW + 0.55 + ((x - FROM) / (TO - FROM)) * 1.35;

const HOLES: readonly (readonly [number, number, number, number])[] = [
  [TO, LOW + 0.95, -2.0, 0.42],
  [TO, LOW + 1.35, -3.6, 0.27],
  [TO, LOW + 0.6, -14.4, 0.4],
  [TO, LOW + 1.4, -13.2, 0.3],
  [TO, LOW + 1.15, -16.4, 0.45],
  [TO, LOW + 0.5, -16.9, 0.2],
  [3.4, top(3.4) + 0.12, -3.2, 0.62],
  [1.2, top(1.2) + 0.15, -5.4, 0.55],
  [3.6, top(3.6) + 0.1, -7.6, 0.45],
  [0.2, top(0.2) + 0.2, -8.6, 0.5],
  [2.4, top(2.4) + 0.12, -10.4, 0.66],
  [0.6, top(0.6) + 0.2, -12.4, 0.5],
  [3.5, top(3.5) + 0.1, -14.2, 0.55],
  [1.6, top(1.6) + 0.14, -15.8, 0.6],
  [0.1, top(0.1) + 0.2, -2.4, 0.5],
  [2.0, top(2.0) + 0.12, -1.0, 0.35],
  [1.8, LOW + 0.9, 0.25, 0.32],
  [3.4, LOW + 0.8, 0.25, 0.42],
  [0.6, LOW + 0.5, 0.25, 0.22],
  [2.2, LOW + 0.7, -LENGTH - 0.25, 0.38],
  [3.7, LOW + 1.1, -LENGTH - 0.25, 0.3],
];

function wedge(part: Part, detail: Detail): void {
  const solid: Form = (x, y, z) => {
    const slope = (y - top(x)) * 0.97;
    const away = Math.max(FROM - x, x - TO, LOW - y, slope, z - 0.25, -LENGTH - 0.25 - z);
    return away;
  };
  const cheese = holed(solid, HOLES);
  const cell = pick(detail, 0.17, 0.32, 0.75);
  part.add(
    'gloss',
    sculpt(
      cheese,
      [FROM - 0.3, LOW - 0.3, -LENGTH - 0.6],
      [TO + 0.3, LOW + 2.4, 0.6],
      cell,
      (x, y, z) => {
        const hole = Math.min(
          ...HOLES.map(([hx, hy, hz, radius]) => Math.hypot(x - hx, y - hy, z - hz) - radius),
        );
        return melt(CHEDDAR.hole, CHEDDAR.inside, hole - 0.09);
      },
    ),
  );
  // Red wax along the thick edge, above and below.
  for (const y of [top(TO) - 0.02, LOW + 0.02]) {
    block(part, 'gloss', [0.2, 0.2, LENGTH + 0.72], [TO, y, -LENGTH / 2], RED, detail);
  }
}

/** A post like a cheese grater: a steel tube full of little teeth. */
function grater(part: Part, x: number, z: number, detail: Detail): void {
  bar(part, 'metal', [x, 0.05, z], [x, LOW + 0.05, z], 0.13, STEEL, detail);
  for (const [y, high] of [
    [0.3, 0.5],
    [LOW - 0.12, 0.24],
  ] as const) {
    bar(part, 'gloss', [x, y - high / 2, z], [x, y + high / 2, z], 0.17, RED, detail);
  }
  if (detail > 0) return;
  for (let row = 0; row < 11; row++) {
    for (let tooth = 0; tooth < 6; tooth++) {
      const angle = ((tooth + (row % 2) / 2) / 6) * Math.PI * 2;
      part.add('metal', blob(2, 6), {
        at: [x + Math.sin(angle) * 0.13, 0.95 + row * 0.25, z + Math.cos(angle) * 0.13],
        size: [0.03, 0.05, 0.03],
        colour: '#e6ebef',
      });
    }
  }
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#c8b48c',
      floor: 'boards',
      deck: '#d6a468',
      skirt: RED,
      skirtMaterial: 'gloss',
      line: '#ffffff',
      step: '#c08f58',
      desk: '#ffb52e',
    },
    detail,
  );
  // Squares of gingham along the outside of the platform.
  for (let index = 0; index < pick(detail, 48, 24, 0); index++) {
    const step = (LENGTH - 0.2) / pick(detail, 48, 24, 1);
    for (const row of [0, 1]) {
      if ((index + row) % 2) continue;
      part.box('gloss', [0.02, 0.36, step], {
        at: [4.485, 0.3 + row * 0.36, -0.1 - (index + 0.5) * step],
        colour: GINGHAM,
      });
    }
  }
  wedge(part, detail);
  for (const z of bays(6)) for (const x of POST_X) grater(part, x, z, detail);
  // Mice look out of the holes.
  for (const [index, [x, z, turn, size, sink]] of (
    [
      [3.4, -3.2, 1.3, 1.15, 0.45],
      [2.4, -10.4, 1.9, 1.25, 0.45],
      [3.5, -14.2, 1.2, 1.1, 0.42],
      [1.2, -5.4, -1.2, 1.0, 0.4],
      [0.6, -12.4, -1.8, 0.95, 0.4],
    ] as const
  ).entries()) {
    if (detail === 2 && index > 2) continue;
    mouse(
      part,
      MICE[index % 3] as MouseLook,
      { at: [x, top(x) - sink, z], turn: [0, turn, 0], size },
      detail === 0 ? 0 : 2,
      index % 2 === 0,
    );
  }
  nameboard(
    part,
    { text: 'DIZZY MOUSE', high: 0.52, board: CREAM, edge: RED, letters: RED, material: 'gloss' },
    [TO + 0.2, LOW + 0.78, -LENGTH / 2],
    Math.PI / 2,
    detail,
  );
  // A skirting board beside the track, with a front door for every mouse.
  block(part, 'gloss', [0.14, 0.72, LENGTH - 0.7], [LEFT, 0.46, -LENGTH / 2], CREAM, detail);
  block(part, 'gloss', [0.2, 0.1, LENGTH - 0.6], [LEFT, 0.86, -LENGTH / 2], CREAM, detail);
  for (let index = 0; index < pick(detail, 9, 9, 5); index++) {
    const z = -1.3 - index * pick(detail, 1.92, 1.92, 3.8);
    for (const side of [-1, 1]) {
      const x = LEFT + side * 0.075;
      part.add('matte', new CylinderGeometry(0.2, 0.2, 0.02, pick(detail, 20, 10, 6)), {
        at: [x, 0.36, z],
        turn: [0, 0, Math.PI / 2],
        colour: '#3a2a20',
      });
      part.box('matte', [0.02, 0.26, 0.4], { at: [x, 0.23, z], colour: '#3a2a20' });
      if (detail < 2) bulb(part, [x + side * 0.03, 0.68, z], 0.045, detail);
    }
  }
  if (detail === 2) return part;
  for (const [index, z] of [-1.4, -2.0, -7.3, -10.9, -16.8].entries()) {
    // Whole cheeses, stacked for later.
    for (let layer = 0; layer < (index === 1 ? 1 : 2 + (index % 2)); layer++) {
      const [y, colour] = [TOP + 0.13 + layer * 0.26, [RED, '#ffb52e', CREAM][(index + layer) % 3]];
      part.add('gloss', new CylinderGeometry(0.33, 0.33, 0.24, pick(detail, 30, 15, 8)), {
        at: [3.93 + Math.sin(index + layer * 2) * 0.03, y, z],
        colour: colour as string,
      });
    }
  }
  mouse(
    part,
    MICE[1] as MouseLook,
    { at: [3.9, TOP + 0.26, -2.0], turn: [0, -1.4, 0], size: 0.7 },
    detail,
    true,
  );
  for (let index = 0; index < 6; index++) {
    // Lamps with shades like little red cheeses.
    const z = -1.7 - index * 2.92;
    bar(part, 'metal', [2.6, EAVES - 0.1, z], [2.6, LOW + 0.05, z], 0.02, STEEL, detail);
    part.add('gloss', new CylinderGeometry(0.1, 0.3, 0.2, 24, 1, false), {
      at: [2.6, EAVES - 0.16, z],
      colour: RED,
    });
    bulb(part, [2.6, EAVES - 0.29, z], 0.12, detail);
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.5,
} satisfies ModelSource;
