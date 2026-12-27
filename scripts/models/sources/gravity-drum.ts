import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { soft } from '../kit/buildings.ts';
import { PAINT, bar, lathe, planks, railings, rounded, tube } from '../kit/fairground.ts';
import { letters } from '../kit/grounds.ts';
import {
  LYING,
  TURN,
  around,
  bulbRing,
  hoopAt,
  latheArc,
  plot,
  round,
  shadedApart,
  stairs,
  star,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { bushes, flowerBed, rays, turned } from '../kit/thrills.ts';

/** As in the Ride's definition: the hinge, the height of the drum on its arm, and the deck. */
const HINGE: Point = [0, 1.2, -4.7];
const REACH = 4.7;
const FLOOR = 1.65;
/** Radians each side of the front where the wall is left out, so that people can walk in. */
const DOOR = TURN / 20;
const RED = '#b3262b';
const CREAM = '#f7eed6';
const NAVY = '#26305c';
const SKIN = '#f3ead0';

/** A cymbal on a stand. */
function cymbal(part: Part, [x, , z]: Point, high: number, lean: number, detail: Detail): void {
  bar(part, 'metal', [x, 0.7, z], [x, high, z], 0.06, PAINT.steel, detail);
  around(3, (angle) => {
    const [dx, , dz] = round(angle, 0.7, 0);
    bar(part, 'metal', [x + dx, 0.06, z + dz], [x, 1.0, z], 0.045, PAINT.steel, detail);
  });
  const own = new Part();
  turned(
    own,
    'gold',
    [
      [1.25, -0.03],
      [1.25, 0.0],
      [0.9, 0.05],
      [0.4, 0.1],
      [0.3, 0.22],
      [0.12, 0.3],
      [0, 0.31],
    ],
    '#e0b04a',
    detail,
    { sides: 48 },
  );
  own.add(
    'gold',
    lathe(
      [
        [0, 0.2],
        [0.3, 0.12],
        [0.4, 0.06],
        [1.25, -0.03],
      ],
      pick(detail, 48, 24, 12),
    ),
    { colour: '#b98a30' },
  );
  if (detail < 2)
    for (const radius of [0.55, 0.75, 0.95])
      hoopAt(own, 'gold', radius, 0.008, 0.105 - radius * 0.052, '#a87c28', 1);
  own.add('gloss', new SphereGeometry(0.08, 10, 7), { at: [0, 0.38, 0], colour: RED });
  part.join(own, { at: [x, high, z], turn: [lean, 0, lean * (x > 0 ? 1.2 : -1.2)] });
}

/** A musical note, like a great lollipop. It faces +Z. */
function note(part: Part, at: Point, colour: string, isPair: boolean, detail: Detail): void {
  const own = new Part();
  for (const x of isPair ? [-0.42, 0.42] : [0]) {
    own.add('gloss', new SphereGeometry(0.3, pick(detail, 18, 10, 6), pick(detail, 12, 7, 4)), {
      at: [x, 0.95, 0],
      size: [1.15, 0.85, 0.6],
      turn: [0, 0, 0.35],
      colour,
    });
    bar(own, 'gloss', [x + 0.28, 0.98, 0], [x + 0.28, 2.35, 0], 0.05, colour, detail);
  }
  if (isPair)
    own.add('gloss', rounded([0.94, 0.24, 0.12], 0.04, detail), { at: [0.28, 2.3, 0], colour });
  else
    own.add(
      'gloss',
      tube(
        [
          [0.28, 2.35, 0],
          [0.42, 2.05, 0],
          [0.72, 1.85, 0],
          [0.62, 1.5, 0],
        ],
        0.07,
        detail,
      ),
      { colour },
    );
  bar(own, 'metal', [0, 0, 0], [0, 0.75, 0], 0.045, PAINT.steel, detail);
  part.join(own, { at });
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 6, depth: 6, doors: [-1.5, 1.5], paving: '#6d6480', edge: '#e6dcc4', paths: 0.5 },
    detail,
  );
  rays(part, { radius: 6.6, count: 24, colours: ['#87799c', '#5b5270'] }, detail);
  // The bandstand floor under the drum.
  turned(
    part,
    'wood',
    [
      [4.9, 0.05],
      [4.9, 0.28],
      [4.8, 0.34],
      [0, 0.34],
    ],
    '#b98a58',
    detail,
    { sides: 56, hoops: [[4.9, 0.28]] },
  );
  bulbRing(part, 4.96, 0.17, 60, 0.05, detail);
  // The block that carries the hinge, and those for the two rams.
  part.add('gloss', rounded([5.0, 0.7, 1.5], 0.08, detail), {
    at: [0, 0.4, HINGE[2] - 0.1],
    colour: NAVY,
  });
  for (const side of [-1, 1]) {
    part.add('gloss', rounded([0.4, 1.5, 1.0], 0.1, detail), {
      at: [side * 2.0, 0.95, HINGE[2]],
      colour: RED,
    });
    part.add('gold', new CylinderGeometry(0.34, 0.34, 0.46, pick(detail, 24, 14, 8)), {
      at: [side * 2.0, HINGE[1], HINGE[2]],
      turn: [0, 0, Math.PI / 2],
      colour: PAINT.gold,
    });
    if (detail < 2)
      part.add('gold', star(5, 0.24, 0.1, 0.05), {
        at: [side * 2.25, HINGE[1], HINGE[2]],
        turn: [0, (side * Math.PI) / 2, 0],
        colour: RED,
      });
    part.add('gloss', rounded([0.6, 0.36, 0.8], 0.06, detail), {
      at: [side * 1.6, 0.36, 1.05],
      colour: NAVY,
    });
  }
  // The deck, with steps up from both gates.
  const deck = 5.02;
  planks(part, [0, FLOOR, deck], [6.2, 1.3], '#c79a62', detail);
  part.add('gloss', rounded([6.3, 0.14, 0.1], 0.03, detail), {
    at: [0, FLOOR - 0.07, deck + 0.66],
    colour: PAINT.gold,
  });
  part.add('gloss', rounded([6.1, FLOOR - 0.2, 0.12], 0.04, detail), {
    at: [0, FLOOR / 2 - 0.05, deck + 0.55],
    colour: NAVY,
  });
  for (const x of [-1.5, 1.5])
    stairs(part, { x, front: 8.3, back: deck + 0.6, top: FLOOR, width: 1.5 }, '#a8784a', detail);
  railings(
    part,
    [
      [
        [-0.72, FLOOR, deck + 0.6],
        [0.72, FLOOR, deck + 0.6],
      ],
      [
        [-2.28, FLOOR, deck + 0.6],
        [-3.05, FLOOR, deck + 0.6],
        [-3.05, FLOOR, deck - 0.55],
      ],
      [
        [2.28, FLOOR, deck + 0.6],
        [3.05, FLOOR, deck + 0.6],
        [3.05, FLOOR, deck - 0.55],
      ],
    ],
    detail,
  );
  // Two sticks fit for a giant, crossed behind.
  for (const side of [-1, 1]) {
    const own = new Part();
    turned(
      own,
      'wood',
      [
        [0, 0],
        [0.24, 0.05],
        [0.27, 0.3],
        [0.27, 5.6],
        [0.13, 8.4],
        [0.12, 8.7],
      ],
      (_, y) => (y < 2.4 ? RED : '#d8ab6c'),
      detail,
      {
        sides: 22,
        hoops: [
          [0.28, 2.4],
          [0.28, 0.35],
        ],
        thick: 0.035,
      },
    );
    own.add('wood', new SphereGeometry(0.32, pick(detail, 20, 12, 7), pick(detail, 14, 8, 5)), {
      at: [0, 8.95, 0],
      size: [1, 1.35, 1],
      colour: '#efd09a',
    });
    part.join(own, { at: [side * 4.6, 0.05, -7.75 + side * 0.3], turn: [0, 0, side * 0.68] });
    part.add('gloss', rounded([1.3, 0.6, 1.0], 0.1, detail), {
      at: [side * 4.5, 0.3, -7.7 + side * 0.25],
      colour: NAVY,
    });
  }
  cymbal(part, [-6.7, 0, 1.4], 3.1, 0.22, detail);
  cymbal(part, [6.7, 0, 1.4], 3.1, 0.22, detail);
  cymbal(part, [-7.2, 0, -2.2], 3.9, 0.16, detail);
  cymbal(part, [7.2, 0, -2.2], 3.9, 0.16, detail);
  note(part, [-5.4, 0.05, 6.4], PAINT.yellow, true, detail);
  note(part, [5.4, 0.05, 6.4], '#3aa0c8', false, detail);
  note(part, [7.3, 0.05, 5.0], RED, true, detail);
  note(part, [-7.2, 0.05, 4.9], '#3f9f5a', false, detail);
  flowerBed(
    part,
    [-5.6, 0.05, 7.6],
    [4.0, 0.8],
    '#d9ceb4',
    ['#e8433c', '#f6c637', '#ffffff'],
    detail,
  );
  flowerBed(
    part,
    [5.6, 0.05, 7.6],
    [4.0, 0.8],
    '#d9ceb4',
    ['#e8433c', '#f6c637', '#ffffff'],
    detail,
  );
  bushes(
    part,
    [
      [-7.6, -7.5, 0.6],
      [7.6, -7.5, 0.6],
      [0, -8.0, 0.5],
      [-7.7, -5.4, 0.45],
      [7.7, -5.4, 0.45],
    ],
    detail,
    undefined,
    '#ffd23e',
  );
  return part;
}

/** Two girders from the hinge to the hub under the drum. */
function arm(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    const x = side * 1.28;
    part.add('gloss', rounded([0.3, 0.34, 1.1], 0.06, detail), {
      at: [x, -0.18, 0.2],
      turn: [0.4, 0, 0],
      colour: RED,
    });
    part.add('gloss', rounded([0.28, 0.3, REACH - 0.3], 0.05, detail), {
      at: [x, -0.55, REACH / 2 + 0.35],
      colour: RED,
    });
    if (detail < 2)
      for (let dot = 0; dot < 9; dot++)
        part.add('bulb', new SphereGeometry(0.05, 8, 6), {
          at: [x + side * 0.15, -0.55, 0.8 + dot * 0.46],
          colour: PAINT.bulb,
        });
  }
  for (const z of [1.2, 2.5, 3.9])
    part.add('metal', rounded([2.4, 0.18, 0.2], 0.04, detail), {
      at: [0, -0.55, z],
      colour: PAINT.steel,
    });
  part.add('metal', new CylinderGeometry(0.16, 0.16, 3.5, pick(detail, 16, 10, 6)), {
    turn: [0, 0, Math.PI / 2],
    colour: PAINT.steel,
  });
  part.add('metal', new CylinderGeometry(0.75, 0.9, 0.34, pick(detail, 32, 18, 9)), {
    at: [0, -0.5, REACH],
    colour: PAINT.iron,
  });
  return part;
}

/** The drum: a red shell with tension rods and lacing, and a padded place for every rider. */
function drum(detail: Detail): Part {
  const part = new Part();
  const half = Math.PI - DOOR;
  const sides = pick(detail, 76, 40, 18);
  const back = (own: Part) => part.join(own, { turn: [0, Math.PI, 0] });
  // Below the floor the shell goes all the way round. Above it there is a doorway.
  part.add('gloss', new CylinderGeometry(3.92, 3.92, 0.72, sides, 1, true), {
    at: [0, -0.37, 0],
    colour: RED,
  });
  const wall = new Part();
  wall.add(
    'gloss',
    latheArc(
      [
        [3.92, -0.02],
        [3.92, 1.9],
      ],
      sides,
      half,
    ),
    { colour: RED },
  );
  const inside = latheArc(
    [
      [3.76, 1.9],
      [3.76, -0.7],
    ],
    sides,
    half,
  );
  wall.add('gloss', inside, { colour: NAVY });
  wall.add(
    'gloss',
    latheArc(
      [
        [3.92, 1.9],
        [3.76, 1.9],
      ],
      sides,
      half,
    ),
    { colour: PAINT.gold },
  );
  back(wall);
  for (const side of [-1, 1]) {
    const angle = side * DOOR;
    part.add('gold', rounded([0.14, 2.15, 0.3], 0.05, detail), {
      at: round(angle, 3.84, 1.02),
      turn: [0, angle, 0],
      colour: PAINT.gold,
    });
    part.add('gold', new SphereGeometry(0.15, pick(detail, 14, 9, 6), pick(detail, 10, 6, 4)), {
      at: round(angle, 3.84, 2.18),
      colour: PAINT.gold,
    });
  }
  // Rims of gold, with a row of bulbs.
  hoopAt(part, 'gold', 3.98, 0.09, -0.72, PAINT.gold, detail);
  hoopAt(part, 'gold', 3.96, 0.07, -0.02, PAINT.gold, detail);
  part.add(
    'gold',
    new TorusGeometry(3.88, 0.1, pick(detail, 9, 6, 4), pick(detail, 72, 36, 16), TURN - 2 * DOOR),
    { at: [0, 1.93, 0], turn: [Math.PI / 2, 0, Math.PI / 2 + DOOR], colour: PAINT.gold },
  );
  around(pick(detail, 60, 30, 0), (angle) => {
    if (angle > DOOR && angle < TURN - DOOR)
      part.add('bulb', new SphereGeometry(0.055, 8, 6), {
        at: round(angle, 3.98, 1.98),
        colour: PAINT.bulb,
      });
  });
  bulbRing(part, 4.0, -0.37, 48, 0.05, detail);
  // Tension rods, and cords laced between them.
  const rods = 18;
  around(rods, (angle, index) => {
    const near = angle + TURN / rods / 2;
    if (near < DOOR + 0.05 || near > TURN - DOOR - 0.05) return;
    bar(part, 'metal', round(near, 4.02, 0.1), round(near, 4.02, 1.8), 0.035, PAINT.steel, detail);
    if (detail === 2) return;
    part.add('gold', soft([0.16, 0.3, 0.14], 0.04, detail), {
      at: round(near, 4.0, 0.95),
      turn: [0, near, 0],
      colour: PAINT.gold,
    });
    const next = near + TURN / rods;
    if (next > TURN - DOOR - 0.05) return;
    bar(
      part,
      'cloth',
      round(near, 3.99, index % 2 ? 0.12 : 1.75),
      round((near + next) / 2, 3.97, 0.94),
      0.028,
      CREAM,
      1,
    );
    bar(
      part,
      'cloth',
      round((near + next) / 2, 3.97, 0.94),
      round(next, 3.99, index % 2 ? 1.75 : 0.12),
      0.028,
      CREAM,
      1,
    );
  });
  // A pad behind each rider, a rail to hold and a number of stars.
  for (let place = 1; place < 19; place++) {
    const angle = ((place + 0.5) / 20) * TURN;
    part.add('cloth', soft([0.86, 1.62, 0.12], 0.05, detail), {
      at: round(angle, 3.68, 0.93),
      turn: [0, angle, 0],
      colour: place % 2 ? CREAM : '#e3a92f',
    });
    if (detail === 2) continue;
    part.add('cloth', soft([0.4, 0.3, 0.1], 0.045, detail), {
      at: round(angle, 3.61, 1.6),
      turn: [0, angle, 0],
      colour: RED,
    });
    for (const side of [-1, 1]) {
      const edge = angle + (side * TURN) / 20 / 2.35;
      bar(
        part,
        'metal',
        round(edge, 3.56, 0.75),
        round(edge, 3.56, 1.35),
        0.024,
        PAINT.steel,
        detail,
      );
      for (const y of [0.75, 1.35])
        bar(part, 'metal', round(edge, 3.56, y), round(edge, 3.74, y), 0.02, PAINT.steel, 2);
    }
  }
  // The head on the bottom faces the gates when the drum stands up, with its name in lights.
  part.add('gloss', new CylinderGeometry(3.88, 3.88, 0.05, sides), {
    at: [0, -0.7, 0],
    colour: SKIN,
  });
  const face = new Part();
  letters(face, 'BOOM', { at: [0, 0, 0.03], height: 1.35, colour: RED, bulbs: true }, detail);
  for (const y of [-1.7, 1.7])
    face.add('gold', star(5, 0.75, 0.32, 0.06), { at: [0, y, 0.01], colour: PAINT.gold });
  if (detail < 2)
    for (const radius of [3.3, 3.5])
      face.add('gloss', new TorusGeometry(radius, 0.05, 5, pick(detail, 64, 32, 16)), {
        colour: NAVY,
      });
  part.join(face, { at: [0, -0.73, 0], turn: [Math.PI / 2, 0, 0] });
  return part;
}

/** The skin that riders stand on, until it drops away. */
function skin(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 64, 32, 16);
  part.add('gloss', new CylinderGeometry(3.72, 3.72, 0.05, sides), {
    at: [0, -0.026, 0],
    colour: SKIN,
  });
  for (const [radius, colour, y] of [
    [2.6, RED, 0.001],
    [2.45, SKIN, 0.006],
    [1.5, NAVY, 0.011],
  ] as const)
    part.add('gloss', new CylinderGeometry(radius, radius, 0.01, sides), { at: [0, y, 0], colour });
  part.add('gold', star(5, 1.25, 0.52, 0.02), {
    at: [0, 0.018, 0],
    turn: [-Math.PI / 2, 0, 0],
    colour: PAINT.gold,
  });
  if (detail < 2)
    part.add('gold', new TorusGeometry(3.68, 0.035, 6, sides), {
      at: [0, 0.0, 0],
      turn: LYING,
      colour: PAINT.gold,
    });
  return part;
}

/** One length of a polished ram. */
function ram(detail: Detail): Part {
  const part = new Part();
  part.add('metal', new CylinderGeometry(0.13, 0.13, 0.98, pick(detail, 16, 10, 6)), {
    colour: PAINT.steel,
  });
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  arm: arm(detail),
  drum: drum(detail),
  skin: skin(detail),
  ram: ram(detail),
})) satisfies ModelSource;
