import { IcosahedronGeometry, SphereGeometry } from 'three';
import type { Point } from '../kit/coaster.ts';
import { bar, tube } from '../kit/fairground.ts';
import { planet, rough } from '../kit/indoor.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/** A giant planet with rings of ice and rock, three moons, and dust turning slowly under it. */
function scene(detail: Detail): Part {
  const part = new Part();
  const middle: Point = [0, 5.9, 0];
  planet(
    part,
    middle,
    2.15,
    {
      bands: ['#d8703a', '#ffb46a', '#b9482f', '#ffd9a0', '#e88a4a', '#8f3a4a'],
      ring: ['#c9a8ff', '#8f7be8', '#e6d8ff'],
      tilt: [0.32, 0, 0.42],
    },
    detail,
  );
  bar(part, 'metal', [0, 0, 0], [0, 4.1, 0], 0.16, '#1a1f45', detail);
  // Rocks among the rings.
  const [ct, st] = [Math.cos(0.42), Math.sin(0.42)];
  for (let index = 0; index < pick(detail, 60, 30, 8); index++) {
    const angle = index * 2.39996;
    const reach = 2.95 + rough(index, 1) * 0.95;
    const [x, z] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
    part.add('glow', new IcosahedronGeometry(0.06 + rough(index, 2) * 0.12, 0), {
      at: [x * ct, middle[1] + x * st - z * 0.3, z * 0.93],
      turn: [index, index * 2, 0],
      colour: index % 3 ? '#a892f0' : '#fff2d8',
    });
  }
  // Dust in a slow spiral, up from the floor.
  for (let arm = 0; arm < 4; arm++) {
    const path = Array.from({ length: 11 }, (_, step): Point => {
      const angle = arm * (Math.PI / 2) + step * 0.36;
      const reach = 3.6 - step * 0.31;
      return [Math.cos(angle) * reach, 0.12 + (step / 10) ** 2 * 2.3, Math.sin(angle) * reach];
    });
    part.add('glow', tube(path, arm % 2 ? 0.1 : 0.15, detail), {
      colour: ['#4a5bd0', '#8a5be0', '#3f8fd8', '#b57bff'][arm] as string,
    });
    for (let mote = 0; mote < pick(detail, 16, 8, 0); mote++) {
      const [x, y, z] = path[mote % 11] as Point;
      part.add('bulb', new SphereGeometry(0.045 + rough(mote, arm) * 0.05, 7, 5), {
        at: [
          x + (rough(mote, arm + 3) - 0.5) * 0.8,
          y + rough(mote, arm + 5) * 0.8,
          z + (rough(mote, arm + 7) - 0.5) * 0.8,
        ],
        colour: '#eaf4ff',
      });
    }
  }
  const moons: readonly (readonly [Point, number, readonly string[]])[] = [
    [[2.7, 2.6, 2.2], 0.62, ['#5fc7ff', '#c9f0ff', '#3f8fd8']],
    [[-2.8, 3.4, 1.9], 0.46, ['#7de8b8', '#d8ffe9', '#44b88a']],
    [[-1.7, 8.2, -2.2], 0.4, ['#f3e6c8', '#cbb894']],
  ];
  for (const [at, radius, bands] of moons) {
    planet(part, at, radius, { bands }, detail);
    if (at[1] < 5)
      bar(part, 'metal', [at[0], 0, at[2]], [at[0], at[1], at[2]], 0.05, '#1a1f45', detail);
    else bar(part, 'metal', middle, at, 0.04, '#1a1f45', detail);
  }
  return part;
}

export default {
  build: (detail) => ({ static: scene(detail) }),
  shading: 0.35,
} satisfies ModelSource;
