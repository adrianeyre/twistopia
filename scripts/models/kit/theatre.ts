import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import type { DefinitionFor } from '../../../src/simulation/content/schema.ts';
import { PAINT, archway, bar, bulb, rounded, sheet, tube } from './fairground.ts';
import { Part, pick } from './part.ts';
import type { Detail } from './part.ts';
import { darkness, moulding, palings, partitions, pierced, room, strips } from './rooms.ts';
import { frontRuns } from './station.ts';

/** Halls where an audience waits in a foyer, walks in, and sits down to watch a show. */

type Point = [number, number, number];
type Flat = [number, number];
type Motion = DefinitionFor<'show'>['motion'];

/** A curtain seen from both sides, gathered towards one edge if it is tied. */
export function curtain(
  part: Part,
  at: Point,
  [wide, high]: Flat,
  colour: string,
  detail: Detail,
  {
    folds = Math.max(2, Math.round(wide * 5)),
    depth = 0.05,
    tied = 0,
    towards = 0,
  }: {
    readonly folds?: number;
    readonly depth?: number;
    /** How much of its width the tie takes in, from 0 to 1. */
    readonly tied?: number;
    /** Which edge it is tied to: -1, 0 for the middle, or 1. */
    readonly towards?: -1 | 0 | 1;
  } = {},
): void {
  const across = Math.round(folds * pick(detail, 8, 4, 2));
  for (const flip of [false, true])
    part.add(
      'cloth',
      sheet(
        across,
        pick(detail, tied ? 12 : 5, tied ? 6 : 2, tied ? 3 : 1),
        (u, v): Point => {
          const pull = 1 - tied * Math.sin(Math.min(1, v * 1.45) * Math.PI * 0.5) ** 2;
          const loose = v > 0.69 ? 1 + (v - 0.69) * 0.9 : 1;
          const width = wide * Math.min(1, pull * loose);
          return [
            (u - 0.5) * width + (towards * (wide - width)) / 2,
            high * (1 - v),
            Math.sin(u * folds * Math.PI * 2) * depth * (0.6 + 0.4 * v) + (flip ? 0.004 : -0.004),
          ];
        },
        flip,
      ),
      { at, colour },
    );
  if (!tied || detail === 2) return;
  const width = wide * (1 - tied);
  part.add('gold', rounded([width + 0.05, 0.1, depth * 2 + 0.06], 0.03, detail), {
    at: [at[0] + (towards * (wide - width)) / 2, at[1] + high * 0.31, at[2]],
    colour: PAINT.gold,
  });
}

/** Every hall has the same plan: two doors at the front, a foyer behind them, and then the seats. */
export const HALL = {
  half: 8.4,
  front: 5.4,
  back: 2.7,
  far: -8.7,
  doors: [-4.5, 4.5] as const,
  aisle: 6.9,
  floor: 0.1,
  ceiling: 6,
} as const;
const INNER = HALL.half - 0.15;

export interface HallPaint {
  readonly walls: string;
  readonly panel: string;
  readonly carpet: string;
  readonly trim: string;
  readonly ceiling: string;
  readonly seat: string;
}

/** A tip-up seat with arms. `at` is the middle of its cushion's top, and it faces -Z. */
export function theatreSeat(
  part: Part,
  [x, y, z]: Point,
  wide: number,
  colour: string,
  trim: string,
  detail: Detail,
): void {
  part.add('cloth', rounded([wide - 0.12, 0.12, 0.46], 0.045, detail), {
    at: [x, y - 0.06, z - 0.02],
    colour,
  });
  part.add('cloth', rounded([wide - 0.1, 0.72, 0.12], 0.05, detail), {
    at: [x, y + 0.34, z + 0.27],
    turn: [0.1, 0, 0],
    colour,
  });
  if (detail === 2) return;
  part.add('gloss', rounded([wide - 0.06, 0.7, 0.05], 0.02, detail), {
    at: [x, y + 0.33, z + 0.35],
    turn: [0.1, 0, 0],
    colour: trim,
  });
  for (const side of [-1, 1]) {
    const edge = x + (side * wide) / 2;
    part.box('metal', [0.045, 0.62, 0.3], { at: [edge, y - 0.15, z + 0.06], colour: '#2c2a30' });
    part.add('gloss', rounded([0.07, 0.05, 0.42], 0.02, detail), {
      at: [edge, y + 0.18, z - 0.02],
      colour: trim,
    });
  }
}

/** All the seats that stand on one platform, or on the floor. They are measured from `origin`. */
export function seatsOf(
  part: Part,
  { rows }: Motion,
  platform: number | undefined,
  paint: Pick<HallPaint, 'seat' | 'trim'>,
  detail: Detail,
  [ox, oy, oz]: Point = [0, 0, 0],
): void {
  for (const row of rows) {
    if (row.platform !== platform) continue;
    for (let seat = 0; seat < row.seats; seat++) {
      theatreSeat(
        part,
        [row.x + (seat - (row.seats - 1) / 2) * row.gap - ox, row.y - oy, row.z - oz],
        row.gap,
        paint.seat,
        paint.trim,
        detail,
      );
    }
  }
}

/** Brass posts with a thick rope hung between them. */
export function ropes(part: Part, points: readonly Point[], colour: string, detail: Detail): void {
  points.forEach(([x, y, z], index) => {
    part.add('gold', new CylinderGeometry(0.03, 0.03, 0.95, pick(detail, 10, 6, 4)), {
      at: [x, y + 0.475, z],
      colour: PAINT.gold,
    });
    part.add('gold', new CylinderGeometry(0.05, 0.16, 0.05, pick(detail, 16, 9, 5)), {
      at: [x, y + 0.025, z],
      colour: PAINT.gold,
    });
    if (detail < 2)
      part.add('gold', new SphereGeometry(0.06, 12, 9), {
        at: [x, y + 0.98, z],
        colour: PAINT.gold,
      });
    const next = points[index + 1];
    if (!next || detail === 2) return;
    const middle: Point = [(x + next[0]) / 2, (y + next[1]) / 2 + 0.62, (z + next[2]) / 2];
    part.add(
      'cloth',
      tube([[x, y + 0.88, z], middle, [next[0], next[1] + 0.88, next[2]]], 0.028, detail),
      { colour },
    );
  });
}

/** The room itself, with its foyer, its stepped floor, and the ramps that lead up to the back. */
export function hall(
  part: Part,
  motion: Motion,
  paint: HallPaint,
  detail: Detail,
  { isStepped = true }: { readonly isStepped?: boolean } = {},
): void {
  const cell = pick(detail, 0.6, 1.2, 3);
  const { front, back, far, doors, floor, ceiling } = HALL;
  room(
    part,
    [-INNER, floor, far + 0.15],
    [INNER, ceiling, front - 0.15],
    {
      floor: { material: 'cloth', colour: paint.carpet },
      ceiling: { material: 'matte', colour: paint.ceiling },
      walls: { material: 'matte', colour: paint.walls },
    },
    doors.map((at) => ({ side: 'front' as const, at, width: 1.8, top: 2.7 })),
    cell,
  );
  // The walls that stand inside. Those round the outside are the room itself.
  const inner = motion.walls.filter(
    ({ from: a, to: b }) => (a[1] === back && b[1] === back) || (a[0] === 0 && b[0] === 0),
  );
  partitions(
    part,
    { wall: { ...motion.wall, height: ceiling }, walls: inner },
    'matte',
    paint.walls,
    cell,
  );
  for (const side of [-1, 1]) {
    // Over each way through to the seats.
    part.box(
      'matte',
      [1.6, ceiling - 3.3, 0.3],
      { at: [side * HALL.aisle, (ceiling + 3.3) / 2, back], colour: paint.walls },
      cell,
    );
    for (const face of [-1, 1]) {
      const z = back + face * 0.2;
      for (const edge of [-1, 1]) {
        curtain(part, [side * HALL.aisle + edge * 0.62, 0.72, z], [0.36, 2.55], paint.seat, detail);
      }
      part.add('gold', rounded([1.75, 0.16, 0.1], 0.03, detail), {
        at: [side * HALL.aisle, 3.34, z],
        colour: PAINT.gold,
      });
    }
  }

  const rows = [...motion.rows].sort((a, b) => a.z - b.z);
  const top = Math.max(...rows.map((row) => row.floor));
  const box = (from: Point, to: Point, colour = paint.carpet, material: MaterialName = 'cloth') =>
    part.box(
      material,
      [to[0] - from[0], to[1] - from[1], to[2] - from[2]],
      {
        at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2],
        colour,
      },
      cell,
    );
  if (isStepped) {
    const levels = [...new Map(rows.map((row) => [row.floor, row.z])).entries()];
    levels.forEach(([high, z], index) => {
      const next = levels[index + 1];
      const [start, end] = [z - 0.82, next ? next[1] - 0.82 : back + 0.15];
      if (high > floor) {
        box([-INNER, floor, start], [INNER, high, end]);
        // Half a step in each aisle, and lights along every edge.
        const below = levels[index - 1]?.[0] ?? floor;
        for (const side of [-1, 1])
          box(
            [side * HALL.aisle - 1.25, floor, start - 0.38],
            [side * HALL.aisle + 1.25, (high + below) / 2, start],
          );
        if (detail < 2)
          part.box('gold', [2 * INNER, 0.03, 0.04], {
            at: [0, high - 0.005, start],
            colour: PAINT.gold,
          });
      }
      if (detail < 2)
        for (const side of [-1, 1])
          for (const edge of [-1, 1])
            part.add('bulb', new SphereGeometry(0.035, 8, 6), {
              at: [side * HALL.aisle + edge * 1.2, high + 0.04, start + 0.08],
              colour: '#ffd98a',
            });
    });
  }
  // Ramps in the foyer, up to the level of the back row.
  for (const side of [-1, 1]) {
    const [low, high] = side < 0 ? [3.0, 6.3] : [4.5, 6.5];
    const run = Math.hypot(high - low, top - floor);
    part.box(
      'cloth',
      [run, 0.1, 1.25],
      {
        at: [side * ((low + high) / 2), (floor + top) / 2 - 0.05, 3.475],
        turn: [0, 0, side * Math.atan2(top - floor, high - low)],
        colour: paint.seat,
      },
      cell,
    );
    const [a, b] = [side * high, side * INNER];
    box([Math.min(a, b), floor, 2.85], [Math.max(a, b), top, 4.1], paint.seat);
    ropes(
      part,
      side < 0
        ? [
            [-1.75, floor, 4.1],
            [-3.1, floor + 0.02, 4.06],
            [-4.7, (floor + top) / 2 + 0.02, 4.06],
            [-6.3, top, 4.06],
            [-8.1, top, 4.06],
          ]
        : [
            [5.35, floor + 0.26, 4.06],
            [6.5, top, 4.06],
            [8.1, top, 4.06],
          ],
      paint.seat,
      detail,
    );
  }

  if (detail < 2) {
    const around: [Flat, Flat, 1 | -1][] = [
      [[-INNER, far + 0.2], [-INNER, back - 0.2], -1],
      [[INNER, far + 0.2], [INNER, back - 0.2], 1],
      [[-6, back - 0.16], [6, back - 0.16], -1],
    ];
    for (const [a, b, side] of around) {
      strips(part, a, b, [floor + 0.8, ceiling - 0.6], {
        every: pick(detail, 1.4, 2.8, 5),
        wide: 0.7,
        deep: 0.05,
        colour: paint.panel,
        material: 'cloth',
        side,
      });
      for (const [y, high] of [
        [ceiling - 0.35, 0.2],
        [floor + 0.7, 0.08],
      ] as const)
        moulding(part, a, b, y, [high, 0.16], paint.trim);
    }
    for (const [a, b] of [
      [
        [-INNER, 2.86],
        [-7.75, 2.86],
      ],
      [
        [-6.05, 2.86],
        [-0.2, 2.86],
      ],
      [
        [0.2, 2.86],
        [6.05, 2.86],
      ],
      [
        [-INNER, 5.24],
        [-5.45, 5.24],
      ],
      [
        [-3.55, 5.24],
        [-0.2, 5.24],
      ],
      [
        [0.2, 5.24],
        [3.55, 5.24],
      ],
      [
        [5.45, 5.24],
        [INNER, 5.24],
      ],
    ] as [Flat, Flat][])
      for (const [y, high] of [
        [ceiling - 0.35, 0.2],
        [1.1, 0.07],
      ] as const)
        moulding(part, a, b, y, [high, 0.12], paint.trim);
    // Lamps on the walls.
    for (const [x, z, out] of [
      [-INNER, -3, 1],
      [-INNER, 0.4, 1],
      [INNER, -3, -1],
      [INNER, 0.4, -1],
      [-INNER, 4.7, 1],
      [INNER, 4.7, -1],
      [-0.15, 4.7, -1],
      [0.15, 4.7, 1],
    ] as const) {
      const y = 2.9;
      part.add('gold', rounded([0.08, 0.4, 0.16], 0.03, detail), {
        at: [x + out * 0.05, y - 0.1, z],
        colour: PAINT.gold,
      });
      part.add('bulb', new SphereGeometry(0.13, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
        at: [x + out * 0.24, y + 0.08, z],
        colour: '#ffdf9e',
      });
      part.add('gold', new TorusGeometry(0.1, 0.02, 6, 14), {
        at: [x + out * 0.24, y - 0.02, z],
        turn: [Math.PI / 2, 0, 0],
        colour: PAINT.gold,
      });
    }
  }
}

/** The wall round the stage, with its opening. The space on each side of it is hidden. */
export function stageFront(
  part: Part,
  { z, half, low, high }: { z: number; half: number; low: number; high: number },
  colour: string,
  detail: Detail,
): void {
  const cell = pick(detail, 0.6, 1.2, 3);
  part.add(
    'matte',
    pierced(
      [-INNER, HALL.floor],
      [INNER, HALL.ceiling],
      [{ from: [-half, low], to: [half, high] }],
      cell,
    ),
    { at: [0, 0, z], colour },
  );
}

/** What stands outside every hall: its walls, doorways, forecourt and fence. */
export function hallOutside(
  part: Part,
  {
    wall,
    trim,
    paving,
    cloth,
    fence,
    high = 6.4,
  }: {
    readonly wall: string | ((x: number, y: number, z: number) => string);
    readonly trim: string;
    readonly paving: string;
    readonly cloth: string;
    readonly fence: readonly [colour: string, tip: string];
    readonly high?: number;
  },
  detail: Detail,
): void {
  const { half, front, far, doors } = HALL;
  const cell = pick(detail, 1.1, 2.2, 9);
  part.box('matte', [17.8, 0.1, 3.5], { at: [0, 0.03, 7.15], colour: paving }, 1.2);
  part.box('matte', [17.4, 0.1, 0.25], { at: [0, 0.03, front + 0.02], colour: paving });
  darkness(part, [-half - 0.02, 0.015, far - 0.02], [half + 0.02, high - 0.1, front + 0.02]);
  const [wide, deep, mid] = [half + 0.05, front - far + 0.1, (front + far) / 2];
  const holes = doors.map((x) => ({ from: [x - 0.9, 0] as const, to: [x + 0.9, 2.7] as const }));
  part.add('matte', pierced([-wide, 0], [wide, high], holes, cell), {
    at: [0, 0, front + 0.06],
    colour: wall,
  });
  part.add('matte', pierced([-wide, 0], [wide, high], [], cell), {
    at: [0, 0, far - 0.05],
    turn: [0, Math.PI, 0],
    colour: wall,
  });
  for (const side of [-1, 1])
    part.add('matte', pierced([-deep / 2, 0], [deep / 2, high], [], cell), {
      at: [side * wide, 0, mid],
      turn: [0, (side * Math.PI) / 2, 0],
      colour: wall,
    });
  // Pilasters, a plinth and a cornice break up the plain sides.
  const ring: Flat[] = [
    [wide, front + 0.06],
    [wide, far - 0.05],
    [-wide, far - 0.05],
    [-wide, front + 0.06],
  ];
  ring.slice(1).forEach((end, index) => {
    const start = ring[index] as Flat;
    for (const [y, tall, out] of [
      [0.25, 0.5, 0.16],
      [high - 0.12, 0.3, 0.4],
      [high - 0.42, 0.12, 0.2],
    ] as const)
      moulding(part, start, end, y, [tall, out], trim);
    if (detail < 2)
      strips(part, start, end, [0.5, high - 0.4], {
        every: 2.8,
        wide: 0.4,
        deep: 0.1,
        colour: trim,
        side: -1,
      });
  });
  for (const x of doors) {
    for (const side of [-1, 1]) {
      part.add('gloss', rounded([0.2, 2.8, 0.24], 0.04, detail), {
        at: [x + side * 0.98, 1.4, front + 0.14],
        colour: trim,
      });
      curtain(part, [x + side * 0.45, 0.08, front + 0.03], [0.9, 2.62], cloth, detail, {
        tied: 0.62,
        towards: side as 1 | -1,
      });
    }
    part.add('gloss', rounded([2.3, 0.26, 0.28], 0.05, detail), {
      at: [x, 2.84, front + 0.16],
      colour: trim,
    });
    for (let lamp = 0; lamp < pick(detail, 7, 7, 0); lamp++)
      bulb(part, [x - 0.9 + lamp * 0.3, 2.84, front + 0.32], 0.05, detail);
  }
  palings(
    part,
    [
      ...frontRuns(8.75, 8.8, doors, 0.8),
      [
        [8.75, 8.8],
        [8.75, 5.6],
      ],
      [
        [-8.75, 8.8],
        [-8.75, 5.6],
      ],
    ],
    { colour: fence[0], tip: fence[1], every: 0.3 },
    detail,
  );
  archway(part, [doors[0], 0, 8.8], true, detail);
  archway(part, [doors[1], 0, 8.8], false, detail);
}

/** A canopy over the middle of the front, hung on rods, with rows of lamps beneath its edge. */
export function canopy(
  part: Part,
  {
    y,
    wide,
    deep,
    colour,
    trim,
  }: { y: number; wide: number; deep: number; colour: string; trim: string },
  detail: Detail,
): void {
  const z = HALL.front + 0.06;
  part.add('gloss', rounded([wide, 0.32, deep], 0.08, detail), {
    at: [0, y, z + deep / 2],
    colour,
  });
  part.add('gold', rounded([wide + 0.1, 0.09, deep + 0.05], 0.03, detail), {
    at: [0, y - 0.16, z + deep / 2],
    colour: trim,
  });
  const count = Math.round(wide / pick(detail, 0.35, 0.7, 99));
  for (let lamp = 0; lamp <= count && detail < 2; lamp++)
    bulb(
      part,
      [-wide / 2 + 0.1 + (lamp / count) * (wide - 0.2), y, z + deep + 0.02],
      0.055,
      detail,
    );
  for (const x of [-wide / 2 + 0.3, wide / 2 - 0.3])
    bar(part, 'gold', [x, y + 0.1, z + deep - 0.2], [x, y + 1.3, z], 0.03, trim, detail);
}
