import { ConeGeometry, SphereGeometry } from 'three';
import type { Point } from '../kit/coaster.ts';
import { bush, tufts } from '../kit/landscape.ts';
import { ground } from '../kit/masonry.ts';
import { crescent } from '../kit/moonlight.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { cloud, kite, rainbow, whirligig } from '../kit/weather.ts';
import { bar } from '../kit/fairground.ts';

/**
 * A lane between banks of cloud, under a rainbow. The rails are 4.5 m up: nothing comes within
 * 2 m of them, and the rainbow leaves 9 m clear.
 */
function clouds(detail: Detail): Part {
  const part = new Part();
  ground(part, [6.8, 7.8], ['#8fbf6a', '#a3cc7a'], detail);
  const banks: readonly [Point, Point, number][] = [
    [[-4.6, 0.1, 0], [4.5, 4.6, 6], 0.3],
    [[4.7, 0.1, -0.4], [4.4, 4.4, 6], 1.9],
    [[-4.5, 0.1, 5], [4.4, 3, 5], 2.6],
    [[4.6, 0.1, -5.2], [4.4, 3.1, 5], 3.7],
    [[4.6, 0.1, 4.9], [4.2, 2.3, 4.6], 4.4],
    [[-4.7, 0.1, -5.2], [4.2, 2.2, 4.6], 5.5],
    [[0.2, 0.1, 2.6], [4.6, 1.15, 3.8], 0.9],
    [[-0.3, 0.1, -3.6], [4.4, 1, 4], 2.2],
  ];
  for (const [at, size, start] of banks) cloud(part, at, size, detail, start);
  rainbow(part, [0, 3.4, -0.2], 5.6, 0.2, detail);
  for (const side of [-1, 1])
    cloud(part, [side * 5.6, 2.9, -0.2], [2.6, 1.5, 2.8], detail, side * 2);
  // The sun looks over one bank, and the moon waits behind the other.
  const sun = new Part();
  const round = pick(detail, 26, 14, 8);
  sun.add('glow', new SphereGeometry(1.05, round, pick(detail, 18, 10, 6)), {
    size: [1, 1, 0.45],
    colour: '#ffd94a',
  });
  for (let ray = 0; ray < 12; ray++) {
    const angle = (ray / 12) * Math.PI * 2;
    sun.add('gold', new ConeGeometry(0.2, ray % 2 ? 0.5 : 0.8, pick(detail, 8, 6, 4)), {
      at: [Math.cos(angle) * 1.5, Math.sin(angle) * 1.5, 0],
      turn: [0, 0, angle - Math.PI / 2],
      colour: '#f0a93c',
    });
  }
  for (const side of [-1, 1]) {
    sun.add('gloss', new SphereGeometry(0.13, 12, 9), {
      at: [side * 0.34, 0.2, 0.43],
      colour: '#5a3a1c',
    });
    sun.add('matte', new SphereGeometry(0.16, 12, 9), {
      at: [side * 0.55, -0.12, 0.38],
      size: [1, 0.75, 0.4],
      colour: '#ff9a7a',
    });
  }
  part.join(sun, { at: [4.7, 4.7, 4.4], turn: [0, 0.25, 0] });
  bar(part, 'metal', [4.7, 1, 4.4], [4.7, 3.8, 4.4], 0.07, '#9ec9ef', detail);
  const moon = new Part();
  crescent(moon, 0.95, 0.3, '#fff1c4', detail);
  part.join(moon, { at: [-4.8, 4.2, -5.6], turn: [0, 0.2, 0.3] });
  bar(part, 'metal', [-4.8, 1, -5.6], [-4.8, 3.4, -5.6], 0.07, '#9ec9ef', detail);
  kite(part, [-4.8, 2.4, 5.6], [-5.3, 6.6, 6.4], 1.3, ['#f0566a', '#ffd94a'], 0.4, detail);
  kite(part, [-3.8, 2.4, 4.6], [-3.4, 5.2, 4.4], 1, ['#4f8fe0', '#ffffff'], 0.1, detail);
  kite(part, [4.6, 2.6, -5.6], [5, 6.4, -6.4], 1.2, ['#4fbf8a', '#ffd94a'], -0.3, detail);
  whirligig(part, [-2.6, 0.1, 7.2], 1.8, 0.6, ['#ff9a7a', '#ffffff'], 0.2, detail);
  whirligig(part, [2.7, 0.1, 7.3], 1.5, 0.5, ['#9ec9ef', '#ffd94a'], -0.2, detail);
  whirligig(part, [2.6, 0.1, -7.2], 1.7, 0.55, ['#f0566a', '#ffffff'], 3, detail);
  for (const [x, z] of [
    [-6, 7],
    [6, 7.1],
    [6, -7.2],
    [-6, -7.2],
  ] as const)
    bush(part, [x, 0.1, z], 0.8, detail, ['#7fb35a', '#93c46a', '#6fa34e'], '#ffffff');
  tufts(
    part,
    Array.from(
      { length: 22 },
      (_, index) =>
        [
          (index % 2 ? 1 : -1) * (1.6 + (index % 4) * 0.4),
          0.12,
          (index % 4 < 2 ? 1 : -1) * (6.4 + (index % 3) * 0.4),
        ] as const,
    ),
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: clouds(detail) }),
  shading: 0.4,
} satisfies ModelSource;
