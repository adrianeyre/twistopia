import { ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { crystal, faceted } from '../kit/coaster.ts';
import { PAINT, bar, sheet, tube, twistedPole } from '../kit/fairground.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { around, blob, halo, polar, surroundings } from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import {
  FLAT,
  TURN,
  band,
  bench,
  deckRings,
  glint,
  horse,
  kerb,
  nameBoard,
  turned,
  twoSided,
} from '../kit/wheels.ts';
import type { Coat } from '../kit/wheels.ts';

const DECK = 5.75;
/** Heights on the deck are measured from its top. */
const CEILING = 4.55;
const EAVES = 6.2;
const ICE = {
  snow: '#fbfdff',
  shade: '#cfe2f2',
  pale: '#bfe3f5',
  blue: '#7cc0e6',
  deep: '#3f7fb8',
  night: '#26507f',
  glow: '#a5ecff',
  lilac: '#c9b8f2',
  silver: '#dbe6ee',
  berry: '#c2355a',
} as const;

/** A snowflake with six branched arms, facing +Z. */
function snowflake(
  part: Part,
  at: Point,
  size: number,
  turn: Point,
  detail: Detail,
  material: 'glow' | 'gloss' | 'metal' = 'glow',
  colour: string = ICE.glow,
): void {
  const flake = new Part();
  const thick = 0.07;
  around(6, (angle) => {
    const way = (out: number, bend = 0): Point => [
      Math.sin(angle + bend) * out,
      Math.cos(angle + bend) * out,
      0,
    ];
    bar(flake, material, [0, 0, 0], way(1), thick, colour, 2);
    if (detail === 2) return;
    for (const [from, long] of [
      [0.42, 0.24],
      [0.66, 0.2],
    ] as const)
      for (const side of [-1, 1]) {
        const root = way(from);
        const lean = angle + side * 0.9;
        bar(
          flake,
          material,
          root,
          [root[0] + Math.sin(lean) * long, root[1] + Math.cos(lean) * long, 0],
          thick * 0.75,
          colour,
          2,
        );
      }
    flake.add(material, new SphereGeometry(thick * 1.5, 6, 4), { at: way(1), colour });
  });
  part.join(flake, { at, turn, size });
}

/** A group of crystals that lean away from each other. */
function shards(
  part: Part,
  at: Point,
  size: number,
  count: number,
  detail: Detail,
  spread = 0.5,
): void {
  const colours = [ICE.glow, ICE.pale, ICE.lilac, '#8fd2f7'];
  crystal(part, at, [0, 0.3, 0], size, size * 0.17, ICE.glow);
  around(detail === 2 ? Math.ceil(count / 2) : count, (angle, index) => {
    const long = size * (0.45 + ((index * 5) % 4) * 0.11);
    const [dx, , dz] = polar(angle, size * 0.17, 0);
    crystal(
      part,
      [at[0] + dx, at[1] - 0.04, at[2] + dz],
      [Math.cos(angle) * spread, 0, -Math.sin(angle) * spread],
      long,
      long * 0.19,
      colours[index % 4] as string,
      index % 3 === 1 ? 'gloss' : 'glow',
    );
  });
}

/** The roof from its peak at 0 to its edge at 1. Snow has drifted over it in soft waves. */
const drift = (angle: number, share: number): [number, number] => [
  0.9 + (EAVES + 0.25 - 0.9) * share + Math.sin(angle * 9) * 0.1 * share ** 3,
  CEILING +
    0.62 +
    2.25 * (1 - share) ** 1.35 +
    Math.sin(angle * 5 + share * 7) * 0.09 * share +
    Math.sin(angle * 13 - share * 4) * 0.045 * share,
];

function canopy(part: Part, detail: Detail): void {
  const across = pick(detail, 108, 54, 22);
  part.add(
    'matte',
    sheet(across, pick(detail, 16, 8, 3), (u, v) => polar(u * TURN, ...drift(u * TURN, v)), true),
    {
      colour: (x, y, z) =>
        Math.sin(Math.atan2(x, z) * 5 + Math.hypot(x, z) * 1.3) > 0.55 && y < CEILING + 2.4
          ? ICE.shade
          : ICE.snow,
    },
  );
  // The snow curls over the edge in a thick, rounded lip.
  part.add(
    'matte',
    sheet(
      across,
      pick(detail, 6, 3, 1),
      (u, v) => {
        const angle = u * TURN;
        const [radius, y] = drift(angle, 1);
        const lap = 0.24 + 0.16 * Math.abs(Math.sin(angle * 9 + 0.6)) + 0.08 * Math.sin(angle * 23);
        const roll = v * Math.PI * 0.62;
        return polar(angle, radius + Math.sin(roll) * 0.1, y - (1 - Math.cos(roll)) * lap);
      },
      true,
    ),
    { colour: ICE.snow },
  );
  // Under the snow, a band of blue ice with a snowflake on every panel.
  part.add(
    'gloss',
    new CylinderGeometry(EAVES + 0.06, EAVES, 0.8, pick(detail, 72, 36, 16), 1, true),
    {
      at: [0, CEILING + 0.05, 0],
      colour: ICE.deep,
    },
  );
  part.add(
    'matte',
    sheet(
      pick(detail, 60, 30, 14),
      1,
      (u, v) => polar(u * TURN, EAVES - 0.05, CEILING + 0.45 - (1 - v) * 0.8),
      true,
    ),
    {
      colour: ICE.night,
    },
  );
  band(part, 'metal', EAVES + 0.03, CEILING - 0.34, 0.05, ICE.silver, detail);
  const panels = 18;
  around(panels, (angle, index) => {
    if (detail === 2) return;
    snowflake(
      part,
      polar(angle, EAVES + 0.1, CEILING + 0.02),
      0.27,
      [0, angle, index % 2 ? 0.52 : 0],
      detail,
    );
    bar(
      part,
      'metal',
      polar(angle + TURN / panels / 2, EAVES + 0.07, CEILING - 0.32),
      polar(angle + TURN / panels / 2, EAVES + 0.09, CEILING + 0.4),
      0.03,
      ICE.silver,
      2,
    );
  });
  // Icicles of every length.
  const icicles = pick(detail, 88, 44, 18);
  around(icicles, (angle, index) => {
    const long = 0.18 + ((index * 7) % 11) * 0.055 + random() * 0.12;
    part.add('glass', new ConeGeometry(0.055, long, pick(detail, 6, 5, 3), 1, true), {
      at: polar(angle, EAVES + 0.03 + (index % 3) * 0.02, CEILING - 0.34 - long / 2),
      turn: [Math.PI, 0, 0],
      colour: index % 4 ? '#dff4ff' : ICE.pale,
    });
  });
  halo(part, EAVES + 0.12, CEILING - 0.26, 36, 0.05, detail);
  // The ceiling glitters like the inside of a cave of ice.
  part.add(
    'gloss',
    faceted(
      sheet(pick(detail, 48, 24, 12), pick(detail, 8, 4, 2), (u, v) => {
        const angle = u * TURN;
        const radius = 1.2 + (EAVES - 1.25) * v;
        const rough = Math.sin(angle * 12 + v * 9) * Math.sin(v * 17) * 0.1 * (v < 0.98 ? 1 : 0);
        return polar(angle + Math.sin(v * 20) * 0.02, radius, CEILING + 0.55 - v * 0.1 + rough);
      }),
    ),
    {
      colour: (x, y, z) =>
        Math.sin(x * 2.1) * Math.cos(z * 1.9) + y * 0.01 > 0.1 ? '#d9f0ff' : '#aedbff',
    },
  );
  if (detail < 2)
    for (let index = 0; index < pick(detail, 60, 26, 0); index++)
      glint(
        part,
        polar(random() * TURN, 1.6 + random() * 4.3, CEILING + 0.36),
        0.03 + random() * 0.02,
        detail,
        '#e9fbff',
      );
}

function deck(detail: Detail): Part {
  const part = new Part();
  deckRings(
    part,
    {
      inner: 1,
      outer: DECK,
      colours: ['#b9ddf0', '#c9e7f6', '#a9d3ec', '#c2e2f3'],
      rings: 8,
      material: 'gloss',
    },
    detail,
  );
  band(part, 'metal', DECK + 0.02, -0.02, 0.055, ICE.silver, detail);
  if (detail < 2)
    // Looping marks that skates have left on the ice.
    for (let loop = 0; loop < 10; loop++) {
      const middle = (loop / 10) * TURN;
      const line = Array.from({ length: 26 }, (_, index) => {
        const t = index / 25;
        return polar(
          middle + (t - 0.5) * 0.8 + Math.sin(t * 9) * 0.05,
          3.92 + Math.sin(t * TURN) * 0.34 + (loop % 2) * 0.16,
          0.004,
        );
      });
      part.add('matte', tube(line, 0.012, 2), { colour: ICE.snow });
    }

  // A pillar of clear ice with a great frozen heart of crystals inside a ring of drifts.
  turned(
    part,
    'gloss',
    [
      [1.35, 0],
      [1.3, 0.14],
      [1.0, 0.3],
      [0.72, 0.8],
      [0.6, 1.8],
      [0.66, 2.9],
      [0.95, 3.8],
      [1.45, CEILING + 0.55],
    ],
    (_, y) => (y < 0.5 ? ICE.snow : y < 2.2 ? ICE.blue : ICE.pale),
    detail,
    [0, 0, 0],
    14,
  );
  around(pick(detail, 9, 7, 4), (angle, index) => {
    const tall = 1.2 + ((index * 4) % 5) * 0.32;
    crystal(
      part,
      polar(angle, 0.92, 0.08),
      [Math.cos(angle) * 0.13, index, -Math.sin(angle) * 0.13],
      tall,
      0.2,
      [ICE.glow, '#8fd2f7', ICE.lilac][index % 3] as string,
      index % 2 ? 'glow' : 'gloss',
    );
    if (detail === 2) return;
    part.add('matte', blob(detail, 12), {
      at: polar(angle + 0.35, 1.26, 0.04),
      size: [0.36, 0.2, 0.3],
      turn: [0, angle, 0],
      colour: ICE.snow,
    });
    crystal(
      part,
      polar(angle + 0.2, 1.08, CEILING + 0.32),
      [Math.PI + Math.cos(angle) * 0.2, 0, Math.sin(angle) * 0.2],
      0.7 + (index % 3) * 0.25,
      0.1,
      ICE.glow,
    );
  });
  if (detail < 2)
    around(4, (angle, index) =>
      snowflake(
        part,
        polar(angle + 0.4, 0.78, 2.5 + (index % 2) * 0.5),
        0.36,
        [0, angle + 0.4, 0],
        detail,
        'metal',
        ICE.silver,
      ),
    );
  canopy(part, detail);
  // The palace: spires of ice that stand up through the snow.
  const top = CEILING + 2.72;
  shards(part, [0, top - 0.25, 0], 2.55, 8, detail, 0.34);
  around(pick(detail, 6, 6, 3), (angle, index) =>
    shards(
      part,
      polar(angle + 0.5, 2.5, CEILING + 1.66 + (index % 2) * 0.04),
      0.85 + (index % 2) * 0.3,
      5,
      detail === 0 ? 1 : 2,
      0.45,
    ),
  );
  if (detail < 2)
    around(12, (angle) => {
      const [radius, y] = drift(angle, 0.72);
      glint(part, polar(angle, radius, y + 0.06), 0.07, detail, ICE.glow);
    });
  return part;
}

const frosted = (top: string, low: string) => (_: number, y: number, z: number) =>
  y > -0.42 + 0.05 * Math.sin(z * 17) ? top : y > -0.6 + 0.05 * Math.sin(z * 23) ? '#e3f1fa' : low;

function filly(coat: Coat, scarf: string, detail: Detail): Part {
  const part = horse(coat, detail);
  if (detail === 2) return part;
  // A knitted scarf that streams behind, and ice on its brow.
  part.add('cloth', new TorusGeometry(0.165, 0.045, 6, 18), {
    at: [0, 0.03, -0.6],
    turn: [1.05, 0, 0],
    colour: scarf,
  });
  for (const [lean, long] of [
    [0.1, 0.42],
    [-0.16, 0.32],
  ] as const)
    twoSided(
      part,
      'cloth',
      2,
      8,
      (u, v) => [
        0.17 + v * 0.13 + Math.sin(v * 6) * 0.012,
        0.02 - v * long,
        -0.6 + (u - 0.5) * 0.12 + v * lean,
      ],
      { colour: (_, y) => (Math.floor((y + 1) * 14) % 3 === 0 ? ICE.snow : scarf) },
    );
  for (const [y, z, long, lean] of [
    [0.44, -0.86, 0.2, 0.55],
    [0.42, -0.8, 0.13, 0.15],
    [0.4, -0.9, 0.11, 1.0],
  ] as const)
    crystal(part, [0, y, z], [-lean, 0, 0], long, 0.028, ICE.glow);
  around(6, (angle, index) =>
    glint(
      part,
      [Math.sin(angle) * 0.272, -0.28 + Math.cos(angle) * 0.272, index % 2 ? 0.35 : -0.27],
      0.024,
      detail,
      ICE.glow,
    ),
  );
  return part;
}

/** A sleigh for two, on silver runners. The seat is at the origin. */
function sleigh(detail: Detail): Part {
  const part = new Part();
  const across = pick(detail, 10, 6, 3);
  // One curved shell sweeps from the dash at the front, under the feet, and up behind the seat.
  const profile: readonly Point[] = [
    [0, 0.34, -0.92],
    [0, 0.12, -0.95],
    [0, -0.2, -0.86],
    [0, -0.4, -0.62],
    [0, -0.43, -0.2],
    [0, -0.36, 0.2],
    [0, -0.12, 0.42],
    [0, 0.22, 0.5],
    [0, 0.6, 0.6],
    [0, 0.76, 0.74],
  ];
  const along = (v: number): readonly [number, number] => {
    const place = Math.min(profile.length - 1.001, v * (profile.length - 1));
    const [a, b] = [profile[Math.floor(place)] as Point, profile[Math.floor(place) + 1] as Point];
    const t = place % 1;
    return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  };
  twoSided(
    part,
    'gloss',
    across,
    pick(detail, 26, 13, 7),
    (u, v) => {
      const [y, z] = along(v);
      return [(u - 0.5) * 1.36, y + Math.abs(u - 0.5) ** 4 * 1.1, z];
    },
    { colour: (_, y) => (y > 0.62 ? ICE.silver : ICE.deep) },
  );
  for (const side of [-1, 1]) {
    // Low sides, higher at the back than where people get in.
    twoSided(
      part,
      'gloss',
      pick(detail, 18, 10, 5),
      2,
      (u, v) => {
        const z = -0.92 + u * 1.5;
        const low = -0.42 + 0.5 * Math.max(0, Math.abs(z + 0.15) - 0.45) ** 1.6;
        const high = -0.02 + 0.46 * Math.abs((z + 0.2) / 0.75) ** 2.2;
        return [side * (0.67 + v * 0.03), low + (Math.min(high, 0.62) - low) * v, z];
      },
      { colour: ICE.blue },
    );
    part.add(
      'metal',
      tube(
        [
          [side * 0.55, 0.05, -1.05],
          [side * 0.55, -0.12, -1.18],
          [side * 0.55, -0.42, -1.05],
          [side * 0.55, -0.58, -0.7],
          [side * 0.55, -0.59, 0.1],
          [side * 0.55, -0.57, 0.75],
        ],
        0.032,
        detail,
      ),
      { colour: ICE.silver },
    );
    for (const z of [-0.5, 0.1])
      bar(
        part,
        'metal',
        [side * 0.55, -0.58, z],
        [side * 0.5, -0.38, z],
        0.024,
        ICE.silver,
        detail,
      );
    if (detail === 2) continue;
    snowflake(
      part,
      [side * 0.715, -0.16, -0.12],
      0.17,
      [0, side * (Math.PI / 2), 0],
      1,
      'metal',
      ICE.silver,
    );
    bar(part, 'metal', [side * 0.62, 0.32, -0.9], [side * 0.62, 0.6, -0.92], 0.018, ICE.silver, 1);
    part.add('bulb', blob(1), {
      at: [side * 0.62, 0.66, -0.92],
      size: [0.07, 0.09, 0.07],
      colour: PAINT.bulb,
    });
    part.add('metal', new ConeGeometry(0.09, 0.08, 8), {
      at: [side * 0.62, 0.77, -0.92],
      colour: ICE.silver,
    });
  }
  bench(
    part,
    { at: [0, 0, 0], wide: 1.2, cushion: ICE.berry, frame: ICE.night, back: 0.5, floor: 0.34 },
    detail,
  );
  bar(part, 'metal', [0, -1.0, 0], [0, -0.36, 0], 0.08, ICE.silver, detail);
  if (detail === 2) return part;
  bar(part, 'metal', [-0.66, 0.25, -0.36], [0.66, 0.25, -0.36], 0.024, ICE.silver, detail);
  // White fur along the back.
  for (let index = 0; index < 9; index++)
    part.add('cloth', blob(1), {
      at: [(index - 4) * 0.15, 0.53, 0.33],
      size: [0.1, 0.075, 0.09],
      colour: ICE.snow,
    });
  return part;
}

function pole(detail: Detail): Part {
  const part = new Part();
  part.add('metal', twistedPole(5.3, 0.03, detail), { at: [0, 0.75, 0], colour: '#cfe6f3' });
  if (detail < 2) {
    snowflake(part, [0, 1.42, 0], 0.17, [0, 0, 0], 1);
    for (const y of [0.4, 1.2, 1.62])
      part.add('metal', new TorusGeometry(0.045, 0.014, 5, 12), {
        at: [0, y, 0],
        turn: FLAT,
        colour: ICE.silver,
      });
  }
  return part;
}

function pine(part: Part, [x, z]: readonly [number, number], size: number, detail: Detail): void {
  bar(part, 'wood', [x, 0, z], [x, 0.6 * size, z], 0.12 * size, '#6b4a35', detail);
  const tiers = pick(detail, 5, 4, 2);
  for (let tier = 0; tier < tiers; tier++) {
    const share = tier / (tiers - 1);
    const [low, wide, tall] = [
      (0.4 + share * 1.9) * size,
      (0.98 - share * 0.6) * size,
      (1.15 - share * 0.35) * size,
    ];
    const across = pick(detail, 26, 14, 7);
    const cone = (lift: number, reach: number, top: number) =>
      sheet(
        across,
        3,
        (u, v) => {
          const angle = u * TURN;
          const ragged = 1 + Math.sin(angle * 7 + tier) * 0.1 * v;
          const radius = wide * reach * v ** 0.9 * ragged;
          return [
            x + Math.sin(angle) * radius,
            low + lift + tall * (1 - v) * top - v ** 4 * 0.06 * Math.cos(angle * 7 + tier),
            z + Math.cos(angle) * radius,
          ];
        },
        true,
      );
    part.add('leaf', cone(0, 1, 1), { colour: tier % 2 ? '#3d7a5c' : '#35694f' });
    if (detail < 2)
      part.add('matte', cone(0.075 * size + tall * 0.18, 0.8, 0.84), { colour: ICE.snow });
  }
}

function snowman(
  part: Part,
  [x, z]: readonly [number, number],
  scarf: string,
  hat: string,
  detail: Detail,
) {
  const body = new Part();
  for (const [y, size] of [
    [0.4, 0.5],
    [1.0, 0.36],
    [1.46, 0.26],
  ] as const)
    body.add('matte', blob(detail, 22), {
      at: [0, y, 0],
      size: [size, size * 0.94, size],
      colour: ICE.snow,
    });
  body.add(
    'cloth',
    new TorusGeometry(0.235, 0.065, pick(detail, 8, 5, 3), pick(detail, 24, 14, 8)),
    { at: [0, 1.25, 0], turn: FLAT, colour: scarf },
  );
  if (detail < 2) {
    body.add('gloss', new ConeGeometry(0.045, 0.3, 9), {
      at: [0, 1.45, 0.38],
      turn: [Math.PI / 2, 0, 0],
      colour: '#e8772e',
    });
    for (const side of [-1, 1]) {
      body.add('gloss', blob(1), {
        at: [side * 0.09, 1.54, 0.225],
        size: 0.032,
        colour: '#1d2024',
      });
      bar(body, 'wood', [side * 0.32, 1.05, 0], [side * 0.78, 1.34, 0.1], 0.025, '#5f4530', 1);
      bar(body, 'wood', [side * 0.62, 1.24, 0.065], [side * 0.7, 1.42, 0.05], 0.016, '#5f4530', 2);
    }
    for (let dot = 0; dot < 5; dot++)
      body.add('gloss', blob(1), {
        at: [(dot - 2) * 0.05, 1.37 + Math.abs(dot - 2) * 0.014, 0.235],
        size: 0.018,
        colour: '#1d2024',
      });
    for (const y of [0.88, 1.02, 1.14])
      body.add('gloss', blob(1), {
        at: [0, y, 0.345 - Math.abs(y - 1.0) * 0.12],
        size: 0.034,
        colour: '#1d2024',
      });
    body.add(
      'cloth',
      tube(
        [
          [0.12, 1.24, 0.24],
          [0.18, 1.05, 0.38],
          [0.16, 0.84, 0.42],
        ],
        0.05,
        1,
      ),
      { colour: scarf },
    );
  }
  body.add('cloth', new CylinderGeometry(0.18, 0.17, 0.3, pick(detail, 22, 12, 7)), {
    at: [0, 1.83, -0.02],
    colour: hat,
  });
  body.add('cloth', new CylinderGeometry(0.3, 0.3, 0.035, pick(detail, 24, 12, 7)), {
    at: [0, 1.67, -0.02],
    colour: hat,
  });
  body.add('cloth', new CylinderGeometry(0.182, 0.18, 0.07, pick(detail, 22, 12, 7)), {
    at: [0, 1.72, -0.02],
    colour: scarf,
  });
  part.join(body, { at: [x, 0.1, z], turn: [0, x > 0 ? -0.45 : 0.45, 0] });
}

function base(detail: Detail): Part {
  const part = new Part();
  kerb(part, { radius: DECK, colour: '#e6f1f9', pit: '#24445f', lip: ICE.blue }, detail);
  surroundings(part, { halfWidth: 7.2, halfDepth: 7.2, entrance: -3, exit: 3, until: 5.6 }, detail);
  for (const [x, z] of [
    [-6, -6],
    [6, -6],
    [6, 6],
    [-6, 6],
  ] as const) {
    const [sx, sz] = [Math.sign(x), Math.sign(z)];
    for (const [dx, dz, size] of [
      [0, 0, 1.15],
      [-1.15, 0.45, 0.62],
      [0.5, -1.2, 0.6],
    ] as const)
      part.add('matte', blob(detail, 22), {
        at: [x + sx * dx, 0, z + sz * dz],
        size: [size, 0.2, size],
        colour: ICE.snow,
      });
    if (z < 0) {
      pine(part, [x, z], 1.35, detail);
      pine(part, [x - sx * 1.05, z - 0.5], 0.72, detail);
      shards(part, [x + sx * 0.75, 0.08, z + 0.85], 0.75, 4, detail === 0 ? 1 : 2);
    } else {
      snowman(
        part,
        [x + sx * 0.1, z],
        sx < 0 ? ICE.berry : '#2f8f7a',
        sx < 0 ? '#2b2f3a' : '#6b3f8f',
        detail,
      );
      shards(part, [x - sx * 0.95, 0.04, z + 0.62], 0.6, 4, detail === 0 ? 1 : 2);
      shards(part, [x + sx * 0.75, 0.04, z - 0.8], 0.7, 4, detail === 0 ? 1 : 2);
    }
  }
  nameBoard(
    part,
    'FROST FILLIES',
    {
      at: [0, 1.45, 7.2],
      wide: 3.8,
      high: 0.72,
      board: ICE.night,
      ink: '#d9f6ff',
      edge: '#e6f1f9',
      letters: 'glow',
    },
    detail,
  );
  if (detail === 2) return part;
  // Snow lies along the top of the sign, and icicles hang below it.
  for (let index = 0; index < 11; index++) {
    part.add('matte', blob(1), {
      at: [(index - 5) * 0.34, 1.87 + (index % 2) * 0.02, 7.2],
      size: [0.24, 0.1 + (index % 3) * 0.02, 0.13],
      colour: ICE.snow,
    });
    part.add('glass', new ConeGeometry(0.03, 0.14 + (index % 4) * 0.05, 5), {
      at: [(index - 5) * 0.34, 1.0 - (index % 4) * 0.025, 7.2],
      turn: [Math.PI, 0, 0],
      colour: '#dff4ff',
    });
  }
  snowflake(part, [0, 2.4, 7.2], 0.5, [0, 0, 0], detail);
  return part;
}

const COATS: readonly (readonly [Coat, string])[] = [
  [
    {
      body: frosted('#fdfeff', '#a9d4ee'),
      mane: '#8ecbee',
      saddle: '#3f6fb8',
      cloth: '#dfeaf5',
      hoof: '#6f9fc4',
      isLeaping: true,
    },
    '#c2355a',
  ],
  [
    {
      body: frosted('#dcecf9', '#86b7dd'),
      mane: '#ffffff',
      saddle: '#7a4fa8',
      cloth: '#f4e9fb',
      hoof: '#557fa8',
      isLeaping: true,
    },
    '#2f8f7a',
  ],
  [
    {
      body: frosted('#f3ecff', '#b9a6e6'),
      mane: '#d8c9fa',
      saddle: '#b5446e',
      cloth: '#e4f3fb',
      hoof: '#8a78bd',
      isLeaping: true,
    },
    '#e0a030',
  ],
];

export default {
  build: (detail) => ({
    static: base(detail),
    deck: deck(detail),
    ...Object.fromEntries(
      COATS.map(([coat, scarf], index) => [`mount-${index}`, filly(coat, scarf, detail)]),
    ),
    'mount-3': sleigh(detail),
    pole: pole(detail),
  }),
  shading: 0.4,
  isApart: true,
} satisfies ModelSource;
