import { Color, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { crystals, drift, icicles, snowPine, snowy } from '../kit/explore-snow.ts';
import {
  blocks,
  chain,
  doorframe,
  forecourt,
  ground,
  lamplit,
  make,
  shape,
  shell,
  speck,
  tallWalls,
  tapered,
} from '../kit/explore-rooms.ts';
import { archway, bar, bulb, rounded, sheet, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource, Parts } from '../kit/part.ts';
import { darkness, definitionFor, lightUp } from '../kit/rooms.ts';
import type { Lamp } from '../kit/rooms.ts';
import { lettering } from '../kit/round.ts';
import { bump, faceted } from '../kit/scenery.ts';
import { ball, blend, carve, egg, limb, mirrored } from '../kit/sculpt.ts';
import { frontRuns, logFence } from '../kit/station.ts';
import { farFence } from '../kit/explore-drive.ts';

type Point = [number, number, number];
type Flat = [number, number];

const { motion } = definitionFor('ice-cave', 'walk-through');
const HALF: Flat = [10.2, 8.7];
const WAYS = [-6, 6] as const;
const HIGH = 4.4;
const FRONT = 3.35;
const FLOOR = 0.1;
const SNOW = '#f4f8fd';
const OAK = '#8a5a36';

const LAMPS: readonly Lamp[] = [
  { at: [-6, 3, 1], colour: '#bfeaff', reach: 5, power: 1.1 },
  { at: [-8.4, 1.6, -0.6], colour: '#8f9dff', reach: 3.4, power: 1.1 },
  { at: [-8, 2.4, -6], colour: '#ff8fe0', reach: 4.2, power: 1.35 },
  { at: [-5, 1.4, -6.6], colour: '#b69bff', reach: 3.6, power: 1.1 },
  { at: [-0.6, 0.4, -2.5], colour: '#3fe0ff', reach: 4.4, power: 1.35 },
  { at: [2, 3.2, 1.6], colour: '#bfeaff', reach: 4.6, power: 0.95 },
  { at: [0.4, 3, -6.6], colour: '#7dffd8', reach: 4.6, power: 1.1 },
  { at: [7.4, 3.2, -5.6], colour: '#ffd9a8', reach: 5, power: 1.05 },
  { at: [5.4, 1.6, -2.4], colour: '#6cc4ff', reach: 3.4, power: 0.95 },
  { at: [7.2, 2.8, 0.8], colour: '#ffb877', reach: 4.4, power: 1.05 },
];
const AMBIENT = '#8ea6c8';
const lit = lamplit(LAMPS, AMBIENT);

/** Old ice: deep blue in its hollows, pale on its shoulders. */
const ice = (x: number, y: number, z: number): Color => {
  const share = 0.5 + 0.5 * bump(x * 1.3, y * 1.6, z * 1.3);
  const band = 0.5 + 0.5 * Math.sin(y * 5 + 2 * bump(x * 0.7, y, z * 0.7));
  return new Color('#5fb4dc').lerp(new Color('#d6f1fc'), Math.min(1, share * 0.75 + band * 0.25));
};

function penguin(part: Part, detail: Detail, baby = false): void {
  const back = baby ? '#8e97a6' : '#27303f';
  shape(
    part,
    'matte',
    blend(0.05, egg([0, 0.36, 0], [0.21, 0.34, 0.19]), egg([0, 0.72, 0.02], [0.14, 0.14, 0.14])),
    [-0.3, 0, -0.3],
    [0.3, 0.95, 0.3],
    0.05,
    detail,
    (x, y, z) =>
      z > 0.035 + Math.abs(x) * 0.5 && y < 0.6
        ? '#fbfbf6'
        : z > 0.05 && y >= 0.6 && Math.abs(x) > 0.045 && y < 0.76
          ? '#fbfbf6'
          : back,
  );
  for (const side of [-1, 1]) {
    part.add('matte', new SphereGeometry(0.1, 10, 7), {
      at: [side * 0.225, 0.4, 0],
      size: [0.32, 2.1, 0.85],
      turn: [0, 0, side * 0.24],
      colour: back,
    });
    part.add('gloss', new SphereGeometry(0.07, 9, 6), {
      at: [side * 0.09, 0.025, 0.1],
      size: [0.8, 0.4, 1.4],
      colour: '#f2a13c',
    });
    part.add('gloss', new SphereGeometry(0.02, 7, 5), {
      at: [side * 0.06, 0.77, 0.135],
      colour: '#15171c',
    });
  }
  part.add('gloss', new CylinderGeometry(0, 0.035, 0.12, 7), {
    at: [0, 0.71, 0.2],
    turn: [Math.PI / 2, 0, 0],
    colour: '#f2a13c',
  });
}

/** A woolly mammoth that stands and faces -X, about 2.2 m high. */
function mammoth(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  const own = new Part();
  const wool = blend(
    0.16,
    egg([0.25, 1.35, 0], [0.92, 0.66, 0.52]),
    egg([-0.35, 1.72, 0], [0.42, 0.42, 0.4]),
    egg([-0.92, 1.72, 0], [0.36, 0.44, 0.36]),
    ...[-0.32, 0.72].flatMap((px) =>
      [-1, 1].map((side) => limb([px, 1.05, side * 0.28], [px, 0.16, side * 0.28], 0.25, 0.19)),
    ),
    chain(
      [
        [-1.2, 1.55, 0],
        [-1.5, 1.1, 0],
        [-1.52, 0.65, 0],
        [-1.72, 0.42, 0],
      ],
      0.19,
      0.09,
    ),
  );
  const shaggy = (px: number, py: number, pz: number) =>
    wool(px, py, pz) +
    0.035 * Math.sin(px * 17 + 5 * Math.sin(py * 4)) * Math.sin(pz * 15 + py * 3);
  shape(own, 'matte', shaggy, [-2.0, -0.05, -0.75], [1.35, 2.35, 0.75], 0.085, detail, (px, py) =>
    Math.sin(py * 9 + px * 15) > 0.35 ? '#8a5a38' : py < 0.16 ? '#5a4636' : '#74482c',
  );
  for (const side of [-1, 1]) {
    own.add(
      'gloss',
      tapered(
        [
          [-1.12, 1.4, side * 0.2],
          [-1.55, 0.95, side * 0.42],
          [-2.05, 0.95, side * 0.46],
          [-2.3, 1.4, side * 0.3],
          [-2.25, 1.75, side * 0.16],
        ],
        0.085,
        0.03,
        detail,
      ),
      { colour: '#f6ecd4' },
    );
    own.add('matte', new SphereGeometry(0.2, 12, 8), {
      at: [-0.75, 1.72, side * 0.38],
      size: [1, 1.25, 0.3],
      turn: [side * 0.3, 0, 0.2],
      colour: '#74482c',
    });
    if (detail < 2)
      own.add('gloss', new SphereGeometry(0.035, 8, 6), {
        at: [-1.19, 1.78, side * 0.22],
        colour: '#1b1512',
      });
  }
  part.join(own, { at: [x, y, z], size });
}

/** A bear of the far north, on all fours. It faces +Z. */
function bear(part: Part, at: Point, size: number, turn: number, detail: Detail): void {
  const own = new Part();
  const body = blend(
    0.14,
    egg([0, 1.0, -0.2], [0.5, 0.48, 0.95]),
    egg([0, 1.12, 0.62], [0.36, 0.36, 0.42]),
    egg([0, 1.28, 1.15], [0.28, 0.26, 0.32]),
    limb([0, 1.2, 1.35], [0, 1.16, 1.58], 0.15, 0.11),
    mirrored(limb([0.27, 0.85, 0.5], [0.29, 0.14, 0.62], 0.2, 0.16)),
    mirrored(limb([0.27, 0.85, -0.75], [0.29, 0.14, -0.72], 0.23, 0.17)),
    mirrored(limb([0.29, 0.1, 0.62], [0.29, 0.08, 0.8], 0.15, 0.13)),
    mirrored(limb([0.29, 0.1, -0.72], [0.29, 0.08, -0.55], 0.16, 0.13)),
    mirrored(ball([0.2, 1.52, 1.02], 0.09)),
  );
  shape(own, 'matte', body, [-0.75, -0.08, -1.3], [0.75, 1.75, 1.85], 0.075, detail, '#fbf8ee');
  own.add('gloss', new SphereGeometry(0.065, 9, 6), { at: [0, 1.2, 1.69], colour: '#22242b' });
  for (const side of [-1, 1])
    own.add('gloss', new SphereGeometry(0.035, 8, 6), {
      at: [side * 0.12, 1.38, 1.41],
      colour: '#22242b',
    });
  // A red scarf.
  own.add('cloth', new TorusGeometry(0.34, 0.085, 7, pick(detail, 24, 14, 8)), {
    at: [0, 1.19, 0.86],
    turn: [0.25, 0, 0],
    colour: '#d8352b',
  });
  own.add('cloth', rounded([0.2, 0.6, 0.07], 0.03, detail), {
    at: [0.24, 0.82, 0.98],
    turn: [-0.1, 0.2, 0.1],
    colour: '#d8352b',
  });
  part.join(own, { at, turn: [0, turn, 0], size });
}

function inside(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.5, 0.95, 3);
  const [from, to] = [
    [-9.6, -8.1],
    [9.6, 3],
  ] as [Flat, Flat];
  const trodden = (x: number, y: number, z: number) =>
    snowy(x, y, z).lerp(new Color('#9cd3ec'), Math.max(0, bump(x * 0.9 + 3, y, z * 0.9)) * 0.7);
  const flat = (a: Flat, b: Flat) => ground(part, a, b, FLOOR, trodden, cell);
  flat(from, [-3, to[1]]);
  flat([4.2, from[1]], to);
  flat([-3, -0.6], [4.2, to[1]]);
  flat([-3, from[1]], [4.2, -4.4]);
  // The lake, which glows from below, and the edge of the ice round it.
  ground(
    part,
    [-3, -4.4],
    [4.2, -0.6],
    (x, z) => 0.055 + 0.02 * bump(x * 4, 0, z * 4),
    (x, _y, z) => new Color(bump(x * 2.6, 1, z * 2.6) > 0.15 ? '#5fe8ff' : '#1f9fd0'),
    cell * 0.8,
    { material: 'glow' },
  );
  for (const z of [-0.6, -4.4])
    for (let lump = 0; lump < pick(detail, 13, 8, 3); lump++)
      part.add('gloss', faceted(new SphereGeometry(0.3, 7, 4)), {
        at: [-2.8 + lump * (6.8 / pick(detail, 12, 7, 2)), 0.0, z],
        size: [1.2, 0.42, 0.6 + 0.3 * Math.sin(lump * 2)],
        colour: '#d6f1fc',
      });
  ground(
    part,
    from,
    to,
    (x, z) => HIGH - 0.15 - 0.28 * Math.max(0, bump(x * 1.6, 2, z * 1.6)),
    ice,
    cell,
    { material: 'gloss', isDown: true },
  );
  blocks(part, tallWalls(motion), {
    colour: ice,
    material: 'gloss',
    cell: pick(detail, 0.42, 0.85, 3),
    amount: 0.1,
    fine: 3.1,
  });
  const frame = {
    top: 2.8,
    ceiling: HIGH,
    thick: 0.5,
    post: 0.26,
    colour: '#d6f1fc',
    fill: ice,
    material: 'gloss' as const,
    amount: 0.05,
  };
  for (const x of WAYS) doorframe(part, [x, 3], true, 1.9, frame);
  doorframe(part, [-5.6, -3], true, 1.5, frame);
  doorframe(part, [-3, -6], false, 1.5, frame);
  doorframe(part, [-3, 1.3], false, 1.5, frame);
  doorframe(part, [4.2, -6], false, 1.5, frame);
  doorframe(part, [7.3, -1.5], true, 1.5, frame);
  // Icicles hang from the ceiling, away from where people walk.
  if (detail < 2)
    for (let index = 0; index < pick(detail, 85, 40, 0); index++) {
      const [x, z] = [-9.2 + ((index * 0.618) % 1) * 18.4, -7.7 + ((index * 0.7549) % 1) * 10.4];
      const long = 0.35 + ((index * 0.383) % 1) * 0.75;
      part.add('gloss', new CylinderGeometry(0.02 + long * 0.11, 0.004, long, 6), {
        at: [x, HIGH - 0.15 - long / 2, z],
        colour: '#d9f3fd',
      });
    }
  // Ropes round the lake.
  for (const { from: a, to: b, top } of motion.walls.filter(({ top: up }) => up === 1.1)) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const posts = Math.max(1, Math.round(long / 1.3));
    const at = (share: number, y: number): Point => [
      a[0] + (b[0] - a[0]) * share,
      y,
      a[1] + (b[1] - a[1]) * share,
    ];
    for (let post = 0; post <= posts; post++) {
      bar(
        part,
        'wood',
        at(post / posts, -0.1),
        at(post / posts, top as number),
        0.05,
        OAK,
        detail === 0 ? 1 : 2,
      );
      part.add('matte', new SphereGeometry(0.075, 8, 5), {
        at: at(post / posts, (top as number) + 0.02),
        size: [1, 0.6, 1],
        colour: SNOW,
      });
      if (post === posts) continue;
      for (const y of [0.55, 0.95])
        part.add(
          'cloth',
          tube(
            [at(post / posts, y), at((post + 0.5) / posts, y - 0.1), at((post + 1) / posts, y)],
            0.025,
            detail,
          ),
          { colour: '#e2b45a' },
        );
    }
  }
  // The mammoth. The ice that has held him all this time has melted back as far as his shoulders.
  mammoth(part, [-0.35, 0.27, -2.55], 1, detail);
  const cracked = blend(
    0.12,
    (x, y, z) =>
      Math.max(Math.abs(x - 0.65) - 0.85, Math.abs(y - 1.35) - 1.3, Math.abs(z + 2.5) - 0.92),
    egg([-0.2, 0.55, -2.5], [0.85, 0.6, 0.9]),
  );
  shape(
    part,
    'gloss',
    (x, y, z) => cracked(x, y, z) + 0.1 * bump(x * 3.1, y * 3, z * 3.3),
    [-1.3, -0.1, -3.7],
    [1.75, 3, -1.3],
    0.15,
    detail,
    (x, y, z) => `#${ice(x * 1.6, y, z * 1.6).getHexString()}`,
  );
  part.add('gloss', faceted(new CylinderGeometry(1.75, 2.0, 0.34, 11)), {
    at: [-0.5, 0.1, -2.5],
    size: [1.15, 1, 0.78],
    colour: '#d6f1fc',
  });
  part.add(
    'matte',
    sheet(14, 4, (u, v): Point => [
      Math.sin(u * Math.PI * 2) * 1.75 * (1 - v),
      0.2 * Math.sin((v * Math.PI) / 2),
      Math.cos(u * Math.PI * 2) * 1.0 * (1 - v),
    ]),
    { at: [0.65, 2.62, -2.5], size: [0.5, 1, 0.9], colour: SNOW },
  );
  // The grotto of crystals, with a great geode.
  for (const [x, z, size, colour] of [
    [-9.0, -4.2, 1.1, '#ff8fe0'],
    [-9.1, -5.4, 0.8, '#b69bff'],
    [-6.7, -7.7, 1.2, '#6cc4ff'],
    [-3.6, -7.6, 1.3, '#b69bff'],
    [-3.5, -3.7, 0.8, '#7dffd8'],
    [-9.1, -3.5, 0.6, '#6cc4ff'],
  ] as const)
    crystals(part, [x, FLOOR, z], size, colour, detail);
  shape(
    part,
    'matte',
    carve(
      0.05,
      egg([-8.5, 0.9, -7.05], [0.95, 1.0, 0.95]),
      egg([-8.0, 1.55, -6.55], [0.85, 0.85, 0.85]),
    ),
    [-9.6, -0.1, -8.2],
    [-7.4, 2.1, -6],
    0.11,
    detail,
    (x, y, z) => (Math.hypot(x + 8.0, y - 1.55, z + 6.55) < 0.93 ? '#8d5fd0' : '#77808f'),
  );
  if (detail < 2)
    for (let gem = 0; gem < 26; gem++) {
      const [a, b] = [(gem * 2.4) % (Math.PI * 2), 0.15 + Math.sqrt(gem / 26) * 1.05];
      const out: Point = [
        -Math.sin(b) * Math.cos(a) * 0.6 - 0.55,
        -Math.sin(b) * Math.sin(a) * 0.6 - 0.35,
        -Math.cos(b) * 0.6 - 0.1,
      ];
      const far = Math.hypot(...out);
      part.add('glow', faceted(new CylinderGeometry(0.0, 0.07, 0.3, 5)), {
        at: [
          -8.0 + (out[0] / far) * 0.72,
          1.55 + (out[1] / far) * 0.72,
          -6.55 + (out[2] / far) * 0.72,
        ],
        turn: [Math.atan2(-out[2], -out[1]), 0, Math.atan2(out[0], -out[1])],
        colour: gem % 2 ? '#ff9ff0' : '#c9a5ff',
      });
    }
  // Stalagmites by the wall, and a snowman who came in from the warm.
  for (const [x, z, high] of [
    [-9.1, 2.3, 1.5],
    [-8.9, -2.3, 1.2],
    [-3.5, -2.4, 1.6],
    [-3.5, 2.6, 0.9],
    [-2.6, 2.6, 1.3],
    [3.8, 2.5, 1.5],
    [-2.6, -7.6, 1.7],
    [3.8, -7.7, 1.4],
    [4.7, -7.6, 1.6],
    [9.2, -7.5, 1.9],
    [9.1, -1.0, 1.1],
    [4.7, 2.5, 1.2],
  ] as const)
    part.add('gloss', faceted(new CylinderGeometry(0.02, 0.3, high, 7, 3)), {
      at: [x, FLOOR + high / 2 - 0.03, z],
      colour: ice,
    });
  snowman(part, [-9, FLOOR, 0.2], detail);
  // The shelf where penguins slide, and their pool of fish in a bucket.
  shape(
    part,
    'gloss',
    (x, y, z) =>
      blend(0.1, (px, py, pz) =>
        Math.max(Math.abs(px - 8.78) - 0.62, Math.abs(py - 0.5) - 0.48, Math.abs(pz + 4.5) - 1.52),
      )(x, y, z) +
      0.04 * bump(x * 4, y * 4, z * 4),
    [8, -0.1, -6.3],
    [9.6, 1.2, -2.7],
    0.13,
    detail,
    (_x, y) => (y > 0.85 ? SNOW : '#a9dcf2'),
  );
  part.add('metal', new CylinderGeometry(0.2, 0.15, 0.3, 14, 1, true), {
    at: [7.7, 0.25, -6.6],
    colour: '#9aa3b2',
  });
  for (let fish = 0; fish < pick(detail, 5, 3, 0); fish++)
    part.add('gloss', new SphereGeometry(0.06, 8, 5), {
      at: [7.7 + Math.sin(fish * 2) * 0.08, 0.4, -6.6 + Math.cos(fish * 2) * 0.08],
      size: [0.7, 2.4, 0.4],
      turn: [0.3 * Math.sin(fish), fish, 0.3],
      colour: '#7fb8e0',
    });
  part.join(
    make((own) => penguin(own, detail, true)),
    { at: [4.8, FLOOR, -3.9], turn: [0, 1.4, 0], size: 0.62 },
  );
  part.join(
    make((own) => penguin(own, detail, true)),
    { at: [4.75, FLOOR, -4.6], turn: [0, 1.0, 0], size: 0.55 },
  );
  igloo(part, [8.9, FLOOR, 1.3], 0.95, -2.2, detail);
  // Lanterns that keep the last room warm.
  for (const [x, z] of [
    [5, 1.9],
    [9.1, -0.6],
  ] as const) {
    part.add('bulb', rounded([0.22, 0.3, 0.22], 0.04, detail), {
      at: [x, 2.3, z],
      colour: '#ffcf7a',
    });
    bar(part, 'metal', [x, 2.45, z], [x, HIGH - 0.2, z], 0.012, '#3a3f4a', 2);
    part.add('metal', new CylinderGeometry(0.03, 0.2, 0.12, 6), {
      at: [x, 2.5, z],
      colour: '#3a3f4a',
    });
  }
  return lightUp(part, LAMPS, AMBIENT);
}

function snowman(part: Part, [x, y, z]: Point, detail: Detail): void {
  const own = new Part();
  shape(
    own,
    'matte',
    blend(0.05, ball([0, 0.38, 0], 0.42), ball([0, 0.95, 0], 0.3), ball([0, 1.38, 0], 0.21)),
    [-0.5, -0.05, -0.5],
    [0.5, 1.65, 0.5],
    0.075,
    detail,
    SNOW,
  );
  own.add('gloss', new CylinderGeometry(0, 0.045, 0.3, 8), {
    at: [0, 1.38, 0.33],
    turn: [Math.PI / 2, 0, 0],
    colour: '#f08a2c',
  });
  for (const side of [-1, 1]) {
    own.add('gloss', new SphereGeometry(0.03, 7, 5), {
      at: [side * 0.08, 1.45, 0.18],
      colour: '#22242b',
    });
    bar(own, 'wood', [side * 0.26, 1.0, 0], [side * 0.62, 1.25, 0.05], 0.025, '#6b4a35', 1);
  }
  own.add('cloth', new TorusGeometry(0.22, 0.06, 6, 18), {
    at: [0, 1.19, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: '#3f7fe0',
  });
  own.add('cloth', new CylinderGeometry(0.02, 0.2, 0.28, 14), {
    at: [0, 1.68, 0],
    turn: [0, 0, 0.1],
    colour: '#3f7fe0',
  });
  own.add('cloth', new SphereGeometry(0.07, 9, 6), { at: [-0.02, 1.84, 0], colour: SNOW });
  part.join(own, { at: [x, y, z], turn: [0, 1.2, 0] });
}

function igloo(part: Part, at: Point, size: number, turn: number, detail: Detail): void {
  const own = new Part();
  own.add(
    'matte',
    new SphereGeometry(
      1,
      pick(detail, 22, 14, 8),
      pick(detail, 10, 7, 4),
      0,
      Math.PI * 2,
      0,
      Math.PI / 2,
    ),
    { colour: '#c3dcef' },
  );
  for (let row = 0; row < pick(detail, 5, 4, 0); row++) {
    const angle = (row / 5.4) * (Math.PI / 2);
    const [r, y] = [Math.cos(angle + 0.12), Math.sin(angle + 0.12)];
    const count = Math.round(13 * r);
    for (let block = 0; block < count; block++) {
      const around = ((block + (row % 2) * 0.5) / count) * Math.PI * 2;
      if (y < 0.5 && Math.cos(around) > 0.86) continue;
      const brick = new Part();
      brick.add('matte', rounded([(2 * Math.PI * r) / count - 0.04, 0.25, 0.12], 0.03, 1), {
        at: [0, 0, r],
        turn: [-angle - 0.12, 0, 0],
        colour: SNOW,
        vary: 0.03,
      });
      own.join(brick, { at: [0, y, 0], turn: [0, around, 0] });
    }
  }
  own.add('matte', new TorusGeometry(0.42, 0.13, 6, 14, Math.PI), {
    at: [0, 0, 1.1],
    colour: SNOW,
  });
  own.add('bulb', new CylinderGeometry(0.36, 0.36, 0.03, 16, 1, false, -Math.PI / 2, Math.PI), {
    at: [0, 0, 1.03],
    turn: [Math.PI / 2, Math.PI, Math.PI],
    colour: '#ffc877',
  });
  part.join(own, { at, turn: [0, turn, 0], size });
}

function outside(detail: Detail): Part {
  const part = new Part();
  darkness(part, [-9.7, 0.015, -8.2], [9.7, 4.6, FRONT - 0.05]);
  shell(part, {
    from: [-9.9, -8.4],
    to: [9.9, FRONT],
    high: 4.8,
    doors: WAYS.map((at) => ({ at, width: 2.1, top: 2.8 })),
    colour: (x, y, z) => ice(x, y, z).lerp(new Color(SNOW), Math.max(0, (y - 3.4) * 0.6)),
    material: 'gloss',
    cell: pick(detail, 0.42, 0.9, 2.6),
    bulge: 0.62,
    fine: 1.5,
  });
  const top = (x: number, z: number) => {
    const edge = Math.min(10.5 - Math.abs(x), z + 8.95, FRONT + 0.75 - z);
    const hill = 2.2 * Math.exp(-(((x + 0.5) / 4.2) ** 2) - ((z + 3) / 3.4) ** 2);
    return edge < 0.05
      ? 4.05
      : 4.65 + 0.7 * Math.min(1, edge / 1.6) ** 0.5 + hill + 0.22 * bump(x * 1.1, 0, z * 1.1);
  };
  ground(part, [-10.45, -8.9], [10.45, FRONT + 0.7], top, snowy, pick(detail, 0.52, 1.1, 2.6));
  // Icicles all along the edge of the snow.
  icicles(part, [-10.2, 4.15, FRONT + 0.6], [10.2, 4.15, FRONT + 0.6], 62, 1.0, detail);
  icicles(part, [-10.3, 4.15, FRONT + 0.4], [-10.3, 4.15, -8.7], 30, 0.9, detail);
  icicles(part, [10.3, 4.15, FRONT + 0.4], [10.3, 4.15, -8.7], 30, 0.9, detail);
  icicles(part, [-10.2, 4.15, -8.75], [10.2, 4.15, -8.75], 44, 0.9, detail);
  // A crown of blue crystal bursts out of the top.
  const [cx, cz] = [-0.5, -3];
  crystals(part, [cx, 6.4, cz], 4.4, '#58c8f5', detail, { count: 9, material: 'gloss' });
  crystals(part, [cx + 2.0, 5.9, cz + 0.8], 2.2, '#8fe3ff', detail, { count: 5 });
  crystals(part, [cx - 2.1, 5.8, cz + 0.4], 2.0, '#8fe3ff', detail, { count: 5 });
  bear(part, [3.9, top(3.9, 0.9) - 0.06, 0.9], 1.35, 0.35, detail);
  for (const [x, z, turn, size] of [
    [-3.6, 2.2, 0.1, 1.25],
    [-2.6, 2.7, -0.2, 1.15],
    [-1.7, 2.4, 0.15, 1.2],
    [-8.4, 2.6, 0.5, 1.2],
    [8.7, 2.5, -0.4, 1.25],
  ] as const)
    part.join(
      make((own) => penguin(own, detail === 0 ? 1 : detail)),
      { at: [x, top(x, z) - 0.03, z], turn: [0, turn, 0], size },
    );
  for (const [x, z, high] of [
    [-8, -5.6, 3.6],
    [-6.2, -7, 3],
    [7.8, -5.8, 3.8],
    [6.3, -7.2, 2.9],
    [8.9, -2.6, 2.6],
    [-9, -1.6, 2.6],
  ] as const)
    snowPine(part, [x, top(x, z) - 0.1, z], high, detail);
  // Mouths of ice: a ragged arch with teeth round each door.
  for (const x of WAYS) {
    for (let block = 0; block < 11; block++) {
      const angle = ((block + 0.5) / 11) * Math.PI;
      const long = 0.75 + 0.35 * Math.abs(Math.sin(block * 2.7));
      part.add('gloss', faceted(rounded([long, 0.85, 1.1], 0.14, detail)), {
        at: [
          x + Math.cos(angle) * 1.55,
          Math.max(0.25, Math.sin(angle) * 2.0 + 0.95 * Math.min(1, Math.sin(angle) * 3)),
          FRONT + 0.55,
        ],
        turn: [0.1 * Math.sin(block), 0.15 * Math.cos(block * 2), angle],
        colour: block % 2 ? '#a9dcf2' : '#d6f1fc',
      });
    }
    icicles(part, [x - 0.95, 2.75, FRONT + 0.7], [x + 0.95, 2.75, FRONT + 0.7], 9, 0.42, detail);
    for (const side of [-1, 1])
      crystals(
        part,
        [x + side * 2.35, 0.05, FRONT + 1.0],
        1.0,
        x < 0 ? '#7dffd8' : '#ff9fe6',
        detail,
        { count: 5 },
      );
  }
  // The name, cut from ice above a bank of snow.
  part.add('gloss', faceted(rounded([6.9, 1.7, 0.4], 0.2, 1)), {
    at: [0, 2.35, FRONT + 0.85],
    colour: '#7cc8ea',
  });
  part.add('matte', rounded([7.0, 0.3, 0.55], 0.13, detail), {
    at: [0, 3.22, FRONT + 0.85],
    colour: SNOW,
  });
  lettering(
    part,
    'ICE CAVE',
    { at: [0, 2.35, FRONT + 1.08], height: 1.0, colour: '#f2fbff', material: 'glow' },
    detail,
  );
  icicles(part, [-3.3, 1.55, FRONT + 0.9], [3.3, 1.55, FRONT + 0.9], 24, 0.4, detail);
  drift(part, [-2, 0.05, FRONT + 1.0], [1.9, 1.0, 0.9], detail);
  drift(part, [1.9, 0.05, FRONT + 1.0], [2.0, 1.15, 0.9], detail);
  forecourt(part, HALF, FRONT, WAYS, snowy, '#b98550', detail);
  snowman(part, [2.4, 0.06, 6.6], detail);
  igloo(part, [-1.8, 0.05, 6.6], 1.2, 0.4, detail);
  for (const [x, z, high] of [
    [-9.2, 5.6, 3.2],
    [9.2, 5.8, 3.4],
    [-8.7, 7.5, 2.2],
    [8.8, 7.6, 2.4],
  ] as const)
    snowPine(part, [x, 0.05, z], high, detail);
  for (const x of [-7.4, -4.5, 4.5, 7.4]) {
    bar(part, 'wood', [x, 0, 7.6], [x, 2.2, 7.6], 0.07, OAK, detail === 0 ? 1 : 2);
    bulb(part, [x, 2.35, 7.6], 0.16, detail);
    part.add('matte', new CylinderGeometry(0.02, 0.24, 0.2, pick(detail, 10, 7, 5)), {
      at: [x, 2.55, 7.6],
      colour: SNOW,
    });
  }
  const runs: Flat[][] = [
    ...frontRuns(HALF[0], HALF[1], WAYS, 0.95),
    [HALF, [HALF[0], FRONT + 1]],
    [
      [-HALF[0], HALF[1]],
      [-HALF[0], FRONT + 1],
    ],
  ];
  if (detail === 2) farFence(part, runs, 1, OAK);
  else logFence(part, runs, { colour: OAK, high: 1, thick: 0.06 }, detail);
  WAYS.forEach((x, index) => archway(part, [x, 0, HALF[1]], index === 0, detail));
  return part;
}

function build(detail: Detail): Parts {
  if (detail === 2)
    return {
      static: outside(detail),
      ...Object.fromEntries(
        [
          'inside',
          'inside-floe',
          'inside-penguin',
          'inside-slider',
          'inside-tail',
          'inside-gem',
          'inside-snowflake',
        ].map((name) => [name, speck()]),
      ),
    };
  return {
    static: outside(detail),
    inside: inside(detail),
    'inside-floe': lit([2.4, 0.2, -2.5], (part) => {
      part.add('gloss', faceted(rounded([1.46, 0.3, 0.72], 0.07, 1)), {
        at: [0, -0.16, 0],
        colour: '#a9dcf2',
      });
      part.add('matte', rounded([1.36, 0.05, 0.64], 0.02, detail), {
        at: [0, -0.022, 0],
        colour: SNOW,
      });
    }),
    'inside-penguin': lit([8, 0.6, -4], (part) => penguin(part, detail)),
    'inside-slider': lit([9, 1, -4.4], (part) => {
      // It slides on its front, head first towards -Z.
      const prone = make((own) =>
        own.join(
          make((upright) => penguin(upright, detail)),
          { at: [0, 0.2, -0.4], turn: [Math.PI / 2, 0, 0] },
        ),
      );
      part.join(prone, { turn: [0, Math.PI, 0] });
    }),
    'inside-tail': lit([-2.5, 0.2, -3.6], (part) => {
      // The tail of a whale, which rises from the water and slips back.
      const tail = blend(
        0.08,
        chain(
          [
            [0, -0.6, 0],
            [0, 0.3, 0],
            [0, 0.85, 0.06],
          ],
          0.3,
          0.13,
        ),
        mirrored(
          chain(
            [
              [0.02, 0.85, 0.06],
              [0.36, 1.1, 0.1],
              [0.62, 1.12, 0.05],
            ],
            0.12,
            0.04,
          ),
        ),
      );
      shape(part, 'gloss', tail, [-0.8, -0.7, -0.35], [0.8, 1.35, 0.4], 0.07, detail, '#3f6f96');
    }),
    'inside-gem': make((part) => {
      for (const flip of [0, 1])
        part.add('glow', faceted(new CylinderGeometry(flip ? 0.24 : 0, flip ? 0 : 0.24, 0.36, 6)), {
          at: [0, flip ? -0.18 : 0.18, 0],
          colour: (_x, _y, _z, { x }) => (x > 0.2 ? '#ffd6fa' : x < -0.3 ? '#c56ae0' : '#ff9ff0'),
        });
    }),
    'inside-snowflake': make((part) => {
      // Big enough to hang as an ornament, and never to turn quickly.
      for (let arm = 0; arm < 6; arm++) {
        const own = new Part();
        own.box('glow', [0.035, 0.46, 0.035], { at: [0, 0.23, 0], colour: '#dff6ff' }, 9);
        for (const side of [-1, 1])
          for (const y of [0.2, 0.33])
            own.box(
              'glow',
              [0.028, 0.15, 0.028],
              { at: [side * 0.055, y + 0.05, 0], turn: [0, 0, -side * 0.85], colour: '#dff6ff' },
              9,
            );
        part.join(own, { turn: [0, 0, (arm * Math.PI) / 3] });
      }
      bar(part, 'metal', [0, 0.45, 0], [0, 1.1, 0], 0.006, '#cfe0f2', 2);
    }),
  };
}

export default { build, shading: 0.6 } satisfies ModelSource;
