import { ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import cars from '../../../src/simulation/content/rides/cable-cars.json' with { type: 'json' };
import { soft } from '../kit/buildings.ts';
import { PAINT, bar, beam, bulb, flag, lantern, planks, rounded, tube } from '../kit/fairground.ts';
import { rock, tree } from '../kit/landscape.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { platform } from '../kit/rustic.ts';
import { blend, carve, egg, limb, mirrored, sculpt, slab } from '../kit/sculpt.ts';
import { waterfall } from '../kit/waterways.ts';
import {
  crag,
  dome,
  eyes,
  frontage,
  hem,
  oblong,
  pane,
  posy,
  seat,
  sign,
  sinew,
} from '../kit/waterways-rides.ts';
import type { Point } from '../kit/waterways-rides.ts';

const [WAY_IN, WAY_OUT] = [-4.5, 4.5];
const CABLE = cars.motion.track.station;
/** The cable runs along X, in front of the rock. */
const LINE_Z = 1.5;
const DECK = 0.62;
const [RED, CREAM] = [cars.colour, '#fbf4e2'];
const PEAK: Point = [1.7, 11.2, -3.1];

/** A glass cabin for eight. The cable is at the origin, and it travels along -Z. */
function cabin(detail: Detail): Part {
  const part = new Part();
  const level = cars.motion.seats[0]?.y ?? -2.5;
  const floor = level - 0.42;
  const [half, long] = [1.0, 1.35];
  const line = oblong([half, long], 0.42, pick(detail, 8, 5, 2));
  const wrap = (
    material: 'gloss' | 'glass' | 'gold' | 'matte',
    colour: string,
    rows: readonly (readonly [number, number])[],
    isInside = false,
  ) => part.add(material, hem(line, isInside ? [...rows].reverse() : rows), { colour });
  // Red below, with a cream line and a rounded underside.
  wrap('gloss', RED, [
    [0, level + 0.2],
    [0.03, level + 0.08],
    [0.02, floor + 0.02],
    [-0.05, floor - 0.12],
    [-0.24, floor - 0.22],
    [-0.98, floor - 0.25],
  ]);
  wrap(
    'matte',
    '#d8c39a',
    [
      [-0.05, level + 0.2],
      [-0.05, floor + 0.02],
    ],
    true,
  );
  wrap('gold', PAINT.gold, [
    [-0.03, level + 0.26],
    [0.045, level + 0.24],
    [0.045, level + 0.18],
    [-0.03, level + 0.16],
  ]);
  wrap('gloss', CREAM, [
    [0.034, level - 0.1],
    [0.036, level - 0.2],
  ]);
  const top = level + 1.32;
  wrap('glass', '#cfe8ee', [
    [-0.06, top],
    [0, level + 0.22],
  ]);
  // The roof has a gutter, and a low curve up to the hanger.
  wrap('gloss', CREAM, [
    [-0.985, top + 0.36],
    [-0.6, top + 0.33],
    [-0.25, top + 0.22],
    [0.02, top + 0.06],
    [0.07, top],
    [0.03, top - 0.05],
    [-0.08, top - 0.04],
  ]);
  wrap('matte', '#efe3c6', [
    [-0.08, top - 0.02],
    [-0.98, top + 0.1],
  ]);
  part.add('wood', soft([half * 2 - 0.14, 0.05, long * 2 - 0.14], 0.02, detail), {
    at: [0, floor + 0.01, 0],
    colour: '#a9764a',
  });
  // Slim pillars round the glass, and a sliding door on each side.
  for (const side of [-1, 1]) {
    for (const z of [-0.95, -0.42, 0.42, 0.95]) {
      bar(
        part,
        'gloss',
        [side * (half + 0.005), level + 0.2, z],
        [side * (half - 0.05), top, z],
        0.026,
        CREAM,
        detail,
      );
    }
    for (const x of [-0.55, 0, 0.55]) {
      bar(
        part,
        'gloss',
        [x, level + 0.2, side * (long + 0.005)],
        [x, top, side * (long - 0.05)],
        0.022,
        CREAM,
        detail,
      );
    }
    part.add('gloss', soft([0.03, 0.62, 0.8], 0.012, detail), {
      at: [side * (half + 0.03), level - 0.14, 0],
      colour: '#a92b22',
    });
    if (detail === 2) continue;
    bar(
      part,
      'gold',
      [side * (half + 0.07), level + 0.02, -0.3],
      [side * (half + 0.07), level + 0.2, -0.3],
      0.018,
      PAINT.gold,
      1,
    );
    // Skis in a rack on the outside.
    for (const z of [0.62, 0.74]) {
      part.add('gloss', soft([0.03, 1.5, 0.08], 0.012, detail), {
        at: [side * (half + 0.09), level + 0.42, z],
        colour: z > 0.7 ? '#2f6fae' : PAINT.yellow,
      });
    }
    bar(
      part,
      'metal',
      [side * (half + 0.03), level - 0.25, 0.68],
      [side * (half + 0.15), level - 0.25, 0.68],
      0.03,
      PAINT.iron,
      1,
    );
  }
  for (const side of [-1, 1]) {
    seat(
      part,
      {
        at: [0, level, side * 0.74],
        width: 1.78,
        back: 0.5,
        colour: '#7a4a2c',
        turn: side > 0 ? 0 : Math.PI,
        legs: 0.36,
      },
      detail,
    );
  }
  bar(part, 'metal', [0, floor, 0], [0, top + 0.05, 0], 0.026, PAINT.gold, detail);
  bulb(part, [0.45, top + 0.06, 0], 0.07, detail);
  bulb(part, [-0.45, top + 0.06, 0], 0.07, detail);
  // The hanger bends round to the grip, which has four small wheels.
  part.add('metal', soft([0.3, 0.12, 1.1], 0.04, detail), {
    at: [0, top + 0.4, 0],
    colour: PAINT.iron,
  });
  part.add(
    'gloss',
    tube(
      [
        [0, top + 0.38, 0.34],
        [0, top + 0.62, 0.3],
        [0, -0.36, 0.12],
        [0, -0.06, 0],
      ],
      0.07,
      detail,
    ),
    { colour: RED },
  );
  part.add('metal', soft([0.18, 0.18, 0.62], 0.04, detail), {
    at: [0, -0.04, 0],
    colour: PAINT.iron,
  });
  for (const z of [-0.23, -0.08, 0.08, 0.23]) {
    part.add('gold', new CylinderGeometry(0.08, 0.08, 0.2, pick(detail, 14, 8, 5)), {
      at: [0, 0.07, z],
      turn: [0, 0, Math.PI / 2],
      colour: PAINT.brass,
    });
  }
  return part;
}

/** A mountain goat with great ridged horns, who stands on the very top and looks out. */
function ibex(part: Part, at: Point, turn: number, detail: Detail): void {
  const own = new Part();
  own.add(
    'matte',
    sculpt(
      blend(
        0.1,
        egg([0, 0.98, -0.1], [0.27, 0.3, 0.55]),
        sinew([
          [0, 1.1, 0.25, 0.23],
          [0, 1.42, 0.46, 0.15],
          [0, 1.62, 0.56, 0.13],
        ]),
        limb([0, 1.64, 0.58], [0, 1.5, 0.86], 0.12, 0.07),
        limb([0, 1.46, 0.78], [0, 1.27, 0.76], 0.05, 0.02),
        mirrored(limb([0.1, 1.68, 0.5], [0.27, 1.7, 0.44], 0.045, 0.02)),
        mirrored(
          sinew([
            [0.16, 0.85, 0.26, 0.11],
            [0.17, 0.45, 0.3, 0.06],
            [0.17, 0.04, 0.28, 0.05],
          ]),
        ),
        mirrored(
          sinew([
            [0.16, 0.9, -0.46, 0.15],
            [0.18, 0.5, -0.58, 0.07],
            [0.17, 0.04, -0.52, 0.05],
          ]),
        ),
        limb([0, 1.1, -0.6], [0, 1.0, -0.76], 0.06, 0.03),
      ),
      [-0.4, -0.05, -0.9],
      [0.4, 1.95, 1.05],
      pick(detail, 0.055, 0.09, 0.18),
      (_, y, z) => (y < 0.1 ? '#2b211a' : y < 0.72 && z > -0.2 ? '#6b5038' : '#a07d58'),
    ),
  );
  eyes(own, [0.1, 1.66, 0.66], 0.032, detail, { facing: 1 });
  for (const side of [-1, 1]) {
    const rings = pick(detail, 13, 8, 4);
    for (let index = 0; index < rings; index++) {
      const share = index / rings;
      const angle = share * 2.5;
      own.add(
        'wood',
        new SphereGeometry(
          0.085 * (1 - share * 0.62),
          pick(detail, 9, 6, 4),
          pick(detail, 7, 5, 3),
        ),
        {
          at: [
            side * (0.07 + share * 0.24),
            1.78 + Math.sin(angle) * 0.52,
            0.5 - (1 - Math.cos(angle)) * 0.42,
          ],
          colour: index % 2 ? '#6b5a48' : '#83705a',
        },
      );
    }
  }
  part.join(own, { at, turn: [0, turn, 0] });
}

/** The crag: a peak behind the line, and a roof of rock over it. */
function mountain(part: Part, detail: Detail): void {
  const cell = pick(detail, 0.36, 0.6, 1.0);
  const form = carve(
    0.3,
    blend(
      1.3,
      egg([-0.4, 2.6, -2.7], [7.6, 6.0, 2.6]),
      limb([1.4, 5.0, -3.0], [PEAK[0], PEAK[1] - 0.7, PEAK[2]], 2.5, 0.42),
      limb([1.8, 7.6, -3.0], [3.9, 7.9, -2.6], 1.1, 0.4),
      limb([1.2, 8.4, -3.0], [0.1, 8.9, -3.3], 0.8, 0.25),
      limb([-3.6, 4.0, -3.2], [-4.0, 7.6, -3.3], 2.0, 0.7),
      slab([0, 5.9, 0.4], [5.0, 0.9, 2.8], 0.8),
      egg([5.9, 1.2, -3.2], [2.3, 2.6, 2.0]),
      egg([-6.3, 0.9, -3.2], [2.1, 2.2, 2.0]),
    ),
    // The tunnel that the cabins hang in.
    slab([0, 2.1, 3.0], [14, 2.75, 3.3], 0.5),
    // The back is a cliff.
    slab([0, 6, -7.4], [14, 14, 2.1], 0.2),
  );
  crag(
    part,
    form,
    [
      [-9, -0.5, -6.2],
      [9, 12.4, 4.2],
    ],
    cell,
    { snow: 8.4 },
  );
}

/** One end of the station: a red gate that carries the wheels under the cable. */
function gate(part: Part, x: number, detail: Detail): void {
  const top = CABLE + 0.75;
  for (const z of [-0.2, 3.1]) {
    part.add('gloss', soft([0.34, top, 0.3], 0.05, detail), { at: [x, top / 2, z], colour: RED });
    part.add('matte', soft([0.62, 0.36, 0.6], 0.05, detail), {
      at: [x, 0.18, z],
      colour: '#c2bcae',
    });
  }
  part.add('gloss', soft([0.36, 0.34, 3.7], 0.06, detail), {
    at: [x, top + 0.1, 1.45],
    colour: RED,
  });
  part.add('gold', soft([0.42, 0.06, 3.76], 0.02, detail), {
    at: [x, top + 0.29, 1.45],
    colour: PAINT.gold,
  });
  bar(
    part,
    'metal',
    [x, top, LINE_Z + 0.4],
    [x, CABLE + 0.32, LINE_Z + 0.4],
    0.06,
    PAINT.iron,
    detail,
  );
  part.add('metal', soft([1.9, 0.1, 0.08], 0.02, detail), {
    at: [x, CABLE + 0.32, LINE_Z + 0.4],
    colour: PAINT.iron,
  });
  for (const dx of [-0.8, -0.4, 0, 0.4, 0.8]) {
    part.add('metal', new CylinderGeometry(0.16, 0.16, 0.08, pick(detail, 20, 10, 6)), {
      at: [x + dx, CABLE + 0.21, LINE_Z + 0.28],
      turn: [Math.PI / 2, 0, 0],
      colour: '#8d959c',
    });
    if (detail < 2) {
      part.add('gold', new CylinderGeometry(0.055, 0.055, 0.11, 10), {
        at: [x + dx, CABLE + 0.21, LINE_Z + 0.28],
        turn: [Math.PI / 2, 0, 0],
        colour: PAINT.brass,
      });
    }
  }
  const out = Math.sign(x);
  for (let index = 0; index < 9; index++) {
    bulb(part, [x + out * 0.2, top + 0.1, -0.15 + index * 0.4], 0.055, detail === 0 ? 1 : 2);
  }
}

/** A small observatory on the lower peak, with its telescope out. */
function observatory(part: Part, [x, y, z]: Point, detail: Detail): void {
  const round = pick(detail, 30, 16, 9);
  part.add('gloss', new CylinderGeometry(1.0, 1.08, 2.3, round), {
    at: [x, y, z],
    colour: CREAM,
  });
  part.add('gold', new TorusGeometry(1.03, 0.06, pick(detail, 8, 5, 3), round), {
    at: [x, y + 1.14, z],
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.gold,
  });
  dome(
    part,
    [x, y + 1.15, z],
    1.0,
    0.95,
    { colours: ['#5fa893', '#6fb8a2'], ribs: 12, spike: 0.24 },
    detail,
  );
  const [from, to]: [Point, Point] = [
    [x + 0.1, y + 1.5, z + 0.3],
    [x + 0.55, y + 2.15, z + 1.45],
  ];
  bar(part, 'gold', from, to, 0.17, PAINT.brass, detail);
  part.add('metal', new SphereGeometry(0.2, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
    at: to,
    colour: PAINT.iron,
  });
  for (const angle of [-0.55, 0.35]) {
    pane(
      part,
      {
        at: [x + Math.sin(angle) * 1.04, y + 0.55, z + Math.cos(angle) * 1.04],
        wide: 0.34,
        high: 0.62,
        turn: angle,
        arch: true,
        bars: [0, 1],
        frame: RED,
      },
      detail,
    );
  }
}

function station(detail: Detail): Part {
  const part = new Part();
  part.add('matte', rounded([17.7, 0.14, 11.7], 0.05, detail), {
    at: [0, 0.02, 0],
    colour: '#8aa568',
  });
  mountain(part, detail);
  for (const x of [-5.3, 5.3]) gate(part, x, detail);
  // A wooden floor under the cabins, and the deck in front of them.
  planks(part, [0, 0.2, 1.45], [10.4, 2.3], '#a9793f', detail);
  platform(
    part,
    {
      left: -5.9,
      right: 5.9,
      near: 2.68,
      far: 4.65,
      top: DECK,
      front: 5.6,
      ways: [WAY_IN, WAY_OUT],
    },
    detail,
  );
  // Windows cut in the rock, with a lamp between them, and a door for the engineer.
  const face = 0.18;
  for (const x of [-3.2, 3.2]) {
    part.add('wood', soft([1.9, 1.7, 0.3], 0.05, detail), {
      at: [x, 2.0, face - 0.12],
      colour: '#6b4527',
    });
    pane(
      part,
      { at: [x, 2.0, face + 0.02], wide: 1.5, high: 1.25, bars: [2, 1], frame: CREAM },
      detail,
    );
    for (const dx of [-0.5, 0, 0.5]) {
      posy(part, [x + dx, 1.12, face + 0.18], 0.19, detail, dx ? RED : PAINT.yellow);
    }
    part.add('wood', soft([1.6, 0.24, 0.32], 0.03, detail), {
      at: [x, 1.1, face + 0.16],
      colour: '#8a5a34',
    });
  }
  part.add('wood', soft([1.5, 2.5, 0.3], 0.05, detail), {
    at: [0, 1.4, face - 0.12],
    colour: '#6b4527',
  });
  part.add('gloss', soft([1.12, 2.15, 0.12], 0.04, detail), {
    at: [0, 1.3, face + 0.04],
    colour: RED,
  });
  part.add('gold', new SphereGeometry(0.06, 10, 7), {
    at: [0.4, 1.3, face + 0.14],
    colour: PAINT.gold,
  });
  for (const x of [-1.6, 1.6]) lantern(part, [x, 2.5, face + 0.24], 0.55, detail);

  // Whole trunks hold up the front of the roof of rock.
  for (const x of [-5.0, -1.7, 1.7, 5.0]) {
    beam(part, [x, 0, 3.02], [x, 5.3, 3.02], 0.3, '#7a5233');
    for (const side of [-1, 1]) {
      beam(part, [x, 4.1, 3.02], [x + side * 0.8, 5.0, 3.02], 0.18, '#7a5233');
    }
  }
  beam(part, [-5.6, 5.05, 3.02], [5.6, 5.05, 3.02], 0.32, '#6b4527');
  sign(
    part,
    'CABLE CARS',
    { at: [0, 5.75, 3.62], wide: 6.2, high: 1.1, board: '#8e2f2a', size: 0.62 },
    detail,
  );
  // Melting snow runs off the back of the peak into a trough of stones.
  waterfall(
    part,
    {
      from: [6.0, 3.3, -1.6],
      turn: -Math.PI / 2 + 0.5,
      foot: 0.2,
      over: 0.7,
      out: 0.6,
      wide: 0.45,
    },
    detail,
  );
  part.add('water', new CylinderGeometry(1.0, 1.0, 0.05, pick(detail, 26, 14, 8)), {
    at: [6.6, 0.16, -0.35],
    colour: '#3f97a6',
  });
  for (let stone = 0; stone < pick(detail, 12, 9, 6); stone++) {
    const angle = (stone / pick(detail, 12, 9, 6)) * Math.PI * 2;
    rock(part, [6.6 + Math.cos(angle) * 1.08, 0.12, -0.35 + Math.sin(angle) * 0.98], 0.26, detail, [
      '#8f887a',
      '#aaa294',
    ]);
  }
  observatory(part, [-4.0, 7.75, -3.3], detail);
  ibex(part, [PEAK[0], PEAK[1] - (detail === 2 ? 0.75 : 0.3), PEAK[2]], 0.35, detail);
  for (const [x, y, z, tall] of [
    [-7.4, 0, -0.9, 3.4],
    [7.9, 0, -4.6, 3.8],
    [-8.0, 0, -4.9, 3.0],
    [4.6, 6.2, -1.2, 1.7],
    [-1.6, 6.4, -1.0, 1.4],
  ] as const) {
    tree(part, 'pine', [x, y, z], tall, detail === 0 ? 1 : 2);
  }
  // Milk churns, and a goat bell on a post by the way in.
  for (const [x, z] of [
    [-7.4, 4.4],
    [-6.9, 4.7],
  ] as const) {
    part.add('metal', new CylinderGeometry(0.2, 0.24, 0.6, pick(detail, 16, 9, 6)), {
      at: [x, 0.38, z],
      colour: '#b9c0c4',
    });
    part.add('metal', new ConeGeometry(0.2, 0.2, pick(detail, 16, 9, 6), 1, true), {
      at: [x, 0.77, z],
      colour: '#a9b0b4',
    });
    part.add('metal', new CylinderGeometry(0.13, 0.11, 0.12, pick(detail, 16, 9, 6)), {
      at: [x, 0.87, z],
      colour: '#cfd4d6',
    });
  }
  for (const [x, z] of [
    [-6.5, 5.2],
    [-1.8, 5.2],
    [0, 5.25],
    [1.8, 5.2],
    [6.5, 5.2],
    [7.6, 4.6],
    [7.8, 2.9],
    [-7.9, 3.0],
  ] as const) {
    posy(part, [x, 0.08, z], 0.36, detail, x > 0 ? '#f7f3e4' : '#7a86d0');
  }
  for (const x of [-5.75, 5.75])
    flag(part, [x, DECK, 4.5], 2.7, x < 0 ? RED : PAINT.yellow, detail);
  frontage(part, 8.85, [3.4, 5.85], [WAY_IN, WAY_OUT], detail);
  return part;
}

export default {
  build: (detail) => ({ static: station(detail), cabin: cabin(detail) }),
  shading: 0.55,
  isApart: true,
} satisfies ModelSource;
