import { CylinderGeometry } from 'three';
import { bar } from '../kit/fairground.ts';
import { birdOfPrey } from '../kit/hanging.ts';
import { tufts } from '../kit/landscape.ts';
import { bareTree, battlements, drum, ground, litWindow, rubble } from '../kit/masonry.ts';
import { crescent, nest } from '../kit/moonlight.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/** A ruined tower with a new moon on its top, and a black bird as big as a house landing there. */
const STONES = ['#666b82', '#747a92', '#5a5f76', '#7f859c'];
const VIOLET = '#b9a4ff';

function tower(detail: Detail): Part {
  const part = new Part();
  ground(part, [6.8, 6.8], ['#4f6b4a', '#5b5f70'], detail);
  const top = 14.4;
  // The wall on one side has crumbled, and shows the violet light inside.
  const broken = (angle: number, height: number) =>
    Math.abs(angle - 5.3) < 0.42 - Math.abs(height - 9) * 0.13;
  drum(
    part,
    {
      at: [0, 0.1, 0],
      radius: [3.35, 2.6],
      height: top,
      course: 0.52,
      colours: STONES,
      missing: broken,
    },
    detail,
  );
  for (const [y, radius, high] of [
    [0.1, 3.75, 0.7],
    [6.4, 3.28, 0.34],
    [top - 0.9, 2.95, 0.4],
    [top - 0.5, 3.25, 0.6],
  ] as const) {
    part.add(
      'matte',
      new CylinderGeometry(radius, radius + (y > 10 ? -0.2 : 0.12), high, pick(detail, 32, 20, 10)),
      {
        at: [0, y + high / 2, 0],
        colour: '#8b91a8',
      },
    );
  }
  battlements(
    part,
    [0, top + 0.1, 0],
    3,
    [0.95, 1, 0.5],
    STONES,
    detail,
    (angle) => Math.abs(angle - 5.2) < 0.7,
  );
  for (const [angle, y, wide, high] of [
    [0.2, 2.2, 0.9, 2.2],
    [1.9, 3.4, 0.8, 1.9],
    [3.5, 2.6, 0.9, 2.2],
    [0.9, 8, 0.75, 1.8],
    [2.7, 9, 0.75, 1.8],
    [4.2, 7.8, 0.75, 1.8],
    [6, 10.2, 0.6, 1.4],
    [1.7, 11.3, 0.6, 1.4],
  ] as const)
    litWindow(
      part,
      [0, y, 0],
      angle,
      3.35 - (0.75 * y) / top,
      [wide, high],
      { frame: '#8b91a8', light: VIOLET },
      detail,
    );
  // A moon that the tower holds up, and the bird that has come to sit in front of it.
  const moon = new Part();
  crescent(moon, 5, 0.5, '#fff1c4', detail);
  part.join(moon, { at: [0, top + 5.6, 1.6], turn: [0, 0, 1.15] });
  for (const side of [-1, 1])
    bar(
      part,
      'metal',
      [side * 1.5, top, 1.6],
      [side * 1.2, top + 1.1, 1.6],
      0.16,
      '#c9d3e8',
      detail,
    );
  const bird = birdOfPrey(
    {
      head: {
        crown: '#23232e',
        face: '#3f3a55',
        throat: '#33324a',
        beak: '#e9a63a',
        beakTip: '#3a2a22',
        eye: '#ffb13d',
        bill: 'hook',
        crest: true,
      },
      plumes: ['#23232e', '#33324a', '#4a4568'],
      ends: '#c9d3e8',
      legs: '#e0a03c',
    },
    detail,
  );
  part.join(bird, { at: [0, top + 4.9, -1.2], turn: [0.32, 0, 0], size: 4 });
  nest(part, [0, top - 0.1, -0.6], 1.75, detail);
  for (const [x, z, high, start] of [
    [-4.9, 3.9, 6, 0.4],
    [4.8, -4.4, 5.2, 2.4],
    [4.6, 4.5, 4, 4],
  ] as const)
    bareTree(part, [x, 0.1, z], high, '#4a4052', detail, start);
  rubble(
    part,
    [
      [3.9, -3.2, 0.9],
      [2.8, -4.4, 0.7],
      [4.9, -2.2, 0.55],
      [3.3, -5.4, 0.45],
      [-3.9, -3.6, 0.6],
      [-4.8, -1.6, 0.4],
      [1.2, 4.9, 0.6],
      [5.3, 1.3, 0.5],
    ],
    STONES,
    detail,
  );
  tufts(
    part,
    Array.from(
      { length: 26 },
      (_, index) =>
        [
          Math.cos(index * 2.4) * (4.5 + (index % 5) * 0.35),
          0.12,
          Math.sin(index * 2.4) * (4.5 + (index % 5) * 0.35),
        ] as const,
    ),
    detail,
    ['#5d7a55', '#6a8a5c', '#4d6a4a'],
  );
  return part;
}

export default {
  build: (detail) => ({ static: tower(detail) }),
  shading: 0.5,
} satisfies ModelSource;
