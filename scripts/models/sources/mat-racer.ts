import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import definition from '../../../src/simulation/content/rides/mat-racer.json' with { type: 'json' };
import { soft } from '../kit/buildings.ts';
import {
  PAINT,
  archway,
  bar,
  bulb,
  fenceRound,
  finial,
  flag,
  lathe,
  planks,
  railings,
  rounded,
  sheet,
  tube,
} from '../kit/fairground.ts';
import { bush, chequers, lawn, letters, tufts } from '../kit/grounds.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { carried, heightAlong, slideOf } from '../kit/way.ts';

type Point = readonly [number, number, number];
type Flat = readonly [number, number];

const LANES = [...definition.motion.lanes].sort((a, b) => a - b);
const WIDE = 1.2;
const LEFT = (LANES[0] as number) - WIDE / 2;
const RIGHT = (LANES.at(-1) as number) + WIDE / 2;
const MIDDLE = (LEFT + RIGHT) / 2;
const COLOURS = ['#d63a2f', '#f08a24', '#f2c22e', '#3fa05a', '#2f8fd0', '#8a55b5'] as const;

/** The top deck, and the slide from its front edge to the soft mat at the bottom. */
const DECK = { y: 8, front: -11.15, back: -13.6, left: -6.8 };
const FOOT = 11.35;
const WAY = slideOf(definition);
/** The slide's surface, which lies just under the riders' mats. */
const surface = (z: number) => heightAlong(WAY, z) - 0.05;

const STAIRS = { x: -6, half: 0.68, from: 13.4, to: -10.6, low: 0.1 };
const FRAME = '#e9eef2';

/** Places down the slide, closer together where it bends. */
const down = (count: number): number[] =>
  Array.from({ length: count + 1 }, (_, i) => DECK.front + ((FOOT - DECK.front) * i) / count);

const carry = (outline: readonly Flat[], count: number, flip = false) =>
  carried(outline, down(count), surface, flip);

function slide(part: Part, detail: Detail): void {
  const count = pick(detail, 110, 44, 16);
  LANES.forEach((x, lane) => {
    const half = WIDE / 2;
    const bed: Flat[] =
      detail === 0
        ? [
            [x - half + 0.03, 0.11],
            [x - half + 0.09, 0.02],
            [x - half + 0.18, 0],
            [x + half - 0.18, 0],
            [x + half - 0.09, 0.02],
            [x + half - 0.03, 0.11],
          ]
        : [
            [x - half, 0],
            [x + half, 0],
          ];
    part.add('gloss', carry(bed, count, true), { colour: COLOURS[lane] as string });
  });
  // White ridges keep the lanes apart, with a taller wall at each side.
  for (let edge = 0; edge <= LANES.length; edge++) {
    const x = LEFT + edge * WIDE;
    const isSide = edge === 0 || edge === LANES.length;
    const [wide, tall] = isSide ? [0.09, 0.5] : [0.06, 0.17];
    if (detail === 2 && !isSide) continue;
    const ridge: Flat[] = [
      [x - wide, 0],
      [x - wide, tall * 0.75],
      [x - wide * 0.55, tall],
      [x + wide * 0.55, tall],
      [x + wide, tall * 0.75],
      [x + wide, 0],
    ];
    part.add('gloss', carry(ridge, count, true), { colour: isSide ? PAINT.navy : PAINT.white });
  }
  // Cream boards below each side, with a painted wave along them.
  for (const [x, out] of [
    [LEFT - 0.09, -1],
    [RIGHT + 0.09, 1],
  ] as const) {
    const places = down(count);
    const board = (top: (z: number) => number, bottom: (z: number) => number, lift: number) =>
      sheet(
        1,
        count,
        (u, v) => {
          const z = places[Math.round(v * count)] as number;
          const y = Math.max(0.04, surface(z) + (u ? top(z) : bottom(z)));
          return [x + out * lift, y, z];
        },
        out > 0,
      );
    part.add(
      'gloss',
      board(
        () => 0.02,
        () => -0.75,
        0.012,
      ),
      { colour: PAINT.cream },
    );
    if (detail < 2) {
      const wave = (z: number) => -0.42 + Math.sin(z * 2.1) * 0.13;
      part.add(
        'gloss',
        board(wave, () => -0.75, 0.022),
        { colour: '#2f9bc4' },
      );
      part.add(
        'gloss',
        board(
          (z) => wave(z) + 0.07,
          (z) => wave(z),
          0.026,
        ),
        { colour: PAINT.yellow },
      );
    }
    part.add(
      'matte',
      board(
        () => -0.02,
        () => -0.75,
        -0.03,
      )
        .clone()
        .toNonIndexed(),
      { colour: PAINT.navy },
    );
    for (let z = DECK.front + 0.5; z < FOOT - 0.6; z += 0.75) {
      bulb(part, [x + out * 0.03, surface(z) + 0.36, z], 0.055, detail);
    }
  }
  // Underneath, and the thickness at the bottom end.
  part.add(
    'matte',
    carry(
      [
        [LEFT, -0.12],
        [RIGHT, -0.12],
      ],
      count,
    ),
    { colour: '#7f97a8' },
  );
}

/** Steel legs in pairs, joined and braced like scaffolding. */
function trestle(
  part: Part,
  z: number,
  columns: readonly number[],
  top: number,
  detail: Detail,
): void {
  if (top < 0.6) return;
  for (const x of columns) {
    bar(part, 'metal', [x, 0.05, z], [x, top, z], 0.07, FRAME, detail);
    if (detail < 2) {
      part.add('matte', soft([0.42, 0.14, 0.42], 0.03, detail), {
        at: [x, 0.09, z],
        colour: PAINT.concrete,
      });
    }
  }
  bar(
    part,
    'metal',
    [columns[0] as number, top, z],
    [columns.at(-1) as number, top, z],
    0.06,
    FRAME,
    detail,
  );
  if (detail === 2) return;
  const floors = Math.max(1, Math.round(top / 2.4));
  for (let floor = 0; floor < floors; floor++) {
    const [low, high] = [
      0.3 + ((top - 0.3) * floor) / floors,
      0.3 + ((top - 0.3) * (floor + 1)) / floors,
    ];
    if (floor > 0) {
      bar(
        part,
        'metal',
        [columns[0] as number, low, z],
        [columns.at(-1) as number, low, z],
        0.04,
        FRAME,
        1,
      );
    }
    columns.slice(1).forEach((x, index) => {
      const from = columns[index] as number;
      const [a, b] = (floor + index) % 2 ? [from, x] : [x, from];
      bar(part, 'metal', [a, low, z], [b, high, z], 0.028, PAINT.yellow, 1);
    });
  }
}

function frame(part: Part, detail: Detail): void {
  const columns = [LEFT + 0.25, MIDDLE, RIGHT - 0.25];
  const rows = [-8.6, -5.9, -3.2, -0.5, 2.2];
  for (const z of rows) trestle(part, z, columns, surface(z) - 0.2, detail);
  const stair = (z: number) =>
    STAIRS.low + ((DECK.y - STAIRS.low) * (STAIRS.from - z)) / (STAIRS.from - STAIRS.to);
  for (const z of [-8.6, -5.9, -3.2, -0.5, 2.2, 4.9, 7.6]) {
    trestle(part, z, [STAIRS.x - 0.6, STAIRS.x + 0.6], stair(z) - 0.42, detail);
  }
  if (detail === 2) return;
  // Long braces down each outer side.
  for (const x of [columns[0] as number, columns[2] as number]) {
    rows.slice(1).forEach((z, index) => {
      const before = rows[index] as number;
      bar(part, 'metal', [x, 0.3, before], [x, surface(z) - 0.3, z], 0.03, PAINT.yellow, 1);
    });
  }
}

function stairs(part: Part, detail: Detail): void {
  const { x, half, from, to, low } = STAIRS;
  const count = 44;
  const [run, rise] = [(from - to) / count, (DECK.y - low) / count];
  if (detail === 2) {
    // From far away, a plain slope reads as steps.
    part.box(
      'wood',
      [half * 2, 0.08, Math.hypot(from - to, DECK.y - low)],
      {
        at: [x, (DECK.y + low) / 2 - 0.05, (from + to) / 2],
        turn: [Math.atan2(DECK.y - low, from - to), 0, 0],
        colour: PAINT.pine,
      },
      6,
    );
  }
  for (let step = 0; detail < 2 && step < count; step++) {
    const y = low + rise * (step + 0.5);
    part.box(
      'wood',
      [half * 2, 0.06, run + 0.04],
      { at: [x, y - 0.03, from - run * (step + 0.5)], colour: PAINT.pine, vary: 0.12 },
      1.5,
    );
    if (detail > 0) continue;
    part.box(
      'wood',
      [half * 2 - 0.02, rise, 0.03],
      { at: [x, y - rise / 2, from - run * step - 0.02], colour: PAINT.oak, vary: 0.08 },
      1.5,
    );
    // A bright edge, so that each step can be seen.
    part.box(
      'gloss',
      [half * 2, 0.022, 0.05],
      { at: [x, y + 0.002, from - run * step], colour: PAINT.yellow },
      9,
    );
  }
  for (const side of [-half - 0.04, half + 0.04]) {
    const { length, turn } = {
      length: Math.hypot(from - to, DECK.y - low),
      turn: Math.atan2(DECK.y - low, from - to),
    };
    part.box(
      'gloss',
      [0.09, 0.42, length + 0.1],
      {
        at: [x + side, (DECK.y + low) / 2 - 0.12, (from + to) / 2],
        turn: [turn, 0, 0],
        colour: PAINT.blue,
      },
      3,
    );
  }
  railings(
    part,
    [-half - 0.04, half + 0.04].map((side): Point[] => [
      [x + side, low + 0.02, from],
      [x + side, DECK.y, to],
    ]),
    detail,
  );
}

function tower(part: Part, detail: Detail): void {
  const { y, front, back, left } = DECK;
  const right = RIGHT + 0.25;
  // Boards underfoot: one floor over the slide, and one joining it to the stairs.
  planks(
    part,
    [(LEFT - 0.2 + right) / 2, y, (front + back) / 2],
    [right - LEFT + 0.2, front - back],
    PAINT.pine,
    detail,
  );
  planks(part, [(left + LEFT - 0.2) / 2, y, -12.15], [LEFT - 0.2 - left, 2.9], PAINT.pine, detail);
  for (const [x, wide, z, deep] of [
    [(LEFT - 0.2 + right) / 2, right - LEFT + 0.2, (front + back) / 2, front - back],
    [(left + LEFT - 0.2) / 2, LEFT - 0.2 - left, -12.15, 2.9],
  ] as const) {
    part.box('gloss', [wide, 0.3, deep], { at: [x, y - 0.24, z], colour: PAINT.navy });
  }
  // Striped walls below, like a circus tent.
  const stripes = 18;
  const foot = 0.05;
  const [low, high] = [foot, y - 0.38];
  const wall = (from: Point, to: Point, count: number) => {
    for (let index = 0; index < count; index++) {
      const mix = (share: number): Flat => [
        from[0] + (to[0] - from[0]) * share,
        from[2] + (to[2] - from[2]) * share,
      ];
      const [a, b] = [mix(index / count), mix((index + 1) / count)];
      part.add(
        'gloss',
        sheet(pick(detail, 2, 1, 1), pick(detail, 6, 3, 1), (u, v) => [
          a[0] + (b[0] - a[0]) * u,
          low + (high - low) * v,
          a[1] + (b[1] - a[1]) * u,
        ]),
        { colour: index % 2 ? PAINT.cream : '#2f9bc4', vary: 0.03 },
      );
    }
  };
  const [w, e, n, s] = [left + 0.1, right - 0.1, back + 0.1, front - 0.1];
  wall([w, 0, s], [e, 0, s], stripes);
  wall([e, 0, s], [e, 0, n], 4);
  wall([e, 0, n], [w, 0, n], stripes);
  wall([w, 0, n], [w, 0, s], 4);
  if (detail < 2) {
    for (const height of [0.16, 3.9]) {
      part.box('gloss', [e - w + 0.12, 0.22, s - n + 0.12], {
        at: [(e + w) / 2, height, (n + s) / 2],
        colour: PAINT.navy,
      });
    }
    // Gold rosettes on the back, each with a ring of lights.
    for (let index = 0; index < 5; index++) {
      const x = w + ((index + 0.5) * (e - w)) / 5;
      rosette(part, [x, 5.7, n - 0.05], Math.PI, COLOURS[index] as string, detail);
      rosette(part, [x, 2.1, n - 0.05], Math.PI, COLOURS[(index + 3) % 6] as string, detail);
    }
    rosette(part, [e + 0.05, 5.7, (n + s) / 2], Math.PI / 2, PAINT.red, detail);
    rosette(part, [w - 0.05, 5.7, (n + s) / 2], -Math.PI / 2, PAINT.red, detail);
    rosette(part, [e + 0.05, 2.1, (n + s) / 2], Math.PI / 2, PAINT.yellow, detail);
    rosette(part, [w - 0.05, 2.1, (n + s) / 2], -Math.PI / 2, PAINT.yellow, detail);
  }
  const stair = STAIRS.x + STAIRS.half + 0.04;
  railings(
    part,
    [
      [
        [left + 0.05, y, -10.72],
        [left + 0.05, y, back + 0.06],
        [right - 0.06, y, back + 0.06],
        [right - 0.06, y, front],
      ],
      [
        [stair, y, STAIRS.to - 0.05],
        [stair, y, -11.75],
        [LEFT - 0.2, y, -11.75],
        [LEFT - 0.2, y, front],
      ],
    ],
    detail,
  );
}

/** A painted disc with a gold rim and lights. It faces +Z before it is turned. */
function rosette(part: Part, at: Point, turn: number, colour: string, detail: Detail): void {
  const disc = new Part();
  const sides = pick(detail, 36, 16, 8);
  disc.add('gloss', new CylinderGeometry(0.7, 0.7, 0.06, sides), {
    turn: [Math.PI / 2, 0, 0],
    colour,
  });
  disc.add('gold', new TorusGeometry(0.72, 0.055, pick(detail, 8, 5, 4), sides), {
    colour: PAINT.gold,
  });
  for (let ray = 0; ray < 8; ray++) {
    const angle = (ray / 8) * Math.PI * 2;
    disc.add('gold', new SphereGeometry(0.16, pick(detail, 10, 6, 4), pick(detail, 6, 4, 3)), {
      at: [Math.sin(angle) * 0.3, Math.cos(angle) * 0.3, 0.03],
      turn: [0, 0, -angle],
      size: [0.55, 1.35, 0.3],
      colour: PAINT.gold,
    });
    bulb(disc, [Math.sin(angle + 0.39) * 0.56, Math.cos(angle + 0.39) * 0.56, 0.05], 0.05, detail);
  }
  part.join(disc, { at, turn: [0, turn, 0] });
}

/** The roof over the start, with the Ride's name along the front. */
function canopy(part: Part, detail: Detail): void {
  const [west, east] = [LEFT - 0.35, RIGHT + 0.35];
  const [north, south] = [DECK.back - 0.2, -10.35];
  const [eave, top] = [10.75, 11.75];
  const centre = (north + south) / 2;
  for (const x of [LEFT - 0.2, RIGHT + 0.19]) {
    for (const z of [DECK.back + 0.06, DECK.front + 0.05]) {
      bar(part, 'gloss', [x, DECK.y - 0.3, z], [x, eave, z], 0.085, PAINT.cream, detail);
    }
  }
  const panels = 14;
  const rows = pick(detail, 10, 5, 2);
  const curve = (v: number): Flat => {
    const angle = Math.PI * v;
    return [
      centre - Math.cos(angle) * ((south - north) / 2),
      eave + Math.sin(angle) * (top - eave),
    ];
  };
  for (let panel = 0; panel < panels; panel++) {
    const [a, b] = [panel, panel + 1].map((edge) => west + ((east - west) * edge) / panels) as [
      number,
      number,
    ];
    const colour = panel % 2 ? PAINT.white : PAINT.blue;
    for (const under of [false, true]) {
      part.add(
        'cloth',
        sheet(
          1,
          rows,
          (u, v) => {
            const [z, y] = curve(v);
            return [a + (b - a) * u, y - (under ? 0.03 : 0), z];
          },
          !under,
        ),
        { colour: under ? PAINT.cream : colour },
      );
    }
    if (detail === 2) continue;
    // A scalloped edge along the back.
    part.add(
      'cloth',
      new CylinderGeometry((b - a) / 2, (b - a) / 2, 0.03, 12, 1, false, -Math.PI / 2, Math.PI),
      { at: [(a + b) / 2, eave, north], turn: [Math.PI / 2, 0, 0], colour },
    );
  }
  for (const x of [west, east]) {
    const rim = Array.from({ length: 13 }, (_, index): Point => {
      const [z, y] = curve(index / 12);
      return [x, y, z];
    });
    part.add('gold', tube(rim, 0.06, detail), { colour: PAINT.gold });
    if (detail === 2) continue;
    // The end of the roof is filled in below its curve.
    for (const flip of [false, true]) {
      part.add(
        'gloss',
        sheet(
          1,
          12,
          (u, v) => {
            const [z, y] = curve(v);
            return [x, u ? y : eave, z];
          },
          flip,
        ),
        { colour: PAINT.navy },
      );
    }
  }
  for (const z of [north, south]) {
    part.box('gold', [east - west, 0.12, 0.12], { at: [MIDDLE, eave, z], colour: PAINT.gold });
  }
  // The name board stands in front of the roof, with a curved top.
  const board = (grow: number, z: number, colour: string, material: 'gloss' | 'gold') => {
    const half = 3.1 + grow;
    const steps = pick(detail, 24, 12, 6);
    const rise = (u: number) => 12.0 + grow + Math.cos((u - 0.5) * Math.PI) * 0.5;
    for (const back of [false, true]) {
      part.add(
        material,
        sheet(
          steps,
          1,
          (u, v) => [
            MIDDLE - half + half * 2 * u,
            v ? rise(u) : 10.82 - grow,
            z + (back ? -0.05 : 0.05),
          ],
          back,
        ),
        { colour },
      );
    }
    part.add(
      material,
      sheet(steps, 1, (u, v) => [MIDDLE - half + half * 2 * u, rise(u), z + (v ? -0.05 : 0.05)]),
      { colour },
    );
  };
  board(0.1, south + 0.06, PAINT.gold, 'gold');
  board(0, south + 0.1, PAINT.navy, 'gloss');
  for (const [z, turn] of [
    [south + 0.2, 0],
    [south - 0.04, Math.PI],
  ] as const) {
    letters(
      part,
      'MAT RACER',
      {
        at: [MIDDLE, 11.5, z],
        turn: [0, turn, 0],
        height: 0.63,
        colour: turn ? PAINT.navy : PAINT.yellow,
        bulbs: turn === 0,
      },
      detail,
    );
  }
  for (const [x, colour] of [
    [west, PAINT.red],
    [east, PAINT.yellow],
  ] as const) {
    finial(part, [x, top - 0.02, centre], 0.2, detail);
    flag(part, [x, top + 0.2, centre], 0.95, colour, detail);
  }
  // A number over each lane, hung where riders and the crowd below can both read it.
  LANES.forEach((x, lane) => numberDisc(part, [x, eave - 0.42, south + 0.02], lane, 0.32, detail));
  for (let x = west + 0.3; x < east; x += 0.35) bulb(part, [x, eave, south + 0.09], 0.05, detail);
}

function numberDisc(
  part: Part,
  [x, y, z]: Point,
  lane: number,
  size: number,
  detail: Detail,
): void {
  part.add('gloss', new CylinderGeometry(size, size, 0.07, pick(detail, 28, 14, 8)), {
    at: [x, y, z],
    turn: [Math.PI / 2, 0, 0],
    colour: COLOURS[lane] as string,
  });
  if (detail < 2) {
    part.add('gold', new TorusGeometry(size, 0.03, 6, pick(detail, 28, 14, 8)), {
      at: [x, y, z],
      colour: PAINT.gold,
    });
  }
  for (const [face, turn] of [
    [0.03, 0],
    [-0.03, Math.PI],
  ] as const) {
    letters(
      part,
      String(lane + 1),
      { at: [x, y, z + face], turn: [0, turn, 0], height: size * 1.05, colour: PAINT.white },
      Math.max(1, detail) as Detail,
    );
  }
}

/** The arch over the finishing line, and the soft landing after it. */
function finish(part: Part, detail: Detail): void {
  const z = 7.6;
  const [west, east] = [LEFT - 0.4, RIGHT + 0.4];
  for (const x of [west, east]) {
    part.add('gloss', rounded([0.34, 3.9, 0.34], 0.05, detail), {
      at: [x, 1.95, z],
      colour: PAINT.blue,
    });
    part.add('gold', rounded([0.46, 0.14, 0.46], 0.04, detail), {
      at: [x, 0.12, z],
      colour: PAINT.gold,
    });
    if (detail < 2) finial(part, [x, 4.35, z], 0.26, detail);
    for (let y = 0.6; y < 3.1; y += 0.4) bulb(part, [x, y, z + 0.19], 0.05, detail);
  }
  chequers(part, [MIDDLE, 3.9, z], [east - west + 0.34, 0.8], 0.27, 0, detail);
  for (const y of [3.47, 4.33]) {
    part.add('gold', rounded([east - west + 0.44, 0.08, 0.16], 0.03, detail), {
      at: [MIDDLE, y, z],
      colour: PAINT.gold,
    });
  }
  LANES.forEach((x, lane) => numberDisc(part, [x, 3.05, z], lane, 0.3, detail));
  for (let x = west + 0.2; x < east; x += 0.32) {
    for (const face of [-0.09, 0.09]) bulb(part, [x, 4.34, z + face], 0.045, detail);
  }
  // Thick mats at the end, sloping down to the ground.
  const low = surface(FOOT);
  const outline: Flat[] = [
    [FOOT, 0.02],
    [FOOT, low],
    [FOOT + 0.4, low - 0.03],
    [12.9, 0.05],
    [12.95, 0.02],
  ];
  LANES.forEach((x, lane) => {
    const half = WIDE / 2 - 0.02;
    part.add(
      'cloth',
      sheet(
        pick(detail, 3, 1, 1),
        outline.length - 1,
        (u, v) => {
          const [along, y] = outline[Math.round(v * (outline.length - 1))] as Flat;
          return [x - half + half * 2 * u, y, along];
        },
        true,
      ),
      { colour: lane % 2 ? '#3a74b8' : '#2b5c9c' },
    );
  });
  for (const x of [LEFT, RIGHT]) {
    for (const flip of [false, true]) {
      part.add(
        'cloth',
        sheet(
          1,
          outline.length - 1,
          (u, v) => {
            const [along, y] = outline[Math.round(v * (outline.length - 1))] as Flat;
            return [x, u ? y : 0.02, along];
          },
          flip,
        ),
        { colour: '#244d85' },
      );
    }
  }
}

/** Where the winners stand, with a cup on the top step. */
function podium(part: Part, [x, y, z]: Point, detail: Detail): void {
  for (const [dx, tall, place] of [
    [0, 0.62, 1],
    [-0.62, 0.44, 2],
    [0.62, 0.3, 3],
  ] as const) {
    part.add('gloss', rounded([0.6, tall, 0.6], 0.03, detail), {
      at: [x + dx, y + tall / 2, z],
      colour: [PAINT.yellow, '#c9d1d8', '#c07a3e'][place - 1] as string,
    });
    letters(
      part,
      String(place),
      { at: [x + dx, y + tall / 2, z + 0.3], height: 0.2, colour: PAINT.navy },
      Math.max(1, detail) as Detail,
    );
  }
  part.add(
    'gold',
    lathe(
      [
        [0, 0],
        [0.13, 0],
        [0.13, 0.05],
        [0.04, 0.09],
        [0.035, 0.2],
        [0.12, 0.27],
        [0.17, 0.4],
        [0.18, 0.52],
        [0.16, 0.52],
        [0, 0.34],
      ],
      pick(detail, 24, 12, 6),
    ),
    { at: [x, y + 0.62, z], colour: PAINT.gold },
  );
  if (detail === 2) return;
  for (const side of [-1, 1]) {
    part.add('gold', new TorusGeometry(0.08, 0.017, 6, 14), {
      at: [x + side * 0.19, y + 1.03, z],
      colour: PAINT.gold,
    });
  }
}

/** Spare mats, rolled and stacked for the next riders. */
function spareMats(part: Part, [x, y, z]: Point, turn: number, detail: Detail): void {
  const rack = new Part();
  rack.add('wood', rounded([1.5, 0.12, 0.8], 0.03, detail), {
    at: [0, 0.12, 0],
    colour: PAINT.oak,
  });
  for (const [dx, dy, lane] of [
    [-0.5, 0, 0],
    [-0.17, 0, 2],
    [0.17, 0, 4],
    [0.5, 0, 1],
    [-0.33, 0.29, 3],
    [0, 0.29, 5],
    [0.33, 0.29, 0],
    [-0.16, 0.58, 4],
    [0.17, 0.58, 2],
  ] as const) {
    const sides = pick(detail, 16, 8, 5);
    rack.add('cloth', new CylinderGeometry(0.16, 0.16, 0.72, sides), {
      at: [dx, 0.34 + dy, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: COLOURS[lane] as string,
    });
    if (detail > 0) continue;
    for (const face of [-0.362, 0.362]) {
      for (const radius of [0.05, 0.1]) {
        rack.add('cloth', new TorusGeometry(radius, 0.01, 4, 14), {
          at: [dx, 0.34 + dy, face],
          colour: PAINT.cream,
        });
      }
    }
  }
  part.join(rack, { at: [x, y, z], turn: [0, turn, 0] });
}

function grounds(part: Part, detail: Detail): void {
  lawn(part, 14.7, 29.7, 0.03, detail);
  // Paving to the stairs, along the front, and past the landing.
  part.box('matte', [14, 0.05, 2.1], { at: [0, 0.025, 13.85], colour: '#d8c8a4' }, 1.4);
  if (detail === 0) {
    for (let x = -6.5; x < 7; x += 1) {
      part.box('matte', [0.02, 0.012, 2.1], { at: [x, 0.05, 13.85], colour: '#b7a681' }, 9);
    }
    for (const z of [13.2, 13.9, 14.55]) {
      part.box('matte', [14, 0.012, 0.02], { at: [0, 0.05, z], colour: '#b7a681' }, 9);
    }
  }
  fenceRound(part, 7.3, 14.8, [-6, 3], detail);
  archway(part, [-6, 0, 14.8], true, detail);
  archway(part, [3, 0, 14.8], false, detail);
  podium(part, [-3.95, 0.05, 12.1], detail);
  spareMats(part, [-3.7, 0.05, 14.1], 0.12, detail);
  for (const [x, z, size] of [
    [6.4, 11.6, 0.9],
    [6.55, 5.2, 0.8],
    [6.35, -0.6, 1],
    [6.5, -6.4, 0.85],
    [6.4, -12.6, 1],
    [-4, 7.4, 0.8],
    [-4.1, 1.6, 0.9],
    [-3.9, -4.4, 0.95],
    [5.9, 12, 0.6],
    [6.6, 6, 0.55],
  ] as const) {
    bush(part, [x, 0.03, z], size, detail);
  }
  tufts(
    part,
    Array.from({ length: 34 }, (_, index): Flat => {
      const z = 11 - (index % 17) * 1.45;
      return index < 17 ? [5.6 + (index % 3) * 0.55, z] : [-4.7 + (index % 4) * 0.42, z];
    }),
    0.03,
    detail,
    [PAINT.yellow, PAINT.red, PAINT.white, '#8a55b5'],
  );
}

/** One mat for each rider. Its middle is where they sit, and it curls up in front of their feet. */
function mat(detail: Detail): Part {
  const part = new Part();
  const rows = pick(detail, 14, 6, 3);
  const shape =
    (drop: number) =>
    (u: number, v: number): Point => {
      const z = 0.42 - 1.5 * v;
      const curl = Math.max(0, v - 0.8) / 0.2;
      return [(u - 0.5) * 0.74, -0.012 + curl * curl * 0.13 - drop, z];
    };
  // The colour runs in stripes, so that one mat suits every lane.
  for (const [from, to, colour] of [
    [0, 0.2, PAINT.navy],
    [0.2, 0.32, PAINT.yellow],
    [0.32, 0.68, PAINT.navy],
    [0.68, 0.8, PAINT.yellow],
    [0.8, 1, PAINT.navy],
  ] as const) {
    part.add(
      'cloth',
      sheet(1, rows, (u, v) => shape(0)(from + (to - from) * u, v)),
      { colour },
    );
  }
  part.add('cloth', sheet(1, rows, shape(0.03), true), { colour: '#141f38' });
  if (detail === 2) return part;
  for (const side of [0, 1]) {
    const rim = Array.from({ length: rows + 1 }, (_, index) => shape(0.014)(side, index / rows));
    part.add('cloth', tube(rim, 0.022, 2), { colour: PAINT.cream });
    // A loop to hold.
    const x = (side - 0.5) * 0.62;
    part.add(
      'cloth',
      tube(
        [
          [x, 0, -0.36],
          [x, 0.07, -0.42],
          [x, 0.07, -0.54],
          [x, 0, -0.6],
        ],
        0.016,
        detail === 0 ? 1 : 2,
      ),
      { colour: PAINT.red },
    );
  }
  return part;
}

function base(detail: Detail): Part {
  const part = new Part();
  grounds(part, detail);
  frame(part, detail);
  tower(part, detail);
  stairs(part, detail);
  slide(part, detail);
  canopy(part, detail);
  finish(part, detail);
  return part;
}

export default {
  build: (detail) => ({ static: base(detail), mat: mat(detail) }),
  shading: 0.5,
} satisfies ModelSource;
