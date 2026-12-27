import { CylinderGeometry, SphereGeometry } from 'three';
import { PAINT, bar, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import { bush } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { polygon } from '../kit/buildings.ts';
import { sweep } from '../kit/plants.ts';
import {
  around,
  blob,
  bucket,
  chains,
  cycle,
  plaque,
  polar,
  stage,
  surroundings,
} from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { blend, egg, limb, sculpt } from '../kit/sculpt.ts';
import { cloud, halo, level, lights, nameBoard } from '../kit/swings.ts';

/** These follow the Ride's definition. */
const CHAIN = 4.6;
const PINS = 5;
const CHAIRS = 12;
const FLOOR = 0.35;
const TURN = Math.PI * 2;

const STORM = {
  ink: '#263046',
  slate: '#4a5a78',
  grey: '#7d8ca6',
  pale: '#c3cedd',
  white: '#eef3f8',
  bolt: '#ffe34d',
  rain: '#6fc3ee',
  red: '#d8433a',
  steel: '#aab4c0',
} as const;

/** A zigzag of lightning, hanging down from the origin and facing +Z. */
const bolt = (long: number, wide: number) =>
  polygon(
    (
      [
        [-0.32, 0],
        [0.42, 0],
        [0.16, -0.34],
        [0.5, -0.38],
        [0.05, -0.68],
        [0.32, -0.71],
        [-0.3, -1],
        [-0.1, -0.76],
        [-0.36, -0.73],
        [-0.05, -0.45],
        [-0.46, -0.42],
      ] as const
    )
      .map(([x, y]) => [x * wide, y * long] as const)
      .reverse(),
  );

const flash = (part: Part, at: Point, turn: Point, long: number, detail: Detail) =>
  part.add('glow', plaque(bolt(long, long * 0.62), 0.09, detail === 0 ? 1 : 2), {
    at,
    turn,
    colour: STORM.bolt,
  });

/** The thundercloud. Its origin is level with the pins that the chains hang from. */
function ring(detail: Detail): Part {
  const part = new Part();
  // Steel arms carry the chains under the cloud.
  around(CHAIRS, (angle) => {
    bar(
      part,
      'metal',
      polar(angle, 1.9, 0.1),
      polar(angle, PINS + 0.15, 0.06),
      0.085,
      STORM.steel,
      detail,
    );
    part.add('gloss', blob(detail, 14), {
      at: polar(angle, PINS, 0),
      size: [0.17, 0.14, 0.17],
      colour: STORM.bolt,
    });
    lights(part, polar(angle, 2.2, -0.02), polar(angle, PINS, -0.05), 8, 0.055, detail);
  });
  level(part, 'metal', PINS, 0.06, 0.06, STORM.steel, detail);
  const shade = (y: number) =>
    y < 0.35
      ? STORM.ink
      : y < 0.75
        ? STORM.slate
        : y < 1.35
          ? STORM.grey
          : y < 2.3
            ? STORM.pale
            : STORM.white;
  // Two rings of puffs, and one great heap in the middle.
  around(15, (angle, index) => {
    const [x, , z] = polar(angle, 4.75 + 0.18 * Math.sin(index * 2.3), 0);
    const size = 1.02 + 0.2 * Math.sin(index * 1.7);
    cloud(
      part,
      [[x, 0.78 + 0.12 * Math.sin(index * 3), z, size]],
      shade,
      detail === 0 ? 0 : detail,
      0.72,
    );
  });
  around(11, (angle, index) => {
    const [x, , z] = polar(angle + 0.2, 3.1, 0);
    cloud(
      part,
      [[x, 1.15 + 0.2 * Math.sin(index * 2.1), z, 1.42 + 0.16 * Math.sin(index * 1.3)]],
      shade,
      detail,
      0.78,
    );
  });
  const heap: [number, number, number, number][] = [
    [0, 2.1, 0, 2.25],
    [1.45, 1.9, 0.75, 1.35],
    [-1.5, 1.95, 0.7, 1.4],
    [0.9, 1.9, -1.4, 1.45],
    [-0.95, 2.0, -1.35, 1.4],
    [0.75, 3.35, -0.35, 1.05],
    [-0.8, 3.2, -0.3, 1.1],
  ];
  heap.forEach((puff) => cloud(part, [puff], shade, detail === 2 ? 2 : detail, 0.86));
  if (detail === 2)
    part.add(
      'matte',
      lathe(
        [
          [2.0, 0.24],
          [4.9, 0.3],
          [5.3, 0.7],
          [4.4, 1.3],
          [2.4, 2.0],
        ],
        16,
      ),
      { colour: (_, y) => shade(y) },
    );
  else
    part.add(
      'matte',
      lathe(
        [
          [1.7, 0.22],
          [3.2, 0.2],
          [4.9, 0.26],
        ],
        36,
      ),
      { colour: STORM.ink },
    );

  // Its face: heavy brows, bright eyes, round cheeks, and a mouth that blows.
  const face = new Part();
  for (const side of [-1, 1]) {
    face.add('gloss', blob(detail, 18), {
      at: [side * 0.62, 2.62, 1.94],
      size: [0.3, 0.36, 0.2],
      colour: STORM.white,
    });
    face.add('gloss', blob(detail, 14), {
      at: [side * 0.56, 2.6, 2.1],
      size: [0.15, 0.19, 0.08],
      colour: STORM.ink,
    });
    face.add('matte', blob(detail, 18), {
      at: [side * 1.05, 1.95, 1.92],
      size: [0.52, 0.46, 0.4],
      colour: '#c9a9b8',
    });
    if (detail === 2) continue;
    face.add('bulb', blob(1), { at: [side * 0.51, 2.68, 2.17], size: 0.045, colour: '#ffffff' });
    face.add(
      'matte',
      sculpt(
        limb([side * 0.28, 2.93, 2.02], [side * 1.02, 3.08, 1.76], 0.14, 0.1),
        [side > 0 ? 0 : -1.4, 2.6, 1.4],
        [side > 0 ? 1.4 : 0, 3.5, 2.4],
        0.07,
        () => STORM.slate,
      ),
    );
  }
  face.add('matte', blob(detail, 16), {
    at: [0, 2.2, 2.16],
    size: [0.24, 0.2, 0.24],
    colour: STORM.pale,
  });
  face.add('gloss', new CylinderGeometry(0.17, 0.27, 0.34, pick(detail, 20, 10, 6), 1, true), {
    at: [0, 1.72, 2.22],
    turn: [Math.PI / 2 + 0.15, 0, 0],
    colour: '#c0607a',
  });
  face.add('matte', new CylinderGeometry(0.17, 0.17, 0.02, pick(detail, 16, 10, 6)), {
    at: [0, 1.72, 2.2],
    turn: [Math.PI / 2 + 0.15, 0, 0],
    colour: STORM.ink,
  });
  if (detail < 2)
    for (const [shift, long] of [
      [-0.5, 1.5],
      [0, 2.0],
      [0.5, 1.6],
    ] as const)
      face.add(
        'glass',
        sweep({
          path: Array.from({ length: 9 }, (_, index) => {
            const share = index / 8;
            return [
              shift * (0.25 + share),
              1.72 + Math.sin(share * 7 + shift * 4) * 0.12 * share - share * 0.12,
              2.42 + share * long,
            ] as Point;
          }),
          rows: 26,
          sides: 6,
          radius: (along) => 0.055 * (1 - along) + 0.012,
        }),
        { colour: '#e8f6ff' },
      );
  part.join(face, { at: [0, 0.66, 0.12] });

  // Lightning and rain fall between the chairs.
  around(CHAIRS, (angle, index) => {
    const between = angle + TURN / CHAIRS / 2;
    if (index % 2 === 0) flash(part, polar(between, 4.3, 0.3), [0, between, 0], 1.75, detail);
    if (detail === 2) return;
    for (let drop = 0; drop < 5; drop++) {
      const at = polar(
        between + (drop - 2) * 0.05,
        3.3 + (index % 2 ? 0.75 : 0) + 0.12 * drop,
        -0.35 - ((drop * 3) % 5) * 0.2,
      );
      bar(part, 'metal', [at[0], 0.3, at[2]], at, 0.006, STORM.pale, 2);
      part.add(
        'glass',
        lathe(
          [
            [0, -0.12],
            [0.06, -0.07],
            [0.065, -0.02],
            [0.02, 0.1],
            [0, 0.15],
          ],
          7,
        ),
        { at, colour: STORM.rain },
      );
    }
  });
  return part;
}

/** The twister that lifts the cloud. It narrows on its way down to the ground. */
function lift(detail: Detail): Part {
  const part = new Part();
  const [top, low] = [-0.25, -4.5];
  const width = (y: number) => {
    const share = (y - low) / (top - low);
    return 0.76 + 1.05 * share ** 2.1;
  };
  const [round, rows] = [pick(detail, 60, 30, 12), pick(detail, 46, 22, 8)];
  part.add(
    'matte',
    sheet(round, rows, (u, v) => {
      const y = low + (top - low) * v;
      const angle = u * TURN;
      const ridge = 1 + 0.09 * Math.sin(angle * 2 + v * 24) + 0.03 * Math.sin(angle * 5 - v * 31);
      return polar(angle, width(y) * ridge, y);
    }),
    {
      colour: (x, y, z) => {
        const v = (y - low) / (top - low);
        const wave = Math.sin(Math.atan2(x, z) * 2 + v * 24);
        return wave > 0.55 ? STORM.pale : wave > -0.2 ? STORM.grey : STORM.slate;
      },
    },
  );
  // The inner mast stays inside the outer one, even when the cloud is at its highest.
  part.add('metal', new CylinderGeometry(0.54, 0.54, 5.3, pick(detail, 30, 16, 8), 1, true), {
    at: [0, -2.95, 0],
    colour: STORM.steel,
  });
  // Streaks of light wind up it, with leaves and an umbrella that it has picked up.
  for (const [shift, colour, thick] of [
    [0, STORM.bolt, 0.05],
    [Math.PI, STORM.rain, 0.045],
  ] as const)
    part.add(
      'glow',
      sweep({
        path: Array.from({ length: 34 }, (_, index) => {
          const share = index / 33;
          const y = low + 0.15 + (top - low - 0.5) * share;
          return polar(shift - share * 14, width(y) * 1.12 + 0.03, y);
        }),
        rows: pick(detail, 150, 70, 26),
        sides: pick(detail, 6, 4, 3),
        radius: () => thick,
      }),
      { colour },
    );
  if (detail === 2) return part;
  for (let index = 0; index < 20; index++) {
    const y = low + 0.4 + ((index * 0.37) % 1) * 3.4;
    part.add('leaf', new SphereGeometry(1, 6, 4), {
      at: polar(index * 2.4, width(y) * 1.12 + 0.1, y),
      turn: [index, index * 2, 0],
      size: [0.09, 0.02, 0.14],
      colour: cycle(['#7fae4c', '#c98a3a', '#a9542c'], index),
    });
  }
  return part;
}

/** An umbrella, open and the right way up. Its handle ends at the origin. */
function umbrella(high: number, colours: readonly [string, string], detail: Detail): Part {
  const part = new Part();
  bar(part, 'metal', [0, 0.1, 0], [0, high + 0.1, 0], 0.022, STORM.steel, detail);
  const panels = 8;
  for (let index = 0; index < panels; index++)
    for (const flip of [false, true])
      part.add(
        'cloth',
        sheet(
          pick(detail, 4, 3, 1),
          pick(detail, 6, 4, 2),
          (u, v) => {
            const round = Math.sin(u * Math.PI);
            return polar(
              ((index + u) / panels) * TURN,
              v * (0.85 - 0.1 * round * v * v),
              high - 0.42 * v ** 2.1 + 0.03 * round * v - (flip ? 0.012 : 0),
            );
          },
          !flip,
        ),
        { colour: flip ? STORM.ink : cycle(colours, index) },
      );
  if (detail < 2)
    part.add(
      'wood',
      tube(
        [
          [0, 0.14, 0],
          [0, -0.02, 0],
          [0.06, -0.1, 0],
          [0.13, -0.04, 0],
        ],
        0.028,
        1,
      ),
      { colour: '#8a5a30' },
    );
  return part;
}

/** A storm chaser's seat for two. The origin is the pin, and it faces -Z. */
function chair(colour: string, trim: string, detail: Detail): Part {
  const part = new Part();
  chains(part, { seat: -CHAIN + 0.24, width: 1.16, front: 0.12, back: 0.18 }, detail);
  const seat = new Part();
  bucket(seat, { width: 1.14, colour, trim, back: 0.62 }, detail);
  // The back is a dark little cloud, with a bolt through it.
  cloud(
    seat,
    [
      [0, 0.42, 0.4, 0.24],
      [-0.27, 0.34, 0.39, 0.2],
      [0.27, 0.34, 0.39, 0.2],
      [-0.47, 0.28, 0.36, 0.13],
      [0.47, 0.28, 0.36, 0.13],
    ],
    trim === STORM.bolt ? STORM.slate : STORM.pale,
    detail === 0 ? 1 : 2,
    0.85,
  );
  seat.add('glow', plaque(bolt(0.5, 0.3), 0.05, 2), {
    at: [0, 0.42, 0.63],
    turn: [0, 0, 0.1],
    colour: STORM.bolt,
  });
  if (detail < 2)
    for (const x of [-0.29, 0.29])
      seat.add('cloth', rounded([0.5, 0.05, 0.36], 0.02, 1), {
        at: [x, -0.02, -0.03],
        colour: STORM.ink,
      });
  part.join(seat, { at: [0, -CHAIN, 0] });
  return part;
}

/** A tree bent over by the wind. */
function bentTree(part: Part, [x, y, z]: Point, high: number, way: number, detail: Detail): void {
  part.add(
    'wood',
    sweep({
      path: [
        [x, y, z],
        [x + way * 0.12 * high, y + high * 0.45, z],
        [x + way * 0.45 * high, y + high * 0.82, z],
        [x + way * 0.8 * high, y + high * 0.95, z],
      ],
      rows: pick(detail, 16, 8, 3),
      sides: pick(detail, 9, 6, 4),
      radius: (along) => 0.17 * (1 - along * 0.75),
    }),
    { colour: '#6b4a35' },
  );
  const crown = blend(
    0.2,
    egg([x + way * 0.75 * high, y + high * 1.0, z], [0.62, 0.36, 0.52]),
    egg([x + way * 1.0 * high, y + high * 0.98, z + 0.1], [0.72, 0.26, 0.4]),
    egg([x + way * 0.52 * high, y + high * 0.94, z - 0.08], [0.42, 0.28, 0.42]),
  );
  const middle = x + way * 0.8 * high;
  part.add(
    'leaf',
    sculpt(
      crown,
      [middle - 1.6, y + high * 0.6, z - 0.8],
      [middle + 1.6, y + high * 1.4, z + 0.8],
      pick(detail, 0.1, 0.16, 0.3),
      (px, py) => (Math.sin(px * 9) * Math.sin(py * 11) > 0.2 ? '#5f8f45' : '#4a7a3a'),
    ),
  );
}

function base(detail: Detail): Part {
  const part = new Part();
  stage(part, 6.3, FLOOR, { edge: STORM.ink, floor: '#7f8a9c' }, detail);
  level(part, 'metal', 6.37, 0.035, FLOOR - 0.04, STORM.steel, detail);
  halo(part, 6.42, 0.16, 52, 0.045, detail);
  // The wind has painted a spiral on the floor.
  for (const shift of [0, 1, 2])
    part.add(
      'gloss',
      sheet(1, pick(detail, 80, 40, 14), (u, v) =>
        polar(
          shift * (TURN / 3) + v * 3.6 + (u - 0.5) * 0.24 * (1 - v * 0.55),
          2.0 + v * 4.1,
          FLOOR + 0.006,
        ),
      ),
      { colour: cycle([STORM.pale, STORM.rain, STORM.grey], shift) },
    );
  const sides = pick(detail, 40, 20, 10);
  // The twister touches down in a swirl of dust, round the mast that lifts it.
  part.add('metal', new CylinderGeometry(0.6, 0.6, 5, sides, 1, true), {
    at: [0, FLOOR + 2.5, 0],
    colour: STORM.pale,
  });
  const bands = pick(detail, 90, 40, 14);
  part.add(
    'gloss',
    sheet(1, bands, (u, v) => polar(-v * 6 * TURN, 0.625, 1.4 + v * 3.6 + (u - 0.5) * 0.2)),
    { colour: STORM.slate },
  );
  part.add(
    'matte',
    sheet(pick(detail, 64, 32, 14), pick(detail, 14, 7, 3), (u, v) => {
      const angle = u * TURN;
      const radius = 0.62 + 1.12 * (1 - v) ** 1.6 + 0.1 * Math.sin(angle * 4 + v * 7) * (1 - v);
      return polar(angle, radius, FLOOR + v * 1.15 + 0.05 * Math.sin(angle * 4 + v * 7));
    }),
    {
      colour: (x, y, z) =>
        Math.sin(Math.atan2(x, z) * 4 + (y - FLOOR) * 6) > 0 ? '#a8a08e' : '#8c8676',
    },
  );
  if (detail < 2)
    around(16, (angle, index) =>
      part.add('matte', blob(1), {
        at: polar(angle, 1.5 + 0.12 * Math.sin(index * 3), FLOOR + 0.1),
        size: 0.17 + 0.05 * Math.sin(index * 2),
        colour: cycle(['#b5ad9b', '#978f7d'], index),
      }),
    );
  surroundings(
    part,
    {
      halfWidth: 10.2,
      halfDepth: 10.2,
      entrance: -3,
      exit: 3,
      top: FLOOR,
      until: 6.15,
      round: 6.3,
    },
    detail,
  );
  // Wet paving, with puddles that shine.
  part.add(
    'matte',
    lathe(
      [
        [9.3, 0.02],
        [9.3, 0.07],
        [8, 0.07],
        [6.3, 0.07],
      ],
      pick(detail, 72, 36, 16),
    ),
    { colour: '#8d95a3' },
  );
  for (const [angle, out, wide, deep] of [
    [0.9, 7.7, 1.0, 0.6],
    [1.75, 8.1, 0.7, 0.5],
    [2.6, 7.6, 1.2, 0.7],
    [3.6, 8.0, 0.8, 0.55],
    [4.6, 7.7, 1.1, 0.65],
    [5.5, 8.0, 0.75, 0.5],
  ] as const)
    part.add('glass', new CylinderGeometry(1, 1, 0.02, pick(detail, 26, 14, 8)), {
      at: polar(angle, out, 0.078),
      turn: [0, angle, 0],
      size: [wide, 1, deep],
      colour: '#8fc3de',
    });
  nameBoard(
    part,
    'STORM SWINGER',
    {
      at: [0, 1.62, 10.2],
      high: 0.34,
      board: STORM.ink,
      trim: STORM.steel,
      ink: STORM.bolt,
      inkIs: 'glow',
      posts: STORM.slate,
    },
    detail,
  );
  cloud(
    part,
    [
      [-1.5, 2.12, 10.2, 0.3],
      [-1.15, 2.26, 10.2, 0.34],
      [-0.75, 2.14, 10.2, 0.28],
      [0.8, 2.12, 10.2, 0.28],
      [1.2, 2.26, 10.2, 0.35],
      [1.58, 2.12, 10.2, 0.28],
    ],
    STORM.grey,
    detail,
  );
  // Umbrellas stand in pots at the front, and the wind has had the trees at the back.
  for (const side of [-1, 1]) {
    for (const [dx, dz, high, lean, colours] of [
      [0, 0, 2.3, 0.14, [STORM.red, STORM.white]],
      [-0.95, 0.45, 1.75, -0.12, [STORM.bolt, STORM.slate]],
      [0.85, -0.7, 1.9, 0.1, [STORM.rain, STORM.white]],
    ] as const)
      part.join(umbrella(high, colours, detail), {
        at: [side * 8.5 + dx, 0.25, 8.4 + dz],
        turn: [lean, 0, -lean * side],
      });
    part.add(
      'matte',
      lathe(
        [
          [0, 0.3],
          [0.5, 0.3],
          [0.56, 0.36],
          [0.62, 0.34],
          [0.5, 0],
        ],
        pick(detail, 22, 12, 7),
      ),
      { at: [side * 8.5, 0, 8.4], colour: STORM.slate },
    );
    bentTree(part, [side > 0 ? 7.6 : -9.3, 0, -8.7], 2.6, 1, detail);
    bentTree(part, [side > 0 ? 8.7 : -8.9, 0, -7.0], 1.7, 0.6, detail);
    bush(part, [side * 9.1, 0, 2.6], 0.8, '#4b7a45', detail);
    bush(part, [side * 9.3, 0, -3.4], 0.95, '#557f48', detail);
  }
  // A weathervane spins on a post, with a golden bolt for its arrow.
  for (const [x, z, turn] of [
    [-9.3, -0.4, 0.4],
    [9.3, -0.4, 0.9],
  ] as const) {
    bar(part, 'metal', [x, 0, z], [x, 3.0, z], 0.05, STORM.ink, detail);
    const vane = new Part();
    bar(vane, 'metal', [-0.7, 0, 0], [0.7, 0, 0], 0.028, STORM.steel, detail);
    vane.add(
      'gold',
      plaque(
        polygon([
          [0.65, 0.18],
          [0.65, -0.18],
          [1.02, 0],
        ]),
        0.04,
        2,
      ),
      { colour: PAINT.gold },
    );
    vane.add(
      'gold',
      plaque(
        polygon([
          [-0.95, 0.26],
          [-0.8, 0],
          [-0.95, -0.26],
          [-0.5, -0.12],
          [-0.5, 0.12],
        ]),
        0.04,
        2,
      ),
      { colour: PAINT.gold },
    );
    vane.add('gold', plaque(bolt(0.75, 0.5), 0.05, 2), { at: [0, 0.82, 0], colour: PAINT.gold });
    part.join(vane, { at: [x, 2.85, z], turn: [0, turn, 0] });
    if (detail < 2)
      for (const way of [0, Math.PI / 2])
        bar(
          part,
          'metal',
          [x - Math.cos(way) * 0.4, 2.35, z - Math.sin(way) * 0.4],
          [x + Math.cos(way) * 0.4, 2.35, z + Math.sin(way) * 0.4],
          0.018,
          STORM.steel,
          1,
        );
  }
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    ring: ring(detail),
    lift: lift(detail),
    'chair-0': chair(STORM.red, STORM.bolt, detail),
    'chair-1': chair(STORM.bolt, STORM.slate, detail),
  }),
  shading: 0.45,
} satisfies ModelSource;
