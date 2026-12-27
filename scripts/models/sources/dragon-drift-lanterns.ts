import { CylinderGeometry } from 'three';
import { roof } from '../kit/coaster.ts';
import type { Flat } from '../kit/coaster.ts';
import { bar, rounded, tube } from '../kit/fairground.ts';
import { boulder } from '../kit/scenery.ts';
import { tufts } from '../kit/landscape.ts';
import { ground } from '../kit/masonry.ts';
import { blossom, lanternString, moonBridge, paperLantern, stoneLantern } from '../kit/orient.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { pebbles } from '../kit/wild.ts';

/**
 * A garden with a pond, under a sky of paper lanterns. The rails cross it 8 m up, so the space
 * from 5.4 m to 9.7 m stays clear for 2.1 m on both sides of the middle.
 */
const [RED, JADE, GOLD] = ['#b3202a', '#1f7a5c', '#e0ac3a'];
const WARM = ['#ff6a3a', '#ffb23a', '#ff8a5a', '#ffd98a'];
const POLE = 3.5;
const TIP: readonly Flat[] = [
  [-5.6, 10.45],
  [-4.9, 10.2],
  [-3.6, 10.45],
  [-1.2, 11.05],
  [0, 11.55],
  [1.2, 11.05],
  [3.6, 10.45],
  [4.9, 10.2],
  [5.6, 10.45],
];

/** A tall gate with a jade roof. The train goes between its pillars, just under the beam. */
function gate(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 22, 12, 7);
  for (const side of [-1, 1]) {
    const x = side * POLE;
    part.add('gloss', new CylinderGeometry(0.27, 0.31, 10, sides), { at: [x, 5, 0], colour: RED });
    part.add('matte', new CylinderGeometry(0.42, 0.6, 0.6, sides), {
      at: [x, 0.35, 0],
      colour: '#d9d2bd',
    });
    for (const y of [0.8, 3.4, 6, 9.2])
      part.add('gold', new CylinderGeometry(0.33, 0.33, 0.16, sides), {
        at: [x, y, 0],
        colour: GOLD,
      });
    // Braces on the outside, in front and behind.
    for (const z of [-1, 1]) {
      bar(part, 'gloss', [x, 5.4, 0], [x + side * 0.75, 0.2, z * 1.15], 0.13, RED, detail);
      part.add('matte', new CylinderGeometry(0.2, 0.3, 0.3, 8), {
        at: [x + side * 0.76, 0.2, z * 1.17],
        colour: '#d9d2bd',
      });
    }
    for (const [step, wide] of [0.7, 1.15, 1.6].entries())
      part.add('gloss', rounded([wide, 0.14, 0.34 + step * 0.16], 0.03, detail), {
        at: [x, 9.62 + step * 0.17, 0],
        colour: step % 2 ? GOLD : JADE,
      });
    paperLantern(part, [side * 5, 10.1, 0], 1.25, '#ff6a3a', detail);
  }
  part.add('gloss', rounded([POLE * 2 + 2.6, 0.34, 0.36], 0.05, detail), {
    at: [0, 10.08, 0],
    colour: RED,
  });
  part.box('gold', [POLE * 2 + 2.62, 0.05, 0.4], { at: [0, 9.9, 0], colour: GOLD });
  const crown = new Part();
  roof(
    crown,
    {
      line: TIP,
      material: 'gloss',
      colour: JADE,
      tile: 0.36,
      rows: 1.7,
      vary: 0.14,
      from: 0.95,
      to: -0.95,
    },
    detail,
  );
  for (const z of [0.98, -0.98])
    crown.add(
      'gold',
      tube(
        TIP.map(([x, y]) => [x, y + 0.06, z] as const),
        0.075,
        detail,
      ),
      { colour: GOLD },
    );
  for (const side of [-1, 1])
    for (const z of [0.98, -0.98])
      crown.add(
        'gold',
        tube(
          [
            [side * 5.5, 10.5, z],
            [side * 5.85, 10.62, z * 1.15],
            [side * 6.05, 10.95, z * 1.25],
            [side * 5.85, 11.1, z * 1.15],
          ],
          0.07,
          detail,
        ),
        { colour: GOLD },
      );
  bar(crown, 'gold', [0, 11.62, 1.05], [0, 11.62, -1.05], 0.1, GOLD, detail);
  part.join(crown);
  return part;
}

function garden(detail: Detail): Part {
  const part = new Part();
  ground(part, [6.35, 11.8], ['#7fa358', '#93a86a'], detail);
  part.add('matte', new CylinderGeometry(4.25, 4.25, 0.1, pick(detail, 44, 24, 12)), {
    at: [0, 0.14, 0],
    size: [1.12, 1, 1.75],
    colour: '#c9bfa0',
  });
  part.add('water', new CylinderGeometry(3.85, 3.85, 0.05, pick(detail, 44, 24, 12)), {
    at: [0, 0.19, 0],
    size: [1.12, 1, 1.75],
    colour: '#5fb3a8',
  });
  for (const z of [-10.2, 10.2]) part.join(gate(detail), { at: [0, 0, z] });
  // Poles down both sides carry the strings of lanterns.
  const poles = [-5.1, 0, 5.1];
  for (const z of poles)
    for (const side of [-1, 1]) {
      const x = side * 4.9;
      bar(part, 'gloss', [x, 0.1, z], [x, 11, z], 0.11, RED, detail);
      part.add('matte', new CylinderGeometry(0.22, 0.32, 0.4, pick(detail, 12, 8, 6)), {
        at: [x, 0.3, z],
        colour: '#d9d2bd',
      });
      part.add('gold', new CylinderGeometry(0.02, 0.17, 0.4, pick(detail, 12, 8, 5)), {
        at: [x, 11.2, z],
        colour: GOLD,
      });
      bar(part, 'gloss', [x, 10.7, z], [x - side * 1.2, 10.95, z], 0.06, RED, detail);
      paperLantern(
        part,
        [x - side * 1.15, 10.9, z],
        0.9,
        WARM[(z > 0 ? 1 : 0) + (side > 0 ? 1 : 0)] as string,
        detail,
        'long',
      );
    }
  const stops = [-10.2, ...poles, 10.2];
  stops.slice(1).forEach((z, index) => {
    const before = stops[index] as number;
    for (const side of [-1, 1]) {
      const from = side * (Math.abs(before) > 9 ? 3.6 : 4.8);
      const to = side * (Math.abs(z) > 9 ? 3.6 : 4.8);
      lanternString(
        part,
        [from, 9.7, before],
        [to, 9.7, z],
        {
          sag: 0.9,
          count: detail === 2 ? 3 : 5,
          size: 0.95,
          colours: index % 2 ? WARM : [...WARM].reverse(),
        },
        detail,
      );
      lanternString(
        part,
        [from, 6.6, before],
        [to, 6.6, z],
        { sag: 1, count: detail === 2 ? 2 : 4, size: 0.8, colours: WARM },
        detail,
      );
    }
  });
  // Low strings cross the pond, well under the train, and high ones cross above it.
  for (const [a, b, y] of [
    [-5.1, 0, 4.9],
    [0, 5.1, 4.9],
    [0, -5.1, 4.9],
    [5.1, 0, 4.9],
  ] as const)
    lanternString(
      part,
      [-4.8, y, a],
      [4.8, y, b],
      { sag: 0.8, count: detail === 2 ? 3 : 6, size: 0.75, colours: WARM },
      detail,
    );
  for (const z of poles)
    part.add(
      'matte',
      tube(
        [
          [-4.9, 11, z],
          [0, 10.85, z],
          [4.9, 11, z],
        ],
        0.02,
        detail === 0 ? 1 : 2,
      ),
      { colour: '#4a3530' },
    );
  moonBridge(part, [0, 0.2, 0], 8.6, 1.5, 1.35, detail);
  for (const [x, z, size] of [
    [-4.4, 6.4, 1.3],
    [4.5, 7.4, 1.2],
    [4.4, -6.6, 1.3],
    [-4.6, -7.4, 1.2],
  ] as const)
    stoneLantern(part, [x, 0.12, z], size, detail);
  const pinks = ['#f7b3c8', '#fbd3de', '#ee92b0'];
  blossom(part, [-4.9, 0.1, 2.7], 4.4, pinks, detail, 0.6);
  blossom(part, [5, 0.1, -2.7], 4.2, pinks, detail, 2.2);
  blossom(part, [4.9, 0.1, 9], 3.4, pinks, detail === 0 ? 1 : 2, 4);
  blossom(part, [-5, 0.1, -9.2], 3.4, pinks, detail === 0 ? 1 : 2, 1.4);
  for (const [x, z, wide, high] of [
    [-3.7, 5.3, 1, 0.9],
    [3.9, 5, 0.8, 0.6],
    [3.9, -5, 1.1, 1],
    [-4, -4.6, 0.8, 0.7],
    [-0.9, -6.2, 0.7, 0.6],
  ] as const)
    boulder(part, [x, 0.1, z], [wide, high, wide], '#8d8f86', detail);
  for (let index = 0; index < pick(detail, 16, 9, 0); index++) {
    const angle = index * 2.4;
    const out = 1.6 + (index % 5) * 0.42;
    part.add('leaf', new CylinderGeometry(0.32, 0.28, 0.03, 9, 1, false, 0.3, 5.7), {
      at: [Math.cos(angle) * out, 0.235, Math.sin(angle) * out * 1.6],
      turn: [0, angle * 3, 0],
      colour: index % 3 ? '#4f9a5a' : '#6ab56a',
    });
    if (index % 3 === 0)
      part.add('glow', new CylinderGeometry(0.16, 0.05, 0.16, 8), {
        at: [Math.cos(angle) * out, 0.32, Math.sin(angle) * out * 1.6],
        colour: '#ffc4dc',
      });
  }
  pebbles(
    part,
    Array.from(
      { length: 30 },
      (_, index) =>
        [
          Math.cos(index * 0.209) * 4.62,
          Math.sin(index * 0.209) * 7.2,
          0.17 + (index % 3) * 0.06,
        ] as const,
    ),
    ['#a3a698', '#c9c4b0', '#8d8f86'],
    detail,
  );
  tufts(
    part,
    Array.from(
      { length: 24 },
      (_, index) =>
        [(index % 2 ? 1 : -1) * (5 + (index % 4) * 0.25), 0.12, -11 + index * 0.95] as const,
    ),
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: garden(detail) }),
  shading: 0.45,
} satisfies ModelSource;
