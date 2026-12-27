import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { cutout, polygon, soft } from '../kit/buildings.ts';
import { PAINT, bar, flag, lathe, planks, railings, rounded, sheet } from '../kit/fairground.ts';
import { lettering } from '../kit/letters.ts';
import {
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
import { bear } from '../kit/sweets.ts';
import { bunting, flowerBed, turned } from '../kit/thrills.ts';

/** The top of the board, the deck, and the bell, as in the Ride's definition. */
const BOARD = 13.9;
const DECK = 0.45;
const BELL = 15.55;
const CREAM = '#fbf0d2';
const RED = '#c9282d';
const NAVY = '#22406e';
/** How hard you hit it: a colour and a word for each part of the board, from the bottom. */
const ZONES = [
  ['#3f7fc4', 'WEAK', 0.42],
  ['#3f9e62', 'NICE', 0.46],
  ['#f0b32c', 'STRONG', 0.31],
  ['#ea7a24', 'MIGHTY', 0.31],
  ['#cf2f2f', 'CHAMP', 0.33],
] as const;

/** Half the width of the board at a height. It narrows a little towards the bell. */
const half = (y: number): number => 1.5 - (y / BOARD) * 0.42;

/** The board that the puck climbs, painted in bands, with a groove and two rails up the middle. */
function board(part: Part, detail: Detail): void {
  const bottom = 0.5;
  const tall = (BOARD - bottom) / ZONES.length;
  ZONES.forEach(([colour, word, high], index) => {
    const [low, top] = [bottom + index * tall, bottom + (index + 1) * tall];
    const face = polygon([
      [-half(low), low],
      [half(low), low],
      [half(top), top],
      [-half(top), top],
    ]);
    part.add('gloss', cutout(face, 0.3, detail), { at: [0, 0, -0.42], colour });
    part.add('gloss', rounded([half(low) * 2 + 0.16, 0.12, 0.44], 0.03, detail), {
      at: [0, low, -0.27],
      colour: PAINT.gold,
    });
    if (detail === 2) return;
    // The words stand on their sides, one up each edge, so that the puck never hides them.
    for (const side of [-1, 1]) {
      part.join(
        lettering(
          word,
          { high: high * 0.95, colour: CREAM, material: 'gloss', deep: 0.05 },
          detail,
        ),
        {
          at: [side * ((0.55 + half(top)) / 2 - (high * 0.95) / 2), (low + top) / 2, -0.12],
          turn: [0, 0, side > 0 ? -Math.PI / 2 : Math.PI / 2],
        },
      );
    }
    // Marks to measure by, like a ruler.
    for (let mark = 1; mark < 8; mark++) {
      const y = low + (mark * tall) / 8;
      for (const side of [-1, 1]) {
        part.add('gloss', soft([mark === 4 ? 0.2 : 0.12, 0.045, 0.03], 0.01, 2), {
          at: [side * 0.42, y, -0.11],
          colour: CREAM,
        });
      }
    }
  });
  for (const side of [-1, 1]) {
    // A frame down each side with bulbs all the way.
    const [low, top]: [Point, Point] = [
      [side * (half(0) + 0.06), 0.1, -0.27],
      [side * (half(BOARD) + 0.06), BOARD + 0.25, -0.27],
    ];
    bar(part, 'gloss', low, top, 0.17, CREAM, detail);
    bulbLine(part, [low[0], 0.7, -0.07], [top[0], BOARD, -0.07], 46, 0.065, detail);
    // Legs behind, that hold it up.
    bar(part, 'wood', [side * 1.7, 0.05, -3.4], [side * 1.0, 9.6, -0.5], 0.13, '#8a5a34', detail);
    bar(part, 'wood', [side * 1.62, 1.2, -3.2], [side * 1.45, 1.2, -0.5], 0.08, '#8a5a34', detail);
    bar(
      part,
      'metal',
      [side * 0.24, 0.45, 0.14],
      [side * 0.24, BOARD, 0.14],
      0.05,
      '#d3d9dd',
      detail === 0 ? 1 : detail,
    );
  }
  bar(part, 'wood', [-1.5, 3.6, -2.45], [1.5, 3.6, -2.45], 0.08, '#8a5a34', detail);
  part.add('metal', soft([0.8, BOARD - 0.5, 0.06], 0.02, 2), {
    at: [0, BOARD / 2 + 0.25, -0.1],
    colour: '#39424c',
  });
  for (let y = 1.5; y < BOARD && detail < 2; y += 1.5)
    part.box('metal', [0.6, 0.08, 0.2], { at: [0, y, 0.0], colour: '#8d959c' });
}

/** The frame at the top that the bell swings in. */
function crown(part: Part, detail: Detail): void {
  part.add('gloss', rounded([3.0, 0.32, 0.7], 0.06, detail), {
    at: [0, BOARD + 0.12, -0.27],
    colour: RED,
  });
  for (const side of [-1, 1]) {
    bar(
      part,
      'gloss',
      [side * 1.32, BOARD + 0.2, -0.2],
      [side * 1.32, BELL + 0.95, 0.35],
      0.12,
      CREAM,
      detail,
    );
    part.add('gold', new SphereGeometry(0.19, pick(detail, 16, 9, 6), pick(detail, 12, 7, 4)), {
      at: [side * 1.32, BELL + 1.0, 0.37],
      colour: PAINT.gold,
    });
  }
  bar(part, 'metal', [-1.3, BELL + 0.72, 0.3], [1.3, BELL + 0.72, 0.3], 0.07, PAINT.steel, detail);
  // A fan of rays behind the bell, like a rising sun.
  for (let ray = 0; ray < 9; ray++) {
    const angle = (ray / 8 - 0.5) * 2.5;
    const own = new Part();
    own.add(
      'gloss',
      cutout(
        polygon([
          [-0.1, 0.9],
          [0.1, 0.9],
          [0.24, ray % 2 ? 1.9 : 2.3],
          [0, ray % 2 ? 2.15 : 2.6],
          [-0.24, ray % 2 ? 1.9 : 2.3],
        ]),
        0.08,
        detail,
      ),
      { colour: ray % 2 ? RED : PAINT.yellow },
    );
    if (detail < 2)
      own.add('bulb', new SphereGeometry(0.07, 8, 6), {
        at: [0, ray % 2 ? 1.75 : 2.15, 0.1],
        colour: PAINT.bulb,
      });
    part.join(own, { at: [0, BELL - 0.1, -0.35], turn: [0, 0, -angle] });
  }
  part.add('gold', star(5, 0.4, 0.17, 0.12), { at: [0, BOARD + 0.12, 0.1], colour: PAINT.gold });
}

/** A round stall roof in stripes, over shelves of prizes. */
function prizes(detail: Detail): Part {
  const part = new Part();
  part.add('gloss', rounded([2.3, 0.9, 1.0], 0.05, detail), { at: [0, 0.5, 0.35], colour: RED });
  for (let panel = 0; panel < pick(detail, 5, 5, 0); panel++) {
    part.add('gloss', soft([0.36, 0.62, 0.05], 0.02, detail), {
      at: [-0.88 + panel * 0.44, 0.5, 0.86],
      colour: CREAM,
    });
    part.add('gold', star(5, 0.12, 0.05, 0.03), {
      at: [-0.88 + panel * 0.44, 0.5, 0.9],
      colour: PAINT.gold,
    });
  }
  part.add('wood', rounded([2.5, 0.09, 1.2], 0.03, detail), {
    at: [0, 0.98, 0.35],
    colour: PAINT.pine,
  });
  part.add('gloss', rounded([2.3, 2.3, 0.1], 0.03, detail), { at: [0, 1.2, -0.75], colour: NAVY });
  for (const x of [-1.15, 1.15])
    for (const z of [-0.75, 0.85])
      bar(part, 'gloss', [x, 0.05, z], [x, 2.45, z], 0.05, CREAM, detail);
  for (const y of [1.35, 1.95])
    part.box('wood', [2.2, 0.05, 0.35], { at: [0, y - 0.03, -0.55], colour: PAINT.pine });
  ['#e88a34', '#8a5a3a', '#e36f9b', '#5b8fd0', '#8a5a3a', '#6bb06a', '#e8c13a', '#e36f9b'].forEach(
    (colour, index) => {
      if (detail === 2) return;
      const own = new Part();
      bear(own, colour, 1);
      part.join(own, {
        at: [-0.8 + (index % 4) * 0.53, index < 4 ? 1.35 : 1.95, -0.52],
        size: 0.42,
      });
    },
  );
  // The awning.
  const stripes = pick(detail, 12, 12, 2);
  for (let stripe = 0; stripe < stripes; stripe++) {
    part.add(
      'cloth',
      sheet(
        1,
        pick(detail, 6, 3, 1),
        (u, v) => {
          const x = ((stripe + u) / stripes - 0.5) * 2.7;
          return [x, 2.95 - v * 0.62 - Math.sin(v * Math.PI) * 0.08, -0.85 + v * 2.05];
        },
        true,
      ),
      { colour: stripe % 2 ? CREAM : RED },
    );
    part.add(
      'cloth',
      new CylinderGeometry(1.35 / stripes, 1.35 / stripes, 0.03, pick(detail, 12, 8, 4)),
      {
        at: [((stripe + 0.5) / stripes - 0.5) * 2.7, 2.33, 1.2],
        turn: [Math.PI / 2, 0, 0],
        size: [1, 1, 1.5],
        colour: stripe % 2 ? CREAM : RED,
      },
    );
  }
  part.add(
    'cloth',
    sheet(1, 1, (u, v) => [(u - 0.5) * 2.7, 2.93 - v * 0.62, -0.85 + v * 2.05]),
    { colour: '#d8c8a4' },
  );
  return part;
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 4, depth: 3, doors: [-4.5, 4.5], paving: '#b9a888', edge: '#e9dcc0', paths: 0.5 },
    detail,
  );
  // A star painted on the ground, and the deck where people get on.
  planks(part, [0, DECK, 1.55], [6.9, 2.3], PAINT.pine, detail);
  part.box('gloss', [6.96, DECK - 0.1, 2.24], { at: [0, DECK / 2 - 0.02, 1.55], colour: RED });
  for (let panel = 0; panel < pick(detail, 13, 13, 0); panel++) {
    part.add('gloss', soft([0.4, 0.24, 0.05], 0.02, detail), {
      at: [(panel - 6) * 0.52, 0.22, 2.68],
      colour: panel % 2 ? CREAM : PAINT.yellow,
    });
  }
  bulbLine(part, [-3.45, DECK + 0.0, 2.74], [3.45, DECK, 2.74], 34, 0.04, detail);
  for (const side of [-1, 1]) {
    const own = new Part();
    stairs(own, { x: 0, front: 1.15, back: 0.3, top: DECK, width: 1.4 }, PAINT.oak, detail);
    // The steps go up to the ends of the deck, from outside.
    put(part, own, [side * 3.18, 0, 1.75], (side * Math.PI) / 2);
  }
  railings(
    part,
    [
      [
        [-3.38, DECK, 2.6],
        [3.38, DECK, 2.6],
      ],
    ],
    detail,
  );
  board(part, detail);
  crown(part, detail);
  // The pad that the hammer comes down on.
  turned(
    part,
    'metal',
    [
      [0.6, 0.05],
      [0.6, 0.3],
      [0.5, 0.36],
      [0, 0.38],
    ],
    PAINT.iron,
    detail,
    { sides: 28 },
  );
  const pad = new Part();
  turned(
    pad,
    'gloss',
    [
      [0.52, 0.05],
      [0.52, 0.45],
      [0.44, 0.52],
      [0, 0.54],
    ],
    RED,
    detail,
    { sides: 28, hoops: [[0.52, 0.32]] },
  );
  pad.add('gold', star(5, 0.28, 0.12, 0.03), {
    at: [0, 0.54, 0],
    turn: [-Math.PI / 2, 0, 0],
    colour: PAINT.gold,
  });
  part.join(pad, { at: [2.35, 0.03, -1.75] });
  // The block that the hammer is hinged to.
  for (const z of [-0.32, 0.32])
    part.add('gloss', rounded([0.5, 0.75, 0.16], 0.05, detail), {
      at: [5.0, 0.42, -1.75 + z],
      colour: NAVY,
    });
  put(part, prizes(detail), [-4.05, 0.06, -2.55], 0.35);
  flowerBed(
    part,
    [1.0, 0.05, 3.42],
    [2.7, 0.62],
    '#d8c5a2',
    ['#e8433c', '#f6c637', '#ffffff'],
    detail,
  );
  flowerBed(
    part,
    [-1.9, 0.05, 3.42],
    [2.7, 0.62],
    '#d8c5a2',
    ['#e8433c', '#f6c637', '#ffffff'],
    detail,
  );
  flag(part, [5.2, 0.08, 3.3], 3.4, PAINT.blue, detail);
  flag(part, [-5.2, 0.08, 3.3], 3.4, RED, detail);
  for (const side of [-1, 1]) {
    bunting(
      part,
      [side * 5.2, 3.3, 3.3],
      [side * 1.4, 9.4, -0.2],
      [RED, PAINT.yellow, PAINT.blue, CREAM],
      detail,
      0.5,
    );
    bunting(
      part,
      [side * 5.2, 3.3, 3.3],
      [side * 5.2, 1.1, -3.8],
      [RED, PAINT.yellow, PAINT.blue, CREAM],
      detail,
      0.2,
    );
  }
  return part;
}

/** The puck: a great red disc on a trolley, with a bench of eight in front of it. */
function carriage(detail: Detail): Part {
  const part = new Part();
  part.add('metal', rounded([0.86, 1.5, 0.22], 0.05, detail), {
    at: [0, 0.7, 0.36],
    colour: PAINT.iron,
  });
  for (const x of [-0.24, 0.24])
    for (const y of [0.1, 1.3])
      part.add('metal', new CylinderGeometry(0.11, 0.11, 0.1, pick(detail, 12, 8, 5)), {
        at: [x, y, 0.27],
        turn: [0, 0, Math.PI / 2],
        colour: PAINT.steel,
      });
  const disc = new Part();
  turned(
    disc,
    'gloss',
    [
      [0, 0],
      [1.02, 0],
      [1.1, 0.06],
      [1.1, 0.24],
      [1.02, 0.3],
      [0.86, 0.3],
      [0.82, 0.26],
      [0, 0.26],
    ],
    RED,
    detail,
    {
      sides: 44,
      hoops: [
        [1.1, 0.15],
        [0.84, 0.29],
      ],
    },
  );
  bulbRing(disc, 0.96, 0.31, 24, 0.045, detail);
  disc.add('gold', star(5, 0.66, 0.28, 0.07), {
    at: [0, 0.26, 0],
    turn: [-Math.PI / 2, 0, 0],
    colour: PAINT.gold,
  });
  part.join(disc, { at: [0, 1.32, 0.48], turn: [Math.PI / 2, 0, 0] });
  // The pin on top goes past the end of the board, up to the bell.
  bar(part, 'gold', [0, 2.3, 0.62], [0, 3.3, 0.62], 0.07, PAINT.gold, detail);
  part.add('gold', new SphereGeometry(0.14, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
    at: [0, 3.36, 0.62],
    colour: PAINT.gold,
  });
  part.box('wood', [5.1, 0.12, 0.6], { at: [0, -0.2, 1.12], colour: PAINT.oak });
  part.box('gloss', [5.1, 0.7, 0.08], { at: [0, 0.18, 0.74], colour: NAVY });
  for (let seat = 0; seat < 8; seat++) {
    put(
      part,
      chair(
        {
          shell: seat % 2 ? PAINT.yellow : RED,
          pad: seat % 2 ? RED : CREAM,
          trim: NAVY,
          bar: 'harness',
          high: 0.98,
        },
        detail,
      ),
      [(seat - 3.5) * 0.62, 0, 1.15],
      Math.PI,
    );
  }
  for (const side of [-1, 1]) {
    part.add('gloss', rounded([0.1, 0.72, 0.86], 0.04, detail), {
      at: [side * 2.57, 0.1, 1.08],
      colour: NAVY,
    });
    if (detail < 2)
      part.add('gold', star(5, 0.22, 0.09, 0.04), {
        at: [side * 2.62, 0.12, 1.08],
        turn: [0, (side * Math.PI) / 2, 0],
        colour: PAINT.gold,
      });
    bar(part, 'metal', [side * 0.4, 1.2, 0.42], [side * 2.4, 0.5, 0.72], 0.05, PAINT.steel, detail);
  }
  bulbLine(part, [-2.5, -0.2, 1.44], [2.5, -0.2, 1.44], 26, 0.04, detail);
  return part;
}

/** The bell hangs from its own middle at the top, and faces the front. */
function bell(detail: Detail): Part {
  const part = new Part();
  turned(
    part,
    'gold',
    [
      [0, 0.02],
      [0.16, 0],
      [0.3, -0.08],
      [0.46, -0.36],
      [0.56, -0.8],
      [0.72, -1.12],
      [0.98, -1.34],
      [1.02, -1.42],
      [0.95, -1.44],
      [0.66, -1.16],
      [0.42, -0.7],
      [0, -0.3],
    ],
    PAINT.gold,
    detail,
    {
      sides: 52,
      hoops: [
        [0.5, -0.5],
        [0.72, -1.1],
      ],
      hoop: '#b8862c',
      thick: 0.03,
    },
  );
  part.add('metal', new CylinderGeometry(0.17, 0.17, 0.4, pick(detail, 16, 9, 6)), {
    at: [0, 0.02, 0],
    turn: [0, 0, Math.PI / 2],
    colour: PAINT.iron,
  });
  bar(part, 'metal', [0, -0.4, 0], [0, -1.2, 0], 0.04, PAINT.iron, detail);
  part.add('metal', new SphereGeometry(0.15, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
    at: [0, -1.26, 0],
    colour: PAINT.iron,
  });
  return part;
}

/** A hammer for a giant, hinged at the foot of its handle and standing upright. */
function hammer(detail: Detail): Part {
  const part = new Part();
  part.add('metal', new CylinderGeometry(0.13, 0.13, 0.86, pick(detail, 16, 9, 6)), {
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.steel,
  });
  part.add(
    'wood',
    lathe(
      [
        [0.1, -0.1],
        [0.13, 0.1],
        [0.11, 1.4],
        [0.12, 2.75],
      ],
      pick(detail, 18, 10, 6),
    ),
    { colour: '#b07a44' },
  );
  if (detail < 2)
    for (let wrap = 0; wrap < 9; wrap++)
      part.add('cloth', new TorusGeometry(0.125, 0.03, 5, pick(detail, 16, 9, 6)), {
        at: [0, 0.35 + wrap * 0.058, 0],
        turn: [Math.PI / 2, 0, 0],
        colour: RED,
      });
  const head = new Part();
  turned(
    head,
    'wood',
    [
      [0, -0.85],
      [0.42, -0.85],
      [0.47, -0.8],
      [0.47, -0.56],
      [0.42, -0.5],
      [0.42, 0.5],
      [0.47, 0.56],
      [0.47, 0.8],
      [0.42, 0.85],
      [0, 0.85],
    ],
    (_, y) => (Math.abs(y) > 0.53 ? '#8f2a26' : '#c08a50'),
    detail,
    {
      sides: 32,
      hoops: [
        [0.475, 0.68],
        [0.475, -0.68],
        [0.43, 0.18],
        [0.43, -0.18],
      ],
    },
  );
  part.join(head, { at: [0, 2.7, 0], turn: [0, 0, Math.PI / 2] });
  around(detail === 2 ? 0 : 2, (angle) => {
    part.add('gold', star(5, 0.24, 0.1, 0.05), {
      at: [0, 2.7, round(angle, 0.44, 0)[2]],
      turn: [0, angle, 0],
      colour: PAINT.gold,
    });
  });
  part.add('gold', new SphereGeometry(0.12, 12, 8), { at: [0, 3.2, 0], colour: PAINT.gold });
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  bell: bell(detail),
  hammer: hammer(detail),
  carriage: carriage(detail),
})) satisfies ModelSource;
