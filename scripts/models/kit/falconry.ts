import { CylinderGeometry, SphereGeometry } from 'three';
import { cutout, polygon } from './buildings.ts';
import type { Point } from './coaster.ts';
import { bar, rounded, sheet } from './fairground.ts';
import type { BirdLook, Plumage } from './hanging.ts';
import { Part, pick } from './part.ts';
import type { Detail } from './part.ts';

/** What a falconer needs: falcons, perches for them to sit on, and banners with a wing. */

export const FALCON: BirdLook = {
  crown: '#4d5a6b',
  face: '#39434f',
  throat: '#f3e6c8',
  beak: '#e8b23a',
  beakTip: '#39434f',
  eye: '#ffb52e',
  bill: 'hook',
};
export const FALCON_PLUMES: Plumage['colours'] = ['#4d5a6b', '#6f7f90', '#93a2ae'];
export const FALCON_ENDS = '#f3e6c8';

/** A turf-topped block for a falcon to sit on, with a ring for its lead. */
export function perch(part: Part, [x, y, z]: Point, high: number, detail: Detail): void {
  const sides = pick(detail, 16, 10, 6);
  part.add('wood', new CylinderGeometry(0.15, 0.1, high, sides), {
    at: [x, y + high / 2, z],
    colour: '#7a5233',
  });
  part.add('matte', new CylinderGeometry(0.17, 0.17, 0.07, sides), {
    at: [x, y + high, z],
    colour: '#6f9a45',
  });
  part.add('metal', new CylinderGeometry(0.155, 0.15, 0.05, sides), {
    at: [x, y + high - 0.1, z],
    colour: '#d9a92f',
  });
}

/** A long banner that hangs from a rod and ends in two points. It faces +Z. */
export function banner(
  part: Part,
  [x, y, z]: Point,
  [wide, long]: readonly [number, number],
  turn: number,
  { cloth, trim }: { cloth: string; trim: string },
  detail: Detail,
): void {
  const flag = new Part();
  bar(flag, 'wood', [-wide * 0.62, 0, 0], [wide * 0.62, 0, 0], 0.035, '#5b4632', detail);
  for (const side of [-1, 1])
    flag.add('gold', new SphereGeometry(0.06, 10, 7), {
      at: [side * wide * 0.64, 0, 0],
      colour: '#d9a92f',
    });
  flag.add(
    'cloth',
    sheet(pick(detail, 8, 4, 2), pick(detail, 12, 6, 2), (u, v): Point => {
      const cut = 1 - 0.2 * v * (1 - Math.abs(u - 0.5) * 2);
      return [(u - 0.5) * wide, -v * long * cut, 0.05 * Math.sin(v * 5 + u * 2) * v];
    }),
    { colour: (px, py) => (Math.abs(px) > wide * 0.4 || py > -0.08 ? trim : cloth) },
  );
  if (detail < 2) {
    // One gold wing, made of five feathers.
    for (let feather = 0; feather < 5; feather++) {
      const shape = polygon([
        [0, 0],
        [0.1, 0.12],
        [0.52 - feather * 0.06, 0.1],
        [0.42 - feather * 0.06, 0],
      ]);
      flag.add('gold', cutout(shape, 0.02, detail), {
        at: [-wide * 0.24, -long * 0.3 - feather * wide * 0.13, 0.07],
        turn: [0, 0, 0.5 - feather * 0.16],
        size: wide * 1.05,
        colour: '#f0c25a',
      });
    }
  }
  part.join(flag, { at: [x, y, z], turn: [0, turn, 0] });
}

/** A little brass bell on a leather strap, as falcons wear on their legs. */
export function bell(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  part.add('metal', rounded([size * 0.3, size * 1.4, size * 0.3], size * 0.1, detail), {
    at: [x, y + size * 1.2, z],
    colour: '#6a3a26',
  });
  part.add('gold', new SphereGeometry(size, pick(detail, 14, 8, 5), pick(detail, 10, 6, 4)), {
    at: [x, y, z],
    colour: '#f0c25a',
  });
}
