import { ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import railway from '../../../src/simulation/content/rides/park-railway.json' with { type: 'json' };
import { cutout, hoop, soft, tiles } from '../kit/buildings.ts';
import {
  PAINT,
  archway,
  bar,
  barrel,
  bulb,
  finial,
  flag,
  lantern,
  lathe,
  rounded,
  sheet,
  tube,
} from '../kit/fairground.ts';
import { bush } from '../kit/landscape.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { frontFence, platform } from '../kit/rustic.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';

type Point = [number, number, number];

const LINE = -3;
const [WAY_IN, WAY_OUT] = [-4.5, 4.5];
const DECK = 0.63;
const GREEN = '#2f6b45';
const ENGINE_RED = '#b8241f';

/** A spoked wheel with a flange, in the plane that a rail runs along. */
function wheel(part: Part, [x, y, z]: Point, radius: number, detail: Detail): void {
  const side = Math.sign(x);
  const turn: Point = [0, 0, Math.PI / 2];
  const sides = pick(detail, 28, 14, 8);
  part.add('metal', new CylinderGeometry(radius + 0.03, radius + 0.03, 0.025, sides), {
    at: [x - side * 0.045, y, z],
    turn,
    colour: '#6f777e',
  });
  part.add('metal', new CylinderGeometry(radius, radius, 0.08, sides, 1, true), {
    at: [x, y, z],
    turn,
    colour: '#8d959c',
  });
  if (detail === 2) return;
  part.add('gloss', new TorusGeometry(radius - 0.03, 0.028, 6, sides), {
    at: [x + side * 0.03, y, z],
    turn: [0, Math.PI / 2, 0],
    colour: ENGINE_RED,
  });
  part.add('gloss', new CylinderGeometry(0.055, 0.055, 0.11, 10), {
    at: [x, y, z],
    turn,
    colour: ENGINE_RED,
  });
  const spokes = pick(detail, 10, 6, 0);
  for (let spoke = 0; spoke < spokes; spoke++) {
    const angle = (spoke / spokes) * Math.PI * 2;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    bar(
      part,
      'gloss',
      [x + side * 0.02, y + c * 0.04, z + s * 0.04],
      [x + side * 0.02, y + c * (radius - 0.03), z + s * (radius - 0.03)],
      0.014,
      ENGINE_RED,
      1,
    );
  }
}

/** Two round buffers and a coupling, at one end of a car. */
function buffers(part: Part, z: number, detail: Detail): void {
  const end = Math.sign(z);
  part.add('gloss', soft([1.3, 0.22, 0.08], 0.02, detail), {
    at: [0, 0.38, z - end * 0.1],
    colour: ENGINE_RED,
  });
  if (detail === 2) return;
  for (const side of [-0.42, 0.42]) {
    part.add('metal', new CylinderGeometry(0.045, 0.045, 0.1, 10), {
      at: [side, 0.38, z - end * 0.03],
      turn: [Math.PI / 2, 0, 0],
      colour: '#6f777e',
    });
    part.add('metal', new CylinderGeometry(0.1, 0.1, 0.03, 18), {
      at: [side, 0.38, z + end * 0.02],
      turn: [Math.PI / 2, 0, 0],
      colour: '#a7afb6',
    });
  }
  bar(
    part,
    'metal',
    [0, 0.36, z - end * 0.06],
    [0, 0.34, z + end * 0.09],
    0.03,
    PAINT.iron,
    detail,
  );
}

function engine(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 32, 16, 9);
  const flat: Point = [Math.PI / 2, 0, 0];
  part.add('gloss', soft([1.1, 0.14, 2.6], 0.03, detail), { at: [0, 0.52, 0], colour: ENGINE_RED });
  // The boiler, with brass bands, and the smokebox in front of it.
  part.add('gloss', new CylinderGeometry(0.39, 0.39, 1.35, sides), {
    at: [0, 1.02, -0.32],
    turn: flat,
    colour: GREEN,
  });
  part.add('matte', new CylinderGeometry(0.41, 0.41, 0.34, sides), {
    at: [0, 1.02, -1.16],
    turn: flat,
    colour: '#2a2d30',
  });
  part.add('matte', new SphereGeometry(0.37, sides, 6, 0, Math.PI * 2, 0, Math.PI / 2), {
    at: [0, 1.02, -1.32],
    turn: [-Math.PI / 2, 0, 0],
    size: [1, 0.22, 1],
    colour: '#33373b',
  });
  for (const z of [-0.98, -0.55, -0.12, 0.3]) {
    part.add('gold', new TorusGeometry(0.395, 0.018, pick(detail, 8, 5, 3), sides), {
      at: [0, 1.02, z],
      colour: PAINT.brass,
    });
  }
  // Chimney, dome, bell and whistle.
  part.add(
    'matte',
    lathe(
      [
        [0.17, 0],
        [0.13, 0.08],
        [0.12, 0.42],
        [0.2, 0.56],
        [0.21, 0.62],
        [0.15, 0.62],
        [0.13, 0.5],
      ],
      pick(detail, 24, 12, 7),
    ),
    { at: [0, 1.38, -1.14], colour: '#2a2d30' },
  );
  part.add('gold', new TorusGeometry(0.2, 0.024, pick(detail, 8, 5, 3), pick(detail, 24, 12, 7)), {
    at: [0, 1.96, -1.14],
    turn: flat,
    colour: PAINT.brass,
  });
  part.add(
    'gold',
    lathe(
      [
        [0.2, 0],
        [0.16, 0.05],
        [0.155, 0.17],
        [0.12, 0.27],
        [0.05, 0.32],
        [0, 0.33],
      ],
      pick(detail, 24, 12, 7),
    ),
    {
      at: [0, 1.38, -0.55],
      colour: PAINT.brass,
    },
  );
  if (detail < 2) {
    part.add(
      'gold',
      lathe(
        [
          [0.09, 0],
          [0.075, 0.03],
          [0.05, 0.11],
          [0.02, 0.14],
          [0, 0.14],
        ],
        16,
      ),
      { at: [0, 1.5, -0.12], colour: PAINT.brass },
    );
    for (const side of [-1, 1]) {
      bar(
        part,
        'metal',
        [side * 0.1, 1.4, -0.12],
        [side * 0.1, 1.68, -0.12],
        0.014,
        PAINT.iron,
        detail,
      );
      // Handrails along the boiler.
      bar(
        part,
        'gold',
        [side * 0.4, 1.18, -1.2],
        [side * 0.4, 1.18, 0.3],
        0.014,
        PAINT.brass,
        detail,
      );
    }
    bar(part, 'metal', [-0.1, 1.67, -0.12], [0.1, 1.67, -0.12], 0.014, PAINT.iron, detail);
    bar(part, 'gold', [0.18, 1.36, 0.22], [0.18, 1.62, 0.22], 0.02, PAINT.brass, detail);
    // The door of the smokebox, and the number plate.
    part.add('metal', new TorusGeometry(0.25, 0.014, 6, 28), {
      at: [0, 1.02, -1.37],
      colour: '#8d959c',
    });
    bar(part, 'metal', [-0.09, 1.02, -1.43], [0.09, 1.02, -1.43], 0.014, '#a7afb6', detail);
    part.add('gold', new CylinderGeometry(0.075, 0.075, 0.03, 16), {
      at: [0, 1.19, -1.4],
      turn: flat,
      colour: PAINT.brass,
    });
  }
  // A big lamp on the front.
  part.add('gold', new CylinderGeometry(0.13, 0.11, 0.18, pick(detail, 18, 10, 6)), {
    at: [0, 1.52, -1.38],
    turn: flat,
    colour: PAINT.brass,
  });
  part.add('bulb', new CylinderGeometry(0.105, 0.105, 0.03, pick(detail, 18, 10, 6)), {
    at: [0, 1.52, -1.48],
    turn: flat,
    colour: PAINT.bulb,
  });
  // Side tanks, running boards and cylinders.
  for (const side of [-1, 1]) {
    part.add('gloss', soft([0.3, 0.46, 1.0], 0.04, detail), {
      at: [side * 0.56, 0.86, -0.18],
      colour: GREEN,
    });
    part.add('gloss', soft([0.02, 0.34, 0.86], 0.005, detail), {
      at: [side * 0.715, 0.86, -0.18],
      colour: PAINT.cream,
    });
    part.add('gloss', soft([0.025, 0.3, 0.82], 0.005, detail), {
      at: [side * 0.718, 0.86, -0.18],
      colour: GREEN,
    });
    part.add('metal', new CylinderGeometry(0.13, 0.13, 0.42, pick(detail, 18, 10, 6)), {
      at: [side * 0.6, 0.34, -1.06],
      turn: flat,
      colour: PAINT.iron,
    });
    for (const z of [-0.75, 0.75]) wheel(part, [side * 0.42, 0.27, z], 0.27, detail);
    wheel(part, [side * 0.42, 0.27, 0], 0.27, detail);
    if (detail === 2) continue;
    part.add('gold', new TorusGeometry(0.13, 0.014, 6, 16), {
      at: [side * 0.6, 0.34, -1.27],
      colour: PAINT.brass,
    });
    // Rods that join the wheels to the cylinders.
    bar(
      part,
      'metal',
      [side * 0.52, 0.2, -0.75],
      [side * 0.52, 0.2, 0.75],
      0.026,
      '#b9c1c8',
      detail,
    );
    bar(part, 'metal', [side * 0.57, 0.34, -0.86], [side * 0.57, 0.2, 0], 0.024, '#b9c1c8', detail);
    part.add('gold', soft([0.02, 0.12, 0.42], 0.004, detail), {
      at: [side * 0.732, 0.9, -0.18],
      colour: PAINT.brass,
    });
  }
  // The cab: a low front with two round windows, open sides and a curved roof.
  part.add('gloss', soft([1.36, 0.82, 0.07], 0.02, detail), { at: [0, 0.98, 0.42], colour: GREEN });
  for (const side of [-1, 1]) {
    part.add('gloss', soft([0.07, 0.56, 0.86], 0.02, detail), {
      at: [side * 0.65, 0.85, 0.86],
      colour: GREEN,
    });
    for (const z of [0.44, 1.26]) {
      bar(part, 'gold', [side * 0.64, 1.1, z], [side * 0.64, 2.06, z], 0.025, PAINT.brass, detail);
    }
    if (detail < 2) {
      part.add('gold', cutout(hoop(0, 0, 0.17, 0.13), 0.03, detail), {
        at: [side * 0.42, 1.18, 0.37],
        colour: PAINT.brass,
      });
      part.add('glass', new CylinderGeometry(0.135, 0.135, 0.02, 18), {
        at: [side * 0.42, 1.18, 0.38],
        turn: flat,
        colour: '#9fc4cf',
      });
    }
  }
  const roof =
    (lift: number) =>
    (u: number, v: number): Point => [
      (u - 0.5) * 1.62,
      2.04 + lift + 0.17 * (1 - (u * 2 - 1) ** 2),
      0.3 + v * 1.12,
    ];
  part.add('gloss', sheet(pick(detail, 14, 7, 3), 1, roof(0.05), true), { colour: PAINT.cream });
  part.add('gloss', sheet(pick(detail, 14, 7, 3), 1, roof(0)), { colour: PAINT.cream });
  if (detail < 2) {
    for (const z of [0.3, 1.42]) {
      part.add(
        'gold',
        tube(
          [0, 0.25, 0.5, 0.75, 1].map((u) => {
            const [x, y] = roof(0.025)(u, 0);
            return [x, y, z] as Point;
          }),
          0.032,
          detail,
        ),
        { colour: PAINT.brass },
      );
    }
  }
  driver(part, [0.16, 0.6, 0.98], detail);
  buffers(part, -1.42, detail);
  return part;
}

/** A badger in a blue coat and a driver's cap. */
function driver(part: Part, [x, y, z]: Point, detail: Detail): void {
  const form = blend(
    0.06,
    egg([0, 0.4, 0], [0.21, 0.36, 0.17]),
    ball([0, 0.88, -0.02], 0.165),
    egg([0, 0.83, -0.18], [0.075, 0.065, 0.12]),
    mirrored(ball([0.13, 1.0, 0.03], 0.05)),
    mirrored(limb([0.2, 0.6, 0], [0.26, 0.48, -0.32], 0.065, 0.05)),
  );
  part.add(
    'cloth',
    sculpt(
      form,
      [-0.36, -0.05, -0.42],
      [0.36, 1.1, 0.24],
      pick(detail, 0.036, 0.06, 0.12),
      (px, py, pz) => {
        if (py < 0.7)
          return Math.hypot(Math.abs(px) - 0.26, pz + 0.32) < 0.08 ? '#2a2724' : PAINT.navy;
        if (Math.hypot(px, py - 0.84, pz + 0.3) < 0.035) return '#151210';
        if (Math.hypot(Math.abs(px) - 0.075, py - 0.9, pz + 0.15) < 0.022) return '#151210';
        return Math.abs(px) < 0.035 || Math.abs(px) > 0.115 ? PAINT.white : '#3a3634';
      },
    ),
    { at: [x, y, z] },
  );
  part.add('gloss', new CylinderGeometry(0.17, 0.155, 0.1, pick(detail, 18, 10, 6)), {
    at: [x, y + 1.04, z],
    colour: PAINT.navy,
  });
  part.add('gloss', new CylinderGeometry(0.15, 0.15, 0.02, pick(detail, 18, 10, 6)), {
    at: [x, y + 1.0, z - 0.09],
    size: [1, 1, 0.9],
    colour: '#1b1d20',
  });
}

function tender(detail: Detail): Part {
  const part = new Part();
  part.add('gloss', soft([1.1, 0.14, 1.34], 0.03, detail), { at: [0, 0.5, 0], colour: ENGINE_RED });
  part.add('gloss', soft([1.24, 0.62, 1.26], 0.05, detail), { at: [0, 0.86, 0], colour: GREEN });
  for (const side of [-1, 1]) {
    part.add('gloss', soft([0.02, 0.44, 1.06], 0.005, detail), {
      at: [side * 0.625, 0.86, 0],
      colour: PAINT.cream,
    });
    part.add('gloss', soft([0.025, 0.39, 1.01], 0.005, detail), {
      at: [side * 0.628, 0.86, 0],
      colour: GREEN,
    });
    if (detail < 2) {
      part.add('gold', cutout(hoop(0, 0, 0.15, 0.11), 0.02, detail), {
        at: [side * 0.645, 0.86, 0],
        turn: [0, (side * Math.PI) / 2, 0],
        colour: PAINT.brass,
      });
    }
    for (const z of [-0.4, 0.4]) wheel(part, [side * 0.42, 0.2, z], 0.2, detail);
  }
  part.add('gold', soft([1.3, 0.05, 1.32], 0.02, detail), {
    at: [0, 1.18, 0],
    colour: PAINT.brass,
  });
  // Coal.
  for (let lump = 0; lump < pick(detail, 44, 16, 5); lump++) {
    const [x, z] = [(random() - 0.5) * 0.95, (random() - 0.5) * 0.98];
    part.add('gloss', new ConeGeometry(0.12, 0.17, 5), {
      at: [x, 1.2 + 0.2 * (1 - x * x * 3) * (1 - z * z * 2.6), z],
      turn: [random() * 6, random() * 6, 0],
      size: pick(detail, 1, 1.4, 2.6),
      colour: random() > 0.5 ? '#23262a' : '#34393e',
    });
  }
  buffers(part, 0.7, detail);
  return part;
}

/** An open carriage with three rows of seats and a scalloped roof. */
function carriage(kind: number, detail: Detail): Part {
  const part = new Part();
  const colour = [PAINT.red, PAINT.yellow, PAINT.blue][kind % 3] as string;
  const [wide, long] = [1.56, 3.0];
  part.add('wood', soft([wide - 0.1, 0.1, long], 0.02, detail), {
    at: [0, 0.29, 0],
    colour: '#8a5f37',
  });
  part.add('metal', soft([0.7, 0.14, 2.5], 0.03, detail), { at: [0, 0.18, 0], colour: PAINT.iron });
  for (const side of [-1, 1]) {
    for (const z of [-0.95, 0.95]) wheel(part, [side * 0.42, 0.17, z], 0.17, detail);
    // A low side with a gap to step in at each row.
    const x = side * (wide / 2);
    part.add('gloss', soft([0.06, 0.2, long], 0.02, detail), { at: [x, 0.38, 0], colour });
    part.add('gold', soft([0.075, 0.035, long + 0.02], 0.01, detail), {
      at: [x, 0.49, 0],
      colour: PAINT.gold,
    });
  }
  const seats = railway.motion.seats.filter(({ car }) => car === 2 + kind);
  for (const z of new Set(seats.map((seat) => seat.z))) {
    const top = seats[0]?.y ?? 0.78;
    part.add('gloss', rounded([1.4, 0.1, 0.44], 0.04, detail), {
      at: [0, top - 0.05, z + 0.02],
      colour: PAINT.darkRed,
    });
    part.add('gloss', rounded([1.4, 0.46, 0.09], 0.04, detail), {
      at: [0, top + 0.27, z + 0.28],
      turn: [0.12, 0, 0],
      colour: PAINT.darkRed,
    });
    part.box('wood', [1.36, 0.32, 0.3], { at: [0, top - 0.25, z + 0.06], colour: PAINT.oak });
    part.add('gold', soft([1.44, 0.04, 0.06], 0.015, detail), {
      at: [0, top + 0.52, z + 0.31],
      colour: PAINT.gold,
    });
    for (const side of [-1, 1]) {
      // The end of each seat is a rounded panel.
      part.add('gloss', rounded([0.06, 0.62, 0.62], 0.03, detail), {
        at: [side * (wide / 2), 0.74, z + 0.14],
        colour,
      });
      if (detail < 2) {
        part.add('gloss', cutout(hoop(0, 0, 0.16, 0.12), 0.02, detail), {
          at: [side * (wide / 2 + 0.03), 0.76, z + 0.14],
          turn: [0, (side * Math.PI) / 2, 0],
          colour: PAINT.cream,
        });
      }
    }
  }
  for (const side of [-1, 1]) {
    for (const z of [-1.42, -0.42, 0.5, 1.42]) {
      bar(
        part,
        'gold',
        [side * (wide / 2 - 0.02), 0.45, z],
        [side * (wide / 2 - 0.02), 2.02, z],
        0.024,
        PAINT.brass,
        detail,
      );
    }
  }
  const roof =
    (lift: number) =>
    (u: number, v: number): Point => [
      (u - 0.5) * (wide + 0.24),
      2.02 + lift + 0.2 * (1 - (u * 2 - 1) ** 2),
      (v - 0.5) * (long + 0.2),
    ];
  const stripes = 10;
  const paint = (_x: number, _y: number, z: number) =>
    Math.floor((z / (long + 0.2) + 0.5) * stripes) % 2 ? PAINT.cream : colour;
  for (let stripe = 0; stripe < stripes; stripe++) {
    part.add(
      'cloth',
      sheet(pick(detail, 12, 6, 3), 1, (u, v) => roof(0.04)(u, (stripe + v) / stripes), true),
      {
        colour: stripe % 2 ? PAINT.cream : colour,
      },
    );
  }
  part.add('wood', sheet(pick(detail, 12, 6, 3), 1, roof(0)), { colour: '#c89a63' });
  if (detail === 2) return part;
  // Scallops along both edges of the roof, and bulbs between them.
  for (const side of [-1, 1]) {
    for (let scallop = 0; scallop < 16; scallop++) {
      const z = ((scallop + 0.5) / 16 - 0.5) * (long + 0.2);
      const x = side * (wide / 2 + 0.12);
      part.add('cloth', new CylinderGeometry(0.1, 0.1, 0.02, pick(detail, 12, 8, 4)), {
        at: [x, 2.02, z],
        turn: [0, 0, Math.PI / 2],
        colour: paint(0, 0, z),
      });
      if (scallop % 2) bulb(part, [x + side * 0.02, 2.06, z], 0.03, detail);
    }
  }
  buffers(part, -1.58, 2);
  buffers(part, 1.58, 2);
  return part;
}

/** The ticket hall: brick walls, a tiled roof and a clock tower, in the middle of the platform. */
function hall(part: Part, detail: Detail): void {
  const [x, z, width, depth, wall] = [0, 0.75, 4.6, 1.9, 2.45];
  const base = DECK;
  const brick = pick(detail, 0.24, 0.6, 9);
  for (const [across, isWide] of [
    [width, true],
    [depth, false],
  ] as const) {
    const rows = Math.max(1, Math.round(wall / brick));
    for (let row = 0; row < rows; row++) {
      for (const side of [-1, 1]) {
        part.box(
          'matte',
          isWide ? [across, wall / rows - 0.012, 0.12] : [0.12, wall / rows - 0.012, across],
          {
            at: [
              x + (isWide ? 0 : (side * width) / 2),
              base + ((row + 0.5) * wall) / rows,
              z + (isWide ? (side * depth) / 2 : 0),
            ],
            colour: row % 5 === 4 ? '#e0cda6' : '#a5503a',
            vary: 0.08,
          },
          0.5,
        );
      }
    }
  }
  for (const dx of [-1, 1]) {
    for (const dz of [-1, 1]) {
      part.add('matte', soft([0.24, wall, 0.24], 0.03, detail), {
        at: [x + (dx * width) / 2, base + wall / 2, z + (dz * depth) / 2],
        colour: '#e0cda6',
      });
    }
  }
  const [out, eave, ridge] = [0.3, base + wall, base + wall + 1.05];
  const corners = {
    west: x - width / 2 - out,
    east: x + width / 2 + out,
    south: z + depth / 2 + out,
    north: z - depth / 2 - out,
  };
  const common = {
    tile: 0.24,
    rows: 8,
    material: 'gloss',
    colour: '#5a6b74',
    round: true,
  } as const;
  const [near, far] = [x - width / 2 + 0.75, x + width / 2 - 0.75];
  tiles(
    part,
    {
      ...common,
      eave: [
        [corners.west, eave, corners.south],
        [corners.east, eave, corners.south],
      ],
      ridge: [
        [near, ridge, z],
        [far, ridge, z],
      ],
    },
    detail,
  );
  tiles(
    part,
    {
      ...common,
      eave: [
        [corners.east, eave, corners.north],
        [corners.west, eave, corners.north],
      ],
      ridge: [
        [far, ridge, z],
        [near, ridge, z],
      ],
    },
    detail,
  );
  tiles(
    part,
    {
      ...common,
      eave: [
        [corners.east, eave, corners.south],
        [corners.east, eave, corners.north],
      ],
      ridge: [
        [far, ridge, z],
        [far, ridge, z],
      ],
    },
    detail,
  );
  tiles(
    part,
    {
      ...common,
      eave: [
        [corners.west, eave, corners.north],
        [corners.west, eave, corners.south],
      ],
      ridge: [
        [near, ridge, z],
        [near, ridge, z],
      ],
    },
    detail,
  );
  // Doors and windows on both long sides.
  for (const side of [-1, 1]) {
    const face = z + side * (depth / 2 + 0.05);
    const about: Point = [0, side > 0 ? 0 : Math.PI, 0];
    part.add('gloss', soft([1.0, 1.95, 0.08], 0.02, detail), {
      at: [x, base + 0.97, face],
      turn: about,
      colour: PAINT.cream,
    });
    part.add('gloss', soft([0.82, 1.82, 0.1], 0.02, detail), {
      at: [x, base + 0.91, face],
      turn: about,
      colour: GREEN,
    });
    for (const dx of [-1.45, 1.45]) {
      part.add('gloss', soft([0.98, 1.2, 0.08], 0.02, detail), {
        at: [x + dx, base + 1.35, face],
        colour: PAINT.cream,
      });
      part.add('bulb', soft([0.8, 1.02, 0.09], 0.02, detail), {
        at: [x + dx, base + 1.35, face],
        colour: '#ffcf7d',
      });
      if (detail === 2) continue;
      part.box('gloss', [0.05, 1.02, 0.12], {
        at: [x + dx, base + 1.35, face],
        colour: PAINT.cream,
      });
      part.box('gloss', [0.8, 0.05, 0.12], { at: [x + dx, base + 1.5, face], colour: PAINT.cream });
      part.box('wood', [1, 0.2, 0.24], {
        at: [x + dx, base + 0.66, face + side * 0.1],
        colour: GREEN,
      });
      for (const at of [-0.3, 0, 0.3]) {
        bush(
          part,
          [x + dx + at, base + 0.72, face + side * 0.1],
          0.15,
          detail,
          undefined,
          at ? '#e4574a' : '#f2b632',
        );
      }
    }
    if (detail < 2) {
      part.add('bulb', soft([0.56, 0.6, 0.11], 0.02, detail), {
        at: [x, base + 1.4, face],
        colour: '#ffcf7d',
      });
      part.add('gold', new SphereGeometry(0.045, 10, 7), {
        at: [x + 0.32, base + 0.9, face + side * 0.07],
        colour: PAINT.brass,
      });
    }
  }
  // The clock tower.
  const tower = ridge - 0.45;
  part.add('gloss', soft([0.96, 1.15, 0.96], 0.04, detail), {
    at: [x, tower + 0.57, z],
    colour: PAINT.cream,
  });
  part.add('gold', soft([1.1, 0.07, 1.1], 0.02, detail), {
    at: [x, tower + 1.15, z],
    colour: PAINT.gold,
  });
  for (const side of [-1, 1]) {
    const turn: Point = [Math.PI / 2, 0, 0];
    part.add('gold', new CylinderGeometry(0.37, 0.37, 0.05, pick(detail, 30, 16, 8)), {
      at: [x, tower + 0.68, z + side * 0.49],
      turn,
      colour: PAINT.gold,
    });
    part.add('bulb', new CylinderGeometry(0.32, 0.32, 0.06, pick(detail, 30, 16, 8)), {
      at: [x, tower + 0.68, z + side * 0.495],
      turn,
      colour: '#fff0cf',
    });
    if (detail === 2) continue;
    part.box('gloss', [0.03, 0.24, 0.02], {
      at: [x, tower + 0.78, z + side * 0.54],
      colour: '#22252a',
    });
    part.box('gloss', [0.18, 0.03, 0.02], {
      at: [x + 0.08, tower + 0.68, z + side * 0.54],
      colour: '#22252a',
    });
  }
  part.add('gloss', new ConeGeometry(0.82, 0.95, 4), {
    at: [x, tower + 1.65, z],
    turn: [0, Math.PI / 4, 0],
    colour: '#5a6b74',
  });
  finial(part, [x, tower + 2.08, z], 0.2, detail);
}

/** A glass-and-iron roof over the platform edge, with a wooden valance like old railway stations. */
function canopy(part: Part, detail: Detail): void {
  const [left, right, back, front, low, high] = [-7.1, 3.6, -2.15, 0.1, 3.35, 3.8];
  const bays = 6;
  for (let bay = 0; bay <= bays; bay++) {
    const x = left + 0.25 + ((right - left - 0.5) * bay) / bays;
    const [z, y] = [-1.42, 3.4];
    part.add('gloss', new CylinderGeometry(0.055, 0.075, y - DECK, pick(detail, 14, 8, 5)), {
      at: [x, (y + DECK) / 2, z],
      colour: GREEN,
    });
    if (detail < 2) {
      part.add('gold', new TorusGeometry(0.085, 0.025, 6, 16), {
        at: [x, DECK + 0.55, z],
        turn: [Math.PI / 2, 0, 0],
        colour: PAINT.gold,
      });
      part.add('gold', new TorusGeometry(0.075, 0.025, 6, 16), {
        at: [x, y - 0.55, z],
        turn: [Math.PI / 2, 0, 0],
        colour: PAINT.gold,
      });
      // Curled brackets.
      for (const side of [-1, 1]) {
        part.add('gloss', new TorusGeometry(0.34, 0.025, 6, 12, Math.PI / 2), {
          at: [x + side * 0.38, y - 0.4, z],
          turn: [0, side > 0 ? Math.PI : 0, 0],
          colour: GREEN,
        });
      }
    }
    bar(part, 'gloss', [x, low, back], [x, high, front], 0.035, GREEN, detail);
  }
  const strips = 22;
  for (let strip = 0; strip < strips; strip++) {
    const at = (u: number) => left + ((right - left) * (strip + u)) / strips;
    const colour = strip % 2 ? PAINT.cream : '#7fa58c';
    part.add(
      'gloss',
      sheet(
        1,
        1,
        (u, v) => [at(u), high + 0.05 - (high - low) * v, front + (back - front) * v],
        true,
      ),
      { colour: PAINT.cream },
    );
    part.add(
      'gloss',
      sheet(1, 1, (u, v) => [at(u), high + 0.02 - (high - low) * v, front + (back - front) * v]),
      { colour },
    );
  }
  const teeth = pick(detail, 44, 22, 1);
  for (let tooth = 0; tooth < teeth; tooth++) {
    const x = left + ((right - left) * (tooth + 0.5)) / teeth;
    const wide = (right - left) / teeth;
    part.box('gloss', [wide - 0.012, 0.26, 0.035], {
      at: [x, low - 0.08, back - 0.02],
      colour: PAINT.cream,
    });
    if (detail < 2) {
      part.add(
        'gloss',
        new CylinderGeometry(wide / 2 - 0.006, wide / 2 - 0.006, 0.035, pick(detail, 12, 7, 4)),
        {
          at: [x, low - 0.21, back - 0.02],
          turn: [Math.PI / 2, 0, 0],
          colour: PAINT.cream,
        },
      );
    }
  }
  part.add('gold', soft([right - left + 0.06, 0.05, 0.07], 0.02, detail), {
    at: [(left + right) / 2, low + 0.06, back - 0.03],
    colour: PAINT.gold,
  });
  for (let index = 0; index < 18; index++) {
    bulb(part, [left + 0.3 + index * 0.595, low - 0.02, back - 0.06], 0.045, detail);
  }
}

/** A round tank on tall legs, with a leather hose for the engine. */
function waterTower(part: Part, [x, z]: readonly [number, number], detail: Detail): void {
  const top = 2.7;
  for (const dx of [-0.55, 0.55]) {
    for (const dz of [-0.55, 0.55])
      bar(
        part,
        'wood',
        [x + dx * 1.15, 0, z + dz * 1.15],
        [x + dx, top, z + dz],
        0.075,
        '#7a5233',
        detail,
      );
    if (detail < 2) {
      bar(
        part,
        'metal',
        [x + dx * 1.1, 0.4, z - 0.6],
        [x + dx, 2.4, z + 0.55],
        0.018,
        PAINT.iron,
        detail,
      );
      bar(
        part,
        'metal',
        [x + dx * 1.1, 0.4, z + 0.6],
        [x + dx, 2.4, z - 0.55],
        0.018,
        PAINT.iron,
        detail,
      );
    }
  }
  const staves = pick(detail, 26, 14, 8);
  for (let stave = 0; stave < staves; stave++) {
    const turn = (stave / staves) * Math.PI * 2;
    part.box('wood', [(Math.PI * 1.72) / staves - 0.008, 1.45, 0.07], {
      at: [x + Math.sin(turn) * 0.84, top + 0.72, z + Math.cos(turn) * 0.84],
      turn: [0, turn, 0],
      colour: '#a9774a',
      vary: 0.12,
    });
  }
  part.add('wood', new CylinderGeometry(0.95, 0.95, 0.1, staves), {
    at: [x, top, z],
    colour: '#7a5233',
  });
  for (const y of [0.25, 0.75, 1.25]) {
    part.add('metal', new TorusGeometry(0.885, 0.022, 5, staves), {
      at: [x, top + y, z],
      turn: [Math.PI / 2, 0, 0],
      colour: PAINT.iron,
    });
  }
  part.add('gloss', new ConeGeometry(1.08, 0.66, staves), {
    at: [x, top + 1.78, z],
    colour: ENGINE_RED,
  });
  finial(part, [x, top + 2.05, z], 0.2, detail);
  part.add(
    'metal',
    tube(
      [
        [x, top + 0.2, z - 0.85],
        [x, top + 0.3, z - 1.25],
        [x, top - 0.05, z - 1.5],
        [x, top - 0.45, z - 1.52],
      ],
      0.07,
      detail,
    ),
    { colour: '#5b4a3c' },
  );
}

function station(detail: Detail): Part {
  const part = new Part();
  part.add('matte', rounded([17.6, 0.12, 5.9], 0.05, detail), {
    at: [0, 0.02, 1.38],
    colour: '#b9ad97',
  });
  platform(
    part,
    {
      left: -7.4,
      right: 5.9,
      near: LINE + 1.2,
      far: 2.35,
      top: DECK,
      front: 3.7,
      ways: [WAY_IN, WAY_OUT],
      posts: 0,
    },
    detail,
  );
  // Brick under the edge of the platform.
  part.box(
    'matte',
    [13.2, DECK - 0.1, 0.16],
    { at: [-0.75, (DECK - 0.1) / 2, LINE + 1.32], colour: '#a5503a' },
    0.7,
  );
  part.box(
    'matte',
    [13.2, DECK - 0.1, 0.16],
    { at: [-0.75, (DECK - 0.1) / 2, 2.2], colour: '#a5503a' },
    0.7,
  );
  for (const x of [-7.3, 5.8])
    part.box('matte', [0.16, DECK - 0.1, 4], { at: [x, (DECK - 0.1) / 2, 0.3], colour: '#a5503a' });
  hall(part, detail);
  canopy(part, detail);
  waterTower(part, [7.35, 0.2], detail);

  // The name board: a red ring with a blue bar and a white engine on it.
  const board: Point = [-5.6, DECK + 1.5, 1.9];
  for (const side of [-0.7, 0.7])
    bar(
      part,
      'gloss',
      [board[0] + side, DECK, board[2]],
      [board[0] + side, board[1] + 0.5, board[2]],
      0.045,
      GREEN,
      detail,
    );
  part.add('gloss', soft([1.9, 0.56, 0.08], 0.03, detail), { at: board, colour: PAINT.cream });
  part.add('gloss', soft([1.76, 0.43, 0.1], 0.02, detail), { at: board, colour: PAINT.navy });
  if (detail < 2) {
    for (const face of [-1, 1]) {
      const own = new Part();
      own.add('gloss', soft([0.5, 0.12, 0.02], 0.01, detail), {
        at: [-0.05, 0.02, 0],
        colour: PAINT.cream,
      });
      own.add('gloss', soft([0.16, 0.24, 0.02], 0.01, detail), {
        at: [0.2, 0.08, 0],
        colour: PAINT.cream,
      });
      own.add('gloss', soft([0.07, 0.13, 0.02], 0.01, detail), {
        at: [-0.22, 0.13, 0],
        colour: PAINT.cream,
      });
      for (const dx of [-0.2, 0, 0.2]) {
        own.add('gloss', new CylinderGeometry(0.06, 0.06, 0.02, 14), {
          at: [dx, -0.08, 0],
          turn: [Math.PI / 2, 0, 0],
          colour: PAINT.gold,
        });
      }
      part.join(own, {
        at: [board[0], board[1], board[2] + face * 0.06],
        turn: [0, face > 0 ? 0 : Math.PI, 0],
      });
    }
    // Trunks and a trolley, a bench, and tubs of flowers.
    part.add('wood', soft([0.9, 0.5, 0.5], 0.04, detail), {
      at: [-3.2, DECK + 0.25, 1.0],
      colour: '#8a4f2f',
    });
    part.add('gloss', soft([0.6, 0.34, 0.42], 0.04, detail), {
      at: [-3.15, DECK + 0.67, 1.0],
      turn: [0, 0.2, 0],
      colour: PAINT.teal,
    });
    for (const dx of [-0.25, 0.25])
      part.add('gold', soft([0.05, 0.52, 0.52], 0.01, detail), {
        at: [-3.2 + dx, DECK + 0.25, 1.0],
        colour: PAINT.brass,
      });
    barrel(part, [5.2, DECK, 0.7], 0.7, detail);
    for (const x of [-6.7, 3.1]) {
      part.add('wood', new CylinderGeometry(0.34, 0.27, 0.42, 14), {
        at: [x, DECK + 0.21, 0.9],
        colour: '#8a5f37',
      });
      part.add('metal', new TorusGeometry(0.325, 0.02, 6, 20), {
        at: [x, DECK + 0.32, 0.9],
        turn: [Math.PI / 2, 0, 0],
        colour: PAINT.iron,
      });
      bush(part, [x, DECK + 0.4, 0.9], 0.36, detail, undefined, x < 0 ? '#e4574a' : '#f2b632');
    }
  }
  // A signal that says the line is clear.
  bar(part, 'gloss', [8.35, 0, -1.55], [8.35, 3.7, -1.55], 0.06, PAINT.cream, detail);
  finial(part, [8.35, 3.7, -1.55], 0.18, detail);
  part.add('gloss', soft([0.86, 0.2, 0.04], 0.01, detail), {
    at: [7.95, 3.5, -1.55],
    turn: [0, 0, 0.6],
    colour: ENGINE_RED,
  });
  part.add('gloss', soft([0.1, 0.2, 0.045], 0.01, detail), {
    at: [7.7, 3.33, -1.55],
    turn: [0, 0, 0.6],
    colour: PAINT.cream,
  });
  for (const x of [-7.0, 2.6, 5.5]) {
    bar(part, 'gloss', [x, DECK, 2.0], [x, DECK + 2.1, 2.0], 0.05, GREEN, detail);
    lantern(part, [x, DECK + 2.3, 2.0], 0.5, detail);
  }
  flag(part, [-7.2, DECK, 2.2], 4.2, PAINT.red, detail);
  frontFence(part, 8.7, [-1.3, 4.3], [WAY_IN, WAY_OUT], detail);
  archway(part, [WAY_IN, 0, 4.3], true, detail);
  archway(part, [WAY_OUT, 0, 4.3], false, detail);
  return part;
}

export default {
  build: (detail) => ({
    static: station(detail),
    engine: engine(detail),
    tender: tender(detail),
    'carriage-0': carriage(0, detail),
    'carriage-1': carriage(1, detail),
    'carriage-2': carriage(2, detail),
  }),
  shading: 0.55,
  isApart: true,
} satisfies ModelSource;
