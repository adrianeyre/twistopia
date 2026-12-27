import { BufferGeometry, Color, Float32BufferAttribute, IcosahedronGeometry, Vector3 } from 'three';
import oak from '../sources/oak-tree.ts';
import palm from '../sources/palm-tree.ts';
import pine from '../sources/pine-tree.ts';
import { Blades, choose, clump, spread } from './plants.ts';
import { Part, pick, random } from './part.ts';
import type { Detail } from './part.ts';
import type { Waterway } from './waterways.ts';

/** Ground, rocks and plants for Rides that stand in a landscape of their own. */

type Point = readonly [number, number, number];

const smooth = (share: number) => {
  const t = Math.min(1, Math.max(0, share));
  return t * t * (3 - 2 * t);
};

/** Soft bumps that are always the same at the same place. */
export const bumps = (x: number, z: number): number =>
  (Math.sin(x * 0.9 + z * 0.37) * Math.cos(z * 1.1 - x * 0.23) +
    0.5 * Math.sin(x * 2.3 - z * 1.7 + 1) +
    0.28 * Math.sin(x * 4.9 + z * 4.1)) /
  1.78;

export interface Ground {
  /** Half the size of the land. It slopes down to nothing at the edge. */
  readonly half: readonly [number, number];
  /** How high the banks are above the water. */
  readonly bank: number;
  /** How rough it is. */
  readonly rough: number;
  /** Metres from the edge in which it falls to the ground. */
  readonly margin: number;
  readonly hills?: readonly { x: number; z: number; radius: number; height: number }[];
  /** Hollows with water in them. */
  readonly pools?: readonly { x: number; z: number; radius: number; level: number }[];
  /** Level places for platforms and buildings, with the height of the land there. */
  readonly level?: readonly { x: number; z: number; width: number; depth: number; y: number }[];
}

/** Works out the height of land that rises and falls with a channel, and gives way to it. */
export function heightOf(way: Waterway, ground: Ground): (x: number, z: number) => number {
  const samples = Array.from({ length: Math.ceil(way.length / 0.4) }, (_, index) => {
    const [x, y, z] = way.at(index * 0.4, 0, 0);
    return { x, y, z };
  });
  const half = way.motion.halfWidth;
  return (x, z) => {
    let [sum, weight, near, level] = [0, 0, Infinity, 0];
    for (const sample of samples) {
      const square = (sample.x - x) ** 2 + (sample.z - z) ** 2;
      const share = 1 / (square * square + 0.01);
      sum += sample.y * share;
      weight += share;
      if (square < near) [near, level] = [square, sample.y];
    }
    const away = Math.sqrt(near) - half;
    let height = sum / weight + ground.bank + bumps(x, z) * ground.rough;
    for (const hill of ground.hills ?? []) {
      const out = Math.hypot(hill.x - x, hill.z - z) / hill.radius;
      height += hill.height * (1 - smooth(out)) * (1 + bumps(x * 1.7, z * 1.7) * 0.25);
    }
    const edge = Math.min(ground.half[0] - Math.abs(x), ground.half[1] - Math.abs(z));
    height *= smooth(edge / ground.margin);
    for (const place of ground.level ?? []) {
      const out = Math.max(
        Math.abs(place.x - x) - place.width / 2,
        Math.abs(place.z - z) - place.depth / 2,
        0,
      );
      height = place.y + (height - place.y) * smooth(out / 0.9);
    }
    for (const pool of ground.pools ?? []) {
      const out = Math.hypot(pool.x - x, pool.z - z) - pool.radius;
      height = pool.level - 0.9 + (height - pool.level + 0.9) * smooth((out + 0.15) / 0.8);
    }
    // The bank drops into the water, and never stands in the way of a boat.
    const bed = level - 0.9;
    return bed + (height - bed) * smooth((away + 0.1) / 0.85);
  };
}

/** Covers the land in grass, with rock wherever it is steep and mud beside the water. */
export function land(
  part: Part,
  { half }: Ground,
  height: (x: number, z: number) => number,
  { grass, rock, shore }: { grass: readonly string[]; rock: readonly string[]; shore: string },
  detail: Detail,
): void {
  const cell = pick(detail, 0.42, 0.75, 1.5);
  const [columns, rows] = [Math.ceil((half[0] * 2) / cell), Math.ceil((half[1] * 2) / cell)];
  const point = (column: number, row: number): Vector3 => {
    const isEdge = column === 0 || row === 0 || column === columns || row === rows;
    // Points are not in straight lines, or the banks would look like steps.
    const stray = isEdge ? 0 : cell * 0.28;
    const x =
      (column / columns) * half[0] * 2 - half[0] + stray * Math.sin(column * 7.3 + row * 3.1);
    const z = (row / rows) * half[1] * 2 - half[1] + stray * Math.cos(column * 4.7 + row * 8.9);
    return new Vector3(x, height(x, z), z);
  };
  const points = Array.from({ length: rows + 1 }, (_, row) =>
    Array.from({ length: columns + 1 }, (__, column) => point(column, row)),
  );
  const [positions, colours, indices]: [number[], number[], number[]] = [[], [], []];
  const [a, b] = [new Color(), new Color()];
  const at = (column: number, row: number) =>
    points[Math.min(rows, Math.max(0, row))]?.[Math.min(columns, Math.max(0, column))] as Vector3;
  points.forEach((line, row) =>
    line.forEach((place, column) => {
      positions.push(place.x, place.y - (place.y < 0.03 ? 0.05 : 0), place.z);
      const [dx, dz] = [
        at(column + 1, row).y - at(column - 1, row).y,
        at(column, row + 1).y - at(column, row - 1).y,
      ];
      const steep = smooth((Math.hypot(dx, dz) / (cell * 2) - 0.75) / 0.6);
      const patch = (bumps(place.x * 1.3 + 5, place.z * 1.3) + 1) / 2;
      const shade = (list: readonly string[]) =>
        list[Math.min(list.length - 1, Math.floor(patch * list.length))] as string;
      // Layers in the rock run level.
      const layer = Math.floor(place.y * 2.6 + bumps(place.x, place.z) * 0.7);
      b.set(rock[((layer % rock.length) + rock.length) % rock.length] as string);
      a.set(shade(grass)).lerp(b, steep);
      const wet =
        height(place.x + 0.5, place.z) < place.y - 0.32 ||
        height(place.x, place.z + 0.5) < place.y - 0.32;
      if (wet && steep < 0.5) a.lerp(b.set(shore), 0.6);
      a.multiplyScalar(0.93 + random() * 0.14);
      colours.push(a.r, a.g, a.b);
      if (row === rows || column === columns) return;
      const corner = row * (columns + 1) + column;
      const [right, below, across] = [corner + 1, corner + columns + 1, corner + columns + 2];
      const heights = [
        place.y,
        at(column + 1, row).y,
        at(column, row + 1).y,
        at(column + 1, row + 1).y,
      ];
      if (heights.every((each) => each < 0.02)) return;
      if ((row + column) % 2) indices.push(corner, below, right, right, below, across);
      else indices.push(corner, below, across, corner, across, right);
    }),
  );
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  part.add('matte', geometry);
}

/** One boulder, with flat faces and a lighter top. */
export function rock(
  part: Part,
  at: Point,
  size: number | Point,
  detail: Detail,
  colours: readonly [string, string] = ['#8a8478', '#a9a294'],
): void {
  const shape = new IcosahedronGeometry(1, pick(detail, 1, 1, 0));
  const position = shape.getAttribute('position');
  const [p, q, r] = [random() * 9, random() * 9, random() * 9];
  for (let index = 0; index < position.count; index++) {
    const [x, y, z] = [position.getX(index), position.getY(index), position.getZ(index)];
    const lump =
      1 + 0.24 * Math.sin(x * 2.7 + p) * Math.cos(z * 2.9 + q) + 0.1 * Math.sin(y * 5 + r + x * 4);
    // Cut off flat in a few directions, as stone breaks.
    const cut = Math.min(1, 0.86 / Math.max(0.6, Math.abs(x * 0.8 + y * 0.35 + z * 0.4)));
    position.setXYZ(index, x * lump * cut, y * lump * cut * 0.86, z * lump * cut);
  }
  shape.computeVertexNormals();
  part.add('matte', shape, {
    at,
    size,
    turn: [0, random() * 6.28, 0],
    colour: (_, __, ___, normal) => (normal.y > 0.45 ? colours[1] : colours[0]),
    vary: 0.1,
  });
}

/** Trees that the park has too. They are simpler here, because a Ride has a lot else to draw. */
const TREES = { pine, palm, oak } as const;
export function tree(
  part: Part,
  kind: keyof typeof TREES,
  at: Point,
  height: number,
  detail: Detail,
): void {
  const usual = { pine: 7.8, palm: 6.6, oak: 6.4 }[kind];
  const whole = TREES[kind].build(detail === 0 ? 1 : 2) as { readonly static: Part };
  part.join(whole.static, { at, size: height / usual, turn: [0, random() * 6.28, 0] });
}

/** A round bush of leaves, with flowers if it has a colour for them. */
export function bush(
  part: Part,
  [x, y, z]: Point,
  size: number,
  detail: Detail,
  greens: readonly string[] = ['#3f7d3c', '#4f9146', '#356c38'],
  flower?: string,
): void {
  part.add(
    'leaf',
    clump([size, size * 0.72, size], pick(detail, 10, 7, 5), pick(detail, 7, 5, 3), 0.16),
    {
      at: [x, y + size * 0.35, z],
      colour: greens[0] ?? '#3f7d3c',
      vary: 0.08,
    },
  );
  if (detail === 2) return;
  const blades = new Blades();
  const leaves = pick(detail, 40, 16, 0);
  for (let leaf = 0; leaf < leaves; leaf++) {
    const [turn, rise] = [leaf * 2.4, random()];
    const flat = Math.sqrt(1 - rise * rise * 0.92);
    const out = new Vector3(Math.sin(turn) * flat, rise * 0.85, Math.cos(turn) * flat);
    const base = new Vector3(x, y + size * 0.3, z).addScaledVector(out, size * 0.82);
    blades.add({
      base,
      tip: base
        .clone()
        .addScaledVector(out, size * spread(0.22, 0.42))
        .add(new Vector3(0, size * 0.1, 0)),
      width: size * 0.24,
      facing: out
        .clone()
        .add(new Vector3(0, 0.6, 0))
        .normalize(),
      colour: choose(greens),
      lift: 0.02,
    });
    if (flower && detail === 0 && leaf % 4 === 0) {
      blades.bloom(
        base.clone().addScaledVector(out, size * 0.22),
        out.normalize(),
        0.085,
        5,
        flower,
        '#f7d154',
      );
    }
  }
  part.add('leaf', blades.geometry());
}

/** Long leaves that arch out from one place: ferns, reeds and jungle plants. */
export function fern(
  part: Part,
  [x, y, z]: Point,
  size: number,
  detail: Detail,
  { greens = ['#4c9a48', '#5dac52', '#3c8340'], wide = 0.2, upright = 0.55 } = {},
): void {
  const blades = new Blades();
  const leaves = pick(detail, 11, 7, 4);
  const start = random() * 6;
  for (let leaf = 0; leaf < leaves; leaf++) {
    const turn = start + (leaf / leaves) * Math.PI * 2;
    const reach = size * spread(0.75, 1.1);
    const out = new Vector3(Math.sin(turn), 0, Math.cos(turn));
    const place = (share: number) =>
      new Vector3(x, y, z)
        .addScaledVector(out, reach * share * (1 - upright * 0.45))
        .setY(y + reach * (upright * 2.1 * share - (0.6 + upright) * share * share));
    const pieces = pick(detail, 4, 2, 1);
    for (let piece = 0; piece < pieces; piece++) {
      const [from, to] = [piece / pieces, (piece + 1) / pieces];
      blades.add({
        base: place(Math.max(0, from - 0.1)),
        tip: place(to),
        width: size * wide * Math.sin(Math.PI * (0.2 + 0.7 * ((from + to) / 2))) * 1.4,
        facing: out.clone().multiplyScalar(0.35).setY(1).normalize(),
        colour: choose(greens),
        blunt: piece < pieces - 1 ? 0.8 : 0,
      });
    }
  }
  part.add('leaf', blades.geometry());
}

/** Short tufts of grass. */
export function tufts(
  part: Part,
  places: readonly Point[],
  detail: Detail,
  greens: readonly string[] = ['#6c9c48', '#7dad52', '#5b8c42'],
): void {
  if (detail === 2) return;
  const blades = new Blades();
  for (const [x, y, z] of places) {
    for (let blade = 0; blade < pick(detail, 7, 3, 0); blade++) {
      const base = new Vector3(x + spread(-0.1, 0.1), y - 0.03, z + spread(-0.1, 0.1));
      blades.add({
        base,
        tip: base
          .clone()
          .add(new Vector3(spread(-0.13, 0.13), spread(0.18, 0.36), spread(-0.13, 0.13))),
        width: 0.05,
        facing: new Vector3(0, 1, 0),
        colour: choose(greens),
      });
    }
  }
  part.add('leaf', blades.geometry());
}

/** Places spread over an area at random, but only where `fits` allows, and never too close. */
export function scatter(
  count: number,
  [halfWidth, halfDepth]: readonly [number, number],
  apart: number,
  fits: (x: number, z: number) => boolean,
): [number, number][] {
  const found: [number, number][] = [];
  for (let attempt = 0; attempt < count * 40 && found.length < count; attempt++) {
    const [x, z] = [spread(-halfWidth, halfWidth), spread(-halfDepth, halfDepth)];
    if (!fits(x, z) || found.some((other) => Math.hypot(other[0] - x, other[1] - z) < apart))
      continue;
    found.push([x, z]);
  }
  return found;
}
