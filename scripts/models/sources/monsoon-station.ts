import { CylinderGeometry } from 'three';
import { elephantHead, nameboard } from '../kit/boats.ts';
import { EAVES, LEFT, LENGTH, POST_X, RIGHT, TOP, bays, block, platform } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { bar, sheet, tube } from '../kit/fairground.ts';
import { LEAF, fern, frond, hibiscus } from '../kit/jungle.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob } from '../kit/round.ts';
import { vine } from '../kit/scenery.ts';
import { mossy } from '../kit/wild.ts';

/** A ruin with a new roof of giant leaves. Rain runs off it through stone spouts. */
const [STONE, PALE, MOSS, GOLD, JADE, RED] = [
  '#928f78',
  '#b1ac92',
  '#5c7f3c',
  '#d9a63a',
  '#3f9f83',
  '#a8473a',
];
const [RIDGE_X, RIDGE_Y] = [1.6, EAVES + 2.0];

/** A square pillar of old stone, with a carved face round its middle. */
function pillar(part: Part, x: number, z: number, detail: Detail): void {
  const paint = detail === 2 ? STONE : mossy(STONE, MOSS, 0.35);
  part.box('matte', [0.5, 0.5, 0.5], { at: [x, 0.25, z], colour: paint }, 0.25);
  part.box('matte', [0.34, EAVES - 0.5, 0.34], { at: [x, EAVES / 2, z], colour: paint }, 0.3);
  for (const [y, wide, colour] of [
    [EAVES - 0.12, 0.62, PALE],
    [EAVES - 0.36, 0.48, PALE],
    [2.75, 0.44, RED],
    [2.55, 0.44, GOLD],
    [2.35, 0.44, JADE],
  ] as const) {
    if (detail === 2 && y < 3) continue;
    part.box('matte', [wide, y > 3 ? 0.24 : 0.14, wide], { at: [x, y, z], colour }, 1);
  }
}

/** Leaves as long as a person hang from the ridge, in two layers on each side. */
function leaves(part: Part, detail: Detail): void {
  const slope = (side: number, z: number, lift: number): readonly Point[] => {
    const reach = side < 0 ? LEFT - 0.45 - RIDGE_X : RIGHT + 0.55 - RIDGE_X;
    return [
      [RIDGE_X, RIDGE_Y + lift, z],
      [RIDGE_X + reach, EAVES + 0.35 + lift, z],
    ];
  };
  for (const side of [-1, 1]) {
    const line = slope(side, 0, -0.1);
    const [top, low] = line as [Point, Point];
    // Boards under the leaves keep the rain out.
    part.add(
      'wood',
      sheet(
        pick(detail, 10, 5, 1),
        pick(detail, 18, 9, 1),
        (u, v) => [
          top[0] + (low[0] - top[0]) * u,
          top[1] + (low[1] - top[1]) * u + 0.32 * Math.sin(u * Math.PI),
          0.1 - v * (LENGTH + 0.2),
        ],
        side < 0,
      ),
      { colour: LEAF.dark },
    );
    const count = pick(detail, 21, 14, 7);
    for (const layer of [0, 1]) {
      for (let index = 0; index < count; index++) {
        const share = (index + (layer ? 0.5 : 0.1)) / count;
        const long = Math.abs(low[0] - top[0]);
        frond(
          part,
          {
            at: [
              RIDGE_X + side * (layer ? 0.02 : long * 0.36),
              RIDGE_Y + (layer ? 0.1 : -0.35),
              -share * LENGTH,
            ],
            turn: (side * Math.PI) / 2 + 0.1 * Math.sin(index * 2.3),
            length: layer ? long * 0.72 : long * 0.82,
            width: (LENGTH / count) * 1.55,
            rise: layer ? 0.22 : 0.18,
            droop: layer ? 1.35 : 1.25,
            colour: [LEAF.mid, LEAF.light, '#57a04a'][(index + layer) % 3] as string,
          },
          detail,
        );
      }
    }
  }
  bar(
    part,
    'wood',
    [RIDGE_X, RIDGE_Y + 0.16, 0.45],
    [RIDGE_X, RIDGE_Y + 0.16, -LENGTH - 0.45],
    0.14,
    '#8a6239',
    detail,
  );
  if (detail === 2) return;
  for (let index = 0; index < 13; index++) {
    part.add('cloth', new CylinderGeometry(0.165, 0.165, 0.22, 12), {
      at: [RIDGE_X, RIDGE_Y + 0.16, -index * 1.5],
      turn: [Math.PI / 2, 0, 0],
      colour: '#e2cda0',
    });
  }
}

/** A stone spout on the water's side, with rain pouring out of it. */
function spout(part: Part, z: number, detail: Detail): void {
  const x = LEFT - 0.02;
  block(part, 'matte', [0.5, 0.26, 0.4], [x, EAVES + 0.1, z], PALE, detail);
  part.add(
    'water',
    tube(
      [
        [x - 0.16, EAVES + 0.12, z],
        [x - 0.26, EAVES - 0.16, z],
        [x - 0.29, 2.4, z],
        [x - 0.3, 0.3, z],
      ],
      0.075,
      detail,
    ),
    { colour: '#6fb9c2' },
  );
  part.add('matte', new CylinderGeometry(0.27, 0.23, 0.34, pick(detail, 18, 10, 6)), {
    at: [x - 0.3, 0.17, z],
    colour: STONE,
  });
  part.add('water', new CylinderGeometry(0.22, 0.22, 0.04, pick(detail, 18, 10, 6)), {
    at: [x - 0.3, 0.345, z],
    colour: '#4fa6b0',
  });
  for (let lump = 0; lump < pick(detail, 7, 4, 0); lump++) {
    part.add('matte', blob(detail, 9), {
      at: [x - 0.3 + Math.sin(lump * 2.4) * 0.12, 0.39, z + Math.cos(lump * 2.4) * 0.12],
      size: [0.1, 0.07, 0.1],
      colour: '#eef8f6',
    });
  }
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#7f7b63',
      floor: 'slabs',
      deck: '#a9a58b',
      skirt: STONE,
      skirtMaterial: 'matte',
      line: GOLD,
      step: PALE,
      desk: JADE,
    },
    detail,
  );
  const places = bays(6);
  for (const z of places) {
    for (const x of POST_X) pillar(part, x, z, detail);
    bar(
      part,
      'wood',
      [LEFT - 0.3, EAVES + 0.12, z],
      [RIGHT + 0.3, EAVES + 0.12, z],
      0.11,
      '#8a6239',
      detail,
    );
    bar(part, 'wood', [RIDGE_X, EAVES + 0.12, z], [RIDGE_X, RIDGE_Y, z], 0.09, '#8a6239', detail);
  }
  for (const x of POST_X) {
    bar(
      part,
      'wood',
      [x, EAVES + 0.12, 0.2],
      [x, EAVES + 0.12, -LENGTH - 0.2],
      0.13,
      '#8a6239',
      detail,
    );
  }
  leaves(part, detail);
  for (const z of [-3.2, -9, -14.8]) spout(part, z, detail);
  // A stone elephant looks out from each end of the ridge.
  for (const [z, turn] of [
    [0.55, 0],
    [-LENGTH - 0.55, Math.PI],
  ] as const) {
    elephantHead(
      part,
      { hide: '#a3a08c', ear: '#8f8b76', tusk: '#f1e2c0', gold: GOLD, jewel: '#5affc8' },
      {
        cell: pick(detail, 0.085, 0.16, 0.32),
        material: 'matte',
        placing: { at: [RIDGE_X, RIDGE_Y - 0.25, z], turn: [0.1, turn, 0], size: 1.25 },
      },
      detail,
    );
  }
  nameboard(
    part,
    {
      text: 'MONSOON',
      high: 0.55,
      board: '#6d6a52',
      edge: GOLD,
      letters: GOLD,
      boardMaterial: 'matte',
    },
    [RIGHT + 0.72, EAVES + 0.3, -LENGTH / 2],
    Math.PI / 2,
    detail,
  );
  // The wall beside the water has fallen down in places, and flowers grow where it was.
  for (let index = 0; index < 12; index++) {
    const z = -0.9 - index * 1.47;
    const high = 0.5 + 0.28 * Math.sin(index * 2.1) ** 2;
    block(
      part,
      'matte',
      [0.3, high, 1.42],
      [LEFT, high / 2 + 0.05, z],
      index % 3 ? STONE : PALE,
      detail,
    );
    if (detail < 2 && index % 2) {
      hibiscus(
        part,
        [LEFT - 0.1, high + 0.08, z],
        [0, index, 0.4],
        0.2,
        ['#ff5d6c', '#ffb52e', '#f7f1ff'][index % 3] as string,
        detail,
      );
    }
  }
  for (const z of [-1.3, -7.3, -10.9, -16.7]) {
    block(part, 'matte', [0.5, 0.36, 0.9], [3.95, TOP + 0.18, z], PALE, detail);
    fern(part, [3.95, TOP + 0.34, z], 0.55, detail, LEAF.mid);
    hibiscus(part, [3.8, TOP + 0.5, z + 0.2], [0.3, 0, 0.4], 0.17, '#ff5d6c', detail);
  }
  if (detail === 2) return part;
  for (let index = 0; index < 6; index++) {
    // Lamps in woven cages.
    const z = -1.6 - index * 2.96;
    bar(part, 'cloth', [2.6, EAVES - 0.15, z], [2.6, EAVES + 1.1, z], 0.015, '#e2cda0', detail);
    part.add('bulb', blob(detail, 14), {
      at: [2.6, EAVES - 0.4, z],
      size: [0.17, 0.24, 0.17],
      colour: '#ffcf85',
    });
    for (let rib = 0; rib < 6; rib++) {
      const angle = (rib / 6) * Math.PI * 2;
      const at = (y: number, reach: number): Point => [
        2.6 + Math.sin(angle) * reach,
        EAVES - 0.4 + y,
        z + Math.cos(angle) * reach,
      ];
      part.add(
        'wood',
        tube([at(0.28, 0.04), at(0.1, 0.22), at(-0.12, 0.22), at(-0.28, 0.04)], 0.014, detail),
        {
          colour: '#c39a5a',
        },
      );
    }
    vine(part, [RIGHT + 0.5, EAVES + 0.45, z + 0.7], 0.9 + (index % 3) * 0.25, detail);
    vine(part, [LEFT - 0.4, EAVES + 0.45, z - 0.8], 1 + (index % 2) * 0.4, detail);
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.55,
} satisfies ModelSource;
