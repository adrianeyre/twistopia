import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, bar, beam, lathe, planks, rounded, sheet, tube } from '../kit/fairground.ts';
import { toyMonkey } from '../kit/keepsakes.ts';
import { COUNTER } from '../kit/kiosk.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { spread } from '../kit/plants.ts';
import { board, lights } from '../kit/stands.ts';

/** An open booth with a canvas back. Coconuts sit in cups on posts, just out of easy reach. */

type Point = [number, number, number];
const [HALF, FRONT, BACK] = [1.36, 1.1, -1.22];
const [LOW, HIGH] = [2.3, 2.86];
const [RED, STRAW] = ['#c8452f', '#e9d3a0'];

/** A hairy coconut with its three eyes towards +Z. */
function coconut(size: number, detail: Detail): Part {
  const part = new Part();
  part.add('wood', new SphereGeometry(size, pick(detail, 18, 10, 6), pick(detail, 12, 7, 5)), {
    size: [1, 1.08, 1],
    colour: (x, y, z) =>
      Math.sin(x * 90 + y * 40) * Math.cos(z * 80) > 0.2 ? '#6b4527' : '#7f5432',
  });
  if (detail === 2) return part;
  for (const [x, y] of [
    [-0.24, 0.3],
    [0.24, 0.3],
    [0, 0.0],
  ] as const) {
    part.add('matte', new SphereGeometry(size * 0.13, 8, 5), {
      at: [x * size, y * size, size * Math.sqrt(1 - x * x - y * y) * 0.98],
      size: [1, 1, 0.5],
      colour: '#2c1a10',
    });
  }
  const hairs = pick(detail, 26, 8, 0);
  for (let index = 0; index < hairs; index++) {
    const [angle, up] = [random() * Math.PI * 2, spread(-0.9, 1.2)];
    const at = (out: number, lift: number): Point => [
      Math.sin(angle) * Math.cos(up) * size * out,
      Math.sin(up) * size * out * 1.08 - lift,
      Math.cos(angle) * Math.cos(up) * size * out,
    ];
    part.add('wood', tube([at(0.98, 0), at(1.12, size * 0.1)], size * 0.02, 2), {
      colour: '#a67a4a',
    });
  }
  return part;
}

function booth(part: Part, detail: Detail): void {
  planks(part, [0, 0.12, -0.05], [2.8, 2.6], PAINT.pine, detail);
  for (const x of [-HALF, HALF]) {
    beam(part, [x, 0, FRONT], [x, HIGH, FRONT], 0.12, PAINT.darkOak);
    beam(part, [x, 0, BACK], [x, LOW, BACK], 0.12, PAINT.darkOak);
  }
  // Striped canvas at the back and sides, gathered a little so that it hangs in folds.
  const stripes = 12;
  for (let index = 0; index < stripes; index++) {
    const colour = index % 2 ? STRAW : RED;
    const cloth = (at: (u: number, v: number) => Point) =>
      part.add('cloth', sheet(pick(detail, 5, 2, 1), pick(detail, 4, 2, 1), at), { colour });
    const fold = (u: number) => Math.sin((index + u) * Math.PI) * 0.035;
    cloth((u, v) => [
      ((index + u) / stripes - 0.5) * HALF * 2,
      0.14 + v * (LOW - 0.14),
      BACK + 0.04 + fold(u),
    ]);
    if (index >= 8) continue;
    for (const side of [-1, 1]) {
      cloth((u, v) => {
        const z = BACK + ((index + u) / 8) * 1.62;
        const top = LOW + ((z - BACK) / (FRONT - BACK)) * (HIGH - LOW);
        return [side * (HALF - 0.02 + fold(u)), 0.14 + v * (top - 0.14), z];
      });
    }
  }
  // The counter, with a painted front.
  part.add('wood', rounded([HALF * 2 + 0.14, 0.07, 0.42], 0.02, detail), {
    at: [0, COUNTER - 0.12, FRONT],
    colour: PAINT.oak,
  });
  const boards = pick(detail, 11, 11, 11);
  for (let index = 0; index < boards; index++) {
    part.add(
      'gloss',
      rounded([(HALF * 2) / boards - 0.01, 0.78, 0.05], 0.01, detail === 0 ? 1 : detail),
      {
        at: [((index + 0.5) / boards - 0.5) * HALF * 2, 0.51, FRONT + 0.06],
        colour: index % 2 ? STRAW : RED,
      },
    );
  }
}

function targets(part: Part, detail: Detail): void {
  const row = [
    [-0.92, 1.42, -0.82],
    [-0.46, 1.72, -0.92],
    [0, 1.42, -0.72],
    [0.46, 1.72, -0.92],
    [0.92, 1.42, -0.82],
  ] as const;
  for (const [index, [x, y, z]] of row.entries()) {
    beam(part, [x, 0.12, z], [x, y - 0.1, z], 0.07, index % 2 ? RED : PAINT.cream, 0.04);
    if (detail < 2) {
      for (let band = 0; band < 3; band++) {
        part.box('gloss', [0.076, 0.1, 0.076], {
          at: [x, y - 0.3 - band * 0.26, z],
          colour: index % 2 ? PAINT.cream : RED,
        });
      }
    }
    part.add(
      'metal',
      lathe(
        [
          [0.03, -0.12],
          [0.075, -0.07],
          [0.11, 0.0],
          [0.1, 0.0],
          [0.06, -0.06],
        ],
        pick(detail, 18, 10, 6),
      ),
      {
        at: [x, y, z],
        colour: '#8f999f',
      },
    );
    // The second one is knocked off already, and lies on the floor.
    const isDown = index === 3;
    part.join(coconut(0.125, detail), {
      at: isDown ? [0.62, 0.25, -0.35] : [x, y + 0.075, z],
      turn: isDown ? [0.9, 0.6, 1.1] : [0, index * 0.5 - 1, 0],
    });
  }
  if (detail === 2) return;
  // Wooden balls to throw, in trays along the counter, and one that has just missed.
  for (const x of [-0.75, 0.25]) {
    part.add('gloss', rounded([0.56, 0.07, 0.26], 0.02, detail), {
      at: [x, COUNTER - 0.055, FRONT + 0.02],
      colour: PAINT.navy,
    });
    for (let ball = 0; ball < 7; ball++) {
      const upper = ball >= 5;
      part.add('gloss', new SphereGeometry(0.052, pick(detail, 14, 8, 0), pick(detail, 10, 6, 0)), {
        at: [
          x - 0.2 + (upper ? (ball - 5) * 0.11 + 0.14 : ball * 0.1),
          COUNTER + (upper ? 0.085 : 0.012),
          FRONT + 0.02,
        ],
        colour: ['#e9c46a', '#d2352b', '#2f7fb8'][ball % 3] as string,
      });
    }
  }
  part.add('gloss', new SphereGeometry(0.052, 12, 8), {
    at: [-0.3, 0.17, -0.2],
    colour: '#d2352b',
  });
}

function roof(part: Part, detail: Detail): void {
  const stripes = 12;
  const at = (u: number, v: number): Point => [
    (u - 0.5) * (HALF * 2 + 0.24),
    HIGH + 0.06 - v * (HIGH - LOW) - Math.sin(v * Math.PI) * 0.05,
    FRONT + 0.22 - v * (FRONT - BACK + 0.36),
  ];
  for (let index = 0; index < stripes; index++) {
    const colour = index % 2 ? STRAW : RED;
    part.add(
      'cloth',
      sheet(1, pick(detail, 8, 4, 1), (u, v) => at((index + u) / stripes, 1 - v)),
      { colour },
    );
    part.add(
      'cloth',
      sheet(pick(detail, 6, 3, 1), 1, (u, v) => {
        const [x, y, z] = at((index + u) / stripes, 0);
        return [x, y - (1 - v) * (0.12 + 0.12 * Math.sin(u * Math.PI)), z + 0.01];
      }),
      { colour: index % 2 ? RED : STRAW },
    );
  }
  bar(
    part,
    'wood',
    [-HALF - 0.1, HIGH, FRONT + 0.2],
    [HALF + 0.1, HIGH, FRONT + 0.2],
    0.035,
    PAINT.darkOak,
    detail,
  );
}

function sign(part: Part, detail: Detail): void {
  const y = HIGH + 0.42;
  board(part, [0, y, FRONT + 0.05], [1.9, 0.44], PAINT.navy, detail);
  for (const x of [-0.7, 0.7]) {
    beam(part, [x, HIGH, FRONT + 0.02], [x, y, FRONT + 0.02], 0.06, PAINT.darkOak);
  }
  // A coconut split in two by a flying ball, so nobody needs to read anything.
  const half = (side: number) => {
    const nut = new Part();
    nut.add(
      'wood',
      new SphereGeometry(
        0.34,
        pick(detail, 22, 12, 7),
        pick(detail, 9, 5, 3),
        0,
        Math.PI * 2,
        0,
        Math.PI / 2,
      ),
      {
        colour: '#7a5030',
      },
    );
    nut.add(
      'matte',
      lathe(
        [
          [0.338, 0],
          [0.28, 0.0],
          [0.24, 0.07],
          [0.12, 0.13],
          [0, 0.15],
        ],
        pick(detail, 22, 12, 7),
      ),
      {
        turn: [Math.PI, 0, 0],
        at: [0, 0.001, 0],
        colour: (_x, py) => (py > -0.004 ? '#8c5f3a' : '#fbf6ea'),
      },
    );
    nut.add('matte', new CylinderGeometry(0.336, 0.336, 0.004, pick(detail, 22, 12, 7)), {
      colour: '#fbf6ea',
    });
    nut.add('matte', new CylinderGeometry(0.2, 0.2, 0.008, pick(detail, 22, 12, 7)), {
      colour: '#e5dcc6',
    });
    part.join(nut, {
      at: [side * 0.33 + 0.02, y + 0.46, FRONT + 0.02],
      turn: [-1.15, side * 0.42, 0],
    });
  };
  half(-1);
  half(1);
  part.add('gloss', new SphereGeometry(0.12, pick(detail, 18, 10, 6), pick(detail, 12, 7, 4)), {
    at: [0.02, y + 0.86, FRONT + 0.05],
    colour: PAINT.yellow,
  });
  if (detail === 2) return;
  for (const x of [-0.62, 0, 0.62]) {
    part.add('gold', new TorusGeometry(0.11, 0.016, 6, pick(detail, 20, 10, 0)), {
      at: [x, y, FRONT + 0.09],
      colour: PAINT.gold,
    });
    part.add('gloss', new SphereGeometry(0.06, 12, 8), {
      at: [x, y, FRONT + 0.09],
      size: [1, 1, 0.4],
      colour: RED,
    });
  }
}

function stall(detail: Detail): Part {
  const part = new Part();
  booth(part, detail);
  targets(part, detail);
  roof(part, detail);
  sign(part, detail);
  if (detail === 2) return part;
  // Prizes hang from the front beam by their tails.
  for (const [index, x] of [-1.12, -0.78, 0.8, 1.13].entries()) {
    const y = HIGH - 0.42 - (index % 2) * 0.12;
    bar(part, 'cloth', [x, y + 0.12, FRONT], [x, HIGH, FRONT + 0.1], 0.006, PAINT.white, 2);
    part.join(toyMonkey(detail === 0 ? 1 : 2), {
      at: [x, y, FRONT],
      turn: [0, Math.PI, 0],
      size: 1.3,
    });
  }
  lights(
    part,
    [-HALF, HIGH - 0.02, FRONT + 0.26],
    [HALF, HIGH - 0.02, FRONT + 0.26],
    { sag: 0.1, count: 12 },
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: stall(detail) }),
  shading: 0.5,
} satisfies ModelSource;
