import { Color, CylinderGeometry, SphereGeometry } from 'three';
import definition from '../../../src/simulation/content/rides/quad-trek.json' with { type: 'json' };
import { courseOf } from '../../../src/simulation/rides/course.ts';
import { PAINT, archway, bar, bulb, planks, rounded, sheet, tube } from '../kit/fairground.ts';
import { banded, cactus, longhorn, pumpTower, pumpWheel, redRock } from '../kit/explore-desert.ts';
import {
  farFence,
  fromRoad,
  handlebars,
  headlamp,
  land,
  road,
  smooth,
  stripe,
  tyre,
} from '../kit/explore-drive.ts';
import type { Flat, Point } from '../kit/explore-drive.ts';
import { beside } from '../kit/grounds.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { lettering } from '../kit/round.ts';
import { boulder, bump } from '../kit/scenery.ts';
import { blend, egg, limb, sculpt, slab } from '../kit/sculpt.ts';
import { frontRuns, logFence } from '../kit/station.ts';

const { motion } = definition;
const { ground, floor: FLOOR } = motion;
const course = courseOf(ground);
const HALF = ground.width / 2;
const SIZE: Flat = [17.7, 14.7];
const WAYS = [-7.5, 7.5] as const;
const OAK = '#94663f';
const away = fromRoad(course);
/** The arch stands over the road where it runs back from the front. */
const ARCH: Flat = [-5.62, -4.2];
const PUMP: Flat = [9.9, 1];

function height(x: number, z: number): number {
  const off = away(x, z) - HALF - 0.35;
  let y =
    0.07 + 0.32 * smooth(0, 1.7, off) + 0.3 * bump(x * 0.45, 0, z * 0.45) * smooth(0.3, 2.2, off);
  y += 0.5 * smooth(2.4, 4.4, off);
  y = 0.3 + (y - 0.3) * smooth(1.2, 2.2, Math.hypot(x - PUMP[0], z - PUMP[1]));
  if (z > 10.6) y = 0.05 + (y - 0.05) * smooth(12.4, 13.8, Math.abs(x));
  return Math.max(0.02, y);
}

const sand = (x: number, y: number, z: number): Color =>
  new Color('#e0a468')
    .lerp(new Color('#c97f4c'), Math.min(1, Math.max(0, 0.35 + 0.5 * bump(x * 0.8, y, z * 0.8))))
    .lerp(banded(x, y * 2, z), Math.min(0.75, Math.max(0, (y - 0.3) * 1.2)));

/** The arch, the flat-topped hill behind it and the pillars that wind has cut from the canyon. */
function canyon(part: Part, detail: Detail): void {
  const [ax, az] = ARCH;
  const arch = blend(
    0.5,
    limb([ax - 3.5, 0, az], [ax - 3.1, 3.2, az - 0.1], 1.15, 0.95),
    limb([ax - 3.1, 3.2, az - 0.1], [ax - 1.1, 5.5, az], 0.95, 0.85),
    limb([ax - 1.1, 5.5, az], [ax + 1.5, 5.5, az], 0.85, 0.95),
    limb([ax + 1.5, 5.5, az], [ax + 3.4, 3.4, az], 0.95, 1.1),
    limb([ax + 3.4, 3.4, az], [ax + 3.6, 0, az], 1.1, 1.35),
  );
  redRock(part, arch, [ax - 5.4, -0.1, az - 2.2], [ax + 5.4, 7.2, az + 2.2], 0.26, detail, 0.12);
  // A flat-topped hill at the back.
  const hill = blend(
    0.4,
    slab([0.4, 1.1, -10.6], [2.6, 1.3, 2.0], 0.5),
    slab([0.5, 3.2, -10.9], [1.9, 1.5, 1.4], 0.45),
    slab([0.6, 4.7, -11], [1.6, 0.6, 1.15], 0.3),
  );
  redRock(part, hill, [-3.4, -0.1, -13.9], [4.2, 6, -7.8], 0.3, detail, 0.15);
  const pillars: readonly (readonly [Flat, number, number])[] = [
    [[-1.3, -4.4], 2.6, 0.5],
    [[0.5, -3.2], 1.7, 0.42],
    [[10.2, -6.4], 4.4, 0.8],
    [[-10.4, -6.6], 3.6, 0.75],
    [[-10, -4.2], 1.7, 0.55],
    [[16.6, -13.4], 3.8, 0.75],
    [[-16.6, -13.6], 4.2, 0.8],
    [[-16.6, 4], 1.6, 0.42],
  ];
  for (const [[x, z], high, wide] of pillars) {
    const pillar = blend(
      0.25,
      limb([x, 0, z], [x + 0.1, high * 0.55, z], wide * 1.15, wide * 0.72),
      slab([x + 0.1, high * 0.82, z], [wide * 0.85, high * 0.13, wide * 0.8], 0.2),
    );
    redRock(
      part,
      pillar,
      [x - wide * 2, -0.1, z - wide * 2],
      [x + wide * 2, high + 0.5, z + wide * 2],
      0.2,
      detail,
      0.09,
    );
  }
}

function desert(detail: Detail): Part {
  const part = new Part();
  land(part, { half: SIZE, height, colour: sand, cell: 0.62 }, detail);
  road(
    part,
    course,
    {
      half: HALF,
      y: FLOOR,
      colour: (x, _, z) => (bump(x * 1.8, 0, z * 1.8) > 0.2 ? '#d29a66' : '#c68c59'),
      shoulder: '#d9a06a',
      out: 0.5,
    },
    detail,
  );
  if (detail < 2)
    for (const right of [-1.15, -0.65, 0.6, 1.1])
      stripe(part, course, [right - 0.11, right + 0.11], FLOOR + 0.014, '#ad7548', detail);
  canyon(part, detail);
  // Stones along the edge of the road, but not where people get on.
  const every = pick(detail, 1.15, 1.7, 7);
  for (let metres = 0; metres < course.length; metres += every)
    for (const side of [-1, 1]) {
      if (side > 0 && (metres > course.length - 26 || metres < 3)) continue;
      const [x, y, z] = beside(
        course,
        metres + random() * 0.4,
        side * (HALF + 0.22 + random() * 0.12),
        FLOOR,
      );
      const size = 0.16 + random() * 0.14;
      boulder(
        part,
        [x, y + 0.03, z],
        [size * 1.2, size, size],
        random() > 0.5 ? '#c4663c' : '#d98b58',
        detail === 0 ? 1 : 2,
      );
    }
  // Logs laid across the humps.
  for (const { at, length } of ground.humps.slice(0, 2)) {
    const logs = pick(detail, 9, 9, 4);
    for (let log = 0; log < logs; log++) {
      const metres = at + (length * (log + 0.5)) / logs;
      const lift = course.heightAt(metres);
      const [a, b] = [
        beside(course, metres, -HALF - 0.1, FLOOR + lift - 0.05),
        beside(course, metres, HALF + 0.1, FLOOR + lift - 0.05),
      ];
      bar(
        part,
        'wood',
        [...a],
        [...b],
        0.085,
        log % 2 ? '#8a6242' : '#9c7250',
        detail === 0 ? 1 : 2,
      );
    }
  }
  part.join(pumpTower(6.2, detail), { at: [PUMP[0], 0.2, PUMP[1]] });
  // A round trough for the water that the pump brings up.
  part.add('wood', new CylinderGeometry(1.0, 0.94, 0.6, pick(detail, 22, 14, 8), 1, true), {
    at: [PUMP[0] - 1.9, 0.55, PUMP[1] + 1.2],
    colour: OAK,
  });
  part.add('wood', new CylinderGeometry(0.93, 0.93, 0.02, pick(detail, 22, 14, 8)), {
    at: [PUMP[0] - 1.9, 0.45, PUMP[1] + 1.2],
    colour: '#3f7f8c',
  });
  part.add('water', new CylinderGeometry(0.94, 0.94, 0.02, pick(detail, 22, 14, 8)), {
    at: [PUMP[0] - 1.9, 0.74, PUMP[1] + 1.2],
    colour: '#7cc6d6',
  });
  if (detail < 2)
    for (const y of [0.4, 0.72])
      part.add('metal', new CylinderGeometry(1.02, 1.0, 0.05, 22, 1, true), {
        at: [PUMP[0] - 1.9, y, PUMP[1] + 1.2],
        colour: PAINT.iron,
      });
  for (const [x, z, high, arms, turn] of [
    [-10.8, 4.9, 3.1, 2, 0.3],
    [-8.9, 3.6, 1.7, 1, 1],
    [6.3, 4.6, 2.5, 2, -0.4],
    [11.4, -2.6, 3.4, 3, 0.8],
    [9.4, -3.2, 1.6, 1, 2],
    [16.7, 1.4, 2.2, 1, 0],
    [16.6, 11.4, 2.6, 2, 0.5],
    [-16.7, 12.2, 2.9, 2, -0.3],
    [-10.9, -1.4, 2.4, 2, 0.6],
    [2.3, -5.6, 2.2, 2, 0.2],
    [-16.6, -5, 2, 1, 1.2],
  ] as const) {
    if (detail === 2 && high < 2) continue;
    cactus(part, [x, height(x, z) - 0.05, z], high, detail, arms, turn);
  }
  // Round cacti with pink flowers, and dry grass.
  if (detail < 2)
    for (const [x, z] of [
      [-9.6, 5.1],
      [7.4, 3.3],
      [10.8, -4.3],
      [-0.2, -5.4],
      [-11.6, -3],
      [12, 3.6],
      [16.4, -8],
      [-3.6, 5.2],
    ] as const) {
      const [y, r] = [height(x, z), 0.26 + random() * 0.1];
      part.add('leaf', new SphereGeometry(r, pick(detail, 18, 9, 5), pick(detail, 9, 6, 4)), {
        at: [x, y + r * 0.7, z],
        colour: (px, _, pz) =>
          Math.cos(Math.atan2(px - x, pz - z) * 9) > 0 ? '#7aa65c' : '#53814a',
      });
      part.add('matte', new SphereGeometry(r * 0.3, 8, 5), {
        at: [x, y + r * 1.72, z],
        colour: '#ff6fa3',
      });
    }
  // The gate that carries the name, over the middle of the front stretch and behind it.
  for (const x of [-4.6, 4.6]) {
    bar(part, 'wood', [x, 0, 4.9], [x, 3.6, 4.9], 0.17, OAK, detail === 0 ? 1 : 2);
    boulder(part, [x + 0.2, 0.2, 5.05], [0.55, 0.35, 0.5], '#c4663c', detail === 0 ? 1 : 2);
  }
  bar(part, 'wood', [-5.4, 3.5, 4.9], [5.4, 3.5, 4.9], 0.15, OAK, detail === 0 ? 1 : 2);
  part.add('wood', rounded([7.4, 1.2, 0.18], 0.07, detail), {
    at: [0, 2.6, 4.95],
    colour: '#6f4527',
  });
  part.add('wood', rounded([7.1, 0.92, 0.18], 0.05, detail), {
    at: [0, 2.6, 4.99],
    colour: '#8a5a36',
  });
  lettering(
    part,
    'QUAD TREK',
    { at: [0, 2.6, 5.1], height: 0.66, colour: '#ffe0a3', material: 'gloss' },
    detail,
  );
  if (detail < 2)
    for (const x of [-3.2, 3.2])
      bar(part, 'metal', [x, 3.4, 4.93], [x, 3.15, 4.93], 0.03, PAINT.iron, 2);
  part.join(longhorn(detail, 1.35), { at: [0, 3.95, 5.02] });
  if (detail < 2)
    for (let light = 0; light < 15; light++)
      bulb(part, [-5.1 + light * 0.73, 3.36 - 0.02 * (light % 2), 5.06], 0.055, detail);
  // The boardwalk, lanterns and fence.
  planks(part, [0, 0.15, 11.9], [23, 1.6], '#b98550', detail, 0.1);
  part.box('gloss', [23, 0.012, 0.1], { at: [0, 0.157, 11.2], colour: PAINT.yellow });
  for (const x of WAYS) planks(part, [x, 0.145, 13.7], [1.8, 2.1], '#b98550', detail, 0.1);
  for (const x of [-11.6, -4, 4, 11.6]) {
    bar(part, 'wood', [x, 0, 13.2], [x, 2.3, 13.2], 0.07, OAK, detail === 0 ? 1 : 2);
    part.add('bulb', new CylinderGeometry(0.15, 0.12, 0.3, 6), {
      at: [x, 2.47, 13.2],
      colour: '#ffe2a0',
    });
    part.add('metal', new CylinderGeometry(0.04, 0.24, 0.16, pick(detail, 10, 6, 4)), {
      at: [x, 2.7, 13.2],
      colour: PAINT.iron,
    });
  }
  // A line of flags, and hay to sit on.
  const runs: Flat[][] = [
    ...frontRuns(SIZE[0], SIZE[1], WAYS, 0.95),
    [SIZE, [SIZE[0], -SIZE[1]], [-SIZE[0], -SIZE[1]], [-SIZE[0], SIZE[1]]],
  ];
  if (detail === 2) farFence(part, runs, 1, OAK);
  else logFence(part, runs, { colour: OAK, high: 1, thick: 0.065 }, detail);
  WAYS.forEach((x, index) => archway(part, [x, 0, SIZE[1]], index === 0, detail));
  return part;
}

/** An eagle that glides round the canyon. It is made away from the middle of its circle, and flies to -Z. */
function eagle(detail: Detail): Part {
  const bird = new Part();
  const form = blend(
    0.08,
    limb([0, 0, 0.35], [0, 0.03, -0.3], 0.12, 0.13),
    egg([0, 0.08, -0.5], [0.1, 0.1, 0.13]),
  );
  bird.add(
    'matte',
    sculpt(
      form,
      [-0.3, -0.25, -0.75],
      [0.3, 0.3, 0.6],
      pick(detail, 0.055, 0.08, 0.15),
      (_, __, z) => (z < -0.36 ? '#fbf6ea' : '#6b4630'),
    ),
  );
  bird.add('gloss', new CylinderGeometry(0.005, 0.045, 0.16, pick(detail, 8, 6, 4)), {
    at: [0, 0.05, -0.67],
    turn: [-Math.PI / 2 - 0.3, 0, 0],
    colour: '#f2b134',
  });
  for (const side of [-1, 1])
    for (const flip of [false, true])
      bird.add(
        'matte',
        sheet(
          pick(detail, 14, 8, 4),
          pick(detail, 5, 3, 1),
          (u, v): Point => {
            const out = side * (0.08 + u * 1.25);
            const chord = 0.44 * (1 - 0.45 * u ** 2);
            const feather = u > 0.6 && v > 0.99 ? 0.09 * Math.abs(Math.sin(u * 28)) : 0;
            return [
              out,
              0.05 + 0.2 * Math.sin(u * 1.9) + (flip ? -0.012 : 0.012),
              -0.24 + 0.16 * u ** 2 + (v - 0.1) * chord + feather,
            ];
          },
          flip === side > 0,
        ),
        { colour: (x, _, z) => (Math.abs(x) > 1 || z > 0.1 ? '#4a3022' : '#7a5238') },
      );
  for (const flip of [false, true])
    bird.add(
      'matte',
      sheet(
        4,
        2,
        (u, v): Point => [
          (u - 0.5) * (0.14 + v * 0.34),
          flip ? -0.01 : 0.01,
          0.36 + v * 0.36 - 0.06 * Math.abs(u - 0.5),
        ],
        !flip,
      ),
      { colour: '#fbf6ea' },
    );
  const part = new Part();
  part.join(bird, { at: [4.6, 0, 0], turn: [0, 0, 0.22], size: 1.25 });
  return part;
}

/** A quad bike without its wheels or handlebars. It faces -Z. */
function quad(body: string, trim: string, detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.045, 0.072, 0.15);
  const hull = blend(
    0.07,
    limb([0, 0.62, -0.5], [0, 0.68, 0.02], 0.15, 0.13),
    egg([0, 0.6, -0.66], [0.22, 0.17, 0.24]),
    slab([0, 0.5, 0.1], [0.15, 0.1, 0.55], 0.06),
  );
  part.add(
    'gloss',
    sculpt(hull, [-0.4, 0.25, -1], [0.4, 1, 0.85], cell, (x, y) =>
      y < 0.5 ? '#26282e' : Math.abs(x) < 0.035 ? trim : body,
    ),
  );
  const saddle = blend(
    0.05,
    slab([0, 0.72, 0.28], [0.15, 0.055, 0.36], 0.05),
    slab([0, 0.77, 0.58], [0.15, 0.05, 0.1], 0.05),
  );
  part.add(
    'cloth',
    sculpt(saddle, [-0.25, 0.6, -0.2], [0.25, 0.92, 0.8], cell, () => '#26282e'),
  );
  // Mudguards over the wheels.
  for (const side of [-1, 1])
    for (const z of [-0.6, 0.6])
      for (const flip of [false, true])
        part.add(
          'gloss',
          sheet(
            pick(detail, 12, 7, 4),
            pick(detail, 4, 2, 1),
            (u, v): Point => {
              const angle = (u - 0.5) * 2.2 + (z < 0 ? 0.1 : -0.1);
              const across = side > 0 ? v : 1 - v;
              const r = (flip ? 0.4 : 0.42) - 0.05 * (across - 0.4) ** 2;
              return [
                side * (0.14 + across * 0.5),
                0.3 + Math.cos(angle) * r,
                z + Math.sin(angle) * r,
              ];
            },
            flip,
          ),
          { colour: body },
        );
  part.add('metal', rounded([0.42, 0.3, 0.5], 0.05, detail), {
    at: [0, 0.38, 0.05],
    colour: '#5b6068',
  });
  for (const z of [-0.6, 0.6])
    bar(part, 'metal', [-0.42, 0.29, z], [0.42, 0.29, z], 0.035, '#3a3e45', 2);
  if (detail === 2) return part;
  for (const x of [-0.13, 0.13]) headlamp(part, [x, 0.66, -0.86], 0.062, detail);
  for (const x of [-0.2, 0.2])
    headlamp(part, [x, 0.62, 0.86], 0.035, detail, { facing: 1, colour: '#ff4a34' });
  bar(part, 'metal', [0, 0.72, -0.36], [0, 1.0, -0.2], 0.028, '#2f3338', 1);
  // Foot boards, bull bars and racks.
  for (const side of [-1, 1]) {
    part.add('matte', rounded([0.24, 0.035, 0.5], 0.015, detail), {
      at: [side * 0.3, 0.33, 0],
      colour: '#26282e',
    });
    bar(part, 'metal', [side * 0.17, 0.52, 0.25], [side * 0.24, 0.5, 0.98], 0.04, PAINT.steel, 1);
    part.add(
      'metal',
      tube(
        [
          [side * 0.13, 0.36, -0.75],
          [side * 0.15, 0.4, -0.98],
          [side * 0.15, 0.66, -0.96],
          [side * 0.13, 0.78, -0.8],
        ],
        0.022,
        detail,
      ),
      { colour: '#2f3338' },
    );
  }
  for (const y of [0.42, 0.6])
    bar(part, 'metal', [-0.15, y, -0.975], [0.15, y, -0.975], 0.02, '#2f3338', 2);
  for (const [y, z] of [
    [0.86, -0.64],
    [0.85, 0.82],
  ] as Flat[]) {
    part.add(
      'metal',
      tube(
        [
          [-0.3, y, z - 0.16],
          [0.3, y, z - 0.16],
          [0.3, y, z + 0.14],
          [-0.3, y, z + 0.14],
        ],
        0.016,
        detail,
        true,
      ),
      { colour: '#2f3338' },
    );
    for (const x of [-0.15, 0, 0.15])
      bar(part, 'metal', [x, y, z - 0.16], [x, y, z + 0.14], 0.012, '#2f3338', 2);
    for (const x of [-0.22, 0.22])
      bar(part, 'metal', [x, y, z], [x, y - 0.17, z], 0.014, '#2f3338', 2);
  }
  // A bedroll tied on behind.
  part.add('cloth', new CylinderGeometry(0.1, 0.1, 0.5, pick(detail, 14, 8, 5)), {
    at: [0, 0.965, 0.82],
    turn: [0, 0, Math.PI / 2],
    colour: trim,
  });
  for (const x of [-0.14, 0.14])
    part.add('cloth', new CylinderGeometry(0.105, 0.105, 0.03, pick(detail, 14, 8, 5)), {
      at: [x, 0.965, 0.82],
      turn: [0, 0, Math.PI / 2],
      colour: '#4a3022',
    });
  return part;
}

export default {
  build: (detail) => ({
    static: desert(detail),
    'pump-wheel': pumpWheel(1.25, detail),
    eagle: eagle(detail),
    handlebars: handlebars('#26282e', detail),
    tyre: tyre(
      { radius: 0.29, wide: 0.26, hub: '#c9ced6', lugs: pick(detail, 14, 10, 0), deep: 0.12 },
      detail,
    ),
    'car-0': quad('#d8352b', '#ffe0a3', detail),
    'car-1': quad('#2f7fc4', '#ffffff', detail),
    'car-2': quad('#f2b12c', '#28405e', detail),
    'car-3': quad('#3f9a4d', '#ffe0a3', detail),
  }),
  shading: 0.6,
  isApart: true,
} satisfies ModelSource;
