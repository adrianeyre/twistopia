import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { block, runningGear, sides } from '../kit/coaster.ts';
import type { CarLook, Point } from '../kit/coaster.ts';
import { PAINT, bar, beam, lantern, rounded, tube } from '../kit/fairground.ts';
import { iceClump, rough } from '../kit/indoor.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';

const [ASH, OAK, RED, FLEECE, ROPE] = ['#b98a58', '#8a5f3a', '#c4452f', '#f1ece0', '#d9c08e'];
const LOOK: CarLook = {
  style: 'indoor',
  frame: '#5b4430',
  wheel: '#3c4d5c',
  seat: '#a33a28',
  padding: '#c9573f',
  bar: '#e8b23a',
  holds: 'lap',
  floor: 0.62,
};

/** A long wooden sledge, with fleece round its edges and curled runners. */
function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  sides(
    part,
    {
      edge: [
        [-1.26, 0.86],
        [-0.86, 0.7],
        [-0.1, 0.72],
        [0.5, 0.74],
        [0.95, 0.94],
        [1.26, 1.2],
      ],
      bottom: [
        [-1.12, 0.26],
        [1.18, 0.26],
      ],
      half: 0.76,
      material: 'wood',
      colour: ASH,
    },
    detail,
  );
  for (const [z, high] of [
    [-1.18, 0.62],
    [1.2, 0.9],
  ] as const) {
    part.add('wood', rounded([1.44, high, 0.08], 0.03, detail), {
      at: [0, 0.24 + high / 2, z],
      colour: OAK,
    });
  }
  for (const side of [-1, 1]) {
    // Fleece rolled over the edge, tied down with rope.
    const roll: Point[] = [
      [side * 0.74, 0.88, -1.24],
      [side * 0.75, 0.74, -0.8],
      [side * 0.75, 0.76, 0],
      [side * 0.75, 0.8, 0.55],
      [side * 0.75, 0.98, 0.95],
      [side * 0.74, 1.24, 1.24],
    ];
    part.add('cloth', tube(roll, 0.085, detail), { colour: FLEECE });
    for (const end of [roll[0], roll.at(-1)] as Point[]) {
      part.add('cloth', new SphereGeometry(0.088, pick(detail, 12, 8, 5), pick(detail, 8, 5, 4)), {
        at: end,
        colour: FLEECE,
      });
    }
    if (detail < 2) {
      roll.slice(1, 5).forEach(([x, y, z]) => {
        part.add('matte', new TorusGeometry(0.095, 0.016, 6, 12), { at: [x, y, z], colour: ROPE });
      });
      for (let lump = 0; lump < 16; lump++) {
        const share = lump / 15;
        const [x, z] = [side * 0.77, -1.1 + share * 2.2];
        const y = 0.75 + Math.max(0, z - 0.5) ** 1.6 * 0.42 + Math.max(0, -0.75 - z) * 0.25;
        part.add('cloth', clump([0.1, 0.09, 0.1], 7, 5, 0.25), {
          at: [x, y, z],
          colour: FLEECE,
          vary: 0.05,
        });
      }
    }
    // Runners, held off the side by struts.
    const runner: Point[] = [
      [side * 0.9, 0.52, -1.24],
      [side * 0.9, 0.3, -1.36],
      [side * 0.9, 0.09, -1.18],
      [side * 0.9, 0.04, -0.8],
      [side * 0.9, 0.04, 1.2],
    ];
    part.add('metal', tube(runner, 0.045, detail), { colour: '#7b8a97' });
    if (detail === 2) continue;
    for (const z of [-0.85, 0, 0.85]) {
      beam(part, [side * 0.72, 0.5, z], [side * 0.9, 0.06, z], 0.06, OAK);
    }
    // Boards along the side, and an ice axe strapped to them.
    for (const y of [0.36, 0.52])
      block(part, 'wood', [0.02, 0.025, 2.3], [side * 0.785, y, 0], OAK, detail);
    bar(part, 'wood', [side * 0.82, 0.38, -0.55], [side * 0.82, 0.58, 0.4], 0.022, OAK, detail);
    part.add(
      'metal',
      tube(
        [
          [side * 0.82, 0.46, 0.5],
          [side * 0.82, 0.59, 0.41],
          [side * 0.82, 0.66, 0.24],
        ],
        0.026,
        detail,
      ),
      { colour: PAINT.steel },
    );
  }
  return part;
}

/** Supplies lashed to the front, over a plough for the snow. */
function nose(detail: Detail): Part {
  const part = new Part();
  // Two curved blades that meet in the middle.
  for (const side of [-1, 1]) {
    for (let row = 0; row < pick(detail, 6, 4, 2); row++) {
      const share = row / (pick(detail, 6, 4, 2) - 1);
      const y = 0.08 + share * 0.52;
      const out = 0.14 * Math.sin(share * Math.PI);
      part.add('gloss', rounded([1.02, pick(detail, 0.12, 0.19, 0.4), 0.05], 0.02, detail), {
        at: [side * 0.4, y, -2.14 + out - share * 0.1],
        turn: [-0.5 + share * 0.9, side * -0.62, 0],
        colour: row === 0 ? PAINT.steel : RED,
      });
    }
  }
  bar(part, 'metal', [0, 0.05, -2.45], [0, 0.66, -2.52], 0.05, PAINT.steel, detail);
  part.box('wood', [1.2, 0.1, 0.8], { at: [0, 0.24, -1.62], colour: OAK });
  // Crates, a bedroll and a coil of rope. All of them are low, so that everyone can see ahead.
  part.add('wood', rounded([0.62, 0.4, 0.5], 0.03, detail), {
    at: [-0.26, 0.5, -1.6],
    colour: ASH,
  });
  part.add('wood', rounded([0.46, 0.3, 0.46], 0.03, detail), {
    at: [0.36, 0.45, -1.64],
    colour: '#a5713f',
  });
  part.add('cloth', new CylinderGeometry(0.13, 0.13, 0.86, pick(detail, 16, 9, 6)), {
    at: [0.02, 0.82, -1.42],
    turn: [0, 0, Math.PI / 2],
    colour: '#3f7d8f',
  });
  if (detail < 2) {
    for (const x of [-0.5, -0.02])
      block(part, 'wood', [0.05, 0.42, 0.52], [x, 0.5, -1.6], OAK, detail);
    for (const x of [-0.28, 0.32]) {
      part.add('cloth', new TorusGeometry(0.135, 0.018, 6, 16), {
        at: [x, 0.82, -1.42],
        turn: [0, Math.PI / 2, 0],
        colour: ROPE,
      });
    }
    for (let ring = 0; ring < 3; ring++) {
      part.add('matte', new TorusGeometry(0.15 - ring * 0.012, 0.028, 7, 18), {
        at: [0.36, 0.63 + ring * 0.045, -1.68],
        turn: [Math.PI / 2, 0, 0],
        colour: ROPE,
      });
    }
    for (let lump = 0; lump < 7; lump++) {
      part.add('matte', clump([0.16, 0.07, 0.14], 8, 5, 0.2), {
        at: [-0.6 + lump * 0.2, 0.68 + rough(lump, 3) * 0.02, -2.2 + Math.abs(lump - 3) * 0.13],
        colour: '#f6fbfe',
      });
    }
  }
  for (const side of [-1, 1]) lantern(part, [side * 0.66, 0.74, -1.94], 0.32, detail);
  return part;
}

/** Ice that has grown on the back of the last sledge. */
function tail(detail: Detail): Part {
  const part = new Part();
  part.box('wood', [1.3, 0.1, 0.42], { at: [0, 0.3, 1.44], colour: OAK });
  for (const [x, size] of [
    [-0.42, 0.62],
    [0, 0.9],
    [0.42, 0.7],
  ] as const) {
    iceClump(part, [x, 0.34, 1.46], size, detail, Math.round(x * 5 + 4));
  }
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.55,
} satisfies ModelSource;
