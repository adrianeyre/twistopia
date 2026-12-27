import { CylinderGeometry } from 'three';
import { PAINT, bar, barrel, beam, planks, rounded, sheet, tube } from '../kit/fairground.ts';
import { character } from '../kit/figures.ts';
import { rock, tree, tufts } from '../kit/landscape.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { around, blob, coil, cycle, drum, hoop, spark, surroundings } from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { blend, carve, egg, limb, sculpt, slab } from '../kit/sculpt.ts';
import type { Form } from '../kit/sculpt.ts';
import { doubleBench, frontDeck, lights, nameBoard, waveBoard } from '../kit/swings.ts';
import { rope } from '../kit/wild.ts';

/** These follow the Ride's definition. */
const AXLE = 9.2;
const ARM = 6.6;
const LEG = 2.6;
const FOOT = 4.4;
const TOP = 1.8;

const NORSE = {
  tar: '#4a2f1d',
  oak: '#8c5b32',
  honey: '#b98146',
  red: '#a92a20',
  cream: '#f1e2bd',
  blue: '#275d83',
  green: '#3d7550',
  ochre: '#e0a02f',
  fjord: '#2f7fa0',
  deep: '#1f5f86',
  stone: '#8d8f8c',
} as const;

/** The hull, measured from the pins. It stays inside the shape in the Ride's definition. */
const HALF = 5.35;
const gunwale = (x: number) => -0.12 + 0.012 * x * x + 0.55 * Math.max(0, Math.abs(x) - 3.7) ** 2;
const keel = (x: number) => -1.42 + 0.018 * x * x + 0.32 * Math.max(0, Math.abs(x) - 3.4) ** 2;
const wideAt = (x: number) => 1.47 * Math.max(0, 1 - Math.abs(x / HALF) ** 3.6) ** 0.62 + 0.05;
function hullAt(x: number, down: number, side: number, out: number): Point {
  const wide = wideAt(x) * Math.max(0, 1 - down ** 3.4) ** 0.7;
  return [x, gunwale(x) + (keel(x) - gunwale(x)) * down - out * down * 0.5, side * (wide + out)];
}

/** A dragon's head and neck, rising to look along +X. Its neck starts at the origin. */
const DRAGON: Form = carve(
  0.03,
  blend(
    0.07,
    coil(
      [
        [-0.55, -0.75, 0, 0.2],
        [-0.05, -0.1, 0, 0.23],
        [0.12, 0.6, 0, 0.2],
        [-0.02, 1.25, 0, 0.17],
        [0.06, 1.72, 0, 0.17],
      ],
      { depth: 0.022, each: 0.17 },
    ),
    egg([0.18, 1.86, 0], [0.27, 0.2, 0.18]),
    limb([0.3, 1.9, 0], [0.66, 1.84, 0], 0.13, 0.095),
    limb([0.24, 1.72, 0], [0.56, 1.6, 0], 0.09, 0.05),
    // Nostrils, brows, ears and a crest that curls back.
    limb([0.68, 1.95, 0.06], [0.72, 1.98, 0.07], 0.045),
    limb([0.68, 1.95, -0.06], [0.72, 1.98, -0.07], 0.045),
    limb([0.36, 2.0, 0.12], [0.16, 2.09, 0.14], 0.05),
    limb([0.36, 2.0, -0.12], [0.16, 2.09, -0.14], 0.05),
    limb([0.06, 1.98, 0.13], [-0.24, 2.24, 0.2], 0.06, 0.02),
    limb([0.06, 1.98, -0.13], [-0.24, 2.24, -0.2], 0.06, 0.02),
    ...[0, 1, 2, 3, 4].map((spike) =>
      limb(
        [-0.16 + 0.06 * Math.sin(spike), 1.62 - spike * 0.32, 0],
        [-0.38 + 0.08 * Math.sin(spike), 1.74 - spike * 0.32, 0],
        0.07,
        0.02,
      ),
    ),
  ),
  limb([0.42, 1.76, 0], [0.8, 1.71, 0], 0.035, 0.06),
);

function dragon(detail: Detail, cell = pick(detail, 0.046, 0.07, 0.15)): Part {
  const part = new Part();
  if (detail === 2) {
    // From far away, a curved neck and a long head are enough.
    bar(part, 'gloss', [-0.5, -0.7, 0], [0.1, 0.4, 0], 0.22, NORSE.red, 2);
    bar(part, 'gloss', [0.1, 0.3, 0], [0.02, 1.75, 0], 0.18, NORSE.red, 2);
    part.box('gloss', [0.75, 0.3, 0.3], { at: [0.3, 1.85, 0], colour: NORSE.red });
    return part;
  }
  part.add(
    'gloss',
    sculpt(DRAGON, [-0.85, -1.05, -0.36], [0.9, 2.4, 0.36], cell, (x, y, z) => {
      if (Math.abs(z) < 0.07 && x < -0.13 && y > 0.1) return NORSE.ochre;
      if (y > 1.98 && x < 0.1) return NORSE.ochre;
      if (y < 1.72 && x > 0.02 && Math.abs(z) < 0.12) return NORSE.cream;
      return NORSE.red;
    }),
  );
  for (const side of [-1, 1]) {
    part.add('gloss', blob(1), { at: [0.35, 1.93, side * 0.145], size: 0.05, colour: PAINT.white });
    part.add('gloss', blob(1), {
      at: [0.375, 1.93, side * 0.18],
      size: 0.026,
      colour: '#17120e',
    });
    for (const [x, y, long] of [
      [0.72, 1.8, -0.1],
      [0.6, 1.78, -0.08],
      [0.5, 1.64, 0.08],
    ] as const)
      part.add(
        'gloss',
        new CylinderGeometry(long > 0 ? 0.002 : 0.022, long > 0 ? 0.022 : 0.002, Math.abs(long), 6),
        {
          at: [x, y + long / 2, side * 0.055],
          colour: PAINT.white,
        },
      );
  }
  return part;
}

/** A round shield with a boss, facing +Z. */
function shield(part: Part, at: Point, turn: Point, size: number, look: number, detail: Detail) {
  const one = new Part();
  const pair = cycle(
    [
      [NORSE.red, NORSE.cream],
      [NORSE.blue, NORSE.ochre],
      [NORSE.cream, NORSE.green],
      [NORSE.ochre, NORSE.red],
    ] as const,
    look,
  );
  const sides = pick(detail, 24, 14, 8);
  one.add('wood', new CylinderGeometry(size, size, 0.05, sides), {
    turn: [Math.PI / 2, 0, 0],
    colour: pair[0],
  });
  if (detail < 2) {
    // Two painted quarters, or a bar across, by turns.
    for (const quarter of look % 2 ? [0, 1] : [0, 1, 2])
      one.add(
        'gloss',
        new CylinderGeometry(
          size * 0.94,
          size * 0.94,
          0.012,
          pick(detail, 8, 4, 2),
          1,
          false,
          (quarter * Math.PI * 2) / (look % 2 ? 2 : 3),
          look % 2 ? Math.PI / 2 : Math.PI / 3,
        ),
        { at: [0, 0, 0.026], turn: [Math.PI / 2, 0, 0], colour: pair[1] },
      );
    hoop(one, 'metal', [0, 0, 0.015], size, 0.024, PAINT.iron, 1);
    one.add('metal', blob(1), {
      at: [0, 0, 0.03],
      size: [size * 0.25, size * 0.25, 0.07],
      colour: '#c3c8cc',
    });
  }
  part.join(one, { at, turn });
}

function boat(detail: Detail): Part {
  const part = new Part();
  const long = pick(detail, 42, 22, 10);
  const strakes = pick(detail, 7, 5, 2);
  const spot = (u: number) => (u * 2 - 1) * HALF;
  for (const side of [-1, 1]) {
    for (let strake = 0; strake < strakes; strake++) {
      const [top, bottom] = [strake / strakes, (strake + 1) / strakes];
      part.add(
        'wood',
        sheet(
          long,
          pick(detail, 2, 1, 1),
          (u, v) => hullAt(spot(u), top + (bottom - top) * v, side, detail === 2 ? 0 : 0.045 * v),
          side > 0,
        ),
        { colour: strake === 0 ? NORSE.tar : strake % 2 ? NORSE.oak : NORSE.honey, vary: 0.1 },
      );
      if (detail < 2)
        part.add(
          'wood',
          sheet(long, 1, (u, v) => hullAt(spot(u), bottom, side, 0.045 * (1 - v)), side > 0),
          { colour: NORSE.tar },
        );
    }
    part.add(
      'wood',
      sheet(
        long,
        pick(detail, 5, 3, 1),
        (u, v) => hullAt(spot(u) * 0.985, v * 0.92, side, -0.06),
        side < 0,
      ),
      { colour: NORSE.oak },
    );
    const rail = Array.from(
      { length: pick(detail, 25, 13, 7) },
      (_, index, all = pick(detail, 24, 12, 6)) => {
        const x = spot(index / all);
        return [x, gunwale(x) + 0.03, side * (wideAt(x) - 0.03)] as Point;
      },
    );
    part.add('wood', tube(rail, 0.06, detail), { colour: NORSE.honey });
    // The shield wall.
    const shields = pick(detail, 11, 11, 6);
    for (let index = 0; index < shields; index++) {
      const x = (index / (shields - 1) - 0.5) * 7.8;
      const slope = (wideAt(x + 0.05) - wideAt(x - 0.05)) / 0.1;
      shield(
        part,
        [x, gunwale(x) - 0.12, side * (wideAt(x) + 0.075)],
        [0, side > 0 ? -Math.atan(slope) : Math.PI + Math.atan(slope), 0],
        pick(detail, 0.35, 0.35, 0.5),
        index,
        detail,
      );
    }
  }
  // The floor, and the benches down the middle.
  part.add(
    'wood',
    sheet(pick(detail, 24, 12, 6), 1, (u, v) => {
      const x = (u * 2 - 1) * 4.6;
      const wide = wideAt(x) * 0.9;
      return [x, -0.8 + 0.42 * Math.max(0, Math.abs(x) - 3.9), (0.5 - v) * 2 * wide];
    }),
    { colour: PAINT.pine },
  );
  part.box('wood', [7.4, 0.34, 0.5], { at: [0, -0.66, 0], colour: NORSE.tar });
  doubleBench(
    part,
    { y: -0.35, z: 0.34, width: 7.44, seats: 12 },
    { pad: NORSE.red, wood: NORSE.oak },
    detail,
  );

  // Raised decks and the carved ends of the ship.
  for (const end of [-1, 1]) {
    const stem: Point[] = [
      [end * 4.0, keel(4) - 0.03, 0],
      [end * 4.6, keel(4.6) - 0.02, 0],
      [end * 5.05, keel(5.05) + 0.05, 0],
      [end * 5.32, 0.6, 0],
      [end * 5.4, 1.35, 0],
    ];
    part.add('wood', tube(stem, 0.15, detail), { colour: NORSE.tar });
    if (detail < 2) {
      barrel(part, [end * 4.32, -0.62, 0.42], 0.6, detail);
      part.add('wood', rounded([0.5, 0.34, 0.6], 0.05, detail), {
        at: [end * 4.35, -0.44, -0.38],
        colour: NORSE.honey,
      });
      part.add('gold', rounded([0.52, 0.06, 0.62], 0.02, detail), {
        at: [end * 4.35, -0.36, -0.38],
        colour: PAINT.gold,
      });
    }
  }
  part.join(dragon(detail), { at: [5.3, 1.05, 0] });
  // The dragon's tail curls up over the stern.
  const tail = coil(
    Array.from({ length: 22 }, (_, step) => {
      const share = step / 21;
      const angle = share * Math.PI * 2.5;
      const reach = 0.62 * (1 - share * 0.72);
      return share < 0.12
        ? ([-5.38 - share * 0.4, 1.1 + share * 6, 0, 0.18] as const)
        : ([
            -4.88 - Math.cos(angle - 0.9) * reach,
            2.05 + Math.sin(angle - 0.9) * reach,
            0,
            0.17 * (1 - share * 0.55),
          ] as const);
    }),
    { depth: 0.018, each: 0.17 },
  );
  part.add(
    'gloss',
    sculpt(tail, [-5.85, 0.85, -0.3], [-4, 2.95, 0.3], pick(detail, 0.05, 0.07, 0.15), (x, y) =>
      Math.hypot(x + 4.88, y - 2.05) > 0.68 ? NORSE.ochre : NORSE.red,
    ),
  );

  // The mast stands between the two rows.
  bar(part, 'wood', [0, -0.8, 0], [0, 5.15, 0], 0.085, NORSE.honey, detail);
  part.add('gold', blob(detail), { at: [0, 5.2, 0], size: 0.15, colour: PAINT.gold });
  bar(part, 'wood', [0.13, 4.45, -1.5], [0.13, 4.45, 1.5], 0.06, NORSE.tar, detail);
  bar(part, 'wood', [0.13, 1.72, -1.4], [0.13, 1.72, 1.4], 0.045, NORSE.tar, detail);
  const stripes = 7;
  for (const back of [false, true])
    part.add(
      'cloth',
      sheet(
        pick(detail, stripes * 4, stripes * 2, stripes),
        pick(detail, 16, 8, 3),
        (u, v) => [
          0.15 +
            Math.sin(u * Math.PI) ** 0.7 * Math.sin(v * Math.PI) ** 0.6 * 0.6 +
            (back ? -0.012 : 0.012),
          1.76 + v * 2.66,
          (0.5 - u) * 2.75,
        ],
        back,
      ),
      {
        colour: (_, __, z) =>
          Math.floor((z / 2.75 + 0.5) * stripes * 0.9999) % 2 ? NORSE.cream : NORSE.red,
      },
    );
  if (detail < 2) {
    // A black raven's wheel on the sail, and the ropes that hold the mast.
    for (const [radius, thick] of [
      [0.62, 0.045],
      [0.2, 0.04],
    ] as const)
      part.add(
        'gold',
        tube(
          Array.from({ length: 16 }, (_, step) => {
            const angle = (step / 16) * Math.PI * 2;
            const [y, z] = [3.05 + Math.sin(angle) * radius, Math.cos(angle) * radius];
            const [u, v] = [0.5 - z / 2.75, (y - 1.76) / 2.66];
            return [0.18 + Math.sin(u * Math.PI) ** 0.7 * Math.sin(v * Math.PI) ** 0.6 * 0.6, y, z];
          }),
          thick,
          1,
          true,
        ),
        { colour: PAINT.gold },
      );
    around(8, (angle) => {
      const spoke = (radius: number): Point => {
        const [y, z] = [3.05 + Math.sin(angle) * radius, Math.cos(angle) * radius];
        const [u, v] = [0.5 - z / 2.75, (y - 1.76) / 2.66];
        return [0.19 + Math.sin(u * Math.PI) ** 0.7 * Math.sin(v * Math.PI) ** 0.6 * 0.6, y, z];
      };
      bar(part, 'gold', spoke(0.2), spoke(0.6), 0.03, PAINT.gold, detail);
    });
    for (const end of [-1, 1])
      rope(
        part,
        [
          [0, 4.95, 0],
          [end * 2.4, 2.9, 0],
          [end * 4.75, 0.95, 0],
        ],
        0.028,
        detail,
      );
  }
  return part;
}

/** The two arms that carry the ship, with a band of carving down each. */
function arms(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    const z = side * 1.79;
    part.box('wood', [0.34, ARM + 0.2, 0.16], { at: [0, -ARM / 2, z], colour: NORSE.honey }, 0.8);
    drum(part, 'wood', [0, 0, z], 0.62, 0.24, NORSE.tar, detail);
    drum(part, 'gold', [0, 0, z], 0.42, 0.29, PAINT.gold, detail);
    drum(part, 'metal', [0, -ARM, z], 0.3, 0.26, PAINT.iron, detail);
    drum(part, 'gold', [0, -ARM, z], 0.17, 0.3, PAINT.gold, detail);
    bar(part, 'metal', [0, -ARM, side * 1.45], [0, -ARM, z], 0.1, PAINT.iron, detail);
    if (detail === 2) continue;
    // Two strands that weave over and under each other.
    const face = z + side * 0.085;
    for (const phase of [0, Math.PI])
      part.add(
        'gloss',
        tube(
          Array.from({ length: 29 }, (_, step) => {
            const y = -0.75 - (step / 28) * (ARM - 1.35);
            const wave = step * (Math.PI / 4) + phase;
            return [Math.sin(wave) * 0.1, y, face + side * (0.012 + 0.012 * Math.cos(wave))];
          }),
          0.026,
          1,
        ),
        { colour: phase ? NORSE.ochre : NORSE.red },
      );
    for (const edge of [-0.17, 0.17])
      lights(part, [edge, -0.6, face], [edge, -ARM + 0.3, face], 18, 0.034, detail);
  }
  return part;
}

/** Two planks that cross at the axle and end in dragons, as on the end of a chieftain's tent. */
function tentPosts(part: Part, side: number, detail: Detail): void {
  for (const end of [-1, 1]) {
    const z = side * (LEG + end * 0.13);
    const [dx, dy] = [-end * FOOT, AXLE - 0.1];
    const long = Math.hypot(dx, dy);
    const reach = 1 + 2.1 / long;
    const tip: Point = [end * FOOT + dx * reach, 0.1 + dy * reach, z];
    const lean = Math.atan2(-dx, dy);
    const plank = new Part();
    const size = long * reach;
    plank.box('wood', [0.46, size, 0.2], { at: [0, size / 2, 0], colour: NORSE.oak }, 0.8);
    if (detail < 2) {
      for (const face of [-1, 1]) {
        plank.box('gloss', [0.07, size - 1.2, 0.02], {
          at: [0, size / 2 + 0.2, face * 0.105],
          colour: end > 0 ? NORSE.red : NORSE.blue,
        });
        if (face === side)
          for (const edge of [-0.17, 0.17])
            lights(
              plank,
              [edge, 0.9, face * 0.11],
              [edge, size - 0.2, face * 0.11],
              26,
              0.045,
              detail,
            );
      }
    }
    part.join(plank, { at: [end * FOOT, 0.1, z], turn: [0, 0, lean] });
    const head = new Part().join(dragon(detail === 0 ? 1 : 2, 0.092), {
      at: [0, -0.35, 0],
      size: 0.95,
    });
    part.join(head, { at: tip, turn: [0, end > 0 ? Math.PI : 0, 0] });
    rock(part, [end * FOOT, 0.12, z], [0.62, 0.42, 0.55], detail);
  }
  drum(part, 'gold', [0, AXLE, side * (LEG + 0.28)], 0.46, 0.12, PAINT.gold, detail);
  shield(
    part,
    [0, AXLE, side * (LEG + 0.38)],
    [0, side > 0 ? 0 : Math.PI, 0],
    0.95,
    side > 0 ? 1 : 3,
    detail,
  );
  if (detail < 2)
    around(16, (angle) =>
      spark(
        part,
        [Math.sin(angle) * 1.02, AXLE + Math.cos(angle) * 1.02, side * (LEG + 0.4)],
        0.05,
        detail,
      ),
    );
  bar(
    part,
    'metal',
    [0, AXLE, side * 1.62],
    [0, AXLE, side * (LEG + 0.2)],
    0.17,
    PAINT.iron,
    detail,
  );
}

function runestone(part: Part, at: Point, turn: number, detail: Detail): void {
  const stone = new Part();
  stone.add(
    'matte',
    sculpt(
      blend(
        0.12,
        slab([0, 0.55, 0], [0.68, 0.75, 0.22], 0.12),
        egg([0.05, 1.2, 0], [0.56, 0.86, 0.25]),
      ),
      [-0.75, -0.1, -0.35],
      [0.75, 2.1, 0.35],
      pick(detail, 0.09, 0.14, 0.3),
      (x, y) => (Math.sin(x * 9 + y * 5) > 0.5 ? '#9c9e99' : NORSE.stone),
    ),
  );
  if (detail < 2) {
    // A snake winds round the edge, and glowing runes run down the middle.
    stone.add(
      'gloss',
      tube(
        Array.from({ length: 22 }, (_, step) => {
          const angle = -2.6 + (step / 21) * 5.2;
          const [x, y] = [Math.sin(angle) * 0.42, 0.88 + Math.cos(angle) * 0.82];
          return [x, y + 0.08, 0.228 + 0.02 * Math.cos(angle)];
        }),
        0.035,
        1,
      ),
      { colour: NORSE.red },
    );
    for (const [index, lines] of [
      [
        [0, 0, 0, 1],
        [0, 1, 0.5, 0.7],
        [0, 0.7, 0.5, 0.4],
      ],
      [
        [0, 0, 0, 1],
        [-0.4, 0.75, 0.4, 0.35],
      ],
      [
        [0, 0, 0, 1],
        [0, 1, 0.45, 0.72],
        [0.45, 0.72, 0, 0.45],
      ],
      [
        [-0.3, 0, -0.3, 1],
        [0.3, 0, 0.3, 1],
        [-0.3, 0.7, 0.3, 0.4],
      ],
    ].entries())
      for (const [x1, y1, x2, y2] of lines as [number, number, number, number][])
        bar(
          stone,
          'glow',
          [x1 * 0.26, 1.28 - index * 0.31 + y1 * 0.24, 0.252],
          [x2 * 0.26, 1.28 - index * 0.31 + y2 * 0.24, 0.252],
          0.016,
          '#7fe3ff',
          2,
        );
  }
  part.join(stone, { at, turn: [0, turn, 0] });
}

function base(detail: Detail): Part {
  const part = new Part();
  const [halfWidth, halfDepth] = [11.7, 5.7];
  surroundings(
    part,
    { halfWidth, halfDepth, entrance: -4.5, exit: 4.5, until: 5.45, plate: '#8aa866' },
    detail,
  );
  // The fjord, with a shingle shore round it.
  part.add('matte', rounded([17.4, 0.1, 5.3], 0.04, detail), {
    at: [0, 0.1, -0.6],
    colour: '#a59c88',
  });
  part.box('water', [16.8, 0.06, 4.7], { at: [0, 0.15, -0.6], colour: NORSE.deep }, 1);
  for (const [z, high, colour, shift] of [
    [-1.72, 0.95, NORSE.fjord, 0],
    [-1.95, 0.72, NORSE.deep, 0.45],
    [1.7, 0.95, NORSE.fjord, 0.3],
  ] as const)
    waveBoard(part, { half: 7.9, z, high, colour, shift }, detail);
  for (const side of [-1, 1]) tentPosts(part, side, detail);

  frontDeck(
    part,
    {
      top: TOP,
      half: 5.5,
      back: 1.98,
      front: 3.7,
      foot: 5.45,
      doors: [-4.5, 4.5],
      timber: NORSE.tar,
    },
    detail,
  );
  // Waves along the front of the deck too, between the two flights of steps.
  waveBoard(part, { half: 3.45, z: 3.84, high: 1.25, colour: NORSE.fjord, pitch: 1.7 }, detail);
  waveBoard(
    part,
    { half: 3.45, z: 4.02, high: 0.85, colour: NORSE.deep, pitch: 1.5, shift: 0.5 },
    detail,
  );
  nameBoard(
    part,
    'VIKING LONGBOAT',
    {
      at: [0, 2.05, 4.35],
      high: 0.42,
      board: NORSE.tar,
      trim: NORSE.ochre,
      ink: PAINT.gold,
      posts: NORSE.red,
    },
    detail,
  );

  // A chieftain with a horn, his treasure, and stones cut with runes.
  const chief = new Part();
  character(
    chief,
    {
      skin: '#e3ab84',
      coat: NORSE.blue,
      trim: NORSE.ochre,
      legs: '#6d5a44',
      boots: '#3b2a1d',
      hair: '#c8702c',
      hat: 'helmet',
      hatColour: '#aeb6bd',
      beard: true,
    },
    [
      [-0.5, 1.02, 0.2],
      [0.26, 1.5, 0.34],
    ],
    detail,
  );
  if (detail < 2) {
    chief.add(
      'gloss',
      sculpt(
        coil([
          [0.03, 1.52, 0.2, 0.025],
          [0.2, 1.5, 0.36, 0.04],
          [0.38, 1.6, 0.46, 0.06],
          [0.46, 1.8, 0.5, 0.085],
        ]),
        [-0.1, 1.35, 0.1],
        [0.62, 1.95, 0.68],
        0.032,
        (_, y) => (y > 1.74 ? PAINT.gold : NORSE.cream),
      ),
    );
    for (const side of [-1, 1])
      chief.add('gloss', new CylinderGeometry(0.004, 0.04, 0.24, 8), {
        at: [side * 0.2, 1.8, -0.01],
        turn: [0, 0, -side * 0.5],
        colour: NORSE.cream,
      });
    shield(chief, [-0.56, 0.95, 0.3], [0, -0.3, 0], 0.38, 1, detail);
  }
  part.join(chief, { at: [-9.2, 0.1, 3.7], size: 1.15, turn: [0, 0.2, 0] });
  runestone(part, [8.7, 0.08, 3.9], -0.25, detail);
  runestone(part, [10.1, 0.08, 3.1], -0.5, detail);
  runestone(part, [-10.6, 0.08, -3.6], 0.6, detail);
  for (const [x, z, high] of [
    [10.4, -3.9, 4.6],
    [-10.5, 0.6, 4.2],
    [10.6, 0.1, 3.6],
  ] as const)
    tree(part, 'pine', [x, 0.05, z], high, detail);
  if (detail < 2) {
    for (const [x, z] of [
      [-8, 4.3],
      [-7.5, 3.8],
      [7.4, 4.4],
    ] as const)
      barrel(part, [x, 0.09, z], 0.9, detail);
    for (const [x, z, size] of [
      [-8.8, -2.9, 0.5],
      [8.9, -2.4, 0.6],
      [8.8, 1.7, 0.45],
      [-8.9, 1.6, 0.55],
      [0.6, -3.35, 0.4],
      [-4.8, -3.4, 0.5],
      [5.4, -3.4, 0.45],
    ] as const)
      rock(part, [x, 0.14, z], size, detail);
    // A camp fire with a pot over it.
    const fire: Point = [-9.4, 0.1, -1.6];
    around(8, (angle) =>
      rock(
        part,
        [fire[0] + Math.sin(angle) * 0.55, 0.14, fire[2] + Math.cos(angle) * 0.55],
        0.17,
        detail,
      ),
    );
    around(3, (angle) =>
      beam(
        part,
        [fire[0] + Math.sin(angle) * 0.85, 0.05, fire[2] + Math.cos(angle) * 0.85],
        [fire[0], 1.6, fire[2]],
        0.07,
        NORSE.oak,
      ),
    );
    around(5, (angle, index) =>
      part.add('glow', new CylinderGeometry(0.01, 0.12, 0.42 + (index % 2) * 0.16, 7), {
        at: [fire[0] + Math.sin(angle) * 0.17, 0.35, fire[2] + Math.cos(angle) * 0.17],
        colour: index % 2 ? '#ffb02e' : '#ff6a1f',
      }),
    );
    part.add('metal', blob(detail), {
      at: [fire[0], 0.95, fire[2]],
      size: [0.3, 0.24, 0.3],
      colour: PAINT.iron,
    });
    bar(part, 'metal', [fire[0], 1.15, fire[2]], [fire[0], 1.55, fire[2]], 0.015, PAINT.iron, 2);
    tufts(
      part,
      Array.from({ length: 34 }, (_, index) => [
        (index % 2 ? 1 : -1) * (8.9 + ((index * 0.73) % 2.5)),
        0.09,
        -5 + ((index * 1.37) % 9.6),
      ]),
      detail,
    );
  }
  planks(part, [0, 0.13, -4.35], [6, 0.9], PAINT.pine, detail, 0.05);
  return part;
}

export default {
  build: (detail) => ({ static: base(detail), swing: arms(detail), cradle: boat(detail) }),
  shading: 0.6,
  isApart: true,
} satisfies ModelSource;
