import { ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import chairlift from '../../../src/simulation/content/rides/chairlift.json' with { type: 'json' };
import { cutout, polygon, smooth, soft } from '../kit/buildings.ts';
import {
  PAINT,
  archway,
  bar,
  barrel,
  beam,
  bulb,
  finial,
  flag,
  lantern,
  planks,
  rounded,
  sheet,
  tube,
} from '../kit/fairground.ts';
import { bush, rock, tree } from '../kit/landscape.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { frontFence, gable, log, posts } from '../kit/rustic.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';

type Point = [number, number, number];

const [WAY_IN, WAY_OUT] = [-3, 3];
const CABLE = chairlift.motion.track.station;
const BLUE = chairlift.colour;
const DECK = 0.3;

/** A seat for two that hangs from the cable, which is at the origin. It faces -Z. */
function chair(detail: Detail): Part {
  const part = new Part();
  const seat = chairlift.motion.seats[0]?.y ?? -2.68;
  const round = pick(detail, 0.045, 0.045, 0.05);
  // The grip, with two small wheels.
  part.add('metal', soft([0.16, 0.2, 0.52], 0.03, detail), {
    at: [0, -0.02, 0],
    colour: PAINT.iron,
  });
  for (const z of [-0.17, 0.17]) {
    part.add('gold', new CylinderGeometry(0.095, 0.095, 0.2, pick(detail, 16, 9, 6)), {
      at: [0, 0.07, z],
      turn: [0, 0, Math.PI / 2],
      colour: PAINT.brass,
    });
  }
  // One arm comes down behind the seat, and then divides.
  part.add(
    'gloss',
    tube(
      [
        [0, -0.08, 0],
        [0, -0.45, 0.06],
        [0, -0.95, 0.42],
        [0, -1.55, 0.52],
      ],
      round,
      detail,
    ),
    { colour: PAINT.cream },
  );
  part.add(
    'gloss',
    tube(
      [
        [-0.86, seat + 0.05, 0.36],
        [-0.88, seat + 0.62, 0.42],
        [-0.74, seat + 0.98, 0.48],
        [0, seat + 1.12, 0.52],
        [0.74, seat + 0.98, 0.48],
        [0.88, seat + 0.62, 0.42],
        [0.86, seat + 0.05, 0.36],
      ],
      round,
      detail,
    ),
    { colour: PAINT.cream },
  );
  if (detail < 2) finialBall(part, [0, -1.5, 0.52], detail);
  for (const side of [-1, 1]) {
    part.add(
      'gloss',
      tube(
        [
          [side * 0.86, seat + 0.06, 0.38],
          [side * 0.86, seat - 0.12, 0.2],
          [side * 0.86, seat - 0.12, -0.26],
          [side * 0.86, seat + 0.1, -0.34],
        ],
        round,
        detail,
      ),
      { colour: PAINT.cream },
    );
    // Arm rests.
    part.add(
      'gloss',
      tube(
        [
          [side * 0.87, seat + 0.42, 0.4],
          [side * 0.88, seat + 0.36, 0.05],
          [side * 0.86, seat + 0.1, -0.32],
        ],
        round * 0.8,
        detail,
      ),
      { colour: PAINT.cream },
    );
    if (detail < 2)
      part.add('wood', soft([0.1, 0.05, 0.42], 0.02, detail), {
        at: [side * 0.88, seat + 0.42, 0.12],
        turn: [0.13, 0, 0],
        colour: '#b98550',
      });
  }
  // Slats: some red, some cream, that curve from the seat up the back.
  const slats = pick(detail, 13, 9, 5);
  for (let slat = 0; slat < slats; slat++) {
    const share = slat / (slats - 1);
    const isBack = share > 0.48;
    const s = isBack ? (share - 0.48) / 0.52 : share / 0.48;
    const [y, z, lean] = isBack
      ? [seat + 0.1 + s * 0.72, 0.27 + s * 0.14, 1.38]
      : [seat - 0.03 - 0.02 * Math.sin(s * Math.PI), -0.27 + s * 0.46, 0];
    part.add('gloss', soft([1.68, 0.05, pick(detail, 0.075, 0.105, 0.17)], 0.016, detail), {
      at: [0, y, z],
      turn: [-lean, 0, 0],
      colour: slat % 3 === 1 ? PAINT.cream : PAINT.red,
    });
  }
  // The bar in front of everybody's knees, and the rest for their feet.
  const lap = seat + 0.3;
  part.add(
    'metal',
    tube(
      [
        [-0.9, seat + 0.5, 0.36],
        [-0.9, lap + 0.05, -0.3],
        [-0.8, lap, -0.42],
        [0, lap, -0.45],
        [0.8, lap, -0.42],
        [0.9, lap + 0.05, -0.3],
        [0.9, seat + 0.5, 0.36],
      ],
      0.026,
      detail,
    ),
    { colour: PAINT.gold },
  );
  bar(part, 'metal', [0, lap, -0.45], [0, seat - 0.5, -0.55], 0.022, PAINT.gold, detail);
  bar(part, 'wood', [-0.62, seat - 0.5, -0.55], [0.62, seat - 0.5, -0.55], 0.04, '#b98550', detail);
  if (detail === 2) return part;
  // A painted heart on the back, with a bulb on each side of it.
  const heart = smooth([
    [0, -0.17],
    [0.19, 0.04],
    [0.13, 0.17],
    [0, 0.1],
    [-0.13, 0.17],
    [-0.19, 0.04],
  ]);
  part.add('gloss', cutout(heart, 0.03, detail), {
    at: [0, seat + 0.52, 0.42],
    turn: [0.19, 0, 0],
    colour: PAINT.gold,
  });
  for (const x of [-0.8, 0.8]) bulb(part, [x, seat + 1.02, 0.46], 0.05, detail);
  return part;
}

function finialBall(part: Part, at: Point, detail: Detail): void {
  part.add('gold', new SphereGeometry(0.075, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
    at,
    colour: PAINT.gold,
  });
}

/** A portal of steel at one end, with a row of wheels that the cable runs over. */
function portal(part: Part, x: number, detail: Detail): void {
  const out = Math.sign(x);
  for (const z of [-1.75, 1.75]) {
    part.add('gloss', new CylinderGeometry(0.13, 0.17, CABLE + 0.75, pick(detail, 16, 9, 6)), {
      at: [x, (CABLE + 0.75) / 2, z],
      colour: BLUE,
    });
    part.add('matte', new CylinderGeometry(0.34, 0.42, 0.3, pick(detail, 16, 9, 6)), {
      at: [x, 0.14, z],
      colour: '#c2bcae',
    });
    for (const y of [1.0, 2.4])
      part.add('gloss', new CylinderGeometry(0.17, 0.17, 0.12, pick(detail, 16, 9, 6)), {
        at: [x, y, z],
        colour: PAINT.cream,
      });
    bar(part, 'gloss', [x, CABLE + 0.05, z], [x, CABLE + 0.6, z * 0.62], 0.07, BLUE, detail);
  }
  part.add('gloss', soft([0.3, 0.28, 4.0], 0.05, detail), {
    at: [x, CABLE + 0.72, 0],
    colour: BLUE,
  });
  part.add('gold', soft([0.34, 0.05, 4.05], 0.02, detail), {
    at: [x, CABLE + 0.88, 0],
    colour: PAINT.gold,
  });
  // A frame that hangs from the beam with four wheels. They are above the grips of the chairs.
  bar(part, 'metal', [x, CABLE + 0.6, 0.42], [x, CABLE + 0.32, 0.42], 0.05, PAINT.iron, detail);
  part.add('metal', soft([1.5, 0.1, 0.08], 0.02, detail), {
    at: [x, CABLE + 0.32, 0.42],
    colour: PAINT.iron,
  });
  for (const dx of [-0.6, -0.2, 0.2, 0.6]) {
    part.add('metal', new CylinderGeometry(0.15, 0.15, 0.08, pick(detail, 20, 10, 6)), {
      at: [x + dx, CABLE + 0.2, 0.3],
      turn: [Math.PI / 2, 0, 0],
      colour: '#8d959c',
    });
    if (detail < 2)
      part.add('gold', new CylinderGeometry(0.05, 0.05, 0.11, 10), {
        at: [x + dx, CABLE + 0.2, 0.3],
        turn: [Math.PI / 2, 0, 0],
        colour: PAINT.brass,
      });
  }
  for (let index = 0; index < 9; index++) {
    bulb(part, [x + out * 0.17, CABLE + 0.72, -1.6 + index * 0.4], 0.055, detail);
  }
}

/** The hut that drives the cable: a mountain chalet with a balcony, shutters and window boxes. */
function chalet(part: Part, detail: Detail): void {
  const [x, z, width, depth] = [0, -3.05, 6.2, 2.0];
  const [front, back] = [z + depth / 2, z - depth / 2];
  part.box('matte', [width + 0.1, 0.9, depth + 0.1], { at: [x, 0.45, z], colour: '#cfc8b8' }, 0.7);
  if (detail < 2) {
    for (let stone = 0; stone < 22; stone++) {
      part.add('matte', soft([0.42, 0.24, 0.08], 0.03, detail), {
        at: [
          x - width / 2 + 0.35 + (stone % 11) * 0.55,
          0.28 + Math.floor(stone / 11) * 0.36,
          front + 0.06,
        ],
        colour: stone % 3 ? '#b3ab9a' : '#9d9484',
        vary: 0.1,
      });
    }
  }
  const rows = pick(detail, 9, 5, 2);
  const [low, high] = [0.9, 4.5];
  for (let row = 0; row < rows; row++) {
    const tall = (high - low) / rows;
    const y = low + (row + 0.5) * tall;
    for (const [size, at] of [
      [
        [width, tall - 0.02, 0.14],
        [x, y, front],
      ],
      [
        [width, tall - 0.02, 0.14],
        [x, y, back],
      ],
      [
        [0.14, tall - 0.02, depth],
        [x - width / 2, y, z],
      ],
      [
        [0.14, tall - 0.02, depth],
        [x + width / 2, y, z],
      ],
    ] as [Point, Point][]) {
      part.box('wood', size, { at, colour: '#a9703f', vary: 0.1 }, 1.2);
    }
  }
  gable(
    part,
    {
      left: x - width / 2 - 0.55,
      right: x + width / 2 + 0.55,
      front: front + 0.42,
      back: back - 0.35,
      eave: 4.35,
      ridge: 5.75,
      colour: '#8c3b2c',
      rows: 8,
    },
    detail,
  );
  // The gable ends.
  for (const side of [-1, 1]) {
    const face = polygon([
      [-depth / 2, 0],
      [depth / 2, 0],
      [0, 1.05],
    ]);
    part.add('wood', cutout(face, 0.1, detail), {
      at: [x + side * (width / 2) - (side > 0 ? 0.05 : -0.05), high - 0.02, z],
      turn: [0, (side * Math.PI) / 2, 0],
      colour: '#a9703f',
    });
  }
  for (const end of [-1, 1]) finial(part, [x + end * (width / 2 + 0.5), 5.75, z], 0.2, detail);
  // A balcony of cut-out boards, under three windows with shutters.
  const rail = front + 0.42;
  part.add('wood', soft([width + 0.3, 0.1, 0.55], 0.02, detail), {
    at: [x, 2.62, front + 0.22],
    colour: '#7a4f2b',
  });
  const boards = pick(detail, 25, 13, 1);
  for (let board = 0; board < boards; board++) {
    const at = x + ((board + 0.5) / boards - 0.5) * (width + 0.1);
    part.add('wood', soft([(width + 0.1) / boards - 0.05, 0.62, 0.05], 0.015, detail), {
      at: [at, 2.96, rail],
      colour: board % 2 ? '#c98f55' : '#b87c45',
    });
    if (detail === 0)
      part.add(
        'matte',
        cutout(
          smooth([
            [0, -0.07],
            [0.06, 0],
            [0, 0.07],
            [-0.06, 0],
          ]),
          0.02,
          detail,
        ),
        { at: [at, 3.0, rail + 0.02], colour: '#4a2f1b' },
      );
  }
  part.add('wood', soft([width + 0.36, 0.09, 0.14], 0.02, detail), {
    at: [x, 3.3, rail],
    colour: '#7a4f2b',
  });
  for (const dx of [-2.05, 0, 2.05]) {
    part.add('gloss', soft([0.92, 0.86, 0.08], 0.02, detail), {
      at: [x + dx, 3.82, front + 0.08],
      colour: PAINT.cream,
    });
    part.add('bulb', soft([0.76, 0.7, 0.09], 0.02, detail), {
      at: [x + dx, 3.82, front + 0.085],
      colour: '#ffcf7d',
    });
    // Lower windows and doors.
    part.add('gloss', soft([0.94, dx ? 0.94 : 1.75, 0.08], 0.02, detail), {
      at: [x + dx, dx ? 1.75 : 1.35, front + 0.08],
      colour: PAINT.cream,
    });
    part.add(dx ? 'bulb' : 'gloss', soft([0.78, dx ? 0.78 : 1.6, 0.09], 0.02, detail), {
      at: [x + dx, dx ? 1.75 : 1.32, front + 0.085],
      colour: dx ? '#ffcf7d' : PAINT.green,
    });
    if (detail === 2) continue;
    part.box('gloss', [0.05, 0.7, 0.11], { at: [x + dx, 3.82, front + 0.09], colour: PAINT.cream });
    for (const side of [-1, 1]) {
      part.add('gloss', soft([0.36, 0.88, 0.05], 0.015, detail), {
        at: [x + dx + side * 0.66, 3.82, front + 0.1],
        colour: PAINT.green,
      });
      if (dx)
        part.add('gloss', soft([0.36, 0.94, 0.05], 0.015, detail), {
          at: [x + dx + side * 0.67, 1.75, front + 0.1],
          colour: PAINT.green,
        });
    }
    for (const at of [-0.55, -0.18, 0.18, 0.55]) {
      bush(
        part,
        [x + dx + at, 3.32, rail + 0.03],
        0.16,
        detail,
        undefined,
        at < 0 ? '#e4574a' : '#e98ba3',
      );
    }
  }
}

/** A marmot with a scarf, who stands on a rock and points the way. */
function marmot(part: Part, [x, y, z]: Point, turn: number, detail: Detail): void {
  const form = blend(
    0.07,
    egg([0, 0.45, 0], [0.27, 0.42, 0.23]),
    ball([0, 0.98, -0.02], 0.2),
    egg([0, 0.92, -0.2], [0.11, 0.09, 0.11]),
    mirrored(ball([0.15, 1.13, 0.04], 0.055)),
    limb([0.22, 0.68, -0.04], [0.52, 0.86, -0.12], 0.075, 0.055),
    limb([-0.22, 0.66, -0.04], [-0.24, 0.44, -0.24], 0.075, 0.055),
    mirrored(egg([0.15, 0.04, -0.1], [0.1, 0.06, 0.18])),
    limb([0, 0.15, 0.2], [0, 0.08, 0.5], 0.09, 0.05),
  );
  const own = new Part();
  own.add(
    'matte',
    sculpt(
      form,
      [-0.45, -0.06, -0.42],
      [0.65, 1.28, 0.62],
      pick(detail, 0.042, 0.075, 0.15),
      (px, py, pz) => {
        if (Math.hypot(px, py - 0.96, pz + 0.31) < 0.045) return '#1b1512';
        if (Math.hypot(Math.abs(px) - 0.09, py - 1.03, pz + 0.18) < 0.035) return '#1b1512';
        if (pz < -0.12 && (py < 0.7 || (py > 0.82 && Math.hypot(px, py - 0.9) < 0.11)))
          return '#e0c193';
        return '#94683f';
      },
    ),
  );
  own.add('cloth', new TorusGeometry(0.17, 0.06, pick(detail, 10, 6, 4), pick(detail, 22, 12, 7)), {
    at: [0, 0.79, -0.02],
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.red,
  });
  own.add('cloth', soft([0.11, 0.34, 0.05], 0.02, detail), {
    at: [0.12, 0.62, -0.22],
    turn: [0.15, 0, 0.15],
    colour: PAINT.red,
  });
  part.join(own, { at: [x, y, z], turn: [0, turn, 0], size: 1.1 });
}

function station(detail: Detail): Part {
  const part = new Part();
  part.add('matte', rounded([14.6, 0.14, 8.6], 0.05, detail), {
    at: [0, 0.03, 0],
    colour: '#b9b29f',
  });
  // A low deck, so that the seats arrive at the right height for sitting down.
  planks(part, [0, DECK, 0.75], [10.4, 5.1], '#c89a63', detail);
  part.box('wood', [10.5, DECK - 0.06, 5.2], {
    at: [0, (DECK - 0.06) / 2, 0.75],
    colour: '#7a5233',
  });
  for (const [x, colour] of [
    [-3.4, PAINT.green],
    [3.4, PAINT.blue],
  ] as const) {
    // Where to stand, and where to step away.
    part.box('gloss', [1.9, 0.02, 1.8], { at: [x, DECK + 0.01, 0], colour });
    part.box('gloss', [1.7, 0.025, 1.6], { at: [x, DECK + 0.011, 0], colour: '#d6ab74' });
    if (detail === 2) continue;
    for (const dx of [-0.42, 0.42]) {
      for (const dz of [-0.08, 0.08]) {
        part.add(
          'gloss',
          cutout(
            smooth([
              [0, -0.15],
              [0.055, -0.05],
              [0.06, 0.1],
              [0, 0.16],
              [-0.06, 0.1],
              [-0.045, -0.05],
            ]),
            0.012,
            detail,
          ),
          {
            at: [x + dz, DECK + 0.022, dx],
            turn: [-Math.PI / 2, 0, -Math.PI / 2],
            colour,
          },
        );
      }
    }
  }
  part.box('gloss', [10.2, 0.02, 0.1], { at: [0, DECK + 0.01, 1.3], colour: PAINT.yellow });
  for (const x of [-5.4, 5.4]) portal(part, x, detail);
  chalet(part, detail);

  // A shingle roof on posts over the deck, high enough for the chairs and their arms.
  posts(part, [-3.6, 0, 3.6], [1.75, 2.95], { top: 4.35, thick: 0.2 }, detail);
  gable(
    part,
    {
      left: -4.5,
      right: 4.5,
      front: 3.5,
      back: 1.2,
      eave: 4.42,
      ridge: 5.35,
      colour: '#8c3b2c',
      rows: 6,
    },
    detail,
  );
  log(part, [0, 5.4, 2.35], 9.6, 0.12, 0, detail);
  for (const x of [-1.8, 1.8]) lantern(part, [x, 3.9, 2.35], 0.42, detail);
  // The sign: a mountain with snow on it, and a chair going up.
  const [y, z] = [4.95, 3.62];
  part.add('wood', rounded([3.5, 1.2, 0.12], 0.06, detail), { at: [0, y, z], colour: '#c69a63' });
  part.add('gloss', rounded([3.2, 0.94, 0.14], 0.05, detail), {
    at: [0, y, z + 0.01],
    colour: BLUE,
  });
  if (detail < 2) {
    part.add(
      'gloss',
      cutout(
        polygon([
          [-1.5, -0.42],
          [-0.8, 0.12],
          [-0.45, -0.1],
          [0.15, 0.4],
          [0.75, -0.08],
          [1.05, 0.1],
          [1.5, -0.42],
        ]),
        0.03,
        detail,
      ),
      { at: [0, y, z + 0.08], colour: '#4f8a55' },
    );
    part.add(
      'gloss',
      cutout(
        polygon([
          [-0.17, 0.13],
          [0.15, 0.4],
          [0.47, 0.14],
          [0.32, 0.05],
          [0.18, 0.18],
          [0.02, 0.04],
        ]),
        0.04,
        detail,
      ),
      { at: [0, y, z + 0.085], colour: PAINT.white },
    );
    bar(
      part,
      'metal',
      [-1.45, y - 0.12, z + 0.15],
      [1.45, y + 0.34, z + 0.15],
      0.016,
      PAINT.cream,
      detail,
    );
    for (const x of [-0.85, 0.95]) {
      bar(
        part,
        'metal',
        [x, y + 0.11 + x * 0.16, z + 0.15],
        [x, y - 0.06 + x * 0.16, z + 0.15],
        0.014,
        PAINT.cream,
        detail,
      );
      part.add('gloss', soft([0.24, 0.07, 0.03], 0.012, detail), {
        at: [x, y - 0.09 + x * 0.16, z + 0.16],
        colour: PAINT.red,
      });
    }
    for (let index = 0; index < 12; index++) {
      bulb(part, [-1.68 + index * 0.305, y + 0.64, z], 0.045, detail);
      bulb(part, [-1.68 + index * 0.305, y - 0.64, z], 0.045, detail);
    }
  }
  // A garden with rocks and small pines, a guide, and skis against the wall.
  marmot(part, [0, 0.72, 3.55], Math.PI - 0.2, detail);
  rock(part, [0, 0.3, 3.55], [0.68, 0.56, 0.5], detail, ['#8f8b82', '#b2ada2']);
  for (const [x, z_, tall] of [
    [-6.6, 3.4, 3.2],
    [6.5, 3.2, 3.6],
    [-6.5, -3.5, 4.2],
    [6.6, -3.4, 3.8],
  ] as const) {
    tree(part, 'pine', [x, 0.05, z_], tall, detail);
    rock(part, [x + 0.55, 0.12, z_ - 0.3], 0.26, detail === 0 ? 1 : 2, ['#8f8b82', '#b2ada2']);
    bush(part, [x - 0.45, 0.08, z_ + 0.3], 0.26, detail, undefined, '#7d8fd6');
  }
  if (detail < 2) {
    for (const [index, colour] of [PAINT.red, PAINT.yellow, PAINT.teal].entries()) {
      for (const side of [0, 0.13]) {
        part.add('gloss', soft([0.09, 1.75, 0.03], 0.01, detail), {
          at: [3.4 + index * 0.45 + side, 1.18, -1.82],
          turn: [0.1, 0, 0.03],
          colour,
        });
      }
    }
    barrel(part, [-3.9, DECK, -1.62], 0.62, detail);
    beam(part, [4.6, 0, 3.3], [4.6, 1.5, 3.3], 0.1, '#7a5233');
    part.add('bulb', new ConeGeometry(0.1, 0.16, 6), { at: [4.6, 1.6, 3.3], colour: PAINT.bulb });
  }
  flag(part, [-7.0, 0, -3.95], 6.2, PAINT.red, detail);
  // Bunting between the portals, which is above all the chairs.
  const line = (share: number): Point => [
    -5.2 + share * 10.4,
    CABLE + 0.95 - 0.12 * Math.sin(share * Math.PI),
    1.95,
  ];
  if (detail < 2) {
    part.add(
      'cloth',
      tube(
        Array.from({ length: 9 }, (_, index) => line(index / 8)),
        0.014,
        detail,
      ),
      { colour: PAINT.cream },
    );
    for (let index = 0; index < 24; index++) {
      const [x, y_, z_] = line((index + 0.5) / 24);
      for (const flip of [false, true]) {
        part.add(
          'cloth',
          sheet(1, 1, (u, v) => [x + (u - 0.5) * 0.26 * (1 - v), y_ - v * 0.3, z_], flip),
          { colour: [PAINT.red, PAINT.yellow, PAINT.teal][index % 3] ?? PAINT.red },
        );
      }
    }
  }
  frontFence(part, 7.25, [1.9, 4.3], [WAY_IN, WAY_OUT], detail);
  archway(part, [WAY_IN, 0, 4.3], true, detail);
  archway(part, [WAY_OUT, 0, 4.3], false, detail);
  return part;
}

export default {
  build: (detail) => ({ static: station(detail), chair: chair(detail) }),
  shading: 0.55,
  isApart: true,
} satisfies ModelSource;
