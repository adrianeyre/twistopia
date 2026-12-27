import { Color, Vector3 } from 'three';
import { lathe, sheet } from '../kit/fairground.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { Blades, choose, spread } from '../kit/plants.ts';

interface Ring {
  readonly out: number;
  readonly count: number;
  readonly petals: number;
  readonly size: number;
  readonly height: number;
  readonly colour: string;
  readonly eye: string;
}

/** Rings of flowers, from the edge to the middle. */
const RINGS: readonly Ring[] = [
  { out: 1.0, count: 27, petals: 6, size: 0.085, height: 0.05, colour: '#f3bd35', eye: '#a8571d' },
  { out: 0.78, count: 20, petals: 6, size: 0.09, height: 0.07, colour: '#d8352f', eye: '#f2bf3a' },
  { out: 0.55, count: 14, petals: 7, size: 0.095, height: 0.08, colour: '#fbf4e4', eye: '#f2bf3a' },
  { out: 0.33, count: 9, petals: 6, size: 0.09, height: 0.08, colour: '#7d5cc6', eye: '#f7e08a' },
  { out: 0.12, count: 4, petals: 7, size: 0.11, height: 0.1, colour: '#e76ba0', eye: '#fbe7a0' },
];
const GREENS = ['#4d8a3b', '#5f9d45', '#417a36'];

const mound = (out: number) => 0.21 + 0.17 * (1 - (out / 1.12) ** 2);
const slope = (angle: number, out: number) =>
  new Vector3(Math.sin(angle) * out * 0.55, 1, Math.cos(angle) * out * 0.55).normalize();

/** The outline of one kerb stone, from the ground outside to the soil inside. */
const KERB = {
  full: [
    [1.33, 0],
    [1.335, 0.17],
    [1.315, 0.205],
    [1.28, 0.22],
    [1.17, 0.22],
    [1.14, 0.2],
    [1.13, 0.1],
  ],
  plain: [
    [1.33, 0],
    [1.33, 0.2],
    [1.29, 0.22],
    [1.13, 0.22],
    [1.13, 0.1],
  ],
  far: [
    [1.33, 0],
    [1.31, 0.22],
    [1.1, 0.22],
  ],
} as const;

function kerb(part: Part, detail: Detail): void {
  if (detail === 2) {
    part.add('matte', lathe(KERB.far, 14), { colour: '#bdb5a5' });
    return;
  }
  // Mortar shows in the joints between the stones.
  part.add(
    'matte',
    lathe(
      [
        [1.31, 0],
        [1.31, 0.17],
        [1.28, 0.195],
        [1.14, 0.195],
      ],
      pick(detail, 40, 20, 0),
    ),
    { colour: '#857d70' },
  );
  const outline = detail === 0 ? KERB.full : KERB.plain;
  const stones = 20;
  const gap = 0.016;
  for (let index = 0; index < stones; index++) {
    const from = (index / stones) * Math.PI * 2 + gap / 2;
    const wide = (Math.PI * 2) / stones - gap;
    const last = outline.length - 1;
    const place = (u: number, v: number, pinch = 0): [number, number, number] => {
      const [radius, y] = outline[Math.round(v * last)] as readonly [number, number];
      const angle = from + wide * (pinch + u * (1 - pinch * 2));
      return [Math.sin(angle) * radius, y, Math.cos(angle) * radius];
    };
    const tone = new Color(choose(['#c3bbab', '#b7ae9d', '#cdc5b5', '#bab4a8'])).getStyle();
    part.add('matte', sheet(pick(detail, 3, 2, 0), last, place), { colour: tone, vary: 0.05 });
    // The ends of each stone, which close the joints.
    for (const end of [0, 1]) {
      part.add(
        'matte',
        sheet(
          1,
          last,
          (u, v) => {
            const [x, y, z] = place(end, v);
            return u === 0 ? [x, y, z] : [x * 0.99, Math.min(y, 0.1), z * 0.99];
          },
          end === 0,
        ),
        { colour: tone },
      );
    }
  }
}

function bed(detail: Detail): Part {
  const part = new Part();
  kerb(part, detail);
  if (detail === 2) {
    part.add(
      'leaf',
      lathe(
        [
          [1.12, mound(1.12) - 0.02],
          [0.6, mound(0.6) + 0.04],
          [0, mound(0) + 0.05],
        ],
        14,
      ),
      { colour: '#4a7d38' },
    );
    // One tile of colour stands for a few flowers.
    const heads = new Blades();
    RINGS.forEach(({ out, count, colour }, ring) => {
      const shown = Math.ceil(count * 0.6);
      const wide = (Math.PI / shown) * 0.86;
      for (let index = 0; index < shown; index++) {
        const middle = ((index + ring * 0.5) / shown) * Math.PI * 2;
        const corner = (turn: number, away: number) => {
          const far = Math.max(0.01, out + away);
          return new Vector3(
            Math.sin(middle + turn * wide) * far,
            mound(far) + 0.09,
            Math.cos(middle + turn * wide) * far,
          );
        };
        const points = [corner(0, 0.1), corner(1, 0), corner(0, -0.1), corner(-1, 0)] as const;
        const up = slope(middle, out);
        heads.triangle([points[0], points[1], points[2]], up, colour);
        heads.triangle([points[0], points[2], points[3]], up, colour);
      }
    });
    part.add('matte', heads.geometry());
    return part;
  }
  part.add(
    'leaf',
    lathe(
      [1.14, 0.95, 0.7, 0.4, 0].map((out) => [out, mound(out) - 0.02] as const),
      pick(detail, 28, 16, 0),
    ),
    { colour: '#3a5a2b' },
  );

  const leaves = new Blades();
  const plants = pick(detail, 330, 110, 0);
  for (let index = 0; index < plants; index++) {
    const out = Math.sqrt((index + 0.5) / plants) * 1.08;
    const angle = index * 2.39996;
    const base = new Vector3(Math.sin(angle) * out, mound(out) - 0.03, Math.cos(angle) * out);
    const lean = random() * Math.PI * 2;
    const length = pick(detail, 0.13, 0.2, 0) * spread(0.8, 1.2);
    const facing = slope(angle, out);
    leaves.add({
      base,
      tip: base
        .clone()
        .add(
          new Vector3(
            Math.sin(lean) * length * 0.75,
            length * spread(0.35, 0.75),
            Math.cos(lean) * length * 0.75,
          ),
        ),
      width: length * 0.5,
      facing,
      colour: new Color(choose(GREENS)).multiplyScalar(spread(0.8, 1.1)),
      lift: length * 0.12,
    });
  }
  part.add('leaf', leaves.geometry());

  const flowers = new Blades();
  RINGS.forEach(({ out, count, petals, size, height, colour, eye }, ring) => {
    const shown = detail === 0 ? count : Math.ceil(count * 0.75);
    for (let index = 0; index < shown; index++) {
      const angle = ((index + ring * 0.5 + spread(-0.15, 0.15)) / shown) * Math.PI * 2;
      const place = out + spread(-0.035, 0.035);
      const up = slope(angle, place * 1.4)
        .add(new Vector3(spread(-0.2, 0.2), 0, spread(-0.2, 0.2)))
        .normalize();
      flowers.bloom(
        new Vector3(
          Math.sin(angle) * place,
          mound(place) + height + spread(-0.015, 0.02),
          Math.cos(angle) * place,
        ),
        up,
        size * (detail === 0 ? 1.06 : 1.16) * spread(0.92, 1.1),
        detail === 0 ? petals : 5,
        colour,
        eye,
      );
    }
  });
  part.add('matte', flowers.geometry());
  return part;
}

export default {
  build: (detail) => ({ static: bed(detail) }),
  shading: 0.45,
} satisfies ModelSource;
