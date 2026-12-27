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
  gable,
  lamps,
  platform,
  roof,
  trimEnd,
} from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import { PAINT, bar, lathe, rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [RED, CREAM, BLUE, BRICK, YELLOW] = ['#d63a31', '#fbf1d8', '#2d6fd0', '#c26a4a', '#f7c531'];
const LINE: readonly Flat[] = [
  [LEFT - 0.35, EAVES + 0.08],
  [LEFT + 0.9, EAVES + 0.72],
  [RIGHT - 0.9, EAVES + 0.72],
  [RIGHT + 0.35, EAVES + 0.08],
];

/** A round clock with a face on each side. It always says ten past ten. */
function clock(part: Part, [x, y, z]: Point, radius: number, detail: Detail): void {
  const sides = pick(detail, 32, 18, 9);
  part.add('gloss', new CylinderGeometry(radius * 1.16, radius * 1.16, 0.2, sides), {
    at: [x, y, z],
    turn: [Math.PI / 2, 0, 0],
    colour: RED,
  });
  for (const facing of [-1, 1]) {
    part.add('glow', new CylinderGeometry(radius, radius, 0.02, sides), {
      at: [x, y, z + facing * 0.105],
      turn: [Math.PI / 2, 0, 0],
      colour: '#fff8e2',
    });
    if (detail === 2) continue;
    for (let hour = 0; hour < 12; hour++) {
      const angle = (hour / 12) * Math.PI * 2;
      block(
        part,
        'gloss',
        [0.03, hour % 3 ? 0.06 : 0.11, 0.015],
        [x + Math.sin(angle) * radius * 0.8, y + Math.cos(angle) * radius * 0.8, z + facing * 0.12],
        '#22304a',
        detail,
        [0, 0, -angle],
      );
    }
    for (const [angle, long] of [
      [1.05, 0.68],
      [-1.0, 0.45],
    ] as const) {
      const lean = angle * facing;
      bar(
        part,
        'gloss',
        [x, y, z + facing * 0.13],
        [x + Math.sin(lean) * radius * long, y + Math.cos(lean) * radius * long, z + facing * 0.13],
        0.018,
        '#22304a',
        detail,
      );
    }
  }
}

/** A suitcase with straps and a handle. */
function suitcase(part: Part, [x, y, z]: Point, size: Point, colour: string, detail: Detail): void {
  part.add('gloss', rounded([...size], 0.05, detail), { at: [x, y + size[1] / 2, z], colour });
  if (detail === 2) return;
  for (const shift of [-0.28, 0.28]) {
    block(
      part,
      'gloss',
      [size[0] + 0.02, size[1] + 0.02, 0.05],
      [x, y + size[1] / 2, z + shift * size[2]],
      '#6b4326',
      detail,
    );
  }
  part.add(
    'gold',
    tube(
      [
        [x, y + size[1], z - 0.08],
        [x, y + size[1] + 0.07, z],
        [x, y + size[1], z + 0.08],
      ],
      0.014,
      detail,
    ),
    { colour: PAINT.brass },
  );
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#b9b0a0',
      floor: 'slabs',
      deck: '#dcd3c2',
      skirt: BRICK,
      skirtMaterial: 'matte',
      line: YELLOW,
      step: '#c9bfac',
      desk: BLUE,
    },
    detail,
  );
  for (const z of bays(6)) {
    for (const x of POST_X) {
      const inward = x === LEFT ? 1 : -1;
      part.add(
        'gloss',
        lathe(
          [
            [0.19, 0],
            [0.19, 0.25],
            [0.11, 0.38],
            [0.09, 1.0],
            [0.12, 1.06],
            [0.08, 1.14],
            [0.07, 3.3],
            [0.13, 3.44],
            [0.13, 3.55],
            [0.07, 3.6],
            [0.07, 3.92],
            [0, 3.92],
          ],
          pick(detail, 20, 10, 6),
        ),
        {
          at: [x, 0.08, z],
          colour: (_x, y) => (y < 1.15 ? BLUE : y > 3.4 && y < 3.66 ? YELLOW : RED),
        },
      );
      if (detail === 2) continue;
      // Curled iron brackets.
      for (const [dx, dz] of [
        [inward, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        if (Math.abs(z + dz * 0.6 + LENGTH / 2) > LENGTH / 2) continue;
        const arc: Point[] = [0, 0.33, 0.66, 1].map((share) => {
          const angle = (share * Math.PI) / 2;
          const reach = 0.62 * (1 - Math.cos(angle));
          return [x + dx * reach, EAVES - 0.68 + 0.66 * Math.sin(angle), z + dz * reach];
        });
        part.add('gloss', tube(arc, 0.035, detail), { colour: BLUE });
        part.add('gloss', new SphereGeometry(0.06, 10, 7), {
          at: [x + dx * 0.24, EAVES - 0.14, z + dz * 0.24],
          colour: YELLOW,
        });
      }
    }
    block(part, 'gloss', [RIGHT - LEFT, 0.12, 0.12], [MIDDLE, EAVES + 0.04, z], BLUE, detail);
  }
  roof(
    part,
    { line: LINE, material: 'gloss', colour: RED, stripes: [RED, CREAM], tile: 0.6, rows: 0.1 },
    detail,
  );
  // The pointed edge of boards that every country station has.
  const boards = pick(detail, 90, 45, 0);
  for (let index = 0; index < boards; index++) {
    const shape = polygon([
      [-0.085, 0],
      [0.085, 0],
      [0.085, -0.2],
      [0, -0.32],
      [-0.085, -0.2],
    ]);
    for (const x of [LEFT - 0.36, RIGHT + 0.36]) {
      part.add('gloss', cutout(shape, 0.03, detail), {
        at: [x, EAVES + 0.13, -((index + 0.5) * LENGTH) / boards],
        turn: [0, Math.PI / 2, 0],
        size: [detail === 0 ? 1 : 2, 1, 1],
        colour: index % 2 ? CREAM : BLUE,
      });
    }
  }
  if (detail === 2)
    for (const x of [LEFT - 0.36, RIGHT + 0.36])
      block(part, 'gloss', [0.04, 0.26, LENGTH], [x, EAVES, -LENGTH / 2], CREAM, detail);
  for (const [z, facing] of [
    [0, 1],
    [-LENGTH, -1],
  ] as const) {
    gable(part, LINE, z, 'gloss', CREAM, detail);
    trimEnd(part, LINE, z + facing * 0.09, BLUE, {}, detail);
    clock(part, [MIDDLE, EAVES + 0.86, z + facing * 0.14], 0.42, detail);
    for (const side of [-1, 1]) {
      // A wheel each side of the clock.
      part.add('gloss', new CylinderGeometry(0.24, 0.24, 0.05, pick(detail, 24, 12, 7)), {
        at: [MIDDLE + side * 1.25, EAVES + 0.38, z + facing * 0.08],
        turn: [Math.PI / 2, 0, 0],
        colour: RED,
      });
      part.add('gloss', new CylinderGeometry(0.17, 0.17, 0.07, pick(detail, 24, 12, 7)), {
        at: [MIDDLE + side * 1.25, EAVES + 0.38, z + facing * 0.08],
        turn: [Math.PI / 2, 0, 0],
        colour: YELLOW,
      });
      if (detail < 2)
        part.add('gloss', new SphereGeometry(0.07, 12, 8), {
          at: [MIDDLE + side * 1.25, EAVES + 0.38, z + facing * 0.12],
          colour: BLUE,
        });
    }
  }
  lamps(part, EAVES - 0.55, detail);
  // A brick wall with a picket fence on top, behind the train.
  const rows = pick(detail, 5, 2, 1);
  for (let row = 0; row < rows; row++) {
    const count = pick(detail, 40, 14, 1);
    for (let index = 0; index < count; index++) {
      part.box(
        'matte',
        [0.2, 0.5 / rows - (detail === 0 ? 0.012 : 0), LENGTH / count - (detail === 0 ? 0.015 : 0)],
        {
          at: [
            LEFT,
            0.12 + ((row + 0.5) * 0.5) / rows,
            -((index + (row % 2 ? 0.7 : 0.5)) * (LENGTH - 0.2)) / count,
          ],
          colour: BRICK,
          vary: 0.14,
        },
      );
    }
  }
  const pickets = pick(detail, 70, 34, 0);
  for (let index = 0; index < pickets; index++) {
    part.add(
      'gloss',
      cutout(
        polygon([
          [-0.06, 0],
          [0.06, 0],
          [0.06, 0.5],
          [0, 0.6],
          [-0.06, 0.5],
        ]),
        0.03,
        detail,
      ),
      {
        at: [LEFT, 0.62, -((index + 0.5) * LENGTH) / pickets],
        turn: [0, Math.PI / 2, 0],
        colour: CREAM,
      },
    );
  }
  for (const y of [0.75, 1.05])
    bar(part, 'gloss', [LEFT, y, 0], [LEFT, y, -LENGTH], 0.025, CREAM, detail);
  // Luggage, waiting for its owners.
  suitcase(part, [3.85, TOP, -1.2], [0.42, 0.36, 0.75], '#a5683a', detail);
  suitcase(part, [3.85, TOP + 0.36, -1.15], [0.36, 0.26, 0.58], BLUE, detail);
  suitcase(part, [3.9, TOP, -7.3], [0.4, 0.42, 0.7], RED, detail);
  suitcase(part, [3.85, TOP, -10.9], [0.42, 0.34, 0.8], '#7f9a4a', detail);
  suitcase(part, [3.85, TOP + 0.34, -10.95], [0.34, 0.24, 0.5], YELLOW, detail);
  if (detail < 2) {
    part.add('gloss', new CylinderGeometry(0.22, 0.22, 0.24, 24), {
      at: [3.85, TOP + 0.74, -1.15],
      colour: PAINT.white,
    });
    part.add('gloss', new CylinderGeometry(0.23, 0.23, 0.05, 24), {
      at: [3.85, TOP + 0.84, -1.15],
      colour: PAINT.pink,
    });
    // A bench with curled iron ends.
    for (let slat = 0; slat < 4; slat++)
      block(
        part,
        'wood',
        [0.09, 0.04, 1.4],
        [3.72 + slat * 0.11, TOP + 0.45, -16.4],
        '#b4783f',
        detail,
      );
    for (let slat = 0; slat < 3; slat++)
      block(
        part,
        'wood',
        [0.04, 0.09, 1.4],
        [4.16, TOP + 0.6 + slat * 0.13, -16.4],
        '#b4783f',
        detail,
      );
    for (const z of [-15.85, -16.95]) {
      part.add(
        'gloss',
        tube(
          [
            [3.7, TOP, z],
            [3.72, TOP + 0.4, z],
            [4.12, TOP + 0.42, z],
            [4.18, TOP + 0.95, z],
          ],
          0.03,
          detail,
        ),
        { colour: BLUE },
      );
      part.add(
        'gloss',
        tube(
          [
            [4.12, TOP + 0.42, z],
            [4.2, TOP, z],
          ],
          0.03,
          detail,
        ),
        { colour: BLUE },
      );
    }
  }
  // Signals stand at the far end, one arm up and one down.
  const [x, z] = [LEFT, -LENGTH + 0.05];
  bar(part, 'gloss', [x, EAVES, z], [x, EAVES + 1.65, z], 0.05, PAINT.white, detail);
  for (const [y, lean, colour] of [
    [EAVES + 1.45, 0.55, RED],
    [EAVES + 1.05, 0, YELLOW],
  ] as const) {
    part.add('gloss', rounded([0.8, 0.14, 0.04], 0.015, detail), {
      at: [x - Math.cos(lean) * 0.42, y + Math.sin(lean) * 0.42, z - 0.06],
      turn: [0, 0, -lean],
      colour,
    });
    if (detail < 2)
      part.add('glow', new SphereGeometry(0.06, 12, 8), {
        at: [x + 0.1, y, z - 0.06],
        colour: lean ? '#46e07a' : YELLOW,
      });
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.55,
} satisfies ModelSource;
