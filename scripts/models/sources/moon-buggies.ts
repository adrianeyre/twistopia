import { Color, CylinderGeometry, IcosahedronGeometry, SphereGeometry, TorusGeometry } from 'three';
import definition from '../../../src/simulation/content/rides/moon-buggies.json' with { type: 'json' };
import { courseOf } from '../../../src/simulation/rides/course.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import {
  PAINT,
  archway,
  bar,
  bulb,
  lathe,
  planks,
  rounded,
  sheet,
  tube,
} from '../kit/fairground.ts';
import {
  farFence,
  fromRoad,
  headlamp,
  land,
  road,
  smooth,
  steering,
  stripe,
  truss,
  twoSided,
} from '../kit/explore-drive.ts';
import type { Flat, Point } from '../kit/explore-drive.ts';
import { beside } from '../kit/grounds.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { lettering, star } from '../kit/round.ts';
import { boulder, bump } from '../kit/scenery.ts';
import { ball, blend, carve, egg, limb, mirrored, sculpt, slab } from '../kit/sculpt.ts';
import { frontRuns, logFence } from '../kit/station.ts';

const { motion } = definition;
const { ground, floor: FLOOR } = motion;
const course = courseOf(ground);
const HALF = ground.width / 2;
const SIZE: Flat = [13.2, 11.7];
const WAYS = [-6, 6] as const;
const SILVER = '#c9ced6';
const ROCKET: Flat = [-6.6, -6.6];
const away = fromRoad(course);

/** Each crater: its middle, the radius of its rim, and how deep it is. */
const CRATERS: readonly (readonly [number, number, number, number])[] = [
  [6.6, -3.6, 1.15, 0.42],
  [-3.5, 2.6, 1.0, 0.34],
  [4.4, 2.6, 1.25, 0.4],
  [0.7, 2.4, 0.6, 0.2],
  [-7.3, 2.7, 0.7, 0.24],
  [-0.4, -4.6, 0.8, 0.26],
  [-11.9, -4.2, 0.9, 0.3],
  [12.4, 10, 0.8, 0.25],
  [-12.2, 9.8, 0.7, 0.22],
];

/** The Moon rises in soft hills away from the road, and dips into craters. */
function height(x: number, z: number): number {
  const off = away(x, z) - HALF - 0.35;
  let y =
    0.06 + 0.42 * smooth(0, 1.5, off) + 0.14 * bump(x * 0.9, 0, z * 0.9) * smooth(0.2, 1.4, off);
  for (const [cx, cz, radius, deep] of CRATERS) {
    const share = Math.hypot(x - cx, z - cz) / radius;
    if (share > 1.6) continue;
    y += share < 1 ? -deep * 1.15 * (1 - share ** 4) + 0.2 : 0.2 * (1 - (share - 1) / 0.6) ** 2;
  }
  const level = smooth(1.5, 2.3, Math.hypot(x - ROCKET[0], z - ROCKET[1]));
  y = 0.1 + (y - 0.1) * level;
  // Level in front, where people walk to and from the buggies.
  if (z > 7.9)
    y = 0.05 + (y - 0.05) * smooth(1, 2, Math.min(...WAYS.map((way) => Math.abs(x - way))));
  return Math.max(off < 0.1 ? 0.03 : 0.02, y);
}

const DUST = [new Color('#a8aab2'), new Color('#8f9199')] as const;
/** Darker down in the craters. */
const hollow = (x: number, z: number): number =>
  CRATERS.reduce(
    (dark, [cx, cz, radius]) =>
      Math.min(dark, 0.66 + 0.34 * smooth(0.55, 1, Math.hypot(x - cx, z - cz) / radius)),
    1,
  );
const dust = (x: number, y: number, z: number): Color =>
  DUST[0]
    .clone()
    .lerp(DUST[1], 0.5 + 0.5 * bump(x * 1.7, y, z * 1.7))
    .multiplyScalar(0.94 + 0.12 * bump(x * 5, y * 3, z * 5));

/** A rocket on three fins, with portholes, bands and a ladder up to its door. */
function rocket(part: Part, [x, z]: Flat, detail: Detail): void {
  const ship = new Part();
  const sides = pick(detail, 36, 18, 9);
  const outline: Flat[] = [
    [0.55, 1.25],
    [0.82, 1.5],
    [1.05, 2.4],
    [1.18, 3.6],
    [1.18, 4.8],
    [1.05, 6.1],
    [0.8, 7.3],
    [0.5, 8.2],
    [0.2, 8.85],
    [0, 9.1],
  ];
  ship.add('gloss', lathe(outline, sides), {
    colour: (_, y) =>
      y > 7.25 ? PAINT.red : y < 1.75 ? '#40444c' : y > 2.6 && y < 2.95 ? PAINT.red : PAINT.white,
  });
  // The bell of the engine, open at the bottom.
  ship.add(
    'metal',
    lathe(
      [
        [0.62, 0.62],
        [0.5, 0.9],
        [0.34, 1.3],
      ],
      sides,
    ),
    { colour: '#6d727b' },
  );
  ship.add(
    'metal',
    lathe(
      [
        [0.3, 1.3],
        [0.46, 0.9],
        [0.58, 0.62],
        [0.62, 0.62],
      ],
      sides,
    ),
    { colour: '#3a3d44' },
  );
  const fin = polygon([
    [0.9, 3.1],
    [1.55, 2.2],
    [2.0, 1.1],
    [2.0, 0.12],
    [1.65, 0.12],
    [1.5, 0.9],
    [1.05, 1.5],
    [0.75, 1.5],
  ]);
  for (let index = 0; index < 3; index++) {
    const turn = (index / 3) * Math.PI * 2 + Math.PI / 6;
    const blade = new Part();
    blade.add('gloss', cutout(fin, 0.14, detail), { at: [0, 0, -0.07], colour: PAINT.red });
    blade.add('metal', new CylinderGeometry(0.3, 0.36, 0.1, pick(detail, 16, 10, 6)), {
      at: [1.82, 0.12, 0],
      colour: SILVER,
    });
    ship.join(blade, { turn: [0, turn, 0] });
  }
  if (detail < 2) {
    for (const [y, radius] of [
      [6.35, 1.03],
      [4.55, 1.2],
      [3.25, 1.18],
    ] as Flat[])
      ship.add('metal', new TorusGeometry(radius, 0.035, 6, sides), {
        at: [0, y, 0],
        turn: [Math.PI / 2, 0, 0],
        colour: SILVER,
      });
    for (const [angle, y, size] of [
      [0.25, 5.5, 0.34],
      [0.25 + 2.1, 5.5, 0.34],
      [0.25 - 2.1, 5.5, 0.34],
      [1.3, 4.0, 0.24],
      [-0.8, 4.0, 0.24],
    ] as const) {
      const out = y > 5 ? 1.11 : 1.18;
      const port = new Part();
      port.add('gold', new TorusGeometry(size, 0.06, 8, pick(detail, 24, 12, 8)), {
        colour: PAINT.gold,
      });
      port.add(
        'bulb',
        new SphereGeometry(size, pick(detail, 18, 10, 6), 6, 0, Math.PI * 2, 0, Math.PI / 2),
        {
          turn: [Math.PI / 2, 0, 0],
          size: [1, 1, 0.3],
          colour: '#ffe6a6',
        },
      );
      ship.join(port, {
        at: [Math.sin(angle) * out, y, Math.cos(angle) * out],
        turn: [y > 5 ? -0.12 : 0, angle, 0],
      });
    }
    // A door with a ladder, on the side that faces the road.
    ship.add('gloss', rounded([0.8, 1.15, 0.14], 0.06, detail), {
      at: [0, 3.95, 1.16],
      colour: '#5b8fd0',
    });
    ship.add('metal', rounded([0.96, 1.3, 0.1], 0.06, detail), {
      at: [0, 3.95, 1.13],
      colour: SILVER,
    });
    for (const dx of [-0.24, 0.24])
      bar(ship, 'metal', [dx, 0.1, 2.1], [dx, 3.4, 1.28], 0.028, SILVER, 1);
    for (let rung = 0; rung < 11; rung++) {
      const share = (rung + 0.5) / 11;
      bar(
        ship,
        'metal',
        [-0.24, 0.1 + share * 3.3, 2.1 - share * 0.82],
        [0.24, 0.1 + share * 3.3, 2.1 - share * 0.82],
        0.02,
        SILVER,
        2,
      );
    }
    bar(ship, 'metal', [0, 9.0, 0], [0, 9.8, 0], 0.025, SILVER, 1);
  }
  bulb(ship, [0, 9.85, 0], 0.1, detail);
  part.join(ship, { at: [x, 0.08, z] });
  // Scorched ground and a painted pad.
  part.add('matte', new CylinderGeometry(2.5, 2.6, 0.14, pick(detail, 40, 20, 10)), {
    at: [x, 0.12, z],
    colour: (px, _, pz) => {
      const out = Math.hypot(px - x, pz - z);
      return out < 1.1 ? '#4b4d54' : '#c2c5cc';
    },
  });
  if (detail < 2)
    part.add('gloss', new TorusGeometry(2.15, 0.07, 4, pick(detail, 48, 24, 12)), {
      at: [x, 0.19, z],
      turn: [Math.PI / 2, 0, 0],
      size: [1, 1, 0.3],
      colour: PAINT.yellow,
    });
}

/** An astronaut who faces +Z, with one arm where it is put. */
function astronaut(part: Part, at: Point, turn: number, detail: Detail, hand: Point): void {
  const suit = blend(
    0.08,
    egg([0, 1.05, 0], [0.27, 0.32, 0.22]),
    mirrored(limb([0.13, 0.8, 0], [0.16, 0.2, 0.02], 0.14, 0.12)),
    mirrored(limb([0.16, 0.1, 0], [0.17, 0.09, 0.12], 0.13, 0.11)),
    slab([0, 1.12, -0.25], [0.22, 0.3, 0.12], 0.08),
    limb([-0.25, 1.22, 0], [-0.42, 0.86, 0.12], 0.11, 0.09),
    limb([0.25, 1.22, 0], hand, 0.11, 0.09),
    ball([0, 1.52, 0], 0.24),
  );
  const figure = new Part();
  figure.add(
    'matte',
    sculpt(
      suit,
      [-0.7, -0.04, -0.45],
      [0.75, 2, 0.75],
      pick(detail, 0.055, 0.09, 0.2),
      (px, y, z) =>
        z < -0.2
          ? '#aab0ba'
          : Math.abs(y - 0.76) < 0.05 && Math.abs(px) < 0.3
            ? '#e07a2f'
            : '#f4f3ef',
    ),
  );
  figure.add('gold', new SphereGeometry(0.2, pick(detail, 18, 10, 6), pick(detail, 12, 7, 5)), {
    at: [0, 1.54, 0.08],
    size: [1.02, 0.82, 1],
    colour: '#e9b44c',
  });
  if (detail < 2)
    figure.box('gloss', [0.2, 0.12, 0.04], { at: [0, 1.12, 0.22], colour: '#5b8fd0' });
  part.join(figure, { at, turn: [0, turn, 0] });
}

/** Two glass domes joined by a passage, with plants growing in one of them. */
function base(part: Part, [x, z]: Flat, detail: Detail): void {
  const home = new Part();
  for (const [dx, dz, radius] of [
    [0, 0, 1.5],
    [2.35, 0.7, 1.05],
  ] as const) {
    const sides = pick(detail, 28, 14, 8);
    home.add(
      'gloss',
      lathe(
        [
          [radius + 0.16, 0],
          [radius + 0.16, 0.42],
          [radius, 0.52],
          [0, 0.5],
        ],
        sides,
      ),
      { at: [dx, 0, dz], colour: PAINT.white },
    );
    home.add('gloss', new TorusGeometry(radius + 0.15, 0.05, 6, sides), {
      at: [dx, 0.22, dz],
      turn: [Math.PI / 2, 0, 0],
      colour: '#e07a2f',
    });
    home.add(
      'glass',
      new SphereGeometry(radius, sides, pick(detail, 10, 6, 4), 0, Math.PI * 2, 0, Math.PI / 2),
      { at: [dx, 0.5, dz], size: [1, 0.86, 1], colour: '#cfe8f5' },
    );
    const ribs = pick(detail, 4, 4, 0);
    for (let rib = 0; rib < ribs; rib++)
      home.add(
        'metal',
        new TorusGeometry(
          radius * 1.004,
          0.028,
          pick(detail, 6, 4, 3),
          pick(detail, 26, 14, 7),
          Math.PI,
        ),
        {
          at: [dx, 0.5, dz],
          turn: [0, (rib / ribs) * Math.PI, 0],
          size: [1, 0.864, 1],
          colour: SILVER,
        },
      );
    home.add('metal', new CylinderGeometry(0.2, 0.26, 0.12, pick(detail, 12, 8, 5)), {
      at: [dx, 0.5 + radius * 0.87, dz],
      colour: SILVER,
    });
  }
  home.add('gloss', new CylinderGeometry(0.55, 0.55, 1, pick(detail, 20, 10, 6)), {
    at: [1.35, 0.55, 0.4],
    turn: [0, -0.29, Math.PI / 2],
    colour: PAINT.white,
  });
  // The airlock at the front.
  home.add('gloss', rounded([1.2, 1.35, 1], 0.14, detail), {
    at: [0, 0.68, 1.6],
    colour: PAINT.white,
  });
  home.add('gloss', rounded([0.78, 1.05, 0.1], 0.05, detail), {
    at: [0, 0.6, 2.08],
    colour: '#5b8fd0',
  });
  if (detail < 2) {
    bulb(home, [0, 1.25, 2.14], 0.07, detail);
    for (let plant = 0; plant < 9; plant++) {
      const [angle, out] = [plant * 2.4, 0.25 + (plant % 3) * 0.32];
      home.add('leaf', new IcosahedronGeometry(0.2 + (plant % 2) * 0.09, detail === 0 ? 1 : 0), {
        at: [Math.sin(angle) * out, 0.72 + (plant % 3) * 0.08, Math.cos(angle) * out],
        size: [1, 1.5, 1],
        colour: plant % 3 ? '#4f9a4a' : '#7cc25a',
      });
    }
    home.add('gloss', rounded([0.7, 0.36, 0.5], 0.05, detail), {
      at: [2.35, 0.72, 0.7],
      colour: '#5b8fd0',
    });
    home.add('glow', rounded([0.5, 0.28, 0.04], 0.02, detail), {
      at: [2.35, 1.05, 0.62],
      turn: [-0.3, 0, 0],
      colour: '#7fe3c0',
    });
  }
  part.join(home, { at: [x, 0.16, z], turn: [0, 0.12, 0] });
}

/** The night sky at the back, cut out along the top in steps, with stars and the name in lights. */
function sky(part: Part, detail: Detail): void {
  const top = (u: number) => 5.1 + 1.5 * Math.sin(u * Math.PI) + 0.35 * Math.sin(u * 19);
  const [long, z] = [25.6, -11.2];
  const place = (u: number, v: number): Point => [
    (u - 0.5) * long,
    0.05 + v * top(u),
    z + 0.9 * (Math.abs(u - 0.5) * 2) ** 3,
  ];
  const [columns, rows] = [pick(detail, 48, 24, 10), pick(detail, 6, 3, 1)];
  part.add('matte', sheet(columns, rows, place), {
    colour: (_, y) =>
      `#${new Color('#2b3272').lerp(new Color('#0c0f2c'), Math.min(1, y / 5)).getHexString()}`,
  });
  part.add(
    'matte',
    sheet(
      columns,
      1,
      (u, v) => {
        const [x, y, pz] = place(u, v);
        return [x, y, pz - 0.14];
      },
      true,
    ),
    { colour: '#4a4d63' },
  );
  part.add(
    'metal',
    tube(
      Array.from({ length: 25 }, (_, index): Point => {
        const [x, y, pz] = place(index / 24, 1);
        return [x, y, pz - 0.07];
      }),
      0.1,
      detail === 0 ? 1 : 2,
    ),
    { colour: SILVER },
  );
  if (detail === 2) return;
  for (let index = 0; index < pick(detail, 90, 40, 0); index++) {
    const [u, v] = [(index * 0.618034) % 1, 0.3 + 0.66 * ((index * 0.754878) % 1)];
    const [x, y, pz] = place(u, v);
    if (Math.abs(x - 8.6) < 2 && y > 3.2) continue;
    const size = 0.03 + 0.05 * ((index * 0.37) % 1) ** 2;
    part.add(
      'glow',
      index % 9 === 0 && detail === 0
        ? cutout(star(4, size * 3.4, size), 0.02, 0)
        : new SphereGeometry(size, 5, 4),
      { at: [x, y, pz + 0.02], colour: index % 4 ? '#ffffff' : '#ffe9a8' },
    );
  }
  for (const [letters, x, y] of [
    ['MOON', -0.7, 5.15],
    ['BUGGIES', -0.7, 3.85],
  ] as const)
    lettering(
      part,
      letters,
      { at: [x, y, z + 0.2], height: 0.95, colour: '#ffd66b', material: 'glow' },
      detail,
    );
  for (const x of [-11, -5.5, 0, 5.5, 11])
    bar(
      part,
      'metal',
      [x, 0, z - 0.9],
      [x, 4.6, z - 0.12 + 0.9 * (Math.abs(x) / 12.8) ** 3],
      0.05,
      PAINT.iron,
      2,
    );
}

/** Lamps on crooked poles, like instruments that a crew left behind. */
function lampPost(part: Part, [x, y, z]: Point, turn: number, detail: Detail): void {
  const lamp = new Part();
  for (let leg = 0; leg < pick(detail, 3, 3, 0); leg++) {
    const angle = (leg / 3) * Math.PI * 2;
    bar(
      lamp,
      'metal',
      [Math.sin(angle) * 0.4, 0, Math.cos(angle) * 0.4],
      [0, 0.7, 0],
      0.025,
      SILVER,
      2,
    );
  }
  bar(lamp, 'metal', [0, 0.6, 0], [0, 2.5, 0], 0.035, SILVER, detail === 0 ? 1 : 2);
  lamp.add('metal', new CylinderGeometry(0.1, 0.32, 0.28, pick(detail, 16, 9, 6)), {
    at: [0, 2.6, 0.14],
    turn: [0.7, 0, 0],
    colour: '#e07a2f',
  });
  lamp.add('bulb', new SphereGeometry(0.2, pick(detail, 14, 8, 5), pick(detail, 8, 5, 4)), {
    at: [0, 2.5, 0.24],
    colour: '#eaf2ff',
  });
  part.join(lamp, { at: [x, y, z], turn: [0, turn, 0] });
}

function moon(detail: Detail): Part {
  const part = new Part();
  land(
    part,
    {
      half: SIZE,
      height,
      colour: (x, y, z) => dust(x, y, z).multiplyScalar(hollow(x, z)),
      cell: 0.36,
    },
    detail,
  );
  road(
    part,
    course,
    {
      half: HALF,
      y: FLOOR,
      colour: (x, y, z) => dust(x * 1.3, y, z * 1.3).multiplyScalar(0.8),
      shoulder: '#8b8d95',
      out: 0.55,
    },
    detail,
  );
  if (detail < 2) {
    for (const right of [-1.05, 0.15, 1.05])
      stripe(part, course, [right - 0.12, right + 0.12], FLOOR + 0.014, '#686a72', detail);
    // Small lamps set into the edges of the road.
    const count = Math.round(course.length / 2.2);
    for (let index = 0; index < count; index++)
      for (const side of [-1, 1]) {
        const at = beside(course, (index / count) * course.length, side * (HALF + 0.12), FLOOR);
        part.add('metal', new CylinderGeometry(0.1, 0.13, 0.12, pick(detail, 10, 6, 4)), {
          at: [at[0], at[1] + 0.05, at[2]],
          colour: '#555962',
        });
        part.add('glow', new SphereGeometry(0.07, pick(detail, 8, 6, 4), 5), {
          at: [at[0], at[1] + 0.12, at[2]],
          colour: side > 0 ? '#7fd8ff' : '#ffb35c',
        });
      }
  }
  rocket(part, ROCKET, detail);
  base(part, [-2.1, -8.3], detail);
  sky(part, detail);
  astronaut(part, [-3.9, 0.22, -4.3], 0.5, detail, [0.5, 1.75, 0.15]);
  if (detail < 2) astronaut(part, [6.6, 0.24, 1.9], -0.6, detail, [0.42, 1.0, 0.5]);
  // A flag that never needs any wind.
  bar(part, 'metal', [-2.9, 0.15, -3.9], [-2.9, 2.5, -3.9], 0.03, SILVER, 1);
  twoSided(
    part,
    'cloth',
    (flip) =>
      sheet(
        pick(detail, 8, 4, 2),
        1,
        (u, v) => [-2.9 + u * 1.3, 2.45 - v * 0.8, -3.9 + Math.sin(u * 7) * 0.05],
        flip,
      ),
    {
      colour: (x) => (x < -2.45 ? PAINT.navy : x < -2.02 ? PAINT.yellow : '#e07a2f'),
    },
  );
  // The gate over the start, held up by two masts.
  const { x, z, heading } = course.at(1.4);
  const gate = new Part();
  for (const side of [-1, 1]) {
    gate.join(truss(3.9, 0.36, SILVER, detail), { at: [side * (HALF + 0.75), 0, 0] });
    gate.add('gloss', new SphereGeometry(0.3, pick(detail, 16, 9, 6), pick(detail, 10, 6, 4)), {
      at: [side * (HALF + 0.75), 4.1, 0],
      colour: '#e07a2f',
    });
  }
  gate.add('gloss', rounded([HALF * 2 + 1.5, 0.62, 0.3], 0.1, detail), {
    at: [0, 3.65, 0],
    colour: '#2b3272',
  });
  if (detail < 2)
    for (const face of [0, Math.PI])
      for (let phase = 0; phase < 5; phase++) {
        // The Moon from new to full and back.
        const at = (phase - 2) * 0.82;
        const out = face ? -0.16 : 0.16;
        gate.add('glow', new CylinderGeometry(0.2, 0.2, 0.02, pick(detail, 20, 10, 6)), {
          at: [at, 3.65, out],
          turn: [Math.PI / 2, 0, 0],
          colour: '#f4efd8',
        });
        if (phase !== 2)
          gate.add('gloss', new CylinderGeometry(0.2, 0.2, 0.02, pick(detail, 20, 10, 6)), {
            at: [at + (phase - 2) * 0.1 * (face ? -1 : 1), 3.65, out * 1.08],
            turn: [Math.PI / 2, 0, 0],
            colour: '#2b3272',
          });
      }
  part.join(gate, { at: [x, 0.05, z], turn: [0, heading, 0] });
  for (const [bx, bz, size] of [
    [-12.3, 3, 0.55],
    [12.2, 1.6, 0.6],
    [12.3, -4.4, 0.42],
    [-1.4, 2.6, 0.3],
    [2, 2.9, 0.35],
    [-9.6, -10.3, 0.7],
    [0.4, -3.1, 0.4],
    [6.4, -9.9, 0.55],
    [-11.9, -9, 0.5],
    [-9.4, 9.6, 0.4],
    [9.6, 9.9, 0.45],
    [0.4, 9.9, 0.35],
  ] as const)
    boulder(
      part,
      [bx, height(bx, bz) - 0.06, bz],
      [size, size * 0.7, size * 0.85],
      '#8d8f98',
      detail,
    );
  lampPost(part, [-12, height(-12, 7), 7.2], 2.2, detail);
  lampPost(part, [12, height(12, 7), 7.2], -2.2, detail);
  lampPost(part, [7.2, height(7.2, 0.4), 0.6], 0.4, detail);
  lampPost(part, [-8.4, height(-8.4, 2.6), 2.9], 2.6, detail);
  // A walkway of grating in front of the buggies.
  for (const way of WAYS)
    planks(part, [way, 0.17, 9.6], [1.7, 4], SILVER, detail === 0 ? 1 : 2, 0.12);
  part.box('metal', [16.5, 0.14, 1.1], { at: [0, 0.1, 8.55], colour: '#9aa0aa' }, 1.2);
  part.box('gloss', [16.5, 0.015, 0.1], { at: [0, 0.178, 8.1], colour: PAINT.yellow });
  const runs: Flat[][] = [
    ...frontRuns(SIZE[0], SIZE[1], WAYS, 0.95),
    [SIZE, [SIZE[0], -SIZE[1]], [-SIZE[0], -SIZE[1]], [-SIZE[0], SIZE[1]]],
  ];
  if (detail === 2) farFence(part, runs, 0.95, SILVER, 'metal');
  else
    logFence(part, runs, { colour: SILVER, high: 0.95, thick: 0.045, material: 'metal' }, detail);
  WAYS.forEach((way, index) => archway(part, [way, 0, SIZE[1]], index === 0, detail));
  return part;
}

function earth(detail: Detail): Part {
  const part = new Part();
  part.add('glow', new SphereGeometry(1.5, pick(detail, 40, 20, 10), pick(detail, 26, 13, 7)), {
    colour: (x, y, z) => {
      const landHere =
        bump(x * 1.5 + 3, y * 1.6, z * 1.5) + 0.5 * bump(x * 3.4, y * 3.1 + 2, z * 3.6);
      const cloud = bump(x * 2.4 + 8, y * 5.2, z * 2.4 + 1);
      return Math.abs(y) > 1.33 || cloud > 0.62
        ? '#dfeaf2'
        : landHere > 0.2
          ? '#4c9a50'
          : '#2a6cc0';
    },
  });
  return part;
}

/** Somebody who lives here: green, with three eyes on stalks, and shy. It faces +Z. */
function alien(detail: Detail): Part {
  const part = new Part();
  const body = blend(
    0.12,
    egg([0, 0.45, 0], [0.38, 0.5, 0.34]),
    egg([0, 0.86, 0.03], [0.36, 0.27, 0.32]),
    limb([0, 1.0, 0], [0, 1.32, 0], 0.05),
    mirrored(limb([0.16, 1.0, 0], [0.34, 1.26, 0], 0.05)),
    limb([-0.33, 0.55, 0], [-0.55, 0.3, 0.15], 0.08, 0.07),
    limb([0.33, 0.55, 0], [0.62, 0.98, 0.1], 0.08, 0.07),
  );
  part.add(
    'gloss',
    sculpt(
      carve(0.03, body, egg([0, 0.76, 0.36], [0.17, 0.05, 0.1])),
      [-0.75, -0.1, -0.45],
      [0.8, 1.45, 0.5],
      pick(detail, 0.05, 0.08, 0.24),
      (x, y, z) =>
        z > 0.27 && Math.abs(y - 0.76) < 0.07 && Math.abs(x) < 0.2
          ? '#38502b'
          : y < 0.5 && z > 0.18 && Math.abs(x) < 0.24
            ? '#c5e88a'
            : '#76c04b',
    ),
  );
  for (const [x, y] of [
    [0, 1.38],
    [-0.36, 1.31],
    [0.36, 1.31],
  ] as Flat[]) {
    part.add('gloss', new SphereGeometry(0.115, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
      at: [x, y, 0],
      colour: PAINT.white,
    });
    if (detail < 2)
      part.add('gloss', new SphereGeometry(0.055, 10, 8), { at: [x, y, 0.075], colour: '#1c1f2a' });
  }
  return part;
}

/** An open buggy on a tubular frame, wrapped in gold foil. It faces -Z. */
function buggy(colour: string, detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.055, 0.09, 0.2);
  const hull = carve(
    0.05,
    blend(
      0.08,
      slab([0, 0.5, 0], [0.42, 0.1, 0.98], 0.08),
      egg([0, 0.6, -0.9], [0.42, 0.24, 0.32]),
      slab([0, 0.66, 0.86], [0.46, 0.22, 0.26], 0.1),
    ),
    slab([0, 0.86, -0.12], [0.62, 0.26, 0.5], 0.08),
  );
  part.add(
    'gloss',
    sculpt(hull, [-0.62, 0.34, -1.3], [0.62, 1.0, 1.26], cell, (_, y, z) =>
      y < 0.5 ? '#3c4048' : z < -0.68 && y > 0.7 ? PAINT.white : colour,
    ),
  );
  // The foil: small facets that catch the light.
  if (detail < 2)
    for (const side of [-1, 1])
      part.add(
        'gold',
        sheet(pick(detail, 10, 5, 2), pick(detail, 3, 2, 1), (u, v): Point => [
          side * (0.47 + 0.02 * Math.sin(u * 31 + v * 17)),
          0.42 + v * 0.17,
          (u - 0.5) * 1.0 * -side,
        ]).toNonIndexed(),
        { colour: '#e2ae45' },
      );
  // Mudguards on short arms.
  for (const side of [-1, 1])
    for (const z of [-0.8, 0.8]) {
      const arch = (flip: boolean) =>
        sheet(
          1,
          pick(detail, 10, 6, 4),
          (u, v): Point => {
            const angle = -1.1 + v * 2.2;
            return [
              side * (0.5 + u * 0.27),
              0.36 + Math.cos(angle) * 0.46,
              z + Math.sin(angle) * 0.46,
            ];
          },
          flip,
        );
      twoSided(part, 'gloss', arch, { colour });
      bar(part, 'metal', [side * 0.3, 0.42, z], [side * 0.62, 0.36, z], 0.04, SILVER, 2);
    }
  for (const x of [-0.33, 0.33]) {
    part.add('cloth', rounded([0.5, 0.11, 0.46], 0.045, detail), {
      at: [x, 0.62, 0.22],
      colour: '#3f4652',
    });
    part.add('cloth', rounded([0.5, 0.62, 0.1], 0.045, detail), {
      at: [x, 0.93, 0.5],
      turn: [0.16, 0, 0],
      colour: '#3f4652',
    });
    if (detail < 2)
      for (const strap of [-0.13, 0.13])
        part.box('cloth', [0.05, 0.5, 0.02], {
          at: [x + strap, 0.93, 0.44],
          turn: [0.16, 0, 0],
          colour: '#e07a2f',
        });
  }
  // Bumpers.
  for (const end of [-1, 1])
    part.add(
      'matte',
      tube(
        [
          [-0.62, 0.42, end * 0.98],
          [-0.42, 0.42, end * 1.18],
          [0, 0.42, end * 1.22],
          [0.42, 0.42, end * 1.18],
          [0.62, 0.42, end * 0.98],
        ],
        0.05,
        detail,
      ),
      { colour: '#2c2e34' },
    );
  if (detail === 2) return part;
  part.add(
    'metal',
    tube(
      [
        [-0.56, 0.6, 0.64],
        [-0.58, 1.3, 0.74],
        [-0.46, 1.62, 0.74],
        [0.46, 1.62, 0.74],
        [0.58, 1.3, 0.74],
        [0.56, 0.6, 0.64],
      ],
      0.03,
      detail,
    ),
    { colour: SILVER },
  );
  const { x, y, z } = motion.car.steering;
  bar(part, 'metal', [x, 0.6, -0.66], [x, y - 0.01, z - 0.02], 0.022, '#3b3f45', 1);
  part.add('gloss', rounded([0.96, 0.2, 0.1], 0.04, detail), {
    at: [0, 0.84, -0.62],
    turn: [-0.5, 0, 0],
    colour: '#3c4048',
  });
  for (const [dx, tint] of [
    [-0.08, '#7fe3c0'],
    [0.1, '#ffd66b'],
    [0.28, '#ff8a6b'],
  ] as const)
    part.add('glow', new CylinderGeometry(0.045, 0.045, 0.02, 12), {
      at: [dx, 0.87, -0.565],
      turn: [Math.PI / 2 - 0.5, 0, 0],
      colour: tint,
    });
  for (const side of [-0.24, 0.24]) headlamp(part, [side, 0.66, -1.18], 0.09, detail);
  // Oxygen bottles, and the mast for the dish.
  for (const dx of [-0.28, 0, 0.24]) {
    part.add('metal', new CylinderGeometry(0.1, 0.1, 0.42, pick(detail, 12, 8, 5)), {
      at: [dx, 1.05, 0.98],
      colour: dx === 0 ? '#e07a2f' : PAINT.white,
    });
    part.add('metal', new SphereGeometry(0.1, 10, 6), { at: [dx, 1.26, 0.98], colour: SILVER });
  }
  bar(part, 'metal', [0.5, 0.7, 0.98], [0.5, 1.9, 0.98], 0.022, SILVER, 1);
  return part;
}

/** A wheel of wire mesh with a tread of chevrons, made for dust. It turns about its X axis. */
function wheel(detail: Detail): Part {
  const part = new Part();
  const [radius, wide] = [0.36, 0.25];
  const sides = pick(detail, 26, 14, 8);
  part.add(
    'metal',
    lathe(
      [
        [radius * 0.78, -wide / 2],
        [radius * 0.94, -wide / 2],
        [radius * 0.97, 0],
        [radius * 0.94, wide / 2],
        [radius * 0.78, wide / 2],
      ],
      sides,
    ),
    { turn: [0, 0, -Math.PI / 2], colour: '#7b808a' },
  );
  part.add(
    'metal',
    lathe(
      [
        [radius * 0.78, wide / 2],
        [radius * 0.8, 0],
        [radius * 0.78, -wide / 2],
      ],
      sides,
    ),
    { turn: [0, 0, -Math.PI / 2], colour: '#5a5e67' },
  );
  part.add(
    'gold',
    new CylinderGeometry(radius * 0.26, radius * 0.26, wide * 0.8, pick(detail, 14, 9, 6)),
    { turn: [0, 0, Math.PI / 2], colour: '#e2ae45' },
  );
  for (let spoke = 0; spoke < pick(detail, 8, 6, 4); spoke++) {
    const angle = (spoke / pick(detail, 8, 6, 4)) * Math.PI * 2;
    for (const side of detail === 2 ? [0] : [-0.3, 0.3])
      bar(
        part,
        'metal',
        [side * wide, 0, 0],
        [side * wide, Math.cos(angle) * radius * 0.84, Math.sin(angle) * radius * 0.84],
        0.014,
        SILVER,
        2,
      );
  }
  if (detail > 0) return part;
  for (let chevron = 0; chevron < 16; chevron++)
    for (const side of [-1, 1]) {
      const angle = (chevron / 16) * Math.PI * 2;
      part.box(
        'metal',
        [wide * 0.52, 0.016, 0.035],
        {
          at: [
            side * wide * 0.23,
            Math.cos(angle) * radius * 0.975,
            Math.sin(angle) * radius * 0.975,
          ],
          turn: [angle, side * 0.5, 0],
          colour: '#d9dde4',
        },
        9,
      );
    }
  return part;
}

/** A small dish that sweeps the sky. */
function dish(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 20, 10, 6);
  const bowl = new Part();
  bowl.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [0.12, 0.015],
        [0.22, 0.06],
        [0.29, 0.13],
      ],
      sides,
    ),
    { colour: SILVER },
  );
  bowl.add(
    'gloss',
    lathe(
      [
        [0.3, 0.13],
        [0.23, 0.075],
        [0.12, 0.03],
        [0, 0.02],
      ],
      sides,
    ),
    { colour: PAINT.white },
  );
  bar(bowl, 'metal', [0, 0, 0], [0, 0.22, 0], 0.01, PAINT.iron, 2);
  bowl.add('glow', new SphereGeometry(0.03, 8, 6), { at: [0, 0.23, 0], colour: '#ff8a6b' });
  part.join(bowl, { at: [0, 0.08, -0.05], turn: [-1.05, 0, 0] });
  part.add('metal', new CylinderGeometry(0.04, 0.05, 0.12, 8), { colour: PAINT.iron });
  return part;
}

export default {
  build: (detail) => ({
    static: moon(detail),
    earth: earth(detail),
    alien: alien(detail),
    dish: dish(detail),
    wheel: wheel(detail),
    'steering-wheel': steering(0.15, '#e07a2f', detail),
    'car-0': buggy('#e07a2f', detail),
    'car-1': buggy('#5b8fd0', detail),
    'car-2': buggy('#e9e6dc', detail),
  }),
  shading: 0.6,
  isApart: true,
} satisfies ModelSource;
