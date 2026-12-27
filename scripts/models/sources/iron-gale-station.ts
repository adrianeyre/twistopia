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
  lamps,
  platform,
  roof,
} from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { ENDS, backWall, drum, globe, hoop, spiral, wire } from '../kit/coasters.ts';
import { PAINT, bar, lathe, rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [IRON, DARK, COPPER, VERDIGRIS, PALE] = [
  '#5d727e',
  '#33424b',
  '#c77a45',
  '#7fb8a6',
  '#dbe6ea',
];
/** Two waves of green copper, one about to break over the other. */
const LINE: readonly Flat[] = Array.from({ length: 13 }, (_, index): Flat => {
  const share = index / 12;
  return [
    LEFT - 0.35 + share * (RIGHT - LEFT + 0.75),
    EAVES +
      0.06 +
      Math.sin(share * Math.PI) * 0.55 +
      Math.sin(share * Math.PI * 3) * 0.28 +
      share * 0.3,
  ];
});
const [LOW, HIGH] = [LINE[0] as Flat, LINE[12] as Flat];

/** Cups that catch the wind, on a thin mast. */
function cups(part: Part, [x, y, z]: Point, size: number, turn: number, detail: Detail): void {
  bar(part, 'metal', [x, y, z], [x, y + size * 1.5, z], 0.03, DARK, detail);
  part.add('metal', globe(detail, 12), { at: [x, y + size * 1.5, z], size: 0.07, colour: COPPER });
  for (let arm = 0; arm < 3; arm++) {
    const angle = turn + (arm / 3) * Math.PI * 2;
    const at: Point = [
      x + Math.cos(angle) * size * 0.62,
      y + size * 1.4,
      z + Math.sin(angle) * size * 0.62,
    ];
    bar(part, 'metal', [x, y + size * 1.4, z], at, 0.016, DARK, detail);
    part.add(
      'metal',
      lathe(
        [
          [0, 0],
          [0.09, 0.03],
          [0.15, 0.12],
          [0.16, 0.2],
          [0.13, 0.2],
          [0.1, 0.1],
          [0, 0.06],
        ],
        pick(detail, 16, 9, 6),
      ),
      { at, turn: [Math.PI / 2, 0, angle], colour: arm ? COPPER : PALE },
    );
  }
}

/** A dial with a brass rim, a white face and a needle. */
function dial(part: Part, [x, y, z]: Point, size: number, needle: number, detail: Detail): void {
  const face = new Part();
  drum(face, 'gold', [0, 0, 0], size, 0.09, PAINT.brass, detail);
  drum(face, 'glow', [0, 0, 0.05], size * 0.86, 0.02, '#eef6f2', detail);
  if (detail < 2) {
    for (let mark = 0; mark < 9; mark++) {
      const angle = -0.6 + (mark / 8) * (Math.PI + 1.2);
      block(
        face,
        'metal',
        [size * 0.05, size * 0.16, 0.02],
        [Math.cos(angle) * size * 0.68, Math.sin(angle) * size * 0.68, 0.07],
        mark > 6 ? '#b9352b' : DARK,
        detail,
        [0, 0, angle - Math.PI / 2],
      );
    }
    bar(
      face,
      'metal',
      [0, 0, 0.08],
      [Math.cos(needle) * size * 0.6, Math.sin(needle) * size * 0.6, 0.08],
      size * 0.035,
      '#b9352b',
      detail,
    );
  }
  part.join(face, { at: [x, y, z], turn: [0, -Math.PI / 2, 0] });
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#87939a',
      floor: 'slabs',
      deck: '#a9b6bc',
      skirt: IRON,
      skirtMaterial: 'metal',
      line: COPPER,
      step: '#8d9ba2',
      desk: DARK,
    },
    detail,
  );
  backWall(
    part,
    { material: 'metal', colours: [IRON, '#54676f', '#667c88'], boards: 24, cap: COPPER },
    detail,
  );
  for (const z of bays(6)) {
    for (const x of POST_X) {
      const inward = x === LEFT ? 1 : -1;
      // Cast iron columns, with a ring at the foot, the waist and the top.
      part.add(
        'metal',
        lathe(
          [
            [0, 0],
            [0.2, 0],
            [0.2, 0.18],
            [0.12, 0.3],
            [0.1, 1.3],
            [0.14, 1.36],
            [0.1, 1.42],
            [0.085, 3.3],
            [0.17, 3.5],
            [0.17, 3.62],
            [0, 3.62],
          ],
          pick(detail, 16, 9, 5),
        ),
        { at: [x, 0.1, z], colour: DARK },
      );
      bar(
        part,
        'metal',
        [x, 3.6, z],
        [x, x === LEFT ? LOW[1] + 0.05 : HIGH[1] + 0.05, z],
        0.07,
        DARK,
        detail,
      );
      if (detail === 2) continue;
      part.add('metal', hoop(0.13, 0.03, detail, 18), {
        at: [x, 1.45, z],
        turn: [Math.PI / 2, 0, 0],
        colour: COPPER,
      });
      // Brackets that curl like a gust of wind.
      const curl = spiral(
        [x + inward * 0.36, 3.62, z],
        0.32,
        0.05,
        1.6,
        20,
        inward > 0 ? Math.PI : 0,
      );
      part.add(
        'metal',
        wire(
          curl.map(([a, b, c]) => [a, b, c] as const),
          0.03,
          detail,
        ),
        { colour: COPPER },
      );
    }
    part.add(
      'metal',
      tube(
        LINE.filter((_, index) => index % 2 === 0).map(([x, y]): Point => [x, y - 0.08, z]),
        0.06,
        detail,
      ),
      { colour: DARK },
    );
  }
  roof(
    part,
    {
      line: LINE,
      material: 'metal',
      colour: VERDIGRIS,
      stripes: [VERDIGRIS, '#74ab9a', VERDIGRIS, '#8cc3b1'],
      tile: 0.62,
      rows: 0.1,
    },
    detail,
  );
  for (const [x, y] of [LOW, HIGH]) {
    bar(part, 'metal', [x, y, 0.12], [x, y, -LENGTH - 0.12], 0.075, COPPER, detail);
  }
  for (const [z, facing] of ENDS) {
    const out = z + facing * 0.14;
    part.add(
      'metal',
      tube(
        LINE.map(([x, y]): Point => [x, y + 0.02, out]),
        0.08,
        detail,
      ),
      { colour: COPPER },
    );
    // The gale itself, drawn in iron: three curls with a lamp in the eye of each one.
    for (const [x, size, start] of [
      [LEFT + 1.0, 0.44, 0.4],
      [MIDDLE + 0.1, 0.34, 1.4],
      [RIGHT - 1.1, 0.52, 0.2],
    ] as const) {
      const y = EAVES + 0.98 + size + (x > MIDDLE + 1 ? 0.32 : 0);
      part.add(
        'metal',
        wire(spiral([x, y, out], size, 0.08, 1.75, pick(detail, 30, 16, 8), start), 0.05, detail),
        { colour: DARK },
      );
      part.add('bulb', globe(detail, 14), { at: [x, y, out], size: 0.1, colour: '#cfeaff' });
      bar(part, 'metal', [x, y - size, out], [x, y - size - 0.45, out], 0.05, DARK, detail);
    }
  }
  cups(part, [MIDDLE + 0.6, EAVES + 0.75, -4.5], 0.85, 0.4, detail);
  cups(part, [MIDDLE + 0.6, EAVES + 0.75, -9], 1.05, 1.3, detail);
  cups(part, [MIDDLE + 0.6, EAVES + 0.75, -13.5], 0.85, 2.2, detail);
  lamps(part, EAVES - 0.36, detail);
  if (detail === 2) return part;
  for (let index = 0; index < 5; index++) {
    dial(part, [LEFT + 0.1, 0.72, -2.2 - index * 3.4], 0.34, 0.6 + index * 0.55, detail);
  }
  // A barometer as tall as a clock, and glass jars that tell when a storm is near.
  for (const z of [-7.3, -11]) {
    part.add('wood', rounded([0.34, 1.7, 0.5], 0.05, detail), {
      at: [3.95, TOP + 0.85, z],
      colour: '#6b3f28',
    });
    drum(part, 'gold', [3.76, TOP + 1.3, z], 0.2, 0.06, PAINT.brass, detail);
    part.add('glow', rounded([0.05, 0.62, 0.1], 0.02, detail), {
      at: [3.77, TOP + 0.62, z],
      colour: '#ff8a5a',
    });
  }
  for (const z of [-0.95, -1.75, -16.2, -17]) {
    part.add(
      'glass',
      lathe(
        [
          [0, 0],
          [0.2, 0.02],
          [0.22, 0.5],
          [0.1, 0.72],
          [0, 0.72],
        ],
        18,
      ),
      { at: [3.9, TOP + 0.1, z], colour: '#bfe0e8' },
    );
    part.add('metal', rounded([0.5, 0.12, 0.5], 0.04, detail), {
      at: [3.9, TOP + 0.06, z],
      colour: COPPER,
    });
    part.add('glow', globe(detail, 12), {
      at: [3.9, TOP + 0.34, z],
      size: [0.12, 0.16, 0.12],
      colour: '#a7dcff',
    });
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.55,
} satisfies ModelSource;
