import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { circle, cutout, polygon, soft, tiles } from '../kit/buildings.ts';
import { PAINT, bar, finial, lantern, lathe, rounded } from '../kit/fairground.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/** A small toilet block: plaster walls over glazed tiles, under a scalloped terracotta roof. */
const PLASTER = '#f5e6c8';
const STONE = '#d9ccb0';
const TILE = '#3f8fb0';
const DOOR = '#1f4e79';
const ROOF = '#c4603a';
/** The walls: half their width, the front and back, and the top. */
const [HALF, FRONT, BACK, TOP] = [1.2, 0.95, -1.18, 2.36];
const MIDDLE = (FRONT + BACK) / 2;
const FLOOR = 0.12;
const DADO = 0.98;
const DOORS = [-0.62, 0.62] as const;

function dado(part: Part, detail: Detail): void {
  const height = DADO - FLOOR;
  const depth = FRONT - BACK;
  /** One stretch of wall, from its left end as seen from outside. */
  const stretch = (x: number, z: number, wide: number, turn: number) => {
    const [ax, az] = [Math.cos(turn), -Math.sin(turn)];
    const place = (along: number, y: number, out: number) =>
      [x + ax * along + Math.sin(turn) * out, y, z + az * along + Math.cos(turn) * out] as const;
    part.box('gloss', [wide, height, 0.03], {
      at: place(wide / 2, FLOOR + height / 2, 0.004),
      turn: [0, turn, 0],
      colour: detail === 0 ? '#cfe0e2' : TILE,
    });
    part.add('gloss', soft([wide > 1 ? wide + 0.11 : wide, 0.055, 0.07], 0.012, detail), {
      at: place(wide / 2, DADO + 0.02, 0.02),
      turn: [0, turn, 0],
      colour: PAINT.white,
    });
    if (detail > 0) return;
    const columns = Math.max(1, Math.round(wide / 0.27));
    for (let row = 0; row < 4; row++) {
      for (let column = 0; column < columns; column++) {
        part.box('gloss', [wide / columns - 0.014, height / 4 - 0.014, 0.02], {
          at: place(((column + 0.5) / columns) * wide, FLOOR + ((row + 0.5) / 4) * height, 0.02),
          turn: [0, turn, 0],
          colour: row === 3 ? PAINT.yellow : TILE,
          vary: 0.14,
        });
      }
    }
  };
  stretch(-HALF, BACK, depth, -Math.PI / 2);
  stretch(HALF, FRONT, depth, Math.PI / 2);
  stretch(HALF, BACK, HALF * 2, Math.PI);
  stretch(-0.14, FRONT, 0.28, 0);
}

/** A figure for a door: legs apart in trousers, or in a dress. */
function figure(part: Part, [x, y, z]: [number, number, number], dress: boolean, detail: Detail) {
  const add = (shape: Parameters<typeof cutout>[0]) =>
    part.add('gloss', cutout(shape, 0.012, detail), { at: [x, y, z], colour: DOOR });
  add(circle(0, 0.105, 0.032));
  if (dress) {
    add(
      polygon([
        [-0.024, 0.062],
        [-0.07, -0.06],
        [0.07, -0.06],
        [0.024, 0.062],
      ]),
    );
    for (const side of [-1, 1]) {
      const legs = [side * 0.022 - 0.012, side * 0.022 + 0.012] as const;
      add(
        polygon([
          [legs[0], -0.06],
          [legs[0], -0.135],
          [legs[1], -0.135],
          [legs[1], -0.06],
        ]),
      );
    }
    return;
  }
  add(
    polygon([
      ...([
        [-0.05, 0.062],
        [-0.05, -0.03],
        [-0.032, -0.03],
        [-0.032, -0.135],
        [-0.005, -0.135],
      ] as const),
      ...([
        [-0.005, -0.04],
        [0.005, -0.04],
        [0.005, -0.135],
        [0.032, -0.135],
      ] as const),
      ...([
        [0.032, -0.03],
        [0.05, -0.03],
        [0.05, 0.062],
      ] as const),
    ]),
  );
}

function door(part: Part, x: number, detail: Detail): void {
  const [wide, tall] = [0.76, 1.94];
  const middle = FLOOR + tall / 2;
  part.add('gloss', soft([wide, tall, 0.06], 0.012, detail), {
    at: [x, middle, FRONT + 0.02],
    colour: DOOR,
  });
  // The frame, with a small canopy on top.
  for (const side of [-1, 1]) {
    part.add('gloss', soft([0.09, tall + 0.04, 0.13], 0.02, detail), {
      at: [x + side * (wide / 2 + 0.045), middle, FRONT + 0.035],
      colour: PAINT.white,
    });
  }
  part.add('gloss', soft([wide + 0.24, 0.1, 0.17], 0.025, detail), {
    at: [x, FLOOR + tall + 0.05, FRONT + 0.05],
    colour: PAINT.white,
  });
  part.add('gloss', new CylinderGeometry(0.17, 0.17, 0.02, pick(detail, 32, 16, 8)), {
    at: [x, 1.52, FRONT + 0.058],
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.white,
  });
  figure(part, [x, 1.525, FRONT + 0.066], x > 0, detail);
  if (detail === 2) return;
  part.add('gold', new TorusGeometry(0.172, 0.011, 6, pick(detail, 32, 16, 8)), {
    at: [x, 1.52, FRONT + 0.064],
    colour: PAINT.gold,
  });
  part.add('gloss', soft([wide - 0.2, 0.62, 0.03], 0.012, detail), {
    at: [x, 0.68, FRONT + 0.05],
    colour: '#2b6494',
  });
  part.add('gold', soft([wide - 0.1, 0.14, 0.012], 0.004, detail), {
    at: [x, FLOOR + 0.11, FRONT + 0.055],
    colour: PAINT.brass,
  });
  // The handle is on the side nearer the middle.
  const grip = x - Math.sign(x) * 0.29;
  part.add('gold', soft([0.055, 0.2, 0.014], 0.006, detail), {
    at: [grip, 1.12, FRONT + 0.055],
    colour: PAINT.brass,
  });
  const lever = grip + Math.sign(x) * 0.09;
  bar(
    part,
    'gold',
    [grip, 1.15, FRONT + 0.095],
    [lever, 1.15, FRONT + 0.095],
    0.012,
    PAINT.brass,
    1,
  );
  bar(part, 'gold', [grip, 1.15, FRONT + 0.05], [grip, 1.15, FRONT + 0.1], 0.012, PAINT.brass, 1);
}

function walls(part: Part, detail: Detail): void {
  part.add('matte', rounded([2.72, FLOOR, 2.5], 0.03, detail), {
    at: [0, FLOOR / 2, -0.02],
    colour: PAINT.concrete,
  });
  part.box(
    'matte',
    [HALF * 2, TOP - FLOOR, FRONT - BACK],
    { at: [0, (TOP + FLOOR) / 2, MIDDLE], colour: PLASTER },
    pick(detail, 0.3, 0.7, 9),
  );
  dado(part, detail);
  for (const x of DOORS) door(part, x, detail);
  if (detail === 2) return;

  // Corner stones, long and short in turn.
  const stones = pick(detail, 7, 5, 0);
  const tall = (TOP - FLOOR) / stones;
  for (const sideX of [-1, 1]) {
    for (const z of [FRONT, BACK]) {
      for (let index = 0; index < stones; index++) {
        const [long, short] = index % 2 ? [0.2, 0.13] : [0.13, 0.2];
        part.add('matte', soft([long, tall - 0.016, short], 0.012, detail), {
          at: [
            sideX * (HALF + 0.035 - long / 2),
            FLOOR + tall * (index + 0.5),
            z + Math.sign(z) * (0.035 - short / 2),
          ],
          colour: STONE,
          vary: 0.08,
        });
      }
    }
    // A round window high in each side.
    const at = [sideX * (HALF + 0.01), 1.68, MIDDLE] as const;
    part.add('glass', new CylinderGeometry(0.25, 0.25, 0.03, pick(detail, 28, 14, 8)), {
      at,
      turn: [0, 0, Math.PI / 2],
      colour: '#b9d6de',
    });
    part.add(
      'gloss',
      new TorusGeometry(0.265, 0.035, pick(detail, 8, 5, 4), pick(detail, 32, 14, 8)),
      {
        at,
        turn: [0, Math.PI / 2, 0],
        colour: PAINT.white,
      },
    );
    part.box('gloss', [0.05, 0.5, 0.03], { at, colour: PAINT.white });
    part.box('gloss', [0.05, 0.03, 0.5], { at, colour: PAINT.white });
  }
}

function roof(part: Part, detail: Detail): void {
  const [x, z, low, high, half] = [1.4, 1.3, TOP + 0.05, 3.12, 0.3];
  part.add('gloss', rounded([x * 2 - 0.06, 0.13, z * 2 - 0.06], 0.03, detail), {
    at: [0, TOP - 0.01, 0],
    colour: PAINT.white,
  });
  const look = {
    rows: 7,
    tile: 0.24,
    material: 'matte',
    colour: ROOF,
    round: true,
  } as const;
  const corner = (sx: number, sz: number) => [sx * x, low, sz * z] as const;
  const end = (sx: number) => [sx * half, high, 0] as const;
  tiles(part, { ...look, eave: [corner(-1, 1), corner(1, 1)], ridge: [end(-1), end(1)] }, detail);
  tiles(part, { ...look, eave: [corner(1, -1), corner(-1, -1)], ridge: [end(1), end(-1)] }, detail);
  tiles(part, { ...look, eave: [corner(1, 1), corner(1, -1)], ridge: [end(1), end(1)] }, detail);
  tiles(
    part,
    { ...look, eave: [corner(-1, -1), corner(-1, 1)], ridge: [end(-1), end(-1)] },
    detail,
  );
  if (detail === 2) return;
  const cap = '#a94e2e';
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) bar(part, 'matte', corner(sx, sz), end(sx), 0.05, cap, detail);
    part.add('matte', new SphereGeometry(0.066, pick(detail, 12, 8, 4), pick(detail, 8, 5, 3)), {
      at: end(sx),
      colour: cap,
    });
  }
  bar(part, 'matte', end(-1), end(1), 0.06, cap, detail);
  finial(part, [0, high + 0.03, 0], 0.09, detail);
}

/** A clipped bush in a pot, between the doors. */
function bush(part: Part, detail: Detail): void {
  const at = [0, FLOOR, FRONT + 0.17] as const;
  part.add(
    'matte',
    lathe(
      [
        [0, 0],
        [0.075, 0],
        [0.1, 0.17],
        [0.12, 0.17],
        [0.12, 0.21],
        [0.09, 0.21],
        [0, 0.19],
      ],
      pick(detail, 18, 10, 6),
    ),
    { at, colour: '#b9643f' },
  );
  const leaves = pick(detail, 26, 10, 1);
  for (let index = 0; index < leaves; index++) {
    const height = detail === 2 ? 0 : 1 - (2 * (index + 0.5)) / leaves;
    const flat = detail === 2 ? 0 : Math.sqrt(1 - height * height);
    const angle = index * 2.39996;
    part.add(
      'leaf',
      new SphereGeometry(pick(detail, 0.055, 0.075, 0.15), pick(detail, 6, 5, 5), 4),
      {
        at: [
          Math.sin(angle) * flat * 0.1,
          FLOOR + 0.36 + height * 0.12,
          at[2] + Math.cos(angle) * flat * 0.1,
        ],
        turn: [random() * 3, random() * 3, 0],
        colour: '#4f8f3f',
        vary: 0.18,
      },
    );
  }
}

function block(detail: Detail): Part {
  const part = new Part();
  walls(part, detail);
  roof(part, detail);
  bush(part, detail);
  // The lamp hangs from a bracket between the doors.
  if (detail < 2) {
    part.add('metal', soft([0.1, 0.2, 0.03], 0.01, detail), {
      at: [0, 2.12, FRONT + 0.015],
      colour: PAINT.iron,
    });
    bar(part, 'metal', [0, 2.16, FRONT], [0, 2.16, FRONT + 0.22], 0.016, PAINT.iron, detail);
    bar(part, 'metal', [0, 2.05, FRONT], [0, 2.16, FRONT + 0.16], 0.011, PAINT.iron, detail);
  }
  lantern(part, [0, 1.87, FRONT + 0.2], 0.4, detail);
  return part;
}

export default {
  build: (detail) => ({ static: block(detail) }),
  shading: 0.5,
} satisfies ModelSource;
