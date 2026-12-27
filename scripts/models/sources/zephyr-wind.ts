import { ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';
import type { Point } from '../kit/coaster.ts';
import { bar, tube } from '../kit/fairground.ts';
import { tufts } from '../kit/landscape.ts';
import { ground } from '../kit/masonry.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blend, egg, limb, sculpt } from '../kit/sculpt.ts';
import { cloud, gust, whirligig, windFace } from '../kit/weather.ts';

/** The west wind, as tall as a house, resting on a bank of clouds. The train flies round him. */
const [SKIN, GOLD] = ['#bfdcf5', '#f0c25a'];

/** A hand held beside his mouth, as when somebody shouts. */
function hand(side: number, detail: Detail): Part {
  const part = new Part();
  const fingers = [0, 1, 2, 3].map((finger) =>
    limb(
      [0, 0.05 + finger * 0.2, -0.1],
      [side * -0.22, 0.1 + finger * 0.21, -0.72 + Math.abs(finger - 1.5) * 0.08],
      0.12,
      0.09,
    ),
  );
  part.add(
    'skin',
    sculpt(
      blend(
        0.05,
        egg([0, 0.3, 0.12], [0.17, 0.46, 0.36]),
        limb([0, -0.05, 0], [side * -0.2, -0.22, -0.4], 0.13, 0.1),
        limb([0, 0.05, 0.3], [side * 0.5, -0.9, 0.9], 0.22, 0.32),
        ...fingers,
      ),
      [-0.95, -1.35, -0.95],
      [0.95, 1.05, 1.35],
      pick(detail, 0.062, 0.1, 0.22),
      () => SKIN,
    ),
  );
  return part;
}

function wind(detail: Detail): Part {
  const part = new Part();
  ground(part, [7.8, 6.8], ['#8fbf6a', '#a3cc7a'], detail);
  const banks: readonly [Point, Point, number][] = [
    [[0, 0.1, 0.6], [11, 4.4, 9.5], 0.4],
    [[-4.4, 0.1, 2.2], [6, 3.2, 6.5], 1.6],
    [[4.3, 0.1, -2], [6, 3, 6.4], 2.8],
    [[-3.4, 0.1, -3.4], [6, 2.5, 5], 4],
    [[4.6, 0.1, 3.2], [5, 2.3, 5], 5.2],
  ];
  for (const [at, size, start] of banks) cloud(part, at, size, detail, start);
  // He turns to face the train as it comes in on his left.
  const god = new Part();
  god.join(windFace(detail), { at: [0, 7.2, 0], size: 6.2 });
  // Curls all over the back of his head.
  const curls = [
    [0, 9.6],
    [-1.5, 8.8],
    [1.5, 8.8],
    [0, 7.9],
    [-1.8, 7.2],
    [1.8, 7.2],
    [0, 6.2],
    [-1.2, 5.4],
    [1.2, 5.4],
  ] as const;
  god.add(
    'matte',
    sculpt(
      blend(
        0.35,
        egg([0, 7.4, 1], [2.75, 3, 1.75]),
        ...curls.map(([x, y]) => egg([x, y, 2.2], [1.15, 1.1, 0.95])),
      ),
      [-3.6, 3.9, -0.4],
      [3.6, 11, 3.6],
      pick(detail, 0.24, 0.42, 0.85),
      () => '#ffffff',
    ),
  );
  // A crown of gold sunbeams.
  for (let ray = 0; ray < 9; ray++) {
    const angle = 0.42 + (ray / 8) * (Math.PI - 0.84);
    const long = ray % 2 ? 1.1 : 1.75;
    god.add('gold', new ConeGeometry(0.26, long, pick(detail, 10, 7, 4)), {
      at: [Math.cos(angle) * (3.75 + long / 2), 7.1 + Math.sin(angle) * (3.95 + long / 2), 0.6],
      turn: [0, 0, angle - Math.PI / 2],
      colour: GOLD,
    });
  }
  for (const side of [-1, 1]) {
    god.join(hand(side, detail), {
      at: [side * 2.7, 4.7, -2.7],
      turn: [0, side * 0.35, 0],
      size: 1.6,
    });
    cloud(god, [side * 3.4, 3.1, 0.2], [4.2, 2.4, 3.6], detail, side + 1);
  }
  // His breath: long curls with golden leaves caught in them.
  for (const [x, y, long, curl, tilt, roll] of [
    [0.1, 6, 2.4, 0.55, 0.12, 0.12],
    [-0.15, 5.8, 1.9, 0.45, -0.28, -0.2],
    [0.05, 6.25, 1.7, 0.4, 0.42, 0.55],
  ] as const)
    god.join(gust(long, curl, 0.1, '#ffffff', detail), {
      at: [x, y, -3.45],
      turn: [0, Math.PI / 2 + tilt, roll],
    });
  const leaves = pick(detail, 16, 10, 0);
  for (let leaf = 0; leaf < leaves; leaf++) {
    const share = leaf / leaves;
    god.add('gold', new SphereGeometry(0.17, 7, 4), {
      at: [
        Math.sin(leaf * 2.4) * (0.35 + share * 0.9),
        6 + Math.cos(leaf * 2.4) * (0.35 + share * 0.8),
        -3.7 - share * 2,
      ],
      size: [1, 0.25, 0.55],
      turn: [leaf, leaf * 2, 0],
      colour: leaf % 2 ? GOLD : '#ff9a7a',
    });
  }
  part.join(god, { at: [-0.9, 0.1, -0.4], turn: [0, Math.PI + 0.72, 0], size: 0.93 });
  // A golden vane on a cloud of its own, pointing where he blows.
  const vane = pick(detail, 12, 8, 5);
  bar(part, 'gold', [-5.4, 0.2, -2.6], [-5.4, 6.6, -2.6], 0.09, GOLD, detail);
  part.add('gold', new SphereGeometry(0.24, vane, vane), { at: [-5.4, 6.7, -2.6], colour: GOLD });
  part.add(
    'gold',
    tube(
      [
        [-6.4, 6.1, -3.6],
        [-4.4, 6.1, -1.6],
      ],
      0.07,
      detail,
    ),
    { colour: GOLD },
  );
  part.add('gold', new ConeGeometry(0.22, 0.6, vane), {
    at: [-4.25, 6.1, -1.45],
    turn: [Math.PI / 2, Math.PI / 4, 0],
    colour: GOLD,
  });
  part.add('gold', new CylinderGeometry(0.34, 0.34, 0.05, 3), {
    at: [-6.3, 6.1, -3.5],
    turn: [0, Math.PI / 4, 0],
    colour: GOLD,
  });
  whirligig(part, [5.9, 0.1, 5.4], 3, 0.85, ['#f0566a', '#ffffff'], 0.6, detail);
  whirligig(part, [6.7, 0.1, 4.6], 2.2, 0.65, ['#ffd94a', '#9ec9ef'], 0.9, detail);
  whirligig(part, [6.4, 0.1, -5.4], 2.7, 0.75, ['#ff9a7a', '#ffffff'], 2.2, detail);
  tufts(
    part,
    Array.from(
      { length: 26 },
      (_, index) => [Math.cos(index * 2.4) * 7.1, 0.12, Math.sin(index * 2.4) * 6.2] as const,
    ),
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: wind(detail) }),
  shading: 0.4,
} satisfies ModelSource;
