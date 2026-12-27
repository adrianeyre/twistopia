import { bulb, bar, lathe } from '../kit/fairground.ts';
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
import { CORNERS, HANGING_EAVES, hangers, nameBoard } from '../kit/hanging.ts';
import { fern } from '../kit/landscape.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { sawn } from '../kit/rustic.ts';
import { scaly, serpentHead } from '../kit/serpents.ts';
import { vine } from '../kit/wild.ts';

/** A lodge of crooked logs and reeds at the edge of a swamp, with serpents on its roof. */
const [LOG, DARK, REED, MOSS, VIOLET] = ['#7a6044', '#5b4632', '#8f9a4c', '#5f7f3a', '#6a4c93'];
const E = HANGING_EAVES;
const LINE: readonly Flat[] = [
  [LEFT - 0.75, E - 0.2],
  [LEFT + 0.2, E + 0.75],
  [MIDDLE, E + 1.75],
  [RIGHT - 0.2, E + 0.75],
  [RIGHT + 0.7, E - 0.2],
];
const HIDE = { back: '#1f6b46', side: '#3f9a50', belly: '#e3d98a' };

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#55603c',
      floor: 'boards',
      deck: '#9a8058',
      skirt: '#66503a',
      line: '#c8ff8a',
      step: '#8a7050',
      desk: VIOLET,
    },
    detail,
  );
  bays(6).forEach((z, bay) => {
    POST_X.forEach((x, side) => {
      const low = x > 0 ? TOP - 0.1 : 0.05;
      const lean = 0.07 * Math.sin(bay * 2.3 + side);
      // Trunks that were never quite straight, with roots at the bottom.
      part.add(
        'wood',
        sweep({
          path: [
            [x, low, z],
            [x + lean, (low + E) / 2, z - lean],
            [x, E - 0.02, z],
          ],
          rows: pick(detail, 8, 4, 1),
          sides: pick(detail, 10, 7, 4),
          radius: (along, index) => 0.17 - along * 0.03 + 0.018 * Math.sin(index * 2.6 + along * 9),
        }),
        { colour: bay % 2 ? LOG : '#6d553b' },
      );
      if (detail < 2 && x < 0)
        for (let root = 0; root < 4; root++) {
          const angle = root * 1.7 + bay;
          bar(
            part,
            'wood',
            [x, 0.42, z],
            [x + Math.cos(angle) * 0.4, 0.05, z + Math.sin(angle) * 0.4],
            0.055,
            LOG,
            detail,
          );
        }
      if (detail < 2)
        bar(
          part,
          'wood',
          [x, E - 0.85, z],
          [x + (x > 0 ? -0.75 : 0.35), E - 0.08, z],
          0.06,
          DARK,
          detail,
        );
    });
  });
  for (const x of [LEFT, RIGHT - 0.1])
    bar(part, 'wood', [x, E, 0.35], [x, E, -LENGTH - 0.35], 0.13, LOG, detail);
  hangers(
    part,
    { style: 'inverted', beam: LOG, hanger: '#c7b548', material: 'wood', round: true, thick: 0.25 },
    detail,
  );
  roof(
    part,
    { line: LINE, material: 'matte', colour: REED, tile: 0.36, rows: 1.7, vary: 0.24 },
    detail,
  );
  bar(part, 'wood', [MIDDLE, E + 1.86, 0.5], [MIDDLE, E + 1.86, -LENGTH - 0.5], 0.13, DARK, detail);
  // Reeds hang over the edges unevenly.
  if (detail < 2)
    for (const [x, sign] of [
      [LEFT - 0.75, -1],
      [RIGHT + 0.7, 1],
    ] as const)
      for (let index = 0; index < pick(detail, 90, 36, 0); index++) {
        const z = 0.1 - (index / pick(detail, 89, 35, 1)) * (LENGTH + 0.2);
        part.box('matte', [0.05, 0.26 + random() * 0.24, 0.2 + (detail ? 0.3 : 0)], {
          at: [x + sign * 0.02, E - 0.3, z],
          turn: [0, 0, sign * 0.3],
          colour: index % 3 ? REED : MOSS,
          vary: 0.2,
        });
      }
  for (const z of [0, -LENGTH]) {
    gable(part, LINE.slice(1, 4), z, 'wood', DARK, detail);
    const out = z === 0 ? 1 : -1;
    for (const side of [-1, 1]) {
      const [low, high] = side < 0 ? [LINE[0], LINE[2]] : [LINE[4], LINE[2]];
      if (!low || !high) continue;
      bar(
        part,
        'wood',
        [low[0], low[1] + 0.05, z + out * 0.2],
        [high[0] - side * 0.35, high[1] + 0.42, z + out * 0.2],
        0.1,
        LOG,
        detail,
      );
      sawn(
        part,
        [high[0] - side * 0.35, high[1] + 0.42, z + out * 0.2],
        0.1,
        [0, 0, side * 0.7],
        detail,
      );
    }
    // A serpent looks down from each end, over the heads of the people below.
    const end = new Part();
    scaly(
      end,
      {
        path: [
          [0, 0, 2.2],
          [0.35, 0.25, 1.4],
          [-0.25, 0.4, 0.5],
          [0, 0.95, -0.1],
          [0, 1.2, -0.5],
          [0, 1.02, -0.95],
        ],
        radius: (along) => 0.12 + 0.2 * Math.sin(Math.PI * Math.min(1, along * 0.62 + 0.12)),
        hide: HIDE,
        under: [0, -1, -0.6],
        spines: { high: () => 0.2, colour: '#8a5cc0' },
      },
      detail,
    );
    end.join(
      serpentHead(
        { ...HIDE, eye: '#ffd23a', horns: 'spikes', horn: VIOLET, frill: '#8a5cc0' },
        detail,
      ),
      { at: [0, 0.86, -1.28], size: 1.35, turn: [-0.42, 0, 0] },
    );
    part.join(end, { at: [MIDDLE, E + 1.75, z - out * 0.9], turn: [0, out > 0 ? Math.PI : 0, 0] });
  }
  nameBoard(
    part,
    'HANGING HYDRA',
    {
      at: [RIGHT + 0.86, E + 0.32, -9],
      wide: 7.4,
      board: '#4a3527',
      frame: LOG,
      letters: '#c8ff8a',
      boardMaterial: 'wood',
      frameMaterial: 'wood',
    },
    detail,
  );
  lamps(part, E - 0.5, detail);
  if (detail === 2) return part;
  for (const [index, z] of CORNERS.entries()) {
    // A pot of glowing swamp water, with ferns beside it.
    part.add(
      'metal',
      lathe(
        [
          [0, 0.06],
          [0.2, 0.06],
          [0.3, 0.24],
          [0.27, 0.42],
          [0.31, 0.47],
          [0.25, 0.47],
        ],
        pick(detail, 20, 10, 6),
      ),
      { at: [3.85, TOP, z], colour: '#3a3742' },
    );
    part.add(
      'glow',
      lathe(
        [
          [0.26, 0.41],
          [0, 0.42],
        ],
        16,
      ),
      { at: [3.85, TOP, z], colour: '#9dff5a' },
    );
    for (const [x, y, dz] of [
      [0.08, 0.46, 0.05],
      [-0.1, 0.45, -0.06],
      [0.02, 0.53, -0.1],
    ] as const)
      bulb(part, [3.85 + x, TOP + y, z + dz], 0.045, detail);
    fern(part, [LEFT - 0.25, 0.08, z + (index % 2 ? 0.7 : -0.7)], 0.9, detail);
  }
  // Creepers trail from the beam at the back.
  for (let index = 0; index < pick(detail, 9, 5, 0); index++) {
    const z = -1.6 - index * (15 / pick(detail, 8, 4, 1));
    const long = 0.8 + ((index * 37) % 10) * 0.09;
    vine(
      part,
      [
        [LEFT - 0.12, E, z],
        [LEFT - 0.2, E - long * 0.5, z + 0.08],
        [LEFT - 0.16, E - long, z - 0.04],
      ],
      detail,
    );
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.55,
} satisfies ModelSource;
