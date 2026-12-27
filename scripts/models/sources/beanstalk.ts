import { ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { soft } from '../kit/buildings.ts';
import { PAINT, barrel, flag, lathe, railings, rounded, tube } from '../kit/fairground.ts';
import {
  TURN,
  around,
  bulbRing,
  bush,
  hoopAt,
  leafBlade,
  plot,
  ringBoards,
  round,
  seatRing,
  shadedApart,
  stairs,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump, sweep } from '../kit/plants.ts';

/** The stalk stays inside a radius of 1.35 up to here, so that the carriage can pass. */
const TOP = 19;
const PLATFORM = 0.5;
const STEM = '#5d9a3b';
const VEIN = '#a5d06b';

/** Three stems wound round each other. */
function stalk(part: Part, detail: Detail): void {
  const winds = 3.4;
  for (let stem = 0; stem < 3; stem++) {
    const path = Array.from(
      { length: pick(detail, 40, 24, 12) },
      (_, index, all = pick(detail, 39, 23, 11)) => {
        const share = index / all;
        const angle = (stem / 3) * TURN + share * winds * TURN;
        return round(angle, 0.62 - share * 0.16, 0.1 + share * (TOP + 1.2));
      },
    );
    part.add(
      'leaf',
      sweep({
        path,
        rows: pick(detail, 150, 60, 22),
        sides: pick(detail, 14, 8, 5),
        radius: (along, side) => (0.5 - along * 0.16) * (1 + (side % 2) * 0.05),
        twist: 5,
      }),
      { colour: [STEM, '#6dab45', '#4f8a35'][stem] as string },
    );
  }
  if (detail === 2) return;
  // Buds and curled shoots, small enough to stay out of the carriage's way.
  for (let index = 0; index < 26; index++) {
    const share = (index + 0.5) / 26;
    const angle = index * 2.4;
    part.add('leaf', new SphereGeometry(0.13, 9, 7), {
      at: round(angle, 1.08, 1.6 + share * (TOP - 2.4)),
      size: [1, 1.5, 1],
      colour: '#94c95a',
    });
  }
}

function cloud(part: Part, at: Point, size: number, detail: Detail): void {
  const puffs = [
    [0, 0, 0, 1.5],
    [1.5, 0.05, 0.3, 1.15],
    [-1.5, 0, 0.2, 1.2],
    [0.7, 0.05, 1.3, 1.15],
    [-0.8, -0.05, 1.25, 1.1],
    [0.8, 0, -1.3, 1.15],
    [-0.7, 0.05, -1.25, 1.15],
    [2.4, -0.1, -0.5, 0.8],
    [-2.4, -0.1, -0.4, 0.85],
    [1.8, -0.1, 1.4, 0.8],
    [-1.9, -0.05, 1.4, 0.75],
  ] as const;
  for (const [x, y, z, radius] of puffs) {
    if (detail === 2 && radius < 1.1) continue;
    part.add(
      'matte',
      clump([radius, radius * 0.62, radius], pick(detail, 18, 12, 7), pick(detail, 12, 8, 5), 0.07),
      {
        at: [at[0] + x * size, at[1] + y * size, at[2] + z * size],
        size,
        colour: (_, py, __, normal) =>
          normal.y < -0.2 ? '#cfdcec' : py > at[1] + 0.2 ? '#ffffff' : '#eef3fa',
      },
    );
  }
}

function castle(part: Part, detail: Detail): void {
  const ground = TOP + 1.45;
  const stone = '#d9cdb6';
  const turret = (x: number, z: number, radius: number, high: number, roof: string) => {
    const sides = pick(detail, 24, 12, 7);
    part.add('matte', new CylinderGeometry(radius, radius * 1.08, high, sides), {
      at: [x, ground + high / 2, z],
      colour: stone,
      vary: 0.05,
    });
    part.add('matte', new CylinderGeometry(radius * 1.25, radius * 1.02, 0.24, sides), {
      at: [x, ground + high, z],
      colour: '#c4b699',
    });
    part.add('gloss', new ConeGeometry(radius * 1.42, radius * 2.7, sides), {
      at: [x, ground + high + 0.12 + radius * 1.35, z],
      colour: roof,
    });
    if (detail === 2) return;
    part.add('gold', new SphereGeometry(0.09, 9, 7), {
      at: [x, ground + high + 0.16 + radius * 2.7, z],
      colour: PAINT.gold,
    });
    around(detail === 0 ? 10 : 6, (angle) => {
      const [dx, , dz] = round(angle, radius * 1.22, 0);
      part.add('matte', soft([0.17, 0.2, 0.12], 0.02, detail), {
        at: [x + dx, ground + high + 0.18, z + dz],
        turn: [0, angle, 0],
        colour: stone,
      });
    });
    for (let floor = 0; floor < Math.floor(high / 0.85); floor++) {
      around(4, (angle) => {
        const [dx, , dz] = round(angle + floor * 0.8, radius * 1.035, 0);
        part.add('bulb', soft([0.16, 0.3, 0.08], 0.03, detail), {
          at: [x + dx, ground + 0.55 + floor * 0.85, z + dz],
          turn: [0, angle + floor * 0.8, 0],
          colour: '#ffcf7a',
        });
      });
    }
  };
  turret(0, -0.3, 0.72, 2.0, PAINT.blue);
  turret(-1.15, 0.45, 0.42, 1.25, PAINT.red);
  turret(1.15, 0.45, 0.42, 1.25, PAINT.red);
  turret(-0.85, -1.15, 0.38, 1.0, '#8a4fa0');
  turret(0.85, -1.15, 0.38, 1.0, '#8a4fa0');
  part.add('matte', rounded([2.2, 0.9, 0.3], 0.03, detail), {
    at: [0, ground + 0.4, 0.55],
    colour: stone,
  });
  if (detail === 2) return;
  part.add('wood', new CylinderGeometry(0.3, 0.3, 0.08, 20, 1, false, -Math.PI / 2, Math.PI), {
    at: [0, ground + 0.42, 0.72],
    turn: [Math.PI / 2, 0, Math.PI],
    colour: PAINT.darkOak,
  });
  part.box('wood', [0.6, 0.45, 0.08], { at: [0, ground + 0.2, 0.72], colour: PAINT.darkOak });
  for (let index = 0; index < 6; index++) {
    part.add('matte', soft([0.2, 0.2, 0.3], 0.02, detail), {
      at: [-0.95 + index * 0.38, ground + 0.94, 0.55],
      colour: stone,
    });
  }
}

/** A pea pod, split open to show the peas. */
function pod(part: Part, at: Point, size: number, spin: number, detail: Detail): void {
  const own = new Part();
  own.add('leaf', new SphereGeometry(1, pick(detail, 18, 10, 6), pick(detail, 10, 6, 4)), {
    size: [0.24, 0.2, 1],
    colour: '#79b84a',
  });
  for (let pea = 0; pea < 5; pea++) {
    own.add('gloss', new SphereGeometry(0.17, pick(detail, 12, 8, 5), pick(detail, 9, 6, 4)), {
      at: [0, 0.12, (pea - 2) * 0.33],
      size: 1 - Math.abs(pea - 2) * 0.14,
      colour: '#b6dd6a',
    });
  }
  part.join(own, { at, turn: [0, spin, 0.2], size });
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 4, depth: 4, doors: [-1.5, 1.5], paving: '#6d8f4c', edge: '#cdbb94', paths: 1.8 },
    detail,
  );
  // Dug earth round the roots.
  part.add(
    'matte',
    lathe(
      [
        [0, 0.35],
        [3.9, 0.3],
        [4.4, 0.1],
        [4.5, 0.05],
      ],
      pick(detail, 48, 24, 12),
    ),
    { colour: '#7a5637' },
  );
  // The platform is a slice of a giant tree.
  part.add('wood', new CylinderGeometry(3.42, 3.6, PLATFORM - 0.05, pick(detail, 48, 24, 12)), {
    at: [0, PLATFORM / 2, 0],
    colour: '#6e4a2c',
  });
  ringBoards(part, { inner: 1.3, outer: 3.4, top: PLATFORM + 0.02, colour: '#c99d63' }, detail);
  hoopAt(part, 'gloss', 3.46, 0.07, PLATFORM - 0.05, '#4f8a35', detail);
  bulbRing(part, 3.54, PLATFORM - 0.02, 44, 0.04, detail);
  for (const x of [-1.5, 1.5]) {
    stairs(part, { x, front: 4.7, back: 3.1, top: PLATFORM }, PAINT.oak, detail);
  }
  const rail = Array.from({ length: 13 }, (_, index): Point =>
    round(1.0 + ((TURN - 2.0) * index) / 12, 3.32, PLATFORM),
  );
  railings(part, [rail], detail === 0 ? 1 : detail);

  stalk(part, detail);
  cloud(part, [0, TOP + 0.75, 0], 1.12, detail);
  castle(part, detail);
  flag(part, [0, TOP + 5.2, -0.3], 0.9, PAINT.yellow, detail);
  // Great leaves round the roots.
  around(7, (angle, index) => {
    if (index === 0) return;
    leafBlade(
      part,
      { long: 1.7, wide: 1.1, rise: 1, droop: 0.9, colour: '#5aa544', vein: VEIN },
      detail,
      { at: round(angle, 3.7, 0.2), turn: [0, angle + Math.PI, 0] },
    );
  });
  pod(part, [-4.5, 0.4, 2.2], 0.8, 0.5, detail);
  pod(part, [4.6, 0.4, 1.4], 0.7, -0.4, detail);
  pod(part, [3.4, 0.4, -4.4], 0.9, 1.2, detail);
  // The giant's toadstools, a cart of beans, and a lost golden egg.
  for (const [x, z, size, colour] of [
    [-4.7, -4.3, 1.15, PAINT.red],
    [-3.9, -4.8, 0.7, '#e5a03a'],
    [4.8, -3.7, 0.85, PAINT.red],
  ] as const) {
    part.add(
      'matte',
      lathe(
        [
          [0.3, 0],
          [0.2, 0.3],
          [0.17, 0.95],
        ],
        pick(detail, 16, 9, 6),
      ),
      { at: [x, 0.05, z], size, colour: PAINT.cream },
    );
    part.add(
      'gloss',
      lathe(
        [
          [0.15, 0.9],
          [0.78, 0.82],
          [0.8, 0.95],
          [0.6, 1.25],
          [0.3, 1.42],
          [0, 1.47],
        ],
        pick(detail, 28, 14, 8),
      ),
      { at: [x, 0.05, z], size, colour },
    );
    if (detail === 2) continue;
    around(6, (angle, index) => {
      const [dx, y, dz] = round(angle, index % 2 ? 0.62 : 0.4, index % 2 ? 1.2 : 1.36);
      part.add('gloss', new SphereGeometry(0.09, 8, 6), {
        at: [x + dx * size, 0.05 + y * size, z + dz * size],
        size: [1, 0.6, 1],
        colour: PAINT.white,
      });
    });
  }
  barrel(part, [4.6, 0.08, 3.6], 1, detail);
  barrel(part, [3.85, 0.08, 4.3], 0.8, detail);
  for (const [x, y, z] of [
    [4.6, 0.95, 3.6],
    [4.45, 0.93, 3.72],
    [4.75, 0.93, 3.68],
    [4.6, 0.93, 3.42],
    [3.85, 0.78, 4.3],
    [3.95, 0.76, 4.2],
  ] as const) {
    part.add('gloss', new SphereGeometry(0.15, pick(detail, 12, 7, 4), pick(detail, 8, 5, 3)), {
      at: [x, y, z],
      size: [1.35, 0.8, 0.9],
      colour: '#9a5fb5',
    });
  }
  part.add('gold', new SphereGeometry(0.42, pick(detail, 24, 12, 7), pick(detail, 16, 8, 5)), {
    at: [-4.6, 0.55, 3.9],
    size: [1, 1.3, 1],
    colour: PAINT.gold,
  });
  part.add('wood', new TorusGeometry(0.42, 0.16, pick(detail, 8, 5, 4), pick(detail, 20, 12, 7)), {
    at: [-4.6, 0.16, 3.9],
    turn: [Math.PI / 2, 0, 0],
    colour: '#a77b45',
  });
  bush(part, [-4.7, 0.05, -1.4], 0.8, '#4c8a3c', detail, PAINT.pink);
  bush(part, [4.8, 0.05, -1.2], 0.8, '#4c8a3c', detail, '#c79be0');
  return part;
}

/** A seat made from two leaves: one to sit on, and one that curls up behind. */
function leafSeat(index: number, detail: Detail): Part {
  const part = new Part();
  const colour = index % 2 ? '#6db54a' : '#4f9f43';
  leafBlade(part, { long: 1.35, wide: 1.0, rise: 0.26, droop: 0.1, colour, vein: VEIN }, detail, {
    at: [0, -0.16, 0.24],
    turn: [1.42, 0, 0],
  });
  part.add('leaf', rounded([0.62, 0.13, 0.56], 0.06, detail), {
    at: [0, -0.08, 0],
    colour,
  });
  if (detail === 2) return part;
  part.add('cloth', soft([0.42, 0.05, 0.42], 0.02, detail), {
    at: [0, -0.02, -0.02],
    colour: index % 2 ? PAINT.yellow : '#e98ba3',
  });
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.1, 12, 8), {
      at: [side * 0.33, 0.14, -0.02],
      size: [0.8, 0.8, 1.9],
      colour: '#b6dd6a',
    });
  }
  part.add(
    'leaf',
    tube(
      [
        [-0.33, 0.08, 0.12],
        [-0.29, 0.28, -0.24],
        [0, 0.31, -0.29],
        [0.29, 0.28, -0.24],
        [0.33, 0.08, 0.12],
      ],
      0.032,
      detail,
    ),
    { colour: '#3f7d34' },
  );
  return part;
}

function carriage(detail: Detail): Part {
  const part = new Part();
  part.add(
    'wood',
    lathe(
      [
        [1.5, -0.32],
        [1.95, -0.34],
        [2.45, -0.24],
        [2.47, -0.13],
        [1.95, -0.12],
        [1.5, -0.12],
        [1.5, -0.32],
      ],
      pick(detail, 48, 24, 12),
    ),
    { colour: '#8a5f38' },
  );
  hoopAt(part, 'gold', 2.47, 0.035, -0.18, PAINT.gold, detail);
  bulbRing(part, 2.42, -0.3, 36, 0.045, detail);
  // Shoots wind round the ring and up the back.
  for (const [radius, y, waves, phase] of [
    [1.62, 0.55, 6, 0],
    [1.62, 0.8, 6, 2.1],
    [1.6, 1.15, 8, 1],
  ] as const) {
    const all = pick(detail, 48, 24, 12);
    part.add(
      'leaf',
      tube(
        Array.from({ length: all }, (_, index): Point => {
          const angle = (index / all) * TURN;
          return round(
            angle,
            radius + Math.cos(angle * waves + phase) * 0.06,
            y + Math.sin(angle * waves + phase) * 0.16,
          );
        }),
        0.075,
        detail === 0 ? 1 : 2,
        true,
      ),
      { colour: '#4a8d38' },
    );
  }
  around(pick(detail, 12, 12, 0), (angle, index) => {
    part.add('wood', new CylinderGeometry(0.05, 0.05, 1.5, 7), {
      at: round(angle, 1.6, 0.55),
      colour: '#8a5f38',
    });
    part.add('gloss', new SphereGeometry(0.11, 10, 7), {
      at: round(angle, 1.62, 1.36),
      colour: [PAINT.pink, PAINT.yellow, PAINT.white][index % 3] as string,
    });
  });
  seatRing(part, 12, 2.25, 0, (index) => leafSeat(index, detail));
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  carriage: carriage(detail),
})) satisfies ModelSource;
