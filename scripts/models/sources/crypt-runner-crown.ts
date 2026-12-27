import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { rounded } from '../kit/fairground.ts';
import { fireBowl, guardian, rough } from '../kit/indoor.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';

const [STONE, PALE, SHADOW, BRONZE, JADE] = ['#a89068', '#cdb78a', '#6b583e', '#b0803c', '#3fd6b0'];

/** The greatest of the guardians, on a stepped platform, with a bronze sun behind his head. */
function crown(detail: Detail): Part {
  const facing = new Part();
  const steps: readonly (readonly [number, number, number, string])[] = [
    [5.0, -2.2, 0.35, SHADOW],
    [4.2, 0.35, 0.95, STONE],
    [3.3, 0.95, 1.5, PALE],
  ];
  steps.forEach(([half, from, to, colour], step) => {
    const high = to - from;
    if (detail === 2) {
      facing.add('matte', rounded([half * 2, high, half * 1.6], 0.08, detail), {
        at: [0, from + high / 2, 0],
        colour,
      });
      return;
    }
    facing.add('matte', rounded([half * 2 - 0.3, high, half * 1.6 - 0.3], 0.04, 2), {
      at: [0, from + high / 2 - 0.02, 0],
      colour: SHADOW,
    });
    // Rows of great blocks round the edge.
    for (const [along, out, turn] of [
      [half, half * 0.8, 0],
      [half * 0.8, half, Math.PI / 2],
    ] as const) {
      const blocks = Math.round(along * 1.5);
      for (const face of [-1, 1]) {
        for (let index = 0; index < blocks; index++) {
          const share = (along * 2) / blocks;
          const shift = -along + (index + 0.5) * share;
          const tall = Math.min(high, 0.7);
          facing.add('matte', rounded([share - 0.04, tall, 0.7], 0.05, detail), {
            at: turn
              ? [face * (out - 0.35), to - tall / 2 - rough(index, step) * 0.03, shift]
              : [shift, to - tall / 2 - rough(index, step + 4) * 0.03, face * (out - 0.35)],
            turn: [0, turn, 0],
            colour,
            vary: 0.08,
          });
        }
      }
    }
  });
  // A bronze sun with jade in it.
  const [y, z] = [6.55, -0.75];
  const round = pick(detail, 56, 28, 14);
  facing.add('metal', new CylinderGeometry(1.75, 1.75, 0.2, round), {
    at: [0, y, z],
    turn: [Math.PI / 2, 0, 0],
    colour: BRONZE,
  });
  for (const face of [-1, 1]) {
    facing.add('glow', new TorusGeometry(1.36, 0.07, pick(detail, 8, 5, 3), round), {
      at: [0, y, z + face * 0.12],
      colour: JADE,
    });
    facing.add('metal', new TorusGeometry(1.75, 0.12, pick(detail, 9, 6, 4), round), {
      at: [0, y, z + face * 0.06],
      colour: '#d09a4c',
    });
  }
  const rays = pick(detail, 20, 20, 10);
  for (let ray = 0; ray < rays; ray++) {
    const angle = (ray / rays) * Math.PI * 2;
    const long = ray % 2 ? 0.75 : 1.15;
    facing.add('metal', new CylinderGeometry(0.02, 0.19, long, 4), {
      at: [Math.sin(angle) * (1.8 + long / 2), y + Math.cos(angle) * (1.8 + long / 2), z],
      turn: [0, 0, -angle],
      colour: ray % 2 ? BRONZE : '#d09a4c',
    });
  }
  facing.add('matte', rounded([1.1, 5.0, 0.5], 0.08, detail), {
    at: [0, 3.6, -0.95],
    colour: SHADOW,
  });
  facing.join(guardian({ body: STONE, dark: SHADOW, trim: PALE, eyes: '#5fffd4' }, detail), {
    at: [0, 1.45, 0.1],
    size: 1.52,
  });
  for (const side of [-1, 1]) {
    fireBowl(facing, [side * 3.55, 0.92, 2.1], 1.7, 1.35, SHADOW, detail);
    fireBowl(facing, [side * 3.55, 0.92, -2.1], 1.7, 1.35, SHADOW, detail);
    // A pair of stone snakes, coiled at his feet.
    for (let coil = 0; coil < 3; coil++) {
      facing.add(
        'matte',
        new TorusGeometry(
          0.62 - coil * 0.13,
          0.17,
          pick(detail, 10, 7, 4),
          pick(detail, 26, 14, 8),
        ),
        {
          at: [side * 2.3, 1.62 + coil * 0.26, 1.3],
          turn: [Math.PI / 2, 0, 0],
          colour: coil % 2 ? '#4f8a78' : '#3f7566',
        },
      );
    }
    facing.add('matte', new SphereGeometry(0.34, pick(detail, 18, 10, 6), pick(detail, 12, 7, 4)), {
      at: [side * 2.3, 2.55, 1.6],
      size: [0.8, 0.62, 1.35],
      colour: '#4f8a78',
    });
    facing.add('matte', new CylinderGeometry(0.15, 0.2, 0.6, pick(detail, 12, 8, 5)), {
      at: [side * 2.3, 2.3, 1.34],
      turn: [0.25, 0, 0],
      colour: '#4f8a78',
    });
    for (const eye of [-1, 1])
      facing.add('glow', new SphereGeometry(0.065, 8, 6), {
        at: [side * 2.3 + eye * 0.19, 2.65, 1.85],
        colour: '#ffbe5c',
      });
  }
  for (let index = 0; index < pick(detail, 16, 10, 0); index++) {
    facing.add('leaf', clump([0.4, 0.22, 0.32], 9, 6, 0.3), {
      at: [(rough(index, 1) - 0.5) * 8.4, 0.42, (index % 2 ? 1 : -1) * 3.55],
      colour: index % 3 ? '#56753a' : '#6d8f48',
    });
  }
  const part = new Part();
  part.join(facing, { turn: [0, Math.PI / 2, 0] });
  return part;
}

export default {
  build: (detail) => ({ static: crown(detail) }),
  shading: 0.6,
} satisfies ModelSource;
