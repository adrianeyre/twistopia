import {
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { cutout, polygon, soft } from '../kit/buildings.ts';
import { PAINT, bar, bulb, finial, flag, lathe, ring, sheet, tube } from '../kit/fairground.ts';
import { character } from '../kit/figures.ts';
import type { Costume } from '../kit/figures.ts';
import { bush, chequers, tyreStack } from '../kit/grounds.ts';
import { definitionFor } from '../kit/rooms.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts } from '../kit/part.ts';
import { lettering, lights, star } from '../kit/round.ts';
import { blend, sculpt, slab } from '../kit/sculpt.ts';
import {
  GOLDEN,
  TURN,
  bucketSeats,
  grounds,
  handrail,
  hazard,
  making,
  scattered,
  tyre,
} from '../kit/shows.ts';
import type { Flat, Point } from '../kit/shows.ts';

const { motion } = definitionFor('stunt-arena', 'show');

const RED = '#e2402c';
const BLUE = '#2350a8';
const YELLOW = '#ffc42e';
const WHITE = '#f7f4ec';
const STEEL = '#8e96a4';
const DARK = '#262a34';
const DIRT = '#c79a63';
const GOLD = PAINT.gold;
/** Bulbs are too small to need every side. */
const small = (detail: Detail): Detail => (detail === 0 ? 1 : detail);

/** The line that the cars drive along, and the middle of the steel globe. */
const LANE = -2.2;
const GLOBE: Point = [0, 3.3, -7];
const CAGE = 2.72;
/** Where the tyres of the motorbikes run. */
const TRACK = 2.6;
/** The stand: how far it reaches to each side, and its back wall. */
const STAND = { half: 5.15, back: 7.35 } as const;

function ground(part: Part, detail: Detail): void {
  grounds(
    part,
    {
      width: 10,
      depth: 8,
      doors: [-10.5, 10.5],
      paving: '#a9a6a0',
      edge: '#5c6070',
      fence: [BLUE, YELLOW],
    },
    detail,
  );
  // Raked earth, darker where the cars have worn it.
  const [wide, near, far] = [14.3, 1.15, -11.3];
  part.add(
    'matte',
    sheet(
      pick(detail, 58, 29, 10),
      pick(detail, 26, 13, 5),
      (u, v): Point => [(u - 0.5) * 2 * wide, 0.092, far + (near - far) * v],
      true,
    ),
    {
      colour: (x, _y, z) => {
        const worn =
          Math.exp(-((Math.abs(z - LANE) - 0.62) ** 2) * 9) * 0.3 +
          Math.exp(-((Math.abs(z + 7.5) - 0.8) ** 2) * 7) * (x < -3 ? 0.28 : 0);
        const grain =
          0.95 + 0.07 * Math.sin(x * 2.1 + z * 1.3) + 0.05 * Math.sin(x * 5.3 - z * 4.1);
        return new Color(DIRT).multiplyScalar(grain * (1 - worn));
      },
    },
  );
  // A low wall between the cars and the seats.
  part.add('gloss', soft([19, 0.62, 0.24], 0.05, detail), { at: [0, 0.4, 1.28], colour: WHITE });
  hazard(part, [0, 0.4, 1.42], [18.9, 0.34, 0.05], detail, 0, [RED, WHITE]);
  part.add('gloss', soft([19.1, 0.09, 0.34], 0.03, detail), { at: [0, 0.74, 1.28], colour: BLUE });
  for (const side of [-1, 1])
    for (let stack = 0; stack < 5; stack++)
      tyreStack(
        part,
        [side * (10.1 + stack * 0.78), 0.08, 1.25],
        3 - (stack % 2),
        0.37,
        [
          ['#2c2e34', RED],
          ['#2c2e34', WHITE],
        ][stack % 2] as string[],
        detail,
      );
  // Tyres along the sides and the back.
  for (let stack = 0; stack < pick(detail, 14, 14, 7); stack++) {
    const x = -13.7 + (stack / 13) * 27.4 * (detail === 2 ? 2 : 1);
    if (Math.abs(x) < 9.2) continue;
    tyreStack(part, [x, 0.08, -11.1], 2, 0.4, [stack % 2 ? '#2c2e34' : RED, '#2c2e34'], detail);
  }
}

/** Sheds at both ends of the lane, where the car waits out of sight. */
function sheds(part: Part, detail: Detail): void {
  for (const side of [-1, 1]) {
    const shed = new Part();
    // Built open towards +X, round the place where the car stands.
    const outline = (u: number, out: number): Flat => {
      // Up one side, over the round top, and down the other.
      const [half, wall] = [1.55 + out, 1.75];
      const long = wall * 2 + Math.PI * half * 0.62;
      const at = u * long;
      if (at < wall) return [half, at];
      if (at > long - wall) return [-half, long - at];
      const angle = ((at - wall) / (long - 2 * wall)) * Math.PI;
      return [Math.cos(angle) * half, wall + Math.sin(angle) * half * 0.62];
    };
    const stripes = 12;
    for (const [out, flip] of [
      [0.1, true],
      [0, false],
    ] as const)
      shed.add(
        'gloss',
        sheet(
          stripes,
          pick(detail, 26, 16, 10),
          (u, v): Point => {
            const [z, y] = outline(v, out);
            return [(u - 0.5) * 3.2, y, z];
          },
          !flip,
        ),
        {
          colour: out
            ? (x) => (Math.floor((x + 1.6) / 0.4 + 0.001) % 2 ? RED : '#c93322')
            : '#4a4e5c',
        },
      );
    shed.add(
      'gloss',
      tube(
        Array.from({ length: 13 }, (_, step): Point => {
          const [z, y] = outline(step / 12, 0.05);
          return [1.6, y, z];
        }),
        0.11,
        detail,
      ),
      { colour: YELLOW },
    );
    const back = polygon(Array.from({ length: 17 }, (_, step) => outline(step / 16, 0.06)));
    shed.add('gloss', cutout(back, 0.1, detail), {
      at: [-1.65, 0, 0],
      turn: [0, Math.PI / 2, 0],
      colour: '#3a3e4c',
    });
    shed.add('gold', cutout(star(5, 0.46, 0.2), 0.08, detail), {
      at: [1.62, 2.74, 0],
      turn: [0, Math.PI / 2, 0],
      colour: GOLD,
    });
    shed.add('gold', cutout(star(5, 0.55, 0.24), 0.08, detail), {
      at: [0, 1.35, 1.63],
      colour: YELLOW,
    });
    if (detail < 2)
      for (let lamp = 1; lamp < 12; lamp++) {
        const [z, y] = outline(lamp / 12, 0.05);
        bulb(shed, [1.72, y, z], 0.055, small(detail));
      }
    part.join(shed, { at: [side * 13, 0.08, LANE], turn: [0, side > 0 ? Math.PI : 0, 0] });
  }
}

/** Two ramps with a gap between them. Each one rises 1.42 m in 4 m. */
function ramps(part: Part, detail: Detail): void {
  for (const side of [-1, 1]) {
    const ramp = new Part();
    // Built rising towards +X from its own foot.
    ramp.add(
      'gloss',
      cutout(
        polygon([
          [0, 0],
          [4, 1.42],
          [4, 1.28],
          [0.35, 0],
        ]),
        2.3,
        detail,
        1,
      ),
      { at: [0, 0, -1.15], colour: BLUE },
    );
    const slope = Math.atan2(1.42, 4);
    const arrow = polygon([
      [0, -0.75],
      [0.5, 0],
      [0, 0.75],
      [-0.35, 0.75],
      [0.15, 0],
      [-0.35, -0.75],
    ]);
    for (let mark = 0; mark < 4; mark++) {
      const at = 0.7 + mark * 0.85;
      const own = new Part();
      own.add('gloss', cutout(arrow, 0.015, 2, 1), {
        turn: [-Math.PI / 2, 0, 0],
        colour: mark % 2 ? WHITE : YELLOW,
      });
      ramp.join(own, { at: [at, at * 0.355 + 0.004, 0], turn: [0, 0, slope] });
    }
    for (const edge of [-1, 1]) {
      const z = edge * 1.08;
      for (const [x, high] of [
        [1.4, 0.49],
        [2.7, 0.95],
        [3.88, 1.36],
      ] as const)
        bar(ramp, 'metal', [x, 0, z], [x, high, z], 0.05, YELLOW, detail);
      if (detail < 2) {
        bar(ramp, 'metal', [1.4, 0.05, z], [2.7, 0.92, z], 0.035, STEEL, detail);
        bar(ramp, 'metal', [2.7, 0.05, z], [3.88, 1.3, z], 0.035, STEEL, detail);
        bar(ramp, 'metal', [2.7, 0.9, z], [3.88, 0.05, z], 0.035, STEEL, detail);
      }
      const strip = new Part();
      hazard(strip, [0, 0, 0], [4.24, 0.15, 0.08], detail, 0, [YELLOW, DARK]);
      ramp.join(strip, { at: [2, 0.66, edge * 1.18], turn: [0, 0, slope] });
    }
    bar(ramp, 'metal', [3.88, 0.1, -1.08], [3.88, 1.25, 1.08], 0.035, STEEL, detail);
    part.join(ramp, { at: [side * 9, 0.09, LANE], turn: [0, side > 0 ? Math.PI : 0, 0] });
  }
}

/** The steel globe, on a round stage, with its door shut. */
function cage(part: Part, detail: Detail): void {
  const [x, y, z] = GLOBE;
  part.add('gloss', new CylinderGeometry(2.5, 2.7, 0.42, pick(detail, 48, 24, 12)), {
    at: [x, 0.3, z],
    colour: BLUE,
  });
  part.add('gold', new TorusGeometry(2.55, 0.06, 6, pick(detail, 60, 30, 14)), {
    at: [x, 0.5, z],
    turn: [Math.PI / 2, 0, 0],
    colour: GOLD,
  });
  if (detail < 2)
    for (let lamp = 0; lamp < 24; lamp++) {
      const angle = (lamp / 24) * TURN;
      bulb(
        part,
        [x + Math.sin(angle) * 2.66, 0.3, z + Math.cos(angle) * 2.66],
        0.07,
        small(detail),
      );
    }
  // A foot with four arms that hold it up.
  for (let arm = 0; arm < 6; arm++) {
    const angle = ((arm + 0.5) / 6) * TURN;
    const [s, c] = [Math.sin(angle), Math.cos(angle)];
    bar(
      part,
      'metal',
      [x + s * 2.2, 0.5, z + c * 2.2],
      [x + s * 1.72, y - 2.12, z + c * 1.72],
      0.09,
      YELLOW,
      detail,
    );
  }
  const sides = pick(detail, 4, 4, 3);
  const steps = pick(detail, 48, 28, 14);
  const hoops = pick(detail, 10, 8, 5);
  for (let hoop = 0; hoop < hoops; hoop++)
    part.add('metal', new TorusGeometry(CAGE, 0.03, sides, steps), {
      at: GLOBE,
      turn: [0, (hoop / hoops) * Math.PI, 0],
      colour: '#c4cad4',
    });
  const levels = pick(detail, 9, 7, 3);
  for (let level = 1; level <= levels; level++) {
    const tilt = (level / (levels + 1) - 0.5) * Math.PI;
    const middle = Math.abs(tilt) < 0.05;
    part.add(
      'metal',
      new TorusGeometry(Math.cos(tilt) * CAGE, middle ? 0.07 : 0.03, sides, steps),
      {
        at: [x, y + Math.sin(tilt) * CAGE, z],
        turn: [Math.PI / 2, 0, 0],
        colour: middle ? RED : '#c4cad4',
      },
    );
  }
  part.add('gold', new SphereGeometry(0.26, pick(detail, 16, 10, 6), pick(detail, 12, 7, 4)), {
    at: [x, y + CAGE + 0.12, z],
    colour: GOLD,
  });
  flag(part, [x, y + CAGE + 0.2, z], 1.5, RED, detail);
}

/** Painted scenery along the back, with flames and stars, under a lit arch. */
function scenery(part: Part, detail: Detail): void {
  const z = -11.0;
  const flames: Flat[] = [[-9.2, 0]];
  for (let point = 0; point <= 36; point++) {
    const x = -9.2 + (point / 36) * 18.4;
    flames.push([
      x,
      point % 2 ? 2.2 + 0.5 * Math.sin(point * 1.7) : 3.3 + 0.8 * Math.sin(point * 0.9 + 1),
    ]);
  }
  flames.push([9.2, 0]);
  part.add('gloss', cutout(polygon(flames), 0.14, detail, 1), {
    at: [0, 0.05, z - 0.1],
    colour: (_x, y) => (y > 2.6 ? '#ff8a1f' : RED),
  });
  part.add(
    'gloss',
    cutout(polygon(flames.map(([x, y]): Flat => [x * 0.985, y * 0.72])), 0.1, detail, 1),
    { at: [0, 0.05, z + 0.04], colour: YELLOW },
  );
  part.box('gloss', [18.4, 1.25, 0.12], { at: [0, 0.68, z + 0.2], colour: DARK }, 3);
  chequers(part, [0, 1.42, z + 0.2], [18.4, 0.5], 0.25, 0, detail === 0 ? 0 : 2);
  for (const x of [-7.9, -6.1, -4.3, 4.3, 6.1, 7.9])
    part.add('gold', cutout(star(5, 0.42, 0.18), 0.07, detail), {
      at: [x, 0.62, z + 0.26],
      colour: x % 2 ? GOLD : WHITE,
    });
  if (detail < 2)
    for (let post = -4; post <= 4; post++)
      bar(
        part,
        'wood',
        [post * 2.1, 0.05, z - 0.75],
        [post * 2.1, 2.2, z - 0.14],
        0.06,
        '#8a6238',
        2,
      );
}

/** Tiers of seats under a striped roof, with the name along the back for people outside. */
function stand(part: Part, detail: Detail): void {
  const { half, back } = STAND;
  const tiers = motion.rows;
  tiers.forEach((row, index) => {
    const from = row.z - 0.85;
    const to = (tiers[index + 1]?.z ?? back + 0.85) - 0.85;
    part.box(
      'matte',
      [half * 2, row.floor - 0.06, to - from],
      { at: [0, row.floor / 2 + 0.03, (from + to) / 2], colour: '#7c808e' },
      pick(detail, 1.7, 3.5, 12),
    );
    part.box('gloss', [half * 2 + 0.02, 0.09, 0.1], {
      at: [0, row.floor - 0.03, from],
      colour: YELLOW,
    });
    if (detail === 2) return;
    // Half a step in each aisle, and a painted riser under each row.
    const below = tiers[index - 1]?.floor ?? 0.08;
    for (const side of [-1, 1]) {
      part.box('matte', [1.2, (row.floor + below) / 2, 0.36], {
        at: [side * 4.3, (row.floor + below) / 4, from - 0.2],
        colour: '#9a9eab',
      });
      part.box('gloss', [1.2, 0.04, 0.06], {
        at: [side * 4.3, (row.floor + below) / 2, from - 0.36],
        colour: YELLOW,
      });
    }
    hazard(part, [0, row.floor - 0.27, from - 0.015], [7.2, 0.3, 0.05], detail, 0, [BLUE, WHITE]);
  });
  bucketSeats(
    part,
    motion,
    undefined,
    { shell: RED, pad: '#ff8a5c', trim: WHITE, bar: 'none', high: 0.72 },
    detail,
  );
  const top = tiers.at(-1)?.floor ?? 1.6;
  for (const side of [-1, 1]) {
    const x = side * (half + 0.06);
    // The closed side of the stand, and its rail.
    part.add(
      'gloss',
      cutout(
        polygon([
          [2.45, 0],
          [back, 0],
          [back, top + 0.05],
          [5.25, top + 0.05],
          [2.45, 0.62],
        ]),
        0.1,
        detail,
        1,
      ),
      {
        at: [x + (side > 0 ? -0.05 : 0.05), 0.05, 0],
        turn: [0, -Math.PI / 2, 0],
        colour: BLUE,
      },
    );
    handrail(
      part,
      [
        [x, 0.6, 2.55],
        [x, 1.1, 3.95],
        [x, top, 5.35],
        [x, top, back - 0.1],
      ],
      YELLOW,
      detail,
    );
    // Posts for the roof.
    bar(part, 'metal', [x, 0.05, 2.4], [x, 6.2, 2.4], 0.1, WHITE, detail);
    bar(part, 'metal', [x, 0.05, back], [x, 6.9, back], 0.1, WHITE, detail);
    bar(part, 'metal', [x, 6.12, 1.7], [x, 6.72, back + 0.5], 0.08, WHITE, detail);
    bar(part, 'metal', [x, 5.3, 2.4], [x, 6.3, 4.2], 0.05, WHITE, detail);
  }
  roofOver(part, detail);
  // The back wall.
  part.box(
    'gloss',
    [half * 2 + 0.3, 6.3, 0.22],
    { at: [0, 3.2, back + 0.05], colour: BLUE },
    pick(detail, 1.6, 3.2, 12),
  );
  const face = back + 0.17;
  part.add('gloss', soft([9.3, 1.55, 0.16], 0.07, detail), {
    at: [0, 5.0, face + 0.04],
    colour: RED,
  });
  for (const y of [4.2, 5.8]) {
    part.add('gold', soft([9.5, 0.12, 0.24], 0.04, detail), {
      at: [0, y, face + 0.05],
      colour: GOLD,
    });
    lights(
      part,
      [-4.8, y, face + 0.2],
      [4.8, y, face + 0.2],
      pick(detail, 26, 20, 8),
      0.065,
      small(detail),
    );
  }
  lettering(
    part,
    'STUNT ARENA',
    { at: [0, 5.0, face + 0.17], height: 0.86, colour: '#fff3c4', material: 'bulb' },
    detail,
  );
  chequers(part, [0, 3.86, face], [10.4, 0.44], 0.22, 0, detail);
  // Posters.
  [
    ['#ffb02c', RED],
    ['#7fd0f0', BLUE],
    ['#ffe07a', DARK],
  ].forEach(([paper, ink], index) => {
    const x = (index - 1) * 3.2;
    part.add('gold', soft([1.9, 2.5, 0.1], 0.04, detail), { at: [x, 2.05, face], colour: GOLD });
    part.box('gloss', [1.72, 2.32, 0.12], { at: [x, 2.05, face + 0.005], colour: paper as string });
    if (detail === 2) return;
    const front = face + 0.075;
    part.add('gloss', cutout(star(14, 0.78, 0.5), 0.02, detail), {
      at: [x, 2.2, front],
      colour: WHITE,
    });
    if (index === 0) {
      part.add('gloss', new TorusGeometry(0.42, 0.075, 6, 26), {
        at: [x, 2.2, front + 0.02],
        colour: ink as string,
      });
      for (let tongue = 0; tongue < 9; tongue++) {
        const angle = (tongue / 9) * TURN;
        part.add('gloss', new ConeGeometry(0.09, 0.26, 5), {
          at: [x + Math.sin(angle) * 0.56, 2.2 + Math.cos(angle) * 0.56, front + 0.02],
          turn: [0, 0, -angle],
          size: [1, 1, 0.3],
          colour: '#ff7a1f',
        });
      }
    } else if (index === 1) {
      for (let line = 0; line < 4; line++)
        part.add('gloss', new TorusGeometry(0.5, 0.025, 5, 28), {
          at: [x, 2.2, front + 0.02],
          size: [Math.cos((line / 4) * 1.5), 1, 0.3],
          colour: ink as string,
        });
      for (const up of [-0.28, 0, 0.28])
        part.box('gloss', [1.0 - Math.abs(up), 0.05, 0.02], {
          at: [x, 2.2 + up, front + 0.02],
          colour: ink as string,
        });
    } else {
      part.add(
        'gloss',
        cutout(
          polygon([
            [-0.5, -0.12],
            [0.5, -0.12],
            [0.46, 0.08],
            [0.2, 0.12],
            [0.06, 0.3],
            [-0.26, 0.3],
            [-0.4, 0.1],
            [-0.52, 0.06],
          ]),
          0.03,
          2,
        ),
        { at: [x, 2.2, front + 0.01], turn: [0, 0, 0.3], colour: ink as string },
      );
      for (const wheel of [-0.28, 0.28])
        part.add('gloss', new CylinderGeometry(0.12, 0.12, 0.05, 14), {
          at: [x + wheel + 0.05, 2.08 + wheel * 0.3, front + 0.03],
          turn: [Math.PI / 2, 0, 0],
          colour: RED,
        });
    }
    part.box('gloss', [1.4, 0.26, 0.02], { at: [x, 1.12, front], colour: ink as string });
  });
}

function roofOver(part: Part, detail: Detail): void {
  const half = STAND.half + 0.45;
  const [front, back] = [1.6, STAND.back + 0.75];
  const stripes = 14;
  const high = (z: number, u: number) =>
    6.12 +
    ((z - front) / (back - front)) * 0.72 +
    0.07 * Math.abs(Math.cos(u * stripes * Math.PI * 0.5));
  const across = stripes * pick(detail, 4, 2, 1);
  for (let stripe = 0; stripe < stripes; stripe++) {
    const [a, b] = [stripe / stripes, (stripe + 1) / stripes];
    const colour = stripe % 2 ? WHITE : RED;
    part.add(
      'cloth',
      sheet(across / stripes, pick(detail, 6, 3, 1), (u, v): Point => {
        const at = a + (b - a) * u;
        const z = front + (back - front) * v;
        return [(at - 0.5) * 2 * half, high(z, at), z];
      }),
      { colour },
    );
    // The hanging edge, cut in scallops.
    for (const z of [front, back])
      part.add(
        'cloth',
        sheet(pick(detail, 8, 4, 1), 1, (u, v): Point => {
          const at = a + (b - a) * u;
          return [(at - 0.5) * 2 * half, high(z, at) - v * (0.24 + 0.2 * Math.sin(u * Math.PI)), z];
        }),
        { colour },
      );
  }
  for (const z of [front + 0.12, back - 0.4])
    bar(
      part,
      'metal',
      [-half, high(z, 0) - 0.12, z],
      [half, high(z, 0) - 0.12, z],
      0.07,
      STEEL,
      detail,
    );
  if (detail < 2)
    lights(part, [-half, 5.98, front + 0.05], [half, 5.98, front + 0.05], 24, 0.06, small(detail));
}

/** A tall lattice tower with a small platform at the top, and a ladder up the front. */
function tower(part: Part, detail: Detail): void {
  const [x, z, top] = [10.6, -7.5, 8.1];
  const half = 0.85;
  part.add('gloss', soft([2.3, 0.3, 2.3], 0.06, detail), { at: [x, 0.2, z], colour: DARK });
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      bar(
        part,
        'metal',
        [x + a * half, 0.1, z + b * half],
        [x + a * half, top, z + b * half],
        0.075,
        RED,
        detail,
      );
  const bays = 5;
  for (let bay = 0; bay < (detail === 2 ? 0 : bays); bay++) {
    const [low, high] = [
      (bay / bays) * (top - 0.4) + 0.35,
      ((bay + 1) / bays) * (top - 0.4) + 0.35,
    ];
    const flip = bay % 2 ? 1 : -1;
    for (const side of [-1, 1]) {
      bar(
        part,
        'metal',
        [x + side * half, low, z - flip * half],
        [x + side * half, high, z + flip * half],
        0.04,
        WHITE,
        detail === 0 ? 1 : 2,
      );
      bar(
        part,
        'metal',
        [x + side * half, high, z - half],
        [x + side * half, high, z + half],
        0.045,
        RED,
        detail === 0 ? 1 : 2,
      );
      bar(
        part,
        'metal',
        [x - half, high, z + side * half],
        [x + half, high, z + side * half],
        0.045,
        RED,
        detail === 0 ? 1 : 2,
      );
      if (side < 0)
        bar(
          part,
          'metal',
          [x - flip * half, low, z + side * half],
          [x + flip * half, high, z + side * half],
          0.04,
          WHITE,
          detail === 0 ? 1 : 2,
        );
    }
  }
  part.add('gloss', soft([2.1, 0.16, 2.1], 0.04, detail), {
    at: [x, top - 0.08, z],
    colour: YELLOW,
  });
  hazard(part, [x, top - 0.08, z + 1.06], [2.1, 0.16, 0.04], detail);
  hazard(part, [x - 1.06, top - 0.08, z], [2.1, 0.16, 0.04], detail, Math.PI / 2);
  handrail(
    part,
    [
      [x - 0.95, top, z - 0.95],
      [x + 0.95, top, z - 0.95],
      [x + 0.95, top, z + 0.95],
      [x + 0.4, top, z + 0.95],
    ],
    WHITE,
    detail,
  );
  handrail(
    part,
    [
      [x - 0.95, top, z + 0.95],
      [x - 0.4, top, z + 0.95],
    ],
    WHITE,
    detail,
  );
  // The ladder.
  const front = z + half + 0.32;
  for (const side of [-1, 1])
    bar(
      part,
      'metal',
      [x + side * 0.28, 0.1, front],
      [x + side * 0.28, top + 0.9, front],
      0.035,
      STEEL,
      detail === 0 ? 1 : 2,
    );
  for (let rung = 0; rung < pick(detail, 26, 13, 0); rung++)
    bar(
      part,
      'metal',
      [x - 0.28, 0.35 + rung * (detail ? 0.6 : 0.3), front],
      [x + 0.28, 0.35 + rung * (detail ? 0.6 : 0.3), front],
      0.022,
      STEEL,
      2,
    );
  flag(part, [x + 0.95, top + 0.9, z - 0.95], 1.7, YELLOW, detail);
}

/** A mast with a bank of floodlights that lean towards the middle. */
function floodlight(part: Part, x: number, z: number, detail: Detail): void {
  const high = 9.6;
  part.add('gloss', soft([0.8, 0.5, 0.8], 0.08, detail), { at: [x, 0.3, z], colour: YELLOW });
  part.add('metal', new CylinderGeometry(0.1, 0.17, high, pick(detail, 12, 7, 4)), {
    at: [x, high / 2, z],
    colour: STEEL,
  });
  const bank = new Part();
  bank.add('metal', soft([2.0, 1.3, 0.14], 0.04, detail), { colour: DARK });
  for (let lamp = 0; lamp < 6; lamp++) {
    const at: Point = [((lamp % 3) - 1) * 0.62, lamp < 3 ? -0.31 : 0.31, 0.1];
    bank.add(
      'metal',
      lathe(
        [
          [0.16, -0.1],
          [0.27, 0.14],
          [0.24, 0.14],
        ],
        pick(detail, 16, 9, 5),
      ),
      { at, turn: [Math.PI / 2, 0, 0], colour: '#d4d8e0' },
    );
    bank.add('bulb', new CircleGeometry(0.24, pick(detail, 16, 9, 5)), {
      at: [at[0], at[1], at[2] + 0.12],
      colour: '#fff8e0',
    });
  }
  const yaw = Math.atan2(-x, -3.5 - z);
  part.join(bank, { at: [x, high + 0.3, z], turn: [0, yaw, 0] });
}

/** An old car standing on its nose, to show visitors what to expect. */
function forecourt(part: Part, detail: Detail): void {
  part.add('gloss', new CylinderGeometry(1.75, 1.9, 0.34, pick(detail, 40, 20, 10)), {
    at: [0, 0.22, 9.75],
    colour: DARK,
  });
  part.add('gold', ring(1.76, 0.05, detail), {
    at: [0, 0.4, 9.75],
    turn: [Math.PI / 2, 0, 0],
    colour: GOLD,
  });
  part.add(
    'matte',
    lathe(
      [
        [1.6, 0],
        [1.2, 0.2],
        [0.6, 0.34],
        [0, 0.4],
      ],
      pick(detail, 20, 12, 8),
    ),
    { at: [0, 0.36, 9.75], colour: DIRT },
  );
  const wreck = car({ body: '#3fa66a', stripe: WHITE, star: false }, detail === 0 ? 1 : 2);
  // It stands on its bonnet, and its roof looks towards the gate.
  const own = new Part();
  own.join(wreck, { turn: [0, 0, -1.32] });
  part.join(own, { at: [0.1, 1.95, 9.2], turn: [0, -Math.PI / 2 - 0.35, 0] });
  for (let lamp = 0; lamp < 14; lamp++) {
    const angle = (lamp / 14) * TURN;
    bulb(part, [Math.sin(angle) * 1.84, 0.26, 9.75 + Math.cos(angle) * 1.84], 0.06, small(detail));
  }
  for (const side of [-1, 1]) {
    for (const [x, z, size] of [
      [4.4, 10.7, 0.8],
      [5.9, 10.9, 0.65],
      [7.6, 10.7, 0.85],
    ] as const)
      bush(part, [side * x, 0.06, z], size, detail === 0 ? 1 : detail);
    tyreStack(part, [side * 3.2, 0.08, 10.8], 4, 0.4, [RED, WHITE], detail);
    tyreStack(part, [side * 6.4, 0.08, 9.6], 2, 0.4, [YELLOW, '#2c2e34'], detail);
  }
  if (detail === 2) return;
  // Rails that keep the line in order on its way to the stand.
  const rail = (points: Flat[]) =>
    handrail(
      part,
      points.map(([x, z]): Point => [x, 0.08, z]),
      YELLOW,
      detail === 0 ? 1 : detail,
      0.95,
    );
  rail([
    [-9.6, 10.6],
    [-9.6, 8.6],
    [-11.9, 8.6],
    [-11.9, 6.2],
    [-11.9, 4.4],
    [-11.9, 2.75],
    [-9, 2.75],
    [-6, 2.75],
  ]);
  rail([
    [-13.8, 9.9],
    [-13.8, 7.5],
    [-13.8, 5],
    [-13.8, 2.4],
  ]);
  rail([
    [6, 2.75],
    [7.8, 2.75],
    [9.6, 2.75],
    [9.6, 5.4],
    [9.6, 8],
    [9.6, 10.6],
  ]);
}

interface CarLook {
  readonly body: string;
  readonly stripe: string;
  readonly star: boolean;
}

/** A stunt car that faces +X, with its tyres on the ground at y = 0. */
function car({ body, stripe, star: hasStar }: CarLook, detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.075, 0.12, 0.26);
  const shape = blend(
    0.12,
    slab([0, 0.5, 0], [1.62, 0.2, 0.72], 0.14),
    slab([1.0, 0.62, 0], [0.55, 0.14, 0.64], 0.12),
    slab([-1.2, 0.66, 0], [0.4, 0.14, 0.64], 0.12),
  );
  part.add(
    'gloss',
    sculpt(shape, [-1.8, 0.2, -0.9], [1.8, 0.95, 0.9], cell, () => body),
  );
  // Bold stripes over the top.
  if (detail < 2) {
    for (const z of [-0.2, 0.2]) {
      part.add('gloss', soft([1.02, 0.03, 0.2], 0.01, detail), {
        at: [1.02, 0.765, z],
        colour: stripe,
      });
      part.add('gloss', soft([0.7, 0.03, 0.2], 0.01, detail), {
        at: [-1.2, 0.805, z],
        colour: stripe,
      });
    }
  }
  // The cabin: a frame with dark glass in it.
  const side: Flat[] = [
    [-0.98, 0.66],
    [0.62, 0.66],
    [0.2, 1.16],
    [-0.66, 1.16],
  ];
  part.add('glass', cutout(polygon(side.map(([x, y]): Flat => [x * 0.96, y])), 1.12, detail, 1), {
    at: [0, 0, -0.56],
    colour: '#22303c',
  });
  part.add('gloss', soft([0.96, 0.09, 1.2], 0.04, detail), { at: [-0.23, 1.18, 0], colour: body });
  if (detail < 2)
    for (const z of [-0.2, 0.2])
      part.add('gloss', soft([0.94, 0.02, 0.2], 0.008, detail), {
        at: [-0.23, 1.23, z],
        colour: stripe,
      });
  for (const z of [-0.585, 0.585]) {
    bar(part, 'gloss', [0.6, 0.68, z], [0.2, 1.17, z], 0.045, body, detail);
    bar(part, 'gloss', [-0.96, 0.68, z], [-0.66, 1.17, z], 0.05, body, detail);
    if (detail < 2) bar(part, 'gloss', [-0.2, 0.68, z], [-0.2, 1.17, z], 0.04, body, detail);
  }
  for (const [x, z] of [
    [1.02, 0.66],
    [1.02, -0.66],
    [-1.02, 0.66],
    [-1.02, -0.66],
  ] as const)
    tyre(part, [x, 0.33, z], 0.33, 0.25, '#d8dce4', detail);
  part.add('metal', soft([0.12, 0.16, 1.42], 0.04, detail), { at: [1.66, 0.42, 0], colour: STEEL });
  part.add('metal', soft([0.12, 0.16, 1.42], 0.04, detail), {
    at: [-1.64, 0.42, 0],
    colour: STEEL,
  });
  for (const z of [-0.48, 0.48]) {
    part.add('bulb', new SphereGeometry(0.1, pick(detail, 12, 8, 5), pick(detail, 9, 6, 4)), {
      at: [1.56, 0.62, z],
      size: [0.6, 1, 1.2],
      colour: '#fff6d4',
    });
    part.add('glow', soft([0.05, 0.1, 0.26], 0.02, detail), {
      at: [-1.6, 0.64, z],
      colour: '#ff4a3a',
    });
    if (detail < 2)
      bar(part, 'metal', [-1.5, 0.28, z * 0.8], [-1.85, 0.28, z * 0.8], 0.05, '#c8ccd4', detail);
  }
  if (hasStar && detail < 2)
    for (const face of [-1, 1]) {
      part.add('gloss', cutout(star(5, 0.24, 0.1), 0.03, detail), {
        at: [0.1, 0.5, face > 0 ? 0.72 : -0.75],
        colour: stripe,
      });
      part.add('gloss', soft([0.7, 0.05, 0.02], 0.005, detail), {
        at: [-0.5, 0.5, face * 0.73],
        colour: stripe,
      });
    }
  // A wing at the back.
  part.add('gloss', soft([0.34, 0.05, 1.4], 0.02, detail), {
    at: [-1.52, 1.08, 0],
    turn: [0, 0, 0.16],
    colour: stripe,
  });
  for (const z of [-0.5, 0.5])
    part.box('metal', [0.08, 0.3, 0.05], { at: [-1.48, 0.93, z], colour: DARK });
  return part;
}

/** A big truck on huge wheels. It faces +X. */
function truck(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.09, 0.15, 0.3);
  const purple = '#6a35b8';
  for (const [x, z] of [
    [1.15, 0.88],
    [1.15, -0.88],
    [-1.15, 0.88],
    [-1.15, -0.88],
  ] as const) {
    tyre(part, [x, 0.78, z], 0.78, 0.55, YELLOW, detail);
    // Deep treads round the tyre.
    for (let tread = 0; tread < pick(detail, 16, 0, 0); tread++) {
      const angle = (tread / 16) * TURN;
      part.box('matte', [0.12, 0.1, 0.56], {
        at: [x + Math.sin(angle) * 0.77, 0.78 + Math.cos(angle) * 0.77, z],
        turn: [0, 0, -angle],
        colour: '#1b1d21',
      });
    }
    bar(part, 'metal', [x * 0.8, 1.35, z * 0.55], [x, 0.78, z * 0.7], 0.06, YELLOW, detail);
  }
  for (const x of [-1.15, 1.15])
    bar(part, 'metal', [x, 0.78, -0.85], [x, 0.78, 0.85], 0.09, STEEL, detail);
  part.add('metal', soft([3.0, 0.16, 0.8], 0.05, detail), { at: [0, 1.36, 0], colour: DARK });
  const shape = blend(
    0.12,
    slab([0, 1.72, 0], [1.75, 0.24, 0.8], 0.14),
    slab([1.15, 1.9, 0], [0.55, 0.16, 0.72], 0.12),
  );
  part.add(
    'gloss',
    sculpt(shape, [-1.95, 1.35, -1], [1.95, 2.25, 1], cell, () => purple),
  );
  part.box('matte', [1.35, 0.06, 1.3], { at: [-1.0, 1.95, 0], colour: DARK });
  part.add('gloss', soft([1.5, 0.22, 0.12], 0.04, detail), {
    at: [-1.0, 2.04, 0.72],
    colour: purple,
  });
  part.add('gloss', soft([1.5, 0.22, 0.12], 0.04, detail), {
    at: [-1.0, 2.04, -0.72],
    colour: purple,
  });
  const cab: Flat[] = [
    [-0.32, 1.9],
    [0.82, 1.9],
    [0.5, 2.48],
    [-0.28, 2.48],
  ];
  part.add('glass', cutout(polygon(cab), 1.26, detail, 1), {
    at: [0, 0, -0.63],
    colour: '#22303c',
  });
  part.add('gloss', soft([0.95, 0.1, 1.36], 0.04, detail), { at: [0.11, 2.51, 0], colour: purple });
  for (const z of [-0.655, 0.655]) {
    bar(part, 'gloss', [0.8, 1.92, z], [0.5, 2.48, z], 0.05, purple, detail);
    bar(part, 'gloss', [-0.3, 1.92, z], [-0.27, 2.48, z], 0.06, purple, detail);
  }
  // A grin of teeth, eyes and horns on the front.
  part.add('metal', soft([0.14, 0.3, 1.5], 0.05, detail), { at: [1.76, 1.62, 0], colour: DARK });
  for (let tooth = 0; tooth < pick(detail, 7, 7, 0); tooth++)
    part.add('gloss', new ConeGeometry(0.09, 0.26, 4), {
      at: [1.86, 1.66, (tooth - 3) * 0.2],
      turn: [Math.PI, 0, 0],
      size: [0.5, 1, 1],
      colour: WHITE,
    });
  for (const z of [-0.5, 0.5]) {
    part.add('bulb', new SphereGeometry(0.15, pick(detail, 14, 9, 5), pick(detail, 10, 7, 4)), {
      at: [1.7, 1.94, z],
      size: [0.6, 1, 1.2],
      colour: '#fff2a8',
    });
    part.add(
      'gloss',
      lathe(
        [
          [0.1, 0],
          [0.085, 0.2],
          [0, 0.55],
        ],
        pick(detail, 12, 7, 5),
      ),
      { at: [0.3, 2.52, z], turn: [0, 0, -0.5], colour: WHITE },
    );
    // Flames down each side.
    if (detail < 2)
      part.add(
        'gloss',
        cutout(
          polygon([
            [1.5, 1.56],
            [1.5, 1.86],
            [0.7, 1.84],
            [0.9, 1.78],
            [0.0, 1.82],
            [0.4, 1.72],
            [-0.7, 1.72],
            [0.2, 1.62],
            [-0.3, 1.56],
          ]),
          0.03,
          2,
          1,
        ),
        { at: [0, 0, z > 0 ? 0.79 : -0.82], colour: '#ff9a2c' },
      );
    bar(part, 'metal', [-0.42, 1.95, z], [-0.5, 2.95, z], 0.07, '#d4d8e0', detail);
  }
  flag(part, [-1.65, 2.0, 0], 1.7, YELLOW, detail);
  return part;
}

/** A motorbike and its rider at the bottom of the globe, measured from its middle. It faces -Z. */
function bike(colour: string, suit: string, detail: Detail): Part {
  const one = new Part();
  // Built facing +X on the ground, and then turned.
  tyre(one, [0.52, 0.27, 0], 0.27, 0.11, GOLD, detail);
  tyre(one, [-0.52, 0.27, 0], 0.27, 0.13, GOLD, detail);
  const cell = pick(detail, 0.045, 0.08, 0.16);
  const tank = blend(
    0.08,
    slab([0.1, 0.62, 0], [0.26, 0.12, 0.13], 0.08),
    slab([-0.38, 0.66, 0], [0.32, 0.05, 0.1], 0.05),
    slab([0, 0.38, 0], [0.2, 0.16, 0.12], 0.06),
  );
  one.add(
    'gloss',
    sculpt(tank, [-0.9, 0.1, -0.3], [0.6, 0.9, 0.3], cell, (_x, y) =>
      y < 0.5 ? '#3a3d46' : colour,
    ),
  );
  for (const z of [-0.08, 0.08]) {
    bar(one, 'metal', [0.52, 0.27, z], [0.32, 0.82, z], 0.028, '#d4d8e0', detail);
    if (detail < 2) bar(one, 'metal', [-0.52, 0.27, z], [-0.05, 0.4, z], 0.025, '#d4d8e0', detail);
  }
  bar(one, 'metal', [0.3, 0.84, -0.28], [0.3, 0.84, 0.28], 0.025, DARK, detail);
  bar(one, 'metal', [-0.1, 0.3, 0.13], [-0.85, 0.36, 0.13], 0.045, '#d4d8e0', detail);
  one.add('bulb', new SphereGeometry(0.085, 10, 7), { at: [0.42, 0.74, 0], colour: '#fff6d4' });
  // The rider leans over the handlebars.
  const limbTube = (points: Point[], radius: number, paint: string) =>
    one.add('gloss', tube(points, radius, detail), { colour: paint });
  limbTube(
    [
      [-0.34, 0.8, 0],
      [-0.22, 1.05, 0],
      [-0.02, 1.26, 0],
    ],
    0.15,
    suit,
  );
  for (const z of [-1, 1]) {
    limbTube(
      [
        [-0.04, 1.24, z * 0.15],
        [0.1, 1.0, z * 0.27],
        [0.29, 0.88, z * 0.24],
      ],
      0.055,
      suit,
    );
    limbTube(
      [
        [-0.34, 0.76, z * 0.1],
        [0.04, 0.72, z * 0.2],
        [-0.08, 0.32, z * 0.18],
      ],
      0.075,
      suit,
    );
    one.add('gloss', new SphereGeometry(0.075, 8, 6), {
      at: [-0.05, 0.27, z * 0.18],
      size: [1.5, 0.8, 0.9],
      colour: DARK,
    });
  }
  one.add('gloss', new SphereGeometry(0.17, pick(detail, 18, 11, 6), pick(detail, 13, 8, 5)), {
    at: [0.08, 1.45, 0],
    colour,
  });
  one.add('glass', new SphereGeometry(0.15, pick(detail, 14, 9, 5), pick(detail, 10, 7, 4)), {
    at: [0.13, 1.45, 0],
    size: [1, 0.55, 0.95],
    colour: '#1a2430',
  });
  const part = new Part();
  part.join(one, { at: [0, -TRACK, 0], turn: [0, Math.PI / 2, 0], size: 0.95 });
  return part;
}

/** A tall lick of fire. The outside is red, and the middle is nearly white. */
function flameAt(
  part: Part,
  at: Point,
  high: number,
  wide: number,
  turn: Point,
  detail: Detail,
): void {
  const own = new Part();
  const sides = pick(detail, 8, 6, 4);
  own.add(
    'glow',
    lathe(
      [
        [0, 0],
        [wide, high * 0.22],
        [wide * 0.7, high * 0.55],
        [0, high],
      ],
      sides,
    ),
    { colour: '#ff5a1f' },
  );
  own.add(
    'glow',
    lathe(
      [
        [0, 0.02],
        [wide * 0.72, high * 0.2],
        [wide * 0.4, high * 0.46],
        [0, high * 0.78],
      ],
      sides,
    ),
    { at: [wide * 0.36, 0, wide * 0.36], colour: '#ffb42c' },
  );
  if (detail === 0)
    own.add(
      'glow',
      lathe(
        [
          [0, 0.02],
          [wide * 0.4, high * 0.18],
          [0, high * 0.55],
        ],
        sides,
      ),
      { at: [wide * 0.62, 0, wide * 0.62], colour: '#fff0a8' },
    );
  part.join(own, { at, turn });
}

const HERO: Costume = {
  skin: '#c98a62',
  coat: '#2f6fd8',
  trim: YELLOW,
  legs: '#2f6fd8',
  boots: WHITE,
  hair: '#3a2418',
};
const STARTER: Costume = {
  skin: '#8a5a3c',
  coat: RED,
  trim: GOLD,
  legs: WHITE,
  boots: '#1e1c22',
  hair: '#1c1512',
  skirt: false,
};

function build(detail: Detail): Parts {
  return {
    static: making((part) => {
      ground(part, detail);
      sheds(part, detail);
      ramps(part, detail);
      cage(part, detail);
      scenery(part, detail);
      stand(part, detail);
      tower(part, detail);
      for (const [x, z] of [
        [-13.9, -10.2],
        [13.9, -10.2],
        [-13.9, 0.2],
        [13.9, 0.2],
      ] as const)
        floodlight(part, x, z, detail);
      forecourt(part, detail);
      // The step that the starter stands on.
      part.add('gloss', new CylinderGeometry(0.6, 0.72, 0.5, pick(detail, 28, 16, 9)), {
        at: [0, 0.34, 0.35],
        colour: RED,
      });
      part.add('gold', ring(0.61, 0.04, detail), {
        at: [0, 0.58, 0.35],
        turn: [Math.PI / 2, 0, 0],
        colour: GOLD,
      });
      for (const x of [-7.4, 7.4])
        part.add(
          'metal',
          lathe(
            [
              [0.4, 0],
              [0.4, 0.16],
              [0.28, 0.2],
            ],
            pick(detail, 20, 12, 7),
          ),
          { at: [x, 0.08, 0.3], colour: DARK },
        );
    }),
    'stunt-car': car({ body: RED, stripe: WHITE, star: true }, detail),
    truck: truck(detail),
    'bike-gold': bike(YELLOW, '#c23a2c', detail),
    'bike-blue': bike('#3f8fe8', '#2c3f8c', detail),
    'fire-hoop': making((part) => {
      const middle = 3.55;
      part.add(
        'metal',
        new TorusGeometry(1.75, 0.075, pick(detail, 8, 6, 4), pick(detail, 48, 26, 14)),
        { at: [0, middle, 0], turn: [0, Math.PI / 2, 0], colour: '#3c4250' },
      );
      for (const z of [-1, 1]) {
        bar(part, 'metal', [0, -0.1, z * 1.95], [0, middle, z * 1.82], 0.085, YELLOW, detail);
        bar(part, 'metal', [-0.8, 0, z * 1.95], [0, 1.6, z * 1.9], 0.05, STEEL, detail);
        bar(part, 'metal', [0.8, 0, z * 1.95], [0, 1.6, z * 1.9], 0.05, STEEL, detail);
        finial(part, [0, middle, z * 1.82], 0.2, detail);
      }
    }),
    flames: making((part) => {
      const count = pick(detail, 30, 18, 10);
      for (let index = 0; index < count; index++) {
        const angle = (index / count) * TURN;
        const high = 0.42 + 0.3 * scattered(index + 1);
        flameAt(
          part,
          [0, Math.cos(angle) * 1.75, Math.sin(angle) * 1.75],
          high,
          0.13,
          [angle, 0, 0],
          detail,
        );
      }
    }),
    jet: making((part) => {
      flameAt(part, [0, 0.05, 0], 2.3, 0.3, [0, 0, 0], detail);
      for (let index = 0; index < pick(detail, 6, 4, 3); index++) {
        const angle = index * GOLDEN;
        flameAt(
          part,
          [Math.sin(angle) * 0.14, 0.05, Math.cos(angle) * 0.14],
          1.1 + 0.8 * scattered(index + 1),
          0.17,
          [Math.cos(angle) * 0.14, 0, -Math.sin(angle) * 0.14],
          detail,
        );
      }
    }),
    crate: making((part) => {
      part.add('wood', soft([0.92, 0.92, 0.92], 0.02, detail === 0 ? 1 : 2), { colour: '#c08a4c' });
      if (detail === 2) return;
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          part.box('wood', [1, 0.13, 0.13], { at: [0, a * 0.44, b * 0.44], colour: '#9a6a34' });
          part.box('wood', [0.13, 0.75, 0.13], { at: [a * 0.44, 0, b * 0.44], colour: '#9a6a34' });
          part.box('wood', [0.13, 0.13, 0.75], { at: [a * 0.44, b * 0.44, 0], colour: '#9a6a34' });
        }
      for (const [turn, at] of [
        [
          [0, 0, 0.785],
          [0, 0, 0.45],
        ],
        [
          [0, 0, -0.785],
          [0, 0, -0.45],
        ],
        [
          [0.785, 0, 0],
          [0.45, 0, 0],
        ],
        [
          [-0.785, 0, 0],
          [-0.45, 0, 0],
        ],
      ] as [Point, Point][])
        part.box('wood', at[2] ? [1.05, 0.12, 0.07] : [0.07, 0.12, 1.05], {
          at,
          turn,
          colour: '#a87640',
        });
    }),
    diver: making((part) => {
      character(
        part,
        HERO,
        [
          [-0.42, 1.92, 0.05],
          [0.42, 1.92, 0.05],
        ],
        detail,
      );
      part.add('gloss', new SphereGeometry(0.17, pick(detail, 18, 11, 6), pick(detail, 13, 8, 5)), {
        at: [0, 1.65, -0.01],
        colour: YELLOW,
      });
      part.add('glass', new SphereGeometry(0.14, 14, 9), {
        at: [0, 1.63, 0.06],
        size: [1, 0.6, 1],
        colour: '#1a2430',
      });
    }),
    'air-bag': making((part) => {
      part.add('cloth', soft([3.0, 1.35, 3.0], 0.3, detail), { at: [0, 0.68, 0], colour: BLUE });
      for (const y of [0.42, 0.95])
        part.add('cloth', soft([3.06, 0.14, 3.06], 0.06, detail), { at: [0, y, 0], colour: WHITE });
      part.add('cloth', new CylinderGeometry(1.1, 1.1, 0.03, pick(detail, 36, 20, 10)), {
        at: [0, 1.36, 0],
        colour: WHITE,
      });
      part.add('cloth', new CylinderGeometry(0.75, 0.75, 0.05, pick(detail, 30, 18, 10)), {
        at: [0, 1.36, 0],
        colour: RED,
      });
      part.add('cloth', new CylinderGeometry(0.36, 0.36, 0.07, pick(detail, 24, 14, 8)), {
        at: [0, 1.36, 0],
        colour: YELLOW,
      });
    }),
    starter: making((part) => {
      character(
        part,
        STARTER,
        [
          [-0.42, 1.62, 0.2],
          [0.38, 1.02, 0.12],
        ],
        detail,
      );
      // A top hat and tails.
      part.add(
        'cloth',
        lathe(
          [
            [0.24, 0],
            [0.24, 0.02],
            [0.15, 0.04],
            [0.14, 0.2],
            [0.165, 0.32],
            [0, 0.32],
          ],
          pick(detail, 22, 12, 7),
        ),
        { at: [0, 1.72, -0.01], colour: '#1e1c22' },
      );
      part.add('gold', new CylinderGeometry(0.15, 0.15, 0.05, pick(detail, 22, 12, 7)), {
        at: [0, 1.79, -0.01],
        colour: GOLD,
      });
    }),
    'starter-flag': making((part) => {
      bar(part, 'wood', [0, -0.2, 0], [0, 1.05, 0], 0.022, '#e8d8b0', detail);
      const [across, up] = [6, 4];
      for (const isDark of [true, false])
        for (let index = 0; index < across * up; index++) {
          const [column, row] = [index % across, Math.floor(index / across)];
          if (((column + row) % 2 === 0) !== isDark) continue;
          const place = (u: number, v: number): Point => [
            -0.02 - u * 0.14,
            1.03 - v * 0.14,
            0.05 * Math.sin(u * 1.1),
          ];
          part.add(
            'cloth',
            sheet(detail === 0 ? 2 : 1, 1, (u, v) => place(column + u, row + v)),
            { colour: isDark ? '#1b1c20' : WHITE },
          );
        }
    }),
  };
}

export default { build, shading: 0.5 } satisfies ModelSource;
