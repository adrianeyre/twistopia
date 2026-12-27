import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { cutout, smooth, soft } from '../kit/buildings.ts';
import { PAINT, bar, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import {
  TURN,
  around,
  booth,
  bulbRing,
  bush,
  hoopAt,
  put,
  round,
  shadedApart,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { bench, platform } from '../kit/spinners.ts';

/** As in the Ride's definition: the pan, the whisks that hang over it, and the eggs round each. */
const FLOOR = 0.3;
const WHISK = { count: 3, radius: 3.3, height: 0.5 };
const EGG = { count: 4, radius: 1.78 };
/** Height of the arms that carry the whisks. */
const ARMS = 3.75;

const IRON = '#3b4046';
const YOLK = '#f7ab1c';
const WHITE = '#fffaf0';
const CHROME = '#cfd6da';
const RED = '#c8322b';

/** The wires of a balloon whisk, from one end to the other. `wide` gives the width along it. */
function balloon(
  part: Part,
  wires: number,
  thick: number,
  at: (share: number) => readonly [radius: number, y: number],
  detail: Detail,
): void {
  const points = pick(detail, 9, 7, 5);
  around(wires, (angle) => {
    const path = Array.from({ length: points }, (_, index): Point => {
      const [radius, y] = at(index / (points - 1));
      return round(angle, radius, y);
    });
    part.add('metal', tube(path, thick, detail === 0 ? 1 : 2), { colour: CHROME });
  });
}

/** Salt and pepper pots, taller than a person. */
function shaker(part: Part, at: Point, colour: string, holes: number, detail: Detail): void {
  const own = new Part();
  const sides = pick(detail, 24, 12, 7);
  own.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [0.42, 0],
        [0.44, 0.08],
        [0.3, 0.75],
        [0.32, 1.35],
        [0, 1.35],
      ],
      sides,
    ),
    { colour },
  );
  own.add(
    'metal',
    lathe(
      [
        [0.35, 1.33],
        [0.36, 1.45],
        [0.3, 1.62],
        [0.15, 1.72],
        [0, 1.74],
      ],
      sides,
    ),
    { colour: CHROME },
  );
  if (detail < 2) {
    around(holes, (angle) =>
      own.add('matte', new SphereGeometry(0.03, 6, 4), {
        at: round(angle, 0.14, 1.725),
        colour: IRON,
      }),
    );
    own.add('gold', new TorusGeometry(0.36, 0.025, 6, sides), {
      at: [0, 1.36, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: PAINT.gold,
    });
  }
  part.join(own, { at });
}

/** A slice of toast with a crust, and butter that has started to melt. */
function toast(part: Part, at: Point, turn: Point, detail: Detail): void {
  const slice = smooth([
    [-0.55, 0.02],
    [0, 0],
    [0.55, 0.02],
    [0.55, 0.62],
    [0.66, 0.92],
    [0.36, 1.14],
    [0, 1.1],
    [-0.36, 1.14],
    [-0.66, 0.92],
    [-0.55, 0.62],
  ]);
  const own = new Part();
  own.add('matte', cutout(slice, 0.2, detail), { colour: '#a8652a' });
  for (const z of [-0.012, 0.202]) {
    own.add('matte', cutout(slice, 0.01, detail), {
      at: [0, 0.055, z],
      size: [0.9, 0.9, 1],
      colour: '#e6b466',
    });
  }
  if (detail < 2) {
    own.add('gloss', rounded([0.3, 0.3, 0.06], 0.02, detail), {
      at: [0.05, 0.62, 0.23],
      turn: [0, 0, 0.2],
      colour: '#ffe37a',
    });
  }
  part.join(own, { at, turn });
}

function base(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      width: 5,
      depth: 5,
      door: 3,
      paving: '#dfe7e2',
      edge: '#4c9a93',
      radius: 6.5,
      top: FLOOR,
      side: IRON,
      trim: CHROME,
      floor: '#4a5057',
    },
    detail,
  );
  // Kitchen tiles in the corners, where the pan does not cover them.
  if (detail < 2) {
    for (let column = 0; column < 14; column++) {
      for (let row = 0; row < 14; row++) {
        const [x, z] = [(column - 6.5) * 0.99, (row - 6.5) * 0.99];
        if ((column + row) % 2 || Math.hypot(x, z) < 6.0) continue;
        part.box('gloss', [0.97, 0.02, 0.97], { at: [x, 0.085, z], colour: '#8fc9c1' }, 2);
      }
    }
  }
  // The raised lip of the pan. It is lower where people step over it.
  const lip = (angle: number) => {
    const door = Math.min(
      ...[-1, 1].map((side) => Math.abs(angle - (side > 0 ? 0.47 : TURN - 0.47))),
    );
    return FLOOR + 0.42 * Math.min(1, Math.max(0, (door - 0.16) / 0.12));
  };
  const around_ = pick(detail, 120, 60, 24);
  for (const flip of [false, true]) {
    part.add(
      'metal',
      sheet(
        around_,
        1,
        (u, v) =>
          round(u * TURN, 6.44 + v * 0.16, FLOOR - 0.02 + (lip(u * TURN) - FLOOR + 0.02) * v),
        flip,
      ),
      { colour: IRON },
    );
  }
  if (detail < 2) {
    const rim = Array.from({ length: 97 }, (_, index): Point => {
      const angle = (index / 96) * TURN;
      return round(angle, 6.6, lip(angle));
    });
    part.add('metal', tube(rim, 0.05, 2), { colour: CHROME });
  }
  // The handle goes off to a corner, on a folded tea towel.
  const handle = new Part();
  handle.add('metal', soft([0.6, 0.16, 1.1], 0.05, detail), {
    at: [0, 0.42, -0.3],
    turn: [0.1, 0, 0],
    colour: IRON,
  });
  handle.add('wood', new CylinderGeometry(0.2, 0.26, 1.9, pick(detail, 20, 10, 6)), {
    at: [0, 0.55, 1.1],
    turn: [Math.PI / 2 - 0.06, 0, 0],
    size: [1.25, 1, 0.8],
    colour: '#8a4b26',
  });
  handle.add('gold', new TorusGeometry(0.2, 0.05, 8, pick(detail, 22, 12, 7)), {
    at: [0, 0.62, 2.16],
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.brass,
  });
  part.join(handle, { at: [-4.75, 0, -4.75], turn: [0, (-3 * Math.PI) / 4, 0] });

  // Fried eggs on the floor of the pan. They are flat, so the shells can slide over them.
  const fried = (x: number, z: number, size: number, spin: number) => {
    const blob = smooth(
      Array.from({ length: 11 }, (_, index) => {
        const angle = (index / 11) * TURN;
        const out = 1 + 0.17 * Math.sin(index * 2.3 + spin * 3) + 0.08 * Math.sin(index * 5);
        return [Math.cos(angle) * out, Math.sin(angle) * out] as const;
      }),
    );
    const lying: Point = [-Math.PI / 2, 0, spin];
    if (detail < 2) {
      part.add('gloss', cutout(blob, 0.02, detail, pick(detail, 5, 3, 1)), {
        at: [x, FLOOR - 0.004, z],
        turn: lying,
        size: [size * 1.05, size * 1.05, 1],
        colour: '#d9a45c',
      });
    }
    part.add('gloss', cutout(blob, 0.03, detail, pick(detail, 5, 3, 1)), {
      at: [x, FLOOR, z],
      turn: lying,
      size: [size, size, 1],
      colour: WHITE,
    });
    part.add(
      'gloss',
      new CylinderGeometry(size * 0.3, size * 0.36, 0.035, pick(detail, 28, 14, 8)),
      { at: [x + 0.1 * size, FLOOR + 0.042, z], colour: YOLK },
    );
  };
  fried(3.0, 0.9, 2.0, 0.4);
  fried(-2.7, 2.0, 1.8, 1.7);
  fried(-0.5, -3.3, 2.1, 2.9);
  fried(5.0, -2.9, 0.8, 4.1);
  fried(-5.2, -1.4, 0.75, 5.2);
  fried(0.4, 5.2, 0.85, 0.9);

  shaker(part, [6.45, 0.08, -6.2], '#e9eef0', 5, detail);
  shaker(part, [5.45, 0.08, -6.65], '#5a3a2c', 1, detail);
  // Toast in a rack.
  for (const [index, z] of [-0.42, 0, 0.42].entries()) {
    toast(part, [6.35 + index * 0.05, 0.16, 5.7 + z], [0, -0.3, 0], detail);
  }
  part.add('metal', soft([1.4, 0.08, 1.5], 0.03, detail), {
    at: [6.4, 0.13, 5.75],
    turn: [0, -0.3, 0],
    colour: CHROME,
  });
  put(
    part,
    booth({ wall: '#4c9a93', roof: RED, trim: WHITE }, detail),
    [-6.4, 0.02, 6.2],
    0.7,
    0.75,
  );
  // Tomatoes and parsley.
  for (const [x, z, size] of [
    [-6.55, 4.3, 0.36],
    [6.65, 4.1, 0.34],
    [6.75, -4.7, 0.4],
  ] as const) {
    part.add('gloss', new SphereGeometry(size, pick(detail, 20, 10, 6), pick(detail, 14, 7, 4)), {
      at: [x, 0.08 + size * 0.8, z],
      size: [1.1, 0.85, 1.1],
      colour: '#d8362a',
    });
    if (detail < 2) {
      around(5, (angle) =>
        part.add('leaf', soft([0.07, 0.02, size * 0.7], 0.008, detail), {
          at: [
            x + Math.sin(angle) * size * 0.3,
            0.08 + size * 1.64,
            z + Math.cos(angle) * size * 0.3,
          ],
          turn: [0.25, angle, 0],
          colour: '#4d8a3a',
        }),
      );
    }
  }
  bush(part, [6.7, 0.05, -3.6], 0.75, '#4d9a3e', detail);
  bush(part, [-6.75, 0.05, -2.9], 0.65, '#4d9a3e', detail);
  bush(part, [-6.7, 0.05, 3.3], 0.7, '#4d9a3e', detail);
  return part;
}

/** The whisk in the middle, with a yolk caught in it, and three arms for the other whisks. */
function hub(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 32, 16, 9);
  part.add(
    'gloss',
    lathe(
      [
        [0.56, FLOOR],
        [0.55, 0.62],
        [0.4, 0.8],
        [0.36, 1.6],
        [0.44, 2.4],
        [0.4, 3.1],
      ],
      sides,
    ),
    { colour: '#b06a35' },
  );
  part.add(
    'gloss',
    lathe(
      [
        [0.42, 3.05],
        [0.62, 3.3],
        [0.66, 4.05],
        [0.5, 4.35],
        [0.44, 4.6],
        [0, 4.62],
      ],
      sides,
    ),
    { colour: RED },
  );
  for (const [y, radius] of [
    [0.66, 0.54],
    [2.4, 0.45],
    [3.3, 0.63],
    [4.05, 0.67],
  ] as const) {
    hoopAt(part, 'metal', radius, 0.04, y, CHROME, detail);
  }
  bulbRing(part, 0.68, 3.42, 18, 0.045, detail);
  balloon(
    part,
    pick(detail, 14, 10, 6),
    0.04,
    (share) => [
      0.4 + 1.25 * Math.sin(share ** 0.85 * Math.PI) ** 0.8 * (1 - share * 0.12) - share * 0.36,
      4.5 + share * 3.9,
    ],
    detail,
  );
  // The yolk, and the white that streams from it.
  part.add('bulb', new SphereGeometry(0.78, pick(detail, 28, 14, 8), pick(detail, 20, 10, 6)), {
    at: [0, 6.55, 0],
    size: [1, 0.94, 1],
    colour: '#ffb52a',
  });
  part.add(
    'gloss',
    sheet(
      pick(detail, 60, 30, 12),
      pick(detail, 6, 3, 2),
      (u, v) => {
        const angle = u * TURN;
        const drip = 0.55 + 0.45 * Math.sin(angle * 5) * Math.sin(angle * 2 + 1);
        const down = v * (0.7 + 0.8 * drip);
        return round(angle, 0.3 + 0.62 * Math.sin(Math.min(1.35, v * 1.7)), 5.95 - down + 0.25);
      },
      true,
    ),
    { colour: WHITE },
  );
  part.add('metal', new CylinderGeometry(0.06, 0.06, 1.6, pick(detail, 10, 6, 4)), {
    at: [0, 5.2, 0],
    colour: CHROME,
  });
  part.add('gloss', new SphereGeometry(0.12, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
    at: [0, 8.42, 0],
    colour: RED,
  });
  around(WHISK.count, (angle) => {
    const out: Point = [-Math.sin(angle) * WHISK.radius, ARMS, -Math.cos(angle) * WHISK.radius];
    const from: Point = [-Math.sin(angle) * 0.5, ARMS, -Math.cos(angle) * 0.5];
    bar(part, 'gloss', from, out, 0.15, RED, detail);
    bar(part, 'gloss', [from[0], 4.4, from[2]], [out[0], ARMS + 0.12, out[2]], 0.05, WHITE, detail);
    part.add('gloss', new CylinderGeometry(0.34, 0.3, 0.5, sides), { at: out, colour: RED });
    part.add('metal', new SphereGeometry(0.3, sides, pick(detail, 12, 8, 4), 0, TURN, 0, 1.6), {
      at: [out[0], ARMS + 0.24, out[2]],
      size: [1, 0.6, 1],
      colour: CHROME,
    });
    if (detail === 2) return;
    for (let index = 0; index < pick(detail, 9, 5, 0); index++) {
      const share = 0.24 + index * (detail === 0 ? 0.075 : 0.14);
      for (const side of [-1, 1]) {
        part.add('bulb', new SphereGeometry(0.04, 7, 5), {
          at: [
            out[0] * share + Math.cos(angle) * side * 0.15,
            ARMS,
            out[2] * share - Math.sin(angle) * side * 0.15,
          ],
          colour: PAINT.bulb,
        });
      }
    }
  });
  return part;
}

/** One whisk that hangs from an arm, with a runner under it for each egg. */
function whisk(detail: Detail): Part {
  const part = new Part();
  const top = ARMS - WHISK.height - 0.2;
  part.add('metal', new CylinderGeometry(0.1, 0.1, top, pick(detail, 14, 8, 5)), {
    at: [0, top / 2, 0],
    colour: CHROME,
  });
  part.add(
    'gloss',
    lathe(
      [
        [0.12, top - 0.75],
        [0.24, top - 0.65],
        [0.28, top - 0.1],
        [0.2, top],
      ],
      pick(detail, 22, 12, 7),
    ),
    { colour: '#4c9a93' },
  );
  balloon(
    part,
    pick(detail, 10, 8, 5),
    0.026,
    (share) => [
      0.2 + 0.56 * Math.sin(share ** 1.5 * Math.PI) - share * 0.06,
      top - 0.7 - share * (top - 0.75),
    ],
    detail,
  );
  part.add('gloss', new CylinderGeometry(0.4, 0.46, 0.16, pick(detail, 26, 14, 8)), {
    at: [0, 0, 0],
    colour: '#4c9a93',
  });
  around(EGG.count, (angle) => {
    const end: Point = [-Math.sin(angle) * EGG.radius, -0.06, -Math.cos(angle) * EGG.radius];
    bar(part, 'metal', [0, -0.02, 0], end, 0.06, CHROME, detail);
    if (detail === 2) return;
    // A caster under each egg.
    part.add('metal', new CylinderGeometry(0.42, 0.46, 0.06, pick(detail, 24, 12, 7)), {
      at: [end[0], -0.05, end[2]],
      colour: IRON,
    });
  });
  return part;
}

interface Shell {
  readonly shell: string;
  readonly fleck: string;
  readonly pad: string;
}

/** Half an eggshell with a jagged edge. The front is low, and it faces -Z. */
function egg({ shell, fleck, pad }: Shell, detail: Detail): Part {
  const part = new Part();
  const teeth = 13;
  const across = pick(detail, teeth * 4, teeth * 2, teeth);
  const up = pick(detail, 12, 6, 3);
  const width = (y: number) => 0.86 * Math.sqrt(Math.max(0, 1 - ((y - 0.66) / 0.86) ** 2));
  // From -1 at the front to 1 at the back.
  const edge = (angle: number) => {
    const back = Math.cos(angle);
    const jag = Math.abs((((((angle / TURN) * teeth) % 1) + 1) % 1) - 0.5) * 2;
    return 0.86 + back * 0.36 + (jag - 0.5) * 0.17;
  };
  const wall = (inset: number, flip: boolean) =>
    sheet(
      across,
      up,
      (u, v) => {
        const angle = u * TURN;
        const y = -0.02 + (edge(angle) + 0.02) * v;
        return round(angle, Math.max(0.05, width(y) - inset), y + (v === 0 ? inset : 0));
      },
      flip,
    );
  part.add('gloss', wall(0, false), { colour: shell });
  part.add('matte', wall(0.04, true), { colour: '#fff3d6' });
  part.add('gloss', new CylinderGeometry(0.62, 0.5, 0.06, pick(detail, 26, 14, 8)), {
    at: [0, 0.1, 0],
    colour: YOLK,
  });
  if (detail < 2) {
    for (let index = 0; index < pick(detail, 34, 14, 0); index++) {
      const angle = index * 2.4;
      const y = 0.12 + ((index * 0.618) % 1) * (edge(angle) - 0.3);
      part.add('gloss', new SphereGeometry(0.03 + (index % 4) * 0.012, 7, 5), {
        at: round(angle, width(y) - 0.004, y),
        size: [1.2, 0.9, 0.22],
        turn: [(y - 0.66) * -1.1, angle, 0],
        colour: fleck,
      });
    }
    const rim = Array.from({ length: teeth * 2 + 1 }, (_, index): Point => {
      const angle = (index / (teeth * 2)) * TURN;
      return round(angle, width(edge(angle)) - 0.02, edge(angle));
    });
    rim.slice(1).forEach((to, index) => {
      bar(part, 'gloss', rim[index] as Point, to, 0.03, '#fffdf4', 2);
    });
  }
  const seat = bench({ width: 1.06, pad, shell: '#fff3d6', back: 0.62, bar: false }, detail);
  put(part, seat, [0, 0.62, 0.02]);
  part.add('gloss', soft([1.0, 0.4, 0.36], 0.05, detail), {
    at: [0, 0.28, 0.12],
    colour: '#fff3d6',
  });
  if (detail === 2) return part;
  part.add(
    'metal',
    tube(
      [
        [-0.74, 0.74, 0.12],
        [-0.62, 0.9, -0.2],
        [0, 0.92, -0.3],
        [0.62, 0.9, -0.2],
        [0.74, 0.74, 0.12],
      ],
      0.026,
      detail,
    ),
    { colour: CHROME },
  );
  return part;
}

const SHELLS: readonly Shell[] = [
  { shell: '#fbf4e6', fleck: '#e2cfae', pad: RED },
  { shell: '#c98a58', fleck: '#8f5a35', pad: '#4c9a93' },
  { shell: '#a7d5d6', fleck: '#5b8f95', pad: '#e2892a' },
  { shell: '#e9d7a4', fleck: '#7c5a3c', pad: '#7a9a3c' },
];

export default shadedApart((detail) => ({
  static: base(detail),
  hub: hub(detail),
  whisk: whisk(detail),
  // Riders face the way that each whisk goes round.
  ...Object.fromEntries(
    SHELLS.map((look, index) => [
      `egg-${index}`,
      put(new Part(), egg(look, detail), [0, 0, 0], -Math.PI / 2),
    ]),
  ),
})) satisfies ModelSource;
