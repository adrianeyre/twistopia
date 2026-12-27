import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import {
  PAINT,
  archway,
  bar,
  barrel,
  beam,
  bulb,
  fenceRound,
  finial,
  flag,
  lantern,
  lathe,
  planks,
  railings,
  rounded,
  sheet,
  steps,
  tube,
} from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';

type Point = [number, number, number];

const AXLE = 10;
/** The hull, measured from the axle. It must stay inside the shape in the Ride's definition. */
const LENGTH = 6.9;
const gunwale = (x: number) => -6.72 + 0.036 * x * x + 0.35 * Math.max(0, Math.abs(x) - 4.9) ** 2;
const keel = (x: number) => -8.72 + 0.07 * x * x;
const beamAt = (x: number) =>
  1.76 * Math.max(0, 1 - Math.abs(x / LENGTH) ** (x > 0 ? 4 : 7)) ** 0.6 + (x > 0 ? 0.03 : 0.12);

/** A point on the hull's side. `down` runs from the gunwale at 0 to the keel at 1. */
function hullAt(x: number, down: number, side: number, out: number): Point {
  const wide = beamAt(x) * Math.max(0, 1 - down ** 3.2) ** 0.75;
  return [x, gunwale(x) + (keel(x) - gunwale(x)) * down - out * down * 0.5, side * (wide + out)];
}

const ROWS = [
  [4.4, -6.35, 2.4],
  [3.4, -6.7, 2.6],
  [2.4, -6.92, 2.7],
  [1.4, -7.02, 2.7],
] as const;

function bench(part: Part, x: number, y: number, width: number, detail: Detail): void {
  const back = Math.sign(x);
  part.add('gloss', rounded([0.44, 0.1, width], 0.04, detail), {
    at: [x - back * 0.03, y - 0.05, 0],
    colour: PAINT.darkRed,
  });
  part.add('gloss', rounded([0.1, 0.62, width], 0.04, detail), {
    at: [x + back * 0.25, y + 0.27, 0],
    turn: [0, 0, -back * 0.12],
    colour: PAINT.darkRed,
  });
  part.box('wood', [0.08, 0.7, width + 0.06], {
    at: [x + back * 0.33, y + 0.2, 0],
    turn: [0, 0, -back * 0.12],
    colour: PAINT.oak,
  });
  part.box('wood', [0.4, 0.36, width], { at: [x, y - 0.27, 0], colour: PAINT.darkOak });
  // The step that this row's feet rest on.
  part.box('wood', [1.02, 0.08, width - 0.05], {
    at: [x - back * 0.3, y - 0.47, 0],
    colour: PAINT.pine,
    vary: 0.1,
  });
  if (detail === 2) return;
  bar(
    part,
    'gold',
    [x + back * 0.3, y + 0.6, -width / 2],
    [x + back * 0.3, y + 0.6, width / 2],
    0.03,
    PAINT.gold,
    detail,
  );
  // Lap bar, on two arms that hinge beside the seat.
  const reach = x - back * 0.36;
  part.add(
    'metal',
    tube(
      [
        [x + back * 0.1, y - 0.05, -width / 2 - 0.05],
        [reach, y + 0.24, -width / 2 - 0.02],
        [reach, y + 0.27, 0],
        [reach, y + 0.24, width / 2 + 0.02],
        [x + back * 0.1, y - 0.05, width / 2 + 0.05],
      ],
      0.028,
      detail,
    ),
    { colour: PAINT.steel },
  );
}

/** A golden sea lion under the bowsprit. */
function figurehead(part: Part, detail: Detail): void {
  const form = blend(
    0.12,
    egg([7.12, -4.75, 0], [0.26, 0.5, 0.24]),
    limb([7.15, -4.5, 0], [7.45, -3.95, 0], 0.22, 0.15),
    ball([7.52, -3.8, 0], 0.19),
    limb([7.55, -3.82, 0], [7.78, -3.9, 0], 0.11, 0.07),
    mirroredZ(limb([7.2, -4.55, 0.16], [7.52, -4.85, 0.32], 0.09, 0.04)),
    // The mane.
    limb([7.35, -3.62, 0], [7.12, -4.1, 0], 0.14, 0.2),
  );
  part.add(
    'gold',
    sculpt(
      form,
      [6.6, -5.4, -0.5],
      [8, -3.4, 0.5],
      pick(detail, 0.035, 0.07, 0.16),
      () => PAINT.gold,
    ),
  );
}

const mirroredZ =
  (form: (x: number, y: number, z: number) => number) => (x: number, y: number, z: number) =>
    form(x, y, Math.abs(z));

function emblem(part: Part, [x, y, z]: Point, facing: number, size: number, detail: Detail): void {
  if (detail === 2) return;
  const skull = blend(
    0.05,
    egg([0, 0.08, 0], [0.24, 0.23, 0.1]),
    egg([0, -0.14, 0], [0.14, 0.1, 0.08]),
    mirrored(limb([0, -0.36, 0], [0.34, -0.2, 0], 0.035)),
    mirrored(limb([0, -0.24, 0], [0.34, -0.42, 0], 0.035)),
  );
  part.add(
    'gloss',
    sculpt(
      skull,
      [-0.45, -0.55, -0.15],
      [0.45, 0.36, 0.15],
      pick(detail, 0.022, 0.05, 0.1),
      (px, py) =>
        Math.hypot(Math.abs(px) - 0.095, py - 0.05) < 0.062 ||
        (Math.abs(px) < 0.022 && Math.abs(py + 0.05) < 0.03)
          ? '#1b1713'
          : PAINT.white,
    ),
    { at: [x, y, z], turn: [0, facing, 0], size: [size, size, size * 0.6] },
  );
}

function ship(detail: Detail): Part {
  const part = new Part();
  const long = pick(detail, 56, 24, 10);
  const strakes = pick(detail, 9, 6, 3);
  for (const side of [-1, 1]) {
    const spot = (u: number) => (u * 2 - 1) * LENGTH;
    for (let strake = 0; strake < strakes; strake++) {
      // Each board overlaps the one below it, as on a real clinker-built hull.
      const [top, bottom] = [strake / strakes, (strake + 1) / strakes];
      const board = (u: number, v: number) =>
        hullAt(spot(u), top + (bottom - top) * v, side, detail === 2 ? 0 : 0.045 * v);
      const colour = strake === 0 ? PAINT.red : strake === 1 ? PAINT.cream : PAINT.oak;
      part.add(strake < 2 ? 'gloss' : 'wood', sheet(long, pick(detail, 2, 1, 1), board, side > 0), {
        colour,
        vary: strake < 2 ? 0 : 0.16,
      });
      if (detail < 2) {
        const lip = (u: number, v: number) => hullAt(spot(u), bottom, side, 0.045 * (1 - v));
        part.add('wood', sheet(long, 1, lip, side > 0), { colour: PAINT.darkOak });
      }
    }
    // The inside of the hull.
    part.add(
      'wood',
      sheet(
        long,
        pick(detail, 5, 3, 1),
        (u, v) => hullAt(spot(u) * 0.985, v * 0.9, side, -0.07),
        side < 0,
      ),
      { colour: PAINT.darkOak },
    );
    const rail = Array.from(
      { length: pick(detail, 25, 13, 7) },
      (_, index, all = pick(detail, 24, 12, 6)) => {
        const x = spot(index / all);
        return [x, gunwale(x) + 0.03, side * (beamAt(x) - 0.03)] as Point;
      },
    );
    part.add('gold', tube(rail, 0.065, detail), { colour: PAINT.gold });
    if (detail < 2) {
      const ports = [-5, -4, -3, -2, 0, 2, 3, 4, 5];
      for (const x of ports) {
        const [, y, z] = hullAt(x, 0.42, side, 0.03);
        part.add('gold', rounded([0.46, 0.4, 0.07], 0.03, detail), {
          at: [x, y, z],
          colour: PAINT.gold,
        });
        part.add('matte', rounded([0.34, 0.28, 0.08], 0.02, detail), {
          at: [x, y, z + side * 0.008],
          colour: '#191411',
        });
      }
    }
  }
  // Ends of the ship: the stem at the front, and a flat stern with lit windows.
  part.add(
    'wood',
    tube(
      [
        [5.7, keel(5.7) + 0.02, 0],
        [6.45, keel(6.45) + 0.1, 0],
        [6.93, -5, 0],
        [6.98, -4.2, 0],
        [6.95, -3.5, 0],
      ],
      0.15,
      detail,
    ),
    { colour: PAINT.darkOak },
  );
  bar(part, 'wood', [6.5, -4.0, 0], [8.05, -3.25, 0], 0.09, PAINT.oak, detail);
  figurehead(part, detail);
  part.box('wood', [0.16, 2.05, 0.34], { at: [-6.86, -4.4, 0], colour: PAINT.darkOak });
  part.box('wood', [0.14, 1.72, 1.9], { at: [-6.8, -4.42, 0], colour: PAINT.oak }, 0.4);
  part.add('gold', rounded([0.24, 0.14, 2.2], 0.05, detail), {
    at: [-6.86, -3.52, 0],
    colour: PAINT.gold,
  });
  part.add('gold', rounded([0.24, 0.1, 2.05], 0.04, detail), {
    at: [-6.86, -4.52, 0],
    colour: PAINT.gold,
  });
  if (detail < 2) {
    for (const z of [-0.62, 0, 0.62]) {
      part.add('gold', rounded([0.1, 0.66, 0.44], 0.03, detail), {
        at: [-6.9, -4.02, z],
        colour: PAINT.gold,
      });
      part.add('bulb', rounded([0.1, 0.54, 0.32], 0.02, detail), {
        at: [-6.925, -4.02, z],
        colour: '#ffc766',
      });
    }
  }
  for (const z of [-0.75, 0.75]) lantern(part, [-6.7, -3.05, z], 0.62, detail);

  // Raised decks at both ends.
  for (const end of [-1, 1]) {
    planks(part, [end * 5.5, -5.12, 0], [1.2, beamAt(end * 6) * 1.7], PAINT.pine, detail);
    part.box('wood', [0.1, 0.8, 2.5], { at: [end * 4.9, -5.5, 0], colour: PAINT.oak });
    if (detail < 2) {
      part.add('gold', rounded([0.14, 0.08, 2.56], 0.03, detail), {
        at: [end * 4.9, -5.08, 0],
        colour: PAINT.gold,
      });
      barrel(part, [end * 5.5, -5.12, 0.7], 0.7, detail);
      part.add('wood', rounded([0.5, 0.34, 0.75], 0.05, detail), {
        at: [end * 5.6, -4.95, -0.55],
        colour: PAINT.oak,
      });
      part.add('gold', rounded([0.52, 0.05, 0.77], 0.02, detail), {
        at: [end * 5.6, -4.86, -0.55],
        colour: PAINT.gold,
      });
    }
  }
  for (const [x, y, width] of ROWS) {
    bench(part, x, y, width, detail);
    bench(part, -x, y, width, detail);
  }
  planks(part, [0, -7.47, 0], [1.9, 3], PAINT.pine, detail);

  // Arms from the axle to the hull.
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const foot: Point = [end * 5.05, gunwale(5.05) - 0.1, side * 1.52];
      bar(part, 'gloss', [0, 0, side * 1.42], foot, 0.13, PAINT.red, detail);
      const inner: Point = [end * 1.0, gunwale(1) - 0.1, side * 1.62];
      bar(part, 'gloss', [0, 0, side * 1.42], inner, 0.085, PAINT.cream, detail);
      if (detail < 2) {
        for (let light = 1; light < 9; light++) {
          const share = light / 9;
          bulb(
            part,
            [
              foot[0] * share,
              foot[1] * share,
              side * 1.42 + (foot[2] - side * 1.42) * share + side * 0.13,
            ],
            0.05,
            detail,
          );
        }
      }
    }
    part.add('gold', new CylinderGeometry(0.42, 0.42, 0.14, pick(detail, 28, 14, 8)), {
      at: [0, 0, side * 1.46],
      turn: [Math.PI / 2, 0, 0],
      colour: PAINT.gold,
    });
  }

  // The mast carries on above the axle, with a sail that catches the wind.
  bar(part, 'wood', [0, -7.5, 0], [0, -0.3, 0], 0.13, PAINT.oak, detail);
  bar(part, 'wood', [0, 0.3, 0], [0, 4.15, 0], 0.1, PAINT.oak, detail);
  bar(part, 'wood', [0.12, 3.3, -1.62], [0.12, 3.3, 1.62], 0.07, PAINT.darkOak, detail);
  bar(part, 'wood', [0.12, 0.95, -1.62], [0.12, 0.95, 1.62], 0.06, PAINT.darkOak, detail);
  const sail = (u: number, v: number): Point => [
    0.14 + Math.sin(u * Math.PI) ** 0.7 * Math.sin(v * Math.PI) ** 0.7 * 0.5,
    0.98 + v * 2.3,
    (u - 0.5) * 2.9,
  ];
  part.add('cloth', sheet(pick(detail, 16, 8, 3), pick(detail, 14, 7, 3), sail), {
    colour: (_, y) => (Math.floor((y - 0.98) / 0.46) % 2 ? PAINT.red : PAINT.cream),
  });
  emblem(part, [0.68, 2.2, 0], Math.PI / 2, 1.35, detail);
  part.add(
    'wood',
    lathe(
      [
        [0.16, 3.45],
        [0.38, 3.5],
        [0.46, 3.85],
        [0.42, 3.85],
        [0.35, 3.55],
        [0.1, 3.55],
      ],
      pick(detail, 20, 10, 6),
    ),
    { colour: PAINT.darkOak },
  );
  return part;
}

/** Painted boards cut into waves, in front of and behind the ship. */
function waves(
  part: Part,
  z: number,
  high: number,
  colour: string,
  shift: number,
  detail: Detail,
): void {
  const wave = (u: number, v: number): Point => {
    const x = (u - 0.5) * 17;
    const crest = Math.abs(Math.sin(x * 1.1 + shift)) ** 0.75;
    return [x, 0.12 + v * (high - 0.3 + crest * 0.3), z];
  };
  for (const back of [false, true]) {
    part.add('gloss', sheet(pick(detail, 110, 50, 26), 1, wave, back), {
      at: [0, 0, back ? -0.03 : 0.03],
      colour,
    });
  }
}

function frame(detail: Detail): Part {
  const part = new Part();
  part.box('matte', [20.2, 0.16, 11.2], { at: [0, 0.06, 0], colour: PAINT.concrete }, 1.4);
  for (const side of [-1, 1]) {
    const z = side * 2.75;
    const top: Point = [0, AXLE, z];
    for (const end of [-1, 1]) {
      const foot: Point = [end * 4.6, 0.2, z];
      bar(part, 'gloss', foot, top, 0.2, PAINT.navy, detail);
      // A leg out to the side takes the sideways push.
      if (side < 0)
        bar(
          part,
          'gloss',
          [end * 3.4, 0.2, side * 5.1],
          [end * 0.9, 8.0, z],
          0.13,
          PAINT.navy,
          detail,
        );
      part.box('matte', [1, 0.4, 0.9], { at: [foot[0], 0.24, z], colour: '#8f897d' });
      if (detail < 2) {
        for (let light = 1; light < 14; light++) {
          const share = light / 14;
          bulb(
            part,
            [foot[0] * (1 - share), 0.2 + (AXLE - 0.2) * share, z + side * 0.21],
            0.06,
            detail,
          );
        }
      }
    }
    for (const height of [4.6, 7.4]) {
      const half = 4.6 * (1 - (height - 0.2) / (AXLE - 0.2));
      bar(part, 'gloss', [-half, height, z], [half, height, z], 0.1, PAINT.navy, detail);
    }
    part.add('gloss', new CylinderGeometry(0.62, 0.62, 0.5, pick(detail, 32, 16, 8)), {
      at: top,
      turn: [Math.PI / 2, 0, 0],
      colour: PAINT.red,
    });
    if (detail < 2) {
      part.add('gold', new TorusGeometry(0.62, 0.05, 8, pick(detail, 36, 18, 8)), {
        at: [0, AXLE, z + side * 0.25],
        colour: PAINT.gold,
      });
      emblem(part, [0, AXLE + 0.06, z + side * 0.27], side > 0 ? 0 : Math.PI, 1.05, detail);
      const star = 12;
      for (let index = 0; index < star; index++) {
        const angle = (index / star) * Math.PI * 2;
        bulb(
          part,
          [Math.sin(angle) * 0.62, AXLE + Math.cos(angle) * 0.62, z + side * 0.3],
          0.05,
          detail,
        );
      }
    }
    flag(part, [0, AXLE + 0.55, z], 2.6, side > 0 ? PAINT.red : PAINT.yellow, detail);
    waves(part, side * 2.12, 1.0, PAINT.blue, side, detail);
    waves(part, side * 2.24, 0.75, PAINT.teal, side + 1.3, detail);
  }
  bar(part, 'metal', [0, AXLE, -2.9], [0, AXLE, 2.9], 0.2, PAINT.steel, detail);

  // The drive wheel sits just below the keel, with a small gap.
  part.add(
    'matte',
    new TorusGeometry(0.34, 0.12, pick(detail, 10, 6, 4), pick(detail, 28, 14, 8)),
    {
      at: [0, 0.4, 0],
      colour: '#1d1d1f',
    },
  );
  part.box('metal', [1.3, 0.42, 1.1], { at: [0, 0.33, 0], colour: PAINT.iron });

  // Boarding platform, level with the deck.
  const top = 2.5;
  planks(part, [0, top, 2.98], [7.9, 1.3], PAINT.pine, detail);
  for (const x of [-3.8, -1.3, 1.3, 3.8]) {
    for (const z of [2.45, 3.5]) beam(part, [x, 0.1, z], [x, top - 0.08, z], 0.16, PAINT.darkOak);
    if (detail < 2 && x < 3) beam(part, [x, 0.3, 3.5], [x + 2.5, top - 0.2, 3.5], 0.09, PAINT.oak);
  }
  for (const x of [-3, 3]) {
    steps(part, { x, front: 5.75, back: 3.6, width: 1.5, top }, PAINT.pine, detail);
    railings(
      part,
      [-0.8, 0.8].map((side) => [
        [x + side, 0.05, 5.7],
        [x + side, top, 3.6],
      ]),
      detail,
    );
  }
  railings(
    part,
    [
      [
        [-2.2, top, 3.6],
        [2.2, top, 3.6],
      ],
      [
        [-3.95, top, 2.4],
        [-3.95, top, 3.6],
        [-3.8, top, 3.6],
      ],
      [
        [3.95, top, 2.4],
        [3.95, top, 3.6],
        [3.8, top, 3.6],
      ],
    ],
    detail,
  );
  fenceRound(part, 10.2, 5.7, [-3, 3], detail);
  archway(part, [-3, 0, 5.7], true, detail);
  archway(part, [3, 0, 5.7], false, detail);
  if (detail < 2) {
    for (const [x, z, size] of [
      [-7.6, 4.6, 1.1],
      [-6.8, 4.9, 0.9],
      [7.4, 4.7, 1.1],
      [8.2, 4.4, 0.95],
    ] as const) {
      barrel(part, [x, 0.13, z], size, detail);
    }
    for (const x of [-8.6, 8.6]) {
      // A cannon on a small carriage.
      bar(part, 'metal', [x, 0.75, 3.5], [x, 0.95, 4.9], 0.17, PAINT.iron, detail);
      part.add('metal', new SphereGeometry(0.21, 14, 10), {
        at: [x, 0.74, 3.45],
        colour: PAINT.iron,
      });
      part.box('wood', [0.6, 0.32, 1.1], { at: [x, 0.48, 3.9], colour: PAINT.oak });
      for (const [dx, z] of [
        [-0.36, 3.6],
        [0.36, 3.6],
        [-0.36, 4.25],
        [0.36, 4.25],
      ] as const) {
        part.add('wood', new CylinderGeometry(0.2, 0.2, 0.1, 14), {
          at: [x + dx, 0.33, z],
          turn: [0, 0, Math.PI / 2],
          colour: PAINT.darkOak,
        });
      }
    }
    for (const x of [-10.2, 10.2]) finial(part, [x, 1.05, 5.7], 0.25, detail);
  }
  return part;
}

export default {
  build: (detail) => ({ static: frame(detail), swing: ship(detail) }),
  shading: 0.6,
} satisfies ModelSource;
