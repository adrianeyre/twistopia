import { CylinderGeometry, SphereGeometry } from 'three';
import { PAINT, bar, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import { orchardTree } from '../kit/grounds.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import {
  along,
  around,
  blob,
  cycle,
  drum,
  hoop,
  onWheel,
  polar,
  surroundings,
} from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import {
  TURN,
  band,
  bench,
  boardingDeck,
  glint,
  nameBoard,
  rims,
  turned,
  twoSided,
} from '../kit/wheels.ts';

/** These follow the Ride's definition. */
const RADIUS = 8.5;
const AXLE = 11.5;
const CABINS = 10;
const RIM = 1.46;
const SEAT = { x: 0.6, y: -1.72 };
const FLOOR = 0.5;

const NIGHT = {
  red: '#c62f2a',
  dark: '#7e1d20',
  black: '#2a2226',
  gold: '#d9a441',
  tile: '#33525c',
  stone: '#a7a59c',
  water: '#2f6f78',
} as const;

interface Paper {
  readonly deep: string;
  readonly bright: string;
}

const PAPERS: readonly Paper[] = [
  { deep: '#cf2f26', bright: '#ff7a4a' },
  { deep: '#e08a1e', bright: '#ffc95a' },
  { deep: '#c43a7c', bright: '#ff8fb8' },
  { deep: '#2f8f6e', bright: '#8fe0a8' },
  { deep: '#6a48b5', bright: '#b99bff' },
];

/** How wide a lantern cabin is, from its foot at 0 to its cap at 1. */
const bulge = (share: number): number => 0.76 + 0.42 * Math.sin(share * Math.PI);
const heightAt = (share: number): number => -2.36 + share * 2.12;

/** Pleated paper between two heights, which can be seen from inside too. */
function paper(part: Part, from: number, to: number, { deep, bright }: Paper, detail: Detail) {
  const rows = pick(detail, 10, 6, 2);
  const line = (inwards: number) =>
    Array.from({ length: rows + 1 }, (_, row): [number, number] => {
      const share = from + ((to - from) * row) / rows;
      return [bulge(share) - inwards - (row % 2 ? 0 : 0.022), heightAt(share)];
    });
  const sides = pick(detail, 32, 20, 9);
  const middle = (heightAt(from) + heightAt(to)) / 2;
  const half = (heightAt(to) - heightAt(from)) / 2;
  part.add('glow', lathe(line(0), sides), {
    colour: (_, y) => (Math.abs(y - middle) < half * 0.55 ? bright : deep),
  });
  if (detail < 2) part.add('cloth', lathe(line(0.03).reverse(), sides), { colour: bright });
}

function cabin(look: Paper, detail: Detail): Part {
  const part = new Part();
  const [sill, lintel] = [0.4, 0.82];
  paper(part, 0, sill, look, detail);
  paper(part, lintel, 1, look, detail);
  // Bamboo ribs carry on over the open windows.
  around(pick(detail, 10, 10, 5), (angle) => {
    const rib = Array.from({ length: pick(detail, 6, 5, 3) }, (_, index): Point => {
      const share = index / (pick(detail, 6, 5, 3) - 1);
      return polar(angle, bulge(share) + 0.012, heightAt(share));
    });
    part.add('wood', tube(rib, 0.022, detail === 0 ? 1 : 2), { colour: NIGHT.dark });
  });
  for (const [share, thick] of [
    [0, 0.05],
    [sill, 0.035],
    [lintel, 0.03],
    [1, 0.045],
  ] as const) {
    if (detail === 2) continue;
    band(part, 'gold', bulge(share), heightAt(share), thick, NIGHT.gold, detail === 0 ? 1 : 2);
  }
  turned(
    part,
    'gloss',
    [
      [0, -2.42],
      [0.6, -2.42],
      [0.78, -2.36],
    ],
    NIGHT.black,
    detail,
    [0, 0, 0],
    32,
  );
  part.add('wood', new CylinderGeometry(0.83, 0.8, 0.05, pick(detail, 32, 18, 10)), {
    at: [0, -2.16, 0],
    colour: '#a8703f',
  });
  // Its cap curls up at the edge, and hangs from a ball on the cross-bar.
  turned(
    part,
    'gloss',
    [
      [0.7, -0.27],
      [0.98, -0.18],
      [1.03, -0.1],
      [0.8, -0.13],
      [0.5, -0.03],
      [0.22, 0.02],
      [0, 0.04],
    ],
    NIGHT.black,
    detail,
    [0, 0, 0],
    36,
  );
  part.add('gold', blob(detail, 14), { at: [0, 0, 0], size: 0.19, colour: NIGHT.gold });
  for (const side of [-1, 1])
    bench(
      part,
      {
        at: [side * SEAT.x, SEAT.y, 0],
        turn: (side * Math.PI) / 2,
        wide: 1.12,
        cushion: look.deep,
        frame: NIGHT.dark,
        back: 0,
      },
      detail,
    );
  if (detail === 2) return part;
  band(part, 'gold', 1.03, -0.11, 0.025, NIGHT.gold, 1);
  part.add('bulb', blob(1), { at: [0, -0.42, 0], size: [0.16, 0.12, 0.16], colour: PAINT.bulb });
  part.add(
    'cloth',
    lathe(
      [
        [0.6, -0.27],
        [0, -0.25],
      ],
      24,
    ),
    { colour: look.bright },
  );
  // Silk tassels swing from the cap.
  around(
    6,
    (angle) => {
      const [x, y, z] = polar(angle, 1.02, -0.13);
      bar(part, 'cloth', [x, y, z], [x, y - 0.12, z], 0.012, NIGHT.gold, 2);
      part.add('gold', blob(2), { at: [x, y - 0.15, z], size: 0.04, colour: NIGHT.gold });
      part.add('cloth', new CylinderGeometry(0.02, 0.045, 0.22, 7), {
        at: [x, y - 0.28, z],
        colour: look.deep,
      });
    },
    0.5,
  );
  return part;
}

/** A petal that opens outwards from the middle of an upright flower. */
function petals(
  part: Part,
  z: number,
  face: number,
  {
    count,
    from,
    reach,
    wide,
    lift,
    offset,
  }: Record<'count' | 'from' | 'reach' | 'wide' | 'lift' | 'offset', number>,
  colours: readonly [string, string],
  detail: Detail,
): void {
  const across = pick(detail, 4, 4, 2);
  const out = pick(detail, 6, 4, 2);
  around(
    count,
    (angle) => {
      const at = (u: number, v: number): Point => {
        const side = (u - 0.5) * 2;
        const span = wide * Math.sin(Math.PI * (0.16 + v * 0.84)) ** 0.8;
        const radius = from + v * reach;
        const cup = lift * v * (1.25 - v * 0.6) + side * side * wide * 0.35;
        return [
          Math.sin(angle) * radius + Math.cos(angle) * side * span,
          Math.cos(angle) * radius - Math.sin(angle) * side * span,
          z + face * cup,
        ];
      };
      for (const flip of [false, true])
        part.add('glow', sheet(across, out, at, flip), {
          colour: (x, y) => (Math.hypot(x, y) > from + reach * 0.6 ? colours[1] : colours[0]),
        });
    },
    offset,
  );
}

function wheel(detail: Detail): Part {
  const part = new Part();
  rims(
    part,
    {
      radius: RADIUS,
      half: RIM,
      cabins: CABINS,
      depth: 1,
      colour: NIGHT.red,
      lattice: NIGHT.gold,
      material: 'gloss',
      thick: 0.12,
      lights: 3,
    },
    detail,
  );
  for (const side of [-1, 1]) {
    const z = side * RIM;
    hoop(part, 'gloss', [0, 0, z], 4.3, 0.09, NIGHT.red, detail);
    around(CABINS * 2, (angle, index) => {
      if (detail === 2 && index % 2) return;
      const isMain = index % 2 === 0;
      bar(
        part,
        'gloss',
        onWheel(angle, isMain ? 1 : 4.3, z),
        onWheel(angle, RADIUS - 1, z),
        isMain ? 0.09 : 0.05,
        isMain ? NIGHT.red : NIGHT.gold,
        detail,
      );
      if (detail === 2) return;
      // Fretwork: a stepped key pattern in each bay, like the screens of a tea house.
      const step = TURN / (CABINS * 2);
      const bend = (share: number, radius: number) => onWheel(angle + step * share, radius, z);
      for (const [a, b] of [
        [bend(0, 5.4), bend(0.62, 5.4)],
        [bend(0.62, 5.4), bend(0.62, 6.3)],
        [bend(0.62, 6.3), bend(0.3, 6.3)],
        [bend(0.3, 6.3), bend(0.3, 5.85)],
        [bend(1, 6.85), bend(0.3, 6.85)],
      ] as const)
        bar(part, 'gold', a, b, 0.04, NIGHT.gold, 2);
      glint(part, bend(0.46, 5.9), 0.13, detail, cycle(PAPERS, index).bright);
      if (isMain)
        for (let light = 1; light < 9; light++)
          glint(
            part,
            along(
              onWheel(angle, 4.5, z + side * 0.1),
              onWheel(angle, 7.3, z + side * 0.1),
              light / 9,
            ),
            0.05,
            detail,
          );
      glint(part, onWheel(angle, 4.3, z + side * 0.12), 0.11, detail);
    });
    // A glowing lotus opens on each side of the hub.
    drum(part, 'gloss', [0, 0, side * 1.5], 1.35, 0.5, NIGHT.black, detail);
    hoop(part, 'gold', [0, 0, side * 1.76], 1.34, 0.07, NIGHT.gold, detail);
    petals(
      part,
      side * 1.62,
      side,
      { count: 12, from: 0.5, reach: 2.5, wide: 0.52, lift: 0.22, offset: 0 },
      ['#ff9fc0', '#ffd3e0'],
      detail,
    );
    if (detail < 2)
      petals(
        part,
        side * 1.75,
        side,
        { count: 12, from: 0.4, reach: 1.75, wide: 0.42, lift: 0.5, offset: 0.5 },
        ['#ff7fae', '#ffc2d6'],
        detail,
      );
    if (detail < 2)
      petals(
        part,
        side * 1.8,
        side,
        { count: 8, from: 0.35, reach: 1.0, wide: 0.34, lift: 0.62, offset: 0 },
        ['#ff6a9e', '#ffb0ca'],
        detail,
      );
  }
  drum(part, 'metal', [0, 0, 0], 0.42, 5, NIGHT.gold, detail);
  // The bars that the lanterns hang from.
  around(CABINS, (angle) =>
    drum(
      part,
      'metal',
      onWheel(angle, RADIUS, 0),
      0.075,
      RIM * 2,
      NIGHT.gold,
      detail === 0 ? 1 : 2,
    ),
  );
  return part;
}

/** A little tiled roof whose corners sweep up. */
function sweptRoof(
  part: Part,
  [x, y, z]: Point,
  { wide, deep, high, lift }: Record<'wide' | 'deep' | 'high' | 'lift', number>,
  detail: Detail,
): void {
  const [across, down] = [pick(detail, 12, 8, 2), pick(detail, 6, 4, 2)];
  const ridge = Math.max(0, wide - deep);
  for (let face = 0; face < 4; face++) {
    const isLong = face % 2 === 0;
    const at =
      (drop: number) =>
      (u: number, v: number): Point => {
        const side = (u - 0.5) * 2;
        const [half, out] = isLong
          ? [ridge + (wide - ridge) * v, deep * v]
          : [deep * v, ridge + (wide - ridge) * v];
        const height = high * (1 - v) ** 1.5 + lift * v ** 3 * Math.abs(side) ** 4 - drop;
        const turn = (face * Math.PI) / 2;
        const [a, b] = [side * half, out];
        return [
          x + Math.cos(turn) * a + Math.sin(turn) * b,
          y + height,
          z - Math.sin(turn) * a + Math.cos(turn) * b,
        ];
      };
    part.add('gloss', sheet(across, down, at(0), true), { colour: NIGHT.tile });
    part.add('gloss', sheet(across, 2, at(0.07)), { colour: NIGHT.dark });
    if (detail === 2) continue;
    // Rolls of round tiles run down it, and gold caps finish the edge.
    const rolls = Math.round((isLong ? wide : deep) * pick(detail, 5, 3, 0));
    for (let roll = 0; roll <= rolls; roll++) {
      const u = roll / rolls;
      const line = [0.12, 0.4, 0.7, 1].map((v) => at(-0.02)(u, v));
      part.add('gloss', tube(line, 0.035, 2), { colour: '#40656f' });
      part.add('gold', blob(2), { at: at(-0.02)(u, 1), size: 0.055, colour: NIGHT.gold });
    }
  }
  if (detail === 2) return;
  bar(
    part,
    'gold',
    [x - ridge - 0.1, y + high + 0.04, z],
    [x + ridge + 0.1, y + high + 0.04, z],
    0.08,
    NIGHT.gold,
    1,
  );
  for (const side of [-1, 1])
    part.add('gold', blob(1), {
      at: [x + side * (ridge + 0.12), y + high + 0.12, z],
      size: [0.11, 0.17, 0.11],
      colour: NIGHT.gold,
    });
}

/** A small round lantern that hangs from `at`. */
function paperLantern(
  part: Part,
  [x, y, z]: Point,
  size: number,
  { deep, bright }: Paper,
  detail: Detail,
) {
  const rows = pick(detail, 8, 4, 2);
  const line = Array.from({ length: rows + 1 }, (_, row): [number, number] => {
    const share = row / rows;
    return [0.34 + 0.66 * Math.sin(share * Math.PI) - (row % 2 ? 0 : 0.05), -1.75 + share * 1.5];
  });
  part.add('glow', lathe(line, pick(detail, 14, 8, 4)), {
    at: [x, y, z],
    size,
    colour: (_, py) => (Math.abs(py - y + size) < size * 0.42 ? bright : deep),
  });
  if (detail === 2) return;
  for (const [low, tall] of [
    [-0.18, 0.16],
    [-1.82, 0.14],
  ] as const)
    part.add('gold', new CylinderGeometry(0.4, 0.4, tall, 9), {
      at: [x, y + low * size, z],
      size,
      colour: NIGHT.gold,
    });
  bar(part, 'cloth', [x, y, z], [x, y - 0.15 * size, z], 0.012, NIGHT.black, 2);
  part.add('cloth', new CylinderGeometry(0.05, 0.13, 0.6, 6), {
    at: [x, y - 2.2 * size, z],
    size,
    colour: deep,
  });
}

/** A stone lantern for a garden. */
function stoneLantern(part: Part, [x, y, z]: Point, detail: Detail): void {
  const at: Point = [x, y, z];
  turned(
    part,
    'matte',
    [
      [0.4, 0],
      [0.4, 0.14],
      [0.2, 0.24],
      [0.16, 0.9],
      [0.34, 1.02],
      [0.34, 1.12],
      [0, 1.12],
    ],
    NIGHT.stone,
    detail,
    at,
    12,
  );
  part.add('glow', new CylinderGeometry(0.2, 0.2, 0.36, 6), {
    at: [x, y + 1.3, z],
    colour: '#ffc66b',
  });
  if (detail < 2)
    around(6, (angle) => {
      const [dx, , dz] = polar(angle, 0.23, 0);
      bar(
        part,
        'matte',
        [x + dx, y + 1.1, z + dz],
        [x + dx, y + 1.5, z + dz],
        0.035,
        NIGHT.stone,
        2,
      );
    });
  turned(
    part,
    'matte',
    [
      [0.25, 1.44],
      [0.52, 1.5],
      [0.5, 1.57],
      [0.26, 1.7],
      [0.09, 1.86],
      [0.12, 1.96],
      [0, 2.08],
    ],
    NIGHT.stone,
    detail,
    at,
    12,
  );
}

function pond(part: Part, x: number, z: number, detail: Detail): void {
  const [wide, deep] = [1.75, 2.75];
  const rim = pick(detail, 26, 16, 7);
  around(rim, (angle, index) => {
    const size = 0.24 + random() * 0.1;
    part.add('matte', blob(2), {
      at: [x + Math.sin(angle) * wide, 0.1, z + Math.cos(angle) * deep],
      turn: [0, index, 0],
      size: [size * 1.3, size * 0.8, size * 1.1],
      colour: cycle(['#8d8b84', '#a19e95', '#7b7c78'], index),
    });
  });
  part.add('water', new CylinderGeometry(1, 1, 0.05, pick(detail, 32, 18, 9)), {
    at: [x, 0.13, z],
    size: [wide, 1, deep],
    colour: NIGHT.water,
  });
  if (detail === 2) return;
  for (const [dx, dz, size, hasFlower] of [
    [-0.7, -1.3, 0.42, true],
    [0.35, -1.75, 0.34, false],
    [0.6, -0.6, 0.45, true],
    [-0.45, 0.2, 0.36, false],
    [0.3, 0.75, 0.4, false],
    [-0.75, 1.25, 0.44, true],
    [0.45, 1.7, 0.36, true],
  ] as const) {
    // Lily pads have a slice missing.
    part.add('leaf', new CylinderGeometry(size, size, 0.03, 18, 1, false, dx * 4, TURN - 0.6), {
      at: [x + dx, 0.175, z + dz],
      colour: '#4f9a55',
    });
    if (!hasFlower) continue;
    for (const [count, reach, lean] of [
      [8, 0.24, 0.9],
      [6, 0.17, 0.4],
    ] as const)
      around(count, (angle) => {
        const petal = new Part().add('gloss', blob(2), {
          at: [0, reach * 0.8, 0],
          size: [0.075, reach, 0.03],
          colour: '#f7a9c4',
        });
        part.join(petal, {
          at: [x + dx, 0.19, z + dz],
          turn: [lean, angle, 0],
        });
      });
    part.add('glow', new SphereGeometry(0.07, 8, 6), {
      at: [x + dx, 0.3, z + dz],
      colour: '#ffd76b',
    });
  }
}

/** A cherry tree in full flower. */
function blossomTree(part: Part, at: Point, size: number, detail: Detail): void {
  const [x, y, z] = at;
  const trunk: Point[] = [
    [x, y, z],
    [x + 0.18 * size, y + 0.7 * size, z],
    [x - 0.05 * size, y + 1.4 * size, z + 0.1 * size],
    [x + 0.1 * size, y + 2.1 * size, z],
  ];
  part.add('wood', tube(trunk, 0.13 * size, detail === 0 ? 1 : 2), { colour: '#54382f' });
  const crowns = [
    [0.1, 2.3, 0, 0.85],
    [-0.75, 1.85, 0.2, 0.62],
    [0.85, 1.9, -0.1, 0.66],
    [0.2, 1.8, 0.7, 0.58],
    [0, 1.95, -0.7, 0.6],
  ] as const;
  for (const [dx, dy, dz, grow] of crowns) {
    const middle: Point = [x + dx * size, y + dy * size, z + dz * size];
    if (detail < 2) bar(part, 'wood', trunk[2] as Point, middle, 0.05 * size, '#54382f', 2);
    part.add('leaf', blob(detail, 12), {
      at: middle,
      size: [grow * size, grow * size * 0.72, grow * size],
      colour: '#ef9dbb',
    });
    const tufts = pick(detail, 28, 12, 0);
    for (let index = 0; index < tufts; index++) {
      const lift = 1 - ((index + 0.5) / tufts) * 1.7;
      const out = Math.sqrt(Math.max(0, 1 - lift * lift));
      const angle = index * 2.4;
      const reach = grow * size * 0.95;
      part.add('leaf', blob(2), {
        at: [
          middle[0] + Math.sin(angle) * out * reach,
          middle[1] + lift * reach * 0.72,
          middle[2] + Math.cos(angle) * out * reach,
        ],
        size: (0.19 + random() * 0.09) * size,
        colour: cycle(['#f7b7cd', '#f3a3c0', '#fbd3df', '#ee8fb1'], index),
      });
    }
  }
  // Petals that have fallen on the grass.
  for (let index = 0; index < pick(detail, 26, 0, 0); index++) {
    const [dx, , dz] = polar(index * 2.4, 0.3 + (index / 26) * 1.2 * size, 0);
    part.add('leaf', new CylinderGeometry(0.06, 0.06, 0.012, 5), {
      at: [x + dx, 0.03, z + dz],
      colour: '#f7b7cd',
    });
  }
}

function base(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    const z = side * 2.65;
    const crown: Point = [0, AXLE, z];
    for (const leg of [-1, 1]) {
      const foot: Point = [leg * 4.9, 0.2, side * 4.6];
      const top = along(foot, crown, 1.06);
      bar(part, 'gloss', foot, top, 0.27, NIGHT.red, detail);
      part.add('matte', rounded([1.1, 0.42, 1.1], 0.08, detail), {
        at: [foot[0], 0.2, foot[2]],
        colour: NIGHT.stone,
      });
      if (detail === 2) continue;
      for (const share of [0.04, 0.33, 0.66]) {
        const [a, b] = [along(foot, crown, share), along(foot, crown, share + 0.025)];
        bar(part, 'gold', a, b, 0.31, NIGHT.gold, 1);
      }
      for (let light = 1; light < 16; light++) {
        const [lx, ly, lz] = along(foot, crown, light / 16);
        glint(part, [lx, ly, lz + side * 0.29], 0.07, detail);
      }
    }
    // Two cross-beams with sawn ends, as on a temple gate.
    for (const [share, over] of [
      [0.42, 0.75],
      [0.72, 0.55],
    ] as const) {
      const [x, y, at] = along([4.9, 0.2, side * 4.6], crown, share);
      part.add('gloss', rounded([(x + over) * 2, 0.34, 0.26], 0.04, detail), {
        at: [0, y, at],
        colour: NIGHT.dark,
      });
      if (detail === 2) continue;
      for (const end of [-1, 1])
        part.add('gold', rounded([0.07, 0.38, 0.3], 0.02, 1), {
          at: [end * (x + over), y, at],
          colour: NIGHT.gold,
        });
      const count = share < 0.5 ? 5 : 3;
      for (let index = 0; index < count; index++)
        paperLantern(
          part,
          [(index / (count - 1) - 0.5) * x * 1.5, y - 0.18, at],
          0.3,
          cycle(PAPERS, index),
          detail,
        );
    }
    drum(part, 'gloss', [0, AXLE, z + side * 0.1], 0.72, 0.8, NIGHT.black, detail);
    hoop(part, 'gold', [0, AXLE, z + side * 0.52], 0.7, 0.07, NIGHT.gold, detail);
    part.add('gold', blob(detail), {
      at: [0, AXLE, z + side * 0.5],
      size: [0.42, 0.42, 0.2],
      colour: NIGHT.gold,
    });
    sweptRoof(
      part,
      [0, AXLE + 0.95, z + side * 0.05],
      { wide: 1.75, deep: 1.05, high: 0.75, lift: 0.4 },
      detail,
    );
  }
  boardingDeck(
    part,
    {
      half: 5.4,
      front: 3.6,
      back: -2.6,
      top: FLOOR,
      mouth: 1.9,
      guard: 1.95,
      ways: [-3, 3],
      edge: NIGHT.dark,
      boards: '#9c6a42',
      mat: NIGHT.black,
    },
    detail,
  );
  surroundings(
    part,
    { halfWidth: 10.2, halfDepth: 5.7, entrance: -3, exit: 3, until: 4.35 },
    detail,
  );
  // The gateway over the front carries the name.
  nameBoard(
    part,
    'LANTERN WHEEL',
    {
      at: [0, 1.75, 5.7],
      wide: 3.6,
      high: 0.8,
      board: NIGHT.dark,
      ink: NIGHT.gold,
      edge: NIGHT.gold,
    },
    detail,
  );
  sweptRoof(part, [0, 2.3, 5.7], { wide: 1.95, deep: 0.5, high: 0.5, lift: 0.28 }, detail);
  for (const side of [-1, 1]) {
    paperLantern(part, [side * 1.6, 2.28, 6.05], 0.27, PAPERS[0] as Paper, detail);
    pond(part, side * 7.7, 0.3, detail);
    blossomTree(part, [side * 8.2, 0, -3.9], 1.35, detail);
    stoneLantern(part, [side * 6.3, 0, 4.3], detail);
    stoneLantern(part, [side * 9.3, 0, 3.6], detail);
    orchardTree(part, [side * 5.6, 0, -4.6], 0.55, detail);
    // A swag of lanterns from a tall pole to the leg of the wheel.
    const [from, to]: [Point, Point] = [
      [side * 9.4, 4.6, 5],
      along([side * 4.9, 0.2, 4.6], [0, AXLE, 2.65], 0.4),
    ];
    bar(part, 'gloss', [from[0], 0, from[2]], [from[0], 4.75, from[2]], 0.09, NIGHT.red, detail);
    part.add('gold', blob(detail, 10), {
      at: [from[0], 4.85, from[2]],
      size: 0.15,
      colour: NIGHT.gold,
    });
    const hang = (share: number): Point => {
      const [x, y, z] = along(from, to, share);
      return [x, y - Math.sin(share * Math.PI) * 0.7, z];
    };
    part.add('cloth', tube([0, 0.25, 0.5, 0.75, 1].map(hang), 0.015, 2), { colour: NIGHT.black });
    for (let index = 1; index < 7; index++)
      paperLantern(part, hang(index / 7), 0.24, cycle(PAPERS, index + 1), detail);
  }
  // A humped bridge of lacquered wood is painted on a screen at the back, with the moon over it.
  twoSided(
    part,
    'gloss',
    pick(detail, 20, 12, 6),
    1,
    (u, v) => [(u - 0.5) * 7, 0.1 + v * (1.5 + Math.sin(u * Math.PI) * 0.7), -5.0],
    { colour: NIGHT.dark },
  );
  if (detail < 2) {
    const line = Array.from({ length: 11 }, (_, index): Point => [
      (index / 10 - 0.5) * 7,
      1.62 + Math.sin((index / 10) * Math.PI) * 0.7,
      -5,
    ]);
    part.add('gold', tube(line, 0.07, 1), { colour: NIGHT.gold });
    for (const face of [-1, 1])
      for (let index = 0; index < 5; index++) {
        const x = (index - 2) * 1.25;
        drum(part, 'gold', [x, 1.05, -5 + face * 0.02], 0.45, 0.04, NIGHT.gold, 1);
        drum(part, 'glow', [x, 1.05, -5 + face * 0.04], 0.38, 0.04, cycle(PAPERS, index).bright, 1);
      }
  }
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    wheel: wheel(detail),
    ...Object.fromEntries(PAPERS.map((look, index) => [`cabin-${index}`, cabin(look, detail)])),
  }),
  shading: 0.5,
  isApart: true,
} satisfies ModelSource;
