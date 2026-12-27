import { Color, Vector3 } from 'three';
import { sheet } from '../kit/fairground.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { Blades, choose, clump, spread, sweep } from '../kit/plants.ts';

type Point = [number, number, number];

const TRUNK: readonly Point[] = [
  [0, -0.05, 0],
  [0.03, 0.4, 0.01],
  [0.09, 2, 0.03],
  [-0.02, 3.7, 0],
  [0.05, 5.2, -0.03],
  [0.02, 6.25, 0],
];
/** Hanging clumps of leaves: middle, half width, half height. */
const CLUMPS: readonly (readonly [...Point, number, number])[] = [
  [0.02, 5.95, 0, 0.5, 0.62],
  [0.62, 5.0, 0.3, 0.6, 0.62],
  [-0.62, 5.1, -0.22, 0.58, 0.62],
  [0.1, 4.75, -0.72, 0.58, 0.62],
  [-0.15, 4.7, 0.72, 0.58, 0.64],
  [1.02, 3.85, -0.2, 0.55, 0.7],
  [-1.02, 3.95, 0.35, 0.56, 0.72],
  [0.5, 3.6, 0.95, 0.56, 0.7],
  [-0.45, 3.65, -0.95, 0.56, 0.72],
  [0.62, 3.05, -0.82, 0.44, 0.56],
  [-0.72, 2.95, 0.85, 0.42, 0.56],
];
/** Fewer, larger clumps for far away. */
const FAR_CLUMPS: typeof CLUMPS = [
  [0.02, 5.75, 0, 0.6, 0.78],
  [0.5, 4.85, 0.35, 0.72, 0.75],
  [-0.5, 4.9, -0.3, 0.72, 0.75],
  [0.75, 3.8, -0.4, 0.74, 0.8],
  [-0.8, 3.75, 0.2, 0.72, 0.85],
  [0.2, 3.65, 0.8, 0.7, 0.75],
  [-0.2, 3.7, -0.85, 0.66, 0.8],
];
const GREENS = ['#86b04a', '#97bd55', '#78a445', '#a8c763'];

const thick = (along: number) =>
  0.155 * (1 - along) ** 0.85 + 0.014 + 0.09 * Math.max(0, 1 - along * 12) ** 2;

/** Where the trunk is at a height, near enough for things that sit on it. */
function trunkAt(y: number): Point {
  const next = Math.max(
    1,
    TRUNK.findIndex((point) => point[1] >= y),
  );
  const [low, high] = [TRUNK[next - 1] as Point, TRUNK[next] as Point];
  const share = (y - low[1]) / (high[1] - low[1]);
  return [low[0] + (high[0] - low[0]) * share, y, low[2] + (high[2] - low[2]) * share];
}

function tree(detail: Detail): Part {
  const part = new Part();
  part.add(
    'matte',
    sweep({
      path: TRUNK,
      rows: pick(detail, 26, 12, 4),
      sides: pick(detail, 14, 8, 4),
      radius: (along, side) =>
        thick(along) * (1 + 0.16 * Math.max(0, 1 - along * 9) * Math.cos(side * 2.2)),
    }),
    { colour: (_, y) => (y < 0.16 ? '#5d564b' : y < 0.42 ? '#b9b1a2' : '#efeae0') },
  );
  if (detail === 2) {
    for (const [x, y, z, wide, tall] of FAR_CLUMPS) {
      part.add('leaf', clump([wide, tall, wide], 6, 4, 0.22), {
        at: [x, y, z],
        colour: (_, py) => (py > y ? '#84ab49' : '#5f8639'),
        vary: 0.07,
      });
    }
    return part;
  }

  // Dark marks that wrap part of the way round, as on real birch bark.
  for (let index = 0; index < pick(detail, 46, 18, 0); index++) {
    const y = 0.35 + (index / pick(detail, 46, 18, 1)) * 3.9 + random() * 0.08;
    const [x, , z] = trunkAt(y);
    const radius = thick((y + 0.05) / 6.35) + 0.005;
    const from = random() * Math.PI * 2;
    const wide = spread(0.7, 1.9);
    const tall = spread(0.014, 0.036) * (index < 10 ? 1.8 : 1);
    part.add(
      'matte',
      sheet(pick(detail, 5, 3, 0), 1, (u, v) => {
        const angle = from + u * wide;
        const half = tall * Math.sin(Math.PI * (0.06 + u * 0.88));
        return [
          x + Math.sin(angle) * radius,
          y + (v - 0.5) * 2 * half,
          z + Math.cos(angle) * radius,
        ];
      }),
      { colour: '#3a3531' },
    );
  }

  // Fine branches sweep up and out to each clump.
  for (const [x, y, z, , tall] of CLUMPS.slice(1)) {
    const from = trunkAt(y - 0.95);
    part.add(
      'matte',
      sweep({
        path: [
          from,
          [from[0] + x * 0.45, y - 0.42, from[2] + z * 0.45],
          [x * 0.86, y + tall * 0.3, z * 0.86],
          [x * 1.12, y + tall * 0.42, z * 1.12],
        ],
        rows: pick(detail, 8, 4, 0),
        sides: pick(detail, 6, 4, 0),
        radius: (along) => 0.04 * (1 - along) + 0.007,
      }),
      { colour: '#cfc6b6' },
    );
  }

  const blades = new Blades();
  const each = pick(detail, 190, 56, 0);
  const size = pick(detail, 0.17, 0.3, 0);
  for (const [x, y, z, wide, tall] of CLUMPS) {
    for (let index = 0; index < each * (wide / 0.55) ** 2; index++) {
      const out = new Vector3(random() - 0.5, random() - 0.45, random() - 0.5).normalize();
      const depth = 0.5 + 0.56 * Math.sqrt(random());
      const base = new Vector3(
        x + out.x * wide * depth,
        y + out.y * tall * depth,
        z + out.z * wide * depth,
      );
      const length = size * spread(0.75, 1.25);
      // Birch leaves hang, and flutter a little to each side.
      const tip = base
        .clone()
        .add(
          new Vector3(spread(-0.7, 0.7), spread(-1, -0.25), spread(-0.7, 0.7))
            .addScaledVector(out, 0.4)
            .normalize()
            .multiplyScalar(length),
        );
      const facing = out
        .clone()
        .add(new Vector3(0, 0.45, 0))
        .normalize();
      const light = (0.5 + 0.42 * depth) * (0.88 + 0.16 * out.y) + spread(-0.08, 0.08);
      blades.add({
        base,
        tip,
        width: length * 0.62,
        facing,
        colour: new Color(choose(GREENS)).multiplyScalar(light),
        widest: 0.4,
        lift: length * 0.1,
      });
    }
  }
  part.add('leaf', blades.geometry());
  return part;
}

export default {
  build: (detail) => ({ static: tree(detail) }),
  shading: 0.3,
} satisfies ModelSource;
