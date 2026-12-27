import { CylinderGeometry, Path } from 'three';
import { block } from '../kit/coaster.ts';
import type { Flat } from '../kit/coaster.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import { PAINT, bar, beam, bulb, lantern } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';

/** A barn that the train flies straight through, 1.5 m above its floor. */
const [RED, WHITE, SLATE, STRAW, TIMBER] = ['#a8322a', '#f4ecd8', '#5c5f66', '#dfb85a', '#8a5a33'];
const HALF = 4.35;
const LONG = 11.2;
const ROOF: readonly Flat[] = [
  [-HALF - 0.4, 4.7],
  [-HALF + 0.9, 7.1],
  [0, 8.5],
  [HALF - 0.9, 7.1],
  [HALF + 0.4, 4.7],
];
/** The doorway: half its width, and the height of its sides and of its top. */
const [DOOR, SIDE, HEAD] = [2.45, 4.9, 5.9];

function wall(part: Part, z: number, facing: number, detail: Detail): void {
  const shape = polygon([
    [-HALF, 0],
    [HALF, 0],
    [HALF, 5.1],
    [HALF - 0.9, 6.95],
    [0, 8.35],
    [-HALF + 0.9, 6.95],
    [-HALF, 5.1],
  ]);
  const hole = new Path();
  hole.moveTo(-DOOR, 0.02);
  hole.lineTo(-DOOR, SIDE);
  hole.lineTo(-DOOR + 1, HEAD);
  hole.lineTo(DOOR - 1, HEAD);
  hole.lineTo(DOOR, SIDE);
  hole.lineTo(DOOR, 0.02);
  hole.closePath();
  shape.holes.push(hole);
  part.add('wood', cutout(shape, 0.12, detail), { at: [0, 0, z - 0.06], colour: RED });
  const out = z + facing * 0.09;
  const trim: readonly (readonly [Flat, Flat])[] = [
    [
      [-DOOR, 0],
      [-DOOR, SIDE],
    ],
    [
      [DOOR, 0],
      [DOOR, SIDE],
    ],
    [
      [-DOOR, SIDE],
      [-DOOR + 1, HEAD],
    ],
    [
      [DOOR, SIDE],
      [DOOR - 1, HEAD],
    ],
    [
      [-DOOR + 1, HEAD],
      [DOOR - 1, HEAD],
    ],
    [
      [-HALF, 0],
      [-HALF, 5.1],
    ],
    [
      [HALF, 0],
      [HALF, 5.1],
    ],
  ];
  for (const [[ax, ay], [bx, by]] of trim)
    beam(part, [ax, ay, out], [bx, by, out], 0.17, WHITE, 0.04);
  ROOF.slice(1).forEach(([bx, by], index) => {
    const [ax, ay] = ROOF[index] as Flat;
    beam(
      part,
      [ax, ay + 0.02, z + facing * 0.32],
      [bx, by + 0.02, z + facing * 0.32],
      0.2,
      WHITE,
      0.04,
    );
  });
  // Doors, slid back to each side.
  for (const side of [-1, 1]) {
    const x = side * (DOOR + 0.93);
    part.box('wood', [1.6, 4.4, 0.08], { at: [x, 2.3, out + facing * 0.08], colour: '#8c2820' });
    if (detail === 2) continue;
    for (const y of [0.18, 2.3, 4.42])
      part.box('wood', [1.6, 0.14, 0.06], { at: [x, y, out + facing * 0.14], colour: WHITE });
    for (const dx of [-0.73, 0.73])
      part.box('wood', [0.14, 4.4, 0.06], {
        at: [x + dx, 2.3, out + facing * 0.14],
        colour: WHITE,
      });
    for (const y of [1.24, 3.36]) {
      part.box('wood', [2.42, 0.11, 0.04], {
        at: [x, y, out + facing * 0.13],
        turn: [0, 0, side * (y < 2 ? 1 : -1) * 0.92],
        colour: WHITE,
      });
    }
  }
  // The runners that the doors hang from stop at the doorway, well clear of the riders.
  for (const side of [-1, 1]) {
    const [x, y, z1] = [side * (HALF + 0.1), 4.66, out + facing * 0.12];
    bar(part, 'metal', [x, y, z1], [side * (DOOR + 0.1), y, z1], 0.04, PAINT.iron, detail);
  }
  if (detail < 2) {
    // Upright boards between the door and the corners, and a round badge like those on aeroplanes.
    for (let x = -HALF + 0.2; x < HALF; x += pick(detail, 0.24, 0.48, 1)) {
      const top = Math.min(8.3 - Math.abs(x) * 0.42, 5.1 + (HALF - Math.abs(x)) * 2.05) - 0.1;
      const foot = Math.abs(x) < DOOR ? HEAD - Math.max(0, Math.abs(x) - DOOR + 1) + 0.05 : 0.1;
      block(
        part,
        'wood',
        [0.02, top - foot, 0.02],
        [x, (top + foot) / 2, out - facing * 0.02],
        '#7d231d',
        detail,
      );
    }
    for (const [radius, colour] of [
      [0.62, PAINT.navy],
      [0.42, PAINT.white],
      [0.2, PAINT.red],
    ] as const) {
      part.add('gloss', new CylinderGeometry(radius, radius, 0.08 + (0.62 - radius) * 0.14, 36), {
        at: [0, 7.1, out + facing * 0.02],
        turn: [Math.PI / 2, 0, 0],
        colour,
      });
    }
    for (let index = 0; index < 11; index++)
      bulb(
        part,
        [
          -DOOR + 0.35 + index * ((DOOR * 2 - 0.7) / 10),
          index === 0 || index === 10 ? 5.4 : 6.15,
          out + facing * 0.08,
        ],
        0.07,
        detail,
      );
  }
}

function build(detail: Detail): Part {
  const part = new Part();
  part.box(
    'matte',
    [HALF * 2 + 0.6, 0.12, LONG + 0.7],
    { at: [0, 0.0, 0], colour: '#b7a27c' },
    1.5,
  );
  wall(part, LONG / 2, 1, detail);
  wall(part, -LONG / 2, -1, detail);
  // Gaps between the boards of the side walls let the light in.
  const boards = pick(detail, 40, 20, 5);
  for (const side of [-1, 1]) {
    for (let index = 0; index < boards; index++) {
      if (index % 9 === 4 && detail < 2) continue;
      part.box('wood', [0.1, 5.05, (LONG / boards) * 0.97], {
        at: [side * HALF, 2.55, LONG / 2 - ((index + 0.5) * LONG) / boards],
        colour: RED,
        vary: 0.13,
      });
    }
    part.box('wood', [0.16, 0.16, LONG], { at: [side * (HALF + 0.03), 1.0, 0], colour: WHITE });
    part.box('wood', [0.16, 0.16, LONG], { at: [side * (HALF + 0.03), 4.9, 0], colour: WHITE });
  }
  const [rows, across] = [pick(detail, 6, 3, 1), pick(detail, 20, 9, 1)];
  ROOF.slice(1).forEach(([bx, by], index) => {
    const [ax, ay] = ROOF[index] as Flat;
    const [wide, slope] = [Math.hypot(bx - ax, by - ay), Math.atan2(by - ay, bx - ax)];
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < across; column++) {
        const share = (row + 0.5) / rows;
        part.box(
          'wood',
          [wide / rows + 0.07, 0.07, (LONG + 0.8) / across - 0.012],
          {
            at: [
              ax + (bx - ax) * share,
              ay + (by - ay) * share,
              (LONG + 0.8) * ((column + 0.5) / across - 0.5),
            ],
            turn: [0, 0, slope - 0.05 * Math.sign(slope)],
            colour: SLATE,
            vary: 0.18,
          },
          4,
        );
      }
    }
  });
  // Frames and lamps inside, all outside the reach of a rider's arms.
  for (const z of [-3.6, 0, 3.6]) {
    for (const side of [-1, 1]) {
      beam(part, [side * (HALF - 0.2), 0, z], [side * (HALF - 0.2), 5.0, z], 0.24, TIMBER);
      beam(part, [side * (HALF - 0.2), 4.2, z], [side * 3.3, 6.2, z], 0.18, TIMBER);
      if (detail < 2) lantern(part, [side * (HALF - 0.55), 3.6, z], 0.5, detail);
    }
    beam(part, [-3.7, 6.2, z], [3.7, 6.2, z], 0.24, TIMBER);
  }
  // Hay on both sides, with some in the loft.
  for (const side of [-1, 1]) {
    for (let index = 0; index < 8; index++) {
      const z = -4.6 + index * 1.3;
      part.box('cloth', [0.95, 0.6, 1.2], {
        at: [side * 3.55, 0.36, z],
        colour: STRAW,
        vary: 0.12,
      });
      if (index % 3 !== 1)
        part.box('cloth', [0.9, 0.58, 1.15], {
          at: [side * 3.6, 0.95, z + 0.1],
          turn: [0, 0.08, 0],
          colour: STRAW,
          vary: 0.12,
        });
      if (detail < 2) {
        for (const shift of [-0.3, 0.3])
          part.box('cloth', [0.97, 0.62, 0.04], {
            at: [side * 3.55, 0.36, z + shift],
            colour: '#b08a3c',
          });
        part.add('cloth', clump([0.35, 0.12, 0.4], 10, 6, 0.2), {
          at: [side * 2.85, 0.08, z + 0.5],
          colour: '#e6c66c',
        });
      }
    }
  }
  // Air vents on the ridge, with a small propeller that decorates each one.
  for (const z of [-3, 3]) {
    block(part, 'wood', [0.8, 0.75, 0.8], [0, 8.6, z], WHITE, detail);
    part.add(
      'wood',
      cutout(
        polygon([
          [-0.62, 0],
          [0.62, 0],
          [0, 0.45],
        ]),
        1.1,
        detail,
      ),
      { at: [0, 8.95, z - 0.55], colour: SLATE },
    );
    if (detail < 2)
      for (const y of [8.45, 8.6, 8.75])
        block(part, 'wood', [0.84, 0.05, 0.6], [0, y, z], TIMBER, detail);
  }
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.6,
} satisfies ModelSource;
