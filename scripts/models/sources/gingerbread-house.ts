import { Brush, HALF, outline, upTo } from '../kit/brush.ts';
import type { Point } from '../kit/brush.ts';
import { still } from '../kit/comforts.ts';
import { Part, pick } from '../kit/part.ts';
import { SWEET, bear, cane, gingerbread, gumdrop, icing, lolly, rockStick } from '../kit/sweets.ts';

const WHITE = '#fffaf5';

/** A cottage of gingerbread. Its door faces +Z. */
const [CAKE, CRUST, ICING] = ['#b8733a', '#8f5226', '#fff8f2'];
const [HX, HZ, WALL, RIDGE] = [1.55, 1.35, 2.15, 4.1];

export default still((b) => {
  const { part, detail } = b;
  b.turned(
    'gloss',
    [0, 0, -0.1],
    [
      [2.88, 0],
      [2.85, 0.1],
      [2.65, 0.17],
      [0, 0.17],
    ],
    '#f9b9d6',
  );
  const front = outline([
    [-HX, 0],
    [HX, 0],
    [HX, WALL],
    [0, RIDGE],
    [-HX, WALL],
  ]);
  const base = 0.16;
  for (const side of [-1, 1]) {
    b.cut('matte', front, 0.16, [0, base, side * HZ - 0.08], CAKE);
    b.box('matte', [side * HX - side * 0.08, base + WALL / 2, 0], [0.16, WALL, HZ * 2], CAKE);
  }
  // A roof of chocolate, with rows of biscuits, and icing that has run over its edges.
  const slope = Math.atan2(RIDGE - WALL, HX);
  const long = Math.hypot(RIDGE - WALL, HX) + 0.42;
  for (const side of [-1, 1]) {
    const plane = new Part();
    const c = new Brush(detail, plane, b.least);
    c.box('matte', [long / 2, 0, 0], [long, 0.14, HZ * 2 + 0.6], '#6b3a1e');
    const [rows, each] = [pick(detail, 6, 6, 0), pick(detail, 8, 6, 0)];
    for (const row of upTo(rows))
      for (const index of upTo(each)) {
        const [w, d] = [long / rows, (HZ * 2 + 0.5) / each];
        const colours = [SWEET.pink, SWEET.lemon, SWEET.mint, WHITE];
        c.ball(
          'gloss',
          [(row + 0.5) * w, 0.08, -HZ - 0.25 + (index + 0.5) * d],
          [w * 0.46, 0.09, d * 0.46],
          colours[(row + index) % 4] as string,
        );
      }
    // The plane starts at the ridge and falls to one side.
    part.join(plane, { at: [0, base + RIDGE + 0.1, 0], turn: [0, side > 0 ? 0 : Math.PI, -slope] });
  }
  b.can('gloss', [0, base + RIDGE + 0.16, 0], [0.13, 0.13, HZ * 2 + 0.7], ICING, [HALF, 0, 0]);
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      const reach = Math.cos(slope) * long;
      const edge: [Point, Point] = [
        [0, base + RIDGE + 0.12, end * (HZ + 0.31)],
        [side * reach, base + RIDGE + 0.12 - Math.sin(slope) * long, end * (HZ + 0.31)],
      ];
      b.rod('gloss', edge[0], edge[1], 0.1, ICING);
      if (end > 0 && b.isNear)
        for (const index of upTo(7)) {
          const share = (index + 0.5) / 7;
          const at: Point = [
            edge[1][0] * share,
            edge[0][1] + (edge[1][1] - edge[0][1]) * share,
            HZ + 0.36,
          ];
          b.ball(
            'gloss',
            [at[0], at[1] - 0.16 - (index % 3) * 0.05, at[2] - 0.04],
            [0.075, 0.15 + (index % 3) * 0.05, 0.06],
            ICING,
          );
          b.ball(
            'gloss',
            [at[0], at[1] + 0.06, at[2] + 0.02],
            0.085,
            [SWEET.cherry, SWEET.lemon, SWEET.mint, SWEET.sky][index % 4] as string,
          );
        }
    }
  // The chimney, made of sticks of rock, with a puff of candy floss.
  b.box('matte', [0.85, base + 3.75, -0.5], [0.46, 1.5, 0.46], CRUST);
  b.box('gloss', [0.85, base + 4.5, -0.5], [0.58, 0.14, 0.58], ICING);
  for (const [x, y, size] of [
    [0.88, 4.78, 0.2],
    [0.98, 5.02, 0.26],
    [0.84, 5.22, 0.17],
  ] as const)
    b.ball('matte', [x, base + y, -0.5], [size * 1.15, size, size], '#ffc6e2');
  // Corners of rock.
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      rockStick(
        part,
        [
          [x * (HX + 0.02), base, z * (HZ + 0.02)],
          [x * (HX + 0.02), base + WALL + 0.02, z * (HZ + 0.02)],
        ],
        0.11,
        [SWEET.cherry, WHITE],
        detail,
      );
  // The door of chocolate, in an arch of icing, with a lit pane.
  b.box('matte', [0, base + 0.72, HZ + 0.1], [0.86, 1.44, 0.08], '#5a2f18');
  b.can('matte', [0, base + 1.44, HZ + 0.1], [0.43, 0.43, 0.08], '#5a2f18', [HALF, 0, 0]);
  if (b.isNear) {
    b.hoop('gloss', [0, base + 1.44, HZ + 0.13], [0.46, 0.06], ICING, undefined, Math.PI);
    for (const side of [-1, 1])
      b.can('gloss', [side * 0.46, base + 0.72, HZ + 0.13], [0.06, 0.06, 1.44], ICING);
    for (const x of [-0.19, 0.19])
      for (const y of [0.34, 0.9])
        b.box('gloss', [x, base + y, HZ + 0.15], [0.29, 0.44, 0.04], '#7a4526');
    b.can('glow', [0, base + 1.5, HZ + 0.145], [0.22, 0.22, 0.03], '#ffe28a', [HALF, 0, 0]);
    b.ball('gold', [0.3, base + 0.72, HZ + 0.19], 0.05, '#ffd23f');
    // Windows on the front and the sides.
    const pane = b.make((c) => {
      c.box('glow', [0, 0, 0], [0.5, 0.5, 0.04], '#ffe28a');
      for (const y of [-0.28, 0.28])
        c.can('gloss', [0, y, 0.03], [0.05, 0.05, 0.62], ICING, [0, 0, HALF]);
      for (const x of [-0.28, 0.28]) c.can('gloss', [x, 0, 0.03], [0.05, 0.05, 0.56], ICING);
      c.box('gloss', [0, 0, 0.03], [0.05, 0.5, 0.03], ICING);
      c.box('gloss', [0, 0, 0.03], [0.5, 0.05, 0.03], ICING);
      for (const x of [-0.18, 0, 0.18])
        c.ball(
          'gloss',
          [x, -0.38, 0.09],
          0.08,
          [SWEET.pink, SWEET.mint, SWEET.lemon][Math.round(x / 0.18) + 1] as string,
        );
    });
    for (const x of [-1.0, 1.0]) part.join(pane, { at: [x, base + 1.25, HZ + 0.1] });
    for (const side of [-1, 1])
      for (const z of [-0.6, 0.6])
        part.join(pane, { at: [side * (HX + 0.02), base + 1.25, z], turn: [0, side * HALF, 0] });
    // A heart in the gable, dots of icing, and a scalloped hem.
    for (const side of [-1, 1])
      b.ball('gloss', [side * 0.12, base + 2.92, HZ + 0.12], [0.17, 0.14, 0.07], SWEET.cherry, [
        0,
        0,
        side * 0.75,
      ]);
    b.part.add('gloss', b.gemCone(0.225, 0.34, 20), {
      at: [0, base + 2.72, HZ + 0.12],
      turn: [Math.PI, 0, 0],
      size: [1, 1, 0.3],
      colour: SWEET.cherry,
    });
    for (const index of upTo(9)) {
      const x = -1.2 + index * 0.3;
      const y = base + 2.2 + Math.max(0, 0.1 * (index % 2));
      if (Math.abs(x) < 1.28) b.ball('gloss', [x, y, HZ + 0.1], 0.05, ICING);
    }
    for (const side of [-1, 1])
      icing(part, [0, base + 0.2, side * (HZ + 0.1)], HX * 1.9, 0.14, ICING, detail);
  }
  // The garden: canes along the path, lollies for trees, drops for bushes and two who live here.
  for (const side of [-1, 1]) {
    cane(part, [side * 0.72, 0.15, 2.25], 1.15, [SWEET.cherry, WHITE], detail, side > 0 ? 1 : -1);
    lolly(
      part,
      [side * 2.2, 1.75, 1.05],
      0.5,
      side > 0 ? [SWEET.pink, WHITE] : [SWEET.sky, SWEET.lemon],
      detail,
      { turn: side * 0.3, stick: 1.65 },
    );
  }
  if (!b.isNear) return;
  for (const [x, z, size, colour] of [
    [-1.3, 1.95, 0.27, SWEET.mint],
    [-1.75, 1.75, 0.21, SWEET.lemon],
    [1.25, 1.95, 0.25, SWEET.pink],
    [1.7, 1.8, 0.21, SWEET.mint],
    [-2.25, -0.6, 0.3, SWEET.pink],
    [2.3, -0.7, 0.3, SWEET.lemon],
  ] as const)
    gumdrop(part, [x, 0.15, z], size, colour, detail);
  for (const [index, z] of [1.75, 2.1, 2.45].entries())
    b.can('gloss', [index % 2 ? 0.06 : -0.06, 0.18, z], [0.27, 0.29, 0.06], '#7a4526');
  const [man, small] = [new Part(), new Part()];
  gingerbread(man, WHITE, detail);
  part.join(man, { at: [-1.35, 0.17, 2.2], turn: [0, 0.2, 0], size: 0.72 });
  bear(small, SWEET.cherry, detail);
  part.join(small, { at: [1.35, 0.17, 2.3], turn: [0, -0.3, 0], size: 0.6 });
}, 0.35);
