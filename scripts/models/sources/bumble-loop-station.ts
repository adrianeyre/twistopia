import { CylinderGeometry } from 'three';
import { cutout, polygon } from '../kit/buildings.ts';
import {
  EAVES,
  LEFT,
  LENGTH,
  MIDDLE,
  POST_X,
  RIGHT,
  TOP,
  bays,
  platform,
  roof,
} from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { ENDS, backWall, bee, flowers, globe, wire } from '../kit/coasters.ts';
import { bar, lathe, tube } from '../kit/fairground.ts';
import { lettering } from '../kit/letters.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [HONEY, AMBER, BROWN, CREAM, GREEN] = ['#ffc933', '#f0a21c', '#6b4726', '#fff3cf', '#8fc95a'];
const RISE = 1.5;
/** The top half of a honeycomb cell. */
const LINE: readonly Flat[] = [
  [LEFT - 0.35, EAVES + 0.05],
  [LEFT + 0.95, EAVES + RISE],
  [RIGHT - 0.95, EAVES + RISE],
  [RIGHT + 0.35, EAVES + 0.05],
];
const hexagon = (radius: number) =>
  polygon(
    Array.from({ length: 6 }, (_, index): Flat => {
      const angle = (index / 6) * Math.PI * 2;
      return [Math.cos(angle) * radius, Math.sin(angle) * radius];
    }),
  );

/** One cell of comb, which stands out from the roof with honey inside. */
function cell(
  part: Part,
  at: Point,
  slope: number,
  radius: number,
  full: boolean,
  detail: Detail,
): void {
  const whole = new Part();
  whole.add('gloss', new CylinderGeometry(radius, radius, 0.16, 6), { colour: AMBER });
  if (detail < 2) {
    whole.add(
      full ? 'glow' : 'gloss',
      new CylinderGeometry(radius * 0.78, radius * 0.78, 0.18, 6),
      {
        colour: full ? '#ffd25a' : BROWN,
      },
    );
  }
  part.join(whole, { at, turn: [0, 0, slope] });
}

/** Honey that runs over an edge, in drops of different lengths. The edge runs along Z. */
function drips(part: Part, x: number, y: number, detail: Detail): void {
  const count = pick(detail, 34, 17, 0);
  for (let index = 0; index < count; index++) {
    const z = 0.02 - ((index + 0.5) / count) * (LENGTH + 0.04);
    const long = 0.14 + Math.abs(Math.sin(index * 2.7)) * 0.36;
    part.add(
      'gloss',
      lathe(
        [
          [0, 0],
          [0.075, 0.03],
          [0.1, 0.09],
          [0.075, 0.19],
          [0.09, long + 0.05],
          [0.17, long + 0.14],
          [0, long + 0.16],
        ],
        pick(detail, 10, 6, 4),
      ),
      { at: [x, y - long, z], colour: HONEY },
    );
  }
  part.add(
    'gloss',
    tube(
      [
        [x, y + 0.08, 0.14],
        [x, y + 0.08, -LENGTH / 2],
        [x, y + 0.08, -LENGTH - 0.14],
      ],
      0.13,
      detail,
    ),
    { colour: HONEY },
  );
}

/** A pot of honey with a cloth lid. */
function pot(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  const whole = new Part();
  const sides = pick(detail, 24, 12, 6);
  whole.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [0.26, 0],
        [0.36, 0.14],
        [0.38, 0.36],
        [0.3, 0.56],
        [0.27, 0.64],
        [0, 0.64],
      ],
      sides,
    ),
    { colour: AMBER },
  );
  whole.add(
    'cloth',
    lathe(
      [
        [0.29, 0.56],
        [0.34, 0.58],
        [0.29, 0.66],
        [0.27, 0.72],
        [0, 0.76],
      ],
      sides,
    ),
    { colour: CREAM },
  );
  whole.join(
    lettering(
      'HONEY',
      { high: 0.13, deep: 0.02, stroke: 0.2, colour: BROWN, material: 'gloss' },
      detail,
    ),
    {
      at: [0, 0.23, 0.375],
    },
  );
  // It faces the train.
  part.join(whole, { at: [x, y, z], turn: [0, -Math.PI / 2, 0], size });
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#a5c97a',
      floor: 'boards',
      deck: '#e8c27a',
      skirt: AMBER,
      skirtMaterial: 'gloss',
      line: BROWN,
      step: '#d9a95a',
      desk: GREEN,
    },
    detail,
  );
  backWall(
    part,
    { material: 'gloss', colours: [CREAM, HONEY], boards: 24, top: 1.05, cap: BROWN },
    detail,
  );
  for (const z of bays(6)) {
    for (const x of POST_X) {
      bar(part, 'wood', [x, 0.08, z], [x, EAVES + 0.1, z], 0.1, BROWN, detail);
      if (detail === 2) continue;
      for (const y of [0.9, 1.9, 2.9]) {
        part.add('gloss', new CylinderGeometry(0.125, 0.125, 0.42, pick(detail, 16, 8, 5)), {
          at: [x, y + 0.2, z],
          colour: HONEY,
        });
      }
      const inward = x === LEFT ? 1 : -1;
      bar(
        part,
        'wood',
        [x, EAVES - 0.5, z],
        [x + inward * 0.55, EAVES + 0.4, z],
        0.055,
        BROWN,
        detail,
      );
    }
    LINE.slice(1).forEach(([x1, y1], index) => {
      const [x0, y0] = LINE[index] as Flat;
      bar(part, 'wood', [x0, y0 - 0.06, z], [x1, y1 - 0.06, z], 0.075, BROWN, detail);
    });
  }
  roof(
    part,
    {
      line: LINE,
      material: 'gloss',
      colour: HONEY,
      stripes: [HONEY, '#f9b928'],
      tile: 1.4,
      rows: 0.04,
    },
    detail,
  );
  // Comb covers all three sides of the roof.
  const [across, step] = [0.62, 1.08];
  LINE.slice(1).forEach(([x1, y1], face) => {
    const [x0, y0] = LINE[face] as Flat;
    const long = Math.hypot(x1 - x0, y1 - y0);
    const slope = Math.atan2(y1 - y0, x1 - x0);
    const rows = face === 1 ? 3 : 2;
    for (let row = 0; row < rows; row++) {
      const share = (row + 0.5) / rows;
      const [x, y] = [x0 + (x1 - x0) * share, y0 + (y1 - y0) * share];
      const count = detail === 2 ? 5 : 15;
      for (let index = 0; index < count; index++) {
        if (detail < 2 && (index * 7 + row * 3 + face * 5) % 6 === 0) continue;
        const z = -0.9 - (index * (LENGTH - 1.8)) / (count - 1) + (row % 2 ? step / 2 : 0);
        if (z > -0.6 || z < -LENGTH + 0.6) continue;
        const lift = 0.07;
        cell(
          part,
          [x - Math.sin(slope) * lift, y + Math.cos(slope) * lift, z],
          slope,
          Math.min(across, long / rows / 1.75),
          (index * 5 + row + face * 2) % 4 === 0,
          detail,
        );
      }
    }
  });
  for (const x of [LEFT - 0.36, RIGHT + 0.36]) drips(part, x, EAVES + 0.02, detail);
  for (const [z, facing] of ENDS) {
    const front = z + facing * 0.12;
    part.add(
      'gloss',
      wire(
        LINE.flatMap(([x, y], index): Point[] => {
          const next = LINE[index + 1];
          if (!next) return [[x, y, front]];
          return [0, 0.04, 0.5, 0.96].map((share): Point => [
            x + (next[0] - x) * share,
            y + (next[1] - y) * share,
            front,
          ]);
        }),
        0.12,
        detail,
      ),
      { colour: BROWN },
    );
    // Cells fill the end of the roof round the sign. The light shines through them.
    const comb = new Part();
    for (const [x, y, full] of [
      [-2.0, 0.42, true],
      [2.0, 0.42, true],
      [-1.42, 0.76, false],
      [1.42, 0.76, false],
      [-1.42, 0.1, false],
      [1.42, 0.1, false],
    ] as const) {
      comb.add('gloss', cutout(hexagon(0.38), 0.12, detail), {
        at: [x, y + 0.2, 0],
        colour: AMBER,
      });
      comb.add(full ? 'glow' : 'gloss', cutout(hexagon(0.29), 0.12, detail), {
        at: [x, y + 0.2, 0.03],
        colour: full ? '#ffd25a' : HONEY,
      });
    }
    comb.box('wood', [RIGHT - LEFT + 0.4, 0.14, 0.12], {
      at: [0, 0.02, 0],
      colour: BROWN,
    });
    comb.add(
      'gloss',
      cutout(
        polygon([
          [-1.1, 0.12],
          [1.1, 0.12],
          [1.35, 0.6],
          [1.1, 1.08],
          [-1.1, 1.08],
          [-1.35, 0.6],
        ]),
        0.1,
        detail,
      ),
      {
        at: [0, 0.08, 0.06],
        colour: CREAM,
      },
    );
    comb.join(
      lettering(
        'HONEY',
        { high: 0.5, deep: 0.07, stroke: 0.2, colour: BROWN, material: 'gloss' },
        detail,
      ),
      {
        at: [0, 0.43, 0.16],
      },
    );
    part.join(comb, {
      at: [MIDDLE, EAVES + 0.05, z + facing * 0.02],
      turn: [0, facing > 0 ? 0 : Math.PI, 0],
    });
    // A bee rests on top, on a springy stalk.
    const [bx, bz] = [MIDDLE + facing * 0.6, z - facing * 0.7];
    part.add(
      'metal',
      wire(
        Array.from({ length: 30 }, (_, index): Point => {
          const share = index / 29;
          return [
            bx + Math.cos(index * 1.1) * 0.07,
            EAVES + RISE + share * 0.62,
            bz + Math.sin(index * 1.1) * 0.07,
          ];
        }),
        0.018,
        detail,
      ),
      { colour: BROWN },
    );
    bee(
      part,
      { at: [bx, EAVES + RISE + 0.92, bz], turn: [0.1, facing > 0 ? Math.PI : 0, 0], size: 1.9 },
      detail,
    );
  }
  bee(part, { at: [MIDDLE - 0.5, EAVES + RISE + 0.5, -9], turn: [0, -0.8, 0], size: 1.5 }, detail);
  if (detail === 2) return part;
  // Drops of honey light the platform.
  for (let index = 0; index < 6; index++) {
    const z = -1.5 - index * 3;
    bar(part, 'metal', [2.5, EAVES + RISE, z], [2.5, EAVES + 0.24, z], 0.016, BROWN, detail);
    part.add(
      'bulb',
      lathe(
        [
          [0, 0],
          [0.13, 0.05],
          [0.18, 0.16],
          [0.13, 0.3],
          [0.03, 0.46],
          [0, 0.48],
        ],
        pick(detail, 16, 8, 5),
      ),
      { at: [2.5, EAVES - 0.22, z], colour: '#ffcf5a' },
    );
  }
  for (const [z, size] of [
    [-7.2, 1.15],
    [-10.8, 1.15],
    [-1.2, 1.0],
    [-16.8, 1.0],
  ] as const) {
    pot(part, [3.84, TOP, z], size, detail);
  }
  bee(part, { at: [3.84, TOP + 1.07, -7.2], turn: [0, 1.2, 0], size: 0.9 }, detail);
  // Boxes of flowers, for the workers.
  for (const z of [-8.35, -9.65]) {
    part.box('wood', [0.4, 0.34, 0.95], { at: [3.9, TOP + 0.17, z], colour: GREEN, vary: 0.05 });
    part.box('matte', [0.32, 0.04, 0.87], { at: [3.9, TOP + 0.34, z], colour: BROWN });
    flowers(
      part,
      Array.from(
        { length: 7 },
        (_, index) =>
          [
            [3.84 + (index % 2) * 0.13, TOP + 0.34, z - 0.36 + index * 0.12],
            0.3 + (index % 3) * 0.09,
            ['#ff8fb4', '#ffffff', '#b58cf0'][index % 3] ?? '#ffffff',
          ] as const,
      ),
      detail,
      0.1,
    );
  }
  // Painted bees fly in a row behind the train.
  for (let index = 0; index < 7; index++) {
    part.add('gloss', globe(detail, 16), {
      at: [LEFT + 0.05, 0.62 + (index % 2) * 0.12, -1.6 - index * 2.45],
      size: [0.04, 0.17, 0.25],
      colour: (_x, _y, z) => (Math.floor((z + 40) * 9) % 2 ? BROWN : AMBER),
    });
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.5,
} satisfies ModelSource;
