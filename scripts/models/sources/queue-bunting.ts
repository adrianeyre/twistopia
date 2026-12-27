import { BufferGeometry, Float32BufferAttribute, SphereGeometry, Vector3 } from 'three';
import { PAINT, lathe } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';
import { spread, sweep } from '../kit/plants.ts';

type Point = readonly [number, number, number];

const [X, Z, TOP] = [1.38, 1.2, 3.0];
const COLOURS = [PAINT.red, PAINT.yellow, PAINT.blue, PAINT.white, PAINT.teal, PAINT.pink];

/** A pennant that hangs from its top edge, curling a little in the breeze. */
function pennant(width: number, height: number, curl: number, detail: Detail): BufferGeometry {
  const rows = pick(detail, 4, 2, 1);
  const positions: number[] = [];
  const point = (row: number, side: number): Point => {
    const down = row / rows;
    const sway = detail === 2 ? 0 : Math.sin(down * 2.6) * curl;
    const fold = detail === 2 ? 0 : side * (1 - down) * curl * 0.5;
    return [(side * width * (1 - down)) / 2, -down * height, sway + fold];
  };
  for (let row = 0; row < rows; row++) {
    const [a, b, c, d] = [point(row, -1), point(row, 1), point(row + 1, -1), point(row + 1, 1)];
    positions.push(...a, ...c, ...b);
    if (row < rows - 1) positions.push(...b, ...c, ...d);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function pole(part: Part, x: number, z: number, detail: Detail): void {
  const stripes = detail === 2 ? [0] : [0, 1];
  for (const stripe of stripes) {
    part.add(
      'gloss',
      sweep({
        path: [
          [x, 0, z],
          [x, 1.5, z],
          [x, TOP, z],
        ],
        rows: pick(detail, 30, 14, 1),
        sides: pick(detail, 8, 4, 4),
        // Stripes wind round the pole like a barber's.
        twist: pick(detail, 4, 2.5, 0),
        radius: () => 0.036,
        ...(detail < 2 && {
          only: (side: number) => Math.floor(side / pick(detail, 2, 1, 1)) % 2 === stripe,
        }),
      }),
      { colour: detail === 2 ? '#dc8a80' : stripe ? PAINT.white : PAINT.red },
    );
  }
  if (detail === 2) return;
  const sides = pick(detail, 14, 7, 0);
  part.add(
    'gold',
    lathe(
      [
        [0.065, 0],
        [0.065, 0.03],
        [0.045, 0.06],
        [0.04, 0.1],
        [0.03, 0.1],
      ],
      sides,
    ),
    { at: [x, 0, z], colour: PAINT.gold },
  );
  part.add('gold', new SphereGeometry(0.062, sides, pick(detail, 10, 5, 0)), {
    at: [x, TOP + 0.045, z],
    colour: PAINT.gold,
  });
}

/** A sagging string with a pennant at even steps along it. */
function string(
  part: Part,
  from: Point,
  to: Point,
  sag: number,
  count: number,
  first: number,
  detail: Detail,
): void {
  const [start, end] = [new Vector3(...from), new Vector3(...to)];
  const at = (share: number) => {
    const point = start.clone().lerp(end, share);
    point.y -= sag * 4 * share * (1 - share);
    return point;
  };
  const steps = pick(detail, 8, 6, 3);
  part.add(
    'cloth',
    sweep({
      path: Array.from({ length: steps + 1 }, (_, index) => at(index / steps).toArray()),
      rows: pick(detail, 16, 8, 3),
      sides: pick(detail, 5, 3, 3),
      radius: () => pick(detail, 0.009, 0.011, 0.012),
    }),
    { colour: '#f1e8d2' },
  );
  const along = end.clone().sub(start);
  const turn = Math.atan2(-along.z, along.x);
  for (let index = 0; index < count; index++) {
    const place = at((index + 0.5) / count);
    part.add('cloth', pennant(0.21, 0.27, spread(-0.05, 0.05), detail), {
      at: [place.x, place.y - 0.004, place.z],
      turn: [0, turn, 0],
      colour: COLOURS[(index + first) % COLOURS.length] as string,
    });
  }
}

function bunting(detail: Detail): Part {
  const part = new Part();
  for (const x of [-X, X]) for (const z of [-Z, Z]) pole(part, x, z, detail);
  const high = TOP - 0.05;
  // Two strings straight over, and two from corner to corner, at slightly different heights.
  string(part, [-X, high, Z], [X, high, Z], 0.13, 10, 0, detail);
  string(part, [-X, high, -Z], [X, high, -Z], 0.13, 10, 3, detail);
  string(part, [-X, high, -Z], [X, high, Z], 0.1, 14, 1, detail);
  string(part, [-X, high, Z], [X, high, -Z], 0.17, 14, 4, detail);
  return part;
}

export default {
  build: (detail) => ({ static: bunting(detail) }),
  shading: 0.25,
} satisfies ModelSource;
