import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blend, carve, egg, limb, mirrored, sculpt, slab } from '../kit/sculpt.ts';
import type { Form } from '../kit/sculpt.ts';
import { lumps, mossy, pebbles, tufts, vine, worn } from '../kit/wild.ts';

/** Six metres square. A calm stone face, asleep, that looks towards +Z. */

/** Joints between the great blocks that the head is made of. */
const blocks = (form: Form): Form => {
  const groove = (place: number, every: number) => {
    const near = Math.abs(place / every - Math.round(place / every)) * every;
    return Math.max(0, 1 - near / 0.045) * 0.04;
  };
  return (x, y, z) => {
    const row = Math.round(y / 0.86 - 0.5);
    const shift = row % 2 ? 0.5 : 0;
    return (
      form(x, y, z) +
      Math.max(groove(y, 0.86), groove(x + shift, 1.24), z < 0.2 ? groove(z + shift, 1.24) : 0)
    );
  };
};

function face(detail: Detail): Part {
  const part = new Part();
  const head = blend(
    0.28,
    slab([0, 2.3, -0.35], [1.5, 2.25, 1.35], 0.85),
    egg([0, 2.35, 0.5], [1.38, 1.9, 1.0]),
    mirrored(egg([0.76, 1.75, 0.98], [0.52, 0.5, 0.42])),
    egg([0, 0.86, 1.12], [0.56, 0.38, 0.42]),
  );
  const details = blend(
    0.07,
    // The brow, the nose, and heavy eyelids that are shut.
    mirrored(limb([0.12, 3.02, 1.52], [0.72, 3.16, 1.36], 0.12, 0.1)),
    mirrored(limb([0.72, 3.16, 1.36], [1.12, 2.92, 1.02], 0.1, 0.07)),
    limb([0, 2.98, 1.5], [0, 2.12, 1.78], 0.13, 0.19),
    mirrored(egg([0.2, 2.03, 1.62], [0.16, 0.13, 0.17])),
    mirrored(egg([0.63, 2.68, 1.2], [0.36, 0.21, 0.26])),
    mirrored(limb([0.3, 2.56, 1.42], [0.64, 2.49, 1.44], 0.045, 0.05)),
    mirrored(limb([0.64, 2.49, 1.44], [0.98, 2.58, 1.18], 0.05, 0.04)),
    // Full lips, with the start of a smile.
    mirrored(limb([0.0, 1.46, 1.6], [0.52, 1.52, 1.34], 0.12, 0.05)),
    mirrored(limb([0.0, 1.24, 1.58], [0.46, 1.4, 1.36], 0.13, 0.05)),
  );
  const ears = blend(
    0.12,
    mirrored(egg([1.56, 2.6, 0.05], [0.2, 0.52, 0.3])),
    mirrored(egg([1.6, 1.72, 0.12], [0.17, 0.5, 0.2])),
  );
  const crown = blend(
    0.05,
    slab([0, 3.92, -0.1], [1.52, 0.2, 1.52], 0.14),
    slab([0, 4.36, -0.25], [1.24, 0.3, 1.22], 0.16),
    slab([0, 4.86, -0.3], [0.9, 0.27, 0.9], 0.16),
    egg([0, 5.2, -0.3], [0.42, 0.34, 0.42]),
    // A row of carved leaves above the forehead.
    ...[0, 0.44, 0.88, 1.28].map((x) =>
      mirrored(egg([x, 4.18, 1.36 - x * x * 0.1], [0.19, 0.34, 0.14])),
    ),
  );
  const joined = carve(
    0.06,
    blend(0.09, blocks(head), details, ears, crown),
    limb([0, 1.355, 1.86], [0, 1.355, 1.6], 0.035),
    mirrored(limb([0.02, 1.35, 1.76], [0.5, 1.46, 1.5], 0.035, 0.02)),
    mirrored(limb([0.12, 1.96, 1.9], [0.13, 2.06, 1.6], 0.06, 0.05)),
    mirrored(egg([1.78, 1.6, 0.14], [0.14, 0.2, 0.1])),
    // One corner of the crown fell down long ago.
    egg([-1.62, 4.2, 1.2], [0.62, 0.62, 0.6]),
  );
  const paint = mossy('#aaa893', '#66703a', 0.05);
  const rough = detail === 2 ? joined : worn(joined, 0.018, 0.3);
  part.add(
    'matte',
    sculpt(
      rough,
      [-2.1, -0.15, -1.95],
      [2.1, 5.7, 2.15],
      pick(detail, 0.07, 0.135, 0.3),
      () => '#ffffff',
    ),
    {
      colour: (x, y, z, normal) => {
        // Rain leaves dark streaks below the eyes and the brow.
        const streak = Math.max(0, lumps(x * 3.4, y * 0.35, z, 0.5)) * 0.24;
        return paint(x, y, z, normal).multiplyScalar(1 - streak);
      },
    },
  );
  return part;
}

/** A block of stone that has fallen down. */
const fallen = (detail: Detail, [w, h, d]: readonly [number, number, number]): Part =>
  new Part().add(
    'matte',
    sculpt(
      worn(slab([0, 0, 0], [w, h, d], 0.09), detail === 2 ? 0 : 0.02, 0.2),
      [-w - 0.1, -h - 0.1, -d - 0.1],
      [w + 0.1, h + 0.1, d + 0.1],
      pick(detail, 0.08, 0.14, 0.3),
      () => '#ffffff',
    ),
    { colour: mossy('#a5a38e', '#66703a', 0.0) },
  );

function scene(detail: Detail): Part {
  const part = new Part();
  const head = new Part();
  head.join(face(detail), { at: [0, -0.1, -0.35], turn: [-0.05, 0, 0.035] });
  part.join(fallen(detail, [0.55, 0.32, 0.42]), {
    at: [-1.95, 0.24, 1.75],
    turn: [0.1, 0.5, 0.18],
  });
  part.join(fallen(detail, [0.34, 0.26, 0.3]), { at: [-1.1, 0.18, 2.35], turn: [0.2, -0.4, -0.1] });
  part.join(fallen(detail, [0.5, 0.3, 0.36]), { at: [2.2, 0.22, 1.2], turn: [-0.08, -0.5, 0.1] });
  part.join(fallen(detail, [0.4, 0.36, 0.5]), { at: [2.25, 0.28, -1.5], turn: [0.1, 0.2, -0.12] });
  // Roots and creepers have the head in their grip.
  const creepers: [readonly (readonly [number, number, number])[], number, number][] = [
    [
      [
        [0.35, 5.35, -0.6],
        [0.75, 4.95, 0.35],
        [1.12, 4.45, 0.8],
        [1.5, 3.85, 1.05],
        [1.45, 3.1, 1.02],
        [1.6, 2.2, 0.72],
        [1.66, 1.1, 0.62],
        [1.9, 0.1, 0.8],
      ],
      0.06,
      54,
    ],
    [
      [
        [0.9, 4.75, 0.3],
        [1.02, 4.35, 0.95],
        [1.0, 3.85, 1.2],
        [1.1, 3.4, 1.12],
        [1.18, 2.7, 1.02],
        [1.2, 2.1, 1.1],
        [1.3, 1.6, 0.95],
      ],
      0.035,
      40,
    ],
    [
      [
        [-0.9, 4.9, -0.9],
        [-1.35, 4.4, -0.7],
        [-1.72, 3.7, -0.5],
        [-1.72, 2.6, -0.45],
        [-1.6, 1.4, -0.4],
        [-1.85, 0.1, -0.3],
      ],
      0.05,
      44,
    ],
    [
      [
        [-0.45, 5.0, 0.2],
        [-0.6, 4.65, 0.85],
        [-0.72, 4.15, 1.22],
        [-0.8, 3.7, 1.22],
        [-0.86, 3.35, 1.2],
      ],
      0.03,
      26,
    ],
    [
      [
        [0.2, 5.3, -0.7],
        [0.3, 4.75, -1.3],
        [0.45, 4.0, -1.82],
        [0.3, 2.8, -1.95],
        [0.4, 1.4, -1.95],
        [0.3, 0.1, -2.1],
      ],
      0.05,
      44,
    ],
    [
      [
        [-0.5, 4.95, -0.9],
        [-0.62, 4.35, -1.55],
        [-0.7, 3.5, -1.9],
        [-0.9, 2.4, -1.95],
        [-0.8, 1.6, -1.95],
      ],
      0.035,
      32,
    ],
  ];
  for (const [path, thick, leaves] of creepers)
    vine(head, path, detail, { thick, leaves, size: 0.2 });
  tufts(
    head,
    [
      [0.2, 5.3, -0.5],
      [-0.2, 5.15, -0.5],
    ],
    detail,
    { tall: 0.6, each: 13 },
  );
  part.join(head, { at: [0, -0.4, 0] });
  tufts(
    part,
    [
      [-1.2, 0, 1.75],
      [1.3, 0, 1.8],
      [2.4, 0, 0.3],
      [-2.3, 0, 0.5],
      [-2.0, 0, -1.4],
      [0.4, 0, 2.2],
      [1.0, 0, -2.4],
    ],
    detail,
    { tall: 0.6, each: 13 },
  );
  pebbles(
    part,
    [
      [0.7, 2.3, 0.15],
      [0.35, 2.45, 0.09],
      [-0.4, 2.3, 0.12],
      [-2.5, 1.0, 0.14],
      [2.5, 1.9, 0.11],
    ],
    ['#8d917d', '#7a806a'],
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: scene(detail) }),
  shading: 0.55,
} satisfies ModelSource;
