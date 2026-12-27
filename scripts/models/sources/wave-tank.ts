import { Color, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import tank from '../../../src/simulation/content/rides/wave-tank.json' with { type: 'json' };
import { swellAt } from '../../../src/simulation/rides/water.ts';
import { soft } from '../kit/buildings.ts';
import { PAINT, archway, bar, bulb, rounded, sheet, tube } from '../kit/fairground.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { lettering } from '../kit/round.ts';
import { platform } from '../kit/rustic.ts';
import { ball, blend, egg, mirrored, sculpt } from '../kit/sculpt.ts';
import { WATER, foamParts, waterway } from '../kit/waterways.ts';
import {
  LYING,
  eyes,
  fence,
  leaf,
  onLeaf,
  seat,
  sign,
  sinew,
  turned,
} from '../kit/waterways-rides.ts';
import type { Point } from '../kit/waterways-rides.ts';

const HALF = [13.35, 16.35] as const;
const [WAY_IN, WAY_OUT] = [-6, 6];
const DECK = 1.2;
const { motion } = waterway(tank);
const { swell } = tank.motion;
const LEVEL = 1.0;
/** The bath is round at the taps, and squarer at the end where people get in. */
const TUB = { half: 11.55, front: 12.25, corner: 5 } as const;
const [TEAL, ENAMEL, BRASS] = ['#2f8f94', '#fbfaf5', '#dba63f'];

type Flat = readonly [number, number];

/** The inside of the bath, from the front right and round by the taps. */
function outline(detail: Detail): Flat[] {
  const { half, front, corner } = TUB;
  const [round, bend] = [pick(detail, 40, 22, 12), pick(detail, 9, 6, 3)];
  const arc = (x: number, z: number, radius: number, from: number, to: number, steps: number) =>
    Array.from({ length: steps + 1 }, (_, index): Flat => {
      const angle = from + ((to - from) * index) / steps;
      return [x + Math.cos(angle) * radius, z - Math.sin(angle) * radius];
    });
  return [
    ...arc(half - corner, front - corner, corner, -Math.PI / 2, 0, bend),
    ...arc(0, swell.z, half, 0, Math.PI, round),
    ...arc(corner - half, front - corner, corner, Math.PI, Math.PI * 1.5, bend),
  ];
}

/** The edge is low where people step in, and sweeps up towards the taps. */
const rimAt = (z: number) => 1.42 + 1.05 * Math.max(0, Math.min(1, (8 - z) / 20)) ** 1.5;

/** Lays an outline all the way round the bath. Each point is [out, height above the edge]. */
function band(
  part: Part,
  line: readonly Flat[],
  rows: readonly ((rim: number) => Flat)[],
  colour: string,
  flip = false,
): void {
  const count = line.length;
  const at = (index: number) => line[((index % count) + count) % count] as Flat;
  part.add(
    'gloss',
    sheet(
      rows.length - 1,
      count,
      (u, v) => {
        const index = Math.round(v * count);
        const [[x, z], [bx, bz], [ax, az]] = [at(index), at(index - 1), at(index + 1)];
        const size = Math.hypot(ax - bx, az - bz) || 1;
        const [out, y] = rows[Math.round(u * (rows.length - 1))]?.(rimAt(z)) ?? [0, 0];
        return [x - ((az - bz) / size) * out, y, z + ((ax - bx) / size) * out];
      },
      flip,
    ),
    { colour },
  );
}

function bath(part: Part, detail: Detail): void {
  const line = outline(detail);
  const steps = pick(detail, 9, 6, 3);
  const roll = Array.from({ length: steps + 1 }, (_, index) => {
    const angle = Math.PI * (1.15 - (index / steps) * 1.5);
    return (rim: number): Flat => [
      0.2 + Math.cos(angle) * 0.24,
      rim - 0.08 + Math.sin(angle) * 0.2,
    ];
  });
  band(part, line, [() => [0.02, 0.4], (rim) => [0.0, rim - 0.1]], ENAMEL);
  band(part, line, roll, ENAMEL);
  band(
    part,
    line,
    [
      (rim) => [0.22, rim - 0.2],
      (rim) => [0.2, rim * 0.72],
      () => [0.02, 0.72],
      () => [-0.4, 0.45],
      () => [-1.3, 0.34],
    ],
    TEAL,
  );
  // A gilded line round the middle of the outside.
  band(part, line, [(rim) => [0.26, rim * 0.8], (rim) => [0.25, rim * 0.74]], BRASS);
  // Lion's feet, all brass.
  for (const [x, z, turn] of [
    [10.25, 10.85, 0.8],
    [-10.25, 10.85, -0.8],
    [8.35, -11.95, 2.36],
    [-8.35, -11.95, -2.36],
    [11.75, 0.5, Math.PI / 2],
    [-11.75, 0.5, -Math.PI / 2],
  ] as const) {
    const foot = new Part();
    foot.add(
      'gold',
      sculpt(
        blend(
          0.1,
          sinew([
            [0, 0.95, 0.1, 0.42],
            [0, 0.62, 0.42, 0.3],
            [0, 0.3, 0.45, 0.2],
          ]),
          egg([0, 0.18, 0.62], [0.34, 0.16, 0.32]),
          ...[-0.22, 0, 0.22].map((toe) => egg([toe, 0.14, 0.86], [0.11, 0.13, 0.17])),
        ),
        [-0.6, 0, -0.5],
        [0.6, 1.4, 1.15],
        pick(detail, 0.075, 0.12, 0.26),
        () => BRASS,
      ),
    );
    part.join(foot, { at: [x, 0.08, z], turn: [0, turn, 0], size: 0.72 });
  }
}

/** All the water that stays calm: the middle of the bath, and the end where the station is. */
function calmWater(part: Part, detail: Detail): void {
  part.add(
    'water',
    new CylinderGeometry(swell.inner, swell.inner, 0.02, pick(detail, 48, 30, 16)),
    {
      at: [swell.x, LEVEL - 0.01, swell.z],
      colour: WATER.deep,
    },
  );
  const line = outline(detail).filter(([, z]) => z >= swell.z - 0.01);
  const middle = line.length / 2;
  const [near, far] = [line.slice(0, middle).reverse(), line.slice(middle).reverse()];
  const across = TUB.half - TUB.corner;
  const edge = [0.5, 0, -0.5].map((share): Flat => [share * across, TUB.front]);
  const side = [...near, ...edge, ...far];
  part.add(
    'water',
    sheet(side.length - 1, pick(detail, 6, 3, 1), (u, v) => {
      const [x, z] = side[Math.round(u * (side.length - 1))] as Flat;
      const [dx, dz] = [x - swell.x, z - swell.z];
      const start = Math.min(1, swell.outer / Math.hypot(dx, dz));
      const out = start + (1 - start) * v;
      return [swell.x + dx * out, LEVEL, swell.z + dz * out];
    }),
    { colour: WATER.deep },
  );
}

/** The ring of waves, which the engine turns. */
function waves(detail: Detail): Part {
  const part = new Part();
  const [across, round] = [pick(detail, 14, 9, 5), pick(detail, 120, 70, 35)];
  part.add(
    'water',
    sheet(
      across,
      round,
      (u, v) => {
        const angle = -v * Math.PI * 2;
        const out = swell.inner + (swell.outer - swell.inner) * u;
        const [x, z] = [Math.cos(angle) * out, -Math.sin(angle) * out];
        return [x, swellAt(motion, swell.x + x, swell.z + z, 0), z];
      },
      true,
    ),
    {
      colour: (_, y) => {
        // Paler towards the top of each wave.
        const share = Math.max(0, (y - 0.12) / 0.38) ** 1.4;
        return new Color(WATER.deep).lerp(new Color('#c4e8ea'), share);
      },
    },
  );
  return part;
}

/** Tall brass pipes behind the bath, with a tap on each, and a spout that pours into the middle. */
function taps(part: Part, detail: Detail): void {
  const z = -15.85;
  const round = pick(detail, 22, 13, 7);
  const collar = (at: Point, radius: number, turn: Point = [0, 0, 0]) =>
    part.add('gold', new CylinderGeometry(radius, radius, 0.22, round), {
      at,
      turn,
      colour: '#efc566',
    });
  for (const [side, letter, dot] of [
    [-1, 'H', '#c2403a'],
    [1, 'C', '#2f6fae'],
  ] as const) {
    const x = side * 2.1;
    part.add('gold', new CylinderGeometry(0.28, 0.32, 5.6, round), {
      at: [x, 2.85, z],
      colour: BRASS,
    });
    for (const y of [0.2, 2.2, 4.6]) collar([x, y, z], 0.44);
    part.add('gold', new SphereGeometry(0.52, round, pick(detail, 14, 8, 5)), {
      at: [x, 5.6, z],
      colour: BRASS,
    });
    // A handle like a cross, with a china button.
    part.add('gold', new CylinderGeometry(0.2, 0.26, 0.9, round), {
      at: [x, 6.3, z],
      colour: BRASS,
    });
    for (let arm = 0; arm < 4; arm++) {
      const angle = (arm / 4) * Math.PI * 2 + Math.PI / 4;
      const end: Point = [x + Math.sin(angle) * 0.95, 6.75, z + Math.cos(angle) * 0.95];
      bar(part, 'gold', [x, 6.75, z], end, 0.14, BRASS, detail);
      part.add('gold', new SphereGeometry(0.21, pick(detail, 14, 9, 5), pick(detail, 10, 6, 4)), {
        at: end,
        colour: '#efc566',
      });
    }
    part.add('gloss', new SphereGeometry(0.42, round, pick(detail, 12, 7, 4)), {
      at: [x, 6.86, z],
      size: [1, 0.55, 1],
      colour: ENAMEL,
    });
    part.add('gloss', new SphereGeometry(0.17, 12, 7), {
      at: [x, 7.03, z],
      size: [1, 0.5, 1],
      colour: dot,
    });
    // The same letter on a plate that faces the bath.
    part.add('gloss', new CylinderGeometry(0.46, 0.46, 0.1, round), {
      at: [x, 5.6, z + 0.48],
      turn: LYING,
      colour: ENAMEL,
    });
    lettering(
      part,
      letter,
      { at: [x, 5.6, z + 0.55], turn: 0, height: 0.44, colour: dot, material: 'gloss' },
      detail,
    );
  }
  bar(part, 'gold', [-2.1, 5.6, z], [2.1, 5.6, z], 0.27, BRASS, detail);
  collar([0, 5.6, z], 0.5, [0, 0, Math.PI / 2]);
  const spout: Point[] = [
    [0, 5.6, z],
    [0, 7.4, z],
    [0, 8.55, z + 1.0],
    [0, 8.95, z + 3.0],
    [0, 8.6, z + 5.2],
    [0, 7.6, z + 6.4],
    [0, 6.7, z + 6.6],
  ];
  part.add('gold', tube(spout, 0.42, detail), { colour: BRASS });
  collar([0, 6.75, z + 6.6], 0.56);
  // The water comes down between the boats and the duck.
  part.add(
    'water',
    sheet(
      pick(detail, 18, 10, 6),
      pick(detail, 22, 10, 4),
      (u, v) => {
        const angle = u * Math.PI * 2;
        const size = 0.36 - 0.08 * Math.sin(v * Math.PI) + 0.22 * v ** 6;
        const ripple = 1 + 0.07 * Math.sin(angle * 5 + v * 8);
        return [
          Math.sin(angle) * size * ripple,
          6.72 - (6.72 - LEVEL) * v,
          z + 6.6 + Math.cos(angle) * size * ripple,
        ];
      },
      true,
    ),
    { colour: (_, y) => (y < 1.7 ? WATER.foam : '#a9dadd') },
  );
  for (let drop = 0; drop < pick(detail, 34, 18, 6); drop++) {
    const angle = random() * Math.PI * 2;
    const out = 0.35 + random() * 0.55;
    part.add('matte', new SphereGeometry(0.1 + random() * 0.2, 9, 6), {
      at: [Math.sin(angle) * out, LEVEL + 0.03, z + 6.6 + Math.cos(angle) * out],
      size: [1, 0.6, 1],
      colour: WATER.foam,
    });
  }
}

/** A heap of bath foam, with a few clear bubbles on it. */
function suds(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  const count = pick(detail, 20, 12, 5);
  for (let bubble = 0; bubble < count; bubble++) {
    const [turn, away] = [bubble * 2.4, Math.sqrt(bubble / count)];
    const radius = size * (0.42 - away * 0.2) * (0.8 + random() * 0.4);
    const isClear = detail < 2 && bubble % 6 === 5;
    part.add(
      isClear ? 'glass' : 'matte',
      new SphereGeometry(radius, pick(detail, 12, 8, 5), pick(detail, 8, 6, 4)),
      {
        at: [
          x + Math.sin(turn) * away * size,
          y + size * 0.42 * (1 - away ** 2) + (isClear ? radius * 1.3 : 0),
          z + Math.cos(turn) * away * size,
        ],
        colour: isClear ? '#d9f0f7' : '#f7fbfb',
      },
    );
  }
}

/** The rubber duck in the middle. It floats with the top of the water at 0. */
function duck(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    sculpt(
      blend(
        0.3,
        egg([0, 0.45, -0.1], [1.35, 0.95, 1.65]),
        ball([0, 1.95, 0.75], 0.92),
        sinew([
          [0, 0.8, -1.2, 0.6],
          [0, 1.15, -1.75, 0.36],
          [0, 1.6, -2.05, 0.14],
        ]),
        mirrored(egg([1.25, 0.75, -0.2], [0.24, 0.5, 0.85])),
      ),
      [-1.8, -0.6, -2.4],
      [1.8, 3.1, 1.95],
      pick(detail, 0.12, 0.19, 0.38),
      () => '#f8cc33',
    ),
  );
  for (const [y, tilt, tall] of [
    [1.82, 0.12, 0.13],
    [1.68, 0.3, 0.1],
  ] as const) {
    part.add('gloss', new SphereGeometry(1, pick(detail, 22, 12, 7), pick(detail, 12, 7, 4)), {
      at: [0, y, 1.65],
      turn: [tilt, 0, 0],
      size: [0.46, tall, 0.48],
      colour: '#ee7a2a',
    });
  }
  eyes(part, [0.42, 2.25, 1.44], 0.19, detail, { facing: 1 });
  // A sailor's cap.
  const cap: Point = [0, 2.92, 0.62];
  part.add('cloth', new CylinderGeometry(0.6, 0.55, 0.26, pick(detail, 30, 16, 9)), {
    at: [cap[0], cap[1] - 0.1, cap[2]],
    turn: [-0.12, 0, 0.1],
    colour: '#24466f',
  });
  part.add('cloth', new SphereGeometry(0.78, pick(detail, 30, 16, 9), pick(detail, 12, 7, 4)), {
    at: [cap[0], cap[1] + 0.12, cap[2]],
    turn: [-0.12, 0, 0.1],
    size: [1, 0.3, 1],
    colour: ENAMEL,
  });
  part.add('cloth', new SphereGeometry(0.13, 12, 8), {
    at: [cap[0] - 0.03, cap[1] + 0.38, cap[2] - 0.03],
    colour: '#c2403a',
  });
  part.add('gloss', new TorusGeometry(1, 0.07, pick(detail, 8, 5, 3), pick(detail, 36, 20, 10)), {
    at: [0, 0, -0.1],
    turn: LYING,
    size: [1.28, 1.58, 1],
    colour: WATER.foam,
  });
  return part;
}

const PAPERS = [
  { front: '#f6f0de', back: '#ebe2ca', ink: '#4a4a4c', print: 'news' },
  { front: '#fdfdf8', back: '#eef2f4', ink: '#7fa8d6', print: 'lines' },
  { front: '#f5c9d2', back: '#fdf3f0', ink: '#c2403a', print: 'dots' },
] as const;

/** A boat folded from one sheet of paper. Two people sit in the fold. */
function paperBoat(kind: number, detail: Detail): Part {
  const part = new Part();
  const { front, back, ink, print } = PAPERS[kind] as (typeof PAPERS)[number];
  type Four = readonly [Point, Point, Point, Point];
  for (const side of [-1, 1]) {
    const point = (x: number, y: number, z: number): Point => [x * side, y, z];
    const flank: Four = [
      point(0.42, -0.2, 0.85),
      point(0.42, -0.2, -0.85),
      point(0.75, 0.5, -0.55),
      point(0.75, 0.5, 0.55),
    ];
    const bow: Four = [
      point(0.42, -0.2, -0.85),
      point(0, -0.16, -1.05),
      point(0, 0.86, -1.45),
      point(0.75, 0.5, -0.55),
    ];
    const stern: Four = [
      point(0, -0.16, 1.05),
      point(0.42, -0.2, 0.85),
      point(0.75, 0.5, 0.55),
      point(0, 0.86, 1.45),
    ];
    for (const four of [flank, bow, stern]) {
      const [a, b, c, d] = four;
      const seen: Four = side > 0 ? four : [b, a, d, c];
      leaf(part, seen, front, back);
      if (detail === 2) continue;
      // Print on the outside, as if the paper had been read first.
      const lines = print === 'dots' ? 3 : pick(detail, 6, 4, 0);
      for (let line = 0; line < lines; line++) {
        const t = (line + 0.8) / (lines + 0.6);
        const [from, to] = print === 'news' && line % 3 === 2 ? [0.12, 0.62] : [0.08, 0.92];
        if (print === 'dots') {
          for (let dot = 0; dot < 4; dot++) {
            const [x, y, z] = onLeaf(seen, (dot + 0.5 + (line % 2) * 0.3) / 4.5, t, 0.015);
            part.add('cloth', new SphereGeometry(0.055, 8, 5), {
              at: [x, y, z],
              colour: ink,
            });
          }
          continue;
        }
        const thick = print === 'news' ? (line === lines - 1 ? 0.026 : 0.012) : 0.009;
        bar(
          part,
          'cloth',
          onLeaf(seen, from, t, 0.012 + thick * 0.7),
          onLeaf(seen, to, t, 0.012 + thick * 0.7),
          thick,
          ink,
          2,
        );
      }
    }
    // The fold along the top edge.
    for (const [from, to] of [
      [bow[2], bow[3]],
      [flank[2], flank[3]],
      [stern[2], stern[3]],
    ] as const) {
      bar(part, 'cloth', from, to, 0.026, front, 2);
    }
  }
  part.box('cloth', [0.86, 0.03, 1.8], { at: [0, 0.0, 0], colour: back });
  for (const { y, z } of tank.motion.boat.seats) {
    seat(
      part,
      {
        at: [0, y, z],
        width: 0.62,
        back: 0.36,
        colour: kind === 2 ? '#2f8f94' : '#c2403a',
        legs: 0.4,
      },
      detail,
    );
  }
  // The mast is a pencil, and the flag is a stamp.
  const mast = new Part();
  mast.add('gloss', new CylinderGeometry(0.045, 0.045, 1.25, 6), {
    at: [0, 0.62, 0],
    colour: '#f2b632',
  });
  mast.add('gloss', new CylinderGeometry(0.05, 0.05, 0.12, 6), {
    at: [0, 0.02, 0],
    colour: '#e98ba3',
  });
  mast.add('wood', new CylinderGeometry(0.01, 0.045, 0.16, 6), {
    at: [0, 1.32, 0],
    colour: '#e6c99a',
  });
  mast.add('gloss', new SphereGeometry(0.018, 6, 4), { at: [0, 1.4, 0], colour: '#23262a' });
  mast.add('cloth', soft([0.025, 0.34, 0.42], 0.008, detail), {
    at: [0, 0.98, 0.26],
    colour: ENAMEL,
  });
  mast.add('cloth', soft([0.034, 0.26, 0.34], 0.008, detail), {
    at: [0, 0.98, 0.26],
    colour: ['#2f8f94', '#c2403a', '#24466f'][kind] ?? TEAL,
  });
  part.join(mast, { at: [0, 0.5, 1.12], turn: [0.12, 0, 0] });
  return part;
}

/** Things that stand round a bath, all of them enormous. */
function bathroom(part: Part, detail: Detail): void {
  // A mug with two toothbrushes.
  const [mx, mz] = [-11.4, -14.4];
  part.add(
    'gloss',
    turned(
      [
        [0, 0.1],
        [1.12, 0.1],
        [1.2, 0.3],
        [1.24, 2.4],
        [1.3, 2.5],
        [1.2, 2.55],
        [1.12, 2.4],
        [1.08, 0.6],
        [0, 0.5],
      ],
      detail,
      36,
    ),
    { at: [mx, 0, mz], colour: (_, y) => (y > 1.0 && y < 1.7 ? '#e98ba3' : ENAMEL) },
  );
  for (const [dx, dz, lean, colour] of [
    [-0.4, 0.3, 0.16, TEAL],
    [0.45, -0.1, -0.2, '#e8702a'],
  ] as const) {
    const brush = new Part();
    brush.add('gloss', rounded([0.34, 5.2, 0.2], 0.09, detail), { at: [0, 2.6, 0], colour });
    const tufts = pick(detail, 8, 5, 2);
    for (let tuft = 0; tuft < tufts; tuft++) {
      brush.add('cloth', rounded([0.3, 0.9 / tufts, 0.36], 0.03, 2), {
        at: [0, 4.25 + ((tuft + 0.5) / tufts) * 0.95, 0.26],
        colour: tuft % 2 ? ENAMEL : '#9fd0e6',
      });
    }
    part.join(brush, { at: [mx + dx, 0.5, mz + dz], turn: [0.04, dx, lean] });
  }
  // Shampoo, with a bubble on its label.
  const [sx, sz] = [11.3, -14.3];
  part.add(
    'gloss',
    turned(
      [
        [0, 0.1],
        [1.2, 0.12],
        [1.32, 0.4],
        [1.3, 3.0],
        [1.1, 3.7],
        [0.46, 4.1],
        [0.44, 4.35],
      ],
      detail,
      36,
    ),
    { at: [sx, 0, sz], colour: '#8f7fc4' },
  );
  part.add('gloss', new CylinderGeometry(0.62, 0.66, 0.9, pick(detail, 26, 14, 8)), {
    at: [sx, 4.7, sz],
    colour: ENAMEL,
  });
  const label = new Part();
  label.add(
    'gloss',
    sheet(pick(detail, 16, 9, 4), 1, (u, v) => {
      const angle = (u - 0.5) * 1.9;
      return [Math.sin(angle) * 1.345, 0.9 + v * 1.9, Math.cos(angle) * 1.345];
    }),
    { colour: '#fdf3d8' },
  );
  for (const [x, y, radius] of [
    [0, 1.85, 0.42],
    [0.5, 2.35, 0.2],
    [-0.42, 1.3, 0.16],
  ] as const) {
    label.add(
      'gloss',
      new SphereGeometry(radius, pick(detail, 18, 10, 6), pick(detail, 10, 6, 4)),
      {
        at: [x, y, Math.sqrt(1.345 ** 2 - x ** 2)],
        size: [1, 1, 0.25],
        colour: '#7fc4d8',
      },
    );
  }
  part.join(label, { at: [sx, 0, sz], turn: [0, -0.62, 0] });
  suds(part, [sx - 0.1, 4.95, sz], 0.7, detail);
  // A sponge with a bar of soap on top, and a pile of towels.
  part.add('matte', rounded([2.2, 0.85, 1.4], 0.2, detail), {
    at: [11.9, 0.55, -9.9],
    turn: [0, 1.35, 0],
    colour: '#f2c94a',
  });
  part.add('gloss', rounded([1.3, 0.4, 0.8], 0.19, detail), {
    at: [11.9, 1.17, -9.8],
    turn: [0, 1.1, 0],
    colour: '#f1a9ba',
  });
  ['#2f8f94', ENAMEL, '#e98ba3', ENAMEL].forEach((colour, towel) => {
    part.add('cloth', rounded([1.35, 0.36, 2.1], 0.17, detail), {
      at: [-12.2, 0.3 + towel * 0.36, -9.6],
      turn: [0, 0.2 + towel * 0.05, 0],
      colour,
    });
  });
}

function site(detail: Detail): Part {
  const part = new Part();
  part.box('matte', [27, 0.1, 33], { at: [0, 0.02, 0], colour: '#dfe6e2' }, pick(detail, 2, 4, 99));
  if (detail < 2) {
    // A bathroom floor: white tiles, with small dark ones in a chequer.
    const size = 1.5;
    for (let column = 0; column < 18; column++) {
      for (let row = 0; row < 22; row++) {
        const [x, z] = [(column - 8.5) * size, (row - 10.5) * size];
        if (Math.abs(x) < 9.4 && Math.abs(z + 1.4) < 9) continue;
        part.box(
          'gloss',
          [size - 0.05, 0.03, size - 0.05],
          { at: [x, 0.085, z], colour: (column + row) % 2 ? '#f4f4ee' : '#7fb0b4', vary: 0.03 },
          9,
        );
      }
    }
  }
  bath(part, detail);
  calmWater(part, detail);
  taps(part, detail);
  bathroom(part, detail);
  suds(part, [9.4, LEVEL, 10.1], 1.05, detail);
  suds(part, [-9.7, LEVEL, 10.0], 0.95, detail);
  suds(part, [0, LEVEL, 7.9], 0.6, detail);
  // The chain of the plug hangs over the edge.
  for (let link = 0; link < pick(detail, 16, 10, 0); link++) {
    const share = link / 15;
    part.add('metal', new TorusGeometry(0.12, 0.035, 6, 12), {
      at: [-11.95 - Math.sin(Math.min(1, share * 2) * 1.57) * 0.25, 2.05 - share * 1.7, 1.5],
      turn: [0, link % 2 ? Math.PI / 2 : 0, 0],
      colour: PAINT.steel,
    });
  }

  platform(
    part,
    { left: -8, right: 8, near: 12.72, far: 14.7, top: DECK, front: 16.1, ways: [WAY_IN, WAY_OUT] },
    detail,
  );
  // The sign hangs from a shower rail, between two striped curtains.
  const [railY, railZ] = [DECK + 3.7, 14.5];
  bar(part, 'metal', [-4.6, railY, railZ], [4.6, railY, railZ], 0.07, PAINT.steel, detail);
  for (const side of [-1, 1]) {
    bar(
      part,
      'metal',
      [side * 4.6, DECK, railZ],
      [side * 4.6, railY, railZ],
      0.08,
      PAINT.steel,
      detail,
    );
    part.add('gloss', new SphereGeometry(0.17, pick(detail, 16, 9, 5), pick(detail, 10, 6, 4)), {
      at: [side * 4.6, railY, railZ],
      colour: BRASS,
    });
    const folds = 7;
    for (let fold = 0; fold < folds; fold++) {
      const curtain = (flip: boolean) =>
        sheet(
          pick(detail, 6, 3, 1),
          pick(detail, 8, 4, 2),
          (u, v) => {
            const across = (fold + u) / folds;
            // It is tied back a third of the way up.
            const tied = 1 - 0.55 * Math.exp(-(((v - 0.62) / 0.16) ** 2));
            const x = 4.45 - across * 1.15 * tied;
            return [side * x, railY - 0.1 - v * 3.2, railZ + Math.sin(u * Math.PI * 2) * 0.09];
          },
          flip,
        );
      const colour = fold % 2 ? ENAMEL : '#7fc4d8';
      part.add('cloth', curtain(false), { colour });
      part.add('cloth', curtain(true), { colour });
    }
    part.add(
      'cloth',
      new TorusGeometry(0.3, 0.06, pick(detail, 8, 5, 3), pick(detail, 20, 12, 7)),
      {
        at: [side * 4.18, railY - 2.08, railZ],
        turn: LYING,
        size: [1, 0.55, 1],
        colour: BRASS,
      },
    );
    for (const x of [7.7, 5.0]) {
      // Lamps like bubbles on a stalk.
      bar(
        part,
        'metal',
        [side * x, DECK, 14.5],
        [side * x, DECK + 1.9, 14.5],
        0.05,
        PAINT.steel,
        detail,
      );
      bulb(part, [side * x, DECK + 2.1, 14.5], 0.24, detail);
    }
  }
  sign(
    part,
    'WAVE TANK',
    {
      at: [0, railY - 0.85, railZ],
      wide: 5.2,
      high: 1.0,
      board: '#1f6f8a',
      size: 0.56,
      both: true,
    },
    detail,
  );
  for (const side of [-1, 1]) {
    bar(
      part,
      'metal',
      [side * 2, railY, railZ],
      [side * 2, railY - 0.38, railZ],
      0.035,
      PAINT.steel,
      detail,
    );
  }
  part.add('cloth', rounded([5, 0.12, 1.1], 0.05, detail), {
    at: [0, 0.14, 15.55],
    colour: '#e98ba3',
  });
  fence(part, HALF, [WAY_IN, WAY_OUT], detail);
  archway(part, [WAY_IN, 0, HALF[1]], true, detail);
  archway(part, [WAY_OUT, 0, HALF[1]], false, detail);
  return part;
}

export default {
  build: (detail) => ({
    static: site(detail),
    swell: waves(detail),
    plug: duck(detail),
    ...foamParts(0.45, detail),
    ...Object.fromEntries(PAPERS.map((_, kind) => [`boat-${kind}`, paperBoat(kind, detail)])),
  }),
  shading: 0.55,
  isApart: true,
} satisfies ModelSource;
