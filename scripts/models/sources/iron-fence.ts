import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, lathe } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';

const IRON = '#1f3a33';
/** Eleven bars for each 1.5 m, so that the rhythm carries on past the ends. */
const COUNT = 22;
const PITCH = 3 / COUNT;
const POSTS = [5, 16];
const [FOOT, LOWER, UPPER] = [0.13, 0.76, 0.89];

/** Two spirals joined by a slanting stem, like a letter S that fills the gap between two bars. */
function scroll(hand: number, detail: Detail) {
  const [wide, tall] = [0.05, 0.13];
  const half = Array.from({ length: 12 }, (_, index) => {
    const curl = index / 11;
    const angle = curl * Math.PI * 1.9;
    const size = wide * (1 - curl * 0.68);
    return [-Math.cos(angle) * size, tall + Math.sin(angle) * size] as const;
  });
  return sweep({
    path: [
      ...half.map(([x, y]) => [-x * hand, -y, 0] as const).reverse(),
      ...half.map(([x, y]) => [x * hand, y, 0] as const),
    ],
    rows: pick(detail, 34, 14, 0),
    sides: pick(detail, 4, 3, 0),
    radius: () => 0.008,
  });
}

function fence(detail: Detail): Part {
  const part = new Part();
  for (const y of detail === 2 ? [FOOT, UPPER] : [FOOT, LOWER, UPPER]) {
    part.box(
      'metal',
      [3, 0.028, detail === 2 ? 0.03 : 0.034],
      { at: [0, y, 0], colour: IRON },
      pick(detail, 0.3, 0.75, 5),
    );
  }
  for (let index = 0; index < COUNT; index++) {
    const x = -1.5 + (index + 0.5) * PITCH;
    if (POSTS.includes(index)) continue;
    part.add('metal', new CylinderGeometry(0.0105, 0.0105, 0.95, pick(detail, 7, 4, 3), 1, true), {
      at: [x, 0.525, 0],
      colour: IRON,
    });
    part.add(
      'gold',
      detail === 2
        ? new CylinderGeometry(0, 0.026, 0.12, 3, 1, true)
        : lathe(
            detail === 0
              ? [
                  [0.011, 0],
                  [0.02, 0.006],
                  [0.012, 0.018],
                  [0.026, 0.045],
                  [0, 0.125],
                ]
              : [
                  [0.011, 0],
                  [0.026, 0.042],
                  [0, 0.125],
                ],
            pick(detail, 8, 4, 0),
          ),
      { at: [x, detail === 2 ? 1.04 : 0.985, 0], size: [1, 1, 0.7], colour: PAINT.gold },
    );
  }
  for (const index of POSTS) {
    const x = -1.5 + (index + 0.5) * PITCH;
    part.box('metal', [0.062, 1.04, 0.062], { at: [x, 0.52, 0], colour: IRON }, 0.3);
    if (detail === 2) continue;
    part.box('metal', [0.12, 0.05, 0.12], { at: [x, 0.025, 0], colour: IRON });
    part.box('gold', [0.082, 0.022, 0.082], { at: [x, 1.045, 0], colour: PAINT.gold });
    part.add('gold', new SphereGeometry(0.05, pick(detail, 14, 7, 0), pick(detail, 10, 5, 0)), {
      at: [x, 1.1, 0],
      colour: PAINT.gold,
    });
  }
  if (detail === 2) return part;

  // Rings fill the band under the tips. Each end holds half a ring, and the next fence the rest.
  const radius = 0.048;
  for (let index = 0; index <= COUNT; index++) {
    const isEnd = index === 0 || index === COUNT;
    part.add(
      'gold',
      new TorusGeometry(
        radius,
        0.0075,
        pick(detail, 4, 3, 0),
        pick(detail, isEnd ? 7 : 14, isEnd ? 5 : 8, 0),
        isEnd ? Math.PI : Math.PI * 2,
      ),
      {
        at: [-1.5 + index * PITCH, (LOWER + UPPER) / 2, 0],
        turn: [0, 0, index === 0 ? -Math.PI / 2 : index === COUNT ? Math.PI / 2 : 0],
        colour: PAINT.gold,
      },
    );
  }
  // Scrolls sit in every other gap, except beside a post, each the mirror of the last.
  const curls = [scroll(1, detail), scroll(-1, detail)] as const;
  for (let index = 1; index < COUNT; index += 2) {
    if (POSTS.includes(index) || POSTS.includes(index - 1)) continue;
    part.add('metal', curls[index % 4 === 1 ? 0 : 1], {
      at: [-1.5 + index * PITCH, 0.45, 0],
      colour: IRON,
    });
  }
  return part;
}

export default {
  build: (detail) => ({ static: fence(detail) }),
  shading: 0.35,
} satisfies ModelSource;
