import { CylinderGeometry, SphereGeometry } from 'three';
import { bar, barrel, lathe, tube } from '../kit/fairground.ts';
import { bale } from '../kit/grounds.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';
import { around, polar } from '../kit/round.ts';
import { making } from '../kit/shows.ts';
import type { Flat, Point } from '../kit/shows.ts';
import { tufts } from '../kit/wild.ts';
import { EARTH, IRON, OAK, heap } from '../kit/zones.ts';

/** A sack that is tied at its neck, with something to eat inside. */
function sack(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  part.add(
    'cloth',
    clump(
      [0.27 * size, 0.33 * size, 0.24 * size],
      pick(detail, 18, 11, 6),
      pick(detail, 13, 8, 5),
      0.07,
    ),
    {
      at: [x, y + 0.29 * size, z],
      colour: '#c4a676',
      vary: 0.06,
    },
  );
  part.add(
    'cloth',
    lathe(
      [
        [0.13, 0.54],
        [0.065, 0.63],
        [0.13, 0.76],
        [0.15, 0.78],
      ],
      pick(detail, 14, 8, 5),
    ),
    { at: [x, y, z], size, colour: '#b89968' },
  );
  if (detail < 2)
    part.add('cloth', new CylinderGeometry(0.075, 0.075, 0.045, 12), {
      at: [x, y + 0.63 * size, z],
      size,
      colour: '#7d3b22',
    });
}

/** A fork with three prongs, standing on its handle. */
const pitchfork = (detail: Detail): Part =>
  making((part) => {
    bar(part, 'wood', [0, 0, 0], [0, 1.25, 0], 0.024, '#a37444', detail);
    bar(part, 'metal', [0, 1.2, 0], [0, 1.72, 0], 0.015, IRON, detail);
    for (const side of [-1, 1]) {
      const prong: Point[] = [
        [0, 1.27, 0],
        [side * 0.09, 1.3, 0],
        [side * 0.12, 1.42, 0],
        [side * 0.12, 1.72, 0],
      ];
      part.add('metal', tube(prong, 0.014, detail), { colour: IRON });
    }
  });

function store(detail: Detail): Part {
  const part = new Part();
  heap(part, [1.36, 0.08, 1.34], EARTH, detail);
  for (const [at, turn] of [
    [[-0.42, 0.03, -0.42], 0.12],
    [[-0.5, 0.03, 0.14], 0.05],
    [[-0.42, 0.48, -0.16], 1.45],
  ] as const)
    bale(part, [...at], turn, detail, 1.02);
  barrel(part, [0.56, 0.03, -0.55], 1.05, detail);
  barrel(part, [0.86, 0.03, 0.12], 0.86, detail);
  // One barrel is open, and full of apples.
  const [x, z] = [0.3, 0.2];
  const open: Flat[] = [
    [0, 0],
    [0.25, 0],
    [0.32, 0.24],
    [0.32, 0.4],
    [0.29, 0.6],
    [0.29, 0.6],
    [0.255, 0.6],
    [0.25, 0.5],
  ];
  const sides = pick(detail, 22, 13, 7);
  part.add('wood', lathe(open, sides), { at: [x, 0.03, z], colour: OAK });
  part.add('gloss', new CylinderGeometry(0.255, 0.255, 0.06, sides), {
    at: [x, 0.55, z],
    colour: '#8f1d1a',
  });
  if (detail < 2)
    for (const y of [0.1, 0.5])
      part.add(
        'metal',
        new CylinderGeometry(
          y > 0.3 ? 0.309 : 0.293,
          y > 0.3 ? 0.316 : 0.277,
          0.045,
          sides,
          1,
          true,
        ),
        {
          at: [x, 0.03 + y, z],
          colour: IRON,
        },
      );
  const apple = (at: Point, index: number) => {
    part.add('gloss', new SphereGeometry(0.075, pick(detail, 13, 8, 0), pick(detail, 9, 6, 0)), {
      at,
      size: [1, 0.9, 1],
      colour: ['#c9302a', '#d8443a', '#8fb13a'][index % 3] as string,
    });
    if (detail === 0)
      bar(
        part,
        'wood',
        [at[0], at[1] + 0.055, at[2]],
        [at[0] + 0.012, at[1] + 0.1, at[2]],
        0.006,
        '#4a3322',
        2,
      );
  };
  if (detail < 2) {
    around(7, (angle, index) => {
      const [dx, , dz] = polar(angle, 0.17, 0);
      apple([x + dx, 0.64, z + dz], index);
    });
    apple([x, 0.67, z], 1);
    apple([x + 0.07, 0.75, z + 0.05], 0);
    apple([x + 0.42, 0.1, z + 0.52], 0);
    apple([x + 0.16, 0.11, z + 0.62], 4);
  }
  sack(part, [-0.3, 0.05, 0.72], 1, detail);
  sack(part, [-0.8, 0.04, 0.72], 0.85, detail);
  part.join(pitchfork(detail), { at: [0.08, 0.02, -0.9], turn: [0.2, 0.5, 0.2] });
  tufts(
    part,
    [
      [1.1, 0.02, -0.4],
      [-1.12, 0.02, 0.3],
      [0.8, 0.02, 0.86],
      [-0.7, 0.02, -1.05],
    ],
    detail,
    { tall: 0.24 },
  );
  return part;
}

export default {
  build: (detail) => ({ static: store(detail) }),
  shading: 0.4,
} satisfies ModelSource;
