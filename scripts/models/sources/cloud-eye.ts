import { CylinderGeometry, TorusGeometry } from 'three';
import { cutout, polygon } from '../kit/buildings.ts';
import { PAINT, bar, rounded, sheet, tube } from '../kit/fairground.ts';
import { bush } from '../kit/grounds.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import {
  along,
  around,
  blob,
  cycle,
  drum,
  hoop,
  onWheel,
  polar,
  roof,
  shell,
  surroundings,
} from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import {
  TURN,
  bench,
  boardingDeck,
  cloud,
  glint,
  globeLamp,
  nameBoard,
  rims,
  turned,
} from '../kit/wheels.ts';

/** These follow the Ride's definition. */
const RADIUS = 16.1;
const AXLE = 19.3;
const CABINS = 16;
const RIM = 1.9;
const SEAT = { x: 0.86, y: -1.75 };
const FLOOR = 0.42;

const SKY = {
  white: '#f7fafc',
  under: '#c4d6ea',
  silver: '#cfd9e4',
  steel: '#8ea0b4',
  blue: '#3f7fc4',
  deep: '#234a80',
  gold: '#f4bd3c',
  sun: '#ffd04a',
} as const;
const RAINBOW = ['#ef4444', '#fb8c2e', '#fbd23c', '#4cbf62', '#3f9be8', '#9a62d8'] as const;

/** A cabin wrapped in cloud. Each has a sash in one colour of the rainbow. */
function cabin(colour: string, detail: Detail): Part {
  const part = new Part();
  const size = [1.24, 1.02] as const;
  const round = pick(detail, 36, 22, 8);
  const wall = (
    heights: readonly (readonly [number, number])[],
    flip: boolean,
    tone: string,
    material: 'gloss' | 'matte' = 'gloss',
  ) => part.add(material, shell(round, heights, size, 3, flip), { colour: tone });
  wall(
    [
      [0.5, -2.45],
      [0.92, -2.32],
      [1.02, -2.1],
      [1.03, -1.4],
    ],
    false,
    SKY.white,
  );
  wall(
    [
      [1.035, -1.5],
      [1.05, -1.46],
      [1.05, -1.3],
      [1.03, -1.26],
      [0.95, -1.26],
    ],
    false,
    colour,
  );
  wall(
    [
      [0.95, -2.18],
      [0.95, -1.26],
    ],
    true,
    '#e3ebf4',
    'matte',
  );
  wall(
    [
      [0.95, -2.18],
      [0.01, -2.18],
    ],
    false,
    SKY.steel,
    'matte',
  );
  wall(
    [
      [0.95, -0.4],
      [1.05, -0.4],
      [1.06, -0.28],
      [1.0, -0.2],
      [0.8, 0.02],
      [0.01, 0.12],
    ],
    false,
    colour,
  );
  wall(
    [
      [0.96, -0.4],
      [0.6, -0.26],
      [0.01, -0.22],
    ],
    true,
    '#eef4fa',
    'matte',
  );
  const bend = (value: number) => Math.sign(value) * Math.abs(value) ** (2 / 3);
  const at = (angle: number, grow: number, y: number): Point => [
    bend(Math.sin(angle)) * size[0] * grow,
    y,
    bend(Math.cos(angle)) * size[1] * grow,
  ];
  around(
    pick(detail, 10, 10, 5),
    (angle) =>
      bar(
        part,
        'gloss',
        at(angle, 0.99, -1.3),
        at(angle, 0.99, -0.36),
        0.032,
        SKY.white,
        detail === 0 ? 1 : 2,
      ),
    0.5,
  );
  // Lumps of cloud all round the foot, and more on the roof.
  const puff = ([x, y, z]: Point, lump: number) => {
    part.add('matte', blob(detail, 10), {
      at: [x, y, z],
      size: [lump, lump * 0.84, lump],
      colour: (_, py) => (py > y - lump * 0.3 ? SKY.white : SKY.under),
    });
  };
  const count = pick(detail, 12, 10, 5);
  around(count, (angle, index) => {
    const lump = [0.35, 0.3, 0.37, 0.32][index % 4] as number;
    const [x, , z] = at(angle, 1.0, 0);
    const out = Math.hypot(x, z);
    puff(
      [x * (1 + (lump * 0.72) / out), -2.08 + (index % 3) * 0.09, z * (1 + (lump * 0.66) / out)],
      lump,
    );
  });
  for (const [x, y, z, lump] of [
    [0, 0.26, 0.28, 0.5],
    [-0.55, 0.18, -0.1, 0.44],
    [0.58, 0.18, 0.08, 0.46],
    [0.1, 0.22, -0.45, 0.42],
    [-1.0, 0.03, 0.2, 0.3],
    [1.02, 0.03, -0.18, 0.31],
  ] as const)
    if (detail < 2 || lump > 0.43) puff([x, y, z], lump);
  for (const side of [-1, 1]) {
    bench(
      part,
      {
        at: [side * SEAT.x, SEAT.y, 0],
        turn: (side * Math.PI) / 2,
        wide: 1.72,
        cushion: colour,
        frame: SKY.steel,
        back: 0.4,
      },
      detail,
    );
    bar(part, 'metal', [0, 0, side * 0.5], [0, 0, side * (RIM - 0.14)], 0.09, SKY.silver, detail);
    if (detail < 2) drum(part, 'gold', [0, 0, side * 1.58], 0.18, 0.12, SKY.gold, 1);
  }
  if (detail < 2)
    part.add('bulb', blob(1), { at: [0, -0.3, 0], size: [0.2, 0.08, 0.2], colour: PAINT.bulb });
  return part;
}

/** Rays round a sun, long and short in turn. Each one is bent, so that the sun seems to spin. */
function rays(
  count: number,
  from: number,
  to: number,
  wide: number,
  bendBy: number,
): readonly (readonly (readonly [number, number])[])[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * TURN;
    const reach = index % 2 ? to * 0.8 : to;
    const side = (way: number) =>
      Array.from({ length: 7 }, (__, step): readonly [number, number] => {
        const share = step / 6;
        const lean = angle + Math.sin(share * Math.PI) * bendBy + way * wide * (1 - share);
        const radius = from + (reach - from) * share;
        return [Math.cos(lean) * radius, Math.sin(lean) * radius];
      });
    return [...side(-1), ...side(1).reverse().slice(1)];
  });
}

function wheel(detail: Detail): Part {
  const part = new Part();
  rims(
    part,
    {
      radius: RADIUS,
      half: RIM,
      cabins: CABINS,
      depth: 1.15,
      colour: SKY.white,
      lattice: SKY.silver,
      thick: 0.19,
      lights: 3,
    },
    detail,
  );
  for (const side of [-1, 1]) {
    const z = side * RIM;
    // Six rings, one for each colour of the rainbow.
    RAINBOW.forEach((colour, index) => {
      if (detail === 2 && index % 2) return;
      part.add(
        'glow',
        new TorusGeometry(
          12.9 - index * 0.4,
          detail === 2 ? 0.3 : 0.15,
          pick(detail, 6, 4, 3),
          pick(detail, 108, 60, 30),
        ),
        { at: [0, 0, z], colour },
      );
    });
    around(CABINS * 2, (angle, index) => {
      const isMain = index % 2 === 0;
      if (detail === 2 && !isMain) return;
      bar(
        part,
        'metal',
        onWheel(angle, 10.6, z - side * 0.16),
        onWheel(angle, RADIUS - 1.15, z),
        0.055,
        SKY.silver,
        detail === 0 ? 1 : 2,
      );
      bar(
        part,
        'metal',
        onWheel(angle + (isMain ? 0.35 : -0.35), 1.5, side * (isMain ? 2.05 : 1.7)),
        onWheel(angle, 10.6, z - side * 0.16),
        0.04,
        SKY.steel,
        2,
      );
      if (detail === 2) return;
      if (isMain)
        for (let light = 1; light < 9; light++)
          glint(
            part,
            along(
              onWheel(angle + 0.35, 1.5, side * 2.1),
              onWheel(angle, 10.6, z - side * 0.08),
              0.3 + light * 0.077,
            ),
            0.09,
            detail,
          );
    });
    hoop(part, 'metal', [0, 0, z - side * 0.16], 10.6, 0.09, SKY.silver, detail);
    // The sun, whose rays turn one way while a second set turns the other.
    drum(part, 'gloss', [0, 0, side * 1.85], 1.7, 0.6, SKY.gold, detail);
    for (const ray of rays(pick(detail, 20, 20, 8), 1.5, 4.7, 0.14, 0.22))
      part.add('glow', cutout(polygon(ray), 0.12, 2), {
        at: [0, 0, z + side * 0.18 - 0.06],
        colour: SKY.sun,
      });
  }
  drum(part, 'metal', [0, 0, 0], 0.6, 6.4, SKY.steel, detail);
  return part;
}

function counterRays(detail: Detail): Part {
  const part = new Part();
  rays(pick(detail, 16, 16, 8), 1.4, 3.3, 0.18, -0.3).forEach((ray, index) =>
    part.add('glow', cutout(polygon(ray), 0.12, 2), {
      at: [0, 0, -0.06],
      colour: index % 2 ? '#ff9a3c' : '#ffb545',
    }),
  );
  drum(part, 'gold', [0, 0, 0], 1.55, 0.26, SKY.gold, detail);
  return part;
}

/** A big umbrella that shelters the queue. */
function umbrella(
  part: Part,
  [x, y, z]: Point,
  size: number,
  colours: readonly string[],
  detail: Detail,
): void {
  const cover = new Part();
  roof(
    cover,
    {
      outline: (share) => [
        0.03 + 1.75 * Math.sin(share * 1.45),
        0.95 * Math.cos(share * 1.45) - 0.1,
      ],
      panels: 8,
      material: 'cloth',
      colours,
      puff: 0.05,
      tongue: -0.1,
    },
    detail === 0 ? 1 : detail,
  );
  part.join(cover, { at: [x, y + 2.35 * size, z], size });
  bar(part, 'metal', [x, y, z], [x, y + 3.45 * size, z], 0.055, SKY.silver, detail);
  if (detail === 2) return;
  part.add('gold', blob(1), { at: [x, y + 3.5 * size, z], size: 0.1, colour: SKY.gold });
  around(8, (angle) => {
    const [dx, , dz] = polar(angle, 1.72 * size, 0);
    bar(
      part,
      'metal',
      [x, y + 2.15 * size, z],
      [x + dx * 0.6, y + (2.35 + 0.62) * size, z + dz * 0.6],
      0.014,
      SKY.steel,
      2,
    );
    glint(part, [x + dx, y + 2.33 * size, z + dz], 0.06, detail);
  });
}

/** A kite with a tail of bows, on a line from a post. */
function kite(
  part: Part,
  from: Point,
  to: Point,
  colours: readonly [string, string],
  detail: Detail,
): void {
  const [x, y, z] = to;
  const whole = new Part();
  for (const [sx, sy, tone] of [
    [1, 1, 0],
    [-1, 1, 1],
    [-1, -1, 0],
    [1, -1, 1],
  ] as const)
    for (const flip of [false, true])
      whole.add(
        'cloth',
        sheet(
          1,
          1,
          (u, v) => [
            sx * u * (1 - v) * 0.8,
            sy * v * (sy > 0 ? 0.8 : 1.3) * (1 - 0 * u),
            -0.12 * u * (1 - v),
          ],
          flip !== sx * sy < 0,
        ),
        { colour: colours[tone] },
      );
  part.join(whole, { at: to, turn: [-0.35, 0.3, 0.25] });
  part.add(
    'metal',
    tube([from, along([from[0], from[1] - 0.4, from[2]], [x, y - 0.5, z], 0.55), to], 0.012, 2),
    { colour: SKY.steel },
  );
  if (detail === 2) return;
  const tail = Array.from({ length: 7 }, (_, index): Point => [
    x + 0.32 + index * 0.2 + Math.sin(index * 1.4) * 0.16,
    y - 1.25 - index * 0.3,
    z + 0.4 + index * 0.02,
  ]);
  part.add('cloth', tube(tail, 0.014, 2), { colour: SKY.white });
  tail.slice(1).forEach(([tx, ty, tz], index) => {
    for (const side of [-1, 1])
      part.add('cloth', blob(2), {
        at: [tx + side * 0.1, ty, tz],
        turn: [0, 0, side * 0.3],
        size: [0.11, 0.06, 0.03],
        colour: cycle(RAINBOW, index),
      });
  });
}

function base(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    const crown: Point = [0, AXLE, side * 3.7];
    for (const leg of [-1, 1]) {
      const foot: Point = [leg * 9.2, 0, side * 7.0];
      const at = (share: number): Point => along(foot, crown, share);
      part.add(
        'gloss',
        sweep({
          path: [foot, at(0.33), at(0.66), at(0.995)],
          rows: pick(detail, 24, 10, 3),
          sides: pick(detail, 22, 12, 7),
          radius: (share) => 0.72 - share * 0.3,
        }),
        { colour: SKY.white },
      );
      cloud(part, [foot[0] + leg * 0.3, 0.1, foot[2]], 1.25, detail, { under: SKY.under });
      // Small clouds drift past, and a rainbow band is painted round each leg.
      cloud(part, [at(0.5)[0], at(0.5)[1] - 0.5, at(0.5)[2]], 1.35, detail, { under: SKY.under });
      if (detail === 2) continue;
      RAINBOW.forEach((colour, index) =>
        bar(part, 'gloss', at(0.2 + index * 0.012), at(0.212 + index * 0.012), 0.715, colour, 0),
      );
      for (let light = 3; light < 26; light++) {
        const share = light / 27;
        if (Math.abs(share - 0.5) < 0.07) continue;
        const [x, y, z] = at(share);
        glint(part, [x, y, z + side * (0.75 - share * 0.3)], 0.1, detail);
      }
    }
    const tie = along([9.2, 0, side * 7.0], crown, 0.32);
    bar(part, 'gloss', [-tie[0], tie[1], tie[2]], tie, 0.3, SKY.white, detail);
    drum(part, 'gloss', [0, AXLE, side * 3.7], 1.35, 1.0, SKY.white, detail);
    drum(part, 'glow', [0, AXLE, side * 4.24], 1.2, 0.12, SKY.sun, detail);
    hoop(part, 'gold', [0, AXLE, side * 4.24], 1.24, 0.1, SKY.gold, detail);
    if (detail < 2) {
      for (const ray of rays(16, 0.35, 1.05, 0.16, 0.2))
        part.add('gloss', cutout(polygon(ray), 0.06, 2), {
          at: [0, AXLE, side * 4.33 - 0.03],
          colour: '#ff9a3c',
        });
      part.add('gold', blob(1), {
        at: [0, AXLE, side * 4.34],
        size: [0.42, 0.42, 0.14],
        colour: SKY.gold,
      });
    }
  }
  boardingDeck(
    part,
    {
      half: 8.4,
      front: 5.9,
      back: -3.6,
      top: FLOOR,
      mouth: 3.4,
      guard: 2.35,
      ways: [-4.5, 4.5],
      edge: SKY.white,
      boards: '#b7c6d6',
      mat: SKY.deep,
    },
    detail,
  );
  if (detail < 2)
    RAINBOW.forEach((colour, index) =>
      part.add('gloss', rounded([5.4, 0.02, 0.24], 0.005, 2), {
        at: [0, FLOOR + 0.045, -0.75 + index * 0.3],
        colour,
      }),
    );
  surroundings(
    part,
    { halfWidth: 17.7, halfDepth: 8.7, entrance: -4.5, exit: 4.5, until: 6.65 },
    detail,
  );
  umbrella(part, [-6.7, FLOOR, 4.1], 0.95, [RAINBOW[4], SKY.white], detail);
  umbrella(part, [6.7, FLOOR, 4.1], 0.95, [RAINBOW[0], SKY.white], detail);
  umbrella(part, [-1.7, FLOOR, 4.2], 0.85, [RAINBOW[2], SKY.white], detail);
  umbrella(part, [1.7, FLOOR, 4.2], 0.85, [RAINBOW[3], SKY.white], detail);

  // A rainbow over the name, with a cloud at each end.
  RAINBOW.forEach((colour, index) =>
    part.add(
      'glow',
      new TorusGeometry(
        3.05 - index * 0.2,
        0.1,
        pick(detail, 8, 5, 3),
        pick(detail, 44, 24, 10),
        Math.PI,
      ),
      { at: [0, 1.0, 8.5], colour },
    ),
  );
  for (const side of [-1, 1])
    cloud(part, [side * 2.55, 0.55, 8.4], 0.62, detail, { under: SKY.under });
  nameBoard(
    part,
    'CLOUD EYE',
    {
      at: [0, 1.75, 8.86],
      wide: 3.9,
      high: 0.85,
      board: SKY.deep,
      ink: SKY.white,
      edge: PAINT.gold,
      letters: 'gloss',
    },
    detail,
  );

  for (const side of [-1, 1]) {
    // Flower beds in stripes, like a rainbow laid on the grass.
    const bed = side * 14.4;
    part.add('gloss', rounded([5.8, 0.3, 3.3], 0.1, detail), {
      at: [bed, 0.14, 5.9],
      colour: SKY.white,
    });
    part.box('matte', [5.5, 0.06, 3.0], { at: [bed, 0.29, 5.9], colour: '#5b4a36' }, 2);
    RAINBOW.forEach((colour, row) => {
      const z = 7.15 - row * 0.5;
      if (detail === 2) {
        part.box('leaf', [5.3, 0.26, 0.4], { at: [bed, 0.4, z], colour });
        return;
      }
      const plants = pick(detail, 16, 9, 0);
      part.box('leaf', [5.3, 0.16, 0.3], { at: [bed, 0.36, z], colour: '#4f8f45' }, 2);
      for (let index = 0; index < plants; index++) {
        const x = bed + ((index + 0.5) / plants - 0.5) * 5.2 + (random() - 0.5) * 0.08;
        part.add('gloss', blob(2), {
          at: [x, 0.5 + random() * 0.08, z + (random() - 0.5) * 0.12],
          size: [0.17, 0.12, 0.17],
          colour,
        });
      }
    });
    // A pool that catches the rain, with rings on the water and three jets.
    const pool: Point = [side * 13.6, 0, -3.4];
    const oval = new Part();
    turned(
      oval,
      'gloss',
      [
        [2.1, 0],
        [2.2, 0.1],
        [2.2, 0.36],
        [2.05, 0.42],
        [1.95, 0.36],
        [1.93, 0.15],
      ],
      SKY.white,
      detail,
      [0, 0, 0],
      48,
    );
    oval.add('water', new CylinderGeometry(1.96, 1.96, 0.05, pick(detail, 40, 22, 11)), {
      at: [0, 0.24, 0],
      colour: '#58a9d8',
    });
    if (detail < 2)
      for (const [x, z, reach] of [
        [-0.9, 0.5, 0.42],
        [0.8, -0.7, 0.55],
        [0.95, 0.8, 0.32],
      ] as const)
        for (const grow of [1, 0.55])
          oval.add('gloss', new TorusGeometry(reach * grow, 0.018, 4, 24), {
            at: [x, 0.275, z],
            turn: [Math.PI / 2, 0, 0],
            colour: '#d9f0fb',
          });
    part.join(oval, { at: pool, size: [1.6, 1, 1.15] });
    // A small cloud on a post rains into it.
    bar(part, 'metal', [pool[0], 0.2, pool[2]], [pool[0], 2.7, pool[2]], 0.09, SKY.silver, detail);
    cloud(part, [pool[0], 2.65, pool[2]], 1.15, detail, { under: '#b4c9e2' });
    for (let drop = 0; drop < pick(detail, 34, 16, 5); drop++) {
      const [dx, , dz] = polar(drop * 2.4, 0.3 + Math.sqrt(drop / 34) * 0.85, 0);
      const y = 0.7 + ((drop * 0.37) % 1.9);
      bar(
        part,
        'glass',
        [pool[0] + dx * 1.35, y, pool[2] + dz * 0.75],
        [pool[0] + dx * 1.35, y + 0.26, pool[2] + dz * 0.75],
        0.022,
        '#bfe3f7',
        2,
      );
    }
    for (const [x, z, size] of [
      [11.6, -7.5, 0.7],
      [16.8, 1.7, 0.75],
      [11.2, 1.6, 0.6],
      [16.6, -7.4, 0.7],
    ] as const)
      bush(part, [side * x, 0, z], size, detail);
    for (const [x, z] of [
      [11.1, 8.0],
      [17.1, 3.4],
      [10.2, 3.4],
      [17.0, -6.6],
    ] as const)
      globeLamp(part, [side * x, 0, z], 2.9, SKY.deep, detail);
    const post: Point = [side * 14.6, 0, 1.2];
    bar(part, 'gloss', post, [post[0], 2.2, post[2]], 0.08, SKY.white, detail);
    kite(
      part,
      [post[0], 2.2, post[2]],
      [side * 16.0, 6.6 + side * 0.5, 2.6],
      side > 0 ? [RAINBOW[0], RAINBOW[2]] : [RAINBOW[4], RAINBOW[5]],
      detail,
    );
  }
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    wheel: wheel(detail),
    ...Object.fromEntries(
      RAINBOW.map((colour, index) => [`cabin-${index}`, cabin(colour, detail)]),
    ),
    'gear-0': counterRays(detail),
    'gear-1': counterRays(detail),
  }),
  shading: 0.45,
  isApart: true,
} satisfies ModelSource;
