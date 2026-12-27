import { CylinderGeometry, SphereGeometry } from 'three';
import { EAVES, LEFT, LENGTH, MIDDLE, POST_X, RIGHT, TOP, bays, platform } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { PAINT, bar, lathe, sheet, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [LEAF, DARK, STEM, RED, PINK] = ['#6cbf45', '#4a9a38', '#5aa03e', '#e0392f', '#f28ab8'];

/** One huge leaf lies across the station, with a rib down the middle and its tip drooping. */
function leaf(part: Part, z: number, facing: number, detail: Detail): void {
  const long = 6.9;
  const height = (across: number, along: number) =>
    EAVES +
    0.05 +
    Math.sin(Math.min(1, along * 1.15) * Math.PI) * 0.72 +
    (1 - Math.abs(across)) * 0.1 -
    Math.abs(across) ** 2 * 0.06;
  const half = (along: number) =>
    1.72 * Math.sin(Math.PI * Math.min(1, 0.04 + along * 0.96)) ** 0.55;
  const [across, rows] = [pick(detail, 24, 14, 6), pick(detail, 32, 18, 8)];
  const place = (u: number, v: number, lift: number): Point => {
    const side = u * 2 - 1;
    const wave = Math.sin(v * 34) * 0.03 * Math.abs(side);
    const x = facing > 0 ? LEFT - 0.55 + v * long : RIGHT + 0.55 - v * long;
    return [x, height(side, v) + lift + wave, z + side * half(v)];
  };
  const veins = (x: number, _y: number, pz: number): string => {
    const v = facing > 0 ? (x - LEFT + 0.55) / long : (RIGHT + 0.55 - x) / long;
    const side = Math.abs(pz - z);
    if (side < 0.07) return '#c9ec8c';
    return Math.abs((((v * 9 - side * 0.7) % 1) + 1) % 1) < 0.14 ? '#9bd866' : LEAF;
  };
  for (const [lift, under] of [
    [0.04, false],
    [-0.02, true],
  ] as const) {
    part.add(
      'leaf',
      sheet(across, rows, (u, v) => place(u, v, lift), under === facing > 0),
      { colour: under ? DARK : veins },
    );
  }
  part.add(
    'leaf',
    tube(
      Array.from({ length: 12 }, (_, index) => place(0.5, index / 11.5, -0.04)),
      0.06,
      detail,
    ),
    { colour: STEM },
  );
}

function mushroom(
  part: Part,
  [x, y, z]: Point,
  size: number,
  colour: string,
  detail: Detail,
): void {
  const sides = pick(detail, 22, 14, 8);
  part.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [0.2, 0],
        [0.13, 0.2],
        [0.12, 0.5],
        [0, 0.5],
      ],
      sides,
    ),
    { at: [x, y, z], size, colour: '#f6ecd6' },
  );
  part.add(
    'gloss',
    lathe(
      [
        [0, 0.46],
        [0.4, 0.42],
        [0.44, 0.48],
        [0.38, 0.66],
        [0.2, 0.8],
        [0, 0.84],
      ],
      sides,
    ),
    { at: [x, y, z], size, colour },
  );
  if (detail === 2) return;
  for (let spot = 0; spot < 8; spot++) {
    const angle = spot * 2.4;
    const out = spot === 0 ? 0 : 0.2 + (spot % 3) * 0.08;
    const high = 0.83 - out * out * 1.35;
    part.add('gloss', new SphereGeometry(0.055 + (spot % 2) * 0.015, 10, 6), {
      at: [x + Math.cos(angle) * out * size, y + high * size, z + Math.sin(angle) * out * size],
      size: [size, size * 0.5, size],
      colour: PAINT.white,
    });
  }
}

function flower(
  part: Part,
  [x, y, z]: Point,
  tall: number,
  colour: string,
  detail: Detail,
  facing = 0.5,
): void {
  part.add(
    'leaf',
    tube(
      [
        [x, y, z],
        [x + 0.05, y + tall * 0.6, z],
        [x, y + tall, z],
      ],
      0.035,
      detail === 0 ? 1 : detail,
    ),
    { colour: STEM },
  );
  const head = new Part();
  const petals = pick(detail, 9, 7, 5);
  for (let petal = 0; petal < petals; petal++) {
    const angle = (petal / petals) * Math.PI * 2;
    head.add('gloss', new SphereGeometry(0.16, pick(detail, 8, 6, 4), pick(detail, 5, 4, 3)), {
      at: [Math.cos(angle) * 0.24, 0, Math.sin(angle) * 0.24],
      turn: [0, -angle, 0],
      size: [1, 0.24, 0.55],
      colour,
    });
  }
  head.add('gloss', new SphereGeometry(0.13, pick(detail, 16, 9, 5), pick(detail, 10, 6, 4)), {
    size: [1, 0.6, 1],
    colour: PAINT.yellow,
  });
  part.join(head, { at: [x, y + tall, z], turn: [facing, 0, -0.3] });
  if (detail === 2) return;
  for (const side of [-1, 1]) {
    part.add('leaf', new SphereGeometry(0.16, 10, 6), {
      at: [x + side * 0.12, y + tall * 0.35, z],
      turn: [0, 0, side * 0.5],
      size: [1, 0.2, 0.5],
      colour: LEAF,
    });
  }
}

/** A ladybird resting on a leaf. */
function ladybird(part: Part, [x, y, z]: Point, turn: number, detail: Detail): void {
  const bug = new Part();
  const [round, high] = [pick(detail, 24, 12, 7), pick(detail, 14, 8, 5)];
  bug.add('gloss', new SphereGeometry(0.32, round, high), {
    at: [0, 0.08, 0],
    size: [0.9, 0.72, 1.1],
    colour: (px) => (Math.abs(px) < 0.018 ? '#1d1a1a' : RED),
  });
  bug.add('gloss', new SphereGeometry(0.17, round, high), {
    at: [0, 0.1, -0.34],
    colour: '#1d1a1a',
  });
  if (detail < 2) {
    for (const side of [-1, 1]) {
      bug.add('gloss', new SphereGeometry(0.05, 10, 7), {
        at: [side * 0.09, 0.18, -0.46],
        colour: PAINT.white,
      });
      for (const [dx, dy, dz] of [
        [0.13, 0.27, -0.12],
        [0.19, 0.2, 0.12],
        [0.09, 0.27, 0.19],
      ] as const) {
        bug.add('gloss', new SphereGeometry(0.055, 10, 6), {
          at: [side * dx, dy, dz],
          size: [1, 0.5, 1],
          colour: '#1d1a1a',
        });
      }
      bug.add(
        'gloss',
        tube(
          [
            [side * 0.06, 0.24, -0.4],
            [side * 0.1, 0.36, -0.48],
            [side * 0.16, 0.4, -0.52],
          ],
          0.012,
          detail,
        ),
        { colour: '#1d1a1a' },
      );
    }
  }
  part.join(bug, { at: [x, y, z], turn: [0, turn, 0] });
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#8ec45c',
      floor: 'boards',
      deck: '#e8c582',
      skirt: '#f2d06a',
      skirtMaterial: 'gloss',
      line: RED,
      step: '#d9a860',
      desk: RED,
    },
    detail,
  );
  // Stems hold up the leaves, curling over at the top.
  for (const z of bays(5)) {
    for (const x of POST_X) {
      const inward = x === LEFT ? 1 : -1;
      part.add(
        'leaf',
        tube(
          [
            [x, 0.1, z],
            [x - inward * 0.06, 1.6, z],
            [x + inward * 0.02, 3.2, z],
            [x + inward * 0.35, EAVES + 0.12, z],
          ],
          0.12,
          detail,
        ),
        { colour: STEM },
      );
      if (detail === 2) continue;
      const curl: Point[] = Array.from({ length: 14 }, (_, index) => {
        const angle = index * 0.55;
        const size = 0.34 - index * 0.022;
        return [x - inward * (0.1 + size * Math.sin(angle)), 2.7 + size * (1 - Math.cos(angle)), z];
      });
      part.add('leaf', tube(curl, 0.035, detail === 0 ? 1 : detail), { colour: LEAF });
    }
  }
  for (const x of [LEFT + 0.35, RIGHT - 0.45])
    bar(part, 'leaf', [x, EAVES + 0.12, 0], [x, EAVES + 0.12, -LENGTH], 0.09, STEM, detail);
  for (let index = 0; index < 6; index++) leaf(part, -1.5 - index * 3, index % 2 ? -1 : 1, detail);
  ladybird(part, [MIDDLE + 0.8, EAVES + 0.8, -4.7], 0.6, detail);
  ladybird(part, [MIDDLE - 0.9, EAVES + 0.75, -10.4], 2.4, detail);
  for (const [z, turn] of [
    [0.05, 0],
    [-LENGTH - 0.05, 1],
  ] as const) {
    // A garland of flowers over each end.
    for (let index = 0; index < 9; index++) {
      const x = LEFT + 0.35 + index * 0.63;
      flower(
        part,
        [x, EAVES + 0.35 + Math.sin((index / 8) * Math.PI) * 0.62, z],
        0.18,
        [PINK, PAINT.white, PAINT.yellow, '#7f9cf0'][index % 4] as string,
        detail,
        turn ? -1.3 : 1.3,
      );
    }
    part.add(
      'leaf',
      tube(
        Array.from({ length: 9 }, (_, index): Point => [
          LEFT + 0.35 + index * 0.63,
          EAVES + 0.35 + Math.sin((index / 8) * Math.PI) * 0.62,
          z,
        ]),
        0.05,
        detail,
      ),
      { colour: DARK },
    );
  }
  // Dewdrops shine in place of lamps.
  for (let index = 0; index < pick(detail, 9, 9, 0); index++) {
    const z = -1 - index * 2;
    bar(part, 'leaf', [2.5, EAVES + 0.7, z], [2.5, EAVES + 0.02, z], 0.015, DARK, detail);
    part.add(
      'bulb',
      lathe(
        [
          [0, 0],
          [0.11, 0.05],
          [0.14, 0.14],
          [0.08, 0.28],
          [0, 0.4],
        ],
        18,
      ),
      { at: [2.5, EAVES - 0.36, z], colour: PAINT.bulb },
    );
  }
  mushroom(part, [3.9, TOP, -1.0], 1, RED, detail);
  mushroom(part, [3.7, TOP, -1.7], 0.6, PINK, detail);
  mushroom(part, [3.9, TOP, -7.2], 0.9, '#f0a43a', detail);
  mushroom(part, [3.9, TOP, -11], 0.8, PINK, detail);
  mushroom(part, [3.9, TOP, -16.8], 1, RED, detail);
  // A flower bed behind the train.
  const blooms = pick(detail, 20, 14, 7);
  for (let index = 0; index < blooms; index++) {
    flower(
      part,
      [LEFT - 0.12 + ((index * 0.618) % 1) * 0.2, 0.1, -0.7 - (index / blooms) * 16.8],
      0.6 + ((index * 5) % 4) * 0.14,
      [PINK, PAINT.yellow, RED, PAINT.white, '#7f9cf0'][index % 5] as string,
      detail,
      0,
    );
  }
  if (detail < 2) {
    for (let index = 0; index < 3; index++) {
      // Toadstool seats.
      part.add('gloss', new CylinderGeometry(0.1, 0.14, 0.4, 14), {
        at: [3.95, TOP + 0.2, -14.8 - index * 0.62],
        colour: '#f6ecd6',
      });
      part.add('gloss', new SphereGeometry(0.24, 18, 10), {
        at: [3.95, TOP + 0.42, -14.8 - index * 0.62],
        size: [1, 0.4, 1],
        colour: [RED, PAINT.yellow, '#7f9cf0'][index] as string,
      });
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.55,
} satisfies ModelSource;
