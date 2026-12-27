import { ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';
import definition from '../../../src/simulation/content/rides/snowmobiles.json' with { type: 'json' };
import { courseOf } from '../../../src/simulation/rides/course.ts';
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
  handlebars,
  headlamp,
  kerbs,
  land,
  road,
  smooth,
  stripe,
} from '../kit/explore-drive.ts';
import type { Flat, Point } from '../kit/explore-drive.ts';
import { ICE, SNOW, drift, icicles, logCabin, snowPine, snowy } from '../kit/explore-snow.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { lettering } from '../kit/round.ts';
import { bump, faceted } from '../kit/scenery.ts';
import { blend, carve, egg, limb, sculpt, slab } from '../kit/sculpt.ts';
import { frontRuns, logFence } from '../kit/station.ts';

const { motion } = definition;
const { ground, floor: FLOOR } = motion;
const course = courseOf(ground);
const LAP = course.length;
const HALF = ground.width / 2;
const SIZE: Flat = [16.2, 11.7];
const WAYS = [-6, 6] as const;
const OAK = '#8a5a36';
const MAN: Flat = [-7.2, -0.6];
const CABIN: Flat = [7.6, -0.2];
/** Where the snow is cleared, so that people can walk up to the snowmobiles. */
const isOpen = (from: number, to: number) => from > LAP - 21 && to < LAP + 0.1;
const away = fromRoad(course);

function height(x: number, z: number): number {
  const off = away(x, z) - HALF - 0.4;
  let y =
    0.08 + 0.3 * smooth(0.1, 1.6, off) + 0.22 * bump(x * 0.7, 0, z * 0.7) * smooth(0.2, 1.8, off);
  y += 1.1 * smooth(3.2, 0.6, Math.hypot((x - 0.4) / 1.25, z + 8.4)) * smooth(0, 1.6, off);
  const [toMan, toCabin] = [
    Math.hypot(x - MAN[0], z - MAN[1]),
    Math.max(Math.abs(x - CABIN[0]) - 2.3, Math.abs(z - CABIN[1]) - 1.6),
  ];
  y = 0.24 + (y - 0.24) * Math.min(smooth(1.4, 2.4, toMan), smooth(0.2, 1.2, toCabin));
  if (z > 7.9) y = 0.05 + (y - 0.05) * smooth(9.6, 11.2, Math.abs(x));
  return Math.max(0.02, y);
}

/** A snowman as tall as a house, with a hat, a scarf and a carrot. One of its arms is another part. */
function snowman(part: Part, [x, z]: Flat, detail: Detail): void {
  const man = new Part();
  const body = blend(
    0.22,
    egg([0, 1.15, 0], [1.42, 1.25, 1.36]),
    egg([0, 2.75, 0], [1.08, 0.98, 1.02]),
    egg([0, 4.0, 0], [0.76, 0.72, 0.74]),
  );
  man.add(
    'matte',
    sculpt(
      body,
      [-1.6, -0.1, -1.5],
      [1.6, 4.9, 1.5],
      pick(detail, 0.17, 0.27, 0.55),
      (px, py, pz) => `#${snowy(px, py, pz).getHexString()}`,
    ),
  );
  // A top hat with a sprig of holly.
  const sides = pick(detail, 28, 14, 8);
  man.add(
    'cloth',
    lathe(
      [
        [1.05, 0.02],
        [1.08, 0.08],
        [0.66, 0.14],
        [0.62, 0.5],
        [0.66, 1.1],
        [0.6, 1.17],
        [0, 1.17],
      ],
      sides,
    ),
    { at: [0.05, 4.5, -0.04], turn: [-0.06, 0, -0.1], colour: '#2a2d36' },
  );
  man.add('cloth', new CylinderGeometry(1.05, 1.0, 0.04, sides), {
    at: [0.05, 4.5, -0.04],
    turn: [-0.06, 0, -0.1],
    colour: '#2a2d36',
  });
  man.add('cloth', new CylinderGeometry(0.655, 0.675, 0.24, sides, 1, true), {
    at: [0.075, 4.78, -0.05],
    turn: [-0.06, 0, -0.1],
    colour: PAINT.red,
  });
  man.add('gloss', new ConeGeometry(0.14, 1.0, pick(detail, 14, 8, 5)), {
    at: [0, 4.0, 1.15],
    turn: [Math.PI / 2 + 0.08, 0, 0],
    colour: '#f08a2c',
  });
  const coal = (px: number, py: number, pz: number, size: number) =>
    man.add(
      'gloss',
      faceted(new SphereGeometry(size, pick(detail, 9, 6, 4), pick(detail, 6, 4, 3))),
      { at: [px, py, pz], colour: '#23252b' },
    );
  for (const side of [-1, 1]) coal(side * 0.27, 4.24, 0.66, 0.1);
  if (detail < 2)
    for (let tooth = -3; tooth <= 3; tooth++)
      coal(tooth * 0.11, 3.72 + tooth * tooth * 0.018, 0.69 - Math.abs(tooth) * 0.02, 0.05);
  for (let button = 0; button < 3; button++)
    coal(0, 3.2 - button * 0.42, [0.93, 1.02, 0.98][button] as number, 0.11);
  // The scarf goes round once and hangs down.
  man.add(
    'cloth',
    tube(
      Array.from({ length: 13 }, (_, index): Point => {
        const angle = (index / 12) * Math.PI * 2;
        return [Math.sin(angle) * 0.86, 3.46 + 0.05 * Math.cos(angle * 2), Math.cos(angle) * 0.84];
      }),
      0.19,
      detail,
    ),
    {
      colour: (px, _, pz) => (Math.floor(Math.atan2(px, pz) * 3.2) % 2 ? PAINT.red : PAINT.yellow),
    },
  );
  man.add('cloth', rounded([0.36, 1.3, 0.14], 0.05, detail), {
    at: [0.52, 2.85, 0.95],
    turn: [0.06, 0.3, 0.12],
    colour: (_, y) => (Math.floor(y * 4.2) % 2 ? PAINT.red : PAINT.yellow),
  });
  // The arm that holds a broom.
  bar(man, 'wood', [-0.9, 2.9, 0.1], [-1.75, 2.5, 0.7], 0.07, '#6b4a35', detail === 0 ? 1 : 2);
  bar(man, 'wood', [-1.8, 0.1, 0.85], [-1.68, 4.1, 0.62], 0.05, OAK, 1);
  man.add('cloth', new CylinderGeometry(0.1, 0.36, 0.8, pick(detail, 14, 8, 5)), {
    at: [-1.67, 4.45, 0.6],
    turn: [Math.PI, 0, 0],
    colour: '#d9b45a',
  });
  part.join(man, { at: [x, 0.2, z], turn: [0, 0.12, 0] });
}

/** Twigs for an arm, reaching out to +X from its shoulder. */
function arm(detail: Detail): Part {
  const part = new Part();
  const twig = (a: Point, b: Point, thick: number) =>
    bar(part, 'wood', a, b, thick, '#6b4a35', detail === 0 ? 1 : 2);
  twig([-0.35, -0.1, 0], [0.75, 0.55, 0.1], 0.07);
  twig([0.75, 0.55, 0.1], [1.15, 1.15, 0.1], 0.05);
  twig([1.15, 1.15, 0.1], [1.05, 1.5, 0.1], 0.03);
  twig([1.15, 1.15, 0.1], [1.5, 1.35, 0.15], 0.03);
  twig([0.95, 0.85, 0.1], [1.4, 0.95, 0.1], 0.03);
  part.add('cloth', new SphereGeometry(0.17, pick(detail, 12, 8, 5), pick(detail, 9, 6, 4)), {
    at: [1.13, 1.13, 0.1],
    size: [1, 1.15, 0.7],
    colour: PAINT.red,
  });
  return part;
}

/** Blocks of ice that lean together over the road. */
function iceArch(part: Part, metres: number, detail: Detail): void {
  const { x, z, heading } = course.at(metres);
  const lift = course.heightAt(metres);
  const arch = new Part();
  const count = 9;
  const [wide, high] = [HALF + 1.0, 3.6];
  for (let index = 0; index < count; index++) {
    const angle = ((index + 0.5) / count) * Math.PI;
    const block: Point = [1.15, (Math.PI * (wide + high)) / 2 / count + 0.2, 1.7];
    const shape = faceted(rounded(block, 0.16, detail === 0 ? 1 : 2));
    arch.add('gloss', shape, {
      at: [Math.cos(angle) * wide, Math.sin(angle) * high, 0],
      turn: [0.05 * Math.sin(index * 3), 0.12 * Math.sin(index * 5), angle],
      colour: (px, py) => (bump(px * 2, py * 2, index) > 0 ? ICE : '#c8ecfa'),
      vary: 0.06,
    });
    if (index > 1 && index < count - 2)
      arch.add(
        'matte',
        new SphereGeometry(
          0.6,
          pick(detail, 12, 7, 5),
          pick(detail, 6, 4, 3),
          0,
          Math.PI * 2,
          0,
          Math.PI / 2,
        ),
        {
          at: [Math.cos(angle) * (wide + 0.4), Math.sin(angle) * (high + 0.42), 0],
          size: [1.1, 0.5, 1.5],
          turn: [0, 0, (angle - Math.PI / 2) * 0.8],
          colour: SNOW,
        },
      );
  }
  for (const face of [-0.75, 0.75])
    for (const [a, b] of [
      [0.32, 0.5],
      [0.5, 0.68],
    ] as Flat[]) {
      const at = (share: number): Point => [
        Math.cos(share * Math.PI) * (wide - 0.55),
        Math.sin(share * Math.PI) * (high - 0.5),
        face,
      ];
      icicles(arch, at(a), at(b), 7, 0.6, detail);
    }
  part.join(arch, { at: [x, FLOOR + lift - 0.25, z], turn: [0, heading, 0] });
}

function slopes(detail: Detail): Part {
  const part = new Part();
  land(part, { half: SIZE, height, colour: snowy, cell: 0.55 }, detail);
  road(
    part,
    course,
    {
      half: HALF,
      y: FLOOR,
      colour: (x, _, z) => (bump(x * 1.6, 0, z * 1.6) > 0.25 ? '#dbe8f5' : '#cfdff0'),
      shoulder: '#e9f1fa',
      out: 0.6,
    },
    detail,
  );
  if (detail < 2)
    for (const right of [-1.1, -0.55, 0.45, 1.05])
      stripe(part, course, [right - 0.14, right + 0.14], FLOOR + 0.014, '#b3c9e0', detail);
  // Soft banks of snow that the snowmobiles cannot cross.
  for (const side of [-1, 1] as const)
    kerbs(
      part,
      course,
      {
        outline: [
          [HALF + 0.03, -0.05],
          [HALF + 0.05, 0.16],
          [HALF + 0.16, 0.34],
          [HALF + 0.38, 0.42],
          [HALF + 0.62, 0.34],
          [HALF + 0.85, -0.12],
        ],
        side,
        long: 1.5,
        colours: [SNOW, '#e4eefa', SNOW, '#edf4fc'],
        material: 'matte',
        ...(side > 0 && { isOpen }),
        vary: 0.01,
      },
      detail,
    );
  // Marker poles with red tops, bent a little by the wind.
  const poles = Math.round(LAP / pick(detail, 5.5, 5.5, 14));
  for (let index = 0; index < poles; index++) {
    const at = course.at((index / poles) * LAP);
    const lift = course.heightAt((index / poles) * LAP);
    const [px, pz] = [
      at.x - Math.cos(at.heading) * (HALF + 0.42),
      at.z + Math.sin(at.heading) * (HALF + 0.42),
    ];
    bar(part, 'gloss', [px, FLOOR + lift, pz], [px, FLOOR + lift + 0.95, pz], 0.035, PAINT.red, 2);
    bar(
      part,
      'gloss',
      [px, FLOOR + lift + 0.95, pz],
      [px, FLOOR + lift + 1.25, pz],
      0.036,
      '#ffb23c',
      2,
    );
  }
  snowman(part, MAN, detail);
  iceArch(part, 40.5, detail);
  part.join(logCabin([4.4, 2.3, 3], detail), { at: [CABIN[0], 0.2, CABIN[1]], turn: [0, 0.1, 0] });
  drift(part, [CABIN[0] - 2.4, 0.15, CABIN[1] + 1.4], [0.9, 0.7, 0.7], detail);
  drift(part, [CABIN[0] + 2.3, 0.15, CABIN[1] - 1.2], [0.9, 0.8, 0.9], detail);
  // Skis and a sledge leaning by the door.
  if (detail < 2) {
    for (const [dx, colour] of [
      [1.05, PAINT.red],
      [1.22, PAINT.red],
      [1.5, '#2d6fb0'],
      [1.67, '#2d6fb0'],
    ] as const)
      part.add('gloss', rounded([0.1, 1.75, 0.03], 0.012, detail), {
        at: [CABIN[0] + dx + 0.15, 1.05, CABIN[1] + 1.72],
        turn: [-0.14, 0.1, 0],
        colour,
      });
    // A garland of lights under the eaves.
    for (let light = 0; light < 15; light++)
      bulb(
        part,
        [
          CABIN[0] - 2.35 + light * 0.335,
          2.14 - 0.06 * Math.abs(Math.sin(light * 0.63)),
          CABIN[1] + 2.1 - light * 0.034,
        ],
        0.05,
        detail,
      );
  }
  for (const [px, pz, high] of [
    [0.4, -8.8, 5.4],
    [-1.4, -9.6, 4.2],
    [2.1, -9.8, 4.6],
    [0.6, -6.2, 3.4],
    [-15, -10.6, 4.8],
    [-15.3, -3, 3.4],
    [-15.2, 10, 4.4],
    [-13.7, 10.9, 3.2],
    [15.3, 9.8, 4.6],
    [14, 10.8, 3.3],
    [15.2, -9.8, 5.2],
    [13.2, -10.6, 4.1],
    [10.9, -9.9, 4.6],
    [15.4, -6.6, 3.5],
    [-9.7, -3.3, 3.2],
    [-3.4, 1.9, 2.7],
    [4.3, 2.7, 2.6],
    [10.3, 2.3, 2.3],
    [-10.2, 2.5, 2.6],
    [-9.4, -11, 3.4],
    [5.4, -11, 3.2],
  ] as const) {
    if (detail === 2 && high < 3.5) continue;
    snowPine(part, [px, height(px, pz) - 0.05, pz], high, detail);
  }
  // The name, carved on a board that stands in the drifts.
  for (const side of [-3.5, 3.5]) {
    bar(part, 'wood', [side, 0, 2.6], [side, 3.7, 2.6], 0.15, OAK, detail === 0 ? 1 : 2);
    drift(part, [side, 3.68, 2.6], [0.24, 0.16, 0.24], detail);
  }
  part.add('wood', rounded([7.6, 1.15, 0.2], 0.08, detail), {
    at: [0, 2.7, 2.62],
    colour: '#a56f43',
  });
  part.add('wood', rounded([7.2, 0.85, 0.1], 0.04, detail), {
    at: [0, 2.7, 2.7],
    colour: '#6f4527',
  });
  lettering(
    part,
    'SNOWMOBILES',
    { at: [0, 2.7, 2.78], height: 0.6, colour: SNOW, material: 'gloss' },
    detail,
  );
  part.add('matte', rounded([7.7, 0.24, 0.4], 0.11, detail), { at: [0, 3.34, 2.62], colour: SNOW });
  icicles(part, [-3.7, 2.14, 2.64], [3.7, 2.14, 2.64], 26, 0.34, detail);
  // A boardwalk where people get on, swept clear.
  planks(part, [-1.6, 0.17, 9.25], [21, 1.5], '#b98550', detail, 0.1);
  part.box('gloss', [21, 0.015, 0.1], { at: [-1.6, 0.176, 8.62], colour: PAINT.yellow });
  for (const way of WAYS) planks(part, [way, 0.165, 10.9], [1.8, 1.8], '#b98550', detail, 0.1);
  for (const px of [-11, -1.6, 1.4, 9]) {
    bar(part, 'wood', [px, 0, 10.6], [px, 2.2, 10.6], 0.06, OAK, detail === 0 ? 1 : 2);
    part.add('bulb', new CylinderGeometry(0.16, 0.12, 0.3, 6), {
      at: [px, 2.36, 10.6],
      colour: '#ffe2a0',
    });
    part.add('matte', new ConeGeometry(0.28, 0.24, pick(detail, 10, 7, 5)), {
      at: [px, 2.63, 10.6],
      colour: SNOW,
    });
  }
  const runs: Flat[][] = [
    ...frontRuns(SIZE[0], SIZE[1], WAYS, 0.95),
    [SIZE, [SIZE[0], -SIZE[1]], [-SIZE[0], -SIZE[1]], [-SIZE[0], SIZE[1]]],
  ];
  if (detail === 2) farFence(part, runs, 1, OAK);
  else {
    logFence(part, runs, { colour: OAK, high: 1, thick: 0.06 }, detail);
    // Snow lies along the top rail.
    for (const run of runs)
      run.slice(1).forEach((end, index) => {
        const start = run[index] as Flat;
        const long = Math.hypot(end[0] - start[0], end[1] - start[1]);
        part.add('matte', rounded([long, 0.07, 0.11], 0.03, 1), {
          at: [(start[0] + end[0]) / 2, 0.95, (start[1] + end[1]) / 2],
          turn: [0, Math.atan2(start[1] - end[1], end[0] - start[0]), 0],
          colour: SNOW,
        });
      });
  }
  WAYS.forEach((way, index) => archway(part, [way, 0, SIZE[1]], index === 0, detail));
  return part;
}

/** One snowmobile on its skis, without its handlebars. It faces -Z. */
function snowmobile(body: string, trim: string, detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.05, 0.082, 0.17);
  const hull = carve(
    0.04,
    blend(
      0.09,
      slab([0, 0.42, 0.1], [0.3, 0.13, 0.95], 0.08),
      egg([0, 0.55, -0.72], [0.38, 0.28, 0.46]),
      limb([0, 0.62, -0.62], [0, 0.88, -0.42], 0.2, 0.15),
      slab([0, 0.36, 0], [0.42, 0.05, 0.72], 0.04),
      limb([-0.18, 0.62, 0.86], [-0.16, 0.74, 1.16], 0.09, 0.05),
      limb([0.18, 0.62, 0.86], [0.16, 0.74, 1.16], 0.09, 0.05),
    ),
    slab([0.43, 0.56, 0.05], [0.13, 0.15, 0.4], 0.05),
    slab([-0.43, 0.56, 0.05], [0.13, 0.15, 0.4], 0.05),
  );
  part.add(
    'gloss',
    sculpt(hull, [-0.55, 0.2, -1.3], [0.55, 1.12, 1.3], cell, (x, y, z) =>
      y < 0.4 ? '#24272d' : Math.abs(Math.abs(x) - 0.17) < 0.05 && z < -0.3 ? trim : body,
    ),
  );
  // One long saddle, stepped for the passenger.
  const saddle = blend(
    0.06,
    slab([0, 0.69, 0.2], [0.17, 0.065, 0.36], 0.06),
    slab([0, 0.74, 0.76], [0.17, 0.075, 0.28], 0.06),
  );
  part.add(
    'cloth',
    sculpt(saddle, [-0.25, 0.55, -0.25], [0.25, 0.9, 1.12], cell, (_, __, z) =>
      Math.abs(z - 0.5) < 0.03 ? trim : '#2c2f36',
    ),
  );
  // The screen in front of the rider.
  for (const flip of [false, true])
    part.add(
      'glass',
      sheet(
        pick(detail, 8, 5, 2),
        pick(detail, 3, 2, 1),
        (u, v): Point => {
          const angle = (u - 0.5) * 2.1;
          return [
            Math.sin(angle) * (0.27 - v * 0.05),
            0.82 + v * 0.24,
            -0.42 - Math.cos(angle) * 0.24 + v * 0.16,
          ];
        },
        flip,
      ),
      { colour: '#a9cfe6' },
    );
  // Two skis that curl up at the front.
  for (const side of [-1, 1]) {
    const x = side * 0.43;
    for (const flip of [false, true])
      part.add(
        'gloss',
        sheet(
          2,
          pick(detail, 12, 7, 3),
          (u, v): Point => {
            const z = -0.32 - v * 0.98;
            return [
              x + (u - 0.5) * 0.17,
              0.035 + 0.26 * Math.max(0, (v - 0.68) / 0.32) ** 2 + (flip ? 0 : 0.02),
              z,
            ];
          },
          flip,
        ),
        { colour: trim },
      );
    if (detail < 2) {
      bar(part, 'metal', [x, 0.05, -0.72], [side * 0.22, 0.44, -0.62], 0.028, PAINT.steel, 1);
      bar(part, 'metal', [x, 0.05, -0.92], [side * 0.22, 0.42, -0.8], 0.022, PAINT.steel, 1);
      part.add('metal', new CylinderGeometry(0.045, 0.045, 0.26, 10), {
        at: [side * 0.33, 0.27, -0.64],
        turn: [0, 0, side * 0.55],
        colour: '#ffb23c',
      });
    }
  }
  // The rubber track under the back.
  part.add('matte', rounded([0.34, 0.26, 1.34], 0.12, detail), {
    at: [0, 0.17, 0.46],
    colour: '#1e2024',
  });
  if (detail === 2) return part;
  for (let rib = 0; rib < pick(detail, 13, 7, 0); rib++)
    part.box(
      'matte',
      [0.36, 0.29, 0.03],
      { at: [0, 0.165, -0.1 + rib * (1.12 / pick(detail, 12, 6, 1))], colour: '#2c2f34' },
      9,
    );
  bar(part, 'metal', [0, 0.72, -0.5], [0, 1.0, -0.33], 0.028, '#2f3338', 1);
  for (const x of [-0.16, 0.16]) headlamp(part, [x, 0.66, -1.12], 0.075, detail);
  for (const x of [-0.17, 0.17])
    headlamp(part, [x, 0.67, 1.12], 0.045, detail, { facing: 1, colour: '#ff4a34' });
  // Bumper at the front, and a rail behind for the passenger to hold.
  part.add(
    'metal',
    tube(
      [
        [-0.4, 0.4, -1.02],
        [-0.26, 0.42, -1.22],
        [0, 0.42, -1.27],
        [0.26, 0.42, -1.22],
        [0.4, 0.4, -1.02],
      ],
      0.028,
      detail,
    ),
    { colour: PAINT.steel },
  );
  part.add(
    'metal',
    tube(
      [
        [-0.22, 0.72, 0.85],
        [-0.24, 0.95, 1.1],
        [0, 0.98, 1.16],
        [0.24, 0.95, 1.1],
        [0.22, 0.72, 0.85],
      ],
      0.022,
      detail,
    ),
    { colour: PAINT.steel },
  );
  return part;
}

export default {
  build: (detail) => ({
    static: slopes(detail),
    arm: arm(detail),
    handlebars: handlebars('#24272d', detail),
    'car-0': snowmobile('#d8352b', '#ffffff', detail),
    'car-1': snowmobile('#1f9bb5', '#ffd24a', detail),
    'car-2': snowmobile('#f2a92c', '#28405e', detail),
  }),
  shading: 0.6,
  isApart: true,
} satisfies ModelSource;
