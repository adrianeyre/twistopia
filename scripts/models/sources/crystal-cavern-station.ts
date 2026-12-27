import { SphereGeometry } from 'three';
import {
  EAVES,
  LEFT,
  LENGTH,
  MIDDLE,
  POST_X,
  RIGHT,
  TOP,
  bays,
  crystal,
  faceted,
  lamps,
  platform,
} from '../kit/coaster.ts';
import type { Point } from '../kit/coaster.ts';
import { bar, sheet } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { clump } from '../kit/plants.ts';

const [ROCK, DEEP, VIOLET, TEAL, ROSE] = ['#5a5672', '#45415c', '#b06cf0', '#5fe0e8', '#f58ad0'];
const COLOURS = [VIOLET, TEAL, ROSE] as const;

/** Lumps in the rock that are the same wherever they are worked out from. */
const rough = (a: number, b: number): number =>
  Math.sin(a * 5.1 + Math.sin(b * 2.3) * 1.7) * 0.5 + Math.sin(b * 3.7 + a * 1.9) * 0.5;

/** A cluster of crystals, tallest in the middle. */
function cluster(
  part: Part,
  [x, y, z]: Point,
  size: number,
  first: number,
  detail: Detail,
  down = false,
): void {
  const count = pick(detail, 7, 5, 2);
  for (let index = 0; index < count; index++) {
    const angle = index * 2.4;
    const lean = index === 0 ? 0 : 0.35 + (index % 3) * 0.1;
    const tall = size * (index === 0 ? 1 : 0.75 - (index % 3) * 0.14);
    const reach = index === 0 ? 0 : size * 0.16;
    crystal(
      part,
      [x + Math.cos(angle) * reach, y, z + Math.sin(angle) * reach],
      [(down ? Math.PI : 0) + Math.sin(angle) * lean, 0, (down ? 1 : -1) * Math.cos(angle) * lean],
      tall,
      size * 0.12,
      COLOURS[(first + (index % 3 === 2 ? 1 : 0)) % 3] as string,
    );
  }
}

/** The roof is one slab of rock, with a broken edge, humps on top and a smoother ceiling. */
function rock(part: Part, detail: Detail): void {
  const [across, along] = [pick(detail, 44, 22, 10), pick(detail, 90, 40, 14)];
  const shape = sheet(
    across,
    along,
    (u, v) => {
      const angle = u * Math.PI * 2;
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      // The slab closes to a rounded end at both ends of the station.
      const end = Math.min(1, Math.sin(Math.PI * Math.min(1, Math.max(0, v))) * 6) ** 0.5;
      const z = 1.0 - v * (LENGTH + 2);
      const lump = rough(c * 2 + z, z * 0.8 + s);
      const half = (3.15 + lump * 0.28) * (0.8 + 0.2 * end);
      const y =
        s > 0 ? s * (0.95 + 0.4 * rough(z * 0.7, c * 1.6)) * end : s * (0.14 + 0.05 * lump) * end;
      return [
        MIDDLE + Math.sign(c) * Math.abs(c) ** 0.7 * half * Math.max(0.02, end),
        EAVES + 0.16 + y,
        z,
      ];
    },
    true,
  );
  part.add('matte', faceted(shape), {
    colour: (_x, y) => (y < EAVES + 0.1 ? DEEP : ROCK),
    vary: 0.1,
  });
}

function station(detail: Detail): Part {
  const part = new Part();
  platform(
    part,
    {
      ground: DEEP,
      floor: 'slabs',
      deck: '#8d88a6',
      skirt: ROCK,
      skirtMaterial: 'matte',
      line: TEAL,
      step: '#7a7594',
      desk: '#3a3358',
    },
    detail,
  );
  rock(part, detail);
  bays(4).forEach((z, bay) => {
    for (const x of POST_X) {
      // Pillars where drips from above and below have met.
      const sides = pick(detail, 18, 10, 6);
      const pillar = sheet(
        sides,
        pick(detail, 20, 10, 5),
        (u, v) => {
          const angle = u * Math.PI * 2;
          const waist =
            0.17 +
            0.2 * (2 * v - 1) ** 4 +
            0.035 * Math.sin(v * 21 + bay) +
            0.03 * Math.sin(angle * 4 + v * 5);
          return [
            x + Math.cos(angle) * waist,
            0.05 + v * (EAVES + 0.1),
            z + Math.sin(angle) * waist,
          ];
        },
        true,
      );
      part.add('matte', pillar, { colour: ROCK, vary: 0.06 });
      if (detail < 2) cluster(part, [x, 0.1, z + 0.35], 0.75, bay, detail);
    }
  });
  // Crystals burst out of the top, and small ones hang from the ceiling over the platform.
  const tops: readonly (readonly [number, number, number, number])[] = [
    [MIDDLE - 0.4, EAVES + 0.85, -0.9, 1.15],
    [MIDDLE + 1.2, EAVES + 0.75, -4.4, 0.8],
    [MIDDLE - 1.3, EAVES + 0.7, -6.6, 0.85],
    [MIDDLE + 0.2, EAVES + 0.85, -9.4, 1.35],
    [MIDDLE - 1.4, EAVES + 0.7, -12.6, 0.8],
    [MIDDLE + 1.1, EAVES + 0.75, -14.2, 0.9],
    [MIDDLE, EAVES + 0.85, -17.2, 1.15],
  ];
  tops.forEach(([x, y, z, size], index) =>
    cluster(part, [x, y + 0.05, z], size * 1.15, index, detail),
  );
  if (detail < 2) {
    for (let index = 0; index < 12; index++) {
      cluster(
        part,
        [2.0 + ((index * 0.618) % 1) * 2, EAVES + 0.08, -0.8 - index * 1.48],
        0.42,
        index,
        detail,
        true,
      );
    }
    // Rocks behind the train and in the quiet corners of the platform.
    for (let index = 0; index < 16; index++) {
      part.add(
        'matte',
        faceted(clump([0.3 + (index % 3) * 0.08, 0.34 + (index % 4) * 0.1, 0.55], 9, 6, 0.2)),
        {
          at: [LEFT - 0.02, 0.3, -0.7 - index * 1.1],
          colour: index % 2 ? ROCK : DEEP,
        },
      );
    }
    [-1.0, -7.3, -11.0, -16.9].forEach((z, index) => {
      part.add('matte', faceted(clump([0.32, 0.2, 0.36], 10, 6, 0.2)), {
        at: [3.95, TOP + 0.08, z],
        colour: ROCK,
      });
      cluster(part, [3.95, TOP + 0.15, z], 0.75, index, detail);
    });
    // Glow-worms on threads.
    for (let index = 0; index < 26; index++) {
      const [x, z] = [1.5 + ((index * 0.382) % 1) * 2.8, -0.5 - ((index * 0.71) % 17)];
      const drop = 0.2 + (index % 5) * 0.08;
      bar(part, 'matte', [x, EAVES + 0.1, z], [x, EAVES - drop, z], 0.005, '#8f8aa8', detail);
      part.add('glow', new SphereGeometry(0.03, 7, 5), {
        at: [x, EAVES - drop, z],
        colour: '#c8ffe8',
      });
    }
  }
  lamps(part, EAVES - 0.62, detail, 4);
  if (detail === 2)
    bar(part, 'matte', [RIGHT - 0.1, 1, 0], [RIGHT - 0.1, 1, -LENGTH], 0.05, DEEP, detail);
  return part;
}

export default {
  build: (detail) => ({ static: station(detail) }),
  shading: 0.55,
} satisfies ModelSource;
