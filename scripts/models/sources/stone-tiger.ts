import { SphereGeometry } from 'three';
import { rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blend, carve, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import type { Form } from '../kit/sculpt.ts';
import { mossy, pebbles, tufts, vine, worn } from '../kit/wild.ts';

/** The tiger looks towards +Z. Its paws rest on a block that is 0.84 metres high. */
const BLOCK = 0.84;

/** Stripes cut into the stone, rather than painted. 1 is the bottom of a cut. */
const cut: Form = (x, y, z) => {
  if (z > 0.42 || y < 0.2) return 0;
  const wave = z * 14 + Math.sin(y * 7 + 1) * 0.9 + Math.abs(x) * 2;
  const near = Math.abs(wave / Math.PI - Math.round(wave / Math.PI)) * 0.225;
  return Math.max(0, 1 - near / 0.05) * Math.min(1, (y - 0.2) * 4);
};

function tiger(detail: Detail): Part {
  const part = new Part();
  const mouth = blend(
    0.03,
    limb([-0.13, 0.86, 1.3], [0.13, 0.86, 1.3], 0.085),
    limb([-0.1, 0.86, 1.1], [0.1, 0.86, 1.1], 0.07),
  );
  const body = blend(
    0.13,
    // It crouches: high shoulders, a low back, and its hind legs folded under it.
    egg([0, 0.68, 0.32], [0.39, 0.42, 0.45]),
    egg([0, 0.56, -0.22], [0.35, 0.34, 0.5]),
    egg([0, 0.58, -0.68], [0.4, 0.42, 0.4]),
    mirrored(egg([0.33, 0.36, -0.62], [0.17, 0.34, 0.36])),
    mirrored(limb([0.36, 0.1, -0.6], [0.37, 0.09, -0.12], 0.11, 0.1)),
    mirrored(limb([0.27, 0.62, 0.38], [0.31, 0.12, 0.62], 0.17, 0.12)),
    mirrored(egg([0.31, 0.1, 0.84], [0.14, 0.1, 0.2])),
    limb([0, 0.82, 0.52], [0, 1.05, 0.78], 0.28, 0.25),
    limb([0.05, 0.42, -1.0], [0.5, 0.12, -1.02], 0.085, 0.08),
    limb([0.5, 0.12, -1.02], [0.62, 0.13, -0.3], 0.08, 0.075),
    limb([0.62, 0.13, -0.3], [0.6, 0.24, 0.0], 0.075, 0.07),
  );
  const head = blend(
    0.055,
    egg([0, 1.14, 0.88], [0.34, 0.3, 0.3]),
    mirrored(egg([0.23, 1.0, 0.92], [0.15, 0.2, 0.2])),
    mirrored(egg([0.085, 1.02, 1.17], [0.11, 0.085, 0.12])),
    limb([0, 1.24, 1.04], [0, 1.1, 1.24], 0.09, 0.07),
    egg([0, 0.79, 1.1], [0.13, 0.065, 0.15]),
    mirrored(limb([0.06, 1.28, 1.08], [0.23, 1.33, 0.98], 0.05, 0.045)),
    mirrored(egg([0.24, 1.42, 0.82], [0.105, 0.12, 0.06])),
  );
  const shape = carve(
    0.03,
    blend(0.1, (x, y, z) => body(x, y, z) + cut(x, y, z) * 0.034, head),
    mouth,
    mirrored(egg([0.24, 1.43, 0.88], [0.055, 0.07, 0.04])),
    mirrored(egg([0.135, 1.21, 1.13], [0.055, 0.035, 0.05])),
    // Cuts between its toes, and stripes on its forehead.
    ...[0.265, 0.355].map((x) => mirrored(limb([x, 0.12, 1.08], [x, 0.2, 0.9], 0.016))),
    ...[0.0, 0.1].map((x) => mirrored(limb([x, 1.4, 1.02], [x * 1.25, 1.47, 0.86], 0.018))),
    ...[0.96, 1.08].map((y) => mirrored(limb([0.31, y, 1.06], [0.4, y + 0.06, 0.86], 0.02))),
  );
  const paint = mossy('#b2af9d', '#6d7440', -0.1);
  const lines = [
    ...[0.0, 0.1].map((x) => mirrored(limb([x, 1.4, 1.02], [x * 1.25, 1.47, 0.86], 0.03))),
    ...[0.96, 1.08].map((y) => mirrored(limb([0.31, y, 1.06], [0.4, y + 0.06, 0.86], 0.03))),
  ];
  part.add(
    'matte',
    sculpt(
      detail === 2 ? shape : worn(shape, 0.008, 0.14),
      [-0.6, -0.04, -1.22],
      [0.82, 1.62, 1.42],
      pick(detail, 0.034, 0.068, 0.15),
      () => '#ffffff',
    ),
    {
      colour: (x, y, z, normal) => {
        const inside = Math.min(1, Math.max(0, (0.05 - mouth(x, y, z)) * 16));
        // Years of dirt have settled in the cuts.
        const dirt = lines.some((line) => line(x, y, z) < 0.005) ? 1 : cut(x, y, z) ** 0.5;
        return paint(x, y + BLOCK, z, normal).multiplyScalar((1 - inside * 0.6) * (1 - dirt * 0.5));
      },
    },
  );
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    // Eyes of green jade.
    part.add('gloss', new SphereGeometry(0.042, 12, 8), {
      at: [side * 0.133, 1.205, 1.105],
      colour: '#4fd08a',
    });
    for (const [y, z, turn] of [
      [0.93, 1.25, Math.PI],
      [0.845, 1.2, 0],
    ] as const) {
      part.add(
        'matte',
        sculpt(
          limb([0, 0, 0], [0, 0.085, 0], 0.024, 0.006),
          [-0.04, -0.04, -0.04],
          [0.04, 0.11, 0.04],
          pick(detail, 0.012, 0.02, 0),
          () => '#d8d3bd',
        ),
        {
          at: [side * 0.085, y, z],
          turn: [turn, 0, 0],
        },
      );
    }
  }
  return part;
}

function statue(detail: Detail): Part {
  const part = new Part();
  const paint = mossy('#a5a28a', '#6d7440', -0.12);
  for (const [w, h, d, y] of [
    [2.0, 0.2, 2.72, 0.1],
    [1.72, 0.46, 2.44, 0.42],
    [1.9, 0.16, 2.62, 0.75],
  ] as const) {
    part.add('matte', rounded([w, h, d], 0.045, detail), { at: [0, y, 0], colour: paint });
  }
  if (detail < 2) {
    // A row of carved suns round the block.
    for (const [x, z, turn] of [
      [0, 1.225, 0],
      [-0.56, 1.225, 0],
      [0.56, 1.225, 0],
      [0, -1.225, Math.PI],
      [-0.56, -1.225, Math.PI],
      [0.56, -1.225, Math.PI],
      ...[-0.8, -0.27, 0.27, 0.8].flatMap((place) => [
        [0.865, place, Math.PI / 2] as const,
        [-0.865, place, -Math.PI / 2] as const,
      ]),
    ] as const) {
      const sun = new Part();
      sun.add('matte', new SphereGeometry(0.075, pick(detail, 14, 8, 0), pick(detail, 8, 5, 0)), {
        size: [1, 1, 0.4],
        colour: '#b9b496',
      });
      const rays = pick(detail, 12, 8, 0);
      for (let ray = 0; ray < rays; ray++) {
        const angle = (ray / rays) * Math.PI * 2;
        sun.add('matte', rounded([0.026, 0.06, 0.035], 0.01, 1), {
          at: [Math.sin(angle) * 0.125, Math.cos(angle) * 0.125, 0],
          turn: [0, 0, -angle],
          colour: '#b9b496',
        });
      }
      part.join(sun, { at: [x, 0.42, z], turn: [0, turn, 0] });
    }
  }
  part.join(tiger(detail), { at: [0, BLOCK - 0.03, -0.08] });
  vine(
    part,
    [
      [-0.3, 1.72, -0.5],
      [-0.42, 1.4, -0.35],
      [-0.6, 0.95, -0.2],
      [-0.96, 0.84, -0.1],
      [-0.98, 0.45, 0.0],
      [-1.05, 0.05, 0.05],
    ],
    detail,
    { thick: 0.028, leaves: 34, size: 0.15 },
  );
  vine(
    part,
    [
      [0.75, 0.86, 0.9],
      [0.97, 0.82, 1.0],
      [0.95, 0.45, 1.05],
      [1.1, 0.04, 1.1],
    ],
    detail,
    { leaves: 18, size: 0.13 },
  );
  tufts(
    part,
    [
      [1.1, 0, 0.3],
      [-1.12, 0, 0.8],
      [-1.1, 0, -0.9],
      [0.6, 0, 1.42],
      [1.1, 0, -1.1],
      [-0.4, 0, -1.44],
    ],
    detail,
    { tall: 0.36, each: 10 },
  );
  pebbles(
    part,
    [
      [1.2, 0.75, 0.11],
      [-0.5, 1.42, 0.09],
      [-1.2, 0.1, 0.1],
    ],
    ['#8d917d', '#7a806a'],
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: statue(detail) }),
  shading: 0.5,
} satisfies ModelSource;
