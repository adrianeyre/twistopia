import { CylinderGeometry } from 'three';
import { block, cowl, runningGear } from '../kit/coaster.ts';
import type { CarLook } from '../kit/coaster.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import { lathe, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [GREY, DARK, ORANGE, WHITE] = ['#a9b1b9', '#33393f', '#e4591f', '#eef1f3'];
const LOOK: CarLook = {
  style: 'launched',
  frame: DARK,
  wheel: '#22262a',
  seat: '#2b3035',
  padding: '#4c5a3d',
  bar: ORANGE,
  holds: 'shoulder',
  floor: 0.72,
};

/** Air force grey above, paler below, with a bright flash. */
const paint = (y: number, z: number): string => {
  const flash = z * 0.55 + y;
  if (flash > 0.62 && flash < 0.78) return ORANGE;
  return y < 0.36 ? '#c9ced3' : GREY;
};

function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  const open = { from: 0.46, to: 1.04 };
  part.add(
    'gloss',
    cowl(
      [
        [-1.5, 0.74, 0.12, 1.2],
        [-0.4, 0.82, 0.08, 1.26],
        [0.8, 0.82, 0.08, 1.28],
        [1.5, 0.74, 0.12, 1.24],
      ],
      detail,
      3,
      open,
    ),
    { colour: (_, y, z) => paint(y, z) },
  );
  for (const z of [-1.44, 0.16, 1.44]) {
    part.add('gloss', rounded([1.4, 0.58, 0.07], 0.03, detail), { at: [0, 0.5, z], colour: GREY });
  }
  for (const side of [-1, 1]) {
    // Stub wings, with a rail for lights along the tip.
    const wing = polygon([
      [0, -0.62],
      [0.26, -0.16],
      [0.26, 0.42],
      [0, 0.56],
    ]);
    part.add('gloss', cutout(wing, 0.05, detail), {
      at: [side * 0.8, side > 0 ? 0.4 : 0.35, 0.3],
      turn: [side > 0 ? Math.PI / 2 : -Math.PI / 2, 0, side > 0 ? 0 : Math.PI],
      colour: GREY,
    });
    block(
      part,
      'glow',
      [0.03, 0.05, 0.5],
      [side * 1.06, 0.375, 0.42],
      side > 0 ? '#3ee07a' : '#ff5148',
      detail,
    );
    if (detail === 2) continue;
    for (let mark = 0; mark < 3; mark++) {
      part.add(
        'gloss',
        cutout(
          polygon([
            [-0.05, 0],
            [0.05, 0],
            [0.11, 0.16],
            [0.01, 0.16],
          ]),
          0.012,
          detail,
        ),
        {
          at: [side * 0.826, 0.34, -1.08 + mark * 0.2],
          turn: [0, (side * Math.PI) / 2, 0],
          colour: '#f2c230',
        },
      );
    }
    for (let panel = 0; panel < 5; panel++) {
      block(
        part,
        'metal',
        [0.01, 0.42, 0.012],
        [side * 0.824, 0.5, -0.4 + panel * 0.4],
        DARK,
        detail,
      );
    }
  }
  return part;
}

/** A sharp nose with a canopy, and an air intake on each side. */
function nose(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    cowl(
      [
        [-3.0, 0.01, 0.38, 0.4],
        [-2.8, 0.1, 0.3, 0.5],
        [-2.4, 0.26, 0.2, 0.68],
        [-1.95, 0.46, 0.12, 0.86],
        [-1.46, 0.7, 0.12, 0.94],
      ],
      detail,
      2.3,
    ),
    { colour: (_, y, z) => (z < -2.62 ? DARK : y < 0.36 ? '#c9ced3' : z < -2.5 ? ORANGE : GREY) },
  );
  part.add(
    'glass',
    cowl(
      [
        [-2.3, 0.02, 0.68, 0.7],
        [-2.0, 0.2, 0.7, 0.96],
        [-1.6, 0.3, 0.8, 1.1],
        [-1.4, 0.32, 0.8, 1.08],
      ],
      detail,
      2.1,
    ),
    { colour: '#e2b45a' },
  );
  for (const side of [-1, 1]) {
    part.add('gloss', rounded([0.3, 0.42, 0.8], 0.06, detail), {
      at: [side * 0.62, 0.42, -1.76],
      colour: GREY,
    });
    part.add('matte', rounded([0.22, 0.32, 0.06], 0.02, detail), {
      at: [side * 0.62, 0.42, -2.16],
      colour: '#111417',
    });
    block(part, 'glow', [0.16, 0.04, 0.03], [side * 0.62, 0.18, -2.16], WHITE, detail);
  }
  return part;
}

/** Twin engines on the last car, with their afterburners lit. */
function tail(detail: Detail): Part {
  const part = new Part();
  const segments = pick(detail, 32, 16, 9);
  for (const side of [-1, 1]) {
    part.add(
      'metal',
      lathe(
        [
          [0.24, 0],
          [0.33, 0.06],
          [0.34, 0.4],
          [0.27, 0.72],
          [0.24, 0.72],
          [0.29, 0.4],
          [0.2, 0.2],
        ],
        segments,
      ),
      { at: [side * 0.38, 0.5, 1.46], turn: [Math.PI / 2, 0, 0], colour: '#59616a' },
    );
    part.add('glow', new CylinderGeometry(0.21, 0.21, 0.03, segments), {
      at: [side * 0.38, 0.5, 1.72],
      turn: [Math.PI / 2, 0, 0],
      colour: '#ff7a24',
    });
    part.add('glow', new CylinderGeometry(0.02, 0.15, 0.5, segments), {
      at: [side * 0.38, 0.5, 1.98],
      turn: [Math.PI / 2, 0, 0],
      colour: '#ffd27a',
    });
    // Tall fins that lean outwards.
    part.add(
      'gloss',
      cutout(
        polygon([
          [-0.35, 0],
          [0.4, 0],
          [0.5, 0.62],
          [0.2, 0.62],
        ]),
        0.05,
        detail,
      ),
      {
        at: [side * 0.6, 0.86, 1.5],
        turn: [0, -Math.PI / 2, side * -0.25],
        colour: (_x, y) => (y > 1.26 ? ORANGE : GREY),
      },
    );
  }
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.55,
} satisfies ModelSource;
