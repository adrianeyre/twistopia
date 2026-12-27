import { BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { block } from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { PAINT, bar, lathe, rounded, tube } from '../kit/fairground.ts';
import { burst, conductor, rough } from '../kit/indoor.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';

const [GREEN, DARK, SPIRIT, PALE, IRON] = ['#2c5a4d', '#17332b', '#8effd2', '#d6ffee', '#262b2c'];

/** A wheel with spokes, flat on to the side of the engine. */
function wheel(part: Part, [x, y, z]: Point, radius: number, detail: Detail): void {
  const round = pick(detail, 30, 16, 8);
  part.add('metal', new TorusGeometry(radius, 0.1, pick(detail, 9, 6, 4), round), {
    at: [x, y, z],
    colour: '#7a2f34',
  });
  part.add('metal', new CylinderGeometry(0.2, 0.2, 0.26, pick(detail, 16, 9, 5)), {
    at: [x, y, z],
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.brass,
  });
  for (let spoke = 0; spoke < pick(detail, 10, 6, 0); spoke++) {
    const angle = (spoke / pick(detail, 10, 6, 1)) * Math.PI * 2;
    bar(
      part,
      'metal',
      [x, y, z],
      [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, z],
      0.045,
      '#8d3a3f',
      detail,
    );
  }
}

/** A steam engine that faces +X. Its rails would be at the height of the origin. */
function engine(detail: Detail): Part {
  const part = new Part();
  const round = pick(detail, 40, 22, 10);
  const lying: Point = [0, 0, -Math.PI / 2];
  // The boiler, with a smokebox at the front and brass bands round it.
  part.add('gloss', new CylinderGeometry(1.05, 1.05, 4.6, round), {
    at: [-0.3, 2.35, 0],
    turn: lying,
    colour: GREEN,
  });
  part.add('matte', new CylinderGeometry(1.1, 1.1, 1.1, round), {
    at: [2.45, 2.35, 0],
    turn: lying,
    colour: IRON,
  });
  for (const x of [-2.4, -1.2, 0, 1.2, 1.88])
    part.add('gold', new TorusGeometry(1.06, 0.045, pick(detail, 7, 5, 3), round), {
      at: [x, 2.35, 0],
      turn: [0, Math.PI / 2, 0],
      colour: PAINT.brass,
    });
  // The round door at the front has a face in it, if you look at it for long enough.
  part.add(
    'matte',
    lathe(
      [
        [1.0, 0],
        [0.98, 0.1],
        [0.7, 0.24],
        [0, 0.3],
      ],
      round,
    ),
    { at: [3.0, 2.35, 0], turn: lying, colour: '#30383a' },
  );
  part.add('gold', new TorusGeometry(1.0, 0.06, pick(detail, 8, 5, 3), round), {
    at: [3.03, 2.35, 0],
    turn: [0, Math.PI / 2, 0],
    colour: PAINT.brass,
  });
  for (const side of [-1, 1]) {
    part.add('glow', new SphereGeometry(0.2, pick(detail, 16, 9, 5), pick(detail, 11, 6, 4)), {
      at: [3.2, 2.66, side * 0.38],
      size: [0.5, 1.15, 0.8],
      colour: SPIRIT,
    });
    if (detail < 2)
      bar(
        part,
        'matte',
        [3.24, 3.02, side * 0.18],
        [3.18, 2.92, side * 0.66],
        0.05,
        '#12181a',
        detail,
      );
  }
  const grin: Point[] = Array.from({ length: 7 }, (_, index) => {
    const share = index / 3 - 1;
    return [3.2 - Math.abs(share) * 0.07, 1.86 + share * share * 0.24, share * 0.52];
  });
  part.add('glow', tube(grin, 0.06, detail), { colour: SPIRIT });
  // Chimney, dome, whistle and lamp.
  part.add(
    'matte',
    lathe(
      [
        [0.42, 0],
        [0.33, 0.25],
        [0.33, 1.05],
        [0.5, 1.2],
        [0.5, 1.36],
        [0.36, 1.36],
        [0.3, 1.1],
        [0, 1.0],
      ],
      round,
    ),
    { at: [2.35, 3.28, 0], colour: IRON },
  );
  part.add('gold', new TorusGeometry(0.5, 0.05, pick(detail, 7, 5, 3), round), {
    at: [2.35, 4.55, 0],
    turn: [Math.PI / 2, 0, 0],
    colour: PAINT.brass,
  });
  part.add(
    'gold',
    lathe(
      [
        [0.55, 0],
        [0.45, 0.18],
        [0.45, 0.45],
        [0.3, 0.72],
        [0, 0.8],
      ],
      round,
    ),
    { at: [0.3, 3.25, 0], colour: PAINT.brass },
  );
  part.add('bulb', new CylinderGeometry(0.3, 0.3, 0.3, pick(detail, 20, 12, 6)), {
    at: [3.1, 3.62, 0],
    turn: lying,
    colour: '#f2fff4',
  });
  part.add('metal', new CylinderGeometry(0.36, 0.36, 0.34, pick(detail, 20, 12, 6)), {
    at: [2.98, 3.62, 0],
    turn: lying,
    colour: IRON,
  });
  // Frame, buffers and front beam.
  part.add('gloss', new BoxGeometry(6.6, 0.34, 1.7), { at: [-0.4, 1.12, 0], colour: DARK });
  part.add('gloss', rounded([0.26, 0.62, 2.5], 0.04, detail), {
    at: [3.05, 1.08, 0],
    colour: '#7a2f34',
  });
  for (const side of [-1, 1]) {
    part.add('metal', new CylinderGeometry(0.13, 0.16, 0.5, pick(detail, 14, 8, 5)), {
      at: [3.4, 1.1, side * 0.85],
      turn: lying,
      colour: IRON,
    });
    part.add('metal', new CylinderGeometry(0.29, 0.29, 0.09, pick(detail, 20, 12, 7)), {
      at: [3.68, 1.1, side * 0.85],
      turn: lying,
      colour: PAINT.steel,
    });
    for (const x of [-1.5, 0.35]) wheel(part, [x, 0.95, side * 0.98], 0.88, detail);
    wheel(part, [2.2, 0.55, side * 0.98], 0.5, detail);
    bar(
      part,
      'metal',
      [-1.5, 0.55, side * 1.15],
      [0.35, 0.55, side * 1.15],
      0.08,
      PAINT.steel,
      detail,
    );
    bar(
      part,
      'metal',
      [0.35, 0.55, side * 1.15],
      [2.1, 1.0, side * 1.15],
      0.06,
      PAINT.steel,
      detail,
    );
    part.add('gloss', rounded([1.2, 0.62, 0.55], 0.08, detail), {
      at: [2.35, 1.2, side * 1.08],
      colour: GREEN,
    });
    block(part, 'gold', [5.2, 0.07, 0.07], [-0.6, 1.98, side * 1.16], PAINT.brass, detail);
  }
  // The cab, with a light inside that nobody lit.
  part.add('gloss', rounded([1.7, 1.5, 2.4], 0.06, detail), { at: [-3.0, 1.95, 0], colour: GREEN });
  for (const x of [-3.75, -2.25])
    for (const z of [-1.12, 1.12])
      block(part, 'gloss', [0.16, 1.5, 0.16], [x, 3.35, z], GREEN, detail);
  part.add('glow', new BoxGeometry(1.3, 1.1, 1.9), { at: [-3.0, 3.1, 0], colour: '#4fbf98' });
  // Its roof is a shallow arch.
  const roof = new CylinderGeometry(1.9, 1.9, 2.3, pick(detail, 26, 14, 6), 1, false, -0.78, 1.56);
  roof.rotateX(-Math.PI / 2).rotateY(Math.PI / 2);
  part.add('matte', roof, { at: [-3.0, 2.72, 0], colour: DARK });
  return part;
}

/** The last train has come up through the roof of the station, with its conductor beside it. */
function crown(detail: Detail): Part {
  const part = new Part();
  part.join(engine(detail), { at: [0.2, 0.75, 0], turn: [0, 0, 0.3], size: 1.02 });
  burst(
    part,
    {
      radius: [4.1, 2.7],
      count: 30,
      size: 1.15,
      colours: ['#46545c', '#5a6a72', '#39454c'],
      material: 'matte',
    },
    detail,
  );
  // Rafters have been pushed up with the slates.
  for (let index = 0; index < pick(detail, 12, 8, 4); index++) {
    const angle = (index / pick(detail, 12, 8, 4)) * Math.PI * 2 + 0.2;
    const [x, z] = [Math.cos(angle), Math.sin(angle)];
    part.add(
      'wood',
      rounded([0.2, 2.4 + rough(index, 1), 0.26], 0.03, detail)
        .rotateX(0.75)
        .rotateY(Math.PI / 2 - angle),
      { at: [x * 3.9, 0.2, z * 2.6], colour: '#6b4a34' },
    );
  }
  // Smoke that glows comes out of the chimney, and up through the hole.
  const puffs = pick(detail, 26, 18, 9);
  for (let puff = 0; puff < puffs; puff++) {
    const share = puff / puffs;
    const size = 0.42 + share * 0.72;
    part.add(
      'glow',
      clump([size, size * 0.86, size], pick(detail, 16, 9, 6), pick(detail, 11, 6, 4), 0.13),
      {
        at: [
          1.2 - share * 5.4 + (rough(puff, 1) - 0.5) * 0.5,
          6.35 + Math.sin(share * 2.4) * 1.35 + (rough(puff, 2) - 0.5) * 0.5,
          (rough(puff, 3) - 0.5) * (0.4 + share * 1.8),
        ],
        colour: [SPIRIT, PALE, '#5fd3a8', '#a9f5d8'][puff % 4] as string,
      },
    );
  }
  for (let puff = 0; puff < pick(detail, 22, 14, 7); puff++) {
    const angle = (puff / pick(detail, 22, 14, 7)) * Math.PI * 2;
    const size = 0.5 + rough(puff, 6) * 0.35;
    part.add(
      'glow',
      clump([size, size * 0.6, size], pick(detail, 14, 8, 6), pick(detail, 9, 5, 4), 0.14),
      {
        at: [Math.cos(angle) * 3.2, 0.25 + rough(puff, 7) * 0.4, Math.sin(angle) * 1.9],
        colour: puff % 2 ? '#5fd3a8' : '#3f9f80',
      },
    );
  }
  part.join(conductor(SPIRIT, detail), {
    at: [1.5, 0.9, 3.7],
    turn: [0, Math.PI / 2 - 0.35, 0],
    size: 2.1,
  });
  // A way down through the slope of the roof.
  part.add('matte', rounded([7.6, 2.2, 4.8], 0.1, 2), { at: [0, -1.05, 0], colour: '#2c3438' });
  return part;
}

export default {
  build: (detail) => ({ static: crown(detail) }),
  shading: 0.5,
} satisfies ModelSource;
