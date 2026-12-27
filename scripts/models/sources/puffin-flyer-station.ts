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
  gable,
  lamps,
  platform,
  roof,
  trimEnd,
} from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { PAINT, bar, flag, lathe, rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { puffin } from '../kit/puffin.ts';

const [WHITE, BLUE, ORANGE, SAND, ROPE] = ['#f5f3ea', '#2f79ad', '#f0762b', '#dcc593', '#d2b27a'];
const LINE: readonly Flat[] = [
  [LEFT - 0.3, EAVES - 0.05],
  [MIDDLE, EAVES + 1.12],
  [RIGHT + 0.3, EAVES - 0.05],
];

/** A ring to throw to somebody in the water. */
function lifebuoy(part: Part, [x, y, z]: Point, turn: number, detail: Detail): void {
  const ring = new Part();
  ring.add(
    'gloss',
    new TorusGeometry(0.3, 0.08, pick(detail, 12, 7, 4), pick(detail, 36, 20, 10)),
    {
      colour: (px, py) => (Math.abs(Math.sin(Math.atan2(py, px) * 2)) > 0.72 ? ORANGE : WHITE),
    },
  );
  if (detail < 2) ring.add('cloth', new TorusGeometry(0.4, 0.014, 5, 30), { colour: ROPE });
  part.join(ring, { at: [x, y, z], turn: [0, turn, 0] });
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: SAND,
      floor: 'boards',
      deck: '#c6a679',
      skirt: BLUE,
      line: ORANGE,
      step: '#b08d5f',
      desk: BLUE,
    },
    detail,
  );
  for (const z of bays(6)) {
    for (const x of POST_X) {
      // Mooring posts, bound with rope.
      bar(part, 'wood', [x, 0.05, z], [x, EAVES, z], 0.12, WHITE, detail);
      if (detail === 2) continue;
      for (let turn = 0; turn < pick(detail, 6, 3, 0); turn++) {
        part.add('cloth', new TorusGeometry(0.135, 0.026, 6, pick(detail, 18, 10, 6)), {
          at: [x, 1.65 + turn * 0.05, z],
          turn: [Math.PI / 2, 0, 0],
          colour: ROPE,
        });
      }
      part.box('wood', [0.27, 0.5, 0.27], { at: [x, 0.3, z], colour: BLUE });
      const inward = x === LEFT ? 1 : -1;
      bar(
        part,
        'wood',
        [x, EAVES - 0.62, z],
        [x + inward * 0.62, EAVES + 0.12, z],
        0.06,
        WHITE,
        detail,
      );
    }
    bar(part, 'wood', [LEFT, EAVES - 0.05, z], [RIGHT, EAVES - 0.05, z], 0.08, WHITE, detail);
  }
  roof(
    part,
    {
      line: LINE,
      material: 'wood',
      colour: BLUE,
      stripes: [BLUE, BLUE, WHITE],
      tile: 0.5,
      rows: 0.1,
    },
    detail,
  );
  block(
    part,
    'wood',
    [0.3, 0.1, LENGTH + 0.36],
    [MIDDLE, EAVES + 1.16, -LENGTH / 2],
    WHITE,
    detail,
  );
  for (const [z, facing] of [
    [0, 1],
    [-LENGTH, -1],
  ] as const) {
    gable(part, LINE, z, 'wood', WHITE, detail);
    trimEnd(part, LINE, z + facing * 0.09, BLUE, {}, detail);
    const out = z + facing * 0.07;
    if (detail < 2) {
      // Overlapping boards, as on a boat.
      for (let row = 0; row < 7; row++) {
        const wide = (RIGHT - LEFT) * (1 - (row + 0.6) / 8.4);
        block(
          part,
          'wood',
          [wide, 0.03, 0.04],
          [MIDDLE, EAVES + 0.08 + row * 0.13, out],
          '#c9d8df',
          detail,
        );
      }
    }
    lifebuoy(part, [MIDDLE, EAVES + 0.5, z + facing * 0.12], 0, detail);
    // Two oars, crossed behind the ring.
    for (const lean of [-1.05, 1.05]) {
      const oar = new Part();
      bar(oar, 'wood', [0, -1.0, 0], [0, 0.8, 0], 0.03, '#b98a55', detail);
      oar.add('wood', rounded([0.17, 0.5, 0.03], 0.012, detail), {
        at: [0, 0.98, 0],
        colour: ORANGE,
      });
      part.join(oar, { at: [MIDDLE, EAVES + 0.42, out], turn: [0, 0, lean] });
    }
  }
  lamps(part, EAVES - 0.62, detail);
  puffin(part, [MIDDLE, EAVES + 1.2, -0.1], 0, 1.05, detail);
  puffin(part, [MIDDLE, EAVES + 1.2, -7.2], -1.2, 1, detail);
  puffin(part, [MIDDLE, EAVES + 1.2, -7.75], -1.9, 0.85, detail);
  puffin(part, [MIDDLE, EAVES + 1.2, -13], 1.4, 1, detail);
  puffin(part, [MIDDLE, EAVES + 1.2, -LENGTH + 0.1], Math.PI, 1.05, detail);
  // A rope swings between short posts behind the train.
  for (let index = 0; index < 10; index++) {
    const z = -0.6 - index * 1.87;
    bar(part, 'wood', [LEFT, 0.1, z], [LEFT, 1.0, z], 0.09, WHITE, detail);
    if (detail < 2)
      part.add('gloss', new SphereGeometry(0.12, 14, 9), { at: [LEFT, 1.04, z], colour: ORANGE });
    if (index < 9)
      part.add(
        'cloth',
        tube(
          [
            [LEFT, 0.92, z],
            [LEFT, 0.6, z - 0.93],
            [LEFT, 0.92, z - 1.87],
          ],
          0.035,
          detail,
        ),
        { colour: ROPE },
      );
  }
  // Things from the harbour, in the quiet corners.
  for (const [z, colour] of [
    [-1.0, ORANGE],
    [-7.3, PAINT.yellow],
    [-16.8, ORANGE],
  ] as const) {
    part.add(
      'gloss',
      lathe(
        [
          [0, 0],
          [0.2, 0.06],
          [0.3, 0.26],
          [0.24, 0.48],
          [0.08, 0.66],
          [0.06, 0.8],
          [0, 0.82],
        ],
        pick(detail, 24, 12, 7),
      ),
      { at: [3.9, TOP, z], colour },
    );
    part.add('gloss', new TorusGeometry(0.29, 0.03, 6, pick(detail, 24, 12, 7)), {
      at: [3.9, TOP + 0.26, z],
      turn: [Math.PI / 2, 0, 0],
      colour: WHITE,
    });
  }
  if (detail < 2) {
    for (const z of [-10.8, -11.5]) {
      // Lobster pots with bent ribs.
      block(part, 'wood', [0.5, 0.05, 0.6], [3.9, TOP + 0.03, z], '#9b7a4e', detail);
      for (const shift of [-0.27, -0.09, 0.09, 0.27]) {
        part.add(
          'wood',
          tube(
            [
              [3.67, TOP + 0.05, z + shift],
              [3.7, TOP + 0.3, z + shift],
              [3.9, TOP + 0.42, z + shift],
              [4.1, TOP + 0.3, z + shift],
              [4.13, TOP + 0.05, z + shift],
            ],
            0.018,
            detail,
          ),
          { colour: '#9b7a4e' },
        );
      }
      for (let cord = 0; cord < 7; cord++) {
        const angle = (cord / 6) * Math.PI;
        const [px, py] = [3.9 + Math.cos(angle) * 0.22, TOP + 0.06 + Math.sin(angle) * 0.35];
        bar(part, 'cloth', [px, py, z - 0.28], [px, py, z + 0.28], 0.008, '#3f7f88', detail);
      }
    }
    lifebuoy(part, [RIGHT + 0.06, TOP + 0.95, -9], Math.PI / 2, detail);
    for (const z of [-2.4, -15.8])
      part.add('gloss', new CylinderGeometry(0.2, 0.2, 0.3, 18), {
        at: [3.95, TOP + 0.15, z],
        colour: BLUE,
      });
    // Signal flags.
    for (let index = 0; index < 24; index++) {
      const y = EAVES - 0.35 + Math.abs((index % 6) / 3 - 1) * 0.12;
      block(
        part,
        'cloth',
        [0.015, 0.24, 0.32],
        [1.35, y, -0.7 - index * 0.72],
        [ORANGE, WHITE, BLUE, PAINT.yellow][index % 4] as string,
        detail,
      );
    }
  }
  flag(part, [LEFT, EAVES + 0.05, -0.1], 1.25, ORANGE, detail);
  flag(part, [RIGHT, EAVES + 0.05, -LENGTH + 0.1], 1.25, ORANGE, detail);
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.55,
} satisfies ModelSource;
