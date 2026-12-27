import type { BufferGeometry } from 'three';
import type { Ground } from '../../simulation/building/ground.ts';
import type { PlacedScene, TunnelRoom } from '../../simulation/coaster/scenes.ts';
import type { TrackLayout } from '../../simulation/coaster/pieces.ts';
import type { TrackFrame } from '../../simulation/coaster/track.ts';
import type { Scene } from '../../simulation/content/schema.ts';
import type { Vector } from '../../simulation/vector.ts';
import type { Pulses } from './pulses.ts';
import { beside, meshOf, tint } from './shapes.ts';
import type { Timbers } from './timbers.ts';

/** Tunnels that follow the track, round bends and up slopes. */

type Tunnel = Extract<Scene, { kind: 'tunnel' }>;

export interface TunnelParts {
  readonly wood: Timbers;
  readonly metal: Timbers;
  readonly lights: Timbers;
  readonly crystals: Timbers;
  /** Hoops, drawn as square bars bent into rings. */
  readonly hoops: Timbers;
  readonly pulses: Pulses;
}

/** The same rough number for the same place every time, from 0 to 1. */
const rough = (a: number, b: number): number => {
  const value = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

/** The inside of the arch, from the floor on the left, over the top, to the floor on the right. */
type Arch = readonly (readonly [number, number])[];
const archOf = ({ halfWidth, above, below }: TunnelRoom): Arch => {
  const spring = above - halfWidth;
  const curve = Array.from({ length: 9 }, (_, index): [number, number] => {
    const angle = Math.PI * (1 - index / 8);
    return [Math.cos(angle) * halfWidth, spring + Math.sin(angle) * halfWidth];
  });
  return [[-halfWidth, -below], ...curve, [halfWidth, -below]];
};

/** Rock round the track. It stands on the ground, so a tunnel up a slope looks like a hillside. */
function rock(
  frames: readonly TrackFrame[],
  ground: Ground,
  colour: string,
  arch: Arch,
): BufferGeometry[] {
  const [inner, outer] = [[] as number[], [] as number[]];
  const [innerFaces, outerFaces] = [[] as number[], [] as number[]];
  const points = arch.length;
  const wide = points + 2;
  frames.forEach((frame, ring) => {
    arch.forEach(([across, above], index) => {
      const bump = (rough(ring, index) - 0.5) * 0.22;
      const reach = 1 + (index === 0 || index === points - 1 ? 0 : bump * 0.4 + 0.04);
      const { x, y, z } = beside(frame, across * reach, above * reach);
      inner.push(x, y, z);
    });
    const { position, right } = frame;
    const flat = Math.hypot(right.x, right.z) || 1;
    const [rx, rz] = [right.x / flat, right.z / flat];
    const shell = arch.map(([across, above], index): Vector => {
      const lump = 1.16 + rough(ring * 1.7, index + 20) * 0.26;
      return beside(frame, across * lump, above * lump + 0.12);
    });
    // The sides go on down to the ground, a little wider at the bottom.
    const foot = (side: number, index: number): Vector => {
      const edge = shell[index === 0 ? 0 : points - 1] as Vector;
      const low = ground.heightAt(edge.x, edge.z) - 0.4;
      const drop = Math.max(0, edge.y - low);
      const out = side * drop * (0.1 + rough(ring, index + 40) * 0.1);
      return { x: edge.x + rx * out, y: Math.min(low, position.y), z: edge.z + rz * out };
    };
    for (const { x, y, z } of [foot(-1, 0), ...shell, foot(1, points)]) outer.push(x, y, z);
    if (ring === frames.length - 1) return;
    for (let index = 0; index < points - 1; index++) {
      const a = ring * points + index;
      innerFaces.push(a, a + points, a + 1, a + 1, a + points, a + points + 1);
    }
    for (let index = 0; index < wide - 1; index++) {
      const a = ring * wide + index;
      outerFaces.push(a, a + 1, a + wide, a + 1, a + wide + 1, a + wide);
    }
  });
  // Both mouths are closed between the arch and the outside.
  const ends = [...inner, ...outer];
  const endFaces: number[] = [];
  const shift = inner.length / 3;
  for (const [ring, flip] of [
    [0, false],
    [frames.length - 1, true],
  ] as const) {
    const quad = (a: number, b: number, c: number, d: number) =>
      flip ? endFaces.push(a, c, b, a, d, c) : endFaces.push(a, b, c, a, c, d);
    for (let index = 0; index < points - 1; index++) {
      const a = ring * points + index;
      const b = shift + ring * wide + index + 1;
      quad(a, a + 1, b + 1, b);
    }
    const first = shift + ring * wide;
    quad(ring * points, first + 1, first, ring * points);
    quad(
      ring * points + points - 1,
      first + wide - 1,
      first + wide - 2,
      ring * points + points - 1,
    );
  }
  const faceted = (positions: number[], faces: number[], shade: number) =>
    tint(
      meshOf(
        faces.flatMap((index) => positions.slice(index * 3, index * 3 + 3)),
        undefined,
        faces.map((_, index) => index),
      ),
      colour,
      shade,
    );
  return [
    faceted(inner, innerFaces, 0.62),
    faceted(outer, outerFaces, 1),
    faceted(ends, endFaces, 0.92),
  ];
}

/** Posts and a beam across the top, as in an old mine, with a lamp on every other one. */
function timberFrame(
  frame: TrackFrame,
  count: number,
  trim: string,
  parts: TunnelParts,
  { halfWidth, above, below }: TunnelRoom,
): void {
  const [x, top] = [halfWidth - 0.14, above - 0.62];
  const at = (across: number, height: number) => beside(frame, across, height);
  for (const side of [-1, 1]) {
    parts.wood.bar(at(side * x, -below), at(side * x, top), 0.22, 0.22, trim, frame.right);
    parts.wood.bar(at(side * x, top - 0.6), at(side * (x - 0.55), top), 0.14, 0.14, trim, frame.up);
  }
  parts.wood.bar(at(-x - 0.15, top + 0.1), at(x + 0.15, top + 0.1), 0.24, 0.22, trim, frame.up);
  if (count % 2 !== 0) return;
  const side = count % 4 === 0 ? 1 : -1;
  parts.metal.bar(
    at(side * (x - 0.12), top - 0.66),
    at(side * (x - 0.36), top - 0.66),
    0.05,
    0.05,
    '#3a3f45',
  );
  parts.lights.bar(
    at(side * (x - 0.36), top - 0.92),
    at(side * (x - 0.36), top - 0.68),
    0.16,
    0.16,
    '#ffd98a',
  );
}

/** A cluster of crystals growing out of the wall, and some more on the outside. */
function cluster(
  frame: TrackFrame,
  count: number,
  trim: string,
  { crystals }: TunnelParts,
  arch: Arch,
): void {
  const shades = [trim, '#7fd8ff', '#ff9be8', trim];
  for (let index = 0; index < 9; index++) {
    const place = 0.08 + rough(count, index) * 0.84;
    const step = place * (arch.length - 1);
    const [a, b] = [arch[Math.floor(step)], arch[Math.ceil(step)]];
    if (!a || !b) continue;
    const share = step - Math.floor(step);
    const [x, y] = [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share];
    // Short on the inside, where the riders are, and long on the outside.
    const isOutside = index % 3 === 0;
    const size = (isOutside ? 0.7 : 0.22) + rough(index, count) * (isOutside ? 0.9 : 0.26);
    const spin = (rough(count + 3, index) - 0.5) * 0.7;
    const { forward } = frame;
    const from = beside(frame, x * (isOutside ? 1.2 : 1.06), y * (isOutside ? 1.2 : 1.06));
    const reach = isOutside ? 1.2 + size * 0.6 : 1.06 - size * 0.55;
    const to = beside(frame, x * reach, y * reach);
    const tip = {
      x: to.x + forward.x * spin * size,
      y: to.y + forward.y * spin * size + (isOutside ? size * 0.3 : 0),
      z: to.z + forward.z * spin * size,
    };
    const colour = shades[Math.floor(rough(index + 7, count) * shades.length)] ?? trim;
    crystals.bar(from, tip, size * 0.34, size * 0.34, colour);
  }
}

/** A hoop that the train flies through, with a glow that runs round the inside. */
function hoop(
  frame: TrackFrame,
  distance: number,
  { colour, trim }: Tunnel,
  { hoops, pulses }: TunnelParts,
  { above }: TunnelRoom,
): void {
  const sides = 20;
  const [radius, middle] = [2.42, above - 2.04];
  const at = (index: number, out: number): Vector => {
    const angle = (index / sides) * Math.PI * 2;
    return beside(frame, Math.cos(angle) * out, middle + Math.sin(angle) * out);
  };
  for (let index = 0; index < sides; index++) {
    hoops.bar(at(index, radius), at(index + 1.06, radius), 0.42, 0.16, colour, frame.forward);
    pulses.bar(
      distance,
      at(index, radius - 0.13),
      at(index + 1, radius - 0.13),
      0.2,
      0.08,
      trim,
      frame.forward,
    );
  }
  // Boxes on the outside, as if something were charging them up.
  for (const index of [2.5, 7.5]) {
    hoops.bar(at(index, radius), at(index, radius + 0.42), 0.6, 0.5, colour, frame.forward);
  }
}

/** Draws one tunnel. Returns its rock, if it has any. */
export function tunnel(
  { stretch }: PlacedScene,
  scene: Tunnel,
  { frames, distances }: TrackLayout,
  ground: Ground,
  parts: TunnelParts,
  room: TunnelRoom,
): BufferGeometry[] {
  const arch = archOf(room);
  const inside: TrackFrame[] = [];
  const spacing = scene.lining === 'rings' ? 3.4 : 2.3;
  let [nextRing, nextFrame, count] = [stretch.from, stretch.from + spacing / 4, 0];
  frames.forEach((frame, index) => {
    const distance = distances[index] ?? 0;
    if (distance < stretch.from || distance > stretch.to + 0.01) return;
    if (distance >= nextRing || distance >= stretch.to - 0.02) {
      nextRing += 1.1;
      inside.push(frame);
    }
    if (distance < nextFrame) return;
    nextFrame += spacing;
    count++;
    if (scene.lining === 'rings') hoop(frame, distance, scene, parts, room);
    if (scene.lining === 'timbers') timberFrame(frame, count, scene.trim, parts, room);
    if (scene.lining === 'crystals') cluster(frame, count, scene.trim, parts, arch);
    if (scene.lining === 'rock' && count % 3 === 1)
      timberFrame(frame, count, scene.trim, parts, room);
  });
  return scene.lining === 'rings' || inside.length < 2
    ? []
    : rock(inside, ground, scene.colour, arch);
}
