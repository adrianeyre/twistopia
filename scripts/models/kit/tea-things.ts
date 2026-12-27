import { TorusGeometry } from 'three';
import type { Flat } from './coaster.ts';
import { lathe, tube } from './fairground.ts';
import { Part, pick } from './part.ts';
import type { Detail, Placing } from './part.ts';
import { blob } from './round.ts';
import { wall } from './spinners-coaster.ts';

/** Things from a tea table, about 1 m across, to be used at any size. They stand on y = 0. */

export interface China {
  readonly main: string;
  readonly band: string;
  readonly spots: string;
  readonly gold: string;
}

export function teacup(
  part: Part,
  { main, band, spots, gold }: China,
  placing: Placing,
  detail: Detail,
  hasSaucer = true,
): void {
  const own = new Part();
  const sides = pick(detail, 32, 16, 7);
  const up = pick(detail, 12, 8, 3);
  const outside: Flat[] = [
    [0.2, 0.06],
    [0.24, 0.1],
    [0.42, 0.24],
    [0.49, 0.44],
    [0.52, 0.62],
  ];
  wall(own, outside, [sides, up], (_, high) =>
    high > 0.86 || (high > 0.5 && high < 0.6) ? band : main,
  );
  own.add(
    'gloss',
    lathe(
      [
        [0.5, 0.62],
        [0.46, 0.44],
        [0.38, 0.25],
        [0, 0.12],
      ],
      sides,
    ),
    { colour: main },
  );
  own.add(
    'gloss',
    lathe(
      [
        [0.45, 0.42],
        [0, 0.42],
      ],
      sides,
    ),
    { colour: '#a9683a' },
  );
  if (detail < 2)
    own.add('gold', new TorusGeometry(0.51, 0.018, 5, sides), {
      at: [0, 0.62, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: gold,
    });
  own.add(
    'gloss',
    tube(
      [
        [0.48, 0.52, 0],
        [0.68, 0.54, 0],
        [0.72, 0.38, 0],
        [0.58, 0.24, 0],
        [0.4, 0.22, 0],
      ],
      0.04,
      detail,
    ),
    { colour: main },
  );
  for (let index = 0; index < pick(detail, 10, 6, 0); index++) {
    const angle = (index / pick(detail, 10, 6, 1)) * Math.PI * 2;
    own.add('gloss', blob(detail, 8), {
      at: [Math.sin(angle) * 0.455, 0.33, Math.cos(angle) * 0.455],
      size: 0.045,
      colour: spots,
    });
  }
  if (hasSaucer) saucer(own, { main, band, spots, gold }, {}, detail);
  part.join(own, placing);
}

export function saucer(
  part: Part,
  { main, band, gold }: China,
  placing: Placing,
  detail: Detail,
): void {
  const own = new Part();
  const sides = pick(detail, 36, 18, 7);
  const ring = (points: readonly Flat[], colour: string) =>
    own.add('gloss', lathe(points, sides), { colour });
  ring(
    [
      [0, 0],
      [0.4, 0],
      [0.76, 0.11],
      [0.78, 0.13],
      [0.6, 0.09],
    ],
    main,
  );
  ring(
    [
      [0.6, 0.09],
      [0.45, 0.055],
    ],
    band,
  );
  ring(
    [
      [0.45, 0.055],
      [0, 0.04],
    ],
    main,
  );
  if (detail < 2)
    own.add('gold', new TorusGeometry(0.775, 0.016, 5, sides), {
      at: [0, 0.125, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: gold,
    });
  part.join(own, placing);
}

/** A round teapot. Its spout points along +X. */
export function teapot(
  part: Part,
  { main, band, spots, gold }: China,
  placing: Placing,
  detail: Detail,
): void {
  const own = new Part();
  const sides = pick(detail, 36, 18, 7);
  wall(
    own,
    [
      [0.26, 0],
      [0.32, 0.06],
      [0.5, 0.26],
      [0.54, 0.46],
      [0.46, 0.66],
      [0.3, 0.8],
      [0.24, 0.82],
    ],
    [sides, pick(detail, 20, 12, 5)],
    (_, high) => (high > 0.44 && high < 0.62 ? band : main),
  );
  if (detail < 2)
    own.add('gold', new TorusGeometry(0.25, 0.025, 6, sides), {
      at: [0, 0.82, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: gold,
    });
  own.add(
    'gloss',
    lathe(
      [
        [0.25, 0.82],
        [0.2, 0.9],
        [0.06, 0.96],
        [0, 0.96],
      ],
      sides,
    ),
    { colour: band },
  );
  own.add('gold', blob(detail, 14), { at: [0, 1.0, 0], size: 0.07, colour: gold });
  own.add(
    'gloss',
    tube(
      [
        [0.42, 0.26, 0],
        [0.68, 0.34, 0],
        [0.78, 0.6, 0],
        [0.94, 0.78, 0],
      ],
      0.075,
      detail,
    ),
    { colour: main },
  );
  own.add(
    'gloss',
    tube(
      [
        [-0.4, 0.66, 0],
        [-0.68, 0.74, 0],
        [-0.8, 0.5, 0],
        [-0.66, 0.26, 0],
        [-0.44, 0.24, 0],
      ],
      0.05,
      detail,
    ),
    { colour: main },
  );
  for (let index = 0; index < pick(detail, 12, 8, 0); index++) {
    const angle = (index / pick(detail, 12, 8, 1)) * Math.PI * 2;
    own.add('gloss', blob(detail, 9), {
      at: [Math.sin(angle) * 0.535, 0.46, Math.cos(angle) * 0.535],
      size: [0.055, 0.055, 0.055],
      colour: spots,
    });
  }
  part.join(own, placing);
}

/** A spoon that stands on the end of its handle. It is 1 m long. */
export function spoon(
  part: Part,
  colours: readonly [metal: string, jewel: string],
  placing: Placing,
  detail: Detail,
  thick = 1,
): void {
  const own = new Part();
  const [metal, jewel] = colours;
  own.add(
    'metal',
    tube(
      [
        [0, 0, 0],
        [0, 0.4, 0],
        [0, 0.8, 0],
      ],
      0.018 * thick,
      detail,
    ),
    { colour: metal },
  );
  own.add('metal', blob(detail, 20), {
    at: [0, 0.88, 0.01],
    size: [0.085 * thick ** 0.5, 0.125, 0.03],
    colour: metal,
  });
  own.add('metal', blob(detail, 14), {
    at: [0, 0.03, 0],
    size: [0.04 * thick, 0.06, 0.022 * thick],
    colour: metal,
  });
  own.add('gloss', blob(detail, 10), {
    at: [0, 0.03, 0.022 * thick],
    size: [0.02 * thick, 0.03, 0.01 * thick],
    colour: jewel,
  });
  part.join(own, placing);
}

/** A small iced cake in a paper case, with a cherry on it. */
export function cake(
  part: Part,
  [paper, icing]: readonly [string, string],
  placing: Placing,
  detail: Detail,
): void {
  const own = new Part();
  const sides = pick(detail, 28, 14, 8);
  wall(
    own,
    [
      [0.3, 0],
      [0.42, 0.36],
    ],
    [sides, 1],
    (round) => (Math.floor(round * sides) % 2 ? paper : '#fff7ea'),
  );
  for (const [y, size] of [
    [0.4, 0.45],
    [0.56, 0.34],
    [0.7, 0.21],
  ] as const) {
    own.add('gloss', blob(detail, 18), {
      at: [0, y, 0],
      size: [size, 0.14, size],
      colour: icing,
    });
  }
  own.add('gloss', blob(detail, 12), { at: [0, 0.86, 0], size: 0.1, colour: '#d8263c' });
  part.join(own, placing);
}
