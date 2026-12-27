import { CylinderGeometry, TorusGeometry } from 'three';
import { cutout, polygon } from '../kit/buildings.ts';
import { PAINT, bar, planks, rounded, tube } from '../kit/fairground.ts';
import { bale, bush, orchardTree } from '../kit/grounds.ts';
import { Part, between, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import {
  around,
  blob,
  cycle,
  drum,
  hoop,
  lettering,
  onWheel,
  plaque,
  polar,
  roof,
  star,
  surroundings,
} from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { TURN, band, bench, boardingDeck, glint, rims, turned, twoSided } from '../kit/wheels.ts';

/** These follow the Ride's definition. */
const RADIUS = 8;
const AXLE = 11.25;
const CABINS = 8;
const RIM = 1.46;
const SEAT = { x: 0.64, y: -1.75 };
const FLOOR = 0.45;

const CASTLE = {
  stone: '#cbc3b0',
  pale: '#ded7c6',
  dark: '#9b9384',
  slit: '#2b2622',
  wood: '#7a4f32',
  oak: '#5b3a26',
  gold: '#dba93f',
  iron: '#4a4c52',
  water: '#3f86a0',
} as const;

const HOUSES = [
  { main: '#c0322f', other: '#f4e7c3' },
  { main: '#2b57a6', other: '#f2c14a' },
  { main: '#2f7d4a', other: '#f4e7c3' },
  { main: '#6d3f97', other: '#f2c14a' },
] as const;
type House = (typeof HOUSES)[number];

/** Square blocks that stand up along the top of a round wall. */
function crown(
  part: Part,
  at: Point,
  radius: number,
  count: number,
  size: Point,
  detail: Detail,
): void {
  around(count, (angle) => {
    const [x, , z] = polar(angle, radius, 0);
    part.add('matte', rounded(size, 0.02, detail === 0 ? 1 : 2), {
      at: [at[0] + x, at[1] + size[1] / 2, at[2] + z],
      turn: [0, angle, 0],
      colour: CASTLE.pale,
    });
  });
}

/** Here and there a stone stands out from a round wall. */
function stones(
  part: Part,
  [x, y, z]: Point,
  radius: number,
  high: number,
  count: number,
  detail: Detail,
): void {
  if (detail > 0) return;
  const course = 0.34;
  for (let index = 0; index < count; index++) {
    const row = Math.floor(random() * Math.floor(high / course));
    const angle = ((Math.floor(random() * 12) + (row % 2) / 2) / 12) * TURN;
    const [dx, , dz] = polar(angle, radius - 0.02, 0);
    part.box('matte', [radius * 0.46, course * 0.86, 0.1], {
      at: [x + dx, y + (row + 0.5) * course, z + dz],
      turn: [0, angle, 0],
      colour: cycle(['#bdb4a1', '#d8d0bd', '#b3aa98', '#c9bfa8'], index),
    });
  }
}

/** A heraldic shield in two colours, with an emblem. It faces +Z. */
function shield(size: number, { main, other }: House, emblem: number, detail: Detail): Part {
  const part = new Part();
  const outline = (grow: number) =>
    polygon([
      [-0.5 * grow, 0.55 * grow],
      [-0.5 * grow, -0.05 * grow],
      [-0.4 * grow, -0.36 * grow],
      [-0.2 * grow, -0.58 * grow],
      [0, -0.7 * grow],
      [0.2 * grow, -0.58 * grow],
      [0.4 * grow, -0.36 * grow],
      [0.5 * grow, -0.05 * grow],
      [0.5 * grow, 0.55 * grow],
    ]);
  part.add('gold', cutout(outline(size * 1.12), 0.05, 2), { colour: CASTLE.gold });
  part.add('gloss', cutout(outline(size), 0.075, 2), { colour: main });
  if (detail === 2) return part;
  const top = 0.08;
  if (emblem === 0)
    part.add('gold', plaque(star(5, size * 0.3, size * 0.13), 0.05, 1), {
      at: [0, 0, top],
      colour: CASTLE.gold,
    });
  else if (emblem === 1)
    for (const y of [0.22, -0.08, -0.36])
      for (const side of [-1, 1])
        part.box('gloss', [size * 0.46, size * 0.12, 0.03], {
          at: [side * size * 0.17, y * size, top],
          turn: [0, 0, -side * 0.55],
          colour: other,
        });
  else if (emblem === 2) {
    // A little castle.
    part.box('gloss', [size * 0.5, size * 0.34, 0.03], {
      at: [0, -size * 0.06, top],
      colour: other,
    });
    for (const x of [-0.2, 0, 0.2])
      part.box('gloss', [size * 0.12, size * 0.16, 0.03], {
        at: [x * size, size * 0.18, top],
        colour: other,
      });
    part.box('gloss', [size * 0.13, size * 0.2, 0.04], {
      at: [0, -size * 0.12, top],
      colour: main,
    });
  } else {
    // A crown.
    const points = [
      [-0.3, -0.18],
      [0.3, -0.18],
      [0.34, 0.2],
      [0.15, 0.02],
      [0, 0.26],
      [-0.15, 0.02],
      [-0.34, 0.2],
    ].map(([x, y]) => [(x as number) * size, (y as number) * size] as const);
    part.add('gold', cutout(polygon(points), 0.05, 2), {
      at: [0, 0, top - 0.02],
      colour: CASTLE.gold,
    });
  }
  return part;
}

/** A long pointed flag that ripples to one side. */
function pennant(
  part: Part,
  [x, y, z]: Point,
  long: number,
  colour: string,
  detail: Detail,
  turn = 0,
): void {
  const high = long * 0.42;
  twoSided(
    part,
    'cloth',
    pick(detail, 9, 5, 2),
    pick(detail, 3, 2, 1),
    (u, v) => {
      const out = u * long;
      const wave = Math.sin(u * 6) * 0.07 * long * u;
      return [
        x + Math.cos(turn) * out - Math.sin(turn) * wave,
        y - high * (0.5 + (v - 0.5) * (1 - u * 0.92)),
        z + Math.sin(turn) * out + Math.cos(turn) * wave,
      ];
    },
    { colour },
  );
}

/** A pointed roof of slates in two colours. */
function spire(
  part: Part,
  [x, y, z]: Point,
  radius: number,
  high: number,
  { main }: House,
  detail: Detail,
): void {
  const cone = new Part();
  roof(
    cone,
    {
      outline: (share) => [
        radius * (0.02 + 0.8 * share + 0.18 * share ** 3),
        high * (1 - share) ** 1.12,
      ],
      panels: 8,
      material: 'gloss',
      colours: [main],
      puff: 0.02,
      lining: CASTLE.oak,
    },
    detail === 0 ? 1 : detail,
  );
  part.join(cone, { at: [x, y, z] });
  if (detail === 2) return;
  for (let ring = 1; ring < 6; ring++) {
    const share = ring / 6;
    const wide = radius * (0.02 + 0.8 * share + 0.18 * share ** 3) + 0.02;
    part.add('gloss', new TorusGeometry(wide, 0.022, 4, pick(detail, 24, 16, 8)), {
      at: [x, y + high * (1 - share) ** 1.12, z],
      turn: [Math.PI / 2, 0, 0],
      colour: main,
      vary: 0.25,
    });
  }
  part.add('gold', blob(1), {
    at: [x, y + high + 0.02, z],
    size: radius * 0.09 + 0.03,
    colour: CASTLE.gold,
  });
}

function cabin(house: House, emblem: number, detail: Detail): Part {
  const part = new Part();
  const radius = 1.15;
  // The foot of the turret tapers in, as if it grew out of a castle wall.
  turned(
    part,
    'matte',
    [
      [0, -2.72],
      [0.14, -2.7],
      [0.3, -2.55],
      [0.62, -2.42],
      [0.98, -2.26],
      [radius + 0.04, -2.2],
      [radius + 0.04, -2.1],
      [radius, -2.08],
      [radius, -1.45],
      [radius + 0.08, -1.4],
      [radius + 0.08, -1.3],
      [radius - 0.08, -1.3],
    ],
    CASTLE.stone,
    detail,
    [0, 0, 0],
    36,
  );
  turned(
    part,
    'matte',
    [
      [radius - 0.08, -1.3],
      [radius - 0.08, -2.17],
      [0, -2.17],
    ],
    CASTLE.dark,
    detail,
    [0, 0, 0],
    28,
  );
  stones(part, [0, -2.1, 0], radius, 0.68, 11, detail);
  if (detail < 2) {
    band(part, 'gold', radius + 0.05, -2.15, 0.03, CASTLE.gold, 1);
    part.add('gold', blob(1), { at: [0, -2.7, 0], size: 0.09, colour: CASTLE.gold });
  }
  for (const side of [-1, 1]) {
    const badge = shield(0.62, house, emblem, detail);
    part.join(badge, {
      at: [0, -1.72, side * (radius + 0.02)],
      turn: [0, side > 0 ? 0 : Math.PI, 0],
    });
    bench(
      part,
      {
        at: [side * SEAT.x, SEAT.y, 0],
        turn: (side * Math.PI) / 2,
        wide: 1.14,
        cushion: house.main,
        frame: CASTLE.oak,
        back: 0,
      },
      detail,
    );
    bar(part, 'metal', [0, 0, side * 0.3], [0, 0, side * 1.3], 0.08, CASTLE.iron, detail);
  }
  // Oak posts with brackets carry the roof.
  around(
    8,
    (angle, index) => {
      if (detail === 2 && index % 2) return;
      bar(
        part,
        'wood',
        polar(angle, radius - 0.02, -1.3),
        polar(angle, radius - 0.02, -0.4),
        0.045,
        CASTLE.oak,
        detail === 0 ? 1 : 2,
      );
      if (detail < 2)
        bar(
          part,
          'wood',
          polar(angle, radius - 0.02, -0.72),
          polar(angle + 0.26, radius - 0.02, -0.42),
          0.03,
          CASTLE.oak,
          2,
        );
    },
    0.5,
  );
  if (detail < 2) crownRail(part, radius, house, detail);
  turned(
    part,
    'wood',
    [
      [radius + 0.02, -0.44],
      [radius + 0.06, -0.36],
      [radius - 0.05, -0.34],
    ],
    CASTLE.oak,
    detail,
    [0, 0, 0],
    28,
  );
  part.add('wood', new CylinderGeometry(radius, radius, 0.03, pick(detail, 24, 16, 8)), {
    at: [0, -0.4, 0],
    colour: CASTLE.wood,
  });
  spire(part, [0, -0.4, 0], radius + 0.1, 1.75, house, detail);
  if (detail === 2) return part;
  part.add('bulb', blob(1), { at: [0, -0.5, 0], size: [0.15, 0.12, 0.15], colour: PAINT.bulb });
  bar(part, 'gold', [0, 1.3, 0], [0, 1.82, 0], 0.018, CASTLE.gold, 1);
  pennant(part, [0, 1.82, 0], 0.55, house.other, detail);
  return part;
}

/** A twist of ribbon between the posts, with a tassel on each. */
function crownRail(part: Part, radius: number, { main, other }: House, detail: Detail): void {
  around(
    8,
    (angle, index) => {
      const swag = (u: number, v: number): Point =>
        polar(
          angle + (u * TURN) / 8,
          radius + 0.03,
          -0.42 - Math.sin(u * Math.PI) * 0.1 - v * (0.1 + Math.sin(u * Math.PI) * 0.08),
        );
      twoSided(part, 'cloth', pick(detail, 7, 4, 2), 1, swag, { colour: index % 2 ? main : other });
    },
    0.5,
  );
}

function wheel(detail: Detail): Part {
  const part = new Part();
  rims(
    part,
    {
      radius: RADIUS,
      half: RIM,
      cabins: CABINS,
      depth: 0.95,
      colour: CASTLE.wood,
      lattice: CASTLE.gold,
      material: 'wood',
      thick: 0.13,
      lights: 3,
    },
    detail,
  );
  for (const side of [-1, 1]) {
    // The spokes are jousting lances, striped in the colours of each house.
    around(CABINS * 2, (angle, index) => {
      const { main, other } = cycle(HOUSES, index);
      const z = side * RIM;
      const point = (radius: number) => onWheel(angle, radius, z);
      const bands = pick(detail, 9, 9, 1);
      for (let step = 0; step < bands; step++)
        bar(
          part,
          'gloss',
          point(1.9 + (5.15 * step) / bands),
          point(1.9 + (5.15 * (step + 1)) / bands),
          0.105 - (0.05 * step) / bands,
          step % 2 ? other : main,
          detail === 0 ? 1 : 2,
        );
      if (detail === 2) return;
      const guard = new CylinderGeometry(0.1, 0.27, 0.34, pick(detail, 16, 10, 6), 1);
      part.add('gold', guard, {
        at: point(2.1),
        turn: [0, 0, angle + Math.PI],
        colour: CASTLE.gold,
      });
      part.add('gold', blob(1), { at: point(7.02), size: 0.1, colour: CASTLE.gold });
      if (index % 2) {
        const flagAt = new Part();
        pennant(flagAt, [0.06, 0, 0], 0.95, main, detail);
        part.join(flagAt, { at: onWheel(angle, 6.2, z + side * 0.02), turn: [0, 0, angle] });
      }
      glint(part, onWheel(angle, 4.6, z + side * 0.14), 0.09, detail);
      glint(part, onWheel(angle, 3.4, z + side * 0.15), 0.09, detail);
    });
    hoop(part, 'gold', [0, 0, side * RIM], 4.6, 0.055, CASTLE.gold, detail);
    // The hub is a round shield, studded with gold.
    drum(part, 'wood', [0, 0, side * 1.42], 1.9, 0.36, CASTLE.oak, detail);
    hoop(part, 'gold', [0, 0, side * 1.6], 1.86, 0.1, CASTLE.gold, detail);
    if (detail === 2) continue;
    around(16, (angle) =>
      part.add('gold', blob(1), {
        at: onWheel(angle, 1.55, side * 1.6),
        size: 0.085,
        colour: CASTLE.gold,
      }),
    );
    around(8, (angle, index) => {
      const wedge = Array.from({ length: 6 }, (_, step) =>
        onWheel(angle + (step / 5) * (TURN / 8), 1.3, 0),
      );
      part.add(
        'gloss',
        cutout(polygon([[0, 0], ...wedge.map(([x, y]) => [x, y] as const)]), 0.05, 2),
        { at: [0, 0, side > 0 ? 1.59 : -1.64], colour: index % 2 ? '#c0322f' : '#f4e7c3' },
      );
    });
  }
  drum(part, 'metal', [0, 0, 0], 0.45, 5.2, CASTLE.iron, detail);
  return part;
}

/** A round tower with a walk round the top, and a spire above it. */
function tower(
  part: Part,
  [x, z]: readonly [number, number],
  radius: number,
  high: number,
  house: House,
  detail: Detail,
): void {
  const at: Point = [x, 0, z];
  turned(
    part,
    'matte',
    [
      [radius * 1.3, 0],
      [radius * 1.28, 0.4],
      [radius * 1.06, 0.85],
      [radius, 1.1],
      [radius, high - 0.7],
      [radius * 1.08, high - 0.6],
      [radius * 1.24, high - 0.2],
      [radius * 1.28, high],
      [radius * 1.28, high + 0.15],
      [radius, high + 0.15],
    ],
    CASTLE.stone,
    detail,
    at,
    32,
  );
  part.add(
    'matte',
    new CylinderGeometry(radius * 1.2, radius * 1.2, 0.05, pick(detail, 28, 16, 8)),
    { at: [x, high + 0.13, z], colour: CASTLE.dark },
  );
  stones(part, [x, 1.1, z], radius, high - 1.9, Math.round(high * 5), detail);
  crown(
    part,
    [x, high + 0.14, z],
    radius * 1.18,
    pick(detail, 10, 10, 5),
    [radius * 0.42, 0.42, 0.2],
    detail,
  );
  // A smaller drum rises from the walk, and carries the spire.
  turned(
    part,
    'matte',
    [
      [radius * 0.74, high],
      [radius * 0.74, high + 1.35],
      [radius * 0.86, high + 1.5],
      [0, high + 1.5],
    ],
    CASTLE.pale,
    detail,
    at,
    24,
  );
  spire(part, [x, high + 1.42, z], radius * 1.05, radius * 2.5, house, detail);
  const top = high + 1.42 + radius * 2.5;
  bar(part, 'gold', [x, top - 0.1, z], [x, top + 0.95, z], 0.03, CASTLE.gold, detail);
  pennant(part, [x, top + 0.95, z], 1.15, house.main, detail);
  if (detail === 2) return;
  // Arrow slits and lit windows.
  for (const [angle, y] of [
    [0.5, high * 0.3],
    [-0.6, high * 0.52],
    [0.2, high * 0.74],
    [2.6, high * 0.4],
    [3.6, high * 0.66],
  ] as const) {
    const [dx, , dz] = polar(angle, radius + 0.02, 0);
    part.add('matte', rounded([0.36, 0.86, 0.1], 0.04, 1), {
      at: [x + dx, y, z + dz],
      turn: [0, angle, 0],
      colour: CASTLE.pale,
    });
    part.box('glow', [0.14, 0.62, 0.12], {
      at: [x + dx, y, z + dz],
      turn: [0, angle, 0],
      colour: '#ffc66b',
    });
  }
  around(6, (angle) => {
    const [dx, , dz] = polar(angle, radius * 0.75, 0);
    part.add('glow', rounded([0.2, 0.44, 0.06], 0.02, 2), {
      at: [x + dx, high + 0.95, z + dz],
      turn: [0, angle, 0],
      colour: '#ffc66b',
    });
  });
  around(12, (angle) =>
    glint(part, polarAt([x, high + 0.05, z], angle, radius * 1.31), 0.06, detail),
  );
}

const polarAt = ([x, y, z]: Point, angle: number, radius: number): Point => {
  const [dx, , dz] = polar(angle, radius, 0);
  return [x + dx, y, z + dz];
};

const TOWER = { x: 4.75, z: 3.05, radius: 0.98, high: 8.6 };

/** The arch between two towers. The axle rests in its middle, behind a round window. */
function gatehouse(part: Part, face: 1 | -1, detail: Detail): void {
  const inner = Array.from(
    { length: pick(detail, 19, 11, 7) },
    (_, index): readonly [number, number] => {
      const angle = Math.PI * (index / (pick(detail, 19, 11, 7) - 1));
      return [Math.cos(angle) * 3.6, 6.1 + Math.sin(angle) ** 0.85 * 3.1];
    },
  );
  // Steps climb to the middle on both sides.
  const outline: (readonly [number, number])[] = [
    [4.2, 6.1],
    [4.2, 8.5],
    [3.4, 8.5],
    [3.4, 9.6],
    [2.7, 9.6],
    [2.7, 10.8],
    [2.05, 10.8],
    [2.05, 12.7],
  ];
  const shape = polygon([
    ...outline,
    ...outline.map(([x, y]) => [-x, y] as const).reverse(),
    ...inner.slice().reverse(),
  ]);
  const thick = 1.0;
  const z = face * TOWER.z;
  part.add('matte', cutout(shape, thick, 2), { at: [0, 0, z - thick / 2], colour: CASTLE.stone });
  const front = z + (face * thick) / 2;
  for (const side of [-1, 1])
    for (const [x, y] of [
      [3.8, 8.5],
      [3.05, 9.6],
      [2.38, 10.8],
      [1.75, 12.7],
      [0.88, 12.7],
      ...(side > 0 ? [[0, 12.7] as const] : []),
    ] as const)
      part.add('matte', rounded([0.5, 0.42, thick + 0.12], 0.03, detail === 0 ? 1 : 2), {
        at: [side * x, y + 0.2, z],
        colour: CASTLE.pale,
      });
  // A round window of coloured glass, lit from behind.
  const at: Point = [0, AXLE, front];
  drum(part, 'matte', at, 1.42, 0.2, CASTLE.pale, detail);
  drum(part, 'gloss', [0, AXLE, front + face * 0.08], 1.24, 0.1, CASTLE.slit, detail);
  const glass = ['#e2483d', '#f2b33a', '#3f7fd0', '#3aa566', '#a35ad0', '#f2b33a'];
  const petals = pick(detail, 12, 12, 6);
  around(petals, (angle, index) => {
    const [x, y] = onWheel(angle, 0.86, 0);
    part.add('glow', blob(detail === 0 ? 1 : 2), {
      at: [x, AXLE + y, front + face * 0.13],
      turn: [0, 0, angle],
      size: [0.17, 0.29, 0.03],
      colour: cycle(glass, index),
    });
    if (detail === 2) return;
    const [ix, iy] = onWheel(angle + TURN / 24, 0.44, 0);
    part.add('glow', blob(2), {
      at: [ix, AXLE + iy, front + face * 0.13],
      size: [0.1, 0.1, 0.03],
      colour: cycle(glass, index + 2),
    });
  });
  part.add('glow', blob(detail, 14), {
    at: [0, AXLE, front + face * 0.13],
    size: [0.24, 0.24, 0.05],
    colour: '#ffe7a0',
  });
  hoop(part, 'gold', [0, AXLE, front + face * 0.12], 1.24, 0.06, CASTLE.gold, detail);
  if (detail === 2) return;
  // Wedge-shaped stones round the arch.
  for (let index = 0; index < 15; index++) {
    const angle = Math.PI * ((index + 0.5) / 15);
    const [x, y] = [Math.cos(angle) * 3.78, 6.1 + Math.sin(angle) ** 0.85 * 3.28];
    part.add('matte', rounded([0.36, 0.56, thick + 0.14], 0.03, 1), {
      at: [x, y, z],
      turn: [0, 0, angle - Math.PI / 2],
      colour: index % 2 ? CASTLE.pale : '#b8ae9b',
    });
  }
  for (let index = 0; index < pick(detail, 26, 0, 0); index++) {
    const [x, y] = [(random() - 0.5) * 5.0, 9.75 + random() * 2.6];
    if (Math.abs(x) > (y > 10.6 ? 1.75 : 2.4) || Math.hypot(x, y - AXLE) < 1.65) continue;
    part.box('matte', [0.44, 0.27, 0.08], {
      at: [x, y, front],
      colour: cycle(['#bdb4a1', '#d8d0bd', '#b3aa98'], index),
    });
  }
  around(20, (angle) =>
    glint(
      part,
      [Math.sin(angle) * 1.36, AXLE + Math.cos(angle) * 1.36, front + face * 0.12],
      0.06,
      detail,
    ),
  );
}

/** The moat on one side of the drawbridge, with a stone edge and lily pads. */
function moat(part: Part, side: number, detail: Detail): void {
  const [from, to, z, deep] = [3.0, 11.2, 5.75, 1.7];
  const middle = side * ((from + to) / 2);
  part.box('water', [to - from, 0.06, deep], { at: [middle, 0.12, z], colour: CASTLE.water }, 0.8);
  for (const edge of [-1, 1]) {
    part.box(
      'matte',
      [to - from + 0.5, 0.26, 0.26],
      { at: [middle, 0.12, z + (edge * deep) / 2], colour: CASTLE.stone },
      1,
    );
    part.box(
      'matte',
      [0.26, 0.26, deep],
      { at: [middle + (edge * (to - from + 0.24)) / 2, 0.12, z], colour: CASTLE.stone },
      1,
    );
    if (detail === 0)
      for (let index = 0; index < 17; index++)
        part.add('matte', rounded([0.42, 0.1, 0.34], 0.03, 1), {
          at: [middle + (index - 8) * 0.49, 0.28, z + (edge * deep) / 2],
          colour: cycle(['#d8d0bd', '#bdb4a1', '#c9bfa8'], index * 2 + edge),
        });
  }
  if (detail === 2) return;
  for (const [x, dz, size] of [
    [4.2, 0.35, 0.3],
    [5.0, -0.3, 0.24],
    [8.9, 0.3, 0.32],
    [10.2, -0.25, 0.26],
  ] as const) {
    part.add('leaf', new CylinderGeometry(size, size, 0.03, 16, 1, false, x, TURN - 0.6), {
      at: [side * x, 0.165, z + dz],
      colour: '#4f9a55',
    });
    part.add('gloss', blob(1), {
      at: [side * x, 0.23, z + dz],
      size: [0.1, 0.09, 0.1],
      colour: '#ffffff',
    });
  }
}

/** A round striped tent for the knights. */
function pavilion(part: Part, [x, y, z]: Point, { main, other }: House, detail: Detail): void {
  const panels = 12;
  const wide = pick(detail, 4, 2, 1);
  for (let index = 0; index < panels; index++) {
    if (index === 1) continue;
    const wall = (u: number, v: number): Point => {
      const [dx, , dz] = polar(((index + u) / panels) * TURN, 1.5 + (1 - v) * 0.16, 0);
      return [x + dx, y + v * 1.75, z + dz];
    };
    twoSided(part, 'cloth', wide, 1, wall, { colour: index % 2 ? main : other });
  }
  const top = new Part();
  roof(
    top,
    {
      outline: (share) => [0.04 + 1.68 * share ** 1.25, 1.65 * (1 - share)],
      panels,
      material: 'cloth',
      colours: [main, other],
      puff: 0.04,
      lining: other,
      tongue: 0.12,
    },
    detail === 0 ? 1 : detail,
  );
  part.join(top, { at: [x, y + 1.7, z], turn: [0, 0, 0] });
  bar(part, 'gold', [x, y + 3.3, z], [x, y + 4.1, z], 0.03, CASTLE.gold, detail);
  pennant(part, [x, y + 4.1, z], 0.9, main, detail);
}

function base(detail: Detail): Part {
  const part = new Part();
  for (const face of [1, -1] as const) {
    gatehouse(part, face, detail);
    for (const side of [-1, 1])
      tower(
        part,
        [side * TOWER.x, face * TOWER.z],
        TOWER.radius,
        TOWER.high,
        cycle(HOUSES, (side + 1) / 2 + face + 1),
        detail,
      );
  }
  // The name hangs on a banner under the front arch.
  const z = TOWER.z + 0.62;
  const cloth = (u: number, v: number): Point => [
    (u - 0.5) * 6.6,
    7.05 - v * (1.0 + Math.sin(u * Math.PI) * 0.12) - Math.sin(u * Math.PI) * 0.12,
    z + Math.sin(u * 9) * 0.035,
  ];
  twoSided(part, 'cloth', pick(detail, 26, 14, 4), pick(detail, 4, 2, 1), cloth, {
    colour: '#a82a2c',
  });
  bar(part, 'wood', [-3.75, 7.06, z], [3.75, 7.06, z], 0.075, CASTLE.oak, detail);
  lettering(
    part,
    'CASTLE WHEEL',
    { at: [0, 6.42, z + 0.09], height: 0.55, colour: CASTLE.gold },
    detail,
  );
  if (detail < 2) {
    for (const v of [0.06, 0.95])
      part.add(
        'gold',
        tube(
          Array.from({ length: 13 }, (_, index) => {
            const [x, y, at] = cloth(index / 12, v);
            return [x, y, at + 0.03] as const;
          }),
          0.03,
          1,
        ),
        { colour: CASTLE.gold },
      );
    for (const side of [-1, 1])
      part.add('gold', blob(1), { at: [side * 3.8, 7.06, z], size: 0.13, colour: CASTLE.gold });
  }
  boardingDeck(
    part,
    {
      half: 3.5,
      front: 4.2,
      back: -2.7,
      top: FLOOR,
      mouth: 1.9,
      guard: 1.95,
      ways: [-1.5, 1.5],
      edge: CASTLE.dark,
      boards: '#a87b52',
      mat: CASTLE.oak,
      material: 'matte',
    },
    detail,
  );
  surroundings(
    part,
    { halfWidth: 11.7, halfDepth: 7.2, entrance: -1.5, exit: 1.5, until: 4.95 },
    detail,
  );
  // The drawbridge, on chains from the towers.
  planks(part, [0, 0.16, 5.95], [5.4, 2.0], CASTLE.wood, detail);
  for (const side of [-1, 1]) {
    part.box('wood', [0.16, 0.2, 2.05], { at: [side * 2.72, 0.14, 5.95], colour: CASTLE.oak });
    moat(part, side, detail);
    const [from, to]: [Point, Point] = [
      [side * 2.72, 0.24, 6.7],
      [side * 3.95, 4.6, 3.6],
    ];
    if (detail === 2) bar(part, 'metal', from, to, 0.04, CASTLE.iron, 2);
    else {
      const { length, ...placing } = between(from, to);
      const chain = new Part();
      const links = Math.round(length / 0.21);
      for (let link = 0; link < links; link++)
        chain.add('metal', new TorusGeometry(0.1, 0.028, 4, pick(detail, 9, 6, 4)), {
          at: [0, ((link + 0.5) / links - 0.5) * length, 0],
          turn: [0, link % 2 ? Math.PI / 2 : 0, 0],
          size: [0.75, 1.35, 1],
          colour: CASTLE.iron,
        });
      part.join(chain, placing);
    }
    // A low wall at the back, with a turret on the corner.
    const wall = side * 7.6;
    part.box('matte', [6.4, 1.5, 0.5], { at: [wall, 0.75, -6.3], colour: CASTLE.stone }, 1);
    for (let index = 0; index < 8; index++)
      part.add('matte', rounded([0.45, 0.38, 0.54], 0.03, detail === 0 ? 1 : 2), {
        at: [wall + (index - 3.5) * 0.8, 1.68, -6.3],
        colour: CASTLE.pale,
      });
    if (detail === 0)
      for (let index = 0; index < 22; index++)
        part.box('matte', [0.46, 0.25, 0.06], {
          at: [wall + ((index * 7) % 13) * 0.46 - 2.8, 0.2 + (index % 5) * 0.28, -6.04],
          colour: cycle(['#bdb4a1', '#d8d0bd', '#b3aa98'], index),
        });
    const corner: Point = [side * 10.75, 0, -6.0];
    turned(
      part,
      'matte',
      [
        [0.85, 0],
        [0.72, 0.5],
        [0.7, 2.1],
        [0.86, 2.35],
        [0.86, 2.5],
        [0, 2.5],
      ],
      CASTLE.stone,
      detail,
      corner,
      24,
    );
    stones(part, [corner[0], 0.4, corner[2]], 0.71, 1.7, 14, detail);
    spire(part, [corner[0], 2.48, corner[2]], 0.98, 1.9, cycle(HOUSES, side + 2), detail);
    // Shields hang on the front towers.
    part.join(shield(0.95, cycle(HOUSES, side + 1), side + 1, detail), {
      at: [side * TOWER.x, 3.9, TOWER.z + TOWER.radius + 0.06],
    });
    orchardTree(part, [side * 9.2, 0, 2.6], 1, detail, side > 0 ? '#d23b32' : '#e8a93a');
    bush(part, [side * 7.0, 0, 3.9], 0.6, detail);
    bush(part, [side * 8.0, 0, 4.1], 0.45, detail);
    // Torches in iron baskets.
    for (const [x, at] of [
      [side * 3.25, 6.95],
      [side * 11.2, 0.4],
    ] as const) {
      bar(part, 'metal', [x, 0, at], [x, 1.75, at], 0.045, CASTLE.iron, detail);
      turned(
        part,
        'metal',
        [
          [0.06, 0],
          [0.2, 0.12],
          [0.24, 0.32],
        ],
        CASTLE.iron,
        detail,
        [x, 1.72, at],
        10,
      );
      for (const [dy, size, colour] of [
        [0.36, 0.19, '#ff8a2f'],
        [0.56, 0.13, '#ffc04a'],
        [0.74, 0.07, '#ffe79a'],
      ] as const)
        part.add('glow', blob(detail === 0 ? 1 : 2), {
          at: [x, 1.72 + dy, at],
          size: [size, size * 1.4, size],
          colour,
        });
    }
  }
  pavilion(part, [-8.4, 0, -2.6], HOUSES[0], detail);
  // Straw bales and a target, for archers.
  bale(part, [8.4, 0, -3.2], 0.2, detail);
  bale(part, [8.4, 0.62, -3.2], 0.1, detail);
  const rings = ['#f4f0e6', '#2b2622', '#3f7fd0', '#c0322f', '#f2c14a'];
  rings
    .slice(0, detail === 2 ? 2 : 5)
    .forEach((colour, index) =>
      drum(
        part,
        'matte',
        [8.4, 0.95, -2.72 + index * 0.012],
        0.62 - index * 0.12,
        0.08,
        colour,
        detail === 0 ? 1 : detail,
      ),
    );
  if (detail < 2)
    for (const [dx, dy] of [
      [0.08, 0.05],
      [-0.2, -0.16],
    ] as const) {
      bar(
        part,
        'wood',
        [8.4 + dx, 0.95 + dy, -2.65],
        [8.42 + dx, 1.0 + dy, -2.05],
        0.014,
        CASTLE.wood,
        2,
      );
      part.box('cloth', [0.09, 0.02, 0.16], {
        at: [8.42 + dx, 1.0 + dy, -2.12],
        colour: '#c0322f',
      });
    }
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    wheel: wheel(detail),
    ...Object.fromEntries(
      HOUSES.map((house, index) => [`cabin-${index}`, cabin(house, index, detail)]),
    ),
  }),
  shading: 0.5,
  isApart: true,
} satisfies ModelSource;
