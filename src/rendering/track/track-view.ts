import { Group, Mesh } from 'three';
import type { BufferGeometry, InstancedMesh } from 'three';
import { coasterThemeOf, trackOf } from '../../simulation/building/objects.ts';
import type { PlacedCoaster, PlacedObject } from '../../simulation/building/objects.ts';
import type { Ground } from '../../simulation/building/ground.ts';
import type { Paths } from '../../simulation/building/paths.ts';
import { scenesOf, tunnelOf } from '../../simulation/coaster/scenes.ts';
import { styleOf } from '../../simulation/coaster/styles.ts';
import { TrainRoom, supportsOf } from '../../simulation/coaster/supports.ts';
import type { MaterialName } from '../material-names.ts';
import { materialFor } from '../models/materials.ts';
import type { TrackFrame } from '../../simulation/coaster/track.ts';
import { scale } from '../../simulation/vector.ts';
import { deck, railsOf } from './deck.ts';
import { Pulses } from './pulses.ts';
import { columns, trestle } from './supports-view.ts';
import { shedView } from './shed-view.ts';
import type { ShedView } from './shed-view.ts';
import { Spray } from './spray.ts';
import { Timbers } from './timbers.ts';
import { tunnel } from './tunnels.ts';

/** Turns the rails right over, for a train that hangs from them. */
const rolledOver = (frame: TrackFrame): TrackFrame => ({
  ...frame,
  up: scale(frame.up, -1),
  right: scale(frame.right, -1),
});

/** Paint on steel hardly changes from one part to the next. */
const PAINT = 0.06;

/** Draws one Coaster's track and supports. It is built again whenever the track changes. */
export class TrackView extends Group {
  readonly #owned: (Mesh | InstancedMesh)[] = [];
  readonly #pulses = new Pulses('square');
  #shed: ShedView | undefined;
  #spray: Spray | undefined;

  /** Without `surroundings`, only the track is drawn, which is quick enough for a preview. */
  constructor(
    coaster: PlacedCoaster,
    surroundings?: {
      readonly objects: readonly PlacedObject[];
      readonly paths: Paths;
      readonly ground: Ground;
    },
  ) {
    super();
    const track = trackOf(coaster);
    const { build } = styleOf(coaster.style);
    const { track: colours } = coasterThemeOf(coaster);
    const layout = build.hangs ? { ...track, frames: track.frames.map(rolledOver) } : track;
    // Four samples for every metre are smooth enough, and half as many triangles.
    const frames = layout.frames.filter(
      (_, index) => index % 3 === 0 || index === layout.frames.length - 1,
    );
    for (const { material, geometry } of railsOf(frames, build, colours)) {
      this.#shape(geometry, material);
    }
    const pulses = this.#pulses;
    const [wood, metal] = [new Timbers(), new Timbers()];
    const [painted, tubes] = [new Timbers('square', PAINT), new Timbers('round', PAINT)];
    const [lights, stone] = [new Timbers(), new Timbers('round', PAINT)];
    const crystals = new Timbers('spike');
    deck(layout, coaster.pieces, build, colours, { wood, metal, painted, tubes, lights, pulses });
    if (surroundings) {
      const { objects, paths, ground } = surroundings;
      const bents = supportsOf(coaster, objects, paths, ground);
      if (build.supports === 'trestle') trestle(bents, new TrainRoom(objects), colours, wood);
      else {
        const look = { isSmall: build.rails === 'narrow', hangs: build.hangs === true };
        columns(bents, colours, look, { tubes, painted, stone });
      }
      const parts = { wood, metal, lights, crystals, hoops: painted, pulses };
      for (const placed of scenesOf(coaster)) {
        const { scene } = placed;
        if (scene.kind !== 'tunnel') continue;
        const room = tunnelOf(coaster.style);
        for (const rock of tunnel(placed, scene, track, ground, parts, room))
          this.#shape(rock, 'matte');
      }
    }
    for (const [parts, material] of [
      [wood, 'wood'],
      [metal, 'metal'],
      [painted, 'gloss'],
      [tubes, 'gloss'],
      [lights, 'bulb'],
      [stone, 'matte'],
      [crystals, 'glow'],
    ] as const) {
      if (parts.count > 0) this.#own(parts.build(material));
    }
    const glow = pulses.build();
    if (glow) this.#own(glow);
    if (surroundings) {
      this.#shed = shedView(coaster, surroundings.ground);
      if (this.#shed) this.add(this.#shed);
      if (build.rails === 'trough') {
        this.#spray = new Spray(track, coaster.pieces);
        this.add(this.#spray);
      }
    }
  }

  /**
   * Moves the glow along each launch, and throws up spray round a boat. Pass 0 to hold it all
   * still. `train` is where the front car is, and how fast it is going.
   */
  update(seconds: number, train?: { readonly distance: number; readonly speed: number }): void {
    if (seconds > 0) this.#pulses.update(seconds);
    this.#spray?.update(seconds, train);
  }

  /** Lifts the building off an indoor Coaster, so that the Player can work on the track. */
  showShed(isShown: boolean): void {
    if (this.#shed) this.#shed.visible = isShown;
  }

  override dispose(): void {
    this.#shed?.free();
    this.#spray?.free();
    for (const mesh of this.#owned) {
      mesh.geometry.dispose();
      if ('isInstancedMesh' in mesh) (mesh as InstancedMesh).dispose();
    }
  }

  #shape(geometry: BufferGeometry, material: MaterialName): void {
    this.#own(new Mesh(geometry, materialFor(material, false)));
  }

  #own(mesh: Mesh | InstancedMesh): void {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.#owned.push(mesh);
    this.add(mesh);
  }
}
