import { CylinderGeometry, SphereGeometry } from 'three';
import { cutout, polygon, smooth, soft } from '../kit/buildings.ts';
import { PAINT, bar, beam, lathe, planks, railings, rounded, sheet } from '../kit/fairground.ts';
import {
  LYING,
  TURN,
  around,
  bulbLine,
  chair,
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
import { arc, bushes, leaning, nameBoard, turned } from '../kit/thrills.ts';

/** How high the axle is, as in the Ride's definition, and where the mill stands. */
const AXLE = 8.9;
const MILL = -3.3;
const TOP = 0.95;
const BRICK = '#b4553c';
const CREAM = '#f6eedb';
const DELFT = '#2c5a9c';
const TIMBER = '#6d4428';
const THATCH = '#a98a55';
const TULIPS = ['#e2383c', '#f7c531', '#ee7bb0', '#8b4fb5', '#f28a34'];

/** One tulip. */
function tulip(part: Part, [x, y, z]: Point, high: number, colour: string, detail: Detail): void {
  if (detail === 0) bar(part, 'leaf', [x, y, z], [x, y + high, z], 0.012, '#4f8a3c', 2);
  part.add(
    'matte',
    lathe(
      [
        [0, 0],
        [0.05, 0.02],
        [0.065, 0.07],
        [0.04, 0.15],
      ],
      pick(detail, 6, 5, 3),
    ),
    { at: [x, y + high, z], colour },
  );
}

/** Rows of tulips in a bed with grassy edges. */
function field(
  part: Part,
  [x, z]: readonly [number, number],
  [wide, deep]: readonly [number, number],
  first: number,
  detail: Detail,
): void {
  part.add('matte', rounded([wide, 0.16, deep], 0.05, detail), {
    at: [x, 0.13, z],
    colour: '#5d4630',
  });
  const rows = Math.max(1, Math.round(deep / 0.34));
  for (let row = 0; row < rows; row++) {
    const at = z + ((row + 0.5) / rows - 0.5) * deep;
    const colour = TULIPS[(row + first) % TULIPS.length] as string;
    part.add('leaf', rounded([wide - 0.1, 0.18, 0.19], 0.07, detail), {
      at: [x, 0.27, at],
      colour: '#5b9a48',
    });
    if (detail === 2) {
      part.box('matte', [wide - 0.14, 0.1, 0.13], { at: [x, 0.46, at], colour });
      continue;
    }
    const count = Math.round(wide / pick(detail, 0.27, 0.42, 1));
    for (let index = 0; index < count; index++)
      tulip(
        part,
        [
          x + ((index + 0.5) / count - 0.5) * (wide - 0.12),
          0.32,
          at + Math.sin(index * 2.4) * 0.035,
        ],
        0.12 + (index % 3) * 0.025,
        colour,
        detail,
      );
  }
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 7, depth: 5, doors: [-3, 3], paving: '#8fae62', edge: '#f4efe2', paths: 0.5 },
    detail,
  );
  // The mill: a tall tapering tower on a brick foot, with a balcony round it.
  const mill = new Part();
  turned(
    mill,
    'matte',
    [
      [2.62, 0.05],
      [2.6, 2.7],
      [2.75, 2.75],
      [2.75, 2.9],
      [2.5, 2.9],
    ],
    BRICK,
    detail,
    { sides: 48, hoops: [] },
  );
  const wall = (y: number) => 2.5 - ((y - 2.9) / 4.9) * 0.62;
  mill.add(
    'matte',
    lathe(
      [
        [wall(2.9), 2.9],
        [wall(7.8), 7.8],
      ],
      pick(detail, 48, 28, 14),
    ),
    { colour: CREAM },
  );
  if (detail === 0)
    for (let row = 0; row < 11; row++)
      around(22, (angle, index) => {
        if ((index * 7 + row * 5) % 3) return;
        const at = angle + (row % 2 ? TURN / 44 : 0);
        mill.add('matte', soft([0.42, 0.17, 0.05], 0.015, 2), {
          at: round(at, 2.6, 0.35 + row * 0.22),
          turn: [0, at, 0],
          colour: '#c56a4d',
          vary: 0.16,
        });
      });
  for (const y of [4.6, 6.2])
    mill.add(
      'wood',
      lathe(
        [
          [wall(y) + 0.0, y - 0.09],
          [wall(y) + 0.06, y - 0.07],
          [wall(y) + 0.06, y + 0.07],
          [wall(y) - 0.01, y + 0.09],
        ],
        pick(detail, 48, 28, 14),
      ),
      { colour: DELFT },
    );
  // The balcony stays behind the sails.
  const walk = 3.1;
  mill.add(
    'wood',
    lathe(
      [
        [2.4, 3.0],
        [walk, 3.0],
        [walk, 3.1],
        [2.4, 3.1],
      ],
      pick(detail, 48, 28, 14),
    ),
    { colour: TIMBER },
  );
  railings(mill, [arc(0, TURN, 20, walk - 0.08, 3.1)], detail === 0 ? 1 : 2);
  around(pick(detail, 16, 8, 0), (angle) =>
    bar(mill, 'wood', round(angle, 2.6, 2.3), round(angle, walk - 0.1, 3.0), 0.05, TIMBER, detail),
  );
  // The door, and windows with shutters and light behind them.
  const front = new Part();
  front.add(
    'wood',
    cutout(
      smooth([
        [-0.55, 0],
        [-0.55, 1.4],
        [-0.3, 1.85],
        [0, 2],
        [0.3, 1.85],
        [0.55, 1.4],
        [0.55, 0],
      ]),
      0.1,
      detail,
    ),
    { colour: DELFT },
  );
  if (detail < 2)
    for (const x of [-0.27, 0, 0.27])
      front.add('wood', soft([0.025, 1.5, 0.03], 0.005, 2), {
        at: [x, 0.78, 0.1],
        colour: '#1f4478',
      });
  mill.join(front, { at: [0, 0.05, 2.57] });
  for (const [angle, y] of [
    [-0.75, 4.0],
    [0.75, 4.0],
    [0, 5.4],
    [2.4, 4.0],
    [-2.4, 4.0],
    [Math.PI, 5.4],
    [1.57, 5.4],
    [-1.57, 5.4],
    [-0.7, 6.95],
    [0.7, 6.95],
  ] as const) {
    const own = new Part();
    own.add('glow', soft([0.5, 0.72, 0.06], 0.02, detail), { colour: '#ffdf9a' });
    own.add('wood', soft([0.05, 0.72, 0.09], 0.01, detail), { colour: '#ffffff' });
    own.add('wood', soft([0.5, 0.05, 0.09], 0.01, detail), { colour: '#ffffff' });
    for (const side of [-1, 1]) {
      own.add('wood', soft([0.27, 0.8, 0.07], 0.02, detail), {
        at: [side * 0.42, 0, 0.02],
        turn: [0, side * 0.2, 0],
        colour: DELFT,
      });
      if (detail === 0)
        own.add(
          'gold',
          cutout(
            smooth([
              [0, -0.1],
              [0.1, 0.05],
              [0.05, 0.1],
              [0, 0.06],
              [-0.05, 0.1],
              [-0.1, 0.05],
            ]),
            0.01,
            detail,
          ),
          { at: [side * 0.42, 0.05, 0.07], turn: [0, side * 0.2, 0], colour: CREAM },
        );
    }
    own.add('wood', soft([0.74, 0.08, 0.16], 0.02, detail), {
      at: [0, -0.42, 0.04],
      colour: '#ffffff',
    });
    leaning(mill, own, round(angle, wall(y) + 0.02, y), angle, 0.125);
  }
  // The thatched cap, and the axle that comes out of it.
  const cap: [number, number][] = [
    [2.16, 7.72],
    [2.2, 7.86],
    [2.08, 8.5],
    [1.8, 9.25],
    [1.3, 9.95],
    [0.7, 10.42],
    [0, 10.6],
  ];
  mill.add(
    'matte',
    lathe(
      [
        [1.7, 7.76],
        [2.16, 7.72],
      ],
      pick(detail, 44, 26, 13),
    ),
    { colour: '#6f5a34' },
  );
  mill.add('matte', lathe(cap, pick(detail, 44, 26, 13)), {
    colour: (x, y, z) => (Math.sin(Math.atan2(x, z) * 44 + y * 3) > 0.2 ? THATCH : '#97794a'),
  });
  if (detail < 2)
    for (const [radius, y] of [
      [2.12, 8.36],
      [1.62, 9.55],
    ] as const)
      mill.add(
        'wood',
        lathe(
          [
            [radius - 0.02, y - 0.05],
            [radius + 0.05, y],
            [radius - 0.05, y + 0.05],
          ],
          40,
        ),
        { colour: TIMBER },
      );
  mill.add('gold', new SphereGeometry(0.17, pick(detail, 16, 10, 6), pick(detail, 12, 7, 4)), {
    at: [0, 10.72, 0],
    colour: PAINT.gold,
  });
  part.join(mill, { at: [0, 0, MILL] });
  part.add('wood', rounded([1.5, 1.5, 1.1], 0.1, detail), {
    at: [0, AXLE, MILL + 2.0],
    colour: TIMBER,
  });
  part.add('metal', new CylinderGeometry(0.3, 0.36, 1.9, pick(detail, 24, 14, 8)), {
    at: [0, AXLE, -0.2],
    turn: LYING,
    colour: PAINT.iron,
  });
  // A wooden rooster on the cap, which shows the way of the wind.
  const rooster = new Part();
  rooster.add(
    'gold',
    cutout(
      polygon([
        [-0.62, 0.22],
        [-0.8, 0.62],
        [-0.42, 0.5],
        [-0.12, 0.28],
        [0.16, 0.36],
        [0.28, 0.72],
        [0.36, 0.82],
        [0.46, 0.74],
        [0.6, 0.66],
        [0.46, 0.6],
        [0.42, 0.28],
        [0.2, 0.02],
        [-0.2, 0],
      ]),
      0.06,
      detail,
    ),
    { colour: PAINT.gold },
  );
  bar(rooster, 'metal', [0, -0.45, 0.03], [0, 0.05, 0.03], 0.035, PAINT.iron, detail);
  part.join(rooster, { at: [0, 11.2, MILL] });

  // The landing where a bench of riders stops.
  planks(part, [0, TOP, 2.75], [8.2, 2.7], '#c08d58', detail);
  part.add('matte', rounded([8.1, TOP - 0.12, 2.6], 0.05, detail), {
    at: [0, (TOP - 0.1) / 2, 2.75],
    colour: CREAM,
  });
  // Blue and white tiles along its front.
  if (detail < 2)
    for (let index = 0; index < 5; index++) {
      const x = (index - 2) * 0.82;
      part.add('gloss', soft([0.72, 0.68, 0.05], 0.02, detail), {
        at: [x, 0.47, 4.07],
        colour: '#fbfaf4',
      });
      part.add('gloss', star(8, 0.27, 0.11, 0.02), { at: [x, 0.47, 4.09], colour: DELFT });
      part.add('gloss', star(4, 0.12, 0.05, 0.02), { at: [x, 0.47, 4.105], colour: '#fbfaf4' });
      for (const sx of [-1, 1])
        for (const sy of [-1, 1])
          part.add('gloss', star(4, 0.1, 0.05, 0.015), {
            at: [x + sx * 0.28, 0.47 + sy * 0.26, 4.09],
            colour: DELFT,
          });
    }
  for (const x of [-3, 3])
    stairs(part, { x, front: 6.6, back: 4.1, top: TOP, width: 1.5 }, '#a8784a', detail);
  railings(
    part,
    [
      [
        [-2.2, TOP, 4.02],
        [2.2, TOP, 4.02],
      ],
      [
        [-3.8, TOP, 4.02],
        [-4.05, TOP, 4.02],
        [-4.05, TOP, 1.45],
        [-2.6, TOP, 1.45],
      ],
      [
        [3.8, TOP, 4.02],
        [4.05, TOP, 4.02],
        [4.05, TOP, 1.45],
        [2.6, TOP, 1.45],
      ],
    ],
    detail,
  );
  bulbLine(part, [-2.1, TOP - 0.02, 4.15], [2.1, TOP - 0.02, 4.15], 16, 0.04, detail);
  nameBoard(
    part,
    'WINDMILL',
    {
      at: [0, 1.75, 6.5],
      high: 0.4,
      board: DELFT,
      trim: CREAM,
      colour: '#fff0c0',
      material: 'bulb',
      posts: 1.65,
    },
    detail,
  );

  // Tulip fields on both sides, a pair of clogs for a giant and some sacks of flour.
  field(part, [-7.2, 4.9], [4.6, 2.6], 0, detail);
  field(part, [7.2, 4.9], [4.6, 2.6], 2, detail);
  field(part, [-7.4, 1.0], [4.2, 2.6], 3, detail);
  field(part, [7.4, 1.0], [4.2, 2.6], 1, detail);
  field(part, [-6.9, -5.6], [5.2, 1.9], 1, detail);
  field(part, [6.9, -5.6], [5.2, 1.9], 4, detail);
  for (const x of [-5.35, -6.15]) {
    const clog = new Part();
    clog.add('gloss', new SphereGeometry(1, pick(detail, 22, 13, 7), pick(detail, 14, 8, 5)), {
      at: [0, 0.3, 0.15],
      size: [0.34, 0.33, 0.7],
      colour: PAINT.yellow,
    });
    clog.add('gloss', new SphereGeometry(1, pick(detail, 16, 10, 6), pick(detail, 10, 6, 4)), {
      at: [0, 0.42, 0.72],
      size: [0.14, 0.18, 0.3],
      turn: [-0.6, 0, 0],
      colour: PAINT.yellow,
    });
    clog.add('matte', new SphereGeometry(1, pick(detail, 16, 10, 6), pick(detail, 10, 6, 4)), {
      at: [0, 0.54, -0.18],
      size: [0.23, 0.12, 0.32],
      colour: TIMBER,
    });
    put(part, clog, [x, 0.06, -2.2], 0.25);
  }
  for (const [x, z, y] of [
    [5.2, -2.3, 0],
    [5.95, -2.2, 0],
    [5.55, -2.25, 0.62],
  ] as const) {
    part.add('cloth', soft([0.62, 0.66, 0.5], 0.2, detail), {
      at: [x, 0.4 + y, z],
      turn: [0, x, 0],
      colour: '#e7dcc0',
    });
  }
  bushes(
    part,
    [
      [-9.6, -2.4, 0.6],
      [9.6, -2.4, 0.6],
      [-3.6, -6.4, 0.5],
      [3.6, -6.4, 0.5],
    ],
    detail,
  );
  return part;
}

/** Four sails, which lie flat here. The Ride's definition stands them up. */
function sails(detail: Detail): Part {
  const part = new Part();
  const colours = ['#d23f3a', '#f3b52f', '#3b7fc4', '#4d9b57'];
  for (let sail = 0; sail < 4; sail++) {
    const own = new Part();
    // The stock, with a lattice on one side and cloth stretched over it.
    beam(own, [0, 0, -0.2], [0, 0, -6.1], 0.24, TIMBER);
    const [near, far, wide] = [1.35, 5.35, 1.35];
    const colour = colours[sail] as string;
    for (const x of [0.32, wide]) beam(own, [x, 0, -near], [x, 0, -far], 0.09, CREAM);
    for (const z of [near, far]) beam(own, [-0.35, 0, -z], [wide + 0.05, 0, -z], 0.1, CREAM);
    const rungs = pick(detail, 9, 5, 0);
    for (let rung = 1; rung < rungs; rung++)
      beam(
        own,
        [-0.3, -0.015, -near - (rung / rungs) * (far - near)],
        [wide, -0.015, -near - (rung / rungs) * (far - near)],
        0.055,
        CREAM,
      );
    // The cloth bellies in the wind, and shows from both sides.
    const stripes = 6;
    const [across, along] = [pick(detail, 8, 4, 2), pick(detail, 4, 2, 1)];
    for (let stripe = 0; stripe < stripes; stripe++) {
      for (const side of [1, -1]) {
        own.add(
          'cloth',
          sheet(
            across,
            along,
            (u, v) => {
              const out = (stripe + v) / stripes;
              const belly = 0.13 * Math.sin(u * Math.PI) * Math.sin(out * Math.PI);
              return [
                0.36 + u * (wide - 0.41),
                0.045 + belly + side * 0.006,
                -near - 0.06 - out * (far - near - 0.12),
              ];
            },
            side < 0,
          ),
          { colour: stripe % 2 ? CREAM : colour },
        );
      }
    }
    if (detail < 2)
      for (let dot = 0; dot < 15; dot++)
        own.add('bulb', new SphereGeometry(0.06, 8, 6), {
          at: [0, 0.16, -0.9 - dot * 0.34],
          colour: PAINT.bulb,
        });
    // The pin that carries a bench.
    own.add('metal', new CylinderGeometry(0.11, 0.11, 0.75, pick(detail, 16, 10, 6)), {
      at: [0, 0.4, -5.9],
      colour: PAINT.steel,
    });
    own.add('gold', new CylinderGeometry(0.24, 0.24, 0.14, pick(detail, 20, 12, 7)), {
      at: [0, 0.17, -5.9],
      colour: PAINT.gold,
    });
    part.join(own, { turn: [0, -(sail * TURN) / 4, 0] });
  }
  // A flower on the hub.
  turned(
    part,
    'gloss',
    [
      [0.75, -0.2],
      [0.75, 0.2],
      [0.6, 0.27],
      [0, 0.27],
    ],
    DELFT,
    detail,
    { sides: 32, hoops: [[0.74, 0.2]] },
  );
  part.add('gloss', star(8, 0.62, 0.36, 0.07), {
    at: [0, 0.27, 0],
    turn: [-Math.PI / 2, 0, 0],
    colour: CREAM,
  });
  part.add('bulb', new SphereGeometry(0.24, pick(detail, 18, 11, 6), pick(detail, 12, 7, 4)), {
    at: [0, 0.34, 0],
    colour: '#ffd873',
  });
  return part;
}

/** A bench for four that hangs from its pin, under a fan of painted tulips. It faces +Z. */
function car(detail: Detail): Part {
  const part = new Part();
  part.add('metal', new CylinderGeometry(0.1, 0.1, 0.6, pick(detail, 16, 10, 6)), {
    at: [0, 0, -0.62],
    turn: LYING,
    colour: PAINT.steel,
  });
  part.add('gold', new CylinderGeometry(0.2, 0.2, 0.3, pick(detail, 20, 12, 7)), {
    at: [0, 0, -0.6],
    turn: LYING,
    colour: PAINT.gold,
  });
  // The back, shaped like the top of a Dutch house front.
  const back = smooth([
    [-1.36, -1.35],
    [-1.36, -0.55],
    [-1.12, -0.42],
    [-1.05, -0.12],
    [-0.72, -0.05],
    [-0.6, 0.2],
    [-0.3, 0.28],
    [0, 0.46],
    [0.3, 0.28],
    [0.6, 0.2],
    [0.72, -0.05],
    [1.05, -0.12],
    [1.12, -0.42],
    [1.36, -0.55],
    [1.36, -1.35],
  ]);
  part.add('gloss', cutout(back, 0.07, detail), { at: [0, 0, -0.56], colour: DELFT });
  const trimmed = smooth([
    [-1.24, -1.3],
    [-1.24, -0.62],
    [-1.0, -0.5],
    [-0.94, -0.22],
    [-0.64, -0.14],
    [-0.52, 0.1],
    [-0.26, 0.17],
    [0, 0.32],
    [0.26, 0.17],
    [0.52, 0.1],
    [0.64, -0.14],
    [0.94, -0.22],
    [1.0, -0.5],
    [1.24, -0.62],
    [1.24, -1.3],
  ]);
  part.add('gloss', cutout(trimmed, 0.02, detail), { at: [0, 0, -0.495], colour: '#fbfaf4' });
  if (detail < 2) {
    for (const [x, y, lean] of [
      [-0.55, -0.12, 0.5],
      [-0.28, 0.0, 0.25],
      [0, 0.08, 0],
      [0.28, 0.0, -0.25],
      [0.55, -0.12, -0.5],
    ] as const) {
      part.add(
        'gloss',
        cutout(
          smooth([
            [0, -0.11],
            [0.09, -0.04],
            [0.09, 0.1],
            [0.045, 0.05],
            [0, 0.12],
            [-0.045, 0.05],
            [-0.09, 0.1],
            [-0.09, -0.04],
          ]),
          0.02,
          detail,
        ),
        {
          at: [x, y, -0.475],
          turn: [0, 0, lean],
          colour: TULIPS[Math.round((x + 0.55) / 0.27)] ?? '#e2383c',
        },
      );
    }
    for (const x of [-1.15, 1.15])
      part.add('bulb', new SphereGeometry(0.055, 8, 6), {
        at: [x, -0.42, -0.45],
        colour: PAINT.bulb,
      });
  }
  part.add('gloss', rounded([2.74, 0.14, 0.85], 0.05, detail), {
    at: [0, -1.33, -0.14],
    colour: BRICK,
  });
  for (const side of [-1, 1]) {
    part.add('gloss', rounded([0.1, 0.62, 0.85], 0.04, detail), {
      at: [side * 1.33, -1.03, -0.14],
      colour: BRICK,
    });
    bar(
      part,
      'metal',
      [side * 0.14, 0.02, -0.62],
      [side * 1.2, -1.28, -0.62],
      0.045,
      PAINT.steel,
      detail,
    );
  }
  for (let seat = 0; seat < 4; seat++)
    put(
      part,
      chair(
        {
          shell: seat % 2 ? '#e2a52c' : '#c9372f',
          pad: CREAM,
          trim: DELFT,
          bar: 'harness',
          high: 0.98,
        },
        detail,
      ),
      [(seat - 1.5) * 0.62, -1.15, 0],
      Math.PI,
    );
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  sails: sails(detail),
  car: car(detail),
})) satisfies ModelSource;
