import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Part, between, pick } from './part.ts';
import type { Detail } from './part.ts';

/** The colours that every fairground model shares, so that they look like one game. */
export const PAINT = {
  red: '#b8241f',
  darkRed: '#7d1a1c',
  cream: '#f6e8c8',
  white: '#fbf6ea',
  gold: '#e2a93b',
  brass: '#d9a441',
  blue: '#1f5fa8',
  navy: '#1c2f52',
  teal: '#1f8a8a',
  green: '#2f7d47',
  yellow: '#f2b632',
  pink: '#e98ba3',
  oak: '#9a6a3c',
  darkOak: '#5f3d22',
  pine: '#c89a63',
  iron: '#3a3f45',
  steel: '#9aa3ab',
  bulb: '#ffe9b0',
  concrete: '#b9b2a4',
} as const;

type Point = readonly [number, number, number];

export const lathe = (points: readonly (readonly [number, number])[], sides: number) =>
  new LatheGeometry(
    points.map(([radius, height]) => new Vector2(radius, height)),
    sides,
  );

export const rounded = (size: Point, radius: number, detail: Detail) =>
  detail === 2
    ? new BoxGeometry(...size)
    : new RoundedBoxGeometry(...size, pick(detail, 3, 1, 0), radius);

export function tube(points: readonly Point[], radius: number, detail: Detail, closed = false) {
  const curve = new CatmullRomCurve3(
    points.map((point) => new Vector3(...point)),
    closed,
  );
  const along = Math.max(2, points.length * pick(detail, 6, 3, 1));
  return new TubeGeometry(curve, along, radius, pick(detail, 10, 6, 4), closed);
}

/** A round bar between two points. */
export function bar(
  part: Part,
  material: Parameters<Part['add']>[0],
  from: Point,
  to: Point,
  radius: number,
  colour: string,
  detail: Detail,
): void {
  const { length, ...placing } = between(from, to);
  const sides = pick(detail, radius > 0.08 ? 16 : 10, 6, 4);
  const pieces = detail === 0 ? Math.max(1, Math.round(length / 1.2)) : 1;
  part.add(material, new CylinderGeometry(radius, radius, length, sides, pieces), {
    ...placing,
    colour,
  });
}

/** A square timber between two points. */
export function beam(
  part: Part,
  from: Point,
  to: Point,
  thick: number,
  colour: string,
  vary = 0.12,
): void {
  const { length, ...placing } = between(from, to);
  part.box('wood', [thick, length, thick], { ...placing, colour, vary }, 0.8);
}

/** The twisted brass pole that a carousel mount rides on. */
export function twistedPole(height: number, radius: number, detail: Detail): BufferGeometry {
  if (detail === 2) return new CylinderGeometry(radius, radius, height, 5, 1, true);
  const sides = pick(detail, 14, 8, 5);
  const rows = Math.round(height * pick(detail, 22, 8, 1));
  const geometry = new CylinderGeometry(radius, radius, height, sides, rows, true);
  const position = geometry.getAttribute('position');
  for (let index = 0; index < position.count; index++) {
    const [x, y, z] = [position.getX(index), position.getY(index), position.getZ(index)];
    const wave = 1 + 0.2 * Math.cos(Math.atan2(z, x) * 2 + y * 22);
    position.setXYZ(index, x * wave, y, z * wave);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function bulb(part: Part, at: Point, radius: number, detail: Detail): void {
  if (detail === 2) return;
  part.add('bulb', new SphereGeometry(radius, pick(detail, 10, 5, 4), pick(detail, 7, 4, 3)), {
    at,
    colour: PAINT.bulb,
  });
}

export function finial(part: Part, at: Point, size: number, detail: Detail): void {
  part.add(
    'gold',
    lathe(
      [
        [0, 0],
        [0.42, 0.02],
        [0.46, 0.12],
        [0.2, 0.26],
        [0.16, 0.36],
        [0.38, 0.56],
        [0.44, 0.76],
        [0.32, 0.98],
        [0.1, 1.12],
        [0.05, 1.5],
        [0, 1.9],
      ],
      pick(detail, 20, 10, 6),
    ),
    { at, size, colour: PAINT.gold },
  );
}

/** A pennant on a pole, caught by the wind. */
export function flag(part: Part, at: Point, height: number, colour: string, detail: Detail): void {
  bar(part, 'metal', at, [at[0], at[1] + height, at[2]], 0.035, PAINT.white, detail);
  const steps = pick(detail, 14, 6, 2);
  const [positions, indices]: [number[], number[]] = [[], []];
  for (let index = 0; index <= steps; index++) {
    const share = index / steps;
    const half = 0.32 * (1 - share * 0.92);
    const wave = Math.sin(share * 7) * 0.1 * share;
    for (const side of [-1, 1]) positions.push(share * 1.25, side * half, wave);
    if (index < steps) {
      const a = index * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3, a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  const flat = geometry.toNonIndexed();
  flat.computeVertexNormals();
  part.add('cloth', flat, { at: [at[0], at[1] + height - 0.36, at[2]], colour });
  part.add('gold', new SphereGeometry(0.075, pick(detail, 12, 6, 4), pick(detail, 8, 4, 3)), {
    at: [at[0], at[1] + height + 0.05, at[2]],
    colour: PAINT.gold,
  });
}

/** Iron railings along a line of points, with a gap wherever `false` separates two runs. */
export function railings(part: Part, runs: readonly (readonly Point[])[], detail: Detail): void {
  const height = 1.02;
  for (const run of runs) {
    run.slice(1).forEach((end, index) => {
      const start = run[index] as Point;
      const size = Math.hypot(end[0] - start[0], end[2] - start[2]);
      const lift = (point: Point, y: number): Point => [point[0], point[1] + y, point[2]];
      bar(part, 'metal', lift(start, height), lift(end, height), 0.035, PAINT.white, detail);
      if (detail < 2)
        bar(part, 'metal', lift(start, 0.16), lift(end, 0.16), 0.022, PAINT.white, detail);
      const posts = Math.max(1, Math.round(size / 1.5));
      const spindles = detail === 0 ? 7 : detail === 1 ? 3 : 1;
      const place = (share: number): Point => [
        start[0] + (end[0] - start[0]) * share,
        start[1] + (end[1] - start[1]) * share,
        start[2] + (end[2] - start[2]) * share,
      ];
      for (let post = 0; post <= posts; post++) {
        const at = place(post / posts);
        bar(part, 'metal', at, lift(at, height + 0.08), 0.045, PAINT.white, detail);
        if (detail < 2) {
          part.add(
            'gold',
            new SphereGeometry(0.075, pick(detail, 10, 6, 4), pick(detail, 8, 4, 3)),
            {
              at: lift(at, height + 0.14),
              colour: PAINT.gold,
            },
          );
        }
        if (post === posts || detail === 2) continue;
        for (let index_ = 1; index_ < spindles; index_++) {
          const spindle = place((post + index_ / spindles) / posts);
          part.add('metal', new CylinderGeometry(0.013, 0.013, height - 0.16, 5, 1, true), {
            at: lift(spindle, height / 2 + 0.08),
            colour: PAINT.white,
          });
        }
      }
    });
  }
}

/** Railings round a rectangle, with gaps in the front (+Z) side at the given places. */
export function fenceRound(
  part: Part,
  halfWidth: number,
  halfDepth: number,
  gaps: readonly number[],
  detail: Detail,
): void {
  const half = 0.8;
  const front: Point[][] = [];
  let from = -halfWidth;
  for (const gap of [...gaps].sort((a, b) => a - b)) {
    front.push([
      [from, 0, halfDepth],
      [gap - half, 0, halfDepth],
    ]);
    from = gap + half;
  }
  front.push([
    [from, 0, halfDepth],
    [halfWidth, 0, halfDepth],
  ]);
  railings(
    part,
    [
      ...front,
      [
        [halfWidth, 0, halfDepth],
        [halfWidth, 0, -halfDepth],
        [-halfWidth, 0, -halfDepth],
        [-halfWidth, 0, halfDepth],
      ],
    ],
    detail,
  );
}

/** The arch over a way in or out. Entrances are green and exits are blue, with a pointer. */
export function archway(part: Part, [x, y, z]: Point, isEntrance: boolean, detail: Detail): void {
  const colour = isEntrance ? PAINT.green : PAINT.blue;
  for (const side of [-0.8, 0.8]) {
    part.add('gloss', rounded([0.16, 2.35, 0.16], 0.03, detail), {
      at: [x + side, y + 1.17, z],
      colour: PAINT.cream,
    });
    if (detail < 2) finial(part, [x + side, y + 2.34, z], 0.16, detail);
  }
  part.add('gloss', rounded([1.9, 0.44, 0.12], 0.05, detail), { at: [x, y + 2.32, z], colour });
  if (detail === 2) return;
  part.add('gold', rounded([1.98, 0.05, 0.15], 0.02, detail), {
    at: [x, y + 2.56, z],
    colour: PAINT.gold,
  });
  part.add('gold', rounded([1.98, 0.05, 0.15], 0.02, detail), {
    at: [x, y + 2.08, z],
    colour: PAINT.gold,
  });
  // An arrow in for the entrance, and out for the exit, so that it does not rely on colour.
  for (const face of [-1, 1]) {
    part.add('gloss', new ConeGeometry(0.13, 0.2, 3), {
      at: [x, y + (isEntrance ? 2.39 : 2.25), z + face * 0.065],
      turn: [0, face > 0 ? 0 : Math.PI, isEntrance ? 0 : Math.PI],
      size: [1, 1, 0.12],
      colour: PAINT.white,
    });
    part.box('gloss', [0.07, 0.16, 0.02], {
      at: [x, y + (isEntrance ? 2.24 : 2.4), z + face * 0.068],
      colour: PAINT.white,
    });
  }
  for (let index = 0; index < 7; index++) {
    bulb(part, [x - 0.84 + index * 0.28, y + 2.62, z], 0.035, detail);
  }
}

/** Steps up from the front edge towards the middle of a Ride. */
export function steps(
  part: Part,
  {
    x,
    front,
    back,
    width,
    top,
  }: { x: number; front: number; back: number; width: number; top: number },
  colour: string,
  detail: Detail,
): void {
  const count = Math.max(1, Math.round(top / 0.2));
  for (let index = 0; index < count; index++) {
    const depth = (front - back) / count;
    const height = (top * (index + 1)) / count;
    part.box(
      'wood',
      [width, detail === 0 ? 0.07 : height, depth + 0.05],
      {
        at: [x, detail === 0 ? height - 0.035 : height / 2, front - depth * (index + 0.5)],
        colour,
        vary: 0.1,
      },
      1,
    );
    if (detail === 0) {
      part.box('wood', [width - 0.1, height - 0.06, 0.04], {
        at: [x, (height - 0.06) / 2, front - depth * index - 0.04],
        colour: PAINT.darkOak,
      });
    }
  }
}

/** Boards laid side by side, each a slightly different shade. */
export function planks(
  part: Part,
  [x, y, z]: Point,
  [width, depth]: readonly [number, number],
  colour: string,
  detail: Detail,
  thick = 0.08,
): void {
  const board = pick(detail, 0.24, 0.6, 10);
  const count = Math.max(1, Math.round(width / board));
  for (let index = 0; index < count; index++) {
    part.box(
      'wood',
      [width / count - (detail === 0 ? 0.012 : 0), thick, depth],
      { at: [x + ((index + 0.5) / count - 0.5) * width, y - thick / 2, z], colour, vary: 0.12 },
      1,
    );
  }
}

export const ring = (radius: number, thick: number, detail: Detail) =>
  new TorusGeometry(radius, thick, pick(detail, 10, 6, 4), pick(detail, 72, 32, 14));

/** A curved surface. `at` gives the point for a place across and along it, each from 0 to 1. */
export function sheet(
  across: number,
  along: number,
  at: (u: number, v: number) => Point,
  flip = false,
): BufferGeometry {
  const [positions, indices]: [number[], number[]] = [[], []];
  for (let row = 0; row <= along; row++) {
    for (let column = 0; column <= across; column++) {
      positions.push(...at(column / across, row / along));
      if (row === along || column === across) continue;
      const a = row * (across + 1) + column;
      const b = a + across + 1;
      if (flip) indices.push(a, b, a + 1, a + 1, b, b + 1);
      else indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function lantern(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  const sides = pick(detail, 6, 6, 4);
  part.add('bulb', new CylinderGeometry(0.3, 0.2, 0.62, sides), {
    at: [x, y, z],
    size,
    colour: PAINT.bulb,
  });
  part.add('gold', new ConeGeometry(0.44, 0.36, sides), {
    at: [x, y + 0.49 * size, z],
    size,
    colour: PAINT.gold,
  });
  part.add('gold', new CylinderGeometry(0.26, 0.16, 0.14, sides), {
    at: [x, y - 0.38 * size, z],
    size,
    colour: PAINT.gold,
  });
  if (detail === 2) return;
  for (let index = 0; index < 6; index++) {
    const angle = (index / 6) * Math.PI * 2;
    bar(
      part,
      'gold',
      [x + Math.sin(angle) * 0.2 * size, y - 0.31 * size, z + Math.cos(angle) * 0.2 * size],
      [x + Math.sin(angle) * 0.3 * size, y + 0.31 * size, z + Math.cos(angle) * 0.3 * size],
      0.025 * size,
      PAINT.gold,
      1,
    );
  }
}

export function barrel(part: Part, at: Point, size: number, detail: Detail): void {
  const sides = pick(detail, 16, 10, 6);
  part.add(
    'wood',
    lathe(
      [
        [0, 0],
        [0.27, 0],
        [0.34, 0.25],
        [0.36, 0.45],
        [0.34, 0.65],
        [0.27, 0.9],
        [0, 0.88],
      ],
      sides,
    ),
    { at, size, colour: PAINT.oak, vary: 0.1 },
  );
  if (detail === 2) return;
  for (const height of [0.12, 0.3, 0.6, 0.78]) {
    const radius = 0.365 - (height - 0.45) ** 2 * 0.42;
    part.add('metal', new CylinderGeometry(radius, radius, 0.05, sides, 1, true), {
      at: [at[0], at[1] + height * size, at[2]],
      size,
      colour: PAINT.iron,
    });
  }
}
