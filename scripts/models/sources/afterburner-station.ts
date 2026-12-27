import { CylinderGeometry, SphereGeometry } from 'three';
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
  gable,
  platform,
  roof,
  trimEnd,
} from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { PAINT, bar, beam, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [STEEL, ORANGE, NAVY, YELLOW, PALE] = ['#8f9ba5', '#ee6a24', '#2b3b52', '#f3c02d', '#dfe5e9'];
/** The round roof of a hangar. */
const LINE: readonly Flat[] = Array.from({ length: 11 }, (_, index) => {
  const angle = Math.PI * (1 - index / 10);
  return [MIDDLE + Math.cos(angle) * 3.15, EAVES - 0.05 + Math.sin(angle) * 1.05] as const;
});

/** A striped sock that shows which way the wind blows. */
function windsock(part: Part, [x, y, z]: Point, detail: Detail): void {
  bar(part, 'metal', [x, y, z], [x, y + 1.25, z], 0.035, PALE, detail);
  const sock = sheet(
    pick(detail, 20, 12, 7),
    pick(detail, 20, 10, 5),
    (u, v) => {
      const angle = u * Math.PI * 2;
      const radius = 0.17 - v * 0.09;
      return [
        x + Math.cos(angle) * radius,
        y + 1.12 - v * v * 0.32 + Math.sin(angle) * radius,
        z - 0.05 - v * 1.15,
      ];
    },
    true,
  );
  part.add('cloth', sock, {
    colour: (_x, _y, pz) => (Math.floor((z - pz) / 0.24) % 2 ? PAINT.white : ORANGE),
  });
}

/** A radar dish on a turning head. */
function radar(part: Part, [x, y, z]: Point, detail: Detail): void {
  const sides = pick(detail, 32, 16, 8);
  part.add(
    'metal',
    lathe(
      [
        [0.3, 0],
        [0.28, 0.12],
        [0.12, 0.2],
        [0.1, 0.5],
        [0, 0.5],
      ],
      sides,
    ),
    { at: [x, y, z], colour: NAVY },
  );
  const dish = new Part();
  dish.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [0.24, 0.04],
        [0.46, 0.15],
        [0.62, 0.32],
        [0.6, 0.34],
        [0.44, 0.19],
        [0.22, 0.08],
        [0, 0.045],
      ],
      sides,
    ),
    { colour: PALE },
  );
  bar(dish, 'metal', [0, 0, 0], [0, 0.46, 0], 0.02, NAVY, detail);
  dish.add('glow', new SphereGeometry(0.06, 12, 8), { at: [0, 0.47, 0], colour: ORANGE });
  part.join(dish, { at: [x, y + 0.6, z], turn: [0.9, 0.7, 0] });
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#6d757b',
      floor: 'slabs',
      deck: '#b9c1c7',
      skirt: NAVY,
      skirtMaterial: 'gloss',
      line: YELLOW,
      step: '#a5aeb5',
      desk: ORANGE,
    },
    detail,
  );
  // Warning stripes along the front of the platform.
  const stripes = pick(detail, 45, 22, 0);
  for (let index = 0; index < stripes; index++) {
    part.box('gloss', [0.02, 0.2, LENGTH / stripes / 2], {
      at: [1.17, TOP - 0.22, -((index + 0.5) * LENGTH) / stripes],
      turn: [0.5, 0, 0],
      colour: YELLOW,
    });
  }
  for (const z of bays(6)) {
    for (const x of POST_X) {
      // Two thin legs with crossed braces between them.
      for (const shift of [-0.16, 0.16])
        beam(part, [x, 0.1, z + shift], [x, EAVES, z + shift], 0.09, STEEL);
      if (detail === 2) continue;
      for (let step = 0; step < 5; step++) {
        const y = 0.35 + step * 0.72;
        bar(part, 'metal', [x, y, z - 0.16], [x, y + 0.72, z + 0.16], 0.022, STEEL, detail);
        bar(part, 'metal', [x, y, z + 0.16], [x, y + 0.72, z - 0.16], 0.022, STEEL, detail);
      }
    }
    const inner = LINE.map(([x, y]): Point => [MIDDLE + (x - MIDDLE) * 0.97, y - 0.06, z]);
    part.add('metal', tube(inner, 0.05, detail), { colour: ORANGE });
    if (detail === 2) continue;
    const lower = LINE.slice(2, 9).map(([x, y]): Point => [
      MIDDLE + (x - MIDDLE) * 0.95,
      EAVES + (y - EAVES) * 0.72,
      z,
    ]);
    part.add('metal', tube(lower, 0.03, detail), { colour: STEEL });
    LINE.slice(2, 8).forEach(([x, y], index) => {
      const to = lower[index + (index % 2 ? 0 : 1)] as Point;
      bar(part, 'metal', [MIDDLE + (x - MIDDLE) * 0.97, y - 0.06, z], to, 0.02, STEEL, detail);
    });
  }
  roof(
    part,
    {
      line: LINE,
      material: 'metal',
      colour: PALE,
      stripes: [PALE, '#cdd5da'],
      tile: 0.36,
      rows: 0.1,
    },
    detail,
  );
  for (const [z, facing] of [
    [0, 1],
    [-LENGTH, -1],
  ] as const) {
    const top = LINE.filter(([, y]) => y > EAVES + 0.35);
    gable(part, top, z, 'gloss', NAVY, detail);
    trimEnd(part, LINE, z + facing * 0.1, ORANGE, {}, detail);
    // A pair of wings and a flame.
    const out = z + facing * 0.08;
    for (const side of [-1, 1]) {
      for (let feather = 0; feather < 4; feather++) {
        part.add('gold', rounded([1.35 - feather * 0.24, 0.09, 0.05], 0.03, detail), {
          at: [MIDDLE + side * (0.98 - feather * 0.12), EAVES + 0.8 - feather * 0.1, out],
          turn: [0, 0, side * 0.12],
          colour: PAINT.brass,
        });
      }
    }
    part.add(
      'glow',
      lathe(
        [
          [0, 0],
          [0.16, 0.12],
          [0.2, 0.28],
          [0.1, 0.5],
          [0, 0.72],
        ],
        pick(detail, 20, 12, 7),
      ),
      {
        at: [MIDDLE, EAVES + 0.4, out],
        size: [1, 1, 0.4],
        colour: (_x, y) => (y < EAVES + 0.62 ? '#ffd35a' : ORANGE),
      },
    );
  }
  radar(part, [MIDDLE - 0.6, EAVES + 0.95, -5.2], detail);
  windsock(part, [MIDDLE + 0.4, EAVES + 0.98, -12.2], detail);
  // Three tanks behind the train, with pipes to the launch.
  for (const z of [-3, -9, -15]) {
    part.add('gloss', new CylinderGeometry(0.3, 0.3, 3.1, pick(detail, 26, 13, 7)), {
      at: [LEFT, 0.62, z],
      turn: [Math.PI / 2, 0, 0],
      colour: PALE,
    });
    for (const end of [-1, 1]) {
      part.add('gloss', new SphereGeometry(0.3, pick(detail, 26, 13, 7), pick(detail, 14, 8, 5)), {
        at: [LEFT, 0.62, z + end * 1.55],
        size: [1, 1, 0.6],
        colour: ORANGE,
      });
      if (detail < 2) block(part, 'metal', [0.5, 0.4, 0.14], [LEFT, 0.3, z + end], NAVY, detail);
    }
    if (detail === 2) continue;
    bar(part, 'metal', [LEFT, 0.9, z], [LEFT, 1.15, z], 0.05, STEEL, detail);
    const wheel = new Part();
    wheel.add('gloss', new CylinderGeometry(0.14, 0.14, 0.03, 16), { colour: PAINT.red });
    part.join(wheel, { at: [LEFT, 1.16, z] });
  }
  if (detail < 2) {
    for (let index = 0; index < 6; index++) {
      const z = -1.5 - index * 3;
      part.add('metal', new CylinderGeometry(0.1, 0.3, 0.22, 20), {
        at: [2.5, EAVES + 0.12, z],
        colour: NAVY,
      });
      part.add('bulb', new SphereGeometry(0.16, 16, 10), {
        at: [2.5, EAVES, z],
        colour: PAINT.bulb,
      });
      bar(part, 'metal', [2.5, EAVES + 0.2, z], [2.5, EAVES + 0.9, z], 0.02, PAINT.iron, detail);
    }
    for (const z of [-1.1, -7.3, -10.9, -16.8]) {
      // Flight cases, stacked by the fence.
      part.add('gloss', rounded([0.55, 0.45, 0.8], 0.04, detail), {
        at: [3.95, TOP + 0.23, z],
        colour: NAVY,
      });
      part.add('gloss', rounded([0.42, 0.32, 0.55], 0.04, detail), {
        at: [3.98, TOP + 0.62, z + 0.05],
        colour: ORANGE,
      });
      for (const y of [0.05, 0.42])
        block(part, 'metal', [0.58, 0.04, 0.83], [3.95, TOP + y, z], STEEL, detail);
    }
  }
  // Lights along both edges of the roof, as on a runway.
  for (let index = 0; index < pick(detail, 24, 12, 0); index++) {
    const z = -((index + 0.5) * LENGTH) / pick(detail, 24, 12, 1);
    for (const x of [LEFT - 0.26, RIGHT + 0.26]) {
      part.add('glow', new SphereGeometry(0.06, 10, 7), {
        at: [x, EAVES + 0.02, z],
        colour: index % 3 ? '#ffffff' : ORANGE,
      });
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.55,
} satisfies ModelSource;
