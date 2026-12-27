import { TAU, circle, upTo } from '../kit/brush.ts';
import type { Point } from '../kit/brush.ts';
import { still } from '../kit/comforts.ts';
import { sheet } from '../kit/fairground.ts';
import { pick } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { staghorn } from '../kit/reef.ts';

/** A jellyfish that glows, moored to a twisted stem of sea-green metal. */
const [STEM, GLOW, FRILL] = ['#1c7f94', '#7df0f0', '#ff7ac0'];

export default still((b) => {
  const { part, detail } = b;
  b.turned(
    'matte',
    [0, 0, 0],
    [
      [0.42, 0],
      [0.4, 0.1],
      [0.26, 0.2],
      [0.1, 0.3],
      [0, 0.32],
    ],
    '#e8d3a0',
  );
  // Two strands wind round each other, and curl over at the top.
  for (const strand of [0, 1])
    part.add(
      'metal',
      sweep({
        path: upTo(25).map((step): Point => {
          const share = step / 24;
          const [angle, out] = [share * 9 + strand * Math.PI, 0.075 * (1 - share) + 0.02];
          const over = Math.max(0, share - 0.72) / 0.28;
          return [
            Math.sin(angle) * out - Math.sin(over * 2.4) * 0.32 * (strand ? 1 : -1) * over,
            0.2 + share * 2.5 + (strand ? 0 : 0.12 * over),
            Math.cos(angle) * out,
          ];
        }),
        rows: pick(detail, 60, 26, 9),
        sides: pick(detail, 8, 5, 3),
        radius: (along) => 0.055 - along * 0.026,
      }),
      { colour: strand ? '#2aa3ae' : STEM },
    );
  b.rod('metal', [0, 2.5, 0], [0, 3.35, 0], 0.03, STEM);
  // The bell, brighter inside, with a frilled edge.
  const bell = 3.3;
  b.turned(
    'glow',
    [0, bell, 0],
    [
      [0.36, 0],
      [0.4, 0.12],
      [0.34, 0.34],
      [0.2, 0.47],
      [0, 0.52],
    ],
    GLOW,
  );
  b.turned(
    'glass',
    [0, bell, 0],
    [
      [0.56, -0.06],
      [0.6, 0.08],
      [0.54, 0.36],
      [0.36, 0.58],
      [0.16, 0.67],
      [0, 0.69],
    ],
    '#ffb8e4',
  );
  part.add(
    'gloss',
    sheet(pick(detail, 72, 32, 12), 2, (u, v) => {
      const angle = -u * TAU;
      const out = 0.55 + v * 0.06 + Math.sin(angle * 12) * 0.035 * v;
      return [Math.sin(angle) * out, bell - 0.02 - v * 0.13, Math.cos(angle) * out];
    }),
    { colour: FRILL },
  );
  if (!b.isNear) return;
  for (const [index, [x, , z]] of circle(8, 0.4).entries())
    b.ball(
      'glow',
      [x * 0.92, bell + 0.43 - (index % 2) * 0.14, z * 0.92].map((n, axis) =>
        axis === 1 ? n : n * (index % 2 ? 1.18 : 1),
      ) as unknown as Point,
      0.045,
      index % 2 ? '#ffd6ee' : '#ffffff',
    );
  // Arms: long thin ones round the edge, and soft wavy ones in the middle.
  for (const [index, [x, , z]] of circle(pick(detail, 14, 8, 0), 0.5).entries()) {
    const long = 0.7 + ((index * 5) % 7) * 0.09;
    b.twig(
      'gloss',
      upTo(6).map((step): Point => {
        const share = step / 5;
        const swing = Math.sin(share * 6 + index) * 0.05;
        return [
          x * (1 - share * 0.12) + swing,
          bell - 0.08 - share * long,
          z * (1 - share * 0.12) + swing,
        ];
      }),
      0.011,
      index % 2 ? '#ffb5dc' : '#9ff3ea',
    );
  }
  for (const [index, [x, , z]] of circle(4, 0.17, 0, 0.5).entries())
    part.add(
      'cloth',
      sheet(pick(detail, 14, 7, 0), 2, (u, v) => [
        x + Math.sin(u * 7 + index) * 0.06 + (v - 0.5) * 0.12,
        bell - u * (0.75 + (index % 2) * 0.2),
        z + Math.cos(u * 8 + index) * 0.05 + (v - 0.5) * 0.05,
      ]),
      { colour: '#ffd3ea' },
    );
  staghorn(part, [0.24, 0.08, 0.16], 0.42, '#ff7a6b', '#ffe0d6', detail);
  b.ball('gloss', [-0.24, 0.17, 0.2], [0.11, 0.07, 0.09], '#f6eadb');
}, 0.35);
