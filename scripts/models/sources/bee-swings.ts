import { CylinderGeometry, SphereGeometry } from 'three';
import { PAINT, bar, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import {
  around,
  blob,
  bucket,
  chains,
  coil,
  cycle,
  polar,
  stage,
  surroundings,
} from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { ball, blend, egg, mirrored, sculpt } from '../kit/sculpt.ts';
import { flower, halo, level, lights, nameBoard } from '../kit/swings.ts';

/** These follow the Ride's definition. */
const CHAIN = 3.35;
const PINS = 2.6;
const CHAIRS = 10;
const FLOOR = 0.35;
const TURN = Math.PI * 2;

const HIVE = {
  honey: '#ee950c',
  amber: '#cf6f08',
  wax: '#f4b73a',
  pale: '#fdeeb8',
  bark: '#4a2c1a',
  wood: '#b98148',
  lilac: '#8d6cc4',
  mauve: '#b79be0',
  leaf: '#5c9145',
} as const;

/** A furry bee that flies towards -Z. Its middle is at the origin, and it is about 1 m long. */
function bee(coat: string, detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.045, 0.085, 0.15);
  const form = blend(
    0.07,
    egg([0, 0, 0.12], [0.33, 0.31, 0.44]),
    ball([0, 0.06, -0.37], 0.25),
    coil([
      [0, -0.02, 0.5, 0.09],
      [0, -0.04, 0.68, 0.015],
    ]),
  );
  part.add(
    'matte',
    sculpt(form, [-0.42, -0.42, -0.7], [0.42, 0.42, 0.76], cell, (x, y, z) => {
      if (z > 0.5) return HIVE.bark;
      if (z < -0.2) return coat;
      const edge = 0.012 * Math.sin(x * 60) + 0.012 * Math.sin(y * 53);
      return Math.sin((z + edge) * 17 - 0.6) > 0.1 ? HIVE.bark : coat;
    }),
  );
  // Two pairs of wings, held up as if they were beating.
  for (const side of [-1, 1]) {
    for (const [z, long, lift] of [
      [-0.05, 0.62, 0.62],
      [0.18, 0.44, 0.5],
    ] as const) {
      for (const flip of [false, true])
        part.add(
          'glass',
          sheet(
            pick(detail, 8, 4, 2),
            pick(detail, 6, 3, 1),
            (u, v) => {
              const half = 0.17 * Math.sin(Math.PI * Math.min(1, v * 0.92 + 0.08)) ** 0.7;
              return [
                side * (0.12 + v * long * Math.cos(lift)),
                0.24 + v * long * Math.sin(lift) + (flip ? 0.008 : 0),
                z + (u - 0.5) * 2 * half + v * 0.2,
              ];
            },
            side > 0 === flip,
          ),
          { colour: '#e6f4f6' },
        );
    }
  }
  if (detail === 2) return part;
  part.add(
    'gloss',
    sculpt(
      mirrored(ball([0.115, 0.13, -0.56], 0.075)),
      [-0.22, 0.02, -0.68],
      [0.22, 0.24, -0.44],
      0.03,
      (x, y, z) =>
        z < -0.59 && Math.hypot(Math.abs(x) - 0.1, y - 0.13) < 0.05 ? '#17120e' : PAINT.white,
    ),
  );
  part.add(
    'gloss',
    tube(
      [
        [-0.09, 0.0, -0.6],
        [0, -0.045, -0.62],
        [0.09, 0.0, -0.6],
      ],
      0.013,
      1,
    ),
    { colour: '#7a2d1c' },
  );
  for (const side of [-1, 1]) {
    part.add('gloss', blob(1), {
      at: [side * 0.18, 0.02, -0.52],
      size: [0.045, 0.035, 0.03],
      colour: '#f08a6a',
    });
    part.add(
      'gloss',
      tube(
        [
          [side * 0.07, 0.27, -0.42],
          [side * 0.12, 0.42, -0.5],
          [side * 0.15, 0.45, -0.62],
        ],
        0.014,
        1,
      ),
      { colour: HIVE.bark },
    );
    part.add('gloss', blob(1), { at: [side * 0.15, 0.45, -0.63], size: 0.04, colour: HIVE.bark });
    // Its feet curl round the ropes.
    for (const z of [-0.1, 0.17])
      part.add(
        'gloss',
        tube(
          [
            [side * 0.16, -0.24, z * 0.7],
            [side * 0.27, -0.36, z],
            [side * 0.2, -0.46, z],
          ],
          0.022,
          1,
        ),
        { colour: HIVE.bark },
      );
  }
  return part;
}

/** A six-sided cell of wax with honey in it, lying flat with its top at the origin. */
function cell(size: number, tall: number, honey: string, detail: Detail): Part {
  const part = new Part();
  const wall = detail === 2 ? 1 : 0.8;
  part.add(
    'matte',
    lathe(
      [
        [0, -tall],
        [size, -tall],
        [size, 0],
        [size * wall, 0],
        [size * wall * 0.94, -tall * 0.35],
        ...(detail === 2 ? ([[0, 0]] as const) : []),
      ],
      6,
    ),
    { colour: HIVE.wax },
  );
  if (detail < 2)
    part.add(
      'gloss',
      lathe(
        [
          [size * 0.78, -tall * 0.3],
          [size * 0.4, -tall * 0.16],
          [0, -tall * 0.12],
        ],
        pick(detail, 12, 6, 6),
      ),
      { colour: honey },
    );
  return part;
}

/** The roof of honeycomb. Its origin is level with the pins that the chains hang from. */
function ring(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 48, 24, 12);
  const size = 0.62;
  const [stepX, stepZ] = [size * Math.sqrt(3), size * 1.5];
  for (let row = -4; row <= 4; row++) {
    for (let column = -4; column <= 4; column++) {
      const [x, z] = [(column + (row % 2 ? 0.5 : 0)) * stepX, row * stepZ];
      const out = Math.hypot(x, z);
      if (out > 3.55 || out < 0.95) continue;
      const height = 1.02 - 0.055 * out * out;
      const honey = cycle([HIVE.honey, HIVE.amber, '#f7b733'], row * 5 + column * 2 + 60);
      part.join(cell(size * 0.985, 0.36, honey, detail), { at: [x, height, z] });
    }
  }
  around(CHAIRS, (angle) => {
    bar(
      part,
      'wood',
      polar(angle, 0.9, 0.16),
      polar(angle, PINS + 0.12, 0.06),
      0.075,
      HIVE.wood,
      detail,
    );
    part.add('gold', blob(detail, 12), {
      at: polar(angle, PINS, 0.01),
      size: [0.12, 0.1, 0.12],
      colour: PAINT.brass,
    });
    lights(part, polar(angle, 1.0, 0.05), polar(angle, PINS, -0.04), 6, 0.045, detail);
  });
  level(part, 'gloss', PINS, 0.06, 0.07, HIVE.amber, detail);
  // Honey has run over the edge, and hangs there in long drops.
  const drip = (angle: number, long: number, thick: number, out: number) => {
    const top = 1.02 - 0.055 * out * out;
    part.add(
      'gloss',
      sculpt(
        coil([
          [0, top + 0.02, out - 0.55, thick * 0.9],
          [0, top + 0.02, out, thick],
          [0, top - 0.25, out + 0.1, thick * 0.7],
          [0, top - long, out + 0.08, thick * 1.05],
        ]),
        [-0.24, top - long - 0.24, out - 0.8],
        [0.24, top + 0.26, out + 0.34],
        pick(detail, 0.062, 0.1, 0.17),
        () => HIVE.honey,
      ),
      { turn: [0, angle, 0] },
    );
  };
  around(pick(detail, 14, 14, 0), (angle, index) =>
    drip(
      angle + 0.12,
      0.42 + (index % 3) * 0.2,
      0.1 + (index % 2) * 0.03,
      3.72 + (index % 2) * 0.1,
    ),
  );
  // The head of the dipper stands over the comb, with honey pouring off it.
  const grooves = 6;
  part.add(
    'gloss',
    lathe(
      [
        [0.95, 0.72],
        [1.35, 0.95],
        [1.1, 1.12],
        [0.75, 1.3],
      ],
      sides,
    ),
    {
      colour: HIVE.honey,
    },
  );
  for (let index = 0; index < grooves; index++) {
    const share = index / (grooves - 1);
    const radius = 0.62 + 0.4 * Math.sin((0.22 + share * 0.68) * Math.PI);
    const y = 1.35 + index * 0.36;
    part.add(
      'wood',
      lathe(
        [
          [0.5, y - 0.16],
          [radius - 0.06, y - 0.13],
          [radius, y - 0.06],
          [radius, y + 0.06],
          [radius - 0.06, y + 0.13],
          [0.5, y + 0.16],
        ],
        sides,
      ),
      { colour: index % 2 ? HIVE.wood : '#c8935a', vary: 0.04 },
    );
  }
  part.add('gloss', new CylinderGeometry(0.62, 0.66, 2.1, sides), {
    at: [0, 2.2, 0],
    colour: HIVE.amber,
  });
  const melt = blend(
    0.16,
    egg([0, 3.3, 0], [0.8, 0.26, 0.8]),
    ...Array.from({ length: 7 }, (_, index) => {
      const angle = (index / 7) * TURN;
      const low = 3.1 - 0.5 - (index % 3) * 0.42;
      const reach = 0.93;
      return coil([
        [Math.sin(angle) * 0.6, 3.32, Math.cos(angle) * 0.6, 0.16],
        [Math.sin(angle) * reach, 3.08, Math.cos(angle) * reach, 0.13],
        [Math.sin(angle) * 1.06, low, Math.cos(angle) * 1.06, 0.12],
      ]);
    }),
  );
  if (detail === 2)
    part.add('gloss', blob(2), { at: [0, 3.3, 0], size: [1, 0.3, 1], colour: HIVE.honey });
  else
    part.add(
      'gloss',
      sculpt(
        melt,
        [-1.3, 1.5, -1.3],
        [1.3, 3.68, 1.3],
        pick(detail, 0.1, 0.15, 0.3),
        () => HIVE.honey,
      ),
    );
  halo(part, 1.42, 0.86, 16, 0.05, detail);
  // The queen has the best view.
  part.join(bee('#ffc22e', detail === 0 ? 0 : detail), {
    at: [0, 4.0, 0],
    size: 1.35,
    turn: [0.1, 0.4, 0],
  });
  if (detail < 2) {
    around(7, (angle) => {
      const [x, , z] = polar(angle, 0.13, 0);
      const [cx, cz] = [Math.sin(0.4) * -0.5, Math.cos(0.4) * -0.5];
      part.add('gold', new CylinderGeometry(0.004, 0.04, 0.17, 5), {
        at: [cx + x, 4.53, cz + z],
        colour: PAINT.gold,
      });
    });
    part.add('gold', new CylinderGeometry(0.16, 0.15, 0.08, 18), {
      at: [-Math.sin(0.4) * 0.5, 4.43, -Math.cos(0.4) * 0.5],
      colour: PAINT.gold,
    });
  }
  return part;
}

/** The handle of the dipper, which lifts the comb. */
function lift(detail: Detail): Part {
  const part = new Part();
  part.add('wood', new CylinderGeometry(0.62, 0.62, 3.7, pick(detail, 32, 16, 8), 1, true), {
    at: [0, -1.6, 0],
    colour: HIVE.wood,
  });
  part.add(
    'wood',
    lathe(
      [
        [0.62, -0.5],
        [0.86, -0.36],
        [0.92, -0.2],
        [0.86, -0.04],
        [0.6, 0.1],
      ],
      pick(detail, 32, 16, 8),
    ),
    { colour: '#c8935a' },
  );
  return part;
}

/** A seat like half a honey pot, carried by a bee. The origin is the pin, and it faces -Z. */
function chair(coat: string, pot: string, detail: Detail): Part {
  const part = new Part();
  chains(part, { seat: -CHAIN + 0.24, width: 0.58, front: 0.12, back: 0.17 }, detail);
  part.join(bee(coat, detail), { at: [0, -CHAIN + 1.68, 0.02], size: 0.98 });
  const seat = new Part();
  bucket(seat, { width: 0.6, colour: pot, trim: HIVE.pale, back: 0.6 }, detail);
  if (detail < 2) {
    // A cell of comb on the back, with a flower in it.
    seat.join(cell(0.2, 0.05, HIVE.honey, 1), {
      at: [0, 0.32, 0.345],
      turn: [Math.PI / 2 - 0.12, 0, 0],
    });
    seat.join(flower({ petals: 6, colour: HIVE.mauve, eye: HIVE.pale }, 1), {
      at: [0, 0.32, 0.345],
      turn: [Math.PI / 2 - 0.12, 0, 0],
      size: 0.11,
    });
    // Honey drips over the rim.
    for (const [x, long] of [
      [-0.19, 0.15],
      [-0.08, 0.09],
      [0.07, 0.12],
      [0.2, 0.18],
    ] as const)
      seat.add('gloss', blob(1), {
        at: [x, 0.55 - long * 0.5, 0.31],
        size: [0.05, long, 0.03],
        colour: HIVE.honey,
      });
    seat.add('cloth', rounded([0.46, 0.05, 0.34], 0.02, 1), {
      at: [0, -0.02, -0.03],
      colour: HIVE.lilac,
    });
  }
  part.join(seat, { at: [0, -CHAIN, 0] });
  return part;
}

/** A clump of lavender in flower. */
function lavender(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  part.add('leaf', blob(detail === 0 ? 1 : detail, 12), {
    at: [x, y + 0.16 * size, z],
    size: [0.42 * size, 0.3 * size, 0.42 * size],
    colour: '#7d9c6b',
  });
  const stems = pick(detail, 16, 9, 5);
  for (let stem = 0; stem < stems; stem++) {
    const angle = stem * 2.4;
    const out = 0.4 * Math.sqrt((stem + 0.5) / stems) * size;
    const lean = 1.7;
    const high = (0.62 + random() * 0.25) * size;
    const [sx, sz] = [Math.sin(angle) * out, Math.cos(angle) * out];
    const tip: Point = [x + sx * lean, y + high, z + sz * lean];
    if (detail < 2)
      bar(part, 'leaf', [x + sx * 0.5, y + 0.2 * size, z + sz * 0.5], tip, 0.012, HIVE.leaf, 2);
    part.add('gloss', new SphereGeometry(1, pick(detail, 6, 5, 4), pick(detail, 6, 4, 3)), {
      at: [tip[0], tip[1] + 0.1 * size, tip[2]],
      turn: [Math.cos(angle) * 0.35, 0, -Math.sin(angle) * 0.35],
      size: [0.055 * size, 0.18 * size, 0.055 * size],
      colour: cycle([HIVE.lilac, HIVE.mauve, '#7457ad'], stem),
      vary: 0.1,
    });
  }
}

/** A jar of honey with a cloth cover. */
function honeyJar(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  const sides = pick(detail, 26, 14, 8);
  part.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [0.42, 0],
        [0.5, 0.08],
        [0.52, 0.5],
        [0.48, 0.78],
        [0.36, 0.88],
        [0.36, 0.98],
      ],
      sides,
    ),
    {
      at: [x, y, z],
      size,
      colour: (_, height) => (height - y > 0.76 * size ? HIVE.pale : HIVE.honey),
    },
  );
  part.add(
    'cloth',
    sheet(pick(detail, 48, 24, 8), 4, (u, v) => {
      const angle = u * TURN;
      const wide = v < 0.5 ? v * 0.8 : 0.4 + (v - 0.5) * 0.3 * (1 + 0.35 * Math.sin(angle * 12));
      return [Math.sin(angle) * wide, 1.06 - Math.max(0, v - 0.45) * 0.45, Math.cos(angle) * wide];
    }),
    { at: [x, y, z], size, colour: HIVE.lilac },
  );
  if (detail === 2) return;
  part.add('cloth', rounded([0.62, 0.34, 0.05], 0.02, 1), {
    at: [x, y + 0.42 * size, z + 0.5 * size],
    size,
    colour: HIVE.pale,
  });
  part.join(cell(0.12, 0.04, HIVE.honey, 1), {
    at: [x, y + 0.42 * size, z + 0.56 * size],
    turn: [Math.PI / 2, 0, 0],
    size,
  });
}

function base(detail: Detail): Part {
  const part = new Part();
  stage(part, 3.75, FLOOR, { edge: HIVE.amber, floor: '#d9a45c' }, detail);
  level(part, 'gloss', 3.82, 0.04, FLOOR - 0.04, HIVE.pale, detail);
  halo(part, 3.88, 0.16, 32, 0.045, detail);
  const sides = pick(detail, 40, 20, 10);
  // A stout wooden stand, turned on a lathe, with honey running down it.
  part.add(
    'wood',
    lathe(
      [
        [1.24, FLOOR],
        [1.24, 0.55],
        [1.05, 0.66],
        [0.86, 1.0],
        [0.8, 1.6],
        [0.92, 1.95],
        [1.04, 2.06],
        [1.04, 2.2],
        [0.9, 2.3],
        [0.78, 2.7],
        [0.92, 2.8],
        [0.92, 2.92],
        [0.66, 2.98],
      ],
      sides,
    ),
    { colour: (_, y) => (y > 1.98 && y < 2.24 ? '#8f5a2e' : y < 0.6 ? '#8f5a2e' : HIVE.wood) },
  );
  level(part, 'gloss', 1.06, 0.05, 2.13, HIVE.honey, detail);
  halo(part, 1.12, 2.13, 16, 0.045, detail);
  if (detail < 2)
    around(5, (angle, index) =>
      part.add(
        'gloss',
        sculpt(
          coil([
            [0, 2.78, 0.88, 0.13],
            [0, 2.5, 0.84, 0.1],
            [0, 2.3 - 0.1 * (index % 2), 0.98, 0.1],
          ]),
          [-0.22, 2.0, 0.6],
          [0.22, 2.98, 1.16],
          pick(detail, 0.06, 0.1, 0.2),
          () => HIVE.honey,
        ),
        { turn: [0, angle, 0] },
      ),
    );
  surroundings(
    part,
    {
      halfWidth: 5.7,
      halfDepth: 5.7,
      entrance: -1.5,
      exit: 1.5,
      top: FLOOR,
      until: 3.75,
      round: 3.75,
    },
    detail,
  );
  // Stepping stones of comb lie in the grass.
  if (detail < 2)
    around(9, (angle, index) => {
      if (Math.abs(angle - Math.PI) > 2.5) return;
      const [x, , z] = polar(angle, 4.75 + (index % 2) * 0.3, 0);
      part.join(cell(0.36, 0.06, HIVE.honey, 1), { at: [x, 0.07, z], turn: [0, index, 0] });
    });
  nameBoard(
    part,
    'BEE SWINGS',
    {
      at: [-3.9, 1.72, 5.72],
      high: 0.26,
      board: HIVE.bark,
      trim: HIVE.honey,
      ink: HIVE.wax,
      inkIs: 'gloss',
      posts: HIVE.wood,
    },
    detail,
  );
  // A fragrant garden.
  for (const [x, z, size] of [
    [-4.95, 4.75, 0.9],
    [-4.1, 4.85, 0.75],
    [4.95, 3.7, 0.85],
    [-4.9, -4.9, 1.15],
    [-3.9, -5.0, 0.95],
    [-5.0, -3.9, 0.95],
    [4.9, -4.9, 1.1],
    [5.0, -3.85, 0.9],
    [3.9, -5.05, 0.9],
  ] as const)
    lavender(part, [x, 0, z], size, detail);
  honeyJar(part, [4.45, 0, 4.7], 1.05, detail);
  honeyJar(part, [3.55, 0, 5.05], 0.62, detail);
  if (detail < 2) {
    // A dipper rests across the jars, and two bees have come to see.
    bar(part, 'wood', [4.45, 1.05, 4.7], [4.95, 1.95, 4.45], 0.045, HIVE.wood, detail);
    for (let index = 0; index < 4; index++)
      part.add('wood', new CylinderGeometry(0.15, 0.15, 0.06, 14), {
        at: [4.95 + index * 0.045, 1.95 + index * 0.085, 4.45 - index * 0.023],
        turn: [-0.24, 0, -0.5],
        colour: '#c8935a',
      });
    for (const [x, y, z, turn] of [
      [3.95, 1.5, 4.9, -0.8],
      [-4.4, 1.55, -4.6, 2.4],
    ] as const) {
      part.join(bee('#ffc22e', 1), { at: [x, y, z], turn: [0, turn, 0], size: 0.42 });
      bar(part, 'metal', [x, 0, z], [x, y - 0.1, z], 0.012, PAINT.steel, 2);
    }
  }
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    ring: ring(detail),
    lift: lift(detail),
    'chair-0': chair('#ffc22e', HIVE.lilac, detail),
    'chair-1': chair('#f59a2d', HIVE.honey, detail),
  }),
  shading: 0.5,
} satisfies ModelSource;
