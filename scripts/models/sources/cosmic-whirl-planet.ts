import { painted, skin, turned } from '../kit/boats.ts';
import { cutout } from '../kit/buildings.ts';
import { star } from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { bar, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { blob } from '../kit/round.ts';

/** A model of a ringed planet and its moons, on a brass stand. The track goes three quarters round. */
const [BRASS, NIGHT, CYAN, PINK, WHITE] = ['#e2b13c', '#23265c', '#8fdcff', '#ff7ad0', '#eef2fb'];
const MIDDLE = 9.4;
const SIZE = 4.5;
const BANDS = [
  '#6a4fd8',
  '#8a63ea',
  '#b08af2',
  '#f2b7dc',
  '#ffd9e8',
  '#f59ac9',
  '#b08af2',
  '#7a57e0',
  '#ffc7a8',
  '#ffe6d0',
  '#f2a0c0',
  '#8a63ea',
  '#5a43c4',
] as const;

/** A flat ring with grooves, seen from above and from below. */
function rings(part: Part, detail: Detail): void {
  const around = pick(detail, 120, 60, 26);
  for (const [from, to, colour] of [
    [5.55, 6.15, '#ffd9a0'],
    [6.2, 7.0, '#ffb3d9'],
    [7.12, 7.5, '#fff0d8'],
    [7.56, 8.2, '#a98af0'],
  ] as const) {
    const own: Flat[] = [
      [from, -0.05],
      [to, -0.05],
      [to, 0.05],
      [from, 0.05],
      [from, -0.05],
    ];
    const faces = new Part();
    own.slice(1).forEach((end, index) => {
      const start = own[index] as Flat;
      faces.add(
        'gloss',
        skin(
          around,
          1,
          (u, v) => {
            const angle = u * Math.PI * 2;
            const [r, y] = [start[0] + (end[0] - start[0]) * v, start[1] + (end[1] - start[1]) * v];
            return [Math.sin(angle) * r, y, Math.cos(angle) * r];
          },
          // Each face looks away from the middle of its own band.
          [0, index === 0 ? 50 : index === 2 ? -50 : 0, 0],
          index === 3,
        ),
        { colour },
      );
    });
    part.join(faces);
  }
  for (let index = 0; index < pick(detail, 34, 18, 0); index++) {
    const angle = index * 2.4;
    const reach = 5.7 + ((index * 0.618) % 1) * 2.4;
    const size = 0.07 + (index % 4) * 0.035;
    part.add(index % 5 ? 'matte' : 'glow', blob(1, 9), {
      at: [Math.sin(angle) * reach, 0.09, Math.cos(angle) * reach],
      size,
      colour: index % 5 ? '#d8ccff' : CYAN,
    });
  }
}

function moon(
  part: Part,
  at: Point,
  size: number,
  colours: readonly [string, string],
  detail: Detail,
) {
  part.add('gloss', blob(detail, 26), { at, size, colour: colours[0] });
  for (let index = 0; index < pick(detail, 9, 5, 0); index++) {
    const [angle, lift] = [index * 2.4, 0.9 - (index / 8) * 1.8];
    const flat = Math.sqrt(1 - Math.min(0.98, lift * lift));
    const own = size * (0.2 + 0.1 * Math.sin(index * 3));
    part.add('gloss', blob(detail, 12), {
      at: [
        at[0] + Math.sin(angle) * flat * size * 0.93,
        at[1] + lift * size * 0.93,
        at[2] + Math.cos(angle) * flat * size * 0.93,
      ],
      size: own * 0.9,
      colour: colours[1],
    });
  }
}

/** A little rocket on its way round, with a trail behind it. */
function rocket(part: Part, detail: Detail): void {
  const own = new Part();
  turned(
    own,
    [
      [
        PINK,
        [
          [0, 0],
          [0.2, 0],
          [0.3, 0.25],
        ],
      ],
      [
        WHITE,
        [
          [0.3, 0.25],
          [0.36, 0.7],
          [0.3, 1.2],
        ],
      ],
      [
        PINK,
        [
          [0.3, 1.2],
          [0.14, 1.65],
          [0, 1.8],
        ],
      ],
    ],
    pick(detail, 24, 12, 7),
  );
  own.add('glow', blob(detail, 12), {
    at: [0, 0.85, 0.32],
    size: [0.13, 0.13, 0.06],
    colour: CYAN,
  });
  own.add('glow', blob(detail, 12), {
    at: [0, -0.25, 0],
    size: [0.16, 0.4, 0.16],
    colour: '#ffc861',
  });
  for (let fin = 0; fin < 3; fin++) {
    const angle = (fin / 3) * Math.PI * 2;
    own.add('gloss', blob(detail, 10), {
      at: [Math.sin(angle) * 0.36, 0.18, Math.cos(angle) * 0.36],
      turn: [0, angle, 0],
      size: [0.04, 0.32, 0.2],
      colour: '#8a63ea',
    });
  }
  part.join(own, { at: [6.4, 12.7, 2.6], turn: [0.9, 0.3, 0.5], size: 1.15 });
  part.add(
    'glow',
    tube(
      Array.from({ length: 12 }, (_, index): Point => {
        const angle = 1.32 + index * 0.13;
        return [Math.sin(angle) * 7.0, 12.55 - index * 0.13, Math.cos(angle) * 7.0 + 0.6];
      }),
      0.045,
      detail,
    ),
    { colour: CYAN },
  );
}

function build(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 64, 32, 14);
  // The foot is a round of night sky, with stars let into it.
  turned(
    part,
    [
      [
        BRASS,
        [
          [8.2, 0],
          [8.2, 0.28],
          [7.9, 0.4],
        ],
      ],
      [
        NIGHT,
        [
          [7.9, 0.4],
          [3.2, 0.72],
        ],
      ],
      [
        BRASS,
        [
          [3.2, 0.72],
          [3.1, 1.0],
          [2.2, 1.25],
        ],
      ],
      [
        NIGHT,
        [
          [2.2, 1.25],
          [1.1, 1.8],
          [0.62, 2.7],
        ],
      ],
      [
        BRASS,
        [
          [0.62, 2.7],
          [0.5, 3.2],
          [0.5, 4.2],
          [0.95, 4.7],
          [1.3, 5.1],
        ],
      ],
    ],
    sides,
  );
  const shape = cutout(star(5, 0.34, 0.15), 0.06, detail);
  for (let index = 0; index < pick(detail, 34, 34, 12); index++) {
    const angle = index * 2.4;
    const reach = 3.7 + ((index * 0.618) % 1) * 3.8;
    part.add('glow', shape, {
      at: [Math.sin(angle) * reach, 0.42 + ((7.9 - reach) / 4.7) * 0.32, Math.cos(angle) * reach],
      turn: [-Math.PI / 2, 0, index],
      size: 0.55 + (index % 4) * 0.28,
      colour: [CYAN, WHITE, '#ffe27a', PINK][index % 4] as string,
    });
  }
  // The planet leans over, as real ones do.
  const planet = new Part();
  const [around, up] = [pick(detail, 72, 36, 16), pick(detail, 52, 26, 13)];
  planet.add(
    'gloss',
    painted(
      skin(
        around,
        up,
        (u, v) => {
          const [angle, rise] = [u * Math.PI * 2, (v - 0.5) * Math.PI];
          const out = Math.cos(rise) * SIZE;
          return [Math.sin(angle) * out, Math.sin(rise) * SIZE * 0.96, Math.cos(angle) * out];
        },
        [0, 0, 0],
      ),
      around,
      up,
      (_, v) => BANDS[Math.floor(v * BANDS.length)] as string,
    ),
  );
  // Storms, which are flat ovals that lie on its surface.
  for (const [angle, rise, wide, colour] of [
    [0.5, -0.32, 0.85, '#ff8f6b'],
    [2.9, 0.28, 0.6, '#fff0e0'],
    [4.6, -0.2, 0.7, '#ff8f6b'],
    [1.9, 0.5, 0.42, '#ffd9e8'],
  ] as const) {
    const storm = new Part();
    storm.add('gloss', blob(detail, 22), { size: [wide, wide * 0.52, 0.12], colour });
    storm.add('gloss', blob(detail, 18), {
      at: [0, 0, 0.05],
      size: [wide * 0.6, wide * 0.28, 0.1],
      colour: '#ffc7a8',
    });
    planet.join(storm, {
      at: [
        Math.sin(angle) * Math.cos(rise) * SIZE * 0.985,
        Math.sin(rise) * SIZE * 0.95,
        Math.cos(angle) * Math.cos(rise) * SIZE * 0.985,
      ],
      turn: [-rise * Math.cos(angle) * 0.9, angle, 0],
    });
  }
  rings(planet, detail);
  part.join(planet, { at: [0, MIDDLE, 0], turn: [0.24, 0, 0.3] });
  bar(part, 'gold', [0, 4.6, 0], [0, 5.4, 0], 0.5, BRASS, detail);
  // Moons ride on brass arms.
  for (const [angle, reach, y, size, colours] of [
    [0.9, 6.9, 5.4, 1.05, ['#cfd6e6', '#a9b3cc']],
    [3.0, 7.2, 14.2, 0.85, ['#8fe0d6', '#4fae9f']],
    [4.9, 6.6, 4.2, 0.7, ['#ffb27a', '#e08548']],
  ] as const) {
    const [x, z] = [Math.sin(angle) * reach, Math.cos(angle) * reach];
    const from: Point = [Math.sin(angle) * 0.45, 3.4, Math.cos(angle) * 0.45];
    part.add(
      'gold',
      tube(
        [
          from,
          [x * 0.45, Math.min(y, 6) * 0.42 + 0.9, z * 0.45],
          [x * 0.98, Math.min(y - 1.6, 3.4), z * 0.98],
          [x, y - size * 0.9, z],
        ],
        0.1,
        detail,
      ),
      { colour: BRASS },
    );
    moon(part, [x, y, z], size, colours, detail);
  }
  rocket(part, detail);
  bar(part, 'gold', [0, MIDDLE + 3.9, 0], [-1.3, 16.6, 0.4], 0.07, BRASS, detail);
  part.add('glow', cutout(star(5, 1.0, 0.45), 0.24, detail), {
    at: [-1.3, 16.8, 0.3],
    colour: '#ffe27a',
  });
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.35,
} satisfies ModelSource;
