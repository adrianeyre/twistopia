import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { soft } from '../kit/buildings.ts';
import { PAINT, bar, planks, railings, rounded } from '../kit/fairground.ts';
import {
  LYING,
  TURN,
  around,
  bulbLine,
  bulbRing,
  chair,
  hoopAt,
  plot,
  put,
  ringBoards,
  round,
  shadedApart,
  stairs,
  star,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { arc, bunting, leaning, nameBoard, rays, turned } from '../kit/thrills.ts';

/** As in the Ride's definition: the posts, the rails that the bridge runs on, and the ring deck. */
const [SIDE, BACK, FRONT] = [8.7, -7.3, 3.6];
const RAIL = 10.95;
const TOP = 2.45;
const PURPLE = '#6a35a0';
const PINK = '#ef4f9a';
const AQUA = '#25b7c4';
const YELLOW = '#f8c42e';
const CREAM = '#fff4dc';
const TOYS = [PINK, YELLOW, AQUA, '#7ac94a', '#f27b35', '#8d62d6'];

/** A teddy bear that sits at the origin and faces +Z. It is 2.1 high at full size. */
function teddy(fur: string, bow: string, detail: Detail): Part {
  const part = new Part();
  const ball = (at: Point, size: number | Point, colour: string, fine = 1): void => {
    part.add(
      'cloth',
      new SphereGeometry(
        1,
        pick(detail, Math.round(18 * fine), Math.round(13 * fine), 7),
        pick(detail, Math.round(12 * fine), Math.round(9 * fine), 5),
      ),
      { at, size, colour },
    );
  };
  const pale = '#f8dfb4';
  ball([0, 0.62, 0], [0.6, 0.64, 0.52], fur);
  ball([0, 0.6, 0.12], [0.42, 0.46, 0.44], pale);
  ball([0, 1.52, 0.02], [0.54, 0.49, 0.48], fur);
  ball([0, 1.4, 0.38], [0.25, 0.2, 0.2], pale, 0.8);
  for (const side of [-1, 1]) {
    ball([side * 0.42, 1.92, 0], [0.19, 0.19, 0.12], fur, 0.7);
    ball([side * 0.6, 0.82, 0.16], [0.18, 0.36, 0.2], fur, 0.7);
    ball([side * 0.42, 0.22, 0.42], [0.24, 0.22, 0.4], fur, 0.8);
    if (detail === 2) continue;
    ball([side * 0.42, 1.92, 0.07], [0.12, 0.12, 0.08], pale, 0.6);
    ball([side * 0.42, 0.24, 0.79], [0.15, 0.15, 0.05], pale, 0.6);
    part.add('gloss', new SphereGeometry(0.065, 12, 8), {
      at: [side * 0.2, 1.62, 0.44],
      colour: '#241a18',
    });
    part.add('cloth', soft([0.3, 0.24, 0.1], 0.045, detail), {
      at: [side * 0.18, 1.09, 0.46],
      turn: [0, 0, side * 0.3],
      colour: bow,
    });
  }
  if (detail < 2) {
    part.add('gloss', new SphereGeometry(0.08, 12, 8), {
      at: [0, 1.5, 0.56],
      size: [1.2, 0.8, 0.7],
      colour: '#241a18',
    });
    part.add('cloth', new SphereGeometry(0.08, 10, 7), { at: [0, 1.09, 0.52], colour: bow });
  }
  return part;
}

/** A rubber duck, one metre long. It faces +Z. */
function duck(colour: string, detail: Detail): Part {
  const part = new Part();
  const [sides, rows] = [pick(detail, 16, 10, 6), pick(detail, 11, 7, 4)];
  part.add('gloss', new SphereGeometry(1, sides, rows), {
    at: [0, 0.3, 0],
    size: [0.36, 0.3, 0.48],
    colour,
  });
  part.add('gloss', new SphereGeometry(0.25, sides, rows), { at: [0, 0.7, 0.2], colour });
  part.add('gloss', new SphereGeometry(1, sides, rows), {
    at: [0, 0.65, 0.46],
    size: [0.13, 0.06, 0.13],
    colour: '#f27b35',
  });
  part.add('gloss', new SphereGeometry(1, sides, rows), {
    at: [0, 0.46, -0.44],
    size: [0.16, 0.08, 0.2],
    turn: [0.7, 0, 0],
    colour,
  });
  if (detail < 2)
    for (const side of [-1, 1]) {
      part.add('gloss', new SphereGeometry(0.036, 8, 6), {
        at: [side * 0.12, 0.77, 0.4],
        colour: '#241a18',
      });
      part.add('gloss', new SphereGeometry(1, sides, rows), {
        at: [side * 0.33, 0.36, -0.04],
        size: [0.09, 0.16, 0.27],
        turn: [-0.25, 0, 0],
        colour,
      });
    }
  return part;
}

/** A prize ball in two halves, with a band between them. */
function capsule(
  part: Part,
  at: Point,
  size: number,
  colour: string,
  lean: number,
  detail: Detail,
): void {
  const own = new Part();
  const [sides, rows] = [pick(detail, 14, 9, 6), pick(detail, 6, 4, 2)];
  own.add('gloss', new SphereGeometry(size, sides, rows, 0, TURN, 0, Math.PI / 2), {
    colour: CREAM,
  });
  own.add('gloss', new SphereGeometry(size, sides, rows, 0, TURN, Math.PI / 2, Math.PI / 2), {
    colour,
  });
  part.join(own, { at, turn: [lean, lean * 3, 0.4 - lean] });
}

/** A shallow round tray of prizes. */
function tray(
  part: Part,
  [x, z]: readonly [number, number],
  edge: string,
  detail: Detail,
  hole: number,
): void {
  const own = new Part();
  turned(
    own,
    'gloss',
    [
      [2.95, 0.05],
      [2.95, 0.5],
      [2.85, 0.58],
      [2.7, 0.5],
      [2.68, 0.2],
      [0, 0.2],
    ],
    (px, _, pz) => (Math.hypot(px, pz) > 2.65 ? edge : '#4b2478'),
    detail,
    { sides: 48 },
  );
  bulbRing(own, 2.88, 0.58, 34, 0.05, detail);
  for (let index = 0; index < 38; index++) {
    const share = (index + 0.5) / 38;
    const radius = Math.sqrt(hole ** 2 + share * (2.3 ** 2 - hole ** 2));
    const at = round(index * 2.39996, radius, 0.44 + (index % 3) * 0.05);
    if (detail === 2 && index % 3) continue;
    capsule(own, at, 0.31, TOYS[index % TOYS.length] as string, index * 1.7, detail);
  }
  part.join(own, { at: [x, 0, z] });
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 7, depth: 6, doors: [-3, 3], paving: '#5a3f86', edge: CREAM, paths: 0.5 },
    detail,
  );
  const floor = new Part();
  rays(floor, { radius: 6.2, count: 24, colours: ['#7a54ac', '#6a4699'] }, detail);
  part.join(floor, { at: [0, 0, 1] });
  // The cabinet: four striped posts, with rails along the top.
  for (const x of [-SIDE, SIDE]) {
    for (const z of [BACK, FRONT]) {
      part.add('gloss', rounded([0.9, 0.9, 0.9], 0.12, detail), {
        at: [x, 0.5, z],
        colour: PURPLE,
      });
      const rings = 9;
      for (let index = 0; index < rings; index++) {
        const high = (RAIL - 0.2 - 0.9) / rings;
        part.add(
          'gloss',
          new CylinderGeometry(0.27, 0.27, high, pick(detail, 22, 13, 7), 1, true),
          { at: [x, 0.9 + (index + 0.5) * high, z], colour: index % 2 ? CREAM : PINK },
        );
        if (index)
          part.add(
            'bulb',
            new TorusGeometry(0.29, 0.045, pick(detail, 5, 4, 3), pick(detail, 16, 10, 6)),
            { at: [x, 0.9 + index * high, z], turn: LYING, colour: YELLOW },
          );
      }
    }
    part.add('gloss', rounded([0.5, 0.34, FRONT - BACK + 0.7], 0.06, detail), {
      at: [x, RAIL - 0.06, (FRONT + BACK) / 2],
      colour: PURPLE,
    });
    bulbLine(
      part,
      [x + Math.sign(x) * 0.27, RAIL - 0.06, BACK],
      [x + Math.sign(x) * 0.27, RAIL - 0.06, FRONT],
      28,
      0.06,
      detail,
    );
    // A painted plinth along each side, with flags above it.
    part.add('gloss', rounded([0.3, 0.8, FRONT - BACK - 0.9], 0.06, detail), {
      at: [x, 0.45, (FRONT + BACK) / 2],
      colour: AQUA,
    });
    bar(part, 'gloss', [x, 5.75, BACK], [x, 5.75, FRONT], 0.07, PINK, detail);
  }
  for (const z of [BACK, FRONT]) {
    part.add('gloss', rounded([SIDE * 2 + 0.5, 0.34, 0.5], 0.06, detail), {
      at: [0, RAIL - 0.06, z],
      colour: PURPLE,
    });
    const out = z === FRONT ? 0.27 : -0.27;
    bulbLine(part, [-SIDE, RAIL - 0.06, z + out], [SIDE, RAIL - 0.06, z + out], 44, 0.06, detail);
  }
  part.add('gloss', rounded([SIDE * 2 - 0.9, 0.8, 0.3], 0.06, detail), {
    at: [0, 0.45, BACK],
    colour: AQUA,
  });
  bar(part, 'gloss', [-SIDE, 5.75, BACK], [SIDE, 5.75, BACK], 0.07, PINK, detail);
  const flags = [PINK, CREAM, AQUA, YELLOW];
  for (const x of [-SIDE, SIDE])
    bunting(part, [x, RAIL - 0.3, BACK], [x, RAIL - 0.3, FRONT], flags, detail, 0.9);
  for (const side of [-1, 1])
    bunting(part, [0, RAIL - 0.3, BACK], [side * SIDE, RAIL - 0.3, BACK], flags, detail, 0.7);
  // The sign over the front, held up by struts, with a star at each end.
  nameBoard(
    part,
    'MEGA CLAW',
    {
      at: [0, 12.75, FRONT],
      high: 1.35,
      board: PURPLE,
      trim: YELLOW,
      colour: (index) => [YELLOW, '#ffffff', '#ff9ccb'][index % 3] as string,
      material: 'bulb',
      posts: 0.5,
      bothSides: true,
    },
    detail,
  );
  for (const x of [-SIDE, SIDE]) {
    part.add('bulb', star(5, 0.85, 0.37, 0.16), { at: [x, 12.2, FRONT - 0.08], colour: YELLOW });
    bar(part, 'metal', [x, RAIL, FRONT], [x, 11.7, FRONT], 0.08, YELLOW, detail);
    part.add('bulb', star(5, 0.6, 0.26, 0.14), { at: [x, 11.95, BACK - 0.07], colour: '#ff9ccb' });
    bar(part, 'metal', [x, RAIL, BACK], [x, 11.5, BACK], 0.08, YELLOW, detail);
  }

  // The ring that riders board from, round the claw.
  const deck = new Part();
  ringBoards(deck, { inner: 2.62, outer: 3.9, top: TOP, colour: '#d7a56b' }, detail);
  for (const [radius, colour] of [
    [2.62, YELLOW],
    [3.92, PINK],
  ] as const)
    hoopAt(deck, 'gloss', radius, 0.075, TOP - 0.07, colour, detail);
  bulbRing(deck, 3.99, TOP - 0.07, 52, 0.05, detail);
  around(12, (angle) => {
    bar(
      deck,
      'gloss',
      round(angle + 0.26, 3.6, 0.05),
      round(angle + 0.26, 3.6, TOP - 0.1),
      0.09,
      AQUA,
      detail,
    );
    bar(
      deck,
      'metal',
      round(angle + 0.26, 2.7, TOP - 0.12),
      round(angle + 0.26, 3.6, 1.6),
      0.05,
      PAINT.steel,
      detail,
    );
  });
  railings(deck, [arc(1.1, TURN - 1.1, 16, 3.8, TOP)], detail === 0 ? 1 : detail);
  part.join(deck, { at: [0, 0, 1] });
  planks(part, [0, TOP + 0.005, 5.2], [7.7, 1.25], '#d7a56b', detail);
  part.add('gloss', rounded([7.8, 0.16, 0.1], 0.03, detail), {
    at: [0, TOP - 0.08, 5.84],
    colour: PINK,
  });
  for (const x of [-3.7, -1.9, 1.9, 3.7])
    bar(part, 'gloss', [x, 0.05, 5.7], [x, TOP - 0.1, 5.7], 0.1, AQUA, detail);
  for (const x of [-3, 3])
    stairs(part, { x, front: 8.35, back: 5.8, top: TOP, width: 1.5 }, '#8d62d6', detail);
  railings(
    part,
    [
      [
        [-2.2, TOP, 5.76],
        [2.2, TOP, 5.76],
      ],
      [
        [-3.78, TOP, 5.76],
        [-3.78, TOP, 4.6],
        [-3.35, TOP, 2.95],
      ],
      [
        [3.78, TOP, 5.76],
        [3.78, TOP, 4.6],
        [3.35, TOP, 2.95],
      ],
    ],
    detail,
  );

  // The controls, for a very big hand.
  const desk = new Part();
  desk.add('gloss', rounded([3.4, 1.0, 1.3], 0.1, detail), { at: [0, 0.55, 0], colour: PURPLE });
  desk.add('gloss', rounded([3.55, 0.16, 1.5], 0.06, detail), {
    at: [0, 1.12, 0],
    turn: [0.16, 0, 0],
    colour: PINK,
  });
  turned(
    desk,
    'gloss',
    [
      [0.4, 1.12],
      [0.36, 1.26],
      [0.12, 1.36],
      [0, 1.37],
    ],
    '#2b2338',
    detail,
    { sides: 26 },
  );
  bar(desk, 'metal', [0, 1.3, 0], [0.16, 1.95, 0.05], 0.07, PAINT.steel, detail);
  desk.add('gloss', new SphereGeometry(0.29, pick(detail, 26, 15, 8), pick(detail, 18, 11, 6)), {
    at: [0.2, 2.1, 0.06],
    colour: '#e33138',
  });
  for (const [x, z, colour] of [
    [-1.25, 0.2, YELLOW],
    [-0.75, -0.15, AQUA],
    [0.95, -0.15, '#7ac94a'],
    [1.35, 0.25, '#ff6a5a'],
  ] as const) {
    desk.add('gold', new CylinderGeometry(0.24, 0.26, 0.1, pick(detail, 24, 14, 8)), {
      at: [x, 1.22 - z * 0.16, z],
      turn: [0.16, 0, 0],
      colour: PAINT.gold,
    });
    desk.add('bulb', new CylinderGeometry(0.18, 0.18, 0.14, pick(detail, 24, 14, 8)), {
      at: [x, 1.26 - z * 0.16, z],
      turn: [0.16, 0, 0],
      colour,
    });
  }
  if (detail < 2)
    for (const x of [-1.2, 0, 1.2])
      desk.add('gold', star(5, 0.3, 0.13, 0.05), { at: [x, 0.55, 0.65], colour: YELLOW });
  part.join(desk, { at: [0, 0, 7.2] });

  // Two trays of prizes, and the biggest prizes of all in the corners.
  tray(part, [-5, -4.4], PINK, detail, 1.1);
  tray(part, [5, -4.4], YELLOW, detail, 0);
  if (detail < 2)
    for (let index = 0; index < 7; index++) {
      const at = round(index * 2.4, 0.35 + index * 0.27, 0.62);
      put(
        part,
        duck(index % 3 === 2 ? '#ff9ccb' : YELLOW, detail),
        [5 + at[0], at[1], -4.4 + at[2]],
        index * 1.3,
        0.8,
      );
    }
  put(part, teddy('#c98a4b', PINK, detail), [-7.0, 0.06, 6.9], 0.5, 0.95);
  put(part, duck(YELLOW, detail), [7.0, 0.06, 6.9], -0.5, 1.9);
  put(part, teddy('#8d62d6', YELLOW, detail), [0, 0.06, -5.9], 0, 0.8);
  if (detail === 2) return part;
  put(part, teddy('#5fb0d8', '#f27b35', detail), [-1.35, 0.06, -5.7], 0.2, 0.62);
  put(part, teddy('#ef8fb5', AQUA, detail), [1.35, 0.06, -5.7], -0.2, 0.62);
  return part;
}

/** The bridge that rolls along the top. It lies along X. */
function bridge(detail: Detail): Part {
  const part = new Part();
  for (const z of [-0.27, 0.27])
    part.add('gloss', rounded([16.9, 0.34, 0.16], 0.04, detail), { at: [0, 0, z], colour: YELLOW });
  const braces = pick(detail, 24, 12, 4);
  for (let brace = 0; brace <= braces; brace++)
    part.add('metal', rounded([0.09, 0.1, 0.42], 0.02, 2), {
      at: [(brace / braces - 0.5) * 16.4, 0.08, 0],
      colour: PAINT.steel,
    });
  for (const side of [-1, 1]) {
    part.add('gloss', rounded([0.62, 0.36, 1.3], 0.08, detail), {
      at: [side * SIDE, 0.0, 0],
      colour: PINK,
    });
    for (const z of [-0.42, 0.42])
      part.add('metal', new CylinderGeometry(0.2, 0.2, 0.2, pick(detail, 20, 12, 7)), {
        at: [side * SIDE, -0.13, z],
        turn: [0, 0, Math.PI / 2],
        colour: PAINT.iron,
      });
  }
  bulbLine(part, [-8, 0, 0.37], [8, 0, 0.37], 32, 0.055, detail);
  return part;
}

/** The trolley, which runs along the bridge and winds the ropes. */
function trolley(detail: Detail): Part {
  const part = new Part();
  part.add('gloss', rounded([1.7, 0.42, 1.15], 0.1, detail), { at: [0, 0.42, 0], colour: PINK });
  for (const z of [-0.3, 0.3]) {
    part.add('metal', new CylinderGeometry(0.24, 0.24, 1.2, pick(detail, 22, 13, 7)), {
      at: [0, 0.8, z],
      turn: [0, 0, Math.PI / 2],
      colour: PAINT.steel,
    });
    for (const x of [-0.62, 0.62])
      part.add('gold', new CylinderGeometry(0.33, 0.33, 0.08, pick(detail, 22, 13, 7)), {
        at: [x, 0.8, z],
        turn: [0, 0, Math.PI / 2],
        colour: PAINT.gold,
      });
  }
  part.add('gloss', rounded([1.3, 0.16, 1.2], 0.05, detail), { at: [0, -0.28, 0], colour: PURPLE });
  for (const x of [-0.72, 0.72])
    for (const z of [-0.46, 0.46])
      bar(part, 'metal', [x * 0.8, -0.25, z], [x, 0.35, z], 0.06, PAINT.steel, detail);
  return part;
}

/** The middle of the claw, with a ring of seats round it. */
function hub(detail: Detail): Part {
  const part = new Part();
  turned(
    part,
    'metal',
    [
      [0, -0.95],
      [0.5, -0.92],
      [0.92, -0.72],
      [1.12, -0.35],
      [1.2, -0.12],
      [1.28, 0.0],
      [1.3, 0.5],
      [1.18, 0.95],
      [0.95, 1.3],
      [0.72, 1.45],
      [0.72, 1.62],
      [0.6, 1.72],
      [0, 1.74],
    ],
    '#c9ced8',
    detail,
    {
      sides: 48,
      hoops: [
        [1.31, 0.5],
        [0.73, 1.45],
        [1.13, -0.35],
      ],
    },
  );
  // Bold bands, so that people can see that it spins.
  around(10, (angle, index) => {
    const at = angle + TURN / 20;
    const badge = new Part();
    badge.add('gloss', soft([0.62, 0.3, 0.1], 0.04, detail), { colour: TOYS[index % 5] as string });
    leaning(part, badge, round(at, 1.08, 1.14), at, 0.58);
    if (detail < 2)
      part.add('bulb', new SphereGeometry(0.06, 10, 7), {
        at: round(angle, 1.12, 1.15),
        colour: PAINT.bulb,
      });
    part.add('gloss', rounded([0.46, 0.16, 0.95], 0.05, detail), {
      at: round(at, 1.5, -0.2),
      turn: [0, at, 0],
      colour: PURPLE,
    });
    put(
      part,
      chair(
        { shell: TOYS[index % 5] as string, pad: CREAM, trim: PURPLE, bar: 'harness', high: 1.0 },
        detail,
      ),
      round(at, 1.72, 0),
      at + Math.PI,
    );
  });
  for (const x of [-0.42, 0.42])
    for (const z of [-0.42, 0.42])
      part.add(
        'gold',
        new TorusGeometry(0.1, 0.035, pick(detail, 7, 5, 3), pick(detail, 16, 10, 6)),
        { at: [x, 1.77, z], colour: PAINT.gold },
      );
  around(5, (angle) =>
    part.add('gold', new CylinderGeometry(0.17, 0.17, 0.5, pick(detail, 18, 11, 6)), {
      at: [-Math.sin(angle) * 0.95, -0.45, -Math.cos(angle) * 0.95],
      turn: [0, angle, Math.PI / 2],
      colour: PAINT.gold,
    }),
  );
  return part;
}

/** One finger, which hangs from its hinge and curls in at the tip. It is on the -Z side. */
function finger(detail: Detail): Part {
  const part = new Part();
  const path: Point[] = [
    [0, 0, 0],
    [0, -0.35, -0.32],
    [0, -1.0, -0.5],
    [0, -1.65, -0.22],
    [0, -2.1, 0.35],
  ];
  part.add(
    'metal',
    sweep({
      path,
      rows: pick(detail, 28, 15, 7),
      sides: pick(detail, 14, 9, 6),
      radius: (along) => 0.17 - along * 0.05,
    }),
    { colour: '#d7dbe3' },
  );
  part.add('gloss', new SphereGeometry(0.2, pick(detail, 20, 12, 7), pick(detail, 14, 8, 5)), {
    at: [0, -2.12, 0.38],
    colour: '#e33138',
  });
  part.add('gold', new SphereGeometry(0.23, pick(detail, 20, 12, 7), pick(detail, 14, 8, 5)), {
    colour: PAINT.gold,
  });
  part.add('gold', new TorusGeometry(0.18, 0.04, pick(detail, 7, 5, 3), pick(detail, 20, 12, 7)), {
    at: [0, -1.0, -0.5],
    turn: LYING,
    colour: PAINT.gold,
  });
  return part;
}

/** One length of rope, along Y. */
function cable(detail: Detail): Part {
  const part = new Part();
  part.add('metal', new CylinderGeometry(0.045, 0.045, 1.04, pick(detail, 9, 6, 4), 1, true), {
    colour: '#4b5060',
  });
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  bridge: bridge(detail),
  trolley: trolley(detail),
  hub: hub(detail),
  finger: finger(detail),
  prize: teddy('#e09a4f', '#e33138', detail),
  cable: cable(detail),
})) satisfies ModelSource;
