import { HALF, TAU, upTo } from '../kit/brush.ts';
import { roundCounter, shell, still } from '../kit/comforts.ts';
import { PAINT, bulb } from '../kit/fairground.ts';
import { character } from '../kit/figures.ts';
import { canopy } from '../kit/stands.ts';

/** A round desk with somebody helpful inside, under a large letter i. It serves towards +Z. */
const [BLUE, PALE, R] = ['#2f73c4', '#f6efe0', 1.12];

export default still((b) => {
  b.turned(
    'matte',
    [0, 0, 0],
    [
      [1.36, 0],
      [1.36, 0.1],
      [1.32, 0.14],
      [0, 0.14],
    ],
    PAINT.concrete,
  );
  const stripes = (x: number, _y: number, z: number) =>
    Math.floor(((Math.atan2(x, z) + Math.PI) / TAU) * 16) % 2 ? PALE : BLUE;
  shell(b, {
    material: 'gloss',
    colour: b.detail === 2 ? BLUE : PALE,
    radius: () => R,
    from: 0.14,
    to: 1.04,
    window: [0, 1.03, 1.04],
  });
  // Painted panels, so that the edges of the stripes are clean.
  if (b.isNear)
    for (const index of upTo(8)) {
      const start = (index / 8) * TAU;
      b.skin(
        'gloss',
        [4, 1],
        (u, v) => {
          const angle = start + (u * TAU) / 16;
          return [Math.sin(angle) * (R + 0.012), 0.2 + v * 0.76, Math.cos(angle) * (R + 0.012)];
        },
        stripes(Math.sin(start + 0.1), 0, Math.cos(start + 0.1)) === PALE ? BLUE : BLUE,
      );
    }
  b.turned(
    'gold',
    [0, 0.14, 0],
    [
      [R + 0.05, 0],
      [R + 0.05, 0.05],
      [R, 0.06],
    ],
    PAINT.gold,
  );
  roundCounter(b.part, b, { radius: R + 0.02, y: 1.1, half: 2.2, colour: PAINT.oak });
  for (const angle of [0.95, 2.35, -0.95, -2.35])
    b.can(
      'gloss',
      [Math.sin(angle) * (R - 0.02), 1.72, Math.cos(angle) * (R - 0.02)],
      [0.05, 0.05, 1.36],
      PALE,
    );
  canopy(
    b.part,
    { at: [0, 2.4, 0], radius: 1.42, rise: 0.5, colours: [BLUE, PALE], panels: 16, hem: 0.2 },
    b.detail,
  );
  if (b.isNear)
    for (const index of upTo(16)) {
      const angle = (index / 16) * TAU;
      bulb(b.part, [Math.sin(angle) * 1.43, 2.41, Math.cos(angle) * 1.43], 0.035, b.detail);
    }
  // The letter i: a tall body with feet, and a ball for its dot.
  b.can('gloss', [0, 2.98, 0], [0.34, 0.4, 0.12], PALE);
  b.can('gold', [0, 2.93, 0], [0.43, 0.43, 0.05], PAINT.gold);
  for (const [y, wide] of [
    [3.07, 0.44],
    [3.5, 0.36],
  ] as const)
    b.box('gloss', [y > 3.2 ? -0.06 : 0, y, 0], [wide, 0.1, 0.2], '#ffc233');
  b.box('gloss', [0, 3.29, 0], [0.2, 0.5, 0.2], '#ffc233');
  b.ball('gloss', [0, 3.78, 0], 0.15, '#ffc233');
  if (!b.isNear) return;
  const helper = b.make((person) =>
    character(
      person.part,
      {
        skin: '#c98f68',
        coat: '#c8302a',
        trim: '#f2c14a',
        legs: '#24303f',
        boots: '#1d1a18',
        hair: '#3a2417',
        hat: 'scarf',
        hatColour: '#2f73c4',
      },
      [
        [-0.34, 1.12, 0.42],
        [0.42, 1.55, 0.3],
      ],
      person.detail,
    ),
  );
  b.put(helper, [0, 0.14, 0.32]);
  // Leaflets in a rack, a brass bell, and a telephone.
  for (const [index, colour] of ['#e2483c', '#4aa564', '#f2b632', '#8a5cb8'].entries()) {
    const angle = 0.62 + index * 0.13;
    b.box(
      'matte',
      [Math.sin(angle) * 1.16, 1.23, Math.cos(angle) * 1.16],
      [0.12, 0.2, 0.05],
      colour,
      [-0.2, angle, 0],
    );
    b.box(
      'matte',
      [Math.sin(angle) * 1.19, 1.27, Math.cos(angle) * 1.19],
      [0.08, 0.05, 0.04],
      '#fff6e2',
      [-0.2, angle, 0],
    );
  }
  b.dome('gold', [-0.42, 1.11, 1.08], [0.09, 0.07, 0.09], PAINT.gold);
  b.bead('gold', [-0.42, 1.19, 1.08], 0.018, PAINT.brass);
  b.box('gloss', [-0.8, 1.15, 0.82], [0.22, 0.08, 0.2], '#26303a', [0, -0.8, 0]);
  b.can('gloss', [-0.8, 1.23, 0.82], [0.035, 0.035, 0.28], '#26303a', [HALF, 0, -0.8]);
  b.box('matte', [0.18, 1.115, 1.12], [0.42, 0.012, 0.28], '#d9edc6', [0, 0.1, 0]);
  for (const [x, z, colour] of [
    [0.08, 1.08, '#4a94b8'],
    [0.24, 1.17, '#d9453b'],
    [0.3, 1.05, '#4c8b45'],
  ] as const)
    b.ball('gloss', [x, 1.122, z], [0.045, 0.008, 0.03], colour);
});
