import { CylinderGeometry } from 'three';
import { cutout, polygon } from '../kit/buildings.ts';
import {
  LEFT,
  LENGTH,
  MIDDLE,
  POST_X,
  RIGHT,
  TOP,
  bays,
  block,
  gable,
  lamps,
  platform,
  roof,
  trimEnd,
} from '../kit/coaster.ts';
import type { Flat } from '../kit/coaster.ts';
import { bar, finial, lathe, rounded } from '../kit/fairground.ts';
import { CORNERS, HANGING_EAVES, hangers, nameOver, plates } from '../kit/hanging.ts';
import { crescent, nest } from '../kit/moonlight.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/** A hall of dark stone with a steep slate roof, and a moon at each end that is always up. */
const [STONE, PALE, SLATE, INDIGO, SILVER, MOON] = [
  '#6d7186',
  '#8c91a6',
  '#343a5c',
  '#2c3352',
  '#c9d3e8',
  '#fff1c4',
];
const E = HANGING_EAVES;
const LINE: readonly Flat[] = [
  [LEFT - 0.55, E - 0.12],
  [LEFT + 0.35, E + 0.5],
  [MIDDLE, E + 2.7],
  [RIGHT - 0.35, E + 0.5],
  [RIGHT + 0.5, E - 0.12],
];

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#5d6072',
      floor: 'slabs',
      deck: '#9599ad',
      skirt: '#4d5168',
      skirtMaterial: 'matte',
      line: '#b9a4ff',
      step: PALE,
      desk: INDIGO,
    },
    detail,
  );
  const sides = pick(detail, 8, 8, 5);
  for (const z of bays(6)) {
    for (const x of POST_X) {
      // Eight-sided pillars with a wide foot and a carved top.
      const low = x > 0 ? TOP - 0.1 : 0.05;
      part.add('matte', new CylinderGeometry(0.17, 0.2, E - low, sides), {
        at: [x, (E + low) / 2, z],
        turn: [0, Math.PI / 8, 0],
        colour: STONE,
        vary: 0.05,
      });
      part.add(
        'matte',
        lathe(
          [
            [0.2, 0],
            [0.34, 0.26],
            [0.34, 0.36],
            [0, 0.36],
          ],
          sides,
        ),
        { at: [x, E - 0.62, z], colour: PALE },
      );
      part.add('matte', new CylinderGeometry(0.25, 0.31, 0.3, sides), {
        at: [x, low + 0.12, z],
        colour: PALE,
      });
    }
  }
  plates(part, 'wood', '#3b3550', detail, 0.24);
  hangers(
    part,
    { style: 'inverted', beam: '#3b3550', hanger: SILVER, material: 'wood', thick: 0.24 },
    detail,
  );
  roof(
    part,
    { line: LINE, material: 'matte', colour: SLATE, tile: 0.42, rows: 2.4, vary: 0.16 },
    detail,
  );
  part.box('metal', [0.16, 0.12, LENGTH + 0.3], {
    at: [MIDDLE, E + 2.75, -LENGTH / 2],
    colour: SILVER,
  });
  for (const [z, facing] of [
    [0, 1],
    [-LENGTH, -1],
  ] as const) {
    gable(part, LINE.slice(1, 4), z, 'wood', INDIGO, detail);
    trimEnd(part, LINE, z + facing * 0.08, SILVER, {}, detail);
    finial(part, [MIDDLE, E + 2.75, z], 0.8, detail);
    // A moon with a black bird flying across it.
    const moon = new Part();
    crescent(moon, 0.78, 0.1, MOON, detail);
    moon.add('gloss', cutout(swoop, 0.05, detail), {
      at: [0.12, -0.12, 0.12],
      size: 0.85,
      colour: '#14151e',
    });
    part.join(moon, {
      at: [MIDDLE, E + 1.42, z + facing * 0.06],
      turn: [0, facing > 0 ? 0 : Math.PI, 0],
    });
  }
  // The name, on a board that stands along the edge of the roof.
  const wide = 6.4;
  part.add('gloss', rounded([0.12, 0.92, wide], 0.05, detail), {
    at: [RIGHT + 0.42, E + 0.48, -9],
    colour: INDIGO,
  });
  for (const y of [0.02, 0.94])
    part.add('metal', rounded([0.16, 0.06, wide + 0.1], 0.02, detail), {
      at: [RIGHT + 0.42, E + y, -9],
      colour: SILVER,
    });
  nameOver(
    part,
    'NIGHT TALON',
    [RIGHT + 0.48, E + 0.24, -9],
    { high: 0.5, colour: MOON, material: 'glow' },
    detail,
  );
  nest(part, [MIDDLE, E + 2.62, -9], 0.8, detail);
  lamps(part, E - 0.5, detail);
  if (detail === 2) return part;
  for (const z of CORNERS) {
    // A perch with a lantern hung from each end.
    bar(part, 'wood', [3.95, TOP, z], [3.95, TOP + 1.55, z], 0.05, '#3b3550', detail);
    bar(
      part,
      'wood',
      [3.95, TOP + 1.5, z - 0.4],
      [3.95, TOP + 1.5, z + 0.4],
      0.04,
      '#3b3550',
      detail,
    );
    for (const side of [-0.34, 0.34]) {
      bar(
        part,
        'metal',
        [3.95, TOP + 1.48, z + side],
        [3.95, TOP + 1.3, z + side],
        0.012,
        SILVER,
        detail,
      );
      block(part, 'glow', [0.14, 0.2, 0.14], [3.95, TOP + 1.2, z + side], '#b9a4ff', detail);
      block(part, 'metal', [0.18, 0.04, 0.18], [3.95, TOP + 1.32, z + side], SILVER, detail);
    }
  }
  return part;
}

/** The outline of a bird with its wings up, seen from below. */
const swoop = polygon([
  [-0.62, 0.34],
  [-0.36, 0.26],
  [-0.12, 0.08],
  [0, 0.16],
  [0.12, 0.08],
  [0.36, 0.26],
  [0.62, 0.34],
  [0.42, 0.02],
  [0.14, -0.1],
  [0.1, -0.3],
  [0, -0.24],
  [-0.1, -0.3],
  [-0.14, -0.1],
  [-0.42, 0.02],
]);

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.55,
} satisfies ModelSource;
