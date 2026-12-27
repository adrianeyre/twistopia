import { CylinderGeometry, Shape } from 'three';
import { cutout, soft } from './buildings.ts';
import { bar, lathe } from './fairground.ts';
import { Part, pick, random } from './part.ts';
import type { Detail } from './part.ts';
import { sweep } from './plants.ts';

/** Round towers of cut stone and the things that go on them, for the scenes that Coasters pass. */

type Point = readonly [number, number, number];

export interface Drum {
  readonly at: Point;
  /** Radius at the foot and at the top. */
  readonly radius: readonly [number, number];
  readonly height: number;
  /** Height of one course of stones. */
  readonly course: number;
  readonly colours: readonly string[];
  /** Leaves out a stone, for a door or a wall that has fallen down. */
  readonly missing?: (angle: number, height: number) => boolean;
}

/** A round wall of stones, laid like bricks. An angle of 0 faces +X, and a quarter turn faces +Z. */
export function drum(part: Part, look: Drum, detail: Detail): void {
  const {
    at: [x, y, z],
    radius: [low, high],
    height,
    course,
    colours,
    missing,
  } = look;
  const sides = pick(detail, 28, 20, 10);
  part.add(
    'matte',
    new CylinderGeometry(high - 0.12, low - 0.12, height, sides, pick(detail, 4, 2, 1)),
    {
      at: [x, y + height / 2, z],
      colour: colours[0] as string,
    },
  );
  if (detail === 2) return;
  const size = course * pick(detail, 1, 1.8, 3);
  const rows = Math.round(height / size);
  const tall = height / rows;
  for (let row = 0; row < rows; row++) {
    const up = (row + 0.5) * tall;
    const radius = low + (high - low) * (up / height);
    const count = Math.round((Math.PI * 2 * radius) / (size * 1.75));
    for (let stone = 0; stone < count; stone++) {
      const angle = ((stone + (row % 2) / 2) / count) * Math.PI * 2;
      if (missing?.(angle, up)) continue;
      const out = radius - 0.1 + random() * 0.07;
      part.add(
        'matte',
        soft([(Math.PI * 2 * radius) / count - 0.035, tall - 0.035, 0.34], 0.05, detail),
        {
          at: [x + Math.cos(angle) * out, y + up, z + Math.sin(angle) * out],
          turn: [0, Math.PI / 2 - angle, 0],
          colour: colours[Math.floor(random() * colours.length)] as string,
          vary: 0.08,
        },
      );
    }
  }
}

/** A ring of blocks round the top of a tower, with gaps to look out through. */
export function battlements(
  part: Part,
  [x, y, z]: Point,
  radius: number,
  size: Point,
  colours: readonly string[],
  detail: Detail,
  missing: (angle: number) => boolean = () => false,
): void {
  const count = Math.round((Math.PI * radius) / size[0]);
  for (let index = 0; index < count; index++) {
    const angle = (index / count) * Math.PI * 2;
    if (missing(angle)) continue;
    part.add('matte', soft(size, 0.06, detail), {
      at: [x + Math.cos(angle) * radius, y + size[1] / 2, z + Math.sin(angle) * radius],
      turn: [0, Math.PI / 2 - angle, 0],
      colour: colours[index % colours.length] as string,
      vary: 0.08,
    });
  }
}

/** The outline of a window with a pointed or round top. Its foot is at y = 0. */
export function archShape(wide: number, high: number, pointed = false): Shape {
  const half = wide / 2;
  const shape = new Shape().moveTo(-half, 0).lineTo(half, 0);
  if (pointed) {
    shape.lineTo(half, high - wide * 0.9);
    shape.quadraticCurveTo(half, high - wide * 0.3, 0, high);
    shape.quadraticCurveTo(-half, high - wide * 0.3, -half, high - wide * 0.9);
  } else {
    shape.lineTo(half, high - half);
    shape.absarc(0, high - half, half, 0, Math.PI, false);
  }
  return shape.closePath();
}

/** A window in a round wall, lit from inside, with a stone frame and bars across it. */
export function litWindow(
  part: Part,
  [x, y, z]: Point,
  angle: number,
  radius: number,
  [wide, high]: readonly [number, number],
  { frame, light, pointed = true }: { frame: string; light: string; pointed?: boolean },
  detail: Detail,
): void {
  const turn: Point = [0, Math.PI / 2 - angle, 0];
  const out = (away: number): Point => [
    x + Math.cos(angle) * (radius + away),
    y,
    z + Math.sin(angle) * (radius + away),
  ];
  part.add('matte', cutout(archShape(wide + 0.34, high + 0.3, pointed), 0.34, detail), {
    at: [out(-0.12)[0], y - 0.14, out(-0.12)[2]],
    turn,
    colour: frame,
  });
  part.add('glow', cutout(archShape(wide, high, pointed), 0.04, detail), {
    at: out(0.22),
    turn,
    colour: light,
  });
  if (detail === 2) return;
  const across: Point = [-Math.sin(angle), 0, Math.cos(angle)];
  const [cx, , cz] = out(0.28);
  bar(part, 'metal', [cx, y, cz], [cx, y + high * 0.95, cz], 0.025, '#2a2c36', detail);
  for (const up of [0.3, 0.62])
    bar(
      part,
      'metal',
      [cx - (across[0] * wide) / 2, y + high * up, cz - (across[2] * wide) / 2],
      [cx + (across[0] * wide) / 2, y + high * up, cz + (across[2] * wide) / 2],
      0.025,
      '#2a2c36',
      detail,
    );
}

/** A flat round of ground for a scene to stand on, with an uneven edge. */
export function ground(
  part: Part,
  half: readonly [number, number],
  colours: readonly [string, string],
  detail: Detail,
  high = 0.14,
): void {
  const shape = new Shape();
  const steps = pick(detail, 64, 36, 18);
  for (let step = 0; step < steps; step++) {
    const angle = (step / steps) * Math.PI * 2;
    const wave = 0.95 + 0.03 * Math.sin(angle * 5 + 1) + 0.02 * Math.sin(angle * 9);
    // Rounder than a rectangle, but filling more of it than an oval.
    const square = (value: number) => Math.sign(value) * Math.abs(value) ** 0.7;
    const [px, py] = [
      square(Math.cos(angle)) * half[0] * wave,
      square(Math.sin(angle)) * half[1] * wave,
    ];
    if (step === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  part.add('matte', cutout(shape.closePath(), high, detail), {
    turn: [-Math.PI / 2, 0, 0],
    colour: (x, y, z) =>
      y < high * 0.6 || Math.sin(x * 1.1 + 2) * Math.cos(z * 0.9) > 0.45 ? colours[1] : colours[0],
  });
}

/** Broken stones lying where they fell. */
export function rubble(
  part: Part,
  spots: readonly (readonly [x: number, z: number, size: number])[],
  colours: readonly string[],
  detail: Detail,
): void {
  spots.forEach(([x, z, size], index) => {
    if (detail === 2 && size < 0.5) return;
    part.add('matte', soft([size * 1.5, size * 0.8, size], 0.06, detail), {
      at: [x, size * 0.32, z],
      turn: [0.2 * Math.sin(index * 2.1), index * 1.3, 0.25 * Math.cos(index)],
      colour: colours[index % colours.length] as string,
      vary: 0.1,
    });
  });
}

/** An old tree without leaves, with a twisted trunk and hooked branches. */
export function bareTree(
  part: Part,
  [x, y, z]: Point,
  high: number,
  colour: string,
  detail: Detail,
  start = 0,
): void {
  const grow = (
    from: Point,
    angle: number,
    lift: number,
    long: number,
    thick: number,
    depth: number,
  ): void => {
    const bend = 0.5 * Math.sin(start + depth * 2.3 + angle);
    const to = (share: number): Point => [
      from[0] + Math.cos(angle + bend * share) * long * share * Math.cos(lift),
      from[1] + long * share * Math.sin(lift) + Math.sin(share * 5 + angle) * long * 0.05,
      from[2] + Math.sin(angle + bend * share) * long * share * Math.cos(lift),
    ];
    part.add(
      'wood',
      sweep({
        path: [from, to(0.35), to(0.7), to(1)],
        rows: pick(detail, 8, 4, 2),
        sides: pick(detail, 8, 5, 3),
        radius: (along: number) => thick * (1 - along * 0.55),
      }),
      { colour },
    );
    if (depth >= pick(detail, 3, 2, 1)) return;
    for (let child = 0; child < 3; child++)
      grow(
        to(0.6 + child * 0.2),
        angle + (child - 1) * 1.7 + 0.5 + start,
        0.35 + 0.35 * Math.sin(start + child * 2 + depth),
        long * 0.62,
        thick * 0.5,
        depth + 1,
      );
  };
  part.add(
    'wood',
    lathe(
      [
        [high * 0.12, 0],
        [high * 0.075, high * 0.06],
        [high * 0.06, high * 0.16],
      ],
      pick(detail, 10, 7, 5),
    ),
    { at: [x, y, z], colour },
  );
  grow([x, y, z], start, 1.4, high * 0.6, high * 0.062, 0);
}

/** A pointed roof on a round tower, covered in overlapping tiles. */
export function coneRoof(
  part: Part,
  [x, y, z]: Point,
  radius: number,
  high: number,
  colours: readonly string[],
  detail: Detail,
): void {
  part.add('matte', new CylinderGeometry(0.02, radius, high, pick(detail, 28, 16, 9)), {
    at: [x, y + high / 2, z],
    colour: colours[0] as string,
  });
  if (detail === 2) return;
  const slope = Math.atan2(high, radius);
  const long = Math.hypot(high, radius);
  const rows = Math.round(long / pick(detail, 0.42, 0.75, 1));
  for (let row = 0; row < rows; row++) {
    const up = (row + 0.5) / rows;
    const out = radius * (1 - up) + 0.06;
    const count = Math.max(5, Math.round((Math.PI * 2 * out) / pick(detail, 0.4, 0.7, 1)));
    for (let tile = 0; tile < count; tile++) {
      const angle = ((tile + (row % 2) / 2) / count) * Math.PI * 2;
      const slate = new Part();
      slate.box('matte', [((Math.PI * 2 * out) / count) * 1.02, 0.05, (long / rows) * 1.25], {
        turn: [slope - 0.08, 0, 0],
        colour: colours[(row * 3 + tile * 5) % colours.length] as string,
        vary: 0.1,
      });
      part.join(slate, {
        at: [x + Math.cos(angle) * out, y + up * high, z + Math.sin(angle) * out],
        turn: [0, Math.PI / 2 - angle, 0],
      });
    }
  }
}
