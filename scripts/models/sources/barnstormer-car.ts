import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { block, cowl, runningGear, sides } from '../kit/coaster.ts';
import type { CarLook } from '../kit/coaster.ts';
import { PAINT, bar, lathe, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [RED, CREAM, WOOD] = ['#c23a2c', '#f3e7c9', '#a87443'];
const LOOK: CarLook = {
  style: 'wooden',
  frame: '#4b3a2c',
  wheel: '#26282b',
  seat: '#7a4a2a',
  padding: '#a5683c',
  bar: '#2b211d',
  holds: 'lap',
  floor: 0.68,
};

/** An open two-seat aeroplane, twice over: canvas over ribs, with a wire-braced wing stub. */
function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  sides(
    part,
    {
      edge: [
        [-1.32, 0.86],
        [-0.95, 0.96],
        [-0.62, 0.78],
        [-0.2, 0.78],
        [0.06, 0.98],
        [0.34, 0.8],
        [0.86, 0.8],
        [1.12, 1.0],
        [1.32, 0.9],
      ],
      bottom: [
        [-1.26, 0.2],
        [1.26, 0.2],
      ],
      half: 0.74,
      colour: (_, y) => (y > 0.56 ? RED : CREAM),
      trim: '#5b3520',
      trimMaterial: 'wood',
    },
    detail,
  );
  part.add('gloss', rounded([1.42, 0.66, 0.08], 0.03, detail), {
    at: [0, 0.53, -1.27],
    colour: RED,
  });
  part.add('gloss', rounded([1.42, 0.7, 0.08], 0.03, detail), { at: [0, 0.55, 1.26], colour: RED });
  for (const side of [-1, 1]) {
    // Short wings, kept inside the space that a train has.
    part.add('gloss', rounded([0.36, 0.06, 0.62], 0.025, detail), {
      at: [side * 0.93, 0.34, -0.1],
      colour: CREAM,
    });
    if (detail === 2) continue;
    for (let rib = 0; rib < 9; rib++) {
      block(
        part,
        'gloss',
        [0.012, 0.6, 0.03],
        [side * 0.772, 0.52, -1.12 + rib * 0.28],
        '#8f281e',
        detail,
      );
    }
    // A roundel in cream and blue.
    for (const [radius, colour, out] of [
      [0.2, PAINT.navy, 0.776],
      [0.14, PAINT.white, 0.784],
      [0.07, PAINT.yellow, 0.792],
    ] as const) {
      part.add('gloss', new CylinderGeometry(radius, radius, 0.02, pick(detail, 28, 14, 8)), {
        at: [side * out, 0.55, 0.3],
        turn: [0, 0, Math.PI / 2],
        colour,
      });
    }
    bar(
      part,
      'metal',
      [side * 0.76, 0.84, -0.36],
      [side * 1.06, 0.36, -0.36],
      0.014,
      PAINT.steel,
      detail,
    );
    bar(
      part,
      'metal',
      [side * 0.76, 0.84, 0.16],
      [side * 1.06, 0.36, 0.16],
      0.014,
      PAINT.steel,
      detail,
    );
  }
  for (const z of [-0.98, 0.14]) {
    if (detail === 2) break;
    // A small windscreen in front of each row.
    part.add('glass', rounded([0.9, 0.22, 0.03], 0.012, detail), {
      at: [0, 1.0, z],
      turn: [-0.5, 0, 0],
      colour: '#bfe0e8',
    });
    part.box('wood', [1.34, 0.05, 0.12], { at: [0, 0.88, z - 0.04], colour: WOOD });
  }
  return part;
}

/** A radial engine with a wooden propeller. */
function nose(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    cowl(
      [
        [-1.92, 0.46, 0.2, 1.0],
        [-1.7, 0.56, 0.13, 1.06],
        [-1.45, 0.64, 0.14, 1.02],
        [-1.25, 0.7, 0.18, 0.9],
      ],
      detail,
      2.2,
    ),
    { colour: (_x, _y, z) => (z < -1.74 ? CREAM : RED) },
  );
  part.add(
    'metal',
    new TorusGeometry(0.42, 0.055, pick(detail, 10, 6, 4), pick(detail, 40, 20, 10)),
    {
      at: [0, 0.6, -1.94],
      colour: PAINT.brass,
    },
  );
  part.add('metal', new CylinderGeometry(0.4, 0.4, 0.1, pick(detail, 32, 16, 8)), {
    at: [0, 0.6, -1.88],
    turn: [Math.PI / 2, 0, 0],
    colour: '#25282c',
  });
  const cylinders = pick(detail, 9, 9, 0);
  for (let index = 0; index < cylinders; index++) {
    const angle = (index / 9) * Math.PI * 2;
    const [c, s] = [Math.sin(angle), Math.cos(angle)];
    for (let fin = 0; fin < pick(detail, 5, 1, 0); fin++) {
      const out = 0.17 + fin * 0.045;
      part.add('metal', new CylinderGeometry(0.075, 0.075, detail === 0 ? 0.022 : 0.2, 10), {
        at: [c * out, 0.6 + s * out, -1.95],
        turn: [0, 0, -angle],
        colour: fin % 2 ? '#7d858d' : '#a3abb3',
      });
    }
  }
  part.add(
    'gloss',
    lathe(
      [
        [0, 0.3],
        [0.08, 0.26],
        [0.13, 0.12],
        [0.14, 0],
      ],
      pick(detail, 20, 10, 6),
    ),
    {
      at: [0, 0.6, -1.98],
      turn: [-Math.PI / 2, 0, 0],
      colour: PAINT.yellow,
    },
  );
  for (const turn of [0, Math.PI]) {
    const blade = new Part();
    blade.add('wood', new SphereGeometry(1, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
      at: [0, 0.32, 0],
      size: [0.085, 0.3, 0.03],
      turn: [0, 0.5, 0],
      colour: (_x, y) => (y > 0.52 ? PAINT.yellow : WOOD),
    });
    part.join(blade, { at: [0, 0.6, -2.1], turn: [0, 0, turn + 0.7] });
  }
  return part;
}

/** A tailplane on the last car. */
function tail(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    cowl(
      [
        [1.25, 0.68, 0.2, 0.92],
        [1.6, 0.44, 0.34, 0.86],
        [2.05, 0.12, 0.55, 0.78],
      ],
      detail,
    ),
    { colour: (_, y) => (y > 0.56 ? RED : CREAM) },
  );
  part.add('gloss', new SphereGeometry(1, pick(detail, 20, 10, 6), pick(detail, 14, 8, 5)), {
    at: [0, 1.02, 1.92],
    size: [0.035, 0.42, 0.3],
    colour: (_x, y) => (y > 1.12 ? CREAM : RED),
  });
  part.add('gloss', new SphereGeometry(1, pick(detail, 20, 10, 6), pick(detail, 10, 6, 4)), {
    at: [0, 0.74, 1.9],
    size: [0.8, 0.03, 0.26],
    colour: (x) => (Math.abs(x) > 0.55 ? CREAM : RED),
  });
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.6,
} satisfies ModelSource;
