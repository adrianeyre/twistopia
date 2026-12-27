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
  plaque,
  polar,
  stage,
  star,
  surroundings,
} from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import { cloud, halo, level, lights, nameBoard } from '../kit/swings.ts';

/** These follow the Ride's definition. */
const CHAIN = 4.75;
const PINS = 4.7;
const CHAIRS = 16;
const FLOOR = 0.35;
const TURN = Math.PI * 2;
/** The lattice ends here, and the great bird sits above it. */
const TOP = 43.5;

const AIR = {
  flame: '#e4572e',
  apricot: '#f6a04d',
  cream: '#fbf1dc',
  sky: '#5cb3df',
  deep: '#1f567f',
  navy: '#17324f',
  silver: '#d5dde4',
  canvas: '#efe0bd',
  wood: '#a9713c',
} as const;

/** One long feather that grows from the origin towards +Z, with its face up. */
function feather(
  long: number,
  wide: number,
  droop: number,
  colours: readonly [string, string],
  detail: Detail,
): Part {
  const part = new Part();
  for (const flip of [false, true])
    part.add(
      'gloss',
      sheet(
        pick(detail, 4, 2, 1),
        pick(detail, 12, 7, 3),
        (u, row) => {
          // More rows near the tip, so that it is round.
          const v = 1 - (1 - row) ** 1.7;
          const side = u * 2 - 1;
          const half =
            wide *
            (0.42 + 0.58 * Math.sin(Math.min(1, v * 1.08) * Math.PI * 0.62)) *
            (v > 0.86 ? Math.sqrt(Math.max(0, 1 - ((v - 0.86) / 0.14) ** 2)) : 1);
          return [
            side * half,
            0.1 * Math.sin(v * Math.PI) -
              droop * v * v -
              Math.abs(side) * half * 0.18 -
              (flip ? 0.015 : 0),
            long * v,
          ];
        },
        !flip,
      ),
      { colour: (_x, _y, z) => (z > long * 0.72 ? colours[1] : colours[0]) },
    );
  return part;
}

/** The great bird on top of the tower: a swift with its wings held wide. It flies towards +Z. */
function swift(detail: Detail): Part {
  const part = new Part();
  const body = blend(
    0.18,
    egg([0, 0, 0], [0.42, 0.4, 1.25]),
    egg([0, 0.14, 1.12], [0.34, 0.33, 0.42]),
    mirrored(limb([0.1, 0.0, -1.0], [0.52, 0.06, -2.1], 0.2, 0.03)),
  );
  part.add(
    'gloss',
    sculpt(body, [-0.8, -0.6, -2.3], [0.8, 0.7, 1.8], pick(detail, 0.11, 0.17, 0.32), (x, y, z) => {
      if (y < -0.08 && z > -0.9) return AIR.cream;
      return z > 0.9 && y < 0.12 && Math.abs(x) < 0.25 ? AIR.apricot : AIR.flame;
    }),
  );
  part.add(
    'gold',
    lathe(
      [
        [0.13, 0],
        [0.07, 0.2],
        [0, 0.42],
      ],
      pick(detail, 12, 8, 5),
    ),
    { at: [0, 0.12, 1.46], turn: [Math.PI / 2, 0, 0], colour: PAINT.gold },
  );
  for (const side of [-1, 1]) {
    if (detail < 2)
      part.add('gloss', blob(1), { at: [side * 0.27, 0.26, 1.3], size: 0.08, colour: '#17120e' });
    // Long curved wings, each a fan of feathers.
    const many = pick(detail, 11, 11, 6);
    for (let index = 0; index < many; index++) {
      const share = index / (many - 1);
      const wing = feather(
        1.0 + 1.35 * Math.sin((0.2 + share * 0.8) * Math.PI * 0.62),
        0.24,
        0.12,
        [index % 2 ? AIR.flame : '#cf4722', AIR.cream],
        detail === 0 ? 0 : detail,
      );
      part.join(wing, {
        at: [
          side * (0.25 + share * 2.6),
          0.18 + 0.5 * Math.sin(share * 2.2),
          0.55 - share * share * 0.9 + index * 0.004,
        ],
        turn: [0, Math.PI - side * (0.1 + share * 0.95), 0],
      });
    }
    part.add(
      'gloss',
      tube(
        [
          [side * 0.2, 0.2, 0.62],
          [side * 1.2, 0.55, 0.62],
          [side * 2.2, 0.68, 0.15],
          [side * 3.1, 0.62, -0.55],
        ],
        0.13,
        detail,
      ),
      { colour: AIR.apricot },
    );
  }
  return part;
}

/** The turning wheel, spread like the tail of a bird. Its middle is open, to go round the tower. */
function ring(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 56, 28, 14);
  around(CHAIRS, (angle, index) => {
    bar(
      part,
      'metal',
      polar(angle, 1.75, 0.08),
      polar(angle, PINS + 0.12, 0.08),
      0.06,
      AIR.silver,
      detail,
    );
    part.add('gloss', blob(detail, 12), {
      at: polar(angle, PINS, 0.01),
      size: [0.12, 0.1, 0.12],
      colour: AIR.navy,
    });
    lights(part, polar(angle, 1.95, 0.0), polar(angle, PINS, 0.0), 6, 0.05, detail);
    const plume = feather(
      3.5,
      0.62,
      0.55,
      [index % 2 ? AIR.flame : AIR.cream, index % 2 ? AIR.apricot : AIR.sky],
      detail,
    );
    part.join(plume, { at: polar(angle, 1.8, 1.02 + (index % 2) * 0.05), turn: [0, angle, 0] });
    part.join(feather(1.75, 0.42, 0.3, [AIR.apricot, AIR.cream], detail === 0 ? 1 : detail), {
      at: polar(angle + TURN / 32, 1.72, 1.32),
      turn: [0, angle + TURN / 32, 0],
    });
    bulbAt(part, polar(angle, 5.22, 0.44), detail);
  });
  level(part, 'gold', PINS, 0.05, 0.09, PAINT.gold, detail);
  level(part, 'metal', 3.2, 0.045, 0.09, AIR.silver, detail);
  // A collar with room for the tower inside it, even when the wheel leans.
  part.add(
    'gloss',
    lathe(
      [
        [1.68, -0.32],
        [1.95, -0.22],
        [1.98, 0.3],
        [1.86, 0.5],
        [1.84, 1.2],
        [1.96, 1.32],
        [1.92, 1.48],
        [1.68, 1.52],
      ],
      sides,
    ),
    {
      colour: (_, y) => (y > 1.1 ? AIR.apricot : AIR.deep),
    },
  );
  part.add(
    'gloss',
    lathe(
      [
        [1.66, 1.5],
        [1.66, -0.32],
      ],
      sides,
    ),
    { colour: AIR.navy },
  );
  level(part, 'gold', 1.98, 0.045, -0.12, PAINT.gold, detail);
  halo(part, 2.02, 0.1, 24, 0.055, detail);
  return part;
}

const bulbAt = (part: Part, at: Point, detail: Detail) => {
  if (detail < 2) part.add('bulb', new SphereGeometry(0.075, 7, 5), { at, colour: PAINT.bulb });
};

/** The carriage that climbs the tower on rollers, with the wheel turning round it. */
function lift(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 40, 20, 10);
  for (const [y, wide] of [
    [-0.62, 1.52],
    [1.75, 1.5],
  ] as const) {
    part.add(
      'gloss',
      lathe(
        [
          [1.36, y - 0.16],
          [wide, y - 0.13],
          [wide, y + 0.13],
          [1.36, y + 0.16],
        ],
        sides,
      ),
      { colour: AIR.apricot },
    );
    part.add(
      'metal',
      lathe(
        [
          [1.36, y + 0.16],
          [1.36, y - 0.16],
        ],
        sides,
      ),
      { colour: AIR.navy },
    );
  }
  around(8, (angle) =>
    bar(
      part,
      'metal',
      polar(angle, 1.44, -0.6),
      polar(angle, 1.44, 1.75),
      0.055,
      AIR.silver,
      detail,
    ),
  );
  return part;
}

/** A flying seat with canvas wings on wooden ribs. The origin is the pin, and it faces -Z. */
function chair(cloth: readonly [string, string], detail: Detail): Part {
  const part = new Part();
  chains(part, { seat: -CHAIN + 0.24, width: 0.58, front: 0.12, back: 0.17 }, detail);
  const seat = new Part();
  bucket(seat, { width: 0.6, colour: cloth[0], trim: PAINT.gold, back: 0.62 }, detail);
  for (const side of [-1, 1]) {
    const spot = (u: number, v: number): Point => {
      // From the shoulder out to the tip, and from its front edge to its scalloped back edge.
      const out = 0.24 + u * 1.12;
      const deep = 0.62 * (1 - u * 0.62) * (1 + 0.16 * Math.abs(Math.sin(u * Math.PI * 4)) * v);
      return [
        side * out,
        0.52 + 0.2 * Math.sin(u * 1.9) - v * deep,
        0.33 + 0.1 * u + v * 0.1 + 0.05 * Math.sin(v * Math.PI),
      ];
    };
    for (const flip of [false, true])
      seat.add(
        'cloth',
        sheet(
          pick(detail, 16, 8, 3),
          pick(detail, 5, 3, 1),
          (u, v) => {
            const [x, y, z] = spot(u, v);
            return [x, y, z + (flip ? 0.012 : 0)];
          },
          side > 0 === flip,
        ),
        { colour: (x) => (Math.abs(x) > 0.95 ? cloth[1] : cycle([cloth[0], AIR.cream], 0)) },
      );
    if (detail === 2) continue;
    seat.add('wood', tube([spot(0, 0), spot(0.35, 0), spot(0.7, 0), spot(1, 0)], 0.022, 1), {
      colour: AIR.wood,
    });
    const behind = (u: number, v: number): Point => {
      const [x, y, z] = spot(u, v);
      return [x, y, z + 0.022];
    };
    for (const u of [0.18, 0.62, 0.82])
      seat.add(
        'wood',
        tube([behind(u, 0), behind(u, 0.33), behind(u, 0.66), behind(u, 0.98)], 0.014, 1),
        {
          colour: AIR.wood,
        },
      );
    seat.add('gloss', new CylinderGeometry(0.1, 0.1, 0.02, 18), {
      at: [spot(0.38, 0.4)[0], spot(0.38, 0.4)[1], spot(0.38, 0.4)[2] + 0.02],
      turn: [Math.PI / 2, 0, 0],
      colour: AIR.cream,
    });
    seat.add('gloss', plaque(star(5, 0.085, 0.036), 0.03, 1), {
      at: [spot(0.38, 0.4)[0], spot(0.38, 0.4)[1], spot(0.38, 0.4)[2] + 0.03],
      colour: AIR.navy,
    });
  }
  if (detail < 2) {
    seat.add('cloth', rounded([0.48, 0.05, 0.36], 0.02, 1), {
      at: [0, -0.02, -0.03],
      colour: AIR.wood,
    });
    // A small wooden propeller on the back, for luck.
    for (const lean of [0.5, 0.5 + Math.PI])
      seat.add('wood', new SphereGeometry(1, 8, 6), {
        at: [Math.sin(lean) * -0.13, 0.32 + Math.cos(lean) * 0.13, 0.37],
        turn: [0, 0, lean],
        size: [0.035, 0.14, 0.016],
        colour: '#c98f52',
      });
    seat.add('gold', blob(1), { at: [0, 0.32, 0.385], size: 0.036, colour: PAINT.gold });
  }
  part.join(seat, { at: [0, -CHAIN, 0] });
  return part;
}

/** The lattice tower, in bands of colour, with an art deco foot. */
function tower(part: Part, detail: Detail): void {
  const sides = pick(detail, 40, 20, 10);
  part.add(
    'gloss',
    lathe(
      [
        [1.66, FLOOR],
        [1.66, 0.6],
        [1.5, 0.68],
        [1.5, 1.5],
        [1.4, 1.58],
        [1.4, 2.6],
        [1.28, 2.7],
        [1.28, 3.5],
        [1.1, 3.62],
      ],
      sides,
    ),
    {
      colour: (_, y) =>
        y < 0.64 ? PAINT.gold : y < 1.54 ? AIR.deep : y < 2.65 ? AIR.sky : AIR.cream,
    },
  );
  around(8, (angle) => {
    // Tall fins, as on buildings of the first days of flying.
    part.add('gloss', rounded([0.16, 2.9, 0.3], 0.05, detail), {
      at: polar(angle, 1.42, 1.85),
      turn: [0, angle, 0],
      colour: AIR.cream,
    });
    if (detail === 2) return;
    part.add('gold', blob(1), { at: polar(angle, 1.42, 3.36), size: 0.11, colour: PAINT.gold });
    lights(part, polar(angle, 1.59, 0.7), polar(angle, 1.59, 3.2), 8, 0.042, detail);
  });
  halo(part, 1.72, 0.52, 20, 0.045, detail);
  const legs = 6;
  const [low, bay] = [3.4, 2.05];
  const bays = Math.round((TOP - low) / bay);
  const step = (TOP - low) / bays;
  const REACH = 1.1;
  part.add('metal', new CylinderGeometry(0.34, 0.34, TOP - low, pick(detail, 14, 8, 5), 1, true), {
    at: [0, (TOP + low) / 2, 0],
    colour: AIR.silver,
  });
  for (let index = 0; index < bays; index++) {
    const [y0, y1] = [low + index * step, low + (index + 1) * step];
    const colour = Math.floor(index / 2) % 2 ? AIR.cream : AIR.flame;
    around(legs, (angle, leg) => {
      const next = angle + TURN / legs;
      const thin = detail === 0 ? 1 : 2;
      bar(part, 'gloss', polar(angle, REACH, y0), polar(angle, REACH, y1), 0.085, colour, thin);
      if (detail === 2) return;
      const flip = (index + leg) % 2;
      bar(
        part,
        'gloss',
        polar(flip ? angle : next, REACH, y0),
        polar(flip ? next : angle, REACH, y1),
        0.04,
        colour,
        2,
      );
      bar(part, 'gloss', polar(angle, REACH, y0), polar(next, REACH, y0), 0.045, colour, 2);
      if (leg % 2 === 0) bulbAt(part, polar(angle, REACH + 0.1, y0 + step / 2), detail);
    });
  }
  // The top: a stepped crown, a ring of lamps, and the bird over a puff of cloud.
  part.add(
    'gloss',
    lathe(
      [
        [0, TOP - 0.1],
        [1.3, TOP - 0.1],
        [1.45, TOP + 0.1],
        [1.45, TOP + 0.35],
        [1.1, TOP + 0.45],
        [1.1, TOP + 0.8],
        [0.7, TOP + 0.9],
        [0.55, TOP + 1.3],
        [0, TOP + 1.35],
      ],
      sides,
    ),
    {
      colour: (_, y) => (y > TOP + 0.4 ? AIR.apricot : AIR.deep),
    },
  );
  halo(part, 1.5, TOP + 0.22, 18, 0.09, detail);
  cloud(
    part,
    [
      [0, TOP + 1.35, 0, 0.75],
      [0.6, TOP + 1.25, 0.25, 0.5],
      [-0.62, TOP + 1.25, 0.1, 0.52],
      [0.1, TOP + 1.25, -0.6, 0.5],
      [-0.1, TOP + 1.2, 0.62, 0.48],
    ],
    '#f6fafc',
    detail,
  );
  bar(part, 'metal', [0, TOP + 1.3, 0], [0, TOP + 2.75, 0.1], 0.09, AIR.silver, detail);
  part.join(swift(detail), { at: [0, TOP + 2.95, 0], turn: [-0.18, 0.35, 0.14], size: 1.25 });
}

/** A little biplane, for the flower beds. It faces +Z. */
function biplane(colour: string, detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    lathe(
      [
        [0, -0.95],
        [0.07, -0.9],
        [0.2, -0.2],
        [0.25, 0.35],
        [0.22, 0.55],
        [0, 0.62],
      ],
      pick(detail, 18, 10, 6),
    ),
    { turn: [Math.PI / 2, 0, 0], colour },
  );
  for (const [y, z] of [
    [-0.16, 0.12],
    [0.36, 0.22],
  ] as const)
    part.add('gloss', rounded([2.1, 0.05, 0.42], 0.02, detail), {
      at: [0, y, z],
      colour: AIR.cream,
    });
  part.add('gloss', rounded([0.8, 0.04, 0.26], 0.015, detail), {
    at: [0, 0.02, -0.82],
    colour: AIR.cream,
  });
  part.add('gloss', rounded([0.04, 0.36, 0.28], 0.015, detail), { at: [0, 0.18, -0.84], colour });
  if (detail === 2) return part;
  for (const x of [-0.8, 0.8])
    for (const z of [0.02, 0.3])
      bar(part, 'metal', [x, -0.16, z], [x, 0.36, z + 0.05], 0.014, AIR.silver, 1);
  for (const lean of [0.7, 0.7 + Math.PI])
    part.add('wood', new SphereGeometry(1, 8, 6), {
      at: [Math.sin(lean) * -0.2, Math.cos(lean) * 0.2, 0.66],
      turn: [0, 0, lean],
      size: [0.05, 0.22, 0.02],
      colour: AIR.wood,
    });
  part.add('gold', blob(1), { at: [0, 0, 0.67], size: 0.06, colour: PAINT.gold });
  return part;
}

function base(detail: Detail): Part {
  const part = new Part();
  stage(part, 5.75, FLOOR, { edge: AIR.deep, floor: '#c19a6b' }, detail);
  level(part, 'gold', 5.82, 0.035, FLOOR - 0.04, PAINT.gold, detail);
  halo(part, 5.87, 0.16, 48, 0.045, detail);
  if (detail < 2)
    // A compass rose is laid in the floor.
    for (const [points, long, colour, lift_] of [
      [8, 3.2, AIR.sky, 0.004],
      [4, 3.9, AIR.flame, 0.012],
    ] as const)
      part.add('gloss', plaque(star(points, long, 1.75), 0.012, 1), {
        at: [0, FLOOR + lift_, 0],
        turn: [-Math.PI / 2, 0, 0],
        colour,
      });
  tower(part, detail);
  surroundings(
    part,
    { halfWidth: 8.7, halfDepth: 8.7, entrance: -3, exit: 3, top: FLOOR, until: 5.65, round: 5.75 },
    detail,
  );
  // A runway goes round the deck, with lamps along its edges.
  part.add(
    'matte',
    lathe(
      [
        [8.0, 0.02],
        [8.0, 0.07],
        [7, 0.07],
        [5.75, 0.07],
      ],
      pick(detail, 72, 36, 16),
    ),
    { colour: '#6f7780' },
  );
  around(pick(detail, 26, 26, 0), (angle) => {
    const half = 0.075;
    part.add(
      'matte',
      sheet(4, 1, (u, v) => polar(angle + (u - 0.5) * 2 * half, 6.75 + v * 0.18, 0.078), true),
      { colour: AIR.cream },
    );
  });
  halo(part, 7.9, 0.1, 36, 0.055, detail);
  nameBoard(
    part,
    'SKY FLYER',
    {
      at: [0, 1.66, 8.7],
      high: 0.4,
      board: AIR.deep,
      trim: PAINT.gold,
      ink: AIR.cream,
      inkIs: 'gloss',
      posts: AIR.flame,
    },
    detail,
  );
  // Gilded wings spread from the top of the sign.
  if (detail < 2)
    for (const side of [-1, 1])
      for (let index = 0; index < 6; index++)
        part.join(feather(1.25 - index * 0.13, 0.1, 0.05, [PAINT.gold, AIR.cream], 1), {
          at: [side * 0.12, 2.24 + index * 0.075, 8.72 - index * 0.012],
          turn: [-Math.PI / 2 + Math.PI / 2, side * (Math.PI / 2), 0],
        });

  // Small biplanes on poles, circling over beds of flowers.
  for (const [index, [x, z]] of (
    [
      [-7.35, 7.35],
      [7.35, 7.35],
      [-7.4, -7.4],
    ] as const
  ).entries()) {
    part.add(
      'matte',
      lathe(
        [
          [0, 0.24],
          [0.95, 0.22],
          [1.0, 0.3],
          [1.08, 0.3],
          [1.1, 0],
        ],
        pick(detail, 26, 14, 8),
      ),
      { at: [x, 0, z], colour: (_, y) => (y > 0.27 ? AIR.cream : '#7a8a96') },
    );
    bush(
      part,
      [x, 0.12, z],
      0.85,
      '#4f8f45',
      detail,
      cycle([AIR.apricot, AIR.cream, AIR.flame], index),
    );
    bar(part, 'metal', [x, 0.3, z], [x, 2.35, z], 0.035, AIR.silver, detail);
    part.join(biplane(cycle([AIR.flame, AIR.sky, AIR.apricot], index), detail), {
      at: [x, 2.5, z],
      turn: [-0.2, x * z > 0 ? 0.8 : -0.9, 0.25],
      size: 0.95,
    });
  }
  // A small control tower for whoever works the Ride.
  const [cx, cz] = [7.3, -7.3];
  const eight = pick(detail, 8, 8, 6);
  part.add(
    'gloss',
    lathe(
      [
        [0.75, 0],
        [0.75, 0.3],
        [0.58, 0.36],
        [0.52, 2.2],
        [0.9, 2.45],
        [0.9, 2.6],
      ],
      eight,
    ),
    { at: [cx, 0, cz], colour: AIR.cream },
  );
  part.add(
    'glass',
    lathe(
      [
        [0.88, 2.6],
        [0.98, 3.35],
      ],
      eight,
    ),
    { at: [cx, 0, cz], colour: '#a9d6e6' },
  );
  part.add(
    'gloss',
    lathe(
      [
        [1.12, 3.33],
        [1.12, 3.45],
        [0.4, 3.72],
        [0, 3.76],
      ],
      eight,
    ),
    { at: [cx, 0, cz], colour: AIR.flame },
  );
  if (detail < 2) {
    around(8, (angle) =>
      bar(
        part,
        'gloss',
        [cx + Math.sin(angle) * 0.9, 2.55, cz + Math.cos(angle) * 0.9],
        [cx + Math.sin(angle) * 1.0, 3.38, cz + Math.cos(angle) * 1.0],
        0.035,
        AIR.cream,
        1,
      ),
    );
    part.add('gloss', rounded([0.5, 1.15, 0.08], 0.03, 1), {
      at: [cx - 0.4, 0.62, cz + 0.42],
      turn: [0, -0.785, 0],
      colour: AIR.deep,
    });
    bar(part, 'metal', [cx, 3.7, cz], [cx, 4.6, cz], 0.025, AIR.silver, 1);
    bulbAt(part, [cx, 4.65, cz], detail);
  }
  // Old leather luggage waits by the way out.
  for (const [x, y, z, w, h, turn, colour] of [
    [5.55, 0.33, 8.05, 0.95, 0.62, 0.15, '#8a4f2a'],
    [5.6, 0.82, 8.05, 0.75, 0.34, -0.1, '#b98148'],
    [-5.6, 0.36, 8.05, 0.85, 0.7, -0.15, AIR.deep],
  ] as const) {
    const bag = new Part();
    bag.add('gloss', rounded([w, h, 0.36], 0.06, detail), { colour });
    if (detail < 2) {
      for (const sx of [-w * 0.28, w * 0.28])
        bag.add('gloss', rounded([0.07, h + 0.02, 0.385], 0.015, 1), {
          at: [sx, 0, 0],
          colour: '#5a3218',
        });
      bag.add('gold', rounded([0.1, 0.07, 0.03], 0.01, 1), {
        at: [0, h * 0.2, 0.19],
        colour: PAINT.gold,
      });
      bag.add(
        'gloss',
        tube(
          [
            [-0.12, h / 2, 0],
            [-0.08, h / 2 + 0.08, 0],
            [0.08, h / 2 + 0.08, 0],
            [0.12, h / 2, 0],
          ],
          0.02,
          1,
        ),
        { colour: '#5a3218' },
      );
    }
    part.join(bag, { at: [x, y, z], turn: [0, turn, 0] });
  }
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    ring: ring(detail),
    lift: lift(detail),
    'chair-0': chair([AIR.flame, AIR.apricot], detail),
    'chair-1': chair([AIR.sky, AIR.deep], detail),
  }),
  shading: 0.45,
} satisfies ModelSource;
