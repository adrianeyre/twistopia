import { CylinderGeometry, Group, TorusGeometry } from 'three';
import type { BufferGeometry, InstancedMesh, Mesh } from 'three';
import type { TrackFrame } from '../../simulation/coaster/track.ts';
import { pylonsOf } from '../../simulation/rides/pylons.ts';
import type { Around, Pylon } from '../../simulation/rides/pylons.ts';
import type { Way } from '../../simulation/rides/way.ts';
import { CONCRETE, Castings, IRON, STEEL, WARM, bead, beside } from './castings.ts';
import { beacon, canal, road, tramway, trestle, trestlePost } from './more-ways.ts';
import { Timbers } from './timbers.ts';
import { strip } from './shapes.ts';

const [SLEEPER, BALLAST] = ['#6b4a30', '#8d857a'];
/** Half the distance between the rails of a railway. */
export const RAIL_GAUGE = 0.38;
/** The beam of a monorail. Its trains sit astride it. */
export const BEAM = { width: 0.62, height: 0.86 } as const;
/** Sleepers on a bed of stones, two rails, and a low lamp every so often. */
function railway(way: Way, loop: readonly TrackFrame[], wood: Timbers, castings: Castings): void {
  castings.add('matte', strip(loop, 0, -0.24, 1.9, 0.2), BALLAST);
  castings.add('matte', strip(loop, 0, -0.29, 2.3, 0.14), '#7b746a');
  for (const side of [-RAIL_GAUGE, RAIL_GAUGE]) {
    castings.add('metal', strip(loop, side, -0.035, 0.07, 0.07), STEEL);
    castings.add('metal', strip(loop, side, -0.085, 0.15, 0.03), IRON);
  }
  way.frames.forEach((frame, index) => {
    // Two for every point, evenly spaced.
    const next = loop[index + 1] as TrackFrame;
    wood.bar(beside(frame, -0.68, -0.12), beside(frame, 0.68, -0.12), 0.17, 0.09, SLEEPER);
    const half = {
      ...frame,
      position: {
        x: (frame.position.x + next.position.x) / 2,
        y: frame.position.y,
        z: (frame.position.z + next.position.z) / 2,
      },
    };
    wood.bar(beside(half, -0.68, -0.12), beside(half, 0.68, -0.12), 0.17, 0.09, SLEEPER);
    if (way.isInStation(index) || index % 14 !== 0) return;
    const side = index % 28 === 0 ? 1.32 : -1.32;
    const [foot, head] = [beside(frame, side, -0.32), beside(frame, side, 0.62)];
    castings.add(
      'gloss',
      new CylinderGeometry(0.035, 0.055, 0.95, 8).translate(foot.x, (foot.y + head.y) / 2, foot.z),
      '#2f5d46',
    );
    castings.add('bulb', bead({ ...head, y: head.y + 0.08 }, 0.1), WARM);
    castings.add(
      'gloss',
      new CylinderGeometry(0.03, 0.15, 0.09, 10).translate(head.x, head.y + 0.2, head.z),
      '#2f5d46',
    );
  });
}

/** A smooth concrete beam with a painted line, and lamps under it. */
function monorail(way: Way, loop: readonly TrackFrame[], castings: Castings): void {
  const { width, height } = BEAM;
  castings.add(
    'matte',
    strip(loop, 0, -height / 2, width, height),
    way.definition.motion.track.colour,
  );
  castings.add('matte', strip(loop, 0, -height - 0.05, width * 0.7, 0.12), CONCRETE);
  for (const side of [-1, 1]) {
    castings.add(
      'gloss',
      strip(loop, side * (width / 2 + 0.012), -height * 0.42, 0.03, 0.16),
      way.definition.colour,
    );
    castings.add(
      'metal',
      strip(loop, side * (width / 2 + 0.02), -height * 0.86, 0.05, 0.05),
      STEEL,
    );
  }
  way.frames.forEach((frame, index) => {
    if (index % 5 !== 0) return;
    castings.add('bulb', bead(beside(frame, 0, -height - 0.14), 0.07), WARM);
  });
}

/** One column with a head that spreads out to carry the beam. */
function column({ foot, top, forward }: Pylon, castings: Castings): void {
  const under = top.y - BEAM.height - 0.1;
  const tall = under - foot.y;
  if (tall < 0.4) return;
  const turn = Math.atan2(forward.x, forward.z);
  const post = (shape: BufferGeometry, y: number) =>
    shape.rotateY(turn).translate(foot.x, foot.y + y, foot.z);
  const head = Math.min(1.1, tall * 0.4);
  castings.add(
    'matte',
    post(new CylinderGeometry(0.3, 0.4, tall - head, 14), (tall - head) / 2),
    CONCRETE,
  );
  castings.add('matte', post(new CylinderGeometry(0.52, 0.3, head, 14), tall - head / 2), CONCRETE);
  castings.add('matte', post(new CylinderGeometry(0.62, 0.72, 0.3, 14), 0.1), '#bdb6a6');
  castings.add(
    'bulb',
    post(new TorusGeometry(0.33, 0.03, 6, 18).rotateX(Math.PI / 2), tall - head),
    WARM,
  );
}

/** A tall mast. It holds the cable on an arm, or in the middle of a big wheel. */
function mast(
  { foot, top, forward, wheel }: Pylon,
  colour: string,
  metal: Timbers,
  castings: Castings,
): void {
  const tall = top.y - foot.y + (wheel ? 0.5 : 0.35);
  castings.add(
    'gloss',
    new CylinderGeometry(0.13, 0.24, tall, 12).translate(foot.x, foot.y + tall / 2, foot.z),
    colour,
  );
  castings.add(
    'matte',
    new CylinderGeometry(0.42, 0.5, 0.36, 12).translate(foot.x, foot.y + 0.08, foot.z),
    CONCRETE,
  );
  castings.add('bulb', bead({ x: foot.x, y: foot.y + tall + 0.12, z: foot.z }, 0.13), WARM);
  for (const share of [0.35, 0.7]) {
    castings.add(
      'gloss',
      new CylinderGeometry(0.25 - share * 0.06, 0.26 - share * 0.06, 0.12, 12).translate(
        foot.x,
        foot.y + tall * share,
        foot.z,
      ),
      '#f6e8c8',
    );
  }
  if (wheel) {
    const rim = wheel - 0.05;
    const { x, z } = foot;
    const lie = (shape: BufferGeometry) => shape.rotateX(Math.PI / 2).translate(x, top.y, z);
    castings.add('metal', lie(new TorusGeometry(rim, 0.06, 8, 40)), STEEL);
    castings.add('gloss', lie(new TorusGeometry(rim - 0.14, 0.05, 6, 40)), colour);
    castings.add(
      'gloss',
      new CylinderGeometry(0.26, 0.3, 0.3, 14).translate(x, top.y, z),
      '#d9a441',
    );
    for (let spoke = 0; spoke < 8; spoke++) {
      const angle = (spoke / 8) * Math.PI * 2;
      const [dx, dz] = [Math.cos(angle), Math.sin(angle)];
      metal.bar(
        { x: x + dx * 0.2, y: top.y, z: z + dz * 0.2 },
        { x: x + dx * (rim - 0.1), y: top.y, z: z + dz * (rim - 0.1) },
        0.08,
        0.06,
        colour,
      );
      // Stays from the top of the mast keep the wheel level.
      metal.bar(
        { x, y: top.y + 0.42, z },
        { x: x + dx * rim * 0.75, y: top.y + 0.03, z: z + dz * rim * 0.75 },
        0.025,
        0.025,
        IRON,
      );
    }
    return;
  }
  // The arm reaches over the cable, and a row of small wheels hangs from it.
  const over = { x: top.x, y: top.y + 0.32, z: top.z };
  metal.bar({ x: foot.x, y: top.y + 0.32, z: foot.z }, over, 0.14, 0.16, colour);
  metal.bar(
    { x: foot.x, y: top.y - 0.5, z: foot.z },
    { x: foot.x + (top.x - foot.x) * 0.55, y: top.y + 0.26, z: foot.z + (top.z - foot.z) * 0.55 },
    0.07,
    0.07,
    colour,
  );
  metal.bar(
    { x: top.x - forward.x * 0.6, y: top.y + 0.18, z: top.z - forward.z * 0.6 },
    { x: top.x + forward.x * 0.6, y: top.y + 0.18, z: top.z + forward.z * 0.6 },
    0.05,
    0.1,
    IRON,
  );
  const turn = Math.atan2(forward.x, forward.z);
  for (const along of [-0.5, -0.17, 0.17, 0.5]) {
    castings.add(
      'metal',
      new CylinderGeometry(0.1, 0.1, 0.06, 12)
        .rotateZ(Math.PI / 2)
        .rotateY(turn)
        .translate(top.x + forward.x * along, top.y + 0.12, top.z + forward.z * along),
      STEEL,
    );
  }
}

/**
 * Draws the way of a Ride that travels round the park, such as rails, a road or a cable, and what
 * holds it up. Without `around`, it is drawn as if it stood in an empty field.
 */
export class WayView extends Group {
  readonly #owned: (Mesh | InstancedMesh)[] = [];

  constructor(way: Way, around?: Around) {
    super();
    const { kind, colour } = way.definition.motion.track;
    // The last point joins the first.
    const loop = [...way.frames, way.frames[0] as TrackFrame];
    const [wood, metal, castings] = [new Timbers(), new Timbers(), new Castings()];
    if (kind === 'rail') railway(way, loop, wood, castings);
    else if (kind === 'beam') monorail(way, loop, castings);
    else if (kind === 'road') road(way, loop, castings);
    else if (kind === 'tram') tramway(way, loop, wood, metal, castings);
    else if (kind === 'canal') canal(way, loop, castings);
    else if (kind === 'trestle') trestle(way, loop, metal, castings);
    else if (kind === 'cable') castings.add('metal', strip(loop, 0, 0, 0.07, 0.07), IRON);
    for (const pylon of pylonsOf(way, around)) {
      if (kind === 'beam') column(pylon, castings);
      else if (kind === 'trestle') trestlePost(pylon, colour, metal, castings);
      else if (kind === 'air') beacon(pylon, colour, castings);
      else mast(pylon, colour, metal, castings);
    }
    for (const mesh of castings.build()) this.#own(mesh);
    if (kind === 'rail') this.#own(wood.build('wood'));
    if (kind === 'tram') this.#own(wood.build('matte'));
    if (kind === 'cable' || kind === 'tram' || kind === 'trestle') this.#own(metal.build('gloss'));
  }

  override dispose(): void {
    for (const mesh of this.#owned) {
      mesh.geometry.dispose();
      if ('isInstancedMesh' in mesh) (mesh as InstancedMesh).dispose();
    }
  }

  #own(mesh: Mesh | InstancedMesh): void {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.#owned.push(mesh);
    this.add(mesh);
  }
}
