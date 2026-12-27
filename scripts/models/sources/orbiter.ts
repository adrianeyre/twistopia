import { ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { soft } from '../kit/buildings.ts';
import { PAINT, bar, lathe, sheet, tube } from '../kit/fairground.ts';
import {
  TURN,
  around,
  booth,
  bulbRing,
  bush,
  hoopAt,
  panelledDrum,
  put,
  round,
  shadedApart,
  star,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { bench, inlay, platform, puffs, rivets } from '../kit/spinners.ts';

/** As in the Ride's definition: the floor, the hinges, and the length of an arm. */
const FLOOR = 0.35;
const HINGE = { radius: 1.3, height: 1 };
const ARM = 3.9;
const MOON = 1.08;

const NIGHT = '#1b2350';
const DUSK = '#2f3f8f';
const GOLD = PAINT.gold;
const SUN = '#ffb326';

/** A telescope on three legs, pointed at the sky. */
function telescope(part: Part, at: Point, face: number, detail: Detail): void {
  const own = new Part();
  const sides = pick(detail, 24, 12, 7);
  around(3, (angle) =>
    bar(own, 'wood', [0, 1.25, 0], round(angle, 0.55, 0), 0.045, '#8a5a34', detail),
  );
  const barrel = new Part();
  for (const [from, to, radius, colour] of [
    [-0.75, -0.05, 0.13, GOLD],
    [-0.1, 0.65, 0.18, DUSK],
    [0.6, 1.35, 0.235, GOLD],
  ] as const) {
    barrel.add('gold', new CylinderGeometry(radius, radius, to - from, sides), {
      at: [0, (from + to) / 2, 0],
      colour,
    });
    barrel.add('gold', new TorusGeometry(radius + 0.01, 0.028, 6, sides), {
      at: [0, to, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: GOLD,
    });
  }
  barrel.add('glass', new CylinderGeometry(0.2, 0.2, 0.03, sides), {
    at: [0, 1.35, 0],
    colour: '#bfe0f0',
  });
  own.join(barrel, { at: [0, 1.38, 0], turn: [0.85, 0, 0] });
  part.join(own, { at, turn: [0, face, 0] });
}

function base(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      width: 6,
      depth: 6,
      door: 4.5,
      paving: '#7d86ad',
      edge: '#dcd3b8',
      radius: 7.75,
      top: FLOOR,
      side: NIGHT,
      floor: NIGHT,
      material: 'matte',
      steps: '#8a6a4a',
      bulbs: 90,
    },
    detail,
  );
  // The paths of the planets, with stars scattered between them.
  for (const [radius, wide, colour] of [
    [2.5, 0.05, GOLD],
    [3.8, 0.04, '#8fa0e6'],
    [5.2, 0.07, GOLD],
    [6.4, 0.04, '#8fa0e6'],
    [7.4, 0.09, GOLD],
  ] as const) {
    inlay(
      part,
      'gloss',
      { inner: radius - wide, outer: radius + wide, y: FLOOR + 0.008, colour },
      detail,
    );
  }
  if (detail < 2) {
    for (let index = 0; index < pick(detail, 90, 40, 0); index++) {
      const [angle, out] = [index * 2.4, 2.8 + Math.sqrt(random()) * 4.4];
      const size = 0.06 + random() * 0.13;
      part.add('gloss', star(index % 3 ? 4 : 5, size, size * 0.4, 0.012), {
        at: round(angle, out, FLOOR + 0.004),
        turn: [-Math.PI / 2, 0, index],
        colour: index % 4 ? '#f4efd8' : '#ffcf5a',
      });
    }
    // Signs along the outer path, one for every hour.
    around(24, (angle, index) => {
      part.add(
        'gloss',
        soft([index % 2 ? 0.05 : 0.09, 0.02, index % 2 ? 0.24 : 0.42], 0.006, detail),
        {
          at: round(angle, 7.0, FLOOR + 0.008),
          turn: [0, angle, 0],
          colour: GOLD,
        },
      );
    });
  }
  // A comet on a stand, with a tail of glass and gold.
  const comet = new Part();
  comet.add('bulb', new SphereGeometry(0.42, pick(detail, 22, 12, 7), pick(detail, 16, 8, 5)), {
    colour: '#fff0c0',
  });
  for (const [index, [turn, long, colour]] of (
    [
      [0, 2.3, SUN],
      [0.2, 1.8, '#f27a4b'],
      [-0.2, 1.8, '#8fd0f0'],
      [0.36, 1.2, '#8fd0f0'],
      [-0.36, 1.2, '#f27a4b'],
    ] as const
  ).entries()) {
    comet.add('gloss', new ConeGeometry(0.26 - index * 0.022, long, pick(detail, 14, 8, 5)), {
      at: [-Math.cos(turn) * long * 0.5, Math.sin(turn) * long * 0.5, 0],
      turn: [0, 0, Math.PI / 2 - turn],
      size: [1, 1, 0.7],
      colour,
    });
  }
  bar(part, 'gold', [-7.7, 0.08, -7.4], [-7.7, 2.5, -7.4], 0.07, GOLD, detail);
  part.join(comet, { at: [-7.5, 2.75, -7.3], turn: [0, 0.75, 0.35], size: 0.95 });
  telescope(part, [7.7, 0.08, -7.6], 2.4, detail);
  telescope(part, [7.75, 0.08, 7.5], 0.7, detail);
  put(
    part,
    booth({ wall: DUSK, roof: SUN, trim: '#f7f0dc' }, detail),
    [-7.7, 0.02, 7.6],
    0.7,
    0.85,
  );
  // Meteorites have landed in the flower beds.
  for (const [x, z, size] of [
    [-6.2, -8.0, 0.45],
    [8.1, -5.9, 0.38],
    [8.2, 5.8, 0.3],
  ] as const) {
    part.add('matte', new SphereGeometry(size, pick(detail, 12, 8, 5), pick(detail, 9, 6, 4)), {
      at: [x, 0.08 + size * 0.5, z],
      size: [1.15, 0.85, 1],
      colour: '#6d6a78',
    });
    if (detail === 2) continue;
    for (const [dx, dy, dz] of [
      [0.5, 0.6, 0.6],
      [-0.5, 0.8, 0.35],
      [0.1, 0.5, 0.95],
    ] as const) {
      part.add('matte', new TorusGeometry(size * 0.2, size * 0.07, 6, 12), {
        at: [x + dx * size, 0.08 + size * (0.5 + dy * 0.6), z + dz * size * 0.8],
        turn: [-0.7, dx, 0],
        colour: '#837f90',
      });
    }
  }
  bush(part, [-8.1, 0.05, -5.9], 0.72, '#4c8a5c', detail, '#f7e08a');
  bush(part, [6.1, 0.05, -8.1], 0.66, '#4c8a5c', detail, '#c9b0f0');
  bush(part, [-8.2, 0.05, 5.6], 0.62, '#4c8a5c', detail, '#c9b0f0');
  return part;
}

/** The sun, on a column that turns with the arms. */
function hub(detail: Detail): Part {
  const part = new Part();
  panelledDrum(
    part,
    {
      radius: 1.12,
      bottom: FLOOR,
      top: 1.42,
      panels: 12,
      colours: [NIGHT, DUSK],
      badge: (index) => ({
        material: 'gold',
        shape: star(index % 2 ? 8 : 4, 0.2, 0.08, 0.04),
        colour: GOLD,
      }),
    },
    detail,
  );
  part.add(
    'gloss',
    lathe(
      [
        [1.12, 1.42],
        [0.9, 1.62],
        [0.5, 1.85],
        [0.38, 2.3],
        [0.36, 3.4],
        [0.5, 3.8],
        [0.95, 4.1],
        [1.0, 4.25],
        [0, 4.25],
      ],
      pick(detail, 36, 18, 10),
    ),
    { colour: DUSK },
  );
  for (const [y, radius] of [
    [1.85, 0.52],
    [2.6, 0.4],
    [3.4, 0.4],
    [4.18, 1.0],
  ] as const) {
    hoopAt(part, 'gold', radius, 0.05, y, GOLD, detail);
  }
  bulbRing(part, 1.04, 4.1, 24, 0.05, detail);
  const middle = 5.75;
  part.add('bulb', new SphereGeometry(1.3, pick(detail, 40, 20, 10), pick(detail, 28, 14, 7)), {
    at: [0, middle, 0],
    colour: SUN,
  });
  // Rays in every direction: long straight ones, with wavy tongues of flame between them.
  const rays = pick(detail, 46, 46, 22);
  for (let index = 0; index < rays; index++) {
    const up = 1 - ((index + 0.5) / rays) * 1.72;
    const flat = Math.sqrt(Math.max(0, 1 - up * up));
    const angle = index * 2.399963;
    // None of them grows out of either face.
    if (Math.abs(Math.cos(angle - Math.PI / 6)) * flat > 0.74) continue;
    const isLong = index % 2 === 0;
    const long = isLong ? 0.95 : 0.6;
    const out: Point = [Math.sin(angle) * flat, up, Math.cos(angle) * flat];
    part.add('gloss', new ConeGeometry(isLong ? 0.2 : 0.26, long, pick(detail, 10, 7, 4)), {
      at: [
        out[0] * (1.26 + long / 2),
        middle + out[1] * (1.26 + long / 2),
        out[2] * (1.26 + long / 2),
      ],
      turn: [Math.acos(up), angle, 0],
      colour: isLong ? '#ffc23a' : '#f0823c',
    });
  }
  // A calm face, looking out over the way in.
  if (detail < 2) {
    for (const face of [0, Math.PI]) {
      const own = new Part();
      for (const side of [-1, 1]) {
        own.add('gloss', new SphereGeometry(0.15, 16, 10), {
          at: [side * 0.42, 0.22, 1.18],
          size: [1, 1.15, 0.5],
          colour: '#5a2a18',
        });
        own.add('gloss', new SphereGeometry(0.045, 8, 6), {
          at: [side * 0.42 + 0.05, 0.3, 1.255],
          colour: '#ffffff',
        });
        own.add('gloss', new SphereGeometry(0.19, 14, 9), {
          at: [side * 0.68, -0.16, 1.05],
          size: [1, 0.7, 0.4],
          turn: [0, side * 0.55, 0],
          colour: '#f58a4a',
        });
        own.add(
          'gloss',
          tube(
            [
              [side * 0.62, 0.5, 1.06],
              [side * 0.42, 0.58, 1.1],
              [side * 0.24, 0.52, 1.18],
            ],
            0.035,
            1,
          ),
          { colour: '#b0561e' },
        );
      }
      own.add(
        'gloss',
        tube(
          [
            [-0.42, -0.26, 1.2],
            [-0.22, -0.4, 1.245],
            [0, -0.45, 1.25],
            [0.22, -0.4, 1.245],
            [0.42, -0.26, 1.2],
          ],
          0.045,
          1,
        ),
        { colour: '#8a3a1c' },
      );
      own.add('gloss', new SphereGeometry(0.1, 12, 8), { at: [0, -0.02, 1.3], colour: '#ffcb5e' });
      part.join(own, { at: [0, middle, 0], turn: [0, face + Math.PI / 6, 0] });
    }
  }
  around(6, (angle) => {
    for (const side of [-1, 1]) {
      part.add('gold', soft([0.09, 0.5, 0.36], 0.03, detail), {
        at: [
          -Math.sin(angle) * HINGE.radius + Math.cos(angle) * side * 0.3,
          HINGE.height,
          -Math.cos(angle) * HINGE.radius - Math.sin(angle) * side * 0.3,
        ],
        turn: [0, angle, 0],
        colour: PAINT.brass,
      });
    }
  });
  return part;
}

/** A golden arm with a lattice under it. */
function arm(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 16, 9, 5);
  for (const side of [-1, 1]) {
    bar(part, 'gloss', [side * 0.2, 0, 0], [side * 0.1, 0, -ARM], 0.06, DUSK, detail);
  }
  bar(part, 'gloss', [0, -0.26, -0.1], [0, -0.1, -ARM], 0.05, DUSK, detail);
  const steps = pick(detail, 9, 6, 0);
  for (let index = 0; index < steps; index++) {
    const [a, b] = [index / steps, (index + 1) / steps];
    for (const side of [-1, 1]) {
      bar(
        part,
        'gold',
        [side * (0.2 - a * 0.1), 0, -a * ARM],
        [0, -0.26 + b * 0.16, -b * ARM],
        0.022,
        GOLD,
        2,
      );
      bar(
        part,
        'gold',
        [side * (0.2 - a * 0.1), 0, -a * ARM],
        [-side * (0.2 - b * 0.1), 0, -b * ARM],
        0.018,
        GOLD,
        2,
      );
    }
  }
  part.add('metal', new CylinderGeometry(0.13, 0.13, 0.72, sides), {
    turn: [0, 0, Math.PI / 2],
    colour: PAINT.steel,
  });
  part.add('metal', new CylinderGeometry(0.2, 0.22, 0.26, sides), {
    at: [0, -0.02, -ARM],
    colour: PAINT.steel,
  });
  for (let index = 0; index < pick(detail, 11, 6, 0); index++) {
    const share = 0.08 + index * (detail === 0 ? 0.08 : 0.15);
    for (const side of [-1, 1]) {
      part.add('bulb', new SphereGeometry(0.04, 7, 5), {
        at: [side * (0.2 - share * 0.1), 0.07, -share * ARM],
        colour: PAINT.bulb,
      });
    }
  }
  return part;
}

type World = 'ringed' | 'banded' | 'blue' | 'red' | 'icy' | 'cloudy';

/** A planet on a post, over a wheel that carries three moons. */
function planet(kind: World, detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 32, 16, 9);
  part.add('gloss', new CylinderGeometry(0.42, 0.34, 0.16, sides), {
    at: [0, 0.16, 0],
    colour: NIGHT,
  });
  around(3, (angle) => {
    const out: Point = [-Math.sin(angle) * 1.0, 0.12, -Math.cos(angle) * 1.0];
    bar(part, 'metal', [0, 0.12, 0], out, 0.075, PAINT.steel, detail);
  });
  part.add('gold', new CylinderGeometry(0.05, 0.075, 1.9, pick(detail, 12, 8, 5)), {
    at: [0, 1.15, 0],
    colour: PAINT.brass,
  });
  const [low, mid, high] = {
    ringed: ['#d9a865', '#f0cf96', '#c98d4e'],
    banded: ['#c8673c', '#f2d3a8', '#a84a32'],
    blue: ['#2f7fc4', '#58b068', '#f4fafc'],
    red: ['#c8472f', '#e0764a', '#8f2f24'],
    icy: ['#8fd4e4', '#d8f3f8', '#5fb0cf'],
    cloudy: ['#8a62c0', '#c79be8', '#f2dcf6'],
  }[kind] as [string, string, string];
  const paint = (x: number, y: number, z: number): string => {
    const wave = Math.sin(y * 13 + Math.sin(x * 4 + z * 5) * 0.8);
    if (kind === 'blue') {
      const land = Math.sin(x * 5 + 1) * Math.cos(z * 4.6) + Math.sin(y * 6 + x * 3) * 0.6;
      if (Math.abs(y - 2.5) > 0.46) return high;
      return land > 0.35 ? mid : low;
    }
    if (kind === 'red' || kind === 'icy') {
      const patch = Math.sin(x * 7 + 2) * Math.sin(y * 6) * Math.cos(z * 6.4 + 1);
      return patch > 0.25 ? mid : patch < -0.3 ? high : low;
    }
    return wave > 0.4 ? mid : wave < -0.5 ? high : low;
  };
  part.add('gloss', new SphereGeometry(0.56, pick(detail, 36, 18, 9), pick(detail, 26, 13, 7)), {
    at: [0, 2.5, 0],
    colour: paint,
  });
  if (kind === 'ringed') {
    const rings = new Part();
    for (const [inner, outer, colour] of [
      [0.72, 0.86, '#e8c98f'],
      [0.88, 1.02, '#b98552'],
    ] as const) {
      for (const flip of [false, true]) {
        rings.add(
          'gloss',
          sheet(
            pick(detail, 48, 24, 12),
            1,
            (u, v) => round(u * TURN, outer + (inner - outer) * v, 0),
            flip,
          ),
          { colour },
        );
      }
    }
    part.join(rings, { at: [0, 2.5, 0], turn: [0.4, 0, 0.2] });
  } else if (detail < 2) {
    if (kind === 'red') {
      for (const [angle, y] of [
        [0.4, 2.6],
        [2.2, 2.35],
        [4.4, 2.7],
        [5.4, 2.3],
      ] as const) {
        const out = Math.sqrt(0.56 ** 2 - (y - 2.5) ** 2);
        part.add('gloss', new TorusGeometry(0.1, 0.028, 6, 14), {
          at: round(angle, out, y),
          turn: [0, angle, 0],
          colour: high,
        });
      }
    } else if (kind === 'blue' || kind === 'cloudy') {
      for (const [angle, y] of [
        [0.8, 2.7],
        [2.9, 2.3],
        [5, 2.55],
      ] as const) {
        const [x, , z] = round(angle, 0.55, 0);
        puffs(
          part,
          [x, y, z],
          [
            [0, 0, 0, 0.11],
            [0.09 * Math.cos(angle), 0.01, -0.09 * Math.sin(angle), 0.08],
            [-0.1 * Math.cos(angle), -0.01, 0.1 * Math.sin(angle), 0.085],
          ],
          '#ffffff',
          detail,
        );
      }
    } else {
      part.add('gold', new TorusGeometry(0.585, 0.022, 6, sides), {
        at: [0, 2.5, 0],
        turn: [Math.PI / 2 - 0.35, 0, 0],
        colour: GOLD,
      });
    }
  }
  rivets(part, 0.4, 0.22, 10, 0.022, GOLD, detail);
  return part;
}

/** A crescent moon with a bench for two in the curve of it. It opens outwards, along -Z. */
function moon(body: string, crater: string, pad: string, detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 26, 14, 8);
  // A crescent, seen from the side: thick in the middle, with a point at each end.
  const ring = (u: number, v: number): Point => {
    const along = -1.72 + v * 3.02;
    const thick = 0.1 * Math.max(0, Math.cos((along + 0.2) * 0.98)) ** 0.7 + 0.015;
    const wide = 0.62 * Math.max(0, Math.cos((along + 0.2) * 0.92)) ** 0.45 + 0.03;
    const angle = u * TURN;
    const out = 0.84 + Math.cos(angle) * thick;
    return [
      Math.sin(angle) * wide,
      0.78 - Math.cos(along) * out * 1.12,
      Math.sin(along) * out - 0.02,
    ];
  };
  part.add('gloss', sheet(sides, pick(detail, 26, 13, 6), ring), { colour: body });
  const seat = bench({ width: 1.02, pad, shell: body, back: 0.6 }, detail);
  put(part, seat, [0, 0.45, -0.08]);
  if (detail === 2) return part;
  for (const [along, x, size] of [
    [0.75, 0.24, 0.12],
    [1.05, -0.16, 0.09],
    [0.5, -0.3, 0.1],
    [0.95, 0.02, 0.06],
  ] as const) {
    const out =
      0.72 +
      0.2 * Math.max(0, Math.cos((along + 0.2) * 0.98)) ** 0.7 * Math.sqrt(1 - (x / 0.62) ** 2);
    part.add('gloss', new TorusGeometry(size, size * 0.24, 6, 16), {
      at: [x, 0.78 - Math.cos(along) * out * 1.12, Math.sin(along) * out - 0.02],
      turn: [Math.PI / 2 - along, 0, 0],
      colour: crater,
    });
  }
  // A star hangs from the tip.
  part.add('bulb', star(5, 0.13, 0.055, 0.03), { at: [0, 0.62, 1.0], colour: '#ffe08a' });
  return part;
}

const WORLDS: readonly World[] = ['ringed', 'blue', 'red', 'cloudy', 'banded', 'icy'];

export default shadedApart((detail) => ({
  static: base(detail),
  hub: hub(detail),
  arm: arm(detail),
  ...Object.fromEntries(WORLDS.map((kind, index) => [`planet-${index}`, planet(kind, detail)])),
  'moon-0': moon('#f2ead2', '#cdbf98', '#4a5cc0', detail),
  'moon-1': moon('#c6cbe6', '#949cc6', '#c8472f', detail),
  'moon-2': moon('#f3cf73', '#cf9f3c', '#7a4fb0', detail),
})) satisfies ModelSource;

// Every moon hangs clear of the planet's own post.
if (MOON < 0.9) throw new Error('The moons of the Orbiter are too close to their planet');
