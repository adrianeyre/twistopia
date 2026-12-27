import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { cutout, polygon, smooth, soft } from '../kit/buildings.ts';
import { PAINT, bar, bulb, flag, lathe, railings, rounded, tube } from '../kit/fairground.ts';
import {
  TURN,
  around,
  bulbRing,
  bush,
  hoopAt,
  panelledDrum,
  plot,
  round,
  shadedApart,
  stairs,
  star,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blend, carve, egg, limb, sculpt } from '../kit/sculpt.ts';

/** As in the Ride's definition: the apron, the hinges, and the length of an arm. */
const FLOOR = 0.3;
const HUB = { radius: 1.05, height: 2 };
const ARM = 4;
const TARMAC = '#5d6268';

/** The control tower, which stands still while the planes go round it. */
function tower(part: Part, detail: Detail): void {
  const sides = pick(detail, 32, 16, 8);
  part.add(
    'gloss',
    lathe(
      [
        [1.55, FLOOR],
        [1.5, FLOOR + 0.5],
        [1.2, FLOOR + 0.7],
        [0.66, FLOOR + 0.8],
        [0.6, 2.9],
        [0.56, 5.0],
        [0.95, 5.5],
        [1.3, 5.62],
        [1.34, 5.75],
        [0, 5.75],
      ],
      sides,
    ),
    { colour: (_, y) => (y < FLOOR + 0.6 ? PAINT.red : y > 5.55 ? PAINT.red : PAINT.cream) },
  );
  // Black and white bands, as on a tall mast near an airfield.
  for (let band = 0; band < 3; band++) {
    part.add('gloss', new CylinderGeometry(0.6 - band * 0.012, 0.61 - band * 0.012, 0.36, sides), {
      at: [0, 3.2 + band * 0.72, 0],
      colour: PAINT.red,
    });
  }
  const faces = 8;
  part.add('glass', new CylinderGeometry(1.12, 0.96, 0.95, faces), {
    at: [0, 6.2, 0],
    colour: '#a9cbd8',
  });
  part.add('gloss', new CylinderGeometry(1.45, 1.22, 0.16, faces), {
    at: [0, 6.75, 0],
    colour: PAINT.cream,
  });
  part.add(
    'gloss',
    lathe(
      [
        [1.42, 6.82],
        [0.9, 7.05],
        [0.35, 7.16],
        [0, 7.18],
      ],
      faces,
    ),
    { colour: PAINT.red },
  );
  bulbRing(part, 1.44, 6.75, 24, 0.05, detail);
  bulbRing(part, 1.36, 5.7, 24, 0.045, detail);
  if (detail < 2) {
    around(faces, (angle) => {
      bar(
        part,
        'gloss',
        round(angle, 0.97, 5.74),
        round(angle, 1.14, 6.68),
        0.045,
        PAINT.cream,
        detail,
      );
    });
    railings(
      part,
      [Array.from({ length: 9 }, (_, index) => round((index / 8) * TURN, 1.27, 5.75))].map((run) =>
        run.map(([x, y, z]) => [x, y - 0.62, z] as Point),
      ),
      2,
    );
  }
  // A weather vane in the shape of a small aeroplane.
  bar(part, 'metal', [0, 7.1, 0], [0, 8.7, 0], 0.045, PAINT.iron, detail);
  part.add('gold', new SphereGeometry(0.11, 12, 8), { at: [0, 8.0, 0], colour: PAINT.gold });
  const vane = new Part();
  vane.add(
    'gold',
    cutout(
      polygon([
        [-0.7, 0],
        [0.55, -0.09],
        [0.75, 0],
        [0.55, 0.09],
        [-0.5, 0.1],
        [-0.68, 0.34],
        [-0.8, 0.34],
      ]),
      0.06,
      detail,
    ),
    {
      colour: PAINT.gold,
    },
  );
  vane.add('gold', soft([0.3, 0.04, 1.3], 0.015, detail), {
    at: [0.2, 0.02, 0.03],
    colour: PAINT.gold,
  });
  part.join(vane, { at: [0, 8.72, 0], turn: [0, 0.7, 0] });
}

/** Petrol cans, tool boxes and a wind sock round the edge of the airfield. */
function airfield(part: Part, detail: Detail): void {
  // The apron, with a compass painted on it.
  part.add(
    'matte',
    lathe(
      [
        [6.75, 0.05],
        [6.72, FLOOR - 0.03],
        [6.66, FLOOR],
        [0, FLOOR],
      ],
      pick(detail, 72, 36, 16),
    ),
    { colour: TARMAC },
  );
  hoopAt(part, 'gloss', 6.72, 0.05, FLOOR - 0.03, PAINT.yellow, detail);
  bulbRing(part, 6.6, FLOOR + 0.02, 48, 0.05, detail);
  for (const [points, outer, inner, spin, colour] of [
    [4, 3.7, 0.75, Math.PI / 4, '#e2a93b'],
    [4, 4.6, 0.85, 0, '#f6e8c8'],
  ] as const) {
    part.add('matte', star(points, outer, inner, 0.02), {
      at: [0, FLOOR + (spin ? 0.004 : 0.012), 0],
      turn: [-Math.PI / 2, 0, spin],
      colour,
    });
  }
  if (detail < 2) {
    around(40, (angle, index) => {
      part.add('matte', soft([0.14, 0.02, index % 5 ? 0.35 : 0.8], 0.005, detail), {
        at: round(angle, 6.1, FLOOR + 0.008),
        turn: [0, angle, 0],
        colour: PAINT.cream,
      });
    });
  }
  // Wind sock.
  bar(part, 'metal', [-6.6, 0.08, -6.4], [-6.6, 4.4, -6.4], 0.06, PAINT.white, detail);
  for (let ring_ = 0; ring_ < 5; ring_++) {
    const [from, to] = [0.34 - ring_ * 0.045, 0.34 - (ring_ + 1) * 0.045];
    part.add('cloth', new CylinderGeometry(from, to, 0.42, pick(detail, 18, 10, 6), 1, true), {
      at: [-6.35 + ring_ * 0.4, 4.2 - ring_ * ring_ * 0.028, -6.4],
      turn: [0, 0, Math.PI / 2 - ring_ * 0.06],
      colour: ring_ % 2 ? PAINT.white : '#f07a2c',
    });
  }
  // A little hangar with rounded doors.
  const hangar = new Part();
  hangar.add(
    'metal',
    new CylinderGeometry(1.15, 1.15, 1.7, pick(detail, 28, 14, 8), 1, false, -Math.PI / 2, Math.PI),
    {
      turn: [Math.PI / 2, 0, Math.PI],
      at: [0, 0, 0],
      colour: '#7f9b8d',
    },
  );
  hangar.add(
    'gloss',
    new CylinderGeometry(
      1.02,
      1.02,
      0.08,
      pick(detail, 28, 14, 8),
      1,
      false,
      -Math.PI / 2,
      Math.PI,
    ),
    {
      turn: [Math.PI / 2, 0, Math.PI],
      at: [0, 0, 0.86],
      colour: PAINT.cream,
    },
  );
  if (detail < 2) {
    for (const x of [-0.5, -0.02, 0.46]) {
      hangar.add('gloss', soft([0.04, x === -0.02 ? 1.0 : 0.86, 0.05], 0.01, detail), {
        at: [x, 0.45, 0.91],
        colour: PAINT.red,
      });
    }
    hangar.add('gold', star(5, 0.17, 0.07, 0.04), { at: [0.22, 0.6, 0.92], colour: PAINT.gold });
    for (const z of [-0.6, 0, 0.6]) {
      hangar.add('metal', new TorusGeometry(1.17, 0.035, 6, 24, Math.PI), {
        at: [0, 0, z],
        colour: '#a9bfb3',
      });
    }
  }
  part.join(hangar, { at: [6.05, 0.08, -6.05], turn: [0, -0.75, 0] });
  for (const [x, z, colour] of [
    [6.4, 5.5, PAINT.red],
    [6.0, 6.2, PAINT.green],
    [6.75, 6.3, PAINT.yellow],
  ] as const) {
    part.add('gloss', new CylinderGeometry(0.3, 0.3, 0.85, pick(detail, 20, 10, 6)), {
      at: [x, 0.5, z],
      colour,
    });
    if (detail === 2) continue;
    for (const y of [0.3, 0.7]) {
      part.add('gloss', new TorusGeometry(0.305, 0.022, 6, 20), {
        at: [x, y, z],
        turn: [Math.PI / 2, 0, 0],
        colour,
      });
    }
  }
  for (const [x, y, z, spin] of [
    [-6.4, 0.42, 5.6, 0.3],
    [-5.7, 0.36, 6.4, -0.4],
    [-6.35, 1.0, 5.65, 0.7],
  ] as const) {
    const size = y > 0.9 ? 0.5 : 0.7;
    part.add('wood', soft([size, size, size], 0.03, detail), {
      at: [x, y, z],
      turn: [0, spin, 0],
      colour: PAINT.pine,
      vary: 0.08,
    });
  }
  bush(part, [-6.7, 0.05, -4.6], 0.75, '#4c8a3c', detail, PAINT.red);
  bush(part, [6.8, 0.05, -4.0], 0.7, '#4c8a3c', detail, PAINT.yellow);
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 5, depth: 5, doors: [-3, 3], paving: '#86a765', edge: '#d8d2c2', paths: 0.9 },
    detail,
  );
  airfield(part, detail);
  tower(part, detail);
  for (const x of [-3, 3]) {
    stairs(part, { x, front: 7.0, back: 6.2, top: FLOOR, width: 1.6 }, PAINT.oak, detail);
  }
  flag(part, [6.9, 0.1, 0.2], 3.4, PAINT.red, detail);
  // This one flies outwards, clear of the wings.
  const outwards = new Part();
  flag(outwards, [0, 0, 0], 3.4, PAINT.blue, detail);
  part.join(outwards, { at: [-6.9, 0.1, 0.2], turn: [0, Math.PI, 0] });
  return part;
}

/** The turning drum that the arms are hinged to. */
function hub(detail: Detail): Part {
  const part = new Part();
  panelledDrum(
    part,
    {
      radius: HUB.radius - 0.13,
      bottom: HUB.height - 0.5,
      top: HUB.height + 0.42,
      panels: 8,
      colours: [PAINT.navy, PAINT.cream],
      badge: (index) => ({
        material: 'gloss',
        shape: star(5, 0.19, 0.08, 0.04),
        colour: index % 2 ? PAINT.red : PAINT.blue,
      }),
    },
    detail,
  );
  bulbRing(part, HUB.radius - 0.1, HUB.height + 0.5, 24, 0.045, detail);
  around(8, (angle) => {
    for (const side of [-1, 1]) {
      part.add('metal', soft([0.06, 0.34, 0.3], 0.02, detail), {
        at: [
          Math.sin(angle) * HUB.radius + Math.cos(angle) * side * 0.18,
          HUB.height,
          Math.cos(angle) * HUB.radius - Math.sin(angle) * side * 0.18,
        ],
        turn: [0, angle, 0],
        colour: PAINT.iron,
      });
    }
  });
  return part;
}

/** A light steel arm, from its hinge out along -Z. */
function arm(detail: Detail): Part {
  const part = new Part();
  const steps = pick(detail, 8, 8, 0);
  const deep = (z: number) => 0.13 * (1 - z / ARM) + 0.02;
  for (const side of [-1, 1]) {
    bar(
      part,
      'gloss',
      [side * 0.1, 0.02, 0],
      [side * 0.04, 0.02, -ARM],
      0.042,
      PAINT.cream,
      detail,
    );
  }
  bar(part, 'gloss', [0, -0.15, -0.1], [0, -0.02, -ARM], 0.04, PAINT.cream, detail);
  for (let index = 0; index < steps; index++) {
    const [z, next] = [(index / steps) * ARM, ((index + 1) / steps) * ARM];
    for (const side of [-1, 1]) {
      bar(
        part,
        'gloss',
        [side * 0.09, 0.02, -z],
        [0, 0.02 - deep(next), -next],
        0.018,
        PAINT.red,
        2,
      );
    }
  }
  part.add('metal', new CylinderGeometry(0.09, 0.09, 0.42, pick(detail, 14, 8, 5)), {
    turn: [0, 0, Math.PI / 2],
    colour: PAINT.steel,
  });
  // The cap over the pin that the plane stands on.
  part.add('metal', new SphereGeometry(0.13, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
    at: [0, 0, -ARM],
    colour: PAINT.steel,
  });
  if (detail === 0) {
    for (let index = 1; index < 10; index++) bulb(part, [0, 0.05, -index * 0.38], 0.035, 1);
  }
  return part;
}

interface Livery {
  readonly body: string;
  readonly wing: string;
  readonly stripe: string;
}

/** A wing with rounded tips, lying flat with its leading edge towards -Z. */
function wing(
  part: Part,
  y: number,
  z: number,
  half: number,
  chord: number,
  colour: string,
  detail: Detail,
) {
  const shape = smooth([
    [-half, 0],
    [-half * 0.96, chord * 0.42],
    [-half * 0.7, chord * 0.5],
    [0, chord * 0.5],
    [half * 0.7, chord * 0.5],
    [half * 0.96, chord * 0.42],
    [half, 0],
    [half * 0.96, -chord * 0.4],
    [half * 0.7, -chord * 0.48],
    [0, -chord * 0.48],
    [-half * 0.7, -chord * 0.48],
    [-half * 0.96, -chord * 0.4],
  ]);
  part.add('gloss', cutout(shape, 0.055, detail, pick(detail, 5, 3, 1)), {
    at: [0, y, z],
    turn: [-Math.PI / 2 + 0.05, 0, 0],
    colour,
  });
}

/** A two-seat biplane that faces -Z. The arm holds it up from below. */
function plane({ body, wing: cloth, stripe }: Livery, detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.045, 0.075, 0.14);
  const cockpit = (z: number) => egg([0, 1.05, z], [0.25, 0.42, 0.27]);
  const form = carve(
    0.03,
    blend(
      0.1,
      limb([0, 0.68, -0.98], [0, 0.72, 0.5], 0.33, 0.37),
      limb([0, 0.72, 0.5], [0, 0.88, 1.32], 0.36, 0.09),
      egg([0, 0.95, -0.66], [0.22, 0.16, 0.3]),
    ),
    cockpit(-0.3),
    cockpit(0.6),
  );
  part.add(
    'gloss',
    sculpt(form, [-0.45, 0.25, -1.42], [0.45, 1.25, 1.46], cell, (x, y, z) => {
      const inside =
        Math.abs(x) < 0.235 && y < 0.98 && (Math.abs(z + 0.3) < 0.24 || Math.abs(z - 0.6) < 0.24);
      if (inside && y > 0.6 && Math.hypot(x / 0.25, (y - 1.05) / 0.42) < 1.04) return '#5b3a23';
      return Math.abs(y - 0.72) < 0.075 && z > -0.8 ? stripe : body;
    }),
  );
  // The engine, with a brass ring and its cylinders showing.
  const sides = pick(detail, 28, 14, 8);
  part.add('gold', new CylinderGeometry(0.345, 0.36, 0.2, sides), {
    at: [0, 0.68, -1.08],
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.brass,
  });
  part.add('metal', new CylinderGeometry(0.27, 0.27, 0.05, sides), {
    at: [0, 0.68, -1.19],
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.iron,
  });
  // The pin from the arm, the wings and the tail.
  bar(part, 'metal', [0, 0, 0], [0, 0.45, 0], 0.07, PAINT.steel, detail);
  wing(part, 0.52, -0.32, 1.18, 0.62, cloth, detail);
  wing(part, 1.88, -0.62, 1.2, 0.62, cloth, detail);
  wing(part, 0.9, 1.2, 0.5, 0.36, cloth, detail);
  part.add(
    'gloss',
    cutout(
      smooth([
        [-0.24, 0],
        [-0.16, 0.34],
        [0.04, 0.5],
        [0.2, 0.4],
        [0.2, 0],
      ]),
      0.05,
      detail,
      pick(detail, 6, 3, 1),
    ),
    { at: [0.025, 0.86, 1.2], turn: [0, -Math.PI / 2, 0], colour: cloth },
  );
  for (const side of [-1, 1]) {
    for (const z of [-0.78, -0.42]) {
      bar(
        part,
        'wood',
        [side * 0.92, 0.55, z + 0.18],
        [side * 0.92, 1.9, z],
        0.028,
        PAINT.oak,
        detail,
      );
    }
    bar(part, 'wood', [side * 0.2, 1.0, -0.8], [side * 0.3, 1.9, -0.72], 0.022, PAINT.oak, detail);
    // Landing wheels.
    bar(
      part,
      'metal',
      [side * 0.16, 0.42, -0.62],
      [side * 0.36, 0.14, -0.7],
      0.026,
      PAINT.iron,
      detail,
    );
    part.add(
      'matte',
      new TorusGeometry(0.13, 0.05, pick(detail, 8, 5, 4), pick(detail, 20, 12, 7)),
      {
        at: [side * 0.4, 0.14, -0.7],
        turn: [0, Math.PI / 2, 0],
        colour: '#26262a',
      },
    );
    part.add('gloss', new CylinderGeometry(0.1, 0.1, 0.05, pick(detail, 14, 8, 5)), {
      at: [side * 0.4, 0.14, -0.7],
      turn: [0, 0, Math.PI / 2],
      colour: cloth,
    });
    if (detail === 2) continue;
    // Crossed wires, and a star on each end of the top wing and each side of the body.
    bar(
      part,
      'metal',
      [side * 0.92, 0.57, -0.45],
      [side * 0.3, 1.88, -0.62],
      0.008,
      PAINT.steel,
      2,
    );
    bar(part, 'metal', [side * 0.92, 1.88, -0.6], [side * 0.3, 0.57, -0.4], 0.008, PAINT.steel, 2);
    const badges = [
      { at: [side * 0.82, 1.94, -0.62], turn: [-Math.PI / 2 + 0.05, 0, 0], size: 0.2 },
      { at: [side * 0.372, 0.72, 0.16], turn: [0, (side * Math.PI) / 2, 0], size: 0.15 },
    ] as const;
    for (const { at, turn, size } of badges) {
      const badge = new Part();
      badge.add('gloss', new CylinderGeometry(size, size, 0.02, 20), {
        turn: [Math.PI / 2, 0, 0],
        colour: PAINT.white,
      });
      badge.add('gloss', star(5, size * 0.85, size * 0.36, 0.02), {
        at: [0, 0, 0.01],
        colour: stripe === PAINT.white ? PAINT.red : stripe,
      });
      part.join(badge, { at, turn });
    }
  }
  if (detail === 2) return part;
  for (const z of [-0.3, 0.6]) {
    // Padding round each cockpit, a small wind screen, and the stick.
    part.add(
      'cloth',
      tube(
        Array.from({ length: 14 }, (_, index): Point => {
          const angle = (index / 14) * TURN;
          const [x, , dz] = round(angle, 1, 0);
          return [x * 0.235, 1.055 - Math.abs(x) * 0.05, z + dz * 0.25];
        }),
        0.03,
        1,
        true,
      ),
      { colour: '#6b3f22' },
    );
    part.add('glass', soft([0.36, 0.2, 0.02], 0.008, detail), {
      at: [0, 1.16, z - 0.31],
      turn: [-0.45, 0, 0],
      colour: '#bcd9e2',
    });
    bar(part, 'metal', [0, 0.9, z - 0.2], [0, 1.02, z - 0.27], 0.014, PAINT.iron, detail);
  }
  if (detail === 0) {
    around(7, (angle) => {
      const [x, , y] = round(angle, 0.2, 0);
      part.add('metal', new CylinderGeometry(0.045, 0.045, 0.12, 8), {
        at: [x, 0.68 + y, -1.2],
        turn: [Math.PI / 2, 0, 0],
        colour: PAINT.steel,
      });
    });
    for (const side of [-1, 1]) {
      bulb(part, [side * 1.17, 0.58, -0.32], 0.045, detail);
      bulb(part, [side * 1.19, 1.94, -0.62], 0.045, detail);
    }
  }
  return part;
}

function propeller(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    part.add('wood', rounded([0.085, 0.46, 0.028], 0.012, detail === 0 ? 1 : detail), {
      at: [0, side * 0.26, 0],
      turn: [0, side * 0.45, 0],
      colour: PAINT.oak,
    });
    part.add('gold', soft([0.09, 0.07, 0.034], 0.01, detail), {
      at: [0, side * 0.46, 0],
      turn: [0, side * 0.45, 0],
      colour: PAINT.yellow,
    });
  }
  part.add(
    'gold',
    lathe(
      [
        [0.09, -0.06],
        [0.085, 0.02],
        [0.05, 0.09],
        [0, 0.12],
      ],
      pick(detail, 18, 10, 6),
    ),
    { turn: [-Math.PI / 2, 0, 0], colour: PAINT.gold },
  );
  return part;
}

const LIVERIES: readonly Livery[] = [
  { body: PAINT.red, wing: PAINT.cream, stripe: PAINT.gold },
  { body: PAINT.blue, wing: PAINT.yellow, stripe: PAINT.white },
  { body: '#2f8a5a', wing: PAINT.cream, stripe: '#f07a2c' },
  { body: PAINT.yellow, wing: PAINT.red, stripe: PAINT.navy },
];

export default shadedApart((detail) => ({
  static: base(detail),
  hub: hub(detail),
  arm: arm(detail),
  ...Object.fromEntries(LIVERIES.map((livery, index) => [`car-${index}`, plane(livery, detail)])),
  propeller: propeller(detail),
})) satisfies ModelSource;
