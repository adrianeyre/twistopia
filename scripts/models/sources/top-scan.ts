import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { soft } from '../kit/buildings.ts';
import { PAINT, bar, lathe, railings, rounded } from '../kit/fairground.ts';
import {
  LYING,
  TURN,
  around,
  booth,
  bulbLine,
  bulbRing,
  chair,
  hoopAt,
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
import { clump } from '../kit/plants.ts';

/** As in the Ride's definition: where the great arm turns, how it leans, and the spinning star. */
const TILT = (34 * Math.PI) / 180;
const FOOT: Point = [0, 0.5, -6.1];
const TOP: Point = [0, 6.5, -2.1];
const ARM = 5.6;
const DROP = 1.1;
const SPOKE = 2.45;
/** The middle of the crater, which is right under the star when the Ride is still. */
const CRATER = 2.33;
const DECK = 0.95;
const VIOLET = '#4a2f8a';
const DEEP = '#2d1f58';
const TEAL = '#25b7b0';
const PINK = '#ec4c98';
const ROCK = '#8c88a0';
const HULLS = ['#f2f0fa', TEAL, '#ffb52e'] as const;

/** A planet with a tilted ring round it. */
function planet(
  part: Part,
  at: Point,
  size: number,
  colour: string,
  ring: string,
  detail: Detail,
): void {
  const own = new Part();
  const sides = pick(detail, 28, 16, 9);
  own.add('gloss', new SphereGeometry(1, sides, pick(detail, 20, 12, 7)), { colour });
  if (detail < 2) {
    for (const [y, wide] of [
      [0.45, 0.07],
      [-0.1, 0.1],
      [-0.55, 0.06],
    ] as const) {
      own.add('gloss', new TorusGeometry(Math.sqrt(1 - y * y) - 0.035, wide, 6, sides), {
        at: [0, y, 0],
        turn: LYING,
        size: [1, 1, 0.9],
        colour: ring,
      });
    }
  }
  own.add(
    'gold',
    lathe(
      [
        [1.3, -0.02],
        [1.75, -0.02],
        [1.78, 0],
        [1.75, 0.02],
        [1.3, 0.02],
        [1.3, -0.02],
      ],
      pick(detail, 44, 22, 12),
    ),
    { colour: PAINT.gold },
  );
  part.join(own, { at, turn: [0.35, 0, 0.3], size });
}

/** A toy rocket that points up from the origin, with a round window and three fins. */
function rocketShape(
  part: Part,
  { radius, long, colour, fin }: { radius: number; long: number; colour: string; fin: string },
  detail: Detail,
  fins = 3,
): void {
  const sides = pick(detail, 26, 14, 8);
  part.add(
    'gloss',
    lathe(
      [
        [radius * 0.62, 0],
        [radius * 0.86, long * 0.12],
        [radius, long * 0.32],
        [radius, long * 0.56],
        [radius * 0.88, long * 0.7],
      ],
      sides,
    ),
    { colour },
  );
  part.add(
    'gloss',
    lathe(
      [
        [radius * 0.88, long * 0.7],
        [radius * 0.68, long * 0.82],
        [radius * 0.36, long * 0.94],
        [0, long],
      ],
      sides,
    ),
    { colour: fin },
  );
  part.add('metal', new CylinderGeometry(radius * 0.4, radius * 0.66, radius * 0.5, sides), {
    at: [0, -radius * 0.2, 0],
    colour: PAINT.iron,
  });
  part.add('bulb', new SphereGeometry(radius * 0.46, sides, pick(detail, 10, 6, 4)), {
    at: [0, -radius * 0.42, 0],
    size: [1, 0.4, 1],
    colour: '#ff9a3c',
  });
  if (detail < 2) {
    for (const share of [0.14, 0.69]) {
      part.add('gold', new TorusGeometry(radius * 0.885, radius * 0.06, 6, sides), {
        at: [0, long * share, 0],
        turn: LYING,
        colour: PAINT.gold,
      });
    }
  }
  around(fins, (angle) => {
    part.add('gloss', soft([radius * 0.14, long * 0.24, radius * 0.75], radius * 0.05, detail), {
      at: round(angle, radius * 1.05, long * 0.1),
      turn: [0, angle, 0],
      colour: fin,
    });
  });
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 8, depth: 7, doors: [-4.5, 4.5], paving: '#4c4668', edge: '#a9a3c4', paths: 1.4 },
    detail,
  );
  const sides = pick(detail, 64, 32, 14);
  // A crater with a boarding deck round its rim, and a glowing target in the middle.
  part.add(
    'matte',
    lathe(
      [
        [6.7, 0.05],
        [6.35, 0.3],
        [6.0, 0.72],
        [5.75, DECK - 0.1],
        [3.95, DECK - 0.1],
        [3.6, 0.5],
        [3.0, 0.16],
        [0, 0.12],
      ],
      sides,
    ),
    { at: [0, 0, CRATER], colour: ROCK, vary: 0.05 },
  );
  part.add(
    'metal',
    lathe(
      [
        [4.0, DECK - 0.1],
        [5.72, DECK - 0.1],
        [5.72, DECK],
        [4.0, DECK],
        [4.0, DECK - 0.1],
      ],
      sides,
    ),
    { at: [0, 0, CRATER], colour: '#b9b6cc' },
  );
  const ring = new Part();
  for (const radius of [4.0, 5.72]) hoopAt(ring, 'gold', radius, 0.045, DECK, PAINT.gold, detail);
  bulbRing(ring, 5.79, DECK - 0.16, 72, 0.055, detail);
  part.join(ring, { at: [0, 0, CRATER] });
  for (const [radius, colour] of [
    [2.6, TEAL],
    [1.75, DEEP],
    [0.95, PINK],
  ] as const) {
    part.add('gloss', new CylinderGeometry(radius, radius, 0.03, pick(detail, 48, 24, 12)), {
      at: [0, 0.14 + (2.6 - radius) * 0.02, CRATER],
      colour,
    });
  }
  part.add('gold', star(5, 0.72, 0.3, 0.03), {
    at: [0, 0.21, CRATER],
    turn: LYING,
    colour: PAINT.gold,
  });
  if (detail < 2) {
    // Metal treads across the deck, and stones on the slope below it.
    around(detail === 0 ? 48 : 24, (angle, index) => {
      const [x, , z] = round(angle, 4.86, 0);
      part.add('metal', soft([0.05, 0.02, 1.6], 0.008, detail), {
        at: [x, DECK + 0.005, z + CRATER],
        turn: [0, angle, 0],
        colour: '#8f8ba8',
      });
      if (index % 2) return;
      const [sx, , sz] = round(angle + 0.06, 6.25 + (index % 5) * 0.08, 0);
      if (sz > 2.4 && Math.abs(Math.abs(sx) - 4.5) < 1.3) return;
      part.add('matte', clump([0.3, 0.2, 0.26], 8, 6, 0.2), {
        at: [sx, 0.28, sz + CRATER],
        turn: [0, index, 0],
        colour: '#77738c',
        vary: 0.1,
      });
    });
  }
  for (const x of [-4.5, 4.5]) {
    stairs(part, { x, front: 8.3, back: 6.35, top: DECK, width: 1.6 }, '#a7a3bd', detail);
    part.add('metal', rounded([1.6, 0.1, 2.0], 0.02, detail), {
      at: [x, DECK - 0.062, 5.37],
      colour: '#b9b6cc',
    });
    part.add('matte', rounded([1.5, DECK - 0.15, 1.9], 0.04, detail), {
      at: [x, (DECK - 0.1) / 2, 5.35],
      colour: '#77738c',
    });
  }
  // Rails along the outside of the deck, wherever there are no steps.
  const rail = (from: number, to: number, count: number): Point[] =>
    Array.from({ length: count + 1 }, (_, index) => {
      const [x, y, z] = round(from + ((to - from) * index) / count, 5.62, DECK);
      return [x, y, z + CRATER];
    });
  railings(part, [rail(-0.62, 0.62, 7), rail(1.28, 2.2, 6), rail(-1.28, -2.2, 6)], detail);

  // The leaning tower, held up from behind.
  const own = new Part();
  const long = Math.hypot(TOP[1] - FOOT[1], TOP[2] - FOOT[2]);
  own.add(
    'gloss',
    lathe(
      [
        [0.62, -0.5],
        [0.45, 0.5],
        [0.4, long - 0.5],
        [0.44, long - 0.12],
      ],
      pick(detail, 28, 16, 9),
    ),
    { colour: VIOLET },
  );
  if (detail < 2) {
    for (let band = 0; band < 6; band++) {
      const y = 0.75 + band * 0.98;
      own.add('gold', new TorusGeometry(0.455 - band * 0.008, 0.04, 6, pick(detail, 28, 16, 9)), {
        at: [0, y, 0],
        turn: LYING,
        colour: PAINT.gold,
      });
      own.add('gloss', star(5, 0.2, 0.085, 0.05), {
        at: [0, y + 0.48, 0.44],
        colour: PAINT.yellow,
      });
    }
  }
  part.join(own, { at: FOOT, turn: [Math.atan2(TOP[2] - FOOT[2], TOP[1] - FOOT[1]), 0, 0] });
  for (const side of [-1, 1]) {
    const foot: Point = [side * 2.6, 0.3, -8.0];
    bar(part, 'gloss', foot, [side * 0.15, 2.9, -4.75], 0.18, VIOLET, detail);
    bar(part, 'metal', foot, FOOT, 0.12, PAINT.steel, detail);
    bulbLine(part, [side * 2.5, 0.66, -7.8], [side * 0.4, 2.85, -5.05], 14, 0.05, detail);
    part.add('matte', rounded([1.2, 0.5, 1.2], 0.06, detail), {
      at: [foot[0], 0.3, foot[2]],
      colour: PAINT.concrete,
    });
  }
  part.add('matte', rounded([2.6, 0.8, 2.2], 0.08, detail), {
    at: [0, 0.4, -6.3],
    colour: PAINT.concrete,
  });

  // A moon base round the edge: a rocket on its pad, a planet, boulders and a control room.
  const display = new Part();
  rocketShape(display, { radius: 0.62, long: 4.2, colour: '#f2f0fa', fin: PINK }, detail, 4);
  if (detail < 2) {
    for (const y of [1.6, 2.35]) {
      display.add('gold', new TorusGeometry(0.21, 0.05, 6, 20), {
        at: [0, y, 0.6],
        colour: PAINT.gold,
      });
      display.add('bulb', new SphereGeometry(0.19, 14, 9), {
        at: [0, y, 0.58],
        size: [1, 1, 0.35],
        colour: '#9fe8ff',
      });
    }
  }
  part.join(display, { at: [9.2, 1.0, -7.6] });
  part.add('matte', new CylinderGeometry(1.35, 1.55, 0.42, pick(detail, 28, 14, 8)), {
    at: [9.2, 0.25, -7.6],
    colour: PAINT.concrete,
  });
  around(4, (angle) => {
    const [x, , z] = round(angle + TURN / 8, 0.75, 0);
    bar(
      part,
      'metal',
      [9.2 + x, 0.4, -7.6 + z],
      [9.2 + x * 0.7, 1.25, -7.6 + z * 0.7],
      0.06,
      PAINT.steel,
      detail,
    );
  });
  bar(part, 'metal', [-9.2, 0, -7.6], [-9.2, 3.0, -7.6], 0.1, PAINT.steel, detail);
  planet(part, [-9.2, 3.6, -7.6], 0.95, PINK, '#f7a3c8', detail);
  for (const [x, z, size] of [
    [-10.4, -5.2, 0.7],
    [-7.1, -8.9, 0.85],
    [6.6, -8.9, 0.75],
    [10.4, -4.6, 0.8],
    [-10.2, 2.2, 0.6],
    [10.5, 1.6, 0.55],
    [-9.9, 3.1, 0.4],
    [9.9, 2.4, 0.4],
  ] as const) {
    part.add(
      'matte',
      clump([size, size * 0.72, size * 0.9], pick(detail, 14, 9, 6), pick(detail, 10, 6, 4), 0.2),
      { at: [x, size * 0.35, z], turn: [0, x, 0], colour: ROCK, vary: 0.06 },
    );
  }
  put(part, booth({ wall: VIOLET, roof: TEAL, trim: PAINT.gold }, detail), [9.6, 0.05, 7.2]);
  for (const [x, z] of [
    [-10.6, 9.1],
    [-7.6, 8.6],
    [0, 9.3],
  ] as const) {
    bar(part, 'metal', [x, 0, z], [x, 2.6, z], 0.05, PAINT.white, detail);
    part.add('bulb', star(5, 0.4, 0.17, 0.12), { at: [x, 2.95, z], colour: PAINT.bulb });
  }
  // Small craters in the ground.
  for (let index = 0; index < pick(detail, 16, 10, 0); index++) {
    const x = (((index * 0.618) % 1) - 0.5) * 21;
    const z = (((index * 0.414) % 1) - 0.5) * 18;
    if (Math.hypot(x, z - CRATER) < 7.4 || (Math.abs(x) < 4 && z < -4)) continue;
    part.add('matte', new TorusGeometry(0.34 + (index % 3) * 0.12, 0.09, 6, 18), {
      at: [x, 0.07, z],
      turn: LYING,
      colour: '#6b6588',
    });
  }
  return part;
}

/** The great arm. The star hangs under its +Z end, and a planet balances it at the other. */
function boom(detail: Detail): Part {
  const part = new Part();
  part.add(
    'metal',
    lathe(
      [
        [0.5, -0.46],
        [0.78, -0.36],
        [0.78, 0.3],
        [0.62, 0.44],
        [0, 0.5],
      ],
      pick(detail, 36, 18, 10),
    ),
    { colour: PAINT.steel },
  );
  hoopAt(part, 'gold', 0.79, 0.05, 0.26, PAINT.gold, detail);
  bulbRing(part, 0.81, 0.0, 16, 0.06, detail);
  part.add('gold', star(5, 0.5, 0.21, 0.1), { at: [0, 0.53, 0], turn: LYING, colour: PAINT.gold });
  // A tapering box, with coloured panels and bulbs down both sides.
  const from = 0.5;
  const to = 5.15;
  const panels = pick(detail, 8, 4, 2);
  for (let panel = 0; panel < panels; panel++) {
    const share = (panel + 0.5) / panels;
    const wide = 0.62 - share * 0.16;
    part.add('gloss', rounded([wide, wide * 0.94, (to - from) / panels + 0.01], 0.05, detail), {
      at: [0, 0, from + (to - from) * share],
      colour: panel % 2 ? VIOLET : '#5d3fa8',
    });
    if (detail === 2) continue;
    part.add('gold', soft([wide + 0.05, wide + 0.02, 0.07], 0.015, detail), {
      at: [0, 0, from + ((to - from) * (panel + 1)) / panels],
      colour: PAINT.gold,
    });
    for (const side of [-1, 1]) {
      part.add('gloss', star(5, 0.17, 0.07, 0.05), {
        at: [(side * wide) / 2, 0, from + (to - from) * share],
        turn: [0, Math.PI / 2, 0],
        colour: PAINT.yellow,
      });
    }
  }
  for (const side of [-1, 1]) {
    for (const y of [-0.2, 0.2]) {
      bulbLine(part, [side * 0.33, y, from + 0.2], [side * 0.26, y, to - 0.1], 30, 0.045, detail);
    }
  }
  bar(part, 'metal', [0, 0, -0.5], [0, 0, -2.3], 0.24, PAINT.steel, detail);
  planet(part, [0, 0, -2.75], 0.82, TEAL, '#8fe6dd', detail);
  // The motor that spins the star. Its axle stands upright when the arm is at rest.
  const motor = new Part();
  motor.add(
    'metal',
    lathe(
      [
        [0.34, 0.24],
        [0.58, 0.34],
        [0.6, 1.3],
        [0.5, 1.62],
        [0, 1.72],
      ],
      pick(detail, 30, 16, 9),
    ),
    { colour: PAINT.steel },
  );
  hoopAt(motor, 'gold', 0.6, 0.05, 0.42, PAINT.gold, detail);
  hoopAt(motor, 'gold', 0.6, 0.05, 1.2, PAINT.gold, detail);
  bulbRing(motor, 0.62, 0.8, 14, 0.055, detail);
  part.join(motor, { at: [0, -DROP, ARM], turn: [-TILT, 0, 0] });
  return part;
}

/** The star in the middle, with an arm out to each rocket. */
function hub(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    lathe(
      [
        [0, -0.5],
        [0.4, -0.42],
        [0.72, -0.16],
        [0.74, 0.1],
        [0.5, 0.2],
        [0, 0.2],
      ],
      pick(detail, 36, 18, 10),
    ),
    { colour: PINK },
  );
  part.add('metal', new CylinderGeometry(0.28, 0.28, 0.3, pick(detail, 20, 10, 6)), {
    at: [0, 0.3, 0],
    colour: PAINT.steel,
  });
  hoopAt(part, 'gold', 0.75, 0.05, 0.02, PAINT.gold, detail);
  part.add('gold', star(6, 1.35, 0.72, 0.1), { at: [0, 0.17, 0], turn: LYING, colour: PAINT.gold });
  part.add('bulb', new SphereGeometry(0.2, pick(detail, 16, 9, 6), pick(detail, 10, 6, 4)), {
    at: [0, -0.5, 0],
    colour: PAINT.bulb,
  });
  for (let index = 0; index < 6; index++) {
    const own = new Part();
    const limb = lathe(
      [
        [0.17, 0],
        [0.11, SPOKE - 0.75],
        [0.13, SPOKE - 0.3],
      ],
      pick(detail, 16, 9, 6),
    );
    own.add('gloss', limb, { at: [0, 0, -0.62], turn: [-Math.PI / 2, 0, 0], colour: VIOLET });
    own.add('metal', new CylinderGeometry(0.24, 0.24, 0.26, pick(detail, 20, 10, 6)), {
      at: [0, 0, -SPOKE + 0.2],
      turn: LYING,
      colour: PAINT.steel,
    });
    for (const y of [-0.19, 0.19]) {
      bulbLine(own, [0, y, -0.95], [0, y * 0.78, -SPOKE + 0.45], 9, 0.045, detail);
    }
    put(part, own, [0, 0, 0], (index / 6) * TURN);
  }
  return part;
}

/** A rocket with a bench along its side for four, who face -X. It rolls about its own Z. */
function rocket(detail: Detail): Part {
  const part = new Part();
  const colour = HULLS[1];
  const body = new Part();
  rocketShape(body, { radius: 0.33, long: 2.85, colour: '#f2f0fa', fin: PINK }, detail);
  // It lies behind the riders, with its nose outwards.
  part.join(body, { at: [0.66, 0.08, 0.02], turn: [-Math.PI / 2, 0, 0] });
  part.add('metal', new CylinderGeometry(0.2, 0.2, 0.2, pick(detail, 20, 10, 6)), {
    at: [0, 0, -0.02],
    turn: LYING,
    colour: PAINT.steel,
  });
  // The ends of the bench carry the rocket from the bearing.
  for (const z of [-0.03, -2.42]) {
    part.add('gloss', rounded([0.86, 0.3, 0.07], 0.03, detail), {
      at: [0.28, 0.04, z],
      colour: VIOLET,
    });
    part.add('gloss', rounded([0.62, 0.62, 0.07], 0.03, detail), {
      at: [0.1, -0.34, z],
      colour: VIOLET,
    });
    if (detail < 2) {
      part.add('gold', star(5, 0.2, 0.085, 0.05), {
        at: [0.08, -0.34, z + (z < -1 ? -0.05 : 0.05)],
        colour: PAINT.gold,
      });
    }
  }
  part.box('gloss', [0.6, 0.1, 2.36], { at: [0.06, -0.63, -1.22], colour: VIOLET });
  part.box('gloss', [0.1, 0.9, 2.36], { at: [0.36, -0.2, -1.22], colour: VIOLET });
  for (let seat = 0; seat < 4; seat++) {
    put(
      part,
      chair(
        { shell: colour, pad: '#e9e4ff', trim: PAINT.yellow, bar: 'harness', high: 0.98 },
        detail,
      ),
      [0, -0.45, -0.35 - seat * 0.58],
      Math.PI / 2,
    );
  }
  bulbLine(part, [-0.24, -0.6, -0.1], [-0.24, -0.6, -2.35], 14, 0.04, detail);
  if (detail < 2) {
    for (let window = 0; window < 3; window++) {
      const at: Point = [0.98, 0.1, -0.95 - window * 0.42];
      part.add('gold', new TorusGeometry(0.11, 0.025, 6, 16), {
        at,
        turn: [0, Math.PI / 2, 0],
        colour: PAINT.gold,
      });
      part.add('bulb', new SphereGeometry(0.1, 12, 8), {
        at: [at[0] - 0.01, at[1], at[2]],
        size: [0.3, 1, 1],
        colour: '#9fe8ff',
      });
    }
  }
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  boom: boom(detail),
  star: hub(detail),
  rocket: rocket(detail),
})) satisfies ModelSource;
