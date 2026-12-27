import { CylinderGeometry, SphereGeometry } from 'three';
import trail from '../../../src/simulation/content/rides/canoe-trail.json' with { type: 'json' };
import { cutout, smooth, soft } from '../kit/buildings.ts';
import { PAINT, archway, bar, beam, lantern, planks, sheet, tube } from '../kit/fairground.ts';
import { fern, heightOf, land, rock, scatter, tree, tufts } from '../kit/landscape.ts';
import type { Ground } from '../kit/landscape.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { BARK, gable, log, platform } from '../kit/rustic.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';
import { boulder } from '../kit/scenery.ts';
import { foamParts, surface, waterfall, waterway } from '../kit/waterways.ts';
import {
  awayFrom,
  eyes,
  fence,
  gunwale,
  hullOf,
  lilies,
  pane,
  rushes,
  sign,
  sinew,
  widened,
} from '../kit/waterways-rides.ts';
import type { Hull, Point } from '../kit/waterways-rides.ts';

const HALF = [17.85, 11.85] as const;
const [WAY_IN, WAY_OUT] = [-10.5, -1.5];
const LEVEL = 0.5;
const DECK = 0.85;
const POND = { x: -9.8, z: -4.5, radius: 2.5, level: LEVEL } as const;
const LODGE = [-8.45, -3.2] as const;
const BRIDGE = { x: 7.6, z: -5.6, floor: 3.0, long: 7.2, deep: 2.8 } as const;
const CABIN = { x: 2.7, z: -5.2 } as const;
const CAMP = { x: 1.2, z: 3.8 } as const;
const MOOSE: Point = [11.7, 0, -2.4];

const GROUND: Ground = {
  half: HALF,
  bank: 0.38,
  rough: 0.14,
  margin: 0.4,
  hills: [
    { x: 3.6, z: BRIDGE.z, radius: 3.4, height: 1.0 },
    { x: 11.7, z: BRIDGE.z, radius: 3.2, height: 1.0 },
    { x: -4.6, z: -5.2, radius: 3, height: 0.7 },
  ],
  pools: [POND],
  level: [
    { x: -6, z: 11.1, width: 22, depth: 2.6, y: 0.06 },
    { x: CABIN.x, z: CABIN.z, width: 3.2, depth: 3.4, y: 1.25 },
    { x: CAMP.x, z: CAMP.z, width: 4, depth: 1.6, y: 0.86 },
  ],
};

const CANOES = [
  { skin: '#e9dcbc', band: '#6b4527', mark: '#b98a58' },
  { skin: '#b5382c', band: '#f1e2bd', mark: '#8d2a22' },
  { skin: '#2f6b57', band: '#f0c05a', mark: '#24523f' },
] as const;

/** A canoe for three, sewn from sheets of bark. Its bow and stern curl up to a point. */
function canoe(kind: number, detail: Detail): Part {
  const part = new Part();
  const look = CANOES[kind] as (typeof CANOES)[number];
  const { length, width, seats } = trail.motion.boat;
  const hull: Hull = {
    length,
    width,
    rim: 0.36,
    keel: -0.13,
    floor: -0.06,
    sheer: [0.36, 0.36],
    ends: [0.02, 0.02],
    taper: [0.46, 0.46],
    square: 2.2,
    thick: 0.045,
    outside: (x, y, z) => {
      const end = Math.abs(z) / (length / 2);
      if (Math.abs(Math.abs(z) - 0.72) < 0.05) return look.band;
      if (y > 0.27 + 0.36 * Math.max(0, (end - 0.08) / 0.92) ** 2) return look.band;
      return Math.sin(z * 17 + x * 9) * Math.sin(y * 31 + z * 5) > 0.72 ? look.mark : look.skin;
    },
    inside: '#d3a56c',
    edge: '#7a4a28',
  };
  hullOf(part, hull, detail);
  // Ribs, and three seats of woven cane between thwarts.
  if (detail < 2) {
    for (let rib = 0; rib < pick(detail, 13, 7, 0); rib++) {
      const v = 0.14 + (rib / pick(detail, 12, 6, 1)) * 0.72;
      const { half, rim } = gunwale(hull, v);
      const z = (v - 0.5) * length;
      const inner = half - 0.055;
      part.add(
        'wood',
        tube(
          [
            [-inner, rim - 0.03, z],
            [-inner * 0.86, 0.06, z],
            [0, -0.045, z],
            [inner * 0.86, 0.06, z],
            [inner, rim - 0.03, z],
          ],
          0.018,
          1,
        ),
        { colour: '#a8703c' },
      );
    }
  }
  for (const { y, z } of seats) {
    const { half } = gunwale(hull, z / length + 0.5);
    part.add('wood', soft([half * 2 - 0.12, 0.05, 0.34], 0.02, detail), {
      at: [0, y - 0.03, z + 0.02],
      colour: '#c98f4f',
    });
    part.add('cloth', soft([Math.min(0.5, half * 1.5), 0.05, 0.3], 0.02, detail), {
      at: [0, y - 0.018, z + 0.02],
      colour: kind === 1 ? '#2f6b57' : '#b5382c',
    });
    bar(
      part,
      'wood',
      [-half + 0.05, 0.33, z - 0.42],
      [half - 0.05, 0.33, z - 0.42],
      0.022,
      '#7a4a28',
      detail,
    );
  }
  // A paddle rests along each side, on the edge.
  for (const side of [-1, 1]) {
    const [start, end]: [Point, Point] = [
      [side * 0.52, 0.42, -0.95],
      [side * 0.5, 0.42, 0.75],
    ];
    bar(part, 'wood', start, end, 0.02, '#c98f4f', detail);
    part.add('wood', new SphereGeometry(1, pick(detail, 10, 7, 4), pick(detail, 8, 5, 3)), {
      at: [side * 0.49, 0.42, 1.02],
      size: [0.018, 0.085, 0.3],
      colour: look.band,
    });
  }
  return part;
}

const FUR = '#7d4f2c';
/** A beaver that swims or sits towards +Z. The top of the water is at 0. */
function beaver(detail: Detail, isSitting = false): Part {
  const part = new Part();
  const cell = pick(detail, 0.035, 0.06, 0.12);
  part.add(
    'matte',
    sculpt(
      blend(
        0.08,
        isSitting
          ? egg([0, 0.32, 0], [0.27, 0.34, 0.28])
          : egg([0, 0.04, -0.08], [0.24, 0.2, 0.42]),
        ball(isSitting ? [0, 0.7, 0.12] : [0, 0.17, 0.38], 0.18),
        egg(isSitting ? [0, 0.64, 0.28] : [0, 0.11, 0.55], [0.12, 0.09, 0.1]),
        mirrored(ball(isSitting ? [0.13, 0.86, 0.06] : [0.13, 0.32, 0.32], 0.045)),
        ...(isSitting ? [mirrored(limb([0.2, 0.45, 0.14], [0.08, 0.38, 0.32], 0.055))] : []),
      ),
      [-0.4, -0.2, -0.6],
      [0.4, 1, 0.75],
      cell,
      (_, y, z) => ((isSitting ? z > 0.2 && y < 0.6 : z > 0.5) ? '#b98a5c' : FUR),
    ),
  );
  const [headY, headZ] = isSitting ? [0.74, 0.27] : [0.21, 0.52];
  eyes(part, [0.085, headY, headZ], 0.03, detail, { facing: 1 });
  part.add('gloss', new SphereGeometry(0.04, 8, 6), {
    at: [0, headY - 0.05, headZ + 0.13],
    colour: '#2a1a12',
  });
  part.box('gloss', [0.07, 0.08, 0.02], {
    at: [0, headY - 0.16, headZ + 0.1],
    colour: '#fbe9b8',
  });
  if (isSitting) {
    bar(part, 'wood', [-0.3, 0.42, 0.34], [0.32, 0.46, 0.34], 0.035, '#c98f4f', detail);
  } else {
    // It pushes a twig with leaves along in front of it.
    bar(part, 'wood', [-0.34, 0.05, 0.62], [0.4, 0.09, 0.66], 0.025, '#8a5f37', detail);
  }
  return part;
}

/** A flat tail that hangs from the origin along -Z. */
function beaverTail(detail: Detail): Part {
  const part = new Part();
  part.add('matte', new SphereGeometry(1, pick(detail, 16, 10, 6), pick(detail, 12, 7, 4)), {
    at: [0, 0.02, -0.34],
    size: [0.17, 0.04, 0.38],
    colour: (x, _, z) => (Math.sin(x * 60) * Math.sin(z * 60) > 0.2 ? '#4a3222' : '#5b3f2b'),
  });
  return part;
}

/** The head and antlers of a moose, which turn on the end of its neck. It faces +Z. */
function mooseHead(detail: Detail): Part {
  const part = new Part();
  part.add(
    'matte',
    sculpt(
      blend(
        0.12,
        limb([0, -0.05, -0.1], [0, 0.12, 0.34], 0.26, 0.22),
        limb([0, 0.14, 0.4], [0, -0.16, 0.98], 0.2, 0.17),
        egg([0, -0.2, 1.06], [0.2, 0.17, 0.2]),
        mirrored(egg([0.27, 0.36, 0.18], [0.16, 0.07, 0.08])),
        limb([0, -0.24, 0.42], [0, -0.55, 0.4], 0.09, 0.05),
      ),
      [-0.6, -0.75, -0.5],
      [0.6, 0.6, 1.45],
      pick(detail, 0.055, 0.09, 0.24),
      (_, y, z) => (z > 0.92 ? '#a3805c' : y < -0.35 ? '#4d3421' : '#64452c'),
    ),
  );
  eyes(part, [0.18, 0.2, 0.5], 0.05, detail, { facing: 1, iris: '#17100b' });
  for (const side of [-1, 1]) {
    // Each antler is one broad palm with points along its edge.
    const palm = smooth([
      [0, 0],
      [0.32, 0.05],
      [0.62, 0.02],
      [0.98, 0.2],
      [0.92, 0.36],
      [1.12, 0.52],
      [0.96, 0.62],
      [1.02, 0.86],
      [0.8, 0.8],
      [0.72, 1.02],
      [0.54, 0.76],
      [0.34, 0.52],
      [0.18, 0.2],
    ]);
    part.add('wood', cutout(palm, 0.07, detail), {
      at: [side * 0.1, 0.34, 0.14],
      turn: [0.2, side > 0 ? -0.25 : Math.PI + 0.25, 0],
      colour: '#d8b888',
    });
    part.add('gloss', new SphereGeometry(0.045, 8, 6), {
      at: [side * 0.09, -0.13, 1.23],
      colour: '#2f2017',
    });
  }
  return part;
}

function mooseBody(part: Part, [x, y, z]: Point, detail: Detail): void {
  const own = new Part();
  own.add(
    'matte',
    sculpt(
      blend(
        0.16,
        egg([0, 1.62, -0.72], [0.5, 0.56, 0.95]),
        egg([0, 1.92, -0.22], [0.36, 0.42, 0.45]),
        limb([0, 1.85, -0.2], [0, 2.32, 0.02], 0.34, 0.26),
        mirrored(
          sinew([
            [0.27, 1.4, -0.15, 0.17],
            [0.27, 0.75, -0.1, 0.1],
            [0.27, 0.06, -0.12, 0.09],
          ]),
        ),
        mirrored(
          sinew([
            [0.27, 1.5, -1.3, 0.24],
            [0.28, 0.85, -1.42, 0.11],
            [0.28, 0.06, -1.36, 0.09],
          ]),
        ),
      ),
      [-0.8, -0.1, -1.9],
      [0.8, 2.7, 0.5],
      pick(detail, 0.085, 0.13, 0.34),
      (_, py) => (py < 0.14 ? '#2b1d14' : py < 0.9 ? '#97785a' : '#64452c'),
    ),
  );
  part.join(own, { at: [x, y, z], turn: [0, Math.PI / 3, 0] });
}

/** An eagle that wheels round the origin, 3.4 m away from it. */
function eagle(detail: Detail): Part {
  const part = new Part();
  const own = new Part();
  own.add(
    'gloss',
    sculpt(
      blend(0.05, egg([0, 0, 0], [0.16, 0.14, 0.4]), ball([0, 0.06, 0.42], 0.12)),
      [-0.3, -0.25, -0.5],
      [0.3, 0.3, 0.65],
      pick(detail, 0.04, 0.07, 0.14),
      (_, __, z) => (z > 0.3 ? PAINT.white : '#5a3a22'),
    ),
  );
  bar(own, 'gloss', [0, 0.06, 0.5], [0, 0.02, 0.64], 0.035, PAINT.yellow, 1);
  const wing = smooth([
    [0, -0.2],
    [0.5, -0.24],
    [1.05, -0.34],
    [1.4, -0.22],
    [1.36, -0.06],
    [1.1, 0.12],
    [0.55, 0.2],
    [0, 0.16],
  ]);
  for (const side of [-1, 1]) {
    own.add('gloss', cutout(wing, 0.04, detail), {
      at: [side * 0.08, 0.03, 0],
      turn: [side > 0 ? Math.PI / 2 : -Math.PI / 2, side > 0 ? 0 : Math.PI, side * 0.16],
      colour: (x) => (Math.abs(x) > 1.05 ? '#33211a' : '#6b4629'),
    });
  }
  const fan = smooth([
    [-0.08, 0],
    [0.08, 0],
    [0.24, -0.42],
    [0, -0.5],
    [-0.24, -0.42],
  ]);
  own.add('gloss', cutout(fan, 0.03, detail), {
    at: [0, 0, -0.3],
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.white,
  });
  // It goes round anticlockwise, so it leans to the left.
  part.join(own, { at: [3.4, 0, 0], turn: [0, Math.PI, 0.3] });
  return part;
}

/** Red boards, a shingle roof and a walkway, over the water. It runs along X. */
function bridge(part: Part, detail: Detail): void {
  const { x, z, floor, long, deep } = BRIDGE;
  const [left, right] = [x - long / 2, x + long / 2];
  const [front, back] = [z + deep / 2, z - deep / 2];
  const eave = floor + 2.35;
  planks(part, [x, floor, z], [long, deep], '#b98550', detail, 0.12);
  for (const side of [front, back]) {
    part.box('wood', [long, 0.34, 0.2], { at: [x, floor - 0.24, side], colour: '#5f3d22' });
    // Boards along the sides, with a long opening to look out of.
    const boards = Math.round(long / pick(detail, 0.24, 0.5, long));
    for (let board = 0; board < boards; board++) {
      const at = left + ((board + 0.5) / boards) * long;
      for (const [low, high] of [
        [0, 0.95],
        [1.75, 2.4],
      ] as const) {
        part.box(
          'wood',
          [long / boards - (detail === 2 ? 0 : 0.012), high - low, 0.07],
          { at: [at, floor + (low + high) / 2, side], colour: '#a8352a', vary: 0.14 },
          9,
        );
      }
    }
    for (let post = 0; post <= 4; post++) {
      const at = left + (post / 4) * long;
      beam(part, [at, floor - 0.1, side], [at, eave, side], 0.17, '#f1e2bd', 0.05);
      if (post === 4 || detail === 2) continue;
      beam(
        part,
        [at, floor + 0.95, side],
        [at + long / 4, floor + 1.75, side],
        0.08,
        '#f1e2bd',
        0.05,
      );
      beam(
        part,
        [at, floor + 1.75, side],
        [at + long / 4, floor + 0.95, side],
        0.08,
        '#f1e2bd',
        0.05,
      );
    }
  }
  gable(
    part,
    {
      left: left - 0.35,
      right: right + 0.35,
      front: front + 0.4,
      back: back - 0.4,
      eave: eave - 0.1,
      ridge: eave + 1.25,
      colour: '#7d5a3c',
      rows: pick(detail, 7, 5, 2),
    },
    detail,
  );
  for (const [end, sign] of [
    [left, -1],
    [right, 1],
  ] as const) {
    // A gable end with a round-topped way through, and a stone foot below.
    const count = pick(detail, 13, 7, 3);
    for (let board = 0; board < count; board++) {
      const at = ((board + 0.5) / count - 0.5) * deep;
      const top = eave + 1.05 * (1 - Math.abs(at) / (deep / 2 + 0.3));
      const open = Math.sqrt(Math.max(0, 1 - (at / 1.02) ** 2)) * 0.6;
      const low = Math.abs(at) < 1.02 ? floor + 1.7 + open : floor;
      part.box('wood', [0.07, top - low, deep / count], {
        at: [end, (top + low) / 2, z + at],
        colour: '#a8352a',
        vary: 0.14,
      });
    }
    lantern(part, [end + sign * 0.22, floor + 2.55, z], 0.5, detail);
    for (let stone = 0; stone < pick(detail, 12, 9, 5); stone++) {
      rock(
        part,
        [
          end - sign * (0.25 + (stone % 2) * 0.3),
          0.6 + Math.floor(stone / 4) * 0.78,
          z + ((stone % 4) - 1.5) * 0.75,
        ],
        [0.62, 0.62, 0.6],
        detail,
        ['#8d8778', '#a8a190'],
      );
    }
    // Steps down to the path.
    for (let step = 0; step < 4; step++) {
      part.box('wood', [0.5, 0.14, 1.8], {
        at: [end + sign * (0.25 + step * 0.44), floor - 0.12 - step * 0.36, z],
        colour: '#9a6a3c',
        vary: 0.1,
      });
      if (step === 3) continue;
      for (const side of [-0.8, 0.8]) {
        const foot = end + sign * (0.25 + step * 0.44);
        part.box('wood', [0.12, 2.4, 0.12], {
          at: [foot, floor - 1.3 - step * 0.36, z + side],
          colour: '#6b4527',
        });
      }
    }
  }
}

/** A log for a wall. From far off it is a plain bar, with no rings at its ends. */
function timber(
  part: Part,
  at: Point,
  long: number,
  radius: number,
  turn: number,
  detail: Detail,
): void {
  if (detail < 2) {
    log(part, at, long, radius, turn, detail === 0 ? 1 : 2);
    return;
  }
  const [dx, dz] = [(Math.cos(turn) * long) / 2, (-Math.sin(turn) * long) / 2];
  const [x, y, z] = at;
  bar(part, 'wood', [x - dx, y, z - dz], [x + dx, y, z + dz], radius, '#7a5233', 2);
}

/** The ranger's cabin: log walls, a shingle roof and a stone chimney. */
function cabin(part: Part, ground: number, detail: Detail): void {
  const { x, z } = CABIN;
  const [wide, deep, rows] = [3.0, 2.5, 8];
  const radius = 0.13;
  for (let row = 0; row < rows; row++) {
    const y = ground + 0.12 + row * radius * 1.86;
    const isDoor = y < ground + 1.65;
    for (const side of [-1, 1]) {
      const across = row % 2 ? 0 : radius;
      timber(part, [x + (side * wide) / 2, y + across, z], deep + 0.5, radius, Math.PI / 2, detail);
      if (side > 0 && isDoor) {
        for (const end of [-1, 1]) {
          timber(part, [x + end * 1.06, y, z + deep / 2], 1.2, radius, 0, detail);
        }
      } else timber(part, [x, y, z + (side * deep) / 2], wide + 0.5, radius, 0, detail);
    }
  }
  const eave = ground + 0.12 + rows * radius * 1.86;
  part.box('wood', [wide, eave - ground, deep], {
    at: [x, (eave + ground) / 2, z - 0.02],
    colour: '#5f3d22',
  });
  part.box('wood', [0.84, 1.55, 0.1], {
    at: [x, ground + 0.78, z + deep / 2 + 0.03],
    colour: '#2f6b57',
  });
  part.add('gold', new SphereGeometry(0.05, 8, 6), {
    at: [x + 0.28, ground + 0.78, z + deep / 2 + 0.1],
    colour: PAINT.gold,
  });
  for (const side of [-1, 1]) {
    pane(
      part,
      {
        at: [x + side * 1.02, ground + 1.15, z + deep / 2 + 0.12],
        wide: 0.52,
        high: 0.52,
        frame: '#f1e2bd',
      },
      detail,
    );
    // The gable ends are filled with short logs.
    for (let row = 0; row < 4; row++) {
      const long = deep * (1 - (row + 0.4) / 4.4);
      timber(
        part,
        [x + (side * wide) / 2, eave + 0.1 + row * 0.24, z],
        long,
        radius,
        Math.PI / 2,
        detail,
      );
    }
  }
  gable(
    part,
    {
      left: x - wide / 2 - 0.4,
      right: x + wide / 2 + 0.4,
      front: z + deep / 2 + 0.75,
      back: z - deep / 2 - 0.45,
      eave: eave - 0.1,
      ridge: eave + 1.35,
      colour: '#6f5138',
      rows: pick(detail, 7, 5, 2),
    },
    detail,
  );
  for (let course = 0; course < 8; course++) {
    for (const [dx, dz] of [
      [-0.17, -0.17],
      [0.17, -0.17],
      [-0.17, 0.17],
      [0.17, 0.17],
    ] as const) {
      if (detail === 2 && dx * dz > 0) continue;
      rock(
        part,
        [x + wide / 2 + 0.38 + dx, ground + 0.2 + course * 0.46, z - 0.4 + dz],
        [0.3, 0.33, 0.3],
        detail,
        ['#8d8778', '#a8a190'],
      );
    }
  }
}

/** Two tents by a fire, with logs to sit on and a pot to stir. */
function camp(part: Part, ground: number, detail: Detail): void {
  const { x, z } = CAMP;
  for (const [dx, colour, turn] of [
    [-2.1, '#d98b3a', 0.35],
    [2.5, '#4f8a99', -0.4],
  ] as const) {
    const own = new Part();
    const [half, tall, long] = [0.85, 1.35, 1.0];
    for (const side of [-1, 1]) {
      const skin = (flip: boolean) =>
        sheet(
          pick(detail, 5, 3, 1),
          pick(detail, 6, 3, 1),
          (u, v) => [
            side * half * (1 - v) * (1 - Math.sin(v * Math.PI) * 0.07),
            tall * v - Math.sin(u * Math.PI) * 0.07 * v,
            (u - 0.5) * 2 * long,
          ],
          flip,
        );
      own.add('cloth', skin(side < 0), { colour });
      own.add('cloth', skin(side > 0), { colour });
      // The door is folded back.
      own.add(
        'cloth',
        sheet(
          1,
          1,
          (u, v) => [side * half * (1 - v) * (0.55 + u * 0.45), tall * v, long],
          side < 0,
        ),
        { colour: '#f1e2bd' },
      );
    }
    own.add(
      'cloth',
      sheet(1, 1, (u, v) => [half * (1 - v) * (1 - u * 2), tall * v, -long]),
      {
        colour,
      },
    );
    for (const end of [-long, long])
      bar(own, 'wood', [0, 0, end], [0, tall + 0.12, end], 0.03, '#6b4527', 1);
    part.join(own, { at: [x + dx, ground, z - 0.05], turn: [0, turn, 0] });
  }
  for (let stone = 0; stone < 9; stone++) {
    const angle = (stone / 9) * Math.PI * 2;
    rock(
      part,
      [x + 0.2 + Math.cos(angle) * 0.42, ground + 0.05, z + Math.sin(angle) * 0.42],
      0.13,
      2,
    );
  }
  for (let stick = 0; stick < 5; stick++) {
    const angle = (stick / 5) * Math.PI * 2;
    bar(
      part,
      'wood',
      [x + 0.2 + Math.cos(angle) * 0.3, ground + 0.06, z + Math.sin(angle) * 0.3],
      [x + 0.2, ground + 0.36, z],
      0.045,
      '#4a3222',
      2,
    );
  }
  for (let flame = 0; flame < 5; flame++) {
    const angle = (flame / 5) * Math.PI * 2;
    const size = flame ? 0.13 : 0.2;
    part.add('glow', new SphereGeometry(size, pick(detail, 10, 6, 4), pick(detail, 8, 5, 3)), {
      at: [
        x + 0.2 + (flame ? Math.cos(angle) * 0.13 : 0),
        ground + 0.3 + (flame ? 0 : 0.14),
        z + (flame ? Math.sin(angle) * 0.13 : 0),
      ],
      size: [0.75, 1.9, 0.75],
      colour: flame ? '#ff8a2a' : '#ffd24a',
    });
  }
  log(part, [x + 0.3, ground + 0.16, z + 0.95], 1.3, 0.17, 0.1, detail);
}

/** A dome of sticks and mud that the beavers have built. */
function lodge(part: Part, detail: Detail): void {
  const [x, z] = LODGE;
  part.add('matte', new SphereGeometry(1, pick(detail, 20, 12, 7), pick(detail, 10, 6, 4)), {
    at: [x, 0.3, z],
    size: [1.45, 1.0, 1.35],
    colour: '#6b5138',
  });
  for (let stick = 0; stick < pick(detail, 90, 42, 14); stick++) {
    const angle = random() * Math.PI * 2;
    const rise = 0.12 + random() * 0.88;
    const flat = Math.sqrt(1 - rise * rise * 0.96);
    const at: Point = [
      x + Math.cos(angle) * flat * 1.45,
      0.3 + rise * 1.0,
      z + Math.sin(angle) * flat * 1.35,
    ];
    const lean = angle + Math.PI / 2 + (random() - 0.5) * 1.3;
    const long = 0.35 + random() * 0.35;
    const tilt = (random() - 0.5) * 0.4;
    bar(
      part,
      'wood',
      [at[0] - Math.cos(lean) * long, at[1] - tilt * long, at[2] - Math.sin(lean) * long],
      [at[0] + Math.cos(lean) * long, at[1] + tilt * long, at[2] + Math.sin(lean) * long],
      0.035 + random() * 0.03,
      ['#8a6a48', '#a58560', '#6b4c30', '#c9a87c'][stick % 4] ?? FUR,
      2,
    );
  }
}

function site(detail: Detail): Part {
  const part = new Part();
  const way = widened(waterway(trail), 1.5);
  const height = heightOf(way, GROUND);
  const at = (x: number, z: number, lift = 0): Point => [x, height(x, z) + lift, z];
  land(
    part,
    GROUND,
    height,
    {
      grass: ['#6f9448', '#7da050', '#668a43', '#8a9a55'],
      rock: ['#8d8778', '#a39c8a'],
      shore: '#a89468',
    },
    detail === 0 ? 1 : 2,
  );
  surface(part, way, 1.92, detail);
  part.add('water', new CylinderGeometry(3.2, 3.2, 0.02, pick(detail, 40, 22, 12)), {
    at: [POND.x, LEVEL - 0.01, POND.z],
    colour: '#2b7f8f',
  });
  bridge(part, detail);
  cabin(part, 1.22, detail);
  camp(part, 0.86, detail);
  lodge(part, detail);
  const yaw = (200 * Math.PI) / 180;
  part.join(beaver(detail, true), {
    at: [LODGE[0] + Math.sin(yaw) * 0.2, 1.24, LODGE[1] + Math.cos(yaw) * 0.2],
    turn: [0, yaw, 0],
  });
  mooseBody(part, at(MOOSE[0], MOOSE[2], -0.04), detail);

  // A crag with a waterfall that feeds the pond.
  const stone = '#938c7c';
  for (const [x, y, z, wide, tall, deep] of [
    [-4.5, 0.2, -5.4, 1.9, 2.2, 1.9],
    [-5.4, 0.1, -6.8, 1.6, 1.7, 1.2],
    [-5.6, 0.1, -3.9, 1.4, 1.5, 1.2],
    [-3.9, 0.3, -3.6, 1.3, 1.5, 1.2],
    [-3.8, 0.4, -7.2, 1.2, 1.3, 1.1],
    [-4.0, 2.0, -5.2, 1.4, 1.7, 1.4],
  ] as const) {
    boulder(part, [x, y, z], [wide, tall, deep], stone, detail);
  }
  waterfall(
    part,
    { from: [-5.4, 2.9, -5.2], turn: Math.PI, foot: LEVEL, over: 0.9, out: 1.1, wide: 0.75 },
    detail,
  );
  tree(part, 'pine', [-3.7, 4.0, -5.1], 2.6, detail);

  platform(
    part,
    { left: -13, right: 1, near: 8.35, far: 10.4, top: DECK, front: 11.6, ways: [WAY_IN, WAY_OUT] },
    detail,
  );
  // A frame of whole trunks with the sign hung from it, and a canoe on top.
  for (const x of [-8.7, -3.3]) {
    bar(part, 'wood', [x, DECK, 10.2], [x, DECK + 3.3, 10.2], 0.15, BARK[0] ?? FUR, detail);
    lantern(part, [x + (x < -6 ? -0.4 : 0.4), DECK + 2.5, 10.2], 0.6, detail);
  }
  log(part, [-6, DECK + 3.35, 10.2], 6.8, 0.17, 0, detail);
  sign(
    part,
    'CANOE TRAIL',
    {
      at: [-6, DECK + 2.6, 10.25],
      wide: 4.9,
      high: 0.8,
      board: '#5f3d22',
      frame: '#c98f4f',
      letters: '#f6dca8',
      size: 0.42,
      lights: 0,
      both: true,
    },
    detail,
  );
  part.join(canoe(1, detail === 0 ? 1 : 2), {
    at: [-6, DECK + 3.62, 10.2],
    turn: [0, Math.PI / 2, 0],
    size: 0.95,
  });

  // The woods: pines wherever nothing else is, with ferns, stumps and stones between them.
  const away = awayFrom(way);
  const isFree = (x: number, z: number, room: number) =>
    away(x, z) > 1.9 + room &&
    !(z > 8 && x < 2.5) &&
    Math.hypot(x - POND.x, z - POND.z) > 2.9 + room &&
    Math.hypot(x - CABIN.x, z - CABIN.z) > 2.3 + room &&
    !(Math.abs(x - CAMP.x) < 4 + room && Math.abs(z - CAMP.z) < 1.0 + room) &&
    Math.hypot(x - MOOSE[0], z - MOOSE[2] + 0.4) > 1.7 + room &&
    !(Math.abs(x - BRIDGE.x) < 6 + room && Math.abs(z - BRIDGE.z) < 1.7 + room) &&
    Math.hypot(x + 4.6, z + 5.4) > 2.4 + room;
  const pines = scatter(
    pick(detail, 26, 26, 11),
    [16.9, 10.9],
    1.7,
    (x, z) => isFree(x, z, 0.75) && z < 8,
  );
  pines.forEach(([x, z], index) => {
    tree(part, 'pine', at(x, z, -0.05), 3.4 + ((index * 37) % 10) * 0.3, detail === 0 ? 1 : 2);
  });
  const low = scatter(pick(detail, 60, 32, 6), [17.2, 11.2], 0.9, (x, z) => isFree(x, z, 0));
  low.forEach(([x, z], index) => {
    if (index % 3 === 0) fern(part, at(x, z), 0.6, detail === 0 ? 1 : 2, {});
    else if (index % 3 === 1) {
      rock(part, at(x, z, 0.03), 0.16 + random() * 0.22, detail === 0 ? 1 : 2, [
        '#8d8778',
        '#a8a190',
      ]);
    } else if (detail < 2) {
      // Red toadstools.
      const [px, py, pz] = at(x, z);
      bar(part, 'matte', [px, py, pz], [px, py + 0.18, pz], 0.035, '#f1e8d6', 1);
      part.add('gloss', new SphereGeometry(0.12, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), {
        at: [px, py + 0.15, pz],
        colour: '#c9352b',
      });
    }
  });
  tufts(
    part,
    scatter(pick(detail, 90, 40, 0), [17, 11], 0.6, (x, z) => isFree(x, z, -0.1)).map(([x, z]) =>
      at(x, z),
    ),
    detail,
  );
  for (const [x, z] of scatter(pick(detail, 26, 14, 5), [17, 10.6], 1.2, (px, pz) => {
    const far = away(px, pz);
    return far > 1.85 && far < 2.2 && pz < 8;
  })) {
    rushes(part, at(x, z, -0.03), 0.5 + random() * 0.2, detail);
  }
  lilies(
    part,
    [
      [-11.4, -3.4],
      [-11.0, -5.9],
      [-9.2, -6.2],
    ],
    LEVEL,
    detail,
    '#f7e08a',
  );
  fence(part, HALF, [WAY_IN, WAY_OUT], detail);
  archway(part, [WAY_IN, 0, HALF[1]], true, detail);
  archway(part, [WAY_OUT, 0, HALF[1]], false, detail);
  return part;
}

export default {
  build: (detail) => ({
    static: site(detail),
    beaver: beaver(detail),
    tail: beaverTail(detail),
    'moose-head': mooseHead(detail),
    eagle: eagle(detail),
    ...foamParts(0.35, detail),
    ...Object.fromEntries(CANOES.map((_, kind) => [`boat-${kind}`, canoe(kind, detail)])),
  }),
  shading: 0.55,
  isApart: true,
} satisfies ModelSource;
