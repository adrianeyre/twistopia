import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import flume from '../../../src/simulation/content/rides/log-flume.json' with { type: 'json' };
import { cutout, polygon, soft } from '../kit/buildings.ts';
import {
  PAINT,
  archway,
  bar,
  barrel,
  beam,
  bulb,
  fenceRound,
  finial,
  lantern,
  rounded,
  sheet,
} from '../kit/fairground.ts';
import { bumps, bush, fern, land, rock, scatter, tree, tufts } from '../kit/landscape.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { BARK, gable, log, platform, posts, sawn } from '../kit/rustic.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import {
  WATER,
  bowWave,
  conveyor,
  foamParts,
  runs,
  sprayParts,
  surface,
  trestles,
  trough,
  waterway,
} from '../kit/waterways.ts';

type Point = [number, number, number];

const HALF: Point = [17.7, 0, 8.7];
const [WAY_IN, WAY_OUT] = [-13.5, -4.5];
const LEVEL = 0.8;
const DECK = 1;
/** The mill pond that boats plunge into. */
const POND = { x: 0.7, z: 2.4, across: 4.2, along: 3.2 } as const;
const inPond = (x: number, z: number, size = 1) =>
  (Math.abs(x - POND.x) / (POND.across * size)) ** 3 +
    (Math.abs(z - POND.z) / (POND.along * size)) ** 3 <
  1;
const pondEdge = (turn: number, size: number): readonly [number, number] => {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const out = (Math.abs(c) ** 3 + Math.abs(s) ** 3) ** (-1 / 3) * size;
  return [POND.x + c * out * POND.across, POND.z + s * out * POND.along];
};
const MILL = { x: -9, z: -2, width: 6.6, depth: 4.4, wall: 3.2, ridge: 5.4 } as const;

/** A hollowed-out log with four seats, one behind another. The top of the water is at 0. */
function boat(kind: number, detail: Detail): Part {
  const part = new Part();
  const { length, width, seats } = flume.motion.boat;
  const [half, wide] = [length / 2, width / 2];
  const [rim, keel] = [0.6, -0.3];
  /** The floor is above the water, or the water would show inside. */
  const floor = 0.04;
  const [rows, sides] = [pick(detail, 20, 12, 5), pick(detail, 14, 9, 5)];
  /** `u` runs round the hull from rim to rim, and `v` from the front to the back. */
  const hull = (u: number, v: number, thin: number): Point => {
    const along = v * 2 - 1;
    const nose = Math.max(0, -along - 0.62) / 0.38;
    const narrow = 1 - 0.32 * nose ** 2;
    const turn = Math.PI * (1.13 - 0.13 * nose) * (u - 0.5);
    const lift = 0.26 * nose ** 2;
    const bark = 1 + (thin ? 0 : 0.035 * Math.sin(u * 40 + kind) * Math.sin(v * 9 + u * 6));
    return [
      Math.sin(turn) * (wide - thin) * narrow * bark,
      Math.max(thin ? floor : keel, rim - 0.12 - Math.cos(turn) * (rim - keel) * bark + thin) +
        lift * (0.4 + 0.6 * Math.cos(turn)) +
        (Math.abs(u - 0.5) > 0.49 ? 0.02 : 0),
      along * half,
    ];
  };
  const bark = BARK[kind % 3] as string;
  part.add(
    'wood',
    sheet(sides, rows, (u, v) => hull(u, v, 0)),
    {
      colour: (x, y, z) =>
        Math.sin(x * 21 + z * 3 + kind) * Math.sin(z * 5 + y * 13) > 0.35 ? '#5b3b24' : bark,
    },
  );
  part.add(
    'wood',
    sheet(sides, rows, (u, v) => hull(u, v, 0.09), true),
    { colour: '#c69a63' },
  );
  for (const side of [0, 1]) {
    // The sawn edge between the bark and the inside.
    part.add(
      'wood',
      sheet(1, rows, (u, v) => hull(side, v, side ? 0.09 * (1 - u) : 0.09 * u), true),
      { colour: '#dcb27a' },
    );
  }
  // Both ends are closed with sawn wood.
  for (const end of [0, 1]) {
    const middle: Point = end ? [0, 0.14, half] : [0, 0.36, -half];
    const face = (u: number, v: number): Point => {
      const [x, y, z] = hull(u, end, 0);
      return [
        middle[0] + (x - middle[0]) * v,
        middle[1] + (y - middle[1]) * v,
        z + (end ? 1 : -1) * 0.09 * (1 - v) ** 2,
      ];
    };
    part.add('wood', sheet(sides, pick(detail, 6, 3, 1), face, end === 1), {
      colour: (x, y) => (Math.sin(Math.hypot(x, y - middle[1]) * 58) > 0.2 ? '#dcb27a' : '#c08d54'),
    });
  }
  const paint = [PAINT.red, PAINT.yellow, PAINT.teal][kind % 3] as string;
  for (const at of [0.2, 0.93]) {
    part.add(
      'gloss',
      sheet(sides, 1, (u, v) => {
        const [x, y, z] = hull(u, at + v * 0.035, -0.018);
        return [x, y, z];
      }),
      { colour: paint },
    );
  }
  for (const { y, z } of seats) {
    part.add('gloss', rounded([0.62, 0.1, 0.42], 0.04, detail), {
      at: [0, y - 0.05, z + 0.02],
      colour: PAINT.darkRed,
    });
    part.add('gloss', rounded([0.56, 0.36, 0.08], 0.03, detail), {
      at: [0, y + 0.2, z + 0.27],
      turn: [0.12, 0, 0],
      colour: PAINT.darkRed,
    });
    if (detail === 2) continue;
    part.box('wood', [0.56, 0.24, 0.3], { at: [0, y - 0.2, z + 0.02], colour: '#8a5f37' });
    for (const side of [-1, 1]) {
      // A handle beside every seat.
      bar(
        part,
        'metal',
        [side * (wide - 0.1), rim - 0.05, z - 0.3],
        [side * (wide - 0.1), rim + 0.05, z - 0.16],
        0.018,
        PAINT.steel,
        detail,
      );
      bar(
        part,
        'metal',
        [side * (wide - 0.1), rim + 0.05, z - 0.16],
        [side * (wide - 0.1), rim - 0.05, z - 0.02],
        0.018,
        PAINT.steel,
        detail,
      );
    }
  }
  if (detail < 2) {
    // The stub of a branch, with two leaves that are still growing.
    part.add('wood', new CylinderGeometry(0.07, 0.1, 0.24, 8), {
      at: [(kind % 2 ? 1 : -1) * 0.56, 0.36, -0.98],
      turn: [0, 0, (kind % 2 ? -1 : 1) * 0.95],
      colour: bark,
    });
    fern(part, [(kind % 2 ? 1 : -1) * 0.64, 0.44, -0.98], 0.2, detail, { wide: 0.5 });
    // A brass number plate on the bow, and a lamp.
    part.add('gold', new CylinderGeometry(0.13, 0.13, 0.03, 18), {
      at: [0, 0.42, -half - 0.08],
      turn: [Math.PI / 2, 0, 0],
      colour: PAINT.gold,
    });
    bulb(part, [0, 0.42, -half - 0.1], 0.07, detail);
  }
  return part;
}

/** A toothed saw blade that stands upright and turns about Z. */
function saw(detail: Detail): Part {
  const part = new Part();
  const teeth = pick(detail, 28, 18, 10);
  const outline = Array.from({ length: teeth * 2 }, (_, index) => {
    const turn = ((index + (index % 2 ? 0.7 : 0)) / (teeth * 2)) * Math.PI * 2;
    const out = index % 2 ? 1.02 : 0.88;
    return [Math.cos(turn) * out, Math.sin(turn) * out] as const;
  });
  part.add('metal', cutout(polygon(outline), 0.05, detail), {
    at: [0, 0, -0.025],
    colour: '#b9c1c8',
  });
  part.add('metal', new CylinderGeometry(0.62, 0.62, 0.07, pick(detail, 30, 16, 8)), {
    turn: [Math.PI / 2, 0, 0],
    colour: '#9aa4ad',
  });
  part.add('gloss', new CylinderGeometry(0.24, 0.24, 0.12, pick(detail, 20, 12, 6)), {
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.red,
  });
  if (detail === 2) return part;
  for (let hole = 0; hole < 5; hole++) {
    const turn = (hole / 5) * Math.PI * 2;
    part.add('matte', new CylinderGeometry(0.08, 0.08, 0.08, 10), {
      at: [Math.cos(turn) * 0.43, Math.sin(turn) * 0.43, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: '#4c5258',
    });
  }
  return part;
}

/** A water wheel with paddles, that turns about X. */
function wheel(detail: Detail): Part {
  const part = new Part();
  const [radius, wide, paddles] = [1.55, 0.8, pick(detail, 14, 10, 8)];
  for (const side of [-1, 1]) {
    for (const [out, thick] of [
      [radius - 0.12, 0.09],
      [radius * 0.62, 0.05],
    ] as const) {
      part.add(
        'wood',
        new TorusGeometry(out, thick, pick(detail, 6, 4, 3), pick(detail, 42, 20, 10)),
        { at: [(side * wide) / 2, 0, 0], turn: [0, Math.PI / 2, 0], colour: '#7a5233' },
      );
    }
  }
  for (let paddle = 0; paddle < paddles; paddle++) {
    const turn = (paddle / paddles) * Math.PI * 2;
    const place = (out: number, x: number): Point => [
      x,
      Math.cos(turn) * out,
      Math.sin(turn) * out,
    ];
    part.box('wood', [wide, 0.46, 0.05], {
      at: place(radius - 0.08, 0),
      turn: [turn, 0, 0],
      colour: '#a9774a',
      vary: 0.12,
    });
    if (paddle % 2 && detail > 0) continue;
    for (const side of [-1, 1]) {
      beam(
        part,
        place(0.1, (side * wide) / 2),
        place(radius - 0.1, (side * wide) / 2),
        0.08,
        '#8a5f37',
      );
    }
  }
  part.add('metal', new CylinderGeometry(0.16, 0.16, wide + 0.5, pick(detail, 14, 8, 6)), {
    turn: [0, 0, Math.PI / 2],
    colour: PAINT.iron,
  });
  return part;
}

/** The sawmill: board walls, a shingle roof, a hoist and lit windows. */
function mill(part: Part, detail: Detail): void {
  const { x, z, width, depth, wall, ridge } = MILL;
  const [left, right, front, back] = [x - width / 2, x + width / 2, z + depth / 2, z - depth / 2];
  // Stone footing.
  part.box('matte', [width + 0.2, 0.7, depth + 0.2], { at: [x, 0.3, z], colour: '#8d867a' }, 0.6);
  const board = pick(detail, 0.32, 0.66, 9);
  const boards = Math.max(1, Math.round(width / board));
  for (let index = 0; index < boards; index++) {
    const at = left + ((index + 0.5) / boards) * width;
    for (const [side, face] of [
      [front, 0.03],
      [back, -0.03],
    ] as const) {
      part.box('wood', [width / boards - 0.02, wall - 0.5, 0.08], {
        at: [at, 0.55 + (wall - 0.5) / 2, side + face],
        colour: '#b07a48',
        vary: 0.13,
      });
    }
  }
  const deep = Math.max(1, Math.round(depth / board));
  for (let index = 0; index < deep; index++) {
    const share = (index + 0.5) / deep;
    // Boards on the ends run up into the gable.
    const top = wall + (ridge - wall) * (1 - Math.abs(share * 2 - 1)) - (detail === 2 ? 0 : 0.12);
    for (const side of [left - 0.03, right + 0.03]) {
      part.box('wood', [0.08, top - 0.5, depth / deep - 0.02], {
        at: [side, 0.5 + (top - 0.5) / 2, back + share * depth],
        colour: '#a56f40',
        vary: 0.13,
      });
    }
  }
  const [out, over] = [0.45, 0.4];
  const low = wall - ((ridge - wall) / (depth / 2)) * out;
  gable(
    part,
    {
      left: left - over,
      right: right + over,
      front: front + out,
      back: back - out,
      eave: low,
      ridge: ridge + 0.05,
      colour: '#7d4a35',
      rows: 11,
    },
    detail,
  );
  beam(part, [left - over, ridge + 0.1, z], [right + over, ridge + 0.1, z], 0.16, PAINT.darkOak);
  for (const [px, pz] of [
    [left, front],
    [right, front],
    [left, back],
    [right, back],
  ] as const) {
    beam(part, [px, 0, pz], [px, wall, pz], 0.24, PAINT.darkOak);
  }
  // A wide doorway with the saw inside, and a lit window on each side of it.
  part.box('matte', [2.6, 2, 0.06], { at: [x, 1.65, front + 0.06], colour: '#2b2019' });
  for (const side of [-1, 1]) {
    beam(
      part,
      [x + side * 1.36, 0.65, front + 0.12],
      [x + side * 1.36, 2.72, front + 0.12],
      0.17,
      PAINT.cream,
    );
    const at = x + side * 2.35;
    part.add('bulb', soft([0.95, 0.95, 0.06], 0.02, detail), {
      at: [at, 1.95, front + 0.07],
      colour: '#ffc766',
    });
    if (detail === 2) continue;
    for (const [dx, dy, w, h] of [
      [0, 0.52, 1.2, 0.12],
      [0, -0.52, 1.3, 0.12],
      [-0.53, 0, 0.12, 1.1],
      [0.53, 0, 0.12, 1.1],
      [0, 0, 0.05, 1],
      [0, 0, 1, 0.05],
    ] as const) {
      part.box('gloss', [w, h, 0.09], {
        at: [at + dx, 1.95 + dy, front + 0.1],
        colour: PAINT.cream,
      });
    }
    part.box('wood', [1.2, 0.22, 0.26], { at: [at, 1.27, front + 0.2], colour: '#8a5f37' });
    bush(part, [at - 0.28, 1.3, front + 0.2], 0.2, detail, undefined, '#e4574a');
    bush(part, [at + 0.28, 1.3, front + 0.2], 0.2, detail, undefined, '#f2b632');
  }
  beam(part, [x - 1.6, 2.8, front + 0.12], [x + 1.6, 2.8, front + 0.12], 0.2, PAINT.cream);
  // The saw bench: a log on rollers, half cut.
  part.box('wood', [2.3, 0.14, 0.8], { at: [x, 1.05, front + 0.45], colour: '#8a5f37' });
  for (const side of [-0.95, 0.95]) {
    beam(part, [x + side, 0, front + 0.45], [x + side, 1, front + 0.45], 0.14, '#6b4527');
  }
  log(part, [x - 0.75, 1.3, front + 0.45], 0.9, 0.19, 0, detail);
  // A steel chimney with a cowl, and a hoist over the end wall.
  part.add('metal', new CylinderGeometry(0.2, 0.2, 1.7, pick(detail, 16, 8, 6)), {
    at: [left + 1.2, ridge + 0.3, z - 0.7],
    colour: '#6c747b',
  });
  part.add('metal', new CylinderGeometry(0.06, 0.34, 0.24, pick(detail, 16, 8, 6)), {
    at: [left + 1.2, ridge + 1.35, z - 0.7],
    colour: '#555c63',
  });
}

/** A carved bear in a check shirt, who holds up an axe and waves the logs in. */
function bear(part: Part, [x, y, z]: Point, turn: number, detail: Detail): void {
  const form = blend(
    0.12,
    egg([0, 0.95, 0], [0.5, 0.62, 0.42]),
    ball([0, 1.86, 0.03], 0.36),
    egg([0, 1.76, 0.32], [0.17, 0.14, 0.18]),
    mirrored(ball([0.27, 2.17, -0.02], 0.12)),
    mirrored(limb([0.24, 0.5, 0.02], [0.28, 0.1, 0.06], 0.21, 0.18)),
    mirrored(egg([0.28, 0.06, 0.16], [0.17, 0.1, 0.25])),
    limb([0.42, 1.32, 0], [0.86, 1.72, 0.12], 0.17, 0.14),
    ball([0.92, 1.8, 0.14], 0.17),
    limb([-0.42, 1.3, 0.02], [-0.66, 0.95, 0.3], 0.17, 0.14),
    ball([-0.68, 0.92, 0.36], 0.17),
  );
  const shape = sculpt(
    form,
    [-1, -0.1, -0.6],
    [1.2, 2.4, 0.7],
    pick(detail, 0.065, 0.11, 0.2),
    (px, py, pz) => {
      const isEye = Math.hypot(Math.abs(px) - 0.13, py - 1.95, pz - 0.34) < 0.055;
      const isNose = Math.hypot(px, py - 1.84, pz - 0.48) < 0.08;
      if (isEye || isNose) return '#1f1712';
      if (py > 1.6 && pz > 0.2 && Math.hypot(px, py - 1.76) < 0.17) return '#d9b184';
      const isShirt = py > 0.62 && py < 1.55 && Math.hypot(px - 0.92, py - 1.8) > 0.24;
      if (isShirt && Math.hypot(px + 0.68, py - 0.92, pz - 0.36) > 0.22) {
        const checks = Math.sin(px * 26) * Math.sin(py * 26);
        return checks > 0.25 ? '#7d1a1c' : checks < -0.25 ? '#2a1a1a' : PAINT.red;
      }
      return '#8a5a35';
    },
  );
  const own = new Part();
  own.add('matte', shape);
  bar(own, 'wood', [-0.72, 0.1, 0.42], [-0.62, 1.95, 0.36], 0.045, '#c89a63', detail);
  own.add(
    'metal',
    cutout(
      polygon([
        [0, -0.12],
        [0.34, -0.26],
        [0.42, 0],
        [0.34, 0.24],
        [0, 0.12],
      ]),
      0.07,
      detail,
    ),
    { at: [-0.62, 1.78, 0.33], turn: [0, Math.PI * 0.95, 0], colour: '#c3cad0' },
  );
  own.add('gloss', new CylinderGeometry(0.3, 0.36, 0.2, pick(detail, 18, 10, 6)), {
    at: [0, 2.2, -0.02],
    colour: PAINT.red,
  });
  own.add('cloth', new SphereGeometry(0.09, 8, 6), { at: [0, 2.34, -0.02], colour: PAINT.cream });
  part.join(own, { at: [x, y, z], turn: [0, turn, 0], size: 1.05 });
}

function pond(part: Part, detail: Detail): void {
  const sides = pick(detail, 60, 32, 16);
  part.add(
    'water',
    sheet(sides, pick(detail, 5, 3, 1), (u, v) => {
      const [x, z] = pondEdge(u * Math.PI * 2, v);
      return [x, LEVEL - 0.005, z];
    }),
    { colour: WATER.deep },
  );
  // Boulders all round, but not where the boats come and go.
  const stones = pick(detail, 40, 28, 16);
  for (let index = 0; index < stones; index++) {
    const [x, z] = pondEdge((index / stones) * Math.PI * 2, 1.05);
    const isGap = Math.abs(z - POND.z) < 1.5;
    const size = 0.42 + random() * 0.16;
    if (!isGap) rock(part, [x, 0.55 + random() * 0.1, z], [size * 1.15, size * 1.1, size], detail);
    rock(part, [x, 0.12, z], [size * 1.2, isGap ? 0.42 : 0.6, size * 1.2], detail, [
      '#7d776b',
      '#948d80',
    ]);
  }
}

/** The roof over the place where people get in, and the sign on the front of it. */
function shelter(part: Part, detail: Detail): void {
  const [left, right, front, back, eave, ridge] = [-13.4, -5.6, 6.5, 0.95, 3.75, 5.1];
  posts(
    part,
    [left + 0.35, (left + right) / 2, right - 0.35],
    [back + 0.25, front - 0.35],
    { top: eave },
    detail,
  );
  const middle = (front + back) / 2;
  gable(
    part,
    {
      left: left - 0.3,
      right: right + 0.3,
      front: front + 0.3,
      back: back - 0.3,
      eave,
      ridge,
      colour: '#4f6f4a',
      rows: 12,
    },
    detail,
  );
  log(part, [(left + right) / 2, ridge + 0.05, middle], right - left + 1, 0.15, 0, detail);
  // A sawn slab with two crossed axes for a sign.
  const x = (left + right) / 2;
  part.add('wood', rounded([3.6, 1, 0.14], 0.06, detail), {
    at: [x, eave + 0.55, front + 0.42],
    colour: '#c69a63',
  });
  part.add('gloss', rounded([3.3, 0.74, 0.16], 0.05, detail), {
    at: [x, eave + 0.55, front + 0.43],
    colour: PAINT.darkRed,
  });
  if (detail < 2) {
    for (const side of [-1, 1]) {
      bar(
        part,
        'wood',
        [x - side * 0.5, eave + 0.24, front + 0.56],
        [x + side * 0.5, eave + 0.9, front + 0.56],
        0.035,
        '#dcb27a',
        detail,
      );
      part.add(
        'metal',
        cutout(
          polygon([
            [0, -0.1],
            [0.24, -0.2],
            [0.3, 0],
            [0.24, 0.18],
            [0, 0.1],
          ]),
          0.05,
          detail,
        ),
        {
          at: [x + side * 0.42, eave + 0.82, front + 0.55],
          turn: [0, side > 0 ? 0 : Math.PI, 0.55],
          colour: '#dfe5e9',
        },
      );
      sawn(part, [x + side * 1.25, eave + 0.55, front + 0.53], 0.27, [Math.PI / 2, 0, 0], detail);
    }
    for (let index = 0; index < 12; index++) {
      const share = index / 11;
      bulb(part, [x - 1.7 + share * 3.4, eave + 1.1, front + 0.44], 0.045, detail);
      bulb(part, [x - 1.7 + share * 3.4, eave, front + 0.44], 0.045, detail);
    }
  }
  for (const at of [left + 1.6, x, right - 1.6])
    lantern(part, [at, eave - 0.45, 4.9], 0.42, detail);
}

/** A little roof over the top of the lift, where the chain lets go. */
function liftHouse(part: Part, detail: Detail): void {
  const [x, z, eave, ridge] = [3.9, -6.6, 11.35, 12.3];
  for (const dx of [-1.5, 1.5]) {
    for (const dz of [-1.3, 1.3]) {
      const foot = dx < 0 ? 7.4 : 8.2;
      beam(part, [x + dx, foot, z + dz], [x + dx, eave, z + dz], 0.18, '#7a5233');
    }
  }
  gable(
    part,
    {
      left: x - 2.1,
      right: x + 2.1,
      front: z + 1.75,
      back: z - 1.75,
      eave,
      ridge,
      colour: '#7d4a35',
      rows: 5,
    },
    detail,
  );
  for (const end of [-2, 2]) finial(part, [x + end, ridge, z], 0.24, detail);
}

function site(detail: Detail): Part {
  const part = new Part();
  const way = waterway(flume);
  const [middleX, middleZ] = [HALF[0], HALF[2]];
  const wood = scatter(
    pick(detail, 110, 40, 0),
    [middleX - 0.5, middleZ - 0.5],
    0.5,
    (x, z) =>
      !inPond(x, z, 1.25) && !(z > 2.6 && x < -3) && !(x < -5 && x > -13 && z > -5 && z < 1.3),
  );
  const height = (x: number, z: number) => {
    const edge = Math.min(middleX - Math.abs(x), middleZ - Math.abs(z));
    return Math.min(1, edge / 0.8) * (0.1 + bumps(x * 0.7, z * 0.7) * 0.05);
  };
  land(
    part,
    { half: [middleX, middleZ], bank: 0, rough: 0, margin: 1 },
    height,
    { grass: ['#7f6a45', '#6f7f45', '#77884a', '#8a7049'], rock: ['#8a8478'], shore: '#7a6242' },
    detail === 0 ? 1 : 2,
  );
  const isOpen = (distance: number) => {
    const [x, y, z] = way.at(distance, 0, 0);
    return !(inPond(x, z, 1.02) && y < 1.15);
  };
  for (const run of runs(way, isOpen)) trough(part, way, run, detail);
  surface(part, way, way.motion.halfWidth - 0.01, detail);
  for (const run of runs(way, way.isLift))
    conveyor(part, way, run, { halfWidth: 0.5, under: 0.34 }, detail);
  pond(part, detail);

  const every = pick(detail, 2.5, 3.6, 5.2);
  const legs = Array.from(
    { length: Math.floor(way.length / every) },
    (_, index) => index * every,
  ).filter((distance) => {
    const [x, y, z] = way.at(distance, 0, 0);
    return !inPond(x, z, 1.15) || y > 4;
  });
  trestles(part, way, legs, detail, { ground: height });
  // Bulbs on both sides of the drop, which show it off at night.
  const [top, foot] = [way.corner(9), way.corner(10) - 2.2];
  for (let index = 0; index <= 14; index++) {
    for (const side of [-1, 1]) {
      bulb(
        part,
        way.at(top + ((foot - top) * index) / 14, side * (way.motion.halfWidth + 0.06), 0.52),
        0.06,
        detail,
      );
    }
  }

  mill(part, detail);
  liftHouse(part, detail);
  platform(
    part,
    {
      left: -14.7,
      right: -3.6,
      near: 3.52,
      far: 6.4,
      top: DECK,
      front: 8.3,
      ways: [WAY_IN, WAY_OUT],
    },
    detail,
  );
  shelter(part, detail);
  bear(part, [6.4, 0.75, 5.4], -0.5, detail);
  // The stump that the bear stands on.
  part.add('wood', new CylinderGeometry(0.72, 0.9, 0.74, pick(detail, 18, 10, 7)), {
    at: [6.4, 0.38, 5.4],
    colour: BARK[1],
  });
  sawn(part, [6.4, 0.75, 5.4], 0.68, [0, 0, 0], detail);

  // Logs that wait for the saw, held by posts.
  for (const [x, z, turn] of [
    [9.4, 6.9, 0],
    [0.8, -3.6, 0],
  ] as const) {
    for (const [dy, dz] of [
      [0.36, -0.72],
      [0.36, 0],
      [0.36, 0.72],
      [0.98, -0.36],
      [0.98, 0.36],
      [1.6, 0],
    ] as const) {
      log(part, [x + (random() - 0.5) * 0.3, dy, z + dz], 3.4, 0.35, turn, detail);
    }
    for (const dx of [-1.1, 1.1]) {
      for (const dz of [-1.2, 1.2])
        beam(part, [x + dx, 0, z + dz], [x + dx, 1.3, z + dz], 0.13, '#6b4527');
    }
  }
  if (detail < 2) {
    barrel(part, [-3.9, DECK, 5.6], 0.8, detail);
    barrel(part, [12.6, 0.1, 6.6], 0.9, detail);
    barrel(part, [13.4, 0.1, 7.1], 0.9, detail);
  }
  for (const [x, z, tall] of [
    [8.6, -3.3, 6.4],
    [11.4, -4.2, 5.6],
    [6.2, -1.6, 5.2],
    [15.6, 6.4, 6.6],
    [-16.6, 6.3, 5.2],
    [-3.2, -3.1, 4.4],
    [16.6, 4.4, 4.2],
  ] as const) {
    tree(part, 'pine', [x, 0.05, z], tall, detail);
  }
  for (const [index, [x, z]] of wood.entries()) {
    if (index % 5 === 0) fern(part, [x, height(x, z), z], 0.42, detail);
    else if (index % 11 === 1)
      rock(part, [x, height(x, z), z], 0.2 + (index % 4) * 0.05, detail === 0 ? 1 : 2);
  }
  tufts(
    part,
    wood.map(([x, z]) => [x, height(x, z), z] as const),
    detail,
  );
  fenceRound(part, middleX, middleZ, [WAY_IN, WAY_OUT], detail);
  archway(part, [WAY_IN, 0, middleZ], true, detail);
  archway(part, [WAY_OUT, 0, middleZ], false, detail);
  return part;
}

export default {
  build: (detail) => ({
    static: site(detail),
    'boat-0': boat(0, detail),
    'boat-1': boat(1, detail),
    'boat-2': boat(2, detail),
    wave: bowWave(0.85, 1.3, detail),
    ...sprayParts(detail),
    ...foamParts(0.3, detail),
    wheel: wheel(detail),
    saw: saw(detail),
  }),
  shading: 0.55,
  isApart: true,
} satisfies ModelSource;
