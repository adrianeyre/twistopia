import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import type { Point } from '../kit/coaster.ts';
import { bar, lathe, tube } from '../kit/fairground.ts';
import { comet, planet, rough } from '../kit/indoor.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';

const [SILVER, NAVY, FIRE, GOLD, ICE] = ['#c3cde4', '#232b63', '#ff8a2c', '#ffd27a', '#8fd4ff'];
const HEAD: Point = [0.6, 6.0, -3.6];

/** A comet on its way round, held up by one great silver arc, with planets on their own paths. */
function crown(detail: Detail): Part {
  const part = new Part();
  const round = pick(detail, 48, 26, 12);
  // A stepped drum, which goes down through the slope of the roof.
  part.add(
    'metal',
    lathe(
      [
        [3.1, -2.2],
        [3.1, 0.3],
        [2.9, 0.42],
        [2.5, 0.42],
        [2.5, 0.85],
        [2.3, 0.98],
        [1.0, 1.1],
        [0.55, 1.5],
        [0, 1.5],
      ],
      round,
    ),
    { colour: (_x, y) => (y < 0.4 ? NAVY : SILVER) },
  );
  for (const [reach, y, colour] of [
    [3.12, 0.12, ICE],
    [2.52, 0.64, FIRE],
  ] as const) {
    part.add('glow', new TorusGeometry(reach, 0.07, pick(detail, 8, 5, 3), round), {
      at: [0, y, 0],
      turn: [Math.PI / 2, 0, 0],
      colour,
    });
  }
  // The arc that carries the comet.
  const arc: Point[] = [
    [0, 1.2, 0],
    [-0.5, 3.2, 1.5],
    [-0.2, 5.2, 0.4],
    [HEAD[0], HEAD[1], HEAD[2]],
  ];
  part.add('metal', tube(arc, 0.26, detail), { colour: SILVER });
  part.add('glow', new SphereGeometry(1.66, pick(detail, 40, 22, 10), pick(detail, 28, 16, 8)), {
    at: HEAD,
    colour: FIRE,
  });
  comet(
    part,
    HEAD,
    [1.72, 1.72, 1.72],
    { fire: GOLD, rocks: ['#1c1a2c', '#2b2742', '#141221'], count: 74, rock: 0.42 },
    detail,
  );
  // Its tail streams back over the roof in three colours, and thins out to nothing.
  const tails: readonly (readonly [number, number, number, string])[] = [
    [0, 0, 0.98, FIRE],
    [0.55, 0.5, 0.62, GOLD],
    [-0.6, 0.35, 0.6, '#ffb04f'],
    [0.75, -0.45, 0.5, ICE],
    [-0.7, -0.5, 0.52, '#c9ecff'],
    [0.1, 0.95, 0.42, '#fff0c4'],
    [0.0, -0.95, 0.36, '#b79bff'],
  ];
  tails.forEach(([dx, dy, wide, colour], index) => {
    const reach = 1 - rough(index, 2) * 0.22;
    const path: Point[] = [
      [HEAD[0] + dx, HEAD[1] + dy, HEAD[2] + 0.5],
      [HEAD[0] + dx * 1.2 - 0.2, HEAD[1] + 0.75 + dy * 1.15, HEAD[2] + 3.2 * reach],
      [HEAD[0] + dx * 1.6 - 0.7, HEAD[1] + 0.95 + dy * 1.5, HEAD[2] + 6.2 * reach],
      [HEAD[0] + dx * 2.1 - 1.6, HEAD[1] + 0.45 + dy * 1.9, HEAD[2] + 9.6 * reach],
    ];
    part.add(
      'glow',
      sweep({
        path,
        rows: pick(detail, 34, 16, 6),
        sides: pick(detail, 12, 7, 4),
        radius: (share) => wide * (1 - share) ** 0.75 + 0.015,
      }),
      { colour },
    );
  });
  // Sparks that it has left behind.
  for (let index = 0; index < pick(detail, 34, 18, 0); index++) {
    const share = rough(index, 1);
    part.add('bulb', new SphereGeometry(0.05 + rough(index, 7) * 0.07, 7, 5), {
      at: [
        HEAD[0] - share * 1.5 + (rough(index, 3) - 0.5) * (2.4 + share * 2),
        HEAD[1] + 0.6 + (rough(index, 4) - 0.5) * (2.6 + share * 1.6),
        HEAD[2] + 1.6 + share * 7,
      ],
      colour: index % 2 ? GOLD : '#dff3ff',
    });
  }
  // Planets, on tilted hoops round the drum.
  const paths: readonly (readonly [number, Point])[] = [
    [4.1, [Math.PI / 2 - 0.24, 0.12, 0]],
    [3.3, [Math.PI / 2 + 0.2, -0.2, 0]],
  ];
  for (const [reach, turn] of paths) {
    part.add(
      'metal',
      new TorusGeometry(reach, 0.06, pick(detail, 8, 5, 3), pick(detail, 90, 44, 18)),
      { at: [0, 2.3, 0], turn, colour: SILVER },
    );
  }
  for (const [x, y, z] of [
    [2.2, 2.6, 2.2],
    [2.5, 2.2, -2.0],
    [-2.7, 2.2, -1.2],
    [-2.0, 2.7, 2.6],
  ] as const) {
    bar(part, 'metal', [x * 0.62, 0.6, z * 0.62], [x, y - 0.2, z], 0.05, SILVER, detail);
  }
  planet(
    part,
    [2.3, 3.15, 2.5],
    1.12,
    {
      bands: ['#8a5be0', '#b58cff', '#6c43c4', '#e2c9ff', '#7b4fd2'],
      ring: ['#ffd9a0', '#ffb566'],
      tilt: [0.4, 0, -0.35],
    },
    detail,
  );
  planet(
    part,
    [2.7, 2.35, -2.2],
    0.72,
    { bands: ['#2f9fe0', '#7fd6ff', '#2a7fd0', '#d8f6ff'] },
    detail,
  );
  planet(
    part,
    [-2.8, 2.5, -1.4],
    0.86,
    { bands: ['#e0623a', '#ff9a62', '#c44a2c', '#ffc08a'], tilt: [0.2, 0, 0.5] },
    detail,
  );
  planet(part, [-2.1, 2.95, 2.8], 0.55, { bands: ['#42c79a', '#a4f2d4', '#2f9f7c'] }, detail);
  part.add('metal', new CylinderGeometry(0.34, 0.5, 0.6, round / 2), {
    at: [0, 1.6, 0],
    colour: SILVER,
  });
  return part;
}

export default {
  build: (detail) => ({ static: crown(detail) }),
  shading: 0.4,
} satisfies ModelSource;
