import {
  BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PAINT, lathe, rounded, sheet, tube } from './fairground.ts';
import { Part, pick, random } from './part.ts';
import type { Detail } from './part.ts';
import { polygon } from './buildings.ts';
import { crisp } from './plants.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from './sculpt.ts';

/** Prizes, balloons, hats and gifts: things that people carry for the rest of the day. */

type Point = [number, number, number];

export const eyes = (part: Part, at: Point, size: number, detail: Detail): void => {
  if (detail === 2) return;
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(size, pick(detail, 10, 6, 0), pick(detail, 8, 5, 0)), {
      at: [at[0] * side, at[1], at[2]],
      colour: '#17120f',
    });
    if (detail === 0) {
      part.add('gloss', new SphereGeometry(size * 0.35, 6, 4), {
        at: [at[0] * side - size * 0.25, at[1] + size * 0.4, at[2] - size * 0.8],
        colour: '#ffffff',
      });
    }
  }
};

/** A plump cuddly duck that faces -Z, with its middle at the origin. About 24 cm tall. */
export function cuddlyDuck(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.0075, 0.014, 0.032);
  const body = blend(
    0.03,
    egg([0, -0.02, 0.005], [0.074, 0.066, 0.084]),
    egg([0, 0.03, 0.082], [0.026, 0.02, 0.034]),
    ball([0, 0.082, -0.03], 0.053),
    mirrored(egg([0.068, -0.012, 0.012], [0.02, 0.038, 0.052])),
    // A tuft on top.
    limb([0, 0.13, -0.026], [0.006, 0.155, -0.012], 0.01, 0.005),
  );
  part.add(
    'matte',
    sculpt(body, [-0.12, -0.11, -0.12], [0.12, 0.18, 0.15], cell, (x, y) =>
      y < -0.05 ? '#f0b422' : Math.abs(x) > 0.078 ? '#efae1c' : '#fbcb35',
    ),
  );
  const beak = blend(
    0.012,
    egg([0, 0.076, -0.09], [0.03, 0.0085, 0.028]),
    egg([0, 0.066, -0.084], [0.022, 0.006, 0.02]),
  );
  part.add(
    'matte',
    sculpt(beak, [-0.045, 0.045, -0.13], [0.045, 0.1, -0.05], cell * 0.7, () => '#ee7b22'),
  );
  for (const side of [-1, 1]) {
    part.add('matte', new SphereGeometry(0.03, pick(detail, 12, 7, 5), pick(detail, 8, 5, 3)), {
      at: [side * 0.036, -0.08, -0.058],
      size: [0.85, 0.42, 1.25],
      colour: '#ee7b22',
    });
  }
  eyes(part, [0.024, 0.098, -0.071], 0.0085, detail);
  if (detail === 2) return part;
  // A ribbon round its neck, tied in a bow.
  part.add(
    'cloth',
    new TorusGeometry(0.047, 0.0075, pick(detail, 7, 4, 0), pick(detail, 24, 12, 0)),
    {
      at: [0, 0.036, -0.02],
      turn: [Math.PI / 2 - 0.25, 0, 0],
      colour: '#2f73c4',
    },
  );
  for (const side of [-1, 1]) {
    part.add('cloth', new SphereGeometry(0.017, pick(detail, 10, 6, 0), pick(detail, 8, 4, 0)), {
      at: [side * 0.018, 0.027, -0.07],
      size: [1, 0.72, 0.4],
      turn: [0, 0, side * 0.35],
      colour: '#2f73c4',
    });
  }
  return part;
}

/** A round-eared toy bear with a star on its tummy. It faces -Z, with its middle at the origin. */
export function cuddlyBear(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.0075, 0.014, 0.034);
  const [fur, cream] = ['#8fb7d9', '#f3ead6'];
  const body = blend(
    0.02,
    egg([0, -0.035, 0], [0.066, 0.07, 0.058]),
    ball([0, 0.078, -0.006], 0.058),
    mirrored(ball([0.047, 0.127, 0.002], 0.021)),
    mirrored(limb([0.05, 0.0, -0.012], [0.086, -0.045, -0.05], 0.02, 0.019)),
    mirrored(limb([0.034, -0.088, -0.012], [0.052, -0.1, -0.07], 0.026, 0.024)),
  );
  part.add(
    'matte',
    sculpt(body, [-0.13, -0.15, -0.12], [0.13, 0.17, 0.08], cell, (x, y, z) => {
      // The soles of its feet and the insides of its ears.
      if (y < -0.07 && z < -0.082) return cream;
      if (Math.abs(x) > 0.036 && y > 0.118 && z < -0.012) return cream;
      return fur;
    }),
  );
  part.add('matte', new SphereGeometry(0.026, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
    at: [0, 0.062, -0.054],
    size: [1.1, 0.82, 0.8],
    colour: cream,
  });
  if (detail === 2) return part;
  part.add('gloss', new SphereGeometry(0.008, 8, 6), {
    at: [0, 0.071, -0.075],
    size: [1.3, 0.9, 0.8],
    colour: '#2a1d1a',
  });
  eyes(part, [0.021, 0.093, -0.058], 0.0072, detail);
  // A gold star, sewn on.
  const star = Array.from({ length: 10 }, (_, index): readonly [number, number] => {
    const angle = (index / 10) * Math.PI * 2;
    const out = index % 2 ? 0.013 : 0.031;
    return [Math.sin(angle) * out, Math.cos(angle) * out];
  });
  part.add('gold', new ExtrudeGeometry(polygon(star), { depth: 0.004, bevelEnabled: false }), {
    at: [0, -0.022, -0.062],
    turn: [-0.12, 0, 0],
    colour: PAINT.gold,
  });
  return part;
}

/** A long-armed toy monkey in a red waistcoat that faces -Z. */
export function toyMonkey(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.0075, 0.014, 0.034);
  const [fur, tan] = ['#7a4a2a', '#e8bf8e'];
  const body = blend(
    0.018,
    egg([0, -0.03, 0], [0.05, 0.066, 0.045]),
    ball([0, 0.078, -0.004], 0.054),
    mirrored(egg([0.058, 0.085, 0.002], [0.02, 0.022, 0.01])),
    // Arms that reach round for a cuddle, and dangling legs.
    mirrored(limb([0.042, 0.005, -0.006], [0.075, -0.03, -0.06], 0.017, 0.014)),
    mirrored(limb([0.075, -0.03, -0.06], [0.03, -0.012, -0.085], 0.014, 0.014)),
    mirrored(limb([0.028, -0.078, -0.01], [0.046, -0.105, -0.075], 0.019, 0.015)),
    mirrored(ball([0.047, -0.1, -0.09], 0.019)),
  );
  part.add(
    'matte',
    sculpt(body, [-0.115, -0.15, -0.14], [0.115, 0.15, 0.08], cell, (x, y, z) => {
      if (Math.abs(x) > 0.05 && y > 0.06 && z < 0) return tan;
      if (y < -0.085 && z < -0.08) return tan;
      return y > 0.12 ? '#6a3f23' : fur;
    }),
  );
  const face = blend(
    0.012,
    mirrored(ball([0.017, 0.092, -0.042], 0.021)),
    egg([0, 0.064, -0.05], [0.031, 0.022, 0.022]),
  );
  part.add(
    'matte',
    sculpt(face, [-0.05, 0.03, -0.09], [0.05, 0.125, -0.01], cell * 0.8, () => tan),
  );
  eyes(part, [0.016, 0.096, -0.063], 0.0068, detail);
  // The waistcoat is a little larger than the body under it, and open at the front.
  part.add(
    'cloth',
    sheet(pick(detail, 18, 10, 6), pick(detail, 5, 2, 1), (u, v) => {
      const angle = 0.42 + u * (Math.PI * 2 - 0.84) + Math.PI;
      const y = -0.075 + v * 0.095;
      const wide = 0.052 * Math.sqrt(Math.max(0.05, 1 - ((y + 0.03) / 0.078) ** 2)) + 0.006;
      return [Math.sin(angle) * wide * 1.05, y, Math.cos(angle) * wide * 0.96];
    }),
    { colour: PAINT.red },
  );
  if (detail === 2) return part;
  part.add(
    'matte',
    tube(
      [
        [0, -0.06, 0.04],
        [0.01, -0.09, 0.09],
        [0.03, -0.05, 0.13],
        [0.02, 0.0, 0.12],
        [0.0, -0.005, 0.095],
      ],
      0.0085,
      detail,
    ),
    { colour: fur },
  );
  part.add('gloss', new TorusGeometry(0.012, 0.0022, 4, 10, Math.PI), {
    at: [0, 0.058, -0.071],
    turn: [0, 0, Math.PI],
    colour: '#5a2f1c',
  });
  // A small fez with a tassel.
  part.add('cloth', new CylinderGeometry(0.02, 0.026, 0.032, pick(detail, 16, 8, 0)), {
    at: [0.008, 0.14, 0],
    turn: [0, 0, -0.18],
    colour: PAINT.red,
  });
  part.add('gold', new SphereGeometry(0.006, 6, 5), { at: [0.012, 0.158, 0], colour: PAINT.gold });
  return part;
}

/** Height of the middle of a balloon above the hand that holds its string. */
const UP = 1.42;

const string = (part: Part, detail: Detail, top: number): void => {
  part.add(
    'matte',
    tube(
      [
        [0, -0.03, 0],
        [0.02, top * 0.3, 0.012],
        [-0.012, top * 0.68, -0.006],
        [0, top, 0],
      ],
      pick(detail, 0.0032, 0.0045, 0.008),
      2,
    ),
    { colour: '#f4f0e6' },
  );
};

/** One round balloon with its knot. The middle of the balloon is at the origin. */
export function roundBalloon(part: Part, colour: string, size: number, at: Point, detail: Detail) {
  const rows = pick(detail, 16, 9, 5);
  const profile = Array.from({ length: rows + 1 }, (_, index) => {
    const angle = (index / rows) * Math.PI;
    // Rounder at the top, and drawn in towards the knot.
    const y = -Math.cos(angle);
    return [Math.sin(angle) * (1 - Math.max(0, -y) ** 3 * 0.32), y * (y < 0 ? 1.2 : 1.03)] as const;
  });
  part.add('gloss', lathe(profile, pick(detail, 22, 12, 7)), { at, size, colour });
  if (detail === 2) return;
  part.add('gloss', new CylinderGeometry(0.1, 0.16, 0.14, pick(detail, 8, 5, 0)), {
    at: [at[0], at[1] - size * 1.26, at[2]],
    size,
    colour,
  });
}

/** A cushion in the shape of an outline, like a foil balloon. The outline runs clockwise. */
function foil(
  outline: (share: number) => readonly [number, number],
  puff: number,
  detail: Detail,
): BufferGeometry {
  const around = pick(detail, 60, 30, 15);
  const rings = pick(detail, 7, 4, 2);
  const side = (face: number) =>
    sheet(
      around,
      rings,
      (u, v) => {
        const [x, y] = outline(u);
        return [x * v, y * v, face * puff * Math.sqrt(1 - v ** 2.4)];
      },
      face < 0,
    );
  // Both sides become one shape, which keeps the seam closed.
  const points = [side(1), side(-1)].flatMap((face) => {
    const position = face.toNonIndexed().getAttribute('position');
    return Array.from({ length: position.count }, (_, index) =>
      new Vector3().fromBufferAttribute(position, index),
    );
  });
  const joined = mergeVertices(new BufferGeometry().setFromPoints(points), 1e-5);
  joined.computeVertexNormals();
  return joined;
}

/** The kinds of balloon that people carry. Each floats above the hand on a string. */
export const BALLOONS: readonly ((detail: Detail) => Part)[] = [
  (detail) => {
    const part = new Part();
    roundBalloon(part, '#d8342c', 0.17, [0, UP, 0], detail);
    string(part, detail, UP - 0.2);
    return part;
  },
  (detail) => {
    const part = new Part();
    const heart = (share: number) => {
      const t = share * Math.PI * 2;
      const y =
        13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5;
      return [Math.sin(t) ** 3 * 0.18, y * 0.0112] as const;
    };
    part.add('gloss', foil(heart, 0.075, detail), { at: [0, UP, 0], colour: '#f0609c' });
    string(part, detail, UP - 0.16);
    return part;
  },
  (detail) => {
    const part = new Part();
    roundBalloon(part, '#2c7fd0', 0.17, [0, UP + 0.03, 0], detail);
    string(part, detail, UP - 0.17);
    return part;
  },
  (detail) => {
    const part = new Part();
    const star = (share: number) => {
      // Straight from each point to the next inner corner, and only a little rounded.
      const place = Math.abs(((share * 5 + 0.5) % 1) - 0.5) * 2;
      const angle = share * Math.PI * 2;
      const radius = 0.2 - 0.098 * place ** 0.82;
      return [Math.sin(angle) * radius, Math.cos(angle) * radius] as const;
    };
    part.add('gold', foil(star, 0.07, detail), { at: [0, UP + 0.02, 0], colour: '#f2c230' });
    string(part, detail, UP - 0.1);
    return part;
  },
  (detail) => {
    const part = new Part();
    roundBalloon(part, '#3fa65a', 0.16, [0, UP, 0], detail);
    string(part, detail, UP - 0.19);
    return part;
  },
];

/** The rim of every hat, at the height where it sits on a head. */
export const BROW = 0.172;

const turned = (points: readonly (readonly [number, number])[], detail: Detail): LatheGeometry =>
  lathe(detail === 2 ? points : crisp(points, 0.004), pick(detail, 32, 16, 9));

/** The kinds of hat that people wear. The top of the neck is at the origin, and -Z is the front. */
export const HATS: readonly ((detail: Detail) => Part)[] = [
  // A straw boater.
  (detail) => {
    const part = new Part();
    part.add(
      'matte',
      turned(
        [
          [0.114, BROW],
          [0.19, BROW],
          [0.19, BROW + 0.009],
          [0.12, BROW + 0.01],
          [0.116, BROW + 0.085],
          [0, BROW + 0.088],
        ],
        detail,
      ),
      { colour: '#e6c98a' },
    );
    part.add(
      'cloth',
      new CylinderGeometry(0.1195, 0.122, 0.036, pick(detail, 32, 16, 9), 1, true),
      {
        at: [0, BROW + 0.03, 0],
        colour: PAINT.red,
      },
    );
    if (detail < 2) {
      for (const [index, radius] of [0.03, 0.06, 0.09, 0.14, 0.165].entries()) {
        part.add('matte', new TorusGeometry(radius, 0.0022, 3, pick(detail, 26, 14, 0)), {
          at: [0, index < 3 ? BROW + 0.0885 : BROW + 0.0098, 0],
          turn: [Math.PI / 2, 0, 0],
          colour: '#c9a45c',
        });
      }
    }
    return part;
  },
  // A party hat with a pompom.
  (detail) => {
    const part = new Part();
    const stripes = pick(detail, 9, 6, 3);
    for (let stripe = 0; stripe < stripes; stripe++) {
      const [from, to] = [stripe / stripes, (stripe + 1) / stripes];
      const at = (share: number) => [0.1 * (1 - share) + 0.004, 0.215 + share * 0.25] as const;
      part.add('gloss', lathe([at(from), at(to)], pick(detail, 26, 13, 8)), {
        at: [0, 0, 0.004],
        colour: ['#2f9fb5', '#f7d34a', '#e8568f'][stripe % 3] as string,
      });
    }
    part.add('matte', new SphereGeometry(0.028, pick(detail, 12, 8, 5), pick(detail, 9, 6, 4)), {
      at: [0, 0.472, 0.004],
      colour: '#ffffff',
    });
    if (detail < 2) {
      part.add('matte', new TorusGeometry(0.103, 0.009, 5, pick(detail, 26, 13, 0)), {
        at: [0, 0.217, 0.004],
        turn: [Math.PI / 2, 0, 0],
        colour: '#ffffff',
      });
    }
    return part;
  },
  // A tall top hat.
  (detail) => {
    const part = new Part();
    part.join(topHat(detail, '#5a3f8f', '#f2b632'), { at: [0, BROW, 0], size: 0.118 });
    return part;
  },
  // A jester's cap with three bells.
  (detail) => {
    const part = new Part();
    const colours = ['#c8302a', '#f2c230', '#2f7d47'];
    part.add(
      'cloth',
      turned(
        [
          [0.121, BROW],
          [0.122, BROW + 0.03],
          [0.1, BROW + 0.075],
          [0.05, BROW + 0.105],
          [0, BROW + 0.112],
        ],
        detail,
      ),
      {
        colour: (x, _y, z) =>
          colours[Math.floor(((Math.atan2(x, z) + Math.PI) / (Math.PI * 2)) * 2.999)] as string,
      },
    );
    colours.forEach((colour, index) => {
      const angle = (index / 3) * Math.PI * 2 + Math.PI;
      const at = (out: number, y: number): Point => [
        Math.sin(angle) * out,
        BROW + y,
        Math.cos(angle) * out,
      ];
      const path = [at(0.03, 0.07), at(0.09, 0.15), at(0.165, 0.15), at(0.2, 0.075)];
      [0.05, 0.036, 0.02].forEach((radius, piece) => {
        part.add(
          'cloth',
          tube([path[piece] as Point, path[piece + 1] as Point], radius, detail === 0 ? 1 : 2),
          { colour },
        );
        part.add(
          'cloth',
          new SphereGeometry(radius, pick(detail, 12, 7, 5), pick(detail, 8, 5, 3)),
          {
            at: path[piece + 1] as Point,
            colour,
          },
        );
      });
      part.add('gold', new SphereGeometry(0.021, pick(detail, 10, 6, 4), pick(detail, 8, 5, 3)), {
        at: at(0.208, 0.05),
        colour: PAINT.gold,
      });
    });
    return part;
  },
  // A wide sun hat with a flower.
  (detail) => {
    const part = new Part();
    part.add(
      'cloth',
      sheet(pick(detail, 40, 20, 10), pick(detail, 8, 4, 2), (u, v) => {
        const angle = u * Math.PI * 2;
        const out = 0.112 + v * 0.13;
        const wave = Math.sin(angle * 3 + 0.6) * 0.022 * v * v;
        return [Math.sin(angle) * out, BROW + 0.012 - v * 0.03 + wave, Math.cos(angle) * out];
      }),
      { colour: '#f0e2ba' },
    );
    part.add(
      'cloth',
      turned(
        [
          [0.114, BROW + 0.01],
          [0.118, BROW + 0.05],
          [0.095, BROW + 0.1],
          [0.045, BROW + 0.122],
          [0, BROW + 0.124],
        ],
        detail,
      ),
      { colour: '#f3e7c4' },
    );
    part.add(
      'cloth',
      new CylinderGeometry(0.1185, 0.1175, 0.03, pick(detail, 32, 16, 9), 1, true),
      {
        at: [0, BROW + 0.035, 0],
        colour: '#3a94a6',
      },
    );
    if (detail < 2) {
      for (let petal = 0; petal < 6; petal++) {
        const angle = (petal / 6) * Math.PI * 2;
        part.add('cloth', new SphereGeometry(0.017, pick(detail, 8, 5, 0), pick(detail, 6, 4, 0)), {
          at: [0.121, BROW + 0.04 + Math.sin(angle) * 0.02, Math.cos(angle) * 0.02],
          size: [0.4, 1, 1],
          colour: '#e8568f',
        });
      }
      part.add('gold', new SphereGeometry(0.01, 8, 6), {
        at: [0.128, BROW + 0.04, 0],
        colour: '#f2c230',
      });
    }
    return part;
  },
];

/** A top hat whose crown has a radius of 1 at the brim, which is at the origin. */
export function topHat(detail: Detail, cloth: string, band: string): Part {
  const part = new Part();
  const sides = pick(detail, 36, 18, 10);
  part.add(
    'cloth',
    lathe(
      detail === 2
        ? [
            [1, 0],
            [1.6, 0.12],
            [1.02, 0.05],
            [1.12, 1.6],
            [0, 1.6],
          ]
        : crisp(
            [
              [0.98, 0],
              [1.36, 0.0],
              [1.62, 0.14],
              [1.64, 0.2],
              [1.36, 0.07],
              [1.04, 0.07],
              [0.98, 0.7],
              [1.14, 1.6],
              [1.08, 1.66],
              [0, 1.66],
            ],
            0.03,
          ),
      sides,
    ),
    { colour: cloth },
  );
  part.add('cloth', new CylinderGeometry(1.015, 1.055, 0.34, sides, 1, true), {
    at: [0, 0.26, 0],
    colour: band,
  });
  if (detail < 2) {
    part.add('gold', rounded([0.3, 0.36, 0.06], 0.02, detail), {
      at: [0, 0.26, 1.04],
      colour: PAINT.gold,
    });
    part.add('cloth', rounded([0.18, 0.22, 0.07], 0.02, detail), {
      at: [0, 0.26, 1.045],
      colour: band,
    });
  }
  return part;
}

/** A smart paper bag with something wrapped inside. It hangs from the hand at the origin. */
export function souvenirBag(detail: Detail, colour = '#1f7f86'): Part {
  const part = new Part();
  const [wide, tall, deep] = [0.19, 0.21, 0.085];
  const [top, low] = [-0.085, -0.085 - 0.21];
  part.add('matte', rounded([wide, tall, deep], 0.004, detail), {
    at: [0, (top + low) / 2, 0],
    colour,
  });
  part.box('gold', [wide + 0.002, 0.012, deep + 0.002], {
    at: [0, top - 0.022, 0],
    colour: PAINT.gold,
  });
  part.box('gold', [wide + 0.002, 0.007, deep + 0.002], {
    at: [0, low + 0.022, 0],
    colour: PAINT.gold,
  });
  if (detail === 2) return part;
  // Tissue paper, in crumpled points.
  for (let index = 0; index < 7; index++) {
    part.add('cloth', new CylinderGeometry(0, 0.03, 0.06, 4, 1, true), {
      at: [-0.075 + index * 0.025, top + 0.014, (index % 2 ? 1 : -1) * 0.014],
      turn: [(random() - 0.5) * 0.7, random() * 3, (random() - 0.5) * 0.7],
      colour: index % 2 ? '#f7d9e4' : '#ffffff',
    });
  }
  for (const face of [-1, 1]) {
    part.add(
      'cloth',
      tube(
        [
          [-0.05, top - 0.012, face * 0.043],
          [-0.044, -0.03, face * 0.03],
          [0, 0.002, face * 0.008],
          [0.044, -0.03, face * 0.03],
          [0.05, top - 0.012, face * 0.043],
        ],
        0.0035,
        detail === 0 ? 1 : 2,
      ),
      { colour: '#f6e8c8' },
    );
    // The park's own twist, printed on both sides.
    part.add(
      'gold',
      tube(
        Array.from({ length: 12 }, (_, index): Point => {
          const share = index / 11;
          const angle = share * Math.PI * 3.4;
          const out = 0.008 + 0.034 * share;
          return [
            Math.cos(angle) * out,
            (top + low) / 2 + Math.sin(angle) * out,
            face * (deep / 2 + 0.001),
          ];
        }),
        0.0032,
        2,
      ),
      { colour: PAINT.gold },
    );
  }
  return part;
}
