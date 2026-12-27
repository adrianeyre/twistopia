import { SphereGeometry, TorusGeometry } from 'three';
import { block, cowl, runningGear } from '../kit/coaster.ts';
import type { CarLook } from '../kit/coaster.ts';
import { rounded, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [WHITE, GREY, CYAN, DARK] = ['#f2f6f8', '#8d9ba6', '#25e6dc', '#26323a'];
const LOOK: CarLook = {
  style: 'launched',
  frame: DARK,
  wheel: '#18b9b2',
  seat: DARK,
  padding: '#40525e',
  bar: WHITE,
  holds: 'shoulder',
  floor: 0.72,
};
type Point = [number, number, number];

/** A white pod held between two bright conductors. */
function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  const open = { from: 0.45, to: 1.05 };
  part.add(
    'gloss',
    cowl(
      [
        [-1.5, 0.66, 0.16, 1.1],
        [-1.2, 0.84, 0.08, 1.24],
        [-0.2, 0.84, 0.08, 1.18],
        [0.5, 0.84, 0.08, 1.24],
        [1.2, 0.84, 0.08, 1.34],
        [1.5, 0.7, 0.16, 1.22],
      ],
      detail,
      3,
      open,
    ),
    { colour: (_, y, z) => (y < 0.26 ? DARK : Math.abs(Math.abs(z) - 1.22) < 0.05 ? GREY : WHITE) },
  );
  for (const z of [-1.44, 0.14, 1.44]) {
    part.add('gloss', rounded([1.36, 0.56, 0.07], 0.03, detail), {
      at: [0, 0.5, z],
      colour: WHITE,
    });
  }
  for (const side of [-1, 1]) {
    const line: Point[] = [
      [side * 0.78, 0.42, -1.42],
      [side * 0.875, 0.42, -1],
      [side * 0.875, 0.56, -0.5],
      [side * 0.875, 0.56, 0.6],
      [side * 0.875, 0.42, 1.0],
      [side * 0.8, 0.42, 1.42],
    ];
    part.add('glow', tube(line, 0.034, detail), { colour: CYAN });
    if (detail === 2) continue;
    // Coils wound round the conductor, front and back.
    for (const z of [-0.98, 0.98]) {
      for (let ring = 0; ring < 5; ring++) {
        part.add(
          'metal',
          new TorusGeometry(0.085, 0.022, pick(detail, 8, 5, 3), pick(detail, 20, 10, 6)),
          {
            at: [side * 0.88, 0.42, z + (ring - 2) * 0.06],
            colour: '#c98a4a',
          },
        );
      }
    }
    for (let light = 0; light < 4; light++) {
      block(
        part,
        'glow',
        [0.02, 0.05, 0.12],
        [side * 0.862, 0.3, -0.36 + light * 0.24],
        CYAN,
        detail,
      );
    }
  }
  return part;
}

function nose(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    cowl(
      [
        [-2.2, 0.36, 0.24, 0.74],
        [-2.0, 0.56, 0.12, 0.88],
        [-1.7, 0.68, 0.1, 0.98],
        [-1.44, 0.7, 0.14, 0.98],
      ],
      detail,
      3,
    ),
    { colour: (x, y) => (Math.abs(x) < 0.12 && y > 0.7 ? DARK : y < 0.24 ? DARK : WHITE) },
  );
  // Three prongs reach round a ball of bright charge.
  for (let prong = 0; prong < 3; prong++) {
    const angle = (prong / 3) * Math.PI * 2 + Math.PI / 2;
    const at = (out: number, z: number): Point => [
      Math.cos(angle) * out,
      0.5 + Math.sin(angle) * out,
      z,
    ];
    part.add(
      'gloss',
      tube([at(0.3, -2.1), at(0.42, -2.34), at(0.36, -2.6), at(0.2, -2.74)], 0.05, detail),
      {
        colour: GREY,
      },
    );
  }
  part.add('glow', new SphereGeometry(0.21, pick(detail, 24, 14, 8), pick(detail, 16, 10, 6)), {
    at: [0, 0.5, -2.46],
    colour: CYAN,
  });
  for (const radius of [0.27, 0.31]) {
    part.add(
      'metal',
      new TorusGeometry(radius, 0.014, pick(detail, 8, 5, 3), pick(detail, 36, 18, 9)),
      {
        at: [0, 0.5, -2.46],
        turn: [radius * 4, radius * 9, 0],
        colour: '#e9eef2',
      },
    );
  }
  part.add(
    'metal',
    new TorusGeometry(0.34, 0.05, pick(detail, 10, 6, 4), pick(detail, 36, 18, 9)),
    {
      at: [0, 0.5, -2.18],
      colour: '#c98a4a',
    },
  );
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail) }),
  shading: 0.5,
} satisfies ModelSource;
