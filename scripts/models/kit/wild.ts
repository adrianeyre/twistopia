import { Color, IcosahedronGeometry, SphereGeometry, Vector3 } from 'three';
import { sheet } from './fairground.ts';
import { pick, random } from './part.ts';
import type { Detail, Part } from './part.ts';
import { Blades, choose, spread, sweep } from './plants.ts';
import type { Form } from './sculpt.ts';

/** Rope, sand, weathered stone and jungle leaves, for scenery that belongs to a theme. */

export type Spot = readonly [number, number, number];

/** Smooth lumps from about -1 to 1. The same place always gives the same number. */
export const lumps = (x: number, y: number, z: number, size: number): number =>
  (Math.sin((x * 1.7 + y * 0.9) / size + 1.3) * Math.cos((z * 1.9 - y * 1.1) / size + 0.4) +
    Math.sin((x * 3.1 - z * 2.3) / size) * Math.cos((y * 3.7 + x * 0.6) / size + 2) * 0.6) /
  1.4;

/** Makes a form look worn, as if by many years of weather. */
export const worn =
  (form: Form, depth: number, size: number): Form =>
  (x, y, z) =>
    form(x, y, z) + lumps(x, y, z, size) * depth + lumps(z, x, y, size * 0.37) * depth * 0.4;

/** Old stone: darker in patches, green where moss can settle, and pale on worn edges. */
export function mossy(stone: string, moss: string, share = 0.5) {
  const [grey, green, paint] = [new Color(stone), new Color(moss), new Color()];
  return (x: number, y: number, z: number, normal: Vector3): Color => {
    const patch = lumps(x, y, z, 0.42) * 0.5 + 0.5;
    const flat = Math.max(0, normal.y);
    const wet = Math.max(0, 1 - y * 1.6) * 0.5;
    const cover = Math.min(1, Math.max(0, (flat * 1.1 + wet + patch * 0.7 - 1.35 + share) * 3));
    paint.copy(grey).multiplyScalar(0.82 + patch * 0.3 + lumps(x, y, z, 0.11) * 0.06);
    return paint.lerp(green, cover * 0.85).clone();
  };
}

/** A low heap of sand with ripples, that runs out to nothing at its edge. */
export function sand(part: Part, [x, y, z]: Spot, [wide, tall, deep]: Spot, detail: Detail): void {
  const pale = new Color('#e6d09a');
  const dark = new Color('#cbb076');
  part.add(
    'matte',
    sheet(pick(detail, 48, 24, 12), pick(detail, 10, 5, 2), (u, v) => {
      const angle = u * Math.PI * 2;
      const edge = 1 + 0.09 * Math.sin(angle * 3 + 1) + 0.06 * Math.sin(angle * 7);
      const out = (1 - v) * edge;
      const height = tall * (1 - (1 - v) ** 2) * (1 + 0.1 * Math.sin(angle * 5 + v * 3));
      const ripple = detail === 0 ? Math.sin(out * 26 + Math.sin(angle * 4)) * 0.008 * v : 0;
      return [Math.sin(angle) * out * wide, height + ripple - 0.012, Math.cos(angle) * out * deep];
    }),
    {
      at: [x, y, z],
      colour: (px, py, pz) => pale.clone().lerp(dark, 0.5 + 0.5 * lumps(px, py, pz, 0.3)),
    },
  );
}

/** Rope along some points, with its strands twisted round each other. */
export function rope(
  part: Part,
  path: readonly Spot[],
  thick: number,
  detail: Detail,
  colour = '#c9ab72',
): void {
  let length = 0;
  path.slice(1).forEach((point, index) => {
    const from = path[index] as Spot;
    length += Math.hypot(point[0] - from[0], point[1] - from[1], point[2] - from[2]);
  });
  const rows = Math.max(3, Math.round((length / thick) * pick(detail, 0.62, 0.2, 0.06)));
  const strands = 3;
  part.add(
    'cloth',
    sweep({
      path,
      rows,
      sides: pick(detail, 9, 5, 3),
      radius: (_, side) => thick * (detail === 0 && side % strands === 0 ? 0.72 : 1),
      twist: detail === 0 ? length / (thick * 9) : 0,
    }),
    { colour },
  );
}

/** Rope wound flat, as sailors leave it on a deck. */
export function coil(part: Part, [x, y, z]: Spot, radius: number, thick: number, detail: Detail) {
  const turns = 3;
  const steps = pick(detail, 40, 22, 10);
  const path = Array.from({ length: steps + 1 }, (_, index): Spot => {
    const share = index / steps;
    const angle = share * turns * Math.PI * 2;
    const out = radius - Math.abs(((share * turns) % 1) - 0.5) * thick * 0.4;
    return [
      x + Math.sin(angle) * out,
      y + thick + share * turns * thick * 1.7,
      z + Math.cos(angle) * out,
    ];
  });
  rope(part, path, thick, detail === 0 ? 1 : detail);
}

export interface Crown {
  /** Clumps of leaves: middle, then radius. */
  readonly clumps: readonly (readonly [number, number, number, number])[];
  readonly each: number;
  readonly size: number;
  readonly greens: readonly string[];
  /** The colours of the solid middles, above and below. */
  readonly dark: readonly [string, string];
  /** How flat the clumps are. 1 is round. */
  readonly squash?: number;
}

/** A tree's leaves: solid middles, covered in single leaves that are lit as one soft shape. */
export function crown(part: Part, look: Crown, detail: Detail): void {
  const { clumps, each, size, greens, dark, squash = 1 } = look;
  const blades = new Blades();
  for (const [x, y, z, radius] of clumps) {
    part.add('leaf', new IcosahedronGeometry(1, pick(detail, 2, 1, 1)), {
      at: [x, y, z],
      size: [
        radius * (detail === 2 ? 1 : 0.88),
        radius * squash * (detail === 2 ? 1 : 0.88),
        radius * (detail === 2 ? 1 : 0.88),
      ],
      turn: [0, x + z, 0],
      colour: (_x, py) => (py > y ? dark[0] : dark[1]),
      vary: 0.08,
    });
    const count = Math.round(each * pick(detail, 1, 0.28, 0));
    const leaf = size * pick(detail, 1, 1.8, 1);
    for (let index = 0; index < count; index++) {
      const out = new Vector3(random() - 0.5, random() - 0.4, random() - 0.5).normalize();
      const middle = new Vector3(out.x, out.y * squash, out.z)
        .multiplyScalar(radius * spread(0.86, 1.08))
        .add(new Vector3(x, y, z));
      const along = new Vector3(random() - 0.5, random() - 0.75, random() - 0.5)
        .addScaledVector(out, 0.35)
        .normalize()
        .multiplyScalar(leaf * spread(0.7, 1.3));
      const light = 0.72 + 0.34 * (out.y * 0.5 + 0.5) + spread(-0.09, 0.09);
      blades.add({
        base: middle.clone().sub(along),
        tip: middle.clone().add(along),
        width: leaf,
        facing: out
          .clone()
          .add(new Vector3(0, 0.25, 0))
          .normalize(),
        colour: new Color(choose(greens)).multiplyScalar(light),
        lift: leaf * 0.12,
      });
    }
  }
  if (detail < 2) part.add('leaf', blades.geometry());
}

/** A creeper with leaves down its length. */
export function vine(
  part: Part,
  path: readonly Spot[],
  detail: Detail,
  {
    thick = 0.022,
    leaves = 14,
    size = 0.13,
  }: { thick?: number; leaves?: number; size?: number } = {},
): void {
  part.add(
    'leaf',
    sweep({
      path,
      rows: path.length * pick(detail, 5, 2, 1),
      sides: pick(detail, 6, 4, 3),
      radius: () => thick,
    }),
    { colour: '#4a6a2f' },
  );
  if (detail === 2) return;
  const blades = new Blades();
  const count = Math.round(leaves * pick(detail, 1, 0.5, 0));
  for (let index = 0; index < count; index++) {
    const place = ((index + 0.5) / count) * (path.length - 1);
    const [from, to] = [path[Math.floor(place)], path[Math.floor(place) + 1]] as [Spot, Spot];
    const share = place % 1;
    const at = new Vector3(
      from[0] + (to[0] - from[0]) * share,
      from[1] + (to[1] - from[1]) * share,
      from[2] + (to[2] - from[2]) * share,
    );
    const angle = index * 2.4;
    const out = new Vector3(Math.sin(angle), 0.35, Math.cos(angle)).normalize();
    blades.add({
      base: at,
      tip: at
        .clone()
        .addScaledVector(out, size)
        .add(new Vector3(0, -size * 0.7, 0)),
      width: size * 0.85,
      facing: out,
      colour: new Color(choose(['#5c9a3a', '#4b8632', '#74ad48'])).multiplyScalar(
        spread(0.85, 1.1),
      ),
      widest: 0.35,
      lift: size * 0.12,
    });
  }
  part.add('leaf', blades.geometry());
}

/** Broad blades of grass and small leaves round the foot of something. */
export function tufts(
  part: Part,
  spots: readonly Spot[],
  detail: Detail,
  { tall = 0.34, each = 9 }: { tall?: number; each?: number } = {},
): void {
  if (detail === 2) return;
  const blades = new Blades();
  for (const [x, y, z] of spots) {
    const count = Math.round(each * pick(detail, 1, 0.6, 0));
    for (let index = 0; index < count; index++) {
      const angle = random() * Math.PI * 2;
      const out = new Vector3(Math.sin(angle), 0, Math.cos(angle));
      const base = new Vector3(x, y, z).addScaledVector(out, 0.04);
      const high = tall * spread(0.6, 1.15);
      blades.add({
        base,
        tip: base
          .clone()
          .addScaledVector(out, high * 0.55)
          .add(new Vector3(0, high, 0)),
        width: 0.055,
        facing: out
          .clone()
          .add(new Vector3(0, 0.9, 0))
          .normalize(),
        colour: new Color(choose(['#5f9e3b', '#4b8632', '#7bb24c'])).multiplyScalar(
          spread(0.8, 1.08),
        ),
        lift: high * 0.14,
      });
    }
  }
  part.add('leaf', blades.geometry());
}

export interface Frond {
  readonly from: Vector3;
  /** Which way it grows, as an angle round the trunk. */
  readonly angle: number;
  readonly length: number;
  /** How far it climbs before it bends over, and how far its tip falls. */
  readonly rise: number;
  readonly fall: number;
  readonly leaflets: number;
  readonly wide: number;
  readonly greens: readonly string[];
}

/** One long leaf with leaflets on both sides of its stem, as on a fern or a palm. */
export function frond(part: Part, blades: Blades, look: Frond, detail: Detail): void {
  const { from, angle, length, rise, fall, leaflets, wide, greens } = look;
  const out = new Vector3(Math.sin(angle), 0, Math.cos(angle));
  const side = new Vector3(Math.cos(angle), 0, -Math.sin(angle));
  const at = (share: number): Vector3 =>
    from
      .clone()
      .addScaledVector(out, length * (share - share ** 3 * 0.18))
      .add(new Vector3(0, rise * Math.sin(share * Math.PI * 0.62) - fall * share ** 2.4, 0));
  if (detail < 2) {
    part.add(
      'leaf',
      sweep({
        path: [0, 0.25, 0.5, 0.75, 1].map(
          (share) => at(share).toArray() as [number, number, number],
        ),
        rows: pick(detail, 10, 5, 0),
        sides: pick(detail, 5, 3, 0),
        radius: (along) => 0.026 * (1 - along * 0.8),
      }),
      { colour: '#6b7a35' },
    );
  }
  if (detail === 2) {
    // From far away, a few whole pieces of leaf fill the same shape as many small ones.
    for (let piece = 0; piece < 4; piece++) {
      blades.add({
        base: at(piece / 4.6),
        tip: at(Math.min(1, piece / 4.6 + 0.36)),
        width: wide * (piece === 3 ? 0.6 : 1),
        facing: new Vector3(0, 1, 0),
        colour: greens[piece % greens.length] as string,
      });
    }
    return;
  }
  const count = Math.max(3, Math.round(leaflets * pick(detail, 1, 0.45, 0)));
  for (let index = 0; index < count; index++) {
    const share = 0.1 + (index / count) * 0.9;
    const base = at(share);
    const along = at(Math.min(1, share + 0.05))
      .sub(at(share - 0.05))
      .normalize();
    const size = wide * Math.sin(Math.min(1, share * 1.05) * Math.PI) ** 0.55 * 0.5 + wide * 0.06;
    for (const way of [-1, 1]) {
      const reach = side
        .clone()
        .multiplyScalar(way * size)
        .addScaledVector(along, size * 0.55);
      const tip = base
        .clone()
        .add(reach)
        .add(new Vector3(0, -size * 0.3, 0));
      blades.add({
        base,
        tip,
        width: (length / count) * 1.05,
        facing: new Vector3(way * side.x * 0.25, 1, way * side.z * 0.25).normalize(),
        colour: new Color(
          greens[(index + (way > 0 ? 1 : 0)) % greens.length] as string,
        ).multiplyScalar(spread(0.86, 1.1)),
        widest: 0.4,
        lift: size * 0.05,
      });
    }
  }
}

/** Smooth pebbles and stones, partly in the ground. */
export function pebbles(
  part: Part,
  spots: readonly (readonly [number, number, number])[],
  colours: readonly string[],
  detail: Detail,
): void {
  if (detail === 2) return;
  for (const [index, [x, z, size]] of spots.entries()) {
    part.add('matte', new SphereGeometry(size, pick(detail, 12, 7, 0), pick(detail, 8, 5, 0)), {
      at: [x, size * 0.2, z],
      size: [1.2, 0.62, 0.95],
      turn: [0, index * 1.7, 0],
      colour: colours[index % colours.length] as string,
      vary: 0.1,
    });
  }
}
