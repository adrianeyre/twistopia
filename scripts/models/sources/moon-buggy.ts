import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { bar, lathe, rounded, sheet } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { faceted } from '../kit/scenery.ts';
import { TURN, buttons, making } from '../kit/shows.ts';
import type { Flat, Point } from '../kit/shows.ts';
import { MOON_DUST, heap, rubble } from '../kit/zones.ts';

/** Six metres by three. The buggy looks towards +X. */

const [WHITE, DARK, ORANGE, STEEL] = ['#eceff5', '#3a4156', '#ff7a35', '#a8afbf'];
const WHEEL = 0.46;
const AXLES = [-1.18, 1.18];
const TRACK = 0.86;

/** A springy wheel of woven wire, with chevrons for grip. Its axle lies along Z. */
const wheel = (detail: Detail): Part =>
  making((part) => {
    const sides = pick(detail, 30, 16, 9);
    const turn: Point = [Math.PI / 2, 0, 0];
    part.add(
      'metal',
      lathe(
        [
          [WHEEL * 0.7, -0.17],
          [WHEEL * 0.95, -0.15],
          [WHEEL, 0],
          [WHEEL * 0.95, 0.15],
          [WHEEL * 0.7, 0.17],
        ],
        sides,
      ),
      { turn, colour: '#7f8799' },
    );
    const hub: Flat[] = [
      [0.0, -0.13],
      [WHEEL * 0.72, -0.16],
      [WHEEL * 0.72, 0.16],
      [0.0, 0.13],
    ];
    part.add('gloss', lathe(hub, sides), { turn, colour: WHITE });
    part.add('gloss', new CylinderGeometry(0.1, 0.1, 0.34, pick(detail, 16, 9, 5)), {
      turn,
      colour: ORANGE,
    });
    if (detail === 2) return;
    const cleats = pick(detail, 20, 10, 0);
    for (let index = 0; index < cleats; index++) {
      const angle = (index / cleats) * TURN;
      for (const side of [-1, 1])
        part.box('metal', [0.05, 0.03, 0.17], {
          at: [Math.sin(angle) * WHEEL, Math.cos(angle) * WHEEL, side * 0.07],
          turn: [0, 0, -angle],
          colour: DARK,
        });
    }
    if (detail === 0)
      for (let hole = 0; hole < 6; hole++)
        for (const side of [-1, 1]) {
          const angle = (hole / 6) * TURN;
          part.add('metal', new SphereGeometry(0.045, 9, 6), {
            at: [Math.sin(angle) * 0.21, Math.cos(angle) * 0.21, side * 0.145],
            size: [1, 1, 0.35],
            colour: DARK,
          });
        }
  });

/** The mudguard over a wheel. */
function guard(part: Part, x: number, z: number, detail: Detail): void {
  const at =
    (radius: number) =>
    (u: number, v: number): Point => {
      const angle = -1.05 + v * 2.1;
      return [x + Math.sin(angle) * radius, WHEEL + Math.cos(angle) * radius, z + (u - 0.5) * 0.42];
    };
  const [across, along] = [pick(detail, 2, 1, 1), pick(detail, 14, 7, 4)];
  part.add('gloss', sheet(across, along, at(0.6), false), { colour: ORANGE });
  part.add('gloss', sheet(across, along, at(0.57), true), { colour: '#b9511d' });
}

function buggy(detail: Detail): Part {
  const part = new Part();
  part.add('gloss', rounded([3.0, 0.12, 1.0], 0.05, detail), {
    at: [0, 0.62, 0],
    colour: '#5b6278',
  });
  for (const side of [-1, 1]) {
    bar(part, 'metal', [-1.55, 0.56, side * 0.46], [1.55, 0.56, side * 0.46], 0.05, STEEL, detail);
    for (const x of AXLES) {
      part.join(wheel(detail), { at: [x, WHEEL, side * TRACK] });
      guard(part, x, side * TRACK, detail);
      bar(part, 'metal', [x, WHEEL, 0], [x, WHEEL, side * TRACK], 0.045, DARK, detail);
      if (detail === 2) continue;
      for (const lean of [-0.24, 0.24])
        bar(
          part,
          'metal',
          [x + lean, 0.6, side * 0.42],
          [x, WHEEL, side * 0.66],
          0.025,
          STEEL,
          detail,
        );
      // What holds the mudguard on.
      bar(part, 'metal', [x, 0.64, side * 0.45], [x, 1.03, side * 0.7], 0.022, STEEL, detail);
    }
  }
  // Two webbed seats, side by side.
  for (const side of [-1, 1]) {
    const z = side * 0.27;
    part.add('gloss', rounded([0.5, 0.11, 0.46], 0.04, detail), {
      at: [-0.12, 0.92, z],
      colour: WHITE,
    });
    part.add('gloss', rounded([0.1, 0.68, 0.46], 0.04, detail), {
      at: [-0.41, 1.25, z],
      turn: [0, 0, 0.16],
      colour: WHITE,
    });
    if (detail === 2) continue;
    for (const x of [-0.32, 0.08])
      bar(part, 'metal', [x, 0.66, z], [x, 0.9, z], 0.03, STEEL, detail);
    for (const y of [1.1, 1.26, 1.42])
      part.add('gloss', rounded([0.02, 0.07, 0.36], 0.008, detail), {
        at: [-0.352 - (y - 1.25) * 0.16, y, z],
        turn: [0, 0, 0.16],
        colour: ORANGE,
      });
  }
  // The control panel, with a stick between the seats to steer by.
  part.add('gloss', rounded([0.22, 0.46, 0.62], 0.05, detail), {
    at: [0.66, 0.9, 0],
    colour: WHITE,
  });
  if (detail < 2) {
    const panel = making((face) => {
      face.add('gloss', rounded([0.62, 0.34, 0.08], 0.03, detail), { colour: DARK });
      face.box('glow', [0.26, 0.2, 0.02], { at: [-0.13, 0.02, 0.036], colour: '#46dcff' });
      face.box('glow', [0.14, 0.02, 0.02], { at: [-0.15, 0.05, 0.041], colour: '#eafcff' });
      face.box('glow', [0.18, 0.02, 0.02], { at: [-0.13, 0, 0.041], colour: '#eafcff' });
      buttons(face, [0.16, 0.02, 0.045], [3, 3], 0.075, ['#ff5a4d', '#ffc23c', '#5ee07c'], detail);
    });
    part.join(panel, { at: [0.55, 1.2, 0], turn: [0, -Math.PI / 2, 0] });
    bar(part, 'metal', [0.3, 0.68, 0], [0.24, 1.02, 0], 0.02, STEEL, detail);
    part.add('gloss', new SphereGeometry(0.05, 12, 8), { at: [0.235, 1.05, 0], colour: ORANGE });
  }
  // The dish on its mast at the front, which talks to home.
  bar(part, 'metal', [1.22, 0.66, 0.26], [1.22, 1.9, 0.26], 0.03, STEEL, detail);
  const bowl: Flat[] = [
    [0, 0],
    [0.2, 0.03],
    [0.34, 0.1],
    [0.42, 0.19],
  ];
  const dish = making((face) => {
    const sides = pick(detail, 30, 16, 9);
    face.add('gloss', lathe(bowl, sides), { colour: '#c4cad8' });
    face.add(
      'gloss',
      lathe(
        [...bowl].reverse().map(([x, y]): Flat => [x, y + pick(detail, 0.015, 0.02, 0.04)]),
        sides,
      ),
      {
        colour: WHITE,
      },
    );
    face.add('gloss', new TorusGeometry(0.42, 0.016, pick(detail, 6, 4, 3), sides), {
      at: [0, 0.196, 0],
      turn: [Math.PI / 2, 0, 0],
      colour: ORANGE,
    });
    bar(face, 'metal', [0, 0, 0], [0, 0.34, 0], 0.014, STEEL, detail);
    face.add('glow', new SphereGeometry(0.035, 10, 7), { at: [0, 0.36, 0], colour: '#ff5a4d' });
  });
  part.join(dish, { at: [1.22, 1.9, 0.26], turn: [0.25, 0, -0.75] });
  // Lamps at the front, and boxes of samples at the back.
  for (const side of [-1, 1]) {
    part.add('metal', new CylinderGeometry(0.1, 0.08, 0.1, pick(detail, 18, 10, 6)), {
      at: [1.54, 0.72, side * 0.34],
      turn: [0, 0, -Math.PI / 2],
      colour: DARK,
    });
    part.add('bulb', new SphereGeometry(0.082, pick(detail, 14, 8, 5), pick(detail, 9, 6, 4)), {
      at: [1.585, 0.72, side * 0.34],
      size: [0.4, 1, 1],
      colour: '#eafcff',
    });
  }
  part.add('gloss', rounded([0.62, 0.4, 0.42], 0.04, detail), {
    at: [-1.08, 0.88, -0.22],
    colour: ORANGE,
  });
  part.add('metal', rounded([0.56, 0.3, 0.38], 0.03, detail), {
    at: [-1.1, 0.83, 0.24],
    colour: '#c9ced8',
  });
  if (detail === 2) return part;
  for (const x of [-1.24, -0.92])
    part.box('metal', [0.05, 0.42, 0.44], { at: [x, 0.88, -0.22], colour: DARK });
  for (const [index, [x, z]] of (
    [
      [-1.24, 0.16],
      [-1.02, 0.2],
      [-1.14, 0.33],
      [-0.94, 0.33],
    ] as const
  ).entries())
    part.add('matte', faceted(new SphereGeometry(0.105, 7, 5)), {
      at: [x, 1.0, z],
      turn: [index, index * 2, 0],
      colour: ['#8f7bd8', '#a8a3ba', '#5fc7b8', '#bdb8cc'][index] as string,
    });
  // A shovel, strapped to the side.
  bar(part, 'gloss', [-0.85, 0.72, -0.53], [0.55, 0.74, -0.53], 0.02, '#ffc23c', detail);
  part.add('metal', rounded([0.26, 0.2, 0.03], 0.012, detail), {
    at: [0.66, 0.74, -0.53],
    colour: '#c9ced8',
  });
  return part;
}

function scene(detail: Detail): Part {
  const part = new Part();
  heap(part, [2.75, 0.07, 1.42], MOON_DUST, detail);
  part.join(buggy(detail), { at: [0.1, 0.03, 0], turn: [0, 0.08, 0] });
  rubble(
    part,
    [
      [2.3, 0.7, 0.15],
      [2.5, 0.42, 0.08],
      [-2.2, -0.2, 0.12],
      [0.3, -1.22, 0.09],
      [2.1, -0.86, 0.1],
    ],
    ['#8d88a2', '#a8a3ba'],
    detail,
  );
  return part;
}

export default {
  build: (detail) => ({ static: scene(detail) }),
  shading: 0.4,
} satisfies ModelSource;
