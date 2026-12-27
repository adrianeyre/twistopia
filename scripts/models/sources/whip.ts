import { ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { soft } from '../kit/buildings.ts';
import { PAINT, bar, barrel, lathe, planks, sheet, tube } from '../kit/fairground.ts';
import { TURN, booth, plot, put, round, shadedApart, stairs, star } from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { lettering } from '../kit/round.ts';
import { boulder } from '../kit/scenery.ts';
import { blend, egg, sculpt } from '../kit/sculpt.ts';
import { bench, puffs } from '../kit/spinners.ts';

/** As in the Ride's definition: the boards, and the oval that the baths run round. */
const FLOOR = 0.3;
const OVAL = { radius: 2.7, straight: 5 };

const TIMBER = '#b9824d';
const DARK = '#5f3d22';
const LEATHER = '#7a3f1f';
const SAND = '#dcb67c';

/** A place on an oval that keeps the same distance from the line down the middle. */
function onOval(share: number, radius: number, y: number): Point {
  const half = OVAL.straight / 2;
  const bend = Math.PI * radius;
  const whole = 2 * (OVAL.straight + bend);
  const metres = (((share % 1) + 1) % 1) * whole;
  const isBack = metres >= whole / 2;
  const along = metres % (whole / 2);
  const side = isBack ? -1 : 1;
  if (along < OVAL.straight) return [side * (half - along), y, side * radius];
  const angle = (along - OVAL.straight) / radius;
  return [side * (-half - Math.sin(angle) * radius), y, side * Math.cos(angle) * radius];
}

/** A flat band that follows the oval. */
function band(
  part: Part,
  material: 'wood' | 'metal' | 'matte' | 'gloss',
  [inner, outer]: readonly [number, number],
  y: number,
  colour: string,
  detail: Detail,
  steps = pick(detail, 96, 48, 24),
): void {
  // Both edges use the bend of the inner one, so that the joints stay square.
  part.add(
    material,
    sheet(
      steps,
      1,
      (u, v) => {
        const [x, , z] = onOval(u, inner, y);
        const cut = Math.max(-OVAL.straight / 2, Math.min(OVAL.straight / 2, x));
        const grow = (v === 0 ? outer : inner) / inner;
        return [cut + (x - cut) * grow, y, z * grow];
      },
      true,
    ),
    { colour },
  );
}

/** A tall cactus with arms. */
function cactus(
  part: Part,
  at: Point,
  high: number,
  detail: Detail,
  flower: string = PAINT.pink,
): void {
  const own = new Part();
  const sides = pick(detail, 20, 12, 6);
  const limb = (path: readonly Point[], thick: number) => {
    own.add(
      'leaf',
      sweep({
        path,
        rows: pick(detail, 16, 8, 4),
        sides,
        radius: (along, side) =>
          thick *
          (side % 2 ? 1 : 0.86) *
          Math.sqrt(Math.max(0.02, 1 - Math.max(0, along - 0.86) ** 2 * 50)),
      }),
      { colour: '#4f8a4a' },
    );
  };
  limb(
    [
      [0, 0, 0],
      [0, high * 0.5, 0],
      [0, high, 0],
    ],
    0.24,
  );
  limb(
    [
      [0.1, high * 0.4, 0],
      [0.55, high * 0.42, 0],
      [0.62, high * 0.6, 0],
      [0.6, high * 0.8, 0],
    ],
    0.15,
  );
  limb(
    [
      [-0.1, high * 0.55, 0],
      [-0.48, high * 0.57, 0],
      [-0.54, high * 0.72, 0],
      [-0.52, high * 0.88, 0],
    ],
    0.13,
  );
  for (const [x, y] of [
    [0, high],
    [0.6, high * 0.8],
    [-0.52, high * 0.88],
  ] as const) {
    if (detail === 2) continue;
    own.add('gloss', new ConeGeometry(0.12, 0.14, 8), {
      at: [x, y + 0.03, 0],
      turn: [Math.PI, 0, 0],
      colour: flower,
    });
  }
  part.join(own, { at, turn: [0, at[0] * 1.3 + at[2], 0] });
}

/** The front of a shop from the old town, with a boardwalk. It faces +Z. */
function shop(
  {
    wide,
    high,
    wall,
    trim,
    name,
  }: { wide: number; high: number; wall: string; trim: string; name: string },
  detail: Detail,
): Part {
  const part = new Part();
  const boards = pick(detail, Math.round(high / 0.17), 5, 1);
  for (let index = 0; index < boards; index++) {
    part.box(
      'wood',
      [wide, high / boards - (detail === 0 ? 0.012 : 0), 0.9],
      {
        at: [0, ((index + 0.5) / boards) * high, 0],
        colour: wall,
        vary: 0.08,
      },
      2,
    );
  }
  part.add('gloss', soft([wide + 0.12, 0.12, 1.02], 0.03, detail), {
    at: [0, high, 0],
    colour: trim,
  });
  part.add('gloss', soft([wide * 0.6, 0.3, 0.86], 0.03, detail), {
    at: [0, high + 0.2, 0],
    colour: wall,
  });
  part.add('gloss', soft([wide * 0.64, 0.08, 0.98], 0.03, detail), {
    at: [0, high + 0.38, 0],
    colour: trim,
  });
  // The same front on both sides, because the baths go all the way round.
  for (const face of [0, Math.PI]) {
    const front = new Part();
    front.add('wood', soft([0.5, 0.95, 0.04], 0.015, detail), { at: [0, 0.5, 0.46], colour: DARK });
    front.add('gloss', soft([wide - 0.16, 0.34, 0.06], 0.02, detail), {
      at: [0, high - 0.3, 0.47],
      colour: trim,
    });
    lettering(
      front,
      name,
      {
        at: [0, high - 0.3, 0.51],
        height: 0.2,
        material: 'gloss',
        colour: name === 'BATHS' ? DARK : '#fff1cf',
      },
      detail,
    );
    for (const side of [-1, 1]) {
      const x = side * (wide * 0.33);
      front.add('bulb', soft([0.32, 0.42, 0.04], 0.01, detail), {
        at: [x, 0.72, 0.455],
        colour: '#ffd98f',
      });
      if (detail === 2) continue;
      front.box('gloss', [0.03, 0.44, 0.05], { at: [x, 0.72, 0.47], colour: trim }, 9);
      front.box('gloss', [0.34, 0.03, 0.05], { at: [x, 0.72, 0.47], colour: trim }, 9);
      front.add('gloss', soft([0.42, 0.05, 0.1], 0.015, detail), {
        at: [x, 0.49, 0.48],
        colour: trim,
      });
      bar(
        front,
        'wood',
        [side * (wide / 2 - 0.08), 0, 0.66],
        [side * (wide / 2 - 0.08), high - 0.56, 0.66],
        0.035,
        DARK,
        1,
      );
    }
    front.add('wood', soft([wide, 0.05, 0.36], 0.015, detail), {
      at: [0, high - 0.53, 0.6],
      turn: [0.18, 0, 0],
      colour: trim,
    });
    part.join(front, { turn: [0, face, 0] });
  }
  return part;
}

/** A water tower with an enormous whip wound round it, which cracks at the top. */
function tower(part: Part, detail: Detail): void {
  const sides = pick(detail, 26, 14, 8);
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      bar(
        part,
        'wood',
        [x * 0.62, FLOOR, z * 0.62],
        [x * 0.42, 3.4, z * 0.42],
        0.075,
        DARK,
        detail,
      );
    }
  }
  for (const y of [1.3, 2.4]) {
    const half = 0.66 - y * 0.06;
    for (const [from, to] of [
      [
        [-half, y, -half],
        [half, y, -half],
      ],
      [
        [half, y, -half],
        [half, y, half],
      ],
      [
        [half, y, half],
        [-half, y, half],
      ],
      [
        [-half, y, half],
        [-half, y, -half],
      ],
    ] as [Point, Point][]) {
      bar(part, 'wood', from, to, 0.045, DARK, detail);
      if (detail < 2) bar(part, 'metal', from, [to[0], to[1] + 1, to[2]], 0.018, PAINT.iron, 2);
    }
  }
  part.add('wood', new CylinderGeometry(0.98, 0.98, 0.12, sides), {
    at: [0, 3.45, 0],
    colour: DARK,
  });
  const staves = pick(detail, 20, 14, 8);
  for (let stave = 0; stave < staves; stave++) {
    const angle = (stave / staves) * TURN;
    part.box(
      'wood',
      [(TURN * 0.8) / staves + 0.01, 1.5, 0.08],
      {
        at: round(angle, 0.79, 4.26),
        turn: [0, angle, 0],
        colour: TIMBER,
        vary: 0.14,
      },
      2,
    );
  }
  for (const y of [3.7, 4.8]) {
    part.add('metal', new TorusGeometry(0.84, 0.03, 6, sides), {
      at: [0, y, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: PAINT.iron,
    });
  }
  part.add('gloss', new ConeGeometry(1.12, 0.75, sides), { at: [0, 5.38, 0], colour: '#a63a2a' });
  part.add('gold', new SphereGeometry(0.1, 12, 8), { at: [0, 5.82, 0], colour: PAINT.gold });
  // The whip: a braided handle that stands beside the tower, then coils, then the lash.
  const coil: Point[] = [];
  const steps = 40;
  for (let index = 0; index <= steps; index++) {
    const share = index / steps;
    const radius = share < 0.72 ? 1.02 + 0.08 * Math.sin(share * 40) : 1.08 - (share - 0.72) * 1.2;
    const [x, , z] = round(share * TURN * 3.6, radius, 0);
    coil.push([x, 1.5 + share * 3.95 + (share > 0.72 ? (share - 0.72) ** 2 * 6 : 0), z]);
  }
  const last = coil.at(-1) as Point;
  coil.push(
    [last[0] + 0.3, last[1] + 0.5, last[2] + 0.35],
    [0.95, 6.75, 0.25],
    [0.3, 7.15, -0.2],
    [0.75, 7.45, -0.1],
  );
  part.add(
    'gloss',
    sweep({
      path: coil,
      rows: pick(detail, 260, 110, 44),
      sides: pick(detail, 10, 7, 4),
      twist: 14,
      radius: (along, side) => (0.13 - along * 0.095) * (side % 2 ? 1 : 0.8),
    }),
    { colour: LEATHER },
  );
  const [cx, cy, cz] = coil[0] as Point;
  part.add(
    'gloss',
    tube(
      [
        [cx - 0.35, FLOOR + 0.1, cz + 0.12],
        [cx - 0.2, 0.9, cz + 0.1],
        [cx, cy, cz],
      ],
      0.15,
      detail,
    ),
    {
      colour: '#c23b2e',
    },
  );
  part.add('gold', new SphereGeometry(0.22, sides, pick(detail, 12, 8, 5)), {
    at: [cx - 0.35, FLOOR + 0.16, cz + 0.12],
    colour: PAINT.gold,
  });
  // The crack.
  for (const [outer, inner, thick, colour, material] of [
    [0.62, 0.26, 0.05, '#ffcf4a', 'bulb'],
    [0.42, 0.17, 0.12, '#fff3d0', 'gloss'],
  ] as const) {
    part.add(material, star(9, outer, inner, thick), {
      at: [0.75, 7.12, -0.1 - thick / 2],
      colour,
    });
  }
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 5, depth: 4, doors: [-3, 3], paving: SAND, edge: '#b98a58', paths: 0.9 },
    detail,
  );
  const outer = 4.15;
  const steps = pick(detail, 96, 48, 24);
  // The edge of the boardwalk, and its boards.
  part.add(
    'wood',
    sheet(steps, 1, (u, v) => onOval(u, outer, 0.05 + v * (FLOOR - 0.05)), true),
    { colour: DARK },
  );
  band(part, 'wood', [2.95, outer], FLOOR, TIMBER, detail);
  band(part, 'wood', [1.6, 2.45], FLOOR, TIMBER, detail);
  band(part, 'metal', [2.45, 2.95], FLOOR - 0.02, '#4c4f55', detail);
  if (detail < 2) {
    // The joints between the boards, and the rails of the slot that the cable runs in.
    const joints = pick(detail, 84, 42, 0);
    for (let index = 0; index < joints; index++) {
      const [a, b] = [onOval(index / joints, 2.95, FLOOR), onOval(index / joints, 2.95, FLOOR)];
      const cut = Math.max(-2.5, Math.min(2.5, a[0]));
      const grow = outer / 2.95;
      const to: Point = [cut + (b[0] - cut) * grow, FLOOR, b[2] * grow];
      bar(part, 'wood', [a[0], FLOOR - 0.008, a[2]], [to[0], FLOOR - 0.008, to[2]], 0.014, DARK, 2);
    }
    for (const radius of [2.45, 2.95, outer]) {
      part.add(
        radius === outer ? 'gold' : 'metal',
        tube(
          Array.from({ length: 60 }, (_, index) => onOval(index / 60, radius, FLOOR)),
          0.03,
          2,
          true,
        ),
        { colour: radius === outer ? PAINT.brass : PAINT.steel },
      );
    }
    for (let index = 0; index < pick(detail, 72, 36, 0); index++) {
      part.add('bulb', new SphereGeometry(0.04, 7, 5), {
        at: onOval(index / pick(detail, 72, 36, 0), outer + 0.03, 0.18),
        colour: PAINT.bulb,
      });
    }
  }
  for (const x of [-3, 3]) {
    stairs(part, { x, front: 4.95, back: 4.1, top: FLOOR, width: 1.6 }, PAINT.oak, detail);
  }
  // The town in the middle.
  part.add(
    'matte',
    sheet(
      pick(detail, 48, 24, 12),
      1,
      (u, v) => {
        const [x, , z] = onOval(u, 1.62, 0);
        return v === 0 ? [x, FLOOR + 0.02, z] : [x * 0.4, FLOOR + 0.04, 0];
      },
      true,
    ),
    { colour: SAND },
  );
  tower(part, detail);
  put(
    part,
    shop({ wide: 1.75, high: 2.1, wall: '#c9803f', trim: '#2f6f6a', name: 'SALOON' }, detail),
    [2.1, FLOOR + 0.02, 0],
  );
  put(
    part,
    shop({ wide: 1.6, high: 1.85, wall: '#a94a3a', trim: '#e8c06a', name: 'BATHS' }, detail),
    [-2.1, FLOOR + 0.02, 0],
  );
  cactus(part, [3.5, FLOOR, 0.25], 1.5, detail);
  cactus(part, [-3.45, FLOOR, -0.2], 1.3, detail, PAINT.yellow);

  cactus(part, [-6.6, 0.05, -5.0], 2.5, detail);
  cactus(part, [6.7, 0.05, 4.9], 1.7, detail, PAINT.yellow);
  cactus(part, [5.7, 0.05, -5.2], 1.4, detail);
  boulder(part, [-5.7, 0, -5.2], [0.55, 0.4, 0.42], '#c08456', detail);
  boulder(part, [6.6, 0, -4.9], [0.7, 0.6, 0.55], '#b5764a', detail);
  boulder(part, [6.1, 0, 5.2], [0.4, 0.28, 0.32], '#c08456', detail);
  barrel(part, [-6.75, 0.08, 3.6], 0.8, detail);
  barrel(part, [6.8, 0.08, 3.5], 0.7, detail);
  put(
    part,
    booth({ wall: '#2f6f6a', roof: '#a63a2a', trim: '#f1d9a4' }, detail),
    [-6.45, 0.02, 4.75],
    0.7,
    0.68,
  );
  // A wagon wheel leans on the back fence.
  if (detail < 2) {
    const wheel = new Part();
    wheel.add('wood', new TorusGeometry(0.62, 0.07, 8, 28), { colour: DARK });
    wheel.add('wood', new CylinderGeometry(0.13, 0.13, 0.2, 12), {
      turn: [Math.PI / 2, 0, 0],
      colour: DARK,
    });
    for (let spoke = 0; spoke < 5; spoke++) {
      wheel.box(
        'wood',
        [1.2, 0.06, 0.06],
        { turn: [0, 0, (spoke / 5) * Math.PI], colour: TIMBER },
        9,
      );
    }
    part.join(wheel, { at: [2.2, 0.72, -5.2], turn: [-0.24, 0, 0] });
  }
  planks(part, [0, 0.12, -5.0], [1.7, 0.42], TIMBER, detail);
  return part;
}

interface Tin {
  readonly outside: string;
  readonly inside: string;
  readonly pad: string;
  readonly material: 'metal' | 'gloss' | 'gold';
}

/** A slipper bath on a low truck, full of bubbles. It faces -Z. */
function bath({ outside, inside, pad, material }: Tin, detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 48, 24, 12);
  const rim = (angle: number) => 0.72 + 0.44 * Math.max(0, Math.cos(angle)) ** 1.6;
  const wall = (inset: number, flip: boolean) =>
    sheet(
      sides,
      pick(detail, 8, 5, 3),
      (u, v) => {
        const angle = u * TURN;
        const y = 0.14 + inset + (rim(angle) - 0.14 - inset) * v;
        const swell = 0.8 + 0.2 * Math.sin(Math.min(1, v * 1.15) * Math.PI * 0.5) - inset;
        return [
          Math.sin(angle) * 0.72 * swell,
          y,
          Math.cos(angle) * (0.92 + 0.08 * v * Math.max(0, Math.cos(angle))) * swell,
        ];
      },
      flip,
    );
  part.add(material, wall(0, false), { colour: outside });
  part.add('gloss', wall(0.045, true), { colour: inside });
  part.add('gloss', new CylinderGeometry(0.66, 0.6, 0.05, sides), {
    at: [0, 0.2, 0],
    size: [0.9, 1, 1.18],
    colour: inside,
  });
  const seat = bench({ width: 1.04, pad, shell: inside, back: 0.66, bar: false }, detail);
  put(part, seat, [0, 0.55, 0.12]);
  part.add('gloss', soft([1.0, 0.3, 0.4], 0.04, detail), { at: [0, 0.32, 0.24], colour: inside });
  // The truck, and the plate over the cable.
  part.add('metal', soft([0.9, 0.1, 1.3], 0.03, detail), { at: [0, 0.12, 0], colour: PAINT.iron });
  for (const x of [-0.42, 0.42]) {
    for (const z of [-0.5, 0.5]) {
      part.add('metal', new CylinderGeometry(0.11, 0.11, 0.07, pick(detail, 14, 8, 5)), {
        at: [x, 0.07, z],
        turn: [0, 0, Math.PI / 2],
        colour: PAINT.steel,
      });
    }
  }
  puffs(
    part,
    [0, 0.72, -0.72],
    [
      [-0.34, 0, 0.1, 0.14],
      [-0.12, 0.02, 0.02, 0.17],
      [0.14, 0.01, 0.03, 0.15],
      [0.36, 0, 0.12, 0.13],
      [0.02, 0.12, -0.02, 0.11],
      [-0.24, 0.1, 0.02, 0.09],
      [0.26, 0.1, 0.04, 0.08],
      [-0.52, -0.02, 0.32, 0.1],
      [0.53, -0.02, 0.34, 0.1],
    ],
    '#fbfdff',
    detail,
    'gloss',
  );
  if (detail === 2) return part;
  const lip = Array.from({ length: 33 }, (_, index): Point => {
    const angle = (index / 32) * TURN;
    return [
      Math.sin(angle) * 0.72,
      rim(angle),
      Math.cos(angle) * (0.92 + 0.08 * Math.max(0, Math.cos(angle))),
    ];
  });
  part.add(material, tube(lip, 0.045, detail === 0 ? 1 : 2), { colour: outside });
  part.add(
    'metal',
    tube(
      [
        [-0.68, 0.72, 0.1],
        [-0.6, 0.84, -0.16],
        [0, 0.86, -0.24],
        [0.6, 0.84, -0.16],
        [0.68, 0.72, 0.1],
      ],
      0.024,
      detail,
    ),
    { colour: PAINT.steel },
  );
  // A tap on the front, and a duck that has the best view.
  part.add(
    'gold',
    tube(
      [
        [0.3, 0.7, -0.86],
        [0.3, 0.98, -0.88],
        [0.3, 1.0, -0.72],
        [0.3, 0.9, -0.68],
      ],
      0.03,
      detail,
    ),
    {
      colour: PAINT.brass,
    },
  );
  const duck = blend(
    0.03,
    egg([0, 0.08, 0.02], [0.1, 0.08, 0.14]),
    egg([0, 0.2, -0.06], [0.07, 0.07, 0.075]),
    egg([0, 0.12, 0.15], [0.04, 0.04, 0.06]),
  );
  part.add(
    'gloss',
    sculpt(
      duck,
      [-0.14, -0.02, -0.16],
      [0.14, 0.3, 0.24],
      pick(detail, 0.022, 0.04, 0.08),
      () => '#ffd02e',
    ),
    {
      at: [-0.12, 0.88, -0.76],
    },
  );
  part.add('gloss', new ConeGeometry(0.035, 0.08, 8), {
    at: [-0.12, 1.07, -0.91],
    turn: [-Math.PI / 2, 0, 0],
    size: [1.3, 1, 0.6],
    colour: '#f07a2c',
  });
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.012, 6, 4), {
      at: [-0.12 + side * 0.045, 1.11, -0.87],
      colour: '#1c1a22',
    });
  }
  // A number on each side, on a small star.
  for (const side of [-1, 1]) {
    part.add('gold', star(5, 0.16, 0.07, 0.03), {
      at: [side * 0.695, 0.48, 0],
      turn: [0, (side * Math.PI) / 2, 0],
      colour: PAINT.gold,
    });
  }
  part.add(
    'metal',
    lathe(
      [
        [0.16, -0.04],
        [0.2, 0.02],
        [0.12, 0.08],
      ],
      14,
    ),
    { colour: PAINT.iron },
  );
  return part;
}

const TINS: readonly Tin[] = [
  { outside: '#c77b45', inside: '#f6ead2', pad: '#2f6f6a', material: 'gold' },
  { outside: '#aab4ba', inside: '#e4eaec', pad: '#b03a2e', material: 'metal' },
  { outside: '#b03a2e', inside: '#fbf3e2', pad: '#e0a93a', material: 'gloss' },
  { outside: '#3f7f9a', inside: '#fbf3e2', pad: '#a8522a', material: 'gloss' },
];

export default shadedApart((detail) => ({
  static: base(detail),
  // They go round with their noses first.
  ...Object.fromEntries(
    TINS.map((tin, index) => [
      `bath-${index}`,
      put(new Part(), bath(tin, detail), [0, 0, 0], Math.PI / 2),
    ]),
  ),
})) satisfies ModelSource;
