import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import type { Point } from './coaster.ts';
import { bar, sheet, tube } from './fairground.ts';
import { Part, pick } from './part.ts';
import type { Detail } from './part.ts';
import { ball, blend, carve, egg, limb, mirrored, sculpt } from './sculpt.ts';

/** Clouds, rainbows, whirligigs and the wind himself. */

const [WHITE, SHADE, GOLD] = ['#ffffff', '#cfe0f2', '#f0c25a'];

/** A fluffy cloud, white on top and pale blue below. Its bottom is flat, at the height given. */
export function cloud(
  part: Part,
  [x, y, z]: Point,
  [wide, high, deep]: Point,
  detail: Detail,
  start = 0,
): void {
  const puffs = Array.from({ length: 11 }, (_, index) => {
    const angle = index * 2.4 + start;
    const out = index === 0 ? 0 : 0.34 + 0.24 * ((index * 0.618) % 1);
    const radius = index === 0 ? 0.46 : 0.24 + 0.09 * Math.sin(index * 2.3 + start);
    return ball(
      [
        Math.cos(angle) * out,
        radius * 0.72 + (index === 0 ? 0.1 : 0.05 * Math.sin(index)),
        Math.sin(angle) * out,
      ],
      radius,
    );
  });
  const form = blend(0.07, ...puffs);
  part.add(
    'matte',
    sculpt(
      (px, py, pz) => Math.max(form(px, py, pz), -py),
      [-1, -0.08, -1],
      [1, 1.05, 1],
      pick(detail, 0.075, 0.13, 0.27),
      (_px, py) => (py < 0.16 ? SHADE : WHITE),
    ),
    { at: [x, y, z], turn: [0, start, 0], size: [wide / 1.7, high / 0.92, deep / 1.7] },
  );
}

/** A curl of wind: a line that ends in a spiral. It lies in the plane of X and Y. */
export function gust(
  long: number,
  curl: number,
  thick: number,
  colour: string,
  detail: Detail,
  material: 'gold' | 'gloss' = 'gloss',
): Part {
  const part = new Part();
  const points: Point[] = [
    [0, 0, 0],
    [long * 0.35, curl * 0.16, 0],
    [long * 0.7, -curl * 0.05, 0],
  ];
  const turns = 9;
  for (let step = 0; step <= turns; step++) {
    const angle = -Math.PI / 2 + (step / turns) * Math.PI * 2.9;
    const radius = curl * (1 - (step / turns) * 0.78);
    points.push([long + Math.cos(angle) * radius, curl + Math.sin(angle) * radius, 0]);
  }
  part.add(material, tube(points, thick, detail === 0 ? 1 : detail), { colour });
  part.add(material, new SphereGeometry(thick, 8, 6), { colour });
  part.add(material, new SphereGeometry(thick * 1.7, 10, 8), {
    at: points[points.length - 1] as Point,
    colour,
  });
  return part;
}

/**
 * The west wind, who looks along -Z with his cheeks puffed out. His head is a metre across, and
 * his hair and beard are clouds.
 */
export function windFace(
  detail: Detail,
  { skin = '#bfdcf5', blush = '#f5b8bd' }: { skin?: string; blush?: string } = {},
): Part {
  const part = new Part();
  const face = carve(
    0.03,
    blend(
      0.06,
      egg([0, 0.03, 0], [0.42, 0.47, 0.4]),
      mirrored(ball([0.235, -0.13, -0.27], 0.2)),
      egg([0, 0.03, -0.42], [0.085, 0.1, 0.12]),
      mirrored(limb([0.09, 0.225, -0.375], [0.26, 0.235, -0.32], 0.045, 0.035)),
      limb([0, -0.19, -0.36], [0, -0.2, -0.53], 0.11, 0.095),
      egg([0, -0.4, -0.2], [0.17, 0.12, 0.15]),
    ),
    ball([0, -0.2, -0.61], 0.062),
  );
  part.add(
    'skin',
    sculpt(
      face,
      [-0.52, -0.6, -0.72],
      [0.52, 0.6, 0.5],
      pick(detail, 0.034, 0.06, 0.13),
      (x, y, z) => {
        if (Math.hypot(x, y + 0.2) < 0.07 && z < -0.5) return '#5f7fa8';
        if (z < -0.45 && Math.hypot(x, y + 0.2) < 0.13) return '#ee9aa2';
        const cheek = Math.hypot(Math.abs(x) - 0.25, y + 0.13, z + 0.42);
        return cheek < 0.14 ? blush : skin;
      },
    ),
  );
  for (const side of [-1, 1]) {
    // His eyes are closed, since he is blowing as hard as he can.
    if (detail < 2)
      part.add('gloss', new TorusGeometry(0.075, 0.014, 6, pick(detail, 16, 9, 6), Math.PI), {
        at: [side * 0.17, 0.1, -0.385],
        turn: [0.1, side * -0.42, Math.PI],
        colour: '#3f5f88',
      });
    // Eyebrows and a moustache like wisps of cloud.
    part.add(
      'matte',
      tube(
        [
          [side * 0.06, 0.28, -0.42],
          [side * 0.2, 0.33, -0.38],
          [side * 0.36, 0.27, -0.27],
          [side * 0.44, 0.33, -0.2],
        ],
        0.045,
        detail,
      ),
      { colour: WHITE },
    );
    part.add(
      'matte',
      tube(
        [
          [side * 0.05, -0.07, -0.5],
          [side * 0.2, -0.06, -0.52],
          [side * 0.36, -0.03, -0.42],
          [side * 0.46, 0.06, -0.3],
        ],
        0.04,
        detail,
      ),
      { colour: WHITE },
    );
  }
  // Hair and beard: one big soft cloud with a hole for his face.
  const curls = Array.from({ length: 17 }, (_, index) => {
    const angle = -0.62 + (index / 16) * (Math.PI + 1.24);
    const row = index % 2;
    const out = 0.46 + row * 0.06;
    return ball(
      [Math.cos(angle) * out, 0.02 + Math.sin(angle) * out * 1.05, 0.03 + row * 0.12],
      0.15 + 0.035 * Math.sin(index * 2.7),
    );
  });
  const beard = Array.from({ length: 7 }, (_, index) => {
    const share = index / 6 - 0.5;
    return ball(
      [
        share * 0.72,
        -0.5 - 0.17 * Math.cos(share * Math.PI) + (index % 2) * 0.05,
        -0.15 + Math.abs(share) * 0.16,
      ],
      0.145,
    );
  });
  part.add(
    'matte',
    sculpt(
      blend(0.05, ...curls, ...beard, egg([0, 0.12, 0.28], [0.46, 0.5, 0.3])),
      [-0.82, -0.98, -0.4],
      [0.82, 0.84, 0.72],
      pick(detail, 0.05, 0.085, 0.18),
      (_x, y) => (y < -0.62 ? SHADE : WHITE),
    ),
  );
  return part;
}

/** Arches of colour side by side, facing +Z. The feet are at y = 0. */
export function rainbow(
  part: Part,
  [x, y, z]: Point,
  inner: number,
  band: number,
  detail: Detail,
): void {
  ['#8f6fd0', '#4f8fe0', '#4fbf8a', '#ffd94a', '#ff9a3c', '#f0566a'].forEach((colour, index) => {
    const radius = inner + (index + 0.5) * band;
    part.add(
      'gloss',
      new TorusGeometry(
        radius,
        band * 0.56,
        pick(detail, 9, 6, 4),
        pick(detail, 56, 28, 12),
        Math.PI,
      ),
      { at: [x, y, z], colour },
    );
  });
}

/** A whirligig with sails of two colours, facing +Z on top of a pole. */
export function whirligig(
  part: Part,
  [x, y, z]: Point,
  high: number,
  radius: number,
  colours: readonly [string, string],
  turn: number,
  detail: Detail,
): void {
  if (high > 0) bar(part, 'gloss', [x, y, z], [x, y + high, z], 0.035, '#f7fbff', detail);
  const wheel = new Part();
  for (let sail = 0; sail < 8; sail++)
    for (const face of [false, true]) {
      const long = radius;
      wheel.add(
        'gloss',
        sheet(
          pick(detail, 3, 2, 1),
          pick(detail, 5, 3, 1),
          (u, v): Point => [
            (u - 0.15) * 0.72 * long * Math.sin(Math.PI * (0.12 + 0.75 * v)),
            v * long,
            0.05 + 0.26 * long * u * Math.sin(Math.PI * v),
          ],
          face,
        ),
        { turn: [0, 0, (sail / 8) * Math.PI * 2], colour: colours[sail % 2] as string },
      );
    }
  wheel.add(
    'gold',
    new SphereGeometry(radius * 0.16, pick(detail, 14, 9, 5), pick(detail, 10, 6, 4)),
    { at: [0, 0, 0.1], colour: GOLD },
  );
  part.join(wheel, { at: [x, y + high, z], turn: [0, turn, 0] });
}

/** A diamond kite on a string, facing +Z. */
export function kite(
  part: Part,
  from: Point,
  to: Point,
  size: number,
  colours: readonly [string, string],
  turn: number,
  detail: Detail,
): void {
  const middle: Point = [
    (from[0] + to[0]) / 2 + 0.3,
    (from[1] + to[1]) / 2 - 0.2,
    (from[2] + to[2]) / 2,
  ];
  part.add('metal', tube([from, middle, to], 0.02, detail === 0 ? 1 : 2), { colour: '#8fa8bf' });
  const frame = new Part();
  const corners: readonly Point[] = [
    [0, 0.7, 0],
    [0.5, 0.2, 0],
    [0, -0.8, 0],
    [-0.5, 0.2, 0],
  ];
  corners.forEach((corner, index) => {
    const next = corners[(index + 1) % 4] as Point;
    frame.add(
      'cloth',
      sheet(1, 1, (u, v): Point => [
        (corner[0] * (1 - u) + next[0] * u) * v,
        0.2 + (corner[1] * (1 - u) + next[1] * u - 0.2) * v,
        0.08 * (1 - v),
      ]),
      { colour: colours[index % 2] as string },
    );
  });
  frame.add(
    'cloth',
    tube(
      [
        [0, -0.8, 0],
        [0.15, -1.15, 0.05],
        [-0.12, -1.5, 0],
        [0.1, -1.9, 0.08],
      ],
      0.025,
      detail,
    ),
    { colour: colours[1] },
  );
  if (detail < 2)
    for (const [bx, by] of [
      [0.15, -1.15],
      [-0.12, -1.5],
      [0.1, -1.9],
    ] as const)
      frame.add('gloss', new CylinderGeometry(0.02, 0.1, 0.16, 6), {
        at: [bx, by, 0.04],
        turn: [0, 0, 1.4],
        colour: colours[0],
      });
  part.join(frame, { at: to, turn: [-0.25, turn, 0.2], size });
}
