import { BoxGeometry, CylinderGeometry, SphereGeometry } from 'three';
import definition from '../../../src/simulation/content/rides/mini-diggers.json' with { type: 'json' };
import { courseOf } from '../../../src/simulation/rides/course.ts';
import { PAINT, archway, bar, bulb, planks, rounded, sheet, tube } from '../kit/fairground.ts';
import {
  edgeOf,
  hazard,
  headlamp,
  kerbs,
  steering,
  truss,
  twoSided,
} from '../kit/explore-drive.ts';
import type { Flat, Point } from '../kit/explore-drive.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { lettering } from '../kit/round.ts';
import { boulder } from '../kit/scenery.ts';
import { blend, carve, egg, sculpt, slab } from '../kit/sculpt.ts';
import { frontRuns } from '../kit/station.ts';

const { motion } = definition;
const { ground, floor: FLOOR } = motion;
const YELLOW = '#f0ac22';
const BLACK = '#24262b';
const MUD = ['#a97f52', '#b58b5c', '#9c7348'] as const;
const WAYS = [-3, 3] as const;
const HALF: Flat = [10.2, 8.7];

const muddy = (x: number, z: number) =>
  Math.sin(x * 1.1 + Math.sin(z * 0.9) * 2) + Math.sin(z * 1.7 + x * 0.6);

/** A heap of earth, sand or gravel. */
function heap(
  part: Part,
  [x, y, z]: Point,
  wide: number,
  high: number,
  colour: string,
  detail: Detail,
): void {
  part.add(
    'matte',
    sheet(pick(detail, 26, 14, 8), pick(detail, 9, 5, 2), (u, v): Point => {
      const angle = u * Math.PI * 2;
      const lump = 1 + 0.12 * Math.sin(angle * 3 + x) + 0.06 * Math.sin(angle * 7 + v * 5);
      return [
        Math.sin(angle) * wide * (1 - v) * lump,
        high * (1 - (1 - v) ** 1.35) * (1 + 0.05 * Math.sin(angle * 5)),
        Math.cos(angle) * wide * (1 - v) * lump,
      ];
    }),
    { at: [x, y, z], colour, vary: 0.05 },
  );
}

/** Concrete pipes in a pyramid. They lie along X. */
function pipes(part: Part, [x, y, z]: Point, detail: Detail): void {
  const sides = pick(detail, 18, 10, 6);
  for (const [dz, dy] of [
    [-0.55, 0.42],
    [0.35, 0.42],
    [-0.1, 1.16],
  ] as Flat[]) {
    for (const [radius, flip] of [
      [0.42, 1],
      [0.33, -1],
    ] as const) {
      part.add(
        'matte',
        sheet(sides, 1, (u, v): Point => {
          const angle = u * Math.PI * 2 * flip;
          return [(v - 0.5) * 1.8, Math.cos(angle) * radius, Math.sin(angle) * radius];
        }),
        { at: [x, y + dy, z + dz], colour: flip > 0 ? '#b9b4a8' : '#6d6a63' },
      );
    }
    for (const end of [-1, 1]) {
      part.add(
        'matte',
        sheet(
          sides,
          1,
          (u, v): Point => {
            const angle = u * Math.PI * 2 * end;
            const radius = 0.33 + 0.09 * v;
            return [end * 0.9, Math.sin(angle) * radius, Math.cos(angle) * radius];
          },
          true,
        ),
        { at: [x, y + dy, z + dz], colour: '#c9c4b8' },
      );
    }
  }
}

/** Two floors of a house that is still being built, with scaffolding along its front. */
function house(part: Part, [x, , z]: Point, detail: Detail): void {
  const site = new Part();
  const brick = (at: Point, size: Point, colour = '#b4593c') => {
    site.box('matte', size, { at, colour }, 0.8);
    if (detail > 0) return;
    const [w, h, d] = size;
    for (let row = 1; row < h / 0.2; row++) {
      site.box(
        'matte',
        [w + 0.012, 0.018, d + 0.012],
        {
          at: [at[0], at[1] - h / 2 + row * 0.2, at[2]],
          colour: '#d8c3a8',
        },
        99,
      );
    }
  };
  // Walls that end in steps, as bricklayers leave them for the night.
  for (const [left, wide, high] of [
    [-3.4, 0.8, 3.6],
    [-2.15, 1.7, 1.0],
    [-0.5, 1.6, 4.4],
    [1.15, 1.7, 1.0],
    [2.7, 1.4, 3.0],
    [3.8, 0.8, 1.8],
  ] as const) {
    brick([left, high / 2, 0], [wide, high, 0.3]);
  }
  for (const at of [-2.15, 1.15]) {
    brick([at, 3.1, 0], [1.7, 0.8, 0.3]);
    site.add('wood', rounded([1.9, 0.2, 0.36], 0.03, detail), {
      at: [at, 2.62, 0],
      colour: PAINT.pine,
    });
    for (const side of [-0.8, 0.8])
      site.box('gloss', [0.1, 1.6, 0.2], { at: [at + side, 1.8, 0], colour: PAINT.white });
    site.box('gloss', [1.6, 0.1, 0.24], { at: [at, 1.04, 0], colour: PAINT.white });
  }
  brick([-3.65, 1.4, -1.0], [0.3, 2.8, 1.8]);
  // Rafters, waiting for their tiles.
  for (let rafter = 0; rafter < 5; rafter++) {
    const at = -3.2 + rafter * 0.75;
    bar(site, 'wood', [at, 3.6, 0.1], [at, 5.1, -1.0], 0.05, PAINT.pine, 2);
    bar(site, 'wood', [at, 5.1, -1.0], [at, 3.9, -1.8], 0.05, PAINT.pine, 2);
  }
  bar(site, 'wood', [-3.4, 5.12, -1.0], [0, 5.12, -1.0], 0.06, PAINT.pine, 2);
  // Scaffolding: poles, two decks of planks and a ladder.
  for (const px of [-4, -2, 0, 2, 4]) {
    for (const pz of [0.45, 1.25])
      bar(site, 'metal', [px, 0, pz], [px, 4.9, pz], 0.035, PAINT.steel, detail === 0 ? 1 : 2);
    if (detail < 2) {
      for (const y of [2.05, 3.95])
        bar(site, 'metal', [px, y, 0.3], [px, y, 1.35], 0.03, PAINT.steel, 2);
    }
  }
  for (const y of [2.05, 3.95]) {
    planks(site, [0, y + 0.1, 0.85], [8.2, 0.8], '#d0a56a', detail === 0 ? 1 : detail, 0.05);
    for (const up of [0.55, 1])
      bar(site, 'metal', [-4, y + up, 1.25], [4, y + up, 1.25], 0.028, PAINT.steel, 2);
  }
  if (detail < 2) {
    bar(site, 'metal', [-4, 0.1, 1.27], [-2, 2, 1.27], 0.025, PAINT.steel, 2);
    bar(site, 'metal', [4, 0.1, 1.27], [2, 2, 1.27], 0.025, PAINT.steel, 2);
    for (const dx of [-0.2, 0.2])
      bar(site, 'wood', [3 + dx, 0, 1.75], [3 + dx, 2.9, 1.3], 0.03, PAINT.oak, 2);
    for (let rung = 0; rung < 9; rung++) {
      const share = rung / 9.5 + 0.08;
      bar(
        site,
        'wood',
        [2.8, share * 2.9, 1.75 - share * 0.45],
        [3.2, share * 2.9, 1.75 - share * 0.45],
        0.022,
        PAINT.oak,
        2,
      );
    }
    // Bricks on the planks, and buckets.
    for (let index = 0; index < 14; index++) {
      site.add('matte', new BoxGeometry(0.22, 0.09, 0.11), {
        at: [-3 + (index % 5) * 0.24, 2.2 + Math.floor(index / 5) * 0.095, 0.7],
        colour: '#b4593c',
        vary: 0.12,
      });
    }
    for (const bx of [0.7, 1.05])
      site.add('metal', new CylinderGeometry(0.13, 0.1, 0.24, 10), {
        at: [bx, 4.18, 0.8],
        colour: PAINT.steel,
      });
  }
  // The name, on a board fixed to the scaffolding.
  site.add('gloss', rounded([7.6, 1.22, 0.1], 0.04, detail), {
    at: [0, 3.25, 1.36],
    colour: YELLOW,
  });
  for (const y of [2.52, 3.98]) hazard(site, [0, y, 1.38], [7.6, 0.24], [YELLOW, BLACK], detail);
  lettering(
    site,
    'MINI DIGGERS',
    { at: [0, 3.25, 1.45], height: 0.66, colour: BLACK, material: 'gloss' },
    detail,
  );
  for (let light = 0; light < 13; light++)
    bulb(site, [-3.6 + light * 0.6, 4.18, 1.42], 0.05, detail);
  part.join(site, { at: [x, 0.05, z] });
}

function site(detail: Detail): Part {
  const part = new Part();
  part.add(
    'matte',
    sheet(pick(detail, 34, 18, 6), pick(detail, 30, 16, 5), (u, v): Point => [
      (u * 2 - 1) * HALF[0],
      0.05,
      (1 - v * 2) * HALF[1],
    ]),
    {
      colour: (x, _, z) =>
        muddy(x, z) > 0.7 ? '#b9a07c' : muddy(x, z) < -0.8 ? '#a58d6b' : '#b0967a',
    },
  );
  const edge = courseOf(edgeOf(ground));
  // The floor, with the prints of many tracks.
  part.add(
    'matte',
    sheet(pick(detail, 42, 22, 4), pick(detail, 24, 12, 3), (u, v): Point => [
      (u * 2 - 1) * (ground.halfWidth + 0.1),
      FLOOR,
      (1 - v * 2) * (ground.halfDepth + 0.1),
    ]),
    { colour: (x, _, z) => MUD[muddy(x, z) > 0.6 ? 1 : muddy(x, z) < -0.7 ? 2 : 0] },
  );
  if (detail === 0) {
    for (let trail = 0; trail < 9; trail++) {
      const [cx, cz, bend] = [
        -7 + trail * 1.75,
        Math.sin(trail * 2.3) * 1.6,
        1.4 + (trail % 3) * 0.7,
      ];
      for (let print = 0; print < 17; print++) {
        const angle = trail + print * 0.17;
        for (const side of [-0.26, 0.26]) {
          const [px, pz] = [
            cx + Math.sin(angle) * (bend + side),
            cz + Math.cos(angle) * (bend + side),
          ];
          if (Math.abs(px) > 8.6 || Math.abs(pz) > 4.2) continue;
          part.box(
            'matte',
            [0.2, 0.012, 0.09],
            { at: [px, FLOOR + 0.004, pz], turn: [0, angle, 0], colour: '#8a6540' },
            9,
          );
        }
      }
    }
  }
  const isGate = (from: number, to: number) => {
    const middle = edge.at((from + to) / 2);
    return middle.z > ground.halfDepth - 0.1 && WAYS.some((x) => Math.abs(middle.x - x) < 0.8);
  };
  kerbs(
    part,
    edge,
    {
      outline: [
        [0.02, 0],
        [0.06, 0.12],
        [0.12, 0.3],
        [0.14, 0.62],
        [0.36, 0.62],
        [0.38, 0.3],
        [0.44, 0.12],
        [0.48, -0.1],
      ],
      side: 1,
      long: 0.8,
      colours: [YELLOW, BLACK],
      isOpen: isGate,
      vary: 0.04,
    },
    detail,
  );
  for (const x of WAYS) {
    hazard(part, [x, 0.52, ground.halfDepth + 0.24], [1.5, 0.2], [PAINT.white, PAINT.red], detail);
    if (detail < 2)
      hazard(
        part,
        [x, 0.52, ground.halfDepth + 0.2],
        [1.5, 0.2],
        [PAINT.white, PAINT.red],
        detail,
        Math.PI,
      );
    for (const side of [-0.78, 0.78])
      part.add('gloss', new CylinderGeometry(0.09, 0.12, 0.8, pick(detail, 12, 8, 5)), {
        at: [x + side, 0.42, ground.halfDepth + 0.24],
        colour: PAINT.red,
      });
    // Boards over the mud.
    planks(part, [x, 0.13, 6.95], [1.5, 3.3], '#c9a067', detail, 0.06);
  }
  // Cones, barrels and a rack of helmets along the front.
  const cones: Flat[] = [
    [-9.3, 5.8],
    [-7.7, 6.2],
    [-0.9, 5.7],
    [0.9, 5.7],
    [6, 5.8],
    [9.4, 6.4],
    [-9.6, 1.4],
    [9.8, -1.4],
  ];
  for (const [x, z] of cones) {
    part.add('gloss', rounded([0.42, 0.05, 0.42], 0.02, detail), {
      at: [x, 0.08, z],
      colour: '#e2571f',
    });
    part.add(
      'gloss',
      new CylinderGeometry(0.03, 0.16, 0.56, pick(detail, 14, 8, 5), pick(detail, 6, 3, 1)),
      {
        at: [x, 0.36, z],
        colour: (_, y) => (y > 0.32 && y < 0.5 ? PAINT.white : '#e2571f'),
      },
    );
  }
  for (const [x, z, colour] of [
    [-8.9, 7.7, '#2d6fb0'],
    [-8.2, 7.9, YELLOW],
    [8.9, 7.8, '#2d6fb0'],
  ] as const) {
    part.add('metal', new CylinderGeometry(0.29, 0.29, 0.88, pick(detail, 18, 10, 6)), {
      at: [x, 0.48, z],
      colour,
    });
    if (detail < 2)
      for (const y of [0.22, 0.48, 0.74, 0.92])
        part.add('metal', new CylinderGeometry(0.305, 0.305, 0.03, pick(detail, 18, 10, 6)), {
          at: [x, y, z],
          colour,
        });
  }
  // A wooden hut for the foreman.
  const hut = new Part();
  hut.add('gloss', rounded([2.5, 2.1, 1.7], 0.05, detail), { at: [0, 1.15, 0], colour: '#3b82a0' });
  hut.add('gloss', rounded([2.8, 0.14, 2.0], 0.05, detail), {
    at: [0, 2.27, 0],
    turn: [0.06, 0, 0],
    colour: PAINT.white,
  });
  hut.box('glass', [0.9, 0.7, 0.06], { at: [-0.5, 1.45, 0.85], colour: '#cfe6ea' });
  hut.box('gloss', [1.02, 0.08, 0.12], { at: [-0.5, 1.07, 0.88], colour: PAINT.white });
  hut.box('gloss', [0.7, 1.7, 0.06], { at: [0.7, 0.97, 0.85], colour: PAINT.white });
  hut.box('matte', [2.4, 0.12, 1.6], { at: [0, 0.05, 0], colour: '#777168' });
  if (detail < 2) {
    hut.add('gold', new SphereGeometry(0.04, 8, 6), { at: [0.45, 0.95, 0.9], colour: PAINT.gold });
    for (let hat = 0; hat < 4; hat++) {
      const at: Point = [-0.95 + hat * 0.3, 0.82, 0.93];
      hut.add(
        'gloss',
        new SphereGeometry(0.12, pick(detail, 14, 8, 5), 6, 0, Math.PI * 2, 0, Math.PI / 2),
        {
          at,
          turn: [0.3, 0, 0],
          colour: [YELLOW, PAINT.white, '#e2571f', YELLOW][hat] as string,
        },
      );
    }
  }
  part.join(hut, { at: [6.9, 0.05, 7.4], turn: [0, 0, 0] });

  house(part, [0.9, 0, -7.0], detail);
  heap(part, [-5.2, 0.05, -7.2], 1.5, 1.35, '#c79a52', detail);
  heap(part, [-3.8, 0.05, -7.9], 0.7, 0.6, '#9a958a', detail);
  pipes(part, [-8.4, 0.05, 6.6], detail);
  // The mast that the jib turns on, bolted to a block.
  part.box('matte', [1.7, 0.5, 1.7], { at: [-8.4, 0.25, -6.9], colour: '#a9a499' });
  part.join(truss(7.6, 0.7, YELLOW, detail, { thick: 0.05 }), { at: [-8.4, 0.45, -6.9] });
  // The frame that holds the cement mixer.
  for (const side of [-1, 1]) {
    bar(
      part,
      'metal',
      [8.2 + side * 0.75, 0.05, -6.2],
      [8.2 + side * 0.62, 1.4, -6.8],
      0.05,
      '#c2471f',
      2,
    );
    bar(
      part,
      'metal',
      [8.2 + side * 0.75, 0.05, -7.5],
      [8.2 + side * 0.62, 1.4, -6.8],
      0.05,
      '#c2471f',
      2,
    );
  }
  part.add('gloss', rounded([0.6, 0.5, 0.5], 0.05, detail), {
    at: [8.2, 0.5, -7.6],
    colour: '#c2471f',
  });
  for (let stone = 0; stone < pick(detail, 16, 8, 0); stone++) {
    const [x, z] = [(random() * 2 - 1) * 9.8, 5.7 + random() * 2.6];
    if (WAYS.some((way) => Math.abs(way - x) < 1.1) || x > 5) continue;
    boulder(part, [x, 0.03, z], [0.13 + random() * 0.1, 0.09, 0.14], '#9a9184', 1);
  }
  // Boards and mesh all round, as at the edge of any site.
  const runs = [
    ...frontRuns(HALF[0], HALF[1], WAYS, 0.95),
    [HALF, [HALF[0], -HALF[1]], [-HALF[0], -HALF[1]], [-HALF[0], HALF[1]]] as Flat[],
  ];
  for (const run of runs) {
    run.slice(1).forEach((end, index) => {
      const start = run[index] as Flat;
      const long = Math.hypot(end[0] - start[0], end[1] - start[1]);
      const turn = Math.atan2(start[1] - end[1], end[0] - start[0]);
      const count = Math.max(1, Math.round(long / pick(detail, 1.7, 1.7, 5)));
      for (let panel = 0; panel < count; panel++) {
        const share = (panel + 0.5) / count;
        const at: Point = [
          start[0] + (end[0] - start[0]) * share,
          0.52,
          start[1] + (end[1] - start[1]) * share,
        ];
        part.add('gloss', rounded([long / count - 0.08, 0.72, 0.07], 0.02, detail === 0 ? 1 : 2), {
          at,
          turn: [0, turn, 0],
          colour: panel % 2 ? '#3b82a0' : '#4a93b1',
        });
        if (detail < 2)
          for (const face of [0, Math.PI]) {
            const strip = new Part();
            hazard(strip, [0, 0.4, 0.045], [long / count - 0.12, 0.12], [YELLOW, BLACK], detail);
            part.join(strip, { at, turn: [0, turn + face, 0] });
          }
      }
      for (let post = 0; post <= count; post++) {
        const share = post / count;
        part.add('metal', new CylinderGeometry(0.05, 0.05, 1.1, pick(detail, 8, 6, 4)), {
          at: [
            start[0] + (end[0] - start[0]) * share,
            0.55,
            start[1] + (end[1] - start[1]) * share,
          ],
          colour: PAINT.steel,
        });
      }
    });
  }
  WAYS.forEach((x, index) => archway(part, [x, 0, HALF[1]], index === 0, detail));
  return part;
}

/** The arm of the crane, with its weights, its cab and a load of planks on a hook. It points to -Z. */
function jib(detail: Detail): Part {
  const part = new Part();
  const lay = (long: number, turn: number, at: Point, wide: number) =>
    part.join(truss(long, wide, YELLOW, detail, { thick: 0.04 }), { at, turn: [turn, 0, 0] });
  lay(10.5, -Math.PI / 2, [0, 0.3, 0.4], 0.5);
  lay(2.6, Math.PI / 2, [0, 0.3, 0.2], 0.5);
  part.join(truss(1.7, 0.4, YELLOW, detail, { thick: 0.04 }), { at: [0, 0.5, 0] });
  for (const z of [-8, -4.5, 2.4])
    bar(part, 'metal', [0, 2.2, 0], [0, 0.55, z], 0.022, PAINT.iron, 2);
  part.add('metal', new CylinderGeometry(0.5, 0.5, 0.22, pick(detail, 20, 12, 6)), {
    at: [0, -0.05, 0],
    colour: PAINT.iron,
  });
  for (const x of [-0.34, 0, 0.34])
    part.add('matte', rounded([0.3, 0.9, 0.7], 0.04, detail), {
      at: [x, -0.1, 2.3],
      colour: '#a9a499',
    });
  part.add('gloss', rounded([0.8, 1, 0.9], 0.08, detail), {
    at: [0.8, 0.1, -0.35],
    colour: YELLOW,
  });
  part.add('glass', rounded([0.66, 0.55, 0.06], 0.02, detail), {
    at: [0.8, 0.22, -0.82],
    colour: '#bfe0ea',
  });
  // The trolley, its cables, and what it carries.
  part.add('metal', rounded([0.66, 0.16, 0.5], 0.03, detail), {
    at: [0, -0.02, -7],
    colour: PAINT.iron,
  });
  for (const x of [-0.12, 0.12])
    bar(part, 'metal', [x, 0, -7], [x * 0.3, -2.2, -7], 0.012, PAINT.iron, 2);
  part.add('gloss', new SphereGeometry(0.17, pick(detail, 12, 8, 5), pick(detail, 8, 6, 4)), {
    at: [0, -2.3, -7],
    colour: PAINT.red,
  });
  for (const x of [-0.8, 0.8])
    for (const z of [-0.3, 0.3])
      bar(part, 'cloth', [0, -2.4, -7], [x, -3.2, -7 + z], 0.014, '#5a4a3a', 2);
  for (let layer = 0; layer < pick(detail, 4, 2, 1); layer++)
    for (let board = 0; board < pick(detail, 4, 2, 1); board++)
      part.box('wood', [2.4, 0.09, pick(detail, 0.17, 0.35, 0.7)], {
        at: [
          0,
          -3.26 - layer * 0.1,
          -7.28 + board * pick(detail, 0.19, 0.37, 0) + (detail === 2 ? 0.28 : 0),
        ],
        colour: PAINT.pine,
        vary: 0.12,
      });
  bulb(part, [0, 0.62, -10], 0.09, detail);
  return part;
}

/** The drum of the cement mixer, open towards +Z. */
function mixer(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 24, 14, 8);
  const outline: Flat[] = [
    [0, -0.7],
    [0.42, -0.68],
    [0.62, -0.3],
    [0.62, 0.1],
    [0.36, 0.66],
    [0.38, 0.72],
    [0.32, 0.72],
    [0.3, 0.5],
    [0, 0.3],
  ];
  part.add(
    'gloss',
    sheet(
      outline.length - 1,
      sides,
      (u, v): Point => {
        const [out, at] = outline[Math.round(u * (outline.length - 1))] as Flat;
        const angle = v * Math.PI * 2;
        return [Math.cos(angle) * out, Math.sin(angle) * out, at];
      },
      true,
    ),
    {
      colour: (x, y, z) =>
        z > 0.45
          ? '#8b8a86'
          : Math.hypot(x, y) > 0.6 && z > -0.14 && z < -0.02
            ? PAINT.white
            : '#f0ac22',
    },
  );
  if (detail === 2) return part;
  for (let tooth = 0; tooth < 20; tooth++) {
    const angle = (tooth / 20) * Math.PI * 2;
    part.box('metal', [0.07, 0.07, 0.08], {
      at: [Math.cos(angle) * 0.63, Math.sin(angle) * 0.63, -0.3],
      turn: [0, 0, angle],
      colour: PAINT.iron,
    });
  }
  return part;
}

/** One digger, without its arm. It faces -Z. */
function digger(body: string, trim: string, detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.05, 0.085, 0.16);
  // Rubber tracks: a flattened loop on each side, with ribs.
  const loop = (share: number, out: number): Flat => {
    const [straight, round] = [1.2, Math.PI * 0.24];
    const whole = 2 * (straight + round);
    let at = (((share % 1) + 1) % 1) * whole;
    if (at < straight) return [-0.6 + at, 0.24 + 0.24 + out];
    at -= straight;
    if (at < round) {
      const angle = at / 0.24;
      return [0.6 + Math.sin(angle) * (0.24 + out), 0.24 + Math.cos(angle) * (0.24 + out)];
    }
    at -= round;
    if (at < straight) return [0.6 - at, 0.24 - 0.24 - out];
    at -= straight;
    const angle = at / 0.24;
    return [-0.6 - Math.sin(angle) * (0.24 + out), 0.24 - Math.cos(angle) * (0.24 + out)];
  };
  for (const side of [-1, 1]) {
    const x = side * 0.5;
    const steps = pick(detail, 40, 24, 8);
    const face = (a: number, b: number, inner: boolean) =>
      part.add(
        'matte',
        sheet(
          1,
          steps,
          (u, v): Point => {
            const [z, y] = loop(v, inner ? -0.05 : 0);
            return [x + (u < 0.5 ? a : b), y, z];
          },
          !inner,
        ),
        { colour: '#2a2b2f' },
      );
    face(-0.15, 0.15, false);
    if (detail < 2) face(-0.15, 0.15, true);
    for (const edge of [-0.15, 0.15]) {
      part.add(
        'matte',
        sheet(
          1,
          steps,
          (u, v): Point => {
            const [z, y] = loop(v, u < 0.5 ? 0 : -0.05);
            return [x + edge, y, z];
          },
          edge > 0,
        ),
        { colour: '#2a2b2f' },
      );
    }
    if (detail === 0) {
      for (let rib = 0; rib < 30; rib++) {
        const [z, y] = loop(rib / 30, 0.012);
        const [z2, y2] = loop(rib / 30 + 0.004, 0.012);
        part.box(
          'matte',
          [0.29, 0.025, 0.045],
          {
            at: [x, y, z],
            turn: [Math.atan2(-(y2 - y), z2 - z), 0, 0],
            colour: '#1c1d20',
          },
          9,
        );
      }
    }
    part.add('metal', rounded([0.2, 0.16, 1.05], 0.04, detail), {
      at: [side * 0.44, 0.24, 0],
      colour: '#4a4e55',
    });
  }
  part.add('metal', rounded([0.7, 0.18, 0.9], 0.05, detail), {
    at: [0, 0.38, 0],
    colour: '#3b3f45',
  });
  // The body turns on the tracks: a low front, and an engine behind the driver.
  const shell = carve(
    0.05,
    blend(
      0.07,
      slab([0, 0.6, -0.1], [0.6, 0.12, 0.72], 0.09),
      slab([0, 0.86, 0.74], [0.58, 0.32, 0.26], 0.16),
      egg([0, 0.8, -0.7], [0.3, 0.2, 0.18]),
    ),
    slab([0, 0.98, 0.1], [0.33, 0.3, 0.42], 0.1),
  );
  part.add(
    'gloss',
    sculpt(shell, [-0.72, 0.42, -1], [0.72, 1.3, 1.12], cell, (x, y, z) =>
      z > 0.93 && y > 0.7 && y < 1.02 && Math.abs(x) < 0.36
        ? BLACK
        : y < 0.55
          ? BLACK
          : Math.abs(y - 0.68) < 0.035
            ? trim
            : body,
    ),
  );
  part.add('matte', rounded([0.46, 0.12, 0.42], 0.05, detail), {
    at: [0, 0.71, 0.22],
    colour: '#2c2e34',
  });
  part.add('matte', rounded([0.46, 0.5, 0.1], 0.05, detail), {
    at: [0, 0.98, 0.47],
    turn: [0.1, 0, 0],
    colour: '#2c2e34',
  });
  // Soft bumpers at both ends, as wide as the space that a digger takes up.
  part.add(
    'matte',
    tube(
      [
        [-0.6, 0.34, -0.62],
        [-0.42, 0.34, -0.96],
        [0, 0.34, -1.06],
        [0.42, 0.34, -0.96],
        [0.6, 0.34, -0.62],
      ],
      0.06,
      detail,
    ),
    { colour: PAINT.red },
  );
  part.add(
    'matte',
    tube(
      [
        [0.6, 0.34, 0.62],
        [0.42, 0.34, 0.96],
        [0, 0.34, 1.06],
        [-0.42, 0.34, 0.96],
        [-0.6, 0.34, 0.62],
      ],
      0.06,
      detail,
    ),
    { colour: PAINT.red },
  );
  if (detail === 2) return part;
  const { y, z } = motion.car.steering;
  bar(part, 'metal', [0, 0.66, -0.52], [0, y - 0.01, z - 0.02], 0.025, '#3b3f45', 1);
  // The bracket that holds the arm, levers, lamps, a chimney and a frame to keep heads safe.
  part.add('metal', rounded([0.2, 0.4, 0.28], 0.04, detail), {
    at: [-0.44, 0.78, -0.46],
    colour: '#3b3f45',
  });
  for (const x of [0.28, 0.36]) {
    bar(part, 'metal', [x, 0.7, -0.14], [x, 0.98, -0.2], 0.012, PAINT.steel, 2);
    part.add('gloss', new SphereGeometry(0.03, 8, 6), {
      at: [x, 1, -0.2],
      colour: x > 0.3 ? PAINT.red : PAINT.green,
    });
  }
  for (const x of [0.12, 0.42]) headlamp(part, [x, 0.78, -0.86], 0.07, detail);
  for (const x of [-0.45, 0.45])
    headlamp(part, [x, 0.92, 1.0], 0.05, detail, { facing: 1, colour: '#ff4a34' });
  bar(part, 'metal', [0.4, 1.1, 0.76], [0.4, 1.52, 0.76], 0.035, '#3b3f45', 1);
  part.add(
    'metal',
    tube(
      [
        [-0.36, 1.0, 0.6],
        [-0.36, 1.62, 0.64],
        [-0.3, 1.74, 0.64],
        [0.3, 1.74, 0.64],
        [0.36, 1.62, 0.64],
        [0.36, 1.0, 0.6],
      ],
      0.03,
      detail === 0 ? 1 : 2,
    ),
    { colour: BLACK },
  );
  return part;
}

/** The lower half of the arm. It turns on a pin at the origin, and leans forward to its elbow. */
function boom(detail: Detail): Part {
  const part = new Part();
  const arm = (x: number) =>
    twoSided(
      part,
      'gloss',
      (flip) =>
        sheet(
          4,
          1,
          (u, v): Point => {
            const [y, z] = [u * 0.92, -0.42 * Math.sin((u * Math.PI) / 2)];
            const half = 0.055 + 0.055 * Math.sin(Math.PI * (0.15 + 0.7 * u));
            return [x, y + (v - 0.5) * half * 1.1, z - (v - 0.5) * half * 2];
          },
          flip,
        ),
      { colour: YELLOW },
    );
  arm(-0.055);
  arm(0.055);
  bar(part, 'gloss', [0, 0, 0.02], [0, 0.5, -0.3], 0.052, YELLOW, detail);
  bar(part, 'gloss', [0, 0.5, -0.3], [0, 0.92, -0.42], 0.052, YELLOW, detail);
  if (detail === 2) return part;
  for (const [y, z] of [
    [0, 0],
    [0.92, -0.42],
  ] as Flat[])
    part.add('metal', new CylinderGeometry(0.06, 0.06, 0.2, pick(detail, 12, 8, 5)), {
      at: [0, y, z],
      turn: [0, 0, Math.PI / 2],
      colour: '#3b3f45',
    });
  bar(part, 'metal', [0, -0.1, -0.2], [0, 0.42, -0.36], 0.026, '#4a4e55', 1);
  bar(part, 'metal', [0, 0.3, -0.33], [0, 0.6, -0.42], 0.016, '#dfe5ea', 1);
  return part;
}

/** The upper half, which hangs from the elbow with a toothed bucket at its end. */
function dipper(detail: Detail): Part {
  const part = new Part();
  bar(part, 'gloss', [0, 0.14, 0.1], [0, -0.62, -0.14], 0.05, YELLOW, detail);
  const bucket = (u: number, v: number, inner = 0): Point => {
    const angle = -0.5 + v * 3.4;
    const reach = 0.2 - inner;
    return [
      (u - 0.5) * (0.4 - inner * 2),
      -0.76 - Math.cos(angle) * reach,
      -0.12 + Math.sin(angle) * reach,
    ];
  };
  twoSided(part, 'metal', (flip) => sheet(1, pick(detail, 9, 6, 3), (u, v) => bucket(u, v), flip), {
    colour: '#4d525a',
  });
  for (const side of [0, 1])
    twoSided(
      part,
      'metal',
      (flip) =>
        sheet(
          1,
          pick(detail, 9, 6, 3),
          (u, v): Point => {
            const [x, y, z] = bucket(side, v);
            return u < 0.5 ? [x, y, z] : [x, -0.74, -0.12];
          },
          flip,
        ),
      { colour: '#4d525a' },
    );
  if (detail === 2) return part;
  for (let tooth = 0; tooth < 4; tooth++) {
    const [, y, z] = bucket(0, 0);
    part.box('metal', [0.05, 0.05, 0.1], {
      at: [-0.15 + tooth * 0.1, y, z - 0.05],
      colour: '#d9dde2',
    });
  }
  part.add('metal', new CylinderGeometry(0.045, 0.045, 0.16, pick(detail, 10, 7, 5)), {
    at: [0, -0.62, -0.14],
    turn: [0, 0, Math.PI / 2],
    colour: '#3b3f45',
  });
  return part;
}

/** The wheels that the tracks run round. They turn about their X axis. */
function sprocket(detail: Detail): Part {
  const part = new Part();
  part.add('metal', new CylinderGeometry(0.16, 0.16, 0.32, pick(detail, 16, 9, 6)), {
    turn: [0, 0, Math.PI / 2],
    colour: '#4a4e55',
  });
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    for (let tooth = 0; tooth < 8; tooth++) {
      const angle = (tooth / 8) * Math.PI * 2;
      part.box('gloss', [0.02, 0.07, 0.05], {
        at: [side * 0.165, Math.cos(angle) * 0.1, Math.sin(angle) * 0.1],
        turn: [angle, 0, 0],
        colour: YELLOW,
      });
    }
  }
  return part;
}

const LOOKS: readonly (readonly [string, string])[] = [
  [YELLOW, BLACK],
  ['#e2571f', PAINT.cream],
  ['#3f9a5a', YELLOW],
  ['#2d6fb0', YELLOW],
];

export default {
  build: (detail) => ({
    static: site(detail),
    jib: jib(detail),
    mixer: mixer(detail),
    boom: boom(detail),
    dipper: dipper(detail),
    sprocket: sprocket(detail),
    'steering-wheel': steering(0.15, PAINT.red, detail),
    ...Object.fromEntries(
      LOOKS.map(([body, trim], index) => [`car-${index}`, digger(body, trim, detail)]),
    ),
  }),
  shading: 0.6,
  isApart: true,
} satisfies ModelSource;
