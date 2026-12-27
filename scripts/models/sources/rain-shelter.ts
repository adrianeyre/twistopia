import { HALF, upTo } from '../kit/brush.ts';
import { pad, still } from '../kit/comforts.ts';
import { PAINT } from '../kit/fairground.ts';

/** A seaside shelter in iron and glass, open at the front. People stand under it at z = 0.35. */
const [IRON, ROOF, RIB, PALE] = ['#2e5a70', '#5fa08c', '#4a8574', '#f3ead4'];
const EAVE = 2.35;
/** The roof swoops up from its edges to a small lantern. */
const lift = (share: number) => 0.62 * share ** 1.7;

export default still((b) => {
  pad(b, [2.9, 2.6]);
  for (const x of [-1.22, 1.22])
    for (const z of [-1.05, 0.98]) {
      b.turned(
        'metal',
        [x, 0.12, z],
        [
          [0.1, 0],
          [0.1, 0.12],
          [0.055, 0.2],
          [0.045, 1.95],
          [0.085, 2.02],
          [0.1, 2.14],
        ],
        IRON,
      );
      if (b.isNear)
        for (const way of [0, 1]) {
          // Curled brackets reach along both sides of the roof.
          const [dx, dz] = way ? [0, -Math.sign(z)] : [-Math.sign(x), 0];
          b.twig(
            'metal',
            upTo(6).map((step) => {
              const out = Math.sin((step / 5) * HALF) * 0.42;
              return [x + dx * out, 1.72 + (step / 5) ** 1.6 * 0.5, z + dz * out] as const;
            }),
            0.022,
            IRON,
          );
        }
    }
  const top =
    ([sx, sz]: readonly [number, number]) =>
    (u: number, v: number) => {
      const across = (u - 0.5) * 2 * (1 - v * 0.86);
      const out = 1 - v * 0.86;
      const [x, z] = sx === 0 ? [across * sz, sz * out] : [sx * out, -across * sx];
      return [x * 1.48, EAVE + lift(v), z * 1.34] as const;
    };
  for (const side of [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ] as const) {
    b.skin('gloss', [10, 12], top(side), ROOF);
    b.skin(
      'gloss',
      [4, 6],
      (u, v) => {
        const [x, y, z] = top(side)(u, v);
        return [x, y - 0.05, z];
      },
      PALE,
      true,
    );
    if (!b.isNear) continue;
    for (const rib of upTo(7)) {
      const at = top(side);
      b.twig(
        'gloss',
        [0, 0.33, 0.66, 1].map((v) => {
          const [x, y, z] = at(rib / 6, v);
          return [x, y + 0.012, z] as const;
        }),
        0.018,
        RIB,
      );
    }
    // A fretted board hangs all the way round.
    for (const index of upTo(12)) {
      const [x, , z] = top(side)((index + 0.5) / 12, 0);
      const turn = side[0] === 0 ? 0 : HALF;
      const wide = side[0] === 0 ? 0.24 : 0.215;
      b.box('gloss', [x, EAVE - 0.05, z], [wide, 0.13, 0.03], PALE, [0, turn, 0]);
      b.can(
        'gloss',
        [x, EAVE - 0.12, z],
        [wide * 0.42, wide * 0.42, 0.03],
        PALE,
        [HALF, 0, turn],
        12,
      );
    }
  }
  b.box('gloss', [0, EAVE + 0.74, 0], [0.4, 0.26, 0.36], PALE);
  b.box('glow', [0, EAVE + 0.75, 0], [0.3, 0.17, 0.4], '#ffdf9a');
  b.cone('gloss', [0, EAVE + 0.93, 0], [0.34, 0.2], ROOF, [0, Math.PI / 4, 0]);
  // Glass at the back and half-way along the sides, over a low panel.
  b.box('gloss', [0, 0.45, -1.05], [2.4, 0.62, 0.07], IRON);
  b.box('metal', [0, 2.08, -1.05], [2.4, 0.06, 0.07], IRON);
  for (const index of upTo(4)) {
    const x = -0.9 + index * 0.6;
    b.box('glass', [x, 1.42, -1.05], [0.54, 1.24, 0.03], '#9cc4cf');
    if (index > 0) b.rod('metal', [x - 0.3, 0.76, -1.05], [x - 0.3, 2.08, -1.05], 0.026, IRON);
    if (b.isNear) b.box('gloss', [x, 0.45, -1.005], [0.46, 0.44, 0.03], '#3f7690');
  }
  for (const side of [-1, 1]) {
    b.box('gloss', [side * 1.22, 0.45, -0.55], [0.07, 0.62, 0.95], IRON);
    b.box('glass', [side * 1.22, 1.42, -0.55], [0.03, 1.24, 0.92], '#9cc4cf');
    b.rod('metal', [side * 1.22, 0.14, -0.07], [side * 1.22, 2.08, -0.07], 0.03, IRON);
  }
  // A narrow bench, wellingtons that somebody forgot, and a stand full of umbrellas.
  for (const row of upTo(3))
    b.box('wood', [0, 0.55, -0.92 + row * 0.14], [2.1, 0.045, 0.12], '#b57a45', undefined, 0.1);
  if (!b.isNear) return;
  for (const x of [-0.9, 0, 0.9]) b.box('metal', [x, 0.33, -0.78], [0.05, 0.42, 0.34], IRON);
  b.can('metal', [1.02, 0.36, 0.55], [0.15, 0.13, 0.46], '#c9973a');
  (['#d23f3a', '#f2b632', '#3f8fc8'] as const).forEach((colour, index) => {
    const lean = (index - 1) * 0.13;
    const at = (y: number) => [1.02 + lean * (y - 0.3), y, 0.55 + (index % 2) * 0.05] as const;
    b.can('cloth', at(0.7), [0.02, 0.055, 0.5], colour, [0, 0, -lean]);
    b.rod('wood', at(0.9), at(1.1), 0.014, '#6b4527');
    b.hoop(
      'wood',
      [at(1.1)[0] + 0.045, 1.1, at(1.1)[2]],
      [0.045, 0.014],
      '#6b4527',
      undefined,
      Math.PI,
    );
  });
  for (const x of [-1.02, -0.88]) {
    b.can('gloss', [x, 0.28, 0.5], [0.06, 0.055, 0.28], PAINT.yellow);
    b.ball('gloss', [x, 0.17, 0.56], [0.06, 0.045, 0.1], PAINT.yellow);
  }
});
