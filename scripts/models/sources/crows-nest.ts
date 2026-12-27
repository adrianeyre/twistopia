import { BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, bar, planks, rounded, sheet } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { coil, rope } from '../kit/wild.ts';

type Point = [number, number, number];
const [OAK, DARK, CANVAS] = ['#8a5c36', '#4c2f1c', '#e4d6b4'];
const [NEST, TOP] = [6.1, 8.4];

/** The mast gets thinner as it climbs. */
const thick = (y: number) => 0.2 - (y / TOP) * 0.11;

function flag(part: Part, detail: Detail): void {
  // Black cloth in the wind, with a skull that is painted on both sides.
  const wave = (u: number, v: number): Point => [
    0.08 + u * 1.25,
    TOP - 0.06 - v * 0.8 + Math.sin(u * 3) * 0.05,
    Math.sin(u * 6.5 + v) * 0.13 * u,
  ];
  part.add('cloth', sheet(pick(detail, 16, 8, 3), pick(detail, 6, 3, 1), wave), {
    colour: '#1e1f24',
  });
  if (detail === 2) return;
  for (const face of [-1, 1]) {
    const on = (u: number, v: number): Point => {
      const [x, y, z] = wave(u, v);
      return [x, y, z + face * 0.02];
    };
    part.add('matte', new SphereGeometry(0.145, pick(detail, 16, 9, 0), pick(detail, 10, 6, 0)), {
      at: on(0.5, 0.36),
      size: [1.05, 1, 0.16],
      colour: '#f3ede0',
    });
    part.add('matte', new SphereGeometry(0.085, 10, 6), {
      at: on(0.5, 0.54),
      size: [1, 0.75, 0.2],
      colour: '#f3ede0',
    });
    for (const side of [-1, 1]) {
      const [x, y, z] = on(0.5, 0.38);
      part.add('matte', new SphereGeometry(0.04, 9, 6), {
        at: [x + side * 0.055, y, z + face * 0.022],
        size: [1, 1.15, 0.3],
        colour: '#1e1f24',
      });
      const [bx, by, bz] = on(0.5, 0.78);
      part.add('matte', rounded([0.46, 0.05, 0.012], 0.004, 2), {
        at: [bx, by, bz],
        turn: [0, 0, side * 0.42],
        colour: '#f3ede0',
      });
    }
  }
}

function sail(part: Part, detail: Detail): void {
  const y = 4.95;
  bar(part, 'wood', [-1.3, y, 0.2], [1.3, y, 0.2], 0.055, DARK, detail);
  // The sail is full of wind at one side, and torn at the other.
  const torn = (u: number) =>
    1.42 - 0.62 * Math.max(0, u - 0.55) + 0.1 * Math.sin(u * 23) + 0.05 * Math.sin(u * 51);
  part.add(
    'cloth',
    sheet(pick(detail, 34, 16, 6), pick(detail, 10, 5, 2), (u, v) => [
      (u - 0.5) * 2.4 * (1 - 0.06 * Math.sin(v * Math.PI)),
      y - 0.07 - v * torn(u),
      0.22 + Math.sin(v * Math.PI * 0.75) * 0.42 * Math.sin(Math.min(1, u * 1.1) * Math.PI) ** 0.6,
    ]),
    { colour: (x) => (Math.floor((x + 1.2) / 0.4) % 2 ? '#d9c79e' : CANVAS) },
  );
  if (detail === 2) return;
  for (let index = 0; index < 9; index++) {
    part.add('cloth', new TorusGeometry(0.075, 0.016, 5, pick(detail, 12, 7, 0)), {
      at: [-1.12 + index * 0.28, y - 0.005, 0.2],
      turn: [0, Math.PI / 2, 0],
      colour: '#c9ab72',
    });
  }
  for (const side of [-1, 1]) {
    rope(
      part,
      [
        [side * 1.28, y, 0.2],
        [side * 0.7, 5.4, 0.15],
        [side * 0.1, 5.95, 0.08],
      ],
      0.014,
      1,
    );
  }
}

function shrouds(part: Part, detail: Detail): void {
  // Rope ladders on both sides, from the edge of the deck to the lookout.
  for (const side of [-1, 1]) {
    const foot = (across: number): Point => [side * 1.25, 0.2, across * 0.5];
    const head = (across: number): Point => [side * 0.36, NEST - 0.3, across * 0.14];
    const at = (across: number, share: number): Point => {
      const [a, b] = [foot(across), head(across)];
      return [
        a[0] + (b[0] - a[0]) * share,
        a[1] + (b[1] - a[1]) * share,
        a[2] + (b[2] - a[2]) * share,
      ];
    };
    for (const across of detail === 2 ? [-1, 1] : [-1, 0, 1]) {
      bar(part, 'cloth', foot(across), head(across), 0.018, '#a98a55', detail === 0 ? 1 : 2);
      if (detail < 2) {
        part.add('wood', new SphereGeometry(0.055, 8, 6), {
          at: foot(across),
          size: [0.7, 1, 1],
          colour: DARK,
        });
      }
    }
    const rungs = pick(detail, 17, 11, 5);
    for (let rung = 1; rung <= rungs; rung++) {
      const share = rung / (rungs + 1);
      bar(part, 'cloth', at(-1, share), at(1, share), 0.013, '#a98a55', 2);
    }
  }
}

function nest(part: Part, detail: Detail): void {
  // A tub made of staves, on a ring of timber.
  part.add('wood', new CylinderGeometry(0.5, 0.42, 0.1, pick(detail, 24, 14, 8)), {
    at: [0, NEST - 0.05, 0],
    colour: DARK,
  });
  const staves = pick(detail, 16, 12, 8);
  for (let index = 0; index < staves; index++) {
    const angle = (index / staves) * Math.PI * 2;
    const wide = (2 * Math.PI * 0.55) / staves;
    part.add('wood', new BoxGeometry(wide - 0.006, 0.86, 0.045), {
      at: [Math.sin(angle) * 0.53, NEST + 0.4, Math.cos(angle) * 0.53],
      turn: [0.12, angle, 0],
      colour: OAK,
      vary: 0.13,
    });
  }
  if (detail === 2) return;
  for (const [y, radius] of [
    [NEST + 0.12, 0.54],
    [NEST + 0.62, 0.592],
  ] as const) {
    part.add(
      'metal',
      new CylinderGeometry(radius + 0.006, radius - 0.004, 0.055, pick(detail, 32, 16, 0), 1, true),
      {
        at: [0, y, 0],
        colour: PAINT.iron,
      },
    );
  }
  for (let index = 0; index < 4; index++) {
    const angle = (index / 4) * Math.PI * 2 + 0.4;
    bar(
      part,
      'wood',
      [Math.sin(angle) * 0.13, NEST - 0.62, Math.cos(angle) * 0.13],
      [Math.sin(angle) * 0.4, NEST - 0.08, Math.cos(angle) * 0.4],
      0.035,
      DARK,
      1,
    );
  }
  // Somebody has left a telescope on the edge.
  part.add('gold', new CylinderGeometry(0.035, 0.05, 0.34, 12), {
    at: [0.36, NEST + 0.92, 0.42],
    turn: [1.25, 0, -0.5],
    colour: PAINT.brass,
  });
}

function mast(detail: Detail): Part {
  const part = new Part();
  planks(part, [0, 0.16, 0], [2.6, 2.2], '#9a7048', detail, 0.1);
  for (const z of [-0.8, 0.8])
    part.box('wood', [2.6, 0.09, 0.16], { at: [0, 0.045, z], colour: DARK });
  part.add(
    'wood',
    sweep({
      path: [0, 0.25, 0.5, 0.75, 1].map((share) => [0, 0.1 + share * (TOP - 0.1), 0]),
      rows: pick(detail, 26, 12, 4),
      sides: pick(detail, 14, 8, 5),
      radius: (along) => thick(along * TOP),
    }),
    { colour: OAK },
  );
  for (const y of detail === 2 ? [] : [0.3, 1.1, 1.9, 3.6]) {
    part.add(
      'metal',
      new CylinderGeometry(thick(y) + 0.012, thick(y) + 0.014, 0.08, pick(detail, 20, 10, 0)),
      {
        at: [0, y, 0],
        colour: PAINT.iron,
      },
    );
  }
  part.add('gold', new SphereGeometry(0.12, pick(detail, 16, 8, 5), pick(detail, 12, 6, 4)), {
    at: [0, TOP + 0.08, 0],
    colour: PAINT.gold,
  });
  nest(part, detail);
  sail(part, detail);
  shrouds(part, detail);
  flag(part, detail);
  coil(part, [0.62, 0.16, 0.6], 0.24, 0.036, detail);
  return part;
}

export default {
  build: (detail) => ({ static: mast(detail) }),
  shading: 0.35,
} satisfies ModelSource;
