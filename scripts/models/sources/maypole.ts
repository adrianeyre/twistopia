import { CylinderGeometry, SphereGeometry } from 'three';
import { PAINT, bar, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import { tufts } from '../kit/grounds.ts';
import { bush } from '../kit/machines.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { around, blob, cycle, polar, stage, surroundings } from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { flower, halo, level, nameBoard, sagging } from '../kit/swings.ts';

/** These follow the Ride's definition. */
const CHAIN = 6.4;
const PINS = 2.35;
const CHAIRS = 12;
const FLOOR = 0.3;
const RING = 7.4;
const TURN = Math.PI * 2;

const MAY = {
  pink: '#ea7fa3',
  red: '#d2404a',
  yellow: '#f4c33c',
  green: '#58a35a',
  blue: '#4b8fcb',
  lilac: '#9a78c8',
  cream: '#fbf3df',
  leaf: '#4c8b41',
  oak: '#a5743f',
} as const;
const RIBBONS = [MAY.pink, MAY.yellow, MAY.blue, MAY.green, MAY.lilac, MAY.red] as const;

/** A ribbon that turns over and over along its length, seen from both sides. */
function ribbon(
  part: Part,
  from: Point,
  to: Point,
  wide: number,
  twists: number,
  colour: string,
  detail: Detail,
): void {
  const steps = pick(detail, 40, 16, 2);
  for (const flip of [false, true])
    part.add(
      'cloth',
      sheet(
        1,
        steps,
        (u, v) => {
          const angle = v * twists * Math.PI;
          const side = (u - 0.5) * wide;
          return [
            from[0] + (to[0] - from[0]) * v + Math.cos(angle) * side,
            from[1] + (to[1] - from[1]) * v,
            from[2] + (to[2] - from[2]) * v + Math.sin(angle) * side,
          ];
        },
        flip,
      ),
      { colour },
    );
}

/** A hoop bound in leaves, with flowers all the way round. */
function garland(
  part: Part,
  radius: number,
  y: number,
  thick: number,
  blooms: number,
  detail: Detail,
): void {
  level(part, 'leaf', radius, thick, y, MAY.leaf, detail);
  const leaves = pick(detail, Math.round(radius * 46), Math.round(radius * 14), 0);
  for (let index = 0; index < leaves; index++) {
    const angle = (index / leaves) * TURN;
    const round = index * 2.4;
    const [x, , z] = polar(angle, radius + Math.cos(round) * thick, 0);
    part.add('leaf', new SphereGeometry(1, 5, 4), {
      at: [x, y + Math.sin(round) * thick, z],
      turn: [Math.sin(round) * 0.8, angle + index, Math.cos(round) * 0.7],
      size: [0.06, 0.025, 0.13],
      colour: cycle(['#5fa24a', '#437f3a', '#78b758'], index),
    });
  }
  around(detail === 2 ? Math.ceil(blooms / 2) : blooms, (angle, index) => {
    const colour = cycle([MAY.pink, MAY.cream, MAY.yellow, MAY.red, MAY.lilac], index);
    const tilt = 0.75 + (index % 2) * 0.55;
    const bloom = new Part().join(
      flower({ petals: index % 2 ? 6 : 8, colour, eye: MAY.yellow, rows: 1 }, detail === 0 ? 1 : 2),
      { turn: [tilt, 0, 0] },
    );
    part.join(bloom, {
      at: polar(angle, radius + thick * 0.75, y + (index % 2 ? -0.02 : 0.08)),
      turn: [0, angle, 0],
      size: 0.27 + (index % 3) * 0.04,
    });
  });
}

/** The crown of flowers. Its origin is level with the pins that the ribbons hang from. */
function ring(detail: Detail): Part {
  const part = new Part();
  garland(part, PINS, 0.02, 0.13, 30, detail);
  garland(part, 1.25, 1.5, 0.1, 16, detail);
  // Wide ribbons run down from the top of the pole to both hoops.
  around(CHAIRS, (angle, index) => {
    const colour = cycle(RIBBONS, index);
    for (const flip of [false, true])
      part.add(
        'cloth',
        sheet(
          2,
          pick(detail, 14, 7, 3),
          (u, v) => {
            const radius = 0.16 + (PINS - 0.16) * v ** 1.35;
            const wide = 0.07 + 0.15 * v;
            const [x, , z] = polar(angle, radius, 0);
            const side = (u - 0.5) * wide;
            const y = 3.0 * (1 - v) ** 1.25 + 0.05 + 0.5 * Math.sin(v * Math.PI) * 0.35;
            return [x + Math.cos(angle) * side, y, z - Math.sin(angle) * side];
          },
          flip,
        ),
        { colour },
      );
    bar(part, 'wood', polar(angle, 0.3, 0.1), polar(angle, PINS, 0.02), 0.035, MAY.oak, detail);
    part.add('gold', blob(1), {
      at: polar(angle, PINS, -0.1),
      size: [0.09, 0.08, 0.09],
      colour: PAINT.brass,
    });
  });
  halo(part, PINS - 0.17, 0.0, 36, 0.045, detail);
  halo(part, 1.08, 1.5, 20, 0.04, detail);
  part.add(
    'gloss',
    lathe(
      [
        [0.27, -0.25],
        [0.42, -0.16],
        [0.44, 0.1],
        [0.36, 0.24],
        [0.26, 0.28],
      ],
      pick(detail, 28, 14, 8),
    ),
    { colour: MAY.cream },
  );
  level(part, 'gold', 0.44, 0.03, -0.02, PAINT.gold, detail);
  // A bunch of flowers and a golden crown on top of it all.
  part.add(
    'gold',
    lathe(
      [
        [0.1, 2.8],
        [0.3, 2.92],
        [0.34, 3.05],
        [0.24, 3.16],
        [0.12, 3.2],
      ],
      pick(detail, 24, 12, 8),
    ),
    {
      colour: PAINT.gold,
    },
  );
  part.add('leaf', blob(detail, 14), {
    at: [0, 3.42, 0],
    size: [0.42, 0.34, 0.42],
    colour: MAY.leaf,
  });
  for (let index = 0; index < pick(detail, 16, 12, 6); index++) {
    const [turn, tilt] = [index * 2.4, 0.15 + (index / 16) * 1.35];
    const bloom = new Part().join(
      flower(
        {
          petals: 7,
          colour: cycle([MAY.pink, MAY.yellow, MAY.cream, MAY.lilac, MAY.red], index),
          eye: MAY.yellow,
        },
        detail === 0 ? 1 : 2,
      ),
      { turn: [tilt, 0, 0] },
    );
    part.join(bloom, {
      at: [
        Math.sin(turn) * Math.sin(tilt) * 0.44,
        3.42 + Math.cos(tilt) * 0.36,
        Math.cos(turn) * Math.sin(tilt) * 0.44,
      ],
      turn: [0, turn, 0],
      size: 0.27,
    });
  }
  return part;
}

/** A swing with a plank seat, hung on ribbons. The origin is the pin, and it faces -Z. */
function chair(index: number, detail: Detail): Part {
  const part = new Part();
  const colour = cycle(RIBBONS, index);
  for (const side of [-1, 1])
    for (const z of [-0.12, 0.17])
      ribbon(
        part,
        [side * 0.1, -0.08, Math.sign(z) * 0.06],
        [side * 0.29, -CHAIN + 0.24, z],
        0.05,
        z > 0 ? 9 : 7,
        z > 0 ? colour : MAY.cream,
        detail,
      );
  const seat = new Part();
  seat.add('wood', rounded([0.6, 0.06, 0.42], 0.025, detail), {
    at: [0, -0.03, 0],
    colour: MAY.oak,
  });
  seat.add('cloth', rounded([0.5, 0.05, 0.34], 0.022, detail), { at: [0, 0.01, -0.01], colour });
  // A ladder back in carved wood, with a heart cut from a lighter piece.
  for (const x of [-0.27, 0.27])
    seat.add('wood', rounded([0.05, 0.62, 0.05], 0.02, detail), {
      at: [x, 0.28, 0.23],
      turn: [0.1, 0, 0],
      colour: MAY.oak,
    });
  for (const [y, tall] of [
    [0.2, 0.1],
    [0.42, 0.2],
  ] as const)
    seat.add('wood', rounded([0.54, tall, 0.035], 0.015, detail), {
      at: [0, y, 0.225 + y * 0.1 - 0.02],
      turn: [0.1, 0, 0],
      colour: '#bd8a50',
    });
  if (detail < 2) {
    seat.add('wood', rounded([0.05, 0.05, 0.36], 0.02, 1), {
      at: [-0.29, 0.22, 0.05],
      colour: MAY.oak,
    });
    seat.add('wood', rounded([0.05, 0.05, 0.36], 0.02, 1), {
      at: [0.29, 0.22, 0.05],
      colour: MAY.oak,
    });
    seat.add(
      'metal',
      tube(
        [
          [-0.29, 0.23, -0.1],
          [-0.25, 0.25, -0.29],
          [0, 0.25, -0.33],
          [0.25, 0.25, -0.29],
          [0.29, 0.23, -0.1],
        ],
        0.017,
        1,
      ),
      { colour: PAINT.brass },
    );
    for (const x of [-0.17, 0, 0.17])
      seat.join(flower({ petals: 6, colour: x === 0 ? colour : MAY.cream, eye: MAY.yellow }, 1), {
        at: [x, 0.43, 0.275],
        turn: [Math.PI / 2 + 0.1, 0, 0],
        size: x === 0 ? 0.13 : 0.09,
      });
    // Ribbon tied in a bow at each side, with its ends flying out behind.
    for (const side of [-1, 1])
      ribbon(seat, [side * 0.29, 0.52, 0.27], [side * 0.36, 0.02, 0.5], 0.06, 1.5, colour, 1);
  }
  part.join(seat, { at: [0, -CHAIN, 0] });
  return part;
}

/** A cottage with a thatched roof, for whoever works the Ride. It faces +Z. */
function cottage(detail: Detail): Part {
  const part = new Part();
  const [w, d] = [1.0, 0.85];
  part.add('matte', rounded([w * 2, 1.7, d * 2], 0.06, detail), {
    at: [0, 0.85, 0],
    colour: '#f5ead0',
  });
  for (const x of [-w, w])
    for (const z of [-d, d])
      part.box('wood', [0.14, 1.72, 0.14], { at: [x, 0.86, z], colour: '#6b4526' });
  for (const z of [-d, d])
    part.box('wood', [w * 2 + 0.1, 0.12, 0.1], { at: [0, 1.68, z], colour: '#6b4526' });
  // Thatch: thick, rounded, and hanging low over the walls.
  for (const flip of [false, true])
    part.add(
      'cloth',
      sheet(
        pick(detail, 30, 14, 6),
        pick(detail, 20, 10, 4),
        (u, v) => {
          const along = (v - 0.5) * 2;
          const side = (u - 0.5) * 2;
          const end = 1 - 0.13 * Math.abs(along) ** 6;
          const comb = detail === 0 ? 0.012 * Math.sin(u * 90 + v * 8) : 0;
          return [
            side * 1.34 * end,
            1.5 + 1.25 * (1 - Math.abs(side) ** 1.45) * end + comb - (flip ? 0.13 : 0),
            along * 1.22,
          ];
        },
        !flip,
      ),
      { colour: flip ? '#7f6333' : '#cda455', vary: 0.04 },
    );
  part.add('cloth', new CylinderGeometry(0.13, 0.13, 2.36, pick(detail, 10, 6, 5)), {
    at: [0, 2.72, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: '#a97f3c',
  });
  for (const z of [-1, 1])
    part.add(
      'wood',
      lathe(
        [
          [0, 0],
          [0.98, 0],
        ],
        3,
      ),
      {
        at: [0, 1.95, z * d],
        turn: [z * Math.PI * 0.5, z > 0 ? 0 : 0, z > 0 ? 0 : Math.PI],
        size: [1.05, 1, 0.72],
        colour: '#f5ead0',
      },
    );
  part.add('gloss', rounded([0.62, 1.22, 0.08], 0.03, detail), {
    at: [-0.32, 0.62, d + 0.02],
    colour: MAY.blue,
  });
  part.add('bulb', rounded([0.5, 0.46, 0.06], 0.02, detail), {
    at: [0.5, 1.05, d + 0.02],
    colour: '#ffdf9a',
  });
  if (detail === 2) return part;
  part.add('gold', blob(1), { at: [-0.1, 0.62, d + 0.09], size: 0.04, colour: PAINT.gold });
  part.box('gloss', [0.03, 0.46, 0.04], { at: [0.5, 1.05, d + 0.05], colour: PAINT.white });
  part.box('gloss', [0.5, 0.03, 0.04], { at: [0.5, 1.05, d + 0.05], colour: PAINT.white });
  part.add('wood', rounded([0.66, 0.18, 0.2], 0.03, 1), {
    at: [0.5, 0.72, d + 0.12],
    colour: MAY.oak,
  });
  for (let index = 0; index < 5; index++)
    part.join(flower({ petals: 6, colour: cycle(RIBBONS, index), eye: MAY.yellow }, 1), {
      at: [0.26 + index * 0.12, 0.88, d + 0.14],
      turn: [0.7, 0, 0],
      size: 0.1,
    });
  // Roses climb round the door.
  for (let index = 0; index < 11; index++) {
    const angle = (index / 10) * Math.PI;
    const at: Point = [
      -0.32 - Math.cos(angle) * 0.44,
      index === 0 || index === 10 ? 0.5 : 0.85 + Math.sin(angle) * 0.56,
      d + 0.07,
    ];
    part.add('leaf', blob(1), { at, size: [0.11, 0.11, 0.06], colour: MAY.leaf });
    part.add('gloss', blob(1), {
      at: [at[0], at[1], at[2] + 0.06],
      size: 0.055,
      colour: index % 2 ? MAY.pink : MAY.red,
    });
  }
  return part;
}

function base(detail: Detail): Part {
  const part = new Part();
  // A round green, a step up from the path, edged in stone.
  stage(part, 4.3, FLOOR, { edge: '#a59c8a', floor: '#6da04e' }, detail);
  part.add(
    'leaf',
    lathe(
      [
        [4.2, FLOOR],
        [4.18, FLOOR + 0.012],
        [2.2, FLOOR + 0.014],
        [0.6, FLOOR + 0.014],
      ],
      pick(detail, 64, 32, 16),
    ),
    {
      colour: (x, _, z) => (Math.sin(Math.hypot(x, z) * 5.2) > 0 ? '#79b054' : '#6aa348'),
    },
  );
  const stones = pick(detail, 44, 30, 0);
  around(stones, (angle, index) =>
    part.add('matte', rounded([0.56, 0.2, 0.26], 0.05, detail === 0 ? 1 : 2), {
      at: polar(angle, 4.33, FLOOR - 0.07),
      turn: [0, angle + 0.05 * Math.sin(index * 7), 0],
      colour: cycle(['#b9b1a0', '#a89f8d', '#c6bfae'], index),
      vary: 0.08,
    }),
  );
  halo(part, 4.52, 0.12, 36, 0.04, detail);
  const sides = pick(detail, 32, 16, 8);
  part.add(
    'matte',
    lathe(
      [
        [0.68, FLOOR],
        [0.68, 0.5],
        [0.52, 0.52],
        [0.5, 0.74],
        [0.36, 0.78],
        [0.3, 0.92],
        [0.16, 0.94],
      ],
      sides,
    ),
    {
      colour: '#c9c1af',
    },
  );
  // The pole, with two ribbons painted round it.
  const tall = RING + 2.95;
  part.add('gloss', new CylinderGeometry(0.13, 0.19, tall - 0.8, sides), {
    at: [0, 0.8 + (tall - 0.8) / 2, 0],
    colour: MAY.cream,
  });
  for (const [shift, colour] of [
    [0, MAY.red],
    [Math.PI, MAY.blue],
  ] as const)
    part.add(
      'gloss',
      sheet(
        pick(detail, 6, 3, 1),
        pick(detail, 150, 60, 20),
        (u, v) => {
          const y = 0.95 + v * (RING - 1.3) + (u - 0.5) * 0.3;
          return polar(shift + v * 9 * TURN, 0.197 - ((y - 0.8) / (tall - 0.8)) * 0.058, y);
        },
        true,
      ),
      { colour },
    );
  surroundings(
    part,
    { halfWidth: 7.2, halfDepth: 7.2, entrance: -3, exit: 3, top: FLOOR, until: 4.25, round: 4.3 },
    detail,
  );
  nameBoard(
    part,
    'MAYPOLE',
    {
      at: [0, 1.62, 7.2],
      high: 0.38,
      board: MAY.green,
      trim: MAY.cream,
      ink: MAY.cream,
      inkIs: 'gloss',
      posts: MAY.pink,
    },
    detail,
  );
  if (detail < 2)
    for (const side of [-1, 1])
      part.join(flower({ petals: 8, colour: MAY.pink, eye: MAY.yellow, rows: 2 }, 1), {
        at: [side * 1.6, 1.62, 7.27],
        turn: [Math.PI / 2, 0, 0],
        size: 0.24,
      });

  // Striped poles in the corners carry bunting along the sides and the back.
  const corner = 6.75;
  const posts: Point[] = [
    [-corner, 3.5, corner],
    [-corner, 3.5, -corner],
    [corner, 3.5, -corner],
    [corner, 3.5, corner],
  ];
  posts.forEach((top, index) => {
    bar(part, 'gloss', [top[0], 0, top[2]], top, 0.06, MAY.cream, detail);
    part.add('gold', blob(1), {
      at: [top[0], top[1] + 0.06, top[2]],
      size: 0.12,
      colour: PAINT.gold,
    });
    const next = posts[index + 1];
    if (!next) return;
    const line = sagging([top[0], 3.42, top[2]], [next[0], 3.42, next[2]], 0.75, 22);
    part.add('cloth', tube(line, 0.016, detail === 0 ? 1 : 2), { colour: MAY.cream });
    line.slice(1, -1).forEach((at, flag) => {
      const along = index === 1 ? 0 : Math.PI / 2;
      for (const flip of [0, Math.PI])
        part.add(
          'cloth',
          sheet(1, 1, (u, v) => [(u - 0.5) * 0.4 * (1 - v * 0.98), -v * 0.44, 0.004], true),
          { at, turn: [0, along + flip, 0], colour: cycle(RIBBONS, flag) },
        );
    });
  });

  part.join(cottage(detail), { at: [5.55, 0, -5.55], turn: [0, -Math.PI / 4, 0], size: 0.95 });
  // A well with a flower-covered roof stands in the other corner.
  const [wx, wz] = [-5.7, -5.7];
  part.add(
    'matte',
    lathe(
      [
        [0.62, 0.06],
        [0.62, 0.72],
        [0.82, 0.74],
        [0.82, 0],
        [0.84, 0],
      ],
      pick(detail, 22, 12, 8),
    ),
    {
      at: [wx, 0, wz],
      colour: '#b3aa98',
      vary: 0.06,
    },
  );
  part.add('glass', new CylinderGeometry(0.62, 0.62, 0.02, pick(detail, 22, 12, 8)), {
    at: [wx, 0.5, wz],
    colour: '#3f7f93',
  });
  for (const side of [-1, 1]) {
    part.box('wood', [0.12, 1.9, 0.12], { at: [wx + side * 0.72, 0.95, wz], colour: MAY.oak });
    part.add('wood', rounded([1.95, 0.07, 0.86], 0.02, detail), {
      at: [wx, 2.02, wz + side * 0.34],
      turn: [side * 0.72, 0, 0],
      colour: MAY.red,
    });
  }
  bar(part, 'wood', [wx - 0.72, 1.35, wz], [wx + 0.72, 1.35, wz], 0.07, '#8a5d33', detail);
  if (detail < 2) {
    bar(part, 'cloth', [wx, 1.35, wz], [wx, 0.95, wz], 0.02, '#c9ab72', 1);
    part.add(
      'wood',
      lathe(
        [
          [0.12, 0],
          [0.17, 0.26],
          [0.15, 0.26],
          [0.1, 0.02],
          [0, 0.02],
        ],
        14,
      ),
      { at: [wx, 0.68, wz], colour: '#bd8a50' },
    );
  }
  // Baskets of ribbons and flower beds along the front.
  for (const side of [-1, 1]) {
    const [x, z] = [side * 5.85, 5.75];
    part.add(
      'wood',
      lathe(
        [
          [0.42, 0.02],
          [0.6, 0.5],
          [0.66, 0.52],
          [0.62, 0.42],
          [0, 0.4],
        ],
        pick(detail, 20, 12, 8),
      ),
      { at: [x, 0, z], colour: '#b98148' },
    );
    if (detail < 2)
      part.add(
        'wood',
        tube(
          [
            [x - 0.6, 0.5, z],
            [x - 0.42, 1.1, z],
            [x, 1.32, z],
            [x + 0.42, 1.1, z],
            [x + 0.6, 0.5, z],
          ],
          0.035,
          1,
        ),
        { colour: '#9a6a3c' },
      );
    for (let index = 0; index < pick(detail, 13, 9, 4); index++) {
      const [turn, out] = [index * 2.4, 0.46 * Math.sqrt((index + 0.5) / 13)];
      part.join(
        flower(
          {
            petals: 7,
            colour: cycle([MAY.pink, MAY.yellow, MAY.cream, MAY.blue], index),
            eye: '#c9812a',
          },
          detail === 0 ? 1 : 2,
        ),
        {
          at: [x + Math.sin(turn) * out, 0.68 - out * 0.35, z + Math.cos(turn) * out],
          turn: [Math.cos(turn) * out, 0, -Math.sin(turn) * out],
          size: 0.23,
        },
      );
    }
    bush(part, [side * 6.5, 0, 0.3], 0.75, '#4f9443', detail, MAY.pink);
    bush(part, [side * 4.3, 0, 6.4], 0.55, '#5b9b48', detail, MAY.cream);
  }
  bush(part, [0.4, 0, -6.5], 0.8, '#4f9443', detail, MAY.yellow);
  bush(part, [-1.0, 0, -6.55], 0.65, '#5b9b48', detail, MAY.lilac);
  const spots: [number, number][] = [];
  for (let index = 0; index < 120; index++) {
    const [angle, out] = [random() * TURN, 1.0 + random() * 3.0];
    if (index < 62) spots.push([Math.sin(angle) * out, Math.cos(angle) * out]);
  }
  tufts(part, spots, FLOOR, detail, [MAY.cream, '#ffffff', MAY.yellow]);
  const lawn: [number, number][] = Array.from({ length: 46 }, (_, index) => {
    const angle = index * 2.4;
    const out = 5.1 + (index % 5) * 0.32;
    return [Math.sin(angle) * out, Math.cos(angle) * out] as [number, number];
  }).filter(([x, z]) => !(z > 3.5 && Math.abs(Math.abs(x) - 3) < 1.2));
  tufts(part, lawn, 0, detail, [MAY.cream, MAY.pink, '#ffffff']);
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    ring: ring(detail),
    ...Object.fromEntries(RIBBONS.map((_, index) => [`chair-${index}`, chair(index, detail)])),
  }),
  shading: 0.5,
} satisfies ModelSource;
