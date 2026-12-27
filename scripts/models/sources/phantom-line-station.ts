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
  crest,
  gable,
  platform,
  roof,
} from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import { PAINT, bar, finial, lathe, rounded, tube } from '../kit/fairground.ts';
import { conductor, nameOver, rough } from '../kit/indoor.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [GREEN, CREAM, BRICK, SLATE, SPIRIT] = [
  '#24493f',
  '#ded4b2',
  '#7c4a3c',
  '#46545c',
  '#8effd2',
];
const LINE: readonly Flat[] = [
  [LEFT - 0.35, EAVES],
  [MIDDLE - 0.95, EAVES + 1.05],
  [MIDDLE + 0.95, EAVES + 1.05],
  [RIGHT + 0.35, EAVES],
];
/** Raised glass along the middle, to let out the smoke. */
const LANTERN: readonly Flat[] = [
  [MIDDLE - 1.1, EAVES + 1.62],
  [MIDDLE, EAVES + 2.15],
  [MIDDLE + 1.1, EAVES + 1.62],
];

/** A round clock with two faces, which stopped at midnight. It hangs from its bracket. */
function clock(part: Part, [x, y, z]: Point, detail: Detail): void {
  const round = pick(detail, 30, 18, 9);
  part.add('gloss', new CylinderGeometry(0.44, 0.44, 0.2, round), {
    at: [x, y, z],
    turn: [Math.PI / 2, 0, 0],
    colour: GREEN,
  });
  for (const face of [-1, 1]) {
    part.add('glow', new CylinderGeometry(0.37, 0.37, 0.02, round), {
      at: [x, y, z + face * 0.105],
      turn: [Math.PI / 2, 0, 0],
      colour: '#dff5e6',
    });
    if (detail === 2) continue;
    part.add('gold', new TorusGeometry(0.4, 0.03, 8, round), {
      at: [x, y, z + face * 0.11],
      colour: PAINT.brass,
    });
    for (let hour = 0; hour < 12; hour++) {
      const angle = (hour / 12) * Math.PI * 2;
      block(
        part,
        'gloss',
        [0.022, 0.07, 0.01],
        [x + Math.sin(angle) * 0.31, y + Math.cos(angle) * 0.31, z + face * 0.12],
        '#1b2423',
        detail,
        [0, 0, -angle],
      );
    }
    block(
      part,
      'gloss',
      [0.03, 0.2, 0.012],
      [x + 0.012, y + 0.09, z + face * 0.124],
      '#1b2423',
      detail,
    );
    block(
      part,
      'gloss',
      [0.022, 0.29, 0.012],
      [x - 0.02, y + 0.13, z + face * 0.128],
      '#1b2423',
      detail,
      [0, 0, 0.06],
    );
  }
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#6a6458',
      floor: 'slabs',
      deck: '#a59d8b',
      skirt: BRICK,
      skirtMaterial: 'matte',
      line: CREAM,
      step: '#918a7a',
      desk: GREEN,
    },
    detail,
  );
  // Iron columns with rings, leafy tops and curling brackets.
  bays(6).forEach((z) => {
    for (const x of POST_X) {
      const inward = x === LEFT ? 1 : -1;
      part.add(
        'gloss',
        lathe(
          [
            [0.16, 0],
            [0.16, 0.3],
            [0.1, 0.42],
            [0.085, 1.4],
            [0.12, 1.46],
            [0.085, 1.54],
            [0.075, EAVES - 0.8],
            [0.13, EAVES - 0.62],
            [0.17, EAVES - 0.4],
            [0.17, EAVES - 0.05],
            [0, EAVES - 0.05],
          ],
          pick(detail, 14, 8, 5),
        ),
        { at: [x, 0.05, z], colour: GREEN },
      );
      if (detail === 2) continue;
      part.add('gold', new TorusGeometry(0.11, 0.022, 6, 14), {
        at: [x, 1.51, z],
        turn: [Math.PI / 2, 0, 0],
        colour: PAINT.brass,
      });
      part.add(
        'gloss',
        tube(
          [
            [x, EAVES - 0.7, z],
            [x + inward * 0.42, EAVES - 0.62, z],
            [x + inward * 0.86, EAVES - 0.3, z],
            [x + inward * 0.95, EAVES + 0.26, z],
          ],
          0.035,
          detail,
        ),
        { colour: GREEN },
      );
      part.add('gloss', new TorusGeometry(0.17, 0.022, 6, 18), {
        at: [x + inward * 0.34, EAVES - 0.32, z],
        colour: GREEN,
      });
    }
    bar(
      part,
      'gloss',
      [LEFT, EAVES - 0.02, z],
      [RIGHT - 0.1, EAVES - 0.02, z],
      0.05,
      GREEN,
      detail,
    );
    if (detail < 2)
      bar(part, 'gloss', [MIDDLE, EAVES, z], [MIDDLE, EAVES + 1.04, z], 0.035, GREEN, detail);
  });
  roof(
    part,
    { line: LINE, material: 'matte', colour: SLATE, tile: 0.42, rows: 3.2, vary: 0.2 },
    detail,
  );
  // The glass has gone green with age, and something glows behind it.
  for (const side of [-1, 1]) {
    const x = MIDDLE + side * 0.92;
    part.box(
      'glow',
      [0.05, 0.55, LENGTH - 0.6],
      { at: [x, EAVES + 1.34, -LENGTH / 2], colour: '#4fae8c' },
      4,
    );
    for (let index = 0; index <= pick(detail, 24, 12, 4); index++) {
      const z = -0.3 - (index * (LENGTH - 0.6)) / pick(detail, 24, 12, 4);
      block(part, 'gloss', [0.1, 0.6, 0.07], [x, EAVES + 1.34, z], GREEN, detail);
    }
  }
  roof(
    part,
    {
      line: LANTERN,
      material: 'matte',
      colour: SLATE,
      tile: 0.42,
      rows: 3.2,
      vary: 0.2,
      from: -0.1,
      to: -LENGTH + 0.1,
    },
    detail,
  );
  for (const [z, facing] of [
    [0.02, 1],
    [-LENGTH - 0.02, -1],
  ] as const) {
    gable(part, LINE, z, 'gloss', CREAM, detail);
    gable(
      part,
      [[MIDDLE - 0.95, EAVES + 1.05], ...LANTERN, [MIDDLE + 0.95, EAVES + 1.05]],
      z - facing * 0.25,
      'gloss',
      CREAM,
      detail,
    );
    finial(part, [MIDDLE, EAVES + 2.12, z - facing * 0.25], 0.34, detail);
    if (detail === 2) continue;
    // A fan of glass in each end.
    for (let ray = 0; ray <= 6; ray++) {
      const angle = (ray / 6) * Math.PI;
      bar(
        part,
        'gloss',
        [MIDDLE, EAVES + 0.14, z + facing * 0.08],
        [MIDDLE + Math.cos(angle) * 0.85, EAVES + 0.14 + Math.sin(angle) * 0.78, z + facing * 0.08],
        0.022,
        GREEN,
        detail,
      );
    }
    part.add('glow', new CylinderGeometry(0.85, 0.85, 0.04, 30, 1, false, 0, Math.PI), {
      at: [MIDDLE, EAVES + 0.14, z + facing * 0.05],
      turn: [Math.PI / 2, Math.PI / 2, 0],
      size: [0.92, 1, 1],
      colour: '#4fae8c',
    });
  }
  // Pointed boards hang all the way along both edges.
  const teeth = pick(detail, 60, 30, 6);
  for (const x of [LEFT - 0.36, RIGHT + 0.36]) {
    for (let tooth = 0; tooth < teeth; tooth++) {
      const wide = LENGTH / teeth;
      part.add(
        'gloss',
        cutout(
          polygon([
            [-wide / 2, 0.16],
            [wide / 2, 0.16],
            [wide / 2, -0.12],
            [0, -0.3],
            [-wide / 2, -0.12],
          ]),
          0.04,
          detail,
        ),
        {
          at: [x + 0.02, EAVES, -(tooth + 0.5) * wide],
          turn: [0, -Math.PI / 2, 0],
          colour: tooth % 2 ? CREAM : GREEN,
        },
      );
    }
  }
  nameOver(
    part,
    'PHANTOM LINE',
    {
      at: [RIGHT + 0.16, EAVES + 0.92, -LENGTH / 2],
      height: 0.72,
      colour: SPIRIT,
      board: '#1c3932',
      edge: PAINT.brass,
    },
    detail,
  );
  if (detail < 2) {
    for (const z of [-6.4, -11.6])
      bar(
        part,
        'gloss',
        [RIGHT + 0.02, EAVES + 0.9, z],
        [MIDDLE + 1.6, EAVES + 0.75, z],
        0.035,
        GREEN,
        detail,
      );
  }
  clock(part, [2.6, EAVES - 0.62, -9], detail);
  bar(part, 'gloss', [2.6, EAVES - 0.2, -9], [2.6, EAVES + 0.5, -9], 0.025, GREEN, detail);
  if (detail < 2) {
    // Gas lamps with a cold flame.
    for (let index = 0; index < 6; index++) {
      const z = -1.6 - index * 2.95;
      bar(part, 'gloss', [2.6, EAVES + 0.5, z], [2.6, EAVES - 0.32, z], 0.014, GREEN, detail);
      part.add('glow', new SphereGeometry(0.14, 14, 10), {
        at: [2.6, EAVES - 0.45, z],
        colour: '#c5ffe6',
      });
      part.add(
        'gold',
        lathe(
          [
            [0.2, 0],
            [0.09, 0.09],
            [0.03, 0.16],
            [0, 0.16],
          ],
          14,
        ),
        { at: [2.6, EAVES - 0.38, z], colour: PAINT.brass },
      );
    }
    // Trunks and cases that nobody ever came back for.
    const cases: readonly (readonly [Point, Point, string])[] = [
      [[3.85, TOP + 0.2, -7.1], [0.5, 0.4, 0.8], '#7a4a2c'],
      [[3.85, TOP + 0.52, -7.05], [0.4, 0.24, 0.6], '#8c5f3a'],
      [[3.9, TOP + 0.17, -1.1], [0.42, 0.34, 0.66], '#4f3a5c'],
      [[3.86, TOP + 0.44, -1.12], [0.3, 0.2, 0.46], '#96693c'],
    ];
    for (const [at, size, colour] of cases) {
      part.add('wood', rounded(size, 0.04, detail), {
        at,
        turn: [0, rough(at[2], 1) * 0.16, 0],
        colour,
      });
      for (const shift of [-0.28, 0.28])
        block(
          part,
          'gold',
          [size[0] + 0.02, size[1] + 0.02, 0.05],
          [at[0], at[1], at[2] + shift * size[2]],
          PAINT.brass,
          detail,
        );
    }
    // A bench under an old map of the line.
    for (const z of [-10.6, -11.9])
      bar(part, 'gloss', [3.9, TOP, z], [3.9, TOP + 0.42, z], 0.03, GREEN, detail);
    block(part, 'wood', [0.42, 0.06, 1.7], [3.88, TOP + 0.45, -11.25], '#7a5a3c', detail);
  }
  // The conductor sees everyone off, from the quiet end of the platform.
  part.join(conductor(SPIRIT, detail), {
    at: [3.75, TOP + 0.05, -16.7],
    turn: [0, -Math.PI / 2 - 0.35, 0],
    size: 1.12,
  });
  // A round window over the roof, with a lamp in it.
  crest(
    part,
    (sign) => {
      sign.add('gloss', new CylinderGeometry(0.62, 0.62, 0.16, pick(detail, 28, 16, 9)), {
        turn: [Math.PI / 2, 0, 0],
        colour: GREEN,
      });
      for (const face of [-1, 1]) {
        sign.add('glow', new CylinderGeometry(0.5, 0.5, 0.02, pick(detail, 28, 16, 9)), {
          at: [0, 0, face * 0.09],
          turn: [Math.PI / 2, 0, 0],
          colour: SPIRIT,
        });
        if (detail === 2) continue;
        // The front of an engine: a ring of rivets, and a lamp in the middle.
        sign.add('gloss', new CylinderGeometry(0.2, 0.2, 0.05, 18), {
          at: [0, 0, face * 0.12],
          turn: [Math.PI / 2, 0, 0],
          colour: GREEN,
        });
        for (let spoke = 0; spoke < 8; spoke++) {
          const angle = (spoke / 8) * Math.PI * 2;
          bar(
            sign,
            'gloss',
            [0, 0, face * 0.11],
            [Math.cos(angle) * 0.52, Math.sin(angle) * 0.52, face * 0.11],
            0.024,
            GREEN,
            detail,
          );
        }
        sign.add('gold', new TorusGeometry(0.56, 0.05, 8, 30), {
          at: [0, 0, face * 0.09],
          colour: PAINT.brass,
        });
      }
    },
    [MIDDLE, EAVES + 2.72, -LENGTH + 0.27],
  );
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.55,
} satisfies ModelSource;
