import { CylinderGeometry, SphereGeometry } from 'three';
import { hide, pool, ripple, skin, tentacle } from '../kit/boats.ts';
import type { Point } from '../kit/coaster.ts';
import { PAINT, bar, barrel, sheet } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';

/** The Kraken in its pool. The channel runs down the middle, between its arms and a wreck. */
const [SKIN, DEEP, SPOT, PALE] = ['#8d3f63', '#6d2c52', '#b9607a', '#f0b9a0'];
const [SEA, FOAM, TIMBER] = ['#2b8a9a', '#e8f6f6', '#7b5232'];
const LEVEL = 0.2;

const blotches = (x: number, y: number, z: number): number =>
  Math.sin(x * 2.3 + 1) * Math.cos(y * 2.1 + z) + Math.sin(z * 2.7 - y * 1.6 + 2) * 0.6;

/** Its head, facing +Z, with the water at a height of 0. */
function head(detail: Detail): Part {
  const part = new Part();
  const form = blend(
    0.8,
    egg([0, 5.4, -1.5], [2.7, 3.5, 2.9]),
    egg([0, 1.9, 0], [2.0, 2.2, 1.9]),
    mirrored(ball([1.45, 2.9, 0.95], 0.95)),
    // Heavy brows make it look cross, but only a little.
    mirrored(limb([0.5, 3.55, 1.7], [2.1, 4.15, 0.9], 0.3, 0.24)),
    // The roots of the arms, spreading out under the water.
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((arm) => {
      const angle = ((arm + 0.5) / 8) * Math.PI * 2;
      return limb(
        [Math.sin(angle) * 1.0, 0.9, Math.cos(angle) * 1.0],
        [Math.sin(angle) * 3.0, -0.35, Math.cos(angle) * 3.0],
        0.85,
        0.6,
      );
    }),
  );
  part.add(
    'gloss',
    sculpt(form, [-4, -0.5, -4.8], [4, 9.3, 4], pick(detail, 0.21, 0.4, 0.85), (x, y, z) => {
      if (y < 1.2 && z > 0.4) return y < 0.8 ? '#a55673' : SKIN;
      const mark = blotches(x, y, z);
      return mark > 0.95 ? SPOT : mark < -0.75 ? DEEP : SKIN;
    }),
  );
  for (const side of [-1, 1]) {
    const eye: Point = [side * 1.62, 2.98, 1.42];
    part.add('glow', new SphereGeometry(0.66, pick(detail, 30, 16, 8), pick(detail, 20, 10, 6)), {
      at: eye,
      colour: '#ffc93c',
    });
    part.add('gloss', new SphereGeometry(0.4, pick(detail, 20, 10, 6), pick(detail, 14, 8, 4)), {
      at: [eye[0] + side * 0.06, eye[1] - 0.02, eye[2] + 0.4],
      size: [1.15, 0.42, 0.85],
      colour: '#1a1220',
    });
    if (detail < 2) {
      part.add('gloss', new SphereGeometry(0.1, 10, 7), {
        at: [eye[0] + side * 0.16 - 0.1, eye[1] + 0.26, eye[2] + 0.62],
        colour: '#fffbe8',
      });
    }
  }
  return part;
}

/** The front half of a ship that sailed too close, going down with its flag still flying. */
function wreck(detail: Detail): Part {
  const part = new Part();
  const [across, along] = [pick(detail, 22, 12, 6), pick(detail, 22, 11, 5)];
  const wide = (v: number) => 1.75 * Math.sqrt(1 - (1 - Math.min(1, v / 0.55)) ** 2.2) + 0.02;
  const top = (v: number) => 1.7 + 0.9 * (1 - v) ** 2;
  const hull =
    (inset: number) =>
    (u: number, v: number): Point => {
      const angle = u * Math.PI;
      const bend = (value: number) => Math.sign(value) * Math.abs(value) ** 0.75;
      const reach = Math.max(0.01, wide(v) - inset);
      // The broken edge is ragged.
      const torn = v > 0.99 ? Math.sin(u * 37) * 0.35 + Math.sin(u * 19) * 0.2 : 0;
      return [
        bend(Math.cos(angle)) * reach,
        top(v) - bend(Math.sin(angle)) * (top(v) + 1.2 - inset),
        -4.2 + v * 7 + torn,
      ];
    };
  part.add('wood', skin(across, along, hull(0), [0, 0.6, -1]), {
    colour: (_, y) =>
      y > 1.25 && y < 1.55 ? '#d6b25e' : ((y + 3) * 2.6) % 1 < 0.13 ? '#3f2817' : TIMBER,
  });
  part.add('wood', skin(across, along, hull(0.1), [0, 0.6, -1], true), { colour: '#54351f' });
  part.add(
    'wood',
    skin(
      6,
      along,
      (u, v) => [(u * 2 - 1) * Math.max(0.01, wide(v) - 0.09), top(v) - 0.45, -4.2 + v * 6.7],
      [0, -9, 0],
    ),
    { colour: '#a27a4c' },
  );
  bar(part, 'wood', [0, 2.1, -3.9], [0, 3.5, -6.4], 0.11, '#6b4529', detail);
  // A mast that has snapped, with what is left of its sail.
  bar(part, 'wood', [0, 0, -0.6], [0.1, 6.6, -0.4], 0.16, '#6b4529', detail);
  bar(part, 'wood', [-1.9, 5.2, -0.6], [2.0, 5.6, -0.5], 0.09, '#6b4529', detail);
  part.add(
    'cloth',
    sheet(pick(detail, 16, 8, 3), pick(detail, 12, 6, 2), (u, v) => {
      const torn = 1 - 0.3 * Math.abs(Math.sin(u * 9)) - (u > 0.6 ? 0.25 : 0);
      return [
        -1.7 + u * 3.5,
        5.2 + u * 0.4 - v * 2.9 * torn,
        -0.75 - Math.sin(v * 2.6) * 0.6 * Math.sin(u * 3),
      ];
    }),
    { colour: (x) => (Math.floor(x * 1.6 + 8) % 2 ? '#efe3c8' : '#b04a38') },
  );
  bar(part, 'wood', [0.1, 6.6, -0.4], [0.12, 7.5, -0.38], 0.05, '#6b4529', detail);
  part.add(
    'cloth',
    sheet(8, 2, (u, v) => [
      0.12 + u * 1.3,
      7.4 - v * 0.6 * (1 - u * 0.4),
      -0.38 + Math.sin(u * 6) * 0.12 * u,
    ]),
    { colour: '#20242c' },
  );
  if (detail < 2) {
    for (const side of [-1, 1]) {
      for (const v of [0.45, 0.62, 0.8]) {
        part.add('gloss', new CylinderGeometry(0.2, 0.2, 0.12, 14), {
          at: [side * (wide(v) * 0.985), 0.86, -4.2 + v * 7],
          turn: [0, 0, Math.PI / 2],
          colour: '#d6b25e',
        });
        part.add('bulb', new CylinderGeometry(0.13, 0.13, 0.15, 12), {
          at: [side * (wide(v) * 0.985), 0.86, -4.2 + v * 7],
          turn: [0, 0, Math.PI / 2],
          colour: PAINT.bulb,
        });
      }
    }
  }
  return part;
}

const ARMS: readonly (readonly [from: number, to: number, belly: Point, path: Point[]])[] = [
  // Two arms reach right over the channel. A boat and its riders need 4 m of height there.
  [
    0.85,
    0.16,
    [0, -1, 0],
    [
      [-5.6, -0.4, 2.2],
      [-5.0, 3.4, 4.0],
      [-2.6, 7.2, 5.2],
      [1.6, 8.0, 5.6],
      [4.9, 5.6, 4.6],
      [6.4, 3.2, 3.2],
      [7.4, 3.3, 2.2],
      [7.6, 4.2, 2.5],
      [6.9, 4.5, 3.0],
    ],
  ],
  [
    0.85,
    0.14,
    [0, -1, 0],
    [
      [-5.4, -0.4, -4.2],
      [-4.7, 4.2, -5.8],
      [-1.8, 8.6, -6.8],
      [2.0, 9.4, -6.6],
      [5.4, 8.0, -4.6],
      [7.4, 6.6, -2.6],
      [8.4, 6.0, -1.8],
      [8.6, 6.8, -1.2],
      [7.8, 7.3, -1.4],
    ],
  ],
  [
    0.75,
    0.12,
    [1, 0, -0.6],
    [
      [-7.4, -0.4, 3.0],
      [-8.4, 3.6, 5.6],
      [-8.4, 7.6, 6.8],
      [-7.0, 10.4, 6.9],
      [-5.6, 10.3, 6.4],
      [-5.6, 9.0, 6.1],
      [-6.5, 8.8, 6.1],
    ],
  ],
  [
    0.75,
    0.12,
    [1, 0.4, 0],
    [
      [-9.8, -0.4, -4.2],
      [-11.4, 3.6, -5.6],
      [-11.6, 7.6, -6.2],
      [-10.2, 9.9, -6.0],
      [-8.9, 9.4, -5.8],
      [-9.2, 8.2, -5.7],
      [-10, 8.4, -5.7],
    ],
  ],
  [
    0.7,
    0.12,
    [0, -1, 0.2],
    [
      [-9.6, -0.4, 0.4],
      [-11.2, 1.6, 2.4],
      [-11.2, 1.4, 5.2],
      [-9.6, 0.2, 8.0],
      [-7.6, 1.2, 9.8],
      [-5.6, 2.8, 9.9],
      [-4.8, 3.8, 9.0],
      [-5.6, 4.3, 8.5],
    ],
  ],
  [
    0.6,
    0.12,
    [-1, 0, 0],
    [
      [4.6, -0.6, 8.6],
      [4.2, 2.6, 9.4],
      [5.2, 5.4, 9.4],
      [6.9, 6.0, 9.0],
      [7.7, 4.8, 8.7],
      [6.9, 4.0, 8.6],
      [6.2, 4.6, 8.6],
    ],
  ],
  [
    0.55,
    0.12,
    [-0.6, 0, 1],
    [
      [4.4, -0.6, -10.2],
      [4.2, 2.0, -10.0],
      [5.2, 4.3, -9.8],
      [6.6, 4.3, -9.6],
      [6.8, 3.2, -9.5],
      [6.0, 2.9, -9.5],
    ],
  ],
];

function build(detail: Detail): Part {
  const part = new Part();
  pool(
    part,
    { half: [12.3, 12.9], water: SEA, foam: FOAM, rocks: ['#59636c', '#77818a'], level: LEVEL },
    detail,
  );
  part.join(head(detail), { at: [-7.6, LEVEL, -0.8], turn: [0, 0.72, 0] });
  for (const [from, to, belly, path] of ARMS) {
    tentacle(part, { path, from, to, belly, skin: hide, pale: PALE, suckers: 1.5 }, detail);
    const [x, , z] = path[0] as Point;
    if (detail < 2) ripple(part, [x, LEVEL + 0.01, z], from * 1.35, FOAM, detail);
  }
  part.join(wreck(detail), { at: [7.6, 0.2, 0.6], turn: [0.34, 0.5, -0.16] });
  if (detail < 2) {
    ripple(part, [7.4, LEVEL + 0.01, 1.8], 2.5, FOAM, detail);
    ripple(part, [-7.6, LEVEL + 0.01, -0.8], 3.5, FOAM, detail);
    for (const [x, z, turn] of [
      [3.6, 5.4, 0.4],
      [9.6, 6.4, 1.9],
      [4.2, -6.6, 2.8],
    ] as const) {
      const floating = new Part();
      barrel(floating, [0, -0.4, 0], 0.95, detail);
      part.join(floating, { at: [x, 0.35, z], turn: [1.3, turn, 0] });
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.5,
} satisfies ModelSource;
