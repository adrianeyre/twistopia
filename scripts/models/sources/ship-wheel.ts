import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { cutout, polygon } from '../kit/buildings.ts';
import { PAINT, bar, beam, lathe, rounded } from '../kit/fairground.ts';
import { Part, between, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { crisp } from '../kit/plants.ts';
import { coil, rope } from '../kit/wild.ts';

type Point = [number, number, number];
const [OAK, DARK, BRASS] = ['#9a5a2f', '#4a2c1a', '#d0a040'];
const AXLE = 1.24;

/** The wheel stands in the XY plane, with its hub at the origin. */
function wheel(detail: Detail): Part {
  const part = new Part();
  const round = pick(detail, 44, 24, 12);
  for (const [radius, thick, colour] of [
    [0.6, 0.062, OAK],
    [0.44, 0.03, DARK],
  ] as const) {
    part.add('wood', new TorusGeometry(radius, thick, pick(detail, 10, 6, 4), round), {
      size: [1, 1, 0.8],
      colour,
    });
  }
  if (detail < 2) {
    for (const face of [-1, 1]) {
      part.add('gold', new TorusGeometry(0.6, 0.014, 5, round), {
        at: [0, 0, face * 0.05],
        colour: BRASS,
      });
    }
  }
  const profile: [number, number][] = [
    [0.03, 0.08],
    [0.038, 0.16],
    [0.026, 0.22],
    [0.042, 0.32],
    [0.026, 0.42],
    [0.034, 0.5],
    [0.034, 0.68],
    [0.022, 0.7],
    [0.036, 0.78],
    [0.03, 0.86],
    [0.034, 0.92],
    [0, 0.95],
  ];
  const spoke = lathe(
    detail === 2
      ? [
          [0.034, 0.05],
          [0.03, 0.95],
        ]
      : profile,
    pick(detail, 12, 7, 4),
  );
  for (let index = 0; index < 8; index++) {
    const angle = (index / 8) * Math.PI * 2;
    part.add('wood', spoke, { turn: [0, 0, angle], colour: OAK, vary: 0.06 });
    if (detail === 2) continue;
    part.add('gold', new SphereGeometry(0.03, 10, 7), {
      at: [-Math.sin(angle) * 0.95, Math.cos(angle) * 0.95, 0],
      colour: BRASS,
    });
    part.add('gold', new CylinderGeometry(0.028, 0.028, 0.15, 10), {
      at: [-Math.sin(angle) * 0.6, Math.cos(angle) * 0.6, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: BRASS,
    });
  }
  part.add('gold', new CylinderGeometry(0.13, 0.13, 0.2, pick(detail, 24, 12, 7)), {
    turn: [Math.PI / 2, 0, 0],
    colour: BRASS,
  });
  part.add('gold', new SphereGeometry(0.085, pick(detail, 16, 8, 5), pick(detail, 10, 6, 4)), {
    at: [0, 0, 0.1],
    size: [1, 1, 0.7],
    colour: BRASS,
  });
  return part;
}

function binnacle(detail: Detail): Part {
  const part = new Part();
  part.add(
    'wood',
    lathe(
      detail === 2
        ? [
            [0.17, 0],
            [0.13, 0.7],
            [0, 0.7],
          ]
        : crisp(
            [
              [0.19, 0],
              [0.19, 0.06],
              [0.14, 0.1],
              [0.12, 0.4],
              [0.13, 0.62],
              [0.18, 0.68],
              [0.18, 0.72],
              [0, 0.72],
            ],
            0.006,
          ),
      8,
    ),
    { colour: OAK },
  );
  part.add(
    'gold',
    new SphereGeometry(
      0.16,
      pick(detail, 20, 10, 6),
      pick(detail, 8, 5, 3),
      0,
      Math.PI * 2,
      Math.PI / 2,
      Math.PI / 2,
    ),
    {
      at: [0, 0.86, 0],
      colour: BRASS,
    },
  );
  part.add('matte', new CylinderGeometry(0.15, 0.15, 0.012, pick(detail, 24, 12, 7)), {
    at: [0, 0.862, 0],
    colour: '#f4eddb',
  });
  if (detail === 2) return part;
  part.add('gold', new TorusGeometry(0.155, 0.014, 6, pick(detail, 24, 12, 0)), {
    at: [0, 0.866, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: BRASS,
  });
  // A star for the points of the compass, with a red needle.
  for (let point = 0; point < 4; point++) {
    part.add('matte', new CylinderGeometry(0, 0.024, 0.12, 4), {
      at: [Math.sin((point * Math.PI) / 2) * 0.06, 0.872, Math.cos((point * Math.PI) / 2) * 0.06],
      turn: [Math.PI / 2, 0, (-point * Math.PI) / 2],
      size: [1, 1, 0.2],
      colour: point === 0 ? PAINT.red : PAINT.navy,
    });
  }
  return part;
}

function helm(detail: Detail): Part {
  const part = new Part();
  // A small round of deck, with its boards laid side by side.
  const boards = pick(detail, 10, 6, 3);
  const radius = 1.2;
  for (let index = 0; index < boards; index++) {
    const x = ((index + 0.5) / boards - 0.5) * radius * 2;
    const long = 2 * Math.sqrt(Math.max(0.1, radius ** 2 - x ** 2));
    part.box(
      'wood',
      [(radius * 2) / boards - 0.014, 0.12, long],
      { at: [x, 0.06, 0], colour: '#a77f55', vary: 0.12 },
      0.8,
    );
  }
  // Two carved frames hold the axle.
  const frame = cutout(
    polygon([
      [-0.42, 0],
      [0.42, 0],
      [0.3, 0.16],
      [0.16, 0.34],
      [0.12, 0.8],
      [0.14, 1.2],
      [0, 1.32],
      [-0.14, 1.2],
      [-0.12, 0.8],
      [-0.16, 0.34],
      [-0.3, 0.16],
    ]),
    0.1,
    detail,
  );
  for (const z of [-0.34, 0.14]) part.add('wood', frame, { at: [0, 0.12, z - 0.05], colour: DARK });
  beam(part, [0, 0.42, -0.4], [0, 0.42, 0.2], 0.11, OAK);
  bar(part, 'gold', [0, AXLE, -0.48], [0, AXLE, 0.42], 0.045, BRASS, detail);
  part.add('wood', new CylinderGeometry(0.16, 0.16, 0.34, pick(detail, 24, 12, 7)), {
    at: [0, AXLE, -0.1],
    turn: [Math.PI / 2, 0, 0],
    colour: OAK,
  });
  part.join(wheel(detail), { at: [0, AXLE, 0.36], turn: [0, 0, 0.16] });
  if (detail < 2) {
    // The rope that moves the rudder, wound round the drum and down through the deck.
    rope(
      part,
      Array.from({ length: 34 }, (_, index): Point => {
        const angle = index * 0.8;
        return [Math.sin(angle) * 0.178, AXLE + Math.cos(angle) * 0.178, -0.22 + index * 0.0075];
      }),
      0.02,
      detail,
    );
    for (const x of [-0.178, 0.178])
      rope(
        part,
        [
          [x, AXLE, -0.1],
          [x * 1.2, 0.7, -0.1],
          [x * 1.5, 0.12, -0.1],
        ],
        0.02,
        detail,
      );
    // A brass bell on the frame.
    const { length, ...placing } = between([0, 1.42, -0.29], [0, 1.62, -0.29]);
    part.add('metal', new CylinderGeometry(0.02, 0.02, length, 8), {
      ...placing,
      colour: PAINT.iron,
    });
    bar(part, 'metal', [0, 1.61, -0.29], [0, 1.61, -0.52], 0.018, PAINT.iron, 1);
    part.add(
      'gold',
      lathe(
        [
          [0.1, 0],
          [0.082, 0.03],
          [0.066, 0.1],
          [0.045, 0.15],
          [0, 0.17],
        ],
        pick(detail, 20, 10, 0),
      ),
      { at: [0, 1.43, -0.5], colour: PAINT.gold },
    );
  }
  part.join(binnacle(detail), { at: [0.78, 0.12, -0.1] });
  coil(part, [-0.72, 0.12, -0.32], 0.2, 0.032, detail);
  part.add('gold', rounded([0.34, 0.1, 0.02], 0.008, detail), {
    at: [0, 0.5, 0.215],
    colour: PAINT.gold,
  });
  return part;
}

export default {
  build: (detail) => ({ static: helm(detail) }),
  shading: 0.45,
} satisfies ModelSource;
