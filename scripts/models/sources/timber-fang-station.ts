import { ConeGeometry } from 'three';
import {
  PAINT,
  archway,
  bar,
  barrel,
  beam,
  bulb,
  finial,
  flag,
  lantern,
  planks,
  railings,
  rounded,
} from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

type Point = [number, number, number];

const LENGTH = 18;
/** The platform is level with the floor of the train. */
const TOP = 1.25;
const EAVES = 3.95;
const RIDGE = 5.3;
const [LEFT, RIGHT] = [-1.42, 4.42];
const MIDDLE = (LEFT + RIGHT) / 2;

/** Track runs along -Z from the origin, with the platform on its right. */
function station(detail: Detail): Part {
  const part = new Part();
  part.box(
    'matte',
    [6, 0.14, LENGTH],
    { at: [1.5, 0.05, -LENGTH / 2], colour: PAINT.concrete },
    1.5,
  );

  // The platform, with steps up at the entrance and down at the exit.
  const doors = [-4.5, -13.5];
  planks(part, [2.2, TOP, -LENGTH / 2], [2.0, LENGTH - 0.1], PAINT.pine, detail);
  const runs: [number, number][] = [
    [-0.05, (doors[0] as number) + 0.85],
    [(doors[0] as number) - 0.85, (doors[1] as number) + 0.85],
    [(doors[1] as number) - 0.85, -LENGTH + 0.05],
  ];
  for (const [from, to] of runs) {
    planks(part, [3.8, TOP, (from + to) / 2], [1.2, from - to], PAINT.pine, detail);
    railings(
      part,
      [
        [
          [4.36, TOP, from - 0.05],
          [4.36, TOP, to + 0.05],
        ],
      ],
      detail,
    );
  }
  for (const z of doors) {
    for (let step = 0; step < 6; step++) {
      const height = (TOP * (step + 1)) / 6;
      part.box('wood', [0.24, detail === 0 ? 0.07 : height, 1.6], {
        at: [4.4 - step * 0.2, detail === 0 ? height - 0.035 : height / 2, z],
        colour: PAINT.oak,
        vary: 0.1,
      });
    }
    for (const side of [-0.84, 0.84]) {
      railings(
        part,
        [
          [
            [4.4, 0.05, z + side],
            [3.2, TOP, z + side],
          ],
        ],
        detail,
      );
    }
  }
  // Boards along the edge facing the train, with a painted line to stand behind.
  part.box(
    'wood',
    [0.08, TOP - 0.1, LENGTH - 0.1],
    { at: [1.22, TOP / 2, -LENGTH / 2], colour: PAINT.darkOak },
    1.2,
  );
  part.box('gloss', [0.1, 0.015, LENGTH - 0.2], {
    at: [1.42, TOP + 0.005, -LENGTH / 2],
    colour: PAINT.yellow,
  });
  part.box(
    'wood',
    [0.07, TOP - 0.1, LENGTH - 0.1],
    { at: [4.44, TOP / 2 - 0.05, -LENGTH / 2], colour: PAINT.darkOak },
    1.2,
  );

  // Posts, beams and a shingled roof.
  const bays = 6;
  for (let bay = 0; bay <= bays; bay++) {
    const z = -0.25 - (bay * (LENGTH - 0.5)) / bays;
    for (const x of [LEFT, RIGHT - 0.1]) {
      beam(part, [x, 0.1, z], [x, EAVES, z], 0.2, PAINT.oak);
      if (detail === 2) continue;
      const inward = x === LEFT ? 1 : -1;
      beam(part, [x, EAVES - 0.75, z], [x + inward * 0.8, EAVES - 0.02, z], 0.12, PAINT.oak);
      part.add('gold', rounded([0.26, 0.1, 0.26], 0.03, detail), {
        at: [x, EAVES - 0.8, z],
        colour: PAINT.gold,
      });
    }
    beam(part, [LEFT - 0.1, EAVES, z], [RIGHT, EAVES, z], 0.18, PAINT.oak);
    if (detail < 2) beam(part, [MIDDLE, EAVES, z], [MIDDLE, RIDGE - 0.1, z], 0.14, PAINT.oak);
    if (detail < 2 && bay < bays)
      lantern(part, [2.4, EAVES - 0.45, z - LENGTH / bays / 2], 0.42, detail);
  }
  for (const x of [LEFT, RIGHT - 0.1])
    beam(part, [x, EAVES - 0.02, 0], [x, EAVES - 0.02, -LENGTH], 0.18, PAINT.oak);
  const rows = pick(detail, 7, 4, 1);
  const across = pick(detail, 30, 9, 1);
  for (const side of [-1, 1]) {
    const reach = MIDDLE - LEFT + 0.12;
    const slope = Math.atan2(RIDGE - EAVES - 0.05, reach);
    for (let row = 0; row < rows; row++) {
      const share = (row + 0.5) / rows;
      const wide = Math.hypot(reach, RIDGE - EAVES) / rows;
      for (let column = 0; column < across; column++) {
        part.box(
          'wood',
          [wide + 0.06, 0.045, LENGTH / across - (detail === 0 ? 0.015 : 0)],
          {
            at: [
              MIDDLE + side * reach * share,
              RIDGE - (RIDGE - EAVES - 0.05) * share + 0.02,
              -(column + 0.5) * (LENGTH / across),
            ],
            turn: [0, 0, -side * (slope - (detail === 0 ? 0.035 : 0))],
            colour: '#8f3b2c',
            vary: 0.2,
          },
          4,
        );
      }
    }
  }
  bar(
    part,
    'gloss',
    [MIDDLE, RIDGE + 0.04, 0.05],
    [MIDDLE, RIDGE + 0.04, -LENGTH - 0.05],
    0.09,
    PAINT.cream,
    detail,
  );

  // Both ends of the roof are open jaws.
  for (const [z, facing] of [
    [0.02, 1],
    [-LENGTH - 0.02, -1],
  ] as const) {
    for (const side of [-1, 1]) {
      const from: Point = [MIDDLE, RIDGE + 0.06, z];
      const to: Point = [MIDDLE + side * (MIDDLE - LEFT + 0.2), EAVES + 0.02, z];
      bar(part, 'gloss', from, to, 0.1, PAINT.cream, detail);
      const teeth = 6;
      for (let tooth = 1; tooth < teeth && detail < 2; tooth++) {
        const share = tooth / teeth;
        const size = tooth === 3 ? 0.95 : 0.5;
        part.add('gloss', new ConeGeometry(size * 0.17, size, pick(detail, 14, 7, 4)), {
          at: [
            from[0] + (to[0] - from[0]) * share,
            from[1] + (to[1] - from[1]) * share - size / 2,
            z,
          ],
          turn: [Math.PI, 0, 0],
          colour: PAINT.white,
        });
      }
      if (detail < 2) {
        for (let light = 0; light < 9; light++) {
          const share = light / 9;
          bulb(
            part,
            [
              from[0] + (to[0] - from[0]) * share,
              from[1] + (to[1] - from[1]) * share + 0.06,
              z + facing * 0.1,
            ],
            0.045,
            detail,
          );
        }
      }
    }
    finial(part, [MIDDLE, RIDGE + 0.05, z], 0.05, detail);
  }

  // Ways in and out through the fence.
  const gates = new Part();
  archway(gates, [0, 0, 0], true, detail);
  part.join(gates, { at: [4.48, 0, doors[0] as number], turn: [0, Math.PI / 2, 0] });
  const exit = new Part();
  archway(exit, [0, 0, 0], false, detail);
  part.join(exit, { at: [4.48, 0, doors[1] as number], turn: [0, Math.PI / 2, 0] });
  if (detail < 2) {
    // The operator's desk.
    part.add('wood', rounded([0.5, 1.0, 0.8], 0.04, detail), {
      at: [3.5, TOP + 0.5, -9],
      colour: PAINT.oak,
    });
    part.add('metal', rounded([0.48, 0.06, 0.74], 0.02, detail), {
      at: [3.48, TOP + 1.03, -9],
      turn: [0, 0, 0.2],
      colour: PAINT.steel,
    });
    for (const [z, colour] of [
      [-9.2, PAINT.red],
      [-9, PAINT.yellow],
      [-8.8, PAINT.green],
    ] as const) {
      part.add('gloss', rounded([0.09, 0.06, 0.09], 0.02, detail), {
        at: [3.42, TOP + 1.07, z],
        colour,
      });
    }
    barrel(part, [3.7, TOP, -7.4], 0.9, detail);
    barrel(part, [3.9, TOP, -16.8], 0.9, detail);
  }
  flag(part, [LEFT, EAVES, -0.2], 1.35, PAINT.red, detail);
  flag(part, [LEFT, EAVES, -LENGTH + 0.2], 1.35, PAINT.yellow, detail);
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.6,
} satisfies ModelSource;
