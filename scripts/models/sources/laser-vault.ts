import { Color, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import {
  blocks,
  doorframe,
  forecourt,
  framed,
  ground,
  lamplit,
  make,
  mottled,
  shell,
  speck,
  tallWalls,
} from '../kit/explore-rooms.ts';
import { archway, bar, bulb, lathe, railings, rounded, tube } from '../kit/fairground.ts';
import { character } from '../kit/figures.ts';
import type { Costume } from '../kit/figures.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts } from '../kit/part.ts';
import { darkness, definitionFor, lightUp } from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { lettering } from '../kit/round.ts';
import { boulder, faceted } from '../kit/scenery.ts';
import { frontRuns } from '../kit/station.ts';

type Point = [number, number, number];
type Flat = [number, number];

const { motion } = definitionFor('laser-vault', 'walk-through');
const HALF: Flat = [8.7, 10.2];
const WAYS = [-4.5, 4.5] as const;
const HIGH = 4;
const FRONT = 4.2;
const FLOOR = 0.1;
const STONE = '#efe6d2';
const GOLD = '#f0b83c';
const STEEL = '#b9c2cc';
const DARK = '#39424f';
const GREEN = '#1f5b50';
const RED = '#ff4a5c';
const TEAL = '#38ffd2';

const LAMPS: readonly Lamp[] = [
  { at: [-4.6, 3.6, 2], colour: '#ffdca0', reach: 5.4, power: 1.05 },
  { at: [-7, 1.8, 0.6], colour: '#ffdca0', reach: 3, power: 0.7 },
  { at: [-7.2, 1.4, -3], colour: '#ff5a6c', reach: 3.6, power: 0.9 },
  { at: [-2.8, 1.4, -4.2], colour: '#38ffd2', reach: 3.6, power: 0.9 },
  { at: [-5, 3.2, -3.6], colour: '#6f8dff', reach: 4, power: 0.8 },
  { at: [-5.8, 2, -8.6], colour: '#6cd4ff', reach: 4.4, power: 1.1 },
  { at: [1, 3.4, -7], colour: '#ffd98a', reach: 5.6, power: 1.2 },
  { at: [5.8, 3.4, -6.6], colour: '#ffd98a', reach: 5, power: 1.15 },
  { at: [0.7, 2.6, 0.6], colour: '#b8f4ff', reach: 4.4, power: 1.35 },
  { at: [-1, 1.2, 3], colour: '#c98bff', reach: 3.2, power: 0.8 },
  { at: [5.6, 3, -1.2], colour: '#ffa45c', reach: 4.4, power: 1.05 },
  { at: [4.6, 2.6, 3], colour: '#bfe4ff', reach: 3.6, power: 0.8 },
];
const AMBIENT = '#8288a4';
const lit = lamplit(LAMPS, AMBIENT);

/** A stack of gold bars, laid like bricks. */
function bullion(
  part: Part,
  [x, y, z]: Point,
  [across, layers, deep]: Point,
  turn: number,
  detail: Detail,
): void {
  const own = new Part();
  const step = detail === 0 ? 1 : 2;
  for (let layer = 0; layer < layers; layer++) {
    const wide = across - (layer % 2 ? 1 : 0);
    if (detail > 0) {
      own.box(
        'gold',
        [wide * 0.3, 0.135, deep * 0.62],
        { at: [0, layer * 0.14 + 0.07, 0], colour: GOLD, vary: 0.05 },
        9,
      );
      continue;
    }
    for (let column = 0; column < wide; column += step)
      for (let row = 0; row < deep; row++)
        own.add('gold', new CylinderGeometry(0.155, 0.205, 0.135, 4, 1), {
          at: [(column - (wide - 1) / 2) * 0.3, layer * 0.14 + 0.07, (row - (deep - 1) / 2) * 0.62],
          turn: [0, Math.PI / 4, 0],
          size: [0.98, 1, 1.0],
          colour: GOLD,
          vary: 0.08,
        });
  }
  part.join(own, { at: [x, y, z], turn: [0, turn, 0], size: [1, 1, 1] });
}

function sack(part: Part, [x, y, z]: Point, size: number, turn: number, detail: Detail): void {
  const own = new Part();
  own.add(
    'cloth',
    lathe(
      [
        [0, 0],
        [0.24, 0.01],
        [0.33, 0.12],
        [0.34, 0.27],
        [0.25, 0.43],
        [0.1, 0.52],
        [0.09, 0.57],
        [0.17, 0.68],
        [0, 0.66],
      ],
      pick(detail, 16, 10, 7),
    ),
    { colour: '#c8a878' },
  );
  own.add('cloth', new TorusGeometry(0.095, 0.025, 5, pick(detail, 14, 9, 6)), {
    at: [0, 0.545, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: '#8a5a36',
  });
  if (detail < 2) {
    own.add('gloss', new CylinderGeometry(0.13, 0.13, 0.02, 14), {
      at: [0, 0.23, 0.325],
      turn: [Math.PI / 2 - 0.05, 0, 0],
      colour: GREEN,
    });
    own.box('gold', [0.035, 0.16, 0.02], { at: [0, 0.23, 0.34], colour: GOLD });
    own.box('gold', [0.12, 0.03, 0.02], { at: [0, 0.2, 0.34], colour: GOLD });
  }
  part.join(own, { at: [x, y, z], turn: [0, turn, 0], size });
}

function coins(part: Part, [x, y, z]: Point, count: number, spread: number, detail: Detail): void {
  for (let index = 0; index < pick(detail, count, Math.ceil(count / 2), 0); index++) {
    const [a, r] = [index * 2.4, spread * Math.sqrt((index + 0.5) / count)];
    part.add('gold', new CylinderGeometry(0.085, 0.085, 0.022, pick(detail, 12, 8, 5)), {
      at: [x + Math.sin(a) * r, y + 0.012 + (index % 3) * 0.004, z + Math.cos(a) * r],
      turn: [0.12 * Math.sin(index * 3), 0, 0.12 * Math.cos(index)],
      colour: GOLD,
      vary: 0.1,
    });
  }
}

/** A tall box from which laser beams shine. */
function pylon(part: Part, [x, z]: Flat, colour: string, detail: Detail): void {
  part.add('gloss', rounded([0.26, 3.1, 0.26], 0.05, detail), {
    at: [x, 1.6, z],
    colour: '#20252f',
  });
  part.add('metal', rounded([0.4, 0.14, 0.4], 0.04, detail), { at: [x, 0.16, z], colour: STEEL });
  part.add('glow', new CylinderGeometry(0.05, 0.05, 2.6, pick(detail, 8, 6, 4)), {
    at: [x, 1.6, z + (z > -3.6 ? -0.13 : 0.13)],
    colour,
  });
}

function lobby(part: Part, detail: Detail): void {
  // The counter, with brass bars and a bell.
  part.add('wood', rounded([0.8, 1.05, 3.2], 0.05, detail), {
    at: [-2.2, 0.62, 1.8],
    colour: '#7a4a2c',
  });
  part.add('matte', rounded([0.95, 0.09, 3.35], 0.03, detail), {
    at: [-2.2, 1.18, 1.8],
    colour: '#e9dfca',
  });
  for (let post = 0; post < pick(detail, 17, 9, 3); post++)
    bar(
      part,
      'gold',
      [-2.3, 1.2, 0.3 + (post * 3) / pick(detail, 16, 8, 2)],
      [-2.3, 2.3, 0.3 + (post * 3) / pick(detail, 16, 8, 2)],
      0.018,
      GOLD,
      2,
    );
  bar(part, 'gold', [-2.3, 2.3, 0.25], [-2.3, 2.3, 3.35], 0.035, GOLD, 1);
  if (detail < 2)
    for (const z of [0.9, 1.8, 2.7])
      for (const y of [0.45, 0.85])
        part.add('wood', rounded([0.05, 0.3, 0.7], 0.02, detail), {
          at: [-2.62, y, z],
          colour: '#925c38',
        });
  part.add('gold', new SphereGeometry(0.1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), {
    at: [-2.5, 1.24, 0.7],
    colour: GOLD,
  });
  // Brass posts with a red rope that lead people round.
  const posts: Flat[] = [
    [-6.2, 3],
    [-6.2, 1.8],
    [-7.6, 2.9],
  ];
  for (const [x, z] of posts) {
    part.add('gold', new CylinderGeometry(0.03, 0.03, 0.95, 10), {
      at: [x, 0.55, z],
      colour: GOLD,
    });
    part.add('gold', new CylinderGeometry(0.15, 0.17, 0.05, pick(detail, 18, 12, 6)), {
      at: [x, 0.13, z],
      colour: GOLD,
    });
    part.add('gold', new SphereGeometry(0.06, 10, 7), { at: [x, 1.05, z], colour: GOLD });
  }
  part.add(
    'cloth',
    tube(
      [
        [-6.2, 0.95, 3],
        [-6.2, 0.72, 2.4],
        [-6.2, 0.95, 1.8],
      ],
      0.035,
      detail,
    ),
    { colour: '#a8243a' },
  );
  part.add(
    'cloth',
    tube(
      [
        [-6.2, 0.95, 3],
        [-6.9, 0.72, 2.95],
        [-7.6, 0.95, 2.9],
      ],
      0.035,
      detail,
    ),
    { colour: '#a8243a' },
  );
  // Potted palms, a clock and portraits of past managers.
  for (const [x, z] of [
    [-7.5, -0.5],
    [-2.0, -0.5],
  ] as const) {
    part.add('gloss', new CylinderGeometry(0.28, 0.2, 0.45, pick(detail, 16, 10, 6)), {
      at: [x, 0.33, z],
      colour: GREEN,
    });
    for (let leaf = 0; leaf < pick(detail, 9, 6, 0); leaf++) {
      const a = leaf * 0.7;
      part.add(
        'leaf',
        tube(
          [
            [x, 0.5, z],
            [x + Math.sin(a) * 0.22, 1.25, z + Math.cos(a) * 0.22],
            [x + Math.sin(a) * 0.52, 1.15 + (leaf % 3) * 0.12, z + Math.cos(a) * 0.52],
          ],
          0.035,
          detail,
        ),
        { colour: leaf % 2 ? '#3f7d4a' : '#56995a' },
      );
    }
  }
  for (const [z, coat] of [
    [2.6, '#5d3f6e'],
    [1.2, '#2f4f7a'],
  ] as const) {
    framed(part, [-7.9, 2.3, z], [0.75, 1.0], Math.PI / 2, GOLD, '#6d5a48', detail);
    part.add('matte', new SphereGeometry(0.15, 12, 9), {
      at: [-7.84, 2.45, z],
      size: [0.2, 1.2, 1],
      colour: '#d9a680',
    });
    part.add('matte', new SphereGeometry(0.28, 12, 8), {
      at: [-7.85, 2.03, z],
      size: [0.15, 0.8, 1],
      colour: coat,
    });
    part.box('matte', [0.03, 0.05, 0.17], { at: [-7.8, 2.4, z], colour: '#4a3022' });
  }
  part.add('gold', new CylinderGeometry(0.5, 0.5, 0.08, pick(detail, 30, 16, 9)), {
    at: [-3, 3.1, -0.82],
    turn: [Math.PI / 2, 0, 0],
    colour: GOLD,
  });
  part.add('bulb', new CylinderGeometry(0.43, 0.43, 0.09, pick(detail, 30, 16, 9)), {
    at: [-3, 3.1, -0.81],
    turn: [Math.PI / 2, 0, 0],
    colour: '#fff3d6',
  });
  part.box('gloss', [0.04, 0.32, 0.02], { at: [-3, 3.24, -0.75], colour: '#22252b' });
  part.box('gloss', [0.24, 0.04, 0.02], { at: [-2.9, 3.1, -0.75], colour: '#22252b' });
  for (const [x, z] of [
    [-6.4, 1.8],
    [-3.4, 1.8],
  ] as const) {
    bar(part, 'gold', [x, 4, z], [x, 3.35, z], 0.018, GOLD, 2);
    part.add('bulb', new SphereGeometry(0.24, pick(detail, 16, 10, 6), pick(detail, 10, 7, 4)), {
      at: [x, 3.2, z],
      colour: '#ffe9b8',
    });
  }
}

function beams(part: Part, detail: Detail): void {
  // Clear screens keep people on the carpet, well away from every beam.
  part.box('cloth', [1.7, 0.03, 5.1], { at: [-5, 0.115, -3.6], colour: '#2f3a5c' });
  for (const x of [-5.8, -4.2])
    part.box('glow', [0.05, 0.035, 5], { at: [x, 0.12, -3.6], colour: '#6f8dff' });
  for (const x of [-6, -4]) {
    part.box('glass', [0.03, 0.9, 4.6], { at: [x, 0.62, -3.6], colour: '#9fd8f2' });
    part.box('metal', [0.07, 0.06, 4.7], { at: [x, 1.1, -3.6], colour: STEEL });
    for (let post = 0; post < 5; post++)
      part.box('metal', [0.07, 1.05, 0.07], { at: [x, 0.6, -5.9 + post * 1.15], colour: STEEL });
  }
  for (const z of [-1.4, -5.85]) {
    for (const x of [-7.6, -6.6]) pylon(part, [x, z], RED, detail);
    for (const x of [-3.3, -2.4]) pylon(part, [x, z], TEAL, detail);
  }
  // Lamps for the beams that cross overhead, close to the ceiling.
  for (const x of [-7.9, -1.85]) {
    part.box('gloss', [0.12, 0.3, 4.4], { at: [x, 3.05, -3.6], colour: '#20252f' });
    for (let lens = 0; lens < 5; lens++)
      part.add('glow', new CylinderGeometry(0.06, 0.06, 0.04, 9), {
        at: [x + (x < -5 ? 0.08 : -0.08), 3.05, -5.4 + lens * 0.9],
        turn: [0, 0, Math.PI / 2],
        colour: '#c98bff',
      });
  }
  // A grid of lines on the walls, like the inside of a computer.
  for (const y of [0.9, 1.8, 2.7])
    for (const x of [-7.93, -1.77])
      part.box('glow', [0.02, 0.025, 4.8], { at: [x, y, -3.6], colour: '#3a4fb0' });
}

function control(part: Part, detail: Detail): void {
  part.add('gloss', rounded([3.6, 0.85, 0.8], 0.06, detail), {
    at: [-5.75, 0.53, -9.1],
    colour: '#313a4a',
  });
  part.add('gloss', rounded([3.5, 0.08, 0.55], 0.03, detail), {
    at: [-5.75, 1.0, -8.9],
    turn: [0.35, 0, 0],
    colour: '#465266',
  });
  const keys = pick(detail, 34, 16, 0);
  for (let key = 0; key < keys; key++)
    part.add('glow', rounded([0.1, 0.03, 0.08], 0.01, 1), {
      at: [
        -7.3 + (key % 17) * 0.19,
        1.05 - Math.floor(key / 17) * 0.05,
        -8.95 + Math.floor(key / 17) * 0.14,
      ],
      turn: [0.35, 0, 0],
      colour: [RED, TEAL, '#ffd24a', '#6cc4ff'][(key * 7) % 4] as string,
    });
  for (let row = 0; row < 2; row++)
    for (let column = 0; column < 4; column++) {
      const [x, y] = [-7.25 + column * 1.05, 1.75 + row * 0.8];
      framed(part, [x, y, -9.38], [0.86, 0.62], 0, '#1b2029', '#123b4a', detail, 'glow');
      if (detail === 2) continue;
      // Each screen shows a map of another room, with one bright dot.
      for (const [dx, dy, w, h] of [
        [-0.2, 0.05, 0.02, 0.42],
        [0.1, -0.12, 0.56, 0.02],
        [0.22, 0.1, 0.02, 0.3],
      ] as const)
        part.box(
          'glow',
          [w, h, 0.02],
          {
            at: [x + dx * (column % 2 ? -1 : 1), y + dy * (row ? -1 : 1), -9.31],
            colour: '#5fe8ff',
          },
          9,
        );
      part.add('glow', new SphereGeometry(0.035, 8, 5), {
        at: [x + 0.25 * Math.sin(column * 2 + row), y + 0.16 * Math.cos(column * 3 + row), -9.31],
        colour: column === 2 ? RED : '#ffd24a',
      });
    }
  // A filing cabinet with a cup of tea and a plate of biscuits.
  part.add('gloss', rounded([0.75, 1.1, 0.7], 0.04, detail), {
    at: [-7.5, 0.65, -6.9],
    colour: '#5d6b80',
  });
  for (const y of [0.4, 0.75, 1.05])
    part.box('metal', [0.03, 0.04, 0.24], { at: [-7.1, y, -6.9], colour: STEEL });
  part.add('gloss', new CylinderGeometry(0.07, 0.055, 0.12, 12), {
    at: [-7.4, 1.26, -6.8],
    colour: '#d8352b',
  });
  part.add('gloss', new CylinderGeometry(0.15, 0.12, 0.02, 14), {
    at: [-7.55, 1.21, -7.05],
    colour: '#f4efe4',
  });
  for (let biscuit = 0; biscuit < 4; biscuit++)
    part.add('matte', new CylinderGeometry(0.05, 0.05, 0.025, 9), {
      at: [-7.55 + (biscuit % 2) * 0.09 - 0.04, 1.235, -7.1 + Math.floor(biscuit / 2) * 0.09],
      colour: '#b9793a',
    });
}

/** The round door of the vault, which stands wide open against the wall, and its thick round frame. */
function vaultDoor(part: Part, detail: Detail): void {
  const sides = pick(detail, 48, 26, 12);
  for (const [r, t, x] of [
    [1.42, 0.17, -1.42],
    [1.42, 0.17, -1.78],
    [1.6, 0.12, -1.42],
  ] as const)
    part.add('metal', new TorusGeometry(r, t, pick(detail, 8, 5, 3), sides), {
      at: [x, 1.45, -8],
      turn: [0, Math.PI / 2, 0],
      colour: STEEL,
    });
  // What fills the corners of the opening, above and beside the ring.
  const door = new Part();
  door.add('metal', new CylinderGeometry(1.3, 1.3, 0.3, sides), {
    turn: [Math.PI / 2, 0, 0],
    colour: '#c9d1da',
  });
  door.add('metal', new CylinderGeometry(1.08, 1.08, 0.34, sides), {
    turn: [Math.PI / 2, 0, 0],
    colour: '#a3adb8',
  });
  door.add('metal', new TorusGeometry(1.2, 0.05, 6, sides), { at: [0, 0, 0.16], colour: GOLD });
  for (let bolt = 0; bolt < 12; bolt++) {
    const a = (bolt / 12) * Math.PI * 2;
    door.add('metal', new CylinderGeometry(0.075, 0.075, 0.24, pick(detail, 12, 8, 5)), {
      at: [Math.sin(a) * 1.35, Math.cos(a) * 1.35, 0],
      turn: [0, 0, -a],
      colour: '#eef2f6',
    });
    door.add('gold', new SphereGeometry(0.045, 8, 5), {
      at: [Math.sin(a) * 1.0, Math.cos(a) * 1.0, 0.17],
      colour: GOLD,
    });
  }
  for (let spoke = 0; spoke < 5; spoke++) {
    const a = (spoke / 5) * Math.PI * 2;
    bar(door, 'gold', [0, 0, 0.3], [Math.sin(a) * 0.52, Math.cos(a) * 0.52, 0.3], 0.035, GOLD, 1);
    door.add('gold', new SphereGeometry(0.065, 10, 7), {
      at: [Math.sin(a) * 0.54, Math.cos(a) * 0.54, 0.3],
      colour: GOLD,
    });
  }
  door.add('gold', new CylinderGeometry(0.16, 0.16, 0.2, 18), {
    at: [0, 0, 0.25],
    turn: [Math.PI / 2, 0, 0],
    colour: GOLD,
  });
  part.join(door, { at: [-0.15, 1.45, -9.32], turn: [0, 0.03, 0] });
}

function vault(part: Part, detail: Detail): void {
  vaultDoor(part, detail);
  bullion(part, [3.4, FLOOR, -6.2], [6, 9, 2], 0, detail);
  // A trolley piled with gold, and shelves with more.
  part.add('metal', rounded([0.9, 0.06, 4.4], 0.02, detail), {
    at: [7.45, 0.45, -6.5],
    colour: STEEL,
  });
  part.add('metal', rounded([0.9, 0.06, 4.4], 0.02, detail), {
    at: [7.45, 1.2, -6.5],
    colour: STEEL,
  });
  for (const z of [-8.6, -6.5, -4.4])
    for (const x of [7.05, 7.85])
      part.box('metal', [0.07, 1.9, 0.07], { at: [x, 1.0, z], colour: DARK });
  for (const [y, layers] of [
    [0.48, 3],
    [1.23, 4],
  ] as const)
    for (const z of [-7.9, -6.9, -5.9, -4.95])
      bullion(part, [7.45, y, z], [3, layers, 1], Math.PI / 2, detail);
  // Deposit boxes cover the back wall. One is open, with pearls that spill out.
  const [columns, rows] = [pick(detail, 13, 13, 5), pick(detail, 7, 7, 3)];
  part.box('metal', [5.4, 2.9, 0.1], { at: [4.3, 1.65, -9.42], colour: DARK });
  for (let column = 0; column < columns; column++)
    for (let row = 0; row < rows; row++) {
      const [x, y] = [
        4.3 + ((column + 0.5) / columns - 0.5) * 5.3,
        0.25 + ((row + 0.5) / rows) * 2.8,
      ];
      const isOpen = column === 4 && row === 3;
      part.box(
        'metal',
        [5.3 / columns - 0.04, 2.8 / rows - 0.04, isOpen ? 0.02 : 0.08],
        {
          at: [x, y, -9.36],
          colour: isOpen ? '#17191f' : (column * 5 + row * 3) % 7 === 0 ? '#d3b46a' : '#aab4c0',
          vary: 0.06,
        },
        9,
      );
      if (detail === 0 && !isOpen)
        part.box('gold', [0.05, 0.07, 0.03], { at: [x + 0.1, y, -9.31], colour: GOLD }, 9);
      if (isOpen && detail < 2) {
        part.add('metal', rounded([0.32, 0.26, 0.7], 0.02, detail), {
          at: [x, y, -9.05],
          colour: '#c9d1da',
        });
        for (let pearl = 0; pearl < 12; pearl++)
          part.add('gloss', new SphereGeometry(0.035, 8, 5), {
            at: [
              x + 0.1 + 0.07 * Math.sin(pearl),
              y + 0.13 - pearl * 0.055,
              -8.68 + 0.03 * Math.cos(pearl * 2),
            ],
            colour: '#fbf3ea',
          });
      }
    }
  for (const [x, z, size, turn] of [
    [1.6, -3.6, 1.1, 0.2],
    [2.2, -3.7, 0.95, -0.3],
    [2.75, -3.6, 1.15, 0.5],
    [2.2, -4.1, 0.85, 0.1],
    [7.6, -3.7, 1.1, -0.6],
    [-1.1, -3.7, 1.0, 0.7],
  ] as const)
    sack(part, [x, FLOOR, z], size, turn, detail);
  coins(part, [2.2, FLOOR, -4.6], 26, 0.75, detail);
  coins(part, [4.4, FLOOR, -5.0], 18, 0.5, detail);
  for (const [x, z] of [
    [1.2, -6.2],
    [5.6, -6.2],
  ] as const) {
    part.add('metal', new CylinderGeometry(0.42, 0.36, 0.1, pick(detail, 20, 12, 7)), {
      at: [x, 3.95, z],
      colour: DARK,
    });
    part.add('bulb', new CylinderGeometry(0.32, 0.32, 0.05, pick(detail, 20, 12, 7)), {
      at: [x, 3.88, z],
      colour: '#fff0c4',
    });
  }
}

/** The jewel room: velvet curtains, a ring of light on the floor and a pedestal in the middle. */
function jewel(part: Part, detail: Detail): void {
  const [x, z] = [0.7, 0.6];
  part.add(
    'matte',
    lathe(
      [
        [0.75, 0],
        [0.75, 0.12],
        [0.58, 0.2],
        [0.42, 0.3],
        [0.38, 0.95],
        [0.52, 1.08],
        [0.56, 1.18],
        [0, 1.18],
      ],
      pick(detail, 8, 8, 8),
    ),
    { at: [x, FLOOR, z], colour: '#f4efe4' },
  );
  part.add(
    'cloth',
    new SphereGeometry(0.36, pick(detail, 20, 12, 7), 7, 0, Math.PI * 2, 0, Math.PI / 2),
    { at: [x, 1.28, z], size: [1, 0.42, 1], colour: '#8b2f6e' },
  );
  for (const [r, colour] of [
    [1.05, TEAL],
    [1.16, '#c98bff'],
  ] as const)
    part.add('glow', new TorusGeometry(r, 0.025, 5, pick(detail, 44, 24, 12)), {
      at: [x, FLOOR + 0.02, z],
      turn: [Math.PI / 2, 0, 0],
      colour,
    });
  // Curtains hang round the walls in deep folds.
  const folds = (from: Flat, to: Flat, colour: string) => {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const count = Math.round(long / pick(detail, 0.2, 0.4, 1.2));
    for (let fold = 0; fold < count; fold++) {
      const share = (fold + 0.5) / count;
      part.add('cloth', new CylinderGeometry(0.075, 0.115, 3.5, pick(detail, 7, 5, 4), 5, true), {
        at: [from[0] + (to[0] - from[0]) * share, 1.95, from[1] + (to[1] - from[1]) * share],
        colour,
        vary: 0.12,
      });
    }
    bar(part, 'gold', [from[0], 3.7, from[1]], [to[0], 3.7, to[1]], 0.035, GOLD, 1);
  };
  folds([-1.36, -2.9], [-1.36, 3.7], '#5a2f7a');
  folds([-1.3, 3.76], [2.8, 3.76], '#5a2f7a');
  folds([2.76, -2.9], [2.76, 3.7], '#5a2f7a');
  part.add('metal', new CylinderGeometry(0.5, 0.42, 0.12, 24), { at: [x, 3.93, z], colour: DARK });
  part.add('bulb', new CylinderGeometry(0.36, 0.36, 0.05, 22), {
    at: [x, 3.85, z],
    colour: '#dff8ff',
  });
}

function wayOut(part: Part, detail: Detail): void {
  // Bricks and dust round the hole that the robbers made, their lamp, a pick and a ladder.
  for (let brick = 0; brick < pick(detail, 26, 14, 0); brick++)
    part.add('matte', rounded([0.24, 0.1, 0.12], 0.02, 1), {
      at: [
        3.35 + ((brick * 0.618) % 1) * 0.9,
        FLOOR + 0.05 + (brick % 4) * 0.08,
        2.4 + ((brick * 0.7549) % 1) * 1.1,
      ],
      turn: [0.3 * Math.sin(brick), brick, 0.3 * Math.cos(brick * 2)],
      colour: brick % 3 ? '#b4583c' : '#c97452',
    });
  boulder(part, [3.6, FLOOR, -2.4], [0.5, 0.75, 0.45], '#8d8a86', detail);
  boulder(part, [3.5, FLOOR, -1.7], [0.3, 0.35, 0.32], '#a09c96', detail);
  for (const y of [0.55, 1.15])
    part.add('wood', rounded([0.85, 0.5, 0.75], 0.03, detail), {
      at: [7.5, y - 0.18, y > 1 ? 2.2 : 2.25],
      turn: [0, y > 1 ? 0.15 : 0, 0],
      colour: '#a9794a',
    });
  part.add('bulb', rounded([0.16, 0.22, 0.16], 0.04, detail), {
    at: [7.5, 1.38, 2.2],
    colour: '#ffcf7a',
  });
  part.add('metal', new TorusGeometry(0.11, 0.012, 5, 12, Math.PI), {
    at: [7.5, 1.48, 2.2],
    colour: DARK,
  });
  bar(part, 'wood', [6.4, FLOOR, 3.55], [6.7, 1.3, 3.7], 0.03, '#b98a58', 1);
  part.add(
    'metal',
    tube(
      [
        [6.35, 1.22, 3.62],
        [6.7, 1.34, 3.68],
        [7.05, 1.2, 3.74],
      ],
      0.035,
      detail,
    ),
    { colour: STEEL },
  );
  for (const x of [7.0, 7.45])
    bar(part, 'wood', [x, FLOOR, -2.4], [x, 3.6, -3.0], 0.035, '#b98a58', 1);
  for (let rung = 0; rung < pick(detail, 9, 9, 0); rung++)
    bar(
      part,
      'wood',
      [7.0, 0.4 + rung * 0.37, -2.45 - rung * 0.062],
      [7.45, 0.4 + rung * 0.37, -2.45 - rung * 0.062],
      0.022,
      '#b98a58',
      2,
    );
  sack(part, [7.5, FLOOR, 1.2], 1.15, -1.2, detail);
  sack(part, [7.4, FLOOR, 3.3], 1.0, -1.8, detail);
  coins(part, [5.6, FLOOR, 0.6], 14, 0.9, detail);
}

function inside(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.45, 0.9, 3);
  // Marble squares in the lobby, dark tiles by the lasers, steel plates in the vault, earth by the hole.
  const tiles = (
    from: Flat,
    to: Flat,
    size: number,
    one: string,
    other: string,
    material: 'gloss' | 'matte' | 'metal',
  ) => {
    for (let x = from[0]; x < to[0] - 0.05; x += size)
      for (let z = from[1]; z < to[1] - 0.05; z += size) {
        const [w, d] = [Math.min(size, to[0] - x), Math.min(size, to[1] - z)];
        part.box(
          material,
          [w - 0.012, 0.05, d - 0.012],
          {
            at: [x + w / 2, FLOOR - 0.025, z + d / 2],
            colour:
              (Math.round((x - from[0]) / size) + Math.round((z - from[1]) / size)) % 2
                ? one
                : other,
          },
          0.6,
        );
      }
  };
  const size = pick(detail, 0.7, 0.7, 3);
  tiles([-8.1, -1], [-1.6, 4], size, '#e9dfca', '#5f8f82', 'gloss');
  tiles([-8.1, -6.2], [-1.6, -1], size, '#262c3a', '#2d3445', 'gloss');
  tiles([-8.1, -9.6], [-1.6, -6.2], size, '#4a5468', '#414a5d', 'gloss');
  tiles([-1.6, -9.6], [8.1, -3.2], size * 1.4, '#97a1ae', '#8b95a2', 'metal');
  tiles([-1.6, -3.2], [3, 4], size, '#3a2a55', '#453264', 'gloss');
  ground(part, [3, -3.2], [8.1, 4], FLOOR, mottled('#a98a68', '#7f664c', 2.2), cell);
  ground(part, [-8.1, -9.6], [8.1, 4], FLOOR - 0.045, '#1b1e26', 4);
  ground(
    part,
    [-8.1, -9.6],
    [8.1, 4],
    HIGH,
    (x, _y, z) => new Color(x < -1.6 && z > -1 ? '#d9cdb4' : '#3c4456'),
    cell * 1.4,
    { isDown: true },
  );
  blocks(part, tallWalls(motion), {
    colour: (x, y, z) => {
      if (x < -1.7 && z > -0.95) return new Color(y < 1.2 ? '#4f7f72' : '#e4d8bf');
      if (x < -1.7) return new Color('#39425a');
      if (x > 3.05 && z > -3.1) return new Color(Math.floor(y / 0.17) % 2 ? '#a8573e' : '#9a4d37');
      return new Color('#8e98a6');
    },
    cell: pick(detail, 0.42, 0.8, 3),
  });
  const plain = { ceiling: HIGH, thick: 0.3 };
  for (const x of WAYS)
    doorframe(part, [x, 4], true, 1.7, {
      ...plain,
      top: 2.6,
      colour: x < 0 ? GOLD : '#8d8a86',
      fill: x < 0 ? '#e4d8bf' : '#a8573e',
      material: x < 0 ? 'gold' : 'matte',
    });
  doorframe(part, [-5, -1], true, 1.5, {
    ...plain,
    top: 2.6,
    colour: GOLD,
    fill: '#e4d8bf',
    material: 'gold',
  });
  doorframe(part, [-5, -6.2], true, 1.5, {
    ...plain,
    top: 2.6,
    colour: STEEL,
    fill: '#39425a',
    material: 'metal',
  });
  doorframe(part, [-1.6, -8], false, 1.7, {
    ...plain,
    top: 2.55,
    post: 0.05,
    colour: DARK,
    fill: '#8e98a6',
    material: 'metal',
  });
  doorframe(part, [0.6, -3.2], true, 1.5, {
    ...plain,
    top: 2.6,
    colour: GOLD,
    fill: '#8e98a6',
    material: 'gold',
  });
  doorframe(part, [5.6, -3.2], true, 1.5, {
    ...plain,
    top: 2.6,
    colour: '#8d8a86',
    fill: '#8e98a6',
    material: 'matte',
  });
  lobby(part, detail);
  beams(part, detail);
  control(part, detail);
  vault(part, detail);
  jewel(part, detail);
  wayOut(part, detail);
  return lightUp(part, LAMPS, AMBIENT);
}

/** A cut diamond, point down. */
function diamond(part: Part, size: number, detail: Detail): void {
  const sides = pick(detail, 12, 8, 6);
  const shine =
    (dark: string, light: string) =>
    (_x: number, _y: number, _z: number, { x, z }: { x: number; z: number }) =>
      new Color(dark).lerp(new Color(light), 0.5 + 0.35 * x + 0.35 * z);
  part.add('glow', faceted(new CylinderGeometry(0, size, size * 1.05, sides).rotateX(Math.PI)), {
    at: [0, -size * 0.52, 0],
    colour: shine('#4fb4e0', '#d6f6ff'),
  });
  part.add('glow', faceted(new CylinderGeometry(size * 0.62, size, size * 0.4, sides)), {
    at: [0, size * 0.2, 0],
    colour: shine('#7fd4f4', '#f4fdff'),
  });
  part.add('glow', new CylinderGeometry(size * 0.62, size * 0.62, 0.01, sides), {
    at: [0, size * 0.4, 0],
    colour: '#eefbff',
  });
}

function outside(detail: Detail): Part {
  const part = new Part();
  darkness(part, [-8.2, 0.015, -9.7], [8.2, 4.2, FRONT - 0.05]);
  shell(part, {
    from: [-8.3, -9.8],
    to: [8.3, FRONT],
    high: 4.5,
    doors: WAYS.map((at) => ({ at, width: 1.9, top: 2.6 })),
    colour: STONE,
    cell: pick(detail, 0.9, 1.6, 4),
  });
  // Bands of stone, windows with bars, and a cornice.
  const band = (y: number, high: number, out: number, colour: string) => {
    part.box('matte', [16.6 + out * 2, high, 0.2], { at: [0, y, -9.8 - out + 0.1], colour }, 2);
    for (const side of [-1, 1])
      part.box(
        'matte',
        [0.2, high, 14 + out * 2],
        { at: [side * (8.3 + out - 0.1), y, -2.8], colour },
        2,
      );
  };
  band(0.35, 0.7, 0.14, '#cfc3a8');
  band(4.45, 0.35, 0.3, '#fbf5e6');
  band(4.15, 0.16, 0.14, '#dfd4bb');
  part.box('matte', [17.2, 0.35, 0.5], { at: [0, 4.45, FRONT + 0.2], colour: '#fbf5e6' }, 2);
  part.box('matte', [16.6, 0.12, 14], { at: [0, 4.4, -2.8], colour: '#8fa39c' }, 2);
  if (detail < 2)
    for (let block = 0; block < 60; block++)
      part.box(
        'matte',
        [0.16, 0.13, 0.16],
        { at: [-8.3 + block * 0.281, 4.2, FRONT + 0.22], colour: '#fbf5e6' },
        9,
      );
  for (const side of [-1, 1])
    for (const z of [-8, -5.2, -2.4, 0.4, 2.9]) {
      part.box('gloss', [0.1, 1.9, 1.2], { at: [side * 8.33, 2.3, z], colour: '#fbf5e6' });
      part.box('bulb', [0.06, 1.65, 0.95], { at: [side * 8.37, 2.3, z], colour: '#ffe2a0' });
      if (detail < 2)
        for (const dz of [-0.3, -0.1, 0.1, 0.3])
          bar(
            part,
            'metal',
            [side * 8.43, 1.45, z + dz],
            [side * 8.43, 3.15, z + dz],
            0.025,
            DARK,
            2,
          );
    }
  for (const x of [-6, -2, 2, 6]) {
    part.box('gloss', [1.2, 1.9, 0.1], { at: [x, 2.3, -9.83], colour: '#fbf5e6' });
    part.box('bulb', [0.95, 1.65, 0.06], { at: [x, 2.3, -9.87], colour: '#ffe2a0' });
  }
  // Columns on both sides of each door, and at the corners.
  for (const x of [-7.7, -6.1, -2.9, 2.9, 6.1, 7.7]) {
    part.add(
      'matte',
      lathe(
        [
          [0.42, 0],
          [0.42, 0.18],
          [0.34, 0.3],
          [0.31, 0.42],
          [0.31, 1.4],
          [0.265, 3.7],
          [0.3, 3.78],
          [0.42, 3.95],
          [0.42, 4.12],
        ],
        pick(detail, 20, 12, 7),
      ),
      { at: [x, 0.08, FRONT + 0.5], colour: '#fbf5e6' },
    );
    if (detail === 0)
      for (let flute = 0; flute < 12; flute++) {
        const a = (flute / 12) * Math.PI * 2;
        part.add('matte', new CylinderGeometry(0.02, 0.025, 3.1, 4, 1, true), {
          at: [x + Math.sin(a) * 0.29, 2.05, FRONT + 0.5 + Math.cos(a) * 0.29],
          colour: '#d9cfb8',
        });
      }
  }
  for (const [x0, x1] of [
    [-8.3, -5.5],
    [-3.5, 3.5],
    [5.5, 8.3],
  ] as const)
    part.box('matte', [x1 - x0, 0.5, 1.05], {
      at: [(x0 + x1) / 2, 0.02, FRONT + 0.5],
      colour: '#cfc3a8',
    });
  part.box('matte', [17, 0.55, 1.1], { at: [0, 4.48, FRONT + 0.5], colour: '#fbf5e6' }, 2);
  // The way in is grand. The way out is a hole with a ragged edge.
  part.add('gold', rounded([2.3, 0.22, 0.2], 0.05, detail), {
    at: [WAYS[0], 2.72, FRONT + 0.08],
    colour: GOLD,
  });
  for (const side of [-1, 1])
    part.add('gold', rounded([0.2, 2.65, 0.2], 0.05, detail), {
      at: [WAYS[0] + side * 1.03, 1.35, FRONT + 0.08],
      colour: GOLD,
    });
  for (let block = 0; block < pick(detail, 20, 14, 9); block++) {
    const angle = ((block + 0.5) / pick(detail, 20, 14, 9)) * Math.PI;
    part.add('matte', rounded([0.55, 0.3, 0.42], 0.04, detail === 0 ? 1 : 2), {
      at: [WAYS[1] + Math.cos(angle) * 1.14, 0.15 + Math.sin(angle) ** 0.7 * 2.55, FRONT + 0.12],
      turn: [0.15 * Math.sin(block * 3), 0.2 * Math.cos(block * 2), 0.4 * Math.sin(block * 5)],
      colour: block % 3 ? '#b4583c' : '#c97452',
    });
  }
  for (let brick = 0; brick < pick(detail, 22, 12, 0); brick++)
    part.add('matte', rounded([0.26, 0.12, 0.14], 0.02, 1), {
      at: [
        WAYS[1] + (brick % 2 ? 1 : -1) * (1.15 + ((brick * 0.618) % 1) * 0.55),
        0.14 + (brick % 3) * 0.09,
        FRONT + 1.2 + ((brick * 0.7549) % 1) * 0.8,
      ],
      turn: [0.3 * Math.sin(brick), brick * 1.3, 0],
      colour: brick % 3 ? '#b4583c' : '#efe6d2',
    });
  // The great round door, on the front of the bank for everybody to see. Its wheel is another part.
  const sides = pick(detail, 56, 30, 14);
  const [y, z] = [6.3, FRONT + 0.45];
  const disc = (
    r: number,
    deep: number,
    out: number,
    colour: string,
    material: 'metal' | 'gold' = 'metal',
  ) =>
    part.add(material, new CylinderGeometry(r, r, deep, sides), {
      at: [0, y, z + out],
      turn: [Math.PI / 2, 0, 0],
      colour,
    });
  disc(2.65, 0.7, -0.05, DARK);
  disc(2.45, 0.7, 0.05, STEEL);
  disc(2.05, 0.7, 0.13, '#8f9aa7');
  disc(1.45, 0.7, 0.19, '#c9d1da');
  for (const [r, colour] of [
    [2.55, GOLD],
    [2.05, GOLD],
    [1.45, '#eef2f6'],
  ] as const)
    part.add('gold', new TorusGeometry(r, 0.06, pick(detail, 7, 5, 3), sides), {
      at: [0, y, z + (r > 2.5 ? 0.34 : r > 2 ? 0.44 : 0.52)],
      colour,
    });
  for (let bolt = 0; bolt < 16; bolt++) {
    const a = ((bolt + 0.5) / 16) * Math.PI * 2;
    part.add('metal', new CylinderGeometry(0.15, 0.15, 0.5, pick(detail, 14, 9, 5)), {
      at: [Math.sin(a) * 2.75, y + Math.cos(a) * 2.75, z - 0.02],
      turn: [0, 0, -a],
      colour: '#dfe5ec',
    });
    part.add('gold', new SphereGeometry(0.1, pick(detail, 10, 7, 4), pick(detail, 7, 5, 3)), {
      at: [Math.sin(a) * 1.76, y + Math.cos(a) * 1.76, z + 0.47],
      colour: GOLD,
    });
    if (detail < 2)
      part.box('gloss', [0.045, bolt % 4 === 0 ? 0.24 : 0.14, 0.03], {
        at: [Math.sin(a) * 1.25, y + Math.cos(a) * 1.25, z + 0.55],
        turn: [0, 0, -a],
        colour: DARK,
      });
  }
  if (detail < 2)
    for (let lamp = 0; lamp < 24; lamp++) {
      const a = (lamp / 24) * Math.PI * 2;
      bulb(part, [Math.sin(a) * 2.27, y + Math.cos(a) * 2.27, z + 0.42], 0.07, detail);
    }
  // Hinges, and the stepped wall that holds the door up.
  for (const dy of [-1.1, 1.1])
    part.add('metal', rounded([1.3, 0.55, 0.5], 0.08, detail), {
      at: [-2.95, y + dy, z - 0.05],
      colour: '#8f9aa7',
    });
  part.box('matte', [7.4, 1.9, 0.9], { at: [0, 5.6, FRONT - 0.25], colour: STONE }, 1.4);
  part.box('matte', [6, 1.45, 0.9], { at: [0, 7.27, FRONT - 0.25], colour: STONE }, 1.4);
  part.box('matte', [3.6, 1.2, 0.9], { at: [0, 8.6, FRONT - 0.25], colour: STONE }, 1.4);
  for (const [w, top] of [
    [7.7, 6.6],
    [6.3, 8.05],
    [3.9, 9.25],
  ] as const)
    part.box('matte', [w, 0.16, 1.15], { at: [0, top, FRONT - 0.25], colour: '#fbf5e6' });
  part.add(
    'gold',
    lathe(
      [
        [0.75, 0],
        [0.75, 0.1],
        [0.4, 0.2],
        [0.22, 0.45],
        [0.45, 0.62],
        [0.5, 0.7],
      ],
      pick(detail, 20, 12, 7),
    ),
    { at: [0, 9.33, FRONT + 0.2], colour: GOLD },
  );
  // The name.
  part.add('gold', rounded([5.6, 1.02, 0.16], 0.07, detail), {
    at: [0, 2.7, FRONT + 0.72],
    colour: GOLD,
  });
  part.add('gloss', rounded([5.4, 0.84, 0.18], 0.05, detail), {
    at: [0, 2.7, FRONT + 0.75],
    colour: '#16202e',
  });
  lettering(
    part,
    'LASER VAULT',
    { at: [0, 2.7, FRONT + 0.88], height: 0.52, colour: TEAL, material: 'glow' },
    detail,
  );
  for (const [dx, colour] of [
    [-1.2, RED],
    [0, TEAL],
    [1.2, '#c98bff'],
  ] as const)
    bar(
      part,
      'glow',
      [dx - 1.1, 1.95, FRONT + 0.75],
      [dx + 1.1, 1.45, FRONT + 0.75],
      0.03,
      colour,
      2,
    );
  for (const x of [-2.4, 2.4])
    part.add('metal', rounded([0.24, 0.9, 0.24], 0.05, detail), {
      at: [x, 1.7, FRONT + 0.75],
      colour: DARK,
    });
  // On the roof: a glass dome, air ducts, and a robber who tiptoes off with a sack.
  part.add('metal', new CylinderGeometry(2.3, 2.4, 0.35, pick(detail, 32, 18, 10)), {
    at: [0.8, 4.6, -4.2],
    colour: '#8f9aa7',
  });
  part.add(
    'glass',
    new SphereGeometry(
      2.15,
      pick(detail, 28, 16, 9),
      pick(detail, 9, 6, 4),
      0,
      Math.PI * 2,
      0,
      Math.PI / 2,
    ),
    { at: [0.8, 4.75, -4.2], size: [1, 0.62, 1], colour: '#a9e0ea' },
  );
  part.add('bulb', new CylinderGeometry(2.05, 2.05, 0.05, pick(detail, 28, 16, 9)), {
    at: [0.8, 4.79, -4.2],
    colour: '#ffe9b0',
  });
  for (let rib = 0; rib < pick(detail, 8, 8, 4); rib++) {
    const a = (rib / 8) * Math.PI;
    part.add(
      'metal',
      tube(
        Array.from({ length: 9 }, (_, step): Point => {
          const b = (step / 8) * Math.PI;
          return [
            0.8 + Math.cos(b) * Math.cos(a) * 2.17,
            4.76 + Math.sin(b) * 1.35,
            -4.2 + Math.cos(b) * Math.sin(a) * 2.17,
          ];
        }),
        0.035,
        detail,
      ),
      { colour: '#fbf5e6' },
    );
  }
  for (const [x, z2, w, d] of [
    [-5.6, -6.6, 2.4, 1.2],
    [5.9, -7.4, 1.6, 2.0],
  ] as const) {
    part.add('metal', rounded([w, 0.9, d], 0.06, detail), { at: [x, 4.9, z2], colour: '#aeb8c2' });
    if (detail < 2)
      for (let slat = 0; slat < 5; slat++)
        part.box('metal', [w * 0.8, 0.05, 0.05], {
          at: [x, 4.6 + slat * 0.14, z2 + d / 2 + 0.02],
          colour: DARK,
        });
  }
  const robber = make((own) =>
    character(
      own,
      ROBBER,
      [
        [-0.4, 1.55, 0.22],
        [0.3, 1.45, -0.18],
      ],
      detail === 0 ? 1 : detail,
      'cloth',
    ),
  );
  dress(robber, detail);
  part.join(robber, { at: [-4.6, 4.46, 0.8], turn: [0.1, -0.9, 0], size: 1.25 });
  sack(part, [-4.1, 5.85, 0.35], 1.4, 0.6, detail);
  // Low walls with urns round the roof.
  for (const side of [-1, 1]) {
    part.box('matte', [0.25, 0.55, 13.6], { at: [side * 8.25, 4.85, -2.9], colour: STONE }, 2.5);
    part.box(
      'matte',
      [4.4, 0.55, 0.25],
      { at: [side * 6.1, 5.0, FRONT + 0.4], colour: STONE },
      2.5,
    );
    for (const z2 of [-9.6, FRONT + 0.4])
      part.add(
        'gold',
        lathe(
          [
            [0.3, 0],
            [0.3, 0.1],
            [0.12, 0.2],
            [0.34, 0.5],
            [0.3, 0.72],
            [0.12, 0.85],
            [0, 1.0],
          ],
          pick(detail, 16, 10, 6),
        ),
        { at: [side * 8.2, 5.12, z2], colour: GOLD },
      );
  }
  part.box('matte', [16.6, 0.55, 0.25], { at: [0, 4.85, -9.75], colour: STONE }, 2.5);
  forecourt(part, HALF, FRONT, WAYS, '#c9c0ae', '#8d6a52', detail);
  // A red carpet leads in, and dropped coins lead out.
  part.box('cloth', [1.5, 0.03, 5.6], { at: [WAYS[0], 0.165, 7.2], colour: '#a8243a' });
  for (const side of [-1, 1])
    part.box('gold', [0.07, 0.034, 5.6], { at: [WAYS[0] + side * 0.68, 0.167, 7.2], colour: GOLD });
  coins(part, [WAYS[1] + 0.3, 0.16, 7.2], 20, 1.5, detail);
  sack(part, [6.7, 0.08, 6.4], 1.3, -0.4, detail);
  sack(part, [2.4, 0.08, 6.9], 1.1, 0.3, detail);
  bullion(part, [0, 0.08, 7.4], [6, 5, 1], 0.1, detail);
  for (const x of [-7.4, -1.6, 1.6, 7.4]) {
    bar(part, 'metal', [x, 0, 8.8], [x, 2.5, 8.8], 0.055, GREEN, detail === 0 ? 1 : 2);
    bulb(part, [x, 2.68, 8.8], 0.2, detail);
    part.add('gold', new CylinderGeometry(0.03, 0.16, 0.12, pick(detail, 12, 8, 5)), {
      at: [x, 2.9, 8.8],
      colour: GOLD,
    });
  }
  const runs: Flat[][] = [
    ...frontRuns(HALF[0], HALF[1], WAYS, 0.95),
    [HALF, [HALF[0], FRONT + 0.8]],
    [
      [-HALF[0], HALF[1]],
      [-HALF[0], FRONT + 0.8],
    ],
  ];
  railings(
    part,
    runs.map((run) => run.map(([x, z2]): Point => [x, 0, z2])),
    detail,
  );
  WAYS.forEach((x, index) => archway(part, [x, 0, HALF[1]], index === 0, detail));
  return part;
}

const ROBBER: Costume = {
  skin: '#e0ac7e',
  coat: '#f4efe4',
  trim: '#22252b',
  legs: '#2b2f3a',
  boots: '#17181c',
  hair: '#4a3022',
};
/** A mask, a flat cap and dark hoops on a jersey. */
function dress(part: Part, detail: Detail): void {
  part.add('cloth', new CylinderGeometry(0.15, 0.17, 0.09, pick(detail, 16, 10, 6)), {
    at: [0, 1.75, 0],
    turn: [0.1, 0, 0],
    colour: '#2b2f3a',
  });
  if (detail === 2) return;
  part.add('cloth', new CylinderGeometry(0.146, 0.14, 0.07, 16, 1, true), {
    at: [0, 1.62, 0.004],
    colour: '#17181c',
  });
  for (const side of [-1, 1])
    part.add('gloss', new SphereGeometry(0.024, 8, 5), {
      at: [side * 0.05, 1.622, 0.137],
      colour: '#fdfaf0',
    });
  for (const [y, r] of [
    [0.98, 0.196],
    [1.1, 0.217],
    [1.22, 0.214],
  ] as const)
    part.add('cloth', new CylinderGeometry(r + 0.012, r + 0.012, 0.05, 18, 1, true), {
      at: [0, y, 0],
      size: [1, 1, 0.74],
      colour: '#2b2f3a',
    });
}

function build(detail: Detail): Parts {
  const dial = make((part) => {
    // A wheel with five arms, for giant hands.
    for (let arm = 0; arm < 5; arm++) {
      const a = (arm / 5) * Math.PI * 2;
      bar(
        part,
        'gold',
        [0, 0, 0],
        [Math.sin(a) * 1.05, Math.cos(a) * 1.05, 0],
        0.075,
        GOLD,
        detail === 0 ? 1 : 2,
      );
      part.add('gold', new SphereGeometry(0.17, pick(detail, 14, 9, 5), pick(detail, 10, 6, 4)), {
        at: [Math.sin(a) * 1.1, Math.cos(a) * 1.1, 0],
        colour: GOLD,
      });
    }
    part.add(
      'gold',
      new TorusGeometry(0.7, 0.06, pick(detail, 8, 5, 3), pick(detail, 36, 20, 10)),
      { colour: GOLD },
    );
    part.add('gold', new SphereGeometry(0.3, pick(detail, 18, 10, 6), pick(detail, 12, 7, 4)), {
      size: [1, 1, 0.7],
      colour: GOLD,
    });
  });
  const gem = make((part) => {
    diamond(part, 0.95, detail);
  });
  if (detail === 2)
    return {
      static: outside(detail),
      dial,
      gem,
      ...Object.fromEntries(
        [
          'inside',
          'inside-beam-left',
          'inside-beam-right',
          'inside-beam-over',
          'inside-diamond',
          'inside-ring',
          'inside-camera',
          'inside-guard',
          'inside-robber',
        ].map((name) => [name, speck()]),
      ),
    };
  const beam = (long: number, colour: string) =>
    make((part) => void bar(part, 'glow', [-long / 2, 0, 0], [long / 2, 0, 0], 0.014, colour, 2));
  const robber = make((part) => {
    character(
      part,
      ROBBER,
      [
        [-0.34, 1.0, 0.3],
        [0.34, 1.2, 0.34],
      ],
      detail,
      'cloth',
    );
    dress(part, detail);
  });
  sack(robber, [0.42, 0.62, 0.42], 0.85, 0.4, detail);
  return {
    static: outside(detail),
    inside: inside(detail),
    dial,
    gem,
    'inside-beam-left': beam(1.6, RED),
    'inside-beam-right': beam(1.7, TEAL),
    'inside-beam-over': beam(5.9, '#c98bff'),
    'inside-diamond': make((part) => diamond(part, 0.4, detail)),
    'inside-ring': make((part) => {
      // Four slim beams stand round the diamond, out of reach.
      for (let post = 0; post < 4; post++) {
        const a = (post / 4) * Math.PI * 2;
        bar(
          part,
          'glow',
          [Math.sin(a) * 0.62, -0.65, Math.cos(a) * 0.62],
          [Math.sin(a) * 0.62, 0.75, Math.cos(a) * 0.62],
          0.012,
          TEAL,
          2,
        );
      }
      for (const y of [-0.65, 0.75])
        part.add('gold', new TorusGeometry(0.62, 0.025, 5, 30), {
          at: [0, y, 0],
          turn: [Math.PI / 2, 0, 0],
          colour: GOLD,
        });
    }),
    'inside-camera': make((part) => {
      part.add('gloss', rounded([0.2, 0.2, 0.42], 0.05, detail), {
        at: [0, -0.1, 0.1],
        turn: [0.4, 0, 0],
        colour: '#dfe5ec',
      });
      part.add('matte', new CylinderGeometry(0.075, 0.075, 0.08, 14), {
        at: [0, -0.19, 0.31],
        turn: [Math.PI / 2 + 0.4, 0, 0],
        colour: '#17181c',
      });
      part.add('glow', new SphereGeometry(0.028, 8, 6), { at: [0.06, 0.02, 0.29], colour: RED });
      bar(part, 'metal', [0, 0, 0], [0, 0.35, 0], 0.03, DARK, 1);
    }),
    'inside-guard': lit([-6.6, 0.1, -8.6], (part) => {
      // He dozes in his chair, with his hands on his stomach and his cap over his eyes.
      const own = new Part();
      character(
        own,
        {
          skin: '#c98d62',
          coat: '#2f4f8a',
          trim: '#ffd24a',
          legs: '#26304a',
          boots: '#17181c',
          hair: '#2a1d14',
        },
        [
          [-0.1, 1.0, 0.2],
          [0.1, 1.02, 0.21],
        ],
        detail,
        'cloth',
      );
      own.add('cloth', new CylinderGeometry(0.17, 0.15, 0.1, 16), {
        at: [0, 1.74, 0.02],
        turn: [0.35, 0, 0],
        colour: '#26304a',
      });
      own.add('gloss', rounded([0.2, 0.02, 0.12], 0.01, 1), {
        at: [0, 1.68, 0.16],
        turn: [0.5, 0, 0],
        colour: '#17181c',
      });
      part.join(own, { at: [0, 0.02, 0.1], turn: [-0.12, 0, 0] });
      part.add('cloth', rounded([0.55, 0.75, 0.1], 0.04, detail), {
        at: [0, 1.05, -0.2],
        turn: [-0.15, 0, 0],
        colour: '#7a2f3a',
      });
      part.add('cloth', rounded([0.55, 0.1, 0.24], 0.04, detail), {
        at: [0, 0.62, -0.1],
        colour: '#7a2f3a',
      });
      bar(part, 'metal', [0, 0, -0.18], [0, 0.6, -0.18], 0.04, STEEL, 1);
      part.add('metal', new CylinderGeometry(0.3, 0.32, 0.05, 16), {
        at: [0, 0.03, -0.1],
        colour: STEEL,
      });
    }),
    'inside-robber': lightUp(
      robber,
      [{ at: [1, 3, 2], colour: '#ffd98a', reach: 6, power: 1.05 }],
      AMBIENT,
    ),
  };
}

export default { build, shading: 0.6 } satisfies ModelSource;
