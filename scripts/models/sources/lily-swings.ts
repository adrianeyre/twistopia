import { CylinderGeometry, SphereGeometry } from 'three';
import {
  PAINT,
  bar,
  lathe,
  planks,
  rounded,
  sheet,
  steps,
  tube,
  archway,
  fenceRound,
} from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { around, blob, bucket, chains, cycle, polar } from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import { halo, level, lights, nameBoard } from '../kit/swings.ts';

/** These follow the Ride's definition. */
const CHAIN = 3.45;
const PINS = 4.5;
const CHAIRS = 8;
const FLOOR = 0.35;
const TURN = Math.PI * 2;
const WATER = 0.16;

const POND = {
  pad: '#4f9a4c',
  light: '#8cc46a',
  dark: '#2f6e3c',
  rim: '#b5524e',
  pink: '#ec8fb8',
  blush: '#f8cfdf',
  deep: '#cf5a90',
  white: '#fdf6ee',
  gold: '#f4c13b',
  water: '#4fa9ac',
  frog: '#6cc046',
} as const;

/** A round leaf with a slit in it. It lies at the origin, veined, with an edge that turns up. */
function pad(radius: number, detail: Detail, lip = 0.12, slit = 0.16): Part {
  const part = new Part();
  const sides = pick(detail, radius > 2 ? 72 : 30, radius > 2 ? 36 : 15, radius > 2 ? 18 : 8);
  const at =
    (drop: number) =>
    (u: number, v: number): Point => {
      const angle = slit + u * (TURN - slit * 2);
      const edge = 1 + 0.012 * Math.sin(angle * 9);
      const wave = 0.02 * radius * Math.sin(angle * 7) * v ** 4;
      return [
        Math.sin(angle) * v * radius * edge,
        lip * radius * v ** 7 + wave - drop,
        Math.cos(angle) * v * radius * edge,
      ];
    };
  const rows = pick(detail, 9, 5, 2);
  part.add('matte', sheet(sides, rows, at(0), true), {
    colour: (x, _, z) => {
      const out = Math.hypot(x, z) / radius;
      if (out > 0.95) return POND.rim;
      return Math.abs(Math.sin(Math.atan2(x, z) * 8)) < 0.2 ? POND.light : POND.pad;
    },
  });
  part.add('gloss', sheet(sides, rows, at(0.02 * Math.min(1, radius)), false), {
    colour: (x, _, z) => (Math.hypot(x, z) / radius > 0.9 ? POND.rim : '#3f8347'),
  });
  return part;
}

/** An open water lily: rows of cupped, pointed petals round a golden heart. */
function lotus(
  { petals, rows, colours }: { petals: number; rows: number; colours: readonly [string, string] },
  detail: Detail,
): Part {
  const part = new Part();
  const [across, along] = [pick(detail, 6, 4, 1), pick(detail, 9, 4, 2)];
  for (let row = 0; row < (detail === 2 ? Math.min(2, rows) : rows); row++) {
    const rise = 0.28 + (row / Math.max(1, rows - 1)) * 0.95;
    const long = 1 - row * 0.13;
    around(
      petals - row,
      (angle) => {
        const petal = new Part();
        for (const flip of [false, true])
          petal.add(
            'gloss',
            sheet(
              across,
              along,
              (u, v) => {
                const side = u * 2 - 1;
                const wide =
                  (2.1 / petals) * Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.9)) ** 0.75;
                const cup = side * side * wide * 0.55;
                const lean = rise * (0.45 + v * 0.75);
                const out = 0.1 + long * v * Math.cos(lean * 0.9);
                const up = long * v * Math.sin(lean) + cup + (flip ? 0 : 0.018);
                return [side * wide, up, out];
              },
              flip,
            ),
            {
              colour: (x, y, z) => {
                const tip = Math.hypot(x, y, z) / (long + 0.1);
                return tip > 0.72 ? colours[1] : colours[0];
              },
            },
          );
        part.join(petal, { turn: [0, angle, 0] });
      },
      row * 0.5,
    );
  }
  part.add('gloss', blob(detail, 14), {
    at: [0, 0.14, 0],
    size: [0.2, 0.17, 0.2],
    colour: POND.gold,
  });
  if (detail === 0)
    around(14, (angle) =>
      part.add('gloss', new CylinderGeometry(0.012, 0.012, 0.24, 4), {
        at: polar(angle, 0.19, 0.26),
        turn: [Math.cos(angle) * 0.5, 0, -Math.sin(angle) * 0.5],
        colour: '#ffdf74',
      }),
    );
  return part;
}

/** A frog that sits up and sings, with a round throat. It faces +Z and is about 1 m tall. */
function frog(coat: string, sings: boolean, detail: Detail): Part {
  const part = new Part();
  const shape = blend(
    0.09,
    egg([0, 0.36, -0.06], [0.33, 0.34, 0.36]),
    egg([0, 0.72, 0.1], [0.34, 0.22, 0.27]),
    mirrored(ball([0.19, 0.92, 0.1], 0.12)),
    mirrored(limb([0.27, 0.22, -0.12], [0.42, 0.26, 0.2], 0.17, 0.11)),
    mirrored(limb([0.42, 0.26, 0.2], [0.36, 0.06, -0.06], 0.1, 0.07)),
    mirrored(limb([0.36, 0.05, -0.04], [0.42, 0.04, 0.34], 0.07, 0.05)),
    mirrored(limb([0.2, 0.46, 0.2], [0.24, 0.06, 0.34], 0.08, 0.055)),
    mirrored(egg([0.25, 0.045, 0.42], [0.09, 0.04, 0.11])),
    ...(sings ? [ball([0, 0.52, 0.27], 0.2)] : []),
  );
  part.add(
    'gloss',
    sculpt(
      shape,
      [-0.62, -0.02, -0.5],
      [0.62, 1.1, 0.62],
      pick(detail, 0.05, 0.1, 0.17),
      (x, y, z) => {
        if (z > 0.12 && y < 0.68 && Math.abs(x) < 0.21) return '#f6eea0';
        if (Math.sin(x * 17 + 1) * Math.sin(z * 15) * Math.sin(y * 13) > 0.42) return POND.dark;
        return coat;
      },
    ),
  );
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    part.add('gloss', blob(1), {
      at: [side * 0.195, 0.945, 0.175],
      size: [0.085, 0.09, 0.06],
      colour: PAINT.white,
    });
    part.add('gloss', blob(1), {
      at: [side * 0.19, 0.945, 0.222],
      size: [0.048, 0.055, 0.028],
      colour: '#17120e',
    });
    part.add('gloss', blob(1), {
      at: [side * 0.27, 0.74, 0.29],
      size: [0.045, 0.03, 0.02],
      colour: '#f08a8a',
    });
  }
  if (sings)
    part.add('gloss', blob(1), {
      at: [0, 0.74, 0.345],
      size: [0.13, 0.07, 0.04],
      colour: '#8a2f3a',
    });
  else
    part.add(
      'gloss',
      tube(
        [
          [-0.2, 0.75, 0.29],
          [-0.1, 0.7, 0.36],
          [0, 0.69, 0.375],
          [0.1, 0.7, 0.36],
          [0.2, 0.75, 0.29],
        ],
        0.013,
        1,
      ),
      { colour: '#2c5a2c' },
    );
  return part;
}

/** The turning leaf, with its great flower. Its origin is level with the pins. */
function ring(detail: Detail): Part {
  const part = new Part();
  const EDGE = 5.5;
  part.join(pad(EDGE, detail, 0.07, 0.09), { at: [0, 0.42, 0] });
  // The ribs under a giant lily leaf are thick and branched, and here they hold the chains.
  around(CHAIRS, (angle) => {
    const rib = (from: Point, to: Point, thick: number, colour: string) =>
      part.add(
        'gloss',
        sweep({
          path: [
            from,
            [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 - 0.05, (from[2] + to[2]) / 2],
            to,
          ],
          rows: pick(detail, 8, 4, 1),
          sides: pick(detail, 8, 5, 3),
          radius: (share) => thick * (1 - share * 0.55),
        }),
        { colour },
      );
    rib(polar(angle, 0.9, 0.02), polar(angle, PINS + 0.15, 0.24), 0.17, '#c77a86');
    for (const side of [-1, 1]) {
      rib(polar(angle, 2.4, 0.2), polar(angle + side * 0.27, 5.1, 0.4), 0.09, '#d69aa0');
      rib(polar(angle, 3.6, 0.24), polar(angle + side * 0.1, 5.2, 0.44), 0.065, '#d69aa0');
    }
    part.add('gloss', blob(detail, 14), {
      at: polar(angle, PINS, 0.06),
      size: [0.17, 0.2, 0.17],
      colour: POND.deep,
    });
    part.add('gold', blob(1), { at: polar(angle, PINS, -0.08), size: 0.09, colour: PAINT.brass });
    lights(part, polar(angle, 1.2, -0.17), polar(angle, 4.3, 0.09), 9, 0.055, detail);
  });
  level(part, 'gold', 2.6, 0.04, 0.12, PAINT.gold, detail);
  halo(part, 5.38, 0.36, 48, 0.055, detail);
  part.add(
    'gloss',
    lathe(
      [
        [0.9, -0.5],
        [1.12, -0.35],
        [1.12, 0.05],
        [0.9, 0.3],
      ],
      pick(detail, 32, 16, 8),
    ),
    { colour: '#c77a86' },
  );
  level(part, 'gold', 1.13, 0.045, -0.15, PAINT.gold, detail);
  // The flower opens over it all.
  part.join(lotus({ petals: 11, rows: 4, colours: [POND.blush, POND.pink] }, detail), {
    at: [0, 0.5, 0],
    size: [2.5, 2.3, 2.5],
  });
  // The king of the frogs sings in the middle of it.
  const king = frog(POND.frog, true, detail);
  if (detail < 2) {
    around(8, (angle) =>
      king.add('gold', new CylinderGeometry(0.004, 0.05, 0.2, 6), {
        at: [Math.sin(angle) * 0.13, 1.16, 0.02 + Math.cos(angle) * 0.13],
        colour: PAINT.gold,
      }),
    );
    king.add('gold', new CylinderGeometry(0.165, 0.15, 0.1, 20), {
      at: [0, 1.04, 0.02],
      colour: PAINT.gold,
    });
  }
  part.join(king, { at: [0, 0.95, 0], turn: [0, Math.PI, 0], size: 1.25 });
  if (detail < 2)
    for (const [angle, out, turn] of [
      [0.6, 4.1, 2.4],
      [2.9, 4.3, -1.2],
      [4.7, 4.0, 0.4],
    ] as const)
      part.join(frog(cycle(['#8fc24a', '#4fae6a', '#a6b83c'], Math.round(out * 10)), false, 1), {
        at: polar(angle, out, 0.44),
        turn: [0, angle + turn * 0.2, 0],
        size: 0.55,
      });
  return part;
}

/** The stem that lifts the leaf. */
function lift(detail: Detail): Part {
  const part = new Part();
  part.add('gloss', new CylinderGeometry(0.62, 0.66, 3.4, pick(detail, 30, 16, 8), 1, true), {
    at: [0, -1.5, 0],
    colour: '#7fae58',
  });
  part.add('gloss', blob(detail, 24), { at: [0, 0.05, 0], size: 0.85, colour: '#7fae58' });
  for (let index = 0; index < 3; index++)
    level(part, 'gloss', 0.65, 0.05, -0.7 - index * 0.5, '#5b8c42', detail);
  return part;
}

/** A sofa for three in the heart of a lily. The origin is the pin, and it faces -Z. */
function chair(colours: readonly [string, string], detail: Detail): Part {
  const part = new Part();
  chains(part, { seat: -CHAIN + 0.24, width: 1.76, front: 0.12, back: 0.18 }, detail);
  const seat = new Part();
  bucket(seat, { width: 1.74, colour: colours[1], trim: POND.gold, back: 0.5 }, detail);
  // Petals fan out behind, and a leaf curls up underneath.
  const back = pick(detail, 9, 9, 5);
  for (let petal = 0; petal < back; petal++) {
    const share = (petal / (back - 1)) * 2 - 1;
    const one = new Part();
    for (const flip of [false, true])
      one.add(
        'gloss',
        sheet(
          pick(detail, 5, 3, 2),
          pick(detail, 8, 4, 2),
          (u, v) => {
            const side = u * 2 - 1;
            const wide = 0.2 * Math.sin(Math.PI * Math.min(1, 0.14 + v * 0.86)) ** 0.7;
            return [
              side * wide,
              v * (0.92 - 0.2 * share * share),
              side * side * -0.07 + 0.16 * v * v + (flip ? 0.014 : 0),
            ];
          },
          !flip,
        ),
        { colour: (_, y) => (y > 0.55 ? colours[1] : colours[0]) },
      );
    seat.join(one, { at: [share * 0.74, 0.06, 0.29], turn: [0, 0, -share * 0.62] });
  }
  seat.join(pad(1, detail === 0 ? 1 : 2, 0.1, 0.2), {
    at: [0, -0.12, 0.05],
    turn: [0, Math.PI, 0],
    size: [1.0, 1, 0.5],
  });
  if (detail < 2) {
    for (const x of [-0.58, 0, 0.58])
      seat.add('cloth', rounded([0.52, 0.05, 0.36], 0.02, 1), {
        at: [x, -0.02, -0.03],
        colour: colours[0],
      });
    seat.join(lotus({ petals: 7, rows: 2, colours: [POND.white, colours[0]] }, 2), {
      at: [0, 0.36, 0.42],
      turn: [Math.PI / 2 - 0.1, 0, 0],
      size: 0.24,
    });
  }
  part.join(seat, { at: [0, -CHAIN, 0] });
  return part;
}

/** Tall reeds with brown heads. */
function reeds(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  const count = pick(detail, 11, 7, 3);
  for (let index = 0; index < count; index++) {
    const angle = index * 2.4;
    const out = 0.32 * Math.sqrt((index + 0.4) / count) * size;
    const high = (1.1 + ((index * 7) % 5) * 0.17) * size;
    const [sx, sz] = [Math.sin(angle) * out, Math.cos(angle) * out];
    const top: Point = [x + sx * 1.9, y + high, z + sz * 1.9];
    bar(part, 'leaf', [x + sx, y, z + sz], top, 0.018 * size, '#6f9a45', detail === 0 ? 1 : 2);
    if (index % 2)
      part.add(
        'matte',
        new CylinderGeometry(0.05 * size, 0.05 * size, 0.3 * size, pick(detail, 8, 6, 4)),
        { at: [top[0], top[1] - 0.12 * size, top[2]], colour: '#7a4a28' },
      );
    else if (detail < 2)
      for (const flip of [false, true])
        part.add(
          'leaf',
          sheet(
            1,
            5,
            (u, v) => {
              const wide = 0.055 * size * (1 - v);
              return [
                x + sx + Math.sin(angle) * v * v * 0.5 * size + (u - 0.5) * wide * 2,
                y + v * high * (1 - v * 0.15),
                z + sz + Math.cos(angle) * v * v * 0.5 * size,
              ];
            },
            flip,
          ),
          { colour: '#5f9440' },
        );
  }
}

function base(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 72, 36, 18);
  const [IN, OUT] = [5.45, 8.25];
  // The pond, held in by a ring of stones.
  part.add(
    'matte',
    lathe(
      [
        [OUT, 0.03],
        [IN - 0.2, 0.03],
      ],
      sides,
    ),
    { colour: '#2f7074' },
  );
  part.add(
    'glass',
    lathe(
      [
        [OUT - 0.02, WATER],
        [(IN + OUT) / 2, WATER],
        [IN - 0.2, WATER],
      ],
      sides,
    ),
    { colour: POND.water },
  );
  const stones = pick(detail, 74, 50, 24);
  around(stones, (angle, index) =>
    part.add(
      'matte',
      detail === 2
        ? rounded([2.2, 0.26, 0.34], 0.05, 2)
        : new SphereGeometry(1, detail === 0 ? 8 : 6, detail === 0 ? 5 : 4),
      {
        at: polar(angle, OUT + 0.06, detail === 2 ? 0.13 : 0.1),
        size:
          detail === 2
            ? 1
            : [
                0.42 * (74 / stones) * (0.9 + 0.12 * Math.sin(index * 5)),
                0.2 + 0.03 * Math.sin(index * 3),
                0.27,
              ],
        turn: [0, angle, 0],
        colour: cycle(['#aaa597', '#97937f', '#bcb6a6', '#a3a48c'], index),
        vary: 0.08,
      },
    ),
  );
  // A round deck of boards stands in the middle.
  part.add(
    'wood',
    lathe(
      [
        [IN - 0.02, 0.03],
        [IN - 0.02, FLOOR - 0.06],
        [IN, FLOOR - 0.06],
        [IN, FLOOR],
        [IN - 0.05, FLOOR],
      ],
      sides,
    ),
    { colour: PAINT.darkOak },
  );
  const rings = pick(detail, 9, 5, 2);
  for (let index = 0; index < rings; index++) {
    const [inner, outer] = [
      (IN / rings) * index,
      (IN / rings) * (index + 1) - (detail === 0 ? 0.015 : 0),
    ];
    part.add(
      'wood',
      lathe(
        [
          [outer, FLOOR - 0.03],
          [outer, FLOOR],
          [(inner + outer) / 2, FLOOR],
          [inner, FLOOR],
        ],
        sides,
      ),
      { colour: '#c9a273', vary: 0.13 },
    );
  }
  halo(part, IN + 0.05, FLOOR - 0.06, 48, 0.045, detail);
  // The foot of the stem, with leaves that wrap round it.
  part.add(
    'gloss',
    lathe(
      [
        [1.42, FLOOR],
        [1.3, 0.62],
        [0.98, 1.0],
        [0.82, 1.6],
        [0.8, 2.5],
        [0.92, 2.62],
        [0.92, 2.74],
        [0.66, 2.8],
      ],
      pick(detail, 36, 18, 9),
    ),
    { colour: '#6f9f4d' },
  );
  level(part, 'gold', 0.93, 0.04, 2.68, PAINT.gold, detail);
  halo(part, 1.0, 2.68, 16, 0.045, detail);
  around(7, (angle, index) => {
    for (const flip of [false, true])
      part.add(
        'gloss',
        sheet(
          pick(detail, 8, 5, 2),
          pick(detail, 10, 6, 3),
          (u, v) => {
            const side = u * 2 - 1;
            const wide = 0.62 * Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.88)) ** 0.7;
            const out =
              1.55 -
              0.52 * Math.min(1, v * 1.5) +
              0.28 * Math.max(0, v - 0.7) +
              (flip ? -0.015 : 0);
            const way = angle + (side * wide) / 1.25;
            return polar(
              way,
              out + side * side * -0.03,
              FLOOR + 0.02 + v * (1.35 + (index % 2) * 0.35),
            );
          },
          flip,
        ),
        { colour: (_, y) => (y > 1.5 ? POND.light : POND.pad) },
      );
  });

  // Bridges over the water carry people in and out.
  const half = 8.7;
  fenceRound(part, half, half, [-3, 3], detail);
  for (const x of [-3, 3]) {
    archway(part, [x, 0, half], x < 0, detail);
    planks(part, [x, FLOOR - 0.004, 6.35], [1.5, 3.6], PAINT.pine, detail);
    for (const side of [-0.7, 0.7])
      part.box('wood', [0.12, FLOOR - 0.08, 3.6], {
        at: [x + side, (FLOOR - 0.08) / 2, 6.35],
        colour: PAINT.darkOak,
      });
    steps(part, { x, front: 8.66, back: 8.15, width: 1.5, top: FLOOR }, PAINT.pine, detail);
    // Low rope rails stay below the feet of the riders who fly over.
    for (const side of [-0.74, 0.74]) {
      for (const z of [7.0, 8.1]) {
        part.add('wood', new CylinderGeometry(0.06, 0.07, 0.62, pick(detail, 10, 6, 4)), {
          at: [x + side, 0.5, z],
          colour: PAINT.darkOak,
        });
        if (detail < 2)
          part.add('gloss', blob(1), { at: [x + side, 0.84, z], size: 0.09, colour: POND.pink });
      }
      part.add(
        'cloth',
        tube(
          [
            [x + side, 0.76, 7.0],
            [x + side, 0.68, 7.55],
            [x + side, 0.76, 8.1],
          ],
          0.025,
          detail === 0 ? 1 : detail,
        ),
        { colour: '#d9bd86' },
      );
    }
  }
  nameBoard(
    part,
    'LILY SWINGS',
    {
      at: [0, 1.62, half],
      high: 0.34,
      board: POND.dark,
      trim: POND.pink,
      ink: POND.blush,
      inkIs: 'gloss',
      posts: POND.pad,
    },
    detail,
  );
  if (detail < 2)
    for (const side of [-1, 1])
      part.join(lotus({ petals: 9, rows: 3, colours: [POND.blush, POND.pink] }, 1), {
        at: [side * 1.98, 2.0, half + 0.08],
        turn: [0.9, 0, side * -0.4],
        size: 0.36,
      });

  // Leaves, lilies and singing frogs, all low enough to fly over.
  const bridge = (angle: number) => {
    const [x, , z] = polar(angle, 6.8, 0);
    return z > 0 && Math.abs(Math.abs(x) - 3) < 1.5;
  };
  const many = pick(detail, 30, 30, 15);
  around(many, (angle, index) => {
    const way = angle + 0.08 * Math.sin(index * 5);
    if (bridge(way)) return;
    const out = [6.05, 7.25, 6.6, 7.6][index % 4] as number;
    const radius = 0.4 + ((index * 7) % 5) * 0.06;
    part.join(pad(radius, detail === 0 ? 1 : 2, 0.1, 0.2), {
      at: polar(way, out, WATER + 0.02),
      turn: [0, index * 1.9, 0],
    });
    if (index % 3 === 0 && detail < 2)
      part.join(
        lotus(
          {
            petals: 8,
            rows: 3,
            colours: index % 2 ? [POND.blush, POND.deep] : [POND.white, POND.blush],
          },
          detail === 0 ? 1 : 2,
        ),
        {
          at: polar(way + 0.075, out + 0.25, WATER + 0.02),
          size: 0.36,
        },
      );
    if (index % 6 === 1 && detail < 2)
      part.join(
        frog(
          cycle([POND.frog, '#a6b83c', '#4fae6a'], index),
          index % 4 === 1,
          detail === 0 ? 1 : 2,
        ),
        { at: polar(way, out, WATER + 0.03), turn: [0, way + (index % 5) - 2, 0], size: 0.42 },
      );
  });
  for (const [x, z, size] of [
    [-7.7, 7.6, 1.25],
    [-7.0, 8.0, 0.95],
    [7.7, 7.6, 1.25],
    [7.0, 8.05, 0.95],
    [-7.7, -7.7, 1.35],
    [-8.1, -6.9, 1],
    [7.7, -7.7, 1.35],
    [6.9, -8.1, 1],
  ] as const)
    reeds(part, [x, 0, z], size, detail);
  // Lamps like lily buds light the corners.
  for (const [x, z] of [
    [-6.4, 7.2],
    [6.4, 7.2],
    [-6.9, -7.2],
    [6.9, -7.2],
  ] as const) {
    const lean = -Math.sign(x) * 0.3;
    const top: Point = [x + lean, 2.35, z];
    part.add(
      'gloss',
      tube([[x, 0, z], [x - lean * 0.3, 1.2, z], [x + lean * 0.4, 2.05, z], top], 0.05, detail),
      { colour: '#6f9f4d' },
    );
    part.add('bulb', blob(detail === 0 ? 1 : detail, 12), {
      at: [top[0], top[1] + 0.13, z],
      size: [0.15, 0.2, 0.15],
      colour: '#ffe0ec',
    });
    part.join(
      lotus({ petals: 7, rows: 2, colours: [POND.blush, POND.pink] }, detail === 0 ? 1 : 2),
      { at: [top[0], top[1] - 0.02, z], size: [0.42, 0.55, 0.42] },
    );
  }
  part.join(frog(POND.frog, true, detail), { at: [-7.7, 0, 5.9], turn: [0, 0.5, 0], size: 0.95 });
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    ring: ring(detail),
    lift: lift(detail),
    'chair-0': chair([POND.blush, POND.pink], detail),
    'chair-1': chair([POND.white, '#f3b0c8'], detail),
  }),
  shading: 0.5,
} satisfies ModelSource;
