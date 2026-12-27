import { ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { cutout, polygon, soft } from '../kit/buildings.ts';
import { PAINT, bar, lathe, sheet, tube } from '../kit/fairground.ts';
import {
  TURN,
  around,
  booth,
  bulbRing,
  bush,
  chair,
  hoopAt,
  put,
  round,
  shadedApart,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { inlay, platform, puffs, rivets } from '../kit/spinners.ts';

/** As in the Ride's definition: the walkway round the bowl, and how high it rests. */
const FLOOR = 0.9;
const PIT = 5.15;

const TIN = '#a9b8c1';
const STORM = '#5d7383';
const NAVY = '#2a3b4f';
const BOLT = '#ffd23c';
const GRASS = '#7fa65a';

/** The inside of the bowl, from its hole out to its lip, measured from its own middle. */
const BOWL: readonly (readonly [number, number])[] = [
  [1.75, -0.5],
  [2.3, -0.52],
  [3.1, -0.46],
  [3.8, -0.28],
  [4.35, -0.02],
  [4.75, 0.34],
  [4.92, 0.62],
];
const bowlAt = (share: number): readonly [number, number] => {
  const place = share * (BOWL.length - 1);
  const index = Math.min(BOWL.length - 2, Math.floor(place));
  const [a, b] = [BOWL[index], BOWL[index + 1]] as [
    readonly [number, number],
    readonly [number, number],
  ];
  const part = place - index;
  return [a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part];
};

/** The ball under the bowl, and how far below its middle the collar holds it. */
const BALL = 2.5;
const COLLAR = 1.3;

const bolt = (detail: Detail, thick = 0.08) =>
  cutout(
    polygon([
      [0.1, 1],
      [-0.34, 0.36],
      [-0.06, 0.36],
      [-0.22, -0.16],
      [0.36, 0.52],
      [0.06, 0.52],
      [0.34, 1],
    ]),
    thick,
    detail,
    1,
  );

function base(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      width: 5,
      depth: 5,
      door: 3,
      paving: GRASS,
      edge: '#d8cfb8',
      radius: 6.5,
      top: FLOOR,
      side: '#8a5a38',
      floor: '#b98a5c',
      material: 'wood',
      inner: PIT,
      trim: TIN,
    },
    detail,
  );
  const sides = pick(detail, 72, 36, 18);
  part.add(
    'matte',
    sheet(sides, 1, (u, v) => round(u * TURN, PIT, 0.1 + v * (FLOOR - 0.1)), true),
    { colour: NAVY },
  );
  part.add('matte', new CylinderGeometry(PIT, PIT, 0.06, sides), {
    at: [0, 0.1, 0],
    colour: '#33485c',
  });
  hoopAt(part, 'metal', 2.62, 0.09, 0.13, TIN, detail);
  inlay(part, 'metal', { inner: PIT, outer: PIT + 0.14, y: FLOOR + 0.006, colour: TIN }, detail);
  if (detail < 2) {
    // Joints between the boards, and a rail where nobody gets on.
    around(detail === 0 ? 72 : 36, (angle) => {
      bar(
        part,
        'wood',
        round(angle, PIT + 0.15, FLOOR - 0.006),
        round(angle, 6.42, FLOOR - 0.006),
        0.013,
        '#6f4a2c',
        2,
      );
    });
    const from = 0.86;
    const posts = pick(detail, 24, 12, 0);
    for (let post = 0; post <= posts; post++) {
      const at = round(from + (post / posts) * (TURN - from * 2), 6.34, FLOOR);
      part.add('wood', soft([0.14, 0.92, 0.06], 0.02, detail), {
        at: [at[0], FLOOR + 0.46, at[2]],
        turn: [0, from + (post / posts) * (TURN - from * 2), (post % 5) * 0.035 - 0.07],
        colour: '#f3ead6',
      });
    }
    for (const y of [0.32, 0.7]) {
      part.add(
        'wood',
        tube(
          Array.from({ length: 30 }, (_, index) =>
            round(from + (index / 29) * (TURN - from * 2), 6.3, FLOOR + y),
          ),
          0.035,
          2,
        ),
        { colour: '#f3ead6' },
      );
    }
  }
  // Where the shed used to be: its floor, its tools and a surprised row of cabbages.
  part.add('matte', soft([1.7, 0.1, 1.3], 0.02, detail), {
    at: [-6.1, 0.12, -6.2],
    turn: [0, 0.5, 0],
    colour: '#b7ad9a',
  });
  if (detail < 2) {
    const spade = new Part();
    bar(spade, 'wood', [0, 0.35, 0], [0, 1.35, 0], 0.03, PAINT.oak, detail);
    bar(spade, 'wood', [-0.12, 1.36, 0], [0.12, 1.36, 0], 0.03, PAINT.oak, detail);
    spade.add('metal', soft([0.26, 0.38, 0.04], 0.015, detail), {
      at: [0, 0.2, 0],
      colour: PAINT.steel,
    });
    part.join(spade, { at: [-6.3, 0.12, -6.1], turn: [0.08, 0.4, 0.1] });
    part.add(
      'gloss',
      lathe(
        [
          [0, 0],
          [0.18, 0],
          [0.25, 0.42],
          [0.22, 0.42],
          [0.16, 0.05],
          [0, 0.05],
        ],
        18,
      ),
      {
        at: [-5.6, 0.17, -6.35],
        colour: '#c8433a',
      },
    );
  }
  const cabbage = (x: number, z: number, size: number) => {
    part.add(
      'leaf',
      new SphereGeometry(size * 0.7, pick(detail, 12, 8, 5), pick(detail, 8, 6, 4)),
      {
        at: [x, 0.08 + size * 0.5, z],
        colour: '#a6cf7a',
      },
    );
    if (detail === 2) return;
    around(7, (angle, index) => {
      part.add('leaf', new SphereGeometry(size * 0.62, 9, 6), {
        at: [
          x + Math.sin(angle) * size * 0.55,
          0.08 + size * 0.42,
          z + Math.cos(angle) * size * 0.55,
        ],
        size: [0.8, 0.95, 0.24],
        turn: [0.7, angle, 0],
        colour: index % 2 ? '#7db35c' : '#8cc06a',
      });
    });
  };
  for (const [x, z] of [
    [5.4, -6.6],
    [6.1, -6.45],
    [6.75, -6.1],
    [6.7, -5.35],
    [6.0, -5.75],
  ] as const) {
    cabbage(x, z, 0.36);
  }
  // A weather station, with cups that catch the wind.
  const mast: Point = [6.55, 0.08, 6.0];
  bar(part, 'metal', mast, [mast[0], 3.1, mast[2]], 0.055, '#f3ead6', detail);
  part.add('gloss', soft([0.62, 0.62, 0.62], 0.05, detail), {
    at: [mast[0], 1.55, mast[2]],
    colour: '#fbf6ea',
  });
  if (detail < 2) {
    for (let slat = 0; slat < 5; slat++) {
      part.add('gloss', soft([0.68, 0.04, 0.68], 0.01, detail), {
        at: [mast[0], 1.32 + slat * 0.115, mast[2]],
        colour: '#d9d4c6',
      });
    }
  }
  around(3, (angle) => {
    const at: Point = [mast[0] + Math.sin(angle) * 0.42, 3.05, mast[2] + Math.cos(angle) * 0.42];
    bar(part, 'metal', [mast[0], 3.05, mast[2]], at, 0.022, PAINT.steel, 2);
    part.add('gloss', new SphereGeometry(0.15, pick(detail, 12, 8, 5), 6, 0, Math.PI), {
      at,
      turn: [0, angle + Math.PI / 2, 0],
      colour: '#c8433a',
    });
  });
  put(
    part,
    booth({ wall: STORM, roof: NAVY, trim: '#f3ead6' }, detail),
    [-6.4, 0.02, 6.25],
    0.7,
    0.72,
  );
  bush(part, [-6.75, 0.05, -4.5], 0.68, '#5c8f45', detail, BOLT);
  bush(part, [6.8, 0.05, 4.3], 0.6, '#5c8f45', detail, '#f3ead6');
  return part;
}

/** How wide the twister is at any height, and how far its middle wanders. */
const wide = (y: number) => 0.42 + 0.2 * Math.max(0, y - 1) ** 1.12;
const wander = (y: number): readonly [number, number] => [
  0.22 * Math.sin(y * 0.8) * Math.min(1, y / 4),
  0.2 * Math.cos(y * 0.95 + 1) * Math.min(1, y / 4),
];
const TALL = 9.2;

/** Something that the wind has picked up. It hangs on the side of the twister. */
const caught = (
  part: Part,
  own: Part,
  angle: number,
  y: number,
  out: number,
  turn: Point,
  size = 1,
) => {
  const [dx, dz] = wander(y);
  const [x, , z] = round(angle, wide(y) + out, 0);
  part.join(own, { at: [x + dx, y, z + dz], turn, size });
};

function shed(detail: Detail): Part {
  const own = new Part();
  const boards = pick(detail, 9, 5, 1);
  for (let index = 0; index < boards; index++) {
    own.box(
      'wood',
      [1.3 / boards - 0.01, 1.15, 1.0],
      {
        at: [((index + 0.5) / boards - 0.5) * 1.3, 0, 0],
        colour: '#a8713f',
        vary: 0.12,
      },
      2,
    );
  }
  own.add(
    'wood',
    cutout(
      polygon([
        [-0.65, 0],
        [0.65, 0],
        [0, 0.52],
      ]),
      0.98,
      detail,
      1,
    ),
    {
      at: [0, 0.57, -0.49],
      colour: '#a8713f',
    },
  );
  for (const side of [-1, 1]) {
    own.add('wood', soft([0.95, 0.07, 1.24], 0.02, detail), {
      at: [side * 0.38, 0.86, 0],
      turn: [0, 0, -side * 0.675],
      colour: '#4f6b52',
    });
  }
  own.add('wood', soft([0.5, 0.86, 0.05], 0.02, detail), {
    at: [-0.22, -0.12, 0.51],
    colour: '#c8433a',
  });
  own.add('bulb', soft([0.32, 0.32, 0.05], 0.02, detail), {
    at: [0.38, 0.12, 0.51],
    colour: '#ffe1a0',
  });
  if (detail < 2) {
    own.add('gold', new SphereGeometry(0.035, 8, 6), {
      at: [-0.04, -0.12, 0.56],
      colour: PAINT.gold,
    });
    own.box('gloss', [0.03, 0.34, 0.07], { at: [0.38, 0.12, 0.51], colour: '#f3ead6' }, 9);
    own.box('gloss', [0.34, 0.03, 0.07], { at: [0.38, 0.12, 0.51], colour: '#f3ead6' }, 9);
  }
  return own;
}

function umbrella(detail: Detail): Part {
  const own = new Part();
  const ribs = 8;
  for (let index = 0; index < ribs; index++) {
    own.add(
      'cloth',
      sheet(pick(detail, 4, 2, 1), pick(detail, 5, 3, 2), (u, v) => {
        const sag = 1 - 0.09 * Math.sin(u * Math.PI);
        return round(
          ((index + u) / ribs) * TURN,
          0.72 * Math.sin(v * 1.35) * (v > 0.9 ? sag : 1),
          0.36 * Math.cos(v * 1.4),
        );
      }),
      { colour: index % 2 ? '#fbf6ea' : '#d8433a' },
    );
  }
  bar(own, 'wood', [0, 0.42, 0], [0, -0.75, 0], 0.025, PAINT.oak, detail);
  own.add('wood', new TorusGeometry(0.09, 0.028, 6, pick(detail, 12, 8, 5), Math.PI), {
    at: [0.09, -0.75, 0],
    turn: [0, 0, Math.PI],
    colour: PAINT.oak,
  });
  return own;
}

function bicycle(detail: Detail): Part {
  const own = new Part();
  for (const x of [-0.5, 0.5]) {
    own.add(
      'matte',
      new TorusGeometry(0.33, 0.035, pick(detail, 7, 5, 3), pick(detail, 28, 14, 8)),
      {
        at: [x, 0, 0],
        colour: '#23262b',
      },
    );
    if (detail < 2) {
      for (let spoke = 0; spoke < 5; spoke++) {
        own.box(
          'metal',
          [0.64, 0.012, 0.012],
          { at: [x, 0, 0], turn: [0, 0, (spoke / 5) * Math.PI], colour: TIN },
          9,
        );
      }
    }
  }
  const tubes: [Point, Point][] = [
    [
      [-0.5, 0, 0],
      [-0.12, 0.02, 0],
    ],
    [
      [-0.5, 0, 0],
      [-0.2, 0.42, 0],
    ],
    [
      [-0.12, 0.02, 0],
      [-0.22, 0.52, 0],
    ],
    [
      [-0.12, 0.02, 0],
      [0.34, 0.42, 0],
    ],
    [
      [-0.2, 0.42, 0],
      [0.34, 0.44, 0],
    ],
    [
      [0.5, 0, 0],
      [0.3, 0.62, 0],
    ],
  ];
  for (const [from, to] of tubes)
    bar(own, 'gloss', from, to, 0.028, '#2f8a8a', detail === 0 ? 1 : 2);
  own.add('matte', soft([0.26, 0.06, 0.13], 0.02, detail), {
    at: [-0.23, 0.55, 0],
    colour: '#5b3a23',
  });
  bar(own, 'metal', [0.3, 0.62, -0.2], [0.3, 0.62, 0.2], 0.022, TIN, detail);
  return own;
}

/** The twister, which goes round the other way from the bowl. */
function twister(detail: Detail): Part {
  const part = new Part();
  const across = pick(detail, 48, 26, 12);
  const up = pick(detail, 72, 34, 12);
  const streak = (x: number, y: number, z: number) => {
    const [dx, dz] = wander(y);
    const wave = Math.sin(Math.atan2(x - dx, z - dz) * 2 - y * 4.2);
    return wave > 0.55 ? '#e8eff2' : wave > -0.1 ? '#a7b8c2' : wave > -0.7 ? '#7f95a3' : STORM;
  };
  part.add(
    'matte',
    sheet(
      across,
      up,
      (u, v) => {
        const y = 0.16 + v ** 0.9 * (TALL - 0.16);
        const [dx, dz] = wander(y);
        const angle = u * TURN;
        const ridge =
          1 + 0.1 * Math.sin(angle * 2 - y * 4.2 + 0.4) + 0.03 * Math.sin(angle * 5 + y * 7);
        const [x, , z] = round(angle, wide(y) * ridge, 0);
        return [x + dx, y, z + dz];
      },
      true,
    ),
    { colour: streak },
  );
  // Loose scarves of wind that wrap round it.
  for (let scarf = 0; scarf < pick(detail, 5, 4, 0); scarf++) {
    const start = 1.6 + scarf * 1.35;
    part.add(
      'cloth',
      sheet(pick(detail, 40, 20, 0), 2, (u, v) => {
        const y = start + u * 1.1 + (v - 0.5) * 0.34 * Math.sin(u * Math.PI);
        const [dx, dz] = wander(y);
        const [x, , z] = round(
          scarf * 2.2 - u * TURN * 0.8,
          wide(y) * 1.2 + 0.05 + 0.12 * Math.sin(u * Math.PI),
          0,
        );
        return [x + dx, y, z + dz];
      }),
      { colour: scarf % 2 ? '#d3dfe5' : '#f3f7f8' },
    );
  }
  // The storm cloud that it hangs from.
  const [cx, cz] = wander(TALL);
  const list = Array.from(
    { length: pick(detail, 20, 14, 8) },
    (_, index, all = pick(detail, 20, 14, 8)) => {
      const angle = (index / all) * TURN;
      const out = 1.55 + 0.5 * Math.sin(index * 3.1);
      const [x, , z] = round(angle, out, 0);
      return [x, 0.12 * Math.sin(index * 2.2), z, 0.78 + 0.2 * Math.sin(index * 1.7)] as const;
    },
  );
  puffs(
    part,
    [cx, TALL + 0.1, cz],
    [...list, [0, 0.55, 0, 1.45], [0.8, 0.75, 0.3, 0.9], [-0.7, 0.7, -0.4, 0.95]],
    (_, y) => (y < TALL + 0.1 ? STORM : y < TALL + 0.75 ? '#8b9ca8' : '#c3ced5'),
    detail,
  );
  around(5, (angle, index) => {
    const [x, , z] = round(angle + 0.3, 2.25, 0);
    part.add('bulb', bolt(detail), {
      at: [cx + x, TALL - 1.25 - (index % 2) * 0.25, cz + z],
      turn: [0, angle + 0.3, 0],
      size: [0.95, 1.15, 1],
      colour: BOLT,
    });
  });
  caught(part, shed(detail), 0.5, 6.3, 0.72, [0.25, 0.7, -0.35], 1.05);
  caught(part, umbrella(detail), 2.7, 5.2, 0.62, [0.5, 0, 0.6], 1.05);
  caught(part, bicycle(detail), 4.4, 6.9, 0.42, [0.2, 4.4, 0.5], 1.15);
  if (detail < 2) {
    // A flower pot, a boot and a few loose planks.
    const pot = new Part();
    pot.add(
      'matte',
      lathe(
        [
          [0, 0],
          [0.16, 0],
          [0.22, 0.3],
          [0.26, 0.3],
          [0.26, 0.38],
          [0, 0.36],
        ],
        16,
      ),
      { colour: '#c56f45' },
    );
    pot.add('gloss', new SphereGeometry(0.13, 12, 8), { at: [0, 0.62, 0], colour: '#f2b632' });
    bar(pot, 'leaf', [0, 0.34, 0], [0, 0.6, 0], 0.02, '#5b9a43', 2);
    caught(part, pot, 5.7, 4.6, 0.32, [0.4, 0, -0.7]);
    for (const [angle, y] of [
      [1.6, 4.5],
      [3.6, 7.7],
      [0.2, 8.0],
      [5.2, 8.1],
      [2.1, 7.4],
    ] as const) {
      const plank = new Part();
      plank.box('wood', [0.75, 0.14, 0.04], { colour: '#a8713f', vary: 0.1 }, 2);
      caught(part, plank, angle, y, 0.2, [0.3, angle, y], 0.95);
    }
  }
  return part;
}

/** Four rams that lift the bowl, and the collar that it leans over in. */
function ram(detail: Detail): Part {
  const part = new Part();
  const radius = Math.sqrt(BALL ** 2 - COLLAR ** 2) + 0.1;
  hoopAt(part, 'metal', radius, 0.13, -COLLAR, STORM, detail);
  hoopAt(part, 'gold', radius + 0.13, 0.035, -COLLAR, PAINT.brass, detail);
  const long = 1.9;
  around(4, (angle) => {
    const at = round(angle + TURN / 8, radius + 0.12, -COLLAR - long / 2);
    part.add('metal', new CylinderGeometry(0.13, 0.13, long, pick(detail, 16, 9, 6)), {
      at,
      colour: '#dfe6ea',
    });
    part.add('gloss', new CylinderGeometry(0.2, 0.2, 0.3, pick(detail, 16, 9, 6)), {
      at: [at[0], -COLLAR, at[2]],
      colour: BOLT,
    });
  });
  return part;
}

/** A tin bowl as wide as a pond, with the wind painted round the inside. */
function bowl(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 96, 48, 22);
  const rows = pick(detail, 10, 6, 3);
  const blades = 16;
  for (let blade = 0; blade < blades; blade++) {
    const across = pick(detail, 6, 3, 1);
    part.add(
      'gloss',
      sheet(across, rows, (u, v) => {
        const [radius, y] = bowlAt(1 - v);
        return round(((blade + u) / blades) * TURN + v * v * 1.5, radius, y);
      }),
      { colour: [TIN, '#dfe9ee', STORM, '#dfe9ee'][blade % 4] as string },
    );
  }
  part.add(
    'metal',
    lathe(
      [
        [1.75, -0.5],
        [1.8, -0.62],
        [2.4, -0.68],
        [3.2, -0.62],
        [3.95, -0.42],
        [4.5, -0.12],
        [4.92, 0.28],
        [5.0, 0.6],
        [4.92, 0.64],
      ],
      sides,
    ),
    { colour: TIN },
  );
  // Part of a ball, so that it stays in its collar however far the bowl leans.
  part.add(
    'metal',
    lathe(
      Array.from({ length: 9 }, (_, index) => {
        const angle = 1.32 - (index / 8) * 0.62;
        return [Math.sin(angle) * BALL, -Math.cos(angle) * BALL] as const;
      }).reverse(),
      pick(detail, 48, 24, 12),
    ),
    { colour: '#dfe9ee' },
  );
  hoopAt(part, 'metal', 4.97, 0.055, 0.62, '#d5dfe5', detail);
  hoopAt(part, 'metal', 1.76, 0.06, -0.52, '#d5dfe5', detail);
  bulbRing(part, 5.0, 0.45, 64, 0.045, detail);
  bulbRing(part, 1.95, -0.47, 26, 0.045, detail);
  rivets(part, 4.72, 0.08, 48, 0.035, TIN, detail);
  return part;
}

/** Two seats against the wall of the bowl. They look in at the twister, along the car's own +Z. */
function seat(shell: string, detail: Detail): Part {
  const part = new Part();
  for (const x of [-0.29, 0.29]) {
    put(
      part,
      chair({ shell, pad: '#f3ead6', trim: NAVY, bar: 'harness', high: 1.1 }, detail),
      [x, 0.5, 0],
      Math.PI,
    );
  }
  part.add('gloss', soft([1.14, 0.46, 0.44], 0.05, detail), { at: [0, 0.16, -0.06], colour: NAVY });
  if (detail === 2) return part;
  part.add('bulb', bolt(detail, 0.05), { at: [0, 0.1, 0.17], size: 0.3, colour: BOLT });
  for (const x of [-0.6, 0.6]) {
    part.add('metal', new CylinderGeometry(0.03, 0.03, 1.2, 10), {
      at: [x, 0.62, -0.24],
      colour: TIN,
    });
    part.add('bulb', new SphereGeometry(0.07, 10, 7), { at: [x, 1.26, -0.24], colour: PAINT.bulb });
  }
  part.add('gloss', new ConeGeometry(0.12, 0.2, 10), { at: [0, 1.62, -0.36], colour: shell });
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  twister: twister(detail),
  ram: ram(detail),
  bowl: bowl(detail),
  'seat-0': seat('#d8433a', detail),
  'seat-1': seat('#2f8a8a', detail),
  'seat-2': seat('#e2a02e', detail),
})) satisfies ModelSource;
