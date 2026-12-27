import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import {
  EAVES,
  LEFT,
  LENGTH,
  MIDDLE,
  POST_X,
  RIGHT,
  TOP,
  bays,
  gable,
  platform,
  roof,
  star,
  trimEnd,
} from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { cutout } from '../kit/buildings.ts';
import { PAINT, bar, lathe, rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [WHITE, NAVY, SILVER, ICE] = ['#eef2f6', '#22386a', '#cfd7df', '#bfe0ff'];
/** A smooth curve overhead, like the inside of a planetarium. */
const LINE: readonly Flat[] = Array.from({ length: 13 }, (_, index) => {
  const angle = Math.PI * (1 - index / 12);
  return [MIDDLE + Math.cos(angle) * 3.12, EAVES - 0.05 + Math.sin(angle) * 1.25] as const;
});

/** A ringed planet on a silver stand. */
function planet(part: Part, [x, y, z]: Point, colour: string, detail: Detail): void {
  const [round, high] = [pick(detail, 32, 16, 8), pick(detail, 20, 10, 6)];
  part.add('gloss', new SphereGeometry(0.42, round, high), {
    at: [x, y + 0.62, z],
    colour: (_x, py) => (Math.sin((py - y) * 26) > 0.45 ? '#f0e2bc' : colour),
  });
  for (const [radius, thick] of [
    [0.62, 0.035],
    [0.72, 0.022],
  ] as const) {
    part.add(
      'metal',
      new TorusGeometry(radius, thick, pick(detail, 8, 5, 3), pick(detail, 48, 24, 12)),
      {
        at: [x, y + 0.62, z],
        turn: [Math.PI / 2 - 0.35, 0.2, 0],
        colour: '#eef3f8',
      },
    );
  }
  part.add(
    'metal',
    lathe(
      [
        [0.2, 0],
        [0.16, 0.05],
        [0.05, 0.1],
        [0.05, 0.3],
        [0, 0.3],
      ],
      round,
    ),
    { at: [x, y, z], colour: SILVER },
  );
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#aab3bf',
      floor: 'slabs',
      deck: '#d5dbe2',
      skirt: NAVY,
      skirtMaterial: 'gloss',
      line: ICE,
      step: '#c2cad3',
      desk: NAVY,
    },
    detail,
  );
  for (const z of bays(6)) {
    for (const x of POST_X) {
      const inward = x === LEFT ? 1 : -1;
      part.add(
        'metal',
        lathe(
          [
            [0.2, 0],
            [0.2, 0.08],
            [0.1, 0.2],
            [0.085, 3.4],
            [0.13, 3.7],
            [0.13, 3.86],
            [0, 3.86],
          ],
          pick(detail, 20, 10, 6),
        ),
        {
          at: [x, 0.08, z],
          colour: SILVER,
        },
      );
      if (detail < 2) {
        part.add(
          'metal',
          tube(
            [
              [x, EAVES - 0.7, z],
              [x + inward * 0.22, EAVES - 0.2, z],
              [x + inward * 0.7, EAVES + 0.42, z],
            ],
            0.05,
            detail,
          ),
          {
            colour: SILVER,
          },
        );
      }
    }
    // A navy rib follows the curve of the roof.
    const rib = LINE.map(([x, y]): Point => [MIDDLE + (x - MIDDLE) * 0.965, y - 0.09, z]);
    part.add('gloss', tube(rib, 0.07, detail), { colour: NAVY });
  }
  roof(
    part,
    {
      line: LINE,
      material: 'gloss',
      colour: WHITE,
      stripes: [WHITE, WHITE, SILVER],
      tile: 1,
      rows: 0.1,
    },
    detail,
  );
  const ceiling = EAVES + 1.02;
  if (detail < 2) {
    // Small lights scattered over the ceiling, like stars.
    for (let index = 0; index < 60; index++) {
      const angle = 0.5 + ((index * 0.618) % 1) * (Math.PI - 1);
      part.add('glow', new SphereGeometry(0.028 + (index % 3) * 0.01, 7, 5), {
        at: [
          MIDDLE + Math.cos(angle) * 3.0,
          EAVES - 0.1 + Math.sin(angle) * 1.14,
          -0.4 - ((index * 0.29) % 17.2),
        ],
        colour: index % 4 ? ICE : '#ffe9b0',
      });
    }
    for (let index = 0; index < 5; index++) {
      const z = -1.8 - index * 3.6;
      bar(part, 'metal', [2.5, ceiling, z], [2.5, EAVES - 0.1, z], 0.02, SILVER, detail);
      part.add('bulb', new SphereGeometry(0.19, pick(detail, 20, 10, 6), pick(detail, 14, 8, 5)), {
        at: [2.5, EAVES - 0.26, z],
        colour: PAINT.bulb,
      });
      part.add('metal', new TorusGeometry(0.27, 0.018, 6, pick(detail, 30, 16, 9)), {
        at: [2.5, EAVES - 0.26, z],
        turn: [1.2, 0, 0],
        colour: SILVER,
      });
    }
  }
  for (const [z, facing] of [
    [0, 1],
    [-LENGTH, -1],
  ] as const) {
    const top = LINE.filter(([, y]) => y > EAVES + 0.45);
    gable(part, top, z, 'gloss', NAVY, detail);
    trimEnd(part, LINE, z + facing * 0.1, SILVER, { width: 0.08 }, detail);
    // A comet flies across each end, with its tail streaming behind it.
    const out = z + facing * 0.08;
    part.add('gold', cutout(star(8, 0.36, 0.15), 0.06, detail), {
      at: [MIDDLE + 0.9, EAVES + 0.76, out],
      turn: [0, facing > 0 ? 0 : Math.PI, 0],
      colour: PAINT.gold,
    });
    for (let streak = 0; streak < 4; streak++) {
      part.add(
        'glow',
        tube(
          [
            [MIDDLE + 0.65, EAVES + 0.66 + streak * 0.07, out + facing * 0.03],
            [MIDDLE - 0.2, EAVES + 0.62 + streak * 0.09, out + facing * 0.03],
            [MIDDLE - 1.2 + streak * 0.14, EAVES + 0.5 + streak * 0.12, out + facing * 0.03],
          ],
          0.022,
          detail,
        ),
        { colour: ICE },
      );
    }
  }
  planet(part, [MIDDLE, EAVES + 1.2, -2.6], '#c8794a', detail);
  planet(part, [MIDDLE, EAVES + 1.2, -LENGTH / 2], '#4a86c8', detail);
  planet(part, [MIDDLE, EAVES + 1.2, -LENGTH + 2.6], '#8a6bc0', detail);
  if (detail < 2) {
    // A telescope to look through while waiting.
    const [x, z] = [3.85, -1.3];
    for (let leg = 0; leg < 3; leg++) {
      const angle = (leg / 3) * Math.PI * 2;
      bar(
        part,
        'wood',
        [x, TOP + 0.85, z],
        [x + Math.cos(angle) * 0.3, TOP, z + Math.sin(angle) * 0.3],
        0.025,
        PAINT.oak,
        detail,
      );
    }
    const tubeAt = new Part();
    tubeAt.add('gold', new CylinderGeometry(0.07, 0.1, 0.8, 18), { colour: PAINT.brass });
    tubeAt.add('metal', new CylinderGeometry(0.115, 0.115, 0.08, 18), {
      at: [0, -0.4, 0],
      colour: SILVER,
    });
    part.join(tubeAt, { at: [x, TOP + 0.98, z], turn: [0, 0, 2.2] });
    for (const bench of [-7.4, -16.6]) {
      part.add('gloss', rounded([0.5, 0.1, 1.5], 0.04, detail), {
        at: [3.95, TOP + 0.45, bench],
        colour: NAVY,
      });
      for (const side of [-0.5, 0.5]) {
        part.add(
          'metal',
          lathe(
            [
              [0.16, 0],
              [0.05, 0.08],
              [0.05, 0.42],
              [0, 0.42],
            ],
            14,
          ),
          { at: [3.95, TOP, bench + side], colour: SILVER },
        );
      }
    }
  }
  bar(
    part,
    'glow',
    [RIGHT + 0.02, EAVES - 0.16, 0],
    [RIGHT + 0.02, EAVES - 0.16, -LENGTH],
    0.03,
    ICE,
    detail,
  );
  bar(part, 'glow', [LEFT, EAVES - 0.16, 0], [LEFT, EAVES - 0.16, -LENGTH], 0.03, ICE, detail);
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.5,
} satisfies ModelSource;
