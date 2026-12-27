import { Color, SphereGeometry } from 'three';
import { lathe, sheet } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { GOLDEN, TURN, making } from '../kit/shows.ts';
import type { Point } from '../kit/shows.ts';
import { MOON_DUST, heap, rubble } from '../kit/zones.ts';

/** A stalk that climbs, bends over, and curls up at its end like the horn of a snail. */
function curl(reach: number, high: number, tight: number): Point[] {
  const path: Point[] = [
    [0, 0, 0],
    [0, high * 0.35, reach * 0.06],
    [0, high * 0.72, reach * 0.22],
  ];
  const centre = [high * 0.8, reach * 0.22 + tight] as const;
  for (let step = 0; step <= 11; step++) {
    const share = step / 11;
    const angle = -Math.PI / 2 + share * TURN * 1.35;
    const out = tight * (1 - share * 0.72);
    path.push([0, centre[0] + Math.cos(angle) * out + 0.02, centre[1] + Math.sin(angle) * out]);
  }
  return path;
}

/** A thick leaf that arches out, purple underneath, with a row of glowing spots along it. */
function leaf(part: Part, angle: number, reach: number, high: number, detail: Detail): void {
  const single = new Part();
  const [rows, across] = [pick(detail, 14, 7, 3), pick(detail, 6, 4, 2)];
  const centre = (v: number): readonly [number, number] => [
    high * Math.sin(v * Math.PI * 0.78) - high * 0.1 * v,
    0.12 + reach * v,
  ];
  const at = (u: number, v: number): Point => {
    const wide = 0.3 * Math.sin(Math.PI * (0.12 + 0.88 * v)) ** 0.8;
    const side = u * 2 - 1;
    const [y, z] = centre(v);
    // Frilled along both edges, and folded down the middle.
    const frill = detail === 2 ? 0 : Math.sin(v * 26) * 0.035 * side * side;
    return [side * wide, y + Math.abs(side) * wide * 0.45 + frill, z];
  };
  for (const flip of [true, false])
    single.add('gloss', sheet(across, rows, at, flip), {
      colour: (x) => {
        const tone = new Color(flip ? '#17a08d' : '#7a3fb0');
        return tone.lerp(new Color(flip ? '#8ff0b4' : '#b06be0'), Math.min(1, Math.abs(x) * 3.4));
      },
    });
  if (detail === 0)
    for (let spot = 0; spot < 5; spot++) {
      const [y, z] = centre(0.28 + spot * 0.13);
      single.add('glow', new SphereGeometry(0.034 - spot * 0.003, 9, 6), {
        at: [0, y + 0.012, z],
        size: [1, 0.55, 1],
        colour: '#ffe86a',
      });
    }
  part.join(single, { turn: [0, angle, 0], at: [0, 0.1, 0] });
}

/** The flower in the middle: a striped jug with thick lips, and three eyes that look about. */
const flower = (detail: Detail): Part =>
  making((part) => {
    const sides = pick(detail, 32, 18, 9);
    const jug = [
      [0.08, 0],
      [0.26, 0.1],
      [0.37, 0.34],
      [0.36, 0.6],
      [0.26, 0.86],
      [0.24, 0.98],
      [0.34, 1.12],
    ] as const;
    part.add('gloss', lathe(jug, sides), {
      colour: (x, y, z) => {
        const stripe = Math.sin(Math.atan2(x, z) * 8) > 0.15;
        return new Color(stripe ? '#e0489a' : '#8d2f9e').multiplyScalar(0.75 + y * 0.32);
      },
    });
    part.add(
      'gloss',
      lathe(
        [
          [0.33, 1.1],
          [0.42, 1.12],
          [0.44, 1.17],
          [0.38, 1.21],
          [0.29, 1.17],
          [0.24, 1.02],
        ],
        sides,
      ),
      { colour: '#ffb13d' },
    );
    part.add(
      'glow',
      lathe(
        [
          [0.25, 1.06],
          [0, 1.1],
        ],
        sides,
      ),
      { colour: '#fff08a' },
    );
    // Three stalks with eyes grow out of the jug.
    for (const [index, [angle, tall, size]] of (
      [
        [0.25, 0.62, 0.15],
        [2.4, 0.45, 0.12],
        [-1.8, 0.38, 0.115],
      ] as const
    ).entries()) {
      const top: Point = [Math.sin(angle) * 0.26, 1.08 + tall, Math.cos(angle) * 0.26];
      part.add(
        'gloss',
        sweep({
          path: [
            [Math.sin(angle) * 0.08, 1.05, Math.cos(angle) * 0.08],
            [Math.sin(angle) * 0.06, 1.05 + tall * 0.5, Math.cos(angle) * 0.06],
            top,
          ],
          rows: pick(detail, 9, 5, 2),
          sides: pick(detail, 9, 6, 4),
          radius: (along) => 0.042 - along * 0.012,
        }),
        { colour: '#5fd08a' },
      );
      const ball = [pick(detail, 20, 11, 6), pick(detail, 14, 8, 4)] as const;
      part.add('gloss', new SphereGeometry(size, ...ball), { at: top, colour: '#fbfbf4' });
      if (detail === 2) continue;
      const look = 0.15 + index * 0.35 * (index === 1 ? 1 : -1);
      const out = (far: number): Point => [
        top[0] + Math.sin(look) * far,
        top[1] + 0.02,
        top[2] + Math.cos(look) * far,
      ];
      part.add('glow', new SphereGeometry(size * 0.56, 12, 8), {
        at: out(size * 0.55),
        colour: '#38c7ff',
      });
      part.add('gloss', new SphereGeometry(size * 0.32, 10, 7), {
        at: out(size * 0.86),
        colour: '#0b1020',
      });
    }
  });

function plant(detail: Detail): Part {
  const part = new Part();
  heap(part, [1.28, 0.2, 1.24], MOON_DUST, detail);
  for (let index = 0; index < 7; index++)
    leaf(part, index * GOLDEN + 0.5, 0.92 + (index % 3) * 0.1, 0.5 + (index % 2) * 0.24, detail);
  part.join(flower(detail), { at: [0, 0.14, 0.1], size: 1.12 });
  const stalks = [
    { angle: 2.5, reach: 0.9, high: 2.9, tight: 0.3 },
    { angle: -2.3, reach: 1.1, high: 2.2, tight: 0.25 },
    { angle: 1.35, reach: 1.3, high: 1.7, tight: 0.2 },
  ];
  for (const { angle, reach, high, tight } of stalks) {
    const path = curl(reach, high, tight);
    const stalk = making((single) => {
      single.add(
        'gloss',
        sweep({
          path,
          rows: pick(detail, 58, 28, 12),
          sides: pick(detail, 12, 7, 4),
          radius: (along) => 0.085 * (1 - along * 0.72),
        }),
        {
          colour: (_, y) => new Color('#5a2f9a').lerp(new Color('#35c7a0'), Math.min(1, y / high)),
        },
      );
      // A lamp hangs in the middle of the curl.
      const end = path.at(-1) as Point;
      single.add(
        'glow',
        new SphereGeometry(tight * 0.36, pick(detail, 16, 9, 5), pick(detail, 11, 7, 4)),
        {
          at: end,
          colour: '#ffb84a',
        },
      );
      if (detail > 0) return;
      for (let spot = 0; spot < 7; spot++) {
        const [, y, z] = path[Math.min(path.length - 1, 1 + spot)] as Point;
        for (const side of [-1, 1])
          single.add('glow', new SphereGeometry(0.02, 7, 5), {
            at: [side * (0.078 - spot * 0.005), y, z],
            colour: '#8affd8',
          });
      }
    });
    part.join(stalk, {
      at: [Math.sin(angle) * 0.22, 0.08, Math.cos(angle) * 0.22],
      turn: [0, angle, 0],
    });
  }
  rubble(
    part,
    [
      [1.02, 0.45, 0.1],
      [-1.0, 0.55, 0.12],
      [0.2, 1.12, 0.07],
      [-0.5, -1.05, 0.1],
    ],
    ['#8d88a2', '#a8a3ba'],
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: plant(detail) }),
  shading: 0.4,
} satisfies ModelSource;
