import { SphereGeometry } from 'three';
import { sheet } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/** A cartoon splat, for a Visitor whose stomach did not enjoy the Ride. */
const FLOOR = 0.005;
const PALE = '#b9d67a';
const DEEP = '#93b957';

/** How far the edge is from the middle, in each direction. */
const edge = (angle: number) =>
  0.285 +
  0.028 * Math.sin(angle * 3 + 0.6) +
  0.036 * Math.sin(angle * 5 + 2) +
  0.022 * Math.sin(angle * 7 + 1);

/** A round-shouldered puddle, made of rings. */
function puddle(
  part: Part,
  [x, z]: readonly [number, number],
  radius: (angle: number) => number,
  height: number,
  round: number,
  rings: readonly (readonly [out: number, up: number])[],
  colour: string,
  base = FLOOR,
): void {
  const surface = sheet(round, rings.length - 1, (u, v) => {
    const angle = u * Math.PI * 2;
    const [out, up] = rings[Math.round(v * (rings.length - 1))] as readonly [number, number];
    const far = radius(angle) * out;
    return [x + Math.sin(angle) * far, base + up * height, z + Math.cos(angle) * far];
  });
  // The first and last columns meet, so they must catch the light in the same way.
  const normal = surface.getAttribute('normal');
  for (let row = 0; row < rings.length; row++) {
    const [first, last] = [row * (round + 1), row * (round + 1) + round];
    const [nx, ny, nz] = [
      normal.getX(first) + normal.getX(last),
      normal.getY(first) + normal.getY(last),
      normal.getZ(first) + normal.getZ(last),
    ];
    const size = Math.hypot(nx, ny, nz) || 1;
    for (const index of [first, last]) normal.setXYZ(index, nx / size, ny / size, nz / size);
  }
  part.add('gloss', surface, { colour });
}

function splat(detail: Detail): Part {
  const part = new Part();
  const rings = (
    [
      [
        [1, 0],
        [0.99, 0.45],
        [0.92, 0.9],
        [0.75, 1],
        [0, 0.75],
      ],
      [
        [1, 0],
        [0.95, 0.8],
        [0.78, 1],
        [0, 0.75],
      ],
      [
        [1, 0.1],
        [0, 1],
      ],
    ] as const
  )[detail];
  puddle(part, [0, 0], edge, 0.016, pick(detail, 44, 22, 14), rings, PALE);
  if (detail === 2) return part;
  // A darker middle, and drops that landed further out.
  const inner = [
    [1, 0],
    [0.8, 1],
    [0, 1.2],
  ] as const;
  const swirl = (angle: number) => edge(angle + 0.25) * 0.52;
  puddle(part, [0.015, 0.01], swirl, 0.005, pick(detail, 28, 14, 0), inner, DEEP, FLOOR + 0.0125);
  for (const [angle, far, size] of [
    [0.9, 0.37, 0.028],
    [2.2, 0.36, 0.036],
    [3.7, 0.36, 0.024],
    [5.1, 0.37, 0.03],
    [5.6, 0.33, 0.016],
  ] as const) {
    puddle(
      part,
      [Math.sin(angle) * far, Math.cos(angle) * far],
      () => size,
      0.011,
      pick(detail, 9, 6, 0),
      [
        [1, 0],
        [0.8, 0.8],
        [0, 1],
      ],
      PALE,
    );
  }
  // Lumps, which look more like sweets than anything else.
  const lumps = [
    [-0.09, 0.05, '#e9a24a'],
    [0.08, -0.07, '#e9a24a'],
    [0.05, 0.11, '#d9e8a2'],
    [-0.04, -0.12, '#d9e8a2'],
    [0.15, 0.03, '#e27a5a'],
  ] as const;
  for (const [x, z, colour] of detail === 0 ? lumps : lumps.slice(0, 2)) {
    part.add('gloss', new SphereGeometry(0.014, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), {
      at: [x, FLOOR + 0.0145, z],
      size: [1.3, 0.38, 1],
      colour,
    });
  }
  return part;
}

export default {
  build: (detail) => ({ static: splat(detail) }),
  shading: 0,
} satisfies ModelSource;
