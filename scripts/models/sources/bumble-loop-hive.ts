import { CylinderGeometry } from 'three';
import type { Point } from '../kit/coaster.ts';
import { bee, flowers, globe, wire } from '../kit/coasters.ts';
import { bar } from '../kit/fairground.ts';
import { bush, tufts } from '../kit/landscape.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/**
 * A straw hive as big as a house. The track runs along -Z through a door in each side, with its
 * rails 1.4 m up.
 */
const STRAW = ['#e3b455', '#d6a344', '#edc26a'] as const;
const [BROWN, HONEY] = ['#6b4726', '#ffc933'];
const [WIDE, TALL, COIL] = [4.15, 8.6, 0.31];

/** How wide the hive is at a height. */
const reach = (y: number): number => WIDE * Math.max(0, 1 - (y / TALL) ** 2.6) ** 0.5;
/** Half the width of the door at a height. */
const door = (y: number): number =>
  y < 2.8 ? 2.2 : 2.2 * Math.sqrt(Math.max(0, 1 - ((y - 2.8) / 2.3) ** 2));

function build(detail: Detail): Part {
  const part = new Part();
  part.add('matte', new CylinderGeometry(4.65, 4.7, 0.12, pick(detail, 40, 20, 10)), {
    at: [0, 0.03, 0],
    colour: '#a5c97a',
  });
  // One long rope of straw, laid round and round.
  const coils = pick(detail, 27, 18, 9);
  for (let coil = 0; coil < coils; coil++) {
    const y = 0.15 + (coil / (coils - 0.5)) * (TALL - 0.35);
    const radius = reach(y);
    const thick = COIL * (27 / coils) * (detail === 0 ? 0.62 : 0.6);
    const gap = Math.min(radius * 0.98, door(y));
    const start = gap > 0 ? Math.PI / 2 - Math.asin(Math.min(1, gap / radius)) : Math.PI / 2 + 0.05;
    const steps = pick(detail, 22, 12, 6);
    for (const side of [0, Math.PI]) {
      const points = Array.from({ length: steps + 1 }, (_, index): Point => {
        const angle = side - start + (index / steps) * start * 2;
        return [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
      });
      part.add('cloth', wire(points, thick, detail), {
        colour: STRAW[coil % 3] ?? STRAW[0],
        vary: 0.05,
      });
    }
  }
  part.add('cloth', globe(detail, 20), {
    at: [0, TALL - 0.05, 0],
    size: [0.95, 0.42, 0.95],
    colour: STRAW[1],
  });
  part.add(
    'cloth',
    wire(
      Array.from({ length: 13 }, (_, index): Point => {
        const angle = (index / 12) * Math.PI;
        return [Math.cos(angle) * 0.36, TALL + 0.22 + Math.sin(angle) * 0.4, 0];
      }),
      0.09,
      detail,
    ),
    { colour: BROWN },
  );
  for (const facing of [-1, 1]) {
    // A plaited edge goes round each door.
    const edge = Array.from({ length: 33 }, (_, index): Point => {
      const share = index / 32;
      const run = 2.7;
      // Up one side, over the top, and down the other.
      const total = run * 2 + Math.PI * 2.2;
      const along = share * total;
      const angle = Math.PI - ((along - run) / (total - run * 2)) * Math.PI;
      const [x, y] =
        along < run
          ? [-2.28, 0.1 + along]
          : along > total - run
            ? [2.28, 0.1 + total - along]
            : [Math.cos(angle) * 2.28, 2.8 + Math.sin(angle) * 2.36];
      return [x, y, facing * (Math.sqrt(Math.max(0, reach(y) ** 2 - x * x)) + 0.1)];
    });
    part.add('cloth', wire(edge, 0.24, detail), { colour: BROWN });
    const lights = pick(detail, 15, 9, 0);
    for (let light = 0; light < lights; light++) {
      const [x, y, z] = edge[Math.round(2 + (light / (lights - 1)) * 28)] as Point;
      part.add('bulb', globe(detail === 0 ? 1 : detail, 10), {
        at: [x, y, z + facing * 0.25],
        size: 0.1,
        colour: '#ffdf7a',
      });
    }
  }
  // Comb hangs inside, full of glowing honey.
  const rows = pick(detail, 6, 6, 3);
  for (let row = 0; row < rows; row++) {
    const y = 1.0 + row * (detail === 2 ? 1.5 : 0.78);
    const radius = reach(y) - 0.32;
    for (const side of [0, Math.PI]) {
      const count = pick(detail, 5, 5, 2);
      for (let index = 0; index < count; index++) {
        const spread = 0.21;
        const angle = side + (index - (count - 1) / 2 + (row % 2 ? 0.5 : 0) - 0.25) * spread;
        const full = (row * 3 + index * 2) % 3 !== 0;
        const at: Point = [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
        // Each cell faces the middle, on its side.
        part.add('gloss', new CylinderGeometry(0.44, 0.44, 0.2, 6), {
          at,
          turn: [0, -angle, Math.PI / 2],
          colour: '#f0a21c',
        });
        part.add(full ? 'glow' : 'gloss', new CylinderGeometry(0.34, 0.34, 0.24, 6), {
          at,
          turn: [0, -angle, Math.PI / 2],
          colour: full ? '#ffc94a' : BROWN,
        });
      }
    }
  }
  // Bees sit on the straw, or hover on stalks.
  for (const [angle, y, size, turn] of [
    [0.35, 5.2, 2.0, 0.6],
    [2.7, 4.0, 1.8, -0.9],
    [-0.5, 3.2, 1.7, 2.4],
    [-2.5, 5.8, 1.9, 1.4],
    [1.57, 6.4, 1.9, 3.1],
    [-1.57, 6.5, 1.8, 0.2],
  ] as const) {
    const radius = reach(y) + 0.62;
    const at: Point = [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
    bar(
      part,
      'metal',
      [at[0] * 0.8, y - 0.1, at[2] * 0.8],
      [at[0], y - 0.05, at[2]],
      0.03,
      BROWN,
      detail,
    );
    bee(part, { at, turn: [0, turn, 0], size }, detail);
  }
  if (detail === 2) return part;
  for (const [x, z] of [
    [3.6, 3.3],
    [-3.6, 3.3],
    [3.6, -3.3],
    [-3.6, -3.3],
  ] as const) {
    flowers(
      part,
      Array.from({ length: 6 }, (_, index) => {
        const angle = index * 1.05;
        return [
          [x + Math.cos(angle) * 0.42, 0.05, z + Math.sin(angle) * 0.42],
          0.8 + ((index * 3) % 5) * 0.16,
          ['#ff8fb4', '#ffffff', '#b58cf0', '#ff7a5a'][(index + (x > 0 ? 1 : 0)) % 4] ?? '#ffffff',
        ] as const;
      }),
      detail,
      0.27,
    );
    bush(part, [x * 1.05, 0, z * 1.02], 0.42, detail, ['#6fae3f', '#8fc95a', '#5c9a35']);
  }
  tufts(
    part,
    Array.from({ length: 14 }, (_, index): Point => {
      const angle = (index / 14) * Math.PI * 2 + 0.2;
      return [Math.cos(angle) * 4.5, 0.08, Math.sin(angle) * 4.5];
    }).filter(([x]) => Math.abs(x) > 2.4),
    detail,
  );
  // A puddle of honey has run out under each wall.
  for (const side of [-1, 1]) {
    part.add('gloss', globe(detail, 24), {
      at: [side * 3.1, 0.09, 0.4 * side],
      size: [0.75, 0.06, 1.1],
      colour: HONEY,
    });
  }
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.6,
} satisfies ModelSource;
