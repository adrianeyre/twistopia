import { CylinderGeometry, SphereGeometry } from 'three';
import {
  PAINT,
  bar,
  bulb,
  lathe,
  planks,
  railings,
  rounded,
  sheet,
  steps,
  tube,
} from '../kit/fairground.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import {
  along,
  around,
  blob,
  cycle,
  drum,
  hoop,
  legs,
  lettering,
  onWheel,
  polar,
  surroundings,
} from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { frond } from '../kit/jungle.ts';

/** These follow the Ride's definition. */
const RADIUS = 3.1;
const AXLE = 5.25;
const CABINS = 6;
const SEAT = { x: 0.5, y: -1.3 };
const RIM = 1.0;
const FLOOR = 0.24;

const GARDEN = {
  stem: '#4f9a3c',
  leaf: '#6fb84a',
  petal: '#f7c022',
  amber: '#e8941e',
  seed: '#6b3f1f',
  cream: '#fbf0d8',
} as const;
const BRIGHT = ['#e23b3b', '#f49a26', '#3d8fd1', '#d84f9a', '#7a55b8', '#2fa58e'] as const;

/** A daisy or a sunflower that faces +Z. */
function daisy(
  part: Part,
  at: Point,
  turn: Point,
  size: number,
  petals: number,
  colour: string,
  middle: string,
  detail: Detail,
): void {
  const flower = new Part();
  for (const layer of [0, 1]) {
    if (detail === 2 && layer === 1) break;
    around(
      petals,
      (angle) => {
        flower.add('gloss', new SphereGeometry(1, pick(detail, 10, 6, 4), pick(detail, 7, 4, 3)), {
          at: [Math.sin(angle) * 0.72, Math.cos(angle) * 0.72, layer * 0.05 - 0.03],
          turn: [0, 0, -angle],
          size: [(2.0 / petals) * 0.95, 0.36, 0.05],
          colour,
        });
      },
      layer * 0.5,
    );
  }
  flower.add('gloss', blob(detail, 26), {
    at: [0, 0, 0.02],
    size: [0.47, 0.47, 0.16],
    colour: middle,
  });
  part.join(flower, { at, turn, size });
}

function wheel(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    // Each stretch of the rim has a colour of its own.
    around(CABINS, (angle, index) => {
      const arc = Array.from({ length: 9 }, (_, step) =>
        onWheel(angle + ((step / 8) * Math.PI * 2) / CABINS, RADIUS, side * RIM),
      );
      part.add('gloss', tube(arc, 0.085, detail === 0 ? 1 : detail), {
        colour: cycle(BRIGHT, index),
      });
      bar(
        part,
        'gloss',
        onWheel(angle, 0.3, side * RIM),
        onWheel(angle, RADIUS, side * RIM),
        0.07,
        GARDEN.cream,
        detail,
      );
      const half = angle + Math.PI / CABINS;
      bar(
        part,
        'gloss',
        onWheel(half, 0.3, side * RIM),
        onWheel(half, RADIUS, side * RIM),
        0.045,
        GARDEN.stem,
        detail,
      );
      drum(
        part,
        'gold',
        onWheel(angle, RADIUS, side * (RIM + 0.02)),
        0.17,
        0.2,
        PAINT.gold,
        detail,
      );
      if (detail === 2) return;
      const place = onWheel(half, RADIUS, side * (RIM + 0.1));
      daisy(part, place, [0, side > 0 ? 0 : Math.PI, 0], 0.3, 9, PAINT.white, GARDEN.petal, detail);
      for (let light = 1; light < 7; light++)
        bulb(
          part,
          along(
            onWheel(angle, 0.7, side * (RIM + 0.075)),
            onWheel(angle, RADIUS, side * (RIM + 0.075)),
            light / 7,
          ),
          0.042,
          detail,
        );
      for (const share of [0.2, 0.36, 0.64, 0.8])
        bulb(
          part,
          onWheel(angle + share * (Math.PI / 3), RADIUS, side * (RIM + 0.09)),
          0.045,
          detail,
        );
    });
    hoop(part, 'gloss', [0, 0, side * RIM], 1.15, 0.05, GARDEN.stem, detail);
  }
  drum(part, 'gloss', [0, 0, 0], 0.2, 2.5, GARDEN.stem, detail);
  return part;
}

/** A toadstool to ride in. Its origin is the pin, under the cap. */
function toadstool(cap: string, trim: string, detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 36, 18, 10);
  const dome = (angle: number): [number, number] => [
    0.78 * Math.sin(angle),
    -0.2 + 0.64 * Math.cos(angle),
  ];
  const steps_ = pick(detail, 10, 6, 3);
  const profile = Array.from({ length: steps_ + 1 }, (_, index) =>
    dome((1 - index / steps_) * 1.62),
  );
  part.add('gloss', lathe(profile, sides), { colour: cap });
  // The gills under the cap.
  part.add(
    'cloth',
    lathe(
      [
        [0.77, -0.22],
        [0.6, -0.17],
        [0.1, -0.1],
      ],
      pick(detail, 48, 20, 10),
    ),
    { colour: (x, _, z) => (Math.sin(Math.atan2(x, z) * 24) > 0 ? '#f8e8c8' : '#e6cfa2') },
  );
  if (detail < 2) {
    part.add('gloss', new CylinderGeometry(0.785, 0.76, 0.05, sides, 1, true), {
      at: [0, -0.225, 0],
      colour: GARDEN.cream,
    });
    for (const [angle, tilt, size] of [
      [0.2, 0.75, 0.15],
      [1.4, 0.95, 0.12],
      [2.3, 0.7, 0.14],
      [3.4, 0.95, 0.15],
      [4.4, 0.75, 0.12],
      [5.3, 1.05, 0.13],
      [0.9, 0.3, 0.11],
      [3.9, 0.3, 0.12],
      [5.9, 1.2, 0.09],
    ] as const) {
      const [radius, y] = dome(tilt);
      part.add('gloss', blob(detail, 12), {
        at: polar(angle, radius, y),
        turn: [tilt * Math.cos(angle), 0, -tilt * Math.sin(angle)],
        size: [size, 0.028, size],
        colour: PAINT.white,
      });
    }
    part.add('bulb', new SphereGeometry(0.075, 10, 7), { at: [0, -0.17, 0], colour: PAINT.bulb });
  }
  // Four stems hold up the cap.
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const) {
    bar(
      part,
      'gloss',
      [x * 0.5, -1.02, z * 0.48],
      [x * 0.42, -0.16, z * 0.42],
      0.042,
      GARDEN.cream,
      detail,
    );
  }
  // The cup, with a leafy rim.
  part.add(
    'gloss',
    lathe(
      [
        [0.2, -1.78],
        [0.52, -1.76],
        [0.64, -1.6],
        [0.7, -1.35],
        [0.74, -1.04],
        [0.77, -1.0],
        [0.73, -0.98],
        [0.7, -1.04],
      ],
      sides,
    ),
    { colour: GARDEN.cream },
  );
  part.add(
    'gloss',
    lathe(
      [
        [0.7, -1.02],
        [0.66, -1.35],
        [0.6, -1.66],
        [0, -1.66],
      ],
      sides,
    ),
    { colour: '#e9d5ab' },
  );
  const leaves = pick(detail, 12, 12, 0);
  around(leaves, (angle, index) => {
    for (const flip of [false, true]) {
      part.add(
        'gloss',
        sheet(
          2,
          3,
          (u, v) => {
            const wide = (u - 0.5) * 0.42 * (1 - v) ** 0.7;
            return polar(
              angle + wide / 0.75,
              0.765 - v * 0.045 + (flip ? -0.008 : 0.008),
              -0.99 - v * 0.3,
            );
          },
          flip,
        ),
        { colour: index % 2 ? GARDEN.leaf : GARDEN.stem },
      );
    }
  });
  for (const side of [-1, 1]) {
    part.add('gloss', rounded([0.3, 0.1, 0.72], 0.04, detail), {
      at: [side * (SEAT.x + 0.03), SEAT.y - 0.05, 0],
      colour: trim,
    });
    part.box('gloss', [0.2, 0.28, 0.6], {
      at: [side * (SEAT.x + 0.02), SEAT.y - 0.22, 0],
      colour: '#d9bd86',
    });
    bar(part, 'gold', [0, 0, side * 0.3], [0, 0, side * 0.92], 0.045, PAINT.brass, detail);
    if (detail < 2)
      daisy(
        part,
        [0, -1.42, side * 0.71],
        [side > 0 ? 0.15 : -0.15, side > 0 ? 0 : Math.PI, 0],
        0.17,
        8,
        trim,
        GARDEN.petal,
        1,
      );
  }
  return part;
}

function ladybird(part: Part, at: Point, turn: number, size: number, detail: Detail): void {
  const bug = new Part();
  bug.add('gloss', blob(detail, 20), {
    at: [0, 0.24, 0],
    size: [0.42, 0.36, 0.5],
    colour: '#d8302f',
  });
  bug.add('gloss', blob(detail, 14), {
    at: [0, 0.22, 0.46],
    size: [0.24, 0.22, 0.2],
    colour: '#1d1a1c',
  });
  if (detail < 2) {
    bug.add('gloss', rounded([0.025, 0.3, 0.9], 0.01, 1), {
      at: [0, 0.46, -0.04],
      size: [1, 0.96, 0.94],
      colour: '#1d1a1c',
    });
    for (const side of [-1, 1]) {
      for (const [x, y, z] of [
        [0.2, 0.52, 0.14],
        [0.27, 0.45, -0.2],
        [0.36, 0.33, 0.06],
      ] as const)
        bug.add('gloss', blob(1), {
          at: [side * x, y, z],
          turn: [0, 0, -side * 0.7],
          size: [0.075, 0.03, 0.075],
          colour: '#1d1a1c',
        });
      bug.add('gloss', blob(1), { at: [side * 0.09, 0.32, 0.6], size: 0.055, colour: PAINT.white });
      bug.add('gloss', blob(1), { at: [side * 0.09, 0.32, 0.645], size: 0.026, colour: '#1d1a1c' });
      bar(bug, 'metal', [side * 0.06, 0.4, 0.52], [side * 0.16, 0.62, 0.62], 0.012, '#1d1a1c', 1);
      bug.add('gloss', blob(1), { at: [side * 0.16, 0.63, 0.62], size: 0.03, colour: '#1d1a1c' });
    }
  }
  part.join(bug, { at, turn: [0, turn, 0], size });
}

function base(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    legs(
      part,
      {
        top: [0, AXLE, side * 1.45],
        foot: [2.3, 0, side * 1.75],
        thick: 0.16,
        colour: GARDEN.stem,
        tie: 0.42,
      },
      detail,
    );
    // Leaves grow from the legs, as if they were stems.
    if (detail < 2) {
      for (const leg of [-1, 1])
        for (const [share, long] of [
          [0.22, 0.95],
          [0.62, 0.75],
        ] as const) {
          const at = along([leg * 2.3, 0, side * 1.75], [0, AXLE, side * 1.45], share);
          frond(
            part,
            {
              at,
              turn: leg * 1.25 + (side > 0 ? 0 : 0.5 * leg),
              length: long,
              width: 0.46,
              rise: 0.4,
              droop: 0.42,
              colour: GARDEN.leaf,
            },
            detail,
          );
        }
    }
    // The sunflower does not turn, so its smile is always the right way up.
    const z = side * 1.72;
    const face = side > 0 ? 0 : Math.PI;
    daisy(part, [0, AXLE, z], [0, face, 0], 1.32, 16, GARDEN.petal, '#8a5426', detail);
    if (detail === 2) continue;
    around(20, (angle) =>
      part.add('gloss', blob(1), {
        at: [Math.sin(angle) * 0.56, AXLE + Math.cos(angle) * 0.56, z + side * 0.12],
        size: 0.05,
        colour: GARDEN.seed,
      }),
    );
    for (const eye of [-1, 1]) {
      part.add('gloss', blob(detail, 14), {
        at: [eye * 0.2, AXLE + 0.13, z + side * 0.2],
        size: [0.1, 0.13, 0.05],
        colour: PAINT.white,
      });
      part.add('gloss', blob(detail, 12), {
        at: [eye * 0.185, AXLE + 0.11, z + side * 0.24],
        size: [0.055, 0.075, 0.03],
        colour: '#1b1411',
      });
      part.add('gloss', blob(detail, 12), {
        at: [eye * 0.36, AXLE - 0.1, z + side * 0.165],
        size: [0.1, 0.07, 0.03],
        colour: '#d9704a',
      });
    }
    part.add(
      'gloss',
      tube(
        [
          [-0.27, AXLE - 0.14, z + side * 0.2],
          [-0.14, AXLE - 0.27, z + side * 0.21],
          [0.14, AXLE - 0.27, z + side * 0.21],
          [0.27, AXLE - 0.14, z + side * 0.2],
        ],
        0.03,
        1,
      ),
      { colour: '#4a1f14' },
    );
  }

  planks(part, [0, FLOOR, 0.75], [4.4, 3.6], PAINT.pine, detail);
  part.box('wood', [4.3, FLOOR - 0.08, 3.5], {
    at: [0, (FLOOR - 0.08) / 2, 0.75],
    colour: PAINT.darkOak,
  });
  for (const x of [-1.5, 1.5])
    steps(part, { x, front: 2.95, back: 2.5, width: 1.4, top: FLOOR }, PAINT.pine, detail);
  railings(
    part,
    [
      [
        [-0.7, FLOOR, 2.45],
        [0.7, FLOOR, 2.45],
      ],
      [
        [-2.1, FLOOR, -0.95],
        [2.1, FLOOR, -0.95],
      ],
    ],
    detail,
  );
  surroundings(
    part,
    { halfWidth: 5.7, halfDepth: 4.2, entrance: -1.5, exit: 1.5, until: 2.95 },
    detail,
  );

  // Giant daisies, toadstools and ladybirds make the riders feel small.
  for (const [x, z, high, index] of [
    [-4.6, -2.6, 2.7, 0],
    [-5.0, 0.4, 2.0, 1],
    [4.7, -2.7, 2.4, 2],
    [5.0, 0.2, 2.9, 3],
    [-3.4, -3.4, 1.8, 4],
    [3.5, -3.5, 2.0, 5],
  ] as const) {
    const top: Point = [x + (x < 0 ? 0.16 : -0.16), high, z + 0.12];
    part.add('gloss', tube([[x, 0, z], [x - 0.08, high * 0.5, z], top], 0.05, detail), {
      colour: GARDEN.stem,
    });
    daisy(
      part,
      top,
      [-0.35, x < 0 ? 0.3 : -0.3, 0],
      0.62,
      12,
      cycle([PAINT.white, '#f29ac0', '#f7c022'], index),
      index % 3 === 2 ? '#8a5426' : GARDEN.amber,
      detail,
    );
    if (detail < 2)
      for (const [turn, y] of [
        [0.8, 0.3],
        [-1.6, 0.45],
        [2.7, 0.25],
      ] as const)
        frond(
          part,
          {
            at: [x, high * y, z],
            turn,
            length: 0.7,
            width: 0.3,
            rise: 0.35,
            droop: 0.4,
            colour: GARDEN.leaf,
          },
          detail,
        );
  }
  for (const [x, z, size, index] of [
    [-4.2, 2.6, 0.95, 0],
    [-4.95, 2.9, 0.6, 1],
    [4.2, 2.7, 0.85, 2],
    [4.9, 2.3, 1.05, 0],
    [-2.9, -2.6, 0.7, 2],
  ] as const) {
    part.add(
      'gloss',
      lathe(
        [
          [0.2, 0],
          [0.13, 0.35],
          [0.12, 0.6],
        ],
        pick(detail, 14, 8, 6),
      ),
      { at: [x, 0, z], size, colour: GARDEN.cream },
    );
    part.add(
      'gloss',
      lathe(
        [
          [0.1, 0.55],
          [0.46, 0.5],
          [0.48, 0.58],
          [0.38, 0.82],
          [0.18, 0.98],
          [0, 1.0],
        ],
        pick(detail, 24, 12, 8),
      ),
      { at: [x, 0, z], size, colour: cycle(BRIGHT, index) },
    );
    if (detail < 2)
      around(6, (angle) =>
        part.add('gloss', blob(1), {
          at: [x + Math.sin(angle) * 0.36 * size, 0.83 * size, z + Math.cos(angle) * 0.36 * size],
          size: 0.075 * size,
          colour: PAINT.white,
        }),
      );
  }
  ladybird(part, [-3.4, 0, 3.0], 0.5, 0.9, detail);
  ladybird(part, [3.3, 0, 3.3], -0.6, 0.65, detail);
  ladybird(part, [4.2, 0, -0.9], -0.9, 1.1, detail);
  if (detail < 2) {
    const tufts = pick(detail, 34, 18, 0);
    for (let index = 0; index < tufts; index++) {
      const [x, z] = [(index % 2 ? 1 : -1) * (2.9 + random() * 2.5), -3.8 + random() * 7.4];
      for (const turn of [0, 2.1, 4.2])
        frond(
          part,
          {
            at: [x, 0, z],
            turn: turn + random(),
            length: 0.22,
            width: 0.09,
            rise: 0.34,
            droop: 0.1,
            colour: GARDEN.stem,
          },
          1,
        );
    }
  }
  // The name, painted on a watering-can-green board over the fence.
  part.add('gloss', rounded([2.7, 0.62, 0.1], 0.1, detail), {
    at: [-4.0, 1.5, 4.2],
    colour: '#2f7d3f',
  });
  lettering(
    part,
    'MINI WHEEL',
    { at: [-4.0, 1.5, 4.27], height: 0.3, colour: GARDEN.petal, material: 'gloss' },
    detail,
  );
  for (const x of [-5.0, -3.0])
    bar(part, 'gloss', [x, 0, 4.17], [x, 1.7, 4.17], 0.05, GARDEN.cream, detail);
  if (detail < 2)
    for (const x of [-5.38, -2.62])
      daisy(part, [x, 1.82, 4.24], [0, 0, 0], 0.24, 9, PAINT.white, GARDEN.petal, detail);
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    wheel: wheel(detail),
    'cabin-0': toadstool('#dd3734', '#3d8fd1', detail),
    'cabin-1': toadstool('#f0922a', '#7a55b8', detail),
    'cabin-2': toadstool('#8a55b8', '#f2b632', detail),
  }),
  shading: 0.55,
} satisfies ModelSource;
