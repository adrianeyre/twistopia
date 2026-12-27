import { EAVES, LEFT, LENGTH, MIDDLE, RIGHT, TOP, block, lamps, platform } from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { ENDS, backWall, dynamite, shelter, spark, wire } from '../kit/coasters.ts';
import { bar, barrel, beam, rounded } from '../kit/fairground.ts';
import { lettering, lettersWide } from '../kit/letters.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [PINE, OAK, RED, CREAM, IRON] = ['#c99a5f', '#7a5a3c', '#b8352b', '#f6e3b8', '#4a4440'];
const RIDGE = EAVES + 1.75;
/** A steep tin roof that kicks out at the eaves. */
const LINE: readonly Flat[] = [
  [LEFT - 0.4, EAVES + 0.0],
  [LEFT + 0.5, EAVES + 0.42],
  [MIDDLE, RIDGE],
  [RIGHT - 0.5, EAVES + 0.42],
  [RIGHT + 0.4, EAVES + 0.0],
];

/** A box of sticks with its lid off. */
function crate(part: Part, [x, y, z]: Point, turn: number, open: boolean, detail: Detail): void {
  const box = new Part();
  for (const level of [0.12, 0.34]) {
    block(box, 'wood', [0.52, 0.2, 0.8], [0, level, 0], level > 0.2 ? '#bd8c52' : PINE, detail);
  }
  for (const end of [-0.33, 0.33]) {
    block(box, 'wood', [0.56, 0.46, 0.08], [0, 0.23, end], OAK, detail);
  }
  if (open) {
    for (let stick = 0; stick < 8; stick++) {
      const at: Point = [-0.17 + (stick % 3) * 0.17, 0.42, -0.2 + Math.floor(stick / 3) * 0.2];
      bar(box, 'gloss', at, [at[0], 0.6 + (stick % 2) * 0.04, at[2]], 0.06, '#c9302a', detail);
    }
  }
  box.join(
    lettering(
      'TNT',
      { high: 0.18, deep: 0.02, stroke: 0.2, colour: RED, material: 'gloss' },
      detail,
    ),
    {
      at: [-0.265, 0.14, 0],
      turn: [0, -Math.PI / 2, 0],
    },
  );
  part.join(box, { at: [x, y, z], turn: [0, turn, 0] });
}

/** The box with the handle. Somebody is about to push it. */
function plunger(part: Part, z: number, detail: Detail): void {
  const box = new Part();
  for (const side of [-1, 1]) {
    block(box, 'wood', [0.14, 0.9, 1.5], [side * 0.62, 0.2, 0], OAK, detail);
  }
  block(box, 'wood', [1.4, 1.0, 1.3], [0, 0.75, 0], PINE, detail);
  block(box, 'wood', [1.56, 0.12, 1.46], [0, 1.28, 0], OAK, detail);
  bar(box, 'metal', [0, 1.3, 0], [0, 2.25, 0], 0.07, '#c5b9a8', detail);
  bar(box, 'wood', [-0.72, 2.28, 0], [0.72, 2.28, 0], 0.1, RED, detail);
  for (const facing of [-1, 1]) {
    block(box, 'gloss', [1.1, 0.58, 0.05], [0, 0.74, facing * 0.67], RED, detail);
    box.join(
      lettering(
        'TNT',
        { high: 0.38, deep: 0.05, stroke: 0.2, colour: CREAM, material: 'gloss' },
        detail,
      ),
      { at: [0, 0.55, facing * 0.69], turn: [0, facing > 0 ? 0 : Math.PI, 0] },
    );
    if (detail < 2) {
      for (const x of [-0.5, 0.5]) {
        box.add('gold', rounded([0.12, 0.16, 0.12], 0.03, detail), {
          at: [x, 1.4, facing * 0.5],
          colour: '#d9a441',
        });
      }
    }
  }
  part.join(box, { at: [MIDDLE, RIDGE - 0.32, z] });
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#a88460',
      floor: 'boards',
      deck: '#c49a68',
      skirt: OAK,
      line: RED,
      step: '#9c7549',
      desk: RED,
    },
    detail,
  );
  backWall(
    part,
    { material: 'wood', colours: [PINE, '#bd8c52', '#d1a56c'], boards: 44, cap: OAK },
    detail,
  );
  shelter(
    part,
    {
      line: LINE,
      roof: {
        material: 'metal',
        colour: RED,
        stripes: [RED, '#a62e26', '#c33d31'],
        tile: 0.42,
        rows: 0.05,
      },
      post: { material: 'wood', colour: OAK, thick: 0.2 },
      gable: { material: 'wood', colour: PINE },
      trim: OAK,
    },
    detail,
  );
  lamps(part, EAVES + 0.12, detail);
  plunger(part, -9, detail);
  // A fuse runs along the ridge from each end to the box. Lights follow the spark.
  for (const [z, facing] of ENDS) {
    const points: Point[] = Array.from({ length: 13 }, (_, index) => {
      const share = index / 12;
      return [
        MIDDLE + Math.sin(share * 9) * 0.12 * (1 - share),
        RIDGE + 0.14 + Math.abs(Math.sin(share * 12)) * 0.05,
        z + facing * 0.05 + (-9 + facing * 0.8 - z) * share,
      ];
    });
    part.add('cloth', wire(points, 0.05, detail), { colour: CREAM });
    const lights = pick(detail, 9, 5, 0);
    for (let light = 0; light < lights; light++) {
      const share = (light + 0.5) / lights;
      part.add('bulb', rounded([0.13, 0.13, 0.13], 0.05, detail), {
        at: [MIDDLE, RIDGE + 0.24, z + (-9 + facing * 0.8 - z) * share],
        colour: '#ffc870',
      });
    }
    // Two bundles guard the name over each end.
    const front = z + facing * 0.12;
    for (const x of [-1.75, 1.75]) {
      dynamite(
        part,
        { at: [MIDDLE + x, EAVES + 0.12, front + facing * 0.12] },
        { radius: 0.085, tall: 0.62 },
        detail,
      );
    }
    const sign = new Part();
    block(sign, 'wood', [2.7, 0.72, 0.1], [0, 0.36, 0], OAK, detail);
    block(sign, 'gloss', [2.54, 0.58, 0.06], [0, 0.36, 0.04], CREAM, detail);
    const high = Math.min(0.34, 2.2 / lettersWide('DANGER', 1));
    sign.join(
      lettering(
        'DANGER',
        { high, deep: 0.04, stroke: 0.2, colour: RED, material: 'gloss' },
        detail,
      ),
      {
        at: [0, 0.36 - high / 2, 0.07],
      },
    );
    part.join(sign, { at: [MIDDLE, EAVES + 0.1, front], turn: [0, facing > 0 ? 0 : Math.PI, 0] });
    dynamite(
      part,
      { at: [MIDDLE, RIDGE + 0.05, z - facing * 0.25] },
      { radius: 0.13, tall: 0.75 },
      detail,
    );
    spark(part, [MIDDLE, RIDGE + 1.08, z - facing * 0.25], 0.36, detail);
  }
  if (detail === 2) return part;
  crate(part, [3.85, TOP, -7.0], 0, true, detail);
  crate(part, [3.85, TOP, -7.95], 0.06, false, detail);
  crate(part, [3.87, TOP + 0.46, -7.6], -0.14, true, detail);
  crate(part, [3.85, TOP, -10.9], 0.05, true, detail);
  crate(part, [3.85, TOP, -1.1], 0, false, detail);
  crate(part, [3.85, TOP + 0.46, -1.15], 0.1, true, detail);
  barrel(part, [3.88, TOP, -9.9], 0.85, detail);
  barrel(part, [3.86, TOP, -16.9], 0.9, detail);
  barrel(part, [3.88, TOP, -16.1], 0.75, detail);
  // Tools and coils of fuse hang behind the train.
  for (let index = 0; index < 5; index++) {
    const z = -2 - index * 3.5;
    part.add(
      'cloth',
      wire(
        Array.from({ length: 40 }, (_, step): Point => {
          const angle = (step / 39) * Math.PI * 6;
          const radius = 0.24 + Math.sin(step * 1.7) * 0.02;
          return [
            LEFT + 0.06 + step * 0.0016,
            0.72 + Math.sin(angle) * radius,
            z + Math.cos(angle) * radius,
          ];
        }),
        0.026,
        detail,
      ),
      { colour: index % 2 ? CREAM : '#4a3c30' },
    );
    block(part, 'metal', [0.1, 0.05, 0.05], [LEFT + 0.07, 0.97, z], IRON, detail);
  }
  for (const z of [-3.6, -10.8, -14.4]) {
    beam(part, [LEFT + 0.08, 0.25, z - 0.3], [LEFT + 0.08, 1.05, z + 0.3], 0.05, PINE, 0.05);
    bar(
      part,
      'metal',
      [LEFT + 0.09, 0.9, z + 0.5],
      [LEFT + 0.09, 1.12, z + 0.06],
      0.028,
      IRON,
      detail,
    );
  }
  block(part, 'wood', [0.05, 0.1, LENGTH - 0.5], [LEFT + 0.05, 0.24, -LENGTH / 2], OAK, detail);
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.6,
} satisfies ModelSource;
