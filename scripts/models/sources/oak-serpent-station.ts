import {
  EAVES,
  LEFT,
  LENGTH,
  MIDDLE,
  POST_X,
  RIGHT,
  TOP,
  bays,
  lamps,
  platform,
  roof,
} from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { ENDS, backWall, globe } from '../kit/coasters.ts';
import { PAINT, lathe, tube } from '../kit/fairground.ts';
import { bush, fern } from '../kit/landscape.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump, sweep } from '../kit/plants.ts';
import { blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';

const [BARK, DARK, MOSS, GREEN, GOLD] = ['#7a5a3a', '#5c422a', '#6f8f45', '#3f7a3d', '#d9a441'];
/** A low round roof, like the back of a fallen tree. */
const LINE: readonly Flat[] = Array.from({ length: 8 }, (_, index): Flat => {
  const share = index / 7;
  return [
    LEFT - 0.4 + share * (RIGHT - LEFT + 0.8),
    EAVES - 0.02 + Math.sin(share * Math.PI) ** 0.75 * 0.95,
  ];
});
const roofAt = (x: number): number => {
  const share = Math.min(1, Math.max(0, (x - LEFT + 0.4) / (RIGHT - LEFT + 0.8)));
  return EAVES - 0.02 + Math.sin(share * Math.PI) ** 0.75 * 0.95;
};

/** An acorn as big as a barrel. */
function acorn(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  const sides = pick(detail, 20, 12, 7);
  part.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [0.09, 0.03],
        [0.27, 0.24],
        [0.33, 0.5],
        [0.3, 0.66],
        [0, 0.68],
      ],
      sides,
    ),
    { at: [x, y, z], size, colour: '#b07a35' },
  );
  part.add(
    'wood',
    lathe(
      [
        [0, 0.6],
        [0.38, 0.58],
        [0.4, 0.7],
        [0.28, 0.86],
        [0.06, 0.94],
        [0.05, 1.1],
        [0, 1.1],
      ],
      sides,
    ),
    { at: [x, y, z], size, colour: DARK },
  );
}

/** A carved serpent lies along the ridge, wound from side to side, and looks out over the front. */
function serpent(part: Part, detail: Detail): void {
  const path: Point[] = Array.from({ length: 25 }, (_, index): Point => {
    const share = index / 24;
    const x = MIDDLE + Math.sin(share * Math.PI * 5) * (0.8 - share * 0.3);
    return [x, roofAt(x) + 0.2 - share * 0.1, -0.7 - share * (LENGTH - 1.4)];
  });
  const paint = (x: number, _y: number, z: number): string => {
    const mark = Math.sin(z * 5.5) * Math.cos(x * 4);
    return mark > 0.55 ? GOLD : mark < -0.5 ? '#2c5930' : GREEN;
  };
  part.add(
    'gloss',
    sweep({
      path,
      rows: pick(detail, 190, 80, 30),
      sides: pick(detail, 14, 8, 5),
      radius: (along) => 0.31 * (1 - along ** 3) + 0.05,
    }),
    { colour: paint },
  );
  part.add(
    'gloss',
    sculpt(
      blend(
        0.16,
        limb([0, 5.02, -0.75], [0, 5.42, -0.1], 0.3, 0.3),
        egg([0, 5.5, 0.22], [0.42, 0.29, 0.44]),
        egg([0, 5.38, 0.62], [0.28, 0.19, 0.34]),
        mirrored(egg([0.26, 5.7, 0.2], [0.13, 0.11, 0.18])),
      ),
      [-0.6, 4.6, -1.15],
      [0.6, 5.95, 1.1],
      pick(detail, 0.045, 0.09, 0.19),
      (x, y, z) => (y < 5.34 && z > 0 ? '#d9b46a' : paint(x * 2, y, z * 2)),
    ),
    { at: [MIDDLE, 0, 0] },
  );
  for (const side of [-1, 1]) {
    part.add('bulb', globe(detail, 14), {
      at: [MIDDLE + side * 0.3, 5.72, 0.32],
      size: [0.09, 0.1, 0.09],
      colour: '#ffd66b',
    });
    if (detail === 2) continue;
    part.add(
      'gloss',
      tube(
        [
          [MIDDLE, 5.3, 0.86],
          [MIDDLE, 5.24, 1.1],
          [MIDDLE + side * 0.1, 5.24, 1.28],
        ],
        0.024,
        detail,
      ),
      { colour: '#d2323a' },
    );
  }
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#7f8f56',
      floor: 'boards',
      deck: '#a98258',
      skirt: DARK,
      line: GOLD,
      step: '#8a6640',
      desk: GREEN,
    },
    detail,
  );
  backWall(
    part,
    { material: 'wood', colours: [BARK, DARK, '#8a6844'], boards: 44, cap: MOSS },
    detail,
  );
  // Young oaks hold up the roof. Each one forks near the top.
  for (const z of bays(5)) {
    for (const x of POST_X) {
      const inward = x === LEFT ? 1 : -1;
      const trunk = (path: readonly Point[], radius: number) =>
        part.add(
          'wood',
          sweep({
            path,
            rows: pick(detail, 12, 6, 2),
            sides: pick(detail, 10, 7, 4),
            radius: (along, side) =>
              radius * (1.25 - along * 0.45) * (1 + 0.1 * Math.sin(side * 2)),
          }),
          { colour: BARK, vary: 0.08 },
        );
      trunk(
        [
          [x, 0.05, z],
          [x - inward * 0.05, 1.5, z + 0.04],
          [x, 2.8, z],
          [x + inward * 0.02, EAVES + 0.05, z],
        ],
        0.14,
      );
      if (detail === 2) continue;
      for (const reach of [-0.7, 0.7]) {
        trunk(
          [
            [x, 2.7, z],
            [x + inward * 0.1, 3.3, z + reach * 0.5],
            [x + inward * 0.3, EAVES + 0.08, z + reach],
          ],
          0.07,
        );
      }
      trunk(
        [
          [x, 2.9, z],
          [x + inward * 0.4, 3.75, z],
          [x + inward * 1.0, EAVES + 0.35, z],
        ],
        0.08,
      );
    }
    part.add(
      'wood',
      tube(
        [
          [LEFT, EAVES + 0.06, z],
          [MIDDLE, EAVES + 0.66, z],
          [RIGHT, EAVES + 0.06, z],
        ],
        0.09,
        detail,
      ),
      {
        colour: BARK,
      },
    );
  }
  roof(
    part,
    { line: LINE, material: 'wood', colour: MOSS, tile: 0.5, rows: 2.1, vary: 0.24 },
    detail,
  );
  for (const [z, facing] of ENDS) {
    part.add(
      'wood',
      tube(
        LINE.map(([x, y]): Point => [x, y + 0.02, z + facing * 0.1]),
        0.12,
        detail,
      ),
      { colour: BARK },
    );
    // A garland of leaves, acorns and lights over each end.
    const count = pick(detail, 26, 14, 7);
    for (let index = 0; index < count; index++) {
      const x = LEFT - 0.3 + (index / (count - 1)) * (RIGHT - LEFT + 0.6);
      const y = roofAt(x) + (index % 2 ? 0.1 : -0.08);
      if (index % 5 === 2 && detail < 2) {
        part.add('bulb', globe(detail, 10), {
          at: [x, y - 0.1, z + facing * 0.24],
          size: 0.075,
          colour: PAINT.bulb,
        });
      }
      part.add(
        'leaf',
        clump([0.25, 0.18, 0.17], pick(detail, 9, 6, 4), pick(detail, 6, 4, 3), 0.28),
        {
          at: [x, y, z + facing * 0.14],
          turn: [0, 0, index * 1.3],
          colour: ['#5f9440', '#7da84a', '#c99a3a', '#4b7f38'][index % 4] ?? MOSS,
          vary: 0.1,
        },
      );
    }
  }
  serpent(part, detail);
  lamps(part, EAVES - 0.4, detail);
  for (const [z, size] of [
    [-0.9, 1],
    [-1.65, 0.7],
    [-7.2, 0.9],
    [-16.9, 1],
  ] as const) {
    acorn(part, [3.85, TOP, z], size, detail);
  }
  if (detail < 2) {
    for (const z of [-2.4, -10.9, -16.1]) fern(part, [3.95, TOP, z], 0.55, detail);
    for (let index = 0; index < 9; index++) {
      bush(
        part,
        [LEFT - 0.02, 1.02 + (index % 3) * 0.05, -1 - index * 2],
        0.24 + (index % 2) * 0.06,
        detail,
        ['#5f9440', '#7da84a', '#4b7f38'],
      );
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.6,
} satisfies ModelSource;
