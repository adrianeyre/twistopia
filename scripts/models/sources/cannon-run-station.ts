import { CylinderGeometry, SphereGeometry } from 'three';
import {
  EAVES,
  LEFT,
  LENGTH,
  MIDDLE,
  POST_X,
  RIGHT,
  TOP,
  bays,
  block,
  lamps,
  platform,
} from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { PAINT, bar, beam, bulb, flag, lathe, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [STONE, PALE, DARK, BRASS, MAROON] = ['#a59d8d', '#b9b1a0', '#7b7568', '#c9963f', '#74261f'];

/** A pile of cannonballs, four sides to a point. */
function shot(part: Part, [x, y, z]: Point, detail: Detail): void {
  const radius = 0.13;
  for (let layer = 0; layer < 3; layer++) {
    const across = 3 - layer;
    for (let index = 0; index < across * across; index++) {
      part.add(
        'metal',
        new SphereGeometry(radius, pick(detail, 16, 9, 5), pick(detail, 11, 7, 4)),
        {
          at: [
            x + ((index % across) - (across - 1) / 2) * radius * 2,
            y + radius + layer * radius * 1.42,
            z + (Math.floor(index / across) - (across - 1) / 2) * radius * 2,
          ],
          colour: '#33363c',
        },
      );
    }
  }
}

/** Courses of stone blocks from one point to another along Z. */
function wall(
  part: Part,
  x: number,
  from: number,
  to: number,
  low: number,
  high: number,
  detail: Detail,
): void {
  const rows = pick(
    detail,
    Math.max(1, Math.round((high - low) / 0.3)),
    Math.max(1, Math.round((high - low) / 0.6)),
    1,
  );
  const long = Math.abs(to - from);
  const across = pick(detail, Math.round(long / 0.62), Math.round(long / 1.3), 1);
  for (let row = 0; row < rows; row++) {
    for (let index = 0; index < across; index++) {
      const shift = detail === 0 && row % 2 ? 0.5 : 0;
      const share = Math.min(1, (index + 0.5 + shift) / across);
      part.box(
        'matte',
        [
          0.34 + ((index * 3 + row * 5) % 3) * 0.02,
          (high - low) / rows - (detail === 0 ? 0.015 : 0),
          long / across - (detail === 0 ? 0.018 : 0),
        ],
        {
          at: [x, low + ((row + 0.5) * (high - low)) / rows, from + (to - from) * share],
          colour: (index + row) % 3 ? STONE : PALE,
          vary: 0.12,
        },
      );
    }
  }
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: DARK,
      floor: 'slabs',
      deck: '#c0b8a6',
      skirt: STONE,
      skirtMaterial: 'matte',
      line: MAROON,
      step: PALE,
      desk: MAROON,
    },
    detail,
  );
  for (const z of bays(4)) {
    for (const x of POST_X) {
      block(part, 'matte', [0.42, EAVES, 0.42], [x, EAVES / 2, z], STONE, detail);
      if (detail === 2) continue;
      for (const [y, size] of [
        [0.25, 0.56],
        [EAVES - 0.3, 0.52],
        [EAVES - 0.16, 0.62],
      ] as const) {
        block(part, 'matte', [size, 0.16, size], [x, y, z], PALE, detail);
      }
    }
    beam(part, [LEFT, EAVES - 0.02, z], [RIGHT, EAVES - 0.02, z], 0.26, '#6f4a2c');
  }
  // The deck of the fort, with battlements all the way round.
  part.box(
    'wood',
    [RIGHT - LEFT + 0.2, 0.16, LENGTH + 0.1],
    { at: [MIDDLE, EAVES + 0.14, -LENGTH / 2], colour: '#7d5836' },
    1.5,
  );
  for (const x of [LEFT - 0.12, RIGHT + 0.02]) {
    wall(part, x, 0.1, -LENGTH - 0.1, EAVES + 0.1, EAVES + 0.52, detail);
    const teeth = 14;
    for (let tooth = 0; tooth < teeth; tooth++) {
      const z = -0.5 - (tooth * (LENGTH - 1)) / (teeth - 1);
      block(
        part,
        'matte',
        [0.38, 0.42, 0.68],
        [x, EAVES + 0.72, z],
        tooth % 2 ? STONE : PALE,
        detail,
      );
      if (detail < 2) block(part, 'matte', [0.46, 0.07, 0.76], [x, EAVES + 0.95, z], PALE, detail);
      if (detail < 2 && tooth < teeth - 1) bulb(part, [x, EAVES + 0.6, z - 0.65], 0.05, detail);
    }
  }
  for (const z of [0.1, -LENGTH - 0.1]) {
    const side = new Part();
    wall(side, 0, 0, RIGHT - LEFT, EAVES + 0.1, EAVES + 0.52, detail);
    part.join(side, { at: [LEFT, 0, z], turn: [0, Math.PI / 2, 0] });
    for (let tooth = 0; tooth < 5; tooth++) {
      const x = LEFT + 0.6 + tooth * 1.16;
      block(
        part,
        'matte',
        [0.68, 0.42, 0.38],
        [x, EAVES + 0.72, z],
        tooth % 2 ? PALE : STONE,
        detail,
      );
      if (detail < 2) block(part, 'matte', [0.76, 0.07, 0.46], [x, EAVES + 0.95, z], PALE, detail);
    }
  }
  // Four small guns look out over the walls.
  for (const [x, z, turn] of [
    [LEFT, -4.8, 0],
    [LEFT, -13.2, 0],
    [RIGHT - 0.1, -9, Math.PI],
    [MIDDLE, -0.2, Math.PI / 2],
  ] as const) {
    const gun = new Part();
    gun.add(
      'gold',
      lathe(
        [
          [0, 0],
          [0.13, 0.02],
          [0.16, 0.1],
          [0.12, 0.3],
          [0.1, 0.85],
          [0.14, 0.95],
          [0.14, 1.0],
          [0.08, 1.0],
          [0.07, 0.8],
          [0, 0.8],
        ],
        pick(detail, 24, 12, 7),
      ),
      {
        at: [0.55, 0.36, 0],
        turn: [0, 0, Math.PI / 2 - 0.12],
        colour: BRASS,
      },
    );
    gun.add('wood', rounded([0.7, 0.2, 0.34], 0.04, detail), {
      at: [0.3, 0.14, 0],
      colour: MAROON,
    });
    for (const side of [-1, 1]) {
      gun.add('wood', new CylinderGeometry(0.12, 0.12, 0.07, pick(detail, 18, 10, 6)), {
        at: [0.1, 0.12, side * 0.2],
        turn: [Math.PI / 2, 0, 0],
        colour: '#5b3a20',
      });
      gun.add('wood', new CylinderGeometry(0.12, 0.12, 0.07, pick(detail, 18, 10, 6)), {
        at: [0.52, 0.12, side * 0.2],
        turn: [Math.PI / 2, 0, 0],
        colour: '#5b3a20',
      });
    }
    part.join(gun, { at: [x, EAVES + 0.24, z], turn: [0, turn, 0] });
  }
  wall(part, LEFT, -0.4, -LENGTH + 0.4, 0.1, 1.15, detail);
  lamps(part, EAVES - 0.55, detail, 5);
  shot(part, [3.85, TOP, -1.2], detail);
  shot(part, [3.85, TOP, -7.2], detail);
  shot(part, [3.85, TOP, -16.8], detail);
  if (detail < 2) {
    for (const z of [-10.7, -11.4]) {
      // Powder kegs. They are only for show.
      part.add(
        'wood',
        lathe(
          [
            [0, 0],
            [0.2, 0],
            [0.26, 0.28],
            [0.2, 0.56],
            [0, 0.56],
          ],
          18,
        ),
        { at: [3.95, TOP, z], colour: '#8a5a33' },
      );
      for (const y of [0.12, 0.44]) {
        part.add('metal', new CylinderGeometry(0.245, 0.245, 0.05, 18), {
          at: [3.95, TOP + y, z],
          colour: PAINT.iron,
        });
      }
    }
    for (const z of [-3.1, -5.9, -12.1, -14.9]) {
      // Long banners hang between the posts.
      part.add('cloth', rounded([0.02, 0.95, 0.62], 0.008, detail), {
        at: [LEFT + 0.1, EAVES - 0.7, z],
        colour: MAROON,
      });
      part.add('gold', new SphereGeometry(0.13, 14, 9), {
        at: [LEFT + 0.12, EAVES - 0.66, z],
        size: [0.2, 1, 1],
        colour: BRASS,
      });
      bar(
        part,
        'gold',
        [LEFT + 0.1, EAVES - 0.2, z - 0.4],
        [LEFT + 0.1, EAVES - 0.2, z + 0.4],
        0.025,
        BRASS,
        detail,
      );
    }
  }
  flag(part, [LEFT, EAVES + 0.9, 0.05], 1.3, MAROON, detail);
  flag(part, [RIGHT, EAVES + 0.9, 0.05], 1.3, BRASS, detail);
  flag(part, [LEFT, EAVES + 0.9, -LENGTH - 0.05], 1.3, BRASS, detail);
  flag(part, [RIGHT, EAVES + 0.9, -LENGTH - 0.05], 1.3, MAROON, detail);
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.6,
} satisfies ModelSource;
