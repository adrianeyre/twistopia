import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { soft } from '../kit/buildings.ts';
import { PAINT, bar, lathe, sheet, tube } from '../kit/fairground.ts';
import {
  TURN,
  around,
  booth,
  bulbRing,
  bush,
  chair,
  hoopAt,
  panelledDrum,
  put,
  round,
  shadedApart,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { inlay, platform, rivets } from '../kit/spinners.ts';

/** As in the Ride's definition: the walkway, how high the mast climbs, and the rim of the disc. */
const FLOOR = 0.9;
const BASE = 0.95;
const LIFT = 1.9;
const DISC = 4.1;
const PIT = 4.5;

const INK = '#1d2433';
const CHALK = '#f4f5f2';
const CYAN = '#1fb4c8';
const CORAL = '#f0644f';
const STEEL = '#b9c3cb';

/** Curved blades of colour, which seem to turn even when they stand still. */
function swirl(
  part: Part,
  {
    inner,
    outer,
    y,
    blades,
    lean,
  }: { inner: number; outer: number; y: number; blades: number; lean: number },
  colours: readonly string[],
  detail: Detail,
): void {
  const wide = TURN / blades;
  const [across, along] = [pick(detail, 4, 2, 1), pick(detail, 9, 5, 2)];
  for (let blade = 0; blade < blades; blade++) {
    part.add(
      'gloss',
      sheet(across, along, (u, v) => {
        const radius = outer + (inner - outer) * v;
        return round((blade + u) * wide + v * v * lean, radius, y);
      }),
      { colour: colours[blade % colours.length] as string },
    );
  }
}

/** A wooden spinning top, tipped over on its point. */
function top(
  part: Part,
  at: Point,
  size: number,
  colours: readonly [string, string],
  detail: Detail,
): void {
  const own = new Part();
  const sides = pick(detail, 36, 18, 9);
  own.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [0.09, 0.14],
        [0.2, 0.24],
        [0.62, 0.62],
        [0.84, 0.92],
        [0.86, 1.06],
        [0.74, 1.2],
        [0.32, 1.32],
        [0.13, 1.42],
        [0.1, 1.84],
        [0.16, 1.9],
        [0.15, 1.99],
        [0, 2.04],
      ],
      sides,
    ),
    { colour: (_, y) => (y < 0.2 ? STEEL : y < 0.75 ? colours[0] : y < 1.12 ? CHALK : colours[1]) },
  );
  for (const [y, radius] of [
    [0.76, 0.735],
    [1.13, 0.81],
  ] as const) {
    hoopAt(own, 'gold', radius, 0.035, y, PAINT.gold, detail);
  }
  bulbRing(own, 0.87, 0.99, 14, 0.04, detail);
  part.join(own, { at, size, turn: [0.26, at[0], 0.12] });
}

function base(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      width: 5,
      depth: 5,
      door: 3,
      paving: '#c9ced1',
      edge: '#9aa3aa',
      radius: 6.4,
      top: FLOOR,
      side: INK,
      trim: STEEL,
      steps: '#8f7a68',
      bulbs: 72,
    },
    detail,
  );
  // The walkway: black and white blades that lead round to the disc.
  swirl(part, { inner: PIT, outer: 6.36, y: FLOOR, blades: 40, lean: 0.3 }, [CHALK, INK], detail);
  inlay(
    part,
    'gloss',
    { inner: PIT - 0.02, outer: PIT + 0.16, y: FLOOR + 0.006, colour: CORAL },
    detail,
  );
  const sides = pick(detail, 72, 36, 18);
  // The pit that the disc rests in.
  part.add(
    'matte',
    sheet(sides, 1, (u, v) => round(u * TURN, PIT, 0.1 + v * (FLOOR - 0.1)), true),
    { colour: '#39435a' },
  );
  part.add('matte', new CylinderGeometry(PIT, PIT, 0.06, sides), {
    at: [0, 0.1, 0],
    colour: '#2a3247',
  });
  bulbRing(part, PIT - 0.05, FLOOR - 0.16, 40, 0.045, detail);
  // The foot of the mast.
  part.add(
    'metal',
    lathe(
      [
        [1.5, 0.12],
        [1.5, 0.22],
        [0.95, 0.34],
        [0.8, 0.44],
        [0.62, 0.44],
      ],
      pick(detail, 40, 20, 10),
    ),
    { colour: STEEL },
  );
  rivets(part, 1.3, 0.28, 16, 0.045, PAINT.gold, detail);
  // A rail at the back and the sides, where nobody gets on.
  if (detail < 2) {
    const from = 0.86;
    const posts = pick(detail, 22, 12, 0);
    const rail = (y: number, thick: number) =>
      part.add(
        'metal',
        tube(
          Array.from({ length: 30 }, (_, index) =>
            round(from + (index / 29) * (TURN - from * 2), 6.28, FLOOR + y),
          ),
          thick,
          2,
        ),
        { colour: CHALK },
      );
    rail(1, 0.04);
    rail(0.52, 0.022);
    for (let post = 0; post <= posts; post++) {
      const at = round(from + (post / posts) * (TURN - from * 2), 6.28, FLOOR);
      bar(part, 'metal', at, [at[0], FLOOR + 1.02, at[2]], 0.034, CHALK, detail);
      part.add('gloss', new SphereGeometry(0.075, 10, 7), {
        at: [at[0], FLOOR + 1.06, at[2]],
        colour: post % 2 ? CORAL : CYAN,
      });
    }
  }
  top(part, [-6.15, 0.08, -6.1], 1.15, [CORAL, CYAN], detail);
  top(part, [6.25, 0.08, -6.15], 0.95, [CYAN, '#f2b632'], detail);
  top(part, [6.5, 0.08, 6.1], 0.72, ['#f2b632', CORAL], detail);
  put(part, booth({ wall: CYAN, roof: INK, trim: CHALK }, detail), [-6.4, 0.02, 6.25], 0.7, 0.72);
  bush(part, [-6.75, 0.05, -4.6], 0.62, '#4d8f5a', detail, CORAL);
  bush(part, [-4.7, 0.05, -6.8], 0.62, '#4d8f5a', detail, CHALK);
  bush(part, [6.75, 0.05, -4.7], 0.62, '#4d8f5a', detail, CORAL);
  bush(part, [4.8, 0.05, -6.8], 0.55, '#4d8f5a', detail, CHALK);
  return part;
}

/** The ram that pushes the disc up. Most of it is in the ground while people get on. */
function mast(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 32, 16, 9);
  const long = LIFT + 0.75;
  part.add('metal', new CylinderGeometry(0.5, 0.5, long, sides), {
    at: [0, -0.4 - long / 2, 0],
    colour: '#dfe6ea',
  });
  for (let index = 0; index < pick(detail, 5, 3, 0); index++) {
    part.add('gloss', new CylinderGeometry(0.507, 0.507, 0.12, sides, 1, true), {
      at: [0, -0.85 - index * 0.42, 0],
      colour: index % 2 ? CYAN : CORAL,
    });
  }
  part.add('gold', new SphereGeometry(0.62, sides, pick(detail, 20, 10, 6)), {
    at: [0, -0.32, 0],
    size: [1, 0.72, 1],
    colour: PAINT.brass,
  });
  return part;
}

/** The disc, with a gyroscope as tall as a house in the middle. */
function disc(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 80, 40, 20);
  part.add(
    'gloss',
    lathe(
      [
        [0.55, -0.36],
        [1.6, -0.34],
        [3.6, -0.22],
        [DISC, -0.18],
        [DISC + 0.07, -0.1],
        [DISC, -0.01],
        [DISC - 0.05, 0],
      ],
      sides,
    ),
    { colour: (x, _, z) => (Math.hypot(x, z) > 3.7 ? CORAL : INK) },
  );
  swirl(
    part,
    { inner: 1.2, outer: DISC - 0.04, y: 0, blades: 28, lean: 1.35 },
    [INK, CHALK, CYAN, CHALK],
    detail,
  );
  hoopAt(part, 'metal', DISC + 0.05, 0.04, -0.1, STEEL, detail);
  bulbRing(part, DISC + 0.09, -0.1, 56, 0.045, detail);
  if (detail < 2) {
    around(20, (angle) => {
      bar(part, 'metal', round(angle, 0.7, -0.4), round(angle, 3.7, -0.24), 0.045, STEEL, 2);
    });
  }
  panelledDrum(
    part,
    { radius: 1.2, bottom: 0.02, top: 0.42, panels: 14, colours: [INK, CYAN] },
    detail,
  );
  part.add(
    'metal',
    lathe(
      [
        [1.2, 0.42],
        [0.6, 0.56],
        [0.3, 0.76],
        [0.2, 1.1],
      ],
      pick(detail, 32, 16, 9),
    ),
    { colour: STEEL },
  );
  // Three rings, each hung inside the last. The pins that they turn on join them up.
  const middle = 3.35;
  const own = new Part();
  const hoop = (
    radius: number,
    thick: number,
    turn: Point,
    material: 'gold' | 'gloss' | 'metal',
    colour: string,
  ) =>
    own.add(
      material,
      new TorusGeometry(radius, thick, pick(detail, 12, 7, 4), pick(detail, 72, 36, 16)),
      { turn, colour },
    );
  hoop(2.18, 0.12, [0, 0, 0], 'gold', PAINT.brass);
  hoop(1.86, 0.1, [0, Math.PI / 2 - 0.35, 0], 'gloss', CORAL);
  hoop(1.56, 0.09, [Math.PI / 2 - 0.42, 0, 0], 'gloss', CYAN);
  const pin = (from: Point, to: Point) => {
    bar(own, 'metal', from, to, 0.07, STEEL, detail);
    for (const at of [from, to]) {
      own.add('gold', new SphereGeometry(0.13, pick(detail, 12, 8, 5), pick(detail, 8, 6, 4)), {
        at,
        colour: PAINT.gold,
      });
    }
  };
  for (const side of [-1, 1]) {
    pin([0, side * 2.18, 0], [0, side * 1.86, 0]);
    pin([side * 1.56, 0, 0], [side * 1.86 * Math.cos(Math.PI / 2 - 0.35), 0, -side * 1.75]);
  }
  // The flywheel on its axle, with a light at its heart.
  const wheel = new Part();
  const rim = pick(detail, 48, 24, 12);
  wheel.add('gold', new TorusGeometry(1.05, 0.15, pick(detail, 12, 7, 4), rim), {
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.gold,
  });
  around(pick(detail, 8, 8, 4), (angle) =>
    bar(wheel, 'metal', round(angle, 0.25, 0), round(angle, 1.02, 0), 0.05, STEEL, detail),
  );
  wheel.add('bulb', new SphereGeometry(0.42, pick(detail, 24, 12, 7), pick(detail, 16, 8, 5)), {
    colour: '#c8f6ff',
  });
  wheel.add('metal', new CylinderGeometry(0.075, 0.075, 3.0, pick(detail, 14, 8, 5)), {
    colour: STEEL,
  });
  for (const y of [-1.5, 1.5]) {
    wheel.add('gold', new SphereGeometry(0.16, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
      at: [0, y, 0],
      colour: PAINT.gold,
    });
  }
  own.join(wheel, { turn: [0.42, 0, 0] });
  if (detail < 2) {
    around(detail === 0 ? 36 : 18, (angle) =>
      own.add('bulb', new SphereGeometry(0.05, 7, 5), {
        at: [Math.sin(angle) * 2.31, Math.cos(angle) * 2.31, 0],
        colour: PAINT.bulb,
      }),
    );
  }
  part.join(own, { at: [0, middle, 0] });
  part.add('gold', new CylinderGeometry(0.24, 0.32, 0.3, pick(detail, 20, 10, 6)), {
    at: [0, 1.12, 0],
    colour: PAINT.brass,
  });
  return part;
}

/** Two seats side by side that look out over the edge. */
function pod(shell: string, pad: string, detail: Detail): Part {
  const part = new Part();
  for (const x of [-0.3, 0.3]) {
    put(part, chair({ shell, pad, trim: INK, bar: 'harness', high: 1.12 }, detail), [x, 0.5, -0.1]);
  }
  part.add('gloss', soft([1.16, 0.34, 0.42], 0.05, detail), { at: [0, 0.18, 0], colour: INK });
  if (detail === 2) return part;
  // A fin behind the seats, with a light on each end.
  part.add(
    'metal',
    tube(
      [
        [-0.62, 0.02, 0.3],
        [-0.62, 1.15, 0.32],
        [-0.45, 1.68, 0.36],
        [0, 1.78, 0.36],
        [0.45, 1.68, 0.36],
        [0.62, 1.15, 0.32],
        [0.62, 0.02, 0.3],
      ],
      0.045,
      detail,
    ),
    {
      colour: STEEL,
    },
  );
  for (const x of [-0.45, 0, 0.45]) {
    part.add('bulb', new SphereGeometry(0.06, 10, 7), {
      at: [x, x ? 1.7 : 1.8, 0.35],
      colour: PAINT.bulb,
    });
  }
  // Somewhere to put your feet.
  part.add('metal', soft([1.1, 0.04, 0.26], 0.015, detail), {
    at: [0, 0.03, -0.62],
    colour: STEEL,
  });
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  mast: mast(detail),
  disc: disc(detail),
  'pod-0': pod(CYAN, CHALK, detail),
  'pod-1': pod(CORAL, CHALK, detail),
})) satisfies ModelSource;

// The disc rests just above the walkway, so nobody has to climb.
if (BASE < FLOOR) throw new Error('The Gyro Disc would rest below its walkway');
