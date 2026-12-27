import { HALF, circle, outline, upTo } from '../kit/brush.ts';
import type { Brush } from '../kit/brush.ts';
import { pad, still } from '../kit/comforts.ts';
import { PAINT } from '../kit/fairground.ts';

/** Three hungry frogs, one each for cans, paper and bottles. They face +Z. */
const FROGS = [
  ['#3f8fc8', '#2c6a99'],
  ['#4aa564', '#33804a'],
  ['#f0b52e', '#c98d1c'],
] as const;

/** An arrow that bends round a third of a circle, to make the sign for things that go round. */
const arrow = outline([
  ...upTo(7).map(
    (step) => [Math.sin(-0.8 + step * 0.22) * 0.3, Math.cos(-0.8 + step * 0.22) * 0.3] as const,
  ),
  [Math.sin(0.5) * 0.37, Math.cos(0.5) * 0.37],
  [Math.sin(1.0) * 0.25, Math.cos(1.0) * 0.25],
  [Math.sin(0.5) * 0.13, Math.cos(0.5) * 0.13],
  ...upTo(7).map(
    (step) => [Math.sin(0.52 - step * 0.22) * 0.2, Math.cos(0.52 - step * 0.22) * 0.2] as const,
  ),
]);

function frog(b: Brush, [skin, dark]: readonly [string, string], eats: number): void {
  b.turned(
    'gloss',
    [0, 0.12, 0],
    [
      [0.3, 0],
      [0.38, 0.06],
      [0.41, 0.4],
      [0.4, 0.84],
    ],
    skin,
  );
  // Its lower lip, the dark inside its mouth, and the top of its head.
  b.turned(
    'gloss',
    [0, 0.94, 0],
    [
      [0.38, 0],
      [0.43, 0.02],
      [0.43, 0.06],
      [0.36, 0.07],
    ],
    dark,
  );
  b.can('matte', [0, 1.06, 0], [0.34, 0.34, 0.2], '#4a1420');
  b.can('gloss', [0, 1.1, -0.2], [0.36, 0.4, 0.26], skin);
  b.dome('gloss', [0, 1.2, -0.02], [0.43, 0.24, 0.43], skin);
  b.can('gloss', [0, 1.2, -0.02], [0.43, 0.43, 0.04], dark);
  for (const side of [-1, 1]) {
    b.ball('gloss', [side * 0.21, 1.42, 0.1], 0.15, skin);
    b.ball('gloss', [side * 0.215, 1.44, 0.18], 0.1, '#fffbe8');
    b.ball('gloss', [side * 0.21, 1.44, 0.25], 0.05, '#17120f');
    b.bead('gloss', [side * 0.11, 1.27, 0.39], 0.018, dark);
    // Folded legs, with three toes on each foot.
    b.ball('gloss', [side * 0.38, 0.3, 0.06], [0.14, 0.2, 0.22], skin, [0.3, 0, 0]);
    for (const toe of [-1, 0, 1])
      b.ball(
        'gloss',
        [side * 0.3 + toe * 0.07, 0.15, 0.42 - Math.abs(toe) * 0.02],
        [0.05, 0.035, 0.09],
        dark,
      );
  }
  if (!b.isNear) return;
  b.ball('gloss', [0, 0.975, 0.22], [0.2, 0.035, 0.24], '#f0708a');
  // On its tummy, a picture of what it eats. The same thing is half-way down its throat.
  b.can('gloss', [0, 0.58, 0.375], [0.21, 0.21, 0.09], '#fff6e2', [HALF, 0, 0]);
  const meal = (at: readonly [number, number, number], lean: number, size: number) =>
    b.part.join(
      b.make((food) => {
        if (eats === 0) {
          food.can('metal', [0, 0, 0], [0.07, 0.07, 0.2], '#d9453b', undefined, 14);
          for (const end of [-1, 1])
            food.can('metal', [0, end * 0.105, 0], [0.058, 0.066, 0.02], '#cfd6da', undefined, 14);
        } else if (eats === 1) {
          for (const sheet of upTo(3))
            food.box(
              'matte',
              [sheet * 0.012, sheet * 0.012, sheet * 0.02],
              [0.17, 0.22, 0.012],
              sheet === 2 ? '#ffffff' : '#dfe6ea',
            );
          for (const line of upTo(4))
            food.box('matte', [0.02, 0.09 - line * 0.045, 0.049], [0.11, 0.014, 0.004], '#6f7f8a');
        } else {
          food.can('gloss', [0, -0.03, 0], [0.055, 0.06, 0.16], '#3f8f5a', undefined, 14);
          food.can('gloss', [0, 0.08, 0], [0.024, 0.05, 0.07], '#3f8f5a', undefined, 12);
          food.can('gold', [0, 0.13, 0], [0.028, 0.028, 0.03], PAINT.gold, undefined, 12);
        }
      }),
      { at, turn: [0, 0, lean], size: [size, size, size * (size < 1.1 ? 0.6 : 1)] },
    );
  meal([0, 0.58, 0.425], 0, 1);
  meal([0.04, 1.08, 0.3], 1.1, 1.2);
}

export default still((b) => {
  pad(b, [2.8, 1.9]);
  FROGS.forEach((colours, index) => {
    b.put(
      b.make((one) => frog(one, colours, index)),
      [(index - 1) * 0.88, 0, 0.12],
    );
  });
  // A board behind them, with reeds and the sign.
  for (const x of [-1.2, 1.2]) b.can('wood', [x, 1.0, -0.62], [0.05, 0.06, 1.9], '#8a5a30');
  b.box('wood', [0, 1.72, -0.62], [2.5, 0.6, 0.08], '#b57a45', undefined, 0.08);
  b.can('gloss', [0, 1.86, -0.6], [0.42, 0.42, 0.14], '#3c9a5f', [HALF, 0, 0]);
  if (!b.isNear) return;
  for (const index of upTo(3))
    b.part.add('gloss', b.flat(arrow), {
      at: [0, 1.86, -0.52],
      turn: [0, 0, (index * Math.PI * 2) / 3],
      colour: '#ffffff',
    });
  for (const [index, [x, , z]] of circle(5, 0.12).entries()) {
    for (const side of [-1, 1]) {
      const [px, pz] = [side * 1.22 + x, -0.5 + z];
      b.twig(
        'leaf',
        [
          [px, 0.12, pz],
          [px + x * 0.4, 0.6, pz],
          [px + x * 1.2, 0.95 + index * 0.06, pz + z],
        ],
        0.016,
        '#5b9a45',
      );
      if (index % 2)
        b.can(
          'matte',
          [px + x * 1.2, 1.0 + index * 0.06, pz + z],
          [0.035, 0.035, 0.18],
          '#6b3f22',
          undefined,
          8,
        );
    }
  }
});
