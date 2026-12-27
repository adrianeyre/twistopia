import { ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import cruise from '../../../src/simulation/content/rides/jungle-cruise-raft.json' with { type: 'json' };
import { cutout, smooth, soft } from '../kit/buildings.ts';
import {
  PAINT,
  archway,
  bar,
  barrel,
  beam,
  bulb,
  fenceRound,
  lantern,
  planks,
  rounded,
  sheet,
  tube,
} from '../kit/fairground.ts';
import { bush, fern, heightOf, land, rock, scatter, tree, tufts } from '../kit/landscape.ts';
import type { Ground } from '../kit/landscape.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { platform, posts } from '../kit/rustic.ts';
import { ball, blend, carve, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import { WATER, foamParts, surface, waterfall, waterway } from '../kit/waterways.ts';

type Point = [number, number, number];

const HALF = [14.85, 13.35] as const;
const [WAY_IN, WAY_OUT] = [-4.5, 4.5];
const DECK = 0.85;
const LEVEL = 0.5;
const STONE = ['#7f8070', '#9ea08a'] as const;
const LEAVES = ['#2f7a3a', '#3f8f42', '#2a6b38', '#57a04a'] as const;
const LAGOON = { x: 8.6, z: -1.75, radius: 1.3, level: LEVEL } as const;

const GROUND: Ground = {
  half: HALF,
  bank: 0.38,
  rough: 0.22,
  margin: 0.3,
  hills: [
    { x: -10.4, z: -1.3, radius: 3.2, height: 3.4 },
    { x: 12.9, z: -7.8, radius: 1.6, height: 0.8 },
    { x: -5.6, z: -7.5, radius: 2.6, height: 0.7 },
  ],
  pools: [LAGOON],
  level: [
    { x: 0, z: 12.2, width: 40, depth: 4.6, y: 0.06 },
    { x: -1.1, z: -1.6, width: 3.2, depth: 4.8, y: 0.85 },
  ],
};

/** Dry leaves laid in layers. `at` is the middle of the ridge. The ridge runs along Z. */
function thatch(
  part: Part,
  [x, y, z]: Point,
  { wide, long, rise }: { wide: number; long: number; rise: number },
  detail: Detail,
): void {
  const layers = pick(detail, 5, 3, 1);
  const cells = pick(detail, Math.round(long * 7), Math.round(long * 3), 2);
  for (const side of [-1, 1]) {
    for (let layer = 0; layer < layers; layer++) {
      const [low, high] = [1 - layer / layers, 1 - (layer + 1.35) / layers];
      part.add(
        'cloth',
        sheet(
          cells,
          1,
          (u, v) => {
            const share = Math.max(0, low + (high - low) * v);
            // Every layer has a ragged lower edge that sticks out over the one below.
            const ragged = v === 0 ? (Math.round(u * cells) % 2) * 0.09 : 0;
            return [
              x + side * wide * (share - ragged * 0.4),
              y - rise * share ** 1.15 - ragged * 0.6 + (1 - v) * 0.07,
              z + (u - 0.5) * long * (1 + 0.04 * share),
            ];
          },
          side < 0,
        ),
        { colour: layer % 2 ? '#c9a55c' : '#b8924b', vary: 0.07 },
      );
    }
  }
  part.add('wood', new CylinderGeometry(0.09, 0.09, long * 1.04, pick(detail, 10, 6, 4)), {
    at: [x, y + 0.03, z],
    turn: [Math.PI / 2, 0, 0],
    colour: '#8a6a35',
  });
}

/** Logs lashed together, with benches and a thatched roof. The top of the water is at 0. */
function raft(kind: number, detail: Detail): Part {
  const part = new Part();
  const { length, width, seats } = cruise.motion.boat;
  const logs = 7;
  for (let index = 0; index < logs; index++) {
    const x = ((index + 0.5) / logs - 0.5) * width;
    const size = length - 0.1 - (index % 2) * 0.2;
    part.add(
      'wood',
      new CylinderGeometry(0.15, 0.15, size, pick(detail, 12, 7, 5), pick(detail, 4, 1, 1)),
      {
        at: [x, -0.02, 0],
        turn: [Math.PI / 2, 0, 0],
        colour: index % 2 ? '#a9774a' : '#96683f',
        vary: 0.08,
      },
    );
    if (detail === 2) continue;
    for (const end of [-1, 1]) {
      part.add('wood', new CylinderGeometry(0.12, 0.12, 0.02, 10), {
        at: [x, -0.02, (end * size) / 2],
        turn: [Math.PI / 2, 0, 0],
        colour: '#dcb27a',
      });
    }
  }
  for (const z of [-1.62, -0.05, 1.62]) {
    part.box('wood', [width, 0.08, 0.16], { at: [0, 0.15, z], colour: '#7a5233' });
    if (detail === 2) continue;
    for (const x of [-0.72, 0, 0.72]) {
      part.add('cloth', new TorusGeometry(0.16, 0.025, 6, 14), {
        at: [x, 0.03, z],
        turn: [0, Math.PI / 2, 0],
        colour: '#d8c08a',
      });
    }
  }
  planks(part, [0, 0.16, 0], [width - 0.12, length - 0.5], '#c89a63', detail, 0.05);
  const rows = [...new Set(seats.map(({ z }) => z))];
  for (const z of rows) {
    part.add('wood', soft([1.66, 0.08, 0.42], 0.03, detail), {
      at: [0, (seats[0]?.y ?? 0) - 0.04, z + 0.04],
      colour: '#b98550',
    });
    part.add('gloss', soft([1.62, 0.34, 0.07], 0.03, detail), {
      at: [0, (seats[0]?.y ?? 0) + 0.24, z + 0.28],
      turn: [0.13, 0, 0],
      colour: kind ? '#c9772e' : PAINT.green,
    });
    if (detail === 2) continue;
    for (const side of [-0.7, 0.7]) {
      beam(part, [side, 0.16, z + 0.04], [side, 0.46, z + 0.04], 0.09, '#7a5233');
    }
  }
  // Bamboo posts hold the roof up, and rails keep hands inside.
  for (const side of [-1, 1]) {
    const x = side * (width / 2 - 0.07);
    for (const z of [-1.7, 0, 1.62]) {
      bar(part, 'wood', [x, 0.1, z], [x, 2.3, z], 0.045, '#c9b465', detail);
      if (detail > 0) continue;
      for (const y of [0.7, 1.2, 1.7, 2.1]) {
        part.add('wood', new TorusGeometry(0.046, 0.012, 5, 10), {
          at: [x, y, z],
          turn: [Math.PI / 2, 0, 0],
          colour: '#8f7a3a',
        });
      }
    }
    bar(part, 'wood', [x, 0.86, -1.7], [x, 0.86, 1.62], 0.035, '#c9b465', detail);
    bar(part, 'wood', [x, 2.28, -1.8], [x, 2.28, 1.72], 0.04, '#c9b465', detail);
  }
  thatch(part, [0, 2.86, -0.04], { wide: 1.12, long: 3.8, rise: 0.62 }, detail);
  if (detail === 2) return part;
  // A carved face looks out from the bow, between two lanterns.
  part.add('wood', rounded([0.52, 0.66, 0.16], 0.07, detail), {
    at: [0, 0.5, -1.86],
    colour: '#8a5f37',
  });
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.075, 10, 7), {
      at: [side * 0.12, 0.62, -1.95],
      size: [1, 1.2, 0.5],
      colour: PAINT.white,
    });
    part.add('gloss', new SphereGeometry(0.035, 8, 6), {
      at: [side * 0.12, 0.62, -1.99],
      colour: '#1f1712',
    });
    lantern(part, [side * 0.86, 2.02, -1.72], 0.24, detail);
  }
  part.add('gloss', rounded([0.3, 0.1, 0.05], 0.02, detail), {
    at: [0, 0.34, -1.95],
    colour: PAINT.cream,
  });
  part.add('gloss', new ConeGeometry(0.06, 0.2, 5), {
    at: [0, 0.5, -1.97],
    turn: [0.2, 0, 0],
    colour: kind ? PAINT.yellow : PAINT.red,
  });
  const string = Array.from({ length: 11 }, (_, index) => -1 + index * 0.2);
  for (const share of string) {
    bulb(part, [share * 0.9, 2.2 - 0.12 * (1 - share ** 2), -1.84], 0.035, detail);
  }
  return part;
}

/** The top of a hippo, as it lies in the water. The water is at 0, and it faces -Z. */
function hippo(detail: Detail): Part {
  const part = new Part();
  const form = blend(
    0.12,
    egg([0, -0.1, 0.75], [0.52, 0.42, 0.85]),
    egg([0, 0.12, -0.16], [0.32, 0.3, 0.42]),
    egg([0, 0.02, -0.62], [0.36, 0.25, 0.32]),
    mirrored(ball([0.16, 0.24, -0.78], 0.1)),
    mirrored(ball([0.17, 0.4, -0.2], 0.1)),
    mirrored(egg([0.25, 0.44, 0.06], [0.08, 0.11, 0.05])),
  );
  part.add(
    'gloss',
    sculpt(
      form,
      [-0.75, -0.3, -1.05],
      [0.75, 0.65, 1.75],
      pick(detail, 0.06, 0.1, 0.2),
      (x, y, z) => {
        const side = Math.abs(x);
        if (Math.hypot(side - 0.215, y - 0.43, z + 0.27) < 0.055) return '#17110e';
        if (Math.hypot(side - 0.15, y - 0.31, z + 0.84) < 0.045) return '#3b2a2c';
        return y < 0.06 && z < 0 ? '#c79a93' : '#85717a';
      },
    ),
  );
  return part;
}

/** The lower part of a crocodile, which lies still, or the upper jaw, which opens. */
function crocodile(part: Part | undefined, jaw: Part | undefined, detail: Detail): void {
  const cell = pick(detail, 0.055, 0.09, 0.18);
  const hide = (x: number, y: number, z: number) =>
    y < 0.12 ? '#c2b878' : Math.sin(z * 17) * Math.sin(x * 21) > 0.2 ? '#3f5e33' : '#55773d';
  part?.add(
    'matte',
    sculpt(
      blend(
        0.1,
        egg([0, 0.24, 0.6], [0.4, 0.24, 0.95]),
        limb([0, 0.22, 1.3], [0.35, 0.12, 2.3], 0.24, 0.1),
        limb([0.35, 0.12, 2.3], [0.1, 0.08, 3.0], 0.1, 0.03),
        egg([0, 0.26, -0.35], [0.27, 0.2, 0.35]),
        egg([0, 0.15, -0.95], [0.2, 0.08, 0.55]),
        mirrored(limb([0.3, 0.2, 0.1], [0.62, 0.06, -0.12], 0.1, 0.07)),
        mirrored(limb([0.3, 0.2, 1.1], [0.62, 0.06, 1.25], 0.12, 0.08)),
      ),
      [-0.9, -0.1, -1.65],
      [0.95, 0.65, 3.15],
      cell,
      hide,
    ),
  );
  if (part && detail < 2) {
    for (let index = 0; index < 13; index++) {
      const z = -0.1 + index * 0.21;
      const bend = Math.max(0, z - 1.3) * 0.3;
      part.add('matte', new ConeGeometry(0.06, 0.13, 4), {
        at: [bend, 0.48 - Math.max(0, z - 0.7) * 0.17, z],
        colour: '#36522d',
      });
    }
  }
  // The hinge of the jaw is at the origin.
  jaw?.add(
    'matte',
    sculpt(
      blend(
        0.07,
        egg([0, 0.05, -0.05], [0.26, 0.13, 0.24]),
        egg([0, 0.02, -0.66], [0.19, 0.09, 0.58]),
        mirrored(ball([0.13, 0.15, -0.08], 0.08)),
        mirrored(ball([0.07, 0.07, -1.13], 0.06)),
      ),
      [-0.4, -0.2, -1.4],
      [0.4, 0.35, 0.3],
      cell,
      (x, y, z) =>
        Math.hypot(Math.abs(x) - 0.17, y - 0.18, z + 0.1) < 0.05 ? '#f0c93a' : hide(x, y + 0.2, z),
    ),
  );
  if (jaw && detail < 2) {
    for (let index = 0; index < 8; index++) {
      for (const side of [-1, 1]) {
        jaw.add('gloss', new ConeGeometry(0.025, 0.09, 5), {
          at: [side * (0.17 - index * 0.008), -0.06, -0.35 - index * 0.105],
          turn: [Math.PI, 0, 0],
          colour: PAINT.white,
        });
      }
    }
  }
}

/** An elephant that stands still, and its head and trunk, which sway from the neck. */
function elephant(body: Part | undefined, head: Part | undefined, detail: Detail): void {
  const cell = pick(detail, 0.085, 0.14, 0.28);
  const grey = (_: number, y: number) => (y < 0.12 ? '#6d6a66' : '#8d8a88');
  body?.add(
    'matte',
    sculpt(
      blend(
        0.16,
        egg([0, 1.45, 0.75], [0.66, 0.66, 1]),
        mirrored(limb([0.36, 1.1, 0.15], [0.38, 0.16, 0.12], 0.24, 0.2)),
        mirrored(limb([0.36, 1.1, 1.35], [0.38, 0.16, 1.4], 0.25, 0.2)),
        limb([0, 1.6, 1.72], [0.05, 0.9, 1.9], 0.06, 0.03),
      ),
      [-0.9, -0.1, -0.45],
      [0.9, 2.3, 2.1],
      cell,
      grey,
    ),
  );
  if (body && detail < 2) {
    body.add('cloth', new SphereGeometry(0.72, 20, 8, 0, Math.PI * 2, 0, 1.1), {
      at: [0, 1.5, 0.75],
      size: [1, 1, 0.9],
      colour: (x, _, z) =>
        Math.abs(x) > 0.5 || Math.abs(z - 0.75) > 0.47 ? PAINT.gold : PAINT.red,
    });
  }
  if (!head) return;
  head.add(
    'matte',
    sculpt(
      blend(
        0.12,
        egg([0, 0.1, -0.42], [0.42, 0.48, 0.42]),
        limb([0, -0.05, -0.78], [0, -0.62, -1.02], 0.19, 0.14),
        limb([0, -0.62, -1.02], [0, -0.85, -1.35], 0.14, 0.1),
        limb([0, -0.85, -1.35], [0, -0.6, -1.62], 0.1, 0.075),
      ),
      [-0.7, -1.15, -1.8],
      [0.7, 0.8, 0.2],
      cell * 0.85,
      (x, y, z) =>
        Math.hypot(Math.abs(x) - 0.33, y - 0.16, z + 0.66) < 0.07 ? '#1b1614' : '#8d8a88',
    ),
  );
  for (const side of [-1, 1]) {
    head.add(
      'matte',
      cutout(
        smooth([
          [0, 0.42],
          [0.42, 0.55],
          [0.78, 0.2],
          [0.62, -0.32],
          [0.28, -0.52],
          [0.02, -0.22],
        ]),
        0.05,
        detail,
      ),
      {
        at: [side * 0.34, 0.12, -0.26],
        turn: [0, side > 0 ? -0.5 : Math.PI + 0.5, 0],
        colour: '#a58f8c',
      },
    );
    head.add(
      'gloss',
      tube(
        [
          [side * 0.2, -0.22, -0.7],
          [side * 0.27, -0.45, -0.98],
          [side * 0.25, -0.4, -1.25],
        ],
        0.045,
        detail,
      ),
      {
        colour: PAINT.cream,
      },
    );
  }
}

/** A monkey that hangs from a creeper by one hand. The creeper is tied on at the origin. */
function monkey(detail: Detail): Part {
  const part = new Part();
  part.add(
    'leaf',
    tube(
      [
        [0, 0, 0],
        [0.04, -0.7, 0.02],
        [-0.03, -1.5, 0],
        [0, -2.5, 0],
      ],
      0.035,
      detail,
    ),
    {
      colour: '#4d7a35',
    },
  );
  const [x, y] = [0.2, -2];
  const form = blend(
    0.05,
    egg([x, y - 0.1, 0], [0.16, 0.22, 0.13]),
    ball([x, y + 0.24, -0.02], 0.15),
    egg([x, y + 0.19, -0.14], [0.085, 0.07, 0.06]),
    ball([x - 0.15, y + 0.25, 0], 0.055),
    ball([x + 0.15, y + 0.25, 0], 0.055),
    limb([x - 0.1, y + 0.04, 0], [0.01, y + 0.52, 0], 0.05, 0.045),
    limb([x + 0.12, y + 0.03, 0], [x + 0.36, y - 0.02, -0.12], 0.05, 0.04),
    limb([x - 0.06, y - 0.26, 0], [0.01, y - 0.42, -0.02], 0.06, 0.045),
    limb([x + 0.08, y - 0.26, 0], [x + 0.18, y - 0.5, -0.1], 0.06, 0.04),
  );
  part.add(
    'matte',
    sculpt(
      form,
      [-0.15, y - 0.65, -0.35],
      [0.7, y + 0.6, 0.25],
      pick(detail, 0.034, 0.06, 0.12),
      (px, py, pz) => {
        const [dx, dy] = [px - x, py - y];
        if (pz < -0.1 && Math.hypot(Math.abs(dx) - 0.05, dy - 0.28) < 0.024) return '#17110e';
        const isFace = pz < -0.08 && Math.hypot(dx, dy - 0.23) < 0.12;
        return isFace || (pz < -0.08 && Math.hypot(dx, (dy + 0.1) * 0.8) < 0.11)
          ? '#dcb68c'
          : '#6b4327';
      },
    ),
  );
  part.add(
    'matte',
    tube(
      [
        [x + 0.02, y - 0.28, 0.08],
        [x + 0.2, y - 0.5, 0.25],
        [x + 0.36, y - 0.34, 0.3],
        [x + 0.3, y - 0.2, 0.26],
      ],
      0.024,
      detail,
    ),
    {
      colour: '#6b4327',
    },
  );
  return part;
}

/** A parrot in flight, some way out from the middle of the circle that it flies in. */
function parrot(detail: Detail): Part {
  const part = new Part();
  const bird = new Part();
  bird.add('gloss', new SphereGeometry(0.13, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
    size: [0.85, 0.85, 1.9],
    colour: PAINT.red,
  });
  bird.add('gloss', new SphereGeometry(0.1, pick(detail, 12, 8, 5), pick(detail, 9, 6, 4)), {
    at: [0, 0.07, -0.25],
    colour: PAINT.red,
  });
  bird.add('gloss', new ConeGeometry(0.045, 0.13, 6), {
    at: [0, 0.05, -0.36],
    turn: [-Math.PI / 2 - 0.4, 0, 0],
    colour: '#2a2522',
  });
  for (const side of [-1, 1]) {
    for (const [index, colour] of [PAINT.red, PAINT.yellow, PAINT.blue].entries()) {
      const wing = (u: number, v: number): Point => [
        side * (0.06 + v * (0.3 + index * 0.2)),
        0.05 + 0.24 * v - index * 0.012,
        -0.14 + index * 0.1 + u * (0.24 - 0.13 * v) + v * 0.14 * (index - 0.4),
      ];
      for (const flip of [false, true]) {
        bird.add('cloth', sheet(1, pick(detail, 4, 2, 1), wing, flip), { colour });
      }
    }
  }
  for (const flip of [false, true]) {
    bird.add(
      'cloth',
      sheet(1, 1, (u, v) => [(u - 0.5) * 0.12, 0, 0.2 + v * 0.48], flip),
      { colour: PAINT.blue },
    );
  }
  part.join(bird, { at: [3.4, 0, 0], turn: [0, 0, 0.25], size: 1.35 });
  return part;
}

/** A stepped temple with stairs, a shrine on top and creepers that hang down its sides. */
function temple(part: Part, detail: Detail): void {
  const [x, z, base] = [-1.1, -1.6, 0.75];
  const floors = [
    [3.3, 4.8, 1],
    [2.7, 3.9, 0.95],
    [2.1, 3, 0.9],
    [1.55, 2.1, 0.85],
  ] as const;
  let y = base;
  floors.forEach(([width, depth, tall], floor) => {
    // Rows of stones, each a little different.
    const rows = pick(detail, 2, 1, 1);
    for (let row = 0; row < rows; row++) {
      const size = pick(detail, 0.62, 1.3, 9);
      for (const [across, isWide] of [
        [width, true],
        [depth, false],
      ] as const) {
        const count = Math.max(1, Math.round(across / size));
        for (let index = 0; index < count; index++) {
          for (const side of [-1, 1]) {
            const along = ((index + 0.5) / count - 0.5) * across;
            const out = side * ((isWide ? depth : width) / 2 - 0.2 + (random() - 0.5) * 0.04);
            part.add(
              'matte',
              soft(
                [
                  isWide ? across / count - 0.02 : 0.4,
                  tall / rows - 0.02,
                  isWide ? 0.4 : across / count - 0.02,
                ],
                0.04,
                detail,
              ),
              {
                at: [
                  x + (isWide ? along : out),
                  y + (tall * (row + 0.5)) / rows,
                  z + (isWide ? out : along),
                ],
                colour: random() > 0.75 ? '#7f8a68' : '#a09a80',
                vary: 0.09,
              },
            );
          }
        }
      }
    }
    part.box('matte', [width - 0.3, tall, depth - 0.3], {
      at: [x, y + tall / 2 - 0.02, z],
      colour: '#8b8770',
    });
    part.box('matte', [width + 0.12, 0.13, depth + 0.12], {
      at: [x, y + tall, z],
      colour: '#b3ad92',
    });
    if (detail < 2 && floor < 3) {
      for (const side of [-1, 1]) {
        bush(
          part,
          [x + (side * width) / 2.3, y + tall + 0.05, z - depth * 0.36],
          0.22,
          detail === 0 ? 1 : 2,
          LEAVES,
        );
      }
    }
    y += tall;
  });
  const top = y;
  // Stairs up the front, between two walls.
  const treads = pick(detail, 16, 8, 4);
  for (let tread = 0; tread < treads; tread++) {
    const share = (tread + 0.5) / treads;
    const height = (top - base) * ((tread + 1) / treads);
    part.box('matte', [0.95, 0.24 + (top - base) / treads, 0.34], {
      at: [x, base + height - 0.12 - (top - base) / treads / 2, z + 2.75 - share * 1.75],
      colour: tread % 3 ? '#b3ad92' : '#a59f86',
    });
  }
  // The shrine: a doorway that glows, and a carved roof.
  for (const side of [-1, 1]) {
    part.add('matte', soft([0.32, 1.05, 1.3], 0.04, detail), {
      at: [x + side * 0.46, top + 0.52, z],
      colour: '#a09a80',
    });
    bulb(part, [x + side * 0.62, top + 0.72, z + 0.75], 0.09, detail);
  }
  part.box('matte', [0.6, 1, 0.2], { at: [x, top + 0.5, z - 0.4], colour: '#5d5a4a' });
  part.add('bulb', soft([0.34, 0.5, 0.2], 0.04, detail), {
    at: [x, top + 0.45, z - 0.2],
    colour: '#ffb84d',
  });
  part.add('matte', soft([1.5, 0.22, 1.6], 0.04, detail), {
    at: [x, top + 1.14, z],
    colour: '#b3ad92',
  });
  part.add('matte', soft([1, 0.3, 1.1], 0.05, detail), {
    at: [x, top + 1.38, z],
    colour: '#a09a80',
  });
  part.add('gold', new ConeGeometry(0.34, 0.5, 4), {
    at: [x, top + 1.76, z],
    turn: [0, Math.PI / 4, 0],
    colour: PAINT.gold,
  });
  if (detail === 2) return;
  for (const [dx, dz, from, size] of [
    [1.42, 1.2, 1.9, 1.1],
    [1.42, -0.9, 1.9, 1.4],
    [-1.42, 0.4, 1.9, 1.2],
    [-1.42, -1.5, 1.9, 0.9],
    [1.12, 0.3, 2.85, 1.2],
  ] as const) {
    const side = Math.sign(dx);
    part.add(
      'leaf',
      tube(
        [
          [x + dx, base + from, z + dz],
          [x + dx + side * 0.3, base + from - size * 0.4, z + dz + 0.05],
          [x + dx + side * 0.34, base + from - size, z + dz],
        ],
        0.05,
        detail,
      ),
      { colour: '#3f8f42' },
    );
  }
}

/** A great stone head, half lost in the plants, with eyes that glow. */
function idol(part: Part, at: Point, turn: number, detail: Detail): void {
  const form = carve(
    0.05,
    blend(
      0.08,
      egg([0, 1.1, 0], [0.86, 1.25, 0.72]),
      mirrored(egg([0.84, 1.1, -0.02], [0.16, 0.42, 0.2])),
      limb([-0.5, 1.62, 0.56], [0.5, 1.62, 0.56], 0.13),
      limb([0, 1.5, 0.66], [0, 1.0, 0.82], 0.12, 0.2),
      limb([-0.3, 0.55, 0.68], [0.3, 0.55, 0.68], 0.12),
      egg([0, 2.2, 0], [0.98, 0.3, 0.82]),
    ),
    mirrored(egg([0.33, 1.36, 0.72], [0.2, 0.13, 0.16])),
    limb([-0.26, 0.56, 0.86], [0.26, 0.56, 0.86], 0.05),
  );
  const own = new Part();
  own.add(
    'matte',
    sculpt(
      form,
      [-1.2, -0.1, -0.95],
      [1.2, 2.7, 1.2],
      pick(detail, 0.085, 0.13, 0.26),
      (x, y, z) =>
        y > 2.05 || Math.sin(x * 5 + y * 3) * Math.sin(z * 4 + y * 2) > 0.62
          ? '#7f8a68'
          : '#a09a80',
    ),
  );
  for (const side of [-1, 1]) {
    own.add('bulb', new SphereGeometry(0.085, 10, 7), {
      at: [side * 0.33, 1.36, 0.6],
      colour: '#ffb84d',
    });
  }
  part.join(own, { at, turn: [0, turn, 0] });
}

function camp(part: Part, [x, y, z]: Point, detail: Detail): void {
  // A ridge tent, open at the front.
  const canvas =
    (side: number) =>
    (u: number, v: number): Point => [
      x + (u - 0.5) * 2,
      y + 1.45 * (1 - v) - 0.09 * Math.sin(v * Math.PI),
      z + side * v * 1.0,
    ];
  for (const side of [-1, 1]) {
    for (const flip of [false, true]) {
      part.add('cloth', sheet(pick(detail, 8, 4, 1), pick(detail, 6, 3, 1), canvas(side), flip), {
        colour: flip === side > 0 ? '#c9b98c' : '#e6d6a8',
      });
    }
  }
  for (const end of [-1, 1]) {
    bar(part, 'wood', [x + end, y, z], [x + end, y + 1.6, z], 0.04, '#7a5233', detail);
  }
  if (detail === 2) return;
  part.add('wood', soft([0.7, 0.5, 0.5], 0.03, detail), {
    at: [x + 1.75, y + 0.25, z - 0.5],
    colour: '#a9774a',
  });
  part.add('wood', soft([0.5, 0.4, 0.42], 0.03, detail), {
    at: [x + 1.7, y + 0.7, z - 0.5],
    turn: [0, 0.3, 0],
    colour: '#b98550',
  });
  barrel(part, [x + 2.4, y, z - 0.35], 0.65, detail);
  for (let stone = 0; stone < 8; stone++) {
    const turn = (stone / 8) * Math.PI * 2;
    rock(
      part,
      [x + 2 + Math.cos(turn) * 0.36, y + 0.05, z + 0.62 + Math.sin(turn) * 0.36],
      0.11,
      1,
      STONE,
    );
  }
  part.add('bulb', new ConeGeometry(0.17, 0.42, 7), {
    at: [x + 2, y + 0.24, z + 0.62],
    colour: '#ff9a3c',
  });
}

function station(part: Part, detail: Detail): void {
  const [near, far] = [9.3, 11.7];
  platform(
    part,
    { left: -6.6, right: 6.6, near, far, top: DECK, front: 13, ways: [WAY_IN, WAY_OUT] },
    detail,
  );
  // Bamboo posts and a long thatched roof, over the platform only.
  posts(
    part,
    [-5.6, -1.9, 1.9, 5.6],
    [near + 0.35, far - 0.25],
    { top: 3.4, thick: 0.16, colour: '#b7a054' },
    detail,
  );
  const roof = new Part();
  thatch(roof, [0, 0, 0], { wide: 1.95, long: 12.6, rise: 1.35 }, detail);
  part.join(roof, { at: [0, 4.75, (near + far) / 2], turn: [0, Math.PI / 2, 0] });
  // The sign hangs under the eave: a shield, two spears and a mask.
  const [y, z] = [3.05, far + 0.42];
  part.add('wood', rounded([3.4, 0.9, 0.12], 0.05, detail), { at: [0, y, z], colour: '#8a5f37' });
  part.add('gloss', rounded([3.1, 0.64, 0.14], 0.04, detail), {
    at: [0, y, z + 0.01],
    colour: '#2d6b3d',
  });
  if (detail === 2) return;
  for (const side of [-1, 1]) {
    bar(
      part,
      'cloth',
      [side * 1.4, y + 0.42, z],
      [side * 1.4, 3.75, z - 0.25],
      0.03,
      '#d8c08a',
      detail,
    );
    fern(part, [side * 1.05, y - 0.16, z + 0.1], 0.36, detail);
  }
  part.add('gloss', new SphereGeometry(0.34, 16, 12), {
    at: [0, y, z + 0.06],
    size: [0.8, 1.15, 0.4],
    colour: '#c9772e',
  });
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.075, 10, 7), {
      at: [side * 0.12, y + 0.09, z + 0.18],
      colour: PAINT.white,
    });
    part.add('gloss', new SphereGeometry(0.035, 8, 6), {
      at: [side * 0.12, y + 0.09, z + 0.25],
      colour: '#1f1712',
    });
  }
  part.add('gloss', rounded([0.26, 0.07, 0.05], 0.02, detail), {
    at: [0, y - 0.17, z + 0.19],
    colour: PAINT.cream,
  });
  for (let index = 0; index < 11; index++) {
    bulb(part, [-1.6 + index * 0.32, y + 0.5, z], 0.045, detail);
    bulb(part, [-1.6 + index * 0.32, y - 0.5, z], 0.045, detail);
  }
  for (const x of [-3.75, 3.75]) lantern(part, [x, 2.95, (near + far) / 2], 0.42, detail);
}

function site(detail: Detail): Part {
  const part = new Part();
  const way = waterway(cruise);
  const height = heightOf(way, GROUND);
  const half = way.motion.halfWidth;
  const isDry = (x: number, z: number, room: number) => {
    if (z > 8.8 && Math.abs(x) < 7.4) return false;
    if (Math.hypot(x - LAGOON.x, z - LAGOON.z) < LAGOON.radius + room) return false;
    if (Math.abs(x + 1.1) < 1.8 && Math.abs(z + 1.4) < 2.9) return false;
    for (let distance = 0; distance < way.length; distance += 0.6) {
      const [px, , pz] = way.at(distance, 0, 0);
      if (Math.hypot(px - x, pz - z) < half + room) return false;
    }
    return true;
  };
  const plants = scatter(pick(detail, 150, 80, 34), [HALF[0] - 0.25, HALF[1] - 0.4], 0.55, (x, z) =>
    isDry(x, z, 0.3),
  );
  land(
    part,
    GROUND,
    height,
    {
      grass: ['#4f8238', '#5b8f3e', '#476f35', '#68994a'],
      rock: ['#7f8070', '#8f8c76', '#73735f'],
      shore: '#8a734c',
    },
    detail,
  );
  surface(part, way, half + 0.6, detail);
  // The lagoon where the hippos lie.
  const sides = pick(detail, 26, 14, 8);
  part.add(
    'water',
    sheet(sides, 2, (u, v) => {
      const turn = u * Math.PI * 2;
      const out = v * (LAGOON.radius + 0.55);
      return [LAGOON.x + Math.cos(turn) * out, LEVEL, LAGOON.z + Math.sin(turn) * out];
    }),
    { colour: WATER.deep },
  );
  const cliff: Point = [-9.6, height(-9.6, -1.1) + 0.12, -1.1];
  waterfall(
    part,
    { from: cliff, turn: -Math.PI / 2, foot: LEVEL + 0.02, over: 0.5, out: 0.9, wide: 0.75 },
    detail,
  );
  for (const side of [-1, 1]) {
    rock(part, [-9.6 + side * 1.15, cliff[1] - 0.2, -0.75], [0.6, 0.7, 0.6], detail, STONE);
    rock(part, [-9.6 + side * 1.35, LEVEL + 0.35, -0.2], [0.55, 0.75, 0.42], detail, STONE);
  }

  station(part, detail);
  temple(part, detail);
  idol(part, [3.4, 0.7, 4.5], 0.1, detail);
  camp(part, [-8.2, 0.85, 4.6], detail);
  const still = new Part();
  crocodile(still, undefined, detail);
  part.join(still, { at: [6.4, 0.8, -7.6], turn: [0, 0.9, 0] });
  const body = new Part();
  elephant(body, undefined, detail);
  part.join(body, { at: [7.4, 0.8, 4.7], turn: [0, 2.2, 0] });

  for (const [kind, x, z, tall] of [
    ['palm', 10.4, 3.9, 5.6],
    ['palm', -5.2, 4.7, 6.2],
    ['palm', 5.4, -1.5, 4.6],
    ['palm', 11.4, -2.6, 5.4],
    ['palm', -13.6, 11.6, 5.8],
    ['palm', 13.4, 11.8, 6.2],
    ['palm', 2.6, -7.5, 5.8],
    ['palm', 9.8, -8, 5],
    ['oak', -6.4, -7.5, 6.2],
    ['oak', -12.2, -1.7, 4.2],
  ] as const) {
    tree(part, kind, [x, height(x, z) - 0.12, z], tall, detail);
  }
  plants.forEach(([x, z], index) => {
    const at: Point = [x, height(x, z) - 0.03, z];
    if (index % 7 === 0)
      bush(part, at, 0.3 + (index % 5) * 0.05, detail, LEAVES, index % 2 ? '#e85d75' : '#f08a3c');
    else if (index % 3 === 1) {
      fern(part, at, 0.5 + (index % 4) * 0.12, detail, {
        greens: [...LEAVES],
        wide: index % 2 ? 0.34 : 0.2,
        upright: 0.7,
      });
    } else if (index % 11 === 2)
      rock(part, at, 0.2 + (index % 3) * 0.08, detail === 0 ? 1 : 2, STONE);
  });
  // Reeds stand in the shallows, clear of the rafts.
  for (let index = 0; index < pick(detail, 46, 20, 0); index++) {
    const place = 9 + ((way.length - 18) * index) / pick(detail, 46, 20, 1);
    const side = index % 2 ? 1 : -1;
    const [x, , z] = way.at(place, side * (half + 0.22), 0);
    if (Math.abs(x) > HALF[0] - 0.2) continue;
    fern(part, [x, LEVEL - 0.08, z], 0.42, detail === 0 ? 1 : 2, {
      greens: ['#7fa04a', '#6b9142', '#93b05a'],
      wide: 0.13,
      upright: 1.1,
    });
  }
  tufts(
    part,
    plants.map(([x, z]) => [x, height(x, z), z] as const),
    detail,
    ['#6da648', '#589240', '#83b556'],
  );

  fenceRound(part, 14.85, 13.35, [WAY_IN, WAY_OUT], detail);
  archway(part, [WAY_IN, 0, 13.35], true, detail);
  archway(part, [WAY_OUT, 0, 13.35], false, detail);
  return part;
}

const alone = (build: (part: Part) => void): Part => {
  const part = new Part();
  build(part);
  return part;
};

export default {
  build: (detail) => ({
    static: site(detail),
    'boat-0': raft(0, detail),
    'boat-1': raft(1, detail),
    ...foamParts(0.26, detail),
    hippo: hippo(detail),
    'croc-jaw': alone((part) => crocodile(undefined, part, detail)),
    'elephant-head': alone((part) => elephant(undefined, part, detail)),
    monkey: monkey(detail),
    parrot: parrot(detail),
  }),
  shading: 0.55,
  isApart: true,
} satisfies ModelSource;
