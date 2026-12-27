import { CylinderGeometry, TorusGeometry } from 'three';
import { faceted } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { flowers, globe, hoop, snail, wire } from '../kit/coasters.ts';
import { bar, lathe, sheet, tube } from '../kit/fairground.ts';
import { rock, tufts } from '../kit/landscape.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';

/**
 * A flowerpot that somebody has knocked over. Its bottom has broken out, so the track runs straight
 * through it along -Z, with the rails 1.2 m up.
 */
const [CLAY, DARK, SOIL, CREAM] = ['#c98a5e', '#a96b43', '#5f4630', '#fbe9cf'];
const AXIS = 3.35;
/** The broken end is at -Z, and the rim is at +Z. */
const [BACK, FRONT] = [-4.2, 4.3];
const inner = (z: number): number => 3.02 + ((z - BACK) / (FRONT - BACK)) * 0.62;

function build(detail: Detail): Part {
  const part = new Part();
  part.box('matte', [9.6, 0.1, 10.6], { at: [0, 0.01, 0], colour: '#9cc476' }, 2);
  const sides = pick(detail, 64, 32, 14);
  const long = FRONT - BACK;
  // The wall of the pot, and then its thick rim.
  part.add(
    'matte',
    lathe(
      [
        [inner(BACK), 0],
        [inner(BACK) + 0.36, 0],
        [inner(FRONT) + 0.2, long - 1.75],
        [inner(FRONT) + 0.62, long - 1.7],
        [inner(FRONT) + 0.7, long - 0.12],
        [inner(FRONT) + 0.58, long],
        [inner(FRONT) + 0.1, long],
        [inner(FRONT), long - 0.1],
        [inner(BACK), 0],
      ],
      sides,
    ),
    { at: [0, AXIS, BACK], turn: [Math.PI / 2, 0, 0], colour: CLAY },
  );
  // Painted bands, and a wavy line between them.
  for (const [z, colour] of [
    [-2.9, CREAM],
    [0.6, CREAM],
  ] as const) {
    part.add('matte', new TorusGeometry(inner(z) + 0.31, 0.09, pick(detail, 6, 5, 3), sides), {
      at: [0, AXIS, z],
      colour,
    });
  }
  const waves = pick(detail, 120, 60, 24);
  part.add(
    'matte',
    wire(
      Array.from({ length: waves + 1 }, (_, index): Point => {
        const angle = (index / waves) * Math.PI * 2;
        const z = -1.15 + Math.sin(angle * 12) * 0.62;
        const radius = inner(z) + 0.3;
        return [Math.cos(angle) * radius, AXIS + Math.sin(angle) * radius, z];
      }),
      0.11,
      detail,
    ),
    { colour: '#8a6fb0' },
  );
  // The bottom broke away along a jagged line. Pieces of it lie where they fell.
  const breaks = pick(detail, 46, 46, 14);
  const jagged = (step: number): number => {
    const at = step % breaks;
    return 0.06 + Math.abs(Math.sin(at * 2.17) * 0.42 + Math.sin(at * 0.9 + 1) * 0.24);
  };
  const edge = (radius: number, step: number, z: number): Point => {
    const angle = (step / breaks) * Math.PI * 2;
    return [Math.cos(angle) * radius, AXIS + Math.sin(angle) * radius, z];
  };
  const [near, far] = [inner(BACK), inner(BACK) + 0.36];
  for (const [flip, at] of [
    [false, (u: number, step: number) => edge(far, step, BACK - u * jagged(step))],
    [true, (u: number, step: number) => edge(near, step, BACK - u * jagged(step))],
    [false, (u: number, step: number) => edge(far + (near - far) * u, step, BACK - jagged(step))],
  ] as const) {
    part.add('matte', faceted(sheet(1, breaks, (u, v) => at(u, Math.round(v * breaks)), flip)), {
      colour: CLAY,
    });
  }
  for (const [x, z, turn] of [
    [2.9, -4.75, 0.5],
    [-3.1, -4.7, 2.1],
    [-3.9, -3.9, 1.2],
  ] as const) {
    part.add('matte', new CylinderGeometry(0.62, 0.72, 0.24, 3), {
      at: [x, 0.16, z],
      turn: [0.12, turn, 0.08],
      colour: turn > 1.5 ? DARK : CLAY,
    });
  }
  // Soil has spilled out on both sides of the track.
  const [round, down] = [pick(detail, 18, 11, 6), pick(detail, 11, 7, 4)];
  for (const [x, z, wide, tall] of [
    [-2.6, 4.2, 1.35, 0.62],
    [2.7, 4.3, 1.25, 0.7],
    [-3.9, 3.0, 0.9, 0.5],
    [3.9, 3.3, 0.8, 0.42],
    [2.35, -4.4, 0.8, 0.3],
    [-2.3, -4.3, 0.7, 0.28],
  ] as const) {
    part.add('matte', clump([wide, tall, wide * 0.8], round, down, 0.14), {
      at: [x, 0.05, z],
      colour: SOIL,
      vary: 0.12,
    });
  }
  part.box('matte', [3.4, 0.16, long - 0.4], { at: [0, 0.42, 0], colour: SOIL, vary: 0.1 }, 0.5);
  // Little lights hang round the inside.
  for (const z of [-2.9, -0.9, 1.1, 3.1]) {
    const radius = inner(z) - 0.06;
    const arc = Array.from({ length: 15 }, (_, index): Point => {
      const angle = 0.15 + (index / 14) * (Math.PI - 0.3);
      return [Math.cos(angle) * radius, AXIS + Math.sin(angle) * radius, z];
    });
    part.add('leaf', wire(arc, 0.035, detail), { colour: '#5f9a45' });
    if (detail === 2) continue;
    for (const [index, at] of arc.entries()) {
      part.add('bulb', globe(1, 10), {
        at,
        size: 0.085,
        colour: index % 2 ? '#fff0c4' : '#e6c8ff',
      });
    }
  }
  snail(
    part,
    { at: [0.2, AXIS + inner(-0.4) + 0.28, -0.6], turn: [0, 0.25, 0], size: 2.0 },
    detail,
    '#e58aa8',
  );
  // A watering can, taller than anybody who could use it.
  const can = new Part();
  can.add(
    'metal',
    lathe(
      [
        [0, 0],
        [0.62, 0],
        [0.66, 0.1],
        [0.58, 1.3],
        [0.5, 1.36],
        [0.46, 1.3],
        [0.46, 1.1],
        [0, 1.1],
      ],
      pick(detail, 30, 15, 8),
    ),
    { colour: '#7fb0d8' },
  );
  can.add(
    'metal',
    tube(
      [
        [0, 0.3, -0.55],
        [0, 0.75, -0.95],
        [0, 1.4, -1.35],
      ],
      0.12,
      detail,
    ),
    { colour: '#7fb0d8' },
  );
  can.add('metal', new CylinderGeometry(0.32, 0.12, 0.3, pick(detail, 20, 10, 6)), {
    at: [0, 1.5, -1.42],
    turn: [-0.55, 0, 0],
    colour: '#a8cce6',
  });
  can.add(
    'metal',
    tube(
      [
        [0, 0.3, 0.62],
        [0, 0.6, 1.0],
        [0, 1.1, 0.95],
        [0, 1.3, 0.52],
      ],
      0.065,
      detail,
    ),
    {
      colour: '#a8cce6',
    },
  );
  part.join(can, { at: [-4.05, 0.05, 0.4], turn: [0, 0.12, 0], size: 1.05 });
  if (detail === 2) return part;
  // A trowel stands where it was left, in the soil.
  bar(part, 'metal', [2.95, 0.55, 4.35], [3.1, 1.35, 4.5], 0.045, '#c5ced2', detail);
  bar(part, 'gloss', [3.1, 1.3, 4.5], [3.24, 2.05, 4.64], 0.1, '#e2463f', detail);
  part.add('metal', globe(detail, 16), {
    at: [2.9, 0.55, 4.3],
    turn: [0.18, 0, -0.18],
    size: [0.24, 0.5, 0.06],
    colour: '#c5ced2',
  });
  part.add('gloss', hoop(0.09, 0.03, detail, 14), { at: [3.26, 2.12, 4.66], colour: '#e2463f' });
  flowers(
    part,
    [
      [[-2.9, 0.55, 4.3], 1.5, '#ffffff'],
      [[-2.45, 0.6, 4.45], 1.05, '#ff8fb4'],
      [[-3.2, 0.4, 3.9], 1.0, '#ffd34d'],
      [[-4.0, 0.4, 3.1], 1.3, '#b58cf0'],
      [[3.6, 0.45, 3.6], 1.35, '#ffffff'],
      [[4.1, 0.3, 3.1], 0.95, '#ff8fb4'],
      [[4.2, 0.05, -2.2], 1.2, '#ffffff'],
      [[4.35, 0.05, -2.9], 0.85, '#ffd34d'],
      [[4.0, 0.05, -3.3], 1.4, '#b58cf0'],
      [[-4.2, 0.05, -2.4], 1.1, '#ffffff'],
      [[-4.3, 0.05, -3.0], 0.8, '#ff8fb4'],
    ],
    detail,
    0.34,
  );
  tufts(
    part,
    [
      [4.4, 0.06, 1.4],
      [4.3, 0.06, 0.2],
      [-4.4, 0.06, -1.4],
      [4.4, 0.06, -4.6],
      [-4.4, 0.06, 4.6],
      [4.5, 0.06, 4.8],
      [-4.5, 0.06, -4.8],
    ],
    detail,
  );
  rock(part, [4.3, 0.1, -1.0], 0.3, detail, ['#a59db5', '#c4bcd2']);
  rock(part, [-4.3, 0.1, 2.0], 0.26, detail, ['#a59db5', '#c4bcd2']);
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.55,
} satisfies ModelSource;
