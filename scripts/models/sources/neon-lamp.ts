import { HALF, circle, upTo } from '../kit/brush.ts';
import type { Point } from '../kit/brush.ts';
import { still } from '../kit/comforts.ts';

/** A dark post, with a ring of cyan light that hangs from it and a bolt of pink inside the ring. */
const [POST, EDGE, PINK, CYAN] = ['#1d2032', '#4a5072', '#ff3fa4', '#29e0ff'];

export default still((b) => {
  b.can('gloss', [0, 0.08, 0], [0.3, 0.36, 0.16], POST, undefined, 6);
  b.can('glow', [0, 0.18, 0], [0.24, 0.24, 0.04], PINK, undefined, 6);
  b.can('gloss', [0, 1.65, 0], [0.085, 0.13, 2.95], POST, undefined, 6);
  // Strips of light run up three of its sides.
  if (b.isNear)
    for (const [index, [x, , z]] of circle(3, 0.1).entries())
      b.box('glow', [x, 1.7, z], [0.028, 2.1, 0.028], index % 2 ? PINK : CYAN, [
        0,
        (index * Math.PI * 2) / 3,
        0,
      ]);
  for (const y of [0.55, 2.86]) b.can('metal', [0, y, 0], [0.14, 0.14, 0.09], EDGE, undefined, 6);
  const middle = 3.68;
  b.can('gloss', [0, 3.08, 0], [0.12, 0.1, 0.2], POST, undefined, 6);
  b.hoop('gloss', [0, middle, 0], [0.56, 0.085], POST);
  for (const side of [-1, 1]) b.hoop('glow', [0, middle, side * 0.065], [0.56, 0.045], CYAN);
  const bolt: readonly Point[] = [
    [0.12, 0.36, 0],
    [-0.14, 0.03, 0],
    [0.1, 0.03, 0],
    [-0.1, -0.34, 0],
  ];
  for (const index of upTo(3)) {
    const [from, to] = [bolt[index] as Point, bolt[index + 1] as Point];
    b.rod('glow', [from[0], middle + from[1], 0], [to[0], middle + to[1], 0], 0.05, PINK);
    if (b.isNear) b.ball('glow', [to[0], middle + to[1], 0], 0.05, PINK);
  }
  b.box('glow', [0, middle, 0], [0.1, 0.4, 0.05], PINK, [0, 0, -0.5]);
  if (!b.isNear) return;
  for (const angle of [HALF, 0, Math.PI])
    b.box(
      'metal',
      [Math.cos(angle) * 0.68, middle + Math.sin(angle) * 0.68, 0],
      [0.07, 0.07, 0.12],
      EDGE,
    );
}, 0.3);
