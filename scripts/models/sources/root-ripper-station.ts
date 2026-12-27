import { SphereGeometry, TorusGeometry } from 'three';
import { circle, cutout } from '../kit/buildings.ts';
import { bark, root, stump, toadstool } from '../kit/burrow.ts';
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
} from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { bar, lathe } from '../kit/fairground.ts';
import { CORNERS, HANGING_EAVES, hangers, nameBoard } from '../kit/hanging.ts';
import { bush, fern } from '../kit/landscape.ts';
import { Part, pick, random } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { boardWall, lineAt } from '../kit/timber.ts';
import { tufts, vine } from '../kit/wild.ts';

/** A burrow above the ground: a roof of living turf, held up by roots, with round windows. */
const E = HANGING_EAVES;
const [WIDE, HIGH] = [(RIGHT - LEFT) / 2 + 0.55, 2.3];
const LINE: readonly Flat[] = Array.from({ length: 11 }, (_, index): Flat => {
  const angle = Math.PI * (1 - index / 10);
  return [MIDDLE + Math.cos(angle) * WIDE, E - 0.1 + Math.sin(angle) ** 0.85 * HIGH];
});
const BARK = bark('#6b4a32', '#8a6240', '#5f7f3a', 0.4, 0.9);
const CAPS = ['#d9573c', '#e0a13a', '#c4517a'];

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#5f7443',
      floor: 'boards',
      deck: '#a67c50',
      skirt: '#6b4a32',
      line: '#ffcf8a',
      step: '#8a6240',
      desk: '#4d6b2f',
    },
    detail,
  );
  bays(6).forEach((z, bay) => {
    for (const x of POST_X) {
      const low = x > 0 ? TOP - 0.1 : 0.02;
      const lean = 0.05 * Math.sin(bay * 1.9 + x);
      root(
        part,
        [
          [x, low, z],
          [x + lean, low + 1.4, z - lean],
          [x, E - 0.1, z],
        ],
        [0.23, 0.15],
        BARK,
        detail,
      );
      if (detail === 2) continue;
      // Roots that spread out at the bottom and grip the beams at the top.
      for (let index = 0; index < 4; index++) {
        const angle = index * 1.57 + 0.6 + bay;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        if (x < 0)
          root(
            part,
            [
              [x, 0.75, z],
              [x + cos * 0.24, 0.36, z + sin * 0.24],
              [x + cos * 0.56, 0.03, z + sin * 0.56],
            ],
            [0.11, 0.04],
            BARK,
            detail,
          );
        const reach = x < 0 ? 0.42 : 0.62;
        root(
          part,
          [
            [x, E - 0.95, z],
            [x + cos * reach * 0.4, E - 0.5, z + sin * 0.3],
            [x + cos * reach * 0.8, E - 0.08, z + sin * 0.8],
          ],
          [0.09, 0.05],
          BARK,
          detail,
        );
      }
    }
  });
  for (const x of [LEFT, RIGHT - 0.1])
    root(
      part,
      Array.from({ length: 10 }, (_, index): Point => [
        x + 0.05 * Math.sin(index * 2),
        E - 0.03 + 0.03 * Math.cos(index * 3),
        0.25 - index * 2.055,
      ]),
      [0.17, 0.17],
      '#6b4a32',
      detail,
    );
  hangers(
    part,
    {
      style: 'inverted',
      beam: '#7c5638',
      hanger: '#d98b3a',
      material: 'wood',
      round: true,
      thick: 0.28,
    },
    detail,
  );
  roof(
    part,
    { line: LINE, material: 'wood', colour: '#6b4a32', tile: 1.2, rows: 0.01, vary: 0.1 },
    detail,
  );
  const turf: Flat[] = LINE.map(([x, y]): Flat => [
    MIDDLE + (x - MIDDLE) * 1.035,
    E + (y - E) * 1.05 + 0.1,
  ]);
  roof(
    part,
    {
      line: turf,
      material: 'matte',
      colour: '#6f9a45',
      tile: 0.7,
      rows: 1.2,
      vary: 0.13,
      from: 0.3,
      to: -LENGTH - 0.3,
    },
    detail,
  );
  // Grass, flowers and toadstools all grow up there.
  const over = (share: number): Point => {
    const place = share * (turf.length - 1);
    const [a, b] = [turf[Math.floor(place)], turf[Math.ceil(place)]] as [Flat, Flat];
    const mix = place % 1;
    return [a[0] + (b[0] - a[0]) * mix, a[1] + (b[1] - a[1]) * mix, 0];
  };
  if (detail < 2) {
    tufts(
      part,
      Array.from({ length: pick(detail, 80, 34, 0) }, (_, index): Point => {
        const [x, y] = over(0.14 + 0.72 * ((index * 0.618) % 1));
        return [x, y, 0.1 - ((index * 0.377) % 1) * (LENGTH + 0.2)];
      }),
      detail,
      { tall: 0.3, each: 7 },
    );
    for (let index = 0; index < pick(detail, 60, 26, 0); index++) {
      const [x, y] = over(0.12 + 0.76 * random());
      const z = -random() * LENGTH;
      part.add('gloss', new SphereGeometry(0.055, 6, 4), {
        at: [x, y + 0.1, z],
        size: [1.3, 0.7, 1.3],
        colour: ['#ffffff', '#ffd94a', '#f09ac0'][index % 3] as string,
      });
    }
  }
  for (const [share, z, size, cap] of [
    [0.3, -2.4, 1.1, 0],
    [0.36, -3.1, 0.7, 1],
    [0.68, -5.6, 0.8, 2],
    [0.42, -11.8, 1.3, 1],
    [0.35, -12.9, 0.8, 0],
    [0.66, -15.4, 1, 0],
  ] as const) {
    const [x, y] = over(share);
    toadstool(
      part,
      [x, y - 0.04, z],
      size,
      { cap: CAPS[cap] as string, spots: '#fff3dc', lean: (share - 0.5) * 0.7, glows: size < 0.75 },
      detail,
    );
  }
  for (const [z, out] of [
    [0, 1],
    [-LENGTH, -1],
  ] as const) {
    part.join(
      boardWall(
        {
          from: LEFT - 0.35,
          to: RIGHT + 0.35,
          low: () => E - 0.02,
          high: (x) => lineAt(LINE, x) - 0.03,
          colour: '#a67c50',
          wide: 0.36,
        },
        detail,
      ),
      { at: [0, 0, z] },
    );
    // A root bent right round the edge, and a round window with a cross in it.
    root(
      part,
      turf.map(([x, y], index): Point => [
        x,
        y - 0.12 + 0.03 * Math.sin(index * 2.2),
        z + out * 0.22,
      ]),
      [0.17, 0.17],
      BARK,
      detail,
    );
    const ring = pick(detail, 30, 16, 8);
    part.add('glow', cutout(circle(0, 0, 0.74), 0.06, detail, pick(detail, 24, 12, 4)), {
      at: [MIDDLE, E + 0.98, z + (out > 0 ? 0.06 : -0.12)],
      colour: '#ffdf9a',
    });
    part.add('wood', new TorusGeometry(0.8, 0.11, pick(detail, 8, 5, 4), ring), {
      at: [MIDDLE, E + 0.98, z + out * 0.09],
      colour: '#4d6b2f',
    });
    for (const turn of [0, Math.PI / 2])
      part.box('wood', [1.5, 0.07, 0.07], {
        at: [MIDDLE, E + 0.98, z + out * 0.14],
        turn: [0, 0, turn],
        colour: '#4d6b2f',
      });
  }
  nameBoard(
    part,
    'ROOT RIPPER',
    {
      at: [RIGHT + 1, E + 0.42, -9],
      wide: 6.2,
      high: 1,
      board: '#8a6240',
      frame: '#4d6b2f',
      letters: '#ffe3a8',
      boardMaterial: 'wood',
      frameMaterial: 'wood',
    },
    detail,
  );
  // The chimney is the stump of a tree that is still trying to grow.
  const [cx, cy] = over(0.5);
  stump(part, [cx, cy - 0.1, -9], 0.42, 0.95, detail);
  bush(part, [cx + 0.2, cy + 0.95, -9.1], 0.42, detail);
  bar(
    part,
    'metal',
    [cx - 0.18, cy + 0.8, -8.85],
    [cx - 0.18, cy + 1.45, -8.85],
    0.09,
    '#5b6068',
    detail,
  );
  part.add(
    'metal',
    lathe(
      [
        [0.17, 0],
        [0, 0.14],
      ],
      pick(detail, 14, 8, 5),
    ),
    { at: [cx - 0.18, cy + 1.47, -8.85], colour: '#5b6068' },
  );
  lamps(part, E - 0.5, detail);
  if (detail === 2) return part;
  for (const [index, z] of CORNERS.entries()) {
    if (index % 2) stump(part, [3.8, TOP, z], 0.27, 0.5, detail);
    else {
      toadstool(
        part,
        [3.8, TOP, z + 0.12],
        1,
        { cap: CAPS[index % 3] as string, spots: '#fff3dc', lean: -0.08 },
        detail,
      );
      toadstool(
        part,
        [3.86, TOP, z - 0.42],
        0.55,
        { cap: '#ffc46a', spots: '#fff3dc', lean: 0.1, glows: true },
        detail,
      );
    }
    fern(part, [LEFT - 0.3, 0.08, z + 0.8], 0.9, detail);
  }
  for (let index = 0; index < pick(detail, 8, 4, 0); index++) {
    const z = -1.7 - index * (14.8 / pick(detail, 7, 3, 1));
    const long = 0.7 + ((index * 7) % 5) * 0.16;
    vine(
      part,
      [
        [LEFT - 0.4, E, z],
        [LEFT - 0.45, E - long * 0.5, z + 0.06],
        [LEFT - 0.4, E - long, z],
      ],
      detail,
    );
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.5,
} satisfies ModelSource;
