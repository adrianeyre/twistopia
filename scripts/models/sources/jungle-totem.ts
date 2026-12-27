import { CylinderGeometry, SphereGeometry } from 'three';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blend, carve, egg, limb, mirrored, sculpt, slab } from '../kit/sculpt.ts';
import type { Form } from '../kit/sculpt.ts';
import { pebbles, tufts, worn } from '../kit/wild.ts';

type Point = [number, number, number];
type Paint = (x: number, y: number, z: number) => string;
const [WOOD, CREAM, INK, RED, TEAL, GOLD] = [
  '#8d5b33',
  '#eddcae',
  '#2b1b12',
  '#c4402c',
  '#2f8f86',
  '#e2a530',
];

/** One carved animal, about 1.4 metres high. The middle of its foot is at the origin. */
function animal(form: Form, paint: Paint, detail: Detail): Part {
  return new Part().add(
    'wood',
    sculpt(
      detail === 0 ? worn(form, 0.005, 0.1) : form,
      [-1.42, -0.05, -0.62],
      [1.42, 1.95, 1.0],
      pick(detail, 0.043, 0.08, 0.17),
      paint,
    ),
  );
}

/** Round, shiny eyes on both sides. */
function eyes(part: Part, [x, y, z]: Point, size: number, detail: Detail, iris = GOLD): void {
  if (detail === 2) return;
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(size, pick(detail, 14, 8, 0), pick(detail, 10, 6, 0)), {
      at: [side * x, y, z],
      size: [1, 1, 0.55],
      colour: iris,
    });
    part.add(
      'gloss',
      new SphereGeometry(size * 0.55, pick(detail, 10, 7, 0), pick(detail, 8, 5, 0)),
      { at: [side * x, y, z + size * 0.38], size: [1, 1, 0.45], colour: '#14100d' },
    );
  }
}

function teeth(part: Part, spots: readonly Point[], size: number, detail: Detail): void {
  if (detail === 2) return;
  for (const at of spots) {
    part.add('gloss', new CylinderGeometry(size, 0.004, size * 3.4, pick(detail, 8, 5, 0)), {
      at,
      colour: '#f6edd2',
    });
  }
}

const drum: Form = (x, y, z) => Math.max(Math.hypot(x, z) - 0.5, y - 1.42, -y);

/** A jaguar at the bottom, with its paws in front of it. */
function jaguar(detail: Detail): Part {
  const mouth = blend(
    0.03,
    limb([-0.2, 0.42, 0.75], [0.2, 0.42, 0.75], 0.09),
    limb([-0.18, 0.42, 0.62], [0.18, 0.42, 0.62], 0.08),
  );
  const form = carve(
    0.03,
    blend(
      0.08,
      drum,
      egg([0, 0.82, 0.32], [0.52, 0.44, 0.36]),
      egg([0, 0.62, 0.6], [0.3, 0.2, 0.23]),
      egg([0, 0.34, 0.54], [0.25, 0.12, 0.2]),
      mirrored(egg([0.42, 1.25, 0.2], [0.17, 0.2, 0.1])),
      mirrored(limb([0.13, 1.04, 0.6], [0.36, 1.12, 0.48], 0.07, 0.05)),
      mirrored(limb([0.5, 0.75, 0.0], [0.44, 0.14, 0.5], 0.16, 0.14)),
      mirrored(egg([0.42, 0.1, 0.6], [0.18, 0.12, 0.22])),
    ),
    mouth,
    mirrored(egg([0.42, 1.27, 0.29], [0.09, 0.11, 0.07])),
  );
  const part = animal(
    form,
    (x, y, z) => {
      if (mouth(x, y, z) < 0.03) return '#7c1f1c';
      if (Math.hypot(x / 0.1, (y - 0.74) / 0.06) < 1 && z > 0.7) return INK;
      if (z > 0.62 && y > 0.26 && y < 0.75 && Math.abs(x) < 0.32) return CREAM;
      // Rings of dark spots on a gold coat.
      const spot = Math.sin(x * 21 + Math.sin(y * 9) * 1.4) * Math.sin(y * 21) * Math.cos(z * 11);
      return spot > 0.42 ? INK : GOLD;
    },
    detail,
  );
  eyes(part, [0.2, 0.92, 0.625], 0.078, detail, '#c8e06a');
  teeth(
    part,
    [
      [-0.13, 0.45, 0.76],
      [0.13, 0.45, 0.76],
    ],
    0.03,
    detail,
  );
  if (detail < 2) {
    for (const side of [-1, 1]) {
      for (const claw of [-1, 0, 1]) {
        part.add('gloss', new SphereGeometry(0.028, 7, 5), {
          at: [side * 0.42 + claw * 0.09, 0.07, 0.81],
          size: [0.7, 0.8, 1.5],
          colour: CREAM,
        });
      }
    }
  }
  return part;
}

/** A monkey in the middle, with its hands over its ears. */
function monkey(detail: Detail): Part {
  const grin = limb([-0.16, 0.38, 0.66], [0.16, 0.38, 0.66], 0.045);
  const form = carve(
    0.025,
    blend(
      0.07,
      drum,
      egg([0, 0.78, 0.22], [0.5, 0.48, 0.36]),
      egg([0, 0.46, 0.45], [0.33, 0.24, 0.2]),
      mirrored(egg([0.18, 0.86, 0.46], [0.2, 0.22, 0.12])),
      egg([0, 0.62, 0.62], [0.1, 0.07, 0.08]),
      mirrored(egg([0.62, 0.78, 0.08], [0.2, 0.26, 0.12])),
      mirrored(limb([0.45, 0.12, 0.05], [0.86, 0.22, 0.2], 0.13, 0.11)),
      mirrored(limb([0.86, 0.22, 0.2], [0.72, 0.72, 0.24], 0.1, 0.09)),
      ...[0, 1, 2, 3].map((finger) =>
        mirrored(
          limb(
            [0.72, 0.68 + finger * 0.075, 0.26],
            [0.5, 0.72 + finger * 0.085, 0.36],
            0.042,
            0.035,
          ),
        ),
      ),
    ),
    grin,
  );
  const part = animal(
    form,
    (x, y, z) => {
      if (grin(x, y, z) < 0.02) return INK;
      const isFace =
        (Math.hypot((Math.abs(x) - 0.17) / 0.21, (y - 0.86) / 0.22) < 1 ||
          Math.hypot(x / 0.33, (y - 0.46) / 0.23) < 1) &&
        z > 0.36;
      if (isFace) return CREAM;
      if (y > 1.16) return Math.sin(Math.atan2(x, z) * 9) > 0 ? RED : TEAL;
      return '#7a4526';
    },
    detail,
  );
  eyes(part, [0.17, 0.88, 0.565], 0.08, detail, '#fbf6e6');
  return part;
}

/** A great bird on top, with its wings out. */
function bird(detail: Detail): Part {
  const form = blend(
    0.06,
    (x, y, z) => Math.max(Math.hypot(x, z) - 0.48, y - 1.0, -y),
    egg([0, 1.02, 0.08], [0.46, 0.46, 0.44]),
    limb([0, 1.03, 0.42], [0, 0.92, 0.78], 0.16, 0.12),
    limb([0, 0.92, 0.78], [0, 0.66, 0.9], 0.12, 0.03),
    limb([0, 0.82, 0.4], [0, 0.72, 0.66], 0.1, 0.05),
    mirrored(limb([0.1, 1.24, 0.42], [0.36, 1.32, 0.24], 0.06, 0.05)),
    // Feathers on its head, and on each wing.
    ...[-2, -1, 0, 1, 2].map((feather) =>
      limb(
        [feather * 0.13, 1.35, 0],
        [feather * 0.22, 1.78 - Math.abs(feather) * 0.09, -0.06],
        0.07,
        0.05,
      ),
    ),
    mirrored(slab([0.72, 0.72, -0.05], [0.42, 0.13, 0.08], 0.06)),
    ...[0, 1, 2, 3].map((feather) =>
      mirrored(
        limb(
          [0.55 + feather * 0.2, 0.7, -0.04],
          [0.62 + feather * 0.22, 0.28 + feather * 0.09, -0.03],
          0.1,
          0.085,
        ),
      ),
    ),
  );
  const part = animal(
    form,
    (x, y, z) => {
      const side = Math.abs(x);
      if (z > 0.42 && y < 1.16 && side < 0.19 && y > 0.6) return GOLD;
      if (side > 0.5) {
        if (y > 0.62) return RED;
        return Math.floor((side - 0.45) / 0.21) % 2 ? CREAM : TEAL;
      }
      if (y > 1.42) return y > 1.62 ? GOLD : RED;
      if (Math.hypot((side - 0.2) / 0.17, (y - 1.13) / 0.14) < 1 && z > 0.25) return CREAM;
      if (y < 0.55)
        return Math.sin(y * 24 + Math.abs(Math.sin(Math.atan2(x, z) * 4)) * 2.4) > 0 ? TEAL : CREAM;
      return TEAL;
    },
    detail,
  );
  eyes(part, [0.2, 1.13, 0.46], 0.075, detail);
  return part;
}

function totem(detail: Detail): Part {
  const part = new Part();
  part.add('matte', new CylinderGeometry(0.74, 0.86, 0.24, pick(detail, 12, 10, 8)), {
    at: [0, 0.12, 0],
    colour: '#8b8f7b',
  });
  part.join(jaguar(detail), { at: [0, 0.22, 0] });
  part.join(monkey(detail), { at: [0, 1.63, 0], turn: [0, 0.05, 0] });
  part.join(bird(detail), { at: [0, 3.04, 0], turn: [0, -0.04, 0] });
  for (const y of [1.63, 3.04]) {
    part.add('wood', new CylinderGeometry(0.54, 0.54, 0.1, pick(detail, 28, 14, 8)), {
      at: [0, y, 0],
      colour: WOOD,
    });
    if (detail === 2) continue;
    for (let bead = 0; bead < 18; bead++) {
      const angle = (bead / 18) * Math.PI * 2;
      part.add('wood', new SphereGeometry(0.045, 8, 5), {
        at: [Math.sin(angle) * 0.54, y, Math.cos(angle) * 0.54],
        colour: bead % 2 ? CREAM : RED,
      });
    }
  }
  tufts(
    part,
    [
      [0.85, 0, 0.3],
      [-0.8, 0, 0.4],
      [0.2, 0, -0.9],
      [-0.5, 0, -0.75],
    ],
    detail,
    { tall: 0.36, each: 10 },
  );
  pebbles(
    part,
    [
      [0.7, 0.75, 0.13],
      [-0.45, 0.92, 0.1],
      [0.95, -0.3, 0.12],
    ],
    ['#7d8570', '#969b88'],
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: totem(detail) }),
  shading: 0.5,
} satisfies ModelSource;
