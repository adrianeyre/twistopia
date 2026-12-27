import { CylinderGeometry, TorusGeometry } from 'three';
import { LEFT, LENGTH, MIDDLE, POST_X, RIGHT, TOP, bays, lamps, platform } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { bar, barrel, beam, flag, lathe, sheet, tube } from '../kit/fairground.ts';
import { CORNERS, HANGING_EAVES, hangers, nameBoard, plates } from '../kit/hanging.ts';
import { albatross, buoy, crate, lifeRing } from '../kit/harbour.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { coil } from '../kit/wild.ts';

/** A boathouse whose roof is an old ship, turned upside down with its keel in the air. */
const [NAVY, WHITE, RED, BRASS, OAK] = ['#1f3b57', '#f4f3ec', '#c23b32', '#e0b04a', '#9a7348'];
const E = HANGING_EAVES;
const HALF = (RIGHT - LEFT) / 2 + 0.62;
const LONG = LENGTH + 2;

/** Half the width of the hull and the height of its keel, for a place along it from 0 to 1. */
const hull = (along: number): readonly [number, number] => {
  const end = Math.abs(along - 0.5) * 2;
  return [HALF * (1 - 0.32 * end ** 4), 2.75 - 0.55 * end ** 3];
};

function boat(part: Part, detail: Detail): void {
  const strakes = 9;
  const along = pick(detail, 22, 12, 6);
  for (const side of [-1, 1])
    for (let strake = 0; strake < strakes; strake++) {
      const colour = strake < 1 ? BRASS : strake < 4 ? NAVY : strake === 4 ? WHITE : RED;
      part.add(
        'gloss',
        // Every plank stands out a little over the one above it.
        sheet(
          along,
          2,
          (u, v): Point => {
            const place = (strake + v) / strakes;
            const angle = (place * Math.PI) / 2;
            const [wide, high] = hull(u);
            const out = 1 + (1 - v) * 0.018;
            return [
              MIDDLE + side * Math.cos(angle) ** 0.72 * wide * out,
              E - 0.12 + Math.sin(angle) ** 0.95 * high * out,
              1 - u * LONG,
            ];
          },
          side < 0,
        ),
        { colour },
      );
      part.add(
        'wood',
        sheet(
          Math.ceil(along / 2),
          1,
          (u, v): Point => {
            const angle = (((strake + v) / strakes) * Math.PI) / 2;
            const [wide, high] = hull(u);
            return [
              MIDDLE + side * Math.cos(angle) ** 0.72 * (wide - 0.09),
              E - 0.12 + Math.sin(angle) ** 0.95 * (high - 0.09),
              1 - u * LONG,
            ];
          },
          side > 0,
        ),
        { colour: '#a98055', vary: 0.12 },
      );
    }
  // The keel, and ribs inside like those of a whale.
  part.add(
    'wood',
    tube(
      [0, 0.2, 0.4, 0.6, 0.8, 1].map((u): Point => [MIDDLE, E - 0.02 + hull(u)[1], 1 - u * LONG]),
      0.16,
      detail,
    ),
    { colour: OAK },
  );
  if (detail < 2)
    for (const z of bays(6)) {
      const [wide, high] = hull((1 - z) / LONG);
      part.add(
        'wood',
        tube(
          Array.from({ length: 13 }, (_, step): Point => {
            const angle = (step / 12) * Math.PI;
            return [
              MIDDLE +
                Math.sign(Math.cos(angle)) * Math.abs(Math.cos(angle)) ** 0.72 * (wide - 0.17),
              E - 0.12 + Math.sin(angle) ** 0.95 * (high - 0.17),
              z,
            ];
          }),
          0.075,
          detail === 0 ? 1 : 2,
        ),
        { colour: OAK },
      );
    }
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#b8b09a',
      floor: 'boards',
      deck: '#b99a6c',
      skirt: NAVY,
      line: '#ffd94a',
      step: '#a58a62',
      desk: RED,
    },
    detail,
  );
  for (const [bay, z] of bays(6).entries())
    for (const x of POST_X) {
      const low = x > 0 ? TOP - 0.1 : 0.05;
      const sides = pick(detail, 14, 9, 5);
      // Mooring posts, wound with rope and capped with brass.
      part.add('wood', new CylinderGeometry(0.15, 0.18, E - low, sides), {
        at: [x, (E + low) / 2, z],
        colour: OAK,
        vary: 0.1,
      });
      if (detail === 2) continue;
      for (let turn = 0; turn < 5; turn++)
        part.add('matte', new TorusGeometry(0.185, 0.035, 5, sides), {
          at: [x, low + 1.1 + turn * 0.065, z],
          turn: [Math.PI / 2 + 0.05, 0, 0],
          colour: '#d3bd90',
        });
      part.add('gold', new CylinderGeometry(0.175, 0.175, 0.07, sides), {
        at: [x, E - 0.62, z],
        colour: BRASS,
      });
      beam(part, [x, E - 0.85, z], [x + (x > 0 ? -0.75 : 0.4), E - 0.12, z], 0.12, OAK);
      if (x < 0 && bay % 2 === 1) lifeRing(part, [x - 0.24, 2.7, z], 0.4, -Math.PI / 2, detail);
    }
  plates(part, 'wood', OAK, detail, 0.24);
  hangers(
    part,
    { style: 'flying', beam: OAK, hanger: BRASS, material: 'wood', thick: 0.24 },
    detail,
  );
  boat(part, detail);
  // A round window in a wall of boards closes each end, where the bow and the stern once were.
  for (const [z, out] of [
    [0.7, 1],
    [-LENGTH - 0.7, -1],
  ] as const) {
    const [wide, high] = hull((1 - z) / LONG);
    const steps = pick(detail, 22, 14, 8);
    const face = sheet(steps, 1, (u, v): Point => {
      const x = (u - 0.5) * 2 * (wide - 0.12);
      const top =
        (high - 0.1) * Math.sin(Math.acos(Math.min(1, Math.abs(x) / wide) ** (1 / 0.72))) ** 0.95;
      return [MIDDLE + x * out, E - 0.1 + top * v, z];
    });
    part.add('wood', face, { colour: (x) => (Math.floor((x + 20) * 2.6) % 2 ? '#e9e4d4' : WHITE) });
    part.add(
      'wood',
      sheet(steps, 1, (u, v): Point => {
        const x = (u - 0.5) * 2 * (wide - 0.12);
        const top =
          (high - 0.1) * Math.sin(Math.acos(Math.min(1, Math.abs(x) / wide) ** (1 / 0.72))) ** 0.95;
        return [MIDDLE - x * out, E - 0.1 + top * v, z - out * 0.04];
      }),
      { colour: OAK },
    );
    beam(
      part,
      [MIDDLE - wide + 0.1, E - 0.08, z],
      [MIDDLE + wide - 0.1, E - 0.08, z],
      0.24,
      NAVY,
      0.02,
    );
    const round = pick(detail, 30, 16, 8);
    part.add('glow', new CylinderGeometry(0.62, 0.62, 0.08, round), {
      at: [MIDDLE, E + 1.12, z + out * 0.03],
      turn: [Math.PI / 2, 0, 0],
      colour: '#ffe9b0',
    });
    part.add('gold', new TorusGeometry(0.66, 0.1, pick(detail, 9, 6, 4), round), {
      at: [MIDDLE, E + 1.12, z + out * 0.07],
      colour: BRASS,
    });
    for (const turn of [0, Math.PI / 2])
      part.box('gold', [1.25, 0.05, 0.05], {
        at: [MIDDLE, E + 1.12, z + out * 0.09],
        turn: [0, 0, turn],
        colour: BRASS,
      });
    for (const side of [-1, 1]) {
      lifeRing(
        part,
        [MIDDLE + side * 1.65, E + 0.72, z + out * 0.12],
        0.42,
        out > 0 ? 0 : Math.PI,
        detail,
      );
      bar(
        part,
        'wood',
        [MIDDLE + side * 0.45, E + 1.95, z + out * 0.08],
        [MIDDLE + side * 0.45 + side * 0.9, E + 1.45, z + out * 0.08],
        0.05,
        NAVY,
        detail,
      );
    }
  }
  nameBoard(
    part,
    'ALBATROSS',
    {
      at: [RIGHT + 0.84, E + 0.42, -9],
      wide: 5.9,
      high: 1,
      board: NAVY,
      frame: BRASS,
      letters: '#fff6d8',
      frameMaterial: 'gold',
    },
    detail,
  );
  // The bird that the Coaster is named after rests on the keel, and flags fly at both ends.
  part.join(albatross(detail), {
    at: [MIDDLE, E + 3.35, -9],
    turn: [0.08, -Math.PI / 2 + 0.25, 0.1],
    size: 1.35,
  });
  bar(part, 'gold', [MIDDLE, E + 2.7, -9], [MIDDLE, E + 3.15, -9], 0.07, BRASS, detail);
  flag(part, [MIDDLE, E + 2.45, 0.2], 1.6, RED, detail);
  flag(part, [MIDDLE, E + 2.45, -LENGTH - 0.2], 1.6, NAVY, detail);
  // Brass portholes along the side that faces the path.
  for (const z of [-1.4, -3.8, -14.2, -16.6]) {
    const [wide] = hull((1 - z) / LONG);
    const x = MIDDLE + Math.cos(0.42) ** 0.72 * wide;
    const window = new Part();
    const round = pick(detail, 20, 12, 7);
    window.add('glow', new CylinderGeometry(0.26, 0.26, 0.16, round), {
      turn: [Math.PI / 2, 0, 0],
      colour: '#ffe9b0',
    });
    window.add('gold', new TorusGeometry(0.28, 0.055, pick(detail, 8, 5, 3), round), {
      at: [0, 0, 0.07],
      colour: BRASS,
    });
    const leaning = new Part();
    leaning.join(window, { turn: [-0.42, 0, 0] });
    part.join(leaning, { at: [x + 0.03, E + 1, z], turn: [0, Math.PI / 2, 0] });
  }
  lamps(part, E - 0.45, detail);
  if (detail === 2) return part;
  for (const [index, z] of CORNERS.entries()) {
    if (index === 0) barrel(part, [3.82, TOP, z], 0.62, detail);
    if (index === 1) crate(part, [3.8, TOP, z], 0.62, 0.2, detail);
    if (index === 2) buoy(part, [3.8, TOP, z], 0.72, RED, 0.06, detail);
    if (index === 3) {
      crate(part, [3.8, TOP, z], 0.6, -0.1, detail);
      coil(part, [3.8, TOP + 0.62, z], 0.24, 0.035, detail);
    }
  }
  // A ship's bell by the way in.
  part.add(
    'gold',
    lathe(
      [
        [0.2, 0],
        [0.15, 0.08],
        [0.12, 0.22],
        [0.06, 0.29],
        [0, 0.3],
      ],
      18,
    ),
    { at: [RIGHT - 0.42, E - 0.95, -6.24], colour: BRASS },
  );
  bar(
    part,
    'metal',
    [RIGHT - 0.42, E - 0.66, -6.24],
    [RIGHT - 0.42, E - 0.12, -6.24],
    0.02,
    '#5b4a3a',
    1,
  );
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.5,
} satisfies ModelSource;
