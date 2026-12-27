import { TorusGeometry } from 'three';
import type { Point } from '../kit/coaster.ts';
import { drum, globe, wire } from '../kit/coasters.ts';
import { bar, lathe, rounded, sheet } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';

/**
 * A water turbine big enough to ride through. Its shaft is the track, which runs along -Z with its
 * rails 1.4 m up. Water comes in through the great curled pipe and leaves round the train.
 */
const [WHITE, BLUE, DEEP, ORANGE, GLOW, STEEL] = [
  '#eef4f5',
  '#1f7fb8',
  '#12405e',
  '#f39a2b',
  '#2fc4ff',
  '#c5ced2',
];
const EYE = 3.15;
/** Nothing comes closer to the middle of the shaft than this. */
const CLEAR = 2.95;

/** A hollow ring round the track, from z = `from` to `to`. */
function collar(
  part: Part,
  [from, to]: readonly [number, number],
  [inner, outer]: readonly [number, number],
  colour: string,
  detail: Detail,
): void {
  part.add(
    'gloss',
    lathe(
      [
        [inner, 0],
        [outer, 0],
        [outer, to - from],
        [inner, to - from],
        [inner, 0],
      ],
      pick(detail, 56, 28, 14),
    ),
    { at: [0, EYE, from], turn: [Math.PI / 2, 0, 0], colour },
  );
}

function build(detail: Detail): Part {
  const part = new Part();
  part.box('matte', [11.6, 0.1, 13.6], { at: [0, 0.01, 0], colour: '#8fa3aa' }, 2);
  // The curled pipe grows from nothing to its full width, and then dives into the ground.
  const [begin, turnBy] = [-0.35, Math.PI + 0.4];
  const curl: Point[] = Array.from({ length: 15 }, (_, index) => {
    const share = index / 14;
    const angle = begin + share * turnBy;
    const out = 3.75 + share * 0.72;
    return [Math.cos(angle) * out, EYE + Math.sin(angle) * out, 0];
  });
  part.add(
    'gloss',
    sweep({
      path: [...curl, [-4.52, 1.4, 0], [-4.52, -0.6, 0]],
      rows: pick(detail, 64, 30, 14),
      sides: pick(detail, 28, 15, 8),
      radius: (along) => 0.42 + 0.78 * Math.min(1, along * 1.12),
    }),
    { colour: BLUE },
  );
  // Hoops of bolts hold the pipe together.
  const hoops = pick(detail, 9, 7, 0);
  for (let index = 0; index < hoops; index++) {
    const share = 0.1 + (index / (hoops - 1)) * 0.86;
    const angle = begin + share * turnBy;
    const out = 3.75 + share * 0.72;
    const radius = 0.42 + 0.78 * Math.min(1, share * 0.93);
    const middle: Point = [Math.cos(angle) * out, EYE + Math.sin(angle) * out, 0];
    part.add(
      'gloss',
      new TorusGeometry(radius + 0.03, 0.09, pick(detail, 8, 5, 3), pick(detail, 34, 18, 8)),
      {
        at: middle,
        turn: [Math.PI / 2, angle, 0],
        colour: ORANGE,
      },
    );
  }
  collar(part, [-1.35, 1.35], [CLEAR, 3.3], WHITE, detail);
  for (const facing of [-1, 1]) {
    // Curved vanes guide the water, between two white rings.
    collar(part, facing > 0 ? [1.35, 1.6] : [-1.6, -1.35], [CLEAR, 3.55], ORANGE, detail);
    const vanes = pick(detail, 22, 22, 10);
    for (let vane = 0; vane < vanes; vane++) {
      const start = (vane / vanes) * Math.PI * 2;
      for (const flip of [false, true]) {
        part.add(
          'metal',
          sheet(
            pick(detail, 6, 3, 1),
            1,
            (u, v) => {
              const radius = 3.0 + u * 1.15;
              const angle = start + u * 0.34;
              return [
                Math.cos(angle) * radius,
                EYE + Math.sin(angle) * radius,
                facing * (1.6 + v * 0.85),
              ];
            },
            flip,
          ),
          { colour: vane % 2 ? WHITE : STEEL },
        );
      }
    }
    collar(part, facing > 0 ? [2.45, 2.7] : [-2.7, -2.45], [CLEAR, 4.25], WHITE, detail);
    part.add(
      'glow',
      new TorusGeometry(3.62, 0.09, pick(detail, 8, 5, 3), pick(detail, 64, 30, 14)),
      {
        at: [0, EYE, facing * 2.74],
        colour: GLOW,
      },
    );
    const bolts = pick(detail, 24, 12, 0);
    for (let bolt = 0; bolt < bolts; bolt++) {
      const angle = (bolt / bolts) * Math.PI * 2;
      const y = EYE + Math.sin(angle) * 4.0;
      if (y < 0.1) continue;
      drum(part, 'metal', [Math.cos(angle) * 4.0, y, facing * 2.74], 0.11, 0.12, ORANGE, detail);
    }
    // Ribs lead out from the turbine. The water swirls round inside them.
    for (const [z, radius] of [
      [4.4, 3.2],
      [6.4, 3.35],
    ] as const) {
      collar(part, [facing * z - 0.13, facing * z + 0.13], [radius, radius + 0.24], DEEP, detail);
      for (const side of [-1, 1]) {
        part.add('metal', rounded([0.4, 1.5, 0.4], 0.05, detail), {
          at: [side * (radius - 0.35), 0.7, facing * z],
          colour: BLUE,
        });
      }
    }
    for (const angle of [0.25, 0.95, Math.PI / 2, Math.PI - 0.95, Math.PI - 0.25]) {
      const at = (radius: number, z: number): Point => [
        Math.cos(angle) * radius,
        EYE + Math.sin(angle) * radius,
        facing * z,
      ];
      bar(part, 'metal', at(3.28, 2.6), at(3.5, 6.5), 0.07, STEEL, detail);
    }
    const swirls = pick(detail, 5, 4, 2);
    for (let swirl = 0; swirl < swirls; swirl++) {
      part.add(
        'glow',
        wire(
          Array.from({ length: 16 }, (_, index): Point => {
            const share = index / 15;
            const angle = (swirl / swirls) * Math.PI * 2 + facing * share * 2.2;
            const radius = 3.06 + share * 0.2;
            return [
              Math.cos(angle) * radius,
              EYE + Math.sin(angle) * radius,
              facing * (2.7 + share * 3.8),
            ];
          }),
          0.055,
          detail,
        ),
        { colour: swirl % 2 ? '#bff0ff' : GLOW },
      );
    }
  }
  // A shaft and a generator stand on the highest part of the pipe.
  part.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [0.95, 0],
        [0.95, 0.2],
        [0.72, 0.28],
        [0.72, 1.15],
        [0.84, 1.2],
        [0.84, 1.36],
        [0.5, 1.6],
        [0, 1.68],
      ],
      pick(detail, 32, 16, 8),
    ),
    { at: [0, 8.05, 0], colour: WHITE },
  );
  for (const y of [8.5, 9.0]) {
    part.add(
      'glow',
      new TorusGeometry(0.73, 0.05, pick(detail, 8, 5, 3), pick(detail, 34, 16, 8)),
      {
        at: [0, y, 0],
        turn: [Math.PI / 2, 0, 0],
        colour: GLOW,
      },
    );
  }
  part.add('bulb', globe(detail, 16), { at: [0, 9.85, 0], size: 0.2, colour: '#ffd9a0' });
  if (detail === 2) return part;
  // Feet for the pipe, on both sides.
  for (const [x, tall] of [
    [3.7, 1.6],
    [4.35, 1.9],
  ] as const) {
    for (const z of [-0.8, 0.8]) {
      bar(part, 'metal', [x + 0.5, 0, z * 1.4], [x, tall, z * 0.4], 0.1, STEEL, detail);
    }
  }
  drum(part, 'gloss', [4.9, 1.0, 4.4], 0.42, 0.16, STEEL, detail);
  drum(part, 'glow', [4.9, 1.0, 4.5], 0.34, 0.06, '#fdf6dc', detail);
  bar(part, 'gloss', [4.9, 1.0, 4.56], [5.1, 1.18, 4.56], 0.022, '#d23a2a', detail);
  bar(part, 'metal', [4.9, 0, 4.36], [4.9, 0.7, 4.36], 0.06, STEEL, detail);
  part.add('gloss', rounded([1.0, 1.3, 0.5], 0.06, detail), {
    at: [4.9, 0.65, -4.4],
    colour: ORANGE,
  });
  for (const [x, y] of [
    [4.65, 1.0],
    [4.9, 1.0],
    [5.15, 1.0],
  ] as const) {
    part.add('glow', globe(detail, 10), { at: [x, y, -4.67], size: 0.07, colour: GLOW });
    part.add('glow', globe(detail, 10), { at: [x, y, -4.13], size: 0.07, colour: GLOW });
  }
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.5,
} satisfies ModelSource;
