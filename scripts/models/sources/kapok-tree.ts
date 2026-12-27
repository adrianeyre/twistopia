import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { spread, sweep } from '../kit/plants.ts';
import { blend, limb, sculpt } from '../kit/sculpt.ts';
import type { Form } from '../kit/sculpt.ts';
import { crown, lumps, tufts, vine, worn } from '../kit/wild.ts';

type Point = [number, number, number];
const BARK = '#9a9078';
const CROTCH = 7.1;

/** Where each great branch ends, and how thick the leaves are there. */
const BRANCHES: { end: Point; radius: number }[] = [
  { end: [2.5, 9.3, 0.7], radius: 1.5 },
  { end: [0.8, 9.9, 2.4], radius: 1.45 },
  { end: [-1.9, 9.5, 1.6], radius: 1.5 },
  { end: [-2.4, 9.2, -0.9], radius: 1.4 },
  { end: [-0.4, 9.8, -2.4], radius: 1.45 },
  { end: [1.8, 9.6, -1.6], radius: 1.45 },
  { end: [0, 10.7, 0], radius: 1.7 },
];

/** Roots like walls, which hold up a trunk that has no deep roots. */
function foot(detail: Detail): Part {
  const walls = 7;
  const roots: Form = (x, y, z) => {
    const angle = Math.atan2(z, x);
    const turn = (angle / (Math.PI * 2)) * walls;
    const near = Math.round(turn);
    // Each wall runs out at its own length, and is thin in the middle of a gap.
    const own = 1.34 + 0.14 * Math.sin(((near + walls) % walls) * 2.3);
    const off = (turn - near) * ((Math.PI * 2) / walls);
    const out = Math.hypot(x, z);
    const across = Math.abs(Math.sin(off) * out) - 0.075 - 0.05 * Math.max(0, 1 - y);
    const edge = 0.38 + (own - 0.38) * Math.max(0, 1 - y / 2.7) ** 2.3;
    return Math.max(across, (out - edge) * 0.7);
  };
  const trunk = limb([0, 0.5, 0], [0, 4.2, 0], 0.47, 0.4);
  const shape = blend(0.22, trunk, roots);
  return new Part().add(
    'wood',
    sculpt(
      detail === 2
        ? (x, y, z) => Math.max(shape(x, y, z), y - 3.9)
        : worn((x, y, z) => Math.max(shape(x, y, z), y - 3.9), 0.014, 0.22),
      [-1.6, -0.12, -1.6],
      [1.6, 3.95, 1.6],
      pick(detail, 0.075, 0.14, 0.27),
      () => '#ffffff',
    ),
    {
      colour: (x, y, z) => {
        const patch = lumps(x, y * 0.4, z, 0.3);
        return y < 0.5 && patch > 0
          ? '#6f7d45'
          : patch > 0.35
            ? '#b0a68d'
            : patch < -0.5
              ? '#7f765f'
              : BARK;
      },
    },
  );
}

function tree(detail: Detail): Part {
  const part = new Part();
  part.join(foot(detail));
  part.add(
    'wood',
    sweep({
      path: [
        [0, 3.6, 0],
        [0.06, 5, 0.04],
        [0, 6.3, 0],
        [0, CROTCH + 0.6, 0],
      ],
      rows: pick(detail, 16, 8, 3),
      sides: pick(detail, 18, 10, 6),
      radius: (along, side) => (0.47 - along * 0.17) * (side % 3 === 0 ? 0.96 : 1),
    }),
    { colour: (x, y, z) => (lumps(x, y * 0.5, z, 0.3) > 0.3 ? '#b0a68d' : BARK) },
  );
  for (const [index, { end }] of BRANCHES.entries()) {
    const [x, y, z] = end;
    const start = CROTCH - 0.5 + (index % 3) * 0.35;
    part.add(
      'wood',
      sweep({
        path: [
          [0, start, 0],
          [x * 0.32, start + 0.55, z * 0.32],
          [x * 0.7, y - 1.2, z * 0.7],
          [x, y, z],
        ],
        rows: pick(detail, 11, 6, 3),
        sides: pick(detail, 9, 6, 4),
        radius: (along) => 0.2 * (1 - along * 0.72),
      }),
      { colour: BARK, vary: 0.08 },
    );
  }
  crown(
    part,
    {
      // Each branch carries one large clump, with two smaller ones that break up its edge.
      clumps: BRANCHES.flatMap(({ end: [x, y, z], radius }, index) => {
        const angle = index * 2.1;
        return [
          [x, y + 0.35, z, radius],
          [
            x * 1.12 + Math.sin(angle) * 0.75,
            y + 0.05,
            z * 1.12 + Math.cos(angle) * 0.75,
            radius * 0.62,
          ],
          [
            x * 0.75 - Math.sin(angle) * 0.7,
            y + 0.85,
            z * 0.75 - Math.cos(angle) * 0.7,
            radius * 0.66,
          ],
        ] as [number, number, number, number][];
      }),
      each: 440,
      size: 0.25,
      greens: ['#4c8f3a', '#5da045', '#3f7f36', '#79b04e'],
      dark: ['#3a6f30', '#28522a'],
      squash: 0.62,
    },
    detail,
  );
  // Creepers hang down from the branches, almost to the heads of the people below.
  for (let index = 0; index < 13; index++) {
    const angle = index * 2.4;
    const out = 1.1 + (index % 4) * 0.48;
    const [x, z] = [Math.sin(angle) * out, Math.cos(angle) * out];
    const long = spread(2.2, 5.2);
    const top = 9;
    vine(
      part,
      [
        [x, top, z],
        [x + 0.08, top - long * 0.35, z - 0.05],
        [x - 0.05, top - long * 0.7, z + 0.05],
        [x + 0.02, top - long, z],
      ],
      detail,
      { thick: 0.024, leaves: 18, size: 0.17 },
    );
  }
  vine(
    part,
    [
      [0.5, 0.4, 0.42],
      [0.1, 1.6, 0.56],
      [-0.42, 2.8, 0.3],
      [-0.38, 4.0, -0.2],
      [0.05, 5.1, -0.42],
      [0.42, 6.1, 0.0],
    ],
    detail,
    { thick: 0.04, leaves: 44, size: 0.2 },
  );
  tufts(
    part,
    [
      [1.25, 0, 0.5],
      [-1.2, 0, 0.6],
      [0.3, 0, -1.3],
      [0.2, 0, 1.3],
      [-0.9, 0, -0.9],
    ],
    detail,
    { tall: 0.5, each: 12 },
  );
  return part;
}

export default {
  build: (detail) => ({ static: tree(detail) }),
  shading: 0.45,
} satisfies ModelSource;
