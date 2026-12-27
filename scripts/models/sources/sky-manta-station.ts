import { SphereGeometry } from 'three';
import { cutout, polygon } from '../kit/buildings.ts';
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
import type { Flat, Point } from '../kit/coaster.ts';
import { bar, bulb, tube } from '../kit/fairground.ts';
import { CORNERS, HANGING_EAVES, hangers, nameBoard, plates } from '../kit/hanging.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';
import { anemone, clam, mantaHead, rayWings, sponge, starfish } from '../kit/reef.ts';
import { sand } from '../kit/wild.ts';

/** A roof like a breaking wave, held up by branches of peach coral. */
const [CORAL, PALE, DEEP, FOAM] = ['#f0a184', '#ffc7b0', '#1c5f8f', '#f4fcfd'];
const E = HANGING_EAVES;
// The wave climbs from the back of the track and curls over above the way in.
const LINE: readonly Flat[] = [
  [LEFT - 0.7, E - 0.1],
  [LEFT + 0.4, E + 0.35],
  [LEFT + 1.6, E + 1.05],
  [MIDDLE + 0.3, E + 1.95],
  [RIGHT - 1.2, E + 2.45],
  [RIGHT - 0.1, E + 2.35],
  [RIGHT + 0.6, E + 1.85],
  [RIGHT + 0.8, E + 1.3],
];

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#e6d09a',
      floor: 'boards',
      deck: '#d9c8a4',
      skirt: '#3f9fb0',
      skirtMaterial: 'matte',
      line: '#ff9a7a',
      step: '#e9dcc0',
      desk: DEEP,
    },
    detail,
  );
  bays(6).forEach((z, bay) => {
    for (const x of POST_X) {
      const low = x > 0 ? TOP - 0.1 : 0.03;
      const top = E - 0.12;
      part.add(
        'matte',
        sweep({
          path: [
            [x, low, z],
            [x + 0.05 * Math.sin(bay * 2), (low + top) / 2, z],
            [x, top, z],
          ],
          rows: pick(detail, 10, 5, 1),
          sides: pick(detail, 12, 8, 5),
          radius: (along, side) =>
            0.15 + 0.09 * (1 - along) ** 5 + 0.012 * Math.sin(side * 3 + along * 16),
        }),
        { colour: CORAL },
      );
      if (detail === 2) continue;
      // Branches that hold the beams, each with round tips.
      for (let arm = 0; arm < 5; arm++) {
        const angle = arm * 1.257 + bay * 0.7;
        const reach = x < 0 ? 0.38 : 0.6;
        const [dx, dz] = [Math.cos(angle) * reach, Math.sin(angle) * 0.75];
        const start = top - 0.95 + (arm % 3) * 0.17;
        const end: Point = [x + dx, top - 0.02 - (arm % 2) * 0.12, z + dz];
        part.add(
          'matte',
          tube([[x, start, z], [x + dx * 0.6, start + 0.24, z + dz * 0.6], end], 0.062, detail),
          { colour: CORAL },
        );
        part.add('matte', new SphereGeometry(0.082, 9, 7), { at: end, colour: PALE });
        const twig: Point = [x + dx * 1.1, start + 0.42, z + dz * 0.55];
        bar(part, 'matte', [x + dx * 0.6, start + 0.24, z + dz * 0.6], twig, 0.038, CORAL, 1);
        part.add('matte', new SphereGeometry(0.055, 8, 6), { at: twig, colour: PALE });
      }
    }
  });
  plates(part, 'gloss', '#3f9fb0', detail, 0.24);
  hangers(
    part,
    { style: 'flying', beam: '#3f9fb0', hanger: '#ffb38f', material: 'gloss', thick: 0.24 },
    detail,
  );
  roof(
    part,
    {
      line: LINE,
      material: 'gloss',
      colour: DEEP,
      stripes: ['#1f7fae', '#2f97bf', '#48b3cc', '#7fd3da', '#48b3cc', '#2f97bf'],
      tile: 0.6,
      rows: 0.01,
    },
    detail,
  );
  // Posts from the beams up to the high side of the roof.
  for (const z of bays(6)) {
    bar(part, 'gloss', [RIGHT - 0.1, E, z], [RIGHT - 0.1, E + 2.28, z], 0.09, '#3f9fb0', detail);
    bar(
      part,
      'gloss',
      [RIGHT - 0.1, E + 0.9, z],
      [MIDDLE + 1, E + 2.05, z],
      0.06,
      '#3f9fb0',
      detail,
    );
  }
  // White foam along the crest.
  const lips = pick(detail, 46, 23, 0);
  for (let index = 0; index < lips; index++) {
    const z = 0.1 - (index / (lips - 1)) * (LENGTH + 0.2);
    part.add(
      'gloss',
      new SphereGeometry(
        0.2 + 0.07 * Math.sin(index * 2.7),
        pick(detail, 10, 6, 4),
        pick(detail, 7, 4, 3),
      ),
      {
        at: [RIGHT + 0.8 + 0.05 * Math.cos(index * 1.9), E + 1.3 + 0.07 * Math.sin(index * 1.7), z],
        colour: FOAM,
      },
    );
  }
  for (const [z, out] of [
    [0, 1],
    [-LENGTH, -1],
  ] as const) {
    trimEnd(part, LINE, z + out * 0.16, FOAM, { width: 0.13 }, detail);
    // A window of sea glass under the curl.
    part.add(
      'glass',
      cutout(
        polygon([
          [LEFT + 0.5, E + 0.02],
          [RIGHT - 0.1, E + 0.02],
          [RIGHT - 0.1, E + 2.25],
          [RIGHT - 1.2, E + 2.38],
          [MIDDLE + 0.3, E + 1.88],
          [LEFT + 1.6, E + 0.98],
        ]),
        0.04,
        detail,
      ),
      { at: [0, 0, z], colour: '#8fe0e6' },
    );
    part.add(
      'matte',
      tube(
        LINE.map(([x, y]): Point => [x, y - 0.1, z]),
        0.07,
        detail,
      ),
      { colour: '#3f9fb0' },
    );
    starfish(part, [LEFT + 2.1, E + 0.45, z + out * 0.08], 0.75, '#ff8f5a', detail, [
      (out * Math.PI) / 2,
      0,
      0,
    ]);
  }
  nameBoard(
    part,
    'SKY MANTA',
    {
      at: [RIGHT + 0.75, E + 0.45, -9],
      wide: 5.2,
      high: 1,
      board: DEEP,
      frame: '#ffb38f',
      letters: '#d8fbff',
      frameMaterial: 'gloss',
    },
    detail,
  );
  for (const z of [-7, -11])
    bar(
      part,
      'metal',
      [RIGHT - 0.1, E + 0.5, z],
      [RIGHT + 0.72, E + 0.5, z],
      0.04,
      '#3f9fb0',
      detail,
    );
  // A young manta plays above the crest of the wave.
  const manta = new Part();
  manta.join(mantaHead({ top: DEEP, belly: '#eaf4f4', edge: '#5fc4cf' }, detail), {
    at: [0, 0, -0.9],
  });
  rayWings(
    manta,
    {
      front: -1.05,
      back: 1,
      y: 0,
      span: 2,
      tip: [0.55, 0.7],
      thick: 0.36,
      top: DEEP,
      edge: '#5fc4cf',
      belly: '#eaf4f4',
      spots: '#bfe9f0',
    },
    detail,
  );
  manta.add(
    'gloss',
    tube(
      [
        [0, 0, 0.8],
        [0.06, 0.05, 1.5],
        [-0.05, 0.2, 2.2],
      ],
      0.04,
      detail,
    ),
    { colour: DEEP },
  );
  bar(
    part,
    'metal',
    [RIGHT - 1.3, E + 2.4, -9],
    [RIGHT - 1.3, E + 3.5, -9],
    0.07,
    '#8fb6c2',
    detail,
  );
  part.join(manta, {
    at: [RIGHT - 1.3, E + 3.6, -9],
    turn: [0.16, -Math.PI / 2 + 0.3, 0.12],
    size: 1.1,
  });
  lamps(part, E - 0.4, detail);
  for (const [index, z] of CORNERS.entries()) {
    if (index % 2) clam(part, [3.95, TOP, z], 0.95, Math.PI / 2, '#ff9f8a', detail);
    else if (detail < 2) anemone(part, [3.82, TOP, z], 0.8, '#c05a9a', '#ffd0f0', detail);
    if (detail === 2) continue;
    sponge(
      part,
      [LEFT - 0.35, 0.05, z + 0.9],
      0.75,
      ['#e0893c', '#8a5cc0'][index % 2] as string,
      detail,
      4,
    );
    sand(part, [LEFT - 0.3, 0.05, z + 0.5], [0.7, 0.16, 1.4], detail);
    bulb(part, [3.8, TOP + 0.9, z - 0.55], 0.06, detail);
    bar(part, 'metal', [3.8, TOP, z - 0.55], [3.8, TOP + 0.86, z - 0.55], 0.025, '#ffb38f', detail);
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.5,
} satisfies ModelSource;
