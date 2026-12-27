import { fins, hangingChairs } from '../kit/hanging.ts';
import type { HangingLook } from '../kit/hanging.ts';
import { Part } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { scaly, serpentHead } from '../kit/serpents.ts';
import type { SerpentLook } from '../kit/serpents.ts';

/** A swamp serpent with three of its heads at the front, and riders slung along its body. */
const LOOK: HangingLook = {
  style: 'inverted',
  frame: '#3f5a34',
  wheel: '#2a2333',
  seat: '#3d2f55',
  padding: '#9ccf4a',
  bar: '#c7b548',
};
const HIDE = { back: '#1f6b46', side: '#3f9a50', belly: '#e3d98a' };
const HEAD: SerpentLook = {
  ...HIDE,
  eye: '#ffd23a',
  horns: 'spikes',
  horn: '#6a4c93',
  frill: '#8a5cc0',
};

function car(detail: Detail): Part {
  const part = new Part();
  hangingChairs(part, LOOK, detail);
  scaly(
    part,
    {
      path: [
        [0, -0.39, -1.06],
        [0, -0.37, 0],
        [0, -0.39, 1.06],
      ],
      radius: () => 0.17,
      hide: HIDE,
    },
    detail,
  );
  // Webbed fins over the heads of the riders.
  fins(
    part,
    'cloth',
    [
      [0, -0.42],
      [0.62, -0.3],
      [1.12, 0.12],
      [0.74, 0.08],
      [0.98, 0.52],
      [0.55, 0.34],
      [0.62, 0.78],
      [0.26, 0.48],
      [0, 0.52],
    ],
    { at: [0.13, -0.31, 0], lean: 0.12, thick: 0.014 },
    (x) => (Math.abs(x) > 0.75 ? '#b48ae0' : '#7a4fb0'),
    detail,
  );
  return part;
}

function nose(detail: Detail): Part {
  const part = new Part();
  part.join(serpentHead(HEAD, detail), { at: [0, -0.48, -1.82], size: 1.05, turn: [0.06, 0, 0] });
  scaly(
    part,
    {
      path: [
        [0, -0.39, -0.9],
        [0, -0.4, -1.2],
        [0, -0.48, -1.55],
      ],
      radius: () => 0.2,
      hide: HIDE,
    },
    detail,
  );
  for (const side of [-1, 1]) {
    part.join(serpentHead({ ...HEAD, roar: 0.55 }, detail), {
      at: [side * 0.8, -0.4, -1.98],
      size: 0.66,
      turn: [0.05, side * -0.28, 0],
    });
    scaly(
      part,
      {
        path: [
          [side * 0.05, -0.38, -0.95],
          [side * 0.38, -0.26, -1.2],
          [side * 0.68, -0.32, -1.52],
          [side * 0.76, -0.4, -1.82],
        ],
        radius: () => 0.125,
        hide: HIDE,
      },
      detail,
    );
  }
  return part;
}

function tail(detail: Detail): Part {
  const part = new Part();
  scaly(
    part,
    {
      path: [
        [0, -0.38, 0.95],
        [0, -0.42, 1.4],
        [0.12, -0.5, 1.85],
        [-0.08, -0.42, 2.35],
        [0.05, -0.2, 2.8],
      ],
      radius: (along) => 0.17 * (1 - along * 0.88),
      hide: HIDE,
      spines: { high: (along) => (along > 0.25 ? 0.16 * (1.2 - along) : 0), colour: '#8a5cc0' },
    },
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.4,
} satisfies ModelSource;
