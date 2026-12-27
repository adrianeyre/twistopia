import { CylinderGeometry, SphereGeometry } from 'three';
import {
  PAINT,
  bar,
  barrel,
  beam,
  bulb,
  finial,
  flag,
  planks,
  railings,
  rounded,
  sheet,
  steps,
  tube,
} from '../kit/fairground.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import {
  along,
  around,
  blob,
  cycle,
  drum,
  hoop,
  legs,
  lettering,
  onWheel,
  painting,
  plaque,
  spark,
  star,
  surroundings,
} from '../kit/round.ts';
import type { Point } from '../kit/round.ts';

/** These follow the Ride's definition. */
const RADIUS = 7;
const AXLE = 9.45;
const CABINS = 8;
const SEAT = { x: 0.66, y: -1.45 };
const RIM = 1.34;
const FLOOR = 0.34;

const DUSK = { plum: '#5b2c55', wine: '#8f2f4a', cream: '#f8e9c9', sky: '#3f93b8' } as const;
/** The two colours of each balloon. */
const PAIRS = [
  ['#d9483b', '#f8e9c9'],
  ['#f2b632', '#d9483b'],
  ['#2a8f9b', '#f6d36a'],
  ['#7a4aa0', '#f3a4b4'],
] as const;

function wheel(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    const face = side * (RIM + 0.06);
    // The rim is cream outside. Inside, it changes colour from one balloon to the next.
    part.add(
      'gloss',
      painting(
        pick(detail, 128, 64, 24),
        1,
        (u, v) => onWheel(u * Math.PI * 2 * side, RADIUS - 0.24 + v * 0.48, face),
        (u) => PAIRS[Math.floor(u * 8 + 0.5) % 4]?.[0] ?? DUSK.wine,
      ),
      {},
    );
    part.add(
      'gloss',
      painting(
        pick(detail, 128, 64, 24),
        1,
        (u, v) => onWheel(-u * Math.PI * 2 * side, RADIUS - 0.24 + v * 0.48, side * (RIM - 0.05)),
        () => DUSK.cream,
      ),
      {},
    );
    for (const radius of [RADIUS - 0.26, RADIUS + 0.26])
      hoop(part, 'gold', [0, 0, side * RIM], radius, 0.065, PAINT.gold, detail);
    hoop(part, 'gloss', [0, 0, side * RIM], 3.7, 0.09, DUSK.cream, detail);
    around(CABINS, (angle, index) => {
      const colour = PAIRS[index % 4]?.[0] ?? DUSK.wine;
      const [inner, outer] = [
        onWheel(angle, 0.6, side * RIM),
        onWheel(angle, RADIUS - 0.2, side * RIM),
      ];
      bar(part, 'gloss', inner, outer, 0.1, DUSK.cream, detail);
      for (const lean of [-1, 1]) {
        bar(
          part,
          'gloss',
          onWheel(angle, 3.7, side * RIM),
          onWheel(angle + (lean * Math.PI) / 8, RADIUS - 0.25, side * RIM),
          0.055,
          colour,
          detail,
        );
        bar(
          part,
          'gloss',
          onWheel(angle + (lean * Math.PI) / 8, 3.7, side * RIM),
          onWheel(angle, 0.9, side * RIM),
          0.05,
          colour,
          detail,
        );
      }
      drum(
        part,
        'gold',
        onWheel(angle, RADIUS, side * (RIM + 0.03)),
        0.27,
        0.24,
        PAINT.gold,
        detail,
      );
      if (detail === 2) return;
      part.add('gold', plaque(star(6, 0.34, 0.16), 0.06, detail), {
        at: onWheel(angle, 3.7, side * (RIM + 0.12)),
        turn: [0, side > 0 ? 0 : Math.PI, 0],
        colour: PAINT.gold,
      });
      for (let light = 1; light < 11; light++)
        bulb(
          part,
          along(
            onWheel(angle, 0.9, side * (RIM + 0.11)),
            onWheel(angle, RADIUS - 0.4, side * (RIM + 0.11)),
            light / 11,
          ),
          0.055,
          1,
        );
      for (let light = 0; light < 8; light++)
        bulb(
          part,
          onWheel(angle + ((light + 0.5) / 8) * (Math.PI / 4), RADIUS, side * (RIM + 0.1)),
          0.065,
          detail,
        );
      // A swag of cloth hangs inside the rim between each pair of spokes.
      const swag = (u: number, v: number): Point => {
        const place = angle + (0.08 + u * 0.84) * (Math.PI / 4);
        return onWheel(
          place,
          RADIUS - 0.3 - v * (0.16 + 0.42 * Math.sin(u * Math.PI)),
          side * (RIM + 0.03 + Math.sin(u * 22) * 0.025 * v),
        );
      };
      part.add('cloth', sheet(pick(detail, 16, 8, 2), 2, swag), { colour });
    });
    drum(part, 'gloss', [0, 0, side * RIM], 0.95, 0.24, DUSK.plum, detail);
    hoop(part, 'gold', [0, 0, side * (RIM + 0.12)], 0.95, 0.06, PAINT.gold, detail);
  }
  // Ties between the two rims stay well inside the space that the balloons sweep through.
  around(CABINS, (angle) =>
    bar(
      part,
      'gloss',
      onWheel(angle, 3.7, -RIM),
      onWheel(angle, 3.7, RIM),
      0.07,
      DUSK.cream,
      detail,
    ),
  );
  drum(part, 'gloss', [0, 0, 0], 0.34, 3.0, DUSK.wine, detail);
  return part;
}

/** A hot-air balloon with a wicker basket. Its origin is the pin, between the two. */
function balloon([main, second]: readonly [string, string], pattern: number, detail: Detail): Part {
  const part = new Part();
  const gores = 16;
  const across = gores * pick(detail, 4, 2, 1);
  const rows = pick(detail, 22, 12, 6);
  const outline = (v: number): [number, number] => {
    // From the mouth up to the crown, like an upside-down pear.
    const angle = v * Math.PI * 0.94;
    const radius =
      v < 0.05
        ? 0.27
        : 0.27 +
          0.75 *
            Math.sin(Math.min(1, (v - 0.02) / 0.6) * (Math.PI / 2)) *
            (v > 0.6 ? Math.cos(((v - 0.6) / 0.4) * (Math.PI / 2)) ** 0.62 : 1) -
          (v > 0.6 ? 0.27 * ((v - 0.6) / 0.4) : 0);
    return [
      Math.max(0.01, radius),
      0.4 + (1.96 * (1 - Math.cos(angle))) / (1 - Math.cos(Math.PI * 0.94)),
    ];
  };
  const paint = (u: number, v: number): string => {
    const gore = Math.floor(u * gores + 0.001) % gores;
    if (v < 0.1) return second;
    if (pattern === 0) return gore % 2 ? main : second;
    if (pattern === 1)
      return v > 0.42 && v < 0.62 ? ((gore + Math.floor(v * 15)) % 2 ? second : PAINT.white) : main;
    if (pattern === 2)
      return Math.floor(v * 7 + Math.abs((((u * gores) / 4) % 1) - 0.5) * 2.4) % 2 ? main : second;
    return v > 0.7 || (gore % 4 < 2 && v < 0.36) ? second : main;
  };
  part.add(
    'cloth',
    painting(
      across,
      rows,
      (u, v) => {
        const [radius, y] = outline(v);
        const puff = 1 + 0.045 * Math.abs(Math.sin(u * gores * Math.PI));
        const angle = u * Math.PI * 2;
        return [Math.sin(angle) * radius * puff, y, Math.cos(angle) * radius * puff];
      },
      paint,
      false,
    ),
    {},
  );
  if (detail < 2) {
    part.add('gold', blob(detail, 12), {
      at: [0, 2.35, 0],
      size: [0.09, 0.05, 0.09],
      colour: PAINT.gold,
    });
    // A ring of little flags at the widest point.
    around(
      12,
      (angle) => bulb(part, [Math.sin(angle) * 1.05, 1.5, Math.cos(angle) * 1.05], 0.032, 1),
      0.5,
    );
  }

  // The frame that joins the balloon, the basket and the wheel.
  for (const side of [-1, 1]) {
    bar(part, 'gold', [0, 0, side * 0.55], [0, 0, side * 1.22], 0.055, PAINT.brass, detail);
    bar(part, 'gold', [-0.6, 0, side * 0.55], [0.6, 0, side * 0.55], 0.04, PAINT.brass, detail);
    bar(part, 'gold', [side * 0.6, 0, -0.55], [side * 0.6, 0, 0.55], 0.04, PAINT.brass, detail);
  }
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      bar(
        part,
        'metal',
        [x * 0.6, 0, z * 0.55],
        [x * 0.98, -1.08, z * 0.7],
        0.022,
        '#c9b58a',
        detail,
      );
      bar(
        part,
        'metal',
        [x * 0.6, 0, z * 0.55],
        [x * 0.19, 0.44, z * 0.19],
        0.016,
        '#c9b58a',
        detail,
      );
    }
  }
  // The burner.
  part.add('metal', new CylinderGeometry(0.11, 0.14, 0.16, pick(detail, 14, 8, 6)), {
    at: [0, 0.02, 0],
    colour: PAINT.steel,
  });
  bar(part, 'metal', [-0.6, 0, 0], [0.6, 0, 0], 0.025, PAINT.steel, detail);
  part.add('bulb', new SphereGeometry(0.1, pick(detail, 12, 8, 5), pick(detail, 10, 6, 4)), {
    at: [0, 0.24, 0],
    size: [1, 2, 1],
    colour: '#ffb35a',
  });

  // The basket: woven sides, a padded rim, and sandbags.
  const [halfX, halfZ, low, high] = [0.98, 0.7, -1.9, -1.1];
  const weave = pick(detail, 9, 4, 1);
  for (let row = 0; row < weave; row++) {
    const y = low + ((row + 0.5) / weave) * (high - low);
    const swell = 1 - 0.07 * (1 - (row + 0.5) / weave);
    const tall = (high - low) / weave;
    const shade = row % 2 ? '#b98545' : '#a47136';
    for (const side of [-1, 1]) {
      part.add(
        'wood',
        rounded([halfX * 2 * swell + 0.05, tall * 0.96, 0.07], 0.025, detail === 0 ? 1 : 2),
        { at: [0, y, side * halfZ * swell], colour: shade, vary: 0.08 },
      );
      part.add(
        'wood',
        rounded([0.07, tall * 0.96, halfZ * 2 * swell], 0.025, detail === 0 ? 1 : 2),
        { at: [side * halfX * swell, y, 0], colour: shade, vary: 0.08 },
      );
    }
  }
  if (detail === 0) {
    for (let index = 0; index < 9; index++)
      for (const side of [-1, 1])
        bar(
          part,
          'wood',
          [-0.9 + index * 0.225, low + 0.02, side * 0.69],
          [-0.94 + index * 0.235, high, side * 0.74],
          0.018,
          '#8a5c2c',
          1,
        );
    for (let index = 0; index < 6; index++)
      for (const side of [-1, 1])
        bar(
          part,
          'wood',
          [side * 0.955, low + 0.02, -0.55 + index * 0.22],
          [side * 1.02, high, -0.58 + index * 0.232],
          0.018,
          '#8a5c2c',
          1,
        );
  }
  const rim: Point[] = [
    [-halfX, high, -halfZ],
    [0, high, -halfZ - 0.02],
    [halfX, high, -halfZ],
    [halfX + 0.02, high, 0],
    [halfX, high, halfZ],
    [0, high, halfZ + 0.02],
    [-halfX, high, halfZ],
    [-halfX - 0.02, high, 0],
  ];
  part.add('gloss', tube(rim, 0.06, detail, true), { colour: main });
  part.box('wood', [1.88, 0.06, 1.34], { at: [0, low + 0.03, 0], colour: PAINT.pine });
  for (const side of [-1, 1]) {
    part.add('cloth', rounded([0.4, 0.12, 1.26], 0.05, detail), {
      at: [side * (SEAT.x + 0.04), SEAT.y - 0.06, 0],
      colour: second,
    });
    part.box('wood', [0.36, 0.3, 1.24], {
      at: [side * (SEAT.x + 0.08), SEAT.y - 0.27, 0],
      colour: '#8a5c2c',
    });
    if (detail === 2) continue;
    for (const x of [-0.5, 0.5]) {
      part.add('cloth', blob(detail, 10), {
        at: [x, high - 0.32, side * (halfZ + 0.09)],
        size: [0.1, 0.15, 0.085],
        colour: '#d6bb84',
      });
      bar(
        part,
        'cloth',
        [x, high - 0.18, side * (halfZ + 0.08)],
        [x, high, side * (halfZ + 0.05)],
        0.012,
        '#8a5c2c',
        2,
      );
    }
    part.add('gold', plaque(star(5, 0.13, 0.055), 0.03, 1), {
      at: [0, high - 0.35, side * (halfZ + 0.05)],
      turn: [0, side > 0 ? 0 : Math.PI, 0],
      colour: PAINT.gold,
    });
  }
  return part;
}

function puff(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  for (const [dx, dy, dz, radius] of [
    [-0.95, 0.28, 0, 0.5],
    [-0.35, 0.55, 0.1, 0.72],
    [0.4, 0.45, -0.05, 0.64],
    [0.98, 0.25, 0.05, 0.44],
    [0, 0.22, 0.42, 0.42],
  ] as const) {
    part.add('matte', blob(detail, 18), {
      at: [x + dx * size, y + dy * size, z + dz * size],
      size: [radius * size, radius * size * 0.82, radius * size * 0.72],
      colour: (_, py) => (py > y + 0.35 * size ? '#fbf6ec' : '#d9dfe8'),
    });
  }
}

function base(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    legs(
      part,
      {
        top: [0, AXLE, side * 2.0],
        foot: [4.6, 0, side * 2.9],
        thick: 0.24,
        colour: side > 0 ? DUSK.wine : DUSK.plum,
        tie: 0.48,
      },
      detail,
    );
    drum(part, 'gloss', [0, AXLE, side * 1.95], 0.62, 0.6, DUSK.cream, detail);
    // A sun with long rays on each end of the axle.
    const face: Point = [0, side > 0 ? 0 : Math.PI, 0];
    part.add('gold', plaque(star(12, 1.35, 0.72), 0.1, detail), {
      at: [0, AXLE, side * 2.3],
      turn: face,
      colour: PAINT.gold,
    });
    drum(part, 'gloss', [0, AXLE, side * 2.37], 0.66, 0.1, '#f2b632', detail);
    if (detail === 2) continue;
    for (const eye of [-1, 1])
      part.add('gloss', blob(1), {
        at: [eye * 0.2, AXLE + 0.13, side * 2.42],
        size: [0.065, 0.09, 0.03],
        colour: '#3a2416',
      });
    part.add(
      'gloss',
      tube(
        [
          [-0.3, AXLE - 0.12, side * 2.43],
          [-0.15, AXLE - 0.25, side * 2.44],
          [0.15, AXLE - 0.25, side * 2.44],
          [0.3, AXLE - 0.12, side * 2.43],
        ],
        0.025,
        1,
      ),
      { colour: '#8a2f1d' },
    );
    for (const cheek of [-1, 1])
      part.add('gloss', blob(1), {
        at: [cheek * 0.36, AXLE - 0.05, side * 2.41],
        size: [0.09, 0.07, 0.03],
        colour: '#ec8a4a',
      });
    around(12, (angle) =>
      spark(
        part,
        [Math.sin(angle) * 1.18, AXLE + Math.cos(angle) * 1.18, side * 2.38],
        0.055,
        detail,
      ),
    );
    for (const leg of [-1, 1])
      for (let light = 1; light < 13; light++) {
        const [x, y, z] = along([leg * 4.6, 0.4, side * 2.9], [0, AXLE, side * 2.0], light / 13);
        spark(part, [x, y, z + side * 0.25], 0.06, detail);
      }
  }

  // The landing stage under the lowest basket.
  planks(part, [0, FLOOR, 0.75], [6.4, 5.0], PAINT.pine, detail);
  part.box('wood', [6.3, FLOOR - 0.08, 4.9], {
    at: [0, (FLOOR - 0.08) / 2, 0.75],
    colour: PAINT.darkOak,
  });
  for (const x of [-1.5, 1.5])
    steps(part, { x, front: 3.85, back: 3.2, width: 1.5, top: FLOOR }, PAINT.pine, detail);
  railings(
    part,
    [
      [
        [-3.1, FLOOR, 1.75],
        [-3.1, FLOOR, 3.15],
        [-2.35, FLOOR, 3.15],
      ],
      [
        [3.1, FLOOR, 1.75],
        [3.1, FLOOR, 3.15],
        [2.35, FLOOR, 3.15],
      ],
      [
        [-0.65, FLOOR, 3.15],
        [0.65, FLOOR, 3.15],
      ],
      [
        [-3.1, FLOOR, -1.65],
        [3.1, FLOOR, -1.65],
      ],
    ],
    detail,
  );
  surroundings(
    part,
    { halfWidth: 8.7, halfDepth: 5.7, entrance: -1.5, exit: 1.5, until: 3.85 },
    detail,
  );

  for (const [x, z, size] of [
    [-6.4, 1.6, 1.15],
    [6.5, 1.3, 1.2],
    [-5.9, -3.6, 1.0],
    [6.0, -3.7, 1.05],
    [0.2, -4.2, 1.2],
  ] as const)
    puff(part, [x, 0, z], size, detail);
  // The name board stands on the grass beside the entrance.
  for (const x of [-7.8, -3.2]) beam(part, [x, 0, 5.2], [x, 2.35, 5.2], 0.16, PAINT.oak);
  part.add('gloss', rounded([5.0, 0.86, 0.12], 0.06, detail), {
    at: [-5.5, 1.8, 5.25],
    colour: DUSK.plum,
  });
  lettering(
    part,
    'BALLOON WHEEL',
    { at: [-5.5, 1.8, 5.33], height: 0.4, colour: '#f2b632', material: 'gloss' },
    detail,
  );
  if (detail < 2) {
    for (const y of [1.36, 2.24])
      part.add('gold', rounded([5.1, 0.06, 0.16], 0.02, 1), {
        at: [-5.5, y, 5.25],
        colour: PAINT.gold,
      });
    for (let index = 0; index < 15; index++)
      bulb(part, [-7.8 + index * 0.33, 2.33, 5.27], 0.045, detail);
    for (const x of [-7.8, -3.2]) finial(part, [x, 2.34, 5.2], 0.2, detail);
    // Crates, sandbags and ropes, ready for the next flight.
    for (const [x, z, turn] of [
      [5.0, 4.3, 0.2],
      [6.0, 4.5, -0.3],
      [5.45, 4.4, 0.6],
    ] as const) {
      const y = x === 5.45 ? 0.94 : 0.32;
      part.add('wood', rounded([0.78, 0.62, 0.66], 0.03, 1), {
        at: [x, y, z],
        turn: [0, turn, 0],
        colour: PAINT.oak,
        vary: 0.1,
      });
      for (const dy of [-0.2, 0.2])
        part.add('wood', rounded([0.82, 0.08, 0.7], 0.02, 1), {
          at: [x, y + dy, z],
          turn: [0, turn, 0],
          colour: PAINT.darkOak,
        });
    }
    for (let index = 0; index < 9; index++)
      part.add('cloth', blob(1), {
        at: [6.9 + (index % 3) * 0.32, 0.14 + Math.floor(index / 3) * 0.22, 4.4 + random() * 0.15],
        turn: [0, random(), 0],
        size: [0.21, 0.13, 0.27],
        colour: cycle(['#d6bb84', '#c9ab70', '#dfc794'], index),
      });
    barrel(part, [4.1, 0, 4.4], 0.9, detail);
  }
  for (const side of [-1, 1]) {
    bar(part, 'metal', [side * 8, 0, -5], [side * 8, 2, -5], 0.05, PAINT.white, detail);
    flag(part, [side * 8, 1.9, -5], 3.2, side > 0 ? '#2a8f9b' : '#d9483b', detail);
  }
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    wheel: wheel(detail),
    ...Object.fromEntries(
      PAIRS.map((pair, index) => [`cabin-${index}`, balloon(pair, index, detail)]),
    ),
  }),
  shading: 0.5,
} satisfies ModelSource;
