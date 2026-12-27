import { Color, ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import {
  bent,
  blocks,
  doorframe,
  forecourt,
  framed,
  ground,
  lamplit,
  make,
  shape,
  shell,
  speck,
  tallWalls,
} from '../kit/explore-rooms.ts';
import { archway, bar, lathe, railings, rounded, sheet, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts } from '../kit/part.ts';
import { darkness, definitionFor, lightUp, windowOn } from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { lettering } from '../kit/round.ts';
import { bump } from '../kit/scenery.ts';
import { ball, blend, egg, limb } from '../kit/sculpt.ts';
import { frontRuns } from '../kit/station.ts';

type Point = [number, number, number];
type Flat = [number, number];

const { motion } = definitionFor('tilted-cottage', 'walk-through');
const HALF: Flat = [8.7, 8.7];
const WAYS = [-4.5, 4.5] as const;
const FRONT = 3.75;
const BACK = -7.75;
const SIDE = 6.95;
const CEILING = 3;
const PLASTER = '#f7e7c6';
const TIMBER = '#6b4228';
const BRICK = '#b4583c';
const MOSS = '#6f9a4e';
const ROSE = '#c8484f';
const TEAL = '#3f8f8a';
const OAK = '#9a6236';

type RoomName = 'hall' | 'kitchen' | 'parlour' | 'bedroom' | 'garden';
interface Room {
  readonly from: Flat;
  readonly to: Flat;
  /** The wallpaper, its stripes, the panels below it, and the floor. */
  readonly colours: readonly [string, string, string, string];
}
const ROOMS: Readonly<Record<RoomName, Room>> = {
  hall: {
    from: [-6.5, -1],
    to: [-1.5, 3.5],
    colours: ['#e9b65c', '#f4cf86', '#7f4f2e', '#a8683a'],
  },
  kitchen: {
    from: [-6.5, -7.5],
    to: [-1.5, -1],
    colours: ['#8fc7bf', '#b9e0d8', '#f4ecd8', '#c96f4a'],
  },
  parlour: {
    from: [-1.5, -7.5],
    to: [3, -1],
    colours: ['#b9505a', '#d0717a', '#6b4228', '#8a5a36'],
  },
  bedroom: {
    from: [3, -7.5],
    to: [6.5, -1],
    colours: ['#6f86c4', '#93a7da', '#f4ecd8', '#a87848'],
  },
  garden: {
    from: [-1.5, -1],
    to: [6.5, 3.5],
    colours: ['#93b86a', '#b4d08c', '#7f4f2e', '#b98a56'],
  },
};
const NAMES = Object.keys(ROOMS) as RoomName[];

/** How high the sloping floor of a room is at a place. The definition holds the slopes. */
function floorOf(name: RoomName): {
  readonly at: (x: number, z: number) => number;
  readonly along: 'x' | 'z';
  readonly steep: number;
} {
  const { from, to } = ROOMS[name];
  const floor = motion.floors.find((one) => one.from[0] === from[0] && one.from[1] === from[1]);
  if (!floor?.slope) throw new Error(`The ${name} has no slope`);
  const { along, height } = floor.slope;
  const axis = along === 'x' ? 0 : 1;
  const steep = (height - floor.height) / (to[axis] - from[axis]);
  return {
    along,
    steep,
    at: (x, z) => floor.height + ((along === 'x' ? x : z) - from[axis]) * steep,
  };
}

/**
 * Tips something that was made on a level floor, so that it stands square on a sloping one.
 * `isUpright` things only rise, because the walls at the top and foot of a slope stay in place.
 */
function tip(part: Part, name: RoomName, isUpright = false): Part {
  const { at, along, steep } = floorOf(name);
  return bent(part, (x, y, z) => {
    const lean = isUpright ? 0 : steep * y;
    return [along === 'x' ? x - lean : x, y + at(x, z), along === 'z' ? z - lean : z];
  });
}

const LAMPS: readonly Lamp[] = [
  { at: [-4, 3.5, 1.3], colour: '#ffdca0', reach: 5.4, power: 1.25 },
  { at: [-4.2, 3.6, -4.2], colour: '#ffe6bc', reach: 5.6, power: 1.3 },
  { at: [-5.6, 2, -2.5], colour: '#ff9b4a', reach: 2.6, power: 0.8 },
  { at: [0.8, 3.2, -4], colour: '#ffdca0', reach: 5.2, power: 1.2 },
  { at: [0.8, 0.9, -6.5], colour: '#ff8a3c', reach: 3.4, power: 1.1 },
  { at: [4.4, 3.4, -4.2], colour: '#cfe0ff', reach: 5.4, power: 1.15 },
  { at: [4.6, 3, 1.4], colour: '#fff0c8', reach: 5, power: 1.25 },
  { at: [0.6, 2.7, 1.2], colour: '#fff0c8', reach: 4.4, power: 1 },
];
const AMBIENT = '#a39a9c';
const lit = lamplit(LAMPS, AMBIENT);

const round = (detail: Detail) => [pick(detail, 20, 12, 7), pick(detail, 14, 8, 5)] as Flat;

/** The gaps along each wall of a room, which are its doors. */
const GAPS: Readonly<Record<RoomName, readonly (readonly [Side, number])[]>> = {
  hall: [
    ['front', -4.5],
    ['back', -4],
  ],
  kitchen: [
    ['front', -4],
    ['right', -5.5],
  ],
  parlour: [
    ['left', -5.5],
    ['right', -2.6],
    ['front', 0.5],
  ],
  bedroom: [
    ['left', -2.6],
    ['front', 5],
  ],
  garden: [
    ['back', 0.5],
    ['back', 5],
    ['front', 4.5],
  ],
};
type Side = 'front' | 'back' | 'left' | 'right';
const WIDE = 2.1;

/** The boards, ceiling, panels and striped paper of one room. The stripes slant with the floor. */
function decorate(part: Part, name: RoomName, detail: Detail): void {
  const { from, to, colours } = ROOMS[name];
  const { along, steep } = floorOf(name);
  const [, stripe, panel, boards] = colours;
  const flat = new Part();
  const [x0, z0, x1, z1] = [from[0] + 0.15, from[1] + 0.15, to[0] - 0.15, to[1] - 0.15];
  const plank = pick(detail, 0.32, 0.64, 3);
  for (let x = x0 - 0.15; x < x1 + 0.14; x += plank) {
    const wide = Math.min(plank, x1 + 0.15 - x);
    flat.box(
      'wood',
      [wide - 0.012, 0.05, z1 - z0 + 0.3],
      { at: [x + wide / 2, -0.025, (z0 + z1) / 2], colour: boards, vary: 0.12 },
      0.7,
    );
  }
  ground(flat, from, to, CEILING, '#fbf1da', pick(detail, 0.5, 1, 3), { isDown: true });
  const across = along === 'x' ? to[1] - from[1] : to[0] - from[0];
  for (let beam = 0; beam < 4; beam++) {
    const share = (beam + 0.5) / 4;
    flat.box(
      'wood',
      along === 'x' ? [0.2, 0.2, across] : [across, 0.2, 0.2],
      {
        at:
          along === 'x'
            ? [from[0] + (to[0] - from[0]) * share, CEILING - 0.08, (from[1] + to[1]) / 2]
            : [(from[0] + to[0]) / 2, CEILING - 0.08, from[1] + (to[1] - from[1]) * share],
        colour: TIMBER,
        vary: 0.1,
      },
      0.6,
    );
  }
  part.join(tip(flat, name, true));
  const sides: readonly (readonly [Side, number, number, number, number])[] = [
    ['back', z0, x0, x1, 0],
    ['front', z1, x0, x1, Math.PI],
    ['left', x0, z0, z1, Math.PI / 2],
    ['right', x1, z0, z1, -Math.PI / 2],
  ];
  for (const [side, place, low, high, turn] of sides) {
    const isAcross = side === 'back' || side === 'front';
    const slants = isAcross === (along === 'x');
    const gaps = GAPS[name].filter(([where]) => where === side).map(([, at]) => at);
    const isFree = (a: number, b: number) =>
      gaps.every((gap) => b < gap - WIDE / 2 - 0.02 || a > gap + WIDE / 2 + 0.02);
    const wall = new Part();
    const put = (
      at: number,
      y: number,
      size: readonly [number, number, number],
      colour: string,
      material: 'matte' | 'wood' = 'matte',
    ) => {
      const inward = side === 'back' || side === 'left' ? size[2] / 2 : -size[2] / 2;
      wall.box(
        material,
        size,
        {
          at: isAcross ? [at, y, place + inward] : [place + inward, y, at],
          turn: [0, turn, 0],
          colour,
        },
        0.7,
      );
    };
    // Between doors the wall is one long run, for the rails.
    const edges = [low, ...gaps.flatMap((gap) => [gap - WIDE / 2, gap + WIDE / 2]), high];
    for (let run = 0; run < edges.length; run += 2) {
      const [a, b] = [edges[run] as number, edges[run + 1] as number];
      if (b - a < 0.1) continue;
      const middle = (a + b) / 2;
      put(middle, 0.5, [b - a, 1, 0.03], panel, 'wood');
      put(middle, 1.02, [b - a, 0.08, 0.07], stripe, 'wood');
      put(middle, 0.09, [b - a, 0.18, 0.06], stripe, 'wood');
      put(middle, CEILING - 0.14, [b - a, 0.14, 0.07], panel, 'wood');
    }
    part.join(tip(wall, name, true));
    const strips = new Part();
    const step = pick(detail, 0.46, 0.46, 3);
    const slip = slants ? -steep * 0.95 : 0;
    for (let at = low + step / 2; at < high - 0.1; at += step) {
      // A stripe that slants needs room to do so before it meets a door or a corner.
      const reach = at + slip;
      const [a, b] = [Math.min(at, reach) - 0.11, Math.max(at, reach) + 0.11];
      if (!isFree(a, b) || a < low || b > high) continue;
      const lift = 1.9;
      const own = new Part().box('matte', [0.2, 1.7, 0.012], { colour: stripe }, 0.6);
      const lean = slants ? steep : 0;
      const inward = side === 'back' || side === 'left' ? 0.006 : -0.006;
      bent(own, (x, y, z) => [isAcross ? x - lean * y : x + lean * y, y, z]);
      strips.join(own, {
        ...(!isAcross && { turn: [0, Math.PI / 2, 0] }),
        at: isAcross
          ? [at + slip / 2, lift, place + inward]
          : [place + inward, lift, at + slip / 2],
      });
    }
    part.join(tip(strips, name, true));
  }
}

function chair(part: Part, detail: Detail, colour: string, isRocker = false): void {
  for (const x of [-0.24, 0.24])
    for (const z of [-0.24, 0.24])
      bar(part, 'wood', [x, 0.05, z], [x * 0.9, 0.5, z * 0.9], 0.03, colour, detail);
  part.add('wood', rounded([0.62, 0.07, 0.6], 0.03, detail), { at: [0, 0.5, 0], colour });
  for (const x of [-0.27, -0.09, 0.09, 0.27])
    bar(part, 'wood', [x, 0.5, -0.27], [x, 1.2, -0.38], 0.022, colour, detail);
  part.add('wood', rounded([0.68, 0.16, 0.06], 0.03, detail), {
    at: [0, 1.22, -0.39],
    turn: [-0.15, 0, 0],
    colour,
  });
  if (!isRocker) return;
  for (const x of [-0.24, 0.24])
    part.add(
      'wood',
      tube(
        Array.from({ length: 7 }, (_, step): Point => {
          const a = (step / 6 - 0.5) * 1.1;
          return [x, 1.0 - Math.cos(a) * 0.96, Math.sin(a) * 0.96];
        }),
        0.032,
        detail,
      ),
      { colour },
    );
  part.add('cloth', rounded([0.52, 0.1, 0.5], 0.05, detail), { at: [0, 0.57, 0], colour: ROSE });
}

function plate(part: Part, at: Point, turn: Point, colour: string, detail: Detail): void {
  const own = new Part();
  own.add('gloss', new CylinderGeometry(0.16, 0.09, 0.035, pick(detail, 18, 10, 6)), {
    colour: '#fdfaf0',
  });
  own.add('gloss', new CylinderGeometry(0.09, 0.09, 0.04, pick(detail, 14, 8, 6)), { colour });
  part.join(own, { at, turn });
}

function hall(detail: Detail): Part {
  const part = new Part();
  // A grandfather clock, whose pendulum is another part, and a coat stand on a chest.
  part.add('wood', rounded([0.5, 0.5, 0.56], 0.04, detail), {
    at: [-6.08, 0.25, 0.6],
    colour: TIMBER,
  });
  for (const z of [0.4, 0.8])
    part.add('wood', rounded([0.44, 1.2, 0.08], 0.02, detail), {
      at: [-6.08, 1.1, z],
      colour: TIMBER,
    });
  part.box('wood', [0.05, 1.2, 0.36], { at: [-6.28, 1.1, 0.6], colour: '#3c2415' });
  part.add('wood', rounded([0.5, 0.62, 0.56], 0.05, detail), {
    at: [-6.08, 1.95, 0.6],
    colour: TIMBER,
  });
  part.add('gloss', new CylinderGeometry(0.22, 0.22, 0.04, pick(detail, 26, 14, 8)), {
    at: [-5.82, 1.95, 0.6],
    turn: [0, 0, Math.PI / 2],
    colour: '#fdf6e0',
  });
  part.add('gold', new TorusGeometry(0.22, 0.02, 6, pick(detail, 26, 14, 8)), {
    at: [-5.8, 1.95, 0.6],
    turn: [0, Math.PI / 2, 0],
    colour: '#e2a93b',
  });
  part.box('gloss', [0.02, 0.17, 0.025], { at: [-5.79, 2.02, 0.6], colour: '#22252b' });
  part.box('gloss', [0.02, 0.025, 0.12], { at: [-5.79, 1.95, 0.55], colour: '#22252b' });
  part.add('wood', new ConeGeometry(0.42, 0.3, 4), {
    at: [-6.08, 2.4, 0.6],
    turn: [0, Math.PI / 4, 0],
    colour: TIMBER,
  });
  part.add('wood', rounded([0.55, 0.6, 1.5], 0.05, detail), {
    at: [-1.96, 0.36, 1.4],
    colour: OAK,
  });
  for (const z of [1.03, 1.77])
    part.add('wood', rounded([0.04, 0.42, 0.62], 0.02, detail), {
      at: [-2.24, 0.36, z],
      colour: '#b87a48',
    });
  part.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [0.13, 0],
        [0.17, 0.14],
        [0.08, 0.3],
        [0.12, 0.36],
      ],
      pick(detail, 18, 10, 6),
    ),
    {
      at: [-1.96, 0.66, 1.05],
      colour: TEAL,
    },
  );
  for (let stem = 0; stem < 6; stem++) {
    const a = stem * 1.05;
    const top: Point = [
      -1.96 + Math.sin(a) * 0.17,
      1.25 + (stem % 3) * 0.08,
      1.05 + Math.cos(a) * 0.17,
    ];
    bar(part, 'leaf', [-1.96, 0.95, 1.05], top, 0.012, '#4c8a4a', 2);
    part.add('cloth', new SphereGeometry(0.075, 9, 6), {
      at: top,
      colour: ['#ffd24a', ROSE, '#f4a0c0'][stem % 3] as string,
    });
  }
  // Coats and hats hang from pegs beside the door.
  for (const [z, colour] of [
    [1.3, '#3f6f9a'],
    [1.75, '#b8863c'],
  ] as const)
    part.add(
      'cloth',
      lathe(
        [
          [0, 0.02],
          [0.2, 0],
          [0.17, 0.5],
          [0.06, 0.82],
          [0, 0.84],
        ],
        pick(detail, 12, 8, 5),
      ),
      {
        at: [-1.76, 1.15, z],
        size: [0.5, 1, 1],
        colour,
      },
    );
  return part;
}

function kitchen(detail: Detail): Part {
  const part = new Part();
  // A table laid for tea. Everything on it ought to slide off.
  part.add('wood', rounded([1.5, 0.08, 0.95], 0.03, detail), {
    at: [-4.9, 0.8, -4.6],
    colour: OAK,
  });
  for (const x of [-5.5, -4.3])
    for (const z of [-4.95, -4.25])
      part.add(
        'wood',
        lathe(
          [
            [0.05, 0],
            [0.035, 0.1],
            [0.06, 0.4],
            [0.04, 0.78],
          ],
          pick(detail, 10, 7, 4),
        ),
        {
          at: [x, 0, z],
          colour: OAK,
        },
      );
  part.box('cloth', [0.7, 0.015, 0.97], { at: [-4.9, 0.85, -4.6], colour: '#f8efe0' });
  for (const x of [-5.4, -4.4]) plate(part, [x, 0.87, -4.6], [0, 0, 0], TEAL, detail);
  part.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [0.12, 0.01],
        [0.17, 0.12],
        [0.1, 0.24],
        [0.03, 0.27],
        [0.03, 0.31],
        [0, 0.32],
      ],
      pick(detail, 20, 12, 7),
    ),
    {
      at: [-4.9, 0.86, -4.55],
      colour: ROSE,
    },
  );
  part.add(
    'gloss',
    tube(
      [
        [-4.75, 0.95, -4.55],
        [-4.66, 1.0, -4.55],
        [-4.6, 1.1, -4.55],
      ],
      0.025,
      detail,
    ),
    { colour: ROSE },
  );
  part.add('gloss', new TorusGeometry(0.075, 0.016, 6, 14), {
    at: [-5.08, 0.99, -4.55],
    colour: ROSE,
  });
  // An iron range on the left wall, with a pot.
  part.add('metal', rounded([0.62, 0.9, 1.45], 0.05, detail), {
    at: [-6.05, 0.46, -2.5],
    colour: '#3a3f45',
  });
  part.add('metal', rounded([0.68, 0.06, 1.55], 0.02, detail), {
    at: [-6.03, 0.93, -2.5],
    colour: '#23262a',
  });
  part.box('glow', [0.03, 0.26, 0.42], { at: [-5.74, 0.42, -2.15], colour: '#ff9d3c' });
  for (const y of [0.35, 0.42, 0.49])
    part.box('metal', [0.04, 0.02, 0.44], { at: [-5.73, y, -2.15], colour: '#23262a' });
  part.add('metal', rounded([0.04, 0.5, 0.55], 0.03, detail), {
    at: [-5.74, 0.46, -2.82],
    colour: '#555b63',
  });
  bar(part, 'metal', [-6.2, 0.95, -2.9], [-6.2, 3.0, -2.9], 0.09, '#3a3f45', detail);
  part.add(
    'gold',
    lathe(
      [
        [0, 0],
        [0.18, 0.01],
        [0.21, 0.1],
        [0.2, 0.25],
        [0.22, 0.26],
        [0, 0.31],
      ],
      pick(detail, 20, 12, 7),
    ),
    {
      at: [-5.98, 0.96, -2.2],
      colour: '#d08048',
    },
  );
  // Cupboards along the back, and plates above them.
  part.add('wood', rounded([4.1, 0.84, 0.55], 0.04, detail), {
    at: [-4.2, 0.43, -7.08],
    colour: '#f4ecd8',
  });
  part.add('wood', rounded([4.2, 0.07, 0.64], 0.02, detail), {
    at: [-4.2, 0.87, -7.05],
    colour: OAK,
  });
  for (let door = 0; door < 6; door++) {
    const x = -5.9 + door * 0.68;
    part.add('wood', rounded([0.58, 0.62, 0.04], 0.02, detail), {
      at: [x, 0.45, -6.79],
      colour: '#8fc7bf',
    });
    part.add('gold', new SphereGeometry(0.03, 8, 6), {
      at: [x + 0.2, 0.6, -6.75],
      colour: '#e2a93b',
    });
  }
  return part;
}

function parlour(detail: Detail): Part {
  const part = new Part();
  // A brick fireplace with a fire, and a mantelpiece.
  for (const x of [0.02, 1.58])
    part.add('matte', rounded([0.34, 1.2, 0.6], 0.04, detail), {
      at: [x, 0.6, -7.08],
      colour: BRICK,
    });
  part.add('matte', rounded([1.9, 0.34, 0.6], 0.04, detail), {
    at: [0.8, 1.32, -7.08],
    colour: BRICK,
  });
  part.box('matte', [1.3, 1.2, 0.05], { at: [0.8, 0.6, -7.3], colour: '#1e1a1a' });
  part.add('wood', rounded([2.2, 0.1, 0.75], 0.03, detail), {
    at: [0.8, 1.55, -7.05],
    colour: TIMBER,
  });
  part.box('matte', [1.6, 0.06, 0.9], { at: [0.8, 0.02, -6.75], colour: '#8a8078' });
  for (const [x, turn] of [
    [0.7, 0.3],
    [0.95, -0.35],
  ] as const)
    part.add('wood', new CylinderGeometry(0.07, 0.07, 0.8, 9), {
      at: [x, 0.13, -7.05],
      turn: [0, turn, Math.PI / 2],
      colour: '#5a3822',
    });
  for (const [x, high, colour] of [
    [0.5, 0.35, '#ff8a3c'],
    [0.68, 0.55, '#ffb347'],
    [0.86, 0.68, '#ffd35c'],
    [1.03, 0.5, '#ffb347'],
    [1.18, 0.32, '#ff8a3c'],
  ] as const)
    part.add(
      'glow',
      lathe(
        [
          [0, 0],
          [0.09, 0.12],
          [0.07, 0.4],
          [0, 1],
        ],
        pick(detail, 10, 7, 4),
      ),
      {
        at: [x, 0.14, -7.08],
        size: [1, high, 0.6],
        colour,
      },
    );
  for (const x of [0.05, 1.55]) {
    part.add(
      'gold',
      lathe(
        [
          [0.09, 0],
          [0.03, 0.05],
          [0.03, 0.2],
          [0.06, 0.22],
        ],
        10,
      ),
      { at: [x, 1.6, -7.05], colour: '#e2a93b' },
    );
    part.add('bulb', new CylinderGeometry(0.025, 0.025, 0.18, 8), {
      at: [x, 1.9, -7.05],
      colour: '#fff3d6',
    });
  }
  // A winged armchair by the fire.
  const seat = new Part();
  seat.add('cloth', rounded([0.8, 0.42, 0.75], 0.1, detail), { at: [0, 0.28, 0], colour: TEAL });
  seat.add('cloth', rounded([0.8, 1.0, 0.22], 0.1, detail), {
    at: [0, 0.85, -0.3],
    turn: [-0.1, 0, 0],
    colour: TEAL,
  });
  for (const x of [-0.38, 0.38]) {
    seat.add('cloth', rounded([0.2, 0.6, 0.78], 0.09, detail), {
      at: [x, 0.4, 0],
      colour: '#357a76',
    });
    seat.add('cloth', rounded([0.12, 0.5, 0.35], 0.05, detail), {
      at: [x, 1.02, -0.2],
      colour: '#357a76',
    });
  }
  seat.add('cloth', rounded([0.46, 0.4, 0.14], 0.06, detail), {
    at: [0, 0.68, -0.12],
    turn: [-0.2, 0, 0.2],
    colour: '#ffd24a',
  });
  part.join(seat, { at: [2.2, 0, -5.3], turn: [0, -2.3, 0] });
  // An upright piano on the left wall.
  part.add('wood', rounded([0.45, 1.2, 1.5], 0.04, detail), {
    at: [-1.1, 0.62, -2.75],
    colour: '#4a2a1a',
  });
  part.add('wood', rounded([0.3, 0.12, 1.5], 0.03, detail), {
    at: [-0.8, 0.68, -2.75],
    colour: '#4a2a1a',
  });
  part.box('gloss', [0.2, 0.03, 1.36], { at: [-0.77, 0.755, -2.75], colour: '#fdfaf0' });
  for (let key = 0; key < pick(detail, 18, 9, 0); key++)
    if (key % 7 !== 2 && key % 7 !== 6)
      part.box('gloss', [0.11, 0.03, 0.035], {
        at: [-0.82, 0.78, -3.38 + key * 0.074 * pick(detail, 1, 2, 1)],
        colour: '#22252b',
      });
  part.box('cloth', [0.02, 0.28, 0.44], {
    at: [-0.86, 1.0, -2.75],
    turn: [0, 0, 0.15],
    colour: '#fdf6e0',
  });
  part.add('cloth', new CylinderGeometry(1.15, 1.15, 0.02, pick(detail, 40, 22, 12)), {
    at: [0.8, 0.012, -4.3],
    colour: '#e9b65c',
  });
  part.add('cloth', new CylinderGeometry(0.9, 0.9, 0.03, pick(detail, 40, 22, 12)), {
    at: [0.8, 0.014, -4.3],
    colour: '#7a2f3a',
  });
  part.add('cloth', new CylinderGeometry(0.45, 0.45, 0.04, pick(detail, 30, 18, 10)), {
    at: [0.8, 0.016, -4.3],
    colour: '#e9b65c',
  });
  return part;
}

function bedroom(detail: Detail): Part {
  const part = new Part();
  // The bed. The bear in it breathes, so it is another part.
  part.add('wood', rounded([1.75, 0.3, 1.45], 0.05, detail), {
    at: [5.55, 0.3, -6.2],
    colour: OAK,
  });
  part.add('wood', rounded([0.1, 1.3, 1.5], 0.05, detail), {
    at: [6.38, 0.65, -6.2],
    colour: TIMBER,
  });
  part.add('wood', rounded([0.1, 0.75, 1.5], 0.05, detail), {
    at: [4.72, 0.38, -6.2],
    colour: TIMBER,
  });
  for (const x of [4.72, 6.38])
    for (const z of [-6.92, -5.48])
      part.add('wood', new SphereGeometry(0.08, 10, 7), {
        at: [x, x < 5 ? 0.8 : 1.35, z],
        colour: TIMBER,
      });
  part.add('cloth', rounded([1.55, 0.2, 1.35], 0.08, detail), {
    at: [5.55, 0.52, -6.2],
    colour: '#fdfaf0',
  });
  part.add('cloth', rounded([0.42, 0.2, 1.05], 0.09, detail), {
    at: [6.1, 0.7, -6.2],
    turn: [0, 0, -0.2],
    colour: '#fdfaf0',
  });
  // A wardrobe, with slippers and a striped rug.
  part.add('wood', rounded([0.55, 2.1, 1.15], 0.04, detail), {
    at: [6.08, 1.07, -3],
    colour: '#8a5a36',
  });
  for (const z of [-3.28, -2.72]) {
    part.add('wood', rounded([0.04, 1.7, 0.48], 0.02, detail), {
      at: [5.79, 1.05, z],
      colour: '#a87848',
    });
    part.add('gold', new SphereGeometry(0.03, 8, 6), {
      at: [5.75, 1.05, z + (z < -3 ? 0.18 : -0.18)],
      colour: '#e2a93b',
    });
  }
  for (let band = 0; band < 7; band++)
    part.box('cloth', [0.2, 0.02, 1.3], {
      at: [3.7 + band * 0.2, 0.012, -4.4],
      colour: [ROSE, '#f4ecd8', TEAL][band % 3] as string,
    });
  for (const z of [-5.0, -4.75])
    part.add('cloth', rounded([0.26, 0.09, 0.12], 0.04, detail), {
      at: [4.6, 0.07, z],
      colour: '#7a4f9a',
    });
  return part;
}

/** A room where some of the furniture is on the ceiling. */
function sunroom(detail: Detail): Part {
  const part = new Part();
  const hung = new Part();
  hung.add('wood', new CylinderGeometry(0.62, 0.62, 0.07, pick(detail, 30, 16, 9)), {
    at: [0, 0.72, 0],
    colour: OAK,
  });
  hung.add(
    'wood',
    lathe(
      [
        [0.32, 0],
        [0.1, 0.1],
        [0.07, 0.5],
        [0.14, 0.72],
      ],
      pick(detail, 14, 9, 5),
    ),
    { colour: OAK },
  );
  hung.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [0.11, 0],
        [0.13, 0.1],
        [0.06, 0.2],
        [0.09, 0.26],
      ],
      16,
    ),
    { at: [0, 0.76, 0], colour: TEAL },
  );
  for (let stem = 0; stem < 5; stem++)
    hung.add('cloth', new SphereGeometry(0.075, 9, 6), {
      at: [Math.sin(stem * 1.26) * 0.1, 1.08 + (stem % 2) * 0.07, Math.cos(stem * 1.26) * 0.1],
      colour: ['#ffd24a', ROSE, '#f4a0c0'][stem % 3] as string,
    });
  plate(hung, [0.38, 0.77, 0.1], [0, 0, 0], ROSE, detail);
  plate(hung, [-0.36, 0.77, -0.14], [0, 0, 0], ROSE, detail);
  for (const side of [-1, 1]) {
    const own = new Part();
    chair(own, detail, '#c98a52');
    hung.join(own, { at: [side * 0.95, 0, 0.1], turn: [0, -side * Math.PI * 0.5, 0] });
  }
  hung.box('cloth', [2.6, 0.02, 1.6], { at: [0, 0.01, 0], colour: '#d98a4a' });
  // Upside down, so the ceiling is its floor.
  part.join(hung, { at: [2.6, CEILING - 0.02, 1], turn: [Math.PI, 0.2, 0], size: 0.92 });
  // A bookcase on the front wall.
  part.add('wood', rounded([1.5, 2, 0.06], 0.02, detail), { at: [2.2, 1.0, 3.3], colour: TIMBER });
  for (const x of [1.45, 2.95])
    part.add('wood', rounded([0.07, 2, 0.36], 0.02, detail), {
      at: [x, 1.0, 3.14],
      colour: TIMBER,
    });
  for (let shelf = 0; shelf < 5; shelf++) {
    const y = 0.08 + shelf * 0.47;
    part.box('wood', [1.5, 0.05, 0.36], { at: [2.2, y, 3.14], colour: TIMBER });
    if (shelf === 4) continue;
    for (let book = 0; book < pick(detail, 11, 7, 0); book++) {
      const high = 0.27 + ((book * 7 + shelf * 5) % 5) * 0.025;
      part.box('cloth', [pick(detail, 0.1, 0.16, 1), high, 0.24], {
        at: [1.58 + book * pick(detail, 0.118, 0.18, 1), y + 0.03 + high / 2, 3.12],
        turn: [0, 0, book % 5 === 4 ? 0.14 : 0],
        colour: [ROSE, TEAL, '#e9b65c', '#3f5f9a', '#7a4f9a', MOSS][
          (book * 5 + shelf) % 6
        ] as string,
      });
    }
  }
  return part;
}

function inside(detail: Detail): Part {
  const part = new Part();
  blocks(part, tallWalls(motion), {
    colour: (x, y, z) => {
      const name = NAMES.find((one) => {
        const { from, to } = ROOMS[one];
        return x > from[0] && x < to[0] && z > from[1] && z < to[1];
      });
      return new Color(name && y > 0 ? ROOMS[name].colours[0] : TIMBER);
    },
    cell: pick(detail, 0.5, 1, 3),
  });
  for (const name of NAMES) decorate(part, name, detail);
  const rooms = { hall, kitchen, parlour, bedroom, garden: sunroom } as const;
  for (const name of NAMES) part.join(tip(rooms[name](detail), name));
  const doors: readonly (readonly [Flat, boolean, RoomName, RoomName])[] = [
    [[-4.5, 3.5], true, 'hall', 'hall'],
    [[4.5, 3.5], true, 'garden', 'garden'],
    [[-4, -1], true, 'hall', 'kitchen'],
    [[0.5, -1], true, 'parlour', 'garden'],
    [[5, -1], true, 'bedroom', 'garden'],
    [[-1.5, -5.5], false, 'kitchen', 'parlour'],
    [[3, -2.6], false, 'parlour', 'bedroom'],
  ];
  for (const [at, isAlongX, one, other] of doors) {
    const y = Math.max(floorOf(one).at(...at), floorOf(other).at(...at));
    doorframe(part, at, isAlongX, 1.95, {
      top: y + 2.25,
      ceiling: 5,
      thick: 0.36,
      post: 0.18,
      colour: TIMBER,
      fill: ROOMS[one].colours[0],
    });
    // The step between two floors that slope in different ways.
    if (one === other) continue;
    for (let piece = 0; piece < 8; piece++) {
      const off = ((piece + 0.5) / 8 - 0.5) * WIDE;
      const [x, z]: Flat = isAlongX ? [at[0] + off, at[1]] : [at[0], at[1] + off];
      const [low, high] = [floorOf(one).at(x, z), floorOf(other).at(x, z)].sort(
        (a, b) => a - b,
      ) as Flat;
      const deep = high - low + 0.1;
      part.box('wood', isAlongX ? [WIDE / 8, deep, 0.04] : [0.04, deep, WIDE / 8], {
        at: [x, high - 0.02 - deep / 2, z],
        colour: TIMBER,
      });
    }
  }
  // Pictures stand square with the floors, so they look level until a lamp hangs beside them.
  const hang = (
    name: RoomName,
    at: Point,
    size: Flat,
    turn: number,
    frame: string,
    fill: string,
    motif: string,
  ) => {
    const { along, steep } = floorOf(name);
    const own = new Part();
    framed(own, [0, 0, 0], size, 0, frame, fill, detail);
    own.add('matte', new SphereGeometry(Math.min(...size) * 0.3, ...round(detail)), {
      at: [0, -size[1] * 0.1, 0.055],
      size: [1.2, 0.8, 0.12],
      colour: motif,
    });
    own.add('matte', new SphereGeometry(Math.min(...size) * 0.1, 10, 7), {
      at: [size[0] * 0.26, size[1] * 0.28, 0.055],
      size: [1, 1, 0.2],
      colour: '#ffe08a',
    });
    const isSide = Math.abs(Math.sin(turn)) > 0.5;
    const slants = isSide === (along === 'z');
    const roll = slants ? Math.atan(steep) * (isSide ? -Math.sin(turn) : Math.cos(turn)) : 0;
    const tilted = new Part().join(own, { turn: [0, 0, roll] });
    part.join(tilted, {
      at: [at[0], at[1] + floorOf(name).at(at[0], at[2]), at[2]],
      turn: [0, turn, 0],
    });
  };
  const [left, right, back] = [Math.PI / 2, -Math.PI / 2, 0];
  hang('hall', [-6.28, 1.95, 2.2], [0.8, 0.6], left, '#e2a93b', '#9cc8e4', '#5f9a5a');
  hang('hall', [-6.28, 1.9, -0.35], [0.5, 0.65], left, TIMBER, '#f4d9b0', ROSE);
  hang('hall', [-1.72, 2.1, -0.2], [0.6, 0.5], right, '#e2a93b', '#c9b4e4', '#6a5a9a');
  hang('kitchen', [-6.28, 1.9, -4.4], [0.7, 0.9], left, TIMBER, '#fdf0c8', '#d98a4a');
  hang('kitchen', [-1.72, 1.9, -3], [0.9, 0.65], right, '#f4ecd8', '#9cc8e4', TEAL);
  hang('parlour', [0.8, 2.35, -7.28], [1.15, 0.8], back, '#e2a93b', '#8fbfe0', '#4f8a56');
  hang('parlour', [2.78, 1.9, -5.4], [0.6, 0.8], right, '#e2a93b', '#f0d2a0', '#8a5a9a');
  hang('parlour', [-1.28, 2.05, -2.75], [0.95, 0.65], left, TIMBER, '#f4c8a0', '#c8605a');
  hang('bedroom', [3.22, 1.9, -5.6], [0.8, 0.6], left, '#f4ecd8', '#1f2c5a', '#c9d4f4');
  hang('garden', [-1.28, 1.8, 1.6], [0.9, 0.7], left, TIMBER, '#cfe8f4', '#e08a4a');
  hang('garden', [6.28, 1.8, 1.4], [0.8, 0.9], right, '#e2a93b', '#f8e0b0', '#5a8fb4');
  // A level track for a ball, held up by blocks. The cupboards under it slope, so it seems to climb.
  for (const z of [-7.0, -7.2])
    part.box('wood', [4, 0.05, 0.04], { at: [-4, 2.36, z], colour: ROSE }, 0.6);
  part.box('wood', [4, 0.03, 0.2], { at: [-4, 2.33, -7.1], colour: '#f4ecd8' }, 0.6);
  for (const x of [-5.9, -4.9, -3.9, -2.9, -2.1]) {
    const low = floorOf('kitchen').at(x, -7.1) + 0.9;
    part.box(
      'wood',
      [0.08, 2.32 - low, 0.16],
      { at: [x, (2.32 + low) / 2, -7.1], colour: TEAL },
      0.6,
    );
  }
  // A broom that stands up on its own, quite upright, which looks impossible here.
  const y = floorOf('garden').at(5.9, -0.5);
  bar(part, 'wood', [5.95, y + 0.3, -0.45], [5.95, y + 1.6, -0.45], 0.022, '#c98a52', detail);
  part.add(
    'cloth',
    lathe(
      [
        [0.17, 0],
        [0.15, 0.1],
        [0.05, 0.34],
        [0, 0.36],
      ],
      12,
    ),
    { at: [5.95, y, -0.45], size: [1, 1, 0.5], colour: '#e9c45c' },
  );
  return lightUp(part, LAMPS, AMBIENT);
}

/** The whole cottage leans to the right, and its left side has sunk. */
const lean = (x: number, y: number, z: number): Point => [
  x + Math.max(0, y - 1.6) * 0.1 + Math.max(0, y - 4.8) * 0.13 - Math.max(0, y - 7) * 0.12,
  y * (1 + 0.022 * x),
  z,
];

/** Shingles on a roof that sags in the middle. `at` gives the roof for a share across and up it. */
function shingles(
  part: Part,
  at: (across: number, up: number) => Point,
  long: number,
  rows: number,
  colours: readonly string[],
  detail: Detail,
  flip = false,
): void {
  part.add('wood', sheet(pick(detail, 14, 8, 4), pick(detail, 8, 5, 2), at, flip), {
    colour: '#5a3a2a',
  });
  if (detail === 2) {
    part.add(
      'wood',
      sheet(
        8,
        5,
        (u, v): Point => {
          const [x, y, z] = at(u, v);
          return [x, y + 0.08, z];
        },
        flip,
      ),
      {
        colour: (x, y, z) =>
          colours[Math.abs(Math.round(x * 3 + y * 5 + z)) % colours.length] as string,
      },
    );
    return;
  }
  const count = Math.round(long / pick(detail, 0.42, 0.7, 2));
  const levels = pick(detail, rows, Math.ceil(rows * 0.6), 3);
  for (let row = 0; row < levels; row++)
    for (let tile = 0; tile < count; tile++) {
      const shift = row % 2 ? 0.5 : 0;
      const [u0, u1] = [(tile + shift) / count, (tile + shift + 0.94) / count];
      if (u0 > 0.995) continue;
      const wave = 0.012 * bump(tile * 1.7, row * 2.3, 1);
      const [v0, v1] = [
        Math.max(0, row / levels - 0.012 + wave),
        Math.min(1, (row + 1.25) / levels),
      ];
      const top = Math.min(1, u1);
      const points = [at(u0, v0), at(top, v0), at(top, v1), at(u0, v1)] as [
        Point,
        Point,
        Point,
        Point,
      ];
      // The foot of each shingle rests on the row below it.
      const colour = colours[(tile * 7 + row * 3 + ((tile * row) % 5)) % colours.length] as string;
      const [a, b, c, d] = points.map(([x, y, z], corner): Point => [
        x,
        y + (corner < 2 ? 0.13 : 0.035),
        z,
      ]) as [Point, Point, Point, Point];
      const mix = (p: Point, q: Point, s: number): Point => [
        p[0] + (q[0] - p[0]) * s,
        p[1] + (q[1] - p[1]) * s,
        p[2] + (q[2] - p[2]) * s,
      ];
      part.add(
        'wood',
        sheet(1, 1, (u, v) => mix(mix(a, b, u), mix(d, c, u), v), flip),
        { colour, vary: 0.12 },
      );
      if (detail === 0)
        part.add(
          'wood',
          sheet(
            1,
            1,
            (u, v): Point => {
              const [x, y, z] = mix(a, b, u);
              return [x, y - 0.1 * (1 - v), z];
            },
            flip,
          ),
          { colour, vary: 0.12 },
        );
    }
}

function flowers(part: Part, [x, z]: Flat, count: number, spread: number, detail: Detail): void {
  for (let index = 0; index < pick(detail, count, Math.ceil(count / 2), 0); index++) {
    const [a, r] = [index * 2.4, spread * Math.sqrt((index + 0.5) / count)];
    const top: Point = [x + Math.sin(a) * r, 0.42 + ((index * 5) % 4) * 0.09, z + Math.cos(a) * r];
    bar(part, 'leaf', [top[0], 0.05, top[2]], top, 0.014, '#4c8a4a', 2);
    for (let petal = 0; petal < 5; petal++)
      part.add('cloth', new SphereGeometry(0.05, 6, 4), {
        at: [
          top[0] + Math.sin(petal * 1.26) * 0.06,
          top[1],
          top[2] + Math.cos(petal * 1.26) * 0.06,
        ],
        size: [1, 0.4, 1],
        colour: [ROSE, '#ffd24a', '#f4a0c0', '#fdfaf0'][index % 4] as string,
      });
    part.add('cloth', new SphereGeometry(0.035, 6, 4), {
      at: [top[0], top[1] + 0.02, top[2]],
      colour: '#e9a23c',
    });
  }
}

function toadstool(part: Part, at: Point, size: number, tilt: number, detail: Detail): void {
  const own = new Part();
  own.add(
    'matte',
    lathe(
      [
        [0.17, 0],
        [0.13, 0.25],
        [0.11, 0.5],
        [0.16, 0.62],
      ],
      pick(detail, 16, 10, 6),
    ),
    { colour: '#fdf6e4' },
  );
  own.add(
    'gloss',
    lathe(
      [
        [0, 0.55],
        [0.42, 0.52],
        [0.48, 0.6],
        [0.4, 0.78],
        [0.2, 0.92],
        [0, 0.96],
      ],
      pick(detail, 24, 14, 8),
    ),
    { colour: ROSE },
  );
  for (let dot = 0; dot < pick(detail, 9, 6, 0); dot++) {
    const a = dot * 2.4;
    const r = dot === 0 ? 0 : 0.2 + (dot % 3) * 0.08;
    own.add('matte', new SphereGeometry(0.055 + (dot % 2) * 0.02, 9, 6), {
      at: [Math.sin(a) * r, 0.95 - r * r * 1.35, Math.cos(a) * r],
      size: [1, 0.45, 1],
      colour: '#fdfaf0',
    });
  }
  part.join(own, { at, turn: [0, at[0], tilt], size });
}

function house(detail: Detail): Part {
  const part = new Part();
  shell(part, {
    from: [-SIDE, BACK],
    to: [SIDE, FRONT],
    high: 4.9,
    doors: [
      { at: WAYS[0], width: 1.9, top: 2.95 },
      { at: WAYS[1], width: 1.9, top: 2.6 },
    ],
    colour: (x, y, z) => new Color(PLASTER).multiplyScalar(0.93 + 0.1 * bump(x, y, z)),
    cell: pick(detail, 0.7, 1.2, 4),
  });
  // Stones at the foot of the walls.
  const stones = pick(detail, 0.62, 0.9, 4);
  const course = (
    at: (along: number) => Point,
    long: number,
    turn: number,
    gaps: readonly number[],
  ) => {
    for (let row = 0; row < 2; row++)
      for (let along = stones / 2 + (row * stones) / 2; along < long; along += stones) {
        const [x, , z] = at(along);
        if (gaps.some((gap) => Math.abs(gap - x) < 1.25)) continue;
        part.add('matte', rounded([stones * 0.94, 0.36, 0.26], 0.09, detail === 0 ? 1 : 2), {
          at: [x, 0.16 + row * 0.33, z],
          turn: [0, turn, 0.05 * Math.sin(along * 7 + row)],
          colour: row === Math.round(along) % 2 ? '#a39a8e' : '#b8ae9e',
          vary: 0.12,
        });
      }
  };
  course((a) => [-SIDE + a, 0, FRONT + 0.05], SIDE * 2, 0, WAYS);
  course((a) => [-SIDE + a, 0, BACK - 0.05], SIDE * 2, 0, []);
  for (const side of [-1, 1])
    course((a) => [side * (SIDE + 0.05), 0, BACK + a], FRONT - BACK, Math.PI / 2, []);
  // Crooked timbers over the plaster.
  const strut = (a: Point, b: Point, thick = 0.24) => {
    const own = new Part();
    bar(own, 'wood', a, b, thick * 0.62, TIMBER, 2);
    part.join(own);
  };
  const face = FRONT + 0.03;
  for (const [x0, x1] of [
    [-6.95, -6.8],
    [-5.75, -5.7],
    [-3.3, -3.2],
    [3.2, 3.25],
    [5.7, 5.8],
    [6.95, 6.85],
  ] as const)
    strut([x0, 0.6, face], [x1, 4.8, face]);
  strut([-6.95, 3.15, face], [6.95, 3.15, face]);
  strut([-6.95, 4.75, face], [6.95, 4.75, face]);
  strut([-1.15, 0.6, face], [-1.15, 3.15, face]);
  strut([1.15, 0.6, face], [1.15, 3.15, face]);
  strut([-3.2, 0.7, face], [-1.15, 1.6, face], 0.2);
  strut([3.2, 0.7, face], [1.15, 1.6, face], 0.2);
  strut([-6.8, 3.2, face], [-5.7, 4.7, face], 0.2);
  strut([6.8, 3.2, face], [5.7, 4.7, face], 0.2);
  const rear = BACK - 0.03;
  for (const x of [-6.95, -4.2, -1.4, 1.4, 4.2, 6.95]) strut([x, 0.6, rear], [x, 4.8, rear]);
  for (const y of [2.6, 4.75]) strut([-6.95, y, rear], [6.95, y, rear]);
  for (const [x0, x1] of [
    [-6.9, -4.2],
    [1.4, -1.4],
    [6.9, 4.2],
  ] as const)
    strut([x0, 0.7, rear], [x1, 2.6, rear], 0.2);
  for (const side of [-1, 1]) {
    const x = side * (SIDE + 0.03);
    for (const z of [BACK, -4.9, -2, 0.9, FRONT]) strut([x, 0.6, z], [x, 4.8, z]);
    for (const y of [2.7, 4.75]) strut([x, y, BACK], [x, y, FRONT]);
    strut([x, 0.7, BACK], [x, 2.7, -4.9], 0.2);
    strut([x, 0.7, FRONT], [x, 2.7, 0.9], 0.2);
    // The ends of the main roof, up to its ridge.
    part.add(
      'matte',
      sheet(pick(detail, 10, 6, 3), pick(detail, 5, 3, 1), (u, v): Point => {
        const z = side * (u - 0.5) * -(FRONT - BACK);
        return [side * SIDE, 4.85 + v * 4.5 * (1 - Math.abs(u - 0.5) * 2), z - 2];
      }),
      { colour: PLASTER },
    );
    strut([x, 4.8, BACK + 0.3], [x, 9.0, -2], 0.22);
    strut([x, 4.8, FRONT - 0.3], [x, 9.0, -2], 0.22);
    strut([x, 4.8, -2], [x, 9.1, -2], 0.22);
    windowOn(
      part,
      [side * (SIDE + 0.02), 5.3, -2.95],
      [0.8, 1.2],
      { frame: TIMBER, glass: '#ffd98a' },
      detail,
      (side * Math.PI) / 2,
    );
    windowOn(
      part,
      [side * (SIDE + 0.02), 5.3, -1.05],
      [0.8, 1.2],
      { frame: TIMBER, glass: '#ffd98a' },
      detail,
      (side * Math.PI) / 2,
    );
    for (const z of [-3.45, -0.55])
      windowOn(
        part,
        [side * (SIDE + 0.02), 1.3, z],
        [1.15, 1.15],
        { frame: TIMBER, glass: '#ffd98a' },
        detail,
        (side * Math.PI) / 2,
      );
  }
  for (const x of [-2.8, 0, 2.8])
    windowOn(
      part,
      [x, 3.0, BACK - 0.02],
      [1.1, 1.2],
      { frame: TIMBER, glass: '#ffd98a' },
      detail,
      Math.PI,
    );
  // The main roof. Its ridge sags, and its eaves curl up.
  const reds = ['#b8563c', '#a5472f', '#c8694a', '#94402c', '#bd6040'];
  const sag = (u: number) => -0.75 * Math.sin(u * Math.PI);
  for (const side of [-1, 1])
    shingles(
      part,
      (u, v) => {
        const across = side > 0 ? u : 1 - u;
        const x = -7.7 + across * 15.4;
        const curl = 0.42 * (1 - v) ** 3;
        const out = (1 - v) * 6.65;
        return [x, 4.35 + v * 5.0 + curl + sag(u) * (0.25 + 0.75 * v), -2 + side * out];
      },
      15.4,
      15,
      reds,
      detail,
    );
  part.add(
    'wood',
    tube(
      Array.from({ length: 9 }, (_, step): Point => [
        -7.75 + (step / 8) * 15.5,
        9.42 + sag(step / 8),
        -2,
      ]),
      0.17,
      detail,
    ),
    { colour: '#7d3524' },
  );
  // A tall gable over the front, with the name and a round window.
  const peak = 9.0;
  const [gz, half] = [FRONT + 0.75, 3.1];
  part.add(
    'matte',
    sheet(pick(detail, 12, 8, 4), pick(detail, 8, 5, 2), (u, v): Point => [
      (u - 0.5) * 2 * half * (1 - v),
      4.3 + v * (peak - 4.3),
      gz,
    ]),
    { colour: PLASTER },
  );
  part.box('matte', [half * 2, 0.5, 0.8], { at: [0, 4.5, gz - 0.4], colour: PLASTER });
  part.add('wood', rounded([half * 2 + 0.5, 0.26, 1.0], 0.05, detail), {
    at: [0, 4.22, gz - 0.35],
    colour: TIMBER,
  });
  for (const x of [-2.7, 2.7]) strut([x, 3.2, FRONT + 0.05], [x, 4.15, gz - 0.05], 0.22);
  strut([-1.6, 6.45, gz + 0.02], [1.6, 6.45, gz + 0.02], 0.2);
  strut([-2.5, 4.4, gz + 0.02], [-1.0, 6.4, gz + 0.02], 0.2);
  strut([2.5, 4.4, gz + 0.02], [1.0, 6.4, gz + 0.02], 0.2);
  for (const side of [-1, 1])
    shingles(
      part,
      (u, v) => {
        // From the front edge back until it is under the main roof.
        const along = side > 0 ? u : 1 - u;
        const z = gz + 0.45 - along * 5.6;
        const curl = 0.35 * (1 - v) ** 3;
        return [
          side * (1 - v) * (half + 0.55),
          3.95 + v * (peak - 3.7) + curl - 0.25 * Math.sin(along * Math.PI) * v,
          z,
        ];
      },
      5.6,
      13,
      ['#4f8a84', '#3f7670', '#62a098', '#48807a'],
      detail,
    );
  part.add(
    'wood',
    tube(
      [
        [0, peak + 0.3, gz + 0.5],
        [0, peak + 0.12, gz - 2],
        [0, peak + 0.3, gz - 5],
      ],
      0.14,
      detail,
    ),
    { colour: '#2f5c57' },
  );
  for (const side of [-1, 1])
    strut([side * (half + 0.5), 4.15, gz + 0.42], [0, peak + 0.15, gz + 0.42], 0.24);
  part.add('gloss', new CylinderGeometry(0.72, 0.72, 0.12, pick(detail, 32, 18, 9)), {
    at: [0, 7.3, gz + 0.02],
    turn: [Math.PI / 2, 0, 0],
    colour: TIMBER,
  });
  part.add('bulb', new CylinderGeometry(0.58, 0.58, 0.16, pick(detail, 32, 18, 9)), {
    at: [0, 7.3, gz + 0.02],
    turn: [Math.PI / 2, 0, 0],
    colour: '#ffd98a',
  });
  part.box('gloss', [0.07, 1.2, 0.05], { at: [0, 7.3, gz + 0.11], colour: TIMBER });
  part.box('gloss', [1.2, 0.07, 0.05], { at: [0, 7.3, gz + 0.112], colour: TIMBER });
  part.add('wood', rounded([4.3, 1.45, 0.14], 0.06, detail), {
    at: [0, 5.35, gz + 0.16],
    turn: [0, 0, 0.05],
    colour: '#8a5530',
  });
  const words = new Part();
  lettering(
    words,
    'TILTED',
    { at: [0, 0.32, 0], height: 0.5, colour: '#fff0c8', material: 'bulb' },
    detail,
  );
  lettering(
    words,
    'COTTAGE',
    { at: [0, -0.34, 0], height: 0.5, colour: '#fff0c8', material: 'bulb' },
    detail,
  );
  part.join(words, { at: [0, 5.35, gz + 0.28], turn: [0, 0, 0.05] });
  // The doors, each with an arch of stones and a lamp.
  WAYS.forEach((x, way) => {
    const top = way === 0 ? 2.95 : 2.6;
    const rise = top - 1.0;
    const count = pick(detail, 11, 9, 6);
    for (let stone = 0; stone < count; stone++) {
      const a = ((stone + 0.5) / count) * Math.PI;
      part.add('matte', rounded([0.36, 0.42, 0.42], 0.07, detail === 0 ? 1 : 2), {
        at: [x + Math.cos(a) * 1.2, 1.05 + Math.sin(a) * rise, FRONT + 0.1],
        turn: [0, 0, a - Math.PI / 2],
        colour: stone % 2 ? '#b8ae9e' : '#a39a8e',
        vary: 0.1,
      });
    }
    for (const side of [-1, 1])
      for (let stone = 0; stone < 3; stone++)
        part.add('matte', rounded([0.4, 0.36, 0.42], 0.07, detail === 0 ? 1 : 2), {
          at: [x + side * 1.2, 0.2 + stone * 0.36, FRONT + 0.1],
          colour: stone % 2 ? '#b8ae9e' : '#a39a8e',
          vary: 0.1,
        });
    const out = x + (way === 0 ? 1.75 : -1.75);
    bar(part, 'metal', [out, 2.75, FRONT], [out, 2.75, FRONT + 0.4], 0.03, '#3a3f45', 2);
    part.add('bulb', new SphereGeometry(0.15, ...round(detail)), {
      at: [out, 2.5, FRONT + 0.4],
      colour: '#ffe2a0',
    });
    part.add('metal', new ConeGeometry(0.2, 0.16, 8), {
      at: [out, 2.68, FRONT + 0.4],
      colour: '#3a3f45',
    });
  });
  for (const x of [-2.15, 2.15])
    windowOn(
      part,
      [x, 1.65, FRONT + 0.02],
      [1.1, 1.2],
      { frame: TIMBER, glass: '#ffd98a' },
      detail,
    );
  for (const x of [-2.15, 2.15]) {
    part.add('wood', rounded([1.35, 0.28, 0.34], 0.05, detail), {
      at: [x, 1.38, FRONT + 0.32],
      colour: ROSE,
    });
    for (let bloom = 0; bloom < pick(detail, 9, 6, 0); bloom++)
      part.add('cloth', new SphereGeometry(0.09, 8, 6), {
        at: [
          x - 0.52 + bloom * pick(detail, 0.13, 0.2, 1),
          1.58 + (bloom % 2) * 0.07,
          FRONT + 0.32 + (bloom % 3) * 0.05,
        ],
        colour: ['#ffd24a', '#fdfaf0', '#f4a0c0'][bloom % 3] as string,
      });
  }
  // A chimney that bends twice on its way up.
  const bricks = pick(detail, 15, 10, 4);
  for (let row = 0; row < bricks; row++) {
    const v = row / bricks;
    part.add(
      'matte',
      rounded([1.15 - v * 0.25, (4.4 / bricks) * 0.96, 1.0 - v * 0.2], 0.05, detail === 0 ? 1 : 2),
      {
        at: [
          -4.5 + Math.sin(v * 5) * 0.32,
          6.3 + v * 4.4 + 2.2 / bricks,
          -3.6 + Math.sin(v * 4) * 0.12,
        ],
        turn: [0, row * 0.09, Math.cos(v * 5) * -0.2],
        colour: row % 2 ? BRICK : '#a04c34',
        vary: 0.08,
      },
    );
  }
  for (const x of [-4.98, -4.6])
    part.add(
      'matte',
      lathe(
        [
          [0.17, 0],
          [0.13, 0.35],
          [0.18, 0.42],
          [0.1, 0.42],
        ],
        pick(detail, 12, 8, 5),
      ),
      { at: [x, 10.7, -3.7], colour: '#d98a5a' },
    );
  // Moss and ivy.
  for (let index = 0; index < pick(detail, 90, 45, 0); index++) {
    const v = (index * 0.618) % 1;
    part.add('leaf', new SphereGeometry(0.13, 6, 4), {
      at: [6.2 + 0.7 * Math.sin(index * 2.1) * (1 - v * 0.6), 0.2 + v * 4.3, FRONT + 0.12],
      turn: [0.3, index, 0.2],
      size: [1, 1, 0.45],
      colour: index % 3 ? '#5f8f48' : MOSS,
      vary: 0.15,
    });
  }
  return bent(part, lean);
}

function outside(detail: Detail): Part {
  const part = house(detail);
  darkness(part, [-6.62, 0.015, -7.65], [6.62, 4.5, FRONT - 0.05]);
  forecourt(part, HALF, FRONT, WAYS, '#8fae62', '#b9ab94', detail);
  toadstool(part, [-1.5, 0.08, 7.0], 1.5, 0.16, detail);
  toadstool(part, [-0.5, 0.08, 7.5], 0.9, -0.2, detail);
  toadstool(part, [7.6, 0.08, 5.6], 1.2, -0.14, detail);
  toadstool(part, [-7.6, 0.08, 6.9], 1.0, 0.2, detail);
  flowers(part, [1.4, 7.4], 22, 0.8, detail);
  flowers(part, [-7.4, 5.4], 18, 0.75, detail);
  flowers(part, [7.3, 7.3], 16, 0.7, detail);
  flowers(part, [-2.1, 5.2], 12, 0.55, detail);
  flowers(part, [2.1, 5.2], 12, 0.55, detail);
  // A crooked signpost with a watering can.
  bar(part, 'wood', [0.35, 0, 6.6], [0.6, 2.3, 6.6], 0.08, TIMBER, detail);
  for (const [y, turn, colour] of [
    [2.0, 0.16, ROSE],
    [1.55, -0.2, TEAL],
  ] as const)
    part.add('wood', rounded([1.2, 0.32, 0.07], 0.03, detail), {
      at: [0.58 + turn, y, 6.7],
      turn: [0, 0, turn],
      colour,
    });
  const runs: Flat[][] = [
    ...frontRuns(HALF[0], HALF[1], WAYS, 0.95),
    [HALF, [HALF[0], FRONT + 0.6]],
    [
      [-HALF[0], HALF[1]],
      [-HALF[0], FRONT + 0.6],
    ],
  ];
  railings(
    part,
    runs.map((run) => run.map(([x, z]): Point => [x, 0, z])),
    detail,
  );
  WAYS.forEach((x, index) => archway(part, [x, 0, HALF[1]], index === 0, detail));
  return part;
}

/** A bear asleep on its back in a nightcap, under a patchwork quilt. */
function bear(part: Part, detail: Detail): void {
  const fur = '#a8703e';
  shape(
    part,
    'skin',
    blend(
      0.08,
      egg([0.42, 0.22, 0], [0.27, 0.25, 0.27]),
      egg([0.36, 0.34, 0], [0.13, 0.17, 0.13]),
      ball([0.55, 0.36, 0.22], 0.085),
      ball([0.55, 0.36, -0.22], 0.085),
      egg([-0.05, 0.08, 0], [0.42, 0.24, 0.42]),
      limb([0.05, 0.2, 0.4], [-0.25, 0.32, 0.22], 0.1, 0.1),
      limb([0.05, 0.2, -0.4], [-0.25, 0.32, -0.22], 0.1, 0.1),
    ),
    [-0.6, -0.2, -0.6],
    [0.85, 0.65, 0.6],
    0.042,
    detail,
    (x, y, z) => (x < 0.42 && x > 0.2 && y > 0.36 && Math.abs(z) < 0.14 ? '#e2b98a' : fur),
  );
  part.add('gloss', new SphereGeometry(0.05, 12, 8), {
    at: [0.36, 0.52, 0],
    size: [1.2, 0.7, 1.3],
    colour: '#2a1d18',
  });
  for (const z of [-0.11, 0.11])
    part.add('gloss', new TorusGeometry(0.035, 0.009, 5, 10, Math.PI), {
      at: [0.5, 0.445, z],
      turn: [Math.PI / 2, 0, Math.PI / 2],
      colour: '#2a1d18',
    });
  part.add(
    'cloth',
    lathe(
      [
        [0.27, 0],
        [0.24, 0.12],
        [0.15, 0.3],
        [0.05, 0.46],
        [0, 0.5],
      ],
      pick(detail, 18, 12, 7),
    ),
    { at: [0.55, 0.22, 0], turn: [0, 0, -1.35], colour: '#4f6fb4' },
  );
  part.add('cloth', new TorusGeometry(0.26, 0.045, 7, pick(detail, 22, 14, 8)), {
    at: [0.57, 0.225, 0],
    turn: [0, Math.PI / 2 - 0.1, 0],
    colour: '#fdfaf0',
  });
  part.add('cloth', new SphereGeometry(0.07, 9, 7), { at: [1.02, 0.32, 0], colour: '#fdfaf0' });
  // The quilt is made of patches that follow the shape of the bear.
  const [rows, columns] = [6, 7];
  const quilt = (u: number, v: number): Point => {
    const [x, z] = [-0.78 + u * 0.72, (0.5 - v) * 1.4];
    const hump = 0.42 * Math.exp(-((z / 0.38) ** 2)) * Math.exp(-(((x + 0.1) / 0.55) ** 2));
    return [x, 0.02 + hump - Math.max(0, Math.abs(z) - 0.6) * 1.6, z];
  };
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++)
      part.add(
        'cloth',
        sheet(pick(detail, 4, 2, 1), pick(detail, 4, 2, 1), (u, v) =>
          quilt((row + u) / rows, (column + v) / columns),
        ),
        {
          colour: [ROSE, '#f4ecd8', TEAL, '#e9b65c', '#7a86c4'][
            (row * 3 + column * 2) % 5
          ] as string,
        },
      );
}

function build(detail: Detail): Parts {
  const outer = {
    static: outside(detail),
    weathercock: make((part) => {
      bar(part, 'metal', [0, -2.4, 0], [0, 0.5, 0], 0.045, '#3a3f45', 1);
      bar(part, 'gold', [-0.7, 0, 0], [0.7, 0, 0], 0.03, '#e2a93b', 1);
      part.add('gold', new ConeGeometry(0.12, 0.28, 8), {
        at: [0.8, 0, 0],
        turn: [0, 0, -Math.PI / 2],
        colour: '#e2a93b',
      });
      shape(
        part,
        'gold',
        blend(
          0.08,
          egg([0, 0.62, 0], [0.32, 0.2, 0.09]),
          limb([0.2, 0.7, 0], [0.34, 0.98, 0], 0.11, 0.08),
          ball([0.36, 1.02, 0], 0.1),
          limb([-0.22, 0.7, 0], [-0.5, 1.0, 0], 0.1, 0.05),
          limb([-0.22, 0.66, 0], [-0.58, 0.82, 0], 0.09, 0.04),
        ),
        [-0.75, 0.35, -0.2],
        [0.6, 1.25, 0.2],
        0.05,
        detail,
        '#e2a93b',
      );
      part.add('gold', new ConeGeometry(0.045, 0.14, 7), {
        at: [0.5, 1.01, 0],
        turn: [0, 0, -Math.PI / 2],
        colour: '#d98a3a',
      });
      for (const x of [0.3, 0.37, 0.43])
        part.add('gloss', new SphereGeometry(0.045, 8, 6), { at: [x, 1.13, 0], colour: ROSE });
    }),
    smoke: make((part) => {
      for (const [x, y, size] of [
        [0, 0.6, 0.24],
        [0.22, 1.0, 0.32],
        [0.1, 1.5, 0.38],
      ] as const)
        part.add('cloth', new SphereGeometry(size, ...round(detail)), {
          at: [x, y, 0],
          colour: '#f0ece6',
        });
    }),
  };
  if (detail === 2)
    return {
      ...outer,
      ...Object.fromEntries(
        ['', '-ball', '-lamp', '-pendulum', '-bear', '-rocker'].map((name) => [
          `inside${name}`,
          speck(),
        ]),
      ),
    };
  return {
    ...outer,
    inside: inside(detail),
    'inside-ball': make((part) =>
      part.add('gloss', new SphereGeometry(0.1, ...round(detail)), {
        colour: (_x, y) => (Math.abs(y) < 0.03 ? '#fdfaf0' : ROSE),
      }),
    ),
    // A lamp hangs straight down, whatever the room does.
    'inside-lamp': make((part) => {
      bar(part, 'metal', [0, 0, 0], [0, -0.95, 0], 0.014, '#3a3f45', 1);
      part.add('gloss', new ConeGeometry(0.3, 0.24, pick(detail, 22, 12, 7), 1, true), {
        at: [0, -0.98, 0],
        colour: TEAL,
      });
      part.add('bulb', new SphereGeometry(0.13, ...round(detail)), {
        at: [0, -1.1, 0],
        colour: '#ffe9b0',
      });
    }),
    'inside-pendulum': make((part) => {
      bar(part, 'gold', [0, 0, 0], [0, -0.75, 0], 0.012, '#e2a93b', 1);
      part.add('gold', new CylinderGeometry(0.1, 0.1, 0.025, 18), {
        at: [0, -0.78, 0],
        turn: [Math.PI / 2, 0, 0],
        colour: '#e2a93b',
      });
    }),
    'inside-bear': lit([5.5, 1.8, -6.2], (part) => bear(part, detail)),
    'inside-rocker': lit([0.2, 0.3, 1.9], (part) => chair(part, detail, '#c98a52', true)),
  };
}

export default { build, shading: 0.6 } satisfies ModelSource;
