import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, bar, lathe, planks, railings, rounded, tube } from '../kit/fairground.ts';
import {
  around,
  booth,
  bulbLine,
  bulbRing,
  bush,
  chair,
  leafBlade,
  plot,
  put,
  round,
  shadedApart,
  stairs,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { ball, blend, carve, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';

const PLATFORM = 0.4;
/** The seats and the tower are where the Ride's definition says. */
const BENCH = 1.02;
const TOP = 8.4;
const FROG = '#57a83c';
const BELLY = '#e6e6a0';
const REED = '#6f9b3f';

/** A lily pad, flat on the water with a notch cut out. */
function lilyPad(part: Part, at: Point, size: number, spin: number, detail: Detail): void {
  part.add(
    'leaf',
    new CylinderGeometry(size, size * 0.96, 0.05, pick(detail, 28, 14, 8), 1, false, 0.25, 5.8),
    { at, turn: [0, spin, 0], colour: '#4d9347', vary: 0.1 },
  );
  if (detail === 2) return;
  part.add('leaf', new TorusGeometry(size * 0.97, 0.03, 5, 24, 5.8), {
    at: [at[0], at[1] + 0.02, at[2]],
    turn: [Math.PI / 2, 0, -spin + Math.PI / 2 - 0.25],
    colour: '#77b85c',
  });
}

function lotus(part: Part, at: Point, size: number, colour: string, detail: Detail): void {
  for (const [count, tilt, long] of [
    [9, 0.35, 1],
    [7, 0.85, 0.85],
    [5, 1.2, 0.65],
  ] as const) {
    if (detail === 2 && count < 9) continue;
    around(detail === 2 ? 5 : count, (angle) => {
      const petal = new SphereGeometry(0.5, pick(detail, 8, 6, 4), pick(detail, 6, 4, 3));
      petal.translate(0, 0, 0.5);
      const own = new Part().add('gloss', petal, {
        size: [0.36 * size * long, 0.1 * size, 0.8 * size * long],
        turn: [-tilt, 0, 0],
        colour,
      });
      part.join(own, { at, turn: [0, angle + tilt, 0] });
    });
  }
  part.add('bulb', new SphereGeometry(0.16 * size, 10, 7), {
    at: [at[0], at[1] + 0.2 * size, at[2]],
    colour: PAINT.bulb,
  });
}

/** A small frog that sits facing +Z, with a crown for the one on the top. */
function littleFrog(detail: Detail, crowned: boolean): Part {
  const part = new Part();
  const eyes = mirrored(ball([0.2, 0.84, 0.22], 0.13));
  part.add(
    'gloss',
    sculpt(
      carve(
        0.02,
        blend(
          0.08,
          egg([0, 0.32, 0], [0.36, 0.32, 0.38]),
          egg([0, 0.62, 0.18], [0.36, 0.25, 0.3]),
          eyes,
          mirrored(limb([0.3, 0.2, -0.1], [0.5, 0.14, 0.22], 0.17, 0.12)),
          mirrored(limb([0.5, 0.12, 0.2], [0.42, 0.05, 0.46], 0.08, 0.06)),
          mirrored(limb([0.24, 0.4, 0.26], [0.26, 0.06, 0.44], 0.08, 0.06)),
        ),
        // A wide, happy mouth.
        mirrored(limb([0, 0.52, 0.52], [0.29, 0.62, 0.38], 0.022)),
      ),
      [-0.75, -0.05, -0.5],
      [0.75, 1.05, 0.65],
      pick(detail, 0.045, 0.075, 0.14),
      (x, y, z) => (z > 0.18 && y < 0.54 && Math.abs(x) < 0.27 ? BELLY : FROG),
    ),
  );
  if (detail < 2) {
    for (const side of [-1, 1]) {
      part.add('gloss', new SphereGeometry(0.095, 12, 9), {
        at: [side * 0.21, 0.87, 0.3],
        colour: PAINT.white,
      });
      part.add('gloss', new SphereGeometry(0.052, 10, 8), {
        at: [side * 0.205, 0.875, 0.365],
        colour: '#17140f',
      });
    }
  }
  if (crowned) {
    part.add('gold', new CylinderGeometry(0.2, 0.17, 0.12, pick(detail, 20, 12, 6), 1), {
      at: [0, 0.98, 0.1],
      colour: PAINT.gold,
    });
    around(5, (angle) => {
      part.add('gold', new CylinderGeometry(0.005, 0.06, 0.2, 6), {
        at: round(angle, 0.17, 1.12),
        size: 1,
        colour: PAINT.gold,
      });
      if (detail < 2)
        part.add('bulb', new SphereGeometry(0.035, 7, 5), {
          at: round(angle, 0.17, 1.23),
          colour: PAINT.bulb,
        });
    });
    // The points stand round the middle of the crown, which is a little behind the eyes.
  }
  return part;
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 3, depth: 3, doors: [-3, 3], paving: '#7fa35c', edge: '#cfc6ad', paths: 1.2 },
    detail,
  );
  // The pond, with a rim of rounded stones.
  part.add('glass', new CylinderGeometry(3.1, 3.1, 0.04, pick(detail, 48, 24, 12)), {
    at: [0, 0.13, -0.9],
    colour: '#2f8f9c',
  });
  around(pick(detail, 30, 18, 0), (angle, index) => {
    const [x, , z] = round(angle, 3.15, 0);
    if (z > 1.6) return;
    part.add('matte', new SphereGeometry(0.24, pick(detail, 9, 6, 4), pick(detail, 6, 4, 3)), {
      at: [x, 0.13, z - 0.9],
      turn: [0, angle * 3, 0],
      size: [1.35, 0.75 + (index % 3) * 0.18, 1],
      colour: index % 2 ? '#a7a08f' : '#8d8778',
      vary: 0.1,
    });
  });
  for (const [x, z, size, spin] of [
    [-2.0, -1.6, 0.62, 0.4],
    [-1.3, -2.8, 0.5, 2],
    [1.7, -2.4, 0.68, 4],
    [2.3, -1.2, 0.46, 1],
    [0.4, -3.3, 0.44, 5],
    [-2.5, -0.6, 0.36, 3],
  ] as const) {
    lilyPad(part, [x, 0.17, z], size, spin, detail);
  }
  lotus(part, [-1.95, 0.2, -1.65], 0.8, '#f3a9bd', detail);
  lotus(part, [2.3, 0.2, -1.2], 0.6, '#f7e3ee', detail);
  put(part, littleFrog(detail, false), [1.72, 0.2, -2.4], -0.6, 0.62);
  put(part, littleFrog(detail, false), [-3.5, 0.08, 1.6], 0.5, 0.55);

  // Two thick reeds hold up the Ride, with the lift's rungs between them.
  for (const x of [-0.3, 0.3]) {
    for (let joint = 0; joint < pick(detail, 8, 8, 1); joint++) {
      const high = (TOP - 0.1) / pick(detail, 8, 8, 1);
      part.add('gloss', new CylinderGeometry(0.105, 0.125, high, pick(detail, 14, 8, 5)), {
        at: [x, 0.1 + high * (joint + 0.5), 0],
        colour: REED,
        vary: 0.08,
      });
      if (detail < 2)
        part.add('gloss', new TorusGeometry(0.125, 0.022, 6, 16), {
          at: [x, 0.1 + high * joint, 0],
          turn: [Math.PI / 2, 0, 0],
          colour: '#b9cf6e',
        });
    }
    bulbLine(part, [x * 1.35, 0.8, 0.09], [x * 1.35, TOP - 0.1, 0.09], 26, 0.04, detail);
  }
  for (let rung = 0; rung < pick(detail, 16, 16, 5); rung++) {
    const y = 0.6 + (rung / pick(detail, 16, 16, 5)) * (TOP - 0.7);
    bar(part, 'metal', [-0.3, y, 0], [0.3, y, 0], 0.03, PAINT.steel, 2);
  }
  // A wide lily pad on the top, where the king of the pond sits.
  part.add(
    'leaf',
    lathe(
      [
        [0.1, TOP - 0.05],
        [0.7, TOP + 0.06],
        [1.25, TOP + 0.26],
        [1.3, TOP + 0.33],
        [1.2, TOP + 0.33],
        [0.6, TOP + 0.18],
        [0, TOP + 0.16],
      ],
      pick(detail, 32, 16, 8),
    ),
    { colour: '#4d9347' },
  );
  bulbRing(part, 1.29, TOP + 0.3, 20, 0.05, detail);
  put(part, littleFrog(detail, true), [0, TOP + 0.16, 0], 0, 1.15);

  // Reeds and bulrushes stand along the back.
  for (const [x, z, high, lean] of [
    [-1.7, -3.2, 3.4, -0.1],
    [-1.35, -3.5, 4.2, 0.03],
    [-1.05, -3.25, 2.9, 0.12],
    [1.15, -3.45, 3.9, -0.05],
    [1.5, -3.2, 3.1, 0.1],
    [2.7, -2.7, 2.7, 0.12],
    [-2.9, -2.5, 2.8, -0.12],
  ] as const) {
    const tip: Point = [x + lean * high, high, z];
    bar(part, 'leaf', [x, 0.1, z], tip, 0.032, REED, detail);
    part.add('matte', new SphereGeometry(0.1, pick(detail, 10, 6, 4), pick(detail, 8, 5, 3)), {
      at: [tip[0], high + 0.05, z],
      turn: [0, 0, -lean],
      size: [1, 3.3, 1],
      colour: '#6b4326',
    });
    for (const side of [-1, 1]) {
      leafBlade(
        part,
        { long: high * 0.5, wide: 0.2, rise: 0.25, droop: 0.4, colour: '#6fa548', vein: '#9cc66b' },
        detail === 0 ? 1 : 2,
        { at: [x, 0.1, z], turn: [1.15, side * 1.3 + x, 0] },
      );
    }
  }

  // The platform, like a little jetty.
  planks(part, [0, PLATFORM, 2.05], [7.6, 1.5], PAINT.pine, detail);
  for (const x of [-3.7, -1.25, 1.25, 3.7]) {
    for (const z of [1.42, 2.7])
      bar(part, 'wood', [x, 0, z], [x, PLATFORM, z], 0.1, PAINT.oak, detail);
  }
  for (const x of [-3, 3]) {
    stairs(part, { x, front: 3.9, back: 2.8, top: PLATFORM, width: 1.4 }, PAINT.oak, detail);
  }
  railings(
    part,
    [
      [
        [-2.2, PLATFORM, 2.74],
        [2.2, PLATFORM, 2.74],
      ],
    ],
    detail,
  );
  put(
    part,
    booth({ wall: '#4f9a52', roof: '#c8402f', trim: PAINT.cream }, detail),
    [3.3, 0.02, 0.6],
    -0.5,
    0.85,
  );
  bush(part, [-3.6, 0.05, -3.5], 0.8, '#4c8a3c', detail, PAINT.pink);
  bush(part, [3.6, 0.05, -3.6], 0.8, '#4c8a3c', detail, PAINT.yellow);
  return part;
}

/** The big frog that everybody rides on. Heights are measured from the seat. */
function bigFrog(part: Part, detail: Detail): void {
  const cell = pick(detail, 0.055, 0.09, 0.17);
  // Its smile lies on the skin of its head, which is an egg shape there.
  const mouth = Array.from({ length: 15 }, (_, index): Point => {
    const x = ((index - 7) / 7) * 1.08;
    const y = 1.69 + x * x * 0.17;
    return [x, y, 0.875 + 0.52 * Math.sqrt(1 - (x / 1.35) ** 2 - ((y - 1.78) / 0.44) ** 2)];
  });
  const head = blend(
    0.16,
    egg([0, 1.78, 0.86], [1.35, 0.44, 0.52]),
    mirrored(ball([0.72, 2.2, 0.9], 0.31)),
    // The back runs down behind the seats, and the arms hold both ends of the bench.
    egg([0, 0.75, 0.68], [1.5, 1.05, 0.14]),
    mirrored(limb([1.35, 1.3, 0.76], [2.02, 0.62, 0.95], 0.2, 0.16)),
    mirrored(limb([2.02, 0.62, 0.95], [1.98, 0.02, 1.4], 0.16, 0.12)),
  );
  part.add('gloss', tube(mouth, 0.026, detail), { colour: '#24521d' });
  part.add(
    'gloss',
    sculpt(head, [-2.35, -0.4, 0.5], [2.35, 2.62, 1.68], cell, (x, y, z) => {
      if (y > 1.36 && y < 1.69 + x * x * 0.17 && z > 0.98) return BELLY;
      // Darker spots over its brow and arms.
      const spot = Math.sin(x * 5.3 + 1) * Math.sin(y * 6.1) * Math.cos(z * 5.7);
      return spot > 0.42 ? '#3f8a2f' : FROG;
    }),
  );
  if (detail === 2) return;
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.23, pick(detail, 20, 10, 6), pick(detail, 14, 7, 4)), {
      at: [side * 0.72, 2.25, 1.06],
      colour: PAINT.white,
    });
    part.add('gloss', new SphereGeometry(0.125, pick(detail, 16, 8, 6), pick(detail, 12, 6, 4)), {
      at: [side * 0.69, 2.26, 1.21],
      colour: '#17140f',
    });
    part.add('gloss', new SphereGeometry(0.036, 8, 6), {
      at: [side * 0.69 + 0.05, 2.33, 1.31],
      colour: PAINT.white,
    });
    for (const finger of [-1, 0, 1]) {
      part.add('gloss', new SphereGeometry(0.085, 9, 7), {
        at: [side * 1.96 + finger * 0.12, -0.02, 1.53],
        colour: '#8cc95c',
      });
    }
    part.add('gloss', new SphereGeometry(0.1, 10, 6), {
      at: [side * 1.02, 1.62, 1.2],
      size: [1.4, 0.8, 0.5],
      colour: '#ef9a8c',
    });
  }
}

function carriage(detail: Detail): Part {
  const part = new Part();
  bigFrog(part, detail);
  part.add('gloss', rounded([3.75, 0.2, 0.62], 0.08, detail), {
    at: [0, -0.2, BENCH],
    colour: '#2f7d3b',
  });
  part.add('gloss', rounded([3.7, 0.95, 0.12], 0.05, detail), {
    at: [0, 0.38, BENCH - 0.32],
    colour: '#2f7d3b',
  });
  bulbLine(part, [-1.8, -0.2, BENCH + 0.33], [1.8, -0.2, BENCH + 0.33], 15, 0.04, detail);
  for (let seat = 0; seat < 6; seat++) {
    const colours = ['#f2b632', '#e5683c', '#6bb0d8'] as const;
    put(
      part,
      chair(
        {
          shell: colours[seat % 3] as string,
          pad: PAINT.cream,
          trim: PAINT.red,
          bar: 'none',
          high: 0.78,
        },
        detail,
      ),
      [(seat - 2.5) * 0.6, 0, BENCH],
      Math.PI,
    );
  }
  if (detail < 2) {
    // One bar across everybody's laps.
    part.add(
      'metal',
      tube(
        [
          [-1.86, 0.02, BENCH - 0.05],
          [-1.84, 0.28, BENCH + 0.27],
          [0, 0.3, BENCH + 0.3],
          [1.84, 0.28, BENCH + 0.27],
          [1.86, 0.02, BENCH - 0.05],
        ],
        0.028,
        detail,
      ),
      { colour: PAINT.gold },
    );
  }
  // The trolley that rolls up and down the reeds.
  for (const side of [-1, 1]) {
    for (const y of [-0.1, 1.1]) {
      part.box('metal', [0.1, 0.24, 1.0], { at: [side * 0.62, y, 0.2], colour: PAINT.iron });
      part.add('metal', new CylinderGeometry(0.12, 0.12, 0.1, pick(detail, 16, 8, 5)), {
        at: [side * 0.56, y, 0.05],
        turn: [0, 0, Math.PI / 2],
        colour: PAINT.steel,
      });
    }
  }
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  carriage: carriage(detail),
})) satisfies ModelSource;
