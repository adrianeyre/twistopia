import { HALF, TAU, circle, outline, upTo } from '../kit/brush.ts';
import { shell, still } from '../kit/comforts.ts';
import { PAINT } from '../kit/fairground.ts';
import { random } from '../kit/part.ts';
import { bush } from '../kit/landscape.ts';

/** A round garden room under a thatched hat of a roof, with a door like a full moon. Faces +Z. */
const [WALL, TRIM, THATCH, DOOR] = ['#d9d0ee', '#8a7fc0', '#c9a868', '#5f568f'];
const R = 1.12;
const MOON = outline([
  ...upTo(13).map((step) => {
    const angle = 0.6 + (step / 12) * 5.1;
    return [Math.cos(angle) * 0.24, Math.sin(angle) * 0.24] as const;
  }),
  ...upTo(11).map((step) => {
    const angle = -0.86 - ((step + 0.5) / 11) * 4.55;
    return [0.075 + Math.cos(angle) * 0.18, Math.sin(angle) * 0.18] as const;
  }),
]);

export default still((b) => {
  b.turned(
    'matte',
    [0, 0, 0],
    [
      [1.36, 0],
      [1.36, 0.08],
      [1.3, 0.12],
      [0, 0.12],
    ],
    '#c9c0b0',
  );
  shell(b, {
    material: 'matte',
    colour: WALL,
    radius: (y) => R + 0.05 * Math.sin((y / 2.2) * Math.PI),
    from: 0.12,
    to: 2.25,
    rows: 8,
  });
  b.turned(
    'gloss',
    [0, 0.12, 0],
    [
      [R + 0.07, 0],
      [R + 0.09, 0.22],
      [R + 0.03, 0.26],
    ],
    TRIM,
  );
  // The thatch: a soft bell with a deep edge, in courses.
  const bell = (y: number) => 1.52 * (1 - y) ** 0.72 + 0.04;
  for (const row of upTo(5)) {
    const [low, high] = [row / 5, (row + 1) / 5];
    b.turned(
      'matte',
      [0, 2.08, 0],
      [
        [bell(low) - 0.12, low * 1.32 - 0.04],
        [bell(low) + 0.03, low * 1.32 - 0.03],
        [bell(low) + 0.03, low * 1.32 + 0.03],
        [bell(high) - 0.02, high * 1.32 + 0.02],
      ],
      row % 2 ? '#bd9b5a' : THATCH,
    );
  }
  if (b.detail === 0)
    for (const index of upTo(80)) {
      const angle = random() * TAU;
      const share = random() * 0.85;
      const out = bell(share) + 0.03;
      b.box(
        'matte',
        [Math.sin(angle) * out, 2.08 + share * 1.32, Math.cos(angle) * out],
        [0.02, 0.2, 0.02],
        index % 2 ? '#c4a25e' : '#e2c88e',
        [0.75, angle, 0],
      );
    }
  b.ball('gold', [0, 3.44, 0], 0.1, PAINT.gold);
  // A crescent moon on the peak.
  b.cut('gold', MOON, 0.05, [0.03, 3.68, -0.025], PAINT.gold, [0, 0, 0.35]);
  // The moon door, with stars cut into it, and a lantern beside it.
  const front = R + 0.03;
  b.can('gloss', [0, 1.12, front - 0.1], [0.78, 0.78, 0.26], TRIM, [HALF, 0, 0]);
  b.can('gloss', [0, 1.12, front - 0.06], [0.68, 0.68, 0.24], DOOR, [HALF, 0, 0]);
  if (b.isNear) {
    b.box('gloss', [0, 1.12, front + 0.065], [0.025, 1.34, 0.01], '#463e70');
    for (const side of [-1, 1]) {
      b.ball('gold', [side * 0.09, 1.08, front + 0.09], 0.04, PAINT.gold);
      for (const [x, y, size] of [
        [0.36, 1.45, 0.08],
        [0.22, 1.2, 0.045],
        [0.46, 1.02, 0.05],
      ] as const)
        b.part.add('glow', b.gem(size), {
          at: [side * x, y, front + 0.06],
          size: [0.7, 1.3, 0.3],
          colour: '#ffe9a8',
        });
    }
    // Round windows on both sides, with a cushion of light.
    for (const angle of [1.5, -1.5]) {
      const [x, z] = [Math.sin(angle), Math.cos(angle)];
      b.can('gloss', [x * (R + 0.03), 1.4, z * (R + 0.03)], [0.34, 0.34, 0.1], TRIM, [
        HALF,
        0,
        -angle,
      ]);
      b.can('glow', [x * (R + 0.05), 1.4, z * (R + 0.05)], [0.27, 0.27, 0.1], '#ffe2a0', [
        HALF,
        0,
        -angle,
      ]);
    }
    // Wind chimes hang from the edge of the thatch.
    for (const [index, x] of [-0.98, 0.98].entries()) {
      const z = 1.12;
      b.can('wood', [x, 1.86, z], [0.09, 0.09, 0.03], '#8a5a30');
      b.rod('wood', [x, 1.86, z], [x, 2.08, z], 0.008, '#5a4a3a');
      for (const [bar, at] of circle(5, 0.07, 0, index).entries())
        b.rod(
          'gold',
          [x + at[0], 1.84, z + at[2]],
          [x + at[0], 1.6 - (bar % 3) * 0.07, z + at[2]],
          0.012,
          PAINT.brass,
        );
    }
  }
  // Lavender all the way round, apart from the way in.
  for (const index of upTo(11)) {
    const angle = 0.95 + (index / 10) * (TAU - 1.9);
    const at = [Math.sin(angle) * 1.27, 0.1, Math.cos(angle) * 1.27] as const;
    if (b.isNear) bush(b.part, at, 0.2, b.detail, ['#6f9a63', '#83aa72', '#5f8a57'], '#9a7fe0');
  }
  for (const [x, z] of [
    [-0.5, 1.28],
    [0.02, 1.36],
    [0.5, 1.28],
  ] as const)
    b.can('matte', [x, 0.05, z], [0.2, 0.22, 0.1], '#b8b0a4');
});
