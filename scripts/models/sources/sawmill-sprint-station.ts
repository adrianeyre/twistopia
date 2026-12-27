import { cutout } from '../kit/buildings.ts';
import { EAVES, LEFT, LENGTH, MIDDLE, RIGHT, TOP, block, lamps, platform } from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { ENDS, backWall, drum, saw, shelter } from '../kit/coasters.ts';
import { PAINT, bar } from '../kit/fairground.ts';
import { lettering } from '../kit/letters.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';
import { log } from '../kit/rustic.ts';

const [BOARD, PALE, POST, RED, STEEL] = ['#d49a58', '#edc78e', '#a56c3c', '#b9352b', '#c3cad0'];
/** One long slope over the train, and a short one over the platform, as on a working shed. */
const LINE: readonly Flat[] = [
  [LEFT - 0.35, EAVES + 0.02],
  [RIGHT - 1.6, EAVES + 1.5],
  [RIGHT + 0.4, EAVES + 0.35],
];

/** A log on a stand, half cut into boards. */
function sawhorse(part: Part, [x, y, z]: Point, detail: Detail): void {
  for (const end of [-0.55, 0.55]) {
    for (const side of [-1, 1]) {
      bar(
        part,
        'wood',
        [x - side * 0.1, y + 0.62, z + end],
        [x + side * 0.24, y, z + end],
        0.04,
        POST,
        detail,
      );
    }
  }
  log(part, [x, y + 0.72, z], 1.6, 0.17, Math.PI / 2, detail);
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#c9ab78',
      floor: 'boards',
      deck: '#e0b071',
      skirt: '#a8703d',
      line: RED,
      step: '#b98048',
      desk: RED,
    },
    detail,
  );
  shelter(
    part,
    {
      line: LINE,
      roof: { material: 'wood', colour: BOARD, tile: 0.42, rows: 1.7, vary: 0.2 },
      post: { material: 'wood', colour: POST, thick: 0.26, round: true },
      gable: { material: 'wood', colour: BOARD },
      trim: PALE,
    },
    detail,
  );
  backWall(
    part,
    { material: 'wood', colours: [PALE, BOARD, '#c58a4a'], boards: 60, cap: POST },
    detail,
  );
  for (const [z, facing] of ENDS) {
    // The blade that the sawmill is known for, turned out over each end.
    const blade = new Part();
    blade.add('metal', cutout(saw(1.02, pick(detail, 30, 20, 10)), 0.06, detail), {
      colour: STEEL,
    });
    drum(blade, 'gloss', [0, 0, 0.07], 0.42, 0.06, RED, detail);
    drum(blade, 'metal', [0, 0, 0.12], 0.12, 0.08, '#4c5259', detail);
    if (detail < 2) {
      for (let hole = 0; hole < 5; hole++) {
        const angle = (hole / 5) * Math.PI * 2;
        const at: Point = [Math.cos(angle) * 0.66, Math.sin(angle) * 0.66, 0.045];
        drum(blade, 'metal', at, 0.09, 0.05, '#59616a', detail);
      }
    }
    part.join(blade, {
      at: [RIGHT - 1.6, EAVES + 0.98, z + facing * 0.1],
      turn: [0, facing > 0 ? 0 : Math.PI, 0],
    });
    if (detail === 2) continue;
    part.join(lettering('SAWMILL', { high: 0.36, colour: RED, material: 'gloss' }, detail), {
      at: [MIDDLE - 0.75 * facing, EAVES + 0.16, z + facing * 0.1],
      turn: [0, facing > 0 ? 0 : Math.PI, 0],
      size: facing > 0 ? 1 : 0.9,
    });
  }
  lamps(part, EAVES - 0.45, detail);
  if (detail === 2) return part;
  // Logs wait at one end, planks at the other, and sawdust is everywhere.
  for (const [y, z] of [
    [0.2, -0.75],
    [0.2, -1.17],
    [0.2, -1.59],
    [0.55, -0.96],
    [0.55, -1.38],
    [0.9, -1.17],
  ] as const) {
    log(part, [3.82, TOP + y, z], 0.95, 0.2, 0, detail);
  }
  for (let layer = 0; layer < 6; layer++) {
    for (let plank = 0; plank < 3; plank++) {
      block(
        part,
        'wood',
        [0.27, 0.09, 2.1],
        [3.5 + plank * 0.3, TOP + 0.05 + layer * 0.11, -16.4 + (layer % 2) * 0.08],
        layer % 2 ? PALE : '#dcae6c',
        detail,
      );
    }
  }
  sawhorse(part, [3.85, TOP, -7.0], detail);
  sawhorse(part, [3.85, TOP, -11.1], detail);
  for (const [z, size] of [
    [-7.9, 0.34],
    [-10.2, 0.28],
    [-2.6, 0.3],
  ] as const) {
    part.add('matte', clump([size, size * 0.5, size], 14, 8, 0.12), {
      at: [3.95, TOP, z],
      colour: '#f0d49a',
    });
  }
  // Axes and a cross-cut saw hang on the wall behind the train.
  for (let tool = 0; tool < 5; tool++) {
    const z = -2.4 - tool * 3.2;
    bar(part, 'wood', [LEFT + 0.08, 0.35, z], [LEFT + 0.08, 1.05, z + 0.16], 0.028, POST, detail);
    block(part, 'metal', [0.05, 0.16, 0.26], [LEFT + 0.09, 1.0, z + 0.24], STEEL, detail);
    block(part, 'gloss', [0.055, 0.14, 0.1], [LEFT + 0.09, 1.0, z + 0.13], RED, detail);
  }
  bar(
    part,
    'metal',
    [RIGHT - 1.6, EAVES + 1.56, 0.2],
    [RIGHT - 1.6, EAVES + 1.56, -LENGTH - 0.2],
    0.06,
    PAINT.iron,
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.6,
} satisfies ModelSource;
