import { CylinderGeometry, TorusGeometry } from 'three';
import { PAINT, bar, tube } from '../kit/fairground.ts';
import { bush, tufts } from '../kit/grounds.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import {
  along,
  around,
  blob,
  cycle,
  drum,
  onWheel,
  polar,
  roof,
  surroundings,
} from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import {
  TURN,
  band,
  bench,
  boardingDeck,
  eyes,
  glint,
  nameBoard,
  rims,
  turned,
  twoSided,
} from '../kit/wheels.ts';

/** These follow the Ride's definition. The wheels stand side by side, and share one model. */
const RADIUS = 6.5;
const AXLE = 9.5;
const CABINS = 8;
const WHEEL_X = 8.7;
const RIM = 1.46;
const SEAT = { x: 0.64, y: -1.75 };
const FLOOR = 0.45;

const MEADOW = {
  black: '#2b1f33',
  plum: '#4b2f63',
  orange: '#ee7a2b',
  amber: '#ffb63d',
  rose: '#e2487a',
  white: '#fff6e8',
  stem: '#4f8f45',
  leaf: '#66a950',
  dark: '#38703a',
  wood: '#a9794f',
} as const;

const FLOWERS = [
  { petal: '#f0669a', tip: '#ffc0d6', seat: '#8f2f63' },
  { petal: '#f6b52f', tip: '#ffe48f', seat: '#b3541f' },
  { petal: '#8d63d6', tip: '#cdb4ff', seat: '#4b2f8a' },
  { petal: '#4aa3e0', tip: '#c2e6ff', seat: '#235a8f' },
] as const;

/** A petal that starts at the middle, grows outwards along +Z and curls up. */
function petal(
  part: Part,
  { reach, wide, curl, lift = 0 }: { reach: number; wide: number; curl: number; lift?: number },
  colours: readonly [string, string],
  detail: Detail,
): void {
  twoSided(
    part,
    'gloss',
    pick(detail, 4, 4, 2),
    pick(detail, 5, 4, 2),
    (u, v) => {
      const side = (u - 0.5) * 2;
      const span = wide * Math.sin(Math.PI * (0.14 + v * 0.8)) ** 0.75;
      return [side * span, lift + v * v * curl + side * side * wide * 0.18, v * reach];
    },
    {
      colour: (x, _, z) => (z > reach * 0.62 || Math.abs(x) < wide * 0.1 ? colours[1] : colours[0]),
    },
  );
}

/** A cup made of petals, under a bell that hangs like a bluebell. */
function cabin({ petal: colour, tip, seat }: (typeof FLOWERS)[number], detail: Detail): Part {
  const part = new Part();
  const count = 7;
  const cup = (v: number): readonly [number, number] => [
    0.42 + 0.76 * Math.sin(v * 1.45) ** 0.9 + v ** 4 * 0.06,
    -2.42 + v * 1.12,
  ];
  for (const layer of detail === 2 ? [0] : [0, 1])
    around(
      count,
      (angle) => {
        const spread = (TURN / count) * (layer ? 0.42 : 0.62);
        twoSided(
          part,
          'gloss',
          pick(detail, 4, 4, 2),
          pick(detail, 6, 5, 2),
          (u, v) => {
            const side = (u - 0.5) * 2;
            const [radius, y] = cup(v);
            const point = 1 - side * side * v ** 3 * 0.3;
            return polar(
              angle + side * spread * (1 - v ** 6 * 0.35),
              radius - (layer ? 0.035 : 0) + (layer ? 0 : side * side * -0.02),
              -2.42 + (y + 2.42) * point,
            );
          },
          { colour: (_, y) => (y > -1.62 ? tip : colour) },
        );
      },
      layer / 2,
    );
  turned(
    part,
    'leaf',
    [
      [0, -2.5],
      [0.2, -2.49],
      [0.5, -2.4],
      [0.62, -2.2],
    ],
    MEADOW.stem,
    detail,
    [0, 0, 0],
    20,
  );
  part.add('wood', new CylinderGeometry(0.98, 0.8, 0.05, pick(detail, 28, 18, 9)), {
    at: [0, -2.16, 0],
    colour: MEADOW.wood,
  });
  for (const side of [-1, 1]) {
    bench(
      part,
      {
        at: [side * SEAT.x, SEAT.y, 0],
        turn: (side * Math.PI) / 2,
        wide: 1.1,
        cushion: seat,
        frame: MEADOW.dark,
        back: 0,
      },
      detail,
    );
    bar(part, 'metal', [0, 0, side * 0.1], [0, 0, side * 1.32], 0.075, MEADOW.black, detail);
  }
  around(
    6,
    (angle, index) => {
      if (detail === 2 && index % 2) return;
      const line = [
        [1.1, -1.5],
        [1.08, -1.1],
        [0.98, -0.7],
        [0.8, -0.4],
      ].map(([radius, y]) => polar(angle, radius as number, y as number));
      part.add('leaf', tube(line, 0.035, detail === 0 ? 1 : 2), { colour: MEADOW.stem });
    },
    0.5,
  );
  if (detail < 2) band(part, 'gold', 1.08, -1.36, 0.028, PAINT.gold, 1);
  roof(
    part,
    {
      outline: (share) => [0.1 + 0.98 * Math.sin(share * 1.5) ** 1.1, 0.28 - share ** 2.2 * 0.8],
      panels: 6,
      material: 'gloss',
      colours: [colour],
      puff: 0.05,
      lining: tip,
      tongue: 0.13,
    },
    detail === 0 ? 1 : detail,
  );
  turned(
    part,
    'leaf',
    [
      [0.34, 0.2],
      [0.24, 0.34],
      [0.1, 0.42],
      [0.07, 0.6],
      [0, 0.62],
    ],
    MEADOW.stem,
    detail,
    [0, 0, 0],
    14,
  );
  if (detail === 2) return part;
  // Ribs of a lighter colour, and stamens that light the cup.
  around(6, (angle) => {
    const line = [0.12, 0.4, 0.7, 1].map((share) =>
      polar(
        angle + TURN / 12,
        0.12 + 0.98 * Math.sin(share * 1.5) ** 1.1 + (share === 1 ? 0.12 : 0),
        0.3 - share ** 2.2 * 0.8 + 0.05 * share,
      ),
    );
    part.add('gloss', tube(line, 0.02, 2), { colour: tip });
  });
  for (const [x, z] of [
    [0.08, 0.05],
    [-0.09, 0.02],
    [0.01, -0.09],
  ] as const) {
    bar(part, 'leaf', [x * 0.5, 0.1, z * 0.5], [x * 1.8, -0.42, z * 1.8], 0.014, MEADOW.leaf, 2);
    part.add('bulb', blob(1), { at: [x * 1.8, -0.46, z * 1.8], size: 0.065, colour: PAINT.bulb });
  }
  return part;
}

/** Each wheel is a round wing: panels of colour near the middle, and open cells further out. */
function wing(detail: Detail): Part {
  const part = new Part();
  rims(
    part,
    {
      radius: RADIUS,
      half: RIM,
      cabins: CABINS,
      depth: 0.8,
      colour: MEADOW.black,
      lattice: MEADOW.orange,
      thick: 0.13,
      lights: 3,
    },
    detail,
  );
  const step = TURN / CABINS;
  for (const side of [-1, 1]) {
    const z = side * RIM;
    for (let bay = 0; bay < CABINS; bay++) {
      const from = bay * step;
      bar(
        part,
        'gloss',
        onWheel(from, 0.9, z),
        onWheel(from, RADIUS - 0.8, z),
        0.075,
        MEADOW.black,
        detail,
      );
      const cell = (u: number, v: number, inner: number, outer: number): Point => {
        // Rounded at its outer edge, like the scales between the veins of a wing.
        const lean = (u - 0.5) * 2;
        const far = inner + (outer - inner) * Math.sqrt(Math.max(0, 1 - lean ** 4 * 0.45));
        const [x, y] = onWheel(from + step * (0.05 + u * 0.9), inner + (far - inner) * v, 0);
        return [x, y, z + side * Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.09];
      };
      const shades = [MEADOW.rose, MEADOW.orange, MEADOW.amber];
      const rings = detail === 2 ? 1 : 3;
      for (let ring = 0; ring < rings; ring++)
        twoSided(
          part,
          'gloss',
          pick(detail, 8, 5, 3),
          pick(detail, 3, 2, 1),
          (u, v) => cell(u, (ring + v) / rings, 1.15, 3.85),
          { colour: detail === 2 ? MEADOW.orange : (shades[ring] as string) },
        );
      if (detail === 2) continue;
      const edge = (inner: number, outer: number, thick: number) => {
        const line = [...Array.from({ length: 9 }, (_, index) => cell(index / 8, 1, inner, outer))];
        part.add(
          'gloss',
          tube(
            [
              cell(0, 0.02, inner, outer),
              cell(0, 0.5, inner, outer),
              ...line,
              cell(1, 0.5, inner, outer),
              cell(1, 0.02, inner, outer),
            ],
            thick,
            2,
          ),
          { colour: MEADOW.black },
        );
      };
      edge(1.15, 3.85, 0.055);
      // The open cells: a wide loop with a pale spot at each end, which shines at night.
      edge(4.1, 5.6, 0.045);
      for (const [share, radius, size] of [
        [0.27, 3.45, 0.15],
        [0.5, 3.62, 0.17],
        [0.73, 3.45, 0.15],
        [0.5, 2.7, 0.24],
      ] as const) {
        const [x, y] = onWheel(from + step * share, radius, 0);
        part.add('glow', blob(1), {
          at: [x, y, z + side * 0.05],
          size: [size, size, 0.075],
          colour: radius < 3 ? '#8fd6ff' : MEADOW.white,
        });
      }
      const [px, py] = onWheel(from + step * 0.5, 2.7, 0);
      part.add('gloss', blob(1), {
        at: [px, py, z + side * 0.1],
        size: [0.12, 0.12, 0.05],
        colour: MEADOW.plum,
      });
      for (const share of [0.2, 0.5, 0.8])
        glint(
          part,
          onWheel(from + step * share, 4.75 + Math.sin(share * Math.PI) * 0.35, z),
          0.12,
          detail,
          share === 0.5 ? '#ffd27a' : MEADOW.white,
        );
      bar(
        part,
        'gloss',
        onWheel(from + step * 0.2, 4.1, z),
        onWheel(from + step * 0.2, 5.4, z),
        0.03,
        MEADOW.black,
        2,
      );
      bar(
        part,
        'gloss',
        onWheel(from + step * 0.8, 4.1, z),
        onWheel(from + step * 0.8, 5.4, z),
        0.03,
        MEADOW.black,
        2,
      );
      bar(
        part,
        'gloss',
        onWheel(from + step * 0.5, 3.85, z),
        onWheel(from + step * 0.5, 5.6, z),
        0.03,
        MEADOW.black,
        2,
      );
    }
    // A flower at the hub.
    drum(part, 'gloss', [0, 0, side * 1.45], 1.0, 0.34, MEADOW.black, detail);
    const flower = new Part();
    around(10, (angle) => {
      const one = new Part();
      petal(
        one,
        { reach: 1.05, wide: 0.27, curl: 0.12 },
        [MEADOW.white, '#ffffff'],
        detail === 0 ? 1 : 2,
      );
      flower.join(one, { turn: [0, angle, 0] });
    });
    flower.add('glow', blob(detail, 16), {
      at: [0, 0.08, 0],
      size: [0.42, 0.2, 0.42],
      colour: '#ffc845',
    });
    part.join(flower, { at: [0, 0, side * 1.66], turn: [(side * Math.PI) / 2, 0, 0] });
  }
  drum(part, 'metal', [0, 0, 0], 0.4, 5.4, MEADOW.plum, detail);
  return part;
}

/** A leaf along a bent line, from its stalk to its tip. */
function leaf(
  part: Part,
  at: Point,
  turn: Point,
  long: number,
  wide: number,
  detail: Detail,
  colour: string = MEADOW.leaf,
): void {
  const one = new Part();
  twoSided(
    one,
    'leaf',
    pick(detail, 4, 2, 2),
    pick(detail, 9, 5, 2),
    (u, v) => {
      const side = (u - 0.5) * 2;
      return [
        side * wide * Math.sin(Math.PI * (0.05 + v * 0.93)) ** 0.8,
        Math.sin(v * 2.3) * long * 0.22 + Math.abs(side) * wide * 0.25,
        v * long,
      ];
    },
    { colour: (x) => (Math.abs(x) < wide * 0.1 ? MEADOW.dark : colour) },
  );
  part.join(one, { at, turn });
}

/** The butterfly stands on a daisy between the wheels, and looks out over the queue. */
function butterfly(part: Part, detail: Detail): void {
  // The daisy.
  const stalk: Point[] = [
    [0, 0.3, 0],
    [0.16, 1.1, 0.05],
    [-0.08, 1.9, 0],
    [0, 2.75, 0],
  ];
  part.add(
    'leaf',
    sweep({
      path: stalk,
      rows: pick(detail, 16, 8, 3),
      sides: pick(detail, 14, 9, 6),
      radius: (share) => 0.36 - share * 0.1,
    }),
    { colour: MEADOW.stem },
  );
  for (const [angle, y] of [
    [0.7, 0.7],
    [3.6, 1.0],
    [5.3, 0.6],
  ] as const)
    leaf(part, [0, y, 0], [-0.5, angle, 0], 1.9, 0.42, detail);
  const flower = new Part();
  around(pick(detail, 15, 12, 8), (angle) => {
    const one = new Part();
    petal(one, { reach: 1.85, wide: 0.36, curl: 0.35 }, [MEADOW.white, '#ffffff'], detail);
    flower.join(one, { turn: [0, angle, 0] });
  });
  flower.add('gloss', blob(detail, 22), {
    at: [0, 0.08, 0],
    size: [0.82, 0.36, 0.82],
    colour: '#f7b92f',
  });
  if (detail === 0)
    for (let index = 0; index < 60; index++) {
      const share = Math.sqrt(index / 60);
      const [x, , z] = polar(index * 2.4, share * 0.78, 0);
      flower.add('gloss', blob(2), {
        at: [x, 0.08 + 0.36 * Math.sqrt(1 - share * share * 0.9), z],
        size: 0.055,
        colour: index % 2 ? '#e89a1d' : '#ffd35c',
      });
    }
  part.join(flower, { at: [0, 2.72, 0] });

  // Its long body, in furry rings.
  const rows = pick(detail, 9, 9, 5);
  for (let row = 0; row < rows; row++) {
    const share = row / (rows - 1);
    const size = 0.36 + Math.sin(share * 2.3) * 0.38;
    part.add('gloss', blob(detail, 20), {
      at: [0, 3.5 + share * 4.5, -Math.sin(share * Math.PI) * 0.16],
      size: [size, 0.42 * (9 / rows), size],
      colour: row % 2 ? MEADOW.amber : MEADOW.plum,
    });
  }
  part.add('gloss', blob(detail, 26), {
    at: [0, 9.1, 0],
    size: [0.88, 1.15, 0.8],
    colour: MEADOW.plum,
  });
  if (detail < 2)
    // A ruff of soft fur round its neck.
    for (let index = 0; index < pick(detail, 44, 22, 0); index++) {
      const angle = index * 2.4;
      const y = 9.75 + (index % 4) * 0.13;
      const at = polar(angle, 0.72 - (index % 4) * 0.07, y);
      part.add('cloth', blob(2), {
        at,
        size: [0.2, 0.26, 0.2],
        colour: cycle([MEADOW.white, '#ffe3b8', '#f8cf9a'], index),
      });
    }
  part.add('gloss', blob(detail, 30), {
    at: [0, 10.95, 0.08],
    size: [0.86, 0.8, 0.78],
    colour: MEADOW.plum,
  });
  if (detail === 2) {
    for (const side of [-1, 1])
      part.add('gloss', blob(1), {
        at: [side * 0.36, 11.05, 0.66],
        size: [0.25, 0.32, 0.2],
        colour: MEADOW.white,
      });
  } else {
    const face = new Part();
    eyes(face, [0.34, 0, 0], 0.17, detail, { white: true });
    part.join(face, { at: [0, 11.08, 0.66], turn: [0, Math.PI, 0] });
    for (const side of [-1, 1])
      part.add('gloss', blob(1), {
        at: [side * 0.55, 10.68, 0.56],
        size: [0.13, 0.09, 0.08],
        colour: '#ff8fb0',
      });
    part.add('gloss', new TorusGeometry(0.2, 0.03, 6, 16, Math.PI), {
      at: [0, 10.74, 0.83],
      turn: [0.2, 0, Math.PI],
      colour: MEADOW.white,
    });
    // Its feet hold on to the daisy.
    for (const side of [-1, 1])
      for (const [y, reach, foot] of [
        [8.9, 1.15, 0.55],
        [8.3, 0.95, 0.35],
      ] as const)
        part.add(
          'gloss',
          tube(
            [
              [side * 0.7, y, 0.35],
              [side * reach, y - 0.9, 0.85],
              [side * (reach - 0.25), y - 2.0, 0.95],
              [side * foot, y - 2.5, 0.72],
            ],
            0.07,
            1,
          ),
          { colour: MEADOW.black },
        );
  }
  for (const side of [-1, 1]) {
    const feeler: Point[] = [
      [side * 0.3, 11.6, 0.1],
      [side * 0.55, 12.9, 0.1],
      [side * 1.2, 14.2, 0.1],
      [side * 2.1, 14.75, 0.1],
      [side * 2.65, 14.3, 0.1],
      [side * 2.4, 13.75, 0.1],
      [side * 2.05, 14.0, 0.1],
    ];
    part.add(
      'gloss',
      sweep({
        path: feeler,
        rows: pick(detail, 44, 22, 9),
        sides: pick(detail, 10, 7, 4),
        radius: (share) => 0.12 - share * 0.06,
      }),
      { colour: MEADOW.black },
    );
    part.add('glow', blob(detail, 14), { at: feeler[6] as Point, size: 0.2, colour: MEADOW.amber });
    if (detail === 2) continue;
    for (let index = 1; index < 5; index++) {
      const [x, y, z] = feeler[index] as Point;
      glint(part, [x, y, z + 0.13], 0.08, detail);
    }
  }
}

/** Two stalks lean together to hold up one end of an axle, with a flower on the bearing. */
function stalks(part: Part, x: number, face: number, detail: Detail): void {
  const crown: Point = [x, AXLE, face * 2.75];
  for (const side of [-1, 1]) {
    const foot: Point = [x + side * 2.75, 0, face * 4.4];
    const bend = (share: number, out: number): Point => {
      const [px, py, pz] = along(foot, crown, share);
      return [px + side * out, py, pz + face * out * 0.2];
    };
    const path = [
      foot,
      bend(0.25, 0.42),
      bend(0.5, 0.5),
      bend(0.75, 0.32),
      [crown[0] + side * 0.12, crown[1] - 0.1, crown[2]] as Point,
    ];
    part.add(
      'gloss',
      sweep({
        path,
        rows: pick(detail, 26, 13, 5),
        sides: pick(detail, 16, 10, 6),
        radius: (share) => 0.36 - share * 0.12,
      }),
      { colour: MEADOW.stem },
    );
    turned(
      part,
      'leaf',
      [
        [0.95, 0],
        [0.7, 0.18],
        [0.5, 0.5],
        [0.36, 0.75],
      ],
      MEADOW.dark,
      detail,
      foot,
      18,
    );
    leaf(
      part,
      bend(0.22, 0.42),
      [-0.55, side * 1.35 + (face < 0 ? Math.PI - side * 2.7 : 0), 0],
      2.0,
      0.42,
      detail,
    );
    leaf(
      part,
      bend(0.45, 0.5),
      [-0.7, side * 1.1 + (face < 0 ? Math.PI - side * 2.2 : 0), 0],
      1.5,
      0.34,
      detail,
      '#7cbc5c',
    );
    if (detail === 2) continue;
    // A bindweed of lights climbs each stalk.
    for (let light = 1; light < 20; light++) {
      const share = light / 20;
      const place = bend(share, 0.5 * Math.sin(share * Math.PI) ** 0.8);
      const turn = share * 24;
      const wide = 0.42 - share * 0.1;
      glint(
        part,
        [place[0] + Math.sin(turn) * wide, place[1], place[2] + Math.cos(turn) * wide],
        0.065,
        detail,
      );
    }
  }
  drum(part, 'gloss', [x, AXLE, face * 2.85], 0.72, 0.6, MEADOW.dark, detail);
  const flower = new Part();
  for (const [count, reach, wide, curl, offset] of [
    [9, 1.75, 0.44, 0.3, 0],
    [9, 1.2, 0.34, 0.5, 0.5],
  ] as const) {
    if (detail === 2 && offset) continue;
    around(
      count,
      (angle) => {
        const one = new Part();
        petal(
          one,
          { reach, wide, curl, lift: offset * 0.12 },
          offset ? ['#ff8a3c', '#ffc46b'] : [MEADOW.rose, '#ff9fbe'],
          detail === 0 ? 1 : detail,
        );
        flower.join(one, { turn: [0, angle, 0] });
      },
      offset,
    );
  }
  flower.add('glow', blob(detail, 18), {
    at: [0, 0.16, 0],
    size: [0.46, 0.26, 0.46],
    colour: '#ffd45c',
  });
  part.join(flower, { at: [x, AXLE, face * 3.18], turn: [(face * Math.PI) / 2, 0, 0] });
}

/** A toadstool with a spotted cap. */
function toadstool(
  part: Part,
  [x, y, z]: Point,
  size: number,
  colour: string,
  detail: Detail,
): void {
  const stool = new Part();
  turned(
    stool,
    'matte',
    [
      [0.3, 0],
      [0.22, 0.3],
      [0.18, 0.8],
      [0.24, 1.0],
    ],
    '#f5ead2',
    detail,
    [0, 0, 0],
    16,
  );
  turned(
    stool,
    'gloss',
    [
      [0, 0.98],
      [0.72, 0.9],
      [0.8, 0.98],
      [0.7, 1.22],
      [0.42, 1.45],
      [0, 1.54],
    ],
    colour,
    detail,
    [0, 0, 0],
    26,
  );
  if (detail < 2)
    for (const [angle, lean, spot] of [
      [0.3, 0.55, 0.13],
      [1.7, 0.6, 0.1],
      [2.9, 0.5, 0.14],
      [4.2, 0.62, 0.11],
      [5.4, 0.48, 0.12],
      [0, 0, 0.13],
    ] as const) {
      const [dx, , dz] = polar(angle, lean, 0);
      stool.add('gloss', blob(1), {
        at: [dx, 1.53 - lean * lean * 0.75, dz],
        turn: [lean * 1.1 * Math.cos(angle), 0, -lean * 1.1 * Math.sin(angle)],
        size: [spot, 0.035, spot],
        colour: '#fff6e8',
      });
    }
  part.join(stool, { at: [x, y, z], size });
}

/** A plump caterpillar that crawls along the grass. */
function caterpillar(part: Part, [x, y, z]: Point, turn: number, detail: Detail): void {
  const bug = new Part();
  const rows = 9;
  for (let row = 0; row < rows; row++) {
    const lift = Math.max(0, Math.sin((row / (rows - 1)) * Math.PI * 1.2 + 0.1)) * 0.62;
    const at: Point = [-row * 0.42, 0.42 + lift, 0];
    bug.add('gloss', blob(detail, 14), {
      at,
      size: [0.36, 0.42, 0.42],
      colour: cycle(['#8ccf4e', '#6fb83f', '#f3c93b'], row),
    });
    if (detail === 2) continue;
    for (const side of [-1, 1]) {
      bug.add('gloss', blob(2), {
        at: [at[0], 0.08 + lift * 0.96, side * 0.24],
        size: [0.11, 0.13, 0.11],
        colour: MEADOW.rose,
      });
      bug.add('gloss', blob(2), {
        at: [at[0], at[1] + 0.12, side * 0.36],
        size: [0.11, 0.11, 0.08],
        colour: MEADOW.plum,
      });
    }
  }
  bug.add('gloss', blob(detail, 22), {
    at: [0.5, 0.72, 0],
    size: [0.5, 0.52, 0.52],
    colour: '#a5dc62',
  });
  if (detail < 2) {
    const face = new Part();
    eyes(face, [0.2, 0, 0], 0.09, detail, { white: true });
    face.add('gloss', new TorusGeometry(0.13, 0.022, 5, 12, Math.PI), {
      at: [0, -0.2, -0.07],
      turn: [0, 0, Math.PI],
      colour: '#7b2a3d',
    });
    bug.join(face, { at: [0.93, 0.82, 0], turn: [0, -Math.PI / 2, 0] });
    for (const side of [-1, 1]) {
      bar(bug, 'gloss', [0.45, 1.18, side * 0.14], [0.55, 1.5, side * 0.26], 0.025, MEADOW.plum, 2);
      bug.add('gloss', blob(1), { at: [0.55, 1.53, side * 0.26], size: 0.08, colour: MEADOW.rose });
    }
  }
  part.join(bug, { at: [x, y, z], turn: [0, turn, 0] });
}

/** A tall flower for the garden, on a bent stalk. */
function bloom(
  part: Part,
  [x, y, z]: Point,
  tall: number,
  size: number,
  { petal: colour, tip }: (typeof FLOWERS)[number],
  detail: Detail,
): void {
  const top: Point = [x + 0.12 * tall, y + tall, z + 0.12];
  part.add(
    'leaf',
    tube(
      [[x, y, z], [x - 0.05 * tall, y + tall * 0.5, z], top],
      0.055 * size + 0.02,
      detail === 0 ? 1 : 2,
    ),
    { colour: MEADOW.stem },
  );
  if (detail < 2)
    for (const angle of [0.6, 3.4])
      leaf(
        part,
        [x - 0.03, y + tall * 0.25, z],
        [-0.8, angle, 0],
        0.7 * size + 0.2,
        0.17 * size + 0.04,
        2,
      );
  const flower = new Part();
  if (detail === 2) flower.add('gloss', new CylinderGeometry(0.6, 0.3, 0.12, 7), { colour });
  else
    around(8, (angle) => {
      const one = new Part();
      petal(one, { reach: 0.62, wide: 0.21, curl: 0.12 }, [colour, tip], detail === 0 ? 1 : 2);
      flower.join(one, { turn: [0, angle, 0] });
    });
  flower.add('glow', blob(detail === 0 ? 1 : 2), {
    at: [0, 0.06, 0],
    size: [0.19, 0.12, 0.19],
    colour: '#ffd45c',
  });
  part.join(flower, { at: top, turn: [1.0, 0.2 * (random() - 0.5), 0], size });
}

function base(detail: Detail): Part {
  const part = new Part();
  butterfly(part, detail);
  for (const side of [-1, 1])
    for (const face of [-1, 1]) stalks(part, side * WHEEL_X, face, detail);
  // Each wheel has its own deck, and a path of boards joins the two.
  boardingDeck(
    part,
    {
      half: 12.2,
      front: 3.5,
      back: -2.6,
      top: FLOOR,
      mouth: 1.9,
      middles: [-WHEEL_X, WHEEL_X],
      guard: 1.95,
      ways: [-4.5, 4.5],
      edge: MEADOW.dark,
      boards: MEADOW.wood,
      mat: MEADOW.plum,
    },
    detail,
  );
  surroundings(
    part,
    { halfWidth: 17.7, halfDepth: 5.7, entrance: -4.5, exit: 4.5, until: 4.25 },
    detail,
  );
  nameBoard(
    part,
    'TWIN WHEEL',
    {
      at: [0, 1.72, 5.7],
      wide: 5.4,
      high: 0.95,
      board: MEADOW.plum,
      ink: MEADOW.amber,
      edge: PAINT.gold,
    },
    detail,
  );
  // Two small butterflies rest on the sign.
  if (detail < 2)
    for (const side of [-1, 1]) {
      const small = new Part();
      for (const way of [-1, 1])
        for (const [reach, wide, turn] of [
          [0.62, 0.27, 0.75],
          [0.46, 0.22, 1.95],
        ] as const) {
          const one = new Part();
          petal(
            one,
            { reach, wide, curl: 0.12 },
            [side > 0 ? '#4aa3e0' : MEADOW.orange, side > 0 ? '#c2e6ff' : MEADOW.amber],
            1,
          );
          small.join(one, { turn: [0, way * turn, 0] });
        }
      small.add('gloss', blob(1), { size: [0.05, 0.06, 0.3], colour: MEADOW.black });
      part.join(small, {
        at: [side * 1.7, 2.75, 5.72],
        turn: [Math.PI / 2 - 0.25, side * 0.0, side * 0.25],
      });
      bar(part, 'metal', [side * 1.7, 2.2, 5.7], [side * 1.7, 2.7, 5.7], 0.02, MEADOW.stem, 2);
    }
  for (const side of [-1, 1]) {
    for (const [x, z, tall, size, kind] of [
      [14.4, 3.8, 2.3, 1.2, 0],
      [15.3, 4.4, 1.7, 0.95, 1],
      [13.7, 4.7, 1.3, 0.8, 2],
      [16.6, 3.4, 2.7, 1.3, 3],
      [16.9, 4.7, 1.3, 0.8, 0],
      [16.2, -4.3, 2.6, 1.25, 1],
      [14.9, -4.8, 1.8, 1.0, 2],
      [17.0, -2.7, 2.0, 1.05, 0],
      [3.0, -4.6, 1.9, 1.0, 3],
      [2.0, -4.9, 1.4, 0.85, 1],
    ] as const)
      bloom(part, [side * x, 0, z], tall, size, cycle(FLOWERS, kind + (side > 0 ? 1 : 0)), detail);
    toadstool(part, [side * 16.2, 0, 0.2], 1.35, '#d8402f', detail);
    toadstool(part, [side * 15.2, 0, 1.1], 0.85, '#e8893a', detail);
    toadstool(part, [side * 16.9, 0, 1.4], 0.65, '#d8402f', detail);
    bush(part, [side * 14.4, 0, -3.7], 0.6, detail);
    bush(part, [side * 0.9, 0, -4.2], 0.55, detail);
  }
  caterpillar(part, [16.4, 0, -1.6], 0.5, detail);
  caterpillar(part, [-13.5, 0, -1.7], -0.3, detail);
  tufts(
    part,
    Array.from(
      { length: 44 },
      (_, index) =>
        [
          (index % 2 ? 1 : -1) * (13.2 + ((index * 0.61) % 4.2)),
          -5 + ((index * 0.83) % 9.9),
        ] as const,
    ),
    0,
    detail,
    ['#ffffff', '#ffd45c', '#f7a9c4'],
  );
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    wheel: wing(detail),
    ...Object.fromEntries(
      FLOWERS.map((flower, index) => [`cabin-${index}`, cabin(flower, detail)]),
    ),
  }),
  shading: 0.45,
  isApart: true,
} satisfies ModelSource;
