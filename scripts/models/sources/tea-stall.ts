import { HALF, TAU, circle, upTo } from '../kit/brush.ts';
import type { Point } from '../kit/brush.ts';
import { roundCounter, shell, still } from '../kit/comforts.ts';
import { PAINT, bulb } from '../kit/fairground.ts';
import { menuBoard } from '../kit/kiosk.ts';
import { pick } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { mintTea } from '../kit/snacks.ts';
import { jar } from '../kit/stands.ts';

/** A round teapot with a hatch in its side. It serves towards +Z, and its spout points to +X. */
const [MINT, DEEP, CHINA] = ['#5bbd9f', '#2f8a76', '#fbf4e2'];
const [SILL, LINTEL, GAP, TOP] = [1.02, 1.98, 0.82, 2.72];
const wide = (y: number) => 1.2 * Math.max(0, 1 - (Math.abs(y - 1.42) / 1.62) ** 2.5) ** 0.5;

export default still((b) => {
  const { part, detail } = b;
  b.turned(
    'gloss',
    [0, 0, 0],
    [
      [1.4, 0],
      [1.44, 0.06],
      [1.4, 0.1],
      [1.1, 0.08],
      [0, 0.08],
    ],
    CHINA,
  );
  b.turned(
    'gold',
    [0, 0.02, 0],
    [
      [1.43, 0],
      [1.455, 0.03],
      [1.43, 0.06],
    ],
    PAINT.gold,
  );
  b.turned(
    'gloss',
    [0, 0.08, 0],
    [
      [0.86, 0],
      [0.88, 0.05],
      [0.8, 0.12],
      [0.82, 0.2],
    ],
    DEEP,
  );
  shell(b, {
    material: 'gloss',
    colour: MINT,
    lining: '#dff3ea',
    radius: wide,
    from: 0.2,
    to: TOP,
    window: [GAP, SILL, LINTEL],
    thick: 0.1,
    rows: 30,
  });
  // A band of china with leaves on it goes round the shoulders.
  shell(b, {
    material: 'gloss',
    colour: CHINA,
    radius: (y) => wide(y) + 0.012,
    from: 2.12,
    to: 2.46,
    rows: 6,
  });
  if (b.isNear) {
    for (const y of [2.12, 2.46])
      b.hoop('gold', [0, y, 0], [wide(y) + 0.015, 0.018], PAINT.gold, [HALF, 0, 0]);
    for (const [index, [x, , z]] of circle(14, wide(2.29) + 0.02).entries())
      for (const side of [-1, 1])
        b.ball(
          'gloss',
          [x + (z / 1.02) * side * 0.06, 2.29 + side * 0.02, z - (x / 1.02) * side * 0.06],
          [0.075, 0.035, 0.02],
          index % 2 ? '#4aa84a' : '#73c25c',
          [0, (index / 14) * TAU, side * 0.6],
        );
    // Dots of china below the hatch.
    for (const row of [0, 1])
      for (const [x, , z] of circle(16, wide(0.55 + row * 0.24) + 0.005, 0, (row * TAU) / 32))
        b.ball('gloss', [x, 0.55 + row * 0.24, z], 0.04, CHINA);
  }
  // The lid, with a gold knob.
  b.turned(
    'gloss',
    [0, TOP - 0.02, 0],
    [
      [0.78, 0],
      [0.82, 0.03],
      [0.78, 0.07],
      [0.6, 0.2],
      [0.3, 0.3],
      [0.1, 0.33],
      [0, 0.33],
    ],
    DEEP,
  );
  b.hoop('gold', [0, TOP + 0.04, 0], [0.8, 0.025], PAINT.gold, [HALF, 0, 0]);
  b.can('gold', [0, TOP + 0.35, 0], [0.09, 0.13, 0.1], PAINT.brass);
  b.ball('gold', [0, TOP + 0.5, 0], 0.15, PAINT.gold);
  // The spout and the handle.
  const pipe = (path: readonly Point[], radius: (along: number) => number, colour: string) =>
    part.add(
      'gloss',
      sweep({
        path: path.map(([x, y, z]) => [x, y, z] as [number, number, number]),
        rows: pick(detail, 26, 12, 6),
        sides: pick(detail, 16, 9, 6),
        radius,
      }),
      { colour },
    );
  pipe(
    [
      [0.98, 1.05, -0.35],
      [1.22, 1.2, -0.45],
      [1.3, 1.65, -0.48],
      [1.32, 2.15, -0.5],
      [1.42, 2.4, -0.55],
    ],
    (along) => 0.24 - along * 0.14,
    MINT,
  );
  b.can('gold', [1.42, 2.4, -0.55], [0.125, 0.115, 0.06], PAINT.gold, [0.15, 0, -0.6]);
  pipe(
    [
      [-1.0, 2.05, -0.3],
      [-1.32, 2.2, -0.4],
      [-1.5, 1.85, -0.45],
      [-1.46, 1.35, -0.44],
      [-1.2, 0.95, -0.36],
      [-1.0, 0.95, -0.3],
    ],
    () => 0.085,
    DEEP,
  );
  // Steam drifts from the spout.
  for (const [index, x] of [1.43, 1.53].entries())
    if (b.isNear)
      part.add(
        'gloss',
        sweep({
          path: [0, 0.25, 0.5, 0.75, 1].map((share) => [
            x + Math.sin(share * 6 + index) * 0.1,
            2.55 + share * (0.9 + index * 0.35),
            -0.6 + index * 0.12,
          ]),
          rows: pick(detail, 20, 10, 5),
          sides: pick(detail, 8, 5, 4),
          radius: (along) => 0.008 + 0.045 * Math.sin(Math.min(1, along * 1.02) * Math.PI) ** 0.7,
        }),
        { colour: '#ffffff' },
      );
  roundCounter(part, b, { radius: wide(1.1) + 0.03, y: 1.08, half: GAP + 0.1, colour: '#a8713f' });
  if (!b.isNear) return;
  // A brass urn with a tap, jars of leaves, cups on hooks and a pot of mint.
  b.turned(
    'gold',
    [-0.2, 1.08, 0.62],
    [
      [0.12, 0],
      [0.15, 0.03],
      [0.12, 0.07],
      [0.22, 0.2],
      [0.24, 0.4],
      [0.18, 0.56],
      [0.1, 0.6],
      [0.12, 0.64],
      [0.05, 0.7],
      [0, 0.71],
    ],
    PAINT.brass,
  );
  b.rod('gold', [-0.2, 1.22, 0.8], [-0.2, 1.22, 0.92], 0.022, PAINT.gold);
  b.box('wood', [-0.2, 1.27, 0.9], [0.1, 0.025, 0.025], '#2f211a');
  b.box('wood', [0, 1.55, -0.82], [1.3, 0.04, 0.24], PAINT.oak);
  for (const index of upTo(6))
    jar(
      part,
      [-0.5 + index * 0.2, 1.57, -0.82],
      { wide: 0.075, tall: 0.24 },
      [['#5f9a4a', '#a8743a', '#c9503c'][index % 3] as string, PAINT.brass],
      detail,
    );
  for (const [x, z, turn] of [
    [0.3, 1.14, 0.4],
    [0.56, 1.02, 2],
    [-0.62, 1.0, 1],
  ] as const)
    part.join(mintTea(detail), { at: [x, 1.08 + 0.05 * 2.1, z], turn: [0, turn, 0], size: 2.1 });
  b.can('gloss', [0.05, 1.14, 1.2], [0.075, 0.055, 0.12], '#c8693f');
  for (const [index, [x, , z]] of circle(9, 0.05).entries())
    b.ball(
      'leaf',
      [0.05 + x, 1.24 + (index % 3) * 0.035, 1.2 + z],
      [0.045, 0.02, 0.055],
      index % 2 ? '#5fc04e' : '#3f9a3c',
      [0.4, index, 0],
    );
  menuBoard(part, [1.02, 1.5, 0.86], 0.88, detail);
  for (const index of upTo(6)) {
    const angle = (index - 2.5) * 0.26;
    bulb(
      part,
      [
        Math.sin(angle) * (wide(LINTEL) + 0.01),
        LINTEL - 0.02,
        Math.cos(angle) * (wide(LINTEL) + 0.01),
      ],
      0.04,
      detail,
    );
  }
}, 0.45);
