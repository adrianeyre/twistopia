import {
  LEFT,
  LENGTH,
  MIDDLE,
  POST_X,
  RIGHT,
  TOP,
  bays,
  gable,
  lamps,
  platform,
  roof,
} from '../kit/coaster.ts';
import type { Flat } from '../kit/coaster.ts';
import { bar, beam, lantern } from '../kit/fairground.ts';
import { FALCON, FALCON_ENDS, FALCON_PLUMES, banner, perch } from '../kit/falconry.ts';
import { CORNERS, HANGING_EAVES, birdOfPrey, hangers, nameBoard, plates } from '../kit/hanging.ts';
import { archShape } from '../kit/masonry.ts';
import { cutout } from '../kit/buildings.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { lineAt } from '../kit/timber.ts';

/** The mews where the falcons live: dark timbers, cream plaster and a steep red roof. */
const [OAK, PLASTER, TILE, CLOTH] = ['#5b4030', '#f1e3c4', '#a8492f', '#8c3a2a'];
const E = HANGING_EAVES;
const LINE: readonly Flat[] = [
  [LEFT - 0.85, E - 0.3],
  [LEFT + 0.5, E + 1.05],
  [MIDDLE, E + 3.3],
  [RIGHT - 0.5, E + 1.05],
  [RIGHT + 0.8, E - 0.3],
];

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#8f8a6a',
      floor: 'boards',
      deck: '#a98055',
      skirt: '#b9ab8e',
      skirtMaterial: 'matte',
      line: '#ffe0a0',
      step: '#a08a68',
      desk: CLOTH,
    },
    detail,
  );
  for (const z of bays(6))
    for (const x of POST_X) {
      const low = x > 0 ? TOP - 0.1 : 0.05;
      beam(part, [x, low, z], [x, E - 0.05, z], 0.26, OAK);
      if (detail === 2) continue;
      beam(part, [x, low, z], [x, low + 0.34, z], 0.4, '#b9ab8e', 0.04);
      beam(part, [x, E - 1.05, z], [x + (x > 0 ? -0.95 : 0.4), E - 0.12, z], 0.15, OAK);
      for (const along of [-1, 1])
        if ((z < -1 || along < 0) && (z > -LENGTH + 1 || along > 0))
          beam(part, [x, E - 0.85, z], [x, E - 0.14, z + along * 0.75], 0.13, OAK);
    }
  plates(part, 'wood', OAK, detail, 0.26);
  hangers(
    part,
    { style: 'flying', beam: OAK, hanger: '#c9a26a', material: 'wood', thick: 0.26 },
    detail,
  );
  roof(
    part,
    { line: LINE, material: 'matte', colour: TILE, tile: 0.48, rows: 1.7, vary: 0.2 },
    detail,
  );
  bar(
    part,
    'matte',
    [MIDDLE, E + 3.36, 0.2],
    [MIDDLE, E + 3.36, -LENGTH - 0.2],
    0.13,
    '#8c3a2a',
    detail,
  );
  for (const [z, out] of [
    [0, 1],
    [-LENGTH, -1],
  ] as const) {
    const wall: Flat[] = [
      [LEFT, E],
      [LEFT, lineAt(LINE, LEFT)],
      ...LINE.slice(1, 4),
      [RIGHT, lineAt(LINE, RIGHT)],
      [RIGHT, E],
    ];
    gable(part, wall, z, 'matte', PLASTER, detail, 0.1);
    const face = z + out * 0.1;
    for (const x of [LEFT + 0.35, MIDDLE - 1, MIDDLE + 1, RIGHT - 0.35])
      beam(part, [x, E, face], [x, lineAt(LINE, x) - 0.1, face], 0.17, OAK);
    beam(part, [LEFT + 0.1, E + 1.05, face], [RIGHT - 0.1, E + 1.05, face], 0.18, OAK);
    beam(part, [MIDDLE - 1, E + 2.1, face], [MIDDLE + 1, E + 2.1, face], 0.16, OAK);
    for (const side of [-1, 1]) {
      beam(
        part,
        [MIDDLE + side * 2.5, E + 0.05, face],
        [MIDDLE + side * 1.05, E + 1, face],
        0.14,
        OAK,
      );
      const [low, high] = [side < 0 ? LINE[0] : LINE[4], LINE[2]] as [Flat, Flat];
      const knee = (side < 0 ? LINE[1] : LINE[3]) as Flat;
      beam(
        part,
        [low[0], low[1], z + out * 0.2],
        [knee[0], knee[1] + 0.02, z + out * 0.2],
        0.2,
        OAK,
      );
      beam(
        part,
        [knee[0], knee[1], z + out * 0.2],
        [high[0] - side * 0.2, high[1] + 0.32, z + out * 0.2],
        0.2,
        OAK,
      );
    }
    // An open window for the falcons, lit from inside.
    const window = new Part();
    window.add('wood', cutout(archShape(1.5, 1.7), 0.14, detail), {
      at: [0, -0.1, 0],
      colour: OAK,
    });
    window.add('glow', cutout(archShape(1.2, 1.45), 0.18, detail), { colour: '#ffdf9a' });
    part.join(window, {
      at: [MIDDLE, E + 0.15, z + out * 0.02],
      turn: [0, out > 0 ? 0 : Math.PI, 0],
    });
    if (detail < 2)
      banner(
        part,
        [RIGHT - 0.95, E + 0.95, z + out * 0.24],
        [0.62, 1.1],
        out > 0 ? 0 : Math.PI,
        { cloth: CLOTH, trim: '#f0c25a' },
        detail,
      );
    if (detail < 2)
      banner(
        part,
        [LEFT + 0.95, E + 0.95, z + out * 0.24],
        [0.62, 1.1],
        out > 0 ? 0 : Math.PI,
        { cloth: CLOTH, trim: '#f0c25a' },
        detail,
      );
    bar(
      part,
      'wood',
      [MIDDLE - 0.55, E + 0.35, z + out * 0.75],
      [MIDDLE + 0.55, E + 0.35, z + out * 0.75],
      0.05,
      OAK,
      detail,
    );
    for (const x of [-0.5, 0.5])
      bar(
        part,
        'wood',
        [MIDDLE + x, E + 0.35, z],
        [MIDDLE + x, E + 0.35, z + out * 0.75],
        0.04,
        OAK,
        detail,
      );
    part.join(
      birdOfPrey(
        { head: FALCON, plumes: FALCON_PLUMES, ends: FALCON_ENDS, legs: '#e8b23a' },
        detail === 0 ? 1 : 2,
      ),
      {
        at: [MIDDLE, E + 1.15, z + out * 0.85],
        turn: [out > 0 ? -0.45 : 0.45, out > 0 ? Math.PI : 0, 0],
        size: 0.92,
      },
    );
  }
  nameBoard(
    part,
    'FALCON GLIDE',
    {
      at: [RIGHT + 1.02, E + 0.42, -9],
      wide: 6.9,
      high: 1,
      board: CLOTH,
      frame: '#d9a92f',
      letters: '#ffe9b8',
      frameMaterial: 'gold',
    },
    detail,
  );
  lamps(part, E - 0.45, detail);
  // Two dormer windows break up the long roof.
  for (const z of [-3.2, -14.8]) {
    const dormer = new Part();
    dormer.box('matte', [1.5, 1.15, 1.2], { at: [0, 0.45, 0], colour: PLASTER });
    dormer.box('glow', [0.06, 0.62, 0.62], { at: [0.76, 0.5, 0], colour: '#ffdf9a' });
    for (const side of [-1, 1]) {
      beam(dormer, [0.78, -0.1, side * 0.55], [0.78, 1.02, side * 0.55], 0.12, OAK);
      dormer.box('matte', [1.9, 0.07, 0.95], {
        at: [0, 1.3, side * 0.36],
        turn: [side * 0.72, 0, 0],
        colour: TILE,
      });
    }
    beam(dormer, [0.78, 0.16, -0.6], [0.78, 0.16, 0.6], 0.1, OAK);
    beam(dormer, [0.78, 0.86, -0.6], [0.78, 0.86, 0.6], 0.1, OAK);
    part.join(dormer, { at: [RIGHT - 1.25, E + 1.35, z] });
  }
  if (detail === 2) return part;
  for (const [index, z] of CORNERS.entries()) {
    perch(part, [3.85, TOP, z], 0.85, detail);
    if (index % 2 === 0)
      part.join(
        birdOfPrey(
          { head: FALCON, plumes: FALCON_PLUMES, ends: FALCON_ENDS, legs: '#e8b23a' },
          detail === 0 ? 1 : 2,
        ),
        { at: [3.85, TOP + 1.23, z], turn: [0.3, Math.PI / 2, 0], size: 0.34 },
      );
  }
  for (const z of bays(6).filter((_, bay) => bay % 2 === 1))
    banner(
      part,
      [LEFT + 0.02, E - 0.35, z + 1.48],
      [0.7, 1.3],
      -Math.PI / 2,
      { cloth: CLOTH, trim: '#f0c25a' },
      detail,
    );
  lantern(part, [MIDDLE, E + 3.5, -9], pick(detail, 0.7, 0.7, 0.7), detail);
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.5,
} satisfies ModelSource;
