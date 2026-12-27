import { CylinderGeometry, ExtrudeGeometry, Shape, SphereGeometry } from 'three';
import type { BufferGeometry } from 'three';
import { soft } from '../kit/buildings.ts';
import { PAINT, bar, bulb, lathe, planks, railings, rounded, tube } from '../kit/fairground.ts';
import {
  LYING,
  TURN,
  around,
  bulbLine,
  chair,
  plot,
  put,
  round,
  shadedApart,
  stairs,
  star,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/** As in the Ride's definition: the axle, the arms, and how far apart they are. */
const AXLE = 9.8;
const ARM = 7.5;
const SUN = 3.4;
const SIDE = 1.72;
const LEG = 2.7;
const DECK = 1.05;
const NIGHT = '#22365f';
const DUSK = '#35508a';
const MOON = '#f1ecd6';
const SUNNY = '#ffc02e';

/** The two curves of a crescent moon, both parts of ellipses. */
const OUTER = { wide: 2.9, high: 2, middle: 0.95 };
const INNER = { wide: 2.72, high: 1.75, middle: 1.95 };
const below = ({ wide, high, middle }: typeof OUTER, x: number): number =>
  middle - high * Math.sqrt(Math.max(0, 1 - (x / wide) ** 2));

/** Half the width at which the two curves meet, which is where the horns end. */
const HORN = (() => {
  let x = 0;
  while (x < INNER.wide - 0.01 && below(INNER, x) > below(OUTER, x)) x += 0.01;
  return x;
})();

function crescent(thick: number, detail: Detail, inset = 0): BufferGeometry {
  const steps = pick(detail, 34, 16, 8);
  const shape = new Shape();
  const half = HORN * (1 - inset * 0.6);
  for (let index = 0; index <= steps; index++) {
    const x = -half + (2 * half * index) / steps;
    const y = below(OUTER, x) + inset;
    if (index === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let index = steps - 1; index > 0; index--) {
    const x = -half + (2 * half * index) / steps;
    shape.lineTo(x, Math.max(below(OUTER, x) + inset, below(INNER, x) - inset));
  }
  shape.closePath();
  return new ExtrudeGeometry(shape, {
    depth: thick,
    bevelEnabled: false,
    curveSegments: 1,
  }).translate(0, 0, -thick / 2);
}

/** A cloud of plaster, with a flat bottom. */
function cloud(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  for (const [dx, dy, dz, scale] of [
    [0, 0.28, 0, 0.62],
    [0.6, 0.18, 0.1, 0.46],
    [-0.58, 0.2, 0.06, 0.5],
    [0.24, 0.16, 0.36, 0.42],
    [-0.26, 0.15, -0.32, 0.42],
    [1.0, 0.08, 0, 0.28],
    [-1.02, 0.08, 0, 0.3],
  ] as const) {
    if (detail === 2 && scale < 0.45) continue;
    part.add('matte', new SphereGeometry(scale, pick(detail, 14, 9, 6), pick(detail, 9, 6, 4)), {
      at: [x + dx * size, y + dy * size, z + dz * size],
      size,
      colour: '#eef1f7',
    });
  }
}

/** A tapering pillar in steps, like the front of an old picture house. */
function pylon(part: Part, x: number, z: number, detail: Detail): void {
  let y = 0.06;
  for (const [index, [wide, high]] of (
    [
      [1.5, 0.5],
      [1.15, 1.7],
      [0.85, 1.3],
      [0.55, 0.9],
    ] as const
  ).entries()) {
    part.add('gloss', soft([wide, high, wide], 0.03, detail), {
      at: [x, y + high / 2, z],
      colour: index % 2 ? DUSK : NIGHT,
    });
    part.add('gold', soft([wide + 0.06, 0.07, wide + 0.06], 0.015, detail), {
      at: [x, y + high, z],
      colour: PAINT.gold,
    });
    if (detail < 2 && index > 0) {
      for (const turn of [0, 1, 2, 3]) {
        const [dx, , dz] = round((turn * Math.PI) / 2, wide / 2 + 0.01, 0);
        part.add('gold', soft([0.07, high - 0.3, 0.05], 0.015, detail), {
          at: [x + dx, y + high / 2, z + dz],
          turn: [0, (turn * Math.PI) / 2, 0],
          colour: PAINT.gold,
        });
      }
    }
    y += high;
  }
  part.add('bulb', star(5, 0.42, 0.18, 0.12), { at: [x, y + 0.46, z], colour: PAINT.bulb });
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 7, depth: 4, doors: [-3, 3], paving: '#3b4d78', edge: '#c3c9d8', paths: 0.4 },
    detail,
  );
  // A sunburst set into the paving, and stars all round it.
  part.add('gloss', star(20, 6.2, 3.1, 0.03), {
    at: [0, 0.09, -0.6],
    turn: LYING,
    size: [1, 0.72, 1],
    colour: '#d99f2b',
  });
  part.add('gloss', star(20, 3.4, 1.9, 0.03), {
    at: [0, 0.11, -0.6],
    turn: LYING,
    size: [1, 0.8, 1],
    colour: NIGHT,
  });
  if (detail < 2) {
    for (let index = 0; index < 34; index++) {
      const x = (((index * 0.618) % 1) - 0.5) * 18.6;
      const z = (((index * 0.414) % 1) - 0.5) * 9.8;
      if (Math.hypot(x, z / 0.72) < 6) continue;
      part.add('gloss', star(5, 0.2 + (index % 3) * 0.06, 0.1, 0.02), {
        at: [x, 0.09, z],
        turn: [Math.PI / 2, 0, index],
        colour: MOON,
      });
    }
  }
  // Four legs in a pair of tall letter As.
  for (const z of [-LEG, LEG]) {
    const outside = Math.sign(z);
    for (const side of [-1, 1]) {
      const foot: Point = [side * 4.6, 0.2, z];
      const top: Point = [side * 0.06, AXLE, z];
      bar(part, 'gloss', foot, top, 0.21, NIGHT, detail);
      part.add('matte', soft([1.1, 0.34, 0.9], 0.05, detail), {
        at: [foot[0], 0.2, z],
        colour: PAINT.concrete,
      });
      part.add('metal', new CylinderGeometry(0.34, 0.38, 0.14, pick(detail, 20, 10, 6)), {
        at: [foot[0], 0.42, z],
        colour: PAINT.steel,
      });
      const at = (share: number, out: number): Point => [
        foot[0] + (top[0] - foot[0]) * share,
        foot[1] + (top[1] - foot[1]) * share,
        z + outside * out,
      ];
      bulbLine(part, at(0.08, 0.22), at(0.93, 0.22), 28, 0.055, detail);
      if (detail < 2) {
        for (const share of [0.3, 0.56, 0.8]) {
          const [low, high] = [at(share - 0.008, 0), at(share + 0.008, 0)];
          bar(part, 'gold', low, high, 0.25, PAINT.gold, detail);
        }
      }
    }
    // Crossbars, set out in fans like the rays of a rising sun.
    for (const share of [0.42, 0.68]) {
      const x = 4.6 * (1 - share);
      const y = 0.2 + (AXLE - 0.2) * share;
      bar(part, 'gloss', [-x, y, z], [x, y, z], 0.11, NIGHT, detail);
      if (detail === 2) continue;
      const rays = share < 0.5 ? 5 : 3;
      for (let ray = 0; ray < rays; ray++) {
        const angle = ((ray + 0.5) / rays - 0.5) * 1.5;
        const reach = share < 0.5 ? 1.7 : 0.95;
        bar(
          part,
          'gold',
          [0, y, z],
          [Math.sin(angle) * reach, y + Math.cos(angle) * reach, z],
          0.035,
          PAINT.gold,
          detail,
        );
      }
    }
    // The bearings, dressed as stars.
    part.add('metal', new CylinderGeometry(0.46, 0.46, 0.5, pick(detail, 26, 14, 8)), {
      at: [0, AXLE, z],
      turn: LYING,
      colour: PAINT.steel,
    });
    part.add('gloss', star(16, 0.95, 0.62, 0.08), {
      at: [0, AXLE, z + outside * 0.3],
      colour: PAINT.gold,
    });
    part.add('bulb', star(5, 0.46, 0.2, 0.08), {
      at: [0, AXLE, z + outside * 0.38],
      colour: PAINT.bulb,
    });
  }
  // Ties along the ground keep each pair of legs apart.
  for (const side of [-1, 1]) {
    bar(part, 'gloss', [side * 4.6, 0.3, -LEG], [side * 4.6, 0.3, LEG], 0.12, NIGHT, detail);
  }

  // The deck to climb aboard from, with a high step beside the moon.
  for (const x of [-3, 3]) {
    stairs(part, { x, front: 5.35, back: 4.05, top: DECK, width: 1.5 }, PAINT.pine, detail);
  }
  planks(part, [0, DECK, 3.3], [7.8, 1.6], PAINT.pine, detail);
  part.add('gloss', soft([7.7, 0.78, 0.08], 0.03, detail), {
    at: [0, 0.56, 4.04],
    colour: NIGHT,
  });
  part.add('gloss', soft([7.7, 0.78, 0.08], 0.03, detail), {
    at: [0, 0.56, 2.56],
    colour: NIGHT,
  });
  bulbLine(part, [-2.1, 0.84, 4.11], [2.1, 0.84, 4.11], 18, 0.05, detail);
  if (detail < 2) {
    for (let index = 0; index < 5; index++) {
      part.add('gold', star(5, 0.2, 0.085, 0.04), {
        at: [-1.8 + index * 0.9, 0.48, 4.1],
        colour: PAINT.gold,
      });
    }
  }
  for (const x of [-1.2, 1.2]) {
    part.add('wood', rounded([1.5, 0.36, 0.42], 0.03, detail), {
      at: [x, DECK + 0.18, 2.72],
      colour: PAINT.pine,
    });
  }
  railings(
    part,
    [
      [
        [-2.2, DECK, 4.0],
        [2.2, DECK, 4.0],
      ],
      [
        [-3.85, DECK, 4.0],
        [-3.85, DECK, 3.1],
      ],
      [
        [3.85, DECK, 4.0],
        [3.85, DECK, 3.1],
      ],
    ],
    detail,
  );

  // Clouds round the feet of the machine, and pylons in the corners.
  for (const [x, z, size] of [
    [-5.9, -3.6, 1.25],
    [6.0, -3.5, 1.35],
    [-6.3, 3.7, 1.0],
    [6.4, 3.8, 1.05],
    [-2.6, -4.4, 0.95],
    [2.4, -4.5, 1.05],
  ] as const) {
    cloud(part, [x, 0.06, z], size, detail);
  }
  for (const x of [-9.1, 9.1]) for (const z of [-4.5, 4.5]) pylon(part, x, z, detail);
  return part;
}

/** A sun with a kind face on both sides, which balances the moon. */
function sunDisc(part: Part, y: number, detail: Detail): void {
  part.add(
    'gloss',
    lathe(
      [
        [0, -0.62],
        [0.7, -0.56],
        [1.02, -0.34],
        [1.12, 0],
        [1.02, 0.34],
        [0.7, 0.56],
        [0, 0.62],
      ],
      pick(detail, 40, 20, 10),
    ),
    { at: [0, y, 0], turn: LYING, colour: SUNNY },
  );
  part.add('gloss', star(16, 1.72, 1.08, 0.2), { at: [0, y, 0], colour: '#f2761f' });
  part.add('gold', star(16, 1.45, 1.05, 0.34), {
    at: [0, y, 0],
    turn: [0, 0, TURN / 32],
    colour: PAINT.gold,
  });
  if (detail === 2) return;
  for (const side of [-1, 1]) {
    const face = (x: number, up: number): Point => [
      x,
      y + up,
      side * (0.625 - 0.12 * Math.hypot(x, up) ** 2.4),
    ];
    // The sun hangs upside down while the moon is at the bottom, so its face is the other way up.
    for (const x of [-0.32, 0.32]) {
      part.add('gloss', new SphereGeometry(0.11, 14, 9), {
        at: face(x, 0.2),
        size: [1, 1.35, 0.45],
        colour: '#5a2a12',
      });
      part.add('gloss', new SphereGeometry(0.15, 14, 9), {
        at: face(x * 1.7, -0.12),
        size: [1, 0.8, 0.22],
        colour: '#ff8a4a',
      });
    }
    part.add(
      'gloss',
      tube(
        [-0.34, -0.18, 0, 0.18, 0.34].map((x) => face(x, -0.34 + x * x * 1.6)),
        0.045,
        detail,
      ),
      { colour: '#5a2a12' },
    );
    around(detail === 0 ? 16 : 8, (angle) =>
      bulb(part, [Math.sin(angle) * 1.24, y + Math.cos(angle) * 1.24, side * 0.21], 0.07, detail),
    );
  }
}

/** Two long arms with the sun between them at the top, and the axle through the middle. */
function swing(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    const z = side * SIDE;
    const profile = (from: number, to: number, wide: number, narrow: number) => {
      const shape = new Shape();
      shape.moveTo(-wide, from);
      shape.lineTo(wide, from);
      shape.lineTo(narrow, to);
      shape.lineTo(-narrow, to);
      shape.closePath();
      return new ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: false }).translate(0, 0, -0.1);
    };
    part.add('gloss', profile(-ARM, 0, 0.17, 0.34), { at: [0, 0, z], colour: '#f4f1e4' });
    part.add('gloss', profile(0, SUN, 0.34, 0.2), { at: [0, 0, z], colour: '#f4f1e4' });
    part.add('gloss', profile(-ARM + 0.6, -0.9, 0.08, 0.2), {
      at: [0, 0, z + side * 0.02],
      colour: DUSK,
    });
    bulbLine(part, [0, -ARM + 0.9, z + side * 0.13], [0, -0.9, z + side * 0.13], 26, 0.05, detail);
    part.add('metal', new CylinderGeometry(0.55, 0.55, 0.3, pick(detail, 28, 14, 8)), {
      at: [0, 0, z],
      turn: LYING,
      colour: PAINT.steel,
    });
    for (const [y, size] of [
      [SUN, 0.36],
      [-ARM, 0.3],
    ] as const) {
      part.add('gold', new CylinderGeometry(size, size, 0.28, pick(detail, 24, 12, 7)), {
        at: [0, y, z],
        turn: LYING,
        colour: PAINT.gold,
      });
    }
    bar(part, 'metal', [0, SUN, 0], [0, SUN, z], 0.16, PAINT.steel, detail);
  }
  part.add('metal', new CylinderGeometry(0.2, 0.2, LEG * 2, pick(detail, 20, 10, 6)), {
    turn: LYING,
    colour: PAINT.steel,
  });
  // Crossbars and wires between the arms, well above everybody's heads.
  const rungs = [-1.6, -3.1, -4.6];
  for (const y of rungs) bar(part, 'gold', [0, y, -SIDE], [0, y, SIDE], 0.075, PAINT.gold, detail);
  if (detail < 2) {
    [-0.1, ...rungs].slice(0, -1).forEach((y, index) => {
      const next = rungs[index] as number;
      bar(part, 'metal', [0, y, -SIDE], [0, next, SIDE], 0.022, PAINT.steel, detail);
      bar(part, 'metal', [0, y, SIDE], [0, next, -SIDE], 0.022, PAINT.steel, detail);
      part.add('bulb', star(5, 0.27, 0.12, 0.07), {
        at: [0, (y + next) / 2, 0],
        turn: [0, Math.PI / 2, 0],
        colour: PAINT.bulb,
      });
    });
  }
  sunDisc(part, SUN, detail);
  return part;
}

/** A crescent moon asleep on its back, with four rows of seats that face its two horns. */
function moon(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    const z = side * 1.44;
    part.add('gloss', crescent(0.12, detail), { at: [0, 0, z], colour: MOON });
    part.add('gloss', crescent(0.05, detail, 0.13), {
      at: [0, 0, z + side * 0.06],
      colour: '#dcd3b2',
    });
    if (detail === 2) continue;
    // Gold edges, and bulbs along the bottom one.
    const edge = (curve: typeof OUTER, x: number): Point => [x, below(curve, x), z];
    const across = Array.from({ length: 13 }, (_, index) => ((index - 6) / 6) * HORN);
    for (const curve of [OUTER, INNER]) {
      part.add(
        'gold',
        tube(
          across.map((x) => edge(curve, x)),
          0.05,
          detail,
        ),
        { colour: PAINT.gold },
      );
    }
    for (let index = 0; index < (detail === 0 ? 23 : 12); index++) {
      const x = ((index + 0.5) / (detail === 0 ? 23 : 12) - 0.5) * 2 * HORN * 0.96;
      bulb(part, [x, below(OUTER, x) + 0.09, z + side * 0.1], 0.05, detail);
    }
    // Craters, and a sleeping face.
    for (const [x, y, size] of [
      [-1.35, -0.02, 0.17],
      [1.5, 0.06, 0.2],
      [-1.95, 0.42, 0.12],
      [1.05, -0.38, 0.1],
      [2.05, 0.6, 0.1],
    ] as const) {
      part.add('gloss', new CylinderGeometry(size, size, 0.03, pick(detail, 20, 10, 6)), {
        at: [x, y, z + side * 0.095],
        turn: LYING,
        colour: '#c5b98f',
      });
    }
    const line = (points: readonly (readonly [number, number])[]) =>
      part.add(
        'gloss',
        tube(
          points.map(([x, y]) => [x, y, z + side * 0.1] as Point),
          0.026,
          detail,
        ),
        { colour: NIGHT },
      );
    for (const x of [-0.36, 0.36]) {
      line([
        [x - 0.17, -0.28],
        [x - 0.08, -0.35],
        [x + 0.08, -0.35],
        [x + 0.17, -0.28],
      ]);
      part.add('gloss', new SphereGeometry(0.1, 12, 7), {
        at: [x * 1.7, -0.5, z + side * 0.09],
        size: [1.1, 0.8, 0.2],
        colour: '#f0a58c',
      });
    }
    line([
      [-0.2, -0.6],
      [-0.09, -0.69],
      [0.09, -0.69],
      [0.2, -0.6],
    ]);
  }
  // The floor, and the round hull under it.
  part.box('wood', [4.2, 0.07, 2.84], { at: [0, -0.52, 0], colour: PAINT.pine, vary: 0.05 });
  const hull = new Shape();
  const steps = pick(detail, 24, 12, 6);
  for (let index = 0; index <= steps; index++) {
    const x = -2 + (4 * index) / steps;
    if (index === 0) hull.moveTo(x, below(OUTER, x) + 0.03);
    else hull.lineTo(x, below(OUTER, x) + 0.03);
  }
  hull.closePath();
  part.add(
    'gloss',
    new ExtrudeGeometry(hull, { depth: 2.8, bevelEnabled: false }).translate(0, 0, -1.4),
    { colour: DUSK },
  );
  // Rows of seats, back to back in the middle.
  for (const side of [-1, 1]) {
    for (const [row, x] of [0.42, 1.42].entries()) {
      for (let seat = 0; seat < 4; seat++) {
        put(
          part,
          chair(
            {
              shell: row ? '#7a4fa8' : DUSK,
              pad: MOON,
              trim: SUNNY,
              bar: 'harness',
              high: 1.0,
            },
            detail,
          ),
          [side * x, 0, (seat - 1.5) * 0.62],
          (-side * Math.PI) / 2,
        );
      }
      part.box('metal', [0.36, 0.36, 2.5], {
        at: [side * (x - 0.04), -0.32, 0],
        colour: PAINT.iron,
      });
    }
  }
  // A small star swings from the tip of each horn.
  if (detail < 2) {
    for (const side of [-1, 1]) {
      bar(
        part,
        'gold',
        [side * HORN * 0.985, below(OUTER, HORN * 0.985), -1.44],
        [side * HORN * 0.985, below(OUTER, HORN * 0.985), 1.44],
        0.05,
        PAINT.gold,
        detail,
      );
      for (const z of [-0.95, 0, 0.95]) {
        part.add('bulb', star(5, 0.17, 0.075, 0.06), {
          at: [side * HORN * 0.985, below(OUTER, HORN * 0.985) + 0.2, z],
          turn: [0, Math.PI / 2, 0],
          colour: PAINT.bulb,
        });
      }
    }
  }
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  swing: swing(detail),
  moon: moon(detail),
})) satisfies ModelSource;
