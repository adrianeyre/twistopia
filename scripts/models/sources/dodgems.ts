import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import definition from '../../../src/simulation/content/rides/dodgems.json' with { type: 'json' };
import {
  PAINT,
  archway,
  bar,
  bulb,
  fenceRound,
  finial,
  flag,
  lathe,
  planks,
  railings,
  rounded,
  sheet,
  steps,
  tube,
} from '../kit/fairground.ts';
import { bush, letters } from '../kit/grounds.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blend, carve, egg, sculpt, slab } from '../kit/sculpt.ts';

type Point = [number, number, number];
type Flat = readonly [number, number];

const { motion } = definition;
const FLOOR = motion.floor;
const { halfWidth: WIDE, halfDepth: DEEP, corner: CORNER } = motion.ground;
/** The live mesh that the poles touch. */
const MESH = FLOOR + 2.85;
const EAVES = 4.05;
const TOP = 6.35;

/** A point on a rectangle with rounded corners, going round once from 0 to 1. */
function rim(share: number, grow: number): { at: Flat; out: number } {
  const radius = CORNER + grow;
  const [x, z] = [WIDE - CORNER, DEEP - CORNER];
  const arc = (Math.PI / 2) * radius;
  const pieces = [2 * x, arc, 2 * z, arc, 2 * x, arc, 2 * z, arc];
  let left = (((share % 1) + 1) % 1) * pieces.reduce((sum, size) => sum + size, 0);
  let index = 0;
  while (left > (pieces[index] as number)) left -= pieces[index++] as number;
  const quarter = Math.floor(index / 2);
  // Begins at the back left, and goes round by the right.
  const out = Math.PI - quarter * (Math.PI / 2);
  const corners: Flat[] = [
    [x, -z],
    [x, z],
    [-x, z],
    [-x, -z],
  ];
  const corner = corners[quarter] as Flat;
  if (index % 2) {
    const angle = out - left / radius;
    return {
      at: [corner[0] + Math.sin(angle) * radius, corner[1] + Math.cos(angle) * radius],
      out: angle,
    };
  }
  const before = corners[(quarter + 3) % 4] as Flat;
  const along = left / (pieces[index] as number);
  return {
    at: [
      before[0] + (corner[0] - before[0]) * along + Math.sin(out) * radius,
      before[1] + (corner[1] - before[1]) * along + Math.cos(out) * radius,
    ],
    out,
  };
}

/** A band that goes all the way round. Its outline is distance out and height. */
const band = (outline: readonly Flat[], along: number) =>
  sheet(outline.length - 1, along, (u, v) => {
    const [out, y] = outline[Math.round(u * (outline.length - 1))] as Flat;
    const { at } = rim(v, out);
    return [at[0], y, at[1]];
  });

function floor(part: Part, detail: Detail): void {
  part.box('matte', [23.6, 0.14, 17.6], { at: [0, 0.05, 0], colour: PAINT.concrete }, 1.4);
  // Steel plates, bolted down. Those near the corners are cut to the curve.
  const size = pick(detail, 1.2, 1.7, 5);
  const [across, down] = [Math.ceil((WIDE * 2) / size), Math.ceil((DEEP * 2) / size)];
  const inside = (x: number, z: number): Point => {
    const [cx, cz] = [WIDE - CORNER, DEEP - CORNER];
    const [dx, dz] = [Math.abs(x) - cx, Math.abs(z) - cz];
    const far = Math.hypot(dx, dz);
    if (dx <= 0 || dz <= 0 || far <= CORNER) return [x, FLOOR, z];
    return [
      Math.sign(x) * (cx + (dx / far) * CORNER),
      FLOOR,
      Math.sign(z) * (cz + (dz / far) * CORNER),
    ];
  };
  for (let column = 0; column < across; column++) {
    for (let row = 0; row < down; row++) {
      const gap = detail === 0 ? 0.008 : 0;
      const [x, z] = [
        (column / across - 0.5) * WIDE * 2 + gap,
        (row / down - 0.5) * DEEP * 2 + gap,
      ];
      const [w, d] = [(WIDE * 2) / across - gap * 2, (DEEP * 2) / down - gap * 2];
      part.add(
        'metal',
        sheet(
          detail === 0 ? 2 : 1,
          detail === 0 ? 2 : 1,
          (u, v) => inside(x + w * u, z + d * v),
          true,
        ),
        { colour: '#77808a', vary: 0.1 },
      );
    }
  }
  part.add(
    'matte',
    band(
      [
        [0.05, FLOOR - 0.012],
        [-0.06, FLOOR - 0.012],
      ],
      pick(detail, 90, 40, 20),
    ),
    {
      colour: '#202226',
    },
  );
  if (detail === 2) return;
  part.box('matte', [WIDE * 2 - 0.6, 0.02, DEEP * 2 - 0.6], {
    at: [0, FLOOR - 0.03, 0],
    colour: '#202226',
  });
  // A star painted in the middle of the floor.
  for (const [points, radius, colour, lift] of [
    [8, 2.5, PAINT.navy, 0.004],
    [8, 2.1, PAINT.yellow, 0.007],
    [8, 1.05, PAINT.red, 0.01],
  ] as const) {
    part.add(
      'matte',
      sheet(points * 2, 1, (u, v) => {
        const spike = Math.round(u * points * 2);
        const reach = v * radius * (spike % 2 && colour === PAINT.yellow ? 0.5 : 1);
        const angle = u * Math.PI * 2;
        return [Math.sin(angle) * reach, FLOOR + lift, Math.cos(angle) * reach];
      }),
      { colour },
    );
  }
}

function surround(part: Part, detail: Detail): void {
  const along = pick(detail, 132, 60, 26);
  // The bumper rail: a painted kickboard under thick rubber, with a steel strip on top.
  part.add(
    'gloss',
    band(
      [
        [0.02, FLOOR],
        [0.02, FLOOR + 0.17],
        [0.16, FLOOR + 0.17],
      ],
      along,
    ),
    { colour: PAINT.red },
  );
  part.add(
    'matte',
    band(
      [
        [0.1, FLOOR + 0.15],
        [0.01, FLOOR + 0.18],
        [0, FLOOR + 0.27],
        [0.03, FLOOR + 0.36],
        [0.12, FLOOR + 0.38],
      ],
      along,
    ),
    { colour: '#25262a' },
  );
  part.add(
    'metal',
    band(
      [
        [0.1, FLOOR + 0.375],
        [0.13, FLOOR + 0.4],
        [0.24, FLOOR + 0.4],
        [0.27, FLOOR + 0.37],
      ],
      along,
    ),
    { colour: PAINT.steel },
  );
  part.add(
    'gloss',
    band(
      [
        [0.27, FLOOR + 0.37],
        [0.27, FLOOR],
      ],
      along,
    ),
    { colour: PAINT.navy },
  );
  // The walk round the outside.
  const front = DEEP + 1.25;
  planks(part, [0, FLOOR, DEEP + 0.76], [23.4 - 1.2, 0.98], PAINT.pine, detail, 0.1);
  planks(part, [0, FLOOR, -DEEP - 0.76], [23.4 - 1.2, 0.98], PAINT.pine, detail, 0.1);
  for (const side of [-1, 1]) {
    part.box(
      'wood',
      [0.62, 0.1, DEEP * 2 + 0.6],
      { at: [side * (WIDE + 0.58), FLOOR - 0.05, 0], colour: PAINT.pine, vary: 0.1 },
      0.8,
    );
    // The corners between the walk and the curve of the floor.
    for (const end of [-1, 1]) {
      part.box('wood', [1.3, 0.09, 1.3], {
        at: [side * (WIDE - 0.05), FLOOR - 0.06, end * (DEEP - 0.05)],
        colour: PAINT.pine,
      });
    }
  }
  // Painted skirting hides the frame underneath.
  const panels = pick(detail, 26, 14, 1);
  for (const z of [front, -front]) {
    for (let index = 0; index < panels; index++) {
      const x = ((index + 0.5) / panels - 0.5) * 22.2;
      if (z > 0 && detail < 2 && Math.abs(Math.abs(x) - 4.5) < 0.8) continue;
      part.box(
        'gloss',
        [22.2 / panels - 0.04, FLOOR - 0.1, 0.06],
        { at: [x, FLOOR / 2 - 0.02, z], colour: index % 2 ? PAINT.cream : PAINT.red },
        9,
      );
    }
  }
  for (const x of [-11.1, 11.1]) {
    part.box('gloss', [0.06, FLOOR - 0.1, front * 2], {
      at: [x, FLOOR / 2 - 0.02, 0],
      colour: PAINT.red,
    });
  }
  for (const x of [-4.5, 4.5]) {
    steps(part, { x, front: 8.6, back: front, width: 1.7, top: FLOOR }, PAINT.pine, detail);
  }
}

const POSTS: readonly Flat[] = [
  ...[-9.9, -6.3, -2.1, 2.1, 6.3, 9.9].flatMap((x) => [
    [x, DEEP + 0.95] as const,
    [x, -DEEP - 0.95] as const,
  ]),
  ...[-2.6, 2.6].flatMap((z) => [[-WIDE - 0.72, z] as const, [WIDE + 0.72, z] as const]),
];

function posts(part: Part, detail: Detail): void {
  for (const [x, z] of POSTS) {
    part.add(
      'gloss',
      lathe(
        [
          [0.2, FLOOR],
          [0.2, FLOOR + 0.3],
          [0.13, FLOOR + 0.42],
          [0.1, FLOOR + 1.4],
          [0.12, FLOOR + 2.9],
          [0.2, FLOOR + 3.15],
          [0.24, EAVES],
        ],
        pick(detail, 18, 10, 6),
      ),
      {
        at: [x, 0, z],
        colour: (px, y, pz) =>
          y < FLOOR + 0.42 || y > FLOOR + 2.9
            ? PAINT.gold
            : Math.floor((Math.atan2(px - x, pz - z) / Math.PI) * 2 + y * 2.4) % 2
              ? PAINT.red
              : PAINT.cream,
      },
    );
    if (detail === 2) continue;
    for (const y of [FLOOR + 0.42, FLOOR + 1.45, FLOOR + 2.9]) {
      part.add(
        'gold',
        new TorusGeometry(0.13, 0.035, pick(detail, 5, 4, 3), pick(detail, 14, 8, 6)),
        {
          at: [x, y, z],
          turn: [Math.PI / 2, 0, 0],
          colour: PAINT.gold,
        },
      );
    }
    // A scrolled bracket on each side, under the eaves.
    const isEnd = Math.abs(z) < DEEP;
    for (const side of [-1, 1]) {
      const along = (out: number, y: number): Point =>
        isEnd ? [x, y, z + side * out] : [x + side * out, y, z];
      part.add(
        'gold',
        tube(
          [
            along(0.1, 3.05),
            along(0.24, 3.4),
            along(0.55, 3.55),
            along(0.7, 3.85),
            along(0.45, 3.9),
            along(0.42, 3.72),
          ],
          0.035,
          detail === 0 ? 1 : 2,
        ),
        { colour: PAINT.gold },
      );
    }
  }
}

/** The mesh overhead that carries the power, with rows of lamps along its beams. */
function ceiling(part: Part, detail: Detail): void {
  const [w, d] = [WIDE + 0.4, DEEP + 0.4];
  const gap = pick(detail, 0.6, 1.1, 3);
  for (let x = -w; x <= w + 0.01; x += gap) {
    part.box('metal', [0.018, 0.018, d * 2], { at: [x, MESH, 0], colour: PAINT.steel }, 9);
  }
  for (let z = -d; z <= d + 0.01; z += gap) {
    part.box('metal', [w * 2, 0.018, 0.018], { at: [0, MESH, z], colour: PAINT.steel }, 9);
  }
  for (const x of [-10.4, -6.3, -2.1, 2.1, 6.3, 10.4]) {
    part.box(
      'gloss',
      [0.14, 0.24, DEEP * 2 + 1.9],
      { at: [x, MESH + 0.5, 0], colour: PAINT.navy },
      1.4,
    );
    if (detail === 2) continue;
    for (let z = -6; z <= 6; z += detail === 0 ? 0.6 : 1.2) {
      bulb(part, [x, MESH + 0.35, z], 0.06, detail === 0 ? 1 : 1);
    }
    for (const z of [-4, 0, 4]) {
      bar(part, 'metal', [x, MESH, z], [x, MESH + 0.4, z], 0.02, PAINT.iron, 1);
    }
  }
}

const roofRim = (share: number, grow: number, y: number): Point => {
  const { at } = rim(share, 1.35 + grow);
  return [at[0], y, at[1]];
};

function roof(part: Part, detail: Detail): void {
  const stripes = 44;
  const [across, up] = [pick(detail, 5, 2, 1), pick(detail, 9, 4, 2)];
  for (let stripe = 0; stripe < stripes; stripe++) {
    const cloth = (u: number, v: number): Point => {
      const share = (stripe + u) / stripes;
      const edge = roofRim(share, 0.02, 0);
      // The ridge is a long, low rail along the middle.
      const ridge: Flat = [Math.min(6.4, Math.max(-6.4, edge[0])), 0];
      const sag = Math.sin(u * Math.PI) * 0.05 * (1 - v);
      return [
        edge[0] + (ridge[0] - edge[0]) * v,
        EAVES + 0.75 + (TOP - EAVES - 0.75) * v ** 1.35 + sag,
        edge[2] + (ridge[1] - edge[2]) * v,
      ];
    };
    const colour = stripe % 2 ? PAINT.cream : PAINT.blue;
    part.add('cloth', sheet(across, up, cloth, true), { colour });
    if (detail < 2)
      part.add(
        'cloth',
        sheet(1, 2, (u, v) => {
          const [x, y, z] = cloth(u, v);
          return [x, y - 0.04, z];
        }),
        { colour },
      );
    // The painted boards that run round the edge, each with a jewel in the middle.
    const from = roofRim(stripe / stripes, 0.12, 0);
    const to = roofRim((stripe + 1) / stripes, 0.12, 0);
    const [dx, dz] = [to[0] - from[0], to[2] - from[2]];
    const turn = Math.atan2(-dz, dx) + Math.PI;
    const at = (out: number, y: number): Point => [
      (from[0] + to[0]) / 2 + Math.sin(turn) * out,
      y,
      (from[2] + to[2]) / 2 + Math.cos(turn) * out,
    ];
    const size = Math.hypot(dx, dz);
    part.add('gloss', rounded([size + 0.03, 0.82, 0.09], 0.03, detail === 0 ? 1 : 2), {
      at: at(0, EAVES + 0.35),
      turn: [0, turn, 0],
      colour: stripe % 2 ? PAINT.red : PAINT.cream,
    });
    if (detail === 2) continue;
    part.add('gloss', new SphereGeometry(0.24, pick(detail, 14, 8, 6), pick(detail, 7, 4, 4)), {
      at: at(0.05, EAVES + 0.35),
      turn: [0, turn, 0],
      size: [1.7, 0.95, 0.16],
      colour: stripe % 2 ? PAINT.yellow : PAINT.navy,
    });
    part.add(
      'gold',
      new TorusGeometry(0.24, 0.028, pick(detail, 5, 4, 4), pick(detail, 20, 12, 8)),
      {
        at: at(0.055, EAVES + 0.35),
        turn: [0, turn, 0],
        size: [1.72, 0.98, 1],
        colour: PAINT.gold,
      },
    );
    for (const y of [EAVES - 0.07, EAVES + 0.77]) {
      part.box(
        'gold',
        [size + 0.05, 0.05, 0.14],
        { at: at(0, y), turn: [0, turn, 0], colour: PAINT.gold },
        9,
      );
    }
    // Half-round tongues of cloth hang below.
    for (const half of [-0.25, 0.25]) {
      const tongue = sheet(6, 1, (u, v) => {
        const angle = u * Math.PI;
        return [-Math.cos(angle) * size * 0.25 * v, -Math.sin(angle) * 0.3 * v, 0];
      });
      const place = at(-0.05, EAVES - 0.08);
      for (const face of [0, Math.PI]) {
        part.add('cloth', tongue, {
          at: [
            place[0] + Math.cos(turn) * half * size,
            place[1],
            place[2] - Math.sin(turn) * half * size,
          ],
          turn: [0, turn + face, 0],
          colour: (stripe * 2 + (half > 0 ? 1 : 0)) % 2 ? PAINT.cream : PAINT.blue,
        });
      }
    }
    for (let light = 0; light < 3; light++) {
      const across_ = ((light + 0.5) / 3 - 0.5) * size;
      const place = at(0.08, EAVES + 0.84);
      bulb(
        part,
        [place[0] + Math.cos(turn) * across_, place[1], place[2] - Math.sin(turn) * across_],
        0.05,
        1,
      );
      const under = at(0.05, EAVES - 0.13);
      if (detail === 0) {
        bulb(
          part,
          [under[0] + Math.cos(turn) * across_, under[1], under[2] - Math.sin(turn) * across_],
          0.04,
          1,
        );
      }
    }
  }
  bar(part, 'gold', [-6.5, TOP, 0], [6.5, TOP, 0], 0.1, PAINT.gold, detail);
  for (const x of [-6.4, 0, 6.4]) {
    finial(part, [x, TOP + 0.02, 0], 0.4, detail);
  }
  for (const [x, colour] of [
    [-3.2, PAINT.yellow],
    [3.2, PAINT.blue],
  ] as const) {
    flag(part, [x, TOP, 0], 1.5, colour, detail);
  }
}

/** The name in lights, over the front. */
function sign(part: Part, detail: Detail): void {
  const z = DEEP + 1.62;
  const [low, high] = [EAVES + 0.55, EAVES + 2.05];
  const outline = (u: number): number => {
    const x = u * 2 - 1;
    return high + 0.5 * Math.cos(x * Math.PI * 0.5) ** 0.7 - (Math.abs(x) > 0.93 ? 0.35 : 0);
  };
  for (const [grow, depth, colour] of [
    [0.12, 0, PAINT.gold],
    [0, 0.05, PAINT.navy],
  ] as const) {
    for (const back of [false, true]) {
      part.add(
        grow ? 'gold' : 'gloss',
        sheet(
          pick(detail, 40, 20, 8),
          2,
          (u, v) => [
            (u - 0.5) * (7.6 + grow * 2),
            low - grow + (outline(u) + grow * 2 - low) * v,
            z + (back ? -0.05 : depth),
          ],
          back,
        ),
        { colour },
      );
    }
  }
  letters(
    part,
    'DODGEMS',
    { at: [0, low + 0.92, z + 0.1], height: 0.98, colour: PAINT.yellow, bulbs: true },
    detail,
  );
  if (detail === 2) return;
  for (let index = 0; index <= 30; index++) {
    const u = index / 30;
    bulb(part, [(u - 0.5) * 7.7, outline(u) + 0.08, z + 0.05], 0.055, 1);
  }
  // Two stays keep it upright.
  for (const x of [-2.6, 2.6]) {
    bar(part, 'metal', [x, high - 0.1, z - 0.05], [x, EAVES + 1.1, z - 1.7], 0.03, PAINT.iron, 1);
  }
}

function building(detail: Detail): Part {
  const part = new Part();
  floor(part, detail);
  surround(part, detail);
  posts(part, detail);
  ceiling(part, detail);
  roof(part, detail);
  sign(part, detail);
  fenceRound(part, 11.7, 8.7, [-4.5, 4.5], detail);
  archway(part, [-4.5, 0, 8.7], true, detail);
  archway(part, [4.5, 0, 8.7], false, detail);
  // A rail between the two flights of steps, so that people wait in the right place.
  railings(
    part,
    [
      [
        [-3.4, FLOOR, DEEP + 1.15],
        [3.4, FLOOR, DEEP + 1.15],
      ],
      [
        [-10.8, FLOOR, DEEP + 1.15],
        [-5.6, FLOOR, DEEP + 1.15],
      ],
      [
        [5.6, FLOOR, DEEP + 1.15],
        [10.8, FLOOR, DEEP + 1.15],
      ],
    ],
    detail,
  );
  for (const [x, size] of [
    [-10.6, 0.8],
    [-9.4, 0.6],
    [10.6, 0.75],
    [9.3, 0.62],
    [0, 0.6],
  ] as const) {
    // Clipped bushes in painted tubs.
    part.add(
      'gloss',
      lathe(
        [
          [0, 0],
          [0.3, 0],
          [0.4, 0.42],
          [0.45, 0.42],
          [0.45, 0.5],
          [0.3, 0.5],
        ],
        pick(detail, 18, 10, 6),
      ),
      { at: [x, 0.12, 8.15], size, colour: PAINT.teal },
    );
    bush(part, [x, 0.12 + 0.36 * size, 8.15], size * 0.72, detail);
  }
  return part;
}

interface Look {
  readonly body: string;
  readonly trim: string;
  readonly seat: string;
}

/** One car, standing on the floor and facing -Z. */
function car({ body, trim, seat }: Look, detail: Detail): Part {
  const part = new Part();
  const { length, width } = motion.car;
  const cell = pick(detail, 0.066, 0.1, 0.17);
  const half = (length - width) / 2;
  // The rubber bumper is the shape that the cars bump with, so it must match the definition.
  const ringAt = (share: number, radius: number, y: number): Point => {
    const angle = share * Math.PI * 2;
    const [x, z] = [Math.sin(angle) * radius, Math.cos(angle) * radius];
    return [x, y, z + Math.sign(z) * half];
  };
  const around = pick(detail, 40, 22, 12);
  const profile: readonly Flat[] = [
    [0.52, 0.12],
    [0.62, 0.12],
    [0.668, 0.17],
    [0.675, 0.25],
    [0.65, 0.32],
    [0.55, 0.34],
  ];
  part.add(
    'matte',
    sheet(
      profile.length - 1,
      around,
      (u, v) => {
        const [radius, y] = profile[Math.round(u * (profile.length - 1))] as Flat;
        return ringAt(v, radius, y);
      },
      true,
    ),
    { colour: '#232428' },
  );
  if (detail < 2) {
    part.add(
      'metal',
      sheet(1, around, (u, v) => ringAt(v, 0.679, 0.22 + u * 0.035), true),
      { colour: PAINT.steel },
    );
  }
  part.box('matte', [1, 0.08, 1.4], { at: [0, 0.13, 0], colour: '#232428' });
  const shell = carve(
    0.05,
    blend(
      0.16,
      slab([0, 0.36, 0.02], [0.55, 0.18, 0.78], 0.16),
      egg([0, 0.44, -0.58], [0.5, 0.25, 0.36]),
      slab([0, 0.62, 0.68], [0.5, 0.3, 0.16], 0.14),
      // A fin over each back corner.
      egg([-0.44, 0.62, 0.72], [0.09, 0.24, 0.26]),
      egg([0.44, 0.62, 0.72], [0.09, 0.24, 0.26]),
    ),
    slab([0, 0.72, 0.1], [0.445, 0.5, 0.45], 0.1),
  );
  part.add(
    'gloss',
    sculpt(shell, [-0.66, 0.14, -1], [0.66, 1.02, 0.98], cell, (x, y, z) =>
      Math.abs(x) < 0.11 && z < -0.2 && y > 0.4 ? trim : y < 0.34 ? trim : body,
    ),
  );
  // A padded bench.
  part.add('gloss', rounded([0.86, 0.14, 0.42], 0.06, detail), {
    at: [0, 0.33, 0.28],
    colour: seat,
  });
  part.add('gloss', rounded([0.86, 0.46, 0.13], 0.06, detail), {
    at: [0, 0.62, 0.54],
    turn: [0.14, 0, 0],
    colour: seat,
  });
  // The pole that brings the power down.
  bar(part, 'metal', [0, 0.8, 0.78], [0, MESH - FLOOR - 0.1, 0.84], 0.022, PAINT.steel, detail);
  if (detail === 2) return part;
  for (const x of [-0.29, 0, 0.29]) {
    for (const y of [0.52, 0.72]) {
      part.add('gold', new SphereGeometry(0.014, 6, 4), {
        at: [x, y, 0.475 + (y - 0.62) * 0.14],
        colour: PAINT.gold,
      });
    }
  }
  part.add(
    'metal',
    tube(
      [
        [0, MESH - FLOOR - 0.14, 0.84],
        [0, MESH - FLOOR - 0.03, 0.9],
        [0, MESH - FLOOR - 0.018, 1.04],
        [0, MESH - FLOOR - 0.05, 1.12],
      ],
      0.014,
      detail,
    ),
    { colour: '#c97a3c' },
  );
  // Little pennant on the pole.
  part.add(
    'cloth',
    sheet(4, 1, (u, v) => [
      Math.sin(u * 5) * 0.025,
      1.98 + (v - 0.5) * 0.2 * (1 - u),
      0.83 + u * 0.36,
    ]),
    { colour: trim },
  );
  part.add(
    'cloth',
    sheet(
      4,
      1,
      (u, v) => [Math.sin(u * 5) * 0.025, 1.98 + (v - 0.5) * 0.2 * (1 - u), 0.83 + u * 0.36],
      true,
    ),
    { colour: trim },
  );
  // Headlamps, a grille and a mascot on the nose.
  for (const side of [-1, 1]) {
    part.add('metal', new CylinderGeometry(0.088, 0.055, 0.12, pick(detail, 16, 9, 6)), {
      at: [side * 0.29, 0.56, -0.79],
      turn: [-Math.PI / 2, 0, 0],
      colour: PAINT.steel,
    });
    part.add('bulb', new SphereGeometry(0.074, pick(detail, 12, 7, 5), pick(detail, 8, 5, 4)), {
      at: [side * 0.29, 0.56, -0.84],
      size: [1, 1, 0.5],
      colour: PAINT.bulb,
    });
    part.add('bulb', new SphereGeometry(0.05, 8, 6), {
      at: [side * 0.44, 0.66, 0.965],
      size: [1, 1.5, 0.5],
      colour: '#ff5a3c',
    });
    // Chrome flashes along the sides.
    part.add(
      'metal',
      tube(
        [
          [side * 0.53, 0.42, -0.55],
          [side * 0.565, 0.46, -0.2],
          [side * 0.565, 0.47, 0.3],
          [side * 0.575, 0.5, 0.62],
        ],
        0.016,
        detail === 0 ? 1 : 2,
      ),
      { colour: PAINT.steel },
    );
  }
  for (let bar_ = 0; bar_ < 5; bar_++) {
    part.box('metal', [0.3, 0.012, 0.03], {
      at: [0, 0.38 + bar_ * 0.032, -0.915 + bar_ * 0.012],
      colour: PAINT.steel,
    });
  }
  part.add('gold', new SphereGeometry(0.035, 10, 7), { at: [0, 0.72, -0.62], colour: PAINT.gold });
  // The dashboard, and the column up to the wheel.
  const { x, y, z } = motion.car.steering;
  part.add('gloss', rounded([0.9, 0.12, 0.1], 0.04, detail), {
    at: [0, 0.62, -0.36],
    colour: trim,
  });
  bar(part, 'metal', [x, 0.55, -0.42], [x, y - 0.01, z - 0.02], 0.022, PAINT.iron, detail);
  part.add('gold', new CylinderGeometry(0.035, 0.035, 0.015, 12), {
    at: [0.12, 0.66, -0.31],
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.gold,
  });
  return part;
}

/** The driver's wheel. It faces +Z, towards the driver. */
function wheel(detail: Detail): Part {
  const part = new Part();
  part.add(
    'matte',
    new TorusGeometry(0.135, 0.017, pick(detail, 8, 5, 4), pick(detail, 26, 14, 8)),
    {
      colour: '#222327',
    },
  );
  part.add('metal', new CylinderGeometry(0.035, 0.035, 0.03, pick(detail, 12, 8, 5)), {
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.steel,
  });
  for (const angle of [Math.PI / 2, -Math.PI / 6, (-5 * Math.PI) / 6]) {
    bar(
      part,
      'metal',
      [0, 0, 0],
      [Math.cos(angle) * 0.13, Math.sin(angle) * 0.13, 0],
      0.01,
      PAINT.steel,
      detail === 0 ? 1 : 2,
    );
  }
  return part;
}

const LOOKS: readonly Look[] = [
  { body: PAINT.red, trim: PAINT.cream, seat: '#2a2b33' },
  { body: PAINT.blue, trim: PAINT.yellow, seat: PAINT.darkRed },
  { body: '#2f9a63', trim: PAINT.cream, seat: '#7a4a28' },
  { body: PAINT.yellow, trim: PAINT.navy, seat: PAINT.darkRed },
];

export default {
  build: (detail) => ({
    static: building(detail),
    wheel: wheel(detail),
    ...Object.fromEntries(LOOKS.map((look, index) => [`car-${index}`, car(look, detail)])),
  }),
  shading: 0.6,
} satisfies ModelSource;
