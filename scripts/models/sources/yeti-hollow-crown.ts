import { yetiHand, yetiHead, burst, iceClump, rough } from '../kit/indoor.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';
import { blend, egg, limb, mirrored, sculpt } from '../kit/sculpt.ts';

/** The yeti has put his head and both hands out through the top of the glacier. */
function crown(detail: Detail): Part {
  const facing = new Part();
  // His shoulders fill the hole.
  const shoulders = blend(
    0.6,
    egg([0, -0.6, -0.4], [3.5, 2.1, 1.9]),
    mirrored(limb([2.6, 0.1, -0.2], [3.7, 0.5, 1.6], 0.95, 0.72)),
  );
  facing.add(
    'matte',
    sculpt(
      shoulders,
      [-5.2, -2.3, -2.8],
      [5.2, 2.2, 3],
      pick(detail, 0.15, 0.26, 0.5),
      () => '#e9f3f9',
    ),
  );
  facing.join(yetiHead(detail), { at: [0, 3.5, 0.5], size: 2.65, turn: [0.12, 0, 0] });
  for (const side of [-1, 1]) {
    facing.join(yetiHand(detail), {
      at: [side * 3.85, 0.95, 1.5],
      turn: [0.3, side * -0.12, 0],
      size: [side * 1.75, 1.75, 1.75],
    });
  }
  burst(
    facing,
    {
      radius: [4.6, 3.3],
      count: 25,
      size: 1.35,
      colours: ['#bfe6f8', '#8fcfee', '#e3f6ff'],
      material: 'gloss',
    },
    detail,
  );
  // Snow pushed up in front and behind.
  for (let index = 0; index < pick(detail, 24, 16, 9); index++) {
    const angle = (index / pick(detail, 24, 16, 9)) * Math.PI * 2;
    facing.add(
      'matte',
      clump(
        [1.05 + rough(index, 1) * 0.4, 0.5 + rough(index, 2) * 0.25, 0.85],
        pick(detail, 14, 9, 6),
        pick(detail, 9, 6, 4),
        0.12,
      ),
      {
        at: [Math.cos(angle) * 5, -0.15, Math.sin(angle) * 3.8],
        turn: [0, -angle, 0],
        colour: index % 3 ? '#f7fcff' : '#e2f1fa',
      },
    );
  }
  for (const [x, z, size] of [
    [-4.9, 1.9, 2.3],
    [4.9, -1.2, 2.7],
    [-3.9, -2.9, 2.9],
    [2.9, -3.3, 2.2],
  ] as const) {
    iceClump(facing, [x, 0.1, z], size, detail, Math.round(size * 9));
  }
  // The platform is to the right of the station, so that is where he looks.
  const part = new Part();
  part.join(facing, { turn: [0, Math.PI / 2, 0] });
  return part;
}

export default {
  build: (detail) => ({ static: crown(detail) }),
  shading: 0.5,
} satisfies ModelSource;
