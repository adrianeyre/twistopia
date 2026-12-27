import { cutout } from '../kit/buildings.ts';
import { star } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { globe, hoop } from '../kit/coasters.ts';
import { bar, rounded, tube } from '../kit/fairground.ts';
import { rock } from '../kit/landscape.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { sweep } from '../kit/plants.ts';

/**
 * A slingshot as tall as a house. It stands over the launch, which runs along -Z with its rails
 * 1 m up. Two bands stretch back from the tips of the fork to a pouch beside the track.
 */
const [WOOD, DARK, PALE, GOLD, VIOLET, BAND] = [
  '#a8693a',
  '#6f4023',
  '#e3b57c',
  '#f2b93b',
  '#5b3fc4',
  '#ff7a3a',
];
const FRONT = -5.6;

/** One side of the fork: a leg that leans in over the track, then an arm that spreads out. */
const fork = (side: number): Point[] => [
  [side * 3.5, -0.2, FRONT],
  [side * 3.3, 2.4, FRONT],
  [side * 2.9, 5.0, FRONT],
  [side * 2.6, 7.0, FRONT],
  [side * 3.1, 9.3, FRONT],
  [side * 3.7, 11.6, FRONT],
  [side * 3.82, 13.9, FRONT],
];

function build(detail: Detail): Part {
  const part = new Part();
  part.box('matte', [8.7, 0.1, 16.6], { at: [0, 0.01, 0], colour: '#6a62a0' }, 2);
  const [rows, sides] = [pick(detail, 34, 16, 7), pick(detail, 20, 11, 6)];
  const grain = (x: number, y: number, z: number): string =>
    Math.sin(Math.atan2(z - FRONT, Math.abs(x) - 3.2) * 9 + y * 0.9) > 0.55 ? DARK : WOOD;
  for (const side of [-1, 1]) {
    part.add(
      'wood',
      sweep({
        path: fork(side),
        rows,
        sides,
        radius: (along, at) =>
          (0.9 - along * 0.34) * (1 + 0.05 * Math.sin((at / sides) * Math.PI * 10 + along * 9)),
      }),
      { colour: grain },
    );
    const tip: Point = [side * 3.83, 13.95, FRONT];
    // The sawn end of each arm, with a light on top.
    part.add('wood', globe(detail, 22), { at: tip, size: [0.55, 0.16, 0.55], colour: PALE });
    part.add('bulb', globe(detail, 18), {
      at: [tip[0], tip[1] + 0.42, FRONT],
      size: 0.36,
      colour: '#ffe28a',
    });
    // Cord binds the band to the arm.
    const turns = pick(detail, 9, 5, 2);
    for (let turn = 0; turn < turns; turn++) {
      const y = 12.0 + (turn / turns) * 1.35;
      part.add('cloth', hoop(0.58, 0.09, detail, 26), {
        at: [side * (3.73 + (y - 12) * 0.05), y, FRONT],
        turn: [Math.PI / 2, 0, 0],
        colour: turn % 2 ? '#f6e3b8' : VIOLET,
      });
    }
    // The band, thick at the ends and thin where it is stretched, in two strands.
    for (const strand of [-1, 1]) {
      part.add(
        'gloss',
        sweep({
          path: [
            [side * 3.8, 12.75 + strand * 0.3, FRONT + 0.5],
            [side * 3.4, 9.5 + strand * 0.22, -2.0],
            [side * 2.85, 6.0 + strand * 0.16, 2.6],
            [side * 2.6, 2.75 + strand * 0.12, 7.0],
          ],
          rows: pick(detail, 26, 12, 5),
          sides: pick(detail, 10, 6, 4),
          radius: (along) => 0.2 - Math.sin(along * Math.PI) * 0.085,
        }),
        { colour: strand > 0 ? BAND : GOLD },
      );
    }
    // Half of the pouch, on a post that holds it back until the launch.
    part.add('cloth', rounded([0.2, 1.25, 1.7], 0.09, detail), {
      at: [side * 2.36, 2.7, 7.3],
      turn: [0, 0, side * 0.08],
      colour: '#7a4a2c',
    });
    part.add('metal', rounded([0.5, 2.3, 0.5], 0.08, detail), {
      at: [side * 2.72, 1.15, 7.5],
      colour: VIOLET,
    });
    part.add('metal', rounded([0.6, 0.3, 0.9], 0.08, detail), {
      at: [side * 2.62, 2.7, 7.5],
      colour: GOLD,
    });
    if (detail < 2) {
      for (let stitch = 0; stitch < 8; stitch++) {
        for (const y of [2.2, 3.2]) {
          part.add('cloth', rounded([0.05, 0.05, 0.12], 0.02, detail), {
            at: [side * 2.24, y, 6.62 + stitch * 0.19],
            colour: '#f6e3b8',
          });
        }
      }
      part.add('glow', cutout(star(5, 0.4, 0.17), 0.05, detail), {
        at: [side * 2.23, 2.72, 7.3],
        turn: [0, (-side * Math.PI) / 2, 0],
        colour: '#ffe28a',
      });
    }
    // Bulbs climb the front and back of each arm.
    const lights = pick(detail, 15, 8, 0);
    for (let light = 0; light < lights; light++) {
      const share = light / Math.max(1, lights - 1);
      const y = 1 + share * 10.4;
      const path = fork(side);
      const at = path.findIndex((point) => point[1] >= y);
      const [low, high] = [path[at - 1] as Point, path[at] as Point];
      const x = low[0] + ((high[0] - low[0]) * (y - low[1])) / (high[1] - low[1]);
      for (const facing of [-1, 1]) {
        part.add('bulb', globe(detail === 0 ? 1 : detail, 10), {
          at: [x, y, FRONT + facing * (0.92 - share * 0.3)],
          size: 0.11,
          colour: '#ffe28a',
        });
      }
    }
    for (const [z, size] of [
      [-6.9, 0.4],
      [-4.3, 0.42],
      [-3.4, 0.3],
    ] as const) {
      rock(part, [side * 3.85, 0.1, z], size, detail, ['#6b62a4', '#9087cc']);
    }
  }
  // The crotch of the fork joins both arms, high over the riders.
  part.add(
    'wood',
    sweep({
      path: [
        [-2.8, 5.6, FRONT],
        [-1.5, 6.35, FRONT],
        [0, 6.6, FRONT],
        [1.5, 6.35, FRONT],
        [2.8, 5.6, FRONT],
      ],
      rows: pick(detail, 22, 11, 5),
      sides,
      radius: (along) => 0.78 + Math.abs(along - 0.5) * 0.5,
    }),
    { colour: (_x, y) => (Math.sin(y * 7) > 0.6 ? DARK : WOOD) },
  );
  for (const facing of [-1, 1]) {
    // The new star itself, on both sides of the fork.
    const badge = new Part();
    badge.add('gold', cutout(star(8, 1.45, 0.72), 0.16, detail), { colour: GOLD });
    badge.add('glow', cutout(star(8, 1.05, 0.5), 0.16, detail), {
      at: [0, 0, 0.08],
      colour: '#fff1c4',
    });
    badge.add('bulb', globe(detail, 18), { at: [0, 0, 0.28], size: 0.32, colour: '#ffd36b' });
    part.join(badge, {
      at: [0, 6.7, FRONT + facing * 0.72],
      turn: [0, facing > 0 ? 0 : Math.PI, 0],
    });
  }
  if (detail === 2) return part;
  // Lights along the launch, quicker and quicker towards the front.
  for (const side of [-1, 1]) {
    for (let mark = 0; mark < 9; mark++) {
      const z = 6 - (mark / 8) ** 0.8 * 13;
      part.add('gloss', rounded([0.3, 0.42, 0.3], 0.05, detail), {
        at: [side * 2.0, 0.24, z],
        colour: VIOLET,
      });
      part.add('glow', rounded([0.32, 0.1, 0.32], 0.04, detail), {
        at: [side * 2.0, 0.5, z],
        colour: '#ffb81f',
      });
    }
  }
  part.add(
    'gold',
    tube(
      [
        [-1.7, 7.15, FRONT],
        [0, 7.5, FRONT],
        [1.7, 7.15, FRONT],
      ],
      0.08,
      detail,
    ),
    { colour: GOLD },
  );
  bar(part, 'gold', [0, 7.4, FRONT], [0, 8.6, FRONT], 0.07, GOLD, detail);
  part.add('gold', cutout(star(5, 0.62, 0.26), 0.12, detail), {
    at: [0, 9.0, FRONT - 0.06],
    colour: GOLD,
  });
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.55,
} satisfies ModelSource;
