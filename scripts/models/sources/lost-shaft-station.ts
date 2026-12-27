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
import { ENDS, backWall, creeper, globe, mushrooms, spiral, wire } from '../kit/coasters.ts';
import { bar, barrel, beam, lantern } from '../kit/fairground.ts';
import { fern } from '../kit/landscape.ts';
import { lettering, lettersWide } from '../kit/letters.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';

const [GREY, DARK, PALE, TEAL, RUST] = ['#8f8263', '#5f5542', '#a89a76', '#5f7f78', '#8f5638'];
const MOSS = ['#6f8f4a', '#5d7f42', '#86a358'] as const;

/** The same number every time for the same board, from 0 to 1. */
const odd = (index: number, salt: number): number => {
  const wave = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return wave - Math.floor(wave);
};
/** The ridge has sunk in the middle. */
const ridge = (z: number): number =>
  EAVES + 1.62 - Math.sin((Math.min(LENGTH, Math.max(0, -z)) / LENGTH) * Math.PI) * 0.42;

/** Old boards laid from the ridge to the eaves. Some have slipped, and some have gone. */
function boards(part: Part, detail: Detail): void {
  const count = pick(detail, 52, 26, 9);
  const wide = (LENGTH + 0.3) / count;
  for (const [side, eave] of [
    [-1, LEFT - 0.4],
    [1, RIGHT + 0.4],
  ] as const) {
    for (let index = 0; index < count; index++) {
      const z = 0.15 - (index + 0.5) * wide;
      if (detail < 2 && index > 1 && index < count - 2 && odd(index, side) < 0.11) continue;
      const slip = detail < 2 && odd(index, side + 5) < 0.18 ? 0.22 : 0;
      const top = ridge(z) + 0.1;
      const [run, fall] = [Math.abs(eave - MIDDLE), top - EAVES - 0.02];
      const long = Math.hypot(run, fall);
      const slope = Math.atan2(fall, run);
      const middle: Point = [
        (MIDDLE + eave) / 2 + side * slip * Math.cos(slope),
        (top + EAVES + 0.02) / 2 - slip * Math.sin(slope) + odd(index, 3) * 0.03,
        z,
      ];
      const mossy = odd(index, side + 9) < 0.2;
      part.box(
        'wood',
        [long, 0.055, wide * 0.97],
        {
          at: middle,
          turn: [(odd(index, 7) - 0.5) * 0.05, (odd(index, 8) - 0.5) * 0.02, -side * slope],
          colour: mossy ? '#7f8a58' : ([GREY, PALE, '#82765a'][index % 3] ?? GREY),
          vary: 0.12,
        },
        1,
      );
    }
  }
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#6b6655',
      floor: 'boards',
      deck: '#a39572',
      skirt: DARK,
      line: '#a8f0d8',
      step: GREY,
      desk: TEAL,
    },
    detail,
  );
  backWall(
    part,
    { material: 'wood', colours: [GREY, '#7f7356', PALE], boards: 40, top: 1.1, cap: DARK },
    detail,
  );
  for (const [index, z] of bays(6).entries()) {
    for (const x of POST_X) {
      beam(part, [x, 0.05, z], [x, EAVES, z], 0.21, DARK);
      if (detail === 2) continue;
      const inward = x === LEFT ? 1 : -1;
      beam(part, [x, EAVES - 0.65, z], [x + inward * 0.7, EAVES + 0.04, z], 0.12, GREY);
    }
    beam(part, [LEFT, EAVES + 0.08, z], [RIGHT - 0.1, EAVES + 0.08, z], 0.17, DARK);
    if (detail === 2) continue;
    beam(part, [MIDDLE, EAVES + 0.08, z], [MIDDLE, ridge(z), z], 0.14, GREY);
    for (const [side, eave] of [
      [-1, LEFT - 0.2],
      [1, RIGHT + 0.2],
    ] as const) {
      beam(part, [eave, EAVES + 0.02, z], [MIDDLE - side * 0.04, ridge(z), z], 0.13, DARK);
    }
    if (index % 2) mushrooms(part, [RIGHT - 0.1, EAVES + 0.17, z + 0.02], 0.24, detail);
  }
  for (const x of POST_X) beam(part, [x, EAVES, -0.05], [x, EAVES, -LENGTH + 0.05], 0.18, DARK);
  const back = Array.from({ length: 7 }, (_, index) => -(index * LENGTH) / 6);
  back.slice(1).forEach((z, index) => {
    const before = back[index] as number;
    beam(part, [MIDDLE, ridge(before) + 0.12, before], [MIDDLE, ridge(z) + 0.12, z], 0.2, DARK);
  });
  boards(part, detail);
  // Moss has settled on the roof, and mushrooms have settled on the moss.
  const cushions = pick(detail, 14, 7, 3);
  for (let index = 0; index < cushions; index++) {
    const side = index % 2 ? 1 : -1;
    const z = -0.9 - odd(index, 21) * (LENGTH - 1.8);
    const share = 0.2 + odd(index, 22) * 0.6;
    const x = MIDDLE + side * share * (RIGHT + 0.4 - MIDDLE);
    const y = ridge(z) + 0.1 - share * (ridge(z) + 0.08 - EAVES);
    const size = 0.35 + odd(index, 23) * 0.35;
    part.add(
      'leaf',
      clump([size, 0.13, size * 1.3], pick(detail, 12, 7, 5), pick(detail, 7, 5, 3), 0.2),
      {
        at: [x, y + 0.02, z],
        turn: [0, 0, -side * 0.45],
        colour: MOSS[index % 3] ?? MOSS[0],
      },
    );
    if (index % 3 === 0) mushrooms(part, [x, y + 0.08, z], 0.36, detail);
  }
  for (const [z, facing] of ENDS) {
    const front = z + facing * 0.1;
    const tall = ridge(z) - EAVES;
    // The gable is patched with whatever was near.
    const count = pick(detail, 5, 5, 3);
    for (let row = 0; row < count; row++) {
      const low = (row / count) * tall;
      const half = (RIGHT - LEFT) * 0.5 * (1 - (row + 0.75) / count) + 0.1;
      if (half < 0.2) continue;
      block(
        part,
        'wood',
        [half * 2, tall / count - 0.03, 0.05],
        [
          MIDDLE + (odd(row, facing) - 0.5) * 0.12,
          EAVES + 0.12 + low + tall / count / 2,
          z - facing * 0.04,
        ],
        row % 2 ? GREY : PALE,
        detail,
        [0, 0, (odd(row, facing + 2) - 0.5) * 0.05],
      );
    }
    const sign = new Part();
    block(sign, 'wood', [3.3, 0.66, 0.1], [0, 0, 0], DARK, detail);
    const high = Math.min(0.36, 2.9 / lettersWide('LOST SHAFT', 1));
    sign.join(
      lettering(
        'LOST SHAFT',
        { high, deep: 0.05, stroke: 0.19, colour: '#a8f0d8', material: 'glow' },
        detail,
      ),
      { at: [0, -high / 2, 0.05] },
    );
    part.join(sign, {
      at: [MIDDLE, EAVES + 0.52, front + facing * 0.05],
      turn: [0, facing > 0 ? 0 : Math.PI, facing * -0.06],
    });
    if (detail === 2) continue;
    for (const x of [MIDDLE - 1.45, MIDDLE + 1.45]) {
      bar(
        part,
        'metal',
        [x, EAVES + 0.75, front],
        [x * 0.92 + 0.12, EAVES + 1.02, front],
        0.018,
        RUST,
        detail,
      );
    }
    lantern(part, [RIGHT - 0.45, EAVES - 0.42, z - facing * 0.3], 0.4, detail);
    bar(
      part,
      'metal',
      [RIGHT - 0.45, EAVES - 0.2, z - facing * 0.3],
      [RIGHT - 0.45, EAVES + 0.05, z - facing * 0.3],
      0.018,
      RUST,
      detail,
    );
  }
  // Creepers hang from the eaves, away from the train and the ways in and out.
  for (const [z, drop] of [
    [-0.6, 2.0],
    [-1.6, 0.9],
    [-6.4, 1.2],
    [-7.6, 2.1],
    [-9.4, 1.4],
    [-11.0, 2.2],
    [-16.4, 1.1],
    [-17.4, 2.3],
  ] as const) {
    const x = RIGHT + 0.36;
    creeper(
      part,
      Array.from({ length: 6 }, (_, index): Point => {
        const share = index / 5;
        return [
          x + Math.sin(index * 2 + z) * 0.05,
          EAVES + 0.02 - share * drop,
          z + Math.sin(index * 1.4 + z) * 0.13,
        ];
      }),
      0.17,
      0.065,
      detail,
    );
  }
  creeper(
    part,
    Array.from({ length: 14 }, (_, index): Point => [
      RIGHT + 0.38,
      EAVES - 0.03 - Math.abs(Math.sin(index * 1.1)) * 0.22,
      -0.2 - (index * (LENGTH - 0.4)) / 13,
    ]),
    0.18,
    0.08,
    detail,
  );
  if (detail === 2) return part;
  for (let index = 0; index < 5; index++) {
    const z = -1.8 - index * 3.6;
    lantern(part, [2.5, EAVES - 0.14, z], 0.4, detail);
    bar(part, 'metal', [2.5, EAVES + 0.1, z], [2.5, ridge(z), z], 0.018, RUST, detail);
  }
  // Left behind on the platform.
  barrel(part, [3.86, TOP, -7.1], 0.85, detail);
  mushrooms(part, [3.86, TOP + 0.75, -7.1], 0.42, detail);
  barrel(part, [3.88, TOP, -16.9], 0.8, detail);
  for (const [z, size] of [
    [-8.2, 0.52],
    [-10.5, 0.66],
    [-1.0, 0.6],
    [-16.1, 0.46],
  ] as const) {
    mushrooms(part, [3.88, TOP, z], size, detail);
    fern(part, [3.96, TOP, z - 0.5], 0.42, detail);
  }
  const notice = new Part();
  block(notice, 'wood', [0.09, 1.5, 0.09], [0, 0.75, 0], DARK, detail);
  block(notice, 'wood', [1.25, 0.62, 0.06], [0, 1.25, 0.07], PALE, detail, [0, 0, 0.09]);
  for (const [text, y] of [
    ['KEEP', 1.29],
    ['OUT', 1.03],
  ] as const) {
    notice.join(
      lettering(
        text,
        { high: 0.2, deep: 0.02, stroke: 0.2, colour: RUST, material: 'gloss' },
        detail,
      ),
      {
        at: [0, y, 0.1],
        turn: [0, 0, 0.09],
      },
    );
  }
  part.join(notice, { at: [3.95, TOP, -9.4], turn: [0, -Math.PI / 2, 0] });
  // Behind the train: a cracked clock, coils of cable, and roots through the boards.
  for (const z of [-2.6, -8.6, -14.8]) {
    part.add(
      'metal',
      wire(
        spiral([0, 0, 0], 0.27, 0.12, 4, 48).map(([a, b]): Point => [LEFT + 0.08, 0.66 + b, z + a]),
        0.022,
        detail,
      ),
      {
        colour: RUST,
      },
    );
  }
  for (const z of [-5.4, -11.7]) {
    part.add('metal', globe(detail, 12), {
      at: [LEFT + 0.05, 0.66, z],
      size: [0.05, 0.25, 0.25],
      colour: TEAL,
    });
    mushrooms(part, [LEFT + 0.2, 0.14, z + 0.9], 0.3, detail);
  }
  for (const start of [-1, -7, -12.6]) {
    creeper(
      part,
      Array.from({ length: 8 }, (_, index): Point => [
        LEFT - 0.02,
        1.14 + Math.sin(index * 1.7 + start) * 0.05,
        start - index * 0.55,
      ]),
      0.14,
      0.06,
      detail,
    );
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.65,
} satisfies ModelSource;
