import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { block } from '../kit/coaster.ts';
import type { Flat, Point } from '../kit/coaster.ts';
import { PAINT, beam, sheet, tube } from '../kit/fairground.ts';
import { Part, pick } from '../kit/part.ts';
import type { Detail, ModelSource } from '../kit/part.ts';

/**
 * A giant cannon that fires the train out of its muzzle. The rails run along the bottom of the
 * barrel, 1 m above the ground, and the barrel is open below them for the supports.
 */
const [BRONZE, DARK, BRASS, OAK, MAROON] = ['#a9713a', '#6b4526', '#d6a247', '#6f4a2c', '#74261f'];
const [MIDDLE, INSIDE] = [3.05, 2.25];
/** Radius of the outside, from the back of the barrel at +Z to its muzzle at -Z. */
const PROFILE: readonly Flat[] = [
  [6.6, 2.55],
  [6.4, 2.95],
  [5.9, 2.98],
  [5.7, 2.72],
  [3.9, 2.68],
  [3.8, 2.82],
  [3.4, 2.82],
  [3.3, 2.62],
  [-1.6, 2.48],
  [-1.7, 2.62],
  [-2.1, 2.62],
  [-2.2, 2.46],
  [-5.2, 2.42],
  [-5.9, 2.6],
  [-6.5, 3.0],
  [-6.8, 3.0],
  [-6.9, 2.7],
  [-6.9, INSIDE],
];
/** Half of the gap along the bottom, in radians. */
const GAP = 0.42;

const around = (u: number): number => -Math.PI / 2 + GAP + u * (Math.PI * 2 - GAP * 2);

function hoop(
  part: Part,
  z: number,
  radius: number,
  thick: number,
  colour: string,
  glow: boolean,
  detail: Detail,
): void {
  const path = Array.from({ length: pick(detail, 41, 21, 11) }, (_, index): Point => {
    const angle = around(index / (pick(detail, 41, 21, 11) - 1));
    return [Math.cos(angle) * radius, MIDDLE + Math.sin(angle) * radius, z];
  });
  part.add(glow ? 'glow' : 'gold', tube(path, thick, detail), { colour });
}

function build(detail: Detail): Part {
  const part = new Part();
  const sides = pick(detail, 64, 32, 14);
  // Each step of the profile is its own band, so that the edges stay sharp.
  PROFILE.slice(1).forEach(([z1, r1], index) => {
    const [z0, r0] = PROFILE[index] as Flat;
    const band = sheet(
      sides,
      1,
      (u, v) => {
        const [angle, radius] = [around(u), r0 + (r1 - r0) * v];
        return [Math.cos(angle) * radius, MIDDLE + Math.sin(angle) * radius, z0 + (z1 - z0) * v];
      },
      true,
    );
    const isRing = r0 > 2.75 || r1 > 2.75 || (r0 === 2.62 && r1 === 2.62);
    part.add('metal', band, { colour: isRing ? BRASS : BRONZE });
  });
  const inside = sheet(sides, pick(detail, 12, 6, 2), (u, v) => {
    const angle = around(u);
    return [Math.cos(angle) * INSIDE, MIDDLE + Math.sin(angle) * INSIDE, 6.6 - v * 13.5];
  });
  part.add('metal', inside, { colour: DARK });
  const back = sheet(
    sides,
    1,
    (u, v) => {
      const [angle, radius] = [around(u), INSIDE + (2.55 - INSIDE) * v];
      return [Math.cos(angle) * radius, MIDDLE + Math.sin(angle) * radius, 6.6];
    },
    true,
  );
  part.add('metal', back, { colour: BRASS });
  // Rings of light inside grow closer together towards the muzzle.
  for (const z of [5.4, 3.4, 1.6, 0, -1.4, -2.6, -3.7, -4.7, -5.6])
    hoop(part, z, INSIDE - 0.05, 0.05, '#ff9a3a', true, detail);
  for (const z of [6.15, 3.6, -1.9])
    hoop(part, z, z > 5 ? 3.0 : z > 0 ? 2.86 : 2.66, 0.06, BRASS, false, detail);
  // Handles shaped like dolphins, as on old guns, and a fuse at the back.
  for (const side of [-1, 1]) {
    part.add(
      'gold',
      tube(
        [
          [side * 0.55, 5.5, 1.6],
          [side * 0.6, 6.05, 1.2],
          [side * 0.6, 6.1, 0.2],
          [side * 0.55, 5.45, -0.2],
        ],
        0.11,
        detail,
      ),
      { colour: BRASS },
    );
  }
  part.add(
    'cloth',
    tube(
      [
        [0, 5.75, 4.9],
        [0.1, 6.2, 5.0],
        [-0.1, 6.35, 5.4],
        [0.15, 6.3, 5.8],
      ],
      0.05,
      detail,
    ),
    { colour: '#d9c69a' },
  );
  part.add('glow', new SphereGeometry(0.14, 12, 8), { at: [0.17, 6.32, 5.85], colour: '#ffb347' });
  // The carriage holds the barrel at both sides.
  for (const side of [-1, 1]) {
    const x = side * 2.78;
    beam(part, [x, 1.1, 5.4], [x, 2.6, -3.2], 0.42, MAROON, 0.06);
    beam(part, [x, 0.45, 5.8], [x, 0.45, -4.4], 0.4, OAK, 0.06);
    for (const z of [4.6, 1.2, -2.6])
      beam(part, [x, 0.4, z], [x, 1.9 - z * 0.12, z], 0.3, OAK, 0.05);
    for (const [z, radius] of [
      [3.6, 1.15],
      [-2.9, 1.5],
    ] as const) {
      const wheel = new Part();
      const round = pick(detail, 44, 22, 11);
      wheel.add('wood', new TorusGeometry(radius - 0.12, 0.13, pick(detail, 8, 6, 4), round), {
        colour: OAK,
      });
      wheel.add('metal', new CylinderGeometry(radius + 0.03, radius + 0.03, 0.14, round, 1, true), {
        turn: [Math.PI / 2, 0, 0],
        colour: PAINT.iron,
      });
      wheel.add('metal', new CylinderGeometry(0.22, 0.22, 0.34, pick(detail, 18, 10, 6)), {
        turn: [Math.PI / 2, 0, 0],
        colour: BRASS,
      });
      for (let spoke = 0; spoke < 10; spoke++) {
        const angle = (spoke / 10) * Math.PI * 2;
        beam(
          wheel,
          [Math.cos(angle) * 0.18, Math.sin(angle) * 0.18, 0],
          [Math.cos(angle) * (radius - 0.16), Math.sin(angle) * (radius - 0.16), 0],
          0.1,
          MAROON,
        );
      }
      part.join(wheel, { at: [side * 3.02, radius + 0.03, z], turn: [0, Math.PI / 2, 0] });
    }
    if (detail === 2) continue;
    // Cannonballs and a bucket, out of the way of the wheels.
    for (let ball = 0; ball < 5; ball++) {
      part.add('metal', new SphereGeometry(0.22, 18, 12), {
        at: [side * 2.75, ball === 4 ? 0.62 : 0.26, 0.9 - (ball === 4 ? 0.72 : ball * 0.45)],
        colour: '#33363c',
      });
    }
    block(part, 'gold', [0.05, 0.7, 0.9], [side * 3.0, 2.5, 0.4], BRASS, detail);
  }
  return part;
}

export default {
  build: (detail) => ({ static: build(detail) }),
  shading: 0.55,
} satisfies ModelSource;
