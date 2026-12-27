import { CylinderGeometry } from 'three';
import { bar, lathe, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { gable } from '../kit/rustic.ts';
import type { Point } from '../kit/shows.ts';
import { rope, tufts } from '../kit/wild.ts';
import { EARTH, IRON, OAK, heap, masonry, rubble } from '../kit/zones.ts';

const RIM = 0.82;

function well(detail: Detail): Part {
  const part = new Part();
  heap(part, [1.36, 0.07, 1.3], EARTH, detail);
  masonry(
    part,
    { radius: () => 0.84, from: 0, to: 0.72, rows: 3, stones: 13, thick: 0.24 },
    detail,
  );
  const sides = pick(detail, 40, 20, 10);
  // The rim is a ring of worn slabs, and the inside is dark down to the water.
  part.add(
    'matte',
    lathe(
      [
        [0.88, 0.71],
        [0.91, 0.74],
        [0.9, 0.8],
        [0.86, RIM],
        [0.86, RIM],
        [0.6, RIM],
        [0.6, RIM],
        [0.58, 0.78],
        [0.58, 0.36],
      ],
      sides,
    ),
    { colour: (_, y) => (y < 0.5 ? '#3c382f' : '#c2b9a5') },
  );
  part.add('water', new CylinderGeometry(0.585, 0.585, 0.02, sides), {
    at: [0, 0.5, 0],
    colour: '#2f7f96',
  });
  const [post, eave] = [0.73, 2.06];
  for (const side of [-1, 1]) {
    part.add('wood', rounded([0.15, 1.45, 0.15], 0.025, detail), {
      at: [side * post, RIM + 0.68, 0],
      colour: OAK,
      vary: 0.06,
    });
    if (detail === 2) continue;
    for (const lean of [-1, 1])
      bar(
        part,
        'wood',
        [side * post, 1.72, lean * 0.04],
        [side * post, 2.14, lean * 0.42],
        0.04,
        '#6f4826',
        detail,
      );
    part.add('metal', rounded([0.17, 0.05, 0.17], 0.01, detail), {
      at: [side * post, RIM + 0.05, 0],
      colour: IRON,
    });
  }
  part.add('wood', rounded([1.9, 0.12, 0.12], 0.02, detail), {
    at: [0, 2.18, 0],
    colour: '#6f4826',
  });
  gable(
    part,
    {
      left: -1.08,
      right: 1.08,
      front: 0.72,
      back: -0.72,
      eave,
      ridge: 2.76,
      colour: '#a8492f',
      rows: 6,
    },
    detail,
  );
  // The drum that the rope winds on, with a crank at one end.
  const drum = 1.5;
  part.add('wood', new CylinderGeometry(0.095, 0.095, 1.36, pick(detail, 16, 9, 6)), {
    at: [0, drum, 0],
    turn: [0, 0, Math.PI / 2],
    colour: '#a37444',
  });
  const crank: Point[] = [
    [0.7, drum, 0],
    [0.97, drum, 0],
    [0.97, drum - 0.24, 0.1],
    [1.2, drum - 0.24, 0.1],
  ];
  for (const [index, to] of crank.slice(1).entries())
    bar(part, 'metal', crank[index] as Point, to, 0.022, IRON, detail);
  if (detail < 2) {
    bar(part, 'wood', [1.04, drum - 0.24, 0.1], [1.2, drum - 0.24, 0.1], 0.036, '#8f6237', detail);
    // Six turns of rope, and the end that goes down to the bucket.
    const coils = pick(detail, 6, 4, 0);
    const wound: Point[] = [];
    for (let step = 0; step <= coils * 8; step++) {
      const angle = (step / 8) * Math.PI * 2;
      const x = -0.24 + (step / (coils * 8)) * 0.3;
      wound.push([x, drum + Math.cos(angle) * 0.115, Math.sin(angle) * 0.115]);
    }
    rope(part, wound, 0.024, detail);
  }
  rope(
    part,
    [
      [0.06, drum, 0.115],
      [0.06, 1.36, 0.115],
      [0.06, 1.22, 0.115],
    ],
    0.022,
    detail,
  );
  const [x, y, z] = [0.06, 0.8, 0.115];
  part.add(
    'wood',
    lathe(
      [
        [0, 0],
        [0.15, 0],
        [0.2, 0.28],
        [0.2, 0.28],
        [0.175, 0.28],
        [0.14, 0.05],
      ],
      pick(detail, 20, 11, 7),
    ),
    { at: [x, y, z], colour: '#a37444' },
  );
  if (detail < 2) {
    for (const [up, radius] of [
      [0.05, 0.164],
      [0.22, 0.194],
    ] as const)
      part.add('metal', new CylinderGeometry(radius + 0.004, radius, 0.035, 20, 1, true), {
        at: [x, y + up, z],
        colour: IRON,
      });
    part.add('water', new CylinderGeometry(0.17, 0.17, 0.01, 16), {
      at: [x, y + 0.21, z],
      colour: '#4fa6bd',
    });
    for (const side of [-1, 1])
      bar(part, 'metal', [x + side * 0.19, y + 0.26, z], [x, y + 0.44, z], 0.012, IRON, detail);
  }
  tufts(
    part,
    [
      [0.98, 0.03, 0.35],
      [-0.9, 0.03, 0.6],
      [-0.7, 0.03, -0.8],
      [0.55, 0.03, -0.95],
      [0.35, 0.03, 1.02],
    ],
    detail,
    { tall: 0.26 },
  );
  rubble(
    part,
    [
      [-1.08, 0.2, 0.09],
      [0.8, 0.82, 0.1],
      [1.1, -0.35, 0.07],
    ],
    ['#a59c89', '#bdb5a3'],
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: well(detail) }),
  shading: 0.4,
} satisfies ModelSource;
