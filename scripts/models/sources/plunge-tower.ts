import { ConeGeometry, CylinderGeometry } from 'three';
import { soft } from '../kit/buildings.ts';
import { PAINT, bar, lathe, railings, ring, rounded } from '../kit/fairground.ts';
import {
  LYING,
  TURN,
  around,
  booth,
  bulbLine,
  bulbRing,
  bush,
  chair,
  hoopAt,
  panelledDrum,
  plot,
  put,
  ringBoards,
  round,
  seatRing,
  shadedApart,
  stairs,
  star,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/** The top of the rails, and of the platform. The Ride's definition gives the same heights. */
const RAILS = 28;
const PLATFORM = 0.5;
const HALF = 0.78;
const NAVY = '#1b2b4d';
const MIDNIGHT = '#101a33';

/** The steel tower: four corner posts, crossed braces, and a dark lift shaft up the middle. */
function shaft(part: Part, detail: Detail): void {
  part.box(
    'metal',
    [0.66, RAILS + 0.5, 0.66],
    { at: [0, RAILS / 2 + 0.3, 0], colour: MIDNIGHT },
    pick(detail, 2, 6, 30),
  );
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const;
  corners.forEach(([x, z], index) => {
    part.add('gloss', rounded([0.17, RAILS + 0.2, 0.17], 0.04, detail === 0 ? 1 : detail), {
      at: [x * HALF, RAILS / 2 + 0.3, z * HALF],
      colour: PAINT.cream,
    });
    bulbLine(
      part,
      [x * (HALF + 0.09), 1.2, z * (HALF + 0.09)],
      [x * (HALF + 0.09), RAILS, z * (HALF + 0.09)],
      46,
      0.05,
      detail,
    );
    const [nx, nz] = corners[(index + 1) % 4] as readonly [number, number];
    const bays = pick(detail, 14, 14, 7);
    const step = (RAILS - 0.8) / bays;
    for (let bay = 0; bay < bays; bay++) {
      const [low, high] = [0.8 + bay * step, 0.8 + (bay + 1) * step];
      const from = (y: number): Point => [x * HALF, y, z * HALF];
      const to = (y: number): Point => [nx * HALF, y, nz * HALF];
      const thin = detail === 0 ? 1 : 2;
      bar(part, 'gloss', from(low), to(high), 0.035, PAINT.gold, thin);
      if (detail < 2) bar(part, 'gloss', to(low), from(high), 0.035, PAINT.gold, thin);
      bar(part, 'gloss', from(high), to(high), 0.05, PAINT.cream, thin);
    }
  });
  // Two smooth steel rails on every side, which the carriage's wheels run on.
  for (const side of [-1, 1]) {
    for (const x of [-0.3, 0.3]) {
      bar(part, 'metal', [x, 0.5, side * 0.93], [x, RAILS, side * 0.93], 0.045, PAINT.steel, 1);
      bar(part, 'metal', [side * 0.93, 0.5, x], [side * 0.93, RAILS, x], 0.045, PAINT.steel, 1);
    }
  }
}

/** The crown: stepped rings of fins that open out like a skyscraper's, under a star. */
function crown(part: Part, detail: Detail): void {
  part.add(
    'gloss',
    lathe(
      [
        [0.9, RAILS + 0.1],
        [1.5, RAILS + 0.45],
        [2.25, RAILS + 0.6],
        [2.35, RAILS + 0.8],
        [2.35, RAILS + 1.25],
        [2.2, RAILS + 1.4],
        [1.75, RAILS + 1.45],
        [1.7, RAILS + 2.35],
        [1.6, RAILS + 2.5],
        [1.2, RAILS + 2.55],
        [1.15, RAILS + 3.5],
        [1.05, RAILS + 3.65],
        [0.7, RAILS + 3.7],
        [0.45, RAILS + 4.9],
        [0.12, RAILS + 6.4],
        [0, RAILS + 6.5],
      ],
      pick(detail, 48, 24, 12),
    ),
    { colour: (_, y) => (y > RAILS + 3.68 ? PAINT.gold : NAVY) },
  );
  for (const [radius, y] of [
    [2.36, 0.8],
    [2.36, 1.25],
    [1.71, 2.36],
    [1.16, 3.5],
  ] as const) {
    hoopAt(part, 'gold', radius, 0.055, RAILS + y, PAINT.gold, detail);
  }
  bulbRing(part, 2.4, RAILS + 1.02, 44, 0.07, detail);
  bulbRing(part, 1.76, RAILS + 1.95, 30, 0.06, detail);
  bulbRing(part, 1.22, RAILS + 3.05, 22, 0.05, detail);
  around(pick(detail, 12, 12, 6), (angle) => {
    for (const [radius, y, high, deep] of [
      [2.0, 2.0, 1.3, 0.5],
      [1.45, 3.1, 1.3, 0.42],
      [0.92, 4.35, 1.5, 0.4],
    ] as const) {
      part.add('gold', soft([0.09, high, deep], 0.02, detail), {
        at: round(angle, radius, RAILS + y),
        turn: [0, angle, 0],
        colour: PAINT.gold,
      });
    }
  });
  // The star turns its face to the gate.
  for (const face of [0, Math.PI]) {
    part.add('bulb', star(5, 0.72, 0.3, 0.16), {
      at: [0, RAILS + 6.95, face ? -0.02 : 0.02],
      turn: [0, face, 0],
      colour: PAINT.bulb,
    });
  }
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    {
      width: 4,
      depth: 4,
      doors: [-1.5, 1.5],
      paving: '#a9a294',
      edge: '#d8cfba',
      paths: 1.6,
    },
    detail,
  );
  // A sunburst of dark and light stone round the platform.
  around(detail === 2 ? 0 : 16, (angle, index) => {
    part.add('matte', new CylinderGeometry(5.1, 5.1, 0.02, 4, 1, false, angle, TURN / 16), {
      at: [0, 0.085, 0],
      colour: index % 2 ? '#c6b78f' : '#4c5872',
    });
  });
  panelledDrum(
    part,
    {
      radius: 3.45,
      bottom: 0.08,
      top: PLATFORM,
      panels: 24,
      colours: [NAVY, PAINT.cream],
      badge: (index) => ({
        material: index % 2 ? 'gold' : 'gloss',
        shape: star(4, 0.11, 0.04, 0.03),
        colour: index % 2 ? PAINT.gold : PAINT.red,
      }),
    },
    detail,
  );
  ringBoards(part, { inner: 0.5, outer: 3.45, top: PLATFORM + 0.03, colour: PAINT.pine }, detail);
  bulbRing(part, 3.5, PLATFORM + 0.03, 60, 0.035, detail);
  for (const x of [-1.5, 1.5]) {
    stairs(part, { x, front: 4.5, back: 3.1, top: PLATFORM }, PAINT.oak, detail);
  }
  // Railings round the back of the platform, where nobody gets on.
  const rail = Array.from({ length: 13 }, (_, index): Point =>
    round(1.0 + ((TURN - 2.0) * index) / 12, 3.36, PLATFORM),
  );
  railings(part, [rail], detail === 0 ? 1 : detail);
  shaft(part, detail);
  crown(part, detail);
  // A shoe round the foot of each corner, narrow enough for the carriage to come down past it.
  around(4, (index) => {
    const angle = index + TURN / 8;
    part.add('gloss', rounded([0.36, 0.7, 0.24], 0.05, detail), {
      at: round(angle, 1.09, PLATFORM + 0.32),
      turn: [0, angle, 0],
      colour: NAVY,
    });
  });
  put(
    part,
    booth({ wall: NAVY, roof: PAINT.gold, trim: PAINT.cream }, detail),
    [-4.4, 0.02, 3.6],
    0.5,
  );
  for (const [x, z, size] of [
    [4.6, 3.9, 0.95],
    [4.7, -4.4, 1.2],
    [-4.7, -4.4, 1.2],
    [3.8, 4.7, 0.7],
  ] as const) {
    bush(part, [x, 0.05, z], size, '#3c7a45', detail, PAINT.yellow);
  }
  // Two searchlights that point up at the crown.
  for (const x of [-4.6, 4.6]) {
    part.add('metal', new CylinderGeometry(0.34, 0.22, 0.55, pick(detail, 20, 12, 6)), {
      at: [x, 0.75, 0.2],
      turn: [0, 0, x > 0 ? 0.35 : -0.35],
      colour: PAINT.iron,
    });
    part.add('bulb', new CylinderGeometry(0.29, 0.29, 0.04, pick(detail, 20, 12, 6)), {
      at: [x - Math.sign(x) * 0.095, 1.02, 0.2],
      turn: [0, 0, x > 0 ? 0.35 : -0.35],
      colour: PAINT.bulb,
    });
    bar(part, 'metal', [x, 0.08, 0.2], [x, 0.6, 0.2], 0.07, PAINT.iron, detail);
  }
  return part;
}

function carriage(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    lathe(
      [
        [1.36, -0.3],
        [1.66, -0.42],
        [2.05, -0.36],
        [2.12, -0.2],
        [1.8, -0.12],
        [1.62, 0.1],
        [1.6, 1.15],
        [1.78, 1.36],
        [1.84, 1.55],
        [1.7, 1.66],
        [1.36, 1.6],
        [1.36, -0.3],
      ],
      pick(detail, 48, 24, 12),
    ),
    { colour: (_, y) => (y > 1.34 ? PAINT.red : NAVY) },
  );
  for (const [radius, y] of [
    [2.12, -0.22],
    [1.85, 1.54],
    [1.62, 1.17],
  ] as const) {
    hoopAt(part, 'gold', radius, 0.04, y, PAINT.gold, detail);
  }
  bulbRing(part, 1.9, 1.47, 32, 0.05, detail);
  bulbRing(part, 1.98, -0.4, 32, 0.045, detail);
  around(pick(detail, 8, 8, 4), (angle) => {
    // Fins that match the crown, and the wheels that grip the tower.
    part.add('gold', soft([0.06, 0.34, 0.3], 0.02, detail), {
      at: round(angle, 1.62, 1.66),
      turn: [0, angle, 0],
      colour: PAINT.gold,
    });
  });
  seatRing(part, 16, 2, 0, (index) =>
    chair(
      {
        shell: index % 2 ? PAINT.red : PAINT.cream,
        pad: index % 2 ? '#8e1b1d' : NAVY,
        trim: PAINT.gold,
        bar: 'harness',
        high: 1.02,
      },
      detail,
    ),
  );
  if (detail === 0) {
    part.add('metal', ring(1.35, 0.03, detail), {
      at: [0, 0.6, 0],
      turn: LYING,
      colour: PAINT.steel,
    });
    around(16, (angle) =>
      part.add('gold', new ConeGeometry(0.05, 0.16, 6), {
        at: round(angle + TURN / 32, 2.02, -0.44),
        turn: [Math.PI, 0, 0],
        colour: PAINT.gold,
      }),
    );
  }
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  carriage: carriage(detail),
})) satisfies ModelSource;
