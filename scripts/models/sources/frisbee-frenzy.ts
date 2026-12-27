import { CylinderGeometry, TorusGeometry } from 'three';
import { smooth } from '../kit/buildings.ts';
import {
  PAINT,
  bar,
  flag,
  lathe,
  planks,
  railings,
  ring,
  rounded,
  steps,
  tube,
} from '../kit/fairground.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import {
  along,
  around,
  blob,
  bucket,
  coil,
  cycle,
  drum,
  halo,
  hoop,
  legs,
  lettering,
  painting,
  plaque,
  polar,
  spark,
  surroundings,
} from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';

/** These follow the Ride's definition. */
const AXLE = 10.4;
const DROP = 8.6;
const SEATS = 24;
const RING = 2.9;
const LEG = 4.25;
const DECK = 1.34;

const POP = {
  purple: '#5e2f9e',
  violet: '#8a4fd0',
  lime: '#a6d63a',
  orange: '#f58a1f',
  cyan: '#27b4c8',
  cream: '#fdf3dc',
  ink: '#2a1b45',
} as const;

/** A paw print: one large pad and four toes. */
const paw = (part: Part, at: Point, turn: Point, size: number, colour: string, detail: Detail) => {
  const print = new Part();
  const sides = pick(detail, 16, 10, 6);
  const pad = (x: number, y: number, wide: number, tall: number, lean = 0) =>
    print.add('gloss', new CylinderGeometry(1, 1, 0.08, sides), {
      at: [x, y, 0],
      turn: [Math.PI / 2, lean, 0],
      size: [wide, 1, tall],
      colour,
    });
  pad(0, -0.2, 0.42, 0.34);
  pad(-0.5, 0.16, 0.16, 0.23, 0.45);
  pad(-0.19, 0.44, 0.165, 0.24, 0.12);
  pad(0.19, 0.44, 0.165, 0.24, -0.12);
  pad(0.5, 0.16, 0.16, 0.23, -0.45);
  part.join(print, { at, turn, size });
};

/** The outline of a bone, for the sign and the weight at the top of the arm. */
const bone = (half: number, knob: number) =>
  smooth(
    [
      ...[
        [-half, knob * 0.62],
        [half, knob * 0.62],
        [half + knob * 0.5, knob * 1.5],
        [half + knob * 1.75, knob * 1.15],
        [half + knob * 1.45, 0],
        [half + knob * 1.75, -knob * 1.15],
        [half + knob * 0.5, -knob * 1.5],
        [half, -knob * 0.62],
      ].map(([x, y]) => [x as number, y as number] as const),
      ...[
        [-half, -knob * 0.62],
        [-half - knob * 0.5, -knob * 1.5],
        [-half - knob * 1.75, -knob * 1.15],
        [-half - knob * 1.45, 0],
        [-half - knob * 1.75, knob * 1.15],
        [-half - knob * 0.5, knob * 1.5],
      ].map(([x, y]) => [x as number, y as number] as const),
    ].reverse(),
  );

/** A small flying disc, seen from any side. */
function flyer(
  part: Part,
  at: Point,
  turn: Point,
  size: number,
  colour: string,
  detail: Detail,
): void {
  part.add(
    'gloss',
    lathe(
      [
        [0, 0.1],
        [0.6, 0.1],
        [0.85, 0.06],
        [1, -0.04],
        [0.98, -0.14],
        [0.9, -0.12],
        [0.84, 0],
        [0, 0.04],
      ],
      pick(detail, 30, 16, 10),
    ),
    { at, turn, size, colour },
  );
}

/** A happy dog sitting up with a disc in its mouth. It faces +Z. */
function dog(
  part: Part,
  at: Point,
  turn: number,
  size: number,
  { coat, patch, disc }: { coat: string; patch: string; disc: string },
  detail: Detail,
): void {
  const animal = new Part();
  const cell = pick(detail, 0.045, 0.08, 0.16);
  const form = blend(
    0.08,
    egg([0, 0.42, -0.18], [0.36, 0.42, 0.42]),
    limb([0, 0.6, -0.05], [0, 1.02, 0.12], 0.29, 0.21),
    egg([0, 1.34, 0.18], [0.29, 0.28, 0.28]),
    egg([0, 1.24, 0.46], [0.165, 0.13, 0.2]),
    mirrored(limb([0.17, 0.72, 0.16], [0.18, 0.1, 0.26], 0.115, 0.09)),
    mirrored(egg([0.18, 0.07, 0.35], [0.11, 0.08, 0.17])),
    mirrored(egg([0.34, 0.27, -0.02], [0.17, 0.27, 0.29])),
    mirrored(egg([0.33, 0.07, 0.24], [0.12, 0.08, 0.19])),
    mirrored(
      blend(
        0.04,
        limb([0.23, 1.5, 0.12], [0.38, 1.42, 0.13], 0.075, 0.095),
        limb([0.38, 1.42, 0.13], [0.4, 1.14, 0.18], 0.095, 0.075),
      ),
    ),
    coil([
      [0, 0.24, -0.54, 0.09],
      [0.04, 0.4, -0.78, 0.075],
      [0.08, 0.66, -0.84, 0.06],
      [0.06, 0.82, -0.76, 0.045],
    ]),
  );
  animal.add(
    'gloss',
    sculpt(form, [-0.62, -0.03, -1.0], [0.62, 1.7, 0.74], cell, (x, y, z) => {
      if (Math.abs(x) > 0.27 && y > 1.02) return patch;
      if (Math.hypot(x - 0.12, y - 1.42, z - 0.4) < 0.17) return patch;
      if (z < -0.35 && y > 0.45 && y < 0.85 && x > -0.1) return patch;
      if ((z > 0.42 && y > 1.05) || y < 0.14 || (z > 0.12 && y < 1.0 && Math.abs(x) < 0.13))
        return POP.cream;
      return coat;
    }),
  );
  if (detail < 2) {
    for (const side of [-1, 1]) {
      animal.add('gloss', blob(1), {
        at: [side * 0.115, 1.42, 0.425],
        size: [0.062, 0.078, 0.035],
        colour: PAINT.white,
      });
      animal.add('gloss', blob(1), {
        at: [side * 0.105, 1.415, 0.455],
        size: [0.036, 0.048, 0.02],
        colour: '#17120e',
      });
      animal.add(
        'gloss',
        tube(
          [
            [side * 0.06, 1.545, 0.42],
            [side * 0.12, 1.57, 0.4],
            [side * 0.18, 1.54, 0.37],
          ],
          0.016,
          1,
        ),
        { colour: '#3a2a20' },
      );
    }
    animal.add('gloss', blob(1), {
      at: [0, 1.31, 0.655],
      size: [0.07, 0.05, 0.045],
      colour: '#1d1715',
    });
    animal.add('gloss', new TorusGeometry(0.225, 0.045, 8, 26), {
      at: [0, 1.04, 0.12],
      turn: [Math.PI / 2 + 0.35, 0, 0],
      colour: disc,
    });
    animal.add('gold', new CylinderGeometry(0.075, 0.075, 0.025, 16), {
      at: [0, 0.94, 0.34],
      turn: [Math.PI / 2 - 0.2, 0, 0],
      colour: PAINT.gold,
    });
  }
  flyer(animal, [0, 1.14, 0.7], [0.12, 0, 0], 0.4, disc, detail);
  part.join(animal, { at, turn: [0, turn, 0], size });
}

/** The arm, hanging straight down from the axle at its origin. */
function arm(detail: Detail): Part {
  const part = new Part();
  drum(part, 'gloss', [0, 0, 0], 0.95, 1.9, POP.purple, detail);
  for (const side of [-1, 1]) {
    drum(part, 'gloss', [0, 0, side * 0.98], 0.72, 0.1, POP.orange, detail);
    hoop(part, 'gold', [0, 0, side * 1.0], 0.95, 0.07, PAINT.gold, detail);
    paw(part, [0, 0, side * 1.06], [0, side > 0 ? 0 : Math.PI, 0], 0.62, POP.cream, detail);
    drum(part, 'metal', [0, 0, side * 2.4], 0.3, 2.9, PAINT.steel, detail);
  }
  // Two strong tubes with rungs of lattice between them.
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      bar(
        part,
        'gloss',
        [x * 0.55, -0.55, z * 0.55],
        [x * 0.34, -DROP + 1.5, z * 0.34],
        0.13,
        POP.purple,
        detail,
      );
    }
  }
  const bays = pick(detail, 9, 9, 4);
  for (let bay = 0; bay < bays; bay++) {
    const at = (index: number) => {
      const share = index / bays;
      return { y: -0.9 - share * (DROP - 2.5), half: 0.54 - share * 0.19 };
    };
    const [a, b] = [at(bay), at(bay + 1)];
    for (const side of [-1, 1]) {
      const flip = bay % 2 ? 1 : -1;
      const far = detail === 0 ? 1 : 2;
      bar(
        part,
        'gloss',
        [flip * a.half, a.y, side * a.half],
        [-flip * b.half, b.y, side * b.half],
        0.055,
        POP.lime,
        far,
      );
      bar(
        part,
        'gloss',
        [side * a.half, a.y, flip * a.half],
        [side * b.half, b.y, -flip * b.half],
        0.055,
        POP.lime,
        far,
      );
      for (const x of [-1, 1])
        spark(part, [x * (a.half + 0.02), a.y - 0.3, side * (a.half + 0.14)], 0.075, detail);
    }
  }
  // The weight at the top is a golden bone that wags as the arm swings.
  for (const x of [-0.4, 0.4])
    bar(part, 'gloss', [x, 0.6, 0], [x * 0.6, 2.4, 0], 0.13, POP.purple, detail);
  part.add('gold', plaque(bone(0.85, 0.42), 0.6, detail), { at: [0, 2.7, 0], colour: '#eebf4d' });
  // The motor that spins the disc.
  part.add(
    'gloss',
    lathe(
      [
        [0.45, -DROP + 1.75],
        [0.62, -DROP + 1.65],
        [0.62, -DROP + 1.0],
        [0.8, -DROP + 0.9],
        [0.8, -DROP + 0.78],
      ],
      pick(detail, 30, 16, 8),
    ),
    { colour: POP.orange },
  );
  halo(part, 0.65, -DROP + 1.3, 12, 0.05, detail);
  return part;
}

/** The spinning disc. Its origin is its middle, level with the seats. */
function disc(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 72, 36, 18);
  // The top of a giant flying disc, with its ridges, and a lime rim.
  part.add(
    'gloss',
    lathe(
      [
        [2.62, 0.02],
        [2.6, 0.2],
        [2.42, 0.38],
        [2.2, 0.44],
      ],
      sides,
    ),
    { colour: POP.lime },
  );
  part.add(
    'gloss',
    lathe(
      [
        [2.22, 0.44],
        [2.05, 0.5],
        [2.0, 0.47],
        [1.8, 0.53],
        [1.75, 0.5],
        [1.55, 0.56],
        [1.5, 0.53],
        [1.2, 0.58],
      ],
      sides,
    ),
    { colour: POP.orange },
  );
  part.add(
    'gloss',
    lathe(
      [
        [1.22, 0.58],
        [0.85, 0.64],
        [0.72, 0.8],
        [0.7, 0.85],
      ],
      sides,
    ),
    { colour: POP.purple },
  );
  // Its underside shows to everyone below whenever it swings up, so it has a picture too.
  const under = (radius: number) => -0.4 + 0.12 * (radius / 2.62) ** 6;
  part.add(
    'gloss',
    painting(
      sides,
      pick(detail, 16, 8, 4),
      (u, v) => polar(u * Math.PI * 2, 2.62 * v, under(2.62 * v)),
      (u, v) =>
        v > 0.9
          ? POP.lime
          : v > 0.55
            ? Math.floor(u * 12) % 2
              ? POP.orange
              : '#fbc02d'
            : POP.purple,
    ),
    {},
  );
  part.add(
    'gloss',
    lathe(
      [
        [2.62, under(2.62)],
        [2.64, 0.05],
      ],
      sides,
    ),
    { colour: POP.lime },
  );
  paw(part, [0, -0.41, 0], [Math.PI / 2, 0, 0], 1.25, POP.cream, detail);
  halo(part, 1.55, -0.4, 24, 0.055, detail);
  halo(part, 2.4, -0.33, 36, 0.055, detail);
  halo(part, 2.3, 0.45, 24, 0.055, detail);
  part.add('metal', ring(2.62, 0.05, detail), {
    at: [0, 0.05, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.steel,
  });

  around(SEATS, (angle, index) => {
    const seat = new Part();
    const colour = cycle([POP.violet, POP.cyan], index);
    bucket(seat, { width: 0.6, colour, trim: POP.lime, back: 0.94 }, detail === 0 ? 1 : 2);
    seat.box('metal', [0.16, 0.16, 0.5], { at: [0, -0.1, 0.12], colour: PAINT.iron });
    if (detail < 2) {
      seat.add('cloth', rounded([0.3, 0.24, 0.09], 0.04, 1), {
        at: [0, 0.84, 0.2],
        colour: POP.ink,
      });
      // Padded bars come down over both shoulders and meet across the lap.
      for (const side of [-1, 1]) {
        seat.add(
          'gloss',
          tube(
            [
              [side * 0.2, 0.92, 0.24],
              [side * 0.2, 0.92, 0.0],
              [side * 0.2, 0.74, -0.2],
              [side * 0.19, 0.42, -0.25],
              [side * 0.12, 0.24, -0.26],
            ],
            0.043,
            1,
          ),
          { colour: '#f9c62f' },
        );
        spark(seat, [side * 0.27, 0.95, 0.24], 0.032, detail);
      }
      seat.add('gloss', rounded([0.34, 0.08, 0.1], 0.03, 1), {
        at: [0, 0.23, -0.26],
        colour: '#f9c62f',
      });
    }
    // Riders face away from the middle, so the seat is turned round.
    part.join(seat, { at: polar(angle, RING, 0), turn: [0, angle + Math.PI, 0] });
  });
  return part;
}

/** The floor that sinks out of the way. Its origin is the middle of its top. */
function floor(detail: Detail): Part {
  const part = new Part();
  part.add('metal', new CylinderGeometry(3.62, 3.62, 0.08, pick(detail, 60, 30, 16)), {
    at: [0, -0.04, 0],
    colour: '#6d7480',
  });
  part.add(
    'gloss',
    lathe(
      [
        [3.64, -0.08],
        [3.66, 0.004],
        [3.4, 0.006],
        [3.38, -0.01],
      ],
      pick(detail, 60, 30, 16),
    ),
    { colour: '#f9c62f' },
  );
  if (detail < 2) {
    around(SEATS, (angle, index) =>
      part.add('gloss', rounded([0.34, 0.02, 0.5], 0.008, 1), {
        at: polar(angle, 3.05, 0.002),
        turn: [0, angle, 0],
        colour: index % 2 ? POP.cyan : POP.violet,
      }),
    );
    paw(part, [0, -0.032, 0], [-Math.PI / 2, 0, 0], 1.7, POP.lime, detail);
  }
  part.add('metal', new CylinderGeometry(2.6, 2.6, 0.5, pick(detail, 40, 20, 10), 1, true), {
    at: [0, -0.33, 0],
    colour: '#3d434d',
  });
  return part;
}

function hydrant(part: Part, at: Point, size: number, detail: Detail): void {
  part.add(
    'gloss',
    lathe(
      [
        [0.26, 0],
        [0.26, 0.08],
        [0.18, 0.1],
        [0.18, 0.62],
        [0.24, 0.64],
        [0.24, 0.7],
        [0.17, 0.82],
        [0.06, 0.9],
        [0.06, 0.98],
        [0, 0.99],
      ],
      pick(detail, 18, 10, 6),
    ),
    { at, size, colour: '#d8352c' },
  );
  if (detail === 2) return;
  part.add('gloss', new CylinderGeometry(0.075, 0.075, 0.56, 10), {
    at: [at[0], at[1] + 0.45 * size, at[2]],
    turn: [0, 0, Math.PI / 2],
    size,
    colour: '#f1c232',
  });
}

function base(detail: Detail): Part {
  const part = new Part();
  part.add('matte', new CylinderGeometry(4.0, 4.05, 0.14, pick(detail, 64, 32, 16)), {
    at: [0, 0.07, 0],
    colour: '#8d8798',
  });
  for (const side of [-1, 1]) {
    legs(
      part,
      {
        top: [0, AXLE, side * LEG],
        foot: [4.8, 0, side * (LEG + 0.15)],
        thick: 0.34,
        colour: POP.purple,
        tie: 0.55,
      },
      detail,
    );
    const face: Point = [0, side > 0 ? 0 : Math.PI, 0];
    drum(part, 'gloss', [0, AXLE, side * LEG], 1.15, 0.95, POP.violet, detail);
    drum(part, 'gloss', [0, AXLE, side * (LEG + 0.52)], 0.92, 0.12, POP.lime, detail);
    paw(part, [0, AXLE - 0.05, side * (LEG + 0.62)], face, 0.82, POP.purple, detail);
    hoop(part, 'gold', [0, AXLE, side * (LEG + 0.5)], 1.13, 0.07, PAINT.gold, detail);
    // A disc is caught on top of each tower.
    flyer(
      part,
      [0, AXLE + 1.75, side * LEG],
      [side * 0.35, 0, 0.25],
      0.95,
      side > 0 ? POP.orange : POP.cyan,
      detail,
    );
    bar(
      part,
      'gloss',
      [0, AXLE + 1.0, side * LEG],
      [0, AXLE + 1.75, side * LEG],
      0.09,
      POP.purple,
      detail,
    );
    if (detail === 2) continue;
    around(18, (angle) =>
      spark(
        part,
        [Math.sin(angle) * 1.03, AXLE + Math.cos(angle) * 1.03, side * (LEG + 0.6)],
        0.065,
        detail,
      ),
    );
    for (const leg of [-1, 1]) {
      const [foot, top]: [Point, Point] = [
        [leg * 4.8, 0.4, side * (LEG + 0.15)],
        [0, AXLE, side * LEG],
      ];
      for (let light = 1; light < 18; light++) {
        const [x, y, z] = along(foot, top, light / 18);
        spark(part, [x, y, z + side * 0.36], 0.07, detail);
      }
      // Bands of lime wind round the legs.
      for (const share of [0.12, 0.3, 0.72]) {
        const place = along(foot, top, share);
        part.add('gloss', new CylinderGeometry(0.35, 0.36, 0.34, 20, 1, true), {
          at: place,
          turn: [0, 0, leg * 0.432],
          colour: POP.lime,
        });
      }
    }
  }

  // The front deck, level with the raised floor.
  planks(part, [0, DECK, 4.55], [7.4, 1.5], PAINT.pine, detail);
  part.box('gloss', [7.3, 0.3, 1.42], { at: [0, DECK - 0.24, 4.55], colour: POP.violet });
  for (const x of [-3.5, -1.2, 1.2, 3.5])
    bar(part, 'gloss', [x, 0, 5.1], [x, DECK - 0.1, 5.1], 0.1, POP.purple, detail);
  for (const x of [-3, 3]) {
    steps(part, { x, front: 6.85, back: 5.25, width: 1.5, top: DECK }, PAINT.pine, detail);
    railings(
      part,
      [-0.8, 0.8].map(
        (side) =>
          [
            [x + side, 0.05, 6.8],
            [x + side, DECK, 5.28],
          ] as [Point, Point],
      ),
      detail,
    );
  }
  railings(
    part,
    [
      [
        [-2.2, DECK, 5.28],
        [2.2, DECK, 5.28],
      ],
    ],
    detail,
  );
  surroundings(
    part,
    { halfWidth: 10.2, halfDepth: 7.2, entrance: -3, exit: 3, until: 6.85 },
    detail,
  );

  // The name, on a bone.
  part.add('gloss', plaque(bone(1.85, 0.42), 0.16, detail), {
    at: [-6.8, 2.0, 7.0],
    colour: POP.cream,
  });
  lettering(
    part,
    'FRISBEE FRENZY',
    { at: [-6.8, 2.0, 7.11], height: 0.32, colour: POP.purple, material: 'gloss' },
    detail,
  );
  for (const x of [-7.9, -5.7])
    bar(part, 'gloss', [x, 0, 6.92], [x, 1.95, 6.92], 0.08, POP.purple, detail);
  if (detail < 2)
    for (let index = 0; index < 11; index++)
      spark(part, [-8.45 + index * 0.33, 2.36, 7.05], 0.05, detail);

  dog(
    part,
    [6.9, 0.35, 5.3],
    -0.35,
    1.45,
    { coat: '#d99a4e', patch: '#8a4f26', disc: POP.cyan },
    detail,
  );
  dog(
    part,
    [-8.4, 0.35, 4.6],
    0.4,
    1.3,
    { coat: '#f3ead9', patch: '#3b2f2b', disc: POP.orange },
    detail,
  );
  for (const [x, z, size] of [
    [6.9, 5.3, 1.15],
    [-8.4, 4.6, 1.05],
  ] as const) {
    part.add('leaf', new CylinderGeometry(size, size * 1.12, 0.36, pick(detail, 28, 16, 10)), {
      at: [x, 0.18, z],
      colour: '#4f9443',
    });
  }
  hydrant(part, [8.9, 0, 5.8], 1.1, detail);
  hydrant(part, [-5.6, 0, -6.2], 1.0, detail);
  // A kennel for the operator.
  const [kx, kz] = [8.2, -5.2];
  part.add('gloss', rounded([2.3, 1.9, 2.1], 0.06, detail), {
    at: [kx, 0.95, kz],
    colour: POP.cyan,
  });
  for (const side of [-1, 1])
    part.add('gloss', rounded([1.75, 0.13, 2.6], 0.04, detail), {
      at: [kx + side * 0.68, 2.33, kz],
      turn: [0, 0, -side * 0.7],
      colour: POP.orange,
    });
  part.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [0.82, 0],
      ],
      3,
    ),
    { at: [kx, 1.98, kz + 1.0], turn: [Math.PI / 2, 0, 0], size: [1.25, 1, 0.9], colour: POP.cyan },
  );
  part.add('gloss', new CylinderGeometry(0.62, 0.62, 0.1, pick(detail, 26, 14, 8)), {
    at: [kx, 1.0, kz + 1.03],
    turn: [Math.PI / 2, 0, 0],
    colour: POP.ink,
  });
  part.box('gloss', [1.24, 1.0, 0.1], { at: [kx, 0.5, kz + 1.03], colour: POP.ink });
  if (detail < 2) {
    part.add('gloss', plaque(bone(0.42, 0.12), 0.08, 1), {
      at: [kx, 1.82, kz + 1.1],
      colour: POP.cream,
    });
    lettering(
      part,
      'REX',
      { at: [kx, 1.82, kz + 1.15], height: 0.14, colour: POP.purple, material: 'gloss' },
      detail,
    );
  }
  // Discs that landed in the bushes.
  const bushes: readonly Point[] = [
    [-8.9, 0, -5.6],
    [-7.6, 0, -6.1],
    [-9.2, 0, 0.8],
    [9.2, 0, 0.6],
    [5.6, 0, -6.2],
    [9.0, 0, 3.2],
  ];
  for (const [index, [x, , z]] of bushes.entries()) {
    for (let lump = 0; lump < 3; lump++) {
      const size = 0.55 + random() * 0.2;
      part.add('leaf', blob(detail, 14), {
        at: [x + (lump - 1) * 0.5, size * 0.6, z + (random() - 0.5) * 0.5],
        size: [size, size * 0.85, size],
        colour: lump % 2 ? '#5fa34a' : '#478a41',
      });
    }
    if (index % 2 === 0)
      flyer(
        part,
        [x + 0.15, 1.05, z + 0.1],
        [0.5, 0, index % 4 ? 0.4 : -0.5],
        0.4,
        cycle([POP.orange, POP.lime, POP.cyan], index / 2),
        detail,
      );
  }
  for (const side of [-1, 1]) {
    bar(part, 'metal', [side * 9.6, 0, -6.6], [side * 9.6, 2.6, -6.6], 0.05, PAINT.white, detail);
    flag(part, [side * 9.6, 2.4, -6.6], 2.8, side > 0 ? POP.lime : POP.orange, detail);
  }
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    swing: arm(detail),
    disc: disc(detail),
    floor: floor(detail),
  }),
  shading: 0.5,
} satisfies ModelSource;
