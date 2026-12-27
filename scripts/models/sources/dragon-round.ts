import { ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { bar, rounded, sheet, tube } from '../kit/fairground.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { around, blob, coil, polar, surroundings } from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import type { Form } from '../kit/sculpt.ts';
import {
  TURN,
  band,
  deckRings,
  eyes,
  glint,
  kerb,
  nameBoard,
  saddle,
  stirrups,
  turned,
  twoSided,
} from '../kit/wheels.ts';

const DECK = 7;
/** The ring that the dragons fly round, which their bodies bend to follow. */
const RADIUS = 5.6;
const SEGMENTS = 18;
/** Half of the distance from one rider to the next, along the ring. */
const HALF = (Math.PI * RADIUS) / SEGMENTS;
/** The volcano stands still, inside a hole in the deck. */
const FOOT = 3.6;
const PEAK = 7.3;
const LAVA = { hot: '#ffd257', warm: '#ff8a2a', cool: '#e2451b' } as const;
const ROCK = ['#4a4240', '#5a504b', '#3d3636', '#675a52'] as const;

const lumps = (angle: number, y: number): number =>
  Math.sin(angle * 5 + y * 0.9) * 0.24 +
  Math.sin(angle * 11 - y * 1.7) * 0.13 +
  Math.sin(angle * 3 - y * 3.1) * 0.07;

/** The side of the volcano, from its foot at 0 to the lip of its crater at 1. */
const slopeAt = (angle: number, share: number, out = 0): Point => {
  const y = PEAK * share;
  const radius =
    0.95 + (FOOT - 0.95) * Math.max(0, 1 - share) ** 1.55 + lumps(angle, y) * (1.1 - share * 0.6);
  return polar(angle, radius + out, y);
};

function volcano(part: Part, detail: Detail): void {
  const across = pick(detail, 88, 40, 14);
  const up = pick(detail, 34, 14, 5);
  part.add(
    'matte',
    sheet(across, up, (u, v) => slopeAt(u * TURN, v)),
    {
      colour: (x, y, z) => {
        const angle = Math.atan2(x, z);
        const glow = y > PEAK - 0.5;
        if (glow) return '#7a4636';
        const tone = Math.sin(angle * 9 + y * 2.1) + Math.sin(y * 5.3 + angle * 2);
        return ROCK[tone > 0.9 ? 3 : tone > 0 ? 1 : tone > -0.9 ? 0 : 2] as string;
      },
    },
  );
  // The crater, with a lake of lava a little below its lip.
  part.add(
    'matte',
    sheet(pick(detail, 48, 24, 12), 3, (u, v) => {
      const [x, y, z] = slopeAt(u * TURN, 1);
      const share = 1 - v * 0.42;
      return [x * share, y - v * 0.55, z * share];
    }),
    { colour: (_, y) => (y > PEAK - 0.2 ? '#7a4636' : '#b34a22') },
  );
  part.add('glow', new CylinderGeometry(0.78, 0.78, 0.06, pick(detail, 26, 14, 8)), {
    at: [0, PEAK - 0.42, 0],
    colour: LAVA.warm,
  });
  // Streams run down the sides, wider and cooler towards the foot.
  const streams = [0.35, 1.9, 3.1, 4.25, 5.4];
  streams.forEach((from, index) => {
    const long = [0.98, 0.7, 0.9, 0.62, 0.96][index] as number;
    const path = (v: number) =>
      from + Math.sin(v * 7 + index * 2) * 0.13 * v + Math.sin(v * 15 + index) * 0.035;
    for (const [wide, out, colour] of [
      [0.36, 0.035, LAVA.cool],
      [0.2, 0.07, LAVA.warm],
      [0.08, 0.1, LAVA.hot],
    ] as const) {
      if (detail === 2 && wide !== 0.36) continue;
      part.add(
        'glow',
        sheet(
          pick(detail, 4, 2, 1),
          pick(detail, 34, 14, 5),
          (u, v) => {
            const share = 1.002 - v * long;
            const angle = path(v);
            const radius = Math.hypot(slopeAt(angle, share)[0], slopeAt(angle, share)[2]);
            const swell = (0.55 + v * 0.75) * (v > 0.94 ? 1 - ((v - 0.94) / 0.06) * 0.6 : 1);
            const reach = ((u - 0.5) * wide * swell) / radius;
            return slopeAt(angle + reach, share, out * (1 - Math.abs(u - 0.5) * 0.9));
          },
          true,
        ),
        { colour },
      );
    }
  });
  if (detail === 2) return;
  // Boulders round its foot, and glowing cracks between some of them.
  around(pick(detail, 22, 12, 0), (angle, index) => {
    const size = 0.16 + random() * 0.2;
    part.add('matte', blob(detail, 8), {
      at: polar(angle + random() * 0.2, FOOT - 0.32 + random() * 0.14, 0.42),
      size: [size * 1.2, size, size],
      turn: [random(), random() * 3, 0.3],
      colour: ROCK[index % 4] as string,
      vary: 0.12,
    });
  });
  // Smoke drifts from the top, and sparks fly up through it.
  for (const [x, y, z, size] of [
    [0.1, 0.35, 0, 0.62],
    [-0.35, 0.95, 0.15, 0.55],
    [0.35, 1.25, -0.15, 0.66],
    [0.1, 1.9, 0.1, 0.5],
    [0.6, 2.2, 0, 0.4],
    [0.35, 2.6, 0.1, 0.27],
  ] as const)
    part.add('matte', blob(detail, 16), {
      at: [x, PEAK + y, z],
      size: [size, size * 0.86, size * 0.92],
      colour: (_, py) => (py < PEAK + 0.45 ? '#c98a6c' : py < PEAK + 1.2 ? '#a79c98' : '#c9c3bf'),
    });
  for (let index = 0; index < 16; index++) {
    const angle = index * 2.4;
    const out = 0.75 + (index % 4) * 0.16;
    glint(
      part,
      polar(angle, out, PEAK + 0.15 + (index % 5) * 0.34),
      0.045,
      detail,
      index % 2 ? LAVA.hot : LAVA.warm,
    );
  }
}

function deck(detail: Detail): Part {
  const part = new Part();
  deckRings(
    part,
    {
      inner: FOOT + 0.32,
      outer: DECK,
      colours: ['#6d625c', '#7d7068', '#6d625c', '#8b5a44'],
      rings: 8,
      material: 'matte',
    },
    detail,
  );
  for (const radius of [DECK + 0.02, FOOT + 0.33])
    band(part, 'metal', radius, -0.02, 0.06, '#b5703a', detail);
  if (detail === 2) return part;
  // A rocky collar for the strut under each rider, with embers between them.
  around(
    SEGMENTS,
    (angle, index) => {
      turned(
        part,
        'metal',
        [
          [0.24, 0],
          [0.22, 0.07],
          [0.13, 0.13],
          [0.12, 0.24],
          [0.075, 0.25],
        ],
        '#8a6a4c',
        detail,
        polar(angle, RADIUS, 0),
        14,
      );
      const between = angle + Math.PI / SEGMENTS;
      for (const [radius, colour] of [
        [6.72, LAVA.warm],
        [4.45, LAVA.hot],
      ] as const)
        part.add('glow', new CylinderGeometry(0.075, 0.09, 0.05, 6), {
          at: polar(between, radius, 0.015),
          colour: index % 2 ? colour : LAVA.cool,
        });
    },
    0.5,
  );
  return part;
}

interface Hide {
  readonly back: string;
  readonly side: string;
  readonly belly: string;
  readonly frill: string;
  readonly saddle: string;
}

/** A place on the ring, this far ahead of the rider. Its middle is on the rider's left. */
const bend = (ahead: number, y: number): [number, number, number] => [
  RADIUS * Math.cos(ahead / RADIUS) - RADIUS,
  y,
  -RADIUS * Math.sin(ahead / RADIUS),
];

const scales = (hide: Hide) => (x: number, y: number, z: number) => {
  if (y < -0.5) return Math.sin(z * 36) > 0.55 ? hide.side : hide.belly;
  const pattern = Math.sin(z * 21) * Math.sin(Math.atan2(x, y + 0.36) * 7);
  return pattern > 0.25 ? hide.back : hide.side;
};

/** A line of spikes along the back, each leaning back a little. */
function spikes(
  part: Part,
  places: readonly Point[],
  colour: string,
  size: number,
  detail: Detail,
) {
  for (const [index, at] of places.entries()) {
    if (detail === 2 && index % 2) continue;
    part.add('gloss', new ConeGeometry(0.09, 0.26, pick(detail, 6, 5, 3)), {
      at,
      size: [0.45 * size, size, size],
      turn: [0.45, 0, 0],
      colour,
    });
  }
}

/** A ruff of pointed fins, which hides the joint between one part of a dragon and the next. */
function ruff(part: Part, at: Point, radius: number, colours: readonly string[], detail: Detail) {
  const fins = pick(detail, 14, 12, 7);
  around(fins, (angle, index) => {
    twoSided(
      part,
      'gloss',
      2,
      pick(detail, 2, 1, 1),
      (u, v) => {
        const wide = (u - 0.5) * 0.19 * (1 - v * 0.92);
        const out = radius * (0.82 + v * 0.62) - Math.abs(u - 0.5) * 0.04;
        const place = angle + wide / radius;
        return [
          at[0] + Math.sin(place) * out,
          at[1] + Math.cos(place) * out,
          at[2] + v * 0.24 - 0.06,
        ];
      },
      { colour: colours[index % colours.length] as string },
    );
  });
}

function claw(part: Part, side: number, ahead: number, hide: Hide, detail: Detail): void {
  if (detail === 2) return;
  const [x, , z] = bend(ahead, 0);
  const knee: Point = [x + side * 0.46, -0.58, z + 0.12];
  const foot: Point = [x + side * 0.4, -0.86, z - 0.1];
  const leg = blend(
    0.05,
    limb([x + side * 0.2, -0.42, z], knee, 0.12, 0.07),
    limb(knee, foot, 0.065, 0.05),
    ...[-0.09, 0, 0.09].map((dx) =>
      limb(foot, [foot[0] + dx, foot[1] - 0.07, foot[2] - 0.15], 0.038, 0.022),
    ),
  );
  const [low, high] = [Math.min(x, knee[0]) - 0.24, Math.max(x, knee[0]) + 0.24];
  part.add(
    'gloss',
    sculpt(
      leg,
      [low, -1.02, z - 0.36],
      [high, -0.24, z + 0.3],
      pick(detail, 0.04, 0.066, 0.1),
      () => hide.side,
    ),
  );
}

const cellOf = (detail: Detail) => pick(detail, 0.047, 0.076, 0.2);

/** The straps and saddle that every rider has. */
function harness(part: Part, hide: Hide, detail: Detail): void {
  saddle(part, hide.saddle, detail);
  if (detail === 2) return;
  for (const z of [-0.26, 0.34])
    part.add('gold', new TorusGeometry(0.283, 0.02, 5, 20), {
      at: [z > 0 ? -0.01 : 0, -0.32, z],
      colour: '#e2a93b',
    });
  stirrups(part, detail, 0.31);
}

/** A length of body. Its ends meet the ones in front and behind, whatever the wave is doing. */
function body(hide: Hide, hasClaws: boolean, detail: Detail): Part {
  const part = new Part();
  const spine = Array.from({ length: 7 }, (_, index) => {
    const ahead = (index / 6 - 0.5) * 2 * (HALF + 0.02);
    const thick = 0.27 + 0.03 * Math.cos((index / 6 - 0.5) * Math.PI);
    return [...bend(ahead, -0.33), thick] as [number, number, number, number];
  });
  part.add(
    'gloss',
    sculpt(coil(spine), [-0.5, -0.72, -1.3], [0.36, 0.1, 1.3], cellOf(detail), scales(hide)),
  );
  ruff(part, bend(-HALF + 0.03, -0.33), 0.29, [hide.frill, hide.belly], detail);
  const behind = [-0.52, -0.68, -0.84].map((ahead) => bend(ahead, 0.02));
  const before = [0.86, 0.7, 0.54].map((ahead) => bend(ahead, 0.02));
  spikes(part, [...before, ...behind], hide.frill, 1, detail);
  if (hasClaws) for (const side of [-1, 1]) claw(part, side, -0.66, hide, detail);
  harness(part, hide, detail);
  return part;
}

function head(hide: Hide, detail: Detail): Part {
  const part = new Part();
  const neck = coil([
    [...bend(-HALF - 0.02, -0.33), 0.27],
    [...bend(-0.4, -0.33), 0.295],
    [...bend(0.1, -0.33), 0.29],
    [-0.02, -0.2, -0.46, 0.22],
    [-0.03, 0.06, -0.72, 0.165],
    [-0.03, 0.26, -0.86, 0.15],
  ]);
  const skull: Form = blend(
    0.06,
    egg([0, 0.36, -0.92], [0.17, 0.16, 0.2]),
    limb([0, 0.34, -1.02], [0, 0.28, -1.32], 0.115, 0.085),
    egg([0, 0.31, -1.34], [0.115, 0.075, 0.09]),
    mirrored(ball([0.055, 0.38, -1.36], 0.034)),
    mirrored(ball([0.115, 0.46, -0.98], 0.05)),
    // The lower jaw hangs open in a grin.
    limb([0, 0.2, -0.96], [0, 0.1, -1.25], 0.075, 0.055),
  );
  part.add(
    'gloss',
    sculpt(
      blend(0.07, neck, skull),
      [-0.5, -0.72, -1.52],
      [0.34, 0.62, 1.3],
      cellOf(detail) * 0.92,
      (x, y, z) => {
        if (z < -1.0 && y < 0.24 && y > 0.14) return '#7a1d24';
        if (z < -0.35 && z > -0.95 && z < -0.45 - (y + 0.3) * 0.62) return hide.belly;
        return z < -0.75 ? hide.side : scales(hide)(x, y, z);
      },
    ),
  );
  ruff(part, bend(-HALF + 0.03, -0.33), 0.29, [hide.frill, hide.belly], detail);
  spikes(
    part,
    [
      [0, 0.5, -0.74],
      [0, 0.36, -0.62],
      [0, 0.18, -0.5],
      bend(-0.52, 0.02),
      bend(-0.68, 0.02),
      bend(-0.84, 0.02),
    ],
    hide.frill,
    0.95,
    detail,
  );
  harness(part, hide, detail);
  // Horns, ears, whiskers and teeth.
  for (const side of [-1, 1]) {
    part.add(
      'gold',
      tube(
        [
          [side * 0.09, 0.47, -0.86],
          [side * 0.17, 0.62, -0.72],
          [side * 0.2, 0.68, -0.52],
        ],
        0.028,
        detail,
      ),
      { colour: '#efd9a4' },
    );
    if (detail === 2) continue;
    twoSided(
      part,
      'gloss',
      3,
      2,
      (u, v) => {
        const wave = Math.abs(Math.sin(u * Math.PI * 3)) * 0.05;
        const turn = -0.7 + u * 1.7;
        const reach = 0.05 + v * (0.25 + wave);
        return [
          side * (0.14 + Math.cos(turn) * reach * 0.8),
          0.34 + Math.sin(turn) * reach,
          -0.84 + v * 0.13,
        ];
      },
      { colour: hide.frill },
    );
    part.add(
      'gloss',
      tube(
        [
          [side * 0.08, 0.31, -1.38],
          [side * 0.24, 0.3, -1.42],
          [side * 0.36, 0.18, -1.28],
          [side * 0.42, 0.24, -1.1],
        ],
        0.012,
        1,
      ),
      { colour: hide.belly },
    );
    for (let tooth = 0; tooth < 4; tooth++)
      part.add('gloss', new ConeGeometry(0.016, 0.055, 5), {
        at: [side * (0.092 - tooth * 0.002), 0.225, -1.14 - tooth * 0.065],
        turn: [Math.PI, 0, 0],
        colour: '#fff8e6',
      });
    // Its reins.
    part.add(
      'gloss',
      tube(
        [
          [side * 0.12, 0.28, -1.05],
          [side * 0.19, 0.22, -0.66],
          [side * 0.06, 0.14, -0.3],
        ],
        0.012,
        1,
      ),
      { colour: hide.saddle },
    );
  }
  eyes(part, [0.13, 0.45, -1.04], 0.026, detail, { white: true });
  part.add('glow', blob(detail, 8), {
    at: [0, 0.2, -1.22],
    size: [0.045, 0.03, 0.09],
    colour: LAVA.warm,
  });
  return part;
}

function tail(hide: Hide, detail: Detail): Part {
  const part = new Part();
  const form = coil([
    [...bend(HALF + 0.02, -0.33), 0.27],
    [...bend(0.45, -0.33), 0.3],
    [...bend(-0.05, -0.34), 0.27],
    [-0.02, -0.4, 0.38, 0.185],
    [-0.04, -0.34, 0.6, 0.12],
    [-0.05, -0.1, 0.7, 0.085],
    [-0.05, 0.12, 0.62, 0.06],
    [-0.05, 0.28, 0.66, 0.04],
  ]);
  part.add(
    'gloss',
    sculpt(form, [-0.5, -0.74, -1.3], [0.36, 0.4, 0.92], cellOf(detail), scales(hide)),
  );
  spikes(
    part,
    [0.86, 0.7, 0.54].map((ahead) => bend(ahead, 0.02)),
    hide.frill,
    1,
    detail,
  );
  // A tuft like a flame at the very end.
  for (const [lean, long] of [
    [-0.5, 0.26],
    [0, 0.36],
    [0.5, 0.26],
  ] as const)
    part.add('gloss', blob(detail, 9), {
      at: [-0.05 + Math.sin(lean) * 0.12, 0.3 + Math.cos(lean) * long * 0.5, 0.67],
      turn: [0, 0, -lean],
      size: [0.06, long * 0.6, 0.045],
      colour: hide.frill,
    });
  harness(part, hide, detail);
  return part;
}

/** The strut that carries each rider. It slides through the deck, and never shows its lower end. */
function strut(detail: Detail): Part {
  const part = new Part();
  part.add('metal', new CylinderGeometry(0.055, 0.055, 2.2, pick(detail, 12, 7, 4), 1, true), {
    at: [0, -1.5, 0],
    colour: '#c9a36a',
  });
  if (detail === 2) return part;
  part.add('metal', new CylinderGeometry(0.16, 0.07, 0.24, pick(detail, 14, 8, 4)), {
    at: [0, -0.66, 0],
    colour: '#8a6a4c',
  });
  return part;
}

/** Speckled eggs in a nest of twigs. One of them has begun to hatch. */
function nest(part: Part, [x, z]: readonly [number, number], hatching: string, detail: Detail) {
  turned(
    part,
    'wood',
    [
      [1.0, 0.04],
      [1.12, 0.22],
      [0.98, 0.46],
      [0.78, 0.44],
      [0.6, 0.22],
      [0, 0.16],
    ],
    '#7a5a3c',
    detail,
    [x, 0, z],
    22,
  );
  if (detail < 2)
    around(pick(detail, 26, 12, 0), (angle, index) => {
      const lift = 0.16 + (index % 4) * 0.09;
      const [ax, , az] = polar(angle, 1.08, 0);
      const [bx, , bz] = polar(angle + 0.75, 1.02, 0);
      bar(
        part,
        'wood',
        [x + ax, lift, z + az],
        [x + bx, lift + 0.12, z + bz],
        0.035,
        index % 3 ? '#8d6b48' : '#64482f',
        2,
      );
    });
  const spots = (colour: string, spot: string) => (px: number, py: number, pz: number) =>
    Math.sin(px * 17) * Math.sin(py * 15 + 1) * Math.sin(pz * 16) > 0.28 ? spot : colour;
  const rounds = [pick(detail, 22, 12, 7), pick(detail, 16, 9, 5)] as const;
  for (const [dx, dz, size, colour, spot] of [
    [-0.32, 0.22, 0.4, '#e9dcc0', '#b5573a'],
    [0.36, 0.28, 0.36, '#bfe0d0', '#2f7d6e'],
  ] as const)
    part.add('gloss', new SphereGeometry(1, ...rounds), {
      at: [x + dx, 0.58, z + dz],
      size: [size * 0.8, size * 1.12, size * 0.8],
      turn: [0.15, 0, -dx * 0.5],
      colour: spots(colour, spot),
    });
  // A broken shell with a small dragon looking out.
  turned(
    part,
    'gloss',
    [
      [0.1, 0.2],
      [0.3, 0.32],
      [0.37, 0.54],
      [0.35, 0.72],
      [0.31, 0.7],
      [0.2, 0.36],
    ],
    '#e7d3ee',
    detail,
    [x + 0.02, 0.02, z - 0.36],
    18,
  );
  const baby = new Part();
  baby.add('gloss', blob(detail, 16), {
    at: [0, 0.94, -0.02],
    size: [0.19, 0.18, 0.2],
    colour: hatching,
  });
  baby.add('gloss', blob(detail, 12), {
    at: [0, 0.88, 0.17],
    size: [0.12, 0.09, 0.14],
    colour: hatching,
  });
  baby.add('gloss', blob(detail, 12), {
    at: [0, 0.68, -0.04],
    size: [0.16, 0.24, 0.16],
    colour: hatching,
  });
  if (detail < 2)
    for (const side of [-1, 1]) {
      baby.add('gloss', blob(1), { at: [side * 0.1, 1.02, 0.12], size: 0.05, colour: '#fffaf0' });
      baby.add('gloss', blob(1), {
        at: [side * 0.107, 1.025, 0.156],
        size: 0.026,
        colour: '#17120e',
      });
      baby.add('gold', new ConeGeometry(0.03, 0.14, 6), {
        at: [side * 0.09, 1.14, -0.06],
        turn: [-0.4, 0, -side * 0.3],
        colour: '#efd9a4',
      });
    }
  part.join(baby, { at: [x + 0.02, 0.02, z - 0.36], turn: [0, x > 0 ? -0.5 : 0.5, 0] });
}

/** Columns of basalt with a fire on top. */
function brazier(part: Part, [x, z]: readonly [number, number], detail: Detail): void {
  for (const [dx, dz, high, size] of [
    [0, 0, 1.75, 0.36],
    [0.58, 0.1, 1.05, 0.33],
    [-0.42, 0.42, 0.72, 0.33],
    [0.2, -0.56, 1.3, 0.32],
    [-0.5, -0.32, 0.44, 0.34],
  ] as const) {
    if (detail === 2 && size < 0.34) continue;
    part.add('matte', new CylinderGeometry(size, size * 1.06, high, 6), {
      at: [x + dx, high / 2, z + dz],
      colour: ROCK[Math.round(high * 7) % 4] as string,
      vary: 0.12,
    });
  }
  turned(
    part,
    'metal',
    [
      [0.12, 1.74],
      [0.2, 1.8],
      [0.36, 2.02],
      [0.4, 2.12],
      [0.33, 2.1],
      [0, 1.98],
    ],
    '#6b4a34',
    detail,
    [x, 0, z],
    16,
  );
  for (const [dx, dz, high, colour] of [
    [0, 0, 0.62, LAVA.warm],
    [0.12, 0.06, 0.42, LAVA.hot],
    [-0.12, 0.04, 0.46, LAVA.cool],
    [0.02, -0.13, 0.4, LAVA.hot],
  ] as const)
    part.add('glow', new ConeGeometry(0.13, high, pick(detail, 9, 6, 4), 1), {
      at: [x + dx, 2.04 + high / 2, z + dz],
      turn: [dz, 0, -dx * 1.4],
      colour,
    });
}

function base(detail: Detail): Part {
  const part = new Part();
  kerb(part, { radius: DECK, colour: '#857a70', pit: '#2b2220' }, detail);
  volcano(part, detail);
  surroundings(
    part,
    { halfWidth: 8.7, halfDepth: 8.7, entrance: -4.5, exit: 4.5, until: 6.4 },
    detail,
  );
  if (detail < 2)
    around(40, (angle, index) =>
      part.add('matte', rounded([0.98, 0.24, 0.46], 0.07, detail === 0 ? 1 : 2), {
        at: polar(angle, DECK + 0.52, 0.2),
        turn: [0, angle, 0],
        colour: ROCK[index % 4] as string,
        vary: 0.16,
      }),
    );
  brazier(part, [-7.4, -7.4], detail);
  brazier(part, [7.4, -7.4], detail);
  nest(part, [-7.35, 7.3], '#58b08a', detail);
  nest(part, [7.35, 7.3], '#d9784a', detail);
  nameBoard(
    part,
    'DRAGON ROUND',
    { at: [0, 1.6, 8.7], wide: 5, high: 0.86, board: '#3d3636', ink: '#ffb13b', edge: '#a8623a' },
    detail,
  );
  // A small flame on each end of the sign, and a dragon's eye between them.
  if (detail === 2) return part;
  for (const side of [-1, 1])
    part.add('glow', new ConeGeometry(0.1, 0.34, 8), {
      at: [side * 2.48, 2.34, 8.7],
      colour: LAVA.warm,
    });
  part.add('glow', blob(detail, 18), {
    at: [0, 2.26, 8.7],
    size: [0.42, 0.24, 0.1],
    colour: '#ffc23d',
  });
  part.add('gloss', blob(detail, 12), {
    at: [0, 2.26, 8.78],
    size: [0.055, 0.2, 0.05],
    colour: '#1b1210',
  });
  part.add('gloss', new TorusGeometry(0.33, 0.06, 6, 28), {
    at: [0, 2.26, 8.7],
    size: [1.3, 0.8, 1],
    colour: '#5fa05a',
  });
  return part;
}

const HIDES: readonly Hide[] = [
  { back: '#1f7a56', side: '#35a26d', belly: '#f0dc9a', frill: '#e8803a', saddle: '#7b2440' },
  { back: '#a3262b', side: '#d1443a', belly: '#f7d38c', frill: '#f2b632', saddle: '#28406f' },
  { back: '#3b3f9e', side: '#5a68cc', belly: '#cfe0f5', frill: '#e35a9a', saddle: '#c98a2c' },
];

export default {
  build: (detail) => ({
    static: base(detail),
    deck: deck(detail),
    ...Object.fromEntries(
      HIDES.flatMap((hide, index) => [
        [`mount-${index * 4}`, head(hide, detail)],
        [`mount-${index * 4 + 1}`, body(hide, false, detail)],
        [`mount-${index * 4 + 2}`, body(hide, true, detail)],
        [`mount-${index * 4 + 3}`, tail(hide, detail)],
      ]),
    ),
    pole: strut(detail),
  }),
  shading: 0.5,
  isApart: true,
} satisfies ModelSource;
