import { Color, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { polygon, smooth, cutout } from '../kit/buildings.ts';
import {
  blocks,
  chain,
  doorframe,
  forecourt,
  ground,
  lamplit,
  make,
  mottled,
  shape,
  shell,
  speck,
  tallWalls,
  twisted,
} from '../kit/explore-rooms.ts';
import { archway, bar, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import { bones, candle, character, ghost, skull } from '../kit/figures.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts } from '../kit/part.ts';
import { darkness, definitionFor, lightUp, palings, roof, windowOn } from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { lettering } from '../kit/round.ts';
import { bump } from '../kit/scenery.ts';
import { ball, blend, carve, egg, limb } from '../kit/sculpt.ts';
import { frontRuns } from '../kit/station.ts';

type Point = [number, number, number];
type Flat = [number, number];

const { motion } = definitionFor('haunted-walk', 'walk-through');
const HALF: Flat = [10.2, 10.2];
const WAYS = [-6, 6] as const;
const HIGH = 4.4;
const FRONT = 4.25;
const FLOOR = 0.1;
const MOSS = '#5c6f4c';
const BARK = '#5a463a';
const SLATE = '#3c4150';
const LEAD = '#22232b';

const LAMPS: readonly Lamp[] = [
  { at: [-6, 2.2, 2.6], colour: '#8fd8ff', reach: 4.4, power: 1.15 },
  { at: [-7.6, 1.6, 0.2], colour: '#7dffb0', reach: 3.6, power: 1.08 },
  { at: [-3.8, 3.2, -0.6], colour: '#8f9dff', reach: 4, power: 1.08 },
  { at: [-4.4, 3.6, -8.6], colour: '#a9c8ff', reach: 6, power: 1.55 },
  { at: [-7.2, 1.4, -7], colour: '#7dffb0', reach: 3.6, power: 1.15 },
  { at: [-8, 2.6, -3.6], colour: '#8f9dff', reach: 3.6, power: 0.94 },
  { at: [0.7, 3.2, -5.6], colour: '#ffb866', reach: 5, power: 1.49 },
  { at: [-0.4, 2.4, -8.6], colour: '#c98bff', reach: 3.6, power: 1.28 },
  { at: [2.6, 2, -8.4], colour: '#8fd8ff', reach: 2.8, power: 0.94 },
  { at: [6.4, 2.4, -8.8], colour: '#ffb866', reach: 3.8, power: 1.35 },
  { at: [8, 2.4, -5], colour: '#7dffb0', reach: 3.6, power: 1.08 },
  { at: [2.4, 1.6, 2.6], colour: '#9dff5a', reach: 3.6, power: 1.55 },
  { at: [-0.8, 2.8, 0.2], colour: '#ff9a4a', reach: 3.8, power: 1.28 },
  { at: [6.2, 2.8, -1.4], colour: '#ff9a4a', reach: 4, power: 1.28 },
  { at: [7.4, 2.4, 2.6], colour: '#8fd8ff', reach: 4.2, power: 1.08 },
];
const AMBIENT = '#8a92b4';
const lit = lamplit(LAMPS, AMBIENT);

const stone = mottled('#8b8c94', '#66676f', 1.9);
const earth = mottled('#5f5a45', '#47523a', 1.6);

function gravestone(
  part: Part,
  [x, y, z]: Point,
  size: number,
  lean: number,
  detail: Detail,
  kind = 0,
  turn = 0,
): void {
  const own = new Part();
  if (kind === 1) {
    own.box('matte', [0.16, 1.05, 0.13], { at: [0, 0.52, 0], colour: '#8f9098' });
    own.box('matte', [0.6, 0.16, 0.13], { at: [0, 0.76, 0], colour: '#8f9098' });
    if (detail < 2)
      own.add('matte', new TorusGeometry(0.19, 0.035, 5, pick(detail, 18, 10, 6)), {
        at: [0, 0.76, 0],
        colour: '#84858d',
      });
  } else
    own.add(
      'matte',
      cutout(
        smooth([
          [-0.3, 0],
          [-0.31, 0.5],
          [-0.26, 0.8],
          [0, 0.96],
          [0.26, 0.8],
          [0.31, 0.5],
          [0.3, 0],
        ]),
        0.14,
        detail,
      ),
      { at: [0, 0, -0.07], colour: kind === 2 ? '#7c7f86' : '#94959c', vary: 0.08 },
    );
  own.box('matte', [0.8, 0.12, 0.34], { at: [0, 0.05, 0], colour: '#6d6e75' });
  if (detail < 2 && kind !== 1)
    for (const row of [0.62, 0.5, 0.38])
      own.box('matte', [0.34 - (row < 0.4 ? 0.12 : 0), 0.035, 0.02], {
        at: [0, row, 0.075],
        colour: '#4d4e55',
      });
  part.join(own, { at: [x, y, z], turn: [lean * 0.5, turn, lean], size });
}

function pumpkin(part: Part, [x, y, z]: Point, size: number, turn: number, detail: Detail): void {
  const own = new Part();
  own.add(
    'gloss',
    sheet(pick(detail, 30, 16, 8), pick(detail, 9, 6, 3), (u, v): Point => {
      const angle = u * Math.PI * 2;
      const wide = Math.sin(v * Math.PI) * 0.3 * (1 + 0.08 * Math.abs(Math.cos(angle * 4.5)));
      return [Math.sin(angle) * wide, 0.21 - Math.cos(v * Math.PI) * 0.21, Math.cos(angle) * wide];
    }),
    { colour: '#e07a22' },
  );
  own.add('matte', new CylinderGeometry(0.02, 0.045, 0.13, 6), {
    at: [0.01, 0.45, 0],
    turn: [0.2, 0, 0.25],
    colour: '#4b6b2f',
  });
  if (detail < 2) {
    for (const side of [-1, 1])
      own.add(
        'bulb',
        cutout(
          polygon([
            [-0.055, 0],
            [0.055, 0],
            [0, 0.09],
          ]),
          0.06,
          detail,
        ),
        { at: [side * 0.11, 0.24, 0.24], turn: [-0.15, side * 0.35, 0], colour: '#ffcf4a' },
      );
    own.add(
      'bulb',
      cutout(
        polygon([
          [-0.16, 0.06],
          [-0.06, 0.02],
          [0, 0.05],
          [0.06, 0.02],
          [0.16, 0.06],
          [0.08, -0.05],
          [-0.08, -0.05],
        ]),
        0.06,
        detail,
      ),
      { at: [0, 0.14, 0.245], turn: [0.1, 0, 0], colour: '#ffcf4a' },
    );
  }
  part.join(own, { at: [x, y, z], turn: [0, turn, 0], size });
}

/** Eyes that shine between the trees. */
function eyes(part: Part, [x, y, z]: Point, turn: number, colour: string): void {
  const own = new Part();
  for (const side of [-1, 1])
    own.add('glow', new SphereGeometry(0.045, 8, 6), {
      at: [side * 0.09, 0, 0],
      size: [1, 0.65, 0.5],
      turn: [0, 0, side * 0.35],
      colour,
    });
  part.join(own, { at: [x, y, z], turn: [0, turn, 0] });
}

function web(part: Part, at: Point, size: number, turn: number, detail: Detail): void {
  if (detail === 2) return;
  const own = new Part();
  const spokes = 9;
  const tip = (index: number, r: number): Point => {
    const angle = (index / (spokes - 1)) * (Math.PI / 2);
    return [Math.cos(angle) * r, -Math.sin(angle) * r, 0];
  };
  for (let spoke = 0; spoke < spokes; spoke++)
    bar(own, 'matte', [0, 0, 0], tip(spoke, size), 0.006, '#d6dbe6', 2);
  for (let ring = 1; ring < 6; ring++)
    for (let spoke = 0; spoke < spokes - 1; spoke++)
      bar(
        own,
        'matte',
        tip(spoke, (size * ring) / 6),
        tip(spoke + 1, (size * ring) / 6),
        0.005,
        '#d6dbe6',
        2,
      );
  part.join(own, { at, turn: [0, turn, 0] });
}

/** The night wood: old trees along the walls, a path of stones and an owl. */
function wood(part: Part, detail: Detail): void {
  for (const [x, z, high] of [
    [-9.0, 1.4, 4.2],
    [-9.1, -0.6, 3.9],
    [-8.7, 3.4, 4],
    [-3.2, 3.3, 4.1],
    [-3.3, -1.4, 4],
    [-5.4, -1.5, 4.1],
    [-6.2, -1.6, 3.7],
  ] as const)
    twisted(part, [x, FLOOR, z], high, detail);
  part.add('matte', new SphereGeometry(0.75, pick(detail, 26, 14, 8), pick(detail, 16, 9, 6)), {
    at: [-9.45, 3.1, 0.4],
    size: [0.12, 1, 1],
    colour: '#f5f3d8',
  });
  part.add('glow', new CylinderGeometry(0.7, 0.7, 0.04, pick(detail, 34, 18, 10)), {
    at: [-9.34, 3.1, 0.4],
    turn: [0, 0, Math.PI / 2],
    colour: '#fbf7dc',
  });
  for (const [x, y, z, turn] of [
    [-8.9, 1.7, 2.5, 1.2],
    [-3.1, 1.9, -0.4, -1.4],
    [-5.8, 2.4, -1.7, 0.2],
    [-8.6, 1.1, -1.4, 0.6],
    [-4.4, 1.5, 3.6, 3.0],
  ] as const)
    eyes(part, [x, y, z], turn, '#ffe14a');
  // The stump that the owl sits on.
  part.add(
    'wood',
    new CylinderGeometry(0.36, 0.5, 1.5, pick(detail, 14, 9, 6), pick(detail, 4, 2, 1)),
    { at: [-4, 0.8, -1], colour: BARK },
  );
  part.add('wood', new CylinderGeometry(0.35, 0.35, 0.03, pick(detail, 14, 9, 6)), {
    at: [-4, 1.56, -1],
    colour: '#b08a62',
  });
  for (const [x, z] of [
    [-9.0, 2.6],
    [-3.6, 2.8],
    [-5, -0.7],
    [-3.4, 0.2],
  ] as const)
    mushrooms(part, [x, FLOOR, z], detail);
}

function mushrooms(part: Part, [x, y, z]: Point, detail: Detail): void {
  for (let index = 0; index < pick(detail, 5, 3, 0); index++) {
    const [px, pz, high] = [
      x + Math.sin(index * 2.4) * 0.2,
      z + Math.cos(index * 2.4) * 0.2,
      0.13 + ((index * 0.37) % 1) * 0.16,
    ];
    part.add('matte', new CylinderGeometry(0.02, 0.03, high, 6), {
      at: [px, y + high / 2, pz],
      colour: '#efe6d0',
    });
    part.add('glow', new SphereGeometry(0.075, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2), {
      at: [px, y + high, pz],
      size: [1, 0.75, 1],
      colour: index % 2 ? '#7df0d0' : '#b69bff',
    });
  }
}

function graveyard(part: Part, detail: Detail): void {
  for (const [x, z, kind, lean, size, turn] of [
    [-8.9, -3.2, 0, 0.12, 1.1, 1.2],
    [-9, -4.4, 1, -0.08, 1.15, 1.4],
    [-9.0, -6.6, 2, 0.1, 1, 1.5],
    [-6.3, -9.1, 0, -0.09, 1.15, 0],
    [-3.2, -8.6, 1, 0.1, 1.1, -0.7],
    [-3.3, -3.2, 2, -0.12, 1, -0.8],
    [-6.2, -2.7, 0, 0.08, 0.9, 0.2],
    [-8.9, -9, 1, 0.06, 1.2, 0.7],
  ] as const)
    gravestone(part, [x, FLOOR, z], size, lean, detail, kind, turn);
  // A fresh grave: a mound with a stone, from which something reaches out.
  part.add(
    'matte',
    sheet(pick(detail, 20, 12, 6), pick(detail, 6, 4, 2), (u, v): Point => {
      const angle = u * Math.PI * 2;
      return [
        Math.sin(angle) * 1.02 * (1 - v),
        0.85 * Math.sin((v * Math.PI) / 2),
        Math.cos(angle) * 0.5 * (1 - v),
      ];
    }),
    { at: [-4.8, FLOOR, -4.2], colour: mottled('#5b4a35', '#43382a', 4) },
  );
  gravestone(part, [-4.1, FLOOR + 0.5, -4.25], 0.9, 0.14, detail, 0, 0.1);
  // A coffin on a stone block. Its lid is another part.
  part.add('matte', rounded([1.9, 0.5, 0.95], 0.05, detail), {
    at: [-4.7, FLOOR + 0.25, -8.4],
    colour: '#7c7d85',
  });
  part.box('wood', [1.6, 0.42, 0.06], { at: [-4.7, 0.8, -8.03], colour: '#6b4126' });
  part.box('wood', [1.6, 0.42, 0.06], { at: [-4.7, 0.8, -8.83], colour: '#6b4126' });
  for (const side of [-1, 1])
    part.box('wood', [0.06, 0.42, 0.8], { at: [-4.7 + side * 0.8, 0.8, -8.43], colour: '#6b4126' });
  part.box('cloth', [1.5, 0.1, 0.72], { at: [-4.7, 0.72, -8.43], colour: '#8a2438' });
  skull(part, [-5.2, 0.76, -8.43], 0.27, detail, '#e9dfc6', '#7dffb0');
  if (detail < 2)
    palings(
      part,
      [
        [
          [-9.3, -2.45],
          [-8.6, -2.45],
        ],
      ],
      { colour: LEAD, tip: '#8b8c94', high: 1.3 },
      detail,
    );
  twisted(part, [-9, FLOOR, -7.6], 4.1, detail);
  twisted(part, [-3, FLOOR, -9.1], 4.2, detail);
  part.add('glow', new CylinderGeometry(0.95, 0.95, 0.03, pick(detail, 36, 18, 10)), {
    at: [-7.4, 3.1, -9.37],
    turn: [Math.PI / 2, 0, 0],
    colour: '#fbf7dc',
  });
  for (const [dx, dy, r] of [
    [-0.3, 0.25, 0.2],
    [0.25, -0.1, 0.27],
    [-0.15, -0.45, 0.14],
  ] as const)
    part.add('glow', new CylinderGeometry(r, r, 0.02, pick(detail, 18, 10, 6)), {
      at: [-7.4 + dx, 3.1 + dy, -9.35],
      turn: [Math.PI / 2, 0, 0],
      colour: '#e4dfbd',
    });
}

/** Tall pointed windows of coloured glass. */
function stainedGlass(part: Part, at: Point, turn: number, detail: Detail, size = 1): void {
  const own = new Part();
  const outline = (grow: number) =>
    polygon([
      [-0.5 - grow, -grow],
      [0.5 + grow, -grow],
      [0.5 + grow, 1.5],
      [0.3 + grow * 0.7, 1.95 + grow * 0.5],
      [0, 2.25 + grow],
      [-0.3 - grow * 0.7, 1.95 + grow * 0.5],
      [-0.5 - grow, 1.5],
    ]);
  own.add('matte', cutout(outline(0.13), 0.1, detail), { colour: '#8b8c94' });
  own.add('matte', cutout(outline(0), 0.03, detail), { at: [0, 0, 0.09], colour: LEAD });
  const colours = ['#c43d5a', '#3f7fe0', '#e8a93c', '#3fae7a', '#8b5ad6'];
  if (detail < 2)
    for (let row = 0; row < 5; row++)
      for (let column = 0; column < 3; column++) {
        const narrow = row === 4 ? 0.62 : 1;
        own.box(
          'glow',
          [0.27 * narrow, 0.33, 0.03],
          {
            at: [(column - 1) * 0.31 * narrow, 0.2 + row * 0.38, 0.115],
            colour: colours[(row * 2 + column * 3) % 5] as string,
          },
          99,
        );
      }
  else own.box('glow', [0.8, 1.6, 0.03], { at: [0, 0.95, 0.115], colour: '#8b5ad6' }, 99);
  part.join(own, { at, turn: [0, turn, 0], size });
}

function chapel(part: Part, detail: Detail): void {
  // Two long pews.
  for (const [z, y] of [[-3.75, 0]] as const) {
    part.add('wood', rounded([3.9, 0.08, 0.5], 0.02, detail), {
      at: [0.85, 0.55 + y, z + 0.1],
      colour: '#6b4a35',
    });
    part.add('wood', rounded([3.9, 0.62, 0.07], 0.02, detail), {
      at: [0.85, 0.85, z - 0.18],
      turn: [-0.12, 0, 0],
      colour: '#5d3f2c',
    });
    for (const x of [-1.02, 2.72])
      part.add('wood', rounded([0.09, 1.0, 0.66], 0.03, detail), {
        at: [x, 0.6, z],
        colour: '#7a5540',
      });
  }
  // Somebody has sat there for a very long time.
  const sitter = make((own) =>
    bones(
      own,
      {
        hips: 0.55,
        hands: [
          [-0.2, 0.62, 0.3],
          [0.32, 0.7, 0.24],
        ],
        feet: [
          [-0.1, 0.05, 0.5],
          [0.12, 0.05, 0.48],
        ],
        knees: [
          [-0.12, 0.56, 0.42],
          [0.13, 0.56, 0.42],
        ],
        eyes: '#ffb347',
      },
      detail,
    ),
  );
  part.join(sitter, { at: [2, 0.12, -3.75], turn: [0, 0.15, 0] });
  // The organ: a case, two rows of keys, and pipes of brass.
  const organ = new Part();
  organ.add('wood', rounded([1.9, 1.15, 0.5], 0.04, detail), {
    at: [0, 0.57, 0],
    colour: '#5d3f2c',
  });
  organ.add('wood', rounded([1.6, 0.1, 0.42], 0.03, detail), {
    at: [0, 0.82, 0.4],
    colour: '#6b4a35',
  });
  if (detail < 2)
    for (let key = 0; key < 22; key++)
      organ.box(
        'gloss',
        [0.052, 0.03, 0.2],
        { at: [-0.63 + key * 0.06, 0.885, 0.48], colour: '#f6efdc' },
        9,
      );
  for (let pipe = 0; pipe < 11; pipe++) {
    const high = 1.35 + 0.16 * Math.abs(pipe - 5);
    organ.add('gold', new CylinderGeometry(0.066, 0.066, high, pick(detail, 12, 8, 5)), {
      at: [-0.8 + pipe * 0.16, 1.1 + high / 2, 0],
      colour: '#c9a050',
    });
    if (detail < 2)
      organ.box('matte', [0.07, 0.05, 0.03], {
        at: [-0.8 + pipe * 0.16, 1.32, 0.06],
        colour: LEAD,
      });
  }
  part.join(organ, { at: [-0.5, FLOOR, -9.15] });
  stainedGlass(part, [2.3, 1.5, -9.4], 0, detail);
  stainedGlass(part, [0.7, 1.6, -2.21], Math.PI, detail, 0.95);
  stainedGlass(part, [3.79, 1.4, -4.2], -Math.PI / 2, detail, 0.95);
  // Pointed ribs across the ceiling.
  for (const z of [-3.2, -5.6, -8])
    part.add(
      'matte',
      tube(
        [
          [-2.4, 0.1, z],
          [-2.36, 2.4, z],
          [-1.6, 3.6, z],
          [0.7, 4.34, z],
          [3, 3.6, z],
          [3.74, 2.4, z],
          [3.79, 0.1, z],
        ],
        0.1,
        detail,
      ),
      { colour: '#8b8c94' },
    );
  for (const [x, z] of [
    [3.3, -8.9],
    [-2.0, -2.8],
    [3.2, -2.7],
  ] as const) {
    part.add('metal', new CylinderGeometry(0.03, 0.2, 1.2, 8), { at: [x, 0.7, z], colour: LEAD });
    for (const dx of [-0.16, 0, 0.16])
      candle(part, [x + dx, 1.3, z], 0.2 + Math.abs(dx) * 0.4, detail);
    part.add('metal', rounded([0.46, 0.04, 0.12], 0.02, detail), {
      at: [x, 1.29, z],
      colour: LEAD,
    });
  }
}

function crypt(part: Part, detail: Detail): void {
  // A wall of shelves with skulls, a tomb, and a spider's web in the corner.
  for (const y of [0.85, 1.5, 2.15]) {
    part.box('matte', [3.4, 0.09, 0.42], { at: [6.3, y, -9.18], colour: '#6d6e75' });
    for (let index = 0; index < pick(detail, 6, 6, 2); index++)
      skull(
        part,
        [4.95 + index * 0.55, y + 0.05, -9.15],
        0.4,
        2,
        index % 3 ? '#e2d8bf' : '#cfc3a4',
        (index + Math.round(y * 3)) % 4 === 0 ? '#7dffb0' : undefined,
      );
    for (let index = 0; index < pick(detail, 2, 1, 0); index++)
      candle(part, [5.2 + index * 1.7, y + 0.05, -9.02], 0.16, detail);
  }
  part.add('matte', rounded([1.6, 0.75, 1.15], 0.05, detail), {
    at: [5.8, 0.47, -4.5],
    colour: '#84858d',
  });
  part.add('matte', rounded([1.75, 0.14, 1.28], 0.04, detail), {
    at: [5.8, 0.9, -4.5],
    turn: [0, 0.07, 0],
    colour: '#9a9ba3',
  });
  const sleeper = (z: number) => egg([5.8, 1.02, z], [0.62, 0.13, 0.17]);
  shape(
    part,
    'matte',
    blend(0.06, sleeper(-4.5), ball([5.12, 1.08, -4.5], 0.15)),
    [4.9, 0.9, -4.8],
    [6.6, 1.3, -4.2],
    0.07,
    detail,
    '#a4a5ad',
  );
  web(part, [9.36, 4.2, -9.36], 1.9, Math.PI * 0.75, detail);
  web(part, [9.36, 4.2, -3.25], 1.5, -Math.PI * 0.75, detail);
  // Coffins lean against the wall.
  for (const [z, open] of [
    [-7.4, true],
    [-6.2, false],
  ] as const) {
    const box = new Part();
    const outline = polygon([
      [-0.26, 0],
      [0.26, 0],
      [0.42, 1.35],
      [0.22, 1.95],
      [-0.22, 1.95],
      [-0.42, 1.35],
    ]);
    box.add('wood', cutout(outline, 0.32, detail), { colour: '#6b4126' });
    if (open) {
      box.add(
        'matte',
        cutout(
          polygon([
            [-0.2, 0.06],
            [0.2, 0.06],
            [0.35, 1.34],
            [0.17, 1.88],
            [-0.17, 1.88],
            [-0.35, 1.34],
          ]),
          0.02,
          detail,
        ),
        { at: [0, 0, 0.32], colour: '#17120e' },
      );
      const inner = make((own) =>
        bones(
          own,
          {
            hips: 0.82,
            hands: [
              [-0.1, 1.2, 0.16],
              [0.12, 1.16, 0.16],
            ],
            feet: [
              [-0.09, 0.08, 0.05],
              [0.09, 0.08, 0.05],
            ],
            eyes: '#ffb347',
          },
          detail,
        ),
      );
      box.join(inner, { at: [0, 0.02, 0.4] });
    } else if (detail < 2) {
      box.box('metal', [0.08, 0.9, 0.03], { at: [0, 1.1, 0.33], colour: '#c9a050' });
      box.box('metal', [0.36, 0.08, 0.03], { at: [0, 1.35, 0.331], colour: '#c9a050' });
    }
    part.join(box, { at: [9.36, FLOOR, z], turn: [0, -Math.PI / 2, 0] });
  }
}

/** The witch's hut: shelves of bottles, a cauldron over a fire and herbs that hang from a beam. */
function hut(part: Part, detail: Detail): void {
  shape(
    part,
    'metal',
    carve(
      0.03,
      egg([2.5, 0.72, 2.9], [0.56, 0.5, 0.56]),
      egg([2.5, 0.98, 2.9], [0.46, 0.42, 0.46]),
      (_x, y) => 1.02 - y,
    ),
    [1.8, 0.15, 2.2],
    [3.2, 1.2, 3.6],
    0.075,
    detail,
    '#2f3038',
  );
  part.add('metal', new TorusGeometry(0.47, 0.055, 6, pick(detail, 26, 14, 8)), {
    at: [2.5, 1.02, 2.9],
    turn: [Math.PI / 2, 0, 0],
    colour: '#3c3d46',
  });
  part.add('glow', new CylinderGeometry(0.45, 0.45, 0.03, pick(detail, 24, 14, 8)), {
    at: [2.5, 0.95, 2.9],
    colour: '#8dff4d',
  });
  for (let bubble = 0; bubble < pick(detail, 9, 5, 0); bubble++)
    part.add('glow', new SphereGeometry(0.05 + (bubble % 3) * 0.025, 9, 6), {
      at: [2.5 + Math.sin(bubble * 2.4) * 0.3, 0.98, 2.9 + Math.cos(bubble * 2.4) * 0.3],
      colour: '#c4ff8a',
    });
  for (let log = 0; log < 5; log++)
    bar(
      part,
      'wood',
      [2.5 + Math.sin(log * 1.26) * 0.6, 0.14, 2.9 + Math.cos(log * 1.26) * 0.6],
      [2.5, 0.3, 2.9],
      0.055,
      BARK,
      detail === 0 ? 1 : 2,
    );
  part.add('glow', new CylinderGeometry(0.02, 0.4, 0.2, 9, 1, true), {
    at: [2.5, 0.2, 2.9],
    colour: '#ff8a2c',
  });
  // Shelves against the wall by the front, with bottles that shine.
  const colours = ['#7df0d0', '#ff7ab0', '#ffd24a', '#8dff4d', '#b69bff', '#6cc4ff'];
  for (const [y, x0] of [
    [1.1, -2.1],
    [1.65, -2.1],
    [2.2, -2.1],
  ] as const) {
    part.box('wood', [2.6, 0.06, 0.32], { at: [x0 + 1.3, y, 3.62], colour: '#7a5540' });
    for (let index = 0; index < pick(detail, 8, 5, 2); index++) {
      const high = 0.16 + ((index * 0.618 + y) % 1) * 0.14;
      const x = x0 + 0.18 + index * pick(detail, 0.31, 0.5, 1.2);
      part.add(
        index % 3 === 2 ? 'matte' : 'glow',
        lathe(
          [
            [0, 0],
            [0.07, 0],
            [0.075, high * 0.6],
            [0.025, high * 0.8],
            [0.025, high],
          ],
          pick(detail, 10, 7, 4),
        ),
        {
          at: [x, y + 0.03, 3.6],
          colour:
            index % 3 === 2 ? '#e2d8bf' : (colours[(index + Math.round(y * 4)) % 6] as string),
        },
      );
    }
  }
  bar(part, 'wood', [-2.4, 3.1, 0.6], [3.8, 3.1, 0.6], 0.09, BARK, detail === 0 ? 1 : 2);
  for (let bunch = 0; bunch < pick(detail, 9, 6, 0); bunch++)
    part.add('leaf', new CylinderGeometry(0.02, 0.13, 0.42, 7, 1), {
      at: [-1.9 + bunch * 0.65, 2.78, 0.6],
      colour: bunch % 2 ? '#7a8f4a' : '#9a7a5a',
    });
  // A broom, a black cat on a barrel and a round table with a crystal ball.
  bar(part, 'wood', [-2.25, 0.2, -1.2], [-2.36, 1.9, -1.55], 0.025, '#b98a58', 1);
  part.add('cloth', new CylinderGeometry(0.05, 0.17, 0.5, 9), {
    at: [-2.24, 0.32, -1.18],
    colour: '#d9b45a',
  });
  part.add('wood', new CylinderGeometry(0.3, 0.3, 0.8, pick(detail, 16, 10, 6)), {
    at: [3.3, 0.5, -1.3],
    colour: '#7a5540',
  });
  shape(
    part,
    'matte',
    blend(
      0.05,
      egg([3.3, 1.12, -1.3], [0.14, 0.2, 0.19]),
      ball([3.3, 1.4, -1.17], 0.12),
      limb([3.24, 1.48, -1.17], [3.21, 1.58, -1.17], 0.04, 0.01),
      limb([3.36, 1.48, -1.17], [3.39, 1.58, -1.17], 0.04, 0.01),
      chain(
        [
          [3.3, 0.98, -1.45],
          [3.5, 1.05, -1.5],
          [3.52, 1.35, -1.5],
        ],
        0.035,
        0.025,
      ),
    ),
    [3, 0.88, -1.7],
    [3.7, 1.65, -0.95],
    0.045,
    detail,
    '#1c1b22',
  );
  if (detail < 2)
    for (const side of [-1, 1])
      part.add('glow', new SphereGeometry(0.022, 7, 5), {
        at: [3.3 + side * 0.045, 1.42, -1.06],
        colour: '#9dff5a',
      });
}

function lane(part: Part, detail: Detail): void {
  // A cage with somebody still in it, pumpkins on a wall, and a scarecrow by the way out.
  for (const [x, z, size, turn] of [
    [4.55, -2.3, 1.2, 0.5],
    [5.2, -1.7, 1.45, 0.7],
    [4.6, -1.2, 1.1, 0.9],
    [9, 2.2, 1.3, -1.2],
    [8.8, 2.9, 1.6, -1.8],
    [9.2, -2.4, 1.1, -0.6],
    [4.5, 3.4, 1.2, 1.9],
    [9.1, 1.2, 0.9, -1.4],
  ] as const)
    pumpkin(part, [x, FLOOR, z], size, turn, detail);
  twisted(part, [9.1, FLOOR, 0.2], 4, detail);
  twisted(part, [4.5, FLOOR, 2.4], 3.9, detail);
  gravestone(part, [9.1, FLOOR, -1.2], 1.1, 0.1, detail, 0, -1.4);
  for (let bat = 0; bat < pick(detail, 6, 4, 0); bat++) {
    // Bats asleep under the ceiling.
    const [x, z] = [5 + (bat % 3) * 0.55, 0.4 + Math.floor(bat / 3) * 0.7 + (bat % 2) * 0.3];
    part.add('matte', new SphereGeometry(0.09, 9, 7), {
      at: [x, 4.05, z],
      size: [0.9, 2.1, 0.8],
      colour: '#2b2630',
    });
    for (const side of [-1, 1])
      part.add('glow', new SphereGeometry(0.014, 5, 4), {
        at: [x + side * 0.03, 3.92, z + 0.065],
        colour: '#ff5a4a',
      });
  }
  eyes(part, [8.9, 1.9, -0.4], -1.3, '#ff7a4a');
  eyes(part, [4.4, 2.3, 0.9], 1.3, '#ffe14a');
}

function inside(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.48, 0.9, 3);
  const [from, to] = [
    [-9.6, -9.6],
    [9.6, 4],
  ] as [Flat, Flat];
  const paving = (x: number, y: number, z: number) => {
    const isPath = Math.min(...PATH.map(([a, b]) => toLine([x, z], a, b))) < 0.75;
    return isPath
      ? new Color('#8a8172').multiplyScalar(0.82 + 0.25 * bump(x * 5, y, z * 5))
      : earth(x, y, z);
  };
  ground(part, [from[0], from[1]], [-2.6, to[1]], FLOOR, paving, cell);
  ground(part, [4, -3], [to[0], to[1]], FLOOR, paving, cell);
  // Flagstones in the chapel and the crypt, boards in the hut.
  const slab = pick(detail, 0.66, 0.66, 3.3);
  for (const [x0, z0, x1, z1] of [
    [-2.5, -9.5, 3.9, -2.1],
    [4.1, -9.5, 9.5, -3.1],
  ] as const)
    for (let x = x0; x < x1 - 0.1; x += slab)
      for (let z = z0; z < z1 - 0.1; z += slab)
        part.box(
          'matte',
          [Math.min(slab, x1 - x) - 0.015, 0.06, Math.min(slab, z1 - z) - 0.015],
          {
            at: [x + Math.min(slab, x1 - x) / 2, FLOOR - 0.03, z + Math.min(slab, z1 - z) / 2],
            colour: (Math.round(x / slab) + Math.round(z / slab)) % 2 ? '#8d8992' : '#77747e',
            vary: 0.1,
          },
          0.7,
        );
  ground(part, [-2.6, -9.6], [9.6, -2], FLOOR - 0.03, '#2a2a30', 3);
  ground(
    part,
    [-2.6, -2],
    [4, 4],
    FLOOR,
    (x, _y, z) =>
      new Color(Math.floor(z / 0.3) % 2 ? '#7a5a40' : '#6b4d36').multiplyScalar(
        0.9 + 0.12 * bump(x, 0, z * 9),
      ),
    pick(detail, 0.3, 0.6, 3),
  );
  ground(
    part,
    from,
    to,
    (x, z) => HIGH - 0.1 - 0.05 * bump(x * 2, 0, z * 2),
    '#39415f',
    cell * 1.5,
    { isDown: true },
  );
  if (detail < 2)
    for (let star = 0; star < 60; star++) {
      const [x, z] = [-9.3 + ((star * 0.618) % 1) * 6.4, -9.3 + ((star * 0.7549) % 1) * 13];
      part.box(
        'glow',
        [0.05, 0.02, 0.05],
        {
          at: [star % 3 ? x : x + 13.8, HIGH - 0.17, star % 3 ? z : Math.max(-2.6, z)],
          turn: [0, 0.7, 0],
          colour: '#dfe6ff',
        },
        9,
      );
    }
  blocks(part, tallWalls(motion), {
    colour: (x, y, z) => stone(x, y, z).lerp(new Color(MOSS), Math.max(0, 0.6 - y * 0.35)),
    cell: pick(detail, 0.62, 0.95, 3),
    amount: 0.045,
    fine: 4.5,
  });
  // Courses of dressed stone stand out from the walls near each doorway.
  const frame = {
    top: 2.75,
    ceiling: HIGH,
    colour: '#94959c',
    fill: stone,
    material: 'matte' as const,
    amount: 0.02,
  };
  for (const x of WAYS) doorframe(part, [x, 4], true, 1.8, { ...frame, top: 2.7 });
  doorframe(part, [-7.5, -2], true, 1.4, frame);
  doorframe(part, [-2.6, 1.5], false, 1.4, { ...frame, material: 'wood', colour: BARK });
  doorframe(part, [-2.6, -5.9], false, 1.4, frame);
  doorframe(part, [4, -6.9], false, 1.4, frame);
  doorframe(part, [7.8, -3], true, 1.4, frame);
  wood(part, detail);
  graveyard(part, detail);
  chapel(part, detail);
  crypt(part, detail);
  hut(part, detail);
  lane(part, detail);
  return lightUp(part, LAMPS, AMBIENT);
}

/** Lines that the path of stones follows. */
const PATH: readonly (readonly [Flat, Flat])[] = [
  [
    [-6, 4],
    [-6, 2.4],
  ],
  [
    [-6, 2.4],
    [-7.5, 0.4],
  ],
  [
    [-7.5, 0.4],
    [-7.5, -4.6],
  ],
  [
    [-7.5, -4.6],
    [-5.6, -6],
  ],
  [
    [-5.6, -6],
    [-2.6, -5.9],
  ],
  [
    [-6, 2.4],
    [-2.6, 1.5],
  ],
  [
    [-7.4, -4.6],
    [-7.6, -8.3],
  ],
  [
    [7.8, -3],
    [7.6, -0.6],
  ],
  [
    [7.6, -0.6],
    [6.1, 1.6],
  ],
  [
    [6.1, 1.6],
    [6, 4],
  ],
  [
    [7.6, -0.6],
    [5, 0.4],
  ],
];
const toLine = ([x, z]: Flat, a: Flat, b: Flat): number => {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const share = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a[0] - dx * share, z - a[1] - dz * share);
};

/** The hollow tree. People go in through its open mouth, under two shining eyes. */
function hollowTree(part: Part, [x, z]: Flat, detail: Detail): void {
  const boughs: readonly (readonly [readonly Point[], number, number])[] = [
    [
      [
        [x - 0.9, 5, z],
        [x - 2.0, 6.3, z + 0.3],
        [x - 2.4, 7.8, z - 0.2],
        [x - 3.6, 8.7, z],
      ],
      0.62,
      0.14,
    ],
    [
      [
        [x + 0.9, 5, z],
        [x + 1.7, 6.6, z - 0.3],
        [x + 1.5, 8.2, z],
        [x + 2.6, 9.6, z + 0.2],
      ],
      0.6,
      0.13,
    ],
    [
      [
        [x, 5.2, z - 0.2],
        [x - 0.2, 7.4, z - 0.4],
        [x + 0.4, 9.2, z - 0.2],
        [x - 0.2, 10.9, z],
      ],
      0.62,
      0.12,
    ],
    [
      [
        [x + 1.7, 6.6, z - 0.2],
        [x + 3.0, 7.3, z + 0.3],
        [x + 3.7, 8.4, z],
      ],
      0.3,
      0.08,
    ],
    [
      [
        [x - 2.2, 7.0, z],
        [x - 3.5, 7.2, z + 0.4],
        [x - 4.0, 7.9, z + 0.3],
      ],
      0.28,
      0.08,
    ],
  ];
  const trunk = blend(
    0.35,
    egg([x, 2.4, z - 0.3], [2.1, 3.6, 1.0]),
    limb([x - 1.75, 0, z + 0.35], [x - 1.35, 2.6, z], 0.62, 0.55),
    limb([x + 1.75, 0, z + 0.35], [x + 1.35, 2.6, z], 0.62, 0.55),
    limb([x - 1.2, 4.55, z + 0.5], [x - 0.2, 4.25, z + 0.62], 0.28, 0.2),
    limb([x + 1.2, 4.55, z + 0.5], [x + 0.2, 4.25, z + 0.62], 0.28, 0.2),
    limb([x, 4.0, z + 0.6], [x, 3.3, z + 0.92], 0.18, 0.27),
    limb([x - 2.0, 0.1, z + 0.4], [x - 2.9, -0.05, z + 1.2], 0.42, 0.16),
    limb([x + 2.0, 0.1, z + 0.4], [x + 2.9, -0.05, z + 1.2], 0.42, 0.16),
    ...boughs.map(([points, thick, thin]) => chain(points, thick, thin, 0.2)),
  );
  const mouth = blend(0.2, egg([x, 1.5, z], [0.98, 1.5, 3]), (px, py, pz) =>
    Math.max(Math.abs(px - x) - 0.92, py - 1.4, Math.abs(pz - z) - 3),
  );
  const form = carve(
    0.08,
    trunk,
    mouth,
    egg([x - 0.72, 3.85, z + 0.85], [0.42, 0.3, 0.45]),
    egg([x + 0.72, 3.85, z + 0.85], [0.42, 0.3, 0.45]),
  );
  const grain = (px: number, py: number, pz: number) =>
    form(px, py, pz) +
    0.05 * Math.sin((px - x) * 8 + 1.6 * bump(px, py * 0.8, pz)) +
    0.03 * bump(px * 5, py * 1.4, pz * 5);
  shape(
    part,
    'wood',
    grain,
    [x - 4.4, -0.2, FRONT - 0.4],
    [x + 4.2, 11.3, z + 2],
    0.22,
    detail,
    (px, py, pz) =>
      `#${new Color(BARK)
        .lerp(
          new Color('#7d6450'),
          Math.min(
            1,
            Math.max(0, 0.4 + 0.6 * Math.sin((px - x) * 8 + 1.6 * bump(px, py * 0.8, pz))),
          ),
        )
        .lerp(new Color(MOSS), Math.max(0, 0.45 - py * 0.35))
        .getHexString()}`,
  );
  for (const side of [-1, 1]) {
    part.add('glow', new SphereGeometry(0.27, pick(detail, 18, 10, 6), pick(detail, 12, 7, 5)), {
      at: [x + side * 0.72, 3.83, z + 0.5],
      colour: '#ffc23c',
    });
    if (detail < 2)
      part.add('matte', new SphereGeometry(0.1, 10, 7), {
        at: [x + side * 0.7, 3.82, z + 0.72],
        size: [0.6, 1.5, 0.5],
        colour: '#17120e',
      });
  }
  // Teeth of broken wood round the mouth.
  if (detail < 2)
    for (const dx of [-0.6, -0.3, 0, 0.3, 0.6])
      part.add('wood', new CylinderGeometry(0.1, 0.01, 0.36 - Math.abs(dx) * 0.2, 6), {
        at: [x + dx, 2.82 - Math.abs(dx) * 0.35, z + 0.62],
        colour: '#a58a6c',
      });
  // A few last leaves.
  for (const [points] of boughs) {
    const [tx, ty, tz] = points.at(-1) as Point;
    for (let leaf = 0; leaf < pick(detail, 10, 5, 0); leaf++)
      part.add('leaf', new SphereGeometry(0.12, 5, 3), {
        at: [
          tx + Math.sin(leaf * 2.4) * 0.45,
          ty + Math.cos(leaf * 1.7) * 0.4,
          tz + Math.sin(leaf * 1.3) * 0.4,
        ],
        size: [1, 0.35, 0.7],
        turn: [leaf, leaf * 2, 0],
        colour: ['#b0632c', '#c98a34', '#8f4a2c'][leaf % 3] as string,
      });
  }
}

/** The ruined chapel. People come out through its door, under a rose window. */
function ruin(part: Part, [x, z]: Flat, detail: Detail): void {
  const wall = (px: number, py: number, wide: number, high: number, deep = 0.8) =>
    part.box(
      'matte',
      [wide, high, deep],
      {
        at: [x + px, py + high / 2, z],
        colour: (a, b, c) => stone(a * 1.6, b * 1.6, c),
        vary: 0.04,
      },
      0.5,
    );
  wall(-1.85, 0, 1.7, 5.6);
  wall(1.85, 0, 1.7, 5.6);
  wall(0, 2.8, 2.0, 2.8);
  // The gable has crumbled on one side.
  const steps: readonly Flat[] = [
    [-2.3, 0.9],
    [-1.7, 1.7],
    [-1.1, 2.5],
    [-0.5, 3.3],
    [0.1, 3.7],
    [0.7, 2.9],
    [1.3, 1.7],
    [1.9, 0.6],
  ];
  for (const [px, high] of steps) wall(px, 5.6, 0.6, high);
  for (const side of [-1, 1]) {
    // Buttresses with sloping tops.
    part.box(
      'matte',
      [0.7, 4.4, 1.5],
      { at: [x + side * 2.6, 2.2, z + 0.2], colour: '#85868e' },
      0.8,
    );
    part.box('matte', [0.8, 0.12, 1.75], {
      at: [x + side * 2.6, 4.5, z + 0.25],
      turn: [0.5, 0, 0],
      colour: '#6d6e75',
    });
    // Little spires.
    part.add('matte', new CylinderGeometry(0.01, 0.34, 1.5, 4), {
      at: [x + side * 2.6, 6.2, z - 0.1],
      turn: [0, Math.PI / 4, 0],
      colour: '#6d6e75',
    });
    part.box('matte', [0.5, 1, 0.5], { at: [x + side * 2.6, 5, z - 0.1], colour: '#94959c' });
  }
  // The rose window, all petals of coloured light.
  const [cy, cz] = [6.0, z + 0.42];
  part.add('matte', new CylinderGeometry(1.2, 1.2, 0.14, pick(detail, 40, 22, 12)), {
    at: [x, cy, cz],
    turn: [Math.PI / 2, 0, 0],
    colour: LEAD,
  });
  part.add('matte', new TorusGeometry(1.2, 0.13, pick(detail, 7, 5, 3), pick(detail, 40, 22, 12)), {
    at: [x, cy, cz + 0.05],
    colour: '#a4a5ad',
  });
  const petals = 10;
  for (let petal = 0; petal < petals; petal++) {
    const angle = (petal / petals) * Math.PI * 2;
    part.add('glow', new SphereGeometry(1, pick(detail, 12, 8, 5), pick(detail, 6, 4, 3)), {
      at: [x + Math.sin(angle) * 0.72, cy + Math.cos(angle) * 0.72, cz + 0.08],
      size: [0.17, 0.33, 0.05],
      turn: [0, 0, -angle],
      colour: ['#c43d5a', '#3f7fe0', '#e8a93c', '#3fae7a', '#8b5ad6'][petal % 5] as string,
    });
  }
  part.add('glow', new CylinderGeometry(0.25, 0.25, 0.06, pick(detail, 20, 12, 7)), {
    at: [x, cy, cz + 0.08],
    turn: [Math.PI / 2, 0, 0],
    colour: '#ffe9a8',
  });
  // A pointed arch round the door.
  for (const side of [-1, 1])
    part.add(
      'matte',
      tube(
        [
          [x + side * 1.1, 0, z + 0.42],
          [x + side * 1.1, 2.1, z + 0.42],
          [x + side * 0.85, 2.75, z + 0.42],
          [x, 3.4, z + 0.42],
        ],
        0.15,
        detail,
      ),
      { colour: '#a4a5ad' },
    );
  part.box('matte', [2.0, 0.62, 0.1], { at: [x, 2.9, z + 0.38], colour: LEAD });
  skull(part, [x, 2.62, z + 0.42], 0.5, detail, '#d6cfdc', '#7dffb0');
  // Ivy climbs one side.
  for (let leaf = 0; leaf < pick(detail, 70, 30, 6); leaf++) {
    const up = (leaf * 0.618) % 1;
    part.add('leaf', new SphereGeometry(0.15, 6, 4), {
      at: [x + 1.35 + 1.0 * ((leaf * 0.7549) % 1) * (1 - up * 0.4), 0.2 + up * 5.2, z + 0.42],
      size: [1, 1, 0.35],
      turn: [0, 0, leaf],
      colour: leaf % 3 ? '#4c6b3f' : '#5f8048',
    });
  }
}

function outside(detail: Detail): Part {
  const part = new Part();
  darkness(part, [-9.7, 0.015, -9.7], [9.7, 4.7, FRONT - 0.05]);
  shell(part, {
    from: [-9.85, -9.85],
    to: [9.85, FRONT],
    high: 4.6,
    doors: WAYS.map((at) => ({ at, width: 1.8, top: 2.7 })),
    colour: (x, y, z) => stone(x, y, z).lerp(new Color(MOSS), Math.max(0, 0.75 - y * 0.3)),
    cell: pick(detail, 0.55, 1.1, 2.6),
    bulge: 0.22,
    fine: 2.2,
  });
  // Turf on top, which rolls between the trees and graves.
  const top = (x: number, z: number) => {
    const edge = Math.min(10.15 - Math.abs(x), z + 10.15, FRONT + 0.35 - z);
    return edge < 0.05
      ? 4.2
      : 4.65 + 0.9 * Math.min(1, edge / 4) + 0.25 * bump(x * 0.9, 0, z * 0.9);
  };
  ground(
    part,
    [-10.15, -10.15],
    [10.15, FRONT + 0.35],
    top,
    mottled('#5f7a48', '#4a6340', 0.9),
    pick(detail, 0.62, 1.3, 2.9),
  );
  hollowTree(part, [-6, 5.0], detail);
  ruin(part, [6, 4.75], detail);
  // The nave behind the front of the chapel, with half of its roof.
  part.box('matte', [5.2, 2, 6], { at: [6, 5.5, 1.4], colour: '#7d7e86' }, 1.2);
  roof(
    part,
    {
      from: [3.1, -1.8],
      to: [8.9, 4.3],
      eave: 6.4,
      ridge: 8.6,
      along: 'z',
      rows: pick(detail, 9, 6, 2),
      tile: pick(detail, 0.42, 0.7, 2),
      colour: SLATE,
    },
    detail,
  );
  for (const side of [-1, 1])
    for (const z of [-0.6, 1.4])
      windowOn(
        part,
        [6 + side * 2.61, 5.1, z],
        [0.7, 1.1],
        { frame: '#94959c', arched: true, glass: '#8b5ad6', material: 'glow', panes: [2, 2] },
        detail,
        (side * Math.PI) / 2,
      );
  for (const [x, z, high] of [
    [-8, -7.6, 5.2],
    [-1, -4, 5.6],
    [2.5, -8, 4.8],
    [8, -6, 5.4],
    [-8.2, -1.6, 4.4],
    [0.6, 1.6, 3.6],
  ] as const)
    twisted(part, [x, top(x, z), z], high, detail, '#544239');
  for (const [x, z, kind, lean] of [
    [-4, -1.5, 0, 0.1],
    [-3, -7.5, 1, -0.08],
    [-5.6, -4.8, 2, 0.12],
    [0.8, -1.4, 1, 0.07],
    [3.8, -4.4, 0, -0.1],
    [5.4, -8, 2, 0.09],
    [-0.4, 2.9, 0, -0.08],
    [1.8, 3.1, 1, 0.08],
    [-1.8, 3.0, 2, 0.1],
    [8.6, -3, 0, 0.1],
    [-6.4, -8.6, 0, -0.1],
  ] as const)
    gravestone(part, [x, top(x, z) - 0.05, z], 1.35, lean, detail, kind, lean * 3);
  for (const [x, z, size] of [
    [0.2, 3.7, 1.5],
    [-1.0, 3.8, 1.1],
    [2.6, 3.7, 1.2],
  ] as const)
    pumpkin(part, [x, top(x, z) - 0.03, z], size, 0, detail);
  // The name on a board of old planks between the tree and the chapel.
  for (const [row, y] of [2.15, 2.62, 3.09].entries())
    part.add('wood', rounded([5.3 - row * 0.12, 0.43, 0.12], 0.03, detail), {
      at: [0 + (row % 2) * 0.08, y, FRONT + 0.42],
      turn: [0, 0, 0.012 * (row - 1)],
      colour: row % 2 ? '#7a5d45' : '#6b5040',
    });
  for (const x of [-2.3, 2.3])
    bar(
      part,
      'wood',
      [x, 0, FRONT + 0.34],
      [x, 3.6, FRONT + 0.34],
      0.1,
      BARK,
      detail === 0 ? 1 : 2,
    );
  lettering(
    part,
    'HAUNTED',
    { at: [0, 2.95, FRONT + 0.52], height: 0.52, colour: '#b9ffcf', material: 'glow' },
    detail,
  );
  lettering(
    part,
    'WALK',
    { at: [0, 2.3, FRONT + 0.52], height: 0.48, colour: '#b9ffcf', material: 'glow' },
    detail,
  );
  forecourt(part, HALF, FRONT, WAYS, mottled('#5f7a48', '#6d6a55', 1.2), '#7a6a58', detail);
  for (const [x, z, kind, lean] of [
    [-2.9, 7.6, 0, 0.1],
    [-1.2, 6.6, 1, -0.07],
    [0.6, 7.8, 2, 0.1],
    [2.4, 6.7, 0, -0.1],
    [-9.2, 8, 1, 0.08],
    [9.2, 8.2, 0, -0.08],
  ] as const)
    gravestone(part, [x, 0.08, z], 1.2, lean, detail, kind, lean * 3);
  for (const [x, z, size, turn] of [
    [-4.4, 7.4, 1.5, 0.3],
    [-7.6, 7.2, 1.3, -0.2],
    [4.3, 6.9, 1.4, 0.2],
    [7.7, 7.3, 1.2, -0.3],
    [0.2, 9.1, 1.7, 0],
  ] as const)
    pumpkin(part, [x, 0.08, z], size, turn, detail);
  // Lanterns on crooked posts.
  for (const [x, lean] of [
    [-8.6, 0.1],
    [-3.3, -0.12],
    [3.3, 0.1],
    [8.6, -0.08],
  ] as const) {
    bar(part, 'wood', [x, 0, 9], [x + lean * 2.4, 2.5, 9], 0.07, BARK, detail === 0 ? 1 : 2);
    bar(part, 'wood', [x + lean * 2.4, 2.4, 9], [x + lean * 2.4 + 0.4, 2.5, 9], 0.04, BARK, 2);
    part.add('bulb', rounded([0.2, 0.28, 0.2], 0.04, detail), {
      at: [x + lean * 2.4 + 0.36, 2.2, 9],
      colour: '#ffc05a',
    });
    part.add('metal', new CylinderGeometry(0.02, 0.18, 0.12, 6), {
      at: [x + lean * 2.4 + 0.36, 2.4, 9],
      colour: LEAD,
    });
  }
  palings(
    part,
    frontRuns(HALF[0], HALF[1], WAYS, 0.95).concat([
      [
        [HALF[0], HALF[1]],
        [HALF[0], FRONT + 0.6],
      ],
      [
        [-HALF[0], HALF[1]],
        [-HALF[0], FRONT + 0.6],
      ],
    ]),
    { colour: LEAD, tip: '#8b8c94', high: 1.1 },
    detail,
  );
  WAYS.forEach((x, index) => archway(part, [x, 0, HALF[1]], index === 0, detail));
  return part;
}

function bat(part: Part, detail: Detail): void {
  part.add('matte', new SphereGeometry(0.09, 10, 7), { size: [0.8, 0.8, 1.4], colour: '#3a3344' });
  for (const side of [-1, 1]) {
    for (const flip of [false, true])
      part.add(
        'matte',
        sheet(
          pick(detail, 9, 6, 3),
          2,
          (u, v): Point => [
            side * (0.05 + u * 0.5),
            0.14 * Math.sin(u * 2.6) + (flip ? -0.004 : 0.004),
            -0.12 + v * (0.26 - 0.09 * Math.abs(Math.sin(u * 9.4))) + u * 0.06,
          ],
          flip === side > 0,
        ),
        { colour: '#4a4056' },
      );
    part.add('glow', new SphereGeometry(0.017, 6, 4), {
      at: [side * 0.035, 0.03, -0.12],
      colour: '#ff5a4a',
    });
    part.add('matte', new CylinderGeometry(0, 0.025, 0.08, 5), {
      at: [side * 0.045, 0.09, -0.08],
      colour: '#3a3344',
    });
  }
}

function build(detail: Detail): Parts {
  const moving = [
    'inside-bat',
    'inside-ghost',
    'inside-coffin-lid',
    'inside-organist',
    'inside-witch',
    'inside-ladle',
    'inside-spider',
    'inside-chandelier',
    'inside-owl',
    'inside-wisp',
    'inside-skeleton',
    'inside-hand',
  ];
  if (detail === 2)
    return {
      static: outside(detail),
      inside: speck(),
      ...Object.fromEntries(moving.map((name) => [name, speck()])),
    };
  return {
    static: outside(detail),
    inside: inside(detail),
    // A bat is made away from the middle of its circle.
    'inside-bat': make((part) =>
      part.join(
        make((own) => bat(own, detail)),
        { at: [1.1, 0, 0], turn: [0, 0, 0.25] },
      ),
    ),
    'inside-ghost': make((part) => ghost(part, '#d6fff0', detail)),
    'inside-coffin-lid': lit([-4.7, 1, -8.4], (part) => {
      part.add('wood', rounded([1.72, 0.08, 0.9], 0.03, detail), {
        at: [0, 0.07, 0.43],
        colour: '#7a4b2c',
      });
      part.box('metal', [0.9, 0.03, 0.08], { at: [0, 0.12, 0.43], colour: '#c9a050' });
      part.box('metal', [0.08, 0.03, 0.4], { at: [-0.25, 0.121, 0.43], colour: '#c9a050' });
    }),
    'inside-organist': lit([-0.5, 0.1, -8.5], (part) => {
      bones(
        part,
        {
          hips: 0.62,
          hands: [
            [-0.3, 0.92, 0.42],
            [0.3, 0.94, 0.42],
          ],
          feet: [
            [-0.12, 0.03, 0.42],
            [0.12, 0.03, 0.42],
          ],
          knees: [
            [-0.13, 0.62, 0.38],
            [0.13, 0.62, 0.38],
          ],
          eyes: '#c98bff',
        },
        detail,
      );
      part.add('wood', rounded([0.8, 0.08, 0.36], 0.03, detail), {
        at: [0, 0.55, 0],
        colour: '#7a5540',
      });
      for (const x of [-0.32, 0.32])
        part.box('wood', [0.07, 0.52, 0.3], { at: [x, 0.26, 0], colour: '#5d3f2c' });
      part.add('cloth', new CylinderGeometry(0.16, 0.16, 0.24, 14), {
        at: [0, 1.62, 0.02],
        colour: '#24242c',
      });
      part.add('cloth', new CylinderGeometry(0.25, 0.25, 0.02, 16), {
        at: [0, 1.5, 0.02],
        colour: '#24242c',
      });
    }),
    'inside-witch': lit([2.5, 0.1, 3.3], (part) =>
      character(
        part,
        {
          skin: '#8fae6a',
          coat: '#4a3560',
          trim: '#c98a34',
          legs: '#2a2630',
          boots: '#1c1b22',
          hair: '#b9b4c4',
          hat: 'cone',
          hatColour: '#2f2440',
          skirt: true,
        },
        [
          [-0.34, 1.25, 0.36],
          [0.2, 1.3, 0.38],
        ],
        detail,
        'cloth',
      ),
    ),
    'inside-ladle': lit([2.5, 1, 2.9], (part) =>
      bar(part, 'wood', [0.24, -0.15, 0], [0.1, 0.75, 0], 0.025, '#b98a58', 1),
    ),
    'inside-spider': lit([9, 2.5, -6.6], (part) => {
      part.add('matte', new SphereGeometry(0.24, 16, 11), {
        at: [0, 0, 0.1],
        size: [1, 0.85, 1.15],
        colour: (x, y) => (y > 0.08 && Math.abs(x) < 0.08 ? '#c43d5a' : '#2a2530'),
      });
      part.add('matte', new SphereGeometry(0.14, 12, 9), {
        at: [0, -0.02, -0.24],
        colour: '#3a3344',
      });
      for (const side of [-1, 1]) {
        for (let leg = 0; leg < 4; leg++) {
          const z = -0.3 + leg * 0.13;
          part.add(
            'matte',
            tube(
              [
                [side * 0.1, 0, z],
                [side * 0.36, 0.26, z + (leg - 1.5) * 0.14],
                [side * 0.58, -0.2, z + (leg - 1.5) * 0.24],
              ],
              0.02,
              detail,
            ),
            { colour: '#2a2530' },
          );
        }
        for (const y of [0.0, 0.055])
          part.add('glow', new SphereGeometry(0.02, 6, 5), {
            at: [side * 0.045, y, -0.365],
            colour: '#9dff5a',
          });
      }
      bar(part, 'matte', [0, 0.2, 0.05], [0, 2.4, 0.05], 0.006, '#d6dbe6', 2);
    }),
    'inside-chandelier': lit([0.7, 3.4, -5.6], (part) => {
      bar(part, 'metal', [0, 0, 0], [0, -0.75, 0], 0.02, LEAD, 2);
      part.add('metal', new TorusGeometry(0.62, 0.035, 6, 26), {
        at: [0, -0.9, 0],
        turn: [Math.PI / 2, 0, 0],
        colour: LEAD,
      });
      for (let arm = 0; arm < 8; arm++) {
        const angle = (arm / 8) * Math.PI * 2;
        bar(
          part,
          'metal',
          [0, -0.7, 0],
          [Math.sin(angle) * 0.62, -0.9, Math.cos(angle) * 0.62],
          0.012,
          LEAD,
          2,
        );
        candle(part, [Math.sin(angle) * 0.62, -0.88, Math.cos(angle) * 0.62], 0.17, detail);
      }
    }),
    'inside-owl': lit([-4, 1.62, -1], (part) => {
      shape(
        part,
        'matte',
        blend(
          0.06,
          egg([0, 0.22, 0], [0.19, 0.25, 0.17]),
          egg([0, 0.5, 0.02], [0.18, 0.15, 0.15]),
          limb([-0.12, 0.6, 0.02], [-0.16, 0.7, 0], 0.05, 0.01),
          limb([0.12, 0.6, 0.02], [0.16, 0.7, 0], 0.05, 0.01),
        ),
        [-0.3, -0.08, -0.25],
        [0.3, 0.75, 0.25],
        0.042,
        detail,
        (x, y, z) => (z > 0.1 && y < 0.36 && Math.abs(x) < 0.12 ? '#d8c4a0' : '#8a6a4c'),
      );
      for (const side of [-1, 1]) {
        part.add('glow', new CylinderGeometry(0.066, 0.066, 0.03, 14), {
          at: [side * 0.08, 0.52, 0.16],
          turn: [Math.PI / 2, 0, side * 0.25],
          colour: '#ffd24a',
        });
        part.add('matte', new SphereGeometry(0.03, 8, 6), {
          at: [side * 0.08, 0.52, 0.175],
          colour: '#17120e',
        });
      }
      part.add('gloss', new CylinderGeometry(0, 0.03, 0.08, 6), {
        at: [0, 0.46, 0.19],
        turn: [2.4, 0, 0],
        colour: '#e8a93c',
      });
    }),
    'inside-wisp': make((part) => {
      for (const [x, y, z, r] of [
        [0.7, 0, 0, 0.07],
        [0.6, 0.12, 0.18, 0.045],
        [0.46, 0.02, 0.33, 0.03],
        [-0.5, 0.3, -0.3, 0.05],
      ] as const)
        part.add('glow', new SphereGeometry(r, 10, 7), { at: [x, y, z], colour: '#a8ffd0' });
    }),
    'inside-skeleton': lit([8.8, 1.2, -8.8], (part) =>
      bones(
        part,
        {
          hips: 0.08,
          hands: [
            [-0.36, 0.3, 0.4],
            [0.42, 0.95, 0.2],
          ],
          feet: [
            [-0.12, -0.55, 0.55],
            [0.12, -0.55, 0.55],
          ],
          knees: [
            [-0.13, 0.08, 0.5],
            [0.13, 0.08, 0.5],
          ],
          eyes: '#7dffb0',
        },
        detail,
      ),
    ),
    'inside-hand': lit([-4.9, 1, -4.2], (part) => {
      bar(part, 'matte', [0, -0.3, 0], [0, 0.22, 0], 0.045, '#8fae8a', 1);
      part.add('matte', rounded([0.16, 0.18, 0.07], 0.03, detail), {
        at: [0, 0.28, 0],
        colour: '#8fae8a',
      });
      for (let finger = 0; finger < 4; finger++)
        part.add(
          'matte',
          tube(
            [
              [-0.06 + finger * 0.04, 0.35, 0],
              [-0.075 + finger * 0.05, 0.46, 0.02],
              [-0.08 + finger * 0.054, 0.52, 0.08],
            ],
            0.017,
            detail,
          ),
          { colour: '#8fae8a' },
        );
      bar(part, 'matte', [0.07, 0.26, 0.01], [0.15, 0.34, 0.05], 0.018, '#8fae8a', 1);
    }),
  };
}

export default { build, shading: 0.55 } satisfies ModelSource;
