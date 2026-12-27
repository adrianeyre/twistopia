import { CylinderGeometry, SphereGeometry } from 'three';
import { PAINT, lathe, sheet, tube } from './fairground.ts';
import { Part, pick, random } from './part.ts';
import type { Detail } from './part.ts';
import { around, blob, coil } from './round.ts';
import type { Point } from './round.ts';
import { ball, blend, egg, limb, mirrored, sculpt } from './sculpt.ts';

/** Plants and creatures from warm places. */

export const LEAF = { dark: '#2c6a34', mid: '#3f8c3f', light: '#6bb04a', dry: '#c7a45c' } as const;

export interface Frond {
  readonly at: Point;
  /** The way it points, seen from above. 0 is towards +Z. */
  readonly turn: number;
  readonly length: number;
  readonly width: number;
  /** How far it climbs along its length, and how far its tip then droops, in metres. */
  readonly rise: number;
  readonly droop: number;
  readonly colour: string;
  /** Cuts its edges into fingers, as palm leaves are. */
  readonly fingers?: number;
}

/** One big leaf, seen from both sides, folded a little along its middle. */
export function frond(part: Part, leaf: Frond, detail: Detail): void {
  const { at, turn, length, width, rise, droop, colour, fingers = 0 } = leaf;
  const long = fingers > 0 ? pick(detail, fingers * 2, fingers, 4) : pick(detail, 9, 5, 2);
  const across = pick(detail, 4, 2, 2);
  const shape = (flip: boolean) =>
    sheet(
      across,
      long,
      (u, v) => {
        const side = u * 2 - 1;
        const cut = fingers > 0 && Math.round(v * long) % 2 ? 0.45 : 1;
        const half =
          width *
          0.5 *
          Math.sin(Math.PI * (0.06 + v * 0.93)) ** 0.75 *
          (Math.abs(side) > 0.6 ? cut : 1);
        const fold = -Math.abs(side) * half * (fingers > 0 ? 0.7 : 0.35);
        const out = length * v;
        const y = rise * Math.sin(v * Math.PI * 0.6) - droop * v ** 2.4 + fold - (flip ? 0.012 : 0);
        return [side * half, y, out + (fingers > 0 ? Math.abs(side) * half * 0.5 : 0)];
      },
      !flip,
    );
  for (const flip of [false, true]) {
    part.add('leaf', shape(flip), {
      at,
      turn: [0, turn, 0],
      colour: flip ? LEAF.dark : colour,
      vary: flip ? 0 : 0.08,
    });
  }
}

/** A low fern or a tuft of big leaves. */
export function fern(
  part: Part,
  at: Point,
  size: number,
  detail: Detail,
  colour: string = LEAF.mid,
): void {
  const count = pick(detail, 9, 6, 4);
  around(count, (angle, index) => {
    const reach = size * (0.8 + random() * 0.4);
    frond(
      part,
      {
        at,
        turn: angle + random() * 0.4,
        length: reach,
        width: size * 0.3,
        rise: size * (0.7 + (index % 2) * 0.35),
        droop: size * 0.55,
        colour: index % 3 ? colour : LEAF.light,
      },
      detail === 0 ? 1 : detail,
    );
  });
}

/** A five-petalled flower that faces up, or wherever it is turned. */
export function hibiscus(
  part: Part,
  at: Point,
  turn: Point,
  size: number,
  colour: string,
  detail: Detail,
): void {
  if (detail === 2) return;
  const flower = new Part();
  around(5, (angle) => {
    flower.add('gloss', new SphereGeometry(1, pick(detail, 9, 6, 4), pick(detail, 6, 4, 3)), {
      at: [Math.sin(angle) * 0.5, 0.1, Math.cos(angle) * 0.5],
      turn: [-0.3 * Math.cos(angle), angle, 0.3 * Math.sin(angle)],
      size: [0.4, 0.09, 0.56],
      colour,
    });
  });
  flower.add('gloss', new CylinderGeometry(0.06, 0.09, 0.6, 6), {
    at: [0, 0.35, 0],
    colour: PAINT.yellow,
  });
  part.join(flower, { at, turn, size });
}

/** A bamboo pole with its joints, standing on a place. */
export function bamboo(
  part: Part,
  at: Point,
  height: number,
  radius: number,
  detail: Detail,
  turn: Point = [0, 0, 0],
  colour = '#b9a04e',
): void {
  const pole = new Part();
  const joints = Math.max(1, Math.round(height / pick(detail, 0.42, 0.8, 9)));
  const outline: [number, number][] = [];
  for (let joint = 0; joint < joints; joint++) {
    const [low, high] = [(joint / joints) * height, ((joint + 1) / joints) * height];
    outline.push(
      [radius, low + 0.02],
      [radius * 0.94, (low + high) / 2],
      [radius, high - 0.02],
      [radius * 1.16, high],
    );
  }
  pole.add('gloss', lathe([[radius, 0], ...outline], pick(detail, 9, 6, 4)), { colour });
  part.join(pole, { at, turn });
}

export function toucan(part: Part, at: Point, turn: number, size: number, detail: Detail): void {
  if (detail === 2) return;
  const bird = new Part();
  const cell = pick(detail, 0.034, 0.06, 0.12);
  const body = blend(
    0.06,
    egg([0, 0.32, 0.02], [0.17, 0.25, 0.17]),
    ball([0, 0.62, -0.05], 0.145),
    limb([0, 0.2, 0.12], [0, -0.06, 0.34], 0.08, 0.05),
    mirrored(limb([0.13, 0.42, 0.04], [0.15, 0.16, 0.16], 0.075, 0.035)),
  );
  bird.add(
    'gloss',
    sculpt(body, [-0.3, -0.2, -0.3], [0.3, 0.84, 0.46], cell, (_, y, z) =>
      z < -0.09 && y > 0.38 ? '#fbf3df' : y < 0.02 ? '#b8322c' : '#1d1f24',
    ),
  );
  const beak = blend(
    0.03,
    limb([0, 0.62, -0.16], [0, 0.63, -0.4], 0.085, 0.07),
    limb([0, 0.63, -0.4], [0, 0.53, -0.54], 0.07, 0.022),
  );
  bird.add(
    'gloss',
    sculpt(beak, [-0.12, 0.42, -0.62], [0.12, 0.76, -0.1], cell, (_, _y, z) =>
      z < -0.47 ? '#26211f' : z < -0.34 ? '#e2532f' : '#f6a62a',
    ),
  );
  for (const side of [-1, 1]) {
    bird.add('gloss', blob(1), {
      at: [side * 0.118, 0.665, -0.12],
      size: [0.03, 0.045, 0.045],
      colour: '#57b3c9',
    });
    bird.add('gloss', blob(1), { at: [side * 0.138, 0.665, -0.13], size: 0.02, colour: '#101010' });
    bird.add('gloss', new CylinderGeometry(0.018, 0.024, 0.14, 5), {
      at: [side * 0.06, 0.05, -0.03],
      colour: '#5d7fa0',
    });
  }
  part.join(bird, { at, turn: [0, turn, 0], size });
}

/** A cheerful monkey that sits facing -Z, with its seat at the place given. */
export function monkey(
  part: Part,
  at: Point,
  turn: number,
  size: number,
  detail: Detail,
  hat?: string,
): void {
  const animal = new Part();
  const cell = pick(detail, 0.034, 0.06, 0.13);
  const [fur, face] = ['#7a4a2a', '#e8bf8f'];
  const body = blend(
    0.05,
    egg([0, 0.24, 0], [0.19, 0.26, 0.17]),
    ball([0, 0.63, -0.02], 0.185),
    mirrored(ball([0.21, 0.65, 0], 0.075)),
    egg([0, 0.57, -0.15], [0.12, 0.09, 0.08]),
    mirrored(
      blend(
        0.04,
        limb([0.15, 0.4, 0], [0.33, 0.28, -0.14], 0.062, 0.05),
        limb([0.33, 0.28, -0.14], [0.26, 0.24, -0.34], 0.05, 0.05),
        ball([0.25, 0.24, -0.37], 0.06),
      ),
    ),
    mirrored(
      blend(
        0.04,
        limb([0.1, 0.06, -0.02], [0.2, 0.12, -0.34], 0.08, 0.06),
        limb([0.2, 0.12, -0.34], [0.18, -0.12, -0.42], 0.055, 0.05),
        egg([0.18, -0.15, -0.48], [0.055, 0.045, 0.1]),
      ),
    ),
    coil([
      [0, 0.06, 0.14, 0.045],
      [0.05, 0.02, 0.36, 0.04],
      [0.14, 0.2, 0.5, 0.036],
      [0.1, 0.4, 0.46, 0.034],
      [0.02, 0.42, 0.36, 0.03],
    ]),
  );
  animal.add(
    'gloss',
    sculpt(body, [-0.45, -0.24, -0.64], [0.45, 0.88, 0.6], cell, (x, y, z) => {
      const isFace = y > 0.46 && z < -0.12 && Math.hypot(x, y - 0.6) < 0.15;
      const isEar = Math.abs(x) > 0.2 && y > 0.56 && z < -0.03;
      const isPaw = z < -0.36 && (y < -0.06 || Math.abs(y - 0.24) < 0.1);
      const isBelly = z < -0.1 && y > 0.1 && y < 0.42 && Math.abs(x) < 0.12;
      return isFace || isEar || isPaw || isBelly ? face : fur;
    }),
  );
  if (detail < 2) {
    for (const side of [-1, 1]) {
      animal.add('gloss', blob(1), {
        at: [side * 0.062, 0.67, -0.187],
        size: [0.034, 0.042, 0.02],
        colour: PAINT.white,
      });
      animal.add('gloss', blob(1), {
        at: [side * 0.058, 0.668, -0.204],
        size: [0.018, 0.024, 0.012],
        colour: '#17120e',
      });
    }
    animal.add(
      'gloss',
      tube(
        [
          [-0.075, 0.555, -0.215],
          [0, 0.522, -0.237],
          [0.075, 0.555, -0.215],
        ],
        0.009,
        1,
      ),
      { colour: '#5a2a1c' },
    );
  }
  if (hat) {
    animal.add(
      'cloth',
      lathe(
        [
          [0, 0.98],
          [0.1, 0.97],
          [0.14, 0.82],
          [0.24, 0.79],
          [0.25, 0.77],
          [0.13, 0.78],
        ],
        pick(detail, 18, 10, 6),
      ),
      { colour: hat },
    );
  }
  part.join(animal, { at, turn: [0, turn, 0], size });
}

/** A palm with a curved trunk. */
export function palm(
  part: Part,
  [x, y, z]: Point,
  height: number,
  lean: Point,
  detail: Detail,
): void {
  const at = (share: number): [number, number, number] => [
    x + lean[0] * share ** 1.8,
    y + height * share,
    z + lean[2] * share ** 1.8,
  ];
  const rings = pick(detail, Math.round(height * 4), Math.round(height * 1.5), 2);
  for (let index = 0; index < rings; index++) {
    const [from, to] = [at(index / rings), at((index + 1) / rings)];
    const thick = 0.17 * (1 - (index / rings) * 0.45) * (index === 0 ? 1.25 : 1);
    const size = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    part.add(
      'wood',
      new CylinderGeometry(thick * 1.12, thick * 0.92, size, pick(detail, 10, 6, 4), 1, true),
      {
        at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2],
        turn: [
          Math.atan2(to[2] - from[2], to[1] - from[1]),
          0,
          -Math.atan2(to[0] - from[0], to[1] - from[1]),
        ],
        colour: '#a5835a',
        vary: 0.1,
      },
    );
  }
  const top = at(1);
  const count = pick(detail, 11, 8, 6);
  around(count, (angle, index) =>
    frond(
      part,
      {
        at: top,
        turn: angle + random() * 0.3,
        length: height * 0.3 + 0.9,
        width: 0.75,
        rise: index % 2 ? 0.95 : 0.45,
        droop: index % 2 ? 1.2 : 1.6,
        colour: index % 2 ? LEAF.light : LEAF.mid,
        fingers: 9,
      },
      detail,
    ),
  );
  if (detail < 2) {
    around(4, (angle) =>
      part.add('gloss', blob(detail, 10), {
        at: [top[0] + Math.sin(angle) * 0.17, top[1] - 0.14, top[2] + Math.cos(angle) * 0.17],
        size: 0.13,
        colour: '#6d4526',
      }),
    );
  }
}
