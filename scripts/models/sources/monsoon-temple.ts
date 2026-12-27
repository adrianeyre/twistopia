import { CylinderGeometry, TorusGeometry } from 'three';
import { elephantHead, ripple } from '../kit/boats.ts';
import { block } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { lathe, sheet, tube } from '../kit/fairground.ts';
import { LEAF, fern, palm } from '../kit/jungle.ts';
import { bush } from '../kit/landscape.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob } from '../kit/round.ts';
import { vine } from '../kit/scenery.ts';
import { blend, carve, egg, limb, mirrored, sculpt, slab } from '../kit/sculpt.ts';
import { mossy } from '../kit/wild.ts';

/**
 * A stepped temple in the rains. The channel comes in at the top from +Z, goes out through the
 * mouth of a stone guardian, and falls down the front beside two streams.
 */
const [STONE, PALE, MOSS, GOLD, JADE, RED] = [
  '#928f78',
  '#aaa68c',
  '#5c7f3c',
  '#d9a63a',
  '#3f9f83',
  '#a8473a',
];
const [WATER, FOAM] = ['#4fa6b0', '#eef8f6'];
const TIERS = 7;
const TALL = 3;
/** Half the width of the slot that the channel lies in. */
const SLOT = 1.78;
const TOP = TIERS * TALL;

const front = (tier: number) => -13.3 + tier * TALL;
const back = (tier: number) => 18.9 - tier * 0.88;
const half = (tier: number) => 12.5 - tier * 1.08;

function tiers(part: Part, detail: Detail): void {
  const paint = detail === 2 ? STONE : mossy(STONE, MOSS, 0.42);
  const grid = pick(detail, 1.1, 2.4, 40);
  for (let tier = 0; tier < TIERS; tier++) {
    const [y, from, to, wide] = [tier * TALL, front(tier), back(tier), half(tier)];
    for (const side of [-1, 1]) {
      part.box(
        'matte',
        [wide - SLOT, TALL, to - from],
        { at: [(side * (wide + SLOT)) / 2, y + TALL / 2, (from + to) / 2], colour: paint },
        grid,
      );
      // The lip of each step stands out a little, and is where the moss grows best.
      part.box(
        'matte',
        [wide - SLOT + 0.34, 0.42, to - from + 0.44],
        {
          at: [(side * (wide + SLOT + 0.34)) / 2, y + TALL - 0.19, (from + to) / 2],
          colour: detail === 2 ? PALE : mossy(PALE, MOSS, 0.5),
        },
        grid,
      );
      if (detail === 2) continue;
      part.box(
        'matte',
        [wide - SLOT + 0.2, 0.34, to - from + 0.24],
        { at: [(side * (wide + SLOT + 0.2)) / 2, y + 0.17, (from + to) / 2], colour: PALE },
        grid * 2,
      );
      carvings(part, side, tier, detail);
    }
  }
  // Steps under the channel, a little below its bed.
  const steps = pick(detail, 22, 22, 8);
  for (let step = 0; step < steps; step++) {
    const y = ((step + 1) / steps) * (TOP + 1.8);
    const from = Math.max(-13, y - 15.3 + 1.35);
    part.box(
      'matte',
      [SLOT * 2 + 0.02, (TOP + 1.8) / steps, Math.max(1.5, step === steps - 1 ? 6 : 2.4)],
      {
        at: [0, y - (TOP + 1.8) / steps / 2, from + (step === steps - 1 ? 3 : 1.2)],
        colour: PALE,
        vary: 0.12,
      },
      2,
    );
  }
  part.box(
    'matte',
    [SLOT * 2 + 0.1, TOP, 5.2],
    { at: [0, TOP / 2, back(6) - 2.6], colour: STONE },
    6,
  );
}

/** Pictures cut into the walls: suns and squares, in what is left of their paint. */
function carvings(part: Part, side: number, tier: number, detail: Detail): void {
  const [y, from, to, wide] = [tier * TALL + 1.42, front(tier), back(tier), half(tier)];
  const picture = (kind: number): Part => {
    const own = new Part();
    if (kind % 2) {
      own.add('matte', new CylinderGeometry(0.5, 0.54, 0.16, pick(detail, 18, 9, 5)), {
        turn: [Math.PI / 2, 0, 0],
        colour: [RED, JADE, '#c08a3a'][tier % 3] as string,
      });
      own.add('matte', blob(detail, 10), {
        at: [0, 0, 0.06],
        size: [0.24, 0.24, 0.14],
        colour: PALE,
      });
      if (detail === 0) {
        for (let ray = 0; ray < 8; ray++) {
          const angle = (ray / 8) * Math.PI * 2;
          own.box('matte', [0.13, 0.24, 0.14], {
            at: [Math.sin(angle) * 0.68, Math.cos(angle) * 0.68, 0],
            turn: [0, 0, -angle],
            colour: PALE,
          });
        }
      }
      return own;
    }
    for (const [x, py, w, h] of [
      [0, 0.52, 1.2, 0.16],
      [0, -0.52, 1.2, 0.16],
      [-0.52, 0, 0.16, 0.88],
      [0.52, 0, 0.16, 0.88],
      [0, 0, 0.46, 0.46],
    ] as const) {
      own.box('matte', [w, h, 0.16], { at: [x, py, 0], colour: PALE }, 3);
    }
    return own;
  };
  const gap = pick(detail, 1.85, 2.6, 9);
  // Along the outside wall.
  const along = Math.floor((to - from - 1.4) / gap);
  for (let index = 0; index < along; index++) {
    const z = (from + to) / 2 + (index - (along - 1) / 2) * gap;
    part.join(picture(index + tier), {
      at: [side * (wide + 0.03), y, z],
      turn: [0, (side * Math.PI) / 2, 0],
    });
  }
  // Along the front, but not where the stream runs down.
  for (let x = wide - 0.95; x > 5.5; x -= gap) {
    part.join(picture(Math.round(x * 3)), {
      at: [side * x, y, from - 0.03],
      turn: [0, Math.PI, 0],
    });
  }
}

/** The face over the top step. It faces +Z here, with the top step at a height of 0. */
function guardian(detail: Detail): Part {
  const part = new Part();
  const face = carve(
    0.5,
    blend(
      0.7,
      slab([0, 4.6, 0], [4.7, 4.7, 1.2], 1.1),
      mirrored(egg([3.1, 4.6, 0.9], [1.35, 1.7, 1.1])),
      mirrored(limb([0.9, 8.35, 1.35], [3.9, 9.0, 0.9], 0.52, 0.4)),
      egg([0, 7.5, 1.4], [0.95, 0.75, 1.0]),
      mirrored(egg([0.75, 7.3, 1.35], [0.55, 0.45, 0.6])),
      // Thick lips go all the way round the mouth.
      mirrored(limb([2.35, 0.2, 1.0], [2.45, 5.0, 1.15], 0.5, 0.5)),
      mirrored(limb([2.45, 5.0, 1.15], [0, 6.75, 1.4], 0.5, 0.52)),
    ),
    slab([0, 2.3, 0], [1.92, 4.0, 6], 1.3),
    mirrored(egg([2.2, 7.75, 1.7], [0.95, 0.55, 0.6])),
  );
  const paint = mossy(PALE, MOSS, 0.3);
  part.add(
    'matte',
    sculpt(face, [-5.4, -0.4, -1.8], [5.4, 10.2, 3], pick(detail, 0.2, 0.4, 1.0), () => PALE),
    { colour: detail === 2 ? PALE : paint },
  );
  for (const side of [-1, 1]) {
    part.add('glow', blob(detail, 22), {
      at: [side * 2.2, 7.72, 1.12],
      size: [0.72, 0.42, 0.4],
      colour: '#ffb52e',
    });
    part.add('gloss', blob(detail, 14), {
      at: [side * 2.2, 7.72, 1.44],
      size: [0.2, 0.36, 0.14],
      colour: '#2a1a10',
    });
    // Tusks at the corners of its mouth, and round gold earrings.
    part.add(
      'gloss',
      lathe(
        [
          [0, -1.15],
          [0.14, -0.75],
          [0.26, 0],
          [0.2, 0.3],
        ],
        pick(detail, 16, 9, 5),
      ),
      { at: [side * 1.45, 6.0, 1.5], turn: [0.1, 0, side * 0.12], colour: '#f1e2c0' },
    );
    part.add('gold', new TorusGeometry(0.75, 0.22, 10, pick(detail, 32, 16, 8)), {
      at: [side * 4.75, 4.2, 0.95],
      colour: GOLD,
    });
    part.add('gloss', blob(detail, 16), {
      at: [side * 4.75, 4.2, 0.95],
      size: [0.52, 0.52, 0.2],
      colour: JADE,
    });
  }
  // A crown of stone feathers.
  const count = pick(detail, 13, 13, 7);
  for (let index = 0; index < count; index++) {
    const lean = (index / (count - 1)) * 2 - 1;
    const angle = lean * 1.12;
    const long = 1.75 - Math.abs(lean) * 0.3;
    const reach = 1.4 + long;
    part.add('gloss', blob(detail, 16), {
      at: [Math.sin(angle) * (reach + 1.9), 8.1 + Math.cos(angle) * reach * 0.82, 0.1],
      turn: [0, 0, -angle],
      size: [0.52, long, 0.24],
      colour: [JADE, RED, GOLD][Math.abs(index - (count - 1) / 2) % 3] as string,
    });
  }
  part.add(
    'gold',
    tube(
      Array.from({ length: 15 }, (_, index): Point => {
        const lean = (index / 14) * 2 - 1;
        return [lean * 4.5, 9.62 - lean * lean * 0.55, 0.95 - lean * lean * 0.2];
      }),
      0.26,
      detail,
    ),
    { colour: GOLD },
  );
  part.add('glow', blob(detail, 20), {
    at: [0, 9.62, 1.2],
    size: [0.42, 0.5, 0.25],
    colour: '#5affc8',
  });
  return part;
}

/** The covered way behind the face. */
function shrine(part: Part, detail: Detail): void {
  const paint = detail === 2 ? STONE : mossy(STONE, MOSS, 0.4);
  const grid = pick(detail, 0.8, 1.8, 40);
  for (const side of [-1, 1]) {
    part.box(
      'matte',
      [1.9, 7, 6.4],
      { at: [side * (SLOT + 1.15), TOP + 3.5, 10.4], colour: paint },
      grid,
    );
  }
  for (const [y, wide, long] of [
    [7.35, 7.6, 6.9],
    [8.05, 6.2, 5.6],
    [8.75, 4.8, 4.3],
    [9.45, 3.2, 3.0],
  ] as const) {
    part.box('matte', [wide, 0.7, long], { at: [0, TOP + y, 10.4], colour: paint }, grid);
  }
}

/** One stream, which falls from step to step beside the channel. */
function stream(part: Part, side: number, detail: Detail): void {
  const [x, wide] = [side * 3.75, 1.5];
  const path: [number, number][] = [[TOP + 0.09, 5.0]];
  for (let tier = TIERS - 1; tier >= 0; tier--) {
    const z = front(tier) - 0.3;
    const top = (tier + 1) * TALL + 0.1;
    path.push([top, z + 0.12], [top - 0.25, z - 0.08], [tier * TALL + 0.24, z - 0.24]);
  }
  const fine = pick(detail, 3, 1, 1);
  const points = path.slice(1).flatMap((to, index) => {
    const from = path[index] as [number, number];
    return Array.from({ length: fine }, (_, step): [number, number] => {
      const share = (step + 1) / fine;
      return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
    });
  });
  points.unshift(path[0] as [number, number]);
  part.add(
    'water',
    sheet(
      pick(detail, 6, 3, 1),
      points.length - 1,
      (u, v) => {
        const [y, z] = points[Math.round(v * (points.length - 1))] as [number, number];
        const wave = detail === 0 ? 0.05 * Math.sin(u * 13 + y * 2) : 0;
        return [x + (u - 0.5) * wide * side * (1 + 0.05 * Math.sin(y * 1.7)), y, z - wave];
      },
      side < 0,
    ),
    { colour: WATER },
  );
  for (let tier = 0; tier < TIERS; tier++) {
    for (let lump = 0; lump < pick(detail, 9, 5, 2); lump++) {
      const size = 0.16 + (lump % 3) * 0.06;
      part.add('matte', blob(detail, 9), {
        at: [
          x + (((lump * 0.618) % 1) - 0.5) * wide * 1.05,
          tier * TALL + 0.16 + (tier === 0 ? 0.25 : 0),
          front(tier) - 0.62 - (lump % 2) * 0.2,
        ],
        size: [size * 1.2, size * 0.75, size],
        colour: FOAM,
      });
    }
  }
  // It lands in a stone basin.
  const basin = -14.9;
  for (const [dx, dz, w, l] of [
    [-1.35, 0, 0.36, 2.9],
    [1.35, 0, 0.36, 2.9],
    [0, -1.35, 2.4, 0.36],
  ] as const) {
    block(part, 'matte', [w, 0.7, l], [x + dx, 0.35, basin + dz], PALE, detail);
  }
  part.box('water', [2.4, 0.1, 2.7], { at: [x, 0.42, basin], colour: WATER });
  ripple(part, [x, 0.48, basin - 0.2], 0.72, FOAM, detail);
}

/** A stone elephant that sits beside the way out. */
function statue(part: Part, x: number, z: number, detail: Detail): void {
  const paint = mossy('#a3a08c', MOSS, 0.4);
  block(part, 'matte', [2.9, 0.9, 2.9], [x, 0.45, z], STONE, detail);
  block(part, 'matte', [2.5, 0.25, 2.5], [x, 1.0, z], PALE, detail);
  const own = new Part();
  own.add(
    'matte',
    sculpt(
      blend(
        0.25,
        egg([0, 1.15, -0.1], [0.92, 1.15, 0.9]),
        mirrored(limb([0.5, 1.4, 0.4], [0.55, 0.2, 0.72], 0.34, 0.28)),
        mirrored(egg([0.72, 0.35, 0.35], [0.42, 0.36, 0.72])),
        egg([0, 2.1, 0.2], [0.5, 0.5, 0.5]),
      ),
      [-1.4, -0.1, -1.3],
      [1.4, 2.8, 1.4],
      pick(detail, 0.12, 0.24, 0.5),
      () => PALE,
    ),
    { colour: detail === 2 ? PALE : paint },
  );
  part.join(own, { at: [x, 1.12, z], turn: [0, Math.PI, 0] });
  elephantHead(
    part,
    { hide: '#a3a08c', ear: '#96927d', tusk: '#f1e2c0', gold: GOLD, jewel: '#5affc8' },
    {
      cell: pick(detail, 0.09, 0.16, 0.45),
      material: 'matte',
      placing: { at: [x, 3.75, z - 0.35], turn: [0.05, Math.PI, 0], size: 1.35 },
    },
    detail,
  );
}

/** A bowl of fire. */
function brazier(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  part.add(
    'metal',
    lathe(
      [
        [0.3, 0],
        [0.12, 0.2],
        [0.14, 0.6],
        [0.5, 0.95],
        [0.46, 1.0],
        [0, 0.85],
      ],
      pick(detail, 18, 10, 6),
    ),
    { at: [x, y, z], size, colour: '#6d5a3a' },
  );
  for (const [dx, dz, tall, colour] of [
    [0, 0, 0.62, '#ff9a2e'],
    [0.16, 0.1, 0.42, '#ffd23f'],
    [-0.17, 0.06, 0.45, '#ff6a2a'],
    [0.02, -0.16, 0.4, '#ffd23f'],
  ] as const) {
    if (detail === 2 && dx !== 0) continue;
    part.add(
      'glow',
      lathe(
        [
          [0, 0],
          [0.17, 0.14],
          [0.15, 0.4],
          [0.05, 0.8],
          [0, 1],
        ],
        pick(detail, 10, 6, 4),
      ),
      {
        at: [x + dx * size, y + 0.9 * size, z + dz * size],
        size: [size, tall * 1.35 * size, size],
        colour,
      },
    );
  }
}

function build(detail: Detail): Part {
  const part = new Part();
  tiers(part, detail);
  shrine(part, detail);
  part.join(guardian(detail), { at: [0, TOP, 6.3], turn: [0, Math.PI, 0] });
  for (const side of [-1, 1]) {
    stream(part, side, detail);
    statue(part, side * 8.1, -16.2, detail);
    for (const tier of [0, 2, 4]) {
      brazier(
        part,
        [side * (half(tier) - 0.75), (tier + 1) * TALL, front(tier) + 0.9],
        1.25,
        detail,
      );
    }
    palm(part, [side * 11.4, 0, -14.6], 7.2, [side * 0.7, 0, -1.6], detail);
    if (detail < 2) palm(part, [side * 10.6, 0, -17.6], 5.2, [side * -0.6, 0, 0.2], detail);
    palm(part, [side * 6.9, TALL * 5, front(4) + 1.9], 4.6, [side * 1.1, 0, -0.6], detail);
    // The jungle is taking the temple back.
    for (let tier = 0; tier < TIERS; tier++) {
      const y = (tier + 1) * TALL;
      const wide = half(tier);
      const ledge = front(tier) + 1.5;
      if (tier < TIERS - 1 && (detail < 2 || tier % 2 === 0)) {
        fern(part, [side * (5.6 + (tier % 2) * 0.8), y, ledge], 1.2, detail, LEAF.mid);
        for (let along = 0; along < pick(detail, 4, 3, 0); along++) {
          const z = ledge + 4 + along * (5.6 - tier * 0.5);
          if (z < back(tier) - 1.5)
            fern(
              part,
              [side * (wide - 0.45), y, z],
              0.95,
              detail,
              along % 2 ? LEAF.light : LEAF.dark,
            );
        }
        bush(
          part,
          [side * (wide - 0.6), y, ledge + 1.6],
          0.75,
          detail,
          undefined,
          ['#ff5d6c', '#ffb52e', '#f7f1ff'][tier % 3] as string,
        );
      }
      for (let index = 0; index < pick(detail, 7, 3, 0); index++) {
        const z = front(tier) + 1.2 + index * 4.1 + (tier % 2);
        if (z < back(tier) - 0.5) {
          vine(
            part,
            [side * (wide + 0.44), y - 0.05, z],
            1.4 + ((index * 7 + tier) % 4) * 0.45,
            detail,
          );
        }
      }
    }
    for (const [x, z, size] of [
      [5.9, -14.6, 1.1],
      [10.4, -13.9, 1.0],
      [11.7, -17.8, 0.9],
      [5.6, -17.9, 0.9],
    ] as const) {
      if (detail === 2 && x > 10) continue;
      bush(part, [side * x, 0, z], size, detail, undefined, x > 11 ? '#ff5d6c' : undefined);
      fern(part, [side * (x - 0.2), 0, z - 0.9], 1.1, detail, LEAF.light);
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.55,
} satisfies ModelSource;
