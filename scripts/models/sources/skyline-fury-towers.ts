import { CylinderGeometry, SphereGeometry } from 'three';
import type { Point } from '../kit/coaster.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import { bar, lathe } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/** A block of a city, at about a third of its real size, for the train to sweep round. */
const [GOLD, LIT] = ['#e0a93c', '#ffd98a'];

interface Tower {
  readonly at: readonly [number, number];
  readonly colour: string;
  readonly trim: string;
  /** Half the width, and the height where each step begins. The last entry is the top. */
  readonly steps: readonly (readonly [half: number, from: number])[];
  readonly top: number;
  readonly crown: 'spire' | 'dome' | 'tank' | 'fan';
}

const TOWERS: readonly Tower[] = [
  {
    at: [0, 0],
    colour: '#2a2d3a',
    trim: GOLD,
    steps: [
      [3.4, 0],
      [2.7, 9],
      [2.0, 15.5],
      [1.3, 20],
    ],
    top: 23.5,
    crown: 'spire',
  },
  {
    at: [-8.2, -7.6],
    colour: '#8f3b30',
    trim: '#efe3c8',
    steps: [
      [2.9, 0],
      [2.3, 7.5],
      [1.5, 11.5],
    ],
    top: 14,
    crown: 'tank',
  },
  {
    at: [8.3, -7.9],
    colour: '#d8c7a0',
    trim: '#8a6a3c',
    steps: [
      [2.8, 0],
      [2.2, 10],
      [1.5, 14.5],
    ],
    top: 17.5,
    crown: 'dome',
  },
  {
    at: [-8.4, 7.8],
    colour: '#3e5d63',
    trim: GOLD,
    steps: [
      [2.7, 0],
      [2.0, 8.5],
      [1.3, 13],
    ],
    top: 16,
    crown: 'fan',
  },
  {
    at: [8.2, 7.8],
    colour: '#343848',
    trim: '#cfd6de',
    steps: [
      [3.0, 0],
      [2.2, 6],
    ],
    top: 10.5,
    crown: 'tank',
  },
  {
    at: [0.2, 9.4],
    colour: '#b0643c',
    trim: '#efe3c8',
    steps: [
      [2.2, 0],
      [1.6, 5],
    ],
    top: 8,
    crown: 'dome',
  },
  {
    at: [-0.2, -9.4],
    colour: '#5b6070',
    trim: GOLD,
    steps: [
      [2.3, 0],
      [1.7, 6.5],
      [1.1, 10],
    ],
    top: 12.5,
    crown: 'fan',
  },
  {
    at: [9.4, 0],
    colour: '#6e2f2a',
    trim: '#e9d7ac',
    steps: [
      [2.1, 0],
      [1.5, 7],
    ],
    top: 9.5,
    crown: 'tank',
  },
  {
    at: [-9.4, 0],
    colour: '#d2b684',
    trim: '#6d5230',
    steps: [
      [2.1, 0],
      [1.6, 6],
    ],
    top: 9,
    crown: 'fan',
  },
];

function crown(
  part: Part,
  { crown: kind, colour, trim, steps, top, at: [x, z] }: Tower,
  detail: Detail,
): void {
  const half = steps[steps.length - 1]?.[0] ?? 1;
  const sides = pick(detail, 20, 12, 6);
  if (kind === 'spire') {
    part.add(
      'gold',
      lathe(
        [
          [half, 0],
          [half * 0.72, 0.9],
          [half * 0.4, 2.2],
          [0.12, 3.6],
          [0.05, 5.6],
          [0, 5.7],
        ],
        detail === 2 ? 4 : 8,
      ),
      { at: [x, top, z], turn: [0, Math.PI / 8, 0], colour: GOLD },
    );
    part.add('glow', new SphereGeometry(0.16, 12, 8), {
      at: [x, top + 5.75, z],
      colour: '#ff5a4a',
    });
    if (detail === 2) return;
    for (let ray = 0; ray < 8; ray++) {
      const angle = (ray / 8) * Math.PI * 2;
      const out = half * 0.83;
      part.add('glow', new SphereGeometry(0.1, 8, 6), {
        at: [x + Math.cos(angle) * out, top + 0.75, z + Math.sin(angle) * out],
        colour: LIT,
      });
    }
  } else if (kind === 'dome') {
    part.add(
      'metal',
      new SphereGeometry(
        half * 0.82,
        sides,
        pick(detail, 12, 7, 4),
        0,
        Math.PI * 2,
        0,
        Math.PI / 2,
      ),
      { at: [x, top, z], colour: '#4f9a86' },
    );
    part.add(
      'gold',
      lathe(
        [
          [0.2, 0],
          [0.12, 0.3],
          [0.04, 1.2],
          [0, 1.25],
        ],
        pick(detail, 10, 6, 4),
      ),
      { at: [x, top + half * 0.8, z], colour: GOLD },
    );
  } else if (kind === 'tank') {
    for (const [dx, dz] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const)
      bar(
        part,
        'metal',
        [x + dx * 0.5, top, z + dz * 0.5],
        [x + dx * 0.45, top + 1.0, z + dz * 0.45],
        0.06,
        '#3b3f48',
        detail,
      );
    part.add('wood', new CylinderGeometry(0.72, 0.72, 1.1, sides), {
      at: [x, top + 1.5, z],
      colour: '#94673f',
    });
    part.add(
      'wood',
      lathe(
        [
          [0.82, 0],
          [0, 0.55],
        ],
        sides,
      ),
      { at: [x, top + 2.05, z], colour: '#5f3f28' },
    );
  } else {
    // A fan of rays on all four sides.
    for (let side = 0; side < 4; side++) {
      const fan = new Part();
      for (let ray = 0; ray < 5; ray++) {
        const long = 1.5 - Math.abs(ray - 2) * 0.3;
        fan.add(
          ray % 2 ? 'glow' : 'gold',
          cutout(
            polygon([
              [-0.1, 0],
              [0.1, 0],
              [0.18, long],
              [0, long + 0.2],
              [-0.18, long],
            ]),
            0.1,
            detail,
          ),
          {
            at: [0, 0, half * 0.72],
            turn: [0, 0, (2 - ray) * 0.42],
            colour: ray % 2 ? LIT : trim,
          },
        );
      }
      part.join(fan, { at: [x, top, z], turn: [0, (side * Math.PI) / 2, 0] });
    }
    part.box('gloss', [half, 0.8, half], { at: [x, top + 0.4, z], colour });
  }
}

function tower(part: Part, shape: Tower, detail: Detail, seed: number): void {
  const {
    at: [x, z],
    colour,
    trim,
    steps,
    top,
  } = shape;
  steps.forEach(([half, from], step) => {
    const to = steps[step + 1]?.[1] ?? top;
    part.box(
      'gloss',
      [half * 2, to - from, half * 2],
      { at: [x, (from + to) / 2, z], colour, vary: 0.04 },
      2,
    );
    part.box('gold', [half * 2 + 0.24, 0.16, half * 2 + 0.24], { at: [x, to, z], colour: trim }, 2);
    part.box(
      'gold',
      [half * 2 + 0.14, 0.08, half * 2 + 0.14],
      { at: [x, to - 0.3, z], colour: trim },
      2,
    );
    const columns = Math.max(2, Math.round(half * 1.7));
    const gap = (half * 2) / columns;
    const floors = Math.max(1, Math.floor((to - from - 0.7) / 0.95));
    for (let side = 0; side < 4; side++) {
      const face = new Part();
      for (let column = 0; column <= columns; column++) {
        // Upright ribs between the windows make the towers look taller.
        if (detail < 2)
          face.box(
            'gloss',
            [0.12, to - from - 0.3, 0.14],
            { at: [-half + column * gap, (from + to) / 2, half], colour: trim },
            9,
          );
        if (column === columns) continue;
        if (detail === 2) {
          face.box(
            'glow',
            [gap * 0.5, to - from - 1, 0.04],
            { at: [-half + (column + 0.5) * gap, (from + to) / 2, half], colour: '#c9a565' },
            40,
          );
          continue;
        }
        for (let floor = 0; floor < floors; floor++) {
          const isLit = (floor * 7 + column * 5 + side * 3 + seed) % 5 < 3;
          face.box(
            isLit ? 'glow' : 'glass',
            [gap * 0.56, 0.6, 0.05],
            {
              at: [-half + (column + 0.5) * gap, from + 0.6 + floor * 0.95, half + 0.01],
              colour: isLit ? LIT : '#5f7488',
            },
            9,
          );
        }
      }
      if (step === 0 && detail < 2) {
        // Awnings and doors at the street.
        face.box(
          'cloth',
          [half * 1.1, 0.06, 0.55],
          {
            at: [0, 1.0, half + 0.28],
            turn: [0.35, 0, 0],
            colour: side % 2 ? '#c43d32' : '#2f7a55',
          },
          9,
        );
      }
      part.join(face, { at: [x, 0, z], turn: [0, (side * Math.PI) / 2, 0] });
    }
  });
  crown(part, shape, detail);
}

function build(detail: Detail): Part {
  const part = new Part();
  part.box('matte', [25.6, 0.1, 25.6], { at: [0, 0.0, 0], colour: '#4b4d55' }, 4);
  TOWERS.forEach((shape, index) => {
    const half = (shape.steps[0]?.[0] ?? 2) + 0.6;
    part.box(
      'matte',
      [half * 2, 0.24, half * 2],
      { at: [shape.at[0], 0.06, shape.at[1]], colour: '#a9a49a' },
      4,
    );
    tower(part, shape, detail, index);
  });
  if (detail === 2) return part;
  // Lines, lamps, trees and yellow cabs in the streets.
  for (const at of [-4.6, 4.6]) {
    for (let index = 0; index < 13; index++) {
      const along = -12 + index * 2;
      if (Math.abs(Math.abs(along) - 4.6) < 1) continue;
      part.box('gloss', [0.1, 0.02, 0.9], { at: [at, 0.06, along], colour: '#f2ead0' });
      part.box('gloss', [0.9, 0.02, 0.1], { at: [along, 0.06, at], colour: '#f2ead0' });
    }
  }
  const lamp = ([x, , z]: Point) => {
    bar(part, 'metal', [x, 0, z], [x, 1.5, z], 0.04, '#2b2e36', detail);
    part.add('bulb', new SphereGeometry(0.14, 12, 8), { at: [x, 1.6, z], colour: '#fff3d0' });
  };
  for (const x of [-12.2, -5.4, 5.4, 12.2])
    for (const z of [-12.2, -5.6, 5.6, 12.2]) lamp([x, 0, z]);
  const cabs: readonly (readonly [number, number, boolean])[] = [
    [-4.2, -10.8, false],
    [-5, 2.2, false],
    [4.9, -2.6, false],
    [4.2, 10.2, false],
    [-1.8, 4.9, true],
    [11, -4.3, true],
    [-10.6, 4.2, true],
  ];
  for (const [x, z, isAcross] of cabs) {
    const cab = new Part();
    cab.box('gloss', [0.62, 0.26, 1.3], { at: [0, 0.28, 0], colour: '#f5c02c' });
    cab.box('glass', [0.54, 0.24, 0.68], { at: [0, 0.52, 0.05], colour: '#3a4754' });
    cab.box('glow', [0.2, 0.09, 0.12], { at: [0, 0.69, 0.05], colour: '#fff3d0' });
    for (const dx of [-0.29, 0.29])
      for (const dz of [-0.42, 0.42])
        cab.add('gloss', new CylinderGeometry(0.13, 0.13, 0.08, 12), {
          at: [dx, 0.15, dz],
          turn: [0, 0, Math.PI / 2],
          colour: '#1b1c20',
        });
    part.join(cab, { at: [x, 0.05, z], turn: [0, isAcross ? Math.PI / 2 : 0, 0] });
  }
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.5,
} satisfies ModelSource;
