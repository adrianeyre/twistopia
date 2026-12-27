import { CylinderGeometry } from 'three';
import type { Point } from '../kit/coaster.ts';
import { bar, barrel, beam, flag, lantern, rounded, tube } from '../kit/fairground.ts';
import { ALBATROSS, buoy, crate, foam, ratlines, squareSail } from '../kit/harbour.ts';
import { birdHead } from '../kit/hanging.ts';
import { lettering } from '../kit/letters.ts';
import { ground } from '../kit/masonry.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { coil, pebbles, sand } from '../kit/wild.ts';

/**
 * A tall ship that ran aground with holes in its stern and its bow. The train flies in at one and
 * out at the other, through the hold: the rails are 3 m up, and the deck above them is 5.9 m up.
 */
const [NAVY, WHITE, RED, BRASS, OAK, DECK] = [
  '#1f3b57',
  '#f4f3ec',
  '#c23b32',
  '#e0b04a',
  '#8a6240',
  '#c09a66',
];
const [STERN, BOW] = [13, -13.6];
const FLOOR = 5.9;
const [HOLE, TALL] = [2.35, 5.35];

/** Half the width of the hull at a place along it, for a height from the keel at 0 to the rail at 1. */
const beamAt = (z: number, up: number): number => {
  const widest =
    z > 5
      ? 4.75 - 0.75 * ((z - 5) / 8) ** 2
      : z > -4
        ? 4.75
        : 4.75 * Math.sqrt(Math.max(0, 1 - ((-4 - z) / 9.6) ** 2.4));
  return (
    widest *
    (0.7 + 0.3 * Math.sin(Math.min(1, up * 1.5) * (Math.PI / 2))) *
    (up > 0.72 ? 1 - (up - 0.72) * 0.16 : 1)
  );
};
const railAt = (z: number): number =>
  7.1 + (z > 4 ? Math.min(1.9, (z - 4) * 0.5) : 0) + (z < -6 ? (-6 - z) * 0.17 : 0);

function hull(part: Part, detail: Detail): void {
  const [long, strakes] = [pick(detail, 34, 20, 15), pick(detail, 16, 10, 6)];
  for (let step = 0; step < long; step++)
    for (let strake = 0; strake < strakes; strake++) {
      const at = (along: number, up: number): Point => {
        const z = STERN + (BOW - STERN) * along;
        return [beamAt(z, up), 0.05 + up * railAt(z), z];
      };
      const [a, b] = [at(step / long, strake / strakes), at((step + 1) / long, strake / strakes)];
      const [c, d] = [
        at(step / long, (strake + 1) / strakes),
        at((step + 1) / long, (strake + 1) / strakes),
      ];
      const [x, y] = [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + d[1]) / 2];
      // Nothing is left of the bow where the train comes out, and it broke unevenly.
      if (
        x < HOLE + 0.32 + 0.22 * Math.sin(step * 2.3 + strake) &&
        y < TALL + 0.25 * Math.sin(strake + step)
      )
        continue;
      const up = strake / strakes;
      const colour =
        up < 0.3
          ? RED
          : up < 0.36
            ? WHITE
            : up > 0.6 && up < 0.76
              ? WHITE
              : up > 0.93
                ? BRASS
                : NAVY;
      for (const side of [-1, 1]) {
        const centre: Point = [side * x, y, (a[2] + d[2]) / 2];
        const yaw = Math.atan2(b[0] - a[0] + d[0] - c[0], b[2] - a[2] + d[2] - c[2]);
        const lean = Math.atan2(c[0] - a[0], c[1] - a[1]);
        const size: Point = [
          0.16,
          Math.hypot(c[0] - a[0], c[1] - a[1]) - (detail < 2 ? 0.025 : 0),
          Math.hypot(b[0] - a[0], b[2] - a[2]) + 0.05,
        ];
        part.box(
          'wood',
          size,
          {
            at: centre,
            turn: [0, side * (yaw > Math.PI / 2 ? yaw - Math.PI : yaw), side * -lean],
            colour,
            vary: detail < 2 ? 0.1 : 0,
          },
          9,
        );
      }
    }
}

function ship(detail: Detail): Part {
  const part = new Part();
  ground(part, [6.3, 14.8], ['#5fa8c4', '#4f97b8'], detail, 0.1);
  part.add('water', new CylinderGeometry(5.9, 5.9, 0.05, pick(detail, 48, 26, 12)), {
    at: [0, 0.12, 0],
    size: [1, 1, 2.42],
    colour: '#5fb8d0',
  });
  sand(part, [0, 0.08, -1], [4.4, 0.3, 12.5], detail);
  hull(part, detail);
  // The deck: a floor of planks that gets narrower towards the bow, on beams over the hold.
  const planks = pick(detail, 26, 15, 8);
  for (let index = 0; index < planks; index++) {
    const z = STERN - 0.2 - ((index + 0.5) / planks) * (STERN - BOW - 0.9);
    const wide = beamAt(z, 0.8) * 2 - 0.12;
    if (wide > 0.3)
      part.box('wood', [wide, 0.12, (STERN - BOW - 0.9) / planks - 0.02], {
        at: [0, FLOOR, z],
        colour: DECK,
        vary: 0.12,
      });
  }
  for (const z of [11.8, 8, 4, 0, -4, -8]) {
    const wide = beamAt(z, 0.75) - 0.1;
    beam(part, [-wide, FLOOR - 0.22, z], [wide, FLOOR - 0.22, z], 0.3, OAK);
    if (detail === 2) continue;
    for (const side of [-1, 1]) {
      part.add(
        'wood',
        tube(
          [
            [side * (beamAt(z, 0.05) - 0.28), 0.3, z],
            [side * (beamAt(z, 0.4) - 0.34), 3, z],
            [side * (beamAt(z, 0.75) - 0.16), FLOOR - 0.2, z],
          ],
          0.15,
          detail,
        ),
        { colour: OAK },
      );
      beam(
        part,
        [side * (wide - 0.05), FLOOR - 1.35, z],
        [side * (wide - 1.1), FLOOR - 0.3, z],
        0.2,
        OAK,
      );
    }
  }
  // A raised deck at the stern, with the captain's windows under it.
  const high = 7.7;
  for (let index = 0; index < pick(detail, 8, 5, 3); index++) {
    const count = pick(detail, 8, 5, 3);
    const z = STERN - 0.1 - ((index + 0.5) / count) * 4.4;
    part.box('wood', [beamAt(z, 0.95) * 2 - 0.1, 0.12, 4.4 / count - 0.02], {
      at: [0, high, z],
      colour: DECK,
      vary: 0.12,
    });
  }
  part.box('wood', [beamAt(8.4, 0.9) * 2 - 0.2, high - FLOOR, 0.14], {
    at: [0, (high + FLOOR) / 2, 8.55],
    colour: WHITE,
  });
  part.box('wood', [1, 1.5, 0.1], { at: [0, FLOOR + 0.8, 8.44], colour: RED });
  for (const side of [-1, 1])
    part.box('glow', [0.7, 0.6, 0.06], { at: [side * 2, FLOOR + 1, 8.46], colour: '#ffe07a' });
  const stern = STERN + 0.05;
  const wide = beamAt(STERN, 0.9);
  part.box('wood', [wide * 2, railAt(STERN) - TALL - 0.2, 0.2], {
    at: [0, (railAt(STERN) + TALL + 0.2) / 2, stern],
    colour: NAVY,
  });
  for (const y of [TALL + 0.3, 6.95, railAt(STERN)])
    part.add('gold', rounded([wide * 2 + 0.25, 0.14, 0.34], 0.05, detail), {
      at: [0, y, stern + 0.02],
      colour: BRASS,
    });
  // What is left of the planks beside the hole.
  for (const side of [-1, 1])
    for (let board = 0; board < 7; board++) {
      const end = HOLE + 0.12 + 0.3 * Math.abs(Math.sin(board * 2.3 + side));
      const out = beamAt(STERN, (board * 0.76 + 0.4) / 9) - 0.02;
      if (out > end)
        part.box('wood', [out - end, 0.74, 0.16], {
          at: [(side * (out + end)) / 2, 0.42 + board * 0.76, stern],
          colour: board < 3 ? RED : NAVY,
          vary: 0.12,
        });
    }
  for (let window = 0; window < 5; window++) {
    const x = (window - 2) * 1.38;
    part.box('glow', [0.86, 0.92, 0.08], { at: [x, 6.28, stern + 0.1], colour: '#ffe07a' });
    if (detail === 2) continue;
    part.add('gold', rounded([1.02, 0.1, 0.12], 0.03, detail), {
      at: [x, 6.8, stern + 0.13],
      colour: BRASS,
    });
    for (const shift of [-0.47, 0, 0.47])
      part.box('wood', [0.07, 0.96, 0.07], { at: [x + shift, 6.28, stern + 0.14], colour: WHITE });
    part.box('wood', [0.92, 0.06, 0.07], { at: [x, 6.28, stern + 0.14], colour: WHITE });
  }
  if (detail < 2)
    part.join(
      lettering('ALBATROSS', { high: 0.72, colour: '#f6d98a', stroke: 0.2, deep: 0.08 }, detail),
      { at: [0, 7.55, stern + 0.1] },
    );
  for (const x of [-2.9, 0, 2.9]) lantern(part, [x, railAt(STERN) + 0.05, stern], 0.85, detail);
  // Rails along the top of the sides, and gun ports that now only hold lamps.
  for (const side of [-1, 1]) {
    const line = Array.from({ length: 12 }, (_, index): Point => {
      const z = STERN + ((BOW + 0.35 - STERN) * index) / 11;
      return [side * beamAt(z, 1), railAt(z) + 0.1, z];
    });
    part.add('wood', tube(line, 0.13, detail), { colour: OAK });
    for (const z of [6.4, 3.4, 0.4, -2.6, -5.6]) {
      const x = side * (beamAt(z, 0.66) + 0.1);
      part.box('wood', [0.08, 0.72, 0.8], { at: [x, 4.75, z], colour: RED });
      part.box('glow', [0.1, 0.5, 0.56], { at: [x, 4.75, z], colour: '#ffcf6a' });
    }
  }
  // Three masts stand on the deck, over the heads of the riders.
  const masts: readonly (readonly [
    z: number,
    top: number,
    sails: readonly (readonly [number, number, number, number])[],
  ])[] = [
    [
      8.6,
      18.6,
      [
        [14.6, 4.6, 6, 3.6],
        [17.6, 3.4, 4.4, 2.6],
      ],
    ],
    [
      1.2,
      23,
      [
        [14, 7.4, 9.2, 4.6],
        [18.6, 6, 7.2, 4.1],
        [21.9, 4, 5.8, 2.8],
      ],
    ],
    [
      -6.4,
      20.4,
      [
        [13, 6.4, 7.6, 4.2],
        [16.8, 5, 6.2, 3.3],
        [19.5, 3.4, 4.8, 2.3],
      ],
    ],
  ];
  masts.forEach(([z, top, sails], index) => {
    const foot = index === 0 ? high : FLOOR;
    part.add('wood', new CylinderGeometry(0.12, 0.27, top - foot, pick(detail, 14, 9, 5)), {
      at: [0, (top + foot) / 2, z],
      colour: '#a37a4a',
    });
    part.add('gold', new CylinderGeometry(0.36, 0.36, 0.2, pick(detail, 14, 9, 5)), {
      at: [0, foot + 0.16, z],
      colour: BRASS,
    });
    for (const [row, [y, upper, lower, tall]] of sails.entries())
      squareSail(
        part,
        [0, y, z - 0.32],
        [upper, lower, tall],
        {
          cloth: '#fbf5e4',
          ...(index === 1 && row === 0 ? { stripe: RED } : {}),
          belly: 1.15 - row * 0.2,
        },
        detail,
      );
    const nest = top - (index === 1 ? 4.9 : 4.1);
    if (index !== 0) {
      part.add('wood', new CylinderGeometry(0.72, 0.52, 0.7, pick(detail, 14, 9, 6), 1), {
        at: [0, nest + 0.5, z + 0.16],
        colour: OAK,
      });
      part.add('gold', new CylinderGeometry(0.76, 0.76, 0.08, pick(detail, 14, 9, 6)), {
        at: [0, nest + 0.85, z + 0.16],
        colour: BRASS,
      });
    }
    for (const side of [-1, 1])
      ratlines(
        part,
        [side * (beamAt(z, 1) - 0.05), railAt(z), z + 0.7],
        [side * 0.3, nest + 0.2, z + 0.2],
        2,
        detail,
      );
    flag(part, [0, top - 0.1, z], 0.95, index === 1 ? NAVY : RED, detail);
  });
  // The bowsprit with its small sail, and a white bird carved under it.
  const spike: Point = [0, 9.6, -14.8];
  bar(part, 'wood', [0, 6.6, -9.8], spike, 0.2, '#a37a4a', detail);
  bar(part, 'matte', spike, [0, 19.6, -6.5], 0.035, '#5d4c38', 2);
  bar(part, 'matte', [0, 22, 1.2], [0, 19.4, -6.4], 0.03, '#5d4c38', 2);
  bar(part, 'matte', [0, 22, 1.2], [0, 17.8, 8.6], 0.03, '#5d4c38', 2);
  bar(part, 'matte', [0, 17.8, 8.6], [0, railAt(STERN), STERN], 0.03, '#5d4c38', 2);
  part.join(birdHead({ ...ALBATROSS, neck: [0, -0.5, 0.75], material: 'gloss' }, detail), {
    at: [0, 7.4, -13.7],
    size: 1.5,
  });
  // The hold is still full, on both sides of the rails.
  for (const [x, z, size] of [
    [2.8, 10.4, 1],
    [2.8, 9.2, 0.9],
    [-2.8, 6.6, 0.9],
    [-2.8, 5.4, 0.9],
    [2.8, 1.6, 1],
    [-2.8, -1.2, 1],
  ] as const)
    barrel(part, [x, 0.25, z], size, detail);
  for (const [x, y, z, size, turn] of [
    [-2.8, 0.25, 10.2, 0.95, 0.1],
    [-2.8, 1.2, 10.3, 0.85, 0.4],
    [2.8, 0.25, 5.4, 1, -0.1],
    [2.8, 1.25, 5.3, 0.8, 0.5],
    [-2.8, 0.25, 2.2, 0.95, 0.15],
    [2.8, 0.25, -2.6, 1, 0.3],
  ] as const)
    crate(part, [x, y, z], size, turn, detail);
  if (detail < 2) {
    coil(part, [2, FLOOR + 0.08, 4.6], 0.55, 0.07, detail);
    barrel(part, [-2.7, FLOOR + 0.06, 5.8], 0.8, detail);
    crate(part, [2.4, FLOOR + 0.06, -2.6], 0.9, 0.3, detail);
    for (const z of [6, 2, -2, -6])
      for (const side of [-1, 1])
        lantern(part, [side * (beamAt(z, 0.7) - 0.75), FLOOR - 0.95, z], 0.42, detail);
  }
  for (const [x, z, colour, lean] of [
    [5.5, -10.6, RED, 0.12],
    [-5.5, -11.4, '#4a9a5a', -0.1],
  ] as const)
    buoy(part, [x, 0.12, z], 1.05, colour, lean, detail);
  if (detail < 2)
    for (const side of [-1, 1])
      foam(
        part,
        Array.from({ length: 10 }, (_, index): Point => {
          const z = STERN - 0.4 - index * 2.35;
          return [side * (beamAt(z, 0.03) + 0.28 + 0.12 * Math.sin(index * 2)), 0.17, z];
        }),
        0.09,
        detail,
      );
  pebbles(
    part,
    Array.from(
      { length: 18 },
      (_, index) =>
        [
          (index % 2 ? 1 : -1) * (1.6 + (index % 5) * 0.3),
          -11 + index * 1.35,
          0.16 + (index % 3) * 0.07,
        ] as const,
    ),
    ['#a89c86', '#8f8676', '#c2b79e'],
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: ship(detail) }),
  shading: 0.45,
} satisfies ModelSource;
