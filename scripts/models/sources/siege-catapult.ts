import { CylinderGeometry, SphereGeometry } from 'three';
import { bar, beam, lathe, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { faceted } from '../kit/scenery.ts';
import type { Point } from '../kit/shows.ts';
import { coil, rope } from '../kit/wild.ts';
import { EARTH, IRON, OAK, bolts, cartWheel, heap } from '../kit/zones.ts';

/** It throws towards +Z. The arm is pulled down behind, loaded and ready. */

const DARK = '#6f4826';
const PIVOT: Point = [0, 0.82, 0.12];
const TIP: Point = [0, 1.5, -1.08];

function catapult(detail: Detail): Part {
  const part = new Part();
  heap(part, [1.36, 0.06, 1.38], EARTH, detail);
  for (const side of [-1, 1]) {
    const x = side * 0.5;
    part.add('wood', rounded([0.17, 0.22, 2.4], 0.03, detail), {
      at: [x, 0.52, 0],
      colour: OAK,
      vary: 0.05,
    });
    for (const z of [-0.82, 0.82]) cartWheel(part, [side * 0.78, 0.4, z], 0.4, detail);
    // The frame that stops the arm, with a brace in front and behind.
    beam(part, [x, 0.6, 0.42], [x, 2.02, 0.42], 0.15, OAK);
    beam(part, [x, 0.62, -0.4], [x, 1.72, 0.36], 0.1, DARK);
    beam(part, [x, 0.62, 1.08], [x, 1.62, 0.46], 0.1, DARK);
    if (detail === 2) continue;
    for (const [y, z] of [
      [0.52, 1.17],
      [0.52, -1.17],
    ] as const)
      part.add('metal', rounded([0.2, 0.25, 0.07], 0.012, detail), { at: [x, y, z], colour: IRON });
    part.add('metal', rounded([0.18, 0.07, 0.18], 0.012, detail), {
      at: [x, 1.5, 0.42],
      colour: IRON,
    });
    bolts(
      part,
      [0.62, 1.72, 1.88].map((y): Point => [side * 0.58, y, 0.42]),
      0.024,
      detail,
    );
  }
  for (const z of [-0.82, 0.82])
    bar(part, 'wood', [-0.86, 0.4, z], [0.86, 0.4, z], 0.055, DARK, detail);
  for (const z of [-1.02, 1.02])
    part.add('wood', rounded([1.0, 0.16, 0.14], 0.02, detail), { at: [0, 0.52, z], colour: DARK });
  // A padded bar that the arm slams into.
  part.add('wood', rounded([1.24, 0.17, 0.17], 0.025, detail), {
    at: [0, 1.98, 0.42],
    colour: OAK,
  });
  part.add('cloth', new CylinderGeometry(0.135, 0.135, 0.5, pick(detail, 18, 10, 6)), {
    at: [0, 1.98, 0.42],
    turn: [0, 0, Math.PI / 2],
    colour: '#a8492f',
  });
  if (detail < 2)
    for (const x of [-0.2, 0, 0.2])
      part.add('cloth', new CylinderGeometry(0.145, 0.145, 0.035, pick(detail, 18, 10, 6)), {
        at: [x, 1.98, 0.42],
        turn: [0, 0, Math.PI / 2],
        colour: '#d9c08a',
      });
  // Twisted rope between the beams gives the arm its spring.
  part.add('cloth', new CylinderGeometry(0.13, 0.13, 0.86, pick(detail, 18, 10, 6)), {
    at: [0, PIVOT[1], PIVOT[2]],
    turn: [0, 0, Math.PI / 2],
    colour: '#a98d58',
  });
  for (const side of [-1, 1])
    part.add('wood', rounded([0.13, 0.42, 0.42], 0.03, detail), {
      at: [side * 0.5, 0.78, PIVOT[2]],
      colour: DARK,
    });
  if (detail < 2)
    for (let turn = 0; turn < pick(detail, 9, 5, 0); turn++) {
      const x = -0.38 + (turn / pick(detail, 8, 4, 1)) * 0.76;
      if (Math.abs(x) > 0.07)
        part.add('cloth', new CylinderGeometry(0.15, 0.15, 0.042, 14), {
          at: [x, PIVOT[1], PIVOT[2]],
          turn: [0, 0, Math.PI / 2],
          colour: '#d1b577',
        });
    }
  beam(part, PIVOT, TIP, 0.14, '#a37444', 0);
  // The cup at the end of the arm, with its stone.
  const cup: Point = [0, TIP[1] + 0.08, TIP[2] - 0.08];
  part.add(
    'wood',
    lathe(
      [
        [0, 0],
        [0.17, 0.02],
        [0.28, 0.12],
        [0.31, 0.25],
        [0.31, 0.25],
        [0.27, 0.25],
        [0.23, 0.13],
        [0, 0.06],
      ],
      pick(detail, 24, 13, 7),
    ),
    { at: [cup[0], cup[1] - 0.08, cup[2]], colour: DARK },
  );
  const stone = () =>
    faceted(new SphereGeometry(0.23, pick(detail, 11, 8, 5), pick(detail, 8, 6, 4)));
  part.add('matte', stone(), { at: [0, cup[1] + 0.2, cup[2]], colour: '#a59c89', vary: 0.05 });
  // More stones, stacked beside it.
  for (const [x, y, z] of [
    [1.06, 0.2, 0.18],
    [1.06, 0.2, -0.22],
    [1.08, 0.52, -0.02],
  ] as const)
    part.add('matte', stone(), {
      at: [x, y, z],
      turn: [x * 3, z * 9, 0],
      size: 0.95,
      colour: '#948b7a',
      vary: 0.09,
    });
  // The winch that pulls the arm down.
  part.add('wood', new CylinderGeometry(0.09, 0.09, 1.3, pick(detail, 14, 8, 5)), {
    at: [0, 0.72, -0.98],
    turn: [0, 0, Math.PI / 2],
    colour: '#a37444',
  });
  if (detail === 2) return part;
  for (const side of [-1, 1])
    for (const angle of [0.4, 0.4 + Math.PI / 2]) {
      const [up, out] = [Math.cos(angle) * 0.24, Math.sin(angle) * 0.24];
      bar(
        part,
        'wood',
        [side * 0.63, 0.72 - up, -0.98 - out],
        [side * 0.63, 0.72 + up, -0.98 + out],
        0.022,
        DARK,
        detail,
      );
    }
  for (const x of [-0.06, 0.06])
    rope(
      part,
      [
        [x, 0.76, -1.06],
        [x, 1.05, -1.0],
        [x, 1.35, -0.92],
      ],
      0.02,
      detail,
    );
  coil(part, [-1.12, 0.03, 0.05], 0.19, 0.026, detail);
  return part;
}

export default {
  build: (detail) => ({ static: catapult(detail) }),
  shading: 0.4,
} satisfies ModelSource;
