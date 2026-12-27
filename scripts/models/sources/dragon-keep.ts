import { Brush, HALF, TAU, circle, curved, outline, upTo } from '../kit/brush.ts';
import type { Flat, Point } from '../kit/brush.ts';
import {
  armour,
  banner,
  battlements,
  blocks,
  courses,
  lancet,
  roundTower,
  torch,
} from '../kit/castle.ts';
import type { Stone } from '../kit/castle.ts';
import {
  insideBrush,
  litActors,
  nameBoard,
  outerWalls,
  planOf,
  rooms,
  station,
} from '../kit/dark.ts';
import {
  dragonHead,
  dragonJaw,
  dragonWing,
  flame,
  serpent,
  spottedEgg,
  treasure,
} from '../kit/dragon.ts';
import type { Hide } from '../kit/dragon.ts';
import { PAINT, barrel, flag } from '../kit/fairground.ts';
import { arm, figure, standing } from '../kit/folk.ts';
import type { Look } from '../kit/folk.ts';
import { pick } from '../kit/part.ts';
import type { Detail, ModelSource, Part, Parts } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';
import { definitionFor, gable, lightUp, roof } from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { faceted } from '../kit/scenery.ts';
import { blend, egg, limb, mirrored } from '../kit/sculpt.ts';

const ride = definitionFor('dragon-keep', 'dark-ride');
const plan = planOf(ride);

const STONE: Stone = { shades: ['#9d968c', '#938c83', '#a79f94'], trim: '#c9c1b3' };
const HALL: Stone = { shades: ['#8e8791', '#837c88', '#99929c'], trim: '#b9b1a8' };
const RED: Hide = {
  scales: '#c8372c',
  dark: '#99231f',
  belly: '#f0b659',
  horn: '#f3e3bd',
  eye: '#ffe25a',
};
const GREEN: Hide = {
  scales: '#4f9a52',
  dark: '#37763f',
  belly: '#d6cf7c',
  horn: '#f1e6c0',
  eye: '#ffd23f',
};
const OAK = '#7a4f2e';
const ROOF = '#3d5a86';

const LAMPS: readonly Lamp[] = [
  { at: [7.2, 3.2, 3.6], colour: '#ffb466', reach: 4.2, power: 1.2 },
  { at: [7.2, 3.2, 0.4], colour: '#ffb466', reach: 4, power: 1.1 },
  { at: [7.4, 2.4, -3.4], colour: '#ff9a5a', reach: 4, power: 1.3 },
  { at: [7.4, 3, -8.6], colour: '#ffb466', reach: 3.6, power: 0.9 },
  { at: [4.6, 3, -4.6], colour: '#ffc877', reach: 4, power: 1.1 },
  { at: [4.6, 3, 0.4], colour: '#ffb466', reach: 4, power: 1 },
  { at: [0, 4.4, -1.6], colour: '#ffcf8a', reach: 5, power: 1.3 },
  { at: [0, 1.6, -2.6], colour: '#ffcf5a', reach: 4, power: 0.9 },
  { at: [0, 4, -7], colour: '#ff9a7a', reach: 5, power: 1 },
  { at: [0, 3, 4], colour: '#ffb466', reach: 4.6, power: 1 },
  { at: [-4.8, 3, -2.4], colour: '#ffc877', reach: 4.6, power: 1.3 },
  { at: [-5.6, 1, 0.8], colour: '#ff7a3a', reach: 3, power: 1.2 },
  { at: [-7, 3, -8.6], colour: '#ffb466', reach: 3.6, power: 0.9 },
  { at: [-7.6, 1.6, -5.4], colour: '#ff6a2a', reach: 3.8, power: 1.5 },
  { at: [-7.4, 3.2, 1.2], colour: '#ffc48a', reach: 4.6, power: 1.3 },
  { at: [-10, 3.4, -3], colour: '#c0a8ff', reach: 4, power: 0.5 },
];
const AMBIENT = '#8d8596';

const KING: Look = {
  skin: '#f0c6a0',
  coat: '#8f2436',
  trim: '#f6f0e0',
  legs: '#5a3a6a',
  hat: 'crown',
  hatColour: '#c22f3f',
  hair: '#d9d3c8',
  beard: '#e8e2d8',
};
const QUEEN: Look = {
  skin: '#c98f66',
  coat: '#3f5fa8',
  trim: '#f2cf6a',
  hat: 'crown',
  hatColour: '#3f5fa8',
  hair: '#3a2418',
  skirt: true,
};
const JESTER: Look = {
  skin: '#f3cfae',
  coat: '#e0b02c',
  trim: '#7a3fa0',
  legs: '#7a3fa0',
  boots: '#c9382e',
  hat: 'point',
  hatColour: '#7a3fa0',
  hair: '#c9702e',
};
const SMITH: Look = {
  skin: '#8a5a3c',
  coat: '#5a5148',
  trim: '#8a5a3c',
  legs: '#3f3a44',
  hair: '#241812',
  beard: '#241812',
  hat: 'cap',
  hatColour: '#8f3a2a',
};
const THIEF: Look = {
  skin: '#f0c6a0',
  coat: '#4f7a3c',
  trim: '#2f4a28',
  legs: '#6b5a3a',
  hair: '#8a4a22',
  hat: 'point',
  hatColour: '#3f6a30',
};
const SQUIRE: Look = {
  skin: '#e8b88c',
  coat: '#3f7fb8',
  trim: '#f2e6c8',
  legs: '#8a8f9a',
  hair: '#5a3a1c',
  hat: 'helm',
  hatColour: '#c9382e',
};

/** The great red dragon that has made its nest round the keep. */
function keepDragon(brush: Brush, foot: number, radius: number, top: number): void {
  const { detail } = brush;
  const out = radius + 0.55;
  const turns = 1.35;
  const coil = upTo(15).map((step): Point => {
    const share = step / 14;
    const angle = Math.PI - (1 - share) * turns * TAU;
    return [Math.sin(angle) * out, foot + 1.15 + (top - foot - 0.7) * share, Math.cos(angle) * out];
  });
  // The tail hangs down over the front wall, and the neck reaches over the top of the tower.
  const start = coil[0] as Point;
  const tail: Point[] = [
    [-7.6, foot + 1.5, 5.2],
    [-6.6, foot + 0.9, 4.0],
    [-5, foot + 0.95, 2.4],
    [-3.6, foot + 0.9, start[2] + 0.4],
  ];
  const path: Point[] = [
    ...tail,
    ...coil.slice(1),
    [0, top + 1.7, -out * 0.72],
    [0, top + 2.4, -0.7],
    [0, top + 2.35, 0.9],
    [0, top + 1.95, 1.9],
  ];
  serpent(
    brush,
    path,
    (along) =>
      along < 0.72
        ? 0.07 + 0.72 * Math.sin((along / 0.72) * HALF) ** 1.1
        : 0.79 - ((along - 0.72) / 0.28) ** 0.8 * 0.33,
    RED,
    { spines: 46, rows: 110, sides: 16, spine: 0.42 },
  );
  // A spade on the end of the tail.
  brush.cut(
    'gloss',
    outline([
      [0, -0.1],
      [0.42, 0.25],
      [0.2, 0.3],
      [0, 0.85],
      [-0.2, 0.3],
      [-0.42, 0.25],
    ]),
    0.1,
    [-7.55, foot + 1.45, 5.22],
    RED.dark,
    [0.3, -0.5, 0.35],
  );
  const face = brush.fresh();
  dragonHead(face, RED, { cell: 0.07 });
  const jaw = brush.fresh();
  dragonJaw(jaw, RED);
  face.part.join(jaw.part, { at: [0, -0.08, 0.3], turn: [0.5, 0, 0] });
  brush.part.join(face.part, { at: [0, top + 1.85, 2.0], turn: [0.32, 0, 0], size: 1.75 });
  for (const side of [-1, 1]) {
    const wing = brush.fresh();
    dragonWing(wing, RED);
    brush.part.join(wing.part, {
      at: [side * 0.45, top + 0.9, -out + 0.1],
      turn: [side * -0.12, side > 0 ? 0.16 : Math.PI - 0.16, side > 0 ? 0.22 : 0.22],
      size: 1.75,
    });
    // Its front claws hold on to the edge of the tower.
    brush.hose(
      'gloss',
      [
        [side * 0.5, top + 1.9, -0.6],
        [side * 1.25, top + 1.75, 0.5],
        [side * 1.15, top + 1.0, radius * 0.88],
      ],
      0.22,
      RED.scales,
    );
    for (const claw of [-1, 0, 1]) {
      brush.ball(
        'gloss',
        [side * 1.15 + claw * 0.17, top + 0.92, radius * 1.02],
        [0.1, 0.12, 0.24],
        RED.scales,
      );
      brush.part.add('gloss', new Brush(detail).spike(0.07, 0.34), {
        at: [side * 1.15 + claw * 0.17, top + 0.78, radius * 1.02 + 0.22],
        turn: [Math.PI - 0.35, 0, 0],
        colour: RED.horn,
      });
    }
  }
}

function outside(detail: Detail): Part {
  const brush = new Brush(detail);
  const { part } = brush;
  const { side, front, back, doors, half } = plan;
  station(
    part,
    ride,
    plan,
    { ground: '#9a9386', boards: '#8a6238', palings: { colour: '#3b3a42', tip: '#c9a23c' } },
    detail,
  );
  const paint = courses(STONE);
  outerWalls(part, plan, { high: 5.7, colour: (x, y, z) => paint(x, y, z) }, detail);
  part.box('matte', [side * 2, 0.16, front - back], {
    at: [0, 5.62, (front + back) / 2],
    colour: '#7d766d',
  });
  const isDoor = (x: number, y: number) =>
    y < 3.5 && doors.some((door) => Math.abs(x - door) < 1.5);
  const isBoard = (x: number, y: number) => Math.abs(x) < 5.4 && y > 3.3 && y < 5.1;
  blocks(brush, [-side, front], [side, front], [0.4, 5.2], 90, STONE, (along, y) => {
    const x = along - side;
    return !isDoor(x, y) && !isBoard(x, y);
  });
  blocks(brush, [side, front], [side, back], [0.4, 5.2], 34, STONE);
  blocks(brush, [-side, back], [-side, front], [0.4, 5.2], 34, STONE);
  blocks(brush, [side, back], [-side, back], [0.4, 5.2], 44, STONE);
  battlements(brush, [-side - 0.1, front], [side + 0.1, front], 5.65, STONE);
  battlements(brush, [-side - 0.1, back], [side + 0.1, back], 5.65, STONE);
  battlements(brush, [side, front], [side, back], 5.65, STONE);
  battlements(brush, [-side, front], [-side, back], 5.65, STONE);
  // Little towers stand out from the corners, each on a stone foot.
  for (const [index, [x, z]] of (
    [
      [-side + 0.2, front - 0.3],
      [side - 0.2, front - 0.3],
      [side - 0.2, back + 0.3],
      [-side + 0.2, back + 0.3],
    ] as const
  ).entries()) {
    const high = index < 2 ? 3.9 : 3.1;
    brush.turned(
      'matte',
      [x, 3.3, z],
      [
        [0, 0],
        [0.3, 0.2],
        [0.55, 0.6],
        [0.95, 1.1],
      ],
      STONE.trim,
    );
    const roof = { colour: ROOF, peak: 2.5 };
    roundTower(brush, [x, 4.35, z], [0.92, high], STONE, roof);
    flag(part, [x, 4.35 + high + 2.6, z], 1.2, '#c9382e', detail);
    for (const turn of [0, HALF, Math.PI, -HALF]) {
      lancet(
        brush,
        [x + Math.sin(turn) * 0.9, 6.5, z + Math.cos(turn) * 0.9],
        [0.32, 0.9],
        STONE,
        turn,
      );
    }
  }
  // The keep, with the dragon round it.
  const [foot, top] = [5.6, 11.2];
  roundTower(brush, [0, foot, 0], [2.1, top - foot], STONE);
  part.box('matte', [3.6, 0.1, 3.6], { at: [0, top + 0.18, 0], colour: '#7d766d' });
  keepDragon(brush, foot, 2.1, top);
  // Two halls with slate roofs stand on each side of it.
  for (const [x, z, wide, deep] of [
    [6.2, -2.3, 5, 10.6],
    [-6.2, -4.6, 5, 6.4],
  ] as const) {
    for (const [dx, dz, w, d] of [
      [wide / 2 - 0.4, 0, 0.16, deep - 0.8],
      [-wide / 2 + 0.4, 0, 0.16, deep - 0.8],
      [0, deep / 2 - 0.4, wide - 0.8, 0.16],
      [0, -deep / 2 + 0.4, wide - 0.8, 0.16],
    ] as const) {
      part.box('matte', [w, 1.3, d], {
        at: [x + dx, foot + 0.65, z + dz],
        colour: STONE.shades[0],
      });
    }
    for (const end of [-1, 1]) {
      const at: Point = [x, foot + 1.25, z + end * (deep / 2 - 0.42) - (end < 0 ? 0 : 0.06)];
      gable(part, at, wide - 0.7, 2.1, 'matte', STONE.shades[2], end > 0 ? 0 : Math.PI);
      lancet(
        brush,
        [x, foot + 1.3, z + end * (deep / 2 - 0.36)],
        [0.5, 1.2],
        STONE,
        end > 0 ? 0 : Math.PI,
      );
    }
    roof(
      part,
      {
        from: [x - wide / 2, z - deep / 2],
        to: [x + wide / 2, z + deep / 2],
        eave: foot + 1.15,
        ridge: foot + 3.55,
        along: 'z',
        rows: 5,
        tile: 0.8,
        colour: ROOF,
      },
      detail,
    );
  }

  // Doorways: a round arch of blocks, a raised gate with spikes, and a torch on each side.
  for (const x of doors) {
    const stones = 11;
    for (const stone of upTo(stones)) {
      const angle = ((stone + 0.5) / stones - 0.5) * Math.PI;
      brush.box(
        'matte',
        [x + Math.sin(angle) * 1.32, 2.55 + Math.cos(angle) * 0.95, front + 0.12],
        [0.52, 0.42, 0.42],
        stone % 2 ? STONE.trim : STONE.shades[1],
        [0, 0, -angle],
      );
    }
    for (const end of [-1, 1]) {
      for (const row of upTo(5)) {
        brush.box(
          'matte',
          [x + end * 1.33, 0.32 + row * 0.5, front + 0.12],
          [row % 2 ? 0.42 : 0.56, 0.47, 0.4],
          row % 2 ? STONE.trim : STONE.shades[1],
        );
      }
      torch(brush, [x + end * 1.95, 2.3, front + 0.05], 0, 1.25);
    }
    for (const spike of upTo(5)) {
      const at = x - 0.8 + spike * 0.4;
      brush.box('metal', [at, 2.98, front + 0.16], [0.09, 0.6, 0.07], '#33323a');
      brush.part.add('metal', new Brush(detail).spike(0.075, 0.22), {
        at: [at, 2.6, front + 0.16],
        turn: [Math.PI, 0, 0],
        colour: '#33323a',
      });
    }
    brush.box('metal', [x, 2.92, front + 0.16], [1.9, 0.09, 0.09], '#33323a');
  }
  nameBoard(brush, [0, 4.25, front + 0.22], 'DRAGON KEEP', 0.95, {
    board: '#5a2622',
    letters: '#ffd97a',
  });
  for (const [index, x] of [-6.3, -3.4, 3.4, 6.3].entries()) {
    const cloth = index % 3 === 0 ? '#c9382e' : '#2f5a9a';
    if (Math.abs(x) > 5) banner(brush, [x, 4.9, front + 0.1], [1.05, 3], [cloth, '#f2c14a']);
    else lancet(brush, [x, 0.95, front + 0.04], [0.62, 1.7], STONE);
  }
  for (const x of [-1.15, 1.15]) lancet(brush, [x, 0.95, front + 0.04], [0.62, 1.7], STONE);
  for (const z of [-7, -3.8, -0.6, 2.4]) {
    for (const face of [-1, 1]) {
      lancet(brush, [face * (side + 0.04), 2, z], [0.62, 1.9], STONE, face * HALF);
    }
  }
  for (const x of [-7.5, -3.75, 0, 3.75, 7.5]) {
    lancet(brush, [x, 2, back - 0.04], [0.62, 1.9], STONE, Math.PI);
  }
  // Ivy climbs the plain sides.
  for (const index of upTo(pick(detail, 90, 45, 10))) {
    const [u, v] = [(index * 0.618) % 1, ((index * 0.367) % 1) ** 1.6];
    const face = index % 2 ? 1 : -1;
    const corner = (index % 4 < 2 ? 1 : -1) * (6.6 - 1.5 * u * (1.2 - v));
    part.add('leaf', faceted(clump([1, 1, 1], 6, 4, 0.2)), {
      at: [face * (side + 0.05), 0.2 + v * 4.4, (front + back) / 2 + corner],
      size: [0.14, 0.32 * (1.1 - v * 0.5), 0.34 * (1.1 - v * 0.5)],
      colour: ['#4f7d38', '#3f6a30', '#648f42'][index % 3] as string,
    });
  }
  // Beside the station: a heap of stolen gold, a broken shield, barrels and a rack of spears.
  treasure(brush, [half[0] - 1.7, 0.05, half[1] - 1.6], [0.95, 0.5, 0.75], 60);
  spottedEgg(brush, [half[0] - 2.9, 0.06, half[1] - 1.3], 0.72, '#e0c79a', '#a85a3a');
  for (const [x, z] of [
    [-half[0] + 1.3, half[1] - 1.4],
    [-half[0] + 2.2, half[1] - 1.2],
    [-half[0] + 1.7, half[1] - 2.2],
  ] as const) {
    barrel(part, [x, 0.08, z], 0.95, detail);
  }
  return part;
}

/** A cart for four, made of thick planks and iron, with a dragon's head on the front. */
function cart(detail: Detail): Part {
  const brush = new Brush(detail);
  brush.box('wood', [0, 0.27, 0], [1.3, 0.12, 2.1], '#5b3a22');
  for (const side of [-1, 1]) {
    for (const row of upTo(3)) {
      brush.box(
        'wood',
        [side * (0.64 + row * 0.015), 0.38 + row * 0.14, 0.02],
        [0.07, 0.13, 2.06 - row * 0.03],
        row % 2 ? '#8a5c34' : '#7a4f2c',
        undefined,
        0.06,
      );
    }
    for (const z of [-0.92, 0, 0.92]) {
      brush.box('metal', [side * 0.695, 0.52, z], [0.035, 0.44, 0.12], '#4a4852');
      for (const y of [0.38, 0.66]) brush.bead('gold', [side * 0.715, y, z], 0.03, PAINT.brass);
    }
    brush.box('gold', [side * 0.675, 0.75, 0.02], [0.1, 0.045, 2.04], PAINT.brass);
    for (const z of [-0.68, 0.68]) {
      brush.can('wood', [side * 0.6, 0.2, z], [0.2, 0.2, 0.09], '#5b3a22', [0, 0, HALF]);
      brush.hoop('metal', [side * 0.6, 0.2, z], [0.2, 0.03], '#4a4852', [0, HALF, 0]);
    }
    const crest = curved(
      [
        [-0.17, 0.2],
        [0, 0.23],
        [0.17, 0.2],
        [0.16, -0.04],
        [0, -0.24],
        [-0.16, -0.04],
      ],
      3,
    );
    for (const z of [-0.46, 0.46]) {
      const turn: Point = [0, side * HALF, 0];
      brush.cut('gold', crest, 0.02, [side * 0.7, 0.53, z], PAINT.gold, turn, 0.92);
      brush.cut(
        'gloss',
        crest,
        0.03,
        [side * 0.705, 0.53, z],
        z > 0 ? '#2f5a9a' : '#c9382e',
        turn,
        0.8,
      );
    }
  }
  for (const [z, high] of [
    [-1.03, 0.6],
    [1.03, 0.98],
  ] as const) {
    brush.box('wood', [0, 0.32 + high / 2, z], [1.34, high, 0.08], '#7a4f2c');
    brush.box('gold', [0, 0.33 + high, z], [1.42, 0.05, 0.12], PAINT.brass);
  }
  for (const z of [-0.42, 0.42]) {
    brush.box('cloth', [0, 0.54, z + 0.02], [1.16, 0.18, 0.44], '#a3282c');
    brush.box('cloth', [0, 0.86, z + 0.29], [1.1, 0.5, 0.1], '#a3282c', [0.1, 0, 0]);
    brush.box('gold', [0, 1.12, z + 0.32], [1.12, 0.05, 0.12], PAINT.brass);
  }
  brush.rod('metal', [-0.6, 0.86, -0.72], [0.6, 0.86, -0.72], 0.025, PAINT.steel);
  brush.rod('metal', [-0.6, 0.95, 0.12], [0.6, 0.95, 0.12], 0.022, PAINT.steel);
  const figurehead = brush.fresh();
  dragonHead(figurehead, GREEN, { cell: 0.11 });
  brush.part.join(figurehead.part, { at: [0, 0.76, -0.98], turn: [0, Math.PI, 0], size: 0.34 });
  return brush.part;
}

function table(brush: Brush, at: Point, long: number): void {
  const own = brush.fresh();
  own.box('wood', [0, 0.72, 0], [0.85, 0.09, long], '#8a5c34');
  for (const z of [-long / 2 + 0.3, long / 2 - 0.3]) {
    own.box('wood', [0, 0.36, z], [0.6, 0.7, 0.12], '#6b4426');
  }
  own.box('cloth', [0, 0.77, 0], [0.5, 0.012, long + 0.1], '#a3282c');
  const plate = (z: number, x: number) =>
    own.can('gold', [x, 0.79, z], [0.15, 0.11, 0.025], PAINT.gold, undefined, 12);
  // A pie, a ham, a tower of fruit, cheese and bread.
  plate(-0.9, 0);
  own.can('matte', [0, 0.84, -0.9], [0.19, 0.15, 0.09], '#d9a55a', undefined, 14);
  own.dome('matte', [0, 0.88, -0.9], [0.18, 0.07, 0.18], '#e8bd74');
  plate(-0.1, 0.05);
  own.ball('gloss', [0.05, 0.89, -0.1], [0.12, 0.11, 0.18], '#b5623a');
  own.rod('matte', [0.05, 0.9, 0.05], [0.05, 0.95, 0.2], 0.03, '#f6ecd6');
  plate(0.65, 0);
  for (const fruit of upTo(9)) {
    const angle = fruit * 2.4;
    const out = 0.1 * (1 - fruit / 10);
    own.bead(
      'gloss',
      [Math.sin(angle) * out, 0.84 + fruit * 0.026, 0.65 + Math.cos(angle) * out],
      0.055,
      ['#c9382e', '#7fae3c', '#e89a2c'][fruit % 3] as string,
    );
  }
  own.cut(
    'gloss',
    outline([
      [0, 0],
      [0.3, 0.1],
      [0.3, -0.1],
    ]),
    0.13,
    [-0.1, 0.78, 1.1],
    '#f2c94a',
    [-HALF, 0, 0.4],
  );
  for (const z of [-0.5, 0.3, 1.35]) {
    own.can('matte', [0.28, 0.83, z], [0.03, 0.03, 0.14], '#f4ecd8');
    own.cone('glow', [0.28, 0.95, z], [0.025, 0.09], '#ffc85a');
  }
  brush.put(own, at);
}

function inside(detail: Detail): Part {
  const brush = insideBrush(detail);
  const { part } = brush;
  const paint = courses(HALL);
  const flags = (x: number, _y: number, z: number) =>
    HALL.shades[Math.abs(Math.floor(x / 1.1) * 3 + Math.floor(z / 1.1) * 5) % 3] as string;
  rooms(
    part,
    ride,
    {
      floor: { material: 'matte', colour: flags },
      ceiling: { material: 'matte', colour: '#5f5560' },
      walls: { material: 'matte', colour: (x, y, z) => paint(x, y, z) },
      bed: '#5a4a40',
    },
    detail,
  );
  const runs: readonly [Flat, Flat, number][] = [
    [[8.6, 4.85], [6.4, 4.85], 8],
    [[6.5, 5], [6.5, -6.4], 30],
    [[6.3, -6.4], [6.3, 5], 26],
    [[-6.3, 5], [-6.3, -6.4], 26],
    [[-6.5, -6.4], [-6.5, 5], 30],
    [[6.4, 4.86], [-6.4, 4.86], 30],
    [[-11.2, -9.82], [11.2, -9.82], 46],
    [[11.22, 4.8], [11.22, -9.8], 30],
    [[-11.22, -9.8], [-11.22, 4.8], 30],
  ];
  for (const [from, to, count] of runs) blocks(brush, from, to, [0.3, 5], count, HALL);
  // Oak beams cross the ceiling.
  for (const z of [-8.6, -5.6, -2.6, 0.4, 3.4]) {
    brush.box('wood', [0, 5.24, z], [22.4, 0.26, 0.3], '#5b3d28');
  }
  for (const x of [-6.4, 6.4]) {
    brush.box('matte', [x, 2.7, -6.45], [0.42, 5.4, 0.42], HALL.trim);
    brush.box('matte', [x, 0.25, -6.45], [0.62, 0.5, 0.62], HALL.shades[1]);
  }
  for (const [x, y, z, turn] of [
    [6.52, 2.5, 3.6, HALF],
    [6.52, 2.5, -0.55, HALF],
    [6.52, 2.5, -1.5, HALF],
    [6.52, 2.5, -5.9, HALF],
    [6.28, 2.5, -5.4, -HALF],
    [6.28, 2.5, 1, -HALF],
    [-6.28, 2.5, -4.3, HALF],
    [-6.28, 2.5, 1.9, HALF],
    [-6.52, 2.5, 3.9, -HALF],
    [-6.52, 2.5, -1.2, -HALF],
    [-3, 2.5, 4.84, Math.PI],
    [3, 2.5, 4.84, Math.PI],
    [2.6, 2.5, -9.8, 0],
    [-2.6, 2.5, -9.8, 0],
    [8, 2.5, -9.8, 0],
    [-8, 2.5, -9.8, 0],
  ] as const) {
    torch(brush, [x, y, z], turn, 1.15);
  }

  // The guard room: shields and crossed swords on the wall, and a rack of spears.
  for (const [z, colour] of [
    [2.7, '#c9382e'],
    [1.55, '#2f5a9a'],
    [0.4, '#3f8a4a'],
  ] as const) {
    const shield = curved(
      [
        [-0.42, 0.45],
        [0, 0.52],
        [0.42, 0.45],
        [0.4, -0.05],
        [0, -0.6],
        [-0.4, -0.05],
      ],
      3,
    );
    brush.cut('gold', shield, 0.05, [6.5, 3.55, z], PAINT.gold, [0, HALF, 0], 1.12);
    brush.cut('gloss', shield, 0.08, [6.5, 3.55, z], colour, [0, HALF, 0]);
    for (const lean of [-1, 1]) {
      brush.box('metal', [6.6, 3.55, z], [0.03, 1.5, 0.07], '#c3cad4', [lean * 0.8, 0, 0]);
      brush.box('gold', [6.62, 3.12, z - lean * 0.45], [0.05, 0.05, 0.26], PAINT.gold, [
        lean * 0.8,
        0,
        0,
      ]);
    }
  }
  banner(brush, [7.5, 4.6, 4.75], [1.1, 2.9], ['#c9382e', '#f2c14a'], Math.PI);
  brush.box('wood', [7.2, 0.9, 4.3], [1.3, 0.08, 0.16], OAK);
  for (const spear of upTo(5)) {
    const x = 6.7 + spear * 0.25;
    brush.rod('wood', [x, 0.02, 4.05], [x, 2.3, 4.45], 0.028, '#8a6238');
    brush.cone('metal', [x, 2.44, 4.475], [0.06, 0.3], '#c3cad4', [0.17, 0, 0]);
  }

  // The hatchery: nests of straw on warm rocks, under heat that rises through a grate.
  for (const [x, z] of [
    [7.5, -2.1],
    [7.9, -3.4],
    [7.4, -4.8],
  ] as const) {
    for (const straw of upTo(pick(detail, 34, 16, 0))) {
      const angle = straw * 2.4;
      const out = 0.42 + (straw % 4) * 0.05;
      brush.twig(
        'matte',
        [
          [x + Math.sin(angle) * out, 0.06 + (straw % 5) * 0.05, z + Math.cos(angle) * out],
          [
            x + Math.sin(angle + 0.9) * out,
            0.1 + (straw % 4) * 0.06,
            z + Math.cos(angle + 0.9) * out,
          ],
        ],
        0.024,
        straw % 2 ? '#d9b25a' : '#b98f3e',
      );
    }
    // The bottom half of an egg that has broken open.
    brush.turned(
      'gloss',
      [x, 0.05, z],
      [
        [0, 0],
        [0.2, 0.04],
        [0.34, 0.2],
        [0.36, 0.4],
        [0.35, 0.56],
        [0.3, 0.4],
        [0.2, 0.15],
        [0, 0.1],
      ],
      (px, py, pz) =>
        Math.sin(px * 13) * Math.sin(py * 15) * Math.cos(pz * 11) > 0.25 ? '#4f9a7a' : '#d9e6c4',
    );
  }
  spottedEgg(brush, [6.95, 0.04, -2.9], 0.8, '#ecd9b0', '#b5623a');
  spottedEgg(brush, [7, 0.04, -4.0], 0.66, '#d4def0', '#5a6ab0');
  spottedEgg(brush, [8.1, 0.04, -5.4], 0.6, '#ecd9b0', '#b5623a');
  for (const [index, z] of [-1.5, -2.6, -3.7, -4.9, -5.8].entries()) {
    part.add(
      'matte',
      faceted(clump([1, 0.8, 1], pick(detail, 9, 6, 4), pick(detail, 6, 4, 3), 0.2)),
      {
        at: [6.75, 0.25, z],
        size: [0.4, 0.5 + (index % 2) * 0.3, 0.6],
        colour: '#6b5a5f',
        vary: 0.1,
      },
    );
    brush.bead('glow', [6.98, 0.12, z + 0.45], 0.09, '#ff7a2c');
  }

  // The hoard, and shelves of stolen things opposite.
  treasure(brush, [0, 0, -5], [2.35, 0.95, 3.6], 330);
  treasure(brush, [0.9, 0, -8.5], [1.5, 0.7, 0.8], 60);
  treasure(brush, [-1.3, 0, -1.4], [0.8, 0.45, 0.8], 50);
  serpent(
    brush,
    [
      [0.35, 0.95, -8.0],
      [0, 1.05, -7.0],
      [-0.25, 1.15, -6.0],
      [-0.1, 1.2, -5.1],
      [0, 1.35, -4.35],
    ],
    (along) => 0.42 + 0.5 * Math.sin(along * 2.5) - along * 0.12,
    RED,
    { spines: 9, rows: 26, sides: 18, spine: 0.4 },
  );
  for (const side of [-1, 1]) {
    // Folded legs, with claws in the gold.
    for (const z of [-4.4, -6.7]) {
      brush.ball('gloss', [side * 0.86, 0.95, z], [0.36, 0.55, 0.62], RED.scales, [0.3, 0, 0]);
      brush.hose(
        'gloss',
        [
          [side * 0.95, 0.75, z - 0.1],
          [side * 1.15, 0.6, z + 0.35],
          [side * 1.1, 0.72, z + 0.85],
        ],
        0.17,
        RED.scales,
      );
      for (const claw of [-1, 0, 1]) {
        brush.part.add('gloss', new Brush(detail).spike(0.05, 0.26), {
          at: [side * 1.1 + claw * 0.12, 0.7, z + 1.05],
          turn: [HALF + 0.4, 0, 0],
          colour: RED.horn,
        });
      }
    }
  }
  for (const [z, y] of [
    [-5.2, 0.95],
    [-5.2, 1.85],
    [-2.6, 0.95],
    [-2.6, 1.85],
  ] as const) {
    brush.box('wood', [6.0, y, z], [0.5, 0.07, 2], OAK);
    for (const index of upTo(4)) {
      const at: Point = [5.95, y + 0.04, z - 0.72 + index * 0.48];
      if (index % 2) {
        brush.turned(
          'gold',
          at,
          [
            [0.11, 0],
            [0.03, 0.06],
            [0.03, 0.2],
            [0.12, 0.28],
            [0.14, 0.46],
            [0.1, 0.45],
            [0, 0.3],
          ],
          PAINT.gold,
        );
      } else {
        brush.can('gold', [at[0], at[1] + 0.07, at[2]], [0.16, 0.14, 0.12], '#e6b53c');
        for (const point of circle(6, 0.15, at[1] + 0.17)) {
          brush.part.add('gold', new Brush(detail).spike(0.035, 0.12), {
            at: [at[0] + point[0], point[1], at[2] + point[2]],
            colour: '#e6b53c',
          });
        }
      }
    }
  }
  brush.box('wood', [6.05, 1.3, -3.9], [0.44, 2.6, 0.08], OAK);

  // The feast.
  table(brush, [-5.05, 0, -2.4], 3.1);
  for (const [z, colour] of [
    [-1.7, '#8f2436'],
    [-3.1, '#3f5fa8'],
  ] as const) {
    brush.box('wood', [-5.95, 0.62, z], [0.6, 0.12, 0.7], OAK);
    brush.box('wood', [-6.2, 1.25, z], [0.12, 1.5, 0.72], OAK);
    brush.box('cloth', [-6.13, 1.25, z], [0.06, 1.1, 0.54], colour);
    for (const side of [-1, 1]) {
      brush.ball('gold', [-6.2, 2.05, z + side * 0.32], 0.08, PAINT.gold);
      brush.box('wood', [-5.95, 0.3, z + side * 0.3], [0.5, 0.6, 0.08], OAK);
    }
  }
  banner(brush, [-6.2, 4.7, -2.4], [1.5, 2.2], ['#5a2f7a', '#f2c14a'], HALF);
  // The spit turns over a fire.
  for (const z of [-0.35, 1.55]) {
    for (const lean of [-1, 1]) {
      brush.rod('metal', [-5.6 + lean * 0.3, 0, z], [-5.6, 0.86, z], 0.03, '#3a3640');
    }
  }
  for (const log of upTo(5)) {
    brush.can('wood', [-5.6, 0.1, 0.6], [0.07, 0.07, 0.8], '#4a3222', [HALF, 0, log * 1.26], 7);
  }
  for (const [dx, dz, high] of [
    [0, 0, 0.44],
    [0.16, 0.2, 0.32],
    [-0.15, -0.18, 0.34],
    [0.08, -0.26, 0.26],
  ] as const) {
    brush.cone('glow', [-5.6 + dx, 0.12 + high / 2, 0.6 + dz], [0.12, high], '#ff8a2c');
  }

  // The forge: a brick hearth with a hood, bellows, an anvil, and swords waiting to be finished.
  brush.box('matte', [-7.1, 0.45, -5.75], [1.1, 0.9, 0.9], '#8a4a3a');
  brush.box('glow', [-7.1, 0.92, -5.75], [0.8, 0.06, 0.6], '#ff7a2c');
  for (const coal of upTo(14)) {
    brush.bead(
      coal % 3 ? 'matte' : 'glow',
      [-7.1 + Math.sin(coal * 2.4) * 0.3, 0.96, -5.75 + Math.cos(coal * 2.4) * 0.2],
      0.075,
      coal % 3 ? '#3a2a2a' : '#ffb03a',
    );
  }
  brush.can('metal', [-7.1, 2.25, -5.75], [0.3, 0.85, 0.9], '#4a4852', [0, Math.PI / 4, 0], 4);
  brush.can('metal', [-7.1, 3.95, -5.75], [0.28, 0.28, 2.7], '#4a4852');
  brush.can('wood', [-7.3, 0.25, -3.75], [0.24, 0.28, 0.5], '#6b4426');
  brush.box('metal', [-7.3, 0.6, -3.75], [0.24, 0.16, 0.36], '#3f3e48');
  brush.box('metal', [-7.3, 0.72, -3.75], [0.28, 0.12, 0.66], '#565562');
  brush.cone('metal', [-7.3, 0.72, -3.3], [0.09, 0.34], '#565562', [HALF, 0, 0]);
  brush.box('glow', [-7.3, 0.8, -3.75], [0.09, 0.03, 0.7], '#ff9a3a', [0, 0.5, 0]);
  barrel(part, [-8, 0, -5.9], 0.75, detail);
  for (const sword of upTo(5)) {
    const z = -4.9 + sword * 0.5;
    brush.box('metal', [-6.6, 2.7, z], [0.03, 1, 0.08], '#c3cad4');
    brush.box('gold', [-6.6, 3.2, z], [0.06, 0.05, 0.28], PAINT.gold);
    brush.rod('wood', [-6.6, 3.2, z], [-6.6, 3.42, z], 0.03, '#4a2f1c');
  }
  brush.box('wood', [-6.56, 3.5, -3.9], [0.08, 0.1, 2.5], OAK);

  // Where the smallest dragon plays: hay, toys, a chewed chair and scorched walls.
  for (const [x, y, z] of [
    [-6.95, 0.3, 4.3],
    [-7.9, 0.3, 4.4],
    [-7.4, 0.86, 4.35],
  ] as const) {
    brush.box('matte', [x, y, z], [0.9, 0.55, 0.6], '#d6ae58', [0, x, 0], 0.08);
    for (const end of [-0.25, 0.25]) {
      brush.box('matte', [x + end, y, z], [0.03, 0.57, 0.62], '#8a6238', [0, x, 0]);
    }
  }
  brush.ball('gloss', [-8.1, 0.2, 1.9], 0.2, (px) =>
    Math.sin(px * 24) > 0 ? '#c9382e' : '#f2e6c8',
  );
  standing(brush, [-6.95, 0.05, -0.9], -1.1, 0.5, { ...SQUIRE, hat: 'crown' });
  banner(brush, [-6.6, 4.7, 1.2], [1.5, 2.3], ['#3f8a4a', '#f2c14a'], -HALF);
  // On the long back wall, tapestries, and in front of it two sleeping cats.
  for (const [x, cloth] of [
    [5.2, '#2f5a9a'],
    [0, '#8f2436'],
    [-5.2, '#3f8a4a'],
  ] as const) {
    banner(brush, [x, 4.7, -9.7], [1.9, 2.9], [cloth, '#f2c14a']);
  }
  return lightUp(part, LAMPS, AMBIENT);
}

/** A baby dragon, about 0.75 m tall, that faces +Z. */
function whelp(brush: Brush, hide: Hide): void {
  brush.form(
    'gloss',
    blend(
      0.07,
      egg([0, 0.3, 0], [0.2, 0.24, 0.2]),
      egg([0, 0.66, 0.1], [0.17, 0.16, 0.18]),
      egg([0, 0.61, 0.28], [0.1, 0.08, 0.11]),
      limb([0, 0.2, -0.12], [0, 0.08, -0.5], 0.11, 0.03),
      mirrored(limb([0.13, 0.16, 0.05], [0.15, 0.04, 0.15], 0.08, 0.06)),
      mirrored(limb([0.17, 0.38, 0.08], [0.24, 0.32, 0.24], 0.05, 0.04)),
    ),
    [-0.36, -0.04, -0.6],
    [0.36, 0.88, 0.46],
    0.05,
    (x, y, z) => (z > 0.06 && y < 0.5 && Math.abs(x) < 0.12 ? hide.belly : hide.scales),
  );
  for (const side of [-1, 1]) {
    brush.ball('glow', [side * 0.09, 0.71, 0.24], [0.045, 0.055, 0.035], '#fff6c0');
    brush.bead('gloss', [side * 0.092, 0.71, 0.272], 0.025, '#16100c');
    brush.part.add('gloss', new Brush(brush.detail).spike(0.03, 0.14), {
      at: [side * 0.08, 0.86, 0.02],
      turn: [-0.4, 0, side * -0.2],
      colour: hide.horn,
    });
    const wing = outline([
      [0, 0],
      [0.3, 0.22],
      [0.27, 0.06],
      [0.2, 0.02],
      [0.12, -0.08],
    ]);
    brush.cut('cloth', wing, 0.02, [side * 0.12, 0.42, -0.14], hide.belly, [
      0,
      side > 0 ? 0.4 : Math.PI - 0.4,
      0.2,
    ]);
  }
  for (const spine of upTo(5)) {
    brush.part.add('gloss', new Brush(brush.detail).spike(0.03, 0.09), {
      at: [0, 0.58 - spine * 0.1, -0.1 - spine * 0.065],
      turn: [-0.9, 0, 0],
      colour: hide.horn,
    });
  }
}

function build(detail: Detail): Parts {
  const brush = new Brush(detail);
  const make = (paint: (own: Brush) => void) => brush.make(paint);
  const leaf = (side: 1 | -1) =>
    make((own) => {
      for (const plank of upTo(4)) {
        own.box(
          'wood',
          [side * (0.13 + plank * 0.24), 1.32, 0],
          [0.225, 2.55, 0.09],
          plank % 2 ? '#6b4426' : OAK,
          undefined,
          0.05,
        );
      }
      for (const y of [0.45, 1.35, 2.2]) {
        own.box('metal', [side * 0.485, y, 0], [0.93, 0.11, 0.13], '#33323a');
        for (const stud of upTo(4)) {
          for (const face of [-1, 1]) {
            own.bead('metal', [side * (0.13 + stud * 0.24), y, face * 0.07], 0.03, '#77757f');
          }
        }
      }
      own.hoop('metal', [side * 0.8, 1.02, 0.09], [0.11, 0.02], '#33323a');
    });
  const wing = (side: 1 | -1) =>
    make((own) => {
      const spread = own.fresh();
      dragonWing(spread, RED);
      own.part.join(spread.part, {
        turn: [0.35, side > 0 ? 0 : Math.PI, 0],
        size: 0.72,
      });
    });
  return {
    static: outside(detail),
    inside: inside(detail),
    car: cart(detail),
    'door-left': leaf(1),
    'door-right': leaf(-1),
    ...litActors(
      ride,
      {
        armour: make((own) => armour(own, '#c9382e')),
        halberd: [
          make((own) => {
            own.rod('wood', [0, -0.9, 0], [0, 1.5, 0], 0.028, '#8a6238');
            own.part.add('metal', new Brush(detail).spike(0.05, 0.4), {
              at: [0, 1.68, 0],
              colour: '#d3d9e2',
            });
            const blade = outline([
              [0.02, -0.12],
              [0.3, -0.26],
              [0.36, 0],
              [0.3, 0.24],
              [0.02, 0.1],
            ]);
            own.cut('metal', blade, 0.025, [0, 1.3, -0.012], '#d3d9e2');
            own.box('metal', [-0.1, 1.3, 0], [0.2, 0.05, 0.025], '#d3d9e2');
          }),
          [7.6, 1, 1.6],
        ],
        mouse: make((own) => {
          own.ball('matte', [0, 0.07, 0], [0.06, 0.065, 0.1], '#9a8f92');
          own.ball('matte', [0, 0.09, 0.1], [0.04, 0.04, 0.06], '#9a8f92');
          for (const side of [-1, 1]) {
            own.bead('matte', [side * 0.035, 0.14, 0.08], 0.03, '#e0a8a8');
            own.bead('gloss', [side * 0.025, 0.1, 0.145], 0.01, '#16100c');
          }
          own.twig(
            'matte',
            [
              [0, 0.05, -0.08],
              [0.05, 0.03, -0.18],
              [-0.03, 0.05, -0.28],
            ],
            0.01,
            '#e0a8a8',
          );
        }),
        eggtop: make((own) => {
          own.turned(
            'gloss',
            [0, 0, 0],
            [
              [0.35, 0],
              [0.29, 0.14],
              [0.16, 0.34],
              [0, 0.42],
            ],
            (x, y, z) =>
              Math.sin(x * 13) * Math.sin(y * 15) * Math.cos(z * 11) > 0.25 ? '#4f9a7a' : '#d9e6c4',
          );
          for (const [index, [x, , z]] of circle(9, 0.335).entries()) {
            own.part.add('gloss', new Brush(detail).spike(0.085, 0.09), {
              at: [x, -0.02, z],
              turn: [Math.PI, 0, 0],
              colour: index % 3 ? '#d9e6c4' : '#4f9a7a',
            });
          }
        }),
        hatchling: make((own) => {
          own.form(
            'gloss',
            blend(
              0.05,
              egg([0, 0.02, 0], [0.17, 0.2, 0.16]),
              egg([0, 0.28, 0.03], [0.16, 0.15, 0.16]),
              egg([0, 0.24, 0.18], [0.09, 0.07, 0.09]),
              mirrored(limb([0.14, 0.06, 0.06], [0.24, 0.12, 0.16], 0.045, 0.035)),
            ),
            [-0.32, -0.22, -0.2],
            [0.32, 0.48, 0.32],
            0.045,
            (x, y, z) => (z > 0.05 && y < 0.14 && Math.abs(x) < 0.1 ? GREEN.belly : GREEN.scales),
          );
          for (const side of [-1, 1]) {
            own.ball('glow', [side * 0.085, 0.33, 0.15], [0.045, 0.055, 0.035], '#fff6c0');
            own.bead('gloss', [side * 0.088, 0.33, 0.182], 0.024, '#16100c');
            own.part.add('gloss', new Brush(detail).spike(0.028, 0.12), {
              at: [side * 0.08, 0.46, -0.02],
              turn: [-0.4, 0, side * -0.2],
              colour: GREEN.horn,
            });
          }
        }),
        thief: figure(
          detail,
          1.3,
          THIEF,
          [
            [-0.2, 0.62, 0.17],
            [0.2, 0.62, 0.17],
          ],
          (own) => {
            // A sack of gold over the back, and a cup held in front.
            own.ball('cloth', [0, 0.46, -0.26], [0.2, 0.24, 0.17], '#b99a68');
            own.can('gold', [0, 0.6, 0.2], [0.09, 0.05, 0.13], PAINT.gold);
            for (const angle of upTo(5)) {
              own.bead(
                'gold',
                [Math.sin(angle * 1.26) * 0.09, 0.69, -0.27 + Math.cos(angle * 1.26) * 0.07],
                0.04,
                PAINT.gold,
              );
            }
          },
        ),
        tail: make((own) => {
          serpent(
            own,
            [
              [0, 0.1, -0.3],
              [0.05, 0, 0.35],
              [0.25, -0.05, 0.95],
              [0.15, 0.1, 1.5],
              [-0.1, 0.45, 1.85],
            ],
            (along) => 0.36 * (1 - along) + 0.05,
            RED,
            { spines: 8, rows: 18, sides: 12 },
          );
          own.cut(
            'gloss',
            outline([
              [0, -0.1],
              [0.26, 0.14],
              [0, 0.5],
              [-0.26, 0.14],
            ]),
            0.06,
            [-0.1, 0.45, 1.85],
            RED.dark,
            [0.4, 0, 0],
          );
        }),
        neck: make((own) => {
          serpent(
            own,
            [
              [0, -0.1, -0.3],
              [0, 0.35, 0.2],
              [0, 1, 0.45],
              [0, 1.6, 0.6],
              [0, 2.0, 0.95],
              [0, 2.05, 1.2],
            ],
            (along) => 0.68 - 0.36 * along ** 0.7,
            RED,
            { spines: 9, rows: 26, sides: 16, spine: 0.4 },
          );
          const face = own.fresh();
          dragonHead(face, RED);
          own.part.join(face.part, { at: [0, 2.08, 1.15], turn: [0.14, 0, 0], size: 1.35 });
        }),
        jaw: [
          make((own) => {
            const jaw = own.fresh();
            dragonJaw(jaw, RED);
            own.part.join(jaw.part, { size: 1.35 });
          }),
          [0, 2.8, -2.4],
        ],
        flame: [make((own) => flame(own, 1.15)), [0, 2.6, -1]],
        wing: wing(1),
        'wing-left': wing(-1),
        king: figure(detail, 1.15, KING, [[-0.22, 0.34, 0.16], null]),
        goblet: [
          make((own) => {
            const look = own.fresh();
            arm(look, [0.04, -0.12, 0.26], [0.01, 0, 0], KING);
            look.turned(
              'gold',
              [0.04, -0.12, 0.3],
              [
                [0.05, 0],
                [0.015, 0.03],
                [0.015, 0.09],
                [0.06, 0.14],
                [0.065, 0.22],
                [0.05, 0.21],
                [0, 0.14],
              ],
              PAINT.gold,
            );
            own.part.join(look.part, { size: 1.15 });
          }),
          [-5.5, 1.2, -1.7],
        ],
        queen: figure(detail, 1.08, QUEEN, [
          [-0.16, 0.36, 0.2],
          [0.16, 0.36, 0.2],
        ]),
        jester: figure(detail, 1.15, JESTER, [
          [-0.27, 0.55, 0.22],
          [0.27, 0.55, 0.22],
        ]),
        juggle: [
          make((own) => {
            for (const index of upTo(5)) {
              const angle = (index / 5) * TAU;
              own.ball(
                'gloss',
                [Math.sin(angle) * 0.42, Math.cos(angle) * 0.42, 0],
                0.075,
                ['#e0344a', '#f2c14a', '#3f9be0', '#3fc07a', '#f07ab0'][index] as string,
              );
            }
          }),
          [-4.8, 1.4, -4.7],
        ],
        roast: make((own) => {
          own.rod('metal', [0, 0, -1.15], [0, 0, 1.15], 0.022, '#55535e');
          own.ball('gloss', [0, 0, 0], [0.24, 0.23, 0.42], '#a85a30');
          for (const side of [-1, 1]) {
            own.ball('gloss', [side * 0.2, 0.05, 0.22], [0.1, 0.09, 0.2], '#b5683a', [
              0,
              side * 0.3,
              0,
            ]);
            own.ball('gloss', [side * 0.22, 0.02, -0.2], [0.07, 0.07, 0.16], '#b5683a');
            own.bead('matte', [side * 0.26, 0.05, 0.44], 0.045, '#f6ecd6');
          }
          own.rod('metal', [0, 0, 1.12], [0.16, 0, 1.12], 0.02, '#55535e');
        }),
        smith: figure(detail, 1.4, SMITH, [null, [0.16, 0.42, 0.24]], (own) => {
          own.box('cloth', [0, 0.36, 0.135], [0.2, 0.34, 0.02], '#4a2f22', [-0.05, 0, 0]);
        }),
        hammer: [
          make((own) => {
            const swing = own.fresh();
            arm(swing, [0, -0.02, 0.3], [-0.01, 0, 0], SMITH);
            swing.rod('wood', [0, -0.1, 0.32], [0, 0.26, 0.36], 0.016, '#8a6238');
            swing.box('metal', [0, 0.27, 0.36], [0.08, 0.1, 0.19], '#565562');
            own.part.join(swing.part, { size: 1.4 });
          }),
          [-7.4, 1, -4.4],
        ],
        sparks: make((own) => {
          for (const index of upTo(9)) {
            const angle = index * 2.4;
            own.bead(
              'glow',
              [
                Math.sin(angle) * (0.12 + (index % 3) * 0.09),
                (index % 4) * 0.09,
                Math.cos(angle) * (0.12 + (index % 3) * 0.09),
              ],
              0.02,
              '#ffd76a',
            );
          }
        }),
        whelp: make((own) => {
          const small = own.fresh();
          whelp(small, { ...GREEN, scales: '#d9713a', belly: '#f6dc96' });
          own.part.join(small.part, { size: 1.5 });
        }),
        squire: figure(
          detail,
          1.05,
          SQUIRE,
          [
            [-0.2, 0.42, 0.2],
            [0.2, 0.42, 0.2],
          ],
          (own) => {
            const shield = curved(
              [
                [-0.24, 0.26],
                [0, 0.3],
                [0.24, 0.26],
                [0.23, -0.04],
                [0, -0.34],
                [-0.23, -0.04],
              ],
              3,
            );
            own.cut('gold', shield, 0.03, [0, 0.42, 0.23], PAINT.gold, undefined, 1.1);
            own.cut('gloss', shield, 0.045, [0, 0.42, 0.23], '#c9382e');
          },
        ),
      },
      LAMPS,
      AMBIENT,
    ),
  };
}

export default { build, shading: 0.55 } satisfies ModelSource;
