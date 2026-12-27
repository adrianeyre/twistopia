import { ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, bar, barrel, rounded, sheet, tube } from '../kit/fairground.ts';
import { bale, tufts } from '../kit/grounds.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { around, blob, hoop, plaque, polar, star, surroundings } from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import {
  TURN,
  band,
  deckRings,
  glint,
  kerb,
  nameBoard,
  saddle,
  stirrups,
  turned,
} from '../kit/wheels.ts';

const DECK = 5.75;
const BRIM = 6.35;
/** Heights on the deck are measured from its top. */
const HAT = 4.85;
const DESERT = {
  sand: '#e0bd84',
  clay: '#c2703f',
  hat: '#b8773f',
  hatDark: '#8f5628',
  steel: '#a9b3ba',
  dark: '#39424a',
  teal: '#2b8f8c',
  screen: '#122a30',
  light: '#6ff2dc',
  amber: '#ffb347',
  cactus: '#4b8a4f',
} as const;

const LEVEL: Point = [0, 0, Math.PI / 2];

/** The top of the hat's brim. It curls up at both sides, as a rider's hat should. */
const brimAt = (angle: number, radius: number): number => {
  const share = Math.max(0, (radius - 1.9) / (BRIM - 1.9));
  return HAT + 0.18 - share * 0.3 + share ** 2.2 * (0.56 - 0.46 * Math.cos(angle * 2));
};

function hat(part: Part, detail: Detail): void {
  const across = pick(detail, 80, 40, 20);
  const surface = (lift: number, flip: boolean, colour: string) =>
    part.add(
      'cloth',
      sheet(
        across,
        pick(detail, 9, 5, 2),
        (u, v) => {
          const radius = 1.7 + (BRIM - 1.7) * v;
          return polar(u * TURN, radius, brimAt(u * TURN, radius) + lift);
        },
        flip,
      ),
      { colour },
    );
  surface(0.05, true, DESERT.hat);
  surface(-0.05, false, '#a5672f');
  const edge = (radius: number, lift: number) =>
    Array.from({ length: pick(detail, 60, 40, 20) }, (_, index): Point => {
      const angle = (index / pick(detail, 60, 40, 20)) * TURN;
      return polar(angle, radius, brimAt(angle, radius) + lift);
    });
  part.add('cloth', tube(edge(BRIM, 0), 0.09, detail === 0 ? 1 : 2, true), {
    colour: DESERT.hatDark,
  });
  if (detail < 2)
    around(48, (angle) => {
      const [x, , z] = polar(angle, BRIM + 0.07, 0);
      glint(part, [x, brimAt(angle, BRIM) - 0.1, z], 0.06, detail);
    });
  // The crown, pinched at the front and creased along its top.
  part.add(
    'cloth',
    sheet(across, pick(detail, 18, 9, 5), (u, v) => {
      const angle = u * TURN;
      const share = Math.min(1, v / 0.72);
      const front = Math.max(0, Math.cos(angle));
      const wide = 2.12 - share ** 2 * 0.42 - front ** 6 * share * 0.34;
      if (v <= 0.72)
        return polar(angle, wide, HAT + 0.05 + share * 2.5 + 0.12 * Math.cos(angle * 2) * share);
      const inward = (v - 0.72) / 0.28;
      const [x, , z] = polar(angle, wide * Math.cos((inward * Math.PI) / 2), 0);
      const crease =
        0.62 * Math.exp(-((x / 0.5) ** 2)) * Math.sin(Math.min(1, inward * 1.4) * (Math.PI / 2));
      return [
        x,
        HAT +
          2.55 +
          0.12 * Math.cos(angle * 2) * (1 - inward) +
          Math.sin((inward * Math.PI) / 2) * 0.46 -
          crease,
        z,
      ];
    }),
    { colour: DESERT.hat },
  );
  // The band, with a star at the front and studs all the way round.
  part.add('gloss', new CylinderGeometry(2.1, 2.17, 0.44, pick(detail, 60, 30, 14), 1, true), {
    at: [0, HAT + 0.42, 0],
    colour: '#a3322b',
  });
  for (const y of [0.2, 0.64]) band(part, 'gold', 2.15, HAT + y, 0.035, PAINT.gold, detail);
  if (detail === 2) return;
  around(20, (angle, index) => {
    if (index === 0) return;
    if (index % 2)
      part.add('gold', blob(1), {
        at: polar(angle, 2.15, HAT + 0.42),
        size: 0.085,
        colour: PAINT.gold,
      });
    else glint(part, polar(angle, 2.17, HAT + 0.42), 0.075, detail);
  });
  part.add('gold', plaque(star(5, 0.62, 0.27), 0.16, detail), {
    at: [0, HAT + 0.55, 2.18],
    colour: PAINT.gold,
  });
  part.add('glow', blob(detail, 12), {
    at: [0, HAT + 0.55, 2.28],
    size: [0.14, 0.14, 0.06],
    colour: DESERT.light,
  });
  // A feather made of steel.
  const feather = new Part();
  feather.add('metal', blob(detail, 14), {
    at: [0, 0.75, 0],
    size: [0.2, 0.8, 0.045],
    colour: DESERT.teal,
  });
  bar(feather, 'gold', [0, -0.15, 0.03], [0, 1.45, 0.03], 0.025, PAINT.gold, 1);
  part.join(feather, { at: [2.1, HAT + 0.42, 0.5], turn: [-0.25, 1.3, -0.35] });
}

/** The great robot who wears the hat. It looks both ways, so everybody sees its smile. */
function cowboy(part: Part, detail: Detail): void {
  turned(
    part,
    'gloss',
    [
      [1.55, 0],
      [1.5, 0.22],
      [1.25, 0.34],
      [1.2, 0.6],
      [1.5, 1.2],
      [1.56, 1.8],
      [1.36, 2.24],
      [0.7, 2.42],
    ],
    (_, y) => (y < 0.34 ? DESERT.dark : y < 0.62 ? DESERT.steel : DESERT.teal),
    detail,
    [0, 0, 0],
    40,
  );
  for (const [radius, y] of [
    [1.27, 0.62],
    [1.42, 2.18],
  ] as const)
    band(part, 'gold', radius, y, 0.05, PAINT.brass, detail);
  // Its neck, in rings, then a square head with rounded corners.
  for (let index = 0; index < 3; index++)
    band(part, 'metal', 0.62, 2.48 + index * 0.13, 0.085, DESERT.steel, detail);
  part.add('gloss', rounded([2.5, 1.9, 2.3], 0.42, detail), {
    at: [0, 3.72, 0],
    colour: '#d8dde0',
  });
  for (const side of [-1, 1]) {
    part.add('gloss', new CylinderGeometry(0.42, 0.42, 0.24, pick(detail, 26, 14, 8)), {
      at: [side * 1.34, 3.7, 0],
      turn: LEVEL,
      colour: DESERT.clay,
    });
    part.add('metal', new CylinderGeometry(0.24, 0.28, 0.2, pick(detail, 20, 10, 6)), {
      at: [side * 1.5, 3.7, 0],
      turn: LEVEL,
      colour: DESERT.steel,
    });
    // Arms reach up to hold on to the brim.
    const [shoulder, elbow, hand]: [Point, Point, Point] = [
      [side * 1.38, 1.85, 0],
      [side * 2.05, 2.75, 0],
      [side * 2.25, 4.62, 0],
    ];
    part.add('gloss', blob(detail, 18), { at: shoulder, size: 0.36, colour: DESERT.clay });
    bar(part, 'metal', shoulder, elbow, 0.15, DESERT.steel, detail);
    part.add('gloss', blob(detail, 16), { at: elbow, size: 0.22, colour: DESERT.clay });
    bar(part, 'metal', elbow, hand, 0.13, DESERT.steel, detail);
    part.add('gloss', new CylinderGeometry(0.22, 0.28, 0.46, pick(detail, 18, 10, 6)), {
      at: [side * 2.2, 4.1, 0],
      colour: '#a3322b',
    });
    if (detail === 2) continue;
    for (const z of [-0.18, 0, 0.18])
      part.add('gloss', rounded([0.15, 0.5, 0.13], 0.05, 1), {
        at: [side * 2.32, 4.72, z],
        turn: [0, 0, side * 0.2],
        colour: DESERT.steel,
      });
  }
  for (const face of [1, -1]) {
    const front = new Part();
    front.add('gloss', rounded([1.98, 1.2, 0.12], 0.05, detail), {
      at: [0, 3.8, 1.14],
      colour: DESERT.dark,
    });
    front.add('gloss', rounded([1.8, 1.02, 0.1], 0.05, detail), {
      at: [0, 3.8, 1.18],
      colour: DESERT.screen,
    });
    for (const side of [-1, 1])
      front.add('glow', blob(detail, 16), {
        at: [side * 0.44, 3.95, 1.23],
        size: [0.15, 0.22, 0.03],
        colour: DESERT.light,
      });
    front.add(
      'glow',
      tube(
        [
          [-0.5, 3.6, 1.24],
          [-0.25, 3.47, 1.24],
          [0.25, 3.47, 1.24],
          [0.5, 3.6, 1.24],
        ],
        0.045,
        detail,
      ),
      { colour: DESERT.light },
    );
    if (detail < 2) {
      // A moustache of brushed steel, below the screen, and a scarf with a sheriff's star.
      for (const side of [-1, 1])
        front.add(
          'metal',
          tube(
            [
              [side * 0.02, 3.13, 1.2],
              [side * 0.35, 3.1, 1.28],
              [side * 0.7, 2.98, 1.24],
              [side * 0.86, 3.14, 1.2],
            ],
            0.085,
            1,
          ),
          { colour: DESERT.dark },
        );
      front.add('gold', plaque(star(6, 0.36, 0.19), 0.09, detail), {
        at: [0.55, 1.6, 1.44],
        turn: [0, 0.36, 0],
        colour: PAINT.gold,
      });
      for (const [index, colour] of [DESERT.amber, DESERT.light, '#ff7a6b'].entries())
        front.add('glow', blob(1), {
          at: [-0.82 + index * 0.26, 1.72 - index * 0.02, 1.3 + index * 0.1],
          size: 0.075,
          colour,
        });
      front.add('metal', rounded([0.72, 0.34, 0.06], 0.03, 1), {
        at: [-0.5, 1.3, 1.42],
        turn: [0.1, -0.34, 0],
        colour: DESERT.steel,
      });
      for (let slot = 0; slot < 3; slot++)
        front.add('gloss', rounded([0.56, 0.035, 0.03], 0.01, 2), {
          at: [-0.5, 1.2 + slot * 0.1, 1.47],
          turn: [0.1, -0.34, 0],
          colour: DESERT.dark,
        });
    }
    part.join(front, { turn: [0, face > 0 ? 0 : Math.PI, 0] });
  }
  part.add(
    'cloth',
    sheet(
      pick(detail, 48, 24, 12),
      3,
      (u, v) => {
        const angle = u * TURN;
        const point = Math.max(0, Math.cos(angle * 2)) ** 3 * 0.24;
        return polar(
          angle,
          0.82 + v * (0.66 + point * 0.4),
          2.62 - v * (0.4 + point) + Math.sin(angle * 14) * 0.03 * v,
        );
      },
      true,
    ),
    { colour: '#d3423a' },
  );
}

function deck(detail: Detail): Part {
  const part = new Part();
  deckRings(
    part,
    { inner: 1, outer: DECK - 0.42, colours: ['#a8794e', '#b98a5b', '#a8794e'], rings: 7 },
    detail,
  );
  // A strip of warning stripes round the edge, as on any dangerous machine.
  const stripes = pick(detail, 48, 48, 0);
  for (let index = 0; index < stripes; index++)
    part.add(
      'gloss',
      sheet(
        2,
        1,
        (u, v) => polar(((index + u) / stripes) * TURN + v * 0.09, DECK - v * 0.42, 0),
        false,
      ),
      { colour: index % 2 ? '#2b2b2e' : '#f0b429' },
    );
  if (detail === 2)
    deckRings(
      part,
      { inner: DECK - 0.42, outer: DECK, colours: ['#a58236'], rings: 1, material: 'gloss' },
      detail,
    );
  turned(
    part,
    'metal',
    [
      [DECK, -0.24],
      [DECK + 0.03, -0.1],
      [DECK, 0],
    ],
    DESERT.steel,
    detail,
    [0, 0, 0],
    64,
  );
  if (detail < 2)
    for (const { radius, count, offset } of [
      { radius: 4.8, count: 10, offset: 0 },
      { radius: 3, count: 6, offset: 0.5 },
    ])
      around(
        count,
        (angle) => {
          const [x, , z] = polar(angle, radius, 0);
          const at: Point = [x + Math.cos(angle) * 0.34, 0, z - Math.sin(angle) * 0.34];
          turned(
            part,
            'metal',
            [
              [0.36, 0],
              [0.34, 0.08],
              [0.17, 0.13],
              [0.15, 0.36],
              [0.09, 0.38],
            ],
            DESERT.dark,
            detail,
            at,
            16,
          );
          around(6, (bolt) => {
            const [bx, , bz] = polar(bolt, 0.28, 0);
            part.add('metal', new CylinderGeometry(0.03, 0.03, 0.04, 6), {
              at: [at[0] + bx, 0.1, at[2] + bz],
              colour: DESERT.steel,
            });
          });
        },
        offset,
      );
  cowboy(part, detail);
  hat(part, detail);
  return part;
}

interface Enamel {
  readonly paint: string;
  readonly trim: string;
  readonly saddle: string;
  readonly light: string;
}

/** A leg with a ball at each joint and a hoof like a boot. */
function leg(part: Part, side: number, joints: readonly Point[], paint: Enamel, detail: Detail) {
  const places = joints.map(([x, y, z]) => [side * x, y, z] as Point);
  const [hip, knee, ankle] = places as [Point, Point, Point];
  bar(part, 'metal', hip, knee, 0.06, DESERT.steel, detail);
  bar(part, 'metal', knee, ankle, 0.045, DESERT.steel, detail);
  part.add('gloss', blob(detail, 14), { at: hip, size: 0.13, colour: paint.trim });
  if (detail < 2)
    part.add('gloss', blob(detail, 12), { at: knee, size: 0.075, colour: paint.trim });
  part.add('gloss', new CylinderGeometry(0.06, 0.1, 0.15, pick(detail, 12, 8, 5)), {
    at: [ankle[0], ankle[1] - 0.05, ankle[2]],
    colour: DESERT.dark,
  });
}

/** Rivets along a line. */
function rivets(part: Part, from: Point, to: Point, count: number, detail: Detail): void {
  if (detail > 0) return;
  for (let index = 0; index < count; index++) {
    const share = index / (count - 1);
    part.add('metal', new SphereGeometry(0.016, 5, 4), {
      at: [
        from[0] + (to[0] - from[0]) * share,
        from[1] + (to[1] - from[1]) * share,
        from[2] + (to[2] - from[2]) * share,
      ],
      colour: '#e6eaec',
    });
  }
}

/** The barrel of a robot, in three plates, with its saddle and the key that winds it up. */
function chassis(part: Part, paint: Enamel, detail: Detail): void {
  const plates = pick(detail, 26, 14, 8);
  for (const [z, long, radius, colour] of [
    [-0.42, 0.34, 0.27, paint.paint],
    [0.03, 0.5, 0.26, paint.trim],
    [0.46, 0.34, 0.285, paint.paint],
  ] as const) {
    part.add('gloss', new CylinderGeometry(radius, radius, long, plates), {
      at: [0, -0.33, z],
      turn: [Math.PI / 2, 0, 0],
      colour,
    });
  }
  part.add('gloss', blob(detail, 20), {
    at: [0, -0.33, 0.63],
    size: [0.283, 0.283, 0.14],
    colour: paint.paint,
  });
  part.add('gloss', blob(detail, 20), {
    at: [0, -0.33, -0.58],
    size: [0.268, 0.268, 0.13],
    colour: paint.paint,
  });
  saddle(part, paint.saddle, detail);
  if (detail === 2) return;
  for (const [z, radius] of [
    [-0.25, 0.268],
    [-0.59, 0.262],
    [0.29, 0.283],
    [0.63, 0.278],
  ] as const) {
    hoop(part, 'metal', [0, -0.33, z], radius, 0.018, DESERT.steel, detail);
    if (detail === 0)
      around(14, (angle) =>
        part.add('metal', new SphereGeometry(0.014, 5, 4), {
          at: [
            Math.sin(angle) * (radius + 0.012),
            -0.33 + Math.cos(angle) * (radius + 0.012),
            z + 0.035,
          ],
          colour: '#e6eaec',
        }),
      );
  }
  stirrups(part, detail, 0.3);
  // Dials on its flank, and the winding key behind.
  for (const side of [-1, 1]) {
    part.add('gloss', new CylinderGeometry(0.075, 0.075, 0.03, 14), {
      at: [side * 0.285, -0.3, 0.46],
      turn: LEVEL,
      colour: '#f6f1e2',
    });
    bar(
      part,
      'gloss',
      [side * 0.305, -0.3, 0.46],
      [side * 0.305, -0.255, 0.49],
      0.007,
      '#c2342c',
      2,
    );
  }
  bar(part, 'gold', [0, -0.12, 0.55], [0, 0.2, 0.72], 0.022, PAINT.brass, 1);
  for (const side of [-1, 1])
    part.add('gold', new TorusGeometry(0.075, 0.022, 6, 16), {
      at: [side * 0.085, 0.25, 0.745],
      turn: [-0.45, 0, 0],
      colour: PAINT.brass,
    });
}

/** A screen for a face, with eyes that shine. `at` is the middle of the front, and it faces -Z. */
function visor(
  part: Part,
  at: Point,
  size: number,
  light: string,
  lean: number,
  detail: Detail,
): void {
  const face = new Part();
  face.add('gloss', rounded([0.3 * size, 0.17 * size, 0.05], 0.02, detail), {
    colour: DESERT.screen,
  });
  if (detail < 2)
    for (const side of [-1, 1])
      face.add('glow', blob(1), {
        at: [side * 0.07 * size, 0.005, -0.028],
        size: [0.032 * size, 0.045 * size, 0.012],
        colour: light,
      });
  else face.box('glow', [0.2 * size, 0.06, 0.02], { at: [0, 0, -0.03], colour: light });
  part.join(face, { at, turn: [lean, 0, 0] });
}

function bronco(paint: Enamel, detail: Detail): Part {
  const part = new Part();
  chassis(part, paint, detail);
  // A neck of rings that get smaller, like a hose.
  const rings = pick(detail, 7, 5, 2);
  bar(part, 'metal', [0, -0.18, -0.56], [0, 0.34, -0.82], 0.085, DESERT.dark, detail);
  for (let index = 0; index < rings; index++) {
    const share = index / (rings - 1);
    part.add(
      'gloss',
      new TorusGeometry(
        0.15 - share * 0.045,
        0.043,
        pick(detail, 7, 5, 3),
        pick(detail, 20, 12, 7),
      ),
      {
        at: [0, -0.16 + share * 0.44, -0.57 - share * 0.22],
        turn: [Math.PI / 2 - 0.46, 0, 0],
        colour: index % 2 ? DESERT.steel : paint.trim,
      },
    );
  }
  // The head: a brow with a screen, then a long muzzle and a jaw that chatters.
  const head = new Part();
  head.add('gloss', rounded([0.28, 0.27, 0.3], 0.07, detail), {
    at: [0, 0.03, 0.02],
    colour: paint.paint,
  });
  head.add('gloss', rounded([0.21, 0.16, 0.36], 0.055, detail), {
    at: [0, -0.04, -0.28],
    colour: paint.trim,
  });
  head.add('metal', rounded([0.17, 0.055, 0.3], 0.02, detail), {
    at: [0, -0.17, -0.24],
    colour: DESERT.steel,
  });
  visor(head, [0, 0.085, -0.145], 0.86, paint.light, 0.35, detail);
  if (detail < 2) {
    for (const side of [-1, 1]) {
      head.add('glow', blob(1), {
        at: [side * 0.055, 0, -0.462],
        size: 0.022,
        colour: DESERT.amber,
      });
      head.add('gloss', new ConeGeometry(0.05, 0.17, 8), {
        at: [side * 0.09, 0.24, 0.05],
        colour: paint.trim,
      });
      head.add('gold', new CylinderGeometry(0.05, 0.05, 0.03, 12), {
        at: [side * 0.15, -0.01, 0.03],
        turn: LEVEL,
        colour: PAINT.brass,
      });
      head.add(
        'gloss',
        tube(
          [
            [side * 0.12, -0.08, -0.3],
            [side * 0.2, -0.1, 0.05],
            [side * 0.08, -0.2, 0.46],
          ],
          0.012,
          1,
        ),
        { colour: paint.saddle },
      );
    }
    bar(head, 'metal', [0, 0.16, 0.04], [0, 0.4, 0.08], 0.012, DESERT.steel, 1);
    head.add('glow', blob(1), { at: [0, 0.42, 0.085], size: 0.036, colour: paint.light });
    rivets(head, [0.108, 0.02, -0.44], [0.108, 0.02, -0.14], 5, detail);
    rivets(head, [-0.108, 0.02, -0.44], [-0.108, 0.02, -0.14], 5, detail);
  }
  part.join(head, { at: [0, 0.38, -0.86], turn: [0.42, 0, 0] });
  // A mane of copper pipes.
  for (let index = 0; index < pick(detail, 6, 4, 2); index++) {
    const share = index / 5;
    const [y, z] = [0.5 - share * 0.5, -0.66 + share * 0.24];
    bar(part, 'gold', [0, y, z], [0, y + 0.13, z + 0.1], 0.032, '#c77a45', detail);
  }
  for (const side of [-1, 1]) {
    leg(
      part,
      side,
      [
        [0.19, -0.48, -0.46],
        [0.2, -0.62, side < 0 ? -0.82 : -0.72],
        [0.2, -0.86, side < 0 ? -0.74 : -0.6],
      ],
      paint,
      detail,
    );
    leg(
      part,
      side,
      [
        [0.2, -0.48, 0.48],
        [0.21, -0.66, side < 0 ? 0.72 : 0.62],
        [0.21, -0.83, side < 0 ? 0.98 : 0.84],
      ],
      paint,
      detail,
    );
  }
  // The tail is a coiled flex with a plug on the end.
  if (detail < 2) {
    const coilOf = Array.from({ length: 30 }, (_, index): Point => {
      const share = index / 29;
      return [
        Math.sin(share * 26) * 0.055,
        -0.18 + Math.sin(share * Math.PI) * 0.14 - share * 0.3 + Math.cos(share * 26) * 0.055,
        0.74 + share * 0.34,
      ];
    });
    part.add('gloss', tube(coilOf, 0.018, 1), { colour: DESERT.dark });
    part.add('gloss', rounded([0.13, 0.1, 0.13], 0.03, 1), {
      at: [0, -0.52, 1.12],
      colour: paint.saddle,
    });
    for (const side of [-1, 1])
      bar(
        part,
        'gold',
        [side * 0.035, -0.52, 1.16],
        [side * 0.035, -0.52, 1.25],
        0.014,
        PAINT.brass,
        1,
      );
  } else bar(part, 'gloss', [0, -0.18, 0.7], [0, -0.5, 1.1], 0.05, DESERT.dark, 2);
  return part;
}

/** A short, square robot bull with great chrome horns. */
function bull(paint: Enamel, detail: Detail): Part {
  const part = new Part();
  chassis(part, paint, detail);
  part.add('gloss', blob(detail, 18), {
    at: [0, -0.16, -0.5],
    size: [0.26, 0.22, 0.24],
    colour: paint.trim,
  });
  const head = new Part();
  head.add('gloss', rounded([0.38, 0.3, 0.26], 0.08, detail), { colour: paint.paint });
  head.add('gloss', rounded([0.28, 0.17, 0.14], 0.05, detail), {
    at: [0, -0.12, -0.17],
    colour: DESERT.steel,
  });
  visor(head, [0, 0.05, -0.125], 1, paint.light, 0, detail);
  for (const side of [-1, 1]) {
    head.add(
      'metal',
      tube(
        [
          [side * 0.16, 0.12, 0.0],
          [side * 0.36, 0.16, -0.02],
          [side * 0.42, 0.33, -0.1],
          [side * 0.36, 0.46, -0.16],
        ],
        0.036,
        detail,
      ),
      { colour: '#e9eef0' },
    );
    if (detail < 2) {
      head.add('glow', blob(1), {
        at: [side * 0.07, -0.1, -0.242],
        size: 0.025,
        colour: DESERT.amber,
      });
      head.add('gloss', rounded([0.13, 0.06, 0.05], 0.02, 1), {
        at: [side * 0.24, 0.02, 0.05],
        turn: [0, 0, side * -0.4],
        colour: paint.trim,
      });
      head.add(
        'gloss',
        tube(
          [
            [side * 0.13, -0.12, -0.12],
            [side * 0.22, -0.02, 0.2],
            [side * 0.09, 0.06, 0.58],
          ],
          0.012,
          1,
        ),
        { colour: paint.saddle },
      );
    }
  }
  if (detail < 2)
    head.add('gold', new TorusGeometry(0.06, 0.013, 6, 16), {
      at: [0, -0.19, -0.25],
      turn: [0.3, 0, 0],
      colour: PAINT.gold,
    });
  part.join(head, { at: [0, 0.04, -0.82], turn: [0.12, 0, 0] });
  for (const side of [-1, 1]) {
    leg(
      part,
      side,
      [
        [0.21, -0.48, -0.44],
        [0.23, -0.6, side < 0 ? -0.66 : -0.58],
        [0.22, -0.78, side < 0 ? -0.6 : -0.46],
      ],
      paint,
      detail,
    );
    leg(
      part,
      side,
      [
        [0.21, -0.48, 0.48],
        [0.23, -0.62, side < 0 ? 0.68 : 0.6],
        [0.22, -0.78, side < 0 ? 0.86 : 0.74],
      ],
      paint,
      detail,
    );
  }
  if (detail < 2) {
    part.add(
      'gloss',
      tube(
        [
          [0, -0.16, 0.74],
          [0, 0.1, 0.86],
          [0.03, 0.02, 1.0],
          [0.02, -0.2, 0.98],
        ],
        0.02,
        1,
      ),
      { colour: DESERT.dark },
    );
    part.add('gold', new ConeGeometry(0.05, 0.14, 8), {
      at: [0.02, -0.26, 0.98],
      turn: [Math.PI, 0, 0],
      colour: PAINT.brass,
    });
  }
  return part;
}

/** The ram that throws each robot about. */
function ram(detail: Detail): Part {
  const part = new Part();
  part.add('metal', new CylinderGeometry(0.06, 0.06, 1.9, pick(detail, 14, 8, 5), 1, true), {
    at: [0, -1.4, 0],
    colour: '#dfe5e8',
  });
  part.add('gloss', blob(detail, 14), {
    at: [0, -0.56, 0],
    size: [0.15, 0.13, 0.15],
    colour: '#f0b429',
  });
  if (detail < 2) band(part, 'metal', 0.075, -0.72, 0.025, DESERT.dark, 1);
  return part;
}

function cactus(part: Part, [x, z]: readonly [number, number], size: number, detail: Detail): void {
  const ribs = 9;
  const column = (points: readonly Point[], radius: number) => {
    // A ribbed tube with a rounded end.
    part.add('leaf', tube(points, radius, detail === 0 ? 0 : 2), {
      colour: DESERT.cactus,
      vary: 0.05,
    });
    part.add('leaf', blob(detail, 12), {
      at: points.at(-1) as Point,
      size: radius,
      colour: '#5a9c5a',
    });
    if (detail > 0) return;
    around(ribs, (angle) => {
      const [dx, , dz] = polar(angle, radius * 1.0, 0);
      const line = points.slice(-2).map(([px, py, pz]): Point => [px + dx, py, pz + dz]);
      part.add('leaf', tube(line, radius * 0.16, 2), { colour: '#3c7342' });
    });
  };
  const at = (dx: number, y: number, dz = 0): Point => [x + dx * size, y * size, z + dz * size];
  column([at(0, 0), at(0.02, 1.2), at(0, 2.5)], 0.26 * size);
  column(
    [at(0.16, 1.15), at(0.56, 1.2, 0.06), at(0.62, 1.42, 0.06), at(0.62, 2.02, 0.06)],
    0.17 * size,
  );
  column(
    [at(-0.16, 0.8), at(-0.5, 0.84, -0.06), at(-0.56, 1.05, -0.06), at(-0.56, 1.6, -0.06)],
    0.16 * size,
  );
  if (detail === 2) return;
  for (const [dx, y, dz] of [
    [0, 2.76, 0],
    [0.62, 2.2, 0.06],
    [-0.56, 1.77, -0.06],
  ] as const)
    around(6, (angle) =>
      part.add('gloss', blob(1), {
        at: [
          x + dx * size + Math.sin(angle) * 0.07,
          y * size,
          z + dz * size + Math.cos(angle) * 0.07,
        ],
        size: [0.055, 0.035, 0.055],
        colour: '#f07aa5',
      }),
    );
}

function base(detail: Detail): Part {
  const part = new Part();
  kerb(part, { radius: DECK, colour: DESERT.sand, pit: '#33302c', lip: DESERT.clay }, detail);
  surroundings(part, { halfWidth: 7.2, halfDepth: 7.2, entrance: -3, exit: 3, until: 5.6 }, detail);
  for (const [x, z] of [
    [-6.1, -6.1],
    [6.1, -6.1],
    [6.1, 6.1],
    [-6.1, 6.1],
  ] as const) {
    const [sx, sz] = [Math.sign(x), Math.sign(z)];
    part.add('matte', blob(detail, 22), {
      at: [x, 0, z],
      size: [1.02, 0.17, 1.02],
      colour: DESERT.sand,
    });
    if (z < 0) {
      cactus(part, [x + sx * 0.15, z - 0.15], 1.15, detail);
      barrel(part, [x - sx * 0.85, 0.08, z - 0.3], 0.92, detail);
    } else {
      bale(part, [x + sx * 0.15, 0.1, z + 0.35], sx * 0.35, detail);
      bale(part, [x + sx * 0.12, 0.54, z + 0.32], sx * -0.2, detail, 0.86);
      cactus(part, [x - sx * 0.75, z + 0.5], 0.42, detail);
      // A lost cog, and a spanner that somebody will be looking for.
      if (detail < 2) {
        part.add('metal', new TorusGeometry(0.24, 0.07, 6, 20), {
          at: [x - sx * 0.3, 0.42, z - 0.55],
          turn: [-0.35, sx * 0.4, 0],
          colour: '#b06a3c',
        });
        around(9, (angle) =>
          part.add('metal', rounded([0.09, 0.12, 0.1], 0.015, 2), {
            at: [
              x - sx * 0.3 + Math.sin(angle) * 0.32 * 0.92,
              0.42 + Math.cos(angle) * 0.32 * 0.94,
              z - 0.55 - sx * Math.sin(angle) * 0.12 - Math.cos(angle) * 0.1,
            ],
            turn: [-0.35, sx * 0.4, -angle],
            colour: '#b06a3c',
          }),
        );
      }
    }
    for (let stone = 0; stone < pick(detail, 5, 3, 0); stone++) {
      const [dx, , dz] = polar(stone * 1.4 + x, 0.82, 0);
      part.add('matte', blob(detail, 8), {
        at: [x + dx, 0.09, z + dz],
        size: [0.17 + (stone % 3) * 0.05, 0.12, 0.15],
        turn: [0, stone, 0],
        colour: stone % 2 ? '#c98c5c' : '#b3703f',
        vary: 0.1,
      });
    }
    tufts(
      part,
      [
        [x - sx * 0.5, z - sz * 0.75],
        [x + sx * 0.72, z - sz * 0.3],
      ],
      0.05,
      detail,
    );
  }
  nameBoard(
    part,
    'ROBOT RODEO',
    {
      at: [0, 1.5, 7.2],
      wide: 3.8,
      high: 0.76,
      board: '#7a4a28',
      ink: DESERT.light,
      edge: '#c77a45',
      material: 'wood',
      letters: 'glow',
    },
    detail,
  );
  if (detail === 2) return part;
  // A pair of steer's horns in chrome, on top of the sign.
  part.add('gloss', rounded([0.5, 0.42, 0.24], 0.1, detail), {
    at: [0, 2.1, 7.2],
    colour: DESERT.clay,
  });
  for (const side of [-1, 1]) {
    part.add(
      'metal',
      tube(
        [
          [side * 0.2, 2.16, 7.2],
          [side * 0.75, 2.12, 7.2],
          [side * 1.15, 2.3, 7.2],
          [side * 1.3, 2.62, 7.2],
        ],
        0.075,
        detail,
      ),
      { colour: '#e9eef0' },
    );
    part.add('glow', blob(1), {
      at: [side * 0.12, 2.16, 7.33],
      size: [0.055, 0.07, 0.02],
      colour: DESERT.light,
    });
  }
  return part;
}

const ENAMELS: readonly Enamel[] = [
  { paint: '#d04a35', trim: '#f0e6d0', saddle: '#5b3a24', light: '#6ff2dc' },
  { paint: '#2f7fa8', trim: '#f0b429', saddle: '#7b2f3c', light: '#ffd35c' },
  { paint: '#6f9f4c', trim: '#e9e3d2', saddle: '#28406f', light: '#ff9d6b' },
  { paint: '#4a4f58', trim: '#d9623a', saddle: '#8a5a2c', light: '#ff6b5c' },
  { paint: '#8a5ba6', trim: '#cfd6da', saddle: '#2b6f68', light: '#8ff06f' },
];

export default {
  build: (detail) => ({
    static: base(detail),
    deck: deck(detail),
    ...Object.fromEntries(
      ENAMELS.map((paint, index) => [
        `mount-${index}`,
        index < 3 ? bronco(paint, detail) : bull(paint, detail),
      ]),
    ),
    pole: ram(detail),
  }),
  shading: 0.5,
  isApart: true,
} satisfies ModelSource;
