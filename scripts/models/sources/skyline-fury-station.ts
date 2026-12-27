import { SphereGeometry } from 'three';
import {
  EAVES,
  LEFT,
  LENGTH,
  MIDDLE,
  POST_X,
  RIGHT,
  TOP,
  bays,
  block,
  platform,
} from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import { PAINT, bar, lathe, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [INK, GOLD, CREAM, LIT, RED] = ['#23252f', '#e0a93c', '#efe3c8', '#ffd98a', '#8f2d26'];

/** A tower in steps, with lit windows, standing on the roof. */
function tower(part: Part, [x, y, z]: Point, tall: number, detail: Detail): void {
  const tiers = [
    [0.9, 0],
    [0.68, 0.45],
    [0.46, 0.72],
  ] as const;
  tiers.forEach(([wide, from], tier) => {
    const to = tiers[tier + 1]?.[1] ?? 1;
    const high = (to - from) * tall;
    const middle = y + from * tall + high / 2;
    block(part, 'gloss', [wide, high, wide], [x, middle, z], tier % 2 ? '#30333f' : INK, detail);
    block(part, 'gold', [wide + 0.07, 0.05, wide + 0.07], [x, middle + high / 2, z], GOLD, detail);
    if (detail === 2) return;
    for (const side of [-1, 1]) {
      for (const across of [-0.25, 0, 0.25]) {
        const at = across * wide * 1.1;
        block(
          part,
          'glow',
          [0.09 * wide, high * 0.74, 0.02],
          [x + at, middle, z + side * wide * 0.5],
          LIT,
          detail,
        );
        block(
          part,
          'glow',
          [0.02, high * 0.74, 0.09 * wide],
          [x + side * wide * 0.5, middle, z + at],
          LIT,
          detail,
        );
      }
    }
  });
  part.add(
    'gold',
    lathe(
      [
        [0.08, 0],
        [0.05, 0.12],
        [0.02, 0.2],
        [0.012, 0.7],
        [0, 0.72],
      ],
      pick(detail, 12, 7, 4),
    ),
    {
      at: [x, y + tall, z],
      colour: GOLD,
    },
  );
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#7d7a74',
      floor: 'slabs',
      deck: CREAM,
      skirt: INK,
      skirtMaterial: 'gloss',
      line: GOLD,
      step: '#cfc4a8',
      desk: INK,
    },
    detail,
  );
  for (const z of bays(5)) {
    for (const x of POST_X) {
      block(part, 'gloss', [0.3, EAVES - 0.1, 0.3], [x, EAVES / 2, z], INK, detail);
      for (const [y, high, size] of [
        [0.18, 0.2, 0.42],
        [EAVES - 0.62, 0.05, 0.36],
        [EAVES - 0.5, 0.05, 0.4],
        [EAVES - 0.38, 0.05, 0.46],
      ] as const) {
        block(part, 'gold', [size, high, size], [x, y, z], GOLD, detail);
      }
      // An uplight on each side of the post.
      if (detail < 2) {
        const inward = x === LEFT ? 1 : -1;
        block(part, 'glow', [0.05, 0.62, 0.12], [x + inward * 0.17, 2.75, z], LIT, detail);
        for (const step of [0, 1, 2]) {
          block(
            part,
            'gold',
            [0.1 - step * 0.02, 0.04, 0.2 - step * 0.04],
            [x + inward * 0.18, 2.4 - step * 0.06, z],
            GOLD,
            detail,
          );
        }
      }
    }
  }
  // A flat roof with an edge in three steps, each one further in.
  for (const [inset, y, high, colour] of [
    [0, EAVES, 0.24, INK],
    [0.22, EAVES + 0.2, 0.2, CREAM],
    [0.44, EAVES + 0.38, 0.2, INK],
  ] as const) {
    part.box(
      'gloss',
      [RIGHT - LEFT + 0.7 - inset * 2, high, LENGTH + 0.5 - inset * 2],
      { at: [MIDDLE, y, -LENGTH / 2], colour },
      1.5,
    );
    block(
      part,
      'gold',
      [RIGHT - LEFT + 0.76 - inset * 2, 0.04, LENGTH + 0.56 - inset * 2],
      [MIDDLE, y + high / 2, -LENGTH / 2],
      GOLD,
      detail,
    );
  }
  if (detail < 2) {
    // Fans of light along both long edges.
    const count = pick(detail, 23, 12, 0);
    for (let index = 0; index < count; index++) {
      const z = -((index + 0.5) * LENGTH) / count;
      for (const side of [-1, 1]) {
        const x = MIDDLE + side * ((RIGHT - LEFT) / 2 + 0.37);
        block(
          part,
          index % 2 ? 'gold' : 'glow',
          [0.03, 0.15, 0.32],
          [x, EAVES, z],
          index % 2 ? GOLD : LIT,
          detail,
        );
      }
    }
    // Square lamps set into the ceiling.
    for (let index = 0; index < 9; index++) {
      block(part, 'glow', [0.9, 0.05, 0.9], [2.5, EAVES - 0.14, -1 - index * 2], LIT, detail);
      block(part, 'gold', [1.02, 0.03, 1.02], [2.5, EAVES - 0.125, -1 - index * 2], GOLD, detail);
    }
  }
  // A sunburst stands over each end.
  for (const [z, facing] of [
    [0.22, 1],
    [-LENGTH - 0.22, -1],
  ] as const) {
    const base = EAVES + 0.12;
    const rays = pick(detail, 11, 11, 5);
    for (let ray = 0; ray < rays; ray++) {
      const angle = Math.PI * ((ray + 0.5) / rays);
      const long = 1.15 + (ray % 2 ? 0 : 0.3);
      part.add(
        ray % 2 ? 'gloss' : 'gold',
        cutout(
          polygon([
            [-0.05, 0.3],
            [0.05, 0.3],
            [0.17, long],
            [0, long + 0.12],
            [-0.17, long],
          ]),
          0.07,
          detail,
        ),
        {
          at: [MIDDLE, base, z - (facing > 0 ? 0 : 0.07)],
          turn: [0, 0, angle - Math.PI / 2],
          colour: ray % 2 ? RED : GOLD,
        },
      );
      if (detail < 2) {
        part.add('bulb', new SphereGeometry(0.05, 10, 7), {
          at: [MIDDLE + Math.cos(angle) * (long + 0.2), base + Math.sin(angle) * (long + 0.2), z],
          colour: PAINT.bulb,
        });
      }
    }
    part.add('glow', new SphereGeometry(0.34, pick(detail, 28, 14, 8), pick(detail, 16, 8, 5)), {
      at: [MIDDLE, base, z],
      size: [1, 1, 0.35],
      colour: LIT,
    });
  }
  tower(part, [MIDDLE - 1.3, EAVES + 0.46, -3.4], 0.86, detail);
  tower(part, [MIDDLE + 1.1, EAVES + 0.46, -6.2], 1.25, detail);
  tower(part, [MIDDLE - 0.5, EAVES + 0.46, -9], 1.5, detail);
  tower(part, [MIDDLE + 1.2, EAVES + 0.46, -11.8], 1.1, detail);
  tower(part, [MIDDLE - 1.2, EAVES + 0.46, -14.6], 0.95, detail);
  if (detail < 2) {
    for (const z of [-1.2, -7.4, -10.9, -16.7]) {
      // A clipped bush in a gold tub.
      block(part, 'gold', [0.5, 0.42, 0.5], [3.9, TOP + 0.21, z], GOLD, detail);
      part.add('leaf', new SphereGeometry(0.34, pick(detail, 18, 10, 6), pick(detail, 12, 7, 4)), {
        at: [3.9, TOP + 0.72, z],
        colour: '#3f7a4c',
      });
    }
    // A low wall behind the train, with a gold rail.
    part.add('gloss', rounded([0.14, 0.9, LENGTH - 0.4], 0.03, detail), {
      at: [LEFT, 0.6, -LENGTH / 2],
      colour: INK,
    });
    bar(part, 'gold', [LEFT, 1.1, -0.2], [LEFT, 1.1, -LENGTH + 0.2], 0.05, GOLD, detail);
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.55,
} satisfies ModelSource;
