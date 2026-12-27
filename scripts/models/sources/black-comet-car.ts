import { ConeGeometry, IcosahedronGeometry, SphereGeometry } from 'three';
import { cowl, faceted, runningGear } from '../kit/coaster.ts';
import type { CarLook, Point } from '../kit/coaster.ts';
import { cutout, polygon } from '../kit/buildings.ts';
import { bar, rounded, tube } from '../kit/fairground.ts';
import { pointing, rough } from '../kit/indoor.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [NIGHT, VIOLET, SILVER, FIRE, ICE] = ['#1b2150', '#5a3fa8', '#b9c4de', '#ff9a3c', '#9fd8ff'];
const LOOK: CarLook = {
  style: 'indoor',
  frame: '#11152e',
  wheel: VIOLET,
  seat: '#151a38',
  padding: '#37407c',
  bar: FIRE,
  holds: 'lap',
  floor: 0.64,
};

/** Seen from the side, with the back of the car to the right. */
const FIN = polygon([
  [0, 0],
  [0.44, 0.48],
  [0.66, 0.5],
  [0.5, 0],
]);

/** Night fades to violet along the back of each car, with a silver keel. */
const paint = (y: number, z: number): string =>
  y < 0.22 ? SILVER : z + y * 0.7 > 1.15 ? VIOLET : NIGHT;

function car(detail: Detail): Part {
  const part = new Part();
  runningGear(part, LOOK, detail);
  part.add(
    'gloss',
    cowl(
      [
        [-1.28, 0.62, 0.12, 0.92],
        [-0.9, 0.8, 0.06, 1.0],
        [-0.1, 0.84, 0.06, 0.9],
        [0.6, 0.84, 0.06, 1.0],
        [1.05, 0.78, 0.1, 1.16],
        [1.28, 0.64, 0.16, 1.1],
      ],
      detail,
      2.4,
      { from: 0.46, to: 1.04 },
    ),
    { colour: (_, y, z) => paint(y, z) },
  );
  for (const z of [-1.22, 1.22]) {
    part.add('gloss', rounded([1.24, 0.56, 0.07], 0.03, detail), {
      at: [0, 0.48, z],
      colour: NIGHT,
    });
  }
  for (const side of [-1, 1]) {
    // Streaks of fire that sweep back along each side.
    const streak = (y: number, from: number, to: number): Point[] => [
      [side * 0.78, y, from],
      [side * 0.872, y + 0.04, (from * 2 + to) / 3],
      [side * 0.872, y + 0.12, (from + to * 2) / 3],
      [side * 0.8, y + 0.24, to],
    ];
    part.add('glow', tube(streak(0.34, -1.05, 1.1), 0.032, detail), { colour: FIRE });
    if (detail < 2) {
      part.add('glow', tube(streak(0.5, -0.5, 1.08), 0.02, detail), { colour: '#ffd27a' });
      part.add('glow', tube(streak(0.2, -0.8, 0.9), 0.016, detail), { colour: ICE });
      for (let star = 0; star < 9; star++) {
        const [y, z] = [0.32 + rough(star, 2) * 0.34, -1 + rough(star, 5) * 1.7];
        part.add('glow', new SphereGeometry(0.012 + rough(star, 7) * 0.012, 6, 4), {
          at: [side * 0.865, y, z],
          colour: '#eef5ff',
        });
      }
    }
    // A swept fin at the back of every car, with a bright edge.
    const fin = new Part();
    fin.add('gloss', cutout(FIN, 0.045, detail), {
      at: [0.022, 0, 0],
      turn: [0, -Math.PI / 2, 0],
      colour: VIOLET,
    });
    if (detail < 2) bar(fin, 'glow', [0, 0.02, -0.02], [0, 0.46, 0.44], 0.018, FIRE, detail);
    part.join(fin, { at: [side * 0.76, 0.98, 0.72], turn: [0, 0, side * -0.3] });
  }
  return part;
}

/** The comet itself: a lump of dark rock with fire in its cracks, and splinters flying off it. */
function nose(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    cowl(
      [
        [-1.9, 0.5, 0.16, 0.82],
        [-1.6, 0.62, 0.1, 0.92],
        [-1.24, 0.66, 0.12, 0.94],
      ],
      detail,
      2.4,
    ),
    { colour: (_, y, z) => paint(y, z) },
  );
  part.add('glow', new SphereGeometry(0.43, pick(detail, 24, 14, 8), pick(detail, 16, 10, 6)), {
    at: [0, 0.5, -2.12],
    size: [1.06, 0.86, 0.9],
    colour: FIRE,
  });
  const lumps = pick(detail, 26, 16, 7);
  for (let index = 0; index < lumps; index++) {
    // Pieces of crust, spread evenly over the ball, with the fire showing between them.
    const height = 1 - ((index + 0.5) / lumps) * 2;
    const angle = index * 2.39996;
    const round = Math.sqrt(1 - height * height);
    const [x, y, z] = [Math.cos(angle) * round, height, Math.sin(angle) * round];
    if (z > 0.55) continue;
    const size = pick(detail, 0.15, 0.18, 0.26) * (0.8 + rough(index, 1) * 0.4);
    part.add('matte', faceted(new IcosahedronGeometry(1, 0)), {
      at: [x * 0.43, 0.5 + y * 0.35, -2.12 + z * 0.39],
      turn: [angle, height * 2, 0],
      size: [size, size * 0.8, size],
      colour: index % 3 ? '#2a2540' : '#3b3358',
    });
  }
  for (const side of [-1, 1]) {
    for (let index = 0; index < pick(detail, 4, 3, 1); index++) {
      // Flames that the wind blows back round the nose.
      const [y, out] = [0.24 + index * 0.17, 0.52 - Math.abs(index - 1.4) * 0.05];
      const flame = new ConeGeometry(0.07, 1.05 - index * 0.12, pick(detail, 9, 6, 4)).translate(
        0,
        0.4,
        0,
      );
      part.add('glow', flame, {
        at: [side * out, y, -2.0],
        turn: pointing(side * 0.26, 0.05, 0.96),
        colour: index % 2 ? '#ffd27a' : FIRE,
      });
    }
  }
  return part;
}

/** Three engines and a tail of light. */
function tail(detail: Detail): Part {
  const part = new Part();
  part.add(
    'gloss',
    cowl(
      [
        [1.24, 0.64, 0.14, 1.0],
        [1.6, 0.56, 0.18, 0.94],
        [1.9, 0.34, 0.3, 0.76],
      ],
      detail,
      2.4,
    ),
    { colour: VIOLET },
  );
  for (const [x, y, size] of [
    [-0.3, 0.46, 0.17],
    [0.3, 0.46, 0.17],
    [0, 0.68, 0.2],
  ] as const) {
    part.add('metal', new ConeGeometry(size * 1.35, 0.4, pick(detail, 16, 10, 6), 1, true), {
      at: [x, y, 1.9],
      turn: [-Math.PI / 2, 0, 0],
      colour: SILVER,
    });
    part.add('glow', new ConeGeometry(size * 0.95, 0.9, pick(detail, 14, 8, 5)), {
      at: [x, y, 2.4],
      turn: [Math.PI / 2, 0, 0],
      colour: size > 0.18 ? '#ffd27a' : FIRE,
    });
  }
  const fin = new Part();
  fin.add('gloss', cutout(FIN, 0.05, detail), {
    at: [0.025, 0, 0],
    turn: [0, -Math.PI / 2, 0],
    colour: NIGHT,
  });
  if (detail < 2) bar(fin, 'glow', [0, 0.02, -0.02], [0, 0.46, 0.44], 0.02, ICE, detail);
  part.join(fin, { at: [0, 0.94, 1.36], size: 1.25 });
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.55,
} satisfies ModelSource;
