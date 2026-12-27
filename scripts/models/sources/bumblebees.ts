import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, bar, bulb, lathe, rounded, sheet, tube } from '../kit/fairground.ts';
import {
  TURN,
  around,
  bulbRing,
  bush,
  leafBlade,
  plot,
  round,
  shadedApart,
  stairs,
} from '../kit/machines.ts';
import type { Point } from '../kit/machines.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { ball, blend, carve, egg, sculpt, slab } from '../kit/sculpt.ts';

/** As in the Ride's definition: the lawn, the hinges, and the length of an arm. */
const FLOOR = 0.3;
const HUB = { radius: 0.95, height: 1.7 };
const ARM = 2.9;
const HONEY = '#f0a81e';
const STRAW = '#dcae5c';
const DARK = '#2b2320';
const STALK = '#5b9a43';

/** A daisy as tall as a lamp post, with a face that glows. */
function daisy(
  part: Part,
  at: Point,
  high: number,
  face: number,
  petal: string,
  detail: Detail,
): void {
  const lean = 0.18;
  const [fx, , fz] = round(face, 1, 0);
  const top: Point = [at[0] + fx * high * lean, at[1] + high, at[2] + fz * high * lean];
  part.add(
    'leaf',
    sweep({
      path: [at, [at[0], at[1] + high * 0.5, at[2]], top],
      rows: pick(detail, 16, 8, 3),
      sides: pick(detail, 10, 7, 4),
      radius: () => 0.065,
    }),
    { colour: STALK },
  );
  const head = new Part();
  around(detail === 2 ? 7 : 13, (angle) => {
    const own = new SphereGeometry(0.5, pick(detail, 9, 6, 4), pick(detail, 6, 4, 3));
    own.translate(0, 0.5, 0);
    head.join(
      new Part().add('gloss', own, { at: [0, 0.2, 0], size: [0.26, 0.62, 0.07], colour: petal }),
      { turn: [0, 0, angle] },
    );
  });
  head.add('bulb', new SphereGeometry(0.27, pick(detail, 18, 10, 6), pick(detail, 12, 7, 4)), {
    at: [0, 0, 0.03],
    size: [1, 1, 0.45],
    colour: '#ffc845',
  });
  part.join(head, { at: top, turn: [-0.25, face, 0] });
  for (const side of [-1, 1]) {
    leafBlade(
      part,
      { long: 0.85, wide: 0.36, rise: 0.35, droop: 0.3, colour: '#6bab4c', vein: '#a8d177' },
      detail,
      { at: [at[0], at[1] + high * 0.3, at[2]], turn: [0, face + side * 1.2, 0] },
    );
  }
}

/** The hive: coils of straw, with a door, a honey pot roof and drips. */
function hive(part: Part, detail: Detail): void {
  // A flower pot holds the machinery, below the arms.
  const sides = pick(detail, 40, 20, 10);
  part.add(
    'matte',
    lathe(
      [
        [1.0, FLOOR],
        [1.28, 1.02],
        [1.38, 1.04],
        [1.4, 1.26],
        [1.3, 1.3],
        [0, 1.3],
      ],
      sides,
    ),
    { colour: '#c56f45' },
  );
  part.add('metal', new CylinderGeometry(0.55, 0.55, 1.3, pick(detail, 20, 10, 6)), {
    at: [0, 1.8, 0],
    colour: PAINT.iron,
  });
  const coils = pick(detail, 13, 9, 1);
  const bottom = 2.35;
  const outline = (share: number) => 1.32 * Math.sqrt(Math.max(0.02, 1 - share ** 2.3)) + 0.05;
  if (detail === 2) {
    part.add(
      'matte',
      lathe(
        [0, 0.2, 0.4, 0.6, 0.8, 1].map((share) => [outline(share), bottom + share * 2.7] as const),
        10,
      ),
      { colour: STRAW },
    );
  }
  for (let coil = 0; coil < coils && detail < 2; coil++) {
    const share = (coil + 0.3) / coils;
    part.add(
      'matte',
      new TorusGeometry(outline(share), 0.145, pick(detail, 9, 6, 4), pick(detail, 48, 24, 10)),
      {
        at: [0, bottom + share * 2.7, 0],
        turn: [Math.PI / 2, 0, 0],
        colour: coil % 2 ? STRAW : '#cf9d4b',
      },
    );
  }
  part.add('matte', new CylinderGeometry(1.25, 1.25, 0.12, sides), {
    at: [0, bottom - 0.08, 0],
    colour: '#a9793a',
  });
  // Honey runs down from the top.
  part.add(
    'gloss',
    lathe(
      [
        [0.92, bottom + 2.15],
        [0.86, bottom + 2.42],
        [0.62, bottom + 2.72],
        [0.3, bottom + 2.9],
        [0, bottom + 2.95],
      ],
      sides,
    ),
    { colour: HONEY },
  );
  around(9, (angle, index) => {
    const long = 0.35 + ((index * 7) % 5) * 0.16;
    const from = bottom + 2.3;
    const path = [0, 0.5, 1].map((share): Point => {
      const y = from - share * long;
      return round(angle, outline(Math.min(0.98, (y - bottom) / 2.7)) + 0.13, y);
    });
    part.add('gloss', tube(path, 0.1, detail), { colour: HONEY });
    part.add('gloss', new SphereGeometry(0.125, pick(detail, 12, 7, 5), pick(detail, 9, 5, 4)), {
      at: path[2] as Point,
      size: [1, 1.25, 1],
      colour: HONEY,
    });
  });
  if (detail < 2) {
    // A round door with a lantern-lit window on each side of the hive.
    for (const face of [0, TURN / 4, TURN / 2, (TURN * 3) / 4]) {
      const at = round(face, 1.42, bottom + 0.72);
      const door = new Part();
      door.add('gold', new TorusGeometry(0.4, 0.05, 8, 28), {
        at: [0, 0, 0.06],
        colour: PAINT.gold,
      });
      door.add('bulb', new CylinderGeometry(0.33, 0.33, 0.06, 28), {
        at: [0, 0, 0.05],
        turn: [Math.PI / 2, 0, 0],
        colour: '#ffd27a',
      });
      door.add('gloss', rounded([0.05, 0.62, 0.05], 0.02, 1), {
        at: [0, 0, 0.1],
        colour: PAINT.gold,
      });
      door.add('gloss', rounded([0.62, 0.05, 0.05], 0.02, 1), {
        at: [0, 0, 0.1],
        colour: PAINT.gold,
      });
      part.join(door, { at, turn: [0, face, 0] });
    }
  }
  bulbRing(part, 1.5, bottom + 0.02, 26, 0.05, detail);
  // The queen on the top of her hive.
  const queen = new Part();
  queen.join(beeBody(detail, false), { size: 0.62 });
  for (const side of [-1, 1]) {
    queen.join(wing(side, detail), {
      at: [side * 0.1, 0.62, 0.32],
      turn: [0, 0, side * 0.2],
      size: 0.75,
    });
  }
  queen.add(
    'gold',
    lathe(
      [
        [0.13, 0],
        [0.16, 0.14],
        [0.11, 0.09],
        [0, 0.08],
      ],
      10,
    ),
    {
      at: [0, 0.645, -0.38],
      colour: PAINT.gold,
    },
  );
  part.join(queen, { at: [0, bottom + 2.75, 0], turn: [-0.15, Math.PI - 0.4, 0] });
}

function base(detail: Detail): Part {
  const part = new Part();
  plot(
    part,
    { width: 4, depth: 4, doors: [-1.5, 1.5], paving: '#86b45c', edge: '#e8dcb8', paths: 0.8 },
    detail,
  );
  // The floor is a slab of honeycomb.
  part.add('gloss', new CylinderGeometry(5.0, 5.08, FLOOR - 0.03, pick(detail, 56, 28, 12)), {
    at: [0, FLOOR / 2, 0],
    colour: '#c9851f',
  });
  if (detail < 2) {
    const size = detail === 0 ? 0.42 : 0.62;
    const reach = Math.ceil(5 / size);
    for (let row = -reach; row <= reach; row++) {
      for (let column = -reach; column <= reach; column++) {
        const x = (column + (row % 2 ? 0.5 : 0)) * size * 1.74;
        const z = row * size * 1.505;
        const away = Math.hypot(x, z);
        if (away > 4.96 - size || away < 0.9) continue;
        const tone = Math.abs(row * 7 + column * 3) % 5;
        part.add('gloss', new CylinderGeometry(size * 0.93, size * 0.93, 0.05, 6), {
          at: [x, FLOOR - 0.02, z],
          colour: tone === 0 ? '#ffd45e' : tone < 3 ? '#f4b93a' : '#eda72a',
        });
      }
    }
  }
  bulbRing(part, 5.05, FLOOR - 0.06, 48, 0.045, detail);
  hive(part, detail);
  for (const x of [-1.5, 1.5]) {
    stairs(part, { x, front: 5.5, back: 4.6, top: FLOOR }, PAINT.oak, detail);
  }
  daisy(part, [-5.1, 0.05, -5.1], 3.2, 0.75, PAINT.white, detail);
  daisy(part, [5.1, 0.05, -5.1], 3.7, -0.75, '#f6a8bf', detail);
  daisy(part, [5.15, 0.05, 4.7], 2.4, -2.4, PAINT.white, detail);
  daisy(part, [-5.2, 0.05, 4.4], 2.7, 2.3, '#f3d04c', detail);
  daisy(part, [-4.2, 0.05, -5.3], 2.1, 0.5, '#c79be0', detail);
  daisy(part, [5.3, 0.05, -4.0], 2.2, -1, '#ef8a5a', detail);
  bush(part, [-5.2, 0.05, -3.8], 0.6, '#4c8a3c', detail, '#f6a8bf');
  bush(part, [4.1, 0.05, -5.3], 0.6, '#4c8a3c', detail, PAINT.yellow);
  bush(part, [4.3, 0.05, 5.2], 0.5, '#4c8a3c', detail, '#c79be0');
  // A jar of honey with a dipper in it.
  const jar = pick(detail, 28, 14, 8);
  part.add(
    'gloss',
    lathe(
      [
        [0.4, 0],
        [0.52, 0.1],
        [0.55, 0.5],
        [0.44, 0.78],
        [0.4, 0.82],
      ],
      jar,
    ),
    { at: [-4.4, 0.08, 5.05], colour: HONEY },
  );
  part.add('cloth', new CylinderGeometry(0.48, 0.5, 0.12, jar), {
    at: [-4.4, 0.95, 5.05],
    colour: PAINT.red,
  });
  part.add('gloss', rounded([0.62, 0.32, 0.04], 0.02, detail), {
    at: [-4.4, 0.46, 5.6],
    turn: [0.02, 0, 0],
    colour: PAINT.cream,
  });
  return part;
}

/** A ring of petals that turns under the hive and holds the arms. */
function hub(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    lathe(
      [
        [0.6, HUB.height - 0.28],
        [0.86, HUB.height - 0.22],
        [0.9, HUB.height + 0.2],
        [0.62, HUB.height + 0.27],
      ],
      pick(detail, 32, 16, 8),
    ),
    { colour: STALK },
  );
  around(16, (angle, index) => {
    if (index % 2 === 0) return;
    const petal = new SphereGeometry(0.5, pick(detail, 10, 7, 4), pick(detail, 7, 5, 3));
    part.add('gloss', petal, {
      at: round(angle, 0.98, HUB.height + 0.02),
      turn: [0, angle, 0],
      size: [0.36, 0.56, 0.24],
      colour: index % 4 === 1 ? '#f6a8bf' : PAINT.white,
    });
  });
  bulbRing(part, 0.9, HUB.height + 0.24, 16, 0.04, detail);
  return part;
}

/** Each arm is a green stem with two leaves. */
function arm(detail: Detail): Part {
  const part = new Part();
  part.add(
    'leaf',
    sweep({
      path: [
        [0, 0, 0.02],
        [0, 0.02, -ARM * 0.35],
        [0, 0.02, -ARM * 0.7],
        [0, 0, -ARM],
      ],
      rows: pick(detail, 16, 8, 3),
      sides: pick(detail, 12, 8, 5),
      radius: (along) => 0.09 - along * 0.02,
    }),
    { colour: STALK },
  );
  for (const [z, turn, size] of [
    [-0.7, 0.9, 0.55],
    [-1.35, -0.9, 0.5],
  ] as const) {
    leafBlade(
      part,
      { long: size, wide: 0.26, rise: 0.12, droop: 0.1, colour: '#6bab4c', vein: '#a8d177' },
      detail === 0 ? 1 : 2,
      { at: [0, 0.05, z], turn: [0, turn, 0] },
    );
  }
  part.add('gold', new SphereGeometry(0.1, pick(detail, 12, 8, 5), pick(detail, 9, 6, 4)), {
    at: [0, 0, -ARM],
    colour: PAINT.gold,
  });
  if (detail === 0)
    for (let light = 0; light < 6; light++) bulb(part, [0, 0.1, -0.35 - light * 0.36], 0.03, 1);
  return part;
}

/** A round, furry body in stripes, which faces -Z. A car has room inside for two. */
function beeBody(detail: Detail, seats: boolean): Part {
  const part = new Part();
  const body = blend(
    0.1,
    egg([0, 0.62, 0.16], [0.62, 0.46, 0.8]),
    // Room for two pairs of legs.
    egg([0, 0.55, -0.36], [0.64, 0.42, 0.5]),
    ball([0, 0.72, -0.62], 0.36),
    egg([0, 0.6, 0.86], [0.13, 0.12, 0.2]),
  );
  // Tiny ripples in the surface look like fur.
  const furry = (x: number, y: number, z: number) =>
    body(x, y, z) +
    (detail === 0 ? 0.003 * Math.sin(x * 34) * Math.sin(y * 31) * Math.sin(z * 33) : 0);
  const hollow = seats ? carve(0.03, furry, slab([0, 1.1, 0.06], [0.5, 0.44, 0.34], 0.12)) : furry;
  part.add(
    'cloth',
    sculpt(
      hollow,
      [-0.72, 0.1, -1.05],
      [0.72, 1.18, 1.08],
      pick(detail, 0.045, 0.075, 0.13),
      (x, y, z) => {
        if (seats && Math.abs(x) < 0.47 && Math.abs(z - 0.06) < 0.31 && y < 0.9 && y > 0.5)
          return '#7a4d28';
        if (z > 0.9) return DARK;
        if (z < -0.4) return '#ffc93d';
        return Math.floor((z + 0.4) / 0.24) % 2 ? '#ffc93d' : DARK;
      },
    ),
  );
  for (const side of [-1, 1]) {
    part.add('gloss', new SphereGeometry(0.105, pick(detail, 16, 9, 6), pick(detail, 12, 7, 4)), {
      at: [side * 0.165, 0.82, -0.88],
      size: [0.9, 1.15, 0.7],
      colour: PAINT.white,
    });
    part.add('gloss', new SphereGeometry(0.06, pick(detail, 12, 7, 5), pick(detail, 9, 6, 4)), {
      at: [side * 0.155, 0.82, -0.945],
      size: [0.9, 1.15, 0.6],
      colour: DARK,
    });
    if (detail === 2) continue;
    part.add('gloss', new SphereGeometry(0.018, 7, 5), {
      at: [side * 0.155 + 0.02, 0.85, -0.98],
      colour: PAINT.white,
    });
    part.add(
      'gloss',
      tube(
        [
          [side * 0.12, 1.03, -0.66],
          [side * 0.17, 1.2, -0.74],
          [side * 0.24, 1.27, -0.88],
        ],
        0.02,
        1,
      ),
      { colour: DARK },
    );
    part.add('gloss', new SphereGeometry(0.05, 10, 7), {
      at: [side * 0.245, 1.275, -0.89],
      colour: DARK,
    });
    part.add('gloss', new SphereGeometry(0.055, 9, 6), {
      at: [side * 0.25, 0.68, -0.87],
      size: [1, 0.7, 0.5],
      colour: '#f08a6a',
    });
    // Little legs, tucked up.
    for (const z of [-0.25, 0.1, 0.42]) {
      part.add(
        'gloss',
        tube(
          [
            [side * 0.3, 0.3, z],
            [side * 0.42, 0.16, z + 0.02],
            [side * 0.36, 0.08, z + 0.06],
          ],
          0.028,
          2,
        ),
        { colour: DARK },
      );
    }
  }
  if (detail < 2) {
    part.add(
      'gloss',
      tube(
        [-0.11, -0.055, 0, 0.055, 0.11].map((x): Point => [
          x,
          0.62 + x * x * 4,
          -0.965 + x * x * 1.2,
        ]),
        0.014,
        1,
      ),
      { colour: DARK },
    );
  }
  return part;
}

function car(blanket: string, detail: Detail): Part {
  const part = beeBody(detail, true);
  bar(part, 'metal', [0, 0, 0], [0, 0.3, 0], 0.07, PAINT.steel, detail);
  part.add('cloth', rounded([0.92, 0.1, 0.36], 0.04, detail), {
    at: [0, 0.69, 0.08],
    colour: blanket,
  });
  part.add('cloth', rounded([0.96, 0.56, 0.1], 0.045, detail), {
    at: [0, 1.0, 0.32],
    turn: [0.1, 0, 0],
    colour: blanket,
  });
  if (detail === 2) return part;
  // A padded rim, and the bar that the lever is on.
  const rim = Array.from({ length: 20 }, (_, index): Point => {
    const [x, , z] = round((index / 20) * TURN, 1, 0);
    const square = (value: number) => Math.sign(value) * Math.abs(value) ** 0.6;
    return [square(x) * 0.49, 0.985 - Math.abs(square(x)) * 0.1, 0.05 + square(z) * 0.33];
  });
  part.add('cloth', tube(rim, 0.036, 1, true), { colour: blanket });
  part.add(
    'metal',
    tube(
      [
        [-0.5, 0.96, -0.12],
        [-0.3, 1.09, -0.26],
        [0.3, 1.09, -0.26],
        [0.5, 0.96, -0.12],
      ],
      0.022,
      detail,
    ),
    { colour: PAINT.steel },
  );
  bar(part, 'metal', [0, 0.95, -0.28], [0, 1.25, -0.3], 0.016, PAINT.steel, detail);
  part.add('gloss', new SphereGeometry(0.045, 10, 8), { at: [0, 1.27, -0.3], colour: PAINT.red });
  return part;
}

/** A clear, veined wing that stands up and back from a shoulder. */
function wing(side: number, detail: Detail): Part {
  const part = new Part();
  for (const [long, wide, back, out] of [
    [0.82, 0.42, 0.1, 0.5],
    [0.55, 0.32, 0.34, 0.42],
  ] as const) {
    const at = (u: number, v: number): Point => {
      const half = wide * 0.5 * Math.sin(Math.PI * Math.min(1, v * 0.94 + 0.06) ** 0.8) ** 0.7;
      const up = v * long;
      return [side * up * out, up * 0.82, back * v + (u * 2 - 1) * half + v * 0.12];
    };
    for (const flip of [false, true]) {
      part.add('gloss', sheet(pick(detail, 6, 4, 2), pick(detail, 12, 6, 3), at, flip), {
        colour: '#dff1f7',
      });
    }
    if (detail === 2) continue;
    const edge = [
      ...Array.from({ length: 9 }, (_, index) => at(0, index / 8)),
      ...Array.from({ length: 9 }, (_, index) => at(1, 1 - index / 8)),
    ];
    part.add('gloss', tube(edge, 0.012, 2), { colour: '#6b8c99' });
    part.add('gloss', tube([at(0.5, 0), at(0.55, 0.5), at(0.4, 0.92)], 0.01, 1), {
      colour: '#6b8c99',
    });
  }
  return part;
}

export default shadedApart((detail) => ({
  static: base(detail),
  hub: hub(detail),
  arm: arm(detail),
  'car-0': car(PAINT.red, detail),
  'car-1': car(PAINT.teal, detail),
  'wing-left': wing(-1, detail),
  'wing-right': wing(1, detail),
})) satisfies ModelSource;
