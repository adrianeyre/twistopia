import { CylinderGeometry, TorusGeometry } from 'three';
import { polygon } from '../kit/buildings.ts';
import { PAINT, bar, bulb, finial, flag, lathe, ring, rounded, tube } from '../kit/fairground.ts';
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
  surroundings,
} from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { blend, egg, limb, sculpt } from '../kit/sculpt.ts';

/** These follow the Ride's definition. */
const CHAIN = 3.65;
const ROWS = [
  { radius: 3.5, chairs: 16, offset: 0 },
  { radius: 2.15, chairs: 8, offset: 0.25 },
] as const;
const FLOOR = 0.35;
const EDGE = 3.95;
const TURN = Math.PI * 2;

const SKY = {
  high: '#4f9fd0',
  low: '#a9d8ea',
  cloud: '#fbf7ea',
  sun: '#f5b83d',
  ray: '#f8dd96',
} as const;

/** A cloud cut from a board. It faces +Z. */
const cloud = (part: Part, at: Point, turn: Point, size: number, detail: Detail) => {
  for (const [x, y, radius] of [
    [-0.42, 0, 0.24],
    [-0.12, 0.13, 0.33],
    [0.24, 0.08, 0.28],
    [0.48, -0.02, 0.2],
  ] as const) {
    const [c, s] = [Math.cos(turn[1]), Math.sin(turn[1])];
    part.add('gloss', blob(detail, 14), {
      at: [at[0] + x * size * c, at[1] + y * size, at[2] - x * size * s],
      turn,
      size: [radius * size, radius * size, 0.07 * size],
      colour: SKY.cloud,
    });
  }
};

/** An old biplane that flies round on the very top. Its nose points along -Z. */
function biplane(part: Part, at: Point, turn: Point, size: number, detail: Detail): void {
  const plane = new Part();
  const cell = pick(detail, 0.045, 0.08, 0.16);
  const body = blend(
    0.08,
    limb([0, 0, -0.62], [0, 0.06, 0.95], 0.21, 0.07),
    egg([0, 0.0, -0.62], [0.23, 0.23, 0.2]),
    egg([0, 0.17, 0.02], [0.13, 0.1, 0.24]),
  );
  plane.add(
    'gloss',
    sculpt(body, [-0.3, -0.32, -0.95], [0.3, 0.36, 1.1], cell, (_, _y, z) =>
      z < -0.55 ? PAINT.cream : z > 0.55 ? PAINT.cream : PAINT.red,
    ),
  );
  for (const [y, wide] of [
    [-0.14, 2.3],
    [0.46, 2.6],
  ] as const) {
    plane.add('gloss', rounded([wide, 0.05, 0.46], 0.02, detail), {
      at: [0, y, -0.32],
      colour: PAINT.yellow,
    });
    if (detail < 2)
      for (const side of [-1, 1])
        plane.add('gloss', rounded([0.32, 0.055, 0.47], 0.02, 1), {
          at: [side * (wide / 2 - 0.28), y, -0.32],
          colour: PAINT.red,
        });
  }
  plane.add('gloss', rounded([0.95, 0.04, 0.28], 0.02, detail), {
    at: [0, 0.08, 0.88],
    colour: PAINT.yellow,
  });
  plane.add(
    'gloss',
    plaque(
      polygon([
        [0, 0],
        [0.34, 0],
        [0.3, 0.36],
        [0.14, 0.42],
      ]),
      0.04,
      detail,
    ),
    { at: [0, 0.08, 1.05], turn: [0, Math.PI / 2, 0], colour: PAINT.red },
  );
  if (detail < 2) {
    for (const x of [-0.95, -0.32, 0.32, 0.95])
      for (const z of [-0.47, -0.18])
        bar(plane, 'wood', [x, -0.13, z], [x, 0.45, z], 0.018, PAINT.oak, 1);
    for (const side of [-1, 1]) {
      bar(
        plane,
        'metal',
        [side * 0.1, -0.12, -0.45],
        [side * 0.3, -0.42, -0.45],
        0.02,
        PAINT.iron,
        1,
      );
      plane.add('matte', new TorusGeometry(0.11, 0.045, 7, 16), {
        at: [side * 0.34, -0.42, -0.45],
        turn: [0, Math.PI / 2, 0],
        colour: '#26262a',
      });
    }
    // The pilot, in goggles, with a scarf that streams out behind.
    plane.add('skin', blob(1), { at: [0, 0.42, 0.06], size: 0.12, colour: '#c98d62' });
    plane.add('gloss', blob(1), {
      at: [0, 0.46, 0.08],
      size: [0.13, 0.11, 0.13],
      colour: '#6b4226',
    });
    for (const side of [-1, 1])
      plane.add('gold', new TorusGeometry(0.035, 0.012, 5, 10), {
        at: [side * 0.045, 0.45, -0.055],
        colour: PAINT.brass,
      });
    plane.add(
      'cloth',
      tube(
        [
          [0.02, 0.32, 0.1],
          [0.05, 0.36, 0.3],
          [-0.03, 0.33, 0.5],
          [0.05, 0.38, 0.72],
        ],
        0.035,
        1,
      ),
      { colour: PAINT.white },
    );
  }
  propeller(plane, [0, 0, -0.86], 0.52, detail);
  part.join(plane, { at, turn, size });
}

function propeller(part: Part, [x, y, z]: Point, length: number, detail: Detail): void {
  for (const side of [-1, 1]) {
    part.add('wood', blob(detail, 14), {
      at: [x + side * length * 0.5, y + side * length * 0.22, z],
      turn: [side * 0.35, 0, 0.42],
      size: [length * 0.52, 0.075 * length * 1.9, 0.028],
      colour: '#8b5a30',
    });
    if (detail < 2)
      part.add('gold', blob(1), {
        at: [x + side * length * 0.86, y + side * length * 0.385, z],
        turn: [side * 0.35, 0, 0.42],
        size: [length * 0.12, 0.075 * length * 1.5, 0.034],
        colour: PAINT.brass,
      });
  }
  part.add('gold', blob(detail, 14), { at: [x, y, z], size: [0.1, 0.1, 0.14], colour: PAINT.gold });
}

/** The turning top. Its origin is level with the pins that the chains hang from. */
function top(detail: Detail): Part {
  const part = new Part();
  // Iron sweeps, one over each chair, held up by stays from the mast.
  around(16, (angle) => {
    bar(
      part,
      'gloss',
      polar(angle, 0.5, 0.12),
      polar(angle, EDGE - 0.1, 0.12),
      0.05,
      PAINT.red,
      detail,
    );
    if (detail === 2) return;
    bar(part, 'metal', polar(angle, 0.45, 1.55), polar(angle, 2.6, 0.15), 0.018, PAINT.steel, 1);
    lights(part, polar(angle, 0.9, 0.05), polar(angle, 3.4, 0.05), 6, 0.042, detail);
  });
  for (const { radius, chairs, offset } of ROWS) {
    part.add('gloss', ring(radius, 0.06, detail), {
      at: [0, 0.07, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: PAINT.cream,
    });
    around(
      chairs,
      (angle) =>
        detail < 2 &&
        part.add('gold', blob(1), {
          at: polar(angle, radius, 0.02),
          size: [0.09, 0.07, 0.09],
          colour: PAINT.brass,
        }),
      offset,
    );
  }
  part.add(
    'gloss',
    lathe(
      [
        [0.42, -1.05],
        [0.62, -0.9],
        [0.62, -0.15],
        [0.75, 0],
        [0.75, 0.25],
        [0.55, 0.4],
        [0.5, 1.6],
      ],
      pick(detail, 32, 16, 8),
    ),
    { colour: (_, y) => (y < -0.1 ? PAINT.gold : y < 0.3 ? PAINT.red : PAINT.cream) },
  );
  halo(part, 0.66, -0.52, 12, 0.05, detail);

  roof(
    part,
    {
      outline: (share) => [0.3 + (EDGE + 0.12 - 0.3) * share, 0.72 + 1.62 * (1 - share) ** 1.35],
      panels: 16,
      material: 'cloth',
      colours: [PAINT.yellow, SKY.high, PAINT.cream, SKY.high],
      puff: 0.05,
      tongue: 0.12,
    },
    detail,
  );
  // The boards show a sky with clouds, and a roundel between each pair.
  part.add(
    'gloss',
    painting(
      pick(detail, 96, 48, 16),
      pick(detail, 5, 2, 1),
      (u, v) => polar(u * TURN, EDGE + 0.02 + v * 0.1, 0.12 + v * 0.66),
      (_, v) => (v < 0.35 ? SKY.low : v < 0.7 ? '#78bde0' : SKY.high),
    ),
    {},
  );
  part.add(
    'cloth',
    new CylinderGeometry(EDGE + 0.06, EDGE - 0.01, 0.64, pick(detail, 48, 24, 12), 1, true),
    { at: [0, 0.44, 0], colour: SKY.low },
  );
  for (const [y, radius] of [
    [0.12, EDGE + 0.03],
    [0.79, EDGE + 0.13],
  ] as const) {
    part.add('gold', ring(radius, 0.045, detail), {
      at: [0, y, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: PAINT.gold,
    });
  }
  around(8, (angle) => {
    if (detail === 2) return;
    cloud(part, polar(angle, EDGE + 0.09, 0.42), [0, angle, 0], 0.72, detail);
    const place = angle + Math.PI / 8;
    for (const [size, colour, out] of [
      [0.27, PAINT.red, 0],
      [0.19, PAINT.cream, 0.015],
      [0.1, PAINT.navy, 0.03],
    ] as const) {
      part.add('gloss', new CylinderGeometry(size, size, 0.05, pick(detail, 26, 14, 8)), {
        at: polar(place, EDGE + 0.09 + out, 0.45),
        turn: [Math.PI / 2, 0, -place],
        colour,
      });
    }
    part.add('gold', new TorusGeometry(0.28, 0.025, 6, pick(detail, 26, 14, 8)), {
      at: polar(place, EDGE + 0.115, 0.45),
      turn: [0, place, 0],
      colour: PAINT.gold,
    });
  });
  halo(part, EDGE + 0.17, 0.83, 48, 0.042, detail);
  halo(part, EDGE + 0.04, 0.04, 48, 0.036, detail);
  around(
    16,
    (angle) => detail < 2 && finial(part, polar(angle, EDGE + 0.13, 0.82), 0.11, detail),
    0.5,
  );

  // A golden sun, with the biplane banking round it.
  part.add(
    'gold',
    lathe(
      [
        [0.34, 2.2],
        [0.42, 2.34],
        [0.26, 2.5],
        [0.14, 2.62],
        [0.1, 3.3],
      ],
      pick(detail, 24, 12, 6),
    ),
    { colour: PAINT.gold },
  );
  part.add('gold', blob(detail, 22), { at: [0, 2.72, 0], size: 0.24, colour: PAINT.gold });
  biplane(part, [0, 3.35, 0], [0, 0.4, 0.2], 0.92, detail);
  return part;
}

/** A cockpit on chains. Its origin is the pin that it hangs from, and it faces -Z. */
function chair(colour: string, stripe: string, detail: Detail): Part {
  const part = new Part();
  chains(part, { seat: -CHAIN + 0.24, width: 0.58, front: 0.12, back: 0.17 }, detail);
  const seat = new Part();
  bucket(seat, { width: 0.58, colour, trim: PAINT.brass }, detail);
  // A tail behind the seat, with a roundel, a fin and two little tailplanes.
  seat.add('gloss', blob(detail, 14), {
    at: [0, 0.2, 0.25],
    size: [0.22, 0.27, 0.07],
    colour: stripe,
  });
  if (detail < 2) {
    for (const [size, paint, z] of [
      [0.15, PAINT.red, 0.325],
      [0.1, PAINT.cream, 0.337],
      [0.05, PAINT.navy, 0.349],
    ] as const) {
      seat.add('gloss', new CylinderGeometry(size, size, 0.03, pick(detail, 18, 10, 6)), {
        at: [0, 0.22, z - 0.01],
        turn: [Math.PI / 2, 0, 0],
        colour: paint,
      });
    }
    for (const side of [-1, 1]) {
      seat.add('gloss', rounded([0.2, 0.035, 0.15], 0.015, 1), {
        at: [side * 0.21, 0.0, 0.23],
        colour: stripe,
      });
      seat.add('gloss', rounded([0.045, 0.1, 0.4], 0.015, 1), {
        at: [side * 0.27, -0.02, -0.04],
        colour: stripe,
      });
    }
    bar(seat, 'metal', [0, -0.04, -0.2], [0, 0.25, -0.33], 0.015, PAINT.steel, 1);
  }
  part.join(seat, { at: [0, -CHAIN, 0] });
  return part;
}

/** Sunrise over hills, painted on the panels of the middle. */
function sunrise(u: number, v: number): string {
  const [x, y] = [u - 0.5, v - 0.3];
  const hill = 0.27 + 0.05 * Math.sin(u * 9);
  if (v < hill) return v < hill - 0.1 ? '#3f7d43' : '#6aa652';
  const away = Math.hypot(x, y * 1.9);
  if (away < 0.2) return SKY.sun;
  return Math.sin(Math.atan2(y * 1.9, x) * 18) > 0 ? SKY.ray : v > 0.75 ? SKY.high : '#8fcbe4';
}

function base(detail: Detail): Part {
  const part = new Part();
  stage(part, 4.7, FLOOR, { edge: '#c3372f', floor: PAINT.pine }, detail);
  halo(part, 4.78, 0.17, 40, 0.04, detail);
  // An eight-sided middle, with a painted panel on each side.
  const sides = 8;
  const [radius, low, high] = [1.02, FLOOR + 0.35, 3.05];
  part.add('gloss', new CylinderGeometry(1.22, 1.28, 0.36, sides), {
    at: [0, FLOOR + 0.18, 0],
    turn: [0, Math.PI / 8, 0],
    colour: PAINT.red,
  });
  part.add('gloss', new CylinderGeometry(1.12, 1.12, high - low, sides), {
    at: [0, (low + high) / 2, 0],
    turn: [0, Math.PI / 8, 0],
    colour: PAINT.cream,
  });
  part.add(
    'gloss',
    lathe(
      [
        [1.1, high],
        [1.28, high + 0.1],
        [1.28, high + 0.2],
        [0.95, high + 0.34],
        [0.52, high + 0.5],
        [0.34, high + 0.62],
        [0.32, 4.4],
      ],
      pick(detail, 32, 16, 8),
    ),
    { colour: (_, y) => (y < high + 0.45 ? PAINT.gold : PAINT.brass) },
  );
  around(sides, (angle) => {
    const half = 0.36;
    const spot = (x: number, y: number, out: number): Point => {
      const [px, , pz] = polar(angle, radius + out, 0);
      return [px + Math.cos(angle) * x, y, pz - Math.sin(angle) * x];
    };
    part.add(
      'gloss',
      painting(
        pick(detail, 20, 10, 5),
        pick(detail, 30, 14, 7),
        (u, v) => spot((u - 0.5) * half * 2, low + 0.2 + v * 2.1, 0.035),
        sunrise,
      ),
      {},
    );
    const edge = angle + Math.PI / sides;
    bar(part, 'gold', polar(edge, 1.13, low), polar(edge, 1.13, high), 0.05, PAINT.gold, detail);
    if (detail === 2) return;
    for (const y of [low + 0.18, high - 0.02 - 0.18])
      part.add('gold', rounded([half * 2 + 0.06, 0.05, 0.06], 0.02, 1), {
        at: spot(0, y, 0.05),
        turn: [0, angle, 0],
        colour: PAINT.gold,
      });
    for (const side of [-1, 1]) {
      part.add('gold', rounded([0.05, 2.14, 0.06], 0.02, 1), {
        at: spot(side * (half + 0.01), low + 1.24, 0.05),
        turn: [0, angle, 0],
        colour: PAINT.gold,
      });
      for (let index = 0; index < 6; index++)
        bulb(part, spot(side * (half + 0.01), low + 0.35 + index * 0.36, 0.1), 0.032, detail);
    }
    finial(part, polar(edge, 1.22, high + 0.16), 0.13, detail);
  });
  surroundings(
    part,
    {
      halfWidth: 7.2,
      halfDepth: 7.2,
      entrance: -3,
      exit: 3,
      top: FLOOR,
      until: 4.5,
      round: 4.7,
    },
    detail,
  );

  // The name, on a pair of wings with a propeller in the middle.
  part.add(
    'gloss',
    plaque(
      polygon(
        [
          [-2.0, 0.16],
          [-1.5, 0.36],
          [1.5, 0.36],
          [2.0, 0.16],
          [1.95, -0.2],
          [1.5, -0.32],
          [-1.5, -0.32],
          [-1.95, -0.2],
        ].reverse() as [number, number][],
      ),
      0.12,
      detail,
    ),
    { at: [0, 1.52, 7.2], colour: PAINT.red },
  );
  lettering(
    part,
    'CHAIR-O-PLANES',
    { at: [0, 1.54, 7.29], height: 0.28, colour: PAINT.yellow, material: 'gloss' },
    detail,
  );
  for (const x of [-1.2, 1.2])
    bar(part, 'gloss', [x, 0, 7.17], [x, 1.3, 7.17], 0.06, PAINT.cream, detail);
  if (detail < 2) {
    for (let index = 0; index < 13; index++)
      bulb(part, [-1.5 + index * 0.25, 1.95, 7.2], 0.04, detail);
    propeller(part, [0, 2.2, 7.22], 0.5, detail);
  }
  // A windsock, and trunks and crates waiting for the next flight.
  for (const side of [-1, 1]) {
    const x = side * 6.5;
    bar(part, 'gloss', [x, 0, -6.5], [x, 4.6, -6.5], 0.06, PAINT.cream, detail);
    for (let index = 0; index < 5; index++) {
      const [wide, next] = [0.3 - index * 0.035, 0.3 - (index + 1) * 0.035];
      part.add('cloth', new CylinderGeometry(next, wide, 0.34, pick(detail, 16, 10, 6), 1, true), {
        at: [x - side * (0.24 + index * 0.33), 4.4 - index * 0.05, -6.5],
        turn: [0, 0, side * (Math.PI / 2 + 0.15)],
        colour: index % 2 ? PAINT.white : '#e4662f',
      });
    }
    part.add('wood', rounded([0.95, 0.6, 0.62], 0.05, detail), {
      at: [x - side * 0.1, 0.4, 6.2],
      turn: [0, side * 0.3, 0],
      colour: '#8d5f36',
    });
    part.add('wood', rounded([0.66, 0.42, 0.46], 0.05, detail), {
      at: [x, 0.92, 6.2],
      turn: [0, side * -0.2, 0],
      colour: '#b2854f',
    });
    if (detail < 2) {
      for (const dx of [-0.25, 0.25])
        part.add('gloss', rounded([0.07, 0.62, 0.65], 0.01, 1), {
          at: [x - side * 0.1 + dx * 0.95, 0.4, 6.2 - side * dx * 0.3],
          turn: [0, side * 0.3, 0],
          colour: '#4a2f1c',
        });
      part.add('gold', blob(1), {
        at: [x - side * 0.05, 0.5, 6.53],
        size: 0.05,
        colour: PAINT.brass,
      });
    }
    flag(part, [x, 0, 0], 3.4, side > 0 ? PAINT.red : SKY.high, detail);
    part.add('wood', new CylinderGeometry(0.34, 0.4, 0.55, pick(detail, 16, 10, 6)), {
      at: [x, 0.3, 2.2],
      colour: PAINT.oak,
    });
    part.add('leaf', blob(detail, 14), {
      at: [x, 0.85, 2.2],
      size: [0.44, 0.42, 0.44],
      colour: '#4a8c3e',
    });
    if (detail < 2)
      around(7, (angle, index) =>
        part.add('gloss', blob(1), {
          at: [x + Math.sin(angle) * 0.36, 0.92 + (index % 2) * 0.2, 2.2 + Math.cos(angle) * 0.36],
          size: 0.08,
          colour: cycle([PAINT.red, PAINT.yellow, PAINT.white], index),
        }),
      );
  }
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    ring: top(detail),
    'chair-0': chair(PAINT.red, PAINT.cream, detail),
    'chair-1': chair(PAINT.yellow, PAINT.navy, detail),
    'chair-2': chair(SKY.high, PAINT.cream, detail),
    'chair-3': chair(PAINT.cream, PAINT.red, detail),
  }),
  shading: 0.55,
} satisfies ModelSource;
