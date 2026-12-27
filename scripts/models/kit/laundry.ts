import { CylinderGeometry, SphereGeometry } from 'three';
import { painted, skin } from './boats.ts';
import type { Point } from './coaster.ts';
import { Part, pick } from './part.ts';
import type { Detail } from './part.ts';

/** Things that hang on a washing line. */

/**
 * A stripy sock that hangs from its cuff at the place given, with a peg. `turn` is about the
 * upright, and its toe points along +Z before that. `tall` is its length.
 */
export function sock(
  part: Part,
  at: Point,
  turn: number,
  tall: number,
  [main, second]: readonly [string, string],
  detail: Detail,
): void {
  const own = new Part();
  const [across, along] = [pick(detail, 12, 8, 4), pick(detail, 15, 10, 5)];
  // The middle of the sock goes down the leg, round the heel and out to the toe.
  const middle = (v: number): readonly [y: number, z: number, radius: number, lean: number] => {
    if (v < 0.6) return [-(v / 0.6) * 0.66, 0, 0.16 - v * 0.03, 0];
    const share = (v - 0.6) / 0.4;
    return [
      -0.66 - Math.sin(share * 1.5) * 0.18,
      share ** 1.1 * 0.48,
      (0.15 + 0.03 * Math.sin(share * 3)) *
        Math.sqrt(Math.max(0.0004, 1 - Math.max(0, share - 0.55) ** 2 * 4.9)),
      Math.min(1, share * 1.8) * 1.25,
    ];
  };
  const shape = skin(
    across,
    along,
    (u, v) => {
      const [y, z, radius, lean] = middle(v);
      const angle = u * Math.PI * 2;
      const deep = Math.cos(angle) * radius;
      return [
        Math.sin(angle) * radius * 0.55,
        y + deep * Math.sin(lean),
        z + deep * Math.cos(lean),
      ];
    },
    [0, -0.35, 0.05],
  );
  own.add(
    'cloth',
    painted(shape, across, along, (_, v) => {
      if (v < 0.13 || v > 0.86 || (v > 0.58 && v < 0.67)) return second;
      return Math.floor(v * 15) % 4 === 0 ? second : main;
    }),
  );
  if (detail < 2) {
    own.add('cloth', new CylinderGeometry(0.15, 0.15, 0.02, 10), {
      at: [0, -0.01, 0],
      size: [0.55, 1, 1],
      colour: second,
    });
    own.box('wood', [0.06, 0.2, 0.07], { at: [0, 0.03, 0], colour: '#d9b06a' });
  }
  part.join(own, { at, turn: [0, turn, 0], size: tall });
}

/** Soap bubbles that lie in a heap. `spread` is how far out they go, and `tall` how high. */
export function suds(
  part: Part,
  [x, y, z]: Point,
  [spread, tall]: readonly [number, number],
  count: number,
  size: number,
  detail: Detail,
): void {
  const ball = new SphereGeometry(1, pick(detail, 12, 8, 5), pick(detail, 8, 5, 3));
  for (let index = 0; index < count; index++) {
    const share = (index + 0.5) / count;
    const [angle, reach] = [index * 2.4, Math.sqrt(share) * spread];
    const own = size * (0.6 + 0.6 * Math.sin(index * 5.1) ** 2) * (1.15 - share * 0.4);
    part.add('gloss', ball, {
      at: [
        x + Math.sin(angle) * reach,
        y + tall * (1 - share) + own * 0.3,
        z + Math.cos(angle) * reach,
      ],
      size: own,
      colour: index % 6 === 0 ? '#d8f0ff' : '#ffffff',
    });
  }
}
