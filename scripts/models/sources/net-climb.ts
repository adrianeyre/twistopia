import { Brush, TAU, curved, upTo } from '../kit/brush.ts';
import type { Flat, Point } from '../kit/brush.ts';
import { nameBoard } from '../kit/dark.ts';
import { PAINT } from '../kit/fairground.ts';
import { pick } from '../kit/part.ts';
import type { Detail, ModelSource, Part } from '../kit/part.ts';
import {
  chute,
  cordOf,
  deck,
  lift,
  mixed,
  netFence,
  netOver,
  pipe,
  playground,
  shrub,
  stepsAlong,
  wayOf,
} from '../kit/play.ts';
import { sweep } from '../kit/plants.ts';
import { blend, egg, limb, mirrored } from '../kit/sculpt.ts';

const { ride, stretch } = wayOf('net-climb');

const FUR = '#7a52c0';
const DARK = '#573a94';
const STRIPE = '#ff9a3c';
const SILK = '#f7f2ff';
const LIME = '#8fd043';
const BOOT = '#e2453c';

const round = (degrees: number, radius: number, y: number): Point => {
  const angle = (degrees * Math.PI) / 180;
  return [Math.sin(angle) * radius, y, Math.cos(angle) * radius];
};

/** Which way each leg goes. There are gaps for the way in and for the end of the slide. */
const LEGS = [30, 74, 112, 156, -156, -118, -86, -56] as const;
/** Each leg from the body to the boot: distance out, and height. */
const LEG: readonly Flat[] = [
  [1.0, 12.0],
  [2.9, 13.7],
  [4.5, 13.9],
  [5.55, 11.6],
  [6.05, 8],
  [6.35, 4],
  [6.6, 0.75],
];

function leg(brush: Brush, degrees: number): void {
  const { detail } = brush;
  brush.part.add(
    'cloth',
    sweep({
      path: LEG.map(([out, y]) => round(degrees, out, y)) as Point[],
      rows: pick(detail, 52, 24, 7),
      sides: pick(detail, 12, 8, 4),
      radius: (along) =>
        0.36 -
        along * 0.13 +
        0.07 * Math.exp(-(((along - 0.38) / 0.06) ** 2)) * (detail === 2 ? 0 : 1),
    }),
    {
      colour: (x, y, z) => {
        const out = Math.hypot(x, z);
        return Math.floor((y < 11.5 ? y : 11.5 + out) / 0.85) % 3 === 0 ? STRIPE : FUR;
      },
    },
  );
  // A climbing boot with a sock.
  const boot = brush.fresh();
  boot.can('cloth', [0, 0.78, 0], [0.33, 0.3, 0.2], '#fff4d8');
  boot.form(
    'gloss',
    blend(
      0.12,
      limb([0, 0.62, 0], [0, 0.3, 0], 0.27, 0.3),
      egg([0, 0.24, 0.28], [0.29, 0.24, 0.46]),
    ),
    [-0.4, 0, -0.4],
    [0.4, 0.95, 0.85],
    0.09,
    (_x, y) => (y < 0.12 ? '#3a3440' : BOOT),
  );
  for (const lace of upTo(3)) {
    boot.rod(
      'cloth',
      [-0.12, 0.44 + lace * 0.1, 0.34 - lace * 0.05],
      [0.12, 0.46 + lace * 0.1, 0.34 - lace * 0.05],
      0.025,
      PAINT.cream,
    );
  }
  brush.put(boot, round(degrees, 6.62, 0), (degrees * Math.PI) / 180);
}

/** The web that hangs between the tops of the legs. */
function web(brush: Brush): void {
  const { detail } = brush;
  const ends = [...LEGS]
    .sort((a, b) => a - b)
    .map((degrees) => ({ degrees, end: round(degrees, 5.5, 11.55) }));
  const hub: Point = [0, 10.7, 0];
  const thread = (from: Point, to: Point, share: number): Point =>
    lift(mixed(from, to, share), -Math.sin(share * Math.PI) * 0.25);
  const spokes = ends.flatMap(({ end }, index) => {
    const next = ends[(index + 1) % ends.length] as (typeof ends)[number];
    return [end, lift(mixed(end, next.end, 0.5), -0.28)];
  });
  for (const spoke of spokes) {
    pipe(
      brush,
      'cloth',
      upTo(5).map((step) => thread(hub, spoke, step / 4)),
      0.035,
      SILK,
      pick(detail, 4, 3, 3),
    );
  }
  for (const ring of upTo(pick(detail, 7, 5, 2))) {
    const share = (ring + 1.2) / pick(detail, 7.2, 5.2, 2.2);
    const points: Point[] = [];
    spokes.forEach((spoke, index) => {
      const next = spokes[(index + 1) % spokes.length] as Point;
      const [a, b] = [thread(hub, spoke, share), thread(hub, next, share)];
      points.push(a, lift(mixed(mixed(a, b, 0.5), hub, 0.06), -0.08));
    });
    points.push(points[0] as Point);
    pipe(brush, 'cloth', points, 0.026, SILK, 3);
    // Lamps hang on it like drops of dew.
    if (ring % 2 === 0) continue;
    points.forEach((point, index) => {
      if (index % 2) brush.bead('bulb', lift(point, -0.08), 0.075, PAINT.bulb);
    });
  }
}

/** The net that riders climb, going round a net column, hung from the web by ropes. */
function spiral(brush: Brush): void {
  const { detail } = brush;
  const way = stretch([-3, 0.1, 5.6], round(135, 2.6, 8));
  const count = pick(detail, 110, 56, 26);
  const steps = stepsAlong(way, count);
  const at = (index: number, out: number, up: number): Point => {
    const step = steps[Math.min(count, Math.max(0, Math.round(index)))] as (typeof steps)[number];
    return [step.at[0] + step.right[0] * out, step.at[1] + up, step.at[2] + step.right[2] * out];
  };
  const half = 0.58;
  // A springy mat under the net, so that nobody can fall through it.
  brush.skin(
    'cloth',
    [2, pick(detail, 110, 102, 104)],
    (u, v) => at(v * count, (u - 0.5) * 2 * half, -0.06),
    (x, _y, z) =>
      Math.floor(((Math.atan2(x, z) + Math.PI) / TAU) * 24) % 2 ? '#5fc0c8' : '#48a9b4',
  );
  brush.skin(
    'cloth',
    [2, pick(detail, 110, 102, 104)],
    (u, v) => at(v * count, (u - 0.5) * 2 * half, -0.09),
    '#2f7f8c',
    true,
  );
  netOver(brush, [5, 110], (u, v) => at(v * count, (u - 0.5) * 2 * half, -0.02), SILK, 0.022);
  for (const side of [-1, 1]) {
    for (const [up, thick, colour] of [
      [1.05, 0.045, STRIPE],
      [0.55, 0.028, SILK],
      [-0.06, 0.05, STRIPE],
    ] as const) {
      if (detail === 2 && up === 0.55) continue;
      pipe(
        brush,
        'cloth',
        upTo(count + 1).map((index) => at(index, side * half, up)),
        thick,
        colour,
        pick(detail, 5, 4, 3),
      );
    }
    for (const tie of upTo(pick(detail, 46, 23, 0))) {
      const [a, b] = [(tie / 46) * count, ((tie + 1) / 46) * count];
      cordOf(brush, at(a, side * half, -0.04), at(b, side * half, 1.05), 0.014, SILK);
      cordOf(brush, at(b, side * half, -0.04), at(a, side * half, 1.05), 0.014, SILK);
    }
    // Long ropes hold it up. They miss the turn above, because they lean out or in.
    for (const rope of upTo(pick(detail, 12, 9, 5))) {
      const index = 14 + rope * 8;
      if (index > 108) continue;
      const from = at((index / 110) * count, side * half, 1.05);
      const out = Math.hypot(from[0], from[2]);
      const wide = (out + side * 0.45) / out;
      if (detail === 2 && side < 0) continue;
      pipe(brush, 'cloth', [from, [from[0] * wide, 10.8, from[2] * wide]], 0.02, SILK, 3);
    }
  }
  // The column in the middle, with a glowing cocoon in it.
  netOver(
    brush,
    [12, 22],
    (u, v) => round(u * 360, 1.15 - Math.sin(v * Math.PI) * 0.35, 0.05 + v * 10.7),
    SILK,
    0.026,
  );
  for (const egg_ of upTo(5)) {
    brush.ball(
      'glow',
      [Math.sin(egg_ * 2.4) * 0.22, 1.5 + egg_ * 1.8, Math.cos(egg_ * 2.4) * 0.22],
      [0.36, 0.5, 0.36],
      egg_ % 2 ? '#ffd9a0' : '#e6c8ff',
    );
  }
}

function base(detail: Detail): Part {
  const brush = new Brush(detail);
  playground(brush, ride, { paths: '#c9a4e8' });
  // Soft bark under the climb, with a rim of stones in two colours.
  brush.can(
    'matte',
    [0, 0.05, 0],
    [6.0, 6.1, 0.06],
    '#a97a4c',
    undefined,
    pick(detail, 48, 24, 12),
  );
  for (const degrees of LEGS) leg(brush, degrees);
  web(brush);
  spiral(brush);

  // The deck at the top, from the climb to the slide.
  const top = brush.fresh();
  const boards = { boards: '#d8a05c', trim: FUR };
  deck(top, [0, 8, 3.75], [1.7, 2.6], boards);
  top.rod('gloss', [0.7, 0, 3.72], [0.7, 7.9, 3.72], 0.12, STRIPE);
  top.rod('gloss', [-0.7, 0, 3.72], [-0.7, 7.9, 3.72], 0.12, STRIPE);
  for (const y of upTo(4))
    top.rod('gloss', [-0.7, 1.6 + y * 1.6, 3.72], [0.7, 2.6 + y * 1.6, 3.72], 0.05, STRIPE);
  netFence(top, [-0.85, 8, 5.1], [0.85, 8, 5.1], LIME, SILK);
  netFence(top, [-0.85, 8, 3.2], [-0.85, 8, 4.1], LIME, SILK);
  netFence(top, [0.85, 8, 3.2], [0.85, 8, 5.1], LIME, SILK);
  brush.put(top, [0, 0, 0], (135 * Math.PI) / 180);

  // The slide goes round the outside, between the climb and the legs.
  const way = stretch(round(135, 4.7, 8), [5.6, 0.4, 5.3]);
  chute(brush, way, (metres) => (Math.floor(metres / 1.4) % 2 ? LIME : '#79bd33'), {
    rim: STRIPE,
    under: '#5f9c28',
    wall: 0.42,
    each: 0.3,
  });
  const steps = stepsAlong(way, 40);
  for (const index of [5, 9, 13, 17, 21, 25, 29, 33]) {
    const { at } = steps[index] as (typeof steps)[number];
    const out = 5.72 / Math.hypot(at[0], at[2]);
    const foot: Point = [at[0] * out, 0, at[2] * out];
    brush.rod('gloss', foot, [foot[0], at[1] + 0.05, foot[2]], 0.09, FUR);
    brush.rod(
      'gloss',
      [foot[0], at[1] - 0.12, foot[2]],
      [at[0] * 0.9, at[1] - 0.12, at[2] * 0.9],
      0.06,
      FUR,
    );
  }

  for (const x of [-1.05, 4.05]) {
    brush.rod('gloss', [x, 0, 7.1], [x, 3.35, 7.1], 0.12, STRIPE);
    brush.ball('gold', [x, 3.45, 7.1], 0.17, PAINT.gold);
  }
  nameBoard(brush, [1.5, 2.8, 7.15], 'NET CLIMB', 0.62, {
    board: DARK,
    letters: '#fff2c4',
    edge: STRIPE,
  });
  for (const [x, z, size] of [
    [-6.4, 6.6, 0.5],
    [-6.6, -6.4, 0.6],
    [6.6, -6.4, 0.6],
    [6.7, 1.6, 0.4],
    [-0.4, 6.5, 0.35],
    [2.9, 6.4, 0.4],
    [0, -6.9, 0.5],
  ] as const) {
    shrub(brush, [x, 0, z], size, x > 0 ? '#c98af0' : STRIPE);
  }
  return brush.part;
}

function spider(detail: Detail): Part {
  const brush = new Brush(detail);
  const mark = (x: number, y: number, z: number) => {
    // Rings of dots go round the back of the spider.
    const turn = Math.atan2(x, y - 1.3);
    const along = z + 2.0;
    const dots = Math.sin(turn * 7) * Math.sin(along * 4.2);
    return z < -0.75 && dots > 0.42 ? STRIPE : z < -0.6 ? FUR : DARK;
  };
  brush.form(
    'cloth',
    blend(
      0.25,
      egg([0, 0.7, 0.55], [1.55, 1.35, 1.35]),
      egg([0, 1.35, -2.0], [1.95, 1.8, 2.1]),
      mirrored(limb([0.5, 0.1, 1.5], [0.62, -0.25, 2.1], 0.24, 0.17)),
    ),
    [-2.3, -1.0, -4.4],
    [2.3, 3.4, 2.5],
    0.16,
    mark,
  );
  for (const [x, y, z, size] of [
    [-1.02, 1.35, 1.35, 0.19],
    [1.02, 1.35, 1.35, 0.19],
    [-0.42, 1.72, 1.28, 0.17],
    [0.42, 1.72, 1.28, 0.17],
  ] as const) {
    brush.ball('gloss', [x, y, z], size, '#ffffff');
    brush.ball('gloss', [x * 1.04, y, z + size * 0.62], size * 0.6, '#1c1630');
  }
  brush.hose(
    'gloss',
    [
      [-0.55, 0.32, 1.82],
      [-0.28, 0.12, 1.93],
      [0, 0.06, 1.96],
      [0.28, 0.12, 1.93],
      [0.55, 0.32, 1.82],
    ],
    0.05,
    '#2a1c48',
  );
  for (const side of [-1, 1]) {
    brush.cone('gloss', [side * 0.2, 0.0, 1.93], [0.07, 0.2], '#ffffff', [Math.PI, 0, 0]);
    brush.ball('cloth', [side * 1.0, 0.62, 1.56], [0.2, 0.15, 0.1], '#ff8ab0', [0, side * 0.55, 0]);
  }
  // A woolly hat keeps its head warm up there.
  brush.turned(
    'cloth',
    [0, 1.72, 0.45],
    [
      [1.06, 0],
      [1.12, 0.14],
      [1.06, 0.3],
      [0.98, 0.32],
      [0.82, 0.72],
      [0.48, 1.02],
      [0, 1.12],
    ],
    (_x, y) => (y < 2.04 ? PAINT.cream : Math.floor((y - 2.04) / 0.2) % 2 ? BOOT : '#ffd24a'),
    [-0.12, 0, 0],
  );
  brush.ball('cloth', [0, 2.95, 0.32], 0.27, PAINT.cream);
  return brush.part;
}

function baby(detail: Detail, colour: string): Part {
  const brush = new Brush(detail);
  pipe(
    brush,
    'cloth',
    [
      [0, 0.3, 0],
      [0, 2.6, 0],
    ],
    0.018,
    SILK,
    3,
  );
  brush.ball('cloth', [0, 0, 0], [0.36, 0.33, 0.36], colour);
  for (const side of [-1, 1]) {
    brush.ball('gloss', [side * 0.13, 0.08, 0.3], [0.1, 0.12, 0.08], '#ffffff');
    brush.ball('gloss', [side * 0.12, 0.07, 0.37], [0.045, 0.06, 0.03], '#1c1630');
    for (const each of upTo(pick(detail, 4, 4, 0))) {
      const angle = side * (0.5 + each * 0.5);
      const [x, z] = [Math.sin(angle), Math.cos(angle)];
      brush.twig(
        'cloth',
        [
          [x * 0.3, 0, z * 0.3],
          [x * 0.58, 0.22, z * 0.58],
          [x * 0.72, -0.2, z * 0.72],
        ],
        0.035,
        STRIPE,
      );
    }
  }
  brush.cut(
    'gloss',
    curved(
      [
        [-0.12, 0],
        [0, -0.07],
        [0.12, 0],
        [0, -0.035],
      ],
      2,
    ),
    0.02,
    [0, -0.1, 0.34],
    '#2a1c48',
  );
  return brush.part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    spider: spider(detail),
    eyes: new Brush(detail).make((brush) => {
      for (const side of [-1, 1]) {
        brush.ball('gloss', [side * 0.48, 0, 0], [0.42, 0.48, 0.26], '#ffffff');
        brush.ball('gloss', [side * 0.44, -0.03, 0.2], [0.2, 0.26, 0.12], '#1c1630');
        brush.ball('gloss', [side * 0.38, 0.08, 0.31], 0.065, '#ffffff');
      }
    }),
    baby: baby(detail, LIME),
    'baby-two': baby(detail, '#5fc0f0'),
  }),
  shading: 0.45,
} satisfies ModelSource;
