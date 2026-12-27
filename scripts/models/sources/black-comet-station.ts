import { IcosahedronGeometry, SphereGeometry, TorusGeometry } from 'three';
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
  faceted,
  platform,
} from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { PAINT, bar, rounded, sheet, tube } from '../kit/fairground.ts';
import { nameOver, rough } from '../kit/indoor.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [NIGHT, VIOLET, SILVER, FIRE, GOLD, ICE] = [
  '#1b2150',
  '#5a3fa8',
  '#b9c4de',
  '#ff9a3c',
  '#ffd27a',
  '#9fd8ff',
];
const HALF = (RIGHT - LEFT) / 2 + 0.35;
const RISE = 1.35;

/** The top of the roof over a place across the station, which is one smooth curve. */
const curve = (x: number): number =>
  EAVES + 0.06 + RISE * Math.sqrt(Math.max(0, 1 - ((x - MIDDLE) / HALF) ** 2));

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#39406e',
      floor: 'slabs',
      deck: '#7f88b8',
      skirt: NIGHT,
      skirtMaterial: 'gloss',
      line: FIRE,
      step: '#6a73a6',
      desk: VIOLET,
    },
    detail,
  );
  // The roof is the night sky, from violet at one end to black at the other.
  const [across, along] = [pick(detail, 30, 16, 8), pick(detail, 48, 18, 4)];
  for (const under of [0, 0.07]) {
    const shell = sheet(
      across,
      along,
      (u, v): Point => {
        const angle = Math.PI * u;
        return [
          MIDDLE - Math.cos(angle) * (HALF - under),
          EAVES + 0.06 + Math.sin(angle) * (RISE - under),
          0.1 - v * (LENGTH + 0.2),
        ];
      },
      under > 0,
    );
    part.add('gloss', shell, {
      colour: (_x, _y, z) =>
        under > 0 ? '#2b336b' : z > -6 ? VIOLET : z > -12 ? '#33307e' : NIGHT,
    });
  }
  // Silver hoops hold it up, standing on slim pairs of posts.
  bays(6).forEach((z, bay) => {
    const arc = Array.from({ length: 13 }, (_, index): Point => {
      const angle = (Math.PI * index) / 12;
      return [
        MIDDLE - Math.cos(angle) * (HALF + 0.02),
        EAVES + 0.06 + Math.sin(angle) * (RISE + 0.03),
        z,
      ];
    });
    part.add('metal', tube(arc, 0.075, detail), { colour: SILVER });
    for (const x of POST_X) {
      const inward = x === LEFT ? 1 : -1;
      bar(part, 'metal', [x, 0.1, z], [x, EAVES + 0.12, z], 0.085, SILVER, detail);
      if (detail === 2) continue;
      part.add(
        'metal',
        tube(
          [
            [x, EAVES - 1.1, z],
            [x + inward * 0.18, EAVES - 0.4, z],
            [x + inward * 0.75, EAVES + 0.42, z],
          ],
          0.045,
          detail,
        ),
        { colour: SILVER },
      );
      part.add('glow', new TorusGeometry(0.12, 0.028, 8, 18), {
        at: [x, 2.6, z],
        turn: [Math.PI / 2, 0, 0],
        colour: bay % 2 ? ICE : FIRE,
      });
    }
    // Round lamps under the hoops.
    if (detail < 2 && bay < 6) {
      part.add('bulb', new SphereGeometry(0.17, 16, 10), {
        at: [2.6, EAVES + 0.1, z - 1.46],
        colour: PAINT.bulb,
      });
      bar(
        part,
        'metal',
        [2.6, EAVES + 0.24, z - 1.46],
        [2.6, curve(2.6) - 0.05, z - 1.46],
        0.015,
        SILVER,
        detail,
      );
    }
  });
  for (const x of [LEFT - 0.32, RIGHT + 0.32]) {
    block(
      part,
      'metal',
      [0.12, 0.16, LENGTH + 0.2],
      [x, EAVES + 0.06, -LENGTH / 2],
      SILVER,
      detail,
    );
  }
  // A comet flies along the ridge. Its head is over the way out, and its tail streams back.
  const head: Point = [MIDDLE, EAVES + RISE + 1.15, -LENGTH + 2.1];
  part.add('glow', new SphereGeometry(0.86, pick(detail, 28, 16, 9), pick(detail, 18, 11, 7)), {
    at: head,
    colour: FIRE,
  });
  const lumps = pick(detail, 34, 20, 8);
  for (let index = 0; index < lumps; index++) {
    const high = 1 - ((index + 0.5) / lumps) * 2;
    const angle = index * 2.39996;
    const wide = Math.sqrt(1 - high * high);
    const [x, y, z] = [Math.cos(angle) * wide, high, Math.sin(angle) * wide];
    if (z > 0.72) continue;
    const size = pick(detail, 0.27, 0.34, 0.5) * (0.8 + rough(index, 4) * 0.45);
    part.add('matte', faceted(new IcosahedronGeometry(1, 0)), {
      at: [head[0] + x * 0.82, head[1] + y * 0.82, head[2] + z * 0.82],
      turn: [angle, high * 2, 0],
      size: [size, size * 0.8, size],
      colour: index % 3 ? '#2a2540' : '#40385e',
    });
  }
  const tails = [
    [0, 0.45, FIRE, 0.3, 14.6],
    [-0.5, 0.1, GOLD, 0.2, 12.8],
    [0.5, 0.1, GOLD, 0.2, 12.2],
    [-0.75, -0.3, ICE, 0.13, 10.4],
    [0.75, -0.3, ICE, 0.13, 9.8],
  ] as const;
  for (const [x, y, colour, thick, long] of tails) {
    // Each streak gets thinner, and settles down on to the roof.
    const [rows, sides] = [pick(detail, 30, 14, 5), pick(detail, 12, 8, 5)];
    const streak = sheet(sides, rows, (u, v): Point => {
      const angle = u * Math.PI * 2;
      const size = thick * (1 - v) ** 0.8 + 0.012;
      const px = head[0] + x * (1 - v * 0.55) + Math.sin(v * 5 + x * 3) * 0.12 * v;
      const low = curve(px) + 0.16;
      const py =
        head[1] +
        y +
        (low - head[1] - y) * Math.min(1, v * 1.15) ** 1.4 +
        Math.sin(v * 8 + x) * 0.05;
      return [px + Math.cos(angle) * size, py + Math.sin(angle) * size, head[2] + 0.3 + v * long];
    });
    part.add('glow', streak, { colour });
  }
  for (const z of [-3.2, -9]) {
    bar(
      part,
      'metal',
      [MIDDLE, curve(MIDDLE) - 0.05, z],
      [MIDDLE, curve(MIDDLE) + 0.35, z],
      0.05,
      SILVER,
      detail,
    );
  }
  bar(
    part,
    'metal',
    [MIDDLE, curve(MIDDLE) - 0.05, head[2]],
    [MIDDLE, head[1] - 0.5, head[2]],
    0.13,
    SILVER,
    detail,
  );
  if (detail < 2) {
    // Stars on the roof.
    for (let star = 0; star < 90; star++) {
      const angle = 0.25 + rough(star, 1) * (Math.PI - 0.5);
      const [x, z] = [MIDDLE - Math.cos(angle) * HALF, -0.3 - rough(star, 2) * (LENGTH - 0.6)];
      part.add('glow', new SphereGeometry(0.025 + rough(star, 3) * 0.035, 6, 4), {
        at: [x, EAVES + 0.08 + Math.sin(angle) * RISE, z],
        colour: star % 4 ? '#eef5ff' : ICE,
      });
    }
  }
  nameOver(
    part,
    'BLACK COMET',
    {
      at: [RIGHT + 0.52, EAVES + 0.42, -LENGTH / 2],
      height: 0.74,
      colour: GOLD,
      board: NIGHT,
      edge: SILVER,
      edgeMaterial: 'metal',
    },
    detail,
  );
  // Worlds on stands, where nobody walks.
  const planets: readonly (readonly [Point, number, string, string])[] = [
    [[3.92, TOP + 1.02, -1.0], 0.34, '#d98a5a', '#f0c08a'],
    [[3.92, TOP + 0.9, -7.2], 0.27, '#5fa8d8', '#dff2ff'],
    [[3.92, TOP + 1.05, -16.9], 0.36, '#a06fd0', '#e0c2ff'],
  ];
  if (detail < 2) {
    for (const [at, size, colour, stripe] of planets) {
      bar(
        part,
        'metal',
        [at[0], TOP, at[2]],
        [at[0], at[1] - size * 0.8, at[2]],
        0.035,
        SILVER,
        detail,
      );
      part.add('metal', rounded([0.4, 0.07, 0.4], 0.03, detail), {
        at: [at[0], TOP + 0.035, at[2]],
        colour: SILVER,
      });
      part.add('gloss', new SphereGeometry(size, 28, 24), {
        at,
        turn: [0.3, 0, 0.2],
        colour: (_x, y) => (Math.sin((((y - at[1]) * 22) / size) * 0.36) > 0.2 ? stripe : colour),
      });
      part.add('gold', new TorusGeometry(size * 1.5, 0.028, 6, 36), {
        at,
        turn: [Math.PI / 2 - 0.35, 0.25, 0],
        size: [1, 1, 0.5],
        colour: PAINT.brass,
      });
    }
    const line: Flat[] = [
      [0.3, -0.4],
      [0.3, -LENGTH + 0.4],
    ];
    for (const [y, colour] of [
      [EAVES - 0.24, ICE],
      [0.5, FIRE],
    ] as const) {
      bar(
        part,
        'glow',
        [LEFT + 0.02, y, line[0]?.[1] as number],
        [LEFT + 0.02, y, line[1]?.[1] as number],
        0.025,
        colour,
        detail,
      );
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.5,
} satisfies ModelSource;
