import { block, faceted } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { dynamite, globe, spark, wire } from '../kit/coasters.ts';
import { bar, beam, sheet } from '../kit/fairground.ts';
import { rock, tufts } from '../kit/landscape.ts';
import { lettering } from '../kit/letters.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/**
 * What the last blast left: an arch of quarry rock, still hot in its cracks. The track runs along
 * -Z through the hole, with its rails 3 m up.
 */
const ROCK = ['#a88460', '#96714d', '#bb9770', '#8a6745'] as const;
const [OAK, PINE, RED, CREAM] = ['#7a5a3c', '#c99a5f', '#b8352b', '#f6e3b8'];

/** A place on the arch. `round` goes over it from left to right, and `skin` round its thickness. */
function place(round: number, skin: number): Point {
  const angle = Math.PI * (1 - round);
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  // Straight sides, and a round top.
  const shape = (wide: number, tall: number): readonly [number, number] => {
    const up = Math.max(0, sin) ** 0.62;
    return [Math.sign(cos) * Math.abs(cos) ** 0.55 * wide, up * tall];
  };
  const [inX, inY] = shape(2.45, 7.0);
  const [outX, outY] = shape(
    4.7 + Math.sin(round * 21) * 0.25,
    9.6 + Math.sin(round * 17 + 1) * 0.5,
  );
  // The thickness runs: hole, then front, then outside, then back.
  const corner = skin * 4;
  const deep = 2.7;
  const across = corner < 1 ? 0 : corner < 2 ? corner - 1 : corner < 3 ? 1 : 4 - corner;
  const z =
    corner < 1
      ? -deep + corner * 2 * deep
      : corner < 2
        ? deep
        : corner < 3
          ? deep - (corner - 2) * 2 * deep
          : -deep;
  const x = inX + (outX - inX) * across;
  const y = inY + (outY - inY) * across;
  const rough =
    Math.sin(x * 1.9 + y * 1.3 + z * 0.7) * 0.5 + Math.sin(y * 2.7 - x * 1.1 + z * 2.1) * 0.35;
  // Roughness only ever pushes away from the hole.
  const bulge = across * 0.42 * rough;
  const spread = Math.hypot(x, y - 3) || 1;
  const foot = 1 + Math.max(0, 1 - y / 3) * 0.12 * across;
  return [
    (x + (x / spread) * bulge) * foot,
    Math.max(-0.1, y + ((y - 3) / spread) * bulge * (y > 3 ? 1 : 0)),
    z * (1 + across * 0.12 + rough * 0.13) * foot,
  ];
}

function build(detail: Detail): Part {
  const part = new Part();
  const [skins, rounds] = [pick(detail, 20, 12, 8), pick(detail, 30, 18, 10)];
  const strata = (_x: number, y: number, z: number): string =>
    ROCK[Math.floor((y + 1 + Math.sin(z * 0.8) * 0.3) / 0.85) % 4] ?? ROCK[0];
  part.add('matte', faceted(sheet(skins, rounds, (u, v) => place(v, u), true)), { colour: strata });
  part.box('matte', [10.6, 0.1, 10.6], { at: [0, 0.01, 0], colour: '#a88460' }, 2);
  // Hot cracks spread from the hole across both faces.
  const cracks = pick(detail, 9, 6, 0);
  for (let crack = 0; crack < cracks; crack++) {
    const start = 0.12 + (crack / (cracks - 1)) * 0.76;
    for (const front of [true, false]) {
      const long = 0.55 + (crack % 3) * 0.17;
      const points = Array.from({ length: 9 }, (_, index): Point => {
        const share = (index / 8) * long;
        const skin = front ? 0.25 + share * 0.25 : 1 - share * 0.25;
        const zig = ((index % 2) - 0.5) * 0.022 + Math.sin(index * 1.3 + crack) * 0.012;
        const [x, y, z] = place(start + zig, skin);
        return [x, y, z + (front ? 0.04 : -0.04)];
      });
      part.add('glow', wire(points, 0.055, detail), { colour: crack % 2 ? '#ff8a2a' : '#ffb84a' });
    }
  }
  // Charges are strapped to the rock, and joined by one long fuse.
  for (const x of [-3.75, 3.75]) {
    for (const z of [-4, 4]) dynamite(part, { at: [x, 0, z] }, { radius: 0.3, tall: 2.5 }, detail);
  }
  for (const facing of [-1, 1]) {
    part.add(
      'cloth',
      wire(
        Array.from({ length: 21 }, (_, index): Point => {
          const share = index / 20;
          const angle = Math.PI * (1 - share);
          return [
            Math.cos(angle) * 3.75,
            2.85 + Math.sin(angle) ** 0.7 * 5.1,
            facing * (4.0 - Math.sin(angle) ** 0.5 * 0.55),
          ];
        }),
        0.06,
        detail,
      ),
      { colour: CREAM },
    );
    spark(part, [0, 8.05, facing * 3.47], 0.62, detail);
  }
  // One charge on the very top.
  dynamite(part, { at: [0, 9.0, 0], turn: [0, 0, 0.14] }, { radius: 0.2, tall: 1.2 }, detail);
  for (const [x, z, size] of [
    [-4.6, 0.6, 0.9],
    [4.7, -0.8, 1.0],
    [-4.7, 2.4, 0.55],
    [4.8, 1.6, 0.6],
    [-4.6, -2.3, 0.7],
    [4.5, -2.6, 0.5],
    [2.5, 4.9, 0.3],
    [-2.4, -4.9, 0.32],
  ] as const) {
    rock(part, [x, 0.15, z], size, detail, [ROCK[1], ROCK[2]]);
  }
  if (detail === 2) return part;
  // Old pit props hold up the mouth on each side.
  for (const facing of [-1, 1]) {
    for (const side of [-1, 1]) {
      beam(part, [side * 2.35, 0, facing * 3.35], [side * 2.3, 6.55, facing * 3.35], 0.26, OAK);
      beam(part, [side * 2.3, 5.75, facing * 3.35], [side * 1.6, 6.5, facing * 3.35], 0.16, OAK);
    }
    beam(part, [-2.75, 6.68, facing * 3.35], [2.75, 6.68, facing * 3.35], 0.3, OAK);
    const sign = new Part();
    block(sign, 'wood', [2.5, 0.75, 0.1], [0, 0, 0], PINE, detail);
    block(sign, 'gloss', [2.34, 0.6, 0.05], [0, 0, 0.05], CREAM, detail);
    sign.join(
      lettering(
        'DANGER',
        { high: 0.33, deep: 0.05, stroke: 0.2, colour: RED, material: 'gloss' },
        detail,
      ),
      {
        at: [0, -0.165, 0.07],
      },
    );
    part.join(sign, { at: [0, 6.75, facing * 3.56], turn: [0, facing > 0 ? 0 : Math.PI, 0.05] });
    for (const x of [-1.9, 1.9]) {
      part.add('bulb', globe(detail, 14), {
        at: [x, 6.38, facing * 3.55],
        size: 0.16,
        colour: '#ffc870',
      });
    }
  }
  // The box with the handle, a safe way off.
  const box = new Part();
  block(box, 'wood', [0.62, 0.6, 0.5], [0, 0.3, 0], PINE, detail);
  block(box, 'wood', [0.7, 0.07, 0.58], [0, 0.62, 0], OAK, detail);
  bar(box, 'metal', [0, 0.6, 0], [0, 1.05, 0], 0.035, '#c5b9a8', detail);
  bar(box, 'wood', [-0.32, 1.07, 0], [0.32, 1.07, 0], 0.05, RED, detail);
  part.join(box, { at: [4.9, 0.05, 4.7], turn: [0, -0.5, 0] });
  part.add(
    'cloth',
    wire(
      [
        [4.7, 0.5, 4.6],
        [4.5, 0.12, 4.75],
        [4.1, 0.1, 4.9],
        [3.7, 0.12, 4.85],
        [3.5, 0.4, 4.65],
      ],
      0.035,
      detail,
    ),
    { colour: CREAM },
  );
  tufts(
    part,
    [
      [-4.9, 0.05, 4.4],
      [4.9, 0.05, -4.6],
      [-4.8, 0.05, -4.7],
      [2.3, 0.05, 4.8],
    ],
    detail,
    ['#b5a45a', '#a3954e', '#c4b36a'],
  );
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.6,
} satisfies ModelSource;
