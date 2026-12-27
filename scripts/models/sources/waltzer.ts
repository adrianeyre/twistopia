import { CylinderGeometry, SphereGeometry } from 'three';
import { PAINT, bar, finial, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import {
  TURN,
  around,
  booth,
  bulbLine,
  bulbRing,
  hoopAt,
  latheArc,
  panelledDrum,
  plot,
  put,
  ringBoards,
  round,
  shadedApart,
  stairs,
  star,
  wedge,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/** These match the Ride's definition: the turning floor, the boards on it, and the hills. */
const FLOOR = 0.55;
const BOARDS = { count: 10, radius: 4.3, height: 0.1, inner: 3.02, outer: 5.6 };
const HILLS = { count: 3, height: 0.62 };
const RIM = 5.95;
const EAVES = 4.7;
const POSTS = 12;

const PLUM = '#5b2272';
const MAGENTA = '#c9307f';
const AQUA = '#2aa6ae';
const CHROME = '#c9d2d8';

const hill = (angle: number) => HILLS.height * (0.5 - 0.5 * Math.cos(angle * HILLS.count));

/** Every post, arch and painted board that carries the lights round the edge. */
function lights(part: Part, detail: Detail): void {
  const radius = 6.5;
  around(POSTS, (start, index) => {
    const angle = start + TURN / POSTS / 2;
    const foot = round(angle, radius, 0);
    part.add('gloss', new CylinderGeometry(0.1, 0.12, EAVES, pick(detail, 14, 8, 5)), {
      at: [foot[0], EAVES / 2, foot[2]],
      colour: PAINT.cream,
    });
    if (detail < 2) {
      // A ribbon wound round each post.
      const ribbon = Array.from({ length: 22 }, (_, step): Point => {
        const [x, , z] = round((step / 21) * TURN * 3, 0.118, 0);
        return [foot[0] + x, 0.8 + (step / 21) * (EAVES - 1), foot[2] + z];
      });
      part.add('gloss', tube(ribbon, 0.028, 2), { colour: index % 2 ? MAGENTA : AQUA });
      part.add(
        'gold',
        lathe(
          [
            [0.24, 0],
            [0.22, 0.1],
            [0.15, 0.2],
            [0.13, 0.5],
          ],
          pick(detail, 16, 8, 5),
        ),
        { at: [foot[0], 0.08, foot[2]], colour: PAINT.gold },
      );
    }
    // The boards curve up to a point over every gap, with a star in the middle.
    const middle = start;
    const wide = 2 * radius * Math.sin(TURN / POSTS / 2);
    const [x, , z] = round(middle, radius * Math.cos(TURN / POSTS / 2), 0);
    const turn: Point = [0, middle, 0];
    const panel = (y: number, high: number, thick: number, colour: string, width: number) =>
      part.add('gloss', rounded([width, high, thick], 0.04, detail === 0 ? 1 : detail), {
        at: [x, EAVES + y, z],
        turn,
        colour,
      });
    panel(0.38, 0.8, 0.1, index % 2 ? PLUM : MAGENTA, wide + 0.04);
    if (detail === 2) return;
    panel(0.38, 0.54, 0.14, index % 2 ? MAGENTA : PLUM, wide - 0.7);
    panel(0.95, 0.42, 0.1, AQUA, 1.5);
    for (const y of [-0.02, 0.8]) panel(y, 0.07, 0.17, PAINT.gold, wide + 0.05);
    for (const side of [0, Math.PI]) {
      const [dx, , dz] = round(middle + side, 0.08, 0);
      part.add('gold', star(5, 0.34, 0.14, 0.05), {
        at: [x + dx, EAVES + 1.0, z + dz],
        turn: [0, middle + side, 0],
        colour: PAINT.gold,
      });
      for (const [across, size] of [
        [-0.75, 0.16],
        [0, 0.2],
        [0.75, 0.16],
      ] as const) {
        part.add('gloss', star(4, size, size * 0.36, 0.03), {
          at: [
            x + dx + Math.cos(middle) * across,
            EAVES + 0.38,
            z + dz - Math.sin(middle) * across,
          ],
          turn: [0, middle + side, 0],
          colour: PAINT.yellow,
        });
      }
    }
    const half = wide / 2;
    const [cos, sin] = [Math.cos(middle), Math.sin(middle)];
    for (const y of [-0.06, 0.86]) {
      const [ox, , oz] = round(middle, 0.09, 0);
      bulbLine(
        part,
        [x - cos * half + ox, EAVES + y, z + sin * half + oz],
        [x + cos * half + ox, EAVES + y, z - sin * half + oz],
        11,
        0.05,
        detail,
      );
    }
    finial(part, [foot[0], EAVES + 0.8, foot[2]], 0.2, detail);
  });
  // Rays of striped cloth shade the edge of the floor, and beams meet over the middle.
  const rays = 48;
  for (let index = 0; index < rays; index++) {
    part.add(
      'cloth',
      sheet(1, pick(detail, 5, 3, 1), (u, v) => {
        const angle = ((index + u) / rays) * TURN;
        return round(angle, 6.35 - v * 1.75, EAVES + 0.8 + Math.sin(v * Math.PI * 0.5) * 0.62);
      }),
      { colour: index % 2 ? PAINT.cream : index % 4 ? AQUA : MAGENTA },
    );
  }
  hoopAt(part, 'gold', 4.6, 0.055, EAVES + 1.42, PAINT.gold, detail);
  bulbRing(part, 4.55, EAVES + 1.34, 48, 0.05, detail);
  around(6, (angle) => {
    const beam: Point[] = [
      round(angle, 4.6, EAVES + 1.42),
      round(angle, 2.6, EAVES + 1.95),
      round(angle, 0.5, EAVES + 2.15),
    ];
    part.add('gloss', tube(beam, 0.07, detail), { colour: PAINT.cream });
    bulbLine(
      part,
      round(angle, 4.3, EAVES + 1.42),
      round(angle, 0.9, EAVES + 2.02),
      12,
      0.045,
      detail,
    );
  });
  part.add(
    'gloss',
    lathe(
      [
        [0, EAVES + 1.7],
        [0.5, EAVES + 1.85],
        [0.72, EAVES + 2.15],
        [0.5, EAVES + 2.4],
        [0, EAVES + 2.5],
      ],
      pick(detail, 28, 14, 8),
    ),
    { colour: MAGENTA },
  );
  finial(part, [0, EAVES + 2.42, 0], 0.22, detail);
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 5, depth: 5, doors: [-3, 3], paving: '#8e8a96', edge: '#d9d2c4', paths: 0.9 },
    detail,
  );
  // The fixed walkway round the edge, level with the floor that turns.
  part.add(
    'gloss',
    lathe(
      [
        [6.95, 0.05],
        [6.95, FLOOR - 0.02],
        [6.9, FLOOR],
      ],
      pick(detail, 72, 36, 16),
    ),
    { colour: PLUM },
  );
  ringBoards(part, { inner: RIM, outer: 6.95, top: FLOOR, colour: '#b98a58' }, detail);
  hoopAt(part, 'gold', 6.96, 0.04, FLOOR - 0.05, PAINT.gold, detail);
  bulbRing(part, 6.99, FLOOR - 0.2, 72, 0.035, detail);
  for (const x of [-3, 3]) {
    stairs(part, { x, front: 7.15, back: 6.1, top: FLOOR, width: 1.6 }, PAINT.oak, detail);
  }
  // The track that the boards roll over: two steel rails on dark timber hills.
  const track = pick(detail, 96, 48, 18);
  part.add(
    'matte',
    sheet(track, 1, (u, v) => round(u * TURN, 2.95 + v * 2.95, 0.2 + hill(u * TURN) * 0.9)),
    { colour: '#2b2630' },
  );
  part.add(
    'matte',
    sheet(track, 1, (u, v) => round(u * TURN, 2.95 + v * 2.95, 0.2 + hill(u * TURN) * 0.9), true),
    {
      colour: '#2b2630',
    },
  );
  if (detail < 2) {
    for (const radius of [3.5, 5.1]) {
      part.add(
        'metal',
        tube(
          Array.from({ length: 36 }, (_, index) =>
            round((index / 36) * TURN, radius, 0.3 + hill((index / 36) * TURN) * 0.95),
          ),
          0.05,
          1,
          true,
        ),
        { colour: PAINT.steel },
      );
    }
  }
  lights(part, detail);
  put(
    part,
    booth({ wall: MAGENTA, roof: AQUA, trim: PAINT.cream }, detail),
    [-6.4, 0.02, 6.1],
    0.7,
    0.78,
  );
  return part;
}

/** The middle of the floor. It is measured from the floor's own height. */
function deck(detail: Detail): Part {
  const part = new Part();
  ringBoards(part, { inner: 0.2, outer: 2.98, top: 0, colour: '#c79a63' }, detail);
  part.add('gold', new CylinderGeometry(3.0, 3.0, 0.1, pick(detail, 60, 30, 14), 1, true), {
    at: [0, -0.04, 0],
    colour: PAINT.gold,
  });
  panelledDrum(
    part,
    {
      radius: 1.3,
      bottom: 0.02,
      top: 1.15,
      panels: 10,
      colours: [PLUM, PAINT.cream],
      badge: (index) => ({
        material: 'gloss',
        shape: star(5, 0.24, 0.1, 0.04),
        colour: index % 2 ? MAGENTA : AQUA,
      }),
    },
    detail,
  );
  // A jukebox-like tower of glowing tubes.
  part.add('gloss', new CylinderGeometry(0.85, 1.15, 0.35, pick(detail, 32, 16, 8)), {
    at: [0, 1.32, 0],
    colour: MAGENTA,
  });
  around(pick(detail, 10, 10, 5), (angle, index) => {
    part.add(
      index % 2 ? 'bulb' : 'gloss',
      new CylinderGeometry(0.11, 0.11, 2.1, pick(detail, 12, 7, 4)),
      {
        at: round(angle, 0.72, 2.5),
        colour: index % 2 ? '#ffc7e4' : AQUA,
      },
    );
    if (detail < 2) {
      part.add('gloss', new SphereGeometry(0.115, 10, 6), {
        at: round(angle, 0.72, 3.55),
        colour: index % 2 ? '#ffc7e4' : AQUA,
      });
    }
  });
  part.add('gloss', new CylinderGeometry(0.62, 0.62, 2.1, pick(detail, 24, 12, 6)), {
    at: [0, 2.5, 0],
    colour: PLUM,
  });
  for (const y of [1.55, 2.5, 3.45]) hoopAt(part, 'gold', 0.8, 0.05, y, PAINT.gold, detail);
  part.add(
    'gloss',
    lathe(
      [
        [0.9, 3.55],
        [0.95, 3.7],
        [0.6, 3.95],
        [0.3, 4.0],
        [0, 4.0],
      ],
      pick(detail, 32, 16, 8),
    ),
    { colour: MAGENTA },
  );
  bulbRing(part, 0.96, 3.64, 20, 0.05, detail);
  // A mirror ball on the top.
  part.add('glass', new SphereGeometry(0.42, pick(detail, 20, 12, 7), pick(detail, 14, 8, 5)), {
    at: [0, 4.4, 0],
    colour: '#e9f2f6',
  });
  // The rail that the ride's crew hold on to.
  if (detail < 2) {
    around(10, (angle) => {
      const at = round(angle, 2.2, 0);
      if (Math.round(angle * 10) % 3 === 0) return;
      bar(part, 'metal', at, [at[0], 0.9, at[2]], 0.028, CHROME, detail);
    });
    hoopAt(part, 'metal', 2.2, 0.032, 0.9, CHROME, detail);
  }
  return part;
}

/** One hinged board, painted with chevrons, with the round plate that a car spins on. */
function board(detail: Detail): Part {
  const part = new Part();
  const { inner, outer, radius: middle, count } = BOARDS;
  const half = Math.PI / count;
  part.add('gloss', wedge({ inner, outer, half: half - 0.004, middle }, 0.09, detail), {
    colour: PLUM,
  });
  // Skirts hide the wheels underneath.
  part.add(
    'gloss',
    sheet(pick(detail, 8, 4, 1), 1, (u, v) => {
      const angle = (u * 2 - 1) * half;
      const out = outer + 0.02;
      return [Math.sin(angle) * out, 0.004 - v * 0.44, middle - Math.cos(angle) * out];
    }),
    { colour: MAGENTA },
  );
  if (detail === 2) return part;
  for (const [from, to, colour] of [
    [inner + 0.03, inner + 0.13, PAINT.gold],
    [outer - 0.13, outer - 0.03, PAINT.gold],
  ] as const) {
    part.add('gold', wedge({ inner: from, outer: to, half: half - 0.02, middle }, 0.02, detail), {
      at: [0, 0.014, 0],
      colour,
    });
  }
  for (const side of [-1, 1]) {
    for (const [out, size] of [
      [inner + 0.42, 0.13],
      [outer - 0.36, 0.2],
    ] as const) {
      const angle = side * half * 0.72;
      part.add('gloss', star(4, size, size * 0.4, 0.02), {
        at: [Math.sin(angle) * out, 0, middle - Math.cos(angle) * out],
        turn: [-Math.PI / 2, 0, 0],
        colour: AQUA,
      });
    }
  }
  part.add('metal', new CylinderGeometry(1.14, 1.14, 0.05, pick(detail, 40, 20, 10)), {
    at: [0, 0.02, 0],
    colour: CHROME,
  });
  part.add('gloss', new CylinderGeometry(1.0, 1.0, 0.06, pick(detail, 40, 20, 10)), {
    at: [0, 0.022, 0],
    colour: PAINT.cream,
  });
  return part;
}

interface Tub {
  readonly shell: string;
  readonly flash: string;
  readonly pad: string;
}

/** A round car with a tall padded back. It opens towards -Z. */
function car({ shell, flash, pad }: Tub, detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 36, 18, 9);
  const back = 2.05;
  const arc = (points: readonly (readonly [number, number])[], half: number) =>
    latheArc(points, sides, half);
  part.add('gloss', new CylinderGeometry(1.05, 0.95, 0.12, sides), {
    at: [0, 0.1, 0],
    colour: PAINT.iron,
  });
  part.add(
    'gloss',
    arc(
      [
        [0.98, 0.1],
        [1.09, 0.3],
        [1.14, 0.62],
        [1.13, 1.0],
        [1.06, 1.36],
        [0.98, 1.44],
        [0.92, 1.38],
        [0.96, 0.9],
        [0.94, 0.5],
        [0.9, 0.16],
      ],
      back,
    ),
    { colour: shell },
  );
  // The bench runs all the way round the back.
  part.add(
    'cloth',
    arc(
      [
        [0.36, 0.2],
        [0.34, 0.42],
        [0.42, 0.5],
        [0.86, 0.47],
        [0.95, 0.46],
      ],
      back - 0.1,
    ),
    { colour: pad },
  );
  if (detail === 2) return part;
  // Buttoned pads up the back.
  const pads = 7;
  for (let index = 0; index < pads; index++) {
    const angle = ((index - (pads - 1) / 2) / pads) * back * 1.86;
    part.add('cloth', rounded([0.46, 0.76, 0.12], 0.05, detail === 0 ? 1 : 2), {
      at: round(angle, 0.88, 0.92),
      turn: [0, angle, 0],
      colour: index % 2 ? PAINT.cream : pad,
    });
  }
  const lip = Array.from({ length: 17 }, (_, index) => round(((index - 8) / 8) * back, 1.02, 1.43));
  part.add('metal', tube(lip, 0.05, 1), { colour: CHROME });
  for (const side of [-1, 1]) {
    // A chrome fin beside the way in.
    part.add(
      'metal',
      tube(
        [
          round(side * back, 1.02, 1.43),
          round(side * (back + 0.06), 1.12, 0.9),
          round(side * (back + 0.02), 1.06, 0.2),
        ],
        0.045,
        detail,
      ),
      { colour: CHROME },
    );
  }
  // A bolt of lightning on the back, among stars.
  for (const [angle, size] of [
    [0, 0.34],
    [0.62, 0.2],
    [-0.62, 0.2],
    [1.15, 0.14],
    [-1.15, 0.14],
  ] as const) {
    part.add('gloss', star(size > 0.3 ? 5 : 4, size, size * 0.4, 0.05), {
      at: round(angle, 1.125, 0.8),
      turn: [0, angle, 0],
      colour: size > 0.3 ? flash : PAINT.cream,
    });
  }
  for (let index = 0; index < 13; index++) {
    const angle = ((index - 6) / 6) * back * 0.95;
    part.add('bulb', new SphereGeometry(0.035, 7, 5), {
      at: round(angle, 1.11, 0.3),
      colour: PAINT.bulb,
    });
  }
  // The lap bar swings across in front of everybody.
  part.add(
    'metal',
    tube(
      [
        round(back - 0.1, 0.93, 0.6),
        round(back + 0.25, 0.62, 0.76),
        [0, 0.78, -0.34],
        round(-back - 0.25, 0.62, 0.76),
        round(-back + 0.1, 0.93, 0.6),
      ],
      0.03,
      detail,
    ),
    { colour: CHROME },
  );
  return part;
}

const TUBS: readonly Tub[] = [
  { shell: PAINT.red, flash: PAINT.yellow, pad: '#7d1a1c' },
  { shell: AQUA, flash: PAINT.yellow, pad: '#17606a' },
  { shell: PAINT.yellow, flash: PAINT.red, pad: '#a5561b' },
  { shell: MAGENTA, flash: AQUA, pad: PLUM },
  { shell: PAINT.blue, flash: PAINT.pink, pad: PAINT.navy },
];

export default shadedApart((detail) => ({
  static: base(detail),
  deck: deck(detail),
  board: board(detail),
  ...Object.fromEntries(TUBS.map((tub, index) => [`car-${index}`, car(tub, detail)])),
})) satisfies ModelSource;
