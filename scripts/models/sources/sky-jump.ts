import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { cutout, smooth, soft } from '../kit/buildings.ts';
import { PAINT, bar, planks, railings, rounded, sheet, tube } from '../kit/fairground.ts';
import {
  TURN,
  around,
  bulbLine,
  bulbRing,
  chair,
  plot,
  put,
  round,
  shadedApart,
  stairs,
  star,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { bushes, nameBoard, puffs, turned } from '../kit/thrills.ts';

/** The top of the pole, and the deck, as in the Ride's definition. */
const POLE = 14.8;
const DECK = 0.9;
/** The middle of the trampoline that the boots land on, in front of the pole. */
const SPRING = 2.35;
const RED = '#e0383a';
const WHITE = '#fbf8f0';
const SKY = '#4fa3dc';
const YELLOW = '#ffc934';
const RAINBOW = ['#e23b3b', '#f28a2b', '#f7cf3a', '#46a95a', '#3b86d6', '#7a4fbf'] as const;

function trampoline(part: Part, detail: Detail): void {
  const own = new Part();
  turned(
    own,
    'gloss',
    [
      [3.0, 0.42],
      [3.06, 0.52],
      [3.0, 0.6],
      [2.5, 0.6],
      [2.44, 0.52],
      [2.5, 0.42],
      [3.0, 0.42],
    ],
    SKY,
    detail,
    { sides: 56, hoops: [[3.07, 0.52]] },
  );
  own.add('cloth', new CylinderGeometry(2.36, 2.36, 0.04, pick(detail, 48, 24, 12)), {
    at: [0, 0.54, 0],
    colour: '#27364f',
  });
  for (const radius of [1.7, 1.0])
    if (detail < 2)
      own.add('gloss', new TorusGeometry(radius, 0.05, 4, 40), {
        at: [0, 0.56, 0],
        turn: [Math.PI / 2, 0, 0],
        size: [1, 1, 0.3],
        colour: YELLOW,
      });
  own.add('gloss', star(5, 0.6, 0.25, 0.02), {
    at: [0, 0.57, 0],
    turn: [-Math.PI / 2, 0, 0],
    colour: YELLOW,
  });
  around(pick(detail, 40, 20, 0), (angle) => {
    const [a, b] = [round(angle, 2.32, 0.55), round(angle, 2.52, 0.55)];
    bar(own, 'metal', a, b, 0.022, PAINT.steel, 2);
  });
  around(pick(detail, 8, 8, 6), (angle) => {
    const [x, , z] = round(angle + 0.2, 2.78, 0);
    // Fat springs hold up the ring.
    const coil = Array.from(
      { length: pick(detail, 26, 14, 3) },
      (_, index, all = pick(detail, 25, 13, 2)): Point => {
        const turn = (index / all) * TURN * 3;
        return [x + Math.sin(turn) * 0.13, 0.06 + (index / all) * 0.38, z + Math.cos(turn) * 0.13];
      },
    );
    own.add('metal', tube(coil, 0.03, 2), { colour: PAINT.steel });
  });
  bulbRing(own, 3.1, 0.52, 50, 0.045, detail);
  part.join(own, { at: [0, 0, SPRING] });
}

/** A tall rainbow behind the pole, with its feet in clouds, and the sun at the top. */
function sky(part: Part, detail: Detail): void {
  RAINBOW.forEach((colour, index) => {
    const [wide, high] = [5.05 - index * 0.3, 13.6 - index * 0.3];
    const path = Array.from(
      { length: pick(detail, 22, 13, 7) },
      (_, step, all = pick(detail, 21, 12, 6)): Point => {
        const angle = (step / all) * Math.PI;
        return [Math.cos(angle) * wide, 0.3 + Math.sin(angle) ** 0.86 * high, -2.4];
      },
    );
    part.add('gloss', tube(path, 0.165, detail === 0 ? 1 : 2), { colour });
    if (index === 0 && detail < 2) {
      for (const [x, y] of path.slice(1, -1))
        part.add('bulb', new SphereGeometry(0.075, 8, 6), { at: [x, y, -2.2], colour: PAINT.bulb });
    }
  });
  const cloud = (_: number, __: number, ___: number, up: number) =>
    up < -0.15 ? '#c9d9ea' : up < 0.35 ? '#edf3f9' : '#ffffff';
  for (const side of [-1, 1]) {
    puffs(
      part,
      (
        [
          [4.3, 0.6, -2.3, 0.95],
          [3.4, 0.45, -2.1, 0.75],
          [5.0, 0.45, -1.9, 0.62],
          [4.3, 0.4, -1.5, 0.65],
          [3.9, 1.15, -2.5, 0.65],
          [4.7, 1.0, -2.6, 0.6],
          [4.5, 0.4, -3.2, 0.7],
          [3.4, 0.35, -2.9, 0.6],
        ] as const
      ).map(([x, y, z, r]) => [side * x, y, z, r] as const),
      cloud,
      detail,
    );
  }
  // The pole, wound round with a ribbon of white.
  part.add(
    'gloss',
    new CylinderGeometry(0.42, 0.46, POLE, pick(detail, 24, 14, 8), pick(detail, 12, 6, 1)),
    {
      at: [0, POLE / 2 + 0.1, 0],
      colour: (_, y) => (y > POLE * 0.66 ? '#8ecbf0' : y > POLE * 0.33 ? '#6bb6e6' : SKY),
    },
  );
  const ribbon = pick(detail, 130, 60, 14);
  part.add(
    'gloss',
    sheet(1, ribbon, (u, v) => round(v * TURN * 6, 0.468, 0.4 + v * (POLE - 1.0) + u * 0.42), true),
    { colour: WHITE },
  );
  for (const x of [-0.2, 0.2])
    bar(
      part,
      'metal',
      [x, 0.3, 0.45],
      [x, POLE, 0.45],
      0.035,
      '#dfe5ea',
      detail === 0 ? 1 : detail,
    );
  puffs(
    part,
    [
      [0, POLE + 0.4, 0, 0.8],
      [0.9, POLE + 0.3, 0.1, 0.62],
      [-0.9, POLE + 0.3, 0.1, 0.62],
      [1.55, POLE + 0.2, 0, 0.42],
      [-1.55, POLE + 0.2, 0, 0.42],
      [0.45, POLE + 0.3, 0.6, 0.55],
      [-0.45, POLE + 0.3, 0.6, 0.55],
      [0, POLE + 0.3, -0.7, 0.6],
    ],
    cloud,
    detail,
  );
  const sun = new Part();
  sun.add('gloss', new SphereGeometry(1.05, pick(detail, 32, 18, 10), pick(detail, 22, 12, 7)), {
    size: [1, 1, 0.55],
    colour: YELLOW,
  });
  around(pick(detail, 14, 14, 7), (angle, index) => {
    const long = index % 2 ? 0.45 : 0.65;
    sun.add('gloss', new CylinderGeometry(0.02, 0.17, long, pick(detail, 8, 5, 4)), {
      at: [Math.sin(angle) * (1.12 + long / 2), Math.cos(angle) * (1.12 + long / 2), 0],
      turn: [0, 0, -angle],
      colour: index % 2 ? '#ff9a2b' : '#ffb52e',
    });
    if (detail < 2)
      sun.add('bulb', new SphereGeometry(0.075, 8, 6), {
        at: [Math.sin(angle) * (1.2 + long), Math.cos(angle) * (1.2 + long), 0],
        colour: PAINT.bulb,
      });
  });
  if (detail < 2) {
    for (const side of [-1, 1]) {
      sun.add('gloss', new SphereGeometry(0.13, 12, 9), {
        at: [side * 0.34, 0.22, 0.52],
        size: [0.8, 1.25, 0.5],
        colour: '#3a2a20',
      });
      sun.add('gloss', new SphereGeometry(0.16, 12, 9), {
        at: [side * 0.62, -0.12, 0.42],
        size: [1, 0.7, 0.4],
        colour: '#ff9a5a',
      });
    }
    sun.add(
      'gloss',
      tube(
        Array.from({ length: 7 }, (_, index): Point => {
          const angle = ((index / 6) * 2 - 1) * 1.05;
          return [
            Math.sin(angle) * 0.44,
            0.02 - Math.cos(angle) * 0.38,
            0.56 - Math.abs(Math.sin(angle)) * 0.06,
          ];
        }),
        0.045,
        detail,
      ),
      { colour: '#3a2a20' },
    );
  }
  part.join(sun, { at: [0, POLE + 2.15, 0.1] });
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 4, depth: 5, doors: [-1.5, 1.5], paving: '#86b45a', edge: '#f1ead6', paths: 0.5 },
    detail,
  );
  sky(part, detail);
  trampoline(part, detail);
  // A round lawn of soft blue matting under it all.
  part.add('matte', new CylinderGeometry(3.6, 3.6, 0.04, pick(detail, 48, 24, 12)), {
    at: [0, 0.085, SPRING - 0.1],
    colour: '#6fb4d8',
  });
  // The deck in front of the toes.
  planks(part, [0, DECK, 5.95], [6.2, 0.95], '#d9b27a', detail);
  part.box('gloss', [6.1, DECK - 0.12, 0.85], { at: [0, DECK / 2 - 0.03, 5.95], colour: WHITE });
  for (let panel = 0; panel < pick(detail, 12, 12, 0); panel++)
    part.add('gloss', new CylinderGeometry(0.19, 0.19, 0.04, 16), {
      at: [(panel - 5.5) * 0.5, 0.42, 5.51],
      turn: [Math.PI / 2, 0, 0],
      colour: RAINBOW[panel % 6] as string,
    });
  for (const x of [-1.5, 1.5])
    stairs(part, { x, front: 7.0, back: 6.4, top: DECK, width: 1.4 }, '#c79a62', detail);
  railings(
    part,
    [
      [
        [-0.72, DECK, 6.36],
        [0.72, DECK, 6.36],
      ],
      [
        [-2.28, DECK, 6.36],
        [-3.05, DECK, 6.36],
        [-3.05, DECK, 5.55],
      ],
      [
        [2.28, DECK, 6.36],
        [3.05, DECK, 6.36],
        [3.05, DECK, 5.55],
      ],
    ],
    detail,
  );
  nameBoard(
    part,
    'LEAP UP',
    {
      at: [-3.9, 1.7, 5.4],
      high: 0.34,
      board: SKY,
      trim: YELLOW,
      colour: WHITE,
      posts: 1.35,
      yaw: 0.35,
    },
    detail,
  );
  // A giant shoe box, with its lid propped against it, and a spare lace.
  part.add('gloss', rounded([1.7, 0.95, 1.1], 0.04, detail), {
    at: [4.35, 0.56, 4.7],
    turn: [0, -0.4, 0],
    colour: RED,
  });
  part.add('gloss', rounded([1.82, 0.3, 1.22], 0.04, detail), {
    at: [4.35, 1.12, 4.7],
    turn: [0, -0.4, 0],
    colour: WHITE,
  });
  if (detail < 2)
    part.add('gold', star(5, 0.3, 0.13, 0.04), {
      at: [4.13, 0.55, 5.22],
      turn: [0, -0.4, 0],
      colour: PAINT.gold,
    });
  bushes(
    part,
    [
      [-5.0, 6.4, 0.55],
      [5.0, 6.5, 0.5],
      [-5.0, 2.6, 0.5],
      [5.0, 1.6, 0.55],
      [-5.0, -6.4, 0.75],
      [5.0, -6.4, 0.75],
      [0, -6.3, 0.7],
      [-2.5, -6.4, 0.5],
      [2.5, -6.5, 0.5],
    ],
    detail,
    undefined,
    '#ffd23e',
  );
  puffs(
    part,
    [
      [-4.7, 0.35, 0.3, 0.45],
      [-5.0, 0.3, 0.8, 0.35],
      [4.8, 0.3, -0.2, 0.42],
      [1.5, 0.35, -4.6, 0.6],
      [0.7, 0.3, -4.9, 0.45],
      [2.2, 0.3, -4.9, 0.42],
      [-1.8, 0.35, -4.4, 0.55],
      [-2.5, 0.3, -4.7, 0.42],
    ],
    (_, __, ___, up) => (up < 0 ? '#c9d9ea' : '#ffffff'),
    detail,
  );
  return part;
}

/** One boot, pointing along +Z, with its middle at x = 0. Sizes match the seats that stand on it. */
function boot(side: number, detail: Detail): Part {
  const part = new Part();
  const [back, front] = [0.62, 4.45];
  /** Height of the top, and half the width, at a share of the way from heel to toe. */
  const top = (t: number): number => {
    const z = back + (front - back) * t;
    if (z < 1.55) return 0.84;
    if (z < 2.55) return 0.84 - (z - 1.55) * 0.45;
    if (z < 3.45) return 0.39 - (z - 2.55) * 0.52;
    return -0.08 - ((z - 3.45) / 1.0) ** 1.6 * 0.42;
  };
  const wide = (t: number): number =>
    0.6 +
    0.1 * Math.sin(Math.min(1, t * 1.25) * Math.PI) ** 2 +
    (t > 0.55 ? 0.05 * Math.sin((t - 0.55) * 7) : 0);
  const shell =
    (low: number, high: (t: number) => number, out: number, square: number) =>
    (u: number, v: number): Point => {
      // The ends are drawn in quickly, so that heel and toe are round.
      const t = v;
      const end =
        Math.min(
          1,
          Math.sin(Math.min(1, t / 0.13) * Math.PI * 0.5),
          Math.sin(Math.min(1, (1 - t) / 0.2) * Math.PI * 0.5),
        ) ** 0.75;
      const angle = u * TURN;
      const power = (value: number) => Math.sign(value) * Math.abs(value) ** square;
      const [middle, half] = [(high(t) + low) / 2, (high(t) - low) / 2];
      return [
        power(Math.cos(angle)) * (wide(t) + out) * end,
        middle + power(Math.sin(angle)) * half * (0.45 + 0.55 * end),
        back - out + (front - back + out * 2) * t,
      ];
    };
  const [across, along] = [pick(detail, 36, 20, 10), pick(detail, 40, 20, 8)];
  part.add('gloss', sheet(across, along, shell(-0.72, top, 0, 0.55)), {
    colour: (_, y, z) => (z > 3.72 ? WHITE : y > 0.5 ? SKY : RED),
  });
  // The sole: thick white rubber with a stripe.
  part.add(
    'matte',
    sheet(
      across,
      along,
      shell(-0.96, () => -0.6, 0.07, 0.35),
      false,
    ),
    { colour: WHITE },
  );
  if (detail < 2)
    part.add(
      'gloss',
      sheet(
        across,
        along,
        shell(-0.82, () => -0.74, 0.085, 0.3),
        false,
      ),
      { colour: SKY },
    );
  if (detail < 2) {
    // Laces across the toe, in front of the last pair of feet.
    for (let lace = 0; lace < 2; lace++) {
      const z = 3.78 + lace * 0.2;
      const y = top((z - back) / (front - back)) + 0.02;
      part.add(
        'cloth',
        tube(
          [
            [-0.4, y - 0.13, z],
            [-0.2, y + 0.01, z + 0.05],
            [0.2, y + 0.01, z - 0.05],
            [0.4, y - 0.13, z],
          ],
          0.04,
          detail,
        ),
        { colour: YELLOW },
      );
    }
    part.add('gloss', star(5, 0.36, 0.155, 0.05), {
      at: [side * 0.69, -0.02, 2.55],
      turn: [0, (side * Math.PI) / 2, 0],
      colour: YELLOW,
    });
    for (const [z, lean] of [
      [1.55, 0.35],
      [1.8, 0.35],
    ] as const)
      part.add('gloss', soft([0.05, 0.95, 0.13], 0.02, detail), {
        at: [side * 0.69, 0.0, z],
        turn: [lean, 0, 0],
        colour: WHITE,
      });
    part.add(
      'cloth',
      tube(
        [
          [-0.2, 0.7, 0.62],
          [-0.18, 1.05, 0.5],
          [0.18, 1.05, 0.5],
          [0.2, 0.7, 0.62],
        ],
        0.05,
        detail,
      ),
      { colour: YELLOW },
    );
  }
  // A wing on the outside of the heel, in three layers of feathers.
  for (let feather = 0; feather < pick(detail, 6, 6, 3); feather++) {
    const long = 1.75 - feather * 0.2;
    const shape = smooth([
      [0, 0.14],
      [long * 0.45, 0.24],
      [long * 0.85, 0.16],
      [long, 0],
      [long * 0.8, -0.12],
      [long * 0.4, -0.15],
      [0, -0.1],
    ]);
    part.add('gloss', cutout(shape, 0.05, detail), {
      at: [side * (0.74 + feather * 0.05), 0.12 - feather * 0.1, 1.2 - feather * 0.03],
      turn: [0, Math.PI / 2 - side * 0.8, 0.95 - feather * 0.24],
      colour: feather % 2 ? '#e8edf5' : WHITE,
    });
  }
  part.add('gold', new SphereGeometry(0.19, pick(detail, 14, 9, 6), pick(detail, 10, 6, 4)), {
    at: [side * 0.76, 0.0, 1.22],
    size: [0.6, 1, 1],
    colour: PAINT.gold,
  });
  return part;
}

function carriage(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) put(part, boot(side, detail), [side * 0.74, 0, 0]);
  for (const [z, y] of [
    [1.1, 1],
    [2.1, 0.55],
    [3.1, 0.1],
  ] as const) {
    for (let seat = 0; seat < 4; seat++) {
      put(
        part,
        chair(
          { shell: seat % 2 ? YELLOW : WHITE, pad: '#2f4f86', trim: RED, bar: 'lap', high: 0.86 },
          detail,
        ),
        [(seat - 1.5) * 0.74, y, z],
        Math.PI,
      );
      if (detail < 2)
        part.add('metal', soft([0.36, 0.24, 0.36], 0.03, detail), {
          at: [(seat - 1.5) * 0.74, y - 0.24, z],
          colour: '#4a5563',
        });
    }
  }
  // A trolley round the pole, with two forks under the boots.
  part.add('metal', rounded([1.2, 1.5, 0.14], 0.05, detail), {
    at: [0, 0.15, 0.6],
    colour: '#4a5563',
  });
  for (const y of [-0.45, 0.75]) {
    turned(
      part,
      'gloss',
      [
        [0.55, y - 0.14],
        [0.72, y - 0.14],
        [0.72, y + 0.14],
        [0.55, y + 0.14],
        [0.55, y - 0.14],
      ],
      YELLOW,
      detail,
      { sides: 28 },
    );
  }
  bulbLine(part, [-1.36, -0.55, 0.95], [-1.45, -0.55, 3.6], 14, 0.045, detail);
  bulbLine(part, [1.36, -0.55, 0.95], [1.45, -0.55, 3.6], 14, 0.045, detail);
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  carriage: carriage(detail),
})) satisfies ModelSource;
