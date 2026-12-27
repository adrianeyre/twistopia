import { ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, bar, bulb, flag, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import { cutout, polygon, smooth } from '../kit/buildings.ts';
import { lettering } from '../kit/letters.ts';
import { board, definitionFor, gable, lightUp, moulding } from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts } from '../kit/part.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import {
  HALL,
  canopy,
  curtain,
  hall,
  hallOutside,
  ropes,
  seatsOf,
  stageFront,
} from '../kit/theatre.ts';

type Point = [number, number, number];
type Flat = [number, number];

const { motion } = definitionFor('puppet-theatre', 'show');

const RED = '#c93430';
const CREAM = '#fff0d2';
const BLUE = '#2c5fa8';
const GOLD = PAINT.gold;
const HALF = 3;
const SILL = 1.42;
const HEAD = 4.75;
const FRONT = HALL.front + 0.06;
const MAKE = { skin: '#f7cfae', line: '#2a1a1c' };

const LAMPS: readonly Lamp[] = [
  { at: [-4.4, 4.4, 4.4], colour: '#ffd9a0', reach: 6, power: 1.45 },
  { at: [4.4, 4.4, 4.4], colour: '#ffd9a0', reach: 6, power: 1.45 },
  { at: [-6.6, 3.6, 0.4], colour: '#ffd6a0', reach: 5, power: 0.8 },
  { at: [6.6, 3.6, 0.4], colour: '#ffd6a0', reach: 5, power: 0.8 },
  { at: [-6.6, 3.6, -3], colour: '#ffcf90', reach: 4.6, power: 0.8 },
  { at: [6.6, 3.6, -3], colour: '#ffcf90', reach: 4.6, power: 0.8 },
  { at: [0, 5.2, -0.6], colour: '#ffe0b0', reach: 6, power: 0.7 },
  // The lights of the stage.
  { at: [0, 4.4, -4.9], colour: '#fff1d0', reach: 5.2, power: 1.3 },
  { at: [-2.4, 1.7, -4.95], colour: '#ffe2a8', reach: 3.6, power: 0.8 },
  { at: [2.4, 1.7, -4.95], colour: '#ffe2a8', reach: 3.6, power: 0.8 },
  { at: [-2.6, 4.2, -2.6], colour: '#ffe2b0', reach: 4, power: 0.9 },
  { at: [2.6, 4.2, -2.6], colour: '#ffe2b0', reach: 4, power: 0.9 },
];
const AMBIENT = '#a8a0a8';
const lit = (part: Part, at: Point): Part => lightUp(part, LAMPS, AMBIENT, at);

const star = (outer: number, inner: number, points = 5) =>
  polygon(
    Array.from({ length: points * 2 }, (_, index): Flat => {
      const angle = (index / (points * 2)) * Math.PI * 2;
      const radius = index % 2 ? inner : outer;
      return [Math.sin(angle) * radius, Math.cos(angle) * radius];
    }),
  );

/** A row of half-round flaps, like the edge of a striped awning. */
function scallops(
  part: Part,
  [x, y, z]: Point,
  wide: number,
  drop: number,
  count: number,
  colours: readonly string[],
  detail: Detail,
): void {
  const each = wide / count;
  for (let flap = 0; flap < count; flap++) {
    const shape = smooth([
      [-each / 2, 0],
      [-each / 2, -drop * 0.55],
      [0, -drop],
      [each / 2, -drop * 0.55],
      [each / 2, 0],
    ]);
    part.add('cloth', cutout(shape, 0.05, detail, pick(detail, 4, 2, 1)), {
      at: [x + (flap + 0.5) * each - wide / 2, y, z],
      colour: colours[flap % colours.length] as string,
    });
  }
}

function inside(detail: Detail): Part {
  const part = new Part();
  hall(
    part,
    motion,
    {
      walls: '#7d2a38',
      panel: '#96384a',
      carpet: '#5a2030',
      trim: '#e0b35a',
      ceiling: '#27386a',
      seat: '#b3303a',
    },
    detail,
  );
  seatsOf(part, motion, undefined, { seat: '#c23a42', trim: '#8a5a2c' }, detail);
  // Stars on the ceiling.
  for (let each = 0; each < pick(detail, 46, 24, 0); each++) {
    const x = -7.8 + ((each * 0.618) % 1) * 15.6;
    const z = -4.3 + ((each * 0.7548) % 1) * 6.6;
    part.add('bulb', cutout(star(0.09 + (each % 3) * 0.04, 0.04), 0.01, detail), {
      at: [x, HALL.ceiling - 0.03, z],
      turn: [Math.PI / 2, 0, each],
      colour: '#ffe9a8',
    });
  }

  stageFront(part, { z: -4.6, half: HALF, low: SILL, high: HEAD }, '#7d2a38', detail);
  // The booth stands out from the wall: striped cloth below, gold posts, and a painted arch.
  for (let stripe = 0; stripe < 14; stripe++)
    part.box(
      'cloth',
      [0.5, SILL - 0.12, 0.14],
      {
        at: [-3.25 + stripe * 0.5, (SILL + 0.12) / 2, -4.51],
        colour: stripe % 2 ? RED : CREAM,
      },
      0.5,
    );
  part.add('gloss', rounded([7.3, 0.14, 0.62], 0.05, detail), {
    at: [0, SILL - 0.02, -4.56],
    colour: '#8a5a2c',
  });
  part.add('gold', rounded([7.36, 0.07, 0.06], 0.02, detail), {
    at: [0, SILL - 0.02, -4.24],
    colour: GOLD,
  });
  for (const side of [-1, 1]) {
    const x = side * 3.25;
    for (let turn = 0; turn < pick(detail, 13, 9, 1); turn++) {
      const count = pick(detail, 13, 9, 1);
      part.add('gloss', new CylinderGeometry(0.17, 0.17, (HEAD - SILL) / count, 14, 1, true), {
        at: [x, SILL + ((turn + 0.5) / count) * (HEAD - SILL), -4.42],
        turn: [0, 0, 0],
        colour: turn % 2 ? CREAM : RED,
      });
    }
    for (const y of [SILL + 0.1, HEAD])
      part.add('gold', new CylinderGeometry(0.25, 0.25, 0.16, pick(detail, 20, 12, 7)), {
        at: [x, y, -4.42],
        colour: GOLD,
      });
    part.add('gold', new SphereGeometry(0.2, 16, 12), {
      at: [x, HEAD + 0.24, -4.42],
      colour: GOLD,
    });
  }
  const arch = polygon([
    [-3.5, 0],
    [3.5, 0],
    [3.5, 0.55],
    [2.5, 0.65],
    [1.6, 1.05],
    [0, 1.22],
    [-1.6, 1.05],
    [-2.5, 0.65],
    [-3.5, 0.55],
  ]);
  part.add('gold', cutout(arch, 0.1, detail), { at: [0, HEAD, -4.5], size: 1.02, colour: GOLD });
  part.add('gloss', cutout(arch, 0.14, detail), {
    at: [0, HEAD + 0.04, -4.48],
    size: [0.98, 0.93, 1],
    colour: BLUE,
  });
  part.add('gold', cutout(star(0.34, 0.15), 0.08, detail), {
    at: [0, HEAD + 0.62, -4.32],
    colour: GOLD,
  });
  for (const side of [-1, 1]) {
    // The two masks, happy and sad.
    const mask = new Part();
    const form = egg([0, 0, 0], [0.25, 0.31, 0.12]);
    mask.add(
      'gloss',
      sculpt(form, [-0.3, -0.36, 0], [0.3, 0.36, 0.2], pick(detail, 0.05, 0.08, 0.16), () =>
        side < 0 ? '#ffe08a' : '#cfe0ff',
      ),
    );
    for (const eye of [-1, 1])
      mask.add('gloss', new SphereGeometry(0.05, 10, 7), {
        at: [eye * 0.1, 0.07, 0.1],
        size: [1.2, 0.8, 0.6],
        colour: MAKE.line,
      });
    mask.add(
      'gloss',
      tube(
        [
          [-0.12, -0.12, 0.085],
          [0, -0.12 + side * 0.07, 0.115],
          [0.12, -0.12, 0.085],
        ],
        0.022,
        detail,
      ),
      { colour: MAKE.line },
    );
    part.join(mask, { at: [side * 1.35, HEAD + 0.44, -4.36], turn: [0, 0, -side * 0.16] });
  }
  scallops(part, [0, HEAD + 0.04, -4.64], 6, 0.42, pick(detail, 16, 12, 6), [RED, CREAM], detail);
  if (detail < 2)
    for (let lamp = 0; lamp < 15; lamp++)
      bulb(part, [-2.94 + lamp * 0.42, SILL + 0.03, -4.3], 0.05, detail);

  scenery(part, detail);

  // A toy-shop window in the foyer, and playbills on the walls.
  for (const [x, z, turn, colour] of [
    [-3.0, 2.92, 0, '#f2c14e'],
    [3.0, 2.92, 0, '#6fb7d8'],
    [-8.2, 4.7 + 0.01, Math.PI / 2, '#8fc97a'],
  ] as const)
    playbill(part, [x, 2.5, z], turn, colour, detail);
  part.add('gloss', rounded([1.7, 1.05, 0.5], 0.05, detail), {
    at: [-7.2, 0.62, 4.98],
    colour: '#8a5a2c',
  });
  if (detail < 2)
    for (let toy = 0; toy < 5; toy++) {
      const x = -7.8 + toy * 0.3;
      part.add('gloss', new SphereGeometry(0.1, 12, 9), {
        at: [x, 1.42, 4.95],
        colour: MAKE.skin,
      });
      part.add('cloth', new ConeGeometry(0.13, 0.26, 12), {
        at: [x, 1.25, 4.95],
        colour: [RED, BLUE, '#4f9d58', '#8a4fb0', '#f2b632'][toy] as string,
      });
      part.add('cloth', new ConeGeometry(0.08, 0.18, 10), {
        at: [x, 1.56, 4.95],
        colour: ['#f2b632', RED, '#8a4fb0', '#4f9d58', BLUE][toy] as string,
      });
    }
  return lightUp(part, LAMPS, AMBIENT);
}

function playbill(part: Part, at: Point, turn: number, colour: string, detail: Detail): void {
  const bill = new Part();
  bill.add('gold', rounded([1.15, 1.55, 0.05], 0.02, detail), { colour: GOLD });
  bill.box('matte', [1.0, 1.4, 0.06], { at: [0, 0, 0.005], colour });
  bill.add('matte', new SphereGeometry(0.2, 14, 10), {
    at: [0, 0.18, 0.03],
    size: [1, 1.15, 0.2],
    colour: MAKE.skin,
  });
  bill.add(
    'matte',
    cutout(
      polygon([
        [-0.32, -0.45],
        [0.32, -0.45],
        [0.16, 0.02],
        [-0.16, 0.02],
      ]),
      0.01,
      detail,
    ),
    {
      at: [0, 0, 0.035],
      colour: RED,
    },
  );
  bill.add(
    'matte',
    cutout(
      polygon([
        [-0.2, 0],
        [0.2, 0],
        [0.24, 0.22],
        [0.1, 0.1],
        [0, 0.26],
        [-0.1, 0.1],
        [-0.24, 0.22],
      ]),
      0.01,
      detail,
    ),
    {
      at: [0, 0.34, 0.05],
      colour: '#ffd45a',
    },
  );
  part.join(bill, { at, turn: [0, turn, 0] });
}

/** The painted scene behind the puppets: hills, a castle and trees, each on its own flat. */
function scenery(part: Part, detail: Detail): void {
  const back = -8.45;
  part.add(
    'matte',
    sheet(8, 8, (u, v): Point => [(u - 0.5) * 12, 6 - v * 5.4, back], true),
    { colour: (_x, y) => (y > 4.2 ? '#6fb4e6' : y > 2.9 ? '#9fd2ee' : '#d6ecdc') },
  );
  for (const side of [-1, 1])
    part.add(
      'cloth',
      sheet(2, 2, (u, v): Point => [side * 4.6, 6 - v * 5.9, back + u * 3.7], side < 0),
      { colour: '#5c9ccc' },
    );
  part.box('matte', [9, 0.06, 3.7], { at: [0, 0.12, -6.6], colour: '#1c2547' });
  const hills = (z: number, high: number, colour: string, start: number) => {
    const points: Flat[] = [
      [4.6, 0],
      [-4.6, 0],
    ];
    const count = pick(detail, 30, 16, 8);
    for (let point = 0; point <= count; point++) {
      const x = -4.6 + (point / count) * 9.2;
      points.push([x, high + 0.3 * Math.sin(x * 1.1 + start) + 0.12 * Math.sin(x * 2.7 + start)]);
    }
    part.add('matte', cutout(polygon(points), 0.04, detail, 1), { at: [0, 0.1, z], colour });
  };
  hills(-7.75, 2.05, '#8cc47a', 0.6);
  hills(-7.35, 1.65, '#5fa65c', 2.4);
  // The castle, on the hill to the left.
  const castle = new Part();
  const battlement = (x: number, wide: number, high: number, colour: string) => {
    const points: Flat[] = [
      [wide / 2, 0],
      [-wide / 2, 0],
      [-wide / 2, high],
    ];
    const teeth = Math.max(2, Math.round(wide / 0.18));
    for (let tooth = 0; tooth < teeth; tooth++) {
      const [a, b] = [
        -wide / 2 + (tooth / teeth) * wide,
        -wide / 2 + ((tooth + 0.5) / teeth) * wide,
      ];
      points.push([a, high + 0.12], [b, high + 0.12], [b, high], [a + wide / teeth, high]);
    }
    castle.add('matte', cutout(polygon(points), 0.04, detail, 1), { at: [x, 0, 0], colour });
  };
  battlement(0, 1.7, 0.75, '#c9c3d6');
  for (const [x, high, colour] of [
    [-0.8, 1.35, '#dcd6e6'],
    [0.8, 1.2, '#dcd6e6'],
    [0.1, 1.7, '#e8e3f0'],
  ] as const) {
    const front = new Part();
    front.box('matte', [0.42, high, 0.05], { at: [0, high / 2, 0.05], colour });
    front.add(
      'matte',
      cutout(
        polygon([
          [-0.3, 0],
          [0.3, 0],
          [0, 0.62],
        ]),
        0.05,
        detail,
      ),
      {
        at: [0, high, 0.03],
        colour: RED,
      },
    );
    front.box('matte', [0.1, 0.2, 0.02], { at: [0, high - 0.3, 0.085], colour: '#4a4468' });
    castle.join(front, { at: [x, 0, 0] });
  }
  castle.add(
    'matte',
    cutout(
      smooth([
        [-0.2, 0],
        [-0.2, 0.32],
        [0, 0.46],
        [0.2, 0.32],
        [0.2, 0],
      ]),
      0.03,
      detail,
      4,
    ),
    {
      at: [0.1, 0, 0.09],
      colour: '#5a3a2c',
    },
  );
  part.join(castle, { at: [-1.4, 1.75, -7.6], size: 1.15 });
  // Trees at the sides, nearer the front.
  for (const [x, z, size] of [
    [-2.75, -6.9, 1.1],
    [2.8, -6.95, 1.25],
    [2.1, -7.2, 0.85],
  ] as const) {
    const tree = new Part();
    tree.box('matte', [0.2, 1.5, 0.05], { at: [0, 0.75, 0], colour: '#7a5230' });
    for (const [tx, ty, radius, colour] of [
      [0, 1.95, 0.55, '#3f8f4c'],
      [-0.38, 1.65, 0.38, '#4da35a'],
      [0.38, 1.7, 0.4, '#378043'],
    ] as const)
      tree.add('matte', new CylinderGeometry(radius, radius, 0.05, pick(detail, 22, 14, 8)), {
        at: [tx, ty, 0.03 * (1 + tx)],
        turn: [Math.PI / 2, 0, 0],
        colour,
      });
    part.join(tree, { at: [x, 0.9, z], size });
  }
}

/** A glove puppet's gown, which hides the hand inside it. Its hem is at the origin. */
function gown(part: Part, colour: string, trim: string, detail: Detail, wide = 0.27): void {
  for (const flip of [false, true])
    part.add(
      'cloth',
      sheet(
        pick(detail, 32, 16, 8),
        pick(detail, 10, 6, 3),
        (u, v): Point => {
          const angle = u * Math.PI * 2;
          const share = 1 - v;
          const out =
            (0.12 + (wide - 0.12) * (1 - share) ** 0.7 + 0.05 * Math.sin(Math.PI * share)) *
            (1 + 0.07 * v * Math.sin(angle * 8)) *
            (flip ? 0.97 : 1);
          return [Math.sin(angle) * out, share * 0.84, Math.cos(angle) * out * 0.72];
        },
        flip,
      ),
      { colour: (_x, y) => (y < 0.12 ? trim : colour) },
    );
}

interface Face {
  readonly hair: string;
  readonly brow?: string;
  readonly beard?: boolean;
}

/** A big wooden head with painted cheeks, as puppets have. Its chin is at 0.8 m. */
function head(part: Part, { hair, beard = false }: Face, detail: Detail): void {
  const form = blend(
    0.05,
    egg([0, 1.05, 0], [0.215, 0.25, 0.205]),
    ball([0, 1.0, 0.215], 0.052),
    mirrored(ball([0.21, 1.03, 0], 0.045)),
    limb([0, 0.76, 0], [0, 0.86, 0], 0.09),
  );
  part.add(
    'gloss',
    sculpt(
      form,
      [-0.3, 0.7, -0.27],
      [0.3, 1.35, 0.32],
      pick(detail, 0.04, 0.065, 0.13),
      (x, y, z) =>
        z > 0.1 && Math.hypot(Math.abs(x) - 0.12, y - 0.97) < 0.05 ? '#f0907c' : MAKE.skin,
    ),
  );
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.046, 12, 9), {
      at: [side * 0.082, 1.09, 0.178],
      size: [1, 1.25, 0.6],
      colour: '#ffffff',
    });
    if (detail === 2) continue;
    part.add('gloss', new SphereGeometry(0.024, 10, 7), {
      at: [side * 0.078, 1.09, 0.202],
      colour: MAKE.line,
    });
    part.add(
      'gloss',
      tube(
        [
          [side * 0.04, 1.165, 0.186],
          [side * 0.085, 1.185, 0.178],
          [side * 0.13, 1.16, 0.158],
        ],
        0.011,
        detail,
      ),
      { colour: hair },
    );
  }
  if (detail < 2)
    part.add(
      'gloss',
      tube(
        [
          [-0.075, 0.935, 0.188],
          [0, 0.905, 0.202],
          [0.075, 0.935, 0.188],
        ],
        0.013,
        detail,
      ),
      { colour: '#b0302e' },
    );
  const locks = beard
    ? blend(
        0.05,
        egg([0, 1.12, -0.06], [0.235, 0.235, 0.2]),
        mirrored(limb([0.06, 0.965, 0.21], [0.17, 0.95, 0.17], 0.026, 0.012)),
      )
    : blend(
        0.06,
        egg([0, 1.13, -0.055], [0.24, 0.235, 0.205]),
        mirrored(limb([0.22, 1.05, -0.02], [0.27, 0.62, 0.05], 0.065, 0.045)),
        mirrored(ball([0.275, 0.56, 0.055], 0.055)),
      );
  part.add(
    'gloss',
    sculpt(
      locks,
      [-0.36, 0.48, -0.3],
      [0.36, 1.4, 0.27],
      pick(detail, 0.045, 0.07, 0.14),
      () => hair,
    ),
  );
}

/** A sleeve with a mitten, which hangs down and swings from the shoulder at the origin. */
function sleeve(
  part: Part,
  colour: string,
  trim: string,
  detail: Detail,
  held?: (part: Part) => void,
) {
  part.add(
    'cloth',
    tube(
      [
        [0, 0, 0],
        [0, -0.12, 0.1],
        [0, -0.2, 0.26],
      ],
      0.06,
      detail,
    ),
    { colour },
  );
  part.add('cloth', new SphereGeometry(0.075, 10, 8), { colour });
  part.add('gloss', new TorusGeometry(0.058, 0.022, 6, 12), { at: [0, -0.2, 0.26], colour: trim });
  part.add('gloss', new SphereGeometry(0.068, 12, 9), {
    at: [0, -0.215, 0.32],
    colour: MAKE.skin,
  });
  held?.(part);
}

function princess(part: Part, detail: Detail): void {
  gown(part, '#e86fa4', '#ffe2ee', detail);
  head(part, { hair: '#e8a93a' }, detail);
  part.add('gloss', new TorusGeometry(0.105, 0.03, 8, pick(detail, 20, 12, 7)), {
    at: [0, 0.79, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: '#ffe2ee',
  });
}

function knight(part: Part, detail: Detail): void {
  gown(part, '#3f78c4', '#f0e6c8', detail);
  part.add('gold', cutout(star(0.11, 0.048), 0.03, detail), { at: [0, 0.48, 0.18], colour: GOLD });
  head(part, { hair: '#7a4526', beard: true }, detail);
  part.add(
    'metal',
    new SphereGeometry(
      0.262,
      pick(detail, 24, 14, 8),
      pick(detail, 12, 7, 4),
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.47,
    ),
    { at: [0, 1.13, -0.03], colour: '#cfd6de' },
  );
  part.add('metal', new TorusGeometry(0.262, 0.026, 6, pick(detail, 26, 14, 8)), {
    at: [0, 1.155, -0.03],
    turn: [Math.PI / 2, 0, 0],
    colour: '#aeb7c2',
  });
  const plume = blend(
    0.04,
    limb([0, 1.4, 0.02], [0, 1.56, -0.1], 0.045, 0.07),
    limb([0, 1.56, -0.1], [0, 1.42, -0.32], 0.07, 0.03),
  );
  part.add(
    'cloth',
    sculpt(plume, [-0.12, 1.32, -0.4], [0.12, 1.7, 0.1], pick(detail, 0.04, 0.06, 0.12), () => RED),
  );
}

/** Everything of the dragon but its lower jaw and its wings. */
function dragon(part: Part, detail: Detail): void {
  const green = '#4aa84e';
  const body = blend(
    0.09,
    egg([0, 0.32, 0], [0.31, 0.42, 0.26]),
    limb([0, 0.55, 0], [0, 0.98, 0.02], 0.2, 0.16),
    egg([0, 1.1, 0.04], [0.21, 0.19, 0.2]),
    limb([0, 1.06, 0.12], [0, 1.03, 0.42], 0.15, 0.115),
    mirrored(ball([0.06, 1.13, 0.47], 0.05)),
    mirrored(ball([0.115, 1.27, 0.08], 0.075)),
  );
  part.add(
    'gloss',
    sculpt(
      body,
      [-0.42, 0, -0.34],
      [0.42, 1.42, 0.62],
      pick(detail, 0.044, 0.07, 0.14),
      (x, y, z) =>
        z > 0.1 && Math.abs(x) < 0.15 && y < 0.9
          ? Math.sin(y * 42) > -0.2
            ? '#f3e07a'
            : '#dcbf52'
          : y < 0.02
            ? '#2f7a38'
            : green,
    ),
  );
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.068, 14, 10), {
      at: [side * 0.115, 1.29, 0.125],
      size: [1, 1.1, 0.7],
      colour: '#fff7d8',
    });
    part.add('gloss', new ConeGeometry(0.045, 0.22, pick(detail, 10, 7, 5)), {
      at: [side * 0.12, 1.42, -0.06],
      turn: [-0.45, 0, -side * 0.25],
      colour: '#f3e07a',
    });
    if (detail === 2) continue;
    part.add('gloss', new SphereGeometry(0.032, 10, 7), {
      at: [side * 0.105, 1.29, 0.165],
      colour: MAKE.line,
    });
    part.add('gloss', new SphereGeometry(0.02, 8, 6), {
      at: [side * 0.055, 1.14, 0.515],
      colour: '#1f5226',
    });
    for (let tooth = 0; tooth < 4; tooth++)
      part.add('gloss', new ConeGeometry(0.02, 0.065, 6), {
        at: [side * (0.085 - tooth * 0.004), 0.945, 0.22 + tooth * 0.075],
        turn: [Math.PI, 0, 0],
        colour: '#ffffff',
      });
  }
  for (let spine = 0; spine < pick(detail, 8, 5, 3); spine++) {
    const share = spine / pick(detail, 7, 4, 2);
    part.add('gloss', new ConeGeometry(0.07, 0.17, 5), {
      at: [0, 0.25 + share * 1.02, -0.3 + 0.13 * share + 0.06 * Math.sin(share * 3)],
      turn: [-1.1 + share * 0.6, 0, 0],
      size: [0.5, 1, 1],
      colour: '#e2563c',
    });
  }
}

function dragonWing(part: Part, side: 1 | -1, detail: Detail): void {
  const wing = polygon([
    [0, 0.05],
    [side * 0.2, 0.4],
    [side * 0.62, 0.46],
    [side * 0.52, 0.22],
    [side * 0.56, 0.02],
    [side * 0.36, 0.06],
    [side * 0.3, -0.14],
    [side * 0.12, -0.04],
    [0, -0.12],
  ]);
  part.add('cloth', cutout(wing, 0.035, detail), { colour: '#e98a3c' });
  if (detail === 2) return;
  for (const [x, y] of [
    [0.62, 0.46],
    [0.55, 0.03],
    [0.3, -0.13],
  ] as const)
    bar(part, 'gloss', [side * 0.2, 0.36, 0.03], [side * x, y, 0.03], 0.018, '#2f7a38', 1);
}

function outside(detail: Detail): Part {
  const part = new Part();
  hallOutside(
    part,
    {
      wall: '#f6dfb6',
      trim: '#a8332f',
      paving: '#d8c3a0',
      cloth: '#a8232c',
      fence: ['#a8332f', '#ffd45a'],
    },
    detail,
  );
  // Broad stripes over the front, as on a puppet booth at the seaside.
  const wide = 0.62;
  for (let stripe = 0; stripe < 27; stripe += 1) {
    const x = (stripe - 13) * wide;
    const isDoor = HALL.doors.some((door) => Math.abs(x - door) < 1.2);
    if (Math.abs(x) > 8.2) continue;
    part.box(
      'cloth',
      [wide, isDoor ? 3.0 : 5.4, 0.04],
      {
        at: [x, isDoor ? 4.45 : 3.25, FRONT + 0.03],
        colour: stripe % 2 ? '#d8433c' : CREAM,
      },
      1.5,
    );
  }
  scallops(
    part,
    [0, 6.35, FRONT + 0.32],
    16.9,
    0.75,
    pick(detail, 26, 18, 10),
    [BLUE, '#ffd45a'],
    detail,
  );

  // The stage above the canopy: a proscenium with curtains, and two huge puppets looking out.
  const z = FRONT + 0.1;
  const stage = new Part();
  stage.box('matte', [5.4, 2.5, 0.1], { at: [0, 1.25, 0.02], colour: '#26356e' });
  if (detail < 2)
    for (let each = 0; each < 14; each++)
      stage.add('bulb', cutout(star(0.08, 0.035), 0.01, detail), {
        at: [-2.3 + ((each * 0.618) % 1) * 4.6, 1.2 + ((each * 0.7548) % 1) * 1.1, 0.09],
        colour: '#ffe9a8',
      });
  for (const side of [-1, 1] as const)
    curtain(stage, [side * 2.05, 0.05, 0.42], [1.4, 2.45], '#b3242e', detail, {
      folds: 6,
      depth: 0.09,
      tied: 0.45,
      towards: side,
    });
  scallops(stage, [0, 2.5, 0.55], 5.4, 0.5, pick(detail, 12, 9, 6), ['#b3242e'], detail);
  for (const side of [-1, 1])
    stage.add('gold', rounded([0.32, 2.9, 0.7], 0.08, detail), {
      at: [side * 2.8, 1.35, 0.3],
      colour: GOLD,
    });
  stage.add('gold', rounded([6.2, 0.3, 0.9], 0.08, detail), { at: [0, -0.05, 0.4], colour: GOLD });
  stage.add('gold', rounded([6.2, 0.34, 0.8], 0.08, detail), { at: [0, 2.72, 0.35], colour: GOLD });
  // Two of the cast, twice their size, wave to the people outside.
  const cast = (detail === 0 ? 1 : 2) as Detail;
  const [royal, beast] = [new Part(), new Part()];
  princess(royal, cast);
  dragon(beast, cast);
  for (const side of [-1, 1] as const) {
    const arm = new Part();
    sleeve(arm, '#e86fa4', '#ffe2ee', cast);
    royal.join(arm, { at: [side * 0.19, 0.62, 0.02], turn: [side > 0 ? -1.9 : -0.2, 0, 0] });
    dragonWing(beast, side, cast);
  }
  stage.join(royal, { at: [-0.75, 0.05, 0.5], size: 1.5, turn: [0, 0.3, 0.06] });
  stage.join(beast, { at: [0.85, 0.05, 0.5], size: 1.45, turn: [0, -0.35, 0] });
  part.join(stage, { at: [0, 3.95, z] });

  // A gable in gold and blue, with the name across it.
  gable(part, [0, 6.75, z + 0.05], 9.4, 2.0, 'gold', GOLD);
  gable(part, [0, 6.8, z + 0.13], 8.5, 1.72, 'gloss', BLUE);
  part.add('gold', cutout(star(0.42, 0.18), 0.1, detail), {
    at: [0, 7.75, z + 0.25],
    colour: '#ffd45a',
  });
  board(
    part,
    [0, 6.95, z + 0.9],
    [9.6, 1.0],
    '#7d1f2a',
    detail,
    lettering(
      'PUPPET THEATRE',
      { high: 0.66, stroke: 0.18, deep: 0.09, colour: '#ffd45a', material: 'gloss' },
      detail,
    ),
  );
  if (detail < 2)
    for (let lamp = 0; lamp < 17; lamp++)
      for (const y of [6.42, 7.48]) bulb(part, [-4.7 + lamp * 0.5875, y, z + 0.97], 0.06, detail);
  for (const side of [-1, 1]) {
    // Towers with cones, from the castle in the story.
    for (const [x, back, radius, high, peak] of [
      [side * 7.5, 4.4, 0.95, 7.6, 1.75],
      [side * 7.4, -7.4, 0.9, 7.0, 1.6],
    ] as const) {
      part.add(
        'matte',
        new CylinderGeometry(radius, radius, high - 5.9, pick(detail, 20, 12, 7), 1, true),
        {
          at: [x, (high + 5.9) / 2, back],
          colour: CREAM,
        },
      );
      part.add('cloth', new ConeGeometry(radius * 1.25, peak, pick(detail, 20, 12, 7), 1), {
        at: [x, high + peak / 2, back],
        colour: side * back > 0 ? BLUE : RED,
      });
      part.add('gold', new SphereGeometry(0.13, 14, 10), {
        at: [x, high + peak + 0.05, back],
        colour: GOLD,
      });
      if (detail < 2)
        for (const offset of [-0.4, 0.4])
          part.add(
            'bulb',
            cutout(
              smooth([
                [-0.14, 0],
                [-0.14, 0.4],
                [0, 0.56],
                [0.14, 0.4],
                [0.14, 0],
              ]),
              0.04,
              detail,
              4,
            ),
            {
              at: [x + Math.sin(offset) * radius, high - 1.0, back + Math.cos(offset) * radius],
              turn: [0, offset, 0],
              colour: '#ffd98a',
            },
          );
    }
    flag(part, [side * 4.75, 6.6, 4.6], 2.0, side < 0 ? RED : BLUE, detail);
  }
  // A pitched roof behind the front.
  for (const side of [-1, 1])
    part.add(
      'gloss',
      sheet(
        pick(detail, 12, 6, 2),
        pick(detail, 6, 3, 1),
        (u, v): Point => [side * v * 8.6, 8.3 - v * 1.95 + 0.05 * Math.sin(v * 20), -8.8 + u * 14],
        side < 0,
      ),
      { colour: '#a8433c', vary: 0.05 },
    );
  gable(part, [0, 6.35, -8.75], 17.2, 1.95, 'matte', '#f6dfb6', Math.PI);
  gable(part, [0, 6.35, 5.15], 17.2, 1.95, 'matte', '#f6dfb6');

  canopy(part, { y: 3.55, wide: 6.6, deep: 1.5, colour: '#a8232c', trim: GOLD }, detail);
  ticketBooth(part, detail);
  // Boxes and balls out of a toy box, at each side.
  for (const [x, y, zAt, size, colour, turn] of [
    [-7.6, 0.08, 7.1, 0.9, BLUE, 0.3],
    [-7.0, 0.08, 6.4, 0.7, RED, -0.2],
    [-7.45, 0.98, 7.0, 0.6, '#ffd45a', 0.7],
    [7.5, 0.08, 6.9, 0.95, '#4f9d58', -0.3],
    [7.55, 1.03, 6.85, 0.62, '#8a4fb0', 0.4],
  ] as const) {
    const block = new Part();
    block.add('gloss', rounded([1, 1, 1], 0.08, detail), { at: [0, 0.5, 0], colour });
    for (let side = 0; side < 4; side++)
      block.add('gloss', cutout(star(0.3, 0.13), 0.02, detail), {
        at: [Math.sin((side * Math.PI) / 2) * 0.5, 0.5, Math.cos((side * Math.PI) / 2) * 0.5],
        turn: [0, (side * Math.PI) / 2, 0],
        colour: CREAM,
      });
    part.join(block, { at: [x, y, zAt], size, turn: [0, turn, 0] });
  }
  return part;
}

/** A little striped booth between the doors, where tickets are sold. */
function ticketBooth(part: Part, detail: Detail): void {
  const z = 6.35;
  for (let stave = 0; stave < 12; stave++) {
    const angle = (stave / 12) * Math.PI * 2;
    part.box('gloss', [0.42, 1.0, 0.06], {
      at: [Math.sin(angle) * 0.75, 0.58, z + Math.cos(angle) * 0.75],
      turn: [0, angle, 0],
      colour: stave % 2 ? RED : CREAM,
    });
  }
  part.add('gloss', new CylinderGeometry(0.9, 0.9, 0.08, pick(detail, 26, 14, 8)), {
    at: [0, 1.1, z],
    colour: '#8a5a2c',
  });
  for (let post = 0; post < 6; post++) {
    const angle = ((post + 0.5) / 6) * Math.PI * 2;
    bar(
      part,
      'gold',
      [Math.sin(angle) * 0.75, 1.1, z + Math.cos(angle) * 0.75],
      [Math.sin(angle) * 0.75, 2.3, z + Math.cos(angle) * 0.75],
      0.035,
      GOLD,
      detail,
    );
  }
  part.add('bulb', new CylinderGeometry(0.62, 0.62, 1.15, pick(detail, 18, 10, 6)), {
    at: [0, 1.72, z],
    colour: '#ffe2a0',
  });
  part.add(
    'cloth',
    lathe(
      [
        [1.02, 0],
        [0.9, 0.12],
        [0.45, 0.4],
        [0.12, 0.72],
        [0, 0.78],
      ],
      pick(detail, 26, 14, 8),
    ),
    {
      at: [0, 2.3, z],
      colour: (x, y, pz) =>
        Math.floor(((Math.atan2(x, pz - z) + Math.PI) / (Math.PI * 2)) * 12) % 2 && y > 0
          ? RED
          : CREAM,
    },
  );
  part.add('gold', new SphereGeometry(0.1, 12, 9), { at: [0, 3.12, z], colour: GOLD });
  board(
    part,
    [0, 0.65, z + 0.82],
    [1.1, 0.34],
    BLUE,
    detail,
    detail === 2
      ? undefined
      : lettering(
          'TICKETS',
          { high: 0.2, stroke: 0.18, deep: 0.03, colour: CREAM, material: 'gloss' },
          1,
        ),
  );
  ropes(
    part,
    [
      [-3.0, 0.08, 6.0],
      [-3.0, 0.08, 7.4],
      [-3.0, 0.08, 8.6],
    ],
    RED,
    detail,
  );
  ropes(
    part,
    [
      [3.0, 0.08, 6.0],
      [3.0, 0.08, 7.4],
      [3.0, 0.08, 8.6],
    ],
    RED,
    detail,
  );
}

function build(detail: Detail): Parts {
  const make = (paint: (part: Part) => void): Part => {
    const part = new Part();
    paint(part);
    return part;
  };
  const centre: Point = [0, 1.32, -5.5];
  const drapeOf = (side: 1 | -1) =>
    lit(
      make((part) => {
        curtain(part, [0, 0.1, 0], [3.3, 3.5], '#b3242e', detail, { folds: 13, depth: 0.07 });
        moulding(part, [-1.65, 0.1], [1.65, 0.1], 0.24, [0.12, 0.03], GOLD, 'gold');
      }),
      [side * 1.62, 1.3, -5],
    );
  return {
    static: outside(detail),
    inside: inside(detail),
    'inside-curtain-left': drapeOf(-1),
    'inside-curtain-right': drapeOf(1),
    'inside-princess': lit(
      make((part) => princess(part, detail)),
      centre,
    ),
    'inside-princess-arm': lit(
      make((part) => sleeve(part, '#e86fa4', '#ffe2ee', detail)),
      [0, 1.9, -5.5],
    ),
    'inside-knight': lit(
      make((part) => knight(part, detail)),
      centre,
    ),
    'inside-knight-arm': lit(
      make((part) =>
        sleeve(part, '#3f78c4', '#f0e6c8', detail, (held) => {
          // He has a spoon in each hand, because nobody would lend him a sword.
          bar(held, 'wood', [0, -0.3, 0.34], [0, 0.12, 0.4], 0.018, '#b98a52', detail);
          held.add('wood', new SphereGeometry(0.06, 12, 9), {
            at: [0, 0.17, 0.41],
            size: [1, 1.4, 0.5],
            colour: '#b98a52',
          });
        }),
      ),
      [0, 1.9, -5.3],
    ),
    'inside-dragon': lit(
      make((part) => dragon(part, detail)),
      [1.4, 1.32, -6.2],
    ),
    'inside-dragon-jaw': lit(
      make((part) => {
        const form = limb([0, -0.02, 0.02], [0, -0.01, 0.27], 0.115, 0.085);
        part.add(
          'gloss',
          sculpt(
            form,
            [-0.2, -0.17, -0.14],
            [0.2, 0.02, 0.4],
            pick(detail, 0.04, 0.065, 0.12),
            (_x, y) => (y > -0.01 ? '#d8434c' : '#4aa84e'),
          ),
        );
        part.add('gloss', rounded([0.09, 0.03, 0.3], 0.012, detail), {
          at: [0, 0.03, 0.16],
          colour: '#e8606a',
        });
      }),
      [1.4, 2.2, -6],
    ),
    'inside-dragon-wing-left': lit(
      make((part) => dragonWing(part, -1, detail)),
      [1.2, 1.9, -6.3],
    ),
    'inside-dragon-wing-right': lit(
      make((part) => dragonWing(part, 1, detail)),
      [1.6, 1.9, -6.3],
    ),
    'inside-crown': lit(
      make((part) => {
        part.add(
          'gold',
          new CylinderGeometry(0.15, 0.135, 0.09, pick(detail, 20, 12, 7), 1, true),
          {
            at: [0, 0.045, 0],
            colour: GOLD,
          },
        );
        for (let point = 0; point < 6; point++) {
          const angle = (point / 6) * Math.PI * 2;
          const [x, z] = [Math.sin(angle) * 0.148, Math.cos(angle) * 0.148];
          part.add('gold', new ConeGeometry(0.05, 0.14, 5), { at: [x, 0.14, z], colour: GOLD });
          part.add('gloss', new SphereGeometry(0.026, 8, 6), {
            at: [x, 0.22, z],
            colour: point % 2 ? '#e0304a' : '#3c7be0',
          });
        }
      }),
      [0, 2.6, -5.5],
    ),
    'inside-sun': make((part) => {
      part.add('glow', new CylinderGeometry(0.42, 0.42, 0.05, pick(detail, 28, 16, 9)), {
        turn: [Math.PI / 2, 0, 0],
        colour: '#ffd23c',
      });
      part.add('glow', cutout(star(0.72, 0.46, 12), 0.03, detail), {
        at: [0, 0, -0.03],
        colour: '#ff9f2c',
      });
      for (const side of [-1, 1])
        part.box('matte', [0.05, 0.09, 0.02], { at: [side * 0.13, 0.08, 0.03], colour: '#7a4a10' });
      part.add(
        'matte',
        tube(
          [
            [-0.15, -0.08, 0.03],
            [0, -0.17, 0.03],
            [0.15, -0.08, 0.03],
          ],
          0.018,
          detail,
        ),
        { colour: '#7a4a10' },
      );
    }),
    'inside-moon': make((part) => {
      part.add(
        'glow',
        cutout(
          smooth([
            [0.1, 0.46],
            [-0.24, 0.36],
            [-0.4, 0],
            [-0.24, -0.36],
            [0.1, -0.46],
            [-0.08, -0.2],
            [-0.12, 0.0],
            [-0.08, 0.2],
          ]),
          0.04,
          detail,
          6,
        ),
        { colour: '#e4ecff' },
      );
      part.add('glow', cutout(star(0.13, 0.055), 0.02, detail), {
        at: [0.2, 0.1, 0],
        colour: '#fff3b8',
      });
    }),
    'inside-cloud': lit(
      make((part) => {
        for (const [x, y, radius] of [
          [-0.42, 0, 0.2],
          [-0.14, 0.09, 0.28],
          [0.2, 0.05, 0.25],
          [0.45, -0.02, 0.17],
        ] as const)
          part.add('matte', new CylinderGeometry(radius, radius, 0.05, pick(detail, 20, 12, 7)), {
            at: [x, y, 0],
            turn: [Math.PI / 2, 0, 0],
            colour: '#ffffff',
          });
        bar(part, 'cloth', [0, 0.2, 0], [0, 1.9, 0], 0.008, '#e8e0d0', 2);
      }),
      [0, 4, -7.6],
    ),
    'inside-bird': lit(
      make((part) => {
        // It flies towards +Z, on a stick held from below.
        const form = blend(
          0.03,
          egg([0, 0, 0], [0.07, 0.07, 0.14]),
          ball([0, 0.05, 0.13], 0.06),
          limb([0, 0, -0.1], [0, 0.03, -0.24], 0.035, 0.02),
        );
        part.add(
          'gloss',
          sculpt(
            form,
            [-0.12, -0.12, -0.28],
            [0.12, 0.16, 0.22],
            pick(detail, 0.03, 0.05, 0.08),
            () => '#3c8fe0',
          ),
        );
        part.add('gloss', new ConeGeometry(0.02, 0.07, 6), {
          at: [0, 0.045, 0.21],
          turn: [Math.PI / 2, 0, 0],
          colour: '#f2a02c',
        });
        for (const side of [-1, 1])
          part.add('cloth', rounded([0.26, 0.015, 0.14], 0.005, detail), {
            at: [side * 0.16, 0.08, -0.02],
            turn: [0, 0, side * 0.45],
            colour: '#6fb7f0',
          });
      }),
      [0, 3.4, -7],
    ),
  };
}

export default { build, shading: 0.55 } satisfies ModelSource;
