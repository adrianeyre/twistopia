import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import {
  PAINT,
  bar,
  bulb,
  finial,
  flag,
  lathe,
  ring,
  rounded,
  sheet,
  tube,
} from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import {
  around,
  blob,
  bucket,
  chains,
  cycle,
  halo,
  lettering,
  lights,
  painting,
  plaque,
  polar,
  roof,
  stage,
  star,
  surroundings,
} from '../kit/round.ts';
import type { Point } from '../kit/round.ts';

/** These follow the Ride's definition. */
const CHAIN = 4.6;
const ROWS = [
  { radius: 5.5, chairs: 22, offset: 0 },
  { radius: 3.9, chairs: 14, offset: 0.25 },
] as const;
const FLOOR = 0.35;
const EDGE = 6.0;
const PANELS = 22;
const TURN = Math.PI * 2;

const ROYAL = {
  blue: '#1d5fa6',
  deep: '#143f78',
  ice: '#a9d5e6',
  ivory: '#faf0dc',
  rose: '#d96b7c',
  dusk: '#f2b48a',
} as const;

/** Four views of the sea, painted on the boards round the crown. */
const VIEWS: readonly ((u: number, v: number) => string)[] = [
  // Sunset over waves.
  (u, v) => {
    const wave = 0.34 + 0.05 * Math.sin(u * 25);
    if (v < wave)
      return Math.sin(v * 60 + Math.sin(u * 25) * 2) > 0.6
        ? '#dff1ee'
        : v < 0.17
          ? ROYAL.deep
          : ROYAL.blue;
    if (Math.hypot((u - 0.5) * 2, v - 0.4) < 0.24) return '#f9d469';
    return v < 0.62 ? '#f08c5a' : v < 0.8 ? ROYAL.dusk : ROYAL.rose;
  },
  // A sailing boat.
  (u, v) => {
    const wave = 0.26 + 0.04 * Math.sin(u * 22 + 1);
    const [x, y] = [(u - 0.52) * 2, v - 0.27];
    if (y > 0.09 && y < 0.6 && x > -0.32 * (1 - y / 0.6) && x < 0.36 * (1 - y / 0.6))
      return x < 0.02 ? ROYAL.ivory : '#e8574a';
    if (y > -0.03 && y <= 0.09 && Math.abs(x) < 0.3 + y) return '#7b4726';
    if (v < wave) return v < 0.13 ? '#1f7f86' : '#38a39e';
    return v > 0.75 ? '#6db4d9' : ROYAL.ice;
  },
  // A lighthouse at dusk.
  (u, v) => {
    const [x, y] = [(u - 0.45) * 2, v];
    if (Math.abs(x) < 0.13 - y * 0.06 && y > 0.22 && y < 0.72)
      return Math.floor(y * 11) % 2 ? '#d5423a' : ROYAL.ivory;
    if (Math.abs(x) < 0.11 && y >= 0.72 && y < 0.84) return '#ffe08a';
    if (y > 0.74 && y < 0.82 && x > 0) return '#e9dfa8';
    if (y < 0.22 + 0.12 * Math.max(0, 1 - Math.abs(x) * 1.6))
      return x > -0.6 && x < 0.6 && y > 0.1 ? '#5c6a55' : ROYAL.deep;
    return y > 0.7 ? '#33538f' : y > 0.45 ? '#6b6fb0' : '#c98bab';
  },
  // Breakers under gulls.
  (u, v) => {
    const curl = 0.3 + 0.22 * Math.max(0, Math.sin(u * 9 + 0.6)) ** 1.6;
    if (v < curl) return v > curl - 0.08 ? '#f3f8f1' : v > curl - 0.2 ? '#4fb3b0' : '#1b6f8c';
    for (const [x, y] of [
      [0.28, 0.78],
      [0.62, 0.7],
      [0.78, 0.85],
    ] as const) {
      const away = Math.abs(u - x);
      if (away < 0.1 && Math.abs(v - y - away * 0.55 + away ** 2 * 5) < 0.028) return '#34414f';
    }
    return v > 0.7 ? '#8cc6e2' : '#cfe8ee';
  },
];

/** The turning crown. Its origin is level with the pins that the chains hang from. */
function crown(detail: Detail): Part {
  const part = new Part();
  around(PANELS, (angle) => {
    bar(
      part,
      'gloss',
      polar(angle, 1.4, 0.14),
      polar(angle, EDGE - 0.1, 0.14),
      0.055,
      ROYAL.ivory,
      detail,
    );
    if (detail < 2)
      lights(part, polar(angle, 1.7, 0.07), polar(angle, 5.4, 0.07), 7, 0.045, detail);
  });
  for (const { radius, chairs, offset } of ROWS) {
    part.add('gold', ring(radius, 0.065, detail), {
      at: [0, 0.08, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: PAINT.gold,
    });
    around(
      chairs,
      (angle) =>
        detail < 2 &&
        part.add('gold', blob(1), {
          at: polar(angle, radius, 0.02),
          size: [0.1, 0.08, 0.1],
          colour: PAINT.brass,
        }),
      offset,
    );
  }
  // A painted ceiling, like a sky.
  part.add(
    'gloss',
    painting(
      pick(detail, 88, 44, 22),
      pick(detail, 10, 5, 2),
      (u, v) => polar(u * TURN, 1.35 + (EDGE - 1.4) * v, 0.6 - v * 0.35),
      (u, v) =>
        v > 0.88
          ? PAINT.gold
          : Math.floor(u * 22) % 2
            ? v > 0.45
              ? ROYAL.ice
              : '#c9e5ee'
            : v > 0.45
              ? ROYAL.ivory
              : '#f6dfb4',
    ),
    {},
  );
  // The middle hangs down in a mirrored drum that hides the joint it leans on.
  part.add(
    'gloss',
    lathe(
      [
        [1.35, -0.42],
        [1.55, -0.3],
        [1.6, 0.1],
        [1.5, 0.3],
        [1.4, 0.62],
      ],
      pick(detail, 44, 22, 11),
    ),
    { colour: ROYAL.blue },
  );
  part.add('gold', ring(1.56, 0.05, detail), {
    at: [0, -0.3, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.gold,
  });
  halo(part, 1.66, 0.0, 22, 0.05, detail);

  // The crown has two tiers of pictures, with a bell-shaped roof above each.
  const tier = (radius: number, low: number, high: number, count: number, first: number) => {
    const lean = 0.16;
    around(count, (angle, index) => {
      const half = Math.PI / count;
      const view = cycle(VIEWS, index + first);
      part.add(
        'gloss',
        painting(
          pick(detail, 20, 10, 4),
          pick(detail, 16, 8, 3),
          (u, v) =>
            polar(
              angle + (u - 0.5) * 2 * half * 0.9,
              (radius + v * lean) / Math.cos((u - 0.5) * 0.02),
              low + v * (high - low),
            ),
          view,
        ),
        {},
      );
      const edge = angle + half;
      // Gilded scrolls between the pictures.
      part.add('gold', rounded([0.16, high - low + 0.22, 0.12], 0.04, detail), {
        at: polar(edge, radius + lean / 2 + 0.02, (low + high) / 2 + 0.03),
        turn: [0.18, edge, 0],
        colour: PAINT.gold,
      });
      if (detail === 2) return;
      for (const [y, spin] of [
        [high + 0.16, 0],
        [low - 0.02, Math.PI],
      ] as const) {
        for (const side of [-1, 1]) {
          part.add('gold', new TorusGeometry(0.11, 0.032, 6, pick(detail, 16, 9, 6), 4.6), {
            at: polar(edge + (side * 0.13) / radius, radius + (y > low ? lean : 0) + 0.05, y),
            turn: [0, edge, side > 0 ? spin : Math.PI - spin],
            colour: PAINT.gold,
          });
        }
      }
      part.add('gloss', blob(1), {
        at: polar(edge, radius + lean / 2 + 0.1, (low + high) / 2 + 0.03),
        size: [0.055, 0.13, 0.05],
        colour: index % 2 ? ROYAL.rose : ROYAL.blue,
      });
      bulb(part, polar(edge, radius + lean + 0.1, high + 0.02), 0.055, detail);
      // The top of each picture is an arch with a shell on it.
      part.add(
        'gold',
        tube(
          Array.from({ length: 7 }, (_, step) =>
            polar(
              angle + (step / 3 - 1) * half * 0.88,
              radius + lean + 0.03,
              high + 0.02 + Math.cos((step / 3 - 1) * 1.5) * 0.14,
            ),
          ),
          0.03,
          1,
        ),
        { colour: PAINT.gold },
      );
      part.add(
        'gloss',
        sheet(8, 1, (u, v) =>
          polar(
            angle + (u - 0.5) * 2 * half * 0.86,
            radius + lean + 0.01,
            high + v * Math.max(0, Math.cos((u - 0.5) * 3)) * 0.15,
          ),
        ),
        { colour: ROYAL.rose },
      );
      for (const side of [-0.45, 0.45])
        bulb(part, polar(angle + side * half, radius + 0.05, low - 0.05), 0.045, detail);
    });
    for (const [y, out] of [
      [low, 0],
      [high, lean],
    ] as const) {
      part.add('gold', ring(radius + out, 0.05, detail), {
        at: [0, y, 0],
        turn: [Math.PI / 2, 0, 0],
        colour: PAINT.gold,
      });
    }
    part.add(
      'cloth',
      new CylinderGeometry(
        radius + lean - 0.04,
        radius - 0.04,
        high - low,
        pick(detail, 66, 33, 16),
        1,
        true,
      ),
      { at: [0, (low + high) / 2, 0], colour: ROYAL.ivory },
    );
  };
  tier(EDGE + 0.05, 0.1, 1.1, PANELS, 0);
  roof(
    part,
    {
      outline: (share) => [2.5 + (EDGE + 0.2 - 2.5) * share, 1.08 + 1.15 * (1 - share) ** 1.7],
      panels: PANELS,
      material: 'cloth',
      colours: [ROYAL.blue, ROYAL.ivory],
      puff: 0.06,
    },
    detail,
  );
  part.add('gloss', new CylinderGeometry(2.5, 2.5, 0.5, pick(detail, 40, 20, 10), 1, true), {
    at: [0, 2.35, 0],
    colour: ROYAL.deep,
  });
  tier(2.62, 2.35, 3.15, 10, 1);
  roof(
    part,
    {
      outline: (share) => [0.25 + (2.75 - 0.25) * share, 3.12 + 1.35 * (1 - share) ** 1.9],
      panels: 20,
      material: 'cloth',
      colours: [ROYAL.ivory, ROYAL.blue],
      puff: 0.04,
    },
    detail,
  );
  around(
    PANELS,
    (angle) => detail < 2 && finial(part, polar(angle, EDGE + 0.23, 1.24), 0.13, detail),
    0.5,
  );
  around(10, (angle) => detail < 2 && finial(part, polar(angle, 2.8, 3.28), 0.12, detail), 0.5);
  // A golden shell of waves holds up a star.
  part.add(
    'gold',
    lathe(
      [
        [0.3, 4.3],
        [0.42, 4.46],
        [0.3, 4.6],
        [0.12, 4.8],
        [0.1, 5.0],
      ],
      pick(detail, 24, 12, 6),
    ),
    { colour: PAINT.gold },
  );
  for (const turn of [0, Math.PI / 2])
    part.add('gold', plaque(star(8, 0.42, 0.2), 0.08, detail), {
      at: [0, 5.35, 0],
      turn: [0, turn, 0],
      colour: PAINT.gold,
    });
  return part;
}

/** The column that lifts the crown. It slides up out of the middle of the base. */
function lift(detail: Detail): Part {
  const part = new Part();
  part.add('metal', new CylinderGeometry(1.12, 1.12, 5.0, pick(detail, 40, 20, 10), 1, true), {
    at: [0, -2.6, 0],
    colour: '#dfe6ea',
  });
  part.add('gloss', new SphereGeometry(1.3, pick(detail, 32, 16, 8), pick(detail, 20, 10, 6)), {
    at: [0, 0.1, 0],
    colour: ROYAL.deep,
  });
  for (let index = 0; index < 5; index++)
    part.add('gold', ring(1.13, 0.045, detail), {
      at: [0, -0.95 - index * 0.75, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: PAINT.gold,
    });
  around(
    8,
    (angle) =>
      detail < 2 &&
      lights(part, polar(angle, 1.15, -1.0), polar(angle, 1.15, -4.7), 12, 0.04, detail),
  );
  return part;
}

function chair(colour: string, trim: string, jewel: string, detail: Detail): Part {
  const part = new Part();
  chains(part, { seat: -CHAIN + 0.24, width: 0.58, front: 0.12, back: 0.17 }, detail);
  const seat = new Part();
  bucket(seat, { width: 0.58, colour, trim: PAINT.gold, back: 0.6 }, detail);
  if (detail < 2) {
    // A painted wave curls across the back.
    seat.add('gloss', new CylinderGeometry(0.2, 0.2, 0.02, pick(detail, 22, 12, 6)), {
      at: [0, 0.3, 0.33],
      turn: [Math.PI / 2 - 0.12, 0, 0],
      colour: trim,
    });
    seat.add('gold', new TorusGeometry(0.205, 0.018, 6, pick(detail, 24, 12, 8)), {
      at: [0, 0.3, 0.34],
      turn: [-0.12, 0, 0],
      colour: PAINT.gold,
    });
    seat.add(
      'gloss',
      tube(
        [
          [-0.16, 0.22, 0.345],
          [-0.05, 0.25, 0.345],
          [0.06, 0.38, 0.352],
          [0.12, 0.34, 0.352],
          [0.07, 0.3, 0.348],
        ],
        0.02,
        1,
      ),
      { colour: jewel },
    );
    for (const side of [-1, 1])
      seat.add('gold', new TorusGeometry(0.07, 0.017, 5, 14, 4.6), {
        at: [side * 0.29, 0.1, 0.02],
        turn: [0, Math.PI / 2, side],
        colour: PAINT.gold,
      });
  }
  part.join(seat, { at: [0, -CHAIN, 0] });
  return part;
}

function base(detail: Detail): Part {
  const part = new Part();
  stage(part, 6.9, FLOOR, { edge: ROYAL.deep, floor: '#c4a06d' }, detail);
  part.add('gold', ring(6.98, 0.035, detail), {
    at: [0, FLOOR - 0.04, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.gold,
  });
  halo(part, 7.03, 0.16, 56, 0.045, detail);
  const sides = pick(detail, 48, 24, 12);
  part.add(
    'gloss',
    lathe(
      [
        [1.85, FLOOR],
        [1.85, 0.62],
        [1.7, 0.72],
        [1.62, 0.82],
        [1.62, 3.0],
      ],
      sides,
    ),
    { colour: ROYAL.ivory },
  );
  part.add(
    'gold',
    lathe(
      [
        [1.62, 2.98],
        [1.82, 3.08],
        [1.82, 3.2],
        [1.6, 3.32],
        [1.14, 3.4],
      ],
      sides,
    ),
    { colour: PAINT.gold },
  );
  around(10, (angle, index) => {
    const half = Math.PI / 10;
    // Tall mirrors, each in a gold arch.
    part.add(
      'glass',
      sheet(pick(detail, 8, 4, 2), pick(detail, 10, 5, 2), (u, v) => {
        const x = u * 2 - 1;
        return polar(
          angle + x * half * 0.66,
          1.645,
          0.95 + v * (1.45 + 0.28 * Math.sqrt(Math.max(0, 1 - x * x))),
        );
      }),
      { colour: '#d4e8ef' },
    );
    const edge = angle + half;
    bar(part, 'gold', polar(edge, 1.66, 0.8), polar(edge, 1.66, 3.0), 0.06, PAINT.gold, detail);
    if (detail === 2) return;
    const arch = Array.from({ length: 11 }, (_, step): Point => {
      const x = step / 5 - 1;
      return polar(angle + x * half * 0.68, 1.665, 2.4 + 0.3 * Math.sqrt(Math.max(0, 1 - x * x)));
    });
    part.add(
      'gold',
      tube(
        [polar(angle - half * 0.68, 1.665, 0.94), ...arch, polar(angle + half * 0.68, 1.665, 0.94)],
        0.03,
        1,
      ),
      { colour: PAINT.gold },
    );
    part.add('gloss', blob(1), {
      at: polar(angle, 1.68, 2.84),
      size: [0.07, 0.07, 0.04],
      colour: index % 2 ? ROYAL.rose : ROYAL.blue,
    });
    lights(part, polar(edge, 1.74, 0.85), polar(edge, 1.74, 2.95), 8, 0.038, detail);
    part.add('gloss', new TorusGeometry(0.13, 0.03, 6, 16, 4.6), {
      at: polar(edge, 1.86, 3.3),
      turn: [0, edge, 0.8],
      colour: PAINT.gold,
    });
  });
  surroundings(
    part,
    { halfWidth: 10.2, halfDepth: 10.2, entrance: -3, exit: 3, top: FLOOR, until: 6.7, round: 6.9 },
    detail,
  );
  // A wide ring of pale paving, for the chairs to fly over.
  part.add(
    'matte',
    lathe(
      [
        [9.3, 0.02],
        [9.3, 0.07],
        [8, 0.07],
        [6.9, 0.07],
      ],
      pick(detail, 72, 36, 16),
    ),
    { colour: (x, _, z) => (Math.sin(Math.atan2(x, z) * 36) > 0 ? '#d8ccb0' : '#c5b796') },
  );

  part.add('gloss', rounded([4.0, 0.72, 0.12], 0.06, detail), {
    at: [0, 1.62, 10.2],
    colour: ROYAL.deep,
  });
  lettering(
    part,
    'WAVE SWINGER',
    { at: [0, 1.62, 10.28], height: 0.36, colour: PAINT.gold },
    detail,
  );
  for (const x of [-1.6, 1.6])
    bar(part, 'gold', [x, 0, 10.16], [x, 2.1, 10.16], 0.055, PAINT.gold, detail);
  if (detail < 2) {
    // Curling waves along the top of the sign.
    for (let index = 0; index < 9; index++) {
      part.add('gold', new TorusGeometry(0.15, 0.04, 6, pick(detail, 16, 9, 6), 4.4), {
        at: [-1.6 + index * 0.4, 2.06, 10.2],
        turn: [0, 0, 0.4],
        colour: index % 2 ? PAINT.gold : PAINT.brass,
      });
      bulb(part, [-1.6 + index * 0.4, 2.06, 10.2], 0.05, detail);
      bulb(part, [-1.6 + index * 0.4, 1.2, 10.27], 0.035, detail);
    }
  }
  for (const side of [-1, 1]) {
    for (const z of [-9.1, 9.1]) {
      const x = side * 9.1;
      // An urn of roses on a plinth in every corner.
      part.add('gloss', rounded([0.95, 0.75, 0.95], 0.06, detail), {
        at: [x, 0.38, z],
        colour: ROYAL.ivory,
      });
      part.add('gold', rounded([1.05, 0.08, 1.05], 0.03, detail), {
        at: [x, 0.78, z],
        colour: PAINT.gold,
      });
      part.add(
        'gloss',
        lathe(
          [
            [0.16, 0.8],
            [0.12, 0.95],
            [0.34, 1.15],
            [0.42, 1.4],
            [0.5, 1.46],
            [0.44, 1.5],
            [0.3, 1.46],
          ],
          pick(detail, 26, 14, 8),
        ),
        { at: [x, 0, z], colour: ROYAL.blue },
      );
      part.add('leaf', blob(detail, 16), {
        at: [x, 1.66, z],
        size: [0.52, 0.42, 0.52],
        colour: '#3f7f3c',
      });
      if (detail < 2)
        around(14, (angle, index) =>
          part.add('gloss', blob(1), {
            at: [
              x + Math.sin(angle * 3) * (0.5 - index * 0.022),
              1.6 + index * 0.033,
              z + Math.cos(angle * 3) * (0.5 - index * 0.022),
            ],
            size: 0.095,
            colour: cycle([ROYAL.rose, ROYAL.ivory, '#c23b52'], index),
          }),
        );
      flag(part, [x, 1.0, z - Math.sign(z) * 1.1], 3.4, side > 0 ? ROYAL.blue : ROYAL.rose, detail);
      bar(
        part,
        'metal',
        [x, 0, z - Math.sign(z) * 1.1],
        [x, 1.0, z - Math.sign(z) * 1.1],
        0.05,
        PAINT.white,
        detail,
      );
    }
  }
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    ring: crown(detail),
    lift: lift(detail),
    'chair-0': chair(ROYAL.blue, ROYAL.ivory, ROYAL.blue, detail),
    'chair-1': chair(ROYAL.ivory, ROYAL.blue, ROYAL.ivory, detail),
    'chair-2': chair(ROYAL.rose, ROYAL.ivory, ROYAL.rose, detail),
    'chair-3': chair('#2f9aa0', ROYAL.ivory, '#2f9aa0', detail),
  }),
  shading: 0.5,
} satisfies ModelSource;
