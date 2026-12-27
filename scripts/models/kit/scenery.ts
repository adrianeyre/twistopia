import { Color, DodecahedronGeometry, Vector3 } from 'three';
import type { BufferGeometry } from 'three';
import { bar, sheet, tube } from './fairground.ts';
import { cutout, polygon } from './buildings.ts';
import { Part, pick } from './part.ts';
import type { Detail } from './part.ts';
import { Blades, clump, spread, sweep } from './plants.ts';

/** Rocks, palms, ferns and vines, for wild places inside and out. */

type Point = readonly [number, number, number];

/** Flat faces instead of smooth ones, as on broken rock. */
export function faceted(geometry: BufferGeometry): BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  flat.computeVertexNormals();
  return flat;
}

/** The same bump always lies in the same place, so that rocks which meet agree with each other. */
export const bump = (x: number, y: number, z: number): number =>
  Math.sin(x * 1.31 + z * 0.7) * 0.4 +
  Math.sin(y * 1.9 + x * 0.6 + 2) * 0.3 +
  Math.sin(z * 1.7 - y * 1.1 + 4) * 0.3;

/** A boulder that sits on the ground. */
export function boulder(
  part: Part,
  [x, y, z]: Point,
  size: Point,
  colour: string,
  detail: Detail,
  turn = x * 1.7 + z,
): void {
  const shape =
    detail === 2 ? new DodecahedronGeometry(1, 0) : clump([1, 1, 1], pick(detail, 9, 7, 5), 6, 0.2);
  const tint = new Color();
  part.add('matte', faceted(shape), {
    at: [x, y + size[1] * 0.55, z],
    size,
    turn: [0, turn, 0],
    colour: (px, py, pz) =>
      tint.set(colour).multiplyScalar(0.86 + 0.2 * bump(px * 2.3, py * 2.3, pz * 2.3)),
  });
}

/** A fern, or any plant whose leaves arch out from one place. */
export function fern(
  part: Part,
  [x, y, z]: Point,
  size: number,
  colour: string,
  detail: Detail,
  leaves = 9,
): void {
  const blades = new Blades();
  const count = pick(detail, leaves, Math.ceil(leaves * 0.7), 4);
  const pieces = pick(detail, 4, 2, 1);
  for (let leaf = 0; leaf < count; leaf++) {
    const angle = ((leaf + spread(-0.25, 0.25)) / count) * Math.PI * 2;
    const [reach, rise] = [spread(0.8, 1.1), spread(0.75, 1.15)];
    const at = (share: number) =>
      new Vector3(
        Math.sin(angle) * reach * share,
        rise * share * (1.5 - 1.05 * share),
        Math.cos(angle) * reach * share,
      );
    const light = new Color(colour).multiplyScalar(spread(0.8, 1.15));
    for (let piece = 0; piece < pieces; piece++) {
      const [from, to] = [at(piece / pieces), at((piece + 1.12) / pieces)];
      const share = (piece + 0.5) / pieces;
      blades.add({
        base: from,
        tip: to,
        width: 0.34 * Math.sin(Math.PI * (0.22 + 0.72 * share)),
        facing: new Vector3(-Math.sin(angle) * 0.3, 1, -Math.cos(angle) * 0.3).normalize(),
        colour: light,
        blunt: piece === pieces - 1 ? 0 : 0.8,
      });
    }
  }
  part.add('leaf', blades.geometry(), { at: [x, y, z], size });
}

/** A palm with a curved, ringed trunk. */
export function palm(
  part: Part,
  [x, y, z]: Point,
  high: number,
  lean: number,
  detail: Detail,
  greens: readonly string[] = ['#4f9440', '#5ba145', '#6bab4c'],
): void {
  const sway = Math.sin(x * 3.1 + z * 1.7) * Math.PI;
  const [tx, tz] = [Math.sin(sway) * lean, Math.cos(sway) * lean];
  const top: Point = [x + tx, y + high, z + tz];
  part.add(
    'wood',
    sweep({
      path: [
        [x, y - 0.1, z],
        [x + tx * 0.15, y + high * 0.4, z + tz * 0.15],
        [x + tx * 0.5, y + high * 0.75, z + tz * 0.5],
        top,
      ],
      rows: pick(detail, 22, 10, 3),
      sides: pick(detail, 9, 6, 4),
      radius: (along, _side, row) =>
        (0.16 - 0.07 * along + (detail < 2 && row % 2 ? 0.02 : 0)) * (high / 4) ** 0.5,
    }),
    { colour: '#8d6a45', vary: 0.1 },
  );
  const blades = new Blades();
  const count = pick(detail, 13, 9, 6);
  const pieces = pick(detail, 6, 3, 2);
  for (let frond = 0; frond < count; frond++) {
    const angle = ((frond + spread(-0.2, 0.2)) / count) * Math.PI * 2;
    const [out, rise, fall] = [spread(1.4, 1.75), spread(0.55, 1.2), spread(1.3, 1.7)];
    const at = (share: number) =>
      new Vector3(
        Math.sin(angle) * out * share,
        rise * share * 1.6 - fall * share * share,
        Math.cos(angle) * out * share,
      );
    const colour = new Color(greens[frond % greens.length] as string);
    const across = new Vector3(Math.cos(angle), 0, -Math.sin(angle));
    for (let piece = 0; piece < pieces; piece++) {
      const [from, to] = [at(piece / pieces), at((piece + 1) / pieces)];
      const share = (piece + 0.5) / pieces;
      const long = 0.5 * Math.sin(Math.PI * (0.15 + 0.8 * share)) ** 0.7;
      // Each piece of the spine has a leaflet to either side, hanging down a little.
      for (const side of [-1, 1]) {
        for (const start of detail === 0 ? [from, from.clone().lerp(to, 0.5)] : [from]) {
          blades.add({
            base: start,
            tip: start
              .clone()
              .addScaledVector(across, side * long)
              .add(to.clone().sub(from).multiplyScalar(1.1))
              .add(new Vector3(0, -long * 0.55, 0)),
            width: pick(detail, 0.13, 0.26, 0.4),
            facing: new Vector3(-Math.sin(angle) * 0.2, 1, -Math.cos(angle) * 0.2).normalize(),
            colour: colour.clone().multiplyScalar(spread(0.85, 1.1)),
          });
        }
      }
    }
  }
  part.add('leaf', blades.geometry(), { at: top, size: (high / 4) ** 0.4 });
}

/** A vine that hangs from high up, with leaves along it. */
export function vine(part: Part, [x, y, z]: Point, long: number, detail: Detail): void {
  if (detail === 2) return;
  const drift = Math.sin(x * 5 + z * 3) * 0.12;
  bar(part, 'wood', [x, y, z], [x + drift, y - long, z], 0.014, '#4c6b34', 2);
  const blades = new Blades();
  const count = Math.round(long * pick(detail, 6, 3, 0));
  for (let leaf = 0; leaf < count; leaf++) {
    const share = (leaf + 0.5) / count;
    const base = new Vector3(drift * share, -long * share, 0);
    const angle = leaf * 2.4;
    const out = new Vector3(Math.sin(angle), -0.55, Math.cos(angle)).multiplyScalar(0.2);
    blades.add({
      base,
      tip: base.clone().add(out),
      width: 0.13,
      facing: new Vector3(0, 0.8, 0.6),
      colour: leaf % 2 ? '#5a9a43' : '#467f3a',
    });
  }
  part.add('leaf', blades.geometry(), { at: [x, y, z] });
}

/** Hills and treetops painted on a wall, cut out and set one behind another. They face +Z. */
export function skyline(
  long: number,
  low: number,
  high: number,
  bumps: number,
  start: number,
  detail: Detail,
): BufferGeometry {
  const count = bumps * pick(detail, 8, 4, 2);
  const points: [number, number][] = [
    [long / 2, 0],
    [-long / 2, 0],
  ];
  for (let index = 0; index <= count; index++) {
    const along = (index / count) * bumps;
    const lift =
      0.5 + 0.28 * Math.sin(along * 2.9 + start) + 0.22 * Math.sin(along * 5.3 + start * 3);
    points.push([(index / count - 0.5) * long, low + (high - low) * lift]);
  }
  return cutout(polygon(points), 0.02, detail, 1);
}

/** Rock that covers a flat rectangle, standing out unevenly from it. `at` places u and v. */
export const rockFace = (
  across: number,
  up: number,
  at: (u: number, v: number) => [number, number, number],
  flip = false,
): BufferGeometry => faceted(sheet(across, up, at, flip));

export const rope = (part: Part, points: readonly Point[], thick: number, detail: Detail): void => {
  part.add('cloth', tube(points, thick, detail === 0 ? 1 : detail), { colour: '#c9a66b' });
};
