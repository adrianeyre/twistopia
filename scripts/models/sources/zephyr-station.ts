import { CylinderGeometry, SphereGeometry } from 'three';
import { LEFT, LENGTH, MIDDLE, POST_X, RIGHT, TOP, bays, lamps, platform } from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { bar, sheet, tube } from '../kit/fairground.ts';
import { CORNERS, HANGING_EAVES, hangers, nameBoard, plates } from '../kit/hanging.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { lineAt } from '../kit/timber.ts';
import { cloud, gust, whirligig, windFace } from '../kit/weather.ts';

/** Sails of white and sky blue, filled by the wind and tied down between clouds. */
const [WHITE, SKY, GOLD] = ['#f9fcff', '#9ec9ef', '#f0c25a'];
const E = HANGING_EAVES;
/** The line of the masts. Between one mast and the next, every sail billows up. */
const LINE: readonly Flat[] = [
  [LEFT - 0.7, E + 0.1],
  [LEFT + 0.9, E + 0.75],
  [MIDDLE, E + 1.5],
  [RIGHT - 0.9, E + 0.75],
  [RIGHT + 0.7, E + 0.1],
];

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#cfe0ea',
      floor: 'slabs',
      deck: '#eef3f7',
      skirt: '#bcd8ee',
      skirtMaterial: 'matte',
      line: '#ffd94a',
      step: '#f4f7fa',
      desk: SKY,
    },
    detail,
  );
  const sides = pick(detail, 18, 10, 6);
  const places = bays(6);
  for (const z of places) {
    for (const x of POST_X) {
      const low = x > 0 ? TOP - 0.1 : 0.05;
      part.add('gloss', new CylinderGeometry(0.095, 0.12, E - low, sides), {
        at: [x, (E + low) / 2, z],
        colour: WHITE,
      });
      for (const y of [low + 0.18, E - 0.3])
        part.add('gold', new CylinderGeometry(0.15, 0.15, 0.08, sides), {
          at: [x, y, z],
          colour: GOLD,
        });
      if (detail < 2) {
        // Golden curls hold up the beams.
        for (const along of [-1, 1])
          part.join(gust(0.42, 0.11, 0.028, GOLD, detail, 'gold'), {
            at: [x, E - 0.36, z],
            turn: [0, along > 0 ? -Math.PI / 2 : Math.PI / 2, 0],
          });
      }
    }
    bar(part, 'gloss', [MIDDLE, E, z], [MIDDLE, E + 1.9, z], 0.07, WHITE, detail);
    part.add('gold', new SphereGeometry(0.12, 12, 9), { at: [MIDDLE, E + 1.98, z], colour: GOLD });
    part.add(
      'gloss',
      tube(
        LINE.map(([x, y]): Point => [x, y - 0.03, z]),
        0.045,
        detail,
      ),
      { colour: WHITE },
    );
  }
  plates(part, 'gloss', WHITE, detail, 0.18);
  hangers(
    part,
    { style: 'flying', beam: WHITE, hanger: GOLD, material: 'gloss', thick: 0.2 },
    detail,
  );
  places.slice(1).forEach((z, bay) => {
    const from = places[bay] as number;
    const first = bay === 0 ? 0.35 : 0;
    const last = bay === 5 ? -0.35 : 0;
    const [across, along] = [pick(detail, 26, 14, 8), pick(detail, 10, 6, 3)];
    for (const [half, colour] of [
      [0, bay % 2 ? SKY : WHITE],
      [1, bay % 2 ? WHITE : SKY],
    ] as const)
      part.add(
        'cloth',
        sheet(across, along, (u, v): Point => {
          const share = (half + v) / 2;
          const x = LEFT - 0.7 + u * (RIGHT - LEFT + 1.4);
          const place = from + first + (z + last - from - first) * share;
          const edge = Math.sin(Math.PI * u);
          return [
            x,
            lineAt(LINE, x) + 0.42 * Math.sin(Math.PI * share) * (0.35 + 0.65 * edge),
            place,
          ];
        }),
        { colour },
      );
    // The corner ropes that keep the sail from flying off.
    if (detail < 2)
      for (const [x, y, out] of [
        [LEFT - 0.7, E + 0.1, -1],
        [RIGHT + 0.7, E + 0.1, 1],
      ] as const)
        bar(
          part,
          'matte',
          [x, y, z],
          [out > 0 ? RIGHT - 0.1 : LEFT, E - 0.55, z],
          0.018,
          '#c9ab72',
          1,
        );
  });
  // Clouds rest along the lower edges of the roof.
  const puffs = pick(detail, 9, 9, 5);
  for (let index = 0; index < puffs; index++) {
    const z = -0.6 - (index / (puffs - 1)) * (LENGTH - 1.2);
    const far = Math.min(2, detail + 1) as Detail;
    cloud(
      part,
      [LEFT - 0.62, E - 0.06, z],
      [0.95, 0.5 + 0.12 * Math.sin(index * 2), 1.5],
      far,
      index,
    );
    if (Math.abs(z + 9) > 3.2)
      cloud(
        part,
        [RIGHT + 0.66, E - 0.06, z],
        [0.95, 0.5 + 0.12 * Math.cos(index * 2), 1.5],
        far,
        index + 0.5,
      );
  }
  for (const [z, out] of [
    [0.35, 1],
    [-LENGTH - 0.35, -1],
  ] as const) {
    // The west wind blows over each end of the station.
    part.join(windFace(detail), {
      at: [MIDDLE, E + 0.92, z + out * 0.12],
      turn: [0, out > 0 ? Math.PI : 0, 0],
      size: 1.35,
    });
    for (const side of [-1, 1])
      cloud(part, [MIDDLE + side * 1.35, E + 0.12, z], [1.7, 0.72, 0.8], detail, side + 2);
    for (const side of [-1, 1])
      part.join(gust(1, 0.24, 0.04, GOLD, detail, 'gold'), {
        at: [MIDDLE + side * 1.9, E + 0.35, z + out * 0.3],
        turn: [0, side > 0 ? 0 : Math.PI, 0],
      });
  }
  nameBoard(
    part,
    'ZEPHYR',
    {
      at: [RIGHT + 0.95, E + 0.4, -9],
      wide: 4.4,
      high: 1.05,
      board: '#4f86b8',
      frame: GOLD,
      letters: '#ffffff',
      frameMaterial: 'gold',
    },
    detail,
  );
  for (const side of [-1, 1])
    cloud(part, [RIGHT + 0.88, E - 0.3, -9 + side * 2.55], [0.8, 0.85, 1.4], detail, side);
  lamps(part, E - 0.35, detail);
  for (const [index, z] of places.entries())
    if (index % 2)
      whirligig(
        part,
        [MIDDLE, E + 2, z],
        0.35,
        0.55,
        index % 4 === 1 ? ['#f0566a', WHITE] : ['#ffd94a', SKY],
        Math.PI / 2,
        detail,
      );
  if (detail === 2) return part;
  for (const [index, z] of CORNERS.entries())
    whirligig(
      part,
      [3.85, TOP, z],
      1.25,
      0.42,
      index % 2 ? ['#ff9a7a', WHITE] : [SKY, '#ffd94a'],
      Math.PI / 2,
      detail,
    );
  for (const z of [-3.2, -9, -14.8]) cloud(part, [LEFT - 0.45, 0.05, z], [1, 0.6, 2.2], detail, z);
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.4,
} satisfies ModelSource;
