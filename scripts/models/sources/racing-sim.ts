import { Color, ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { cutout, polygon, soft } from '../kit/buildings.ts';
import { PAINT, bar, flag, lathe, sheet } from '../kit/fairground.ts';
import { bush, chequers, tyreStack } from '../kit/grounds.ts';
import { chair } from '../kit/machines.ts';
import { definitionFor, lightUp } from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts } from '../kit/part.ts';
import { lettering, lights, star } from '../kit/round.ts';
import { blend, limb, mirrored, sculpt, slab } from '../kit/sculpt.ts';
import { TURN, hazard, making, pilasters, scattered, tyre } from '../kit/shows.ts';
import type { Flat, Point } from '../kit/shows.ts';
import { HALL, canopy, hall, hallOutside } from '../kit/theatre.ts';

const { motion } = definitionFor('racing-sim', 'show');

const RED = '#e3342c';
const YELLOW = '#ffc72e';
const WHITE = '#f6f5f0';
const ROAD = '#3a3e48';
const DARK = '#23262e';
const STEEL = '#98a0ae';
const GOLD = PAINT.gold;
const small = (detail: Detail): Detail => (detail === 0 ? 1 : detail);
const FRONT = HALL.front + 0.06;

const LOOKS = {
  red: { body: RED, trim: WHITE, number: 'A' },
  yellow: { body: YELLOW, trim: '#22345c', number: 'E' },
  blue: { body: '#2468d8', trim: '#ffe07a', number: 'K' },
  green: { body: '#1fa05a', trim: WHITE, number: 'M' },
} as const;
type Look = { readonly body: string; readonly trim: string; readonly number: string };

const LAMPS: readonly Lamp[] = [
  { at: [-4.4, 4.4, 4.4], colour: '#fff0d8', reach: 6, power: 1.35 },
  { at: [4.4, 4.4, 4.4], colour: '#fff0d8', reach: 6, power: 1.35 },
  { at: [-6.6, 3.6, 0.4], colour: '#ffe4c0', reach: 5, power: 0.8 },
  { at: [6.6, 3.6, 0.4], colour: '#ffe4c0', reach: 5, power: 0.8 },
  { at: [-6.6, 3.6, -3], colour: '#ffe4c0', reach: 4.6, power: 0.8 },
  { at: [6.6, 3.6, -3], colour: '#ffe4c0', reach: 4.6, power: 0.8 },
  { at: [0, 5.2, -0.6], colour: '#fff4e0', reach: 6, power: 0.9 },
  { at: [-3.2, 4.9, -5.2], colour: '#fff6e4', reach: 6, power: 1.3 },
  { at: [3.2, 4.9, -5.2], colour: '#fff6e4', reach: 6, power: 1.3 },
];
const lit = (part: Part, at: Point = [0, 0, 0]): Part => lightUp(part, LAMPS, '#aeb0b8', at);

// Cars ------------------------------------------------------------------------------------------

/** An open racing car that faces -Z, 3.4 m long, with its tyres on the ground. */
function racer({ body, trim, number }: Look, detail: Detail, driver = true): Part {
  const part = new Part();
  const form = blend(
    0.12,
    limb([0, 0.4, 0.2], [0, 0.3, -1.45], 0.27, 0.09),
    slab([0, 0.38, 0.35], [0.29, 0.2, 0.75], 0.12),
    mirrored(slab([0.46, 0.36, 0.3], [0.22, 0.16, 0.5], 0.1)),
    limb([0, 0.62, 0.55], [0, 0.45, 1.35], 0.2, 0.1),
  );
  part.add(
    'gloss',
    sculpt(form, [-0.8, 0.1, -1.7], [0.8, 0.95, 1.6], pick(detail, 0.07, 0.11, 0.22), (x, y, z) =>
      z < -1.15 || (Math.abs(x) < 0.07 && z < 0) || y < 0.21 ? trim : body,
    ),
  );
  part.box('matte', [1.15, 0.05, 2.0], { at: [0, 0.17, 0.3], colour: DARK });
  part.add('matte', soft([0.36, 0.08, 0.5], 0.03, detail), { at: [0, 0.6, -0.02], colour: DARK });
  for (const side of [-1, 1]) {
    for (const [z, radius, wide] of [
      [-0.98, 0.3, 0.25],
      [1.1, 0.35, 0.32],
    ] as const) {
      const wheel = new Part();
      tyre(wheel, [0, 0, 0], radius, wide, STEEL, detail);
      part.join(wheel, { at: [side * 0.74, radius, z], turn: [0, Math.PI / 2, 0] });
      if (detail < 2)
        for (const off of [-0.12, 0.12])
          bar(part, 'metal', [side * 0.16, 0.36, z + off], [side * 0.62, radius, z], 0.02, DARK, 2);
    }
    part.add('gloss', soft([0.05, 0.26, 0.34], 0.015, small(detail)), {
      at: [side * 0.72, 0.28, -1.56],
      colour: trim,
    });
    part.add('gloss', soft([0.05, 0.42, 0.42], 0.015, small(detail)), {
      at: [side * 0.55, 0.84, 1.5],
      colour: trim,
    });
    if (detail < 2)
      part.add('metal', new CylinderGeometry(0.05, 0.06, 0.5, 9), {
        at: [side * 0.2, 0.42, 1.45],
        turn: [Math.PI / 2, 0, 0],
        colour: '#c8ccd4',
      });
  }
  part.add('gloss', soft([1.42, 0.04, 0.32], 0.015, small(detail)), {
    at: [0, 0.2, -1.56],
    colour: body,
  });
  part.add('gloss', soft([1.08, 0.05, 0.36], 0.015, small(detail)), {
    at: [0, 0.98, 1.5],
    turn: [-0.12, 0, 0],
    colour: body,
  });
  part.box('metal', [0.08, 0.42, 0.14], { at: [0, 0.75, 1.42], colour: DARK });
  if (detail < 2)
    part.add('gloss', new CylinderGeometry(0.17, 0.17, 0.02, 18), {
      at: [0, 0.515, -0.62],
      turn: [-0.16, 0, 0],
      colour: WHITE,
    });
  if (driver) {
    part.add('gloss', new SphereGeometry(0.17, pick(detail, 18, 11, 6), pick(detail, 13, 8, 5)), {
      at: [0, 0.82, 0.12],
      colour: trim,
    });
    part.add('glass', new SphereGeometry(0.15, pick(detail, 14, 9, 5), pick(detail, 10, 7, 4)), {
      at: [0, 0.83, 0.075],
      size: [0.95, 0.5, 1],
      colour: '#1a2430',
    });
  }
  if (detail === 0)
    lettering(
      part,
      number,
      { at: [0.69, 0.4, 0.3], turn: Math.PI / 2, height: 0.17, colour: trim, material: 'gloss' },
      detail,
    );
  return part;
}

/** The back half of a small car, with a seat in it, on a column that comes out of the floor. */
function pod({ body, trim }: Look, detail: Detail): Part {
  const part = new Part();
  const seat = chair({ shell: DARK, pad: body, trim, bar: 'none', high: 0.86 }, detail);
  part.join(seat, { at: [0, 0.42, 0] });
  part.add('gloss', soft([1.06, 0.1, 1.15], 0.04, detail), { at: [0, 0.1, 0.28], colour: DARK });
  part.box('metal', [0.36, 0.26, 0.36], { at: [0, 0.22, 0.05], colour: '#4b505a' });
  const cell = pick(detail, 0.06, 0.1, 0.2);
  const sides = mirrored(
    blend(
      0.08,
      slab([0.43, 0.26, 0.3], [0.13, 0.15, 0.48], 0.09),
      slab([0.4, 0.38, 0.62], [0.12, 0.1, 0.2], 0.07),
    ),
  );
  part.add(
    'gloss',
    sculpt(
      blend(0.1, sides, limb([0, 0.75, 0.52], [0, 0.42, 1.05], 0.2, 0.12)),
      [-0.65, 0.04, -0.3],
      [0.65, 1.05, 1.3],
      cell,
      (_x, y) => (y < 0.17 ? trim : body),
    ),
  );
  for (const side of [-1, 1]) {
    const wheel = new Part();
    tyre(wheel, [0, 0, 0], 0.26, 0.17, STEEL, detail);
    part.join(wheel, { at: [side * 0.5, 0.26, 0.98], turn: [0, Math.PI / 2, 0] });
    part.box('gloss', [0.03, 0.3, 0.3], { at: [side * 0.47, 0.88, 1.12], colour: trim });
  }
  part.add('gloss', soft([0.94, 0.04, 0.26], 0.015, small(detail)), {
    at: [0, 0.98, 1.12],
    turn: [-0.12, 0, 0],
    colour: body,
  });
  part.box('metal', [0.06, 0.34, 0.1], { at: [0, 0.78, 1.08], colour: DARK });
  // The column, which stays under the floor until the show begins.
  part.add('metal', new CylinderGeometry(0.2, 0.2, 1.15, pick(detail, 18, 10, 6)), {
    at: [0, -0.55, 0.3],
    colour: '#c2c8d2',
  });
  part.add('gold', new CylinderGeometry(0.27, 0.32, 0.12, pick(detail, 18, 10, 6)), {
    at: [0, 0.01, 0.3],
    colour: YELLOW,
  });
  return lit(part, [0, 0.3, -0.3]);
}

/** The nose, the front wheels and the steering wheel, which come up when the rider sits down. */
function nose({ body, trim, number }: Look, detail: Detail): Part {
  const part = new Part();
  const form = blend(
    0.1,
    limb([0, 0.42, -0.62], [0, 0.26, -1.3], 0.24, 0.1),
    mirrored(slab([0.33, 0.32, -0.5], [0.09, 0.2, 0.26], 0.07)),
  );
  part.add(
    'gloss',
    sculpt(
      form,
      [-0.55, 0.05, -1.5],
      [0.55, 0.75, -0.18],
      pick(detail, 0.05, 0.085, 0.17),
      (x, y, z) => (z < -1.14 || (Math.abs(x) < 0.07 && y > 0.4) ? trim : body),
    ),
  );
  for (const side of [-1, 1]) {
    const wheel = new Part();
    tyre(wheel, [0, 0, 0], 0.22, 0.15, STEEL, detail);
    part.join(wheel, { at: [side * 0.49, 0.22, -0.98], turn: [0, Math.PI / 2, 0] });
    bar(part, 'metal', [side * 0.1, 0.3, -0.98], [side * 0.42, 0.22, -0.98], 0.022, DARK, detail);
  }
  part.add('gloss', soft([1.0, 0.035, 0.22], 0.012, small(detail)), {
    at: [0, 0.13, -1.36],
    colour: trim,
  });
  // The dashboard and the wheel, with lit buttons.
  part.add('matte', soft([0.5, 0.18, 0.1], 0.03, small(detail)), {
    at: [0, 0.64, -0.5],
    turn: [-0.4, 0, 0],
    colour: DARK,
  });
  part.add(
    'matte',
    new TorusGeometry(0.15, 0.024, pick(detail, 8, 5, 4), pick(detail, 26, 14, 8)),
    { at: [0, 0.72, -0.36], turn: [-0.4, 0, 0], colour: '#17191e' },
  );
  bar(part, 'metal', [0, 0.68, -0.48], [0, 0.72, -0.36], 0.025, STEEL, detail);
  if (detail < 2) {
    for (let spoke = 0; spoke < 3; spoke++)
      part.box('metal', [0.03, 0.14, 0.02], {
        at: [
          Math.sin((spoke / 3) * TURN) * 0.07,
          0.72 + Math.cos((spoke / 3) * TURN) * 0.065,
          -0.36 + Math.cos((spoke / 3) * TURN) * -0.03,
        ],
        turn: [-0.4, 0, -(spoke / 3) * TURN],
        colour: STEEL,
      });
    for (const [index, colour] of ['#ff5a4a', '#ffd23c', '#5fe07a', '#5fc8ff'].entries())
      part.add('glow', new SphereGeometry(0.018, 7, 5), {
        at: [-0.17 + index * 0.113, 0.71, -0.475],
        colour,
      });
    part.add('glow', soft([0.2, 0.09, 0.02], 0.008, 1), {
      at: [0, 0.66, -0.445],
      turn: [-0.4, 0, 0],
      colour: '#7af0ff',
    });
    part.add('gloss', new CylinderGeometry(0.12, 0.12, 0.02, 18), {
      at: [0, 0.6, -0.86],
      turn: [-0.24, 0, 0],
      colour: WHITE,
    });
  }
  if (detail === 0) {
    const badge = new Part();
    lettering(
      badge,
      number,
      { at: [0, 0, 0], height: 0.13, colour: DARK, material: 'gloss' },
      detail,
    );
    part.join(badge, { at: [0, 0.615, -0.86], turn: [-Math.PI / 2 + 0.24, 0, 0] });
  }
  return lit(part, [0, 0.3, -0.3]);
}

// The rolling track -----------------------------------------------------------------------------

/** The drum carries a whole track round, so that it comes over the top like the brow of a hill. */
const RADIUS = 2.6;
const SWING = 0.7;
const HALF = 5.6;
/** The track winds twice from side to side in one turn. An angle of 0 is at the top, to begin with. */
const roadAt = (angle: number): number => SWING * Math.sin(2 * angle);
const onDrum = (angle: number, x: number, out = 0): Point => [
  x,
  Math.cos(angle) * (RADIUS + out),
  -Math.sin(angle) * (RADIUS + out),
];

function drum(detail: Detail): Part {
  const part = new Part();
  const steps = pick(detail, 120, 60, 24);
  const strip = (
    left: (angle: number) => number,
    right: (angle: number) => number,
    out: number,
    across: number,
    colour: string | ((x: number, y: number, z: number) => string | Color),
    material: 'gloss' | 'matte' = 'matte',
  ) =>
    part.add(
      material,
      sheet(across, steps, (u, v) => {
        const angle = v * TURN;
        return onDrum(angle, left(angle) + (right(angle) - left(angle)) * u, out);
      }),
      { colour },
    );
  strip(
    () => -HALF,
    () => HALF,
    0,
    pick(detail, 14, 8, 3),
    (x, y, z) => {
      const angle = Math.atan2(-z, y);
      return Math.floor((angle / TURN) * 24 + 48) % 2
        ? '#62a84a'
        : Math.abs(x) > 4
          ? '#5a9a48'
          : '#74b856';
    },
  );
  strip(
    (a) => roadAt(a) - 0.72,
    (a) => roadAt(a) + 0.72,
    0.012,
    2,
    ROAD,
  );
  // Kerbs in red and white, and a broken line down the middle.
  const blocks = pick(detail, 72, 36, 0);
  for (let block = 0; block < blocks; block++) {
    const [from, to] = [(block / blocks) * TURN, ((block + 1) / blocks) * TURN];
    for (const side of [-1, 1])
      part.add(
        'gloss',
        sheet(1, 1, (u, v): Point => {
          const angle = from + (to - from) * v;
          return onDrum(angle, roadAt(angle) + side * 0.72 + (u - 0.5) * 0.15, 0.03);
        }),
        { colour: block % 2 ? RED : WHITE },
      );
    if (block % 3 === 0)
      part.add(
        'gloss',
        sheet(1, 1, (u, v): Point => {
          const angle = from + (to - from) * v;
          return onDrum(angle, roadAt(angle) + (u - 0.5) * 0.06, 0.02);
        }),
        { colour: WHITE },
      );
  }
  /** Puts something on the track or beside it, so that it stands up from the drum. */
  const put = (own: Part, angle: number, x: number, turn = 0) => {
    const upright = new Part();
    upright.join(own, { turn: [0, turn, 0] });
    part.join(upright, { at: onDrum(angle, x), turn: [-angle, 0, 0] });
  };
  // The line where the race begins, with squares across the road.
  if (detail < 2)
    for (let square = 0; square < 24; square++) {
      const [column, row] = [square % 12, Math.floor(square / 12)];
      part.add(
        'gloss',
        sheet(1, 1, (u, v): Point =>
          onDrum(0.12 + (row + v) * 0.035, roadAt(0.12) - 0.66 + (column + u) * 0.11, 0.024),
        ),
        { colour: (column + row) % 2 ? WHITE : DARK },
      );
    }
  // Two gates over the road.
  for (const [angle, colour, sign] of [
    [0.19, RED, true],
    [3.4, '#2468d8', false],
  ] as const) {
    const gate = new Part();
    for (const side of [-1, 1]) {
      gate.add('gloss', soft([0.12, 0.82, 0.12], 0.02, small(detail)), {
        at: [side * 0.98, 0.4, 0],
        colour: WHITE,
      });
      gate.add('gloss', soft([0.24, 0.12, 0.24], 0.03, small(detail)), {
        at: [side * 0.98, 0.05, 0],
        colour,
      });
    }
    gate.add('gloss', soft([2.16, 0.24, 0.14], 0.03, small(detail)), { at: [0, 0.82, 0], colour });
    if (sign) chequers(gate, [0, 0.82, 0.08], [2.0, 0.16], 0.08, 0, small(detail));
    else if (detail < 2)
      for (const x of [-0.6, 0, 0.6])
        gate.add('gold', cutout(star(5, 0.09, 0.04), 0.02, 2), {
          at: [x, 0.82, 0.075],
          colour: YELLOW,
        });
    put(gate, angle, roadAt(angle));
  }
  // Trees, stands full of people, tents, tyres and signs.
  const trees = pick(detail, 40, 26, 12);
  for (let tree = 0; tree < trees; tree++) {
    const angle = (tree / trees) * TURN + 0.1 * scattered(tree);
    const side = tree % 2 ? 1 : -1;
    const x = side * (2.35 + 2.7 * scattered(tree + 1, 0.618));
    const own = new Part();
    const size = 0.5 + 0.32 * scattered(tree, 0.37);
    own.add('wood', new CylinderGeometry(0.03, 0.045, 0.3, 5), {
      at: [0, 0.14, 0],
      colour: '#7a5230',
    });
    if (tree % 3)
      own.add('leaf', new SphereGeometry(0.24, pick(detail, 9, 7, 5), pick(detail, 7, 5, 3)), {
        at: [0, 0.46 * size + 0.14, 0],
        size: [size, size * 1.25, size],
        colour: tree % 4 ? '#3f8a3c' : '#6aa83c',
        vary: 0.15,
      });
    else
      for (const tier of [0, 1, 2])
        own.add('leaf', new ConeGeometry(0.22 - tier * 0.05, 0.3, pick(detail, 9, 7, 5)), {
          at: [0, 0.3 + tier * 0.17, 0],
          colour: '#2f7a48',
        });
    put(own, angle, x);
  }
  for (const [angle, side] of [
    [0.75, -1],
    [2.35, 1],
    [3.95, -1],
    [5.4, 1],
  ] as const) {
    const stand = new Part();
    for (let step = 0; step < 3; step++) {
      stand.box('matte', [0.16, 0.13 + step * 0.13, 1.1], {
        at: [step * 0.16, (0.13 + step * 0.13) / 2, 0],
        colour: '#c8ccd6',
      });
      if (detail === 2) continue;
      for (let head = 0; head < 8; head++) {
        const z = -0.47 + head * 0.134 + (step % 2) * 0.05;
        stand.add('matte', new SphereGeometry(0.045, 6, 5), {
          at: [step * 0.16, 0.24 + step * 0.13, z],
          colour: ['#8a5636', '#f0c8a0', '#c98a62'][(head + step) % 3] as string,
        });
        stand.add('matte', new CylinderGeometry(0.035, 0.05, 0.1, 6), {
          at: [step * 0.16, 0.17 + step * 0.13, z],
          colour: [RED, YELLOW, '#2468d8', WHITE, '#1fa05a'][(head * 3 + step) % 5] as string,
        });
      }
    }
    stand.add('gloss', soft([0.7, 0.04, 1.2], 0.015, 2), {
      at: [0.2, 0.72, 0],
      turn: [0, 0, 0.14],
      colour: side < 0 ? RED : '#2468d8',
    });
    for (const z of [-0.55, 0.55])
      stand.box('metal', [0.03, 0.7, 0.03], { at: [0.42, 0.36, z], colour: STEEL });
    put(stand, angle, roadAt(angle) + side * 1.28, side < 0 ? Math.PI : 0);
  }
  for (let stack = 0; stack < pick(detail, 26, 18, 8); stack++) {
    const angle = Math.PI / 4 + (Math.floor(stack / 7) * Math.PI) / 2 + ((stack % 7) - 3) * 0.07;
    const side = Math.sin(2 * angle) > 0 ? 1 : -1;
    const own = new Part();
    own.add('matte', new CylinderGeometry(0.085, 0.085, 0.17, 8), {
      at: [0, 0.08, 0],
      colour: stack % 2 ? RED : WHITE,
    });
    put(own, angle, roadAt(angle) + side * 0.95);
  }
  for (const [angle, x, colour] of [
    [1.5, 1.9, YELLOW],
    [3.0, -1.9, '#1fa05a'],
    [4.6, 1.9, RED],
    [6.0, -2.0, '#2468d8'],
  ] as const) {
    const tent = new Part();
    tent.box('cloth', [0.42, 0.24, 0.42], { at: [0, 0.12, 0], colour: WHITE });
    tent.add('cloth', new ConeGeometry(0.36, 0.24, 4), {
      at: [0, 0.36, 0],
      turn: [0, Math.PI / 4, 0],
      colour,
    });
    put(tent, angle, x);
  }
  for (const [index, angle] of [0.45, 1.25, 2.0, 2.8, 3.65, 4.3, 5.0, 5.8].entries()) {
    const own = new Part();
    own.box('gloss', [0.42, 0.2, 0.03], { at: [0, 0.3, 0], colour: index % 2 ? YELLOW : WHITE });
    for (const x of [-0.16, 0.16])
      own.box('metal', [0.02, 0.24, 0.02], { at: [x, 0.12, 0], colour: STEEL });
    if (detail < 2)
      for (const x of [-0.12, 0, 0.12])
        own.add(
          'gloss',
          cutout(
            polygon([
              [-0.05, -0.06],
              [0, -0.06],
              [0.05, 0],
              [0, 0.06],
              [-0.05, 0.06],
              [0, 0],
            ]),
            0.01,
            2,
            1,
          ),
          { at: [x, 0.3, 0.018], colour: index % 2 ? DARK : RED },
        );
    put(own, angle, roadAt(angle) + (Math.sin(2 * angle) > 0 ? 1.25 : -1.25));
  }
  return lit(part, [0, -1.25, -6.2]);
}

function inside(detail: Detail): Part {
  const part = new Part();
  hall(
    part,
    motion,
    {
      walls: '#3c4252',
      panel: '#4c5468',
      carpet: '#30343e',
      trim: YELLOW,
      ceiling: '#262a36',
      seat: RED,
    },
    detail,
    { isStepped: false },
  );
  const z = -3.05;
  // The sky over the track goes right across, and round at both ends.
  const [top, low] = [new Color('#3f86d8'), new Color('#e4f2fa')];
  const sky = (y: number) => low.clone().lerp(top, Math.max(0, Math.min(1, (y - 1.2) / 4.4)));
  part.add(
    'glow',
    sheet(
      pick(detail, 30, 16, 6),
      pick(detail, 8, 4, 2),
      (u, v): Point => {
        // A flat back with rounded corners.
        const along = (u - 0.5) * 2;
        const x = Math.sign(along) * Math.min(7.9, Math.abs(along) * 9.6);
        const bend = Math.max(0, Math.abs(along) * 9.6 - 6.4) / 3.2;
        return [
          Math.abs(along) * 9.6 > 6.4
            ? Math.sign(along) * (6.4 + 1.6 * Math.sin((bend * Math.PI) / 2))
            : x,
          5.95 - v * 5.8,
          -8.45 + 4.6 * (1 - Math.cos((bend * Math.PI) / 2)),
        ];
      },
      true,
    ),
    { colour: (_x, y) => sky(y).multiplyScalar(0.94) },
  );
  for (let cloud = 0; cloud < pick(detail, 9, 7, 4); cloud++) {
    const [x, y] = [-6 + scattered(cloud + 1, 0.618) * 12, 3.2 + scattered(cloud) * 2.1];
    for (let puff = 0; puff < 4; puff++)
      part.add('glow', new SphereGeometry(0.3, pick(detail, 12, 8, 5), pick(detail, 8, 6, 3)), {
        at: [x + (puff - 1.5) * 0.36, y + (puff % 2) * 0.13, -8.38],
        size: [1.2, 0.62 + 0.3 * (puff % 2), 0.1],
        colour: '#ffffff',
      });
  }
  // Hills, and a town with a stand in it, behind the brow of the track.
  const ridge = (depth: number, high: number, colour: string, start: number) => {
    const steps = pick(detail, 50, 26, 12);
    part.add(
      'matte',
      sheet(
        steps,
        1,
        (u, v): Point => {
          const x = (u - 0.5) * 14.6;
          return [
            x,
            (high + 0.35 * Math.sin(x * 0.8 + start) + 0.12 * Math.sin(x * 2.3 + start)) * (1 - v) +
              0.1 * v,
            depth,
          ];
        },
        true,
      ),
      { colour },
    );
  };
  ridge(-8.3, 2.3, '#7aa0b8', 0.5);
  ridge(-8.2, 1.85, '#5a9468', 2.2);
  ridge(-8.1, 1.5, '#4a8a44', 4.4);
  // The ground at both ends of the drum.
  for (const side of [-1, 1]) {
    part.add(
      'matte',
      sheet(
        3,
        pick(detail, 12, 7, 4),
        (u, v): Point => {
          const angle = -0.95 + v * 1.9;
          return [
            side * (HALF - 0.04 + u * 2.6),
            -1.25 + Math.cos(angle) * (RADIUS + 0.02) + u * 0.1,
            -6.2 + Math.sin(angle) * (RADIUS + 0.02),
          ];
        },
        side > 0,
      ),
      { colour: '#5a9a48' },
    );
    for (let each = 0; each < 5; each++)
      bush(
        part,
        [side * (6.2 + scattered(each) * 1.2), 1.0, -7.2 + each * 0.5],
        0.5,
        small(detail),
      );
  }
  // The wall in front of the track, and the gantry with the lamps.
  part.add('gloss', soft([15.9, 0.66, 0.2], 0.05, detail), { at: [0, 0.42, z], colour: WHITE });
  for (let block = 0; block < pick(detail, 26, 26, 0); block++)
    part.box('gloss', [0.61, 0.24, 0.04], {
      at: [(block - 12.5) * 0.61, 0.48, z + 0.1],
      colour: block % 2 ? RED : WHITE,
    });
  part.add('gloss', soft([15.95, 0.1, 0.28], 0.03, detail), { at: [0, 0.78, z], colour: DARK });
  const gantry = z - 0.75;
  for (const side of [-1, 1]) {
    const x = side * 4.3;
    for (const a of [-0.14, 0.14])
      for (const b of [-0.14, 0.14])
        bar(
          part,
          'metal',
          [x + a, 0.1, gantry + b],
          [x + a, 4.85, gantry + b],
          0.03,
          WHITE,
          detail,
        );
    if (detail < 2)
      for (let bay = 0; bay < 11; bay++) {
        const y = 0.2 + bay * 0.42;
        const flip = bay % 2 ? 1 : -1;
        bar(
          part,
          'metal',
          [x - flip * 0.14, y, gantry + 0.14],
          [x + flip * 0.14, y + 0.42, gantry + 0.14],
          0.017,
          STEEL,
          2,
        );
        bar(
          part,
          'metal',
          [x - side * 0.14, y, gantry - flip * 0.14],
          [x - side * 0.14, y + 0.42, gantry + flip * 0.14],
          0.017,
          STEEL,
          2,
        );
      }
  }
  part.add('gloss', soft([9.0, 0.4, 0.4], 0.05, detail), { at: [0, 4.95, gantry], colour: RED });
  chequers(part, [0, 4.95, gantry + 0.21], [8.6, 0.24], 0.12, 0, small(detail));
  // A box for the six lamps. They come out of it when it is their turn.
  part.add('gloss', soft([2.9, 0.86, 0.2], 0.06, detail), {
    at: [0, 4.25, gantry - 0.04],
    colour: DARK,
  });
  for (const x of [-0.9, 0, 0.9]) {
    part.add(
      'metal',
      new TorusGeometry(0.31, 0.045, pick(detail, 8, 5, 4), pick(detail, 28, 16, 9)),
      { at: [x, 4.25, gantry + 0.08], colour: STEEL },
    );
    part.add('gloss', new CylinderGeometry(0.29, 0.29, 0.03, pick(detail, 26, 15, 9)), {
      at: [x, 4.25, gantry + 0.06],
      turn: [Math.PI / 2, 0, 0],
      colour: '#3a2226',
    });
  }
  // Marks on the floor for each car, and arrows down the sides.
  for (const [index, row] of motion.rows.entries()) {
    const colour = [LOOKS.red, LOOKS.yellow, LOOKS.blue, LOOKS.green][
      (index + Math.floor(index / 4) * 2) % 4
    ]?.body as string;
    part.box('gloss', [1.16, 0.012, 2.7], { at: [row.x, 0.103, row.z - 0.1], colour });
    part.box('gloss', [1.06, 0.014, 2.6], { at: [row.x, 0.104, row.z - 0.1], colour: '#3a3f4a' });
    if (detail < 2) hazard(part, [row.x, 0.106, row.z - 0.26], [1.06, 0.012, 0.09], small(detail));
  }
  for (const side of [-1, 1])
    for (let arrow = 0; arrow < pick(detail, 5, 5, 0); arrow++) {
      const own = new Part();
      own.add(
        'gloss',
        cutout(
          polygon([
            [-0.4, -0.3],
            [0, 0.05],
            [0.4, -0.3],
            [0.4, 0],
            [0, 0.35],
            [-0.4, 0],
          ]),
          0.012,
          2,
          1,
        ),
        { turn: [-Math.PI / 2, 0, 0], colour: YELLOW },
      );
      part.join(own, {
        at: [side * HALL.aisle, 0.1, 1.4 - arrow * 0.85],
        turn: [0, side < 0 ? 0 : Math.PI, 0],
      });
    }
  // Racing posters and a real car's wheel in the foyer.
  for (const [x, colour, look] of [
    [-3, YELLOW, LOOKS.red],
    [3, '#7fc8f0', LOOKS.yellow],
  ] as const) {
    const bill = new Part();
    bill.add('gold', soft([2.0, 1.45, 0.06], 0.02, detail), { colour: WHITE });
    bill.box('matte', [1.86, 1.31, 0.07], { at: [0, 0, 0.005], colour });
    if (detail < 2) {
      bill.add('matte', cutout(star(18, 0.6, 0.42), 0.01, 2), {
        at: [0, 0.05, 0.042],
        colour: WHITE,
      });
      const car = new Part();
      car.join(racer(look, 1), { turn: [0, Math.PI / 2, 0] });
      bill.join(car, { at: [0, -0.18, 0.08], size: [0.42, 0.42, 0.06] });
    }
    part.join(bill, { at: [x, 2.55, 2.93] });
  }
  return lit(part);
}

// Outside -----------------------------------------------------------------------------------------

function outside(detail: Detail): Part {
  const part = new Part();
  hallOutside(
    part,
    {
      wall: WHITE,
      trim: DARK,
      paving: '#b4b6bc',
      cloth: '#c22a24',
      fence: [DARK, YELLOW],
    },
    detail,
  );
  pilasters(part, 6.4, DARK, detail);
  const { half, far, front } = HALL;
  part.box(
    'matte',
    [half * 2 + 0.3, 0.16, front - far + 0.3],
    { at: [0, 6.44, (front + far) / 2], colour: '#8a8e98' },
    pick(detail, 2, 4, 9),
  );
  // A band of red all round, with squares of black and white under it.
  for (const z of [FRONT + 0.01, far - 0.06])
    part.box('gloss', [half * 2 + 0.16, 1.75, 0.06], { at: [0, 5.43, z], colour: RED }, 2);
  for (const side of [-1, 1])
    part.box(
      'gloss',
      [0.06, 1.75, front - far + 0.16],
      { at: [side * (half + 0.06), 5.43, (front + far) / 2], colour: RED },
      2,
    );
  const y = 4.38;
  chequers(part, [0, y, far - 0.09], [16.9, 0.5], 0.25, Math.PI, small(detail));
  for (const side of [-1, 1])
    chequers(
      part,
      [side * (half + 0.14), y, (front + far) / 2],
      [14.2, 0.5],
      0.25,
      (side * Math.PI) / 2,
      small(detail),
    );
  chequers(part, [0, y, FRONT + 0.03], [16.9, 0.5], 0.25, 0, small(detail));
  roofTrack(part, detail);
  // The name, on a board with lamps.
  part.add('gold', soft([9.5, 1.5, 0.24], 0.08, detail), {
    at: [0, 5.55, FRONT + 0.16],
    colour: YELLOW,
  });
  part.add('gloss', soft([9.2, 1.22, 0.3], 0.08, detail), {
    at: [0, 5.55, FRONT + 0.18],
    colour: DARK,
  });
  lettering(
    part,
    'RACING SIM',
    { at: [0, 5.55, FRONT + 0.36], height: 0.8, colour: '#fff3c0', material: 'bulb' },
    detail,
  );
  for (const at of [4.86, 6.24])
    lights(
      part,
      [-4.75, at, FRONT + 0.3],
      [4.75, at, FRONT + 0.3],
      pick(detail, 24, 18, 6),
      0.06,
      small(detail),
    );
  canopy(part, { y: 3.55, wide: 6.6, deep: 1.5, colour: RED, trim: YELLOW }, small(detail));
  forecourt(part, detail);
  return part;
}

/** A banked bend on the roof, with a racing car that seems to come off the end of it. */
function roofTrack(part: Part, detail: Detail): void {
  const centre: Flat = [4.6, 3.4];
  const radius = 6.6;
  const [from, to] = [Math.PI * 0.98, Math.PI * 1.62];
  const steps = pick(detail, 40, 22, 9);
  // How high the bend is at its inner and its outer edge.
  const lift = (u: number) => 6.75 + 1.7 * Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.5);
  const at = (u: number, v: number, out = 0): Point => {
    const angle = from + (to - from) * u;
    const reach = radius + (v - 0.5) * 3.0;
    return [
      centre[0] + Math.cos(angle) * reach,
      lift(u) + v * v * 1.55 + out,
      centre[1] + Math.sin(angle) * reach,
    ];
  };
  for (const isUnder of [false, true])
    part.add(
      'matte',
      sheet(steps, pick(detail, 8, 4, 2), (u, v) => at(u, v, isUnder ? -0.16 : 0), !isUnder),
      { colour: isUnder ? '#6a6e78' : ROAD },
    );
  for (const v of [0, 1]) {
    for (const flip of [false, true])
      part.add(
        'matte',
        sheet(steps, 1, (u, down) => at(u, v, -0.16 * down), flip),
        { colour: '#6a6e78' },
      );
    const blocks = pick(detail, 34, 20, 0);
    for (let block = 0; block < blocks; block++)
      part.add(
        'gloss',
        sheet(
          1,
          1,
          (u, w) => at((block + u) / blocks, v ? 0.93 + 0.07 * w : 0.07 * w, 0.025),
          true,
        ),
        { colour: block % 2 ? RED : WHITE },
      );
  }
  for (let line = 0; line < pick(detail, 10, 7, 0); line++)
    part.add(
      'gloss',
      sheet(2, 1, (u, w) => at((line + 0.3 + u * 0.45) / 10, 0.48 + 0.04 * w, 0.02), true),
      { colour: WHITE },
    );
  // Trestles that hold it up.
  for (let post = 0; post < pick(detail, 9, 9, 5); post++) {
    const u = 0.03 + (post / (pick(detail, 9, 9, 5) - 1)) * 0.94;
    const feet = [0.1, 0.9].map((v) => at(u, v, -0.2));
    for (const [x, high, z] of feet)
      bar(part, 'metal', [x, 6.5, z], [x, high, z], 0.08, YELLOW, small(detail));
    const [a, b] = feet as [Point, Point];
    if (detail < 2) bar(part, 'metal', [a[0], 6.55, a[2]], b, 0.045, STEEL, 2);
  }
  // The car, three times as large as life, leans into the bend.
  const place = (u: number, size: number, look: Look, level: Detail) => {
    const [middle, ahead, inner, outer] = [
      at(u, 0.5, 0.05),
      at(u - 0.04, 0.5, 0.05),
      at(u, 0.3),
      at(u, 0.7),
    ];
    const heading = Math.atan2(-(ahead[0] - middle[0]), -(ahead[2] - middle[2]));
    const run = Math.hypot(outer[0] - inner[0], outer[2] - inner[2]);
    const bank = Math.atan2(outer[1] - inner[1], run);
    const climb = Math.atan2(
      ahead[1] - middle[1],
      Math.hypot(ahead[0] - middle[0], ahead[2] - middle[2]),
    );
    const leaning = new Part();
    // Its own right-hand side is on the outside of the bend, or on the inside of it.
    const right: Point = [Math.cos(heading), 0, -Math.sin(heading)];
    const isOut = right[0] * (outer[0] - inner[0]) + right[2] * (outer[2] - inner[2]) > 0;
    leaning.join(racer(look, level), { turn: [0, 0, isOut ? bank : -bank], size });
    const climbing = new Part();
    climbing.join(leaning, { turn: [climb, 0, 0] });
    part.join(climbing, { at: middle, turn: [0, heading, 0] });
  };
  place(0.2, 1.5, LOOKS.red, detail);
  place(0.66, 1.4, LOOKS.yellow, small(detail));
  // Flags on the corners of the roof.
  for (const [index, [x, z]] of (
    [
      [7.9, 4.9],
      [-7.9, 4.9],
      [7.9, -8.2],
      [-7.9, -8.2],
      [5.9, 4.9],
    ] as Flat[]
  ).entries())
    flag(part, [x, 6.5, z], 2.5, [RED, YELLOW, '#2468d8', RED, YELLOW][index] as string, detail);
  // A stand with a tyre as tall as two people, at the other end of the roof.
  const wheel = new Part();
  tyre(wheel, [0, 0, 0], 1.5, 0.8, YELLOW, detail);
  part.join(wheel, { at: [5.6, 8.0, -4.9], turn: [0, 0.5, 0] });
  part.add('gloss', soft([2.2, 0.3, 1.3], 0.08, detail), {
    at: [5.6, 6.64, -4.9],
    turn: [0, 0.5, 0],
    colour: RED,
  });
}

function forecourt(part: Part, detail: Detail): void {
  // Towers of tyres on both sides of the canopy.
  for (const side of [-1, 1]) {
    tyreStack(part, [side * 2.75, 0.08, 7.1], 5, 0.55, [DARK, RED], detail);
    tyreStack(part, [side * 7.75, 0.08, 7.6], 4, 0.5, [DARK, YELLOW], detail);
    tyreStack(part, [side * 7.75, 0.08, 6.4], 2, 0.5, [DARK, WHITE], detail);
    bush(part, [side * 2.2, 0.06, 8.3], 0.5, small(detail));
    bush(part, [side * 1.2, 0.06, 8.35], 0.42, small(detail));
  }
  // A winners' stand with a cup on it.
  for (const [x, high, colour] of [
    [-0.85, 0.42, '#c8ccd6'],
    [0, 0.66, YELLOW],
    [0.85, 0.3, '#c98a52'],
  ] as const) {
    part.add('gloss', soft([0.84, high, 0.8], 0.04, detail), {
      at: [x, 0.08 + high / 2, 6.35],
      colour: WHITE,
    });
    part.box('gloss', [0.6, high * 0.4, 0.03], { at: [x, 0.08 + high / 2, 6.76], colour });
  }
  part.join(cup(small(detail)), { at: [0, 0.74, 6.35], size: 0.85 });
}

/** A gold cup with two handles, 1 m tall. */
function cup(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gold',
    lathe(
      [
        [0.24, 0],
        [0.24, 0.1],
        [0.1, 0.16],
        [0.06, 0.3],
        [0.12, 0.38],
        [0.29, 0.55],
        [0.33, 0.95],
        [0.36, 1.0],
        [0.3, 0.98],
        [0, 0.6],
      ],
      pick(detail, 34, 18, 9),
    ),
    { colour: GOLD },
  );
  for (const side of [-1, 1])
    part.add('gold', new TorusGeometry(0.17, 0.032, 6, pick(detail, 20, 12, 7), Math.PI * 1.2), {
      at: [side * 0.34, 0.74, 0],
      turn: [0, 0, side > 0 ? -Math.PI * 0.6 : Math.PI * 0.4],
      colour: GOLD,
    });
  part.add('gloss', cutout(star(5, 0.13, 0.055), 0.03, detail), {
    at: [0, 0.78, 0.3],
    turn: [-0.08, 0, 0],
    colour: RED,
  });
  return part;
}

const lamp = (colour: string, detail: Detail): Part =>
  making((part) =>
    part.add('glow', new SphereGeometry(0.28, pick(detail, 24, 14, 8), pick(detail, 12, 8, 4)), {
      size: [1, 1, 0.35],
      colour,
    }),
  );
const rival = (look: Look, detail: Detail): Part => {
  const part = new Part();
  part.join(lit(racer(look, detail === 0 ? 1 : detail), [0, 1.5, -5.6]), { size: 0.34 });
  return part;
};

function build(detail: Detail): Parts {
  return {
    static: outside(detail),
    inside: inside(detail),
    ...Object.fromEntries(
      Object.entries(LOOKS).flatMap(([name, look]) => [
        [`inside-pod-${name}`, pod(look, detail)],
        [`inside-nose-${name}`, nose(look, detail)],
      ]),
    ),
    'inside-drum': drum(detail),
    'inside-rival-orange': rival({ body: '#ff8a1f', trim: DARK, number: 'A' }, detail),
    'inside-rival-purple': rival({ body: '#8a3fd0', trim: '#ffe07a', number: 'E' }, detail),
    'inside-rival-white': rival({ body: WHITE, trim: '#1f9ab8', number: 'K' }, detail),
    'inside-lamp-red': lamp('#ff3a2c', detail),
    'inside-lamp-green': lamp('#4af07a', detail),
    'inside-balloon': making((part) => {
      const stripes = 8;
      const sides = pick(detail, 32, 16, 8);
      part.add('gloss', new SphereGeometry(0.52, sides, pick(detail, 18, 10, 6)), {
        size: [1, 1.12, 0.6],
        colour: (x, _y, z) =>
          Math.floor((Math.atan2(x, z) / TURN + 1.0001) * stripes) % 2 ? RED : YELLOW,
      });
      part.box('wood', [0.2, 0.15, 0.14], { at: [0, -0.88, 0], colour: '#a8743c' });
      for (const x of [-0.09, 0.09])
        bar(part, 'metal', [x, -0.82, 0], [x * 2.4, -0.48, 0], 0.008, DARK, 2);
    }),
    'inside-trophy': making((part) => {
      part.join(lit(cup(detail), [0, 2.7, -4.4]), { size: 1.25 });
      bar(part, 'metal', [0, 0.9, 0], [0, 4, 0], 0.012, STEEL, 2);
    }),
    'inside-flag': making((part) => {
      bar(part, 'wood', [0, -0.3, 0], [0, 1.9, 0], 0.03, '#e8d8b0', detail);
      const [across, up] = detail === 2 ? [2, 1] : [7, 5];
      const wide = 1.05 / across;
      const high = 0.75 / up;
      for (let index = 0; index < across * up; index++) {
        const [column, row] = [index % across, Math.floor(index / across)];
        const at = (u: number, v: number): Point => [
          0.03 + u * wide,
          1.88 - v * high,
          0.07 * Math.sin(u * wide * 7),
        ];
        part.add(
          'cloth',
          sheet(1, 1, (u, v) => at(column + u, row + v)),
          { colour: detail === 2 ? '#8d8a84' : (column + row) % 2 ? WHITE : '#1b1c20' },
        );
      }
    }),
  };
}

export default { build, shading: 0.5 } satisfies ModelSource;
