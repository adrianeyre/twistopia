import { ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { soft } from '../kit/buildings.ts';
import { PAINT, bar, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import {
  TURN,
  around,
  bulbRing,
  chair,
  plot,
  put,
  round,
  shadedApart,
  star,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { boarding, globes, leaning, nameBoard, turned } from '../kit/thrills.ts';

const COAT = '#24365f';
const WHITE = '#f7f6f0';
const ORANGE = '#f0932b';
const WOOL = '#c9372f';
const CREAM = '#f3e3c0';
const SNOW = '#eef4fa';

/** The toy's outline, from the bottom to the crown. */
const SHAPE: readonly (readonly [number, number])[] = Array.from({ length: 25 }, (_, index) => {
  const share = index / 24;
  const y = -1.6 + share * 3.95;
  // A base that is part of a ball, so that it rolls in its cup, then a neck and a round head.
  const body =
    y < 0 ? Math.sqrt(1.6 ** 2 - y ** 2) : Math.sqrt(Math.max(0, 1 - (y / 1.12) ** 2)) * 1.6;
  const head = Math.sqrt(Math.max(0, 1 - ((y - 1.32) / 1.04) ** 2)) * 1.12;
  const both = (body ** 5 + head ** 5) ** 0.2;
  return [index === 0 || index === 24 ? 0 : both, y] as const;
});
const radiusAt = (y: number): number => {
  const place = Math.min(23.999, Math.max(0, ((y + 1.6) / 3.95) * 24));
  const [low, high] = [SHAPE[Math.floor(place)], SHAPE[Math.floor(place) + 1]] as const;
  const share = place - Math.floor(place);
  return (low?.[0] ?? 0) * (1 - share) + (high?.[0] ?? 0) * share;
};

/** A patch that lies on the toy, centred `angle` round and `y` up. */
function patch(
  part: Part,
  angle: number,
  y: number,
  [wide, high]: readonly [number, number],
  lift: number,
  colour: string,
  detail: Detail,
): void {
  const [rings, sides] =
    wide > 1
      ? [pick(detail, 8, 8, 6), pick(detail, 32, 28, 18)]
      : [pick(detail, 6, 4, 2), pick(detail, 28, 16, 9)];
  part.add(
    'gloss',
    sheet(sides, rings, (u, v) => {
      const at = y + Math.cos(u * TURN) * high * v;
      const radius = radiusAt(at);
      return round(
        angle + (Math.sin(u * TURN) * wide * v) / Math.max(0.6, radius),
        radius + lift,
        at,
      );
    }),
    { colour },
  );
}

/** A small toy penguin, for the snow round the edge. It stands at its feet and faces +Z. */
function chick(colour: string, detail: Detail): Part {
  const part = new Part();
  const [sides, rows] = [pick(detail, 20, 12, 7), pick(detail, 14, 8, 5)];
  part.add('gloss', new SphereGeometry(0.36, sides, rows), {
    at: [0, 0.4, 0],
    size: [1, 1.1, 0.95],
    colour: COAT,
  });
  part.add('gloss', new SphereGeometry(0.31, sides, rows), {
    at: [0, 0.38, 0.09],
    size: [0.9, 1.05, 0.95],
    colour: WHITE,
  });
  part.add('gloss', new SphereGeometry(0.27, sides, rows), { at: [0, 0.92, 0], colour: COAT });
  part.add('cloth', new TorusGeometry(0.22, 0.07, pick(detail, 8, 5, 3), sides), {
    at: [0, 0.73, 0],
    turn: [Math.PI / 2, 0, 0],
    colour,
  });
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.13, sides, rows), {
      at: [side * 0.09, 0.95, 0.17],
      size: [1, 1.1, 0.7],
      colour: WHITE,
    });
    part.add('gloss', new SphereGeometry(0.035, 8, 6), {
      at: [side * 0.08, 0.98, 0.262],
      colour: '#1c1f28',
    });
    part.add('gloss', new SphereGeometry(0.12, sides, rows), {
      at: [side * 0.15, 0.06, 0.16],
      size: [1, 0.45, 1.4],
      colour: ORANGE,
    });
    part.add('gloss', new SphereGeometry(0.2, sides, rows), {
      at: [side * 0.36, 0.45, 0],
      size: [0.35, 1.2, 0.7],
      turn: [0, 0, side * 0.35],
      colour: COAT,
    });
  }
  part.add('gloss', new ConeGeometry(0.07, 0.17, pick(detail, 12, 8, 5)), {
    at: [0, 0.87, 0.32],
    turn: [Math.PI / 2, 0, 0],
    colour: ORANGE,
  });
  return part;
}

function pine(part: Part, [x, z]: readonly [number, number], high: number, detail: Detail): void {
  const sides = pick(detail, 18, 11, 6);
  part.add('wood', new CylinderGeometry(0.09, 0.13, high * 0.3, sides), {
    at: [x, high * 0.15 + 0.05, z],
    colour: '#6b4a30',
  });
  for (let tier = 0; tier < 4; tier++) {
    const [wide, low] = [high * (0.32 - tier * 0.062), high * (0.2 + tier * 0.18)];
    const own = new Part();
    own.add(
      'leaf',
      lathe(
        [
          [0, 0.02],
          [wide, 0],
          [wide * 0.62, high * 0.11],
          [0, high * 0.3],
        ].map(([a, b]) => [a, b] as [number, number]),
        sides,
      ),
      { colour: '#2f6b55' },
    );
    own.add(
      'matte',
      lathe(
        [
          [wide * 0.8, high * 0.07],
          [wide * 0.62, high * 0.125],
          [0, high * 0.31],
        ].map(([a, b]) => [a, b] as [number, number]),
        sides,
      ),
      { colour: SNOW },
    );
    part.join(own, { at: [x, low, z], turn: [0, tier * 0.7 + x, 0] });
  }
  part.add('bulb', star(5, 0.17, 0.075, 0.05), { at: [x, high * 1.08, z], colour: '#ffe08a' });
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 5, depth: 5, doors: [-3, 3], paving: '#c3d3e3', edge: '#f4f7fb', paths: 0.5 },
    detail,
  );
  boarding(
    part,
    {
      radius: 5.0,
      inner: 3.6,
      top: 0.92,
      doors: [-3, 3],
      front: 6.75,
      colours: ['#4f86c0', '#f4f7fb'],
      floor: '#d5a56c',
      step: '#b07c4a',
      open: 0.95,
      panels: 28,
    },
    detail,
  );
  // The ice inside the ring, and the sleeve that the ram slides in.
  turned(
    part,
    'gloss',
    [
      [3.6, 0.09],
      [2.2, 0.13],
      [1.2, 0.3],
      [1.1, 0.5],
      [0.72, 0.56],
      [0.68, 0.5],
    ],
    (x, _, z) => (Math.hypot(x, z) > 1.3 ? '#bfe0f2' : '#4f86c0'),
    detail,
    { sides: 44, hoops: [[1.12, 0.5]] },
  );
  bulbRing(part, 2.9, 0.13, 30, 0.05, detail);
  // Soft drifts and blocks of ice.
  for (const [x, z, size] of [
    [-6.2, -6.2, 1.1],
    [6.2, -6.2, 1.1],
    [-6.4, 5.9, 0.75],
    [6.4, 5.9, 0.75],
    [0, -6.6, 0.8],
    [-6.6, 0, 0.55],
    [6.6, 0, 0.55],
  ] as const) {
    part.add(
      'matte',
      new SphereGeometry(
        1,
        pick(detail, 20, 12, 7),
        pick(detail, 8, 5, 3),
        0,
        TURN,
        0,
        Math.PI / 2,
      ),
      { at: [x, 0.07, z], size: [size, size * 0.42, size * 0.8], colour: SNOW },
    );
  }
  pine(part, [-6.1, -6.1], 3.3, detail);
  pine(part, [6.1, -6.1], 3.7, detail);
  pine(part, [-4.7, -6.5], 2.3, detail);
  pine(part, [4.8, -6.5], 2.1, detail);
  put(part, chick(WOOL, detail), [-6.35, 0.36, 5.9], 0.5);
  put(part, chick('#3f9f5a', detail), [6.35, 0.36, 5.9], -0.5);
  put(part, chick('#e3a92f', detail), [6.6, 0.28, 0], -1.2, 0.85);
  put(part, chick('#7a4fb0', detail), [-6.6, 0.28, 0], 1.2, 0.85);
  // An igloo made of blocks behind.
  const igloo = new Part();
  igloo.add(
    'matte',
    new SphereGeometry(
      1.3,
      pick(detail, 32, 18, 10),
      pick(detail, 12, 8, 4),
      0,
      TURN,
      0,
      Math.PI / 2,
    ),
    { colour: '#dfeaf4' },
  );
  if (detail < 2)
    for (let row = 0; row < 5; row++) {
      const lean = (row + 0.5) * 0.29;
      const count = Math.max(4, Math.round(16 * Math.cos(lean)));
      around(count, (angle) => {
        const at = angle + (row % 2 ? Math.PI / count : 0);
        const block = new Part();
        block.add(
          'matte',
          soft([(TURN / count) * 1.3 * Math.cos(lean) - 0.05, 0.33, 0.1], 0.03, detail),
          { colour: SNOW, vary: 0.05 },
        );
        leaning(igloo, block, round(at, 1.3 * Math.cos(lean), 1.3 * Math.sin(lean)), at, lean);
      });
    }
  igloo.add(
    'matte',
    new CylinderGeometry(
      0.62,
      0.62,
      0.75,
      pick(detail, 24, 14, 8),
      1,
      false,
      -Math.PI / 2,
      Math.PI,
    ),
    { at: [0, 0, 1.45], turn: [-Math.PI / 2, 0, 0], colour: SNOW },
  );
  put(part, igloo, [0, 0.07, -6.25], 0, [1, 1, 0.72] as Point);
  nameBoard(
    part,
    'ROLY POLY',
    {
      at: [0, 2.3, 6.3],
      high: 0.3,
      board: COAT,
      trim: '#f4f7fb',
      colour: '#fff2c4',
      material: 'bulb',
      posts: 2.2,
    },
    detail,
  );
  globes(
    part,
    [
      [-6.5, 0.05, 3.4],
      [6.5, 0.05, 3.4],
      [-6.6, 0.05, -3.2],
      [6.6, 0.05, -3.2],
    ],
    2.4,
    COAT,
    detail,
  );
  return part;
}

/** The ram, which rises out of the ice and carries the toy in a cup. */
function ram(detail: Detail): Part {
  const part = new Part();
  part.add('metal', new CylinderGeometry(0.55, 0.55, 2.9, pick(detail, 32, 18, 10)), {
    at: [0, -3.2, 0],
    colour: PAINT.steel,
  });
  const cup = Array.from({ length: 9 }, (_, index) => {
    const angle = 0.72 - (index / 8) * 0.72;
    return [Math.sin(angle) * 1.68, -Math.cos(angle) * 1.68] as [number, number];
  });
  turned(
    part,
    'gloss',
    [
      [0.55, -2.15],
      [0.62, -1.95],
      [1.1, -1.5],
      [1.2, -1.28],
      [Math.sin(0.72) * 1.68, -Math.cos(0.72) * 1.68],
      ...cup,
    ],
    '#4f86c0',
    detail,
    {
      sides: 40,
      hoops: [
        [1.17, -1.28],
        [0.6, -2.0],
      ],
    },
  );
  bulbRing(part, 1.13, -1.47, 20, 0.045, detail);
  return part;
}

/** A roly-poly penguin in a woolly hat, wearing the ring of seats like a swimming ring. */
function doll(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 60, 32, 16);
  part.add(
    'gloss',
    lathe(
      SHAPE.map(([radius, y]) => [radius, y] as [number, number]),
      sides,
    ),
    { colour: COAT },
  );
  patch(part, 0, 0.0, [1.12, 0.95], 0.012, WHITE, detail);
  // The face: two white rounds, bright eyes, rosy cheeks and a beak.
  for (const side of [-1, 1]) {
    patch(part, side * 0.36, 1.42, [0.44, 0.52], 0.014 + (side > 0 ? 0.004 : 0), WHITE, detail);
    patch(part, side * 0.3, 1.5, [0.13, 0.19], 0.03, '#1c1f28', detail);
    if (detail < 2) patch(part, side * 0.3 + 0.05, 1.58, [0.045, 0.06], 0.042, '#ffffff', detail);
    if (detail < 2) patch(part, side * 0.62, 1.16, [0.15, 0.1], 0.03, '#f08c8c', detail);
    // Flippers, held out for balance.
    part.add('gloss', new SphereGeometry(1, pick(detail, 22, 12, 7), pick(detail, 14, 8, 5)), {
      at: [side * 1.72, 0.52, 0],
      size: [0.62, 0.16, 0.36],
      turn: [0, 0, side * 0.5],
      colour: COAT,
    });
  }
  part.add('gloss', new SphereGeometry(1, pick(detail, 22, 12, 7), pick(detail, 14, 8, 5)), {
    at: [0, 1.22, 1.16],
    size: [0.24, 0.13, 0.32],
    colour: ORANGE,
  });
  if (detail < 2)
    for (const y of [0.32, 0.02])
      part.add('gold', new SphereGeometry(0.085, 14, 10), {
        at: [0, y, radiusAt(y) + 0.02],
        colour: PAINT.gold,
      });
  // A striped scarf, with one end hanging down.
  const neck = radiusAt(0.72) + 0.04;
  const tail = (part_: Part, angle: number, long: number) => {
    for (let index = 0; index < 5; index++) {
      const y = 0.58 - index * long;
      part_.add('cloth', soft([0.34, long + 0.01, 0.1], 0.03, detail), {
        at: round(angle, radiusAt(y) + 0.08, y),
        turn: [-0.16, angle, 0],
        colour: index % 2 ? CREAM : WOOL,
      });
    }
  };
  const stripes = 20;
  for (let index = 0; index < stripes; index++) {
    const from = (index / stripes) * TURN;
    part.add(
      'cloth',
      tube(
        Array.from({ length: 4 }, (_, step) =>
          round(from + (step / 3) * (TURN / stripes), neck, 0.74),
        ),
        0.17,
        detail,
      ),
      { colour: index % 2 ? CREAM : WOOL },
    );
  }
  tail(part, 0.62, 0.13);
  // The woolly hat, ribbed, with a bobble.
  const hat = new Part();
  const ribs = pick(detail, 72, 36, 14);
  const bands = pick(detail, 6, 6, 3);
  for (let band = 0; band < bands; band++) {
    hat.add(
      'cloth',
      sheet(ribs, pick(detail, 3, 2, 1), (u, v) => {
        const rise = ((band + v) / bands) * (Math.PI / 2);
        const wave = detail < 2 ? 0.018 * Math.cos(u * TURN * 24) : 0;
        return round(u * TURN, (0.98 + wave) * Math.cos(rise), 1.82 + Math.sin(rise) * 0.86);
      }),
      { colour: band % 2 ? CREAM : WOOL },
    );
  }
  hat.add('cloth', new TorusGeometry(0.97, 0.15, pick(detail, 10, 7, 4), ribs), {
    at: [0, 1.86, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: CREAM,
  });
  bulbRing(hat, 1.12, 1.86, 24, 0.045, detail);
  part.join(hat);
  part.add('cloth', new SphereGeometry(0.27, pick(detail, 20, 12, 7), pick(detail, 14, 8, 5)), {
    at: [0, 2.82, 0],
    colour: CREAM,
  });
  // The swimming ring that the seats sit on.
  for (let stripe = 0; stripe < 14; stripe++) {
    part.add(
      'gloss',
      new TorusGeometry(2.32, 0.36, pick(detail, 16, 9, 5), pick(detail, 6, 3, 1), TURN / 14),
      {
        at: [0, -1.22, 0],
        turn: [Math.PI / 2, 0, (stripe * TURN) / 14],
        colour: stripe % 2 ? WHITE : ORANGE,
      },
    );
  }
  around(14, (angle) => {
    const at = angle + TURN / 28;
    bar(part, 'metal', round(at, 1.45, -0.72), round(at, 2.15, -0.98), 0.05, PAINT.steel, detail);
    part.add('gloss', rounded([0.4, 0.2, 0.36], 0.05, detail), {
      at: round(at, 2.52, -0.9),
      turn: [0, at, 0],
      colour: COAT,
    });
    put(
      part,
      chair({ shell: WOOL, pad: CREAM, trim: COAT, bar: 'harness', high: 1.0 }, detail),
      round(at, 2.55, -0.75),
      at + Math.PI,
    );
    if (detail < 2)
      part.add('bulb', new SphereGeometry(0.055, 8, 6), {
        at: round(angle, 2.69, -1.22),
        colour: PAINT.bulb,
      });
  });
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  ram: ram(detail),
  doll: doll(detail),
})) satisfies ModelSource;
