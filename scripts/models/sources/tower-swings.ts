import { CylinderGeometry, TorusGeometry } from 'three';
import { smooth } from '../kit/buildings.ts';
import { PAINT, bar, bulb, lathe, ring, rounded, sheet } from '../kit/fairground.ts';
import { Part, pick, random } from '../kit/part.ts';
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
  plaque,
  polar,
  stage,
  star,
  surroundings,
} from '../kit/round.ts';
import type { Point } from '../kit/round.ts';

/** These follow the Ride's definition. */
const CHAIN = 4.65;
const PINS = 3.2;
const CHAIRS = 12;
const FLOOR = 0.35;
/** The tower is a square lattice this far from its middle to each side. */
const HALF = 0.72;
const TOP = 28.6;

const NIGHT = {
  navy: '#1b2a57',
  deep: '#111b3b',
  silver: '#d5dde6',
  violet: '#5b4a9c',
  gold: '#e6b84a',
  glow: '#ffe7a8',
} as const;

const crescent = (size: number) =>
  smooth(
    [
      [0.1, 1],
      [-0.45, 0.82],
      [-0.85, 0.35],
      [-0.92, -0.2],
      [-0.62, -0.72],
      [-0.05, -0.98],
      [0.5, -0.86],
      [0.12, -0.62],
      [-0.18, -0.2],
      [-0.2, 0.3],
      [-0.05, 0.72],
    ].map(([x, y]) => [(x as number) * size, (y as number) * size] as const),
  );

function starAt(
  part: Part,
  at: Point,
  turn: Point,
  size: number,
  detail: Detail,
  colour: string = NIGHT.gold,
): void {
  part.add('gold', plaque(star(5, size, size * 0.42), size * 0.3, detail), { at, turn, colour });
}

function tower(part: Part, detail: Detail): void {
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const;
  const from = 2.7;
  const bays = pick(detail, 17, 17, 6);
  const step = (TOP - from) / bays;
  corners.forEach(([x, z], index) => {
    const [nx, nz] = corners[(index + 1) % 4] as readonly [number, number];
    const low: Point = [x * HALF, FLOOR, z * HALF];
    bar(
      part,
      'metal',
      low,
      [x * HALF, TOP, z * HALF],
      0.095,
      NIGHT.silver,
      detail === 0 ? 1 : detail,
    );
    for (let bay = 0; bay < bays; bay++) {
      const [y, up] = [from + bay * step, from + (bay + 1) * step];
      bar(
        part,
        'metal',
        [x * HALF, up, z * HALF],
        [nx * HALF, up, nz * HALF],
        0.045,
        NIGHT.silver,
        detail === 0 ? 1 : 2,
      );
      bar(
        part,
        'metal',
        [x * HALF, y, z * HALF],
        [nx * HALF, up, nz * HALF],
        0.036,
        '#aab6c4',
        detail === 0 ? 1 : 2,
      );
      if (detail === 0)
        bar(
          part,
          'metal',
          [nx * HALF, y, nz * HALF],
          [x * HALF, up, z * HALF],
          0.036,
          '#aab6c4',
          1,
        );
      // A light at every joint, so that the tower can be seen from anywhere after dark.
      bulb(part, [x * (HALF + 0.09), up, z * (HALF + 0.09)], 0.075, detail);
      if (detail === 0) bulb(part, [x * (HALF + 0.09), y + step / 2, z * (HALF + 0.09)], 0.06, 1);
    }
  });
  // The foot of the tower is a stepped drum in navy and gold.
  const sides = pick(detail, 40, 20, 10);
  part.add(
    'gloss',
    lathe(
      [
        [1.5, FLOOR],
        [1.5, 0.7],
        [1.36, 0.76],
        [1.36, 1.9],
        [1.22, 1.98],
        [1.22, 2.6],
        [1.05, 2.72],
        [0.2, 2.76],
      ],
      sides,
    ),
    { colour: NIGHT.navy },
  );
  for (const [y, radius] of [
    [0.73, 1.45],
    [1.94, 1.31],
    [2.66, 1.17],
  ] as const)
    part.add('gold', ring(radius, 0.045, detail), {
      at: [0, y, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: NIGHT.gold,
    });
  around(12, (angle, index) => {
    if (detail === 2) return;
    part.add('gold', rounded([0.07, 1.05, 0.05], 0.02, 1), {
      at: polar(angle, 1.38, 1.33),
      turn: [0, angle, 0],
      colour: NIGHT.gold,
    });
    const middle = angle + Math.PI / 12;
    if (index % 2) starAt(part, polar(middle, 1.38, 1.36), [0, middle, 0], 0.2, detail);
    else
      part.add('gold', plaque(crescent(0.2), 0.05, detail), {
        at: polar(middle, 1.39, 1.36),
        turn: [0, middle, 0],
        colour: NIGHT.silver,
      });
    bulb(part, polar(middle, 1.27, 2.3), 0.055, detail);
  });

  // The crown: a winged sunburst, a globe of stars, and one great star over it.
  part.add(
    'gloss',
    lathe(
      [
        [0.95, TOP - 0.1],
        [1.25, TOP + 0.12],
        [1.25, TOP + 0.3],
        [0.8, TOP + 0.5],
        [0.5, TOP + 0.95],
        [0.32, TOP + 1.2],
        [0.1, TOP + 1.3],
      ],
      sides,
    ),
    { colour: NIGHT.navy },
  );
  part.add('gold', ring(1.26, 0.06, detail), {
    at: [0, TOP + 0.21, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: NIGHT.gold,
  });
  halo(part, 1.32, TOP + 0.05, 16, 0.07, detail);
  bar(part, 'gold', [0, TOP + 1.2, 0], [0, TOP + 1.95, 0], 0.07, NIGHT.gold, detail);
  for (const turn of [0, Math.PI / 2]) {
    part.add('gold', plaque(star(5, 0.95, 0.4), 0.16, detail), {
      at: [0, TOP + 2.35, 0],
      turn: [0, turn, 0],
      colour: NIGHT.gold,
    });
    part.add('bulb', plaque(star(5, 0.55, 0.23), 0.22, detail), {
      at: [0, TOP + 2.35, 0],
      turn: [0, turn, 0],
      colour: NIGHT.glow,
    });
  }
}

/** The carriage that climbs the tower. It does not turn. Its origin is level with the pins. */
function lift(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 32, 16, 8);
  part.add(
    'gloss',
    lathe(
      [
        [1.08, -0.75],
        [1.3, -0.65],
        [1.3, 0.55],
        [1.08, 0.7],
      ],
      sides,
    ),
    { colour: NIGHT.violet },
  );
  part.add(
    'metal',
    lathe(
      [
        [1.06, 0.7],
        [1.06, -0.75],
      ],
      sides,
    ),
    { colour: '#4b5568' },
  );
  for (const y of [-0.62, 0.52])
    part.add('gold', ring(1.3, 0.05, detail), {
      at: [0, y, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: NIGHT.gold,
    });
  if (detail === 2) return part;
  // Rollers that grip the corners of the tower.
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const) {
    for (const y of [-0.95, 0.9]) {
      part.add('metal', new CylinderGeometry(0.12, 0.12, 0.14, 14), {
        at: [x * 0.86, y, z * 0.86],
        turn: [Math.PI / 2, 0, Math.atan2(x, z)],
        colour: '#30343c',
      });
      bar(
        part,
        'metal',
        [x * 0.86, y, z * 0.86],
        [x * 0.8, y > 0 ? 0.6 : -0.65, z * 0.8],
        0.045,
        PAINT.steel,
        1,
      );
    }
  }
  return part;
}

/** The turning ring, with a star for a roof. Its origin is level with the pins. */
function wheel(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 48, 24, 12);
  part.add(
    'gloss',
    lathe(
      [
        [1.42, -0.36],
        [1.62, -0.28],
        [1.62, 0.4],
        [1.42, 0.48],
        [1.42, -0.36],
      ],
      sides,
    ),
    { colour: NIGHT.navy },
  );
  part.add('gold', ring(1.62, 0.045, detail), {
    at: [0, 0.4, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: NIGHT.gold,
  });
  part.add('gloss', ring(PINS, 0.085, detail), {
    at: [0, 0.1, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: NIGHT.silver,
  });
  around(CHAIRS, (angle, index) => {
    bar(
      part,
      'gloss',
      polar(angle, 1.55, 0.1),
      polar(angle, 4.05, 0.1),
      0.065,
      NIGHT.silver,
      detail,
    );
    bar(
      part,
      'metal',
      polar(angle, 1.5, -0.25),
      polar(angle, 2.7, 0.06),
      0.03,
      PAINT.steel,
      detail === 0 ? 1 : 2,
    );
    // A tapering ray over each chair, folded along its middle, makes a twelve-pointed star.
    const half = Math.PI / CHAIRS;
    for (const side of [-1, 1]) {
      for (const under of [false, true]) {
        const ray = sheet(
          pick(detail, 3, 2, 1),
          pick(detail, 8, 4, 2),
          (u, v) => {
            const radius = 1.5 + v * (3.15 + (1 - u) * 0.0);
            const width = half * (1 - v) ** 0.8 * 1.02;
            const fold = 0.32 * (1 - u) * (1 - v * 0.6);
            return polar(
              angle + side * u * width,
              radius,
              0.52 + 0.55 * (1 - v) + fold - (under ? 0.04 : 0) - v * 0.18,
            );
          },
          side > 0 === under,
        );
        part.add('gloss', ray, {
          colour: under ? '#33457f' : (index + (side > 0 ? 1 : 0)) % 2 ? NIGHT.navy : NIGHT.violet,
        });
      }
    }
    if (detail === 2) return;
    bar(part, 'gold', polar(angle, 1.5, 1.4), polar(angle, 4.62, 0.48), 0.035, NIGHT.gold, 1);
    lights(part, polar(angle, 1.7, 1.4), polar(angle, 4.62, 0.52), 9, 0.055, detail);
    lights(part, polar(angle, 1.7, 0.0), polar(angle, 4.0, 0.0), 6, 0.05, detail);
    starAt(part, polar(angle, 4.68, 0.44), [0, angle, 0], 0.27, detail);
    part.add('gold', blob(1), {
      at: polar(angle, PINS, 0.02),
      size: [0.11, 0.09, 0.11],
      colour: PAINT.brass,
    });
    // Little hanging moons between the rays.
    const between = angle + half;
    bar(
      part,
      'metal',
      polar(between, PINS, 0.05),
      polar(between, PINS, -0.35),
      0.012,
      PAINT.steel,
      2,
    );
    part.add('gold', plaque(crescent(0.2), 0.05, 1), {
      at: polar(between, PINS, -0.52),
      turn: [0, between, 0],
      colour: NIGHT.gold,
    });
  });
  part.add('gold', ring(4.05, 0.05, detail), {
    at: [0, 0.1, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: NIGHT.gold,
  });
  part.add(
    'gloss',
    lathe(
      [
        [1.46, 0.45],
        [1.5, 1.32],
        [1.62, 1.4],
        [1.62, 1.55],
        [1.42, 1.62],
        [1.42, 0.45],
      ],
      sides,
    ),
    { colour: NIGHT.gold },
  );
  halo(part, 1.68, 1.47, 18, 0.05, detail);
  halo(part, 4.1, 0.02, 36, 0.045, detail);
  return part;
}

/** A chair for two with a crescent moon for a back. Its origin is the pin, and it faces -Z. */
function chair(colour: string, moon: string, detail: Detail): Part {
  const part = new Part();
  chains(part, { seat: -CHAIN + 0.24, width: 1.16, front: 0.12, back: 0.18 }, detail);
  const seat = new Part();
  bucket(seat, { width: 1.14, colour, trim: NIGHT.gold, back: 0.54 }, detail);
  seat.add('gold', plaque(crescent(0.3), 0.05, detail), {
    at: [-0.05, 0.28, 0.335],
    turn: [-0.1, 0, 0.3],
    colour: moon,
  });
  if (detail < 2) {
    starAt(seat, [0.16, 0.36, 0.33], [-0.1, 0, 0.2], 0.1, 1, NIGHT.glow);
    starAt(seat, [0.32, 0.2, 0.325], [-0.1, 0, -0.2], 0.065, 1, NIGHT.glow);
    starAt(seat, [-0.4, 0.34, 0.325], [-0.1, 0, 0.1], 0.07, 1, NIGHT.glow);
    // A cushion each, with a rest for the arms between them.
    for (const x of [-0.29, 0.29])
      seat.add('cloth', rounded([0.5, 0.05, 0.36], 0.02, 1), {
        at: [x, -0.02, -0.03],
        colour: NIGHT.violet,
      });
    seat.add('gloss', rounded([0.05, 0.2, 0.34], 0.02, 1), { at: [0, 0.07, 0.02], colour });
  }
  part.join(seat, { at: [0, -CHAIN, 0] });
  return part;
}

function base(detail: Detail): Part {
  const part = new Part();
  stage(part, 4.9, FLOOR, { edge: NIGHT.navy, floor: '#8e7f9c' }, detail);
  part.add('gold', ring(4.97, 0.035, detail), {
    at: [0, FLOOR - 0.04, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: NIGHT.gold,
  });
  halo(part, 5.02, 0.16, 44, 0.045, detail);
  // A compass of stars set into the floor.
  if (detail < 2) {
    around(CHAIRS, (angle) =>
      part.add('gold', plaque(star(5, 0.2, 0.085), 0.02, 1), {
        at: polar(angle, 4.35, FLOOR + 0.002),
        turn: [-Math.PI / 2, 0, angle],
        colour: NIGHT.gold,
      }),
    );
    part.add('gold', new TorusGeometry(3.95, 0.02, 4, 72), {
      at: [0, FLOOR, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: NIGHT.gold,
    });
  }
  tower(part, detail);
  surroundings(
    part,
    { halfWidth: 7.2, halfDepth: 7.2, entrance: -3, exit: 3, top: FLOOR, until: 4.7, round: 4.9 },
    detail,
  );

  part.add('gloss', rounded([3.9, 0.7, 0.12], 0.05, detail), {
    at: [0, 1.6, 7.2],
    colour: NIGHT.navy,
  });
  lettering(part, 'TOWER SWINGS', { at: [0, 1.6, 7.28], height: 0.34, colour: NIGHT.gold }, detail);
  for (const x of [-1.5, 1.5])
    bar(part, 'metal', [x, 0, 7.16], [x, 1.3, 7.16], 0.055, NIGHT.silver, detail);
  if (detail < 2) {
    for (const y of [1.23, 1.97])
      part.add('gold', rounded([4.0, 0.06, 0.16], 0.02, 1), {
        at: [0, y, 7.2],
        colour: NIGHT.gold,
      });
    part.add('gold', plaque(crescent(0.42), 0.1, detail), {
      at: [0.06, 2.45, 7.2],
      colour: NIGHT.silver,
    });
    starAt(part, [0.2, 2.48, 7.2], [0, 0, 0.2], 0.2, detail);
    for (let index = 0; index < 12; index++)
      bulb(part, [-1.79 + index * 0.325, 1.97, 7.3], 0.04, detail);
  }
  // Moonlit gardens: silver-leaved bushes and stars on tall stems.
  for (const [x, z] of [
    [-6.2, -6.2],
    [6.2, -6.2],
    [-6.2, 6.2],
    [6.2, 6.2],
  ] as const) {
    part.add(
      'matte',
      lathe(
        [
          [0, 0.24],
          [0.95, 0.22],
          [1.0, 0.3],
          [1.08, 0.3],
          [1.1, 0],
        ],
        pick(detail, 26, 14, 8),
      ),
      { at: [x, 0, z], colour: '#8c93a8' },
    );
    for (let index = 0; index < pick(detail, 6, 5, 3); index++) {
      const [dx, , dz] = polar(index * 1.1 + x, 0.58, 0);
      const size = 0.32 + random() * 0.14;
      part.add('leaf', blob(detail, 12), {
        at: [x + dx, 0.45, z + dz],
        size: [size, size * 1.1, size],
        colour: cycle(['#6f9a92', '#8fb3a4', '#5b7f86'], index),
        vary: 0.1,
      });
    }
    for (const [dx, dz, high, size] of [
      [0, 0, 2.6, 0.36],
      [-0.35, 0.2, 1.9, 0.24],
      [0.34, 0.14, 1.55, 0.2],
    ] as const) {
      bar(part, 'gold', [x + dx, 0.2, z + dz], [x + dx, high, z + dz], 0.03, NIGHT.gold, detail);
      starAt(part, [x + dx, high + size * 0.7, z + dz], [0, x < 0 ? 0.5 : -0.5, 0], size, detail);
      bulb(part, [x + dx, high + size * 0.7, z + dz + size * 0.2], size * 0.26, detail);
    }
  }
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    ring: wheel(detail),
    lift: lift(detail),
    'chair-0': chair(NIGHT.navy, NIGHT.gold, detail),
    'chair-1': chair(NIGHT.silver, NIGHT.violet, detail),
  }),
  shading: 0.5,
} satisfies ModelSource;
