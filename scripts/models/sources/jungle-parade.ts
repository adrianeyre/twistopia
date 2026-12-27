import { CylinderGeometry, TorusGeometry } from 'three';
import { polygon } from '../kit/buildings.ts';
import { PAINT, bar, bulb, lantern, lathe, ring, rounded, sheet, tube } from '../kit/fairground.ts';
import { LEAF, bamboo, fern, frond, hibiscus, monkey, palm, toucan } from '../kit/jungle.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { around, blob, coil, cycle, lettering, plaque, polar, surroundings } from '../kit/round.ts';
import type { Point } from '../kit/round.ts';
import { ball, blend, carve, egg, limb, mirrored, sculpt, slab } from '../kit/sculpt.ts';
import type { Form } from '../kit/sculpt.ts';

const DECK = 7.3;
/** Heights on the deck are measured from its top. */
const CEILING = 4.75;
const EAVES = 7.6;
const FLOWERS = ['#e0457b', '#f08a2c', '#f2c02e', '#c43a3a'];

function trunk(part: Part, detail: Detail): void {
  // A great old tree holds the roof up. Its roots spread over the deck.
  const [round, high] = [pick(detail, 60, 30, 14), pick(detail, 26, 12, 5)];
  part.add(
    'wood',
    sheet(round, high, (u, v) => {
      const angle = u * Math.PI * 2;
      const y = v * (CEILING + 0.1);
      const flare = 0.75 * Math.max(0, 1 - y / 0.9) ** 2.2 * (1 + 0.5 * Math.cos(angle * 7 + 1));
      const crown = 1.3 * Math.max(0, (y - 3.5) / 1.35) ** 2;
      const bark =
        0.05 * Math.cos(angle * 16 + Math.sin(y * 1.6) * 1.2) +
        0.09 * Math.cos(angle * 5 + y * 0.5);
      return polar(angle, 1.15 + bark + flare + crown, y);
    }),
    { colour: (_, y) => (y < 0.35 ? '#6f7a45' : '#8b6440') },
  );
  around(6, (angle, index) => {
    const place = angle + 0.3;
    // Knot-holes with a warm light inside.
    const y = 2.35 + (index % 2) * 0.55;
    part.add(
      'gloss',
      new TorusGeometry(0.25, 0.075, pick(detail, 8, 5, 3), pick(detail, 22, 12, 8)),
      { at: polar(place, 1.25, y), turn: [0, place, 0], size: [1, 1.25, 1], colour: '#5a3b22' },
    );
    part.add('bulb', new CylinderGeometry(0.24, 0.24, 0.06, pick(detail, 20, 10, 6)), {
      at: polar(place, 1.22, y),
      turn: [Math.PI / 2, 0, -place],
      size: [1, 1, 1.25],
      colour: '#ffcf7a',
    });
    if (detail === 2) return;
    // Vines wind up between them.
    const vine = Array.from({ length: 12 }, (_, step) =>
      polar(
        place + 0.5 + Math.sin(step * 0.9 + index) * 0.16,
        1.27 + (step > 8 ? (step - 8) * 0.12 : step === 0 ? 0.35 : 0.02),
        step * 0.4,
      ),
    );
    part.add('gloss', tube(vine, 0.035, 1), { colour: LEAF.dark });
    vine.forEach(([x, vy, z], step) => {
      if (step % 2 || step === 0) return;
      const out = Math.atan2(x, z);
      for (const side of [-1, 1])
        frond(
          part,
          {
            at: [x, vy, z],
            turn: out + side * 0.9,
            length: 0.34,
            width: 0.2,
            rise: 0.05,
            droop: 0.16,
            colour: step % 4 ? LEAF.light : LEAF.mid,
          },
          1,
        );
      if (step % 4 === 0)
        hibiscus(
          part,
          polar(out, 1.36, vy + 0.16),
          [Math.PI / 2, 0, -out],
          0.11,
          cycle(FLOWERS, step / 4 + index),
          detail,
        );
    });
  });
  for (const [angle, y] of [
    [0.9, 2.95],
    [3.0, 3.0],
    [5.1, 2.9],
  ] as const) {
    if (detail === 2) break;
    bar(
      part,
      'wood',
      polar(angle, 1, y - 0.25),
      polar(angle, 1.75, y - 0.02),
      0.09,
      '#7d5937',
      detail,
    );
    toucan(
      part,
      [polar(angle, 1.62, 0)[0], y, polar(angle, 1.62, 0)[2]],
      angle + Math.PI,
      0.72,
      detail,
    );
  }
}

function roof(part: Part, detail: Detail): void {
  // Thatch underneath, on bamboo beams.
  part.add(
    'cloth',
    lathe(
      [
        [EAVES - 0.1, CEILING + 0.05],
        [4, CEILING + 0.28],
        [1.4, CEILING + 0.4],
      ],
      pick(detail, 72, 36, 16),
    ),
    { colour: (x, _, z) => (Math.sin(Math.atan2(x, z) * 72) > 0 ? '#cda962' : '#b98f4b') },
  );
  const beams = 18;
  around(beams, (angle, index) => {
    if (detail === 2) return;
    bamboo(part, polar(angle, 2.0, CEILING + 0.2), EAVES - 2.05, 0.06, 1, [
      Math.PI / 2 + 0.03,
      angle,
      0,
    ]);
    for (let light = 0; light < 5; light++)
      bulb(part, polar(angle, 2.9 + light * 1.0, CEILING + 0.1 - light * 0.03), 0.055, detail);
    if (index % 3 === 0)
      lantern(part, polar(angle + Math.PI / beams, 5.0, CEILING - 0.32), 0.5, detail);
  });
  for (const lift of [0, 0.62]) {
    part.add('gloss', ring(EAVES, 0.075, detail), {
      at: [0, CEILING + lift, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: '#b9a04e',
    });
  }
  // The solid middle of the canopy stops the sky from showing between the leaves.
  part.add(
    'leaf',
    lathe(
      [
        [EAVES + 0.05, CEILING + 0.5],
        [5.4, CEILING + 1.3],
        [3.2, CEILING + 2.4],
        [1.3, CEILING + 3.5],
        [0, CEILING + 3.9],
      ],
      pick(detail, 48, 24, 12),
    ),
    { colour: LEAF.dark },
  );

  // Three layers of giant leaves.
  const layers = [
    {
      count: 26,
      radius: 5.0,
      y: 1.65,
      length: 3.7,
      width: 2.0,
      rise: 0.25,
      droop: 1.45,
      colours: [LEAF.mid, LEAF.light],
    },
    {
      count: 18,
      radius: 2.8,
      y: 2.75,
      length: 3.5,
      width: 2.05,
      rise: 0.4,
      droop: 1.45,
      colours: [LEAF.light, '#4f9c44'],
    },
    {
      count: 12,
      radius: 0.6,
      y: 3.8,
      length: 3.2,
      width: 1.75,
      rise: 0.75,
      droop: 1.35,
      colours: ['#7dbd52', LEAF.mid],
    },
  ] as const;
  layers.forEach(({ count, radius, y, colours, ...leaf }, layer) => {
    around(
      count,
      (angle, index) =>
        frond(
          part,
          {
            ...leaf,
            at: polar(angle, radius, CEILING + y + (index % 2) * 0.07),
            turn: angle,
            colour: cycle(colours, index),
          },
          detail,
        ),
      layer * 0.5,
    );
  });
  // A row of flowers and a sign board run round the edge, under the tips of the leaves.
  around(beams, (angle, index) => {
    const turn: Point = [0, angle, 0];
    part.add('wood', rounded([2.35, 0.56, 0.09], 0.04, detail), {
      at: polar(angle, EAVES - 0.02, CEILING + 0.31),
      turn,
      colour: index % 2 ? '#8a5a33' : '#a06c3c',
      vary: 0.06,
    });
    if (detail === 2) return;
    hibiscus(
      part,
      polar(angle, EAVES + 0.05, CEILING + 0.31),
      [Math.PI / 2, 0, -angle],
      0.24,
      cycle(FLOWERS, index),
      detail,
    );
    for (const side of [-1, 1]) {
      const place = angle + side * 0.07;
      frond(
        part,
        {
          at: polar(place, EAVES + 0.07, CEILING + 0.31),
          turn: angle + side * 1.35,
          length: 0.52,
          width: 0.24,
          rise: 0.02,
          droop: 0.1,
          colour: LEAF.light,
        },
        1,
      );
      bulb(part, polar(angle + side * 0.115, EAVES + 0.07, CEILING + 0.31), 0.06, detail);
    }
    // Hanging vines.
    const drop = 0.5 + random() * 0.55;
    const edge = angle + Math.PI / beams;
    part.add(
      'gloss',
      tube(
        [
          polar(edge, EAVES - 0.05, CEILING + 0.1),
          polar(edge + 0.01, EAVES - 0.02, CEILING - drop * 0.5),
          polar(edge, EAVES - 0.05, CEILING - drop),
        ],
        0.02,
        1,
      ),
      { colour: LEAF.dark },
    );
    for (let step = 1; step < 5; step++) {
      frond(
        part,
        {
          at: polar(edge, EAVES - 0.04, CEILING + 0.05 - (drop * step) / 4),
          turn: edge + step * 2.2,
          length: 0.2,
          width: 0.12,
          rise: 0,
          droop: 0.12,
          colour: step % 2 ? LEAF.light : LEAF.mid,
        },
        1,
      );
    }
    hibiscus(
      part,
      polar(edge, EAVES - 0.05, CEILING - drop),
      [Math.PI, 0, 0],
      0.1,
      cycle(FLOWERS, index + 1),
      detail,
    );
  });
  if (detail < 2) {
    // The birds of the treetops.
    toucan(part, [0, CEILING + 4.05, 0], 0.4, 1.75, detail);
    around(3, (angle) =>
      toucan(part, polar(angle + 0.8, 3.6, CEILING + 2.55), angle + 0.8 + Math.PI, 0.95, detail),
    );
  }
}

function deck(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 80, 40, 18);
  const rings = pick(detail, 11, 4, 2);
  for (let index = 0; index < rings; index++) {
    const inner = 1 + ((DECK - 1) * index) / rings;
    const outer = 1 + ((DECK - 1) * (index + 1)) / rings - (detail === 0 ? 0.014 : 0);
    part.add(
      'wood',
      lathe(
        [
          [outer, -0.12],
          [outer, 0],
          [(inner + outer) / 2, 0],
          [inner, 0],
        ],
        sides,
      ),
      { colour: index % 4 === 1 ? '#8d9a57' : '#b78a55', vary: 0.1 },
    );
  }
  part.add('gloss', ring(DECK + 0.02, 0.09, detail), {
    at: [0, -0.04, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: '#b9a04e',
  });
  part.add('gloss', ring(DECK, 0.07, detail), {
    at: [0, -0.2, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: '#9b8440',
  });
  trunk(part, detail);
  roof(part, detail);
  return part;
}

/** The parts that every animal shares: a saddle, a blanket, stirrups and the pole. */
function harness(
  part: Part,
  {
    saddle,
    blanket,
    girth,
    belly,
  }: { saddle: string; blanket: string; girth: number; belly: number },
  detail: Detail,
): void {
  const cell = pick(detail, 0.036, 0.06, 0.12);
  const seat = carve(
    0.04,
    blend(
      0.05,
      egg([0, -0.06, 0.02], [0.2, 0.085, 0.3]),
      limb([-0.12, 0.05, 0.27], [0.12, 0.05, 0.27], 0.05),
      limb([-0.05, 0.05, -0.2], [0.05, 0.05, -0.2], 0.045),
    ),
    egg([0, 0.12, 0.05], [0.16, 0.11, 0.17]),
  );
  part.add(
    'gloss',
    sculpt(seat, [-0.3, -0.2, -0.36], [0.3, 0.16, 0.4], cell, () => saddle),
  );
  bamboo(part, [0, -1.95, -0.42], 5.5, 0.034, detail === 0 ? 1 : detail, [0, 0, 0], '#caa84a');
  if (detail === 2) return;
  part.add('cloth', new CylinderGeometry(girth, girth, 0.62, 24, 3, true, -1.6, 3.2), {
    at: [0, belly, 0.04],
    turn: [Math.PI / 2, 0, Math.PI],
    colour: blanket,
  });
  for (const z of [-0.27, 0.35])
    part.add('gold', new TorusGeometry(girth + 0.003, 0.017, 6, 28), {
      at: [0, belly, z],
      colour: PAINT.gold,
    });
  for (const side of [-1, 1]) {
    for (let bead = 0; bead < 6; bead++) {
      part.add('gold', blob(1), {
        at: [side * (girth + 0.01), belly - 0.03, -0.22 + bead * 0.105],
        size: 0.028,
        colour: bead % 2 ? PAINT.gold : cycle(FLOWERS, bead),
      });
    }
    part.add('metal', new CylinderGeometry(0.01, 0.01, 0.42, 5), {
      at: [side * 0.29, -0.28, -0.05],
      colour: PAINT.iron,
    });
    part.add('gold', new TorusGeometry(0.06, 0.012, 6, 14), {
      at: [side * 0.3, -0.53, -0.05],
      turn: [0, Math.PI / 2, 0],
      colour: PAINT.brass,
    });
  }
}

const eyes = (part: Part, [x, y, z]: Point, size: number, detail: Detail) => {
  if (detail === 2) return;
  for (const side of [-1, 1]) {
    part.add('gloss', blob(1), { at: [side * x, y, z], size, colour: '#17120e' });
    part.add('gloss', blob(1), {
      at: [side * (x + size * 0.5), y + size * 0.45, z - size * 0.55],
      size: size * 0.32,
      colour: PAINT.white,
    });
  }
};

/** Four legs in mid-stride. Each has a hip, a knee and a foot. */
const legs = (at: {
  x: number;
  hip: number;
  knee: number;
  foot: number;
  front: number;
  back: number;
  thick: number;
  thin: number;
}): Form[] =>
  [
    [-1, at.front, -0.17],
    [1, at.front, 0.12],
    [-1, at.back, 0.13],
    [1, at.back, -0.13],
  ].flatMap(([side, z, swing]) => {
    const [x, from, step] = [(side as number) * at.x, z as number, swing as number];
    const bend = from + step * 0.45 + (z === at.back ? 0.05 : -0.05);
    return [
      limb([x, at.hip, from], [x * 1.02, at.knee, bend], at.thick, at.thin * 1.1),
      limb([x * 1.02, at.knee, bend], [x, at.foot, from + step], at.thin, at.thin * 0.95),
    ];
  });

function elephant(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.04, 0.068, 0.13);
  const form = blend(
    0.09,
    egg([0, -0.4, 0.18], [0.33, 0.34, 0.5]),
    egg([0, -0.36, -0.32], [0.29, 0.3, 0.34]),
    egg([0, -0.02, -0.82], [0.25, 0.27, 0.25]),
    limb([0, -0.26, -0.4], [0, -0.1, -0.76], 0.23, 0.2),
    coil(
      [
        [0, -0.12, -1.0, 0.115],
        [0, -0.33, -1.14, 0.095],
        [0, -0.4, -1.32, 0.08],
        [0, -0.24, -1.47, 0.066],
        [0, 0.02, -1.46, 0.058],
        [0, 0.12, -1.36, 0.055],
      ],
      detail === 2 ? undefined : { depth: 0.008, each: 0.07 },
    ),
    mirrored(
      blend(
        0.03,
        egg([0.36, 0.0, -0.68], [0.19, 0.27, 0.045]),
        limb([0.2, 0.05, -0.72], [0.34, 0.05, -0.68], 0.05),
      ),
    ),
    ...legs({
      x: 0.17,
      hip: -0.55,
      knee: -0.9,
      foot: -1.22,
      front: -0.36,
      back: 0.42,
      thick: 0.15,
      thin: 0.12,
    }),
    limb([0, -0.24, 0.64], [0, -0.62, 0.78], 0.035, 0.022),
    ball([0, -0.66, 0.79], 0.04),
  );
  part.add(
    'gloss',
    sculpt(
      carve(0.02, form, slab([0, -1.5, 0], [1, 0.2, 2], 0.01)),
      [-0.62, -1.34, -1.62],
      [0.62, 0.34, 0.9],
      cell,
      (x, _, z) => (Math.abs(x) > 0.3 && z < -0.7 ? '#d9a3a0' : '#8d97a3'),
    ),
  );
  harness(part, { saddle: '#8c2433', blanket: '#d8782a', girth: 0.352, belly: -0.41 }, detail);
  eyes(part, [0.2, 0.05, -0.98], 0.032, detail);
  if (detail === 2) return part;
  for (const side of [-1, 1]) {
    part.add(
      'gloss',
      tube(
        [
          [side * 0.12, -0.2, -1.0],
          [side * 0.16, -0.31, -1.14],
          [side * 0.15, -0.29, -1.28],
        ],
        0.03,
        1,
      ),
      { colour: PAINT.white },
    );
    for (const [z, step] of [
      [-0.36, side < 0 ? -0.17 : 0.12],
      [0.42, side < 0 ? 0.13 : -0.13],
    ] as const) {
      for (const toe of [-1, 0, 1])
        part.add('gloss', blob(1), {
          at: [side * 0.17 + toe * 0.065, -1.27, z + step - 0.115 + Math.abs(toe) * 0.03],
          size: [0.032, 0.035, 0.02],
          colour: '#efe6d2',
        });
    }
  }
  // A jewelled cap.
  part.add('gold', blob(detail, 18), {
    at: [0, 0.11, -0.93],
    turn: [0.7, 0, 0],
    size: [0.15, 0.1, 0.17],
    colour: PAINT.gold,
  });
  part.add('gloss', blob(1), {
    at: [0, 0.12, -1.08],
    size: [0.05, 0.065, 0.03],
    colour: '#c23048',
  });
  around(5, (angle) =>
    part.add('gloss', blob(1), {
      at: [Math.sin(angle) * 0.1, 0.12 + Math.cos(angle) * 0.1, -1.05 + Math.cos(angle) * 0.07],
      size: 0.02,
      colour: '#2f8fb0',
    }),
  );
  return part;
}

function tiger(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.031, 0.058, 0.11);
  const form = blend(
    0.07,
    limb([0, -0.3, 0.4], [0, -0.28, -0.34], 0.225, 0.235),
    limb([0, -0.2, -0.45], [0, 0.04, -0.74], 0.18, 0.15),
    egg([0, 0.12, -0.84], [0.19, 0.175, 0.17]),
    egg([0, 0.05, -0.99], [0.105, 0.085, 0.1]),
    mirrored(egg([0.13, 0.29, -0.8], [0.06, 0.065, 0.035])),
    mirrored(egg([0.13, 0.04, -0.86], [0.08, 0.09, 0.09])),
    ...legs({
      x: 0.13,
      hip: -0.45,
      knee: -0.82,
      foot: -1.2,
      front: -0.4,
      back: 0.44,
      thick: 0.115,
      thin: 0.075,
    }),
    ...[
      [-1, -0.57],
      [1, -0.28],
      [-1, 0.57],
      [1, 0.31],
    ].map(([side, z]) =>
      egg([(side as number) * 0.13, -1.23, (z as number) - 0.05], [0.085, 0.062, 0.12]),
    ),
    coil([
      [0, -0.2, 0.62, 0.055],
      [0, -0.3, 0.84, 0.05],
      [0, -0.12, 1.02, 0.048],
      [0, 0.14, 1.0, 0.048],
      [0, 0.26, 0.9, 0.04],
    ]),
  );
  part.add(
    'gloss',
    sculpt(form, [-0.36, -1.32, -1.14], [0.36, 0.4, 1.12], cell, (x, y, z) => {
      const isPale =
        (z < -0.92 && y < 0.09) ||
        (y < -0.42 && y > -0.62 && Math.abs(x) < 0.13) ||
        (z < -0.7 && y < 0.02 && Math.abs(x) < 0.12) ||
        y < -1.17;
      const stripe = Math.sin(z * 27 + Math.sin(y * 9 + z * 3) * 1.1) - Math.abs(x) * 0.8;
      if (isPale) return '#f8ecd6';
      if (z < -0.93) return '#ee8a2a';
      return stripe > 0.42 && y > -1.05 ? '#2a1c16' : '#ee8a2a';
    }),
  );
  harness(part, { saddle: '#23665f', blanket: '#e9c23c', girth: 0.258, belly: -0.29 }, detail);
  eyes(part, [0.085, 0.165, -0.985], 0.027, detail);
  if (detail === 2) return part;
  part.add('gloss', blob(1), {
    at: [0, 0.085, -1.085],
    size: [0.042, 0.028, 0.025],
    colour: '#c0594f',
  });
  for (const side of [-1, 1])
    for (const y of [0, 1])
      bar(
        part,
        'gloss',
        [side * 0.07, 0.035 - y * 0.02, -1.07],
        [side * 0.24, 0.05 - y * 0.05, -1.04],
        0.004,
        PAINT.white,
        1,
      );
  part.add('gold', new TorusGeometry(0.185, 0.028, 6, 24), {
    at: [0, -0.06, -0.6],
    turn: [0.85, 0, 0],
    colour: PAINT.gold,
  });
  around(8, (angle) =>
    part.add('gloss', blob(1), {
      at: [Math.sin(angle) * 0.2, -0.06 + Math.cos(angle) * 0.13, -0.6 - Math.cos(angle) * 0.15],
      size: 0.03,
      colour: '#2aa39a',
    }),
  );
  return part;
}

/** Patches with pale lines between them, from the distances to a scatter of points. */
function patches(x: number, y: number, z: number): boolean {
  const size = 0.17;
  const [i, j, k] = [Math.floor(x / size), Math.floor(y / size), Math.floor(z / size)];
  let [first, second] = [9, 9];
  for (let index = 0; index < 27; index++) {
    const cell = [
      i + (index % 3) - 1,
      j + (Math.floor(index / 3) % 3) - 1,
      k + Math.floor(index / 9) - 1,
    ] as const;
    const jitter = (n: number) => {
      const value =
        Math.sin(cell[0] * 127.1 + cell[1] * 311.7 + cell[2] * 74.7 + n * 19.3) * 43758.5453;
      return value - Math.floor(value);
    };
    const away = Math.hypot(
      x / size - cell[0] - jitter(1),
      y / size - cell[1] - jitter(2),
      z / size - cell[2] - jitter(3),
    );
    if (away < first) [first, second] = [away, first];
    else if (away < second) second = away;
  }
  return second - first > 0.2;
}

function giraffe(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.034, 0.06, 0.11);
  const form = blend(
    0.07,
    limb([0, -0.33, 0.36], [0, -0.26, -0.34], 0.2, 0.225),
    coil([
      [0, -0.18, -0.44, 0.19],
      [0, 0.2, -0.72, 0.125],
      [0, 0.72, -0.9, 0.095],
      [0, 1.16, -0.98, 0.085],
    ]),
    limb([0, 1.24, -0.96], [0, 1.1, -1.26], 0.1, 0.068),
    mirrored(egg([0.17, 1.3, -0.9], [0.1, 0.04, 0.05])),
    mirrored(limb([0.055, 1.3, -0.93], [0.07, 1.46, -0.9], 0.024, 0.022)),
    mirrored(ball([0.072, 1.47, -0.9], 0.036)),
    ...legs({
      x: 0.12,
      hip: -0.45,
      knee: -0.84,
      foot: -1.24,
      front: -0.38,
      back: 0.38,
      thick: 0.105,
      thin: 0.055,
    }),
    limb([0, -0.26, 0.54], [0, -0.66, 0.66], 0.03, 0.018),
    ball([0, -0.72, 0.67], 0.045),
  );
  part.add(
    'gloss',
    sculpt(form, [-0.34, -1.34, -1.38], [0.34, 1.56, 0.76], cell, (x, y, z) => {
      if (y < -1.17 || y > 1.42) return '#5a3a22';
      if (z < -1.12 || y < -0.85 || (y > 1.2 && z < -1.02)) return '#f4dba6';
      return patches(x, y, z) ? '#b9692c' : '#f4dba6';
    }),
  );
  harness(part, { saddle: '#6b2f7a', blanket: '#3aa08f', girth: 0.25, belly: -0.29 }, detail);
  eyes(part, [0.092, 1.27, -1.03], 0.028, detail);
  if (detail === 2) return part;
  for (let index = 0; index < 12; index++) {
    const share = index / 11;
    part.add('gloss', new CylinderGeometry(0.012, 0.03, 0.12, 5), {
      at: [0, 0.12 + share * 1.06, -0.58 - share * 0.3 + 0.02],
      turn: [1.1, 0, 0],
      colour: '#8a4a22',
    });
  }
  for (const y of [0.42, 0.52])
    part.add('gold', new TorusGeometry(0.118, 0.018, 6, 20), {
      at: [0, y, -0.8 - (y - 0.42) * 0.35],
      turn: [Math.PI / 2 - 0.34, 0, 0],
      colour: PAINT.gold,
    });
  hibiscus(part, [0.1, 1.38, -0.94], [0.2, 0, -0.7], 0.075, '#e0457b', detail);
  return part;
}

function zebra(detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.031, 0.058, 0.11);
  const form = blend(
    0.07,
    limb([0, -0.31, 0.36], [0, -0.28, -0.32], 0.225, 0.215),
    limb([0, -0.16, -0.44], [0, 0.3, -0.74], 0.165, 0.105),
    limb([0, 0.36, -0.76], [0, 0.12, -1.05], 0.105, 0.066),
    mirrored(limb([0.055, 0.44, -0.72], [0.08, 0.57, -0.73], 0.036, 0.012)),
    ...legs({
      x: 0.12,
      hip: -0.44,
      knee: -0.82,
      foot: -1.2,
      front: -0.38,
      back: 0.4,
      thick: 0.11,
      thin: 0.052,
    }),
    limb([0, -0.18, 0.56], [0, -0.5, 0.74], 0.04, 0.03),
    ball([0, -0.58, 0.77], 0.055),
  );
  part.add(
    'gloss',
    sculpt(form, [-0.34, -1.3, -1.18], [0.34, 0.64, 0.88], cell, (_, y, z) => {
      if (y < -1.14 || z < -1.02 || (y < -0.5 && z > 0.72)) return '#241f1e';
      const legStripe = y < -0.52 ? Math.sin(y * 48) : 0;
      const slope = z < -0.4 ? z * 14 + y * 30 : z * 32 + Math.abs(z) * y * 16;
      return (legStripe || Math.sin(slope)) > 0.1 ? '#241f1e' : '#f7f1e3';
    }),
  );
  const mane = blend(
    0.02,
    ...Array.from({ length: 8 }, (_, index) => {
      const [y, z] = [0.53 - index * 0.085, -0.72 + index * 0.046];
      return limb([0, y - 0.06, z - 0.03], [0, y + 0.05, z + 0.07], 0.03, 0.022);
    }),
  );
  part.add(
    'gloss',
    sculpt(mane, [-0.07, -0.25, -0.84], [0.07, 0.68, -0.2], cell, (_, y) =>
      Math.sin(y * 42) > 0 ? '#241f1e' : '#f7f1e3',
    ),
  );
  harness(part, { saddle: '#c2512d', blanket: '#b8327a', girth: 0.252, belly: -0.295 }, detail);
  eyes(part, [0.083, 0.34, -0.87], 0.025, detail);
  if (detail === 2) return part;
  part.add('gold', new TorusGeometry(0.09, 0.012, 6, 20), {
    at: [0, 0.19, -0.97],
    turn: [0.75, 0, 0],
    colour: PAINT.gold,
  });
  part.add('gold', new TorusGeometry(0.2, 0.022, 6, 24), {
    at: [0, -0.08, -0.52],
    turn: [0.95, 0, 0],
    colour: PAINT.gold,
  });
  for (let feather = -2; feather < 3; feather++) {
    part.add('gloss', blob(1), {
      at: [feather * 0.035, 0.66 - Math.abs(feather) * 0.02, -0.78],
      turn: [0, 0, -feather * 0.3],
      size: [0.022, 0.11, 0.022],
      colour: cycle(FLOWERS, feather + 2),
    });
  }
  return part;
}

/** A hollow log with a cushion, where two people sit side by side. The seat is at the origin. */
function logSeat(detail: Detail, cushion: string, passenger: 'monkey' | 'toucan'): Part {
  const part = new Part();
  const half = 0.78;
  const section = (angle: number, radius: number): [number, number] => [
    0.12 - Math.cos(angle) * radius,
    0.03 + Math.sin(angle) * radius,
  ];
  const [from, to] = [-0.62, 2.55];
  const skin = (radius: number, rough: number, flip: boolean) =>
    sheet(
      pick(detail, 10, 5, 2),
      pick(detail, 26, 12, 6),
      (u, v) => {
        const angle = from + (to - from) * v;
        const [y, z] = section(
          angle,
          radius + rough * Math.sin(angle * 19 + u * 2) + rough * Math.sin(u * 14) * 0.5,
        );
        return [(u - 0.5) * 2 * half, y, z];
      },
      flip,
    );
  part.add('wood', skin(0.53, 0.014, false), {
    colour: (_, y) => (y > 0.5 ? '#7f8c48' : '#7d5937'),
  });
  part.add('wood', skin(0.45, 0, true), { colour: '#d0a56c' });
  // Cut ends, which show the rings of the tree and keep people from sliding out.
  const steps = pick(detail, 22, 12, 6);
  const rim = Array.from({ length: steps + 1 }, (_, index) => {
    const [y, z] = section(from + ((to - from) * index) / steps, 0.54);
    return [z, y] as const;
  });
  for (const side of [-1, 1]) {
    for (const [size, colour, out] of [
      [1, '#8a6238', 0],
      [0.86, '#dcb47c', 0.012],
      [0.6, '#c89a5e', 0.024],
      [0.34, '#e3c08c', 0.036],
    ] as const) {
      const cut = rim.map(([z, y]) => [z * size, 0.08 + (y - 0.08) * size] as const);
      part.add('wood', plaque(polygon([...cut].reverse()), 0.05, 2), {
        at: [side * (half + out), 0, 0],
        turn: [0, -Math.PI / 2, 0],
        colour,
      });
      if (detail === 2) break;
    }
  }
  part.add('gloss', rounded([1.42, 0.14, 0.52], 0.06, detail), {
    at: [0, -0.07, 0.03],
    colour: cushion,
  });
  part.add('gloss', rounded([1.42, 0.42, 0.12], 0.05, detail), {
    at: [0, 0.27, 0.36],
    turn: [0.16, 0, 0],
    colour: cushion,
  });
  part.box('wood', [1.4, 0.07, 0.62], { at: [0, -0.43, -0.42], colour: '#b98a55' });
  for (const x of [-0.45, 0.45])
    part.box('wood', [0.14, 0.24, 0.5], { at: [x, -0.44, 0.02], colour: '#6b4a2c' });
  bar(part, 'metal', [0, -1.1, 0], [0, -0.38, 0], 0.09, PAINT.iron, detail);
  if (detail === 2) return part;
  bar(part, 'gold', [-0.76, 0.3, -0.36], [0.76, 0.3, -0.36], 0.026, PAINT.brass, detail);
  for (const x of [-0.76, 0.76])
    bar(part, 'gold', [x, 0.02, -0.12], [x, 0.3, -0.36], 0.024, PAINT.brass, detail);
  const perch: Point = [-0.42, 0.64, 0.2];
  if (passenger === 'monkey') monkey(part, perch, 0.25, 0.62, detail);
  else toucan(part, perch, 0.3, 0.75, detail);
  for (const [x, turn] of [
    [0.2, 0.4],
    [0.62, -0.5],
    [0.45, 2.4],
    [-0.72, 2.9],
  ] as const)
    fern(part, [x, 0.6, 0.3], 0.26 + Math.abs(turn) * 0.02, detail);
  hibiscus(
    part,
    [0.36, 0.68, 0.22],
    [-0.4, 0, 0],
    0.13,
    cushion === '#c43a3a' ? '#f2c02e' : '#e0457b',
    detail,
  );
  hibiscus(part, [0.6, 0.64, 0.24], [-0.5, 0, -0.3], 0.1, '#f08a2c', detail);
  return part;
}

function base(detail: Detail): Part {
  const part = new Part();
  part.add(
    'matte',
    lathe(
      [
        [0, 0.02],
        [7.98, 0.02],
        [7.98, 0.16],
        [7.9, 0.2],
        [7.52, 0.2],
        [7.52, 0.36],
        [7.44, 0.4],
        [7.38, 0.2],
      ],
      pick(detail, 80, 40, 18),
    ),
    { colour: '#a49a80' },
  );
  part.add('matte', new CylinderGeometry(7.1, 7.1, 0.16, pick(detail, 60, 30, 14)), {
    at: [0, 0.2, 0],
    colour: '#3c3a2c',
  });
  if (detail < 2) {
    // Worn stone blocks with moss between them.
    around(44, (angle, index) =>
      part.add('matte', rounded([0.96, 0.24, 0.42], 0.05, 1), {
        at: polar(angle, 7.74, 0.2),
        turn: [0, angle, 0],
        colour: index % 5 === 0 ? '#8d9468' : '#b3a98d',
        vary: 0.1,
      }),
    );
  }
  surroundings(
    part,
    { halfWidth: 8.7, halfDepth: 8.7, entrance: -4.5, exit: 4.5, until: 6.6 },
    detail,
  );
  for (const [x, z, lean] of [
    [-7.5, -7.4, 0.7],
    [7.5, -7.4, -0.7],
    [-7.5, 7.4, 0.5],
    [7.5, 7.4, -0.5],
  ] as const) {
    part.add('matte', blob(detail, 18), {
      at: [x, 0, z],
      size: [1.0, 0.16, 1.0],
      colour: '#7d6a44',
    });
    if (z < 0) palm(part, [x, 0.05, z], 5.6, [lean, 0, -0.2], detail);
    for (let index = 0; index < 3; index++) {
      const [dx, , dz] = polar(index * 2.1 + x, 0.62, 0);
      part.add('matte', blob(detail, 9), {
        at: [x + dx, 0.2, z + dz],
        size: [0.3 + random() * 0.14, 0.24, 0.28],
        turn: [0, random() * 3, 0.2],
        colour: '#8f9385',
        vary: 0.14,
      });
      fern(
        part,
        [x + dx * 0.4, 0.1, z - dz * 0.6],
        0.85 + random() * 0.4,
        detail,
        index % 2 ? LEAF.dark : LEAF.mid,
      );
    }
    hibiscus(
      part,
      [x - lean, 0.55, z + 0.4],
      [0.3, 0, 0],
      0.2,
      cycle(FLOWERS, z > 0 ? 0 : 1),
      detail,
    );
    hibiscus(
      part,
      [x + 0.35, 0.62, z + 0.5],
      [0.3, 0, -0.2],
      0.17,
      cycle(FLOWERS, z > 0 ? 2 : 3),
      detail,
    );
  }
  // The name, on a plank between two posts, with a pair of monkeys sitting on it.
  part.add('wood', rounded([5.2, 0.86, 0.14], 0.06, detail), {
    at: [0, 1.75, 8.7],
    colour: '#8a5a33',
  });
  lettering(
    part,
    'JUNGLE PARADE',
    { at: [0, 1.75, 8.79], height: 0.42, colour: '#f2c02e', material: 'gloss' },
    detail,
  );
  for (const x of [-2.72, 2.72]) bamboo(part, [x, 0, 8.7], 2.45, 0.1, detail);
  for (const y of [1.28, 2.22])
    bamboo(part, [-2.85, y, 8.7], 5.7, 0.05, detail === 0 ? 1 : detail, [0, 0, -Math.PI / 2]);
  if (detail < 2) {
    monkey(part, [-1.9, 2.26, 8.7], Math.PI, 0.95, detail);
    monkey(part, [1.9, 2.26, 8.7], Math.PI, 0.95, detail);
    fern(part, [0, 2.2, 8.7], 0.6, detail);
    hibiscus(part, [0, 2.42, 8.78], [0.9, 0, 0], 0.26, '#e0457b', detail);
  }
  return part;
}

export default {
  build: (detail) => ({
    static: base(detail),
    deck: deck(detail),
    'mount-0': elephant(detail),
    'mount-1': tiger(detail),
    'mount-2': giraffe(detail),
    'mount-3': zebra(detail),
    'mount-4': logSeat(detail, '#c43a3a', 'toucan'),
    'mount-5': logSeat(detail, '#e08a2c', 'monkey'),
  }),
  shading: 0.55,
} satisfies ModelSource;
