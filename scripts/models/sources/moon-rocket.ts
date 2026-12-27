import { Color, CylinderGeometry, Shape, SphereGeometry, TorusGeometry } from 'three';
import { bar, lathe, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { around, plaque, polar, star } from '../kit/round.ts';
import { TURN, hazard, hullWindow, making } from '../kit/shows.ts';
import type { Flat, Point } from '../kit/shows.ts';
import { MOON_DUST, bolts, heap, rubble } from '../kit/zones.ts';

/** Six metres square. The hatch and its steps look towards +Z. */

const [WHITE, RED, DARK, STEEL, LIGHT] = ['#f2f3f6', '#e8442f', '#3a4156', '#a8afbf', '#46dcff'];
const TAIL = 1.35;
const TOP = 7.9;

/** How wide the hull is at a height: a belly low down, and a point at the top. */
const wide = (y: number): number => {
  const share = Math.min(1, Math.max(0, (y - TAIL) / (TOP - TAIL)));
  return share < 0.3
    ? 0.68 + 0.42 * Math.sin((share / 0.3) * (Math.PI / 2))
    : 1.1 * Math.max(0, 1 - ((share - 0.3) / 0.7) ** 2.1) ** 0.86;
};

const slice = (from: number, to: number, rows: number, out = 0): Flat[] =>
  Array.from({ length: rows + 1 }, (_, index) => {
    const y = from + ((to - from) * index) / rows;
    return [wide(y) + out, y];
  });

function hull(part: Part, detail: Detail): void {
  const sides = pick(detail, 56, 28, 14);
  const rows = (count: number) => pick(detail, count, Math.ceil(count / 2), Math.ceil(count / 4));
  part.add('gloss', lathe(slice(TAIL, 6.05, rows(22)), sides), { colour: WHITE });
  part.add('gloss', lathe(slice(6.05, TOP, rows(14)), sides), { colour: RED });
  part.add('gloss', lathe(slice(2.02, 2.34, rows(3), 0.012), sides), { colour: RED });
  part.add('gloss', lathe(slice(2.42, 2.5, 1, 0.012), sides), { colour: DARK });
  part.add('metal', new CylinderGeometry(wide(TAIL) - 0.02, 0.5, 0.2, sides), {
    at: [0, TAIL - 0.08, 0],
    colour: DARK,
  });
  part.add('gold', new SphereGeometry(0.09, pick(detail, 16, 9, 5), pick(detail, 12, 7, 4)), {
    at: [0, TOP + 0.02, 0],
    colour: '#f0b440',
  });
  bar(part, 'gold', [0, TOP, 0], [0, TOP + 0.55, 0], 0.022, '#f0b440', detail);
  if (detail === 2) return;
  // Raised seams where one ring of plates meets the next, and between the plates.
  for (const y of [3.3, 5.0, 6.05])
    part.add('metal', new TorusGeometry(wide(y), 0.018, 5, sides), {
      at: [0, y, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: STEEL,
    });
  if (detail > 0) return;
  around(
    8,
    (angle) => {
      const heights = [2.52, 3.0, 3.5, 4.0, 4.5, 5.0, 5.5, 6.03];
      for (const [index, y] of heights.slice(1).entries()) {
        const from = heights[index] as number;
        const at = (height: number) => polar(angle, wide(height) - 0.002, height);
        bar(part, 'metal', at(from), at(y), 0.008, '#c3c9d6', 1);
      }
    },
    0.5,
  );
  const places: Point[] = [];
  around(32, (angle) => places.push(polar(angle, wide(2.7), 2.7), polar(angle, wide(5.85), 5.85)));
  bolts(part, places, 0.022, detail, { colour: '#b4bac8' });
}

/** The fins, which are also its legs, and the bell that the fire comes out of. */
function tail(part: Part, detail: Detail): void {
  const outline = new Shape()
    .moveTo(0.55, 3.1)
    .bezierCurveTo(1.15, 2.75, 1.75, 2.1, 1.86, 0.62)
    .lineTo(1.6, 0.62)
    .bezierCurveTo(1.5, 1.15, 1.2, 1.45, 0.55, 1.5)
    .lineTo(0.55, 3.1);
  around(
    4,
    (angle) => {
      const fin = making((one) => {
        one.add('gloss', plaque(outline, 0.15, detail), { colour: RED });
        bar(one, 'metal', [1.73, 0.3, 0], [1.73, 0.78, 0], 0.075, STEEL, detail);
        one.add('metal', new CylinderGeometry(0.17, 0.22, 0.1, pick(detail, 18, 10, 6)), {
          at: [1.73, 0.3, 0],
          colour: DARK,
        });
        if (detail < 2)
          for (const side of [-1, 1])
            one.add('gloss', new CylinderGeometry(0.13, 0.13, 0.02, 20), {
              at: [1.3, 1.95, side * 0.08],
              turn: [Math.PI / 2, 0, 0],
              colour: WHITE,
            });
      });
      part.join(fin, { turn: [0, angle, 0] });
    },
    0.5,
  );
  const sides = pick(detail, 32, 18, 9);
  const bell: Flat[] = [
    [0.52, 0.62],
    [0.46, 0.8],
    [0.34, 1.0],
    [0.28, 1.2],
  ];
  part.add('metal', lathe(bell, sides), { colour: '#6d7488' });
  part.add(
    'glow',
    lathe(
      [...bell].reverse().map(([x, y]): Flat => [x - 0.03, y]),
      sides,
    ),
    {
      colour: (_, y) =>
        new Color('#ff6a24').lerp(new Color('#ffe08a'), Math.max(0, (y - 0.62) / 0.58)),
    },
  );
  part.add('glow', new CylinderGeometry(0.27, 0.27, 0.02, sides), {
    at: [0, 1.16, 0],
    colour: '#fff2b8',
  });
  if (detail < 2)
    for (const [out, y] of bell.slice(0, 3))
      part.add('metal', new TorusGeometry(out, 0.02, 5, sides), {
        at: [0, y, 0],
        turn: [Math.PI / 2, 0, 0],
        colour: DARK,
      });
}

/** Portholes, the hatch, and the steps up to it. */
function fittings(part: Part, detail: Detail): void {
  const facing = (angle: number, y: number, fit: (one: Part) => void, out = 0) => {
    // Everything on the hull leans with it.
    const lean = Math.atan2(wide(y + 0.2) - wide(y - 0.2), 0.4);
    part.join(making(fit), { at: polar(angle, wide(y) + out, y), turn: [lean, angle, 0] });
  };
  for (const [angle, y, size] of [
    [0, 5.35, 0.3],
    [TURN / 2, 4.5, 0.3],
    [TURN / 4, 4.5, 0.26],
    [-TURN / 4, 4.5, 0.26],
    [TURN / 2, 5.5, 0.2],
  ] as const)
    facing(angle, y, (one) =>
      hullWindow(one, [0, 0, 0], size, { rim: '#f0b440', glass: '#ffd98a', side: 1 }, detail),
    );
  const [width, high, sill] = [0.74, 1.24, 2.62];
  facing(0, sill + high / 2, (one) => {
    one.add('metal', rounded([width + 0.14, high + 0.14, 0.14], 0.06, detail), { colour: STEEL });
    one.add('gloss', rounded([width, high, 0.14], 0.05, detail), {
      at: [0, 0, 0.03],
      colour: '#ff9a3d',
    });
    if (detail === 2) return;
    one.add('gold', new TorusGeometry(0.14, 0.03, 8, 24), { at: [0, 0.3, 0.1], colour: '#f0b440' });
    one.add('glow', new CylinderGeometry(0.13, 0.13, 0.02, 24), {
      at: [0, 0.3, 0.1],
      turn: [Math.PI / 2, 0, 0],
      colour: '#ffd98a',
    });
    bar(one, 'metal', [0.24, -0.25, 0.14], [0.24, 0.02, 0.14], 0.022, DARK, detail);
    one.add('glow', rounded([0.34, 0.06, 0.05], 0.015, detail), {
      at: [0, high / 2 + 0.14, 0.05],
      colour: LIGHT,
    });
  });
  // A landing with a ladder down to the pad.
  const [front, floor] = [1.98, 2.5];
  part.add('metal', rounded([1.0, 0.08, 1.0], 0.02, detail), { at: [0, floor, 1.5], colour: DARK });
  for (const side of [-1, 1]) {
    const x = side * 0.32;
    bar(
      part,
      'gloss',
      [x, 0.24, front + 0.26],
      [x, floor + 0.85, front - 0.02],
      0.032,
      '#ffc23c',
      detail,
    );
    bar(part, 'metal', [side * 0.42, floor, 1.9], [side * 0.3, 1.75, 0.9], 0.035, STEEL, detail);
    if (detail === 2) continue;
    const rail: Point[] = [
      [side * 0.47, floor + 0.82, 1.1],
      [side * 0.47, floor + 0.82, 1.96],
    ];
    bar(part, 'gloss', rail[0] as Point, rail[1] as Point, 0.024, '#ffc23c', detail);
    for (const z of [1.14, 1.55, 1.94])
      bar(
        part,
        'gloss',
        [side * 0.47, floor, z],
        [side * 0.47, floor + 0.82, z],
        0.02,
        '#ffc23c',
        detail,
      );
  }
  if (detail === 2) return;
  for (let rung = 0; rung < 9; rung++) {
    const y = 0.45 + rung * 0.245;
    const z = front + 0.26 - ((y - 0.24) / (floor + 0.61)) * 0.28;
    bar(part, 'metal', [-0.32, y, z], [0.32, y, z], 0.02, STEEL, detail);
  }
}

function pad(part: Part, detail: Detail): void {
  heap(part, [2.92, 0.12, 2.92], MOON_DUST, detail);
  const sides = pick(detail, 64, 32, 16);
  part.add(
    'metal',
    lathe(
      [
        [2.42, 0],
        [2.42, 0.2],
        [2.42, 0.2],
        [2.36, 0.25],
        [2.36, 0.25],
        [0, 0.25],
      ],
      sides,
    ),
    { colour: '#7d859a' },
  );
  part.add(
    'matte',
    lathe(
      [
        [2.1, 0.258],
        [1.98, 0.258],
      ],
      sides,
    ),
    { colour: '#ffc23c' },
  );
  part.add(
    'matte',
    lathe(
      [
        [0.95, 0.258],
        [0, 0.262],
      ],
      sides,
    ),
    { colour: '#33343f' },
  );
  if (detail === 2) return;
  around(
    12,
    (angle, index) => {
      part.add('metal', new CylinderGeometry(0.07, 0.09, 0.06, 14), {
        at: polar(angle, 2.24, 0.28),
        colour: DARK,
      });
      part.add('glow', new SphereGeometry(0.055, 12, 8), {
        at: polar(angle, 2.24, 0.32),
        colour: index % 2 ? LIGHT : '#ff9a3d',
      });
    },
    0.5,
  );
  // Fuel tanks with a pipe to the rocket, and a box of tools.
  for (const [x, z] of [
    [-1.72, -1.0],
    [-1.28, -1.5],
  ] as const) {
    part.add(
      'gloss',
      lathe(
        [
          [0.24, 0.25],
          [0.27, 0.34],
          [0.27, 1.05],
          [0.18, 1.24],
          [0, 1.3],
        ],
        pick(detail, 24, 12, 7),
      ),
      { at: [x, 0, z], colour: WHITE },
    );
    part.add('gloss', new CylinderGeometry(0.276, 0.276, 0.16, 24), {
      at: [x, 0.8, z],
      colour: '#ff9a3d',
    });
    bar(part, 'metal', [x, 1.28, z], [x * 0.28, 1.7, z * 0.28], 0.03, DARK, detail);
  }
  part.add('gloss', rounded([0.66, 0.5, 0.46], 0.04, detail), {
    at: [1.5, 0.5, 1.2],
    turn: [0, -0.7, 0],
    colour: '#7d6bff',
  });
  part.add('gold', plaque(star(5, 0.15, 0.065), 0.03, detail), {
    at: [1.5 - Math.sin(0.7) * 0.235, 0.5, 1.2 + Math.cos(0.7) * 0.235],
    turn: [0, -0.7, 0],
    colour: '#ffd34d',
  });
  hazard(part, [0, 0.262, 2.24], [0.7, 0.012, 0.2], detail);
  rubble(
    part,
    [
      [2.55, 1.1, 0.16],
      [2.1, 1.9, 0.1],
      [-2.4, 1.5, 0.2],
      [-2.62, 1.05, 0.09],
      [-1.5, -2.45, 0.14],
      [2.3, -1.75, 0.18],
      [1.9, -2.15, 0.09],
    ],
    ['#8d88a2', '#a8a3ba', '#bab5c9'],
    detail,
  );
}

function scene(detail: Detail): Part {
  const part = new Part();
  pad(part, detail);
  hull(part, detail);
  tail(part, detail);
  fittings(part, detail);
  return part;
}

export default {
  build: (detail) => ({ static: scene(detail) }),
  shading: 0.4,
} satisfies ModelSource;
