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
  gable,
  lamps,
  platform,
  roof,
  trimEnd,
} from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { cutout, polygon, smooth } from '../kit/buildings.ts';
import { PAINT, bar, beam, lathe, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [RED, WHITE, STRAW, SLATE] = ['#a8322a', '#f4ecd8', '#dfb85a', '#5c5f66'];
/** A barn roof, steep below and shallow above. */
const LINE: readonly Flat[] = [
  [LEFT - 0.2, EAVES - 0.1],
  [LEFT + 0.75, EAVES + 0.95],
  [MIDDLE, EAVES + 1.35],
  [RIGHT - 0.75, EAVES + 0.95],
  [RIGHT + 0.2, EAVES - 0.1],
];

/** A rolled or square bale, tied with string. */
function bale(part: Part, [x, y, z]: Point, isRound: boolean, detail: Detail): void {
  if (isRound) {
    part.add('cloth', new CylinderGeometry(0.42, 0.42, 0.7, pick(detail, 28, 14, 8)), {
      at: [x, y + 0.42, z],
      turn: [0, 0, Math.PI / 2],
      colour: STRAW,
    });
    for (let ring = 1; ring < pick(detail, 5, 3, 0); ring++) {
      for (const side of [-1, 1]) {
        part.add('cloth', new CylinderGeometry(ring * 0.08, ring * 0.08, 0.015, 20), {
          at: [x + side * (0.36 - ring * 0.002), y + 0.42, z],
          turn: [0, 0, Math.PI / 2],
          colour: ring % 2 ? '#c89f45' : '#ebcb78',
        });
      }
    }
    return;
  }
  part.add('cloth', rounded([0.5, 0.42, 0.85], 0.06, detail), {
    at: [x, y + 0.21, z],
    colour: STRAW,
    vary: 0.08,
  });
  if (detail === 2) return;
  for (const shift of [-0.2, 0.2]) {
    part.add('cloth', rounded([0.52, 0.44, 0.025], 0.01, detail), {
      at: [x, y + 0.21, z + shift],
      colour: '#8a5a33',
    });
  }
}

/** A cockerel that turns with the wind, over crossed arrows. */
function vane(part: Part, at: Point, detail: Detail): void {
  const [x, y, z] = at;
  bar(part, 'metal', [x, y, z], [x, y + 1.0, z], 0.03, PAINT.iron, detail);
  const bird = smooth([
    [-0.42, 0.22],
    [-0.36, 0.42],
    [-0.2, 0.24],
    [0.05, 0.2],
    [0.2, 0.46],
    [0.34, 0.5],
    [0.44, 0.4],
    [0.32, 0.34],
    [0.3, 0.12],
    [0.06, 0.0],
    [-0.2, 0.04],
  ]);
  part.add('gold', cutout(bird, 0.04, detail), {
    at: [x, y + 0.9, z],
    turn: [0, -Math.PI / 2, 0],
    colour: PAINT.gold,
  });
  if (detail === 2) return;
  for (const turn of [0, Math.PI / 2]) {
    const arm = new Part();
    bar(arm, 'metal', [-0.36, 0, 0], [0.36, 0, 0], 0.018, PAINT.iron, detail);
    arm.add('gold', new SphereGeometry(0.05, 10, 7), { at: [0.38, 0, 0], colour: PAINT.gold });
    arm.add('gold', new SphereGeometry(0.05, 10, 7), { at: [-0.38, 0, 0], colour: PAINT.gold });
    part.join(arm, { at: [x, y + 0.6, z], turn: [0, turn, 0] });
  }
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#b7a27c',
      floor: 'boards',
      deck: '#b98d5e',
      skirt: RED,
      line: PAINT.white,
      step: '#96683d',
      desk: RED,
    },
    detail,
  );
  for (const z of bays(6)) {
    for (const x of POST_X) {
      beam(part, [x, 0.1, z], [x, EAVES, z], 0.2, RED, 0.06);
      if (detail === 2) continue;
      const inward = x === LEFT ? 1 : -1;
      beam(part, [x, EAVES - 0.7, z], [x + inward * 0.75, EAVES + 0.02, z], 0.12, WHITE, 0.03);
      part.box('wood', [0.28, 0.14, 0.28], { at: [x, 0.2, z], colour: WHITE });
    }
    beam(part, [LEFT, EAVES, z], [RIGHT, EAVES, z], 0.16, '#8a5a33');
  }
  for (const x of POST_X)
    beam(part, [x, EAVES - 0.02, 0], [x, EAVES - 0.02, -LENGTH], 0.18, RED, 0.05);
  // A plank wall behind the train, as on the side of a barn, with white crosses.
  const boards = pick(detail, 72, 30, 6);
  for (let index = 0; index < boards; index++) {
    part.box('wood', [0.05, 1.05, LENGTH / boards - (detail === 0 ? 0.015 : 0)], {
      at: [LEFT, 0.68, -((index + 0.5) * LENGTH) / boards],
      colour: RED,
      vary: 0.14,
    });
  }
  part.box('wood', [0.12, 0.1, LENGTH], { at: [LEFT, 1.24, -LENGTH / 2], colour: WHITE });
  roof(
    part,
    { line: LINE, material: 'wood', colour: SLATE, tile: 0.5, rows: 3.4, vary: 0.2 },
    detail,
  );
  for (const [z, facing] of [
    [0, 1],
    [-LENGTH, -1],
  ] as const) {
    gable(part, LINE, z, 'wood', RED, detail);
    trimEnd(part, LINE, z + facing * 0.08, WHITE, {}, detail);
    const out = z + facing * 0.07;
    // The hayloft door, with a white cross and a beam to lift bales.
    part.box('wood', [1.1, 0.78, 0.05], { at: [MIDDLE, EAVES + 0.5, out], colour: '#7d231d' });
    if (detail === 2) continue;
    for (const [dx, dy, wide, high] of [
      [0, 0.4, 1.16, 0.08],
      [0, -0.4, 1.16, 0.08],
      [0.55, 0, 0.08, 0.84],
      [-0.55, 0, 0.08, 0.84],
    ] as const) {
      part.box('wood', [wide, high, 0.05], {
        at: [MIDDLE + dx, EAVES + 0.5 + dy, out + facing * 0.03],
        colour: WHITE,
      });
    }
    for (const lean of [-0.6, 0.6]) {
      part.box('wood', [1.28, 0.07, 0.04], {
        at: [MIDDLE, EAVES + 0.5, out + facing * 0.03],
        turn: [0, 0, lean],
        colour: WHITE,
      });
    }
    beam(
      part,
      [MIDDLE, EAVES + 1.12, z],
      [MIDDLE, EAVES + 1.12, z + facing * 0.5],
      0.09,
      WHITE,
      0.03,
    );
  }
  vane(part, [MIDDLE, EAVES + 1.38, -LENGTH / 2], detail);
  lamps(part, EAVES - 0.5, detail);
  bale(part, [3.85, TOP, -1.0], false, detail);
  bale(part, [3.85, TOP, -1.9], false, detail);
  bale(part, [3.85, TOP + 0.42, -1.45], false, detail);
  bale(part, [3.8, TOP, -7.0], true, detail);
  bale(part, [3.85, TOP, -16.9], false, detail);
  bale(part, [3.85, TOP, -16.0], false, detail);
  if (detail < 2) {
    for (const z of [-11.2, -11.75]) {
      // Milk churns, waiting to be collected.
      part.add(
        'metal',
        lathe(
          [
            [0, 0],
            [0.17, 0],
            [0.17, 0.42],
            [0.1, 0.52],
            [0.1, 0.6],
            [0.14, 0.62],
            [0.12, 0.68],
            [0, 0.7],
          ],
          20,
        ),
        {
          at: [3.95, TOP, z],
          colour: '#b7bec5',
        },
      );
    }
    // Bunting in the colours of an air show, over the platform.
    for (let index = 0; index < 34; index++) {
      const z = -0.6 - index * 0.5;
      const sag = Math.abs(((index % 6) / 6) * 2 - 1) * 0.16;
      part.add(
        'cloth',
        cutout(
          polygon([
            [-0.16, 0],
            [0.16, 0],
            [0, -0.3],
          ]),
          0.01,
          detail,
        ),
        {
          at: [1.35, EAVES - 0.28 + sag, z],
          turn: [0, Math.PI / 2, 0],
          colour: [PAINT.navy, PAINT.white, PAINT.yellow, RED][index % 4] as string,
        },
      );
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.6,
} satisfies ModelSource;
