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
  block,
  platform,
  roof,
} from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { bar, lathe, rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [WHITE, GREY, CYAN, DARK, COPPER] = ['#f1f5f7', '#a9b6c0', '#25e6dc', '#2b3942', '#c98a4a'];
/** One long wing, higher over the platform than over the train. */
const LINE: readonly Flat[] = [
  [LEFT - 0.3, EAVES + 0.02],
  [LEFT + 0.7, EAVES + 0.16],
  [MIDDLE, EAVES + 0.42],
  [RIGHT - 0.4, EAVES + 0.86],
  [RIGHT + 0.5, EAVES + 1.12],
];

/** A tall coil with a shining ball on top, which charges the launch. */
function coil(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  const segments = pick(detail, 28, 14, 8);
  part.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [0.42, 0],
        [0.42, 0.14],
        [0.26, 0.2],
        [0.22, 1.3],
        [0, 1.3],
      ],
      segments,
    ),
    { at: [x, y, z], size, colour: DARK },
  );
  const turns = pick(detail, 15, 8, 3);
  for (let ring = 0; ring < turns; ring++) {
    part.add('metal', new TorusGeometry(0.245, 0.035, pick(detail, 8, 5, 3), segments), {
      at: [x, y + (0.26 + (ring / turns) * 1.0) * size, z],
      turn: [Math.PI / 2, 0, 0],
      size,
      colour: COPPER,
    });
  }
  part.add('metal', new TorusGeometry(0.34, 0.09, pick(detail, 12, 7, 4), segments), {
    at: [x, y + 1.4 * size, z],
    turn: [Math.PI / 2, 0, 0],
    size,
    colour: '#e9eef2',
  });
  part.add('glow', new SphereGeometry(0.24, segments, pick(detail, 18, 10, 6)), {
    at: [x, y + 1.55 * size, z],
    size,
    colour: CYAN,
  });
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#98a4ad',
      floor: 'slabs',
      deck: '#e2e8ec',
      skirt: WHITE,
      skirtMaterial: 'gloss',
      line: CYAN,
      step: '#cbd4da',
      desk: WHITE,
    },
    detail,
  );
  for (const z of bays(5)) {
    // Each frame is one bent arm that reaches over the track from the platform side.
    const arm: Point[] = [
      [RIGHT - 0.1, 0.1, z],
      [RIGHT - 0.06, 2.6, z],
      [RIGHT - 0.16, EAVES + 0.4, z],
      [MIDDLE + 0.8, EAVES + 0.4, z],
      [MIDDLE - 0.6, EAVES + 0.14, z],
      [LEFT, EAVES - 0.1, z],
    ];
    part.add('gloss', tube(arm, pick(detail, 0.13, 0.13, 0.12), detail), { colour: WHITE });
    bar(part, 'gloss', [LEFT, 0.1, z], [LEFT, EAVES, z], 0.09, WHITE, detail);
    if (detail === 2) continue;
    part.add(
      'glow',
      tube(
        arm.slice(1, 5).map(([x, y]): Point => [x - 0.05, y - 0.13, z]),
        0.03,
        detail,
      ),
      { colour: CYAN },
    );
    for (const [x] of [[LEFT], [RIGHT - 0.1]] as const) {
      part.add('metal', new CylinderGeometry(0.2, 0.24, 0.14, 18), {
        at: [x, 0.16, z],
        colour: GREY,
      });
    }
  }
  roof(
    part,
    {
      line: LINE,
      material: 'gloss',
      colour: WHITE,
      stripes: [WHITE, WHITE, WHITE, '#d5dde3'],
      tile: 0.75,
      rows: 0.1,
    },
    detail,
  );
  for (const [x, y] of [LINE[0], LINE[4]] as [Flat, Flat]) {
    part.add(
      'gloss',
      tube(
        [
          [x, y, 0.14],
          [x, y, -LENGTH / 2],
          [x, y, -LENGTH - 0.14],
        ],
        0.08,
        detail,
      ),
      { colour: GREY },
    );
    part.add(
      'glow',
      tube(
        [
          [x, y - 0.12, 0.1],
          [x, y - 0.12, -LENGTH / 2],
          [x, y - 0.12, -LENGTH - 0.1],
        ],
        0.035,
        detail,
      ),
      { colour: CYAN },
    );
  }
  // A wave of energy, drawn across both ends.
  for (const [z, facing] of [
    [0.14, 1],
    [-LENGTH - 0.14, -1],
  ] as const) {
    part.add(
      'gloss',
      tube(
        LINE.map(([x, y]): Point => [x, y, z]),
        0.09,
        detail,
      ),
      { colour: GREY },
    );
    const wave = Array.from({ length: 25 }, (_, index): Point => {
      const share = index / 24;
      const swell = Math.sin(share * Math.PI) ** 2;
      return [
        LEFT + share * (RIGHT - LEFT),
        EAVES + 0.52 + share * 0.72 + Math.sin(share * Math.PI * 7) * 0.32 * swell,
        z + facing * 0.02,
      ];
    });
    part.add('glow', tube(wave, 0.035, detail), { colour: CYAN });
  }
  coil(part, [LEFT + 0.75, EAVES + 0.18, -4.5], 0.72, detail);
  coil(part, [LEFT + 0.75, EAVES + 0.18, -LENGTH / 2], 0.86, detail);
  coil(part, [LEFT + 0.75, EAVES + 0.18, -13.5], 0.72, detail);
  if (detail < 2) {
    // Panels of dials behind the train show how full the charge is.
    for (let bank = 0; bank < 6; bank++) {
      const z = -1.6 - bank * 2.95;
      part.add('gloss', rounded([0.22, 1.05, 2.3], 0.05, detail), {
        at: [LEFT, 0.72, z],
        colour: WHITE,
      });
      for (let cell = 0; cell < 7; cell++) {
        const isFull = cell < 4 + (bank % 3);
        block(
          part,
          isFull ? 'glow' : 'gloss',
          [0.03, 0.1 + cell * 0.07, 0.2],
          [LEFT + 0.12, 0.42 + cell * 0.035, z - 0.84 + cell * 0.28],
          isFull ? CYAN : '#54646e',
          detail,
        );
      }
    }
    for (let light = 0; light < 6; light++) {
      block(
        part,
        'glow',
        [0.14, 0.05, 2.2],
        [2.6, EAVES + 0.32, -1.6 - light * 2.95],
        '#e9ffff',
        detail,
      );
    }
    for (const z of [-1.3, -7.3, -10.8, -16.7]) {
      // Glass jars with something glowing inside.
      part.add('metal', new CylinderGeometry(0.22, 0.25, 0.16, 20), {
        at: [3.95, TOP + 0.08, z],
        colour: DARK,
      });
      part.add('glow', new CylinderGeometry(0.13, 0.13, 0.62, 16), {
        at: [3.95, TOP + 0.48, z],
        colour: CYAN,
      });
      for (let ring = 0; ring < 4; ring++) {
        part.add('metal', new TorusGeometry(0.19, 0.018, 6, 22), {
          at: [3.95, TOP + 0.24 + ring * 0.17, z],
          turn: [Math.PI / 2, 0, 0],
          colour: COPPER,
        });
      }
      part.add('metal', new CylinderGeometry(0.25, 0.22, 0.12, 20), {
        at: [3.95, TOP + 0.86, z],
        colour: DARK,
      });
    }
  }
  for (const x of POST_X)
    if (detail === 2) bar(part, 'gloss', [x, EAVES, 0], [x, EAVES, -LENGTH], 0.08, GREY, detail);
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.45,
} satisfies ModelSource;
