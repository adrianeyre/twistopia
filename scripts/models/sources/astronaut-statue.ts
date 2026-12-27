import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, bar, lathe, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blend, carve, egg, limb, mirrored, sculpt, slab } from '../kit/sculpt.ts';
import { faceted } from '../kit/scenery.ts';
import { making } from '../kit/shows.ts';
import type { Point } from '../kit/shows.ts';
import { lumps, worn } from '../kit/wild.ts';

const [WHITE, GREY, ORANGE] = ['#f1f2f5', '#5b6278', '#ff7a35'];
const HAND: Point = [-0.86, 1.62, 0.12];
const DOWN: Point = [0.62, 0.72, 0.2];

/** An explorer in a padded suit, 2 m tall, who waves with one hand and stands on +Y. */
const explorer = (detail: Detail): Part =>
  making((part) => {
    const suit = blend(
      0.09,
      egg([0, 1.05, 0], [0.4, 0.42, 0.3]),
      egg([0, 0.76, 0], [0.34, 0.24, 0.28]),
      mirrored(limb([0.18, 0.66, 0], [0.22, 0.2, 0.02], 0.175, 0.15)),
      // Rolls in the cloth at the knees and the elbows.
      mirrored(egg([0.21, 0.42, 0.02], [0.19, 0.06, 0.19])),
      limb([-0.36, 1.26, 0], [-0.68, 1.2, 0.04], 0.15, 0.125),
      limb([-0.68, 1.2, 0.04], [-0.84, 1.5, 0.1], 0.125, 0.1),
      limb([0.36, 1.26, 0], [0.56, 1.0, 0.06], 0.15, 0.125),
      limb([0.56, 1.0, 0.06], [0.61, 0.82, 0.17], 0.125, 0.1),
    );
    part.add(
      'matte',
      sculpt(
        suit,
        [-1.05, 0.02, -0.4],
        [0.85, 1.72, 0.42],
        pick(detail, 0.045, 0.08, 0.16),
        () => WHITE,
      ),
    );
    const boots = blend(
      0.05,
      mirrored(egg([0.22, 0.09, 0.06], [0.17, 0.1, 0.24])),
      mirrored(limb([0.22, 0.12, 0.0], [0.22, 0.24, 0.0], 0.155, 0.16)),
    );
    part.add(
      'gloss',
      sculpt(
        boots,
        [-0.45, 0, -0.25],
        [0.45, 0.42, 0.36],
        pick(detail, 0.05, 0.08, 0.11),
        () => GREY,
      ),
    );
    // Mittens: a palm and a thumb.
    const mitten = blend(
      0.05,
      egg(HAND, [0.1, 0.15, 0.085]),
      limb(
        [HAND[0] + 0.05, HAND[1] - 0.05, HAND[2]],
        [HAND[0] + 0.15, HAND[1] + 0.04, 0.15],
        0.045,
      ),
      egg(DOWN, [0.09, 0.13, 0.1]),
    );
    const cell = pick(detail, 0.042, 0.07, 0.1);
    part.add(
      'gloss',
      sculpt(mitten, [-1.05, 1.35, -0.1], [-0.6, 1.85, 0.32], cell, () => ORANGE),
    );
    part.add(
      'gloss',
      sculpt(mitten, [0.45, 0.52, 0], [0.8, 0.92, 0.4], cell, () => ORANGE),
    );
    // The helmet, with a gold visor that shows the whole sky.
    const helmet = carve(
      0.03,
      egg([0, 1.66, 0], [0.36, 0.36, 0.36]),
      egg([0, 1.67, 0.3], [0.27, 0.22, 0.24]),
    );
    part.add(
      'gloss',
      sculpt(
        helmet,
        [-0.42, 1.24, -0.42],
        [0.42, 2.06, 0.42],
        pick(detail, 0.032, 0.06, 0.14),
        () => WHITE,
      ),
    );
    part.add('gold', new SphereGeometry(1, pick(detail, 28, 15, 8), pick(detail, 20, 11, 6)), {
      at: [0, 1.67, 0.06],
      size: [0.285, 0.235, 0.28],
      colour: '#f0b440',
    });
    part.add(
      'metal',
      new TorusGeometry(0.27, 0.04, pick(detail, 9, 6, 4), pick(detail, 32, 18, 9)),
      {
        at: [0, 1.36, 0],
        turn: [Math.PI / 2, 0, 0],
        colour: '#a8afbf',
      },
    );
    // The pack that holds the air, and the panel on the chest.
    part.add('gloss', rounded([0.56, 0.78, 0.24], 0.06, detail), {
      at: [0, 1.12, -0.36],
      colour: '#d5d9e3',
    });
    if (detail === 2) return;
    for (const side of [-1, 1]) {
      part.add('gloss', new CylinderGeometry(0.09, 0.09, 0.62, pick(detail, 16, 9, 5)), {
        at: [side * 0.15, 1.12, -0.5],
        colour: ORANGE,
      });
      part.add('metal', new SphereGeometry(0.05, 10, 7), {
        at: [side * 0.15, 1.44, -0.5],
        colour: GREY,
      });
      part.add('gloss', new CylinderGeometry(0.085, 0.085, 0.13, pick(detail, 18, 10, 5)), {
        at: [side * 0.36, 1.68, 0],
        turn: [0, 0, Math.PI / 2],
        colour: ORANGE,
      });
    }
    bar(part, 'metal', [0.22, 1.5, -0.38], [0.22, 2.2, -0.38], 0.01, '#a8afbf', detail);
    part.add('glow', new SphereGeometry(0.03, 9, 6), {
      at: [0.22, 2.21, -0.38],
      colour: '#ff5a4d',
    });
    part.add('gloss', rounded([0.34, 0.2, 0.1], 0.03, detail), {
      at: [0, 1.06, 0.3],
      turn: [-0.08, 0, 0],
      colour: '#7b8397',
    });
    for (const [index, colour] of ['#46dcff', '#ffc23c', '#5ee07c'].entries())
      part.add('glow', new CylinderGeometry(0.03, 0.03, 0.03, 12), {
        at: [-0.09 + index * 0.09, 1.09, 0.35],
        turn: [Math.PI / 2, 0, 0],
        colour,
      });
    part.box('gloss', [0.24, 0.03, 0.02], { at: [0, 1.01, 0.352], colour: '#2b3048' });
    // Bands round the arms and legs.
    const band = (from: Point, to: Point, radius: number) =>
      bar(part, 'gloss', from, to, radius, ORANGE, detail);
    band([-0.5, 1.232, 0.018], [-0.55, 1.224, 0.025], 0.147);
    band([0.45, 1.143, 0.027], [0.482, 1.1, 0.037], 0.148);
    for (const side of [-1, 1])
      band([side * 0.196, 0.54, 0.008], [side * 0.202, 0.49, 0.01], 0.177);
  });

function statue(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 36, 18, 9);
  part.add(
    'gloss',
    lathe(
      [
        [0.86, 0],
        [0.86, 0.1],
        [0.8, 0.14],
        [0, 0.15],
      ],
      sides,
    ),
    { colour: '#2f3560' },
  );
  part.add('glow', new CylinderGeometry(0.865, 0.865, 0.022, sides, 1, true), {
    at: [0, 0.07, 0],
    colour: '#46dcff',
  });
  // A piece of the moon to stand on.
  const rock = worn(slab([0, 0.38, 0], [0.62, 0.34, 0.56], 0.2), pick(detail, 0.05, 0.05, 0), 0.3);
  part.add(
    'matte',
    faceted(
      sculpt(
        rock,
        [-0.78, 0.05, -0.72],
        [0.78, 0.86, 0.72],
        pick(detail, 0.1, 0.16, 0.3),
        () => WHITE,
      ),
    ),
    { colour: (x, y, z) => (lumps(x, y, z, 0.2) > 0.1 ? '#aaa5ba' : '#bbb6c9') },
  );
  part.join(explorer(detail), { at: [0, 0.7, 0], turn: [0, 0.12, 0] });
  if (detail === 2) return part;
  part.add('gold', rounded([0.5, 0.2, 0.04], 0.015, detail), {
    at: [0, 0.34, 0.6],
    turn: [-0.1, 0, 0],
    colour: PAINT.brass,
  });
  for (const y of [0.38, 0.32])
    part.box('metal', [0.34, 0.018, 0.012], {
      at: [0, y, 0.62 - (y - 0.34) * 0.1],
      turn: [-0.1, 0, 0],
      colour: '#5a4316',
    });
  return part;
}

export default {
  build: (detail) => ({ static: statue(detail) }),
  shading: 0.4,
} satisfies ModelSource;
