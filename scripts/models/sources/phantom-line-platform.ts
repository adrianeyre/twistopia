import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { block } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { PAINT, bar, rounded, tube } from '../kit/fairground.ts';
import { ghost } from '../kit/figures.ts';
import { conductor, rough } from '../kit/indoor.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { lettering } from '../kit/round.ts';

const [TILE, GREEN, BRICK, STONE, SPIRIT, IRON] = [
  '#cfd6c4',
  '#2c5a4d',
  '#7c4a3c',
  '#8b9190',
  '#8effd2',
  '#262b2c',
];
const [HALF, DEEP] = [6.85, 2.35];
/** The train is 2.6 m above the ground here, so people would step across from this height. */
const FLOOR = 2.75;

/** The platform where the last train still stops. The track is on its +X side. */
function platform(detail: Detail): Part {
  const part = new Part();
  part.add('matte', rounded([DEEP * 2, FLOOR - 0.3, HALF * 2], 0.05, detail), {
    at: [0, (FLOOR - 0.3) / 2, 0],
    colour: BRICK,
  });
  // Arches along the front of the platform, dark inside.
  if (detail < 2) {
    for (let arch = 0; arch < 6; arch++) {
      const z = -5.7 + arch * 2.28;
      block(part, 'matte', [0.06, 1.35, 1.3], [DEEP + 0.01, 0.68, z], '#1b2022', detail);
      part.add(
        'matte',
        new CylinderGeometry(0.65, 0.65, 0.06, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2),
        { at: [DEEP + 0.01, 1.35, z], turn: [-Math.PI / 2, 0, 0], colour: '#1b2022' },
      );
      const edge = Array.from({ length: 9 }, (_, step): Point => {
        const angle = (step / 8) * Math.PI;
        return [DEEP + 0.03, 1.35 + Math.sin(angle) * 0.7, z + Math.cos(angle) * 0.7];
      });
      part.add('matte', tube(edge, 0.07, detail), { colour: '#a8705a' });
    }
  }
  const slabs = pick(detail, 9, 9, 1);
  for (let slab = 0; slab < slabs; slab++) {
    const long = (HALF * 2) / slabs;
    // One slab has cracked, and dropped at one end.
    part.add('matte', rounded([DEEP * 2 + 0.1, 0.3, long - 0.03], 0.03, detail), {
      at: [0, FLOOR - 0.15 - (slab === 6 ? 0.05 : 0), -HALF + (slab + 0.5) * long],
      turn: [slab === 6 ? 0.045 : 0, 0, 0],
      colour: STONE,
      vary: 0.06,
    });
  }
  block(
    part,
    'glow',
    [0.12, 0.03, HALF * 2 - 0.1],
    [DEEP - 0.35, FLOOR + 0.01, 0],
    '#c9f5de',
    detail,
  );
  // The wall at the back is covered in tiles, and some of them have gone.
  const back = -DEEP + 0.2;
  const top = 6.75;
  part.add('matte', rounded([0.34, top - FLOOR, HALF * 2], 0.04, detail), {
    at: [back, (top + FLOOR) / 2, 0],
    colour: BRICK,
  });
  if (detail < 2) {
    const [columns, rows] = [pick(detail, 34, 18, 1), pick(detail, 12, 7, 1)];
    for (let index = 0; index < columns * rows; index++) {
      const [column, row] = [index % columns, Math.floor(index / columns)];
      if (rough(index, 3) > 0.9) continue;
      const [wide, high] = [(HALF * 2) / columns, (top - FLOOR - 0.3) / rows];
      block(
        part,
        'gloss',
        [0.05, high - 0.03, wide - 0.03],
        [back + 0.19, FLOOR + 0.06 + (row + 0.5) * high, -HALF + (column + 0.5) * wide],
        row === Math.round(rows * 0.3) || row === rows - 1
          ? GREEN
          : rough(index, 5) > 0.8
            ? '#b3bba8'
            : TILE,
        detail,
      );
    }
  }
  block(part, 'matte', [0.6, 0.24, HALF * 2 + 0.1], [back + 0.05, top + 0.05, 0], GREEN, detail);
  // The name of a place that is not on any map.
  part.add('gloss', rounded([0.1, 0.82, 5.2], 0.04, detail), {
    at: [back + 0.28, 5.55, 0],
    colour: '#10251f',
  });
  for (const [y, z, high, long] of [
    [5.98, 0, 0.07, 5.3],
    [5.12, 0, 0.07, 5.3],
    [5.55, -2.62, 0.9, 0.07],
    [5.55, 2.62, 0.9, 0.07],
  ] as const)
    block(part, 'gold', [0.16, high, long], [back + 0.28, y, z], PAINT.brass, detail);
  lettering(
    part,
    'LAST STOP',
    {
      at: [back + 0.35, 5.55, 0],
      turn: Math.PI / 2,
      height: 0.5,
      colour: SPIRIT,
      material: 'glow',
    },
    detail,
  );
  // Iron pillars hold up what is left of the roof.
  for (const z of [-6.1, -2.05, 2.05, 6.1]) {
    bar(part, 'metal', [0.65, FLOOR, z], [0.65, top - 0.1, z], 0.11, GREEN, detail);
    part.add(
      'metal',
      tube(
        [
          [0.65, 5.5, z],
          [0.0, 6.35, z],
          [back, 6.6, z],
        ],
        0.06,
        detail,
      ),
      { colour: GREEN },
    );
    if (detail === 2) continue;
    part.add('metal', new CylinderGeometry(0.17, 0.22, 0.4, 14), {
      at: [0.65, FLOOR + 0.2, z],
      colour: IRON,
    });
    for (const y of [3.6, 5.35])
      part.add('gold', new TorusGeometry(0.13, 0.035, 7, 16), {
        at: [0.65, y, z],
        turn: [Math.PI / 2, 0, 0],
        colour: PAINT.brass,
      });
    // Lamps in glass globes.
    part.add('bulb', new SphereGeometry(0.2, 16, 11), { at: [1.18, 5.75, z], colour: '#d8ffe9' });
    part.add(
      'metal',
      tube(
        [
          [0.65, 5.6, z],
          [0.85, 6.15, z],
          [1.18, 6.0, z],
        ],
        0.03,
        detail,
      ),
      { colour: IRON },
    );
  }
  for (let sheet = 0; sheet < 5; sheet++) {
    if (sheet === 3) continue;
    part.add('metal', rounded([2.9, 0.07, 2.6], 0.02, detail), {
      at: [-0.75, 6.82 + rough(sheet, 1) * 0.04, -5.45 + sheet * 2.7],
      turn: [0, (rough(sheet, 2) - 0.5) * 0.06, 0.03 + rough(sheet, 3) * 0.05],
      colour: '#46545c',
    });
  }
  // A clock that stopped at midnight.
  part.add('metal', new CylinderGeometry(0.44, 0.44, 0.2, pick(detail, 28, 16, 8)), {
    at: [0.65, 6.1, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: IRON,
  });
  for (const face of [-1, 1]) {
    part.add('glow', new CylinderGeometry(0.37, 0.37, 0.03, pick(detail, 28, 16, 8)), {
      at: [0.65, 6.1, face * 0.1],
      turn: [Math.PI / 2, 0, 0],
      colour: '#e6fff2',
    });
    if (detail < 2) {
      block(part, 'matte', [0.04, 0.3, 0.02], [0.65, 6.22, face * 0.125], IRON, detail);
      block(
        part,
        'matte',
        [0.055, 0.2, 0.02],
        [0.67, 6.18, face * 0.13],
        IRON,
        detail,
        [0, 0, -0.12],
      );
    }
  }
  if (detail < 2) bar(part, 'metal', [0.65, 6.5, 0], [0.65, 6.85, 0], 0.03, IRON, detail);
  // Passengers who have been waiting for a very long time, and the conductor with his lamp.
  part.join(conductor(SPIRIT, detail), {
    at: [1.45, FLOOR + 0.12, 2.9],
    turn: [0, 2.2, 0],
    size: 1.22,
  });
  const crowd: readonly (readonly [number, number, number, number, string])[] = [
    [0.1, -3.4, 1.05, 1.5, '#7fdcff'],
    [-0.75, -4.6, 0.72, 1.9, '#b9ffe6'],
    [-0.9, 0.9, 0.95, 1.2, '#a8c9ff'],
    [0.2, 5.0, 0.85, 1.7, '#7fffc4'],
  ];
  for (const [x, z, size, turn, colour] of crowd) {
    const spirit = new Part();
    ghost(spirit, colour, detail);
    part.join(spirit, { at: [x, FLOOR + 0.14, z], turn: [0, turn, 0], size });
  }
  if (detail === 2) return part;
  // A bench, and cases that nobody came back for.
  for (const y of [0.45, 0.62, 0.8])
    block(
      part,
      'wood',
      [y === 0.45 ? 0.5 : 0.05, y === 0.45 ? 0.06 : 0.11, 2.1],
      [y === 0.45 ? -1.5 : -1.75, FLOOR + y, -1.5],
      '#7d5638',
      detail,
    );
  for (const z of [-2.4, -0.6])
    block(part, 'metal', [0.5, 0.45, 0.07], [-1.5, FLOOR + 0.22, z], IRON, detail);
  for (const [x, y, z, size, colour] of [
    [-1.35, 0.27, 3.4, 0.54, '#8a5236'],
    [-1.4, 0.7, 3.35, 0.36, '#a9763f'],
    [-1.3, 0.22, 4.15, 0.44, '#4c5f58'],
  ] as const) {
    part.add('matte', rounded([size * 0.62, size, size * 1.5], 0.05, detail), {
      at: [x, FLOOR + y, z],
      colour,
    });
    for (const shift of [-0.35, 0.35])
      block(
        part,
        'gold',
        [size * 0.66, size + 0.02, 0.05],
        [x, FLOOR + y, z + shift * size],
        PAINT.brass,
        detail,
      );
  }
  // Old posters.
  for (const [z, colour, mark] of [
    [-5.2, '#9c4a3c', '#f0dca8'],
    [-3.9, '#3d6f8c', '#e8f1dc'],
    [4.0, '#8c7a35', '#2f3a34'],
    [5.3, '#4a7a5c', '#f0dca8'],
  ] as const) {
    block(part, 'matte', [0.03, 1.3, 0.9], [back + 0.24, 4.35, z], colour, detail);
    part.add('matte', new CylinderGeometry(0.28, 0.28, 0.02, 20).rotateZ(Math.PI / 2), {
      at: [back + 0.265, 4.55, z],
      colour: mark,
    });
    for (const y of [4.05, 3.92])
      block(part, 'matte', [0.02, 0.06, 0.6], [back + 0.265, y, z], mark, detail);
  }
  return part;
}

export default {
  build: (detail) => ({ static: platform(detail) }),
  shading: 0.5,
} satisfies ModelSource;
