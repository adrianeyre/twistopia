import { Color, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { PAINT, bar, lathe } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { around, plaque, polar, star } from '../kit/round.ts';
import { making } from '../kit/shows.ts';
import type { Flat, Point } from '../kit/shows.ts';
import { lumps } from '../kit/wild.ts';

const CENTRE = 1.98;
const RADIUS = 0.74;
const BANDS = ['#e8894a', '#f3b46a', '#d96b45', '#f7cf8e', '#e29a58', '#c9563f', '#f0a95e'];

/** A striped giant of a planet, with a storm on it and flat rings of brass and enamel. */
const planet = (detail: Detail): Part =>
  making((part) => {
    part.add(
      'gloss',
      new SphereGeometry(RADIUS, pick(detail, 52, 26, 12), pick(detail, 40, 20, 9)),
      {
        colour: (x, y, z) => {
          const wave = lumps(x, y * 0.3, z, 0.3) * 0.05;
          const place = ((y / RADIUS + wave) * 0.5 + 0.5) * (BANDS.length - 0.01);
          const [low, share] = [Math.floor(place), place % 1];
          const [from, to] = [low, low + 1].map(
            (index) => new Color(BANDS[Math.max(0, Math.min(BANDS.length - 1, index))]),
          ) as [Color, Color];
          return from.lerp(to, Math.max(0, share - 0.7) / 0.3);
        },
      },
    );
    if (detail < 2)
      part.add('gloss', new SphereGeometry(0.19, 18, 12), {
        at: polar(0.55, RADIUS * 0.9, 0.24),
        size: [1.1, 0.72, 0.22],
        turn: [-0.34, 0.55, 0],
        colour: '#cf6240',
      });
    const sides = pick(detail, 72, 36, 18);
    const flat = (inner: number, outer: number, half: number): Flat[] => [
      [inner, -half],
      [outer, -half],
      [outer, -half],
      [outer, half],
      [outer, half],
      [inner, half],
      [inner, half],
      [inner, -half],
    ];
    part.add('gold', lathe(flat(0.9, 1.0, 0.016), sides), { colour: PAINT.gold });
    part.add('gloss', lathe(flat(1.03, 1.17, 0.016), sides), { colour: '#7d6bff' });
    part.add('gold', lathe(flat(1.2, 1.26, 0.016), sides), { colour: PAINT.brass });
    if (detail === 2) return;
    // Thin arms join the rings to the planet and to each other.
    around(6, (angle) =>
      bar(part, 'gold', polar(angle, 0.7, 0), polar(angle, 1.24, 0), 0.011, PAINT.brass, detail),
    );
  });

function statue(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 40, 20, 10);
  part.add(
    'gloss',
    lathe(
      [
        [0.78, 0],
        [0.78, 0.12],
        [0.74, 0.16],
        [0.62, 0.17],
        [0.62, 0.17],
        [0.56, 0.5],
        [0.56, 0.5],
        [0.62, 0.52],
        [0.62, 0.6],
        [0, 0.62],
      ],
      sides,
    ),
    { colour: '#2f3560' },
  );
  part.add('glow', new CylinderGeometry(0.632, 0.632, 0.025, sides, 1, true), {
    at: [0, 0.56, 0],
    colour: '#46dcff',
  });
  part.add(
    'gold',
    lathe(
      [
        [0.3, 0.6],
        [0.28, 0.66],
        [0.12, 0.74],
        [0.08, 0.86],
        [0.13, 0.93],
        [0.07, 1.0],
        [0.06, 1.2],
      ],
      pick(detail, 24, 12, 6),
    ),
    { colour: PAINT.brass },
  );
  // Tilted, like the axis of a real planet.
  const lean: Point = [0.36, 0, -0.38];
  part.join(planet(detail), { at: [0, CENTRE, 0], turn: lean });
  // A brass hoop goes round from the foot to the top, with the moon riding on it.
  part.add(
    'gold',
    new TorusGeometry(0.84, 0.028, pick(detail, 8, 5, 3), pick(detail, 56, 28, 12)),
    {
      at: [0, CENTRE, 0],
      turn: [0, 0.9, 0],
      colour: PAINT.gold,
    },
  );
  part.add('gold', new SphereGeometry(0.08, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
    at: [0, CENTRE + 0.86, 0],
    colour: PAINT.gold,
  });
  const moon: Point = [-0.86, 2.74, 0.5];
  bar(
    part,
    'gold',
    [0, 2.86, 0],
    [moon[0] * 0.9, moon[1], moon[2] * 0.9],
    0.016,
    PAINT.brass,
    detail,
  );
  part.add('matte', new SphereGeometry(0.17, pick(detail, 20, 11, 6), pick(detail, 14, 8, 5)), {
    at: moon,
    colour: (x, y, z) => (lumps(x, y, z, 0.09) > 0.35 ? '#a7a4b5' : '#d6d3e0'),
  });
  if (detail === 2) return part;
  around(8, (angle, index) => {
    if (index % 2)
      part.add('gold', new SphereGeometry(0.03, 10, 7), {
        at: polar(angle, 0.59, 0.34),
        colour: PAINT.brass,
      });
    else
      part.add('gold', plaque(star(5, 0.11, 0.048), 0.03, detail), {
        at: polar(angle, 0.595, 0.34),
        turn: [0, angle, 0],
        colour: PAINT.gold,
      });
  });
  return part;
}

export default {
  build: (detail) => ({ static: statue(detail) }),
  shading: 0.4,
} satisfies ModelSource;
