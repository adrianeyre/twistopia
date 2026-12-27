import { rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blend, carve, egg, sculpt, slab } from '../kit/sculpt.ts';
import type { Form } from '../kit/sculpt.ts';
import { mossy, pebbles, tufts, vine, worn } from '../kit/wild.ts';

const paint = mossy('#b9af92', '#6d7440', 0.0);

/** A column with carved bands. `broken` cuts it off with a rough, slanted end. */
function column(tall: number, broken: boolean, detail: Detail): Part {
  const radius = 0.33;
  const shaft: Form = (x, y, z) => {
    const angle = Math.atan2(z, x);
    // Hollows that run up the stone, joints between the drums, and bands of carved beads.
    const hollow = Math.max(0, Math.cos(angle * 10)) * 0.03;
    const joint = Math.max(0, 1 - Math.abs(((y + 0.42) % 0.84) - 0.42) / 0.03) * 0.03;
    const isBand = y > 0.98 && y < 1.26;
    const band = isBand
      ? -0.045 - 0.025 * Math.cos(angle * 14) * Math.cos((y - 1.12) * 20)
      : hollow;
    const slim = radius * (1 - y * 0.035);
    return Math.max(Math.hypot(x, z) - slim + band + joint, y - tall, -y) * 0.82;
  };
  const whole = blend(
    0.03,
    shaft,
    slab([0, 0.14, 0], [0.52, 0.15, 0.52], 0.05),
    slab([0, 0.36, 0], [0.43, 0.1, 0.43], 0.09),
    ...(broken
      ? []
      : [
          egg([0, tall - 0.12, 0], [0.5, 0.2, 0.5]),
          slab([0, tall + 0.08, 0], [0.54, 0.12, 0.54], 0.04),
        ]),
  );
  const shape = broken
    ? carve(
        0.03,
        whole,
        egg([0.38, tall + 0.2, 0.1], [0.5, 0.62, 0.6]),
        egg([-0.3, tall + 0.1, -0.3], [0.3, 0.32, 0.4]),
      )
    : carve(0.03, whole, egg([0.55, tall + 0.2, 0.55], [0.24, 0.2, 0.24]));
  return new Part().add(
    'matte',
    sculpt(
      detail === 2 ? shape : worn(shape, 0.011, 0.16),
      [-0.65, -0.05, -0.65],
      [0.65, tall + 0.3, 0.65],
      pick(detail, 0.044, 0.085, 0.2),
      () => '#ffffff',
    ),
    { colour: paint },
  );
}

const block = (size: readonly [number, number, number], detail: Detail): Part => {
  const [w, h, d] = size;
  return new Part().add(
    'matte',
    sculpt(
      detail === 2 ? slab([0, 0, 0], size, 0.05) : worn(slab([0, 0, 0], size, 0.05), 0.014, 0.16),
      [-w - 0.08, -h - 0.08, -d - 0.08],
      [w + 0.08, h + 0.08, d + 0.08],
      pick(detail, 0.055, 0.1, 0.2),
      () => '#ffffff',
    ),
    { colour: paint },
  );
};

function ruin(detail: Detail): Part {
  const part = new Part();
  // Paving that the roots have pushed about.
  for (const [x, z, w, d, y, lean] of [
    [-0.72, -0.7, 1.3, 1.3, 0.07, 0],
    [0.7, -0.72, 1.36, 1.26, 0.05, 0.02],
    [-0.75, 0.72, 1.24, 1.34, 0.04, -0.03],
    [0.68, 0.7, 1.3, 1.3, 0.06, 0.03],
  ] as const) {
    part.add('matte', rounded([w, 0.14, d], 0.04, detail), {
      at: [x, y, z],
      turn: [lean, lean * 2, -lean],
      colour: paint,
      vary: 0.1,
    });
  }
  part.join(column(3.42, false, detail), { at: [-0.8, 0.1, -0.72] });
  part.join(column(3.42, false, detail), { at: [0.82, 0.1, -0.74], turn: [0, 1.6, 0] });
  part.join(column(1.55, true, detail), { at: [-0.86, 0.08, 0.8], turn: [0, 0.4, 0.03] });
  // The lintel still lies across two of the columns, although it has slipped.
  part.join(block([1.32, 0.2, 0.4], detail), { at: [0.04, 3.83, -0.73], turn: [0, 0.05, -0.012] });
  part.join(block([0.5, 0.14, 0.32], detail), { at: [-0.35, 4.15, -0.74], turn: [0, -0.12, 0.02] });
  // The rest of the broken column.
  const drum = new Part().add(
    'matte',
    sculpt(
      detail === 2
        ? (x, y, z) => Math.max(Math.hypot(x, y) - 0.31, Math.abs(z) - 0.42)
        : worn(
            (x, y, z) =>
              Math.max(
                Math.hypot(x, y) - 0.31 + Math.max(0, Math.cos(Math.atan2(y, x) * 10)) * 0.03,
                Math.abs(z) - 0.42,
              ) * 0.85,
            0.012,
            0.16,
          ),
      [-0.42, -0.42, -0.52],
      [0.42, 0.42, 0.52],
      pick(detail, 0.044, 0.085, 0.2),
      () => '#ffffff',
    ),
    { colour: paint },
  );
  part.join(drum, { at: [0.55, 0.39, 0.62], turn: [0, 0.9, 0] });
  part.join(block([0.24, 0.16, 0.2], detail), { at: [1.08, 0.24, 0.1], turn: [0.1, 0.5, 0.12] });
  vine(
    part,
    [
      [0.9, 4.06, -0.5],
      [0.95, 3.85, -0.3],
      [0.92, 3.3, -0.3],
      [1.05, 2.5, -0.38],
      [0.72, 1.8, -0.36],
      [0.9, 1.0, -0.34],
      [1.1, 0.2, -0.3],
    ],
    detail,
    { thick: 0.03, leaves: 44, size: 0.17 },
  );
  vine(
    part,
    [
      [0.2, 4.1, -0.7],
      [0.24, 4.05, -0.3],
      [0.25, 3.6, -0.28],
      [0.22, 3.1, -0.3],
      [0.27, 2.6, -0.28],
    ],
    detail,
    { leaves: 26, size: 0.15 },
  );
  vine(
    part,
    [
      [-0.35, 4.32, -0.5],
      [-0.32, 4.02, -0.3],
      [-0.3, 3.5, -0.28],
      [-0.34, 3.0, -0.3],
    ],
    detail,
    { leaves: 20, size: 0.14 },
  );
  vine(
    part,
    [
      [-0.6, 4.05, -1.1],
      [-0.62, 3.8, -1.2],
      [-0.85, 2.9, -1.12],
      [-0.7, 1.9, -1.1],
      [-0.9, 0.7, -1.12],
      [-1.0, 0.1, -1.25],
    ],
    detail,
    { thick: 0.03, leaves: 34, size: 0.16 },
  );
  tufts(
    part,
    [
      [-0.05, 0.05, 0.02],
      [-0.02, 0.05, 1.1],
      [1.3, 0, 0.9],
      [-1.4, 0, 0.1],
      [0.05, 0.05, -1.2],
      [0.6, 4.02, -0.72],
      [1.36, 0, -0.4],
    ],
    detail,
    { tall: 0.4, each: 10 },
  );
  pebbles(
    part,
    [
      [0.1, 1.25, 0.09],
      [1.2, 1.2, 0.12],
      [-0.2, 0.55, 0.07],
    ],
    ['#a39b80', '#8d876f'],
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: ruin(detail) }),
  shading: 0.55,
} satisfies ModelSource;
