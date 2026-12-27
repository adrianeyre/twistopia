import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, bar, rounded, sheet, tube } from '../kit/fairground.ts';
import { bush, tufts } from '../kit/grounds.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { around, blob, cycle, polar, surroundings } from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import type { Form } from '../kit/sculpt.ts';
import { TURN, eyes, glint, nameBoard, saddle, stirrups, turned, twoSided } from '../kit/wheels.ts';

/** These follow the Ride's definition. The saddle of each bug is at its origin. */
const DECK = 0.2;
const TRACK = { radius: 3.5, half: 0.72, hills: 4, rise: 0.16 };
const BALL = { radius: 0.42, below: 1.12, ahead: 0.02 };
const HALF = 5.7;
const DISCO = { y: 5.05, radius: 0.98 };

const PICNIC = {
  red: '#c8372f',
  white: '#fbf4e6',
  pink: '#e97f9f',
  grass: '#6fa54e',
  light: '#86b95c',
  stem: '#4c8f47',
  leaf: '#5fa353',
  black: '#1f1c22',
  silver: '#d8e1e8',
} as const;

const hillAt = (angle: number): number => DECK + 0.26 + TRACK.rise * Math.sin(angle * TRACK.hills);

interface Bug {
  readonly body: string;
  readonly mark: string;
  readonly saddle: string;
}

/** Six legs, bent at the knee, whose feet stand on the ball. */
function legs(part: Part, colour: string, hips: readonly number[], detail: Detail, thick = 0.035) {
  for (const side of [-1, 1])
    hips.forEach((z, index) => {
      const place = (index - 1) * 0.17 - BALL.ahead;
      const out = 0.2 + (index === 1 ? 0.06 : 0);
      const foot: Point = [
        side * out,
        -BALL.below + Math.sqrt(BALL.radius ** 2 - out ** 2 - place ** 2) + 0.02,
        place,
      ];
      const knee: Point = [side * 0.47, -0.42 + (index === 1 ? 0.03 : 0), z * 0.8 + place * 0.5];
      const hip: Point = [side * 0.2, -0.4, z];
      if (detail === 2) {
        bar(part, 'gloss', hip, foot, thick, colour, 2);
        return;
      }
      bar(part, 'gloss', hip, knee, thick, colour, 1);
      bar(part, 'gloss', knee, foot, thick * 0.8, colour, 1);
      part.add('gloss', blob(1), { at: knee, size: thick * 1.35, colour });
      part.add('gloss', blob(1), { at: foot, size: [0.055, 0.035, 0.07], colour });
    });
}

/** Feelers that curl over, with a knob on each end. */
function feelers(
  part: Part,
  from: Point,
  reach: number,
  colour: string,
  knob: string,
  detail: Detail,
) {
  if (detail === 2) return;
  for (const side of [-1, 1]) {
    const line: Point[] = [
      [side * from[0], from[1], from[2]],
      [side * (from[0] + 0.07), from[1] + reach * 0.7, from[2] - 0.05],
      [side * (from[0] + 0.17), from[1] + reach, from[2] - 0.2],
    ];
    part.add('gloss', tube(line, 0.013, 1), { colour });
    part.add('gloss', blob(1), { at: line[2] as Point, size: 0.042, colour: knob });
  }
}

/** A small bow tie or a frill, because this is a dance. */
function bow(part: Part, at: Point, colour: string, detail: Detail): void {
  if (detail === 2) return;
  for (const side of [-1, 1])
    part.add('cloth', blob(1), {
      at: [at[0] + side * 0.08, at[1], at[2]],
      turn: [0, 0, side * 0.35],
      size: [0.09, 0.06, 0.035],
      colour,
    });
  part.add('gold', blob(1), { at: [at[0], at[1], at[2] - 0.02], size: 0.032, colour: PAINT.gold });
}

const smile = (part: Part, y: number, z: number, wide: number, detail: Detail) => {
  if (detail === 2) return;
  part.add(
    'gloss',
    tube(
      [
        [-wide, y + 0.03, z + 0.045],
        [-wide * 0.4, y - 0.01, z],
        [wide * 0.4, y - 0.01, z],
        [wide, y + 0.03, z + 0.045],
      ],
      0.01,
      1,
    ),
    { colour: PICNIC.red },
  );
};

function ladybird({ body, mark, saddle: seat }: Bug, detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.044, 0.07, 0.13);
  part.add(
    'gloss',
    sculpt(
      egg([0, -0.4, 0.2], [0.46, 0.36, 0.64]),
      [-0.56, -0.86, -0.56],
      [0.56, 0.08, 0.96],
      cell,
      (_, y) => (y < -0.56 ? mark : body),
    ),
  );
  part.add(
    'gloss',
    sculpt(
      blend(
        0.06,
        egg([0, -0.3, -0.52], [0.31, 0.28, 0.24]),
        egg([0, -0.17, -0.78], [0.22, 0.21, 0.19]),
      ),
      [-0.42, -0.68, -1.08],
      [0.42, 0.14, -0.2],
      cell,
      (x, y, z) => (z > -0.62 && Math.abs(x) > 0.15 && y > -0.24 ? PICNIC.white : mark),
    ),
  );
  if (detail < 2) {
    const [middle, sizes]: [Point, Point] = [
      [0, -0.4, 0.2],
      [0.46, 0.36, 0.64],
    ];
    for (const side of [-1, 1])
      for (const [x, y, z, size] of [
        [0.62, 0.62, 0.28, 0.11],
        [0.4, 0.62, 0.78, 0.1],
        [0.92, 0.2, -0.12, 0.12],
        [0.8, 0.12, 0.62, 0.11],
        [0.6, 0.62, -0.55, 0.1],
      ] as const)
        spot(part, middle, sizes, [side * x * 0.46, y * 0.36, z * 0.64], size, mark);
    const seam = Array.from({ length: 9 }, (_, index): Point => {
      const along = 0.5 + (index / 8) * 2.4;
      return [0, middle[1] + Math.sin(along) * sizes[1], middle[2] - Math.cos(along) * sizes[2]];
    });
    part.add('gloss', tube(seam, 0.014, 1), { colour: mark });
  }
  eyes(part, [0.115, -0.1, -0.9], 0.036, detail, { white: true });
  smile(part, -0.25, -0.955, 0.08, detail);
  feelers(part, [0.07, 0.01, -0.82], 0.2, mark, body, detail);
  legs(part, mark, [-0.42, 0.1, 0.55], detail);
  bow(part, [0, -0.42, -0.78], seat, detail);
  return finish(part, seat, detail);
}

function stagBeetle({ body, mark, saddle: seat }: Bug, detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.044, 0.07, 0.13);
  part.add(
    'gloss',
    sculpt(
      egg([0, -0.38, 0.26], [0.38, 0.33, 0.64]),
      [-0.5, -0.8, -0.5],
      [0.5, 0.06, 1.02],
      cell,
      () => body,
    ),
  );
  // Fine grooves run down its wing cases.
  if (detail < 2)
    for (const lean of [-1.15, -0.75, -0.36, 0, 0.36, 0.75, 1.15]) {
      const groove = Array.from({ length: 9 }, (_, index): Point => {
        const along = 0.45 + (index / 8) * 2.3;
        const round = Math.sin(along);
        return [
          Math.sin(lean) * round * 0.38,
          -0.38 + Math.cos(lean) * round * 0.33,
          0.26 - Math.cos(along) * 0.64,
        ];
      });
      part.add('gold', tube(groove, 0.011, 1), { colour: '#c9a24a' });
    }
  const horn: Form = mirrored(
    blend(
      0.03,
      limb([0.09, -0.3, -0.92], [0.26, -0.26, -1.06], 0.055, 0.045),
      limb([0.26, -0.26, -1.06], [0.24, -0.16, -1.24], 0.045, 0.03),
      limb([0.24, -0.16, -1.24], [0.1, -0.1, -1.34], 0.03, 0.014),
      limb([0.26, -0.22, -1.12], [0.15, -0.18, -1.14], 0.026, 0.012),
    ),
  );
  part.add(
    'gloss',
    sculpt(
      blend(
        0.05,
        egg([0, -0.34, -0.48], [0.35, 0.27, 0.22]),
        egg([0, -0.28, -0.8], [0.25, 0.19, 0.18]),
        horn,
      ),
      [-0.46, -0.7, -1.42],
      [0.46, 0.06, -0.2],
      cell * 0.85,
      (_, y, z) => (z < -0.92 ? '#c98a3c' : z > -0.6 && y > -0.3 ? body : mark),
    ),
  );
  eyes(part, [0.17, -0.17, -0.86], 0.03, detail, { white: true });
  feelers(part, [0.13, -0.12, -0.82], 0.2, mark, '#c98a3c', detail);
  legs(part, mark, [-0.42, 0.1, 0.55], detail, 0.04);
  bow(part, [0, -0.52, -0.72], seat, detail);
  return finish(part, seat, detail);
}

function grasshopper({ body, mark, saddle: seat }: Bug, detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.042, 0.068, 0.13);
  part.add(
    'gloss',
    sculpt(
      blend(
        0.07,
        limb([0, -0.36, -0.42], [0, -0.4, 0.3], 0.265, 0.24),
        limb([0, -0.4, 0.3], [0, -0.32, 0.86], 0.24, 0.08),
        limb([0, -0.26, -0.5], [0, -0.06, -0.72], 0.2, 0.17),
        egg([0, 0.02, -0.78], [0.17, 0.21, 0.16]),
        egg([0, -0.12, -0.88], [0.12, 0.13, 0.1]),
      ),
      [-0.38, -0.76, -1.08],
      [0.38, 0.32, 1.02],
      cell,
      (_, y, z) =>
        y < -0.44 + 0.1 * Math.max(0, z) ? (Math.sin(z * 30) > 0 ? mark : '#e7efb0') : body,
    ),
  );
  for (const side of [-1, 1]) {
    // Folded wings, and the great back legs whose knees stick up behind the rider.
    twoSided(
      part,
      'gloss',
      3,
      pick(detail, 6, 4, 2),
      (u, v) => [
        side * (0.235 - v * 0.08 + Math.sin(v * 3) * 0.05),
        -0.3 + (u - 0.5) * 0.3 * Math.sin(0.5 + v * 2.4) + v * 0.12,
        0.32 + v * 0.82,
      ],
      { colour: mark },
    );
    const [hip, knee, foot]: [Point, Point, Point] = [
      [side * 0.25, -0.4, 0.24],
      [side * 0.42, 0.34, 0.86],
      [side * 0.26, -0.86, 0.2],
    ];
    part.add(
      'gloss',
      sculpt(
        limb(hip, knee, 0.125, 0.045),
        [side > 0 ? 0.08 : -0.56, -0.56, 0.06],
        [side > 0 ? 0.56 : -0.08, 0.44, 0.96],
        cell,
        () => body,
      ),
    );
    bar(part, 'gloss', knee, foot, 0.03, mark, detail);
    if (detail < 2) part.add('gloss', blob(1), { at: knee, size: 0.062, colour: mark });
  }
  eyes(part, [0.135, 0.1, -0.86], 0.038, detail, { white: true });
  smile(part, -0.12, -0.985, 0.06, detail);
  feelers(part, [0.05, 0.2, -0.8], 0.26, mark, seat, detail);
  legs(part, body, [-0.48, -0.16, 0.1], detail, 0.032);
  bow(part, [0, -0.3, -0.82], seat, detail);
  return finish(part, seat, detail);
}

function ant({ body, mark, saddle: seat }: Bug, detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.042, 0.068, 0.13);
  part.add(
    'gloss',
    sculpt(
      blend(
        0.05,
        egg([0, -0.3, 0.68], [0.31, 0.29, 0.38]),
        ball([0, -0.36, 0.3], 0.13),
        egg([0, -0.33, -0.08], [0.25, 0.25, 0.38]),
        limb([0, -0.28, -0.42], [0, -0.14, -0.58], 0.11, 0.1),
        egg([0, -0.04, -0.76], [0.25, 0.24, 0.23]),
        mirrored(limb([0.07, -0.17, -0.94], [0.03, -0.2, -1.02], 0.035, 0.02)),
      ),
      [-0.4, -0.72, -1.12],
      [0.4, 0.28, 1.14],
      cell,
      (_, _y, z) => (z > 0.4 && Math.sin(z * 24) > 0.45 ? mark : body),
    ),
  );
  eyes(part, [0.14, 0.03, -0.92], 0.042, detail, { white: true });
  feelers(part, [0.09, 0.16, -0.8], 0.22, body, mark, detail);
  legs(part, body, [-0.34, -0.05, 0.24], detail);
  // It carries off a crumb of cake, as ants do.
  if (detail < 2) {
    part.add('matte', rounded([0.3, 0.13, 0.24], 0.04, 1), {
      at: [0, 0.06, 0.8],
      turn: [0.1, 0.3, 0],
      colour: '#e8c27e',
    });
    part.add('gloss', rounded([0.31, 0.06, 0.25], 0.025, 1), {
      at: [0, 0.15, 0.81],
      turn: [0.1, 0.3, 0],
      colour: PICNIC.pink,
    });
    part.add('gloss', blob(1), { at: [0, 0.22, 0.81], size: 0.06, colour: PICNIC.red });
  }
  bow(part, [0, -0.27, -0.72], seat, detail);
  return finish(part, seat, detail);
}

function finish(part: Part, colour: string, detail: Detail): Part {
  saddle(part, colour, detail);
  stirrups(part, detail, 0.34);
  return part;
}

/** A spot that lies flat on an egg shape, facing out from its middle. */
function spot(part: Part, middle: Point, sizes: Point, way: Point, size: number, colour: string) {
  const long = Math.hypot(way[0] / sizes[0], way[1] / sizes[1], way[2] / sizes[2]);
  const at: Point = [
    middle[0] + way[0] / long,
    middle[1] + way[1] / long,
    middle[2] + way[2] / long,
  ];
  const [nx, ny, nz] = [0, 1, 2].map(
    (axis) => (way[axis] as number) / (sizes[axis] as number) ** 2,
  ) as unknown as Point;
  const flat = Math.hypot(nx, nz);
  const one = new Part().add('gloss', new SphereGeometry(1, 12, 5), {
    size: [size, size, 0.022],
    colour,
  });
  part.join(new Part().join(one, { turn: [-Math.atan2(ny, flat), 0, 0] }), {
    at,
    turn: [0, Math.atan2(nx, nz), 0],
  });
}

/** A striped beach ball, a glass marble with a twist in it, and a spotted ball. */
function rollingBall(kind: number, detail: Detail): Part {
  const part = new Part();
  // Each stripe is a strip from one end to the other, so its edges are clean. It rolls about X.
  const stripes = kind === 2 ? 1 : 12;
  const coats = [
    [PICNIC.red, PICNIC.white, '#2f7fb8', PICNIC.white, '#f2b632', PICNIC.white],
    ['#4a57b8', '#8f6fd0', '#f7f3ff', '#58c4c9'],
    ['#e0568a'],
  ][kind] as string[];
  const twist = kind === 1 ? 1.5 : 0;
  const across = kind === 2 ? pick(detail, 40, 20, 10) : pick(detail, 4, 2, 1);
  for (let stripe = 0; stripe < stripes; stripe++)
    part.add(
      'gloss',
      sheet(
        across,
        pick(detail, 22, 12, 6),
        (u, v) => {
          const along = v * Math.PI;
          const angle = ((stripe + u) / stripes) * TURN + twist * Math.cos(along);
          const round = BALL.radius * Math.sin(along);
          return [-BALL.radius * Math.cos(along), Math.sin(angle) * round, Math.cos(angle) * round];
        },
        true,
      ),
      { colour: cycle(coats, stripe) },
    );
  if (detail === 2) return part;
  const middle: Point = [0, 0, 0];
  const round: Point = [BALL.radius, BALL.radius, BALL.radius];
  for (const side of [-1, 1])
    spot(
      part,
      middle,
      round,
      [side, 0, 0],
      kind === 2 ? 0.1 : 0.07,
      cycle(['#2f7fb8', '#f7f3ff', PICNIC.white], kind),
    );
  if (kind === 2)
    for (let row = -1; row <= 1; row++)
      around(row === 0 ? 8 : 6, (angle) => {
        spot(
          part,
          middle,
          round,
          [row * 0.85, Math.sin(angle + row * 0.4), Math.cos(angle + row * 0.4)],
          0.085,
          PICNIC.white,
        );
      });
  return part;
}

/** Hundreds of little mirrors round a ball. */
function glitterBall(part: Part, detail: Detail): void {
  const { y, radius } = DISCO;
  part.add(
    'metal',
    new SphereGeometry(radius - 0.03, pick(detail, 30, 18, 12), pick(detail, 20, 12, 8)),
    {
      at: [0, y, 0],
      colour: detail === 2 ? PICNIC.silver : '#8f9aa6',
    },
  );
  if (detail === 2) return;
  const rows = pick(detail, 15, 9, 0);
  const lights = ['#ff9fc4', '#9fe3ff', '#ffe27a', '#c3a5ff'];
  for (let row = 0; row < rows; row++) {
    const tilt = ((row + 0.5) / rows - 0.5) * Math.PI;
    const count = Math.max(4, Math.round(rows * 2 * Math.cos(tilt)));
    const size = (Math.PI * radius) / rows;
    const one = (shines: boolean, colour: string) =>
      new Part().join(
        new Part().box(
          shines ? 'glow' : 'metal',
          [size * 0.86, size * 0.86, 0.04],
          { at: [0, 0, radius], colour },
          9,
        ),
        { turn: [-tilt, 0, 0] },
      );
    around(count, (angle) => {
      const shines = random() < 0.2;
      const colour = shines
        ? cycle(lights, Math.floor(random() * 4))
        : cycle(['#f2f7fb', '#d5dfe8', '#b9c8d6'], Math.floor(random() * 3));
      part.join(one(shines, colour), { at: [0, y, 0], turn: [0, angle, 0] });
    });
  }
}

/** A daisy whose middle is a lamp. It opens along +Y. */
function daisy(
  part: Part,
  at: Point,
  turn: Point,
  size: number,
  petals: string,
  detail: Detail,
  eye = '#ffd45c',
) {
  const flower = new Part();
  if (detail === 2) {
    flower.add('gloss', new CylinderGeometry(0.95, 0.5, 0.1, 7), { colour: petals });
    flower.add('glow', blob(2, 6), { at: [0, 0.06, 0], size: [0.3, 0.1, 0.3], colour: eye });
    part.join(flower, { at, turn, size });
    return;
  }
  const count = pick(detail, 12, 9, 6);
  around(count, (angle, index) => {
    const petal = new Part().add('gloss', blob(detail === 0 ? 1 : 2), {
      at: [0, 0.05 + (index % 2) * 0.03, 0.64],
      turn: [-0.22, 0, 0],
      size: [0.19, 0.045, 0.4],
      colour: petals,
    });
    flower.join(petal, { turn: [0, angle, 0] });
  });
  flower.add('glow', blob(detail, 12), { at: [0, 0.09, 0], size: [0.3, 0.17, 0.3], colour: eye });
  flower.add('leaf', blob(detail, 8), {
    at: [0, -0.06, 0],
    size: [0.24, 0.12, 0.24],
    colour: PICNIC.stem,
  });
  part.join(flower, { at, turn, size });
}

function deck(detail: Detail): Part {
  const part = new Part();
  // Heights here are from the top of the deck. Three stems wind round each other to hold the ball.
  turned(
    part,
    'leaf',
    [
      [2.62, -0.02],
      [2.5, 0.12],
      [1.9, 0.34],
      [1.1, 0.56],
      [0, 0.64],
    ],
    PICNIC.grass,
    detail,
    [0, 0, 0],
    44,
  );
  around(3, (start) => {
    const line = Array.from({ length: 12 }, (_, index): Point => {
      const share = index / 11;
      return polar(start + share * 5.2, 0.42 - Math.sin(share * Math.PI) * 0.2, 0.5 + share * 3.55);
    });
    part.add('leaf', tube(line, 0.13, detail === 0 ? 1 : 2), { colour: PICNIC.stem });
  });
  // The ball sits in a cup of petals.
  around(pick(detail, 12, 12, 6), (angle, index) => {
    const petal = new Part();
    twoSided(
      petal,
      'gloss',
      pick(detail, 4, 3, 1),
      pick(detail, 6, 4, 2),
      (u, v) => [
        (u - 0.5) * 0.62 * Math.sin(Math.PI * (0.2 + v * 0.74)) ** 0.7,
        3.95 + Math.sin(v * 1.5) * 0.52 - v * v * 0.28,
        0.22 + v * 1.45,
      ],
      { colour: index % 2 ? PICNIC.pink : '#f4b4c6' },
    );
    part.join(petal, { turn: [0, angle, 0] });
  });
  glitterBall(part, detail);
  daisy(part, [0, DISCO.y + DISCO.radius + 0.02, 0], [0, 0, 0], 0.5, PICNIC.white, detail);
  // Ten long stalks arch out over the dancers, each with a flower that hangs down like a lamp.
  around(10, (angle, index) => {
    const arm = new Part();
    const long = index % 2 ? 0.25 : 0;
    const line: Point[] = [
      [0, 0.6, 0.5],
      [0, 2.1, 0.95],
      [0, 3.5 + long, 1.9],
      [0, 4.05 + long, 3.0],
      [0, 3.95 + long, 3.75],
      [0, 3.55 + long, 4.05],
    ];
    arm.add('leaf', tube(line, 0.055, detail === 0 ? 1 : 2), { colour: PICNIC.leaf });
    daisy(
      arm,
      [0, 3.45 + long, 4.08],
      [Math.PI - 0.35, 0, 0],
      0.46,
      cycle([PICNIC.white, '#f6c945', '#f39bb5', '#a9c8f2', PICNIC.white], index),
      detail === 0 ? 0 : 2,
      index % 5 === 1 ? '#ff9a5c' : '#ffe08a',
    );
    if (detail < 2)
      for (const [y, z, lean] of [
        [2.3, 1.05, 0.6],
        [3.3 + long, 1.72, 0.2],
      ] as const)
        twoSided(
          arm,
          'leaf',
          2,
          5,
          (u, v) => [
            v * 0.62,
            y + Math.sin(v * 2.4) * 0.2 - Math.abs(u - 0.5) * 0.05,
            z + (u - 0.5) * 0.28 * Math.sin(Math.PI * (0.1 + v * 0.88)) + v * lean * 0.3,
          ],
          { colour: PICNIC.light },
        );
    part.join(arm, { turn: [0, angle + 0.31, 0] });
    // Lights on a thread from one flower to the next.
    if (detail === 2) return;
    const next = index % 2 ? 0 : 0.25;
    for (let step = 1; step < 8; step++) {
      const share = step / 8;
      const y = 3.98 + long + (next - long) * share - Math.sin(share * Math.PI) * 0.3;
      glint(part, polar(angle + 0.31 + (share * TURN) / 10, 3.72, y), 0.045, detail);
    }
    const thread = Array.from({ length: 7 }, (_, step) => {
      const share = step / 6;
      return polar(
        angle + 0.31 + (share * TURN) / 10,
        3.72,
        4.02 + long + (next - long) * share - Math.sin(share * Math.PI) * 0.3,
      );
    });
    part.add('leaf', tube(thread, 0.01, 2), { colour: PICNIC.stem });
  });
  return part;
}

function strawberry(part: Part, at: Point, size: number, turn: Point, detail: Detail): void {
  const berry = new Part();
  const form = blend(
    0.2,
    egg([0, 0.2, 0], [0.56, 0.42, 0.56]),
    egg([0, -0.22, 0], [0.32, 0.5, 0.32]),
  );
  berry.add(
    'gloss',
    sculpt(
      form,
      [-0.66, -0.82, -0.66],
      [0.66, 0.74, 0.66],
      pick(detail, 0.075, 0.12, 0.22),
      () => '#d62f38',
    ),
  );
  if (detail < 2)
    for (let index = 0; index < pick(detail, 46, 20, 0); index++) {
      const y = 0.46 - (index / 46) * 1.02;
      const wide = y > 0.1 ? 0.55 - (y - 0.1) ** 2 * 0.9 : 0.55 + (y - 0.1) * 0.36;
      const [x, , z] = polar(index * 2.4, wide, 0);
      berry.add('gloss', blob(1), {
        at: [x, y, z],
        size: [0.028, 0.042, 0.028],
        colour: '#f7d774',
      });
    }
  around(7, (angle) => {
    const leaf = new Part();
    twoSided(
      leaf,
      'leaf',
      2,
      3,
      (u, v) => [
        (u - 0.5) * 0.26 * Math.sin(Math.PI * (0.2 + v * 0.8)),
        0.62 + Math.sin(v * 2.6) * 0.1 - v * v * 0.16,
        v * 0.52,
      ],
      { colour: PICNIC.stem },
    );
    berry.join(leaf, { turn: [0, angle, 0] });
  });
  berry.add(
    'leaf',
    tube(
      [
        [0, 0.6, 0],
        [0.05, 0.8, 0],
        [0.16, 0.92, 0],
      ],
      0.04,
      detail,
    ),
    { colour: PICNIC.stem },
  );
  part.join(berry, { at, turn, size });
}

function cupcake(part: Part, [x, z]: readonly [number, number], detail: Detail): void {
  const pleats = pick(detail, 40, 20, 10);
  part.add(
    'cloth',
    sheet(pleats * 2, 2, (u, v) => {
      const radius = 0.52 + v * 0.2 + (Math.round(u * pleats * 2) % 2) * 0.035;
      const [dx, , dz] = polar(u * TURN, radius, 0);
      return [x + dx, 0.12 + v * 0.62, z + dz];
    }),
    {
      colour: (px, _, pz) =>
        Math.floor(((Math.atan2(px - x, pz - z) + Math.PI) / TURN) * pleats) % 2
          ? '#5fb3c4'
          : '#8fd0d8',
    },
  );
  const swirl = Array.from({ length: pick(detail, 44, 24, 12) }, (_, index): Point => {
    const share = index / (pick(detail, 44, 24, 12) - 1);
    const [dx, , dz] = polar(share * TURN * 2.9, 0.5 * (1 - share * 0.92), 0);
    return [x + dx, 0.84 + share * 0.72, z + dz];
  });
  part.add('gloss', blob(detail, 18), {
    at: [x, 0.78, z],
    size: [0.68, 0.32, 0.68],
    colour: '#fbe3ea',
  });
  part.add('gloss', blob(detail, 14), {
    at: [x, 1.1, z],
    size: [0.4, 0.42, 0.4],
    colour: '#fbe3ea',
  });
  part.add('gloss', tube(swirl, 0.17, detail === 0 ? 1 : 2), { colour: '#fff3f0' });
  part.add('gloss', blob(detail, 14), { at: [x, 1.78, z], size: 0.19, colour: PICNIC.red });
  if (detail === 2) return;
  part.add(
    'leaf',
    tube(
      [
        [x, 1.92, z],
        [x + 0.06, 2.1, z],
        [x + 0.2, 2.22, z],
      ],
      0.018,
      1,
    ),
    { colour: PICNIC.stem },
  );
  for (let index = 0; index < 26; index++) {
    const share = index / 26;
    const [dx, , dz] = polar(index * 2.4, 0.62 - share * 0.42, 0);
    part.add('gloss', rounded([0.035, 0.035, 0.12], 0, 2), {
      at: [x + dx, 0.98 + share * 0.56, z + dz],
      turn: [index, index * 2, 0],
      colour: cycle(['#f2b632', '#4f9fd0', '#e0568a', '#6fb04e'], index),
    });
  }
}

/** Bread, cheese, tomato and lettuce, cut across the corner and leaning a little. */
function sandwich(
  part: Part,
  [x, z]: readonly [number, number],
  turn: number,
  detail: Detail,
): void {
  const slice = (
    thick: number,
    size: number,
    colour: string,
    material: 'matte' | 'gloss' | 'leaf',
    y: number,
    sides = 3,
  ) => {
    const wedge = new CylinderGeometry(size, size, thick, sides, 1);
    whole.add(material, wedge, { at: [0, y, 0], turn: [0, Math.PI, 0], colour });
  };
  const whole = new Part();
  slice(0.26, 0.98, '#c98f4f', 'matte', 0.13);
  slice(0.262, 0.9, '#f5e3bd', 'matte', 0.135);
  if (detail < 2)
    around(3, (corner) => {
      for (let step = 0; step < 7; step++) {
        const [ax, , az] = polar(corner + Math.PI, 0.98, 0);
        const [bx, , bz] = polar(corner + Math.PI + TURN / 3, 0.98, 0);
        const share = (step + 0.5) / 7;
        whole.add('leaf', blob(1), {
          at: [ax + (bx - ax) * share, 0.31 + (step % 2) * 0.02, az + (bz - az) * share],
          size: [0.15, 0.05, 0.13],
          colour: step % 2 ? '#7fc04f' : '#96d162',
        });
      }
    });
  slice(0.08, 1.0, '#7fc04f', 'leaf', 0.31);
  slice(0.09, 1.02, '#f4b93c', 'gloss', 0.4);
  slice(0.1, 0.94, '#d8432f', 'gloss', 0.49);
  slice(0.26, 0.98, '#c98f4f', 'matte', 0.67);
  slice(0.262, 0.9, '#f5e3bd', 'matte', 0.675);
  bar(whole, 'wood', [0, 0.7, 0], [0, 1.25, 0], 0.025, '#e2c08a', detail);
  whole.add('gloss', blob(detail, 12), {
    at: [0, 1.02, 0],
    size: [0.13, 0.15, 0.13],
    colour: '#6f8f3a',
  });
  part.join(whole, { at: [x, 0.12, z], turn: [0, turn, 0] });
}

function base(detail: Detail): Part {
  const part = new Part();
  // The whole Ride stands on a chequered picnic blanket.
  const squares = 18;
  const size = (HALF * 2) / squares;
  part.box(
    'cloth',
    [HALF * 2 + 0.2, 0.09, HALF * 2 + 0.2],
    { at: [0, 0.04, 0], colour: PICNIC.white },
    3,
  );
  for (let row = 0; row < squares; row++) {
    for (let column = 0; column < squares; column++) {
      if (detail === 2 ? row % 2 || column % 2 : row % 2 && column % 2) continue;
      const [x, z] = [(column + 0.5) * size - HALF, (row + 0.5) * size - HALF];
      if (Math.hypot(x, z) < TRACK.radius + 0.2) continue;
      const isDark = row % 2 === 0 && column % 2 === 0;
      part.add(
        'cloth',
        sheet(1, 1, (u, v) => [x + (u - 0.5) * size, 0.088, z + (0.5 - v) * size]),
        { colour: isDark ? PICNIC.red : '#e58f86' },
      );
    }
  }
  // A ring of small green hills for the balls to roll over.
  const across = pick(detail, 96, 48, 24);
  const strips = detail === 2 ? 1 : 5;
  for (let strip = 0; strip < strips; strip++) {
    const wide = (TRACK.half * 2) / strips;
    const from = TRACK.radius - TRACK.half + strip * wide;
    part.add(
      'leaf',
      sheet(across, 1, (u, v) => polar(u * TURN, from + wide * (1 - v), hillAt(u * TURN))),
      { colour: strip === 2 ? '#a8cf74' : strip % 2 ? PICNIC.grass : PICNIC.light },
    );
  }
  for (const side of [-1, 1])
    part.add(
      'leaf',
      sheet(
        across,
        pick(detail, 4, 2, 1),
        (u, v) => {
          const drop = (1 - Math.cos((v * Math.PI) / 2)) * (hillAt(u * TURN) - 0.06);
          return polar(
            u * TURN,
            TRACK.radius + side * (TRACK.half + Math.sin((v * Math.PI) / 2) * 0.3),
            hillAt(u * TURN) - drop,
          );
        },
        side > 0,
      ),
      { colour: PICNIC.grass },
    );
  if (detail < 2)
    around(26, (angle, index) => {
      if (index % 13 === 0) return;
      const at = polar(angle, TRACK.radius + TRACK.half + 0.12, hillAt(angle) - 0.05);
      daisy(part, at, [0.25, angle, 0], 0.13, index % 3 ? PICNIC.white : PICNIC.pink, 2);
    });
  tufts(
    part,
    Array.from({ length: pick(detail, 34, 0, 0) }, (_, index) => {
      const [x, , z] = polar(index * 0.37 * 5, TRACK.radius + TRACK.half + 0.22, 0);
      return [x, z] as const;
    }),
    0.12,
    detail,
  );
  surroundings(
    part,
    { halfWidth: HALF, halfDepth: HALF, entrance: -4.5, exit: 4.5, until: 4.6 },
    detail,
  );
  strawberry(part, [-4.85, 0.68, -4.85], 1.05, [0.5, 0.6, 0.55], detail);
  strawberry(part, [-3.75, 0.5, -5.15], 0.7, [1.2, -0.5, -0.2], detail);
  cupcake(part, [4.75, -4.75], detail);
  sandwich(part, [-5.0, 2.8], 0.5, detail);
  sandwich(part, [5.0, 2.8], -0.4, detail);
  bush(part, [-5.1, 0.05, -0.4], 0.45, detail);
  bush(part, [5.1, 0.05, -0.4], 0.45, detail);
  // A line of ants marches off with the sugar.
  if (detail < 2)
    for (let index = 0; index < 7; index++) {
      const at: Point = [-1.9 + index * 0.62, 0.16, 5.12 + Math.sin(index * 1.3) * 0.12];
      for (const dx of [-0.1, 0, 0.1])
        part.add('gloss', blob(1), {
          at: [at[0] + dx, at[1], at[2]],
          size: dx ? 0.062 : 0.045,
          colour: PICNIC.black,
        });
      if (index % 2)
        part.box('gloss', [0.13, 0.13, 0.13], {
          at: [at[0], at[1] + 0.13, at[2]],
          turn: [0, index, 0],
          colour: '#ffffff',
        });
    }
  nameBoard(
    part,
    'BUG BALL',
    {
      at: [0, 1.6, HALF],
      wide: 3.7,
      high: 0.86,
      board: PICNIC.white,
      ink: PICNIC.red,
      edge: PICNIC.stem,
      letters: 'gloss',
    },
    detail,
  );
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    daisy(
      part,
      [side * 1.8, 2.2, HALF],
      [Math.PI / 2 - 0.3, 0, 0],
      0.3,
      side > 0 ? PICNIC.pink : '#f6c945',
      1,
    );
    // A ladybird sits on each end of the sign.
    part.add('gloss', blob(1), {
      at: [side * 0.95, 2.16, HALF],
      size: [0.2, 0.16, 0.15],
      colour: PICNIC.red,
    });
    part.add('gloss', blob(1), {
      at: [side * 0.74, 2.12, HALF],
      size: 0.095,
      colour: PICNIC.black,
    });
    for (const dx of [-0.08, 0.07])
      part.add('gloss', blob(1), {
        at: [side * (0.95 + dx), 2.2, HALF + 0.12],
        size: 0.04,
        colour: PICNIC.black,
      });
  }
  part.add('gloss', new TorusGeometry(0.2, 0.03, 6, 20, Math.PI), {
    at: [0, 2.05, HALF],
    colour: PICNIC.stem,
  });
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    deck: deck(detail),
    'mount-0': ladybird({ body: '#d8302f', mark: PICNIC.black, saddle: '#2f6fb0' }, detail),
    'mount-1': stagBeetle({ body: '#2f7f6e', mark: '#1f3f45', saddle: '#c2355a' }, detail),
    'mount-2': grasshopper({ body: '#8cc04a', mark: '#4f8a3a', saddle: '#7a4fa8' }, detail),
    'mount-3': ant({ body: '#8a3f2c', mark: '#d9803f', saddle: '#2f8f8a' }, detail),
    'roll-0': rollingBall(0, detail),
    'roll-1': rollingBall(1, detail),
    'roll-2': rollingBall(2, detail),
  }),
  shading: 0.45,
  isApart: true,
} satisfies ModelSource;
