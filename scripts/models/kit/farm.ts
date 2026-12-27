import { CylinderGeometry, SphereGeometry, Vector3 } from 'three';
import { PAINT, bar, lathe, rounded, sheet } from './fairground.ts';
import { Part, pick } from './part.ts';
import type { Detail } from './part.ts';
import { Blades, spread } from './plants.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from './sculpt.ts';
import type { Form } from './sculpt.ts';

/** Animals, crops and buildings for a farm. Animals stand on the ground and face -Z. */

type Point = readonly [number, number, number];

const eyes = (part: Part, x: number, y: number, z: number, size: number, detail: Detail) => {
  if (detail > 0) return;
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(size, 8, 6), { at: [side * x, y, z], colour: '#17130f' });
  }
};

/** A dairy cow, with a bell. */
export function cow(patch: string, detail: Detail): Part {
  const part = new Part();
  const legs = [-0.5, 0.52].map((z) => mirrored(limb([0.2, 0.62, z], [0.2, 0.08, z], 0.115, 0.07)));
  const body = blend(
    0.11,
    limb([0, 0.92, 0.48], [0, 0.94, -0.42], 0.34, 0.31),
    egg([0, 0.86, 0.05], [0.36, 0.34, 0.6]),
    limb([0, 1.05, -0.6], [0, 1.28, -0.9], 0.2, 0.15),
    limb([0, 1.3, -0.92], [0, 1.14, -1.2], 0.15, 0.115),
    mirrored(limb([0.13, 1.4, -0.86], [0.31, 1.37, -0.83], 0.05, 0.04)),
    ...legs,
  );
  const spots = [
    [0.3, 1.05, 0.35, 0.3],
    [-0.32, 0.95, 0.05, 0.28],
    [0.2, 1.1, -0.35, 0.24],
    [-0.2, 1.15, 0.6, 0.24],
    [0.12, 1.42, -0.9, 0.15],
  ] as const;
  part.add(
    'matte',
    sculpt(
      body,
      [-0.48, 0, -1.42],
      [0.48, 1.56, 0.95],
      pick(detail, 0.05, 0.09, 0.19),
      (x, y, z) => {
        if (z < -1.16) return '#e3a89c';
        if (y < 0.1) return '#4a3a30';
        return spots.some(([sx, sy, sz, size]) => Math.hypot(x - sx, y - sy, z - sz) < size)
          ? patch
          : '#f1ebe0';
      },
    ),
  );
  if (detail === 2) return part;
  part.add('matte', new SphereGeometry(0.14, 10, 7), { at: [0, 0.6, 0.36], colour: '#e3a89c' });
  bar(part, 'matte', [0, 1.1, 0.82], [0.05, 0.55, 0.92], 0.022, '#f1ebe0', 1);
  part.add('matte', new SphereGeometry(0.06, 8, 6), { at: [0.05, 0.52, 0.92], colour: patch });
  for (const side of [-1, 1]) {
    bar(part, 'gloss', [side * 0.1, 1.42, -0.86], [side * 0.18, 1.56, -0.88], 0.025, '#d8cba8', 1);
  }
  part.add('gold', new CylinderGeometry(0.04, 0.075, 0.12, 10), {
    at: [0, 0.98, -0.86],
    colour: PAINT.gold,
  });
  eyes(part, 0.13, 1.33, -1, 0.026, detail);
  return part;
}

export function sheep(detail: Detail): Part {
  const part = new Part();
  const fleece: Form[] = Array.from({ length: 22 }, (_, index) => {
    const share = (index + 0.5) / 22;
    const [turn, tilt] = [index * 2.4, Math.acos(1 - 2 * share)];
    return ball(
      [
        Math.sin(turn) * Math.sin(tilt) * 0.21,
        0.52 + Math.cos(tilt) * 0.17,
        Math.cos(turn) * Math.sin(tilt) * 0.35,
      ],
      0.13,
    );
  });
  part.add(
    'cloth',
    sculpt(
      blend(
        0.05,
        egg([0, 0.52, 0], [0.24, 0.22, 0.38]),
        ...fleece,
        egg([0, 0.79, -0.43], [0.11, 0.08, 0.1]),
      ),
      [-0.42, 0.15, -0.6],
      [0.42, 0.95, 0.58],
      pick(detail, 0.045, 0.08, 0.16),
      () => '#f3ede0',
    ),
  );
  const face = blend(
    0.04,
    limb([0, 0.72, -0.44], [0, 0.6, -0.62], 0.1, 0.065),
    mirrored(limb([0.08, 0.74, -0.44], [0.19, 0.7, -0.42], 0.035, 0.025)),
    mirrored(limb([0.12, 0.4, -0.22], [0.12, 0.04, -0.22], 0.045, 0.035)),
    mirrored(limb([0.12, 0.4, 0.22], [0.12, 0.04, 0.22], 0.045, 0.035)),
  );
  part.add(
    'matte',
    sculpt(
      face,
      [-0.26, 0, -0.74],
      [0.26, 0.86, 0.32],
      pick(detail, 0.035, 0.06, 0.12),
      () => '#3a332d',
    ),
  );
  if (detail === 0) {
    for (const side of [-1, 1]) {
      part.add('gloss', new SphereGeometry(0.022, 8, 6), {
        at: [side * 0.085, 0.71, -0.52],
        colour: '#f2efe6',
      });
      part.add('gloss', new SphereGeometry(0.012, 6, 4), {
        at: [side * 0.1, 0.71, -0.536],
        colour: '#17130f',
      });
    }
  }
  return part;
}

export function pig(detail: Detail): Part {
  const part = new Part();
  const form = blend(
    0.07,
    egg([0, 0.44, 0.02], [0.25, 0.25, 0.44]),
    egg([0, 0.5, -0.42], [0.18, 0.18, 0.18]),
    limb([0, 0.46, -0.52], [0, 0.44, -0.66], 0.08, 0.075),
    mirrored(limb([0.1, 0.63, -0.42], [0.17, 0.72, -0.5], 0.045, 0.015)),
    mirrored(limb([0.14, 0.3, -0.24], [0.14, 0.05, -0.25], 0.06, 0.045)),
    mirrored(limb([0.14, 0.3, 0.27], [0.14, 0.05, 0.28], 0.065, 0.045)),
  );
  part.add(
    'matte',
    sculpt(form, [-0.36, 0, -0.8], [0.36, 0.8, 0.54], pick(detail, 0.038, 0.07, 0.15), (_, y, z) =>
      z < -0.7 ? '#cf7f7a' : y < 0.07 ? '#8a5a50' : '#eeaaa0',
    ),
  );
  eyes(part, 0.105, 0.56, -0.565, 0.018, detail);
  return part;
}

/** `kind` is a duck on the water or a hen on the grass. */
export function bird(kind: 'duck' | 'hen', detail: Detail): Part {
  const part = new Part();
  const isDuck = kind === 'duck';
  const body = blend(
    0.035,
    egg([0, 0.12, 0.02], [0.1, 0.085, 0.17]),
    limb([0, 0.16, 0.14], [0, 0.22, 0.24], 0.05, 0.02),
    limb([0, 0.16, -0.1], [0, 0.29, -0.15], 0.05, 0.04),
    ball([0, 0.31, -0.16], 0.052),
  );
  part.add(
    'matte',
    sculpt(
      body,
      [-0.16, 0, -0.28],
      [0.16, 0.42, 0.32],
      pick(detail, 0.024, 0.045, 0.08),
      (_, y, z) => {
        if (!isDuck) return z > 0.14 ? '#5a3a24' : '#b5763c';
        return y > 0.24
          ? '#1f6b4a'
          : y > 0.2 && z < 0
            ? '#f3f0e6'
            : z < -0.05
              ? '#7a4a34'
              : '#b9b3a6';
      },
    ),
  );
  if (detail === 2) return part;
  part.add('matte', new SphereGeometry(0.03, 8, 5), {
    at: [0, isDuck ? 0.295 : 0.305, -0.22],
    size: isDuck ? [0.9, 0.4, 1.4] : [0.5, 0.5, 1],
    colour: '#e5a02e',
  });
  if (!isDuck) {
    for (const [y, z] of [
      [0.37, -0.19],
      [0.38, -0.155],
      [0.365, -0.12],
      [0.265, -0.21],
    ] as const) {
      part.add('gloss', new SphereGeometry(0.018, 6, 5), { at: [0, y, z], colour: PAINT.red });
    }
    for (const x of [-0.04, 0.04]) bar(part, 'matte', [x, 0, 0], [x, 0.08, 0], 0.008, '#e5a02e', 2);
  }
  eyes(part, 0.044, 0.325, -0.18, 0.009, detail);
  return part;
}

export function scarecrow(detail: Detail): Part {
  const part = new Part();
  bar(part, 'wood', [0, 0, 0], [0, 1.75, 0], 0.045, PAINT.oak, detail);
  bar(part, 'wood', [-0.8, 1.35, 0], [0.8, 1.35, 0], 0.035, PAINT.oak, detail);
  part.add(
    'cloth',
    lathe(
      [
        [0.34, 0.62],
        [0.27, 0.95],
        [0.25, 1.3],
        [0.13, 1.45],
      ],
      pick(detail, 14, 9, 6),
    ),
    { colour: (x, y) => ((Math.floor(y * 9) + Math.floor(x * 9)) % 2 ? '#b0392f' : '#8c2b26') },
  );
  for (const side of [-1, 1]) {
    bar(part, 'cloth', [side * 0.16, 1.36, 0], [side * 0.66, 1.33, 0], 0.095, '#a5342b', detail);
  }
  part.add('cloth', new SphereGeometry(0.19, pick(detail, 16, 10, 6), pick(detail, 11, 7, 5)), {
    at: [0, 1.65, 0],
    colour: '#dcc08a',
  });
  part.add(
    'cloth',
    lathe(
      [
        [0.4, 1.72],
        [0.2, 1.76],
        [0.17, 1.98],
        [0, 2.04],
      ],
      pick(detail, 16, 10, 6),
    ),
    { colour: '#c79a3f' },
  );
  if (detail === 2) return part;
  for (const x of [-0.07, 0.07]) {
    part.add('gloss', new SphereGeometry(0.026, 8, 6), { at: [x, 1.69, 0.175], colour: '#22201d' });
  }
  part.add('gloss', new SphereGeometry(0.035, 8, 6), { at: [0, 1.64, 0.19], colour: '#d9702c' });
  const straw = new Blades();
  for (const [x, y, z, dx, dy] of [
    [-0.68, 1.33, 0, -1, -0.4],
    [0.68, 1.33, 0, 1, -0.4],
    [0, 0.66, 0, 0, -1],
    [0, 1.52, 0, 0, -0.4],
  ] as const) {
    for (let index = 0; index < 16; index++) {
      const base = new Vector3(x + spread(-0.05, 0.05), y, z + spread(-0.07, 0.07));
      const tip = base
        .clone()
        .add(new Vector3(dx * 0.2 + spread(-0.14, 0.14), dy * 0.2, spread(-0.14, 0.14)));
      straw.add({ base, tip, width: 0.018, facing: new Vector3(0, 0.4, 1), colour: '#dcb95c' });
    }
  }
  part.add('cloth', straw.geometry());
  return part;
}

export type Crop = 'corn' | 'cabbage' | 'pumpkin' | 'sunflower';

/** A row of one crop along Z, on a ridge of dark earth. */
export function cropRow(crop: Crop, length: number, detail: Detail): Part {
  const part = new Part();
  const across = pick(detail, 6, 4, 2);
  part.add(
    'matte',
    sheet(
      across,
      pick(detail, Math.ceil(length * 2), Math.ceil(length), 1),
      (u, v) => [(u - 0.5) * 0.62, Math.sin(u * Math.PI) * 0.12, (v - 0.5) * length],
      true,
    ),
    { colour: '#6b4a32', vary: 0.05 },
  );
  const gap = { corn: 0.34, cabbage: 0.5, pumpkin: 0.85, sunflower: 0.55 }[crop];
  const count = Math.floor(length / gap);
  const leaves = new Blades();
  for (let index = 0; index < count; index++) {
    const z = ((index + 0.5) / count - 0.5) * length;
    const [x, y] = [spread(-0.05, 0.05), 0.1];
    if (crop === 'pumpkin') {
      const size = spread(0.17, 0.25);
      const ribs = pick(detail, 18, 9, 6);
      part.add(
        'gloss',
        sheet(ribs, pick(detail, 8, 5, 3), (u, v) => {
          const [turn, tilt] = [u * Math.PI * 2, v * Math.PI];
          const reach = Math.sin(tilt) * (1 + 0.09 * Math.cos(turn * 9)) * size;
          return [
            x + Math.sin(turn) * reach,
            y + size * 0.78 * (1 + Math.cos(tilt)) - 0.03,
            z + Math.cos(turn) * reach,
          ];
        }),
        { colour: '#df7a24', vary: 0.12 },
      );
      if (detail < 2)
        bar(
          part,
          'matte',
          [x, y + size * 1.4, z],
          [x + 0.03, y + size * 1.4 + 0.1, z],
          0.02,
          '#5a7a34',
          1,
        );
    }
    if (detail === 2) {
      if (crop !== 'pumpkin' && index % 2 === 0) {
        const tall = { corn: 1.3, cabbage: 0.25, sunflower: 1.4 }[crop];
        part.box('leaf', [0.3, tall, gap * 1.6], { at: [x, y + tall / 2, z], colour: '#5d9845' });
      }
      continue;
    }
    if (crop === 'cabbage') {
      part.add('leaf', new SphereGeometry(0.15, pick(detail, 10, 6, 5), pick(detail, 7, 4, 3)), {
        at: [x, y + 0.1, z],
        colour: '#a5c77a',
      });
      for (let leaf = 0; leaf < pick(detail, 9, 5, 0); leaf++) {
        const turn = leaf * 2.4;
        const base = new Vector3(x + Math.sin(turn) * 0.06, y, z + Math.cos(turn) * 0.06);
        const tip = new Vector3(x + Math.sin(turn) * 0.25, y + 0.2, z + Math.cos(turn) * 0.25);
        const facing = new Vector3(Math.sin(turn) * -0.4, 1, Math.cos(turn) * -0.4).normalize();
        leaves.add({
          base,
          tip,
          width: 0.2,
          facing,
          colour: leaf % 2 ? '#7fae5c' : '#93bd6c',
          blunt: 0.6,
          widest: 0.6,
        });
      }
    } else if (crop !== 'pumpkin') {
      const tall = (crop === 'corn' ? 1.45 : 1.5) * spread(0.86, 1.08);
      bar(
        part,
        'leaf',
        [x, y, z],
        [x + spread(-0.05, 0.05), y + tall, z],
        0.018,
        '#6c9a45',
        detail === 0 ? 1 : 2,
      );
      for (let leaf = 0; leaf < pick(detail, 7, 4, 0); leaf++) {
        const [turn, high] = [leaf * 2.6 + index, 0.2 + leaf * 0.17];
        const out = new Vector3(Math.sin(turn), 0, Math.cos(turn));
        const base = new Vector3(x, y + high, z);
        const tip = base
          .clone()
          .addScaledVector(out, 0.36)
          .add(new Vector3(0, crop === 'corn' ? 0.08 : 0.02, 0));
        leaves.add({
          base,
          tip,
          width: crop === 'corn' ? 0.07 : 0.17,
          facing: new Vector3(-out.x * 0.3, 1, -out.z * 0.3).normalize(),
          colour: leaf % 2 ? '#5f9641' : '#72a94e',
          lift: 0.1,
        });
      }
      if (crop === 'corn') {
        part.add('gloss', new SphereGeometry(0.05, pick(detail, 8, 5, 4), pick(detail, 6, 4, 3)), {
          at: [x + 0.06, y + tall * 0.6, z],
          size: [1, 2.3, 1],
          colour: '#efc64a',
        });
      } else {
        const up = new Vector3(0.25, 0.35, 1).normalize();
        leaves.bloom(
          new Vector3(x, y + tall, z + 0.04),
          up,
          0.24,
          detail === 0 ? 14 : 7,
          '#f3b926',
          '#5a3a1e',
        );
      }
    }
  }
  if (detail < 2) part.add('leaf', leaves.geometry());
  return part;
}

/** Rails between posts, as round a field. */
export function fieldFence(part: Part, points: readonly Point[], detail: Detail): void {
  points.slice(1).forEach((to, index) => {
    const from = points[index] as Point;
    const size = Math.hypot(to[0] - from[0], to[2] - from[2]);
    const posts = Math.max(1, Math.round(size / 1.5));
    const at = (share: number, y: number): Point => [
      from[0] + (to[0] - from[0]) * share,
      from[1] + y,
      from[2] + (to[2] - from[2]) * share,
    ];
    for (let post = 0; post <= posts; post++) {
      part.box('wood', [0.09, 0.85, 0.09], {
        at: at(post / posts, 0.42),
        colour: '#8a6540',
        vary: 0.15,
      });
    }
    const turn = Math.atan2(from[2] - to[2], to[0] - from[0]);
    for (const y of detail === 2 ? [0.6] : [0.36, 0.68]) {
      part.box(
        'wood',
        [size, 0.09, 0.04],
        { at: at(0.5, y), turn: [0, turn, 0], colour: '#9c7449', vary: 0.12 },
        1.5,
      );
    }
  });
}

/** A red barn with white trim, its doors open. The front faces +Z. */
export function barn(detail: Detail): Part {
  const part = new Part();
  const [wide, deep, wall] = [4.2, 4.6, 2.3];
  const [half, back] = [wide / 2, deep / 2];
  /** The bent shape of the roof, from one side to the other. */
  const roof: readonly (readonly [number, number])[] = [
    [-half - 0.28, wall - 0.18],
    [-half * 0.62, wall + 1.15],
    [0, wall + 1.85],
    [half * 0.62, wall + 1.15],
    [half + 0.28, wall - 0.18],
  ];
  const boards = pick(detail, 18, 9, 1);
  for (const side of [-1, 1]) {
    for (let board = 0; board < boards; board++) {
      part.box(
        'wood',
        [0.08, wall, deep / boards - (detail === 0 ? 0.015 : 0)],
        {
          at: [side * half, wall / 2, ((board + 0.5) / boards - 0.5) * deep],
          colour: '#a8362c',
          vary: 0.1,
        },
        1.2,
      );
    }
  }
  const heightAt = (x: number) => {
    const next = Math.max(
      1,
      roof.findIndex(([edge]) => edge >= x),
    );
    const [a, b] = [roof[next - 1], roof[next]] as [
      readonly [number, number],
      readonly [number, number],
    ];
    return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]) - 0.06;
  };
  for (const end of [-1, 1]) {
    const across = pick(detail, 20, 10, 6);
    for (let board = 0; board < across; board++) {
      const x = ((board + 0.5) / across - 0.5) * wide;
      const isDoor = end > 0 && Math.abs(x) < 0.95;
      const [low, high] = [isDoor ? 2 : 0, heightAt(x)];
      part.box(
        'wood',
        [wide / across - (detail === 0 ? 0.012 : 0), high - low, 0.08],
        { at: [x, (low + high) / 2, end * back], colour: '#a8362c', vary: 0.1 },
        1.2,
      );
    }
  }
  part.box('matte', [1.9, 2, 0.05], { at: [0, 1, back - 0.35], colour: '#241a15' });
  const rows = pick(detail, 7, 3, 1);
  roof.slice(1).forEach(([x, y], index) => {
    const [fromX, fromY] = roof[index] as readonly [number, number];
    const size = Math.hypot(x - fromX, y - fromY);
    const turn = Math.atan2(y - fromY, x - fromX);
    for (let row = 0; row < rows; row++) {
      const share = (row + 0.5) / rows;
      const lift = 0.05 + (index < 2 ? share : 1 - share) * 0.02;
      part.box(
        'wood',
        [size / rows + 0.03, 0.05, deep + 0.6],
        {
          at: [
            fromX + (x - fromX) * share - Math.sin(turn) * lift,
            fromY + (y - fromY) * share + Math.cos(turn) * lift,
            0,
          ],
          turn: [0, 0, turn + (index < 2 ? -0.03 : 0.03)],
          colour: '#5b5f66',
          vary: 0.1,
        },
        0.7,
      );
    }
    if (detail === 2) return;
    for (const end of [-1, 1]) {
      part.box('gloss', [size + 0.08, 0.16, 0.07], {
        at: [(x + fromX) / 2, (y + fromY) / 2 - 0.04, end * (back + 0.28)],
        turn: [0, 0, turn],
        colour: PAINT.white,
      });
    }
  });
  if (detail === 2) return part;
  // Doors folded back, with white crosses.
  for (const side of [-1, 1]) {
    const door = new Part();
    door.box('wood', [0.94, 1.96, 0.06], { at: [0, 0.98, 0], colour: '#93301f' });
    for (const [dx, dy, w, h, turn] of [
      [0, 1.92, 0.94, 0.09, 0],
      [0, 0.05, 0.94, 0.09, 0],
      [-0.43, 0.98, 0.09, 1.96, 0],
      [0.43, 0.98, 0.09, 1.96, 0],
      [0, 0.98, 0.09, 2, 0.42],
      [0, 0.98, 0.09, 2, -0.42],
    ] as const) {
      door.box('gloss', [w, h, 0.085], {
        at: [dx, dy, 0],
        turn: [0, 0, turn],
        colour: PAINT.white,
      });
    }
    part.join(door, { at: [side * 1.42, 0, back + 0.1], turn: [0, side * -0.12, 0] });
  }
  for (const x of [-half, half]) {
    for (const z of [-back, back])
      part.box('gloss', [0.16, wall, 0.16], { at: [x, wall / 2, z], colour: PAINT.white });
  }
  // The hay loft, with a hoist over it.
  part.box('gloss', [0.94, 0.94, 0.05], { at: [0, wall + 0.72, back + 0.05], colour: PAINT.white });
  part.box('matte', [0.76, 0.76, 0.06], { at: [0, wall + 0.72, back + 0.06], colour: '#241a15' });
  part.add('cloth', rounded([0.7, 0.34, 0.3], 0.05, detail), {
    at: [0, wall + 0.5, back + 0.06],
    colour: '#d9b45a',
  });
  part.box('wood', [0.1, 0.1, 0.9], { at: [0, wall + 1.42, back + 0.35], colour: PAINT.darkOak });
  bar(
    part,
    'cloth',
    [0, wall + 1.4, back + 0.68],
    [0, wall + 0.95, back + 0.68],
    0.015,
    '#c9b48a',
    1,
  );
  // A weather vane.
  bar(part, 'metal', [0, wall + 1.85, 0], [0, wall + 2.75, 0], 0.025, PAINT.iron, 1);
  part.box('metal', [0.6, 0.03, 0.03], { at: [0, wall + 2.4, 0], colour: PAINT.iron });
  part.box('metal', [0.03, 0.03, 0.6], { at: [0, wall + 2.4, 0], colour: PAINT.iron });
  const cock = blend(
    0.04,
    egg([0, wall + 2.75, 0], [0.18, 0.11, 0.05]),
    limb([-0.12, wall + 2.78, 0], [-0.2, wall + 2.95, 0], 0.045, 0.035),
    limb([0.14, wall + 2.78, 0], [0.24, wall + 3, 0], 0.05, 0.03),
  );
  part.add(
    'gold',
    sculpt(cock, [-0.32, wall + 2.6, -0.1], [0.32, wall + 3.08, 0.1], 0.04, () => PAINT.gold),
  );
  return part;
}

/** A tall round store beside the barn. */
export function silo(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 28, 14, 8);
  part.add(
    'metal',
    lathe(
      [
        [0.95, 0],
        [0.95, 4.4],
        [0.98, 4.42],
        [0.98, 4.5],
      ],
      sides,
    ),
    { colour: '#b9c0c4' },
  );
  part.add(
    'gloss',
    lathe(
      [
        [1.02, 4.48],
        [0.92, 4.9],
        [0.62, 5.25],
        [0.2, 5.42],
        [0, 5.44],
      ],
      sides,
    ),
    { colour: '#b04438' },
  );
  if (detail === 2) return part;
  for (let hoop = 0; hoop < 7; hoop++) {
    part.add('metal', new CylinderGeometry(0.975, 0.975, 0.06, sides, 1, true), {
      at: [0, 0.35 + hoop * 0.65, 0],
      colour: '#8c949a',
    });
  }
  for (const x of [-0.18, 0.18])
    bar(part, 'metal', [x, 0, 1.06], [x, 4.7, 1.06], 0.018, PAINT.iron, 1);
  for (let rung = 0; rung < 15; rung++) {
    part.box('metal', [0.36, 0.022, 0.022], {
      at: [0, 0.3 + rung * 0.3, 1.06],
      colour: PAINT.iron,
    });
  }
  return part;
}
