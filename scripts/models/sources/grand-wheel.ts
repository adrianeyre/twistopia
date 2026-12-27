import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import {
  PAINT,
  bar,
  flag,
  lantern,
  lathe,
  planks,
  railings,
  rounded,
  sheet,
  steps,
  tube,
} from '../kit/fairground.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import {
  along,
  around,
  blob,
  cycle,
  drum,
  hoop,
  legs,
  lettering,
  onWheel,
  plaque,
  shell,
  spark,
  star,
  surroundings,
} from '../kit/round.ts';
import type { Point } from '../kit/round.ts';

/** These follow the Ride's definition. */
const RADIUS = 15.6;
const AXLE = 18.5;
const CABINS = 16;
const SEAT = { x: 0.8, y: -1.75 };
/** The rims turn just outside the space that the cabins need. */
const RIM = 1.36;
const OUTER = 2.05;
const FLOOR = 0.42;

const PALE = {
  white: '#f1f4f6',
  silver: '#c9d2da',
  steel: '#8f9ba6',
  navy: '#1d3358',
  gold: '#dcae4c',
} as const;

function wheel(detail: Detail): Part {
  const part = new Part();
  const bays = CABINS * 2;
  for (const side of [-1, 1]) {
    hoop(part, 'gloss', [0, 0, side * RIM], RADIUS, 0.13, PALE.white, detail);
    hoop(part, 'gloss', [0, 0, side * OUTER], RADIUS - 0.95, 0.1, PALE.white, detail);
    hoop(part, 'gloss', [0, 0, side * RIM], RADIUS - 1.9, 0.08, PALE.silver, detail);
    for (let bay = 0; bay < bays; bay++) {
      const [here, next] = [(bay / bays) * Math.PI * 2, ((bay + 1) / bays) * Math.PI * 2];
      // Lattice between the three rings. It keeps out of the way of the cabins as they swing past.
      const inner = onWheel(here, RADIUS - 0.95, side * OUTER);
      const far = detail === 0 ? 1 : 2;
      bar(part, 'metal', onWheel(here, RADIUS, side * RIM), inner, 0.05, PALE.silver, far);
      bar(part, 'metal', onWheel(here, RADIUS - 1.9, side * RIM), inner, 0.05, PALE.silver, far);
      if (detail < 2) {
        const middle = (here + next) / 2;
        bar(part, 'metal', inner, onWheel(middle, RADIUS, side * RIM), 0.035, PALE.steel, far);
        bar(
          part,
          'metal',
          onWheel(middle, RADIUS, side * RIM),
          onWheel(next, RADIUS - 0.95, side * OUTER),
          0.035,
          PALE.steel,
          far,
        );
      }
      // Cables, crossing on their way in as on the wheel of a bicycle.
      const lean = bay % 2 ? 0.5 : -0.5;
      if (detail < 2 || bay % 2)
        bar(
          part,
          'metal',
          onWheel(here, RADIUS - 1.9, side * RIM),
          onWheel(here + lean, 0.95, side * (bay % 4 < 2 ? OUTER : 1.5)),
          detail === 2 ? 0.05 : 0.03,
          PALE.steel,
          2,
        );
      if (detail === 2) continue;
      for (let light = 0; light < 3; light++)
        spark(
          part,
          onWheel(here + ((next - here) * light) / 3, RADIUS + 0.12, side * (RIM + 0.06)),
          0.095,
          detail,
        );
      spark(part, onWheel((here + next) / 2, RADIUS - 0.95, side * (OUTER + 0.1)), 0.085, detail);
      // Every other spoke carries lights, so that the wheel is a star at night.
      if (bay % 2 === 0) {
        const [from, to] = [
          onWheel(here, RADIUS - 2.2, side * (RIM + 0.05)),
          onWheel(here - 0.5, 1.3, side * OUTER),
        ];
        for (let light = 0; light < 13; light++)
          spark(part, along(from, to, light / 13), 0.08, detail);
      }
    }
    around(CABINS, (angle) => {
      // A bearing for each cabin, on the inside of the rim.
      drum(
        part,
        'metal',
        onWheel(angle, RADIUS, side * (RIM - 0.12)),
        0.2,
        0.2,
        PALE.navy,
        detail === 0 ? 1 : 2,
      );
      if (detail < 2)
        drum(part, 'gold', onWheel(angle, RADIUS, side * (RIM + 0.12)), 0.17, 0.08, PALE.gold, 1);
    });
    // The hub, with a compass rose on its face.
    drum(part, 'gloss', [0, 0, side * 1.75], 1.15, 0.75, PALE.navy, detail);
    hoop(part, 'gold', [0, 0, side * 2.13], 1.13, 0.07, PALE.gold, detail);
  }
  drum(part, 'metal', [0, 0, 0], 0.5, 4.6, PALE.steel, detail);
  return part;
}

/** A cabin that hangs level. Its origin is the pin, and people can see out on every side. */
function cabin(accent: string, detail: Detail): Part {
  const part = new Part();
  const size = [1.14, 0.95] as const;
  const round = pick(detail, 44, 22, 12);
  const wall = (
    colour: string,
    heights: readonly (readonly [number, number])[],
    flip: boolean,
    material: 'gloss' | 'metal' | 'gold' = 'gloss',
  ) => part.add(material, shell(round, heights, size, 3.2, flip), { colour });
  // The hull under the windows, inside and out.
  wall(
    PALE.white,
    [
      [0.25, -2.36],
      [0.72, -2.34],
      [0.92, -2.22],
      [1, -2.02],
      [1.02, -1.82],
    ],
    false,
  );
  wall(
    accent,
    [
      [1.02, -1.82],
      [1.035, -1.66],
      [1.03, -1.5],
    ],
    false,
  );
  wall(
    PALE.white,
    [
      [1.03, -1.5],
      [1.01, -1.36],
      [0.96, -1.34],
    ],
    false,
  );
  wall(
    '#e4dccb',
    [
      [0.94, -2.16],
      [0.96, -1.8],
      [0.96, -1.34],
    ],
    true,
  );
  part.add(
    'matte',
    shell(
      round,
      [
        [0.95, -2.16],
        [0.01, -2.16],
      ],
      size,
      3.2,
      false,
    ),
    { colour: '#59616e' },
  );
  // Window posts, then the roof with a lamp under it.
  const posts = pick(detail, 12, 10, 6);
  around(
    posts,
    (angle) => {
      const bend = (value: number) => Math.sign(value) * Math.abs(value) ** (2 / 3.2);
      const at = (grow: number, y: number): Point => [
        bend(Math.sin(angle)) * size[0] * grow,
        y,
        bend(Math.cos(angle)) * size[1] * grow,
      ];
      bar(
        part,
        'gloss',
        at(0.985, -1.36),
        at(0.97, -0.42),
        0.032,
        PALE.white,
        detail === 0 ? 1 : 2,
      );
    },
    0.5,
  );
  wall(
    PALE.white,
    [
      [0.93, -0.46],
      [1.03, -0.47],
      [1.05, -0.4],
      [1.02, -0.32],
    ],
    false,
  );
  wall(
    accent,
    [
      [1.02, -0.32],
      [0.93, -0.16],
      [0.7, -0.02],
      [0.4, 0.06],
      [0.01, 0.09],
    ],
    false,
  );
  wall(
    '#efe7d6',
    [
      [0.96, -0.45],
      [0.7, -0.3],
      [0.01, -0.26],
    ],
    true,
  );
  if (detail < 2) {
    part.add('bulb', new SphereGeometry(0.1, 12, 8), {
      at: [0, -0.32, 0],
      size: [1.6, 0.6, 1.6],
      colour: PAINT.bulb,
    });
    part.add(
      'gold',
      tube(
        Array.from({ length: 28 }, (_, step): Point => {
          const angle = (step / 28) * Math.PI * 2;
          const bend = (value: number) => Math.sign(value) * Math.abs(value) ** (2 / 3.2);
          return [
            bend(Math.sin(angle)) * size[0] * 1.05,
            -0.4,
            bend(Math.cos(angle)) * size[1] * 1.05,
          ];
        }),
        0.022,
        1,
        true,
      ),
      { colour: PALE.gold },
    );
    // A star on each side of the hull, and a line for the door.
    for (const side of [-1, 1]) {
      part.add('gold', plaque(star(5, 0.13, 0.055), 0.03, detail), {
        at: [0, -1.62, side * 0.985],
        turn: [0, side > 0 ? 0 : Math.PI, 0],
        colour: PALE.gold,
      });
      for (const x of [-0.42, 0.42])
        part.add('metal', rounded([0.025, 0.86, 0.02], 0.008, 1), {
          at: [x, -1.8, side * 0.965],
          colour: PALE.steel,
        });
    }
    bar(part, 'metal', [0.3, -1.5, 1.0], [0.3, -1.72, 1.0], 0.02, PALE.steel, 1);
  }
  for (const side of [-1, 1]) {
    part.add('gloss', rounded([0.44, 0.13, 1.5], 0.05, detail), {
      at: [side * (SEAT.x + 0.02), SEAT.y - 0.07, 0],
      colour: accent,
    });
    part.add('gloss', rounded([0.1, 0.46, 1.4], 0.04, detail), {
      at: [side * (SEAT.x + 0.25), SEAT.y + 0.24, 0],
      turn: [0, 0, -side * 0.1],
      colour: accent,
    });
    part.box('metal', [0.36, 0.28, 1.35], {
      at: [side * (SEAT.x + 0.05), SEAT.y - 0.27, 0],
      colour: PALE.steel,
    });
    // Arms from the roof out to the bearings in the rims.
    bar(part, 'metal', [0, 0, side * 0.6], [0, 0, side * 1.2], 0.07, PALE.steel, detail);
    bar(part, 'gloss', [0, 0, side * 1.05], [-0.45, -0.3, side * 0.9], 0.05, PALE.white, detail);
    bar(part, 'gloss', [0, 0, side * 1.05], [0.45, -0.3, side * 0.9], 0.05, PALE.white, detail);
  }
  return part;
}

function station(part: Part, detail: Detail): void {
  // A long low deck under the wheel, open at both ends for the cabins to glide through.
  part.add('gloss', rounded([17, FLOOR - 0.06, 8.6], 0.05, detail), {
    at: [0, (FLOOR - 0.06) / 2, 1.1],
    colour: PALE.white,
  });
  planks(part, [0, FLOOR, 1.1], [16.9, 8.5], '#b99a70', detail);
  part.add('gloss', rounded([5.2, 0.05, 1.95], 0.02, detail), {
    at: [0, FLOOR + 0.01, 0],
    colour: '#3b4656',
  });
  for (const x of [-4.5, 4.5])
    steps(part, { x, front: 6.1, back: 5.35, width: 1.6, top: FLOOR }, '#c8ab80', detail);
  const y = FLOOR;
  railings(
    part,
    [
      [
        [-8.3, y, 5.25],
        [-5.4, y, 5.25],
      ],
      [
        [-3.6, y, 5.25],
        [3.6, y, 5.25],
      ],
      [
        [5.4, y, 5.25],
        [8.3, y, 5.25],
      ],
      [
        [-8.3, y, 5.25],
        [-8.3, y, -3.0],
        [8.3, y, -3.0],
        [8.3, y, 5.25],
      ],
      [
        [-8.3, y, 1.7],
        [-3.1, y, 1.7],
      ],
      [
        [3.1, y, 1.7],
        [8.3, y, 1.7],
      ],
    ],
    detail,
  );

  // Two wing-shaped canopies shelter the queue.
  for (const side of [-1, 1]) {
    const wing =
      (lift: number) =>
      (u: number, v: number): Point => [
        side * (3.4 + u * 4.9),
        3.1 + 0.95 * Math.sin((0.15 + v * 0.75) * Math.PI) + u * 0.5 + lift,
        2.2 + v * 2.3,
      ];
    part.add('gloss', sheet(pick(detail, 12, 6, 2), pick(detail, 14, 7, 3), wing(0), side < 0), {
      colour: PALE.white,
    });
    part.add(
      'gloss',
      sheet(pick(detail, 12, 6, 2), pick(detail, 14, 7, 3), wing(-0.09), side > 0),
      { colour: '#cfe0ea' },
    );
    for (const u of [0.15, 0.85]) {
      const foot = wing(0)(u, 0.45);
      bar(
        part,
        'metal',
        [foot[0], FLOOR, foot[2]],
        [foot[0], foot[1] - 0.08, foot[2]],
        0.09,
        PALE.silver,
        detail,
      );
      for (const v of [0.12, 0.8])
        bar(part, 'metal', [foot[0], 2.55, foot[2]], wing(-0.08)(u, v), 0.045, PALE.silver, detail);
    }
    for (let light = 0; light < 14; light++) {
      spark(part, wing(-0.1)((light + 0.5) / 14, 0.02), 0.06, detail);
      spark(part, wing(-0.1)((light + 0.5) / 14, 0.98), 0.06, detail);
    }
  }
}

function base(detail: Detail): Part {
  const part = new Part();
  for (const side of [-1, 1]) {
    legs(
      part,
      {
        top: [0, AXLE, side * 2.75],
        foot: [6.6, 0, side * 5.9],
        thick: 0.42,
        colour: PALE.white,
        tie: 0.52,
      },
      detail,
    );
    drum(part, 'gloss', [0, AXLE, side * 2.75], 1.05, 0.85, PALE.white, detail);
    drum(part, 'gloss', [0, AXLE, side * 3.2], 0.86, 0.12, PALE.navy, detail);
    hoop(part, 'gold', [0, AXLE, side * 3.24], 0.86, 0.06, PALE.gold, detail);
    if (detail === 2) continue;
    const face: Point = [0, side > 0 ? 0 : Math.PI, 0];
    part.add('gold', plaque(star(8, 0.72, 0.24), 0.1, detail), {
      at: [0, AXLE, side * 3.3],
      turn: face,
      colour: PALE.gold,
    });
    part.add('gold', blob(detail, 16), {
      at: [0, AXLE, side * 3.36],
      size: [0.17, 0.17, 0.08],
      colour: PALE.gold,
    });
    around(20, (angle) =>
      spark(part, [Math.sin(angle) * 1.0, AXLE + Math.cos(angle) * 1.0, side * 3.22], 0.06, detail),
    );
    for (const leg of [-1, 1]) {
      for (let light = 1; light < 22; light++) {
        const [x, y, z] = along([leg * 6.6, 0.4, side * 5.9], [0, AXLE, side * 2.75], light / 22);
        spark(part, [x, y, z + side * (0.44 - light * 0.005)], 0.075, detail);
      }
    }
  }
  station(part, detail);
  surroundings(
    part,
    { halfWidth: 17.7, halfDepth: 7.2, entrance: -4.5, exit: 4.5, until: 6.1 },
    detail,
  );

  part.add('gloss', rounded([6.6, 0.95, 0.16], 0.07, detail), {
    at: [0, 1.85, 7.2],
    colour: PALE.navy,
  });
  lettering(part, 'GRAND WHEEL', { at: [0, 1.85, 7.3], height: 0.52, colour: PALE.gold }, detail);
  for (const x of [-2.9, 2.9])
    bar(part, 'metal', [x, 0, 7.14], [x, 2.4, 7.14], 0.07, PALE.silver, detail);
  if (detail < 2) {
    for (const y of [1.36, 2.34])
      part.add('gold', rounded([6.7, 0.07, 0.2], 0.025, 1), { at: [0, y, 7.2], colour: PALE.gold });
    for (let index = 0; index < 18; index++)
      spark(part, [-3.1 + index * 0.365, 2.44, 7.2], 0.055, detail);
    // A small model of the wheel turns the sign into a crest.
    for (const radius of [0.66, 0.5])
      part.add('gold', new TorusGeometry(radius, 0.035, 6, 36), {
        at: [0, 3.12, 7.2],
        colour: PALE.gold,
      });
    around(8, (angle, index) => {
      bar(
        part,
        'gold',
        [0, 3.12, 7.2],
        [Math.sin(angle) * 0.66, 3.12 + Math.cos(angle) * 0.66, 7.2],
        0.018,
        PALE.gold,
        1,
      );
      part.add('gloss', blob(1), {
        at: [Math.sin(angle) * 0.66, 3.12 + Math.cos(angle) * 0.66, 7.22],
        size: 0.085,
        colour: cycle(ACCENTS, index),
      });
    });
  }

  // Long gardens fill the space beside the station.
  for (const side of [-1, 1]) {
    const x = side * 13.1;
    part.add('gloss', rounded([7.6, 0.42, 2.3], 0.08, detail), {
      at: [x, 0.2, 5.2],
      colour: PALE.white,
    });
    part.box('matte', [7.3, 0.1, 2.0], { at: [x, 0.42, 5.2], colour: '#5d4934' }, 2);
    const plants = pick(detail, 26, 16, 7);
    for (let index = 0; index < plants; index++) {
      const size = 0.24 + random() * 0.13;
      const [dx, dz] = [((index + 0.5) / plants - 0.5) * 7, (random() - 0.5) * 1.5];
      part.add('leaf', blob(detail, 9), {
        at: [x + dx, 0.55, 5.2 + dz],
        size: [size * 1.3, size, size * 1.2],
        colour: cycle(['#4c8d43', '#5f9f4d', '#3c7a42'], index),
      });
      if (detail < 2)
        for (let bloom = 0; bloom < 4; bloom++)
          part.add('gloss', blob(2), {
            at: [
              x + dx + (random() - 0.5) * 0.4,
              0.66 + random() * 0.14,
              5.2 + dz + (random() - 0.5) * 0.4,
            ],
            size: 0.065,
            colour: cycle([...ACCENTS, PALE.white], index + bloom),
          });
    }
    for (const [dx, colour] of [
      [-4.2 * side, ACCENTS[0]],
      [4.0 * side, ACCENTS[2]],
    ] as const) {
      bar(part, 'metal', [x + dx, 0, 5.2], [x + dx, 3.4, 5.2], 0.055, PALE.silver, detail);
      flag(part, [x + dx, 3.4, 5.2], 2.4, colour as string, detail);
    }
    // Globe-topped lamps, and a kiosk for the machinery at the back.
    for (const dx of [-2.4, 2.4]) {
      bar(part, 'metal', [x + dx, 0.4, 4.6], [x + dx, 2.7, 4.6], 0.05, PALE.navy, detail);
      lantern(part, [x + dx, 3.0, 4.6], 0.75, detail);
    }
    part.add('gloss', rounded([3.4, 2.3, 2.2], 0.1, detail), {
      at: [side * 11.5, 1.15, -5.2],
      colour: PALE.white,
    });
    part.add('gloss', rounded([3.8, 0.22, 2.6], 0.08, detail), {
      at: [side * 11.5, 2.4, -5.2],
      colour: PALE.navy,
    });
    if (detail < 2) {
      part.add('gloss', rounded([0.9, 1.8, 0.08], 0.03, 1), {
        at: [side * 11.5 - 0.8, 0.95, -4.08],
        colour: PALE.navy,
      });
      part.add('glass', rounded([1.2, 0.8, 0.08], 0.03, 1), {
        at: [side * 11.5 + 0.7, 1.4, -4.08],
        colour: '#b8d4e2',
      });
      part.add('metal', new CylinderGeometry(0.4, 0.4, 0.5, 20), {
        at: [side * 11.5, 2.7, -5.4],
        colour: PALE.steel,
      });
    }
  }
  // A shallow pool mirrors the lowest cabins.
  part.add(
    'matte',
    lathe(
      [
        [1.75, 0.02],
        [1.75, 0.3],
        [1.55, 0.32],
        [1.5, 0.2],
      ],
      pick(detail, 40, 20, 10),
    ),
    { at: [0, 0, -5.3], size: [2.4, 1, 0.75], colour: '#d9d3c4' },
  );
  part.add('glass', new CylinderGeometry(1.55, 1.55, 0.04, pick(detail, 40, 20, 10)), {
    at: [0, 0.22, -5.3],
    size: [2.4, 1, 0.75],
    colour: '#7fb6cf',
  });
  return part;
}

const ACCENTS = ['#d2413c', '#e8a92c', '#1f8f8c', '#6f55b0'] as const;

export default {
  build: (detail) => ({
    static: base(detail),
    wheel: wheel(detail),
    ...Object.fromEntries(
      ACCENTS.map((accent, index) => [`cabin-${index}`, cabin(accent, detail)]),
    ),
  }),
  shading: 0.5,
} satisfies ModelSource;
