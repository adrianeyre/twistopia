import {
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import {
  PAINT,
  archway,
  bar,
  bulb,
  fenceRound,
  finial,
  lathe,
  ring,
  rounded,
  tube,
  twistedPole,
} from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { ball, blend, carve, egg, limb, mirrored, sculpt, slab } from '../kit/sculpt.ts';

const DECK = 5.75;
/** Heights below are measured from the top of the deck, because the deck is its own part. */
const CANOPY = 4.15;
const EAVES = 6.35;
const PANELS = 24;

const round = (angle: number, radius: number, y: number): [number, number, number] => [
  Math.sin(angle) * radius,
  y,
  Math.cos(angle) * radius,
];

/** A wedge of cloth roof with a gentle sag, one stripe wide. */
function roofStripe(index: number, detail: Detail): BufferGeometry {
  const [across, down] = [pick(detail, 4, 2, 1), pick(detail, 12, 5, 2)];
  const positions: number[] = [];
  const indices: number[] = [];
  for (let row = 0; row <= down; row++) {
    const share = row / down;
    const radius = 0.45 + (EAVES + 0.12 - 0.45) * share;
    const height = CANOPY + 0.95 + 2.3 * (1 - share) ** 1.5;
    for (let column = 0; column <= across; column++) {
      const side = column / across;
      const angle = ((index + side) / PANELS) * Math.PI * 2;
      const puff = Math.sin(side * Math.PI) * 0.07 * share;
      positions.push(...round(angle, radius, height + puff));
      if (row < down && column < across) {
        const a = row * (across + 1) + column;
        const b = a + across + 1;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** The hanging edge of the canopy: one rounded tongue of cloth. */
function scallop(): BufferGeometry {
  const positions: number[] = [0, 0, 0];
  const steps_ = 8;
  for (let index = 0; index <= steps_; index++) {
    const angle = (index / steps_) * Math.PI;
    positions.push(-Math.cos(angle) * 0.4, -Math.sin(angle) * 0.34, 0);
  }
  const indices = Array.from({ length: steps_ }, (_, index) => [
    ...[0, index + 1, index + 2],
    ...[0, index + 2, index + 1],
  ]).flat();
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  const flat = geometry.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

function deck(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 72, 36, 16);
  // Deck boards run round in rings, each a little different.
  const rings = pick(detail, 9, 3, 1);
  for (let index = 0; index < rings; index++) {
    const inner = 1.3 + ((DECK - 1.3) * index) / rings;
    const outer = 1.3 + ((DECK - 1.3) * (index + 1)) / rings - (detail === 0 ? 0.012 : 0);
    part.add(
      'wood',
      lathe(
        [
          [inner, -0.1],
          [outer, -0.1],
          [outer, 0],
          [(inner + outer) / 2, 0],
          [inner, 0],
        ],
        sides,
      ),
      { colour: PAINT.pine, vary: 0.14 },
    );
  }
  part.add(
    'gloss',
    lathe(
      [
        [DECK - 0.02, 0.03],
        [DECK + 0.05, 0.02],
        [DECK + 0.08, -0.1],
        [DECK + 0.03, -0.24],
        [DECK - 0.1, -0.24],
      ],
      sides,
    ),
    { colour: PAINT.red },
  );
  if (detail < 2) {
    part.add('gold', ring(DECK + 0.05, 0.025, detail), {
      at: [0, 0.01, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: PAINT.gold,
    });
  }

  // The middle: painted panels with mirrors, columns, and a cornice.
  const faces = 12;
  for (let index = 0; index < faces; index++) {
    const angle = ((index + 0.5) / faces) * Math.PI * 2;
    const turn: [number, number, number] = [0, angle, 0];
    const at = (radius: number, y: number) => round(angle, radius, y);
    part.add('gloss', rounded([0.72, 3.9, 0.1], 0.02, detail), {
      at: at(1.28, 2),
      turn,
      colour: index % 2 ? PAINT.cream : PAINT.teal,
    });
    if (detail === 2) continue;
    part.add('glass', rounded([0.42, 1.25, 0.05], 0.02, detail), {
      at: at(1.335, 2.35),
      turn,
      colour: '#cfe3ea',
    });
    const frame = [
      [-0.24, 0, 0.05, 1.32],
      [0.24, 0, 0.05, 1.32],
      [0, 0.66, 0.53, 0.05],
      [0, -0.66, 0.53, 0.05],
    ] as const;
    for (const [dx, dy, width, height] of frame) {
      part.add('gold', rounded([width, height, 0.05], 0.015, detail), {
        at: [
          at(1.36, 0)[0] + Math.cos(angle) * dx,
          2.35 + dy,
          at(1.36, 0)[2] - Math.sin(angle) * dx,
        ],
        turn,
        colour: PAINT.gold,
      });
    }
    part.add('gloss', rounded([0.46, 0.7, 0.05], 0.03, detail), {
      at: at(1.335, 0.85),
      turn,
      colour: index % 2 ? PAINT.red : PAINT.navy,
    });
    part.add('gold', new TorusGeometry(0.13, 0.025, 6, 18), {
      at: at(1.37, 0.85),
      turn,
      colour: PAINT.gold,
    });
    part.add('gold', new SphereGeometry(0.05, 10, 8), { at: at(1.37, 0.85), colour: PAINT.gold });
    const edge = (index / faces) * Math.PI * 2;
    part.add('gold', new CylinderGeometry(0.05, 0.06, 3.9, 8), {
      at: round(edge, 1.36, 2),
      colour: PAINT.brass,
    });
  }
  part.add(
    'gloss',
    lathe(
      [
        [1.3, 3.7],
        [1.5, 3.76],
        [1.55, 3.9],
        [1.75, 4.0],
        [1.8, 4.15],
      ],
      pick(detail, 48, 24, 12),
    ),
    { colour: PAINT.red },
  );

  // The ceiling: boards between curved ribs.
  for (let index = 0; index < PANELS; index++) {
    const angle = ((index + 0.5) / PANELS) * Math.PI * 2;
    part.add(
      'gloss',
      new CylinderGeometry(
        EAVES - 0.1,
        EAVES - 0.1,
        0.05,
        pick(detail, 4, 2, 1),
        pick(detail, 1, 1, 1),
        false,
        (index / PANELS) * Math.PI * 2,
        (Math.PI * 2) / PANELS,
      ),
      { at: [0, CANOPY + 0.16, 0], colour: index % 2 ? '#f3e3bd' : '#eed9a8' },
    );
    if (detail === 2) continue;
    bar(
      part,
      'gloss',
      round(angle, 1.5, CANOPY + 0.08),
      round(angle, EAVES - 0.15, CANOPY + 0.08),
      0.045,
      PAINT.red,
      detail,
    );
    for (let light = 0; light < 6; light++) {
      bulb(part, round(angle, 2.1 + light * 0.75, CANOPY + 0.0), 0.045, detail);
    }
  }

  // Rounding boards: painted panels all the way round the edge.
  for (let index = 0; index < PANELS; index++) {
    const angle = ((index + 0.5) / PANELS) * Math.PI * 2;
    const turn: [number, number, number] = [0.1, angle, 0];
    const wide = (Math.PI * 2 * EAVES) / PANELS;
    const at = (y: number, out = 0) => round(angle, EAVES + out, y);
    part.add('gloss', rounded([wide + 0.02, 0.95, 0.09], 0.03, detail), {
      at: at(CANOPY + 0.45),
      turn,
      colour: index % 2 ? PAINT.red : PAINT.cream,
    });
    part.add('cloth', roofStripe(index, detail), { colour: index % 2 ? PAINT.cream : PAINT.red });
    if (detail === 2) continue;
    part.add('gloss', new SphereGeometry(0.3, pick(detail, 20, 10, 6), pick(detail, 12, 6, 4)), {
      at: at(CANOPY + 0.45, 0.03),
      turn,
      size: [1.35, 0.85, 0.14],
      colour: index % 2 ? PAINT.cream : PAINT.teal,
    });
    part.add('gold', new TorusGeometry(0.3, 0.028, 6, pick(detail, 28, 14, 8)), {
      at: at(CANOPY + 0.45, 0.055),
      turn,
      size: [1.38, 0.88, 1],
      colour: PAINT.gold,
    });
    part.add('gloss', new SphereGeometry(0.1, 12, 8), {
      at: at(CANOPY + 0.45, 0.07),
      turn,
      size: [1, 1, 0.4],
      colour: index % 2 ? PAINT.blue : PAINT.red,
    });
    if (detail === 0) {
      for (let petal = 0; petal < 6; petal++) {
        const spin = (petal / 6) * Math.PI * 2;
        const [dx, dy] = [Math.cos(spin) * 0.15, Math.sin(spin) * 0.13];
        part.add('gold', new SphereGeometry(0.045, 8, 6), {
          at: [
            at(0, 0.07)[0] + Math.cos(angle) * dx,
            CANOPY + 0.45 + dy,
            at(0, 0.07)[2] - Math.sin(angle) * dx,
          ],
          size: [1, 1, 0.6],
          colour: PAINT.gold,
        });
      }
    }
    const edge = (index / PANELS) * Math.PI * 2;
    part.add('gold', new CylinderGeometry(0.055, 0.055, 1.05, pick(detail, 10, 6, 4)), {
      at: round(edge, EAVES + 0.05, CANOPY + 0.45),
      colour: PAINT.gold,
    });
    finial(part, round(edge, EAVES + 0.05, CANOPY + 0.95), 0.13, detail);
    for (let light = 0; light < 4; light++) {
      const place = ((index + (light + 0.5) / 4) / PANELS) * Math.PI * 2;
      bulb(part, round(place, EAVES + 0.09, CANOPY + 0.96), 0.042, detail);
      if (detail === 0) bulb(part, round(place, EAVES + 0.0, CANOPY - 0.06), 0.035, detail);
    }
    for (const half of [0.25, 0.75]) {
      const place = ((index + half) / PANELS) * Math.PI * 2;
      part.add('cloth', scallop(), {
        at: round(place, EAVES - 0.07, CANOPY + 0.02),
        turn: [0, place, 0],
        colour: (index * 2 + (half > 0.5 ? 1 : 0)) % 2 ? PAINT.cream : PAINT.red,
      });
    }
  }
  part.add('gold', ring(EAVES + 0.05, 0.05, detail), {
    at: [0, CANOPY + 0.93, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.gold,
  });
  part.add(
    'gloss',
    lathe(
      [
        [0.62, CANOPY + 3.05],
        [0.55, CANOPY + 3.25],
        [0.4, CANOPY + 3.3],
        [0.32, CANOPY + 3.45],
        [0, CANOPY + 3.5],
      ],
      pick(detail, 24, 12, 8),
    ),
    { colour: PAINT.red },
  );
  finial(part, [0, CANOPY + 3.42, 0], 0.34, detail);
  return part;
}

interface Coat {
  readonly body: string;
  readonly mane: string;
  readonly saddle: string;
  readonly cloth: string;
}

/** A leaping horse. The rider's seat is at the origin, and it faces -Z. */
function horse(coat: Coat, detail: Detail): Part {
  const part = new Part();
  const cell = pick(detail, 0.031, 0.056, 0.11);
  const front = (side: number, reach: number) => [
    limb([side * 0.1, -0.4, -0.4], [side * 0.11, -0.6, -0.62 - reach], 0.095, 0.055),
    limb([side * 0.11, -0.6, -0.62 - reach], [side * 0.11, -0.8, -0.5 - reach * 1.2], 0.05, 0.036),
  ];
  const hind = (side: number, reach: number) => [
    limb([side * 0.11, -0.34, 0.42], [side * 0.12, -0.58, 0.5 + reach], 0.15, 0.07),
    limb([side * 0.12, -0.58, 0.5 + reach], [side * 0.12, -0.74, 0.7 + reach], 0.06, 0.038),
    limb([side * 0.12, -0.74, 0.7 + reach], [side * 0.12, -0.88, 0.74 + reach], 0.038, 0.036),
  ];
  const body = carve(
    0.05,
    blend(
      0.09,
      limb([0, -0.29, 0.34], [0, -0.27, -0.3], 0.235, 0.215),
      egg([0, -0.26, 0.42], [0.23, 0.24, 0.24]),
      egg([0, -0.28, -0.4], [0.19, 0.23, 0.2]),
      limb([0, -0.16, -0.46], [0, 0.28, -0.74], 0.165, 0.1),
      limb([0, 0.34, -0.76], [0, 0.1, -1.04], 0.1, 0.062),
      egg([0, 0.28, -0.8], [0.085, 0.12, 0.12]),
      ball([0, 0.08, -1.05], 0.068),
      ...front(-1, 0.1),
      ...front(1, -0.02),
      ...hind(-1, 0.06),
      ...hind(1, -0.04),
    ),
    // The mouth and nostrils.
    slab([0, 0.05, -1.12], [0.05, 0.008, 0.06], 0.004),
  );
  const ears = blend(0.02, mirrored(limb([0.05, 0.42, -0.72], [0.065, 0.53, -0.74], 0.032, 0.008)));
  part.add(
    'gloss',
    sculpt(blend(0.03, body, ears), [-0.34, -0.95, -1.2], [0.34, 0.6, 0.92], cell, (_, y, z) =>
      y < -0.6 && y < -0.62 + (z > 0 ? 0 : 0.05) ? '#f3ead8' : coat.body,
    ),
  );
  const locks = [
    ...Array.from({ length: 7 }, (_, index) => {
      const share = index / 6;
      const [y, z] = [0.46 - share * 0.52, -0.72 + share * 0.34];
      return limb([0.02, y, z], [0.1, y - 0.13, z + 0.07], 0.055, 0.02);
    }),
    limb([0, 0.46, -0.76], [0.01, 0.36, -0.9], 0.045, 0.02),
  ];
  const tail = [
    limb([0, -0.14, 0.62], [0, -0.1, 0.8], 0.05, 0.07),
    limb([0, -0.1, 0.8], [0, -0.42, 0.95], 0.07, 0.075),
    limb([0, -0.42, 0.95], [0, -0.68, 0.88], 0.075, 0.02),
  ];
  part.add(
    'gloss',
    sculpt(blend(0.045, ...locks), [-0.12, -0.25, -1], [0.22, 0.6, -0.2], cell, () => coat.mane),
  );
  part.add(
    'gloss',
    sculpt(blend(0.05, ...tail), [-0.16, -0.78, 0.5], [0.16, 0.05, 1.1], cell, () => coat.mane),
  );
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
    sculpt(seat, [-0.3, -0.2, -0.36], [0.3, 0.16, 0.4], cell, () => coat.saddle),
  );
  if (detail === 2) return part;

  part.add('cloth', new CylinderGeometry(0.262, 0.262, 0.62, 24, 4, true, -1.5, 3), {
    at: [0, -0.28, 0.04],
    turn: [Math.PI / 2, 0, Math.PI],
    colour: coat.cloth,
  });
  for (const [z, radius] of [
    [-0.27, 0.262],
    [0.35, 0.266],
  ] as const) {
    part.add('gold', new TorusGeometry(radius, 0.017, 6, 28), {
      at: [0, -0.28, z],
      colour: PAINT.gold,
    });
  }
  // The bridle, reins and stirrups.
  part.add('gold', new TorusGeometry(0.084, 0.012, 6, 20), {
    at: [0, 0.17, -0.965],
    turn: [0.75, 0, 0],
    colour: PAINT.gold,
  });
  part.add('gold', new TorusGeometry(0.115, 0.012, 6, 22), {
    at: [0, 0.31, -0.79],
    turn: [0.75, 0, 0],
    colour: PAINT.gold,
  });
  part.add('gold', new TorusGeometry(0.2, 0.02, 6, 24), {
    at: [0, -0.1, -0.52],
    turn: [0.95, 0, 0],
    colour: PAINT.gold,
  });
  for (const side of [-1, 1]) {
    part.add(
      'gloss',
      tube(
        [
          [side * 0.085, 0.16, -0.98],
          [side * 0.15, 0.16, -0.62],
          [side * 0.06, 0.12, -0.3],
        ],
        0.011,
        detail,
      ),
      { colour: coat.saddle },
    );
    part.add('gloss', new SphereGeometry(0.02, 10, 8), {
      at: [side * 0.077, 0.32, -0.86],
      colour: '#17120e',
    });
    part.add('gold', new SphereGeometry(0.03, 10, 8), {
      at: [side * 0.118, 0.31, -0.78],
      size: [0.5, 1, 1],
      colour: PAINT.gold,
    });
    part.add('metal', new CylinderGeometry(0.01, 0.01, 0.42, 6), {
      at: [side * 0.275, -0.28, -0.05],
      colour: PAINT.iron,
    });
    part.add('gold', new TorusGeometry(0.06, 0.012, 6, 16), {
      at: [side * 0.28, -0.53, -0.05],
      turn: [0, Math.PI / 2, 0],
      colour: PAINT.brass,
    });
    for (let index = 0; index < 5 && detail === 0; index++) {
      const angle = 0.5 + index * 0.24;
      part.add('gold', new SphereGeometry(0.022, 8, 6), {
        at: [side * Math.sin(angle) * 0.27, -0.28 + Math.cos(angle) * 0.27, 0.35],
        colour: index % 2 ? PAINT.red : PAINT.gold,
      });
    }
    // Hooves.
    for (const [z, y, dz] of [
      [-0.5, -0.83, side < 0 ? -0.12 : 0.024],
      [0.74, -0.91, side < 0 ? 0.06 : -0.04],
    ] as const) {
      part.add('gloss', new CylinderGeometry(0.04, 0.055, 0.08, 12), {
        at: [side * 0.115, y, z + dz],
        colour: '#2a211b',
      });
    }
  }
  return part;
}

function mount(coat: Coat, detail: Detail): Part {
  const part = horse(coat, detail);
  // The pole goes through the horse, down through the deck, and up into the canopy.
  part.add('gold', twistedPole(4.2, 0.031, detail), { at: [0, 1.0, -0.42], colour: PAINT.brass });
  return part;
}

function base(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 72, 36, 16);
  part.add(
    'matte',
    lathe(
      [
        [0, 0.02],
        [6.45, 0.02],
        [6.45, 0.17],
        [6.4, 0.2],
        [5.98, 0.2],
        [5.98, 0.36],
        [5.9, 0.38],
        [5.84, 0.38],
        [5.84, 0.2],
      ],
      sides,
    ),
    { colour: PAINT.concrete },
  );
  part.add('metal', new CylinderGeometry(5.5, 5.5, 0.16, sides), {
    at: [0, 0.27, 0],
    colour: '#23262a',
  });
  fenceRound(part, 7.2, 7.2, [-3, 3], detail);
  archway(part, [-3, 0, 7.2], true, detail);
  archway(part, [3, 0, 7.2], false, detail);
  for (const x of [-3, 3]) {
    part.box('matte', [1.6, 0.05, 1.6], { at: [x, 0.03, 6.3], colour: '#c9bfa8' });
  }
  return part;
}

const COATS: readonly Coat[] = [
  { body: '#f4ecdf', mane: '#d79a3a', saddle: PAINT.red, cloth: PAINT.blue },
  { body: '#8a4b26', mane: '#f0dfb8', saddle: PAINT.green, cloth: PAINT.yellow },
  { body: '#5d6672', mane: '#1f2328', saddle: PAINT.blue, cloth: PAINT.red },
];

export default {
  build: (detail) => ({
    static: base(detail),
    deck: deck(detail),
    'mount-0': mount(COATS[0] as Coat, detail),
    'mount-1': mount(COATS[1] as Coat, detail),
    'mount-2': mount(COATS[2] as Coat, detail),
  }),
  shading: 0.55,
} satisfies ModelSource;
