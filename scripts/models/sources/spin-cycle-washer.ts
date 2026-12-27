import { CylinderGeometry, Path, Shape, TorusGeometry } from 'three';
import { skin, turned } from '../kit/boats.ts';
import { cutout } from '../kit/buildings.ts';
import type { Point } from '../kit/coaster.ts';
import { PAINT, bar, rounded, tube } from '../kit/fairground.ts';
import { sock, suds } from '../kit/laundry.ts';
import { lettering } from '../kit/letters.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob } from '../kit/round.ts';

/** A washing machine as big as a house, with its door open. The train goes in for a wash. */
const [WHITE, BLUE, PINK, STEEL, YELLOW, MINT] = [
  '#f6fafc',
  '#2f9fd8',
  '#ff8fb8',
  '#c3ced8',
  '#ffd23f',
  '#7fd8c0',
];
/** The drum: the height of its middle, and its radius. */
const [MIDDLE, DRUM] = [4.75, 2.75];
/** The machine stands between these places along the track. The door opens towards +Z. */
const [BACK, FRONT] = [-5.7, 0.1];
const [HALF, TALL] = [4.9, 10.9];

function cabinet(part: Part, detail: Detail): void {
  const round = 0.55;
  const face = new Shape();
  face.moveTo(-HALF + round, 0.35);
  face.lineTo(HALF - round, 0.35);
  face.quadraticCurveTo(HALF, 0.35, HALF, 0.35 + round);
  face.lineTo(HALF, TALL - round);
  face.quadraticCurveTo(HALF, TALL, HALF - round, TALL);
  face.lineTo(-HALF + round, TALL);
  face.quadraticCurveTo(-HALF, TALL, -HALF, TALL - round);
  face.lineTo(-HALF, 0.35 + round);
  face.quadraticCurveTo(-HALF, 0.35, -HALF + round, 0.35);
  const hole = new Path();
  hole.absarc(0, MIDDLE, DRUM + 0.12, 0, Math.PI * 2, true);
  face.holes.push(hole);
  part.add('gloss', cutout(face, FRONT - BACK, detail), { at: [0, 0, BACK], colour: WHITE });
  for (const x of [-1, 1]) {
    for (const z of [BACK + 0.8, FRONT - 0.8]) {
      part.add('gloss', new CylinderGeometry(0.42, 0.5, 0.45, pick(detail, 20, 10, 6)), {
        at: [x * (HALF - 0.8), 0.22, z],
        colour: '#5b6a78',
      });
    }
  }
  // The drum has holes, and three ribs to turn the washing over. It stands still, for the train.
  part.add(
    'metal',
    skin(
      pick(detail, 56, 28, 14),
      3,
      (u, v) => {
        const angle = u * Math.PI * 2;
        const radius = DRUM + (v === 0 || v === 1 ? 0.1 : 0);
        return [
          Math.sin(angle) * radius,
          MIDDLE + Math.cos(angle) * radius,
          BACK + (FRONT - BACK) * v,
        ];
      },
      [0, MIDDLE, (BACK + FRONT) / 2],
      true,
    ),
    { colour: STEEL },
  );
  if (detail < 2) {
    const count = pick(detail, 22, 12, 0);
    for (let row = 0; row < 7; row++) {
      for (let index = 0; index < count; index++) {
        const angle = ((index + (row % 2) / 2) / count) * Math.PI * 2;
        part.add('matte', new CylinderGeometry(0.11, 0.11, 0.03, pick(detail, 10, 6, 4)), {
          at: [
            Math.sin(angle) * (DRUM - 0.005),
            MIDDLE + Math.cos(angle) * (DRUM - 0.005),
            BACK + 0.8 + row * 0.72,
          ],
          turn: [0, 0, -angle],
          colour: '#4c5a68',
        });
      }
    }
  }
  for (const angle of [0.75, Math.PI * 2 - 0.75]) {
    part.add('gloss', blob(detail, 18), {
      at: [
        Math.sin(angle) * (DRUM - 0.05),
        MIDDLE + Math.cos(angle) * (DRUM - 0.05),
        (BACK + FRONT) / 2,
      ],
      turn: [0, 0, -angle],
      size: [0.34, 0.3, 2.5],
      colour: BLUE,
    });
  }
  // Rings of rubber and steel round both ends, and a ring of light.
  for (const [z, face] of [
    [FRONT, 1],
    [BACK, -1],
  ] as const) {
    const sides = pick(detail, 64, 32, 16);
    part.add('gloss', new TorusGeometry(DRUM + 0.16, 0.2, pick(detail, 10, 6, 4), sides), {
      at: [0, MIDDLE, z + face * 0.02],
      colour: '#5b6a78',
    });
    part.add('metal', new TorusGeometry(DRUM + 0.5, 0.13, pick(detail, 8, 6, 4), sides), {
      at: [0, MIDDLE, z + face * 0.02],
      colour: STEEL,
    });
    part.add('glow', new TorusGeometry(DRUM + 0.72, 0.055, 6, sides), {
      at: [0, MIDDLE, z + face * 0.03],
      colour: '#8fdcff',
    });
  }
}

/** Waves and bubbles painted on both sides, so that no wall is plain. */
function sides(part: Part, detail: Detail): void {
  const long = FRONT - BACK - 1.1;
  const middle = (FRONT + BACK) / 2;
  for (const side of [-1, 1]) {
    for (const [index, colour] of [BLUE, '#7cc8ea', '#cdeaf6'].entries()) {
      const wave = new Shape();
      const steps = pick(detail, 28, 14, 7);
      const foot = 0.95;
      wave.moveTo(-long / 2, foot);
      wave.lineTo(long / 2, foot);
      for (let step = steps; step >= 0; step--) {
        const share = step / steps;
        wave.lineTo(
          (share - 0.5) * long,
          1.7 + index * 0.85 + 0.3 * Math.sin(share * 9.5 + index * 1.9),
        );
      }
      part.add('gloss', cutout(wave, 0.05 - index * 0.013, detail), {
        at: [side * (HALF - 0.005), 0, middle],
        turn: [0, (side * Math.PI) / 2, 0],
        colour,
      });
    }
    const bubbles = [
      [-1.6, 5.2, 0.55],
      [0.3, 6.3, 0.85],
      [1.7, 4.8, 0.42],
      [-0.5, 8.1, 0.5],
      [1.5, 8.6, 0.68],
      [-1.8, 9.4, 0.36],
      [-1.5, 7.1, 0.3],
    ] as const;
    for (const [index, [z, y, size]] of bubbles.entries()) {
      part.add('gloss', blob(detail, 26), {
        at: [side * HALF, y, middle + z],
        size: [0.14, size, size],
        colour: ['#a9dcf3', '#ffc2d8', '#cdeaf6'][index % 3] as string,
      });
      if (detail < 2) {
        part.add('gloss', blob(detail, 12), {
          at: [side * (HALF + 0.13), y + size * 0.42, middle + z + size * 0.36],
          size: [0.04, size * 0.2, size * 0.2],
          colour: '#ffffff',
        });
      }
    }
  }
}

/** The controls, on the front and on the back. */
function controls(part: Part, face: 1 | -1, detail: Detail): void {
  const own = new Part();
  const sides = pick(detail, 32, 16, 8);
  own.add('gloss', rounded([8.9, 1.9, 0.2], 0.09, detail), { at: [0, 9.55, 0], colour: BLUE });
  own.add('gloss', rounded([3.5, 1.25, 0.12], 0.05, detail), {
    at: [0, 9.6, 0.1],
    colour: '#16314a',
  });
  own.join(
    lettering('SPIN', { high: 0.72, colour: '#8fffd8', material: 'glow', deep: 0.05 }, detail),
    { at: [0, 9.24, 0.16] },
  );
  for (const [x, colour, turn] of [
    [-3.35, YELLOW, 0.7],
    [3.35, PINK, -1.1],
  ] as const) {
    const dial = new Part();
    dial.add('gloss', new CylinderGeometry(0.52, 0.6, 0.3, sides), {
      turn: [Math.PI / 2, 0, 0],
      colour,
    });
    dial.box('gloss', [0.13, 0.42, 0.1], { at: [0, 0.24, 0.16], colour: WHITE });
    own.join(dial, { at: [x, 9.5, 0.2], turn: [0, 0, turn] });
    if (detail === 2) continue;
    for (let mark = 0; mark < 9; mark++) {
      const angle = ((mark - 4) / 4) * 2.3;
      own.add('bulb', blob(detail, 9), {
        at: [x + Math.sin(angle) * 0.8, 9.5 + Math.cos(angle) * 0.8, 0.11],
        size: 0.055,
        colour: PAINT.bulb,
      });
    }
  }
  if (detail < 2) {
    for (const [index, x] of [-2.15, 2.15].entries()) {
      for (const y of [9.25, 9.85]) {
        own.add('gloss', rounded([0.4, 0.34, 0.14], 0.05, detail), {
          at: [x, y, 0.14],
          colour: [MINT, WHITE][(index + (y > 9.5 ? 1 : 0)) % 2] as string,
        });
      }
    }
  }
  // The drawer for the soap has been left open, and the foam is coming out.
  own.add('gloss', rounded([2.3, 0.72, 0.9], 0.08, detail), {
    at: [-3.2, 8.05, 0.3],
    colour: WHITE,
  });
  suds(own, [-3.2, 8.3, 0.35], [0.85, 0.42], pick(detail, 26, 14, 5), 0.24, detail);
  part.join(own, {
    at: [0, 0, face > 0 ? FRONT + 0.02 : BACK - 0.02],
    turn: [0, face > 0 ? 0 : Math.PI, 0],
  });
}

/** The round glass door, wide open beside the track. */
function door(part: Part, detail: Detail): void {
  const own = new Part();
  const sides = pick(detail, 60, 30, 14);
  const radius = 2.75;
  own.add('gloss', new TorusGeometry(radius - 0.35, 0.36, pick(detail, 12, 8, 5), sides), {
    size: [1, 1, 0.7],
    colour: WHITE,
  });
  own.add('metal', new TorusGeometry(radius - 0.72, 0.1, 6, sides), {
    at: [0, 0, 0.12],
    colour: STEEL,
  });
  // The glass bulges towards the drum.
  own.add('glass', blob(detail, 36), {
    at: [0, 0, 0.02],
    size: [radius - 0.68, radius - 0.68, 0.5],
    colour: '#bfe8fa',
  });
  own.add('gloss', rounded([0.4, 1.3, 0.3], 0.1, detail), {
    at: [-radius + 0.35, 0, -0.32],
    colour: BLUE,
  });
  part.join(own, { at: [3.75, MIDDLE, FRONT + 0.3 + radius], turn: [0, -Math.PI / 2, 0] });
  for (const y of [-0.8, 0.8]) {
    part.add('metal', rounded([0.5, 0.42, 0.7], 0.08, detail), {
      at: [3.72, MIDDLE + y, FRONT + 0.28],
      colour: STEEL,
    });
  }
}

/** A bottle of something that smells of flowers. */
function bottle(part: Part, detail: Detail): void {
  const sides = pick(detail, 36, 18, 9);
  turned(
    part,
    [
      [
        PINK,
        [
          [0, 0],
          [0.8, 0],
          [0.95, 0.12],
          [0.98, 1.0],
        ],
      ],
      [
        WHITE,
        [
          [0.98, 1.0],
          [0.98, 2.1],
        ],
      ],
      [
        PINK,
        [
          [0.98, 2.1],
          [0.9, 2.7],
          [0.5, 3.3],
          [0.4, 3.5],
        ],
      ],
      [
        YELLOW,
        [
          [0.5, 3.45],
          [0.5, 4.0],
          [0.4, 4.08],
          [0, 4.08],
        ],
      ],
    ],
    sides,
    { at: [-4.2, 0.05, 3.3], size: [1.05, 1.1, 0.85], turn: [0, 0.35, 0] },
  );
  if (detail === 2) return;
  // A flower on the label.
  for (const angle of [0.35, -1.0]) {
    const own = new Part();
    for (let petal = 0; petal < 6; petal++) {
      const turn = (petal / 6) * Math.PI * 2;
      own.add('gloss', blob(detail, 12), {
        at: [Math.sin(turn) * 0.27, Math.cos(turn) * 0.27, 0],
        size: [0.17, 0.17, 0.05],
        colour: BLUE,
      });
    }
    own.add('gloss', blob(detail, 12), {
      at: [0, 0, 0.02],
      size: [0.14, 0.14, 0.06],
      colour: YELLOW,
    });
    part.join(own, {
      at: [-4.2 + Math.sin(angle) * 1.02, 1.75, 3.3 + Math.cos(angle) * 0.86],
      turn: [0, angle, 0],
    });
  }
}

/** A bath duck, which must have been in somebody's pocket. */
function duck(part: Part, at: Point, turn: number, size: number, detail: Detail): void {
  const own = new Part();
  own.add('gloss', blob(detail, 24), { at: [0, 0.42, 0], size: [0.6, 0.45, 0.8], colour: YELLOW });
  own.add('gloss', blob(detail, 20), {
    at: [0, 0.62, -0.62],
    turn: [0.6, 0, 0],
    size: [0.3, 0.16, 0.36],
    colour: YELLOW,
  });
  own.add('gloss', blob(detail, 24), { at: [0, 1.08, 0.38], size: 0.42, colour: YELLOW });
  own.add('gloss', blob(detail, 14), {
    at: [0, 1.0, 0.8],
    size: [0.2, 0.07, 0.2],
    colour: '#ff8a2a',
  });
  for (const side of [-1, 1]) {
    own.add('gloss', blob(detail, 16), {
      at: [side * 0.55, 0.5, -0.08],
      turn: [0.2, 0, 0],
      size: [0.12, 0.25, 0.45],
      colour: '#ffbf1f',
    });
    own.add('gloss', blob(detail, 10), {
      at: [side * 0.22, 1.2, 0.7],
      size: 0.07,
      colour: '#20242c',
    });
  }
  part.join(own, { at, turn: [0, turn, 0], size });
}

function build(detail: Detail): Part {
  const part = new Part();
  part.box('matte', [10.8, 0.12, 11.7], { at: [0, 0.03, 0], colour: '#cfe3ec' }, 2);
  // Bathroom tiles.
  if (detail < 2) {
    for (let x = 0; x < 9; x++) {
      for (let z = 0; z < 10; z++) {
        if ((x + z) % 2) continue;
        part.box('gloss', [1.12, 0.03, 1.1], {
          at: [(x - 4) * 1.18, 0.1, (z - 4.5) * 1.15],
          colour: '#8fcbe6',
        });
      }
    }
  }
  cabinet(part, detail);
  sides(part, detail);
  controls(part, 1, detail);
  controls(part, -1, detail);
  door(part, detail);
  bottle(part, detail);
  // Foam piles up in front of the machine and on its top.
  for (const [x, z, spread, tall] of [
    [-3.1, 1.0, 1.0, 0.8],
    [2.9, 1.0, 0.8, 0.5],
    [-3.2, -5.85, 0.7, 0.5],
    [4.3, 3.6, 0.9, 0.7],
  ] as const) {
    suds(part, [x, 0.1, z], [spread, tall], pick(detail, 30, 16, 5), 0.32, detail);
  }
  suds(part, [0.6, TALL - 0.05, -2.8], [2.9, 0.75], pick(detail, 72, 40, 12), 0.55, detail);
  duck(part, [1.0, TALL + 0.55, -2.4], 0.4, 1.25, detail);
  // A line across the top corner, with the last things to dry.
  const [left, right]: [Point, Point] = [
    [-4.6, 13.2, -0.7],
    [4.6, 13.2, -0.7],
  ];
  for (const [x, , z] of [left, right])
    bar(part, 'gloss', [x, TALL - 0.1, z], [x, 13.35, z], 0.1, PINK, detail);
  const line = (share: number): Point => [
    left[0] + (right[0] - left[0]) * share,
    13.2 - Math.sin(share * Math.PI) * 0.4,
    -0.7,
  ];
  part.add(
    'cloth',
    tube(
      Array.from({ length: 9 }, (_, index) => line(index / 8)),
      0.035,
      detail,
    ),
    {
      colour: WHITE,
    },
  );
  for (const [index, colours] of (
    [
      [PINK, WHITE],
      [YELLOW, BLUE],
      [MINT, '#e8503a'],
      [BLUE, WHITE],
      ['#e8503a', YELLOW],
      [WHITE, PINK],
    ] as const
  ).entries()) {
    sock(part, line((index + 0.75) / 6.5), Math.PI / 2 + (index % 2) * 0.2, 1.5, colours, detail);
  }
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.4,
} satisfies ModelSource;
