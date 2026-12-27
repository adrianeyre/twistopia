import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import {
  PAINT,
  archway,
  bar,
  bulb,
  finial,
  lantern,
  lathe,
  planks,
  rounded,
  sheet,
  steps,
  tube,
} from '../kit/fairground.ts';
import { cutout, polygon, smooth, soft } from '../kit/buildings.ts';
import { bones, candle, character, ghost, skull } from '../kit/figures.ts';
import type { Costume } from '../kit/figures.ts';
import { lettering } from '../kit/letters.ts';
import {
  board,
  darkness,
  definitionFor,
  drape,
  gable,
  lightUp,
  moulding,
  palings,
  partitions,
  pierced,
  rails,
  roof,
  room,
  roundWithGaps,
  strips,
  turret,
  windowOn,
} from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts } from '../kit/part.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';

type Point = [number, number, number];

const { motion, interior } = definitionFor('ghost-manor', 'dark-ride');

const PLUM = '#4d3b5e';
const SLATE = '#3a3650';
const STONE = '#6f6a78';
const BLACK = '#1d1a22';
const GLOW = '#c9f5e2';
const FRONT = 3.65;
const DOORS = [-8.2, 8.2];

/** Light for each scene, painted on the rooms and on whatever moves in them. */
const LAMPS: readonly Lamp[] = [
  { at: [6.2, 2.9, 1.6], colour: '#ffb066', reach: 4.6, power: 1.1 },
  { at: [5.6, 1.6, 2.4], colour: '#5fb8ff', reach: 2.2, power: 0.9 },
  { at: [5.9, 2.6, -3.4], colour: '#7dffb0', reach: 4, power: 0.95 },
  { at: [5.2, 1.8, -4.9], colour: '#ffb066', reach: 2.4, power: 0.8 },
  { at: [0.55, 2.7, -3.5], colour: '#7f8dff', reach: 5.2, power: 1.25 },
  { at: [0.3, 1.3, 2.2], colour: '#a8ff4d', reach: 3.2, power: 1.15 },
  { at: [-1.7, 2.2, 2.4], colour: '#ff8a3c', reach: 3.4, power: 0.9 },
  { at: [3.2, 1.9, 2.4], colour: '#ff8a3c', reach: 3, power: 0.9 },
  { at: [-2.2, 2.6, -7.4], colour: '#ff5a4a', reach: 3.4, power: 0.9 },
  { at: [-5.2, 2.3, -3.8], colour: '#6dffcf', reach: 3.6, power: 1.05 },
  { at: [-5.3, 2.4, 1.2], colour: '#d06bff', reach: 4.2, power: 1.05 },
  { at: [-8.6, 2.4, -7.4], colour: '#6dffcf', reach: 3, power: 0.5 },
  { at: [8.6, 2.4, -7.4], colour: '#7f8dff', reach: 3, power: 0.6 },
];
const AMBIENT = '#9a94b4';

/** Lights a moving part as it is where its scene begins. */
const lit = (part: Part, at: Point): Part => lightUp(part, LAMPS, AMBIENT, at);

function gravestone(
  part: Part,
  [x, y, z]: Point,
  size: number,
  lean: number,
  detail: Detail,
): void {
  const shape = smooth([
    [-0.3, 0],
    [-0.31, 0.45],
    [-0.27, 0.78],
    [0, 0.95],
    [0.27, 0.78],
    [0.31, 0.45],
    [0.3, 0],
  ]);
  const stone = new Part();
  stone.add('matte', cutout(shape, 0.13, detail), { colour: '#8d8a94', vary: 0.1 });
  if (detail < 2) {
    stone.box('matte', [0.06, 0.34, 0.02], { at: [0, 0.55, 0.135], colour: '#56535e' });
    stone.box('matte', [0.22, 0.06, 0.02], { at: [0, 0.61, 0.136], colour: '#56535e' });
  }
  part.join(stone, { at: [x, y - 0.04, z], turn: [lean * 0.4, lean * 2, lean], size });
}

function deadTree(part: Part, [x, y, z]: Point, high: number, detail: Detail): void {
  const wood = '#3f3230';
  const limbs: Point[][] = [
    [
      [0, 0, 0],
      [0.08, 0.32, 0.03],
      [-0.03, 0.62, 0],
      [0.1, 1, 0.05],
    ],
    [
      [0, 0.45, 0],
      [0.24, 0.62, 0.1],
      [0.34, 0.85, 0.05],
    ],
    [
      [0, 0.55, 0],
      [-0.24, 0.72, -0.05],
      [-0.3, 0.98, -0.12],
    ],
    [
      [0.24, 0.62, 0.1],
      [0.42, 0.68, 0.2],
    ],
    [
      [-0.22, 0.71, -0.05],
      [-0.42, 0.75, 0.08],
    ],
    [
      [0.02, 0.75, 0.02],
      [0.02, 0.92, 0.2],
      [-0.05, 1.05, 0.26],
    ],
  ];
  limbs.slice(0, pick(detail, 6, 5, 3)).forEach((points, index) => {
    const placed = points.map(([a, b, c]): Point => [x + a * high, y + b * high, z + c * high]);
    part.add('wood', tube(placed, (index === 0 ? 0.045 : 0.022) * high, detail), { colour: wood });
  });
}

function pumpkin(detail: Detail, isLit = true): Part {
  const part = new Part();
  const round = pick(detail, 40, 20, 8);
  part.add(
    'gloss',
    sheet(
      round,
      pick(detail, 12, 7, 4),
      (u, v) => {
        const angle = u * Math.PI * 2;
        const wide = Math.sin(v * Math.PI) * 0.27 * (1 + 0.07 * Math.abs(Math.cos(angle * 5)));
        return [Math.sin(angle) * wide, 0.2 - Math.cos(v * Math.PI) * -0.2, Math.cos(angle) * wide];
      },
      true,
    ),
    { colour: '#d9701f' },
  );
  part.add('matte', new CylinderGeometry(0.02, 0.035, 0.1, 6), {
    at: [0, 0.42, 0],
    turn: [0.2, 0, 0.2],
    colour: '#4b6b2f',
  });
  if (detail === 2) return part;
  const eye = polygon([
    [-0.05, 0],
    [0.05, 0],
    [0, 0.08],
  ]);
  const mouth = polygon([
    [-0.14, 0.05],
    [-0.07, 0.02],
    [-0.03, 0.05],
    [0.02, 0.01],
    [0.07, 0.05],
    [0.14, 0.05],
    [0.08, -0.05],
    [-0.08, -0.05],
  ]);
  const material = isLit ? 'bulb' : 'matte';
  for (const side of [-1, 1]) {
    part.add(material, cutout(eye, 0.05, detail), {
      at: [side * 0.1, 0.22, 0.225],
      turn: [-0.15, side * 0.35, 0],
      colour: '#ffcf4a',
    });
  }
  part.add(material, cutout(mouth, 0.05, detail), {
    at: [0, 0.13, 0.225],
    turn: [0.1, 0, 0],
    colour: '#ffcf4a',
  });
  return part;
}

/** The outside of the house, and the platform in front of it. */
function outside(detail: Detail): Part {
  const part = new Part();
  // The slab stops at the house, whose own floor lies just above the grass.
  part.box('matte', [20.6, 0.1, 5.1], { at: [0, 0.03, 6.15], colour: '#57515c' }, 1.4);
  darkness(part, [-9.95, 0.015, -8.6], [9.95, 4.1, 3.6]);

  const doorways = DOORS.map((x) => ({ from: [x - 1, 0] as const, to: [x + 1, 2.7] as const }));
  part.add('matte', pierced([-10, 0], [10, 4.2], doorways, 0.8), {
    at: [0, 0, FRONT],
    colour: PLUM,
  });
  part.add('matte', pierced([-10, 0], [10, 4.2], [], 1.2), {
    at: [0, 0, -8.65],
    turn: [0, Math.PI, 0],
    colour: PLUM,
  });
  for (const side of [-1, 1]) {
    part.add('matte', pierced([-6.15, 0], [6.15, 4.2], [], 1.2), {
      at: [side * 10, 0, -2.5],
      turn: [0, (side * Math.PI) / 2, 0],
      colour: PLUM,
    });
  }
  // Weatherboards, each casting a thin line of shade.
  if (detail < 2) {
    for (let row = 1; row < pick(detail, 15, 7, 0); row++) {
      const y = (row / pick(detail, 15, 7, 1)) * 4.2;
      for (const side of [-1, 1]) {
        moulding(part, [side * 10.02, -8.65], [side * 10.02, FRONT], y, [0.045, 0.04], '#5b476e');
      }
      moulding(part, [-10, -8.67], [10, -8.67], y, [0.045, 0.04], '#5b476e');
      const runs =
        y < 2.75
          ? [
              [-10, -9.25],
              [-7.15, 7.15],
              [9.25, 10],
            ]
          : [[-10, 10]];
      for (const [a, b] of runs as [number, number][]) {
        moulding(part, [a, FRONT + 0.02], [b, FRONT + 0.02], y, [0.045, 0.04], '#5b476e');
      }
    }
  }
  for (const x of [-10, 10]) {
    for (const z of [-8.65, FRONT]) {
      part.add('gloss', soft([0.34, 4.3, 0.34], 0.05, detail), { at: [x, 2.15, z], colour: STONE });
    }
  }
  moulding(part, [-10.1, FRONT + 0.06], [10.1, FRONT + 0.06], 4.1, [0.26, 0.24], STONE);

  roof(
    part,
    {
      from: [-10.6, -9.05],
      to: [10.6, 4.15],
      eave: 4.15,
      ridge: 7.7,
      along: 'x',
      hip: 4.4,
      rows: 15,
      tile: 0.5,
      colour: SLATE,
    },
    detail,
  );
  for (const x of [-6, -2, 2, 6]) {
    if (detail < 2) bar(part, 'metal', [x, 7.7, -2.45], [x, 8.3, -2.45], 0.03, BLACK, detail);
  }

  // The middle of the front stands forward under a gable of its own.
  part.box('matte', [6.6, 6, 0.5], { at: [0, 3, FRONT + 0.2], colour: '#5a4570' }, 0.9);
  gable(part, [0, 6, FRONT + 0.33], 6.6, 3.1, 'matte', '#5a4570');
  roof(
    part,
    {
      from: [-3.7, -2.4],
      to: [3.7, FRONT + 0.75],
      eave: 5.7,
      ridge: 9.2,
      along: 'z',
      rows: 11,
      tile: 0.5,
      colour: SLATE,
    },
    detail,
  );
  if (detail < 2) {
    // Carved boards along the edges of the gable.
    for (const side of [-1, 1]) {
      bar(
        part,
        'gloss',
        [side * 3.75, 5.68, FRONT + 0.78],
        [0, 9.24, FRONT + 0.78],
        0.11,
        STONE,
        detail,
      );
      for (let drop = 1; drop < 9; drop++) {
        const share = drop / 9;
        part.add('gloss', new SphereGeometry(0.1, 8, 6), {
          at: [side * 3.75 * (1 - share), 5.56 + share * 3.52, FRONT + 0.78],
          colour: STONE,
        });
      }
    }
  }
  finial(part, [0, 9.2, FRONT + 0.75], 0.5, detail);
  windowOn(
    part,
    [0, 6.35, FRONT + 0.45],
    [1.5, 1.75],
    { frame: STONE, arched: true, panes: [4, 5], glass: '#ffb84a' },
    detail,
  );
  board(
    part,
    [0, 5.1, FRONT + 0.5],
    [6, 1],
    '#241b2e',
    detail,
    lettering(
      'GHOST MANOR',
      { high: 0.62, material: 'gloss', colour: '#d8f7e6', stroke: 0.18, deep: 0.1 },
      detail,
    ),
  );
  for (let index = 0; index < 15; index++) {
    for (const y of [4.45, 5.75])
      bulb(part, [-3 + index * (6 / 14), y, FRONT + 0.62], 0.055, detail);
  }
  const glazing = { frame: STONE, arched: true, panes: [2, 4] as const };
  for (const x of [-5.4, 5.4]) {
    windowOn(
      part,
      [x, 1.5, FRONT + 0.02],
      [1.1, 1.9],
      { ...glazing, glass: x < 0 ? '#ffb84a' : '#ffd27a' },
      detail,
    );
    if (detail < 2) {
      // Shutters, one of which hangs by a single hinge.
      for (const side of [-1, 1]) {
        part.add('gloss', rounded([0.5, 1.75, 0.06], 0.02, detail), {
          at: [x + side * 0.92, 2.36, FRONT + 0.09],
          turn: [0, 0, x > 0 && side > 0 ? -0.16 : 0],
          colour: '#2f4a49',
        });
        for (let slat = 0; slat < pick(detail, 9, 4, 0); slat++) {
          part.box('gloss', [0.38, 0.05, 0.03], {
            at: [x + side * 0.92, 1.68 + slat * (1.4 / pick(detail, 8, 3, 1)), FRONT + 0.135],
            turn: [0, 0, x > 0 && side > 0 ? -0.16 : 0],
            colour: '#3c5d5b',
          });
        }
      }
    }
  }
  for (const x of [-1.8, 1.8]) {
    windowOn(part, [x, 1.5, FRONT + 0.45], [1.15, 1.9], { ...glazing, glass: '#ffc766' }, detail);
  }
  if (detail < 2) skull(part, [0, 2.1, FRONT + 0.52], 0.95, detail, '#cfc9d6', '#8dffb0');
  for (const side of [-1, 1]) {
    for (const z of [-6, -2.6, 0.8]) {
      windowOn(
        part,
        [side * 10.02, 1.5, z],
        [1.1, 1.8],
        { ...glazing, glass: '#ffc766' },
        detail,
        (side * Math.PI) / 2,
      );
    }
  }
  for (const x of [-6, 0, 6]) windowOn(part, [x, 1.5, -8.67], [1.1, 1.8], glazing, detail, Math.PI);

  // Doorways for the cars, each with a stone arch and a skull that watches them go in.
  for (const x of DOORS) {
    for (const side of [-1, 1]) {
      part.add('matte', soft([0.42, 2.9, 0.5], 0.06, detail), {
        at: [x + side * 1.22, 1.45, FRONT + 0.1],
        colour: STONE,
      });
      lantern(part, [x + side * 1.22, 3.2, FRONT + 0.25], 0.5, detail);
      part.box('matte', [0.06, 2.7, 0.24], { at: [x + side * 1.02, 1.35, 3.54], colour: BLACK });
    }
    const pointed = polygon([
      [-1.42, 0],
      [-1, 0],
      [0, 0.45],
      [1, 0],
      [1.42, 0],
      [0.75, 0.75],
      [0, 1.05],
      [-0.75, 0.75],
    ]);
    part.add('matte', cutout(pointed, 0.4, detail), { at: [x, 2.7, FRONT], colour: STONE });
    part.box('matte', [2.1, 0.5, 0.06], { at: [x, 2.94, FRONT + 0.03], colour: '#241b2e' });
    skull(part, [x, 2.95, FRONT + 0.42], 0.62, detail, '#d6cfdc', '#8dffb0');
  }
  turret(
    part,
    [-8.2, 4.4, 1.5],
    { radius: 1.45, high: 3.4, peak: 3.9, colour: PLUM, roofColour: SLATE, sides: 14 },
    detail,
  );
  turret(
    part,
    [8.2, 4.4, 1.5],
    { radius: 1.3, high: 2.1, peak: 3.3, colour: PLUM, roofColour: SLATE, sides: 14 },
    detail,
  );
  finial(part, [-8.2, 11.4, 1.5], 0.3, detail);
  finial(part, [8.2, 9.5, 1.5], 0.3, detail);
  for (const [x, y, radius] of [
    [-8.2, 5.4, 1.45],
    [8.2, 4.95, 1.3],
  ] as const) {
    for (const turn of [-0.7, 0, 0.7]) {
      windowOn(
        part,
        [x + Math.sin(turn) * radius, y, 1.5 + Math.cos(turn) * radius],
        [0.52, 1.2],
        { frame: STONE, arched: true, panes: [1, 3], glass: '#b6ff9a' },
        detail,
        turn,
      );
    }
  }
  // Two chimneys, leaning a little.
  for (const [x, z, lean] of [
    [-4.6, -4.4, 0.06],
    [5, -4, -0.09],
  ] as const) {
    part.add('matte', soft([0.9, 2.6, 0.7], 0.05, detail), {
      at: [x, 7.6, z],
      turn: [0, 0, lean],
      colour: '#6a4a48',
    });
    part.add('matte', soft([1.08, 0.2, 0.88], 0.04, detail), {
      at: [x - lean * 1.4, 8.9, z],
      turn: [0, 0, lean],
      colour: STONE,
    });
    for (const pot of [-0.2, 0.2]) {
      part.add('matte', new CylinderGeometry(0.13, 0.17, 0.5, pick(detail, 12, 8, 5)), {
        at: [x + pot - lean * 1.5, 9.2, z],
        colour: '#9a5b43',
      });
    }
  }
  if (detail < 2) {
    // Bats that never leave the roof.
    const wing = polygon([
      [0, 0.06],
      [0.2, 0.22],
      [0.5, 0.16],
      [0.42, 0.02],
      [0.3, 0.05],
      [0.24, -0.06],
      [0.12, 0],
      [0, -0.1],
      [-0.12, 0],
      [-0.24, -0.06],
      [-0.3, 0.05],
      [-0.42, 0.02],
      [-0.5, 0.16],
      [-0.2, 0.22],
    ]);
    for (const [x, y, z, size] of [
      [-4.2, 8.9, 1.2, 1.3],
      [-5.6, 9.6, 0.4, 1],
      [4.4, 9.2, 0.9, 1.2],
      [2.9, 10.1, 2.2, 0.9],
    ] as const) {
      part.add('matte', cutout(wing, 0.03, detail), {
        at: [x, y, z],
        turn: [-0.3, 0.3, x * 0.04],
        size,
        colour: BLACK,
      });
      bar(part, 'metal', [x, y, z], [x, y - 2.2, z - 0.6], 0.012, BLACK, 1);
    }
  }

  rails(part, motion, detail, (_x, z) => z > 3.3);
  // The platform, level with the floor of the cars.
  const top = 0.42;
  planks(part, [0, top, 7.02], [10.4, 1.62], '#7d6a5c', detail);
  part.box('wood', [10.4, top - 0.08, 0.1], { at: [0, top / 2, 6.24], colour: PAINT.darkOak });
  part.box('wood', [10.4, top - 0.08, 0.1], { at: [0, top / 2, 7.8], colour: PAINT.darkOak });
  for (const x of [-5.2, 5.2])
    part.box('wood', [0.1, top - 0.08, 1.6], { at: [x, top / 2, 7.02], colour: PAINT.darkOak });
  for (const x of [-3, 3])
    steps(part, { x, front: 8.5, back: 7.82, width: 1.5, top }, '#7d6a5c', detail);
  palings(
    part,
    [
      [
        [-5.2, 7.75],
        [-3.85, 7.75],
      ],
      [
        [-2.15, 7.75],
        [2.15, 7.75],
      ],
      [
        [3.85, 7.75],
        [5.2, 7.75],
      ],
    ],
    { colour: BLACK, tip: PAINT.gold, high: 1.35, every: 0.3 },
    detail,
  );
  palings(
    part,
    roundWithGaps(10.25, 8.65, [-3, 3], 0.8),
    { colour: BLACK, tip: PAINT.gold, every: 0.3 },
    detail,
  );
  archway(part, [-3, 0, 8.65], true, detail);
  archway(part, [3, 0, 8.65], false, detail);

  // A small graveyard on each side.
  for (const side of [-1, 1]) {
    part.box('matte', [4.2, 0.16, 1.6], { at: [side * 7.9, 0.1, 7.6], colour: '#4c5f3a' }, 0.7);
    gravestone(part, [side * 6.6, 0.16, 7.5], 1, side * 0.08, detail);
    gravestone(part, [side * 7.7, 0.16, 7.9], 0.8, -side * 0.12, detail);
    gravestone(part, [side * 8.7, 0.16, 7.35], 1.15, side * 0.05, detail);
    deadTree(part, [side * 9.4, 0.12, 7.7], 3.4, detail);
    part.join(pumpkin(detail), {
      at: [side * 7.1, 0.17, 8.15],
      turn: [0, side * -0.3, 0],
      size: 1.15,
    });
    part.join(pumpkin(detail), {
      at: [side * 5.75, 0.17, 7.95],
      turn: [0, side * -0.5, 0],
      size: 0.85,
    });
    part.join(pumpkin(detail), {
      at: [side * 4.85, top, 7.35],
      turn: [0, -side * 1.1, 0],
      size: 1,
    });
    lantern(part, [side * 5.2, 2.6, 7.75], 0.7, detail);
    bar(part, 'metal', [side * 5.2, 0, 7.75], [side * 5.2, 2.35, 7.75], 0.05, BLACK, detail);
  }
  return part;
}

/** A tall case clock without its pendulum, with its back at the origin and facing +Z. */
function clock(detail: Detail): Part {
  const part = new Part();
  const wood = '#5a3322';
  part.add('gloss', soft([0.62, 0.5, 0.42], 0.03, detail), { at: [0, 0.25, 0.21], colour: wood });
  for (const side of [-0.23, 0.23])
    part.box('gloss', [0.07, 1.4, 0.34], { at: [side, 1.2, 0.19], colour: wood });
  part.box('matte', [0.42, 1.4, 0.03], { at: [0, 1.2, 0.04], colour: '#1a100b' });
  part.add('gloss', soft([0.66, 0.68, 0.44], 0.04, detail), { at: [0, 2.2, 0.22], colour: wood });
  part.add('glow', new CylinderGeometry(0.24, 0.24, 0.02, pick(detail, 28, 14, 8)), {
    at: [0, 2.2, 0.45],
    turn: [Math.PI / 2, 0, 0],
    colour: '#cbbd8a',
  });
  if (detail === 2) return part;
  part.add('gold', new TorusGeometry(0.25, 0.025, 8, 28), {
    at: [0, 2.2, 0.455],
    colour: PAINT.gold,
  });
  part.box('matte', [0.02, 0.17, 0.015], { at: [0, 2.28, 0.47], colour: BLACK });
  part.box('matte', [0.02, 0.1, 0.015], {
    at: [0.045, 2.22, 0.472],
    turn: [0, 0, -1.1],
    colour: BLACK,
  });
  for (const side of [-0.24, 0.24]) finial(part, [side, 2.54, 0.22], 0.13, detail);
  finial(part, [0, 2.6, 0.22], 0.2, detail);
  return part;
}

/** Plate armour, about 1.9 m tall, facing +Z. Its right arm is a moving part of its own. */
function armour(detail: Detail): Part {
  const part = new Part();
  const steel = '#9aa1ae';
  const body = blend(
    0.05,
    egg([0, 1.2, 0], [0.25, 0.3, 0.18]),
    egg([0, 0.9, 0], [0.21, 0.16, 0.17]),
    mirrored(limb([0.12, 0.84, 0], [0.14, 0.5, 0.02], 0.1, 0.085)),
    mirrored(limb([0.14, 0.44, 0.02], [0.14, 0.12, 0], 0.085, 0.07)),
    mirrored(limb([0.14, 0.06, 0], [0.15, 0.05, 0.18], 0.07, 0.055)),
    mirrored(ball([0.27, 1.38, 0], 0.13)),
    limb([-0.28, 1.36, 0], [-0.36, 1.08, 0.06], 0.07, 0.065),
    limb([-0.36, 1.08, 0.06], [-0.24, 0.9, 0.24], 0.065, 0.06),
    ball([-0.24, 0.89, 0.25], 0.075),
    egg([0, 1.68, 0], [0.145, 0.19, 0.16]),
  );
  part.add(
    'metal',
    sculpt(
      body,
      [-0.5, -0.03, -0.3],
      [0.5, 1.95, 0.4],
      pick(detail, 0.046, 0.07, 0.15),
      (x, y, z) =>
        z > 0.1 && Math.abs(y - 1.71) < 0.022 && Math.abs(x) < 0.12 ? '#0a0a0c' : steel,
    ),
  );
  part.add(
    'cloth',
    tube(
      [
        [0, 1.86, 0],
        [0, 2.05, -0.08],
        [0, 1.98, -0.28],
        [0, 1.8, -0.34],
      ],
      0.05,
      detail,
    ),
    { colour: PAINT.red },
  );
  // A shield, resting against its leg.
  const shield = smooth([
    [-0.24, 0.52],
    [0, 0.56],
    [0.24, 0.52],
    [0.2, 0.18],
    [0, -0.05],
    [-0.2, 0.18],
  ]);
  part.add('gloss', cutout(shield, 0.05, detail), { at: [-0.3, 0.42, 0.3], colour: PAINT.darkRed });
  if (detail < 2) {
    part.box('gold', [0.05, 0.5, 0.02], { at: [-0.3, 0.68, 0.355], colour: PAINT.gold });
    part.box('gold', [0.4, 0.05, 0.02], { at: [-0.3, 0.76, 0.356], colour: PAINT.gold });
  }
  part.add('matte', soft([0.95, 0.16, 0.7], 0.03, detail), { at: [0, -0.06, 0.02], colour: STONE });
  return part;
}

/** A shelf of books with its back at the origin, facing +Z. */
function bookcase(wide: number, detail: Detail): Part {
  const part = new Part();
  const wood = '#4a2c1d';
  const paints = [PAINT.darkRed, '#2f5a46', PAINT.navy, '#8a6a2f', '#5b3a66', '#6b5a48'];
  part.box('wood', [wide, 2.9, 0.04], { at: [0, 1.45, 0.02], colour: '#2b1912' });
  for (const side of [-1, 1])
    part.box('wood', [0.07, 2.9, 0.34], { at: [(side * wide) / 2, 1.45, 0.17], colour: wood });
  for (let shelf = 0; shelf < 6; shelf++) {
    const y = 0.1 + shelf * 0.5;
    part.box('wood', [wide, 0.05, 0.34], { at: [0, y, 0.17], colour: wood });
    if (shelf === 5) continue;
    if (detail === 2) {
      part.box('matte', [wide - 0.2, 0.3, 0.2], {
        at: [0, y + 0.18, 0.15],
        colour: paints[shelf % 6] as string,
      });
      continue;
    }
    let x = -wide / 2 + 0.1;
    for (let book = 0; x < wide / 2 - 0.12; book++) {
      const thick = (0.045 + ((book * 7 + shelf * 3) % 5) * 0.012) * pick(detail, 1, 2.6, 1);
      const high = 0.28 + ((book * 5 + shelf) % 4) * 0.035;
      const isGone = (book + shelf * 3) % 11 === 0;
      if (!isGone) {
        part.box(
          'matte',
          [thick * 0.92, high, 0.22],
          {
            at: [x + thick / 2, y + 0.025 + high / 2, 0.17],
            colour: paints[(book * 3 + shelf) % 6] as string,
            vary: 0.15,
          },
          3,
        );
      }
      x += thick;
    }
  }
  part.box('gloss', [wide + 0.14, 0.12, 0.4], { at: [0, 2.94, 0.2], colour: wood });
  return part;
}

/** Everything in the house that never moves. */
function inside(detail: Detail): Part {
  const part = new Part();
  const [from, to] = [interior?.from, interior?.to] as [Point, Point];
  const cell = pick(detail, 0.55, 1.1, 3);
  const paper = '#8a7f9c';
  room(
    part,
    [from[0], 0.03, from[2]],
    to,
    {
      floor: { material: 'wood', colour: '#b39a86' },
      ceiling: { material: 'matte', colour: '#8a80a4' },
      walls: { material: 'matte', colour: paper },
    },
    DOORS.map((at) => ({ side: 'front' as const, at, width: 2, top: 2.7 })),
    cell,
  );
  // The outer walls belong to the room, and the rest stand inside it.
  const inner = motion.walls.filter(
    ({ from: [a, b], to: [c, d] }) =>
      !(a === c && Math.abs(a) > 9) && !(b === d && (b > 3 || b < -8)),
  );
  partitions(part, { ...motion, walls: inner }, 'matte', paper, cell);
  if (detail < 2) {
    const every = pick(detail, 0.42, 0.84, 1);
    const stripe = { every, wide: 0.13, colour: '#6f6088' };
    const wood = {
      every: pick(detail, 0.3, 0.6, 1),
      wide: 0.2,
      deep: 0.035,
      colour: '#9a6a48',
      material: 'gloss' as const,
    };
    const runs: [[number, number], [number, number], 1 | -1][] = [
      [[9.8, -8.4], [9.8, 3.4], 1],
      [[-9.8, -8.4], [-9.8, 3.4], -1],
      [[-9.8, -8.4], [9.8, -8.4], 1],
      [[4.7, -5.5], [4.7, 3.4], -1],
      [[4.58, -5.5], [4.58, 3.4], 1],
      [[-3.44, -5.5], [-3.44, 3.4], -1],
      [[-3.44, 3.44], [4.58, 3.44], -1],
      [[4.7, 3.44], [7.1, 3.44], -1],
      [[-7.1, 3.44], [-3.56, 3.44], -1],
    ];
    for (const [a, b, side] of runs) {
      strips(part, a, b, [0.95, 3.4], { ...stripe, side });
      strips(part, a, b, [0.12, 0.85], { ...wood, side });
      const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
      const long = Math.hypot(dx, dz);
      const [ox, oz] = [(-dz / long) * 0.03 * side, (dx / long) * 0.03 * side];
      for (const [y, high] of [
        [0.07, 0.16],
        [0.9, 0.09],
        [3.45, 0.12],
      ] as const) {
        moulding(part, [a[0] + ox, a[1] + oz], [b[0] + ox, b[1] + oz], y, [high, 0.09], '#7a5238');
      }
    }
  }
  rails(part, motion, detail, (_x, z) => z < 3.6);

  // The hall.
  part.join(clock(detail), { at: [4.71, 0, 1.5], turn: [0, Math.PI / 2, 0] });
  part.join(armour(detail), { at: [5.16, 0.14, -0.45], turn: [0, Math.PI / 2, 0] });
  // A wardrobe with nothing in it but the dark.
  part.box('gloss', [1.36, 0.14, 0.75], { at: [5.6, 0.07, 3.04], colour: '#4a2c1d' });
  part.box('gloss', [1.36, 0.2, 0.78], { at: [5.6, 2.3, 3.03], colour: '#4a2c1d' });
  for (const x of [4.96, 6.24])
    part.box('gloss', [0.08, 2.1, 0.75], { at: [x, 1.18, 3.04], colour: '#4a2c1d' });
  part.box('matte', [1.24, 2.1, 0.04], { at: [5.6, 1.18, 3.38], colour: '#0a0708' });
  for (let point = -2; point <= 2; point++)
    finial(part, [5.6 + point * 0.3, 2.4, 2.9], 0.13 + (point === 0 ? 0.07 : 0), detail);
  const picture = (
    at: Point,
    turn: number,
    wide: number,
    high: number,
    paint: (part: Part) => void,
  ) => {
    const frame = new Part();
    frame.add('gold', rounded([wide + 0.18, high + 0.18, 0.07], 0.03, detail), {
      colour: PAINT.gold,
    });
    frame.box('matte', [wide, high, 0.02], { at: [0, 0, 0.04], colour: '#2b2a34' }, 0.4);
    paint(frame);
    part.join(frame, { at, turn: [0, turn, 0] });
  };
  /** A family portrait: head, shoulders and a stern look. */
  const portrait = (coat: string, hair: string) => (frame: Part) => {
    frame.add('matte', new SphereGeometry(0.17, 14, 10), {
      at: [0, 0.1, 0.05],
      size: [0.85, 1.1, 0.15],
      colour: '#c9c2a4',
    });
    frame.add('matte', new SphereGeometry(0.26, 14, 10), {
      at: [0, -0.26, 0.045],
      size: [1.05, 0.75, 0.12],
      colour: coat,
    });
    frame.add('matte', new SphereGeometry(0.18, 14, 10), {
      at: [0, 0.17, 0.046],
      size: [0.95, 0.95, 0.12],
      colour: hair,
    });
    frame.box('matte', [0.1, 0.02, 0.02], { at: [0, 0, 0.08], colour: '#5a3230' });
  };
  if (detail < 2) {
    picture([9.76, 1.95, 0.6], -Math.PI / 2, 0.8, 1, portrait('#3a5a6a', '#d8d4c8'));
    picture([9.76, 1.95, -3.2], -Math.PI / 2, 0.8, 1, portrait('#5a2f3a', '#3b2a22'));
    picture([4.75, 2.1, 0.55], Math.PI / 2, 0.6, 0.8, portrait('#4a4a30', '#8a5a30'));
    picture([-2.2, 2.0, -8.36], 0, 1.3, 1.6, (frame) => {
      portrait('#40304a', '#17151a')(frame);
    });
    for (const [x, turn] of [[-9.76, Math.PI / 2]] as const) {
      picture([x, 1.95, -4.4], turn, 0.8, 1, portrait('#2f4a3a', '#8d8a94'));
      picture([x, 1.95, 0.4], turn, 0.9, 1.1, portrait('#5a2f3a', '#d8d4c8'));
    }
    // Candles on brackets, and cobwebs across the corners.
    for (const [x, z, turn] of [
      [9.7, -1.3, -1],
      [9.7, -5.4, -1],
      [-9.7, -2, 1],
      [-9.7, 2.2, 1],
    ] as const) {
      bar(part, 'gold', [x, 1.7, z], [x + turn * 0.18, 1.72, z], 0.02, PAINT.gold, detail);
      candle(part, [x + turn * 0.2, 1.74, z], 0.16, detail);
    }
  }

  // The library.
  for (const z of [-4.55, -3.4, -2.25])
    part.join(bookcase(1.12, detail), { at: [4.71, 0, z], turn: [0, Math.PI / 2, 0] });
  part.add('cloth', new CylinderGeometry(1.0, 1.0, 0.015, pick(detail, 30, 16, 8)), {
    at: [5.75, 0.012, -4.0],
    size: [0.9, 1, 1.3],
    colour: '#7a2f35',
  });

  // The ballroom, with four pillars and a gallery of curtains.
  for (const [x, z] of [
    [-0.6, -5.3],
    [1.7, -5.3],
    [-0.6, -1.7],
    [1.7, -1.7],
  ] as const) {
    part.add(
      'gloss',
      lathe(
        [
          [0.3, 0],
          [0.3, 0.16],
          [0.2, 0.24],
          [0.17, 0.4],
          [0.16, 3],
          [0.2, 3.2],
          [0.3, 3.34],
          [0.3, 3.7],
        ],
        pick(detail, 18, 10, 6),
      ),
      { at: [x, 0, z], colour: '#a9a2bd' },
    );
    if (detail < 2)
      part.add('gold', new TorusGeometry(0.19, 0.03, 6, 18), {
        at: [x, 3.18, z],
        turn: [Math.PI / 2, 0, 0],
        colour: PAINT.gold,
      });
  }
  for (let square = 0; square < 36; square++) {
    if (detail === 2) break;
    const [column, row] = [square % 6, Math.floor(square / 6)];
    if ((column + row) % 2) continue;
    part.box('gloss', [0.5, 0.012, 0.62], {
      at: [-0.7 + column * 0.5, 0.008, -5.1 + row * 0.63],
      colour: '#b9b3cf',
    });
  }

  // The kitchen: a cauldron on a fire, and a range against the wall.
  part.add(
    'metal',
    lathe(
      [
        [0, 0.36],
        [0.3, 0.38],
        [0.48, 0.55],
        [0.52, 0.78],
        [0.45, 0.98],
        [0.5, 1.04],
        [0.46, 1.04],
        [0.4, 0.98],
        [0.42, 0.8],
      ],
      pick(detail, 28, 16, 8),
    ),
    { at: [0.3, 0, 2.3], colour: '#3a3f49' },
  );
  part.add('glow', new CylinderGeometry(0.43, 0.43, 0.02, pick(detail, 24, 12, 8)), {
    at: [0.3, 0.9, 2.3],
    colour: '#8dff3c',
  });
  for (let leg = 0; leg < 3; leg++) {
    const angle = (leg / 3) * Math.PI * 2;
    bar(
      part,
      'metal',
      [0.3 + Math.sin(angle) * 0.34, 0.5, 2.3 + Math.cos(angle) * 0.34],
      [0.3 + Math.sin(angle) * 0.44, 0, 2.3 + Math.cos(angle) * 0.44],
      0.035,
      '#3a3f49',
      detail,
    );
  }
  if (detail < 2) {
    for (let log = 0; log < 5; log++) {
      const angle = log * 1.26;
      bar(
        part,
        'wood',
        [0.3 + Math.sin(angle) * 0.4, 0.05, 2.3 + Math.cos(angle) * 0.4],
        [0.3, 0.22, 2.3],
        0.05,
        '#3d2a1e',
        detail,
      );
      part.add(
        'glow',
        lathe(
          [
            [0, 0],
            [0.07, 0.06],
            [0.045, 0.18],
            [0, 0.3],
          ],
          7,
        ),
        {
          at: [0.3 + Math.sin(angle) * 0.14, 0.12, 2.3 + Math.cos(angle) * 0.14],
          colour: '#ff9a3c',
        },
      );
    }
  }
  part.add('metal', soft([1.7, 0.95, 0.6], 0.04, detail), {
    at: [-1.75, 0.48, 3.1],
    colour: '#4a4a55',
  });
  part.box('metal', [1.8, 0.06, 0.68], { at: [-1.75, 0.98, 3.08], colour: '#2c2c33' });
  part.add('glow', soft([0.56, 0.3, 0.04], 0.02, detail), {
    at: [-1.75, 0.45, 2.79],
    colour: '#ff8a2a',
  });
  if (detail < 2) {
    // Bars in front of the fire, two oven doors with rails, and a black iron chimney.
    for (let each = -2; each <= 2; each++)
      part.box('metal', [0.03, 0.34, 0.03], {
        at: [-1.75 + each * 0.11, 0.45, 2.79 - 0.04],
        colour: BLACK,
      });
    for (const side of [-1, 1]) {
      part.add('gloss', soft([0.44, 0.52, 0.04], 0.02, detail), {
        at: [-1.75 + side * 0.53, 0.45, 2.79],
        colour: '#5d5866',
      });
      part.box('gold', [0.26, 0.03, 0.04], {
        at: [-1.75 + side * 0.53, 0.45 + 0.14, 2.79 - 0.05],
        colour: PAINT.gold,
      });
    }
    part.add('metal', new CylinderGeometry(0.11, 0.11, 2.9, 14), {
      at: [-1.75 - 0.55, 2.4, 3.2],
      colour: '#4a4652',
    });
  }
  part.add(
    'metal',
    lathe(
      [
        [0, 0],
        [0.2, 0],
        [0.22, 0.12],
        [0, 0.12],
      ],
      pick(detail, 18, 10, 6),
    ),
    { at: [-1.6, 1.0, 2.9], colour: '#b07a4a' },
  );
  part.box('wood', [2.4, 0.06, 0.3], { at: [2.6, 1.7, 3.28], colour: '#4a2c1d' });
  part.box('wood', [2.4, 0.06, 0.3], { at: [2.6, 2.25, 3.28], colour: '#4a2c1d' });
  if (detail < 2) {
    for (let jar = 0; jar < 16; jar++) {
      const y = jar < 8 ? 1.73 : 2.28;
      const high = 0.2 + (jar % 3) * 0.05;
      const paint = ['#8dff3c', '#ff7a5a', '#7ad8ff', '#d06bff'][jar % 4] as string;
      const x = 1.55 + (jar % 8) * 0.3;
      part.add(jar % 5 === 0 ? 'glow' : 'glass', new CylinderGeometry(0.075, 0.075, high, 10), {
        at: [x, y + high / 2, 3.26],
        colour: paint,
      });
      part.add('wood', new CylinderGeometry(0.05, 0.06, 0.05, 8), {
        at: [x, y + high + 0.02, 3.26],
        colour: '#8a6a48',
      });
    }
    // Copper pans, and strings of onions and worse.
    bar(part, 'metal', [-3.2, 2.6, 2.7], [0.9, 2.6, 2.7], 0.025, BLACK, detail);
    for (let pan = 0; pan < 6; pan++) {
      const x = -2.9 + pan * 0.62;
      part.add(
        'gold',
        new CylinderGeometry(0.17 - (pan % 3) * 0.03, 0.14 - (pan % 3) * 0.03, 0.1, 16),
        { at: [x, 2.13, 2.7], turn: [Math.PI / 2, 0, 0], colour: '#c0703c' },
      );
      part.box('metal', [0.03, 0.36, 0.02], { at: [x, 2.42, 2.7], colour: '#6a4630' });
    }
  }

  // The crypt: two stone coffins, graves and a green mist on the floor.
  const coffin = (x: number, isOpen: boolean) => {
    part.add('matte', soft([0.1, 0.5, 2.1], 0.02, detail), {
      at: [x - 0.36, 0.33, -3.2],
      colour: '#8a93a0',
    });
    part.add('matte', soft([0.1, 0.5, 2.1], 0.02, detail), {
      at: [x + 0.36, 0.33, -3.2],
      colour: '#8a93a0',
    });
    for (const z of [-4.2, -2.2])
      part.add('matte', soft([0.8, 0.5, 0.1], 0.02, detail), {
        at: [x, 0.33, z],
        colour: '#8a93a0',
      });
    part.box('matte', [0.95, 0.12, 2.3], { at: [x, 0.05, -3.2], colour: '#6d7683' }, 0.5);
    part.box('matte', [0.64, 0.04, 2], { at: [x, 0.13, -3.2], colour: '#131418' });
    if (!isOpen)
      part.add('matte', soft([0.92, 0.12, 2.24], 0.04, detail), {
        at: [x, 0.64, -3.2],
        colour: '#9aa3af',
      });
  };
  coffin(-5, true);
  gravestone(part, [-6.2, 0.02, -2.35], 1.1, 0.06, detail);
  gravestone(part, [-4.1, 0.02, -4.6], 0.9, -0.1, detail);
  gravestone(part, [-6.4, 0.02, -4.7], 0.8, 0.12, detail);
  part.box('matte', [1, 0.09, 1.1], { at: [-6.2, 0.03, -3.3], colour: '#4a3a30' }, 0.4);
  part.add('glow', new CylinderGeometry(0.32, 0.32, 0.02, pick(detail, 20, 12, 7)), {
    at: [-3.62, 2.3, -3.6],
    turn: [0, 0, Math.PI / 2],
    colour: '#4fae8a',
  });
  if (detail < 2) {
    for (const spoke of [0, 1])
      part.box('matte', [0.05, 0.64, 0.05], {
        at: [-3.64, 2.3, -3.6],
        turn: [spoke * (Math.PI / 2), 0, 0],
        colour: BLACK,
      });
    skull(part, [-4.3, 0.02, -2.5], 0.3, detail);
    skull(part, [-6.7, 0.09, -3.0], 0.26, detail);
  }

  // The attic: a web across one corner, trunks and dust sheets.
  const hub: Point = [-5.3, 1.7, 3.3];
  const spokes = pick(detail, 12, 8, 0);
  for (let spoke = 0; spoke < spokes; spoke++) {
    const angle = (spoke / spokes) * Math.PI * 2;
    const rim = (share: number, turn = angle): Point => [
      hub[0] + Math.cos(turn) * share * 1.62,
      hub[1] + Math.sin(turn) * share * 1.6,
      hub[2],
    ];
    bar(part, 'glow', hub, rim(1), 0.007, '#8d86a8', 2);
    for (const share of [0.22, 0.42, 0.62, 0.82, 0.98]) {
      bar(
        part,
        'glow',
        rim(share),
        rim(share, angle + (Math.PI * 2) / spokes),
        0.006,
        '#8d86a8',
        2,
      );
    }
  }
  const trunk = (at: Point, turn: number, size: number, colour: string) => {
    const box = new Part();
    box.add('wood', soft([0.9, 0.42, 0.5], 0.03, detail), { at: [0, 0.21, 0], colour });
    box.add(
      'wood',
      new CylinderGeometry(0.25, 0.25, 0.9, pick(detail, 16, 8, 6), 1, false, 0, Math.PI),
      { at: [0, 0.42, 0], turn: [0, 0, Math.PI / 2], colour },
    );
    if (detail < 2)
      for (const x of [-0.3, 0, 0.3])
        box.box('gold', [0.05, 0.44, 0.52], { at: [x, 0.21, 0], colour: PAINT.brass });
    part.join(box, { at, turn: [0, turn, 0], size });
  };
  trunk([-6.35, 0, 2.7], 0.5, 1.05, '#6a4630');
  trunk([-4.15, 0, -1.3], -0.3, 0.95, '#4f5a48');
  part.add('cloth', drape(0.9, 1.5, 5, 0.09, detail), {
    at: [-4.05, 0, 0.4],
    turn: [0, 1.4, 0],
    colour: '#b9b2c6',
  });
  if (detail < 2) {
    for (let web = 0; web < 5; web++) {
      // A cocoon or two, for later.
      const [x, z] = [-6.5 + web * 0.62, 3.0 - (web % 2) * 0.35];
      const y = 2.7 + (web % 3) * 0.2;
      part.add('cloth', new SphereGeometry(0.13, 12, 9), {
        at: [x, y - 0.3, z],
        size: [1, 2.3, 1],
        colour: '#cfc8dc',
      });
      bar(part, 'cloth', [x, y, z], [x, 3.7, z], 0.008, '#cfc8dc', 2);
    }
  }
  return lightUp(part, LAMPS, AMBIENT);
}

/** A round-backed buggy for four, facing -Z. */
function car(detail: Detail): Part {
  const part = new Part();
  const [body, trim] = ['#2a2036', '#7b3fa8'];
  const across = pick(detail, 26, 14, 7);
  part.add('matte', rounded([1.16, 0.16, 1.8], 0.05, detail), { at: [0, 0.16, 0], colour: BLACK });
  // A tub that curls up into a high back, like a shell.
  const shell =
    (grow: number) =>
    (u: number, v: number): Point => {
      const angle = u * Math.PI * 2;
      const [sx, sz] = [Math.sin(angle), Math.cos(angle)];
      const isBack = Math.max(0, sz) ** 1.5;
      const top = 0.62 + isBack * 0.78 + Math.max(0, -sz) ** 2 * 0.12;
      const swell = 1 + 0.05 * Math.sin(v * Math.PI);
      const squared = (value: number) => Math.sign(value) * Math.abs(value) ** 0.62;
      return [
        squared(sx) * (0.62 * swell + grow),
        0.2 + v * (top - 0.2),
        squared(sz) * (0.93 * swell + grow) + isBack * v * 0.05,
      ];
    };
  part.add('gloss', sheet(across, pick(detail, 8, 5, 2), shell(0)), { colour: body });
  part.add('gloss', sheet(across, pick(detail, 6, 4, 2), shell(-0.05), true), { colour: trim });
  const rim = Array.from(
    { length: pick(detail, 28, 16, 9) },
    (_, index, all = pick(detail, 28, 16, 9)) => shell(-0.02)(index / all, 1),
  );
  part.add('gold', tube(rim, 0.035, detail === 0 ? 1 : detail, true), { colour: PAINT.gold });
  for (const z of [0.2, -0.52]) {
    part.add('cloth', rounded([1.06, 0.14, 0.46], 0.05, detail), {
      at: [0, 0.45, z],
      colour: PAINT.darkRed,
    });
    part.box('matte', [1.04, 0.3, 0.42], { at: [0, 0.28, z], colour: BLACK });
  }
  part.add('cloth', rounded([1.04, 0.62, 0.1], 0.04, detail), {
    at: [0, 0.82, 0.4],
    turn: [0.1, 0, 0],
    colour: PAINT.darkRed,
  });
  part.add('cloth', rounded([1.04, 0.48, 0.08], 0.035, detail), {
    at: [0, 0.74, -0.32],
    turn: [0.1, 0, 0],
    colour: PAINT.darkRed,
  });
  if (detail < 2) {
    for (const z of [-0.18, -0.88]) {
      part.add(
        'metal',
        tube(
          [
            [-0.56, 0.55, z + 0.2],
            [-0.5, 0.75, z + 0.03],
            [0, 0.78, z],
            [0.5, 0.75, z + 0.03],
            [0.56, 0.55, z + 0.2],
          ],
          0.024,
          detail,
        ),
        { colour: PAINT.steel },
      );
    }
    for (const side of [-1, 1]) {
      const face = new Part();
      skull(face, [0, 0, 0], 0.3, detail, '#d8cfe4', '#8dffb0');
      part.join(face, {
        at: [side * 0.62, 0.36, 0.05],
        turn: [0, (side * Math.PI) / 2, 0],
        size: [1, 1, 0.5],
      });
      part.add('bulb', new SphereGeometry(0.075, 12, 9), {
        at: [side * 0.36, 0.5, -1.0],
        colour: '#ffe2a0',
      });
      part.add('gold', new TorusGeometry(0.08, 0.018, 6, 16), {
        at: [side * 0.36, 0.5, -0.97],
        colour: PAINT.gold,
      });
    }
    for (const x of [-0.38, 0.38]) {
      for (const z of [-0.65, 0.65]) {
        part.add('metal', new CylinderGeometry(0.1, 0.1, 0.07, 14), {
          at: [x, 0.1, z],
          turn: [0, 0, Math.PI / 2],
          colour: PAINT.iron,
        });
      }
    }
  }
  return part;
}

/** One leaf of a pair of doors. Its hinge is at the origin, and it reaches along `side`. */
function door(side: 1 | -1, detail: Detail): Part {
  const part = new Part();
  part.add('wood', soft([0.97, 2.6, 0.07], 0.015, detail), {
    at: [side * 0.485, 1.36, 0],
    colour: '#3a2a33',
  });
  if (detail === 2) return part;
  for (const face of [-1, 1]) {
    for (const y of [0.45, 2.2]) {
      part.box('metal', [0.86, 0.09, 0.02], {
        at: [side * 0.46, y, face * 0.042],
        colour: '#17141b',
      });
    }
    for (let plank = 1; plank < 5; plank++) {
      part.box('matte', [0.018, 2.5, 0.012], {
        at: [side * plank * 0.195, 1.36, face * 0.037],
        colour: '#1d141b',
      });
    }
    part.add('gold', new TorusGeometry(0.09, 0.02, 8, 18), {
      at: [side * 0.78, 1.25, face * 0.06],
      colour: PAINT.brass,
    });
    // Half of a face, which only makes sense while the doors are shut.
    part.add(
      'glow',
      cutout(
        polygon([
          [0, 0],
          [0.26, 0.1],
          [0.24, -0.06],
        ]),
        0.012,
        detail,
      ),
      {
        at: [side * 0.6, 1.72, face * 0.036 - (face < 0 ? 0.012 : 0)],
        size: [side, 1, 1],
        colour: '#7fe0a8',
      },
    );
  }
  return part;
}

function dancers(detail: Detail): Part {
  const part = new Part();
  const pair = new Part();
  const one = new Part();
  ghost(one, '#cfe0ff', detail, 0.3);
  pair.join(one, { at: [0, 0, 0.24], turn: [0, Math.PI, 0] });
  const other = new Part();
  ghost(other, '#f2c9e6', detail, 0.3);
  pair.join(other, { at: [0, 0, -0.24] });
  part.join(pair, { at: [1.02, 0, 0], turn: [0, 0.6, 0], size: 0.92 });
  return part;
}

function chandelier(detail: Detail): Part {
  const part = new Part();
  bar(part, 'gold', [0, 0, 0], [0, -0.55, 0], 0.02, PAINT.gold, detail);
  part.add(
    'gold',
    lathe(
      [
        [0, -0.95],
        [0.06, -0.85],
        [0.12, -0.72],
        [0.05, -0.6],
        [0.03, -0.5],
      ],
      pick(detail, 14, 8, 5),
    ),
    { colour: PAINT.gold },
  );
  const arms = pick(detail, 8, 8, 4);
  for (let arm = 0; arm < arms; arm++) {
    const angle = (arm / arms) * Math.PI * 2;
    const at = (out: number, y: number): Point => [Math.sin(angle) * out, y, Math.cos(angle) * out];
    part.add(
      'gold',
      tube([at(0.08, -0.72), at(0.3, -0.84), at(0.52, -0.72), at(0.56, -0.62)], 0.016, detail),
      { colour: PAINT.gold },
    );
    candle(part, at(0.56, -0.6), 0.12, detail);
  }
  return part;
}

const COOK: Costume = {
  skin: '#9fbf7a',
  coat: '#2e2440',
  trim: '#7b3fa8',
  legs: BLACK,
  boots: BLACK,
  hair: '#c9c3cf',
  hat: 'cone',
  hatColour: '#2e2440',
  skirt: true,
};

function cook(detail: Detail): Part {
  const part = new Part();
  character(
    part,
    COOK,
    [
      [-0.25, 1.12, 0.45],
      [0.2, 1.18, 0.5],
    ],
    detail,
  );
  if (detail < 2) {
    part.add('cloth', new CylinderGeometry(0.29, 0.29, 0.02, 24), {
      at: [0, 1.72, -0.01],
      colour: '#2e2440',
    });
    part.add('matte', new CylinderGeometry(0.004, 0.026, 0.12, 8), {
      at: [0, 1.57, 0.2],
      turn: [1.4, 0, 0],
      colour: '#8fae6c',
    });
  }
  return part;
}

/** A spider as wide as a car, hanging from its thread. */
function spider(detail: Detail, size: number): Part {
  const part = new Part();
  const form = blend(
    0.06,
    egg([0, 0, -0.32], [0.3, 0.27, 0.36]),
    egg([0, 0.02, 0.1], [0.19, 0.16, 0.2]),
    mirrored(limb([0.05, -0.06, 0.26], [0.04, -0.2, 0.34], 0.04, 0.015)),
  );
  const body = new Part();
  body.add(
    'matte',
    sculpt(
      form,
      [-0.42, -0.4, -0.8],
      [0.42, 0.42, 0.45],
      pick(detail, 0.05, 0.08, 0.16),
      (x, y, z) =>
        y > 0.12 && z < -0.15 && Math.abs(x) < 0.1 * (1 + Math.sin(z * 22)) ? '#c9354a' : '#5b4a68',
    ),
  );
  for (const side of [-1, 1]) {
    for (let leg = 0; leg < 4; leg++) {
      const angle = 0.5 + leg * 0.68;
      const [sx, sz] = [Math.sin(angle) * side, Math.cos(angle)];
      body.add(
        'matte',
        tube(
          [
            [sx * 0.12, 0, sz * 0.12],
            [sx * 0.5, 0.34, sz * 0.5],
            [sx * 0.86, 0.12, sz * 0.82],
            [sx * 1.02, -0.36, sz * 0.96],
          ],
          0.035,
          detail,
        ),
        { colour: '#3a2c40' },
      );
    }
    if (detail === 2) continue;
    for (const [x, y, wide] of [
      [0.05, 0.1, 0.036],
      [0.12, 0.07, 0.026],
      [0.05, 0.02, 0.022],
    ] as const) {
      body.add('glow', new SphereGeometry(wide, 8, 6), {
        at: [side * x, y, 0.28],
        colour: '#ff5a5a',
      });
    }
  }
  part.join(body, { size });
  bar(part, 'glow', [0, size * 0.2, -size * 0.3], [0, 2.6, -size * 0.3], 0.008, '#8d86a8', 2);
  return part;
}

function book(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    part.box('gloss', [0.24, 0.02, 0.32], {
      at: [side * 0.115, 0.03, 0],
      turn: [0, 0, side * 0.35],
      colour: PAINT.darkRed,
    });
    part.add(
      'matte',
      sheet(
        pick(detail, 6, 4, 2),
        1,
        (u, v) => [side * u * 0.22, 0.03 + Math.sin(u * 2.4) * 0.07, (v - 0.5) * 0.29],
        side > 0,
      ),
      { colour: '#f3e9cf' },
    );
    part.add(
      'matte',
      sheet(
        pick(detail, 6, 4, 2),
        1,
        (u, v) => [side * u * 0.22, 0.025 + Math.sin(u * 2.4) * 0.07, (v - 0.5) * 0.29],
        side < 0,
      ),
      { colour: '#cfc3a4' },
    );
  }
  return part;
}

function rockingChair(detail: Detail): Part {
  const part = new Part();
  const wood = '#6a4630';
  for (const side of [-0.27, 0.27]) {
    part.add(
      'wood',
      tube(
        Array.from({ length: 7 }, (_, index): Point => [
          side,
          0.03 + ((index - 3) / 3) ** 2 * 0.13,
          (index - 3) * 0.17,
        ]),
        0.025,
        detail,
      ),
      { colour: wood },
    );
    bar(part, 'wood', [side, 0.05, 0.22], [side, 0.68, 0.24], 0.022, wood, detail);
    bar(part, 'wood', [side, 0.05, -0.22], [side, 1.2, -0.34], 0.024, wood, detail);
    bar(part, 'wood', [side, 0.68, 0.28], [side, 0.68, -0.26], 0.026, wood, detail);
  }
  part.add('wood', rounded([0.56, 0.05, 0.5], 0.02, detail), { at: [0, 0.44, 0], colour: wood });
  part.add('cloth', drape(0.5, 0.62, 4, 0.02, detail), {
    at: [0, 0.5, -0.22],
    turn: [-0.12, 0, 0],
    colour: '#7a5a8a',
  });
  if (detail < 2)
    for (let slat = -2; slat <= 2; slat++)
      bar(part, 'wood', [slat * 0.11, 0.46, -0.25], [slat * 0.11, 1.15, -0.34], 0.014, wood, 2);
  // Somebody's knitting.
  part.add('cloth', new SphereGeometry(0.09, 12, 9), { at: [0.05, 0.55, 0.05], colour: PAINT.red });
  return part;
}

function build(detail: Detail): Parts {
  const make = (paint: (part: Part) => void): Part => {
    const part = new Part();
    paint(part);
    return part;
  };
  const small: Detail = detail === 0 ? 1 : 2;
  return {
    static: outside(detail),
    inside: inside(detail),
    car: car(detail),
    'door-left': door(1, detail),
    'door-right': door(-1, detail),
    'inside-pendulum': lit(
      make((part) => {
        bar(part, 'gold', [0, 0, 0], [0, -0.85, 0], 0.012, PAINT.gold, detail);
        part.add('gold', new CylinderGeometry(0.1, 0.1, 0.03, pick(detail, 20, 12, 7)), {
          at: [0, -0.9, 0],
          turn: [Math.PI / 2, 0, 0],
          colour: PAINT.gold,
        });
      }),
      [5.12, 1.95, 1.5],
    ),
    'inside-axe': lit(
      make((part) => {
        // An arm that hangs down, with an axe held out from its hand.
        part.add('metal', new SphereGeometry(0.11, 12, 9), { colour: '#9aa1ae' });
        bar(part, 'metal', [0.02, 0, 0], [0.04, -0.52, 0], 0.062, '#9aa1ae', detail);
        part.add('metal', new SphereGeometry(0.085, 12, 9), {
          at: [0.04, -0.56, 0],
          colour: '#7d8492',
        });
        bar(part, 'wood', [0.04, -0.56, -0.35], [0.04, -0.56, 0.75], 0.022, '#6a4630', detail);
        const blade = smooth([
          [0, -0.1],
          [0.24, -0.24],
          [0.3, 0],
          [0.24, 0.24],
          [0, 0.1],
        ]);
        part.add('metal', cutout(blade, 0.03, detail), {
          at: [0.055, -0.56, 0.6],
          turn: [0, Math.PI / 2, -Math.PI / 2],
          colour: '#c3c9d4',
        });
      }),
      [5.16, 1.36, -0.45],
    ),
    ...Object.fromEntries(
      (
        [
          ['left', -1],
          ['right', 1],
        ] as const
      ).map(([name, side]) => [
        `inside-wardrobe-${name}`,
        lit(
          make((part) => {
            part.add('gloss', soft([0.54, 2.04, 0.05], 0.015, detail), {
              at: [side * 0.275, 1.04, 0],
              colour: '#5a3322',
            });
            if (detail < 2) {
              for (const y of [0.55, 1.5])
                part.add('gloss', soft([0.36, 0.78, 0.03], 0.012, detail), {
                  at: [side * 0.275, y, 0.03],
                  colour: '#6f4430',
                });
              part.add('gold', new SphereGeometry(0.03, 8, 6), {
                at: [side * 0.48, 1.05, 0.06],
                colour: PAINT.gold,
              });
            }
          }),
          [5.6, 0, 2.6],
        ),
      ]),
    ),
    'inside-spirit': make((part) => ghost(part, GLOW, detail)),
    'inside-book': lit(book(detail), [5.8, 1.8, -3.4]),
    'inside-chair': lit(rockingChair(detail), [6, 0, -4.55]),
    'inside-candles': lit(
      make((part) => {
        part.add(
          'gold',
          lathe(
            [
              [0, -0.3],
              [0.09, -0.28],
              [0.025, -0.2],
              [0.03, 0],
              [0.05, 0.06],
              [0, 0.07],
            ],
            pick(detail, 12, 8, 5),
          ),
          { colour: PAINT.gold },
        );
        for (const side of [-1, 1]) {
          part.add(
            'gold',
            tube(
              [
                [0, -0.08, 0],
                [side * 0.12, -0.12, 0],
                [side * 0.19, 0.02, 0],
              ],
              0.013,
              detail,
            ),
            { colour: PAINT.gold },
          );
          candle(part, [side * 0.19, 0.03, 0], 0.13, detail);
        }
        candle(part, [0, 0.07, 0], 0.16, detail);
      }),
      [5.75, 1.55, -3.2],
    ),
    'inside-couple': dancers(detail),
    'inside-chandelier': lit(chandelier(detail), [0.55, 3.62, -3.5]),
    'inside-cook': lit(cook(detail), [1.15, 0, 2.35]),
    'inside-ladle': lit(
      make((part) => {
        bar(part, 'wood', [0.12, -0.12, 0], [0.34, 0.62, 0.08], 0.018, '#8a6a48', detail);
        part.add('metal', new SphereGeometry(0.07, 10, 8), {
          at: [0.12, -0.12, 0],
          colour: PAINT.iron,
        });
      }),
      [0.3, 1, 2.3],
    ),
    'inside-bubble': make((part) =>
      part.add('glow', new SphereGeometry(0.075, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
        colour: '#a6ff5c',
      }),
    ),
    'inside-saucepan-lid': lit(
      make((part) => {
        part.add(
          'metal',
          lathe(
            [
              [0, 0.05],
              [0.12, 0.04],
              [0.23, 0],
              [0.23, 0.02],
              [0, 0.07],
            ],
            pick(detail, 20, 12, 7),
          ),
          { colour: '#b07a4a' },
        );
        part.add('gold', new SphereGeometry(0.03, 8, 6), { at: [0, 0.09, 0], colour: PAINT.gold });
      }),
      [-1.6, 1.1, 2.9],
    ),
    'inside-pumpkin': lit(
      make((part) => part.join(pumpkin(detail), { size: 1.7 })),
      [3.1, 0, 2.5],
    ),
    'inside-phantom': make((part) => ghost(part, '#ffd0c4', detail, 0.6)),
    'inside-eyes': make((part) => {
      for (const side of [-1, 1])
        part.add('glow', new SphereGeometry(0.022, 8, 6), {
          at: [side * 0.06, 0.18, 0.05],
          size: [1.2, 1, 0.5],
          colour: '#ffe27a',
        });
    }),
    'inside-coffin-lid': lit(
      make((part) => {
        part.add('matte', soft([0.92, 0.12, 2.24], 0.04, detail), {
          at: [-0.38, 0.02, 0],
          colour: '#9aa3af',
        });
        if (detail < 2) {
          part.box('matte', [0.12, 0.04, 1.5], { at: [-0.38, 0.09, 0], colour: '#7d8792' });
          part.box('matte', [0.55, 0.04, 0.12], { at: [-0.38, 0.09, -0.4], colour: '#7d8792' });
        }
      }),
      [-4.62, 0.62, -3.2],
    ),
    'inside-skeleton': lit(
      make((part) =>
        bones(
          part,
          {
            hips: 0.04,
            hands: [
              [-0.34, 0.5, 0.42],
              [0.34, 0.62, 0.4],
            ],
            feet: [
              [-0.1, 0.02, 0.9],
              [0.1, 0.02, 0.9],
            ],
            knees: [
              [-0.12, 0.12, 0.48],
              [0.12, 0.12, 0.48],
            ],
            eyes: '#8dffb0',
          },
          detail,
        ),
      ),
      [-5, 0.5, -2.5],
    ),
    'inside-hand': lit(
      make((part) => {
        bar(part, 'matte', [0, 0.02, 0], [0, 0.42, 0], 0.035, '#93b58a', detail);
        part.add('matte', rounded([0.11, 0.12, 0.05], 0.02, small), {
          at: [0, 0.48, 0],
          colour: '#93b58a',
        });
        for (let finger = -2; finger <= 2; finger++) {
          part.add(
            'matte',
            tube(
              [
                [finger * 0.025, 0.52, 0],
                [finger * 0.036, 0.62, 0.015],
                [finger * 0.038, 0.66, 0.06],
              ],
              0.011,
              small,
            ),
            { colour: '#93b58a' },
          );
        }
      }),
      [-6.2, 0.2, -3.4],
    ),
    'inside-wisp': make((part) => {
      part.add('glow', new SphereGeometry(0.085, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
        colour: '#b6ffe6',
      });
      part.add(
        'glow',
        lathe(
          [
            [0, 0],
            [0.07, -0.02],
            [0.03, -0.18],
            [0, -0.34],
          ],
          pick(detail, 10, 6, 4),
        ),
        { colour: '#4fbf9a' },
      );
    }),
    'inside-spider': lit(spider(detail, 1), [-5.3, 1.6, 1]),
    'inside-spiderling': lit(spider(small, 0.2), [-5.3, 2.1, 2]),
  };
}

export default { build, shading: 0.6 } satisfies ModelSource;
