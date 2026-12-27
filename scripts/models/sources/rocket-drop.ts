import { CylinderGeometry, SphereGeometry } from 'three';
import { cutout, smooth, soft } from '../kit/buildings.ts';
import { PAINT, bar, lathe, rounded, sheet } from '../kit/fairground.ts';
import {
  TURN,
  around,
  booth,
  bulbLine,
  bulbRing,
  chair,
  plot,
  put,
  round,
  seatRing,
  shadedApart,
  star,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { boarding, mast, nameBoard, porthole, puffs, turned } from '../kit/thrills.ts';

/** Where the track ends, as in the Ride's definition. The great rocket stands on top of it. */
const TRACK = 21.6;
const PLATFORM = 0.5;
const WHITE = '#f4f1e8';
const RED = '#d23a2a';
const NAVY = '#223a63';
const STEEL = '#aeb7c0';

const mix = (from: readonly number[], to: readonly number[], share: number): string =>
  `rgb(${from.map((value, index) => Math.round(value + ((to[index] as number) - value) * share)).join(',')})`;
/** From white heat under the rocket to a deep orange at the ground. */
const heat = (share: number): string =>
  share > 0.6
    ? mix([255, 190, 60], [255, 246, 196], (share - 0.6) / 0.4)
    : mix([232, 74, 26], [255, 190, 60], share / 0.6);

/** The column of fire that the rocket stands on, with rails up it for the carriage. */
function flames(part: Part, detail: Detail): void {
  const [across, along] = [pick(detail, 48, 24, 10), pick(detail, 90, 36, 8)];
  part.add(
    'glow',
    sheet(across, along, (u, v) => {
      const angle = u * TURN;
      // Tongues that lick downwards, each side of the last.
      const lick = Math.abs(Math.sin(angle * 4 + v * 9)) * 0.5 + Math.sin(angle * 3 - v * 23) * 0.2;
      const radius = 0.66 + lick * 0.3 + (1 - v) * 0.06;
      return round(angle, radius, 0.4 + v * (TRACK + 0.05));
    }),
    {
      colour: (x, y, z) =>
        heat(Math.min(1, Math.max(0, y / TRACK + (Math.hypot(x, z) - 0.8) * -0.9))),
    },
  );
  around(4, (angle) => {
    const [x, , z] = round(angle + TURN / 8, 1.12, 0);
    bar(part, 'metal', [x, 0.4, z], [x, TRACK + 0.2, z], 0.07, STEEL, detail === 0 ? 1 : detail);
  });
  for (let hoop = 1; hoop < pick(detail, 13, 13, 5); hoop++) {
    const y = (hoop * TRACK) / pick(detail, 13, 13, 5);
    part.add('metal', new CylinderGeometry(1.16, 1.16, 0.1, pick(detail, 32, 16, 8), 1, true), {
      at: [0, y, 0],
      colour: STEEL,
    });
    part.add('metal', new CylinderGeometry(1.05, 1.05, 0.1, pick(detail, 32, 16, 8), 1, true), {
      at: [0, y, 0],
      size: [-1, 1, 1],
      colour: STEEL,
    });
  }
}

/** The rocket itself, with four swept fins, round windows and a red nose. */
function rocket(part: Part, detail: Detail): void {
  const own = new Part();
  // The bell of its engine, white hot inside.
  turned(
    own,
    'metal',
    [
      [0.62, 1.2],
      [0.75, 0.85],
      [1.05, 0.4],
      [1.3, 0],
      [1.2, 0],
      [0.6, 0.6],
    ],
    '#5c636b',
    detail,
    { sides: 40 },
  );
  own.add('glow', new CylinderGeometry(1.16, 0.9, 0.1, pick(detail, 32, 16, 8)), {
    at: [0, 0.1, 0],
    colour: '#fff3c0',
  });
  const outline: [number, number][] = [
    [0.7, 1.0],
    [1.1, 1.25],
    [1.45, 1.9],
    [1.68, 2.9],
    [1.74, 3.9],
    [1.66, 4.9],
    [1.45, 5.9],
    [1.38, 6.15],
    [1.05, 7.0],
    [0.62, 7.75],
    [0.25, 8.25],
    [0.1, 8.4],
    [0, 8.42],
  ];
  turned(
    own,
    'gloss',
    outline,
    (_, y) => {
      return y > 6.1 || y < 1.95 ? RED : WHITE;
    },
    detail,
    {
      sides: 48,
      hoops: [
        [1.46, 1.92],
        [1.69, 2.92],
        [1.67, 4.92],
        [1.39, 6.14],
      ],
      thick: 0.055,
    },
  );
  if (detail < 2) {
    // The chequers are panels of their own, so that their edges are sharp.
    around(12, (angle) => {
      own.add('gloss', new CylinderGeometry(1.72, 1.5, 0.96, 4, 1, true, angle, TURN / 24), {
        at: [0, 2.42, 0],
        colour: NAVY,
      });
    });
  }
  around(3, (angle, index) => {
    const lean = 0.06;
    porthole(
      own,
      round(angle, 1.74, 3.95),
      [-lean, angle, 0],
      index ? 0.3 : 0.46,
      '#9fe4ff',
      detail,
    );
  });
  around(16, (angle) => {
    if (detail === 0)
      own.add('metal', new SphereGeometry(0.04, 6, 4), {
        at: round(angle, 1.6, 5.15),
        colour: STEEL,
      });
  });
  const fin = smooth([
    [0.95, 3.2],
    [1.7, 3.0],
    [2.35, 2.2],
    [2.75, 1.1],
    [2.8, -0.55],
    [2.55, -0.35],
    [2.1, 0.75],
    [1.5, 1.35],
    [1.0, 1.5],
  ]);
  around(4, (angle) => {
    own.add('gloss', cutout(fin, 0.16, detail), {
      at: round(angle, 0, 0).map(
        (v, i) => v + (round(angle + TURN / 4, -0.08, 0)[i] as number),
      ) as unknown as Point,
      turn: [0, angle - TURN / 4, 0],
      colour: RED,
    });
    if (detail < 2) {
      own.add('gold', new SphereGeometry(0.13, 12, 8), {
        at: round(angle, 2.78, -0.62),
        size: [1, 1.7, 1],
        colour: PAINT.gold,
      });
    }
  });
  bar(own, 'gold', [0, 8.3, 0], [0, 9.3, 0], 0.045, PAINT.gold, detail);
  own.add('bulb', new SphereGeometry(0.16, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
    at: [0, 9.35, 0],
    colour: '#ff8f7a',
  });
  bulbRing(own, 1.74, 2.92, 30, 0.05, detail);
  bulbRing(own, 1.72, 4.92, 30, 0.05, detail);
  part.join(own, { at: [0, TRACK + 0.35, 0], turn: [0, TURN / 8, 0] });
}

/** The launch tower that stands behind, with walkways out to the rocket. */
function gantry(part: Part, detail: Detail): void {
  const at: Point = [0, 0.1, -4.6];
  const high = TRACK + 6.6;
  mast(
    part,
    { at, high, half: 0.55, bays: 14, colour: RED, brace: '#e7604c', thick: 0.08 },
    detail,
  );
  for (const [y, reach] of [
    [TRACK + 2.7, 2.35],
    [TRACK + 5.0, 2.45],
  ] as const) {
    part.add('gloss', rounded([0.7, 0.12, reach], 0.03, detail), {
      at: [0, y, -4.05 + reach / 2],
      colour: STEEL,
    });
    for (const side of [-1, 1]) {
      bar(
        part,
        'gloss',
        [side * 0.33, y + 0.7, -4.05],
        [side * 0.33, y + 0.7, -4.05 + reach],
        0.035,
        WHITE,
        detail,
      );
      for (let post = 0; post < pick(detail, 4, 3, 0); post++) {
        const z = -4 + (post * (reach - 0.1)) / (pick(detail, 4, 3, 1) - 1);
        bar(part, 'gloss', [side * 0.33, y, z], [side * 0.33, y + 0.7, z], 0.025, WHITE, detail);
      }
      bulbLine(
        part,
        [side * 0.36, y - 0.02, -4],
        [side * 0.36, y - 0.02, -4.05 + reach],
        9,
        0.045,
        detail,
      );
    }
  }
  part.add('gloss', rounded([1.5, 0.14, 1.5], 0.04, detail), {
    at: [0, high + 0.12, -4.6],
    colour: STEEL,
  });
  bar(part, 'metal', [0, high, -4.6], [0, high + 1.9, -4.6], 0.05, WHITE, detail);
  part.add('bulb', new SphereGeometry(0.14, 10, 7), {
    at: [0, high + 1.95, -4.6],
    colour: '#ff6a55',
  });
  // A lift that waits half-way up.
  part.add('gloss', rounded([0.86, 1.5, 0.86], 0.06, detail), { at: [0, 9, -4.6], colour: NAVY });
  if (detail < 2)
    part.add('bulb', soft([0.5, 0.7, 0.9], 0.03, detail), {
      at: [0, 9.15, -4.6],
      colour: '#ffdf9a',
    });
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 4, depth: 4, doors: [-1.5, 1.5], paving: '#8b8f98', edge: '#d6d2c6', paths: 1.6 },
    detail,
  );
  // Scorched concrete, with yellow and black round the edge of the danger area.
  around(pick(detail, 28, 28, 0), (angle, index) => {
    part.add('matte', new CylinderGeometry(4.75, 4.75, 0.02, 2, 1, false, angle, TURN / 28), {
      at: [0, 0.082, 0],
      colour: index % 2 ? '#26282d' : '#f0b52b',
    });
  });
  part.add('matte', new CylinderGeometry(4.35, 4.35, 0.03, pick(detail, 48, 24, 12)), {
    at: [0, 0.088, 0],
    colour: '#6d7078',
  });
  boarding(
    part,
    {
      radius: 3.45,
      inner: 1.3,
      top: PLATFORM,
      doors: [-1.5, 1.5],
      front: 4.5,
      colours: [NAVY, WHITE],
      floor: '#a9b0b8',
      step: '#8f979f',
      badge: (index) => ({
        material: index % 2 ? 'gold' : 'gloss',
        shape: star(5, 0.13, 0.055, 0.03),
        colour: index % 2 ? PAINT.gold : RED,
      }),
    },
    detail,
  );
  // Fire pours down through the hole in the middle of the platform.
  part.add('glow', new CylinderGeometry(1.3, 1.3, 0.05, pick(detail, 32, 16, 8)), {
    at: [0, 0.32, 0],
    colour: '#ff7a2a',
  });
  flames(part, detail);
  rocket(part, detail);
  gantry(part, detail);
  // Clouds of smoke that roll out from under it, behind and at both sides.
  const smoke: [number, number, number, number][] = [
    [-4.5, 0.55, -1.4, 0.8],
    [-4.75, 0.45, -0.2, 0.55],
    [-4.3, 0.5, -2.7, 0.85],
    [-3.5, 0.65, -3.7, 0.95],
    [-2.3, 0.6, -4.3, 0.85],
    [-4.6, 1.25, -2.3, 0.5],
    [-3.6, 1.45, -3.6, 0.6],
    [4.5, 0.55, -1.4, 0.8],
    [4.75, 0.45, -0.2, 0.55],
    [4.3, 0.5, -2.7, 0.85],
    [3.5, 0.65, -3.7, 0.95],
    [2.3, 0.6, -4.3, 0.85],
    [4.6, 1.25, -2.3, 0.5],
    [3.6, 1.45, -3.6, 0.6],
    [-4.9, 0.35, 0.8, 0.4],
    [4.9, 0.35, 0.8, 0.4],
    [1.4, 0.4, -4.9, 0.5],
    [-1.4, 0.4, -4.9, 0.5],
  ];
  puffs(
    part,
    smoke,
    (x, y, z, up) =>
      Math.hypot(x, z) < 4 && up < 0.6
        ? '#f4c79a'
        : up < -0.1
          ? '#b9bcc6'
          : y > 1
            ? '#ffffff'
            : '#e9ebf0',
    detail,
  );
  put(part, booth({ wall: NAVY, roof: RED, trim: WHITE }, detail), [-4.5, 0.02, 3.7], 0.4);
  // A model of the rocket's fuel tanks, and the name of the Ride.
  for (const [x, z, colour] of [
    [4.7, 2.5, WHITE],
    [4.7, 3.7, RED],
  ] as const) {
    part.add('gloss', new SphereGeometry(0.52, pick(detail, 24, 14, 8), pick(detail, 16, 9, 6)), {
      at: [x, 0.95, z],
      colour,
    });
    part.add('gold', new CylinderGeometry(0.53, 0.53, 0.07, pick(detail, 24, 14, 8), 1, true), {
      at: [x, 0.95, z],
      colour: PAINT.gold,
    });
    around(3, (angle) => {
      const [dx, , dz] = round(angle, 0.4, 0);
      bar(
        part,
        'metal',
        [x + dx, 0.05, z + dz],
        [x + dx * 0.8, 0.75, z + dz * 0.8],
        0.04,
        STEEL,
        detail,
      );
    });
  }
  nameBoard(
    part,
    'ROCKET',
    {
      at: [0, 3.0, 5.42],
      high: 0.42,
      board: NAVY,
      trim: RED,
      colour: '#ffe08a',
      material: 'bulb',
      posts: 2.6,
    },
    detail,
  );
  return part;
}

/** A ring of twelve seats with a booster between every third pair. */
function carriage(detail: Detail): Part {
  const part = new Part();
  turned(
    part,
    'gloss',
    [
      [1.4, -0.3],
      [1.7, -0.42],
      [2.2, -0.38],
      [2.28, -0.22],
      [1.95, -0.14],
      [1.84, 0.1],
      [1.8, 1.1],
      [1.95, 1.3],
      [1.95, 1.62],
      [1.8, 1.75],
      [1.4, 1.7],
      [1.4, -0.3],
    ],
    (_, y) => (y > 1.25 ? RED : y < -0.1 ? NAVY : WHITE),
    detail,
    {
      sides: 48,
      hoops: [
        [2.28, -0.25],
        [1.97, 1.3],
        [1.97, 1.62],
      ],
    },
  );
  bulbRing(part, 1.99, 1.46, 32, 0.05, detail);
  seatRing(part, 12, 2.25, 0, (index) =>
    chair(
      {
        shell: index % 2 ? NAVY : RED,
        pad: '#e8e4d8',
        trim: PAINT.yellow,
        bar: 'harness',
        high: 1.02,
      },
      detail,
    ),
  );
  around(4, (angle) => {
    const [x, , z] = round(angle, 2.32, 0);
    const own = new Part();
    const sides = pick(detail, 20, 12, 7);
    own.add(
      'gloss',
      lathe(
        [
          [0.18, 0],
          [0.26, 0.12],
          [0.26, 1.9],
          [0.24, 1.95],
        ],
        sides,
      ),
      { colour: WHITE },
    );
    own.add(
      'gloss',
      lathe(
        [
          [0.25, 1.92],
          [0.2, 2.2],
          [0.1, 2.45],
          [0, 2.55],
        ],
        sides,
      ),
      { colour: RED },
    );
    own.add('metal', new CylinderGeometry(0.12, 0.2, 0.2, sides), {
      at: [0, -0.06, 0],
      colour: '#50575e',
    });
    own.add('glow', new SphereGeometry(0.15, sides, pick(detail, 8, 5, 4)), {
      at: [0, -0.17, 0],
      size: [1, 0.8, 1],
      colour: '#ffb03a',
    });
    if (detail < 2) {
      for (const y of [0.45, 1.55])
        own.add('gold', new CylinderGeometry(0.272, 0.272, 0.06, sides, 1, true), {
          at: [0, y, 0],
          colour: PAINT.gold,
        });
      own.add('gloss', new CylinderGeometry(0.265, 0.265, 0.34, sides, 1, true), {
        at: [0, 1.0, 0],
        colour: RED,
      });
    }
    part.join(own, { at: [x, -0.15, z] });
    part.add('metal', soft([0.12, 0.12, 0.5], 0.02, detail), {
      at: round(angle, 2.05, 1.2),
      turn: [0, angle, 0],
      colour: STEEL,
    });
  });
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  carriage: carriage(detail),
})) satisfies ModelSource;
