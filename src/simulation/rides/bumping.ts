/**
 * Keeps cars apart. Each car is a line on the ground with the same thickness all round it, which is
 * the shape of a bumper. Moving them apart nearly always works, and a car that would still overlap
 * another stays where it was. Cars that begin apart are therefore always apart.
 */

export interface Bumper {
  /** From the middle of the car to the middle of each round end. */
  readonly half: number;
  readonly radius: number;
}

export interface Body {
  x: number;
  z: number;
  heading: number;
  /** Nothing moves it. */
  fixed: boolean;
}

type Flat = readonly [x: number, z: number];

/** The middles of a car's two round ends. */
export const endsOf = ({ x, z, heading }: Omit<Body, 'fixed'>, half: number): [Flat, Flat] => {
  const [dx, dz] = [-Math.sin(heading) * half, -Math.cos(heading) * half];
  return [
    [x + dx, z + dz],
    [x - dx, z - dz],
  ];
};

function towards([px, pz]: Flat, [a, b]: readonly [Flat, Flat]): Flat {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const size = dx * dx + dz * dz;
  const along = size > 0 ? ((px - a[0]) * dx + (pz - a[1]) * dz) / size : 0;
  const share = Math.min(1, Math.max(0, along));
  return [px - a[0] - dx * share, pz - a[1] - dz * share];
}

export interface Gap {
  /** Between the lines through the middles of two cars. They touch at twice the radius. */
  readonly distance: number;
  /** The way from the second car to the first. */
  readonly x: number;
  readonly z: number;
}

/** The shortest way between two cars. It is at one of their ends unless they already cross. */
export function gapBetween(a: Omit<Body, 'fixed'>, b: Omit<Body, 'fixed'>, half: number): Gap {
  const [ownEnds, otherEnds] = [endsOf(a, half), endsOf(b, half)];
  let best: Flat = [0, 0];
  let least = Infinity;
  for (const end of ownEnds) {
    const way = towards(end, otherEnds);
    const size = Math.hypot(...way);
    if (size < least) [best, least] = [way, size];
  }
  for (const end of otherEnds) {
    const [x, z] = towards(end, ownEnds);
    const size = Math.hypot(x, z);
    if (size < least) [best, least] = [[-x, -z], size];
  }
  return least > 1e-9
    ? { distance: least, x: best[0] / least, z: best[1] / least }
    : { distance: 0, x: 1, z: 0 };
}

const ROUNDS = 6;
/** Cars are pushed a little further apart than they have to be. */
const SPARE = 0.01;

/**
 * Moves cars apart, and then keeps each one inside with `contain`. `before` says where each car was
 * when none of them overlapped.
 */
export function separate(
  bodies: Body[],
  before: readonly Omit<Body, 'fixed'>[],
  { half, radius }: Bumper,
  contain: (body: Body, index: number) => void,
): void {
  const near = 2 * (half + radius) + 0.5;
  const pairs: [number, number][] = [];
  bodies.forEach((a, i) => {
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j] as Body;
      if (Math.abs(a.x - b.x) < near && Math.abs(a.z - b.z) < near) pairs.push([i, j]);
    }
  });
  for (let round = 0; round < ROUNDS; round++) {
    for (const [i, j] of pairs) {
      const [a, b] = [bodies[i] as Body, bodies[j] as Body];
      const { distance, x, z } = gapBetween(a, b, half);
      const depth = 2 * radius + SPARE - distance;
      if (depth <= 0 || (a.fixed && b.fixed)) continue;
      const share = a.fixed ? 0 : b.fixed ? 1 : 0.5;
      a.x += x * depth * share;
      a.z += z * depth * share;
      b.x -= x * depth * (1 - share);
      b.z -= z * depth * (1 - share);
    }
    bodies.forEach(contain);
  }
  const isBack = bodies.map(() => false);
  for (let changed = true; changed;) {
    changed = false;
    for (const pair of pairs) {
      const [a, b] = pair.map((index) => bodies[index]) as [Body, Body];
      if (gapBetween(a, b, half).distance >= 2 * radius) continue;
      for (const index of pair) {
        if (isBack[index]) continue;
        Object.assign(bodies[index] as Body, before[index]);
        isBack[index] = changed = true;
      }
    }
  }
}
