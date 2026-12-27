import type { Point } from '../kit/coaster.ts';
import { comet, rough } from '../kit/indoor.ts';
import { crystal } from '../kit/coaster.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { carve, egg, sculpt } from '../kit/sculpt.ts';

/** The heart of the comet: black rock over fire, split open down the middle for the train. */
function core(detail: Detail): Part {
  const part = new Part();
  const middle: Point = [0, 4.9, 0];
  const isClear = (x: number, y: number, _z: number, room = 0.62) =>
    Math.abs(x) < 2.05 + room && y < 4.75 + room;
  const way = (x: number, y: number) => Math.max(Math.abs(x) - 2.25, y - 4.95);
  const fire = carve(0.08, egg(middle, [3.55, 4.9, 2.25]), (x, y) => way(x, y));
  part.add(
    'glow',
    sculpt(
      fire,
      [-4.4, 0.02, -2.8],
      [4.4, 10.6, 2.8],
      pick(detail, 0.17, 0.28, 0.55),
      (x, y, z) => {
        const heat =
          Math.sin(x * 2.1 + y * 1.3) + Math.sin(y * 2.7 - z * 2.2) + Math.sin(z * 3.1 + x * 1.7);
        return heat > 1 ? '#ffe08a' : heat > -0.4 ? '#ff9a35' : '#ea4f22';
      },
    ),
  );
  comet(
    part,
    middle,
    [3.6, 5.0, 2.25],
    {
      fire: '#ffc45c',
      rocks: ['#1c1a2c', '#2d2848', '#141221', '#3a3156'],
      count: 230,
      rock: 0.62,
    },
    detail,
    isClear,
  );
  // Rubble at its foot, and crystals of ice that have not melted yet.
  for (let index = 0; index < pick(detail, 22, 14, 6); index++) {
    const side = index % 2 ? 1 : -1;
    const at: Point = [side * (2.75 + rough(index, 1) * 1.1), 0.1, (rough(index, 2) - 0.5) * 4.9];
    crystal(
      part,
      at,
      [(rough(index, 3) - 0.5) * 0.7, 0, -side * rough(index, 4) * 0.35],
      1.1 + rough(index, 5) * 1.3,
      0.2 + rough(index, 6) * 0.1,
      ['#9fe0ff', '#c9b2ff', '#e8f8ff'][index % 3] as string,
      'glow',
    );
  }
  // The arch over the train is hung with splinters of fire.
  for (let index = 0; index < pick(detail, 16, 10, 0); index++) {
    const angle = 0.35 + (index / 15) * 2.44;
    crystal(
      part,
      [Math.cos(angle) * 2.9, 4.5 + Math.sin(angle) * 1.15, index % 2 ? 2.1 : -2.1],
      [0, 0, angle - Math.PI / 2],
      0.8 + rough(index, 9) * 0.7,
      0.17,
      index % 3 ? '#ffb347' : '#fff0b8',
      'glow',
    );
  }
  return part;
}

export default {
  build: (detail) => ({ static: core(detail) }),
  shading: 0.35,
} satisfies ModelSource;
