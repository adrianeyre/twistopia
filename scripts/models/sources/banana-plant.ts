import { Color, Vector3 } from 'three';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sheet } from '../kit/fairground.ts';
import { Blades, spread, sweep } from '../kit/plants.ts';
import { blend, egg, limb, sculpt } from '../kit/sculpt.ts';
import { pebbles, tufts } from '../kit/wild.ts';

type Point = [number, number, number];
const GREENS = ['#6fae3c', '#5c9c34', '#82bd49'];

interface Leaf {
  readonly from: Point;
  readonly angle: number;
  readonly length: number;
  readonly rise: number;
  readonly fall: number;
}

/** One great leaf. The wind has torn its sides into strips, which hang from a thick stem. */
function leaf(
  part: Part,
  blades: Blades,
  { from, angle, length, rise, fall }: Leaf,
  detail: Detail,
): void {
  const out = new Vector3(Math.sin(angle), 0, Math.cos(angle));
  const side = new Vector3(Math.cos(angle), 0, -Math.sin(angle));
  const at = (share: number): Vector3 =>
    new Vector3(...from)
      .addScaledVector(out, length * (share * 0.86 + share ** 2 * 0.06))
      .add(new Vector3(0, rise * Math.sin(share * Math.PI * 0.68) - fall * share ** 3, 0));
  part.add(
    'leaf',
    sweep({
      path: [0, 0.2, 0.4, 0.6, 0.8, 1].map((share) => at(share).toArray() as Point),
      rows: pick(detail, 14, 7, 4),
      sides: pick(detail, 6, 4, 3),
      radius: (along) => 0.045 * (1 - along * 0.85),
    }),
    { colour: '#b7cf70' },
  );
  const strips = pick(detail, 26, 13, 6);
  const start = 0.2;
  for (const way of [-1, 1]) {
    const droop = spread(0.3, 0.5);
    for (let strip = 0; strip < strips; strip++) {
      const share = start + ((strip + 0.5) / strips) * (1 - start);
      const base = at(share);
      const along = at(Math.min(1, share + 0.04))
        .sub(at(share - 0.04))
        .normalize();
      const inner = (share - start) / (1 - start);
      const wide =
        0.44 *
        Math.min(1, inner * 5 + 0.3) *
        Math.min(1, (1 - inner) * 2.6 + 0.12) *
        spread(0.92, 1.05);
      // A little wider than the gap to the next strip, so that they overlap.
      const half = (1 - start) / strips / 2;
      const step = at(share + half).distanceTo(at(share - half)) * 1.08;
      const reach = side
        .clone()
        .multiplyScalar(way * wide)
        .addScaledVector(along, wide * 0.32)
        .add(new Vector3(0, wide * (0.1 - droop), 0));
      const facing = new Vector3(way * side.x * 0.35, 1, way * side.z * 0.35).normalize();
      const colour = new Color(GREENS[strip % 3] as string).multiplyScalar(spread(0.9, 1.08));
      const [near, far] = [
        base.clone().addScaledVector(along, -step / 2),
        base.clone().addScaledVector(along, step / 2),
      ];
      // Most strips stay joined at the edge, and the wind has torn the rest.
      const torn = strip % 6 === 4 ? 0.35 : 1.04;
      const middle = reach
        .clone()
        .multiplyScalar(0.55)
        .add(new Vector3(0, wide * 0.13, 0));
      const quad = (a: Vector3, b: Vector3, c: Vector3, d: Vector3, shade: Color) => {
        const corners = way > 0 ? [a, b, c, d] : [b, a, d, c];
        const [p, q, r, s] = corners as [Vector3, Vector3, Vector3, Vector3];
        for (const [turned, light] of [
          [false, 1],
          [true, 0.78],
        ] as const) {
          const paint = shade.clone().multiplyScalar(light);
          const face = turned
            ? facing
                .clone()
                .multiply(new Vector3(1, 0.35, 1))
                .normalize()
            : facing;
          blades.triangle(turned ? [p, q, r] : [p, r, q], face, paint);
          blades.triangle(turned ? [p, r, s] : [p, s, r], face, paint);
        }
      };
      const [nearMiddle, farMiddle] = [near.clone().add(middle), far.clone().add(middle)];
      quad(near, far, farMiddle, nearMiddle, colour);
      const tip = base.clone().add(reach);
      quad(
        nearMiddle,
        farMiddle,
        tip.clone().addScaledVector(along, (step / 2) * torn),
        tip.clone().addScaledVector(along, (-step / 2) * torn),
        colour.clone().multiplyScalar(0.94),
      );
    }
  }
}

/** A trunk made of old leaf stems, wrapped tightly round each other. */
function trunk(part: Part, path: readonly Point[], thick: number, detail: Detail): void {
  part.add(
    'wood',
    sweep({
      path,
      rows: pick(detail, 26, 10, 4),
      sides: pick(detail, 16, 9, 5),
      twist: 0.35,
      radius: (along, side) =>
        thick * (1.12 - along * 0.55 + (along < 0.08 ? 0.18 : 0)) * (side % 4 === 0 ? 0.92 : 1),
    }),
    {
      colour: (x, y, z) => {
        const patch = Math.sin(x * 21 + y * 3) * Math.cos(z * 19 - y * 5);
        return patch > 0.45 ? '#7a5a36' : y > 1.5 ? '#9fb05a' : '#a08c50';
      },
    },
  );
}

/** A bunch of bananas on its stalk, with the dark red bud below. The top of the stalk is at the origin. */
function bananas(detail: Detail): Part {
  const part = new Part();
  part.add(
    'leaf',
    sweep({
      path: [
        [0, 0, 0],
        [0.16, 0.05, 0],
        [0.3, -0.14, 0],
        [0.33, -0.5, 0],
        [0.33, -1.0, 0],
        [0.34, -1.2, 0],
      ],
      rows: pick(detail, 16, 8, 4),
      sides: pick(detail, 7, 5, 3),
      radius: () => 0.032,
    }),
    { colour: '#8fa04c' },
  );
  const hands = 5;
  for (let hand = 0; hand < hands; hand++) {
    const y = -0.32 - hand * 0.135;
    const each = pick(detail, 10, 7, 4);
    for (let index = 0; index < each; index++) {
      const angle = ((index + (hand % 2) / 2) / each) * Math.PI * 2;
      const [s, c] = [Math.sin(angle), Math.cos(angle)];
      const size = 1.12 - hand * 0.1;
      part.add(
        'gloss',
        sweep({
          path: (
            [
              [0.03, 0],
              [0.11, -0.02],
              [0.155, 0.05],
              [0.15, 0.15],
            ] as const
          ).map(([out, up]) => [0.33 + s * out * size, y + up * size, c * out * size] as Point),
          rows: pick(detail, 6, 3, 2),
          sides: pick(detail, 6, 4, 3),
          radius: (along) =>
            0.031 * Math.sin(Math.min(1, along * 1.02 + 0.18) * Math.PI * 0.86) ** 0.5 + 0.004,
        }),
        { colour: hand > 2 ? '#a9bd3e' : '#f0c832', vary: 0.08 },
      );
    }
  }
  part.add(
    'gloss',
    sculpt(
      blend(0.03, egg([0, 0, 0], [0.085, 0.16, 0.085]), limb([0, 0, 0], [0, -0.2, 0], 0.06, 0.012)),
      [-0.12, -0.25, -0.12],
      [0.12, 0.2, 0.12],
      pick(detail, 0.025, 0.045, 0.09),
      () => '#7d2340',
    ),
    {
      at: [0.34, -1.3, 0],
    },
  );
  return part;
}

function plant(detail: Detail): Part {
  const part = new Part();
  const blades = new Blades();
  trunk(
    part,
    [
      [0.1, -0.05, 0],
      [0.06, 0.8, 0.02],
      [0, 1.6, 0],
      [0, 2.5, 0],
    ],
    0.2,
    detail,
  );
  trunk(
    part,
    [
      [-0.55, -0.05, 0.36],
      [-0.62, 0.5, 0.42],
      [-0.68, 1.15, 0.46],
    ],
    0.12,
    detail,
  );
  const many = 8;
  for (let index = 0; index < many; index++) {
    const isInner = index % 2 === 1;
    leaf(
      part,
      blades,
      {
        from: [0, 2.42, 0],
        angle: index * 2.4 + 0.3,
        length: 1.6 - (isInner ? 0.18 : 0) + random() * 0.14,
        rise: isInner ? 1.65 : 1.12,
        fall: isInner ? 0.45 : 1.15,
      },
      detail,
    );
  }
  for (let index = 0; index < 4; index++) {
    leaf(
      part,
      blades,
      { from: [-0.68, 1.1, 0.46], angle: index * 1.75 + 3.4, length: 0.86, rise: 0.8, fall: 0.35 },
      detail,
    );
  }
  // A new leaf, still rolled up.
  part.add(
    'leaf',
    sheet(pick(detail, 9, 6, 4), 3, (u, v) => {
      const angle = u * Math.PI * 2;
      const thick = 0.06 * (1 - v * 0.85);
      return [Math.sin(angle) * thick + v * 0.08, 2.4 + v * 1.6, Math.cos(angle) * thick];
    }),
    { colour: '#a6d060' },
  );
  part.add('leaf', blades.geometry());
  part.join(bananas(detail), { at: [0.05, 2.4, 0.04], turn: [0, -0.7, 0], size: 1.12 });
  tufts(
    part,
    [
      [0.35, 0, 0.2],
      [-0.2, 0, -0.35],
      [-0.9, 0, 0.55],
      [0.1, 0, 0.5],
    ],
    detail,
    { tall: 0.42, each: 10 },
  );
  pebbles(
    part,
    [
      [0.5, 0.5, 0.11],
      [-0.3, 0.7, 0.08],
      [0.4, -0.4, 0.09],
    ],
    ['#7d8570', '#969b88'],
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: plant(detail) }),
  shading: 0.4,
} satisfies ModelSource;
