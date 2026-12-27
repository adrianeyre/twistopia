import { Color, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, bar, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import {
  around,
  blob,
  bucket,
  chains,
  cycle,
  painting,
  plaque,
  polar,
  stage,
  star,
  surroundings,
} from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { halo, level, lights, nameBoard } from '../kit/swings.ts';

/** These follow the Ride's definition. */
const CHAIN = 4.6;
const PINS = 3.6;
const CHAIRS = 12;
const FLOOR = 0.35;
const TURN = Math.PI * 2;

const SPACE = {
  night: '#171a45',
  violet: '#4a2f9a',
  plum: '#7a3fb8',
  ice: '#9fe6ff',
  blue: '#3f8fe8',
  silver: '#cfd8e6',
  ember: '#ffb347',
  sun: '#ffd257',
  pink: '#ff6fb5',
} as const;

/** A flat star that stands out from a surface. */
const starAt = (
  part: Part,
  at: Point,
  turn: Point,
  size: number,
  detail: Detail,
  colour = '#ffe9a6',
) =>
  part.add('glow', plaque(star(5, size, size * 0.42), size * 0.16, detail === 0 ? 1 : 2), {
    at,
    turn,
    colour,
  });

/** Where the comet is on its way round. It starts at the head, and its tail trails behind. */
const orbit = (share: number): Point => {
  const angle = -share * TURN * 0.93;
  return polar(angle, 3.35 - share * 0.9, 1.75 + 1.5 * share ** 0.8);
};

/** The comet: a ball of ice that shines, with a long tail in three colours. */
function comet(part: Part, detail: Detail): void {
  const [hx, hy, hz] = orbit(0);
  part.add('glow', blob(detail, 26), { at: [hx, hy, hz], size: 0.62, colour: '#dff8ff' });
  // Broken plates of ice round the glowing heart.
  if (detail < 2)
    for (let index = 0; index < 22; index++) {
      const [turn, rise] = [index * 2.4, 1 - ((index + 0.5) / 22) * 2];
      const flat = Math.sqrt(1 - rise * rise);
      part.add('glow', new SphereGeometry(1, 6, 4), {
        at: [hx + Math.sin(turn) * flat * 0.6, hy + rise * 0.6, hz + Math.cos(turn) * flat * 0.6],
        size: [0.17, 0.11 + 0.04 * (index % 3), 0.17],
        turn: [index, index * 2, 0],
        colour: cycle([SPACE.ice, '#c3efff', '#7cc8f5'], index),
      });
    }
  const strand = (shift: number, up: number, thick: number, colour: string, far: number) =>
    part.add(
      'glow',
      sweep({
        path: Array.from({ length: 26 }, (_, index) => {
          const share = (index / 25) * far;
          const [x, y, z] = orbit(share);
          const spin = share * 26 + shift;
          const out = 1 + (Math.cos(spin) * 0.3 * (0.35 + share)) / 3;
          return [x * out, y + Math.sin(spin) * 0.3 * (0.35 + share) + up, z * out] as Point;
        }),
        rows: pick(detail, 110, 48, 18),
        sides: pick(detail, 9, 6, 4),
        radius: (along) => thick * (1 - along) ** 0.8 + 0.012,
      }),
      { colour },
    );
  strand(0, 0, 0.46, SPACE.ice, 0.98);
  if (detail === 2) return;
  strand(2.1, 0.02, 0.27, SPACE.blue, 0.92);
  strand(4.2, -0.02, 0.27, '#b98cff', 0.86);
  strand(5.4, 0.1, 0.12, '#ffffff', 0.7);
  for (let index = 0; index < 26; index++) {
    const share = 0.08 + (index / 26) * 0.88;
    const [x, y, z] = orbit(share);
    const out = 1 + 0.17 * Math.sin(index * 2.4);
    starAt(
      part,
      [x * out, y + 0.42 * Math.cos(index * 2.4) + 0.05, z * out],
      [0.4, index, 0],
      0.09 + 0.05 * (index % 3),
      detail,
    );
  }
}

/** The turning sky. Its origin is level with the pins that the chains hang from. */
function ring(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 96, 48, 24);
  const EDGE = 4.25;
  /** A spiral galaxy, with stars scattered over the dark. */
  const sky = (u: number, v: number): string => {
    if (v > 0.94) return SPACE.silver;
    const arm = Math.sin(u * TURN * 2 - v * 9);
    if (arm > 0.72) return '#a88be8';
    if (arm > 0.35) return SPACE.plum;
    return arm > -0.2 ? SPACE.violet : SPACE.night;
  };
  part.add(
    'gloss',
    painting(
      sides,
      pick(detail, 20, 10, 4),
      (u, v) => polar(u * TURN, 0.9 + (EDGE - 0.9) * v, 1.35 - 0.95 * v ** 1.6),
      sky,
      true,
    ),
  );
  part.add(
    'gloss',
    painting(
      sides,
      pick(detail, 14, 7, 3),
      (u, v) => polar(u * TURN, 1.2 + (EDGE - 1.2) * v, 0.28 + 0.05 * v),
      sky,
    ),
  );
  // Stars lie scattered over the dark.
  for (let index = 0; index < pick(detail, 46, 24, 0); index++) {
    const v = 0.3 + 0.62 * Math.sqrt((index + 0.5) / 46);
    const at = polar(index * 2.4, 0.9 + (EDGE - 0.9) * v, 1.37 - 0.95 * v ** 1.6);
    part.add('glow', plaque(star(4, 0.07 + 0.05 * (index % 3), 0.03), 0.02, 2), {
      at,
      turn: [-Math.PI / 2, 0, index],
      colour: '#f4efff',
    });
  }
  part.add(
    'gloss',
    lathe(
      [
        [EDGE, 0.31],
        [EDGE + 0.1, 0.36],
        [EDGE, 0.42],
      ],
      sides,
    ),
    { colour: SPACE.silver },
  );
  halo(part, EDGE + 0.12, 0.36, 48, 0.055, detail);
  around(CHAIRS, (angle) => {
    bar(
      part,
      'metal',
      polar(angle, 1.1, 0.08),
      polar(angle, PINS + 0.18, 0.08),
      0.075,
      SPACE.silver,
      detail,
    );
    bar(
      part,
      'metal',
      polar(angle, PINS, 0.0),
      polar(angle, PINS, 0.32),
      0.05,
      SPACE.silver,
      detail,
    );
    part.add('gloss', blob(detail, 14), {
      at: polar(angle, PINS, 0.02),
      size: [0.15, 0.12, 0.15],
      colour: SPACE.plum,
    });
    lights(part, polar(angle, 1.3, -0.02), polar(angle, PINS, -0.02), 7, 0.05, detail);
    const between = angle + TURN / CHAIRS / 2;
    if (detail < 2) {
      bar(
        part,
        'metal',
        polar(between, EDGE - 0.15, 0.32),
        polar(between, EDGE - 0.15, -0.2),
        0.01,
        SPACE.silver,
        2,
      );
      starAt(part, polar(between, EDGE - 0.15, -0.36), [0, between, 0], 0.2, detail);
    }
  });
  level(part, 'gold', PINS, 0.05, 0.09, PAINT.gold, detail);
  part.add(
    'gloss',
    lathe(
      [
        [1.0, -0.5],
        [1.28, -0.34],
        [1.32, 0.1],
        [1.2, 0.34],
      ],
      pick(detail, 40, 20, 10),
    ),
    { colour: SPACE.violet },
  );
  level(part, 'gold', 1.32, 0.045, -0.2, PAINT.gold, detail);

  // The sun that the comet goes round, with flames that curl.
  const heart = 2.35;
  part.add(
    'gold',
    lathe(
      [
        [0.95, 1.3],
        [0.7, 1.42],
        [0.42, 1.55],
        [0.4, 1.8],
      ],
      pick(detail, 30, 15, 8),
    ),
    { colour: PAINT.gold },
  );
  part.add('glow', blob(detail, 34), {
    at: [0, heart, 0],
    size: 0.92,
    colour: (x, y, z) =>
      Math.sin(x * 5 + y * 3) * Math.sin(z * 5 - y * 4) > 0.2 ? '#ff9c3a' : SPACE.sun,
  });
  const flames = pick(detail, 26, 18, 8);
  for (let index = 0; index < flames; index++) {
    const [turn, rise] = [index * 2.4, 1 - ((index + 0.5) / flames) * 1.85];
    const flat = Math.sqrt(Math.max(0, 1 - rise * rise));
    const way: Point = [Math.sin(turn) * flat, rise, Math.cos(turn) * flat];
    const side: Point = [Math.cos(turn) * 0.22, 0.1, -Math.sin(turn) * 0.22];
    const at = (far: number, bend: number): Point => [
      way[0] * far + side[0] * bend,
      heart + way[1] * far + side[1] * bend,
      way[2] * far + side[2] * bend,
    ];
    part.add(
      'glow',
      sweep({
        path: [at(0.84, 0), at(1.08, 0.3), at(1.3 + 0.12 * (index % 2), 1.0)],
        rows: pick(detail, 6, 4, 1),
        sides: pick(detail, 6, 5, 3),
        radius: (along) => 0.15 * (1 - along) + 0.008,
      }),
      { colour: index % 2 ? '#ff8a2a' : SPACE.ember },
    );
  }
  comet(part, detail);
  for (let index = 0; index < 5; index++) {
    // Thin rods hold up the comet.
    const at = orbit(index * 0.2);
    bar(
      part,
      'metal',
      [at[0] * 0.98, 0.7, at[2] * 0.98],
      at,
      0.03,
      SPACE.silver,
      detail === 0 ? 1 : 2,
    );
  }
  return part;
}

/** The mast that lifts the sky, with rings of neon. */
function lift(detail: Detail): Part {
  const part = new Part();
  part.add('metal', new CylinderGeometry(0.82, 0.82, 4.9, pick(detail, 36, 18, 9), 1, true), {
    at: [0, -2.4, 0],
    colour: SPACE.silver,
  });
  part.add('gloss', blob(detail, 24), { at: [0, 0.05, 0], size: 0.95, colour: SPACE.night });
  for (let index = 0; index < 8; index++)
    part.add('glow', new TorusGeometry(0.84, 0.035, 5, pick(detail, 40, 20, 10)), {
      at: [0, -0.8 - index * 0.45, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: cycle([SPACE.ice, SPACE.blue, '#b98cff', SPACE.pink], index),
    });
  return part;
}

/** A silver space sled for two. The origin is the pin, and it faces -Z. */
function chair(colour: string, neon: string, detail: Detail): Part {
  const part = new Part();
  chains(part, { seat: -CHAIN + 0.24, width: 1.16, front: 0.12, back: 0.18 }, detail);
  const seat = new Part();
  bucket(seat, { width: 1.14, colour, trim: SPACE.silver, back: 0.6 }, detail);
  // A fin and an engine at each side, with a flame that glows.
  for (const side of [-1, 1]) {
    seat.add(
      'metal',
      lathe(
        [
          [0, -0.42],
          [0.07, -0.34],
          [0.11, -0.12],
          [0.11, 0.2],
          [0.085, 0.3],
          [0.1, 0.36],
          [0.05, 0.36],
        ],
        pick(detail, 14, 8, 5),
      ),
      { at: [side * 0.5, -0.17, 0.14], turn: [Math.PI / 2, 0, 0], colour: SPACE.silver },
    );
    seat.add(
      'glow',
      lathe(
        [
          [0.075, 0],
          [0.09, 0.08],
          [0.05, 0.24],
          [0, 0.42],
        ],
        pick(detail, 10, 6, 4),
      ),
      {
        at: [side * 0.5, -0.17, 0.48],
        turn: [Math.PI / 2, 0, 0],
        colour: neon,
      },
    );
    if (detail === 2) continue;
    seat.add('gloss', plaque(star(3, 0.24, 0.09), 0.035, 1), {
      at: [side * 0.585, -0.06, 0.32],
      turn: [0, Math.PI / 2, 0],
      colour: SPACE.silver,
    });
  }
  if (detail < 2) {
    for (const x of [-0.29, 0.29])
      seat.add('cloth', rounded([0.5, 0.05, 0.36], 0.02, 1), {
        at: [x, -0.02, -0.03],
        colour: SPACE.night,
      });
    // A small comet flies across the back.
    seat.add('glow', blob(1), {
      at: [-0.2, 0.24, 0.335],
      size: [0.085, 0.085, 0.03],
      colour: '#f2fbff',
    });
    seat.add(
      'glow',
      sweep({
        path: [
          [-0.2, 0.24, 0.335],
          [0.06, 0.36, 0.34],
          [0.36, 0.4, 0.325],
        ],
        rows: 8,
        sides: 5,
        radius: (along) => 0.06 * (1 - along) + 0.004,
      }),
      { colour: neon },
    );
    for (const [x, y, size] of [
      [0.1, 0.2, 0.05],
      [0.34, 0.24, 0.04],
      [-0.4, 0.42, 0.045],
    ] as const)
      starAt(seat, [x, y, 0.33], [-0.1, 0, 0.2], size, 1);
  }
  part.join(seat, { at: [0, -CHAIN, 0] });
  return part;
}

/** A planet on a stand, with rings if a colour is given for them. */
function planet(
  part: Part,
  [x, y, z]: Point,
  radius: number,
  bands: readonly string[],
  detail: Detail,
  rings?: string,
): void {
  bar(part, 'metal', [x, 0, z], [x, y, z], 0.07, SPACE.silver, detail);
  part.add(
    'gloss',
    lathe(
      [
        [0.42, 0],
        [0.42, 0.08],
        [0.2, 0.16],
        [0.09, 0.3],
      ],
      pick(detail, 22, 12, 6),
    ),
    { at: [x, 0, z], colour: SPACE.violet },
  );
  part.add('gloss', new SphereGeometry(radius, pick(detail, 34, 18, 9), pick(detail, 26, 14, 7)), {
    at: [x, y, z],
    turn: [0.25, 0, 0.3],
    colour: (px, py, pz) => {
      const up = (py - y) / radius + 0.06 * Math.sin((px + pz) * (7 / radius));
      return cycle(bands, Math.floor((up + 1.2) * 4.2));
    },
  });
  if (!rings) return;
  for (const [inner, outer, colour] of [
    [1.3, 1.62, rings],
    [1.68, 1.95, SPACE.silver],
  ] as const)
    for (const flip of [false, true])
      part.add(
        'gloss',
        sheet(
          pick(detail, 48, 24, 12),
          1,
          (u, v) => polar(u * TURN, radius * (inner + (outer - inner) * v), flip ? -0.015 : 0.015),
          !flip,
        ),
        { at: [x, y, z], turn: [0.35, 0, 0.32], colour },
      );
}

function base(detail: Detail): Part {
  const part = new Part();
  stage(part, 4.7, FLOOR, { edge: SPACE.night, floor: '#5a5790' }, detail);
  level(part, 'metal', 4.77, 0.035, FLOOR - 0.04, SPACE.silver, detail);
  halo(part, 4.82, 0.16, 40, 0.045, detail);
  if (detail < 2) {
    // The paths of the planets are set into the floor.
    for (const [radius, dots] of [
      [2.3, 1],
      [3.1, 2],
      [4.2, 3],
    ] as const) {
      part.add('gold', new TorusGeometry(radius, 0.018, 4, 80), {
        at: [0, FLOOR, 0],
        turn: [Math.PI / 2, 0, 0],
        colour: PAINT.gold,
      });
      around(dots, (angle) =>
        part.add('gold', new CylinderGeometry(0.13, 0.13, 0.024, 20), {
          at: polar(angle + radius * 2, radius, FLOOR),
          colour: PAINT.gold,
        }),
      );
    }
    for (let index = 0; index < 34; index++) {
      const at = polar(index * 2.4, 1.9 + 2.6 * Math.sqrt((index + 0.5) / 34), FLOOR + 0.004);
      part.add('gloss', plaque(star(4, 0.1 + 0.05 * (index % 3), 0.035), 0.016, 1), {
        at,
        turn: [-Math.PI / 2, 0, index],
        colour: '#dfe6ff',
      });
    }
  }
  const sides = pick(detail, 44, 22, 11);
  // The foot of the tower is a launch pad, with portholes that shine.
  part.add(
    'gloss',
    lathe(
      [
        [1.58, FLOOR],
        [1.58, 0.55],
        [1.34, 0.7],
        [1.2, 1.1],
        [1.12, 2.6],
        [1.0, 3.5],
      ],
      sides,
    ),
    {
      colour: (_, y) => (y < 0.6 ? SPACE.silver : SPACE.violet),
    },
  );
  part.add(
    'metal',
    lathe(
      [
        [1.0, 3.46],
        [1.18, 3.56],
        [1.18, 3.7],
        [0.84, 3.8],
      ],
      sides,
    ),
    { colour: SPACE.silver },
  );
  halo(part, 1.2, 3.63, 16, 0.05, detail);
  around(6, (angle) => {
    part.add(
      'metal',
      new TorusGeometry(0.27, 0.05, pick(detail, 8, 5, 4), pick(detail, 26, 14, 8)),
      { at: polar(angle, 1.16, 2.0), turn: [0, angle, 0], colour: SPACE.silver },
    );
    part.add('glow', blob(detail === 0 ? 1 : 2, 14), {
      at: polar(angle, 1.12, 2.0),
      turn: [0, angle, 0],
      size: [0.25, 0.25, 0.07],
      colour: SPACE.ice,
    });
    const side = angle + TURN / 12;
    part.add(
      'gloss',
      sheet(2, pick(detail, 8, 4, 2), (u, v) =>
        polar(
          side + (u - 0.5) * 0.09,
          1.16 + 0.42 * (1 - v) ** 2 + (u === 0.5 ? 0.16 * (1 - v * 0.5) : 0),
          0.6 + v * 2.5,
        ),
      ),
      { colour: SPACE.silver },
    );
    if (detail < 2) starAt(part, polar(angle, 1.13, 2.95), [0, angle, 0], 0.15, detail);
  });
  surroundings(
    part,
    { halfWidth: 8.7, halfDepth: 8.7, entrance: -3, exit: 3, top: FLOOR, until: 4.6, round: 4.7 },
    detail,
  );
  // Moon dust round the deck, with craters.
  part.add(
    'matte',
    lathe(
      [
        [7.9, 0.02],
        [7.85, 0.06],
        [6.2, 0.06],
        [4.7, 0.06],
      ],
      pick(detail, 72, 36, 16),
    ),
    {
      colour: (x, _, z) =>
        Math.sin(x * 1.7 + 1) * Math.sin(z * 1.9) > 0.35 ? '#a9a8bd' : '#bcbbcf',
    },
  );
  const craters = pick(detail, 17, 17, 0);
  around(craters, (angle, index) => {
    const at = polar(angle + 0.1, 5.7 + (index % 4) * 0.5, 0.06);
    if (at[2] > 3.5 && Math.abs(Math.abs(at[0]) - 3) < 1.4) return;
    const size = 0.26 + 0.13 * (index % 3);
    part.add(
      'matte',
      lathe(
        [
          [1.25, 0],
          [1, 0.16],
          [0.82, 0.12],
          [0.5, 0.03],
          [0, 0.02],
        ],
        pick(detail, 18, 10, 6),
      ),
      { at, size, colour: '#9a99b2' },
    );
  });
  nameBoard(
    part,
    'COMET CHAINS',
    {
      at: [0, 1.62, 8.7],
      high: 0.34,
      board: SPACE.night,
      trim: SPACE.plum,
      ink: SPACE.ice,
      inkIs: 'glow',
      posts: SPACE.silver,
    },
    detail,
  );
  if (detail < 2) {
    part.add('glow', blob(1), { at: [-1.72, 2.16, 8.72], size: 0.17, colour: '#e6fbff' });
    part.add(
      'glow',
      sweep({
        path: [
          [-1.72, 2.16, 8.72],
          [-0.6, 2.42, 8.72],
          [0.9, 2.3, 8.72],
          [1.95, 2.12, 8.72],
        ],
        rows: 24,
        sides: 6,
        radius: (along) => 0.12 * (1 - along) + 0.01,
      }),
      { colour: SPACE.blue },
    );
  }
  planet(part, [-7.2, 2.0, 7.0], 0.62, ['#e0a26a', '#f3d3a0', '#c9824e'], detail, '#e8c98a');
  planet(part, [7.2, 1.7, 7.0], 0.72, ['#3f8fe8', '#57b46a', '#dff1ff', '#3f8fe8'], detail);
  planet(part, [7.3, 2.3, -7.1], 0.95, ['#c9d6f2', '#7fa8e8', '#a9c4f2'], detail, SPACE.pink);
  planet(part, [-7.3, 1.8, -7.2], 0.8, ['#c8512f', '#e07a45', '#a83c26'], detail);
  planet(part, [-5.9, 1.1, -7.7], 0.36, ['#d9d9e6', '#b5b5c9'], detail);
  planet(part, [5.7, 1.2, 7.7], 0.3, ['#d9d9e6', '#b5b5c9'], detail);
  for (const [x, z] of [
    [-7.9, 0],
    [7.9, 0],
    [0, -8.0],
  ] as const) {
    // A beacon with three stars on wires.
    for (const [dx, dz, high, size] of [
      [0, 0, 2.7, 0.34],
      [-0.4, 0.25, 1.9, 0.23],
      [0.4, 0.2, 1.5, 0.19],
    ] as const) {
      part.add(
        'metal',
        tube(
          [
            [x + dx * 0.3, 0, z + dz * 0.3],
            [x + dx * 0.6, high * 0.6, z + dz * 0.6],
            [x + dx, high, z + dz],
          ],
          0.028,
          detail === 0 ? 1 : detail,
        ),
        { colour: SPACE.silver },
      );
      starAt(
        part,
        [x + dx, high + size * 0.7, z + dz],
        [0, x === 0 ? 0 : Math.PI / 2, 0],
        size,
        detail,
      );
    }
    for (let stone = 0; stone < 5 && detail < 2; stone++)
      part.add('matte', new SphereGeometry(1, 7, 5), {
        at: [x + (random() - 0.5) * 1.1, 0.08, z + (random() - 0.5) * 1.1],
        size: 0.16 + random() * 0.14,
        colour: new Color('#8d8ca6').getStyle(),
        vary: 0.1,
      });
  }
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    ring: ring(detail),
    lift: lift(detail),
    'chair-0': chair(SPACE.plum, SPACE.ice, detail),
    'chair-1': chair(SPACE.blue, SPACE.ember, detail),
    'chair-2': chair('#d8dfee', SPACE.pink, detail),
  }),
  shading: 0.45,
} satisfies ModelSource;
