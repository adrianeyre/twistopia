import { CylinderGeometry, SphereGeometry } from 'three';
import { lathe, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { bolts } from '../kit/zones.ts';

/** Two posts for each length, so that the rhythm carries on into the next one. */
const POSTS = [-0.75, 0.75];
const BEAMS = [0.34, 0.6, 0.86];
const [WHITE, DARK, LIGHT] = ['#e9edf4', '#3a4156', '#0fb4ee'];

function fence(detail: Detail): Part {
  const part = new Part();
  part.add('gloss', rounded([3, 0.1, 0.2], 0.03, detail), { at: [0, 0.05, 0], colour: DARK });
  part.box('glow', [3, 0.02, 0.05], { at: [0, 0.105, 0], colour: '#2a86b8' }, 3);
  for (const y of BEAMS)
    part.add('glow', new CylinderGeometry(0.02, 0.02, 3, pick(detail, 9, 6, 4), 1, true), {
      at: [0, y, 0],
      turn: [0, 0, Math.PI / 2],
      colour: LIGHT,
    });
  const sides = pick(detail, 22, 12, 6);
  for (const x of POSTS) {
    part.add(
      'gloss',
      lathe(
        [
          [0.155, 0.08],
          [0.15, 0.14],
          [0.1, 0.22],
          [0.088, 0.5],
          [0.092, 0.98],
          [0.075, 1.04],
          [0, 1.06],
        ],
        sides,
      ),
      { at: [x, 0, 0], colour: WHITE },
    );
    part.add('glow', new SphereGeometry(0.075, sides, pick(detail, 10, 6, 4)), {
      at: [x, 1.1, 0],
      colour: '#4fd6fb',
    });
    if (detail === 2) continue;
    part.add(
      'gloss',
      lathe(
        [
          [0.108, 0.2],
          [0.118, 0.215],
          [0.106, 0.25],
        ],
        sides,
      ),
      {
        at: [x, 0, 0],
        colour: '#ff7a35',
      },
    );
    // The collars that each beam comes out of.
    for (const y of BEAMS) {
      part.add('metal', new CylinderGeometry(0.108, 0.108, 0.085, sides), {
        at: [x, y, 0],
        colour: '#69718a',
      });
      for (const side of [-1, 1])
        part.add(
          'metal',
          lathe(
            [
              [0.045, 0],
              [0.042, 0.05],
              [0.026, 0.06],
            ],
            pick(detail, 12, 7, 4),
          ),
          {
            at: [x + side * 0.095, y, 0],
            turn: [0, 0, (-side * Math.PI) / 2],
            colour: '#c9ced8',
          },
        );
    }
    for (const side of [-1, 1])
      part.add('gloss', rounded([0.05, 0.13, 0.02], 0.008, detail), {
        at: [x, 0.735, side * 0.093],
        colour: '#ff7a35',
      });
  }
  bolts(
    part,
    [-1.2, -0.3, 0.3, 1.2].flatMap((x) => [
      [x, 0.05, 0.1],
      [x, 0.05, -0.1],
    ]),
    0.018,
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: fence(detail) }),
  shading: 0.4,
} satisfies ModelSource;
