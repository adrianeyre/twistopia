import { HALF, TAU, circle, upTo } from '../kit/brush.ts';
import type { Brush, Point } from '../kit/brush.ts';
import { roundCounter, shell, still } from '../kit/comforts.ts';
import { PAINT, sheet } from '../kit/fairground.ts';
import { pick } from '../kit/part.ts';
import { umbrellaHat } from '../kit/snacks.ts';

/** An umbrella so large that a shop fits under it. It serves towards +Z. */
const RAINBOW = ['#d8342c', '#f28a2e', '#ffd23f', '#3fa65a', '#2f7fd0', '#7a4fb0'];
const [NAVY, PALE, R] = ['#24476e', '#fbf4e2', 0.98];

/** An open umbrella with ribs, whose edge dips between them. The middle of its rim is at `at`. */
function brolly(
  b: Brush,
  at: Point,
  radius: number,
  rise: number,
  colours: readonly string[],
  panels: number,
): void {
  for (const panel of upTo(panels)) {
    const start = ((panel - 0.5) / panels) * TAU;
    const place = (u: number, v: number, lift = 0): Point => {
      const angle = start + (u * TAU) / panels;
      const out = radius * (1 - v) * (1 - 0.09 * Math.sin(u * Math.PI) * (1 - v));
      const y = rise * (1 - (1 - v) ** 2.2) - Math.sin(u * Math.PI) * radius * 0.03 * (1 - v);
      return [at[0] + Math.sin(angle) * out, at[1] + y + lift, at[2] + Math.cos(angle) * out];
    };
    b.part.add(
      'cloth',
      sheet(pick(b.detail, 6, 3, 1), pick(b.detail, 10, 5, 3), (u, v) => place(u, v)),
      {
        colour: colours[panel % colours.length] as string,
      },
    );
    b.twig(
      'metal',
      [0, 0.35, 0.7, 1].map((v) => place(0, v, 0.008)),
      radius * 0.008,
      '#dfe4e6',
    );
    b.bead('gold', place(0, 0), radius * 0.024, PAINT.gold);
  }
}

/** A closed umbrella that stands on its point. */
function closed(b: Brush, [x, y, z]: Point, colour: string, lean: number, turn: number): void {
  const one = b.make((c) => {
    c.cone('cloth', [0, 0.4, 0], [0.06, 0.62], colour, [Math.PI, 0, 0]);
    c.rod('wood', [0, 0.7, 0], [0, 0.86, 0], 0.014, '#6b4527');
    c.hoop('wood', [0.045, 0.86, 0], [0.045, 0.014], '#6b4527', undefined, Math.PI);
    c.rod('metal', [0, 0, 0], [0, 0.12, 0], 0.01, '#dfe4e6');
  });
  b.part.join(one, { at: [x, y, z], turn: [0, turn, lean] });
}

export default still((b) => {
  const { part, detail } = b;
  // A puddle of a floor, with ripples in it.
  b.turned(
    'gloss',
    [0, 0, 0],
    [
      [1.4, 0],
      [1.38, 0.08],
      [1.3, 0.12],
      [0, 0.12],
    ],
    '#8fc3dd',
  );
  if (b.isNear)
    for (const radius of [1.12, 1.24])
      b.hoop('gloss', [0, 0.12, 0], [radius, 0.012], '#d3ebf6', [HALF, 0, 0]);
  shell(b, {
    material: 'gloss',
    colour: NAVY,
    lining: '#3b6a96',
    radius: () => R,
    from: 0.12,
    to: 1.04,
    window: [0, 1.03, 1.04],
    rows: 4,
  });
  // Drops of rain in white round the counter.
  if (b.isNear)
    for (const row of [0, 1])
      for (const [index, [x, , z]] of circle(16, R + 0.012, 0, (row * TAU) / 32).entries()) {
        const angle = ((index + row / 2) / 16) * TAU;
        const y = 0.42 + row * 0.3;
        b.ball('gloss', [x, y, z], [0.04, 0.045, 0.012], '#bfe3f5', [0, angle, 0]);
        b.part.add('gloss', b.gemCone(0.034, 0.09, 8), {
          at: [x, y + 0.055, z],
          turn: [0, angle, 0],
          size: [1, 1, 0.3],
          colour: '#bfe3f5',
        });
      }
  roundCounter(part, b, { radius: R + 0.02, y: 1.1, half: 2.3, colour: PAINT.oak });
  // The handle of the great umbrella, which ends in a hook.
  b.can('wood', [0, 1.75, -0.1], [0.06, 0.06, 3.3], '#8a4f2a');
  brolly(b, [0, 2.62, -0.1], 1.46, 1.0, RAINBOW, 12);
  b.can('gold', [0, 3.78, -0.1], [0.02, 0.07, 0.34], PAINT.gold);
  if (b.isNear)
    for (const [x, y, z] of circle(6, 0.86, 3.12))
      b.rod('metal', [0, 2.35, -0.1], [x, y - 0.12, z - 0.1], 0.014, '#aeb8bf');
  // Hats on stands along the counter, and open umbrellas that hang above it.
  const stands = [
    [-0.62, 0.78, ['#d8342c', '#ffd23f', '#2f7fd0', '#3fa65a']],
    [0, 1.02, ['#ff8fc0', '#fff1d6']],
    [0.62, 0.78, ['#2f7fd0', '#ffffff']],
  ] as const;
  for (const [x, z, colours] of stands) {
    b.can('gold', [x, 1.12, z], [0.05, 0.1, 0.04], PAINT.brass);
    b.rod('gold', [x, 1.12, z], [x, 1.36, z], 0.02, PAINT.brass);
    b.ball('matte', [x, 1.42, z], [0.12, 0.13, 0.12], '#e8cfae');
    if (b.isNear) part.join(umbrellaHat(detail, colours), { at: [x, 1.25, z], size: 1.05 });
  }
  if (b.isNear)
    for (const [index, colour] of ['#d8342c', '#3fa65a', '#ffd23f'].entries()) {
      const angle = Math.PI + (index - 1) * 0.75;
      const at: Point = [Math.sin(angle) * 0.7, 2.12, Math.cos(angle) * 0.7 - 0.1];
      brolly(b, at, 0.3, 0.16, [colour, PALE], 8);
      b.rod('wood', [at[0], at[1] - 0.25, at[2]], [at[0], at[1] + 0.2, at[2]], 0.01, '#6b4527');
      b.rod('matte', [at[0], at[1] + 0.2, at[2]], [at[0], 2.7, at[2]], 0.005, '#dfe4e6');
    }
  // Tubs of closed ones to each side.
  for (const side of [-1, 1]) {
    const at: Point = [side * 1.12, 0.12, 0.72];
    b.can('gold', [at[0], 0.32, at[2]], [0.19, 0.16, 0.42], PAINT.brass);
    b.hoop('gold', [at[0], 0.52, at[2]], [0.19, 0.016], PAINT.gold, [HALF, 0, 0]);
    if (!b.isNear) continue;
    for (const index of upTo(5)) {
      const angle = (index / 5) * TAU;
      closed(
        b,
        [at[0] + Math.sin(angle) * 0.07, 0.2, at[2] + Math.cos(angle) * 0.07],
        RAINBOW[(index + (side > 0 ? 3 : 0)) % 6] as string,
        0.16 * Math.cos(index * 2),
        angle,
      );
    }
  }
}, 0.45);
