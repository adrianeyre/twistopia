import { Color } from 'three';
import { HALF, circle, upTo } from '../kit/brush.ts';
import type { Brush, Point } from '../kit/brush.ts';
import { still } from '../kit/comforts.ts';
import { drift, snowPine, snowy } from '../kit/explore-snow.ts';
import { PAINT } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { ball, blend, sculpt } from '../kit/sculpt.ts';

/** Two parents and a child of snow, beside a fir tree with a star. */
const COAL = '#1d1e24';

interface Snowman {
  readonly scarf: readonly [string, string];
  readonly hat: 'top' | 'bobble' | 'muffs';
}

function snowman(b: Brush, { scarf, hat }: Snowman): Part {
  // One metre to the neck, about: three balls, pressed into each other.
  const c = b.fresh();
  const cell = pick(b.detail, 0.05, 0.09, 0.24);
  c.part.add(
    'matte',
    sculpt(
      blend(0.05, ball([0, 0.4, 0], 0.5), ball([0, 1.02, 0], 0.37), ball([0, 1.52, 0], 0.275)),
      [-0.6, -0.12, -0.6],
      [0.6, 1.9, 0.6],
      cell,
      () => '#ffffff',
    ),
    { colour: '#f7fbff' },
  );
  c.cone('matte', [0, 1.51, 0.42], [0.055, 0.36], '#ff8a2a', [HALF, 0, 0]);
  if (c.isNear) {
    for (const side of [-1, 1]) {
      c.ball('gloss', [side * 0.1, 1.6, 0.25], [0.036, 0.042, 0.03], COAL);
      c.ball('matte', [side * 0.17, 1.48, 0.215], [0.05, 0.035, 0.02], '#ffc2c8', [
        0,
        side * 0.6,
        0,
      ]);
      c.twig(
        'wood',
        [
          [side * 0.32, 1.08, 0.03],
          [side * 0.55, 1.2, 0.08],
          [side * 0.78, 1.42, 0.1],
        ],
        0.022,
        '#6b4a30',
      );
      for (const [x, y] of [
        [0.88, 1.44],
        [0.8, 1.55],
        [0.72, 1.5],
      ] as const)
        c.twig(
          'wood',
          [
            [side * 0.72, 1.35, 0.1],
            [side * x, y, 0.12],
          ],
          0.013,
          '#6b4a30',
        );
    }
    for (const step of upTo(5)) {
      const angle = (step - 2) * 0.33;
      c.ball(
        'gloss',
        [
          Math.sin(angle) * 0.15,
          1.46 - Math.cos(angle) * 0.075,
          0.262 - Math.abs(step - 2) * 0.012,
        ],
        0.02,
        COAL,
      );
    }
    for (const y of [0.86, 1.02, 1.17])
      c.ball('gloss', [0, y, 0.36 - Math.abs(y - 1.02) * 0.2], 0.036, COAL);
  }
  c.hoop('cloth', [0, 1.3, 0], [0.235, 0.07], scarf[0], [HALF, 0, 0]);
  if (c.isNear)
    for (const [x, long] of [
      [0.1, 0.52],
      [0.2, 0.4],
    ] as const)
      for (const band of upTo(5))
        c.box(
          'cloth',
          [x + band * 0.008, 1.24 - ((band + 0.5) * long) / 5, 0.33 + Math.sin(band * 0.5) * 0.045],
          [0.12, long / 5, 0.035],
          scarf[band % 2] as string,
          [-0.12, 0, 0.06],
        );
  if (hat === 'top') {
    c.can('cloth', [0, 1.76, 0], [0.36, 0.36, 0.035], '#23242c', [0, 0, 0.08]);
    c.can('cloth', [-0.02, 1.95, 0], [0.24, 0.22, 0.38], '#23242c', [0, 0, 0.08]);
    c.can('cloth', [-0.01, 1.81, 0], [0.228, 0.226, 0.075], scarf[0], [0, 0, 0.08]);
    if (c.isNear) c.ball('leaf', [0.12, 1.84, 0.19], [0.07, 0.03, 0.02], '#3f8a45', [0, 0.5, 0.5]);
  } else if (hat === 'bobble') {
    c.turned(
      'cloth',
      [0, 1.64, 0],
      [
        [0.285, 0],
        [0.29, 0.09],
        [0.26, 0.1],
        [0.23, 0.22],
        [0.12, 0.32],
        [0, 0.35],
      ],
      scarf[0],
    );
    c.turned(
      'cloth',
      [0, 1.63, 0],
      [
        [0.285, 0],
        [0.31, 0.03],
        [0.31, 0.08],
        [0.28, 0.1],
      ],
      scarf[1],
    );
    c.ball('cloth', [0, 2.03, 0], 0.095, scarf[1]);
  } else {
    c.hoop('metal', [0, 1.55, 0], [0.285, 0.022], '#d9dee2', undefined, Math.PI);
    for (const side of [-1, 1])
      c.ball('cloth', [side * 0.285, 1.54, 0], [0.07, 0.12, 0.12], scarf[0]);
    if (c.isNear)
      for (const [x, y, z] of [
        [-0.12, 1.79, 0.1],
        [0, 1.81, 0.11],
        [0.12, 1.79, 0.1],
      ] as const)
        c.ball('gloss', [x, y, z], 0.045, x ? '#ffd2e2' : '#d9303c');
  }
  return c.part;
}

export default still((b) => {
  const { part, detail } = b;
  part.add('matte', b.gemCan(2.85, 2.95, 0.07, pick(detail, 48, 26, 12)), {
    at: [0, 0.035, 0],
    colour: snowy,
  });
  for (const [at, size] of [
    [
      [-1.9, 0, -1.2],
      [1.0, 0.5, 0.9],
    ],
    [
      [2.05, 0, -0.4],
      [0.8, 0.4, 1.1],
    ],
    [
      [0.3, 0, -2.0],
      [1.4, 0.45, 0.75],
    ],
    [
      [-1.8, 0, 1.6],
      [0.9, 0.26, 0.8],
    ],
  ] as const)
    drift(part, [...at], [...size], detail);
  part.join(snowman(b, { scarf: ['#c22f3a', '#fff2dc'], hat: 'top' }), {
    at: [-0.85, 0.06, 0.05],
    turn: [0, 0.16, 0],
    size: 1.24,
  });
  part.join(snowman(b, { scarf: ['#2f8a5a', '#ffd23f'], hat: 'muffs' }), {
    at: [0.72, 0.06, 0.3],
    turn: [0, -0.18, 0],
    size: 1.04,
  });
  part.join(snowman(b, { scarf: ['#2f6fc0', '#ffffff'], hat: 'bobble' }), {
    at: [0.0, 0.06, 1.55],
    turn: [0, 0.05, 0],
    size: 0.64,
  });
  // The tree, with balls, lamps and a star.
  snowPine(part, [1.55, 0.05, -1.35], 4.5, detail);
  const star = b.fresh();
  for (const point of upTo(5))
    star.part.add('gold', b.gemCone(0.1, 0.34, 4), {
      at: [Math.sin(point * 1.2566) * 0.16, Math.cos(point * 1.2566) * 0.16, 0],
      turn: [0, 0, -point * 1.2566],
      size: [1, 1, 0.45],
      colour: PAINT.gold,
    });
  part.join(star.part, { at: [1.55, 4.78, -1.35] });
  if (!b.isNear) return;
  for (const index of upTo(pick(detail, 34, 18, 0))) {
    const share = index / pick(detail, 34, 18, 1);
    const angle = index * 1.13;
    const out = 1.22 * (1 - share) + 0.12;
    const at: Point = [
      1.55 + Math.sin(angle) * out,
      0.95 + share * 3.2,
      -1.35 + Math.cos(angle) * out,
    ];
    if (index % 2)
      b.ball('gold', at, 0.075, ['#e0333c', '#ffcf3f', '#3f8fe0'][index % 3] as string);
    else b.bead('glow', at, 0.045, '#ffe9a8');
  }
  // A sledge with parcels, a heap of snowballs, and a trail of small prints.
  const sledge = b.fresh();
  for (const side of [-0.24, 0.24])
    sledge.part.add(
      'metal',
      sweep({
        path: [
          [side, 0.32, 0.72],
          [side, 0.12, 0.7],
          [side, 0.05, 0.5],
          [side, 0.05, -0.5],
        ],
        rows: pick(detail, 16, 8, 0),
        sides: 6,
        radius: () => 0.02,
      }),
      { colour: '#b9c3cc' },
    );
  for (const x of upTo(4))
    sledge.box('wood', [-0.225 + x * 0.15, 0.25, -0.03], [0.13, 0.03, 1.05], '#c0392f');
  for (const z of [-0.35, 0.35])
    for (const side of [-0.24, 0.24])
      sledge.rod('wood', [side, 0.05, z], [side, 0.25, z], 0.022, '#8a5a34');
  for (const [x, y, z, size, colour, bow] of [
    [-0.02, 0.44, -0.24, 0.34, '#2f8a5a', '#ffd23f'],
    [0.08, 0.4, 0.2, 0.26, '#f3f3f3', '#d9303c'],
  ] as const) {
    sledge.box('gloss', [x, y, z], [size, size, size], colour);
    sledge.box('gloss', [x, y, z], [size * 1.02, size * 1.02, 0.05], bow);
    sledge.box('gloss', [x, y, z], [0.05, size * 1.02, size * 1.02], bow);
    for (const side of [-1, 1])
      sledge.ball('gloss', [x + side * 0.05, y + size * 0.55, z], [0.06, 0.035, 0.03], bow, [
        0,
        0,
        side * 0.5,
      ]);
  }
  part.join(sledge.part, { at: [-1.85, 0.08, 1.25], turn: [0, 0.5, 0], size: 1.05 });
  for (const [x, y, z] of [...circle(4, 0.14, 0.15), [0, 0.32, 0]] as const)
    b.ball('matte', [1.45 + x, y, 1.7 + z], 0.12, new Color('#f2f8ff').getStyle());
}, 0.3);
