import { HALF, TAU, outline, upTo } from '../kit/brush.ts';
import { still } from '../kit/comforts.ts';
import { PAINT, sheet } from '../kit/fairground.ts';

/** A telephone as tall as a house, with a shelf of plugs round its foot. It faces +Z. */
const [CASE, GREEN, DARK] = ['#23292f', '#8fdc3f', '#10151a'];
const BOLT = outline([
  [0.1, 0.62],
  [-0.3, -0.06],
  [-0.04, -0.06],
  [-0.12, -0.62],
  [0.3, 0.12],
  [0.04, 0.12],
]);
/** What is plugged in, and where along the shelf. */
const PHONES = ['#e2483c', '#f4f1e8', '#4aa7c9', '#f2b632', '#8a5cb8'];

export default still((b) => {
  b.turned(
    'matte',
    [0, 0, 0],
    [
      [1.34, 0],
      [1.34, 0.09],
      [1.28, 0.13],
      [0, 0.13],
    ],
    '#b8bfb2',
  );
  b.turned(
    'gloss',
    [0, 0.13, 0],
    [
      [0.95, 0],
      [0.95, 0.08],
      [0.8, 0.14],
      [0.74, 0.62],
      [0.86, 0.76],
    ],
    '#4f7f2a',
  );
  // The shelf goes all the way round, at a height that suits people who stand.
  b.turned(
    'wood',
    [0, 0.86, 0],
    [
      [0.6, 0],
      [1.13, 0],
      [1.16, 0.03],
      [1.16, 0.06],
      [1.12, 0.09],
      [0, 0.09],
    ],
    PAINT.pine,
  );
  const phone = b.make((p) => {
    p.box('gloss', [0, 0, 0], [1.5, 2.5, 0.24], CASE, undefined, 0, 0.11);
    p.box('metal', [0, 0, 0], [1.54, 2.3, 0.12], '#aeb8bf');
    for (const face of [1, -1]) {
      p.box('glow', [0, 0, face * 0.115], [1.32, 2.26, 0.02], face > 0 ? '#163a2c' : '#1f3d63');
      if (!p.isNear) p.box('glow', [0, 0, face * 0.13], [0.6, 1.1, 0.02], GREEN);
      if (!p.isNear) continue;
      const turn = face > 0 ? 0 : Math.PI;
      p.box('gloss', [0, 1.16, face * 0.128], [0.4, 0.07, 0.02], DARK);
      // A battery that is nearly full.
      p.part.add('glow', p.flat(BOLT), {
        at: [0, 0.1, face * 0.19],
        turn: [0, turn, 0],
        size: 0.85,
        colour: '#ffffff',
      });
      for (const cell of upTo(4))
        p.box(
          'glow',
          [0, -0.42 + cell * 0.34, face * 0.13],
          [0.74, 0.28, 0.03],
          cell === 3 ? '#3f6b3a' : GREEN,
        );
      for (const side of [-1, 1])
        p.box('glow', [side * 0.45, 0.1, face * 0.13], [0.05, 1.5, 0.03], '#e9ffd2');
      for (const end of [-1, 1])
        p.box('glow', [0, 0.1 + end * 0.75, face * 0.13], [0.95, 0.05, 0.03], '#e9ffd2');
      p.box('glow', [0, 0.92, face * 0.13], [0.3, 0.08, 0.03], '#e9ffd2');
      for (const icon of upTo(4))
        p.box(
          'glow',
          [-0.42 + icon * 0.28, -0.92, face * 0.13],
          [0.2, 0.2, 0.03],
          ['#ff7a6b', '#ffd35c', '#6fb7ff', '#d58bff'][icon] as string,
        );
    }
    p.box('metal', [0.79, 0.5, 0], [0.05, 0.3, 0.1], '#7f8a92');
    p.box('metal', [-0.79, 0.62, 0], [0.05, 0.2, 0.1], '#7f8a92');
  });
  b.part.join(phone, { at: [0, 2.18, -0.12], turn: [-0.07, 0, 0] });
  if (!b.isNear) return;
  // Small phones lean on the shelf, each at the end of a bright wire.
  for (const [index, colour] of PHONES.entries()) {
    const angle = (index - 2) * 0.42;
    const at = (out: number, y: number) =>
      [Math.sin(angle) * out, y, Math.cos(angle) * out] as const;
    b.box('gloss', at(0.98, 1.05), [0.13, 0.23, 0.025], colour, [-0.3, angle, 0]);
    b.box('glow', at(0.997, 1.053), [0.11, 0.19, 0.012], index === 3 ? '#ff9d7a' : '#bfeaff', [
      -0.3,
      angle,
      0,
    ]);
    b.box('gloss', at(0.9, 0.99), [0.1, 0.08, 0.12], '#3a434a', [0, angle, 0]);
    b.twig(
      'gloss',
      [at(1.0, 0.97), at(1.1, 0.96), at(1.16, 0.8), at(1.02, 0.58), at(0.79, 0.52)],
      0.013,
      GREEN,
    );
    b.can('gloss', at(0.79, 0.52), [0.05, 0.05, 0.05], '#f4f1e8', [HALF, 0, -angle], 10);
  }
  // Bolts of lightning go round the base.
  for (const index of upTo(9)) {
    const angle = ((index + 0.5) / 9) * TAU;
    b.part.add('gloss', b.flat(BOLT), {
      at: [Math.sin(angle) * 0.835, 0.45, Math.cos(angle) * 0.835],
      turn: [0, angle, 0],
      size: 0.24,
      colour: '#ffd84a',
    });
  }
  b.part.add(
    'glow',
    sheet(48, 1, (u, v) => [Math.sin(u * TAU) * 1.165, 0.9 + v * 0.025, Math.cos(u * TAU) * 1.165]),
    { colour: GREEN },
  );
});
