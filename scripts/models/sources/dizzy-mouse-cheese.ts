import { CylinderGeometry, TorusGeometry } from 'three';
import { CHEDDAR, holed, melt, mouse } from '../kit/cheese.ts';
import type { MouseLook } from '../kit/cheese.ts';
import { cowl } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { bulb, lathe } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { carve, sculpt } from '../kit/sculpt.ts';
import type { Form } from '../kit/sculpt.ts';

/** Half of an enormous cheese on a plate, with a hole that is just big enough for a train. */
const [RED, BLUE, WHITE] = [CHEDDAR.rind, '#2f73c8', '#f7f5ee'];
const [FOOT, TOP, ROUND] = [0.5, 8.6, 5.25];
/** Middle of the way through. The rails climb a little towards +Z. */
const HOLE: readonly [y: number, radius: number] = [4.15, 2.35];

const HOLES: readonly (readonly [...Point, number])[] = [
  [-3.2, 7.2, 4.5, 0.75],
  [3.1, 6.9, 4.4, 0.95],
  [3.5, 3.0, 4.0, 0.7],
  [-3.6, 4.6, 4.0, 0.6],
  [-3.1, 1.6, 4.4, 0.65],
  [3.2, 7.3, -4.4, 0.75],
  [-3.2, 6.8, -4.4, 0.95],
  [-3.7, 3.4, -3.9, 0.65],
  [3.5, 4.7, -4.0, 0.55],
  [3.0, 1.6, -4.4, 0.6],
  [-3.2, 8.7, 1.6, 0.85],
  [3.3, 8.7, 0.2, 0.7],
  [2.2, 8.7, 2.8, 0.5],
  [-1.6, 8.8, -3.0, 0.7],
  [2.6, 8.7, -2.6, 0.55],
  [5.3, 5.8, 0.6, 0.85],
  [5.2, 2.6, -1.0, 0.6],
  [-5.2, 5.6, -0.8, 0.8],
  [-5.2, 2.7, 1.2, 0.7],
];

/** The cheese has been cut flat at the two ends that the track goes through. */
function cheese(part: Part, detail: Detail): void {
  const cut = 4.3;
  const solid: Form = (x, y, z) => {
    const round = Math.hypot(x, z) - ROUND;
    const edge = 0.35;
    const [a, b] = [Math.max(round, Math.abs(z) - cut) + edge, Math.max(FOOT - y, y - TOP) + edge];
    return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - edge;
  };
  const way: Form = (x, y, z) => {
    // Rounded, but with a flat bed below the rails.
    const middle = HOLE[0] + 0.07 * z;
    return Math.hypot(x, (y - middle) * (y < middle ? 0.92 : 1)) - HOLE[1];
  };
  const cell = pick(detail, 0.15, 0.34, 0.8);
  part.add(
    'gloss',
    sculpt(
      holed(carve(0.25, solid, way), HOLES),
      [-5.8, 0, -4.9],
      [5.8, 9.2, 4.9],
      cell,
      (x, y, z) => {
        const hole = Math.min(
          way(x, y, z),
          ...HOLES.map(([a, b, c, r]) => Math.hypot(x - a, y - b, z - c) - r),
        );
        // Red wax covers the round outside.
        const wax = melt(CHEDDAR.inside, RED, Math.hypot(x, z) - ROUND + 0.16);
        return melt(CHEDDAR.hole, wax, hole - 0.1);
      },
    ),
  );
}

const MICE: readonly MouseLook[] = [
  { fur: '#8d98a8', belly: '#e6eaef', scarf: BLUE },
  { fur: '#b58a62', belly: '#f3e2c8', scarf: '#3fa35a' },
  { fur: '#f1ede6', belly: '#ffffff', scarf: RED },
];

function build(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 72, 36, 16);
  // A dinner plate with a blue rim.
  for (const [colour, points] of [
    [
      WHITE,
      [
        [0, 0.38],
        [4.7, 0.38],
        [5.2, 0.46],
      ],
    ],
    [
      BLUE,
      [
        [5.2, 0.46],
        [5.6, 0.55],
      ],
    ],
    [
      WHITE,
      [
        [5.6, 0.55],
        [5.92, 0.62],
        [5.95, 0.56],
        [5.0, 0.12],
        [3.4, 0.02],
      ],
    ],
  ] as const) {
    part.add('gloss', lathe([...points].reverse(), sides), { colour });
  }
  cheese(part, detail);
  // The biggest mouse sits on the top and guards its dinner.
  const seat: Point = [0.1, TOP - 0.12, -0.2];
  mouse(part, MICE[0] as MouseLook, { at: seat, turn: [0, 0.35, 0], size: 4.0 }, detail, true);
  const bite = new Part();
  bite.add(
    'gloss',
    cowl(
      [
        [0, 0.02, -0.4, 0.4],
        [0.5, 0.26, -0.4, 0.4],
        [1.0, 0.5, -0.4, 0.4],
      ],
      detail,
      7,
    ),
    { colour: CHEDDAR.inside },
  );
  part.join(bite, { at: [0.6, TOP + 2.2, 0.75], turn: [-0.15, 0.35, 0], size: 1.15 });
  for (const [index, [x, y, z, turn, size]] of (
    [
      [3.1, 6.35, 4.1, 0.2, 1.05],
      [-3.2, 6.25, -4.1, Math.PI + 0.2, 1.05],
      [5.0, 5.35, 0.6, Math.PI / 2, 0.95],
      [-3.1, 8.25, 1.7, -0.7, 1.35],
      [-4.4, 0.5, 4.0, 0.7, 1.2],
      [4.5, 0.5, -3.9, 2.2, 1.2],
    ] as const
  ).entries()) {
    if (detail === 2 && index > 3) continue;
    mouse(
      part,
      MICE[(index + 1) % 3] as MouseLook,
      { at: [x, y, z], turn: [0, turn, 0], size },
      detail === 0 ? 0 : 2,
      index % 2 === 0,
    );
  }
  // Crackers lean on the side, and crumbs lie on the plate.
  for (const [x, z, turn, lean] of [
    [4.75, 2.9, 0.9, 0.35],
    [-4.7, -2.9, 0.9 + Math.PI, 0.35],
  ] as const) {
    const own = new Part();
    own.add('matte', new CylinderGeometry(1.15, 1.15, 0.16, pick(detail, 30, 16, 8)), {
      turn: [Math.PI / 2, 0, 0],
      colour: '#d9a35c',
    });
    if (detail < 2) {
      for (let dot = 0; dot < 7; dot++) {
        const reach = dot === 0 ? 0 : 0.6;
        const angle = (dot / 6) * Math.PI * 2;
        own.add('matte', new CylinderGeometry(0.07, 0.07, 0.18, 9), {
          at: [Math.sin(angle) * reach, Math.cos(angle) * reach, 0],
          turn: [Math.PI / 2, 0, 0],
          colour: '#8f6230',
        });
      }
    }
    part.join(own, { at: [x, 1.5, z], turn: [-lean, turn, 0] });
  }
  // Lights go round both mouths of the hole, for the night.
  for (const end of [-1, 1]) {
    const z = end * 4.34;
    const middle = HOLE[0] + 0.07 * z;
    part.add('gloss', new TorusGeometry(HOLE[1] + 0.12, 0.13, 8, pick(detail, 48, 24, 12)), {
      at: [0, middle, z],
      colour: '#e8a427',
    });
    if (detail === 2) continue;
    for (let index = 0; index < 18; index++) {
      const angle = (index / 18) * Math.PI * 2;
      const at: Point = [
        Math.sin(angle) * (HOLE[1] + 0.12),
        middle + Math.cos(angle) * (HOLE[1] + 0.12),
        z + end * 0.13,
      ];
      bulb(part, at, 0.09, detail);
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.5,
} satisfies ModelSource;
