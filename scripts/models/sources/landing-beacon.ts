import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { bar, lathe, rounded } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { around, polar } from '../kit/round.ts';
import { bolts } from '../kit/zones.ts';

const [WHITE, DARK, ORANGE] = ['#eceff5', '#3a4156', '#ff7a35'];

function beacon(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 26, 14, 7);
  part.add('metal', new CylinderGeometry(0.36, 0.42, 0.1, sides), {
    at: [0, 0.05, 0],
    colour: DARK,
  });
  // Three splayed legs with round feet, which lift the mast off the ground.
  around(3, (angle) => {
    bar(part, 'gloss', polar(angle, 0.13, 0.92), polar(angle, 0.44, 0.1), 0.038, WHITE, detail);
    part.add('metal', new CylinderGeometry(0.1, 0.12, 0.07, pick(detail, 14, 8, 5)), {
      at: polar(angle, 0.45, 0.085),
      colour: '#7c8498',
    });
    if (detail < 2)
      bar(part, 'metal', polar(angle, 0.05, 0.4), polar(angle, 0.3, 0.46), 0.02, '#8d939d', detail);
  });
  part.add(
    'gloss',
    lathe(
      [
        [0.05, 0.1],
        [0.06, 0.6],
        [0.15, 0.8],
        [0.15, 1],
        [0.085, 1.14],
        [0.065, 2.6],
        [0.075, 2.72],
        [0.24, 2.86],
        [0.27, 2.92],
        [0, 2.94],
      ],
      sides,
    ),
    { colour: WHITE },
  );
  for (const [y, radius] of [
    [1.5, 0.083],
    [2.1, 0.077],
  ] as const)
    part.add('gloss', new CylinderGeometry(radius, radius + 0.004, 0.2, sides, 1, detail === 2), {
      at: [0, y, 0],
      colour: ORANGE,
    });
  // The lamp: a bright dome in a cage, with a cap on it.
  part.add(
    'glow',
    lathe(
      [
        [0.16, 2.93],
        [0.205, 3.04],
        [0.205, 3.22],
        [0.15, 3.36],
        [0, 3.4],
      ],
      sides,
    ),
    { colour: '#2cc6f5' },
  );
  part.add(
    'gloss',
    lathe(
      [
        [0, 3.38],
        [0.27, 3.39],
        [0.28, 3.43],
        [0.12, 3.52],
        [0, 3.54],
      ],
      sides,
    ),
    { colour: ORANGE },
  );
  if (detail === 2) return part;
  around(6, (angle) =>
    bar(part, 'metal', polar(angle, 0.245, 2.9), polar(angle, 0.245, 3.4), 0.014, DARK, detail),
  );
  part.add('metal', new TorusGeometry(0.245, 0.014, 6, sides), {
    at: [0, 3.14, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: DARK,
  });
  // A small dish and a control box half-way up.
  bar(part, 'metal', [0, 2.42, 0], [0.2, 2.5, 0.06], 0.016, '#8d939d', detail);
  for (const inside of [false, true])
    part.add(
      'gloss',
      lathe(
        (
          [
            [0, 0],
            [0.08, 0.012],
            [0.14, 0.045],
            [0.17, 0.09],
          ] as const
        ).map(([radius, y]) => [inside ? -radius : radius, y] as const),
        pick(detail, 20, 12, 6),
      ),
      { at: [0.22, 2.5, 0.07], turn: [0.6, 0, -0.9], colour: inside ? '#d9deea' : WHITE },
    );
  part.add('gloss', rounded([0.2, 0.26, 0.12], 0.02, detail), {
    at: [0, 1.24, 0.13],
    colour: '#5b6278',
  });
  part.add('glow', rounded([0.13, 0.08, 0.02], 0.006, detail), {
    at: [0, 1.3, 0.19],
    colour: '#46dcff',
  });
  for (const [index, colour] of ['#ff5a4d', '#ffc23c', '#5ee07c'].entries())
    part.add('glow', new SphereGeometry(0.014, 8, 6), {
      at: [-0.045 + index * 0.045, 1.2, 0.192],
      colour,
    });
  bar(part, 'metal', [0, 3.52, 0], [0, 3.72, 0], 0.012, '#c9ced8', detail);
  part.add('glow', new SphereGeometry(0.032, 10, 7), { at: [0, 3.74, 0], colour: '#ff5a4d' });
  const places: [number, number, number][] = [];
  around(6, (angle) => places.push(polar(angle, 0.3, 0.1)), 0.5);
  bolts(part, places, 0.022, detail);
  return part;
}

export default {
  build: (detail) => ({ static: beacon(detail) }),
  shading: 0.4,
} satisfies ModelSource;
