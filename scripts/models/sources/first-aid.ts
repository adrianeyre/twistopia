import { BoxGeometry, CylinderGeometry, SphereGeometry } from 'three';
import { circle, cross, cutout, polygon, soft, tiles } from '../kit/buildings.ts';
import { PAINT, bar, lantern, rounded } from '../kit/fairground.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/** A first aid cabin: white boards under a green shingled roof, with a hatch that people walk up to. */
const GREEN = '#1f8a52';
const DARK_GREEN = '#17693f';
const BOARD = '#fbf8f0';
const [HALF, FRONT, BACK, EAVE] = [1.2, 0.92, -1.18, 2.18];
const FLOOR = 0.14;
/** Height of the walls above the eaves, at the middle of each end. */
const RISE = 0.98;
const COUNTER = 1.04;
const HATCH = { left: -1, right: 0.1, top: 2 } as const;
const DOOR = { left: 0.4, right: 1.02, top: 2.04 } as const;

/** Boards with a shadow between them. `x` runs along the wall, from the left as seen from outside. */
function boards(
  part: Part,
  place: (x: number, y: number, out: number) => readonly [number, number, number],
  turn: number,
  [from, to]: readonly [number, number],
  [low, high]: readonly [number, number],
  detail: Detail,
): void {
  part.box(
    'matte',
    [to - from, high - low, 0.05],
    {
      at: place((from + to) / 2, (low + high) / 2, detail === 0 ? -0.025 : -0.005),
      turn: [0, turn, 0],
      colour: detail === 0 ? '#aebcb2' : BOARD,
    },
    9,
  );
  if (detail > 0) return;
  // Every wall counts its boards from the floor, so that they line up at the corners.
  const first = Math.floor((low - FLOOR) / 0.146 + 0.01);
  for (let row = first; FLOOR + row * 0.146 < high - 0.02; row++) {
    const [bottom, top] = [
      Math.max(low, FLOOR + row * 0.146),
      Math.min(high, FLOOR + (row + 1) * 0.146 - 0.016),
    ];
    if (top - bottom < 0.01) continue;
    part.add('matte', new BoxGeometry(to - from, top - bottom, 0.03), {
      at: place((from + to) / 2, (bottom + top) / 2, 0.005),
      turn: [0, turn, 0],
      colour: BOARD,
      vary: 0.03,
    });
  }
}

function walls(part: Part, detail: Detail): void {
  const depth = FRONT - BACK;
  part.add('matte', rounded([2.72, FLOOR, 2.5], 0.03, detail), {
    at: [0, FLOOR / 2, -0.02],
    colour: PAINT.concrete,
  });
  part.box('wood', [HALF * 2 - 0.1, 0.03, depth - 0.1], {
    at: [0, FLOOR + 0.01, (FRONT + BACK) / 2],
    colour: PAINT.pine,
  });
  const front = (x: number, y: number, out: number) => [x, y, FRONT + out] as const;
  const back = (x: number, y: number, out: number) => [-x, y, BACK - out] as const;
  const sideOf = (side: number) => (x: number, y: number, out: number) =>
    [side * (HALF + out), y, (FRONT + BACK) / 2 - side * x] as const;
  boards(part, front, 0, [-HALF, DOOR.left], [FLOOR, COUNTER - 0.05], detail);
  boards(part, front, 0, [-HALF, HATCH.left], [COUNTER - 0.05, HATCH.top], detail);
  boards(part, front, 0, [HATCH.right, DOOR.left], [COUNTER - 0.05, HATCH.top], detail);
  boards(part, front, 0, [DOOR.right, HALF], [FLOOR, HATCH.top], detail);
  boards(part, front, 0, [-HALF, HALF], [HATCH.top, EAVE], detail);
  boards(part, back, Math.PI, [-HALF, HALF], [FLOOR, EAVE], detail);
  for (const side of [-1, 1]) {
    boards(
      part,
      sideOf(side),
      (side * Math.PI) / 2,
      [-depth / 2, depth / 2],
      [FLOOR, EAVE],
      detail,
    );
  }
  // The pointed top of each end, and plain walls inside.
  const gable = polygon([
    [-HALF, 0],
    [HALF, 0],
    [0, RISE],
  ]);
  for (const z of [FRONT - 0.06, BACK - 0.02]) {
    part.add('matte', cutout(gable, 0.08, detail), { at: [0, EAVE - 0.02, z], colour: BOARD });
  }
  if (detail === 2) {
    // The hatch and the door, as dark and green panels.
    part.box('matte', [HATCH.right - HATCH.left, HATCH.top - COUNTER, 0.02], {
      at: [(HATCH.left + HATCH.right) / 2, (HATCH.top + COUNTER) / 2, FRONT - 0.1],
      colour: '#8d9a86',
    });
    return;
  }
  part.box('matte', [HALF * 2 - 0.1, EAVE - FLOOR, 0.02], {
    at: [0, (EAVE + FLOOR) / 2, BACK + 0.06],
    colour: '#cfe3d2',
  });
  part.box('matte', [HALF * 2 - 0.06, 0.03, depth - 0.1], {
    at: [0, EAVE + 0.01, (FRONT + BACK) / 2],
    colour: PAINT.white,
  });
  for (const x of [-HALF, HALF]) {
    for (const z of [FRONT, BACK]) {
      part.add('gloss', soft([0.13, EAVE - FLOOR, 0.13], 0.02, detail), {
        at: [x, (EAVE + FLOOR) / 2, z],
        colour: GREEN,
      });
    }
  }
}

function front(part: Part, detail: Detail): void {
  const { left, right, top } = HATCH;
  const middle = (left + right) / 2;
  const wide = right - left;
  part.add('wood', rounded([wide + 0.2, 0.06, 0.5], 0.02, detail), {
    at: [middle, COUNTER - 0.01, FRONT + 0.05],
    colour: PAINT.oak,
  });
  // The door, in two halves like a stable's, with a cross on the lower one.
  const across = (DOOR.left + DOOR.right) / 2;
  const span = DOOR.right - DOOR.left;
  const split = 1.1;
  part.add('gloss', soft([span, DOOR.top - FLOOR, 0.05], 0.012, detail), {
    at: [across, (DOOR.top + FLOOR) / 2, FRONT],
    colour: GREEN,
  });
  part.add('gloss', cutout(cross(0.3, 0.1), 0.014, detail), {
    at: [across, 0.64, FRONT + 0.024],
    colour: PAINT.white,
  });
  part.add('glass', new BoxGeometry(span - 0.22, 0.52, 0.03), {
    at: [across, 1.58, FRONT + 0.018],
    colour: '#b9d6de',
  });
  if (detail === 2) return;

  const trim = (x: number, y: number, w: number, h: number, out = 0.03) =>
    part.add('gloss', soft([w, h, 0.1], 0.015, detail), {
      at: [x, y, FRONT + out],
      colour: PAINT.white,
    });
  for (const x of [left - 0.035, right + 0.035]) {
    trim(x, (COUNTER + top) / 2, 0.09, top - COUNTER + 0.06);
  }
  trim(middle, top + 0.04, wide + 0.2, 0.1);
  for (const x of [DOOR.left - 0.035, DOOR.right + 0.035]) {
    trim(x, (DOOR.top + FLOOR) / 2, 0.08, DOOR.top - FLOOR);
  }
  trim(across, DOOR.top + 0.03, span + 0.17, 0.08);
  part.box('gloss', [span, 0.025, 0.02], {
    at: [across, split, FRONT + 0.024],
    colour: DARK_GREEN,
  });
  for (const [x, y, w, h] of [
    ...([
      [across, 1.86, span - 0.16, 0.045],
      [across, 1.3, span - 0.16, 0.045],
      [across, 1.58, 0.025, 0.52],
    ] as const),
    ...([
      [across - (span - 0.19) / 2, 1.58, 0.045, 0.6],
      [across + (span - 0.19) / 2, 1.58, 0.045, 0.6],
    ] as const),
  ]) {
    part.box('gloss', [w, h, 0.024], { at: [x, y, FRONT + 0.034], colour: PAINT.white });
  }
  part.add('gold', new SphereGeometry(0.032, pick(detail, 12, 6, 4), pick(detail, 8, 5, 3)), {
    at: [DOOR.left + 0.07, 1.02, FRONT + 0.055],
    colour: PAINT.brass,
  });
  // The hatch's own shutter, propped open above it.
  part.add('gloss', soft([wide - 0.02, 0.04, 0.42], 0.012, detail), {
    at: [middle, top + 0.03, FRONT + 0.27],
    turn: [0.24, 0, 0],
    colour: GREEN,
  });
  for (const x of [left + 0.03, right - 0.03]) {
    bar(
      part,
      'metal',
      [x, 1.62, FRONT + 0.06],
      [x, top - 0.02, FRONT + 0.42],
      0.011,
      PAINT.iron,
      detail,
    );
  }
  // A flower box below the counter.
  part.add('gloss', soft([wide - 0.08, 0.16, 0.17], 0.02, detail), {
    at: [middle, 0.56, FRONT + 0.115],
    colour: GREEN,
  });
  const flowers = pick(detail, 13, 7, 0);
  for (let index = 0; index < flowers; index++) {
    const x = middle + ((index + 0.5) / flowers - 0.5) * (wide - 0.16);
    const lift = random() * 0.04;
    part.add('leaf', new SphereGeometry(pick(detail, 0.07, 0.095, 0), 6, 4), {
      at: [x, 0.66, FRONT + 0.115],
      colour: '#4d8a3b',
      vary: 0.2,
    });
    for (const [dx, dz] of [
      [-0.02, 0.05],
      [0.025, 0],
    ] as const) {
      part.add('matte', new SphereGeometry(pick(detail, 0.027, 0.036, 0), 6, 4), {
        at: [x + dx, 0.725 + lift - dz * 0.4, FRONT + 0.115 + dz],
        colour: index % 2 ? '#fffaf0' : '#f3c13c',
      });
    }
  }
}

/** Shelves of supplies, seen through the hatch. */
function inside(part: Part, detail: Detail): void {
  if (detail === 2) return;
  for (const height of [1.2, 1.62]) {
    part.add('wood', soft([1.5, 0.04, 0.28], 0.01, detail), {
      at: [-0.4, height, BACK + 0.22],
      colour: PAINT.oak,
    });
  }
  const z = BACK + 0.24;
  for (const [x, y, colour] of [
    [-0.86, 1.33, GREEN],
    [-0.1, 1.75, GREEN],
  ] as const) {
    part.add('gloss', soft([0.32, 0.22, 0.18], 0.025, detail), { at: [x, y, z], colour });
    part.add('gloss', cutout(cross(0.15, 0.05), 0.01, detail), {
      at: [x, y, z + 0.09],
      colour: PAINT.white,
    });
  }
  const sides = pick(detail, 12, 7, 0);
  ['#c9772f', '#3f8fb0', '#f3efe2', '#c9772f', '#5aa469'].forEach((colour, index) => {
    const [x, y] = [-0.55 + index * 0.13, 1.22];
    part.add('gloss', new CylinderGeometry(0.045, 0.045, 0.16, sides), {
      at: [x, y + 0.08, z],
      colour,
    });
    part.add('gloss', new CylinderGeometry(0.026, 0.026, 0.05, sides), {
      at: [x, y + 0.185, z],
      colour: PAINT.white,
    });
  });
  // Rolled bandages and folded blankets.
  for (let index = 0; index < 4; index++) {
    part.add('cloth', new CylinderGeometry(0.055, 0.055, 0.1, sides), {
      at: [-0.88 + index * 0.13, 1.695, z],
      turn: [Math.PI / 2, 0, 0],
      colour: '#fbf4e4',
    });
  }
  ['#d9694a', '#3f8fb0', '#f2dfae'].forEach((colour, index) => {
    part.add('cloth', soft([0.36, 0.07, 0.22], 0.025, detail), {
      at: [0.18, 1.255 + index * 0.07, z],
      colour,
    });
  });
  // On the counter: a bell, and a green case.
  part.add('gold', new SphereGeometry(0.055, pick(detail, 16, 8, 0), 6, 0, Math.PI * 2, 0, 1.6), {
    at: [-0.12, COUNTER + 0.025, FRONT + 0.16],
    colour: PAINT.brass,
  });
  part.add('gold', new SphereGeometry(0.012, 6, 4), {
    at: [-0.12, COUNTER + 0.088, FRONT + 0.16],
    colour: PAINT.brass,
  });
  part.add('gloss', soft([0.34, 0.2, 0.16], 0.03, detail), {
    at: [-0.72, COUNTER + 0.12, FRONT + 0.06],
    colour: PAINT.white,
  });
  part.add('gloss', cutout(cross(0.14, 0.046), 0.01, detail), {
    at: [-0.72, COUNTER + 0.12, FRONT + 0.139],
    colour: GREEN,
  });
}

function roof(part: Part, detail: Detail): void {
  const [z0, z1, x] = [-1.28, 1.14, 1.4];
  // The slope of the ends, carried on past the walls.
  const slope = RISE / HALF;
  const ridge = EAVE + RISE + 0.05;
  const low = ridge - x * slope;
  const length = Math.hypot(x, ridge - low);
  for (const side of [-1, 1]) {
    part.box('gloss', [length, 0.07, z1 - z0], {
      at: [(side * x) / 2, (ridge + low) / 2 - 0.035, (z0 + z1) / 2],
      turn: [0, 0, -side * Math.atan(slope)],
      colour: PAINT.white,
    });
    const at = (px: number, y: number, z: number) => [side * px, y + 0.012, z] as const;
    const [near, far] = side > 0 ? [z1, z0] : [z0, z1];
    tiles(
      part,
      {
        eave: [at(x + 0.03, low - 0.02, near), at(x + 0.03, low - 0.02, far)],
        ridge: [at(0, ridge, near), at(0, ridge, far)],
        rows: 9,
        tile: 0.22,
        material: 'matte',
        colour: GREEN,
        round: false,
      },
      detail,
    );
    for (const z of detail === 2 ? [] : [z0 - 0.01, z1 + 0.01]) {
      part.box('gloss', [length, 0.15, 0.045], {
        at: [(side * x) / 2, (ridge + low) / 2 - 0.08, z],
        turn: [0, 0, -side * Math.atan(slope)],
        colour: PAINT.white,
      });
    }
  }
  if (detail < 2) {
    bar(
      part,
      'matte',
      [0, ridge + 0.02, z0 - 0.03],
      [0, ridge + 0.02, z1 + 0.03],
      0.05,
      DARK_GREEN,
      detail,
    );
  }
  // The sign stands in front of the pointed end.
  const y = EAVE + 0.44;
  part.add('gloss', cutout(circle(0, 0, 0.47), 0.05, detail, pick(detail, 24, 12, 5)), {
    at: [0, y, z1 + 0.03],
    colour: PAINT.white,
  });
  part.add('gloss', cutout(circle(0, 0, 0.42), 0.02, detail, pick(detail, 24, 12, 5)), {
    at: [0, y, z1 + 0.075],
    colour: GREEN,
  });
  part.add('gloss', cutout(cross(0.58, 0.19), 0.025, detail), {
    at: [0, y, z1 + 0.09],
    colour: '#ffffff',
  });
}

function cabin(detail: Detail): Part {
  const part = new Part();
  walls(part, detail);
  front(part, detail);
  inside(part, detail);
  roof(part, detail);
  const [x, z] = [0.25, FRONT + 0.22];
  if (detail < 2) {
    bar(part, 'metal', [x, 1.98, FRONT], [x, 1.98, z + 0.02], 0.014, PAINT.iron, detail);
    bar(part, 'metal', [x, 1.86, FRONT], [x, 1.98, z - 0.05], 0.01, PAINT.iron, detail);
  }
  lantern(part, [x, 1.72, z], 0.36, detail);
  return part;
}

export default {
  build: (detail) => ({ static: cabin(detail) }),
  shading: 0.5,
} satisfies ModelSource;
