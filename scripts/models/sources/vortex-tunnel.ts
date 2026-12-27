import {
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import {
  blocks,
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
} from '../kit/explore-rooms.ts';
import { archway, bar, bulb, lathe, railings, rounded, sheet, tube } from '../kit/fairground.ts';
import { character } from '../kit/figures.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts } from '../kit/part.ts';
import { darkness, definitionFor, lightUp } from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { lettering, plaque, star } from '../kit/round.ts';
import { ball, blend, egg, limb } from '../kit/sculpt.ts';
import { frontRuns } from '../kit/station.ts';

type Point = [number, number, number];
type Flat = [number, number];

const { motion } = definitionFor('vortex-tunnel', 'walk-through');
const HALF: Flat = [7.2, 11.7];
const WAYS = [-3, 3] as const;
const HIGH = 5;
const FRONT = 6.65;
const BACK = -11.25;
const FLOOR = 0.1;
const DECK = 0.9;
/** The middle of the turning tunnel, and its size. */
const HUB: Flat = [-3.3, 2.55];
const ROUND = 2.35;
const NIGHT = '#241a4d';
const VIOLET = '#6b4fd0';
const CREAM = '#fff3dc';
const TEAL = '#3fd8cf';
const PINK = '#ff7fb6';
const GOLD = '#ffc857';

const LAMPS: readonly Lamp[] = [
  { at: [-5, 3.8, 4], colour: '#ff9ccb', reach: 5, power: 1 },
  { at: [-1.4, 3.4, 4.2], colour: '#7fe6ff', reach: 4.4, power: 0.95 },
  { at: [-3.3, 3.6, -2.5], colour: '#b9a4ff', reach: 5.4, power: 1 },
  { at: [-5, 3.4, -9], colour: '#7fe6ff', reach: 4.6, power: 1 },
  { at: [0.4, 3.8, -8.6], colour: '#ffd79a', reach: 4.8, power: 1.05 },
  { at: [4.9, 3.4, -8.8], colour: '#ff9ccb', reach: 4.4, power: 0.95 },
  { at: [4.6, 3.6, -4.6], colour: '#7fe6ff', reach: 4.8, power: 1 },
  { at: [2.2, 4, -2.2], colour: '#ffd79a', reach: 4.6, power: 1 },
  { at: [3.4, 3.6, 2.2], colour: '#c9a8ff', reach: 5, power: 1.05 },
  { at: [2.2, 2.8, 4.9], colour: '#9dffb0', reach: 3.4, power: 0.7 },
];
const AMBIENT = '#8f8fc0';
const lit = lamplit(LAMPS, AMBIENT);

const ball2 = (detail: Detail) =>
  [pick(detail, 26, 14, 8), pick(detail, 18, 10, 6)] as [number, number];

/** Curved arms, like a sweet, that face +Z. */
function swirl(
  part: Part,
  radius: number,
  colours: readonly string[],
  twist: number,
  detail: Detail,
  material: 'gloss' | 'matte' = 'matte',
): void {
  const arms = colours.length;
  colours.forEach((colour, arm) =>
    part.add(
      material,
      sheet(pick(detail, 4, 2, 1), pick(detail, 16, 9, 5), (u, v): Point => {
        const far = Math.max(0.001, v) * radius;
        const angle = -((arm + u) / arms) * Math.PI * 2 + twist * v;
        return [Math.sin(-angle) * far, Math.cos(-angle) * far, 0];
      }),
      { colour },
    ),
  );
}

/** A disc on the wall with curved arms and a bright rim. Its pattern is calm, and it turns slowly. */
function wheel(part: Part, radius: number, colours: readonly string[], detail: Detail): void {
  part.add('gloss', new CylinderGeometry(radius, radius, 0.1, pick(detail, 48, 28, 14)), {
    at: [0, 0, -0.06],
    turn: [Math.PI / 2, 0, 0],
    colour: NIGHT,
  });
  swirl(part, radius * 0.97, colours, 2.6, detail);
  part.add(
    'gold',
    new TorusGeometry(radius, 0.06, pick(detail, 8, 5, 3), pick(detail, 52, 28, 14)),
    {
      colour: GOLD,
    },
  );
  part.add('glow', new SphereGeometry(radius * 0.09, ...ball2(detail)), {
    size: [1, 1, 0.5],
    colour: CREAM,
  });
}

/** Stripes that wind along the inside of a tunnel, and stars between them. */
function tunnel(part: Part, detail: Detail): void {
  const long = 7.66;
  const bands = ['#2b2160', '#5a43b8', '#2b2160', '#2c8f9b', '#2b2160', '#b04f8f'];
  bands.forEach((colour, band) =>
    part.add(
      'matte',
      sheet(
        pick(detail, 9, 5, 2),
        pick(detail, 26, 14, 4),
        (u, v): Point => {
          const angle = ((band + u) / bands.length) * Math.PI * 2 + v * 2.4;
          return [Math.cos(angle) * ROUND, Math.sin(angle) * ROUND, (v - 0.5) * long];
        },
        true,
      ),
      { colour },
    ),
  );
  const stars = pick(detail, 90, 60, 0);
  const pointed = plaque(star(5, 0.11, 0.05), 0.02, 1);
  for (let index = 0; index < stars; index++) {
    const angle = index * 2.399;
    const at: Point = [
      Math.cos(angle) * (ROUND - 0.03),
      Math.sin(angle) * (ROUND - 0.03),
      (((index * 0.7549) % 1) - 0.5) * (long - 0.4),
    ];
    const colour = [CREAM, GOLD, '#9ff4ff', '#ffc2dd'][index % 4] as string;
    if (index % 3 === 0) {
      const own = new Part().add('glow', pointed, { turn: [0, -Math.PI / 2, 0], colour });
      part.join(own, { at, turn: [0, 0, angle], size: 1 + (index % 4) * 0.25 });
    } else part.add('glow', new SphereGeometry(0.025 + (index % 3) * 0.01, 6, 4), { at, colour });
  }
  // Small worlds stand on the wall of the tunnel and go round with it.
  const worlds: readonly (readonly [number, number, string])[] = [
    [0.4, -2.6, '#ff9d5c'],
    [1.9, -0.9, TEAL],
    [3.3, 0.8, PINK],
    [4.6, 2.4, GOLD],
    [5.6, -0.2, '#9d8bff'],
  ];
  for (const [angle, z, colour] of worlds)
    part.add('gloss', new SphereGeometry(0.17, ...ball2(detail)), {
      at: [Math.cos(angle) * (ROUND - 0.09), Math.sin(angle) * (ROUND - 0.09), z],
      colour: (_x, y) => new Color(colour).multiplyScalar(0.85 + 0.25 * Math.sin(y * 30)),
    });
}

/** A wall with a round hole in it, seen from one side. */
function roundHole(part: Part, z: number, facing: 1 | -1, detail: Detail): void {
  const [left, right] = [-6.6, 0];
  const radius = ROUND - 0.06;
  part.add(
    'matte',
    sheet(pick(detail, 64, 36, 16), pick(detail, 5, 3, 1), (u, v): Point => {
      const angle = u * Math.PI * 2 * facing;
      const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
      const across = dx > 0 ? (right - HUB[0]) / dx : dx < 0 ? (left - HUB[0]) / dx : Infinity;
      const up = dy > 0 ? (HIGH - HUB[1]) / dy : dy < 0 ? -HUB[1] / dy : Infinity;
      const far = radius + (Math.max(radius, Math.min(across, up)) - radius) * v;
      return [HUB[0] + dx * far, HUB[1] + dy * far, z];
    }),
    { colour: '#4a3a94' },
  );
  for (const [grow, thick, colour, material] of [
    [0.02, 0.1, GOLD, 'gold'],
    [0.2, 0.035, TEAL, 'glow'],
  ] as const)
    part.add(
      material,
      new TorusGeometry(ROUND + grow, thick, pick(detail, 9, 6, 4), pick(detail, 60, 32, 14)),
      { at: [HUB[0], HUB[1], z + facing * 0.02], colour },
    );
}

/** The bridge stays level and still. Its rails and a line of lamps give the eyes something to hold. */
function bridge(part: Part, detail: Detail): void {
  const [x, wide] = [-3.3, 1.7];
  const deck: readonly Flat[] = [
    [3, FLOOR],
    [1.2, DECK],
    [-6.2, DECK],
    [-8, FLOOR],
  ];
  deck.slice(1).forEach(([z1, y1], index) => {
    const [z0, y0] = deck[index] as Flat;
    const steps = Math.max(1, Math.round((z0 - z1) / pick(detail, 0.3, 0.45, 3)));
    const lean = Math.atan2(y1 - y0, z0 - z1);
    for (let step = 0; step < steps; step++) {
      const share = (step + 0.5) / steps;
      part.box(
        'wood',
        [wide, 0.07, (z0 - z1) / steps - 0.015],
        {
          at: [x, y0 + (y1 - y0) * share - 0.036, z0 + (z1 - z0) * share],
          turn: [lean, 0, 0],
          colour: '#c9a27a',
          vary: 0.1,
        },
        0.9,
      );
    }
    for (const side of [-1, 1]) {
      const out = x + side * 0.9;
      const run = (lift: number, thick: number, colour: string, material: 'gold' | 'glow') =>
        bar(part, material, [out, y0 + lift, z0], [out, y1 + lift, z1], thick, colour, detail);
      run(1.05, 0.045, GOLD, 'gold');
      run(0.55, 0.025, GOLD, 'gold');
      run(0.05, 0.03, CREAM, 'glow');
      // The side of the bridge, as far down as the floor of each room.
      part.box(
        'metal',
        [0.08, 0.16, Math.hypot(z0 - z1, y1 - y0)],
        {
          at: [out, (y0 + y1) / 2 - 0.06, (z0 + z1) / 2],
          turn: [lean, 0, 0],
          colour: '#5b4b9c',
        },
        0.8,
      );
    }
  });
  const height = (z: number) =>
    z > 1.2 ? FLOOR + ((3 - z) / 1.8) * 0.8 : z < -6.2 ? FLOOR + ((z + 8) / 1.8) * 0.8 : DECK;
  const posts = pick(detail, 12, 12, 3);
  for (let post = 0; post < posts; post++) {
    const z = 2.97 - (post * 10.94) / (posts - 1);
    const y = height(z);
    for (const side of [-1, 1]) {
      bar(part, 'gold', [x + side * 0.9, y, z], [x + side * 0.9, y + 1.05, z], 0.03, GOLD, 1);
      part.add('glow', new SphereGeometry(0.06, 9, 6), {
        at: [x + side * 0.9, y + 1.12, z],
        colour: CREAM,
      });
    }
  }
  // What holds the ends of the bridge up.
  for (const [z0, z1] of [
    [1.6, 1.3],
    [-6.3, -6.6],
  ] as const)
    part.box('metal', [1.7, 0.55, z0 - z1], {
      at: [x, 0.37, (z0 + z1) / 2],
      colour: '#3a2f74',
    });
}

function planet(
  part: Part,
  radius: number,
  [one, other]: readonly [string, string],
  detail: Detail,
  hoop?: string,
): void {
  part.add('gloss', new SphereGeometry(radius, pick(detail, 32, 18, 10), pick(detail, 24, 13, 7)), {
    colour: (x, y, z) =>
      new Color(one).lerp(
        new Color(other),
        0.5 + 0.5 * Math.sin((y / radius) * 9 + Math.sin(x * 3 + z * 2) * 0.7),
      ),
  });
  if (!hoop) return;
  for (const [grow, wide, colour] of [
    [1.45, 0.16, hoop],
    [1.78, 0.1, CREAM],
  ] as const)
    part.add(
      'gloss',
      new TorusGeometry(radius * grow, radius * wide, 6, pick(detail, 48, 26, 14)),
      { turn: [Math.PI / 2 - 0.35, 0.12, 0], size: [1, 1, 0.16], colour },
    );
}

/** A toy rocket with a round window, that stands on three fins. */
function rocket(part: Part, [x, y, z]: Point, size: number, detail: Detail, tint: string): void {
  const own = new Part();
  own.add(
    'gloss',
    lathe(
      [
        [0.16, 0.22],
        [0.27, 0.34],
        [0.34, 0.7],
        [0.32, 1.1],
        [0.22, 1.45],
        [0, 1.72],
      ],
      pick(detail, 24, 14, 8),
    ),
    { colour: (_x, high) => (high > 1.22 * size ? tint : CREAM) },
  );
  own.add(
    'gloss',
    lathe(
      [
        [0.2, 1.42],
        [0.225, 1.45],
        [0.13, 1.6],
        [0, 1.76],
      ],
      pick(detail, 24, 14, 8),
    ),
    {
      colour: tint,
    },
  );
  own.add('metal', new CylinderGeometry(0.14, 0.2, 0.14, pick(detail, 18, 10, 6)), {
    at: [0, 0.17, 0],
    colour: '#6d7480',
  });
  own.add('gold', new TorusGeometry(0.125, 0.03, 6, pick(detail, 20, 12, 8)), {
    at: [0, 0.98, 0.33],
    turn: [0.05, 0, 0],
    colour: GOLD,
  });
  own.add('bulb', new CylinderGeometry(0.115, 0.115, 0.04, pick(detail, 18, 10, 6)), {
    at: [0, 0.98, 0.325],
    turn: [Math.PI / 2, 0, 0],
    colour: '#bff4ff',
  });
  for (let fin = 0; fin < 3; fin++) {
    const angle = (fin / 3) * Math.PI * 2 + Math.PI;
    const blade = new Part().add('gloss', new BoxGeometry(0.05, 0.62, 0.3, 1, 3, 2), {
      at: [0, 0.31, 0.42],
      turn: [-0.35, 0, 0],
      colour: tint,
    });
    own.join(blade, { turn: [0, angle, 0] });
  }
  part.join(own, { at: [x, y, z], size });
}

/** A friendly green visitor from far away, who waves. */
function alien(part: Part, detail: Detail): void {
  shape(
    part,
    'skin',
    blend(
      0.1,
      egg([0, 0.62, 0], [0.24, 0.34, 0.2]),
      egg([0, 1.16, 0], [0.34, 0.27, 0.26]),
      limb([-0.1, 0.35, 0], [-0.14, 0.05, 0.04], 0.09, 0.08),
      limb([0.1, 0.35, 0], [0.14, 0.05, 0.04], 0.09, 0.08),
      limb([0.2, 0.75, 0], [0.42, 0.85, 0.08], 0.06, 0.05),
      limb([0.42, 0.85, 0.08], [0.52, 1.12, 0.12], 0.05, 0.075),
      limb([-0.2, 0.75, 0], [-0.4, 0.52, 0.12], 0.06, 0.065),
      limb([-0.1, 1.38, 0], [-0.17, 1.6, 0], 0.025, 0.02),
      limb([0.1, 1.38, 0], [0.17, 1.6, 0], 0.025, 0.02),
      ball([-0.17, 1.62, 0], 0.055),
      ball([0.17, 1.62, 0], 0.055),
    ),
    [-0.7, -0.08, -0.35],
    [0.7, 1.75, 0.35],
    0.045,
    detail,
    (_x, y, z) => (y > 0.38 && y < 0.88 && z > 0.12 ? '#c9f59a' : y > 1.56 ? '#ffd35c' : '#8fe868'),
  );
  for (const [x, y, size] of [
    [-0.15, 1.2, 0.09],
    [0.15, 1.2, 0.09],
    [0, 1.31, 0.075],
  ] as const) {
    part.add('gloss', new SphereGeometry(size, 14, 10), { at: [x, y, 0.2], colour: '#fdfdf8' });
    part.add('gloss', new SphereGeometry(size * 0.5, 10, 7), {
      at: [x, y, 0.2 + size * 0.68],
      colour: '#22252b',
    });
  }
  part.add('gloss', new TorusGeometry(0.1, 0.018, 6, 14, Math.PI), {
    at: [0, 1.07, 0.235],
    turn: [-0.2, 0, Math.PI],
    colour: '#2d6b2a',
  });
}

/** Rings on the floor and stars on the ceiling. */
function heavens(part: Part, detail: Detail): void {
  const dots = pick(detail, 150, 80, 0);
  for (let index = 0; index < dots; index++) {
    const x = -6.4 + ((index * 0.7549) % 1) * 12.8;
    const z = -10.9 + ((index * 0.5698) % 1) * 17.2;
    // The turning tunnel hides the ceiling behind it.
    if (x < 0 && z > -6.6 && z < 1.6) continue;
    part.add('glow', new SphereGeometry(0.022 + (index % 4) * 0.01, 5, 4), {
      at: [x, HIGH - 0.01, z],
      colour: [CREAM, '#9ff4ff', '#ffc2dd', GOLD][index % 4] as string,
    });
  }
}

function rug(part: Part, [x, z]: Flat, radius: number, colours: readonly string[], detail: Detail) {
  const own = new Part();
  swirl(own, radius, colours, 1.9, detail);
  part.join(own, { at: [x, FLOOR + 0.012, z], turn: [-Math.PI / 2, 0, 0] });
  part.add('glow', new TorusGeometry(radius, 0.03, 5, pick(detail, 52, 28, 14)), {
    at: [x, FLOOR + 0.01, z],
    turn: [Math.PI / 2, 0, 0],
    colour: TEAL,
  });
}

/** A round window on to space, set in a wall. It faces +Z before it is turned. */
function porthole(part: Part, at: Point, turn: number, size: number, detail: Detail): void {
  const own = new Part();
  own.add('gloss', new CylinderGeometry(1, 1, 0.06, pick(detail, 36, 20, 10)), {
    turn: [Math.PI / 2, 0, 0],
    colour: '#120c30',
  });
  own.add('gold', new TorusGeometry(1.02, 0.09, pick(detail, 9, 6, 4), pick(detail, 40, 22, 10)), {
    at: [0, 0, 0.03],
    colour: GOLD,
  });
  own.add('gloss', new SphereGeometry(0.42, ...ball2(detail)), {
    at: [0.25, -0.2, 0.04],
    size: [1, 1, 0.25],
    colour: (_x, y) => (Math.sin(y * 16) > 0 ? '#ff9d5c' : '#ffc58f'),
  });
  own.add('gloss', new SphereGeometry(0.16, ...ball2(detail)), {
    at: [-0.45, 0.4, 0.04],
    size: [1, 1, 0.3],
    colour: TEAL,
  });
  for (let index = 0; index < pick(detail, 22, 12, 0); index++) {
    const [a, r] = [index * 2.4, Math.sqrt((index + 0.5) / 22) * 0.88];
    own.add('glow', new SphereGeometry(0.018 + (index % 3) * 0.008, 5, 4), {
      at: [Math.sin(a) * r, Math.cos(a) * r, 0.035],
      colour: CREAM,
    });
  }
  for (let bolt = 0; bolt < pick(detail, 8, 8, 0); bolt++)
    own.add('gold', new SphereGeometry(0.045, 8, 5), {
      at: [Math.sin(bolt * 0.785) * 1.02, Math.cos(bolt * 0.785) * 1.02, 0.115],
      colour: '#fff0b8',
    });
  part.join(own, { at, turn: [0, turn, 0], size });
}

function inside(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.45, 0.9, 3);
  ground(part, [-6.6, -11.1], [6.6, 6.5], FLOOR, mottled('#4b4290', '#3b3379', 0.8), cell);
  ground(part, [-6.6, -11.1], [6.6, 6.5], HIGH, mottled('#3b3179', '#2b2360', 0.7), cell * 1.4, {
    isDown: true,
  });
  const { wall, walls } = tallWalls(motion);
  blocks(
    part,
    // The two walls at the ends of the tunnel have round holes, made below.
    {
      wall,
      walls: walls.filter(
        ({ from, to }) =>
          !(from[1] === to[1] && to[0] <= 0 && (from[1] === 1.5 || from[1] === -6.5)),
      ),
    },
    {
      colour: (_x, y) => {
        if (y < 0.3) return new Color('#2a2358');
        return new Color('#8a6be0').lerp(new Color('#4a3a94'), Math.min(1, y / 3));
      },
      cell: pick(detail, 0.28, 0.6, 3),
    },
  );
  roundHole(part, 1.65, 1, detail);
  roundHole(part, -6.65, -1, detail);
  const frame = {
    ceiling: HIGH,
    thick: 0.3,
    top: 2.7,
    post: 0.16,
    fill: '#4a3a94',
    material: 'gold',
    colour: GOLD,
  } as const;
  for (const x of WAYS) doorframe(part, [x, 6.5], true, 1.9, frame);
  doorframe(part, [3.2, -6.5], true, 1.7, frame);
  doorframe(part, [4.2, -0.4], true, 1.7, frame);
  heavens(part, detail);
  bridge(part, detail);
  rug(part, [-3.4, 4.7], 1.5, ['#e07fb4', '#4b4290', CREAM, '#4b4290', TEAL, '#4b4290'], detail);
  rug(part, [0.4, -8.9], 1.9, [CREAM, '#4b4290', '#7a5fd6', '#4b4290', GOLD, '#4b4290'], detail);
  rug(part, [4.4, -3.9], 1.6, [TEAL, '#4b4290', PINK, '#4b4290'], detail);
  rug(part, [3.6, 2.4], 1.8, [GOLD, '#4b4290', '#ff9d5c', '#4b4290', CREAM, '#4b4290'], detail);
  // A telescope in the hall.
  part.add('wood', new CylinderGeometry(0.38, 0.45, 0.35, pick(detail, 22, 12, 6)), {
    at: [-0.9, 0.27, 4.9],
    colour: '#7a4a2c',
  });
  for (let leg = 0; leg < 3; leg++)
    bar(
      part,
      'wood',
      [-0.9 + Math.sin(leg * 2.09) * 0.32, 0.44, 4.9 + Math.cos(leg * 2.09) * 0.32],
      [-0.9, 1.2, 4.9],
      0.035,
      '#a06a3c',
      detail,
    );
  bar(part, 'gold', [-0.66, 1.0, 4.9], [-1.24, 1.62, 4.9], 0.1, GOLD, detail);
  bar(part, 'gloss', [-1.12, 1.49, 4.9], [-1.34, 1.73, 4.9], 0.14, '#b8436f', detail);
  // A crystal on a stand, and a rocket in the far corner.
  part.add('gloss', new CylinderGeometry(0.28, 0.4, 0.7, 6), {
    at: [-5.6, 0.45, -10.4],
    colour: '#3a2f74',
  });
  for (const [dx, dz, high, lean] of [
    [0, 0, 0.7, 0],
    [0.12, 0.05, 0.45, -0.35],
    [-0.11, 0.06, 0.5, 0.3],
  ] as const) {
    part.add('glow', new CylinderGeometry(0.09, 0.07, high, 6), {
      at: [-5.6 + dx, 0.78 + high / 2, -10.4 + dz],
      turn: [0, 0, lean],
      colour: '#7ff0e6',
    });
    part.add('glow', new ConeGeometry(0.09, 0.16, 6), {
      at: [-5.6 + dx - Math.sin(lean) * (high / 2 + 0.07), 0.78 + high + 0.07, -10.4 + dz],
      turn: [0, 0, lean],
      colour: '#c9fff8',
    });
  }
  rocket(part, [5.7, 0.1, -9.9], 1.15, detail, '#e2577f');
  // The stand under the turning planet, with rings of light.
  for (const [r, y, colour] of [
    [0.85, 0.3, '#3a2f74'],
    [0.7, 0.7, '#5b4b9c'],
    [0.5, 1.1, '#3a2f74'],
  ] as const) {
    part.add('gloss', new CylinderGeometry(r * 0.94, r, 0.4, pick(detail, 32, 18, 9)), {
      at: [1.4, y, -3.6],
      colour,
    });
    part.add('glow', new TorusGeometry(r * 0.95, 0.025, 5, pick(detail, 36, 20, 10)), {
      at: [1.4, y + 0.2, -3.6],
      turn: [Math.PI / 2, 0, 0],
      colour: PINK,
    });
  }
  bar(part, 'gold', [1.4, 1.25, -3.6], [1.4, 1.95, -3.6], 0.045, GOLD, detail);
  porthole(part, [0.17, 2.3, 2.4], Math.PI / 2, 0.85, detail);
  porthole(part, [6.43, 2.3, 2.4], -Math.PI / 2, 0.95, detail);
  porthole(part, [-6.43, 2.3, -8.7], Math.PI / 2, 0.95, detail);
  // Where the alien landed.
  part.add('metal', new CylinderGeometry(0.62, 0.7, 0.08, pick(detail, 30, 16, 8)), {
    at: [1.2, 0.1, 4.9],
    colour: '#8fa0b4',
  });
  return lightUp(part, LAMPS, AMBIENT);
}

/** The roof is half a barrel, with stripes that wind round it. */
function barrel(part: Part, detail: Detail): void {
  const [wide, low, high] = [6.95, 4.7, 4.3];
  const [from, to] = [BACK - 0.1, FRONT + 0.05];
  const place = (angle: number, z: number, out = 0): Point => [
    -Math.cos(angle) * (wide + out),
    low + Math.sin(angle) * (high + out),
    z,
  ];
  const colours = [VIOLET, CREAM, '#2fb3ac', CREAM, '#e2577f', CREAM];
  const count = 18;
  const slant = 4.6;
  const span = to - from + slant;
  const clamp = (z: number) => Math.min(to, Math.max(from, z));
  for (let stripe = 0; stripe < count; stripe++) {
    const start = from - slant + (stripe * span) / count;
    const width = (span / count) * (stripe % 2 ? 0.45 : 1.55);
    const begin = start + (stripe % 2 ? (span / count) * 0.55 : 0);
    part.add(
      'gloss',
      sheet(pick(detail, 2, 1, 1), pick(detail, 34, 20, 10), (u, v): Point => {
        const angle = v * Math.PI;
        return place(angle, clamp(begin + u * width + v * slant));
      }),
      { colour: colours[stripe % 6] as string },
    );
  }
  for (const z of [from, to])
    part.add(
      'matte',
      sheet(
        pick(detail, 30, 18, 10),
        pick(detail, 5, 3, 1),
        (u, v): Point => {
          const [x, y] = place(u * Math.PI, z, -0.02);
          return [x * v, low + (y - low) * v, z];
        },
        z === from,
      ),
      { colour: '#33276b' },
    );
  // Ribs of bulbs along both edges and over the top.
  for (const z of [to + 0.02, from])
    part.add(
      'gold',
      tube(
        Array.from({ length: 13 }, (_, step) => place((step / 12) * Math.PI, z, 0.02)),
        0.13,
        detail,
      ),
      { colour: GOLD },
    );
  const bulbs = pick(detail, 27, 17, 7);
  for (let index = 0; index < bulbs; index++)
    bulb(part, place(((index + 0.5) / bulbs) * Math.PI, to + 0.17, 0.02), 0.11, detail);
}

function outside(detail: Detail): Part {
  const part = new Part();
  darkness(part, [-6.65, 0.015, -11.15], [6.65, 5.12, FRONT - 0.05]);
  shell(part, {
    from: [-6.8, BACK],
    to: [6.8, FRONT],
    high: 4.7,
    doors: WAYS.map((at) => ({ at, width: 1.9, top: 2.7 })),
    colour: (_x, y) => new Color('#2c2160').lerp(new Color('#5140a8'), Math.min(1, y / 4.7)),
    cell: pick(detail, 0.8, 1.6, 4),
  });
  barrel(part, detail);
  for (const side of [-1, 1]) {
    part.box('gold', [0.24, 0.2, FRONT - BACK + 0.1], {
      at: [side * 6.95, 4.65, (FRONT + BACK) / 2],
      colour: GOLD,
    });
    part.box('matte', [0.25, 0.5, FRONT - BACK + 0.1], {
      at: [side * 6.85, 0.25, (FRONT + BACK) / 2],
      colour: '#1f184a',
    });
    for (const z of [-9, -4.7, -0.4, 3.9])
      porthole(part, [side * 6.83, 2.5, z], (side * Math.PI) / 2, 1.05, detail);
    for (const z of [-11.05, -6.85, -2.55, 1.75, 6.1]) {
      part.add('gloss', rounded([0.36, 4.6, 0.36], 0.08, detail), {
        at: [side * 6.93, 2.32, z],
        colour: '#e2577f',
      });
    }
  }
  for (const x of [-4, 0, 4]) porthole(part, [x, 2.5, BACK - 0.03], Math.PI, 1.05, detail);
  // Each door is the mouth of a small tunnel, with one ring of light in front of another.
  WAYS.forEach((x, way) => {
    const tints = way === 0 ? [TEAL, PINK, GOLD] : [GOLD, '#ff9d5c', PINK];
    tints.forEach((colour, index) => {
      const place = {
        at: [x, 1.32, FRONT + 0.12 + index * 0.24] as Point,
        size: [1.18 + index * 0.1, 1.5 + index * 0.1, 1] as Point,
      };
      part.add(
        'gloss',
        new TorusGeometry(1, 0.13, pick(detail, 9, 6, 4), pick(detail, 48, 26, 14)),
        { ...place, colour: '#33276b' },
      );
      part.add(
        'glow',
        new TorusGeometry(0.98, 0.045, pick(detail, 7, 5, 3), pick(detail, 48, 26, 12)),
        { at: [x, 1.32, FRONT + 0.24 + index * 0.24], size: place.size, colour },
      );
    });
  });
  // The name, and a drum behind the great swirl. The swirl itself is another part.
  part.add('gloss', rounded([11.2, 1.05, 0.3], 0.14, detail), {
    at: [0, 3.92, FRONT + 0.2],
    colour: '#1f184a',
  });
  for (const y of [3.36, 4.48])
    part.box('gold', [11, 0.07, 0.36], { at: [0, y, FRONT + 0.2], colour: GOLD });
  lettering(
    part,
    'VORTEX TUNNEL',
    { at: [0, 3.92, FRONT + 0.39], height: 0.72, colour: CREAM, material: 'bulb' },
    detail,
  );
  const sides = pick(detail, 52, 30, 14);
  part.add('gloss', new CylinderGeometry(2.75, 2.75, 0.6, sides), {
    at: [0, 7.55, FRONT + 0.3],
    turn: [Math.PI / 2, 0, 0],
    colour: '#33276b',
  });
  part.add('gold', new TorusGeometry(2.72, 0.13, pick(detail, 9, 6, 4), sides), {
    at: [0, 7.55, FRONT + 0.62],
    colour: GOLD,
  });
  const round = pick(detail, 28, 18, 8);
  for (let index = 0; index < round; index++) {
    const a = (index / round) * Math.PI * 2;
    bulb(part, [Math.sin(a) * 2.72, 7.55 + Math.cos(a) * 2.72, FRONT + 0.76], 0.09, detail);
  }
  for (const [x, y, size, tint] of [
    [-4.3, 6.0, 0.5, GOLD],
    [4.4, 5.9, 0.42, TEAL],
    [-3.5, 7.5, 0.3, PINK],
    [3.6, 7.4, 0.36, GOLD],
    [5.5, 5.35, 0.24, PINK],
    [-5.5, 5.3, 0.26, TEAL],
  ] as const)
    part.add('gold', plaque(star(5, size, size * 0.45), 0.12, detail), {
      at: [x, y, FRONT + 0.13],
      turn: [0, 0, x * 0.3],
      colour: tint,
    });
  // What the planet on the roof stands on.
  part.add(
    'gold',
    lathe(
      [
        [0.9, 0],
        [0.8, 0.18],
        [0.3, 0.4],
        [0.16, 0.9],
        [0.16, 1.7],
      ],
      pick(detail, 24, 14, 8),
    ),
    { at: [0, 8.9, -1.5], colour: GOLD },
  );
  forecourt(part, HALF, FRONT, WAYS, '#6d62a8', '#8f7fc9', detail);
  rocket(part, [0, 0.08, 9.3], 2.1, detail, '#e2577f');
  part.add('metal', new CylinderGeometry(1.1, 1.2, 0.1, pick(detail, 36, 20, 10)), {
    at: [0, 0.12, 9.3],
    colour: '#8fa0b4',
  });
  const pilot = make((own) =>
    character(
      own,
      {
        skin: '#d9a680',
        coat: '#f4f1ea',
        trim: '#ff9d5c',
        legs: '#e6e2da',
        boots: '#6d7480',
        hair: '#4a3022',
      },
      [
        [-0.35, 1.0, 0.2],
        [0.42, 1.95, 0.1],
      ],
      detail,
    ),
  );
  pilot.add('gloss', new SphereGeometry(0.245, ...ball2(detail), Math.PI * 0.75, Math.PI * 1.5), {
    at: [0, 1.6, 0],
    colour: '#f4f1ea',
  });
  pilot.add('gloss', new TorusGeometry(0.17, 0.03, 6, 18), {
    at: [0, 1.42, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: '#ff9d5c',
  });
  pilot.add('gloss', rounded([0.36, 0.46, 0.2], 0.06, detail), {
    at: [0, 1.15, -0.24],
    colour: '#c9ced6',
  });
  part.join(pilot, { at: [1.25, 0.08, 10.1], turn: [0, 0.3, 0], size: 1.05 });
  for (const [x, z, r, one, other] of [
    [-5.9, 9.3, 0.6, '#ff9d5c', '#ffd08a'],
    [5.9, 9.3, 0.6, '#3fd8cf', '#c6fff2'],
  ] as const) {
    part.add('gold', new CylinderGeometry(0.12, 0.4, 0.75, pick(detail, 18, 10, 6)), {
      at: [x, 0.42, z],
      colour: GOLD,
    });
    const world = make((own) =>
      planet(own, r, [one, other], detail, x < 0 ? '#e2577f' : undefined),
    );
    part.join(world, { at: [x, 1.35, z], turn: [0.2, 0, 0.25] });
  }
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

function build(detail: Detail): Parts {
  const outer = {
    static: outside(detail),
    swirl: make((part) => {
      swirl(part, 2.6, [VIOLET, CREAM, '#e2577f', CREAM, '#2fb3ac', CREAM], 3, detail, 'gloss');
      part.add('bulb', new SphereGeometry(0.26, ...ball2(detail)), {
        size: [1, 1, 0.5],
        colour: '#ffe9b0',
      });
    }),
    ring: make((part) => planet(part, 1.0, ['#ff9d5c', '#ffd08a'], detail, '#3fd8cf')),
  };
  if (detail === 2)
    return {
      ...outer,
      ...Object.fromEntries(
        ['', '-drum', '-spiral', '-planet', '-moon', '-alien', '-comet'].map((name) => [
          `inside${name}`,
          speck(),
        ]),
      ),
    };
  return {
    ...outer,
    inside: inside(detail),
    'inside-drum': make((part) => tunnel(part, detail)),
    'inside-spiral': make((part) =>
      wheel(part, 1.75, ['#3b3379', CREAM, '#7a5fd6', CREAM, '#2c8f9b', CREAM], detail),
    ),
    'inside-planet': lit([1.4, 2.5, -3.6], (part) =>
      planet(part, 0.6, ['#3f7fe0', '#a4e4ff'], detail, '#ffc857'),
    ),
    'inside-moon': make((part) => {
      part.add('matte', new SphereGeometry(0.17, ...ball2(detail)), {
        at: [1.3, 0.25, 0],
        colour: mottled('#d8d6e4', '#a5a2c0', 9),
      });
      part.add('gloss', new SphereGeometry(0.1, ...ball2(detail)), {
        at: [-1.25, -0.2, 0.35],
        colour: PINK,
      });
    }),
    'inside-alien': lit([1.2, 0.1, 4.9], (part) => alien(part, detail)),
    'inside-comet': make((part) => {
      // Comets fly round a lamp, near the ceiling.
      for (const turn of [0, Math.PI]) {
        const own = new Part();
        own.add('glow', new SphereGeometry(0.15, ...ball2(detail)), { colour: CREAM });
        for (const [out, thick, colour] of [
          [0, 0.09, GOLD],
          [0.12, 0.06, PINK],
          [-0.12, 0.06, TEAL],
        ] as const)
          own.add(
            'glow',
            tube(
              Array.from({ length: 6 }, (_, step): Point => {
                const a = 0.05 + step * 0.17;
                return [1.2 * (Math.cos(a) - 1), out * (1 + step * 0.2), 1.2 * Math.sin(a)];
              }),
              thick * 0.5,
              detail,
            ),
            { colour },
          );
        const arm = new Part().join(own, { at: [1.2, 0, 0] });
        part.join(arm, { turn: [0, turn, 0] });
      }
      part.add('bulb', new SphereGeometry(0.28, ...ball2(detail)), { colour: '#ffe2a8' });
      bar(part, 'gold', [0, 0.2, 0], [0, 0.95, 0], 0.02, GOLD, 1);
    }),
  };
}

export default { build, shading: 0.6 } satisfies ModelSource;
