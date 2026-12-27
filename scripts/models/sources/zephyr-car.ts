import { flyingBeds, tailFan, wings } from '../kit/hanging.ts';
import type { HangingLook } from '../kit/hanging.ts';
import { Part } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { cloud, gust, windFace } from '../kit/weather.ts';

/** The west wind himself, puffing along at the front of a string of small clouds with wings. */
const LOOK: HangingLook = {
  style: 'flying',
  frame: '#9ec9ef',
  wheel: '#5f86ad',
  seat: '#dcebfa',
  padding: '#f7d98a',
  bar: '#ffffff',
};
const FEATHERS: [string, string, string] = ['#f4faff', '#dcebfa', '#ffffff'];

function car(detail: Detail): Part {
  const part = new Part();
  flyingBeds(part, LOOK, detail);
  cloud(part, [0, -0.68, 0.1], [0.62, 0.36, 2.1], detail, 0);
  wings(
    part,
    {
      root: [0.2, -0.42, -0.42],
      tip: [1.32, -0.24, -0.02],
      arch: 0.16,
      chord: [0.55, 0.62],
      colours: FEATHERS,
      ends: '#9ec9ef',
      material: 'matte',
      count: 8,
      fan: 0.75,
    },
    detail,
  );
  for (const side of [-1, 1])
    part.join(gust(0.5, 0.13, 0.024, '#f0c25a', detail, 'gold'), {
      at: [side * 0.76, -0.68, -0.52],
      turn: [0, -Math.PI / 2, 0],
    });
  return part;
}

function nose(detail: Detail): Part {
  const part = new Part();
  part.join(windFace(detail), { at: [0, -0.42, -2.25], size: 0.54 });
  cloud(part, [0, -0.58, -1.55], [0.5, 0.32, 1.1], detail, 1.3);
  wings(
    part,
    {
      root: [0.28, -0.42, -1.3],
      tip: [1.42, -0.12, -0.75],
      arch: 0.26,
      chord: [0.6, 0.8],
      colours: FEATHERS,
      ends: '#9ec9ef',
      material: 'matte',
      count: 10,
      fan: 0.8,
    },
    detail,
  );
  // His breath curls away in front of the train.
  for (const [x, y, turn] of [
    [0.06, -0.52, 0.16],
    [-0.06, -0.56, -0.2],
  ] as const)
    part.join(gust(0.4, 0.11, 0.022, '#ffffff', detail), {
      at: [x, y, -2.58],
      turn: [0, Math.PI / 2 + turn, 0],
    });
  return part;
}

function tail(detail: Detail): Part {
  const part = new Part();
  cloud(part, [0, -0.62, 1.4], [0.5, 0.34, 0.8], detail, 2.2);
  tailFan(
    part,
    [0, -0.42, 1.5],
    { long: 0.85, wide: 1.1, count: 7, colours: ['#ffffff', '#dcebfa'] },
    detail,
  );
  for (const [x, long] of [
    [0.16, 0.9],
    [-0.16, 0.7],
  ] as const)
    part.join(gust(long, 0.18, 0.028, '#f0c25a', detail, 'gold'), {
      at: [x, -0.5, 1.6],
      turn: [0, -Math.PI / 2, 0],
    });
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.35,
} satisfies ModelSource;
