import { circle, cutout } from '../kit/buildings.ts';
import {
  LEFT,
  LENGTH,
  MIDDLE,
  POST_X,
  RIGHT,
  TOP,
  bays,
  lamps,
  platform,
  roof,
  trimEnd,
} from '../kit/coaster.ts';
import type { Flat } from '../kit/coaster.ts';
import { bar, beam, bulb } from '../kit/fairground.ts';
import { CORNERS, HANGING_EAVES, hangers, nameBoard, plates } from '../kit/hanging.ts';
import { bat, crescent } from '../kit/moonlight.ts';
import type { BatLook } from '../kit/moonlight.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { bale, boardWall, lineAt, scallops } from '../kit/timber.ts';

/** A cosy barn with a rounded roof, hay on the platform and a round window full of bats. */
const [PLUM, CREAM, BEAM, SHINGLE, HONEY] = ['#7a3f6b', '#f5e6c6', '#a87448', '#d07f3c', '#ffd58a'];
const E = HANGING_EAVES;
const LINE: readonly Flat[] = [
  [LEFT - 0.5, E - 0.05],
  [LEFT + 0.25, E + 1.3],
  [MIDDLE - 1.2, E + 2.15],
  [MIDDLE, E + 2.45],
  [MIDDLE + 1.2, E + 2.15],
  [RIGHT - 0.25, E + 1.3],
  [RIGHT + 0.45, E - 0.05],
];
const BAT: BatLook = {
  fur: '#7a4f3a',
  face: '#d9a679',
  ear: '#f0a3a0',
  wing: '#8f4f7c',
  pose: 'asleep',
};

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#8b7a4e',
      floor: 'boards',
      deck: '#c49a66',
      skirt: '#8f4a38',
      line: '#ffd44a',
      step: '#b5875a',
      desk: PLUM,
    },
    detail,
  );
  for (const z of bays(6))
    for (const x of POST_X) {
      const low = x > 0 ? TOP - 0.1 : 0.05;
      beam(part, [x, low, z], [x, E - 0.05, z], 0.24, BEAM);
      if (detail === 2) continue;
      beam(part, [x, low, z], [x, low + 0.3, z], 0.36, CREAM, 0.03);
      const inwards = x > 0 ? -1 : 0.45;
      beam(part, [x, E - 0.95, z], [x + inwards * 0.8, E - 0.16, z], 0.12, BEAM);
    }
  plates(part, 'wood', BEAM, detail, 0.24);
  hangers(
    part,
    { style: 'inverted', beam: BEAM, hanger: '#8a5a3c', material: 'wood', thick: 0.24 },
    detail,
  );
  roof(
    part,
    { line: LINE, material: 'wood', colour: SHINGLE, tile: 0.45, rows: 2, vary: 0.2 },
    detail,
  );
  for (const [z, out] of [
    [0, 1],
    [-LENGTH, -1],
  ] as const) {
    const wall = boardWall(
      {
        from: LEFT - 0.2,
        to: RIGHT + 0.15,
        low: () => E - 0.02,
        high: (x) => lineAt(LINE, x) - 0.04,
        colour: PLUM,
      },
      detail,
    );
    part.join(wall, { at: [0, 0, z] });
    trimEnd(part, LINE, z + out * 0.09, CREAM, { width: 0.13 }, detail);
    // A round window, with the moon and one small bat in it.
    const window = new Part();
    window.add('wood', cutout(circle(0, 0, 0.92), 0.12, detail, pick(detail, 24, 12, 5)), {
      colour: CREAM,
    });
    window.add('glow', cutout(circle(0, 0, 0.76), 0.14, detail, pick(detail, 24, 12, 5)), {
      colour: '#3d4f8f',
    });
    crescent(window, 0.5, 0.06, '#ffe9a8', detail);
    part.join(window, {
      at: [MIDDLE, E + 1.2, z + out * 0.03],
      turn: [0, out > 0 ? 0 : Math.PI, 0],
    });
    part.join(bat({ ...BAT, pose: 'flying' }, detail), {
      at: [MIDDLE + out * 0.12, E + 1.15, z + out * 0.42],
      turn: [0.15, out > 0 ? Math.PI : 0, 0],
      size: 0.78,
    });
  }
  // Curved boards along the eaves.
  for (const [x, turn] of [
    [RIGHT + 0.42, Math.PI / 2],
    [LEFT - 0.47, -Math.PI / 2],
  ] as const)
    part.add('gloss', scallops(LENGTH + 0.1, 0.24, 0.5, detail), {
      at: [x, E + 0.02, -LENGTH / 2],
      turn: [0, turn, 0],
      colour: CREAM,
    });
  nameBoard(
    part,
    'BAT LOFT',
    {
      at: [RIGHT + 0.66, E + 0.62, -9],
      wide: 4.7,
      high: 1,
      board: '#5a2f50',
      frame: '#f0c25a',
      letters: '#ffe9a8',
      frameMaterial: 'gloss',
    },
    detail,
  );
  // A small tower on the ridge lets the bats in and out.
  const louvre = new Part();
  for (const side of [-1, 1]) {
    louvre.box('wood', [0.08, 0.75, 1.1], { at: [side * 0.5, 0.35, 0], colour: CREAM });
    louvre.box('wood', [1.08, 0.75, 0.08], { at: [0, 0.35, side * 0.51], colour: CREAM });
    louvre.box('wood', [0.86, 0.07, 1.5], {
      at: [side * 0.34, 0.94, 0],
      turn: [0, 0, side * -0.62],
      colour: PLUM,
    });
  }
  louvre.box('glow', [1.02, 0.34, 0.6], { at: [0, 0.42, 0], colour: HONEY });
  part.join(louvre, { at: [MIDDLE, E + 2.36, -9] });
  bar(part, 'metal', [MIDDLE, E + 3.4, -9], [MIDDLE, E + 4.2, -9], 0.03, '#4a3a4f', detail);
  part.join(bat({ ...BAT, pose: 'flying' }, detail), { at: [MIDDLE, E + 4.2, -9.2], size: 0.7 });
  lamps(part, E - 0.45, detail);
  if (detail === 2) return part;
  // Bats asleep along the beams, on the side away from the train.
  for (const [index, z] of bays(6).slice(1, -1).entries())
    for (const x of [2.35, 3.05])
      part.join(bat({ ...BAT, wing: index % 2 ? '#a0618c' : BAT.wing }, 1), {
        at: [x, E - 0.32, z],
        turn: [0, (x > 2.5 ? 0.6 : -0.5) + index, 0],
        size: 0.48,
      });
  for (const [index, z] of CORNERS.entries()) {
    bale(part, [3.82, TOP, z], Math.PI / 2, detail, 0.85);
    if (index % 2 === 0) bale(part, [3.84, TOP + 0.42, z + 0.05], Math.PI / 2 + 0.25, detail, 0.7);
    else bulb(part, [3.8, TOP + 0.52, z], 0.09, detail);
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.5,
} satisfies ModelSource;
