import { CylinderGeometry, SphereGeometry } from 'three';
import { PAINT, bulb, lathe, rounded, tube } from '../kit/fairground.ts';
import { COUNTER, menuBoard } from '../kit/kiosk.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { bend, jar } from '../kit/stands.ts';
import { coffee } from '../kit/treats.ts';

/** A coffee cup that is big enough to stand in, on a saucer that is big enough to stand on. */

const [LOW, HIGH] = [0.98, 1.24];
const [FOOT, RIM] = [0.2, 2.75];
const [SILL, LINTEL] = [COUNTER - 0.02, 2.12];
const GAP = 0.9;
/** The cup gets wider towards the top. */
const wide = (y: number) => LOW + ((HIGH - LOW) * (y - FOOT)) / (RIM - FOOT);
const CHINA = '#f7f1e4';
const BLUE = '#2c5f8a';

function cup(part: Part, detail: Detail): void {
  part.add(
    'gloss',
    lathe(
      [
        [0.62, 0],
        [0.7, 0.05],
        [1.2, 0.08],
        [1.45, 0.2],
        [1.47, 0.23],
        [1.42, 0.23],
        [1.05, 0.17],
        [0, 0.17],
      ],
      pick(detail, 56, 28, 14),
    ),
    { colour: CHINA },
  );
  const wall = (from: number, to: number, colour: string, gap = 0, out = 0) =>
    bend(
      part,
      { material: 'gloss', colour, radius: [wide(from) + out, wide(to) + out], from, to, gap },
      detail,
    );
  wall(FOOT, SILL, CHINA);
  wall(SILL, LINTEL, CHINA, GAP);
  wall(LINTEL, RIM, CHINA);
  wall(FOOT + 0.12, FOOT + 0.2, BLUE, 0, 0.012);
  wall(RIM - 0.2, RIM - 0.13, BLUE, 0, 0.012);
  wall(RIM - 0.1, RIM - 0.07, PAINT.gold, 0, 0.012);
  // A rounded lip, then the coffee itself, with a swirl of cream.
  part.add(
    'gloss',
    lathe(
      [
        [HIGH - 0.09, RIM - 0.05],
        [HIGH - 0.07, RIM + 0.02],
        [HIGH - 0.03, RIM + 0.04],
        [HIGH + 0.01, RIM + 0.02],
        [HIGH + 0.012, RIM - 0.03],
      ].reverse() as [number, number][],
      pick(detail, 48, 24, 12),
    ),
    { colour: CHINA },
  );
  part.add(
    'gloss',
    new CylinderGeometry(HIGH - 0.06, HIGH - 0.06, 0.04, pick(detail, 40, 20, 10)),
    {
      at: [0, RIM - 0.08, 0],
      colour: '#6b3f22',
    },
  );
  // The handle, at the side.
  part.add(
    'gloss',
    sweep({
      path: [
        [-1.12, 2.3, 0],
        [-1.38, 2.36, 0],
        [-1.47, 2.0, 0],
        [-1.42, 1.45, 0],
        [-1.25, 1.05, 0],
        [-1.02, 0.98, 0],
      ],
      rows: pick(detail, 30, 14, 6),
      sides: pick(detail, 14, 8, 5),
      radius: () => 0.085,
    }),
    { colour: CHINA },
  );
}

function counter(part: Part, detail: Detail): void {
  bend(
    part,
    {
      material: 'wood',
      colour: PAINT.darkOak,
      radius: [wide(SILL) + 0.24, wide(SILL) + 0.24],
      from: SILL,
      to: SILL + 0.06,
      thick: 0.52,
      only: GAP + 0.06,
    },
    detail,
  );
  if (detail === 2) return;
  const top = SILL + 0.06;
  // The machine: a brass boiler with an eagle's worth of pipes and levers.
  part.add('metal', rounded([0.7, 0.4, 0.42], 0.05, detail), {
    at: [-0.12, top + 0.32, 0.5],
    colour: '#d9dee1',
  });
  part.add('gold', new CylinderGeometry(0.16, 0.16, 0.66, pick(detail, 24, 12, 0)), {
    at: [-0.12, top + 0.6, 0.48],
    turn: [0, 0, Math.PI / 2],
    colour: PAINT.brass,
  });
  part.add('metal', rounded([0.74, 0.06, 0.5], 0.02, detail), {
    at: [-0.12, top + 0.04, 0.54],
    colour: '#aab3b8',
  });
  for (const x of [-0.32, -0.12, 0.08]) {
    part.add('metal', new CylinderGeometry(0.045, 0.045, 0.09, pick(detail, 14, 8, 0)), {
      at: [x, top + 0.25, 0.75],
      colour: '#8f999f',
    });
    part.add('wood', new CylinderGeometry(0.014, 0.018, 0.16, 8), {
      at: [x, top + 0.24, 0.85],
      turn: [Math.PI / 2 - 0.15, 0, 0],
      colour: '#2f211a',
    });
    part.add(
      'gloss',
      lathe(
        [
          [0, 0],
          [0.028, 0],
          [0.042, 0.05],
          [0.036, 0.05],
        ],
        pick(detail, 14, 8, 0),
      ),
      {
        at: [x, top + 0.075, 0.76],
        colour: PAINT.white,
      },
    );
  }
  for (const [index, x] of [0.36, 0.5].entries()) {
    part.join(coffee(index === 0 ? detail : 1), {
      at: [x, top + 0.12, 0.93 - index * 0.12],
      turn: [0, index * 2, 0],
      size: 1.9,
    });
  }
  // Jars of beans on a shelf that follows the back wall.
  bend(
    part,
    {
      material: 'wood',
      colour: PAINT.oak,
      radius: [1.02, 1.02],
      from: 1.62,
      to: 1.66,
      thick: 0.24,
      gap: 1.9,
    },
    detail,
  );
  for (let index = 0; index < 6; index++) {
    const angle = Math.PI + (index - 2.5) * 0.28;
    jar(
      part,
      [Math.sin(angle) * 0.9, 1.66, Math.cos(angle) * 0.9],
      { wide: 0.085, tall: 0.26 },
      [['#4a2c1a', '#7a4a2a', '#c79a62'][index % 3] as string, PAINT.brass],
      detail,
    );
  }
  menuBoard(part, [-1.0, 1.62, 0.76], -0.95, detail);
  // Lamps over the counter.
  for (let index = 0; index < 5; index++) {
    const angle = (index - 2) * 0.34;
    bulb(part, [Math.sin(angle) * 1.2, LINTEL - 0.04, Math.cos(angle) * 1.2], 0.045, detail);
  }
}

function stall(detail: Detail): Part {
  const part = new Part();
  cup(part, detail);
  counter(part, detail);
  // Coffee beans painted round the cup.
  for (let index = 0; index < pick(detail, 9, 9, 0); index++) {
    const angle = Math.PI + (index - 4) * 0.42;
    const y = 1.72 + (index % 2) * 0.14;
    for (const half of [-1, 1]) {
      part.add('matte', new SphereGeometry(0.13, pick(detail, 16, 8, 0), pick(detail, 10, 6, 0)), {
        at: [
          Math.sin(angle) * wide(y) + Math.cos(angle) * half * 0.075,
          y,
          Math.cos(angle) * wide(y) - Math.sin(angle) * half * 0.075,
        ],
        turn: [0, angle, 0.3],
        size: [0.62, 1.15, 0.2],
        colour: '#6b3f22',
      });
    }
  }
  // Steam, in three curls of white that hold still, and a dollop of cream.
  part.add('matte', new SphereGeometry(0.62, pick(detail, 26, 14, 8), pick(detail, 12, 7, 4)), {
    at: [0, RIM - 0.06, 0],
    size: [1, 0.22, 1],
    colour: '#f3e2c4',
  });
  const swirl = Array.from(
    { length: pick(detail, 40, 20, 10) },
    (_, index, share = index / (pick(detail, 40, 20, 10) - 1)): [number, number, number] => {
      const angle = share * Math.PI * 5;
      const out = 0.52 * (1 - share) ** 0.8;
      return [Math.sin(angle) * out, RIM + 0.06 + share * 0.24, Math.cos(angle) * out];
    },
  );
  part.add('matte', tube(swirl, 0.09, 2), { colour: '#fff6e2' });
  for (const [x, z, tall] of [
    [0, 0, 1.45],
    [-0.5, 0.1, 1.05],
    [0.48, -0.12, 1.15],
  ] as const) {
    part.add(
      'gloss',
      sweep({
        path: [0, 0.2, 0.4, 0.6, 0.8, 1].map((share) => [
          x + Math.sin(share * 6.4) * 0.15,
          RIM + 0.15 + share * tall,
          z,
        ]),
        rows: pick(detail, 26, 12, 5),
        sides: pick(detail, 9, 6, 4),
        radius: (along) => 0.012 + 0.052 * Math.sin(Math.min(1, along * 1.02) * Math.PI) ** 0.7,
      }),
      { colour: '#ffffff' },
    );
  }
  return part;
}

export default {
  build: (detail) => ({ static: stall(detail) }),
  shading: 0.45,
} satisfies ModelSource;
