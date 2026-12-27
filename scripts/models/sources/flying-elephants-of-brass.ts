import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { cutout, polygon, soft } from '../kit/buildings.ts';
import { PAINT, bar, lathe, sheet, tube } from '../kit/fairground.ts';
import {
  TURN,
  around,
  booth,
  bulbRing,
  bush,
  hoopAt,
  put,
  round,
  shadedApart,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { drum } from '../kit/round.ts';
import { bench, gear, inlay, platform, puffs, rivets, tubeArm } from '../kit/spinners.ts';

/** As in the Ride's definition: the floor, the hinges, and the length of an arm. */
const FLOOR = 0.3;
const HUB = { radius: 1.35, height: 2.2 };
const ARM = 3.9;

const BRASS = '#d6a044';
const COPPER = '#b8683a';
const IRON = '#3d4147';
const CANVAS = '#efdfba';
const OILED = '#6a3f26';
const TEAL = '#2c6c6a';

/** A round dial with ticks and a hand. It faces +Z. */
function dial(size: number, hand: number, detail: Detail): Part {
  const part = new Part();
  drum(part, 'gold', [0, 0, 0], size, 0.1, BRASS, detail);
  drum(part, 'gloss', [0, 0, 0.035], size * 0.84, 0.06, '#fbf4e0', detail);
  if (detail === 2) return part;
  for (let tick = 0; tick < 12; tick++) {
    const angle = (tick / 12) * TURN;
    part.box(
      'gloss',
      [size * 0.045, size * (tick % 3 ? 0.13 : 0.22), 0.02],
      {
        at: [Math.sin(angle) * size * 0.68, Math.cos(angle) * size * 0.68, 0.066],
        turn: [0, 0, -angle],
        colour: IRON,
      },
      9,
    );
  }
  for (const [turn, long] of [
    [hand, 0.66],
    [hand * 2.7, 0.44],
  ] as const) {
    part.box(
      'gloss',
      [size * 0.06, size * long, 0.02],
      {
        at: [Math.sin(turn) * size * long * 0.4, Math.cos(turn) * size * long * 0.4, 0.078],
        turn: [0, 0, -turn],
        colour: '#a8322a',
      },
      9,
    );
  }
  drum(part, 'gold', [0, 0, 0.07], size * 0.09, 0.05, BRASS, detail);
  return part;
}

/** The clockwork tower: a boiler, a ring of cogs, four clock faces and a smoking chimney. */
function tower(part: Part, detail: Detail): void {
  const sides = pick(detail, 40, 20, 10);
  part.add(
    'gold',
    lathe(
      [
        [1.95, FLOOR],
        [1.95, FLOOR + 0.16],
        [1.7, FLOOR + 0.24],
        [1.3, FLOOR + 0.72],
        [1.12, FLOOR + 0.82],
        [1.05, 1.62],
      ],
      sides,
    ),
    { colour: (_, y) => (y < FLOOR + 0.2 ? IRON : COPPER) },
  );
  rivets(part, 1.6, FLOOR + 0.36, 24, 0.035, BRASS, detail);
  part.add('metal', new CylinderGeometry(0.8, 0.8, 1.6, sides), { at: [0, 2.2, 0], colour: IRON });
  // The boiler above the arms.
  part.add(
    'gold',
    lathe(
      [
        [0.8, 2.85],
        [1.15, 3.0],
        [1.28, 3.3],
        [1.28, 4.7],
        [1.12, 5.05],
        [0.9, 5.2],
        [0.88, 5.35],
      ],
      sides,
    ),
    { colour: BRASS },
  );
  for (const y of [3.3, 4.0, 4.7]) {
    hoopAt(part, 'gold', 1.29, 0.05, y, COPPER, detail);
    rivets(part, 1.33, y, 26, 0.03, BRASS, detail);
  }
  // Cogs that mesh round the boiler, each with its own axle.
  around(6, (angle, index) => {
    const isBig = index % 2 === 0;
    const size = isBig ? 0.72 : 0.5;
    const own = new Part();
    own.add('gold', gear(isBig ? 18 : 12, size, 0.1, detail), {
      colour: isBig ? COPPER : '#e3bb63',
    });
    drum(own, 'metal', [0, 0, 0.05], size * 0.16, 0.24, IRON, detail);
    part.join(own, {
      at: round(angle, 1.32 + (isBig ? 0.02 : 0.12), 3.98 + (isBig ? 0 : 0.12)),
      turn: [0, angle, 0],
    });
  });
  // The clock, with a face on every side, under a copper roof.
  part.add('gloss', soft([1.55, 1.5, 1.55], 0.08, detail), { at: [0, 6.05, 0], colour: TEAL });
  for (const y of [5.36, 6.78]) {
    part.add('gold', soft([1.75, 0.13, 1.75], 0.04, detail), { at: [0, y, 0], colour: BRASS });
  }
  for (const face of [0, 1, 2, 3]) {
    const turn = (face * Math.PI) / 2;
    put(part, dial(0.6, 0.9 + face * 0.02, detail), round(turn, 0.79, 6.06), turn);
    for (const side of [-1, 1]) {
      const [x, , z] = round(turn + (side * Math.PI) / 4, 1.12, 0);
      part.add('gold', new CylinderGeometry(0.07, 0.07, 1.35, pick(detail, 12, 7, 4)), {
        at: [x, 6.07, z],
        colour: BRASS,
      });
    }
  }
  part.add(
    'gold',
    lathe(
      [
        [1.28, 0],
        [1.2, 0.1],
        [0.72, 0.42],
        [0.44, 0.95],
        [0.36, 1.2],
      ],
      4,
    ),
    { at: [0, 6.84, 0], turn: [0, Math.PI / 4, 0], colour: COPPER },
  );
  // The chimney, with a crown of brass, and a few puffs that never blow away.
  part.add(
    'metal',
    lathe(
      [
        [0.3, 7.8],
        [0.27, 8.9],
        [0.42, 9.1],
        [0.44, 9.28],
        [0.34, 9.3],
        [0.3, 9.2],
        [0, 9.2],
      ],
      sides,
    ),
    { colour: IRON },
  );
  hoopAt(part, 'gold', 0.43, 0.045, 9.18, BRASS, detail);
  hoopAt(part, 'gold', 0.31, 0.04, 8.1, BRASS, detail);
  puffs(
    part,
    [0, 9.45, 0],
    [
      [0, 0, 0, 0.3],
      [0.24, 0.32, 0.08, 0.36],
      [0.02, 0.62, -0.1, 0.32],
      [0.42, 0.74, 0.02, 0.4],
      [0.74, 0.94, 0.12, 0.3],
    ],
    '#f4f1ea',
    detail,
  );
  // Pipes that run up the outside, clear of the arms below.
  for (const angle of [0.52, 2.6, 4.7]) {
    const path: Point[] = [
      round(angle, 1.22, 3.25),
      round(angle, 1.62, 3.3),
      round(angle, 1.66, 3.6),
      round(angle, 1.66, 4.8),
      round(angle, 1.62, 5.14),
      round(angle, 1.1, 5.22),
    ];
    part.add('gold', tube(path, 0.065, detail), { colour: COPPER });
    if (detail < 2) {
      part.add('gloss', new TorusGeometry(0.15, 0.03, 6, 16), {
        at: round(angle, 1.78, 4.2),
        turn: [0, angle, 0],
        colour: '#a8322a',
      });
    }
  }
  bulbRing(part, 1.3, 2.98, 24, 0.045, detail);
  bulbRing(part, 1.2, 5.12, 20, 0.045, detail);
}

/** A crate, a coil of pipe, spare cogs and coal, round the edge of the workshop. */
function workshop(part: Part, detail: Detail): void {
  const cogs: readonly [number, number, number, number, string][] = [
    [-6.35, 0.92, -6.1, 0.92, COPPER],
    [-5.3, 0.6, -6.6, 0.6, BRASS],
    [6.7, 0.72, 5.7, 0.7, BRASS],
  ];
  for (const [x, y, z, size, colour] of cogs) {
    part.add('gold', gear(size > 0.8 ? 20 : 14, size, 0.16, detail), {
      at: [x, y, z],
      turn: [-0.24, Math.atan2(-x, -z), 0],
      colour,
    });
  }
  const crate = new Part();
  crate.add('wood', soft([1, 0.72, 0.8], 0.03, detail), { at: [0, 0.36, 0], colour: '#a8733f' });
  if (detail < 2) {
    for (const z of [-0.42, 0.42]) {
      for (const y of [0.08, 0.64]) {
        crate.add('wood', soft([1.04, 0.1, 0.05], 0.012, detail), { at: [0, y, z], colour: OILED });
      }
      crate.box(
        'wood',
        [1.05, 0.09, 0.05],
        { at: [0, 0.36, z], turn: [0, 0, 0.5], colour: OILED },
        9,
      );
    }
    puffs(
      crate,
      [0, 0.72, 0],
      Array.from(
        { length: 11 },
        (_, index) =>
          [((index * 0.37) % 0.8) - 0.4, 0.02, ((index * 0.53) % 0.6) - 0.3, 0.12] as const,
      ),
      '#26282c',
      detail,
    );
  }
  put(part, crate, [6.4, 0.08, -6.2], 0.6);
  // A pressure tank with a dial.
  const tank = new Part();
  tank.add('gold', new CylinderGeometry(0.42, 0.42, 1.1, pick(detail, 24, 12, 7)), {
    at: [0, 0.75, 0],
    colour: COPPER,
  });
  for (const y of [0.2, 1.3]) {
    tank.add('gold', new SphereGeometry(0.42, pick(detail, 24, 12, 7), pick(detail, 12, 7, 4)), {
      at: [0, y, 0],
      size: [1, 0.5, 1],
      colour: COPPER,
    });
    hoopAt(tank, 'gold', 0.43, 0.035, y, BRASS, detail);
  }
  put(tank, dial(0.24, 2.2, detail), [0, 0.95, 0.43]);
  bar(tank, 'gold', [0, 1.4, 0], [0, 1.85, 0], 0.05, BRASS, detail);
  put(part, tank, [5.35, 0.08, -6.7], 0.2);
  put(
    part,
    booth({ wall: TEAL, roof: COPPER, trim: CANVAS }, detail),
    [-6.4, 0.02, 6.2],
    0.7,
    0.75,
  );
  bush(part, [-6.75, 0.05, -4.5], 0.68, '#5b8347', detail, '#d98a4a');
  bush(part, [6.75, 0.05, -4.4], 0.62, '#5b8347', detail, CANVAS);
  bush(part, [6.75, 0.05, 4.4], 0.6, '#5b8347', detail, '#d98a4a');
}

function base(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      width: 5,
      depth: 5,
      door: 3,
      paving: '#a99a86',
      edge: '#e0d2b4',
      radius: 6.6,
      top: FLOOR,
      side: OILED,
      trim: BRASS,
      floor: '#8f6a48',
      material: 'wood',
    },
    detail,
  );
  // A giant cog let into the floor, with a ring of iron plates outside it.
  const cog = new Part();
  cog.add('gold', gear(detail === 2 ? 18 : 36, 4.6, 0.02, detail, 8), {
    turn: [-Math.PI / 2, 0, 0],
    colour: '#b98a46',
  });
  part.join(cog, { at: [0, FLOOR - 0.005, 0] });
  for (let plate = 0; plate < pick(detail, 24, 24, 12); plate++) {
    const each = TURN / pick(detail, 24, 24, 12);
    inlay(
      part,
      'metal',
      {
        inner: 5.55,
        outer: 6.4,
        from: plate * each + 0.012,
        to: (plate + 1) * each - 0.012,
        y: FLOOR + 0.012,
        colour: plate % 2 ? '#6d6f70' : '#7b6a58',
      },
      detail,
    );
  }
  if (detail === 0) {
    around(48, (angle) => {
      for (const radius of [5.66, 6.29]) {
        part.add('gold', new SphereGeometry(0.035, 6, 4), {
          at: round(angle + 0.05, radius, FLOOR + 0.014),
          colour: BRASS,
        });
      }
    });
  }
  tower(part, detail);
  workshop(part, detail);
  return part;
}

/** The collar that turns, with a cog for a skirt. */
function hub(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 40, 20, 10);
  part.add('gold', new CylinderGeometry(1.12, 1.12, 0.62, sides), {
    at: [0, HUB.height, 0],
    colour: BRASS,
  });
  for (const y of [-0.31, 0.31]) hoopAt(part, 'gold', 1.13, 0.06, HUB.height + y, COPPER, detail);
  const cog = new Part();
  cog.add('gold', gear(32, 1.34, 0.12, detail, 0), { turn: [-Math.PI / 2, 0, 0], colour: COPPER });
  part.join(cog, { at: [0, HUB.height + 0.38, 0] });
  bulbRing(part, 1.16, HUB.height, 24, 0.045, detail);
  around(8, (angle) => {
    for (const side of [-1, 1]) {
      part.add('metal', soft([0.08, 0.42, 0.42], 0.03, detail), {
        at: [
          Math.sin(angle) * 1.27 + Math.cos(angle) * side * 0.24,
          HUB.height,
          Math.cos(angle) * 1.27 - Math.sin(angle) * side * 0.24,
        ],
        turn: [0, angle, 0],
        colour: IRON,
      });
    }
  });
  return part;
}

/** A piston arm: a copper tube with a steel rod that slides in it. */
function arm(detail: Detail): Part {
  const part = new Part();
  tubeArm(
    part,
    { long: ARM, thick: 0.13, colour: COPPER, trim: BRASS, bulbs: pick(detail, 9, 5, 0) },
    detail,
  );
  bar(part, 'metal', [0, -0.26, -0.25], [0, -0.1, -ARM + 0.35], 0.045, '#dfe3e4', detail);
  bar(part, 'gold', [0, -0.27, -0.25], [0, -0.17, -ARM * 0.55], 0.075, BRASS, detail);
  return part;
}

/**
 * An elephant put together from boilers and pipes, which faces -Z. Its ears are small round fans.
 * It flies on canvas wings and a propeller, which are parts of their own.
 */
function elephant(saddle: string, trim: string, detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 32, 16, 9);
  const metal = (x: number, y: number, z: number) =>
    Math.sin(z * 9 + x * 2) * Math.sin(y * 7) > 0.86 ? '#c18a35' : BRASS;
  // The pin from the arm, and a round belly like a boiler on its side.
  bar(part, 'metal', [0, 0, 0], [0, 0.4, 0], 0.09, PAINT.steel, detail);
  part.add(
    'gold',
    lathe(
      [
        [0, -1.0],
        [0.2, -0.99],
        [0.42, -0.88],
        [0.55, -0.62],
        [0.6, -0.2],
        [0.6, 0.3],
        [0.53, 0.68],
        [0.36, 0.92],
        [0.14, 1.02],
        [0, 1.03],
      ],
      sides,
    ),
    { at: [0, 0.8, 0.12], turn: [Math.PI / 2, 0, 0], colour: metal },
  );
  for (const z of [-0.34, 0.5]) {
    if (detail === 2) break;
    part.add('gold', new TorusGeometry(z < 0 ? 0.59 : 0.6, 0.035, 8, sides), {
      at: [0, 0.8, z],
      colour: COPPER,
    });
    if (detail === 0) {
      around(18, (angle) =>
        part.add('gold', new SphereGeometry(0.026, 6, 4), {
          at: [Math.sin(angle) * 0.625, 0.8 + Math.cos(angle) * 0.625, z],
          colour: '#f0cd80',
        }),
      );
    }
  }
  // The head, with a copper brow and a domed cap.
  part.add('gold', new SphereGeometry(0.42, sides, pick(detail, 22, 11, 6)), {
    at: [0, 1.12, -1.08],
    size: [1, 1.05, 0.95],
    colour: BRASS,
  });
  part.add('gold', new CylinderGeometry(0.3, 0.42, 0.4, sides), {
    at: [0, 0.98, -0.78],
    turn: [Math.PI / 2 - 0.35, 0, 0],
    colour: COPPER,
  });
  part.add(
    'gold',
    new SphereGeometry(0.31, sides, pick(detail, 10, 6, 4), 0, TURN, 0, Math.PI / 2),
    {
      at: [0, 1.4, -1.1],
      size: [1, 0.55, 1],
      colour: trim,
    },
  );
  if (detail < 2) hoopAtPlace(part, [0, 1.4, -1.1], 0.32, detail);
  if (detail < 2)
    part.add(
      'gold',
      lathe(
        [
          [0.05, 0],
          [0.05, 0.1],
          [0.1, 0.14],
          [0.08, 0.22],
          [0, 0.24],
        ],
        pick(detail, 14, 8, 5),
      ),
      {
        at: [0, 1.55, -1.1],
        colour: BRASS,
      },
    );
  // The trunk: a jointed hose that curls up, with a horn on the end of it.
  const trunk: Point[] = [
    [0, 1.08, -1.42],
    [0, 0.86, -1.62],
    [0, 0.56, -1.7],
    [0, 0.34, -1.86],
    [0, 0.42, -2.08],
    [0, 0.66, -2.14],
  ];
  const rows = pick(detail, 66, 30, 6);
  part.add(
    'gold',
    sweep({
      path: trunk,
      rows,
      sides: pick(detail, 16, 9, 4),
      radius: (along, _, row) => (0.155 - along * 0.075) * (row % 6 < 3 || detail > 0 ? 1 : 0.84),
    }),
    { colour: COPPER },
  );
  part.add(
    'gold',
    lathe(
      [
        [0.075, 0],
        [0.09, 0.08],
        [0.17, 0.2],
        [0.15, 0.2],
        [0.06, 0.06],
        [0, 0.05],
      ],
      pick(detail, 18, 10, 6),
    ),
    {
      at: [0, 0.63, -2.135],
      turn: [-0.2, 0, 0],
      colour: BRASS,
    },
  );
  for (const side of [-1, 1]) {
    // Lamps for eyes, in goggles.
    const eye: Point = [side * 0.27, 1.22, -1.36];
    const own = new Part();
    drum(own, 'gold', [0, 0, 0], 0.13, 0.12, IRON, detail);
    own.add('bulb', new SphereGeometry(0.1, pick(detail, 14, 8, 5), pick(detail, 9, 6, 4)), {
      at: [0, 0, 0.05],
      size: [1, 1, 0.55],
      colour: '#ffe2a0',
    });
    if (detail < 2)
      own.add('gold', new TorusGeometry(0.125, 0.024, 7, 18), { at: [0, 0, 0.06], colour: BRASS });
    part.join(own, { at: eye, turn: [0, Math.PI - side * 0.5, 0] });
    if (detail === 2) continue;
    // Short tusks of steel.
    part.add(
      'gloss',
      tube(
        [
          [side * 0.2, 0.92, -1.36],
          [side * 0.27, 0.72, -1.52],
          [side * 0.28, 0.7, -1.74],
          [side * 0.24, 0.8, -1.88],
        ],
        0.045,
        detail,
      ),
      {
        colour: '#fbf2dc',
      },
    );
    // Ears no bigger than a plate: a fan in a hoop, set flat against the head.
    const ear = new Part();
    ear.add('gold', new TorusGeometry(0.24, 0.032, 8, pick(detail, 26, 14, 8)), { colour: COPPER });
    for (let blade = 0; blade < pick(detail, 8, 6, 3); blade++) {
      const angle = (blade / pick(detail, 8, 6, 3)) * TURN;
      ear.box(
        'gold',
        [0.1, 0.17, 0.012],
        {
          at: [Math.sin(angle) * 0.13, Math.cos(angle) * 0.13, 0],
          turn: [0, 0.6, -angle],
          colour: '#ecc877',
        },
        9,
      );
    }
    drum(ear, 'gold', [0, 0, 0], 0.055, 0.08, BRASS, detail);
    part.join(ear, { at: [side * 0.45, 1.16, -0.98], turn: [0, side * 1.25, 0] });
    // Legs like the feet of an old bath, tucked up for flight.
    for (const z of [-0.42, 0.7]) {
      part.add(
        'gold',
        lathe(
          [
            [0.17, 0.42],
            [0.15, 0.2],
            [0.13, 0.12],
            [0.18, 0.08],
            [0.19, 0],
            [0, 0],
          ],
          pick(detail, 16, 9, 6),
        ),
        {
          at: [side * 0.33, 0.06, z],
          turn: [z < 0 ? -0.3 : 0.3, 0, 0],
          colour: COPPER,
        },
      );
      part.add('metal', new SphereGeometry(0.17, pick(detail, 14, 8, 5), pick(detail, 9, 6, 4)), {
        at: [side * 0.33, 0.48, z],
        colour: IRON,
      });
    }
    // The shoulder joint that a wing turns on.
    drum(part, 'metal', [side * 0.5, 0.95, 0.1], 0.1, 0.3, IRON, detail);
  }
  // A saddle cloth, and a bench for two with a brass rail.
  part.add(
    'cloth',
    sheet(
      pick(detail, 16, 8, 4),
      pick(detail, 6, 3, 1),
      (u, v) => {
        const angle = (u * 2 - 1) * 1.35;
        return [Math.sin(angle) * 0.635, 0.8 + Math.cos(angle) * 0.635, -0.28 + v * 0.74];
      },
      true,
    ),
    { colour: saddle },
  );
  for (const edge of [-0.28, 0.46]) {
    if (detail === 2) continue;
    part.add(
      'gold',
      tube(
        Array.from({ length: 11 }, (_, index): Point => {
          const angle = ((index / 10) * 2 - 1) * 1.35;
          return [Math.sin(angle) * 0.64, 0.8 + Math.cos(angle) * 0.64, edge];
        }),
        0.024,
        1,
      ),
      { colour: PAINT.gold },
    );
  }
  put(part, bench({ width: 1.02, pad: saddle, shell: OILED, back: 0.6 }, detail), [0, 1.34, 0.12]);
  if (detail < 2) {
    for (const x of [-0.36, 0.36]) {
      bar(part, 'metal', [x, 1.2, 0.24], [x * 0.8, 1.32, 0.24], 0.04, IRON, 1);
    }
  }
  // A chimney behind the seat puffs steam away from the riders.
  part.add(
    'gold',
    lathe(
      [
        [0.1, 0],
        [0.09, 0.52],
        [0.15, 0.6],
        [0.15, 0.66],
        [0.1, 0.66],
        [0, 0.6],
      ],
      pick(detail, 16, 9, 6),
    ),
    {
      at: [0, 1.3, 0.72],
      turn: [0.25, 0, 0],
      colour: COPPER,
    },
  );
  puffs(
    part,
    [0, 2.05, 0.98],
    [
      [0, 0, 0, 0.12],
      [0.05, 0.12, 0.17, 0.15],
      [-0.04, 0.2, 0.38, 0.11],
    ],
    '#f4f1ea',
    detail,
  );
  bar(part, 'metal', [0, 0.78, 1.1], [0, 0.78, 1.3], 0.05, IRON, detail);
  return part;
}

function hoopAtPlace(part: Part, at: Point, radius: number, detail: Detail): void {
  part.add('gold', new TorusGeometry(radius, 0.03, 7, pick(detail, 28, 14, 8)), {
    at,
    turn: [Math.PI / 2, 0, 0],
    colour: BRASS,
  });
}

/** A canvas wing on brass ribs, like the wing of a bat. It reaches out from its joint. */
function wing(side: -1 | 1, detail: Detail): Part {
  const part = new Part();
  const tips: readonly (readonly [number, number])[] = [
    [0.46, -0.7],
    [0.84, -0.22],
    [0.82, 0.36],
    [0.46, 0.84],
  ];
  const ribs: Point[] = tips.map(([x, z]) => [side * x, 0.16 + x * 0.16, z]);
  // Canvas hangs in scallops between the ribs.
  ribs.slice(1).forEach((to, index) => {
    const from = ribs[index] as Point;
    part.add(
      'cloth',
      sheet(pick(detail, 8, 4, 2), pick(detail, 6, 3, 1), (u, v) => {
        const edge = 1 - 0.12 * Math.sin(u * Math.PI);
        const reach = v * edge;
        return [
          (from[0] + (to[0] - from[0]) * u) * reach,
          (from[1] + (to[1] - from[1]) * u) * reach - 0.05 * Math.sin(u * Math.PI) * v,
          (from[2] + (to[2] - from[2]) * u) * reach,
        ];
      }),
      { colour: index % 2 ? CANVAS : '#e2c892' },
    );
  });
  for (const tip of ribs) {
    bar(part, 'gold', [0, 0, 0], tip, 0.02, COPPER, detail === 0 ? 1 : 2);
    if (detail < 2) part.add('gold', new SphereGeometry(0.035, 8, 6), { at: tip, colour: BRASS });
  }
  part.add('gold', new SphereGeometry(0.07, pick(detail, 12, 8, 5), pick(detail, 8, 6, 4)), {
    colour: BRASS,
  });
  return part;
}

function propeller(detail: Detail): Part {
  const part = new Part();
  const blade = polygon([
    [-0.045, 0],
    [-0.12, 0.3],
    [-0.09, 0.46],
    [0.02, 0.5],
    [0.1, 0.4],
    [0.045, 0],
  ]);
  around(3, (angle) =>
    part.add('gold', cutout(blade, 0.025, detail), { turn: [0, 0.35, angle], colour: '#ecc877' }),
  );
  part.add('gold', new SphereGeometry(0.09, pick(detail, 14, 8, 5), pick(detail, 9, 6, 4)), {
    size: [1, 1, 1.4],
    colour: COPPER,
  });
  return part;
}

const SADDLES = [
  ['#a8322a', COPPER],
  [TEAL, '#e3bb63'],
  ['#5a3b7a', COPPER],
  ['#2f4f86', '#e3bb63'],
] as const;

export default shadedApart((detail) => ({
  static: base(detail),
  hub: hub(detail),
  arm: arm(detail),
  ...Object.fromEntries(
    SADDLES.map(([saddle, trim], index) => [`car-${index}`, elephant(saddle, trim, detail)]),
  ),
  'wing-left': wing(-1, detail),
  'wing-right': wing(1, detail),
  propeller: propeller(detail),
})) satisfies ModelSource;
