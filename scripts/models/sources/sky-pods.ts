import { CylinderGeometry, TorusGeometry } from 'three';
import { bar, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import { tufts } from '../kit/grounds.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { along, around, blob, cycle, drum, onWheel, polar, surroundings } from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { TURN, bench, boardingDeck, glint, nameBoard, turned } from '../kit/wheels.ts';

/** These follow the Ride's definition. */
const RADIUS = 13;
const AXLE = 16;
const PODS = 14;
const RIM = { half: 1.6, inner: 12.15, outer: 13.38, thick: 0.17 };
const ROLLER = { radius: 0.446, angles: [-92, -56, 56, 92] };
const SEAT = { x: 0.8, y: -1.75 };
const FLOOR = 0.42;

const SKY = {
  white: '#f0f4f7',
  pale: '#cfd9e2',
  navy: '#1a2740',
  steel: '#8592a3',
  cyan: '#4fe0ff',
  dark: '#2c3a52',
} as const;
const ACCENTS = ['#ff6b57', '#35c3a5', '#f5b52e', '#8a6cf0'] as const;

/** The hull is part of an egg, open at the front and back. */
const EGG = { a: 1.33, b: 1.2, c: 1.04, y: -1.3, open: 0.92 };
/** Swells it towards a rounded box, so that two people fit side by side. */
const swell = (lean: number): number => Math.sin(lean) ** 0.4;
const bend = (value: number): number => Math.sign(value) * Math.abs(value) ** (2 / 3);

function pod(accent: string, detail: Detail): Part {
  const part = new Part();
  const { a, b, c, y, open } = EGG;
  const [across, through] = [pick(detail, 48, 26, 12), pick(detail, 12, 7, 3)];
  const at =
    (grow: number) =>
    (u: number, v: number): Point => {
      const lean = open + (Math.PI - open * 2) * v;
      const angle = u * TURN;
      return [
        bend(Math.sin(angle)) * swell(lean) * a * grow,
        y + bend(Math.cos(angle)) * swell(lean) * b * grow,
        Math.cos(lean) * c * (grow === 1 ? 1 : 0.985),
      ];
    };
  // White shell, with a stripe of colour that runs right round its waist.
  part.add('gloss', sheet(across, through, at(1), true), { colour: SKY.white });
  part.add('matte', sheet(across, pick(detail, 6, 4, 2), at(0.955)), { colour: '#dfe6ee' });
  if (detail < 2)
    for (const z of [-0.2, 0.2]) {
      const round = (1 - (z / c) ** 2) ** 0.2 + 0.004;
      const line = Array.from({ length: pick(detail, 28, 16, 0) }, (_, index): Point => {
        const angle = (index / pick(detail, 28, 16, 1)) * TURN;
        return [bend(Math.sin(angle)) * a * round, y + bend(Math.cos(angle)) * b * round, z];
      });
      part.add('gloss', tube(line, 0.035, 2, true), { colour: accent });
    }
  for (const side of [-1, 1]) {
    // A glowing ring frames each window, and a bowed panel fills the bottom of it.
    const round = swell(open);
    const line = Array.from({ length: pick(detail, 26, 16, 10) }, (_, index): Point => {
      const angle = (index / pick(detail, 26, 16, 10)) * TURN;
      return [
        bend(Math.sin(angle)) * round * a,
        y + bend(Math.cos(angle)) * round * b,
        side * Math.cos(open) * c,
      ];
    });
    part.add('gloss', tube(line, 0.075, detail === 0 ? 1 : 2, true), { colour: SKY.navy });
    if (detail < 2)
      part.add(
        'glow',
        tube(
          line.map(([px, py, pz]): Point => [px, py, pz + side * 0.06]),
          0.028,
          2,
          true,
        ),
        { colour: SKY.cyan },
      );
    const [low, high] = [-round * b, -0.24];
    const panel =
      (inwards: number) =>
      (u: number, v: number): Point => {
        const dy = low + (high - low) * v;
        const half = a * Math.cbrt(Math.max(0, round ** 3 - Math.abs(dy / b) ** 3));
        const x = (u - 0.5) * 2 * half;
        const reach = Math.cbrt(Math.abs(x / a) ** 3 + Math.abs(dy / b) ** 3);
        const depth = c * Math.sqrt(Math.max(0, 1 - reach ** 5));
        return [x, y + dy, side * (depth - inwards)];
      };
    const grid = [pick(detail, 14, 8, 4), pick(detail, 6, 4, 2)] as const;
    part.add('gloss', sheet(...grid, panel(0), side < 0), { colour: accent });
    part.add('matte', sheet(...grid, panel(0.04), side > 0), { colour: '#dfe6ee' });
    if (detail < 2) {
      const rail = Array.from({ length: 9 }, (_, index): Point => {
        const [x, ry, z] = panel(0.02)(index / 8, 1);
        return [x, ry, z];
      });
      part.add('metal', tube(rail, 0.032, 1), { colour: SKY.steel });
      // A number of dots tells one pod from another.
      const count = ACCENTS.indexOf(accent as (typeof ACCENTS)[number]) + 1;
      for (let dot = 0; dot < count; dot++) {
        const [x, dy, z] = panel(-0.005)(0.5 + (dot - (count - 1) / 2) * 0.09, 0.62);
        part.add('gloss', new CylinderGeometry(0.055, 0.055, 0.03, 14), {
          at: [x, dy, z],
          turn: [Math.PI / 2, 0, 0],
          colour: SKY.white,
        });
      }
    }
    // Arms from the crown out to the ring.
    bar(
      part,
      'metal',
      [0, 0, side * 0.25],
      [0, 0, side * (RIM.half - RIM.thick)],
      0.075,
      SKY.steel,
      detail,
    );
    if (detail < 2) drum(part, 'gloss', [0, 0, side * 1.3], 0.17, 0.14, SKY.navy, 1);
    bench(
      part,
      {
        at: [side * SEAT.x, SEAT.y, 0],
        turn: (side * Math.PI) / 2,
        wide: 1.26,
        cushion: accent,
        frame: SKY.dark,
        back: 0.42,
        floor: 0.3,
      },
      detail,
    );
  }
  part.add('gloss', rounded([0.62, 0.3, 0.7], 0.12, detail), {
    at: [0, -0.05, 0],
    colour: SKY.navy,
  });
  part.add('gloss', rounded([1.75, 0.06, 1.2], 0.02, detail), {
    at: [0, -2.18, 0],
    colour: SKY.dark,
  });
  if (detail < 2)
    part.add('glow', rounded([1.1, 0.04, 0.3], 0.015, 1), {
      at: [0, -0.235, 0],
      colour: '#dff8ff',
    });
  return part;
}

/** A flat ring, square in section, that stands upright with its middle at `z`. */
function flatRing(
  part: Part,
  material: 'gloss' | 'glow' | 'metal',
  z: number,
  [inner, outer]: readonly [number, number],
  thick: number,
  colour: string,
  detail: Detail,
): void {
  const soft = Math.min(thick, (outer - inner) / 2) * 0.35;
  part.add(
    material,
    lathe(
      [
        [inner, -thick + soft],
        [inner, thick - soft],
        [inner + soft, thick],
        [outer - soft, thick],
        [outer, thick - soft],
        [outer, -thick + soft],
        [outer - soft, -thick],
        [inner + soft, -thick],
        [inner, -thick + soft],
      ].reverse() as [number, number][],
      pick(detail, 112, 56, 28),
    ),
    { at: [0, 0, z], turn: [Math.PI / 2, 0, 0], colour },
  );
}

function ring(detail: Detail): Part {
  const part = new Part();
  const step = TURN / PODS;
  for (const side of [-1, 1]) {
    const z = side * RIM.half;
    flatRing(part, 'gloss', z, [RIM.inner, RIM.outer], RIM.thick, SKY.white, detail);
    if (detail < 2)
      flatRing(
        part,
        'metal',
        z,
        [RIM.outer - 0.06, RIM.outer + 0.012],
        RIM.thick * 0.6,
        SKY.steel,
        detail,
      );
    flatRing(
      part,
      'glow',
      z + side * 0.1,
      [RIM.inner + 0.18, RIM.inner + 0.28],
      0.09,
      SKY.cyan,
      detail,
    );
    if (detail === 2) continue;
    // Panels let into the faces, with a running light in each.
    around(PODS * 3, (angle, index) => {
      const turn: Point = [0, 0, angle];
      if (index % 3 === 0) {
        drum(part, 'gloss', onWheel(angle, RADIUS, z + side * 0.13), 0.33, 0.14, SKY.navy, detail);
        part.add('glow', new TorusGeometry(0.25, 0.035, 5, pick(detail, 20, 12, 8)), {
          at: onWheel(angle, RADIUS, z + side * 0.2),
          colour: SKY.cyan,
        });
        part.add('gloss', blob(1), {
          at: onWheel(angle, RADIUS, z + side * 0.19),
          size: [0.14, 0.14, 0.07],
          colour: cycle(ACCENTS, index / 3),
        });
        return;
      }
      part.add('gloss', rounded([0.95, 0.3, 0.06], 0.02, 1), {
        at: onWheel(angle, 12.9, z + side * 0.155),
        turn,
        colour: SKY.pale,
      });
      glint(
        part,
        onWheel(angle + (index % 3 === 1 ? -0.032 : 0.032), 12.9, z + side * 0.2),
        0.07,
        detail,
      );
    });
    around(PODS * 6, (angle) =>
      glint(
        part,
        onWheel(angle + step / 4, RIM.inner + 0.05, z - side * 0.17),
        0.06,
        detail,
        SKY.cyan,
      ),
    );
  }
  // Struts join the two rims between one pod and the next.
  around(
    PODS,
    (angle) => {
      bar(
        part,
        'gloss',
        onWheel(angle, 12.95, -RIM.half),
        onWheel(angle, 12.95, RIM.half),
        0.13,
        SKY.white,
        detail,
      );
      if (detail < 2) drum(part, 'glow', onWheel(angle, 12.95, 0), 0.142, 0.9, SKY.cyan, 1);
    },
    0.5,
  );
  return part;
}

/** A drive roller, with a tyre that grips the edge of the ring. */
function roller(detail: Detail): Part {
  const part = new Part();
  const { radius } = ROLLER;
  part.add(
    'matte',
    lathe(
      [
        [radius * 0.7, -0.13],
        [radius - 0.03, -0.13],
        [radius, -0.09],
        [radius, 0.09],
        [radius - 0.03, 0.13],
        [radius * 0.7, 0.13],
      ],
      pick(detail, 28, 16, 8),
    ),
    {
      turn: [Math.PI / 2, 0, 0],
      colour: '#2b2f38',
    },
  );
  drum(part, 'gloss', [0, 0, 0], radius * 0.72, 0.22, SKY.white, detail);
  if (detail === 2) return part;
  for (const side of [-1, 1])
    around(5, (angle) => {
      const [x, y] = onWheel(angle, radius * 0.42, 0);
      drum(part, 'glow', [x, y, side * 0.105], 0.065, 0.03, SKY.cyan, 1);
    });
  return part;
}

/** Two white arms hold the ring at each side, growing up out of the ground like a pair of horns. */
function cradle(part: Part, detail: Detail): void {
  const reach = RIM.outer + ROLLER.radius;
  for (const side of [-1, 1])
    for (const face of [-1, 1]) {
      const z = face * 2.3;
      const arc = (degrees: number, radius = reach + 0.1): Point => {
        const [x, y] = onWheel((degrees * Math.PI) / 180, radius, 0);
        return [side * x, AXLE + y, z];
      };
      const path: Point[] = [
        [side * 6.6, 0, face * 3.9],
        [side * 8.0, 2.2, face * 3.05],
        arc(48),
        arc(62),
        arc(77),
        arc(92),
        arc(107),
        arc(122),
      ];
      const thick = (share: number) => 0.62 * (1 - share) ** 0.55 + 0.07;
      part.add(
        'gloss',
        sweep({
          path,
          rows: pick(detail, 56, 26, 11),
          sides: pick(detail, 20, 12, 6),
          radius: thick,
        }),
        { colour: SKY.white },
      );
      part.add('matte', rounded([2.4, 0.5, 2.2], 0.15, detail), {
        at: [side * 6.6, 0.2, face * 3.85],
        colour: SKY.pale,
      });
      if (detail < 2) {
        part.add('metal', new CylinderGeometry(0.86, 0.95, 0.2, 26), {
          at: [side * 6.65, 0.52, face * 3.8],
          colour: SKY.navy,
        });
        // A line of light runs up the outside of it.
        const glow = [52, 66, 80, 94, 108, 119].map((degrees, index): Point => {
          const [x, y] = arc(degrees);
          return [x, y, z + face * (thick(0.28 + index * 0.13) - 0.005)];
        });
        part.add('glow', tube(glow, 0.05, 1), { colour: SKY.cyan });
      }
      part.add('gloss', blob(detail, 14), { at: arc(122.5), size: 0.17, colour: ACCENTS[0] });
      for (const degrees of ROLLER.angles.filter((each) => each > 0)) {
        const [x, y] = arc(degrees, reach);
        bar(part, 'metal', [x, y, face * 1.45], [x, y, z], 0.12, SKY.steel, detail);
        if (detail === 2) continue;
        // The motor sits on the outside of the arm.
        drum(part, 'gloss', [x, y, z + face * 0.45], 0.36, 0.5, SKY.navy, detail);
        drum(part, 'metal', [x, y, z + face * 0.72], 0.26, 0.1, SKY.steel, detail);
      }
    }
  // Ties hold each pair of horns together, outside the ring.
  for (const side of [-1, 1])
    for (const degrees of [74, 110]) {
      const [x, y] = onWheel((degrees * Math.PI) / 180, reach + 0.95, 0);
      const [ix, iy] = onWheel((degrees * Math.PI) / 180, reach + 0.15, 0);
      if (Math.abs(x) > 14.4) continue;
      const line = [
        [side * ix, AXLE + iy, -2.3],
        [side * x, AXLE + y, -1.2],
        [side * x, AXLE + y, 1.2],
        [side * ix, AXLE + iy, 2.3],
      ] as const;
      part.add('gloss', tube(line, 0.13, detail), { colour: SKY.white });
    }
}

/** A leaf-shaped shade on one bent stalk. */
function shade(part: Part, x: number, z: number, side: number, detail: Detail): void {
  const at =
    (lift: number) =>
    (u: number, v: number): Point => {
      const span = Math.sin(Math.PI * (0.06 + v * 0.88)) ** 0.7;
      return [
        x + side * (v - 0.35) * 3.6,
        2.75 + v * 0.75 + (1 - (u * 2 - 1) ** 2) * 0.28 * span + lift,
        z + (u - 0.5) * 1.75 * span,
      ];
    };
  const grid = [pick(detail, 10, 6, 2), pick(detail, 16, 9, 4)] as const;
  part.add('gloss', sheet(...grid, at(0), side < 0), { colour: SKY.white });
  part.add('gloss', sheet(...grid, at(-0.06), side > 0), { colour: SKY.navy });
  bar(part, 'metal', [x, FLOOR, z], [x + side * 0.12, 3.2, z], 0.075, SKY.steel, detail);
  if (detail === 2) return;
  const line = [0.08, 0.25, 0.5, 0.75, 0.94].map((v) => at(-0.09)(0.5, v));
  part.add('glow', tube(line, 0.035, 1), { colour: SKY.cyan });
}

function base(detail: Detail): Part {
  const part = new Part();
  cradle(part, detail);
  boardingDeck(
    part,
    {
      half: 6.9,
      front: 3.7,
      back: -2.7,
      top: FLOOR,
      mouth: 2.6,
      guard: 1.85,
      ways: [-4.5, 4.5],
      edge: SKY.white,
      boards: '#aab5c2',
      mat: SKY.navy,
    },
    detail,
  );
  if (detail < 2) {
    // Rings of light on the landing pad.
    for (const [size, wide] of [
      [1.25, 0.07],
      [0.8, 0.05],
    ] as const)
      part.add('glow', new TorusGeometry(size, wide, 4, 44), {
        at: [0, FLOOR + 0.035, 0],
        turn: [Math.PI / 2, 0, 0],
        size: [1.4, 1, 0.3],
        colour: SKY.cyan,
      });
    part.add('glow', rounded([13.9, 0.06, 0.05], 0.01, 2), {
      at: [0, 0.2, 3.76],
      colour: SKY.cyan,
    });
  }
  for (const side of [-1, 1]) shade(part, side * 5.2, 2.75, side, detail);
  surroundings(
    part,
    { halfWidth: 14.7, halfDepth: 5.7, entrance: -4.5, exit: 4.5, until: 4.45 },
    detail,
  );
  nameBoard(
    part,
    'SKY PODS',
    {
      at: [0, 1.75, 5.7],
      wide: 4.6,
      high: 0.95,
      board: SKY.navy,
      ink: SKY.cyan,
      edge: SKY.pale,
      letters: 'glow',
    },
    detail,
  );
  // A small ring and pod stand on top of the sign.
  part.add('gloss', new TorusGeometry(0.62, 0.075, 8, pick(detail, 36, 20, 10)), {
    at: [0, 2.95, 5.7],
    colour: SKY.white,
  });
  if (detail < 2) {
    part.add('glow', new TorusGeometry(0.62, 0.03, 5, 36), {
      at: [0, 2.95, 5.78],
      colour: SKY.cyan,
    });
    around(4, (angle, index) => {
      const [x, y] = onWheel(angle + 0.5, 0.62, 0);
      part.add('gloss', blob(1), {
        at: [x, 2.95 + y, 5.72],
        size: [0.17, 0.15, 0.17],
        colour: cycle(ACCENTS, index),
      });
    });
  }

  for (const side of [-1, 1]) {
    // Round white planters, each with a tree clipped into a ball.
    for (const [x, z, size] of [
      [11.6, 3.2, 1.15],
      [13.1, 0.4, 0.85],
      [11.4, -3.4, 1],
    ] as const) {
      const at: Point = [side * x, 0, z];
      turned(
        part,
        'gloss',
        [
          [0, 0.02],
          [0.72 * size, 0.02],
          [0.98 * size, 0.35],
          [1.0 * size, 0.62],
          [0.9 * size, 0.62],
          [0.88 * size, 0.5],
          [0, 0.5],
        ],
        SKY.white,
        detail,
        at,
        32,
      );
      if (detail < 2)
        part.add('glow', new TorusGeometry(0.76 * size, 0.035, 5, 32), {
          at: [at[0], 0.08, z],
          turn: [Math.PI / 2, 0, 0],
          colour: SKY.cyan,
        });
      bar(part, 'wood', [at[0], 0.4, z], [at[0], 1.6 * size, z], 0.07, '#7a5a42', detail);
      const middle: Point = [at[0], 0.6 + 1.55 * size, z];
      part.add('leaf', blob(detail, 14), { at: middle, size: 0.78 * size, colour: '#3f8a58' });
      const leaves = pick(detail, 48, 20, 0);
      for (let index = 0; index < leaves; index++) {
        const lift = 1 - ((index + 0.5) / leaves) * 2;
        const out = Math.sqrt(1 - lift * lift);
        const [dx, , dz] = polar(index * 2.4, out * 0.74 * size, 0);
        part.add('leaf', blob(2), {
          at: [middle[0] + dx, middle[1] + lift * 0.74 * size, middle[2] + dz],
          size: (0.16 + random() * 0.07) * size,
          colour: cycle(['#4a9c63', '#57ad6e', '#3b8355', '#6bbd7c'], index),
        });
      }
    }
    // Slim posts of light mark the way round.
    for (const [x, z] of [
      [9.3, 4.6],
      [12.6, 4.7],
      [9.6, -4.7],
      [13.6, -2.2],
    ] as const) {
      const at: Point = [side * x, 0, z];
      bar(part, 'gloss', at, [at[0], 1.25, z], 0.09, SKY.white, detail);
      part.add('glow', new CylinderGeometry(0.095, 0.095, 0.32, pick(detail, 14, 8, 5)), {
        at: [at[0], 1.4, z],
        colour: cycle(ACCENTS, Math.round(x + z + 20)),
      });
      if (detail < 2)
        part.add('gloss', blob(1), {
          at: [at[0], 1.56, z],
          size: [0.1, 0.06, 0.1],
          colour: SKY.white,
        });
    }
  }
  tufts(
    part,
    Array.from({ length: 30 }, (_, index) => {
      const share = (index % 15) / 14;
      return [
        (index < 15 ? -1 : 1) * (8.6 + share * 5.2),
        1.8 + Math.sin(share * 7) * 0.7,
      ] as const;
    }),
    0,
    detail,
    ['#ffffff', '#9fdcff', '#c8b6ff'],
  );
  // The control room is a pod that never leaves the ground.
  const hut = pod(ACCENTS[1], detail);
  part.join(hut, { at: [-9.6, 2.75, -2.6], turn: [0, 0.6, 0] });
  turned(
    part,
    'gloss',
    [
      [1.1, 0],
      [0.8, 0.25],
      [0.7, 0.4],
    ],
    SKY.navy,
    detail,
    [-9.6, 0, -2.6],
    28,
  );
  const mast = along([-9.6, 2.7, -2.6], [-9.6, 4.6, -2.6], 1);
  bar(part, 'metal', [-9.6, 2.7, -2.6], mast, 0.04, SKY.steel, detail);
  glint(part, mast, 0.1, detail, ACCENTS[0]);
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    wheel: ring(detail),
    ...Object.fromEntries(ACCENTS.map((accent, index) => [`cabin-${index}`, pod(accent, detail)])),
    ...Object.fromEntries(
      Array.from({ length: 8 }, (_, index) => [`gear-${index}`, roller(detail)]),
    ),
  }),
  shading: 0.45,
  isApart: true,
} satisfies ModelSource;
