import { Color, ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, bar, bulb, rounded, sheet, tube } from '../kit/fairground.ts';
import { cutout, polygon, smooth } from '../kit/buildings.ts';
import { boulder, bump, faceted } from '../kit/scenery.ts';
import { lettering } from '../kit/letters.ts';
import { board, definitionFor, lightUp, moulding } from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts } from '../kit/part.ts';
import { ball, blend, carve, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import { HALL, canopy, hall, hallOutside, ropes, seatsOf, stageFront } from '../kit/theatre.ts';

type Point = [number, number, number];
type Flat = [number, number];

const { motion } = definitionFor('cinema-4d', 'show');

const NAVY = '#152c4c';
const TEAL = '#1f8c94';
const AQUA = '#6fe3e6';
const CREAM = '#f7eeda';
const GOLD = PAINT.gold;
const FRONT = HALL.front + 0.06;
const SCREEN = { half: 5.4, low: 0.75, high: 5.35 } as const;

const LAMPS: readonly Lamp[] = [
  { at: [-4.4, 4.4, 4.4], colour: '#bfeaff', reach: 6, power: 1.3 },
  { at: [4.4, 4.4, 4.4], colour: '#bfeaff', reach: 6, power: 1.3 },
  { at: [-6.6, 3.6, 0.4], colour: '#8fd8f0', reach: 5, power: 0.8 },
  { at: [6.6, 3.6, 0.4], colour: '#8fd8f0', reach: 5, power: 0.8 },
  { at: [-6.4, 3.4, -3], colour: '#6fd0e8', reach: 4.6, power: 0.8 },
  { at: [6.4, 3.4, -3], colour: '#6fd0e8', reach: 4.6, power: 0.8 },
  { at: [0, 4.9, -1], colour: '#9fe4f4', reach: 5.6, power: 0.7 },
];
/** Light in the water, from the surface above it. */
const SEA: readonly Lamp[] = [
  { at: [-2.4, 6.4, -5.8], colour: '#9ff4ff', reach: 6.4, power: 1.2 },
  { at: [2.6, 6.4, -5.8], colour: '#9ff4ff', reach: 6.4, power: 1.2 },
  { at: [-3.6, 3.0, -4.8], colour: '#ffe7b8', reach: 4.6, power: 0.6 },
  { at: [3.6, 3.0, -4.8], colour: '#ffe7b8', reach: 4.6, power: 0.6 },
];
const AMBIENT = '#9aa6b4';
const lit = (part: Part, at: Point): Part => lightUp(part, LAMPS, AMBIENT, at);
/** Everything in the sea is lit by the same water, wherever it swims. */
const wet = (part: Part): Part =>
  lightUp(part, [{ at: [0.6, 3.6, 2.4], colour: '#d9f7ff', reach: 9, power: 0.75 }], '#7f9db0');

function branches(part: Part, at: Point, size: number, colour: string, detail: Detail): void {
  const coral = new Part();
  const grow = (from: Point, angle: number, long: number, thick: number, level: number) => {
    const to: Point = [
      from[0] + Math.sin(angle) * long,
      from[1] + Math.cos(angle) * long,
      from[2] + 0.12 * Math.sin(level * 5 + angle * 3) * long,
    ];
    bar(coral, 'matte', from, to, thick, colour, detail === 0 ? 1 : 2);
    if (level >= pick(detail, 4, 3, 2)) {
      if (detail === 0)
        coral.add('matte', new SphereGeometry(thick * 1.25, 6, 5), { at: to, colour: CREAM });
      return;
    }
    for (const lean of [-0.42, 0.4]) grow(to, angle + lean, long * 0.74, thick * 0.76, level + 1);
  };
  grow([0, 0, 0], 0.05, 0.42, 0.06, 1);
  part.join(coral, { at, size });
}

function fan(part: Part, at: Point, size: number, colour: string, detail: Detail): void {
  const rays = pick(detail, 15, 9, 5);
  const edge: Flat[] = [
    [0.05, 0],
    [-0.05, 0],
  ];
  for (let ray = 0; ray <= rays; ray++) {
    const angle = -1.15 + (ray / rays) * 2.3;
    const long = 1 + 0.08 * Math.sin(ray * 2.2);
    edge.push([Math.sin(angle) * long, Math.cos(angle) * long]);
  }
  const coral = new Part();
  coral.add('matte', cutout(polygon(edge), 0.03, detail), { colour });
  if (detail < 2)
    for (let ray = 0; ray <= rays; ray++) {
      const angle = -1.15 + (ray / rays) * 2.3;
      bar(
        coral,
        'matte',
        [0, 0, 0.03],
        [Math.sin(angle) * 0.98, Math.cos(angle) * 0.98, 0.03],
        0.016,
        CREAM,
        2,
      );
    }
  part.join(coral, { at, size, turn: [-0.08, at[0] * -0.12, 0] });
}

/** The sea behind the screen: a real place, five metres deep, instead of a picture. */
function sea(detail: Detail): Part {
  const part = new Part();
  const floor = (x: number, z: number) =>
    0.72 + (-4.6 - z) * 0.09 + 0.1 * bump(x * 1.6, 0, z * 1.9);
  part.add(
    'matte',
    sheet(pick(detail, 40, 20, 8), pick(detail, 18, 9, 4), (u, v): Point => {
      const [x, z] = [(u - 0.5) * 14, -4.72 - v * 3.85];
      return [x, floor(x, z), z];
    }),
    {
      colour: (x, _y, z) =>
        new Color('#e2cf9c').multiplyScalar(0.86 + 0.14 * Math.sin(z * 11 + Math.sin(x * 2) * 1.6)),
    },
  );
  for (const [x, z, sx, sy, sz, colour] of [
    [-4.9, -5.6, 0.9, 1.0, 0.6, '#5f7480'],
    [-5.3, -7.2, 1.2, 2.2, 0.8, '#546874'],
    [-3.6, -8.0, 1.1, 1.3, 0.5, '#5f7480'],
    [5.2, -7.4, 1.3, 2.4, 0.8, '#546874'],
    [4.9, -5.5, 0.7, 0.7, 0.5, '#5f7480'],
    [-0.2, -8.1, 0.9, 0.8, 0.4, '#5f7480'],
    [1.0, -5.2, 0.4, 0.3, 0.3, '#6d828c'],
  ] as const)
    boulder(part, [x, 0.6, z], [sx, sy, sz], colour, detail);
  for (const [x, z, size, colour] of [
    [-4.4, -5.25, 0.85, '#ff7d5a'],
    [-2.7, -6.9, 1.0, '#ff9fb8'],
    [4.0, -5.3, 0.75, '#ffb23c'],
    [0.2, -7.4, 0.9, '#c47be0'],
    [5.0, -6.2, 0.9, '#ff7d5a'],
  ] as const)
    branches(part, [x, floor(x, z) - 0.05, z], size, colour, detail);
  for (const [x, z, size, colour] of [
    [-3.5, -5.7, 0.8, '#b04fc0'],
    [1.7, -5.6, 0.55, '#ef5a7a'],
    [4.6, -7.0, 1.1, '#4fc0a8'],
    [-1.6, -7.7, 0.9, '#f0934a'],
  ] as const)
    fan(part, [x, floor(x, z) - 0.05, z], size, colour, detail);
  for (let tube_ = 0; tube_ < pick(detail, 16, 10, 0); tube_++) {
    // Clusters of sponges like organ pipes.
    const x = [-2.2, 0.7, 3.4][tube_ % 3] as number;
    const high = 0.28 + 0.12 * (tube_ % 4);
    const [px, pz] = [x + 0.22 * Math.sin(tube_ * 2.4), -5.35 - 0.2 * Math.cos(tube_ * 2.4)];
    part.add('matte', new CylinderGeometry(0.075, 0.055, high, 9, 1), {
      at: [px, floor(px, pz) + high / 2 - 0.04, pz],
      colour: ['#ffd24a', '#5fc8e0', '#ff8ab0'][tube_ % 3] as string,
    });
    part.add('matte', new CylinderGeometry(0.045, 0.045, 0.01, 8), {
      at: [px, floor(px, pz) + high - 0.03, pz],
      colour: '#1c2c38',
    });
  }
  for (const [x, z, turn] of [
    [-0.3, -5.1, 0.4],
    [2.6, -5.2, 1.2],
    [-3.0, -5.0, 2.2],
  ] as const) {
    const star = polygon(
      Array.from({ length: 10 }, (_, index): Flat => {
        const angle = (index / 10) * Math.PI * 2;
        const radius = index % 2 ? 0.07 : 0.19;
        return [Math.sin(angle) * radius, Math.cos(angle) * radius];
      }),
    );
    part.add('gloss', cutout(star, 0.05, detail), {
      at: [x, floor(x, z) + 0.02, z],
      turn: [-Math.PI / 2 + 0.2, 0, turn],
      colour: '#ff6a3c',
    });
  }
  wreck(part, detail);
  // The half of the giant clam that lies on the sand, and its pearl.
  shell(part, [-1.2, 0.98, -5.6], 0.17, false, detail);
  part.add('gloss', new SphereGeometry(0.13, pick(detail, 18, 11, 7), pick(detail, 13, 8, 5)), {
    at: [-1.2, 1.06, -5.3],
    colour: '#fff6f0',
  });
  lightUp(part, SEA, '#7a9cae');
  // Far water, brightest near the surface, with beams of sunlight coming down through it.
  const [deep, shallow] = [new Color('#0a4a78'), new Color('#4fd0e4')];
  part.add(
    'glow',
    sheet(
      pick(detail, 60, 30, 10),
      pick(detail, 14, 8, 4),
      (u, v): Point => [(u - 0.5) * 15, 6.2 - v * 6, -8.47],
      true,
    ),
    {
      colour: (x, y) => {
        const up = Math.max(0, Math.min(1, (y - 0.6) / 5));
        const beam = Math.max(0, Math.sin((x + y * 0.35) * 2.1) * Math.sin((x + y * 0.35) * 0.83));
        return deep
          .clone()
          .lerp(shallow, up ** 1.5 * 0.85)
          .lerp(new Color('#d6fbff'), beam ** 2 * up * 0.5)
          .multiplyScalar(0.72);
      },
    },
  );
  for (const side of [-1, 1])
    part.add(
      'glow',
      sheet(1, 6, (u, v): Point => [side * 7, 6.2 - v * 6, -8.5 + u * 3.85], side > 0),
      {
        colour: (_x, y) =>
          deep
            .clone()
            .lerp(shallow, Math.max(0, y - 1) * 0.09)
            .multiplyScalar(0.55),
      },
    );
  // The surface, seen from below.
  part.add(
    'glow',
    sheet(
      pick(detail, 30, 15, 6),
      pick(detail, 10, 5, 3),
      (u, v): Point => {
        const [x, z] = [(u - 0.5) * 14, -4.7 - v * 3.9];
        return [x, 5.75 + 0.08 * Math.sin(x * 3 + z * 2), z];
      },
      true,
    ),
    {
      colour: (x, _y, z) =>
        new Color('#7fe8f0').multiplyScalar(0.72 + 0.28 * Math.sin(x * 4 + Math.sin(z * 5) * 2)),
    },
  );
  return part;
}

/** The bow of a wooden ship, lying on its side, with a hole that somebody lives in. */
function wreck(part: Part, detail: Detail): void {
  const ship = new Part();
  const [across, along] = [pick(detail, 12, 8, 5), pick(detail, 14, 8, 4)];
  for (const flip of [false, true])
    ship.add(
      'wood',
      sheet(
        across,
        along,
        (u, v): Point => {
          const wide = 0.95 * (1 - v ** 2.4) + 0.02;
          const angle = (u - 0.5) * Math.PI * 1.1;
          const shrink = flip ? 0.94 : 1;
          return [
            Math.sin(angle) * wide * shrink,
            1.2 - Math.cos(angle) * 1.15 * shrink * (1 - 0.35 * v ** 3) + 0.5 * v ** 3,
            v * 3,
          ];
        },
        !flip,
      ),
      { colour: (_x, y) => (Math.floor(y * 6) % 2 ? '#6a5038' : '#58432f') },
    );
  for (let rib = 0; rib < pick(detail, 6, 4, 0); rib++) {
    const v = rib / 7;
    const wide = 0.95 * (1 - v ** 2.4);
    ship.add(
      'wood',
      tube(
        Array.from({ length: 7 }, (_, index): Point => {
          const angle = (index / 6 - 0.5) * Math.PI * 1.12;
          return [Math.sin(angle) * wide * 0.92, 1.25 - Math.cos(angle) * 1.06, v * 3];
        }),
        0.045,
        detail,
      ),
      { colour: '#3e2e20' },
    );
  }
  bar(ship, 'wood', [0, 0.6, 2.7], [0, 2.3, 4.1], 0.08, '#58432f', detail);
  bar(ship, 'wood', [0, 0.3, 0.9], [0.4, 3.0, 0.6], 0.09, '#58432f', detail);
  bar(ship, 'wood', [-0.6, 2.2, 0.8], [1.2, 2.4, 0.6], 0.05, '#58432f', detail);
  part.join(ship, { at: [4.3, 0.5, -7.6], turn: [0.1, -1.15, 0.42], size: 0.95 });
}

/** One half of a scalloped shell, hinged along its back edge at the origin. */
function shell(part: Part, at: Point, high: number, isTop: boolean, detail: Detail): void {
  for (const flip of [false, true])
    part.add(
      'gloss',
      sheet(
        pick(detail, 36, 20, 10),
        pick(detail, 8, 5, 3),
        (u, v): Point => {
          const angle = (u - 0.5) * Math.PI * 1.15;
          const ridge = 1 + 0.07 * Math.sin(u * Math.PI * 14) * v;
          const y = high * Math.sin(v * Math.PI * 0.85) * (1 + 0.15 * Math.sin(u * Math.PI * 14));
          return [
            Math.sin(angle) * v * 0.62 * ridge,
            (isTop ? 1 : -1) * y + (flip ? 0.008 : -0.008),
            Math.cos(angle) * v * 0.62 * ridge + 0.02,
          ];
        },
        flip,
      ),
      { at, colour: flip === isTop ? '#d8a8c8' : '#ffc6d8' },
    );
}

function fish(
  part: Part,
  at: Point,
  turn: number,
  size: number,
  back: string,
  belly: string,
  detail: Detail,
) {
  // It swims towards +Z.
  const one = new Part();
  const round = pick(detail, 12, 8, 5);
  one.add(
    'gloss',
    sheet(
      round,
      pick(detail, 9, 6, 4),
      (u, v): Point => {
        const angle = u * Math.PI * 2;
        const wide = Math.sin(Math.min(1, v * 1.04) * Math.PI) ** 0.75 * (1 - 0.35 * v);
        return [Math.sin(angle) * wide * 0.075, Math.cos(angle) * wide * 0.15, 0.25 - v * 0.5];
      },
      true,
    ),
    { colour: (_x, y, z) => (Math.abs(z - 0.06) < 0.045 ? CREAM : y > -0.03 ? back : belly) },
  );
  const tail = polygon([
    [-0.2, 0],
    [-0.38, 0.15],
    [-0.33, 0],
    [-0.38, -0.15],
  ]);
  one.add('gloss', cutout(tail, 0.015, detail), { turn: [0, -Math.PI / 2, 0], colour: belly });
  if (detail < 2) {
    const fin = polygon([
      [0.1, 0.13],
      [-0.08, 0.24],
      [-0.12, 0.1],
    ]);
    one.add('gloss', cutout(fin, 0.012, detail), { turn: [0, -Math.PI / 2, 0], colour: belly });
    for (const side of [-1, 1]) {
      one.add('gloss', new SphereGeometry(0.024, 8, 6), {
        at: [side * 0.052, 0.035, 0.16],
        colour: '#ffffff',
      });
      one.add('gloss', new SphereGeometry(0.013, 6, 5), {
        at: [side * 0.068, 0.036, 0.168],
        colour: '#101820',
      });
    }
  }
  part.join(one, { at, size, turn: [0, turn, 0] });
}

/** A ring of fish that swim round an upright pole. `way` is the way that the pole turns. */
function shoal(
  way: 1 | -1,
  back: string,
  belly: string,
  size: number,
  count: number,
  detail: Detail,
): Part {
  const part = new Part();
  for (let index = 0; index < count; index++) {
    const angle = index * 2.4;
    const radius = 0.75 + 0.42 * ((index * 0.618) % 1);
    fish(
      part,
      [Math.sin(angle) * radius, 0.75 * (((index * 0.7548) % 1) - 0.5), Math.cos(angle) * radius],
      angle + (way * Math.PI) / 2,
      size * (0.8 + 0.4 * ((index * 0.37) % 1)),
      back,
      belly,
      detail,
    );
  }
  return wet(part);
}

const SHARK = { back: '#5f7f96', belly: '#e6eef0' };

/** A shark that swims towards +Z, without its tail and its lower jaw. */
function shark(part: Part, detail: Detail, cell = pick(detail, 0.045, 0.07, 0.14)): void {
  const body = carve(
    0.03,
    blend(
      0.05,
      egg([0, 0, 0.1], [0.235, 0.27, 0.85]),
      limb([0, 0.02, 0.55], [0, 0.04, 1.02], 0.19, 0.06),
      limb([0, 0, -0.3], [0, 0.02, -0.8], 0.17, 0.06),
    ),
    egg([0, -0.17, 0.68], [0.17, 0.09, 0.27]),
  );
  part.add(
    'gloss',
    sculpt(body, [-0.32, -0.34, -0.95], [0.32, 0.36, 1.16], cell, (x, y, z, ...rest) => {
      void rest;
      if (y < -0.08 && y > -0.2 && z > 0.45 && z < 0.95 && Math.abs(x) < 0.15) return '#7c2030';
      return y > -0.05 + 0.02 * Math.sin(z * 9) ? SHARK.back : SHARK.belly;
    }),
  );
  const fin = (points: Flat[], placing: { at: Point; turn: Point }) =>
    part.add('gloss', cutout(smooth(points), 0.04, detail, pick(detail, 4, 2, 1)), {
      ...placing,
      colour: SHARK.back,
    });
  fin(
    [
      [0.22, 0],
      [0.02, 0.36],
      [-0.12, 0.42],
      [-0.16, 0],
    ],
    {
      at: [0.02, 0.22, 0.1],
      turn: [0, -Math.PI / 2, 0],
    },
  );
  for (const side of [-1, 1]) {
    fin(
      [
        [0, 0.2],
        [0.5, -0.12],
        [0.52, -0.22],
        [0, -0.12],
      ],
      {
        at: [side * 0.17, -0.12, 0.3],
        turn: [Math.PI / 2 + 0.05, side < 0 ? Math.PI : 0, side < 0 ? 0 : 0],
      },
    );
    if (detail === 2) continue;
    part.add('gloss', new SphereGeometry(0.036, 12, 9), {
      at: [side * 0.158, 0.07, 0.76],
      colour: '#0b1016',
    });
    for (let gill = 0; gill < 4; gill++)
      part.box('matte', [0.012, 0.13, 0.014], {
        at: [side * (0.225 - gill * 0.001), -0.01, 0.42 - gill * 0.055],
        turn: [0.25, 0, 0],
        colour: '#3c5468',
      });
    for (let tooth = 0; tooth < 6; tooth++)
      part.add('gloss', new ConeGeometry(0.02, 0.06, 5), {
        at: [side * (0.135 - tooth * 0.016), -0.125, 0.56 + tooth * 0.065],
        turn: [Math.PI, 0, 0],
        colour: '#ffffff',
      });
  }
}

function sharkTail(part: Part, detail: Detail): void {
  part.add(
    'gloss',
    cutout(
      smooth([
        [0.1, 0.06],
        [-0.18, 0.18],
        [-0.48, 0.52],
        [-0.36, 0.08],
        [-0.42, -0.28],
        [-0.16, -0.08],
        [0.1, -0.06],
      ]),
      0.05,
      detail,
      pick(detail, 4, 2, 1),
    ),
    {
      at: [0.025, 0.02, 0],
      turn: [0, -Math.PI / 2, 0],
      colour: SHARK.back,
    },
  );
}

function sharkJaw(part: Part, detail: Detail): void {
  const form = blend(0.03, limb([0, -0.03, 0.02], [0, -0.02, 0.4], 0.12, 0.06));
  part.add(
    'gloss',
    sculpt(
      form,
      [-0.16, -0.17, -0.12],
      [0.16, 0.012, 0.5],
      pick(detail, 0.035, 0.055, 0.1),
      (_x, y) => (y > -0.015 ? '#b03a4c' : SHARK.belly),
    ),
  );
  if (detail === 2) return;
  for (const side of [-1, 1])
    for (let tooth = 0; tooth < 5; tooth++)
      part.add('gloss', new ConeGeometry(0.017, 0.055, 5), {
        at: [side * (0.1 - tooth * 0.014), 0.03, 0.12 + tooth * 0.07],
        colour: '#ffffff',
      });
}

function turtle(part: Part, detail: Detail): void {
  const cell = pick(detail, 0.042, 0.07, 0.13);
  const back = egg([0, 0.05, 0], [0.42, 0.21, 0.52]);
  part.add(
    'gloss',
    sculpt(back, [-0.5, -0.06, -0.62], [0.5, 0.34, 0.62], cell, (x, y, z) => {
      const line = Math.min(
        Math.abs(Math.sin(z * 9.5)),
        Math.abs(Math.sin(x * 9 + (Math.floor((z * 9.5) / Math.PI) % 2) * 1.57)),
      );
      return y < 0.02 ? '#e8d79a' : line < 0.22 ? '#d8b45a' : '#4f7a3c';
    }),
  );
  const skin = blend(
    0.05,
    limb([0, 0, 0.42], [0, 0.07, 0.68], 0.1, 0.1),
    egg([0, 0.1, 0.76], [0.105, 0.1, 0.14]),
    mirrored(limb([0.24, -0.02, -0.42], [0.42, -0.05, -0.68], 0.07, 0.05)),
    egg([0, 0.0, 0], [0.38, 0.09, 0.48]),
  );
  part.add(
    'gloss',
    sculpt(skin, [-0.52, -0.16, -0.78], [0.52, 0.24, 0.95], cell, (x, y, z) =>
      Math.sin(x * 34) * Math.sin(z * 34) > 0.35 && y > 0 ? '#5f8f4a' : '#a8c878',
    ),
  );
  if (detail === 2) return;
  for (const side of [-1, 1])
    part.add('gloss', new SphereGeometry(0.026, 10, 7), {
      at: [side * 0.09, 0.13, 0.8],
      colour: '#0d1410',
    });
}

function octopus(part: Part, detail: Detail): void {
  // Its head and arms as far as the waist. The wreck hides the rest.
  const form = blend(
    0.09,
    egg([0, 0.55, -0.06], [0.33, 0.38, 0.33]),
    egg([0, 0.24, 0.05], [0.28, 0.18, 0.26]),
    mirrored(ball([0.15, 0.36, 0.24], 0.09)),
  );
  part.add(
    'gloss',
    sculpt(form, [-0.45, 0, -0.5], [0.45, 1.05, 0.5], pick(detail, 0.05, 0.08, 0.15), (x, y, z) =>
      Math.sin(x * 21) * Math.sin(y * 19) * Math.sin(z * 17) > 0.3 ? '#ffb08a' : '#e8603c',
    ),
  );
  for (let arm = 0; arm < 8; arm++) {
    const angle = ((arm + 0.5) / 8) * Math.PI * 2;
    const [sx, cz] = [Math.sin(angle), Math.cos(angle)];
    const curl = arm % 2 ? 0.34 : 0.12;
    part.add(
      'gloss',
      tube(
        [
          [sx * 0.16, 0.18, cz * 0.16 + 0.05],
          [sx * 0.45, 0.02, cz * 0.42 + 0.05],
          [sx * 0.72, 0.12, cz * 0.62 + 0.05],
          [sx * 0.8, 0.12 + curl, cz * 0.7 + 0.05],
          [sx * 0.68, 0.2 + curl, cz * 0.62 + 0.05],
        ],
        0.055,
        detail,
      ),
      { colour: '#e8603c' },
    );
  }
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.075, 14, 10), {
      at: [side * 0.155, 0.39, 0.29],
      colour: '#fff4d0',
    });
    part.box('gloss', [0.09, 0.025, 0.02], { at: [side * 0.155, 0.39, 0.36], colour: '#14100e' });
  }
}

/** The body of the ray, which flies over the audience. It swims towards +Z. */
function ray(part: Part, detail: Detail): void {
  const form = blend(
    0.05,
    egg([0, 0, 0], [0.32, 0.11, 0.55]),
    limb([0, 0, -0.45], [0, 0.02, -1.3], 0.05, 0.012),
    mirrored(limb([0.17, 0, 0.45], [0.19, -0.04, 0.68], 0.05, 0.035)),
  );
  part.add(
    'gloss',
    sculpt(
      form,
      [-0.4, -0.16, -1.35],
      [0.4, 0.16, 0.78],
      pick(detail, 0.04, 0.065, 0.12),
      (_x, y) => (y < -0.02 ? '#eef6f8' : '#2c4f78'),
    ),
  );
  if (detail === 2) return;
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.035, 10, 7), {
      at: [side * 0.25, 0.03, 0.36],
      colour: '#0b1016',
    });
    for (let gill = 0; gill < 4; gill++)
      part.box('matte', [0.09, 0.008, 0.02], {
        at: [side * 0.13, -0.098, 0.2 - gill * 0.07],
        turn: [0, side * 0.3, 0],
        colour: '#8fa8b8',
      });
  }
  part.add(
    'gloss',
    tube(
      [
        [-0.1, -0.082, 0.36],
        [0, -0.09, 0.32],
        [0.1, -0.082, 0.36],
      ],
      0.012,
      detail,
    ),
    { colour: '#6a8496' },
  );
}

function rayWing(part: Part, side: 1 | -1, detail: Detail): void {
  for (const flip of [false, true])
    part.add(
      'gloss',
      sheet(
        pick(detail, 12, 7, 3),
        pick(detail, 10, 6, 3),
        (u, v): Point => {
          const out = u ** 0.9;
          const chord = 0.5 * (1 - out) ** 0.75 + 0.015;
          const thick = 0.07 * (1 - out) * Math.sin(v * Math.PI);
          return [
            side * out * 1.25,
            (flip ? -1 : 1) * thick + 0.16 * out ** 2,
            0.02 - 0.28 * out ** 2 + (0.5 - v) * 2 * chord,
          ];
        },
        flip === side > 0,
      ),
      { colour: flip ? '#eef6f8' : '#2c4f78' },
    );
}

/** The whale, four and a half metres long. It swims towards +Z. */
function whale(part: Part, detail: Detail): void {
  const form = blend(
    0.12,
    egg([0, 0, 0.5], [0.82, 0.84, 1.75]),
    limb([0, 0, -0.6], [0, 0.12, -2.0], 0.55, 0.17),
    egg([0, 0.1, 1.4], [0.6, 0.55, 0.95]),
  );
  part.add(
    'gloss',
    sculpt(form, [-1, -1, -2.25], [1, 1.05, 2.5], pick(detail, 0.085, 0.13, 0.26), (x, y, z) => {
      if (y < -0.12 + 0.05 * Math.max(0, z))
        return Math.sin(x * 26) > 0.35 && z > -0.2 ? '#a8bcc8' : '#e4edf0';
      return Math.sin(x * 9 + z * 5) * Math.sin(z * 8 + y * 7) > 0.72 ? '#6f94b0' : '#34597c';
    }),
  );
  part.add(
    'gloss',
    tube(
      [
        [-0.72, -0.1, 0.9],
        [-0.62, -0.02, 1.7],
        [0, 0.1, 2.36],
        [0.62, -0.02, 1.7],
        [0.72, -0.1, 0.9],
      ],
      0.035,
      detail,
    ),
    { colour: '#1c3650' },
  );
  part.add(
    'gloss',
    cutout(
      smooth([
        [0.2, 0],
        [-0.1, 0.24],
        [-0.24, 0.26],
        [-0.26, 0],
      ]),
      0.08,
      detail,
      3,
    ),
    {
      at: [0.04, 0.64, -0.7],
      turn: [0, -Math.PI / 2, 0],
      colour: '#34597c',
    },
  );
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.07, 14, 10), {
      at: [side * 0.76, 0.06, 1.02],
      colour: '#f4f8fa',
    });
    part.add('gloss', new SphereGeometry(0.045, 12, 9), {
      at: [side * 0.8, 0.06, 1.04],
      colour: '#0b1016',
    });
  }
  // The flipper on the far side does not need to move.
  part.join(whaleFlipper(detail), { at: [-0.72, -0.45, 0.9], turn: [0, 0, Math.PI] });
}

function whaleFlipper(detail: Detail): Part {
  const part = new Part();
  const form = limb([0, 0, 0], [1.05, -0.35, -0.55], 0.17, 0.09);
  part.add(
    'gloss',
    sculpt(
      form,
      [-0.2, -0.55, -0.75],
      [1.25, 0.25, 0.25],
      pick(detail, 0.07, 0.11, 0.2),
      (_x, y) => (y < -0.22 ? '#dfe9ee' : '#34597c'),
    ),
  );
  return part;
}

function jellyfish(part: Part, detail: Detail): void {
  for (const flip of [false, true])
    part.add(
      'glow',
      sheet(
        pick(detail, 24, 14, 8),
        pick(detail, 8, 5, 3),
        (u, v): Point => {
          const angle = u * Math.PI * 2;
          const wide = 0.32 * Math.sin(v * Math.PI * 0.56) * (1 + 0.05 * v * Math.sin(angle * 8));
          return [
            Math.sin(angle) * wide,
            0.34 * Math.cos(v * Math.PI * 0.56),
            Math.cos(angle) * wide,
          ];
        },
        flip,
      ),
      {
        colour: (x, y) =>
          new Color('#f08ad0')
            .lerp(new Color('#8a5ae0'), 0.5 + 0.5 * Math.sin(x * 16))
            .multiplyScalar(0.45 + y),
      },
    );
  for (let arm = 0; arm < pick(detail, 9, 6, 3); arm++) {
    const angle = arm * 2.4;
    const [x, z] = [Math.sin(angle) * 0.17, Math.cos(angle) * 0.17];
    part.add(
      'glow',
      tube(
        Array.from({ length: 5 }, (_, index): Point => [
          x * (1 - index * 0.08) + 0.05 * Math.sin(index * 1.9 + arm),
          0.02 - index * 0.19,
          z + 0.05 * Math.cos(index * 1.7 + arm),
        ]),
        0.013,
        detail === 0 ? 1 : 2,
      ),
      { colour: '#b878d8' },
    );
  }
}

function kelp(part: Part, detail: Detail): void {
  for (let stalk = 0; stalk < 3; stalk++) {
    const high = 2.3 + stalk * 0.55;
    for (const flip of [false, true])
      part.add(
        'leaf',
        sheet(
          2,
          pick(detail, 26, 14, 6),
          (u, v): Point => {
            const wide = 0.11 * (0.4 + Math.abs(Math.sin(v * 13))) * (1 - 0.6 * (1 - v));
            const y = high * (1 - v);
            return [
              stalk * 0.24 - 0.24 + (u - 0.5) * 2 * wide + 0.14 * Math.sin(y * 2 + stalk),
              y,
              0.1 * stalk + 0.1 * Math.cos(y * 2.4 + stalk) + 0.03 * Math.cos((u - 0.5) * 3),
            ];
          },
          flip,
        ),
        { colour: stalk % 2 ? '#5f9a3c' : '#8aa83c' },
      );
  }
}

function inside(detail: Detail): Part {
  const part = new Part();
  hall(
    part,
    motion,
    {
      walls: '#23476a',
      panel: '#2f6286',
      carpet: '#20405c',
      trim: '#4fc6cc',
      ceiling: '#101f38',
      seat: '#1f8c94',
    },
    detail,
  );
  stageFront(
    part,
    { z: -4.6, half: SCREEN.half, low: SCREEN.low, high: SCREEN.high },
    '#0d1626',
    detail,
  );
  const [wide, high] = [SCREEN.half * 2 + 0.36, SCREEN.high - SCREEN.low + 0.36];
  const middle = (SCREEN.high + SCREEN.low) / 2;
  for (const side of [-1, 1]) {
    part.add('gloss', rounded([0.22, high, 0.36], 0.06, detail), {
      at: [side * (wide / 2 - 0.08), middle, -4.55],
      colour: '#0a1220',
    });
    part.add('gloss', rounded([wide, 0.22, 0.36], 0.06, detail), {
      at: [0, middle + side * (high / 2 - 0.08), -4.55],
      colour: '#0a1220',
    });
    // A strip of light round the screen, and loudspeakers beside it.
    part.box('glow', [0.05, high + 0.1, 0.03], {
      at: [side * (wide / 2 + 0.1), middle, -4.56],
      colour: '#2fb6c4',
    });
    part.box('glow', [wide + 0.24, 0.05, 0.03], {
      at: [0, middle + side * (high / 2 + 0.05), -4.56],
      colour: '#2fb6c4',
    });
    part.add('gloss', rounded([1.1, 2.6, 0.55], 0.08, detail), {
      at: [side * 7.1, 2.1, -4.25],
      colour: '#151b26',
    });
    for (const [y, radius] of [
      [1.4, 0.4],
      [2.25, 0.28],
      [2.9, 0.16],
    ] as const) {
      part.add('metal', new TorusGeometry(radius, 0.035, 8, pick(detail, 26, 16, 9)), {
        at: [side * 7.1, y, -3.96],
        colour: '#5a6674',
      });
      part.add('matte', new SphereGeometry(radius * 0.9, pick(detail, 18, 12, 7), 8), {
        at: [side * 7.1, y, -3.99],
        size: [1, 1, 0.2],
        colour: '#262e3a',
      });
    }
    // Waves along the walls, one behind the other.
    for (const [depth, y, colour] of [
      [0.09, 1.9, '#2a6f94'],
      [0.13, 1.45, '#2f94a8'],
    ] as const) {
      const points: Flat[] = [
        [3.3, -0.6],
        [-3.3, -0.6],
      ];
      const count = pick(detail, 44, 22, 8);
      for (let point = 0; point <= count; point++) {
        const x = -3.3 + (point / count) * 6.6;
        points.push([x, 0.22 * Math.sin(x * 2.6 + y * 4) + 0.08 * Math.sin(x * 5.2 + y)]);
      }
      part.add('gloss', cutout(polygon(points), 0.03, detail, 1), {
        at: [side * (8.25 - depth), y, -0.75],
        turn: [0, (-side * Math.PI) / 2, 0],
        colour,
      });
    }
  }
  // The counter in the foyer, with popcorn and bottles.
  part.add('gloss', rounded([1.9, 1.05, 0.55], 0.08, detail), {
    at: [-7.2, 0.62, 4.95],
    colour: TEAL,
  });
  part.add('gold', rounded([2.0, 0.07, 0.65], 0.03, detail), {
    at: [-7.2, 1.17, 4.95],
    colour: GOLD,
  });
  part.add('bulb', rounded([0.62, 0.62, 0.42], 0.03, detail), {
    at: [-7.6, 1.52, 4.95],
    colour: '#ffdf94',
  });
  for (const y of [1.24, 1.86])
    part.add('gloss', rounded([0.74, 0.1, 0.52], 0.03, detail), {
      at: [-7.6, y, 4.95],
      colour: '#d8433c',
    });
  if (detail < 2)
    for (let bucket = 0; bucket < 3; bucket++) {
      const x = -7.0 + bucket * 0.27;
      part.add('gloss', new CylinderGeometry(0.1, 0.075, 0.24, 12), {
        at: [x, 1.32, 4.9],
        colour: bucket % 2 ? CREAM : '#d8433c',
      });
      for (let piece = 0; piece < 7; piece++)
        part.add('matte', new SphereGeometry(0.035, 6, 5), {
          at: [
            x + 0.055 * Math.sin(piece * 2.4),
            1.45 + 0.012 * (piece % 3),
            4.9 + 0.055 * Math.cos(piece * 2.4),
          ],
          colour: '#fff3c4',
        });
    }
  for (const [x, creature] of [
    [-3.4, 'shark'],
    [3.0, 'turtle'],
  ] as const) {
    // Posters for the film. The animals on them are the real ones, squashed flat.
    part.add('gold', rounded([2.0, 1.4, 0.06], 0.03, detail), { at: [x, 2.35, 2.9], colour: GOLD });
    part.box('matte', [1.86, 1.26, 0.07], { at: [x, 2.35, 2.905], colour: '#2f9fbe' });
    const animal = new Part();
    if (creature === 'shark') {
      shark(animal, 1);
      const tail = new Part();
      sharkTail(tail, 1);
      animal.join(tail, { at: [0, 0, -0.72] });
    } else turtle(animal, 1);
    if (detail < 2)
      part.join(animal, {
        at: [x, 2.35, 2.98],
        turn: creature === 'shark' ? [0, Math.PI / 2, 0] : [Math.PI / 2, 0, 0],
        size: creature === 'shark' ? [0.12, 0.8, 0.8] : [0.8, 0.12, 0.8],
      });
  }
  lightUp(part, LAMPS, AMBIENT);
  part.join(sea(detail));
  return part;
}

function outside(detail: Detail): Part {
  const part = new Part();
  hallOutside(
    part,
    {
      wall: NAVY,
      trim: '#e9dcc0',
      paving: '#b9c2c8',
      cloth: TEAL,
      fence: ['#1d4a5c', '#8fe6e4'],
    },
    detail,
  );
  // Waves across the front, in three depths, breaking higher towards the middle.
  const wave = (z: number, low: number, rise: number, colour: string, start: number) => {
    const points: Flat[] = [
      [8.4, 0.5],
      [-8.4, 0.5],
    ];
    const count = pick(detail, 90, 46, 18);
    for (let point = 0; point <= count; point++) {
      const x = -8.4 + (point / count) * 16.8;
      const crest = Math.abs(Math.sin(x * 1.35 + start)) ** 0.7;
      points.push([x, low + rise * Math.exp(-((x / 4.2) ** 2)) + 0.42 * (1 - crest)]);
    }
    const shape = polygon(points);
    for (const door of HALL.doors)
      shape.holes.push(
        polygon([
          [door - 1.15, 0.501],
          [door - 1.15, 3.0],
          [door + 1.15, 3.0],
          [door + 1.15, 0.501],
        ]),
      );
    part.add('gloss', cutout(shape, 0.1, detail, 1), { at: [0, 0, FRONT + z], colour });
  };
  wave(0.02, 4.75, 0.75, '#2f6f9a', 0.4);
  wave(0.13, 4.1, 0.7, TEAL, 1.6);
  wave(0.24, 3.35, 0.6, '#48b9bd', 2.9);
  if (detail < 2)
    for (let bubble = 0; bubble < 34; bubble++) {
      const x = -7.9 + ((bubble * 0.618) % 1) * 15.8;
      const y = 1.0 + ((bubble * 0.7548) % 1) * 3.6;
      if (HALL.doors.some((door) => Math.abs(x - door) < 1.5) && y < 3.4) continue;
      part.add('gloss', new SphereGeometry(0.08 + 0.06 * (bubble % 3), 12, 9), {
        at: [x, y, FRONT + 0.34],
        size: [1, 1, 0.4],
        colour: '#c4f4f2',
      });
    }

  // A shark that has broken through the wall over the canopy, in a burst of spray.
  const beast = new Part();
  shark(beast, detail, pick(detail, 0.04, 0.06, 0.1));
  const jaw = new Part();
  sharkJaw(jaw, detail);
  beast.join(jaw, { at: [0, -0.12, 0.42], turn: [0.5, 0, 0] });
  part.join(beast, { at: [0, 5.35, FRONT + 0.3], size: 2.9, turn: [-0.22, 0, 0] });
  const splash: Flat[] = [];
  for (let point = 0; point < 26; point++) {
    const angle = (point / 26) * Math.PI * 2;
    const radius = point % 2 ? 1.15 : 1.75 + 0.35 * Math.sin(point * 1.7);
    splash.push([Math.sin(angle) * radius, Math.cos(angle) * radius]);
  }
  part.add('gloss', cutout(smooth(splash), 0.12, detail, pick(detail, 3, 2, 1)), {
    at: [0, 5.2, FRONT + 0.34],
    colour: '#e8fbfb',
  });
  part.add(
    'gloss',
    cutout(
      smooth(splash.map(([x, y]): Flat => [x * 0.74, y * 0.74])),
      0.12,
      detail,
      pick(detail, 3, 2, 1),
    ),
    {
      at: [0, 5.2, FRONT + 0.42],
      colour: AQUA,
    },
  );

  // The name on a tall curved crown over the front, with lamps along its edges.
  const crown = smooth([
    [-6.6, 0],
    [-6.6, 1.2],
    [-4.4, 1.55],
    [-2.8, 2.9],
    [0, 3.45],
    [2.8, 2.9],
    [4.4, 1.55],
    [6.6, 1.2],
    [6.6, 0],
  ]);
  part.add('gold', cutout(crown, 0.2, detail, pick(detail, 8, 4, 2)), {
    at: [0, 7.1, FRONT - 0.42],
    size: [1.03, 1.05, 1],
    colour: GOLD,
  });
  part.add('gloss', cutout(crown, 0.3, detail, pick(detail, 8, 4, 2)), {
    at: [0, 7.1, FRONT - 0.42],
    colour: TEAL,
  });
  part.box('gloss', [13.6, 1.0, 0.7], { at: [0, 6.75, FRONT - 0.6], colour: NAVY });
  board(
    part,
    [0, 8.15, FRONT + 0.05],
    [6.9, 1.35],
    NAVY,
    detail,
    lettering(
      '4D CINEMA',
      { high: 0.95, stroke: 0.18, deep: 0.12, colour: '#ffe08a', material: 'bulb' },
      detail,
    ),
  );
  if (detail < 2)
    for (let lamp = 0; lamp < 13; lamp++)
      for (const y of [7.4, 8.9]) bulb(part, [-3.4 + lamp * 0.567, y, FRONT + 0.1], 0.06, detail);
  // A reel of film above the name, and its film running down each side.
  const reel = new Part();
  reel.add('metal', new CylinderGeometry(0.75, 0.75, 0.16, pick(detail, 34, 18, 10)), {
    turn: [Math.PI / 2, 0, 0],
    colour: '#c4ccd4',
  });
  for (let hole = 0; hole < 5; hole++) {
    const angle = (hole / 5) * Math.PI * 2;
    reel.add('gloss', new CylinderGeometry(0.19, 0.19, 0.04, pick(detail, 18, 11, 7)), {
      at: [Math.sin(angle) * 0.43, Math.cos(angle) * 0.43, 0.08],
      turn: [Math.PI / 2, 0, 0],
      colour: NAVY,
    });
  }
  part.join(reel, { at: [0, 9.75, FRONT + 0.05] });
  for (const side of [-1, 1]) {
    const film = new Part();
    film.box('gloss', [0.62, 5.2, 0.05], { colour: '#1a1d24' });
    for (let frame = 0; frame < pick(detail, 9, 9, 0); frame++) {
      film.box(frame % 3 ? 'gloss' : 'bulb', [0.36, 0.42, 0.03], {
        at: [0, -2.3 + frame * 0.575, 0.025],
        colour: ['#8fe6f4', '#ffd98a', '#5fb8d8'][frame % 3] as string,
      });
      for (const edge of [-1, 1])
        for (const y of [-0.14, 0.14])
          film.box('gloss', [0.07, 0.1, 0.03], {
            at: [edge * 0.25, -2.3 + frame * 0.575 + y, 0.025],
            colour: CREAM,
          });
    }
    part.join(film, { at: [side * 7.45, 3.6, FRONT + 0.5] });
    // Rounded corners, in bands, as on old picture houses.
    for (let band = 0; band < 4; band++)
      part.add(
        'gloss',
        new CylinderGeometry(1.0 - band * 0.12, 1.0 - band * 0.12, 0.34, pick(detail, 26, 14, 8)),
        { at: [side * 7.3, 6.55 + band * 0.34, 4.3], colour: band % 2 ? CREAM : TEAL },
      );
    part.add('bulb', new SphereGeometry(0.42, pick(detail, 20, 12, 7), pick(detail, 14, 8, 5)), {
      at: [side * 7.3, 8.05, 4.3],
      colour: '#bff4f6',
    });
  }
  // A curved roof behind, like the back of a wave.
  part.add(
    'gloss',
    sheet(pick(detail, 26, 14, 7), 6, (u, v): Point => {
      const angle = (u - 0.5) * Math.PI;
      return [Math.sin(angle) * 8.5, 6.45 + Math.cos(angle) * 1.55, 4.9 - v * 13.6];
    }),
    { colour: (_x, _y, z) => (Math.floor((z + 20) / 1.13) % 2 ? '#24507a' : '#2b5d8a') },
  );
  for (const [z, turn] of [
    [4.9, 0],
    [-8.68, Math.PI],
  ] as const) {
    const arch: Flat[] = Array.from({ length: 17 }, (_, index) => {
      const angle = (index / 16 - 0.5) * Math.PI;
      return [Math.sin(angle) * 8.5, Math.cos(angle) * 1.55];
    });
    part.add('gloss', cutout(polygon(arch), 0.05, detail, 1), {
      at: [0, 6.42, z],
      turn: [0, turn, 0],
      colour: NAVY,
    });
  }
  canopy(part, { y: 3.5, wide: 6.6, deep: 1.6, colour: NAVY, trim: GOLD }, detail);
  // The ticket desk is a giant shell.
  const z = 6.2;
  part.add('gloss', new CylinderGeometry(0.95, 0.8, 1.05, pick(detail, 24, 14, 8), 1), {
    at: [0, 0.6, z],
    colour: TEAL,
  });
  part.add('gold', new CylinderGeometry(1.05, 1.05, 0.08, pick(detail, 26, 14, 8)), {
    at: [0, 1.14, z],
    colour: GOLD,
  });
  for (const flip of [false, true])
    part.add(
      'gloss',
      sheet(
        pick(detail, 44, 22, 10),
        pick(detail, 6, 4, 2),
        (u, v): Point => {
          const angle = (u - 0.5) * Math.PI;
          const ridge = 1 + 0.06 * Math.sin(u * Math.PI * 16) * v;
          return [
            Math.sin(angle) * v * 1.1 * ridge,
            1.15 + Math.cos(angle) * v * 1.35 * ridge,
            z - 0.55 + 0.45 * v ** 2 + (flip ? 0.01 : 0),
          ];
        },
        flip,
      ),
      { colour: flip ? '#ffc6d8' : '#e898b4' },
    );
  for (const side of [-1, 1])
    ropes(
      part,
      [
        [side * 3, 0.08, 6.0],
        [side * 3, 0.08, 7.4],
        [side * 3, 0.08, 8.6],
      ],
      TEAL,
      detail,
    );
  // Coral in planters at the corners.
  for (const side of [-1, 1]) {
    part.add('gloss', rounded([1.8, 0.6, 1.5], 0.12, detail), {
      at: [side * 7.5, 0.36, 6.9],
      colour: CREAM,
    });
    branches(part, [side * 7.8, 0.6, 6.7], 1.35, '#ff7d5a', detail);
    fan(part, [side * 7.1, 0.6, 6.9], 0.95, '#b04fc0', detail);
    part.add('matte', faceted(new SphereGeometry(0.42, 9, 6)), {
      at: [side * 7.6, 0.72, 7.25],
      size: [1, 0.6, 0.8],
      colour: '#ffb23c',
    });
  }
  moulding(part, [-8.45, FRONT + 0.3], [8.45, FRONT + 0.3], 0.5, [0.1, 0.1], AQUA);
  return part;
}

/** A row of seats on a plate that rocks. It is measured from the floor in the middle of the row. */
function seatRow(platform: number, detail: Detail): Part {
  const part = new Part();
  const row = motion.rows.find((each) => each.platform === platform);
  if (!row) return part;
  const wide = row.seats * row.gap;
  part.add('cloth', rounded([wide + 0.3, 0.05, 1.12], 0.02, detail), {
    at: [0, -0.015, -0.16],
    colour: '#2c5674',
  });
  part.add('metal', rounded([wide + 0.34, 0.03, 1.16], 0.01, detail), {
    at: [0, -0.03, -0.16],
    colour: PAINT.steel,
  });
  const origin: Point = [row.x, row.floor, row.z];
  seatsOf(part, motion, platform, { seat: TEAL, trim: '#24344c' }, detail, origin);
  return lit(part, origin);
}

function build(detail: Detail): Parts {
  const make = (paint: (part: Part) => void): Part => {
    const part = new Part();
    paint(part);
    return part;
  };
  return {
    static: outside(detail),
    inside: inside(detail),
    'inside-platform': seatRow(0, detail),
    'inside-platform-wide': seatRow(motion.rows.length - 1, detail),
    'inside-shoal-gold': shoal(1, '#ffb52c', '#ff7a2c', 1, pick(detail, 16, 12, 7), detail),
    'inside-shoal-blue': shoal(-1, '#2f7fe0', '#ffd84a', 0.8, pick(detail, 20, 14, 8), detail),
    'inside-jellyfish': make((part) => jellyfish(part, detail)),
    'inside-turtle': wet(make((part) => turtle(part, detail))),
    ...Object.fromEntries(
      ([-1, 1] as const).map((side) => [
        `inside-turtle-flipper-${side < 0 ? 'left' : 'right'}`,
        wet(
          make((part) => {
            const form = limb([0, 0, 0], [side * 0.55, 0.02, -0.3], 0.085, 0.045);
            part.add(
              'gloss',
              sculpt(
                form,
                [side < 0 ? -0.66 : -0.1, -0.1, -0.4],
                [side < 0 ? 0.1 : 0.66, 0.12, 0.12],
                pick(detail, 0.035, 0.06, 0.1),
                () => '#a8c878',
              ),
              { size: [1, 0.5, 1] },
            );
          }),
        ),
      ]),
    ),
    'inside-shark': wet(make((part) => shark(part, detail))),
    'inside-shark-tail': wet(make((part) => sharkTail(part, detail))),
    'inside-shark-jaw': wet(make((part) => sharkJaw(part, detail))),
    'inside-ray': wet(make((part) => ray(part, detail))),
    'inside-ray-wing-left': wet(make((part) => rayWing(part, -1, detail))),
    'inside-ray-wing-right': wet(make((part) => rayWing(part, 1, detail))),
    'inside-whale': wet(make((part) => whale(part, detail))),
    'inside-whale-tail': wet(
      make((part) => {
        const fluke = smooth([
          [0, 0.2],
          [0.35, -0.1],
          [1.0, -0.62],
          [0.42, -0.52],
          [0, -0.36],
          [-0.42, -0.52],
          [-1.0, -0.62],
          [-0.35, -0.1],
        ]);
        part.add('gloss', cutout(fluke, 0.09, detail, pick(detail, 5, 3, 1)), {
          at: [0, 0.16, 0],
          turn: [Math.PI / 2, 0, 0],
          colour: '#34597c',
        });
      }),
    ),
    'inside-whale-flipper': wet(whaleFlipper(detail)),
    'inside-octopus': wet(make((part) => octopus(part, detail))),
    'inside-clam': wet(make((part) => shell(part, [0, 0, 0], 0.17, true, detail))),
    'inside-bubbles': make((part) => {
      for (let bubble = 0; bubble < pick(detail, 14, 9, 4); bubble++) {
        const share = bubble / 14;
        part.add(
          'gloss',
          new SphereGeometry(
            0.03 + 0.045 * ((bubble * 0.618) % 1),
            pick(detail, 10, 7, 5),
            pick(detail, 7, 5, 4),
          ),
          {
            at: [0.12 * Math.sin(bubble * 2.4), share * 2.1, 0.12 * Math.cos(bubble * 2.4)],
            colour: '#dffaff',
          },
        );
      }
    }),
    'inside-kelp': wet(make((part) => kelp(part, detail))),
  };
}

export default { build, shading: 0.55 } satisfies ModelSource;
