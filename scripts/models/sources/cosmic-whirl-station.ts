import { CylinderGeometry, TorusGeometry } from 'three';
import { nameboard, painted, skin } from '../kit/boats.ts';
import { cutout } from '../kit/buildings.ts';
import {
  EAVES,
  LEFT,
  LENGTH,
  POST_X,
  RIGHT,
  TOP,
  bays,
  block,
  platform,
  star,
} from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { bar, lathe, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob } from '../kit/round.ts';

/** A planetarium. Its roof is the night sky, with lines drawn from star to star. */
const [NIGHT, DEEP, VIOLET, CYAN, PINK, WHITE, BRASS] = [
  '#2c2f73',
  '#1d2054',
  '#8a63ea',
  '#8fdcff',
  '#ff7ad0',
  '#eef2fb',
  '#e2b13c',
];
const [FROM, TO] = [LEFT - 0.45, RIGHT + 0.6];
const HALF = (TO - FROM) / 2;
const CENTRE = (TO + FROM) / 2;
const FOOT = EAVES + 0.1;
const RISE = 2.35;

/** A place on the roof. `share` goes from its left edge to its right. */
const sky = (share: number, z: number, lift = 0): Point => {
  const angle = (1 - share) * Math.PI;
  return [CENTRE + Math.cos(angle) * (HALF + lift), FOOT + Math.sin(angle) * (RISE + lift), z];
};

function vault(part: Part, detail: Detail): void {
  const [across, along] = [pick(detail, 32, 16, 8), pick(detail, 24, 12, 4)];
  const [front, back] = [0.3, -LENGTH - 0.3];
  const at =
    (lift: number) =>
    (u: number, v: number): Point =>
      sky(u, front + (back - front) * v, lift);
  const middle: Point = [CENTRE, FOOT - 1, -LENGTH / 2];
  part.add(
    'gloss',
    painted(skin(across, along, at(0), middle), across, along, (u) => {
      const high = Math.sin(u * Math.PI);
      return high > 0.8 ? DEEP : high > 0.45 ? '#25286a' : high > 0.2 ? '#3a3a8c' : '#5a48b0';
    }),
  );
  part.add('gloss', skin(across, along, at(-0.07), middle, true), { colour: DEEP });
  // Ribs of light at both ends and between the bays.
  for (const [index, z] of [front, ...bays(6).slice(1, -1), back].entries()) {
    const isEnd = index === 0 || index === 6;
    const line = Array.from({ length: 17 }, (_, step) => sky(step / 16, z, 0.03));
    part.add(isEnd ? 'glow' : 'gloss', tube(line, isEnd ? 0.09 : 0.06, detail), {
      colour: isEnd ? CYAN : VIOLET,
    });
  }
  for (const u of [0, 1]) {
    const [x, y] = sky(u, 0);
    bar(part, 'gold', [x, y, front], [x, y, back], 0.1, BRASS, detail);
  }
}

/** Stars on the roof, joined up into pictures, and more of them underneath. */
function stars(part: Part, detail: Detail): void {
  const shape = cutout(star(5, 0.2, 0.085), 0.05, detail);
  const place = (u: number, z: number, size: number, colour: string, lift = 0.02) => {
    const angle = (1 - u) * Math.PI;
    const own = new Part();
    own.add('glow', shape, { size, colour });
    // It lies flat on the curve of the roof.
    const facing = new Part();
    facing.join(own, { turn: [0, Math.PI / 2, 0] });
    part.join(facing, {
      at: sky(u, z, lift),
      turn: [0, 0, Math.atan2(Math.sin(angle) / RISE, Math.cos(angle) / HALF)],
    });
  };
  const pictures: readonly (readonly (readonly [number, number])[])[] = [
    // A plough, a crown and a kite, in order along the station.
    [
      [0.62, -1.2],
      [0.7, -2.0],
      [0.69, -2.9],
      [0.75, -3.7],
      [0.86, -3.9],
      [0.87, -5.1],
      [0.74, -5.0],
      [0.75, -3.7],
    ],
    [
      [0.8, -7.4],
      [0.68, -7.7],
      [0.78, -8.4],
      [0.62, -9.0],
      [0.78, -9.6],
      [0.68, -10.3],
      [0.8, -10.6],
    ],
    [
      [0.62, -13.6],
      [0.75, -12.6],
      [0.87, -13.6],
      [0.75, -14.7],
      [0.62, -13.6],
      [0.7, -16.0],
      [0.8, -16.8],
    ],
  ];
  for (const [index, picture] of pictures.entries()) {
    for (const [step, [u, z]] of picture.entries()) {
      place(u, z, 1.15 + (step % 3) * 0.3, index === 1 ? '#ffe27a' : WHITE);
      const next = picture[step + 1];
      if (!next || detail === 2) continue;
      const line = Array.from({ length: 5 }, (_, at) =>
        sky(u + ((next[0] - u) * at) / 4, z + ((next[1] - z) * at) / 4, 0.02),
      );
      part.add('glow', tube(line, 0.016, 2), { colour: CYAN });
    }
  }
  for (let index = 0; index < pick(detail, 60, 40, 10); index++) {
    const u = 0.08 + ((index * 0.618) % 1) * 0.84;
    const z = -0.3 - ((index * 0.381) % 1) * (LENGTH - 0.6);
    part.add('glow', blob(2, 8), {
      at: sky(u, z, index % 2 ? 0.01 : -0.08),
      size: 0.035 + (index % 4) * 0.014,
      colour: [WHITE, CYAN, PINK, '#ffe27a'][index % 4] as string,
    });
  }
}

/** A brass telescope for people who wait. */
function telescope(part: Part, z: number, detail: Detail): void {
  const top: Point = [3.85, TOP + 0.95, z];
  for (let leg = 0; leg < 3; leg++) {
    const angle = (leg / 3) * Math.PI * 2;
    bar(
      part,
      'wood',
      top,
      [top[0] + Math.sin(angle) * 0.34, TOP, z + Math.cos(angle) * 0.34],
      0.025,
      '#a9713f',
      detail,
    );
  }
  const own = new Part();
  for (const [from, to, radius, colour] of [
    [-0.45, 0, 0.055, BRASS],
    [0, 0.4, 0.075, NIGHT],
    [0.4, 0.6, 0.095, BRASS],
  ] as const) {
    own.add('gold', new CylinderGeometry(radius, radius, to - from, pick(detail, 18, 10, 6)), {
      at: [0, (from + to) / 2, 0],
      colour,
    });
  }
  own.add('glow', blob(detail, 12), { at: [0, 0.6, 0], size: [0.08, 0.02, 0.08], colour: CYAN });
  part.join(own, { at: [top[0], top[1] + 0.05, z], turn: [0.7, 0, -0.5] });
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#4a4c7c',
      floor: 'slabs',
      deck: '#9aa3cf',
      skirt: NIGHT,
      skirtMaterial: 'gloss',
      line: CYAN,
      step: '#7d86b8',
      desk: VIOLET,
    },
    detail,
  );
  vault(part, detail);
  stars(part, detail);
  const sides = pick(detail, 20, 10, 6);
  for (const z of bays(6)) {
    for (const x of POST_X) {
      const y = sky(x < 0 ? 0.02 : 0.98, z)[1];
      part.add(
        'gloss',
        lathe(
          [
            [0.13, 0],
            [0.13, 0.12],
            [0.1, 0.45],
            [0.085, 2.0],
            [0.1, y - 0.5],
            [0.2, y + 0.06],
          ],
          sides,
        ),
        { at: [x, 0.05, z], colour: WHITE },
      );
      for (const high of detail === 2 ? [2.6] : [0.55, 2.6, 2.78]) {
        part.add('glow', new TorusGeometry(0.105, 0.03, 6, sides), {
          at: [x, high, z],
          turn: [Math.PI / 2, 0, 0],
          colour: high > 2.7 ? PINK : CYAN,
        });
      }
    }
  }
  // Planets stand along the top of the roof.
  for (const [z, size, colour, ring] of [
    [-2.4, 0.62, '#ff9a6b', false],
    [-6.0, 0.8, '#5fc4e8', false],
    [-9, 1.15, '#ffd08a', true],
    [-12.2, 0.72, '#8fe0a0', false],
    [-15.6, 0.62, PINK, true],
  ] as const) {
    const y = FOOT + RISE + size + 0.3;
    part.add(
      'gold',
      lathe(
        [
          [0.4, 0],
          [0.12, 0.2],
          [0.1, 0.5],
        ],
        sides,
      ),
      {
        at: [CENTRE, FOOT + RISE - 0.05, z],
        colour: BRASS,
      },
    );
    part.add('gloss', blob(detail, 28), { at: [CENTRE, y, z], size, colour });
    part.add(
      'gloss',
      new CylinderGeometry(size * 1.005, size * 1.005, size * 0.16, sides * 2, 1, true),
      {
        at: [CENTRE, y, z],
        colour: WHITE,
      },
    );
    if (!ring) continue;
    for (const [reach, paint] of [
      [1.45, '#fff0d8'],
      [1.75, VIOLET],
    ] as const) {
      part.add('gloss', new TorusGeometry(size * reach, size * 0.12, 6, pick(detail, 48, 24, 12)), {
        at: [CENTRE, y, z],
        turn: [Math.PI / 2 - 0.35, 0.2, 0],
        size: [1, 1, 0.3],
        colour: paint,
      });
    }
  }
  nameboard(
    part,
    { text: 'COSMIC WHIRL', high: 0.5, board: DEEP, edge: VIOLET, letters: CYAN, material: 'glow' },
    [TO + 0.22, FOOT + 0.35, -LENGTH / 2],
    Math.PI / 2,
    detail,
  );
  // The moon grows and shrinks along the wall beside the track.
  block(part, 'gloss', [0.16, 0.86, LENGTH - 0.7], [LEFT, 0.5, -LENGTH / 2], NIGHT, detail);
  bar(part, 'glow', [LEFT, 0.97, -0.4], [LEFT, 0.97, -LENGTH + 0.4], 0.035, CYAN, detail);
  const phases = pick(detail, 11, 11, 0);
  for (let index = 0; index < phases; index++) {
    const z = -1.2 - (index * (LENGTH - 2.4)) / (phases - 1);
    const share = Math.cos((index / (phases - 1)) * Math.PI * 2);
    for (const side of [-1, 1]) {
      const x = LEFT + side * 0.08;
      part.add('glow', blob(detail, 18), {
        at: [x, 0.52, z],
        size: [0.03, 0.27, 0.27],
        colour: '#f4efdc',
      });
      if (share > -0.95) {
        part.add('gloss', blob(detail, 18), {
          at: [x + side * 0.012, 0.52, z + (1 - share) * 0.17],
          size: [0.035, 0.275, 0.275],
          colour: NIGHT,
        });
      }
    }
  }
  if (detail === 2) return part;
  telescope(part, -1.5, detail);
  telescope(part, -16.6, detail);
  for (const [z, colour] of [
    [-7.2, '#5fc4e8'],
    [-10.9, PINK],
  ] as const) {
    // Globes on stands.
    part.add(
      'gold',
      lathe(
        [
          [0.26, 0],
          [0.24, 0.05],
          [0.05, 0.12],
          [0.05, 0.42],
        ],
        sides,
      ),
      {
        at: [3.92, TOP, z],
        colour: BRASS,
      },
    );
    part.add('gloss', blob(detail, 22), { at: [3.92, TOP + 0.68, z], size: 0.27, colour });
    part.add('gold', new TorusGeometry(0.31, 0.02, 6, 30), {
      at: [3.92, TOP + 0.68, z],
      turn: [0.2, 0.4, 0],
      colour: BRASS,
    });
  }
  for (let index = 0; index < 6; index++) {
    // Stars on wires light the platform.
    const z = -1.7 - index * 2.92;
    bar(part, 'metal', [2.6, EAVES, z], [2.6, FOOT + 2.1, z], 0.01, WHITE, detail);
    part.add('bulb', cutout(star(5, 0.27, 0.12), 0.12, detail), {
      at: [2.6, EAVES - 0.12, z - 0.06],
      turn: [0, index % 2 ? 0.6 : -0.4, 0],
      colour: '#fff0c0',
    });
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.4,
} satisfies ModelSource;
