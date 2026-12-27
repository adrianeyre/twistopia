import { Color, CylinderGeometry, SphereGeometry } from 'three';
import definition from '../../../src/simulation/content/rides/stock-cars.json' with { type: 'json' };
import { courseOf } from '../../../src/simulation/rides/course.ts';
import { PAINT, archway, bar, bulb, planks, rounded, sheet, tube } from '../kit/fairground.ts';
import {
  along,
  digits,
  headlamp,
  kerbs,
  road,
  steering,
  stripe,
  truss,
  tyre,
} from '../kit/explore-drive.ts';
import type { Flat, Point } from '../kit/explore-drive.ts';
import { character } from '../kit/figures.ts';
import { bush, chequers, tyreStack } from '../kit/grounds.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { lettering } from '../kit/round.ts';
import { bump } from '../kit/scenery.ts';
import { blend, carve, egg, sculpt, slab } from '../kit/sculpt.ts';
import { frontRuns } from '../kit/station.ts';

const { motion } = definition;
const { ground, floor: FLOOR } = motion;
const course = courseOf(ground);
const LAP = course.length;
const HALF = ground.width / 2;
const SIZE: Flat = [17.7, 11.7];
const WAYS = [-7.5, 7.5] as const;
const ORANGE = '#e2571f';
const NAVY = '#223056';
const RUST = '#8f4f2e';
const isOpen = (from: number, to: number) => from > LAP - 22 && to < LAP + 0.1;

/** The shell of a car that has been in many races: dents, odd panels and rust along the sills. */
function shell(body: string, trim: string, cell: number, crush = 1): Part {
  const part = new Part();
  const form = carve(
    0.05,
    blend(
      0.09,
      slab([0, 0.5, 0.0], [0.62, 0.25, 1.22], 0.1),
      slab([0, 0.68, -0.86], [0.5, 0.13, 0.42], 0.09),
      slab([0, 0.7, 1.02], [0.54, 0.13, 0.26], 0.09),
    ),
    slab([0, 0.98, 0.12], [0.54, 0.44, 0.52], 0.06),
    slab([0, 0.48, -0.12], [0.5, 0.15, 0.44], 0.05),
    ...[-0.86, 0.84].flatMap((z) =>
      [-1, 1].map((side) => egg([side * 0.72, 0.3, z], [0.3, 0.41, 0.41])),
    ),
  );
  const dented = (x: number, y: number, z: number) =>
    form(x, y, z) + 0.032 * Math.max(0, bump(x * 2.3 + crush, y * 2.1, z * 2.4) - 0.1);
  part.add(
    'gloss',
    sculpt(dented, [-0.85, 0.12, -1.5], [0.85, 1.0, 1.5], cell, (x, y, z) => {
      if (y < 0.33 + 0.05 * bump(z * 4, 0, crush)) return RUST;
      if (Math.abs(x) < 0.17 && y > 0.7) return trim;
      if (x > 0.5 && z > -0.42 && z < 0.55 && crush % 2) return trim;
      return body;
    }),
  );
  return part;
}

/** An open car with a roll cage and a number. It faces -Z, and its wheels are other parts. */
function banger(body: string, trim: string, number: string, detail: Detail, crush: number): Part {
  const part = shell(body, trim, pick(detail, 0.066, 0.1, 0.24), crush);
  part.box('matte', [1.06, 0.05, 1.1], { at: [0, 0.3, 0.12], colour: '#24262b' });
  for (const x of [-0.32, 0.32]) {
    part.add('cloth', rounded([0.46, 0.12, 0.44], 0.04, detail), {
      at: [x, 0.6, 0.24],
      colour: '#24262b',
    });
    part.add('cloth', rounded([0.44, 0.52, 0.1], 0.04, detail), {
      at: [x, 0.92, 0.5],
      turn: [0.12, 0, 0],
      colour: '#24262b',
    });
    if (detail < 2)
      part.add('cloth', rounded([0.07, 0.5, 0.03], 0.01, detail), {
        at: [x + 0.1, 0.94, 0.44],
        turn: [0.12, 0, 0],
        colour: ORANGE,
      });
  }
  // The cage of thick tubes, high enough for tall people.
  const cage = (points: Point[]) =>
    part.add('gloss', tube(points, 0.034, detail === 0 ? 1 : 2), { colour: trim });
  for (const z of [-0.42, 0.68])
    cage([
      [-0.6, 0.62, z * 1.06],
      [-0.57, 1.7, z * 0.94],
      [-0.46, 1.82, z * 0.92],
      [0.46, 1.82, z * 0.92],
      [0.57, 1.7, z * 0.94],
      [0.6, 0.62, z * 1.06],
    ]);
  for (const x of [-0.5, 0.5]) {
    cage([
      [x, 1.8, -0.39],
      [x, 1.82, 0.12],
      [x, 1.8, 0.63],
    ]);
    cage([
      [x, 1.76, 0.64],
      [x * 1.05, 1.1, 1.0],
      [x * 1.05, 0.72, 1.18],
    ]);
  }
  if (detail < 2)
    cage([
      [-0.5, 1.76, 0.66],
      [0, 1.2, 0.7],
      [0.5, 0.8, 0.74],
    ]);
  // A number plate on the roof, seen from both sides.
  part.box('gloss', [0.05, 0.42, 0.62], { at: [0, 2.08, 0.12], colour: PAINT.white });
  if (detail < 2)
    for (const side of [-1, 1]) {
      const plate = new Part();
      digits(plate, number, [0, 0, 0.03], 0.31, '#1b1c20', 'gloss');
      part.join(plate, { at: [0, 2.08, 0.12], turn: [0, (side * Math.PI) / 2, 0] });
    }
  // Bumpers made of steel pipe.
  for (const [z, y] of [
    [-1.42, 0.5],
    [1.4, 0.5],
  ] as Flat[]) {
    bar(part, 'metal', [-0.66, y, z], [0.66, y, z], 0.06, '#6d727a', detail === 0 ? 1 : 2);
    if (detail < 2)
      for (const x of [-0.4, 0.4])
        bar(part, 'metal', [x, y, z], [x, y + 0.04, z * 0.86], 0.045, '#6d727a', 2);
  }
  if (detail === 2) return part;
  for (const x of [-0.42, 0.42]) headlamp(part, [x, 0.68, -1.27], 0.085, detail);
  for (const x of [-0.45, 0.45])
    headlamp(part, [x, 0.7, 1.27], 0.055, detail, { facing: 1, colour: '#ff4a34' });
  // The grille, an exhaust, sticky tape and a scoop on the bonnet.
  for (let slat = 0; slat < 5; slat++)
    part.box('matte', [0.54, 0.018, 0.03], {
      at: [0, 0.6 + slat * 0.042, -1.275],
      colour: '#24262b',
    });
  bar(part, 'metal', [0.5, 0.3, 0.9], [0.5, 0.3, 1.5], 0.04, '#a5abb3', 1);
  part.add('metal', rounded([0.34, 0.13, 0.4], 0.05, detail), {
    at: [0, 0.84, -0.86],
    colour: '#a5abb3',
  });
  part.box('matte', [0.28, 0.07, 0.02], { at: [0, 0.85, -1.065], colour: '#17181c' });
  part.box('matte', [0.3, 0.012, 0.07], {
    at: [-0.36, 0.826, -0.7],
    turn: [0, 0.6, 0],
    colour: '#b9bcc2',
  });
  part.box('matte', [0.3, 0.012, 0.07], {
    at: [-0.36, 0.83, -0.7],
    turn: [0, -0.9, 0],
    colour: '#b9bcc2',
  });
  return part;
}

/** Cars that have been squashed flat and stacked, with one more that stands on its nose against them. */
function wrecks(detail: Detail): Part {
  const part = new Part();
  const paints = ['#7d8f9b', '#b04a32', '#5f7f63', '#c79a42', '#54648a', '#9a5a72'];
  const squashed = (at: Point, turn: number, colour: string, index: number) => {
    if (detail === 2) {
      part.box(
        'gloss',
        [1.4, 0.5, 2.9],
        { at: [at[0], at[1] + 0.27, at[2]], turn: [0, turn, 0], colour },
        9,
      );
      return;
    }
    const wreck = new Part();
    const form = blend(
      0.08,
      slab([0, 0.24, 0], [0.68, 0.16, 1.4], 0.08),
      slab([0.06, 0.42, 0.1], [0.56, 0.09, 0.62], 0.08),
    );
    wreck.add(
      'gloss',
      sculpt(
        (x, y, z) => form(x, y, z) + 0.07 * bump(x * 2.6 + index, y * 3, z * 2.2),
        [-0.95, -0.05, -1.7],
        [0.95, 0.75, 1.7],
        pick(detail, 0.12, 0.17, 0.42),
        (x, y, z) =>
          new Color(colour)
            .lerp(
              new Color(RUST),
              Math.min(1, Math.max(0, 0.8 * bump(x * 2, y * 4 + index, z * 1.6))),
            )
            .getStyle(),
      ),
    );
    if (detail < 2) {
      wreck.box('matte', [1.0, 0.09, 0.9], { at: [0.04, 0.4, 0.12], colour: '#24262b' });
      for (const x of [-0.4, 0.4])
        wreck.add('metal', new CylinderGeometry(0.09, 0.09, 0.06, 10), {
          at: [x, 0.27, -1.4],
          turn: [Math.PI / 2, 0, 0],
          colour: '#c9ced6',
        });
    }
    part.join(wreck, { at, turn: [0, turn, 0] });
  };
  const layers: readonly Point[][] = [
    [
      [-0.9, 0, 0],
      [0.9, 0, 0.1],
    ],
    [
      [-0.8, 0.52, 0.05],
      [0.95, 0.52, -0.05],
    ],
    [[0, 1.04, 0]],
    [[0.06, 1.56, 0]],
  ];
  layers
    .flat()
    .forEach((at, index) =>
      squashed(
        at,
        0.08 * Math.sin(index * 2.2) + (index % 2 ? Math.PI : 0),
        paints[index] as string,
        index,
      ),
    );
  // The champion's car stands proudly on top.
  const top = banger('#f2c230', '#d8352b', '1', detail === 0 ? 1 : 2, 3);
  for (const x of [-0.66, 0.66])
    for (const z of [-0.86, 0.84])
      top.join(tyre({ radius: 0.31, wide: 0.24, hub: '#d8352b' }, detail), { at: [x, 0.31, z] });
  part.join(top, { at: [0, 2.1, 0], turn: [0.05, 0.5, -0.03] });
  return part;
}

/** A stand full of people who have come to cheer, under a striped roof. It faces +Z. */
function grandstand(detail: Detail): Part {
  const part = new Part();
  const [wide, rows] = [18, 4];
  const step: Flat = [0.42, 0.58];
  for (let row = 0; row < rows; row++) {
    const [y, z] = [0.5 + row * step[0], -row * step[1]];
    part.box('wood', [wide, 0.09, step[1]], { at: [0, y, z], colour: '#a8794f' });
    part.box('gloss', [wide, y, 0.06], {
      at: [0, y / 2, z + step[1] / 2 - 0.03],
      colour: row % 2 ? '#31457d' : NAVY,
    });
    if (detail < 2)
      part.box('wood', [wide, 0.07, 0.24], { at: [0, y + 0.32, z - 0.1], colour: ORANGE });
    // The crowd. Some have their arms in the air.
    const seats = pick(detail, 17, 17, 5);
    for (let seat = 0; seat < seats; seat++) {
      const pick2 = Math.abs(Math.sin(row * 12.9 + seat * 78.2) * 43758.5) % 1;
      if (pick2 < 0.16) continue;
      const x = ((seat + 0.5) / seats - 0.5) * (wide - 0.8) + (pick2 - 0.5) * 0.2;
      const coat = [
        '#d8352b',
        '#2f7fc4',
        '#f2b12c',
        '#3f9a4d',
        '#8a4be0',
        '#ff8a5a',
        '#f4efe4',
        '#22a7a0',
      ][Math.floor(pick2 * 97) % 8] as string;
      const skin = ['#f0c6a0', '#c98d62', '#8a5638', '#e0ac7e'][
        Math.floor(pick2 * 53) % 4
      ] as string;
      const hair = ['#2a1d14', '#6b4630', '#c98a3a', '#d8352b', '#1b1c20'][
        Math.floor(pick2 * 31) % 5
      ] as string;
      const base = y + 0.36;
      const [sides, high] = [pick(detail, 8, 5, 3), pick(detail, 5, 3, 2)];
      part.add('cloth', new SphereGeometry(0.2, sides, high), {
        at: [x, base + 0.24, z - 0.1],
        size: [1, 1.45, 0.75],
        colour: coat,
      });
      part.add('matte', new SphereGeometry(0.125, sides, high), {
        at: [x, base + 0.66, z - 0.08],
        size: [1, 1.15, 1],
        colour: (_, py, pz) => (py > base + 0.7 || pz < z - 0.12 ? hair : skin),
      });
      if (detail === 2) continue;
      if (pick2 > 0.55)
        for (const side of [-1, 1])
          bar(
            part,
            'cloth',
            [x + side * 0.17, base + 0.38, z - 0.08],
            [x + side * 0.27, base + 0.86, z + 0.02],
            0.045,
            coat,
            2,
          );
      else
        part.add('cloth', new CylinderGeometry(0.085, 0.085, 0.42, 6), {
          at: [x, base + 0.03, z + 0.08],
          turn: [Math.PI / 2, 0, 0],
          size: [2.1, 1, 1],
          colour: '#3c4763',
        });
    }
  }
  const back = -rows * step[1] + 0.25;
  part.box('gloss', [wide + 0.2, 4.4, 0.1], { at: [0, 2.2, back], colour: NAVY });
  lettering(
    part,
    'STOCK CARS',
    { at: [0, 2.8, back - 0.07], turn: Math.PI, height: 1.1, colour: '#ffd24a', material: 'gloss' },
    detail,
  );
  for (let post = 0; post <= 4; post++) {
    const x = (post / 4 - 0.5) * wide;
    bar(part, 'gloss', [x, 0, 0.4], [x, 4.05, 0.4], 0.07, PAINT.white, detail === 0 ? 1 : 2);
  }
  // A roof of stripes that tips up at the front.
  const stripes = pick(detail, 20, 20, 10);
  for (let index = 0; index < stripes; index++) {
    const x = ((index + 0.5) / stripes - 0.5) * (wide + 0.8);
    part.box(
      'gloss',
      [(wide + 0.8) / stripes, 0.08, 3.4],
      { at: [x, 4.32, -0.85], turn: [-0.12, 0, 0], colour: index % 2 ? PAINT.white : ORANGE },
      99,
    );
  }
  part.add('gloss', rounded([wide + 0.9, 0.7, 0.14], 0.05, detail), {
    at: [0, 4.62, 0.88],
    colour: NAVY,
  });
  chequers(part, [-7.2, 4.62, 0.97], [3, 0.5], 0.25, 0, detail);
  chequers(part, [7.2, 4.62, 0.97], [3, 0.5], 0.25, 0, detail);
  lettering(
    part,
    'STOCK CARS',
    { at: [0, 4.62, 0.98], height: 0.46, colour: '#ffd24a', material: 'glow' },
    detail,
  );
  return part;
}

/** A mast with a rack of lamps, turned to light the track. */
function floodlight(part: Part, [x, z]: Flat, turn: number, detail: Detail): void {
  const mast = new Part();
  mast.box('matte', [0.8, 0.35, 0.8], { at: [0, 0.17, 0], colour: '#8d8a86' });
  mast.join(truss(7.6, 0.42, '#c9ced6', detail, { thick: 0.035, every: 0.8 }), { at: [0, 0.3, 0] });
  mast.add('metal', rounded([1.9, 1.1, 0.1], 0.03, detail), {
    at: [0, 8.2, 0.12],
    turn: [0.3, 0, 0],
    colour: '#3a3e45',
  });
  for (let row = 0; row < 2; row++)
    for (let lamp = 0; lamp < 3; lamp++) {
      const at: Point = [(lamp - 1) * 0.6, 7.98 + row * 0.5, 0.13 + row * 0.15];
      mast.add('bulb', new CylinderGeometry(0.22, 0.2, 0.1, pick(detail, 16, 10, 6)), {
        at,
        turn: [Math.PI / 2 + 0.3, 0, 0],
        colour: '#fffbe8',
      });
    }
  part.join(mast, { at: [x, 0, z], turn: [0, turn, 0] });
}

function speedway(detail: Detail): Part {
  const part = new Part();
  part.box(
    'matte',
    [SIZE[0] * 2, 0.06, SIZE[1] * 2],
    {
      at: [0, 0.03, 0],
      colour: (x, _, z) => (bump(x * 0.7, 0, z * 0.7) > 0 ? '#86a854' : '#78a04e'),
    },
    pick(detail, 0.9, 1.8, 6),
  );
  road(
    part,
    course,
    {
      half: HALF,
      y: FLOOR,
      colour: (x, _, z) => (bump(x * 1.1, 0, z * 1.1) > 0.15 ? '#a47a56' : '#96694a'),
      shoulder: '#8c7a4e',
      out: 0.45,
    },
    detail,
  );
  if (detail < 2)
    for (const [right, wide] of [
      [-1.7, 0.16],
      [-1.0, 0.13],
      [-0.3, 0.17],
      [0.55, 0.14],
      [1.3, 0.16],
      [1.95, 0.12],
    ] as const)
      stripe(part, course, [right - wide, right + wide], FLOOR + 0.014, '#7f573c', detail);
  // Tyres line the inside, and a wall of boards painted by the sponsors runs round the outside.
  along(
    course,
    pick(detail, 1.05, 1.05, 4.5),
    -HALF - 0.42,
    0.06,
    (at, _heading, _metres, index) => {
      tyreStack(
        part,
        at,
        2,
        0.38,
        index % 4 === 0 ? [PAINT.white] : index % 4 === 2 ? [ORANGE] : ['#26282d'],
        detail,
      );
    },
  );
  kerbs(
    part,
    course,
    {
      outline: [
        [HALF + 0.12, -0.05],
        [HALF + 0.12, 0.68],
        [HALF + 0.16, 0.74],
        [HALF + 0.28, 0.74],
        [HALF + 0.32, 0.68],
        [HALF + 0.32, -0.05],
      ],
      side: 1,
      long: pick(detail, 2.4, 2.4, 1.3),
      colours: ['#f4efe4', ORANGE, '#f4efe4', NAVY, '#f2b12c', '#f4efe4', '#2f7fc4'],
      isOpen,
    },
    detail,
  );
  // The finish line.
  const line = course.at(LAP - 0.2);
  for (let row = 0; row < 2; row++)
    for (let column = 0; column < pick(detail, 12, 12, 0); column++)
      part.box(
        'gloss',
        [0.36, 0.012, (HALF * 2) / 12],
        {
          at: [
            line.x + 0.9 + row * 0.36,
            FLOOR + 0.022,
            line.z - HALF + ((column + 0.5) * HALF * 2) / 12,
          ],
          colour: (row + column) % 2 ? '#1b1c20' : PAINT.white,
        },
        9,
      );
  part.join(grandstand(detail), { at: [0, 0.05, -9.25] });
  part.join(wrecks(detail), { at: [6.2, 0.06, 0.4], turn: [0, -0.35, 0] });
  // A rostrum for the marshal who waves the flag.
  part.add('gloss', rounded([1.7, 0.12, 1.3], 0.03, detail), {
    at: [0, 1.96, 2.2],
    colour: ORANGE,
  });
  for (const x of [-0.72, 0.72])
    for (const z of [1.68, 2.72])
      bar(part, 'metal', [x, 0, z], [x, x < 0 || z < 2 ? 2.85 : 1.95, z], 0.04, '#c9ced6', 2);
  chequers(part, [0, 1.35, 2.75], [1.6, 0.8], 0.2, 0, detail);
  for (let rung = 0; rung < pick(detail, 6, 6, 2); rung++)
    bar(
      part,
      'metal',
      [-0.3, 0.25 + rung * 0.3, 1.6],
      [0.3, 0.25 + rung * 0.3, 1.6],
      0.025,
      '#c9ced6',
      2,
    );
  for (const x of [-0.3, 0.3]) bar(part, 'metal', [x, 0, 1.6], [x, 1.95, 1.6], 0.03, '#c9ced6', 2);
  const marshal = new Part();
  character(
    marshal,
    {
      skin: '#c98d62',
      coat: ORANGE,
      trim: '#fff2a8',
      legs: '#f4efe4',
      boots: '#26282d',
      hair: '#2a1d14',
    },
    [
      [-0.34, 0.98, 0.1],
      [0.5, 1.4, 0.15],
    ],
    detail,
    'cloth',
  );
  marshal.add(
    'gloss',
    new SphereGeometry(
      0.17,
      pick(detail, 16, 10, 6),
      pick(detail, 8, 5, 3),
      0,
      Math.PI * 2,
      0,
      Math.PI / 2,
    ),
    { at: [0, 1.66, -0.01], colour: PAINT.white },
  );
  part.join(marshal, { at: [0, 2.02, 2.2] });
  // The scoreboard in the middle.
  for (const x of [-9, -4.2])
    part.join(truss(3.2, 0.36, '#c9ced6', detail, { thick: 0.035, every: 0.65 }), {
      at: [x, 0.05, 0.2],
    });
  part.add('gloss', rounded([6.2, 2.9, 0.34], 0.1, detail), {
    at: [-6.6, 4.4, 0.2],
    colour: ORANGE,
  });
  for (const face of [0, Math.PI]) {
    const board = new Part();
    board.add('matte', rounded([5.8, 2.5, 0.1], 0.05, detail), {
      at: [0, 0, 0.15],
      colour: '#17181c',
    });
    lettering(
      board,
      'BIG RACE',
      { at: [0, 0.82, 0.21], height: 0.5, colour: '#ffd24a', material: 'glow' },
      detail,
    );
    [
      ['1', '72', '#f2c230'],
      ['2', '35', '#ff6a4a'],
      ['3', '08', '#6cc4ff'],
    ].forEach(([place, car, colour], row) => {
      const y = 0.24 - row * 0.5;
      if (detail < 2) digits(board, place as string, [-2.1, y, 0.21], 0.36, '#f4efe4');
      board.box(
        'glow',
        [1.9 - row * 0.45, 0.14, 0.03],
        { at: [-0.7 - row * 0.225, y, 0.21], colour: colour as string },
        99,
      );
      if (detail < 2) digits(board, car as string, [1.8, y, 0.21], 0.36, colour as string);
    });
    part.join(board, { at: [-6.6, 4.4, 0.2], turn: [0, face, 0] });
  }
  if (detail < 2)
    for (let light = 0; light < 14; light++)
      bulb(part, [-9.5 + light * 0.446, 5.92, 0.2], 0.07, detail);
  // A heap of spare tyres, oil drums and a jack beside the wrecks.
  for (const [x, z, count] of [
    [3.2, -1.2, 5],
    [3.95, -1.5, 3],
    [3.3, -2.0, 2],
    [9.7, 1.4, 4],
    [10.3, 0.7, 2],
    [-2.2, -1.4, 4],
    [-2.9, -1.7, 2],
  ] as const)
    tyreStack(part, [x, 0.06, z], count, 0.36, ['#26282d', '#303339'], detail);
  for (const [x, z, colour] of [
    [2.6, 1.3, '#2f7fc4'],
    [2.0, 1.0, ORANGE],
    [-1.6, 0.8, '#3f9a4d'],
  ] as const) {
    part.add('metal', new CylinderGeometry(0.29, 0.29, 0.86, pick(detail, 18, 10, 6)), {
      at: [x, 0.49, z],
      colour,
    });
    if (detail < 2)
      for (const y of [0.3, 0.62, 0.92])
        part.add('metal', new CylinderGeometry(0.305, 0.305, 0.03, pick(detail, 18, 10, 6)), {
          at: [x, y, z],
          colour,
        });
  }
  for (const [x, z, turn] of [
    [-13.4, -10.6, 0.7],
    [13.4, -10.6, -0.7],
    [-16.9, 10.4, 2.3],
    [16.9, 10.4, -2.3],
  ] as const)
    floodlight(part, [x, z], turn, detail);
  for (const [x, z, size] of [
    [-16.8, -10.8, 0.9],
    [16.8, -10.8, 0.9],
    [-10.6, 1.6, 0.5],
    [10.9, -2.0, 0.6],
    [16.7, 8.2, 0.6],
    [-16.7, 8.4, 0.6],
  ] as const)
    bush(part, [x, 0.05, z], size, detail);
  // The boardwalk where drivers get in.
  planks(part, [0, 0.13, 9.75], [23, 1.3], '#b98550', detail, 0.08);
  part.box('gloss', [23, 0.012, 0.1], { at: [0, 0.137, 9.2], colour: PAINT.yellow });
  for (const x of WAYS) planks(part, [x, 0.125, 11.0], [1.8, 1.4], '#b98550', detail, 0.08);
  // Bunting on poles along the front.
  for (const x of [-11.4, -3.8, 3.8, 11.4]) {
    bar(part, 'gloss', [x, 0, 11.1], [x, 3.1, 11.1], 0.05, PAINT.white, detail === 0 ? 1 : 2);
    bulb(part, [x, 3.18, 11.1], 0.12, detail);
  }
  if (detail < 2)
    for (const [from, to] of [
      [-11.4, -3.8],
      [-3.8, 3.8],
      [3.8, 11.4],
    ] as Flat[]) {
      const sag = (share: number) => 3.05 - 1.4 * share * (1 - share);
      const flags = pick(detail, 13, 9, 0);
      part.add(
        'cloth',
        tube(
          Array.from({ length: 7 }, (_, index): Point => [
            from + ((to - from) * index) / 6,
            sag(index / 6),
            11.1,
          ]),
          0.012,
          detail,
        ),
        { colour: '#f4efe4' },
      );
      for (let flag = 0; flag < flags; flag++) {
        const share = (flag + 0.5) / flags;
        for (const flip of [false, true])
          part.add(
            'cloth',
            sheet(
              2,
              1,
              (u, v): Point => [(u - 0.5) * 0.3 * (1 - v), -v * 0.36, flip ? -0.006 : 0.006],
              !flip,
            ),
            {
              at: [from + (to - from) * share, sag(share), 11.1],
              colour: [ORANGE, PAINT.white, NAVY, '#f2b12c'][flag % 4] as string,
            },
          );
      }
    }
  // Steel barriers all round.
  const runs: Flat[][] = [
    ...frontRuns(SIZE[0], SIZE[1], WAYS, 0.95),
    [SIZE, [SIZE[0], -SIZE[1]], [-SIZE[0], -SIZE[1]], [-SIZE[0], SIZE[1]]],
  ];
  for (const run of runs)
    run.slice(1).forEach((end, index) => {
      const start = run[index] as Flat;
      const [dx, dz] = [end[0] - start[0], end[1] - start[1]];
      const long = Math.hypot(dx, dz);
      const turn = Math.atan2(-dz, dx);
      const at = (share: number, y: number): Point => [
        start[0] + dx * share,
        y,
        start[1] + dz * share,
      ];
      part.box(
        'metal',
        [long, 0.13, 0.05],
        { at: at(0.5, 0.86), turn: [0, turn, 0], colour: '#c9ced6' },
        99,
      );
      part.box(
        'metal',
        [long, 0.13, 0.05],
        { at: at(0.5, 0.5), turn: [0, turn, 0], colour: '#c9ced6' },
        99,
      );
      const count = Math.max(1, Math.round(long / pick(detail, 1.6, 1.6, 5)));
      for (let post = 0; post <= count; post++)
        part.box(
          'gloss',
          [0.1, 0.96, 0.08],
          {
            at: at(post / count, 0.48),
            turn: [0, turn, 0],
            colour: post % 2 ? ORANGE : PAINT.white,
          },
          99,
        );
    });
  WAYS.forEach((x, index) => archway(part, [x, 0, SIZE[1]], index === 0, detail));
  return part;
}

/** A chequered flag on a stick, which is held at the origin. */
function flag(detail: Detail): Part {
  const part = new Part();
  bar(part, 'wood', [0, -0.2, 0], [0, 0.95, 0], 0.018, '#d9b27a', 2);
  const wave = (u: number) => 0.09 * Math.sin(u * 7) * u;
  const [across, up] = [pick(detail, 6, 6, 1), pick(detail, 4, 4, 1)];
  for (let column = 0; column < across; column++)
    for (let row = 0; row < up; row++)
      for (const flip of [false, true])
        part.add(
          'cloth',
          sheet(
            pick(detail, 2, 1, 2),
            1,
            (u, v): Point => {
              const share = (column + u) / across;
              return [
                0.02 + share * 0.86,
                0.34 + ((row + v) / up) * 0.58 - share * 0.05,
                wave(share) + (flip ? -0.004 : 0.004),
              ];
            },
            flip,
          ),
          { colour: detail === 2 ? '#8d8a84' : (row + column) % 2 ? '#1b1c20' : '#fbf6ea' },
        );
  return part;
}

export default {
  build: (detail) => ({
    static: speedway(detail),
    'chequered-flag': flag(detail),
    'steering-wheel': steering(0.17, ORANGE, detail),
    tyre: tyre(
      { radius: 0.31, wide: 0.25, hub: '#e8e4da', lugs: pick(detail, 18, 0, 0), deep: 0.05 },
      detail,
    ),
    'car-0': banger('#d8352b', '#fbf6ea', '35', detail, 0),
    'car-1': banger('#2f7fc4', '#ffd24a', '08', detail, 1),
    'car-2': banger('#f2b12c', '#1f2b4d', '72', detail, 2),
    'car-3': banger('#4a9b57', '#ff8a3c', '14', detail, 5),
  }),
  shading: 0.6,
  isApart: true,
} satisfies ModelSource;
