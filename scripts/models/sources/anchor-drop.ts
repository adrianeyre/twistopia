import { CylinderGeometry, SphereGeometry } from 'three';
import { polygon } from '../kit/buildings.ts';
import {
  PAINT,
  bar,
  barrel,
  beam,
  flag,
  lathe,
  planks,
  railings,
  rounded,
  sheet,
  tube,
} from '../kit/fairground.ts';
import { rock } from '../kit/landscape.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import {
  along,
  around,
  blob,
  cycle,
  drum,
  hoop,
  legs,
  plaque,
  polar,
  spark,
  star,
  surroundings,
} from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import {
  bandedPost,
  benchRow,
  frontDeck,
  gull,
  legLights,
  lights,
  links,
  nameBoard,
  sagging,
  waveBoard,
} from '../kit/swings.ts';
import { coil as ropeCoil, rope } from '../kit/wild.ts';

/** These follow the Ride's definition. */
const AXLE = 11.4;
const LEG = 2.75;
const FOOT = 4.8;
const TOP = 2.55;
const WIDE = 2.4;
const ROWS = [
  [1.3, -8.4],
  [2.3, -8.05],
  [3.3, -7.45],
] as const;
/** The lamp of the lighthouse, which turns. */
const LAMP: Point = [8.5, 6.62, -3.75];

const HARBOUR = {
  navy: '#1c3557',
  blue: '#2c6ea6',
  sea: '#2f86a8',
  deep: '#1d5d82',
  foam: '#f4fafb',
  red: '#cf3b2e',
  white: '#fbf6ea',
  iron: '#3f4b57',
  rust: '#a4552f',
  teal: '#2fa39a',
  octopus: '#e8623f',
  sucker: '#ffc9a3',
  stone: '#a9a498',
  whale: '#3c6f96',
} as const;

/** The middle of the anchor's curved arm. It bends up at both ends. */
const armY = (x: number) => -9.72 + 0.115 * x * x + 0.0034 * x ** 4;
const armSlope = (x: number) => 0.23 * x + 0.0136 * x ** 3;
const TIP = 4.45;

/** The octopus who has made the anchor his home. He clings to its shank and looks along +Z. */
function octopus(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.055, 0.09, 0.3);
  part.add(
    'gloss',
    sculpt(
      blend(
        0.14,
        egg([0, 0.62, 0.42], [0.55, 0.68, 0.46]),
        egg([0, 0.05, 0.42], [0.42, 0.34, 0.36]),
        mirrored(limb([0.24, 0.18, 0.72], [0.26, 0.24, 0.76], 0.14)),
      ),
      [-0.75, -0.45, -0.2],
      [0.75, 1.45, 1.05],
      cell,
      (x, y, z) =>
        Math.sin(x * 13) * Math.sin(y * 11 + z * 6) > 0.72 ? '#c94526' : HARBOUR.octopus,
    ),
  );
  // Eight arms wind round the shank, up and down.
  for (let arm = 0; arm < 8; arm++) {
    const side = arm % 2 ? 1 : -1;
    const start = side * (0.35 + 0.3 * Math.floor(arm / 2));
    const path = Array.from({ length: 11 }, (_, step): Point => {
      const share = step / 10;
      const angle = start + side * share * (3.4 + (arm % 3) * 0.7);
      const out =
        0.42 + 0.1 * Math.sin(share * 9 + arm) + (share > 0.85 ? (share - 0.85) * 0.9 : 0);
      const y = -0.12 - share * (1.0 + ((arm * 3) % 8) * 0.13);
      return [Math.sin(angle) * out, y, Math.cos(angle) * out];
    });
    part.add(
      'gloss',
      sweep({
        path,
        rows: pick(detail, 26, 12, 4),
        sides: pick(detail, 9, 6, 4),
        radius: (share) => 0.15 * (1 - share * 0.78),
      }),
      { colour: HARBOUR.octopus },
    );
    if (detail > 0) continue;
    for (let step = 1; step < 9; step++) {
      const [x, y, z] = path[step] as Point;
      const out = Math.hypot(x, z);
      const size = 0.13 * (1 - step * 0.075);
      part.add('gloss', blob(2), {
        at: [x + (x / out) * size * 0.75, y - 0.05, z + (z / out) * size * 0.75],
        size: size * 0.5,
        colour: HARBOUR.sucker,
      });
    }
  }
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    part.add('gloss', blob(detail, 14), {
      at: [side * 0.25, 0.25, 0.86],
      size: 0.115,
      colour: PAINT.white,
    });
    part.add('gloss', blob(1), {
      at: [side * 0.235, 0.26, 0.955],
      size: [0.055, 0.07, 0.03],
      colour: '#16110d',
    });
  }
  part.add(
    'gloss',
    tube(
      [
        [-0.14, -0.02, 0.77],
        [0, -0.09, 0.8],
        [0.14, -0.02, 0.77],
      ],
      0.022,
      1,
    ),
    { colour: '#8a2c18' },
  );
  // His sailor's hat.
  part.add('cloth', new CylinderGeometry(0.34, 0.27, 0.17, pick(detail, 22, 12, 8)), {
    at: [0.06, 1.34, 0.42],
    turn: [0.1, 0, -0.16],
    colour: PAINT.white,
  });
  part.add('cloth', new CylinderGeometry(0.285, 0.285, 0.09, pick(detail, 22, 12, 8)), {
    at: [0.045, 1.24, 0.42],
    turn: [0.1, 0, -0.16],
    colour: HARBOUR.navy,
  });
  return part;
}

function anchor(detail: Detail): Part {
  const part = new Part();
  // The ring at the top turns on the axle.
  drum(part, 'metal', [0, 0, 0], 0.5, 0.66, HARBOUR.iron, detail);
  hoop(part, 'gold', [0, 0, 0], 0.82, 0.15, PAINT.gold, detail);
  for (const side of [-1, 1])
    drum(part, 'gloss', [0, 0, side * 0.42], 0.36, 0.2, HARBOUR.red, detail);
  // The shank, a tapered iron bar with chamfered edges.
  part.add(
    'metal',
    sheet(
      8,
      pick(detail, 12, 6, 1),
      (u, v) => {
        const angle = (u + 1 / 16) * Math.PI * 2;
        const thick = 0.24 + v * 0.13;
        return [Math.sin(angle) * thick, -0.6 - v * 8.95, Math.cos(angle) * thick * 0.86];
      },
      true,
    ),
    { colour: HARBOUR.navy },
  );
  // The stock lies across the top, with an iron band at each end.
  part.add(
    'wood',
    sheet(pick(detail, 14, 8, 6), pick(detail, 10, 4, 2), (u, v) => {
      const angle = u * Math.PI * 2;
      const thick = 0.23 * (1 - 0.35 * Math.abs(v * 2 - 1) ** 2);
      return [Math.sin(angle) * thick, -1.75 + Math.cos(angle) * thick, (v - 0.5) * 3.9];
    }),
    { colour: PAINT.oak },
  );
  for (const side of [-1, 1]) {
    drum(part, 'gold', [0, -1.75, side * 1.95], 0.19, 0.12, PAINT.gold, detail);
    drum(part, 'metal', [0, -1.75, side * 0.75], 0.25, 0.1, HARBOUR.iron, detail);
    if (detail < 2) lights(part, [0, -2.2, side * 0.27], [0, -8, side * 0.33], 13, 0.05, detail);
  }
  // Its curved arms, wide enough to stand the seats on.
  const edge = [
    [-0.3, -0.5],
    [-0.12, -0.62],
    [0.2, -0.5],
    [0.28, -0.32],
    [0.28, 0.32],
    [0.2, 0.5],
    [-0.12, 0.62],
    [-0.3, 0.5],
  ] as const;
  const corners = edge.length;
  part.add(
    'metal',
    sheet(corners, pick(detail, 44, 22, 10), (u, v) => {
      const [up, across] = cycle(edge, Math.round(u * corners));
      const x = (v * 2 - 1) * TIP;
      const lean = Math.atan(armSlope(x));
      const size = 1 - 0.45 * Math.abs(x / TIP) ** 3;
      return [x - Math.sin(lean) * up * size, armY(x) + Math.cos(lean) * up * size, across * size];
    }),
    { colour: HARBOUR.navy },
  );
  // The crown: a point at the very bottom, with a gold star on each side.
  for (const side of [-1, 1]) {
    part.add('gold', plaque(star(5, 0.4, 0.18), 0.1, detail), {
      at: [0, -9.62, side * 0.64],
      turn: [0, side > 0 ? 0 : Math.PI, 0],
      colour: PAINT.gold,
    });
    if (detail < 2)
      for (const end of [-1, 1])
        for (let light = 0; light < 11; light++) {
          const x = end * (0.6 + light * 0.36);
          const size = 1 - 0.45 * Math.abs(x / TIP) ** 3;
          spark(part, [x, armY(x) - 0.08, side * 0.63 * size], 0.05, detail);
        }
    // The palms: broad spades at the ends of both arms.
    const lean = Math.atan(armSlope(side * 4.1));
    const palm = new Part();
    const spade = polygon(
      (
        [
          [-1.05, -0.62],
          [-0.42, -0.86],
          [0.42, -0.86],
          [1.05, -0.62],
          [0.86, 0.18],
          [0.42, 0.82],
          [0, 1.22],
          [-0.42, 0.82],
          [-0.86, 0.18],
        ] as const
      ).map(([x, y]) => [x, y] as const),
    );
    palm.add('gloss', plaque(spade, 0.16, detail), { colour: HARBOUR.red });
    if (detail < 2) {
      palm.add('gloss', plaque(star(4, 0.52, 0.17), 0.05, 1), {
        at: [0, 0.02, 0.1],
        colour: PAINT.white,
      });
      for (const x of [-0.62, 0.62]) spark(palm, [x, -0.3, 0.1], 0.06, detail);
    }
    // Its face looks towards the middle, and its point follows the arm.
    const upright = new Part().join(palm, { turn: [0, -side * (Math.PI / 2), 0] });
    part.join(upright, {
      at: [side * 4.22, armY(4.22) + 0.24, 0],
      turn: [0, 0, lean - side * (Math.PI / 2)],
    });
  }

  // Seats, each on an iron bracket, with a footboard.
  for (const end of [-1, 1])
    for (const [index, [x, y]] of ROWS.entries()) {
      benchRow(
        part,
        { x: end * x, y, width: WIDE, seats: 4 },
        { pad: index % 2 ? HARBOUR.white : HARBOUR.red, wood: HARBOUR.blue, trim: PAINT.gold },
        detail,
      );
      part.box('metal', [0.34, Math.max(0.1, y - 0.36 - armY(x)), 0.7], {
        at: [end * x, (y - 0.36 + armY(x)) / 2, 0],
        colour: HARBOUR.iron,
      });
      planks(part, [end * (x - 0.52), y - 0.47, 0], [0.56, WIDE], PAINT.pine, detail);
      for (const side of [-1, 1])
        part.box('metal', [0.5, 0.08, 0.5], {
          at: [end * (x - 0.45), y - 0.58, side * 0.62],
          colour: HARBOUR.iron,
        });
    }
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      // Rope handrails down both sides.
      const rail: Point[] = [
        [end * 3.72, -6.75, side * 1.36],
        [end * 2.7, -7.35, side * 1.36],
        [end * 1.7, -7.72, side * 1.36],
        [end * 0.85, -7.82, side * 1.36],
      ];
      rope(part, rail, 0.045, detail === 0 ? 1 : detail);
      for (const [spot, foot] of [
        [rail[0], [end * 3.62, -7.6, side * 1.24]],
        [rail[3], [end * 0.85, -8.9, side * 1.16]],
      ] as [Point, Point][]) {
        bar(part, 'metal', foot, spot, 0.035, PAINT.steel, detail);
        if (detail < 2) part.add('gold', blob(1), { at: spot, size: 0.075, colour: PAINT.gold });
      }
      for (const [index, [x, y]] of ROWS.entries())
        bar(
          part,
          'metal',
          [end * (x + 0.25), y - 0.4, side * 1.26],
          along(rail[2 - index] as Point, rail[2 - index] as Point, 0),
          0.035,
          PAINT.steel,
          detail,
        );
    }
  part.join(octopus(detail), { at: [0, -5.15, 0] });
  // A few turns of chain that he has been collecting.
  links(
    part,
    Array.from({ length: 25 }, (_, step): Point => {
      const angle = (step / 24) * Math.PI * 6;
      return [Math.sin(angle) * 0.42, -2.3 - (step / 24) * 0.8, Math.cos(angle) * 0.4];
    }),
    0.16,
    PAINT.steel,
    detail === 0 ? 1 : 2,
  );
  return part;
}

/** The lens of the lighthouse, with a bright window on two sides. Its origin is its middle. */
function lamp(detail: Detail): Part {
  const part = new Part();
  part.add('gold', new CylinderGeometry(0.42, 0.48, 0.1, pick(detail, 24, 12, 8)), {
    at: [0, -0.46, 0],
    colour: PAINT.brass,
  });
  part.add('gold', new CylinderGeometry(0.2, 0.42, 0.12, pick(detail, 24, 12, 8)), {
    at: [0, 0.46, 0],
    colour: PAINT.brass,
  });
  part.add('bulb', new CylinderGeometry(0.17, 0.17, 0.84, 10), { colour: '#fff3c4' });
  for (const side of [0, 1]) {
    const pane = new Part();
    for (const [index, size] of [0.36, 0.26, 0.16].entries())
      drum(
        pane,
        index % 2 ? 'gold' : 'glow',
        [0, 0, 0.3 + index * 0.035],
        size,
        0.05,
        index % 2 ? PAINT.gold : '#fff0a8',
        detail,
      );
    part.join(pane, { turn: [0, side * Math.PI, 0] });
    part.box('gold', [0.06, 0.9, 0.44], {
      at: [side ? 0.34 : -0.34, 0, 0],
      colour: PAINT.brass,
    });
  }
  return part;
}

function lighthouse(part: Part, detail: Detail): void {
  const [x, y, z] = LAMP;
  const tower = new Part();
  const sides = pick(detail, 32, 16, 10);
  const wideAt = (share: number) => 1.02 - 0.42 * share + 0.08 * (1 - share) ** 4;
  const tall = y - 0.95;
  const bands = 5;
  for (let band = 0; band < bands; band++)
    tower.add(
      'gloss',
      lathe(
        Array.from({ length: 4 }, (_, step) => {
          const share = (band + step / 3) / bands;
          return [wideAt(share), 0.35 + share * (tall - 0.35)] as const;
        }),
        sides,
      ),
      { colour: band % 2 ? HARBOUR.white : HARBOUR.red },
    );
  for (let stone = 0; stone < pick(detail, 9, 7, 0); stone++) {
    const angle = (stone / 9) * Math.PI * 2;
    rock(tower, polar(angle, 1.15, 0.2), 0.42, detail, ['#7d8186', '#a7aaac']);
  }
  tower.add('gloss', new CylinderGeometry(0.95, 0.68, 0.2, sides), {
    at: [0, tall + 0.08, 0],
    colour: HARBOUR.navy,
  });
  const rail = Array.from({ length: 13 }, (_, step): Point =>
    polar((step / 12) * Math.PI * 2, 0.88, tall + 0.18),
  );
  if (detail < 2) {
    for (const height of [0.22, 0.42])
      tower.add(
        'metal',
        tube(
          rail.map(([a, b, c]) => [a, b + height, c] as Point),
          0.02,
          1,
        ),
        { colour: PAINT.white },
      );
    around(12, (angle) =>
      bar(
        tower,
        'metal',
        polar(angle, 0.88, tall + 0.15),
        polar(angle, 0.88, tall + 0.6),
        0.02,
        PAINT.white,
        2,
      ),
    );
  }
  around(8, (angle) =>
    bar(
      tower,
      'gloss',
      polar(angle, 0.6, tall + 0.18),
      polar(angle, 0.6, tall + 1.55),
      0.035,
      HARBOUR.navy,
      detail === 0 ? 1 : 2,
    ),
  );
  tower.add(
    'gloss',
    lathe(
      [
        [0.78, 1.52],
        [0.74, 1.62],
        [0.5, 1.92],
        [0.16, 2.14],
        [0, 2.18],
      ].map(([a = 0, b = 0]) => [a, b + tall] as const),
      sides,
    ),
    { colour: HARBOUR.red },
  );
  tower.add('gloss', new CylinderGeometry(0.72, 0.72, 0.04, sides), {
    at: [0, tall + 1.53, 0],
    colour: HARBOUR.navy,
  });
  tower.add('gold', blob(1), { at: [0, tall + 2.24, 0], size: 0.12, colour: PAINT.gold });
  tower.add('gloss', rounded([0.62, 1.15, 0.2], 0.08, detail), {
    at: [0, 0.85, 0.96],
    colour: HARBOUR.navy,
  });
  for (const [height, turn] of [
    [2.3, 0.35],
    [3.5, -0.3],
    [4.6, 0.3],
  ] as const) {
    const out = wideAt((height - 0.35) / (tall - 0.35));
    tower.add('glow', rounded([0.26, 0.42, 0.1], 0.03, detail), {
      at: polar(turn, out, height),
      turn: [0, turn, 0],
      colour: '#ffd57e',
    });
  }
  part.join(tower, { at: [x, 0.05, z] });
}

/** A ship's wheel, on the end of the axle. */
function wheel(part: Part, z: number, side: number, detail: Detail): void {
  hoop(part, 'wood', [0, AXLE, z], 0.92, 0.1, PAINT.oak, detail);
  hoop(part, 'gold', [0, AXLE, z + side * 0.06], 0.92, 0.05, PAINT.gold, detail);
  drum(part, 'gold', [0, AXLE, z], 0.3, 0.3, PAINT.gold, detail);
  around(8, (angle) => {
    const reach = (size: number): Point => [
      Math.sin(angle) * size,
      AXLE + Math.cos(angle) * size,
      z,
    ];
    bar(part, 'wood', reach(0.2), reach(1.28), 0.055, PAINT.oak, detail === 0 ? 1 : 2);
    if (detail === 2) return;
    part.add('wood', blob(1), { at: reach(1.3), size: 0.09, colour: PAINT.oak });
    spark(part, [reach(0.92)[0], reach(0.92)[1], z + side * 0.14], 0.055, detail);
  });
}

/** The whale has two ends: a smiling head that blows a fountain, and a tail. */
function whale(part: Part, detail: Detail): void {
  const head = blend(
    0.2,
    egg([0, 0.35, 0], [1.75, 1.0, 1.02]),
    egg([-0.5, 0.42, 0], [1.2, 0.95, 0.95]),
  );
  part.add(
    'gloss',
    sculpt(head, [-2, 0.02, -1.2], [2, 1.55, 1.2], pick(detail, 0.1, 0.16, 0.5), (x, y, z) =>
      y < 0.42 + 0.1 * Math.sin(Math.abs(z) * 3) && x < 0.6 ? '#e3eef3' : HARBOUR.whale,
    ),
    { at: [7, 0.1, -0.35] },
  );
  part.add(
    'gloss',
    sculpt(
      blend(
        0.12,
        limb([0.5, 0, 0], [0.1, 0.85, 0], 0.46, 0.26),
        limb([0.1, 0.85, 0], [-0.1, 1.45, 0], 0.26, 0.16),
        egg([-0.32, 1.72, 0.52], [0.24, 0.17, 0.62]),
        egg([-0.32, 1.72, -0.52], [0.24, 0.17, 0.62]),
      ),
      [-0.8, 0.02, -1.25],
      [1.1, 2.05, 1.25],
      pick(detail, 0.065, 0.11, 0.3),
      () => HARBOUR.whale,
    ),
    { at: [-7.2, 0.1, -0.35] },
  );
  if (detail === 2) return;
  for (const side of [-1, 1]) {
    part.add('gloss', blob(1), {
      at: [6.05, 0.98, -0.35 + side * 0.86],
      size: 0.1,
      colour: PAINT.white,
    });
    part.add('gloss', blob(1), {
      at: [6.02, 0.99, -0.35 + side * 0.94],
      size: 0.05,
      colour: '#14110e',
    });
  }
  // The fountain falls away on all sides.
  around(9, (angle, index) =>
    part.add(
      'glass',
      tube(
        [
          [7.1, 1.4, -0.35],
          [7.1 + Math.sin(angle) * 0.12, 2.05, -0.35 + Math.cos(angle) * 0.12],
          [7.1 + Math.sin(angle) * 0.34, 2.32 + (index % 2) * 0.12, -0.35 + Math.cos(angle) * 0.34],
          [7.1 + Math.sin(angle) * 0.58, 2.05, -0.35 + Math.cos(angle) * 0.58],
        ],
        0.05,
        1,
      ),
      { colour: '#cdeefb' },
    ),
  );
}

function base(detail: Detail): Part {
  const part = new Part();
  surroundings(
    part,
    { halfWidth: 10.2, halfDepth: 5.7, entrance: -3, exit: 3, until: 5.5, plate: '#c7bda6' },
    detail,
  );
  // The dock: a stone edge, with the sea inside.
  for (const [size, at] of [
    [
      [18.3, 0.36, 0.34],
      [0, 0.2, 1.78],
    ],
    [
      [18.3, 0.36, 0.34],
      [0, 0.2, -2.45],
    ],
    [
      [0.34, 0.36, 4.57],
      [-9, 0.2, -0.335],
    ],
    [
      [0.34, 0.36, 4.57],
      [9, 0.2, -0.335],
    ],
  ] as [Point, Point][])
    part.add('matte', rounded(size, 0.05, detail), { at, colour: HARBOUR.stone });
  part.box('water', [17.7, 0.06, 3.9], { at: [0, 0.2, -0.335], colour: HARBOUR.deep }, 1);
  waveBoard(part, { half: 4.6, z: -1.8, high: 0.85, colour: HARBOUR.sea }, detail);
  waveBoard(part, { half: 4.4, z: -2.05, high: 0.62, colour: HARBOUR.deep, shift: 0.5 }, detail);
  whale(part, detail);

  for (const side of [-1, 1]) {
    const top: Point = [0, AXLE, side * LEG];
    legs(
      part,
      { top, foot: [FOOT, 0.1, side * LEG], thick: 0.31, colour: HARBOUR.white, tie: 0.7 },
      detail,
    );
    // Red bands, as on a lighthouse.
    if (detail < 2)
      for (const end of [-1, 1])
        for (const share of [0.16, 0.38, 0.8]) {
          const from = along([end * FOOT, 0.1, side * LEG], top, share);
          const to = along([end * FOOT, 0.1, side * LEG], top, share + 0.09);
          bar(part, 'gloss', from, to, 0.31, HARBOUR.red, detail);
        }
    legLights(part, { top, foot: [FOOT, 0.9, side * LEG], out: 0.34, count: 24 }, detail);
    drum(part, 'metal', top, 0.56, 0.72, HARBOUR.navy, detail);
    wheel(part, side * (LEG + 0.55), side, detail);
    bar(
      part,
      'metal',
      [0, AXLE, side * 0.4],
      [0, AXLE, side * (LEG + 0.6)],
      0.2,
      PAINT.steel,
      detail,
    );
    flag(part, [0, AXLE + 0.5, side * LEG], 2.4, side > 0 ? HARBOUR.red : HARBOUR.blue, detail);
    if (detail < 2)
      // A string of small flags hangs across the frame.
      for (const [index, [x, y, z]] of sagging(
        [-1.4, 7.9, side * (LEG + 0.05)],
        [1.4, 7.9, side * (LEG + 0.05)],
        0.5,
        12,
      ).entries()) {
        if (index === 0 || index === 10) continue;
        part.add(
          'cloth',
          plaque(
            polygon([
              [-0.15, 0],
              [0, -0.36],
              [0.15, 0],
            ]),
            0.02,
            1,
          ),
          {
            at: [x, y, z],
            colour: cycle([HARBOUR.red, PAINT.yellow, HARBOUR.blue, HARBOUR.white], index),
          },
        );
      }
    if (detail < 2)
      part.add(
        'cloth',
        tube(
          sagging([-1.4, 7.9, side * (LEG + 0.05)], [1.4, 7.9, side * (LEG + 0.05)], 0.4, 6),
          0.014,
          1,
        ),
        { colour: PAINT.cream },
      );
  }

  frontDeck(
    part,
    { top: TOP, half: 3.95, back: 1.95, front: 3.4, foot: 5.5, doors: [-3, 3], timber: '#4b3a2c' },
    detail,
  );
  nameBoard(
    part,
    'ANCHOR DROP',
    {
      at: [0, 1.7, 3.62],
      high: 0.42,
      board: HARBOUR.navy,
      trim: HARBOUR.red,
      ink: PAINT.gold,
      posts: HARBOUR.white,
    },
    detail,
  );
  lighthouse(part, detail);

  // A quay with mooring posts, gulls and the day's catch.
  planks(part, [-7.2, 0.24, 3.75], [4.6, 2.6], PAINT.pine, detail, 0.12);
  planks(part, [7.2, 0.24, 3.75], [4.6, 2.6], PAINT.pine, detail, 0.12);
  const posts: readonly Point[] = [
    [-9.2, 0.2, 2.5],
    [-6.9, 0.2, 2.5],
    [-5.2, 0.2, 2.5],
    [5.2, 0.2, 2.5],
    [6.9, 0.2, 2.5],
    [9.2, 0.2, 2.5],
  ];
  for (const [index, at] of posts.entries()) {
    bandedPost(
      part,
      at,
      1.15,
      0.19,
      index % 2 ? [HARBOUR.white, HARBOUR.blue] : [HARBOUR.red, HARBOUR.white],
      detail,
    );
    if (index % 2 === 0 || index === 3)
      part.join(gull(detail), {
        at: [at[0], 1.34, at[2]],
        turn: [0, index * 1.3 - 2, 0],
        size: 1.05,
      });
  }
  if (detail < 2)
    for (const [from, to] of [
      [0, 1],
      [1, 2],
      [3, 4],
      [4, 5],
    ] as const) {
      const [a, b] = [posts[from] as Point, posts[to] as Point];
      rope(part, sagging([a[0], 1.05, a[2]], [b[0], 1.05, b[2]], 0.32, 6), 0.04, detail);
    }
  for (const [x, z, size] of [
    [-8.8, 4.6, 1.1],
    [-8, 4.75, 0.9],
    [8.9, 4.6, 1.05],
  ] as const)
    barrel(part, [x, 0.24, z], size, detail);
  if (detail < 2) {
    ropeCoil(part, [-6.2, 0.26, 4.4], 0.42, 0.055, detail);
    ropeCoil(part, [6.2, 0.26, 3.4], 0.38, 0.05, detail);
    // Crates of fish on ice, and a lobster pot.
    for (const [x, z, turn] of [
      [7.4, 4.5, 0.2],
      [-7.2, 3.4, -0.3],
    ] as const) {
      const crate = new Part();
      crate.box('wood', [1.1, 0.4, 0.8], { at: [0, 0.2, 0], colour: HARBOUR.teal });
      crate.box('matte', [1.0, 0.06, 0.7], { at: [0, 0.4, 0], colour: '#e9f5fa' });
      for (let fish = 0; fish < 5; fish++) {
        const at: Point = [(fish - 2) * 0.19, 0.47, (fish % 2) * 0.08 - 0.04];
        crate.add('metal', blob(1), {
          at,
          size: [0.08, 0.05, 0.25],
          colour: fish % 2 ? '#9fb6c6' : '#e79a7d',
        });
        crate.add('metal', new CylinderGeometry(0.002, 0.09, 0.15, 5), {
          at: [at[0], at[1], at[2] - 0.29],
          turn: [Math.PI / 2, 0, 0],
          size: [1, 1, 0.3],
          colour: fish % 2 ? '#9fb6c6' : '#e79a7d',
        });
      }
      part.join(crate, { at: [x, 0.24, z], turn: [0, turn, 0] });
    }
    const pot = new Part();
    for (const x of [-0.4, -0.13, 0.13, 0.4])
      pot.add(
        'wood',
        tube(
          [
            [x, 0, -0.32],
            [x, 0.4, -0.27],
            [x, 0.56, 0],
            [x, 0.4, 0.27],
            [x, 0, 0.32],
          ],
          0.025,
          1,
        ),
        { colour: PAINT.oak },
      );
    for (const [y, z] of [
      [0.03, -0.32],
      [0.03, 0.32],
      [0.4, -0.27],
      [0.4, 0.27],
      [0.56, 0],
    ] as const)
      bar(pot, 'wood', [-0.46, y, z], [0.46, y, z], 0.02, PAINT.oak, 2);
    pot.add('gloss', blob(1), { at: [0, 0.16, 0], size: [0.22, 0.09, 0.11], colour: HARBOUR.red });
    part.join(pot, { at: [8.3, 0.24, 3.5], turn: [0, 0.5, 0] });
    // Steps of rock at the foot of the back wall, and a starfish or two.
    for (const [x, z] of [
      [-6.4, -2.9],
      [2.6, -2.85],
      [-2.2, -3],
    ] as const)
      part.add('gloss', plaque(star(5, 0.28, 0.12), 0.07, 1), {
        at: [x, 0.13, z],
        turn: [-Math.PI / 2, 0, x],
        colour: HARBOUR.octopus,
      });
  }
  // Fishermen's huts, in bright stripes, along the back.
  for (const [index, x] of [-8.6, -6.9, -5.2].entries()) {
    const hut = new Part();
    const colour = cycle([HARBOUR.teal, HARBOUR.red, HARBOUR.blue], index);
    for (let board = 0; board < pick(detail, 8, 8, 1); board++)
      hut.box('wood', [detail === 2 ? 1.4 : 0.175, 1.7, 1.3], {
        at: [detail === 2 ? 0 : (board - 3.5) * 0.175, 0.85, 0],
        colour: board % 2 && detail < 2 ? PAINT.white : colour,
      });
    hut.add(
      'wood',
      plaque(
        polygon([
          [0.7, 0],
          [0, 0.62],
          [-0.7, 0],
        ]),
        1.28,
        2,
      ),
      { at: [0, 1.7, 0], colour },
    );
    for (const side of [-1, 1])
      hut.box('wood', [1.16, 0.07, 1.6], {
        at: [side * 0.44, 2, 0.05],
        turn: [0, 0, -side * 0.725],
        colour: HARBOUR.navy,
      });
    hut.box('wood', [0.62, 1.25, 0.08], { at: [0, 0.63, 0.66], colour: PAINT.white });
    if (detail < 2)
      hut.add('gold', new SphereGeometry(0.04, 8, 6), {
        at: [0.2, 0.65, 0.72],
        colour: PAINT.gold,
      });
    part.join(hut, { at: [x, 0.08, -4.5] });
  }
  if (detail < 2) {
    beam(part, [-4.1, 0.08, -4.6], [-4.35, 1.9, -4.8], 0.07, PAINT.oak);
    railings(
      part,
      [
        [
          [-1.6, 0.1, -3.2],
          [6.6, 0.1, -3.2],
        ],
      ],
      detail,
    );
  }
  return part;
}

export default {
  build: (detail) => ({ static: base(detail), swing: anchor(detail), lamp: lamp(detail) }),
  shading: 0.6,
  isApart: true,
} satisfies ModelSource;
