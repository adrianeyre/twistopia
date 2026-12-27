import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { feather, pelicanHead, pool, ripple, skin, turned } from '../kit/boats.ts';
import { block } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { PAINT, bar, lantern, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob, coil } from '../kit/round.ts';
import { blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';

/** A pelican as big as a house. It stands across the channel, drying its wings, and hopes for fish. */
const [WHITE, SOFT, GREY, DARK] = ['#fbfaf5', '#dfe6ea', '#8d9aa8', '#46525f'];
const [BEAK, POUCH, NAVY] = ['#ff9a2e', '#ffc861', '#24507f'];
const [TIMBER, SEA, FOAM] = ['#a98a63', '#3b9cc0', '#eef8fb'];
const STAND = 1.6;

/** One wing, held half open, with its feathers hanging from the arm. */
function wing(part: Part, side: number, detail: Detail): void {
  const arm: Point[] = [
    [1.3, 7.1, 0.2],
    [2.5, 8.5, 0.1],
    [3.9, 9.1, -0.2],
    [4.7, 8.6, -0.5],
  ];
  const on = (share: number): Point => {
    const place = Math.min(2.999, share * 3);
    const index = Math.floor(place);
    const [a, b] = [arm[index] as Point, arm[index + 1] as Point];
    return a.map((value, axis) => value + ((b[axis] as number) - value) * (place - index)) as [
      number,
      number,
      number,
    ];
  };
  part.add(
    'gloss',
    tube(
      arm.map(([x, y, z]): Point => [side * x, y, z]),
      0.3,
      detail,
    ),
    { colour: WHITE },
  );
  part.add('gloss', blob(detail, 14), { at: [side * 4.72, 8.58, -0.5], size: 0.31, colour: WHITE });
  const row = (
    count: number,
    size: readonly [number, number],
    depth: number,
    colour: (share: number) => string,
  ) => {
    for (let index = 0; index < count; index++) {
      const share = index / (count - 1);
      const [x, y, z] = on(share);
      const reach = Math.max(0, share - 0.45) / 0.55;
      feather(
        part,
        [side * x, y, z + depth],
        [side * (0.12 + reach ** 1.5 * 0.85), -1, -0.16 - 0.1 * share],
        [side * 0.1, 0.1, 1],
        [size[0] * (0.82 + 0.3 * Math.sin(share * 2.6)), size[1]],
        colour(share),
        detail,
      );
    }
  };
  row(pick(detail, 15, 11, 6), [2.75, 0.52], -0.12, (share) => (share > 0.42 ? DARK : GREY));
  row(pick(detail, 14, 10, 5), [1.85, 0.5], 0.04, () => SOFT);
  if (detail < 2) row(pick(detail, 13, 9, 0), [1.05, 0.46], 0.18, () => WHITE);
}

/** A webbed foot on top of a cluster of mooring posts, and the leg above it. */
function leg(part: Part, side: number, detail: Detail): void {
  const x = side * 2.45;
  part.add(
    'gloss',
    tube(
      [
        [side * 1.1, 5.1, -0.5],
        [side * 2.05, 4.0, -0.95],
        [x, 2.8, -0.55],
        [x, STAND + 0.12, -0.15],
      ],
      0.19,
      detail,
    ),
    { colour: BEAK },
  );
  part.add('gloss', blob(detail, 14), { at: [side * 2.08, 3.95, -0.95], size: 0.29, colour: BEAK });
  const toes = [-0.62, 0, 0.62];
  part.add(
    'gloss',
    skin(
      pick(detail, 16, 8, 4),
      3,
      (u, v) => {
        const angle = (u * 2 - 1) * 0.62;
        const reach = v * (1.05 + 0.12 * Math.cos(u * Math.PI * 4));
        return [
          x + Math.sin(angle) * reach,
          STAND + 0.14 - v * 0.08,
          -0.2 + Math.cos(angle) * reach,
        ];
      },
      [x, -9, 0],
    ),
    { colour: '#ffb04f' },
  );
  for (const angle of toes) {
    const tip: Point = [x + Math.sin(angle) * 1.15, STAND + 0.09, -0.2 + Math.cos(angle) * 1.15];
    bar(part, 'gloss', [x, STAND + 0.16, -0.2], tip, 0.09, BEAK, detail);
    part.add('gloss', blob(detail, 10), { at: tip, size: 0.11, colour: DARK });
  }
  for (const [px, pz, high] of [
    [-0.42, 0.62, 0],
    [0.42, 0.62, 0],
    [-0.42, -0.2, 0],
    [0.42, -0.2, 0],
    [0, -0.85, 0.45],
  ] as const) {
    part.add('wood', new CylinderGeometry(0.4, 0.45, STAND + high, pick(detail, 16, 9, 6)), {
      at: [x + px, (STAND + high) / 2, pz],
      colour: TIMBER,
      vary: 0.12,
    });
  }
  for (const y of [0.75, 0.88, 1.01]) {
    if (detail === 2) break;
    part.add('cloth', new TorusGeometry(1, 0.055, 6, pick(detail, 34, 18, 8)), {
      at: [x, y, 0.02],
      turn: [Math.PI / 2, 0, 0],
      size: [0.88, 1.32, 1],
      colour: '#e2cda0',
    });
  }
  ripple(part, [x, 0.2, 0], 1.55, FOAM, detail);
}

/** A buoy that marks the way, with a lamp on top. */
function buoy(part: Part, [x, z]: readonly [number, number], colour: string, detail: Detail): void {
  turned(
    part,
    [
      [
        NAVY,
        [
          [0, 0],
          [0.55, 0],
          [0.62, 0.22],
        ],
      ],
      [
        colour,
        [
          [0.62, 0.22],
          [0.5, 0.62],
          [0.32, 0.9],
        ],
      ],
      [
        WHITE,
        [
          [0.32, 0.9],
          [0.24, 1.2],
        ],
      ],
      [
        colour,
        [
          [0.24, 1.2],
          [0.16, 1.55],
          [0, 1.55],
        ],
      ],
    ],
    pick(detail, 22, 12, 7),
    { at: [x, 0.1, z], turn: [0.08, 0, 0.1] },
  );
  part.add('bulb', blob(detail, 12), {
    at: [x - 0.15, 1.78, z + 0.12],
    size: 0.16,
    colour: PAINT.bulb,
  });
  ripple(part, [x, 0.2, z], 0.8, FOAM, detail);
}

function build(detail: Detail): Part {
  const part = new Part();
  pool(
    part,
    { half: [5.6, 4.65], water: SEA, foam: FOAM, rocks: ['#8a8f94', '#a9aca9'], gap: 1.7 },
    detail,
  );
  part.add(
    'gloss',
    sculpt(
      blend(
        0.7,
        egg([0, 6.25, -0.75], [1.85, 1.7, 2.6]),
        limb([0, 6.4, -2.6], [0, 6.6, -3.6], 0.8, 0.35),
        coil([
          [0, 6.7, 1.0, 1.15],
          [0, 7.5, 1.9, 0.72],
          [0, 8.5, 1.75, 0.5],
          [0, 9.35, 1.35, 0.46],
        ]),
        mirrored(limb([0.9, 5.3, -0.5], [1.5, 4.75, -0.8], 0.55, 0.3)),
      ),
      [-2.4, 4, -4.4],
      [2.4, 10.2, 3.2],
      pick(detail, 0.15, 0.28, 0.6),
      () => WHITE,
    ),
  );
  part.join(pelicanHead({ white: WHITE, beak: BEAK, pouch: POUCH, cap: [WHITE, NAVY] }, detail), {
    at: [0, 9.75, 1.5],
    turn: [0.3, 0, 0],
    size: 1.22,
  });
  // A fish that did not get away.
  const fish = new Part();
  fish.add('gloss', new SphereGeometry(1, pick(detail, 18, 10, 6), pick(detail, 12, 7, 4)), {
    size: [0.62, 0.24, 0.16],
    colour: (_, y) => (y > 0.05 ? '#4f8fc4' : '#d8ecf6'),
  });
  for (const lift of [-1, 1]) {
    feather(fish, [0.55, 0, 0], [1, lift * 0.75, 0], [0, 0, 1], [0.5, 0.24], '#4f8fc4', detail);
  }
  part.join(fish, { at: [0.42, 9.02, 3.25], turn: [0.2, -0.2, 0.25] });
  // Its short tail.
  for (let index = 0; index < pick(detail, 7, 7, 4); index++) {
    const lean = (index - 3) * 0.2;
    feather(part, [lean, 6.65, -3.2], [lean, 0.25, -1], [0, 1, 0.2], [1.4, 0.42], GREY, detail);
  }
  for (const side of [-1, 1]) {
    wing(part, side, detail);
    leg(part, side, detail);
  }
  buoy(part, [-4.1, 2.9], '#e8503a', detail);
  buoy(part, [4.2, -2.9], '#3fa35a', detail);
  // A landing stage, with the day's catch and a lamp.
  if (detail < 2) {
    for (let plank = 0; plank < 7; plank++) {
      block(
        part,
        'wood',
        [0.36, 0.1, 1.7],
        [3.75 + plank * 0.3 - 0.4, 0.85, 3.1],
        '#c9a878',
        detail,
      );
    }
    for (const [x, z] of [
      [3.35, 2.4],
      [3.35, 3.8],
      [5.1, 2.4],
      [5.1, 3.8],
    ] as const) {
      bar(part, 'wood', [x, 0.05, z], [x, 1.15, z], 0.12, TIMBER, detail);
    }
    block(part, 'wood', [0.85, 0.42, 0.6], [4.4, 1.12, 3.3], '#7fb4d6', detail, [0, 0.2, 0]);
    for (let index = 0; index < 6; index++) {
      part.add('gloss', blob(detail, 10), {
        at: [4.12 + (index % 3) * 0.26, 1.36, 3.2 + Math.floor(index / 3) * 0.22],
        turn: [0, index, 0.3],
        size: [0.24, 0.08, 0.09],
        colour: index % 2 ? '#8fb9d4' : '#c9dde8',
      });
    }
    bar(part, 'metal', [5.1, 1.1, 3.8], [5.1, 3.1, 3.8], 0.06, NAVY, detail);
    lantern(part, [5.1, 3.25, 3.8], 0.5, detail);
  }
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.45,
} satisfies ModelSource;
