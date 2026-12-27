import { block, runningGear } from '../kit/coaster.ts';
import type { CarLook } from '../kit/coaster.ts';
import { drum, dynamite, hoop, spark, wire } from '../kit/coasters.ts';
import { lathe, rounded } from '../kit/fairground.ts';
import { lettering } from '../kit/letters.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [PINE, OAK, RED, CREAM, IRON] = ['#c99a5f', '#8a5f38', '#b92f27', '#f6e3b8', '#4a4440'];
const LOOK: CarLook = {
  style: 'mine',
  frame: '#3a2c22',
  wheel: RED,
  seat: '#5a3823',
  padding: '#9a4a2c',
  bar: '#d9a441',
  holds: 'lap',
  floor: 0.62,
};

/** A packing crate on wheels. A belt of dynamite runs along the bottom of each side. */
function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  for (const side of [-1, 1]) {
    for (const [y, shade] of [
      [0.31, PINE],
      [0.55, '#bd8c52'],
      [0.79, PINE],
    ] as const) {
      block(part, 'wood', [0.07, 0.225, 2.42], [side * 0.72, y, 0], shade, detail);
    }
    block(part, 'wood', [0.13, 0.06, 2.5], [side * 0.73, 0.93, 0], OAK, detail);
    for (const z of [-1.14, 1.14]) {
      block(part, 'wood', [0.06, 0.76, 0.18], [side * 0.775, 0.55, z], OAK, detail);
    }
    const sticks = pick(detail, 13, 13, 0);
    for (let stick = 0; stick < sticks; stick++) {
      const z = -0.93 + (stick / (sticks - 1)) * 1.86;
      if (Math.abs(z) < 0.45) continue;
      part.add(
        'gloss',
        lathe(
          [
            [0, 0],
            [0.062, 0],
            [0.066, 0.02],
            [0.066, 0.42],
            [0.055, 0.45],
            [0, 0.45],
          ],
          pick(detail, 12, 6, 4),
        ),
        { at: [side * 0.815, 0.26, z], colour: RED },
      );
      if (detail === 0) {
        part.add(
          'cloth',
          wire(
            [
              [side * 0.815, 0.71, z],
              [side * 0.82, 0.77, z + 0.02],
              [side * 0.81, 0.82, z + 0.05],
            ],
            0.011,
            detail,
          ),
          { colour: IRON },
        );
      }
    }
    if (detail === 2) {
      part.box('gloss', [0.08, 0.42, 1.9], { at: [side * 0.79, 0.46, 0], colour: RED });
      continue;
    }
    for (const reach of [-1, 1]) {
      block(
        part,
        'cloth',
        [0.155, 0.075, 0.62],
        [side * 0.815, 0.47, reach * 0.74],
        '#7a4a2c',
        detail,
      );
    }
    block(part, 'gloss', [0.07, 0.5, 0.86], [side * 0.79, 0.53, 0], CREAM, detail);
    block(part, 'gloss', [0.03, 0.43, 0.79], [side * 0.825, 0.53, 0], RED, detail);
    part.join(
      lettering(
        'TNT',
        { high: 0.27, deep: 0.03, stroke: 0.2, colour: CREAM, material: 'gloss' },
        detail,
      ),
      {
        at: [side * 0.84, 0.395, 0],
        turn: [0, (side * Math.PI) / 2, 0],
      },
    );
    for (const [y, z] of [
      [0.24, -1.14],
      [0.86, -1.14],
      [0.24, 1.14],
      [0.86, 1.14],
    ] as const) {
      block(part, 'metal', [0.03, 0.07, 0.07], [side * 0.81, y, z], IRON, detail);
    }
  }
  for (const z of [-1.2, 1.2]) {
    for (const y of [0.31, 0.55, 0.79]) {
      block(part, 'wood', [1.42, 0.225, 0.07], [0, y, z], y === 0.55 ? '#bd8c52' : PINE, detail);
    }
    block(part, 'wood', [1.5, 0.06, 0.12], [0, 0.93, z], OAK, detail);
  }
  return part;
}

/** One big bundle, with its fuse already lit. */
function nose(detail: Detail): Part {
  const part = new Part();
  part.add('wood', rounded([1.24, 0.12, 0.7], 0.03, detail), { at: [0, 0.2, -1.55], colour: OAK });
  for (const side of [-1, 1]) {
    part.add('wood', rounded([0.12, 0.34, 0.66], 0.03, detail), {
      at: [side * 0.56, 0.36, -1.54],
      colour: PINE,
    });
  }
  dynamite(
    part,
    { at: [0, 0.68, -1.27], turn: [-Math.PI / 2, 0, 0] },
    { sticks: 7, radius: 0.165, tall: 0.92 },
    detail,
  );
  // The fuses join in one, which curls up at the front.
  part.add(
    'cloth',
    wire(
      [
        [0, 0.68, -2.2],
        [0, 0.7, -2.38],
        [0.06, 0.84, -2.46],
        [0.13, 1.0, -2.36],
        [0.06, 1.14, -2.24],
        [-0.06, 1.22, -2.28],
      ],
      0.032,
      detail,
    ),
    { colour: '#4a3c30' },
  );
  spark(part, [-0.08, 1.25, -2.3], 0.2, detail);
  return part;
}

/** A keg of powder, tied on behind. */
function tail(detail: Detail): Part {
  const part = new Part();
  part.add('wood', rounded([1.1, 0.12, 0.8], 0.03, detail), { at: [0, 0.2, 1.6], colour: OAK });
  part.add(
    'wood',
    lathe(
      [
        [0, 0],
        [0.33, 0],
        [0.4, 0.2],
        [0.42, 0.37],
        [0.4, 0.54],
        [0.33, 0.74],
        [0, 0.72],
      ],
      pick(detail, 24, 12, 6),
    ),
    { at: [0, 0.68, 1.27], turn: [Math.PI / 2, 0, 0], colour: '#a87342', vary: 0.1 },
  );
  if (detail === 2) return part;
  for (const [z, radius] of [
    [1.36, 0.372],
    [1.5, 0.412],
    [1.78, 0.412],
    [1.92, 0.372],
  ] as const) {
    part.add('metal', hoop(radius, 0.022, detail, 30), { at: [0, 0.68, z], colour: IRON });
  }
  drum(part, 'gloss', [0, 0.68, 2.0], 0.25, 0.03, RED, detail);
  part.join(
    lettering(
      'TNT',
      { high: 0.17, deep: 0.03, stroke: 0.2, colour: CREAM, material: 'gloss' },
      detail,
    ),
    {
      at: [0, 0.6, 2.01],
    },
  );
  for (const side of [-1, 1]) {
    block(part, 'wood', [0.12, 0.2, 0.7], [side * 0.36, 0.33, 1.62], PINE, detail);
    part.add('bulb', hoop(0.05, 0.04, detail, 12), {
      at: [side * 0.48, 0.42, 1.99],
      colour: '#ff6a4a',
    });
  }
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.55,
} satisfies ModelSource;
