import { block } from '../kit/coaster.ts';
import { rounded } from '../kit/fairground.ts';
import { birdHead, hangingChairs, tailFan, talon, wings } from '../kit/hanging.ts';
import type { HangingLook } from '../kit/hanging.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/** A great black bird of prey, with a pair of short wings over every row of riders. */
const [NIGHT, INDIGO, SLATE, SILVER, GOLD] = [
  '#1b1d29',
  '#2c3352',
  '#4a5578',
  '#c9d3e8',
  '#d8a43a',
];
const LOOK: HangingLook = {
  style: 'inverted',
  frame: '#3a3f52',
  wheel: '#20222b',
  seat: '#22263a',
  padding: '#6a4fa0',
  bar: '#8f98b4',
};
const PLUMES: [string, string, string] = [NIGHT, INDIGO, SLATE];

function car(detail: Detail): Part {
  const part = new Part();
  hangingChairs(part, LOOK, detail);
  wings(
    part,
    {
      root: [0.14, -0.33, -0.3],
      tip: [1.3, -0.24, 0.02],
      arch: 0.1,
      chord: [0.72, 0.62],
      colours: PLUMES,
      ends: SILVER,
      material: 'matte',
      count: 9,
    },
    detail,
  );
  part.add('gloss', rounded([0.34, 0.14, 1.5], 0.06, detail), { at: [0, -0.34, 0], colour: NIGHT });
  // A small light on the back of each seat, like a star.
  for (const side of [-1, 1])
    block(part, 'glow', [0.05, 0.05, 0.02], [side * 0.42, -0.72, 0.5], '#a9c4ff', detail);
  return part;
}

function nose(detail: Detail): Part {
  const part = new Part();
  part.join(
    birdHead(
      {
        crown: NIGHT,
        face: INDIGO,
        throat: SLATE,
        beak: GOLD,
        beakTip: '#2a2320',
        eye: '#ffc24a',
        bill: 'hook',
        crest: true,
      },
      detail,
    ),
    { at: [0, -0.46, -1.35], size: 1.15 },
  );
  for (const side of [-1, 1]) {
    part.join(talon(GOLD, '#23202a', detail), {
      at: [side * 0.13, -0.55, -0.72],
      turn: [0.5, 0, side * 0.12],
      size: 1.25,
    });
    part.add('gloss', rounded([0.17, 0.4, 0.24], 0.08, detail), {
      at: [side * 0.12, -0.45, -0.66],
      turn: [0.4, 0, 0],
      colour: INDIGO,
    });
  }
  // The widest wings of all, spread out at the front.
  wings(
    part,
    {
      root: [0.16, -0.36, -0.95],
      tip: [1.45, -0.18, -0.55],
      arch: 0.16,
      chord: [0.75, 0.95],
      colours: PLUMES,
      ends: SILVER,
      material: 'matte',
      count: pick(detail, 11, 11, 9),
    },
    detail,
  );
  return part;
}

function tail(detail: Detail): Part {
  const part = new Part();
  part.add('gloss', rounded([0.26, 0.14, 0.7], 0.06, detail), {
    at: [0, -0.32, 0.95],
    colour: NIGHT,
  });
  tailFan(
    part,
    [0, -0.3, 1.1],
    { long: 1.25, wide: 1.5, count: 9, colours: [NIGHT, INDIGO] },
    detail,
  );
  tailFan(part, [0, -0.27, 1.05], { long: 0.7, wide: 1.4, count: 7, colours: [SLATE] }, detail);
  return part;
}

export default {
  build: (detail) => ({ car: car(detail), nose: nose(detail), tail: tail(detail) }),
  shading: 0.5,
} satisfies ModelSource;
