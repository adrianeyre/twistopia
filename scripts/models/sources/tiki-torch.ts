import { CylinderGeometry, SphereGeometry } from 'three';
import { bar, lathe } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { crisp } from '../kit/plants.ts';
import { blend, carve, egg, limb, mirrored, sculpt, slab } from '../kit/sculpt.ts';
import { pebbles, rope, tufts } from '../kit/wild.ts';

const [WOOD, DARK] = ['#8a5a30', '#4c2f19'];
const BOWL = 2.66;

/** The carved face on the post, which looks towards +Z. Its middle is at the origin. */
function mask(detail: Detail): Part {
  const part = new Part();
  const face = blend(
    0.05,
    egg([0, 0, 0], [0.235, 0.47, 0.2]),
    mirrored(limb([0.03, 0.17, 0.17], [0.19, 0.23, 0.12], 0.05, 0.04)),
    slab([0, 0.02, 0.2], [0.045, 0.14, 0.07], 0.03),
    mirrored(egg([0.06, -0.08, 0.2], [0.045, 0.04, 0.05])),
    egg([0, -0.24, 0.13], [0.17, 0.115, 0.09]),
    mirrored(egg([0.25, 0.04, 0], [0.05, 0.12, 0.05])),
  );
  const holes = [
    mirrored(egg([0.105, 0.11, 0.2], [0.066, 0.05, 0.07])),
    egg([0, -0.24, 0.23], [0.125, 0.062, 0.1]),
  ];
  part.add(
    'wood',
    sculpt(
      carve(0.02, face, ...holes),
      [-0.36, -0.52, -0.26],
      [0.36, 0.52, 0.32],
      pick(detail, 0.021, 0.04, 0.09),
      (x, y, z) => {
        if (holes.some((hole) => hole(x, y, z) < 0.016)) return '#2c1a0e';
        // Painted stripes on the cheeks and the forehead.
        const stripe = Math.abs(x) > 0.1 && y < 0.02 && y > -0.17 && Math.sin(y * 85) > 0.2;
        if (stripe && z > 0) return '#e8d6a8';
        if (y > 0.29 && z > 0 && Math.sin(x * 52) > 0.25) return '#c8452a';
        return Math.abs(x) > 0.23 ? '#c8452a' : WOOD;
      },
    ),
  );
  if (detail === 2) return part;
  for (const place of [-1.5, -0.5, 0.5, 1.5]) {
    for (const y of [-0.2, -0.285]) {
      part.box('matte', [0.042, 0.042, 0.03], { at: [place * 0.05, y, 0.185], colour: '#f1e6c4' });
    }
  }
  for (const side of [-1, 1]) {
    part.add('bulb', new SphereGeometry(0.024, 9, 6), {
      at: [side * 0.105, 0.11, 0.165],
      colour: '#ffb050',
    });
  }
  return part;
}

/** Flames that never flicker, so they are safe for everybody. The middle of their foot is at the origin. */
function flames(detail: Detail): Part {
  const part = new Part();
  const tongue = (points: [number, number][]) => lathe(points, pick(detail, 12, 7, 5));
  const shape: [number, number][] = [
    [0, 0],
    [0.1, 0.02],
    [0.125, 0.1],
    [0.1, 0.22],
    [0.05, 0.36],
    [0, 0.5],
  ];
  for (const [x, z, size, colour, lean] of [
    [0, 0, 1.12, '#ffb63d', 0],
    [0.12, 0.03, 0.8, '#ff8a2a', -0.2],
    [-0.1, 0.07, 0.86, '#ff942e', 0.18],
    [-0.02, -0.12, 0.8, '#ff8a2a', 0],
    [0.03, 0.12, 0.6, '#ffd873', 0.05],
  ] as const) {
    part.add('bulb', tongue(shape), { at: [x, 0, z], size, turn: [z * -1.2, 0, lean], colour });
    if (detail === 2) break;
  }
  return part;
}

function torch(detail: Detail): Part {
  const part = new Part();
  // Three poles lean together, and are tied under the bowl.
  for (let index = 0; index < 3; index++) {
    const angle = (index / 3) * Math.PI * 2 + Math.PI;
    const [s, c] = [Math.sin(angle), Math.cos(angle)];
    bar(
      part,
      'wood',
      [s * 0.36, 0, c * 0.36],
      [s * -0.03, 2.55, c * -0.03],
      0.055,
      index ? DARK : '#5d3b20',
      detail,
    );
  }
  part.join(mask(detail), { at: [0, 1.62, 0.16], turn: [-0.05, 0, 0] });
  part.add(
    'matte',
    lathe(
      detail === 2
        ? [
            [0.07, 0],
            [0.32, 0.26],
            [0, 0.26],
          ]
        : crisp(
            [
              [0, 0],
              [0.09, 0],
              [0.12, 0.03],
              [0.24, 0.1],
              [0.31, 0.2],
              [0.33, 0.28],
              [0.29, 0.28],
              [0.26, 0.2],
              [0, 0.17],
            ],
            0.006,
          ),
      pick(detail, 24, 12, 7),
    ),
    { at: [0, BOWL - 0.17, 0], colour: (_x, y) => (y > BOWL + 0.08 ? '#6d5a48' : '#57473a') },
  );
  part.join(flames(detail), { at: [0, BOWL + 0.03, 0], size: 1.25 });
  if (detail === 2) return part;
  for (let coal = 0; coal < 14; coal++) {
    const angle = coal * 2.4;
    const out = 0.05 + (coal / 14) * 0.18;
    part.add('matte', new SphereGeometry(0.05, 7, 5), {
      at: [Math.sin(angle) * out, BOWL + 0.03, Math.cos(angle) * out],
      colour: '#332a26',
      vary: 0.3,
    });
  }
  // Cord round the poles, and dry grass that hangs under the bowl like a skirt.
  for (const [y, radius] of [
    [2.36, 0.11],
    [0.98, 0.25],
  ] as const) {
    const turns = 4;
    rope(
      part,
      Array.from({ length: turns * 9 + 1 }, (_, index) => {
        const angle = (index / 9) * Math.PI * 2;
        return [
          Math.sin(angle) * radius,
          y + (index / 9) * 0.026,
          Math.cos(angle) * radius,
        ] as const;
      }),
      0.016,
      1,
    );
  }
  const straws = pick(detail, 34, 16, 0);
  for (let straw = 0; straw < straws; straw++) {
    const angle = (straw / straws) * Math.PI * 2;
    const long = 0.27 + 0.07 * Math.sin(straw * 2.9);
    part.add('cloth', new CylinderGeometry(0.02, 0.006, long, 4), {
      at: [Math.sin(angle) * 0.19, 2.42 - long / 2 + 0.05, Math.cos(angle) * 0.19],
      turn: [Math.cos(angle) * -0.28, 0, Math.sin(angle) * 0.28],
      colour: '#cbb169',
      vary: 0.16,
    });
  }
  pebbles(
    part,
    [
      [0.34, 0.24, 0.13],
      [-0.36, 0.2, 0.11],
      [0.02, -0.42, 0.14],
      [0.1, 0.44, 0.08],
    ],
    ['#7d8570', '#969b88'],
    detail,
  );
  tufts(
    part,
    [
      [0.42, 0, -0.2],
      [-0.4, 0, -0.1],
      [-0.12, 0, 0.42],
    ],
    detail,
    { tall: 0.3, each: 8 },
  );
  return part;
}

export default {
  build: (detail) => ({ static: torch(detail) }),
  shading: 0.45,
} satisfies ModelSource;
