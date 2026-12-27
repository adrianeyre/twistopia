import { cutout, polygon, smooth } from '../kit/buildings.ts';
import { block } from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { drum, globe, hoop, spiral, wire } from '../kit/coasters.ts';
import { bar, lathe } from '../kit/fairground.ts';
import { lettering } from '../kit/letters.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';

/** A weather station on an iron tower. The track winds down round it, 14 m from its middle. */
const [IRON, DARK, COPPER, VERDIGRIS, PALE] = [
  '#5d727e',
  '#33424b',
  '#c77a45',
  '#7fb8a6',
  '#dbe6ea',
];
const TOP = 19;
/** Half the width of the tower, which narrows in a curve. */
const half = (y: number): number => 0.75 + 4.4 * (1 - Math.min(1, y / TOP)) ** 1.7;

function tower(part: Part, detail: Detail): void {
  const levels = [0, 3.4, 6.6, 9.6, 12.4, 14.9, 17.1, TOP];
  const corners: readonly Flat[] = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const at = ([x, z]: Flat, y: number): Point => [x * half(y), y, z * half(y)];
  levels.slice(1).forEach((y, index) => {
    const below = levels[index] as number;
    corners.forEach((corner, side) => {
      const next = corners[(side + 1) % 4] as Flat;
      const thick = 0.24 - index * 0.018;
      bar(part, 'metal', at(corner, below), at(corner, y), thick, IRON, detail);
      bar(part, 'metal', at(corner, y), at(next, y), thick * 0.62, DARK, detail);
      if (detail === 2 && index > 3) return;
      bar(part, 'metal', at(corner, below), at(next, y), thick * 0.42, DARK, detail);
      bar(part, 'metal', at(next, below), at(corner, y), thick * 0.42, DARK, detail);
      if (detail < 2) {
        // Copper plates cover the joints.
        block(part, 'metal', [0.42, 0.42, 0.42], at(corner, y), COPPER, detail, [
          0,
          Math.PI / 4,
          0,
        ]);
      }
    });
  });
  for (const corner of corners) {
    const [x, , z] = at(corner, 0);
    part.add(
      'matte',
      lathe(
        [
          [0, 0],
          [0.95, 0],
          [0.8, 0.5],
          [0.5, 0.62],
          [0, 0.62],
        ],
        pick(detail, 20, 10, 6),
      ),
      { at: [x, 0, z], colour: '#98a3a8' },
    );
  }
  // Curled ironwork fills the arch between each pair of feet.
  if (detail < 2) {
    for (let side = 0; side < 4; side++) {
      const face = new Part();
      for (const flip of [-1, 1]) {
        face.add(
          'metal',
          wire(
            spiral(
              [flip * 2.1, 2.25, 4.45],
              0.95,
              0.1,
              1.6,
              26,
              flip > 0 ? Math.PI / 2 : Math.PI / 2 + 1,
            ).map(([x, y, z]): Point => [x, y, z]),
            0.075,
            detail,
          ),
          { colour: COPPER },
        );
      }
      part.join(face, { turn: [0, (side * Math.PI) / 2, 0] });
    }
  }
}

/** The room at the top, all windows, under a copper roof. */
function lookout(part: Part, detail: Detail): void {
  const sides = 8;
  const flat = Math.PI / sides;
  part.add(
    'metal',
    lathe(
      [
        [0, TOP - 0.7],
        [1.0, TOP - 0.5],
        [2.35, TOP + 0.1],
        [2.4, TOP + 0.3],
        [0, TOP + 0.3],
      ],
      pick(detail, 24, 12, 8),
    ),
    { colour: VERDIGRIS },
  );
  part.add(
    'glow',
    lathe(
      [
        [1.5, TOP + 0.3],
        [1.5, TOP + 2.1],
      ],
      sides,
    ),
    { turn: [0, flat, 0], colour: '#ffe0a0' },
  );
  for (let side = 0; side < sides; side++) {
    const angle = (side / sides) * Math.PI * 2 + flat;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    bar(
      part,
      'metal',
      [c * 1.55, TOP + 0.3, s * 1.55],
      [c * 1.55, TOP + 2.1, s * 1.55],
      0.09,
      DARK,
      detail,
    );
    if (detail === 2) continue;
    bar(
      part,
      'metal',
      [c * 2.25, TOP + 0.3, s * 2.25],
      [c * 2.25, TOP + 1.05, s * 2.25],
      0.035,
      COPPER,
      detail,
    );
  }
  if (detail < 2) {
    for (const [y, radius, thick] of [
      [TOP + 1.05, 2.25, 0.045],
      [TOP + 0.7, 2.25, 0.025],
      [TOP + 1.15, 1.54, 0.04],
    ] as const) {
      part.add('metal', hoop(radius, thick, detail, 40), {
        at: [0, y, 0],
        turn: [Math.PI / 2, 0, 0],
        colour: y > TOP + 1.1 ? DARK : COPPER,
      });
    }
  }
  part.add(
    'metal',
    lathe(
      [
        [2.05, TOP + 2.0],
        [2.1, TOP + 2.12],
        [1.5, TOP + 2.6],
        [0.8, TOP + 3.3],
        [0.22, TOP + 3.75],
        [0.12, TOP + 4.0],
        [0, TOP + 4.0],
      ],
      pick(detail, 24, 14, 8),
    ),
    { colour: VERDIGRIS },
  );
}

/** A great arrow with a storm cloud for its tail, over the four points of the compass. */
function vane(part: Part, detail: Detail): void {
  const y = TOP + 6.1;
  bar(part, 'metal', [0, TOP + 3.9, 0], [0, y + 0.9, 0], 0.09, DARK, detail);
  part.add('gold', globe(detail, 18), { at: [0, y + 0.95, 0], size: 0.2, colour: '#e2a93b' });
  part.add('gold', globe(detail, 18), { at: [0, TOP + 4.25, 0], size: 0.24, colour: '#e2a93b' });
  ['N', 'E', 'S', 'W'].forEach((letter, index) => {
    const angle = (index * Math.PI) / 2;
    const arm = new Part();
    bar(arm, 'metal', [0, 0, 0], [0, 0, 1.35], 0.05, DARK, detail);
    arm.join(
      lettering(
        letter,
        { high: 0.62, stroke: 0.2, deep: 0.1, colour: COPPER, material: 'metal' },
        detail,
      ),
      {
        at: [0, -0.28, 1.45],
      },
    );
    part.join(arm, { at: [0, TOP + 4.75, 0], turn: [0, angle, 0] });
  });
  const arrow = new Part();
  bar(arrow, 'metal', [-3.3, 0, 0], [3.4, 0, 0], 0.1, COPPER, detail);
  arrow.add(
    'metal',
    cutout(
      polygon([
        [3.0, -0.85],
        [4.9, 0],
        [3.0, 0.85],
        [3.45, 0],
      ]),
      0.14,
      detail,
    ),
    { at: [0, 0, -0.07], colour: COPPER },
  );
  // The cloud is flat, like everything on a vane, and puffs its gust along the shaft.
  arrow.add(
    'metal',
    cutout(
      smooth([
        [-1.0, -0.35],
        [-0.7, 0.2],
        [-1.2, 0.85],
        [-1.95, 0.85],
        [-2.6, 1.35],
        [-3.5, 1.15],
        [-3.9, 0.5],
        [-4.7, 0.35],
        [-4.8, -0.45],
        [-4.0, -0.75],
        [-2.6, -0.65],
        [-1.7, -0.8],
      ]),
      0.18,
      detail,
    ),
    { at: [0, 0, -0.09], colour: PALE },
  );
  if (detail < 2) {
    for (const facing of [-1, 1]) {
      for (const [x, cy, size] of [
        [-1.5, 0.05, 0.42],
        [-2.8, 0.45, 0.58],
        [-3.95, -0.1, 0.42],
      ] as const) {
        arrow.add(
          'metal',
          wire(spiral([x, cy, facing * 0.12], size, 0.05, 1.7, 26, 0.5), 0.045, detail),
          { colour: VERDIGRIS },
        );
      }
    }
  }
  part.join(arrow, { at: [0, y, 0], turn: [0, -0.6, 0] });
}

function build(detail: Detail): Part {
  const part = new Part();
  part.add(
    'matte',
    lathe(
      [
        [0, 0.12],
        [6.1, 0.12],
        [6.4, 0],
      ],
      pick(detail, 40, 20, 10),
    ),
    { colour: '#87939a' },
  );
  tower(part, detail);
  lookout(part, detail);
  vane(part, detail);
  // Storm globes hang inside the tower and shine blue at night.
  for (const [y, size] of [
    [5.2, 1.15],
    [9.4, 0.85],
    [12.9, 0.6],
  ] as const) {
    bar(part, 'metal', [0, y, 0], [0, TOP - 0.5, 0], 0.06, DARK, detail);
    part.add('glow', globe(detail, 24), { at: [0, y, 0], size: size * 0.8, colour: '#9fd8ff' });
    for (let rib = 0; rib < pick(detail, 4, 2, 1); rib++) {
      part.add('metal', hoop(size, 0.06, detail, 40), {
        at: [0, y, 0],
        turn: [0, (rib / 4) * Math.PI, 0],
        colour: COPPER,
      });
    }
    part.add('metal', hoop(size, 0.08, detail, 40), {
      at: [0, y, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: COPPER,
    });
  }
  if (detail === 2) return part;
  // Instruments and stones on the ground between the feet.
  for (let index = 0; index < 4; index++) {
    const angle = (index * Math.PI) / 2;
    const box = new Part();
    for (const side of [-0.4, 0.4]) {
      bar(box, 'wood', [side, 0.1, 0], [side, 1.2, 0], 0.05, '#efe6d2', detail);
    }
    block(box, 'gloss', [1.1, 0.8, 0.7], [0, 1.55, 0], PALE, detail);
    for (let slat = 0; slat < 5; slat++) {
      block(
        box,
        'gloss',
        [0.94, 0.06, 0.06],
        [0, 1.27 + slat * 0.14, 0.37],
        '#b7c6cd',
        detail,
        [0.5, 0, 0],
      );
    }
    block(box, 'metal', [1.3, 0.1, 0.9], [0, 2.0, 0], COPPER, detail);
    part.join(box, { at: [Math.sin(angle) * 5.3, 0, Math.cos(angle) * 5.3], turn: [0, angle, 0] });
    part.add('matte', clump([0.5, 0.35, 0.45], 12, 7, 0.2), {
      at: [Math.sin(angle + 0.42) * 5.5, 0.1, Math.cos(angle + 0.42) * 5.5],
      colour: '#8b979c',
      vary: 0.1,
    });
  }
  drum(part, 'metal', [0, TOP + 1.2, 1.62], 0.42, 0.1, COPPER, detail);
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.5,
} satisfies ModelSource;
