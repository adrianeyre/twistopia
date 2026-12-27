import {
  Color,
  ConeGeometry,
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { PAINT, bar, bulb, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import { cutout, polygon, smooth } from '../kit/buildings.ts';
import { bump, faceted } from '../kit/scenery.ts';
import { lettering } from '../kit/letters.ts';
import { board, definitionFor, lightUp } from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts } from '../kit/part.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import { HALL, canopy, hall, hallOutside, ropes, seatsOf, stageFront } from '../kit/theatre.ts';

type Point = [number, number, number];
type Flat = [number, number];

const { motion } = definitionFor('flight-over-peaks', 'show');

const NAVY = '#1c3a5e';
const SKY = '#4f94c8';
const ORANGE = '#f08a2c';
const CREAM = '#f6efde';
const STEEL = '#b4bec8';
const GOLD = PAINT.gold;
const FRONT = HALL.front + 0.06;
const DECK = 0.7;
/** The back row, and everything behind it, is higher, so that they see over the front row. */
const BACK_DECK = 0.9;
/** Where the higher part begins. */
const STEP = -0.85;
const VIEW = { half: 6, low: 0.9, high: 5.35 } as const;
/** The land is wrapped round a drum this big, which rolls towards the audience. */
const DRUM = 3.4;

const LAMPS: readonly Lamp[] = [
  { at: [-4.4, 4.4, 4.4], colour: '#fff0d4', reach: 6, power: 1.3 },
  { at: [4.4, 4.4, 4.4], colour: '#fff0d4', reach: 6, power: 1.3 },
  { at: [-6.6, 3.6, 0.6], colour: '#ffd9a0', reach: 5, power: 0.9 },
  { at: [6.6, 3.6, 0.6], colour: '#ffd9a0', reach: 5, power: 0.9 },
  { at: [-6.6, 3.4, -3], colour: '#bfe4ff', reach: 4.8, power: 0.9 },
  { at: [6.6, 3.4, -3], colour: '#bfe4ff', reach: 4.8, power: 0.9 },
  { at: [0, 4.6, -2.6], colour: '#d4ecff', reach: 5.6, power: 0.9 },
];
const AMBIENT = '#a4aab6';
const lit = (part: Part, at: Point): Part => lightUp(part, LAMPS, AMBIENT, at);
/** Outdoors, as far as anybody can tell: the same light wherever something flies. */
const airy = (part: Part): Part =>
  lightUp(part, [{ at: [2.4, 4.5, 3.4], colour: '#fff4dc', reach: 12, power: 0.3 }], '#dde1ea');

/** How high the land stands above the drum. It is the same again after a whole turn. */
function land(x: number, angle: number): number {
  const [s, c] = [Math.sin(angle), Math.cos(angle)];
  const middle = 0.7 * Math.sin(angle * 2 + 0.6) + 0.35 * Math.sin(angle * 5);
  const away = Math.min(1, Math.abs(x - middle) / 3.2);
  const rough =
    0.5 +
    0.24 * Math.sin(angle * 7 + x * 1.1) +
    0.2 * Math.sin(angle * 11 - x * 2.3 + 1) +
    0.18 * bump(x * 1.7, s * 4, c * 4);
  const ridge = Math.max(0, rough) * 1.35;
  return Math.min(1.2, 0.03 + away ** 1.5 * ridge + 0.03 * bump(x * 3, s * 9, c * 9));
}

const onDrum = (x: number, angle: number, up: number): Point => [
  x,
  (DRUM + up) * Math.cos(angle),
  (DRUM + up) * Math.sin(angle),
];

/** Mountains, forests and a river, with villages between them, all the way round a drum. */
function world(detail: Detail): Part {
  const part = new Part();
  const [across, around] = [pick(detail, 56, 30, 12), pick(detail, 120, 60, 26)];
  const paint = (x: number, y: number, z: number, normal: Vector3): Color => {
    const radius = Math.hypot(y, z);
    const high = radius - DRUM;
    const steep = 1 - Math.abs((normal.y * y + normal.z * z) / radius);
    const angle = Math.atan2(z, y);
    const noise = bump(x * 4, y * 4, z * 4);
    if (high < 0.075) return new Color('#3f8fc4');
    if (high > 0.66 + 0.1 * noise && steep < 0.62) return new Color('#fbfdff');
    if (high > 0.42 + 0.08 * noise || steep > 0.5)
      return new Color('#8b8580').multiplyScalar(0.9 + 0.2 * noise);
    // It is summer on one side of the world and autumn on the other.
    const autumn = Math.max(0, Math.sin(angle)) ** 0.6;
    return new Color(noise > 0.15 ? '#6fa24a' : '#88b558').lerp(
      new Color(noise > 0.15 ? '#c2823a' : '#d8a94a'),
      autumn * 0.7,
    );
  };
  part.add(
    'matte',
    faceted(
      sheet(
        across,
        around,
        (u, v) => {
          const x = (u - 0.5) * 14;
          const angle = v * Math.PI * 2;
          return onDrum(x, angle, land(x, angle));
        },
        true,
      ),
    ),
    { colour: paint },
  );
  const plant = (x: number, angle: number, build: (thing: Part) => void, size = 1, turn = 0) => {
    const thing = new Part();
    build(thing);
    const turned = new Part();
    turned.join(thing, { turn: [0, turn, 0] });
    part.join(turned, { at: onDrum(x, angle, land(x, angle) - 0.01), turn: [angle, 0, 0], size });
  };
  // Pine woods on the lower slopes.
  for (let tree = 0; tree < pick(detail, 520, 200, 50); tree++) {
    const angle = tree * 2.399963;
    const x = -6.6 + ((tree * 0.7548777) % 1) * 13.2;
    const high = land(x, angle);
    if (high < 0.1 || high > 0.52) continue;
    const size = 0.12 + 0.07 * ((tree * 0.618) % 1);
    part.add('leaf', new ConeGeometry(size * 0.42, size * 1.5, pick(detail, 5, 4, 3), 1), {
      at: onDrum(x, angle, high + size * 0.65),
      turn: [angle, 0, 0],
      colour: Math.sin(angle) > 0.4 && tree % 3 ? '#c26a2c' : tree % 2 ? '#2f6a3c' : '#3c7a44',
    });
  }
  const house = (wall: string, tiles: string) => (thing: Part) => {
    thing.box('matte', [0.17, 0.11, 0.12], { at: [0, 0.055, 0], colour: wall });
    thing.add('matte', new CylinderGeometry(0.105, 0.105, 0.2, 3), {
      at: [0, 0.145, 0],
      turn: [0, 0, Math.PI / 2],
      size: [0.72, 1, 1],
      colour: tiles,
    });
  };
  if (detail < 2)
    for (const centre of [0.5, 2.35, 4.4]) {
      // A village beside the water, round a church with a spire.
      for (let home = 0; home < 13; home++) {
        const angle = centre + 0.16 * Math.sin(home * 2.4) * Math.sqrt(home / 6);
        const x = 1.3 * Math.sin(centre * 3) + 0.7 * Math.cos(home * 2.4) * Math.sqrt(home / 6);
        if (land(x, angle) < 0.08) continue;
        plant(
          x,
          angle,
          house(home % 3 ? CREAM : '#ecd9b8', home % 2 ? '#b5452f' : '#8a4a34'),
          1,
          home,
        );
      }
      plant(1.3 * Math.sin(centre * 3) + 0.1, centre, (thing) => {
        thing.box('matte', [0.13, 0.17, 0.26], { at: [0, 0.085, 0], colour: '#f8f3e6' });
        thing.box('matte', [0.1, 0.36, 0.1], { at: [0, 0.18, 0.16], colour: '#f8f3e6' });
        thing.add('matte', new ConeGeometry(0.085, 0.26, 4), {
          at: [0, 0.48, 0.16],
          turn: [0, Math.PI / 4, 0],
          colour: '#3f6f78',
        });
      });
    }
  // A castle on a crag, and boats on the water.
  if (detail < 2) {
    plant(
      -1.75,
      3.35,
      (thing) => {
        thing.box('matte', [0.5, 0.26, 0.36], { at: [0, 0.13, 0], colour: '#ded6c6' });
        for (const [x, z, high] of [
          [-0.25, -0.18, 0.46],
          [0.25, -0.18, 0.52],
          [-0.25, 0.18, 0.4],
          [0.25, 0.18, 0.44],
          [0.02, 0, 0.78],
        ] as const) {
          thing.add('matte', new CylinderGeometry(0.075, 0.08, high, 9), {
            at: [x, high / 2, z],
            colour: '#efe8d8',
          });
          thing.add('matte', new ConeGeometry(0.105, 0.24, 9), {
            at: [x, high + 0.12, z],
            colour: '#3a5f98',
          });
        }
      },
      1.15,
    );
    for (let boat = 0; boat < 9; boat++) {
      const angle = boat * 0.7;
      const x = 0.7 * Math.sin(angle * 2 + 0.6) + 0.35 * Math.sin(angle * 5);
      plant(
        x,
        angle,
        (thing) => {
          thing.box('matte', [0.05, 0.025, 0.14], { at: [0, 0.03, 0], colour: '#8a4a34' });
          thing.add(
            'matte',
            cutout(
              polygon([
                [0, 0],
                [0.09, 0],
                [0, 0.17],
              ]),
              0.006,
              detail,
            ),
            {
              at: [0, 0.05, 0],
              turn: [0, -Math.PI / 2, 0],
              colour: '#ffffff',
            },
          );
        },
        1,
        boat,
      );
    }
  }
  return lightUp(part, [], '#e4e6ec');
}

/** A red and cream biplane that flies towards +Z. Its propeller is another part. */
function aeroplane(part: Part, detail: Detail): void {
  const cell = pick(detail, 0.034, 0.055, 0.1);
  const body = blend(
    0.05,
    limb([0, 0, 0.55], [0, 0, 0.1], 0.135, 0.15),
    limb([0, 0, 0.1], [0, 0.05, -0.82], 0.145, 0.045),
  );
  part.add(
    'gloss',
    sculpt(body, [-0.22, -0.2, -0.95], [0.22, 0.22, 0.75], cell, (_x, _y, z) =>
      z > 0.5 ? CREAM : Math.abs(z + 0.45) < 0.06 ? CREAM : '#d23c2e',
    ),
  );
  part.add('metal', new CylinderGeometry(0.11, 0.13, 0.08, pick(detail, 18, 10, 6)), {
    at: [0, 0, 0.67],
    turn: [Math.PI / 2, 0, 0],
    colour: '#5a626c',
  });
  const wing = (y: number, half: number) => {
    part.add('gloss', rounded([half * 2, 0.035, 0.34], 0.016, detail), {
      at: [0, y, 0.24],
      colour: '#d23c2e',
    });
    if (detail < 2)
      for (const side of [-1, 1])
        for (const share of [0.55, 0.85])
          part.add('gloss', rounded([half * 0.12, 0.038, 0.345], 0.016, detail), {
            at: [side * half * share, y, 0.24],
            colour: CREAM,
          });
  };
  wing(0.3, 0.98);
  wing(-0.1, 0.86);
  for (const side of [-1, 1]) {
    for (const z of [0.12, 0.36])
      bar(part, 'wood', [side * 0.68, -0.1, z], [side * 0.72, 0.3, z], 0.014, '#c79a62', detail);
    bar(part, 'metal', [side * 0.1, 0.12, 0.3], [side * 0.22, 0.3, 0.3], 0.012, STEEL, detail);
    // Wheels on struts.
    bar(part, 'metal', [side * 0.09, -0.08, 0.34], [side * 0.2, -0.3, 0.4], 0.016, STEEL, detail);
    part.add('matte', new TorusGeometry(0.075, 0.03, 8, pick(detail, 18, 10, 6)), {
      at: [side * 0.22, -0.31, 0.4],
      turn: [0, Math.PI / 2, 0],
      colour: '#22242a',
    });
  }
  part.add('gloss', rounded([0.62, 0.025, 0.2], 0.011, detail), {
    at: [0, 0.07, -0.76],
    colour: '#d23c2e',
  });
  part.add(
    'gloss',
    cutout(
      smooth([
        [0.14, 0],
        [-0.1, 0],
        [-0.13, 0.26],
        [0.0, 0.28],
      ]),
      0.025,
      detail,
      3,
    ),
    {
      at: [0.0125, 0.06, -0.78],
      turn: [0, -Math.PI / 2, 0],
      colour: CREAM,
    },
  );
  // Somebody in goggles and a flying scarf.
  part.add('matte', new SphereGeometry(0.075, pick(detail, 16, 10, 6), pick(detail, 12, 8, 5)), {
    at: [0, 0.24, -0.08],
    colour: '#7a4a2c',
  });
  if (detail === 2) return;
  part.add('matte', new SphereGeometry(0.058, 12, 9), {
    at: [0, 0.232, -0.052],
    colour: '#e6b490',
  });
  for (const side of [-1, 1])
    part.add('gloss', new SphereGeometry(0.02, 10, 7), {
      at: [side * 0.024, 0.248, 0.0],
      colour: '#bfe4ff',
    });
  part.add(
    'cloth',
    tube(
      [
        [0, 0.17, -0.1],
        [0.03, 0.19, -0.26],
        [-0.03, 0.2, -0.42],
        [0.04, 0.17, -0.56],
      ],
      0.022,
      detail,
    ),
    { colour: '#ffffff' },
  );
}

function propeller(part: Part, detail: Detail): void {
  for (const side of [-1, 1])
    part.add('wood', rounded([0.07, 0.4, 0.022], 0.01, detail), {
      at: [0, side * 0.2, 0],
      turn: [0, side * 0.4, 0],
      colour: '#b98a52',
    });
  part.add('metal', new SphereGeometry(0.055, pick(detail, 14, 9, 6), pick(detail, 10, 7, 5)), {
    at: [0, 0, 0.02],
    size: [1, 1, 1.4],
    colour: STEEL,
  });
}

/** Low peaks painted one behind another, the farther the paler. */
function distance(
  part: Part,
  z: number,
  low: number,
  rise: number,
  seed: number,
  colour: string,
  detail: Detail,
) {
  const points: Flat[] = [
    [7.4, 0],
    [-7.4, 0],
  ];
  const count = pick(detail, 34, 34, 17);
  for (let point = 0; point <= count; point++) {
    const x = -7.4 + (point / count) * 14.8;
    const jag = Math.abs(((point * 0.618 + seed) % 1) - 0.5) * 2;
    points.push([
      x,
      low + rise * (0.35 + 0.65 * Math.abs(Math.sin(x * 0.9 + seed))) * (0.6 + 0.4 * jag),
    ]);
  }
  part.add('glow', cutout(polygon(points), 0.01, detail, 1), { at: [0, 0, z], colour });
}

function inside(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.6, 1.2, 3);
  hall(
    part,
    motion,
    {
      walls: '#345878',
      panel: '#3f6a90',
      carpet: '#3a4654',
      trim: ORANGE,
      ceiling: '#1c2c44',
      seat: '#c86a24',
    },
    detail,
    { isStepped: false },
  );
  // The deck at the back, and a gangway down each side of the platform.
  const deck = (from: Flat, to: Flat, high: number) => {
    part.box(
      'metal',
      [to[0] - from[0], 0.08, to[1] - from[1]],
      { at: [(from[0] + to[0]) / 2, high - 0.04, (from[1] + to[1]) / 2], colour: '#7c8894' },
      cell,
    );
    part.box(
      'matte',
      [to[0] - from[0] - 0.1, high - 0.18, to[1] - from[1] - 0.1],
      {
        at: [(from[0] + to[0]) / 2, (high - 0.08 + 0.1) / 2, (from[1] + to[1]) / 2],
        colour: '#2c3848',
      },
      cell,
    );
  };
  deck([-8.25, 0.72], [8.25, 2.86], BACK_DECK);
  for (const side of [-1, 1]) {
    const [near, far] = side < 0 ? [-3.7, -2.42] : [2.42, 3.7];
    deck([near, -2.35], [far, STEP], DECK);
    deck([near, STEP], [far, 0.72], BACK_DECK);
    deck([near, STEP - 0.3], [far, STEP], (DECK + BACK_DECK) / 2);
    // Edges in warning stripes.
    const stripes = pick(detail, 20, 10, 0);
    for (let stripe = 0; stripe < stripes; stripe++) {
      const z = -2.33 + ((stripe + 0.5) / stripes) * 3.05;
      part.box('gloss', [0.08, 0.085, 3.0 / stripes], {
        at: [side * 2.44, (z < STEP ? DECK : BACK_DECK) - 0.04, z],
        colour: stripe % 2 ? '#22262c' : '#ffc23c',
      });
    }
    const rail = (points: Point[]) => {
      points.forEach((at, index) => {
        bar(part, 'gloss', at, [at[0], at[1] + 1, at[2]], 0.035, ORANGE, detail);
        const next = points[index + 1];
        if (!next) return;
        for (const y of [0.55, 1])
          bar(
            part,
            'gloss',
            [at[0], at[1] + y, at[2]],
            [next[0], next[1] + y, next[2]],
            0.03,
            ORANGE,
            detail,
          );
      });
    };
    rail([
      [side * 8.2, BACK_DECK, 0.76],
      [side * 6, BACK_DECK, 0.76],
      [side * 3.66, BACK_DECK, 0.76],
      [side * 3.66, DECK, -0.8],
      [side * 3.66, DECK, -2.32],
      [side * 2.5, DECK, -2.32],
    ]);
  }
  // The pit under the platform, with the rams that move it.
  part.box('matte', [4.7, 0.02, 3.2], { at: [0, 0.115, -0.75], colour: '#20262e' });
  for (const x of [-1.2, 1.2])
    for (const z of [-1.4, 0.05])
      part.add('metal', new CylinderGeometry(0.13, 0.16, 0.24, pick(detail, 16, 10, 6), 1, true), {
        at: [x, 0.23, z],
        colour: '#ffc23c',
      });

  stageFront(part, { z: -4.6, half: VIEW.half, low: VIEW.low, high: VIEW.high }, '#26384e', detail);
  // The view is framed like the windscreen of a big aeroplane.
  const middle = (VIEW.low + VIEW.high) / 2;
  for (const side of [-1, 1]) {
    part.add('metal', rounded([0.3, VIEW.high - VIEW.low + 0.5, 0.3], 0.08, detail), {
      at: [side * (VIEW.half + 0.02), middle, -4.52],
      colour: '#8c98a4',
    });
    part.add('metal', rounded([VIEW.half * 2 + 0.3, 0.3, 0.3], 0.08, detail), {
      at: [0, middle + side * ((VIEW.high - VIEW.low) / 2 + 0.08), -4.52],
      colour: '#8c98a4',
    });
    bar(
      part,
      'metal',
      [side * 2.6, VIEW.low, -4.55],
      [side * 2.0, VIEW.high, -4.55],
      0.07,
      '#8c98a4',
      detail,
    );
    if (detail < 2)
      for (let rivet = 0; rivet < 22; rivet++)
        part.add('metal', new SphereGeometry(0.03, 6, 5), {
          at: [-5.8 + rivet * 0.552, middle + side * ((VIEW.high - VIEW.low) / 2 + 0.08), -4.365],
          colour: '#c4ccd4',
        });
  }
  // Dials along the foot of the windscreen, and small lamps between them.
  for (let dial = 0; dial < pick(detail, 13, 13, 0); dial++) {
    const x = -4.8 + dial * 0.8;
    part.add('metal', new TorusGeometry(0.15, 0.025, 6, pick(detail, 20, 12, 8)), {
      at: [x, 0.52, -4.52],
      colour: STEEL,
    });
    part.add('gloss', new CylinderGeometry(0.15, 0.15, 0.04, pick(detail, 20, 12, 8)), {
      at: [x, 0.52, -4.56],
      turn: [Math.PI / 2, 0, 0],
      colour: '#f8f4e6',
    });
    part.box('gloss', [0.018, 0.11, 0.01], {
      at: [x + 0.03 * Math.sin(dial * 1.9), 0.55, -4.53],
      turn: [0, 0, -dial * 1.9],
      colour: '#c0281f',
    });
    if (dial < 12)
      part.add('bulb', new SphereGeometry(0.035, 8, 6), {
        at: [x + 0.4, 0.52, -4.56],
        colour: ['#7cf08a', '#ffc23c', '#ff6a4a'][dial % 3] as string,
      });
  }

  // Old maps, a globe and travel posters fill the foyer.
  for (const [x, colour, peak] of [
    [-3.4, '#f0a24a', '#5b6f94'],
    [3.0, '#8fc8e0', '#46708a'],
  ] as const) {
    part.add('gold', rounded([1.9, 1.35, 0.06], 0.03, detail), {
      at: [x, 2.35, 2.9],
      colour: GOLD,
    });
    part.box('matte', [1.76, 1.21, 0.07], { at: [x, 2.35, 2.905], colour });
    part.add(
      'matte',
      cutout(
        polygon([
          [-0.86, -0.55],
          [0.86, -0.55],
          [0.5, 0.0],
          [0.3, -0.15],
          [-0.1, 0.42],
          [-0.45, -0.05],
          [-0.62, 0.08],
        ]),
        0.01,
        detail,
      ),
      {
        at: [x, 2.35, 2.945],
        colour: peak,
      },
    );
    part.add(
      'matte',
      cutout(
        polygon([
          [-0.1, 0.42],
          [0.06, 0.18],
          [-0.06, 0.24],
          [-0.14, 0.14],
          [-0.27, 0.2],
        ]),
        0.01,
        detail,
      ),
      {
        at: [x, 2.35, 2.955],
        colour: '#ffffff',
      },
    );
  }
  part.add(
    'wood',
    lathe(
      [
        [0, 0],
        [0.32, 0],
        [0.08, 0.14],
        [0.06, 0.8],
        [0.14, 0.9],
        [0, 0.92],
      ],
      pick(detail, 16, 10, 6),
    ),
    {
      at: [-7.4, 0.1, 4.8],
      colour: '#8a5a2c',
    },
  );
  part.add('gloss', new SphereGeometry(0.42, pick(detail, 26, 14, 8), pick(detail, 18, 10, 6)), {
    at: [-7.4, 1.42, 4.8],
    colour: (x, y, z) => (bump(x * 5, y * 5, z * 5) > 0.12 ? '#8fb45c' : '#3f86b8'),
  });
  part.add('gold', new TorusGeometry(0.47, 0.022, 6, pick(detail, 30, 16, 9)), {
    at: [-7.4, 1.42, 4.8],
    turn: [0, 0, 0.4],
    colour: GOLD,
  });
  lightUp(part, LAMPS, AMBIENT);

  // The sky, from deep blue to a warm haze over the far mountains.
  const [above, below] = [new Color('#3f86cc'), new Color('#ffe2bc')];
  part.add(
    'glow',
    sheet(
      pick(detail, 8, 4, 2),
      pick(detail, 14, 8, 4),
      (u, v): Point => [(u - 0.5) * 16, 6 - v * 5.9, -8.48],
      true,
    ),
    {
      colour: (_x, y) =>
        above
          .clone()
          .lerp(below, Math.max(0, Math.min(1, (4.4 - y) / 2.6)) ** 1.3)
          .multiplyScalar(0.86),
    },
  );
  distance(part, -8.45, 1.6, 1.25, 0.3, '#b9c2d8', detail);
  distance(part, -8.43, 1.35, 1.0, 1.7, '#93a4c4', detail);
  distance(part, -8.41, 1.05, 0.75, 3.1, '#7088ac', detail);
  for (const side of [-1, 1])
    part.add(
      'glow',
      sheet(1, 4, (u, v): Point => [side * 7.3, 6 - v * 5.9, -8.5 + u * 3.85], side > 0),
      {
        colour: (_x, y) =>
          above
            .clone()
            .lerp(below, Math.max(0, Math.min(1, (4.4 - y) / 2.6)))
            .multiplyScalar(0.84),
      },
    );
  part.add(
    'glow',
    sheet(1, 1, (u, v): Point => [(u - 0.5) * 16, 5.95, -4.7 - v * 3.8], true),
    { colour: '#3774b2' },
  );
  return part;
}

/** The platform, its seats, and a rail and a console in front of them. */
function platform(detail: Detail): Part {
  const part = new Part();
  const pivot = motion.platforms[0]?.pivot ?? [0, DECK, 0];
  part.add('metal', rounded([4.66, 0.1, 2.85], 0.03, detail), {
    at: [0, -0.05, -0.02],
    colour: '#8c98a4',
  });
  part.add('cloth', rounded([4.5, 0.02, 2.7], 0.008, detail), {
    at: [0, 0.0, -0.02],
    colour: '#4a5664',
  });
  part.add('metal', rounded([4.66, BACK_DECK - DECK, 1.42], 0.03, detail), {
    at: [0, (BACK_DECK - DECK) / 2, 0.695],
    colour: '#8c98a4',
  });
  part.add('cloth', rounded([4.5, 0.02, 1.3], 0.008, detail), {
    at: [0, BACK_DECK - DECK, 0.69],
    colour: '#4a5664',
  });
  for (const x of [-1.2, 1.2])
    for (const z of [-0.72, 0.73])
      part.add('metal', new CylinderGeometry(0.075, 0.075, 0.36, pick(detail, 14, 9, 6)), {
        at: [x, -0.27, z],
        colour: '#d8dee4',
      });
  seatsOf(
    part,
    motion,
    0,
    { seat: ORANGE, trim: '#2c3848' },
    detail,
    pivot as [number, number, number],
  );
  // A console with yokes that nobody needs to hold.
  part.add('gloss', rounded([4.3, 0.5, 0.16], 0.06, detail), {
    at: [0, 0.27, -1.36],
    colour: NAVY,
  });
  part.add('gloss', rounded([4.3, 0.08, 0.3], 0.03, detail), {
    at: [0, 0.54, -1.33],
    turn: [0.35, 0, 0],
    colour: ORANGE,
  });
  if (detail < 2)
    for (let lamp = 0; lamp < 15; lamp++)
      part.add('bulb', new SphereGeometry(0.03, 8, 6), {
        at: [-1.96 + lamp * 0.28, 0.38, -1.27],
        colour: ['#ffc23c', '#7cf08a', '#7cc8ff'][lamp % 3] as string,
      });
  return lit(part, pivot as Point);
}

function bird(
  part: Part,
  { body, head, beak, size }: { body: string; head: string; beak: string; size: number },
  isGoose: boolean,
  detail: Detail,
): void {
  const form = isGoose
    ? blend(
        0.04,
        egg([0, 0, 0], [0.1, 0.1, 0.24]),
        limb([0, 0.02, 0.18], [0, 0.08, 0.5], 0.05, 0.035),
        ball([0, 0.09, 0.54], 0.052),
        limb([0, 0, -0.18], [0, 0.01, -0.34], 0.06, 0.03),
      )
    : blend(
        0.05,
        egg([0, 0, 0], [0.13, 0.12, 0.3]),
        ball([0, 0.06, 0.32], 0.095),
        limb([0, 0, -0.2], [0, 0.0, -0.5], 0.08, 0.05),
        mirrored(limb([0.02, 0, -0.3], [0.13, 0, -0.55], 0.05, 0.03)),
      );
  part.add(
    'gloss',
    sculpt(
      form,
      [-0.22, -0.18, -0.62],
      [0.22, 0.2, 0.64],
      pick(detail, 0.032, 0.05, 0.09),
      (_x, _y, z) => (isGoose ? (z > 0.24 ? head : body) : z > 0.2 || z < -0.38 ? head : body),
    ),
    { size },
  );
  const [y, z] = isGoose ? [0.08, 0.62] : [0.045, 0.44];
  part.add('gloss', new ConeGeometry(isGoose ? 0.03 : 0.045, isGoose ? 0.1 : 0.13, 8), {
    at: [0, y * size, z * size],
    turn: [Math.PI / 2 + (isGoose ? 0 : 0.3), 0, 0],
    size,
    colour: beak,
  });
  if (detail === 2) return;
  for (const side of [-1, 1])
    part.add('gloss', new SphereGeometry(0.014, 7, 5), {
      at: [side * (isGoose ? 0.045 : 0.08) * size, (y + 0.03) * size, (z - 0.07) * size],
      colour: '#14100e',
    });
}

/** A wing with separate feathers at its tip and along its back edge. */
function feathered(
  part: Part,
  side: 1 | -1,
  long: number,
  wide: number,
  colours: Flat | [string, string],
  detail: Detail,
) {
  const count = pick(detail, 11, 7, 3);
  const [near, far] = colours as [string, string];
  part.add(
    'cloth',
    cutout(
      smooth([
        [0, wide * 0.5],
        [side * long * 0.45, wide * 0.62],
        [side * long * 0.8, wide * 0.4],
        [side * long * 0.78, wide * 0.1],
        [side * long * 0.4, 0],
        [0, -wide * 0.2],
      ]),
      0.03,
      detail,
      pick(detail, 4, 2, 1),
    ),
    { turn: [Math.PI / 2, 0, 0], colour: near },
  );
  for (let feather = 0; feather < count; feather++) {
    const share = feather / (count - 1);
    const lean = side * share ** 1.5 * 1.25;
    const size = wide * (0.62 + 0.3 * share);
    part.add('cloth', rounded([wide * 0.2, 0.012, size], 0.005, detail), {
      at: [
        side * long * (0.06 + 0.76 * share) + Math.sin(lean) * size * 0.32,
        -0.02,
        wide * (0.02 + 0.22 * share) - Math.cos(lean) * size * 0.36,
      ],
      turn: [0, -lean, 0],
      colour: feather % 2 ? far : near,
    });
  }
}

function balloon(part: Part, colours: readonly string[], detail: Detail): void {
  const gores = 12;
  const profile = (v: number): Flat => {
    const angle = v * Math.PI * 0.86;
    return [0.62 * Math.sin(angle) * (1 - 0.16 * v ** 3), 0.62 * Math.cos(angle) - 0.18 * v ** 3];
  };
  for (let gore = 0; gore < gores; gore++)
    part.add(
      'cloth',
      sheet(
        pick(detail, 3, 2, 1),
        pick(detail, 14, 8, 5),
        (u, v): Point => {
          const angle = ((gore + u) / gores) * Math.PI * 2;
          const [radius, y] = profile(v);
          const puff = radius * (1 + 0.035 * Math.sin(u * Math.PI));
          return [Math.sin(angle) * puff, 1.15 + y, Math.cos(angle) * puff];
        },
        true,
      ),
      { colour: colours[gore % colours.length] as string },
    );
  part.add('wood', new CylinderGeometry(0.12, 0.1, 0.16, pick(detail, 12, 8, 5)), {
    at: [0, 0.08, 0],
    colour: '#a8743c',
  });
  if (detail < 2)
    for (let rope = 0; rope < 6; rope++) {
      const angle = (rope / 6) * Math.PI * 2;
      bar(
        part,
        'cloth',
        [Math.sin(angle) * 0.11, 0.15, Math.cos(angle) * 0.11],
        [Math.sin(angle) * 0.22, 0.44, Math.cos(angle) * 0.22],
        0.006,
        '#e8dcc0',
        2,
      );
    }
  part.add('bulb', new ConeGeometry(0.035, 0.12, 8), { at: [0, 0.3, 0], colour: '#ffb04a' });
}

/** A mountain with flat faces and a cap of snow, for the roof. */
function mountain(
  part: Part,
  [x, y, z]: Point,
  wide: number,
  high: number,
  seed: number,
  detail: Detail,
) {
  const [round, rows] = [pick(detail, 15, 11, 7), pick(detail, 9, 6, 4)];
  part.add(
    'matte',
    faceted(
      sheet(
        round,
        rows,
        (u, v): Point => {
          const angle = u * Math.PI * 2;
          const rough =
            1 +
            0.26 * Math.sin(angle * 3 + seed + v * 2) +
            0.14 * Math.sin(angle * 5 - seed + v * 6);
          const out = v ** 0.9 * wide * (v === 0 ? 0 : rough);
          return [
            Math.sin(angle) * out,
            high * (1 - v) +
              (v > 0 && v < 1 ? 0.1 * high * Math.sin(angle * 4 + v * 9 + seed) * v : 0),
            Math.cos(angle) * out * 0.72,
          ];
        },
        true,
      ),
    ),
    {
      at: [x, y, z],
      colour: (px, py, pz, normal) => {
        const line = high * 0.6 + 0.3 * Math.sin(px * 3 + pz * 2 + seed);
        return new Color(py - y > line ? '#fbfdff' : normal.x > 0 ? '#8292a6' : '#6c7c92');
      },
    },
  );
}

function outside(detail: Detail): Part {
  const part = new Part();
  hallOutside(
    part,
    {
      wall: SKY,
      trim: CREAM,
      paving: '#aeb4b8',
      cloth: '#c8602a',
      fence: [NAVY, ORANGE],
    },
    detail,
  );
  // A painted range runs along the foot of the front, under clouds that stand out from the wall.
  const range = (
    z: number,
    low: number,
    rise: number,
    seed: number,
    colour: string,
    snow?: string,
  ) => {
    const points: Flat[] = [
      [8.3, 0.5],
      [-8.3, 0.5],
    ];
    for (let point = 0; point <= 16; point++) {
      const x = -8.3 + (point / 16) * 16.6;
      const isPeak = point % 2 === 1;
      const top = low + rise * (isPeak ? 0.75 + 0.25 * Math.sin(point * 1.9 + seed) : 0.18);
      points.push([x, top]);
      if (isPeak && snow && detail < 2 && !HALL.doors.some((door) => Math.abs(x - door) < 1.1))
        part.add(
          'gloss',
          cutout(
            polygon([
              [-0.3, -0.42],
              [-0.12, -0.3],
              [0, -0.44],
              [0.14, -0.28],
              [0.3, -0.42],
              [0, 0],
            ]),
            0.03,
            detail,
          ),
          {
            at: [x, top, FRONT + z + 0.09],
            size: 1.05,
            colour: snow,
          },
        );
    }
    const shape = polygon(points);
    for (const door of HALL.doors)
      shape.holes.push(
        polygon([
          [door - 1.12, 0.501],
          [door - 1.12, 2.98],
          [door + 1.12, 2.98],
          [door + 1.12, 0.501],
        ]),
      );
    part.add('gloss', cutout(shape, 0.08, detail, 1), { at: [0, 0, FRONT + z], colour });
  };
  range(0.02, 3.15, 1.75, 0.5, '#7d9cc4', '#ffffff');
  range(0.13, 3.05, 0.75, 2.2, '#46688f');
  for (const [x, y, size] of [
    [-6.6, 5.35, 1.1],
    [-3.6, 5.0, 0.8],
    [3.4, 5.1, 0.85],
    [6.5, 5.3, 1.15],
  ] as const)
    for (const [cx, cy, radius] of [
      [-0.62, 0, 0.3],
      [-0.22, 0.14, 0.42],
      [0.28, 0.1, 0.38],
      [0.68, -0.02, 0.26],
    ] as const)
      part.add(
        'gloss',
        new SphereGeometry(radius * size, pick(detail, 18, 11, 7), pick(detail, 12, 8, 5)),
        {
          at: [x + cx * size, y + cy * size, FRONT + 0.1],
          size: [1, 0.85, 0.4],
          colour: '#ffffff',
        },
      );

  // Real peaks stand on the roof, with the name in front of them and an aeroplane flying out.
  part.box('matte', [16.9, 0.12, 13.9], { at: [0, 6.42, -1.7], colour: '#6c7c92' }, 3);
  for (const [x, z, wide, high, seed] of [
    [-4.6, -1.6, 3.5, 3.6, 0.4],
    [0.4, -4.4, 3.9, 4.0, 1.9],
    [4.9, -1.2, 3.3, 3.3, 3.2],
    [-5.6, -5.9, 2.7, 2.6, 4.4],
    [5.7, -5.7, 2.6, 2.7, 5.6],
    [0.0, 0.6, 2.7, 2.1, 0.9],
    [-6.9, 2.6, 1.6, 1.5, 2.7],
    [6.9, 2.5, 1.6, 1.6, 1.2],
  ] as const)
    mountain(part, [x, 6.4, z], wide, high, seed, detail);
  board(
    part,
    [0, 6.75, FRONT + 0.32],
    [11.6, 1.05],
    NAVY,
    detail,
    lettering(
      'FLIGHT OVER PEAKS',
      { high: 0.7, stroke: 0.18, deep: 0.1, colour: '#ffd25a', material: 'gloss' },
      detail,
    ),
  );
  if (detail < 2)
    for (let lamp = 0; lamp < 20; lamp++)
      for (const y of [6.17, 7.33]) bulb(part, [-5.7 + lamp * 0.6, y, FRONT + 0.38], 0.06, detail);
  const plane = new Part();
  aeroplane(plane, detail);
  part.join(plane, { at: [0, 8.35, 5.48], size: 2.6 });
  for (const side of [-1, 1])
    bar(part, 'metal', [side * 0.35, 7.2, 5.2], [side * 0.2, 8.1, 5.3], 0.07, STEEL, detail);
  canopy(part, { y: 3.55, wide: 6.6, deep: 1.5, colour: NAVY, trim: ORANGE }, detail);

  // The ticket office is a little control tower.
  const z = 6.25;
  part.add('gloss', new CylinderGeometry(0.62, 0.8, 1.1, 8), { at: [0, 0.6, z], colour: CREAM });
  part.add('gloss', new CylinderGeometry(0.82, 0.82, 0.1, 8), { at: [0, 1.18, z], colour: ORANGE });
  part.add('bulb', new CylinderGeometry(0.86, 0.66, 0.85, 8), {
    at: [0, 1.65, z],
    colour: '#d4f0ff',
  });
  for (let post = 0; post < 8; post++) {
    const angle = ((post + 0.5) / 8) * Math.PI * 2 - Math.PI / 8;
    bar(
      part,
      'gloss',
      [Math.sin(angle) * 0.67, 1.22, z + Math.cos(angle) * 0.67],
      [Math.sin(angle) * 0.88, 2.08, z + Math.cos(angle) * 0.88],
      0.035,
      NAVY,
      detail,
    );
  }
  part.add('gloss', new CylinderGeometry(0.98, 0.98, 0.14, 8), { at: [0, 2.14, z], colour: NAVY });
  bar(part, 'metal', [0, 2.2, z], [0, 2.95, z], 0.02, STEEL, detail);
  part.add('bulb', new SphereGeometry(0.06, 10, 7), { at: [0, 2.98, z], colour: '#ff6a4a' });
  for (const side of [-1, 1]) {
    ropes(
      part,
      [
        [side * 3, 0.08, 6.0],
        [side * 3, 0.08, 7.4],
        [side * 3, 0.08, 8.6],
      ],
      ORANGE,
      detail,
    );
    // A windsock on a pole at each corner, and suitcases waiting beneath it.
    bar(part, 'gloss', [side * 7.9, 0, 7.9], [side * 7.9, 4.2, 7.9], 0.05, CREAM, detail);
    for (let band = 0; band < 5; band++) {
      const at = (along: number): Point => [
        side * 7.9 - along,
        4.05 - 0.035 * (along * 2) ** 2,
        7.9,
      ];
      const [from, to] = [at(0.06 + band * 0.26), at(0.06 + (band + 1) * 0.26)];
      const wide = 0.2 - band * 0.022;
      part.add('cloth', new CylinderGeometry(wide - 0.022, wide, 0.27, pick(detail, 14, 9, 6), 1), {
        at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 7.9],
        turn: [0, 0, Math.PI / 2 + Math.atan2(from[1] - to[1], from[0] - to[0])],
        colour: band % 2 ? CREAM : ORANGE,
      });
    }
    for (const [x, y, size, colour, turn] of [
      [7.2, 0.08, 1, '#8a4f2c', 0.3],
      [7.25, 0.68, 0.8, '#3f7a68', -0.2],
      [6.4, 0.08, 0.8, '#b5452f', -0.5],
    ] as const) {
      const bag = new Part();
      bag.add('gloss', rounded([0.95, 0.6, 0.32], 0.07, detail), { at: [0, 0.3, 0], colour });
      for (const strap of [-0.28, 0.28])
        bag.box('gloss', [0.07, 0.62, 0.34], { at: [strap, 0.3, 0], colour: '#d8b27a' });
      bag.add('gold', new TorusGeometry(0.1, 0.02, 6, 12, Math.PI), {
        at: [0, 0.6, 0],
        colour: GOLD,
      });
      part.join(bag, { at: [side * x, y, 6.7], turn: [0, side * turn, 0], size });
    }
  }
  return part;
}

function build(detail: Detail): Parts {
  const make = (paint: (part: Part) => void): Part => {
    const part = new Part();
    paint(part);
    return part;
  };
  const wing = (side: 1 | -1, long: number, wide: number, colours: [string, string]) =>
    airy(make((part) => feathered(part, side, long, wide, colours, detail)));
  const large = new Part();
  large.join(
    make((part) => propeller(part, detail)),
    { size: 2.6 },
  );
  return {
    static: outside(detail),
    propeller: large,
    inside: inside(detail),
    'inside-platform': platform(detail),
    'inside-world': world(detail),
    'inside-sun': make((part) => {
      for (const [radius, colour, z] of [
        [0.62, '#ffedc4', 0],
        [0.42, '#fff8e4', 0.012],
      ] as const)
        part.add('glow', new CylinderGeometry(radius, radius, 0.01, pick(detail, 32, 18, 10)), {
          at: [0, 0, z],
          turn: [Math.PI / 2, 0, 0],
          colour,
        });
    }),
    'inside-cloud': airy(
      make((part) => {
        for (const [x, y, z, radius] of [
          [-0.75, -0.02, 0, 0.3],
          [-0.32, 0.12, 0.1, 0.42],
          [0.18, 0.16, -0.08, 0.46],
          [0.6, 0.04, 0.06, 0.36],
          [0.95, -0.06, 0, 0.22],
        ] as const)
          part.add(
            'matte',
            new SphereGeometry(radius, pick(detail, 18, 11, 7), pick(detail, 12, 8, 5)),
            {
              at: [x, y, z],
              size: [1.1, 0.72, 0.85],
              colour: '#ffffff',
            },
          );
      }),
    ),
    'inside-balloon-red': airy(
      make((part) => balloon(part, ['#e2453a', '#ffd25a', CREAM], detail)),
    ),
    'inside-balloon-blue': airy(make((part) => balloon(part, ['#2f6fc0', CREAM], detail))),
    'inside-eagle': airy(
      make((part) =>
        bird(
          part,
          { body: '#5a3f28', head: '#fbf6ea', beak: '#f2b22c', size: 1.15 },
          false,
          detail,
        ),
      ),
    ),
    'inside-eagle-wing-left': wing(-1, 1.15, 0.42, ['#6a4a2e', '#3f2c1c']),
    'inside-eagle-wing-right': wing(1, 1.15, 0.42, ['#6a4a2e', '#3f2c1c']),
    'inside-goose': airy(
      make((part) =>
        bird(part, { body: '#c9c3b8', head: '#2c2c30', beak: '#2c2c30', size: 0.62 }, true, detail),
      ),
    ),
    'inside-goose-wing-left': wing(-1, 0.46, 0.17, ['#a8a094', '#5c564e']),
    'inside-goose-wing-right': wing(1, 0.46, 0.17, ['#a8a094', '#5c564e']),
    'inside-plane': airy(make((part) => aeroplane(part, detail))),
    'inside-propeller': airy(make((part) => propeller(part, detail))),
  };
}

export default { build, shading: 0.55 } satisfies ModelSource;
