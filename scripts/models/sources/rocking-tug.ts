import { CylinderGeometry, TorusGeometry } from 'three';
import { polygon } from '../kit/buildings.ts';
import {
  PAINT,
  bar,
  barrel,
  flag,
  lathe,
  planks,
  rounded,
  sheet,
  tube,
} from '../kit/fairground.ts';
import { rock } from '../kit/landscape.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import {
  around,
  blob,
  bucket,
  cycle,
  drum,
  hoop,
  plaque,
  polar,
  spark,
  star,
  surroundings,
} from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import {
  bandedPost,
  cloud,
  frontDeck,
  gull,
  halo,
  lights,
  nameBoard,
  sagging,
  waveBoard,
} from '../kit/swings.ts';
import { rope } from '../kit/wild.ts';

/** These follow the Ride's definition. The tug rolls on a track that curves round this axle. */
const AXLE = 8.3;
const DISC = -6.55;
const RING = 1.75;
const SEATS = 12;
const TOP = 1.3;
/** How far from the axle the rails are, and the most that the tug may reach. */
const [RAIL, REACH] = [7.68, 7.14];
const RAILS = 0.92;

const PORT = {
  red: '#d2382d',
  deep: '#8e2320',
  cream: '#fbf0d2',
  white: '#fdf9ef',
  yellow: '#f7c22f',
  navy: '#1d3a5f',
  sea: '#2f93b5',
  mid: '#247a9f',
  dark: '#1b5f82',
  foam: '#f2fbfd',
  tyre: '#24262b',
  duck: '#ffd02e',
  walrus: '#96705a',
} as const;

const arc = (angle: number, radius: number, z: number): Point => [
  Math.sin(angle) * radius,
  AXLE - Math.cos(angle) * radius,
  z,
];

/** The tug's outline. Its bow is at +X. */
const [BOW, STERN] = [3.08, 2.72];
const wideAt = (x: number) =>
  2.34 * Math.sqrt(Math.max(0, 1 - Math.abs(x > 0 ? x / BOW : x / STERN) ** (x > 0 ? 2.3 : 3.2)));
const deckY = (x: number) => 0.34 + (x > 0 ? 0.075 * x * x : 0.022 * x * x);
/** Its underside is part of a ball round the axle, so that it clears the track as it rolls. */
const keelY = (x: number, z: number) => -DISC - Math.sqrt(REACH ** 2 - x * x - z * z);

/** A place on the side. `u` goes round from the stern, and `v` from the rail down to the turn. */
function sideAt(u: number, v: number, out: number): Point {
  const angle = u * Math.PI * 2;
  const along = -Math.cos(angle);
  const x = along > 0 ? along * BOW : along * STERN;
  const z = Math.sign(Math.sin(angle)) * wideAt(x);
  const pull = 1 - 0.1 * v ** 2;
  const [px, pz] = [x * pull, z * pull];
  const low = keelY(px, pz) + 0.02;
  const size = Math.hypot(px, pz) || 1;
  return [px + (px / size) * out, deckY(x) + (low - deckY(x)) * v, pz + (pz / size) * out];
}

function tug(detail: Detail): Part {
  const part = new Part();
  const long = pick(detail, 88, 44, 20);
  for (const [from, to, colour] of [
    [0, 0.2, PORT.white],
    [0.2, 0.74, PORT.red],
    [0.74, 1, PORT.navy],
  ] as const)
    part.add(
      'gloss',
      sheet(long, pick(detail, 3, 2, 1), (u, v) => sideAt(u, from + (to - from) * v, 0), true),
      { colour },
    );
  part.add(
    'gloss',
    sheet(long, pick(detail, 3, 2, 1), (u, v) => sideAt(u, v * 0.9, -0.09)),
    {
      colour: PORT.cream,
    },
  );
  // The rounded underside, and the deck inside.
  part.add(
    'gloss',
    sheet(
      long,
      pick(detail, 8, 4, 2),
      (u, v) => {
        const [x, , z] = sideAt(u, 1, 0);
        return [x * (1 - v), keelY(x * (1 - v), z * (1 - v)) + 0.02, z * (1 - v)];
      },
      true,
    ),
    { colour: PORT.navy },
  );
  part.add(
    'wood',
    sheet(long, pick(detail, 6, 3, 1), (u, v) => {
      const [x, , z] = sideAt(u, 0.4, -0.08);
      const share = 1 - v;
      const out = Math.hypot(x, z) * share;
      const rise = Math.max(0, out - 1.35) ** 1.4 * 0.2;
      return [x * share, -0.47 + rise, z * share];
    }),
    { colour: PAINT.pine },
  );
  const rim = Array.from(
    { length: pick(detail, 44, 26, 14) },
    (_, index, all = pick(detail, 44, 26, 14)): Point => {
      const [x, y, z] = sideAt((index + 0.5) / all, 0, 0);
      return [x, y + 0.02, z];
    },
  );
  part.add('wood', tube(rim, 0.075, detail === 0 ? 1 : 2, true), { colour: PAINT.oak });
  if (detail < 2) {
    for (let light = 0; light < 34; light++) {
      const [x, y, z] = sideAt((light + 0.5) / 34, 0.1, 0.03);
      spark(part, [x, y, z], 0.045, detail);
    }
  }
  // Old tyres hang along both sides, and a big one is the tug's nose.
  for (const side of [-1, 1])
    for (const x of [-1.75, -0.85, 0.05, 0.95]) {
      const [z, slope] = [wideAt(x), (wideAt(x + 0.05) - wideAt(x - 0.05)) / 0.1];
      const tyre = new Part();
      tyre.add(
        'matte',
        new TorusGeometry(0.19, 0.075, pick(detail, 8, 6, 4), pick(detail, 20, 12, 6)),
        { colour: PORT.tyre },
      );
      if (detail < 2) bar(tyre, 'cloth', [0, 0.2, 0], [0, 0.42, -0.03], 0.02, '#d8bf88', 2);
      part.join(tyre, {
        at: [x, 0.04, side * (z + 0.04)],
        turn: [0, side > 0 ? -Math.atan(slope) : Math.PI + Math.atan(slope), 0],
      });
    }
  part.add(
    'matte',
    new TorusGeometry(0.25, 0.12, pick(detail, 10, 6, 4), pick(detail, 24, 12, 8)),
    {
      at: [BOW + 0.02, 0.78, 0],
      turn: [0, Math.PI / 2, 0],
      colour: PORT.tyre,
    },
  );
  part.add('gloss', blob(detail), {
    at: [BOW + 0.02, 0.78, 0],
    size: [0.16, 0.18, 0.18],
    colour: PORT.red,
  });
  // A friendly face looks out from the bow.
  if (detail < 2)
    for (const side of [-1, 1]) {
      const x = 2.72;
      const z = side * (wideAt(x) + 0.02);
      const turn = side > 0 ? 0.78 : Math.PI - 0.78;
      const eye = new Part();
      eye.add('gloss', blob(detail, 18), { size: [0.21, 0.25, 0.08], colour: PORT.white });
      eye.add('gloss', blob(1), {
        at: [side * 0.05, 0.0, 0.065],
        size: [0.1, 0.13, 0.03],
        colour: '#17120e',
      });
      eye.add('gloss', blob(1), {
        at: [side * 0.02, 0.06, 0.092],
        size: 0.028,
        colour: PORT.white,
      });
      part.join(eye, { at: [x, 0.92, z], turn: [0, turn, 0] });
    }

  around(SEATS, (angle, index) => {
    const seat = new Part();
    bucket(
      seat,
      { width: 0.72, colour: cycle([PORT.sea, PORT.yellow], index), trim: PAINT.gold, back: 0.72 },
      detail === 0 ? 1 : 2,
    );
    seat.box('metal', [0.26, 0.4, 0.26], { at: [0, -0.24, 0.04], colour: PAINT.iron });
    part.join(seat, { at: polar(angle, RING, 0), turn: [0, angle, 0] });
  });
  wheelhouse(part, detail);
  return part;
}

/** The wheelhouse and its funnel, in the middle of the ring of seats, with the captain inside. */
function wheelhouse(part: Part, detail: Detail): void {
  const sides = pick(detail, 32, 16, 8);
  part.add(
    'gloss',
    lathe(
      [
        [0.92, -0.46],
        [0.9, -0.3],
        [0.78, -0.26],
        [0.76, 0.92],
        [0.84, 0.95],
        [0.84, 1.04],
        [0, 1.04],
      ],
      sides,
    ),
    { colour: (_, y) => (y < -0.28 ? PORT.navy : y > 0.93 ? PAINT.oak : PORT.white) },
  );
  part.add('gloss', new CylinderGeometry(0.775, 0.785, 0.2, sides, 1, true), {
    at: [0, 0.62, 0],
    colour: PORT.red,
  });
  const posts = 8;
  around(posts, (angle) =>
    bar(
      part,
      'gloss',
      polar(angle, 0.72, 1),
      polar(angle, 0.72, 1.92),
      0.045,
      PORT.white,
      detail === 0 ? 1 : 2,
    ),
  );
  part.add(
    'gloss',
    lathe(
      [
        [0, 1.9],
        [0.98, 1.9],
        [1.02, 1.96],
        [0.9, 2.06],
        [0.4, 2.2],
        [0, 2.22],
      ],
      sides,
    ),
    { colour: PORT.red },
  );
  halo(part, 1.02, 1.93, 20, 0.045, detail);
  if (detail < 2) {
    // Portholes and life rings, by turns.
    around(6, (angle, index) => {
      const ring = new Part();
      if (index % 2) {
        ring.add('gloss', new TorusGeometry(0.17, 0.055, 8, pick(detail, 24, 14, 8)), {
          colour: PORT.white,
        });
        for (let band = 0; band < 4; band++) {
          const turn = (band * Math.PI) / 2 + Math.PI / 4;
          ring.add('gloss', rounded([0.12, 0.13, 0.13], 0.03, 1), {
            at: [Math.sin(turn) * 0.17, Math.cos(turn) * 0.17, 0],
            turn: [0, 0, -turn],
            colour: PORT.red,
          });
        }
      } else {
        drum(ring, 'glow', [0, 0, 0], 0.13, 0.04, '#ffd68a', detail);
        hoop(ring, 'gold', [0, 0, 0.01], 0.14, 0.028, PAINT.gold, detail);
      }
      part.join(ring, { at: polar(angle, 0.8, 0.2), turn: [0, angle, 0] });
    });
  }
  walrus(part, detail);
  // The funnel leans back a little, with three puffs of steam.
  const funnel = new Part();
  funnel.add('gloss', new CylinderGeometry(0.29, 0.33, 0.95, sides), {
    at: [0, 0.45, 0],
    colour: PORT.yellow,
  });
  funnel.add('gloss', new CylinderGeometry(0.31, 0.3, 0.24, sides), {
    at: [0, 0.98, 0],
    colour: PORT.tyre,
  });
  funnel.add('gloss', new CylinderGeometry(0.318, 0.325, 0.14, sides), {
    at: [0, 0.6, 0],
    colour: PORT.red,
  });
  if (detail < 2)
    for (const side of [-1, 1])
      funnel.add('gold', plaque(star(5, 0.17, 0.075), 0.05, 1), {
        at: [0, 0.33, side * 0.33],
        turn: [0, side > 0 ? 0 : Math.PI, 0],
        colour: PAINT.gold,
      });
  part.join(funnel, { at: [-0.3, 2.1, 0], turn: [0, 0, 0.13] });
  cloud(
    part,
    [
      [-0.5, 3.42, 0, 0.27],
      [-0.72, 3.78, 0.12, 0.36],
      [-0.4, 4.02, -0.12, 0.28],
      [-0.98, 4.14, 0.02, 0.42],
    ],
    PORT.white,
    detail,
    0.85,
  );
  bar(part, 'gold', [0.42, 2.1, 0], [0.42, 2.62, 0], 0.035, PAINT.gold, detail);
  part.add('bulb', blob(1), { at: [0.42, 2.68, 0], size: 0.1, colour: PAINT.bulb });
}

/** The captain is a walrus in a peaked cap. He looks out over the bow. */
function walrus(part: Part, detail: Detail): void {
  const one = new Part();
  const form = blend(
    0.08,
    egg([0, 0.02, 0], [0.42, 0.42, 0.4]),
    egg([0, 0.44, 0.06], [0.27, 0.26, 0.26]),
    mirrored(egg([0.09, 0.36, 0.28], [0.13, 0.1, 0.1])),
  );
  one.add(
    'gloss',
    sculpt(form, [-0.5, 0, -0.46], [0.5, 0.76, 0.5], pick(detail, 0.045, 0.07, 0.16), (_, y, z) =>
      y < 0.2 ? PORT.navy : z > 0.24 && y < 0.44 ? '#b98f76' : PORT.walrus,
    ),
  );
  if (detail < 2)
    for (const side of [-1, 1]) {
      one.add('gloss', new CylinderGeometry(0.035, 0.008, 0.24, 8), {
        at: [side * 0.085, 0.2, 0.34],
        colour: PORT.white,
      });
      one.add('gloss', blob(1), { at: [side * 0.1, 0.52, 0.28], size: 0.032, colour: '#17120e' });
    }
  if (detail < 2)
    one.add('gloss', blob(1), {
      at: [0, 0.43, 0.38],
      size: [0.055, 0.04, 0.035],
      colour: '#2a1c16',
    });
  one.add('cloth', new CylinderGeometry(0.27, 0.22, 0.13, pick(detail, 20, 12, 7)), {
    at: [0, 0.7, 0.03],
    colour: PORT.white,
  });
  one.add('cloth', new CylinderGeometry(0.225, 0.225, 0.07, pick(detail, 20, 12, 7)), {
    at: [0, 0.62, 0.03],
    colour: PORT.navy,
  });
  one.add('gloss', new CylinderGeometry(0.2, 0.2, 0.025, pick(detail, 16, 10, 6)), {
    at: [0, 0.6, 0.18],
    turn: [0.25, 0, 0],
    colour: '#17120e',
  });
  part.join(one, { at: [0, 1.03, 0], turn: [0, Math.PI / 2, 0] });
}

/** The trolley that carries the turntable. It is built round the axle, like the track. */
function trolley(detail: Detail): Part {
  const part = new Part();
  const spot = (angle: number, radius: number, z: number): Point => [
    Math.sin(angle) * radius,
    -Math.cos(angle) * radius,
    z,
  ];
  part.add('metal', new CylinderGeometry(1.02, 1.02, 0.12, pick(detail, 40, 20, 10)), {
    at: [0, -REACH - 0.09, 0],
    colour: PAINT.steel,
  });
  if (detail < 2)
    part.add('gold', new TorusGeometry(1.02, 0.045, 6, pick(detail, 40, 20, 10)), {
      at: [0, -REACH - 0.09, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: PAINT.gold,
    });
  const [reach, axles] = [0.27, [-0.23, -0.08, 0.08, 0.23]];
  for (const side of [-1, 1]) {
    const count = pick(detail, 9, 5, 3);
    const frame = Array.from({ length: count }, (_, index) =>
      spot((index / (count - 1) - 0.5) * 2 * reach, 7.42, side * 0.68),
    );
    part.add('gloss', tube(frame, 0.1, detail), { colour: PORT.red });
    for (const angle of axles) {
      drum(
        part,
        'metal',
        spot(angle, 7.46, side * RAILS),
        0.17,
        0.12,
        PAINT.iron,
        detail === 0 ? 1 : 2,
      );
      drum(
        part,
        'gold',
        spot(angle, 7.46, side * (RAILS + 0.065)),
        0.07,
        0.03,
        PAINT.gold,
        detail === 0 ? 1 : 2,
      );
    }
  }
  for (const angle of axles)
    bar(
      part,
      'metal',
      spot(angle, 7.46, -RAILS),
      spot(angle, 7.46, RAILS),
      0.045,
      PAINT.steel,
      detail,
    );
  for (const angle of [-0.27, 0, 0.27])
    bar(part, 'gloss', spot(angle, 7.4, -0.68), spot(angle, 7.4, 0.68), 0.09, PORT.red, detail);
  return part;
}

/** One great wave, with a curl at both ends, holds up the rails. */
function wave(part: Part, detail: Detail): void {
  const most = 0.9;
  const steps = pick(detail, 48, 24, 10);
  const bed = RAIL + 0.16;
  // The water between the rails.
  part.add(
    'water',
    sheet(steps, 1, (u, v) => arc((u * 2 - 1) * most, bed, (0.5 - v) * 2.3)),
    { colour: PORT.mid },
  );
  for (const side of [-1, 1]) {
    const z = side * 1.18;
    for (const [index, [drop, colour, out]] of (
      [
        [0, PORT.foam, 0],
        [0.13, PORT.sea, 0.03],
        [0.62, PORT.mid, 0.06],
        [1.15, PORT.dark, 0.09],
      ] as const
    ).entries()) {
      part.add(
        'gloss',
        sheet(
          steps * (index ? 2 : 1),
          1,
          (u, v) => {
            const angle = (u * 2 - 1) * most;
            const ripple = index
              ? 0.07 * Math.sin(u * 44 + index * 1.7) * (detail === 2 ? 0 : 1)
              : 0;
            const [x, y] = arc(angle, bed - 0.02, 0);
            const top = Math.max(0.12, y - drop - ripple);
            return [x, 0.1 + (top - 0.1) * v, z + side * out];
          },
          side < 0,
        ),
        { colour },
      );
    }
    if (detail < 2)
      for (let light = 0; light <= 30; light++) {
        const [x, y] = arc((light / 15 - 1) * most, bed + 0.05, 0);
        spark(part, [x, y, z + side * 0.05], 0.055, detail);
      }
    part.add(
      'metal',
      tube(
        Array.from({ length: pick(detail, 19, 13, 7) }, (_, index, all = pick(detail, 18, 12, 6)) =>
          arc((index / all - 0.5) * 2 * (most - 0.03), RAIL, side * RAILS),
        ),
        0.055,
        detail === 0 ? 1 : 2,
      ),
      { colour: PAINT.steel },
    );
  }
  if (detail < 2)
    for (let tie = -9; tie <= 9; tie++) {
      const angle = (tie / 9) * (most - 0.05);
      const [x, y] = arc(angle, RAIL + 0.08, 0);
      part.box('wood', [0.16, 0.08, 2.1], {
        at: [x, y, 0],
        turn: [0, 0, angle],
        colour: PAINT.darkOak,
      });
    }
  // The crests: thick curls of foam that roll back over themselves.
  for (const end of [-1, 1]) {
    const [x, y] = arc(end * most, bed, 0);
    part.box('gloss', [0.1, y - 0.1, 2.36], { at: [x, (y + 0.1) / 2, 0], colour: PORT.dark });
    for (const [size, colour, wide] of [
      [1, PORT.sea, 2.5],
      [0.62, PORT.foam, 2.62],
    ] as const) {
      const curl = Array.from({ length: 12 }, (_, step): Point => {
        const share = step / 11;
        const turn = -0.75 + share * 4.4;
        const out = 0.5 * (1 - share * 0.62) * (0.55 + 0.45 * size);
        return [end * (Math.sin(turn) * out + 0.02), 0.52 - Math.cos(turn) * out * -1 - 0.1, 0];
      });
      for (const side of [-1, 1])
        part.join(
          new Part().add('gloss', tube(curl, 0.13 * size + 0.03, detail === 0 ? 1 : detail), {
            colour,
          }),
          { at: [x + end * 0.12, y - 0.05, side * (wide / 2 - 0.1)] },
        );
      if (size === 1)
        part.add(
          'gloss',
          sheet(pick(detail, 20, 11, 6), 1, (u, v) => {
            const spot = curl[Math.min(11, Math.round(u * 11))] as Point;
            return [x + end * 0.12 + spot[0], y - 0.05 + spot[1], (v - 0.5) * 2.3];
          }),
          { colour: PORT.sea },
        );
      if (size === 1)
        part.add(
          'gloss',
          sheet(
            pick(detail, 20, 11, 6),
            1,
            (u, v) => {
              const spot = curl[Math.min(11, Math.round(u * 11))] as Point;
              return [x + end * 0.12 + spot[0], y - 0.05 + spot[1], (v - 0.5) * 2.3];
            },
            true,
          ),
          { colour: PORT.mid },
        );
    }
    cloud(
      part,
      [
        [x + end * 0.42, y + 0.9, -0.85, 0.2],
        [x + end * 0.3, y + 1.02, -0.2, 0.24],
        [x + end * 0.4, y + 0.95, 0.45, 0.21],
        [x + end * 0.36, y + 0.93, 1.0, 0.18],
      ],
      PORT.foam,
      detail,
    );
  }
}

/** A row of tall harbour houses, each in its own colour, with lit windows. */
function houses(part: Part, detail: Detail): void {
  const row = [
    [-5.75, 1.75, 2.9, '#e9785a'],
    [-3.95, 1.6, 3.5, '#f2c14e'],
    [-2.2, 1.7, 3.0, '#6bb0a6'],
    [-0.45, 1.6, 3.8, '#e8e1cf'],
    [1.3, 1.7, 3.1, '#d85a6a'],
    [3.05, 1.6, 3.6, '#7f9fd0'],
    [4.9, 1.85, 2.85, '#f0a35c'],
  ] as const;
  for (const [index, [x, wide, high, colour]] of row.entries()) {
    const house = new Part();
    const deep = 0.85;
    house.box('matte', [wide, high, deep], { at: [0, high / 2, 0], colour });
    const peak = 0.75 + (index % 2) * 0.25;
    house.add(
      'matte',
      plaque(
        polygon([
          [wide / 2, 0],
          [0, peak],
          [-wide / 2, 0],
        ]),
        deep,
        2,
      ),
      { at: [0, high, 0], colour },
    );
    const slope = Math.atan2(peak, wide / 2);
    for (const side of [-1, 1])
      house.box('wood', [Math.hypot(wide / 2, peak) + 0.14, 0.09, deep + 0.22], {
        at: [side * (wide / 4 + 0.02), high + peak / 2 + 0.04, 0],
        turn: [0, 0, -side * slope],
        colour: index % 2 ? '#7b3b2d' : '#46566b',
      });
    const front = deep / 2;
    house.box('wood', [0.46, 0.98, 0.06], {
      at: [index % 2 ? -0.35 : 0.35, 0.5, front + 0.02],
      colour: index % 2 ? PORT.navy : PORT.deep,
    });
    const floors = Math.floor((high - 1.1) / 0.85);
    for (let floor = 0; floor <= floors; floor++)
      for (const side of [-1, 1]) {
        if (floor === 0 && side === (index % 2 ? -1 : 1)) continue;
        const at: Point = [side * wide * 0.23, 0.75 + floor * 0.86, front + 0.02];
        if (detail < 2) house.box('gloss', [0.46, 0.56, 0.05], { at, colour: PORT.white });
        house.box('glow', [0.34, 0.44, 0.07], {
          at,
          colour: (index + floor + side) % 3 ? '#ffd27c' : '#b9dcea',
        });
        if (detail < 2) {
          house.box('gloss', [0.03, 0.44, 0.09], { at, colour: PORT.white });
          house.box('gloss', [0.5, 0.05, 0.12], {
            at: [at[0], at[1] - 0.3, at[2] + 0.02],
            colour: PORT.white,
          });
        }
      }
    if (detail < 2)
      drum(house, 'glow', [0, high + peak * 0.38, front], 0.13, 0.06, '#ffd27c', detail);
    if (detail < 2)
      // The back has windows and a drainpipe too.
      for (let floor = 0; floor <= floors; floor++)
        for (const side of [-1, 1]) {
          const at: Point = [side * wide * 0.23, 0.75 + floor * 0.86, -front - 0.02];
          house.box('gloss', [0.46, 0.56, 0.05], { at, colour: PORT.white });
          house.box('glow', [0.34, 0.44, 0.07], {
            at,
            colour: (index + floor) % 2 ? '#ffd27c' : '#b9dcea',
          });
          house.box('gloss', [0.03, 0.44, 0.09], { at, colour: PORT.white });
        }
    house.box('matte', [0.24, 0.6, 0.24], {
      at: [wide * 0.27, high + peak * 0.85, -0.12],
      colour: '#9a5b46',
    });
    part.join(house, { at: [x, 0.08, -5.05] });
  }
}

/** A bath duck, far too big. It faces +X. */
function duck(part: Part, at: Point, turn: number, size: number, detail: Detail): void {
  const one = new Part();
  const form = blend(
    0.12,
    egg([-0.05, 0.42, 0], [0.72, 0.42, 0.52]),
    limb([-0.55, 0.55, 0], [-0.86, 0.86, 0], 0.22, 0.07),
    egg([0.34, 1.02, 0], [0.36, 0.35, 0.34]),
    egg([-0.12, 0.55, 0.42], [0.42, 0.2, 0.16]),
    egg([-0.12, 0.55, -0.42], [0.42, 0.2, 0.16]),
  );
  one.add(
    'gloss',
    sculpt(
      form,
      [-1.05, -0.05, -0.7],
      [0.85, 1.5, 0.7],
      pick(detail, 0.062, 0.1, 0.32),
      () => PORT.duck,
    ),
  );
  one.add('gloss', blob(detail, 14), {
    at: [0.72, 0.98, 0],
    size: [0.18, 0.075, 0.17],
    colour: '#f0782a',
  });
  if (detail < 2)
    for (const side of [-1, 1])
      one.add('gloss', blob(1), { at: [0.55, 1.14, side * 0.22], size: 0.06, colour: '#17120e' });
  part.join(one, { at, turn: [0, turn, 0], size });
}

function base(detail: Detail): Part {
  const part = new Part();
  const [halfWidth, halfDepth] = [7.2, 5.7];
  surroundings(
    part,
    { halfWidth, halfDepth, entrance: -3, exit: 3, until: 5.6, plate: '#cdbf9f' },
    detail,
  );
  part.box('water', [14.1, 0.06, 6.9], { at: [0, 0.12, -0.55], colour: PORT.dark }, 1);
  for (const z of [2.98, -4.08])
    part.add('matte', rounded([14.3, 0.3, 0.26], 0.05, detail), {
      at: [0, 0.17, z],
      colour: '#a59f92',
    });
  wave(part, detail);
  for (const [z, high, colour, shift] of [
    [1.75, 0.8, PORT.sea, 0.2],
    [2.35, 0.58, PORT.dark, 0.7],
    [-1.8, 0.8, PORT.sea, 0.5],
    [-2.5, 0.58, PORT.dark, 0],
  ] as const)
    waveBoard(part, { half: 5, z, high, colour, shift, pitch: 1.45 }, detail);
  houses(part, detail);
  frontDeck(
    part,
    {
      top: TOP,
      half: 3.95,
      back: 3.42,
      front: 4.6,
      foot: 5.62,
      doors: [-3, 3],
      boards: '#c99a62',
      timber: PORT.navy,
    },
    detail,
  );
  nameBoard(
    part,
    'ROCKING TUG',
    {
      at: [0, 0.98, 4.85],
      high: 0.4,
      board: PORT.navy,
      trim: PORT.red,
      ink: PORT.yellow,
      inkIs: 'gloss',
      posts: PORT.white,
    },
    detail,
  );
  duck(part, [-5.95, 0.08, 2.1], -0.5, 1, detail);
  duck(part, [-6.5, 0.1, 1.05], -0.2, 0.42, detail);
  // A buoy with a lamp on it.
  const buoy = new Part();
  buoy.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [0.55, 0.05],
        [0.6, 0.3],
        [0.45, 0.5],
        [0.2, 0.55],
        [0.14, 1.3],
        [0, 1.32],
      ],
      pick(detail, 24, 12, 8),
    ),
    {
      colour: (_, y) => (y > 0.28 && y < 0.52 ? PORT.white : PORT.red),
    },
  );
  around(4, (angle) =>
    bar(buoy, 'gloss', polar(angle, 0.42, 0.45), polar(angle, 0.14, 1.35), 0.03, PORT.red, 2),
  );
  buoy.add('bulb', blob(1), { at: [0, 1.46, 0], size: 0.15, colour: '#ffd98a' });
  part.join(buoy, { at: [6.05, 0.1, 2.1], turn: [0.1, 0, -0.14] });

  const posts: readonly Point[] = [
    [-6.8, 0.1, 3.3],
    [-4.5, 0.1, 3.3],
    [4.5, 0.1, 3.3],
    [6.8, 0.1, 3.3],
    [-6.8, 0.1, -3.9],
    [6.8, 0.1, -3.9],
  ];
  for (const [index, at] of posts.entries())
    bandedPost(
      part,
      at,
      1.1,
      0.17,
      index % 2 ? [PORT.white, PORT.navy] : [PORT.white, PORT.red],
      detail,
    );
  for (const [index, turn] of [
    [0, 0.6],
    [3, -0.5],
    [5, -1.9],
  ] as const) {
    const at = posts[index] as Point;
    part.join(gull(detail), { at: [at[0], 1.19, at[2]], turn: [0, turn, 0] });
  }
  if (detail < 2) {
    rope(part, sagging([-6.8, 0.95, 3.3], [-4.5, 0.95, 3.3], 0.3, 6), 0.035, detail);
    rope(part, sagging([4.5, 0.95, 3.3], [6.8, 0.95, 3.3], 0.3, 6), 0.035, detail);
    lights(part, [-7.1, 0.36, -4.05], [7.1, 0.36, -4.05], 40, 0.045, detail);
  }
  planks(part, [-5.75, 0.17, 4.4], [2.6, 1.8], PAINT.pine, detail, 0.08);
  planks(part, [5.75, 0.17, 4.4], [2.6, 1.8], PAINT.pine, detail, 0.08);
  for (const [x, z, size] of [
    [-6.5, 4.9, 0.95],
    [-5.8, 5.05, 0.75],
    [6.5, 4.85, 0.9],
  ] as const)
    barrel(part, [x, 0.17, z], size, detail);
  flag(part, [6.7, 0.1, -4.6], 3.4, PORT.red, detail);
  if (detail < 2)
    for (const [x, z] of [
      [-6.7, -3.4],
      [6.6, -3.3],
      [6.7, 0.9],
      [-6.8, 0.1],
    ] as const)
      rock(part, [x, 0.14, z], 0.36, detail);
  return part;
}

export default {
  build: (detail) => ({ static: base(detail), swing: trolley(detail), disc: tug(detail) }),
  shading: 0.55,
  isApart: true,
} satisfies ModelSource;
