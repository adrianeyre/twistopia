import { SphereGeometry } from 'three';
import { faceted } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump, sweep } from '../kit/plants.ts';
import { blend, carve, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';

/**
 * The bones of a giant snake, half buried in sand. The train goes in between its jaws and out
 * through its ribs. The rails are about 0.9 m above the ground, along Z.
 */
const [BONE, SHADE, SAND, ROCK] = ['#efe3c4', '#c9b48a', '#dcb27c', '#b9703f'];
/** Height of the backbone at each place along it. It dips towards the tail. */
const back = (z: number): number =>
  5.05 + Math.sin((z + 6.5) * 0.42) * 0.3 - Math.max(0, -z - 3) * 0.12;

function ribs(part: Part, detail: Detail): void {
  const count = pick(detail, 11, 11, 7);
  for (let index = 0; index < count; index++) {
    const z = 3.2 - (index / (count - 1)) * 9.4;
    const top = back(z);
    const half = 3.15 - Math.max(0, -z - 3) * 0.05;
    for (const side of [-1, 1]) {
      const path: Point[] = [
        [side * 0.2, top, z],
        [side * 1.5, top - 0.05, z + 0.1],
        [side * (half - 0.35), top - 1.25, z + 0.2],
        [side * half, top - 2.7, z + 0.15],
        [side * (half - 0.2), 0.7, z - 0.1],
        [side * (half - 0.55), -0.25, z - 0.3],
      ];
      part.add(
        'matte',
        sweep({
          path,
          rows: pick(detail, 26, 12, 6),
          sides: pick(detail, 12, 7, 4),
          radius: (along) => 0.21 - along * 0.09 + 0.02 * Math.sin(along * 17),
        }),
        { colour: (_x, y) => (y < 0.8 ? SHADE : BONE), vary: 0.05 },
      );
    }
    // One bone of the back, with a spine that stands up from it.
    part.add('matte', new SphereGeometry(0.34, pick(detail, 16, 9, 5), pick(detail, 10, 6, 4)), {
      at: [0, top + 0.05, z],
      size: [1.15, 0.8, 1.1],
      colour: BONE,
      vary: 0.05,
    });
    if (detail === 2) continue;
    part.add('matte', clump([0.1, 0.4, 0.16], 10, 7, 0.1), {
      at: [0, top + 0.4, z - 0.08],
      turn: [-0.4, 0, 0],
      colour: BONE,
    });
    part.add('matte', new SphereGeometry(0.24, 12, 7), {
      at: [0, top + 0.03, z - 0.47],
      size: [1, 0.7, 0.9],
      colour: SHADE,
    });
  }
}

/** The skull arches over the track, with its fangs on each side of the train. */
function skull(part: Part, detail: Detail): void {
  const form = carve(
    0.1,
    blend(
      0.25,
      egg([0, 4.75, 4.6], [2.5, 1.0, 1.5]),
      egg([0, 4.55, 5.7], [1.75, 0.62, 0.75]),
      mirrored(limb([1.9, 4.7, 4.5], [2.75, 3.5, 3.9], 0.45, 0.35)),
      mirrored(limb([2.75, 3.5, 3.9], [2.75, 0.5, 4.4], 0.35, 0.3)),
      mirrored(limb([2.75, 0.4, 4.4], [2.3, 0.1, 6.2], 0.32, 0.22)),
    ),
    mirrored(egg([1.35, 5.25, 5.35], [0.62, 0.55, 0.6])),
    mirrored(egg([0.38, 4.9, 6.35], [0.17, 0.2, 0.3])),
    // The roof of the mouth.
    egg([0, 3.4, 5], [2.05, 0.95, 2.6]),
  );
  part.add(
    'matte',
    sculpt(
      form,
      [-3.4, -0.4, 2.9],
      [3.4, 5.95, 6.5],
      pick(detail, 0.085, 0.18, 0.36),
      (_x, y, z) => (y < 0.6 || (y > 4.75 && y < 5.4 && z > 5.0 && z < 5.5) ? SHADE : BONE),
    ),
  );
  for (const side of [-1, 1]) {
    // Something still glows in its eyes.
    part.add('glow', new SphereGeometry(0.24, pick(detail, 18, 10, 6), pick(detail, 12, 7, 4)), {
      at: [side * 1.3, 5.2, 5.2],
      colour: '#ff9a2e',
    });
    for (const [x, z, long, thick] of [
      [2.05, 5.75, 1.75, 0.2],
      [1.9, 5.1, 0.6, 0.11],
      [2.15, 4.7, 0.5, 0.1],
    ] as const) {
      part.add(
        'gloss',
        sweep({
          path: [
            [side * x, 4.35, z],
            [side * (x + 0.12), 4.2 - long * 0.5, z + 0.12],
            [side * (x + 0.1), 4.2 - long, z - 0.12],
          ],
          rows: pick(detail, 14, 7, 3),
          sides: pick(detail, 12, 7, 4),
          radius: (along) => thick * (1.02 - along) ** 0.7,
        }),
        { colour: '#fff8e4' },
      );
    }
  }
}

function build(detail: Detail): Part {
  const part = new Part();
  ribs(part, detail);
  skull(part, detail);
  // Sand has blown up against the bones on both sides.
  for (const side of [-1, 1]) {
    for (let index = 0; index < 7; index++) {
      const z = 5.2 - index * 1.75;
      part.add(
        'matte',
        clump(
          [0.62, 0.42 + (index % 3) * 0.12, 1.35],
          pick(detail, 20, 11, 6),
          pick(detail, 10, 6, 4),
          0.12,
        ),
        {
          at: [side * 2.82, 0, z],
          colour: SAND,
          vary: 0.04,
        },
      );
      if (detail === 2 || index % 2) continue;
      part.add('matte', faceted(clump([0.3, 0.26, 0.34], 8, 5, 0.25)), {
        at: [side * 2.55, 0.16, z - 0.7],
        colour: ROCK,
        vary: 0.1,
      });
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.6,
} satisfies ModelSource;
