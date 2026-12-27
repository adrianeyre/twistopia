import { CylinderGeometry, TorusGeometry } from 'three';
import { nameboard, painted, skin } from '../kit/boats.ts';
import { EAVES, LEFT, LENGTH, POST_X, RIGHT, TOP, bays, platform } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { PAINT, bar, bulb, rounded, tube } from '../kit/fairground.ts';
import { sock, suds } from '../kit/laundry.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob } from '../kit/round.ts';

/** A launderette. Its roof has been left to soak, and there is foam everywhere. */
const [WHITE, BLUE, PINK, STEEL, YELLOW, MINT] = [
  '#f6fafc',
  '#2f9fd8',
  '#ff8fb8',
  '#c3ced8',
  '#ffd23f',
  '#7fd8c0',
];
const [FROM, TO] = [LEFT - 0.4, RIGHT + 0.6];
const ROOF = EAVES + 0.42;

/** A small washing machine that faces +X, with its top at a height of 1. */
function machine(part: Part, at: Point, turn: number, door: string, detail: Detail): void {
  const own = new Part();
  const sides = pick(detail, 26, 13, 7);
  own.add('gloss', rounded([0.92, 0.94, 0.34], 0.05, detail), {
    at: [0, 0.5, 0.08],
    colour: WHITE,
  });
  own.add('gloss', rounded([0.84, 0.14, 0.04], 0.015, detail), {
    at: [0, 0.86, 0.25],
    colour: door,
  });
  own.add('metal', new TorusGeometry(0.25, 0.045, 6, sides), {
    at: [0, 0.44, 0.25],
    colour: STEEL,
  });
  own.add('glow', blob(detail, 16), {
    at: [0, 0.44, 0.24],
    size: [0.24, 0.24, 0.06],
    colour: '#8fdcff',
  });
  if (detail < 2) {
    own.add('gloss', new CylinderGeometry(0.045, 0.05, 0.05, 12), {
      at: [-0.3, 0.86, 0.28],
      turn: [Math.PI / 2, 0, 0],
      colour: YELLOW,
    });
    for (const x of [0.12, 0.22, 0.32]) {
      own.add('bulb', blob(2, 8), { at: [x, 0.86, 0.275], size: 0.024, colour: PAINT.bulb });
    }
  }
  part.join(own, { at, turn: [0, turn, 0] });
}

/** A striped towel, folded over a line, whose two ends hang down. */
function towel(
  part: Part,
  [x, y, z]: Point,
  [wide, long]: readonly [number, number],
  colours: readonly string[],
  detail: Detail,
): void {
  const [across, down] = [pick(detail, 14, 7, 3), 10];
  for (const flip of [1, -1]) {
    const at = (u: number, v: number): Point => {
      const share = v * long;
      return [
        x +
          flip * (0.03 + 0.06 * Math.sin(Math.min(1, v * 6) * 1.5)) +
          0.05 * Math.sin(u * 8 + v * 2) * v,
        y - share,
        z + (u - 0.5) * wide,
      ];
    };
    part.add(
      'cloth',
      painted(
        skin(across, down, at, [x - flip * 9, y - long / 2, z]),
        across,
        down,
        (_, v) => colours[Math.floor(v * 10) % colours.length] as string,
      ),
    );
  }
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#b9d5e2',
      floor: 'slabs',
      deck: '#e3f0f6',
      skirt: BLUE,
      skirtMaterial: 'gloss',
      line: PINK,
      step: '#c6dde8',
      desk: YELLOW,
    },
    detail,
  );
  // Plumbing holds up the roof.
  for (const [index, z] of bays(6).entries()) {
    for (const x of POST_X) {
      bar(part, 'metal', [x, 0.05, z], [x, ROOF, z], 0.095, STEEL, detail);
      for (const y of [0.4, 2.55, ROOF - 0.25]) {
        bar(
          part,
          'gloss',
          [x, y - 0.09, z],
          [x, y + 0.09, z],
          0.14,
          index % 2 ? PINK : BLUE,
          detail,
        );
      }
      if (detail === 2) continue;
      // A tap on every other pipe.
      if (index % 2 === 0) {
        const side = x < 0 ? -1 : 1;
        part.add(
          'metal',
          tube(
            [
              [x, 1.95, z],
              [x + side * 0.26, 1.98, z],
              [x + side * 0.3, 1.8, z],
            ],
            0.045,
            detail,
          ),
          { colour: STEEL },
        );
        part.add('gloss', new TorusGeometry(0.075, 0.024, 6, 16), {
          at: [x + side * 0.16, 2.1, z],
          turn: [Math.PI / 2, 0, 0],
          colour: side < 0 ? BLUE : '#e8503a',
        });
        bar(
          part,
          'metal',
          [x + side * 0.16, 1.98, z],
          [x + side * 0.16, 2.1, z],
          0.02,
          STEEL,
          detail,
        );
      }
    }
  }
  // The roof is a long enamel tray with a rolled edge.
  part.add('gloss', rounded([TO - FROM, 0.24, LENGTH + 0.6], 0.08, detail), {
    at: [(TO + FROM) / 2, ROOF + 0.08, -LENGTH / 2],
    colour: WHITE,
  });
  const corners: Point[] = [
    [FROM, ROOF + 0.22, 0.3],
    [TO, ROOF + 0.22, 0.3],
    [TO, ROOF + 0.22, -LENGTH - 0.3],
    [FROM, ROOF + 0.22, -LENGTH - 0.3],
  ];
  corners.forEach((from, index) => {
    bar(part, 'gloss', from, corners[(index + 1) % 4] as Point, 0.12, BLUE, detail);
    part.add('gloss', blob(detail, 14), { at: from, size: 0.13, colour: BLUE });
  });
  // Foam stands in heaps on it, and runs over the edges.
  for (const [x, z, spread, tall, size, count] of [
    [1.3, -3.2, 2.2, 0.8, 0.52, 44],
    [1.6, -9, 2.5, 1.5, 0.62, 60],
    [1.2, -14.8, 2.3, 0.9, 0.55, 48],
  ] as const) {
    suds(
      part,
      [x, ROOF + 0.15, z],
      [spread, tall],
      pick(detail, count, count / 2, 8),
      size,
      detail === 0 ? 1 : 2,
    );
  }
  // Soap and a duck float among it.
  part.add('gloss', rounded([1.5, 0.6, 1.0], 0.2, detail), {
    at: [2.4, ROOF + 0.72, -5.9],
    turn: [0.1, 0.5, 0.16],
    colour: PINK,
  });
  part.add('gloss', rounded([1.5, 0.6, 1.0], 0.2, detail), {
    at: [2.3, ROOF + 0.7, -12.1],
    turn: [-0.1, -0.4, 0.12],
    colour: MINT,
  });
  // Washing hangs along the front, between the name and the two ends.
  const line = TO + 0.24;
  for (const [from, to] of [
    [0.2, -5.4],
    [-12.6, -LENGTH - 0.2],
  ] as const) {
    bar(part, 'cloth', [line, ROOF + 0.05, from], [line, ROOF + 0.05, to], 0.022, WHITE, detail);
    for (const z of [from, to]) {
      bar(part, 'metal', [TO, ROOF + 0.05, z], [line + 0.06, ROOF + 0.05, z], 0.035, STEEL, detail);
    }
  }
  for (const [z, wide, long, colours] of [
    [-0.75, 1.0, 0.95, [PINK, WHITE]],
    [-4.6, 1.1, 1.05, [YELLOW, WHITE, BLUE, WHITE]],
    [-13.35, 1.0, 1.0, [MINT, WHITE]],
    [-17.3, 1.1, 0.95, [BLUE, WHITE, PINK, WHITE]],
  ] as const) {
    towel(part, [line, ROOF + 0.08, z], [wide, long], colours, detail);
  }
  for (const [index, z] of [-1.75, -2.35, -2.95, -3.55, -14.35, -14.95, -15.55, -16.15].entries()) {
    if (detail === 2 && index % 2) continue;
    sock(
      part,
      [line, ROOF + 0.02, z],
      0.15,
      0.85,
      (
        [
          [PINK, WHITE],
          [YELLOW, BLUE],
          [MINT, '#e8503a'],
          [BLUE, YELLOW],
          ['#e8503a', WHITE],
        ] as const
      )[index % 5] as readonly [string, string],
      detail === 0 ? 1 : 2,
    );
  }
  nameboard(
    part,
    { text: 'SPIN CYCLE', high: 0.6, board: BLUE, edge: WHITE, letters: WHITE, material: 'gloss' },
    [TO + 0.3, ROOF + 0.12, -LENGTH / 2],
    Math.PI / 2,
    detail,
  );
  // A long row of machines stands beside the track, and they are all busy.
  const machines = pick(detail, 12, 12, 6);
  for (let index = 0; index < machines; index++) {
    const z = -1.2 - index * (detail === 2 ? 3.0 : 1.418);
    machine(
      part,
      [LEFT + 0.02, 0.06, z],
      -Math.PI / 2,
      [PINK, MINT, YELLOW][index % 3] as string,
      detail,
    );
  }
  if (detail === 2) return part;
  suds(part, [LEFT - 0.22, 0.08, -5.2], [0.24, 0.24], pick(detail, 14, 8, 0), 0.12, detail);
  suds(part, [LEFT - 0.22, 0.08, -12.9], [0.26, 0.3], pick(detail, 16, 9, 0), 0.12, detail);
  // Baskets of washing wait on the platform.
  for (const [z, colour] of [
    [-1.4, PINK],
    [-7.3, YELLOW],
    [-10.9, MINT],
    [-16.7, BLUE],
  ] as const) {
    part.add('gloss', new CylinderGeometry(0.36, 0.28, 0.42, pick(detail, 24, 12, 7), 1, false), {
      at: [3.9, TOP + 0.21, z],
      colour,
    });
    part.add('gloss', new TorusGeometry(0.36, 0.035, 6, 26), {
      at: [3.9, TOP + 0.42, z],
      turn: [Math.PI / 2, 0, 0],
      colour: WHITE,
    });
    for (let index = 0; index < 7; index++) {
      const angle = index * 2.4;
      part.add('cloth', blob(detail, 12), {
        at: [
          3.9 + Math.sin(angle) * 0.17,
          TOP + 0.46 + (index % 3) * 0.05,
          z + Math.cos(angle) * 0.17,
        ],
        turn: [index, index * 2, 0],
        size: [0.17, 0.09, 0.13],
        colour: ['#ffffff', PINK, BLUE, YELLOW, '#e8503a'][index % 5] as string,
      });
    }
  }
  for (let index = 0; index < 6; index++) {
    // Lamps like large bubbles.
    const z = -1.7 - index * 2.92;
    bar(part, 'metal', [2.6, EAVES, z], [2.6, ROOF, z], 0.02, STEEL, detail);
    part.add('bulb', blob(detail, 20), {
      at: [2.6, EAVES - 0.2, z],
      size: 0.22,
      colour: '#e2f6ff',
    });
    bulb(part, [2.78, EAVES - 0.42, z + 0.1], 0.07, detail);
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.4,
} satisfies ModelSource;
