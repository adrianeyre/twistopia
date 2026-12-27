import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { block, faceted } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import { PAINT, bar, lathe, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';
import { puffin } from '../kit/puffin.ts';

/** A lighthouse on its own island, in the middle of the spiral that the train flies down. */
const [WHITE, ORANGE, ROCK, SEA, BLUE] = ['#f5f3ea', '#ee6f2a', '#7e8790', '#3f9fc4', '#2f79ad'];
/** Height and radius of the tower. */
const radiusAt = (y: number): number => 1.75 - ((y - 1.4) / 8.6) * 0.65;

function build(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 48, 24, 12);
  // Shallow water with a ring of foam and stones round it.
  part.add('gloss', new CylinderGeometry(6.7, 6.7, 0.1, sides), { at: [0, 0.05, 0], colour: SEA });
  part.add('matte', new TorusGeometry(4.6, 0.12, 5, sides), {
    at: [0, 0.08, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: '#dff2f7',
  });
  const stones = pick(detail, 34, 22, 12);
  for (let index = 0; index < stones; index++) {
    const angle = (index / stones) * Math.PI * 2;
    part.add(
      'matte',
      faceted(
        clump(
          [0.5, 0.34 + (index % 3) * 0.1, 0.62],
          pick(detail, 9, 7, 5),
          pick(detail, 6, 5, 3),
          0.2,
        ),
      ),
      {
        at: [Math.cos(angle) * 6.45, 0.12, Math.sin(angle) * 6.45],
        turn: [0, -angle, 0],
        colour: index % 3 ? ROCK : '#969ea5',
        vary: 0.08,
      },
    );
  }
  // The island.
  for (const [x, y, z, w, h, d] of [
    [0, 0.2, 0, 4.2, 1.5, 3.6],
    [-1.9, 0.2, 1.4, 2.2, 1.0, 1.9],
    [2.3, 0.1, -1.2, 2.1, 1.1, 2.0],
    [1.4, 0.1, 2.3, 1.7, 0.8, 1.5],
  ] as const) {
    part.add(
      'matte',
      faceted(clump([w, h, d], pick(detail, 20, 12, 7), pick(detail, 12, 7, 4), 0.14)),
      {
        at: [x, y, z],
        colour: (_x, py, _z, normal) =>
          normal.y > 0.75 && py > 0.75 ? '#7fae58' : py < 0.35 ? '#5d666e' : ROCK,
      },
    );
  }
  // The tower, in bands of white and orange.
  const bands = 6;
  for (let band = 0; band < bands; band++) {
    const [low, high] = [1.4 + (band * 8.6) / bands, 1.4 + ((band + 1) * 8.6) / bands];
    part.add('gloss', new CylinderGeometry(radiusAt(high), radiusAt(low), high - low, sides, 2), {
      at: [0, (low + high) / 2, 0],
      colour: band % 2 ? ORANGE : WHITE,
    });
  }
  part.add(
    'matte',
    lathe(
      [
        [2.0, 0],
        [2.0, 0.3],
        [1.8, 0.45],
        [0, 0.45],
      ],
      sides,
    ),
    { at: [0, 1.1, 0], colour: '#c9ced2' },
  );
  for (let window = 0; window < 4; window++) {
    const [angle, y] = [window * 1.7 + 0.5, 3.4 + window * 1.6];
    const spot: Point = [Math.cos(angle) * radiusAt(y), y, Math.sin(angle) * radiusAt(y)];
    block(part, 'glow', [0.1, 0.6, 0.38], spot, '#ffd98a', detail, [0, -angle, 0]);
    if (detail < 2)
      block(part, 'wood', [0.12, 0.09, 0.52], [spot[0], y - 0.36, spot[2]], BLUE, detail, [
        0,
        -angle,
        0,
      ]);
  }
  block(
    part,
    'wood',
    [0.16, 1.3, 0.8],
    [Math.cos(1.2) * 1.72, 2.15, Math.sin(1.2) * 1.72],
    BLUE,
    detail,
    [0, -1.2, 0],
  );
  // The balcony, the lamp room and its roof.
  part.add(
    'gloss',
    lathe(
      [
        [1.1, 0],
        [1.75, 0.3],
        [1.75, 0.42],
        [0, 0.42],
      ],
      sides,
    ),
    { at: [0, 9.85, 0], colour: WHITE },
  );
  const posts = pick(detail, 20, 12, 0);
  for (let post = 0; post < posts; post++) {
    const angle = (post / posts) * Math.PI * 2;
    bar(
      part,
      'metal',
      [Math.cos(angle) * 1.66, 10.25, Math.sin(angle) * 1.66],
      [Math.cos(angle) * 1.66, 10.95, Math.sin(angle) * 1.66],
      0.025,
      PAINT.iron,
      detail,
    );
  }
  for (const y of [10.6, 10.95])
    part.add('metal', new TorusGeometry(1.66, 0.035, 6, sides), {
      at: [0, y, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: PAINT.iron,
    });
  part.add(
    'glow',
    lathe(
      [
        [0, 0],
        [0.4, 0],
        [0.55, 0.3],
        [0.6, 0.7],
        [0.55, 1.1],
        [0.4, 1.4],
        [0, 1.4],
      ],
      pick(detail, 28, 14, 8),
    ),
    { at: [0, 10.4, 0], colour: '#ffe9a8' },
  );
  const frames = pick(detail, 10, 10, 5);
  for (let frame = 0; frame < frames; frame++) {
    const angle = (frame / frames) * Math.PI * 2;
    bar(
      part,
      'metal',
      [Math.cos(angle), 10.25, Math.sin(angle)],
      [Math.cos(angle), 12.0, Math.sin(angle)],
      0.04,
      ORANGE,
      detail,
    );
  }
  if (detail < 2)
    part.add('glass', new CylinderGeometry(0.98, 0.98, 1.6, sides, 1, true), {
      at: [0, 11.1, 0],
      colour: '#cfeaf5',
    });
  part.add(
    'gloss',
    lathe(
      [
        [1.0, 0],
        [1.25, 0],
        [1.2, 0.12],
        [0.9, 0.75],
        [0.35, 1.2],
        [0.16, 1.3],
        [0.16, 1.5],
        [0, 1.6],
      ],
      sides,
    ),
    { at: [0, 12.0, 0], colour: ORANGE },
  );
  part.add('gold', new SphereGeometry(0.2, 16, 10), { at: [0, 13.7, 0], colour: PAINT.gold });
  bar(part, 'metal', [0, 13.7, 0], [0, 14.6, 0], 0.03, PAINT.iron, detail);
  // The keeper's cottage.
  const home = new Part();
  block(home, 'matte', [2.0, 1.3, 1.5], [0, 0.65, 0], WHITE, detail);
  home.add(
    'matte',
    cutout(
      polygon([
        [-0.75, 1.25],
        [0.75, 1.25],
        [0, 2.0],
      ]),
      2.0,
      detail,
    ),
    { at: [-1.0, 0, 0], turn: [0, Math.PI / 2, 0], colour: WHITE },
  );
  for (const side of [-1, 1])
    home.box('wood', [2.3, 0.1, 1.25], {
      at: [0, 1.68, side * 0.46],
      turn: [side * 0.78, 0, 0],
      colour: BLUE,
    });
  for (const x of [-0.6, 0.6])
    block(home, 'glow', [0.36, 0.42, 0.06], [x, 0.75, 0.75], '#ffd98a', detail);
  block(home, 'wood', [0.42, 0.85, 0.07], [0, 0.44, 0.75], ORANGE, detail);
  block(home, 'matte', [0.3, 0.7, 0.3], [0.7, 2.05, 0], '#b86a4a', detail);
  part.join(home, { at: [-2.5, 0.95, 1.7], turn: [0, -0.6, 0] });
  // Puffins on the rocks and the balcony, and a small boat.
  for (const [x, y, z, turn] of [
    [2.6, 1.15, -1.0, 0.6],
    [3.2, 0.98, -1.9, 1.4],
    [1.5, 0.85, 2.7, 2.8],
    [2.1, 0.8, 2.3, 2.2],
    [-3.6, 0.8, -0.3, -1.6],
    [0.2, 1.3, -3.1, 0.2],
    [1.6, 10.97, 0.45, -1.3],
    [-1.1, 10.97, -1.24, 0.8],
  ] as const)
    puffin(part, [x, y, z], turn, 1.25, detail);
  const boat = new Part();
  boat.add(
    'gloss',
    cutout(
      polygon([
        [-0.9, 0.42],
        [-0.7, 0],
        [0.7, 0],
        [1.05, 0.5],
        [0.4, 0.4],
      ]),
      0.7,
      detail,
    ),
    { at: [0, 0, -0.35], colour: ORANGE },
  );
  boat.add('wood', rounded([1.3, 0.06, 0.6], 0.02, detail), { at: [0, 0.4, 0], colour: '#c6a679' });
  bar(boat, 'wood', [0.1, 0.3, 0], [0.1, 2.0, 0], 0.04, '#9b7a4e', detail);
  boat.add(
    'cloth',
    cutout(
      polygon([
        [0, 0],
        [0.95, 0],
        [0, 1.3],
      ]),
      0.02,
      detail,
    ),
    { at: [0.15, 0.62, 0], colour: WHITE },
  );
  part.join(boat, { at: [4.2, 0.08, 3.5], turn: [0, 0.7, 0.03] });
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.5,
} satisfies ModelSource;
