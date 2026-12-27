import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { cutout } from '../kit/buildings.ts';
import { PAINT, bar, rounded, sheet, tube } from '../kit/fairground.ts';
import { tufts } from '../kit/grounds.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import {
  along,
  around,
  blob,
  cycle,
  drum,
  hoop,
  legs,
  onWheel,
  plaque,
  polar,
  star,
  surroundings,
} from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { ball, blend, egg, limb, sculpt } from '../kit/sculpt.ts';
import { TURN, boardingDeck, cloud, glint, nameBoard, rims, turned } from '../kit/wheels.ts';

/** These follow the Ride's definition. */
const RADIUS = 9.5;
const AXLE = 12.6;
const CABINS = 10;
const RIM = 1.36;
const SEAT = -1.5;
const FLOOR = 0.42;

const SPACE = {
  night: '#22306a',
  deep: '#161d42',
  blue: '#4b63b8',
  silver: '#cdd6ea',
  gold: '#e6bd57',
  moon: '#f6e9bd',
  star: '#fff0a8',
  grey: '#aeb3bf',
} as const;

const MOONS = [
  { moon: '#f8e3a0', shade: '#e6c56d', seat: '#3b4fa3' },
  { moon: '#dfe8f8', shade: '#b4c4e2', seat: '#8a4fa8' },
  { moon: '#f8c9cf', shade: '#e39aa8', seat: '#36508f' },
  { moon: '#c9efdf', shade: '#93ccb4', seat: '#7a3f7d' },
  { moon: '#e2d0fa', shade: '#b79fe0', seat: '#2f6f8a' },
] as const;

/** A crescent is a circle with a smaller circle bitten out of its top. */
const ARC = { radius: 1.38, middle: -1.22, bite: 1.06, shift: 0.54 };

/** How far in the bite reaches, in a direction measured from straight down. */
const biteAt = (angle: number): number => {
  const down = ARC.shift * Math.cos(angle);
  return Math.sqrt(down ** 2 + ARC.bite ** 2 - ARC.shift ** 2) - down;
};

function cabin({ moon, shade, seat }: (typeof MOONS)[number], detail: Detail): Part {
  const part = new Part();
  const tip = 2.36;
  const count = 17;
  const places = Array.from({ length: count }, (_, index) => {
    const angle = ((index / (count - 1)) * 2 - 1) * tip;
    const inner = Math.min(biteAt(angle), ARC.radius);
    return { angle, middle: (ARC.radius + inner) / 2, half: (ARC.radius - inner) / 2 };
  });
  const path = places.map(({ angle, middle }): Point => [
    Math.sin(angle) * middle,
    ARC.middle - Math.cos(angle) * middle,
    0,
  ]);
  const body = sweep({
    path,
    rows: pick(detail, 40, 22, 10),
    sides: pick(detail, 22, 14, 7),
    radius: (share) => {
      const place = share * (count - 1);
      const [low, high] = [Math.floor(place), Math.ceil(place)];
      const [a, b] = [places[low]?.half ?? 0, places[high]?.half ?? 0];
      return Math.max(0.03, a + (b - a) * (place - low));
    },
  });
  part.add('gloss', body, {
    size: [1, 1, 1.18],
    colour: (_, y, z) => (y < -2.3 || z < -0.4 ? shade : moon),
  });
  // A padded seat fits into the curve, with a back like a piece of the night.
  part.add('cloth', rounded([1.74, 0.2, 0.62], 0.08, detail), {
    at: [0, SEAT - 0.1, -0.02],
    colour: seat,
  });
  part.add('gloss', rounded([1.5, 0.22, 0.6], 0.05, detail), {
    at: [0, SEAT - 0.26, -0.02],
    colour: SPACE.gold,
  });
  const back =
    (lift: number) =>
    (u: number, v: number): Point => {
      const x = (u - 0.5) * 2 * (0.92 - v * 0.12);
      return [x, SEAT - 0.02 + v * (0.46 + 0.16 * Math.cos(x * 1.6)), -0.33 - v * 0.09 + lift];
    };
  part.add('cloth', sheet(pick(detail, 10, 6, 2), pick(detail, 4, 2, 1), back(0.045)), {
    colour: seat,
  });
  part.add('cloth', sheet(pick(detail, 10, 6, 2), pick(detail, 4, 2, 1), back(-0.045), true), {
    colour: seat,
  });
  if (detail < 2) {
    const line = Array.from({ length: 11 }, (_, index) => back(0)(index / 10, 1));
    part.add('gold', tube([back(0)(0, 0), ...line, back(0)(1, 0)], 0.045, 1), {
      colour: SPACE.gold,
    });
  }
  // A soft cloud to rest the feet on, held out by two gold arms.
  for (const [x, size] of [
    [-0.72, 0.21],
    [-0.36, 0.27],
    [0.02, 0.29],
    [0.4, 0.26],
    [0.74, 0.2],
  ] as const) {
    if (detail === 2 && size < 0.25) continue;
    part.add('matte', blob(detail, 14), {
      at: [x, -2.18, 0.62],
      size: [size, size * 0.72, size * 0.92],
      colour: (_, y) => (y > -2.22 ? '#ffffff' : '#ccd6ec'),
    });
  }
  // The lap bar, and the yoke that joins the two horns to the pin.
  const [left, right] = [path[0] as Point, path[count - 1] as Point];
  part.add(
    'gold',
    tube(
      [
        left,
        [left[0] * 0.8, -0.1, 0],
        [left[0] * 0.4, -0.01, 0],
        [0, 0, 0],
        [right[0] * 0.4, -0.01, 0],
        [right[0] * 0.8, -0.1, 0],
        right,
      ],
      0.045,
      detail === 0 ? 1 : 2,
    ),
    { colour: SPACE.gold },
  );
  bar(part, 'gold', [0, 0, -1.16], [0, 0, 1.16], 0.06, SPACE.gold, detail);
  if (detail === 2) return part;
  part.add(
    'metal',
    tube(
      [
        [-1.02, -1.46, 0.2],
        [-0.95, -1.3, 0.42],
        [-0.7, -1.27, 0.5],
        [0.7, -1.27, 0.5],
        [0.95, -1.3, 0.42],
        [1.02, -1.46, 0.2],
      ],
      0.027,
      1,
    ),
    { colour: PAINT.steel },
  );
  for (const side of [-1, 1]) {
    bar(part, 'gold', [side * 0.55, -2.1, 0.3], [side * 0.55, -2.18, 0.6], 0.04, SPACE.gold, 1);
    part.add('gold', blob(1), { at: side < 0 ? left : right, size: 0.085, colour: SPACE.gold });
    // Little stars dangle from the horns.
    const [x, y] = side < 0 ? left : right;
    bar(part, 'metal', [x, y, 0], [x, y - 0.3, 0], 0.008, SPACE.silver, 2);
    part.add('glow', plaque(star(5, 0.11, 0.05), 0.04, 1), {
      at: [x, y - 0.38, 0],
      colour: SPACE.star,
    });
  }
  part.add('glow', plaque(star(5, 0.16, 0.07), 0.06, 1), { at: [0, -0.24, 0], colour: SPACE.star });
  bar(part, 'metal', [0, 0, 0], [0, -0.12, 0], 0.01, SPACE.silver, 2);
  // Shallow craters on the back, round a sleepy smile.
  const eye = (x: number) =>
    part.add('gloss', new TorusGeometry(0.1, 0.018, 4, 12, Math.PI), {
      at: [x, -1.97, -0.475],
      turn: [0, 0, Math.PI],
      colour: SPACE.deep,
    });
  eye(-0.2);
  eye(0.2);
  part.add('gloss', new TorusGeometry(0.13, 0.018, 4, 12, Math.PI * 0.8), {
    at: [0, -2.12, -0.475],
    turn: [0, 0, Math.PI * 1.1],
    colour: '#b4485c',
  });
  for (const angle of [-1.5, -1.05, 1.0, 1.4])
    for (const face of [-1, 1]) {
      const { middle, half } = {
        middle: (ARC.radius + biteAt(angle)) / 2,
        half: (ARC.radius - biteAt(angle)) / 2,
      };
      part.add('gloss', blob(1), {
        at: [Math.sin(angle) * middle, ARC.middle - Math.cos(angle) * middle, face * half * 1.15],
        size: [half * 0.42, half * 0.42, 0.018],
        colour: shade,
      });
    }
  return part;
}

function wheel(detail: Detail): Part {
  const part = new Part();
  rims(
    part,
    {
      radius: RADIUS,
      half: RIM,
      cabins: CABINS,
      depth: 0.9,
      colour: SPACE.night,
      lattice: SPACE.silver,
      thick: 0.13,
      lights: 3,
    },
    detail,
  );
  const pointed = (size: number) => cutout(star(5, size, size * 0.45), 0.1, 2);
  for (const side of [-1, 1]) {
    const z = side * RIM;
    const face = z - (side > 0 ? 0 : 0.1);
    around(CABINS, (angle) => {
      bar(
        part,
        'metal',
        onWheel(angle, 1.2, side * 1.5),
        onWheel(angle, RADIUS - 0.9, z),
        0.06,
        SPACE.silver,
        detail,
      );
      if (detail === 2) return;
      // Constellations: bright stars joined up with thin lines, a different sort in every other bay.
      const step = TURN / CABINS;
      const isPlough = Math.round(angle / step) % 2 === 0;
      const places = (
        isPlough
          ? [
              [0, 7.6],
              [0.3, 7.0],
              [0.55, 7.45],
              [0.75, 6.6],
              [0.5, 5.9],
              [0.72, 5.1],
              [1, 5.6],
            ]
          : [
              [0, 5.6],
              [0.28, 6.5],
              [0.5, 5.6],
              [0.68, 6.7],
              [0.46, 7.5],
              [1, 7.6],
            ]
      ).map(([share, radius]) => onWheel(angle + step * (share as number), radius as number, z));
      places
        .slice(1)
        .forEach((place, index) =>
          bar(part, 'metal', places[index] as Point, place, 0.03, SPACE.blue, 2),
        );
      places.forEach(([x, y], index) =>
        part.add('glow', pointed(index % 3 === 0 ? 0.3 : 0.2), {
          at: [x, y, face],
          turn: [0, 0, angle + index],
          colour: index % 2 ? '#ffffff' : SPACE.star,
        }),
      );
      glint(part, onWheel(angle, 3.2, z + side * 0.12), 0.1, detail);
    });
    hoop(part, 'gloss', [0, 0, z], 4.2, 0.07, SPACE.blue, detail);
    drum(part, 'gloss', [0, 0, side * 1.5], 1.3, 0.4, SPACE.night, detail);
    hoop(part, 'gold', [0, 0, side * 1.7], 1.28, 0.07, SPACE.gold, detail);
  }
  drum(part, 'metal', [0, 0, 0], 0.42, 5.4, SPACE.silver, detail);
  return part;
}

/** A planet on a long arm. The part turns about the axle, so that the planet goes round it. */
function orbit(index: number, detail: Detail): Part {
  const part = new Part();
  const [reach, size, colour, stripe] = (
    [
      [3.7, 0.36, '#e0704a', '#c2502f'],
      [5.2, 0.5, '#4fa3c9', '#e9f4f6'],
      [6.8, 0.44, '#e6b765', '#c98d45'],
    ] as const
  )[index % 3] as readonly [number, number, string, string];
  const at: Point = onWheel(index * 2.3 + 0.6, reach, 0);
  bar(part, 'gold', [0, 0, 0], at, 0.05, SPACE.gold, detail);
  drum(part, 'gold', [0, 0, 0], 0.62, 0.12, SPACE.gold, detail);
  // A weight at the other end keeps it in balance.
  const other: Point = onWheel(index * 2.3 + 0.6 + Math.PI, 1.9, 0);
  bar(part, 'gold', [0, 0, 0], other, 0.05, SPACE.gold, detail);
  part.add('gold', plaque(star(5, 0.34, 0.15), 0.12, detail), { at: other, colour: SPACE.gold });
  part.add('gloss', blob(detail, 24), {
    at,
    size,
    colour: (x, y) => {
      const height = (y - at[1]) / size;
      return index % 3 === 1
        ? Math.sin(x * 9 + height * 4) + Math.sin(height * 7) > 0.8
          ? stripe
          : colour
        : Math.sin(height * 11) > 0.45
          ? stripe
          : colour;
    },
  });
  if (index % 3 === 2)
    for (const [ring, tone] of [
      [1.55, '#f3dca6'],
      [1.9, '#caa06a'],
    ] as const)
      part.add('gloss', new TorusGeometry(ring * size, 0.05, 4, pick(detail, 36, 20, 10)), {
        at,
        turn: [1.25, 0.3, 0],
        size: [1, 1, 0.4],
        colour: tone,
      });
  if (index % 3 === 1 && detail < 2)
    part.add('gloss', blob(1), {
      at: [at[0] + 0.62, at[1] + 0.3, 0],
      size: 0.12,
      colour: SPACE.silver,
    });
  if (index % 3 === 1 && detail < 2)
    bar(part, 'gold', at, [at[0] + 0.62, at[1] + 0.3, 0], 0.018, SPACE.gold, 2);
  return part;
}

/** The sleeping moon that hides the end of the axle, in its nightcap. It faces +Z. */
function sleeper(detail: Detail): Part {
  const part = new Part();
  const craters = [
    [-1.5, 0.9, 0.34],
    [1.62, -0.75, 0.3],
    [-1.05, -1.75, 0.26],
    [1.2, 1.35, 0.28],
    [-2.0, -0.35, 0.2],
    [0.5, -2.05, 0.17],
  ] as const;
  const form = blend(
    0.12,
    egg([0, 0, 0], [2.4, 2.4, 0.95]),
    egg([0, -0.12, 0.92], [0.27, 0.24, 0.3]),
    ball([-1.1, -0.55, 0.62], 0.42),
    ball([1.1, -0.55, 0.62], 0.42),
    limb([-0.35, -1.42, 0.62], [0.35, -1.42, 0.62], 0.24),
  );
  part.add(
    'gloss',
    sculpt(
      // Its back is cut flat, where it is fixed to the end of the axle.
      (x, y, z) => Math.max(form(x, y, z), -0.12 - z),
      [-2.55, -2.55, -0.45],
      [2.55, 2.55, 1.36],
      pick(detail, 0.13, 0.2, 0.42),
      (x, y) => {
        if (Math.hypot(Math.abs(x) - 1.12, y + 0.55) < 0.36) return '#f5b7a4';
        return craters.some(([cx, cy, size]) => Math.hypot(x - cx, y - cy) < size)
          ? '#dcc78d'
          : SPACE.moon;
      },
    ),
  );
  if (detail < 2) {
    const front = (x: number, y: number) =>
      0.95 * Math.sqrt(Math.max(0, 1 - (x / 2.4) ** 2 - (y / 2.4) ** 2));
    for (const side of [-1, 1]) {
      const lid = Array.from({ length: 9 }, (_, index): Point => {
        const angle = Math.PI * (0.05 + (index / 8) * 0.9);
        const [x, y] = [side * 0.88 + Math.cos(angle) * 0.42, 0.28 - Math.sin(angle) * 0.26];
        return [x, y, front(x, y) + 0.02];
      });
      part.add('gloss', tube(lid, 0.05, 1), { colour: SPACE.deep });
      for (const index of [1, 3, 5, 7]) {
        const [x, y, z] = lid[index] as Point;
        bar(
          part,
          'gloss',
          [x, y, z],
          [x + (x - side * 0.88) * 0.42, y - 0.16, z + 0.04],
          0.024,
          SPACE.deep,
          2,
        );
      }
      const brow = [-0.36, 0, 0.36].map((dx): Point => {
        const [x, y] = [side * 0.88 + dx, 0.86 - dx * dx * 0.7];
        return [x, y, front(x, y) + 0.02];
      });
      part.add('gloss', tube(brow, 0.045, 1), { colour: '#c9a95c' });
    }
    const smile = Array.from({ length: 9 }, (_, index): Point => {
      const x = ((index / 8) * 2 - 1) * 0.68;
      const y = -1.02 + x * x * 0.42;
      return [x, y, front(x, y) + 0.05];
    });
    part.add('gloss', tube(smile, 0.05, 1), { colour: '#a8455a' });
  }
  // The nightcap flops over to one side, with a bobble on the end.
  const cap: Point[] = [
    [0, 1.3, 0],
    [0, 2.0, 0],
    [0.15, 2.8, 0],
    [0.85, 3.35, 0.05],
    [1.75, 3.1, 0.2],
    [2.35, 2.35, 0.45],
  ];
  const [rows, sides] = [pick(detail, 30, 16, 7), pick(detail, 24, 16, 8)];
  const taper = (share: number) => 2.0 * (1 - share) ** 0.8 + 0.08;
  [SPACE.blue, SPACE.night].forEach((colour, stripe) =>
    part.add(
      'cloth',
      sweep({
        path: cap,
        rows,
        sides,
        radius: taper,
        twist: 0.4,
        only: (side) => Math.floor(side / 2) % 2 === stripe,
      }),
      { size: [1, 1, 0.43], colour },
    ),
  );
  part.add('cloth', blob(detail, 16), { at: [2.4, 2.15, 0.22], size: 0.36, colour: '#ffffff' });
  const brim = Array.from({ length: pick(detail, 28, 16, 10) }, (_, index): Point => {
    const angle = (index / pick(detail, 28, 16, 10)) * TURN;
    return [Math.sin(angle) * 2.0, 1.36, Math.max(-0.35, Math.cos(angle) * 0.84)];
  });
  part.add('cloth', tube(brim, 0.23, detail === 0 ? 1 : 2, true), { colour: '#ffffff' });
  return part;
}

/** A white dome with a telescope that looks out through the gap in its roof. */
function observatory(part: Part, [x, y, z]: Point, detail: Detail): void {
  const at: Point = [x, y, z];
  turned(
    part,
    'matte',
    [
      [1.75, 0],
      [1.75, 0.2],
      [1.6, 0.25],
      [1.55, 1.75],
      [1.72, 1.82],
      [1.72, 1.98],
      [1.5, 2.02],
    ],
    '#e9e6dc',
    detail,
    at,
    40,
  );
  const gap = 0.36;
  const dome =
    (grow: number) =>
    (u: number, v: number): Point => {
      const angle = 0.35 + gap + u * (TURN - gap * 2);
      const lean = v * Math.PI * 0.5;
      return [
        x + Math.sin(angle) * Math.cos(lean) * 1.55 * grow,
        y + 2 + Math.sin(lean) * 1.5 * grow,
        z + Math.cos(angle) * Math.cos(lean) * 1.55 * grow,
      ];
    };
  part.add('metal', sheet(pick(detail, 40, 22, 10), pick(detail, 14, 8, 4), dome(1)), {
    colour: SPACE.silver,
  });
  part.add('gloss', sheet(pick(detail, 40, 22, 10), pick(detail, 14, 8, 4), dome(0.96), true), {
    colour: SPACE.night,
  });
  const aim = (reach: number): Point => [
    x + Math.sin(0.35) * reach * 0.72,
    y + 1.75 + reach * 0.7,
    z + Math.cos(0.35) * reach * 0.72,
  ];
  bar(part, 'gold', aim(0), aim(1.5), 0.2, SPACE.gold, detail);
  bar(part, 'gloss', aim(1.4), aim(2.35), 0.27, SPACE.night, detail);
  bar(part, 'gold', aim(2.3), aim(2.42), 0.31, SPACE.gold, detail);
  if (detail === 2) return;
  for (const side of [0, 1])
    part.add(
      'gloss',
      tube(
        [0, 0.25, 0.5, 0.75, 0.97].map((v) => dome(1.01)(side, v)),
        0.05,
        1,
      ),
      { colour: SPACE.night },
    );
  for (const angle of [-1.1, 0.9, 1.6]) {
    const [dx, , dz] = polar(angle, 1.57, 0);
    drum(part, 'glow', [x + dx, y + 1.1, z + dz], 0.01, 0.01, SPACE.star, 2);
    part.add('glow', new CylinderGeometry(0.26, 0.26, 0.06, 20), {
      at: [x + dx, y + 1.1, z + dz],
      turn: [Math.PI / 2, 0, -angle],
      colour: '#ffe9ad',
    });
    part.add('gold', new TorusGeometry(0.27, 0.04, 6, 20), {
      at: [x + dx, y + 1.1, z + dz],
      turn: [0, angle, 0],
      colour: SPACE.gold,
    });
  }
  const [dx, , dz] = polar(0.1, 1.56, 0);
  part.add('gloss', rounded([0.75, 1.35, 0.1], 0.04, 1), {
    at: [x + dx, y + 0.72, z + dz],
    turn: [0, 0.1, 0],
    colour: SPACE.night,
  });
}

/** A round-bellied rocket on three fins. */
function rocket(part: Part, [x, y, z]: Point, detail: Detail): void {
  const at: Point = [x, y, z];
  turned(
    part,
    'gloss',
    [
      [0.3, 0.55],
      [0.52, 0.75],
      [0.72, 1.45],
      [0.7, 2.2],
      [0.5, 2.95],
    ],
    '#f2f0ea',
    detail,
    at,
    28,
  );
  turned(
    part,
    'gloss',
    [
      [0.52, 2.93],
      [0.3, 3.45],
      [0.08, 3.8],
      [0, 3.86],
    ],
    '#d8503f',
    detail,
    at,
    28,
  );
  turned(
    part,
    'metal',
    [
      [0.36, 0.3],
      [0.27, 0.58],
    ],
    SPACE.grey,
    detail,
    at,
    20,
  );
  around(3, (angle) => {
    const fin = new Part();
    fin.add(
      'gloss',
      tube(
        [
          [0, 1.5, 0.62],
          [0, 1.1, 1.05],
          [0, 0.55, 1.2],
          [0, 0.06, 1.25],
        ],
        0.13,
        detail,
      ),
      { size: [0.7, 1, 1], colour: '#d8503f' },
    );
    fin.add('gloss', blob(detail, 10), {
      at: [0, 0.1, 1.25],
      size: [0.16, 0.1, 0.2],
      colour: SPACE.gold,
    });
    part.join(fin, { at, turn: [0, angle + 0.5, 0] });
  });
  if (detail === 2) return;
  for (const [height, size] of [
    [2.1, 0.24],
    [1.4, 0.18],
  ] as const) {
    part.add('gold', new TorusGeometry(size, 0.05, 6, 20), {
      at: [x, y + height, z + 0.71],
      colour: SPACE.gold,
    });
    drum(part, 'glow', [x, y + height, z + 0.7], size, 0.05, '#9fdcff', 1);
  }
  glint(part, [x, y + 3.95, z], 0.1, detail);
}

function base(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    const [foot, crown]: [Point, Point] = [
      [6.1, 0, side * 4.5],
      [0, AXLE, side * 3.05],
    ];
    legs(part, { top: crown, foot, thick: 0.36, colour: SPACE.night, tie: 0.44 }, detail);
    drum(part, 'gloss', [0, AXLE, side * 3.0], 1.0, 0.7, SPACE.night, detail);
    part.join(sleeper(detail), { at: [0, AXLE, side * 3.3], turn: [0, side > 0 ? 0 : Math.PI, 0] });
    for (const leg of [-1, 1]) {
      const from: Point = [leg * foot[0], 0, foot[2]];
      // Each foot stands in a bank of cloud.
      cloud(part, [leg * 6.5, 0.05, from[2]], 0.8, detail, { under: '#c5cfe6' });
      if (detail === 2) continue;
      for (let light = 2; light < 14; light++) {
        const [x, y, z] = along(from, crown, light / 17);
        if (light % 3 === 0)
          part.add('glow', plaque(star(5, 0.27, 0.12), 0.08, 1), {
            at: [x, y, z + side * 0.38],
            turn: [0, side > 0 ? 0 : Math.PI, light],
            colour: SPACE.star,
          });
        else glint(part, [x, y, z + side * (0.37 - light * 0.006)], 0.07, detail);
      }
    }
  }
  boardingDeck(
    part,
    {
      half: 6,
      front: 3.45,
      back: -2.6,
      top: FLOOR,
      mouth: 2.1,
      guard: 1.8,
      ways: [-4.5, 4.5],
      edge: SPACE.night,
      boards: '#6f78a8',
      mat: SPACE.deep,
    },
    detail,
  );
  surroundings(
    part,
    { halfWidth: 11.7, halfDepth: 5.7, entrance: -4.5, exit: 4.5, until: 4.2 },
    detail,
  );
  nameBoard(
    part,
    'MOON WHEEL',
    {
      at: [0, 1.72, 5.7],
      wide: 5,
      high: 0.9,
      board: SPACE.deep,
      ink: SPACE.star,
      edge: PAINT.gold,
      letters: 'glow',
    },
    detail,
  );
  // Phases of the moon rise along the top of the sign.
  for (let phase = -2; phase <= 2; phase++) {
    const [x, y, size] = [
      phase * 0.82,
      2.72 - Math.abs(phase) * 0.12,
      0.36 - Math.abs(phase) * 0.05,
    ];
    bar(part, 'gold', [x, 2.15, 5.7], [x, y, 5.7], 0.03, SPACE.gold, 2);
    part.add('glow', blob(detail, 18), {
      at: [x, y, 5.7],
      size: [size, size, size * 0.6],
      colour: SPACE.moon,
    });
    if (phase !== 0 && detail < 2)
      part.add('gloss', new SphereGeometry(1.03, 18, 16, Math.PI / 2, Math.PI), {
        at: [x, y, 5.7],
        turn: [0, phase < 0 ? Math.PI + phase * 0.35 + 0.35 : phase * 0.35 - 0.35, 0],
        size: [size, size, size * 0.62],
        colour: SPACE.deep,
      });
  }
  observatory(part, [8.9, 0, -3.1], detail);

  // A patch of the Moon, with craters and a rocket that has just landed.
  const ground = (x: number, z: number): number => {
    const out = Math.hypot((x + 8.9) / 2.3, (z + 1.2) / 3.6);
    let y = 0.42 * Math.max(0, 1 - out ** 2) ** 0.6 - 0.03;
    for (const [cx, cz, size] of [
      [-9.9, 0.5, 0.75],
      [-8.0, 1.0, 0.5],
      [-7.9, -0.9, 0.45],
      [-10.2, -1.6, 0.42],
      [-8.1, -3.6, 0.5],
    ] as const) {
      const away = Math.hypot(x - cx, z - cz) / size;
      y +=
        out < 0.95
          ? 0.14 * Math.exp(-((away - 1) ** 2) * 9) - 0.16 * Math.exp(-((away / 0.8) ** 4))
          : 0;
    }
    return Math.max(-0.03, y);
  };
  part.add(
    'matte',
    sheet(pick(detail, 60, 32, 10), pick(detail, 24, 12, 4), (u, v) => {
      const [dx, , dz] = polar(u * TURN, 1 - v, 0);
      const [x, z] = [-8.9 + dx * 2.3, -1.2 + dz * 3.6];
      return [x, ground(x, z), z];
    }),
    {
      colour: (x, y, z) =>
        y < 0.22 && Math.hypot((x + 8.9) / 2.3, (z + 1.2) / 3.6) < 0.7 ? '#8f94a4' : '#b9bdc9',
    },
  );
  rocket(part, [-9.1, 0.36, -2.4], detail);
  for (const [x, z, size] of [
    [9.9, 2.6, 0.85],
    [7.9, 1.0, 0.6],
    [-9.7, 4.2, 0.6],
  ] as const) {
    // Stars that have fallen on the lawn light up at night.
    part.add('glow', plaque(star(5, size, size * 0.5), 0.3, detail), {
      at: [x, size * 0.62, z],
      turn: [-0.25, 0.3, 0.25],
      colour: SPACE.star,
    });
    if (detail < 2)
      for (const side of [-1, 1])
        part.add('gloss', new SphereGeometry(0.06 * size, 8, 6), {
          at: [x + side * 0.17 * size + 0.02, size * 0.68, z + 0.16],
          colour: SPACE.deep,
        });
  }
  for (const [x, z] of [
    [-11, 5.1],
    [11, 5.1],
    [-7.2, 4.6],
    [7.2, 4.6],
    [11, -0.6],
  ] as const) {
    bar(part, 'gloss', [x, 0, z], [x, 2.3, z], 0.06, SPACE.night, detail);
    part.add('glow', blob(detail, 14), { at: [x, 2.5, z], size: 0.24, colour: SPACE.moon });
    if (detail < 2)
      part.add('gold', new TorusGeometry(0.36, 0.025, 5, 24), {
        at: [x, 2.5, z],
        turn: [1.2, 0.25, 0],
        colour: SPACE.gold,
      });
  }
  tufts(
    part,
    Array.from(
      { length: 26 },
      (_, index) =>
        [7.4 + (index % 9) * 0.45, (index % 5) * 0.75 - 0.6 + (index % 2) * 0.3] as const,
    ),
    0,
    detail,
    ['#cfd8ff', '#ffffff', '#b8a4f2'],
  );
  for (let index = 0; index < pick(detail, 9, 9, 0); index++)
    part.add('gloss', blob(1), {
      at: [7 + index * 0.45, 0.05, 3.9 + Math.sin(index) * 0.3],
      size: [0.17, 0.08, 0.14],
      colour: cycle(['#c4c8d6', '#a6abbc'], index),
    });
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    wheel: wheel(detail),
    ...Object.fromEntries(MOONS.map((look, index) => [`cabin-${index}`, cabin(look, detail)])),
    ...Object.fromEntries(
      Array.from({ length: 6 }, (_, index) => [`gear-${index}`, orbit(index, detail)]),
    ),
  }),
  shading: 0.5,
  isApart: true,
} satisfies ModelSource;
