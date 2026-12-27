import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { soft } from '../kit/buildings.ts';
import { PAINT, bar, lathe, planks, railings, rounded } from '../kit/fairground.ts';
import {
  LYING,
  TURN,
  around,
  bulbLine,
  bulbRing,
  chair,
  plot,
  put,
  round,
  shadedApart,
  stairs,
  star,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { bushes, globes, nameBoard, turned } from '../kit/thrills.ts';

/** The middle of all three rings, and the deck, as in the Ride's definition. */
const [HIGH, BACK] = [4.25, -1.6];
const DECK = 2.85;
const BRASS = '#d3a044';
const DEEP = '#1f2f63';
const NIGHT = '#141d42';
const MARBLE = '#e9e4d8';

/** One ring of the machine. It stands upright and faces +Z, with stars and marks on both faces. */
function hoop(
  part: Part,
  radius: number,
  wide: number,
  enamel: string,
  stars: number,
  detail: Detail,
): void {
  const own = new Part();
  const sides = pick(detail, 88, 44, 18);
  const [inner, outer] = [radius - wide, radius + wide];
  own.add(
    'gold',
    lathe(
      [
        [inner, -0.13],
        [outer - 0.03, -0.13],
        [outer, -0.1],
        [outer, 0.1],
        [outer - 0.03, 0.13],
        [inner, 0.13],
        [inner, -0.13],
      ],
      sides,
    ),
    { colour: BRASS },
  );
  for (const face of [-1, 1]) {
    const band: [number, number][] = [
      [radius - wide * 0.62, face * 0.135],
      [radius + wide * 0.62, face * 0.135],
    ];
    own.add('gloss', lathe(face > 0 ? band.reverse() : band, sides), { colour: enamel });
  }
  part.join(own, { turn: LYING });
  if (detail === 2) return;
  around(stars, (angle, index) => {
    for (const face of [0, Math.PI]) {
      part.add(
        'gold',
        index % 2 ? star(4, wide * 0.4, wide * 0.15, 0.02) : star(8, wide * 0.5, wide * 0.26, 0.02),
        {
          at: [Math.sin(angle) * radius, Math.cos(angle) * radius, face ? -0.135 : 0.135],
          turn: [0, face, 0],
          colour: PAINT.gold,
        },
      );
    }
  });
  // Marks round the edge, as on an instrument for measuring the stars.
  around(pick(detail, stars * 5, 0, 0), (angle, index) => {
    const long = index % 5 ? 0.05 : 0.12;
    part.add('metal', soft([0.02, 0.02, long * 2], 0.004, 2), {
      at: [Math.sin(angle) * (outer + 0.004), Math.cos(angle) * (outer + 0.004), 0],
      turn: [0, 0, -angle],
      colour: '#6f4d1c',
    });
  });
}

/** The pin that one ring turns on, along +X from the origin. */
function pin(detail: Detail): Part {
  const part = new Part();
  part.add('metal', new CylinderGeometry(0.1, 0.1, 0.62, pick(detail, 16, 10, 6)), {
    at: [0.24, 0, 0],
    turn: [0, 0, Math.PI / 2],
    colour: PAINT.steel,
  });
  part.add('gold', new SphereGeometry(0.2, pick(detail, 18, 10, 6), pick(detail, 12, 7, 4)), {
    at: [0.06, 0, 0],
    size: [0.7, 1, 1],
    colour: PAINT.gold,
  });
  return part;
}

function planet(
  part: Part,
  at: Point,
  size: number,
  colour: string,
  band: string,
  detail: Detail,
): void {
  const own = new Part();
  own.add('gloss', new SphereGeometry(1, pick(detail, 28, 16, 9), pick(detail, 20, 12, 7)), {
    colour: (_, y) => (Math.abs(((y + 1) * 3.1) % 1) < 0.35 ? band : colour),
  });
  own.add(
    'gold',
    lathe(
      [
        [1.3, -0.03],
        [1.72, -0.03],
        [1.75, 0],
        [1.72, 0.03],
        [1.3, 0.03],
        [1.3, -0.03],
      ],
      pick(detail, 44, 22, 12),
    ),
    { colour: PAINT.gold },
  );
  part.join(own, { at, turn: [0.3, 0, at[0] > 0 ? 0.35 : -0.35], size });
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 5, depth: 6, doors: [-3, 3], paving: '#5b6078', edge: '#d9d2bf', paths: 0.5 },
    detail,
  );
  // A marble dais with a compass rose on it.
  const dais = new Part();
  turned(
    dais,
    'matte',
    [
      [5.0, 0.05],
      [5.0, 0.12],
      [4.9, 0.17],
      [0, 0.17],
    ],
    MARBLE,
    detail,
    { sides: 64, hoops: [[4.98, 0.13]] },
  );
  dais.add('gloss', new CylinderGeometry(4.3, 4.3, 0.02, pick(detail, 64, 32, 16)), {
    at: [0, 0.18, 0],
    colour: DEEP,
  });
  for (const [points, outer, inner, colour, y, spin] of [
    [4, 3.9, 0.85, '#6f86c9', 0.19, TURN / 8],
    [4, 4.15, 0.9, BRASS, 0.205, 0],
    [8, 1.3, 0.75, MARBLE, 0.22, TURN / 16],
  ] as const) {
    dais.add('gold', star(points, outer, inner, 0.02), {
      at: [0, y, 0],
      turn: [-Math.PI / 2, 0, spin],
      colour,
    });
  }
  bulbRing(dais, 4.62, 0.18, 54, 0.05, detail);
  part.join(dais, { at: [0, 0, BACK] });
  // Two great pillars hold the outer ring, with a planet on each.
  for (const side of [-1, 1]) {
    const own = new Part();
    turned(
      own,
      'matte',
      [
        [0.85, 0.05],
        [0.85, 0.4],
        [0.7, 0.5],
        [0.62, 0.95],
        [0.5, 1.05],
        [0.42, 1.3],
        [0.34, HIGH - 0.75],
        [0.46, HIGH - 0.55],
        [0.46, HIGH + 0.5],
        [0.52, HIGH + 0.6],
        [0.3, HIGH + 0.75],
        [0, HIGH + 0.78],
      ],
      (_, y) => (y > 1.1 && y < HIGH - 0.7 ? DEEP : MARBLE),
      detail,
      {
        sides: 28,
        hoops: [
          [0.72, 0.5],
          [0.44, 1.3],
          [0.36, HIGH - 0.75],
          [0.48, HIGH + 0.52],
        ],
      },
    );
    own.add('gold', new CylinderGeometry(0.36, 0.36, 1.06, pick(detail, 24, 14, 8)), {
      at: [0, HIGH, 0],
      turn: [0, 0, Math.PI / 2],
      colour: PAINT.gold,
    });
    around(detail === 2 ? 0 : 3, (angle) => {
      for (const y of [1.9, 2.75])
        own.add('gold', star(5, 0.19, 0.08, 0.04), {
          at: round(angle, 0.41 - y * 0.012, y),
          turn: [0, angle, 0],
          colour: PAINT.gold,
        });
    });
    part.join(own, { at: [side * 4.72, 0, BACK] });
    planet(
      part,
      [side * 4.72, HIGH + 1.5, BACK],
      0.62,
      side < 0 ? '#d9713c' : '#3f9c98',
      side < 0 ? '#f0b26a' : '#8fd8cc',
      detail,
    );
  }

  // The deck in front, tall enough to reach the riders. The gangway slides away underneath it.
  planks(part, [0, DECK, 4.02], [7.8, 2.95], '#8a6a4a', detail);
  for (const z of [2.6, 5.44])
    part.add('gloss', rounded([7.9, 0.12, 0.1], 0.03, detail), {
      at: [0, DECK - 0.05, z],
      colour: BRASS,
    });
  for (const x of [-3.75, -1.95, 1.95, 3.75])
    for (const z of [2.75, 5.3]) {
      turnedPost(part, x, z, detail);
    }
  for (const x of [-3, 3])
    stairs(part, { x, front: 8.3, back: 5.45, top: DECK, width: 1.45 }, '#a8835a', detail);
  railings(
    part,
    [
      [
        [-2.2, DECK, 5.4],
        [2.2, DECK, 5.4],
      ],
      [
        [-3.82, DECK, 5.4],
        [-3.82, DECK, 2.65],
        [-1.75, DECK, 2.65],
      ],
      [
        [3.82, DECK, 5.4],
        [3.82, DECK, 2.65],
        [1.75, DECK, 2.65],
      ],
    ],
    detail,
  );
  // A painted night sky under the deck, with the phases of the moon.
  part.add('gloss', rounded([4.1, 2.2, 0.1], 0.04, detail), { at: [0, 1.25, 5.42], colour: NIGHT });
  if (detail < 2) {
    for (let phase = 0; phase < 5; phase++) {
      const x = (phase - 2) * 0.75;
      part.add('bulb', new CylinderGeometry(0.27, 0.27, 0.04, pick(detail, 28, 16, 8)), {
        at: [x, 1.35, 5.48],
        turn: LYING,
        colour: '#fff0c4',
      });
      if (phase !== 2)
        part.add('gloss', new CylinderGeometry(0.27, 0.27, 0.05, pick(detail, 28, 16, 8)), {
          at: [x + Math.sign(phase - 2) * (Math.abs(phase - 2) === 2 ? 0.13 : 0.28), 1.35, 5.49],
          turn: LYING,
          colour: NIGHT,
        });
    }
    for (let index = 0; index < 22; index++)
      part.add('gold', star(4, 0.05 + (index % 3) * 0.02, 0.02, 0.01), {
        at: [(((index * 0.618) % 1) - 0.5) * 3.8, 0.35 + ((index * 0.37) % 1) * 1.8, 5.48],
        colour: PAINT.gold,
      });
  }
  bulbLine(part, [-2, 2.42, 5.5], [2, 2.42, 5.5], 18, 0.04, detail);
  nameBoard(
    part,
    'GYRO',
    {
      at: [0, DECK + 1.75, 5.4],
      high: 0.5,
      board: NIGHT,
      trim: BRASS,
      colour: '#ffe4a0',
      material: 'bulb',
      posts: 1.35,
    },
    detail,
  );
  // A brass telescope, for looking at real planets.
  const scope = new Part();
  turned(
    scope,
    'gold',
    [
      [0.13, -0.9],
      [0.13, -0.2],
      [0.17, -0.18],
      [0.17, 0.55],
      [0.22, 0.57],
      [0.22, 1.1],
      [0.27, 1.12],
      [0.27, 1.2],
      [0, 1.2],
    ],
    BRASS,
    detail,
    { sides: 20 },
  );
  part.join(scope, { at: [-5.9, 1.55, 6.6], turn: [0.95, -0.7, 0] });
  around(3, (angle) => {
    const [x, , z] = round(angle, 0.55, 0);
    bar(part, 'wood', [-5.9 + x, 0.06, 6.6 + z], [-5.9, 1.45, 6.6], 0.045, '#7a5030', detail);
  });
  globes(
    part,
    [
      [6.3, 0.05, 7.6],
      [-6.5, 0.05, 4.4],
      [6.5, 0.05, 4.4],
      [6.4, 0.05, -7.8],
      [-6.4, 0.05, -7.8],
    ],
    2.3,
    '#3a4272',
    detail,
  );
  bushes(
    part,
    [
      [6.2, 6.3, 0.6],
      [5.5, 7.1, 0.45],
      [-6.3, -6.8, 0.6],
      [6.3, -6.8, 0.6],
      [0, -7.9, 0.55],
      [-1.6, -8.0, 0.45],
      [1.6, -8.0, 0.45],
      [-6.5, 2.4, 0.4],
      [6.5, 2.4, 0.4],
    ],
    detail,
    ['#3d7466', '#4b8a78', '#336457'],
    '#f3e6a8',
  );
  return part;
}

function turnedPost(part: Part, x: number, z: number, detail: Detail): void {
  const own = new Part();
  turned(
    own,
    'gloss',
    [
      [0.16, 0.05],
      [0.16, 0.25],
      [0.1, 0.35],
      [0.12, 1.2],
      [0.1, 2.3],
      [0.15, DECK - 0.1],
    ],
    MARBLE,
    detail,
    { sides: 16 },
  );
  part.join(own, { at: [x, 0, z] });
}

/** The bridge out to the seats. Its origin is its near end, and it reaches out along -Z. */
function gangway(detail: Detail): Part {
  const part = new Part();
  planks(part, [0, 0, -1.45], [3.2, 2.95], '#b48a5a', detail, 0.06);
  for (const x of [-1.62, 1.62])
    part.add('gloss', rounded([0.08, 0.12, 2.95], 0.03, detail), {
      at: [x, -0.05, -1.45],
      colour: BRASS,
    });
  part.add('gloss', rounded([3.3, 0.12, 0.1], 0.03, detail), {
    at: [0, -0.05, -2.9],
    colour: PAINT.yellow,
  });
  bulbLine(part, [-1.55, -0.06, -2.96], [1.55, -0.06, -2.96], 14, 0.035, detail);
  return part;
}

function outer(detail: Detail): Part {
  const part = new Part();
  hoop(part, 3.75, 0.19, DEEP, 24, detail);
  for (const side of [0, Math.PI])
    part.join(pin(detail), { at: [side ? -3.94 : 3.94, 0, 0], turn: [0, side, 0] });
  if (detail < 2)
    around(24, (angle) =>
      part.add('bulb', new SphereGeometry(0.055, 8, 6), {
        at: [Math.sin(angle + TURN / 48) * 3.75, Math.cos(angle + TURN / 48) * 3.75, 0.15],
        colour: PAINT.bulb,
      }),
    );
  return part;
}

function middle(detail: Detail): Part {
  const part = new Part();
  hoop(part, 3.25, 0.165, '#7c2f3c', 20, detail);
  for (const side of [1, -1])
    part.join(pin(detail), { at: [0, side * 3.4, 0], turn: [0, 0, (side * Math.PI) / 2] });
  return part;
}

/** The inner ring carries the riders, back to back, under a golden sun. */
function inner(detail: Detail): Part {
  const part = new Part();
  hoop(part, 2.75, 0.165, '#2f6a63', 16, detail);
  for (const side of [0, Math.PI])
    part.join(pin(detail), { at: [side ? -2.9 : 2.9, 0, 0], turn: [0, side, 0] });
  // A keel of brass that joins the seats to the ring.
  part.add('gloss', rounded([4.7, 0.16, 0.5], 0.05, detail), { at: [0, -1.33, 0], colour: BRASS });
  part.add('gloss', rounded([3.36, 0.12, 1.5], 0.05, detail), { at: [0, -1.27, 0], colour: DEEP });
  turned(
    part,
    'gold',
    [
      [0, -2.58],
      [0.25, -2.5],
      [0.3, -2.2],
      [0.85, -1.75],
      [1.15, -1.4],
      [1.15, -1.32],
    ],
    BRASS,
    detail,
    { sides: 36, hoops: [[0.87, -1.74]] },
  );
  for (const side of [-1, 1]) {
    part.add('gloss', rounded([0.14, 0.9, 1.3], 0.06, detail), {
      at: [side * 1.68, -0.95, 0],
      colour: DEEP,
    });
    if (detail < 2)
      part.add('gold', star(8, 0.3, 0.16, 0.05), {
        at: [side * 1.75, -0.95, 0],
        turn: [0, (side * Math.PI) / 2, 0],
        colour: PAINT.gold,
      });
    bar(part, 'gold', [side * 1.68, -0.55, 0], [side * 2.5, -0.95, 0], 0.05, PAINT.gold, detail);
  }
  for (let seat = 0; seat < 5; seat++)
    for (const face of [-1, 1]) {
      put(
        part,
        chair(
          {
            shell: seat % 2 ? '#7c2f3c' : DEEP,
            pad: '#efe4c4',
            trim: BRASS,
            bar: 'harness',
            high: 1.0,
          },
          detail,
        ),
        [(seat - 2) * 0.62, -1.1, face * 0.45],
        face > 0 ? Math.PI : 0,
      );
    }
  bulbLine(part, [-1.6, -1.3, 0.78], [1.6, -1.3, 0.78], 16, 0.04, detail);
  bulbLine(part, [-1.6, -1.3, -0.78], [1.6, -1.3, -0.78], 16, 0.04, detail);
  // The sun, with a face on both sides.
  const sun = new Part();
  sun.add('bulb', new SphereGeometry(0.36, pick(detail, 24, 14, 8), pick(detail, 16, 10, 6)), {
    colour: '#ffd873',
  });
  for (const [points, long, thick] of [
    [12, 0.72, 0.05],
    [12, 0.6, 0.03],
  ] as const)
    sun.add('gold', star(points, long, 0.36, thick), {
      at: [0, 0, -thick / 2],
      turn: [0, 0, thick === 0.05 ? 0 : TURN / 24],
      colour: thick === 0.05 ? PAINT.gold : '#f08a3a',
    });
  part.join(sun, { at: [0, 1.35, 0] });
  bar(part, 'gold', [0, 1.6, 0], [0, 2.65, 0], 0.05, PAINT.gold, detail);
  if (detail < 2)
    part.add('gold', new TorusGeometry(0.95, 0.03, 6, pick(detail, 40, 20, 10)), {
      at: [0, 1.35, 0],
      turn: [1.2, 0.2, 0],
      colour: BRASS,
    });
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  gangway: gangway(detail),
  outer: outer(detail),
  middle: middle(detail),
  inner: inner(detail),
})) satisfies ModelSource;
