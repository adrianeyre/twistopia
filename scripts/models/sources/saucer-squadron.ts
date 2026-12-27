import { CylinderGeometry, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { soft } from '../kit/buildings.ts';
import { PAINT, bar, lathe, tube } from '../kit/fairground.ts';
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
import { Blades } from '../kit/plants.ts';
import { lettering } from '../kit/round.ts';
import { blend, egg, limb, sculpt } from '../kit/sculpt.ts';
import { bench, inlay, platform, tubeArm } from '../kit/spinners.ts';

/** As in the Ride's definition: the floor, the hinges, and the length of an arm. */
const FLOOR = 0.3;
const HUB = { radius: 1.25, height: 2.1 };
const ARM = 3.85;

const SILVER = '#cdd5db';
const STEEL = '#8f9aa5';
const LIME = '#9dff6a';
const GREEN = '#74c94e';
const PURPLE = '#5b3f8f';
const SOIL = '#a5834a';
const FLAT_CORN = '#e6c765';

/** Where the visitors from above have pressed the corn flat: circles, joined by lanes. */
const CIRCLES: readonly (readonly [number, number, number])[] = [
  [0, 0, 2.5],
  ...Array.from({ length: 6 }, (_, index) => {
    const [x, , z] = round((index / 6) * TURN, 4.75, 0);
    return [x, z, index % 2 ? 0.62 : 1.05] as const;
  }),
];
const LANES = 6;

function pressed(x: number, z: number): boolean {
  if (CIRCLES.some(([cx, cz, radius]) => Math.hypot(x - cx, z - cz) < radius + 0.08)) return true;
  const angle = Math.atan2(x, z);
  const nearest = Math.round((angle / TURN) * LANES) * (TURN / LANES);
  return Math.abs(Math.sin(angle - nearest) * Math.hypot(x, z)) < 0.24;
}

function field(part: Part, detail: Detail): void {
  for (const [x, z, radius] of CIRCLES) {
    for (let band = 0; band < pick(detail, 5, 3, 1); band++) {
      const wide = radius / pick(detail, 5, 3, 1);
      const shape = new Part();
      inlay(
        shape,
        'matte',
        {
          inner: Math.max(0.01, radius - wide * (band + 1)),
          outer: radius - wide * band,
          y: 0,
          colour: band % 2 ? '#d9b650' : FLAT_CORN,
        },
        detail,
      );
      part.join(shape, { at: [x, FLOOR + 0.012, z] });
    }
  }
  for (let lane = 0; lane < LANES; lane++) {
    const angle = (lane / LANES) * TURN;
    const [x, , z] = round(angle, 4.2, 0);
    part.box(
      'matte',
      [0.42, 0.012, 3.9],
      { at: [x, FLOOR + 0.004, z], turn: [0, angle, 0], colour: FLAT_CORN },
      2,
    );
  }
  // Corn stands in rows everywhere else.
  const blades = new Blades();
  const gap = pick(detail, 0.31, 0.44, 0.9);
  for (let row = 0; row * gap < 12.8; row++) {
    for (let step = 0; step * gap < 12.8; step++) {
      const x = row * gap - 6.4 + Math.sin(step * 5.3 + row) * 0.05;
      const z = step * gap - 6.4 + Math.sin(row * 3.7 + step * 2) * 0.05;
      if (Math.hypot(x, z) > 6.2 || pressed(x, z)) continue;
      const high = 0.46 + Math.sin(x * 9 + z * 5) * 0.06;
      const count = pick(detail, 5, 3, 2);
      for (let leaf = 0; leaf < count; leaf++) {
        const angle = (leaf / count) * TURN + row * 1.3 + step;
        const [dx, , dz] = round(angle, 1, 0);
        blades.add({
          base: new Vector3(x, FLOOR + high * (0.05 + 0.12 * leaf), z),
          tip: new Vector3(x + dx * 0.19, FLOOR + high * (0.62 + leaf * 0.09), z + dz * 0.19),
          width: pick(detail, 0.07, 0.1, 0.24),
          facing: new Vector3(dx * 0.4, 1, dz * 0.4).normalize(),
          colour: ['#6d9b3a', '#83ad42', '#97b84a'][(leaf + row) % 3] as string,
          lift: 0.04,
        });
      }
      if (detail === 2) continue;
      const top = new Vector3(x, FLOOR + high + 0.14, z);
      for (const side of [0, 1]) {
        blades.add({
          base: new Vector3(x, FLOOR + high * 0.5, z),
          tip: top,
          width: 0.075,
          facing: side ? new Vector3(1, 0.4, 0) : new Vector3(0, 0.4, 1),
          colour: '#f0c23e',
          widest: 0.6,
        });
      }
    }
  }
  part.add('leaf', blades.geometry());
}

/** A cow that looks more curious than afraid. It faces -Z, and its feet are at y = 0. */
function cow(detail: Detail): Part {
  const part = new Part();
  const form = blend(
    0.1,
    egg([0, 0.92, 0.1], [0.36, 0.37, 0.72]),
    egg([0, 1.0, -0.42], [0.28, 0.32, 0.34]),
    limb([0, 1.1, -0.55], [0, 1.32, -0.92], 0.2, 0.17),
    egg([0, 1.32, -1.05], [0.19, 0.19, 0.24]),
    egg([0, 1.22, -1.27], [0.15, 0.12, 0.14]),
    ...[-1, 1].flatMap((side) => [
      limb([side * 0.2, 0.75, -0.42], [side * 0.24, 0.1, -0.56], 0.12, 0.075),
      limb([side * 0.21, 0.75, 0.55], [side * 0.26, 0.1, 0.72], 0.14, 0.075),
      limb([side * 0.14, 1.42, -0.96], [side * 0.38, 1.38, -0.94], 0.05, 0.065),
    ]),
    egg([0, 0.58, 0.42], [0.17, 0.12, 0.17]),
  );
  part.add(
    'skin',
    sculpt(form, [-0.5, 0, -1.48], [0.5, 1.6, 0.95], pick(detail, 0.045, 0.08, 0.17), (x, y, z) => {
      if (y < 0.12) return '#40352f';
      if (z < -1.21 || (y < 0.58 && z > 0.2 && z < 0.62 && Math.abs(x) < 0.16)) return '#eeb0a4';
      return Math.sin(x * 6.4 + 1.1) + Math.sin(y * 5.1 + z * 2.2) + Math.sin(z * 5.3 - 0.5) > 0.75
        ? '#3a322e'
        : '#f8f4ea';
    }),
  );
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.055, 10, 7), {
      at: [side * 0.13, 1.39, -1.2],
      colour: '#ffffff',
    });
    part.add('gloss', new SphereGeometry(0.032, 8, 6), {
      at: [side * 0.145, 1.395, -1.245],
      colour: '#1c1a1a',
    });
    part.add(
      'gloss',
      tube(
        [
          [side * 0.1, 1.46, -0.98],
          [side * 0.2, 1.56, -0.98],
          [side * 0.18, 1.67, -1.02],
        ],
        0.03,
        1,
      ),
      { colour: '#e8d9b4' },
    );
    part.add('gloss', new SphereGeometry(0.02, 6, 4), {
      at: [side * 0.06, 1.25, -1.405],
      colour: '#8f5148',
    });
  }
  part.add(
    'skin',
    tube(
      [
        [0, 1.05, 0.78],
        [0.05, 1.18, 0.98],
        [0.16, 1.02, 1.12],
        [0.2, 0.8, 1.1],
      ],
      0.026,
      1,
    ),
    { colour: '#f8f4ea' },
  );
  part.add('skin', new SphereGeometry(0.07, 8, 6), {
    at: [0.2, 0.76, 1.1],
    size: [1, 1.6, 1],
    colour: '#3a322e',
  });
  part.add('cloth', new TorusGeometry(0.205, 0.026, 7, 20), {
    at: [0, 1.17, -0.68],
    turn: [0.95, 0, 0],
    colour: '#c8352c',
  });
  part.add(
    'gold',
    lathe(
      [
        [0.09, 0],
        [0.075, 0.08],
        [0.05, 0.14],
        [0, 0.15],
      ],
      14,
    ),
    { at: [0, 0.84, -0.86], colour: PAINT.gold },
  );
  return part;
}

/** The mother ship, whose beam has caught a cow. It stands on its own beam, and on three legs. */
function motherShip(part: Part, detail: Detail): void {
  const sides = pick(detail, 56, 28, 12);
  // The pedestal, and the shaft on which the arms turn.
  part.add(
    'gloss',
    lathe(
      [
        [2.1, FLOOR],
        [2.05, FLOOR + 0.2],
        [1.5, FLOOR + 0.42],
        [0.82, 1.2],
        [0.8, 2.9],
        [1.3, 3.05],
        [1.38, 3.25],
        [1.2, 3.4],
        [0, 3.4],
      ],
      sides,
    ),
    {
      colour: (_, y) => (y < 0.55 ? PURPLE : y > 2.95 ? PURPLE : SILVER),
    },
  );
  hoopAt(part, 'metal', 2.05, 0.05, FLOOR + 0.2, SILVER, detail);
  bulbRing(part, 1.8, FLOOR + 0.36, 24, 0.05, detail);
  bulbRing(part, 1.4, 3.24, 20, 0.05, detail);
  part.add('glow', new CylinderGeometry(1.02, 1.02, 0.05, sides), {
    at: [0, 3.42, 0],
    colour: LIME,
  });
  // The beam.
  const beam = (y: number) => 1.0 + (y - 3.4) * 0.11;
  around(pick(detail, 20, 12, 7), (angle) => {
    // Strands of light, with the cow in plain view between them.
    bar(part, 'glow', round(angle, beam(3.42), 3.42), round(angle, beam(8.5), 8.5), 0.014, LIME, 2);
  });
  for (const y of [
    [3.9, 4.5, 6.9, 7.5, 8.1],
    [3.9, 6.9, 7.8],
    [4.5, 7.3],
  ][detail] as number[]) {
    part.add('glow', new TorusGeometry(beam(y), 0.028, pick(detail, 7, 5, 3), sides), {
      at: [0, y, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: LIME,
    });
  }
  around(3, (angle) => {
    const legs = [
      round(angle, 1.25, 3.3),
      round(angle, 1.42, 4.6),
      round(angle, 1.62, 6.6),
      round(angle, 2.1, 8.7),
    ];
    part.add('metal', tube(legs, 0.075, detail), { colour: STEEL });
    if (detail < 2)
      part.add('metal', new SphereGeometry(0.16, 14, 9), {
        at: round(angle, 1.25, 3.36),
        colour: SILVER,
      });
  });
  part.join(cow(detail), { at: [0, 5.0, 0.1], turn: [0.1, 1.15, 0.2], size: 0.86 });
  bar(part, 'metal', [0, 6.2, 0.2], [0, 8.6, 0], 0.025, STEEL, detail);
  // The ship.
  const [low, rim, top] = [8.5, 9.35, 10.05];
  part.add(
    'metal',
    lathe(
      [
        [0, low],
        [1.5, low],
        [1.7, low + 0.08],
        [2.3, low + 0.42],
        [3.0, rim - 0.12],
        [3.12, rim],
        [3.0, rim + 0.13],
        [2.2, top - 0.25],
        [1.5, top],
        [0, top],
      ],
      sides,
    ),
    { colour: (x, y, z) => (Math.hypot(x, z) > 2.9 ? PURPLE : y < 8.7 ? STEEL : SILVER) },
  );
  part.add(
    'glow',
    lathe(
      [
        [1.36, 0],
        [0, 0],
      ],
      sides,
    ),
    { at: [0, low - 0.02, 0], turn: [0, 0, 0], colour: LIME },
  );
  part.add('glow', new TorusGeometry(1.42, 0.07, pick(detail, 9, 6, 4), sides), {
    at: [0, low, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: LIME,
  });
  // The bridge is open to the sky, under the ribs of a dome.
  around(4, (angle) => {
    const half = [-1, -0.8, -0.45, 0, 0.45, 0.8, 1].map((share): Point => {
      const [x, , z] = round(angle / 2, 1.42 * share, 0);
      return [x, top + 1.12 * Math.sqrt(1 - share * share), z];
    });
    part.add('metal', tube(half, 0.045, detail === 0 ? 1 : detail), { colour: STEEL });
  });
  hoopAt(part, 'metal', 1.44, 0.07, top, STEEL, detail);
  around(pick(detail, 18, 18, 9), (angle, index) => {
    part.add('bulb', new SphereGeometry(0.13, pick(detail, 12, 7, 4), pick(detail, 8, 5, 3)), {
      at: round(angle, 2.72, rim + 0.24),
      colour: ['#ffd34d', '#ff7a59', '#7de3ff'][index % 3] as string,
    });
    if (detail === 2) return;
    // Plates on the top, and hatches underneath.
    const seam = angle + TURN / 36;
    bar(part, 'metal', round(seam, 1.62, 10.01), round(seam, 2.18, 9.81), 0.022, STEEL, 2);
    if (index % 3 === 0) {
      part.add('glow', new SphereGeometry(0.2, 14, 8), {
        at: round(angle, 2.35, low + 0.42),
        size: [1, 0.45, 1],
        colour: '#7de3ff',
      });
    }
  });
  // Two of the crew look out of the dome, one with a clipboard.
  for (const [x, z, size] of [
    [-0.45, 0.5, 1.15],
    [0.45, 0.35, 1],
    [0, -0.55, 1.05],
  ] as const) {
    part.join(alien(detail === 0 ? 0 : 2), {
      at: [x, top, z],
      size,
      turn: [0, Math.atan2(x, z) + Math.PI, 0],
    });
  }
  bar(part, 'metal', [0, top + 1.1, 0], [0, 11.3, 0], 0.03, STEEL, detail);
  part.add('bulb', new SphereGeometry(0.1, pick(detail, 12, 7, 5), pick(detail, 8, 5, 3)), {
    at: [0, 11.32, 0],
    colour: '#ff7a59',
  });
}

/** A small green pilot, from the waist up, who faces -Z. */
function alien(detail: Detail): Part {
  const part = new Part();
  const ball = (radius: number) =>
    new SphereGeometry(radius, pick(detail, 20, 11, 6), pick(detail, 14, 8, 4));
  part.add(
    'cloth',
    lathe(
      [
        [0.15, 0],
        [0.17, 0.12],
        [0.13, 0.26],
        [0.06, 0.32],
        [0, 0.32],
      ],
      pick(detail, 18, 10, 6),
    ),
    { colour: '#e8772e' },
  );
  part.add('skin', ball(0.2), { at: [0, 0.47, 0], size: [1.12, 0.92, 0.95], colour: GREEN });
  for (const side of [-1, 1]) {
    part.add('gloss', ball(0.075), {
      at: [side * 0.085, 0.5, -0.14],
      size: [0.8, 1.15, 0.7],
      turn: [0, 0, side * -0.3],
      colour: '#17201c',
    });
    if (detail === 2) continue;
    part.add('gloss', new SphereGeometry(0.018, 6, 4), {
      at: [side * 0.075, 0.535, -0.192],
      colour: '#ffffff',
    });
    part.add(
      'skin',
      tube(
        [
          [side * 0.08, 0.62, 0],
          [side * 0.12, 0.72, -0.01],
          [side * 0.15, 0.78, -0.03],
        ],
        0.013,
        1,
      ),
      { colour: GREEN },
    );
    part.add('bulb', new SphereGeometry(0.034, 8, 6), {
      at: [side * 0.15, 0.79, -0.03],
      colour: '#ffd34d',
    });
    part.add(
      'cloth',
      tube(
        [
          [side * 0.13, 0.22, 0],
          [side * 0.22, 0.14, -0.07],
          [side * 0.15, 0.13, -0.2],
        ],
        0.036,
        1,
      ),
      { colour: '#e8772e' },
    );
    part.add('skin', new SphereGeometry(0.045, 8, 6), {
      at: [side * 0.14, 0.13, -0.21],
      colour: GREEN,
    });
  }
  if (detail < 2) {
    part.add(
      'gloss',
      tube(
        [
          [-0.06, 0.4, -0.165],
          [0, 0.375, -0.178],
          [0.06, 0.4, -0.165],
        ],
        0.011,
        1,
      ),
      { colour: '#2f5a27' },
    );
  }
  return part;
}

function base(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      width: 5,
      depth: 5,
      door: 3,
      paving: '#8fb765',
      edge: '#c9c2ac',
      radius: 6.45,
      top: FLOOR,
      side: PURPLE,
      floor: SOIL,
      trim: SILVER,
      steps: '#8b8f98',
    },
    detail,
  );
  field(part, detail);
  motherShip(part, detail);
  // A dish that listens to the sky, a scarecrow, and a sign for landing.
  const dish = new Part();
  bar(dish, 'metal', [0, 0, 0], [0, 1.3, 0], 0.09, STEEL, detail);
  const bowl = new Part();
  bowl.add(
    'metal',
    lathe(
      [
        [0, 0],
        [0.45, 0.08],
        [0.8, 0.32],
        [0.84, 0.34],
        [0.8, 0.37],
        [0.44, 0.14],
        [0, 0.06],
      ],
      pick(detail, 32, 16, 9),
    ),
    { colour: SILVER },
  );
  bar(bowl, 'metal', [0, 0.05, 0], [0, 0.75, 0], 0.025, STEEL, detail);
  bowl.add('bulb', new SphereGeometry(0.07, 10, 7), { at: [0, 0.78, 0], colour: '#ff7a59' });
  dish.join(bowl, { at: [0, 1.35, 0], turn: [0.8, 0, 0] });
  put(part, dish, [-6.3, 0.08, -6.3], 0.8, 1.15);
  const guard = new Part();
  bar(guard, 'wood', [0, 0, 0], [0, 1.9, 0], 0.05, PAINT.darkOak, detail);
  bar(guard, 'wood', [-0.75, 1.35, 0], [0.75, 1.35, 0], 0.04, PAINT.darkOak, detail);
  guard.add(
    'cloth',
    lathe(
      [
        [0.36, 0],
        [0.3, 0.35],
        [0.2, 0.75],
        [0.07, 0.85],
      ],
      pick(detail, 16, 9, 6),
    ),
    { at: [0, 0.65, 0], colour: '#b5483c' },
  );
  for (const side of [-1, 1]) {
    guard.add('cloth', new CylinderGeometry(0.1, 0.15, 0.6, pick(detail, 14, 8, 5)), {
      at: [side * 0.4, 1.35, 0],
      turn: [0, 0, side * 1.57],
      colour: '#b5483c',
    });
  }
  guard.add('cloth', new SphereGeometry(0.23, pick(detail, 18, 10, 6), pick(detail, 12, 7, 4)), {
    at: [0, 1.74, 0],
    colour: '#dfc48c',
  });
  guard.add(
    'cloth',
    lathe(
      [
        [0.42, 0],
        [0.22, 0.05],
        [0.18, 0.26],
        [0, 0.32],
      ],
      pick(detail, 20, 11, 6),
    ),
    { at: [0, 1.87, 0], colour: '#c79a45' },
  );
  if (detail < 2) {
    for (const side of [-1, 1])
      guard.add('gloss', new SphereGeometry(0.03, 7, 5), {
        at: [side * 0.08, 1.78, 0.21],
        colour: PAINT.iron,
      });
  }
  put(part, guard, [6.4, 0.08, -6.3], -0.7);
  const sign = new Part();
  for (const x of [-0.75, 0.75])
    bar(sign, 'wood', [x, 0, 0], [x, 1.15, 0], 0.06, PAINT.darkOak, detail);
  sign.add('wood', soft([1.9, 0.78, 0.08], 0.03, detail), { at: [0, 0.95, 0], colour: '#d9b578' });
  lettering(
    sign,
    'NO',
    { at: [0, 1.14, 0.05], height: 0.24, colour: '#b5332b', material: 'matte' },
    detail,
  );
  lettering(
    sign,
    'LANDING',
    { at: [0, 0.8, 0.05], height: 0.24, colour: '#b5332b', material: 'matte' },
    detail,
  );
  put(part, sign, [6.35, 0.06, 6.0], -0.6, 0.95);
  put(
    part,
    booth({ wall: PURPLE, roof: SILVER, trim: LIME }, detail),
    [-6.4, 0.02, 6.2],
    0.7,
    0.74,
  );
  bush(part, [-6.75, 0.05, -4.4], 0.6, '#4f9146', detail, '#ffd34d');
  bush(part, [6.8, 0.05, -4.5], 0.55, '#4f9146', detail, '#ffd34d');
  return part;
}

function hub(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 48, 24, 12);
  part.add(
    'metal',
    lathe(
      [
        [0.84, -0.28],
        [1.02, -0.28],
        [1.1, 0],
        [1.02, 0.28],
        [0.84, 0.28],
      ],
      sides,
    ),
    { at: [0, HUB.height, 0], colour: STEEL },
  );
  part.add('glow', new TorusGeometry(1.02, 0.06, pick(detail, 9, 6, 4), sides), {
    at: [0, HUB.height + 0.3, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: LIME,
  });
  around(9, (angle) => {
    for (const side of [-1, 1]) {
      part.add('metal', soft([0.06, 0.36, 0.36], 0.025, detail), {
        at: [
          Math.sin(angle) * 1.2 + Math.cos(angle) * side * 0.21,
          HUB.height,
          Math.cos(angle) * 1.2 - Math.sin(angle) * side * 0.21,
        ],
        turn: [0, angle, 0],
        colour: SILVER,
      });
    }
  });
  return part;
}

function arm(detail: Detail): Part {
  const part = new Part();
  tubeArm(
    part,
    { long: ARM, thick: 0.12, colour: SILVER, trim: PURPLE, bulbs: pick(detail, 9, 5, 0) },
    detail,
  );
  // A coil of cable round the inner half.
  if (detail < 2) {
    const coil = Array.from({ length: 34 }, (_, index): Point => {
      const angle = index * 1.25;
      return [Math.sin(angle) * 0.135, Math.cos(angle) * 0.135, -0.55 - index * 0.036];
    });
    part.add('gloss', tube(coil, 0.018, 2), { colour: LIME });
  }
  return part;
}

/** A saucer for two, with a small green pilot in front. */
function saucer(hull: string, stripe: string, pad: string, detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 48, 24, 11);
  part.add(
    'gloss',
    lathe(
      [
        [0, 0.0],
        [0.42, 0.02],
        [0.8, 0.14],
        [1.08, 0.31],
      ],
      sides,
    ),
    { colour: stripe },
  );
  part.add(
    'gloss',
    lathe(
      [
        [1.08, 0.41],
        [1.02, 0.49],
        [0.88, 0.62],
        [0.82, 0.66],
        [0.77, 0.62],
        [0.75, 0.16],
        [0, 0.16],
      ],
      sides,
    ),
    {
      colour: (x, y, z) => (Math.hypot(x, z) < 0.78 ? '#3b3f52' : y > 0.6 ? stripe : hull),
    },
  );
  bar(part, 'metal', [0, 0, 0], [0, 0.1, 0], 0.2, STEEL, detail);
  put(part, bench({ width: 1.1, pad, shell: hull, back: 0.7 }, detail), [0, 0.62, 0.22]);
  part.add('gloss', soft([1.0, 0.4, 0.4], 0.04, detail), { at: [0, 0.34, 0.26], colour: hull });
  // The pilot's place, under a bubble.
  part.add('gloss', new CylinderGeometry(0.27, 0.3, 0.52, pick(detail, 24, 13, 7)), {
    at: [0, 0.42, -0.74],
    colour: stripe,
  });
  part.join(alien(detail), { at: [0, 0.62, -0.74], size: 0.86 });
  if (detail === 2) return part;
  hoopAt(part, 'metal', 0.285, 0.026, 0.68, SILVER, detail);
  // Hoops to hold on to, and port-holes underneath.
  around(8, (angle) => {
    part.add('glow', new SphereGeometry(0.075, pick(detail, 12, 7, 5), 6), {
      at: round(angle + 0.2, 0.86, 0.16),
      size: [1, 0.5, 1],
      colour: '#7de3ff',
    });
  });
  for (const side of [-1, 1]) {
    bar(part, 'metal', [side * 0.62, 0.6, 0.62], [side * 0.66, 1.42, 0.7], 0.018, STEEL, detail);
    part.add('bulb', new SphereGeometry(0.055, 10, 7), {
      at: [side * 0.66, 1.45, 0.7],
      colour: '#ff7a59',
    });
  }
  return part;
}

/** The lights that run round the rim. */
function rim(detail: Detail): Part {
  const part = new Part();
  part.add(
    'metal',
    new TorusGeometry(1.1, 0.075, pick(detail, 10, 6, 4), pick(detail, 48, 24, 11)),
    { turn: [Math.PI / 2, 0, 0], colour: SILVER },
  );
  around(pick(detail, 12, 12, 6), (angle, index) => {
    part.add('bulb', new SphereGeometry(0.06, pick(detail, 10, 6, 4), pick(detail, 7, 4, 3)), {
      at: round(angle, 1.15, 0),
      colour: ['#ffd34d', '#ff7a59', '#7de3ff'][index % 3] as string,
    });
  });
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  hub: hub(detail),
  arm: arm(detail),
  'car-0': saucer('#dfe5e8', PURPLE, '#e8772e', detail),
  'car-1': saucer('#f0b13c', '#c2452f', '#3c8f8a', detail),
  'car-2': saucer('#4fb3a5', '#23586b', '#f0b13c', detail),
  ring: rim(detail),
})) satisfies ModelSource;
