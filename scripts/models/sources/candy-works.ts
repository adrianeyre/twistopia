import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, bar, bulb, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import { cutout, polygon, smooth, soft } from '../kit/buildings.ts';
import { character } from '../kit/figures.ts';
import { lettering } from '../kit/letters.ts';
import {
  board,
  darkness,
  definitionFor,
  lightUp,
  moulding,
  partitions,
  pierced,
  rails,
  room,
  strips,
  windowOn,
} from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts } from '../kit/part.ts';
import { clump, spread } from '../kit/plants.ts';
import { frontRuns, logFence, outsideRails, station } from '../kit/station.ts';
import { SWEET, bear, cane, gingerbread, gumdrop, icing, lolly, rockStick } from '../kit/sweets.ts';

type Point = [number, number, number];

const { motion, interior } = definitionFor('candy-works', 'dark-ride');

const FRONT = 3.85;
const HIGH = 4.3;
const DOORS = [-8.8, 8.8];
const WAYS = [-3, 3] as const;
const TRACK = { rail: '#f0b0cc', bed: '#7a4630' };
const ALL = [SWEET.cherry, SWEET.lemon, SWEET.sky, SWEET.mint, SWEET.grape, SWEET.orange];

const LAMPS: readonly Lamp[] = [
  { at: [6.6, 3.2, 1.6], colour: '#ffb45a', reach: 5.4, power: 1.1 },
  { at: [5.2, 0.4, 0.2], colour: '#ff7a2c', reach: 2.4, power: 0.8 },
  { at: [6.4, 3.4, -5.0], colour: '#8fd8ff', reach: 6, power: 1.15 },
  { at: [2.6, 3, -5.4], colour: '#ffe08a', reach: 4, power: 0.7 },
  { at: [-0.5, 3.4, 1.2], colour: '#ffb0a0', reach: 5.4, power: 1.2 },
  { at: [-1.6, 3.4, -5.6], colour: '#c6a0ff', reach: 6, power: 1.1 },
  { at: [-8.8, 3.0, -4.0], colour: '#ff8ad0', reach: 5, power: 1.2 },
  { at: [-6.8, 3.0, 1.2], colour: '#ffd08a', reach: 4.8, power: 1.2 },
];
const AMBIENT = '#c8c0cc';
const lit = (part: Part, at: Point): Part => lightUp(part, LAMPS, AMBIENT, at);

const cog = (radius: number, teeth: number, thick: number, detail: Detail) => {
  const points: [number, number][] = [];
  for (let tooth = 0; tooth < teeth; tooth++) {
    for (const [share, out] of [
      [0.05, 0.84],
      [0.2, 1],
      [0.45, 1],
      [0.6, 0.84],
    ] as const) {
      const angle = ((tooth + share) / teeth) * Math.PI * 2;
      points.push([Math.sin(angle) * radius * out, Math.cos(angle) * radius * out]);
    }
  }
  return cutout(polygon(points.reverse()), thick, detail);
};

function inside(detail: Detail): Part {
  const part = new Part();
  const [from, to] = [interior?.from, interior?.to] as [Point, Point];
  const cell = pick(detail, 0.5, 1, 3);
  const wall = '#f7c9d8';
  // Tiles like a draughtboard, one for each square of the floor's own grid.
  room(
    part,
    [from[0], 0.03, from[2]],
    to,
    {
      floor: { material: 'gloss', colour: '#e07fa6' },
      ceiling: { material: 'matte', colour: '#f8e4f0' },
      walls: { material: 'matte', colour: wall },
    },
    DOORS.map((at) => ({ side: 'front' as const, at, width: 2.1, top: 2.7 })),
    cell,
  );
  if (detail < 2) {
    const size = pick(detail, 0.85, 1.7, 1);
    for (let x = from[0]; x < to[0] - 0.1; x += size) {
      for (let z = from[2]; z < to[2] - 0.1; z += size) {
        if (Math.round((x - from[0]) / size + (z - from[2]) / size) % 2) continue;
        const [w, d] = [Math.min(size, to[0] - x), Math.min(size, to[2] - z)];
        part.add(
          'gloss',
          sheet(1, 1, (u, v) => [x + u * w, 0.036, z + (1 - v) * d]),
          {
            colour: '#fff6ec',
          },
        );
      }
    }
  }
  partitions(part, { ...motion, walls: motion.walls.slice(6) }, 'matte', wall, cell);
  rails(part, motion, detail, (_x, z) => z < 3.8, TRACK);

  if (detail < 2) {
    const runs: [[number, number], [number, number], 1 | -1][] = [
      [[10.2, -8.6], [10.2, 3.6], 1],
      [[-10.2, -8.6], [-10.2, 3.6], -1],
      [[-10.2, -8.6], [1.64, -8.6], 1],
      [[1.76, -8.6], [10.2, -8.6], 1],
      [[2.76, -0.6], [2.76, 3.6], -1],
      [[2.64, -0.6], [2.64, 3.6], 1],
      [[-3.64, -0.6], [-3.64, 3.6], -1],
      [[-3.76, -0.6], [-3.76, 3.6], 1],
      [[2.76, 3.64], [7.7, 3.64], -1],
      [[-3.64, 3.64], [2.64, 3.64], -1],
      [[-7.7, 3.64], [-3.76, 3.64], -1],
      [[1.64, -8.6], [1.64, -3.5], 1],
      [[1.76, -8.6], [1.76, -3.5], -1],
    ];
    runs.forEach(([a, b, side], index) => {
      const paint = [SWEET.rose, '#ef9ab8', '#c79ae0', '#8fd0c0'][index % 4] as string;
      strips(part, a, b, [0.5, 3.5], {
        every: pick(detail, 0.6, 1.2, 1),
        wide: pick(detail, 0.3, 0.6, 1),
        colour: paint,
        side,
      });
      const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
      const long = Math.hypot(dx, dz);
      const [ox, oz] = [(-dz / long) * 0.04 * side, (dx / long) * 0.04 * side];
      moulding(
        part,
        [a[0] + ox, a[1] + oz],
        [b[0] + ox, b[1] + oz],
        0.26,
        [0.5, 0.1],
        SWEET.chocolate,
      );
      icing(
        part,
        [(a[0] + b[0]) / 2 + ox * 0.8, 3.95, (a[1] + b[1]) / 2 + oz * 0.8],
        long,
        0.62,
        SWEET.cream,
        detail === 0 ? 1 : 2,
        Math.atan2(ox, oz),
      );
    });
  }

  boilingRoom(part, detail);
  lollyLine(part, detail);
  lake(part, detail);
  gumballs(part, detail);
  storm(part, detail);
  village(part, detail);
  return lightUp(part, LAMPS, AMBIENT);
}

/** A copper pan as big as a car, with pipes, a fire and jars of colour. */
function boilingRoom(part: Part, detail: Detail): void {
  const round = pick(detail, 36, 18, 10);
  part.add(
    'gold',
    lathe(
      [
        [0.35, 0.34],
        [0.85, 0.42],
        [1.12, 0.75],
        [1.18, 1.2],
        [1.2, 1.62],
        [1.27, 1.66],
        [1.27, 1.72],
        [1.16, 1.72],
        [1.13, 1.4],
        [1.1, 1.1],
      ],
      round,
    ),
    { at: [5.2, 0, 1.5], colour: '#d98a52' },
  );
  part.add('gloss', new CylinderGeometry(1.12, 1.12, 0.05, round), {
    at: [5.2, 1.46, 1.5],
    colour: '#e8a13c',
  });
  part.add('matte', new CylinderGeometry(0.95, 1.05, 0.4, round), {
    at: [5.2, 0.22, 1.5],
    colour: '#8d4c3a',
  });
  for (let fire = 0; fire < pick(detail, 12, 8, 0); fire++) {
    const angle = (fire / pick(detail, 12, 8, 1)) * Math.PI * 2;
    part.add(
      'glow',
      lathe(
        [
          [0, 0],
          [0.09, 0.07],
          [0.05, 0.2],
          [0, 0.32],
        ],
        7,
      ),
      {
        at: [5.2 + Math.sin(angle) * 1.02, 0.14, 1.5 + Math.cos(angle) * 1.02],
        colour: '#ff9a3c',
      },
    );
  }
  // Pipes that run up the wall and over the pan.
  const pipe = (points: Point[], thick: number, colour: string) =>
    part.add('gloss', tube(points, thick, detail), { colour });
  pipe(
    [
      [2.95, 0.4, 0.2],
      [2.95, 2.4, 0.2],
      [3.0, 3.5, 0.3],
      [4.2, 3.6, 1],
      [5.2, 3.5, 1.5],
      [5.2, 2.7, 1.5],
    ],
    0.12,
    SWEET.sky,
  );
  pipe(
    [
      [2.95, 0.4, 3.2],
      [2.95, 2.8, 3.2],
      [3.4, 3.3, 3.2],
      [6.8, 3.2, 3.35],
      [7.1, 0.4, 3.35],
    ],
    0.1,
    SWEET.mint,
  );
  pipe(
    [
      [4.4, 3.3, 3.4],
      [4.4, 1.8, 3.4],
      [4.6, 1.2, 3.2],
      [5.0, 0.9, 2.7],
    ],
    0.09,
    SWEET.lemon,
  );
  part.add('gold', new CylinderGeometry(0.34, 0.2, 0.4, round), {
    at: [5.2, 2.62, 1.5],
    colour: PAINT.brass,
  });
  part.add('gloss', new CylinderGeometry(0.3, 0.3, 0.08, 20), {
    at: [2.96, 2.2, 0.4],
    turn: [0, 0, Math.PI / 2],
    colour: SWEET.cream,
  });
  part.add('gold', new TorusGeometry(0.3, 0.035, 8, 24), {
    at: [3.0, 2.2, 0.4],
    turn: [0, Math.PI / 2, 0],
    colour: PAINT.gold,
  });
  // Steps up to the pan, where somebody keeps watch.
  for (let step = 0; step < 4; step++) {
    part.add('gloss', soft([0.95, 0.24, 0.9], 0.04, detail), {
      at: [3.5, 0.12 + step * 0.235, 2.5],
      colour: step % 2 ? SWEET.cream : SWEET.rose,
    });
  }
  // Shelves of jars.
  for (const y of [1.3, 2.05]) {
    part.box('wood', [1.7, 0.06, 0.34], { at: [6.5, y, 3.42], colour: SWEET.chocolate });
    if (detail === 2) continue;
    for (let jar = 0; jar < 5; jar++) {
      const x = 5.85 + jar * 0.33;
      part.add('gloss', new CylinderGeometry(0.12, 0.12, 0.36, pick(detail, 14, 8, 5)), {
        at: [x, y + 0.21, 3.42],
        colour: ALL[(jar + (y > 2 ? 2 : 0)) % 6] as string,
      });
      part.add('gold', new CylinderGeometry(0.13, 0.13, 0.06, 12), {
        at: [x, y + 0.42, 3.42],
        colour: PAINT.gold,
      });
    }
  }
}

/** A belt between two machines, under presses that never quite touch it. */
function lollyLine(part: Part, detail: Detail): void {
  part.add('gloss', rounded([7.6, 0.24, 0.8], 0.1, detail), {
    at: [5.7, 0.92, -6.4],
    colour: '#6d5a86',
  });
  part.box('matte', [7.4, 0.04, 0.68], { at: [5.7, 1.06, -6.4], colour: '#3f3450' });
  for (let leg = 0; leg < 5; leg++)
    part.add('gloss', new CylinderGeometry(0.09, 0.13, 0.82, pick(detail, 12, 8, 5)), {
      at: [2.7 + leg * 1.5, 0.42, -6.4],
      colour: SWEET.mint,
    });
  for (let roller = 0; roller < pick(detail, 18, 9, 0); roller++)
    part.add('gold', new CylinderGeometry(0.075, 0.075, 0.84, 10), {
      at: [2.4 + roller * (6.6 / pick(detail, 17, 8, 1)), 0.88, -6.4],
      turn: [Math.PI / 2, 0, 0],
      colour: PAINT.brass,
    });
  for (const [x, colour] of [
    [9.35, SWEET.grape],
    [2.25, SWEET.sky],
  ] as const) {
    part.add('gloss', rounded([1.0, 2.1, 1.5], 0.14, detail), { at: [x, 1.07, -6.4], colour });
    part.add('gloss', new CylinderGeometry(0.46, 0.62, 0.6, pick(detail, 26, 14, 8)), {
      at: [x, 2.38, -6.4],
      colour: SWEET.cream,
    });
    if (detail < 2) {
      for (let light = 0; light < 4; light++)
        part.add('glow', new SphereGeometry(0.07, 12, 9), {
          at: [x - 0.3 + light * 0.2, 1.75, -5.63],
          colour: ALL[light] as string,
        });
      part.add('gold', new TorusGeometry(0.24, 0.04, 8, 24), {
        at: [x, 1.2, -5.63],
        colour: PAINT.gold,
      });
      part.add('gloss', new CylinderGeometry(0.23, 0.23, 0.03, 20), {
        at: [x, 1.2, -5.64],
        turn: [Math.PI / 2, 0, 0],
        colour: SWEET.cream,
      });
    }
    // A mouth for the belt, dark inside.
    const face = x > 5 ? -1 : 1;
    part.box('matte', [0.02, 0.7, 0.86], { at: [x + face * 0.505, 1.42, -6.4], colour: '#241a30' });
  }
  for (const x of [6.7, 4.3]) {
    for (const z of [-6.95, -5.85])
      bar(part, 'metal', [x, 0, z], [x, 3.3, z], 0.05, '#e9e2f0', detail);
    part.add('gloss', rounded([0.7, 0.34, 1.5], 0.08, detail), {
      at: [x, 3.3, -6.4],
      colour: SWEET.rose,
    });
  }
  // Boxes of lollies ready to go, and big ones on the wall.
  for (const [x, z, y] of [
    [3.6, -8.0, 0.3],
    [4.35, -8.0, 0.3],
    [3.95, -8.0, 0.9],
  ] as const) {
    part.add('gloss', rounded([0.66, 0.58, 0.6], 0.04, detail), {
      at: [x, y, z],
      colour: SWEET.mint,
    });
    part.box('gloss', [0.68, 0.6, 0.12], { at: [x, y, z], colour: SWEET.cherry });
  }
  lolly(part, [5.3, 2.4, -8.35], 0.62, [SWEET.cherry, SWEET.cream], detail, { stick: 0 });
  lolly(part, [9.4, 2.9, -8.3], 0.45, [SWEET.lemon, SWEET.orange], detail, { stick: 0 });
}

/** A lake of chocolate under a fall that never runs out. */
function lake(part: Part, detail: Detail): void {
  part.add('gloss', new CylinderGeometry(1, 1, 0.1, pick(detail, 48, 24, 12)), {
    at: [-0.6, 0.09, 1.35],
    size: [2.65, 1, 1.75],
    colour: '#6b3a22',
  });
  const edge = pick(detail, 26, 26, 13);
  for (let stone = 0; stone < edge; stone++) {
    const angle = (stone / edge) * Math.PI * 2;
    gumdrop(
      part,
      [-0.6 + Math.sin(angle) * 2.72, 0.02, 1.35 + Math.cos(angle) * 1.82],
      0.38,
      ALL[stone % 6] as string,
      detail === 0 ? 1 : 2,
    );
  }
  // The fall comes over a ledge of wafer.
  part.add('matte', rounded([2.4, 0.3, 0.7], 0.06, detail), {
    at: [-0.6, 2.75, 3.35],
    colour: SWEET.biscuit,
  });
  part.add('matte', rounded([2.0, 2.6, 0.4], 0.06, detail), {
    at: [-0.6, 1.35, 3.45],
    colour: SWEET.toffee,
  });
  part.add(
    'gloss',
    sheet(
      pick(detail, 22, 12, 5),
      pick(detail, 16, 9, 4),
      (u, v) => {
        const over = Math.min(1, v * 5);
        const across = (u - 0.5) * 1.7 * (1 + v * 0.12);
        return [
          -0.6 + across,
          2.95 - Math.max(0, v - 0.1) * 3.15,
          3.3 - over * 0.42 - 0.16 * v + 0.045 * Math.sin(u * 28 + v * 2.5),
        ];
      },
      false,
    ),
    { colour: (x, _y, z) => (Math.sin(x * 16.5 + z * 3) > 0.4 ? '#8d5232' : '#643620') },
  );
  if (detail < 2) {
    for (const size of [0.9, 1.25])
      part.add('gloss', new TorusGeometry(size, 0.03, 5, 34, Math.PI), {
        at: [-0.6, 0.15, 2.65],
        turn: [Math.PI / 2, 0, Math.PI],
        size: [1, 0.6, 1],
        colour: '#8d5232',
      });
  }
  // A diving board made of a wafer, and canes on the bank.
  part.add('wood', rounded([1.3, 0.07, 0.42], 0.02, detail), {
    at: [1.85, 1.05, 1.7],
    colour: SWEET.biscuit,
  });
  rockStick(
    part,
    [
      [2.3, 0, 1.7],
      [2.3, 0.5, 1.7],
      [2.3, 1.02, 1.7],
    ],
    0.1,
    [SWEET.cherry, SWEET.cream],
    detail,
    1.2,
  );
  cane(part, [-3.1, 0, 0.2], 2.1, [SWEET.cherry, SWEET.cream], detail, 1);
  cane(part, [2.0, 0, 3.2], 2.4, [SWEET.mint, SWEET.cream], detail, -1);
  lolly(part, [-3.0, 1.5, 2.9], 0.42, [SWEET.sky, SWEET.cream], detail, {
    turn: Math.PI,
    stick: 1.2,
  });
}

/** A machine as tall as the room, full of gumballs. */
function gumballs(part: Part, detail: Detail): void {
  const round = pick(detail, 34, 18, 10);
  const [x, z] = [-0.5, -6.1];
  part.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [1.2, 0],
        [1.24, 0.16],
        [1.02, 0.3],
        [0.98, 1.2],
        [1.1, 1.5],
        [1.08, 1.6],
        [0, 1.6],
      ],
      round,
    ),
    { at: [x, 0.02, z], colour: SWEET.cherry },
  );
  for (const y of [0.2, 1.52])
    part.add('gold', new TorusGeometry(y < 1 ? 1.2 : 1.1, 0.045, 8, round), {
      at: [x, y, z],
      turn: [Math.PI / 2, 0, 0],
      colour: PAINT.gold,
    });
  part.add('gloss', new CylinderGeometry(0.5, 0.75, 0.3, round), {
    at: [x, 3.78, z],
    colour: SWEET.cherry,
  });
  // The bowl is only a rim and a shine, so that nothing hides what is in it.
  for (const turn of [0, 1, 2, 3])
    part.add('gold', new TorusGeometry(1.12, 0.022, 6, round), {
      at: [x, 2.65, z],
      turn: [0, (turn * Math.PI) / 4, 0],
      colour: PAINT.gold,
    });
  // Where the gumballs come out, and a slot for a giant's penny.
  part.add('gold', rounded([0.2, 0.42, 0.62], 0.05, detail), {
    at: [x - 1.0, 0.95, z],
    colour: PAINT.brass,
  });
  part.box('matte', [0.02, 0.28, 0.4], { at: [x - 1.105, 0.95, z], colour: '#1d1216' });
  part.add('gold', new CylinderGeometry(0.24, 0.24, 0.1, 22), {
    at: [x - 1.06, 1.28, z],
    turn: [0, 0, Math.PI / 2],
    colour: PAINT.brass,
  });
  const spots = pick(detail, 26, 14, 6);
  for (let each = 0; each < spots; each++) {
    const [px, pz] = [-3.3 + spread(0, 1.6), -8.3 + (each / spots) * 4.6];
    const size = spread(0.11, 0.2);
    part.add('gloss', new SphereGeometry(size, pick(detail, 14, 8, 6), pick(detail, 10, 6, 4)), {
      at: [px, size, pz],
      colour: ALL[each % 6] as string,
    });
  }
  // Humbugs piled in the corner, and a cane at each side.
  for (const [hx, hy, hz, turn] of [
    [0.9, 0.3, -8.0, 0.4],
    [0.3, 0.3, -8.15, 1.2],
    [0.65, 0.78, -8.1, 2],
  ] as const) {
    for (let stripe = 0; stripe < 6; stripe++)
      part.add(
        'gloss',
        new SphereGeometry(0.34, 3, pick(detail, 12, 8, 5), (stripe * Math.PI) / 3, Math.PI / 3),
        {
          at: [hx, hy, hz],
          turn: [Math.PI / 2, turn, 0],
          size: [1, 1.25, 0.8],
          colour: stripe % 2 ? '#3a2018' : SWEET.cream,
        },
      );
  }
  cane(part, [1.1, 0, -4.2], 2.3, [SWEET.grape, SWEET.cream], detail, -1);
  cane(part, [-3.0, 0, -8.2], 2.6, [SWEET.cherry, SWEET.cream], detail, 1);
}

/** Drifts of pink sugar along both walls. */
function storm(part: Part, detail: Detail): void {
  const drifts: readonly Point[] = [
    [-10.05, 0.3, -1.4],
    [-10.1, 0.35, -3.1],
    [-10.05, 0.3, -5.2],
    [-9.7, 0.35, -8.1],
    [-7.9, 0.3, -8.4],
    [-6.2, 0.25, -8.4],
    [-10.1, 3.4, -2.3],
    [-10.1, 3.5, -4.9],
    [-9.8, 3.4, -7.8],
    [-7.2, 3.5, -8.4],
  ];
  // Each drift is a heap of soft lumps, some pink and some violet.
  drifts.forEach(([x, y, z], drift) => {
    const lumps = pick(detail, 6, 5, 2);
    for (let lump = 0; lump < lumps; lump++) {
      const angle = lump * 2.4 + drift;
      const size = 0.34 - lump * 0.025;
      const out = lump === 0 ? 0 : 0.36;
      part.add('cloth', clump([1, 1, 1], pick(detail, 13, 8, 6), pick(detail, 9, 6, 4), 0.09), {
        at: [x + Math.sin(angle) * out * 0.5, y + (lump % 3) * 0.16, z + Math.cos(angle) * out],
        size,
        colour: (lump + drift) % 3 ? '#ffbcdc' : '#d2c0ff',
      });
    }
  });
}

/** Three iced houses, with somebody at home in the middle one. */
function village(part: Part, detail: Detail): void {
  for (const [z, high, wide, paint] of [
    [0.35, 1.5, 1.0, SWEET.mint],
    [1.5, 2.0, 1.25, SWEET.cherry],
    [2.75, 1.6, 1.05, SWEET.sky],
  ] as const) {
    const house = new Part();
    const outline = polygon([
      [-wide / 2, 0],
      [wide / 2, 0],
      [wide / 2, high * 0.62],
      [0, high],
      [-wide / 2, high * 0.62],
    ]);
    house.add('matte', cutout(outline, 0.85, detail), { at: [0, 0, -0.85], colour: SWEET.biscuit });
    for (const side of [-1, 1]) {
      const lean = Math.atan2(high * 0.38, wide / 2);
      house.add(
        'gloss',
        soft([Math.hypot(wide / 2, high * 0.38) + 0.16, 0.12, 1.02], 0.04, detail),
        {
          at: [side * wide * 0.27, high * 0.83, -0.4],
          turn: [0, 0, -side * lean],
          colour: SWEET.cream,
        },
      );
      if (detail < 2)
        for (let sweet = 0; sweet < 5; sweet++)
          house.add('gloss', new SphereGeometry(0.06, 10, 7), {
            at: [
              side * wide * 0.5 * (0.1 + sweet * 0.22),
              high - high * 0.38 * (0.1 + sweet * 0.22) + 0.04,
              0.14,
            ],
            colour: ALL[sweet] as string,
          });
    }
    house.add('gloss', soft([wide * 0.3, high * 0.36, 0.06], 0.03, detail), {
      at: [-wide * 0.22, high * 0.18, 0.02],
      colour: paint,
    });
    if (high < 1.9)
      house.add('glow', soft([wide * 0.24, wide * 0.24, 0.04], 0.02, detail), {
        at: [wide * 0.22, high * 0.4, 0.01],
        colour: '#ffd27a',
      });
    part.join(house, { at: [-4.62, 0.03, z], turn: [0, -Math.PI / 2, 0] });
  }
  // The baker's window is a dark opening, with a shutter that is a part of its own.
  part.box('matte', [0.02, 0.62, 0.56], { at: [-4.635, 1.16, 1.72], colour: '#3a1f14' });
  for (const [z, paint] of [
    [0.95, SWEET.lemon],
    [2.15, SWEET.grape],
    [3.3, SWEET.cherry],
  ] as const)
    lolly(part, [-5.2, 0.85, z], 0.24, [paint, SWEET.cream], detail, {
      turn: -Math.PI / 2,
      stick: 0.6,
    });
  part.add('gloss', rounded([1.5, 0.12, 3.6], 0.05, detail), {
    at: [-6.65, 0.06, 1.35],
    colour: SWEET.cream,
  });
  for (let each = 0; each < pick(detail, 9, 9, 5); each++)
    gumdrop(
      part,
      [-7.4, 0.02, -0.4 + each * (3.6 / pick(detail, 8, 8, 4))],
      0.24,
      ALL[each % 6] as string,
      2,
    );
}

/** A cupcake for four, facing -Z, with icing for its rim. */
function car(detail: Detail): Part {
  const part = new Part();
  const folds = pick(detail, 26, 14, 8);
  const ripple = (u: number) => 1 + (detail === 2 ? 0 : 0.035 * Math.cos(u * folds * Math.PI * 2));
  const case_ =
    (grow: number) =>
    (u: number, v: number): Point => {
      const angle = u * Math.PI * 2;
      const back = Math.max(0, Math.cos(angle)) ** 1.4;
      const wide = (0.82 + v * 0.18) * ripple(u) + grow;
      return [
        Math.sin(angle) * wide * 0.68,
        0.12 + v * (0.46 + back * 0.42),
        Math.cos(angle) * wide * 0.92,
      ];
    };
  const across = folds * pick(detail, 4, 2, 1);
  part.add('gloss', sheet(across, pick(detail, 4, 3, 1), case_(0)), {
    colour: (x, _y, z) =>
      Math.cos((Math.atan2(x / 0.68, z / 0.92) / (Math.PI * 2)) * folds * Math.PI * 2) > 0
        ? SWEET.rose
        : '#ffd0e2',
  });
  part.add('gloss', sheet(across, 2, case_(-0.07), true), { colour: SWEET.chocolate });
  part.add('matte', new CylinderGeometry(1, 1, 0.06, pick(detail, 26, 14, 8)), {
    at: [0, 0.2, 0],
    size: [0.62, 1, 0.84],
    colour: SWEET.chocolate,
  });
  // Swirls of icing that sit on the rim.
  const rim = pick(detail, 40, 24, 12);
  const swirl = Array.from({ length: rim }, (_, index): Point => {
    const [x, y, z] = case_(-0.035)(index / rim, 1);
    return [x, y + 0.02 + (index % 2) * 0.05, z];
  });
  part.add('gloss', tube(swirl, 0.085, detail === 0 ? 1 : 2, true), { colour: SWEET.cream });
  for (let sprinkle = 0; sprinkle < pick(detail, 34, 16, 0); sprinkle++) {
    const [x, y, z] = case_(-0.035)(sprinkle / pick(detail, 34, 16, 1), 1);
    part.box('gloss', [0.022, 0.022, 0.075], {
      at: [x * 1.04, y + 0.1, z * 1.03],
      turn: [sprinkle, sprinkle * 2.1, 0],
      colour: ALL[sprinkle % 6] as string,
    });
  }
  for (const z of [-0.42, 0.36]) {
    part.add('cloth', rounded([1.0, 0.13, 0.42], 0.05, detail), {
      at: [0, 0.535, z],
      colour: SWEET.mint,
    });
    part.box('matte', [0.96, 0.3, 0.38], { at: [0, 0.34, z], colour: SWEET.chocolate });
    part.add('cloth', rounded([0.96, 0.42, 0.09], 0.04, detail), {
      at: [0, 0.78, z + 0.25],
      turn: [0.1, 0, 0],
      colour: SWEET.mint,
    });
  }
  // A cherry behind the riders, and a handrail that is a stick of rock.
  part.add('gloss', new SphereGeometry(0.17, pick(detail, 20, 12, 7), pick(detail, 14, 8, 5)), {
    at: [0, 1.13, 0.86],
    colour: SWEET.cherry,
  });
  part.add(
    'wood',
    tube(
      [
        [0, 1.26, 0.86],
        [0.03, 1.42, 0.88],
        [0.12, 1.52, 0.86],
      ],
      0.014,
      detail,
    ),
    {
      colour: '#5b7a34',
    },
  );
  for (const z of [-0.8, -0.03])
    rockStick(
      part,
      [
        [-0.5, 0.66, z],
        [-0.25, 0.8, z],
        [0.25, 0.8, z],
        [0.5, 0.66, z],
      ],
      0.03,
      [SWEET.cherry, SWEET.cream],
      detail === 0 ? 1 : 2,
      3,
    );
  return part;
}

/** One leaf of a door like a bar of chocolate. */
function door(side: 1 | -1, detail: Detail): Part {
  const part = new Part();
  part.add('gloss', soft([1.03, 2.62, 0.08], 0.02, detail), {
    at: [side * 0.52, 1.36, 0],
    colour: SWEET.chocolate,
  });
  if (detail === 2) return part;
  for (const face of [-1, 1]) {
    for (let row = 0; row < 5; row++) {
      for (const column of [0.28, 0.76]) {
        part.add('gloss', soft([0.4, 0.42, 0.05], 0.02, detail), {
          at: [side * column, 0.36 + row * 0.5, face * 0.05],
          colour: '#7a4630',
        });
      }
    }
    part.add('gloss', new SphereGeometry(0.075, 12, 9), {
      at: [side * 0.96, 1.3, face * 0.09],
      colour: SWEET.lemon,
    });
  }
  return part;
}

/** The factory: striped walls, a roof like the teeth of a saw, and sweets wherever they fit. */
function outside(detail: Detail): Part {
  const part = new Part();
  part.box('matte', [20.6, 0.1, 5.1], { at: [0, 0.03, 6.4], colour: '#e6d3c4' }, 1.2);
  darkness(part, [-10.28, 0.015, -8.68], [10.28, HIGH, FRONT - 0.04]);
  const holes = DOORS.map((x) => ({ from: [x - 1.06, 0] as const, to: [x + 1.06, 2.72] as const }));
  const cell = pick(detail, 0.9, 1.4, 3);
  part.add('matte', pierced([-10.35, 0], [10.35, HIGH], holes, cell), {
    at: [0, 0, FRONT],
    colour: SWEET.pink,
  });
  part.add('matte', pierced([-10.35, 0], [10.35, HIGH], [], cell), {
    at: [0, 0, -8.75],
    turn: [0, Math.PI, 0],
    colour: SWEET.pink,
  });
  for (const side of [-1, 1])
    part.add('matte', pierced([-6.3, 0], [6.3, HIGH], [], cell), {
      at: [side * 10.35, 0, -2.45],
      turn: [0, (side * Math.PI) / 2, 0],
      colour: SWEET.pink,
    });
  if (detail < 2) {
    const stripe = { every: 0.92, wide: 0.44, deep: 0.03, colour: SWEET.cream };
    strips(part, [-7.6, FRONT], [7.6, FRONT], [0.7, HIGH], { ...stripe });
    strips(part, [-10.35, -8.75], [10.35, -8.75], [0.7, HIGH], { ...stripe, side: -1 });
    strips(part, [10.35, -8.75], [10.35, FRONT], [0.7, HIGH], { ...stripe, side: -1 });
    strips(part, [-10.35, -8.75], [-10.35, FRONT], [0.7, HIGH], { ...stripe });
  }
  // A base of chocolate blocks.
  const base = (a: [number, number], b: [number, number]) =>
    moulding(part, a, b, 0.34, [0.68, 0.16], SWEET.chocolate);
  base([-7.7, FRONT], [7.7, FRONT]);
  base([-10.4, -8.78], [10.4, -8.78]);
  for (const side of [-1, 1]) base([side * 10.38, -8.78], [side * 10.38, FRONT]);

  // Each tooth of the roof leans to the right, with a window in its upright side.
  const teeth = 4;
  const wide = 20.9 / teeth;
  for (let tooth = 0; tooth < teeth; tooth++) {
    const [x0, x1] = [-10.45 + tooth * wide, -10.45 + (tooth + 1) * wide];
    const top = HIGH + 2.0;
    // The slope, laid in fondant slabs of two colours.
    const slabs = pick(detail, 6, 4, 1);
    for (let slab = 0; slab < slabs; slab++) {
      const [u0, u1] = [slab / slabs, (slab + 1) / slabs];
      const [ax, bx] = [x0 + (x1 - x0) * u0, x0 + (x1 - x0) * u1];
      const [ay, by] = [top + (HIGH - top) * u0, top + (HIGH - top) * u1];
      part.add('gloss', soft([Math.hypot(bx - ax, by - ay) + 0.08, 0.16, 12.95], 0.05, detail), {
        at: [(ax + bx) / 2, (ay + by) / 2 + 0.02 + (slab % 2) * 0.025, -2.45],
        turn: [0, 0, Math.atan2(by - ay, bx - ax)],
        colour: (slab + tooth) % 2 ? SWEET.rose : '#f7a8c6',
      });
    }
    for (const z of [FRONT, -8.75]) {
      const end = polygon([
        [x0, HIGH - 0.02],
        [x1, HIGH - 0.02],
        [x0, top],
      ]);
      part.add('matte', cutout(end, 0.08, detail), {
        at: [0, 0, z - (z > 0 ? 0.08 : 0)],
        colour: SWEET.cream,
      });
    }
    part.add('matte', pierced([-6.3, 0], [6.3, 2.0], [], 2), {
      at: [x0, HIGH, -2.45],
      turn: [0, -Math.PI / 2, 0],
      colour: SWEET.cream,
    });
    for (const z of [-7, -4.7, -2.4, -0.1, 2.2])
      windowOn(
        part,
        [x0 - 0.01, HIGH + 0.42, z],
        [1.7, 1.2],
        { frame: SWEET.rose, panes: [3, 2], glass: '#ffdf9a' },
        detail === 0 ? 1 : 2,
        -Math.PI / 2,
      );
    // Icing along the front of each slope, and a sweet on every peak.
    const long = Math.hypot(wide, 2.0);
    const trim = new Part();
    icing(trim, [0, 0, 0], long - 0.25, 0.5, SWEET.cream, detail);
    part.join(trim, {
      at: [(x0 + x1) / 2, (HIGH + top) / 2 + 0.08, FRONT + 0.03],
      turn: [0, 0, Math.atan2(HIGH - top, wide)],
    });
    gumdrop(part, [x0 + 0.15, top + 0.04, FRONT - 0.4], 0.85, ALL[tooth] as string, detail);
  }
  icing(part, [0, HIGH + 0.02, FRONT + 0.05], 20.6, 0.75, SWEET.cream, detail);
  for (const side of [-1, 1])
    icing(
      part,
      [side * 10.4, HIGH + 0.02, -2.45],
      12.5,
      0.75,
      SWEET.cream,
      detail === 0 ? 1 : 2,
      (side * Math.PI) / 2,
    );
  icing(part, [0, HIGH + 0.02, -8.8], 20.6, 0.75, SWEET.cream, detail === 0 ? 1 : 2, Math.PI);

  // Two chimneys of rock, with candy floss for smoke.
  for (const [x, z, high] of [
    [-6.6, -5.6, 5.2],
    [4.1, -5.2, 4.6],
  ] as const) {
    rockStick(
      part,
      [
        [x, HIGH, z],
        [x, HIGH + high * 0.35, z],
        [x, HIGH + high * 0.7, z],
        [x, HIGH + high, z],
      ],
      0.55,
      [SWEET.cherry, SWEET.cream],
      detail,
      1.6,
    );
    part.add(
      'gloss',
      new TorusGeometry(0.58, 0.13, pick(detail, 10, 6, 4), pick(detail, 26, 14, 8)),
      {
        at: [x, HIGH + high, z],
        turn: [Math.PI / 2, 0, 0],
        colour: SWEET.cream,
      },
    );
    for (let puff = 0; puff < pick(detail, 6, 5, 3); puff++) {
      const size = 0.42 + puff * 0.09;
      part.add('cloth', clump([1, 1, 1], pick(detail, 16, 10, 7), pick(detail, 11, 7, 5), 0.14), {
        at: [x + puff * 0.26, HIGH + high + 0.15 + puff * 0.34, z + 0.2 * Math.sin(puff * 2)],
        size,
        colour: puff % 2 ? '#ffc4e0' : '#ffe0ee',
      });
    }
  }

  // The name, over the middle of the platform, with a lolly at each end.
  board(
    part,
    [0, 3.35, FRONT + 0.3],
    [8.2, 1.35],
    SWEET.chocolate,
    detail,
    lettering(
      'CANDY WORKS',
      {
        high: 0.86,
        stroke: 0.19,
        deep: 0.12,
        material: 'gloss',
        colour: (index) => ALL[index % 6] as string,
      },
      detail,
    ),
  );
  for (let each = 0; each < 15; each++)
    for (const y of [2.62, 4.08])
      bulb(part, [-4.05 + each * (8.1 / 14), y, FRONT + 0.42], 0.06, detail);
  for (const x of [-5.1, 5.1])
    lolly(
      part,
      [x, 3.3, FRONT + 0.35],
      0.78,
      x < 0 ? [SWEET.cherry, SWEET.cream] : [SWEET.sky, SWEET.cream],
      detail,
      { stick: 2.0 },
    );
  for (const x of [-2.2, 0, 2.2])
    windowOn(
      part,
      [x, 0.98, FRONT + 0.04],
      [1.2, 1.25],
      { frame: SWEET.cream, panes: [2, 2], glass: '#ffd98a' },
      detail,
    );

  for (const x of DOORS) {
    // Canes lean together over each doorway, and its frame is wafer.
    for (const side of [-1, 1]) {
      part.add('matte', soft([0.24, 2.9, 0.3], 0.04, detail), {
        at: [x + side * 1.18, 1.45, FRONT + 0.1],
        colour: SWEET.biscuit,
      });
      cane(
        part,
        [x + side * 1.4, 0.05, FRONT + 0.42],
        3.9,
        [SWEET.cherry, SWEET.cream],
        detail,
        side > 0 ? -1 : 1,
      );
    }
    part.add('matte', soft([2.6, 0.3, 0.3], 0.04, detail), {
      at: [x, 2.88, FRONT + 0.1],
      colour: SWEET.biscuit,
    });
    gumdrop(part, [x, 3.02, FRONT + 0.16], 0.55, SWEET.lemon, detail);
  }

  outsideRails(part, motion, 3.6, detail, TRACK);
  station(
    part,
    {
      ways: WAYS,
      long: 10.4,
      from: 6.42,
      to: 7.85,
      front: 8.75,
      top: 0.3,
      planking: '#d9a06a',
      skirt: SWEET.chocolate,
    },
    detail,
  );
  const fence = { colour: SWEET.cream, thick: 0.05, material: 'gloss' as const };
  logFence(part, frontRuns(5.2, 7.8, WAYS), { ...fence, high: 1.25 }, detail);
  logFence(
    part,
    [
      ...frontRuns(10.3, 8.75, WAYS),
      [
        [10.3, 8.75],
        [10.3, 4],
      ],
      [
        [-10.3, 8.75],
        [-10.3, 4],
      ],
    ],
    fence,
    detail,
  );
  // A garden of sweets on each side of the platform.
  for (const side of [-1, 1]) {
    part.box('matte', [4.3, 0.14, 1.5], { at: [side * 7.95, 0.1, 7.75], colour: '#8fcf7a' }, 0.8);
    lolly(part, [side * 9.5, 2.55, 7.8], 0.72, [SWEET.lemon, SWEET.orange], detail, {
      stick: 1.8,
      turn: side * 0.2,
    });
    lolly(part, [side * 7.9, 1.9, 7.9], 0.52, [SWEET.grape, SWEET.cream], detail, {
      stick: 1.3,
      turn: -side * 0.2,
    });
    lolly(part, [side * 6.4, 1.6, 7.7], 0.42, [SWEET.cherry, SWEET.cream], detail, { stick: 1.1 });
    for (let each = 0; each < 7; each++)
      gumdrop(
        part,
        [side * (6 + each * 0.62), 0.15, 8.35 - (each % 2) * 0.55],
        0.42 + (each % 3) * 0.08,
        ALL[(each + (side > 0 ? 2 : 0)) % 6] as string,
        detail,
      );
    const biscuit = new Part();
    gingerbread(biscuit, side > 0 ? SWEET.sky : SWEET.cherry, detail);
    part.join(biscuit, { at: [side * 8.75, 0.16, 7.35], size: 1.35, turn: [0, -side * 0.25, 0] });
    cane(part, [side * 5.2, 0, 7.85], 2.5, [SWEET.mint, SWEET.cream], detail, side > 0 ? 1 : -1);
  }
  return part;
}

function build(detail: Detail): Parts {
  const small: Detail = detail === 0 ? 1 : 2;
  const make = (paint: (part: Part) => void): Part => {
    const part = new Part();
    paint(part);
    return part;
  };
  const jelly = (colour: string, size: number) =>
    make((part) =>
      part.join(
        make((bare) => bear(bare, colour, detail)),
        { size },
      ),
    );
  return {
    static: outside(detail),
    inside: inside(detail),
    car: car(detail),
    'door-left': door(1, detail),
    'door-right': door(-1, detail),
    'inside-paddle': lit(
      make((part) => {
        bar(part, 'metal', [0, 0, 0], [0, 1.1, 0], 0.05, '#e9e2f0', detail);
        for (const turn of [0, Math.PI / 2])
          part.add('wood', soft([1.9, 0.26, 0.07], 0.02, detail), {
            at: [0, 0.03, 0],
            turn: [0, turn, 0],
            colour: SWEET.biscuit,
          });
      }),
      [5.2, 1.5, 1.5],
    ),
    'inside-toffee-bubble': lit(
      make((part) =>
        part.add(
          'gloss',
          new SphereGeometry(0.13, pick(detail, 16, 9, 6), pick(detail, 11, 7, 4)),
          { colour: '#f2b04a' },
        ),
      ),
      [5.2, 1.6, 1.5],
    ),
    'inside-boiler-bear': lit(
      make((part) => {
        part.join(jelly(SWEET.mint, 0.92));
        // A cook's hat, and a spoon as long as its arm.
        part.add('cloth', new CylinderGeometry(0.17, 0.15, 0.2, pick(detail, 18, 10, 6)), {
          at: [0, 0.97, 0],
          colour: SWEET.cream,
        });
        part.add('cloth', clump([0.22, 0.13, 0.22], pick(detail, 16, 10, 6), 8, 0.08), {
          at: [0, 1.12, 0],
          colour: SWEET.cream,
        });
        bar(part, 'wood', [0.17, 0.1, 0.27], [0.17, 0.85, 0.3], 0.022, SWEET.biscuit, detail);
      }),
      [3.55, 1.2, 2.4],
    ),
    'inside-gauge': lit(
      make((part) =>
        part.box('matte', [0.03, 0.24, 0.015], { at: [0, 0.09, 0.02], colour: SWEET.cherry }),
      ),
      [3.0, 2.2, 0.4],
    ),
    // The whole row moves one place along, then starts again where the one behind it was.
    'inside-belt-pops': lit(
      make((part) => {
        for (let pop = 0; pop < 6; pop++) {
          const x = 9.3 - pop * 1.2;
          lolly(part, [x, 1.5, -6.4], 0.3, [SWEET.cherry, SWEET.cream], detail, { stick: 0.12 });
        }
      }),
      [0, 0, 0],
    ),
    'inside-stamp': lit(
      make((part) => {
        bar(part, 'metal', [0, 0, 0], [0, 0.95, 0], 0.07, '#e9e2f0', detail);
        part.add('gloss', new CylinderGeometry(0.36, 0.36, 0.14, pick(detail, 24, 14, 8)), {
          at: [0, 0.02, 0],
          colour: SWEET.lemon,
        });
        part.add('gold', new TorusGeometry(0.36, 0.03, 6, pick(detail, 24, 14, 8)), {
          at: [0, 0.02, 0],
          turn: [Math.PI / 2, 0, 0],
          colour: PAINT.gold,
        });
      }),
      [5.5, 2.2, -6.4],
    ),
    'inside-cog': lit(
      make((part) => {
        part.add('gold', cog(0.75, 14, 0.12, detail), { colour: PAINT.brass });
        part.add('gloss', new CylinderGeometry(0.5, 0.5, 0.04, pick(detail, 24, 14, 8)), {
          at: [0, 0, 0.13],
          turn: [Math.PI / 2, 0, 0],
          colour: SWEET.rose,
        });
        for (let hole = 0; hole < 5; hole++) {
          const angle = (hole / 5) * Math.PI * 2;
          part.add('gloss', new CylinderGeometry(0.11, 0.11, 0.03, pick(detail, 14, 8, 5)), {
            at: [Math.sin(angle) * 0.3, Math.cos(angle) * 0.3, 0.145],
            turn: [Math.PI / 2, 0, 0],
            colour: SWEET.cream,
          });
        }
      }),
      [6, 2.7, -8.2],
    ),
    'inside-packer': lit(
      make((part) =>
        character(
          part,
          {
            skin: '#c98d62',
            coat: SWEET.rose,
            trim: SWEET.cream,
            legs: SWEET.cream,
            boots: SWEET.chocolate,
            hair: '#3a2018',
            hat: 'scarf',
            hatColour: SWEET.cream,
          },
          [
            [-0.26, 1.08, 0.42],
            [0.26, 1.16, 0.4],
          ],
          detail,
        ),
      ),
      [3, 0, -7.4],
    ),
    'inside-boat': lit(
      make((part) => {
        const hull = smooth([
          [0, 0.62],
          [0.3, 0.3],
          [0.34, -0.2],
          [0.22, -0.5],
          [-0.22, -0.5],
          [-0.34, -0.2],
          [-0.3, 0.3],
        ]);
        part.add('matte', cutout(hull, 0.2, detail).rotateX(Math.PI / 2), {
          at: [0, 0.2, 0],
          colour: SWEET.biscuit,
        });
        part.join(jelly(SWEET.cherry, 0.72), { at: [0, 0.14, -0.05] });
        bar(part, 'wood', [0.05, 0.2, -0.38], [0.05, 1.15, -0.38], 0.02, SWEET.cream, detail);
        part.add(
          'cloth',
          sheet(6, 3, (u, v) => [
            0.05 + u * 0.5,
            1.12 - v * 0.34 - u * 0.05,
            -0.38 + 0.05 * Math.sin(u * 5),
          ]),
          { colour: SWEET.sky },
        );
        part.add(
          'cloth',
          sheet(
            6,
            3,
            (u, v) => [0.05 + u * 0.5, 1.12 - v * 0.34 - u * 0.05, -0.38 + 0.05 * Math.sin(u * 5)],
            true,
          ),
          { colour: SWEET.sky },
        );
      }),
      [-0.6, 0.3, 1.3],
    ),
    'inside-diver': lit(jelly(SWEET.lemon, 0.62), [1, 1.2, 1.7]),
    'inside-swimmer': lit(
      make((part) => {
        part.join(jelly(SWEET.orange, 0.66), { at: [0, -0.2, 0] });
        part.add(
          'gloss',
          new TorusGeometry(0.24, 0.08, pick(detail, 10, 6, 4), pick(detail, 24, 14, 8)),
          {
            at: [0, 0.18, 0],
            turn: [Math.PI / 2, 0, 0],
            colour: (x, _y, z) =>
              Math.floor(((Math.atan2(x, z) + Math.PI) / Math.PI) * 4) % 2
                ? SWEET.cream
                : SWEET.sky,
          },
        );
      }),
      [-2.2, 0.2, 0.6],
    ),
    'inside-choc-drop': lit(
      make((part) =>
        part.add('gloss', new SphereGeometry(0.07, 10, 7), {
          size: [1, 1.5, 1],
          colour: '#7a4630',
        }),
      ),
      [-0.6, 1.4, 2.7],
    ),
    'inside-handle': lit(
      make((part) => {
        part.add('gold', soft([0.62, 0.1, 0.07], 0.03, detail), { colour: PAINT.gold });
        part.add('gloss', new SphereGeometry(0.075, 12, 9), {
          at: [0.29, 0, 0.07],
          colour: SWEET.lemon,
        });
      }),
      [-1.6, 1.28, -6.1],
    ),
    'inside-tumble': lit(
      make((part) => {
        const count = pick(detail, 96, 64, 26);
        for (let each = 0; each < count; each++) {
          // Spread evenly over a ball, and a few more inside to fill the gaps.
          const y = 1 - (2 * (each + 0.5)) / count;
          const angle = each * 2.39996;
          const out = (each % 4 === 3 ? 0.68 : 0.92) * Math.sqrt(1 - y * y);
          part.add(
            'gloss',
            new SphereGeometry(
              detail === 2 ? 0.24 : 0.172,
              pick(detail, 9, 7, 5),
              pick(detail, 7, 5, 4),
            ),
            {
              at: [Math.sin(angle) * out, y * 0.92, Math.cos(angle) * out],
              colour: ALL[each % 6] as string,
            },
          );
        }
      }),
      [-0.5, 2.65, -6.1],
    ),
    'inside-gumball': lit(
      make((part) =>
        part.add(
          'gloss',
          new SphereGeometry(0.16, pick(detail, 16, 10, 6), pick(detail, 12, 7, 5)),
          { colour: SWEET.sky },
        ),
      ),
      [-2, 0.5, -6.1],
    ),
    'inside-floss': lit(
      make((part) => {
        // Three arms of floss that wind out from the middle, over the heads of the riders.
        for (let arm = 0; arm < 3; arm++) {
          const path = Array.from({ length: 9 }, (_, index): Point => {
            const angle = (arm / 3) * Math.PI * 2 + index * 0.42;
            return [
              Math.sin(angle) * index * 0.17,
              0.12 * Math.sin(index),
              Math.cos(angle) * index * 0.17,
            ];
          });
          part.add('cloth', tube(path, 0.2, detail), { colour: arm === 1 ? '#c9b4ff' : '#ffb4d8' });
        }
        for (let puff = 0; puff < pick(detail, 16, 11, 6); puff++) {
          const angle = puff * 2.4;
          const out = 0.35 + (puff % 5) * 0.24;
          part.add(
            'cloth',
            clump([0.3, 0.2, 0.3], pick(detail, 12, 8, 6), pick(detail, 8, 6, 4), 0.16),
            {
              at: [Math.sin(angle) * out, 0.14 + 0.1 * (puff % 3), Math.cos(angle) * out],
              colour: puff % 3 ? '#ffc4e0' : '#d9c4ff',
            },
          );
        }
      }),
      [-8.8, 2.75, -3.9],
    ),
    'inside-floss-cloud': lit(
      make((part) => {
        for (let puff = 0; puff < 5; puff++)
          part.add(
            'cloth',
            clump([0.24, 0.2, 0.24], pick(detail, 14, 9, 6), pick(detail, 9, 6, 4), 0.14),
            {
              at: [Math.sin(puff * 1.3) * 0.16, (puff % 2) * 0.14, Math.cos(puff * 1.3) * 0.16],
              colour: puff % 2 ? '#ffd4ea' : '#ffb4d8',
            },
          );
      }),
      [-9.8, 1.8, -3.5],
    ),
    'inside-gingerbread': lit(
      make((part) =>
        part.join(
          make((bare) => gingerbread(bare, SWEET.cherry, detail)),
          { size: 0.95 },
        ),
      ),
      [-6.6, 0.2, 1.3],
    ),
    'inside-shutter': lit(
      make((part) => {
        part.add('gloss', soft([0.6, 0.66, 0.05], 0.02, small), {
          at: [0.3, 0, 0],
          colour: SWEET.mint,
        });
        part.add('gloss', new SphereGeometry(0.05, 10, 7), {
          at: [0.52, 0, 0.04],
          colour: SWEET.cherry,
        });
      }),
      [-4.7, 1.16, 1.42],
    ),
    'inside-baker': lit(jelly(SWEET.grape, 0.55), [-4.75, 1, 1.72]),
  };
}

export default { build, shading: 0.55 } satisfies ModelSource;
