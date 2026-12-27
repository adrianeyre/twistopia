import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, bar, finial, rounded, sheet, tube } from '../kit/fairground.ts';
import { bush, tufts } from '../kit/grounds.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { around, blob, cycle, halo, polar, roof, surroundings } from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { blend, egg, limb, sculpt } from '../kit/sculpt.ts';
import { TURN, band, deckRings, glint, globeLamp, nameBoard, turned } from '../kit/wheels.ts';

/** These follow the Ride's definition. The saddle of each bicycle is at its origin. */
const DECK = 0.4;
const RISE = 0.2;
const AHEAD = 0.2;
const FRONT = { radius: 0.62, y: -0.74, z: -AHEAD };
const REAR = { radius: 0.2, y: -1.16, z: 0.8 };
const TRACKS = [
  { radius: 5.1, hills: 3, phase: 0, half: 0.56 },
  { radius: 3.4, hills: 2, phase: Math.PI, half: 0.52 },
] as const;
/** The rods that push the bicycles slide up and down posts, this far in from each track. */
const POST = 0.78;
const WHEEL = { y: 5.35, radius: 6.25 };

const RACE = {
  brick: '#b3543b',
  line: '#f6e8c8',
  iron: '#23413a',
  leather: '#6e3f26',
  tyre: '#262322',
  chrome: '#d5dadd',
  copper: '#b8703d',
  parchment: '#f3e4bd',
} as const;

/** The height of a track at a place round it. Every front wheel touches it, wherever it is. */
const trackAt = ({ radius, hills, phase }: (typeof TRACKS)[number], angle: number): number =>
  DECK + 0.26 + RISE * Math.sin((angle - AHEAD / radius) * hills + phase);

function track(part: Part, lane: (typeof TRACKS)[number], detail: Detail): void {
  const { radius, half } = lane;
  const across = pick(detail, 108, 54, 20);
  const strips: readonly (readonly [number, number, string])[] =
    detail === 2
      ? [[-half, half, RACE.brick]]
      : [
          [-half, -half + 0.08, RACE.line],
          [-half + 0.08, -0.05, RACE.brick],
          [-0.05, 0.05, '#c9694c'],
          [0.05, half - 0.08, RACE.brick],
          [half - 0.08, half, RACE.line],
        ];
  for (const [from, to, colour] of strips)
    part.add(
      'matte',
      sheet(across, 1, (u, v) =>
        polar(u * TURN, to + radius + (from - to) * v, trackAt(lane, u * TURN)),
      ),
      { colour },
    );
  // Its sides, in boards with a rail along the top.
  for (const side of [-1, 1]) {
    part.add(
      'wood',
      sheet(
        across,
        1,
        (u, v) =>
          polar(
            u * TURN,
            radius + side * (half + (1 - v) * 0.05),
            0.16 + (trackAt(lane, u * TURN) - 0.17) * v,
          ),
        side < 0,
      ),
      {
        colour: (x, _, z) =>
          Math.floor(((Math.atan2(x, z) + Math.PI) / TURN) * across) % 3 ? '#8a5a3a' : '#7a4d31',
      },
    );
    if (detail === 2) continue;
    const rail = Array.from({ length: 40 }, (_, index) => {
      const angle = (index / 40) * TURN;
      return polar(angle, radius + side * (half + 0.03), trackAt(lane, angle) + 0.02);
    });
    part.add('gloss', tube(rail, 0.035, 1, true), { colour: RACE.line });
  }
}

/** A wheel with wire spokes that turns about the X axis. */
function spokedWheel(
  part: Part,
  radius: number,
  spokes: number,
  rim: string,
  detail: Detail,
): void {
  const face: Point = [0, Math.PI / 2, 0];
  const round = pick(detail, radius > 0.4 ? 40 : 24, radius > 0.4 ? 24 : 14, 12);
  const thick = radius > 0.4 ? 0.026 : 0.022;
  part.add('matte', new TorusGeometry(radius - thick, thick, pick(detail, 8, 5, 3), round), {
    turn: face,
    colour: RACE.tyre,
  });
  part.add(
    'gloss',
    new TorusGeometry(radius - thick * 2.4, thick * 0.75, pick(detail, 6, 4, 3), round),
    {
      turn: face,
      colour: rim,
    },
  );
  const count = pick(detail, spokes, Math.ceil(spokes * 0.6), 6);
  for (let index = 0; index < count; index++) {
    const angle = (index / count) * TURN;
    const side = index % 2 ? 0.045 : -0.045;
    bar(
      part,
      'metal',
      [side, 0, 0],
      [0, Math.sin(angle) * (radius - thick * 2.6), Math.cos(angle) * (radius - thick * 2.6)],
      detail === 2 ? 0.012 : 0.006,
      RACE.chrome,
      2,
    );
  }
  part.add('gold', new CylinderGeometry(0.045, 0.045, 0.13, pick(detail, 14, 8, 5)), {
    turn: [0, 0, Math.PI / 2],
    colour: PAINT.brass,
  });
}

function frontWheel(detail: Detail, rim = '#efe3c6'): Part {
  const part = new Part();
  spokedWheel(part, FRONT.radius, 28, rim, detail);
  if (detail === 2) return part;
  // Cranks and pedals go round with the wheel.
  for (const side of [-1, 1]) {
    bar(part, 'metal', [side * 0.11, 0, 0], [side * 0.13, side * 0.17, 0], 0.014, RACE.chrome, 1);
    bar(part, 'metal', [side * 0.05, 0, 0], [side * 0.12, 0, 0], 0.022, RACE.chrome, 1);
    part.add('matte', rounded([0.11, 0.035, 0.08], 0.012, 1), {
      at: [side * 0.19, side * 0.17, 0],
      colour: RACE.tyre,
    });
  }
  return part;
}

function rearWheel(detail: Detail, rim = '#efe3c6'): Part {
  const part = new Part();
  spokedWheel(part, REAR.radius, 14, rim, detail);
  return part;
}

interface Paint {
  readonly frame: string;
  readonly trim: string;
  readonly extra: 'basket' | 'lamp' | 'horn' | 'bag';
}

/** Everything on a penny-farthing but its wheels. */
function bicycle({ frame, trim, extra }: Paint, detail: Detail): Part {
  const part = new Part();
  // The backbone follows the big wheel round, then drops to the little one.
  const spine = [
    ...Array.from({ length: 7 }, (_, index): Point => {
      const angle = -0.12 + (index / 6) * 1.72;
      return [0, FRONT.y + Math.cos(angle) * 0.68, FRONT.z + Math.sin(angle) * 0.68];
    }),
    [0, -0.98, 0.66] as Point,
  ];
  part.add('gloss', tube(spine, 0.026, detail), { colour: frame });
  const top: Point = [0, -0.02, FRONT.z - 0.06];
  for (const side of [-1, 1]) {
    bar(
      part,
      'gloss',
      [side * 0.085, FRONT.y, FRONT.z],
      [side * 0.07, -0.09, FRONT.z - 0.05],
      0.018,
      frame,
      detail,
    );
    bar(
      part,
      'gloss',
      [side * 0.055, REAR.y, REAR.z],
      [side * 0.03, -0.95, 0.64],
      0.015,
      frame,
      detail,
    );
    // The handlebars sweep out, forwards and down.
    part.add(
      'metal',
      tube(
        [
          [0, 0.2, -0.32],
          [side * 0.12, 0.23, -0.34],
          [side * 0.26, 0.23, -0.38],
          [side * 0.33, 0.21, -0.34],
        ],
        0.016,
        detail,
      ),
      { colour: RACE.chrome },
    );
    if (detail < 2)
      bar(
        part,
        'matte',
        [side * 0.3, 0.215, -0.36],
        [side * 0.36, 0.2, -0.32],
        0.026,
        RACE.leather,
        1,
      );
  }
  bar(
    part,
    'gloss',
    [-0.09, -0.09, FRONT.z - 0.05],
    [0.09, -0.09, FRONT.z - 0.05],
    0.022,
    frame,
    detail,
  );
  bar(part, 'gloss', top, [0, 0.21, -0.32], 0.026, frame, detail);
  part.add(
    'gloss',
    sculpt(
      blend(
        0.05,
        egg([0, -0.045, 0.08], [0.15, 0.05, 0.13]),
        limb([0, -0.04, 0.02], [0, -0.03, -0.15], 0.055, 0.032),
      ),
      [-0.2, -0.14, -0.24],
      [0.2, 0.06, 0.26],
      pick(detail, 0.03, 0.05, 0.09),
      () => RACE.leather,
    ),
  );
  if (detail === 2) return part;
  // Springs under the saddle, a step for getting on, and a brass bell.
  for (const side of [-1, 1])
    part.add('metal', new TorusGeometry(0.03, 0.008, 4, 10), {
      at: [side * 0.08, -0.1, 0.13],
      turn: [Math.PI / 2, 0, 0],
      colour: RACE.chrome,
    });
  bar(part, 'metal', [0, -0.92, 0.6], [-0.13, -0.93, 0.6], 0.014, RACE.chrome, 1);
  part.add('gold', blob(1), {
    at: [0.14, 0.28, -0.35],
    size: [0.035, 0.03, 0.035],
    colour: PAINT.brass,
  });
  if (extra === 'basket') {
    turned(
      part,
      'wood',
      [
        [0.1, 0],
        [0.15, 0.2],
        [0.17, 0.21],
        [0.14, 0.2],
        [0.09, 0.03],
        [0, 0.03],
      ],
      '#c08e4f',
      detail,
      [0, 0.06, -0.56],
      16,
    );
    around(7, (angle, index) =>
      part.add('gloss', blob(1), {
        at: [Math.sin(angle) * 0.08, 0.29 + (index % 2) * 0.03, -0.56 + Math.cos(angle) * 0.08],
        size: 0.05,
        colour: cycle([trim, '#fff4e0', '#f2b632'], index),
      }),
    );
    bar(part, 'metal', [0, 0.12, -0.42], [0, 0.18, -0.32], 0.014, RACE.chrome, 1);
  } else if (extra === 'horn') {
    turned(
      part,
      'gold',
      [
        [0.02, 0],
        [0.025, 0.16],
        [0.05, 0.23],
        [0.09, 0.27],
      ],
      PAINT.brass,
      detail,
      [0.13, 0.12, -0.5],
      14,
    );
    part.add('gloss', blob(1), { at: [0.13, 0.09, -0.5], size: 0.045, colour: trim });
  } else {
    bar(part, 'metal', [0, 0.2, -0.32], [0, 0.18, -0.45], 0.014, RACE.chrome, 1);
    part.add('metal', new CylinderGeometry(0.065, 0.05, 0.1, 12), {
      at: [0, 0.18, -0.49],
      turn: [-Math.PI / 2, 0, 0],
      colour: RACE.iron,
    });
    part.add('bulb', blob(1), {
      at: [0, 0.18, -0.54],
      size: [0.055, 0.055, 0.03],
      colour: PAINT.bulb,
    });
  }
  if (extra === 'bag') {
    part.add('cloth', rounded([0.24, 0.17, 0.13], 0.04, 1), { at: [0, -0.2, 0.42], colour: trim });
    for (const x of [-0.07, 0.07])
      part.add('matte', rounded([0.025, 0.18, 0.14], 0.01, 1), {
        at: [x, -0.2, 0.42],
        colour: RACE.leather,
      });
  }
  return part;
}

/** The rod from the axle of a bicycle to its post. It never tips, so it can slide up and down. */
function rod(detail: Detail): Part {
  const part = new Part();
  bar(part, 'gold', [-0.14, FRONT.y, 0], [-POST, FRONT.y, 0], 0.03, PAINT.brass, detail);
  part.add('gold', new CylinderGeometry(0.075, 0.075, 0.2, pick(detail, 14, 8, 5)), {
    at: [-POST, FRONT.y, 0],
    colour: PAINT.brass,
  });
  return part;
}

/** One enormous bicycle wheel lies overhead, and turns with the riders. */
function greatWheel(part: Part, detail: Detail): void {
  const { y, radius } = WHEEL;
  band(part, 'matte', radius, y, 0.17, RACE.tyre, detail);
  band(part, 'gloss', radius - 0.24, y, 0.11, '#efe3c6', detail);
  band(part, 'gloss', radius - 0.36, y, 0.05, PAINT.red, detail);
  turned(
    part,
    'gold',
    [
      [0.5, y - 0.5],
      [0.75, y - 0.45],
      [0.75, y - 0.32],
      [0.38, y - 0.24],
      [0.38, y + 0.5],
      [0.7, y + 0.58],
      [0.7, y + 0.7],
      [0.2, y + 0.78],
    ],
    PAINT.brass,
    detail,
    [0, 0, 0],
    28,
  );
  const spokes = pick(detail, 48, 32, 12);
  around(spokes, (angle, index) => {
    // Pairs cross on their way out, from the top and the bottom of the hub.
    const [lean, from] = [index % 4 < 2 ? 0.34 : -0.34, index % 2 ? y - 0.38 : y + 0.62];
    bar(
      part,
      'metal',
      polar(angle + lean, 0.66, from),
      polar(angle, radius - 0.3, y),
      detail === 2 ? 0.035 : 0.022,
      RACE.chrome,
      2,
    );
    if (detail === 2 || index % 2) return;
    for (let light = 2; light < 9; light++) {
      const share = light / 9;
      const [ax, , az] = polar(angle + lean, 0.66, 0);
      const [bx, , bz] = polar(angle, radius - 0.3, 0);
      glint(
        part,
        [ax + (bx - ax) * share, from + (y - from) * share - 0.05, az + (bz - az) * share],
        0.04,
        detail,
      );
    }
  });
  halo(part, radius - 0.24, y - 0.13, 40, 0.055, detail);
  // A striped parasol keeps the sun off the middle.
  roof(
    part,
    {
      outline: (share) => [0.3 + 3.9 * share ** 0.92, y + 2.05 - 1.05 * share ** 1.7],
      panels: 16,
      material: 'cloth',
      colours: ['#23594c', RACE.parchment],
      puff: 0.1,
      tongue: 0.22,
    },
    detail,
  );
  if (detail < 2)
    around(16, (angle) =>
      bar(
        part,
        'metal',
        polar(angle, 0.35, y + 1.94),
        polar(angle, 4.1, y + 0.99),
        0.02,
        RACE.iron,
        2,
      ),
    );
  bar(part, 'gold', [0, y + 0.6, 0], [0, y + 2.35, 0], 0.09, PAINT.brass, detail);
  // On the very top, a golden bicycle for the wind to turn.
  const vane = bicycle({ frame: PAINT.gold, trim: PAINT.red, extra: 'horn' }, detail);
  vane.join(frontWheel(detail, PAINT.gold), { at: [0, FRONT.y, FRONT.z] });
  vane.join(rearWheel(detail, PAINT.gold), { at: [0, REAR.y, REAR.z] });
  part.join(vane, { at: [0, y + 3.82, -0.1], turn: [0, 0.7, 0], size: 0.98 });
  bar(part, 'gold', [0.5, y + 2.42, 0.5], [-0.5, y + 2.42, -0.5], 0.04, PAINT.brass, detail);
  part.add('gold', blob(detail, 14), { at: [0, y + 2.38, 0], size: 0.14, colour: PAINT.gold });
}

function deck(detail: Detail): Part {
  const part = new Part();
  // Heights here are from the top of the deck, which goes round between the two tracks.
  const low = 0.02 - DECK + 0.28;
  deckRings(
    part,
    { inner: 4.02, outer: 4.5, colours: ['#4c7568'], rings: 1, material: 'metal', y: low },
    detail,
  );
  deckRings(
    part,
    { inner: 0.8, outer: 2.84, colours: ['#a9784a', '#8a5f3b'], rings: 5, y: low },
    detail,
  );
  for (const { radius, count } of [
    { radius: TRACKS[0].radius, count: 10 },
    { radius: TRACKS[1].radius, count: 6 },
  ]) {
    for (let index = 0; index < count; index++) {
      const angle = (index / count) * TURN;
      // The post is beside the front axle, which is a little ahead of the rider.
      const [x, , z] = polar(angle, radius - POST, 0);
      const at: Point = [x + Math.cos(angle) * AHEAD, 0, z - Math.sin(angle) * AHEAD];
      bar(part, 'metal', [at[0], low, at[2]], [at[0], 1.28, at[2]], 0.035, RACE.chrome, detail);
      if (detail === 2) continue;
      part.add('metal', new CylinderGeometry(0.07, 0.11, 0.12, 12), {
        at: [at[0], low + 0.06, at[2]],
        colour: RACE.iron,
      });
      part.add('gold', blob(1), { at: [at[0], 1.32, at[2]], size: 0.075, colour: PAINT.gold });
    }
  }
  // An iron column with posters on it holds up the great wheel.
  turned(
    part,
    'gloss',
    [
      [1.25, low],
      [1.2, 0.2],
      [0.95, 0.3],
      [0.9, 0.42],
      [0.82, 0.46],
      [0.82, 2.7],
      [0.95, 2.78],
      [0.9, 2.95],
      [0.5, 3.3],
      [0.4, 4.3],
      [0.55, 4.9],
    ],
    RACE.iron,
    detail,
    [0, 0, 0],
    32,
  );
  for (const y of [0.46, 2.72]) band(part, 'gold', 0.9, y, 0.045, PAINT.gold, detail);
  around(6, (angle, index) => {
    if (detail === 2) return;
    const turn: Point = [0, angle, 0];
    const panel = new Part();
    panel.add('matte', rounded([0.68, 1.7, 0.05], 0.02, 1), {
      at: [0, 0, 0],
      colour: cycle([RACE.parchment, '#e9c9a0', '#cfe0cf'], index),
    });
    // A poster: a big wheel, a little wheel, and lines of writing.
    panel.add('gloss', new TorusGeometry(0.2, 0.022, 5, 24), {
      at: [-0.06, 0.25, 0.035],
      colour: cycle([PAINT.red, PAINT.navy, RACE.iron], index),
    });
    panel.add('gloss', new TorusGeometry(0.075, 0.018, 5, 16), {
      at: [0.2, 0.12, 0.035],
      colour: cycle([PAINT.red, PAINT.navy, RACE.iron], index),
    });
    for (const [line, wide] of [0.5, 0.36, 0.44].entries())
      panel.add('gloss', rounded([wide, 0.055, 0.02], 0.008, 2), {
        at: [0, -0.2 - line * 0.14, 0.03],
        colour: line ? RACE.leather : PAINT.red,
      });
    panel.add('gloss', rounded([0.5, 0.1, 0.02], 0.01, 2), {
      at: [0, 0.65, 0.03],
      colour: PAINT.red,
    });
    part.join(panel, { at: polar(angle, 0.8, 1.58), turn });
    // Brackets like vine tendrils hold up the hub.
    part.add(
      'gloss',
      tube(
        [
          polar(angle, 0.62, 3.15),
          polar(angle, 1.3, 3.5),
          polar(angle, 1.45, 4.2),
          polar(angle, 0.7, 4.82),
        ],
        0.04,
        1,
      ),
      { colour: RACE.iron },
    );
    glint(part, polar(angle + Math.PI / 6, 0.97, 2.86), 0.07, detail);
  });
  greatWheel(part, detail);
  return part;
}

/** A giant old penny that shows a bicycle wheel. */
function penny(part: Part, at: Point, size: number, turn: Point, detail: Detail): void {
  const coin = new Part();
  coin.add('gold', new CylinderGeometry(1, 1, 0.14, pick(detail, 44, 22, 12)), {
    turn: [Math.PI / 2, 0, 0],
    colour: RACE.copper,
  });
  if (detail < 2) {
    for (const face of [-1, 1]) {
      coin.add('gold', new TorusGeometry(0.93, 0.05, 6, 44), {
        at: [0, 0, face * 0.07],
        colour: '#d08a50',
      });
      coin.add('gold', new TorusGeometry(0.5, 0.035, 5, 32), {
        at: [0, 0, face * 0.075],
        colour: '#d9995f',
      });
      around(12, (angle) => {
        bar(
          coin,
          'gold',
          [0, 0, face * 0.075],
          [Math.sin(angle) * 0.5, Math.cos(angle) * 0.5, face * 0.075],
          0.014,
          '#d9995f',
          2,
        );
      });
      around(24, (angle) =>
        coin.add('gold', new SphereGeometry(0.035, 6, 4), {
          at: [Math.sin(angle) * 0.72, Math.cos(angle) * 0.72, face * 0.07],
          colour: '#d9995f',
        }),
      );
    }
  }
  part.join(coin, { at, turn, size });
}

function base(detail: Detail): Part {
  const part = new Part();
  // Fine gravel under everything, with an iron edge.
  turned(
    part,
    'matte',
    [
      [0, 0.12],
      [6.1, 0.12],
      [6.1, 0.12],
    ].reverse() as [number, number][],
    '#cdb98f',
    detail,
    [0, 0, 0],
    64,
  );
  turned(
    part,
    'matte',
    [
      [6.32, 0.02],
      [6.32, 0.2],
      [6.26, 0.24],
      [6.12, 0.24],
      [6.06, 0.1],
    ],
    '#a79c86',
    detail,
    [0, 0, 0],
    64,
  );
  for (const lane of TRACKS) track(part, lane, detail);
  surroundings(
    part,
    { halfWidth: 7.2, halfDepth: 7.2, entrance: -3, exit: 3, until: 5.75 },
    detail,
  );
  for (const [x, z] of [
    [-6, -6],
    [6, -6],
    [6, 6],
    [-6, 6],
  ] as const) {
    const [sx, sz] = [Math.sign(x), Math.sign(z)];
    bush(part, [x + sx * 0.3, 0, z + sz * 0.3], 0.95, detail);
    bush(part, [x - sx * 0.65, 0, z + sz * 0.6], 0.62, detail);
    tufts(
      part,
      [
        [x - sx * 0.2, z - sz * 0.42],
        [x + sx * 0.55, z - sz * 0.5],
        [x - sx * 1.1, z + sz * 0.3],
        [x + sx * 0.7, z - sz * 1.1],
      ],
      0,
      detail,
      ['#d8463a', '#f6e8c8', '#e9a92c'],
    );
    if (z > 0) penny(part, [x - sx * 0.1, 0.66, z - 0.12], 0.68, [-0.2, sx * -0.35, 0], detail);
    else {
      penny(part, [x - sx * 0.55, 0.82, z + 0.4], 0.84, [0.2, sx * -2.6, 0], detail);
      globeLamp(part, [x + sx * 0.75, 0, z - 0.7], 2.7, RACE.iron, detail);
    }
  }
  nameBoard(
    part,
    'PENNY FARTHINGS',
    {
      at: [0, 1.5, 7.2],
      wide: 3.9,
      high: 0.72,
      board: RACE.iron,
      ink: RACE.parchment,
      letters: 'gloss',
    },
    detail,
  );
  if (detail === 2) return part;
  // The sign is a bicycle: a big wheel on one side of it, and a little one on the other.
  for (const [x, y, radius] of [
    [-1.25, 2.45, 0.5],
    [-0.12, 2.12, 0.17],
  ] as const) {
    part.add('matte', new TorusGeometry(radius, 0.035, 6, 32), {
      at: [x, y, 7.2],
      colour: RACE.tyre,
    });
    around(14, (angle) =>
      bar(
        part,
        'metal',
        [x, y, 7.2],
        [x + Math.sin(angle) * radius, y + Math.cos(angle) * radius, 7.2],
        0.008,
        RACE.chrome,
        2,
      ),
    );
  }
  part.add(
    'gloss',
    tube(
      [
        [-1.25, 3.02, 7.2],
        [-0.85, 2.88, 7.2],
        [-0.64, 2.5, 7.2],
        [-0.12, 2.12, 7.2],
      ],
      0.035,
      1,
    ),
    { colour: PAINT.red },
  );
  bar(part, 'gloss', [-1.25, 2.45, 7.24], [-1.25, 3.2, 7.24], 0.025, PAINT.red, 1);
  bar(part, 'metal', [-1.5, 3.2, 7.2], [-1.1, 3.2, 7.2], 0.022, RACE.chrome, 1);
  penny(part, [1.15, 2.22, 7.2], 0.34, [0, 0, 0], detail);
  finial(part, [0.5, 1.86, 7.2], 0.13, detail);
  return part;
}

const PAINTS: readonly Paint[] = [
  { frame: '#a3262b', trim: '#e98ba3', extra: 'basket' },
  { frame: '#1f4f8f', trim: '#8a5a3a', extra: 'bag' },
  { frame: '#22282b', trim: '#c2342c', extra: 'horn' },
  { frame: '#2c6e52', trim: '#e2a93b', extra: 'lamp' },
];

export default {
  build: (detail) => ({
    static: base(detail),
    deck: deck(detail),
    ...Object.fromEntries(PAINTS.map((paint, index) => [`mount-${index}`, bicycle(paint, detail)])),
    'roll-0': frontWheel(detail),
    'roll-1': rearWheel(detail),
    pole: rod(detail),
  }),
  shading: 0.5,
  isApart: true,
} satisfies ModelSource;
