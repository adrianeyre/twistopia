import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import type { Point } from '../kit/coaster.ts';
import { bar, lathe, sheet } from '../kit/fairground.ts';
import { albatross, buoy, foam, lifeRing } from '../kit/harbour.ts';
import { tufts } from '../kit/landscape.ts';
import { archShape, coneRoof, ground, litWindow } from '../kit/masonry.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { ball, blend, sculpt } from '../kit/sculpt.ts';
import { boardWall } from '../kit/timber.ts';
import { lumps, rope } from '../kit/wild.ts';

/** A lighthouse with stripes that wind round it like a barber's pole, on a rock in the sea. */
const [NAVY, WHITE, RED, BRASS] = ['#1f3b57', '#f7f5ec', '#c23b32', '#e0b04a'];
const [FOOT, HIGH] = [2.5, 14.2];
const radiusAt = (up: number): number => 2.35 - 0.95 * up + 0.35 * Math.max(0, 1 - up * 5) ** 2;

function lighthouse(detail: Detail): Part {
  const part = new Part();
  ground(part, [6.8, 6.8], ['#4f97b8', '#5fa8c4'], detail, 0.1);
  const round = pick(detail, 48, 26, 12);
  part.add('water', new CylinderGeometry(6.45, 6.45, 0.05, round), {
    at: [0, 0.12, 0],
    colour: '#5fb8d0',
  });
  const rocks = blend(
    0.5,
    ...(
      [
        [0, 0.2, 0, 3.4],
        [2.6, 0, 1.6, 2],
        [-2.7, 0, 1.4, 2.1],
        [0.6, 0, -2.9, 2],
        [-1.8, 0, -2.6, 1.8],
        [2.7, 0, -1.4, 1.7],
        [0, 0, 3.2, 1.7],
      ] as const
    ).map(([x, y, z, radius]) => ball([x, y, z], radius)),
  );
  part.add(
    'matte',
    sculpt(
      (x, y, z) =>
        Math.max(
          rocks(x, y, z) + lumps(x, y, z, 0.9) * 0.24 + lumps(z, x, y, 0.35) * 0.08,
          y - FOOT - 0.08 * lumps(x, y, z, 0.6),
        ),
      [-5.6, -0.4, -5.6],
      [5.6, 3, 5.6],
      pick(detail, 0.21, 0.36, 0.75),
      (x, y, z) =>
        y < 0.55
          ? '#5a5f5c'
          : y > FOOT - 0.22
            ? '#8fae6a'
            : lumps(x, y, z, 0.5) > 0.1
              ? '#a39c90'
              : '#8b857b',
    ),
  );
  // Four ribbons, two of each colour, climb the tower side by side.
  for (let ribbon = 0; ribbon < 4; ribbon++)
    part.add(
      'gloss',
      sheet(pick(detail, 9, 6, 3), pick(detail, 40, 30, 24), (u, v): Point => {
        const angle = -((ribbon + u) / 4) * Math.PI * 2 + v * Math.PI * 2.6;
        return [Math.cos(angle) * radiusAt(v), FOOT + v * HIGH, Math.sin(angle) * radiusAt(v)];
      }),
      { colour: ribbon % 2 ? NAVY : WHITE },
    );
  const top = FOOT + HIGH;
  part.add('matte', new CylinderGeometry(2.8, 2.95, 0.34, round), {
    at: [0, FOOT + 0.05, 0],
    colour: '#d9d2bd',
  });
  part.add(
    'gloss',
    lathe(
      [
        [1.38, 0],
        [1.6, 0.3],
        [2.25, 0.62],
        [2.3, 0.82],
        [0, 0.84],
      ],
      round,
    ),
    { at: [0, top - 0.5, 0], colour: RED },
  );
  const deck = top + 0.34;
  const posts = pick(detail, 18, 12, 8);
  for (let post = 0; post < posts; post++) {
    const angle = (post / posts) * Math.PI * 2;
    bar(
      part,
      'metal',
      [Math.cos(angle) * 2.18, deck, Math.sin(angle) * 2.18],
      [Math.cos(angle) * 2.18, deck + 0.95, Math.sin(angle) * 2.18],
      0.035,
      WHITE,
      detail,
    );
  }
  for (const y of [0.5, 0.95])
    part.add('metal', new TorusGeometry(2.18, 0.04, pick(detail, 7, 5, 3), round), {
      at: [0, deck + y, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: WHITE,
    });
  // The lamp room, with a lamp that can be seen for miles.
  part.add('gloss', new CylinderGeometry(1.2, 1.25, 0.6, round), {
    at: [0, deck + 0.3, 0],
    colour: WHITE,
  });
  for (let pane = 0; pane < 8; pane++) {
    const angle = (pane / 8) * Math.PI * 2;
    bar(
      part,
      'metal',
      [Math.cos(angle) * 1.14, deck + 0.6, Math.sin(angle) * 1.14],
      [Math.cos(angle) * 1.14, deck + 2.45, Math.sin(angle) * 1.14],
      0.045,
      NAVY,
      detail,
    );
  }
  part.add('glow', new SphereGeometry(0.72, pick(detail, 24, 14, 8), pick(detail, 18, 10, 6)), {
    at: [0, deck + 1.5, 0],
    size: [1, 1.25, 1],
    colour: '#fff0c0',
  });
  for (const y of [0.95, 1.5, 2.05])
    part.add(
      'gold',
      new TorusGeometry(y === 1.5 ? 0.78 : 0.62, 0.045, pick(detail, 7, 5, 3), round),
      { at: [0, deck + y, 0], turn: [Math.PI / 2, 0, 0], colour: BRASS },
    );
  part.add(
    'gloss',
    lathe(
      [
        [1.5, 0],
        [1.42, 0.12],
        [1.18, 0.62],
        [0.7, 1.05],
        [0.16, 1.25],
        [0, 1.26],
      ],
      round,
    ),
    { at: [0, deck + 2.42, 0], colour: RED },
  );
  part.add('gold', new SphereGeometry(0.24, 14, 10), { at: [0, deck + 3.8, 0], colour: BRASS });
  bar(part, 'gold', [0, deck + 3.8, 0], [0, deck + 4.7, 0], 0.045, BRASS, detail);
  for (const [angle, y, size] of [
    [1.2, 3.4, 1],
    [3.6, 6, 0.9],
    [5.6, 8.8, 0.85],
    [1.9, 11, 0.8],
  ] as const)
    litWindow(
      part,
      [0, FOOT + y, 0],
      angle,
      radiusAt(y / HIGH) - 0.03,
      [0.62 * size, 1.25 * size],
      { frame: WHITE, light: '#ffe07a', pointed: false },
      detail,
    );
  // The keeper's cottage leans against the tower.
  const house = new Part();
  for (const side of [-1, 1]) {
    house.join(
      boardWall(
        {
          from: -1.35,
          to: 1.35,
          low: () => 0,
          high: (x) => 1.75 + (1.35 - Math.abs(x)) * 0.8,
          colour: WHITE,
          wide: 0.27,
        },
        detail,
      ),
      { at: [0, 0, side * 1.5] },
    );
    house.join(
      boardWall(
        { from: -1.5, to: 1.5, low: () => 0, high: () => 1.75, colour: WHITE, wide: 0.27 },
        detail,
      ),
      { at: [side * 1.35, 0, 0], turn: [0, Math.PI / 2, 0] },
    );
    for (let row = 0; row < pick(detail, 5, 3, 1); row++) {
      const rows = pick(detail, 5, 3, 1);
      const share = (row + 0.5) / rows;
      house.box('wood', [2.05 / rows + 0.08, 0.08, 3.5], {
        at: [side * (1.65 - share * 1.62), (detail === 2 ? 1.7 : 1.6) + share * 1.28, 0],
        turn: [0, 0, side * (detail === 2 ? -0.665 : -0.615)],
        colour: RED,
        vary: 0.08,
      });
    }
  }
  house.add('wood', cutout(archShape(0.85, 1.5), 0.08, detail), { at: [0, 0, 1.54], colour: NAVY });
  house.add('gold', new SphereGeometry(0.05, 8, 6), { at: [0.26, 0.72, 1.66], colour: BRASS });
  house.add('glow', new CylinderGeometry(0.24, 0.24, 0.1, 18), {
    at: [0, 2.12, 1.55],
    turn: [Math.PI / 2, 0, 0],
    colour: '#ffe07a',
  });
  for (const side of [-1, 1])
    house.box('glow', [0.06, 0.62, 0.7], { at: [side * 1.41, 1.02, 0], colour: '#ffe07a' });
  house.box('matte', [0.5, 1.4, 0.5], { at: [0.75, 2.75, -0.7], colour: '#b0705a' });
  lifeRing(house, [0.92, 1.05, 1.62], 0.24, 0, detail);
  part.join(house, { at: [2.55, FOOT - 0.12, 1.7], turn: [0, 0.6, 0], size: 0.92 });
  coneRoof(part, [-2.5, FOOT + 1.4, -1.2], 0.85, 1.1, [RED, '#a8322b'], detail);
  part.add('gloss', new CylinderGeometry(0.6, 0.64, 1.5, pick(detail, 20, 12, 7)), {
    at: [-2.5, FOOT + 0.68, -1.2],
    colour: WHITE,
  });
  // Steps cut in the rock lead down to a rowing boat.
  for (let step = 0; step < 7; step++)
    part.box('matte', [1.1, 0.22, 0.5], {
      at: [-1.6 - step * 0.2, FOOT - 0.12 - step * 0.33, 2.9 + step * 0.36],
      turn: [0, -0.5, 0],
      colour: '#c9c0ac',
      vary: 0.06,
    });
  const boat = new Part();
  for (const side of [-1, 1])
    for (const face of [false, true])
      boat.add(
        'gloss',
        sheet(
          pick(detail, 12, 7, 4),
          pick(detail, 4, 3, 2),
          (u, v): Point => {
            const wide = 0.62 * Math.sin(Math.PI * (0.06 + u * 0.88)) ** 0.7;
            return [
              side * wide * Math.sin(v * 1.5) ** 0.8 * (face ? 0.93 : 1),
              0.02 +
                0.52 * (1 - Math.cos(v * 1.5)) +
                0.16 * (u - 0.5) ** 2 * 4 * v +
                (face ? 0.04 : 0),
              (u - 0.5) * 2.5,
            ];
          },
          face === side > 0,
        ),
        { colour: (_x, y) => (face ? '#a98055' : y > 0.42 ? WHITE : NAVY) },
      );
  for (const z of [-0.45, 0.4])
    boat.box('wood', [0.98, 0.06, 0.26], { at: [0, 0.36, z], colour: '#c09a66' });
  part.join(boat, { at: [-4.1, 0.1, 4.7], turn: [0, 0.9, 0.05] });
  if (detail < 2)
    rope(
      part,
      [
        [-3.4, 0.55, 5.1],
        [-3.2, 0.5, 5],
        [-2.9, 0.95, 4.9],
      ],
      0.03,
      detail,
    );
  // Birds on the wing, and one at rest on the railing.
  const mast = (at: Point, foot: Point) => bar(part, 'metal', foot, at, 0.045, '#9fb6c2', detail);
  mast([-3.9, 8.4, -2.4], [-3.4, 1.2, -2.6]);
  part.join(albatross(detail), { at: [-3.9, 8.6, -2.4], turn: [0.1, 0.8, 0.28], size: 1.15 });
  mast([4, 6.6, -3], [3.3, 0.9, -2.6]);
  part.join(albatross(detail === 0 ? 1 : 2), {
    at: [4, 6.8, -3],
    turn: [0.05, -0.5, -0.25],
    size: 0.95,
  });
  part.join(albatross(detail === 0 ? 1 : 2), {
    at: [0, deck + 4.75, 0],
    turn: [0.12, 2.4, 0.1],
    size: 1.05,
  });
  buoy(part, [5.2, 0.12, 3.9], 1, RED, 0.1, detail);
  buoy(part, [4.4, 0.12, -5], 0.85, '#4a9a5a', -0.12, detail);
  if (detail < 2)
    foam(
      part,
      Array.from({ length: 21 }, (_, index): Point => {
        const angle = (index / 20) * Math.PI * 2;
        const out = 4.65 + 0.28 * Math.sin(index * 2.2);
        return [Math.cos(angle) * out, 0.17, Math.sin(angle) * out];
      }),
      0.1,
      detail,
    );
  tufts(
    part,
    Array.from(
      { length: 14 },
      (_, index) =>
        [
          Math.cos(index * 2.4) * (2.9 + (index % 2) * 0.15),
          FOOT - 0.06,
          Math.sin(index * 2.4) * (2.9 + (index % 2) * 0.15),
        ] as const,
    ),
    detail,
  );
  // A flag for each letter of the name, from the gallery to the rocks.
  if (detail < 2) {
    const line = (share: number): Point => [
      1.7 + share * 1.9,
      deck + 0.5 - share * 11.3,
      -1.4 - share * 1.4,
    ];
    bar(part, 'matte', line(0), line(1), 0.02, '#5d4c38', 2);
    const colours = [RED, WHITE, '#ffd94a', NAVY, '#4a9a5a'];
    for (let index = 0; index < 9; index++) {
      const [x, y, z] = line((index + 0.6) / 9.6);
      part.add(
        'cloth',
        cutout(
          polygon([
            [0, 0],
            [0.62, -0.08],
            [0.62, -0.5],
            [0, -0.55],
          ]),
          0.01,
          detail,
        ),
        { at: [x, y, z], turn: [0, -0.5, 0], colour: colours[index % 5] as string },
      );
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: lighthouse(detail) }),
  shading: 0.45,
} satisfies ModelSource;
