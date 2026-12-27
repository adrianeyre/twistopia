import { BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import battle from '../../../src/simulation/content/rides/splash-battle.json' with { type: 'json' };
import { cutout, polygon, smooth } from '../kit/buildings.ts';
import { PAINT, archway, bar, beam, flag, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import { heightOf, land, scatter, tufts } from '../kit/landscape.ts';
import type { Ground } from '../kit/landscape.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { platform } from '../kit/rustic.ts';
import { blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import { canopy } from '../kit/stands.ts';
import { star } from '../kit/round.ts';
import { foamParts, surface, waterway } from '../kit/waterways.ts';
import {
  awayFrom,
  bunting,
  eyes,
  fence,
  hullOf,
  jet,
  lamp,
  seat,
  sign,
  sinew,
  widened,
} from '../kit/waterways-rides.ts';
import type { Hull, Point } from '../kit/waterways-rides.ts';

const HALF = [14.85, 13.35] as const;
const [WAY_IN, WAY_OUT] = [-4.5, 4.5];
const DECK = 0.95;
const FLOOR = 0.95;
const [SAND, WET, PALE] = ['#e9c27a', '#d0a158', '#f4d690'];
/** The four corner towers, and the height of the walls between them. */
const [TOWER_X, FRONT, BACK] = [5.7, 3.6, -6.8];
const WALL = 2.75;

const GROUND: Ground = {
  half: HALF,
  bank: 0.34,
  rough: 0.12,
  margin: 0.35,
  hills: [
    { x: 9, z: 4, radius: 2.5, height: 0.25 },
    { x: -9, z: 4, radius: 2.5, height: 0.25 },
  ],
  level: [
    { x: 0, z: 12.4, width: 40, depth: 3, y: 0.06 },
    { x: 0, z: -1.6, width: 13, depth: 12, y: FLOOR },
  ],
};

/** Sand that is darker near the ground, where it is still wet. */
const sandy = (low: number) => (_: number, y: number) =>
  y < low + 0.5 ? WET : Math.sin(y * 9) > 0.86 ? '#dcb878' : SAND;

/** A lump of sand, with its corners worn off. */
const brick = (size: Point, detail: Detail) =>
  detail === 2 ? new BoxGeometry(...size) : rounded(size, 0.08, detail === 0 ? 1 : 2);

/** A tower turned out of a bucket, with ribs down its sides and blocks round its top. */
function tower(
  part: Part,
  [x, y, z]: Point,
  radius: number,
  high: number,
  detail: Detail,
  blocks = 8,
): void {
  const ribs = 12;
  const sides = pick(detail, ribs * 6, ribs * 3, 8);
  const rows: [number, number][] = [
    [radius * 1.14, 0],
    [radius * 1.04, high * 0.12],
    [radius * 0.96, high * 0.5],
    [radius * 0.9, high - 0.34],
    [radius * 1.02, high - 0.26],
    [radius * 1.02, high],
    [0, high],
  ];
  part.add(
    'matte',
    sheet(sides, rows.length - 1, (u, v) => {
      const index = Math.round(v * (rows.length - 1));
      const [out, up] = rows[index] as [number, number];
      const angle = u * Math.PI * 2;
      const rib = index > 0 && index < 4 ? 1 - 0.05 * Math.abs(Math.cos(angle * ribs * 0.5)) : 1;
      return [x + Math.sin(angle) * out * rib, y + up, z + Math.cos(angle) * out * rib];
    }),
    { colour: sandy(y) },
  );
  const count = detail === 2 ? Math.ceil(blocks / 2) : blocks;
  for (let block = 0; block < count; block++) {
    const angle = ((block + 0.5) / count) * Math.PI * 2;
    const wide = (radius * Math.PI * 1.15) / blocks;
    part.add('matte', brick([wide, 0.4, 0.3], detail), {
      at: [
        x + Math.sin(angle) * radius * 0.87,
        y + high + 0.16,
        z + Math.cos(angle) * radius * 0.87,
      ],
      turn: [0, angle, 0],
      colour: PALE,
      vary: 0.06,
    });
  }
}

/** A wall between two places, thicker at its foot, with blocks along the top except in some gaps. */
function wall(
  part: Part,
  from: readonly [number, number],
  to: readonly [number, number],
  gaps: readonly number[],
  detail: Detail,
): void {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const turn = -Math.atan2(to[1] - from[1], to[0] - from[0]);
  const own = new Part();
  const outline = [
    [0.72, 0],
    [0.6, 0.4],
    [0.5, WALL - 0.3],
    [0.58, WALL - 0.22],
    [0.58, WALL],
    [-0.58, WALL],
    [-0.58, WALL - 0.22],
    [-0.5, WALL - 0.3],
    [-0.6, 0.4],
    [-0.72, 0],
  ] as const;
  own.add(
    'matte',
    sheet(
      outline.length - 1,
      pick(detail, 14, 6, 1),
      (u, v) => {
        const [out, y] = outline[Math.round(u * (outline.length - 1))] ?? [0, 0];
        return [(v - 0.5) * long, y, out];
      },
      true,
    ),
    { colour: sandy(0) },
  );
  const count = Math.round(long / (detail === 2 ? 1.7 : 0.85));
  for (let block = 0; block < count; block++) {
    const x = ((block + 0.5) / count - 0.5) * long;
    if (gaps.some((gap) => Math.abs(gap - x) < 0.95)) continue;
    for (const side of [-1, 1]) {
      own.add('matte', brick([0.46, 0.4, 0.26], detail), {
        at: [x, WALL + 0.17, side * 0.43],
        colour: PALE,
        vary: 0.06,
      });
    }
  }
  // Shells pressed into both sides.
  for (let shell = 0; shell < (detail === 2 ? 0 : count); shell++) {
    const x = ((shell + 0.5) / count - 0.5) * long;
    for (const side of [-1, 1]) {
      scallop(
        own,
        [x, 1.55 + (shell % 2) * 0.4, side * 0.62],
        [0.06 * -side, side > 0 ? 0 : Math.PI, 0],
        0.2,
        ['#f4c0a8', '#fbf6ea', '#e58f7e'][shell % 3] ?? PALE,
        detail === 0 ? 1 : 2,
      );
    }
  }
  part.join(own, { at: [(from[0] + to[0]) / 2, FLOOR, (from[1] + to[1]) / 2], turn: [0, turn, 0] });
}

/** A fan-shaped shell that faces +Z. */
function scallop(
  part: Part,
  at: Point,
  turn: Point,
  size: number,
  colour: string,
  detail: Detail,
): void {
  part.add(
    'gloss',
    sheet(pick(detail, 20, 10, 5), pick(detail, 4, 2, 1), (u, v) => {
      const angle = (u - 0.5) * 3.9;
      const ridge = 1 + 0.07 * Math.cos(u * 36) * v;
      return [
        Math.sin(angle) * size * v * ridge,
        Math.cos(angle) * size * v * ridge - size * 0.25,
        0.02 + Math.sin(v * Math.PI * 0.85) * size * 0.34,
      ];
    }),
    { at, turn, colour },
  );
}

function castle(part: Part, detail: Detail): void {
  for (const [x, z] of [
    [-TOWER_X, FRONT],
    [TOWER_X, FRONT],
    [TOWER_X, BACK],
    [-TOWER_X, BACK],
  ] as const) {
    tower(part, [x, FLOOR - 0.1, z], 1.25, 3.0, detail);
  }
  wall(part, [-TOWER_X, FRONT], [TOWER_X, FRONT], [-3, 3, 0], detail);
  wall(part, [TOWER_X, BACK], [-TOWER_X, BACK], [-2.4, 2.4], detail);
  wall(part, [TOWER_X, FRONT], [TOWER_X, BACK], [-0.2], detail);
  wall(part, [-TOWER_X, BACK], [-TOWER_X, FRONT], [0.2], detail);
  // A yard of smooth sand.
  part.box('matte', [10.6, 0.1, 9.6], { at: [0, FLOOR, -1.6], colour: PALE }, 1.4);

  // The keep is three buckets high, with little towers on its shoulders.
  const keep: Point = [0, FLOOR - 0.05, -1.7];
  tower(part, keep, 3.0, 4.2, detail, 14);
  tower(part, [0, keep[1] + 4.2, -1.9], 1.95, 2.3, detail, 10);
  tower(part, [0, keep[1] + 6.5, -1.9], 1.1, 1.5, detail, 7);
  for (const [x, z] of [
    [-2.5, -0.2],
    [2.5, -0.2],
    [-2.2, -3.7],
    [2.2, -3.7],
  ] as const) {
    tower(part, [x, keep[1] + 2.6, z], 0.72, 2.9, detail, 6);
    part.add('matte', new SphereGeometry(0.72, pick(detail, 20, 10, 6), pick(detail, 8, 5, 3)), {
      at: [x, keep[1] + 2.62, z],
      size: [0.98, 0.9, 0.98],
      colour: WET,
    });
    flag(part, [x, keep[1] + 5.5, z], 1.2, x < 0 ? PAINT.red : '#2f8fb8', detail);
  }
  // A paper windmill on the very top.
  const top: Point = [0, keep[1] + 8.0, -1.9];
  bar(part, 'wood', top, [0, top[1] + 1.25, -1.9], 0.045, PAINT.white, detail);
  for (let sail = 0; sail < 6; sail++) {
    const angle = (sail / 6) * Math.PI * 2;
    const own = new Part();
    for (const side of [-1, 1]) {
      const paper = polygon([
        [0, 0],
        [0.3, 0.1],
        [0.42, 0.5],
        [0, 0.62],
      ]);
      own.add('cloth', cutout(paper, 0.012, 2), {
        at: [0, 0, side * 0.007],
        turn: [0, -0.5, 0],
        colour: sail % 2 ? PAINT.yellow : '#e0503d',
      });
    }
    part.join(own, { at: [0, top[1] + 1.2, -1.8], turn: [0, 0, angle] });
  }
  part.add('gloss', new SphereGeometry(0.09, 10, 7), {
    at: [0, top[1] + 1.2, -1.72],
    colour: PAINT.white,
  });

  // The gate: a door of ice-lolly sticks under an arch of pebbles, and a drawbridge of them too.
  const sticks = 7;
  const gateZ = FRONT + 0.62;
  const stick = (long: number) =>
    smooth([
      [-0.11, -long / 2 + 0.1],
      [0, -long / 2],
      [0.11, -long / 2 + 0.1],
      [0.11, long / 2 - 0.1],
      [0, long / 2],
      [-0.11, long / 2 - 0.1],
    ]);
  for (let index = 0; index < sticks; index++) {
    const x = (index - 3) * 0.24;
    const long = 1.75 - Math.abs(index - 3) * 0.14;
    part.add('wood', cutout(stick(long), 0.05, detail), {
      at: [x, FLOOR + long / 2, gateZ],
      colour: index % 2 ? '#e6c896' : '#d9b47c',
    });
    part.add('wood', cutout(stick(1.55), 0.05, detail), {
      at: [x, FLOOR + 0.04, gateZ + 0.95],
      turn: [Math.PI / 2 + 0.05, 0, 0],
      colour: index % 2 ? '#d9b47c' : '#e6c896',
    });
  }
  for (let pebble = 0; pebble < 13; pebble += detail === 2 ? 2 : 1) {
    const angle = ((pebble / 12) * 1.24 - 0.12) * Math.PI;
    part.add('gloss', new SphereGeometry(0.17, pick(detail, 10, 7, 4), pick(detail, 8, 5, 3)), {
      at: [
        Math.cos(angle) * 1.03,
        FLOOR + 1.0 + Math.sin(angle) * (angle > 0 && angle < Math.PI ? 1.02 : 1.3),
        gateZ + 0.02,
      ],
      size: [1, 0.85, 0.7],
      colour: ['#9aa7ad', '#7e8c95', '#c3bfb2'][pebble % 3] ?? PALE,
    });
  }
  // Starfish and windows on the keep.
  for (let window = 0; window < 7; window++) {
    const angle = ((window - 3) / 7) * Math.PI * 1.7;
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    const isStar = window % 2 === 1;
    part.add(
      isStar ? 'gloss' : 'bulb',
      isStar
        ? cutout(star(5, 0.42, 0.18), 0.12, detail)
        : cutout(
            polygon([
              [-0.2, -0.4],
              [0.2, -0.4],
              [0.2, 0.2],
              [0, 0.45],
              [-0.2, 0.2],
            ]),
            0.12,
            detail,
          ),
      {
        at: [sin * 2.82, FLOOR + 2.85, -1.7 + cos * 2.82],
        turn: [0, angle, 0],
        colour: isStar ? '#e8702a' : '#ffcf7d',
      },
    );
  }
  for (const y of [5.3]) {
    for (let window = 0; window < 5; window++) {
      const angle = ((window - 2) / 5) * Math.PI * 2;
      scallop(
        part,
        [Math.sin(angle) * 1.84, FLOOR + y, -1.9 + Math.cos(angle) * 1.84],
        [0, angle, 0],
        0.42,
        window % 2 ? '#fbf6ea' : '#f4a99a',
        detail,
      );
    }
  }
}

/** A bucket big enough to have made the towers, lying where it was dropped. */
function pail(part: Part, at: Point, turn: Point, detail: Detail): void {
  const own = new Part();
  const sides = pick(detail, 40, 20, 10);
  own.add(
    'gloss',
    lathe(
      [
        [0, 0.02],
        [0.82, 0],
        [0.86, 0.1],
        [1.12, 1.9],
        [1.22, 1.92],
        [1.22, 2.04],
        [1.1, 2.06],
        [0.8, 0.14],
        [0, 0.12],
      ],
      sides,
    ),
    { colour: (_, y) => (y > 0.75 && y < 1.2 ? PAINT.white : '#e0402f') },
  );
  own.add(
    'gloss',
    tube(
      Array.from({ length: 9 }, (_, index): Point => {
        const angle = (index / 8) * Math.PI;
        return [Math.cos(angle) * 1.22, 1.95 + Math.sin(angle) * 0.3, Math.sin(angle) * 1.25];
      }),
      0.06,
      detail,
    ),
    { colour: PAINT.yellow },
  );
  part.join(own, { at, turn });
}

function spade(part: Part, at: Point, turn: Point, detail: Detail): void {
  const own = new Part();
  const blade = smooth([
    [-0.55, 0.5],
    [-0.52, -0.4],
    [0, -0.85],
    [0.52, -0.4],
    [0.55, 0.5],
    [0, 0.62],
  ]);
  own.add('gloss', cutout(blade, 0.09, detail), { colour: '#2f8fb8' });
  bar(own, 'gloss', [0, 0.4, 0.04], [0, 2.7, 0.04], 0.1, '#2f8fb8', detail);
  own.add('gloss', new TorusGeometry(0.3, 0.09, pick(detail, 10, 6, 4), pick(detail, 26, 14, 7)), {
    at: [0, 2.95, 0.04],
    size: [1.15, 0.85, 1],
    colour: PAINT.yellow,
  });
  part.join(own, { at, turn });
}

/** A crab with a general's hat, who faces +Z. It stands on its hole at 0. */
function crab(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.04, 0.065, 0.14);
  part.add(
    'gloss',
    sculpt(
      blend(
        0.06,
        egg([0, 0.12, 0], [0.5, 0.34, 0.32]),
        mirrored(limb([0.36, 0.16, 0.14], [0.68, 0.42, 0.22], 0.085)),
        mirrored(egg([0.72, 0.68, 0.22], [0.17, 0.26, 0.13])),
        mirrored(egg([0.55, 0.68, 0.24], [0.07, 0.2, 0.08])),
        mirrored(limb([0.17, 0.36, 0.18], [0.19, 0.6, 0.24], 0.05)),
      ),
      [-1, -0.3, -0.4],
      [1, 1.05, 0.5],
      cell,
      (x, y, z) =>
        z > 0.2 && Math.abs(x) < 0.26 && Math.abs(y - 0.06 - x * x * 1.4) < 0.03
          ? '#7a1712'
          : y < 0.0 && Math.abs(x) < 0.5
            ? '#f3a07a'
            : '#dd4630',
    ),
  );
  eyes(part, [0.19, 0.66, 0.26], 0.1, detail, { facing: 1 });
  // A bucket for a helmet, with a feather.
  part.add('gloss', new CylinderGeometry(0.17, 0.24, 0.24, pick(detail, 18, 10, 6)), {
    at: [0, 0.52, -0.06],
    turn: [-0.1, 0, 0],
    colour: '#2f8fb8',
  });
  if (detail < 2) {
    part.add('gloss', new TorusGeometry(0.24, 0.03, 7, 18), {
      at: [0, 0.41, -0.05],
      turn: [Math.PI / 2 - 0.1, 0, 0],
      colour: PAINT.yellow,
    });
    part.add('cloth', new SphereGeometry(0.1, 10, 7), {
      at: [0, 0.82, -0.1],
      size: [0.4, 2, 0.7],
      colour: PAINT.white,
    });
    for (const side of [-1, 1]) {
      for (let leg = 0; leg < 3; leg++) {
        part.add(
          'gloss',
          tube(
            [
              [side * 0.4, 0.05, 0.16 - leg * 0.16],
              [side * 0.66, 0.12, 0.2 - leg * 0.2],
              [side * 0.8, -0.2, 0.22 - leg * 0.22],
            ],
            0.04,
            1,
          ),
          { colour: '#c43a26' },
        );
      }
    }
  }
  return part;
}

/** A clam that holds a brass nozzle, and the water that it throws towards +Z. */
function squirt(detail: Detail): Part {
  const part = new Part();
  part.add('gold', new CylinderGeometry(0.2, 0.3, 0.3, pick(detail, 16, 9, 6)), {
    at: [0, 0.1, 0],
    colour: PAINT.brass,
  });
  scallop(part, [0, 0.36, -0.12], [-0.5, 0, 0], 0.5, '#f4a99a', detail);
  scallop(part, [0, 0.3, 0.02], [1.35, 0, 0], 0.46, '#fbe3c8', detail);
  bar(part, 'gold', [0, 0.3, 0], [0, 0.58, 0.34], 0.085, PAINT.brass, detail);
  part.add('gold', new TorusGeometry(0.1, 0.035, pick(detail, 8, 5, 3), pick(detail, 16, 9, 6)), {
    at: [0, 0.58, 0.34],
    turn: [-0.7, 0, 0],
    colour: PAINT.gold,
  });
  jet(part, [0, 0.58, 0.34], [0, -3.55, 2.75], 0.85, [0.055, 0.14], detail);
  return part;
}

function beachBall(detail: Detail): Part {
  const part = new Part();
  const colours = ['#e0503d', PAINT.white, PAINT.yellow, PAINT.white, '#2f8fb8', PAINT.white];
  const [across, up] = [pick(detail, 6, 3, 2), pick(detail, 16, 9, 5)];
  colours.forEach((colour, gore) => {
    part.add(
      'gloss',
      sheet(across, up, (u, v) => {
        const [turn, tilt] = [((gore + u) / 6) * Math.PI * 2, (v - 0.5) * Math.PI];
        const out = Math.cos(tilt) * 0.62;
        return [Math.sin(turn) * out, 0.55 + Math.sin(tilt) * 0.62, Math.cos(turn) * out];
      }),
      { colour },
    );
  });
  return part;
}

const BOATS = [
  { hull: '#e0503d', trim: PAINT.white, seat: '#2f8fb8', roof: ['#e0503d', '#fbf6ea'] },
  { hull: '#2f9a8c', trim: PAINT.yellow, seat: '#e8702a', roof: ['#2f9a8c', '#f6e08a'] },
  { hull: '#f2b632', trim: '#e0503d', seat: '#7a4fa0', roof: ['#f2b632', '#fbf6ea'] },
] as const;

/** The animal on the bow: a pelican, a turtle or a seahorse. */
function figurehead(part: Part, kind: number, detail: Detail): void {
  const cell = pick(detail, 0.042, 0.065, 0.14);
  if (kind === 0) {
    part.add(
      'gloss',
      sculpt(
        blend(
          0.07,
          egg([0, 0.62, -1.42], [0.24, 0.22, 0.32]),
          sinew([
            [0, 0.7, -1.6, 0.13],
            [0, 1.0, -1.68, 0.085],
            [0, 1.28, -1.55, 0.085],
          ]),
          egg([0, 1.36, -1.6], [0.14, 0.14, 0.17]),
          mirrored(egg([0.22, 0.66, -1.36], [0.08, 0.17, 0.3])),
        ),
        [-0.4, 0.3, -1.9],
        [0.4, 1.6, -1],
        cell,
        (x, y) => (Math.abs(x) > 0.2 && y < 0.62 ? '#c9c2b2' : '#fbf6ea'),
      ),
    );
    part.add('gloss', new SphereGeometry(1, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
      at: [0, 1.24, -1.92],
      size: [0.1, 0.13, 0.3],
      turn: [-0.35, 0, 0],
      colour: '#f29a3f',
    });
    eyes(part, [0.09, 1.42, -1.71], 0.04, detail);
  } else if (kind === 1) {
    part.add(
      'gloss',
      sculpt(
        blend(
          0.06,
          egg([0, 0.62, -1.34], [0.42, 0.27, 0.36]),
          limb([0, 0.62, -1.6], [0, 0.82, -1.86], 0.11),
          egg([0, 0.88, -1.9], [0.16, 0.15, 0.18]),
          mirrored(limb([0.36, 0.52, -1.5], [0.66, 0.42, -1.62], 0.085, 0.05)),
        ),
        [-0.8, 0.25, -2.2],
        [0.8, 1.15, -0.9],
        cell,
        (x, y, z) => {
          if (z < -1.68 || y < 0.56 || Math.abs(x) > 0.42) return '#8fc05a';
          return Math.sin(x * 15) * Math.sin(z * 15) > 0.1 ? '#8a5a34' : '#b98046';
        },
      ),
    );
    eyes(part, [0.1, 0.95, -2.01], 0.045, detail);
  } else {
    part.add(
      'gloss',
      sculpt(
        blend(
          0.05,
          sinew([
            [0, 0.3, -1.5, 0.09],
            [0, 0.62, -1.66, 0.17],
            [0, 0.95, -1.56, 0.12],
            [0, 1.2, -1.58, 0.13],
          ]),
          limb([0, 1.2, -1.62], [0, 1.08, -1.94], 0.085, 0.055),
        ),
        [-0.3, 0.2, -2.1],
        [0.3, 1.45, -1.2],
        cell,
        (_, y, z) => (z < -1.68 && y < 0.95 ? '#fbe3a8' : '#e8702a'),
      ),
    );
    eyes(part, [0.1, 1.24, -1.68], 0.045, detail);
    for (let fin = 0; fin < pick(detail, 6, 4, 0); fin++) {
      part.add('gloss', new SphereGeometry(0.07, 8, 6), {
        at: [0, 0.75 + fin * 0.12, -1.42 + Math.abs(fin - 2.5) * 0.02],
        size: [0.35, 1, 1],
        colour: PAINT.yellow,
      });
    }
  }
}

/** A tub for six, who sit back to back. Each of them has a water cannon. */
function boat(kind: number, detail: Detail): Part {
  const part = new Part();
  const look = BOATS[kind] as (typeof BOATS)[number];
  const { length, width, seats } = battle.motion.boat;
  const hull: Hull = {
    length,
    width,
    rim: 0.44,
    keel: -0.3,
    floor: 0.1,
    sheer: [0.18, 0.06],
    ends: [0.42, 0.7],
    taper: [0.3, 0.22],
    square: 3.2,
    outside: (_, y) => (y > 0.12 && y < 0.24 ? look.trim : look.hull),
    inside: '#e9d8b4',
    edge: look.trim,
    edgeMaterial: 'gloss',
  };
  hullOf(part, hull, detail);
  figurehead(part, kind, detail);
  // One long bench, with a back down the middle.
  const level = seats[0]?.y ?? 0.5;
  for (const { x, y, z, faces } of seats) {
    seat(
      part,
      {
        at: [x, y, z],
        width: 0.66,
        back: 0,
        colour: look.seat,
        turn: (faces * Math.PI) / 180,
        legs: y - 0.1,
      },
      detail,
    );
  }
  part.add('gloss', rounded([0.12, 0.62, 2.3], 0.05, detail), {
    at: [0, level + 0.31, 0.05],
    colour: look.seat,
  });
  // Four slim posts hold a striped awning over everyone.
  for (const x of [-0.72, 0.72]) {
    for (const z of [-1.16, 1.32]) {
      bar(part, 'metal', [x, 0.42, z], [x * 0.92, 2.12, z], 0.028, PAINT.white, detail);
    }
  }
  const stripes = 9;
  for (let stripe = 0; stripe < stripes; stripe++) {
    const colour = look.roof[stripe % 2] ?? PAINT.white;
    const roofAt =
      (lift: number) =>
      (u: number, v: number): Point => {
        const x = (u * 2 - 1) * 0.88;
        const hang = Math.max(0, Math.abs(u * 2 - 1) - 0.86) * 1.5;
        return [
          x,
          2.32 - (x / 0.88) ** 2 * 0.2 - hang + lift,
          ((stripe + v) / stripes - 0.5) * 2.75 + 0.08,
        ];
      };
    const across = pick(detail, 12, 8, 4);
    part.add('cloth', sheet(across, 1, roofAt(0), true), { colour });
    part.add('cloth', sheet(across, 1, roofAt(-0.02)), { colour });
  }
  // The cannons: brass, on a swivel, with a bell at the end and a hose.
  for (const { x, z } of seats) {
    const side = Math.sign(x);
    const own = new Part();
    own.add('gold', new CylinderGeometry(0.05, 0.075, 0.3, pick(detail, 12, 7, 4)), {
      at: [0, 0.12, 0],
      colour: PAINT.brass,
    });
    if (detail === 2) {
      bar(part, 'gold', [side * 0.88, 0.5, z], [side * 1.3, 0.85, z], 0.06, PAINT.brass, 2);
      continue;
    }
    const barrel = new Part();
    barrel.add(
      'gold',
      lathe(
        [
          [0, -0.24],
          [0.06, -0.24],
          [0.075, -0.16],
          [0.06, -0.08],
          [0.05, 0.12],
          [0.045, 0.26],
          [0.08, 0.36],
          [0.055, 0.36],
          [0.03, 0.26],
        ],
        pick(detail, 16, 9, 5),
      ),
      { colour: PAINT.brass },
    );
    if (detail < 2) {
      barrel.add('gloss', new TorusGeometry(0.062, 0.018, 6, 14), {
        at: [0, 0.05, 0],
        turn: [Math.PI / 2, 0, 0],
        colour: look.hull,
      });
      for (const grip of [-1, 1]) {
        bar(barrel, 'matte', [0, -0.2, 0], [grip * 0.13, -0.27, 0], 0.02, '#2b2f36', 1);
      }
    }
    own.join(barrel, { at: [0, 0.32, 0], turn: [Math.PI / 2 - 0.35, 0, 0] });
    part.join(own, { at: [side * 0.88, 0.42, z], turn: [0, (side * Math.PI) / 2, 0] });
  }
  return part;
}

function site(detail: Detail): Part {
  const part = new Part();
  const way = widened(waterway(battle), 1.75);
  const height = heightOf(way, GROUND);
  land(
    part,
    GROUND,
    height,
    { grass: [SAND, '#e2c083', PALE, '#e6c488'], rock: [WET, '#c99e5c'], shore: '#c79b58' },
    detail === 0 ? 1 : 2,
  );
  surface(part, way, 2.4, detail);
  castle(part, detail);
  const at = (x: number, z: number, lift = 0): Point => [x, height(x, z) + lift, z];
  pail(part, at(-9.1, 4.1, 0.75), [Math.PI / 2 - 0.25, 0, -0.55], detail);
  spade(part, at(9.9, 6.0, 0.5), [-0.22, -0.5, 0.12], detail);
  // The crabs have left their deck-chair and parasol behind the castle.
  const [px, py, pz] = at(-9.0, -7.7);
  bar(part, 'metal', [px, py, pz], [px, py + 2.7, pz], 0.05, PAINT.white, detail);
  canopy(
    part,
    {
      at: [px, py + 2.4, pz],
      radius: 1.6,
      rise: 0.6,
      colours: ['#2f8fb8', '#fbf6ea'],
      panels: 12,
      hem: 0.2,
      curve: 1,
    },
    detail,
  );
  const chair = new Part();
  for (const side of [-0.42, 0.42]) {
    beam(chair, [side, 0, 0.6], [side, 1.15, -0.55], 0.07, PAINT.oak, 0.02);
    beam(chair, [side * 0.9, 0, -0.5], [side * 0.9, 0.8, 0.35], 0.07, PAINT.oak, 0.02);
  }
  for (let stripe = 0; stripe < 6; stripe++) {
    const cloth = (flip: boolean) =>
      sheet(
        1,
        pick(detail, 8, 5, 3),
        (u, v) => [
          ((stripe + u) / 6 - 0.5) * 0.8,
          0.75 - Math.sin(v * Math.PI * 0.62) * 0.5 + v * 0.86,
          0.38 - v * 0.92,
        ],
        flip,
      );
    const colour = stripe % 2 ? PAINT.white : '#e0503d';
    chair.add('cloth', cloth(false), { colour });
    chair.add('cloth', cloth(true), { colour });
  }
  part.join(chair, { at: at(-10.3, -7.2), turn: [0, 0.7, 0] });

  platform(
    part,
    {
      left: -6.6,
      right: 6.6,
      near: 9.92,
      far: 11.95,
      top: DECK,
      front: 13.1,
      ways: [WAY_IN, WAY_OUT],
    },
    detail,
  );
  const flags = [PAINT.red, PAINT.yellow, '#2f8fb8', '#4fae4c'];
  for (const side of [-1, 1]) {
    beam(part, [side * 2.7, DECK, 11.8], [side * 2.7, DECK + 3.3, 11.8], 0.18, PAINT.oak, 0.05);
    for (const turn of [0, Math.PI]) {
      scallop(part, [side * 2.7, DECK + 3.55, 11.8], [0, turn, 0], 0.4, '#f4a99a', detail);
    }
    lamp(part, [side * 6.3, DECK, 11.65], 2.1, detail, { colour: '#2f8fb8' });
    bunting(
      part,
      [side * 2.8, DECK + 3.0, 11.8],
      [side * 6.3, DECK + 2.1, 11.65],
      0.25,
      flags,
      detail,
    );
  }
  sign(
    part,
    'SPLASH BATTLE',
    {
      at: [0, DECK + 2.6, 11.85],
      wide: 5.5,
      high: 0.9,
      board: '#c8442f',
      size: 0.4,
      both: true,
    },
    detail,
  );
  // Shells, starfish, pebbles and a little sea grass on the beach.
  const away = awayFrom(way);
  const isDry = (x: number, z: number) =>
    away(x, z) > 2.5 && z < 9 && (Math.abs(x) > TOWER_X + 1.5 || z > FRONT + 1.5 || z < BACK - 1.6);
  scatter(pick(detail, 60, 34, 0), [HALF[0] - 0.5, HALF[1] - 0.5], 0.7, isDry).forEach(
    ([x, z], index) => {
      const spot = at(x, z, 0.03);
      if (index % 3 === 0) {
        part.add('gloss', cutout(star(5, 0.26, 0.11), 0.07, detail), {
          at: spot,
          turn: [-Math.PI / 2, 0, index],
          colour: index % 2 ? '#e8702a' : '#d9536f',
        });
      } else if (index % 3 === 1) {
        scallop(part, spot, [-1.2, index, 0], 0.18 + random() * 0.08, '#fbe3d0', detail);
      } else {
        part.add('gloss', new SphereGeometry(0.12 + random() * 0.08, 9, 6), {
          at: spot,
          size: [1.2, 0.6, 1],
          colour: index % 2 ? '#8f9aa0' : '#c3bfb2',
        });
      }
    },
  );
  const grassy = scatter(pick(detail, 26, 14, 0), [14.3, 12.8], 0.9, (x, z) => {
    const isEdge = Math.abs(x) > 14.1 || z < -12.6;
    return away(x, z) > 1.95 && z < 9 && isEdge;
  });
  tufts(
    part,
    grassy.map(([x, z]) => at(x, z)),
    detail,
  );
  // Buoys along the outside of the water.
  for (const [x, z] of [
    [13.7, 9.6],
    [-13.7, 9.6],
    [14.0, -12.3],
    [-14.0, -12.3],
  ] as const) {
    part.add('gloss', new SphereGeometry(0.42, pick(detail, 20, 12, 7), pick(detail, 14, 8, 5)), {
      at: at(x, z, 0.25),
      colour: '#e0503d',
    });
    part.add('gloss', new CylinderGeometry(0.43, 0.43, 0.16, pick(detail, 20, 12, 7)), {
      at: at(x, z, 0.25),
      colour: PAINT.white,
    });
    bar(part, 'metal', at(x, z, 0.6), at(x, z, 0.95), 0.05, PAINT.iron, 1);
  }
  fence(part, HALF, [WAY_IN, WAY_OUT], detail);
  archway(part, [WAY_IN, 0, HALF[1]], true, detail);
  archway(part, [WAY_OUT, 0, HALF[1]], false, detail);
  return part;
}

export default {
  build: (detail) => ({
    static: site(detail),
    crab: crab(detail),
    squirt: squirt(detail),
    ball: beachBall(detail),
    ...foamParts(0.5, detail),
    ...Object.fromEntries(BOATS.map((_, kind) => [`boat-${kind}`, boat(kind, detail)])),
  }),
  shading: 0.55,
  isApart: true,
} satisfies ModelSource;
