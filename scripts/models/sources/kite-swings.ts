import { CylinderGeometry, SphereGeometry } from 'three';
import { PAINT, bar, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import { bush } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import {
  around,
  blob,
  bucket,
  chains,
  cycle,
  painting,
  polar,
  stage,
  surroundings,
} from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { cloud, flower, halo, level, lights, nameBoard } from '../kit/swings.ts';

/** These follow the Ride's definition. */
const CHAIN = 4.3;
const PINS = 3.9;
const CHAIRS = 8;
const FLOOR = 0.35;
const TURN = Math.PI * 2;

const WIND = {
  orange: '#f2734a',
  yellow: '#f8c53a',
  sky: '#4fa8d8',
  deep: '#2a6fa5',
  mint: '#4fb58c',
  plum: '#8a4f9e',
  cream: '#fdf4df',
  cane: '#d9b26a',
} as const;
const CLOTHS = [
  [WIND.orange, WIND.yellow],
  [WIND.sky, WIND.cream],
  [WIND.plum, WIND.orange],
  [WIND.mint, WIND.yellow],
] as const;

/** A bow, as tied along the tail of a kite. */
function bow(part: Part, at: Point, turn: Point, size: number, colour: string, detail: Detail) {
  if (detail === 2) return;
  const knot = new Part();
  for (const side of [-1, 1])
    knot.add('cloth', new CylinderGeometry(0.42, 0.06, 0.62, 8, 1), {
      at: [side * 0.34, 0, 0],
      turn: [0, 0, side * -1.57],
      size: [1, 1, 0.3],
      colour,
    });
  knot.add('cloth', blob(1), { size: [0.13, 0.17, 0.15], colour: WIND.cream });
  part.join(knot, { at, turn, size });
}

/**
 * A diamond kite with a nose at +Y and its face towards +Z, in four panels over two canes. Its tail
 * follows the given places.
 */
function kite(
  [main, other]: readonly [string, string],
  tail: readonly Point[],
  detail: Detail,
): Part {
  const part = new Part();
  const [wide, up, down] = [0.72, 0.62, 1.05];
  const steps = pick(detail, 8, 4, 2);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const reach = end > 0 ? up : down;
      for (const flip of [false, true]) {
        const panel = sheet(
          steps,
          steps,
          (u, v) => {
            // The cloth billows between the canes.
            const [x, y] = [u * (1 - v), v];
            const puff = 0.2 * Math.sqrt(Math.max(0, x * y * (1.02 - x - y)));
            const bend = -0.16 * x * x;
            return [side * x * wide, end * y * reach, puff + bend + (flip ? -0.012 : 0)];
          },
          side * end > 0 === flip,
        );
        part.add('cloth', panel, { colour: side * end > 0 ? main : other });
      }
    }
  }
  bar(part, 'wood', [0, up, -0.015], [0, -down, -0.015], 0.02, WIND.cane, detail);
  part.add(
    'wood',
    tube(
      [
        [-wide, 0, -0.17],
        [-wide / 2, 0, -0.05],
        [0, 0, -0.02],
        [wide / 2, 0, -0.05],
        [wide, 0, -0.17],
      ],
      0.02,
      detail,
    ),
    { colour: WIND.cane },
  );
  if (detail === 2) return part;
  // A smiling sun where the canes cross.
  part.add('gloss', new SphereGeometry(0.17, 18, 10), {
    at: [0, 0, 0.03],
    size: [1, 1, 0.25],
    colour: PAINT.white,
  });
  part.add('gloss', new SphereGeometry(0.125, 16, 9), {
    at: [0, 0, 0.055],
    size: [1, 1, 0.25],
    colour: main,
  });
  part.add('cloth', tube(tail, 0.014, 1), { colour: WIND.cream });
  tail.slice(1).forEach((at, index) => {
    bow(part, at, [0, 0, index % 2 ? 0.5 : -0.4], 0.17, index % 2 ? main : other, detail);
  });
  return part;
}

/** The turning canopy. Its origin is level with the pins that the chains hang from. */
function ring(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 48, 24, 12);
  const EDGE = 5.0;
  // Eight canes with cloth pulled tight between them, as on one huge kite.
  around(CHAIRS, (angle, index) => {
    const tip = polar(angle, EDGE, 0.42);
    part.add('wood', tube([polar(angle, 1.0, 1.35), polar(angle, 3.0, 0.98), tip], 0.07, detail), {
      colour: WIND.cane,
    });
    bar(
      part,
      'gloss',
      polar(angle, 1.2, 0.06),
      polar(angle, PINS + 0.1, 0.06),
      0.06,
      WIND.cream,
      detail,
    );
    bar(
      part,
      'gloss',
      polar(angle, PINS, 0.02),
      polar(angle, PINS, 0.72),
      0.04,
      WIND.cream,
      detail,
    );
    part.add('gold', blob(detail, 14), {
      at: polar(angle, PINS, 0.0),
      size: [0.13, 0.1, 0.13],
      colour: PAINT.brass,
    });
    part.add('gloss', blob(detail, 14), { at: tip, size: 0.15, colour: WIND.yellow });
    if (detail < 2)
      lights(part, polar(angle, 1.4, -0.03), polar(angle, PINS, -0.03), 8, 0.05, detail);
    const next = ((index + 1) / CHAIRS) * TURN;
    for (const flip of [false, true]) {
      part.add(
        'cloth',
        sheet(
          pick(detail, 10, 5, 2),
          pick(detail, 12, 6, 2),
          (u, v) => {
            const round = Math.sin(u * Math.PI);
            // The edge is cut in a curve between the canes, and the cloth lifts in the wind.
            const radius = 1.0 + v * (EDGE - 1.0 - round * 0.75);
            const way = angle + (next - angle) * u;
            const height = 1.35 - 0.93 * v ** 1.15 + round * v * 0.28;
            return polar(way, radius, height - (flip ? 0.02 : 0));
          },
          !flip,
        ),
        {
          colour: (x, _, z) => {
            const out = Math.hypot(x, z);
            const [main, other] = cycle(CLOTHS, index);
            if (flip) return WIND.cream;
            return out > 3.9 ? other : out > 3.55 ? WIND.cream : main;
          },
        },
      );
    }
    // Streamers and bows trail from every tip.
    const line: Point[] = [0, 1, 2, 3].map((step) =>
      polar(angle - step * 0.06, EDGE + 0.05 + step * 0.05, 0.35 - step * 0.28),
    );
    if (detail < 2) {
      part.add('cloth', tube(line, 0.014, 1), { colour: WIND.cream });
      line
        .slice(1)
        .forEach((at, step) =>
          bow(
            part,
            at,
            [0, angle, step % 2 ? 0.4 : -0.4],
            0.2,
            cycle(CLOTHS, index + step)[0],
            detail,
          ),
        );
    }
  });
  level(part, 'gold', PINS, 0.05, 0.06, PAINT.gold, detail);
  halo(part, PINS + 0.12, 0.04, 32, 0.045, detail);
  part.add(
    'gloss',
    lathe(
      [
        [1.12, -0.42],
        [1.3, -0.3],
        [1.34, 0.3],
        [1.16, 0.5],
        [1.1, 1.3],
        [0.7, 1.62],
        [0.3, 1.8],
      ],
      sides,
    ),
    { colour: WIND.deep },
  );
  level(part, 'gold', 1.33, 0.045, -0.25, PAINT.gold, detail);
  level(part, 'gold', 1.36, 0.045, 0.3, PAINT.gold, detail);
  halo(part, 1.38, 0.02, 18, 0.05, detail);

  // The king of the kites flies over it all, leaning into the wind.
  bar(part, 'wood', [0, 1.6, 0], [0, 3.6, -0.25], 0.09, WIND.cane, detail);
  const long: Point[] = [
    [0, -1.05, 0],
    [0.35, -1.3, 0.25],
    [0.75, -1.35, 0.85],
    [0.6, -1.5, 1.5],
    [0.0, -1.55, 1.7],
    [-0.6, -1.65, 1.4],
    [-0.85, -1.7, 0.7],
    [-0.65, -1.75, 0.1],
  ];
  part.join(kite([WIND.orange, WIND.yellow], long, detail), {
    at: [0, 3.75, -0.1],
    turn: [-0.42, 0, 0],
    size: 2.5,
  });
  if (detail < 2) {
    // Bulbs follow its edges.
    const corner: Point[] = [
      [0, 1.55, 0],
      [1.8, 0, -0.4],
      [0, -2.62, 0],
      [-1.8, 0, -0.4],
    ];
    const rim = new Part();
    corner.forEach((from, index) =>
      lights(rim, from, cycle(corner, index + 1), index % 3 ? 10 : 8, 0.06, detail),
    );
    part.join(rim, { at: [0, 3.75, -0.1], turn: [-0.42, 0, 0] });
  }
  return part;
}

/** The post that lifts the canopy. */
function lift(detail: Detail): Part {
  const part = new Part();
  part.add('metal', new CylinderGeometry(0.78, 0.78, 4.6, pick(detail, 36, 18, 9), 1, true), {
    at: [0, -2.3, 0],
    colour: '#e3e9ec',
  });
  part.add('gloss', blob(detail, 26), { at: [0, 0.1, 0], size: 0.95, colour: WIND.deep });
  for (let index = 0; index < 3; index++)
    level(part, 'gloss', 0.79, 0.05, -0.75 - index * 0.55, cycle(CLOTHS, index)[0], detail);
  return part;
}

/** Seats for two under a kite. The origin is the pin, and it faces -Z. */
function chair(index: number, detail: Detail): Part {
  const part = new Part();
  const cloth = cycle(CLOTHS, index);
  chains(part, { seat: -CHAIN + 0.24, width: 1.16, front: 0.12, back: 0.18 }, detail);
  const tail: Point[] = [
    [0, -1.05, 0],
    [0.06, -1.3, -0.12],
    [-0.05, -1.55, -0.3],
    [0.07, -1.72, -0.52],
  ];
  part.join(kite(cloth, tail, detail), {
    at: [0, -CHAIN + 1.78, 0.12],
    turn: [-1.2, 0, 0],
    size: [1.25, 1, 1],
  });
  const seat = new Part();
  bucket(seat, { width: 1.14, colour: cloth[0], trim: WIND.cane, back: 0.56 }, detail);
  if (detail < 2) {
    for (const x of [-0.29, 0.29])
      seat.add('cloth', rounded([0.5, 0.05, 0.36], 0.02, 1), {
        at: [x, -0.02, -0.03],
        colour: cloth[1],
      });
    // A little kite is painted on the back.
    const badge = kite(
      [cloth[1], WIND.cream],
      [
        [0, -1, 0],
        [0.1, -1.3, 0],
        [0, -1.5, 0],
      ],
      1,
    );
    seat.join(badge, { at: [0, 0.33, 0.325], turn: [-0.12, 0, 0.5], size: [0.26, 0.24, 0.2] });
  }
  part.join(seat, { at: [0, -CHAIN, 0] });
  return part;
}

/** A pinwheel on a stick, as sold at the seaside. */
function pinwheel(
  part: Part,
  [x, y, z]: Point,
  high: number,
  size: number,
  turn: number,
  index: number,
  detail: Detail,
) {
  bar(part, 'gloss', [x, y, z], [x, y + high, z], 0.045, WIND.cream, detail);
  const wheel = new Part();
  const vanes = 8;
  for (let vane = 0; vane < vanes; vane++) {
    const colour = cycle(CLOTHS, vane + index)[vane % 2 ? 1 : 0];
    for (const flip of [false, true]) {
      const one = new Part();
      one.add(
        'cloth',
        sheet(
          pick(detail, 4, 2, 1),
          pick(detail, 5, 3, 1),
          (u, v) => [
            v * (0.95 - u * 0.25) + 0.02,
            u * v * 0.62,
            0.05 + Math.sin(u * 2.4) * v * 0.22 + (flip ? -0.01 : 0),
          ],
          flip,
        ),
        { colour },
      );
      wheel.join(one, { turn: [0, 0, (vane / vanes) * TURN] });
    }
  }
  wheel.add('gold', blob(detail, 12), { at: [0, 0, 0.16], size: 0.12, colour: PAINT.gold });
  part.join(wheel, { at: [x, y + high, z], turn: [0, turn, 0], size });
}

function base(detail: Detail): Part {
  const part = new Part();
  stage(part, 4.7, FLOOR, { edge: WIND.deep, floor: PAINT.pine }, detail);
  level(part, 'gold', 4.77, 0.035, FLOOR - 0.04, PAINT.gold, detail);
  halo(part, 4.82, 0.16, 40, 0.045, detail);
  // The foot of the tower is painted with hills, a blue sky and little kites.
  part.add(
    'gloss',
    painting(
      pick(detail, 120, 60, 24),
      pick(detail, 26, 13, 5),
      (u, v) => polar(u * TURN, 1.12 - v * 0.08, FLOOR + v * 3.35),
      (u, v) => {
        const hill = 0.24 + 0.07 * Math.sin(u * TURN * 3) + 0.04 * Math.sin(u * TURN * 7 + 1);
        if (v < hill - 0.1) return '#4f9a4a';
        if (v < hill) return '#7bb955';
        for (let index = 0; index < 6; index++) {
          const [x, y] = [
            Math.abs(((u * 6 - index + 9.5) % 6) - 3 + 2.5) * 0.5,
            v - 0.62 - 0.12 * Math.sin(index * 2.4),
          ];
          if (x * 1.5 + Math.abs(y) < 0.105) return cycle(CLOTHS, index)[y > 0 ? 0 : 1];
        }
        const puff = Math.sin(u * TURN * 5 + 1) * 0.5 + Math.sin(u * TURN * 11) * 0.25;
        if (Math.abs(v - 0.42) < 0.05 * puff) return WIND.cream;
        return v > 0.8 ? '#3f97cc' : v > 0.55 ? '#69b4dd' : '#a5d6ea';
      },
    ),
  );
  part.add(
    'gold',
    lathe(
      [
        [1.04, 3.62],
        [1.3, 3.74],
        [1.3, 3.86],
        [1.08, 3.98],
        [0.8, 4.02],
      ],
      pick(detail, 40, 20, 10),
    ),
    { colour: PAINT.gold },
  );
  level(part, 'gloss', 1.18, 0.09, FLOOR + 0.07, WIND.orange, detail);
  halo(part, 1.33, 3.8, 18, 0.05, detail);
  surroundings(
    part,
    { halfWidth: 7.2, halfDepth: 7.2, entrance: -3, exit: 3, top: FLOOR, until: 4.55, round: 4.7 },
    detail,
  );
  nameBoard(
    part,
    'KITE SWINGS',
    {
      at: [0, 1.62, 7.2],
      high: 0.34,
      board: WIND.deep,
      trim: PAINT.gold,
      ink: WIND.yellow,
      inkIs: 'gloss',
      posts: WIND.orange,
    },
    detail,
  );
  // Windy corners: pinwheels in beds of flowers, with a windsock behind.
  for (const [index, [x, z]] of (
    [
      [-6, 5.9],
      [6, 5.9],
      [-6, -5.9],
      [6, -5.9],
    ] as const
  ).entries()) {
    part.add(
      'matte',
      lathe(
        [
          [0, 0.26],
          [1.0, 0.24],
          [1.04, 0.32],
          [1.13, 0.32],
          [1.15, 0],
        ],
        pick(detail, 28, 14, 8),
      ),
      { at: [x, 0, z], colour: (_, y) => (y > 0.3 ? WIND.cream : y > 0.2 ? '#5b7a3c' : WIND.sky) },
    );
    const facing = z > 0 ? -Math.sign(x) * 0.35 : Math.sign(x) * 0.3;
    pinwheel(part, [x, 0.2, z], 2.3, 0.85, facing, index, detail);
    if (detail === 2) continue;
    pinwheel(part, [x - 0.62, 0.2, z + 0.15], 1.45, 0.5, facing, index + 1, detail);
    pinwheel(part, [x + 0.62, 0.2, z + 0.15], 1.65, 0.55, facing, index + 2, detail);
    bush(part, [x, 0.12, z - 0.55], 0.62, '#4f9443', detail, WIND.cream);
    for (let bloom = 0; bloom < 7; bloom++) {
      const angle = (bloom / 7) * TURN;
      part.join(
        flower(
          {
            petals: 6,
            colour: cycle([WIND.yellow, WIND.orange, WIND.cream], bloom),
            eye: '#8a4a1f',
          },
          1,
        ),
        {
          at: [x + Math.sin(angle) * 0.86, 0.42, z + Math.cos(angle) * 0.8],
          turn: [0.3, angle, 0],
          size: 0.2,
        },
      );
    }
  }
  for (const side of [-1, 1]) {
    // A striped windsock blows out sideways.
    const [x, z] = [side * 6.6, 0];
    bar(part, 'gloss', [x, 0, z], [x, 4.6, z], 0.06, WIND.cream, detail);
    for (let band = 0; band < 5; band++)
      part.add(
        'cloth',
        new CylinderGeometry(
          0.29 - band * 0.035,
          0.325 - band * 0.035,
          0.42,
          pick(detail, 16, 9, 6),
          1,
          detail < 2,
        ),
        {
          at: [x - 0.03, 4.4 - band * band * 0.035, z - 0.3 - band * 0.41],
          turn: [-Math.PI / 2 - band * 0.12, 0, 0],
          colour: band % 2 ? WIND.cream : WIND.orange,
        },
      );
    cloud(
      part,
      [
        [side * 5.9, 0.42, -2.2, 0.55],
        [side * 6.2, 0.36, -2.85, 0.45],
        [side * 6.2, 0.34, -1.6, 0.42],
        [side * 5.95, 0.72, -2.5, 0.42],
      ],
      '#f4f8fa',
      detail,
    );
  }
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    ring: ring(detail),
    lift: lift(detail),
    'chair-0': chair(0, detail),
    'chair-1': chair(1, detail),
    'chair-2': chair(2, detail),
    'chair-3': chair(3, detail),
  }),
  shading: 0.5,
} satisfies ModelSource;
