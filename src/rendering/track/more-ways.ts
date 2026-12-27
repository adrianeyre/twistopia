import { ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import type { BufferGeometry } from 'three';
import type { TrackFrame } from '../../simulation/coaster/track.ts';
import type { Pylon } from '../../simulation/rides/pylons.ts';
import type { Way } from '../../simulation/rides/way.ts';
import type { Vector } from '../../simulation/vector.ts';
import { CONCRETE, IRON, STEEL, WARM, bead, beside } from './castings.ts';
import type { Castings } from './castings.ts';
import { strip } from './shapes.ts';
import type { Timbers } from './timbers.ts';

/** Ways round the park other than rails, a beam or a cable: roads, canals, tramways and the sky. */

type Loop = readonly TrackFrame[];
const [STONE, KERB, LEAF] = ['#cfc6b2', '#e8e0cc', '#4f8f45'];

/** A low lamp on a painted post, on alternate sides of the way. */
function lamps(way: Way, side: number, foot: number, castings: Castings): void {
  way.frames.forEach((frame, index) => {
    if (way.isInStation(index) || index % 14 !== 0) return;
    const at = beside(frame, index % 28 === 0 ? side : -side, 0);
    const { x, z } = at;
    const y = at.y + foot;
    castings.add(
      'gloss',
      new CylinderGeometry(0.035, 0.06, 0.95, 8).translate(x, y + 0.47, z),
      way.definition.colour,
    );
    castings.add('bulb', bead({ x, y: y + 1.02, z }, 0.1), WARM);
    castings.add(
      'gloss',
      new CylinderGeometry(0.03, 0.15, 0.09, 10).translate(x, y + 1.14, z),
      way.definition.colour,
    );
  });
}

/** A smooth road between two kerbs, with a rail down the middle that guides the cars. */
export function road(way: Way, loop: Loop, castings: Castings): void {
  const { halfWidth, colour } = way.definition.motion.track;
  const half = halfWidth - 0.12;
  castings.add('matte', strip(loop, 0, -0.08, half * 2, 0.16), colour);
  for (const side of [-half, half]) {
    castings.add('matte', strip(loop, side, -0.03, 0.2, 0.2), KERB);
    castings.add('matte', strip(loop, side * 0.83, 0.002, 0.07, 0.012), '#fbf6ea');
  }
  castings.add('metal', strip(loop, 0, 0.015, 0.16, 0.03), IRON);
  castings.add('metal', strip(loop, 0, 0.04, 0.05, 0.05), STEEL);
  lamps(way, half + 0.02, 0.05, castings);
}

/** Rails sunk into a street of stone setts, with a wire overhead on ornamental posts. */
export function tramway(
  way: Way,
  loop: Loop,
  setts: Timbers,
  metal: Timbers,
  castings: Castings,
): void {
  const { halfWidth, above, colour } = way.definition.motion.track;
  const half = halfWidth - 0.15;
  const wire = above - 0.1;
  castings.add('matte', strip(loop, 0, -0.14, half * 2, 0.12), '#6f6a62');
  for (const side of [-half, half]) {
    castings.add('matte', strip(loop, side, -0.09, 0.2, 0.2), KERB);
  }
  for (const side of [-0.48, 0.48]) {
    castings.add('metal', strip(loop, side, -0.03, 0.08, 0.06), STEEL);
    castings.add('metal', strip(loop, side * 0.84, -0.045, 0.06, 0.05), IRON);
  }
  castings.add('metal', strip(loop, 0, wire, 0.03, 0.03), IRON);
  way.frames.forEach((frame, index) => {
    const next = loop[index + 1] as TrackFrame;
    for (const share of [0.17, 0.5, 0.83]) {
      const { position: a } = frame;
      const { position: b } = next;
      const row = {
        ...frame,
        position: { x: a.x + (b.x - a.x) * share, y: a.y, z: a.z + (b.z - a.z) * share },
      };
      // The rows are broken where the rails lie, and each stone is a shade of its own.
      for (const [from, to] of [
        [-half + 0.1, -0.94],
        [-0.92, -0.54],
        [-0.34, 0],
        [0.02, 0.34],
        [0.54, 0.92],
        [0.94, half - 0.1],
      ] as const) {
        setts.bar(beside(row, from, -0.04), beside(row, to, -0.04), 0.15, 0.08, colour);
      }
    }
    if (way.isInStation(index) || index % 26 !== 0) return;
    const side = halfWidth + 0.1;
    const [foot, head] = [beside(frame, side, -0.2), beside(frame, side, wire + 0.35)];
    const { x, z } = foot;
    const paint = way.definition.colour;
    castings.add(
      'gloss',
      new CylinderGeometry(0.06, 0.1, head.y - foot.y, 12).translate(x, (head.y + foot.y) / 2, z),
      paint,
    );
    castings.add(
      'gloss',
      new CylinderGeometry(0.13, 0.19, 0.7, 12).translate(x, foot.y + 0.35, z),
      paint,
    );
    castings.add('gold', bead({ x, y: head.y + 0.08, z }, 0.11), '#e2a93b');
    metal.bar(beside(frame, side, wire + 0.12), beside(frame, 0, wire + 0.12), 0.06, 0.06, paint);
    metal.bar(
      beside(frame, side, wire - 0.5),
      beside(frame, side * 0.45, wire + 0.1),
      0.045,
      0.045,
      paint,
    );
    metal.bar(beside(frame, 0, wire), beside(frame, 0, wire + 0.12), 0.05, 0.05, IRON);
    // A pair of globes, half-way up on the side away from the wire.
    for (const out of [0, 0.34]) {
      castings.add('bulb', bead(beside(frame, side + (out ? 0.06 : -0.3), 2.75), 0.14), WARM);
    }
    metal.bar(beside(frame, side - 0.3, 2.6), beside(frame, side + 0.06, 2.6), 0.04, 0.04, paint);
  });
}

/** Water between two walls of brick with stone along the top, and lily pads beside them. */
export function canal(way: Way, loop: Loop, castings: Castings): void {
  const { halfWidth, below, colour } = way.definition.motion.track;
  const wall = halfWidth - 0.17;
  castings.add('water', strip(loop, 0, -0.1, wall * 2 - 0.2, 0.2), '#2b7f8f');
  for (const side of [-wall, wall]) {
    castings.add('matte', strip(loop, side, 0.08 - below / 2, 0.3, below + 0.16), colour);
    castings.add('matte', strip(loop, side, 0.2, 0.42, 0.1), STONE);
    castings.add('matte', strip(loop, side * 1.02, 0.06 - below, 0.44, 0.14), STONE);
  }
  way.frames.forEach((frame, index) => {
    if (way.isInStation(index)) return;
    if (index % 14 === 0) {
      const { x, y, z } = beside(frame, index % 28 === 0 ? wall : -wall, 0.24);
      castings.add(
        'gloss',
        new CylinderGeometry(0.1, 0.14, 0.42, 10).translate(x, y + 0.2, z),
        IRON,
      );
      castings.add(
        'gloss',
        new CylinderGeometry(0.16, 0.13, 0.08, 10).translate(x, y + 0.42, z),
        IRON,
      );
      castings.add('bulb', bead({ x, y: y + 0.55, z }, 0.11), WARM);
    }
    if (index % 9 !== 4) return;
    for (const [out, size] of [
      [0.42, 0.2],
      [0.75, 0.14],
    ] as const) {
      const side = index % 2 ? 1 : -1;
      const { x, y, z } = beside(frame, side * (wall - out), 0.015);
      castings.add('leaf', new CylinderGeometry(size, size, 0.015, 9).translate(x, y, z), LEAF);
      if (out < 0.5 && index % 4 === 0) {
        castings.add('gloss', new ConeGeometry(0.09, 0.1, 6).translate(x, y + 0.05, z), '#f2a7bd');
      }
    }
  });
}

/** Two slim rails in the air, tied to a round spine under them. */
export function trestle(way: Way, loop: Loop, metal: Timbers, castings: Castings): void {
  const { colour } = way.definition.motion.track;
  for (const side of [-0.45, 0.45]) {
    castings.add('metal', strip(loop, side, -0.04, 0.08, 0.08), STEEL);
  }
  castings.add('gloss', strip(loop, 0, -0.42, 0.16, 0.2), colour);
  way.frames.forEach((frame, index) => {
    metal.bar(beside(frame, -0.45, -0.1), beside(frame, 0.45, -0.1), 0.06, 0.05, '#f6e8c8');
    for (const side of [-0.42, 0.42]) {
      if (index % 2 === 0) {
        metal.bar(beside(frame, side, -0.11), beside(frame, 0, -0.42), 0.05, 0.05, '#f6e8c8');
      }
    }
    if (index % 5 === 0) castings.add('bulb', bead(beside(frame, 0, -0.56), 0.06), WARM);
  });
}

/** A slim post for a trestle, with a head like a wine glass. */
export function trestlePost(
  { foot, top, forward }: Pylon,
  colour: string,
  metal: Timbers,
  castings: Castings,
): void {
  const tall = top.y - 0.5 - foot.y;
  if (tall < 0.4) return;
  const put = (shape: BufferGeometry, y: number) => shape.translate(foot.x, foot.y + y, foot.z);
  castings.add('gloss', put(new CylinderGeometry(0.09, 0.17, tall, 12), tall / 2), colour);
  castings.add('matte', put(new CylinderGeometry(0.4, 0.5, 0.34, 12), 0.08), CONCRETE);
  castings.add('gold', put(new CylinderGeometry(0.2, 0.2, 0.09, 12), 0.62), '#e2a93b');
  castings.add('gold', put(new CylinderGeometry(0.17, 0.12, 0.14, 12), tall - 0.7), '#e2a93b');
  for (const side of [-1, 1]) {
    const [x, z] = [-forward.z * side, forward.x * side];
    metal.bar(
      { x: foot.x, y: foot.y + tall - 0.7, z: foot.z },
      { x: foot.x + x * 0.42, y: top.y - 0.12, z: foot.z + z * 0.42 },
      0.07,
      0.07,
      colour,
    );
  }
}

/** A striped mast that shows an airship the way, with a lamp and a windsock. */
export function beacon({ foot, top, forward }: Pylon, colour: string, castings: Castings): void {
  const tall = Math.max(2, (top.y - foot.y) * 0.8);
  const bands = 7;
  const put = (shape: BufferGeometry, y: number) => shape.translate(foot.x, foot.y + y, foot.z);
  const wide = (share: number) => 0.2 - share * 0.11;
  for (let band = 0; band < bands; band++) {
    const [low, high] = [band / bands, (band + 1) / bands];
    castings.add(
      'gloss',
      put(new CylinderGeometry(wide(high), wide(low), tall / bands, 12), ((low + high) / 2) * tall),
      band % 2 ? '#fbf6ea' : colour,
    );
  }
  castings.add('matte', put(new CylinderGeometry(0.5, 0.62, 0.4, 14), 0.1), CONCRETE);
  castings.add('metal', put(new CylinderGeometry(0.36, 0.2, 0.12, 14), tall), IRON);
  castings.add(
    'metal',
    put(new TorusGeometry(0.36, 0.02, 6, 18).rotateX(Math.PI / 2), tall + 0.32),
    STEEL,
  );
  castings.add('bulb', put(new SphereGeometry(0.2, 12, 9), tall + 0.27), WARM);
  castings.add('gloss', put(new CylinderGeometry(0.02, 0.3, 0.2, 14), tall + 0.56), colour);
  // The windsock streams the way that the airships go.
  const turn = Math.atan2(forward.x, forward.z);
  const flow: Vector = { x: foot.x, y: foot.y + tall - 0.6, z: foot.z };
  for (const [index, paint] of [colour, '#fbf6ea', colour, '#fbf6ea'].entries()) {
    castings.add(
      'cloth',
      new CylinderGeometry(0.17 - index * 0.028, 0.198 - index * 0.028, 0.3, 12, 1, false)
        .rotateX(Math.PI / 2 + 0.16)
        .translate(0, -0.05 * index, 0.3 + index * 0.29)
        .rotateY(turn)
        .translate(flow.x, flow.y, flow.z),
      paint,
    );
  }
}
