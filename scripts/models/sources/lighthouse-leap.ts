import { Color, ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { cutout, polygon, soft, tiles } from '../kit/buildings.ts';
import {
  PAINT,
  bar,
  barrel,
  lathe,
  planks,
  railings,
  rounded,
  sheet,
  tube,
} from '../kit/fairground.ts';
import { rock } from '../kit/landscape.ts';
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
  round,
  shadedApart,
  stairs,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { puffin } from '../kit/puffin.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import { arc, nameBoard, porthole, turned } from '../kit/thrills.ts';

/** The top of the rails, as in the Ride's definition. The gallery starts just above. */
const RAILS = 19.4;
const JETTY = 0.5;
const SEA = 0.26;
const RED = '#c8322b';
const WHITE = '#f6f1e4';
const ORANGE = '#ee6a24';
const NAVY = '#24476b';

/** How wide the lighthouse is at a height. It stays inside the 1.5 m that the boat needs. */
const wide = (y: number): number => 1.02 + 0.4 * (1 - y / RAILS) ** 1.7;

function sea(part: Part, detail: Detail): void {
  const [across, along] = [pick(detail, 74, 36, 8), pick(detail, 58, 28, 6)];
  const height = (x: number, z: number) =>
    SEA + Math.sin(x * 1.3 + z * 0.9) * 0.055 + Math.sin(z * 2.1 - x * 0.8 + 1) * 0.045;
  part.add(
    'gloss',
    sheet(across, along, (u, v) => {
      const [x, z] = [(u - 0.5) * 13.7, -5.4 + (1 - v) * 9.35];
      return [x, height(x, z), z];
    }),
    {
      colour: (x, y, z) => {
        const shore = Math.hypot(x * 0.9, z + 0.6) + Math.sin(x * 3 + z * 2) * 0.18;
        const share = Math.min(1, Math.max(0, (shore - 2.9) / 1.7));
        const paint = new Color('#e4f3f1').lerp(new Color('#2f7f97'), share ** 0.6);
        return paint.lerp(new Color('#a8dcdd'), Math.min(1, Math.max(0, (y - SEA) / 0.13)));
      },
    },
  );
}

/** The lighthouse, with its lamp room, balcony and red dome. */
function lighthouse(part: Part, detail: Detail): void {
  const sides = pick(detail, 48, 24, 12);
  const bands = 7;
  for (let band = 0; band < bands; band++) {
    const [low, high] = [
      0.6 + (band * (RAILS - 0.6)) / bands,
      0.6 + ((band + 1) * (RAILS - 0.6)) / bands,
    ];
    const rows = pick(detail, 5, 2, 1);
    part.add(
      'gloss',
      lathe(
        Array.from({ length: rows + 1 }, (_, row) => {
          const y = low + ((high - low) * row) / rows;
          return [wide(y), y] as const;
        }),
        sides,
      ),
      { colour: band % 2 ? RED : WHITE },
    );
  }
  turned(
    part,
    'matte',
    [
      [1.46, 0.2],
      [1.46, 0.75],
      [1.4, 0.85],
    ],
    '#b9b1a0',
    detail,
    { sides: 40 },
  );
  // Two steel rails up the front, held clear of the wall.
  for (const x of [-0.55, 0.55]) {
    bar(
      part,
      'metal',
      [x, 0.4, 1.42],
      [x, RAILS, 1.42],
      0.055,
      '#c3cad0',
      detail === 0 ? 1 : detail,
    );
    for (let y = 1.4; y < RAILS && detail < 2; y += 1.5) {
      bar(part, 'metal', [x, y, wide(y) - 0.35], [x, y, 1.42], 0.035, '#8d959c', 2);
    }
    bulbLine(part, [x * 1.2, 1, 1.4], [x * 1.2, RAILS - 0.3, 1.4], 40, 0.045, detail);
  }
  // Windows up the sides, following the stairs inside.
  for (let index = 0; index < 6; index++) {
    const y = 2.4 + index * 2.75;
    const angle = (index % 2 ? 1.35 : -1.35) + index * 0.12;
    const own = new Part();
    own.add('matte', soft([0.62, 0.95, 0.12], 0.04, detail), { colour: '#d9cfb8' });
    own.add('bulb', soft([0.4, 0.7, 0.16], 0.03, detail), { colour: '#ffd98c' });
    if (detail === 0) {
      own.add('gloss', soft([0.05, 0.7, 0.19], 0.01, detail), { colour: WHITE });
      own.add('gloss', soft([0.4, 0.05, 0.19], 0.01, detail), { colour: WHITE });
    }
    part.join(own, { at: round(angle, wide(y), y), turn: [0, angle, 0] });
  }
  // Corbels, the balcony, and the lamp room.
  const top = RAILS + 0.05;
  turned(
    part,
    'matte',
    [
      [1.02, top - 0.05],
      [1.2, top + 0.25],
      [1.75, top + 0.6],
      [2.15, top + 0.72],
      [2.15, top + 0.95],
      [0.8, top + 0.95],
    ],
    '#d9d2c0',
    detail,
    { sides: 40, hoops: [[2.16, top + 0.84]] },
  );
  around(pick(detail, 16, 8, 0), (angle) => {
    part.add('matte', soft([0.14, 0.5, 0.62], 0.03, detail), {
      at: round(angle, 1.5, top + 0.42),
      turn: [-0.5, angle, 0],
      colour: '#c5bda9',
    });
  });
  const deck = top + 0.95;
  railings(part, [arc(0, TURN, pick(detail, 16, 12, 8), 2.04, deck)], detail === 0 ? 1 : detail);
  bulbRing(part, 2.19, top + 0.84, 36, 0.055, detail);
  turned(
    part,
    'gloss',
    [
      [1.02, deck],
      [1.02, deck + 0.55],
      [1.1, deck + 0.6],
      [1.1, deck + 0.68],
      [0.3, deck + 0.7],
    ],
    RED,
    detail,
    { sides: 32 },
  );
  part.add('glass', new CylinderGeometry(0.98, 0.98, 1.5, sides, 1, true), {
    at: [0, deck + 1.43, 0],
    colour: '#cfe8ee',
  });
  around(8, (angle) => {
    const at = round(angle, 1, 0);
    bar(
      part,
      'gloss',
      [at[0], deck + 0.66, at[2]],
      [at[0], deck + 2.2, at[2]],
      0.035,
      WHITE,
      detail === 0 ? 1 : 2,
    );
  });
  hoopAt(part, 'gloss', 1.0, 0.03, deck + 1.43, WHITE, detail === 0 ? 1 : detail);
  turned(
    part,
    'gloss',
    [
      [0, deck + 2.16],
      [1.3, deck + 2.16],
      [1.32, deck + 2.26],
      [1.14, deck + 2.62],
      [0.82, deck + 3.02],
      [0.4, deck + 3.28],
      [0.2, deck + 3.34],
      [0.2, deck + 3.55],
      [0, deck + 3.6],
    ],
    RED,
    detail,
    { sides: 32, hoops: [[1.32, deck + 2.21]] },
  );
  part.add('gold', new SphereGeometry(0.2, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
    at: [0, deck + 3.72, 0],
    colour: PAINT.gold,
  });
  // A weathervane in the shape of a fish.
  bar(part, 'metal', [0, deck + 3.7, 0], [0, deck + 5.0, 0], 0.03, PAINT.iron, detail);
  if (detail < 2) {
    for (const angle of [0, TURN / 4]) {
      const [x, , z] = round(angle, 0.4, 0);
      bar(part, 'gold', [-x, deck + 4.2, -z], [x, deck + 4.2, z], 0.02, PAINT.gold, 1);
    }
    part.add('gold', new SphereGeometry(0.3, 14, 9), {
      at: [0.05, deck + 4.75, 0],
      size: [1.35, 0.6, 0.22],
      colour: PAINT.gold,
    });
    part.add('gold', new ConeGeometry(0.26, 0.36, 3), {
      at: [-0.45, deck + 4.75, 0],
      turn: [0, 0, -Math.PI / 2],
      size: [1, 1, 0.25],
      colour: PAINT.gold,
    });
  }
}

/** A little house for the keeper, up on the rocks. */
function cottage(detail: Detail): Part {
  const part = new Part();
  part.add('matte', rounded([2.2, 1.25, 1.7], 0.04, detail), { at: [0, 0.62, 0], colour: WHITE });
  for (const side of [-1, 1]) {
    const left = side * -1.25;
    tiles(
      part,
      {
        eave: [
          [left, 1.15, side * 1.02],
          [-left, 1.15, side * 1.02],
        ],
        ridge: [
          [left, 2.05, 0],
          [-left, 2.05, 0],
        ],
        rows: 5,
        tile: 0.26,
        material: 'matte',
        colour: '#4c5c6b',
        round: false,
      },
      detail,
    );
    // The end walls go up to the ridge.
    part.add(
      'matte',
      cutout(
        polygon([
          [-0.85, 1.2],
          [0.85, 1.2],
          [0, 1.93],
        ]),
        0.08,
        detail,
      ),
      {
        at: [side * 1.06 - 0.04, 0, 0],
        turn: [0, Math.PI / 2, 0],
        colour: WHITE,
      },
    );
    part.add('bulb', soft([0.4, 0.46, 0.06], 0.02, detail), {
      at: [side * 0.62, 0.75, 0.84],
      colour: '#ffd98c',
    });
    if (detail < 2)
      part.add('gloss', soft([0.52, 0.07, 0.16], 0.02, detail), {
        at: [side * 0.62, 0.48, 0.88],
        colour: NAVY,
      });
  }
  part.add('gloss', soft([0.44, 0.86, 0.07], 0.02, detail), { at: [0, 0.45, 0.84], colour: NAVY });
  part.add('matte', rounded([0.34, 0.8, 0.34], 0.03, detail), {
    at: [0.72, 2.05, -0.1],
    colour: '#a5584a',
  });
  return part;
}

/** A grey seal that lies on the rocks with its head up. It looks along +Z. */
function seal(part: Part, at: Point, turn: number, size: number, detail: Detail): void {
  const own = new Part();
  const form = blend(
    0.12,
    egg([0, 0.2, -0.1], [0.24, 0.21, 0.5]),
    limb([0, 0.25, 0.2], [0, 0.56, 0.42], 0.19, 0.15),
    ball([0, 0.62, 0.47], 0.16),
    egg([0, 0.57, 0.62], [0.09, 0.07, 0.08]),
    limb([0, 0.13, -0.5], [0, 0.18, -0.85], 0.11, 0.06),
    mirrored(limb([0.16, 0.12, 0.18], [0.36, 0.04, 0.2], 0.06, 0.05)),
    mirrored(limb([0.02, 0.17, -0.82], [0.16, 0.24, -1.0], 0.05, 0.035)),
  );
  own.add(
    'gloss',
    sculpt(
      form,
      [-0.5, -0.08, -1.15],
      [0.5, 0.9, 0.85],
      pick(detail, 0.05, 0.09, 0.2),
      (x, y, z) =>
        y < 0.16 ? '#c9c4b8' : Math.sin(x * 21) * Math.cos(z * 17) > 0.55 ? '#686e75' : '#868d94',
    ),
  );
  if (detail < 2) {
    for (const [x, y, z, r] of [
      [-0.075, 0.68, 0.6, 0.026],
      [0.075, 0.68, 0.6, 0.026],
      [0, 0.6, 0.7, 0.028],
    ] as const)
      own.add('gloss', new SphereGeometry(r, 8, 6), { at: [x, y, z], colour: '#15171a' });
  }
  part.join(own, { at, turn: [0, turn, 0], size });
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 5, depth: 4, doors: [-3, 3], paving: '#d8c394', edge: '#efe6cf', paths: 0.5 },
    detail,
  );
  sea(part, detail);
  lighthouse(part, detail);
  // Rocks all round the foot of it, except where the boat comes down.
  for (const [x, y, z, a, b, c] of [
    [-1.9, 0.25, 0.3, 0.8, 0.6, 0.7],
    [1.95, 0.25, 0.2, 0.85, 0.65, 0.7],
    [-2.4, 0.3, -0.9, 1.1, 0.9, 1.0],
    [2.4, 0.3, -1.0, 1.05, 0.8, 1.0],
    [-1.2, 0.3, -1.9, 1.1, 0.9, 0.9],
    [1.1, 0.3, -2.0, 1.1, 0.8, 0.9],
    [-3.7, 0.3, -2.3, 1.5, 1.2, 1.4],
    [-4.9, 0.2, -3.2, 1.2, 1.0, 1.1],
    [-3.2, 0.3, -3.8, 1.3, 1.1, 1.1],
    [-2.0, 0.2, -3.1, 1.0, 0.7, 0.9],
    [3.5, 0.2, -2.2, 0.9, 0.6, 0.9],
    [4.9, 0.15, -3.7, 0.9, 0.7, 0.8],
    [5.8, 0.15, 0.8, 0.6, 0.5, 0.6],
    [-5.9, 0.15, 0.6, 0.6, 0.5, 0.65],
    [-5.2, 0.15, -1.5, 0.7, 0.4, 0.6],
    [3.4, 0.15, -4.4, 0.7, 0.5, 0.6],
  ] as const)
    rock(part, [x, y, z], [a, b, c], detail, ['#6f6a62', '#98917f']);
  part.add('matte', new CylinderGeometry(1.75, 2.1, 0.6, pick(detail, 14, 10, 7)), {
    at: [-3.9, 1.05, -3.0],
    colour: '#8d8675',
  });
  put(part, cottage(detail), [-3.9, 1.32, -3.0], 0.55);
  seal(part, [3.45, 0.62, -2.1], -0.5, 1, detail);
  puffin(part, [2.5, 0.95, -1.1], 2.6, 0.9, detail);
  puffin(part, [2.05, 0.78, 0.15], 3.4, 0.8, detail);
  puffin(part, [-2.35, 1.02, -0.85], 3.6, 0.9, detail);
  // A buoy that has come loose from the bay.
  const buoy = new Part();
  turned(
    buoy,
    'gloss',
    [
      [0, 0],
      [0.45, 0.05],
      [0.55, 0.3],
      [0.4, 0.42],
      [0.314, 0.79],
      [0.311, 0.8],
      [0.2, 1.3],
      [0, 1.32],
    ],
    (_, y) => (y > 0.795 ? WHITE : RED),
    detail,
    { sides: 20 },
  );
  buoy.add('bulb', new SphereGeometry(0.13, 10, 7), { at: [0, 1.44, 0], colour: '#ff9a7a' });
  part.join(buoy, { at: [4.9, 0.1, -1.0], turn: [0.12, 0, -0.16] });

  // The jetty, along the front.
  for (const x of [-3, 3])
    stairs(part, { x, front: 5.45, back: 5.0, top: JETTY, width: 1.6 }, '#8b6a48', detail);
  planks(part, [0, JETTY, 4.55], [9.4, 0.95], '#a98257', detail);
  for (const x of [-4.55, -2.75, -0.92, 0.92, 2.75, 4.55]) {
    for (const z of [4.16, 4.94]) {
      part.add('wood', new CylinderGeometry(0.1, 0.11, 0.62, pick(detail, 10, 7, 5)), {
        at: [x, 0.2, z],
        colour: '#6b5138',
      });
    }
  }
  railings(
    part,
    [
      [
        [-2.15, JETTY, 4.96],
        [2.15, JETTY, 4.96],
      ],
    ],
    detail,
  );
  nameBoard(
    part,
    'LEAP',
    {
      at: [0, 1.5, 5.06],
      high: 0.4,
      board: NAVY,
      trim: WHITE,
      colour: '#ffe5a0',
      material: 'bulb',
    },
    detail,
  );
  // Lobster pots, a barrel and a lifebelt at the ends of the jetty.
  barrel(part, [4.3, JETTY, 4.5], 0.75, detail);
  for (const [x, y] of [
    [-4.25, JETTY],
    [-4.2, JETTY + 0.36],
  ] as const) {
    part.add('wood', rounded([0.62, 0.07, 0.5], 0.02, detail), {
      at: [x, y + 0.04, 4.5],
      colour: '#7b5a3a',
    });
    for (let hoop = 0; hoop < pick(detail, 4, 3, 1); hoop++) {
      part.add('wood', new TorusGeometry(0.23, 0.022, 5, pick(detail, 12, 8, 5), Math.PI), {
        at: [x - 0.27 + hoop * 0.18, y + 0.06, 4.5],
        turn: [0, Math.PI / 2, 0],
        colour: '#a07c50',
      });
    }
    if (detail < 2)
      for (const angle of [0.5, 1.1, 1.57, 2.04, 2.64])
        bar(
          part,
          'wood',
          [x - 0.3, y + 0.06 + Math.sin(angle) * 0.23, 4.5 + Math.cos(angle) * 0.23],
          [x + 0.3, y + 0.06 + Math.sin(angle) * 0.23, 4.5 + Math.cos(angle) * 0.23],
          0.014,
          '#c9b48a',
          2,
        );
  }
  return part;
}

/** The lens that turns in the lamp room. */
function lamp(detail: Detail): Part {
  const part = new Part();
  part.add('bulb', new SphereGeometry(0.3, pick(detail, 18, 10, 6), pick(detail, 12, 7, 4)), {
    colour: '#fff3c4',
  });
  bar(part, 'metal', [0, -0.75, 0], [0, -0.25, 0], 0.16, PAINT.iron, detail);
  for (const side of [-1, 1]) {
    for (const [radius, z] of pick(detail, 1, 1, 0)
      ? ([
          [0.5, 0.42],
          [0.36, 0.5],
          [0.2, 0.55],
        ] as const)
      : ([] as const)) {
      part.add('gold', new TorusGeometry(radius, 0.035, 6, pick(detail, 28, 14, 8)), {
        at: [0, 0, side * z],
        colour: PAINT.gold,
      });
    }
    part.add('bulb', new CylinderGeometry(0.44, 0.44, 0.05, pick(detail, 24, 12, 8)), {
      at: [0, 0, side * 0.42],
      turn: LYING,
      colour: '#fff6d2',
    });
  }
  return part;
}

/** The lifeboat, side on to the jetty, hung from two davits on a trolley that climbs the rails. */
function carriage(detail: Detail): Part {
  const part = new Part();
  const [length, beam, middle] = [3.15, 1.12, 2.82];
  const boat = new Part();
  // One side at a time, from the keel up to the edge.
  const skin =
    (out: number, low: number, high: number) =>
    (side: number) =>
    (u: number, v: number): Point => {
      const t = u * 2 - 1;
      const full = (1 - Math.abs(t) ** 2.6) ** 0.62;
      const edge = 0.08 + 0.36 * Math.abs(t) ** 2.4;
      const keel = -0.62 + 0.5 * Math.abs(t) ** 5;
      const up = low + (high - low) * v;
      return [
        t * (length + out + up * 0.12),
        keel + (edge - keel) * up,
        side * (beam + out) * full * Math.sin(Math.min(1, up * 1.06 + 0.02) * Math.PI * 0.5) ** 0.7,
      ];
    };
  const [across, along] = [pick(detail, 44, 22, 10), pick(detail, 9, 5, 2)];
  for (const side of [-1, 1]) {
    boat.add('gloss', sheet(across, along, skin(0, 0, 0.62)(side), side < 0), { colour: ORANGE });
    boat.add('gloss', sheet(across, pick(detail, 4, 2, 1), skin(0.004, 0.62, 1)(side), side < 0), {
      colour: NAVY,
    });
    boat.add('wood', sheet(across, along, skin(-0.05, 0, 1)(side), side > 0), {
      colour: '#b98d5a',
    });
    const edge = Array.from(
      { length: pick(detail, 19, 11, 7) },
      (_, index, all = pick(detail, 18, 10, 6)) => skin(-0.02, 0, 1)(side)(index / all, 1),
    );
    boat.add('gloss', tube(edge, 0.06, detail === 0 ? 1 : 2), { colour: WHITE });
    if (detail < 2) {
      // Grab ropes that loop along the side.
      for (let loop = 0; loop < 7; loop++) {
        const place = (share: number, drop: number): Point => {
          const [x, y, z] = skin(0.03, 0, 1)(side)(0.17 + (loop + share) * 0.094, 0.93);
          return [x, y - drop, z];
        };
        boat.add(
          'cloth',
          tube(
            [place(0, 0), place(0.25, 0.1), place(0.5, 0.14), place(0.75, 0.1), place(1, 0)],
            0.018,
            2,
          ),
          { colour: WHITE },
        );
      }
    }
  }
  boat.box('wood', [5.2, 0.05, 1.5], { at: [0, -0.4, 0], colour: '#a67c4d' });
  part.join(boat, { at: [0, 0, middle] });
  for (let index = 0; index < pick(detail, 24, 12, 0); index++) {
    const [x, y, z] = skin(0.04, 0, 1)(1)(0.1 + (index / (pick(detail, 24, 12, 2) - 1)) * 0.8, 0.8);
    part.add('bulb', new SphereGeometry(0.045, 7, 5), {
      at: [x, y, middle + z],
      colour: PAINT.bulb,
    });
  }
  // Two benches of five, the back one a little higher.
  for (const [y, z] of [
    [0.3, 2.2],
    [0, 3.05],
  ] as const) {
    for (let seat = 0; seat < 5; seat++) {
      put(
        part,
        chair(
          { shell: seat % 2 ? WHITE : RED, pad: NAVY, trim: PAINT.yellow, bar: 'lap', high: 0.72 },
          detail,
        ),
        [(seat - 2) * 0.68, y, z],
        Math.PI,
      );
    }
    part.box('wood', [3.5, 0.1, 0.5], { at: [0, y - 0.19, z - 0.02], colour: '#8b6239' });
    for (const x of [-1.6, 0, 1.6])
      part.box('wood', [0.1, y + 0.24, 0.4], {
        at: [x, (y - 0.62) / 2 + 0.05, z - 0.02],
        colour: '#7a5531',
      });
  }
  // A lifebelt at each end.
  for (const side of [-1, 1]) {
    const own = new Part();
    for (let quarter = 0; quarter < 8; quarter++) {
      own.add(
        'gloss',
        new TorusGeometry(0.27, 0.085, pick(detail, 10, 6, 4), pick(detail, 6, 3, 2), TURN / 8),
        { turn: [0, 0, (quarter * TURN) / 8], colour: quarter % 2 ? WHITE : RED },
      );
    }
    part.join(own, { at: [side * 2.25, 0.05, middle], turn: [Math.PI / 2 - 0.25, 0, 0] });
  }
  // The trolley on the rails, and the davits that reach out over the boat.
  part.add('metal', rounded([1.5, 2.3, 0.16], 0.04, detail), { at: [0, 1.0, 1.68], colour: NAVY });
  part.add('gloss', rounded([1.3, 0.5, 0.06], 0.03, detail), { at: [0, 1.75, 1.78], colour: RED });
  for (const y of [0.1, 1.9]) {
    for (const x of [-0.55, 0.55]) {
      part.add('metal', new CylinderGeometry(0.09, 0.09, 0.1, pick(detail, 12, 8, 5)), {
        at: [x, y, 1.565],
        turn: [0, 0, Math.PI / 2],
        colour: PAINT.iron,
      });
    }
  }
  part.add('metal', soft([4.4, 0.16, 0.14], 0.03, detail), {
    at: [0, 0.75, 1.69],
    colour: '#d8dde0',
  });
  part.box('metal', [2.6, 0.14, 0.14], { at: [0, -0.28, 1.7], colour: '#d8dde0' });
  for (const side of [-1, 1]) {
    const x = side * 2.15;
    part.add(
      'gloss',
      tube(
        [
          [x, 0.3, 1.72],
          [x, 1.4, 1.72],
          [x, 2.05, 1.95],
          [x, 2.25, 2.45],
          [x, 2.12, 2.84],
        ],
        0.075,
        detail,
      ),
      { colour: WHITE },
    );
    part.add('gold', new SphereGeometry(0.11, pick(detail, 12, 8, 5), pick(detail, 8, 6, 4)), {
      at: [x, 2.08, 2.84],
      colour: PAINT.gold,
    });
    bar(part, 'cloth', [x, 2.05, 2.84], [x, 0.3, 2.84], 0.022, '#e9dcb8', detail);
    part.add('gloss', soft([0.16, 0.26, 0.1], 0.03, detail), {
      at: [x, 1.4, 2.84],
      colour: '#a9763f',
    });
    bulbLine(part, [x, 0.85, 1.82], [x, 1.5, 1.82], 4, 0.045, detail);
    porthole(part, [side * 0.42, 1.2, 1.77], [0, 0, 0], 0.15, '#bfeaff', detail);
  }
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  lamp: lamp(detail),
  carriage: carriage(detail),
})) satisfies ModelSource;
