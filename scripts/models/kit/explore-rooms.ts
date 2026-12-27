import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  Float32BufferAttribute,
  MathUtils,
  TubeGeometry,
  Vector3,
} from 'three';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import type { DefinitionFor } from '../../../src/simulation/content/schema.ts';
import { PAINT, planks, rounded, sheet, tube } from './fairground.ts';
import { Part, pick } from './part.ts';
import type { Detail, Placing } from './part.ts';
import { lightUp, pierced } from './rooms.ts';
import type { Lamp } from './rooms.ts';
import { bump } from './scenery.ts';
import { blend, limb, sculpt } from './sculpt.ts';
import type { Form } from './sculpt.ts';

/** Shapes for buildings that people walk through: rough walls, floors, hills with rooms in them. */

type Point = [number, number, number];
type Flat = readonly [number, number];
type Paint = NonNullable<Placing['colour']>;
type Walls = DefinitionFor<'walk-through'>['motion'];

export const make = (paint: (part: Part) => void): Part => {
  const part = new Part();
  paint(part);
  return part;
};

/** Paints lamplight on parts that move, each where it stands. */
export const lamplit =
  (lamps: readonly Lamp[], ambient: string) =>
  (at: Point, paint: (part: Part) => void): Part =>
    lightUp(make(paint), lamps, ambient, at);

/** Seen from far away nobody is inside, so the inside is no more than a speck. */
export const speck = (): Part =>
  new Part().box('matte', [0.1, 0.1, 0.1], { at: [0, 0.2, 0], colour: '#222222' }, 9);

const stir = ([x, y, z]: Point, amount: number, fine: number): Point => [
  x + amount * bump(y * fine + 1.7, z * fine, x * fine * 0.3),
  y + amount * 0.5 * bump(z * fine, x * fine + 5, y * fine * 0.3),
  z + amount * bump(x * fine, y * fine + 3.1, z * fine * 0.3),
];

/** Pushes every corner of a shape a little way in or out, so that it looks natural. */
export function rumple(
  geometry: BufferGeometry,
  at: Point,
  amount: number,
  fine = 2.4,
): BufferGeometry {
  const position = geometry.getAttribute('position');
  for (let index = 0; index < position.count; index++) {
    const place: Point = [
      position.getX(index) + at[0],
      position.getY(index) + at[1],
      position.getZ(index) + at[2],
    ];
    position.setXYZ(index, ...stir(place, amount, fine));
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** The walls of a definition as solid blocks. `amount` makes them rough, like rock, ice or leaves. */
export function blocks(
  part: Part,
  { wall, walls }: Pick<Walls, 'wall' | 'walls'>,
  {
    material = 'matte' as MaterialName,
    colour,
    cell = 0.6,
    amount = 0,
    fine = 2.4,
    top: high,
  }: {
    readonly material?: MaterialName;
    readonly colour: Paint;
    readonly cell?: number;
    readonly amount?: number;
    readonly fine?: number;
    readonly top?: number;
  },
): void {
  for (const { from, to, thick = wall.thick, bottom = 0, top = bottom + wall.height } of walls) {
    const up = high ?? top;
    const size: Point = [
      Math.abs(to[0] - from[0]) + thick,
      up - bottom,
      Math.abs(to[1] - from[1]) + thick,
    ];
    const split = (long: number) => Math.min(40, Math.max(1, Math.round(long / cell)));
    const at: Point = [(from[0] + to[0]) / 2, (bottom + up) / 2, (from[1] + to[1]) / 2];
    const shape = new BoxGeometry(...size, split(size[0]), split(size[1]), split(size[2]));
    if (amount > 0) part.add(material, rumple(shape, at, amount, fine), { colour });
    else part.add(material, shape, { at, colour });
  }
}

/** Walls that reach the ceiling, and those that are only as high as the thing they stand for. */
export const tallWalls = ({ wall, walls }: Walls) => ({
  wall,
  walls: walls.filter(({ top }) => top === undefined),
});

/** A level or uneven sheet, seen from above, or from below if `isDown`. */
export function ground(
  part: Part,
  from: Flat,
  to: Flat,
  y: number | ((x: number, z: number) => number),
  colour: Paint,
  cell: number,
  { material = 'matte' as MaterialName, isDown = false } = {},
): void {
  const height = typeof y === 'number' ? () => y : y;
  part.add(
    material,
    sheet(
      Math.max(1, Math.round((to[0] - from[0]) / cell)),
      Math.max(1, Math.round((to[1] - from[1]) / cell)),
      (u, v): Point => {
        const [x, z] = [MathUtils.lerp(from[0], to[0], u), MathUtils.lerp(to[1], from[1], v)];
        return [x, height(x, z), z];
      },
      isDown,
    ),
    { colour },
  );
}

/** What closes a doorway above people's heads, with a post on each side. */
export function doorframe(
  part: Part,
  [x, z]: Flat,
  isAlongX: boolean,
  wide: number,
  {
    top,
    ceiling,
    thick = 0.4,
    post = 0.2,
    colour,
    fill,
    material = 'wood' as MaterialName,
    amount = 0,
  }: {
    readonly top: number;
    readonly ceiling: number;
    readonly thick?: number;
    readonly post?: number;
    readonly colour: Paint;
    readonly fill: Paint;
    readonly material?: MaterialName;
    readonly amount?: number;
  },
): void {
  const size = (along: number, high: number, deep: number): Point =>
    isAlongX ? [along, high, deep] : [deep, high, along];
  const shape = new BoxGeometry(
    ...size(wide + 0.02, ceiling - top - 0.02, thick),
    ...(isAlongX ? [3, 3, 1] : [1, 3, 3]),
  );
  const middle: Point = [x, (ceiling + top + 0.02) / 2, z];
  if (amount > 0) part.add('matte', rumple(shape, middle, amount), { colour: fill });
  else part.add('matte', shape, { at: middle, colour: fill });
  part.box(
    material,
    size(wide + 0.1, post, thick + 0.12),
    { at: [x, top + post / 2, z], colour },
    0.6,
  );
  for (const side of [-1, 1]) {
    const out = side * (wide / 2 - post / 2 + 0.06);
    part.box(
      material,
      size(post, top, thick + 0.12),
      { at: isAlongX ? [x + out, top / 2, z] : [x, top / 2, z + out], colour },
      0.6,
    );
  }
}

export interface Shell {
  readonly from: Flat;
  readonly to: Flat;
  readonly high: number;
  /** Where the ways through the front are, and their size. */
  readonly doors: readonly { readonly at: number; readonly width: number; readonly top: number }[];
  readonly colour: Paint;
  readonly material?: MaterialName;
  readonly cell: number;
  /** How far out the wall bulges, and how fine its lumps are. */
  readonly bulge?: number;
  readonly fine?: number;
}

/** The outside of a building, with holes for doors. Its walls can bulge outwards like a cliff. */
export function shell(
  part: Part,
  { from, to, high, doors, colour, material = 'matte', cell, bulge = 0, fine = 1 }: Shell,
): void {
  const [wide, deep] = [to[0] - from[0], to[1] - from[1]];
  const [x, z] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  const sides: readonly (readonly [number, Point, number])[] = [
    [0, [x, 0, to[1]], wide],
    [Math.PI, [x, 0, from[1]], wide],
    [Math.PI / 2, [to[0], 0, z], deep],
    [-Math.PI / 2, [from[0], 0, z], deep],
  ];
  sides.forEach(([turn, at, long], side) => {
    const holes =
      side === 0
        ? doors.map(({ at: door, width, top }) => ({
            from: [door - x - width / 2, 0] as const,
            to: [door - x + width / 2, top] as const,
          }))
        : [];
    const face = pierced([-long / 2, 0], [long / 2, high], holes, cell);
    if (bulge > 0) {
      const position = face.getAttribute('position');
      for (let index = 0; index < position.count; index++) {
        const [across, up] = [position.getX(index), position.getY(index)];
        const low = 1 - (up / high) ** 2 * 0.6;
        const lumps =
          0.5 +
          0.5 * bump(across * fine * 1.6 + side * 7, up * fine * 1.9, side * 3 + across * fine);
        position.setZ(index, bulge * low * lumps);
      }
      face.computeVertexNormals();
    }
    part.add(material, face, { at, turn: [0, turn, 0], colour });
  });
}

/** The way in and the way out: paving in front of a building, and a path to each door. */
export function forecourt(
  part: Part,
  half: Flat,
  front: number,
  doors: readonly number[],
  colour: Paint,
  path: string,
  detail: Detail,
): void {
  part.box(
    'matte',
    [half[0] * 2, 0.08, half[1] - front],
    { at: [0, 0.04, (half[1] + front) / 2], colour },
    pick(detail, 1, 2, 6),
  );
  for (const x of doors)
    planks(
      part,
      [x, 0.115, (half[1] + front) / 2 + 0.1],
      [1.9, half[1] - front - 0.2],
      path,
      detail,
      0.05,
    );
}

/** A tube that gets thinner along its length and closes at its end. */
export function tapered(
  points: readonly Point[],
  thick: number,
  thin: number,
  detail: Detail,
): BufferGeometry {
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  const [long, round] = [points.length * pick(detail, 4, 2, 1), pick(detail, 7, 5, 3)];
  const geometry = new TubeGeometry(curve, long, 1, round);
  const position = geometry.getAttribute('position');
  const [middle, corner] = [new Vector3(), new Vector3()];
  for (let ring = 0; ring <= long; ring++) {
    curve.getPointAt(ring / long, middle);
    const radius = ring === long ? 0.001 : MathUtils.lerp(thick, thin, ring / long);
    for (let side = 0; side <= round; side++) {
      const index = ring * (round + 1) + side;
      corner.fromBufferAttribute(position, index).sub(middle).multiplyScalar(radius).add(middle);
      position.setXYZ(index, corner.x, corner.y, corner.z);
    }
  }
  return geometry;
}

/** A bare tree whose trunk and boughs are twisted. */
export function twisted(
  part: Part,
  [x, y, z]: Point,
  high: number,
  detail: Detail,
  colour = '#4a3a34',
  turn = x * 2.3 + z,
): void {
  const tree = new Part();
  const boughs: readonly (readonly [readonly Point[], number])[] = [
    [
      [
        [0, 0, 0],
        [0.09, 0.28, 0.04],
        [-0.05, 0.55, 0],
        [0.08, 0.8, 0.06],
        [0.02, 1, 0.02],
      ],
      0.05,
    ],
    [
      [
        [0.03, 0.42, 0.01],
        [0.24, 0.58, 0.1],
        [0.3, 0.76, 0.02],
        [0.44, 0.88, 0.1],
      ],
      0.026,
    ],
    [
      [
        [-0.03, 0.52, 0],
        [-0.26, 0.64, -0.06],
        [-0.3, 0.86, -0.14],
      ],
      0.024,
    ],
    [
      [
        [0.02, 0.66, 0.02],
        [0.03, 0.78, 0.24],
        [-0.1, 0.94, 0.28],
      ],
      0.02,
    ],
    [
      [
        [0.24, 0.58, 0.1],
        [0.42, 0.62, 0.22],
      ],
      0.014,
    ],
    [
      [
        [-0.26, 0.64, -0.06],
        [-0.46, 0.68, 0.06],
      ],
      0.014,
    ],
    [
      [
        [0.05, 0.6, 0],
        [0.06, 0.74, -0.26],
        [0.16, 0.86, -0.3],
      ],
      0.016,
    ],
  ];
  for (const [points, thick] of boughs.slice(0, pick(detail, 7, 5, 3)))
    tree.add(
      'wood',
      tapered(
        points.map(([a, b, c]): Point => [a * high, b * high, c * high]),
        thick * high,
        thick * high * 0.3,
        detail,
      ),
      { colour },
    );
  // Roots that grip the ground.
  if (detail < 2)
    for (let root = 0; root < 5; root++) {
      const angle = root * 1.26;
      tree.add(
        'wood',
        tapered(
          [
            [0, high * 0.12, 0],
            [Math.sin(angle) * high * 0.06, high * 0.04, Math.cos(angle) * high * 0.06],
            [Math.sin(angle) * high * 0.14, -0.03, Math.cos(angle) * high * 0.14],
          ],
          0.024 * high,
          0.006 * high,
          detail,
        ),
        { colour },
      );
    }
  part.join(tree, { at: [x, y - 0.04, z], turn: [0, turn, 0] });
}

/** Any smooth form, painted, at a coarser grain as detail falls. */
export function shape(
  part: Part,
  material: MaterialName,
  form: Form,
  from: Point,
  to: Point,
  cell: number,
  detail: Detail,
  colour: string | ((x: number, y: number, z: number) => string),
): void {
  part.add(
    material,
    sculpt(
      form,
      from,
      to,
      cell * pick(detail, 1, 1.6, 3),
      typeof colour === 'string' ? () => colour : colour,
    ),
  );
}

/** Limbs that follow each other, blended into one tapering shape. */
export const chain = (points: readonly Point[], thick: number, thin: number, soft = 0.05): Form =>
  blend(
    soft,
    ...points.slice(1).map((end, index) => {
      const count = points.length - 1;
      return limb(
        points[index] as Point,
        end,
        MathUtils.lerp(thick, thin, index / count),
        MathUtils.lerp(thick, thin, (index + 1) / count),
      );
    }),
  );

/** Mixes two colours by lumps, as on moss, rock or snow. */
export const mottled =
  (
    one: string,
    other: string,
    fine = 1.5,
    sharp = 1,
  ): ((x: number, y: number, z: number) => Color) =>
  (x, y, z) =>
    new Color(one).lerp(
      new Color(other),
      MathUtils.clamp(0.5 + sharp * 0.7 * bump(x * fine, y * fine, z * fine), 0, 1),
    );

/** A picture frame, a sign or a window that hangs on a wall. It faces +Z. */
export function framed(
  part: Part,
  at: Point,
  [wide, high]: Flat,
  turn: number,
  frame: string,
  fill: Paint,
  detail: Detail,
  material: MaterialName = 'matte',
  lean = 0,
): void {
  const picture = new Part();
  picture.add('gloss', rounded([wide + 0.16, high + 0.16, 0.08], 0.03, detail), { colour: frame });
  picture.box(material, [wide, high, 0.04], { at: [0, 0, 0.035], colour: fill }, 0.3);
  part.join(picture, { at, turn: [0, turn, lean] });
}

/** A rope of lamps, sagging between two hooks. */
export function garland(
  part: Part,
  from: Point,
  to: Point,
  count: number,
  colours: readonly string[],
  detail: Detail,
  sag = 0.25,
): void {
  const place = (share: number): Point => [
    MathUtils.lerp(from[0], to[0], share),
    MathUtils.lerp(from[1], to[1], share) - sag * 4 * share * (1 - share),
    MathUtils.lerp(from[2], to[2], share),
  ];
  part.add(
    'cloth',
    tube(
      Array.from({ length: 7 }, (_, index) => place(index / 6)),
      0.012,
      detail,
    ),
    { colour: '#2d3a33' },
  );
  for (let index = 0; index < count; index++) {
    const [x, y, z] = place((index + 0.5) / count);
    part.box(
      'bulb',
      [0.07, 0.1, 0.07],
      {
        at: [x, y - 0.07, z],
        turn: [0, 0.78, 0],
        colour: colours[index % colours.length] ?? PAINT.bulb,
      },
      9,
    );
  }
}

/** Geometry made from a list of triangles, each three points. */
export function triangles(points: readonly Point[]): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points.flat(), 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** Moves every corner of everything in a part, to make a building lean or a room slope. */
export function bent(part: Part, move: (x: number, y: number, z: number) => Point): Part {
  for (const shapes of part.shapes.values())
    for (const geometry of shapes) {
      const position = geometry.getAttribute('position');
      for (let index = 0; index < position.count; index++)
        position.setXYZ(
          index,
          ...move(position.getX(index), position.getY(index), position.getZ(index)),
        );
    }
  return part;
}
