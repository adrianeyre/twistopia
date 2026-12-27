import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { cutout } from '../kit/buildings.ts';
import { bar, finial, lathe, rounded, sheet, tube, twistedPole } from '../kit/fairground.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { around, blob, halo, plaque, polar, star, surroundings } from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import {
  FLAT,
  TURN,
  band,
  bench,
  cloud,
  crescent,
  deckRings,
  glint,
  horse,
  kerb,
  nameBoard,
  turned,
  twoSided,
} from '../kit/wheels.ts';
import type { Coat } from '../kit/wheels.ts';

const DECK = 7;
/** Heights on the deck are measured from its top. */
const CEILING = 4.75;
const EAVES = 7.3;
const NIGHT = {
  deep: '#161f55',
  blue: '#2b3a86',
  violet: '#5b4aa8',
  pale: '#a9b9f2',
  cream: '#fdf0c4',
  gold: '#e9b949',
  star: '#ffe58a',
  silver: '#cdd6ea',
} as const;

/** Out from the middle and up, from the top of the dome at 0 to its edge at 1. */
const domeAt = (share: number): [number, number] => {
  const angle = share * Math.PI * 0.5;
  return [0.25 + (EAVES - 0.25) * Math.sin(angle) ** 0.92, CEILING + 0.35 + 3.0 * Math.cos(angle)];
};

/** A star that has a raised middle, for skies and spires. */
function brightStar(part: Part, at: Point, turn: Point, size: number, detail: Detail, points = 5) {
  part.add('glow', plaque(star(points, size, size * 0.42), size * 0.3, detail === 0 ? 1 : 2), {
    at,
    turn,
    colour: NIGHT.star,
  });
}

/** Stars joined up with lines, painted on the outside of the dome. */
const CONSTELLATIONS: readonly (readonly (readonly [number, number])[])[] = [
  [
    [0.05, 0.86],
    [0.2, 0.7],
    [0.36, 0.76],
    [0.52, 0.6],
    [0.72, 0.64],
    [0.86, 0.46],
  ],
  [
    [0.1, 0.5],
    [0.28, 0.66],
    [0.5, 0.86],
    [0.7, 0.72],
    [0.55, 0.52],
    [0.28, 0.66],
  ],
  [
    [0.14, 0.82],
    [0.34, 0.86],
    [0.42, 0.68],
    [0.62, 0.62],
    [0.8, 0.76],
    [0.6, 0.86],
    [0.42, 0.68],
  ],
];

function dome(part: Part, detail: Detail): void {
  const across = pick(detail, 72, 36, 18);
  const down = pick(detail, 16, 8, 4);
  part.add(
    'gloss',
    sheet(across, down, (u, v) => polar(u * TURN, ...domeAt(v)), true),
    {
      colour: (_, y) =>
        y > CEILING + 2.9 ? NIGHT.violet : y > CEILING + 1.5 ? NIGHT.blue : NIGHT.deep,
    },
  );
  // Inside, the dome is a night sky that comes out in stars.
  part.add(
    'matte',
    sheet(across, down, (u, v) => {
      const [radius, y] = domeAt(v);
      return polar(u * TURN, radius - 0.06, y - 0.1);
    }),
    { colour: (_, y) => (y > CEILING + 2 ? '#3b2f7d' : NIGHT.deep) },
  );
  if (detail < 2) {
    for (let index = 0; index < pick(detail, 150, 60, 0); index++) {
      const v = 0.32 + 0.66 * Math.sqrt(random());
      const [radius, y] = domeAt(v);
      const size = 0.025 + random() ** 3 * 0.05;
      glint(part, polar(random() * TURN, radius - 0.1, y - 0.16), size, detail, '#fff3c0');
    }
    const lift = (u: number, v: number): Point => {
      const [radius, y] = domeAt(v);
      return polar(u * TURN, radius + 0.03, y + 0.035);
    };
    for (let sector = 0; sector < 6; sector++) {
      const shape = CONSTELLATIONS[sector % 3] as (typeof CONSTELLATIONS)[number];
      const placed = shape.map(([u, v]) => [(sector + u) / 6, v] as const);
      placed.forEach(([u, v], index) => {
        const next = placed[index + 1];
        if (next) {
          const steps = 4;
          const line = Array.from({ length: steps + 1 }, (_, step) =>
            lift(u + ((next[0] - u) * step) / steps, v + ((next[1] - v) * step) / steps),
          );
          part.add('gold', tube(line, 0.018, 1), { colour: NIGHT.gold });
        }
        const [x, y, z] = lift(u, v);
        part.add('glow', new SphereGeometry(1, 10, 7), {
          at: [x, y, z],
          size: index % 2 ? 0.09 : 0.13,
          colour: NIGHT.star,
        });
      });
    }
  }
  // Ribs of gold, which meet under the great star.
  around(6, (angle) => {
    const line = Array.from({ length: 9 }, (_, index) => {
      const [radius, y] = domeAt(0.06 + (index / 8) * 0.94);
      return polar(angle, radius + 0.02, y + 0.03);
    });
    part.add('gold', tube(line, 0.045, detail === 0 ? 1 : 2), { colour: NIGHT.gold });
  });
}

/** Tilted hoops round a star, like an old model of the heavens. */
function sphereOfHeaven(part: Part, detail: Detail): void {
  const y = CEILING + 4.75;
  turned(
    part,
    'gold',
    [
      [1.05, CEILING + 3.05],
      [0.95, CEILING + 3.25],
      [0.5, CEILING + 3.38],
      [0.16, CEILING + 3.6],
      [0.12, CEILING + 4.3],
    ],
    NIGHT.gold,
    detail,
    [0, 0, 0],
    28,
  );
  const rounds = pick(detail, 56, 30, 14);
  for (const [size, turn, colour] of [
    [1.25, [0.3, 0, 0.2], NIGHT.gold],
    [1.12, [1.35, 0.35, 0], NIGHT.silver],
    [1.0, [0.55, 1.15, 0.5], NIGHT.gold],
  ] as const) {
    part.add(colour === NIGHT.gold ? 'gold' : 'metal', new TorusGeometry(size, 0.05, 6, rounds), {
      at: [0, y, 0],
      turn,
      colour,
    });
  }
  brightStar(part, [0, y, 0], [0, 0, 0], 0.72, detail, 8);
  brightStar(part, [0, y, 0], [0, Math.PI / 2, 0], 0.72, detail, 8);
  part.add('glow', blob(detail, 14), { at: [0, y, 0], size: 0.34, colour: '#fff6cf' });
  if (detail === 2) return;
  for (const [angle, size, colour] of [
    [0.4, 0.17, '#e8795a'],
    [2.5, 0.14, '#6fc3d8'],
    [4.4, 0.2, NIGHT.pale],
  ] as const)
    part.add('gloss', blob(detail, 14), {
      at: [Math.sin(angle) * 1.24, y + Math.cos(angle) * 0.36, Math.cos(angle) * 1.18],
      size,
      colour,
    });
}

function deck(detail: Detail): Part {
  const part = new Part();
  deckRings(
    part,
    { inner: 1.2, outer: DECK, colours: ['#46539e', '#46539e', '#6c78bd'], rings: 9 },
    detail,
  );
  band(part, 'gold', DECK + 0.02, -0.02, 0.055, NIGHT.gold, detail);
  // Stars let into the floor between the horses.
  if (detail < 2)
    around(12, (angle) => {
      part.add('gold', plaque(star(5, 0.3, 0.12), 0.04, 2), {
        at: polar(angle + TURN / 24, 4.72, 0.0),
        turn: [-Math.PI / 2, 0, angle],
        colour: NIGHT.gold,
      });
    });

  // The middle rises out of a bank of cloud, with a comet winding up it.
  turned(
    part,
    'gloss',
    [
      [1.75, 0],
      [1.7, 0.35],
      [1.35, 0.5],
      [1.15, 0.8],
      [1.0, 2.4],
      [1.1, 3.7],
      [1.5, 4.4],
      [2.1, CEILING + 0.6],
    ],
    (_, y) => (y < 0.5 ? NIGHT.pale : y < 2.4 ? NIGHT.violet : NIGHT.blue),
    detail,
  );
  around(detail === 2 ? 0 : 6, (angle, index) =>
    cloud(part, polar(angle, 1.5, 0.05), index % 2 ? 0.62 : 0.5, detail, {
      top: '#ffffff',
      under: '#b9c4ea',
    }),
  );
  if (detail < 2) {
    for (const [start, colour] of [
      [0, NIGHT.star],
      [Math.PI, '#8fe0f0'],
    ] as const) {
      const path = Array.from({ length: 22 }, (_, index) => {
        const v = index / 21;
        const y = 0.95 + v * 3.1;
        return polar(start + v * TURN * 1.1, 1.16 + 0.1 * Math.abs(v - 0.5) * 2, y);
      });
      part.add('glow', tube(path, 0.05, 1), { colour });
      const [x, y, z] = path.at(-1) as Point;
      brightStar(part, [x * 1.06, y, z * 1.06], [0, Math.atan2(x, z), 0], 0.36, detail);
    }
    around(26, (angle, index) => {
      const y = 1.2 + ((index * 7) % 26) * 0.105;
      glint(part, polar(angle, 1.12, y), 0.035, detail, '#fff3c0');
    });
  }

  dome(part, detail);
  sphereOfHeaven(part, detail);

  // The edge: a deep band with moons and stars, then a scalloped gold rim.
  turned(
    part,
    'gloss',
    [
      [EAVES + 0.02, CEILING - 0.42],
      [EAVES + 0.16, CEILING - 0.34],
      [EAVES + 0.12, CEILING + 0.3],
      [EAVES + 0.2, CEILING + 0.42],
      [EAVES - 0.05, CEILING + 0.5],
    ],
    NIGHT.violet,
    detail,
    [0, 0, 0],
    72,
  );
  part.add(
    'matte',
    lathe(
      [
        [EAVES - 0.1, CEILING + 0.4],
        [EAVES + 0.02, CEILING - 0.42],
      ],
      pick(detail, 60, 30, 14),
    ),
    { colour: NIGHT.deep },
  );
  for (const y of [CEILING - 0.36, CEILING + 0.4])
    band(part, 'gold', EAVES + 0.17, y, 0.05, NIGHT.gold, detail);
  const badges = 24;
  around(badges, (angle, index) => {
    if (detail === 2) return;
    const at = polar(angle, EAVES + 0.19, CEILING + 0.02);
    if (index % 2)
      part.add('gold', plaque(crescent(0.25, 0.21, 0.13, 12), 0.05, 2), {
        at,
        turn: [0, angle, 0.5],
        colour: NIGHT.gold,
      });
    else brightStar(part, at, [0, angle, 0], 0.26, detail);
    // Long and short drops hang from the rim, each with a star.
    const edge = angle + TURN / badges / 2;
    const long = index % 2 ? 0.34 : 0.6;
    bar(
      part,
      'gold',
      polar(edge, EAVES + 0.08, CEILING - 0.38),
      polar(edge, EAVES + 0.08, CEILING - 0.38 - long),
      0.012,
      NIGHT.gold,
      2,
    );
    brightStar(part, polar(edge, EAVES + 0.08, CEILING - 0.46 - long), [0, edge, 0], 0.13, detail);
  });
  halo(part, EAVES + 0.24, CEILING + 0.5, 48, 0.05, detail);
  halo(part, 3.0, CEILING + 3.02, 14, 0.05, detail);
  return part;
}

/** One wing, raised from the shoulder. It keeps clear of the rider's knee and arm. */
function wing(part: Part, side: number, colours: readonly string[], detail: Detail): void {
  const feathers = pick(detail, 8, 6, 3);
  for (const [layer, reach, lift] of [
    [0, 1, 0],
    [1, 0.66, 0.02],
  ] as const) {
    if (detail === 2 && layer) continue;
    for (let index = 0; index < feathers; index++) {
      const share = index / (feathers - 1);
      // The first feathers point up and out, and the last ones sweep back along the flank.
      const tilt = 1.05 - share * 0.95;
      const long = (0.98 - share * 0.42) * reach;
      const root: Point = [0.2 + share * 0.02, -0.14 + 0.1 * (1 - share), -0.56 + share * 0.3];
      const wide = 0.2 * (0.8 + 0.4 * reach);
      twoSided(
        part,
        'gloss',
        2,
        pick(detail, 5, 3, 1),
        (u, v) => {
          const half = (u - 0.5) * wide * Math.sin(Math.PI * (0.18 + v * 0.8)) ** 0.7;
          const out = long * v;
          const curl = v * v * 0.12;
          return [
            side * (root[0] + out * Math.cos(tilt) * 0.72 + lift + layer * 0.02),
            root[1] + out * Math.sin(tilt) + curl,
            root[2] + out * (0.1 + share * 0.62) + half,
          ];
        },
        { colour: colours[layer] as string, vary: 0.05 },
      );
    }
  }
}

function steed(coat: Coat, feathers: readonly string[], detail: Detail): Part {
  const part = horse(coat, detail);
  for (const side of [-1, 1]) wing(part, side, feathers, detail);
  if (detail === 2) return part;
  // A star on its brow, and a collar of small ones.
  brightStar(part, [0, 0.42, -0.9], [-0.7, Math.PI, 0], 0.075, detail);
  around(9, (angle) =>
    glint(
      part,
      [Math.sin(angle) * 0.215, -0.1 + Math.cos(angle) * 0.14, -0.53 - Math.cos(angle) * 0.16],
      0.026,
      detail,
      NIGHT.star,
    ),
  );
  return part;
}

/** A crescent moon with a cushion for two inside its curve. The seat is at the origin. */
function moonSeat(detail: Detail): Part {
  const part = new Part();
  const shape = crescent(0.92, 0.8, 0.34, pick(detail, 22, 12, 7));
  // Tipped back, so that one horn is behind the riders and the other is under their feet.
  const tip = new Part().add('gloss', cutout(shape, 1.34, detail), {
    at: [0, 0, -0.67],
    colour: NIGHT.cream,
  });
  for (const side of [-1, 1])
    tip.add('gold', plaque(crescent(0.955, 0.77, 0.36, pick(detail, 22, 12, 7)), 0.07, detail), {
      at: [0, 0, side * 0.68],
      colour: NIGHT.gold,
    });
  part.join(tip, { at: [0, 0.35, 0.1], turn: [0, Math.PI / 2, 0] });
  const whole = new Part().join(part, { turn: [0.62, 0, 0], at: [0, -0.02, 0] });
  bench(
    whole,
    {
      at: [0, 0, 0],
      wide: 1.18,
      cushion: NIGHT.violet,
      frame: NIGHT.gold,
      back: 0.42,
      floor: 0.24,
    },
    detail,
  );
  bar(whole, 'metal', [0, -1.3, 0.1], [0, -0.4, 0.1], 0.08, NIGHT.silver, detail);
  if (detail === 2) return whole;
  bar(whole, 'gold', [-0.68, 0.27, -0.32], [0.68, 0.27, -0.32], 0.024, NIGHT.gold, detail);
  for (const side of [-1, 1])
    bar(
      whole,
      'gold',
      [side * 0.68, 0.27, -0.32],
      [side * 0.68, -0.05, 0.02],
      0.024,
      NIGHT.gold,
      detail,
    );
  return whole;
}

function pole(detail: Detail): Part {
  const part = new Part();
  part.add('gold', twistedPole(5.2, 0.03, detail), { at: [0, 0.75, 0], colour: NIGHT.gold });
  if (detail < 2) {
    part.add('glow', blob(detail, 10), { at: [0, 1.3, 0], size: 0.07, colour: NIGHT.star });
    for (const y of [0.4, 1.2, 1.4])
      part.add('gold', new TorusGeometry(0.045, 0.014, 5, 12), {
        at: [0, y, 0],
        turn: FLAT,
        colour: NIGHT.gold,
      });
  }
  return part;
}

/** A planet with a ring, on a stand of cloud. */
function planet(
  part: Part,
  [x, y, z]: Point,
  size: number,
  colours: readonly string[],
  detail: Detail,
) {
  bar(part, 'gold', [x, 0, z], [x, y, z], 0.06, NIGHT.gold, detail);
  part.add('gloss', new SphereGeometry(size, pick(detail, 28, 14, 8), pick(detail, 20, 10, 6)), {
    at: [x, y, z],
    turn: [0.3, 0, 0.25],
    colour: (px, py) =>
      colours[
        Math.abs(Math.floor(((py - y) / size) * 3.2 + ((px - x) / size) * 0.8)) % colours.length
      ] as string,
  });
  part.add('gold', new TorusGeometry(size * 1.55, 0.05, 5, pick(detail, 40, 20, 10)), {
    at: [x, y, z],
    turn: [1.25, 0.25, 0],
    colour: NIGHT.gold,
  });
  part.add('glow', new TorusGeometry(size * 1.36, 0.04, 4, pick(detail, 40, 20, 10)), {
    at: [x, y, z],
    turn: [1.25, 0.25, 0],
    colour: NIGHT.pale,
  });
}

function base(detail: Detail): Part {
  const part = new Part();
  kerb(part, { radius: DECK, colour: '#8d97c9', pit: '#121736', lip: NIGHT.gold }, detail);
  surroundings(
    part,
    { halfWidth: 8.7, halfDepth: 8.7, entrance: -4.5, exit: 4.5, until: 6.4 },
    detail,
  );
  const planets = [
    ['#e8795a', '#f3b27a', '#c9543f'],
    ['#4fa9c4', '#8fd6de', '#3b80ab'],
    ['#e9b949', '#f6dd94', '#c98f35'],
    ['#8a68c4', '#c3a5e6', '#6a4aa8'],
  ];
  (
    [
      [-7.3, -7.3],
      [7.3, -7.3],
      [7.3, 7.3],
      [-7.3, 7.3],
    ] as const
  ).forEach(([x, z], index) => {
    planet(part, [x, z < 0 ? 2.5 : 1.55, z], z < 0 ? 0.62 : 0.48, planets[index] ?? [], detail);
    cloud(part, [x, 0, z], 0.8, detail, { under: '#c3cdf0' });
    cloud(part, [x - Math.sign(x) * 0.9, 0, z + Math.sign(z) * 0.55], 0.45, detail, {
      under: '#c3cdf0',
    });
  });
  nameBoard(
    part,
    'STAR STEEDS',
    { at: [0, 1.55, 8.7], wide: 4.6, high: 0.8, board: NIGHT.deep, ink: NIGHT.gold },
    detail,
  );
  if (detail === 2) return part;
  brightStar(part, [0, 2.38, 8.7], [0, 0, 0], 0.42, detail);
  for (const side of [-1, 1]) {
    brightStar(part, [side * 0.85, 2.2, 8.7], [0, 0, side * 0.2], 0.22, detail);
    part.add('gold', plaque(crescent(0.3, 0.25, 0.15, 12), 0.08, 1), {
      at: [side * 1.55, 2.24, 8.7],
      turn: [0, side > 0 ? 0 : Math.PI, 0.4],
      colour: NIGHT.gold,
    });
    finial(part, [side * 2.28, 2.1, 8.7], 0.14, detail);
  }
  part.add('gold', rounded([1.2, 0.05, 0.1], 0.02, 1), {
    at: [0, 2.06, 8.7],
    colour: NIGHT.gold,
  });
  part.add('metal', new CylinderGeometry(0.03, 0.03, 0.3, 6), {
    at: [0, 2.1, 8.7],
    colour: NIGHT.silver,
  });
  return part;
}

const HOOF = '#e2b04a';
const COATS: readonly (readonly [Coat, readonly string[]])[] = [
  [
    { body: '#f6f3ff', mane: '#7f8fe0', saddle: '#4b3f9c', cloth: '#d85a7a', hoof: HOOF },
    ['#ffffff', '#b9c6f7'],
  ],
  [
    { body: '#33407f', mane: '#f0c95a', saddle: '#a8324f', cloth: '#7fb7e8', hoof: HOOF },
    ['#8fa2ea', '#f3d88a'],
  ],
  [
    { body: '#c9a0dd', mane: '#fff4f8', saddle: '#1f6f8c', cloth: '#f2c04a', hoof: HOOF },
    ['#fff1fb', '#e0a4d0'],
  ],
];

export default {
  build: (detail) => ({
    static: base(detail),
    deck: deck(detail),
    ...Object.fromEntries(
      COATS.map(([coat, feathers], index) => [`mount-${index}`, steed(coat, feathers, detail)]),
    ),
    'mount-3': moonSeat(detail),
    pole: pole(detail),
  }),
  shading: 0.5,
  isApart: true,
} satisfies ModelSource;
