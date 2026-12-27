import {
  Color,
  ConeGeometry,
  CylinderGeometry,
  OctahedronGeometry,
  Path,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { cutout, polygon, smooth, soft } from '../kit/buildings.ts';
import { PAINT, bar, barrel, bulb, lathe, planks, sheet, tube } from '../kit/fairground.ts';
import { character } from '../kit/figures.ts';
import { definitionFor, lightUp } from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts } from '../kit/part.ts';
import { lettering } from '../kit/round.ts';
import { boulder } from '../kit/scenery.ts';
import { ball, blend, carve, egg, limb, mirrored, sculpt, slab } from '../kit/sculpt.ts';
import {
  GOLDEN,
  TURN,
  bucketSeats,
  dial,
  flight,
  grounds,
  handrail,
  hullWindow,
  making,
  scattered,
  sideOf,
  skin,
} from '../kit/shows.ts';
import type { Flat, Point } from '../kit/shows.ts';

const { motion } = definitionFor('submarine-sim', 'show');
const [, FLOOR, Z] = (motion.platforms[0] as (typeof motion.platforms)[number]).pivot;

const RED = '#d94a2b';
const CREAM = '#f4ead2';
const BRASS = PAINT.brass;
const NAVY = '#1d3350';
const TEAL = '#1f8088';
const OAK = '#8a5a34';

/** Half the length and width of the cabin, and its height. */
const CABIN = { long: 4.7, wide: 1.8, shoulder: 2.0, top: 2.58 } as const;
const DOORS = [-4, 4] as const;
/** Portholes, one for every seat. Their height is measured from the floor. */
const PORTHOLE = { radius: 0.46, y: 1.2, gap: 1.05, count: 6 } as const;
const PORTHOLES = Array.from(
  { length: PORTHOLE.count },
  (_, index) => (index - (PORTHOLE.count - 1) / 2) * PORTHOLE.gap,
);
/** The sea outside the windows: how far along, and how far out from the middle of the cabin. */
const SEA = { long: 3.28, near: 1.86, far: 3.55 } as const;

const LAMPS: readonly Lamp[] = [
  { at: [-3.6, 2.3, 0], colour: '#ffd9a0', reach: 3.4, power: 1 },
  { at: [-1.4, 2.3, 0], colour: '#ffd9a0', reach: 3, power: 0.75 },
  { at: [1.4, 2.3, 0], colour: '#ffd9a0', reach: 3, power: 0.75 },
  { at: [3.6, 2.3, 0], colour: '#ffd9a0', reach: 3.4, power: 1 },
  { at: [0, 1.1, 1.6], colour: '#7fe0e8', reach: 2.4, power: 0.35 },
  { at: [0, 1.1, -1.6], colour: '#7fe0e8', reach: 2.4, power: 0.35 },
];
const lit = (part: Part): Part => lightUp(part, LAMPS, '#7e7a7c');
/** Daylight from above, seen through water. */
const wet = (part: Part): Part =>
  lightUp(part, [{ at: [0.4, 5, 2.4], colour: '#dff8ff', reach: 10, power: 0.6 }], '#8fb0bc');
/** The deep, where there is only the light of the submarine. */
const dim = (part: Part): Part =>
  lightUp(part, [{ at: [0, 1.6, 2.6], colour: '#bfe8ff', reach: 6, power: 0.5 }], '#4a5f86');

function cabin(detail: Detail): Part {
  const part = new Part();
  const { long, wide, shoulder, top } = CABIN;
  const curve = pick(detail, 10, 6, 3);
  const plank = (y: number) => (y < 0.62 ? '#7a4c2c' : '#e9dcc0');
  for (const side of [-1, 1]) {
    // One panel for each porthole, with solid wall above, below and beyond them.
    const [low, high] = [0.66, 1.74];
    for (const x of PORTHOLES) {
      const shape = polygon([
        [-PORTHOLE.gap / 2, low],
        [PORTHOLE.gap / 2, low],
        [PORTHOLE.gap / 2, high],
        [-PORTHOLE.gap / 2, high],
      ]);
      shape.holes.push(
        new Path().absarc(0, PORTHOLE.y, PORTHOLE.radius, 0, Math.PI * 2, true) as Path,
      );
      part.add('gloss', cutout(shape, 0.08, detail, curve), {
        at: [x, 0, side * wide - 0.04],
        colour: '#d9c9a4',
      });
      const place = (z: number): Point => [x, PORTHOLE.y, side * (wide - z)];
      part.add(
        'gold',
        new TorusGeometry(
          PORTHOLE.radius + 0.03,
          0.06,
          pick(detail, 8, 5, 4),
          pick(detail, 32, 18, 10),
        ),
        { at: place(0.06), colour: BRASS },
      );
      for (let bolt = 0; bolt < pick(detail, 8, 0, 0); bolt++) {
        const angle = (bolt / 8) * TURN + 0.39;
        const [bx, by] = [Math.sin(angle) * 0.5, Math.cos(angle) * 0.5];
        part.add('gold', new SphereGeometry(0.02, 6, 4), {
          at: [x + bx, PORTHOLE.y + by, side * (wide - 0.115)],
          colour: '#f2cd72',
        });
      }
    }
    const reach = (PORTHOLE.count * PORTHOLE.gap) / 2;
    const wall = (from: number, to: number, y0: number, y1: number, colour: string) =>
      part.box(
        'gloss',
        [to - from, y1 - y0, 0.08],
        { at: [(from + to) / 2, (y0 + y1) / 2, side * wide], colour },
        pick(detail, 0.5, 1, 4),
      );
    wall(-reach, reach, 0, low, plank(0));
    wall(-reach, reach, high, shoulder + 0.04, plank(1));
    const ends: readonly Flat[] =
      side < 0
        ? [
            [-long, -reach],
            [reach, long],
          ]
        : [
            [-3.4, -reach],
            [reach, 3.4],
          ];
    for (const [from, to] of ends) {
      wall(from, to, 0, low, plank(0));
      wall(from, to, low, shoulder + 0.04, plank(1));
    }
    // Over each door.
    if (side > 0) for (const x of DOORS) wall(x - 0.7, x + 0.7, 1.96, shoulder + 0.04, plank(1));
    if (detail < 2) {
      const [a, b] = side < 0 ? [-long, long] : [-3.4, 3.4];
      for (const y of [low, high])
        part.box('gold', [b - a, 0.045, 0.05], {
          at: [(a + b) / 2, y, side * (wide - 0.05)],
          colour: BRASS,
        });
      for (let batten = 0; batten < pick(detail, 22, 0, 0); batten++)
        part.box('wood', [0.03, low - 0.05, 0.02], {
          at: [a + ((batten + 0.5) / 22) * (b - a), low / 2, side * (wide - 0.045)],
          colour: '#5c3820',
        });
    }
  }
  // A vaulted ceiling with ribs, pipes and lamps in cages.
  const vault = (angle: number): Flat => [
    Math.sin(angle) * wide,
    shoulder + Math.cos(angle) ** 0.8 * (top - shoulder),
  ];
  part.add(
    'gloss',
    sheet(pick(detail, 14, 8, 4), pick(detail, 14, 8, 3), (u, v): Point => {
      const [z, y] = vault((0.5 - u) * Math.PI);
      return [(v - 0.5) * 2 * long, y, z];
    }),
    { colour: '#efe4c8' },
  );
  for (let rib = 0; rib < pick(detail, 9, 5, 0); rib++) {
    const x = -long + 0.08 + (rib / (pick(detail, 9, 5, 2) - 1)) * (2 * long - 0.16);
    part.add(
      'gold',
      tube(
        Array.from({ length: 9 }, (_, index): Point => {
          const [z, y] = vault((index / 8 - 0.5) * Math.PI);
          return [x, y - 0.02, z * 0.985];
        }),
        0.045,
        detail === 0 ? 1 : 2,
      ),
      { colour: BRASS },
    );
  }
  if (detail < 2) {
    for (const [z, radius, colour] of [
      [-0.85, 0.055, '#c4703c'],
      [-0.7, 0.035, BRASS],
      [0.8, 0.055, '#c4703c'],
    ] as const)
      bar(part, 'metal', [-long, 2.32, z], [long, 2.32, z], radius, colour, detail);
    for (const x of [-3.6, -1.4, 1.4, 3.6]) {
      part.add('glow', new SphereGeometry(0.1, 12, 9), { at: [x, 2.36, 0], colour: '#fff0c4' });
      for (const turn of [0, Math.PI / 2])
        part.add('metal', new TorusGeometry(0.125, 0.012, 5, 16), {
          at: [x, 2.36, 0],
          turn: [0, turn, 0],
          colour: NAVY,
        });
    }
  }
  part.box(
    'wood',
    [2 * long, 0.08, 2 * wide],
    { at: [0, -0.04, 0], colour: '#6a4329' },
    pick(detail, 0.6, 1.2, 5),
  );
  for (let board = 0; board < pick(detail, 11, 0, 0); board++)
    part.box('wood', [2 * long, 0.012, 0.012], {
      at: [0, 0.002, -1.6 + board * 0.32],
      colour: '#3f2716',
    });
  for (const side of [-1, 1])
    if (detail < 2)
      part.box('cloth', [6.4, 0.015, 0.62], { at: [0, 0.008, side * 1.28], colour: '#8c2f2a' });
  bulkheads(part, detail);
  bucketSeats(
    part,
    motion,
    0,
    { shell: OAK, pad: '#a83a30', trim: BRASS, bar: 'none', high: 0.82 },
    detail,
    [0, FLOOR, Z],
  );
  return lit(part);
}

/** The two ends of the cabin: the helm at the bow, and a round hatch at the stern. */
function bulkheads(part: Part, detail: Detail): void {
  const { long, wide, shoulder, top } = CABIN;
  for (const side of [-1, 1])
    part.add(
      'gloss',
      sheet(
        pick(detail, 14, 8, 4),
        pick(detail, 5, 3, 1),
        (u, v): Point => {
          const angle = (u - 0.5) * Math.PI;
          const y = shoulder + Math.cos(angle) ** 0.8 * (top - shoulder);
          return [side * long, y * (1 - v), Math.sin(angle) * wide];
        },
        side > 0,
      ),
      { colour: (_x, y) => (y < 0.62 ? '#7a4c2c' : '#d9c9a4') },
    );
  const helm = new Part();
  helm.add('gloss', soft([1.9, 0.9, 0.24], 0.05, detail), { at: [0, 0.45, 0.12], colour: OAK });
  for (const [x, y, radius, colour, needle] of [
    [-0.75, 1.45, 0.17, '#fff4d4', 0.8],
    [-0.35, 1.62, 0.13, '#c8f4ea', -1.1],
    [0.35, 1.62, 0.13, '#fff4d4', 2.2],
    [0.75, 1.45, 0.17, '#ffd7b0', -0.4],
    [-0.75, 1.0, 0.1, '#c8f4ea', 1.4],
    [0.75, 1.0, 0.1, '#ffd7b0', 0.2],
  ] as const)
    dial(helm, [x, y, 0.06], radius, colour, needle, detail);
  const spokes = pick(detail, 8, 8, 4);
  helm.add('wood', new TorusGeometry(0.33, 0.035, pick(detail, 8, 5, 4), pick(detail, 30, 16, 8)), {
    at: [0, 1.2, 0.2],
    colour: '#6a3f22',
  });
  for (let spoke = 0; spoke < spokes; spoke++) {
    const angle = (spoke / spokes) * TURN;
    const tip: Point = [Math.sin(angle) * 0.45, 1.2 + Math.cos(angle) * 0.45, 0.2];
    bar(helm, 'wood', [0, 1.2, 0.2], tip, 0.02, '#6a3f22', detail === 0 ? 1 : 2);
  }
  helm.add('gold', new CylinderGeometry(0.07, 0.07, 0.2, pick(detail, 14, 8, 5)), {
    at: [0, 1.2, 0.13],
    turn: [Math.PI / 2, 0, 0],
    colour: BRASS,
  });
  part.join(helm, { at: [-long + 0.02, 0, 0], turn: [0, Math.PI / 2, 0] });
  const hatch = new Part();
  hatch.add('gloss', new CylinderGeometry(0.72, 0.72, 0.1, pick(detail, 32, 18, 10)), {
    at: [0, 1.15, 0.05],
    turn: [Math.PI / 2, 0, 0],
    colour: TEAL,
  });
  for (const radius of [0.72, 0.24])
    hatch.add(
      'gold',
      new TorusGeometry(radius, 0.05, pick(detail, 8, 5, 4), pick(detail, 32, 18, 10)),
      {
        at: [0, 1.15, radius > 0.5 ? 0.09 : 0.16],
        colour: BRASS,
      },
    );
  for (let spoke = 0; spoke < 3; spoke++) {
    const angle = (spoke / 3) * Math.PI;
    const [dx, dy] = [Math.sin(angle) * 0.24, Math.cos(angle) * 0.24];
    bar(
      hatch,
      'gold',
      [-dx, 1.15 - dy, 0.16],
      [dx, 1.15 + dy, 0.16],
      0.02,
      BRASS,
      detail === 0 ? 1 : 2,
    );
  }
  part.join(hatch, { at: [long - 0.02, 0, 0], turn: [0, -Math.PI / 2, 0] });
}

/** How the hull goes round, measured from the floor of the cabin. */
const HULL = blend(
  0.9,
  limb([-5.4, 0.95, 0], [4.6, 0.95, 0], 2.42, 2.42),
  limb([4.4, 0.95, 0], [8.2, 1.1, 0], 2.3, 0.5),
  egg([-5.9, 0.95, 0], [2.9, 2.15, 2.15]),
);

function submarine(detail: Detail): Part {
  const part = new Part();
  const cuts = DOORS.map((x) => slab([x, 1.0, 2.5], [0.6, 1.0, 0.55], 0.1));
  const stripe = (x: number) => 0.42 + 0.02 * x;
  part.add(
    'gloss',
    sculpt(
      carve(0.04, HULL, ...cuts),
      [-9, -1.05, -2.75],
      [9, 3.6, 2.75],
      pick(detail, 0.19, 0.3, 0.7),
      (x, y, z) => {
        const isDoor =
          DOORS.some((at) => Math.abs(x - at) < 0.58) && z > 1.7 && y > 0.02 && y < 1.98;
        if (isDoor && z < 2.3) return '#120d0c';
        return y < stripe(x) ? '#8f2f22' : RED;
      },
    ),
  );
  skin(
    part,
    'gloss',
    HULL,
    {
      from: -8.1,
      to: 8.0,
      low: (x) => stripe(x) - 0.09,
      high: (x) => stripe(x) + 0.09,
      colour: CREAM,
      pieces: [64, 1],
    },
    detail,
  );
  // Brass frames round the doors, and along the portholes that people look out of.
  for (const x of DOORS)
    part.add(
      'gold',
      tube(
        [
          [x - 0.62, 0.02, 2.24],
          [x - 0.62, 1.0, 2.42],
          [x - 0.6, 1.8, 2.27],
          [x, 2.06, 2.14],
          [x + 0.6, 1.8, 2.27],
          [x + 0.62, 1.0, 2.42],
          [x + 0.62, 0.02, 2.24],
        ],
        0.07,
        detail,
      ),
      { colour: BRASS },
    );
  for (const side of [-1, 1] as const)
    for (const x of PORTHOLES)
      hullWindow(
        part,
        [x, 1.2, side * (sideOf(HULL, x, 1.2) + 0.01)],
        0.4,
        { rim: BRASS, glass: '#ffdf9a', side },
        detail,
      );
  // Rows of rivets where the plates meet.
  if (detail === 0)
    for (const x of [-6.3, -3.25, 3.25, 5.9])
      for (let rivet = 0; rivet < 18; rivet++) {
        const angle = 0.35 + (rivet / 17) * (Math.PI - 0.7);
        const [dy, dz] = [Math.sin(angle), Math.cos(angle)];
        const radius = x < -6 ? 2.18 : x > 5 ? 1.68 : 2.42;
        part.add('gold', new OctahedronGeometry(0.05, 0), {
          at: [x, 0.95 + dy * radius, dz * radius],
          colour: '#e8c06a',
        });
      }
  tower(part, detail);
  bow(part, detail);
  stern(part, detail);
  return part;
}

function tower(part: Part, detail: Detail): void {
  const form = blend(
    0.35,
    slab([-0.6, 3.75, 0], [1.5, 1.0, 0.62], 0.55),
    limb([-1.0, 3.55, 0], [0.4, 3.4, 0], 0.85, 0.75),
  );
  part.add(
    'gloss',
    sculpt(form, [-2.6, 2.65, -1.2], [1.6, 4.9, 1.2], pick(detail, 0.12, 0.2, 0.42), () => RED),
  );
  part.add('gloss', soft([2.85, 0.12, 1.12], 0.055, detail), {
    at: [-0.6, 4.7, 0],
    colour: CREAM,
  });
  for (const side of [-1, 1] as const) {
    for (const x of [-1.35, -0.6, 0.15])
      hullWindow(
        part,
        [x, 4.05, side * (sideOf(form, x, 4.05) + 0.01)],
        0.2,
        { rim: BRASS, glass: '#ffdf9a', side },
        detail,
      );
    // Planes, like the fins of a fish.
    part.add(
      'gloss',
      cutout(
        smooth([
          [-0.5, 0],
          [0.55, 0],
          [0.7, 1.0],
          [0.1, 1.05],
        ]),
        0.1,
        detail,
        pick(detail, 5, 3, 1),
      ),
      {
        at: [-0.6, 3.35, side * 0.55],
        turn: [side * (Math.PI / 2 - 0.12), 0, 0],
        colour: CREAM,
      },
    );
  }
  handrail(
    part,
    [
      [-1.75, 4.76, -0.42],
      [-1.75, 4.76, 0.42],
      [0.55, 4.76, 0.42],
      [0.55, 4.76, -0.42],
      [-1.75, 4.76, -0.42],
    ],
    BRASS,
    detail,
    0.5,
  );
  bar(part, 'gold', [-0.6, 4.6, 0], [-0.6, 5.15, 0], 0.09, BRASS, detail);
  bar(part, 'metal', [0.35, 4.6, 0.2], [0.35, 6.1, 0.2], 0.025, '#dfe5ea', detail);
  part.add(
    'cloth',
    cutout(
      polygon([
        [0, 0],
        [0.8, 0.22],
        [0, 0.46],
      ]),
      0.012,
      detail,
      1,
    ),
    {
      at: [0.36, 5.6, 0.2],
      colour: TEAL,
    },
  );
  if (detail < 2)
    // Rungs from the deck to the tower.
    for (let rung = 0; rung < 5; rung++)
      bar(
        part,
        'gold',
        [-2.18, 3.1 + rung * 0.3, -0.2],
        [-2.18, 3.1 + rung * 0.3, 0.2],
        0.025,
        BRASS,
        1,
      );
}

function bow(part: Part, detail: Detail): void {
  // A great round window at the front, and a lamp on each side of it.
  const sides = pick(detail, 40, 22, 12);
  const at = (x: number): Point => [x, 1.05, 0];
  part.add('gold', new TorusGeometry(1.12, 0.17, pick(detail, 12, 7, 5), sides), {
    at: at(-7.72),
    turn: [0, Math.PI / 2, 0],
    colour: BRASS,
  });
  part.add(
    'glow',
    new SphereGeometry(1.1, sides, pick(detail, 14, 9, 5), 0, TURN, 0, Math.PI / 2),
    {
      at: at(-7.7),
      turn: [0, 0, Math.PI / 2],
      size: [0.55, 1, 1],
      colour: (x, y) =>
        new Color('#ffcf7a')
          .lerp(new Color('#fff6da'), Math.max(0, Math.min(1, (y - 0.3) * 0.7 - (x + 8) * 0.4)))
          .getStyle(),
    },
  );
  if (detail < 2) {
    for (const turn of [0, Math.PI / 2])
      part.add('gold', new TorusGeometry(1.1, 0.045, 6, sides, Math.PI), {
        at: at(-7.71),
        turn: [turn, 0, Math.PI / 2],
        size: [1, 0.57, 1],
        colour: BRASS,
      });
    for (let bolt = 0; bolt < 14; bolt++) {
      const angle = (bolt / 14) * TURN;
      part.add('gold', new SphereGeometry(0.055, 7, 5), {
        at: [-7.86, 1.05 + Math.cos(angle) * 1.12, Math.sin(angle) * 1.12],
        colour: '#f2cd72',
      });
    }
  }
  for (const side of [-1, 1]) {
    bar(part, 'gold', [-6.6, 2.2, side * 1.5], [-6.95, 2.75, side * 1.75], 0.07, BRASS, detail);
    part.add('gold', new CylinderGeometry(0.27, 0.17, 0.42, pick(detail, 20, 12, 7)), {
      at: [-7.1, 2.8, side * 1.75],
      turn: [0, 0, Math.PI / 2],
      colour: BRASS,
    });
    part.add('bulb', new SphereGeometry(0.23, pick(detail, 16, 9, 6), pick(detail, 10, 6, 4)), {
      at: [-7.28, 2.8, side * 1.75],
      size: [0.5, 1, 1],
      colour: '#fff1c4',
    });
  }
}

function stern(part: Part, detail: Detail): void {
  const fin = smooth([
    [-1.0, 0],
    [0.9, 0],
    [1.5, 1.75],
    [0.55, 1.85],
  ]);
  for (let index = 0; index < 4; index++)
    part.add('gloss', cutout(fin, 0.14, detail, pick(detail, 6, 3, 1)), {
      at: [6.9, 1.05, 0],
      turn: [(index / 4) * TURN + Math.PI / 4, 0, 0],
      colour: CREAM,
    });
  // A guard ring round the propeller.
  part.add('gold', new TorusGeometry(1.3, 0.09, pick(detail, 8, 5, 4), pick(detail, 40, 22, 12)), {
    at: [9.35, 1.05, 0],
    turn: [0, Math.PI / 2, 0],
    colour: BRASS,
  });
  for (let strut = 0; strut < 4; strut++) {
    const angle = (strut / 4) * TURN + Math.PI / 4;
    const [y, z] = [Math.cos(angle), Math.sin(angle)];
    bar(
      part,
      'gold',
      [7.7, 1.05 + y * 0.45, z * 0.45],
      [9.35, 1.05 + y * 1.28, z * 1.28],
      0.05,
      BRASS,
      detail,
    );
  }
  bar(part, 'metal', [8.2, 1.07, 0], [9.3, 1.05, 0], 0.14, '#7c868f', detail);
}

/** Where the submarine lies: a basin of water with a wooden quay along the front. */
function harbour(detail: Detail): Part {
  const part = new Part();
  grounds(
    part,
    {
      width: 7,
      depth: 4,
      doors: [-6, 6],
      paving: '#c9b28a',
      edge: '#8d7a5c',
      fence: ['#2a5a66', '#e2b04a'],
    },
    detail,
  );
  const [left, right, far, near] = [-10, 10, -5.5, 1.75];
  part.add(
    'water',
    sheet(
      pick(detail, 24, 12, 4),
      pick(detail, 10, 5, 2),
      (u, v): Point => [left + (right - left) * u, 0.3, far + (near - far) * v],
      true,
    ),
    { colour: (x, _y, z) => (Math.hypot(x / 10, (z - Z) / 3.6) > 0.98 ? '#6fd0c8' : '#2f9aa4') },
  );
  const stone = (from: Flat, to: Flat) => {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const count = Math.round(long / pick(detail, 0.75, 1.5, 6));
    for (let block = 0; block < count; block++) {
      const share = (block + 0.5) / count;
      part.add('matte', soft([long / count - 0.03, 0.5, 0.42], 0.06, detail), {
        at: [from[0] + (to[0] - from[0]) * share, 0.25, from[1] + (to[1] - from[1]) * share],
        turn: [0, Math.atan2(from[1] - to[1], to[0] - from[0]), 0],
        colour: block % 3 ? '#a59a88' : '#b8ad9a',
        vary: 0.07,
      });
    }
  };
  stone([left, far], [right, far]);
  stone([left, far], [left, near]);
  stone([right, far], [right, near]);
  // The quay, with posts along its edge.
  planks(part, [0, 0.42, 1.95], [20.2, 0.62], '#a87848', detail, 0.1);
  part.box('wood', [20.2, 0.36, 0.1], { at: [0, 0.2, 1.68], colour: PAINT.darkOak });
  part.box('wood', [20.2, 0.36, 0.1], { at: [0, 0.2, 2.24], colour: PAINT.darkOak });
  for (const x of [-9.4, -6.9, -2, 2, 6.9, 9.4]) {
    part.add('wood', new CylinderGeometry(0.17, 0.19, 1.15, pick(detail, 14, 8, 5)), {
      at: [x, 0.6, 1.72],
      colour: '#7a5030',
    });
    if (detail < 2) {
      part.add('gloss', new CylinderGeometry(0.19, 0.17, 0.09, 12), {
        at: [x, 1.2, 1.72],
        colour: CREAM,
      });
      for (const y of [0.75, 0.82, 0.89])
        part.add('cloth', new TorusGeometry(0.19, 0.035, 6, 14), {
          at: [x, y, 1.72],
          turn: [Math.PI / 2, 0, 0],
          colour: '#e0cfa4',
        });
    }
  }
  // Gangways to the two doors.
  for (const x of DOORS) {
    flight(
      part,
      [x, 0.08, 4.5],
      [x, FLOOR, 2.7],
      1.25,
      { tread: '#b98a56', side: '#6a4329', rail: BRASS },
      detail,
    );
    part.add('wood', soft([1.25, 0.09, 1.95], 0.02, detail), {
      at: [x, FLOOR - 0.045, 1.75],
      colour: '#a87848',
    });
    for (const side of [-1, 1])
      handrail(
        part,
        [
          [x + side * 0.62, FLOOR, 2.7],
          [x + side * 0.62, FLOOR, 1.25],
        ],
        BRASS,
        detail,
      );
  }
  nameBoard(part, detail);
  diver(part, [-9, 0.06, 4], detail);
  // Things left about on the quay.
  for (const [x, z, size] of [
    [8.6, 3.0, 0.9],
    [9.3, 3.5, 0.9],
    [8.9, 3.9, 0.75],
  ] as const)
    barrel(part, [x, 0.08, z], size, detail);
  for (const [x, z, turn] of [
    [9.2, 4.9, 0.3],
    [-2.9, 2.75, -0.2],
  ] as const)
    lobsterPot(part, [x, 0.08, z], turn, detail);
  for (const [x, z, size] of [
    [-9.2, -4.6, 1.1],
    [-7.8, -4.9, 0.7],
    [9.3, -4.7, 1.0],
    [8.1, -5.0, 0.6],
  ] as const)
    boulder(part, [x, 0, z], [size, size * 0.8, size * 0.8], '#8c8f8a', detail);
  for (const [x, z] of [
    [-8.6, -4.2],
    [8.7, -4.1],
    [9.5, -3.9],
  ] as const)
    for (let reed = 0; reed < pick(detail, 9, 6, 3); reed++) {
      const angle = reed * GOLDEN;
      const lean = 0.3 + 0.2 * scattered(reed + 1);
      bar(
        part,
        'leaf',
        [x + Math.sin(angle) * 0.12, 0.2, z + Math.cos(angle) * 0.12],
        [x + Math.sin(angle) * lean, 1.1 + 0.5 * scattered(reed + 1), z + Math.cos(angle) * lean],
        0.025,
        reed % 2 ? '#5f9a4c' : '#7ab05a',
        2,
      );
    }
  return part;
}

/** The name, on a long board that stands low enough to see the submarine over it. */
function nameBoard(part: Part, detail: Detail): void {
  const z = 5.1;
  part.add('gloss', soft([8.6, 1.05, 0.2], 0.08, detail), { at: [0, 1.12, z], colour: NAVY });
  part.add('gold', soft([8.76, 1.21, 0.12], 0.06, detail), {
    at: [0, 1.12, z - 0.02],
    colour: PAINT.gold,
  });
  for (const x of [-4.55, 4.55]) {
    part.add('wood', new CylinderGeometry(0.16, 0.18, 1.9, pick(detail, 14, 8, 5)), {
      at: [x, 0.98, z],
      colour: '#7a5030',
    });
    part.add('gloss', new CylinderGeometry(0.19, 0.17, 0.1, pick(detail, 14, 8, 5)), {
      at: [x, 1.97, z],
      colour: CREAM,
    });
  }
  lettering(
    part,
    'SUBMARINE SIM',
    { at: [0, 1.12, z + 0.13], height: 0.66, colour: '#ffe3a0', material: 'bulb' },
    detail,
  );
  for (let lamp = 0; lamp <= 14; lamp++) bulb(part, [-4.2 + lamp * 0.6, 1.76, z], 0.055, detail);
  for (const side of [-1, 1]) {
    // A lifebelt on each end.
    const at: Point = [side * 4.55, 1.2, z + 0.24];
    part.add(
      'gloss',
      new TorusGeometry(0.28, 0.085, pick(detail, 9, 6, 4), pick(detail, 24, 14, 8)),
      { at, colour: CREAM },
    );
    if (detail < 2)
      for (let band = 0; band < 4; band++)
        part.add('gloss', new TorusGeometry(0.28, 0.092, 9, 4, 0.5), {
          at,
          turn: [0, 0, (band / 4) * TURN + 0.5],
          colour: RED,
        });
  }
}

const lobsterPot = (part: Part, at: Point, turn: number, detail: Detail): void => {
  const pot = new Part();
  pot.box('wood', [0.9, 0.06, 0.55], { at: [0, 0.03, 0], colour: OAK });
  for (let hoop = 0; hoop < 3; hoop++)
    pot.add('wood', new TorusGeometry(0.26, 0.022, 5, pick(detail, 14, 8, 5), Math.PI), {
      at: [-0.4 + hoop * 0.4, 0.06, 0],
      turn: [0, Math.PI / 2, 0],
      colour: '#c79a62',
    });
  if (detail < 2)
    for (let slat = 0; slat < 7; slat++) {
      const angle = (slat / 6) * Math.PI;
      bar(
        pot,
        'wood',
        [-0.42, 0.06 + Math.sin(angle) * 0.27, Math.cos(angle) * 0.27],
        [0.42, 0.06 + Math.sin(angle) * 0.27, Math.cos(angle) * 0.27],
        0.014,
        '#b88a54',
        2,
      );
    }
  part.join(pot, { at, turn: [0, turn, 0] });
};

/** A statue of a diver in an old brass helmet. */
function diver(part: Part, [x, y, z]: Point, detail: Detail): void {
  const one = new Part();
  one.add('matte', new CylinderGeometry(0.85, 1.0, 0.5, pick(detail, 26, 14, 8)), {
    at: [0, 0.25, 0],
    colour: '#a59a88',
  });
  const suit = blend(
    0.09,
    egg([0, 1.75, 0], [0.42, 0.5, 0.32]),
    mirrored(limb([0.18, 1.4, 0], [0.24, 0.72, 0.03], 0.2, 0.17)),
    mirrored(limb([0.36, 2.0, 0], [0.62, 1.5, 0.12], 0.16, 0.13)),
    mirrored(limb([0.24, 0.62, 0.02], [0.25, 0.6, 0.2], 0.16, 0.14)),
  );
  one.add(
    'cloth',
    sculpt(
      suit,
      [-0.85, 0.42, -0.45],
      [0.85, 2.35, 0.45],
      pick(detail, 0.07, 0.1, 0.2),
      (_x, y_) => (y_ < 0.78 ? '#4a3a30' : Math.abs(y_ - 1.42) < 0.05 ? '#6a4329' : '#c9b48a'),
    ),
  );
  one.add('gold', new SphereGeometry(0.4, pick(detail, 26, 14, 8), pick(detail, 18, 10, 6)), {
    at: [0, 2.62, 0],
    colour: BRASS,
  });
  one.add('gold', new CylinderGeometry(0.4, 0.5, 0.2, pick(detail, 26, 14, 8)), {
    at: [0, 2.24, 0],
    colour: '#b98a34',
  });
  for (const [angle, tilt] of [
    [0, 0],
    [1.35, 0],
    [-1.35, 0],
  ] as const) {
    const window = new Part();
    window.add(
      'gold',
      new TorusGeometry(0.17, 0.045, pick(detail, 8, 5, 3), pick(detail, 22, 12, 7)),
      { at: [0, 0, 0.36], colour: '#f2cd72' },
    );
    window.add('glow', new CylinderGeometry(0.17, 0.17, 0.05, pick(detail, 20, 12, 7)), {
      at: [0, 0, 0.35],
      turn: [Math.PI / 2, 0, 0],
      colour: '#8fe4e0',
    });
    one.join(window, { at: [0, 2.62, 0], turn: [tilt, angle, 0] });
  }
  for (const side of [-1, 1])
    one.add('gloss', new SphereGeometry(0.15, pick(detail, 12, 8, 5), pick(detail, 9, 6, 4)), {
      at: [side * 0.64, 1.42, 0.14],
      colour: '#6a4329',
    });
  // An anchor to lean on.
  bar(one, 'metal', [0.72, 0.5, 0.4], [0.72, 2.3, 0.3], 0.06, '#4a5058', detail);
  bar(one, 'metal', [0.42, 2.0, 0.32], [1.02, 2.0, 0.32], 0.05, '#4a5058', detail);
  one.add(
    'metal',
    new TorusGeometry(0.42, 0.07, pick(detail, 8, 5, 4), pick(detail, 20, 10, 6), Math.PI),
    { at: [0.72, 0.98, 0.38], turn: [0, 0, Math.PI], colour: '#4a5058' },
  );
  one.add('metal', new TorusGeometry(0.11, 0.03, 6, 14), {
    at: [0.72, 2.4, 0.3],
    colour: '#4a5058',
  });
  part.join(one, { at: [x, y, z], turn: [0, 0.35, 0] });
}

/** The water on both sides of the cabin, which is only seen through the portholes. */
function sea(detail: Detail): Part {
  const part = new Part();
  const [deep, shallow] = [new Color('#0b5f86'), new Color('#7fe4e6')];
  for (const side of [-1, 1]) {
    const water = new Part();
    water.add(
      'glow',
      sheet(
        pick(detail, 44, 22, 8),
        pick(detail, 12, 7, 4),
        (u, v): Point => [(u - 0.5) * 2 * SEA.long, 3.75 - v * 3.5, -SEA.far],
        true,
      ),
      {
        colour: (x, y) => {
          const up = Math.max(0, Math.min(1, (y - 0.7) / 2.8));
          const beam = Math.max(0, Math.sin((x + y * 0.4) * 3.1) * Math.sin((x + y * 0.4) * 1.3));
          return deep
            .clone()
            .lerp(shallow, up ** 1.3 * 0.8)
            .lerp(new Color('#e6fdff'), beam ** 2 * up * 0.55)
            .multiplyScalar(0.8);
        },
      },
    );
    for (const end of [-1, 1])
      water.add(
        'glow',
        sheet(
          3,
          6,
          (u, v): Point => [end * SEA.long, 3.75 - v * 3.5, -SEA.near - u * (SEA.far - SEA.near)],
          end < 0,
        ),
        {
          colour: (_x, y) =>
            deep
              .clone()
              .lerp(shallow, Math.max(0, y - 0.9) * 0.2)
              .multiplyScalar(0.6),
        },
      );
    water.add(
      'glow',
      sheet(
        16,
        4,
        (u, v): Point => [
          (u - 0.5) * 2 * SEA.long,
          3.55 + 0.05 * Math.sin(u * 40 + v * 7),
          -SEA.near - v * (SEA.far - SEA.near),
        ],
        true,
      ),
      {
        colour: (x, _y, z) =>
          new Color('#a8f0ee').multiplyScalar(0.75 + 0.25 * Math.sin(x * 5 + Math.sin(z * 6) * 2)),
      },
    );
    part.join(water, { at: [0, FLOOR - 0.9, Z], turn: [0, side > 0 ? Math.PI : 0, 0] });
  }
  // The way in from each door, between the hull and the cabin.
  for (const x of DOORS) {
    const lock = new Part();
    for (const side of [-1, 1])
      lock.box('gloss', [0.08, 2.2, 0.95], {
        at: [x + side * 0.68, FLOOR + 1.05, Z + 2.24],
        colour: '#d9c9a4',
      });
    lock.box('gloss', [1.44, 0.08, 0.95], { at: [x, FLOOR + 2.06, Z + 2.24], colour: '#d9c9a4' });
    lock.box('wood', [1.36, 0.08, 0.95], { at: [x, FLOOR - 0.045, Z + 2.24], colour: '#6a4329' });
    part.join(lightUp(lock, [], '#b8a890'));
  }
  return part;
}

/** Things that stand on the bed of the sea, over and over, for a belt that goes by. */
const BELT = 9.4;
/** Far away, one of each is plenty. */
function along(
  detail: Detail,
  place: (x: number, index: number) => void,
  spots: readonly number[],
): void {
  for (let copy = -2; copy <= 1; copy++)
    spots.slice(0, pick(detail, 9, 9, 1)).forEach((spot, index) => {
      const x = spot + copy * 6;
      if (x > -BELT && x < BELT) place(x, index);
    });
}

const bed = (x: number, d: number, seed = 0) =>
  1.0 +
  (d - 2) * 0.2 +
  0.07 * Math.sin((x * TURN) / 3 + seed) +
  0.05 * Math.sin((x * TURN) / 2 + d * 3);

function reef(detail: Detail): Part {
  const part = new Part();
  part.add(
    'matte',
    sheet(pick(detail, 90, 44, 18), pick(detail, 6, 4, 2), (u, v): Point => {
      const [x, d] = [(u - 0.5) * 2 * BELT, 1.9 + v * 1.65];
      return [x, bed(x, d), -d];
    }),
    {
      colour: (x, _y, z) =>
        new Color('#ecd8a4').multiplyScalar(
          0.86 + 0.14 * Math.sin(z * 12 + Math.sin((x * TURN) / 3) * 1.6),
        ),
    },
  );
  const coral = (x: number, d: number, size: number, colour: string) => {
    const grow = (from: Point, angle: number, long: number, thick: number, level: number) => {
      const to: Point = [
        from[0] + Math.sin(angle) * long,
        from[1] + Math.cos(angle) * long,
        from[2] + 0.05 * Math.sin(level * 5 + angle * 3),
      ];
      bar(part, 'matte', from, to, thick, colour, 2);
      if (level < pick(detail, 3, 2, 1))
        for (const lean of [-0.45, 0.42])
          grow(to, angle + lean, long * 0.74, thick * 0.75, level + 1);
    };
    grow([x, bed(x, d) - 0.05, -d], 0.05, 0.36 * size, 0.055 * size, 0);
  };
  const tubes = (x: number, d: number, colour: string) => {
    for (let pipe = 0; pipe < pick(detail, 4, 3, 1); pipe++) {
      const high = 0.3 + 0.14 * pipe;
      const [px, pd] = [x + 0.13 * Math.sin(pipe * 2.4), d + 0.12 * Math.cos(pipe * 2.4)];
      part.add('matte', new CylinderGeometry(0.075, 0.05, high, pick(detail, 9, 6, 4), 1), {
        at: [px, bed(px, pd) + high / 2, -pd],
        colour,
      });
      part.add('matte', new CylinderGeometry(0.045, 0.045, 0.01, 6), {
        at: [px, bed(px, pd) + high + 0.002, -pd],
        colour: '#2a3a48',
      });
    }
  };
  along(
    detail,
    (x, index) =>
      coral(
        x,
        2.35 + 0.3 * (index % 3),
        1 + 0.25 * (index % 2),
        ['#ff6f4e', '#ff9ac0', '#ffc04a', '#b47ae8'][index % 4] as string,
      ),
    [-2.6, -1.0, 0.5, 2.2],
  );
  along(
    detail,
    (x, index) =>
      tubes(x, 2.6 + 0.35 * (index % 2), ['#ffd24a', '#5fd0e8', '#ff8ab0'][index % 3] as string),
    [-1.9, 0, 1.5],
  );
  along(
    detail,
    (x, index) =>
      boulder(
        part,
        [x, bed(x, 3.1) - 0.12, -3.15],
        [0.42, 0.5 + 0.2 * (index % 2), 0.3],
        '#5f7f8c',
        detail === 0 ? 1 : 2,
      ),
    [-2.2, 0.9, 2.7],
  );
  // The arches of a town that the sea has covered.
  along(
    detail,
    (x) => {
      for (const side of [-1, 1]) {
        const high = side < 0 ? 1.25 : 0.95;
        part.add('matte', new CylinderGeometry(0.1, 0.115, high, pick(detail, 12, 8, 5)), {
          at: [x + side * 0.42, bed(x, 3) + high / 2 - 0.05, -3.05],
          colour: '#dcd6c0',
        });
        part.add('matte', soft([0.3, 0.09, 0.3], 0.02, detail), {
          at: [x + side * 0.42, bed(x, 3) + high - 0.03, -3.05],
          colour: '#efe9d4',
        });
      }
      part.add('matte', soft([0.7, 0.16, 0.24], 0.03, detail), {
        at: [x - 0.35, bed(x, 3) + 1.32, -3.05],
        turn: [0, 0, 0.06],
        colour: '#dcd6c0',
      });
    },
    [-0.4],
  );
  // A chest of treasure, left open.
  along(
    detail,
    (x) => {
      const y = bed(x, 2.35) - 0.04;
      part.add('wood', soft([0.5, 0.26, 0.32], 0.03, detail), {
        at: [x, y + 0.13, -2.35],
        colour: '#7a4a28',
      });
      part.add(
        'wood',
        new CylinderGeometry(0.17, 0.17, 0.5, pick(detail, 12, 8, 5), 1, false, 0, Math.PI),
        { at: [x, y + 0.33, -2.52], turn: [-0.7, 0, Math.PI / 2], colour: '#8a5630' },
      );
      for (let coin = 0; coin < pick(detail, 16, 9, 3); coin++)
        part.add('gold', new CylinderGeometry(0.045, 0.045, 0.015, pick(detail, 9, 6, 5)), {
          at: [
            x + 0.2 * Math.sin(coin * 2.4) * Math.sqrt(scattered(coin)),
            y + 0.27 + 0.05 * scattered(coin, 0.31),
            -2.33 + 0.1 * Math.cos(coin * 2.4),
          ],
          turn: [0.4 * Math.sin(coin), 0, 0.4 * Math.cos(coin)],
          colour: '#ffcf4a',
        });
    },
    [1.05],
  );
  if (detail < 2)
    along(
      detail,
      (x, index) => {
        const star = polygon(
          Array.from({ length: 10 }, (_, point): Flat => {
            const [angle, radius] = [(point / 10) * TURN, point % 2 ? 0.05 : 0.14];
            return [Math.sin(angle) * radius, Math.cos(angle) * radius];
          }),
        );
        part.add('gloss', cutout(star, 0.04, detail), {
          at: [x, bed(x, 2.15) + 0.02, -2.15],
          turn: [-Math.PI / 2 + 0.3, 0, index],
          colour: '#ff6a3c',
        });
      },
      [-1.5, 2.5],
    );
  // Weed that leans with the current.
  along(
    detail,
    (x, index) => {
      const points: Point[] = Array.from({ length: 5 }, (_, joint): Point => [
        x + 0.09 * Math.sin(joint * 1.4 + index),
        bed(x, 2.9) + joint * 0.32,
        -2.9 - 0.04 * joint,
      ]);
      part.add('leaf', tube(points, 0.03, 2), { colour: '#4f9a4a', size: 1 });
      if (detail < 2)
        for (let leaf = 0; leaf < 6; leaf++)
          part.add('leaf', new SphereGeometry(0.1, 6, 4), {
            at: [x + (leaf % 2 ? 0.1 : -0.1), bed(x, 2.9) + 0.22 + leaf * 0.2, -2.93],
            size: [1, 0.42, 0.25],
            turn: [0, 0, leaf % 2 ? 0.6 : -0.6],
            colour: leaf % 2 ? '#6ab85a' : '#58a850',
          });
    },
    [-2.9, 0.75],
  );
  return wet(part);
}

/** Black water that rises past the windows as the submarine goes down. */
function deep(detail: Detail): Part {
  const part = new Part();
  const colour = (x: number, y: number) =>
    new Color('#04101f').lerp(
      new Color('#0f3a5c'),
      Math.max(0, Math.min(1, (y - 1.2) / 2.4)) ** 2 * (0.7 + 0.3 * Math.sin(x * 2)),
    );
  part.add(
    'glow',
    sheet(
      16,
      8,
      (u, v): Point => [(u - 0.5) * 2 * (SEA.long - 0.03), 3.6 - v * 3.3, -SEA.far + 0.12],
      true,
    ),
    { colour },
  );
  for (const end of [-1, 1])
    part.add(
      'glow',
      sheet(
        2,
        6,
        (u, v): Point => [
          end * (SEA.long - 0.03),
          3.6 - v * 3.3,
          -SEA.near - 0.02 - u * (SEA.far - SEA.near - 0.12),
        ],
        end < 0,
      ),
      { colour },
    );
  part.add(
    'glow',
    sheet(
      6,
      2,
      (u, v): Point => [
        (u - 0.5) * 2 * (SEA.long - 0.03),
        3.5,
        -SEA.near - 0.02 - v * (SEA.far - SEA.near - 0.12),
      ],
      true,
    ),
    { colour: '#0c2c48' },
  );
  // Tiny creatures that shine by themselves.
  for (let speck = 0; speck < pick(detail, 90, 50, 16); speck++)
    part.add('glow', new OctahedronGeometry(0.008 + 0.012 * scattered(speck, 0.367) ** 2, 0), {
      at: [
        (scattered(speck + 0.5) - 0.5) * 6.4,
        1.1 + 2.2 * scattered(speck + 0.5, 0.618),
        -2.7 - 0.6 * scattered(speck, 0.29),
      ],
      colour: speck % 3 ? '#7ff0e0' : '#b8a8ff',
    });
  return part;
}

/** The floor of the deep: chimneys that smoke, tube worms, and cracks that glow. */
function vents(detail: Detail): Part {
  const part = new Part();
  part.add(
    'matte',
    sheet(pick(detail, 80, 40, 16), pick(detail, 5, 3, 2), (u, v): Point => {
      const [x, d] = [(u - 0.5) * 2 * BELT, 1.9 + v * 1.45];
      return [x, bed(x, d, 2) + 0.05, -d];
    }),
    { colour: '#4a4a5c' },
  );
  along(
    detail,
    (x, index) => {
      const high = 0.75 + 0.3 * (index % 2);
      const y = bed(x, 3, 2);
      part.add(
        'matte',
        lathe(
          [
            [0.3, 0],
            [0.2, high * 0.35],
            [0.17, high * 0.7],
            [0.12, high],
            [0.06, high],
          ],
          pick(detail, 11, 7, 5),
        ),
        {
          at: [x, y - 0.05, -3],
          colour: (_x, py) => (py > y + high * 0.75 ? '#a8623a' : '#6a5c66'),
        },
      );
      part.add('glow', new CylinderGeometry(0.075, 0.075, 0.02, 9), {
        at: [x, y + high - 0.05, -3],
        colour: '#ffb04a',
      });
      for (let worm = 0; worm < pick(detail, 6, 4, 2); worm++) {
        const [wx, wd] = [
          x + 0.42 + 0.13 * Math.sin(worm * GOLDEN),
          2.6 + 0.12 * Math.cos(worm * GOLDEN),
        ];
        const tall = 0.35 + 0.25 * scattered(worm + 1);
        bar(part, 'gloss', [wx, y - 0.1, -wd], [wx, y + tall, -wd], 0.03, '#e8e0d0', 2);
        part.add('glow', new SphereGeometry(0.05, 7, 5), {
          at: [wx, y + tall + 0.04, -wd],
          size: [1, 1.5, 1],
          colour: '#ff5a5a',
        });
      }
    },
    [-2.2, 0.2, 2.1],
  );
  along(
    detail,
    (x, index) => {
      for (let crystal = 0; crystal < pick(detail, 5, 4, 2); crystal++) {
        const lean = (crystal - 2) * 0.28;
        part.add('glow', new ConeGeometry(0.06, 0.5 - Math.abs(crystal - 2) * 0.1, 5), {
          at: [x + lean * 0.35, bed(x, 2.3, 2) + 0.2, -2.3 - 0.06 * (crystal % 2)],
          turn: [0, 0, -lean],
          colour: ['#6ff0ff', '#a08aff'][index % 2] as string,
        });
      }
    },
    [-1.1, 1.2, 2.8],
  );
  return dim(part);
}

function dolphin(detail: Detail): Part {
  const part = new Part();
  const form = blend(
    0.05,
    egg([0, 0, 0.05], [0.15, 0.17, 0.46]),
    limb([0, 0, -0.1], [0, 0.02, -0.46], 0.12, 0.045),
    egg([0, 0.02, 0.4], [0.11, 0.115, 0.15]),
    limb([0, -0.02, 0.5], [0, -0.03, 0.66], 0.045, 0.03),
    mirrored(limb([0.1, -0.08, 0.16], [0.26, -0.16, 0.0], 0.045, 0.02)),
    limb([0, 0.13, 0.02], [0, 0.28, -0.1], 0.05, 0.015),
  );
  part.add(
    'gloss',
    sculpt(
      form,
      [-0.3, -0.24, -0.56],
      [0.3, 0.34, 0.74],
      pick(detail, 0.034, 0.055, 0.1),
      (_x, y, z) => (y < -0.03 - 0.03 * Math.sin(z * 6) ? '#e8f0f4' : '#5f8cae'),
    ),
  );
  for (const side of [-1, 1])
    part.add('gloss', new SphereGeometry(0.018, 8, 6), {
      at: [side * 0.1, 0.035, 0.43],
      colour: '#10161c',
    });
  return wet(part);
}

const flukes = (wide: number, colour: string, detail: Detail): Part =>
  making((part) =>
    part.add(
      'gloss',
      cutout(
        smooth([
          [0, 0.12],
          [0.3 * wide, -0.06],
          [wide, -0.3 * wide - 0.1],
          [0.3 * wide, -0.24],
          [0, -0.14],
          [-0.3 * wide, -0.24],
          [-wide, -0.3 * wide - 0.1],
          [-0.3 * wide, -0.06],
        ]),
        0.03,
        detail,
        pick(detail, 4, 2, 1),
      ),
      { turn: [Math.PI / 2, 0, 0], at: [0, 0.03, 0], colour },
    ),
  );

function fish(part: Part, at: Point, size: number, colour: string, detail: Detail): void {
  // It swims towards +X.
  const one = new Part();
  one.add('gloss', new SphereGeometry(0.1, pick(detail, 10, 7, 5), pick(detail, 7, 5, 3)), {
    size: [1.4, 0.85, 0.45],
    colour: (x) => (Math.abs(x - 0.03) < 0.025 ? CREAM : colour),
  });
  one.add(
    'gloss',
    cutout(
      polygon([
        [-0.11, 0],
        [-0.24, 0.09],
        [-0.24, -0.09],
      ]),
      0.014,
      2,
      1,
    ),
    { at: [0, 0, -0.007], colour },
  );
  if (detail < 2)
    one.add('gloss', new SphereGeometry(0.016, 6, 4), {
      at: [0.09, 0.025, 0.035],
      colour: '#10161c',
    });
  part.join(one, { at, size });
}

function angler(detail: Detail): Part {
  // A round fish that is mostly mouth, with a lantern on a stalk. It faces +Z.
  const part = new Part();
  const form = carve(
    0.03,
    blend(
      0.06,
      egg([0, 0, 0], [0.33, 0.33, 0.42]),
      limb([0, 0, -0.2], [0, 0.02, -0.46], 0.2, 0.08),
      egg([0, -0.12, 0.22], [0.3, 0.17, 0.26]),
    ),
    egg([0, -0.02, 0.42], [0.25, 0.1, 0.24]),
  );
  part.add(
    'gloss',
    sculpt(
      form,
      [-0.42, -0.42, -0.6],
      [0.42, 0.42, 0.58],
      pick(detail, 0.045, 0.07, 0.12),
      (x, y, z) =>
        Math.hypot(x / 0.25, (y + 0.02) / 0.1, (z - 0.42) / 0.24) < 1.12
          ? '#7a1f3c'
          : y < -0.12
            ? '#8a7ab0'
            : '#5a4a8c',
    ),
  );
  for (const side of [-1, 1]) {
    part.add('glow', new SphereGeometry(0.07, pick(detail, 12, 8, 5), pick(detail, 9, 6, 4)), {
      at: [side * 0.17, 0.17, 0.3],
      colour: '#fff2b0',
    });
    part.add('gloss', new SphereGeometry(0.034, 8, 6), {
      at: [side * 0.175, 0.175, 0.355],
      colour: '#101018',
    });
    part.add(
      'gloss',
      cutout(
        smooth([
          [0, 0.1],
          [0.24, 0.16],
          [0.28, -0.02],
          [0, -0.08],
        ]),
        0.02,
        detail,
        3,
      ),
      {
        at: [side * 0.3, -0.05, 0],
        turn: [0, side > 0 ? 0.5 : Math.PI - 0.5, 0],
        colour: '#8a6ad0',
      },
    );
  }
  for (let tooth = 0; tooth < pick(detail, 11, 7, 3); tooth++) {
    const angle = (tooth / pick(detail, 10, 6, 2) - 0.5) * 2.4;
    const [x, z] = [Math.sin(angle) * 0.22, 0.32 + Math.cos(angle) * 0.17];
    part.add('gloss', new ConeGeometry(0.018, 0.09, 5), { at: [x, -0.07, z], colour: '#fbf6e6' });
    if (tooth % 2)
      part.add('gloss', new ConeGeometry(0.016, 0.075, 5), {
        at: [x * 0.95, 0.045, z],
        turn: [Math.PI, 0, 0],
        colour: '#fbf6e6',
      });
  }
  part.add(
    'gloss',
    tube(
      [
        [0, 0.3, 0.1],
        [0, 0.52, 0.22],
        [0, 0.55, 0.48],
        [0, 0.42, 0.6],
      ],
      0.02,
      detail,
    ),
    { colour: '#8a7ab0' },
  );
  dim(part);
  part.add('glow', new SphereGeometry(0.085, pick(detail, 14, 9, 6), pick(detail, 10, 7, 4)), {
    at: [0, 0.37, 0.62],
    colour: '#d8ff8a',
  });
  return part;
}

function squid(detail: Detail): Part {
  // Only its face and the roots of its arms, because the rest would never fit past a window.
  const part = new Part();
  const form = blend(
    0.16,
    egg([0, 0.55, -0.25], [0.78, 0.85, 0.38]),
    egg([0, 0, -0.1], [0.92, 0.42, 0.4]),
    mirrored(ball([0.52, 0.12, 0.12], 0.3)),
  );
  part.add(
    'gloss',
    sculpt(
      form,
      [-1.1, -0.5, -0.75],
      [1.1, 1.45, 0.5],
      pick(detail, 0.075, 0.12, 0.24),
      (x, y, z) =>
        Math.sin(x * 14) * Math.sin(y * 13 + 1) * Math.sin(z * 9 + 2) > 0.3 ? '#ffa07a' : '#d8503c',
    ),
  );
  for (let arm = 0; arm < pick(detail, 7, 7, 4); arm++) {
    const x = (arm / 6 - 0.5) * 1.5;
    part.add(
      'gloss',
      tube(
        [
          [x * 0.7, -0.25, 0],
          [x, -0.7, 0.12],
          [x * 1.25, -1.2, 0.02],
          [x * 1.3 + 0.12 * Math.sin(arm * 2), -1.7, 0.1],
        ],
        0.1,
        detail,
      ),
      { colour: '#c8452f' },
    );
  }
  dim(part);
  for (const side of [-1, 1]) {
    const eye = new Part();
    eye.add('glow', new SphereGeometry(0.23, pick(detail, 24, 14, 8), pick(detail, 16, 10, 6)), {
      colour: '#ffe27a',
    });
    eye.add('glow', new SphereGeometry(0.17, pick(detail, 20, 12, 7), pick(detail, 14, 8, 5)), {
      at: [0, 0, 0.082],
      colour: '#ffb03a',
    });
    eye.add('gloss', new SphereGeometry(0.1, pick(detail, 16, 10, 6), pick(detail, 12, 7, 4)), {
      at: [-side * 0.02, 0, 0.162],
      size: [1.35, 0.6, 1],
      colour: '#0c0c14',
    });
    eye.add('glow', new SphereGeometry(0.028, 8, 6), { at: [0.07, 0.06, 0.25], colour: '#ffffff' });
    part.join(eye, { at: [side * 0.5, 0.16, 0.24] });
  }
  return part;
}

function tentacle(detail: Detail): Part {
  // It curls up past a porthole, with its suckers towards the glass.
  const part = new Part();
  const path: Point[] = [
    [0, 0, 0],
    [0.1, 0.55, 0.02],
    [-0.05, 1.05, 0],
    [0.12, 1.5, 0.02],
    [0.02, 1.9, 0],
    [-0.22, 2.02, 0.02],
    [-0.3, 1.82, 0.03],
    [-0.17, 1.72, 0.03],
  ];
  const count = pick(detail, 44, 22, 10);
  const sides = pick(detail, 12, 7, 5);
  const at = (share: number): Point => {
    const along_ = Math.min(path.length - 1.001, share * (path.length - 1));
    const index = Math.floor(along_);
    const [a, b, c, d] = [index - 1, index, index + 1, index + 2].map(
      (each) => path[Math.max(0, Math.min(path.length - 1, each))] as Point,
    ) as [Point, Point, Point, Point];
    const t = along_ - index;
    return [0, 1, 2].map((axis) => {
      const [p, q, r, s] = [a, b, c, d].map((point) => point[axis] as number) as [
        number,
        number,
        number,
        number,
      ];
      return (
        0.5 *
        (2 * q +
          (r - p) * t +
          (2 * p - 5 * q + 4 * r - s) * t * t +
          (3 * q - p - 3 * r + s) * t ** 3)
      );
    }) as Point;
  };
  const thick = (share: number) => 0.15 * (1 - share) + 0.035;
  part.add(
    'gloss',
    sheet(sides, count, (u, v): Point => {
      const [x, y, z] = at(v);
      const [nx, ny] = at(Math.min(1, v + 0.01));
      const [px, py] = at(Math.max(0, v - 0.01));
      const long = Math.hypot(nx - px, ny - py) || 1;
      const [sx, sy] = [(ny - py) / long, -(nx - px) / long];
      const angle = u * TURN;
      const [side, front] = [Math.cos(angle) * thick(v), Math.sin(angle) * thick(v)];
      return [x + sx * side, y + sy * side, z + front];
    }),
    { colour: (_x, _y, z) => (z > 0.05 ? '#ffb59a' : '#d8503c') },
  );
  for (let sucker = 0; sucker < pick(detail, 20, 12, 0); sucker++) {
    const share = 0.06 + (sucker / 20) * 0.86;
    const [x, y, z] = at(share);
    const wide = thick(share);
    part.add('gloss', new TorusGeometry(wide * 0.34, wide * 0.15, 5, pick(detail, 12, 7, 5)), {
      at: [x + (sucker % 2 ? 0.4 : -0.4) * wide, y, z + wide * 0.93],
      colour: '#fff0e4',
    });
  }
  return dim(part);
}

function jelly(detail: Detail): Part {
  const part = new Part();
  part.add(
    'glow',
    lathe(
      [
        [0.05, 0.02],
        [0.17, -0.02],
        [0.2, 0.04],
        [0.17, 0.14],
        [0.1, 0.2],
        [0, 0.22],
      ],
      pick(detail, 20, 12, 7),
    ),
    { colour: (_x, y) => (y > 0.12 ? '#e8c8ff' : '#a878ff') },
  );
  for (let arm = 0; arm < pick(detail, 8, 6, 3); arm++) {
    const angle = (arm / pick(detail, 8, 6, 3)) * TURN;
    const [x, z] = [Math.sin(angle) * 0.13, Math.cos(angle) * 0.13];
    part.add(
      'glow',
      tube(
        [
          [x, 0, z],
          [x * 1.3, -0.2, z],
          [x * 0.8, -0.4, z * 1.2],
          [x * 1.1, -0.62, z],
        ],
        0.011,
        2,
      ),
      { colour: arm % 2 ? '#8ff0ff' : '#d8a8ff' },
    );
  }
  return part;
}

function build(detail: Detail): Parts {
  return {
    static: harbour(detail),
    submarine: submarine(detail),
    propeller: making((part) => {
      for (let blade = 0; blade < 4; blade++)
        part.add(
          'gold',
          cutout(
            smooth([
              [-0.1, 0.1],
              [0.1, 0.1],
              [0.34, 0.75],
              [0.12, 1.14],
              [-0.2, 0.8],
            ]),
            0.05,
            detail,
            pick(detail, 6, 3, 1),
          ),
          { turn: [(blade / 4) * TURN, Math.PI / 2 + 0.45, 0], colour: '#f0bc58' },
        );
      part.add('gold', new SphereGeometry(0.2, pick(detail, 16, 10, 6), pick(detail, 12, 7, 4)), {
        size: [1.6, 1, 1],
        colour: BRASS,
      });
    }),
    periscope: making((part) => {
      bar(part, 'gold', [0, 0, 0], [0, 1.15, 0], 0.06, '#f2cd72', detail);
      part.add('gold', soft([0.36, 0.22, 0.2], 0.06, detail), {
        at: [-0.1, 1.2, 0],
        colour: BRASS,
      });
      part.add('glow', new CylinderGeometry(0.08, 0.08, 0.04, pick(detail, 14, 9, 6)), {
        at: [-0.29, 1.2, 0],
        turn: [0, 0, Math.PI / 2],
        colour: '#9ff0ee',
      });
    }),
    inside: sea(detail),
    'inside-cabin': cabin(detail),
    'inside-reef': reef(detail),
    'inside-deep': deep(detail),
    'inside-vents': vents(detail),
    'inside-bubbles': making((part) => {
      for (let bubble = 0; bubble < pick(detail, 11, 8, 4); bubble++) {
        const y = 0.5 + 2.4 * scattered(bubble + 0.5);
        const at: Point = [0.2 * Math.sin(bubble * GOLDEN), y, 0.12 * Math.cos(bubble * GOLDEN)];
        const size = 0.02 + 0.035 * scattered(bubble, 0.618);
        // Twice over, so that they can rise without a gap.
        for (const down of [0, 2.4])
          part.add(
            'gloss',
            new SphereGeometry(size, pick(detail, 9, 6, 4), pick(detail, 7, 4, 3)),
            { at: [at[0], at[1] - down, at[2]], colour: '#dffaff' },
          );
      }
    }),
    'inside-dolphin': dolphin(detail),
    'inside-dolphin-tail': wet(flukes(0.26, '#5f8cae', detail)),
    'inside-shoal': wet(
      making((part) => {
        for (let each = 0; each < pick(detail, 18, 12, 6); each++)
          fish(
            part,
            [
              -0.2 + 1.5 * (scattered(each + 0.5) - 0.5),
              0.62 * (scattered(each + 0.5, 0.618) - 0.5),
              0.5 * (scattered(each, 0.29) - 0.5),
            ],
            0.75 + 0.4 * scattered(each, 0.37),
            ['#ffb52c', '#ff7a3c', '#3f9ae8'][each % 3] as string,
            detail,
          );
      }),
    ),
    'inside-diver': wet(
      making((part) => {
        character(
          part,
          {
            skin: '#c98f68',
            coat: '#24476a',
            trim: '#ffc23c',
            legs: '#24476a',
            boots: '#ffc23c',
            hair: '#24476a',
          },
          [
            [-0.21, 1.3, 0.02],
            [0.42, 1.0, 0.16],
          ],
          detail,
        );
        part.add('gloss', soft([0.24, 0.13, 0.08], 0.03, detail), {
          at: [0, 1.62, 0.13],
          colour: '#ffc23c',
        });
        part.add('glow', soft([0.19, 0.085, 0.08], 0.02, detail), {
          at: [0, 1.62, 0.142],
          colour: '#9fe8f4',
        });
        for (const side of [-1, 1]) {
          part.add('gloss', new CylinderGeometry(0.075, 0.075, 0.5, pick(detail, 12, 8, 5)), {
            at: [side * 0.085, 1.2, -0.2],
            colour: '#ffc23c',
          });
          part.add(
            'gloss',
            cutout(
              smooth([
                [-0.08, 0],
                [0.08, 0],
                [0.15, 0.4],
                [-0.15, 0.4],
              ]),
              0.025,
              detail,
              3,
            ),
            { at: [side * 0.13, 0.05, 0.1], turn: [Math.PI / 2 - 0.2, 0, 0], colour: '#ff7a3c' },
          );
        }
        part.add(
          'gloss',
          tube(
            [
              [0.02, 1.52, 0.14],
              [0.2, 1.45, 0.08],
              [0.1, 1.42, -0.2],
            ],
            0.022,
            detail,
          ),
          { colour: '#1c232c' },
        );
      }),
    ),
    'inside-diver-arm': wet(
      making((part) => {
        part.add(
          'gloss',
          tube(
            [
              [0, 0, 0],
              [-0.2, 0.06, 0.05],
              [-0.26, 0.34, 0.1],
            ],
            0.062,
            detail,
          ),
          { colour: '#24476a' },
        );
        part.add(
          'gloss',
          new SphereGeometry(0.072, pick(detail, 10, 7, 5), pick(detail, 8, 5, 4)),
          { at: [-0.27, 0.4, 0.11], size: [0.8, 1.2, 0.6], colour: '#ffc23c' },
        );
      }),
    ),
    'inside-angler': angler(detail),
    'inside-angler-tail': dim(
      making((part) =>
        part.add(
          'gloss',
          cutout(
            smooth([
              [0.04, 0.05],
              [-0.26, 0.24],
              [-0.2, 0],
              [-0.26, -0.22],
              [0.04, -0.05],
            ]),
            0.03,
            detail,
            4,
          ),
          { turn: [0, -Math.PI / 2, 0], at: [0.015, 0, 0], colour: '#8a6ad0' },
        ),
      ),
    ),
    'inside-jelly': jelly(detail),
    'inside-squid': squid(detail),
    'inside-tentacle': tentacle(detail),
  };
}

export default { build, shading: 0.5 } satisfies ModelSource;
