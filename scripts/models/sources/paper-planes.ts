import {
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  SphereGeometry,
} from 'three';
import { cutout, polygon, soft } from '../kit/buildings.ts';
import { PAINT, bar, lathe, rounded, tube } from '../kit/fairground.ts';
import {
  TURN,
  around,
  booth,
  bulbRing,
  bush,
  hoopAt,
  put,
  round,
  shadedApart,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump, sweep } from '../kit/plants.ts';
import { lettering } from '../kit/round.ts';
import { faceted } from '../kit/scenery.ts';
import { bench, inlay, platform } from '../kit/spinners.ts';

/** As in the Ride's definition: the floor, the hinges, and the length of an arm. */
const FLOOR = 0.3;
const HUB = { radius: 1.2, height: 1.8 };
const ARM = 4.3;

const PAPER = '#fbf7ea';
const LINE = '#8fb4dc';
const MARGIN = '#dd6a62';
const DESK = '#c08a50';
const GRAPHITE = '#33363c';
const RED = '#d2392f';
const BLUE = '#2f6fb5';

/** A pencil that has been used a little, standing on its flat end. */
function pencil(
  part: Part,
  at: Point,
  turn: Point,
  long: number,
  thick: number,
  colour: string,
  detail: Detail,
  tip = colour,
): void {
  const own = new Part();
  own.add('gloss', faceted(new CylinderGeometry(thick, thick, long, 6)), {
    at: [0, long / 2, 0],
    colour,
  });
  own.add('wood', new ConeGeometry(thick, thick * 3, pick(detail, 18, 12, 6)), {
    at: [0, long + thick * 1.5, 0],
    colour: '#e6bd86',
  });
  own.add('gloss', new ConeGeometry(thick * 0.36, thick * 1.1, pick(detail, 12, 8, 5)), {
    at: [0, long + thick * 2.48, 0],
    colour: tip,
  });
  if (detail < 2) {
    own.add(
      'gold',
      new CylinderGeometry(thick * 1.03, thick * 1.03, thick * 1.1, pick(detail, 16, 9, 6)),
      {
        at: [0, thick * 0.8, 0],
        colour: PAINT.gold,
      },
    );
    own.add(
      'gloss',
      new CylinderGeometry(thick * 0.95, thick * 0.9, thick * 0.6, pick(detail, 16, 9, 6)),
      {
        at: [0, 0, 0],
        colour: '#ef8f9c',
      },
    );
  }
  part.join(own, { at, turn });
}

/** A hardback book that lies flat, with its pages showing. */
function book(
  part: Part,
  y: number,
  high: number,
  spin: number,
  cover: string,
  detail: Detail,
  size = 1,
): void {
  const own = new Part();
  const [wide, deep] = [2.45 * size, 1.9 * size];
  for (const side of [0.04, high - 0.04]) {
    own.add('gloss', soft([wide, 0.08, deep], 0.025, detail), { at: [0, side, 0], colour: cover });
  }
  own.add('gloss', soft([0.1, high, deep], 0.035, detail), {
    at: [-wide / 2 + 0.03, high / 2, 0],
    colour: cover,
  });
  own.add('matte', soft([wide - 0.16, high - 0.14, deep - 0.14], 0.02, detail), {
    at: [0.02, high / 2, 0],
    colour: PAPER,
  });
  if (detail < 2) {
    for (const z of [-0.62, 0.62]) {
      own.add('gold', soft([0.03, high * 0.92, 0.06], 0.008, detail), {
        at: [-wide / 2 - 0.03, high / 2, z * size],
        colour: PAINT.gold,
      });
    }
    own.add('gold', soft([0.02, high * 0.4, 0.7 * size], 0.006, detail), {
      at: [-wide / 2 - 0.03, high / 2, 0],
      colour: PAINT.gold,
    });
    for (let page = 1; page < 5; page++) {
      own.box(
        'matte',
        [wide - 0.14, 0.012, deep - 0.12],
        { at: [0.02, 0.08 + ((high - 0.16) * page) / 5, 0], colour: '#cfc6ae' },
        9,
      );
    }
  }
  part.join(own, { at: [0, y, 0], turn: [0, spin, 0] });
}

function desk(part: Part, detail: Detail): void {
  // Ruled lines across the page, cut off where the round floor ends.
  const radius = 6.42;
  const lines = pick(detail, 23, 23, 11);
  for (let index = 0; index < lines; index++) {
    const z = ((index + 0.5) / lines - 0.5) * 2 * radius * 0.97;
    const half = Math.sqrt(radius ** 2 - z ** 2);
    part.box('matte', [half * 2, 0.012, 0.05], { at: [0, FLOOR + 0.004, z], colour: LINE }, 1.2);
  }
  const x = -4.9;
  const half = Math.sqrt(radius ** 2 - x ** 2);
  for (const shift of [0, 0.14]) {
    part.box(
      'matte',
      [0.05, 0.014, half * 2 - shift],
      { at: [x + shift, FLOOR + 0.008, 0], colour: MARGIN },
      1.2,
    );
  }
  if (detail < 2) {
    // Sums, marked by the teacher, and a small drawing of an aeroplane's loop.
    const sums = new Part();
    lettering(
      sums,
      'WELL DONE',
      { at: [0, 0, 0], height: 0.42, colour: RED, material: 'matte' },
      detail,
    );
    part.join(sums, { at: [2.4, FLOOR, 5.0], turn: [-Math.PI / 2, 0, 0.12] });
    part.add(
      'matte',
      tube(
        [
          [-3.9, 0, 2.2],
          [-3.2, 0, 3.0],
          [-2.1, 0, 3.3],
          [-1.2, 0, 2.7],
          [-1.5, 0, 2.0],
          [-2.3, 0, 2.3],
          [-2.0, 0, 3.3],
          [-0.6, 0, 4.2],
          [0.5, 0, 4.3],
        ],
        0.035,
        detail,
      ),
      { at: [0, FLOOR, 0.5], size: [1, 0.4, 1], colour: BLUE },
    );
    for (const [px, pz, size] of [
      [3.6, -3.4, 0.42],
      [4.2, -3.9, 0.16],
      [3.1, -4.1, 0.12],
    ] as const) {
      part.add('gloss', new CylinderGeometry(size, size * 1.04, 0.02, 18), {
        at: [px, FLOOR + 0.008, pz],
        colour: '#28406e',
      });
    }
  }
  // A pencil sharpener, an eraser, crayons, an apple and paper that went wrong.
  const eraser = new Part();
  eraser.add('matte', rounded([0.62, 0.42, 1.25], 0.09, detail), {
    at: [0, 0.21, 0],
    colour: '#f5f1e6',
  });
  eraser.add('gloss', rounded([0.66, 0.46, 0.8], 0.03, detail), {
    at: [0, 0.21, 0.24],
    colour: BLUE,
  });
  eraser.add('gloss', soft([0.67, 0.47, 0.12], 0.02, detail), {
    at: [0, 0.21, 0.1],
    colour: PAPER,
  });
  put(part, eraser, [6.35, 0.08, -5.9], 0.6);
  const sharpener = new Part();
  sharpener.add('metal', rounded([0.85, 0.5, 0.62], 0.06, detail), {
    at: [0, 0.25, 0],
    colour: '#c3cbd2',
  });
  sharpener.add('metal', soft([0.8, 0.05, 0.4], 0.015, detail), {
    at: [0, 0.52, 0.04],
    turn: [0.16, 0, 0],
    colour: '#eef2f4',
  });
  if (detail < 2) {
    sharpener.add('matte', new CylinderGeometry(0.17, 0.1, 0.06, 18), {
      at: [0.42, 0.24, 0],
      turn: [0, 0, -Math.PI / 2],
      colour: GRAPHITE,
    });
    sharpener.add('gold', new CylinderGeometry(0.06, 0.06, 0.05, 12), {
      at: [0, 0.56, 0.04],
      colour: PAINT.brass,
    });
    // A curl of shavings.
    sharpener.add(
      'wood',
      sweep({
        path: Array.from({ length: 14 }, (_, index): Point => {
          const [sx, , sz] = round(index * 0.8, 0.12 + index * 0.012, 0);
          return [0.72 + sx, 0.1 + index * 0.016, 0.35 + sz];
        }),
        rows: 40,
        sides: 4,
        radius: () => 0.035,
      }),
      { colour: '#e6bd86' },
    );
  }
  put(part, sharpener, [5.3, 0.08, -6.6], -0.4);
  for (const [cx, cy, cz, spin, colour] of [
    [-6.2, 0.24, -6.3, 0.5, RED],
    [-6.5, 0.24, -5.8, 0.85, '#3f9a4d'],
    [-6.25, 0.52, -6.0, 0.2, '#f2b632'],
  ] as const) {
    const crayon = new Part();
    crayon.add('matte', new CylinderGeometry(0.16, 0.16, 1.35, pick(detail, 16, 9, 6)), { colour });
    crayon.add('matte', new ConeGeometry(0.13, 0.3, pick(detail, 16, 9, 6)), {
      at: [0, 0.82, 0],
      colour,
    });
    crayon.add('matte', new CylinderGeometry(0.165, 0.165, 0.9, pick(detail, 16, 9, 6), 1, true), {
      at: [0, -0.05, 0],
      colour: PAPER,
    });
    if (detail < 2)
      crayon.add('matte', new CylinderGeometry(0.168, 0.168, 0.5, 16, 1, true), {
        at: [0, -0.05, 0],
        colour,
      });
    part.join(crayon, { at: [cx, cy, cz], turn: [Math.PI / 2, 0, spin] });
  }
  part.add(
    'gloss',
    lathe(
      [
        [0, 0.05],
        [0.24, 0],
        [0.42, 0.2],
        [0.48, 0.45],
        [0.38, 0.72],
        [0.16, 0.8],
        [0, 0.72],
      ],
      pick(detail, 26, 14, 8),
    ),
    {
      at: [6.45, 0.08, 5.8],
      colour: RED,
    },
  );
  bar(part, 'wood', [6.45, 0.8, 5.8], [6.52, 1.1, 5.82], 0.03, PAINT.darkOak, detail);
  part.add('leaf', new SphereGeometry(0.17, 10, 6), {
    at: [6.66, 1.02, 5.84],
    size: [1.2, 0.18, 0.6],
    turn: [0, 0, 0.35],
    colour: '#5b9a43',
  });
  for (const [bx, bz, size] of [
    [6.75, 4.6, 0.3],
    [5.7, 6.6, 0.24],
    [-6.7, -4.4, 0.32],
    [-5.0, -6.75, 0.26],
  ] as const) {
    part.add(
      'matte',
      faceted(clump([size, size * 0.9, size], pick(detail, 9, 7, 5), pick(detail, 7, 5, 4), 0.3)),
      {
        at: [bx, 0.08 + size * 0.75, bz],
        colour: PAPER,
      },
    );
  }
  put(part, booth({ wall: BLUE, roof: RED, trim: PAPER }, detail), [-6.4, 0.02, 6.2], 0.7, 0.74);
  bush(part, [6.75, 0.05, -4.3], 0.62, '#5b9a4c', detail, '#f2b632');
  bush(part, [-6.75, 0.05, 4.3], 0.6, '#5b9a4c', detail, RED);
}

/** The pot of pencils on a pile of books. The arms turn between the two. */
function pot(part: Part, detail: Detail): void {
  book(part, FLOOR, 0.42, 0.25, '#2f7d5c', detail, 1.12);
  book(part, FLOOR + 0.42, 0.34, -0.35, RED, detail);
  book(part, FLOOR + 0.76, 0.36, 0.7, BLUE, detail, 0.88);
  const sides = pick(detail, 48, 24, 12);
  part.add('metal', new CylinderGeometry(0.6, 0.7, 1.3, pick(detail, 24, 12, 7)), {
    at: [0, 1.95, 0],
    colour: GRAPHITE,
  });
  part.add(
    'gloss',
    lathe(
      [
        [0, 2.42],
        [1.2, 2.42],
        [1.34, 2.5],
        [1.36, 2.62],
        [1.42, 4.6],
        [1.5, 4.68],
        [1.5, 4.8],
        [1.42, 4.86],
        [1.34, 4.8],
        [1.3, 3.9],
        [0, 3.9],
      ],
      sides,
    ),
    { colour: (x, y, z) => (Math.hypot(x, z) < 1.32 && y > 3 ? GRAPHITE : '#f0b73a') },
  );
  for (const [y, radius] of [
    [2.78, 1.38],
    [4.42, 1.425],
  ] as const) {
    part.add('gloss', new CylinderGeometry(radius, radius, 0.12, sides, 1, true), {
      at: [0, y, 0],
      colour: RED,
    });
  }
  bulbRing(part, 1.52, 4.74, 26, 0.045, detail);
  // A paper aeroplane is drawn on each side, and a gold star between them.
  if (detail < 2) {
    around(4, (angle) => {
      const glider = polygon([
        [-0.55, -0.2],
        [0.62, 0.3],
        [0.1, -0.42],
        [0, -0.16],
        [-0.12, -0.3],
        [-0.12, -0.1],
      ]);
      part.add('gloss', cutout(glider, 0.04, detail), {
        at: round(angle, 1.385, 3.62),
        turn: [0, angle, 0],
        colour: PAPER,
      });
      lettering(
        part,
        'ABC',
        {
          at: round(angle + TURN / 8, 1.41, 3.6),
          turn: angle + TURN / 8,
          height: 0.42,
          colour: BLUE,
          material: 'gloss',
        },
        detail,
      );
    });
  }
  pencil(part, [0.1, 2.9, 0.1], [0.03, 0.2, 0.02], 4.7, 0.3, '#f2b632', detail, GRAPHITE);
  pencil(part, [0.6, 2.9, 0.2], [0.1, 0, -0.2], 3.7, 0.24, RED, detail);
  pencil(part, [-0.55, 2.9, 0.35], [0.15, 0.4, 0.2], 3.4, 0.24, BLUE, detail);
  pencil(part, [-0.15, 2.9, -0.65], [-0.2, 0.1, 0.05], 3.9, 0.25, '#3f9a4d', detail);
  pencil(part, [0.55, 2.9, -0.5], [-0.17, 0.3, -0.16], 3.1, 0.22, '#8a55b0', detail);
  // A ruler and a paintbrush stand among them.
  const ruler = new Part();
  ruler.add('wood', soft([0.62, 4.6, 0.08], 0.02, detail), { at: [0, 2.3, 0], colour: '#e2b56f' });
  for (let tick = 0; tick < pick(detail, 34, 17, 0); tick++) {
    const long = tick % 5 ? 0.13 : 0.24;
    ruler.box(
      'gloss',
      [long, 0.022, 0.1],
      { at: [-0.3 + long / 2, 0.9 + tick * (3.5 / pick(detail, 34, 17, 1)), 0], colour: GRAPHITE },
      9,
    );
  }
  part.join(ruler, { at: [-0.75, 2.9, -0.2], turn: [-0.03, 0.5, 0.16] });
  const brush = new Part();
  brush.add('gloss', new CylinderGeometry(0.1, 0.14, 3.6, pick(detail, 14, 8, 5)), {
    at: [0, 1.8, 0],
    colour: '#7a3320',
  });
  brush.add('metal', new CylinderGeometry(0.17, 0.12, 0.5, pick(detail, 14, 8, 5)), {
    at: [0, 3.8, 0],
    colour: '#c3cbd2',
  });
  brush.add(
    'cloth',
    lathe(
      [
        [0.16, 0],
        [0.22, 0.2],
        [0.17, 0.5],
        [0.05, 0.82],
        [0, 0.9],
      ],
      pick(detail, 16, 9, 6),
    ),
    { at: [0, 4.0, 0], colour: '#38a0b0' },
  );
  part.join(brush, { at: [0.05, 2.9, 0.8], turn: [0.22, 0, -0.06] });
}

function base(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      width: 5,
      depth: 5,
      door: 3,
      paving: DESK,
      edge: '#8a5a30',
      radius: 6.55,
      top: FLOOR,
      side: '#e7dfca',
      floor: PAPER,
      trim: MARGIN,
      steps: '#a8733f',
    },
    detail,
  );
  desk(part, detail);
  pot(part, detail);
  inlay(part, 'matte', { inner: 1.4, outer: 1.75, y: FLOOR + 0.014, colour: MARGIN }, detail);
  return part;
}

/** A roll of sticky tape turns on the pot's stand and holds the arms. */
function hub(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 48, 24, 12);
  part.add(
    'gloss',
    lathe(
      [
        [0.72, -0.3],
        [1.02, -0.3],
        [1.06, -0.26],
        [1.06, 0.26],
        [1.02, 0.3],
        [0.72, 0.3],
      ],
      sides,
    ),
    {
      at: [0, HUB.height, 0],
      colour: (x, _, z) => (Math.hypot(x, z) > 0.95 ? '#e9c987' : PAPER),
    },
  );
  for (const y of [-0.3, 0.3]) hoopAt(part, 'gloss', 1.04, 0.035, HUB.height + y, RED, detail);
  around(10, (angle) => {
    for (const side of [-1, 1]) {
      part.add('metal', soft([0.05, 0.3, 0.3], 0.02, detail), {
        at: [
          Math.sin(angle) * 1.17 + Math.cos(angle) * side * 0.2,
          HUB.height,
          Math.cos(angle) * 1.17 - Math.sin(angle) * side * 0.2,
        ],
        turn: [0, angle, 0],
        colour: '#c3cbd2',
      });
    }
  });
  return part;
}

/** A wooden ruler, with centimetres marked along both edges. */
function arm(detail: Detail): Part {
  const part = new Part();
  part.add('wood', soft([0.3, 0.09, ARM], 0.02, detail), {
    at: [0, 0, -ARM / 2],
    colour: '#e2b56f',
  });
  part.add('metal', soft([0.07, 0.12, ARM - 0.3], 0.02, detail), {
    at: [0, -0.09, -ARM / 2],
    colour: '#c3cbd2',
  });
  part.add('metal', new CylinderGeometry(0.085, 0.085, 0.46, pick(detail, 14, 8, 5)), {
    turn: [0, 0, Math.PI / 2],
    colour: '#c3cbd2',
  });
  part.add('gloss', new CylinderGeometry(0.13, 0.13, 0.12, pick(detail, 16, 9, 6)), {
    at: [0, 0.03, -ARM],
    colour: RED,
  });
  if (detail === 2) return part;
  const ticks = pick(detail, 42, 21, 0);
  for (let tick = 1; tick < ticks; tick++) {
    const long = tick % 5 ? 0.07 : 0.12;
    for (const side of [-1, 1]) {
      part.box(
        'gloss',
        [long, 0.012, 0.018],
        { at: [side * (0.15 - long / 2), 0.045, (-tick / ticks) * (ARM - 0.15)], colour: GRAPHITE },
        9,
      );
    }
  }
  for (let index = 1; index < pick(detail, 9, 5, 0); index++) {
    part.add('bulb', new SphereGeometry(0.035, 8, 5), {
      at: [0, 0.065, (-index / pick(detail, 9, 5, 1)) * ARM],
      colour: PAINT.bulb,
    });
  }
  return part;
}

type Sheet = 'lined' | 'squared' | 'news' | 'stars';

/** A sheet of paper that can be seen from both sides, through some corners in order. */
function fold(part: Part, corners: readonly Point[], colour: string, thick = 0.02): void {
  const [a, b, c] = corners as [Point, Point, Point];
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const normal = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] as const;
  const size = Math.hypot(...normal);
  const lift = normal.map((each) => (each / size) * thick * 0.5) as [number, number, number];
  const positions: number[] = [];
  const move = (point: Point, side: number): Point => [
    point[0] + lift[0] * side,
    point[1] + lift[1] * side,
    point[2] + lift[2] * side,
  ];
  for (let index = 1; index < corners.length - 1; index++) {
    const [p, q] = [corners[index] as Point, corners[index + 1] as Point];
    positions.push(
      ...move(a, 1),
      ...move(p, 1),
      ...move(q, 1),
      ...move(a, -1),
      ...move(q, -1),
      ...move(p, -1),
    );
  }
  corners.forEach((from, index) => {
    const to = corners[(index + 1) % corners.length] as Point;
    positions.push(
      ...move(from, -1),
      ...move(to, -1),
      ...move(to, 1),
      ...move(from, -1),
      ...move(to, 1),
      ...move(from, 1),
    );
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  part.add('matte', geometry, { colour });
}

/** A paper dart for one, which faces -Z. */
function dart(kind: Sheet, detail: Detail): Part {
  const part = new Part();
  const { sheet, back, seat } = {
    lined: { sheet: PAPER, back: '#efe8d2', seat: RED },
    squared: { sheet: '#eaf4ea', back: '#d3e6d6', seat: BLUE },
    news: { sheet: '#ddd8ca', back: '#c9c3b2', seat: '#3f9a4d' },
    stars: { sheet: '#3b4f9c', back: '#5b74c8', seat: '#f2b632' },
  }[kind];
  const nose: Point = [0, 0.52, -1.32];
  const tail = 1.12;
  for (const side of [-1, 1]) {
    const shoulder: Point = [side * 0.32, 0.62, -0.36];
    const root: Point = [side * 0.32, 0.64, tail];
    const tip: Point = [side * 1.12, 0.72, tail - 0.06];
    const keelFront: Point = [side * 0.04, 0.2, -1.0];
    const keelMiddle: Point = [side * 0.2, 0.1, -0.42];
    const keelBack: Point = [side * 0.18, 0.1, tail - 0.08];
    // The wing, its folded edge, and the side of the body.
    fold(part, [nose, shoulder, root, tip], sheet);
    fold(part, [nose, keelFront, keelMiddle, shoulder], back);
    fold(part, [shoulder, keelMiddle, keelBack, root], back);
    if (detail === 2) continue;
    // Marks on the paper, a hair above the wing. `u` runs back from the nose, and `v` outwards.
    const onWing = (u: number, v: number): Point => {
      const inner: Point =
        u < 0.374
          ? [
              shoulder[0] * (u / 0.374),
              nose[1] + (shoulder[1] - nose[1]) * (u / 0.374),
              nose[2] + (shoulder[2] - nose[2]) * (u / 0.374),
            ]
          : [
              root[0],
              shoulder[1] + (root[1] - shoulder[1]) * ((u - 0.374) / 0.626),
              shoulder[2] + (root[2] - shoulder[2]) * ((u - 0.374) / 0.626),
            ];
      const outer: Point = [
        tip[0] * u,
        nose[1] + (tip[1] - nose[1]) * u,
        nose[2] + (tip[2] - nose[2]) * u,
      ];
      return [
        inner[0] + (outer[0] - inner[0]) * v,
        inner[1] + (outer[1] - inner[1]) * v + 0.018,
        inner[2] + (outer[2] - inner[2]) * v,
      ];
    };
    const stroke = (from: Point, to: Point, wide: number, colour: string) =>
      bar(part, 'matte', from, to, wide, colour, 2);
    if (kind === 'lined' || kind === 'squared') {
      for (let line = 0; line < 9; line++) {
        const u = 0.3 + line * 0.08;
        stroke(onWing(u, 0.04), onWing(u, 0.96), 0.008, kind === 'lined' ? LINE : '#7fb394');
      }
      if (kind === 'lined') stroke(onWing(0.42, 0.28), onWing(0.99, 0.28), 0.009, MARGIN);
      else
        for (const v of [0.2, 0.4, 0.6, 0.8])
          stroke(onWing(0.3, v), onWing(0.99, v), 0.008, '#7fb394');
    } else if (kind === 'news') {
      stroke(onWing(0.93, 0.1), onWing(0.93, 0.9), 0.03, GRAPHITE);
      for (let line = 0; line < 9; line++) {
        const u = 0.4 + line * 0.055;
        stroke(onWing(u, 0.08), onWing(u, 0.44), 0.01, '#6d6a62');
        stroke(onWing(u, 0.54), onWing(u, 0.92), 0.01, '#6d6a62');
      }
    } else {
      for (let dot = 0; dot < 16; dot++) {
        part.add('gloss', new SphereGeometry(0.024 + (dot % 3) * 0.012, 7, 4), {
          at: onWing(0.36 + ((dot * 0.618) % 1) * 0.6, 0.1 + ((dot * 0.38) % 1) * 0.8),
          size: [1, 0.3, 1],
          colour: dot % 3 ? '#f7e9b0' : '#f2b632',
        });
      }
    }
  }
  fold(
    part,
    [
      [0.2, 0.1, -0.42],
      [-0.2, 0.1, -0.42],
      [-0.18, 0.1, tail - 0.08],
      [0.18, 0.1, tail - 0.08],
    ],
    back,
  );
  fold(
    part,
    [
      [-0.04, 0.2, -1.0],
      [0.04, 0.2, -1.0],
      [0.2, 0.1, -0.42],
      [-0.2, 0.1, -0.42],
    ],
    back,
  );
  bar(part, 'metal', [0, 0, 0], [0, 0.16, 0], 0.07, '#c3cbd2', detail);
  put(
    part,
    bench({ width: 0.52, pad: seat, shell: back, back: 0.62, riders: 1 }, detail),
    [0, 0.58, 0.18],
  );
  part.add('gloss', soft([0.34, 0.36, 0.4], 0.04, detail), { at: [0, 0.32, 0.24], colour: seat });
  if (detail === 2) return part;
  // A paper clip holds the nose together.
  part.add(
    'metal',
    tube(
      [
        [0.045, 0.5, -1.02],
        [0.045, 0.3, -1.02],
        [0.045, 0.24, -0.94],
        [0.045, 0.3, -0.86],
        [0.045, 0.56, -0.86],
        [0.045, 0.62, -0.94],
        [0.045, 0.56, -1.06],
      ],
      0.014,
      1,
    ),
    { colour: '#dfe5e8' },
  );
  part.add('bulb', new SphereGeometry(0.05, 10, 7), { at: [0, 0.53, -1.33], colour: PAINT.bulb });
  for (const side of [-1, 1]) {
    part.add('bulb', new SphereGeometry(0.04, 9, 6), {
      at: [side * 1.1, 0.74, tail - 0.08],
      colour: PAINT.bulb,
    });
  }
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  hub: hub(detail),
  arm: arm(detail),
  'car-0': dart('lined', detail),
  'car-1': dart('stars', detail),
  'car-2': dart('news', detail),
  'car-3': dart('squared', detail),
})) satisfies ModelSource;
