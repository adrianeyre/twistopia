import { painted, nameboard, skin } from '../kit/boats.ts';
import { EAVES, LEFT, LENGTH, POST_X, RIGHT, TOP, bays, block, platform } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { bar, bulb, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob } from '../kit/round.ts';
import { cake, saucer, spoon, teacup, teapot } from '../kit/tea-things.ts';
import type { China } from '../kit/tea-things.ts';

/** A tea table laid for giants. The tablecloth is the roof, and its spoons hold it up. */
const [WHITE, ROSE, PLUM, SAGE, GOLD, SILVER] = [
  '#fdf8ee',
  '#ec9fb4',
  '#7d6db4',
  '#8fbf9a',
  '#e2b13c',
  '#cfd8e0',
];
const PINK_SET: China = { main: WHITE, band: ROSE, spots: PLUM, gold: GOLD };
const PLUM_SET: China = { main: PLUM, band: WHITE, spots: ROSE, gold: GOLD };
const [FROM, TO] = [LEFT - 0.5, RIGHT + 0.75];
const CLOTH = EAVES + 0.85;

/** The cloth lies flat on top and hangs down on every side in soft folds. */
function cloth(part: Part, detail: Detail): void {
  const [across, along] = [pick(detail, 28, 14, 7), pick(detail, 72, 36, 18)];
  const [front, back] = [0.55, -LENGTH - 0.55];
  const at = (u: number, v: number): Point => {
    // The last part of each side hangs down.
    const hang = 0.13;
    const down = Math.max(0, hang - u, u - (1 - hang)) / hang;
    const flat = Math.min(1, Math.max(0, (u - hang) / (1 - 2 * hang)));
    const z = front + (back - front) * v;
    const fold = Math.sin(z * 3.1) * 0.11 * down;
    const x = FROM + (TO - FROM) * flat + Math.sign(u - 0.5) * (fold + down * 0.05);
    const sag = 0.05 * Math.sin((z / 3) * Math.PI) ** 2;
    return [x, CLOTH - sag - down * 0.78, z];
  };
  part.add(
    'cloth',
    painted(skin(across, along, at, [1.5, -30, -9]), across, along, (u, v) => {
      const [column, row] = [Math.floor(u * across), Math.floor(v * along)];
      const each = pick(detail, 2, 1, 1);
      const [a, b] = [Math.floor(column / each) % 2, Math.floor(row / each) % 2];
      return a && b ? ROSE : a || b ? '#f6cdd7' : WHITE;
    }),
  );
  part.add(
    'cloth',
    skin(
      across,
      along,
      (u, v) => {
        const [x, y, z] = at(u, v);
        // It is a little closer in where the cloth hangs down.
        return [x - (u - 0.5) * 0.12, y - 0.03, z];
      },
      [1.5, 30, -9],
    ),
    { colour: '#fbe6ec' },
  );
  // Lace along the two long edges.
  const holes = pick(detail, 64, 32, 0);
  for (const u of [0, 1]) {
    for (let index = 0; index < holes; index++) {
      const [x, y, z] = at(u, (index + 0.5) / holes);
      part.add('cloth', blob(detail, 10), {
        at: [x, y - 0.03, z],
        size: [0.025, 0.12, (LENGTH / holes) * 0.56],
        colour: WHITE,
      });
    }
  }
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#c9c3d6',
      floor: 'boards',
      deck: '#e9d2b4',
      skirt: PLUM,
      skirtMaterial: 'gloss',
      line: ROSE,
      step: '#d9bd9a',
      desk: ROSE,
    },
    detail,
  );
  cloth(part, detail);
  for (const [index, z] of bays(6).entries()) {
    for (const x of POST_X) {
      spoon(
        part,
        [SILVER, index % 2 ? ROSE : PLUM],
        { at: [x, 0.05, z], turn: [0, Math.PI / 2, 0], size: [2.6, CLOTH - 0.12, 2.6] },
        detail,
        1.55,
      );
    }
    bar(
      part,
      'gloss',
      [FROM + 0.05, CLOTH - 0.12, z],
      [TO - 0.05, CLOTH - 0.12, z],
      0.06,
      WHITE,
      detail,
    );
  }
  // Tea is served on the roof, and the wind has begun to get at it.
  const y = CLOTH - 0.02;
  teapot(part, PLUM_SET, { at: [1.7, y, -9], turn: [0, -Math.PI / 2, 0], size: 2.5 }, detail);
  teacup(part, PINK_SET, { at: [2.4, y, -5.6], turn: [0, -0.9, 0], size: 1.7 }, detail);
  teacup(part, PINK_SET, { at: [2.4, y, -12.6], turn: [0, -2.2, 0], size: 1.7 }, detail);
  teacup(
    part,
    PLUM_SET,
    { at: [1.7, y + 0.42, -2.3], turn: [0.1, 0.5, 1.15], size: 1.5 },
    detail,
    false,
  );
  saucer(part, PLUM_SET, { at: [2.9, y, -2.4], size: 1.5 }, detail);
  saucer(part, PINK_SET, { at: [2.1, y, -15.7], size: 1.9 }, detail);
  for (const [x, z, paper, icing] of [
    [2.7, -15.2, ROSE, '#fff1f4'],
    [1.7, -15.4, PLUM, '#f7c6d4'],
    [2.1, -16.5, SAGE, '#fff3c8'],
  ] as const) {
    cake(part, [paper, icing], { at: [x, y + 0.14, z], size: 1.0 }, detail);
  }
  if (detail < 2) {
    for (const [x, z, turn] of [
      [1.0, -4.2, 0.4],
      [1.3, -4.5, 1.1],
      [0.7, -13.8, 0.2],
    ] as const) {
      block(part, 'matte', [0.4, 0.4, 0.4], [x, y + 0.2, z], '#ffffff', detail, [0, turn, 0]);
    }
  }
  nameboard(
    part,
    {
      text: 'TEACUP TORNADO',
      high: 0.42,
      board: PLUM,
      edge: GOLD,
      letters: WHITE,
      material: 'gloss',
    },
    [RIGHT + 1.02, EAVES + 0.42, -LENGTH / 2],
    Math.PI / 2,
    detail,
  );
  // Cups with lamps in them hang under the cloth.
  if (detail < 2) {
    for (let index = 0; index < 6; index++) {
      const z = -1.7 - index * 2.92;
      bar(part, 'cloth', [2.6, EAVES + 0.05, z], [2.6, CLOTH - 0.05, z], 0.014, GOLD, detail);
      teacup(
        part,
        index % 2 ? PLUM_SET : PINK_SET,
        { at: [2.6, EAVES + 0.08, z], turn: [Math.PI, index, 0], size: 0.62 },
        1,
        false,
      );
      bulb(part, [2.6, EAVES - 0.28, z], 0.12, detail);
    }
  }
  // Plates stand along a rail beside the track.
  block(part, 'gloss', [0.14, 0.24, LENGTH - 0.7], [LEFT, 0.24, -LENGTH / 2], PLUM, detail);
  for (let index = 0; index < pick(detail, 12, 12, 6); index++) {
    const z = -1.0 - index * (detail === 2 ? 2.9 : 1.455);
    saucer(
      part,
      index % 2 ? PLUM_SET : PINK_SET,
      { at: [LEFT + 0.02, 0.78, z], turn: [0, 0, Math.PI / 2], size: 0.62 },
      detail === 0 ? 1 : 2,
    );
  }
  part.add(
    'gold',
    tube(
      [
        [LEFT, 0.98, -0.35],
        [LEFT, 0.98, -LENGTH / 2],
        [LEFT, 0.98, -LENGTH + 0.35],
      ],
      0.035,
      detail,
    ),
    { colour: GOLD },
  );
  for (const [z, index] of [
    [-1.3, 0],
    [-7.3, 1],
    [-10.9, 2],
    [-16.7, 3],
  ] as const) {
    if (index % 2) {
      cake(part, [ROSE, '#fff1f4'], { at: [3.9, TOP, z], size: 0.95 }, detail);
    } else {
      teacup(part, PINK_SET, { at: [3.85, TOP, z], turn: [0, 0.8, 0], size: 0.85 }, detail);
      // Flowers grow in the cup.
      for (let flower = 0; flower < pick(detail, 7, 5, 0); flower++) {
        const [x, dz] = [Math.sin(flower * 2.4) * 0.22, Math.cos(flower * 2.4) * 0.22];
        const high = TOP + 0.75 + (flower % 3) * 0.1;
        bar(part, 'leaf', [3.85, TOP + 0.4, z], [3.85 + x, high, z + dz], 0.015, '#5b9a55', 2);
        part.add('gloss', blob(detail, 10), {
          at: [3.85 + x, high, z + dz],
          size: [0.09, 0.07, 0.09],
          colour: flower % 2 ? '#e2607f' : PLUM,
        });
      }
    }
  }
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.45,
} satisfies ModelSource;
