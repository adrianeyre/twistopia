import { HALF, upTo } from '../kit/brush.ts';
import type { Brush, Flat, Point } from '../kit/brush.ts';
import { still } from '../kit/comforts.ts';
import { PAINT } from '../kit/fairground.ts';
import { sand } from '../kit/wild.ts';

/** A needle of pale stone with a gold tip, and picture writing on all four sides. */
const [STONE, BLUE, RED] = ['#e0c081', '#1f5fa8', '#b8402c'];
const [FOOT, HIGH, WIDE, NARROW] = [0.95, 5.7, 0.47, 0.3];

/** Six signs, drawn in the plane of a face at the size of a hand. */
const SIGNS: readonly ((b: Brush, at: (x: number, y: number) => Point) => void)[] = [
  // An eye.
  (b, at) => {
    b.hose('gloss', [at(-0.17, 0), at(0, 0.075), at(0.17, 0), at(0, -0.06)], 0.016, BLUE, true);
    b.ball('gloss', at(0, 0.005), 0.04, BLUE);
    b.hose('gloss', [at(0.03, -0.06), at(0.05, -0.13), at(0.14, -0.13)], 0.014, BLUE);
  },
  // A bird.
  (b, at) => {
    b.ball('gloss', at(0, -0.02), [0.13, 0.07, 0.02], RED, [0, 0, 0.35]);
    b.ball('gloss', at(0.12, 0.09), [0.05, 0.05, 0.02], RED);
    b.hose('gloss', [at(-0.02, -0.06), at(-0.02, -0.16), at(0.05, -0.16)], 0.012, RED);
    b.hose('gloss', [at(0.16, 0.09), at(0.21, 0.07), at(0.22, 0.03)], 0.012, RED);
  },
  // Water.
  (b, at) => {
    for (const row of [-0.08, 0, 0.08])
      b.hose(
        'gloss',
        upTo(9).map((step) => at(-0.18 + step * 0.045, row + (step % 2 ? 0.025 : -0.025))),
        0.013,
        '#1c8a8a',
      );
  },
  // The sun, with a ring about it.
  (b, at) => {
    b.hose(
      'gold',
      upTo(10).map((step) => at(Math.sin(step * 0.628) * 0.12, Math.cos(step * 0.628) * 0.12)),
      0.016,
      PAINT.gold,
      true,
    );
    b.ball('gold', at(0, 0), [0.055, 0.055, 0.03], PAINT.gold);
  },
  // A key of life.
  (b, at) => {
    b.hose(
      'gloss',
      upTo(8).map((step) =>
        at(Math.sin(step * 0.785) * 0.055, 0.08 + Math.cos(step * 0.785) * 0.075),
      ),
      0.017,
      BLUE,
      true,
    );
    b.hose('gloss', [at(0, 0), at(0, -0.16)], 0.019, BLUE);
    b.hose('gloss', [at(-0.1, -0.03), at(0.1, -0.03)], 0.019, BLUE);
  },
  // A reed.
  (b, at) => {
    for (const x of [-0.08, 0.06]) {
      b.hose('gloss', [at(x, -0.15), at(x, 0.12)], 0.013, RED);
      b.ball('gloss', at(x + 0.03, 0.07), [0.035, 0.09, 0.02], RED, [0, 0, -0.2]);
    }
  },
];

export default still((b) => {
  const { part, detail } = b;
  sand(part, [0, 0, 0], [1.42, 0.14, 1.42], detail);
  b.box('matte', [0, 0.18, 0], [1.9, 0.36, 1.9], '#c99a4e', undefined, 0.06);
  b.box('matte', [0, 0.48, 0], [1.5, 0.28, 1.5], '#d8b069', undefined, 0.06);
  b.box('gloss', [0, 0.66, 0], [1.26, 0.1, 1.26], BLUE);
  b.box('matte', [0, 0.83, 0], [1.16, 0.26, 1.16], STONE);
  // A drum with four sides is a needle once it has been turned by an eighth.
  const four = (
    top: number,
    bottom: number,
    high: number,
    y: number,
    material: 'matte' | 'gold',
    colour: string,
  ) =>
    part.add(material, b.gemCan(top * Math.SQRT2, bottom * Math.SQRT2, high, 4), {
      at: [0, y, 0],
      turn: [0, Math.PI / 4, 0],
      colour,
    });
  four(NARROW, WIDE, HIGH, FOOT + HIGH / 2, 'matte', STONE);
  four(0, NARROW + 0.02, 0.72, FOOT + HIGH + 0.36, 'gold', PAINT.gold);
  four(NARROW + 0.035, NARROW + 0.035, 0.09, FOOT + HIGH, 'gold', PAINT.brass);
  four(WIDE + 0.045, WIDE + 0.06, 0.12, FOOT + 0.04, 'gold', PAINT.brass);
  if (!b.isNear) return;
  const half = (y: number) => WIDE + (NARROW - WIDE) * ((y - FOOT) / HIGH);
  for (const side of upTo(4)) {
    const angle = side * HALF;
    const turned = ([x, y, z]: Point): Point => [
      x * Math.cos(angle) + z * Math.sin(angle),
      y,
      z * Math.cos(angle) - x * Math.sin(angle),
    ];
    for (const row of upTo(9)) {
      const middle = FOOT + 0.55 + row * 0.58;
      const size = half(middle) / 0.4;
      const face = b.make((c) =>
        (SIGNS[(row * 5 + side * 2) % 6] as (typeof SIGNS)[number])(c, (x, y) => [
          x * size,
          y * size,
          0,
        ]),
      );
      part.join(face, { at: turned([0, middle, half(middle) + 0.004]), turn: [0, angle, 0] });
      const line: Flat = [half(middle + 0.29) * 0.82, middle + 0.29];
      if (row < 8)
        b.hose(
          'gold',
          [
            turned([-line[0], line[1], half(line[1]) + 0.003]),
            turned([line[0], line[1], half(line[1]) + 0.003]),
          ],
          0.012,
          PAINT.brass,
        );
    }
    for (const edge of [-1, 1])
      b.hose(
        'gold',
        [
          turned([edge * WIDE * 0.86, FOOT + 0.2, half(FOOT + 0.2) + 0.003]),
          turned([edge * NARROW * 0.86, FOOT + HIGH - 0.12, half(FOOT + HIGH - 0.12) + 0.003]),
        ],
        0.013,
        PAINT.brass,
      );
    // A winged beetle on each side of the base.
    const beetle = b.make((c) => {
      c.ball('gloss', [0, 0, 0], [0.1, 0.12, 0.05], '#1c8a8a');
      c.ball('gold', [0, 0.14, 0], [0.06, 0.06, 0.03], PAINT.gold);
      for (const wing of [-1, 1])
        for (const feather of upTo(3))
          c.ball(
            'gloss',
            [wing * (0.22 + feather * 0.02), 0.05 - feather * 0.06, -0.005],
            [0.17 - feather * 0.03, 0.03, 0.016],
            [BLUE, RED, PAINT.gold][feather] as string,
            [0, 0, wing * (0.25 - feather * 0.12)],
          );
    });
    part.join(beetle, { at: turned([0, 0.48, 0.755]), turn: [0, angle, 0], size: 0.95 });
  }
}, 0.35);
