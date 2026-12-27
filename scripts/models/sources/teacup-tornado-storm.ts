import { painted, skin } from '../kit/boats.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import type { Point } from '../kit/coaster.ts';
import { sheet } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob } from '../kit/round.ts';
import { cake, saucer, spoon, teacup, teapot } from '../kit/tea-things.ts';
import type { China } from '../kit/tea-things.ts';

/** A tornado that has been through a tea party. The track goes round it, so it stands by itself. */
const [WHITE, ROSE, PLUM, SAGE, GOLD, SILVER] = [
  '#fdf8ee',
  '#ec9fb4',
  '#7d6db4',
  '#8fbf9a',
  '#e2b13c',
  '#cfd8e0',
];
const SETS: readonly China[] = [
  { main: WHITE, band: ROSE, spots: PLUM, gold: GOLD },
  { main: PLUM, band: WHITE, spots: ROSE, gold: GOLD },
  { main: SAGE, band: WHITE, spots: GOLD, gold: GOLD },
];
const TALL = 17.5;

/** The middle of the funnel sways as it climbs. */
const sway = (y: number): readonly [number, number] => [
  Math.sin(y * 0.34) * 0.85 * (1 - y / 30),
  Math.cos(y * 0.29 + 0.6) * 0.75 * (1 - y / 30),
];
const reach = (y: number): number => 1.05 + 0.75 * (y / 4) ** 1.12 + 1.5 * (y / TALL) ** 5;

const spot = (angle: number, y: number, out: number): Point => {
  const [x, z] = sway(y);
  return [x + Math.sin(angle) * (reach(y) + out), y, z + Math.cos(angle) * (reach(y) + out)];
};

function funnel(part: Part, detail: Detail): void {
  const [across, along] = [pick(detail, 64, 32, 14), pick(detail, 56, 28, 12)];
  const greys = [
    '#8f86bd',
    '#a79fcf',
    '#c4bfe0',
    '#a79fcf',
    '#8f86bd',
    '#7a70ac',
    '#dcd8ee',
    '#9a91c6',
  ];
  part.add(
    'gloss',
    painted(
      skin(
        across,
        along,
        (u, v) => {
          const y = 0.1 + v * TALL;
          const angle = (u + v * 1.9) * Math.PI * 2;
          const ridge = 0.13 * Math.sin(u * Math.PI * 16) * (0.6 + v);
          return spot(angle, y, ridge);
        },
        [0, 14, 0],
      ),
      across,
      along,
      (u) => greys[Math.floor(u * 16) % greys.length] as string,
    ),
  );
  // Ribbons of wind race round the outside.
  for (let ribbon = 0; ribbon < pick(detail, 9, 7, 4); ribbon++) {
    const [start, low] = [ribbon * 2.1, 0.7 + ribbon * 1.75];
    const long = 3.4 + (ribbon % 3) * 0.9;
    for (const flip of [false, true]) {
      part.add(
        'cloth',
        sheet(
          pick(detail, 44, 22, 10),
          2,
          (u, v) => {
            const wide = 0.42 * Math.sin(u * Math.PI) ** 0.6 * (0.7 + low / 14);
            const y = low + u * 1.5 + (v - 0.5) * 2 * wide;
            return spot(start + u * long, y, 0.55 + 0.25 * Math.sin(u * Math.PI));
          },
          flip,
        ),
        { colour: ribbon % 3 === 1 ? '#f8d5de' : '#f3f0fb' },
      );
    }
  }
  // The cloud at the top, and dust thrown up at the foot.
  const puffs = pick(detail, 58, 36, 14);
  for (let index = 0; index < puffs; index++) {
    const angle = index * 2.4;
    const share = (index % 9) / 8;
    const out = 1.2 + share * 5.9;
    const size = 1.35 + 0.55 * Math.sin(index * 3.7);
    const [x, z] = sway(TALL);
    part.add('matte', blob(detail, 14), {
      at: [
        x + Math.sin(angle) * out,
        TALL + 0.35 + (1 - share) * 0.9 + 0.25 * Math.sin(index * 1.9),
        z + Math.cos(angle) * out,
      ],
      size: [size, size * 0.62, size],
      colour: (_, y) => (y > TALL + 0.6 ? '#f0edf8' : y > TALL ? '#c9c4e0' : '#9f97c8'),
    });
  }
  for (let index = 0; index < pick(detail, 30, 18, 8); index++) {
    const angle = index * 2.4;
    const out = 1.2 + (index % 5) * 0.42;
    const size = 0.62 - (index % 5) * 0.08;
    part.add('matte', blob(detail, 12), {
      at: [Math.sin(angle) * out + sway(0)[0], size * 0.42, Math.cos(angle) * out + sway(0)[1]],
      size: [size, size * 0.72, size],
      colour: index % 3 ? '#d9d4ea' : '#bdb5d8',
    });
  }
}

function build(detail: Detail): Part {
  const part = new Part();
  funnel(part, detail);
  // What was on the table goes round and round.
  const at = (angle: number, y: number, out: number, turn: Point, size: number) => ({
    at: spot(angle, y, out),
    turn: [turn[0], angle + turn[1], turn[2]] as const,
    size,
  });
  const china = (index: number) => SETS[index % SETS.length] as China;
  for (const [index, [angle, y, size]] of (
    [
      [0.3, 3.0, 1.7],
      [1.9, 5.2, 1.9],
      [3.7, 4.1, 1.6],
      [5.2, 7.0, 2.0],
      [0.9, 9.2, 2.2],
      [2.7, 9.9, 1.9],
      [4.3, 11.6, 2.3],
      [6.0, 12.6, 2.0],
    ] as const
  ).entries()) {
    teacup(
      part,
      china(index),
      at(
        angle,
        y,
        1.25 * size * 0.62,
        [0.5 * Math.sin(index * 2), index, 0.7 * Math.cos(index)],
        size,
      ),
      detail,
      index % 3 === 0,
    );
  }
  teapot(part, SETS[1] as China, at(2.6, 6.6, 1.5, [0.3, 0.4, -0.5], 2.5), detail);
  teapot(part, SETS[0] as China, at(5.6, 10.0, 1.5, [-0.2, 2.4, 0.45], 2.6), detail);
  teapot(part, SETS[2] as China, at(0.1, 13.2, 1.4, [0.35, 1.2, -0.3], 2.3), detail);
  for (const [index, [angle, y]] of (
    [
      [1.1, 6.9],
      [3.4, 7.9],
      [4.6, 5.0],
      [5.4, 13.6],
      [2.0, 12.7],
    ] as const
  ).entries()) {
    saucer(part, china(index + 1), at(angle, y, 1.0, [0.9, index, 0.6], 1.5), detail);
    spoon(
      part,
      [SILVER, ROSE],
      at(angle + 0.75, y - 1.4, 0.9, [0.5, index * 2, 1.1], 2.6),
      detail,
      1.6,
    );
  }
  for (const [index, [angle, y]] of (
    [
      [4.0, 9.4],
      [0.6, 6.2],
      [3.2, 12.9],
      [1.7, 2.6],
    ] as const
  ).entries()) {
    cake(
      part,
      index % 2 ? [PLUM, '#f7c6d4'] : [ROSE, '#fff1f4'],
      at(angle, y, 0.9, [0.4, 0, 0.5 * (index % 2 ? 1 : -1)], 1.35),
      detail,
    );
  }
  if (detail < 2) {
    for (let index = 0; index < pick(detail, 26, 14, 0); index++) {
      part.box('matte', [0.36, 0.36, 0.36], {
        ...at(
          index * 1.7,
          1.8 + ((index * 0.618) % 1) * 12.5,
          0.9 + (index % 3) * 0.25,
          [index, 0, index * 2],
          1,
        ),
        colour: index % 4 ? '#ffffff' : '#d9a066',
      });
    }
  }
  // Lightning.
  const bolt = polygon([
    [0, 0],
    [0.5, 0],
    [0.2, -1.2],
    [0.62, -1.2],
    [-0.35, -3.2],
    [-0.02, -1.75],
    [-0.42, -1.75],
  ]);
  for (const [index, angle] of [0.6, 2.4, 4.1, 5.5].entries()) {
    part.add('glow', cutout(bolt, 0.16, detail), {
      at: [Math.sin(angle) * 6.6, TALL + 0.1, Math.cos(angle) * 6.6],
      turn: [0, angle, index % 2 ? 0.15 : -0.12],
      size: 1.15,
      colour: '#ffe27a',
    });
  }
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.45,
} satisfies ModelSource;
