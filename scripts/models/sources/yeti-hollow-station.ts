import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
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
  platform,
} from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import { PAINT, bar, flag, lantern, planks, rounded, sheet, tube } from '../kit/fairground.ts';
import { iceClump, nameOver, rough } from '../kit/indoor.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';

const [CANVAS, PALE, POLE, SNOW, ROPE, BLUE] = [
  '#d5672f',
  '#f3e3c2',
  '#8a5f3a',
  '#f5fafd',
  '#d9c08e',
  '#2f7ba6',
];
/** The canvas goes over three ridge poles, and hangs between one frame and the next. */
const FRAMES = 6;
const HALF = (RIGHT - LEFT) / 2 + 0.45;

/** The height of the canvas: a tent over each pair of frames, with an edge that curls up a little. */
function canvasAt(x: number, z: number): number {
  const across = Math.abs(x - MIDDLE) / HALF;
  const bay = (-z / LENGTH) * FRAMES;
  const sag = Math.sin((bay - Math.floor(bay)) * Math.PI);
  return (
    EAVES +
    0.05 +
    (1 - across) ** 0.86 * 1.75 -
    sag * 0.17 * (1 - across * 0.4) +
    across ** 6 * 0.08
  );
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#dbe8f0',
      floor: 'boards',
      deck: '#b48a60',
      skirt: POLE,
      line: BLUE,
      step: '#96703f',
      desk: BLUE,
    },
    detail,
  );
  const [across, along] = [pick(detail, 24, 14, 8), pick(detail, 96, 36, 12)];
  const cloth = sheet(across, along, (u, v): Point => {
    const [x, z] = [MIDDLE + (u * 2 - 1) * HALF, 0.25 - v * (LENGTH + 0.5)];
    return [x, canvasAt(x, Math.min(0, Math.max(-LENGTH, z))), z];
  });
  // Broad stripes, one to a frame.
  part.add('cloth', cloth, {
    colour: (_x, _y, z) => (Math.floor((-z / LENGTH) * FRAMES * 2 + 0.001) % 2 ? PALE : CANVAS),
  });
  bays(FRAMES).forEach((z, bay) => {
    // Crossed poles, lashed together over the ridge.
    for (const x of POST_X) {
      const side = x === LEFT ? -1 : 1;
      bar(part, 'wood', [x, 0.05, z], [x, EAVES + 0.02, z], 0.095, POLE, detail);
      bar(
        part,
        'wood',
        [x, EAVES - 0.05, z],
        [MIDDLE - side * 0.42, EAVES + 2.12, z + side * 0.07],
        0.07,
        POLE,
        detail,
      );
      if (detail === 2) continue;
      part.add('matte', clump([0.3, 0.15, 0.3], pick(detail, 14, 8, 5), 7, 0.14), {
        at: [x, 0.12, z],
        colour: SNOW,
      });
      for (let turn = 0; turn < 4; turn++) {
        part.add('matte', new TorusGeometry(0.105, 0.02, 6, 14), {
          at: [x, EAVES - 0.32 + turn * 0.05, z],
          turn: [Math.PI / 2, 0, 0],
          colour: ROPE,
        });
      }
      // Ropes to pegs, on the side where nobody walks.
      if (side < 0)
        bar(
          part,
          'matte',
          [x - 0.35, EAVES + 0.04, z],
          [x - 1.05, 0.1, z - 0.25],
          0.014,
          ROPE,
          detail,
        );
    }
    if (detail < 2) {
      part.add('matte', new SphereGeometry(0.13, 10, 7), {
        at: [MIDDLE, EAVES + 1.86, z],
        colour: ROPE,
      });
      for (const x of [MIDDLE - 0.42, MIDDLE + 0.42])
        part.add('matte', clump([0.13, 0.07, 0.13], 8, 5, 0.1), {
          at: [x, EAVES + 2.14, z],
          colour: SNOW,
        });
    }
    if (bay < FRAMES) {
      lantern(part, [2.6, EAVES - 0.55, z - 1.46], 0.42, detail);
      if (detail < 2)
        bar(
          part,
          'metal',
          [2.6, EAVES - 0.3, z - 1.46],
          [2.6, canvasAt(2.6, z - 1.46), z - 1.46],
          0.012,
          PAINT.iron,
          detail,
        );
    }
  });
  bar(
    part,
    'wood',
    [MIDDLE, EAVES + 1.72, 0.3],
    [MIDDLE, EAVES + 1.72, -LENGTH - 0.3],
    0.075,
    POLE,
    detail,
  );
  for (const x of POST_X)
    bar(
      part,
      'wood',
      [x, EAVES - 0.02, 0.2],
      [x, EAVES - 0.02, -LENGTH - 0.2],
      0.075,
      POLE,
      detail,
    );
  // Snow has slid down and gathered in heaps along the canvas.
  const heaps = pick(detail, 34, 18, 7);
  for (let heap = 0; heap < heaps; heap++) {
    for (const side of [-1, 1]) {
      const z = -((heap + 0.5) * LENGTH) / heaps;
      const x = MIDDLE + side * HALF * (0.8 - rough(heap, side) * 0.2);
      part.add(
        'matte',
        clump(
          [0.42, 0.14, (LENGTH / heaps) * 0.85],
          pick(detail, 12, 8, 5),
          pick(detail, 7, 5, 3),
          0.14,
        ),
        {
          at: [x, canvasAt(x, z) + 0.05, z],
          turn: [0, 0, side * -0.52],
          colour: SNOW,
        },
      );
      if (detail < 2 && heap % 2 === 0) {
        part.add('matte', clump([0.3, 0.1, 0.34], 10, 6, 0.16), {
          at: [MIDDLE + side * 0.28, EAVES + 1.72, z],
          turn: [0, 0, side * -0.5],
          colour: SNOW,
        });
      }
    }
  }
  // Little flags on a line from one end to the other.
  if (detail < 2) {
    const colours = [BLUE, '#f0b93a', '#c4452f', '#3f8f63', PALE];
    for (let index = 0; index < 40; index++) {
      const z = -0.4 - index * 0.44;
      const dip = Math.abs(((index % 7) - 3) / 3);
      part.add(
        'cloth',
        cutout(
          polygon([
            [-0.15, 0],
            [0.15, 0],
            [0.15, -0.24],
            [-0.15, -0.24],
          ]),
          0.01,
          detail,
        ),
        {
          at: [RIGHT + 0.42, EAVES - 0.16 + dip * 0.12, z],
          turn: [0, Math.PI / 2, 0],
          colour: colours[index % 5] as string,
        },
      );
    }
  }
  nameOver(
    part,
    'YETI HOLLOW',
    {
      at: [RIGHT + 0.62, EAVES + 0.82, -LENGTH / 2],
      height: 0.78,
      colour: '#c9f1ff',
      board: '#7a5236',
      boardMaterial: 'wood',
      edge: '#5d3e28',
      edgeMaterial: 'wood',
    },
    detail,
  );
  for (const z of [-5.6, -9, -12.4])
    bar(
      part,
      'wood',
      [RIGHT + 0.4, EAVES + 0.8, z],
      [RIGHT - 0.1, EAVES - 0.02, z],
      0.06,
      POLE,
      detail,
    );
  if (detail < 2) {
    for (let lump = 0; lump < 13; lump++) {
      part.add('matte', clump([0.18, 0.11, 0.38], 10, 6, 0.16), {
        at: [RIGHT + 0.5, EAVES + 1.5, -LENGTH / 2 - 3.55 + lump * 0.59],
        colour: SNOW,
      });
    }
    // Kit for the climb: crates, barrels of oil, a sledge, and ropes on hooks.
    const crates: readonly (readonly [Point, number])[] = [
      [[3.82, TOP + 0.32, -7.15], 0.64],
      [[3.86, TOP + 0.86, -7.1], 0.44],
      [[3.9, TOP + 0.26, -1.05], 0.52],
    ];
    for (const [at, size] of crates) {
      part.add('wood', rounded([size, size, size], 0.03, detail), { at, colour: '#b98a58' });
      for (const shift of [-0.42, 0.42]) {
        block(
          part,
          'wood',
          [size + 0.04, size * 0.12, size + 0.04],
          [at[0], at[1] + shift * size, at[2]],
          POLE,
          detail,
        );
        block(
          part,
          'wood',
          [size * 0.12, size, size + 0.03],
          [at[0] + shift * size, at[1], at[2]],
          POLE,
          detail,
        );
      }
    }
    for (const [x, z, colour] of [
      [3.9, -11.1, '#c4452f'],
      [3.95, -11.75, BLUE],
    ] as const) {
      part.add('metal', new CylinderGeometry(0.26, 0.26, 0.78, 20), {
        at: [x, TOP + 0.39, z],
        colour,
      });
      for (const y of [0.05, 0.39, 0.73])
        part.add('metal', new TorusGeometry(0.265, 0.02, 6, 20), {
          at: [x, TOP + y, z],
          turn: [Math.PI / 2, 0, 0],
          colour: PAINT.steel,
        });
    }
    planks(part, [3.95, TOP + 1.3, -16.9], [0.34, 1.2], '#a5713f', detail);
    for (const side of [-0.42, 0.42]) {
      part.add(
        'metal',
        tube(
          [
            [3.72, TOP + 1.05, -16.9 + side],
            [3.9, TOP + 0.02, -16.9 + side],
            [4.1, TOP + 0.02, -16.9 + side],
          ],
          0.03,
          detail,
        ),
        { colour: PAINT.steel },
      );
      bar(
        part,
        'wood',
        [3.95, TOP + 1.28, -16.9 + side],
        [3.95, TOP, -16.9 + side],
        0.035,
        POLE,
        detail,
      );
    }
    for (const z of [-3.2, -9.2, -15.2]) {
      for (let ring = 0; ring < 3; ring++) {
        part.add('matte', new TorusGeometry(0.2 - ring * 0.012, 0.026, 7, 20), {
          at: [LEFT + 0.13 + ring * 0.045, 2.2, z],
          turn: [0, Math.PI / 2, 0],
          colour: ROPE,
        });
      }
    }
  }
  // Ice has already begun to take the ends of the camp.
  for (const [x, z, size] of [
    [LEFT - 0.05, 0.05, 1.5],
    [RIGHT + 0.15, 0.1, 1.9],
    [RIGHT + 0.15, -LENGTH - 0.05, 1.6],
    [LEFT - 0.05, -LENGTH - 0.05, 1.7],
  ] as const) {
    iceClump(part, [x, 0.1, z], size, detail, Math.round(size * 7));
  }
  for (const z of [0.1, -LENGTH - 0.1]) flag(part, [MIDDLE, EAVES + 1.7, z], 1.5, BLUE, detail);
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.55,
} satisfies ModelSource;
