import { CircleGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import definition from '../../../src/simulation/content/rides/hover-pucks.json' with { type: 'json' };
import { courseOf } from '../../../src/simulation/rides/course.ts';
import { PAINT, archway, bar, lathe, rounded, tube } from '../kit/fairground.ts';
import { digit, edgeOf, kerbs, truss } from '../kit/explore-drive.ts';
import type { Flat, Point } from '../kit/explore-drive.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { lettering } from '../kit/round.ts';
import { ball, blend, carve, limb, sculpt, slab } from '../kit/sculpt.ts';
import { frontRuns } from '../kit/station.ts';

const { ground, floor: FLOOR } = definition.motion;
const { halfWidth: W, halfDepth: D } = ground;
const SIZE: Flat = [11.7, 7.2];
const WAYS = [-4.5, 4.5] as const;
const edge = courseOf(edgeOf(ground));
const NAVY = '#1c2350';
const DEEP = '#2b3478';
const CYAN = '#38e1ff';
const PINK = '#ff4fa0';
const LIME = '#9dff5a';
const TABLE = '#eaf3fb';

/** A line of light on the table, or anywhere flat. */
const line = (part: Part, [x, y, z]: Point, [wide, deep]: Flat, colour: string) =>
  part.box('glow', [wide, 0.014, deep], { at: [x, y, z], colour }, 99);

const hoopOn = (
  part: Part,
  [x, y, z]: Point,
  radius: number,
  thick: number,
  colour: string,
  detail: Detail,
  arc = Math.PI * 2,
  turn = 0,
) =>
  part.add(
    'glow',
    new TorusGeometry(radius, thick, pick(detail, 6, 4, 3), pick(detail, 48, 24, 12), arc),
    {
      at: [x, y, z],
      turn: [-Math.PI / 2, 0, turn],
      size: [1, 1, 0.3],
      colour,
    },
  );

function table(detail: Detail): Part {
  const part = new Part();
  part.box(
    'matte',
    [SIZE[0] * 2, 0.08, SIZE[1] * 2],
    { at: [0, 0.04, 0], colour: '#39406f', vary: 0.02 },
    pick(detail, 2, 4, 12),
  );
  // The table: a smooth white top with rows of little holes that the air comes out of.
  part.add('gloss', rounded([W * 2 + 0.5, 0.34, D * 2 + 0.5], 0.12, detail), {
    at: [0, FLOOR - 0.17, 0],
    colour: (x) => (x < 0 ? '#fdeef4' : TABLE),
  });
  if (detail < 2) {
    const every = pick(detail, 0.62, 1.24, 0);
    for (let x = -W + 0.5; x < W - 0.3; x += every)
      for (let z = -D + 0.4; z < D - 0.2; z += every)
        part.add('matte', new CircleGeometry(0.045, pick(detail, 6, 4, 3)), {
          at: [x, FLOOR + 0.004, z],
          turn: [-Math.PI / 2, 0, 0],
          colour: '#8d9ac0',
        });
  }
  const y = FLOOR + 0.007;
  line(part, [0, y, 0], [0.13, D * 2 - 0.1], '#a56bff');
  hoopOn(part, [0, y, 0], 1.7, 0.07, '#a56bff', detail);
  part.add('glow', new CylinderGeometry(0.2, 0.2, 0.014, pick(detail, 20, 12, 7)), {
    at: [0, y, 0],
    colour: '#a56bff',
  });
  for (const side of [-1, 1]) {
    const colour = side < 0 ? PINK : CYAN;
    line(part, [side * 3.6, y, 0], [0.09, D * 2 - 0.1], colour);
    hoopOn(
      part,
      [side * (W - 0.05), y, 0],
      2.2,
      0.06,
      colour,
      detail,
      Math.PI,
      (side * Math.PI) / 2,
    );
    for (const z of [-2.7, 2.7]) hoopOn(part, [side * 6.1, y, z], 0.9, 0.045, colour, detail);
  }
  // Bumpers all round, with a line of light along the top.
  const bumper = (
    outline: Flat[],
    material: 'gloss' | 'glow',
    colours: [string, string],
    raise = 0,
  ) =>
    kerbs(
      part,
      edge,
      {
        outline: outline.map(([a, b]): Flat => [a, b + FLOOR + raise]),
        side: 1,
        long: 1.2,
        colours,
        material,
        vary: 0,
      },
      detail,
    );
  bumper(
    [
      [0.02, -0.1],
      [-0.02, 0.12],
      [0.06, 0.25],
      [0.24, 0.29],
      [0.42, 0.25],
      [0.5, 0.12],
      [0.5, -0.36],
    ],
    'gloss',
    [DEEP, NAVY],
  );
  bumper(
    [
      [0.17, 0.27],
      [0.18, 0.325],
      [0.3, 0.325],
      [0.31, 0.27],
    ],
    'glow',
    [LIME, LIME],
  );
  // The goals: an arch of light at each end, with a dark mouth.
  for (const side of [-1, 1]) {
    const colour = side < 0 ? PINK : CYAN;
    const x = side * (W + 0.24);
    part.add('matte', rounded([0.62, 0.42, 3.2], 0.05, detail), {
      at: [x, FLOOR + 0.18, 0],
      colour: '#0e1230',
    });
    part.add(
      'glow',
      tube(
        [
          [x, FLOOR, -1.7],
          [x, FLOOR + 0.5, -1.7],
          [x, FLOOR + 0.62, -1.5],
          [x, FLOOR + 0.62, 1.5],
          [x, FLOOR + 0.5, 1.7],
          [x, FLOOR, 1.7],
        ],
        0.07,
        detail,
      ),
      { colour },
    );
    // The runway that the giant's striker slides along.
    part.add('gloss', rounded([2.0, 0.32, 9.2], 0.1, detail), {
      at: [side * 10.45, 0.22, -0.4],
      colour: DEEP,
    });
    for (const dx of [-0.85, 0.85])
      line(part, [side * 10.45 + dx, 0.388, -0.4], [0.07, 8.8], colour);
  }
  // Decks in front, with lights set into the edge.
  part.add('gloss', rounded([20.8, 0.3, 1.5], 0.06, detail), { at: [0, 0.18, 5.9], colour: DEEP });
  line(part, [0, 0.337, 6.5], [20.4, 0.07], LIME);
  for (const x of WAYS) {
    part.add('gloss', rounded([1.9, 0.18, 0.5], 0.04, detail), {
      at: [x, 0.13, 6.85],
      colour: '#46509a',
    });
    line(part, [x, 0.227, 7.02], [1.7, 0.05], LIME);
  }
  // The scoreboard on its two trusses.
  for (const x of [-7.6, 7.6]) {
    part.join(truss(6.6, 0.55, '#cfd6e6', detail, { thick: 0.045, every: 0.8 }), {
      at: [x, 0.05, -6.2],
    });
    part.box('matte', [1.1, 0.3, 1.1], { at: [x, 0.18, -6.2], colour: NAVY });
    for (const tilt of [-0.35, 0.35]) {
      bar(part, 'metal', [x + tilt, 6.65, -6.2], [x + tilt * 1.4, 7.0, -5.8], 0.05, PAINT.iron, 2);
      part.add('bulb', new SphereGeometry(0.17, pick(detail, 12, 8, 5), pick(detail, 8, 6, 4)), {
        at: [x + tilt * 1.4, 7.0, -5.75],
        colour: '#ffffff',
      });
    }
  }
  part.join(truss(15.2, 0.5, '#cfd6e6', detail, { thick: 0.045, every: 0.8 }), {
    at: [-7.6, 6.4, -6.2],
    turn: [0, 0, -Math.PI / 2],
  });
  part.add('gloss', rounded([12.4, 3.0, 0.4], 0.14, detail), { at: [0, 4.7, -6.2], colour: NAVY });
  part.add('gloss', rounded([12.0, 2.6, 0.4], 0.1, detail), {
    at: [0, 4.7, -6.16],
    colour: '#141a40',
  });
  for (const [dx, colour] of [
    [-1, PINK],
    [1, CYAN],
  ] as const)
    part.add(
      'glow',
      tube(
        [
          [0, 6.1, -5.96],
          [dx * 5.9, 6.1, -5.96],
          [dx * 6.08, 5.95, -5.96],
          [dx * 6.08, 3.45, -5.96],
          [dx * 5.9, 3.3, -5.96],
          [0, 3.3, -5.96],
        ],
        0.055,
        detail,
      ),
      { colour },
    );
  lettering(
    part,
    'HOVER PUCKS',
    { at: [0, 5.35, -5.9], height: 0.85, colour: '#f4fbff', material: 'glow' },
    detail,
  );
  lettering(
    part,
    'HOVER PUCKS',
    { at: [0, 5.35, -6.46], turn: Math.PI, height: 0.6, colour: '#f4fbff', material: 'glow' },
    detail,
  );
  digit(part, 3, [-3.4, 4.08, -5.93], 0.95, PINK);
  digit(part, 2, [3.4, 4.08, -5.93], 0.95, CYAN);
  // Between the scores, a puck streaks along with three lines behind it.
  part.add('glow', new CylinderGeometry(0.4, 0.4, 0.07, pick(detail, 28, 16, 9)), {
    at: [0.75, 4.08, -5.93],
    turn: [Math.PI / 2, 0, 0],
    colour: LIME,
  });
  part.add('gloss', new CylinderGeometry(0.26, 0.26, 0.09, pick(detail, 24, 14, 8)), {
    at: [0.75, 4.08, -5.92],
    turn: [Math.PI / 2, 0, 0],
    colour: '#141a40',
  });
  for (const [index, long] of [1.1, 1.6, 1.1].entries())
    part.box(
      'glow',
      [long, 0.08, 0.05],
      { at: [0.15 - long / 2, 3.83 + index * 0.25, -5.93], colour: LIME },
      99,
    );
  part.add('gloss', rounded([11.4, 0.5, 0.1], 0.04, detail), { at: [0, 4.7, -6.43], colour: DEEP });
  // Rails of steel and glass in front and round the back.
  const runs: Flat[][] = [
    ...frontRuns(SIZE[0], SIZE[1], WAYS, 0.95),
    [SIZE, [SIZE[0], -SIZE[1]], [-SIZE[0], -SIZE[1]], [-SIZE[0], SIZE[1]]],
  ];
  for (const run of runs)
    run.slice(1).forEach((end, index) => {
      const start = run[index] as Flat;
      const [dx, dz] = [end[0] - start[0], end[1] - start[1]];
      const long = Math.hypot(dx, dz);
      const turn = Math.atan2(-dz, dx);
      const at = (share: number, height: number): Point => [
        start[0] + dx * share,
        height,
        start[1] + dz * share,
      ];
      bar(part, 'metal', at(0, 0.95), at(1, 0.95), 0.045, '#cfd6e6', detail === 0 ? 1 : 2);
      const count = Math.max(1, Math.round(long / pick(detail, 1.7, 1.7, 5)));
      for (let post = 0; post <= count; post++)
        bar(part, 'metal', at(post / count, 0), at(post / count, 0.95), 0.04, '#cfd6e6', 2);
      for (let pane = 0; pane < count; pane++) {
        const wide = long / count - 0.2;
        if (wide < 0.2) continue;
        part.box(
          'glass',
          [wide, 0.6, 0.03],
          { at: at((pane + 0.5) / count, 0.52), turn: [0, turn, 0], colour: '#8fd6f2' },
          99,
        );
        if (detail < 2)
          part.box(
            'glow',
            [wide, 0.035, 0.035],
            {
              at: at((pane + 0.5) / count, 0.19),
              turn: [0, turn, 0],
              colour: pane % 2 ? PINK : CYAN,
            },
            99,
          );
      }
    });
  WAYS.forEach((x, index) => archway(part, [x, 0, SIZE[1]], index === 0, detail));
  return part;
}

/** A giant's gloved hand that holds a striker. Its wrist is towards +Z and the striker's middle is at the origin. */
function hand(colour: string, light: string, detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 36, 20, 10);
  part.add(
    'gloss',
    lathe(
      [
        [0, 0],
        [0.86, 0],
        [0.92, 0.05],
        [0.92, 0.24],
        [0.84, 0.33],
        [0.42, 0.4],
        [0.32, 0.55],
        [0.3, 1.0],
        [0.36, 1.2],
        [0.3, 1.36],
        [0, 1.42],
      ],
      sides,
    ),
    { at: [0, 0.02, 0], colour },
  );
  part.add('glow', new TorusGeometry(0.925, 0.035, pick(detail, 6, 4, 3), sides), {
    at: [0, 0.16, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: light,
  });
  // Fingers curl round the knob from the far side, and the thumb from the near one.
  const fingers = [-1, 0, 1].flatMap((finger) => {
    const x = finger * 0.31;
    return [
      limb([x, 1.72, 0.42], [x * 1.1, 1.74, -0.28], 0.21, 0.2),
      limb([x * 1.1, 1.74, -0.28], [x * 1.05, 1.2, -0.52], 0.2, 0.18),
      limb([x * 1.05, 1.2, -0.52], [x * 0.95, 0.92, -0.42], 0.18, 0.16),
    ];
  });
  const glove = carve(
    0.03,
    blend(
      0.07,
      slab([0, 1.66, 0.55], [0.4, 0.14, 0.42], 0.2),
      ...fingers,
      limb([-0.4, 1.55, 0.55], [-0.62, 1.2, 0.12], 0.22, 0.2),
      limb([-0.62, 1.2, 0.12], [-0.42, 0.95, -0.08], 0.2, 0.16),
      limb([0, 1.68, 0.85], [0, 1.82, 1.25], 0.36, 0.3),
    ),
    ball([0, 0.9, 0], 0.2),
  );
  part.add(
    'matte',
    sculpt(glove, [-1.1, 0.6, -1], [1, 2.3, 1.6], pick(detail, 0.075, 0.12, 0.26), () => '#fdfbf6'),
  );
  // Three stitched lines on the back of the glove.
  if (detail < 2)
    for (const x of [-0.2, 0, 0.2])
      part.add(
        'matte',
        tube(
          [
            [x, 1.995, 0.25],
            [x * 0.95, 2.01, 0.5],
            [x * 0.85, 2.035, 0.78],
          ],
          0.026,
          detail,
        ),
        { colour: '#30344f' },
      );
  part.add(
    'cloth',
    new TorusGeometry(0.33, 0.12, pick(detail, 10, 6, 4), pick(detail, 26, 14, 8)),
    { at: [0, 1.82, 1.27], turn: [-0.33, 0, 0], colour: '#fdfbf6' },
  );
  // The sleeve ends in a round cap with a button.
  part.add('cloth', new CylinderGeometry(0.44, 0.38, 0.5, sides), {
    at: [0, 1.91, 1.52],
    turn: [Math.PI / 2 - 0.33, 0, 0],
    colour,
  });
  part.add('glow', new TorusGeometry(0.44, 0.035, pick(detail, 6, 4, 3), sides), {
    at: [0, 1.99, 1.75],
    turn: [-0.33, 0, 0],
    colour: light,
  });
  return part;
}

/** A round puck with a seat in it. It faces -Z. */
function puck(colour: string, light: string, detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 40, 22, 11);
  part.add(
    'matte',
    lathe(
      [
        [0.62, 0.02],
        [0.8, 0.04],
        [0.85, 0.12],
        [0.85, 0.2],
        [0.79, 0.27],
      ],
      sides,
    ),
    { colour: '#1b1d2c' },
  );
  part.add('glow', new TorusGeometry(0.79, 0.032, pick(detail, 6, 4, 3), sides), {
    at: [0, 0.29, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: light,
  });
  part.add('glow', new CylinderGeometry(0.66, 0.66, 0.02, sides), {
    at: [0, 0.03, 0],
    colour: light,
  });
  const cell = pick(detail, 0.05, 0.08, 0.17);
  const round = (x: number, y: number, z: number) => {
    const out = Math.hypot(x, z) - (0.77 - Math.max(0, y - 0.38) * 0.6);
    return Math.max(out, y - 0.52, 0.2 - y);
  };
  const body = carve(
    0.05,
    blend(
      0.06,
      round,
      slab([0, 0.72, 0.54], [0.24, 0.24, 0.05], 0.09),
      slab([0, 0.56, -0.5], [0.24, 0.12, 0.08], 0.08),
    ),
    slab([0, 0.66, 0.12], [0.27, 0.27, 0.33], 0.07),
    slab([0, 0.5, -0.26], [0.22, 0.2, 0.2], 0.06),
  );
  part.add(
    'gloss',
    sculpt(body, [-0.9, 0.15, -0.9], [0.9, 1.1, 0.9], cell, (x, y, z) =>
      y > 0.5 && Math.abs(x) < 0.09 && z < -0.5
        ? '#ffffff'
        : Math.abs(Math.atan2(x, -z)) > 2.2 && y < 0.56 && Math.abs(x) > 0.3
          ? '#ffffff'
          : colour,
    ),
  );
  part.add('cloth', rounded([0.46, 0.08, 0.44], 0.035, detail), {
    at: [0, 0.38, 0.17],
    colour: '#262a44',
  });
  part.add('cloth', rounded([0.42, 0.42, 0.08], 0.035, detail), {
    at: [0, 0.68, 0.45],
    turn: [0.1, 0, 0],
    colour: '#262a44',
  });
  if (detail === 2) return part;
  bar(part, 'metal', [0, 0.55, -0.48], [0, 0.78, -0.35], 0.03, '#30344f', 1);
  // Little vents, and two lamps that look like eyes.
  for (const x of [-0.27, 0.27]) {
    part.add('metal', new CylinderGeometry(0.09, 0.09, 0.06, 14), {
      at: [x, 0.52, -0.58],
      turn: [-1.0, 0, 0],
      colour: '#dfe5f2',
    });
    part.add('bulb', new SphereGeometry(0.07, 10, 7), { at: [x, 0.53, -0.6], colour: '#ffffff' });
  }
  for (const side of [-1, 1])
    for (let vent = 0; vent < 3; vent++)
      part.box('matte', [0.2, 0.02, 0.035], {
        at: [side * 0.52, 0.528, -0.06 + vent * 0.09],
        colour: '#1b1d2c',
      });
  return part;
}

/** What the driver holds: a bar with two grips, like the yoke of an aeroplane. */
function yoke(detail: Detail): Part {
  const part = new Part();
  part.add(
    'matte',
    tube(
      [
        [-0.15, 0.13, 0],
        [-0.17, 0, 0],
        [-0.1, -0.07, 0],
        [0.1, -0.07, 0],
        [0.17, 0, 0],
        [0.15, 0.13, 0],
      ],
      0.024,
      detail,
    ),
    { colour: '#262a44' },
  );
  part.add('glow', new CylinderGeometry(0.05, 0.05, 0.04, pick(detail, 14, 8, 5)), {
    at: [0, -0.05, 0.01],
    turn: [Math.PI / 2, 0, 0],
    colour: LIME,
  });
  return part;
}

export default {
  build: (detail) => ({
    static: table(detail),
    'red-hand': hand('#e8326f', PINK, detail),
    'blue-hand': hand('#1f8fe0', CYAN, detail),
    yoke: yoke(detail),
    'car-0': puck('#ff2f86', PINK, detail),
    'car-1': puck('#16a9e0', CYAN, detail),
    'car-2': puck('#ff8a1f', '#ffc24a', detail),
    'car-3': puck('#4bbf3a', LIME, detail),
    'car-4': puck('#8a4be0', '#c59bff', detail),
  }),
  shading: 0.55,
  isApart: true,
} satisfies ModelSource;
