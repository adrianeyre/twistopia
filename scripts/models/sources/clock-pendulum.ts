import { CylinderGeometry } from 'three';
import { cutout, polygon } from '../kit/buildings.ts';
import { PAINT, bar, beam, lathe, rounded, tube } from '../kit/fairground.ts';
import { tree, tufts } from '../kit/landscape.ts';
import { bush } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import {
  along,
  around,
  blob,
  cycle,
  drum,
  hoop,
  plaque,
  spark,
  surroundings,
} from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { gable } from '../kit/rustic.ts';
import { blend, egg, limb, sculpt } from '../kit/sculpt.ts';
import { doubleBench, frontDeck, lights, links, nameBoard } from '../kit/swings.ts';

/** These follow the Ride's definition. */
const AXLE = 6.8;
const ARM = 5;
const LEG = 1.75;
const FOOT = 2.6;
const TOP = 1;
/** The wheels at the back of the clock. Each has a place, a number of teeth and a size. */
const COGS = [
  { at: [-0.62, 6.35, -2.08], teeth: 24, radius: 0.84 },
  { at: [0.64, 6.35, -2.08], teeth: 12, radius: 0.42 },
  { at: [0.64, 7.4, -2.08], teeth: 18, radius: 0.63 },
] as const;

/** Half a tooth's turn, so that the small wheel's teeth fall between those of its neighbours. */
const MESH = [0, Math.PI / 12, 0] as const;

const ALPINE = {
  walnut: '#5b3720',
  chestnut: '#87542d',
  honey: '#bd8747',
  roof: '#a8392b',
  plaster: '#f4e6c6',
  green: '#3f7d4a',
  leaf: '#55994f',
  red: '#c5342c',
  blue: '#3f86b8',
  ink: '#2b1a10',
} as const;

const WALL = { half: 2.05, low: 5.35, eave: 7.75, ridge: 9.75, front: 1.86, back: -1.86 } as const;

/** A five-petalled mountain flower that faces +Z. */
function edelweiss(part: Part, at: Point, size: number, colour: string, detail: Detail, face = 1) {
  if (detail === 2) return;
  around(5, (angle) =>
    part.add('gloss', blob(1), {
      at: [at[0] + Math.sin(angle) * size * 0.55, at[1] + Math.cos(angle) * size * 0.55, at[2]],
      size: [size * 0.36, size * 0.36, size * 0.14],
      colour,
    }),
  );
  part.add('gloss', blob(1), {
    at: [at[0], at[1], at[2] + face * size * 0.08],
    size: [size * 0.26, size * 0.26, size * 0.18],
    colour: PAINT.yellow,
  });
}

/** A toothed wheel with spokes. It turns about its own middle, and one tooth points up. */
function cog(teeth: number, radius: number, colour: string, detail: Detail): Part {
  const part = new Part();
  const [low, high] = [radius * (1 - 1.7 / teeth), radius * (1 + 1.4 / teeth)];
  const step = (Math.PI * 2) / teeth;
  const edge = Array.from({ length: teeth }, (_, tooth) =>
    (
      [
        [-0.32, low],
        [-0.15, high],
        [0.15, high],
        [0.32, low],
      ] as const
    ).map(([share, size]) => {
      const angle = (tooth + share) * step;
      return [Math.sin(angle) * size, Math.cos(angle) * size] as const;
    }),
  ).flat();
  const sides = pick(detail, 28, 16, 8);
  const inner = Array.from({ length: sides }, (_, side) => {
    const angle = (side / sides) * Math.PI * 2;
    return [Math.sin(angle) * radius * 0.7, Math.cos(angle) * radius * 0.7] as const;
  });
  const shape = polygon([...edge].reverse());
  shape.holes.push(polygon(inner));
  part.add('gold', plaque(shape, 0.14, detail === 0 ? 1 : detail), { colour });
  for (let spoke = 0; spoke < 5; spoke++) {
    const angle = (spoke / 5) * Math.PI * 2;
    bar(
      part,
      'gold',
      [0, 0, 0],
      [Math.sin(angle) * radius * 0.75, Math.cos(angle) * radius * 0.75, 0],
      radius * 0.075,
      colour,
      detail === 0 ? 1 : 2,
    );
  }
  drum(part, 'gold', [0, 0, 0], radius * 0.24, 0.2, colour, detail);
  drum(part, 'metal', [0, 0, 0], radius * 0.11, 0.26, PAINT.iron, detail);
  return part;
}

/** Both hands, as one piece, set to ten past ten. The origin is the middle of the clock's face. */
function hands(detail: Detail): Part {
  const part = new Part();
  for (const [angle, long, wide] of [
    [-1.02, 0.62, 0.15],
    [1.05, 0.95, 0.12],
  ] as const) {
    const shape = polygon(
      (
        [
          [-wide * 0.35, -0.16],
          [-wide * 0.3, long * 0.5],
          [-wide, long * 0.66],
          [0, long],
          [wide, long * 0.66],
          [wide * 0.3, long * 0.5],
          [wide * 0.35, -0.16],
        ] as const
      )
        .map(([x, y]) => [x, y] as const)
        .reverse(),
    );
    part.add('gloss', plaque(shape, 0.04, detail === 0 ? 1 : detail), {
      at: [0, 0, long > 0.8 ? 0.05 : 0],
      turn: [0, 0, -angle],
      colour: ALPINE.ink,
    });
  }
  drum(part, 'gold', [0, 0, 0.05], 0.11, 0.14, PAINT.gold, detail);
  return part;
}

/** A pendulum rod with a bright brass bob, which splits to pass both sides of the balcony. */
function rod(detail: Detail): Part {
  const part = new Part();
  drum(part, 'gold', [0, 0, 0], 0.4, 0.7, PAINT.brass, detail);
  bar(part, 'metal', [0, 0, -LEG], [0, 0, LEG], 0.12, PAINT.iron, detail);
  for (const x of [-0.13, 0.13])
    bar(part, 'gold', [x, 0, 0], [x, -2.8, 0], 0.045, PAINT.brass, detail);
  bar(part, 'metal', [0, 0, 0], [0, -4.05, 0], 0.06, PAINT.steel, detail);
  const sides = pick(detail, 48, 24, 12);
  for (const side of [-1, 1]) {
    part.add(
      'gold',
      lathe(
        [
          [0, 0.17],
          [0.3, 0.15],
          [0.34, 0.18],
          [0.4, 0.14],
          [0.6, 0.09],
          [0.66, 0.12],
          [0.72, 0.06],
          [0.73, 0],
        ],
        sides,
      ),
      { at: [0, -3.15, 0], turn: [(side * Math.PI) / 2, 0, 0], colour: '#f0b94b' },
    );
    if (detail < 2) {
      around(16, (angle) =>
        spark(
          part,
          [Math.sin(angle) * 0.5, -3.15 + Math.cos(angle) * 0.5, side * 0.13],
          0.036,
          detail,
        ),
      );
      edelweiss(part, [0, -3.15, side * 0.19], 0.3, PAINT.white, detail, side);
    }
  }
  // The fork.
  const yoke: Point[] = [
    [0, -ARM, -1.36],
    [0, -4.45, -1.36],
    [0, -4.12, -1.2],
    [0, -4.02, -0.7],
    [0, -4, 0],
    [0, -4.02, 0.7],
    [0, -4.12, 1.2],
    [0, -4.45, 1.36],
    [0, -ARM, 1.36],
  ];
  part.add('gold', tube(yoke, 0.075, detail), { colour: PAINT.brass });
  for (const side of [-1, 1]) {
    drum(part, 'gold', [0, -ARM, side * 1.36], 0.2, 0.2, PAINT.gold, detail);
    bar(part, 'metal', [0, -ARM, side * 1.1], [0, -ARM, side * 1.4], 0.07, PAINT.iron, detail);
  }
  return part;
}

/** The balcony that people sit on. Its floor always stays level. */
function balcony(detail: Detail): Part {
  const part = new Part();
  const [half, deep] = [1.85, 1.12];
  part.add('wood', rounded([half * 2, 0.14, deep * 2], 0.04, detail), {
    at: [0, -0.86, 0],
    colour: ALPINE.honey,
  });
  // Carved brackets curl under it.
  for (const side of [-1, 1])
    for (const x of [-1.3, 0, 1.3])
      part.add(
        'wood',
        sculpt(
          blend(
            0.05,
            limb([x, -0.96, side * 0.9], [x, -0.98, side * 0.35], 0.07),
            limb([x, -0.98, side * 0.35], [x, -1.0, side * 0.1], 0.07, 0.05),
          ),
          [x - 0.12, -1.1, Math.min(side * 0.02, side * 1)],
          [x + 0.12, -0.84, Math.max(side * 0.02, side * 1)],
          pick(detail, 0.05, 0.08, 0.14),
          () => ALPINE.walnut,
        ),
      );
  doubleBench(
    part,
    { y: -0.35, z: 0.3, width: 3.1, seats: 5 },
    { pad: ALPINE.green, wood: ALPINE.walnut },
    detail,
  );
  part.box('wood', [3.1, 0.34, 0.4], { at: [0, -0.64, 0], colour: ALPINE.chestnut });
  // Fretwork boards with hearts, a rail, and window boxes full of flowers.
  for (const side of [-1, 1]) {
    const boards = pick(detail, 13, 13, 1);
    for (let index = 0; index < boards; index++) {
      const wide = (half * 2) / boards;
      const x = -half + wide * (index + 0.5);
      part.add('wood', rounded([wide - (boards > 1 ? 0.03 : 0), 0.5, 0.05], 0.015, detail), {
        at: [x, -0.56, side * (deep - 0.03)],
        colour: index % 2 ? ALPINE.chestnut : ALPINE.honey,
      });
      if (detail < 2 && index % 2 === 0) heart(part, [x, -0.52, side * deep], 0.07, side, detail);
    }
    part.add('wood', rounded([half * 2 + 0.1, 0.08, 0.12], 0.03, detail), {
      at: [0, -0.28, side * (deep - 0.03)],
      colour: ALPINE.walnut,
    });
    for (const x of [-1.05, 1.05]) {
      part.add('wood', rounded([1.2, 0.18, 0.2], 0.03, detail), {
        at: [x, -0.42, side * (deep + 0.1)],
        colour: ALPINE.red,
      });
      const blooms = pick(detail, 12, 8, 2);
      for (let index = 0; index < blooms; index++) {
        const place: Point = [
          x + ((index + 0.5) / blooms - 0.5) * 1.1,
          -0.29 + (index % 2) * 0.05,
          side * (deep + 0.08 + (index % 3) * 0.03),
        ];
        part.add('leaf', blob(2), {
          at: [place[0], place[1] - 0.03, place[2]],
          size: [0.1, 0.07, 0.09],
          colour: ALPINE.leaf,
        });
        part.add('gloss', blob(detail === 0 ? 1 : 2), {
          at: [place[0], place[1] + 0.03, place[2]],
          size: [0.065, 0.045, 0.065],
          colour: cycle([ALPINE.red, PAINT.white, '#e9739a', PAINT.yellow], index),
        });
      }
    }
  }
  for (const end of [-1, 1]) {
    part.add('wood', rounded([0.06, 0.95, deep * 2], 0.02, detail), {
      at: [end * half, -0.36, 0],
      colour: ALPINE.honey,
    });
    part.add('wood', rounded([0.14, 0.1, deep * 2 + 0.1], 0.03, detail), {
      at: [end * half, 0.14, 0],
      colour: ALPINE.walnut,
    });
    if (detail < 2) {
      const plate = new Part();
      heart(plate, [0, 0, 0], 0.22, 1, detail);
      part.join(plate, { at: [end * (half + 0.03), -0.32, 0], turn: [0, (end * Math.PI) / 2, 0] });
      lights(part, [end * half, 0.22, -deep], [end * half, 0.22, deep], 8, 0.04, detail);
    }
  }
  return part;
}

function heart(part: Part, [x, y, z]: Point, size: number, face: number, detail: Detail): void {
  const outline = Array.from(
    { length: pick(detail, 22, 14, 8) },
    (_, step, count = pick(detail, 22, 14, 8)) => {
      const angle = (step / count) * Math.PI * 2;
      return [
        Math.sin(angle) ** 3 * size,
        ((13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle)) / 16) * size,
      ] as const;
    },
  );
  part.add('gloss', plaque(polygon([...outline].reverse()), 0.05, 1), {
    at: [x, y, z + face * 0.012],
    colour: ALPINE.red,
  });
}

/** Leaves carved from wood, spreading from one place along both sides of a branch. */
function carvedLeaves(
  part: Part,
  from: Point,
  to: Point,
  count: number,
  size: number,
  colour: string,
  detail: Detail,
) {
  bar(part, 'wood', from, to, 0.05, ALPINE.walnut, detail);
  const run = Math.atan2(to[1] - from[1], to[0] - from[0]);
  for (let leaf = 0; leaf < count; leaf++)
    for (const side of [-1, 1]) {
      const [x, y, z] = along(from, to, (leaf + 0.5) / count);
      const turn = run + side * 0.85;
      part.add('wood', blob(detail === 0 ? 1 : 2), {
        at: [x + Math.cos(turn) * size * 0.8, y + Math.sin(turn) * size * 0.8, z + 0.03],
        turn: [0, 0, turn],
        size: [size, size * 0.42, 0.06],
        colour,
        vary: 0.12,
      });
    }
}

/** The cuckoo. It faces +Z, with its feet at the origin. */
function cuckoo(detail: Detail): Part {
  const part = new Part();
  const form = blend(
    0.06,
    egg([0, 0.32, -0.04], [0.19, 0.22, 0.27]),
    egg([0, 0.56, 0.12], [0.15, 0.15, 0.15]),
    limb([0, 0.3, -0.24], [0, 0.4, -0.55], 0.09, 0.05),
  );
  part.add(
    'gloss',
    sculpt(
      form,
      [-0.25, 0.05, -0.65],
      [0.25, 0.76, 0.35],
      pick(detail, 0.034, 0.055, 0.11),
      (_, y, z) => (y < 0.42 && z > 0.02 ? PAINT.cream : ALPINE.blue),
    ),
  );
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    part.add('gloss', blob(1), {
      at: [side * 0.18, 0.34, -0.08],
      turn: [0.2, side * 0.2, 0],
      size: [0.045, 0.13, 0.25],
      colour: '#2f6890',
    });
    part.add('gloss', blob(1), {
      at: [side * 0.075, 0.6, 0.235],
      size: 0.034,
      colour: PAINT.white,
    });
    part.add('gloss', blob(1), { at: [side * 0.08, 0.605, 0.262], size: 0.018, colour: '#16110d' });
  }
  // An open beak: "cuckoo!"
  for (const [y, turn] of [
    [0.575, 1.25],
    [0.52, 1.95],
  ] as const)
    part.add('gloss', new CylinderGeometry(0.004, 0.05, 0.19, 8), {
      at: [0, y, 0.33],
      turn: [turn, 0, 0],
      colour: '#f0a52c',
    });
  bar(part, 'gold', [0, -0.02, -0.4], [0, 0.18, -0.04], 0.025, PAINT.brass, detail);
  return part;
}

/** The front or back of the house, with an opening at the bottom for the pendulum. */
function wall(part: Part, z: number, detail: Detail): void {
  const { half, low, eave, ridge } = WALL;
  const shape = polygon([
    [-half, low],
    [half, low],
    [half, eave],
    [0, ridge - 0.12],
    [-half, eave],
  ]);
  part.add('wood', cutout(shape, 0.12, detail), { at: [0, 0, z - 0.06], colour: ALPINE.chestnut });
  if (detail === 2) return;
  const face = z + Math.sign(z) * 0.07;
  // Boards run up it, with a carved band along the bottom.
  for (let board = -7; board <= 7; board++) {
    const x = board * 0.27;
    const top = eave + (1 - Math.abs(x) / half) * (ridge - 0.2 - eave);
    part.box('wood', [0.045, top - low, 0.03], {
      at: [x, (top + low) / 2, face],
      colour: ALPINE.walnut,
    });
  }
  for (let tooth = 0; tooth < 13; tooth++)
    part.add('wood', new CylinderGeometry(0.16, 0.16, 0.08, 14), {
      at: [(tooth - 6) * 0.325, low, face],
      turn: [Math.PI / 2, 0, 0],
      colour: ALPINE.honey,
    });
}

function clockFace(part: Part, detail: Detail): void {
  const z = WALL.front + 0.1;
  drum(part, 'wood', [0, AXLE, z], 1.32, 0.14, ALPINE.walnut, detail);
  drum(part, 'gloss', [0, AXLE, z + 0.05], 1.18, 0.12, ALPINE.plaster, detail);
  hoop(part, 'gold', [0, AXLE, z + 0.1], 1.2, 0.055, PAINT.gold, detail);
  if (detail === 2) return;
  hoop(part, 'gold', [0, AXLE, z + 0.105], 0.68, 0.018, PAINT.gold, detail);
  around(12, (angle, hour) => {
    const at: Point = [Math.sin(angle) * 0.93, AXLE + Math.cos(angle) * 0.93, z + 0.115];
    // Long wooden marks for the quarters, and short pairs for the rest.
    const mark = new Part();
    for (const x of hour % 3 ? [0] : [-0.055, 0.055])
      mark.box('gloss', [hour % 3 ? 0.06 : 0.055, hour % 3 ? 0.2 : 0.3, 0.03], {
        at: [x, 0, 0],
        colour: ALPINE.ink,
      });
    part.join(mark, { at, turn: [0, 0, -angle] });
  });
  around(24, (angle) =>
    spark(part, [Math.sin(angle) * 1.31, AXLE + Math.cos(angle) * 1.31, z + 0.1], 0.045, detail),
  );
}

/** A heavy pine cone on a chain, which winds the clock. */
function pineCone(part: Part, [x, top, z]: Point, low: number, detail: Detail): void {
  links(
    part,
    [
      [x, top, z],
      [x, low + 0.82, z],
    ],
    0.1,
    PAINT.brass,
    detail === 0 ? 1 : 2,
  );
  part.add('wood', blob(detail), {
    at: [x, low + 0.4, z],
    size: [0.17, 0.4, 0.17],
    colour: ALPINE.walnut,
  });
  if (detail === 2) return;
  for (let row = 0; row < 7; row++) {
    const share = (row + 0.5) / 7;
    const out = 0.2 * Math.sin(Math.PI * (0.16 + share * 0.74));
    around(
      7,
      (angle) =>
        part.add('wood', blob(2), {
          at: [x + Math.sin(angle) * out, low + 0.08 + share * 0.66, z + Math.cos(angle) * out],
          turn: [0.5, angle, 0],
          size: [0.085, 0.085, 0.05],
          colour: row % 2 ? ALPINE.chestnut : '#71441f',
        }),
      (row % 2) * 0.45,
    );
  }
}

function house(part: Part, detail: Detail): void {
  const { half, low, eave, ridge, front, back } = WALL;
  wall(part, front, detail);
  wall(part, back, detail);
  for (const side of [-1, 1]) {
    part.box('wood', [0.12, eave - low, front - back], {
      at: [side * half, (eave + low) / 2, 0],
      colour: ALPINE.honey,
    });
    // A shuttered window in each side, lit from inside.
    part.box('glow', [0.05, 0.8, 0.8], { at: [side * (half + 0.06), 6.75, 0], colour: '#ffc765' });
    if (detail < 2) {
      for (const z of [-0.62, 0.62])
        part.add('wood', rounded([0.07, 0.9, 0.42], 0.02, detail), {
          at: [side * (half + 0.08), 6.75, z],
          colour: ALPINE.green,
        });
      part.box('wood', [0.08, 0.05, 0.84], {
        at: [side * (half + 0.07), 6.75, 0],
        colour: ALPINE.walnut,
      });
      part.box('wood', [0.08, 0.84, 0.05], {
        at: [side * (half + 0.07), 6.75, 0],
        colour: ALPINE.walnut,
      });
    }
  }
  // The roof ridge runs from front to back, so it is built sideways and turned.
  const roof = new Part();
  gable(
    roof,
    {
      left: back - 0.62,
      right: front + 0.62,
      front: half + 0.55,
      back: -half - 0.55,
      eave: eave - 0.42,
      ridge: ridge + 0.12,
      colour: ALPINE.roof,
      rows: pick(detail, 9, 5, 2),
    },
    detail,
  );
  part.join(roof, { turn: [0, -Math.PI / 2, 0] });
  // Carved barge boards along the front and back edges, and a crown of leaves over the top.
  for (const z of [front + 0.66, back - 0.66]) {
    const face = Math.sign(z);
    for (const side of [-1, 1]) {
      const [from, to]: [Point, Point] = [
        [side * (half + 0.55), eave - 0.46, z],
        [0, ridge + 0.08, z],
      ];
      beam(part, from, to, 0.16, ALPINE.walnut);
      if (detail < 2) {
        lights(
          part,
          [from[0], from[1], z + face * 0.1],
          [to[0], to[1], z + face * 0.1],
          15,
          0.05,
          detail,
        );
      }
    }
  }
  const crest = front + 0.76;
  for (const side of [-1, 1]) {
    carvedLeaves(
      part,
      [side * 0.1, ridge + 0.1, crest],
      [side * 1.45, ridge - 0.55, crest],
      pick(detail, 5, 4, 2),
      0.24,
      ALPINE.leaf,
      detail,
    );
    if (detail < 2) {
      edelweiss(part, [side * 0.55, ridge + 0.02, crest + 0.1], 0.26, ALPINE.red, detail);
      edelweiss(part, [side * 1.2, ridge - 0.36, crest + 0.1], 0.22, PAINT.white, detail);
    }
  }
  const bird = cuckoo(detail);
  part.join(bird, { at: [0, ridge + 0.16, crest - 0.12], size: 0.95 });

  // The cuckoo's own little door, open, above the clock.
  const door = front + 0.1;
  part.box('matte', [0.62, 0.72, 0.06], { at: [0, 8.62, door - 0.02], colour: ALPINE.ink });
  if (detail < 2) {
    for (const side of [-1, 1]) {
      part.add('wood', rounded([0.36, 0.76, 0.05], 0.02, detail), {
        at: [side * 0.44, 8.62, door + 0.15],
        turn: [0, side * -1.05, 0],
        colour: ALPINE.green,
      });
      part.box('wood', [0.07, 0.86, 0.1], { at: [side * 0.33, 8.62, door], colour: ALPINE.honey });
    }
    part.box('wood', [0.8, 0.08, 0.34], { at: [0, 8.22, door + 0.12], colour: ALPINE.honey });
  }
  part.join(cuckoo(detail), { at: [0, 8.27, door + 0.24], size: 0.86 });
}

function frame(part: Part, detail: Detail): void {
  for (const side of [-1, 1]) {
    const z = side * LEG;
    for (const end of [-1, 1]) {
      // Turned and painted posts carry the house.
      beam(part, [end * FOOT, 0.1, z], [end * 1.92, WALL.low + 0.1, z], 0.26, ALPINE.walnut);
      if (detail < 2) {
        for (const share of [0.24, 0.5, 0.76]) {
          const at = along([end * FOOT, 0.1, z], [end * 1.92, WALL.low + 0.1, z], share);
          part.add('gloss', rounded([0.36, 0.16, 0.36], 0.05, detail), {
            at,
            turn: [0, 0, end * 0.12],
            colour: share === 0.5 ? ALPINE.red : ALPINE.green,
          });
        }
        lights(
          part,
          [end * FOOT, 0.8, z + side * 0.15],
          [end * 1.92, WALL.low, z + side * 0.15],
          13,
          0.045,
          detail,
        );
      }
      part.add('matte', rounded([0.62, 0.32, 0.62], 0.06, detail), {
        at: [end * FOOT, 0.2, z],
        colour: '#a39c8d',
      });
      beam(part, [end * 2.05, 4.2, z], [end * 1.25, WALL.low + 0.05, z], 0.14, ALPINE.chestnut);
    }
  }
  for (const end of [-1, 1])
    beam(part, [end * 2.12, 3.85, -LEG], [end * 2.12, 3.85, LEG], 0.16, ALPINE.walnut);
}

function base(detail: Detail): Part {
  const part = new Part();
  surroundings(
    part,
    { halfWidth: 5.7, halfDepth: 4.2, entrance: -1.5, exit: 1.5, until: 3.95, plate: '#8fb466' },
    detail,
  );
  frame(part, detail);
  house(part, detail);
  clockFace(part, detail);
  // A backing plate for the wheels that turn at the back.
  drum(part, 'wood', [0, 6.8, WALL.back - 0.08], 1.36, 0.08, ALPINE.walnut, detail);
  if (detail < 2) hoop(part, 'gold', [0, 6.8, WALL.back - 0.12], 1.36, 0.05, PAINT.gold, detail);
  for (const { at } of COGS)
    bar(
      part,
      'metal',
      [at[0], at[1], WALL.back],
      [at[0], at[1], at[2] - 0.12],
      0.05,
      PAINT.iron,
      detail,
    );
  for (const [x, low] of [
    [-1.62, 3.5],
    [1.62, 2.95],
  ] as const)
    pineCone(part, [x, WALL.low + 0.1, WALL.front + 0.14], low, detail);

  frontDeck(
    part,
    {
      top: TOP,
      half: 2.45,
      back: 1.42,
      front: 2.75,
      foot: 3.95,
      doors: [-1.5, 1.5],
      boards: ALPINE.honey,
      timber: ALPINE.walnut,
    },
    detail,
  );
  part.add('matte', new CylinderGeometry(1, 1.02, 0.05, pick(detail, 36, 18, 10)), {
    at: [0, 0.1, -0.1],
    size: [3.9, 1, 1.9],
    colour: '#d8c79c',
  });
  nameBoard(
    part,
    'CLOCK PENDULUM',
    {
      at: [-3.9, 2.2, 3.55],
      high: 0.23,
      board: ALPINE.walnut,
      trim: ALPINE.green,
      ink: PAINT.gold,
      posts: ALPINE.chestnut,
    },
    detail,
  );
  for (const [x, z, high] of [
    [-4.9, -3.2, 4.4],
    [4.7, -3.3, 5.2],
    [5, -1.5, 3.3],
  ] as const)
    tree(part, 'pine', [x, 0.05, z], high, detail);
  for (const [x, z, size, bloom] of [
    [4.4, 3.4, 0.8, ALPINE.red],
    [5, 2.5, 0.65, PAINT.white],
    [-5, 1.9, 0.75, '#e9739a'],
    [-3.7, -3.5, 0.7, PAINT.yellow],
    [2.4, -3.5, 0.6, PAINT.white],
  ] as const)
    bush(part, [x, 0.07, z], size, ALPINE.leaf, detail, bloom);
  goat(part, [3.9, 0.09, 0.9], detail);
  if (detail < 2)
    tufts(
      part,
      Array.from({ length: 26 }, (_, index) => [
        (index % 2 ? 1 : -1) * (3.3 + ((index * 0.73) % 2.2)),
        0.09,
        -3.8 + ((index * 1.37) % 7.4),
      ]),
      detail,
    );
  return part;
}

/** A mountain goat with a bell, which stops to look at the time. */
function goat(part: Part, at: Point, detail: Detail): void {
  const one = new Part();
  const form = blend(
    0.07,
    egg([0, 0.72, 0], [0.24, 0.26, 0.46]),
    limb([0, 0.85, 0.32], [0, 1.18, 0.5], 0.15, 0.1),
    limb([0, 1.24, 0.52], [0, 1.12, 0.78], 0.125, 0.075),
    limb([0, 1.05, 0.74], [0, 0.9, 0.72], 0.05, 0.015),
    limb([0, 0.9, -0.42], [0, 1.04, -0.55], 0.06, 0.03),
    ...[-1, 1].flatMap((side) => [
      limb([side * 0.13, 0.6, 0.27], [side * 0.14, 0.05, 0.28], 0.075, 0.05),
      limb([side * 0.13, 0.6, -0.28], [side * 0.14, 0.05, -0.3], 0.085, 0.05),
      limb([side * 0.1, 1.26, 0.48], [side * 0.25, 1.2, 0.44], 0.05, 0.025),
    ]),
  );
  one.add(
    'matte',
    sculpt(
      form,
      [-0.35, -0.02, -0.68],
      [0.35, 1.45, 0.95],
      pick(detail, 0.042, 0.066, 0.15),
      (_, y, z) => (y < 0.16 ? '#4a4038' : z < -0.05 && y > 0.5 ? '#b98a5a' : PAINT.white),
    ),
  );
  if (detail < 2) {
    for (const side of [-1, 1]) {
      one.add(
        'gloss',
        tube(
          [
            [side * 0.06, 1.33, 0.48],
            [side * 0.1, 1.55, 0.4],
            [side * 0.14, 1.62, 0.24],
          ],
          0.03,
          1,
        ),
        { colour: '#6b5a48' },
      );
      one.add('gloss', blob(1), { at: [side * 0.1, 1.24, 0.61], size: 0.022, colour: '#16110d' });
    }
    one.add(
      'gloss',
      tube(
        [
          [-0.15, 0.98, 0.4],
          [0, 0.88, 0.53],
          [0.15, 0.98, 0.4],
          [0, 1.08, 0.3],
        ],
        0.022,
        1,
        true,
      ),
      { colour: ALPINE.red },
    );
    one.add('gold', new CylinderGeometry(0.03, 0.075, 0.12, 10), {
      at: [0, 0.8, 0.56],
      colour: PAINT.gold,
    });
  }
  part.join(one, { at, turn: [0, -0.7, 0] });
}

export default {
  build: (detail) => ({
    static: base(detail),
    swing: rod(detail),
    cradle: balcony(detail),
    hands: hands(detail),
    ...Object.fromEntries(
      COGS.map(({ teeth, radius }, index) => [
        `cog-${index}`,
        new Part().join(cog(teeth, radius, index === 1 ? '#c98a4b' : PAINT.brass, detail), {
          turn: [0, 0, MESH[index] ?? 0],
        }),
      ]),
    ),
  }),
  shading: 0.6,
  isApart: true,
} satisfies ModelSource;
