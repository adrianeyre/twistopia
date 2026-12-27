import {
  Color,
  ConeGeometry,
  CylinderGeometry,
  RingGeometry,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { cutout, polygon, smooth, soft } from '../kit/buildings.ts';
import { PAINT, bar, bulb, finial, lathe, sheet, tube } from '../kit/fairground.ts';
import { bush } from '../kit/grounds.ts';
import { definitionFor, lightUp, pierced } from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts } from '../kit/part.ts';
import { lettering, star } from '../kit/round.ts';
import { ropes } from '../kit/theatre.ts';
import {
  GOLDEN,
  TURN,
  backdrop,
  bucketSeats,
  globe,
  grounds,
  making,
  planetRings,
  scattered,
  spark,
  starsOn,
} from '../kit/shows.ts';
import type { Flat, Point } from '../kit/shows.ts';

const { motion } = definitionFor('planetarium', 'show');

/** The middle of the dome, and how far the round room reaches. */
const C = -0.8;
const ROOM = 6.45;
/** Where the sky meets the wall. */
const HORIZON = 2.3;
const SKY = { radii: [6.6, 5.4, 6.6] as Point };
/** The sky goes straight up at first, and then it bends over. */
const BEND = { radius: 6.7, from: 3.9, high: 3.7 } as const;
const [ZENITH, LOW] = [new Color('#0a0f33'), new Color('#2c2c74')];
const skyAt = (y: number): Color =>
  ZENITH.clone().lerp(LOW, (1 - Math.max(0, Math.min(1, (y - HORIZON) / 5.4))) ** 2.2);
/** The foyer opens off the front of the round room, this far to each side (in radians). */
const FOYER = { half: 6.2, front: 6.2, opens: 1.22 } as const;
const DOORS = [-4.5, 4.5] as const;
const DRUM = 7.0;
const EAVES = 3.1;

const NAVY = '#1d2352';
const PLUM = '#4a3278';
const CREAM = '#f3ead6';
const COPPER = '#4fa394';
const GOLD = PAINT.gold;

const LAMPS: readonly Lamp[] = [
  { at: [-4.4, 2.1, 4.9], colour: '#ffdca8', reach: 4.6, power: 1.1 },
  { at: [4.4, 2.1, 4.9], colour: '#ffdca8', reach: 4.6, power: 1.1 },
  { at: [0, 2.1, 5.4], colour: '#ffdca8', reach: 4, power: 0.7 },
  { at: [-5.6, 1.5, C], colour: '#c8a8ff', reach: 4.4, power: 0.8 },
  { at: [5.6, 1.5, C], colour: '#c8a8ff', reach: 4.4, power: 0.8 },
  { at: [0, 1.5, C - 5.6], colour: '#c8a8ff', reach: 4.4, power: 0.8 },
  { at: [0, 3.2, C], colour: '#a8c0ff', reach: 6, power: 0.55 },
];
const lit = (part: Part, at: Point = [0, 0, 0]): Part => lightUp(part, LAMPS, '#8a86a0', at);

/** A place on the dome. `across` is measured from the back, and `up` from the horizon. */
const onSky = (across: number, up: number, share = 0.95): Point => [
  Math.sin(across) * Math.cos(up) * SKY.radii[0] * share,
  HORIZON + Math.sin(up) * SKY.radii[1] * share,
  -Math.cos(across) * Math.cos(up) * SKY.radii[2] * share,
];

/** Rolling country with a town in it, dark against the sky. It gives how high the land stands. */
function skyline(angle: number): number {
  const hills = 0.24 + 0.16 * Math.sin(angle * 3 + 1) + 0.08 * Math.sin(angle * 7);
  const block = Math.floor(angle * 9);
  const isTown = Math.sin(angle * 2 + 0.4) > 0.35;
  const roofs = isTown ? 0.24 + 0.26 * scattered(Math.abs(block) + 1) : 0;
  const trees = isTown ? 0 : 0.07 * Math.abs(Math.sin(angle * 41));
  return hills + roofs + trees;
}

function inside(detail: Detail): Part {
  const part = new Part();
  const { opens, half, front } = FOYER;
  const cell = pick(detail, 0.6, 1.2, 3);
  // The floor, with a compass laid in the middle of it.
  part.add('cloth', new RingGeometry(0.01, 7.4, pick(detail, 48, 24, 12), pick(detail, 10, 5, 2)), {
    at: [0, 0.1, C],
    turn: [-Math.PI / 2, 0, 0],
    colour: (x, _y, z) => {
      const radius = Math.hypot(x, z - C);
      return radius < 1.75 ? '#2a2f66' : radius > 4.3 ? '#3a2a60' : '#312a5c';
    },
  });
  part.add(
    'cloth',
    sheet(12, 6, (u, v): Point => [(0.5 - u) * 2 * half, 0.095, 1 + v * (front - 1)]),
    {
      colour: '#3a2a60',
    },
  );
  for (const radius of [1.75, 4.35])
    part.add('gold', new RingGeometry(radius - 0.04, radius + 0.04, pick(detail, 64, 32, 14)), {
      at: [0, 0.104, C],
      turn: [-Math.PI / 2, 0, 0],
      colour: GOLD,
    });
  if (detail < 2) {
    part.add('gold', new ShapeGeometry(star(8, 1.62, 0.5)), {
      at: [0, 0.103, C],
      turn: [-Math.PI / 2, 0, 0],
      colour: '#c99a3c',
    });
    // Small lights that show the way along the seats.
    for (let lamp = 0; lamp < 24; lamp++) {
      const angle = (lamp / 24) * TURN;
      part.add('glow', new CylinderGeometry(0.035, 0.035, 0.012, 7), {
        at: [Math.sin(angle) * 4.35, 0.108, C + Math.cos(angle) * 4.35],
        colour: '#a8c8ff',
      });
    }
  }
  // The round wall, open to the foyer at the front.
  const wall = (
    low: number,
    high: number,
    radius: number,
    colour: string,
    material: 'cloth' | 'gloss' | 'gold',
  ) =>
    part.add(
      material,
      sheet(pick(detail, 48, 24, 12), pick(detail, high - low > 1 ? 4 : 1, 2, 1), (u, v): Point => {
        const angle = opens + (TURN - 2 * opens) * u;
        return [Math.sin(angle) * radius, high - (high - low) * v, C + Math.cos(angle) * radius];
      }),
      { colour },
    );
  wall(0.1, 0.95, ROOM - 0.03, '#2b2350', 'gloss');
  wall(0.95, HORIZON + 0.02, ROOM, PLUM, 'cloth');
  wall(0.93, 1.0, ROOM - 0.05, GOLD, 'gold');
  wall(HORIZON - 0.12, HORIZON, ROOM - 0.05, GOLD, 'gold');
  const panels = pick(detail, 15, 15, 0);
  for (let panel = 0; panel < panels; panel++) {
    const angle = opens + 0.12 + ((panel + 0.5) / panels) * (TURN - 2 * opens - 0.24);
    const at = (radius: number, y: number): Point => [
      Math.sin(angle) * radius,
      y,
      C + Math.cos(angle) * radius,
    ];
    const turn: Point = [0, angle + Math.PI, 0];
    if (panel % 3 === 1) {
      part.add('gold', new CylinderGeometry(0.05, 0.03, 0.2, 9), {
        at: at(ROOM - 0.12, 1.5),
        colour: GOLD,
      });
      part.add('bulb', new SphereGeometry(0.11, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
        at: at(ROOM - 0.14, 1.68),
        colour: '#e8d8ff',
      });
      continue;
    }
    // Framed pictures of moons and planets.
    part.add('gold', new TorusGeometry(0.36, 0.035, 6, pick(detail, 26, 14, 8)), {
      at: at(ROOM - 0.06, 1.6),
      turn,
      colour: GOLD,
    });
    part.add('glow', new CylinderGeometry(0.35, 0.35, 0.03, pick(detail, 26, 14, 8)), {
      at: at(ROOM - 0.03, 1.6),
      turn: [Math.PI / 2, 0, -angle],
      colour: '#141a44',
    });
    part.add('glow', new SphereGeometry(0.17, pick(detail, 16, 9, 6), pick(detail, 11, 7, 4)), {
      at: at(ROOM - 0.07, 1.6),
      size: [1, 1, 0.3],
      turn,
      colour: ['#ffcf7a', '#8fd0ff', '#ff9a7a', '#c8f0b0', '#e0b8ff'][panel % 5] as string,
    });
  }
  // The foyer: its ceiling meets the circle of the dome.
  const edge = (angle: number): Flat => {
    const [s, c] = [Math.sin(angle), Math.cos(angle)];
    const reach = Math.min(half / Math.max(1e-6, Math.abs(s)), (front - C) / Math.max(1e-6, c));
    return [s * reach, C + c * reach];
  };
  part.add(
    'matte',
    sheet(
      pick(detail, 32, 18, 10),
      2,
      (u, v): Point => {
        const angle = -opens + 2 * opens * u;
        const [x, z] = edge(angle);
        const [sx, sz] = [Math.sin(angle) * ROOM, C + Math.cos(angle) * ROOM];
        return [sx + (x - sx) * v, HORIZON, sz + (z - sz) * v];
      },
      false,
    ),
    { colour: '#dccfee' },
  );
  part.add(
    'cloth',
    pierced(
      [-half, 0.1],
      [half, HORIZON],
      DOORS.map((x) => ({ from: [x - 0.9, 0.1] as Flat, to: [x + 0.9, 2.28] as Flat })),
      cell,
    ),
    { at: [0, 0, front], turn: [0, Math.PI, 0], colour: PLUM },
  );
  for (const side of [-1, 1])
    part.add('cloth', pierced([-2.45, 0.1], [2.45, HORIZON], [], cell), {
      at: [side * half, 0, front - 2.45],
      turn: [0, (-side * Math.PI) / 2, 0],
      colour: PLUM,
    });
  // Ropes that fold the line in two, on both sides.
  for (const side of [-1, 1])
    ropes(
      part,
      [
        [side * 3.6, 0.1, 4.6],
        [side * 2.6, 0.1, 4.6],
        [side * 1.6, 0.1, 4.6],
      ],
      '#7a2f5c',
      detail,
    );
  ropes(
    part,
    [
      [0, 0.1, 5.7],
      [0, 0.1, 4.6],
      [0, 0.1, 3.5],
    ],
    '#7a2f5c',
    detail,
  );
  mural(part, detail);
  bucketSeats(
    part,
    motion,
    undefined,
    { shell: '#3a3f7c', pad: '#8a5fc0', trim: GOLD, bar: 'none', high: 0.95 },
    detail,
  );
  lit(part);
  // The dome, and the dark land all round its edge.
  backdrop(
    part,
    { at: [0, BEND.from, C], radii: [BEND.radius, BEND.high, BEND.radius], low: 0 },
    (_x, y) => skyAt(y),
    detail,
  );
  part.add(
    'glow',
    sheet(pick(detail, 56, 28, 12), pick(detail, 4, 2, 1), (u, v): Point => [
      Math.sin(u * TURN) * BEND.radius,
      BEND.from - (BEND.from - HORIZON + 0.1) * v,
      C + Math.cos(u * TURN) * BEND.radius,
    ]),
    { colour: (_x, y) => skyAt(y) },
  );
  part.add(
    'glow',
    sheet(pick(detail, 220, 110, 40), 1, (u, v): Point => {
      const angle = u * TURN;
      const radius = ROOM - 0.03;
      return [
        Math.sin(angle) * radius,
        HORIZON - 0.02 + (1 - v) * skyline(angle),
        C + Math.cos(angle) * radius,
      ];
    }),
    { colour: '#0a0a1e' },
  );
  if (detail < 2)
    for (let window = 0; window < 70; window++) {
      const angle = (window / 70) * TURN;
      if (Math.sin(angle * 2 + 0.4) < 0.45) continue;
      const radius = ROOM - 0.045;
      const y = HORIZON + skyline(angle) * (0.35 + 0.45 * scattered(window + 1));
      part.add('glow', soft([0.05, 0.06, 0.01], 0.002, 1), {
        at: [Math.sin(angle) * radius, y, C + Math.cos(angle) * radius],
        turn: [0, angle, 0],
        colour: '#ffcf7a',
      });
    }
  return part;
}

/** A picture of the sun and its family on the wall of the foyer, over the ticket desk. */
function mural(part: Part, detail: Detail): void {
  const z = FOYER.front - 0.03;
  part.add('gold', soft([6.1, 1.14, 0.05], 0.02, detail), { at: [0, 1.62, z], colour: GOLD });
  part.box('gloss', [5.96, 1.0, 0.07], { at: [0, 1.62, z - 0.005], colour: NAVY });
  const planet = (x: number, radius: number, colour: string) =>
    part.add('gloss', new SphereGeometry(radius, pick(detail, 18, 10, 6), pick(detail, 12, 7, 4)), {
      at: [x, 1.62, z - 0.04],
      size: [1, 1, 0.25],
      colour,
    });
  planet(2.85, 0.44, '#ffc23c');
  [
    [2.1, 0.09, '#c9a88a'],
    [1.65, 0.13, '#ffd9a0'],
    [1.1, 0.15, '#5fb8e8'],
    [0.6, 0.11, '#e8703c'],
    [-0.2, 0.36, '#e8b078'],
    [-1.25, 0.28, '#ecd49a'],
    [-2.05, 0.2, '#8fe0e0'],
    [-2.6, 0.19, '#5f7fe8'],
  ].forEach(([x, radius, colour]) => planet(x as number, radius as number, colour as string));
  if (detail < 2)
    part.add('gold', new TorusGeometry(0.42, 0.025, 5, 28), {
      at: [-1.25, 1.62, z - 0.07],
      turn: [1.25, 0.2, 0],
      colour: GOLD,
    });
  part.add('gloss', soft([2.4, 0.95, 0.5], 0.05, detail), {
    at: [0, 0.57, z - 0.3],
    colour: '#3a3f7c',
  });
  part.add('gold', soft([2.5, 0.07, 0.6], 0.03, detail), { at: [0, 1.06, z - 0.3], colour: GOLD });
}

/** The machine that makes the stars. This is its stand: a fork that comes up through the floor. */
function projector(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    lathe(
      [
        [0.95, 0],
        [0.92, 0.12],
        [0.55, 0.2],
        [0.42, 0.45],
        [0.3, 0.7],
        [0.26, 0.85],
        [0, 0.88],
      ],
      pick(detail, 30, 16, 9),
    ),
    { at: [0, 0.1, 0], colour: '#23263e' },
  );
  part.add('gold', new TorusGeometry(0.94, 0.035, 6, pick(detail, 40, 20, 10)), {
    at: [0, 0.18, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: GOLD,
  });
  for (const side of [-1, 1])
    part.add(
      'metal',
      tube(
        [
          [0, 0.85, 0],
          [side * 0.4, 0.98, 0],
          [side * 0.5, 1.35, 0],
          [side * 0.48, 1.8, 0],
        ],
        0.07,
        detail,
      ),
      { colour: '#8a93a8' },
    );
  if (detail < 2)
    for (let lamp = 0; lamp < 10; lamp++) {
      const angle = (lamp / 10) * TURN;
      part.add('glow', new SphereGeometry(0.03, 7, 5), {
        at: [Math.sin(angle) * 0.72, 0.27, Math.cos(angle) * 0.72],
        colour: '#8fd0ff',
      });
    }
  return lit(part, [0, 0, C]);
}

/** Two star balls, joined by a cage of rods, which turn between the arms of the fork. */
function projectorHead(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 30, 16, 9);
  for (const end of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.36, sides, pick(detail, 20, 11, 6)), {
      at: [0, end * 0.62, 0],
      colour: '#23263e',
    });
    part.add('gold', new TorusGeometry(0.365, 0.02, 6, sides), {
      at: [0, end * 0.62, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: GOLD,
    });
    for (let lens = 0; lens < pick(detail, 26, 14, 0); lens++) {
      const up = 1 - ((lens + 0.5) / 26) * 2;
      const out = Math.sqrt(Math.max(0, 1 - up * up));
      const angle = lens * GOLDEN;
      part.add('glow', new SphereGeometry(0.036, 7, 5), {
        at: [Math.sin(angle) * out * 0.35, end * 0.62 + up * 0.35, Math.cos(angle) * out * 0.35],
        colour: lens % 3 ? '#d8ecff' : '#ffe9b0',
      });
    }
  }
  for (let rod = 0; rod < pick(detail, 8, 6, 4); rod++) {
    const angle = (rod / pick(detail, 8, 6, 4)) * TURN;
    const [x, z] = [Math.sin(angle) * 0.2, Math.cos(angle) * 0.2];
    bar(part, 'metal', [x, -0.42, z], [x, 0.42, z], 0.018, '#c2c8d4', detail === 0 ? 1 : 2);
  }
  part.add('gold', new CylinderGeometry(0.27, 0.27, 0.12, sides), { colour: GOLD });
  bar(part, 'metal', [-0.5, 0, 0], [0.5, 0, 0], 0.05, '#8a93a8', detail);
  return lit(part, [0, 1.75, C]);
}

/** A picture in the stars: a pale shape, the stars at its corners, and lines that join them. */
function picture(index: number, detail: Detail): Part {
  const { shape, stars, lines, tint } = PICTURES[index] as (typeof PICTURES)[number];
  const part = new Part();
  const scale = 0.2;
  const place = ([x, y]: Flat, share = 0.95): Point => onSky(x * scale, 0.72 + y * scale, share);
  const body = new ShapeGeometry(smooth(shape), pick(detail, 6, 4, 2)).toNonIndexed();
  const position = body.getAttribute('position');
  for (let corner = 0; corner < position.count; corner++)
    position.setXYZ(corner, ...place([position.getX(corner), position.getY(corner)], 0.975));
  body.computeVertexNormals();
  part.add('glow', body, { colour: tint });
  for (const [a, b] of lines)
    bar(part, 'glow', place(stars[a] as Flat), place(stars[b] as Flat), 0.011, '#8fb4ff', 2);
  stars.forEach((at, each) => {
    const size = each % 3 ? 0.06 : 0.085;
    spark(part, place(at, 0.94), [size, size, size], each % 4 ? '#ffffff' : '#ffe6a8');
    if (detail < 2)
      for (const [w, h] of [
        [0.16, 0.012],
        [0.012, 0.16],
      ] as const)
        spark(part, place(at, 0.938), [w, h, 0.012], '#cfe0ff');
  });
  return part;
}

/** Drawn on a flat page about five wide, and then laid on the dome. */
const PICTURES: readonly {
  readonly shape: readonly Flat[];
  readonly stars: readonly Flat[];
  readonly lines: readonly Flat[];
  readonly tint: string;
}[] = [
  // A great bear, with seven bright stars along its back and tail.
  {
    shape: [
      [-2.9, 0.75],
      [-1.9, 0.95],
      [-0.9, 0.95],
      [0.6, 1.15],
      [1.5, 1.35],
      [1.75, 1.7],
      [2.0, 1.4],
      [2.75, 0.8],
      [2.4, 0.45],
      [1.7, 0.4],
      [1.5, -0.9],
      [1.05, -0.95],
      [0.9, -0.1],
      [-0.3, -0.05],
      [-0.45, -0.95],
      [-0.95, -0.95],
      [-1.2, 0.2],
      [-2.0, 0.6],
    ],
    stars: [
      [-2.8, 0.75],
      [-1.9, 0.85],
      [-1.1, 0.7],
      [-0.5, 0.75],
      [-0.4, 0.05],
      [0.9, 0.05],
      [1.0, 1.05],
      [1.75, 1.45],
      [2.6, 0.75],
      [1.3, -0.8],
      [-0.7, -0.85],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 3],
      [6, 7],
      [7, 8],
      [5, 9],
      [4, 10],
    ],
    tint: '#23348c',
  },
  // A swan on the wing.
  {
    shape: [
      [0, -1.8],
      [0.22, -0.7],
      [1.2, -0.2],
      [2.7, 0.9],
      [1.6, 0.75],
      [0.45, 0.55],
      [0.35, 1.2],
      [0, 1.6],
      [-0.35, 1.2],
      [-0.45, 0.55],
      [-1.6, 0.75],
      [-2.7, 0.9],
      [-1.2, -0.2],
      [-0.22, -0.7],
    ],
    stars: [
      [0, -1.7],
      [0, -0.8],
      [0, 0.2],
      [0, 1.4],
      [1.2, 0.15],
      [2.5, 0.85],
      [-1.2, 0.15],
      [-2.5, 0.85],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
      [4, 5],
      [2, 6],
      [6, 7],
    ],
    tint: '#2c3f9a',
  },
  // A whale that blows a fountain of stars.
  {
    shape: [
      [-2.6, 0.3],
      [-2.2, 0.9],
      [-1.0, 1.1],
      [0.5, 0.8],
      [1.6, 0.2],
      [2.1, 0.5],
      [2.4, 1.15],
      [2.65, 0.6],
      [3.0, 0.35],
      [2.3, -0.05],
      [1.2, -0.65],
      [-0.6, -0.8],
      [-2.1, -0.45],
    ],
    stars: [
      [-2.4, 0.25],
      [-1.7, 0.8],
      [-0.4, 0.9],
      [1.5, 0.2],
      [2.35, 0.95],
      [2.8, 0.35],
      [1.0, -0.55],
      [-0.8, -0.65],
      [-2.0, -0.3],
      [-1.4, 1.5],
      [-1.0, 1.9],
      [-1.9, 1.85],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [3, 5],
      [3, 6],
      [6, 7],
      [7, 8],
      [8, 0],
      [1, 9],
      [9, 10],
      [9, 11],
    ],
    tint: '#1f4a90',
  },
  // A sailing ship.
  {
    shape: [
      [-2.0, -0.55],
      [-1.4, -1.15],
      [1.3, -1.15],
      [2.2, -0.45],
      [0.35, -0.55],
      [1.7, -0.2],
      [0.35, 1.7],
      [0.15, 1.75],
      [-1.6, -0.1],
      [0.05, -0.5],
    ],
    stars: [
      [-1.9, -0.55],
      [-1.35, -1.05],
      [1.25, -1.05],
      [2.05, -0.45],
      [0.2, -0.5],
      [0.22, 1.7],
      [1.55, -0.2],
      [-1.4, -0.1],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
      [4, 5],
      [5, 6],
      [6, 4],
      [5, 7],
      [7, 4],
    ],
    tint: '#3a3490',
  },
];

const planetPaint =
  (kind: number) =>
  (x: number, y: number, z: number): string => {
    const wave = Math.sin(x * 5 + kind) * Math.sin(y * 6) + Math.sin(z * 5 + kind * 2) * 0.6;
    if (kind === 0) return wave > 0.3 ? '#d8b894' : '#a88464';
    if (kind === 1) return Math.sin(y * 9 + Math.sin(x * 4) * 2) > 0 ? '#ffe4ae' : '#f0c078';
    if (kind === 2) return Math.abs(y) > 0.86 ? '#f4fdff' : wave > 0.4 ? '#5fbf62' : '#2f84d8';
    if (kind === 3) return Math.abs(y) > 0.9 ? '#ffffff' : wave > 0.2 ? '#e87a48' : '#c4532c';
    return Math.sin(y * 13 + Math.sin(y * 5 + x) * 1.5) > 0.1 ? '#f4d4a0' : '#d49a64';
  };
const ORBITS = [1.5, 2.3, 3.1, 3.95, 4.85] as const;
const SIZES = [0.16, 0.24, 0.28, 0.21, 0.42] as const;

/** One planet on its way round. The line that it follows is drawn with it. */
function planet(index: number, detail: Detail): Part {
  const part = new Part();
  const [orbit, size] = [ORBITS[index] as number, SIZES[index] as number];
  part.add('glow', new TorusGeometry(orbit, 0.01, 4, pick(detail, 90, 45, 20)), {
    turn: [Math.PI / 2, 0, 0],
    colour: '#5f74c8',
  });
  const world = new Part();
  // The side that faces the sun, in the middle, is the bright one.
  globe(world, size, planetPaint(index), detail === 0 ? 1 : 2, { light: [0, 0.1, 1], dark: 0.22 });
  if (index === 4) planetRings(world, [0.56, 0.86], ['#f0d8a8', '#b8946a', '#e4c48c'], detail);
  part.join(world, { at: [0, 0, -orbit], turn: [index === 4 ? 0.3 : 0, 0, 0] });
  if (index === 2) {
    const moon = new Part();
    globe(moon, 0.08, () => '#d8dce4', 2, { light: [0, 0.1, 1] });
    part.join(moon, { at: [0.42, 0.1, -orbit] });
  }
  return part;
}

function comet(detail: Detail): Part {
  // It flies towards +X, with a tail that spreads out behind it.
  const part = new Part();
  part.add('glow', new SphereGeometry(0.17, pick(detail, 16, 10, 6), pick(detail, 12, 8, 5)), {
    colour: '#ffffff',
  });
  for (let ray = 0; ray < pick(detail, 22, 14, 7); ray++) {
    const angle = ray * GOLDEN;
    const out = 0.05 + 0.3 * scattered(ray + 0.5);
    const long = 1.3 + 1.4 * scattered(ray + 0.5, 0.618);
    part.add('glow', new ConeGeometry(0.035, long, 4), {
      at: [-long / 2, Math.sin(angle) * out * 0.5, Math.cos(angle) * out * 0.5],
      turn: [0, Math.cos(angle) * out * 0.35, Math.PI / 2 - Math.sin(angle) * out * 0.35],
      colour: ['#bfe4ff', '#7fb4ff', '#e8f6ff'][ray % 3] as string,
    });
  }
  return part;
}

/** A small rocket that flies its own way round. */
function rocket(detail: Detail): Part {
  const one = new Part();
  const sides = pick(detail, 18, 10, 6);
  one.add(
    'gloss',
    lathe(
      [
        [0, -0.3],
        [0.1, -0.3],
        [0.14, -0.1],
        [0.13, 0.12],
        [0.08, 0.3],
        [0, 0.42],
      ],
      sides,
    ),
    { colour: (_x, y) => (y > 0.2 || y < -0.2 ? '#e8503c' : '#f4f6fa') },
  );
  for (let fin = 0; fin < 3; fin++)
    one.add(
      'gloss',
      cutout(
        polygon([
          [0.1, -0.08],
          [0.27, -0.36],
          [0.1, -0.28],
        ]),
        0.025,
        2,
        1,
      ),
      { turn: [0, (fin / 3) * TURN, 0], colour: '#e8503c' },
    );
  one.add('glow', new SphereGeometry(0.05, 10, 7), {
    at: [0, 0.08, 0.115],
    size: [1, 1, 0.5],
    colour: '#8fe0ff',
  });
  one.add('glow', new ConeGeometry(0.075, 0.38, 8), {
    at: [0, -0.49, 0],
    turn: [Math.PI, 0, 0],
    colour: '#ffb03a',
  });
  const part = new Part();
  part.join(lightUp(one, [], '#dfe4f4'), { at: [0, 0, -2.7], turn: [0, 0, Math.PI / 2 - 0.12] });
  return part;
}

/** The copper dome, which turns with its telescope. It has no inside, so nobody sees it from there. */
function observatory(detail: Detail): Part {
  const part = new Part();
  const [round, up] = [pick(detail, 72, 36, 18), pick(detail, 16, 9, 5)];
  const high = 5.5;
  const at = (angle: number, tilt: number, out = 0): Point => [
    Math.sin(angle) * Math.cos(tilt) * (DRUM + out),
    Math.sin(tilt) * (high + out),
    Math.cos(angle) * Math.cos(tilt) * (DRUM + out),
  ];
  const tint = new Color();
  part.add(
    'gloss',
    sheet(round, up, (u, v) => at(u * TURN, (Math.PI / 2) * (1 - v)), true),
    {
      colour: (x, y, z) =>
        tint.set(COPPER).multiplyScalar(0.92 + 0.1 * Math.sin(Math.atan2(x, z) * 12 + y)),
    },
  );
  const ribs = 12;
  for (let rib = 0; rib < ribs; rib++) {
    const angle = ((rib + 0.5) / ribs) * TURN;
    part.add(
      'gold',
      tube(
        Array.from({ length: 7 }, (_, step) => at(angle, 0.02 + (step / 6) * 1.42, 0.02)),
        0.075,
        detail === 0 ? 1 : 2,
      ),
      { colour: '#c8a04a' },
    );
  }
  for (const [tilt, thick] of [
    [0.02, 0.17],
    [0.62, 0.06],
    [1.12, 0.06],
  ] as const) {
    const [, y] = at(0, tilt);
    part.add(
      'gold',
      new TorusGeometry(Math.cos(tilt) * DRUM + 0.02, thick, pick(detail, 8, 5, 4), round),
      {
        at: [0, y, 0],
        turn: [Math.PI / 2, 0, 0],
        colour: '#c8a04a',
      },
    );
  }
  // Gold stars between the ribs.
  if (detail < 2)
    for (let index = 0; index < 24; index++) {
      const [angle, tilt] = [((index % 12) / 12) * TURN, index < 12 ? 0.34 : 0.86];
      if (index % 12 === 0) continue;
      const [x, y, z] = at(angle, tilt, 0.05);
      const own = new Part();
      own.add(
        'gold',
        cutout(star(5, index < 12 ? 0.5 : 0.36, index < 12 ? 0.2 : 0.15), 0.06, detail),
        { turn: [-Math.atan(Math.tan(tilt) * (high / DRUM)) * 0.95, 0, 0], colour: GOLD },
      );
      part.join(own, { at: [x, y, z], turn: [0, angle, 0] });
    }
  // The slit, with the telescope looking out of it at the front.
  for (const side of [-1, 1])
    part.add(
      'gold',
      tube(
        Array.from({ length: 6 }, (_, step): Point => {
          const [, y, z] = at(0, 0.16 + (step / 5) * 1.25, 0.1);
          return [side * 0.72, y, z];
        }),
        0.1,
        detail === 0 ? 1 : 2,
      ),
      { colour: '#c8a04a' },
    );
  part.add(
    'matte',
    sheet(
      3,
      10,
      (u, v): Point => {
        const [, y, z] = at(0, 0.18 + (1 - v) * 1.2, 0.05);
        return [(u - 0.5) * 1.4, y, z];
      },
      true,
    ),
    { colour: '#141830' },
  );
  const scope = new Part();
  const sides = pick(detail, 30, 16, 9);
  scope.add('gloss', new CylinderGeometry(0.5, 0.42, 1.7, sides), {
    at: [0, 0.8, 0],
    colour: CREAM,
  });
  scope.add('gold', new CylinderGeometry(0.58, 0.56, 0.4, sides), {
    at: [0, 1.75, 0],
    colour: GOLD,
  });
  scope.add('glow', new CylinderGeometry(0.5, 0.5, 0.42, sides), {
    at: [0, 1.75, 0],
    colour: '#8fd4f4',
  });
  scope.add('gold', new CylinderGeometry(0.62, 0.66, 0.16, sides), {
    at: [0, 0.06, 0],
    colour: '#c8a04a',
  });
  scope.add('gold', new CylinderGeometry(0.5, 0.49, 0.12, sides), {
    at: [0, 0.9, 0],
    colour: GOLD,
  });
  bar(scope, 'gold', [0.42, 0.2, 0.42], [0.5, 1.4, 0.5], 0.09, GOLD, detail);
  // It stands straight out of the dome.
  part.join(scope, { at: at(0, 0.75), turn: [0.7, 0, 0] });
  finial(part, [0, high, 0], 0.62, detail);
  return part;
}

function outside(detail: Detail): Part {
  const part = new Part();
  grounds(
    part,
    {
      width: 6,
      depth: 6,
      doors: [-4.5, 4.5],
      paving: '#b8b4c8',
      edge: '#6a6488',
      fence: ['#3a3468', '#e2b04a'],
    },
    detail,
  );
  const cell = pick(detail, 1, 2, 6);
  // The drum under the dome.
  const [half, front, back] = [6.55, 6.45, 1.2];
  const opens = Math.atan2(half, back - C) + 0.02;
  const ring = (
    low: number,
    high: number,
    radius: number,
    colour: string,
    material: 'matte' | 'gloss' | 'gold' = 'matte',
  ) =>
    part.add(
      material,
      sheet(
        pick(detail, 56, 28, 14),
        high - low > 1 ? pick(detail, 4, 2, 1) : 1,
        (u, v): Point => {
          const angle = opens + (TURN - 2 * opens) * u;
          return [Math.sin(angle) * radius, high - (high - low) * v, C + Math.cos(angle) * radius];
        },
        true,
      ),
      { colour },
    );
  ring(0, EAVES, DRUM, CREAM);
  ring(0, 0.5, DRUM + 0.12, '#8a84a8', 'gloss');
  ring(2.3, 2.95, DRUM + 0.05, NAVY, 'gloss');
  part.add('gloss', new RingGeometry(DRUM - 0.2, DRUM + 0.34, pick(detail, 64, 32, 16)), {
    at: [0, EAVES + 0.02, C],
    turn: [-Math.PI / 2, 0, 0],
    colour: CREAM,
  });
  part.add(
    'gloss',
    new TorusGeometry(DRUM + 0.2, 0.13, pick(detail, 8, 5, 4), pick(detail, 72, 36, 18)),
    { at: [0, EAVES - 0.05, C], turn: [Math.PI / 2, 0, 0], colour: CREAM },
  );
  const bays = 14;
  for (let bay = 0; bay <= bays; bay++) {
    const angle = opens + 0.04 + (bay / bays) * (TURN - 2 * opens - 0.08);
    const at = (radius: number, y: number): Point => [
      Math.sin(angle) * radius,
      y,
      C + Math.cos(angle) * radius,
    ];
    part.add('gloss', new CylinderGeometry(0.17, 0.2, 2.2, pick(detail, 12, 7, 4), 1), {
      at: at(DRUM + 0.05, 1.4),
      colour: '#fffaf0',
    });
    if (detail === 2 || bay === bays) continue;
    const between = angle + (TURN - 2 * opens) / bays / 2;
    const own = new Part();
    own.add('gold', cutout(star(bay % 2 ? 5 : 8, 0.24, bay % 2 ? 0.1 : 0.13), 0.05, detail), {
      at: [0, 2.62, DRUM + 0.06],
      colour: GOLD,
    });
    own.add('glass', cutout(windowShape(0.42, 1.25), 0.06, detail, 6), {
      at: [0, 0.72, DRUM - 0.02],
      colour: '#2c3a78',
    });
    own.add('gold', new TorusGeometry(0.44, 0.045, 5, 14, Math.PI), {
      at: [0, 1.55, DRUM + 0.05],
      colour: GOLD,
    });
    part.join(own, { at: [0, 0, C], turn: [0, between, 0] });
  }
  // The foyer in front of it, with a flat roof.
  const holes = DOORS.map((x) => ({ from: [x - 0.9, 0] as Flat, to: [x + 0.9, 2.5] as Flat }));
  part.add('matte', pierced([-half, 0], [half, EAVES], holes, cell), {
    at: [0, 0, front],
    colour: CREAM,
  });
  for (const side of [-1, 1])
    part.add('matte', pierced([-(front - back) / 2, 0], [(front - back) / 2, EAVES], [], cell), {
      at: [side * half, 0, (front + back) / 2],
      turn: [0, (side * Math.PI) / 2, 0],
      colour: CREAM,
    });
  // The roof only has an upper side, because the sky inside is higher than this roof.
  const [wide, deep] = [half + 0.35, front + 0.4];
  part.add('gloss', soft([wide * 2, 0.3, 0.8], 0.05, detail), {
    at: [0, EAVES + 0.12, deep - 0.4],
    colour: CREAM,
  });
  for (const side of [-1, 1])
    part.add('gloss', soft([0.44, 0.299, deep - back], 0.05, detail), {
      at: [side * (wide - 0.22), EAVES + 0.12, (deep + back) / 2],
      colour: CREAM,
    });
  part.add(
    'gloss',
    sheet(
      cell === 1 ? 12 : 4,
      cell === 1 ? 5 : 2,
      (u, v): Point => [(u - 0.5) * 2 * (wide - 0.2), EAVES + 0.2, back + v * (deep - 0.2 - back)],
      true,
    ),
    { colour: '#ddd2bc' },
  );
  // Darkness just inside, so that an open door shows nothing but the dark.
  for (const x of DOORS) {
    const hole = new Part();
    hole.box('matte', [1.9, 2.6, 0.02], { at: [x, 1.3, front - 0.35], colour: '#0c0a18' });
    part.join(hole);
    for (const side of [-1, 1])
      part.box('matte', [0.02, 2.6, 0.4], {
        at: [x + side * 0.92, 1.3, front - 0.2],
        colour: '#0c0a18',
      });
  }
  portico(part, front, detail);
  garden(part, detail);
  return part;
}

const windowShape = (wide: number, high: number) =>
  polygon([
    [-wide, 0],
    [wide, 0],
    ...Array.from({ length: 9 }, (_, step): Flat => [
      Math.cos((step / 8) * Math.PI) * wide,
      high - wide + Math.sin((step / 8) * Math.PI) * wide,
    ]),
  ]);

/** Six columns, a pointed gable with the sun and the moon in it, and the name underneath. */
function portico(part: Part, front: number, detail: Detail): void {
  const z = front + 0.55;
  const sides = pick(detail, 20, 11, 6);
  for (const x of [-3.2, -1.95, -0.65, 0.65, 1.95, 3.2]) {
    part.add(
      'matte',
      lathe(
        [
          [0.27, 0],
          [0.27, 0.12],
          [0.2, 0.2],
          [0.19, 1.4],
          [0.165, 2.7],
          [0.26, 2.84],
          [0.26, 2.95],
        ],
        sides,
      ),
      { at: [x, 0.08, z], colour: '#fffaf0' },
    );
    if (detail < 2)
      for (const y of [0.26, 2.72])
        part.add('gold', new TorusGeometry(y > 1 ? 0.18 : 0.21, 0.025, 5, sides), {
          at: [x, y, z],
          turn: [Math.PI / 2, 0, 0],
          colour: GOLD,
        });
  }
  part.add('gloss', soft([7.4, 0.86, 0.9], 0.06, detail), { at: [0, 3.46, z - 0.1], colour: NAVY });
  part.add('gold', soft([7.55, 0.1, 1.0], 0.03, detail), { at: [0, 3.03, z - 0.1], colour: GOLD });
  part.add('gold', soft([7.55, 0.1, 1.0], 0.03, detail), { at: [0, 3.92, z - 0.1], colour: GOLD });
  lettering(
    part,
    'PLANETARIUM',
    { at: [0, 3.47, z + 0.39], height: 0.56, colour: '#ffe7a8', material: 'bulb' },
    detail,
  );
  const gable = polygon([
    [-3.75, 0],
    [3.75, 0],
    [0, 1.55],
  ]);
  part.add('gloss', cutout(gable, 0.8, detail, 1), { at: [0, 3.96, z - 0.5], colour: CREAM });
  for (const side of [-1, 1])
    bar(part, 'gold', [side * 3.8, 4.0, z + 0.32], [0, 5.56, z + 0.32], 0.075, GOLD, detail);
  // A sun with a face, a moon, and stars.
  const emblem = new Part();
  emblem.add('gold', cutout(star(12, 0.6, 0.4), 0.07, detail), { colour: '#ffcf4a' });
  emblem.add('gloss', new SphereGeometry(0.36, pick(detail, 24, 14, 8), pick(detail, 16, 10, 6)), {
    at: [0, 0, 0.05],
    size: [1, 1, 0.35],
    colour: '#ffb52c',
  });
  if (detail < 2) {
    for (const side of [-1, 1])
      emblem.add('gloss', new SphereGeometry(0.045, 9, 6), {
        at: [side * 0.12, 0.08, 0.17],
        colour: '#5a2c14',
      });
    emblem.add(
      'gloss',
      tube(
        [
          [-0.13, -0.08, 0.165],
          [0, -0.15, 0.17],
          [0.13, -0.08, 0.165],
        ],
        0.02,
        detail,
      ),
      { colour: '#5a2c14' },
    );
  }
  part.join(emblem, { at: [0, 4.62, z + 0.31] });
  if (detail < 2)
    for (const [x, y, size] of [
      [-1.3, 4.35, 0.17],
      [1.3, 4.35, 0.17],
      [-2.2, 4.2, 0.11],
      [2.2, 4.2, 0.11],
    ] as const)
      part.add('gold', cutout(star(5, size, size * 0.42), 0.04, detail), {
        at: [x, y, z + 0.31],
        colour: GOLD,
      });
  for (let lamp = 0; lamp <= 14; lamp++)
    bulb(part, [-3.5 + lamp * 0.5, 3.03, z + 0.42], 0.05, detail);
  for (const x of DOORS) {
    for (const side of [-1, 1])
      part.add('gloss', soft([0.18, 2.6, 0.2], 0.04, detail), {
        at: [x + side * 0.96, 1.35, front + 0.06],
        colour: PLUM,
      });
    part.add('gloss', soft([2.2, 0.24, 0.26], 0.05, detail), {
      at: [x, 2.62, front + 0.08],
      colour: PLUM,
    });
    part.add('gold', cutout(star(5, 0.2, 0.085), 0.05, detail), {
      at: [x, 2.62, front + 0.21],
      colour: GOLD,
    });
  }
}

/** Stone planets on pedestals, and rings of brass that show how the sky turns. */
function garden(part: Part, detail: Detail): void {
  const sides = pick(detail, 26, 14, 8);
  const pedestal = (x: number, z: number, high: number) =>
    part.add(
      'matte',
      lathe(
        [
          [0.5, 0],
          [0.5, 0.14],
          [0.34, 0.24],
          [0.3, high - 0.16],
          [0.42, high - 0.06],
          [0.42, high],
          [0, high],
        ],
        sides,
      ),
      { at: [x, 0.08, z], colour: '#d8d0c0' },
    );
  pedestal(-7.5, 7.2, 0.95);
  const world = new Part();
  world.add('gloss', new SphereGeometry(0.62, pick(detail, 30, 16, 9), pick(detail, 20, 11, 6)), {
    colour: (_x, y) => (Math.sin(y * 17 + Math.sin(y * 7) * 1.5) > 0 ? '#e8b078' : '#c47a4a'),
  });
  for (const [inner, outer, colour] of [
    [0.82, 0.98, '#f0dcb0'],
    [1.02, 1.16, '#c89a64'],
  ] as const)
    world.add(
      'gold',
      lathe(
        [
          [inner, -0.02],
          [outer, -0.02],
          [outer, 0.02],
          [inner, 0.02],
          [inner, -0.02],
        ],
        pick(detail, 48, 24, 12),
      ),
      { colour },
    );
  part.join(world, { at: [-7.5, 1.72, 7.2], turn: [0.35, 0, 0.25] });
  pedestal(7.5, 7.2, 0.8);
  for (const [index, turn] of (
    [
      [0, 0, 0],
      [Math.PI / 2, 0, 0],
      [0.6, 0.9, 0],
      [0, Math.PI / 2, 0],
    ] as Point[]
  ).entries())
    part.add(
      'gold',
      new TorusGeometry(
        0.68 - index * 0.035,
        0.035,
        pick(detail, 7, 5, 3),
        pick(detail, 40, 20, 10),
      ),
      { at: [7.5, 1.6, 7.2], turn, colour: index % 2 ? '#d8a040' : '#f0c860' },
    );
  part.add('gloss', new SphereGeometry(0.17, 14, 9), { at: [7.5, 1.6, 7.2], colour: '#4a8fd8' });
  bar(part, 'gold', [7.1, 0.95, 7.4], [7.9, 2.25, 7.0], 0.025, GOLD, detail);
  // Clipped bushes behind them, and at the back corners.
  for (const [x, z, size, flower] of [
    [-7.9, 5.6, 0.75, '#c8a0f0'],
    [7.9, 5.6, 0.75, '#c8a0f0'],
    [-7.7, -7.4, 0.95, undefined],
    [7.7, -7.4, 0.95, undefined],
    [-6.7, -7.9, 0.7, undefined],
    [6.7, -7.9, 0.7, undefined],
  ] as const) {
    bush(part, [x, 0.05, z], size, detail === 0 ? 1 : detail);
    if (flower && detail < 2)
      for (let bloom = 0; bloom < 7; bloom++) {
        const angle = bloom * GOLDEN;
        spark(
          part,
          [
            x + Math.sin(angle) * 0.42 * size,
            0.62 * size + 0.05 * (bloom % 3),
            z + Math.cos(angle) * 0.42 * size,
          ],
          0.06,
          flower,
          'gloss',
        );
      }
  }
  // Low lamps along the path.
  for (const x of [-2.6, 2.6]) {
    part.add('metal', new CylinderGeometry(0.05, 0.08, 0.7, pick(detail, 10, 6, 4)), {
      at: [x, 0.42, 8.1],
      colour: '#3a3468',
    });
    part.add('bulb', new SphereGeometry(0.17, pick(detail, 16, 9, 6), pick(detail, 12, 7, 4)), {
      at: [x, 0.9, 8.1],
      colour: '#f4e8ff',
    });
  }
}

function build(detail: Detail): Parts {
  return {
    static: outside(detail),
    observatory: observatory(detail),
    inside: inside(detail),
    'inside-projector': projector(detail),
    'inside-projector-head': projectorHead(detail),
    'inside-stars': making((part) => {
      const shell = { at: [0, HORIZON, 0] as Point, radii: [6.35, 5.2, 6.35] as Point, low: 0.05 };
      starsOn(part, shell, pick(detail, 620, 320, 110), 0.036);
      // A river of small stars from one side to the other.
      for (let speck = 0; speck < pick(detail, 520, 260, 70); speck++) {
        const along = 0.1 + 2.94 * scattered(speck + 0.5);
        const off = 0.42 * (scattered(speck + 0.5, 0.618) - 0.5) * (0.4 + scattered(speck, 0.29));
        const [x, y] = [Math.cos(along), Math.sin(along)];
        const [px, py, pz] = [
          x * Math.cos(off),
          y * Math.cos(off) * 0.86 + Math.sin(off) * 0.5,
          y * 0.5 - Math.sin(off),
        ];
        const size = Math.hypot(px, py, pz);
        if (py / size < 0.06) continue;
        spark(
          part,
          [(px / size) * 6.3, HORIZON + (py / size) * 5.15, (pz / size) * 6.3],
          0.012 + 0.016 * scattered(speck, 0.37) ** 2,
          speck % 4 ? '#b8c4ff' : '#ffe0f4',
        );
      }
    }),
    'inside-sunset': making((part) => {
      const [glow, warm] = [new Color('#ffb45a'), new Color('#e0607a')];
      const from = FOYER.opens;
      const high = (angle: number) =>
        0.05 + 2.2 * Math.max(0, Math.sin(((angle - from) / (TURN - 2 * from)) * Math.PI)) ** 0.6;
      part.add(
        'glow',
        sheet(pick(detail, 60, 30, 14), pick(detail, 12, 8, 4), (u, v): Point => {
          const angle = from + (TURN - 2 * from) * u;
          const y = HORIZON + high(angle) * (1 - v);
          const bend = Math.max(0, y - BEND.from) / BEND.high;
          const radius = (BEND.radius - 0.06) * Math.sqrt(1 - bend * bend);
          return [Math.sin(angle) * radius, y, Math.cos(angle) * radius];
        }),
        {
          colour: (x, y, z) => {
            const angle = (Math.atan2(x, z) + TURN) % TURN;
            const share = Math.max(0, Math.min(1, (y - HORIZON) / high(angle)));
            return share < 0.45
              ? glow.clone().lerp(warm, share / 0.45)
              : warm.clone().lerp(skyAt(y), (share - 0.45) / 0.55);
          },
        },
      );
    }),
    'inside-sun-low': making((part) => {
      part.add('glow', new CylinderGeometry(0.62, 0.62, 0.02, pick(detail, 40, 22, 12)), {
        turn: [Math.PI / 2, 0, 0],
        colour: '#fff0b8',
      });
    }),
    ...Object.fromEntries(
      [0, 1, 2, 3].map((index) => [`inside-picture-${index}`, picture(index, detail)]),
    ),
    'inside-sun': making((part) => {
      part.add(
        'glow',
        new SphereGeometry(0.62, pick(detail, 36, 20, 10), pick(detail, 24, 14, 7)),
        {
          colour: (x, y, z) =>
            Math.sin(x * 9 + Math.sin(y * 7) * 2) * Math.sin(z * 8 + y * 5) > 0.35
              ? '#ffd24a'
              : '#ffb02c',
        },
      );
      for (let flame = 0; flame < pick(detail, 40, 24, 10); flame++) {
        const up = 1 - ((flame + 0.5) / pick(detail, 40, 24, 10)) * 2;
        const [angle, out] = [flame * GOLDEN, Math.sqrt(1 - up * up)];
        const at: Point = [Math.sin(angle) * out, up, Math.cos(angle) * out];
        bar(
          part,
          'glow',
          [at[0] * 0.58, at[1] * 0.58, at[2] * 0.58],
          [at[0] * 0.78, at[1] * 0.78, at[2] * 0.78],
          0.035,
          '#ff8a2c',
          2,
        );
      }
    }),
    ...Object.fromEntries(
      ORBITS.map((_, index) => [`inside-planet-${index}`, planet(index, detail)]),
    ),
    'inside-comet': comet(detail),
    'inside-rocket': rocket(detail),
  };
}

export default { build, shading: 0.5 } satisfies ModelSource;
