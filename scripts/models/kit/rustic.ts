import { CylinderGeometry } from 'three';
import { tiles } from './buildings.ts';
import { PAINT, beam, planks, railings, sheet, steps } from './fairground.ts';
import { pick, random } from './part.ts';
import type { Detail, Part } from './part.ts';

/** Shapes for cabins, camps and sawmills. */

type Point = [number, number, number];

export const BARK = ['#7a5233', '#6d472b', '#845b3a'] as const;

/** The end of a sawn log, with its rings. */
export function sawn(
  part: Part,
  at: Point,
  radius: number,
  turn: Point,
  detail: Detail,
  thick = 0.05,
): void {
  const rings = pick(detail, radius > 0.3 ? 4 : 3, 2, 1);
  for (let index = 0; index < rings; index++) {
    const size = radius * (1 - index / rings);
    part.add(
      'wood',
      new CylinderGeometry(size, size, thick + index * 0.008, pick(detail, 16, 10, 7)),
      { at, turn, colour: index % 2 ? '#c08d54' : '#dcb27a' },
    );
  }
}

/** A felled log that lies on its side. `turn` is about the upright. */
export function log(
  part: Part,
  [x, y, z]: Point,
  size: number,
  radius: number,
  turn: number,
  detail: Detail,
) {
  const sides = pick(detail, 14, 8, 5);
  const shape = new CylinderGeometry(radius, radius * 1.05, size, sides, pick(detail, 5, 1, 1));
  const position = shape.getAttribute('position');
  for (let index = 0; index < position.count; index++) {
    const [px, py, pz] = [position.getX(index), position.getY(index), position.getZ(index)];
    const bark = 1 + 0.05 * Math.sin(Math.atan2(pz, px) * 5 + py * 1.3 + x);
    position.setXYZ(index, px * bark, py, pz * bark);
  }
  shape.computeVertexNormals();
  part.add('wood', shape, {
    at: [x, y, z],
    turn: [0, turn, Math.PI / 2],
    colour: BARK[Math.floor(random() * 3)] ?? BARK[0],
    vary: 0.1,
  });
  for (const end of [-1, 1]) {
    const reach = (end * size) / 2;
    sawn(
      part,
      [x + Math.cos(turn) * reach, y, z - Math.sin(turn) * reach],
      radius * 0.93,
      [0, turn, Math.PI / 2],
      detail,
    );
  }
}

export interface Gable {
  /** The edges of the roof, with the ridge half-way between the front and the back. */
  readonly left: number;
  readonly right: number;
  readonly front: number;
  readonly back: number;
  readonly eave: number;
  readonly ridge: number;
  readonly colour: string;
  readonly rows: number;
}

/** A shingle roof with two sides, and boards underneath. Its ridge runs along X. */
export function gable(part: Part, roof: Gable, detail: Detail): void {
  const { left, right, front, back, eave, ridge, colour, rows } = roof;
  const middle = (front + back) / 2;
  for (const edge of [front, back]) {
    const [near, far] = edge > middle ? [left, right] : [right, left];
    tiles(
      part,
      {
        eave: [
          [near, eave, edge],
          [far, eave, edge],
        ],
        ridge: [
          [near, ridge, middle],
          [far, ridge, middle],
        ],
        rows,
        tile: 0.36,
        material: 'wood',
        colour,
        round: false,
      },
      detail,
    );
    part.add(
      'wood',
      sheet(1, 1, (u, v) => [
        far + (near - far) * u,
        eave - 0.04 + (ridge - eave) * v,
        edge + (middle - edge) * v,
      ]),
      { colour: '#6b4527' },
    );
  }
}

/** Posts in two rows with braces at the top, for a roof to stand on. */
export function posts(
  part: Part,
  xs: readonly number[],
  zs: readonly [number, number],
  {
    foot = 0,
    top,
    thick = 0.22,
    colour = '#7a5233',
  }: { foot?: number; top: number; thick?: number; colour?: string },
  detail: Detail,
): void {
  for (const x of xs) {
    for (const z of zs) {
      beam(part, [x, foot, z], [x, top + 0.1, z], thick, colour);
      if (detail === 2) continue;
      for (const side of [-1, 1]) {
        beam(part, [x, top - 0.75, z], [x + side * 0.65, top, z], thick * 0.55, colour);
      }
    }
    beam(part, [x, top, zs[0] - 0.4], [x, top, zs[1] + 0.4], thick * 0.75, colour);
  }
}

export interface Platform {
  readonly left: number;
  readonly right: number;
  /** The edge beside the boats or the train, and the edge that the steps lead up to. */
  readonly near: number;
  readonly far: number;
  readonly top: number;
  /** Where the foot of the steps is, and the middle of each flight. */
  readonly front: number;
  readonly ways: readonly [number, number];
  /** Metres between the posts underneath, or 0 for none. */
  readonly posts?: number;
}

/** Where people get in: boards on posts, with a yellow line, two flights of steps and railings. */
export function platform(part: Part, shape: Platform, detail: Detail): void {
  const { left, right, near, far, top, front, ways, posts: gap = 1.7 } = shape;
  const middle = (left + right) / 2;
  planks(part, [middle, top, (near + far) / 2], [right - left, far - near], '#c89a63', detail);
  part.box('wood', [right - left, 0.16, 0.1], { at: [middle, top - 0.12, far], colour: '#6b4527' });
  part.box('gloss', [right - left - 0.4, 0.02, 0.12], {
    at: [middle, top + 0.01, near + 0.18],
    colour: PAINT.yellow,
  });
  if (gap > 0) {
    const count = Math.max(
      1,
      Math.round((right - left - 0.4) / pick(detail, gap, gap * 2, gap * 3)),
    );
    for (let index = 0; index <= count; index++) {
      const x = left + 0.2 + ((right - left - 0.4) * index) / count;
      for (const z of [near + 0.12, far - 0.15]) {
        beam(part, [x, -0.05, z], [x, top - 0.08, z], 0.18, '#6b4527');
      }
    }
  }
  for (const x of ways) {
    steps(part, { x, front, back: far, width: 1.6, top }, '#b98550', detail);
    for (const side of [-0.85, 0.85]) {
      const rail: Point[] = [
        [x + side, top, far],
        [x + side, 0, front],
      ];
      railings(part, [rail], detail === 0 ? 1 : 2);
    }
  }
  const [first, second] = ways;
  railings(
    part,
    [
      [
        [left, top, near + 0.2],
        [left, top, far],
        [first - 0.85, top, far],
      ],
      [
        [first + 0.85, top, far],
        [second - 0.85, top, far],
      ],
      [
        [second + 0.85, top, far],
        [right, top, far],
        [right, top, near + 0.2],
      ],
    ],
    detail,
  );
}

/** Railings along the front and both sides. The back stays open for a track. */
export function frontFence(
  part: Part,
  halfWidth: number,
  [back, front]: readonly [number, number],
  ways: readonly [number, number],
  detail: Detail,
): void {
  const [first, second] = ways;
  railings(
    part,
    [
      [
        [-halfWidth, 0, back],
        [-halfWidth, 0, front],
        [first - 0.8, 0, front],
      ],
      [
        [first + 0.8, 0, front],
        [second - 0.8, 0, front],
      ],
      [
        [second + 0.8, 0, front],
        [halfWidth, 0, front],
        [halfWidth, 0, back],
      ],
    ],
    detail,
  );
}
