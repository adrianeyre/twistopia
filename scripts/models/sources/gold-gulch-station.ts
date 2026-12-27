import { SphereGeometry } from 'three';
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
  lamps,
  platform,
  roof,
} from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import { PAINT, bar, barrel, beam, bulb, lathe, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';

const [TIMBER, GREEN, CREAM, RUST, GOLD] = ['#94673f', '#3f6f63', '#ecdcb4', '#a4552f', '#e8b53a'];
/** A lean-to roof on each side of a low ridge, behind the tall fronts. */
const LINE: readonly Flat[] = [
  [LEFT - 0.35, EAVES],
  [MIDDLE, EAVES + 0.62],
  [RIGHT + 0.35, EAVES],
];

/** The tall front of a shop in a mining town, taller than the roof behind it. */
function front(part: Part, z: number, facing: number, detail: Detail): void {
  const shape = polygon([
    [LEFT - 0.3, EAVES - 0.1],
    [RIGHT + 0.3, EAVES - 0.1],
    [RIGHT + 0.3, EAVES + 0.72],
    [RIGHT - 0.7, EAVES + 0.72],
    [RIGHT - 0.7, EAVES + 1.05],
    [MIDDLE + 0.8, EAVES + 1.05],
    [MIDDLE, EAVES + 1.36],
    [MIDDLE - 0.8, EAVES + 1.05],
    [LEFT + 0.7, EAVES + 1.05],
    [LEFT + 0.7, EAVES + 0.72],
    [LEFT - 0.3, EAVES + 0.72],
  ]);
  part.add('wood', cutout(shape, 0.12, detail), { at: [0, 0, z - 0.06], colour: GREEN });
  const out = z + facing * 0.09;
  for (const [from, to, y] of [
    [LEFT - 0.38, LEFT + 0.75, EAVES + 0.75],
    [RIGHT - 0.75, RIGHT + 0.38, EAVES + 0.75],
    [LEFT + 0.62, MIDDLE - 0.72, EAVES + 1.08],
    [MIDDLE + 0.72, RIGHT - 0.62, EAVES + 1.08],
    [LEFT - 0.38, RIGHT + 0.38, EAVES - 0.08],
  ] as const) {
    block(part, 'wood', [to - from, 0.11, 0.24], [(from + to) / 2, y, z], CREAM, detail);
  }
  if (detail === 2) return;
  for (let bracket = 0; bracket < 13; bracket++) {
    const x = LEFT + 0.1 + bracket * ((RIGHT - LEFT - 0.2) / 12);
    const y = Math.abs(x - MIDDLE) > 2.2 ? EAVES + 0.66 : EAVES + 0.98;
    block(part, 'wood', [0.07, 0.14, 0.12], [x, y, out], CREAM, detail);
  }
  // Crossed picks over a heap of nuggets, on a round board.
  part.add(
    'wood',
    lathe(
      [
        [0, 0],
        [0.5, 0],
        [0.52, 0.03],
        [0.5, 0.06],
        [0, 0.06],
      ],
      32,
    ),
    {
      at: [MIDDLE, EAVES + 0.55, out],
      turn: [Math.PI / 2, 0, 0],
      colour: CREAM,
    },
  );
  for (const lean of [-0.8, 0.8]) {
    const picks = new Part();
    bar(picks, 'wood', [0, -0.4, 0], [0, 0.32, 0], 0.03, TIMBER, detail);
    picks.add(
      'metal',
      cutout(
        polygon([
          [-0.3, -0.1],
          [-0.16, 0.04],
          [0, 0.08],
          [0.16, 0.04],
          [0.3, -0.1],
          [0.15, -0.02],
          [0, 0],
          [-0.15, -0.02],
        ]),
        0.05,
        detail,
      ),
      {
        at: [0, 0.28, -0.025],
        colour: '#747d84',
      },
    );
    part.join(picks, { at: [MIDDLE, EAVES + 0.58, out + facing * 0.09], turn: [0, 0, lean] });
  }
  for (let nugget = 0; nugget < 7; nugget++) {
    part.add('gold', clump([0.08, 0.06, 0.07], 8, 5, 0.25), {
      at: [
        MIDDLE - 0.2 + (nugget % 4) * 0.13,
        EAVES + 0.22 + (nugget > 3 ? 0.08 : 0),
        out + facing * 0.09,
      ],
      colour: GOLD,
    });
  }
  for (const side of [-1, 1]) {
    for (let light = 0; light < 7; light++) {
      bulb(
        part,
        [MIDDLE + side * (0.95 + light * 0.3), EAVES + 0.12, out + facing * 0.04],
        0.045,
        detail,
      );
    }
    // Lucky horseshoes.
    const shoe: Point[] = Array.from({ length: 11 }, (_, index) => {
      const angle = 0.5 + (index / 10) * (Math.PI * 2 - 1) + Math.PI / 2;
      return [
        MIDDLE + side * 1.55 + Math.cos(angle) * 0.17,
        EAVES + 0.5 + Math.sin(angle) * 0.2,
        out,
      ];
    });
    shoe
      .slice(1)
      .forEach((to, index) =>
        bar(part, 'metal', shoe[index] as Point, to, 0.03, '#5d646b', detail),
      );
  }
}

/** A water tower for the engine, on four legs beside the ridge. */
function tank(part: Part, [x, y, z]: Point, detail: Detail): void {
  const staves = pick(detail, 22, 14, 8);
  for (let stave = 0; stave < staves; stave++) {
    const angle = (stave / staves) * Math.PI * 2;
    part.box('wood', [(1.5 * Math.PI) / staves, 0.85, 0.06], {
      at: [x + Math.sin(angle) * 0.72, y + 0.75, z + Math.cos(angle) * 0.72],
      turn: [0, angle, 0],
      colour: TIMBER,
      vary: 0.16,
    });
  }
  for (const band of [0.45, 1.05]) {
    part.add(
      'metal',
      lathe(
        [
          [0.72, 0],
          [0.77, 0],
          [0.77, 0.05],
          [0.72, 0.05],
        ],
        staves,
      ),
      { at: [x, y + band, z], colour: PAINT.iron },
    );
  }
  part.add(
    'wood',
    lathe(
      [
        [0, 0.42],
        [0.86, 0.02],
        [0.86, 0],
        [0, 0],
      ],
      staves,
    ),
    { at: [x, y + 1.17, z], colour: RUST },
  );
  for (const dx of [-0.45, 0.45]) {
    for (const dz of [-0.45, 0.45])
      beam(part, [x + dx, y - 0.4, z + dz], [x + dx, y + 0.35, z + dz], 0.1, TIMBER);
  }
  if (detail < 2)
    bar(part, 'metal', [x + 0.7, y + 0.6, z], [x + 1.15, y + 0.3, z], 0.05, PAINT.iron, detail);
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#c39a68',
      floor: 'boards',
      deck: '#a9804f',
      skirt: TIMBER,
      line: GOLD,
      step: '#8d6238',
      desk: GREEN,
    },
    detail,
  );
  for (const z of bays(6)) {
    for (const x of POST_X) {
      const inward = x === LEFT ? 1 : -1;
      beam(part, [x, 0.1, z], [x, EAVES, z], 0.17, TIMBER, 0.04);
      if (detail === 2) continue;
      beam(part, [x, EAVES - 0.6, z], [x + inward * 0.6, EAVES + 0.02, z], 0.1, TIMBER, 0.03);
      // Turned brackets along the eaves.
      for (const way of [-1, 1]) {
        if (Math.abs(z + way * 0.6 + LENGTH / 2) > LENGTH / 2) continue;
        beam(part, [x, EAVES - 0.55, z], [x, EAVES - 0.04, z + way * 0.55], 0.08, CREAM, 0.02);
      }
    }
    beam(part, [LEFT - 0.2, EAVES - 0.03, z], [RIGHT + 0.2, EAVES - 0.03, z], 0.14, TIMBER);
  }
  roof(
    part,
    {
      line: LINE,
      material: 'metal',
      colour: RUST,
      stripes: [RUST, '#b8683c', '#8f4a2b'],
      tile: 0.3,
      rows: 0.3,
    },
    detail,
  );
  front(part, 0.02, 1, detail);
  front(part, -LENGTH - 0.02, -1, detail);
  tank(part, [MIDDLE, EAVES + 0.62, -LENGTH / 2], detail);
  lamps(part, EAVES - 0.62, detail);
  // A low fence of rough boards behind the train.
  for (let index = 0; index < pick(detail, 48, 24, 6); index++) {
    const count = pick(detail, 48, 24, 6);
    part.box('wood', [0.05, 0.85 + ((index * 7) % 5) * 0.05, (LENGTH / count) * 0.88], {
      at: [LEFT, 0.6, -((index + 0.5) * LENGTH) / count],
      colour: TIMBER,
      vary: 0.2,
    });
  }
  if (detail < 2) {
    barrel(part, [3.9, TOP, -0.9], 0.9, detail);
    barrel(part, [3.9, TOP, -16.9], 0.9, detail);
    // A wheelbarrow of gold, and pans to look for more.
    const barrow = new Part();
    barrow.add('wood', rounded([0.5, 0.26, 0.7], 0.04, detail), {
      at: [0, 0.38, 0],
      colour: TIMBER,
    });
    barrow.add(
      'metal',
      lathe(
        [
          [0, 0],
          [0.18, 0],
          [0.18, 0.06],
          [0, 0.06],
        ],
        20,
      ),
      { at: [0.03, 0.18, 0.46], turn: [0, 0, Math.PI / 2], colour: PAINT.iron },
    );
    for (const side of [-0.2, 0.2]) {
      bar(barrow, 'wood', [side, 0.3, 0.3], [side, 0.42, -0.85], 0.025, TIMBER, detail);
      bar(barrow, 'wood', [side, 0.3, -0.25], [side, 0, -0.35], 0.025, TIMBER, detail);
    }
    for (let nugget = 0; nugget < 14; nugget++) {
      barrow.add('gold', clump([0.1, 0.08, 0.09], 8, 5, 0.25), {
        at: [
          -0.16 + (nugget % 4) * 0.11,
          0.54 + (nugget % 3) * 0.03,
          -0.24 + Math.floor(nugget / 4) * 0.15,
        ],
        colour: GOLD,
      });
    }
    part.join(barrow, { at: [3.75, TOP, -7.2] });
    for (const z of [-10.9, -11.3]) {
      part.add(
        'metal',
        lathe(
          [
            [0, 0],
            [0.16, 0],
            [0.25, 0.1],
            [0.24, 0.11],
            [0.15, 0.02],
            [0, 0.02],
          ],
          22,
        ),
        { at: [4.24, TOP + 0.55, z], turn: [0, 0, 1.2], colour: '#7f878c' },
      );
    }
    // A bell to ring as the train leaves.
    part.add(
      'gold',
      lathe(
        [
          [0, 0.3],
          [0.07, 0.28],
          [0.1, 0.14],
          [0.17, 0.02],
          [0.15, 0],
          [0, 0.1],
        ],
        22,
      ),
      { at: [1.35, EAVES - 0.5, -0.8], colour: PAINT.brass },
    );
    part.add('metal', new SphereGeometry(0.035, 10, 7), {
      at: [1.35, EAVES - 0.5, -0.8],
      colour: PAINT.iron,
    });
    bar(
      part,
      'metal',
      [1.35, EAVES - 0.2, -0.8],
      [1.35, EAVES + 0.3, -0.8],
      0.02,
      PAINT.iron,
      detail,
    );
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.6,
} satisfies ModelSource;
