import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { soft } from '../kit/buildings.ts';
import { PAINT, lathe, tube } from '../kit/fairground.ts';
import {
  TURN,
  around,
  booth,
  bulbRing,
  bush,
  hoopAt,
  latheArc,
  panelledDrum,
  plot,
  put,
  round,
  shadedApart,
  stairs,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';

/** The top of the turning floor, as in the Ride's definition. */
const FLOOR = 0.4;
const MINT = '#a9dccb';
const ROSE = '#ec9fb4';
const SKY = '#8cc4e6';
const LEMON = '#f7d873';
const CHINA = '#fdf8ee';

/** A flower painted on china, facing +Z. */
function blossom(part: Part, at: Point, turn: Point, size: number, colour: string): void {
  const own = new Part();
  around(5, (angle) =>
    own.add('gloss', new SphereGeometry(0.5, 7, 5), {
      at: [Math.sin(angle) * 0.55, Math.cos(angle) * 0.55, 0],
      size: [1, 1, 0.24],
      colour,
    }),
  );
  own.add('gold', new SphereGeometry(0.34, 7, 5), {
    at: [0, 0, 0.06],
    size: [1, 1, 0.4],
    colour: PAINT.gold,
  });
  part.join(own, { at, turn, size });
}

/** A striped candy cane that holds up a lantern shaped like a tea light. */
function cane(part: Part, x: number, z: number, detail: Detail): void {
  const path: Point[] = [
    [x, 0.05, z],
    [x, 2.4, z],
    [x, 3.3, z],
    [x * 0.97, 3.75, z * 0.97],
    [x * 0.9, 3.85, z * 0.9],
    [x * 0.85, 3.6, z * 0.85],
    [x * 0.845, 3.35, z * 0.845],
  ];
  const sides = 8;
  for (const [colour, wanted] of [
    [PAINT.cream, 0],
    [ROSE, 1],
  ] as const) {
    part.add(
      'gloss',
      sweep({
        path,
        rows: pick(detail, 56, 24, 8),
        sides,
        radius: () => 0.095,
        twist: 5,
        only: (side) => Math.floor(side / 2) % 2 === wanted,
      }),
      { colour },
    );
  }
  part.add('bulb', new SphereGeometry(0.19, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
    at: [x * 0.845, 3.12, z * 0.845],
    colour: '#ffdf9e',
  });
  part.add('gold', new CylinderGeometry(0.09, 0.2, 0.12, pick(detail, 14, 8, 5)), {
    at: [x * 0.845, 3.31, z * 0.845],
    colour: PAINT.gold,
  });
}

/** A slice of sponge cake with cream, jam and a cherry. */
function cake(part: Part, at: Point, spin: number, size: number, detail: Detail): void {
  const own = new Part();
  const slice = (low: number, high: number, colour: string, out: number) =>
    own.add(
      'matte',
      new CylinderGeometry(
        1.5 + out,
        1.5 + out,
        high - low,
        pick(detail, 9, 5, 2),
        1,
        false,
        -0.36,
        0.72,
      ),
      { at: [0, (low + high) / 2, 0], colour },
    );
  slice(0, 0.32, '#e8b869', 0);
  slice(0.32, 0.4, '#c02f45', 0.03);
  slice(0.4, 0.5, CHINA, 0.05);
  slice(0.5, 0.82, '#e8b869', 0);
  slice(0.82, 0.94, ROSE, 0.05);
  if (detail < 2) {
    for (const angle of [-0.24, 0, 0.24]) {
      own.add('matte', new SphereGeometry(0.15, 12, 8), {
        at: round(angle, 1.3, 1.0),
        colour: CHINA,
      });
      own.add('gloss', new SphereGeometry(0.1, 12, 8), {
        at: round(angle, 1.3, 1.18),
        colour: PAINT.red,
      });
    }
    own.add('gloss', new CylinderGeometry(1.25, 1.05, 0.06, pick(detail, 36, 18, 8)), {
      at: [0, -0.03, 0.85],
      colour: CHINA,
    });
    own.add('gold', new TorusGeometry(1.25, 0.03, 6, 36), {
      at: [0, 0, 0.85],
      turn: [Math.PI / 2, 0, 0],
      colour: PAINT.gold,
    });
  }
  part.join(own, { at, turn: [0, spin, 0], size });
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 5, depth: 5, doors: [-3, 3], paving: '#93b98a', edge: '#efe3d0', paths: 1.1 },
    detail,
  );
  // The edge is a cake board with piped icing.
  part.add(
    'gloss',
    lathe(
      [
        [6.86, 0.06],
        [6.82, FLOOR - 0.03],
        [6.75, FLOOR + 0.01],
        [6.32, FLOOR + 0.01],
        [6.24, FLOOR - 0.02],
        [6.24, 0.12],
        [0, 0.12],
      ],
      pick(detail, 72, 36, 16),
    ),
    { colour: ROSE },
  );
  hoopAt(part, 'gold', 6.86, 0.035, FLOOR - 0.06, PAINT.gold, detail);
  if (detail < 2) {
    around(detail === 0 ? 72 : 36, (angle, index) => {
      part.add('gloss', new SphereGeometry(0.2, detail === 0 ? 8 : 5, detail === 0 ? 6 : 4), {
        at: round(angle, 6.86, 0.14),
        size: [1.35, 1, 0.8],
        turn: [0, angle, 0],
        colour: index % 2 ? CHINA : '#f9dfe6',
      });
    });
  }
  bulbRing(part, 6.79, FLOOR + 0.03, 64, 0.04, detail);
  for (const x of [-3, 3]) {
    stairs(part, { x, front: 7.0, back: 6.15, top: FLOOR, width: 1.6 }, PAINT.oak, detail);
  }
  for (const [x, z] of [
    [-6.2, -6.2],
    [6.2, -6.2],
    [-6.6, 0.4],
    [6.6, 0.4],
    [0, 6.75],
  ] as const) {
    if (x === 0 || z === 0.4) continue;
    cane(part, x, z, detail);
  }
  cane(part, -5.9, 5.9, detail);
  cake(part, [6.2, 0.12, 5.6], -0.75, 0.75, detail);
  put(part, booth({ wall: SKY, roof: ROSE, trim: CHINA }, detail), [5.0, 0.02, -6.35], 2.7, 0.75);
  // Sugar lumps, stacked in a corner.
  for (const [x, y, z, spin] of [
    [-5.0, 0.36, -6.5, 0.3],
    [-4.35, 0.36, -6.6, -0.2],
    [-4.72, 0.92, -6.5, 0.6],
  ] as const) {
    part.add('matte', soft([0.56, 0.56, 0.56], 0.06, detail), {
      at: [x, y, z],
      turn: [0, spin, 0],
      colour: '#fffdf6',
    });
  }
  bush(part, [6.5, 0.05, -4.6], 0.8, '#5c9a58', detail, ROSE);
  bush(part, [-6.6, 0.05, -4.8], 0.8, '#5c9a58', detail, LEMON);
  bush(part, [-6.7, 0.05, 4.6], 0.65, '#5c9a58', detail, CHINA);
  return part;
}

/** The teapot that pours over the middle of the floor. */
function teapot(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 48, 24, 12);
  part.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [0.52, 0],
        [0.56, 0.08],
        [0.95, 0.3],
        [1.12, 0.62],
        [1.12, 0.85],
        [0.98, 1.18],
        [0.66, 1.38],
        [0.6, 1.44],
      ],
      sides,
    ),
    { colour: (_, y) => (y < 0.2 ? SKY : y > 1.3 ? SKY : CHINA) },
  );
  part.add(
    'gloss',
    lathe(
      [
        [0.66, 1.42],
        [0.62, 1.5],
        [0.4, 1.66],
        [0.14, 1.74],
        [0, 1.75],
      ],
      sides,
    ),
    { colour: ROSE },
  );
  part.add('gold', new SphereGeometry(0.14, pick(detail, 16, 9, 6), pick(detail, 12, 7, 4)), {
    at: [0, 1.86, 0],
    colour: PAINT.gold,
  });
  part.add(
    'gloss',
    sweep({
      path: [
        [0.95, 0.5, 0],
        [1.35, 0.62, 0],
        [1.62, 1.02, 0],
        [1.92, 1.42, 0],
      ],
      rows: pick(detail, 20, 10, 4),
      sides: pick(detail, 14, 8, 5),
      radius: (along) => 0.25 - along * 0.13,
    }),
    { colour: CHINA },
  );
  part.add(
    'gloss',
    tube(
      [
        [-0.95, 1.15, 0],
        [-1.45, 1.22, 0],
        [-1.68, 0.86, 0],
        [-1.45, 0.42, 0],
        [-1.0, 0.36, 0],
      ],
      0.09,
      detail,
    ),
    { colour: SKY },
  );
  for (const [y, radius] of [
    [0.08, 0.56],
    [1.42, 0.64],
  ] as const) {
    part.add('gold', new TorusGeometry(radius, 0.035, 6, sides), {
      at: [0, y, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: PAINT.gold,
    });
  }
  if (detail === 2) return part;
  around(6, (angle, index) => {
    if (index % 3 === 0) return;
    blossom(
      part,
      round(angle + Math.PI / 2, 1.13, 0.72),
      [0, angle + Math.PI / 2, 0],
      0.2,
      [ROSE, LEMON, PAINT.red][index % 3] as string,
    );
  });
  return part;
}

/** The turning floor. It is measured from its own top. */
function deck(detail: Detail): Part {
  const part = new Part();
  const slices = 24;
  for (let index = 0; index < slices; index++) {
    const start = (index / slices) * TURN;
    part.add(
      'gloss',
      new CylinderGeometry(6.2, 6.2, 0.08, pick(detail, 3, 2, 1), 1, false, start, TURN / slices),
      { at: [0, -0.04, 0], colour: index % 2 ? '#fbeed5' : MINT },
    );
  }
  hoopAt(part, 'gold', 6.17, 0.03, 0.005, PAINT.gold, detail);
  // A tall cake stand carries the teapot, clear of everybody's heads.
  panelledDrum(
    part,
    { radius: 0.46, bottom: 0, top: 0.8, panels: 6, colours: [ROSE, CHINA] },
    detail,
  );
  part.add(
    'gloss',
    lathe(
      [
        [0.42, 0.8],
        [0.24, 1.0],
        [0.18, 1.7],
        [0.24, 2.3],
        [0.5, 2.62],
        [1.25, 2.74],
        [1.34, 2.82],
        [1.28, 2.86],
        [0, 2.86],
      ],
      pick(detail, 40, 20, 10),
    ),
    { colour: (_, y) => (y > 2.65 ? CHINA : y > 1.6 && y < 1.8 ? PAINT.gold : MINT) },
  );
  bulbRing(part, 1.34, 2.82, 26, 0.045, detail);
  put(part, teapot(detail), [0, 2.86, 0], 0.4);
  return part;
}

/** A lace doily on a round table, which turns with four cups on it. */
function table(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 56, 28, 14);
  part.add('gloss', new CylinderGeometry(2.62, 2.66, 0.09, sides), {
    at: [0, -0.045, 0],
    colour: SKY,
  });
  part.add('gloss', new CylinderGeometry(2.4, 2.4, 0.02, sides), {
    at: [0, 0.008, 0],
    colour: CHINA,
  });
  hoopAt(part, 'gold', 2.65, 0.03, -0.03, PAINT.gold, detail);
  if (detail < 2) {
    around(28, (angle) => {
      part.add('gloss', new CylinderGeometry(0.2, 0.2, 0.02, 10), {
        at: round(angle, 2.38, 0.009),
        colour: CHINA,
      });
    });
    around(28, (angle, index) => {
      part.add('gloss', new CylinderGeometry(0.06, 0.06, 0.012, 7), {
        at: round(angle, 2.42, 0.02),
        colour: index % 2 ? ROSE : SKY,
      });
    });
    around(4, (angle) => {
      blossom(part, round(angle + TURN / 8, 2.0, 0.025), [-Math.PI / 2, 0, angle], 0.16, ROSE);
    });
    blossom(part, [0, 0.025, 0], [-Math.PI / 2, 0, 0], 0.3, LEMON);
  }
  return part;
}

/** A cup and saucer. The way in is at -Z, and the handle is at the back. */
function cup(main: string, flower: string, detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 40, 20, 10);
  part.add(
    'gloss',
    lathe(
      [
        [0.4, 0.01],
        [0.75, 0.02],
        [1.03, 0.1],
        [1.05, 0.13],
        [1.0, 0.13],
        [0.7, 0.07],
        [0, 0.07],
      ],
      sides,
    ),
    { colour: (x, _, z) => (Math.hypot(x, z) > 0.9 ? main : CHINA) },
  );
  // The wall of the cup, outside and then inside, with a gap to get in.
  const half = Math.PI - 0.36;
  part.add(
    'gloss',
    latheArc(
      [
        [0.56, 0.08],
        [0.62, 0.14],
        [0.79, 0.3],
        [0.88, 0.55],
        [0.9, 0.8],
        [0.95, 1.05],
        [0.96, 1.08],
        [0.92, 1.09],
        [0.86, 0.82],
        [0.84, 0.55],
        [0.76, 0.34],
        [0.55, 0.16],
      ],
      sides,
      half,
    ),
    { colour: (x, y, z) => (Math.hypot(x, z) > 0.865 && y < 1.04 && y > 0.2 ? main : CHINA) },
  );
  part.add(
    'cloth',
    latheArc(
      [
        [0.42, 0.16],
        [0.4, 0.42],
        [0.46, 0.5],
        [0.84, 0.48],
      ],
      sides,
      half - 0.05,
    ),
    { colour: flower },
  );
  part.add('gloss', new CylinderGeometry(0.72, 0.66, 0.05, sides), {
    at: [0, 0.14, 0],
    colour: CHINA,
  });
  // The wheel in the middle, which riders turn to spin the cup.
  part.add('gold', new CylinderGeometry(0.04, 0.06, 0.66, pick(detail, 12, 7, 4)), {
    at: [0, 0.45, 0],
    colour: PAINT.brass,
  });
  part.add('gloss', new CylinderGeometry(0.19, 0.17, 0.05, pick(detail, 28, 14, 8)), {
    at: [0, 0.8, 0],
    colour: main,
  });
  if (detail === 2) return part;
  part.add('gold', new TorusGeometry(0.19, 0.022, 7, 28), {
    at: [0, 0.82, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.gold,
  });
  const lip = Array.from({ length: 25 }, (_, index) =>
    round(((index - 12) / 12) * half, 0.945, 1.085),
  );
  part.add('gold', tube(lip, 0.026, 1), { colour: PAINT.gold });
  for (const side of [-1, 1]) {
    part.add(
      'gold',
      tube(
        [
          round(side * half, 0.945, 1.085),
          round(side * half, 0.88, 0.6),
          round(side * half, 0.62, 0.14),
        ],
        0.026,
        1,
      ),
      { colour: PAINT.gold },
    );
  }
  part.add(
    'gloss',
    tube(
      [
        [0, 0.86, 0.84],
        [0, 0.88, 1.0],
        [0, 0.66, 1.05],
        [0, 0.44, 0.94],
        [0, 0.42, 0.8],
      ],
      0.036,
      detail,
    ),
    { colour: CHINA },
  );
  for (const angle of [0.75, -0.75, 1.65, -1.65, 2.35, -2.35]) {
    blossom(part, round(angle, 0.885, 0.66), [0.06, angle, 0], 0.13, flower);
  }
  return part;
}

const CUPS = [
  [ROSE, '#c2476b'],
  [SKY, LEMON],
  [LEMON, '#d9763c'],
  [MINT, ROSE],
] as const;

export default shadedApart((detail) => ({
  static: base(detail),
  deck: deck(detail),
  table: table(detail),
  ...Object.fromEntries(
    CUPS.map(([main, flower], index) => [`cup-${index}`, cup(main, flower, detail)]),
  ),
})) satisfies ModelSource;
