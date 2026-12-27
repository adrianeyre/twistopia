import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { cutout, polygon, soft } from '../kit/buildings.ts';
import { PAINT, bar, flag, lathe, planks, railings, rounded, tube } from '../kit/fairground.ts';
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
import { bunting, nameBoard, rays, turned } from '../kit/thrills.ts';

/** As in the Ride's definition: where the gun stands, the height of its pivot, and the landing. */
const GUN = -4.6;
const PIVOT = 2.75;
const TOP = 1.15;
const RED = '#c22a30';
const BLUE = '#1f3f7a';
const CREAM = '#fbeecb';
const WOOD = '#8a5a34';

/** A keg of powder, or a ball to sit on, for the edge of the ring. */
function keg(detail: Detail): Part {
  const part = new Part();
  turned(
    part,
    'wood',
    [
      [0.3, 0],
      [0.38, 0.18],
      [0.41, 0.42],
      [0.38, 0.66],
      [0.3, 0.84],
      [0, 0.84],
    ],
    WOOD,
    detail,
    {
      sides: 22,
      hoops: [
        [0.37, 0.14],
        [0.4, 0.3],
        [0.4, 0.54],
        [0.37, 0.7],
      ],
      thick: 0.022,
      hoop: '#5a5f68',
    },
  );
  if (detail < 2)
    part.add('gold', star(5, 0.17, 0.075, 0.04), { at: [0, 0.42, 0.4], colour: PAINT.gold });
  return part;
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 6, depth: 7, doors: [-4.5, 4.5], paving: '#b98d5c', edge: '#f4e3bd', paths: 0.5 },
    detail,
  );
  // A ring of sawdust with a red and white kerb.
  const circus = new Part();
  rays(circus, { radius: 5.9, count: 20, colours: ['#e6c78c', '#dcb873'] }, detail);
  const kerbs = 28;
  for (let piece = 0; piece < kerbs; piece++) {
    const angle = ((piece + 0.5) / kerbs) * TURN;
    circus.add('gloss', soft([1.37, 0.42, 0.44], 0.06, detail), {
      at: round(angle, 6.06, 0.26),
      turn: [0, angle, 0],
      colour: piece % 2 ? CREAM : RED,
    });
    if (detail < 2)
      circus.add('gold', star(5, 0.13, 0.055, 0.03), {
        at: round(angle, 6.28, 0.27),
        turn: [0, angle, 0],
        colour: piece % 2 ? RED : PAINT.gold,
      });
  }
  bulbRing(circus, 6.06, 0.5, 56, 0.05, detail);
  part.join(circus, { at: [0, 0, -2.6] });
  // The turntable that the carriage stands on.
  const table = new Part();
  turned(
    table,
    'gloss',
    [
      [2.75, 0.06],
      [2.75, 0.17],
      [2.65, 0.2],
      [0, 0.2],
    ],
    BLUE,
    detail,
    { sides: 48, hoops: [[2.72, 0.18]] },
  );
  part.join(table, { at: [0, 0, GUN] });

  // The front of a striped big top, behind it all.
  const boards = 21;
  const wide = 12.6;
  const roof = (x: number): number => {
    const share = Math.abs(x) / (wide / 2);
    return 2.7 + 3.3 * (1 - share) ** 1.55;
  };
  const tent = new Part();
  for (let board = 0; board < boards; board++) {
    const [left, right] = [(board / boards - 0.5) * wide, ((board + 1) / boards - 0.5) * wide];
    tent.add(
      'gloss',
      cutout(
        polygon([
          [left, 0.05],
          [right, 0.05],
          [right, roof(right)],
          [left, roof(left)],
        ]),
        0.12,
        detail,
      ),
      { colour: board % 2 ? CREAM : RED },
    );
    bar(
      tent,
      'gold',
      [left, roof(left), 0.08],
      [right, roof(right), 0.08],
      0.07,
      PAINT.gold,
      detail,
    );
    if (detail < 2) {
      tent.add('bulb', new SphereGeometry(0.075, 8, 6), {
        at: [(left + right) / 2, (roof(left) + roof(right)) / 2, 0.2],
        colour: PAINT.bulb,
      });
      // A scalloped valance.
      tent.add(
        'gloss',
        new CylinderGeometry(wide / boards / 2, wide / boards / 2, 0.06, pick(detail, 20, 12, 8)),
        { at: [(left + right) / 2, 2.55, 0.14], turn: LYING, colour: board % 2 ? RED : PAINT.gold },
      );
    }
  }
  tent.add('gloss', rounded([wide + 0.1, 0.22, 0.2], 0.05, detail), {
    at: [0, 2.68, 0.1],
    colour: BLUE,
  });
  for (const x of [-wide / 2, wide / 2]) {
    bar(tent, 'gloss', [x, 0.05, 0.06], [x, 3.4, 0.06], 0.12, BLUE, detail);
    flag(tent, [x, 3.4, 0.06], 1.0, PAINT.gold, detail);
  }
  flag(tent, [0, roof(0), 0.06], 1.2, BLUE, detail);
  for (const x of [-3.2, 0, 3.2])
    bar(tent, 'wood', [x, 2.6, 0], [x, 0.05, -0.55], 0.07, WOOD, detail);
  nameBoard(
    tent,
    'HUMAN CANNON',
    {
      at: [0, 3.55, 0.25],
      high: 0.62,
      board: BLUE,
      trim: PAINT.gold,
      colour: '#ffe9a8',
      material: 'bulb',
    },
    detail,
  );
  part.join(tent, { at: [0, 0, -9.25] });

  // The landing.
  planks(part, [0, TOP, 5.65], [10.8, 1.9], '#c7935a', detail);
  part.add('gloss', rounded([10.7, TOP - 0.14, 1.8], 0.05, detail), {
    at: [0, TOP / 2, 5.65],
    colour: BLUE,
  });
  if (detail < 2)
    for (let index = 0; index < 9; index++)
      part.add('gold', star(5, 0.3, 0.13, 0.05), {
        at: [(index - 4) * 0.78, TOP / 2, 6.55],
        turn: [0, 0, index % 2 ? 0.3 : 0],
        colour: index % 2 ? CREAM : PAINT.gold,
      });
  bulbLine(part, [-3.6, TOP - 0.05, 6.64], [3.6, TOP - 0.05, 6.64], 30, 0.045, detail);
  for (const x of [-4.5, 4.5])
    stairs(part, { x, front: 9.3, back: 6.6, top: TOP, width: 1.5 }, '#a8784a', detail);
  railings(
    part,
    [
      [
        [-3.7, TOP, 6.52],
        [3.7, TOP, 6.52],
      ],
      [
        [-5.3, TOP, 6.52],
        [-5.3, TOP, 4.8],
        [-1.9, TOP, 4.8],
      ],
      [
        [5.3, TOP, 6.52],
        [5.3, TOP, 4.8],
        [1.9, TOP, 4.8],
      ],
    ],
    detail,
  );
  // The things that a gunner needs: powder, a pile of shot and a bucket of water.
  put(part, keg(detail), [-7.2, 0.06, 2.2], 0.3);
  put(part, keg(detail), [-6.4, 0.06, 2.8], 0.9);
  put(part, keg(detail), [-7.5, 0.06, 3.2], 0);
  put(part, keg(detail), [-7.0, 0.9, 2.7], 0.5);
  for (const [x, y, z] of [
    [6.4, 0.42, 2.2],
    [7.14, 0.42, 2.2],
    [6.77, 0.42, 2.84],
    [6.77, 1.02, 2.42],
  ] as const)
    part.add('metal', new SphereGeometry(0.37, pick(detail, 24, 14, 8), pick(detail, 16, 10, 6)), {
      at: [x, y, z],
      colour: '#3d434e',
    });
  // Balls and tubs for the acrobats.
  for (const [x, z, colour, other] of [
    [-7.4, -6.4, RED, CREAM],
    [7.4, -6.4, '#e9a62b', BLUE],
  ] as const) {
    const tub = new Part();
    turned(
      tub,
      'gloss',
      [
        [0.75, 0],
        [0.55, 0.62],
        [0, 0.62],
      ],
      other,
      detail,
      {
        sides: 28,
        hoops: [
          [0.74, 0.04],
          [0.56, 0.6],
        ],
      },
    );
    if (detail < 2)
      around(8, (angle) =>
        tub.add('gold', star(5, 0.17, 0.07, 0.03), {
          at: round(angle, 0.65, 0.31),
          turn: [-0.31, angle, 0],
          colour: PAINT.gold,
        }),
      );
    for (let gore = 0; gore < 8; gore++)
      tub.add(
        'gloss',
        new SphereGeometry(
          0.62,
          pick(detail, 4, 2, 1),
          pick(detail, 16, 10, 6),
          (gore / 8) * TURN,
          TURN / 8,
        ),
        { at: [0, 1.22, 0], turn: [0.3, 0, 0.3], colour: gore % 2 ? CREAM : colour },
      );
    part.join(tub, { at: [x, 0.06, z] });
  }
  for (const side of [-1, 1]) {
    bar(part, 'gloss', [side * 8.0, 0.05, 4.4], [side * 8.0, 4.2, 4.4], 0.08, BLUE, detail);
    part.add('gold', new SphereGeometry(0.15, pick(detail, 14, 9, 6), pick(detail, 10, 6, 4)), {
      at: [side * 8.0, 4.3, 4.4],
      colour: PAINT.gold,
    });
    bunting(
      part,
      [side * 8.0, 4.15, 4.4],
      [side * 6.3, 3.35, -9.1],
      [RED, CREAM, BLUE, '#e9a62b'],
      detail,
      0.9,
    );
  }
  return part;
}

/** The carriage: two cheeks, a pair of great wheels like stars, and a lit fuse behind. */
function mount(detail: Detail): Part {
  const part = new Part();
  part.add('gloss', rounded([3.9, 0.3, 3.6], 0.08, detail), { at: [0, 0.36, 0], colour: RED });
  for (const side of [-1, 1]) {
    part.add(
      'gloss',
      cutout(
        polygon([
          [-1.7, 0.3],
          [1.7, 0.3],
          [1.25, 1.5],
          [0.55, 3.0],
          [-0.55, 3.0],
          [-1.0, 1.6],
          [-1.7, 1.1],
        ]),
        0.2,
        detail,
      ),
      { at: [side * 1.36 - 0.1, 0.1, 0], turn: [0, Math.PI / 2, 0], colour: BLUE },
    );
    // The wheel: a rim, eight spokes and a star in the middle.
    const wheel = new Part();
    const rim = 2.15;
    wheel.add(
      'gloss',
      new TorusGeometry(rim, 0.17, pick(detail, 10, 6, 4), pick(detail, 64, 32, 16)),
      { colour: RED },
    );
    wheel.add(
      'gold',
      new TorusGeometry(rim - 0.2, 0.06, pick(detail, 8, 5, 3), pick(detail, 60, 30, 16)),
      { colour: PAINT.gold },
    );
    around(8, (angle) =>
      bar(
        wheel,
        'gloss',
        [0, 0, 0],
        [Math.sin(angle) * (rim - 0.1), Math.cos(angle) * (rim - 0.1), 0],
        0.09,
        CREAM,
        detail,
      ),
    );
    wheel.add('gold', star(8, 1.25, 0.6, 0.12), { at: [0, 0, 0.02], colour: PAINT.gold });
    wheel.add('gloss', new CylinderGeometry(0.42, 0.42, 0.42, pick(detail, 28, 16, 8)), {
      turn: LYING,
      colour: RED,
    });
    if (detail < 2)
      around(16, (angle) =>
        wheel.add('bulb', new SphereGeometry(0.06, 8, 6), {
          at: [Math.sin(angle) * rim, Math.cos(angle) * rim, 0.17],
          colour: PAINT.bulb,
        }),
      );
    part.join(wheel, { at: [side * 1.84, PIVOT - 0.2, 0], turn: [0, (side * Math.PI) / 2, 0] });
  }
  part.add('metal', new CylinderGeometry(0.17, 0.17, 3.0, pick(detail, 18, 11, 6)), {
    at: [0, PIVOT, 0],
    turn: [0, 0, Math.PI / 2],
    colour: PAINT.iron,
  });
  return part;
}

/** The barrel, whose mouth looks along +Z. */
function barrel(detail: Detail): Part {
  const part = new Part();
  const own = new Part();
  // Turned along +Y, then laid down. It is hollow, with a dark inside.
  turned(
    own,
    'gloss',
    [
      [0, -1.42],
      [0.62, -1.36],
      [0.95, -1.12],
      [1.08, -0.75],
      [1.08, -0.4],
      [1.0, -0.3],
      [0.86, 2.0],
      [0.8, 3.9],
      [0.86, 4.1],
      [1.02, 4.45],
      [1.05, 4.65],
      [0.98, 4.78],
      [0.74, 4.78],
    ],
    RED,
    detail,
    {
      sides: 52,
      hoops: [
        [1.08, -0.4],
        [1.07, -0.75],
        [0.96, 0.45],
        [0.89, 1.7],
        [0.83, 3.1],
        [0.84, 4.05],
        [1.04, 4.7],
      ],
      thick: 0.07,
    },
  );
  /** Just outside the barrel, at a height. */
  const wall = (y: number) => (y < 2 ? 0.982 - y * 0.061 : 0.923 - y * 0.0316) + 0.012;
  own.add(
    'matte',
    lathe(
      [
        [0.74, 4.78],
        [0.68, 4.4],
        [0.66, 0.2],
        [0, 0.1],
      ],
      pick(detail, 36, 20, 10),
    ),
    { colour: '#20191a' },
  );
  for (const [y, colour] of [
    [1.05, BLUE],
    [2.4, CREAM],
  ] as const)
    own.add(
      'gloss',
      lathe(
        [
          [wall(y - 0.42), y - 0.42],
          [wall(y + 0.42), y + 0.42],
        ],
        pick(detail, 52, 26, 13),
      ),
      { colour },
    );
  if (detail < 2)
    around(9, (angle, index) => {
      own.add('gold', star(5, 0.25, 0.11, 0.05), {
        at: round(angle, wall(1.05), 1.05),
        turn: [0.04, angle, 0],
        colour: PAINT.gold,
      });
      own.add('gloss', star(5, 0.25, 0.11, 0.05), {
        at: round(angle, wall(2.4), 2.4),
        turn: [0.04, angle, 0],
        colour: index % 2 ? RED : BLUE,
      });
    });
  bulbRing(own, 1.05, 4.58, 20, 0.055, detail);
  own.add('gold', new SphereGeometry(0.27, pick(detail, 22, 13, 7), pick(detail, 16, 10, 6)), {
    at: [0, -1.6, 0],
    colour: PAINT.gold,
  });
  part.join(own, { turn: LYING });
  // The fuse, with a spark at its end.
  part.add(
    'cloth',
    tube(
      [
        [0, 1.0, -0.6],
        [0, 1.35, -0.7],
        [0.1, 1.5, -1.0],
        [0.05, 1.42, -1.35],
      ],
      0.045,
      detail,
    ),
    { colour: CREAM },
  );
  part.add('gold', new CylinderGeometry(0.12, 0.15, 0.16, pick(detail, 16, 10, 6)), {
    at: [0, 1.08, -0.6],
    colour: PAINT.gold,
  });
  for (const lean of [0, 0.6])
    part.add('bulb', star(6, 0.24, 0.08, 0.05), {
      at: [0.05, 1.42, -1.42 - lean * 0.05],
      turn: [0, 0, lean],
      colour: lean ? '#ffb03a' : '#fff0b0',
    });
  return part;
}

/** What is fired: a rod that stays in the barrel, and a fork that holds the car. */
function shell(detail: Detail): Part {
  const part = new Part();
  part.add('metal', new CylinderGeometry(0.42, 0.42, 5.7, pick(detail, 30, 17, 9)), {
    at: [0, 0, -5.2],
    turn: LYING,
    colour: PAINT.steel,
  });
  part.add('gold', new CylinderGeometry(0.55, 0.55, 0.22, pick(detail, 30, 17, 9)), {
    at: [0, 0, -2.32],
    turn: LYING,
    colour: PAINT.gold,
  });
  part.add('gloss', rounded([3.5, 0.3, 0.26], 0.08, detail), { at: [0, 0, -2.2], colour: BLUE });
  for (const side of [-1, 1]) {
    part.add('gloss', rounded([0.16, 0.3, 2.4], 0.06, detail), {
      at: [side * 1.64, 0, -1.1],
      colour: BLUE,
    });
    part.add('gold', new CylinderGeometry(0.24, 0.24, 0.24, pick(detail, 22, 13, 7)), {
      at: [side * 1.64, 0, 0],
      turn: [0, 0, Math.PI / 2],
      colour: PAINT.gold,
    });
    if (detail < 2)
      for (let light = 0; light < 6; light++)
        part.add('bulb', new SphereGeometry(0.05, 8, 6), {
          at: [side * 1.73, 0, -0.45 - light * 0.32],
          colour: PAINT.bulb,
        });
  }
  return part;
}

/** The car: two rows of four, one above the other, between a pair of star wheels. It faces +Z. */
function car(detail: Detail): Part {
  const part = new Part();
  part.add('gloss', rounded([2.62, 0.42, 0.74], 0.08, detail), {
    at: [0, -0.94, -0.6],
    colour: RED,
  });
  part.add('gloss', rounded([2.62, 0.16, 1.5], 0.06, detail), {
    at: [0, -1.12, 0.05],
    colour: RED,
  });
  part.add('gloss', rounded([2.62, 0.72, 0.12], 0.05, detail), {
    at: [0, -0.32, -0.94],
    colour: RED,
  });
  part.add('gold', rounded([2.66, 0.08, 0.18], 0.03, detail), {
    at: [0, 0.06, -0.94],
    colour: PAINT.gold,
  });
  if (detail < 2)
    for (const x of [-0.93, -0.31, 0.31, 0.93])
      part.add('gold', star(5, 0.23, 0.1, 0.04), {
        at: [x, -0.36, -1.0],
        turn: [0, Math.PI, 0],
        colour: PAINT.gold,
      });
  for (const side of [-1, 1]) {
    const wheel = new Part();
    wheel.add(
      'gloss',
      new TorusGeometry(1.42, 0.08, pick(detail, 9, 6, 4), pick(detail, 52, 26, 14)),
      { colour: CREAM },
    );
    around(5, (angle) =>
      bar(
        wheel,
        'metal',
        [0, 0, 0],
        [Math.sin(angle + 0.63) * 1.42, Math.cos(angle + 0.63) * 1.42, 0],
        0.04,
        PAINT.steel,
        detail,
      ),
    );
    wheel.add('gold', star(5, 0.62, 0.27, 0.07), { at: [0, 0, -0.02], colour: PAINT.gold });
    if (detail < 2)
      around(15, (angle) =>
        wheel.add('bulb', new SphereGeometry(0.05, 8, 6), {
          at: [Math.sin(angle) * 1.42, Math.cos(angle) * 1.42, 0.08],
          colour: PAINT.bulb,
        }),
      );
    part.join(wheel, { at: [side * 1.38, 0, 0], turn: [0, (side * Math.PI) / 2, 0] });
    part.add('metal', new CylinderGeometry(0.11, 0.11, 0.3, pick(detail, 16, 10, 6)), {
      at: [side * 1.48, 0, 0],
      turn: [0, 0, Math.PI / 2],
      colour: PAINT.steel,
    });
  }
  for (let seat = 0; seat < 4; seat++) {
    const look = {
      shell: seat % 2 ? BLUE : '#e9a62b',
      pad: CREAM,
      trim: RED,
      bar: 'harness',
      high: 0.94,
    } as const;
    put(part, chair(look, detail), [(seat - 1.5) * 0.62, -0.62, -0.52] as Point, Math.PI);
    put(
      part,
      chair({ ...look, shell: seat % 2 ? '#e9a62b' : BLUE }, detail),
      [(seat - 1.5) * 0.62, -0.92, 0.42] as Point,
      Math.PI,
    );
  }
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  mount: mount(detail),
  barrel: barrel(detail),
  shell: shell(detail),
  car: car(detail),
})) satisfies ModelSource;
