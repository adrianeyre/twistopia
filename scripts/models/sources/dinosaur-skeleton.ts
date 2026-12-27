import { CatmullRomCurve3, Vector3 } from 'three';
import { HALF, upTo } from '../kit/brush.ts';
import type { Point } from '../kit/brush.ts';
import { still } from '../kit/comforts.ts';
import { pick } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { ball, blend, carve, egg, limb, mirrored, sculpt, slab } from '../kit/sculpt.ts';
import { pebbles, tufts } from '../kit/wild.ts';
import { rubble } from '../kit/zones.ts';

/** A tyrant lizard on a plinth of rock, from its nose at +Z to its tail at -Z. */
const [BONE, OLD, DARK] = ['#ece0c0', '#cdb98c', '#4a3a28'];
/** The line of its back. */
const SPINE: readonly Point[] = [
  [0.62, 2.55, -2.75],
  [0.5, 2.5, -2.2],
  [0.18, 2.62, -1.5],
  [0, 2.82, -0.7],
  [0, 3.0, 0],
  [0, 3.2, 0.65],
  [0, 3.72, 1.05],
  [0, 4.22, 1.35],
];

export default still((b) => {
  const { part, detail } = b;
  const ground = blend(
    0.25,
    slab([0, -0.05, -0.1], [2.1, 0.32, 1.9], 0.3),
    egg([0.7, 0.05, 1.3], [1.5, 0.35, 1.2]),
    egg([-1.1, 0.05, -1.2], [1.4, 0.36, 1.2]),
  );
  part.add(
    'matte',
    sculpt(
      ground,
      [-2.95, 0, -2.95],
      [2.95, 0.7, 2.95],
      pick(detail, 0.14, 0.24, 0.6),
      (x, y, z) => (y > 0.24 + Math.sin(x * 4 + z * 3) * 0.02 ? '#a5784e' : '#7c553a'),
    ),
  );
  const curve = new CatmullRomCurve3(SPINE.map((point) => new Vector3(...point)));
  part.add(
    'matte',
    sweep({
      path: SPINE,
      rows: pick(detail, 40, 20, 9),
      sides: pick(detail, 8, 5, 4),
      radius: (along) =>
        0.025 + 0.075 * Math.sin(Math.min(1, along * 0.86 + 0.06) * Math.PI) ** 0.8,
    }),
    { colour: OLD },
  );
  // Backbones, each with a spur, smaller towards the end of the tail.
  const count = pick(detail, 36, 20, 0);
  for (const index of upTo(count)) {
    const share = (index + 0.5) / count;
    const at = curve.getPoint(share);
    const way = curve.getTangent(share);
    const size = 0.045 + 0.12 * Math.sin(Math.min(1, share * 0.84 + 0.05) * Math.PI) ** 0.9;
    const lean = Math.atan2(way.y, Math.hypot(way.x, way.z));
    const turn: Point = [-lean, Math.atan2(way.x, way.z), 0];
    b.can(
      'matte',
      [at.x, at.y, at.z],
      [size, size, size * 0.95],
      BONE,
      [HALF - lean, Math.atan2(way.x, way.z), 0],
      pick(detail, 9, 6, 0),
    );
    b.box(
      'matte',
      [at.x, at.y + size * 1.35, at.z - size * 0.25],
      [size * 0.4, size * 1.7, size * 0.75],
      BONE,
      turn,
    );
    if (share < 0.5)
      b.box(
        'matte',
        [at.x, at.y - size * 1.2, at.z],
        [size * 0.3, size * 1.3, size * 0.5],
        BONE,
        turn,
      );
  }
  // Ribs, which hang from the back and curve in towards each other.
  const bone = (path: readonly Point[], wide: number, end = 0.5, colour = BONE) =>
    part.add(
      'matte',
      sweep({
        path,
        rows: pick(detail, 14, 7, 3),
        sides: pick(detail, 7, 5, 3),
        radius: (along) => wide * (1 - along * (1 - end)),
      }),
      { colour },
    );
  for (const index of upTo(pick(detail, 9, 7, 4))) {
    const share = index / (pick(detail, 9, 7, 4) - 1);
    const z = -0.25 + share * 1.1;
    const top = 2.98 + share * 0.32;
    const [wide, deep] = [
      0.42 + Math.sin(share * Math.PI) * 0.18,
      0.78 + Math.sin(share * 2.6) * 0.32,
    ];
    for (const side of [-1, 1])
      bone(
        [
          [side * 0.06, top, z],
          [side * wide, top - 0.16, z - 0.04],
          [side * (wide + 0.06), top - deep * 0.6, z + 0.03],
          [side * 0.14, top - deep, z + 0.16],
        ],
        0.042,
      );
  }
  bone(
    [
      [0, 2.05, -0.1],
      [0, 1.98, 0.5],
      [0, 2.4, 1.1],
    ],
    0.05,
    1,
  );
  // Hips and legs. One foot is ahead of the other.
  for (const side of [-1, 1]) {
    b.ball('matte', [side * 0.2, 2.82, -0.55], [0.07, 0.34, 0.52], BONE, [0.15, 0, side * -0.15]);
    bone(
      [
        [side * 0.16, 2.6, -0.42],
        [side * 0.14, 2.2, -0.05],
      ],
      0.07,
      0.8,
    );
    const step = side * 0.42;
    const [hip, knee, ankle, toe]: Point[] = [
      [side * 0.36, 2.62, -0.5],
      [side * 0.5, 1.72, 0.05 + step],
      [side * 0.48, 0.92, -0.6 + step],
      [side * 0.5, 0.36, -0.22 + step],
    ] as Point[] as [Point, Point, Point, Point];
    bone([hip as Point, knee as Point], 0.115, 0.75);
    bone([knee as Point, ankle as Point], 0.085, 0.75);
    bone([ankle as Point, toe as Point], 0.075, 1);
    for (const at of [hip, knee, ankle, toe] as Point[]) b.ball('matte', at, 0.13, BONE);
    for (const spread of [-1, 0, 1]) {
      const end: Point = [side * 0.5 + spread * 0.24, 0.33, 0.22 + step - Math.abs(spread) * 0.08];
      bone([toe as Point, [(end[0] + side * 0.5) / 2, 0.44, step - 0.0], end], 0.055, 0.7);
      if (b.isNear)
        b.cone('matte', [end[0] + spread * 0.03, 0.33, end[2] + 0.1], [0.05, 0.2], DARK, [
          HALF + 0.2,
          0,
          spread * -0.2,
        ]);
    }
    // Small arms, for which it is well known.
    bone(
      [
        [side * 0.36, 2.62, 1.0],
        [side * 0.42, 2.3, 0.95],
        [side * 0.34, 2.2, 1.28],
      ],
      0.045,
      0.7,
    );
    if (b.isNear)
      for (const claw of [-1, 1])
        b.twig(
          'matte',
          [
            [side * 0.34, 2.2, 1.28],
            [side * 0.34 + claw * 0.05, 2.14, 1.4],
            [side * 0.33 + claw * 0.04, 2.05, 1.42],
          ],
          0.02,
          DARK,
        );
  }
  // The skull, with holes in it, and jaws open wide.
  const [y, z] = [4.32, 1.42];
  const skull = carve(
    0.03,
    blend(
      0.12,
      egg([0, y + 0.12, z + 0.02], [0.36, 0.36, 0.42]),
      slab([0, y + 0.06, z + 0.68], [0.17, 0.17, 0.56], 0.14),
      mirrored(limb([0.2, y + 0.3, z + 0.25], [0.13, y + 0.24, z + 0.95], 0.08, 0.06)),
    ),
    mirrored(ball([0.36, y + 0.16, z + 0.24], 0.145)),
    mirrored(egg([0.27, y + 0.08, z + 0.66], [0.12, 0.09, 0.2])),
    mirrored(egg([0.36, y + 0.02, z - 0.14], [0.13, 0.16, 0.12])),
    mirrored(ball([0.17, y + 0.17, z + 1.13], 0.06)),
    slab([0, y - 0.27, z + 0.75], [0.12, 0.16, 0.6], 0.05),
  );
  part.add(
    'matte',
    sculpt(
      skull,
      [-0.55, y - 0.35, z - 0.5],
      [0.55, y + 0.65, z + 1.4],
      pick(detail, 0.042, 0.075, 0.24),
      () => BONE,
    ),
  );
  const jaw = b.fresh();
  jaw.part.add(
    'matte',
    sculpt(
      carve(
        0.03,
        blend(
          0.08,
          mirrored(limb([0.27, 0, 0], [0.13, -0.02, 0.95], 0.09, 0.075)),
          ball([0, -0.03, 1.0], 0.13),
        ),
        slab([0, 0.12, 0.6], [0.09, 0.12, 0.5], 0.04),
      ),
      [-0.45, -0.25, -0.2],
      [0.45, 0.25, 1.25],
      pick(detail, 0.042, 0.075, 0.24),
      () => BONE,
    ),
  );
  if (b.isNear) {
    const teeth = pick(detail, 9, 6, 0);
    for (const side of [-1, 1])
      for (const index of upTo(teeth)) {
        const share = index / (teeth - 1);
        const long = 0.15 + (index % 2) * 0.06;
        part.add('gloss', b.spike(0.032, long), {
          at: [side * (0.215 - share * 0.09), y - 0.14 - long * 0.3, z + 0.3 + share * 0.86],
          turn: [Math.PI, 0, 0],
          colour: '#fffaf0',
        });
        jaw.part.add('gloss', b.spike(0.028, long * 0.9), {
          at: [side * (0.23 - share * 0.1), 0.06 + long * 0.35, 0.28 + share * 0.72],
          colour: '#fffaf0',
        });
      }
  }
  part.join(jaw.part, { at: [0, y - 0.22, z + 0.02], turn: [0.52, 0, 0] });
  // Iron props hold it up, as in a museum.
  for (const [x, top, at] of [
    [0, 2.8, -0.75],
    [0.44, 2.46, -2.0],
  ] as const)
    b.rod('metal', [x, 0.1, at], [x, top, at], 0.035, '#33343a');
  rubble(
    part,
    [
      [-2.0, 1.1, 0.42],
      [2.1, -1.0, 0.5],
      [-1.5, 1.75, 0.26],
      [1.9, 1.75, 0.3],
      [-2.2, -1.6, 0.34],
    ],
    ['#8a6248', '#96704f', '#7b553d'],
    detail,
  );
  if (!b.isNear) return;
  tufts(
    part,
    [
      [-1.7, 0.3, 0.6],
      [1.6, 0.35, 0.5],
      [-1.0, 0.3, 1.9],
      [1.3, 0.25, -1.7],
      [-2.2, 0.15, -0.6],
    ],
    detail,
  );
  pebbles(
    part,
    [
      [1.0, 2.2, 0.1],
      [-0.4, 2.3, 0.08],
      [-1.7, -2.0, 0.1],
      [2.4, 0.4, 0.09],
    ],
    ['#c9b28a', '#7b553d'],
    detail,
  );
  // A nest with eggs, one of which has hatched.
  b.hoop('wood', [-1.5, 0.42, 1.25], [0.34, 0.09], '#8a6a3c', [HALF, 0, 0]);
  for (const [x, dz] of [
    [-0.12, 0.05],
    [0.13, 0.08],
    [0.0, -0.13],
  ] as const)
    b.ball('matte', [-1.5 + x, 0.55, 1.25 + dz], [0.115, 0.17, 0.115], '#d8e0c0', [dz, 0, -x]);
}, 0.35);
