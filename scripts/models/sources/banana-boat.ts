import { CylinderGeometry } from 'three';
import {
  PAINT,
  bar,
  barrel,
  beam,
  bulb,
  flag,
  planks,
  railings,
  rounded,
  sheet,
  steps,
  tube,
} from '../kit/fairground.ts';
import { LEAF, fern, frond, hibiscus, monkey, palm, toucan } from '../kit/jungle.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import {
  along,
  around,
  blob,
  coil,
  cycle,
  drum,
  hoop,
  lettering,
  lights,
  spark,
  surroundings,
} from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { blend, limb, sculpt } from '../kit/sculpt.ts';

/** These follow the Ride's definition. */
const AXLE = 7.2;
const ARM = 5.2;
const LEG = 2.35;
const SIDE = 1.66;
const TOP = 1.3;
const ROWS = [
  { y: -0.05, z: 0.5 },
  { y: 0.3, z: -0.55 },
] as const;
const SEATS = 8;
const WIDE = 5.4;
/** The hull, measured from the pins. It stays inside the space that the definition gives it. */
const HALF = 3.9;

const FRUIT = {
  peel: '#f6cb2f',
  ripe: '#e9ae1f',
  flesh: '#fdf0bf',
  tip: '#5d4023',
  green: '#a7b83a',
  teal: '#1d9aa0',
  coral: '#ef6a4c',
} as const;

const middleAt = (x: number) => -0.52 + 0.05 * x * x + 0.3 * Math.max(0, Math.abs(x) - 2.8) ** 2;
const fullness = (x: number) => Math.max(0.07, 1 - (Math.abs(x) / HALF) ** 5) ** 0.55;
/** A place on the peel. `round` is 0 at the bottom, and goes to 1 at each edge. */
function peelAt(x: number, round: number, out: number): Point {
  const angle = round * 1.72;
  const size = fullness(x);
  // Five flat sides, as a real banana has.
  const flat = 1 - 0.045 * Math.abs(Math.sin(angle * 2.5));
  return [
    x,
    middleAt(x) - Math.cos(angle) * (0.82 * size + out) * flat,
    Math.sin(angle) * (1.32 * size + out) * flat,
  ];
}

/** The boat. Its origin is level with the pins that carry it, and riders face +Z. */
function boat(detail: Detail): Part {
  const part = new Part();
  const [long, round] = [pick(detail, 48, 24, 12), pick(detail, 30, 15, 8)];
  const skin = (out: number, flip: boolean) =>
    sheet(long, round, (u, v) => peelAt((u - 0.5) * 2 * HALF, v * 2 - 1, out), flip);
  part.add('gloss', skin(0, false), {
    colour: (x, y, z) => {
      if (x < -3.55) return FRUIT.tip;
      if (x > 3.5) return FRUIT.green;
      const spot = Math.sin(x * 7.3 + z * 3.1) * Math.sin(y * 9.1 + x * 2.3);
      return spot > 0.88 ? '#a8742a' : Math.abs(z) < 0.3 && y < -0.5 ? FRUIT.ripe : FRUIT.peel;
    },
  });
  part.add('gloss', skin(-0.06, true), { colour: FRUIT.flesh });
  // Darker lines along the edges between its sides, and a rounded lip.
  for (const side of [-1, 1]) {
    for (const edge of [0.365, 0.73]) {
      if (detail === 2) break;
      part.add(
        'gloss',
        tube(
          Array.from({ length: 15 }, (_, step) =>
            peelAt(((step / 14) * 2 - 1) * 3.6, side * edge, 0.0),
          ),
          0.022,
          1,
        ),
        { colour: FRUIT.ripe },
      );
    }
    const lip = Array.from({ length: 17 }, (_, step) =>
      peelAt(((step / 16) * 2 - 1) * 3.78, side, -0.03),
    );
    part.add('gloss', tube(lip, 0.055, detail === 0 ? 1 : detail), { colour: FRUIT.flesh });
    // Peel folded down over the sides, two strips at each end.
    for (const end of [-1, 1]) {
      for (const flip of [false, true]) {
        part.add(
          'gloss',
          sheet(
            pick(detail, 8, 4, 2),
            pick(detail, 10, 5, 2),
            (u, v) => {
              const x = end * (3.05 + (u - 0.5) * 0.85 * (1 - v ** 2 * 0.85));
              const [, y, z] = peelAt(x, side, 0);
              const over = Math.min(1, v * 2.4) * Math.PI * 0.75;
              return [
                x + end * v * 0.1,
                y + 0.12 * Math.sin(over) - Math.max(0, v - 0.3) * 0.75,
                z + side * (0.09 * (1 - Math.cos(over)) + v * 0.05 + (flip ? 0 : 0.012)),
              ];
            },
            flip === side > 0,
          ),
          { colour: flip ? FRUIT.flesh : FRUIT.peel },
        );
      }
    }
  }
  // The stalk at one end, and the dark tip at the other.
  part.add(
    'gloss',
    sculpt(
      blend(
        0.08,
        limb([3.55, 0.35, 0], [3.76, 0.95, 0], 0.24, 0.13),
        limb([3.76, 0.95, 0], [3.74, 1.28, 0], 0.13, 0.15),
      ),
      [3.2, 0.0, -0.35],
      [3.98, 1.46, 0.35],
      pick(detail, 0.045, 0.08, 0.15),
      (_, y) => (y > 1.2 ? FRUIT.tip : FRUIT.green),
    ),
  );
  part.add('gloss', blob(detail, 14), {
    at: [-3.72, 0.5, 0],
    size: [0.18, 0.26, 0.24],
    colour: FRUIT.tip,
  });

  // Two rows of seats on stepped floors.
  ROWS.forEach(({ y, z }, row) => {
    part.box('wood', [WIDE + 0.1, 0.06, 0.98], { at: [0, y - 0.42, z + 0.42], colour: PAINT.pine });
    part.box('gloss', [WIDE + 0.1, 0.34, 0.44], {
      at: [0, y - 0.25, z - 0.06],
      colour: FRUIT.teal,
    });
    for (let seat = 0; seat < SEATS; seat++) {
      const x = ((seat + 0.5) / SEATS - 0.5) * WIDE;
      const colour = (seat + row) % 2 ? FRUIT.coral : FRUIT.teal;
      part.add('gloss', rounded([0.62, 0.11, 0.46], 0.045, detail), {
        at: [x, y - 0.055, z + 0.01],
        colour,
      });
      part.add('gloss', rounded([0.62, 0.68, 0.11], 0.045, detail), {
        at: [x, y + 0.31, z - 0.27],
        turn: [-0.12, 0, 0],
        colour,
      });
      if (detail === 2) continue;
      part.add('cloth', rounded([0.4, 0.2, 0.08], 0.035, 1), {
        at: [x, y + 0.56, z - 0.24],
        turn: [-0.12, 0, 0],
        colour: FRUIT.flesh,
      });
    }
    if (detail === 2) return;
    // One padded bar holds in the whole row.
    const reach = z + 0.34;
    part.add(
      'metal',
      tube(
        [
          [-WIDE / 2 - 0.08, y - 0.05, z - 0.1],
          [-WIDE / 2 - 0.05, y + 0.26, reach],
          [0, y + 0.27, reach],
          [WIDE / 2 + 0.05, y + 0.26, reach],
          [WIDE / 2 + 0.08, y - 0.05, z - 0.1],
        ],
        0.03,
        detail,
      ),
      { colour: PAINT.steel },
    );
    for (let grip = 0; grip < SEATS; grip++) {
      const x = ((grip + 0.5) / SEATS - 0.5) * WIDE;
      bar(
        part,
        'cloth',
        [x - 0.17, y + 0.27, reach],
        [x + 0.17, y + 0.27, reach],
        0.045,
        '#23262b',
        1,
      );
    }
  });
  part.box('gloss', [WIDE + 0.1, 0.9, 0.07], {
    at: [0, 0.42, -0.96],
    turn: [-0.1, 0, 0],
    colour: FRUIT.flesh,
  });

  // The pins, and a flower over each.
  for (const side of [-1, 1]) {
    bar(part, 'metal', [0, 0, side * 1.15], [0, 0, side * 1.62], 0.13, PAINT.steel, detail);
    bar(part, 'gloss', [-0.75, -0.42, side * 1.26], [0, 0, side * 1.42], 0.075, FRUIT.teal, detail);
    bar(part, 'gloss', [0.75, -0.42, side * 1.26], [0, 0, side * 1.42], 0.075, FRUIT.teal, detail);
  }
  for (let light = 0; light < 25; light++) {
    const x = ((light / 24) * 2 - 1) * 3.3;
    for (const side of [-1, 1]) {
      const [px, y, z] = peelAt(x, side * 0.86, 0.03);
      if (Math.abs(x) > 0.3) bulb(part, [px, y, z], 0.045, detail === 0 ? 1 : detail);
    }
  }
  // The captain and the look-out.
  if (detail < 2) {
    monkey(part, [3.12, 0.3, 0.05], Math.PI, 0.85, detail, '#e8dcc0');
    toucan(part, [-3.2, 0.34, 0], 2.4, 0.85, detail);
  } else monkey(part, [3.12, 0.3, 0.05], Math.PI, 0.85, detail);
  return part;
}

/** Both pairs of arms, hanging straight down from the axle at their origin. */
function arms(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    const z = side * SIDE;
    bar(part, 'gloss', [0, 0.2, z], [0, -ARM, z], 0.13, FRUIT.coral, detail);
    drum(part, 'gloss', [0, 0, z], 0.5, 0.26, FRUIT.teal, detail);
    drum(part, 'gold', [0, -ARM, z], 0.27, 0.27, PAINT.gold, detail);
    bar(part, 'metal', [0, 0, z], [0, 0, side * (LEG + 0.1)], 0.16, PAINT.steel, detail);
    if (detail < 2) {
      lights(part, [0, -0.5, z + side * 0.14], [0, -ARM + 0.3, z + side * 0.14], 12, 0.055, detail);
      for (let band = 0; band < 5; band++)
        part.add('gloss', new CylinderGeometry(0.137, 0.137, 0.2, 16, 1, true), {
          at: [0, -0.95 - band * 0.85, z],
          colour: FRUIT.flesh,
        });
    }
    // A bunch of bananas balances the boat.
    bar(part, 'gloss', [0, 0.2, z], [0, 1.15, z], 0.12, FRUIT.coral, detail);
    around(pick(detail, 8, 7, 5), (angle) => {
      const [x, dz] = [Math.sin(angle), Math.cos(angle)];
      const fruit = coil([
        [x * 0.08, 1.45, dz * 0.08, 0.05],
        [x * 0.24, 1.32, dz * 0.17, 0.085],
        [x * 0.36, 1.05, dz * 0.23, 0.09],
        [x * 0.34, 0.78, dz * 0.22, 0.05],
      ]);
      part.add(
        'gloss',
        sculpt(
          fruit,
          [-0.5, 0.68, -0.36],
          [0.5, 1.55, 0.36],
          pick(detail, 0.05, 0.08, 0.15),
          (_, y) => (y < 0.8 ? FRUIT.tip : y > 1.42 ? FRUIT.green : FRUIT.peel),
        ),
        { at: [0, 0, z] },
      );
    });
  }
  return part;
}

/** A leg in the shape of a palm trunk, from the sand up to the axle. */
function trunk(part: Part, from: Point, to: Point, detail: Detail): void {
  const rings = pick(detail, 18, 9, 3);
  for (let index = 0; index < rings; index++) {
    const [a, b] = [along(from, to, index / rings), along(from, to, (index + 1.12) / rings)];
    const thick = 0.27 - (index / rings) * 0.07;
    const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    part.add(
      'wood',
      new CylinderGeometry(thick * 1.14, thick * 0.94, long, pick(detail, 14, 8, 6)),
      {
        at: along(a, b, 0.5),
        turn: [0, 0, -Math.atan2(b[0] - a[0], b[1] - a[1])],
        colour: index % 2 ? '#a5814f' : '#b8935d',
        vary: 0.06,
      },
    );
  }
}

/** Painted waves cut from boards, which run along both sides of the pool. */
function waves(
  part: Part,
  z: number,
  high: number,
  colour: string,
  shift: number,
  detail: Detail,
): void {
  for (const back of [false, true]) {
    const face = back ? -0.03 : 0.03;
    // The board, and then a band of foam that follows its curling top edge.
    const strip = (from: number, to: number, out: number) =>
      sheet(
        pick(detail, 120, 60, 24),
        1,
        (u, v) => {
          const x = (u - 0.5) * 12.6;
          const roll = (((x * 0.55 + shift) % 1) + 1) % 1;
          const crest = roll < 0.75 ? (roll / 0.75) ** 1.7 : 1 - (roll - 0.75) / 0.25;
          const top = high - 0.35 + crest * 0.35;
          const y = from < 0 ? top + from + v * (to - from) : 0.1 + v * top;
          return [x + (y / high) * crest * 0.14, y, z + face * out];
        },
        back,
      );
    part.add('gloss', strip(0, 0, 1), { colour });
    if (detail < 2) part.add('gloss', strip(-0.02, 0.12, 1.3), { colour: PAINT.white });
  }
}

function base(detail: Detail): Part {
  const part = new Part();
  // A sandy island round a painted lagoon.
  part.add('matte', new CylinderGeometry(1, 1.03, 0.12, pick(detail, 64, 32, 16)), {
    at: [0, 0.05, 0],
    size: [8.0, 1, 5.0],
    colour: '#ecd6a0',
  });
  part.add('glass', new CylinderGeometry(1, 1, 0.05, pick(detail, 64, 32, 16)), {
    at: [0, 0.1, 0],
    size: [7.0, 1, 1.9],
    colour: '#35a7bd',
  });
  for (const side of [-1, 1]) {
    const z = side * LEG;
    const top: Point = [0, AXLE, z];
    for (const end of [-1, 1]) {
      trunk(part, [end * 3.4, 0.05, z], top, detail);
      if (detail < 2) {
        for (let light = 1; light < 11; light++) {
          const [x, y] = along([end * 3.4, 0.05, z], top, light / 11);
          spark(part, [x, y, z + side * 0.27], 0.065, detail);
        }
        fern(part, [end * 3.7, 0.1, side * 2.75], 0.55, detail);
      }
    }
    bar(part, 'wood', [-1.75, 3.6, z], [1.75, 3.6, z], 0.13, '#8a673b', detail);
    drum(part, 'gloss', [0, AXLE, side * (LEG + 0.12)], 0.55, 0.5, FRUIT.teal, detail);
    hoop(part, 'gold', [0, AXLE, side * (LEG + 0.38)], 0.55, 0.06, PAINT.gold, detail);
    hibiscus(
      part,
      [0, AXLE, side * (LEG + 0.42)],
      [side * (Math.PI / 2), 0, 0],
      0.5,
      FRUIT.coral,
      detail,
    );
    // Leaves sprout over the axle, and only outwards, away from the arms.
    around(
      pick(detail, 13, 9, 6),
      (angle, index) => {
        const lean = angle / 2 - Math.PI / 2;
        frond(
          part,
          {
            at: [0, AXLE + 0.45, z + side * 0.05],
            turn: side > 0 ? lean : lean + Math.PI,
            length: 2.1 + (index % 3) * 0.3,
            width: 0.72,
            rise: index % 2 ? 1.35 : 0.8,
            droop: index % 2 ? 0.9 : 1.35,
            colour: index % 2 ? LEAF.light : LEAF.mid,
            fingers: 8,
          },
          detail,
        );
      },
      0.5,
    );
    if (detail < 2)
      for (const x of [-0.24, 0.05, 0.3])
        part.add('gloss', blob(detail, 12), {
          at: [x, AXLE + 0.42, z + side * 0.42],
          size: 0.17,
          colour: '#6d4526',
        });
    waves(part, side * 1.98, 0.95, FRUIT.teal, side * 0.3, detail);
    waves(part, side * 2.1, 0.7, '#5cc3c4', side * 0.3 + 0.5, detail);
  }

  // The jetty, level with the front floor of the boat.
  planks(part, [0, TOP, 2.95], [4.6, 1.6], PAINT.pine, detail);
  for (const x of [-2.1, 0, 2.1])
    for (const z of [2.3, 3.6]) {
      beam(part, [x, 0, z], [x, TOP - 0.06, z], 0.17, PAINT.darkOak);
    }
  for (const x of [-1.5, 1.5]) {
    steps(part, { x, front: 5.25, back: 3.75, width: 1.5, top: TOP }, PAINT.pine, detail);
    railings(
      part,
      [-0.8, 0.8].map(
        (side) =>
          [
            [x + side, 0.05, 5.2],
            [x + side, TOP, 3.75],
          ] as [Point, Point],
      ),
      detail,
    );
  }
  railings(
    part,
    [
      [
        [-0.7, TOP, 3.72],
        [0.7, TOP, 3.72],
      ],
    ],
    detail,
  );
  surroundings(
    part,
    { halfWidth: 8.7, halfDepth: 5.7, entrance: -1.5, exit: 1.5, until: 5.25 },
    detail,
  );

  palm(part, [-7.6, 0.05, -4.3], 5.2, [0.9, 0, 0.3], detail);
  palm(part, [7.5, 0.05, -4.4], 6.0, [-0.8, 0, 0.2], detail);
  palm(part, [6.4, 0.05, -4.8], 4.2, [0.5, 0, 0], detail);

  // The name, on a surfboard.
  part.add('gloss', blob(detail, 40), {
    at: [-5.6, 1.85, 5.45],
    size: [2.5, 0.52, 0.09],
    colour: FRUIT.coral,
  });
  part.add('gloss', blob(detail, 40), {
    at: [-5.6, 1.85, 5.475],
    size: [2.34, 0.42, 0.09],
    colour: FRUIT.flesh,
  });
  lettering(
    part,
    'BANANA BOAT',
    { at: [-5.6, 1.85, 5.58], height: 0.34, colour: FRUIT.teal, material: 'gloss' },
    detail,
  );
  for (const x of [-6.9, -4.3]) beam(part, [x, 0, 5.36], [x, 1.8, 5.36], 0.13, PAINT.oak);
  if (detail < 2) {
    for (let index = 0; index < 13; index++) {
      const x = (index / 12 - 0.5) * 4.4;
      bulb(part, [-5.6 + x, 1.85 + 0.54 * Math.sqrt(1 - (x / 2.5) ** 2), 5.47], 0.045, 1);
    }
    toucan(part, [-6.7, 2.3, 5.42], 2.7, 0.8, detail);
    hibiscus(part, [-3.5, 2.05, 5.5], [Math.PI / 2, 0, 0], 0.24, '#e0457b', detail);
  }

  // A beach on the right: a striped sunshade, surfboards, barrels and crates of fruit.
  const [ux, uz] = [6.7, 3.7];
  bar(part, 'gloss', [ux, 0, uz], [ux + 0.2, 2.5, uz], 0.05, PAINT.white, detail);
  for (let panel = 0; panel < 10; panel++) {
    part.add(
      'cloth',
      sheet(pick(detail, 4, 2, 1), pick(detail, 5, 3, 1), (u, v) => {
        const angle = ((panel + u) / 10) * Math.PI * 2;
        return [
          ux + 0.2 + Math.sin(angle) * v * 1.45,
          2.62 - v ** 2 * 0.55,
          uz + Math.cos(angle) * v * 1.45,
        ];
      }),
      { colour: panel % 2 ? PAINT.white : FRUIT.coral },
    );
  }
  for (const [x, z, colour, stripe] of [
    [8.0, 1.3, FRUIT.teal, FRUIT.peel],
    [8.15, 0.5, '#e0457b', PAINT.white],
    [8.0, -0.3, FRUIT.peel, FRUIT.coral],
  ] as const) {
    part.add('gloss', blob(detail, 26), {
      at: [x, 1.15, z],
      turn: [0, 0, 0.12],
      size: [0.07, 1.2, 0.32],
      colour,
    });
    part.add('gloss', blob(detail, 20), {
      at: [x - 0.02, 1.15, z],
      turn: [0, 0, 0.12],
      size: [0.072, 1.1, 0.08],
      colour: stripe,
    });
  }
  barrel(part, [4.6, 0.1, 4.2], 0.95, detail);
  barrel(part, [5.2, 0.1, 4.75], 0.8, detail);
  part.add('wood', rounded([0.95, 0.5, 0.7], 0.03, detail), {
    at: [-7.7, 0.35, 3.6],
    turn: [0, 0.3, 0],
    colour: PAINT.oak,
  });
  if (detail < 2) {
    for (let index = 0; index < 7; index++) {
      const x = -8.0 + index * 0.1;
      part.add(
        'gloss',
        tube(
          [
            [x, 0.62, 3.35],
            [x - 0.02, 0.76, 3.55],
            [x, 0.74, 3.8],
            [x + 0.04, 0.62, 3.92],
          ],
          0.055,
          1,
        ),
        { colour: index % 3 ? FRUIT.peel : FRUIT.green },
      );
    }
    monkey(part, [7.4, 0.15, 3.3], Math.PI - 0.5, 0.9, detail, '#e0457b');
    for (const [x, z, size] of [
      [-5.0, 4.0, 0.7],
      [-7.9, 1.2, 0.8],
      [-7.6, -1.9, 0.9],
      [7.7, -2.2, 0.85],
      [-4.9, -4.2, 0.7],
    ] as const) {
      fern(part, [x, 0.05, z], size, detail);
      hibiscus(
        part,
        [x + 0.25, size * 0.6, z + 0.2],
        [0.4, 0, 0],
        0.17,
        cycle(['#e0457b', FRUIT.coral, '#f2c02e'], Math.round(size * 10)),
        detail,
      );
    }
  }
  for (const side of [-1, 1]) {
    bar(part, 'metal', [side * 8.2, 0, -5.1], [side * 8.2, 2.2, -5.1], 0.05, PAINT.white, detail);
    flag(part, [side * 8.2, 2.1, -5.1], 2.6, side > 0 ? FRUIT.peel : FRUIT.coral, detail);
  }
  return part;
}

export default {
  build: (detail) => ({ static: base(detail), swing: arms(detail), cradle: boat(detail) }),
  shading: 0.55,
} satisfies ModelSource;
