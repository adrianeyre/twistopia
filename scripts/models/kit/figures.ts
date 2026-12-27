import { Color, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import type { Vector3 } from 'three';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import { PAINT, bar, lathe, rounded, sheet, tube } from './fairground.ts';
import { Part, pick } from './part.ts';
import type { Detail } from './part.ts';
import { ball, blend, carve, egg, limb, mirrored, sculpt } from './sculpt.ts';

/** Characters that fill the scenes in buildings. Each stands at the origin and faces +Z. */

type Point = [number, number, number];

const BONE = '#e9dfc6';
const HOLLOW = '#17120e';

/** A skull, with its chin at the origin. */
export function skull(
  part: Part,
  at: Point,
  size: number,
  detail: Detail,
  colour = BONE,
  glowing?: string,
): void {
  const head = new Part();
  const form = carve(
    0.03,
    blend(
      0.08,
      egg([0, 0.62, -0.05], [0.37, 0.37, 0.43]),
      egg([0, 0.3, 0.16], [0.23, 0.24, 0.2]),
      mirrored(ball([0.22, 0.38, 0.2], 0.1)),
      mirrored(limb([0.17, 0.14, 0.1], [0.05, 0.06, 0.24], 0.06, 0.07)),
    ),
    mirrored(egg([0.145, 0.5, 0.36], [0.105, 0.1, 0.12])),
    egg([0, 0.34, 0.38], [0.045, 0.07, 0.08]),
  );
  head.add(
    'matte',
    sculpt(
      form,
      [-0.45, -0.06, -0.55],
      [0.45, 1.05, 0.5],
      size > 0.7 ? pick(detail, 0.046, 0.07, 0.1) : pick(detail, 0.062, 0.09, 0.18),
      (x, y, z) => {
        const isEye = Math.hypot(Math.abs(x) - 0.145, y - 0.5) < 0.1 && z > 0.12;
        const isNose = Math.abs(x) < 0.05 && Math.abs(y - 0.34) < 0.07 && z > 0.1;
        return isEye || isNose ? HOLLOW : colour;
      },
    ),
  );
  if (detail < 2) {
    head.box('matte', [0.24, 0.02, 0.02], { at: [0, 0.18, 0.345], colour: HOLLOW });
    for (let tooth = -3; tooth <= 3; tooth++) {
      head.box('matte', [0.032, 0.11, 0.02], {
        at: [tooth * 0.036, 0.18, 0.35 - Math.abs(tooth) * 0.008],
        colour: '#fbf5e2',
      });
    }
    if (glowing) {
      for (const side of [-1, 1]) {
        head.add('glow', new SphereGeometry(0.045, 8, 6), {
          at: [side * 0.145, 0.5, 0.29],
          colour: glowing,
        });
      }
    }
  }
  part.join(head, { at, size });
}

const bone = (part: Part, from: Point, to: Point, thick: number, detail: Detail, colour = BONE) => {
  bar(part, 'matte', from, to, thick, colour, detail === 0 ? 1 : detail);
  if (detail > 0) return;
  for (const at of [from, to]) {
    part.add('matte', new SphereGeometry(thick * 1.5, 7, 5), { at, colour });
  }
};

export interface SkeletonPose {
  /** Where each hand and foot is. Elbows and knees are half-way, pushed out a little. */
  readonly hands: readonly [Point, Point];
  readonly feet: readonly [Point, Point];
  readonly knees?: readonly [Point, Point];
  readonly hips: number;
  readonly eyes?: string;
}

/** A whole skeleton, about 1.75 m tall when it stands up. */
export function bones(
  part: Part,
  { hands, feet, knees, hips, eyes }: SkeletonPose,
  detail: Detail,
): void {
  const chest = hips + 0.36;
  bone(part, [0, hips, 0], [0, hips + 0.62, 0], 0.028, detail);
  for (let rib = 0; rib < pick(detail, 5, 3, 0); rib++) {
    const wide = [0.13, 0.155, 0.16, 0.15, 0.125][rib] as number;
    part.add(
      'matte',
      new TorusGeometry(1, 0.12, pick(detail, 5, 4, 3), pick(detail, 16, 8, 6), Math.PI * 1.75),
      {
        at: [0, chest + 0.24 - rib * 0.068, 0.03],
        turn: [Math.PI / 2 + 0.12, 0, Math.PI * 0.625],
        size: [wide, wide * 0.72, 0.13],
        colour: BONE,
      },
    );
  }
  part.add('matte', rounded([0.27, 0.1, 0.14], 0.04, detail), { at: [0, hips, 0], colour: BONE });
  bone(part, [-0.19, hips + 0.56, 0], [0.19, hips + 0.56, 0], 0.022, detail);
  ([-1, 1] as const).forEach((side, index) => {
    const [hand, foot] = [hands[index], feet[index]] as [Point, Point];
    const shoulder: Point = [side * 0.2, hips + 0.55, 0];
    const elbow: Point = [
      (shoulder[0] + hand[0]) / 2 + side * 0.09,
      (shoulder[1] + hand[1]) / 2 - 0.09,
      (shoulder[2] + hand[2]) / 2 - 0.04,
    ];
    bone(part, shoulder, elbow, 0.02, detail);
    bone(part, elbow, hand, 0.017, detail);
    const hip: Point = [side * 0.09, hips - 0.03, 0];
    const knee: Point = knees?.[index] ?? [
      (hip[0] + foot[0]) / 2 + side * 0.03,
      (hip[1] + foot[1]) / 2,
      (hip[2] + foot[2]) / 2 + 0.06,
    ];
    bone(part, hip, knee, 0.024, detail);
    bone(part, knee, foot, 0.02, detail);
    if (detail === 2) return;
    part.add('matte', rounded([0.08, 0.05, 0.2], 0.02, 1), {
      at: [foot[0], foot[1], foot[2] + 0.06],
      colour: BONE,
    });
    for (let finger = -1; finger <= 1; finger++) {
      const tip: Point = [hand[0] + finger * 0.028, hand[1] - 0.05, hand[2] + 0.07];
      bar(part, 'matte', hand, tip, 0.009, BONE, 1);
    }
  });
  skull(part, [0, hips + 0.62, 0.02], 0.27, detail, BONE, eyes);
}

/** Paint that shines, but still has a light side and a dark side. It fades towards the floor. */
export const shaded =
  (colour: string, fades = 0.55) =>
  (_x: number, y: number, _z: number, normal: Vector3): Color => {
    const side = 0.3 + 0.7 * Math.max(0, normal.x * 0.35 + normal.y * 0.45 + normal.z * 0.65 + 0.2);
    const low = fades > 0 ? Math.min(1, 0.12 + y / fades) : 1;
    return new Color(colour).multiplyScalar(Math.min(1, side) * low * 0.9);
  };

/** A ghost in flowing cloth that shines in the dark. Its hem is at the origin. */
export function ghost(part: Part, colour: string, detail: Detail, reach = 0.5): void {
  const [rows, round] = [pick(detail, 18, 10, 6), pick(detail, 42, 21, 8)];
  part.add(
    'glow',
    sheet(round, rows, (u, row) => {
      // More rows near the top, so that its head is round.
      const v = row ** 1.7;
      const angle = u * Math.PI * 2;
      const high = 1.62 * (1 - v) ** 0.9;
      const folds = 1 + 0.16 * v * v * Math.sin(angle * 7) + 0.05 * v * Math.sin(angle * 13 + 1);
      const wide =
        (v < 0.22 ? 0.27 * Math.sqrt(1 - (1 - v / 0.22) ** 2) : 0.27 + (v - 0.22) * 0.32) * folds;
      const hem = v > 0.95 ? 0.07 * Math.sin(angle * 7) : 0;
      return [Math.sin(angle) * wide, high + hem + 0.08, Math.cos(angle) * wide * 0.85];
    }),
    { colour: shaded(colour) },
  );
  for (const side of [-1, 1]) {
    // Sleeves that hang from two outstretched arms.
    const arm = (u: number, v: number): Point => {
      const along = v;
      const angle = u * Math.PI * 2;
      const wide = 0.075 + along * 0.075;
      const drop = Math.max(0, -Math.sin(angle)) * along * 0.3;
      return [
        side * (0.16 + along * 0.2 + Math.cos(angle) * wide * 0.7),
        1.14 - along * 0.06 + Math.sin(angle) * wide - drop,
        0.08 + along * reach,
      ];
    };
    part.add('glow', sheet(pick(detail, 14, 8, 4), pick(detail, 7, 4, 2), arm, side < 0), {
      colour: shaded(colour),
    });
    part.add('glow', sheet(pick(detail, 14, 8, 4), pick(detail, 7, 4, 2), arm, side > 0), {
      colour: new Color(colour).multiplyScalar(0.16).getStyle(),
      size: 0.999,
    });
    if (detail === 2) continue;
    part.add('matte', new SphereGeometry(0.05, 12, 9), {
      at: [side * 0.085, 1.45, 0.205],
      size: [0.85, 1.25, 0.6],
      colour: '#070a0b',
    });
  }
  if (detail === 2) return;
  part.add('matte', new SphereGeometry(0.055, 12, 9), {
    at: [0, 1.29, 0.215],
    size: [0.9, 1.6, 0.5],
    colour: '#070a0b',
  });
}

export interface Costume {
  readonly skin: string;
  readonly coat: string;
  readonly trim: string;
  readonly legs: string;
  readonly boots: string;
  readonly hair: string;
  /** What is on their head, and its colour. */
  readonly hat?: 'tricorn' | 'scarf' | 'crown' | 'cone' | 'helmet';
  readonly hatColour?: string;
  readonly beard?: boolean;
  readonly skirt?: boolean;
}

/** A painted figure, 1.7 m tall, whose arms are posed. Good for pirates, cooks and puppets. */
export function character(
  part: Part,
  look: Costume,
  hands: readonly [Point, Point],
  detail: Detail,
  material: MaterialName = 'gloss',
): void {
  const cell = pick(detail, 0.043, 0.07, 0.15);
  const { skin, coat, trim, legs, boots, hair, skirt = false, beard = false } = look;
  const body = skirt
    ? blend(
        0.06,
        egg([0, 1.12, 0], [0.19, 0.26, 0.135]),
        limb([0, 0.95, 0], [0, 0.35, 0], 0.13, 0.33),
      )
    : blend(
        0.07,
        egg([0, 1.14, 0], [0.215, 0.27, 0.15]),
        egg([0, 0.88, 0], [0.19, 0.16, 0.145]),
        mirrored(limb([0.1, 0.84, 0], [0.12, 0.45, 0.02], 0.095, 0.08)),
      );
  part.add(
    material,
    sculpt(body, [-0.42, 0.02, -0.4], [0.42, 1.48, 0.4], cell, (x, y, z) => {
      if (skirt) return y > 0.9 && y < 0.96 ? trim : y < 0.18 ? trim : coat;
      if (y < 0.78) return legs;
      if (y < 0.86) return '#2a1d14';
      return z > 0.08 && Math.abs(x) < 0.045 ? trim : coat;
    }),
  );
  if (!skirt) {
    const boot = mirrored(
      blend(
        0.04,
        limb([0.12, 0.46, 0.02], [0.12, 0.12, 0], 0.1, 0.075),
        limb([0.12, 0.07, 0], [0.13, 0.06, 0.15], 0.075, 0.065),
      ),
    );
    part.add(
      'gloss',
      sculpt(boot, [-0.32, -0.03, -0.16], [0.32, 0.6, 0.28], cell, (_x, y) =>
        y > 0.41 ? trim : boots,
      ),
    );
  }
  ([-1, 1] as const).forEach((side, index) => {
    const hand = hands[index] as Point;
    const shoulder: Point = [side * 0.21, 1.31, 0];
    const elbow: Point = [
      (shoulder[0] + hand[0]) / 2 + side * 0.09,
      (shoulder[1] + hand[1]) / 2 - 0.08,
      (shoulder[2] + hand[2]) / 2 - 0.03,
    ];
    part.add(material, tube([shoulder, elbow, hand], 0.065, detail), { colour: coat });
    if (detail === 2) return;
    part.add(material, new SphereGeometry(0.082, 10, 8), { at: shoulder, colour: coat });
    part.add('gloss', new SphereGeometry(0.075, 10, 8), {
      at: [hand[0] * 0.97 + shoulder[0] * 0.03, hand[1], hand[2]],
      size: [1, 0.55, 1],
      colour: trim,
    });
    part.add('matte', new SphereGeometry(0.058, 10, 8), {
      at: [hand[0], hand[1] - 0.02, hand[2] + 0.03],
      colour: skin,
    });
  });
  const face = blend(
    0.03,
    egg([0, 1.6, 0], [0.125, 0.15, 0.135]),
    limb([0, 1.42, 0], [0, 1.5, 0], 0.06),
    ball([0, 1.585, 0.145], 0.026),
    mirrored(ball([0.128, 1.59, 0], 0.028)),
  );
  part.add(
    'matte',
    sculpt(face, [-0.2, 1.34, -0.2], [0.2, 1.8, 0.24], cell * 0.8, () => skin),
  );
  const locks = beard
    ? blend(
        0.05,
        egg([0, 1.63, -0.035], [0.14, 0.15, 0.13]),
        egg([0, 1.49, 0.085], [0.095, 0.13, 0.065]),
      )
    : blend(
        0.05,
        egg([0, 1.65, -0.035], [0.142, 0.14, 0.13]),
        egg([0, 1.52, -0.09], [0.12, 0.17, 0.07]),
      );
  part.add(
    'matte',
    sculpt(locks, [-0.2, 1.28, -0.22], [0.2, 1.85, 0.2], cell * 0.85, () => hair),
  );
  if (detail < 2) {
    for (const side of [-1, 1]) {
      part.add('gloss', new SphereGeometry(0.021, 8, 6), {
        at: [side * 0.048, 1.62, 0.118],
        colour: '#fdfaf0',
      });
      part.add('gloss', new SphereGeometry(0.012, 6, 5), {
        at: [side * 0.047, 1.62, 0.135],
        colour: '#1a1410',
      });
    }
    part.box('matte', [0.07, 0.012, 0.01], { at: [0, 1.535, 0.128], colour: '#7a2d28' });
  }
  headwear(part, look, detail);
}

function headwear(
  part: Part,
  { hat, hatColour = PAINT.navy, trim }: Costume,
  detail: Detail,
): void {
  const round = pick(detail, 20, 10, 6);
  if (hat === 'tricorn') {
    part.add(
      'cloth',
      new SphereGeometry(0.15, round, pick(detail, 8, 5, 3), 0, Math.PI * 2, 0, Math.PI / 2),
      {
        at: [0, 1.69, -0.01],
        size: [1, 0.85, 1],
        colour: hatColour,
      },
    );
    part.add(
      'cloth',
      sheet(pick(detail, 36, 18, 9), pick(detail, 3, 2, 1), (u, v) => {
        const angle = u * Math.PI * 2;
        const wide = 0.14 + v * (0.13 + 0.05 * Math.cos(angle * 3 + Math.PI));
        return [
          Math.sin(angle) * wide,
          1.7 + v * v * (0.1 - 0.09 * Math.cos(angle * 3 + Math.PI)),
          Math.cos(angle) * wide,
        ];
      }),
      { colour: (x, _y, z) => (Math.hypot(x, z) > 0.235 ? trim : hatColour) },
    );
  } else if (hat === 'scarf') {
    part.add(
      'cloth',
      new SphereGeometry(0.152, round, pick(detail, 8, 5, 3), 0, Math.PI * 2, 0, Math.PI / 2),
      {
        at: [0, 1.635, -0.012],
        size: [1, 1.05, 1],
        colour: hatColour,
      },
    );
    part.add('cloth', new SphereGeometry(0.045, 8, 6), {
      at: [0.12, 1.64, -0.1],
      colour: hatColour,
    });
  } else if (hat === 'crown') {
    for (let point = 0; point < pick(detail, 8, 8, 0); point++) {
      const angle = (point / 8) * Math.PI * 2;
      part.add('gold', new CylinderGeometry(0.002, 0.034, 0.1, 6), {
        at: [Math.sin(angle) * 0.115, 1.82, Math.cos(angle) * 0.115],
        colour: PAINT.gold,
      });
    }
    part.add('gold', new CylinderGeometry(0.122, 0.118, 0.07, round, 1, true), {
      at: [0, 1.75, 0],
      colour: PAINT.gold,
    });
  } else if (hat === 'cone') {
    part.add('cloth', new CylinderGeometry(0.004, 0.15, 0.42, round, 3, true), {
      at: [0, 1.91, -0.02],
      colour: hatColour,
    });
    if (detail < 2)
      part.add('gold', new SphereGeometry(0.035, 10, 8), {
        at: [0, 2.12, -0.02],
        colour: PAINT.gold,
      });
  } else if (hat === 'helmet') {
    part.add(
      'metal',
      new SphereGeometry(0.165, round, pick(detail, 10, 6, 4), 0, Math.PI * 2, 0, Math.PI * 0.62),
      {
        at: [0, 1.62, -0.01],
        size: [1, 1.12, 1],
        colour: hatColour,
      },
    );
    part.add(
      'cloth',
      tube(
        [
          [0, 1.8, 0.02],
          [0, 1.96, -0.08],
          [0, 1.88, -0.24],
        ],
        0.035,
        detail,
      ),
      { colour: trim },
    );
  }
}

/** A candle with a flame. */
export function candle(part: Part, [x, y, z]: Point, high: number, detail: Detail): void {
  part.add('matte', new CylinderGeometry(0.022, 0.026, high, pick(detail, 8, 5, 4)), {
    at: [x, y + high / 2, z],
    colour: '#f3e9cf',
  });
  part.add(
    'bulb',
    lathe(
      [
        [0, 0],
        [0.018, 0.015],
        [0.014, 0.045],
        [0, 0.085],
      ],
      pick(detail, 7, 5, 3),
    ),
    {
      at: [x, y + high, z],
      colour: '#ffc05a',
    },
  );
}
