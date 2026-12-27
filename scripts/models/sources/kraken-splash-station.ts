import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { hide, nameboard, tentacle } from '../kit/boats.ts';
import { cutout, smooth } from '../kit/buildings.ts';
import {
  EAVES,
  LEFT,
  LENGTH,
  MIDDLE,
  POST_X,
  RIGHT,
  TOP,
  barrels,
  bays,
  block,
  gable,
  lamps,
  platform,
  roof,
  trimEnd,
} from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { PAINT, bar, beam, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

const [TIMBER, DARK, TEAL, RED] = ['#8b6040', '#5b3c26', '#1f7d86', '#a63a2c'];
const [BONE, BRASS] = ['#efe2c4', '#d0a24a'];

/** The roof is the hull of a longship, turned upside down. */
const HULL: readonly Flat[] = Array.from({ length: 11 }, (_, index): Flat => {
  const angle = Math.PI * (1 - index / 10);
  const reach = (RIGHT - LEFT) / 2 + 0.45;
  return [MIDDLE + Math.cos(angle) * reach, EAVES + 0.05 + Math.sin(angle) ** 0.8 * 1.85];
});

/** The carved head of a beast on the end of the ridge, looking out. */
function figurehead(part: Part, z: number, facing: number, detail: Detail): void {
  const shape = smooth([
    [-0.1, 0],
    [0.34, 0.1],
    [0.5, 0.72],
    [0.98, 0.86],
    [1.05, 1.04],
    [0.72, 1.24],
    [0.4, 1.34],
    [0.14, 1.56],
    [0.12, 1.24],
    [-0.02, 0.8],
  ]);
  part.add('wood', cutout(shape, 0.24, detail), {
    at: [MIDDLE - facing * 0.12, EAVES + 1.8, z],
    turn: [0, (facing * -Math.PI) / 2, 0],
    colour: '#9a6a3a',
  });
  for (const side of [-1, 1]) {
    part.add('glow', new SphereGeometry(0.07, 10, 7), {
      at: [MIDDLE + side * 0.13, EAVES + 2.92, z + facing * 0.56],
      colour: '#ffd46a',
    });
  }
}

function shield(part: Part, at: Point, turn: number, index: number, detail: Detail): void {
  const own = new Part();
  const colour = [RED, BONE, TEAL][index % 3] as string;
  own.add('gloss', new CylinderGeometry(0.34, 0.37, 0.06, pick(detail, 28, 14, 7)), {
    turn: [Math.PI / 2, 0, 0],
    colour,
  });
  own.add('gold', new TorusGeometry(0.35, 0.025, pick(detail, 6, 4, 3), pick(detail, 28, 14, 7)), {
    at: [0, 0, 0.03],
    colour: BRASS,
  });
  if (detail < 2) {
    own.add('gold', new SphereGeometry(0.1, 12, 8), { at: [0, 0, 0.03], colour: BRASS });
    for (let bit = 0; bit < 3; bit++) {
      const angle = (bit / 3) * Math.PI;
      block(
        own,
        'gloss',
        [0.62, 0.07, 0.03],
        [0, 0, 0.025 + bit * 0.002],
        index % 3 === 1 ? RED : BONE,
        detail,
        [0, 0, angle],
      );
    }
  }
  part.join(own, { at, turn: [0, turn, 0] });
}

/** A lobster pot made of hoops and slats. */
function pot(part: Part, [x, y, z]: Point, detail: Detail): void {
  if (detail === 2) return;
  for (const shift of [-0.28, 0, 0.28]) {
    part.add('wood', new TorusGeometry(0.24, 0.022, 5, 12, Math.PI), {
      at: [x, y, z + shift],
      colour: '#a77b4a',
    });
  }
  for (let slat = 0; slat < 7; slat++) {
    const angle = (slat / 6) * Math.PI;
    const [dx, dy] = [Math.cos(angle) * 0.25, Math.sin(angle) * 0.25];
    bar(part, 'wood', [x + dx, y + dy, z - 0.33], [x + dx, y + dy, z + 0.33], 0.018, TIMBER, 1);
  }
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: '#8f8a7c',
      floor: 'boards',
      deck: '#a67c50',
      skirt: DARK,
      line: BRASS,
      step: '#8b6440',
      desk: TEAL,
    },
    detail,
  );
  for (const z of bays(6)) {
    for (const x of POST_X) {
      beam(part, [x, 0.05, z], [x, EAVES + 0.1, z], 0.22, TIMBER);
      block(part, 'gold', [0.27, 0.09, 0.27], [x, 3.0, z], BRASS, detail);
      const inward = x === LEFT ? 1 : -1;
      if (detail < 2) {
        part.add(
          'wood',
          tube(
            [
              [x, EAVES - 0.75, z],
              [x + inward * 0.2, EAVES - 0.3, z],
              [x + inward * 0.75, EAVES + 0.06, z],
            ],
            0.07,
            detail,
          ),
          { colour: DARK },
        );
      }
    }
    // The ribs of the ship.
    if (detail < 2) {
      part.add(
        'wood',
        tube(
          HULL.map(([x, y]): Point => [MIDDLE + (x - MIDDLE) * 0.975, y - 0.07, z]),
          0.075,
          detail,
        ),
        { colour: DARK },
      );
    }
    beam(part, [LEFT, EAVES + 0.08, z], [RIGHT - 0.1, EAVES + 0.08, z], 0.15, DARK);
  }
  roof(
    part,
    { line: HULL, material: 'wood', colour: TIMBER, tile: 2.6, rows: 2.4, vary: 0.16 },
    detail,
  );
  // The keel.
  beam(part, [MIDDLE, EAVES + 1.97, 0.5], [MIDDLE, EAVES + 1.97, -LENGTH - 0.5], 0.2, DARK);
  for (const [z, facing] of [
    [0.02, 1],
    [-LENGTH - 0.02, -1],
  ] as const) {
    gable(part, HULL, z, 'wood', '#6f492e', detail);
    trimEnd(part, HULL, z + facing * 0.12, BRASS, {}, detail);
    figurehead(part, z, facing, detail);
    for (const side of [-1, 1]) {
      shield(
        part,
        [MIDDLE + side * 1.35, EAVES + 0.75, z + facing * 0.1],
        facing > 0 ? 0 : Math.PI,
        side + 1,
        detail,
      );
    }
    shield(part, [MIDDLE, EAVES + 1.05, z + facing * 0.1], facing > 0 ? 0 : Math.PI, 1, detail);
  }
  // Shields hang along the side that people come from, on either side of the name.
  for (let index = 0; index < 12; index++) {
    const z = -0.9 - index * ((LENGTH - 1.8) / 11);
    if (Math.abs(z + LENGTH / 2) < 3.1) continue;
    shield(part, [RIGHT + 0.42, EAVES + 0.06, z], Math.PI / 2, index, detail);
  }
  nameboard(
    part,
    {
      text: 'KRAKEN SPLASH',
      high: 0.46,
      board: TEAL,
      edge: BRASS,
      letters: BONE,
      material: 'gloss',
    },
    [RIGHT + 0.5, EAVES + 0.42, -LENGTH / 2],
    Math.PI / 2,
    detail,
  );
  lamps(part, EAVES - 0.5, detail);
  barrels(part, detail);
  pot(part, [3.9, TOP, -10.7], detail);
  pot(part, [3.9, TOP, -11.5], detail);
  pot(part, [3.9, TOP + 0.25, -11.1], detail);
  // Rope rails and a fishing net along the water side.
  for (const y of [0.6, 1.05]) {
    const line: Point[] = bays(6).flatMap((z, index, all): Point[] => {
      const next = all[index + 1];
      return next === undefined
        ? [[LEFT, y, z]]
        : [
            [LEFT, y, z],
            [LEFT, y - 0.12, (z + next) / 2],
          ];
    });
    part.add('cloth', tube(line, 0.035, detail === 0 ? 1 : detail), { colour: '#c9a66b' });
  }
  if (detail < 2) {
    for (let float = 0; float < 13; float++) {
      part.add('gloss', new SphereGeometry(0.1, 12, 8), {
        at: [LEFT - 0.02, 0.94 - 0.08 * Math.abs(Math.sin(float * 1.6)), -0.9 - float * 1.35],
        colour: [RED, BONE, TEAL][float % 3] as string,
      });
    }
    // A coil of rope.
    for (let turn = 0; turn < 4; turn++) {
      part.add('cloth', new TorusGeometry(0.26 - turn * 0.012, 0.035, 6, 20), {
        at: [3.9, TOP + 0.04 + turn * 0.065, -1.6],
        turn: [Math.PI / 2, 0, 0],
        colour: '#c9a66b',
      });
    }
  }
  // The Kraken has found the station.
  const arms: readonly (readonly [Point[], number])[] = [
    [
      [
        [-1.8, -0.3, -4.5],
        [-1.84, 2.2, -4.6],
        [-2.1, 4.2, -4.7],
        [-1.1, 5.75, -4.9],
        [0.9, 6.35, -5.0],
        [2.5, 6.2, -4.9],
        [3.3, 6.5, -4.6],
        [3.1, 7.1, -4.3],
        [2.6, 6.95, -4.3],
      ],
      0.36,
    ],
    [
      [
        [-1.8, -0.3, -13.3],
        [-1.84, 2.0, -13.3],
        [-2.15, 4.2, -13.4],
        [-1.3, 5.6, -13.8],
        [-0.1, 6.5, -13.4],
        [0.2, 7.6, -12.9],
        [-0.4, 8.2, -12.6],
        [-1.0, 7.8, -12.5],
        [-0.8, 7.3, -12.5],
      ],
      0.34,
    ],
  ];
  for (const [path, from] of arms) {
    tentacle(
      part,
      {
        path,
        from,
        to: 0.08,
        belly: [1, -0.5, 0],
        skin: hide,
        pale: '#f0b9a0',
        suckers: 2.4,
      },
      detail,
    );
  }
  part.add('gold', new SphereGeometry(0.14, 12, 8), {
    at: [MIDDLE, EAVES + 2.1, -LENGTH / 2],
    colour: PAINT.gold,
  });
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.55,
} satisfies ModelSource;
