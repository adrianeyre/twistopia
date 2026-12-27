import { BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, bar, lathe, rounded, tube } from '../kit/fairground.ts';
import {
  LYING,
  TURN,
  around,
  booth,
  bulbLine,
  bulbRing,
  chair,
  hoopAt,
  plot,
  put,
  round,
  seatRing,
  shadedApart,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { boarding, nameBoard, puffs, rivets, turned } from '../kit/thrills.ts';

/** The top of the rod, and of the platform, as in the Ride's definition. */
const HEAD = 11.4;
const PLATFORM = 0.5;
const COPPER = '#c2703d';
const DARK_COPPER = '#8f4c28';
const GREEN = '#1f5a48';
const IRON = '#3a4046';
const STEEL = '#c5ccd1';
const CREAM = '#efe3c4';

/** Bolts round a flange. */
const bolts = (
  part: Part,
  count: number,
  radius: number,
  y: number,
  size: number,
  detail: Detail,
): void => {
  if (detail === 2) return;
  around(detail === 0 ? count : Math.ceil(count / 2), (angle) =>
    part.add('gold', new CylinderGeometry(size, size, size * 0.9, 6), {
      at: round(angle, radius, y),
      colour: PAINT.brass,
    }),
  );
};

/** The frame of the engine: four iron columns, a bed plate, and the cylinder head on top. */
function frame(part: Part, detail: Detail): void {
  // The rod that the piston rides on.
  part.add('metal', new CylinderGeometry(0.42, 0.42, HEAD + 0.4, pick(detail, 32, 18, 9)), {
    at: [0, HEAD / 2 + 0.3, 0],
    colour: STEEL,
  });
  for (const angle of [0, 1, 2, 3]) {
    const [x, , z] = round(((angle + 0.5) * TURN) / 4, 3.62, 0);
    const own = new Part();
    turned(
      own,
      'gloss',
      [
        [0.42, 0.05],
        [0.42, 0.5],
        [0.3, 0.6],
        [0.24, 0.75],
        [0.2, 1.0],
        [0.18, HEAD - 0.9],
        [0.24, HEAD - 0.6],
        [0.34, HEAD - 0.4],
        [0.34, HEAD - 0.1],
      ],
      GREEN,
      detail,
      {
        sides: 26,
        hoops: [
          [0.31, 0.6],
          [0.21, 1.02],
          [0.19, HEAD * 0.36],
          [0.19, HEAD * 0.66],
          [0.25, HEAD - 0.6],
        ],
        thick: 0.035,
      },
    );
    part.join(own, { at: [x, 0, z] });
    if (detail < 2) {
      // Curled iron brackets under the head.
      const inward = Math.atan2(-x, -z);
      const scroll = new Part();
      scroll.add(
        'gloss',
        tube(
          [
            [0, 0, 0.1],
            [0, 0.55, 0.16],
            [0, 0.95, 0.45],
            [0, 1.1, 0.95],
          ],
          0.06,
          detail,
        ),
        { colour: GREEN },
      );
      scroll.add('gloss', new TorusGeometry(0.2, 0.045, 7, pick(detail, 20, 12, 6)), {
        at: [0, 0.75, 0.58],
        turn: [0, Math.PI / 2, 0],
        colour: PAINT.gold,
      });
      part.join(scroll, { at: [x, HEAD - 1.5, z], turn: [0, inward, 0] });
      part.join(scroll, { at: [x, HEAD - 1.5, z], turn: [0, inward - 0.98, 0], size: [1, 1, 1.4] });
      part.join(scroll, { at: [x, HEAD - 1.5, z], turn: [0, inward + 0.98, 0], size: [1, 1, 1.4] });
    }
    bulbLine(part, [x * 1.06, 1.2, z * 1.06], [x * 1.06, HEAD - 1, z * 1.06], 26, 0.055, detail);
  }
  // The head: a flange with bolts, a copper dome in bands, and a whistle.
  turned(
    part,
    'gloss',
    [
      [0.5, HEAD - 0.1],
      [4.05, HEAD - 0.1],
      [4.12, HEAD],
      [4.12, HEAD + 0.3],
      [4.05, HEAD + 0.4],
      [3.1, HEAD + 0.4],
    ],
    GREEN,
    detail,
    {
      sides: 56,
      hoops: [
        [4.13, HEAD + 0.02],
        [4.13, HEAD + 0.28],
      ],
    },
  );
  bolts(part, 24, 3.72, HEAD + 0.46, 0.12, detail);
  bulbRing(part, 4.17, HEAD + 0.15, 56, 0.06, detail);
  const dome: [number, number][] = Array.from(
    { length: pick(detail, 15, 8, 5) },
    (_, index, all = pick(detail, 14, 7, 4)) => {
      const angle = (index / all) * Math.PI * 0.5;
      return [Math.cos(angle) * 3.15, HEAD + 0.4 + Math.sin(angle) * 1.75];
    },
  );
  turned(part, 'gold', dome, COPPER, detail, { sides: 52, hoops: [[3.16, HEAD + 0.5]] });
  around(pick(detail, 12, 12, 0), (angle) => {
    const at = (share: number): Point =>
      round(
        angle,
        Math.cos(share * Math.PI * 0.5) * 3.17,
        HEAD + 0.4 + Math.sin(share * Math.PI * 0.5) * 1.77,
      );
    part.add(
      'gold',
      tube([at(0), at(0.25), at(0.5), at(0.75), at(0.95)], 0.04, detail === 0 ? 1 : 2),
      { colour: DARK_COPPER },
    );
    rivets(
      part,
      [at(0.14), at(0.38), at(0.62)].map(([x, y, z]) => [x * 1.02, y + 0.02, z * 1.02] as Point),
      0.06,
      PAINT.brass,
      detail,
    );
  });
  turned(
    part,
    'gold',
    [
      [0.75, HEAD + 2.0],
      [0.75, HEAD + 2.2],
      [0.42, HEAD + 2.3],
      [0.36, HEAD + 3.0],
      [0.5, HEAD + 3.1],
      [0.5, HEAD + 3.3],
      [0.32, HEAD + 3.35],
    ],
    PAINT.brass,
    detail,
    { sides: 28 },
  );
  puffs(
    part,
    [
      [0, HEAD + 3.55, 0, 0.42],
      [0.35, HEAD + 4.0, 0.05, 0.5],
      [0.75, HEAD + 4.45, 0, 0.6],
      [0.25, HEAD + 4.6, -0.2, 0.5],
      [1.3, HEAD + 4.9, 0.1, 0.66],
      [0.9, HEAD + 5.25, -0.15, 0.55],
      [1.9, HEAD + 5.4, 0, 0.5],
    ],
    (_, __, ___, up) => (up < -0.1 ? '#cdd3d8' : '#fbfcfd'),
    detail,
  );
}

/** A copper boiler that lies along the left side, with a fire at its front end. */
function boiler(part: Part, detail: Detail): void {
  const own = new Part();
  const sides = pick(detail, 40, 22, 12);
  const body = new Part();
  turned(
    body,
    'gold',
    [
      [0, -2.35],
      [0.6, -2.3],
      [0.92, -2.1],
      [1.0, -1.85],
      [1.0, 1.7],
    ],
    COPPER,
    detail,
    { sides },
  );
  body.add('gloss', new CylinderGeometry(1.1, 1.1, 0.75, sides), { at: [0, 2.0, 0], colour: IRON });
  for (const y of [-1.8, -0.9, 0, 0.9, 1.6])
    hoopAt(body, 'gold', 1.0, 0.05, y, PAINT.brass, detail);
  for (const y of [-1.35, -0.45, 0.45, 1.25])
    rivets(
      body,
      Array.from({ length: 18 }, (_, index) => round((index / 18) * TURN, 1.0, y)),
      0.035,
      PAINT.brass,
      detail,
    );
  own.join(body, { at: [0, 1.55, 0], turn: [Math.PI / 2, 0, 0] });
  // The fire door, half open.
  own.add('glow', new CylinderGeometry(0.55, 0.55, 0.05, pick(detail, 24, 14, 8)), {
    at: [0, 1.45, 2.38],
    turn: LYING,
    colour: '#ff8a2a',
  });
  if (detail < 2) {
    own.add('gold', new TorusGeometry(0.58, 0.07, 7, pick(detail, 28, 14, 8)), {
      at: [0, 1.45, 2.4],
      colour: PAINT.brass,
    });
    for (let grate = -2; grate < 3; grate++)
      own.box('metal', [0.05, Math.sqrt(0.3 - (grate * 0.2) ** 2) * 2, 0.05], {
        at: [grate * 0.2, 1.45, 2.43],
        colour: IRON,
      });
    for (const [x, y] of [
      [-0.55, 2.35],
      [0, 2.52],
      [0.55, 2.35],
    ] as const) {
      own.add('gold', new CylinderGeometry(0.21, 0.21, 0.1, 18), {
        at: [x, y, 2.4],
        turn: LYING,
        colour: PAINT.brass,
      });
      own.add('gloss', new CylinderGeometry(0.17, 0.17, 0.03, 18), {
        at: [x, y, 2.46],
        turn: LYING,
        colour: '#fbf7ea',
      });
      own.box('gloss', [0.02, 0.14, 0.02], {
        at: [x + 0.03, y + 0.04, 2.48],
        turn: [0, 0, x - 0.5],
        colour: PAINT.red,
      });
    }
  }
  for (const z of [-1.5, 1.2])
    own.add('matte', rounded([1.7, 0.75, 0.5], 0.05, detail), {
      at: [0, 0.4, z],
      colour: '#a3533f',
    });
  // Pipes up to the cylinder head.
  own.add(
    'gold',
    tube(
      [
        [0, 2.45, -1.2],
        [0, 3.2, -1.2],
        [0.1, 3.6, -1.2],
        [0.5, 4.2, -1.2],
        [0.6, 5, -1.2],
        [0.6, HEAD - 1, -1.2],
        [0.7, HEAD - 0.4, -1.2],
        [1.1, HEAD + 0.15, -1.2],
      ],
      0.15,
      detail,
    ),
    { colour: DARK_COPPER },
  );
  for (const y of [5.2, 7.2, 9.2])
    if (detail < 2)
      own.add('gold', new CylinderGeometry(0.21, 0.21, 0.14, 16), {
        at: [0.6, y, -1.2],
        colour: PAINT.brass,
      });
  // A tall chimney at the back.
  const stack = new Part();
  turned(
    stack,
    'gloss',
    [
      [0.36, 0],
      [0.3, 0.2],
      [0.26, 3.4],
      [0.4, 3.75],
      [0.4, 3.95],
      [0.3, 3.95],
    ],
    IRON,
    detail,
    {
      sides: 24,
      hoops: [
        [0.31, 0.22],
        [0.4, 3.8],
      ],
    },
  );
  own.join(stack, { at: [0, 2.35, -1.95] });
  put(part, own, [-4.45, 0.05, 0.15]);
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 4, depth: 4, doors: [-1.5, 1.5], paving: '#9a6a55', edge: '#d9ccb0', paths: 1.6 },
    detail,
  );
  // A floor of brick, laid in courses.
  for (let row = 0; row < pick(detail, 22, 0, 0); row++) {
    for (let brick = 0; brick < 11; brick++) {
      const [x, z] = [(brick - 5 + (row % 2) * 0.5) * 1.0, (row - 10.5) * 0.5];
      if (Math.hypot(x, z) < 3.2 || Math.abs(x) > 5.2) continue;
      part.add('matte', new BoxGeometry(0.94, 0.03, 0.44), {
        at: [x, 0.09, z],
        colour: '#a87560',
        vary: 0.14,
      });
    }
  }
  boarding(
    part,
    {
      radius: 3.3,
      inner: 0.5,
      top: PLATFORM,
      doors: [-1.5, 1.5],
      front: 4.5,
      colours: [IRON, GREEN],
      floor: '#8f7a5c',
      step: '#7c8289',
      panels: 22,
      badge: () => ({
        material: 'gold',
        shape: new CylinderGeometry(0.1, 0.1, 0.04, 6).rotateX(Math.PI / 2),
        colour: PAINT.brass,
      }),
    },
    detail,
  );
  frame(part, detail);
  boiler(part, detail);
  // The bearing blocks of the flywheel.
  for (const x of [4.05, 5.15]) {
    part.add(
      'gloss',
      lathe(
        [
          [0.62, 0],
          [0.5, 0.2],
          [0.28, 2.1],
          [0.28, 2.55],
        ],
        4,
      ),
      { at: [x, 0.05, -1.3], turn: [0, TURN / 8, 0], size: [0.55, 1, 1], colour: GREEN },
    );
    part.add('gold', new CylinderGeometry(0.32, 0.32, 0.2, pick(detail, 20, 12, 7)), {
      at: [x, 2.65, -1.3],
      turn: [0, 0, Math.PI / 2],
      colour: PAINT.brass,
    });
  }
  put(part, booth({ wall: GREEN, roof: COPPER, trim: CREAM }, detail), [4.6, 0.02, 3.9], -0.4);
  // A bucket of coal beside the fire.
  for (const [x, y, z, size] of [
    [-4.6, 0.25, 4.1, 0.34],
    [-4.2, 0.2, 4.35, 0.26],
    [-4.95, 0.2, 4.4, 0.28],
    [-4.55, 0.2, 4.7, 0.27],
    [-4.6, 0.55, 4.3, 0.24],
    [-3.85, 0.15, 4.65, 0.2],
  ] as const)
    part.add('gloss', new SphereGeometry(size, 5, 4), {
      at: [x, y, z],
      turn: [x, z, 0],
      colour: '#24262a',
      vary: 0.2,
    });
  nameBoard(
    part,
    'FULL STEAM',
    {
      at: [0, 2.95, 5.42],
      high: 0.3,
      board: GREEN,
      trim: PAINT.brass,
      colour: '#ffe3a0',
      material: 'bulb',
      posts: 2.6,
    },
    detail,
  );
  return part;
}

/** The flywheel, which turns once for each stroke up and down. Its axle lies along X. */
function flywheel(detail: Detail): Part {
  const part = new Part();
  const own = new Part();
  own.add('gloss', new TorusGeometry(2.0, 0.17, pick(detail, 10, 7, 4), pick(detail, 64, 32, 14)), {
    size: [1, 1, 1.5],
    colour: PAINT.red,
  });
  if (detail < 2)
    for (const z of [-0.2, 0.2])
      own.add('gold', new TorusGeometry(2.05, 0.04, 6, pick(detail, 64, 32, 14)), {
        at: [0, 0, z],
        colour: PAINT.gold,
      });
  own.add('gloss', new CylinderGeometry(0.36, 0.36, 0.42, pick(detail, 24, 14, 8)), {
    turn: LYING,
    colour: PAINT.red,
  });
  own.add('gold', new CylinderGeometry(0.2, 0.2, 0.6, pick(detail, 20, 12, 7)), {
    turn: LYING,
    colour: PAINT.brass,
  });
  around(6, (angle) => {
    const at = (radius: number, side: number): Point => [
      Math.sin(angle) * radius + Math.cos(angle) * side,
      Math.cos(angle) * radius - Math.sin(angle) * side,
      0,
    ];
    own.add(
      'gloss',
      tube([at(0.3, 0), at(0.8, 0.16), at(1.35, 0.16), at(1.9, 0)], 0.09, detail === 0 ? 1 : 2),
      { colour: PAINT.red },
    );
    if (detail < 2)
      own.add('bulb', new SphereGeometry(0.08, 8, 6), {
        at: [...at(2.2, 0).slice(0, 2), 0] as unknown as Point,
        colour: PAINT.bulb,
      });
  });
  part.join(own, { turn: [0, Math.PI / 2, 0] });
  bar(part, 'metal', [-0.75, 0, 0], [0.75, 0, 0], 0.13, STEEL, detail);
  return part;
}

/** Two brass balls on arms, which fly round on top of the boiler. */
function governor(detail: Detail): Part {
  const part = new Part();
  bar(part, 'gold', [0, 0, 0], [0, 1.15, 0], 0.05, PAINT.brass, detail);
  part.add('gold', new SphereGeometry(0.11, pick(detail, 12, 8, 5), pick(detail, 8, 6, 4)), {
    at: [0, 1.18, 0],
    colour: PAINT.brass,
  });
  for (const side of [-1, 1]) {
    bar(part, 'gold', [0, 1.05, 0], [side * 0.62, 0.55, 0], 0.03, PAINT.brass, detail);
    bar(part, 'gold', [0, 0.25, 0], [side * 0.32, 0.79, 0], 0.025, PAINT.brass, detail);
    part.add('gold', new SphereGeometry(0.17, pick(detail, 16, 10, 6), pick(detail, 12, 7, 4)), {
      at: [side * 0.66, 0.5, 0],
      colour: PAINT.brass,
    });
  }
  return part;
}

/** The piston: a steel drum with rings round its crown, and sixteen seats round its skirt. */
function carriage(detail: Detail): Part {
  const part = new Part();
  turned(
    part,
    'metal',
    [
      [0.55, 1.75],
      [0.55, -0.3],
      [1.8, -0.42],
      [2.26, -0.34],
      [2.26, -0.2],
      [2.1, -0.16],
      [1.8, 0.0],
      [1.82, 0.92],
      [1.98, 0.98],
      [1.98, 1.1],
      [1.92, 1.12],
      [1.92, 1.2],
      [1.98, 1.22],
      [1.98, 1.38],
      [1.92, 1.4],
      [1.92, 1.48],
      [1.98, 1.5],
      [1.98, 1.68],
      [1.9, 1.75],
      [0.55, 1.75],
    ],
    (_, y) => (y > 0.95 ? STEEL : y > -0.1 ? GREEN : IRON),
    detail,
    { sides: 56 },
  );
  for (const y of [1.44, 1.16]) hoopAt(part, 'gold', 1.93, 0.05, y, PAINT.brass, detail);
  hoopAt(part, 'gold', 2.27, 0.045, -0.27, PAINT.brass, detail);
  turned(
    part,
    'gold',
    [
      [0.55, 1.75],
      [0.95, 1.76],
      [0.92, 1.95],
      [0.55, 2.05],
    ],
    COPPER,
    detail,
    { sides: 32 },
  );
  bolts(part, 16, 1.45, 1.79, 0.1, detail);
  bulbRing(part, 2.0, 1.3, 36, 0.05, detail);
  seatRing(part, 16, 2.25, 0, (index) =>
    chair(
      {
        shell: index % 2 ? PAINT.red : CREAM,
        pad: index % 2 ? CREAM : GREEN,
        trim: PAINT.brass,
        bar: 'harness',
        high: 0.94,
      },
      detail,
    ),
  );
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  flywheel: flywheel(detail),
  governor: governor(detail),
  carriage: carriage(detail),
})) satisfies ModelSource;
