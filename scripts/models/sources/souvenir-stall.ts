import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { cutout, polygon, tiles } from '../kit/buildings.ts';
import { PAINT, beam, bulb, lathe, rounded, sheet } from '../kit/fairground.ts';
import { souvenirBag, cuddlyDuck, toyMonkey } from '../kit/keepsakes.ts';
import { COUNTER } from '../kit/kiosk.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { spread } from '../kit/plants.ts';
import { lights } from '../kit/stands.ts';

/** A timber chalet with a steep tiled roof, crowded with things to take home. */

type Point = [number, number, number];
const [HALF, FRONT, BACK] = [1.2, 0.82, -1.18];
const [WALL, PEAK] = [2.3, 3.55];
const [GREEN, PLASTER, TIMBER] = ['#2f7d6b', '#f4e8cc', '#6b4326'];

function chalet(part: Part, detail: Detail): void {
  part.add('matte', rounded([2.84, 0.14, 2.7], 0.03, detail), {
    at: [0, 0.07, -0.05],
    colour: '#b9b2a4',
  });
  part.box('wood', [2.3, 0.04, 1.95], { at: [0, 0.16, -0.18], colour: PAINT.pine });
  part.box('matte', [HALF * 2, WALL - 0.14, 0.09], {
    at: [0, WALL / 2 + 0.07, BACK],
    colour: PLASTER,
  });
  part.box('gloss', [HALF * 2, COUNTER - 0.18, 0.09], {
    at: [0, COUNTER / 2 + 0.05, FRONT],
    colour: GREEN,
  });
  for (const side of [-1, 1]) {
    part.box('matte', [0.09, WALL - 0.14, FRONT - BACK], {
      at: [side * HALF, WALL / 2 + 0.07, (FRONT + BACK) / 2],
      colour: PLASTER,
    });
    // Timbers cross on each side wall.
    const x = side * (HALF + 0.05);
    const frame: [Point, Point][] = [
      [
        [x, 0.14, FRONT],
        [x, WALL, FRONT],
      ],
      [
        [x, 0.14, BACK],
        [x, WALL, BACK],
      ],
      [
        [x, COUNTER, BACK],
        [x, COUNTER, FRONT],
      ],
      [
        [x, WALL - 0.04, BACK],
        [x, WALL - 0.04, FRONT],
      ],
    ];
    if (detail < 2) {
      frame.push(
        [
          [x, 0.2, BACK],
          [x, COUNTER, -0.18],
        ],
        [
          [x, 0.2, FRONT],
          [x, COUNTER, -0.18],
        ],
      );
      frame.push([
        [x, COUNTER, -0.18],
        [x, WALL, -0.18],
      ]);
    }
    for (const [from, to] of frame) beam(part, from, to, 0.11, TIMBER);
  }
  // The gable, with a round window.
  for (const [z, face] of [
    [FRONT, 1],
    [BACK, -1],
  ] as const) {
    part.add(
      'matte',
      cutout(
        polygon([
          [-HALF, WALL - 0.02],
          [HALF, WALL - 0.02],
          [0, PEAK - 0.06],
        ]),
        0.08,
        detail,
      ),
      { at: [0, 0, z - 0.04], colour: PLASTER },
    );
    const y = WALL + 0.42;
    const out = z + face * 0.06;
    beam(part, [-HALF, WALL, out], [HALF, WALL, out], 0.12, TIMBER);
    beam(part, [0, WALL, out], [0, PEAK - 0.1, out], 0.09, TIMBER);
    if (detail === 2) continue;
    part.add(
      'wood',
      new TorusGeometry(0.21, 0.035, pick(detail, 8, 5, 0), pick(detail, 26, 14, 0)),
      {
        at: [0, y, out + face * 0.03],
        colour: PAINT.white,
      },
    );
    part.add('bulb', new CylinderGeometry(0.2, 0.2, 0.03, pick(detail, 26, 14, 0)), {
      at: [0, y, out + face * 0.045],
      turn: [Math.PI / 2, 0, 0],
      colour: '#ffdf9a',
    });
    for (const turn of [0, Math.PI / 2]) {
      part.box('gloss', [0.4, 0.025, 0.05], {
        at: [0, y, out + face * 0.05],
        turn: [0, 0, turn],
        colour: PAINT.white,
      });
    }
  }
}

function roof(part: Part, detail: Detail): void {
  const [over, front, back] = [0.24, FRONT + 0.42, BACK - 0.2];
  const slope = (PEAK - WALL) / HALF;
  const eave = WALL - over * slope;
  for (const side of [-1, 1]) {
    const x = side * (HALF + over);
    const eaves: [Point, Point] = [
      [x, eave, side > 0 ? front : back],
      [x, eave, side > 0 ? back : front],
    ];
    const ridge: [Point, Point] = [
      [0, PEAK, side > 0 ? front : back],
      [0, PEAK, side > 0 ? back : front],
    ];
    tiles(
      part,
      {
        eave: eaves,
        ridge,
        rows: 9,
        tile: 0.27,
        material: 'gloss',
        colour: '#b5432f',
        round: true,
      },
      detail,
    );
    // The underside, and carved boards along the front edge.
    part.add(
      'wood',
      sheet(
        1,
        1,
        (u, v) => [x * (1 - v), eave + (PEAK - eave) * v - 0.05, back + (front - back) * u],
        side > 0,
      ),
      { colour: TIMBER },
    );
    for (const z of [front, back]) {
      beam(part, [x, eave - 0.04, z], [0, PEAK - 0.02, z], 0.1, GREEN, 0.03);
    }
    if (detail === 2) continue;
    const drops = 9;
    for (let index = 0; index < drops; index++) {
      const share = (index + 0.5) / drops;
      part.add('gloss', new SphereGeometry(0.055, pick(detail, 10, 6, 0), pick(detail, 7, 4, 0)), {
        at: [x * (1 - share), eave + (PEAK - eave) * share - 0.13, front + 0.02],
        size: [1, 1.25, 0.4],
        colour: PAINT.white,
      });
    }
  }
  for (let index = 0; index < pick(detail, 9, 5, 1); index++) {
    const count = pick(detail, 9, 5, 1);
    const long = (front - back) / count;
    part.add(
      'gloss',
      new CylinderGeometry(
        0.075,
        0.085,
        long + 0.02,
        pick(detail, 12, 7, 5),
        1,
        false,
        -Math.PI / 2,
        Math.PI,
      ),
      {
        at: [0, PEAK - 0.01, back + (index + 0.5) * long],
        turn: [Math.PI / 2, 0, 0],
        size: [1, 1, 1],
        colour: '#8f3322',
      },
    );
  }
}

/** A snow globe with a tiny helter-skelter in it. Its middle is at the origin. */
function snowGlobe(part: Part, at: Point, size: number, detail: Detail): void {
  part.add(
    'wood',
    lathe(
      [
        [0, -0.95],
        [0.8, -0.95],
        [0.86, -0.8],
        [0.7, -0.66],
        [0.72, -0.5],
      ],
      pick(detail, 24, 12, 7),
    ),
    {
      at,
      size,
      colour: PAINT.darkOak,
    },
  );
  part.add('gold', new TorusGeometry(0.75, 0.06, pick(detail, 6, 4, 3), pick(detail, 24, 12, 7)), {
    at: [at[0], at[1] - 0.56 * size, at[2]],
    turn: [Math.PI / 2, 0, 0],
    size,
    colour: PAINT.gold,
  });
  // Snow below, sky above, and the hills between them painted on the inside.
  part.add('gloss', new SphereGeometry(0.88, pick(detail, 40, 16, 8), pick(detail, 26, 11, 6)), {
    at,
    size,
    colour: (x, y, z) => {
      const [angle, up] = [Math.atan2(x - at[0], z - at[2]), (y - at[1]) / size];
      if (up < -0.2 + 0.1 * Math.sin(angle * 3)) return '#fbfdff';
      if (up < 0.0 + 0.16 * Math.sin(angle * 5 + 1)) return '#3f9c7a';
      return '#6dbfe8';
    },
  });
  if (detail === 2) return;
  for (let flake = 0; flake < 22; flake++) {
    const [angle, up] = [flake * 2.4, spread(-0.1, 1.1)];
    part.add('gloss', new SphereGeometry(0.035, 6, 4), {
      at: [
        at[0] + Math.sin(angle) * Math.cos(up) * 0.88 * size,
        at[1] + Math.sin(up) * 0.88 * size,
        at[2] + Math.cos(angle) * Math.cos(up) * 0.88 * size,
      ],
      size,
      colour: '#ffffff',
    });
  }
}

function goods(part: Part, detail: Detail): void {
  part.add('wood', rounded([HALF * 2 + 0.24, 0.07, 0.56], 0.022, detail), {
    at: [0, COUNTER - 0.03, FRONT + 0.08],
    colour: PAINT.oak,
  });
  const top = COUNTER + 0.005;
  part.join(souvenirBag(detail === 0 ? 0 : 2), {
    at: [-0.78, top + 0.44, FRONT + 0.1],
    turn: [0, 0.25, 0],
    size: 1.5,
  });
  if (detail === 2) return;
  part.join(souvenirBag(1, '#c8302a'), {
    at: [-0.42, top + 0.33, FRONT + 0.14],
    turn: [0, -0.2, 0],
    size: 1.12,
  });
  snowGlobe(part, [0.0, top + 0.13, FRONT + 0.12], 0.135, detail);
  snowGlobe(part, [0.3, top + 0.1, FRONT + 0.16], 0.1, 1);
  // Mugs in a row, and postcards on a stand that turns.
  for (const [index, colour] of ['#c8302a', '#2f7fb8', '#f2b632'].entries()) {
    const [x, z] = [0.52 + index * 0.13, FRONT + 0.2];
    part.add('gloss', new CylinderGeometry(0.045, 0.042, 0.1, pick(detail, 16, 8, 0)), {
      at: [x, top + 0.05, z],
      colour,
    });
    part.add('gloss', new TorusGeometry(0.03, 0.008, 5, 10), {
      at: [x + 0.048, top + 0.05, z],
      colour,
    });
  }
  // Shelves at the back, with a toy of each kind.
  for (const y of [1.36, 1.86]) {
    part.add('wood', rounded([2.2, 0.04, 0.3], 0.012, detail), {
      at: [0, y, BACK + 0.2],
      colour: PAINT.oak,
    });
  }
  for (let index = 0; index < 5; index++) {
    const x = -0.84 + index * 0.42;
    part.join((index % 2 ? toyMonkey : cuddlyDuck)(detail === 0 ? 1 : 2), {
      at: [x, 1.36 + 0.2, BACK + 0.22],
      turn: [0, Math.PI, 0],
      size: index % 2 ? 1.25 : 1.4,
    });
    if (index % 2) snowGlobe(part, [x, 1.86 + 0.16, BACK + 0.2], 0.14, 2);
    else
      part.join(souvenirBag(1, ['#1f7f86', '#7d4fb8', '#e08a2c'][index / 2]), {
        at: [x, 1.86 + 0.38, BACK + 0.2],
        size: 1.22,
      });
  }
  // Window boxes full of flowers under the counter.
  part.add('wood', rounded([1.9, 0.16, 0.2], 0.02, detail), {
    at: [0, 0.7, FRONT + 0.15],
    colour: TIMBER,
  });
  for (let index = 0; index < pick(detail, 34, 14, 0); index++) {
    const x = spread(-0.9, 0.9);
    part.add('leaf', new SphereGeometry(0.06, 6, 4), {
      at: [x, 0.79, FRONT + 0.15 + spread(-0.06, 0.08)],
      size: [1.2, 0.8, 1],
      colour: '#4f8f3a',
      vary: 0.2,
    });
    part.add('leaf', new SphereGeometry(0.035, 7, 5), {
      at: [x + 0.03, 0.85 + spread(-0.01, 0.03), FRONT + 0.18 + spread(-0.06, 0.08)],
      colour: ['#e2483c', '#f7d34a', '#f4f0e6', '#e8568f'][index % 4] as string,
    });
  }
}

function stall(detail: Detail): Part {
  const part = new Part();
  chalet(part, detail);
  roof(part, detail);
  goods(part, detail);
  // The sign is a snow globe as big as a cartwheel, on the ridge.
  snowGlobe(part, [0, PEAK + 0.52, 0.2], 0.58, detail);
  if (detail < 2) {
    lights(
      part,
      [-HALF - 0.2, WALL - 0.24, FRONT + 0.42],
      [HALF + 0.2, WALL - 0.24, FRONT + 0.42],
      { sag: 0.12, count: 11 },
      detail,
    );
    for (const x of [-1.08, 1.08]) bulb(part, [x, 1.95, FRONT + 0.1], 0.06, detail);
  }
  return part;
}

export default {
  build: (detail) => ({ static: stall(detail) }),
  shading: 0.5,
} satisfies ModelSource;
