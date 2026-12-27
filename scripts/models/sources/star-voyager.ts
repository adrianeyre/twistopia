import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { clump } from '../kit/plants.ts';
import { cutout, smooth, soft as rounded } from '../kit/buildings.ts';
import { PAINT, bar, bulb, lathe, sheet, tube } from '../kit/fairground.ts';
import { definitionFor, lightUp, pierced } from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts } from '../kit/part.ts';
import { lettering } from '../kit/round.ts';
import { boulder, faceted } from '../kit/scenery.ts';
import { ball, blend, carve, egg, limb, mirrored, sculpt, slab } from '../kit/sculpt.ts';
import {
  GOLDEN,
  TURN,
  backdrop,
  bucketSeats,
  buttons,
  dial,
  flight,
  globe,
  grounds,
  handrail,
  hazard,
  making,
  skin,
  planetRings,
  scattered,
  spark,
  starsOn,
} from '../kit/shows.ts';
import type { Flat, Point } from '../kit/shows.ts';

const definition = definitionFor('star-voyager', 'show');
const { motion } = definition;
const PIVOT = (motion.platforms[0] as (typeof motion.platforms)[number]).pivot as Point;
const [PX, PY, Z] = PIVOT;

const WHITE = '#eef2f7';
const NAVY = '#1e2f5c';
const RED = '#e2452f';
const SKY = '#4fb8f0';
const STEEL = '#a4aebb';
const DARK = '#262c3a';

/** The inside of the cabin: from its window to its back wall, and half its width. */
const CABIN = {
  front: -0.95,
  back: 5.05,
  half: 2.5,
  floor: PY,
  shoulder: 4.15,
  top: 4.78,
} as const;
const DOORS = [0.05, 4.5] as const;
const DOOR = { half: 0.62, high: 2.05 } as const;

const LAMPS: readonly Lamp[] = [
  { at: [1, 4.5, Z - 1.6], colour: '#bfe0ff', reach: 4, power: 0.85 },
  { at: [1, 4.5, Z + 1.6], colour: '#bfe0ff', reach: 4, power: 0.85 },
  { at: [3.8, 4.5, Z - 1.6], colour: '#ffd9b8', reach: 4, power: 0.75 },
  { at: [3.8, 4.5, Z + 1.6], colour: '#ffd9b8', reach: 4, power: 0.75 },
  { at: [-0.6, 2.9, Z], colour: '#6fc4ff', reach: 3, power: 0.6 },
];
const lit = (part: Part, at: Point = [0, 0, 0]): Part => lightUp(part, LAMPS, '#8e96a8', at);

/** The cabin, measured from the pivot of the machine that rocks it. */
function cabin(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.5, 1, 3);
  const { front, back, half, floor, shoulder, top } = CABIN;
  const [long, middle] = [back - front, (front + back) / 2];
  const at = (x: number, y: number, z: number): Point => [x - PX, y - PY, z];
  // Two side walls, one of them with the two doorways, and a rounded ceiling.
  for (const side of [-1, 1]) {
    // The near wall is turned round to face inwards, so places along it run the other way.
    const holes =
      side < 0
        ? []
        : DOORS.map((x) => {
            const [foot, centre] = [x > 2 ? 0.4 : 0, middle - x];
            return {
              from: [centre - DOOR.half, foot] as Flat,
              to: [centre + DOOR.half, foot + DOOR.high] as Flat,
            };
          });
    part.add('matte', pierced([-long / 2, 0], [long / 2, shoulder - floor], holes, cell), {
      at: at(middle, floor, side * half),
      turn: [0, side > 0 ? Math.PI : 0, 0],
      colour: (_x, y) => (y < 0.95 ? '#5b6a86' : '#d5dce8'),
    });
    for (const [from, to] of side < 0 || detail === 2
      ? [[front, back]]
      : [
          [DOORS[0] + 0.7, DOORS[1] - 0.7],
          [front, DOORS[0] - 0.7],
        ])
      part.box('gloss', [(to as number) - (from as number), 0.07, 0.06], {
        at: at(((from as number) + (to as number)) / 2, floor + 0.98, side * (half - 0.02)),
        colour: RED,
      });
  }
  part.add(
    'matte',
    sheet(
      pick(detail, 14, 8, 4),
      pick(detail, 8, 4, 2),
      (u, v): Point => {
        const angle = (u - 0.5) * Math.PI;
        return at(
          front + v * long,
          shoulder + Math.cos(angle) ** 0.7 * (top - shoulder),
          Math.sin(angle) * half,
        );
      },
      true,
    ),
    { colour: '#c3ccda' },
  );
  // Ribs over the cabin, with strips of light between them.
  for (let rib = 0; rib <= pick(detail, 4, 4, 0); rib++) {
    const x = front + 0.1 + (rib / 4) * (long - 0.2);
    part.add(
      'gloss',
      tube(
        Array.from({ length: 9 }, (_, index): Point => {
          const angle = (index / 8 - 0.5) * Math.PI;
          return at(
            x,
            shoulder + Math.cos(angle) ** 0.7 * (top - shoulder) - 0.02,
            Math.sin(angle) * (half - 0.03),
          );
        }),
        0.06,
        detail,
      ),
      { colour: NAVY },
    );
    if (rib < 4)
      for (const side of [-1, 1])
        part.add('glow', rounded([1.05, 0.04, 0.16], 0.015, detail), {
          at: at(x + 0.73, top - 0.13, side * 1.25),
          turn: [side * 0.32, 0, 0],
          colour: '#e6f4ff',
        });
  }
  // The floor climbs in two steps, so that every row sees over the one ahead.
  const levels: readonly [number, number, number][] = [
    [front, 1.35, 1.9],
    [1.35, 2.6, 2.1],
    [2.6, back, 2.3],
  ];
  for (const [from, to, high] of levels) {
    part.box(
      'cloth',
      [to - from, 0.1 + high - floor, half * 2],
      { at: at((from + to) / 2, (high + floor - 0.1) / 2, 0), colour: '#2f3c5c' },
      cell,
    );
    if (from > 0 && detail < 2)
      part.box('glow', [0.03, 0.03, half * 2], {
        at: at(from - 0.012, high - 0.03, 0),
        colour: '#7fd0ff',
      });
  }
  // The back wall, with a round hatch and a rack of oxygen bottles.
  part.add(
    'matte',
    sheet(
      pick(detail, 14, 8, 4),
      4,
      (u, v): Point => {
        const angle = (u - 0.5) * Math.PI;
        const high = shoulder + Math.cos(angle) ** 0.7 * (top - shoulder);
        return at(back - 0.02, floor + (high - floor) * v, -Math.sin(angle) * half);
      },
      true,
    ),
    { colour: '#aab5c6' },
  );
  part.add(
    'metal',
    new TorusGeometry(0.62, 0.09, pick(detail, 10, 6, 4), pick(detail, 36, 18, 9)),
    {
      at: at(back - 0.06, 3.4, 0),
      turn: [0, Math.PI / 2, 0],
      colour: STEEL,
    },
  );
  part.add('gloss', new CylinderGeometry(0.58, 0.58, 0.06, pick(detail, 30, 16, 9)), {
    at: at(back - 0.05, 3.4, 0),
    turn: [0, 0, Math.PI / 2],
    colour: RED,
  });
  for (const side of [-1, 1])
    for (let bottle = 0; bottle < pick(detail, 3, 3, 0); bottle++)
      part.add('gloss', new CylinderGeometry(0.1, 0.1, 0.8, pick(detail, 14, 8, 5)), {
        at: at(back - 0.16, 3.2, side * (1.15 + bottle * 0.25)),
        colour: ['#ffd24a', '#e8eef5', '#5fc8a0'][bottle] as string,
      });
  viewport(part, at, detail);
  if (detail < 2)
    // Little round windows along the far side.
    for (const x of [0.9, 2.2, 3.5]) {
      part.add('metal', new TorusGeometry(0.27, 0.05, 8, pick(detail, 28, 14, 8)), {
        at: at(x, 3.35, -half + 0.03),
        colour: STEEL,
      });
      part.add('glow', new CylinderGeometry(0.26, 0.26, 0.02, pick(detail, 26, 14, 8)), {
        at: at(x, 3.35, -half + 0.01),
        turn: [Math.PI / 2, 0, 0],
        colour: '#142a5a',
      });
      for (let star = 0; star < 5; star++)
        spark(
          part,
          at(
            x - 0.15 + 0.3 * scattered(star + x),
            3.2 + 0.3 * scattered(star, 0.618),
            -half + 0.03,
          ),
          0.012,
          '#ffffff',
        );
    }
  bucketSeats(
    part,
    motion,
    0,
    { shell: '#f3f5f9', pad: '#d8432e', trim: '#2b3350', bar: 'harness', high: 0.95 },
    detail,
    [PX, PY, Z],
  );
  return lit(part, PIVOT);
}

/** The big window, its frame, and the controls underneath it. */
function viewport(
  part: Part,
  at: (x: number, y: number, z: number) => Point,
  detail: Detail,
): void {
  const { front, half, floor } = CABIN;
  const [low, high, wide] = [2.62, 4.5, 2.12];
  const cell = pick(detail, 0.5, 1, 3);
  part.add(
    'matte',
    pierced([-half, floor - 0.1], [half, 4.85], [{ from: [-wide, low], to: [wide, high] }], cell),
    { at: at(front, 0, 0), turn: [0, Math.PI / 2, 0], colour: '#3a4766' },
  );
  const corners: Point[] = [
    at(front + 0.05, low, -wide),
    at(front + 0.05, high, -wide + 0.25),
    at(front + 0.05, high, wide - 0.25),
    at(front + 0.05, low, wide),
  ];
  corners.forEach((from, index) => {
    bar(part, 'metal', from, corners[(index + 1) % 4] as Point, 0.085, STEEL, detail);
    if (detail < 2) part.add('metal', new SphereGeometry(0.12, 12, 9), { at: from, colour: STEEL });
  });
  for (const side of [-1, 1])
    bar(
      part,
      'metal',
      at(front + 0.05, low, side * 0.85),
      at(front + 0.05, high, side * 0.72),
      0.045,
      STEEL,
      detail,
    );
  // The desk under the window: sloping, and covered in lights and dials.
  const desk = new Part();
  desk.add('gloss', rounded([4.1, 0.55, 0.34], 0.08, detail), { at: [0, 0.27, 0], colour: NAVY });
  desk.add('gloss', rounded([4.2, 0.07, 0.5], 0.03, detail), {
    at: [0, 0.6, 0.02],
    turn: [0.45, 0, 0],
    colour: '#33446f',
  });
  if (detail < 2) {
    const panel = new Part();
    for (const x of [-1.75, -1.05, 1.05, 1.75])
      dial(panel, [x, 0, 0], 0.13, x < 0 ? '#ffd98a' : '#8fe6c0', x * 1.3, detail);
    buttons(panel, [-1.4, -0.13, 0], [2, 4], 0.09, [RED, '#ffd24a', '#7fe0ff'], detail);
    buttons(panel, [1.4, -0.13, 0], [2, 4], 0.09, ['#7fe0ff', '#9af0a0', '#ffd24a'], detail);
    // A map of the stars, with the way marked on it.
    panel.box('glow', [1.3, 0.34, 0.02], { colour: '#0d2f5e' });
    for (let ring = 1; ring <= 3; ring++)
      panel.add('glow', new TorusGeometry(ring * 0.05, 0.005, 4, 24), {
        at: [-0.35, 0, 0.012],
        colour: '#5fd0ff',
      });
    panel.add(
      'glow',
      tube(
        [
          [-0.35, 0, 0.014],
          [-0.1, 0.09, 0.014],
          [0.15, -0.07, 0.014],
          [0.48, 0.05, 0.014],
        ],
        0.008,
        1,
      ),
      { colour: '#ffb23c' },
    );
    desk.join(panel, { at: [0, 0.65, 0.05], turn: [-Math.PI / 2 + 0.45, 0, 0] });
  }
  part.join(desk, { at: at(front + 0.24, floor, 0), turn: [0, Math.PI / 2, 0] });
}

/** A sliding door, seen from both sides. Its foot is on the origin of the platform. */
function door(x: number, z: number, high: number, isInside: boolean, detail: Detail): Part {
  const part = new Part();
  part.add('gloss', rounded([1.34, 2.12, 0.07], 0.03, detail), {
    at: [x - PX, high - PY + 1.05, z],
    colour: isInside ? '#8797b4' : RED,
  });
  const face = isInside ? -1 : 1;
  part.add('metal', rounded([0.5, 0.62, 0.05], 0.02, detail), {
    at: [x - PX, high - PY + 1.45, z + face * 0.03],
    colour: STEEL,
  });
  part.add('glow', rounded([0.38, 0.5, 0.05], 0.02, detail), {
    at: [x - PX, high - PY + 1.45, z + face * 0.042],
    colour: isInside ? '#1b3a70' : '#bfe6ff',
  });
  if (detail < 2)
    for (const y of [0.3, 0.75])
      part.box('gloss', [1.1, 0.05, 0.03], {
        at: [x - PX, high - PY + y, z + face * 0.04],
        colour: isInside ? '#52628a' : WHITE,
      });
  return isInside ? lit(part, PIVOT) : part;
}

/** The whole ship as seen from the launch pad. It points along -X, and is measured from the pivot. */
function ship(detail: Detail): Part {
  const part = new Part();
  const body = blend(
    0.7,
    slab([0.6, 1.35, 0], [2.9, 1.62, 2.72], 1.1),
    egg([-3.2, 1.05, 0], [5.0, 1.28, 2.35]),
    egg([2.6, 1.5, 0], [3.2, 1.5, 2.2]),
  );
  const cuts = DOORS.map((x) =>
    slab([x - PX, (x > 2 ? 0.4 : 0) + DOOR.high / 2, 2.95], [DOOR.half, DOOR.high / 2, 0.36], 0.08),
  );
  const cell = pick(detail, 0.16, 0.26, 0.6);
  const [low, high]: Point[] = [
    [-8.4, -0.6, -3.05],
    [6.1, 3.4, 3.05],
  ];
  const sweep = (x: number) => 0.35 + Math.max(0, x + 1) * 0.07;
  part.add(
    'gloss',
    sculpt(carve(0.03, body, ...cuts), low as Point, high as Point, cell, (x, y, z) => {
      const isDoor = DOORS.some(
        (at) =>
          Math.abs(x + PX - at) < DOOR.half - 0.02 &&
          y > (at > 2 ? 0.4 : 0) &&
          y < (at > 2 ? 0.4 : 0) + DOOR.high,
      );
      if (z > 2.3 && z < 2.66 && isDoor) return '#0b0d14';
      if (y < sweep(x)) return NAVY;
      if (x > 4.4) return '#c3ccd8';
      return y > 2.62 && Math.abs(z) < 0.5 ? SKY : WHITE;
    }),
  );
  // A stripe and the cockpit glass are skins of their own, so that their edges are crisp.
  skin(
    part,
    'gloss',
    body,
    {
      from: -7.9,
      to: 5.4,
      low: (x) => sweep(x) - 0.09,
      high: (x) => sweep(x) + 0.09,
      colour: RED,
      pieces: [60, 1],
    },
    detail,
  );
  skin(
    part,
    'glass',
    body,
    {
      from: -7.55,
      to: -2.95,
      low: (x) => 1.55 - (x + 6) * 0.03,
      high: (x) => 1.55 - (x + 6) * 0.03 + 0.62 * Math.sin((Math.PI * (x + 7.55)) / 4.6) ** 0.6,
      out: 0.05,
      colour: '#1d3358',
      pieces: [32, 6],
    },
    detail,
  );
  // Engines: two big ones on the shoulders, and a wide one between them.
  const engine = (at: Point, radius: number, long: number) => {
    const sides = pick(detail, 34, 18, 9);
    const jet = new Part();
    jet.add(
      'gloss',
      lathe(
        [
          [0, long * 0.62],
          [radius * 0.45, long * 0.58],
          [radius * 0.85, long * 0.4],
          [radius, long * 0.1],
          [radius, -long * 0.3],
          [radius * 0.82, -long * 0.42],
        ].reverse() as Flat[],
        sides,
      ),
      { colour: (_x, y) => (y > long * 0.36 ? RED : y > -long * 0.1 ? WHITE : NAVY) },
    );
    jet.add(
      'metal',
      lathe(
        [
          [radius * 0.72, -long * 0.4],
          [radius * 0.95, -long * 0.62],
          [radius * 0.86, -long * 0.62],
          [radius * 0.6, -long * 0.42],
          [0, -long * 0.42],
        ].reverse() as Flat[],
        sides,
      ),
      { colour: STEEL },
    );
    for (const [size, y, colour] of [
      [0.72, -0.5, '#4fb0ff'],
      [0.42, -0.52, '#e8fbff'],
    ] as const)
      jet.add('glow', new CylinderGeometry(radius * size, radius * size, 0.02, sides), {
        at: [0, long * y, 0],
        colour,
      });
    if (detail < 2)
      for (const y of [0.1, -0.12, -0.3])
        jet.add('metal', new TorusGeometry(radius * 1.005, 0.035, 6, sides), {
          at: [0, long * y, 0],
          turn: [Math.PI / 2, 0, 0],
          colour: STEEL,
        });
    part.join(jet, { at, turn: [0, 0, Math.PI / 2] });
  };
  for (const side of [-1, 1]) {
    engine([5.1, 2.95, side * 2.75], 0.7, 3.6);
    bar(part, 'gloss', [4.6, 2.5, side * 1.7], [4.9, 2.9, side * 2.4], 0.22, NAVY, detail);
    // Fins that lean outwards.
    const fin: Flat[] = [
      [0, 0],
      [2.5, 0],
      [3.3, 2.1],
      [2.35, 2.2],
    ];
    part.add('gloss', cutout(smooth(fin), 0.14, detail, pick(detail, 5, 3, 1)), {
      at: [2.5, 2.7, side * 1.35],
      turn: [side * 0.42, 0, 0],
      colour: (x, y) => (x + y * 0.3 > 5.3 ? RED : WHITE),
    });
  }
  engine([5.3, 1.35, 0], 1.0, 2.6);
  // Portholes along the near side, between the doors, and a crest.
  if (detail < 2) {
    for (const side of [-1, 1])
      for (const x of side > 0 ? [-0.9, 0, 0.9] : [-1.8, -0.9, 0, 0.9, 1.8]) {
        part.add('metal', new TorusGeometry(0.26, 0.06, 8, pick(detail, 26, 14, 8)), {
          at: [x, 1.7, side * 2.71],
          colour: STEEL,
        });
        part.add('glow', new CylinderGeometry(0.25, 0.25, 0.05, pick(detail, 24, 14, 8)), {
          at: [x, 1.7, side * 2.7],
          turn: [Math.PI / 2, 0, 0],
          colour: '#ffe2a0',
        });
      }
    for (let panel = 0; panel < 5; panel++)
      part.add('metal', rounded([0.5, 0.06, 0.9], 0.02, detail), {
        at: [-1.2 + panel * 0.72, 2.98, 0],
        colour: panel % 2 ? '#8c98a8' : '#c9d2dc',
      });
    // An aerial and a lamp on the nose.
    bar(part, 'metal', [-7.2, 1.35, 0], [-8.9, 1.4, 0], 0.035, STEEL, detail);
    part.add('bulb', new SphereGeometry(0.1, 12, 9), { at: [-8.95, 1.4, 0], colour: '#ff9a7a' });
  }
  // The upper halves of the rams that rock it.
  for (const [x, z] of LEGS)
    part.add('metal', new CylinderGeometry(0.11, 0.11, 1.15, pick(detail, 14, 8, 5)), {
      at: [x - PX, -0.55, z - Z],
      colour: '#dfe5ec',
    });
  return part;
}

const LEGS: readonly Flat[] = [-1.4, 2.2, 5.4].flatMap((x) => [
  [x, Z - 1.5] as Flat,
  [x, Z + 1.5] as Flat,
]);

/** Everything on the launch pad that stays still. */
function pad(detail: Detail): Part {
  const part = new Part();
  grounds(
    part,
    {
      width: 8,
      depth: 5,
      doors: [-4.5, 7.5],
      paving: '#9aa3b2',
      edge: '#5d6a86',
      fence: ['#2c3f6e', '#8fd0ff'],
    },
    detail,
  );
  // The pad itself: dark, with rings of paint and lamps round its edge.
  const disc = (radius: number, y: number, colour: string) =>
    part.add('matte', new CylinderGeometry(radius, radius, 0.03, pick(detail, 64, 32, 14)), {
      at: [2.2, y, Z],
      colour,
    });
  disc(4.9, 0.1, '#e8edf3');
  disc(4.7, 0.108, '#3a4358');
  disc(3.3, 0.116, '#ffc23c');
  disc(3.12, 0.124, '#2f374a');
  for (let lamp = 0; lamp < pick(detail, 20, 20, 0); lamp++) {
    const angle = (lamp / 20) * TURN;
    part.add('glow', new SphereGeometry(0.09, 10, 6), {
      at: [2.2 + Math.sin(angle) * 4.8, 0.13, Z + Math.cos(angle) * 4.8],
      size: [1, 0.6, 1],
      colour: lamp % 2 ? '#7fd0ff' : '#ffe2a0',
    });
  }
  for (const [x, z] of LEGS) {
    part.add('metal', new CylinderGeometry(0.42, 0.52, 0.16, pick(detail, 20, 12, 7)), {
      at: [x, 0.2, z],
      colour: DARK,
    });
    part.add('metal', new CylinderGeometry(0.17, 0.19, 0.85, pick(detail, 16, 9, 6)), {
      at: [x, 0.68, z],
      colour: '#f0b428',
    });
    if (detail < 2)
      part.add('metal', new TorusGeometry(0.18, 0.04, 6, pick(detail, 18, 10, 6)), {
        at: [x, 1.1, z],
        turn: [Math.PI / 2, 0, 0],
        colour: DARK,
      });
  }
  gangways(part, detail);
  tower(part, [-10.4, 0.08, -4.6], detail);
  sign(part, detail);
  garden(part, detail);
  fuel(part, detail);
  return part;
}

function gangways(part: Part, detail: Detail): void {
  const look = { tread: '#c2cad6', side: '#39476b', rail: '#f0b428' } as const;
  flight(part, [-3.9, 0.08, 2.9], [-0.72, 1.9, 2.9], 1.3, look, detail);
  flight(part, [8.6, 0.08, 2.9], [5.15, 2.3, 2.9], 1.3, look, detail);
  for (const [from, to, high] of [
    [-0.72, 0.8, 1.9],
    [3.8, 5.15, 2.3],
  ] as const) {
    const middle = (from + to) / 2;
    part.add('metal', rounded([to - from, 0.1, 2.3], 0.03, detail), {
      at: [middle, high - 0.05, 2.4],
      colour: '#c2cad6',
    });
    hazard(part, [middle, high - 0.05, 3.56], [to - from, 0.11, 0.05], detail);
    for (const x of [from + 0.14, to - 0.14]) {
      bar(part, 'metal', [x, 0.05, 3.3], [x, high - 0.1, 3.3], 0.06, '#39476b', detail);
      bar(part, 'metal', [x, 0.05, 1.7], [x, high - 0.1, 1.7], 0.06, '#39476b', detail);
      if (detail < 2)
        bar(part, 'metal', [x, 0.3, 3.3], [x, high - 0.3, 1.7], 0.035, '#39476b', detail);
    }
    const near = from < 0 ? to : from;
    handrail(
      part,
      [
        [from < 0 ? from : to, high, 3.52],
        [near, high, 3.52],
        [near, high, 1.5],
      ],
      look.rail,
      detail,
    );
  }
}

/** A lattice tower with a hose to the nose of the ship. The dish on top is a part of its own. */
function tower(part: Part, [x, y, z]: Point, detail: Detail): void {
  const high = 7.4;
  const half = 0.85;
  part.add('matte', rounded([2.6, 0.4, 2.6], 0.08, detail), {
    at: [x, y + 0.2, z],
    colour: '#5d6a86',
  });
  for (const [sx, sz] of [
    [-1, -1],
    [-1, 1],
    [1, 1],
    [1, -1],
  ] as const)
    bar(
      part,
      'metal',
      [x + sx * half, y + 0.3, z + sz * half],
      [x + sx * half * 0.7, y + high, z + sz * half * 0.7],
      0.075,
      RED,
      detail,
    );
  const floors = pick(detail, 6, 5, 2);
  for (let floor = 0; floor <= floors; floor++) {
    const at = (level: number, sx: number, sz: number): Point => {
      const share = level / floors;
      const wide = half * (1 - 0.3 * share);
      return [x + sx * wide, y + 0.3 + (high - 0.3) * share, z + sz * wide];
    };
    const ring = [
      [-1, -1],
      [-1, 1],
      [1, 1],
      [1, -1],
    ] as const;
    ring.forEach(([ax, az], index) => {
      const [bx, bz] = ring[(index + 1) % 4] as readonly [number, number];
      bar(part, 'metal', at(floor, ax, az), at(floor, bx, bz), 0.045, WHITE, detail);
      if (floor < floors && detail < 2)
        bar(part, 'metal', at(floor, ax, az), at(floor + 1, bx, bz), 0.032, WHITE, detail);
    });
  }
  // A working platform at the height of the nose, with a hose.
  part.add('metal', rounded([2.5, 0.09, 2.3], 0.03, detail), {
    at: [x + 0.2, y + 3.4, z],
    colour: '#c2cad6',
  });
  handrail(
    part,
    [
      [x + 1.4, y + 3.44, z - 1.1],
      [x - 1.0, y + 3.44, z - 1.1],
      [x - 1.0, y + 3.44, z + 1.1],
      [x + 1.4, y + 3.44, z + 1.1],
    ],
    '#f0b428',
    detail,
  );
  part.add('metal', new CylinderGeometry(0.95, 0.75, 0.14, pick(detail, 26, 14, 8)), {
    at: [x, y + high + 0.05, z],
    colour: WHITE,
  });
  for (let lamp = 0; lamp < 8; lamp++) {
    const angle = (lamp / 8) * TURN;
    bulb(
      part,
      [x + Math.sin(angle) * 0.95, y + high + 0.05, z + Math.cos(angle) * 0.95],
      0.07,
      detail,
    );
  }
}

function sign(part: Part, detail: Detail): void {
  const [x, z] = [1.5, 6.35];
  part.add('gloss', rounded([9, 1.35, 0.3], 0.12, detail), { at: [x, 1.12, z], colour: NAVY });
  part.add('gold', rounded([9.16, 1.5, 0.2], 0.12, detail), {
    at: [x, 1.12, z],
    colour: PAINT.gold,
  });
  lettering(
    part,
    'STAR VOYAGER',
    { at: [x, 1.12, z + 0.2], height: 0.78, colour: '#ffe9a8', material: 'bulb' },
    detail,
  );
  if (detail < 2)
    for (let star = 0; star < 26; star++) {
      const [px, py] = [
        (scattered(star + 0.5) - 0.5) * 8.6,
        (scattered(star + 0.5, 0.618) - 0.5) * 1.15,
      ];
      spark(part, [x + px, 1.12 + py, z + 0.155], [0.035, 0.035, 0.012], '#bfe0ff');
    }
  for (let lamp = 0; lamp <= 16; lamp++) bulb(part, [x - 4.4 + lamp * 0.55, 1.9, z], 0.055, detail);
  for (const side of [-1, 1])
    boulder(part, [x + side * 4.3, 0.05, z - 0.1], [0.8, 0.5, 0.55], '#a08c8c', detail);
}

/** Rocks from other worlds, and plants that glow. */
function garden(part: Part, detail: Detail): void {
  const bed = (x: number, z: number, wide: number, deep: number) => {
    part.add('matte', rounded([wide, 0.3, deep], 0.1, detail), {
      at: [x, 0.2, z],
      colour: '#c56a4a',
    });
    part.add('gloss', rounded([wide + 0.16, 0.16, deep + 0.16], 0.06, detail), {
      at: [x, 0.14, z],
      colour: WHITE,
    });
  };
  bed(-9.4, 5.1, 3.6, 2.6);
  bed(10.4, 5.3, 2.1, 2.4);
  bed(10.4, -5.2, 2, 3);
  for (const [x, z, size] of [
    [-10.4, 5.6, 0.75],
    [-8.4, 4.5, 0.55],
    [10.7, 5.7, 0.5],
    [10.5, -5.7, 0.8],
  ] as const) {
    boulder(part, [x, 0.3, z], [size, size * 0.85, size * 0.8], '#b0685a', detail);
    if (detail < 2)
      for (let pit = 0; pit < 2; pit++)
        part.add('matte', new TorusGeometry(size * 0.2, size * 0.06, 6, 14), {
          at: [x + (pit - 0.4) * size * 0.6, 0.3 + size * 0.92, z + size * 0.5],
          turn: [-0.75, 0, 0],
          colour: '#c98a74',
        });
  }
  for (const [x, z, size, colour] of [
    [-9.5, 5.5, 1.2, '#7ff0d0'],
    [-10.5, 4.5, 0.8, '#ff9ae0'],
    [-8.5, 5.6, 0.9, '#a8a0ff'],
    [10.1, 4.9, 1.0, '#7ff0d0'],
    [10.3, -4.4, 1.1, '#ff9ae0'],
    [10.8, -4.9, 0.8, '#7ff0d0'],
  ] as const)
    for (let stem = 0; stem < pick(detail, 4, 3, 2); stem++) {
      const angle = stem * GOLDEN + x;
      const reach = 0.12 + 0.07 * stem;
      const high = size * (0.6 + 0.4 * scattered(stem + 1));
      const top: Point = [
        x + Math.sin(angle) * reach * 2.2,
        0.3 + high,
        z + Math.cos(angle) * reach * 2.2,
      ];
      part.add(
        'leaf',
        tube(
          [
            [x, 0.3, z],
            [x + Math.sin(angle) * reach, 0.3 + high * 0.6, z + Math.cos(angle) * reach],
            top,
          ],
          0.035,
          pick(detail, 1, 2, 2) as Detail,
        ),
        { colour: '#3f7f78' },
      );
      part.add(
        'glow',
        new SphereGeometry(0.13 * size, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)),
        {
          at: top,
          size: [1, 1.25, 1],
          colour,
        },
      );
    }
}

/** Tanks beside the pad, with pipes that run to the ship. */
function fuel(part: Part, detail: Detail): void {
  for (const [index, x] of [5.4, 6.9, 8.4].entries()) {
    const colour = [WHITE, SKY, WHITE][index] as string;
    part.add(
      'gloss',
      lathe(
        [
          [0, 2.7],
          [0.35, 2.62],
          [0.58, 2.35],
          [0.62, 2.0],
          [0.62, 0.35],
          [0.5, 0.15],
          [0.5, 0],
        ].reverse() as Flat[],
        pick(detail, 26, 14, 8),
      ),
      { at: [x, 0.08, -6.1], colour: (_x, y) => (y > 1.2 && y < 1.5 ? RED : colour) },
    );
    if (detail === 2) continue;
    for (const y of [0.45, 2.1])
      part.add('metal', new TorusGeometry(0.63, 0.04, 6, pick(detail, 26, 14, 8)), {
        at: [x, y, -6.1],
        turn: [Math.PI / 2, 0, 0],
        colour: STEEL,
      });
    part.add(
      'metal',
      tube(
        [
          [x, 0.5, -5.4],
          [x, 0.3, -4.9],
          [x - 0.6, 0.2, -4.3],
          [4.2, 0.2, -3.4],
        ],
        0.07,
        detail,
      ),
      { colour: STEEL },
    );
  }
}

const SPACE = {
  at: [-0.9, 3.3, Z],
  radii: [7.9, 4.6, 5.3],
  from: Math.PI,
  to: TURN,
  low: -0.56,
} as const;
const shell = { ...SPACE, at: [...SPACE.at] as Point, radii: [...SPACE.radii] as Point };

/** Deep space, wrapped round the outside of the window. */
function space(detail: Detail): Part {
  const part = new Part();
  backdrop(
    part,
    shell,
    (x, y, z) => {
      const cloud =
        Math.sin(z * 0.9 + y * 0.7) * 0.5 + Math.sin(z * 1.7 - y * 1.3 + x * 0.6 + 1) * 0.35 + 0.2;
      const [r, g, b] = [0.018, 0.026, 0.085];
      const glow = Math.max(0, cloud) ** 1.6;
      const warm = Math.max(0, Math.sin(z * 0.6 - 1.2 + y * 0.4)) ** 2;
      const channel = (value: number) =>
        Math.round(Math.min(1, value) ** (1 / 2.2) * 255)
          .toString(16)
          .padStart(2, '0');
      return `#${channel(r + glow * (0.05 + warm * 0.2))}${channel(g + glow * 0.05)}${channel(b + glow * (0.2 - warm * 0.05))}`;
    },
    detail,
  );
  // Below the window, where nobody looks, it closes in to hide the ground.
  part.add(
    'glow',
    sheet(8, 4, (u, v): Point => {
      const angle = Math.PI + u * Math.PI;
      const out = Math.cos(0.56) * (1 - v);
      return [-0.9 + Math.sin(angle) * out * 7.9, 0.86, Z - 0.9 + Math.cos(angle) * out * 4.7];
    }),
    { colour: '#070a1c' },
  );
  starsOn(part, shell, pick(detail, 420, 220, 70), 0.035);
  return part;
}

/** Stars that fly past. The pattern repeats every three metres, so that it can go on for ever. */
function flying(count: number, near: number, size: number, long: number): Part {
  const part = new Part();
  for (let star = 0; star < count; star++) {
    const angle = star * GOLDEN;
    const out = near + 2.6 * scattered(star + 0.5, 0.618);
    const x = -8.4 + 3 * scattered(star + 0.5);
    for (const shift of [0, 3])
      spark(
        part,
        [x + shift, 3.3 + Math.sin(angle) * out * 0.72, Z + Math.cos(angle) * out],
        [long, size, size],
        star % 4 ? '#ffffff' : '#a8d4ff',
      );
  }
  return part;
}

const ROCKS = ['#8a7f78', '#9a7a68', '#747a88'] as const;
function asteroid(kind: number, detail: Detail): Part {
  const part = new Part();
  const size = [0.42, 0.3, 0.55][kind] as number;
  part.add(
    'matte',
    faceted(
      detail === 2
        ? new DodecahedronGeometry(1, 0)
        : clump([1, 1, 1], pick(detail, 16, 10, 6), pick(detail, 11, 7, 4), 0.28),
    ),
    { size: [size, size * 0.8, size * 0.9], colour: ROCKS[kind] as string },
  );
  if (detail < 2)
    for (let pit = 0; pit < 5; pit++) {
      const [angle, up] = [pit * GOLDEN, 0.6 - pit * 0.3];
      const out = Math.sqrt(1 - up * up);
      part.add('matte', new SphereGeometry(size * (0.16 + 0.05 * (pit % 3)), 10, 7), {
        at: [
          Math.sin(angle) * out * size * 0.86,
          up * size * 0.7,
          Math.cos(angle) * out * size * 0.8,
        ],
        colour: '#4a423e',
      });
    }
  return lightUp(part, [{ at: [4, 3, 3], colour: '#ffe2b8', reach: 12, power: 0.8 }], '#a4acc4');
}

/** The hangar that the ship leaves from: one of its two doors, seen from inside. */
function hangar(side: 1 | -1, detail: Detail): Part {
  const part = new Part();
  part.box('metal', [0.16, 5, 3.4], { at: [0, 0.2, side * 1.7], colour: '#7484a0' }, 0.7);
  if (detail < 2) {
    for (const y of [-1.4, -0.4, 0.6, 1.6])
      part.add('metal', rounded([0.1, 0.72, 2.9], 0.04, detail), {
        at: [0.1, y, side * 1.75],
        colour: '#8f9fba',
      });
    hazard(part, [0.12, 0.2, side * 0.12], [4.6, 0.12, 0.2], detail, 0);
    const strip = part.shapes.get('gloss')?.splice(-pick(detail, 15, 1, 1)) ?? [];
    for (const shape of strip) {
      shape
        .translate(-0.12, -0.2, -side * 0.12)
        .rotateZ(Math.PI / 2)
        .rotateX(0);
      shape.translate(0.12, 0.2, side * 0.12);
      part.shapes.get('gloss')?.push(shape);
    }
    for (const y of [-1.6, 0.1, 1.8])
      part.add('glow', new SphereGeometry(0.07, 10, 7), {
        at: [0.17, y, side * 0.45],
        colour: '#ff8a4a',
      });
  }
  return lightUp(part, [{ at: [3, 1, 0], colour: '#cfe4ff', reach: 7, power: 0.9 }], '#4c5874');
}

function saucer(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 48, 24, 12);
  part.add(
    'gloss',
    lathe(
      [
        [0, -0.26],
        [0.4, -0.22],
        [0.75, -0.1],
        [1.0, 0],
        [0.98, 0.05],
        [0.6, 0.15],
        [0.46, 0.17],
      ].reverse() as Flat[],
      sides,
    ),
    { colour: (_x, y) => (y < -0.05 ? '#7a5fd0' : y < 0.03 ? '#ffc23c' : '#c9b8ff') },
  );
  part.add('metal', new TorusGeometry(0.47, 0.035, 8, sides), {
    at: [0, 0.17, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: STEEL,
  });
  // The pilot looks out through an open bubble: green, with three eyes and a big smile.
  const skin = pick(detail, 0.035, 0.055, 0.1);
  const form = blend(
    0.05,
    egg([0, 0.44, 0], [0.24, 0.2, 0.2]),
    limb([0, 0.05, 0], [0, 0.32, 0], 0.17, 0.11),
    mirrored(limb([0.12, 0.58, 0], [0.2, 0.76, 0], 0.025, 0.02)),
    mirrored(ball([0.205, 0.79, 0], 0.045)),
  );
  const pilot = new Part();
  pilot.add(
    'gloss',
    sculpt(form, [-0.32, -0.02, -0.28], [0.32, 0.88, 0.28], skin, (_x, y) =>
      y < 0.27 ? '#ff7a3c' : '#6fd45a',
    ),
  );
  if (detail < 2) {
    for (const [x, y] of [
      [-0.11, 0.47],
      [0, 0.52],
      [0.11, 0.47],
    ] as const) {
      const z = 0.17 - Math.abs(x) * 0.2;
      pilot.add('gloss', new SphereGeometry(0.052, 12, 9), { at: [x, y, z], colour: '#ffffff' });
      pilot.add('gloss', new SphereGeometry(0.026, 10, 7), {
        at: [x, y, z + 0.038],
        colour: '#1a1c2c',
      });
    }
    pilot.add(
      'gloss',
      tube(
        [
          [-0.09, 0.37, 0.185],
          [0, 0.335, 0.2],
          [0.09, 0.37, 0.185],
        ],
        0.014,
        detail,
      ),
      { colour: '#2c5a26' },
    );
  }
  part.join(pilot, { turn: [0, Math.PI / 2, 0] });
  part.add('metal', new TorusGeometry(0.42, 0.018, 6, pick(detail, 30, 16, 8), Math.PI), {
    at: [0, 0.4, 0],
    size: [1, 1.35, 1],
    turn: [0, 0, 0],
    colour: STEEL,
  });
  return lightUp(part, [{ at: [3, 2, 1], colour: '#fff0d8', reach: 9, power: 0.8 }], '#8a8cb0');
}

function station(detail: Detail): Part {
  // A wheel that turns about X, with a dock at its hub.
  const part = new Part();
  const sides = pick(detail, 60, 30, 14);
  part.add('gloss', new TorusGeometry(1.0, 0.14, pick(detail, 12, 7, 5), sides), {
    turn: [0, Math.PI / 2, 0],
    colour: '#e6ebf2',
  });
  for (const x of [-0.12, 0.12])
    part.add('gloss', new TorusGeometry(1.0, 0.075, pick(detail, 8, 5, 4), sides), {
      at: [x, 0, 0],
      turn: [0, Math.PI / 2, 0],
      colour: '#7f90b4',
    });
  for (let spoke = 0; spoke < 4; spoke++) {
    const angle = (spoke / 4) * TURN;
    bar(
      part,
      'metal',
      [0, 0, 0],
      [0, Math.sin(angle) * 0.92, Math.cos(angle) * 0.92],
      0.07,
      STEEL,
      detail,
    );
  }
  part.add('gloss', new CylinderGeometry(0.24, 0.3, 0.7, pick(detail, 20, 12, 7)), {
    turn: [0, 0, Math.PI / 2],
    colour: '#e6ebf2',
  });
  part.add('glow', new CylinderGeometry(0.17, 0.17, 0.72, pick(detail, 20, 12, 7)), {
    turn: [0, 0, Math.PI / 2],
    colour: '#ffd98a',
  });
  for (let window = 0; window < pick(detail, 28, 14, 0); window++) {
    const angle = (window / pick(detail, 28, 14, 1)) * TURN;
    part.add('glow', new BoxGeometry(0.05, 0.05, 0.1), {
      at: [0.12, Math.sin(angle) * 1.06, Math.cos(angle) * 1.06],
      turn: [-angle, 0, 0],
      colour: window % 4 ? '#ffe2a0' : '#7fd0ff',
    });
  }
  return lightUp(part, [{ at: [3, 3, 2], colour: '#fff0d8', reach: 9, power: 0.8 }], '#5a688c');
}

function build(detail: Detail): Parts {
  const asteroids = Object.fromEntries(
    [0, 1, 2].map((kind) => [`inside-asteroid-${kind}`, asteroid(kind, detail)]),
  );
  return {
    static: pad(detail),
    ship: ship(detail),
    hatch: door(DOORS[0], 2.8, 1.9, false, detail),
    'hatch-back': door(DOORS[1], 2.8, 2.3, false, detail),
    radar: making((part) => {
      // A dish on a bracket. It turns about the upright.
      const dish = new Part();
      const sides = pick(detail, 32, 18, 9);
      for (const flip of [false, true])
        dish.add(
          'gloss',
          sheet(
            sides,
            pick(detail, 6, 4, 2),
            (u, v): Point => [
              Math.sin(u * TURN) * v * 1.05,
              Math.cos(u * TURN) * v * 1.05,
              0.42 * v * v + (flip ? -0.02 : 0),
            ],
            flip,
          ),
          { colour: flip ? '#c3ccd8' : WHITE },
        );
      for (const angle of [0, TURN / 3, (TURN * 2) / 3])
        bar(
          dish,
          'metal',
          [Math.sin(angle) * 0.95, Math.cos(angle) * 0.95, 0.36],
          [0, 0, 0.95],
          0.02,
          STEEL,
          detail,
        );
      dish.add('bulb', new SphereGeometry(0.09, 12, 9), { at: [0, 0, 0.95], colour: '#ff9a7a' });
      part.join(dish, { at: [0, 0.75, 0.15], turn: [-0.35, 0, 0] });
      bar(part, 'metal', [0, -0.3, 0], [0, 0.7, 0], 0.1, STEEL, detail);
    }),
    inside: space(detail),
    'inside-cabin': cabin(detail),
    'inside-door': door(DOORS[0], CABIN.half - 0.02, 1.9, true, detail),
    'inside-door-back': door(DOORS[1], CABIN.half - 0.02, 2.3, true, detail),
    'inside-hangar-left': hangar(-1, detail),
    'inside-hangar-right': hangar(1, detail),
    'inside-stars-near': flying(pick(detail, 70, 40, 16), 1.7, 0.012, 0.11),
    'inside-stars-far': flying(pick(detail, 110, 60, 24), 1.2, 0.011, 0.014),
    ...asteroids,
    'inside-ringed-planet': making((part) => {
      const tilted = new Part();
      globe(
        tilted,
        0.85,
        (_x, y) => {
          const band = Math.sin(y * 14 + Math.sin(y * 5) * 2);
          return band > 0.45 ? '#ffe0b0' : band > -0.2 ? '#f0a860' : '#c8703c';
        },
        detail,
        { light: [0.7, 0.5, 0.5] },
      );
      planetRings(
        tilted,
        [1.1, 1.85],
        ['#e8c890', '#b88a5c', '#f4dcae', '#9c7650', '#dcb884'],
        detail,
      );
      part.join(tilted, { turn: [0.32, 0, 0.12] });
    }),
    'inside-green-planet': making((part) =>
      globe(
        part,
        1.25,
        (x, y, z) => {
          const land = Math.sin(x * 4 + 1) * Math.sin(y * 5) + Math.sin(z * 4.4 - y * 2) * 0.7;
          const cloud = Math.sin(y * 13 + Math.sin(x * 6) * 1.6 + z * 3);
          if (cloud > 0.82) return '#ffffff';
          if (Math.abs(y) > 0.86) return '#e8fbff';
          return land > 0.35 ? '#58c46a' : land > 0.2 ? '#e4d58a' : '#2f8fd4';
        },
        detail,
        { light: [0.8, 0.4, -0.3] },
      ),
    ),
    'inside-station': station(detail),
    'inside-saucer': saucer(detail),
    'inside-saucer-arm': making((part) => {
      // It pivots at the shoulder, and waves from side to side.
      part.add(
        'gloss',
        tube(
          [
            [0, 0, 0],
            [0.02, 0.1, -0.12],
            [0.03, 0.3, -0.16],
          ],
          0.035,
          detail,
        ),
        {
          colour: '#ff7a3c',
        },
      );
      part.add('gloss', new SphereGeometry(0.06, pick(detail, 12, 8, 5), pick(detail, 9, 6, 4)), {
        at: [0.03, 0.34, -0.165],
        colour: '#6fd45a',
      });
      for (let finger = -1; finger <= 1; finger++)
        bar(
          part,
          'gloss',
          [0.03, 0.35, -0.165],
          [0.03, 0.46, -0.165 + finger * 0.055],
          0.018,
          '#6fd45a',
          detail,
        );
    }),
    'inside-saucer-lights': making((part) => {
      for (let lamp = 0; lamp < pick(detail, 12, 12, 6); lamp++) {
        const angle = (lamp / 12) * TURN;
        part.add('glow', new SphereGeometry(0.06, pick(detail, 10, 7, 4), pick(detail, 7, 5, 3)), {
          at: [Math.sin(angle) * 0.86, -0.08, Math.cos(angle) * 0.86],
          colour: ['#7ff0ff', '#ffe27a', '#ff9ae0'][lamp % 3] as string,
        });
      }
    }),
    'inside-warp': making((part) => {
      // Long threads of light, all pulled towards one point ahead.
      for (let thread = 0; thread < pick(detail, 130, 80, 30); thread++) {
        const angle = thread * GOLDEN;
        const out = 0.7 + 3.4 * scattered(thread + 0.5, 0.618);
        const start = -5.6 + 2.4 * scattered(thread + 0.5);
        const [near, far] = [out, out * 0.35];
        const [sy, cz] = [Math.sin(angle), Math.cos(angle)];
        bar(
          part,
          'glow',
          [start, sy * far, cz * far],
          [start + 2 + 3 * scattered(thread, 0.367), sy * near * 0.8, cz * near],
          0.012 + 0.014 * scattered(thread, 0.29),
          ['#ffffff', '#8fd4ff', '#5f9cff', '#c8a8ff'][thread % 4] as string,
          2,
        );
      }
      for (const flip of [false, true])
        part.add(
          'glow',
          sheet(
            pick(detail, 48, 24, 12),
            5,
            (u, v): Point => {
              const radius = 0.3 + 4.6 * v ** 1.6;
              return [-6.4 + 5.6 * v, Math.sin(u * TURN) * radius, Math.cos(u * TURN) * radius];
            },
            flip,
          ),
          {
            colour: (x, y, z) => {
              const swirl = Math.sin(Math.atan2(y, z) * 5 + x * 1.4) * 0.5 + 0.5;
              return ['#10246a', '#1b3f9c', '#2f6fd0'][Math.floor(swirl * 2.99)] as string;
            },
          },
        );
      part.add('glow', new ConeGeometry(0.42, 0.1, 24), {
        at: [-6.35, 0, 0],
        turn: [0, 0, -Math.PI / 2],
        colour: '#f2fbff',
      });
    }),
    'inside-warp-rings': making((part) => {
      for (let ring = 0; ring < 4; ring++) {
        const share = (ring + 0.5) / 4;
        const radius = 0.4 + 3.2 * share ** 1.6;
        part.add(
          'glow',
          new TorusGeometry(radius, 0.02 + 0.02 * share, 5, pick(detail, 48, 24, 12)),
          {
            at: [-6.4 + ring * 1.6 - 1.6, 0, 0],
            turn: [0, Math.PI / 2, 0],
            colour: '#bfe6ff',
          },
        );
      }
    }),
  };
}

export default { build, shading: 0.5 } satisfies ModelSource;
