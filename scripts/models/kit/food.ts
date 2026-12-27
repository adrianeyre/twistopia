import { BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, lathe, rounded, tube } from './fairground.ts';
import { Part, pick } from './part.ts';
import type { Detail } from './part.ts';

/**
 * Things to eat and drink, at the size that a hand holds. The hand is at the origin. Stalls use the
 * same models, much larger, as the sign on the roof.
 */
export function iceCream(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 22, 12, 7);
  part.add(
    'matte',
    lathe(
      [
        [0.004, -0.06],
        [0.034, 0.07],
        [0.038, 0.072],
        [0.038, 0.085],
        [0, 0.085],
      ],
      sides,
    ),
    {
      colour: '#d79a55',
    },
  );
  if (detail === 0) {
    for (let index = 0; index < 8; index++) {
      const angle = (index / 8) * Math.PI * 2;
      for (const way of [-1, 1]) {
        const line = [0, 0.35, 0.7, 1].map((share): [number, number, number] => {
          const radius = 0.006 + 0.029 * share;
          const at = angle + way * share * 0.8;
          return [Math.sin(at) * radius, -0.052 + 0.115 * share, Math.cos(at) * radius];
        });
        part.add('matte', tube(line, 0.0014, 2), { colour: '#a86a30' });
      }
    }
  }
  // Whipped ice cream, in a spiral that gets smaller.
  const turns = 3.4;
  const rows = pick(detail, 64, 26, 9);
  const swirl = Array.from({ length: rows }, (_, index): [number, number, number] => {
    const share = index / (rows - 1);
    const radius = 0.026 * (1 - share) ** 0.8;
    const angle = share * turns * Math.PI * 2;
    return [Math.sin(angle) * radius, 0.092 + share * 0.085, Math.cos(angle) * radius];
  });
  part.add('gloss', tube(swirl, 0.017, detail === 0 ? 1 : 2), { colour: '#fff3da' });
  part.add('gloss', new SphereGeometry(0.03, sides, 8), { at: [0, 0.1, 0], colour: '#fff3da' });
  part.add('gloss', new SphereGeometry(0.012, sides, 8), {
    at: [0, 0.183, 0],
    size: [1, 1.3, 1],
    colour: '#fff3da',
  });
  part.add('gloss', new CylinderGeometry(0.008, 0.008, 0.095, 8), {
    at: [0.026, 0.16, 0.006],
    turn: [0.15, 0, -0.45],
    colour: '#6a3d22',
  });
  return part;
}

export function burger(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 26, 14, 8);
  const layer = (
    points: [number, number][],
    colour: string,
    material: 'gloss' | 'matte' = 'matte',
  ) => part.add(material, lathe(points, sides), { colour });
  layer(
    [
      [0, -0.02],
      [0.05, -0.02],
      [0.056, -0.01],
      [0.055, 0.003],
      [0, 0.003],
    ],
    '#cf8f45',
  );
  layer(
    [
      [0, 0.012],
      [0.058, 0.012],
      [0.061, 0.022],
      [0.058, 0.032],
      [0, 0.032],
    ],
    '#5f3420',
  );
  layer(
    [
      [0.03, 0.043],
      [0.056, 0.043],
      [0.058, 0.048],
      [0.055, 0.053],
      [0, 0.053],
    ],
    '#c8322a',
    'gloss',
  );
  part.add('gloss', new BoxGeometry(0.1, 0.004, 0.1), {
    at: [0, 0.036, 0],
    turn: [0, 0.6, 0],
    colour: '#f4b63a',
  });
  // Frilly lettuce.
  const frill = Array.from(
    { length: pick(detail, 48, 20, 8) },
    (_, index, all = pick(detail, 48, 20, 8)) => {
      const angle = (index / all) * Math.PI * 2;
      return [
        Math.sin(angle) * (0.058 + 0.004 * Math.sin(index * 2.1)),
        0.007 + 0.004 * Math.cos(index * 1.7),
        Math.cos(angle) * (0.058 + 0.004 * Math.sin(index * 2.1)),
      ] as [number, number, number];
    },
  );
  part.add('matte', tube(frill, 0.007, detail === 0 ? 1 : 2, true), { colour: '#6fae3f' });
  layer(
    [
      [0.058, 0.055],
      [0.06, 0.066],
      [0.052, 0.085],
      [0.034, 0.099],
      [0.012, 0.105],
      [0, 0.105],
    ],
    '#d9984b',
    'gloss',
  );
  if (detail === 0) {
    for (let index = 0; index < 34; index++) {
      const angle = index * 2.4;
      const share = Math.sqrt((index + 0.5) / 34) * 0.8;
      part.add('matte', new SphereGeometry(0.0035, 6, 4), {
        at: [
          Math.sin(angle) * share * 0.056,
          0.105 - share ** 2.4 * 0.038,
          Math.cos(angle) * share * 0.056,
        ],
        size: [1, 0.6, 1.6],
        turn: [0, angle, 0],
        colour: '#fbeccb',
      });
    }
  }
  return part;
}

export function drink(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 24, 14, 8);
  // A striped paper cup.
  const height = 0.13;
  const stripes = detail === 2 ? 8 : 16;
  for (let index = 0; index < stripes; index++) {
    part.add(
      'matte',
      new CylinderGeometry(
        0.041,
        0.03,
        height,
        pick(detail, 2, 1, 1),
        1,
        true,
        (index / stripes) * Math.PI * 2,
        (Math.PI * 2) / stripes,
      ),
      { at: [0, 0.01, 0], colour: index % 2 ? PAINT.white : '#2f8fb3' },
    );
  }
  part.add(
    'gloss',
    lathe(
      [
        [0.043, 0.072],
        [0.046, 0.076],
        [0.045, 0.084],
        [0.034, 0.088],
        [0, 0.088],
      ],
      sides,
    ),
    { colour: PAINT.white },
  );
  part.add(
    'matte',
    lathe(
      [
        [0, -0.055],
        [0.03, -0.055],
      ],
      sides,
    ),
    { colour: PAINT.white },
  );
  const straw = [
    [0.004, 0.08, 0],
    [0.012, 0.155, 0],
    [0.03, 0.18, 0.004],
  ] as const;
  for (let index = 0; index < pick(detail, 9, 5, 1); index++) {
    const count = pick(detail, 9, 5, 1);
    const [from, to] = [index / count, (index + 1) / count];
    const at = (share: number): [number, number, number] => {
      const [a, b] = share < 0.75 ? [straw[0], straw[1]] : [straw[1], straw[2]];
      const t = share < 0.75 ? share / 0.75 : (share - 0.75) / 0.25;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    };
    part.add('gloss', tube([at(from), at(to)], 0.0042, detail), {
      colour: index % 2 ? PAINT.white : PAINT.red,
    });
  }
  return part;
}

/** A paper napkin or tray, so that food on a counter does not float. */
export function tray(colour: string, detail: Detail): Part {
  const part = new Part();
  part.add('gloss', rounded([0.42, 0.03, 0.3], 0.012, detail), { colour });
  if (detail === 0)
    part.add('metal', new TorusGeometry(0.02, 0.004, 6, 12), { at: [0, 0.02, 0], colour });
  return part;
}
