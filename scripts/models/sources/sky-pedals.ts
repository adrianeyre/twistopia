import { ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import pedals from '../../../src/simulation/content/rides/sky-pedals.json' with { type: 'json' };
import { cutout, polygon, soft } from '../kit/buildings.ts';
import { PAINT, bar, barrel, bulb, finial, rounded, sheet, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { gable, platform } from '../kit/rustic.ts';
import {
  LYING,
  bricked,
  clockFace,
  dome,
  frontage,
  hullOf,
  lamp,
  pane,
  posy,
  propeller,
  roadWheel,
  seat,
  shadeTree,
  sign,
  turned,
} from '../kit/waterways-rides.ts';
import type { Hull, Point } from '../kit/waterways-rides.ts';

const [WAY_IN, WAY_OUT] = [-4.5, 4.5];
/** The rails run along X, a storey above the ground. */
const LINE_Z = -1.5;
const RAIL = pedals.motion.track.station;
const DECK = RAIL + 0.12;
const NEAR = LINE_Z + pedals.motion.track.halfWidth + 0.02;
const [TEAL, CREAM, COPPER, WOOD] = ['#3f7f6f', '#f7ecd2', '#c0714a', '#a9703f'];
const GOLD = PAINT.gold;

const between = (a: Point, b: Point, share: number): Point => [
  a[0] + (b[0] - a[0]) * share,
  a[1] + (b[1] - a[1]) * share,
  a[2] + (b[2] - a[2]) * share,
];

/** Cloth stretched over ribs. Each rib goes from the front edge to the back edge. */
function canvas(
  part: Part,
  ribs: readonly (readonly [Point, Point])[],
  {
    colours,
    arch,
    scallop,
    thick = 0.02,
  }: { colours: readonly string[]; arch: number; scallop: number; thick?: number },
  detail: Detail,
): void {
  const curve = ([a, b]: readonly [Point, Point], v: number): Point => {
    const [x, y, z] = between(a, b, v);
    return [x, y + Math.sin(v * Math.PI) * arch, z];
  };
  ribs.slice(1).forEach((rib, index) => {
    const before = ribs[index] as readonly [Point, Point];
    for (const under of [false, true]) {
      part.add(
        'cloth',
        sheet(
          pick(detail, 7, 4, 2),
          pick(detail, 8, 4, 2),
          (u, v) => {
            const swell = Math.sin(u * Math.PI);
            const along = v * (1 - scallop * swell);
            const [x, y, z] = between(curve(before, along), curve(rib, along), u);
            return [x, y + swell * Math.sin(v * Math.PI) * arch * 0.35 - (under ? 0.014 : 0), z];
          },
          under,
        ),
        { colour: colours[index % colours.length] ?? CREAM },
      );
    }
  });
  for (const rib of ribs) {
    const steps = pick(detail, 8, 5, 2);
    part.add(
      'wood',
      tube(
        Array.from({ length: steps + 1 }, (_, index) => curve(rib, index / steps)),
        thick,
        detail === 0 ? 1 : 2,
      ),
      { colour: WOOD },
    );
  }
  part.add(
    'wood',
    tube(
      ribs.map(([front]) => front),
      thick * 1.6,
      detail === 0 ? 1 : 2,
    ),
    { colour: WOOD },
  );
}

/** A gear that lies flat and faces +Z. */
function gear(
  radius: number,
  colour: string,
  detail: Detail,
  material: 'gold' | 'metal' = 'gold',
): Part {
  const part = new Part();
  const teeth = Math.max(8, Math.round(radius * 17));
  const outline: [number, number][] = [];
  for (let tooth = 0; tooth < teeth; tooth++) {
    for (const [share, reach] of [
      [0.0, 0.88],
      [0.28, 0.88],
      [0.38, 1],
      [0.72, 1],
      [0.82, 0.88],
    ] as const) {
      if (detail === 2 && share === 0.28) continue;
      const angle = ((tooth + share) / teeth) * Math.PI * 2;
      outline.push([Math.cos(angle) * radius * reach, Math.sin(angle) * radius * reach]);
    }
  }
  const spokes = 5;
  const holes =
    detail === 2
      ? []
      : Array.from({ length: spokes }, (_, spoke) => {
          const [from, to] = [spoke / spokes + 0.028, (spoke + 1) / spokes - 0.028].map(
            (at) => at * Math.PI * 2,
          ) as [number, number];
          const steps = pick(detail, 6, 3, 1);
          const ring = (reach: number, squeeze: number) =>
            Array.from({ length: steps + 1 }, (__, index): [number, number] => {
              const angle = from + squeeze + ((to - from - squeeze * 2) * index) / steps;
              return [Math.cos(angle) * radius * reach, Math.sin(angle) * radius * reach];
            });
          return [...ring(0.72, 0), ...ring(0.32, 0.12).reverse()];
        });
  const shape = polygon(outline);
  shape.holes.push(...holes.map((hole) => polygon(hole)));
  part.add(material, cutout(shape, 0.1, detail), { at: [0, 0, 0], colour });
  part.add(
    'metal',
    new CylinderGeometry(radius * 0.17, radius * 0.2, 0.2, pick(detail, 18, 10, 6)),
    {
      at: [0, 0, 0.07],
      turn: LYING,
      colour: PAINT.iron,
    },
  );
  return part;
}

/** A flying machine for two. The top of its rails is at 0, and it faces -Z. */
function flyer(detail: Detail): Part {
  const part = new Part();
  const hull: Hull = {
    length: 2.55,
    width: 1.36,
    rim: 0.66,
    keel: 0.13,
    floor: 0.2,
    sheer: [0.1, 0.16],
    ends: [0.3, 0.34],
    taper: [0.4, 0.42],
    square: 2.7,
    outside: TEAL,
    inside: '#b98550',
    edge: GOLD,
    edgeMaterial: 'gold',
  };
  const body = new Part();
  hullOf(body, hull, detail);
  part.join(body, { at: [0, 0, -0.08] });
  // Cream stripes and a row of rivets run down each side.
  for (const side of [-1, 1]) {
    part.add('gold', new CylinderGeometry(0.17, 0.17, 0.03, pick(detail, 22, 12, 7)), {
      at: [side * 0.685, 0.43, 0.02],
      turn: [0, 0, Math.PI / 2],
      colour: GOLD,
    });
    part.add('gloss', new CylinderGeometry(0.13, 0.13, 0.04, pick(detail, 22, 12, 7)), {
      at: [side * 0.69, 0.43, 0.02],
      turn: [0, 0, Math.PI / 2],
      colour: CREAM,
    });
    // The rollers that hold the rails.
    for (const z of [-0.75, 0.75]) {
      part.add('metal', new CylinderGeometry(0.1, 0.1, 0.07, pick(detail, 18, 10, 6)), {
        at: [side * 0.45, 0.1, z],
        turn: [0, 0, Math.PI / 2],
        colour: '#59626a',
      });
      part.add('metal', new CylinderGeometry(0.135, 0.135, 0.02, pick(detail, 18, 10, 6)), {
        at: [side * 0.385, 0.1, z],
        turn: [0, 0, Math.PI / 2],
        colour: '#8d959c',
      });
      bar(
        part,
        'metal',
        [side * 0.45, 0.1, z],
        [side * 0.36, 0.34, z * 0.9],
        0.03,
        PAINT.iron,
        detail,
      );
    }
    // Two lamps like the eyes of a dragonfly.
    part.add('gold', new SphereGeometry(0.2, pick(detail, 20, 12, 7), pick(detail, 14, 8, 5)), {
      at: [side * 0.21, 0.72, -1.2],
      colour: GOLD,
    });
    part.add('bulb', new SphereGeometry(0.175, pick(detail, 20, 12, 7), pick(detail, 14, 8, 5)), {
      at: [side * 0.225, 0.735, -1.265],
      colour: '#ffe39a',
    });
    // Struts up to the wing.
    for (const [z, top] of [
      [-0.72, -0.42],
      [0.62, 0.42],
    ] as const) {
      bar(part, 'wood', [side * 0.55, 0.66, z], [side * 0.72, 2.0, top], 0.024, WOOD, detail);
    }
    if (detail < 2) {
      bar(part, 'metal', [side * 0.55, 0.68, -0.7], [side * 0.72, 2.0, 0.42], 0.006, '#d9dde0', 2);
      bar(part, 'metal', [side * 0.55, 0.68, 0.6], [side * 0.72, 2.0, -0.42], 0.006, '#d9dde0', 2);
    }
  }
  // The wing over the riders' heads.
  const spots = [-1.2, -0.95, -0.48, 0, 0.48, 0.95, 1.2];
  canvas(
    part,
    spots.map((x) => {
      const tip = Math.abs(x) / 1.2;
      const y = 1.98 + tip ** 2 * 0.14;
      return [
        [x, y, -0.55 + tip ** 3 * 0.32],
        [x, y - 0.02, 0.72 - tip ** 3 * 0.3],
      ] as const;
    }),
    { colours: ['#f2a340', CREAM], arch: 0.1, scallop: 0.13 },
    detail,
  );
  for (const x of [-0.72, -0.24, 0.24, 0.72]) bulb(part, [x, 1.97, -0.6], 0.035, detail);
  // A dragonfly's tail lifts up over the propeller.
  part.add(
    'gloss',
    tube(
      [
        [0, 0.72, 0.95],
        [0, 1.2, 1.02],
        [0, 1.52, 1.22],
        [0, 1.62, 1.4],
      ],
      0.045,
      detail,
    ),
    { colour: TEAL },
  );
  canvas(
    part,
    [
      [
        [-0.42, 1.6, 1.14],
        [-0.34, 1.62, 1.42],
      ],
      [
        [0, 1.5, 0.98],
        [0, 1.6, 1.44],
      ],
      [
        [0.42, 1.6, 1.14],
        [0.34, 1.62, 1.42],
      ],
    ],
    { colours: ['#f2a340', '#f2a340'], arch: 0.03, scallop: 0.12, thick: 0.013 },
    detail,
  );
  bar(part, 'metal', [0, 0.78, 1.05], [0, 0.78, 1.38], 0.045, PAINT.iron, detail);
  for (const { x, y, z } of pedals.motion.seats) {
    seat(part, { at: [x, y, z], width: 0.52, back: 0.5, colour: '#b5402f' }, detail);
    part.add('wood', soft([0.4, 0.38, 0.34], 0.03, detail), {
      at: [x, 0.38, z + 0.04],
      colour: WOOD,
    });
  }
  // Handlebars, a horn and the bracket for the pedals.
  bar(part, 'metal', [0, 0.25, -0.98], [0, 1.02, -0.66], 0.028, PAINT.iron, detail);
  part.add(
    'gold',
    tube(
      [
        [-0.5, 1.0, -0.42],
        [-0.36, 1.05, -0.62],
        [0, 1.02, -0.66],
        [0.36, 1.05, -0.62],
        [0.5, 1.0, -0.42],
      ],
      0.02,
      detail === 0 ? 1 : 2,
    ),
    { colour: GOLD },
  );
  part.add('gold', new CylinderGeometry(0.022, 0.09, 0.2, pick(detail, 16, 9, 6)), {
    at: [0.18, 1.12, -0.74],
    turn: [Math.PI / 2, 0, 0],
    colour: GOLD,
  });
  part.add('gloss', new SphereGeometry(0.05, pick(detail, 12, 8, 5), 6), {
    at: [0.18, 1.12, -0.6],
    colour: '#17191d',
  });
  return part;
}

/** The pedals and the wheel for their chain. The axle is along X. */
function chainWheel(detail: Detail): Part {
  const part = new Part();
  part.join(gear(0.24, GOLD, detail), { at: [-0.05, 0, 0], turn: [0, Math.PI / 2, 0] });
  bar(part, 'metal', [-0.36, 0, 0], [0.36, 0, 0], 0.022, '#8d959c', detail);
  for (const side of [-1, 1]) {
    for (const [x, way] of [
      [side * 0.14, side],
      [side * 0.36, -side],
    ] as const) {
      bar(part, 'metal', [x, 0, 0], [x, way * 0.18, 0], 0.018, '#8d959c', detail);
      part.add('gloss', soft([0.13, 0.035, 0.09], 0.012, detail), {
        at: [x + (x > side * 0.2 === side > 0 ? 0 : side * 0.07), way * 0.18, 0],
        colour: '#b5402f',
      });
    }
  }
  return part;
}

/** A wooden bird with cloth wings that its inventor never quite got off the roof. */
function birdMachine(detail: Detail): Part {
  const part = new Part();
  const spin = turned(
    [
      [0, -1.7],
      [0.2, -1.35],
      [0.44, -0.5],
      [0.46, 0.25],
      [0.3, 0.85],
      [0.22, 1.1],
      [0, 1.2],
    ],
    detail,
    28,
  );
  part.add('wood', spin, { turn: [Math.PI / 2, 0, 0], colour: '#c98f4f' });
  for (const [z, radius] of [
    [-0.9, 0.36],
    [-0.35, 0.46],
    [0.2, 0.475],
    [0.65, 0.39],
  ] as const) {
    part.add(
      'gold',
      new TorusGeometry(radius, 0.025, pick(detail, 6, 4, 3), pick(detail, 30, 16, 9)),
      { at: [0, 0, z], colour: GOLD },
    );
  }
  // The head, with goggles and a long brass beak.
  part.add('wood', new SphereGeometry(0.34, pick(detail, 24, 14, 8), pick(detail, 16, 9, 6)), {
    at: [0, 0.3, 1.2],
    colour: TEAL,
  });
  part.add('gold', new ConeGeometry(0.17, 0.85, pick(detail, 18, 10, 6)), {
    at: [0, 0.22, 1.9],
    turn: [Math.PI / 2, 0, 0],
    colour: GOLD,
  });
  for (const side of [-1, 1]) {
    part.add(
      'gold',
      new TorusGeometry(0.13, 0.035, pick(detail, 8, 5, 3), pick(detail, 22, 12, 8)),
      { at: [side * 0.16, 0.42, 1.48], turn: [-0.2, side * 0.35, 0], colour: GOLD },
    );
    part.add('bulb', new SphereGeometry(0.12, pick(detail, 14, 8, 6), pick(detail, 10, 6, 4)), {
      at: [side * 0.155, 0.415, 1.45],
      size: [1, 1, 0.6],
      colour: '#ffe39a',
    });
    canvas(
      part,
      (
        [
          [
            [0.32, 0.12, 0.6],
            [0.28, 0.0, -1.0],
          ],
          [
            [1.25, 0.72, 0.8],
            [1.1, 0.3, -1.15],
          ],
          [
            [2.2, 1.0, 0.7],
            [2.1, 0.45, -1.2],
          ],
          [
            [3.05, 0.92, 0.35],
            [3.0, 0.42, -1.05],
          ],
          [
            [3.7, 0.6, -0.25],
            [3.65, 0.4, -0.75],
          ],
        ] as [Point, Point][]
      ).map(([a, b]) => [
        [a[0] * side, a[1], a[2]],
        [b[0] * side, b[1], b[2]],
      ]),
      { colours: [CREAM, '#f2a340'], arch: 0.16, scallop: 0.2, thick: 0.03 },
      detail,
    );
    bar(part, 'metal', [side * 0.4, -0.1, 0.1], [side * 1.7, 0.72, 0.1], 0.025, PAINT.iron, detail);
    part.join(gear(0.26, GOLD, detail), {
      at: [side * 0.46, 0.05, 0.1],
      turn: [0, (side * Math.PI) / 2, 0],
    });
    bar(
      part,
      'metal',
      [side * 0.2, -0.3, 0.3],
      [side * 0.45, -1.1, 0.35],
      0.05,
      PAINT.iron,
      detail,
    );
    bar(
      part,
      'metal',
      [side * 0.2, -0.3, -0.4],
      [side * 0.45, -1.1, -0.45],
      0.05,
      PAINT.iron,
      detail,
    );
  }
  canvas(
    part,
    [
      [
        [-0.15, 0, -1.2],
        [-0.8, 0.3, -1.65],
      ],
      [
        [0, 0.05, -1.2],
        [0, 0.42, -1.75],
      ],
      [
        [0.15, 0, -1.2],
        [0.8, 0.3, -1.65],
      ],
    ],
    { colours: ['#b5402f', '#b5402f'], arch: 0.04, scallop: 0.15 },
    detail,
  );
  return part;
}

/** The inventor's workshop, behind the rails. */
function workshop(part: Part, detail: Detail): void {
  const [left, right, back, front] = [-5.6, 3.1, -5.75, -3.15];
  const [cx, cz] = [(left + right) / 2, (back + front) / 2];
  const [mid, eave] = [2.45, 4.9];
  bricked(
    part,
    { left, right, front, back, low: 0.05, high: mid, brick: '#a8604a', trim: '#e6d6b2' },
    detail,
  );
  part.box(
    'matte',
    [right - left, eave - mid, front - back],
    { at: [cx, (eave + mid) / 2, cz], colour: CREAM },
    detail === 2 ? 99 : 1.4,
  );
  // Timber framing upstairs.
  const face = front + 0.03;
  for (const y of [mid + 0.2, eave - 0.1])
    part.box(
      'wood',
      [right - left + 0.08, 0.17, 0.12],
      { at: [cx, y, face], colour: '#5f3f28' },
      99,
    );
  const posts = [left, -3.6, -1.95, -0.55, 1.1, right];
  for (const x of posts)
    part.box(
      'wood',
      [0.17, eave - mid, 0.12],
      { at: [x, (eave + mid) / 2, face], colour: '#5f3f28' },
      99,
    );
  for (const x of [left, right]) {
    for (const z of [back, cz, front])
      part.box(
        'wood',
        [0.12, eave - mid, 0.17],
        { at: [x, (eave + mid) / 2, z], colour: '#5f3f28' },
        99,
      );
    for (const y of [mid + 0.2, eave - 0.1])
      part.box('wood', [0.12, 0.17, front - back], { at: [x, y, cz], colour: '#5f3f28' }, 99);
  }
  for (const x of [-4.6, 2.1]) {
    pane(
      part,
      { at: [x, 3.75, front + 0.04], wide: 1.25, high: 1.35, bars: [2, 3], frame: '#5f3f28' },
      detail,
    );
  }
  for (const x of [-4.4, -1.2, 1.9]) {
    pane(
      part,
      {
        at: [x, 1.35, front + 0.04],
        wide: 1.4,
        high: 1.2,
        bars: [2, 1],
        arch: true,
        frame: '#e6d6b2',
      },
      detail,
    );
  }
  // The back is framed too, with a row of small windows.
  for (const y of [mid + 0.2, eave - 0.1]) {
    part.box(
      'wood',
      [right - left + 0.08, 0.17, 0.12],
      { at: [cx, y, back - 0.03], colour: '#5f3f28' },
      99,
    );
  }
  for (const x of posts) {
    part.box(
      'wood',
      [0.17, eave - mid, 0.12],
      { at: [x, (eave + mid) / 2, back - 0.03], colour: '#5f3f28' },
      99,
    );
  }
  for (const x of [-4.6, -1.25, 2.1]) {
    pane(
      part,
      {
        at: [x, 3.75, back - 0.04],
        wide: 0.95,
        high: 1.0,
        turn: Math.PI,
        bars: [2, 2],
        frame: '#5f3f28',
      },
      detail,
    );
  }
  // A train of gears turns the hands of the clock.
  clockFace(part, [-1.25, 3.85, front + 0.1], 0.6, 4.4, detail);
  for (const [x, y, radius, colour, out] of [
    [-2.6, 3.55, 0.72, COPPER, 0.08],
    [-3.3, 4.35, 0.4, GOLD, 0.12],
    [0.12, 3.5, 0.8, GOLD, 0.08],
    [0.98, 4.28, 0.42, COPPER, 0.13],
  ] as const) {
    part.join(gear(radius, colour, detail), { at: [x, y, front + out] });
  }
  gable(
    part,
    {
      left: left - 0.3,
      right: right + 0.3,
      front: front + 0.4,
      back: back - 0.2,
      eave: eave - 0.05,
      ridge: 6.1,
      colour: '#4d6b74',
      rows: pick(detail, 6, 4, 2),
    },
    detail,
  );
  for (const [x, turn] of [
    [left, -Math.PI / 2],
    [right, Math.PI / 2],
  ] as const) {
    part.add(
      'matte',
      cutout(
        polygon([
          [-(front - back) / 2, eave - 0.05],
          [(front - back) / 2, eave - 0.05],
          [0, 5.95],
        ]),
        0.1,
        detail,
      ),
      { at: [x + (turn > 0 ? -0.05 : 0.05), 0, cz], turn: [0, turn, 0], colour: CREAM },
    );
  }
  // The bird sits on a cradle on the ridge.
  part.add('wood', soft([1.3, 0.16, 1.5], 0.04, detail), {
    at: [-1.6, 6.12, cz],
    colour: '#6b4527',
  });
  part.join(birdMachine(detail), {
    at: [-1.6, 7.25, cz + 0.05],
    turn: [-0.08, 0.22, 0],
    size: 0.98,
  });
  // A crooked copper chimney puffs at the other end.
  part.add(
    'metal',
    tube(
      [
        [2.3, 5.2, cz],
        [2.3, 6.3, cz],
        [2.55, 6.7, cz],
        [2.5, 7.3, cz],
      ],
      0.17,
      detail,
    ),
    { colour: COPPER },
  );
  part.add('metal', new CylinderGeometry(0.05, 0.38, 0.26, pick(detail, 20, 11, 7)), {
    at: [2.5, 7.58, cz],
    colour: COPPER,
  });
  bar(part, 'metal', [2.5, 7.2, cz], [2.5, 7.55, cz], 0.05, COPPER, 1);
}

/** A round tower with a copper dome and a telescope. */
function observatory(part: Part, detail: Detail): void {
  const [x, z, radius, top] = [5.95, -4.25, 1.3, 5.9];
  const sides = pick(detail, 40, 22, 12);
  part.add('matte', new CylinderGeometry(radius, radius + 0.1, top, sides, pick(detail, 6, 3, 1)), {
    at: [x, top / 2, z],
    colour: '#a8604a',
  });
  for (const [y, thick] of [
    [0.22, 0.44],
    [2.55, 0.2],
    [4.3, 0.14],
    [top, 0.28],
  ] as const) {
    part.add('matte', new CylinderGeometry(radius + 0.13, radius + 0.13, thick, sides), {
      at: [x, y, z],
      colour: '#e6d6b2',
    });
  }
  for (const y of [1.4, 3.45]) {
    pane(
      part,
      {
        at: [x, y, z + radius + 0.05],
        wide: 0.8,
        high: 1.25,
        arch: true,
        bars: [1, 2],
        frame: '#e6d6b2',
      },
      detail,
    );
  }
  for (let light = 0; light < 16; light++) {
    const angle = (light / 16) * Math.PI * 2;
    bulb(
      part,
      [x + Math.sin(angle) * (radius + 0.16), top, z + Math.cos(angle) * (radius + 0.16)],
      0.06,
      detail,
    );
  }
  part.join(gear(0.5, GOLD, detail), { at: [x, 5.05, z + radius + 0.02] });
  dome(
    part,
    [x, top + 0.14, z],
    radius + 0.02,
    1.45,
    { colours: ['#5aa08c', '#6bb09b'], ribs: 12, spike: 0.3 },
    detail,
  );
  // The telescope looks out through the dome, towards the front.
  const own = new Part();
  own.add('gold', new CylinderGeometry(0.27, 0.27, 1.3, pick(detail, 22, 12, 8)), {
    at: [0, 0.9, 0],
    colour: GOLD,
  });
  own.add('gloss', new CylinderGeometry(0.34, 0.34, 0.9, pick(detail, 22, 12, 8)), {
    at: [0, 1.75, 0],
    colour: TEAL,
  });
  for (const y of [1.32, 2.2])
    own.add('gold', new CylinderGeometry(0.38, 0.38, 0.1, pick(detail, 22, 12, 8)), {
      at: [0, y, 0],
      colour: GOLD,
    });
  own.add(
    'glass',
    new SphereGeometry(0.31, pick(detail, 20, 12, 8), 6, 0, Math.PI * 2, 0, Math.PI / 2),
    { at: [0, 2.2, 0], size: [1, 0.4, 1], colour: '#bfe3ee' },
  );
  part.join(own, { at: [x, top + 0.45, z + 0.1], turn: [0.95, -0.35, 0] });
}

/** What lies about under the platform. */
function clutter(part: Part, detail: Detail): void {
  part.add('wood', soft([2.2, 0.1, 0.8], 0.03, detail), {
    at: [0.9, 0.92, 0.9],
    colour: '#a9764a',
  });
  for (const x of [0.0, 1.8]) {
    for (const z of [0.6, 1.2])
      bar(part, 'wood', [x, 0.05, z], [x, 0.9, z], 0.05, '#6b4527', detail);
  }
  part.join(gear(0.3, COPPER, detail), { at: [0.4, 1.0, 0.9], turn: [-Math.PI / 2, 0, 0] });
  part.join(propeller(0.42, 3, { blade: WOOD, tip: '#b5402f', hub: PAINT.iron }, detail), {
    at: [1.4, 1.06, 0.9],
    turn: [-Math.PI / 2, 0, 0],
  });
  for (const [x, turn] of [
    [-1.0, 0.14],
    [-1.55, -0.1],
  ] as const) {
    part.join(
      roadWheel({ radius: 0.5, width: 0.07, spokes: 14, rim: '#8d959c', hub: GOLD }, detail),
      {
        at: [x, 0.56, 1.1],
        turn: [turn, Math.PI / 2, 0],
      },
    );
  }
  barrel(part, [-2.4, 0.06, 1.0], 1, detail);
  lamp(part, [2.7, 0.05, 1.5], 1.9, detail, { colour: TEAL, globes: 1 });
  lamp(part, [-2.9, 0.05, 1.5], 1.9, detail, { colour: TEAL, globes: 1 });
}

function site(detail: Detail): Part {
  const part = new Part();
  part.add('matte', rounded([17.7, 0.1, 11.7], 0.04, detail), {
    at: [0, 0.02, 0],
    colour: '#8aab68',
  });
  platform(
    part,
    {
      left: -5.6,
      right: 5.6,
      near: NEAR,
      far: 1.95,
      top: DECK,
      front: 5.3,
      ways: [WAY_IN, WAY_OUT],
    },
    detail,
  );
  workshop(part, detail);
  observatory(part, detail);
  clutter(part, detail);
  // The name hangs under the edge of the platform, between two gears.
  sign(
    part,
    'SKY PEDALS',
    { at: [0, DECK - 0.62, 2.05], wide: 4.9, high: 0.82, board: TEAL, size: 0.5 },
    detail,
  );
  for (const side of [-1, 1]) {
    part.join(gear(0.55, side < 0 ? COPPER : GOLD, detail), {
      at: [side * 2.85, DECK - 0.62, 2.06],
    });
    lamp(part, [side * 2.9, DECK, 1.6], 2.0, detail, { colour: TEAL, globes: 1 });
  }
  seat(
    part,
    { at: [0, DECK + 0.5, 1.45], width: 1.7, back: 0.5, colour: WOOD, legs: 0.45 },
    detail,
  );
  // A windmill for the workshop's tools, and a garden in front.
  const mill: Point = [-7.6, 0, -3.6];
  for (const [dx, dz] of [
    [-0.75, -0.75],
    [0.75, -0.75],
    [0.75, 0.75],
    [-0.75, 0.75],
  ] as const) {
    bar(
      part,
      'wood',
      [mill[0] + dx, 0, mill[2] + dz],
      [mill[0] + dx * 0.2, 5.6, mill[2] + dz * 0.2],
      0.08,
      TEAL,
      detail,
    );
  }
  for (const y of [1.4, 2.8, 4.2]) {
    const reach = 0.75 * (1 - (y / 5.6) * 0.8);
    for (const [ax, az, bx, bz] of [
      [-1, -1, 1, -1],
      [1, -1, 1, 1],
      [1, 1, -1, 1],
      [-1, 1, -1, -1],
    ] as const) {
      bar(
        part,
        'wood',
        [mill[0] + ax * reach, y, mill[2] + az * reach],
        [mill[0] + bx * reach, y, mill[2] + bz * reach],
        0.04,
        CREAM,
        detail === 0 ? 1 : 2,
      );
    }
  }
  part.join(
    propeller(1.25, 10, { blade: CREAM, tip: '#b5402f', hub: PAINT.iron }, detail === 0 ? 1 : 2),
    { at: [mill[0], 5.8, mill[2] + 0.5] },
  );
  bar(
    part,
    'metal',
    [mill[0], 5.8, mill[2] + 0.45],
    [mill[0], 5.8, mill[2] - 1.1],
    0.06,
    PAINT.iron,
    detail,
  );
  part.add('gloss', soft([0.05, 0.7, 0.8], 0.02, detail), {
    at: [mill[0], 5.85, mill[2] - 1.3],
    colour: '#b5402f',
  });
  finial(part, [mill[0], 5.85, mill[2]], 0.16, detail);
  shadeTree(part, [7.7, 0, 3.4], 4.0, detail);
  shadeTree(part, [-7.7, 0, 3.2], 3.6, detail);
  for (const [x, colour] of [
    [-2.4, '#f2a340'],
    [-1.2, '#b5402f'],
    [0, '#fbf3df'],
    [1.2, '#b5402f'],
    [2.4, '#f2a340'],
  ] as const) {
    posy(part, [x, 0.06, 4.4 - Math.abs(x) * 0.12], 0.46, detail, colour);
  }
  frontage(part, 8.85, [4.2, 5.85], [WAY_IN, WAY_OUT], detail);
  return part;
}

export default {
  build: (detail) => ({
    static: site(detail),
    flyer: flyer(detail),
    propeller: propeller(0.55, 3, { blade: '#c98f4f', tip: '#b5402f', hub: PAINT.iron }, detail),
    'chain-wheel': chainWheel(detail),
  }),
  shading: 0.55,
  isApart: true,
} satisfies ModelSource;
