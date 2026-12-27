import { ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { cutout, polygon, soft } from '../kit/buildings.ts';
import { PAINT, bar, lathe, tube } from '../kit/fairground.ts';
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
  star,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { lettering } from '../kit/round.ts';
import { blend, carve, egg, limb, sculpt } from '../kit/sculpt.ts';
import { inlay, platform, tubeArm } from '../kit/spinners.ts';

/** As in the Ride's definition: the floor, the hinges, and the length of an arm. */
const FLOOR = 0.3;
const HUB = { radius: 1.35, height: 2.35 };
const ARM = 5.3;

const RED = '#cf2f2a';
const ORANGE = '#f08a2a';
const WHITE = '#f7f6f1';
const CHROME = '#ced7dd';
const TARMAC = '#4d525a';
const NAVY = '#22375c';

interface Livery {
  readonly body: string;
  readonly flash: string;
  readonly wing: string;
}

/** The outline of one swept wing, seen from above. It starts at the body and reaches out to +X. */
const swept = (reach: number, root: number, tip: number, sweepBack: number) =>
  polygon([
    [0, root / 2],
    [reach, root / 2 - sweepBack],
    [reach + 0.04, root / 2 - sweepBack - tip * 0.6],
    [reach - 0.06, root / 2 - sweepBack - tip],
    [0, -root / 2],
  ]);

/** Wings, tail and fin, which the cars and the display jets share. */
function surfaces(part: Part, { flash, wing }: Livery, y: number, detail: Detail): void {
  for (const side of [-1, 1]) {
    const lay = (
      shape: ReturnType<typeof swept>,
      at: Point,
      lift: number,
      colour: string,
      thick = 0.06,
    ) =>
      part.add('gloss', cutout(shape, thick, detail, 1), {
        at,
        // The outline's own Y becomes forwards, which is -Z.
        turn: [-Math.PI / 2, 0, lift * side],
        size: [side, 1, 1],
        colour,
      });
    // A reflected shape would be inside out, so the left wing is turned over instead.
    if (side === 1) {
      lay(swept(0.72, 1.15, 0.36, 0.62), [0.26, y - 0.06, 0.18], -0.05, wing);
      lay(swept(0.36, 0.5, 0.2, 0.24), [0.2, y + 0.08, 1.18], 0, wing, 0.045);
      lay(swept(0.72, 0.16, 0.1, 0.62), [0.265, y - 0.045, -0.3], -0.05, flash);
    } else {
      for (const [shape, at, colour, thick] of [
        [swept(0.72, 1.15, 0.36, 0.62), [-0.26, y, 0.18], wing, 0.06],
        [swept(0.36, 0.5, 0.2, 0.24), [-0.2, y + 0.125, 1.18], wing, 0.045],
        [swept(0.72, 0.16, 0.1, 0.62), [-0.265, y + 0.015, -0.3], flash, 0.06],
      ] as const) {
        part.add('gloss', cutout(shape, thick, detail, 1), {
          at: [at[0], at[1], at[2]],
          turn: [-Math.PI / 2, Math.PI, 0],
          colour,
        });
      }
    }
    // Pods on the tips of the wings.
    part.add(
      'gloss',
      lathe(
        [
          [0, -0.42],
          [0.05, -0.3],
          [0.065, 0],
          [0.05, 0.26],
          [0, 0.34],
        ],
        pick(detail, 12, 7, 4),
      ),
      {
        at: [side * 1.0, y - 0.03, 0.52],
        turn: [-Math.PI / 2, 0, 0],
        colour: flash,
      },
    );
  }
  const fin = polygon([
    [0.62, 0],
    [-0.02, 0.62],
    [-0.28, 0.62],
    [-0.16, 0],
  ]);
  part.add('gloss', cutout(fin, 0.06, detail, 1), {
    at: [0.03, y + 0.26, 1.18],
    turn: [0, Math.PI / 2, 0],
    colour: flash,
  });
}

/** A two-seat jet that faces -Z. The arm holds it up from below. */
function jet(livery: Livery, number: string, detail: Detail): Part {
  const { body, flash } = livery;
  const part = new Part();
  const cell = pick(detail, 0.045, 0.078, 0.2);
  const cockpit = (z: number) => egg([0, 0.95, z], [0.25, 0.42, 0.32]);
  const form = carve(
    0.03,
    blend(
      0.1,
      limb([0, 0.54, -0.8], [0, 0.6, 1.1], 0.33, 0.31),
      limb([0, 0.54, -0.8], [0, 0.48, -1.62], 0.31, 0.05),
      egg([0, 0.86, 0.9], [0.2, 0.2, 0.46]),
      limb([0.3, 0.56, -0.24], [0.27, 0.58, 0.9], 0.17, 0.15),
      limb([-0.3, 0.56, -0.24], [-0.27, 0.58, 0.9], 0.17, 0.15),
    ),
    cockpit(-0.45),
    cockpit(0.42),
  );
  part.add(
    'gloss',
    sculpt(form, [-0.56, 0.12, -1.75], [0.56, 1.2, 1.5], cell, (x, y, z) => {
      const nearest = Math.min(Math.abs(z + 0.45), Math.abs(z - 0.42));
      if (
        Math.abs(x) < 0.24 &&
        nearest < 0.31 &&
        y > 0.52 &&
        y < 0.88 &&
        Math.hypot(x / 0.25, (y - 0.95) / 0.42, nearest / 0.32) < 1.05
      )
        return '#4a3a30';
      if (z < -1.25) return flash;
      return y < 0.42 ? CHROME : body;
    }),
  );
  surfaces(part, livery, 0.6, detail);
  // Dark mouths on the two air intakes.
  for (const side of [-1, 1]) {
    part.add('metal', new CylinderGeometry(0.14, 0.12, 0.06, pick(detail, 16, 9, 6)), {
      at: [side * 0.32, 0.56, -0.4],
      turn: [Math.PI / 2, 0, 0],
      colour: '#24282e',
    });
    if (detail < 2) {
      part.add('metal', new TorusGeometry(0.145, 0.024, 7, 18), {
        at: [side * 0.32, 0.56, -0.42],
        colour: CHROME,
      });
      lettering(
        part,
        number,
        {
          at: [side * 0.478, 0.62, 0.42],
          turn: (side * Math.PI) / 2,
          height: 0.2,
          colour: flash,
          material: 'gloss',
        },
        detail,
      );
    }
  }
  // The jet pipe. The fan inside it is a part of its own.
  part.add(
    'metal',
    lathe(
      [
        [0.27, 0],
        [0.3, 0.06],
        [0.27, 0.3],
        [0.23, 0.3],
        [0.24, 0.02],
        [0, 0.0],
      ],
      pick(detail, 26, 13, 7),
    ),
    {
      at: [0, 0.6, 1.32],
      turn: [Math.PI / 2, 0, 0],
      colour: '#6b7178',
    },
  );
  bar(part, 'metal', [0, 0, 0], [0, 0.35, 0], 0.08, PAINT.steel, detail);
  if (detail === 2) return part;
  for (const z of [-0.45, 0.42]) {
    // Padding round the cockpit, a wind screen and a stick.
    part.add(
      'cloth',
      tube(
        Array.from({ length: 14 }, (_, index): Point => {
          const [x, , dz] = round((index / 14) * TURN, 1, 0);
          return [x * 0.235, 0.895 - Math.abs(x) * 0.06, z + dz * 0.29];
        }),
        0.028,
        1,
        true,
      ),
      { colour: '#2b2e34' },
    );
    part.add(
      'glass',
      new SphereGeometry(0.28, pick(detail, 18, 10, 6), 8, Math.PI, Math.PI, 0.35, 1.1),
      {
        at: [0, 0.88, z - 0.14],
        size: [0.85, 0.95, 0.8],
        colour: '#a9d4e6',
      },
    );
    bar(part, 'metal', [0, 0.72, z - 0.2], [0, 0.88, z - 0.24], 0.014, PAINT.iron, 1);
  }
  part.add('metal', new CylinderGeometry(0.012, 0.012, 0.3, 6), {
    at: [0, 0.48, -1.78],
    turn: [Math.PI / 2, 0, 0],
    colour: CHROME,
  });
  for (const side of [-1, 1]) {
    part.add('bulb', new SphereGeometry(0.05, 9, 6), {
      at: [side * 1.0, 0.57, 0.08],
      colour: PAINT.bulb,
    });
  }
  part.add('bulb', new SphereGeometry(0.045, 9, 6), { at: [0, 1.5, 1.4], colour: PAINT.bulb });
  return part;
}

/** Blades round a glowing cone, inside the jet pipe. */
function turbine(detail: Detail): Part {
  const part = new Part();
  part.add(
    'glow',
    lathe(
      [
        [0.2, 0],
        [0.13, 0.1],
        [0.05, 0.3],
        [0, 0.42],
      ],
      pick(detail, 18, 10, 6),
    ),
    {
      at: [0, 0, 0.02],
      turn: [Math.PI / 2, 0, 0],
      colour: '#ff9a3a',
    },
  );
  if (detail === 2) return part;
  for (let blade = 0; blade < 9; blade++) {
    const angle = (blade / 9) * TURN;
    part.box(
      'metal',
      [0.05, 0.13, 0.012],
      {
        at: [Math.sin(angle) * 0.155, Math.cos(angle) * 0.155, 0.05],
        turn: [0, 0.7, -angle],
        colour: CHROME,
      },
      9,
    );
  }
  return part;
}

/** Three jets that climb from one runway and burst apart, each with a trail of coloured smoke. */
function burst(part: Part, detail: Detail): void {
  const sides = pick(detail, 48, 24, 12);
  part.add(
    'gloss',
    lathe(
      [
        [2.05, FLOOR],
        [2.0, FLOOR + 0.22],
        [1.5, FLOOR + 0.42],
        [1.1, FLOOR + 0.6],
        [0.95, 1.75],
        [0.95, 2.9],
        [1.15, 3.0],
        [1.2, 3.2],
        [1.0, 3.35],
        [0, 3.4],
      ],
      sides,
    ),
    { colour: (_, y) => (y < 0.6 ? RED : y > 2.95 ? RED : WHITE) },
  );
  for (const [y, radius] of [
    [FLOOR + 0.22, 2.0],
    [3.1, 1.19],
  ] as const) {
    hoopAt(part, 'metal', radius, 0.045, y, CHROME, detail);
  }
  bulbRing(part, 1.78, FLOOR + 0.38, 30, 0.05, detail);
  bulbRing(part, 1.22, 3.2, 22, 0.05, detail);
  const trails: readonly (readonly [string, Livery])[] = [
    [RED, { body: WHITE, flash: RED, wing: RED }],
    [WHITE, { body: RED, flash: WHITE, wing: CHROME }],
    [ORANGE, { body: NAVY, flash: ORANGE, wing: ORANGE }],
  ];
  trails.forEach(([smoke, livery], index) => {
    const start = (index / 3) * TURN;
    // Round each other on the way up, and then outwards.
    const path = Array.from({ length: 20 }, (_, step): Point => {
      const share = step / 19;
      const spread = Math.max(0, share - 0.62) / 0.38;
      return round(
        start + share * 4.4,
        0.62 - share * 0.26 + spread ** 1.7 * 2.0,
        3.2 + share * 6.6 - spread ** 2.4 * 0.75,
      );
    });
    const thick = (along: number) => 0.3 - along * 0.2;
    part.add(
      'matte',
      sweep({
        path,
        rows: pick(detail, 90, 40, 10),
        sides: pick(detail, 16, 9, 5),
        radius: (along, side, row) => thick(along) * (1 + 0.13 * Math.sin(row * 0.9 + side * 0.8)),
      }),
      { colour: smoke },
    );
    const [last, before] = [path.at(-1) as Point, path.at(-2) as Point];
    const way = [last[0] - before[0], last[1] - before[1], last[2] - before[2]] as const;
    const size = Math.hypot(...way);
    const own = new Part();
    const small = detail === 0 ? 1 : 2;
    own.add(
      'gloss',
      lathe(
        [
          [0, -1.55],
          [0.09, -1.3],
          [0.24, -0.7],
          [0.29, 0],
          [0.27, 0.9],
          [0.2, 1.3],
          [0, 1.3],
        ],
        pick(detail, 22, 12, 7),
      ),
      {
        at: [0, 0, 0],
        turn: [Math.PI / 2, 0, 0],
        colour: livery.body,
      },
    );
    own.add('glass', new SphereGeometry(0.24, pick(detail, 16, 9, 6), pick(detail, 10, 6, 4)), {
      at: [0, 0.2, -0.5],
      size: [0.75, 0.75, 1.7],
      colour: '#a9d4e6',
    });
    surfaces(own, livery, 0, small);
    part.join(own, {
      at: [
        last[0] + (way[0] / size) * 0.95,
        last[1] + (way[1] / size) * 0.95,
        last[2] + (way[2] / size) * 0.95,
      ],
      turn: [Math.asin(way[1] / size), Math.atan2(-way[0], -way[2]), 0],
      size: 0.72,
    });
  });
}

/** A soft cone in red and white, as tall as a house, for pilots to race round. */
function pylon(part: Part, at: Point, high: number, detail: Detail): void {
  const bands = 7;
  const width = (y: number) => 0.62 * (1 - y / (high * 1.06)) + 0.05;
  for (let band = 0; band < bands; band++) {
    const [low, top] = [(band / bands) * high, ((band + 1) / bands) * high];
    part.add(
      'gloss',
      new CylinderGeometry(width(top), width(low), top - low, pick(detail, 24, 12, 7), 1, true),
      {
        at: [at[0], at[1] + (low + top) / 2, at[2]],
        colour: band % 2 ? WHITE : RED,
      },
    );
  }
  part.add('gloss', new SphereGeometry(width(high), 12, 8), {
    at: [at[0], at[1] + high, at[2]],
    colour: RED,
  });
  part.add('bulb', new SphereGeometry(0.1, pick(detail, 12, 8, 5), pick(detail, 8, 6, 4)), {
    at: [at[0], at[1] + high + 0.12, at[2]],
    colour: PAINT.bulb,
  });
  part.add('matte', new CylinderGeometry(0.8, 0.86, 0.14, pick(detail, 24, 12, 7)), {
    at: [at[0], at[1] + 0.06, at[2]],
    colour: TARMAC,
  });
}

function base(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      width: 6,
      depth: 6,
      door: 4.5,
      paving: '#86a765',
      edge: '#dcd8cc',
      radius: 8.0,
      top: FLOOR,
      side: NAVY,
      floor: TARMAC,
      trim: CHROME,
      bulbs: 90,
    },
    detail,
  );
  // Red and white kerbs, a dashed line round the course, and a chequered start.
  const kerbs = pick(detail, 72, 72, 30);
  for (let index = 0; index < kerbs; index++) {
    const from = (index / kerbs) * TURN;
    const colour = index % 2 ? RED : WHITE;
    inlay(
      part,
      'gloss',
      { inner: 7.62, outer: 7.94, from, to: from + TURN / kerbs, y: FLOOR + 0.012, colour },
      detail,
    );
    if (index % 2 && detail < 2) {
      inlay(
        part,
        'gloss',
        { inner: 5.86, outer: 5.98, from, to: from + TURN / kerbs, y: FLOOR + 0.01, colour: WHITE },
        detail,
      );
    }
    if (index % 2 === 0) continue;
    inlay(
      part,
      'gloss',
      { inner: 3.6, outer: 3.8, from, to: from + TURN / kerbs, y: FLOOR + 0.01, colour: ORANGE },
      detail,
    );
  }
  if (detail < 2) {
    for (let row = 0; row < 12; row++) {
      for (let column = 0; column < 4; column++) {
        if ((row + column) % 2) continue;
        const wide = 0.052;
        inlay(
          part,
          'gloss',
          {
            inner: 3.9 + row * 0.3,
            outer: 4.2 + row * 0.3,
            from: (column - 2) * wide,
            to: (column - 1) * wide,
            y: FLOOR + 0.014,
            colour: WHITE,
          },
          detail,
        );
      }
    }
    // Arrows show which way round to go: anticlockwise, seen from above.
    for (const angle of [1.1, 2.1, 3.14, 4.2, 5.2]) {
      const arrow = polygon([
        [-0.7, -0.13],
        [0.1, -0.13],
        [0.1, -0.36],
        [0.75, 0],
        [0.1, 0.36],
        [0.1, 0.13],
        [-0.7, 0.13],
      ]);
      const own = new Part();
      own.add('gloss', cutout(arrow, 0.012, detail, 1), {
        turn: [-Math.PI / 2, 0, 0],
        colour: WHITE,
      });
      part.join(own, { at: round(angle, 4.8, FLOOR), turn: [0, angle, 0] });
    }
  }
  burst(part, detail);
  pylon(part, [-7.7, 0.08, -7.6], 4.4, detail);
  pylon(part, [7.7, 0.08, -7.6], 4.4, detail);
  pylon(part, [7.8, 0.08, 7.6], 3.0, detail);
  // A board with the name, between two of the pylons.
  const board = new Part();
  for (const x of [-1.9, 1.9]) bar(board, 'metal', [x, 0, 0], [x, 2.3, 0], 0.07, CHROME, detail);
  board.add('gloss', soft([4.4, 0.95, 0.14], 0.05, detail), { at: [0, 2.35, 0], colour: NAVY });
  for (const face of [0, Math.PI]) {
    const own = new Part();
    lettering(
      own,
      'JET CIRCUIT',
      { at: [0, 2.35, 0.09], height: 0.46, colour: WHITE, material: 'gloss' },
      detail,
    );
    if (detail < 2) {
      for (const y of [1.93, 2.77]) {
        for (let index = 0; index < pick(detail, 15, 9, 0); index++) {
          own.add('bulb', new SphereGeometry(0.045, 7, 5), {
            at: [(index / (pick(detail, 15, 9, 2) - 1) - 0.5) * 4.1, y, 0.08],
            colour: PAINT.bulb,
          });
        }
      }
    }
    board.join(own, { turn: [0, face, 0] });
  }
  part.join(board, { at: [0, 0.05, -8.45] });
  // Spare wheels and a tool chest.
  for (const [x, y, z] of [
    [-8.0, 0.2, 5.4],
    [-8.0, 0.44, 5.4],
    [-7.9, 0.68, 5.45],
  ] as const) {
    part.add(
      'matte',
      new TorusGeometry(0.27, 0.12, pick(detail, 10, 6, 4), pick(detail, 26, 14, 8)),
      { at: [x, y, z], turn: [Math.PI / 2, 0, 0], colour: '#2b2d31' },
    );
  }
  part.add('gloss', soft([0.9, 0.75, 0.5], 0.04, detail), {
    at: [8.05, 0.46, -5.6],
    turn: [0, -0.3, 0],
    colour: RED,
  });
  put(part, booth({ wall: RED, roof: NAVY, trim: WHITE }, detail), [-7.7, 0.02, 7.6], 0.7, 0.85);
  bush(part, [-8.1, 0.05, -5.8], 0.72, '#4c8a3c', detail, WHITE);
  bush(part, [8.15, 0.05, 5.6], 0.7, '#4c8a3c', detail, ORANGE);
  part.add('gloss', new ConeGeometry(0.22, 0.6, pick(detail, 16, 9, 6)), {
    at: [-5.9, 0.4, 8.2],
    colour: ORANGE,
  });
  part.add('gloss', new ConeGeometry(0.22, 0.6, pick(detail, 16, 9, 6)), {
    at: [5.9, 0.4, 8.2],
    colour: ORANGE,
  });
  return part;
}

function hub(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 48, 24, 12);
  part.add('gloss', new CylinderGeometry(1.14, 1.14, 0.5, sides), {
    at: [0, HUB.height, 0],
    colour: NAVY,
  });
  for (const y of [-0.26, 0.26]) hoopAt(part, 'metal', 1.15, 0.05, HUB.height + y, CHROME, detail);
  around(10, (angle, index) => {
    for (const side of [-1, 1]) {
      part.add('metal', soft([0.06, 0.4, 0.42], 0.025, detail), {
        at: [
          Math.sin(angle) * 1.28 + Math.cos(angle) * side * 0.22,
          HUB.height,
          Math.cos(angle) * 1.28 - Math.sin(angle) * side * 0.22,
        ],
        turn: [0, angle, 0],
        colour: CHROME,
      });
    }
    if (detail === 2) return;
    part.add('gloss', star(5, 0.13, 0.055, 0.03), {
      at: round(angle + TURN / 20, 1.15, HUB.height),
      turn: [0, angle + TURN / 20, 0],
      colour: index % 2 ? ORANGE : WHITE,
    });
  });
  return part;
}

/** A slim white arm in a fairing. */
function arm(detail: Detail): Part {
  const part = new Part();
  tubeArm(
    part,
    { long: ARM, thick: 0.12, colour: WHITE, trim: RED, bulbs: pick(detail, 12, 6, 0) },
    detail,
  );
  bar(part, 'metal', [0, -0.24, -0.2], [0, -0.09, -ARM + 0.3], 0.04, CHROME, detail);
  const fairing = polygon([
    [0, 0.06],
    [1.7, 0.02],
    [1.5, -0.12],
    [0, -0.3],
  ]);
  part.add('gloss', cutout(fairing, 0.07, detail, 1), {
    at: [-0.035, -0.02, -0.25],
    turn: [0, Math.PI / 2, 0],
    colour: RED,
  });
  return part;
}

const LIVERIES: readonly (readonly [Livery, string])[] = [
  [{ body: RED, flash: WHITE, wing: WHITE }, 'A'],
  [{ body: '#e9edef', flash: NAVY, wing: CHROME }, 'B'],
  [{ body: ORANGE, flash: NAVY, wing: WHITE }, 'C'],
  [{ body: NAVY, flash: ORANGE, wing: CHROME }, 'D'],
  [{ body: '#2c8f86', flash: WHITE, wing: '#e9edef' }, 'E'],
];

export default shadedApart((detail) => ({
  static: base(detail),
  hub: hub(detail),
  arm: arm(detail),
  ...Object.fromEntries(
    LIVERIES.map(([livery, number], index) => [`car-${index}`, jet(livery, number, detail)]),
  ),
  turbine: turbine(detail),
})) satisfies ModelSource;
