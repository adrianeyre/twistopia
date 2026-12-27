import { circle, cutout } from '../kit/buildings.ts';
import { roof, trimEnd } from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { bar, barrel, beam, lantern } from '../kit/fairground.ts';
import { fieldFence, cropRow } from '../kit/farm.ts';
import { bush, tufts } from '../kit/landscape.ts';
import { ground } from '../kit/masonry.ts';
import { bat, crescent } from '../kit/moonlight.ts';
import type { BatLook } from '../kit/moonlight.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { bale, boardWall, haystack, lineAt } from '../kit/timber.ts';

/**
 * An old barn with both its doors open. The rails go through it 3.4 m up, so there is nothing
 * within 1.9 m of the middle between the floor and the beams, where forty bats are trying to sleep.
 */
const [WALL, CREAM, BEAM, SHINGLE] = ['#6a8296', '#f5e6c6', '#8a5f3e', '#d07f3c'];
const [HALF, LONG, EAVES] = [4.9, 6, 5.4];
const LINE: readonly Flat[] = [
  [-HALF - 0.45, EAVES - 0.35],
  [-HALF + 0.9, EAVES + 2.7],
  [-1.9, EAVES + 4.3],
  [0, EAVES + 4.95],
  [1.9, EAVES + 4.3],
  [HALF - 0.9, EAVES + 2.7],
  [HALF + 0.45, EAVES - 0.35],
];
const [DOOR, LINTEL] = [2.2, 5.5];
const BAT: BatLook = {
  fur: '#7a4f3a',
  face: '#d9a679',
  ear: '#f0a3a0',
  wing: '#8f4f7c',
  pose: 'asleep',
};

function barn(detail: Detail): Part {
  const simpler = Math.min(2, detail + 1) as Detail;
  const part = new Part();
  ground(part, [5.85, 7.35], ['#a08a54', '#7c8a48'], detail);
  const wall = { colour: WALL, low: () => 0.05 };
  for (const side of [-1, 1]) {
    part.join(boardWall({ ...wall, from: -LONG, to: LONG, high: () => EAVES + 0.1 }, detail), {
      at: [side * HALF, 0, 0],
      turn: [0, Math.PI / 2, 0],
    });
    part.join(
      boardWall(
        {
          ...wall,
          from: -HALF,
          to: HALF,
          low: (x) => (Math.abs(x) < DOOR ? LINTEL : 0.05),
          high: (x) => lineAt(LINE, x) - 0.05,
        },
        detail,
      ),
      { at: [0, 0, side * LONG] },
    );
    trimEnd(part, LINE, side * (LONG + 0.1), CREAM, { width: 0.16 }, detail);
    const face = side * (LONG + 0.09);
    for (const x of [-1, 1]) {
      beam(part, [x * (DOOR + 0.1), 0, face], [x * (DOOR + 0.1), LINTEL, face], 0.22, CREAM, 0.03);
      beam(
        part,
        [x * HALF, 0, face - side * 0.02],
        [x * HALF, EAVES + 0.2, face - side * 0.02],
        0.22,
        CREAM,
        0.03,
      );
      // The doors stand open, flat against the wall.
      const door = new Part();
      door.join(
        boardWall(
          { from: -1.02, to: 1.02, low: () => 0.2, high: () => LINTEL - 0.35, colour: '#7a3f6b' },
          detail,
        ),
      );
      if (detail < 2) {
        for (const y of [0.35, 2.75, LINTEL - 0.5])
          door.box('wood', [2.04, 0.18, 0.06], { at: [0, y, side * 0.08], colour: CREAM });
        for (const [low, high] of [
          [0.4, 2.7],
          [2.8, LINTEL - 0.55],
        ] as const)
          beam(
            door,
            [-0.92 * x, low, side * 0.08],
            [0.92 * x, high, side * 0.08],
            0.12,
            CREAM,
            0.03,
          );
      }
      part.join(door, { at: [x * (DOOR + 1.36), 0, face + side * 0.1] });
    }
    beam(part, [-DOOR - 0.2, LINTEL, face], [DOOR + 0.2, LINTEL, face], 0.24, CREAM, 0.03);
    // The loft window over the doors, with the moon inside it.
    const window = new Part();
    window.add('wood', cutout(circle(0, 0, 1.15), 0.12, detail, pick(detail, 26, 12, 5)), {
      colour: CREAM,
    });
    window.add('glow', cutout(circle(0, 0, 0.96), 0.15, detail, pick(detail, 26, 12, 5)), {
      colour: '#3d4f8f',
    });
    crescent(window, 0.62, 0.08, '#ffe9a8', detail);
    part.join(window, {
      at: [0, EAVES + 2.35, side * (LONG + 0.04)],
      turn: [0, side > 0 ? 0 : Math.PI, 0],
    });
    part.join(bat({ ...BAT, pose: 'flying' }, detail), {
      at: [side * 0.2, EAVES + 2.2, side * (LONG + 0.6)],
      turn: [0.1, side > 0 ? Math.PI : 0, 0],
      size: 1.15,
    });
    lantern(part, [-DOOR - 0.15, LINTEL + 0.25, side * (LONG + 0.35)], 0.42, detail);
    lantern(part, [DOOR + 0.15, LINTEL + 0.25, side * (LONG + 0.35)], 0.42, detail);
  }
  roof(
    part,
    {
      line: LINE,
      material: 'wood',
      colour: SHINGLE,
      tile: 0.6,
      rows: 1.5,
      vary: 0.2,
      from: LONG + 0.45,
      to: -LONG - 0.45,
    },
    detail,
  );
  // Frames inside, with the family asleep along them.
  const frames = [-3.9, -1.3, 1.3, 3.9];
  frames.forEach((z, frame) => {
    beam(part, [-HALF, 5.95, z], [HALF, 5.95, z], 0.26, BEAM);
    for (const side of [-1, 1]) {
      beam(part, [side * (HALF - 0.2), 0, z], [side * (HALF - 0.2), 5.9, z], 0.26, BEAM);
      if (detail < 2)
        beam(part, [side * (HALF - 0.2), 4.4, z], [side * (HALF - 1.5), 5.85, z], 0.18, BEAM);
    }
    const places =
      detail === 2 ? (frame % 3 ? [] : [-3.2, 3.2]) : [-3.9, -3.1, -2.35, 2.35, 3.1, 3.9];
    places.forEach((x, index) => {
      const awake = (index + frame) % 8 === 1;
      part.join(
        bat(
          { ...BAT, wing: (index + frame) % 3 ? BAT.wing : '#a0618c' },
          detail === 0 && awake ? 0 : simpler,
        ),
        {
          at: [x, 5.82, z],
          turn: [0, 0.5 * Math.sin(index * 3 + frame), 0],
          size: 0.8 + 0.12 * Math.sin(index * 2 + frame),
        },
      );
    });
    if (detail === 2) return;
    // Above the rails there is more room for them to fly about.
    part.join(bat({ ...BAT, pose: 'flying', wing: '#a0618c' }, simpler), {
      at: [Math.sin(frame * 2) * 1.6, 7.3 + (frame % 2) * 0.7, z + 0.9],
      turn: [0.1, frame * 1.4, 0.15],
      size: 0.95,
    });
  });
  haystack(part, [-3.5, 0.1, -2.6], [1.15, 2, 2.2], detail);
  haystack(part, [3.5, 0.1, 2.4], [1.15, 1.7, 2.4], detail);
  const stack: readonly (readonly [Point, number])[] = [
    [[3.5, 0.12, -3.4], 0],
    [[3.5, 0.12, -2.8], 0.1],
    [[3.45, 0.62, -3.1], 0.05],
    [[-3.5, 0.12, 2.6], 0],
    [[-3.45, 0.12, 3.2], -0.1],
    [[-3.5, 0.12, 3.8], 0],
    [[-3.5, 0.62, 2.9], 0.12],
    [[-3.5, 0.62, 3.5], -0.06],
    [[-3.5, 1.12, 3.2], 0.05],
    [[5.05, 0.12, 6.75], 0.4],
    [[-5, 0.12, -6.7], -0.3],
  ];
  for (const [at, turn] of stack) bale(part, at, turn, detail);
  // A weather vane in the shape of you know what.
  const peak = EAVES + 5;
  bar(part, 'metal', [0, peak - 0.1, 0], [0, peak + 1, 0], 0.04, '#4a3a4f', detail);
  bar(part, 'metal', [-0.5, peak + 0.5, 0], [0.5, peak + 0.5, 0], 0.025, '#4a3a4f', detail);
  part.join(bat({ ...BAT, pose: 'flying' }, detail), {
    at: [0, peak + 1, -0.2],
    size: 0.75,
    turn: [0, 0.8, 0],
  });
  if (detail === 2) return part;
  barrel(part, [5.35, 0.1, 3], 0.8, detail);
  barrel(part, [5.35, 0.1, 2.1], 0.7, detail);
  part.join(cropRow('pumpkin', 5, detail), { at: [-5.45, 0.1, 1.5], size: 0.85 });
  fieldFence(
    part,
    [
      [5.6, 0.1, -6.6],
      [5.6, 0.1, 0],
    ],
    detail,
  );
  for (const [x, z, size] of [
    [-5.4, -3.8, 0.9],
    [-5.3, 6.6, 0.8],
    [5.3, 5, 0.7],
  ] as const)
    bush(part, [x, 0.1, z], size, detail);
  tufts(
    part,
    Array.from(
      { length: 24 },
      (_, index) => [index % 2 ? 5.5 : -5.5, 0.12, -7 + index * 0.6] as const,
    ),
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: barn(detail) }),
  shading: 0.45,
} satisfies ModelSource;
