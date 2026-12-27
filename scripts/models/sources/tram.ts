import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import tramway from '../../../src/simulation/content/rides/tram.json' with { type: 'json' };
import { cutout, polygon, soft } from '../kit/buildings.ts';
import { PAINT, bar, beam, bulb, flag, rounded, sheet, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { lettering } from '../kit/round.ts';
import {
  LYING,
  bricked,
  clockFace,
  dome,
  frontage,
  hem,
  lamp,
  oblong,
  pane,
  paving,
  posy,
  roadWheel,
  seat,
  shadeTree,
  sign,
} from '../kit/waterways-rides.ts';
import type { Point } from '../kit/waterways-rides.ts';

const [WAY_IN, WAY_OUT] = [-6, 6];
/** The tramway runs along X. */
const LINE_Z = -4.5;
const EDGE = LINE_Z + tramway.motion.track.halfWidth;
const KERB = 0.26;
const [GREEN, CREAM, IRON] = ['#1f5a46', '#f6ead0', '#23403a'];
const GOLD = PAINT.gold;
const [FLOOR, DECK] = [0.58, 2.62];

/** One platform at the end of the tram, with its stairs, its lamp and its driver's handle. */
function end(part: Part, way: 1 | -1, detail: Detail): void {
  const own = new Part();
  const round = pick(detail, 14, 8, 4);
  // The dash is one curved sheet of iron.
  const dash = (flip: boolean) =>
    sheet(
      round,
      1,
      (u, v) => {
        const angle = (u - 0.5) * 2.5;
        return [
          Math.sin(angle) * (1.02 / Math.sin(1.25)) * 1.0,
          0.5 + v * 1.02,
          -3.15 - Math.cos(angle) * 0.86 + (flip ? 0.03 : 0),
        ];
      },
      flip,
    );
  own.add('gloss', dash(false), { colour: GREEN });
  own.add('gloss', dash(true), { colour: CREAM });
  const rail = Array.from({ length: 9 }, (_, index): Point => {
    const angle = (index / 8 - 0.5) * 2.5;
    return [(Math.sin(angle) * 1.02) / Math.sin(1.25), 1.55, -3.14 - Math.cos(angle) * 0.86];
  });
  own.add('gold', tube(rail, 0.03, detail === 0 ? 1 : 2), { colour: GOLD });
  own.add('wood', soft([1.9, 0.08, 1.25], 0.03, detail), {
    at: [0, FLOOR - 0.06, -3.05],
    colour: '#8a5f37',
  });
  own.add('gold', new CylinderGeometry(0.17, 0.12, 0.14, pick(detail, 20, 12, 7)), {
    at: [0, 1.1, -4.05],
    turn: [-Math.PI / 2, 0, 0],
    colour: GOLD,
  });
  own.add('bulb', new CylinderGeometry(0.145, 0.145, 0.03, pick(detail, 20, 12, 7)), {
    at: [0, 1.1, -4.13],
    turn: LYING,
    colour: PAINT.bulb,
  });
  own.add('gold', new CylinderGeometry(0.13, 0.15, 0.95, pick(detail, 14, 8, 5)), {
    at: [0.3, 1.0, -3.55],
    colour: GOLD,
  });
  bar(own, 'gold', [0.3, 1.5, -3.55], [0.12, 1.55, -3.65], 0.025, GOLD, detail);
  // Stairs that wind up to the top deck, clear of the seats.
  const steps = pick(detail, 9, 7, 5);
  for (let step = 0; step < steps; step++) {
    const share = (step + 1) / (steps + 0.2);
    const angle = -0.3 + share * 2.5;
    own.add('wood', soft([0.62, 0.05, 0.3], 0.015, detail), {
      at: [
        -0.52 + Math.cos(angle) * 0.34,
        FLOOR + share * (DECK - FLOOR),
        -3.18 + Math.sin(angle) * -0.38 + 0.18,
      ],
      turn: [0, angle, 0],
      colour: '#8a5f37',
    });
  }
  const twist = Array.from({ length: 10 }, (_, index): Point => {
    const share = index / 9;
    const angle = -0.3 + share * 2.5;
    return [
      -0.52 + Math.cos(angle) * 0.62,
      FLOOR + 0.75 + share * (DECK - FLOOR),
      -3.0 - Math.sin(angle) * 0.68,
    ];
  });
  own.add('metal', tube(twist, 0.026, detail === 0 ? 1 : 2), { colour: PAINT.white });
  own.add('metal', new CylinderGeometry(0.045, 0.045, DECK - FLOOR, pick(detail, 10, 6, 4)), {
    at: [-0.52, (DECK + FLOOR) / 2, -3.0],
    colour: PAINT.white,
  });
  if (detail < 2) {
    for (const [x, y, z] of twist.filter((_, index) => index % 2 === 1)) {
      bar(own, 'metal', [x, y, z], [x, y - 0.75, z], 0.014, PAINT.white, 1);
    }
  }
  for (const x of [-0.98, 0.98]) {
    bar(own, 'gold', [x, 0.55, -3.35], [x, DECK - 0.08, -3.35], 0.03, GOLD, detail);
  }
  // Bumpers, and a tray under the front to catch anything on the line.
  own.add('metal', soft([1.5, 0.16, 0.12], 0.04, detail), {
    at: [0, 0.4, -3.96],
    colour: PAINT.iron,
  });
  for (let slat = 0; slat < pick(detail, 6, 4, 0); slat++) {
    own.box('wood', [1.4, 0.03, 0.05], { at: [0, 0.16, -3.3 - slat * 0.1], colour: '#6b4527' });
  }
  part.join(own, { turn: [0, way > 0 ? 0 : Math.PI, 0] });
}

/** A tram with an open top. The top of the rails is at 0, and it runs along -Z. */
function tram(detail: Detail): Part {
  const part = new Part();
  // The truck that carries the wheels.
  for (const x of [-0.62, 0.62]) {
    part.add('metal', soft([0.1, 0.2, 3.3], 0.03, detail), {
      at: [x, 0.36, 0],
      colour: PAINT.iron,
    });
    for (const z of [-1, 1]) {
      part.add('metal', soft([0.14, 0.26, 0.32], 0.04, detail), {
        at: [x, 0.38, z],
        colour: '#4a5058',
      });
    }
  }
  part.add('gloss', soft([1.7, 0.16, 5.3], 0.05, detail), { at: [0, 0.5, 0], colour: IRON });
  // The lower saloon: green below, a gold line, cream above, and windows between slim posts.
  const [half, long] = [1.04, 2.62];
  const line = oblong([half, long], 0.12, pick(detail, 3, 2, 1));
  const wrap = (
    material: 'gloss' | 'gold' | 'matte',
    colour: string,
    rows: readonly (readonly [number, number])[],
  ) => part.add(material, hem(line, rows), { colour });
  wrap('gloss', GREEN, [
    [0, 1.28],
    [0.02, 1.0],
    [-0.02, 0.66],
    [-0.12, 0.48],
  ]);
  wrap('gold', GOLD, [
    [0.02, 1.34],
    [0.035, 1.31],
    [0.02, 1.27],
  ]);
  wrap('matte', '#b98550', [
    [-0.06, 0.5],
    [-0.06, 1.34],
  ]);
  wrap('gloss', CREAM, [
    [0, DECK],
    [0.02, DECK - 0.06],
    [0.02, 2.3],
    [-0.04, 2.24],
  ]);
  wrap('matte', '#e9d9b0', [
    [-0.06, 2.24],
    [-0.06, DECK - 0.04],
  ]);
  part.box('wood', [2.0, 0.06, 5.1], { at: [0, FLOOR - 0.03, 0], colour: '#8a5f37' });
  part.add('wood', soft([2.2, 0.1, 8.0], 0.04, detail), {
    at: [0, DECK - 0.05, 0],
    colour: '#a9764a',
  });
  const bays = 5;
  for (const side of [-1, 1]) {
    for (let post = 0; post <= bays; post++) {
      const z = (post / bays - 0.5) * 5.06;
      part.add('gloss', soft([0.07, 0.98, 0.09], 0.02, detail), {
        at: [side * 1.0, 1.8, z],
        colour: CREAM,
      });
      if (post === bays) continue;
      const mid = z + 5.06 / bays / 2;
      part.add('glass', soft([0.02, 0.84, 5.06 / bays - 0.1], 0.006, detail), {
        at: [side * 1.0, 1.77, mid],
        colour: '#d6e8ea',
      });
      if (detail === 2) continue;
      // The tops of the windows are arched in brass.
      part.add(
        'gold',
        tube(
          Array.from({ length: 7 }, (_, index): Point => {
            const share = index / 6 - 0.5;
            return [side * 1.02, 2.12 + (0.25 - share ** 2) * 0.5, mid + share * 0.92];
          }),
          0.014,
          1,
        ),
        { colour: GOLD },
      );
    }
    // Gilded frames on the panels, and the name of the park.
    if (detail < 2) {
      for (const z of [-1.98, 1.98]) {
        for (const [size, at] of [
          [
            [0.02, 0.018, 0.9],
            [side * 1.064, 1.14, z],
          ],
          [
            [0.02, 0.018, 0.9],
            [side * 1.05, 0.78, z],
          ],
          [
            [0.02, 0.36, 0.018],
            [side * 1.06, 0.96, z - 0.45],
          ],
          [
            [0.02, 0.36, 0.018],
            [side * 1.06, 0.96, z + 0.45],
          ],
        ] as [Point, Point][]) {
          part.box('gold', size, { at, colour: GOLD }, 9);
        }
      }
    }
    lettering(
      part,
      'TWISTOPIA',
      {
        at: [side * 1.075, 0.97, 0],
        turn: (side * Math.PI) / 2,
        height: 0.24,
        colour: GOLD,
        material: 'gold',
      },
      detail,
    );
    // Panels round the top deck, with a rail over them.
    const boards = 4;
    for (let board = 0; board < boards; board++) {
      const z = ((board + 0.5) / boards - 0.5) * 5.9;
      part.add('gloss', soft([0.05, 0.5, 5.9 / boards - 0.06], 0.02, detail), {
        at: [side * 1.06, DECK + 0.34, z],
        colour: board % 2 ? '#c2403a' : CREAM,
      });
      if (detail === 2) continue;
      part.add('gloss', soft([0.06, 0.34, 5.9 / boards - 0.3], 0.02, detail), {
        at: [side * 1.063, DECK + 0.34, z],
        colour: board % 2 ? '#fbf3df' : '#2f6f9f',
      });
    }
  }
  end(part, 1, detail);
  end(part, -1, detail);
  // The rail round the top, on posts, curved at both ends like the platforms below.
  const loop = oblong([1.06, 3.96], 0.85, pick(detail, 6, 4, 2)).map(([x, z]): Point => [
    x,
    DECK + 0.95,
    z,
  ]);
  part.add('metal', tube(loop, 0.03, detail === 0 ? 1 : 2, true), { colour: PAINT.white });
  const lower = loop.map(([x, y, z]): Point => [x, y - 0.36, z]);
  part.add('metal', tube(lower, 0.018, 2, true), { colour: PAINT.white });
  loop.forEach(([x, y, z], index) => {
    if (detail === 2 && index % 2) return;
    bar(part, 'metal', [x, DECK, z], [x, y, z], 0.02, PAINT.white, 1);
  });
  for (const side of [-1, 1]) {
    for (const z of [-2.1, -0.7, 0.7, 2.1]) {
      bar(
        part,
        'metal',
        [side * 1.06, DECK, z],
        [side * 1.06, DECK + 0.95, z],
        0.02,
        PAINT.white,
        1,
      );
    }
  }
  // Slatted seats on both decks, with a clear way between them.
  for (const { x, y, z } of tramway.motion.seats) {
    const isTop = y > 2;
    seat(
      part,
      {
        at: [x, y, z],
        width: 0.6,
        back: 0.42,
        colour: isTop ? '#c98f4f' : '#8a3a34',
        legs: 0.36,
      },
      detail === 0 ? 1 : 2,
    );
  }
  // Lamps under the ceiling, and along the edge of the top deck.
  for (let light = 0; light < 5; light++) {
    bulb(part, [0, DECK - 0.17, -2 + light], 0.075, detail);
  }
  for (const side of [-1, 1]) {
    for (let light = 0; light < 12; light++) {
      bulb(part, [side * 1.1, DECK - 0.02, -3 + (light / 11) * 6], 0.04, detail === 0 ? 1 : 2);
    }
  }
  // The pole that reaches up to the wire, on its own stand behind the seats.
  const wire = tramway.motion.track.above - 0.1;
  part.add('gloss', new CylinderGeometry(0.09, 0.14, 1.5, pick(detail, 14, 8, 5)), {
    at: [0, DECK + 0.75, 2.35],
    colour: GREEN,
  });
  part.add('metal', new SphereGeometry(0.13, pick(detail, 12, 8, 5), pick(detail, 9, 6, 4)), {
    at: [0, DECK + 1.5, 2.35],
    colour: PAINT.iron,
  });
  bar(part, 'metal', [0, DECK + 1.5, 2.35], [0, wire - 0.1, 3.85], 0.028, '#4a5058', detail);
  part.add('gold', new CylinderGeometry(0.075, 0.075, 0.05, pick(detail, 14, 8, 5)), {
    at: [0, wire - 0.075, 3.85],
    turn: [0, 0, Math.PI / 2],
    colour: GOLD,
  });
  bar(part, 'cloth', [0, wire - 0.2, 3.72], [0.3, DECK + 0.9, 3.9], 0.01, '#e6d4ad', 2);
  // A board at each end says where it is going.
  for (const way of [1, -1]) {
    const board = new Part();
    sign(
      board,
      'PARK',
      { at: [0, 0, 0], wide: 0.95, high: 0.34, size: 0.2, lights: 0, board: '#17231f' },
      detail,
    );
    part.join(board, { at: [0, DECK + 0.48, way * 4.02], turn: [0, way > 0 ? 0 : Math.PI, 0] });
    part.add(
      'gold',
      new SphereGeometry(0.09, pick(detail, 14, 8, 5), 6, 0, Math.PI * 2, 0, Math.PI / 2),
      {
        at: [-0.3, 1.58, way * -3.5],
        colour: GOLD,
      },
    );
  }
  return part;
}

/** The depot: a tall brick shed that the trams come out of, with a clock on its front. */
function depot(part: Part, detail: Detail): void {
  const [left, right] = [-10.3, -5.7];
  const [front, back] = [-2.5, -6.1];
  const [eave, ridge] = [6.25, 7.6];
  const middle = (front + back) / 2;
  const brick = '#a85c48';
  bricked(
    part,
    { left, right, front, back: front - 0.24, low: 0.05, high: eave, brick, trim: '#efe0bd' },
    detail,
  );
  bricked(
    part,
    { left, right, front: back + 0.2, back, low: 0.05, high: eave, brick, trim: '#efe0bd' },
    detail,
  );
  for (const x of [left, right]) {
    const out = x === left ? -1 : 1;
    // Each end is open to the height of the wire, under a round window.
    const face = polygon([
      [back + 0.02, eave - 0.25],
      [front - 0.02, eave - 0.25],
      [front - 0.02, eave],
      [middle, ridge],
      [back + 0.02, eave],
    ]);
    part.add('matte', cutout(face, 0.2, detail), {
      at: [x - (out > 0 ? 0.2 : 0), 0, 0],
      turn: [0, Math.PI / 2, 0],
      size: [-1, 1, 1],
      colour: brick,
    });
    part.add('bulb', new CylinderGeometry(0.4, 0.4, 0.26, pick(detail, 26, 14, 8)), {
      at: [x - out * 0.1, eave + 0.52, middle],
      turn: [0, 0, Math.PI / 2],
      colour: '#ffcf7d',
    });
    part.add(
      'gloss',
      new TorusGeometry(0.44, 0.07, pick(detail, 8, 5, 3), pick(detail, 28, 16, 9)),
      {
        at: [x + out * 0.03, eave + 0.52, middle],
        turn: [0, Math.PI / 2, 0],
        colour: '#efe0bd',
      },
    );
    for (const [az, bz] of [
      [front + 0.25, middle],
      [back - 0.05, middle],
    ] as const) {
      beam(
        part,
        [x + out * 0.08, eave - 0.08, az],
        [x + out * 0.08, ridge + 0.06, bz],
        0.18,
        '#efe0bd',
        0.03,
      );
    }
    // Tall doors that stand open against the walls.
    for (const z of [front - 0.42, back + 0.36]) {
      part.add('wood', soft([1.25, 5.4, 0.09], 0.03, detail), {
        at: [x - out * 0.72, 2.85, z],
        colour: GREEN,
      });
    }
  }
  for (const side of [-1, 1]) {
    const edge = side > 0 ? front + 0.3 : back - 0.04;
    const slates = pick(detail, 6, 4, 1);
    for (let row = 0; row < slates; row++) {
      const [a, b] = [row / slates, (row + 1.12) / slates];
      const at = (share: number, lift: number): readonly [number, number] => [
        eave - 0.1 + (ridge - eave + 0.12) * Math.min(1, share) + lift,
        edge + (middle - edge) * Math.min(1, share),
      ];
      const [y0, z0] = at(a, 0.06);
      const [y1, z1] = at(b, 0.02);
      part.add(
        'matte',
        sheet(
          1,
          1,
          (u, v) => [
            left - 0.25 + (right - left + 0.5) * u,
            y0 + (y1 - y0) * v,
            z0 + (z1 - z0) * v,
          ],
          side < 0,
        ),
        { colour: row % 2 ? '#5d6b73' : '#677680' },
      );
    }
  }
  // Underneath, so that nobody sees the sky through the slates.
  part.add(
    'matte',
    sheet(2, 1, (u, v) => [
      left + (right - left) * v,
      u === 0.5 ? ridge - 0.05 : eave - 0.1,
      u === 0.5 ? middle : u < 0.5 ? back : front,
    ]),
    { colour: '#6b5240' },
  );
  part.add(
    'matte',
    sheet(
      2,
      1,
      (u, v) => [
        left + (right - left) * v,
        u === 0.5 ? ridge - 0.06 : eave - 0.11,
        u === 0.5 ? middle : u < 0.5 ? back : front,
      ],
      true,
    ),
    { colour: '#6b5240' },
  );
  const cx = (left + right) / 2;
  for (const x of [cx - 1.35, cx + 1.35]) {
    pane(
      part,
      {
        at: [x, 2.1, front + 0.03],
        wide: 1.05,
        high: 2.0,
        arch: true,
        bars: [1, 3],
        frame: '#efe0bd',
      },
      detail,
    );
    part.add('wood', soft([1.25, 0.22, 0.3], 0.03, detail), {
      at: [x, 0.92, front + 0.18],
      colour: '#6b4527',
    });
    for (const dx of [-0.38, 0, 0.38])
      posy(part, [x + dx, 0.98, front + 0.2], 0.18, detail, PAINT.red);
  }
  clockFace(part, [cx, 4.95, front + 0.06], 0.72, 9.2, detail);
  sign(
    part,
    'TRAMWAY',
    { at: [cx, 3.68, front + 0.1], wide: 3.7, high: 0.72, board: GREEN, size: 0.42 },
    detail,
  );
  flag(part, [cx, ridge, middle], 0.7, '#c2403a', detail);
}

/** An iron and glass shelter on the pavement, with lace along its edge. */
function shelter(part: Part, detail: Detail): void {
  const [left, right, back, front] = [-3.2, 1.6, -1.5, 0.9];
  const [low, high] = [3.0, 3.75];
  const middle = (back + front) / 2;
  const bays = 3;
  for (let post = 0; post <= bays; post++) {
    const x = left + ((right - left) * post) / bays;
    part.add('gloss', new CylinderGeometry(0.06, 0.09, high - KERB, pick(detail, 16, 9, 5)), {
      at: [x, (high + KERB) / 2, middle],
      colour: IRON,
    });
    part.add('gloss', new CylinderGeometry(0.13, 0.17, 0.5, pick(detail, 16, 9, 5)), {
      at: [x, KERB + 0.25, middle],
      colour: IRON,
    });
    for (const z of [back, front]) {
      bar(part, 'gloss', [x, high, middle], [x, low, z], 0.045, IRON, detail);
      // Curls of iron hold up each side.
      part.add(
        'gloss',
        tube(
          Array.from({ length: 9 }, (_, index): Point => {
            const angle = (index / 8) * (Math.PI / 2);
            return [
              x,
              2.35 + Math.sin(angle) * 0.86,
              middle + Math.sign(z - middle) * (1 - Math.cos(angle)) * 0.92,
            ];
          }),
          0.03,
          detail === 0 ? 1 : 2,
        ),
        { colour: IRON },
      );
    }
    if (post < bays) {
      const mid = x + (right - left) / bays / 2;
      bulb(part, [mid, high - 0.3, middle], 0.12, detail);
      bar(part, 'metal', [mid, high, middle], [mid, high - 0.2, middle], 0.015, IRON, 2);
    }
  }
  for (const z of [back, front]) {
    part.add(
      'glass',
      sheet(
        1,
        1,
        (u, v) => [
          left - 0.2 + (right - left + 0.4) * u,
          high + (low - high) * v,
          middle + (z - middle) * v,
        ],
        z < middle,
      ),
      { colour: '#cfe3e2' },
    );
    part.add(
      'glass',
      sheet(
        1,
        1,
        (u, v) => [
          left - 0.2 + (right - left + 0.4) * u,
          high - 0.012 + (low - high) * v,
          middle + (z - middle) * v,
        ],
        z > middle,
      ),
      { colour: '#cfe3e2' },
    );
    bar(part, 'gloss', [left - 0.2, low, z], [right + 0.2, low, z], 0.05, IRON, detail);
    // The lace: a row of pointed drops with holes in it.
    const drops = pick(detail, 21, 12, 7);
    for (let drop = 0; drop < drops; drop++) {
      const x = left - 0.2 + ((right - left + 0.4) * (drop + 0.5)) / drops;
      const wide = (right - left + 0.4) / drops / 2;
      part.add(
        'gloss',
        cutout(
          polygon([
            [-wide, 0],
            [-wide, -0.12],
            [0, -0.3],
            [wide, -0.12],
            [wide, 0],
          ]),
          0.03,
          detail,
        ),
        { at: [x, low, z - 0.015], colour: drop % 2 ? CREAM : '#c2403a' },
      );
    }
  }
  bar(
    part,
    'gold',
    [left - 0.25, high + 0.02, middle],
    [right + 0.25, high + 0.02, middle],
    0.06,
    GOLD,
    detail,
  );
  for (const x of [left + 1.05, right - 1.05]) {
    for (const turn of [0, Math.PI]) {
      seat(
        part,
        {
          at: [x, KERB + 0.5, middle + (turn ? 0.33 : -0.33)],
          width: 1.4,
          back: 0.55,
          colour: '#a9764a',
          turn,
          legs: 0.42,
        },
        detail,
      );
    }
  }
}

/** A round pillar covered in posters, with a dome. */
function pillar(part: Part, [x, z]: readonly [number, number], detail: Detail): void {
  const sides = pick(detail, 30, 16, 9);
  part.add('gloss', new CylinderGeometry(0.72, 0.78, 0.4, sides), {
    at: [x, KERB + 0.2, z],
    colour: GREEN,
  });
  part.add('gloss', new CylinderGeometry(0.62, 0.62, 2.3, sides), {
    at: [x, KERB + 1.5, z],
    colour: CREAM,
  });
  part.add('gloss', new CylinderGeometry(0.76, 0.66, 0.26, sides), {
    at: [x, KERB + 2.7, z],
    colour: GREEN,
  });
  dome(
    part,
    [x, KERB + 2.83, z],
    0.7,
    0.75,
    { colours: [GREEN, '#2f7058'], ribs: 10, spike: 0.24 },
    detail,
  );
  const posters = [
    ['#c2403a', '#f2b632'],
    ['#2f6f9f', '#fbf3df'],
    ['#f2b632', '#c2403a'],
    ['#7a4fa0', '#f2a0b4'],
  ] as const;
  posters.forEach(([paper, shape], index) => {
    const turn = (index / 4) * Math.PI * 2 + 0.25;
    for (const [grow, low, high, colour] of [
      [0.012, 0.65, 2.3, paper],
      [0.02, 1.2, 2.0, shape],
    ] as const) {
      const wide = colour === paper ? 1.2 : 0.7;
      part.add(
        'cloth',
        sheet(pick(detail, 8, 5, 2), 1, (u, v) => {
          const angle = turn + (u - 0.5) * wide;
          return [
            x + Math.sin(angle) * (0.62 + grow),
            KERB + low + (high - low) * v,
            z + Math.cos(angle) * (0.62 + grow),
          ];
        }),
        { colour },
      );
    }
  });
}

function site(detail: Detail): Part {
  const part = new Part();
  part.add('matte', rounded([20.7, 0.1, 11.7], 0.04, detail), {
    at: [0, 0.02, 0],
    colour: '#8fb078',
  });
  paving(part, [-10.2, 10.2], [EDGE + 0.06, 3.9], KERB, 0.85, ['#c9c0ad', '#b9af9a'], detail);
  part.box('gloss', [13.5, 0.02, 0.12], {
    at: [2.2, KERB + 0.008, EDGE + 0.3],
    colour: PAINT.yellow,
  });
  for (const x of [WAY_IN, WAY_OUT]) {
    part.add('matte', soft([1.9, 0.16, 2.0], 0.04, detail), {
      at: [x, 0.1, 4.8],
      turn: [0.08, 0, 0],
      colour: '#b9af9a',
    });
  }
  depot(part, detail);
  shelter(part, detail);
  pillar(part, [-4.2, 2.6], detail);
  // A flower stall on a barrow, and café tables under one tree.
  const cart: Point = [4.1, KERB, 2.75];
  part.add('wood', soft([1.9, 0.14, 0.95], 0.03, detail), {
    at: [cart[0], KERB + 0.75, cart[2]],
    colour: GREEN,
  });
  for (const dx of [-0.55, 0.55]) {
    part.join(
      roadWheel(
        { radius: 0.38, width: 0.08, spokes: 10, rim: CREAM, hub: GOLD, tyre: '#6b4527' },
        detail,
      ),
      { at: [cart[0] + dx, KERB + 0.38, cart[2] + 0.42], turn: [0, Math.PI / 2, 0] },
    );
  }
  for (let pot = 0; pot < 8; pot++) {
    const [dx, dz] = [-0.72 + (pot % 4) * 0.48, pot < 4 ? -0.2 : 0.22];
    part.add('gloss', new CylinderGeometry(0.17, 0.12, 0.26, pick(detail, 14, 8, 5)), {
      at: [cart[0] + dx, KERB + 0.95, cart[2] + dz],
      colour: '#c98f6a',
    });
    posy(
      part,
      [cart[0] + dx, KERB + 1.02, cart[2] + dz],
      0.23,
      detail,
      ['#c2403a', '#f2b632', '#f2a0b4', '#fbf3df'][pot % 4],
    );
  }
  for (const x of [-8.6, 8.4]) {
    shadeTree(part, [x, KERB - 0.05, 1.4], 4.8, detail);
    part.add(
      'metal',
      new TorusGeometry(0.75, 0.07, pick(detail, 6, 4, 3), pick(detail, 30, 16, 9)),
      {
        at: [x, KERB + 0.02, 1.4],
        turn: LYING,
        colour: IRON,
      },
    );
  }
  for (const x of [-9.7, -1.4, 1.5, 9.7])
    lamp(part, [x, KERB, 3.5], 2.9, detail, { colour: IRON, globes: 2 });
  for (const x of [-8.4, -3.6, -1.8, 0, 1.8, 3.6, 8.4]) {
    posy(part, [x, 0.06, 4.9], 0.42, detail, Math.abs(x) % 2 > 1 ? '#c2403a' : '#f2b632');
  }
  // A letter box, and a rack of milk bottles waiting to go.
  part.add('gloss', new CylinderGeometry(0.3, 0.32, 1.35, pick(detail, 24, 13, 8)), {
    at: [7.0, KERB + 0.68, 2.9],
    colour: '#c2403a',
  });
  part.add(
    'gloss',
    new SphereGeometry(0.36, pick(detail, 24, 13, 8), 8, 0, Math.PI * 2, 0, Math.PI / 2),
    {
      at: [7.0, KERB + 1.34, 2.9],
      size: [1, 0.55, 1],
      colour: '#c2403a',
    },
  );
  part.box('matte', [0.32, 0.05, 0.05], { at: [7.0, KERB + 1.12, 3.2], colour: '#1d1715' });
  frontage(part, 10.35, [4.2, 5.85], [WAY_IN, WAY_OUT], detail);
  return part;
}

export default {
  build: (detail) => ({
    static: site(detail),
    tram: tram(detail),
    wheel: roadWheel(
      { radius: 0.33, width: 0.1, spokes: 8, rim: '#8d959c', hub: PAINT.iron, tyre: '#6f777d' },
      detail,
    ),
  }),
  shading: 0.55,
  isApart: true,
} satisfies ModelSource;
