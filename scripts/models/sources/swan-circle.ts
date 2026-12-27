import { CylinderGeometry, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { PAINT, bar, lantern, tube } from '../kit/fairground.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { Blades } from '../kit/plants.ts';
import { around, blob, coil, halo, polar, roof, surroundings } from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { ball, blend, carve, egg, limb, sculpt } from '../kit/sculpt.ts';
import {
  TURN,
  band,
  bench,
  deckRings,
  eyes,
  glint,
  nameBoard,
  saddle,
  stirrups,
  turned,
  twoSided,
} from '../kit/wheels.ts';

/** The level of the pond, and the radius of the wall round it. */
const POND = 0.32;
const SHORE = 6.15;
const EAVES = 5.9;
const LAKE = {
  deep: '#2f7f95',
  shallow: '#54a9b4',
  feather: '#fbfaf5',
  shade: '#dfe6ee',
  beak: '#f0892c',
  mask: '#1d1b1c',
  gold: '#e2b04a',
  blush: '#f3b8c4',
  lilac: '#c9bfe6',
  leaf: '#4c8f4a',
  stone: '#cfc8ba',
} as const;

/** Overlapping feathers in a row. Each has a root, a direction and a length. */
function feathers(
  part: Part,
  count: number,
  at: (share: number) => { root: Point; tip: Point; wide: number },
  colours: readonly string[],
  detail: Detail,
  isFlat = false,
): void {
  for (let index = 0; index < count; index++) {
    const share = count === 1 ? 0.5 : index / (count - 1);
    const { root, tip, wide } = at(share);
    const way = new Vector3(...tip).sub(new Vector3(...root));
    // A wing shows its feathers to the side, and a tail shows them from above.
    const across = isFlat ? new Vector3(1, 0, 0) : new Vector3(0, way.z, -way.y).normalize();
    twoSided(
      part,
      'gloss',
      2,
      pick(detail, 5, 3, 1),
      (u, v) => {
        const half = (u - 0.5) * wide * Math.sin(Math.PI * (0.2 + v * 0.76)) ** 0.6;
        const lift = Math.sin(v * Math.PI) * 0.05 * way.length();
        return [
          root[0] + way.x * v + half * across.x,
          root[1] + way.y * v + half * across.y + lift,
          root[2] + way.z * v + half * across.z,
        ];
      },
      { colour: colours[index % colours.length] as string, vary: 0.03 },
    );
  }
}

/** The neck and head of a swan, bending from `foot` up to a head that looks along -Z. */
function neck(
  part: Part,
  line: readonly (readonly [number, number, number, number])[],
  cell: number,
  detail: Detail,
): void {
  const [x, y, z] = line.at(-1) as readonly [number, number, number, number];
  const form = blend(
    0.05,
    coil(line),
    egg([x, y + 0.02, z - 0.06], [0.1, 0.105, 0.15]),
    limb([x, y, z - 0.16], [x, y - 0.045, z - 0.36], 0.058, 0.032),
    ball([x, y + 0.055, z - 0.2], 0.042),
  );
  const low = [0, 1, 2].map(
    (axis) => Math.min(...line.map((point) => point[axis] as number)) - 0.26,
  );
  const high = [0, 1, 2].map(
    (axis) => Math.max(...line.map((point) => point[axis] as number)) + 0.26,
  );
  part.add(
    'gloss',
    sculpt(
      form,
      [low[0] as number, low[1] as number, z - 0.46],
      high as unknown as Point,
      cell,
      (_, py, pz) => {
        if (pz > z - 0.15 || py < y - 0.2) return LAKE.feather;
        return pz > z - 0.215 ? LAKE.mask : LAKE.beak;
      },
    ),
  );
  if (detail === 2) return;
  const face = new Part();
  eyes(face, [0.086, 0.045, -0.11], 0.02, detail);
  part.join(face, { at: [x, y, z] });
}

function swan(cushion: string, hasCrown: boolean, detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.066, 0.1, 0.18);
  const hull = carve(
    0.06,
    blend(
      0.12,
      egg([0, -0.24, 0.18], [0.76, 0.5, 1.1]),
      egg([0, -0.16, -0.6], [0.42, 0.4, 0.5]),
      limb([0, -0.05, 0.95], [0, 0.18, 1.32], 0.26, 0.07),
    ),
    egg([0, 0.26, -0.02], [0.61, 0.62, 0.68]),
  );
  part.add(
    'gloss',
    sculpt(hull, [-0.86, -0.8, -1.2], [0.86, 0.42, 1.5], cell, (x, y, z) =>
      Math.hypot(x / 0.66, (z + 0.02) / 0.74) < 1 && y < 0.2 && y > -0.42
        ? '#efe4d2'
        : LAKE.feather,
    ),
  );
  neck(
    part,
    [
      [0, -0.12, -0.78, 0.23],
      [0, 0.12, -1.06, 0.15],
      [0, 0.42, -1.14, 0.115],
      [0, 0.72, -1.03, 0.1],
      [0, 0.96, -1.01, 0.092],
      [0, 1.09, -1.12, 0.092],
    ],
    pick(detail, 0.042, 0.07, 0.13),
    detail,
  );
  for (const side of [-1, 1]) {
    // Two layers of long feathers sweep up and back, and arch over the sides.
    for (const [layer, count] of [
      [0, pick(detail, 9, 6, 3)],
      [1, pick(detail, 8, 5, 0)],
    ] as const)
      feathers(
        part,
        count,
        (share) => ({
          root: [
            side * (0.7 + layer * 0.035),
            -0.3 + share * 0.12 + layer * 0.03,
            -0.5 + share * 0.78,
          ],
          tip: [
            side * (0.8 + 0.05 * Math.sin(share * 3) - layer * 0.02),
            0.12 + share * 0.56 - layer * 0.2,
            0.32 + share * 1.08 - layer * 0.22,
          ],
          wide: 0.3 - layer * 0.04,
        }),
        layer ? ['#ffffff'] : [LAKE.feather, LAKE.shade],
        detail,
      );
  }
  feathers(
    part,
    pick(detail, 5, 5, 0),
    (share) => ({
      root: [(share - 0.5) * 0.24, 0.02, 1.02],
      tip: [(share - 0.5) * 0.66, 0.5 - Math.abs(share - 0.5) * 0.3, 1.56],
      wide: 0.24,
    }),
    [LAKE.shade, '#ffffff'],
    detail,
    true,
  );
  bench(
    part,
    { at: [0, 0, 0], wide: 1.1, cushion, frame: LAKE.gold, back: 0.5, floor: 0.36 },
    detail,
  );
  if (detail === 2) return part;
  bar(part, 'gold', [-0.6, 0.27, -0.36], [0.6, 0.27, -0.36], 0.024, PAINT.brass, detail);
  for (const side of [-1, 1]) {
    bar(
      part,
      'gold',
      [side * 0.6, 0.27, -0.36],
      [side * 0.63, -0.04, -0.12],
      0.022,
      PAINT.brass,
      detail,
    );
    // Ribbon reins, tied in a bow below its neck.
    part.add(
      'cloth',
      tube(
        [
          [side * 0.07, 0.98, -1.2],
          [side * 0.16, 0.66, -0.88],
          [side * 0.12, 0.27, -0.38],
        ],
        0.012,
        1,
      ),
      { colour: cushion },
    );
    part.add('cloth', blob(1), {
      at: [side * 0.1, 0.44, -1.27],
      turn: [0, 0, side * 0.5],
      size: [0.11, 0.065, 0.035],
      colour: cushion,
    });
  }
  part.add('cloth', new TorusGeometry(0.125, 0.026, 6, 18), {
    at: [0, 0.44, -1.135],
    turn: [Math.PI / 2, 0, 0],
    colour: cushion,
  });
  part.add('gold', blob(1), { at: [0, 0.44, -1.285], size: 0.04, colour: LAKE.gold });
  if (hasCrown) {
    part.add('gold', new CylinderGeometry(0.078, 0.062, 0.05, 14, 1, true), {
      at: [0, 1.215, -1.15],
      colour: LAKE.gold,
    });
    around(6, (angle) => {
      part.add('gold', new CylinderGeometry(0, 0.022, 0.09, 5), {
        at: [Math.sin(angle) * 0.075, 1.27, -1.15 + Math.cos(angle) * 0.075],
        colour: LAKE.gold,
      });
      part.add('gloss', blob(1), {
        at: [Math.sin(angle) * 0.075, 1.325, -1.15 + Math.cos(angle) * 0.075],
        size: 0.016,
        colour: '#ffffff',
      });
    });
  } else {
    // A water lily tucked behind its head.
    lily(part, [0.07, 1.17, -1.03], 0.1, LAKE.blush, detail);
  }
  return part;
}

/** A fluffy grey cygnet, for one. */
function cygnet(down: string, cloth: string, detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.042, 0.07, 0.13);
  const form = blend(
    0.08,
    egg([0, -0.38, 0.06], [0.31, 0.34, 0.62]),
    egg([0, -0.5, 0.0], [0.36, 0.3, 0.56]),
    limb([0, -0.24, 0.55], [0, -0.06, 0.78], 0.15, 0.05),
    coil([
      [0, -0.3, -0.44, 0.2],
      [0, -0.02, -0.62, 0.135],
      [0, 0.26, -0.62, 0.115],
    ]),
    egg([0, 0.37, -0.66], [0.15, 0.145, 0.16]),
    limb([0, 0.35, -0.8], [0, 0.31, -0.92], 0.055, 0.035),
  );
  part.add(
    'gloss',
    sculpt(form, [-0.44, -0.9, -1.04], [0.44, 0.6, 0.9], cell, (_, y, z) =>
      z < -0.82 && y > 0.2 ? '#4a4a52' : y < -0.5 ? '#efeae2' : down,
    ),
  );
  for (const side of [-1, 1])
    feathers(
      part,
      pick(detail, 5, 3, 0),
      (share) => ({
        root: [side * 0.33, -0.44 + share * 0.05, 0.1 + share * 0.22],
        tip: [side * 0.36, -0.3 + share * 0.24, 0.52 + share * 0.24],
        wide: 0.2,
      }),
      [down, '#f3efe8'],
      detail,
    );
  saddle(part, cloth, detail);
  stirrups(part, detail, 0.33);
  if (detail === 2) return part;
  eyes(part, [0.125, 0.4, -0.75], 0.024, detail);
  part.add('cloth', new TorusGeometry(0.15, 0.03, 6, 18), {
    at: [0, 0.02, -0.62],
    turn: [Math.PI / 2 - 0.2, 0, 0],
    colour: cloth,
  });
  // A curl of down on its head.
  for (const [dz, lean] of [
    [0, 0.3],
    [0.05, 0.8],
    [-0.04, -0.2],
  ] as const)
    part.add('gloss', blob(1), {
      at: [0, 0.54, -0.64 + dz],
      turn: [lean, 0, 0],
      size: [0.022, 0.06, 0.022],
      colour: '#f3efe8',
    });
  return part;
}

/** A water lily in flower. */
function lily(part: Part, at: Point, size: number, colour: string, detail: Detail): void {
  const petals = new Blades();
  for (const [count, out, rise, tone] of [
    [8, 1, 0.35, colour],
    [7, 0.72, 0.72, '#fff3f5'],
    [5, 0.4, 0.95, '#ffffff'],
  ] as const) {
    if (detail > 0 && count === 7) continue;
    around(count, (angle) => {
      const [x, , z] = polar(angle + rise, out * size, 0);
      petals.add({
        base: new Vector3(at[0] + x * 0.12, at[1], at[2] + z * 0.12),
        tip: new Vector3(at[0] + x, at[1] + rise * size * 0.8, at[2] + z),
        width: size * 0.5,
        facing: new Vector3(-x * 0.4, size, -z * 0.4).normalize(),
        colour: tone,
      });
    });
  }
  part.add('gloss', petals.geometry());
  if (detail < 2)
    part.add('gold', blob(1), {
      at: [at[0], at[1] + size * 0.3, at[2]],
      size: size * 0.2,
      colour: '#f2c53a',
    });
}

function lilyPad(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  const spin = random() * 6;
  part.add(
    'leaf',
    new CylinderGeometry(
      size,
      size * 0.96,
      0.03,
      pick(detail, 18, 10, 6),
      1,
      false,
      spin,
      TURN - 0.5,
    ),
    {
      at: [x, y + 0.012, z],
      colour: random() > 0.5 ? '#4f9950' : '#6bab4b',
      vary: 0.1,
    },
  );
}

function willow(part: Part, [x, , z]: Point, detail: Detail): void {
  const high = 3.5;
  part.add(
    'wood',
    tube(
      [
        [x, 0, z],
        [x + 0.1, 1.2, z],
        [x - 0.04, 2.4, z + 0.04],
        [x, high, z],
      ],
      0.17,
      detail,
    ),
    {
      colour: '#7a6248',
    },
  );
  part.add('leaf', blob(detail, 12), {
    at: [x, high + 0.15, z],
    size: [0.62, 0.42, 0.62],
    colour: '#7fae5a',
  });
  const strands = pick(detail, 62, 30, 10);
  around(strands, (angle, index) => {
    const out = 0.66 + (index % 3) * 0.24;
    const long = 1.5 + random() * 1.1;
    const top = high + 0.62 - (index % 3) * 0.1;
    twoSided(
      part,
      'leaf',
      1,
      pick(detail, 5, 3, 1),
      (u, v) => {
        const bow =
          out * Math.sin(Math.min(1, 0.12 + v * 1.6) * (Math.PI / 2)) +
          Math.sin(v * 4 + index) * 0.05;
        const wide = (u - 0.5) * (detail === 2 ? 0.5 : 0.17) * Math.sin(Math.PI * (0.3 + v * 0.68));
        const [dx, , dz] = polar(angle, bow, 0);
        return [
          x + dx + Math.cos(angle) * wide,
          top - long * v ** 1.25 + 0.12 * Math.sin(v * 3),
          z + dz - Math.sin(angle) * wide,
        ];
      },
      { colour: ['#86b75c', '#6fa24c', '#9cc76c'][index % 3] as string },
    );
  });
}

/** Bulrushes and long leaves by the water. */
function reeds(part: Part, [x, y, z]: Point, count: number, detail: Detail): void {
  if (detail === 2) return;
  const blades = new Blades();
  for (let index = 0; index < count; index++) {
    const [dx, dz] = [(random() - 0.5) * 0.75, (random() - 0.5) * 0.75];
    const high = 0.8 + random() * 0.65;
    const lean = (random() - 0.5) * 0.35;
    blades.add({
      base: new Vector3(x + dx, y, z + dz),
      tip: new Vector3(x + dx + lean, y + high, z + dz + lean * 0.6),
      width: 0.075,
      facing: new Vector3(random() - 0.5, 0.25, random() - 0.5).normalize(),
      colour: index % 2 ? '#5b9848' : '#78ad55',
      lift: 0.06,
    });
    if (index % 4) continue;
    bar(
      part,
      'leaf',
      [x + dx, y, z + dz],
      [x + dx + lean * 0.3, y + high * 1.12, z + dz],
      0.012,
      '#6f9a4b',
      2,
    );
    part.add('matte', blob(1), {
      at: [x + dx + lean * 0.3, y + high * 1.1, z + dz],
      size: [0.04, 0.14, 0.04],
      colour: '#6b4326',
    });
  }
  part.add('leaf', blades.geometry());
}

function deck(detail: Detail): Part {
  const part = new Part();
  // Heights here are from the level of the pond. A white column opens out like a flower.
  deckRings(
    part,
    {
      inner: 0.6,
      outer: 1.55,
      colours: ['#eee6d8', '#d9cfbe'],
      rings: 3,
      material: 'matte',
      y: 0.22,
    },
    detail,
  );
  turned(
    part,
    'gloss',
    [
      [1.2, 0.2],
      [1.15, 0.42],
      [0.8, 0.52],
      [0.62, 0.9],
      [0.5, 2],
      [0.55, 3],
      [0.85, 3.7],
      [1.4, 4.2],
      [1.5, 4.32],
    ],
    '#f4efe6',
    detail,
    [0, 0, 0],
    36,
  );
  for (const [radius, y] of [
    [1.0, 0.48],
    [0.53, 2],
    [1.43, 4.24],
  ] as const)
    band(part, 'gold', radius, y, 0.04, LAKE.gold, detail);
  // Eight ribs curve out over the riders. Each is a swan's neck, with a lantern in its beak.
  const ribs = 8;
  around(ribs, (angle, index) => {
    const rib = new Part();
    const line: (readonly [number, number, number, number])[] = [
      [0, 3.55, -0.7, 0.13],
      [0, 4.28, -1.9, 0.115],
      [0, 4.62, -3.3, 0.105],
      [0, 4.62, -4.6, 0.1],
      [0, 4.42, -5.5, 0.095],
      [0, 4.44, -5.98, 0.09],
    ];
    if (detail < 2) neck(rib, line, pick(detail, 0.085, 0.12, 0.2), detail);
    else
      rib.add(
        'gloss',
        tube(
          line.map(([x, y, z]) => [x, y, z] as const),
          0.1,
          2,
        ),
        { colour: LAKE.feather },
      );
    bar(rib, 'gold', [0, 4.36, -6.24], [0, 3.98, -6.24], 0.015, LAKE.gold, 2);
    lantern(rib, [0, 3.72, -6.24], 0.46, detail);
    part.join(rib, { turn: [0, angle, 0] });
    if (detail === 2) return;
    // A garland of lilies runs from one neck to the next.
    const next = angle + TURN / ribs;
    const swag = (share: number): Point =>
      polar(angle + (next - angle) * share, EAVES - 0.02, 4.32 - Math.sin(share * Math.PI) * 0.42);
    part.add(
      'leaf',
      tube(
        Array.from({ length: 9 }, (_, step) => swag(step / 8)),
        0.022,
        1,
      ),
      {
        colour: LAKE.leaf,
      },
    );
    for (let step = 1; step < 8; step++) {
      const at = swag(step / 8);
      if (step % 2) part.add('leaf', blob(1), { at, size: [0.12, 0.09, 0.12], colour: LAKE.leaf });
      else lily(part, at, 0.17, index % 2 ? LAKE.blush : LAKE.lilac, detail);
    }
  });
  roof(
    part,
    {
      outline: (share) => [
        0.55 + (EAVES - 0.55) * share,
        6.35 - 1.65 * share ** 0.75 - share ** 6 * 0.12,
      ],
      panels: 24,
      material: 'cloth',
      colours: ['#fdfbf6', '#d5e6f0', '#fdfbf6', '#f5d3da'],
      puff: 0.16,
      tongue: 0.3,
    },
    detail,
  );
  halo(part, 3.6, 5.24, 24, 0.045, detail);
  // On top, two swans bow to each other, and their necks make a heart.
  turned(
    part,
    'gold',
    [
      [0.95, 6.1],
      [0.9, 6.3],
      [0.5, 6.42],
      [0.42, 6.62],
      [1.0, 6.78],
      [0.98, 6.86],
      [0, 6.88],
    ],
    LAKE.gold,
    detail,
    [0, 0, 0],
    28,
  );
  for (const side of [-1, 1]) {
    const bird = new Part();
    const cell = pick(detail, 0.045, 0.075, 0.15);
    bird.add(
      'gloss',
      sculpt(
        blend(
          0.08,
          egg([0, 0.22, 0.52], [0.24, 0.24, 0.42]),
          limb([0, 0.28, 0.82], [0, 0.46, 1.1], 0.13, 0.03),
        ),
        [-0.4, -0.1, 0],
        [0.4, 0.62, 1.2],
        cell,
        () => LAKE.feather,
      ),
    );
    neck(
      bird,
      [
        [0, 0.26, 0.2, 0.14],
        [0, 0.5, 0.08, 0.1],
        [0, 0.82, 0.3, 0.08],
        [0, 1.12, 0.52, 0.072],
        [0, 1.38, 0.46, 0.066],
        [0, 1.42, 0.26, 0.064],
      ],
      cell * 0.8,
      detail,
    );
    for (const wing of [-1, 1])
      feathers(
        bird,
        pick(detail, 6, 4, 2),
        (share) => ({
          root: [wing * 0.2, 0.22 + share * 0.04, 0.3 + share * 0.3],
          tip: [wing * 0.32, 0.5 + share * 0.24, 0.72 + share * 0.42],
          wide: 0.2,
        }),
        [LAKE.feather, LAKE.shade],
        detail,
      );
    part.join(bird, {
      at: [0, 6.86, 0],
      turn: [0, side > 0 ? Math.PI / 2 : -Math.PI / 2, 0],
      size: 1.05,
    });
  }
  if (detail < 2) {
    // A small glowing heart hangs in the middle of the big one.
    const heart = new Part();
    heart.add(
      'glow',
      sculpt(
        (x, y, z) => {
          const [px, py] = [x * 1.15, y * 1.12 - 0.02];
          const flat = px * px + (py - 0.78 * Math.sqrt(Math.abs(px) * 0.2 + 0.0001)) ** 2 - 0.022;
          return flat * 2.4 + z * z * 3.2;
        },
        [-0.26, -0.26, -0.16],
        [0.26, 0.36, 0.16],
        pick(detail, 0.03, 0.05, 0.1),
        () => '#ff9db0',
      ),
    );
    part.join(heart, { at: [0, 7.72, 0], size: 1.05 });
    bar(part, 'gold', [0, 6.86, 0], [0, 7.55, 0], 0.02, LAKE.gold, detail);
  }
  return part;
}

function base(detail: Detail): Part {
  const part = new Part();
  // The pond, with a stone wall that people step over on little landings.
  deckRings(
    part,
    {
      inner: 1.3,
      outer: SHORE + 0.05,
      colours: [LAKE.deep, LAKE.deep, LAKE.shallow, LAKE.deep, LAKE.shallow],
      rings: 9,
      material: 'water',
      y: POND,
    },
    detail,
  );
  turned(
    part,
    'matte',
    [
      [SHORE + 0.62, 0],
      [SHORE + 0.58, 0.36],
      [SHORE + 0.5, 0.46],
      [SHORE + 0.1, 0.46],
      [SHORE, 0.4],
      [SHORE - 0.03, POND - 0.06],
    ],
    LAKE.stone,
    detail,
    [0, 0, 0],
    72,
  );
  turned(
    part,
    'matte',
    [
      [1.75, POND - 0.05],
      [1.66, POND + 0.13],
      [1.4, POND + 0.18],
      [0, POND + 0.18],
    ],
    LAKE.stone,
    detail,
    [0, 0, 0],
    36,
  );
  if (detail < 2) {
    around(44, (angle, index) =>
      part.add('matte', blob(detail, 8), {
        at: polar(angle + (index % 3) * 0.02, SHORE + 0.32, 0.45),
        size: [0.4, 0.11, 0.25],
        turn: [0, angle, 0],
        colour: ['#d9d3c6', '#c3bbab', '#cdc9c0'][index % 3] as string,
        vary: 0.08,
      }),
    );
    for (let index = 0; index < 34; index++) {
      // Lily pads keep to the still water between the swans and the cygnets, and near the wall.
      const isIn = index % 2 === 0;
      const angle = (index / 34) * TURN + random() * 0.1;
      const at = polar(angle, isIn ? 3.62 + random() * 0.2 : 5.86 + random() * 0.08, POND);
      lilyPad(part, at, isIn ? 0.24 + random() * 0.1 : 0.19 + random() * 0.05, detail);
      if (index % 5 === 0)
        lily(part, [at[0], POND + 0.04, at[2]], 0.17, index % 2 ? LAKE.blush : '#ffffff', detail);
    }
  }
  surroundings(
    part,
    { halfWidth: 7.2, halfDepth: 7.2, entrance: -3, exit: 3, until: 6.15, top: 0.5, round: 6.86 },
    detail,
  );
  for (const [x, z] of [
    [-6.15, -6.15],
    [6.15, -6.15],
    [6.15, 6.15],
    [-6.15, 6.15],
  ] as const) {
    const [sx, sz] = [Math.sign(x), Math.sign(z)];
    part.add('matte', blob(detail, 16), {
      at: [x, 0, z],
      size: [0.95, 0.14, 0.95],
      colour: '#7aa655',
    });
    if (z < 0) willow(part, [x, 0, z], detail);
    else {
      // A nest, with eggs in it.
      turned(
        part,
        'wood',
        [
          [0.52, 0.08],
          [0.58, 0.24],
          [0.44, 0.34],
          [0.3, 0.2],
          [0, 0.16],
        ],
        '#b08a54',
        detail,
        [x, 0, z],
        18,
      );
      for (const [dx, dz] of [
        [-0.13, 0.04],
        [0.13, 0.08],
        [0, -0.14],
      ] as const)
        part.add('gloss', new SphereGeometry(1, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
          at: [x + dx, 0.3, z + dz],
          size: [0.12, 0.16, 0.12],
          turn: [dz * 2, 0, -dx * 2],
          colour: '#e6efe6',
        });
    }
    reeds(part, [x - sx * 0.95, 0, z + sz * 0.55], pick(detail, 22, 10, 0), detail);
    reeds(part, [x + sx * 0.5, 0, z - sz * 1.0], pick(detail, 18, 8, 0), detail);
  }
  nameBoard(
    part,
    'SWAN CIRCLE',
    {
      at: [0, 1.45, 7.2],
      wide: 3.7,
      high: 0.7,
      board: '#f6f1e6',
      ink: '#2f6f86',
      edge: PAINT.gold,
      letters: 'gloss',
    },
    detail,
  );
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    lily(part, [side * 1.2, 1.86, 7.2], 0.3, LAKE.blush, detail);
    lily(part, [side * 0.62, 1.84, 7.2], 0.2, '#ffffff', detail);
    glint(part, [side * 0.3, 1.88, 7.2], 0.05, detail);
  }
  const emblem = new Part();
  neck(
    emblem,
    [
      [0, 0, 0.12, 0.13],
      [0, 0.22, -0.02, 0.1],
      [0, 0.5, 0.08, 0.075],
      [0, 0.72, 0.04, 0.07],
    ],
    0.045,
    detail,
  );
  part.join(emblem, { at: [0, 1.76, 7.2], turn: [0, -Math.PI / 2, 0] });
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    deck: deck(detail),
    'mount-0': swan('#c9486a', true, detail),
    'mount-1': swan('#3a7fa8', false, detail),
    'mount-2': swan('#7a5aa8', false, detail),
    'mount-3': cygnet('#b9b3ab', '#d9708a', detail),
    'mount-4': cygnet('#a7a9b0', '#4f97b8', detail),
  }),
  shading: 0.45,
  isApart: true,
} satisfies ModelSource;
