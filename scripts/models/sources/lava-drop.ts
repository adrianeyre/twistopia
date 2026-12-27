import { Color, CylinderGeometry, SphereGeometry } from 'three';
import { soft } from '../kit/buildings.ts';
import { PAINT, bar, lathe, sheet, tube } from '../kit/fairground.ts';
import { fern, rock, tree } from '../kit/landscape.ts';
import {
  TURN,
  around,
  bulbRing,
  chair,
  plot,
  round,
  seatRing,
  shadedApart,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { boarding, nameBoard, puffs, turned } from '../kit/thrills.ts';

/** The top of the rock that the carriage climbs, as in the Ride's definition. */
const TRACK = 17;
const PLATFORM = 0.5;
/** Radians each side of the front where the volcano is split open. */
const CLEFT = 0.74;
const RIM = 5.1;
const ROCK = '#4b3f3c';
const ASH = '#6d5f58';
const LAVA = '#ff6a1c';
const HOT = '#ffc04a';

const mix = (from: string, to: string, share: number): Color =>
  new Color(from).lerp(new Color(to), Math.min(1, Math.max(0, share)));

/** Ridges and gullies, which fade away beside the cleft and at the rim's inside edge. */
const ridges = (angle: number, share: number): number => {
  const calm = Math.min(1, (angle - CLEFT) * 2.2, (TURN - CLEFT - angle) * 2.2);
  return (
    Math.max(0, calm) *
    (Math.sin(angle * 9) * 0.2 +
      Math.sin(angle * 17 + share * 5) * 0.13 +
      Math.sin(share * 11 + angle * 4) * 0.12)
  );
};

/** The outside of the volcano: 0 is the ground and 1 is the rim. */
const slope = (angle: number, share: number, out = 0): Point => {
  const radius = 6.7 - 3.0 * share ** 0.62;
  const high = 0.05 + RIM * share + ridges(angle, share) * 0.5 * share;
  return round(angle, radius + ridges(angle, share) * (1 - share * 0.4) + out, high + out * 0.6);
};
const wall = (angle: number, share: number, out = 0): Point =>
  round(
    angle,
    3.42 + share * 0.12 + ridges(angle, 1) * share * 0.6 - out,
    0.05 + RIM * share + ridges(angle, 1) * 0.5 * share,
  );

function volcano(part: Part, detail: Detail): void {
  const [across, up] = [pick(detail, 110, 48, 16), pick(detail, 18, 9, 3)];
  const at = (u: number) => CLEFT + u * (TURN - 2 * CLEFT);
  part.add(
    'matte',
    sheet(across, up, (u, v) => slope(at(u), v)),
    {
      colour: (x, y, z) => {
        const grain = Math.sin(x * 5.3 + y * 3.1) * Math.cos(z * 4.7 - y * 2.3);
        const foot = mix(ROCK, '#5f7a45', 1 - y / 1.1 + grain * 0.3);
        return y > RIM - 0.7
          ? mix(ROCK, '#8b3a24', (y - RIM + 0.7) * 1.2 + grain * 0.2)
          : foot.lerp(new Color(ASH), Math.max(0, grain) * 0.45);
      },
    },
  );
  part.add(
    'matte',
    sheet(across, pick(detail, 7, 4, 1), (u, v) => wall(at(u), v), true),
    {
      colour: (x, y, z) => mix('#8f2f16', '#3a302e', y / 2.6 + Math.sin(x * 4 + z * 3) * 0.12),
    },
  );
  part.add(
    'matte',
    sheet(across, 1, (u, v) => (v ? wall(at(u), 1) : slope(at(u), 1))),
    { colour: '#7a3a28' },
  );
  // The two cut faces, each side of the way in.
  for (const side of [0, 1]) {
    const angle = side ? TURN - CLEFT : CLEFT;
    part.add(
      'matte',
      sheet(
        pick(detail, 6, 4, 1),
        up,
        (u, v) => {
          const [a, b] = [wall(angle, v), slope(angle, v)];
          return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
        },
        side === 1,
      ),
      { colour: (x, y) => mix('#5a4a45', '#3f3532', Math.sin(y * 7 + x * 0.6) * 0.5 + 0.5) },
    );
  }
  // Rivers of lava that spill over the rim and run down the outside.
  for (const [start, wide, end, wander] of [
    [1.35, 0.11, 0.02, 0.22],
    [2.05, 0.07, 0.35, 0.3],
    [2.75, 0.13, 0.0, 0.18],
    [3.6, 0.08, 0.28, 0.26],
    [4.3, 0.12, 0.03, 0.24],
    [5.05, 0.1, 0.14, 0.2],
  ] as const) {
    part.add(
      'glow',
      sheet(
        pick(detail, 4, 3, 1),
        pick(detail, 26, 12, 4),
        (u, v) => {
          const share = 1 - v * (1 - end);
          const pinch = Math.min(1, (1 - v) * 4 + 0.35);
          const angle =
            start +
            Math.sin(v * 7 + start) * wander * 0.4 +
            (u - 0.5) * 2 * wide * pinch * (1 + 0.35 * Math.sin(v * 17));
          return slope(angle, share, 0.05 + 0.07 * Math.sin(u * Math.PI));
        },
        true,
      ),
      { colour: (_, y) => mix(LAVA, HOT, y / RIM - 0.25) },
    );
  }
  // A few drips on the inside, which riders see on their way up.
  for (let index = 0; index < pick(detail, 9, 6, 0); index++) {
    const angle = CLEFT + 0.35 + index * ((TURN - 2 * CLEFT - 0.7) / (pick(detail, 9, 6, 2) - 1));
    const long = 0.35 + ((index * 0.618) % 1) * 0.55;
    part.add(
      'glow',
      sheet(3, 10, (u, v) =>
        wall(
          angle + (u - 0.5) * 0.13 * (1 - v * 0.7),
          1 - v * long,
          0.03 + 0.05 * Math.sin(u * Math.PI),
        ),
      ),
      { colour: LAVA },
    );
  }
}

/** Columns of basalt, packed as they are at a giant's causeway, with fire in the gaps. */
function spire(part: Part, detail: Detail): void {
  part.add(
    'glow',
    new CylinderGeometry(0.86, 0.86, TRACK, pick(detail, 12, 8, 6), pick(detail, 10, 4, 1), true),
    { at: [0, TRACK / 2 + 0.2, 0], colour: (_, y) => mix(HOT, LAVA, y / TRACK) },
  );
  const column = (x: number, z: number, high: number, index: number) => {
    const blocks = pick(detail, 9, 5, 1);
    for (let block = 0; block < blocks; block++) {
      const size = high / blocks;
      const wide = 0.405 - ((index + block) % 3) * 0.012;
      part.add('matte', new CylinderGeometry(wide, wide, size - (detail === 2 ? 0 : 0.045), 6), {
        at: [x, 0.2 + (block + 0.5) * size, z],
        turn: [0, TURN / 12, 0],
        colour: ['#4d4644', '#5a5250', '#443d3b'][(index + block) % 3] as string,
        vary: 0.08,
      });
    }
  };
  around(8, (angle, index) => {
    const [x, , z] = round(angle, 0.86, 0);
    column(x, z, TRACK + 0.2 + (index % 3) * 0.25, index);
  });
  // The rock spreads out above the track into a crater of its own.
  const [across, up] = [pick(detail, 40, 20, 9), pick(detail, 8, 4, 2)];
  part.add(
    'matte',
    sheet(across, up, (u, v) => {
      const angle = u * TURN;
      const lump = Math.sin(angle * 5 + v * 4) * 0.12 + Math.sin(angle * 8) * 0.07;
      return round(
        angle,
        1.05 + Math.sin(v * 1.9) * 0.95 + lump * v,
        TRACK + 0.1 + v * 1.7 + lump * 0.6,
      );
    }),
    { colour: (_, y) => mix(ROCK, '#8b3a24', (y - TRACK - 0.9) * 0.9) },
  );
  part.add(
    'glow',
    lathe(
      [
        [1.95, TRACK + 1.6],
        [1.2, TRACK + 1.72],
        [0, TRACK + 1.95],
      ],
      across,
    ),
    { colour: (x, _, z) => mix(HOT, LAVA, Math.hypot(x, z) / 1.9) },
  );
  around(5, (angle, index) => {
    const at = (share: number, drop: number): Point =>
      round(
        angle + 0.4 + Math.sin(share * 4 + index) * 0.08,
        1.98 - share * 0.75,
        TRACK + 1.72 - drop,
      );
    part.add(
      'glow',
      tube(
        [
          round(angle + 0.4, 1.6, TRACK + 1.72),
          at(0, 0.0),
          at(0.1, 0.35),
          at(0.45, 0.8),
          at(0.75, 1.15),
        ],
        0.12,
        detail === 0 ? 1 : 2,
      ),
      { colour: LAVA },
    );
  });
}

/** Fire thrown up from the top, with smoke over it. */
function eruption(part: Part, detail: Detail): void {
  const top = TRACK + 1.8;
  for (let jet = 0; jet < pick(detail, 13, 9, 5); jet++) {
    const angle = jet * 2.4;
    const [reach, high] = [0.5 + (jet % 4) * 0.42, 2.9 - (jet % 5) * 0.42];
    const at = (t: number): Point =>
      round(angle, 0.15 + reach * t, top + high * 4 * t * (1 - t * 0.62) * 0.62);
    part.add(
      'glow',
      sweep({
        path: [at(0), at(0.25), at(0.5), at(0.72), at(0.85)],
        rows: pick(detail, 16, 8, 4),
        sides: pick(detail, 8, 6, 4),
        radius: (along) => 0.19 * (1 - along) ** 0.7 + 0.015,
      }),
      { colour: (_, y) => mix(HOT, LAVA, (y - top) / 2.4) },
    );
    // Drops that have broken away and are falling back.
    for (const [t, size] of [
      [0.98, 0.17],
      [1.12, 0.12],
      [1.22, 0.08],
    ] as const) {
      if (detail === 2 && size < 0.15) continue;
      part.add('glow', new SphereGeometry(size, pick(detail, 9, 6, 4), pick(detail, 7, 5, 3)), {
        at: at(t),
        size: [0.85, 1.3, 0.85],
        colour: LAVA,
      });
    }
  }
  puffs(
    part,
    [
      [0.1, top + 2.9, 0, 0.75],
      [0.7, top + 3.5, 0.3, 0.8],
      [-0.4, top + 3.7, -0.3, 0.85],
      [0.3, top + 4.4, -0.2, 0.95],
      [1.1, top + 4.7, 0.1, 0.8],
      [-0.7, top + 4.9, 0.2, 0.75],
      [0.5, top + 5.5, 0.1, 0.8],
      [1.5, top + 5.6, -0.2, 0.6],
    ],
    (_, y, __, up) =>
      `#${mix('#e08a4e', up < -0.1 ? '#5d5552' : '#8b817c', (y - top - 2.3) / 1.5).getHexString()}`,
    detail,
  );
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 5, depth: 5, doors: [-3, 3], paving: '#7d8a55', edge: '#a5947c', paths: 0.5 },
    detail,
  );
  volcano(part, detail);
  spire(part, detail);
  eruption(part, detail);
  // The lake of lava under the platform, and black sand on the way in.
  part.add('glow', new CylinderGeometry(3.45, 3.45, 0.04, pick(detail, 48, 24, 12)), {
    at: [0, 0.12, 0],
    colour: LAVA,
  });
  part.add(
    'matte',
    sheet(
      pick(detail, 14, 8, 3),
      3,
      (u, v) => {
        const angle = (u * 2 - 1) * (CLEFT + 0.12);
        return round(angle, 3.4 + v * 3.35, 0.105);
      },
      true,
    ),
    {
      colour: (x, _, z) =>
        mix('#4a4340', '#75685c', Math.hypot(x, z) / 7 + Math.sin(x * 6) * Math.sin(z * 5) * 0.12),
    },
  );
  boarding(
    part,
    {
      radius: 3.05,
      inner: 1.3,
      top: PLATFORM,
      doors: [-0.95, 0.95],
      front: 4.0,
      colours: ['#38302e', '#8b3a24'],
      floor: '#5e5450',
      step: '#6a5a50',
      panels: 20,
      open: 0.72,
      badge: () => ({
        material: 'gold',
        shape: new SphereGeometry(0.07, 8, 5),
        colour: PAINT.gold,
      }),
    },
    detail,
  );
  // Stones to step on, from both gates to the platform.
  for (const side of [-1, 1]) {
    for (let step = 0; step < pick(detail, 7, 7, 0); step++) {
      const share = step / 6;
      part.add('matte', new CylinderGeometry(0.42, 0.46, 0.09, pick(detail, 9, 7, 5)), {
        at: [side * (2.95 - share * 1.95), 0.13, 6.3 - share * 1.85],
        turn: [0, step, 0],
        size: [1.15, 1, 0.75],
        colour: '#a5988a',
        vary: 0.1,
      });
    }
  }
  nameBoard(
    part,
    'LAVA',
    {
      at: [0, 2.05, 6.75],
      high: 0.5,
      board: '#3a302e',
      trim: '#8b3a24',
      colour: '#ff9a3c',
      material: 'glow',
      posts: 1.6,
    },
    detail,
  );
  for (const [x, z, size] of [
    [-6.4, 6.2, 0.5],
    [6.4, 6.3, 0.55],
    [-4.6, 6.7, 0.35],
    [4.7, 6.7, 0.35],
    [6.6, 4.9, 0.4],
    [-6.7, 4.9, 0.4],
  ] as const)
    rock(part, [x, 0.12, z], size, detail, ['#4d4340', '#6d5f58']);
  tree(part, 'palm', [-6.3, 0.05, 5.6], 4.6, detail === 0 ? 1 : 2);
  tree(part, 'palm', [6.4, 0.05, 5.5], 5.2, detail === 0 ? 1 : 2);
  tree(part, 'palm', [6.5, 0.05, -6.4], 4.4, detail === 0 ? 1 : 2);
  for (const [x, z] of [
    [-5.6, 6.3],
    [5.5, 6.4],
    [-6.6, -6.4],
    [6.0, -6.7],
    [-6.8, -5.4],
    [6.8, 6.7],
    [-6.8, 6.7],
  ] as const)
    fern(part, [x, 0.06, z], 0.85, detail);
  // Torches either side of the cleft.
  for (const side of [-1, 1]) {
    const x = side * 4.0;
    bar(part, 'wood', [x, 0.05, 5.9], [x, 2.1, 5.9], 0.09, '#6a4428', detail);
    part.add(
      'metal',
      lathe(
        [
          [0.08, 0],
          [0.26, 0.28],
          [0.3, 0.3],
        ],
        pick(detail, 14, 8, 6),
      ),
      { at: [x, 2.05, 5.9], colour: PAINT.iron },
    );
    part.add(
      'glow',
      lathe(
        [
          [0.2, 0],
          [0.24, 0.15],
          [0.14, 0.42],
          [0.03, 0.72],
          [0, 0.74],
        ],
        pick(detail, 12, 8, 5),
      ),
      { at: [x, 2.3, 5.9], colour: HOT },
    );
  }
  return part;
}

/** A ring of dark rock with fire in its cracks, hung from iron chains. */
function carriage(detail: Detail): Part {
  const part = new Part();
  turned(
    part,
    'matte',
    [
      [1.38, -0.35],
      [1.75, -0.45],
      [2.2, -0.36],
      [2.26, -0.2],
      [1.95, -0.12],
      [1.82, 0.12],
      [1.78, 1.0],
      [1.92, 1.16],
      [1.92, 1.42],
      [1.75, 1.55],
      [1.38, 1.5],
      [1.38, -0.35],
    ],
    (_, y) => (y > 1.08 ? '#5a4a45' : '#3f3634'),
    detail,
    {
      sides: 48,
      hoops: [
        [2.27, -0.25],
        [1.94, 1.18],
        [1.94, 1.4],
      ],
    },
  );
  bulbRing(part, 1.95, 1.29, 28, 0.05, detail);
  // Glowing cracks between the seats, and hot stones under them.
  around(pick(detail, 14, 14, 7), (angle, index) => {
    const at = (x: number, y: number): Point => round(angle + x, 1.83 - Math.max(0, y) * 0.03, y);
    part.add(
      'glow',
      tube([at(0, 0.05), at(0.05, 0.3), at(-0.04, 0.55), at(0.05, 0.8), at(0, 1.05)], 0.032, 2),
      { colour: index % 2 ? LAVA : HOT },
    );
    if (detail < 2)
      part.add('glow', new SphereGeometry(0.13, 7, 5), {
        at: round(angle, 2.0, -0.42),
        size: [1.3, 0.6, 1],
        colour: LAVA,
      });
  });
  seatRing(part, 14, 2.25, 0, (index) =>
    chair(
      {
        shell: index % 2 ? '#c8401c' : '#2f2a2b',
        pad: index % 2 ? '#2f2a2b' : '#e8842a',
        trim: PAINT.yellow,
        bar: 'harness',
        high: 1.02,
      },
      detail,
    ),
  );
  // Horns of rock round the top.
  around(pick(detail, 14, 14, 7), (angle, index) => {
    part.add(
      'matte',
      lathe(
        [
          [0.17, 0],
          [0.12, 0.25],
          [0, 0.5 + (index % 2) * 0.14],
        ],
        pick(detail, 7, 5, 4),
      ),
      {
        at: round(angle + TURN / 28, 1.62, 1.46),
        turn: [0.18 * Math.cos(angle + TURN / 28), 0, -0.18 * Math.sin(angle + TURN / 28)],
        colour: '#4a3d3a',
      },
    );
  });
  around(4, (angle) => {
    part.add('metal', soft([0.3, 0.3, 0.16], 0.04, detail), {
      at: round(angle + TURN / 8, 1.42, 0.9),
      turn: [0, angle + TURN / 8, 0],
      colour: PAINT.iron,
    });
  });
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  carriage: carriage(detail),
})) satisfies ModelSource;
