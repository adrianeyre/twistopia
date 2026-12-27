import { ConeGeometry, SphereGeometry } from 'three';
import {
  EAVES,
  LEFT,
  LENGTH,
  MIDDLE,
  POST_X,
  RIGHT,
  TOP,
  bays,
  block,
  gable,
  lamps,
  platform,
  roof,
  trimEnd,
} from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import { PAINT, bar, beam, rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';

const [LOG, SNOW, BLUE, RED] = ['#8a5a38', '#f3f8fb', '#1d7fb4', '#c43d32'];
const LINE: readonly Flat[] = [
  [LEFT - 0.35, EAVES - 0.15],
  [MIDDLE, EAVES + 1.4],
  [RIGHT + 0.3, EAVES - 0.15],
];

/** A pair of skis and poles, leaning on the fence. */
function skis(part: Part, [x, y, z]: Point, colour: string, detail: Detail): void {
  for (const shift of [-0.07, 0.07]) {
    part.add(
      'gloss',
      tube(
        [
          [x, y, z + shift],
          [x + 0.26, y + 1.1, z + shift],
          [x + 0.34, y + 1.5, z + shift],
          [x + 0.3, y + 1.62, z + shift],
        ],
        0.035,
        detail,
      ),
      {
        size: [1, 1, 1],
        colour,
      },
    );
    bar(
      part,
      'metal',
      [x, y, z + shift * 3.4],
      [x + 0.3, y + 1.15, z + shift * 2],
      0.012,
      PAINT.iron,
      detail,
    );
  }
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#dfe8ee',
      floor: 'boards',
      deck: '#b3825a',
      skirt: LOG,
      line: BLUE,
      step: '#96683d',
      desk: BLUE,
    },
    detail,
  );
  for (const z of bays(6)) {
    for (const x of POST_X) {
      const inward = x === LEFT ? 1 : -1;
      bar(part, 'wood', [x, 0.1, z], [x, EAVES, z], 0.12, LOG, detail);
      if (detail === 2) continue;
      bar(
        part,
        'wood',
        [x, EAVES - 0.8, z],
        [x + inward * 0.85, EAVES + 0.2, z],
        0.07,
        LOG,
        detail,
      );
      part.add(
        'matte',
        clump([0.3, 0.14, 0.3], pick(detail, 14, 8, 5), pick(detail, 8, 5, 3), 0.12),
        { at: [x, 0.1, z], colour: SNOW },
      );
    }
    beam(part, [LEFT, EAVES - 0.1, z], [RIGHT, EAVES - 0.1, z], 0.16, LOG);
  }
  roof(
    part,
    { line: LINE, material: 'wood', colour: '#74452b', tile: 0.45, rows: 2.6, vary: 0.2 },
    detail,
  );
  // Deep snow lies on the roof, and hangs over its edges in soft lumps.
  const lumps = pick(detail, 26, 13, 5);
  for (const side of [-1, 1]) {
    const reach = MIDDLE - LEFT;
    const slope = Math.atan2(1.55, reach + 0.35);
    part.add('matte', rounded([3.0, 0.16, LENGTH + 0.1], 0.07, detail), {
      at: [MIDDLE + side * 1.46, EAVES + 0.78, -LENGTH / 2],
      turn: [0, 0, -side * slope],
      colour: SNOW,
    });
    for (let index = 0; index < lumps; index++) {
      const z = -((index + 0.5) * LENGTH) / lumps;
      const wave = Math.sin(index * 2.3) * 0.12;
      part.add(
        'matte',
        clump(
          [0.4, 0.13, (LENGTH / lumps) * 0.72],
          pick(detail, 12, 8, 5),
          pick(detail, 7, 5, 3),
          0.1,
        ),
        {
          at: [MIDDLE + side * (2.72 + wave), EAVES + 0.12 - wave * 0.5, z],
          turn: [0, 0, -side * slope],
          colour: SNOW,
        },
      );
      if (detail === 2 || side > 0) continue;
      // Icicles, on the side away from the platform.
      for (const shift of [-0.2, 0.06, 0.24]) {
        const tall = 0.16 + ((index * 5 + shift * 40) % 4) * 0.04;
        part.add('glass', new ConeGeometry(0.03, tall, 6), {
          at: [LEFT - 0.36, EAVES - 0.2 - tall / 2, z + shift],
          turn: [Math.PI, 0, 0],
          colour: '#d5f0fb',
        });
      }
    }
  }
  part.add('matte', rounded([0.7, 0.2, LENGTH + 0.2], 0.09, detail), {
    at: [MIDDLE, EAVES + 1.46, -LENGTH / 2],
    colour: SNOW,
  });
  for (const [z, facing] of [
    [0, 1],
    [-LENGTH, -1],
  ] as const) {
    gable(part, LINE, z, 'wood', LOG, detail);
    trimEnd(part, LINE, z + facing * 0.1, SNOW, {}, detail);
    const out = z + facing * 0.07;
    if (detail === 2) continue;
    // Planks, a window with a heart cut in each shutter, and a flower box.
    for (let plank = 0; plank < 9; plank++) {
      const x = MIDDLE - 2.0 + plank * 0.5;
      const tall = 1.2 - Math.abs(x - MIDDLE) * 0.5;
      block(
        part,
        'wood',
        [0.04, Math.max(0.1, tall), 0.03],
        [x, EAVES - 0.1 + tall / 2, out],
        '#6f4527',
        detail,
      );
    }
    part.add('glow', rounded([0.7, 0.6, 0.04], 0.02, detail), {
      at: [MIDDLE, EAVES + 0.48, out],
      colour: '#ffd58a',
    });
    for (const side of [-1, 1]) {
      part.add('gloss', rounded([0.3, 0.66, 0.05], 0.02, detail), {
        at: [MIDDLE + side * 0.55, EAVES + 0.48, out + facing * 0.02],
        colour: BLUE,
      });
      part.add('gloss', new SphereGeometry(0.055, 10, 7), {
        at: [MIDDLE + side * 0.55, EAVES + 0.54, out + facing * 0.05],
        size: [1, 1, 0.3],
        colour: SNOW,
      });
    }
    block(
      part,
      'wood',
      [0.05, 0.6, 0.04],
      [MIDDLE, EAVES + 0.48, out + facing * 0.03],
      SNOW,
      detail,
    );
    block(
      part,
      'wood',
      [0.7, 0.05, 0.04],
      [MIDDLE, EAVES + 0.48, out + facing * 0.03],
      SNOW,
      detail,
    );
    for (let flower = 0; flower < 9; flower++) {
      part.add('leaf', new SphereGeometry(0.06, 8, 6), {
        at: [
          MIDDLE - 0.36 + flower * 0.09,
          EAVES + 0.16 + (flower % 2) * 0.04,
          out + facing * 0.09,
        ],
        colour: flower % 2 ? RED : '#4d8a46',
      });
    }
    // Crossed skis over the way in.
    for (const lean of [-0.7, 0.7]) {
      part.add('gloss', rounded([0.09, 1.5, 0.03], 0.012, detail), {
        at: [MIDDLE, EAVES + 1.62, z],
        turn: [0, 0, lean],
        colour: lean > 0 ? RED : '#f07a26',
      });
    }
  }
  lamps(part, EAVES - 0.62, detail);
  skis(part, [3.9, TOP, -0.9], RED, detail);
  skis(part, [3.9, TOP, -1.7], BLUE, detail);
  skis(part, [3.9, TOP, -10.9], '#f07a26', detail);
  if (detail < 2) {
    for (const z of [-7.3, -16.7]) {
      // A small fir tree in a barrel of snow.
      part.add('wood', rounded([0.4, 0.34, 0.4], 0.05, detail), {
        at: [3.9, TOP + 0.17, z],
        colour: LOG,
      });
      for (let layer = 0; layer < 4; layer++) {
        part.add('leaf', new ConeGeometry(0.42 - layer * 0.09, 0.5, pick(detail, 14, 9, 5)), {
          at: [3.9, TOP + 0.6 + layer * 0.27, z],
          colour: '#2f6b4c',
        });
        part.add('matte', new ConeGeometry(0.3 - layer * 0.065, 0.22, pick(detail, 12, 8, 5)), {
          at: [3.9, TOP + 0.76 + layer * 0.27, z],
          colour: SNOW,
        });
      }
    }
    // Pennants for a race.
    for (let index = 0; index < 24; index++) {
      part.add(
        'cloth',
        cutout(
          polygon([
            [-0.14, 0],
            [0.14, 0],
            [0, -0.26],
          ]),
          0.01,
          detail,
        ),
        {
          at: [1.35, EAVES - 0.32 + Math.abs((index % 6) / 3 - 1) * 0.12, -0.7 - index * 0.72],
          turn: [0, Math.PI / 2, 0],
          colour: index % 2 ? RED : SNOW,
        },
      );
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.55,
} satisfies ModelSource;
