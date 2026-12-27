import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { cutout, polygon } from '../kit/buildings.ts';
import { PAINT, bar, beam, lathe, planks, rounded, sheet, tube } from '../kit/fairground.ts';
import { cuddlyBear } from '../kit/keepsakes.ts';
import { COUNTER } from '../kit/kiosk.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { board, lights } from '../kit/stands.ts';

/**
 * A deep booth with a painted night sky at the back. Tin stars, moons and ducks stand in rows in
 * front of it, and cork guns lie on the counter.
 */

type Point = [number, number, number];
const [HALF, FRONT, BACK] = [1.36, 1.1, -1.24];
const [LOW, HIGH] = [2.45, 2.85];
const [NIGHT, TEAL, CREAM, CORAL] = ['#1f2f57', '#1f7f86', '#f6e7c4', '#e0603f'];

const starOutline = (size: number, points = 5): (readonly [number, number])[] =>
  Array.from({ length: points * 2 }, (_, index) => {
    const angle = (index / (points * 2)) * Math.PI * 2;
    const out = index % 2 ? size * 0.45 : size;
    return [Math.sin(angle) * out, Math.cos(angle) * out] as const;
  });

const DUCK: readonly (readonly [number, number])[] = [
  [-0.15, 0.02],
  [-0.19, 0.12],
  [-0.1, 0.09],
  [0.0, 0.1],
  [0.03, 0.17],
  [0.02, 0.23],
  [0.07, 0.28],
  [0.13, 0.26],
  [0.15, 0.21],
  [0.21, 0.19],
  [0.15, 0.16],
  [0.14, 0.09],
  [0.13, 0.0],
  [0.07, -0.05],
  [-0.08, -0.05],
];

function booth(part: Part, detail: Detail): void {
  planks(part, [0, 0.12, -0.05], [2.8, 2.6], PAINT.pine, detail);
  for (const x of [-HALF, HALF]) {
    beam(part, [x, 0, FRONT], [x, HIGH, FRONT], 0.13, TEAL, 0.03);
    beam(part, [x, 0, BACK], [x, LOW, BACK], 0.12, PAINT.darkOak);
    // Boarded sides, painted like the sky further in.
    const boards = pick(detail, 9, 9, 3);
    for (let index = 0; index < boards; index++) {
      const deep = (FRONT - BACK) / boards;
      part.box('gloss', [0.05, LOW - 0.12, deep - 0.01], {
        at: [x, (LOW + 0.12) / 2, BACK + (index + 0.5) * deep],
        colour: index % 2 ? TEAL : '#1b7078',
      });
    }
  }
  part.box('matte', [HALF * 2, LOW - 0.12, 0.05], {
    at: [0, (LOW + 0.12) / 2, BACK],
    colour: NIGHT,
  });
  if (detail < 2) {
    // Painted stars, too small and too flat to be mistaken for targets.
    for (let index = 0; index < 34; index++) {
      const [x, y] = [((index * 0.618) % 1) * 2.5 - 1.25, 1.1 + ((index * 0.383) % 1) * 1.2];
      part.add('matte', new CylinderGeometry(0.012, 0.012, 0.004, 6), {
        at: [x, y, BACK + 0.028],
        turn: [Math.PI / 2, 0, 0],
        size: 0.7 + (index % 3) * 0.5,
        colour: '#cfdcf5',
      });
    }
  }
  part.add('wood', rounded([HALF * 2 + 0.16, 0.07, 0.46], 0.02, detail), {
    at: [0, COUNTER - 0.12, FRONT],
    colour: PAINT.oak,
  });
  const panels = 5;
  for (let index = 0; index < panels; index++) {
    const wide = (HALF * 2) / panels;
    const x = (index + 0.5) * wide - HALF;
    part.add('gloss', rounded([wide - 0.015, 0.8, 0.06], 0.012, detail), {
      at: [x, 0.52, FRONT + 0.07],
      colour: index % 2 ? CREAM : CORAL,
    });
    part.add('gold', cutout(polygon(starOutline(0.17)), 0.02, detail), {
      at: [x, 0.53, FRONT + 0.1],
      colour: PAINT.gold,
    });
  }
}

/** Three shelves of tin targets, each a step higher and further back. */
function targets(part: Part, detail: Detail): void {
  const duck = cutout(polygon(DUCK), 0.03, detail);
  const star = cutout(polygon(starOutline(0.16)), 0.03, detail);
  const ring = (at: Point, size: number) => {
    for (const [index, share] of [1, 0.68, 0.36].entries()) {
      part.add(
        'gloss',
        new CylinderGeometry(
          size * share,
          size * share,
          0.03 + index * 0.008,
          pick(detail, 26, 14, 9),
        ),
        { at, turn: [Math.PI / 2, 0, 0], colour: index % 2 ? CREAM : '#d2352b' },
      );
    }
  };
  for (const [row, y, z] of [
    [0, 1.12, -0.55],
    [1, 1.5, -0.8],
    [2, 1.94, -1.02],
  ] as const) {
    part.add('gloss', rounded([HALF * 2 - 0.08, 0.15, 0.09], 0.015, detail), {
      at: [0, y - 0.11, z],
      colour: row === 1 ? CORAL : CREAM,
    });
    if (detail < 2) {
      // A wavy front edge hides the rail that the targets stand on.
      for (let index = 0; index < 14; index++) {
        part.add(
          'gloss',
          new CylinderGeometry(0.095, 0.095, 0.02, 14, 1, false, -Math.PI / 2, Math.PI),
          {
            at: [((index + 0.5) / 14 - 0.5) * (HALF * 2 - 0.1), y - 0.04, z + 0.055],
            turn: [Math.PI / 2, 0, 0],
            colour: row === 1 ? '#c94e30' : '#e9d3a0',
          },
        );
      }
    }
    const count = 5 - (row === 2 ? 1 : 0);
    for (let index = 0; index < count; index++) {
      const x = ((index + 0.5) / count - 0.5) * 2.4;
      // One in each row has been hit, and lies flat.
      const isDown = index === (row * 2 + 1) % count;
      if (isDown) continue;
      if (row === 0)
        part.add('gloss', duck, { at: [x, y + 0.06, z - 0.015], colour: PAINT.yellow });
      else if (row === 1)
        part.add('gold', star, { at: [x, y + 0.16, z - 0.015], colour: PAINT.gold });
      else ring([x, y + 0.2, z], 0.17);
      if (row === 0 && detail < 2) {
        part.add('gloss', new SphereGeometry(0.014, 8, 6), {
          at: [x + 0.09, y + 0.275, z + 0.018],
          colour: '#17120f',
        });
      }
    }
  }
}

/** A cork gun: a wooden stock, a brass barrel, and the cork on a string. */
function gun(detail: Detail): Part {
  const part = new Part();
  part.add(
    'wood',
    cutout(
      polygon([
        [-0.42, -0.1],
        [-0.42, 0.03],
        [-0.18, 0.045],
        [0.18, 0.04],
        [0.18, -0.005],
        [-0.1, -0.015],
        [-0.16, -0.045],
      ]),
      0.05,
      detail,
    ),
    { at: [0, 0, -0.025], colour: '#8a4a2c' },
  );
  part.add('gold', new CylinderGeometry(0.02, 0.02, 0.5, pick(detail, 14, 8, 5)), {
    at: [0.24, 0.045, 0],
    turn: [0, 0, Math.PI / 2],
    colour: PAINT.gold,
  });
  if (detail === 2) return part;
  part.add('gold', new TorusGeometry(0.032, 0.006, 5, 14), {
    at: [-0.07, -0.045, 0],
    colour: PAINT.gold,
  });
  part.add('wood', new CylinderGeometry(0.016, 0.021, 0.05, 10), {
    at: [0.51, 0.045, 0],
    turn: [0, 0, -Math.PI / 2],
    colour: '#d9b48a',
  });
  return part;
}

function counter(part: Part, detail: Detail): void {
  const toy = gun(detail);
  for (const [index, x] of [-0.86, 0, 0.86].entries()) {
    // Each rests on a little stand, pointing at the targets.
    part.join(toy, {
      at: [x, COUNTER + 0.03, FRONT - 0.02],
      turn: [0, Math.PI / 2 + (index - 1) * 0.12, 0.1],
    });
    if (detail === 2) continue;
    part.add('metal', new CylinderGeometry(0.05, 0.07, 0.06, 12), {
      at: [x, COUNTER - 0.06, FRONT - 0.1],
      colour: '#53595e',
    });
    part.add(
      'gloss',
      lathe(
        [
          [0.09, 0],
          [0.1, 0.07],
          [0.085, 0.07],
          [0.08, 0.02],
          [0, 0.02],
        ],
        pick(detail, 18, 10, 0),
      ),
      { at: [x + 0.32, COUNTER - 0.085, FRONT + 0.06], colour: TEAL },
    );
    for (let cork = 0; cork < 5; cork++) {
      const angle = cork * 1.26;
      part.add('wood', new CylinderGeometry(0.016, 0.02, 0.045, 8), {
        at: [
          x + 0.32 + Math.sin(angle) * 0.045,
          COUNTER - 0.03,
          FRONT + 0.06 + Math.cos(angle) * 0.045,
        ],
        turn: [angle, 0, 1.2],
        colour: '#d9b48a',
      });
    }
  }
}

function roof(part: Part, detail: Detail): void {
  const stripes = 10;
  const at = (u: number, v: number): Point => [
    (u - 0.5) * (HALF * 2 + 0.26),
    HIGH + 0.05 - v * (HIGH - LOW) - Math.sin(v * Math.PI) * 0.04,
    FRONT + 0.26 - v * (FRONT - BACK + 0.4),
  ];
  for (let index = 0; index < stripes; index++) {
    part.add(
      'cloth',
      sheet(1, pick(detail, 8, 4, 1), (u, v) => at((index + u) / stripes, 1 - v)),
      { colour: index % 2 ? CREAM : TEAL },
    );
    part.add(
      'cloth',
      sheet(pick(detail, 6, 3, 1), 1, (u, v) => {
        const [x, y, z] = at((index + u) / stripes, 0);
        return [x, y - (1 - v) * (0.12 + 0.11 * Math.sin(u * Math.PI)), z + 0.01];
      }),
      { colour: index % 2 ? TEAL : CREAM },
    );
  }
}

function sign(part: Part, detail: Detail): void {
  const y = HIGH + 0.52;
  for (const x of [-0.6, 0.6]) beam(part, [x, HIGH, FRONT], [x, y, FRONT], 0.06, PAINT.darkOak);
  board(part, [0, y - 0.08, FRONT + 0.05], [1.7, 0.36], NIGHT, detail);
  // A target with a star that has just been hit, so nobody needs to read anything.
  for (const [index, share] of [1, 0.74, 0.48, 0.22].entries()) {
    part.add(
      'gloss',
      new CylinderGeometry(
        0.46 * share,
        0.46 * share,
        0.07 + index * 0.012,
        pick(detail, 40, 20, 12),
      ),
      {
        at: [0, y + 0.28, FRONT + 0.1],
        turn: [Math.PI / 2, 0, 0],
        colour: index % 2 ? CREAM : '#d2352b',
      },
    );
  }
  part.add('gold', cutout(polygon(starOutline(0.2)), 0.05, detail), {
    at: [0.46, y + 0.62, FRONT + 0.14],
    turn: [0, 0, 0.3],
    colour: PAINT.gold,
  });
  if (detail === 2) return;
  part.add(
    'matte',
    tube(
      [
        [0.02, y + 0.28, FRONT + 0.16],
        [0.2, y + 0.4, FRONT + 0.24],
        [0.34, y + 0.54, FRONT + 0.18],
      ],
      0.012,
      2,
    ),
    { colour: CREAM },
  );
  for (const x of [-0.68, 0.68]) {
    part.add('gold', cutout(polygon(starOutline(0.11)), 0.03, detail), {
      at: [x, y - 0.08, FRONT + 0.08],
      colour: PAINT.gold,
    });
  }
}

function stall(detail: Detail): Part {
  const part = new Part();
  booth(part, detail);
  targets(part, detail);
  counter(part, detail);
  roof(part, detail);
  sign(part, detail);
  if (detail === 2) return part;
  for (const [index, x] of [-1.14, -0.8, 0.8, 1.14].entries()) {
    const y = HIGH - 0.44 - (index % 2) * 0.1;
    bar(part, 'cloth', [x, y + 0.12, FRONT], [x, HIGH, FRONT + 0.1], 0.006, PAINT.white, 2);
    part.join(cuddlyBear(detail === 0 ? 1 : 2), {
      at: [x, y, FRONT],
      turn: [0, Math.PI, 0],
      size: 1.3,
    });
  }
  lights(
    part,
    [-HALF, HIGH - 0.02, FRONT + 0.3],
    [HALF, HIGH - 0.02, FRONT + 0.3],
    { sag: 0.1, count: 12 },
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: stall(detail) }),
  shading: 0.5,
} satisfies ModelSource;
