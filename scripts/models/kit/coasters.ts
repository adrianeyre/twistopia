import {
  CatmullRomCurve3,
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import type { Shape } from 'three';
import type { MaterialName } from '../../../src/rendering/material-names.ts';
import { polygon } from './buildings.ts';
import { EAVES, LEFT, LENGTH, POST_X, RIGHT, bays, cowl, gable, roof, trimEnd } from './coaster.ts';
import type { Flat, Point, RoofLook } from './coaster.ts';
import { bar, beam, lathe, tube } from './fairground.ts';
import { Part, pick } from './part.ts';
import { Blades } from './plants.ts';
import type { Detail, Placing } from './part.ts';

/** Shapes that several Coasters share: shelters for their stations, saw blades, spirals and balls. */

type Paint = (x: number, y: number, z: number, normal: Vector3) => string;

/** Paints the outside of an open body one way, and the inside, which riders see, another. */
export const lined =
  (outside: Paint, inside: string, middle = 0.75): Paint =>
  (x, y, z, normal) =>
    x * normal.x + (y - middle) * normal.y < 0 ? inside : outside(x, y, z, normal);

/** A ball with as many sides as the detail level needs. */
export const globe = (detail: Detail, sides = 20): SphereGeometry =>
  new SphereGeometry(1, pick(detail, sides, 10, 6), pick(detail, Math.round(sides * 0.65), 7, 4));

/** A flat hoop. It faces +Z until it is turned. */
export const hoop = (radius: number, thick: number, detail: Detail, sides = 36): TorusGeometry =>
  new TorusGeometry(radius, thick, pick(detail, 8, 5, 3), pick(detail, sides, 16, 8));

/** A disc or drum whose flat ends face along Z. */
export function drum(
  part: Part,
  material: MaterialName,
  at: Point,
  radius: number,
  long: number,
  colour: string,
  detail: Detail,
  back = radius,
): void {
  part.add(material, new CylinderGeometry(back, radius, long, pick(detail, 28, 14, 8)), {
    at,
    turn: [-Math.PI / 2, 0, 0],
    colour,
  });
}

/** The outline of a circular saw blade, with hooked teeth. */
export const saw = (radius: number, teeth: number, deep = 0.12): Shape =>
  polygon(
    Array.from({ length: teeth * 2 }, (_, index): Flat => {
      const angle = ((Math.floor(index / 2) + (index % 2) * 0.24) / teeth) * Math.PI * 2;
      const out = index % 2 ? radius : radius * (1 - deep);
      return [Math.cos(angle) * out, Math.sin(angle) * out];
    }),
  );

/** Points along a flat spiral that starts at its outside edge, seen from +Z. */
export const spiral = (
  [x, y, z]: Point,
  outer: number,
  inner: number,
  turns: number,
  count: number,
  start = 0,
): Point[] =>
  Array.from({ length: count }, (_, index): Point => {
    const share = index / (count - 1);
    const angle = start + share * turns * Math.PI * 2;
    const radius = outer + (inner - outer) * share;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, z];
  });

/** A bent wire through many points, which needs far fewer sides than a tube through a few. */
export function wire(points: readonly Point[], radius: number, detail: Detail): TubeGeometry {
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  const along = Math.max(2, Math.round(points.length * pick(detail, 1.6, 1, 0.5)));
  return new TubeGeometry(curve, along, radius, pick(detail, 7, 5, 3));
}

export interface Shelter {
  /** The line of the roof from its left edge to its right. */
  readonly line: readonly Flat[];
  readonly roof: Omit<RoofLook, 'line'>;
  readonly post: {
    readonly material: MaterialName;
    readonly colour: string;
    readonly thick: number;
    readonly round?: boolean;
  };
  /** Fills both ends, up to the roof. */
  readonly gable?: { readonly material: MaterialName; readonly colour: Placing['colour'] };
  readonly trim: string;
  readonly lights?: boolean;
  readonly count?: number;
}

/** A roof over the platform and the train, on two rows of posts. */
export function shelter(part: Part, look: Shelter, detail: Detail): void {
  const { line, post, trim, lights = true, count = 6 } = look;
  const { material, colour, thick, round = false } = post;
  const stick = (from: Point, to: Point, size: number) => {
    if (round) bar(part, material, from, to, size / 2, colour, detail);
    else beam(part, from, to, size, colour, 0.08);
  };
  for (const z of bays(count)) {
    for (const x of POST_X) {
      stick([x, 0.1, z], [x, EAVES, z], thick);
      if (detail === 2) continue;
      const inward = x === LEFT ? 1 : -1;
      stick([x, EAVES - 0.6, z], [x + inward * 0.62, EAVES + 0.02, z], thick * 0.6);
    }
    stick([LEFT, EAVES + 0.04, z], [RIGHT - 0.1, EAVES + 0.04, z], thick * 0.8);
  }
  for (const x of POST_X) stick([x, EAVES, -0.05], [x, EAVES, -LENGTH + 0.05], thick * 0.9);
  roof(part, { line, ...look.roof }, detail);
  for (const [z, facing] of ENDS) {
    if (look.gable) {
      gable(part, line, z - facing * 0.04, look.gable.material, look.gable.colour, detail);
    }
    trimEnd(part, line, z + facing * 0.08, trim, { lights }, detail);
  }
}

/** The two ends of a station, and which way each one faces. */
export const ENDS = [
  [0, 1],
  [-LENGTH, -1],
] as const;

/** A low wall behind the train, made of upright boards or panels. */
export function backWall(
  part: Part,
  {
    material,
    colours,
    boards,
    top = 1.2,
    cap,
  }: {
    readonly material: MaterialName;
    readonly colours: readonly string[];
    readonly boards: number;
    readonly top?: number;
    readonly cap: string;
  },
  detail: Detail,
): void {
  const count = pick(detail, boards, Math.ceil(boards / 2.5), 4);
  for (let index = 0; index < count; index++) {
    part.box(
      material,
      [0.06, top - 0.12, LENGTH / count - (detail === 0 ? 0.015 : 0)],
      {
        at: [LEFT, 0.12 + (top - 0.12) / 2, -((index + 0.5) * LENGTH) / count],
        colour: colours[index % colours.length] ?? cap,
        vary: 0.08,
      },
      3,
    );
  }
  part.box(material, [0.14, 0.1, LENGTH], { at: [LEFT, top, -LENGTH / 2], colour: cap }, 3);
}

/** A line of light along both eaves of a station, brighter after dark. */
export function eaveGlow(part: Part, line: readonly Flat[], colour: string, detail: Detail): void {
  for (const [x, y] of [line[0], line[line.length - 1]] as [Flat, Flat]) {
    part.add(
      'glow',
      tube(
        [
          [x, y - 0.1, 0.1],
          [x, y - 0.1, -LENGTH / 2],
          [x, y - 0.1, -LENGTH - 0.1],
        ],
        0.035,
        detail === 0 ? 1 : detail,
      ),
      { colour },
    );
  }
}

/** The colours of a stick of dynamite: paper, printed band and fuse. */
const [PAPER, BAND, FUSE] = ['#c9302a', '#f3dcae', '#3d332b'] as const;

/** Sticks of dynamite tied in a bundle, which stands up from its base. */
export function dynamite(
  part: Part,
  placing: Placing,
  { sticks = 7, radius = 0.17, tall = 1 }: { sticks?: number; radius?: number; tall?: number },
  detail: Detail,
): void {
  const bundle = new Part();
  const sides = pick(detail, 16, 9, 5);
  const out = radius * 2.02;
  for (let stick = 0; stick < sticks; stick++) {
    const angle = (stick / (sticks - 1)) * Math.PI * 2;
    const [x, z] = stick === sticks - 1 ? [0, 0] : [Math.cos(angle) * out, Math.sin(angle) * out];
    const top = tall * (stick === sticks - 1 ? 1.03 : 1);
    bundle.add(
      'gloss',
      lathe(
        [
          [0, 0],
          [radius * 0.92, 0],
          [radius, tall * 0.02],
          [radius, top * 0.97],
          [radius * 0.9, top],
          [0, top],
        ],
        sides,
      ),
      { at: [x, 0, z], colour: PAPER },
    );
    if (detail === 2) continue;
    drumUp(bundle, 'matte', [x, top, z], radius * 0.78, 0.02 * tall, BAND, detail);
    bar(
      bundle,
      'cloth',
      [x, top, z],
      [x * 0.5, top + radius * 1.1, z * 0.5],
      radius * 0.14,
      FUSE,
      detail,
    );
  }
  for (const height of [0.26, 0.74]) {
    bundle.add(
      'cloth',
      new CylinderGeometry(
        out + radius * 1.04,
        out + radius * 1.04,
        tall * 0.09,
        pick(detail, 24, 12, 6),
      ),
      { at: [0, tall * height, 0], colour: BAND },
    );
  }
  part.join(bundle, placing);
}

/** A disc that lies flat. */
function drumUp(
  part: Part,
  material: MaterialName,
  at: Point,
  radius: number,
  tall: number,
  colour: string,
  detail: Detail,
): void {
  part.add(material, new CylinderGeometry(radius, radius, tall, pick(detail, 14, 8, 5)), {
    at,
    colour,
  });
}

/** A burning end of a fuse: a hot middle and sparks all round it. */
export function spark(part: Part, at: Point, size: number, detail: Detail): void {
  part.add('bulb', globe(detail, 14), { at, size: size * 0.36, colour: '#fff1c0' });
  const rays = pick(detail, 16, 10, 4);
  for (let ray = 0; ray < rays; ray++) {
    // Rays spread evenly over a ball.
    const up = 1 - ((ray + 0.5) / rays) * 2;
    const angle = ray * 2.39996;
    const wide = Math.sqrt(1 - up * up);
    const long = size * (ray % 3 === 0 ? 1 : 0.7);
    const tip: Point = [
      at[0] + Math.cos(angle) * wide * long,
      at[1] + up * long,
      at[2] + Math.sin(angle) * wide * long,
    ];
    bar(part, 'glow', at, tip, size * 0.05, ray % 2 ? '#ffb03a' : '#ffe08a', detail);
  }
}

/** A mushroom that glows in the dark. */
export function mushroom(
  part: Part,
  [x, y, z]: Point,
  size: number,
  detail: Detail,
  colour = '#7fe8cc',
): void {
  const sides = pick(detail, 16, 9, 5);
  part.add(
    'matte',
    lathe(
      [
        [0.2, 0],
        [0.13, 0.25],
        [0.12, 0.75],
        [0, 0.75],
      ],
      sides,
    ),
    { at: [x, y, z], size, colour: '#e6efe4' },
  );
  part.add(
    'glow',
    lathe(
      [
        [0, 0.66],
        [0.5, 0.58],
        [0.52, 0.66],
        [0.42, 0.86],
        [0.22, 1.0],
        [0, 1.04],
      ],
      sides,
    ),
    { at: [x, y, z], size, colour },
  );
  if (detail > 0) return;
  for (let spot = 0; spot < 6; spot++) {
    const angle = spot * 2.4;
    const [out, up] = spot % 2 ? [0.26, 0.96] : [0.43, 0.82];
    part.add('matte', globe(1, 8), {
      at: [x + Math.cos(angle) * out * size, y + up * size, z + Math.sin(angle) * out * size],
      size: size * 0.065,
      colour: '#f4fff8',
    });
  }
}

/** Three mushrooms of different heights that grow together. */
export function mushrooms(part: Part, [x, y, z]: Point, size: number, detail: Detail): void {
  mushroom(part, [x, y, z], size, detail);
  if (detail === 2) return;
  mushroom(part, [x + size * 0.62, y, z + size * 0.3], size * 0.62, detail, '#a8f0d8');
  mushroom(part, [x - size * 0.3, y, z + size * 0.62], size * 0.5, detail, '#c9f7a8');
}

/** A creeper that hangs along a line, with leaves on both sides. */
export function creeper(
  part: Part,
  points: readonly Point[],
  leaf: number,
  gap: number,
  detail: Detail,
  greens: readonly string[] = ['#5f8f4a', '#74a656', '#4d7d42'],
): void {
  part.add('wood', wire(points, leaf * 0.1, detail), { colour: '#5a4a34' });
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  const count = Math.round(curve.getLength() / (gap * pick(detail, 1, 2, 6)));
  const blades = new Blades();
  for (let index = 0; index < count; index++) {
    const base = curve.getPointAt((index + 0.5) / count);
    const angle = index * 2.4;
    const out = new Vector3(Math.cos(angle), -0.55, Math.sin(angle)).normalize();
    blades.add({
      base,
      tip: base.clone().addScaledVector(out, leaf * pick(detail, 1, 1.4, 2.4)),
      width: leaf * pick(detail, 0.7, 1.1, 2),
      facing: new Vector3(Math.cos(angle) * 0.5, 0.85, Math.sin(angle) * 0.5).normalize(),
      colour: greens[index % greens.length] ?? '#5f8f4a',
      lift: leaf * 0.15,
    });
  }
  part.add('leaf', blades.geometry());
}

/** A smile, for a face that looks along -Z. */
export function smile(
  part: Part,
  [x, y, z]: Point,
  size: number,
  colour: string,
  detail: Detail,
): void {
  if (detail === 2) return;
  part.add(
    'gloss',
    wire(
      Array.from({ length: 7 }, (_, index): Point => {
        const share = index / 3 - 1;
        return [
          x + share * size,
          y - (1 - share * share) * size * 0.42,
          z + share * share * size * 0.18,
        ];
      }),
      size * 0.09,
      detail,
    ),
    { colour },
  );
}

/** A fat bee, half a metre long at size 1, that flies along -Z. */
export function bee(part: Part, placing: Placing, detail: Detail): void {
  const whole = new Part();
  const [YELLOW, BROWN] = ['#f7c62e', '#4a3420'];
  whole.add('gloss', globe(detail, 24), {
    size: [0.2, 0.19, 0.27],
    colour: (_x, _y, z) =>
      Math.abs(z + 0.02) < 0.05 || Math.abs(z - 0.15) < 0.045 ? BROWN : YELLOW,
  });
  whole.add('gloss', globe(detail, 16), { at: [0, 0.03, -0.25], size: 0.13, colour: BROWN });
  for (const side of [-1, 1]) {
    whole.add('cloth', globe(detail, 14), {
      at: [side * 0.2, 0.24, 0.03],
      size: [0.19, 0.018, 0.11],
      turn: [0, side * 0.35, side * 0.55],
      colour: '#f2fbff',
    });
    if (detail === 2) continue;
    whole.add('gloss', globe(1, 10), {
      at: [side * 0.055, 0.06, -0.36],
      size: [0.035, 0.045, 0.025],
      colour: '#ffffff',
    });
    whole.add('gloss', globe(1, 8), {
      at: [side * 0.05, 0.055, -0.383],
      size: 0.016,
      colour: '#1d1510',
    });
    whole.add(
      'gloss',
      wire(
        [
          [side * 0.05, 0.13, -0.29],
          [side * 0.08, 0.22, -0.33],
          [side * 0.11, 0.24, -0.38],
        ],
        0.01,
        detail,
      ),
      { colour: BROWN },
    );
  }
  part.join(whole, placing);
}

/** A garden snail, a metre long at size 1, that crawls along -Z. */
export function snail(part: Part, placing: Placing, detail: Detail, shell = '#c98a5e'): void {
  const whole = new Part();
  const SKIN = '#d8c4f0';
  whole.add(
    'gloss',
    cowl(
      [
        [-0.5, 0.06, 0.02, 0.3],
        [-0.38, 0.13, 0, 0.36],
        [-0.15, 0.16, 0, 0.2],
        [0.2, 0.15, 0, 0.14],
        [0.55, 0.02, 0, 0.04],
      ],
      detail,
      2.1,
    ),
    { colour: SKIN },
  );
  whole.add('gloss', globe(detail, 24), {
    at: [0, 0.39, 0.06],
    size: [0.17, 0.3, 0.3],
    colour: shell,
  });
  for (const side of [-1, 1]) {
    if (detail < 2) {
      whole.add(
        'gloss',
        wire(
          spiral([0, 0, 0], 0.27, 0.03, 2.1, 30).map(([a, b]): Point => {
            const out = Math.sqrt(Math.max(0.02, 1 - (a * a + b * b) / 0.09));
            return [side * (0.17 * out + 0.004), 0.39 + b, 0.06 + a];
          }),
          0.02,
          detail,
        ),
        { colour: '#fbe9cf' },
      );
    }
    bar(whole, 'gloss', [side * 0.05, 0.3, -0.42], [side * 0.1, 0.5, -0.5], 0.014, SKIN, detail);
    whole.add('gloss', globe(detail === 0 ? 1 : detail, 10), {
      at: [side * 0.1, 0.52, -0.505],
      size: 0.04,
      colour: '#ffffff',
    });
    if (detail < 2) {
      whole.add('gloss', globe(1, 8), {
        at: [side * 0.1, 0.52, -0.538],
        size: 0.018,
        colour: '#2a2036',
      });
    }
  }
  smile(whole, [0, 0.21, -0.505], 0.055, '#8a5a8a', detail);
  part.join(whole, placing);
}

/** Flowers on stems. Each has its place, its height and the colour of its petals. */
export function flowers(
  part: Part,
  each: readonly (readonly [at: Point, tall: number, petals: string])[],
  detail: Detail,
  radius = 0.16,
): void {
  const blades = new Blades();
  for (const [index, [[x, y, z], tall, petals]] of each.entries()) {
    const lean = Math.sin(index * 2.3) * 0.08 * tall;
    const top = new Vector3(x + lean, y + tall, z + Math.cos(index * 1.9) * 0.06 * tall);
    part.add(
      'leaf',
      wire(
        [
          [x, y, z],
          [x + lean * 0.3, y + tall * 0.5, z],
          [top.x, top.y, top.z],
        ],
        radius * 0.12,
        detail,
      ),
      {
        colour: '#5f9a45',
      },
    );
    const up = new Vector3(
      Math.sin(index * 2.1) * 0.35,
      1,
      Math.cos(index * 1.3) * 0.35,
    ).normalize();
    blades.bloom(
      top,
      up,
      radius * (0.9 + (index % 3) * 0.15),
      pick(detail, 9, 6, 4),
      petals,
      '#f7c62e',
    );
    for (const side of detail === 2 ? [1] : [-1, 1]) {
      const base = new Vector3(x + lean * 0.2, y + tall * 0.3, z);
      blades.add({
        base,
        tip: base
          .clone()
          .add(new Vector3(side * radius * 1.3, radius * 0.7, Math.sin(index) * radius)),
        width: radius * 0.55,
        facing: new Vector3(0, 1, 0),
        colour: '#6bab4c',
        lift: radius * 0.2,
      });
    }
  }
  part.add('leaf', blades.geometry());
}
