import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { soft } from '../kit/buildings.ts';
import {
  PAINT,
  bar,
  barrel,
  beam,
  flag,
  lathe,
  planks,
  railings,
  rounded,
} from '../kit/fairground.ts';
import {
  TURN,
  around,
  bulbLine,
  bulbRing,
  bush,
  chair,
  hoopAt,
  plot,
  put,
  ringBoards,
  round,
  shadedApart,
  stairs,
  star,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/** As in the Ride's definition: the axle, both ends of the beam, and the turning floor. */
const AXLE = 5.7;
const LONG = 5.6;
const SHORT = 2.1;
const DECK = 0.45;
const PLATFORM = 0.55;
const OAK = '#8a5e36';
const DARK = '#5a3b22';
const STONE = '#b5aa96';

/** A square timber with iron bands on it. */
function timber(
  part: Part,
  from: Point,
  to: Point,
  thick: number,
  detail: Detail,
  bands = 3,
): void {
  beam(part, from, to, thick, OAK, 0.1);
  if (detail === 2) return;
  const along = (share: number): Point => [
    from[0] + (to[0] - from[0]) * share,
    from[1] + (to[1] - from[1]) * share,
    from[2] + (to[2] - from[2]) * share,
  ];
  for (let band = 0; band < bands; band++) {
    const middle = (band + 0.5) / bands;
    const half = 0.05 / Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const [a, b] = [along(middle - half), along(middle + half)];
    const own = new Part();
    beam(own, a, b, thick + 0.03, PAINT.iron, 0);
    // The same shape as the timber, but in iron.
    for (const shapes of own.shapes.values()) {
      for (const shape of shapes) part.add('metal', shape, { colour: PAINT.iron });
    }
  }
}

function shield(
  part: Part,
  at: Point,
  turn: Point,
  size: number,
  a: string,
  b: string,
  detail: Detail,
): void {
  const own = new Part();
  const sides = pick(detail, 28, 14, 8);
  own.add('gold', new CylinderGeometry(0.5, 0.5, 0.06, sides), {
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.gold,
  });
  for (let quarter = 0; quarter < 4; quarter++) {
    own.add(
      'gloss',
      new CylinderGeometry(
        0.45,
        0.45,
        0.09,
        pick(detail, 7, 4, 2),
        1,
        false,
        (quarter * TURN) / 4,
        TURN / 4,
      ),
      { turn: [Math.PI / 2, 0, 0], colour: quarter % 2 ? a : b },
    );
  }
  own.add('gold', new SphereGeometry(0.12, pick(detail, 14, 8, 5), pick(detail, 8, 5, 4)), {
    at: [0, 0, 0.05],
    colour: PAINT.gold,
  });
  part.join(own, { at, turn, size });
}

/** A round tower of a castle wall, with a pointed roof if it is given a colour. */
function turret(
  part: Part,
  [x, , z]: Point,
  radius: number,
  high: number,
  roof: string | undefined,
  detail: Detail,
): void {
  const sides = pick(detail, 24, 14, 8);
  part.add('matte', new CylinderGeometry(radius, radius * 1.1, high, sides), {
    at: [x, high / 2, z],
    colour: STONE,
  });
  part.add('matte', new CylinderGeometry(radius * 1.2, radius, 0.28, sides), {
    at: [x, high + 0.1, z],
    colour: '#a3977f',
  });
  if (roof) {
    part.add(
      'gloss',
      lathe(
        [
          [radius * 1.35, 0],
          [radius * 0.75, radius * 1.1],
          [radius * 0.25, radius * 2.3],
          [0, radius * 2.9],
        ],
        sides,
      ),
      { at: [x, high + 0.42, z], colour: roof },
    );
  }
  if (detail === 2) return;
  around(9, (angle) => {
    const [dx, , dz] = round(angle, radius * 1.1, 0);
    part.add('matte', soft([radius * 0.46, 0.34, 0.18], 0.02, detail), {
      at: [x + dx, high + 0.4, z + dz],
      turn: [0, angle, 0],
      colour: STONE,
    });
  });
  // Stones that stand out a little, and lit arrow slits.
  for (let stone = 0; stone < 22; stone++) {
    const angle = stone * 2.4;
    const y = 0.2 + ((stone * 0.618) % 1) * (high - 0.4);
    const [dx, , dz] = round(angle, radius * (1.1 - (0.1 * y) / high) - 0.01, 0);
    part.add('matte', soft([0.34, 0.17, 0.07], 0.02, detail), {
      at: [x + dx, y, z + dz],
      turn: [0, angle, 0],
      colour: stone % 2 ? '#c4baa6' : '#9f947f',
    });
  }
  for (const angle of [0, 1.57, 3.14, 4.71]) {
    const [dx, , dz] = round(angle + 0.4, radius * 1.05, 0);
    part.add('bulb', soft([0.1, 0.46, 0.06], 0.02, detail), {
      at: [x + dx, high * 0.66, z + dz],
      turn: [0, angle + 0.4, 0],
      colour: '#ffc46b',
    });
  }
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 5, depth: 5, doors: [-3, 3], paving: '#8c9a62', edge: '#c8bca2', paths: 0.9 },
    detail,
  );
  // A cobbled yard, with a stone ring for the turning floor.
  part.add(
    'matte',
    lathe(
      [
        [3.45, 0.05],
        [3.45, 0.3],
        [3.38, 0.36],
        [3.02, 0.36],
        [3.0, 0.1],
        [0, 0.1],
      ],
      pick(detail, 56, 28, 12),
    ),
    { colour: STONE },
  );
  if (detail < 2) {
    around(detail === 0 ? 40 : 20, (angle, index) => {
      part.add('matte', soft([0.44, 0.24, 0.12], 0.03, detail), {
        at: round(angle, 3.44, 0.2),
        turn: [0, angle, 0],
        colour: index % 2 ? '#c4baa6' : '#9d927e',
        vary: 0.06,
      });
    });
    for (let stone = 0; stone < (detail === 0 ? 90 : 36); stone++) {
      const angle = stone * 2.4;
      const out = 3.8 + ((stone * 0.618) % 1) * 2.7;
      part.add('matte', new SphereGeometry(0.24, 7, 4), {
        at: round(angle, out, 0.06),
        turn: [0, stone, 0],
        size: [1.3, 0.22, 1],
        colour: '#a59a84',
        vary: 0.12,
      });
    }
  }
  // The castle wall across the back. It is lower than anything that flies over it.
  turret(part, [-6.35, 0, -6.35], 0.72, 2.6, PAINT.red, detail);
  turret(part, [6.35, 0, -6.35], 0.72, 2.6, PAINT.blue, detail);
  for (const x of [-3.2, 3.2]) {
    part.add('matte', rounded([5.2, 1.35, 0.4], 0.04, detail), {
      at: [x, 0.7, -6.6],
      colour: STONE,
    });
  }
  part.add('matte', rounded([1.6, 1.35, 0.36], 0.04, detail), {
    at: [0, 0.7, -6.6],
    colour: '#a99e89',
  });
  for (let index = 0; index < pick(detail, 21, 21, 0); index++) {
    part.add('matte', soft([0.34, 0.3, 0.42], 0.02, detail), {
      at: [-5.5 + index * 0.55, 1.5, -6.6],
      colour: '#c4baa6',
    });
    if (index % 2 === 0) {
      part.add('matte', soft([0.42, 0.18, 0.06], 0.015, detail), {
        at: [-5.4 + index * 0.55, 0.4 + ((index * 0.37) % 0.7), -6.39],
        colour: index % 4 ? '#c4baa6' : '#9f947f',
      });
    }
  }
  for (const [x, a, b] of [
    [-3.6, PAINT.red, PAINT.yellow],
    [0, PAINT.blue, PAINT.white],
    [3.6, PAINT.green, PAINT.yellow],
  ] as const) {
    shield(part, [x, 0.78, -6.36], [0, 0, 0], 0.95, a, b, detail);
  }

  // Where people get on: a jetty of oak in front of the basket.
  for (const x of [-3, 3]) {
    stairs(part, { x, front: 7.05, back: 6.3, top: PLATFORM, width: 1.6 }, OAK, detail);
  }
  planks(part, [0, PLATFORM, 5.75], [8.6, 1.2], PAINT.pine, detail);
  for (const x of [-4.1, -1.4, 1.4, 4.1]) {
    for (const z of [5.3, 6.2]) beam(part, [x, 0.05, z], [x, PLATFORM - 0.05, z], 0.18, DARK);
  }
  railings(
    part,
    [
      [
        [-2.15, PLATFORM, 6.34],
        [2.15, PLATFORM, 6.34],
      ],
    ],
    detail,
  );
  // Ammunition for show: stone balls, barrels and a rack of banners.
  for (const [x, y, z] of [
    [-6.2, 0.36, 3.2],
    [-5.6, 0.36, 3.4],
    [-5.95, 0.36, 2.65],
    [-5.92, 0.84, 3.08],
  ] as const) {
    part.add('matte', new SphereGeometry(0.31, pick(detail, 16, 9, 6), pick(detail, 12, 7, 4)), {
      at: [x, y, z],
      colour: '#8f8778',
      vary: 0.08,
    });
  }
  barrel(part, [6.3, 0.08, 3.3], 1, detail);
  barrel(part, [5.7, 0.08, 2.7], 0.85, detail);
  flag(part, [-6.7, 0.08, 6.6], 3.6, PAINT.red, detail);
  flag(part, [6.7, 0.08, 6.6], 3.6, PAINT.blue, detail);
  bush(part, [-6.6, 0.05, -3.6], 0.8, '#4b7d3a', detail);
  bush(part, [6.6, 0.05, -3.4], 0.8, '#4b7d3a', detail, PAINT.red);
  return part;
}

/** The turning floor and the great wooden frame on it. */
function turntable(detail: Detail): Part {
  const part = new Part();
  ringBoards(part, { inner: 0.05, outer: 2.94, top: DECK, colour: '#b98a58' }, detail);
  part.add('metal', new CylinderGeometry(2.96, 2.96, 0.26, pick(detail, 48, 24, 12), 1, true), {
    at: [0, DECK - 0.17, 0],
    colour: PAINT.iron,
  });
  hoopAt(part, 'gold', 2.96, 0.03, DECK - 0.02, PAINT.gold, detail);
  bulbRing(part, 2.99, DECK - 0.12, 40, 0.04, detail);
  for (const side of [-1, 1]) {
    const x = side * 1.75;
    const top: Point = [side * 1.62, AXLE, 0];
    timber(part, [x, DECK, -2.2], [x, DECK, 2.2], 0.3, detail, 4);
    for (const end of [-1, 1]) {
      timber(part, [x, DECK, end * 2.0], top, 0.28, detail, 4);
      timber(part, [x * 0.99, 2.1, end * 1.33], [x * 0.99, 2.1, 0], 0.18, detail, 1);
      bulbLine(
        part,
        [x + side * 0.17, 0.9, end * 1.8],
        [side * 1.79, AXLE - 0.4, end * 0.14],
        16,
        0.05,
        detail,
      );
    }
    timber(part, [x, DECK, 0], [side * 1.62, AXLE - 0.2, 0], 0.22, detail, 3);
    // The bearings, dressed as a shield on each side.
    part.add('metal', new CylinderGeometry(0.34, 0.34, 0.36, pick(detail, 24, 12, 7)), {
      at: top,
      turn: [0, 0, Math.PI / 2],
      colour: PAINT.iron,
    });
    shield(
      part,
      [side * 1.86, AXLE, 0],
      [0, (side * Math.PI) / 2, 0],
      1.25,
      PAINT.red,
      PAINT.cream,
      detail,
    );
    if (detail < 2) {
      // Each flag flies away from the beam, which passes between them.
      const own = new Part();
      flag(own, [0, 0, 0], 1.5, side > 0 ? PAINT.blue : PAINT.red, detail);
      put(part, own, [side * 1.62, AXLE + 0.3, 0], side > 0 ? 0 : Math.PI);
    }
    // The windlass that hauls the beam down.
    part.add('wood', new CylinderGeometry(0.62, 0.62, 0.1, pick(detail, 24, 12, 7), 1, true), {
      at: [side * 1.35, 1.2, -1.5],
      turn: [0, 0, Math.PI / 2],
      colour: DARK,
    });
    if (detail < 2) {
      for (let spoke = 0; spoke < 4; spoke++) {
        const angle = (spoke / 4) * Math.PI;
        const [, dy, dz] = [0, Math.cos(angle) * 0.72, Math.sin(angle) * 0.72];
        bar(
          part,
          'wood',
          [side * 1.35, 1.2 - dy, -1.5 - dz],
          [side * 1.35, 1.2 + dy, -1.5 + dz],
          0.03,
          OAK,
          detail,
        );
      }
    }
    beam(part, [side * 1.2, DECK, -1.5], [side * 1.2, 1.3, -1.5], 0.16, DARK);
  }
  part.add('wood', new CylinderGeometry(0.2, 0.2, 2.6, pick(detail, 18, 10, 6)), {
    at: [0, 1.2, -1.5],
    turn: [0, 0, Math.PI / 2],
    colour: OAK,
  });
  if (detail < 2) {
    for (let coil = 0; coil < 12; coil++) {
      part.add('cloth', new TorusGeometry(0.225, 0.035, 5, pick(detail, 16, 9, 6)), {
        at: [-0.42 + coil * 0.075, 1.2, -1.5],
        turn: [0, Math.PI / 2, 0],
        colour: '#cdb27c',
      });
    }
  }
  return part;
}

/** The throwing beam. The basket hangs at +Z, and the weight at -Z. */
function throwingBeam(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    timber(part, [side * 0.2, 0, -SHORT - 0.25], [side * 0.13, 0, LONG + 0.1], 0.24, detail, 7);
    // It is braced over a post, as a mast is, to take the strain.
    bar(part, 'metal', [side * 0.2, 0.05, -SHORT], [0, 0.85, 0], 0.03, PAINT.steel, detail);
    bar(part, 'metal', [side * 0.13, 0.05, LONG - 0.4], [0, 0.85, 0], 0.03, PAINT.steel, detail);
    bulbLine(part, [side * 0.34, 0.02, -1.6], [side * 0.27, 0.02, LONG - 0.7], 20, 0.045, detail);
  }
  bar(part, 'metal', [0, 0, 0], [0, 0.95, 0], 0.07, PAINT.iron, detail);
  part.add('gold', new SphereGeometry(0.13, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
    at: [0, 0.98, 0],
    colour: PAINT.gold,
  });
  part.add('metal', new CylinderGeometry(0.17, 0.17, 3.1, pick(detail, 18, 10, 6)), {
    turn: [0, 0, Math.PI / 2],
    colour: PAINT.steel,
  });
  part.add('metal', new CylinderGeometry(0.3, 0.3, 0.75, pick(detail, 20, 10, 6)), {
    turn: [0, 0, Math.PI / 2],
    colour: PAINT.iron,
  });
  // The pin that the basket turns on, and the one for the weight.
  part.add('metal', new CylinderGeometry(0.1, 0.1, 0.9, pick(detail, 16, 9, 6)), {
    at: [0, 0, LONG],
    turn: [0, 0, Math.PI / 2],
    colour: PAINT.steel,
  });
  part.add('metal', new CylinderGeometry(0.09, 0.09, 1.1, pick(detail, 16, 9, 6)), {
    at: [0, 0, -SHORT],
    turn: [0, 0, Math.PI / 2],
    colour: PAINT.steel,
  });
  return part;
}

/** An iron-bound box of rocks, which hangs from the short end. */
function weight(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    bar(part, 'metal', [side * 0.5, 0, 0], [side * 0.5, -0.8, 0], 0.05, PAINT.iron, detail);
  }
  part.add('wood', rounded([1.16, 0.85, 0.95], 0.04, detail), {
    at: [0, -1.15, 0],
    colour: DARK,
  });
  for (let board = 0; board < pick(detail, 4, 4, 0); board++) {
    for (const face of [-1, 1]) {
      part.add('wood', soft([1.18, 0.17, 0.04], 0.012, detail), {
        at: [0, -1.46 + board * 0.205, face * 0.485],
        colour: OAK,
        vary: 0.12,
      });
    }
  }
  if (detail === 2) return part;
  for (const x of [-0.5, 0, 0.5]) {
    part.add('metal', soft([0.09, 0.89, 1.03], 0.015, detail), {
      at: [x, -1.15, 0],
      colour: PAINT.iron,
    });
  }
  for (let rock = 0; rock < 9; rock++) {
    part.add('matte', new SphereGeometry(0.2, 8, 6), {
      at: [
        -0.38 + (rock % 3) * 0.38,
        -0.72 + (rock % 2) * 0.05,
        -0.28 + Math.floor(rock / 3) * 0.28,
      ],
      turn: [rock, rock * 2, 0],
      size: [1.1, 0.8, 1],
      colour: '#8f8778',
      vary: 0.1,
    });
  }
  for (const face of [0, Math.PI]) {
    part.add('gold', star(8, 0.24, 0.13, 0.04), {
      at: [0, -1.15, face ? -0.53 : 0.53],
      turn: [0, face, 0],
      colour: PAINT.gold,
    });
  }
  return part;
}

/** A basket like the top of a castle tower, with two rows of six seats facing +Z. */
function basket(detail: Detail): Part {
  const part = new Part();
  for (const [y, z] of [
    [-0.25, 0.42],
    [-0.1, -0.5],
  ] as const) {
    for (let seat = 0; seat < 6; seat++) {
      put(
        part,
        chair(
          {
            shell: seat % 2 ? PAINT.red : PAINT.blue,
            pad: PAINT.cream,
            trim: PAINT.yellow,
            bar: 'harness',
            high: 1.02,
          },
          detail,
        ),
        [(seat - 2.5) * 0.6, y, z],
        Math.PI,
      );
    }
    part.box('wood', [3.7, 0.1, 0.62], { at: [0, y - 0.18, z], colour: OAK, vary: 0.06 });
    part.box('wood', [3.7, 0.72, 0.08], { at: [0, y + 0.22, z - 0.38], colour: OAK, vary: 0.06 });
  }
  part.box('wood', [3.7, 0.08, 0.5], { at: [0, -0.42, -0.08], colour: DARK });
  // The ends, cut like battlements, with a shield on each.
  for (const side of [-1, 1]) {
    const x = side * 1.88;
    part.add('wood', rounded([0.1, 0.72, 1.5], 0.03, detail), {
      at: [x, -0.02, -0.12],
      colour: DARK,
    });
    for (const z of [-0.7, -0.12, 0.46]) {
      part.add('wood', rounded([0.1, 0.24, 0.32], 0.02, detail), {
        at: [x, 0.42, z],
        colour: DARK,
      });
    }
    shield(
      part,
      [x + side * 0.07, 0.02, -0.12],
      [0, (side * Math.PI) / 2, 0],
      0.62,
      PAINT.red,
      PAINT.yellow,
      detail,
    );
    // Iron straps up to the pin that the basket turns on.
    bar(part, 'metal', [side * 0.42, 0, 0], [side * 0.42, -0.4, -0.1], 0.05, PAINT.iron, detail);
  }
  bulbLine(part, [-1.8, -0.36, 0.76], [1.8, -0.36, 0.76], 18, 0.045, detail);
  bulbLine(part, [-1.8, 0.62, -0.95], [1.8, 0.62, -0.95], 18, 0.045, detail);
  if (detail < 2) {
    bar(part, 'gold', [-1.86, 0.62, -0.92], [1.86, 0.62, -0.92], 0.035, PAINT.gold, detail);
    // A striped cloth hangs down the back.
    for (let stripe = 0; stripe < 12; stripe++) {
      part.add('cloth', soft([0.3, 0.62, 0.02], 0.005, detail), {
        at: [-1.69 + stripe * 0.307, 0.28, -0.95],
        colour: stripe % 2 ? PAINT.cream : PAINT.red,
      });
    }
  }
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  turntable: turntable(detail),
  beam: throwingBeam(detail),
  weight: weight(detail),
  basket: basket(detail),
})) satisfies ModelSource;
