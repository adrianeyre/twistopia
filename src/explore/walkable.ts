import {
  definitionOf,
  groundTiles,
  STATION_HEIGHT,
  trackOf,
} from '../simulation/building/objects.ts';
import type { PlacedCoaster, PlacedObject, PlacedScenery } from '../simulation/building/objects.ts';
import { placingOf } from '../simulation/building/edges.ts';
import { facing } from '../simulation/building/ground.ts';
import type { Ground } from '../simulation/building/ground.ts';
import type { ParkLayout } from '../simulation/building/layout.ts';
import { owns, parkBounds } from '../simulation/building/plots.ts';
import type { Bounds } from '../simulation/building/plots.ts';
import { pathHeight } from '../simulation/building/paths.ts';
import { facilityDefinition, sceneryDefinition } from '../simulation/content/catalogue.ts';
import { DEEPEST_TRACK } from '../simulation/coaster/pieces.ts';
import { shedOf, wallsOf } from '../simulation/coaster/shed.ts';
import { scenesOf, tunnelOf } from '../simulation/coaster/scenes.ts';
import { supportsOf } from '../simulation/coaster/supports.ts';
import { pylonsOf } from '../simulation/rides/pylons.ts';
import { isOnPosts } from '../simulation/rides/track-kinds.ts';
import { wayOf } from '../simulation/rides/way.ts';
import {
  DIRECTIONS,
  GATE,
  LEVEL_HEIGHT,
  PARK_EDGE,
  TILE,
  spotMiddle,
  tileAt,
  tileKey,
  tileMiddle,
  tileOf,
} from '../simulation/grid.ts';
import type { Tile } from '../simulation/grid.ts';
import { AVATAR_HEIGHT, AVATAR_RADIUS, isFree } from './avatar.ts';
import type { GroundPosition, Park } from './avatar.ts';
import { box, cylinder } from './colliders.ts';
import type { Collider } from './colliders.ts';

const gate = tileMiddle(GATE);
/** The two towers of the park gate. */
const GATE_TOWERS = [-1, 1].map((side) =>
  cylinder(gate.x + side * 2.5, PARK_EDGE + 0.4, 0.95, -1, 5),
);
/** Colliders go this far into the ground, so that a slope leaves no gap under them. */
const ROOTS = 1;
const FENCE_WIDTH = 0.16;
/** Half the thickness of the walls round a model that belongs to a Coaster. */
const SCENE_WALL = 0.6;

function fenceCollider(fence: PlacedScenery): Collider {
  const { x, z } = tileMiddle(fence);
  const side = DIRECTIONS[facing(fence.rotation)] as Tile;
  const base = fence.level * LEVEL_HEIGHT;
  return box(
    x + (side.x * TILE) / 2,
    z + (side.z * TILE) / 2,
    side.x === 0 ? TILE : FENCE_WIDTH,
    side.x === 0 ? FENCE_WIDTH : TILE,
    sceneryDefinition(fence.definition).height + ROOTS * 2,
    base - ROOTS,
  );
}

/** The underside and the top of a station roof, above the station's ground, and how far it reaches. */
const ROOF = { bottom: 3.7, top: 6.6, left: -1.8, right: 4.8, overhang: 0.3, length: 18 };

/** The roof of a Coaster's station. */
export function stationRoof(coaster: PlacedCoaster): Collider {
  const [start] = trackOf(coaster).frames;
  const base = coaster.level * LEVEL_HEIGHT;
  const corner = (a: number, b: number) => ({
    x: (start?.position.x ?? 0) + (start?.right.x ?? 0) * a + (start?.forward.x ?? 0) * b,
    z: (start?.position.z ?? 0) + (start?.right.z ?? 0) * a + (start?.forward.z ?? 0) * b,
  });
  const a = corner(ROOF.left, -ROOF.overhang);
  const b = corner(ROOF.right, ROOF.length + ROOF.overhang);
  return box(
    (a.x + b.x) / 2,
    (a.z + b.z) / 2,
    Math.abs(a.x - b.x),
    Math.abs(a.z - b.z),
    ROOF.top - ROOF.bottom,
    base + ROOF.bottom,
  );
}

const enclosures = new WeakMap<PlacedCoaster, readonly Collider[]>();

/**
 * What a train goes under: the station roof, and tunnels. The camera behind the train stays inside
 * with it, and does not see the roof from above or pass through it.
 */
export function enclosuresOf(coaster: PlacedCoaster): readonly Collider[] {
  let known = enclosures.get(coaster);
  if (known) return known;
  const { frames, distances } = trackOf(coaster);
  const room = tunnelOf(coaster.style);
  const tunnels = scenesOf(coaster).flatMap(({ scene, stretch }) => {
    if (scene.kind === 'model' || scene.lining === 'rings') return [];
    return frames.flatMap(({ position: { x, y, z }, right }, index) => {
      const distance = distances[index] ?? 0;
      if (index % 4 !== 0 || distance < stretch.from || distance > stretch.to) return [];
      const out = room.halfWidth + room.thick;
      const [bottom, ceiling] = [y - room.below, y + room.above];
      const top = ceiling + room.thick * 2;
      return [
        cylinder(x, z, room.halfWidth, ceiling - 0.15, top),
        cylinder(x + right.x * out, z + right.z * out, room.thick, bottom, top),
        cylinder(x - right.x * out, z - right.z * out, room.thick, bottom, top),
      ];
    });
  });
  // The camera stays on the same side of a wall as the riders, except where the train goes through.
  const walls = wallsOf(coaster).flatMap(({ from, to, rails, top }) =>
    rails === undefined
      ? [
          box(
            (from.x + to.x) / 2,
            (from.z + to.z) / 2,
            Math.max(0.4, Math.abs(from.x - to.x)),
            Math.max(0.4, Math.abs(from.z - to.z)),
            top - DEEPEST_TRACK,
            DEEPEST_TRACK,
          ),
        ]
      : [],
  );
  known = [stationRoof(coaster), ...tunnels, ...walls];
  enclosures.set(coaster, known);
  return known;
}

/** The walls of tunnels, and the outsides of models beside a track or over it. */
function sceneColliders(coaster: PlacedCoaster, ground: Ground): Collider[] {
  const { frames, distances } = trackOf(coaster);
  const room = tunnelOf(coaster.style);
  return scenesOf(coaster).flatMap(({ scene, stretch, position, forward, right }) => {
    if (scene.kind === 'model') {
      const { width, length, height, across } = scene;
      const [half, reach] = [width / 2 - SCENE_WALL, length / 2 - SCENE_WALL];
      const wall = (a: number, b: number): Collider => {
        const x = position.x + right.x * a + forward.x * b;
        const z = position.z + right.z * a + forward.z * b;
        const foot = Math.min(position.y, ground.heightAt(x, z)) - ROOTS;
        return cylinder(x, z, SCENE_WALL, foot, position.y + height);
      };
      const along = (size: number, make: (shift: number) => Collider[]): Collider[] => {
        const steps = Math.ceil((size * 2) / (SCENE_WALL * 1.6));
        return Array.from({ length: steps + 1 }, (_, index) => (index / steps) * size * 2 - size)
          .map(make)
          .flat();
      };
      const long = along(reach, (b) => [wall(-half, b), wall(half, b)]);
      // The train goes in and out through the ends of a model that is over the track.
      return across === 0
        ? long
        : [...long, ...along(half, (a) => [wall(a, -reach), wall(a, reach)])];
    }
    if (scene.lining === 'rings') return [];
    return frames.flatMap(({ position: { x, y, z }, right: side }, index) => {
      const distance = distances[index] ?? 0;
      if (index % 8 !== 0 || distance < stretch.from || distance > stretch.to) return [];
      return [-1, 1].map((way) => {
        const out = way * (room.halfWidth + room.thick * 0.6);
        const [wx, wz] = [x + side.x * out, z + side.z * out];
        const foot = Math.min(y - room.below, ground.heightAt(wx, wz) - ROOTS);
        return cylinder(wx, wz, 0.7, foot, y + room.above);
      });
    });
  });
}

/** The building over an indoor Coaster. People wait outside, at the station. */
function shedColliders(coaster: PlacedCoaster, ground: Ground): Collider[] {
  const shed = shedOf(coaster);
  if (!shed) return [];
  return [...shed.tops].map(([key, top]) => {
    const { x, z } = tileMiddle(tileOf(key));
    const bottom = ground.heightAt(x, z) - ROOTS;
    return box(x, z, TILE, TILE, top - bottom, bottom);
  });
}

function collidersOf(
  object: PlacedObject,
  objects: readonly PlacedObject[],
  layout: ParkLayout,
): Collider[] {
  const { ground, paths } = layout;
  const base = object.level * LEVEL_HEIGHT;
  /** Down to the ground, for things that stand on a raised base. */
  const foot = (x: number, z: number) => Math.min(base, ground.heightAt(x, z)) - ROOTS;
  if (object.kind === 'scenery') {
    if (placingOf(object) === 'edge') return [fenceCollider(object)];
    // People walk under the decorations of a queue line.
    if (placingOf(object) === 'queue') return [];
    const { size, solid, height } = sceneryDefinition(object.definition);
    const { x, z } = spotMiddle(object, size);
    if (solid !== undefined) return [cylinder(x, z, solid, foot(x, z), base + height)];
  }
  if (object.kind === 'facility') {
    const { size, pose, height } = facilityDefinition(object.definition);
    const { x, z } = spotMiddle(object, size);
    const bottom = foot(x, z);
    if (pose === 'stand') return [cylinder(x, z, 0.5, bottom, base + height)];
    if (pose === 'sit') {
      const [wide, deep] = object.rotation % 2 === 0 ? [2.2, 1] : [1, 2.2];
      return [box(x, z, wide, deep, base + height - bottom, bottom)];
    }
  }
  const standing = (height: number) =>
    groundTiles(object).map((tile) => {
      const { x, z } = tileMiddle(tile);
      const bottom = foot(x, z);
      return box(x, z, TILE, TILE, base + height - bottom, bottom);
    });
  if (object.kind !== 'coaster') {
    return [...standing(definitionOf(object).height), ...wayColliders(object, objects, layout)];
  }

  const colliders = standing(STATION_HEIGHT);
  trackOf(object).frames.forEach(({ position: { x, y, z } }, index) => {
    if (index % 8 !== 0) return;
    // Only track that is low enough to walk into, or in a tunnel, matters to the Avatar.
    // Where a path goes over or under the track, that is the ground or path nearest to the rails.
    if (y < ground.heightAt(x, z, y) + AVATAR_HEIGHT + 1.2) {
      colliders.push(cylinder(x, z, 1.05, y - 0.7, y + 1.6));
    }
  });
  colliders.push(...sceneColliders(object, ground), ...shedColliders(object, ground));
  for (const { legs } of supportsOf(object, objects, paths, ground)) {
    for (const { foot: end, top } of legs) {
      colliders.push(cylinder(end.x, end.z, 0.16, end.y, Math.min(end.y + 3, top.y)));
    }
  }
  return colliders;
}

/** Tracks that a train could hit somebody on, and whatever holds up the ones overhead. */
function wayColliders(
  object: PlacedObject,
  objects: readonly PlacedObject[],
  { ground, paths }: ParkLayout,
): Collider[] {
  const way = wayOf(object);
  if (!way) return [];
  const { kind, below, halfWidth } = way.definition.motion.track;
  const tracks = way.frames.flatMap(({ position: { x, y, z } }, index) => {
    const isLow = y - below < ground.heightAt(x, z) + AVATAR_HEIGHT + 0.2;
    if (way.isInStation(index) || !isLow || index % 2 !== 0) return [];
    // As high as the rails of a railway need, or as the feet of whoever hangs from a cable.
    return [cylinder(x, z, halfWidth * 0.9, y - below - ROOTS, y - below + 1.4)];
  });
  const posts = pylonsOf(way, { objects, paths, ground, own: object }).map(({ foot }) =>
    cylinder(foot.x, foot.z, isOnPosts(kind) ? 0.5 : 0.3, foot.y - ROOTS, foot.y + 3),
  );
  return [...tracks, ...posts];
}

/** Everything that decides where the Avatar can walk. Made again whenever the park changes. */
export class Walkable implements Park {
  readonly bounds: Bounds;
  readonly colliders: readonly Collider[];
  readonly #layout: ParkLayout;

  constructor(layout: ParkLayout, objects: readonly PlacedObject[]) {
    this.#layout = layout;
    this.bounds = parkBounds(layout.plots);
    this.colliders = [
      ...GATE_TOWERS,
      ...objects.flatMap((object) => collidersOf(object, objects, layout)),
    ];
  }

  get ground(): Ground {
    return this.#layout.ground;
  }

  heightAt(x: number, z: number, from?: number): number {
    return this.#layout.heightAt(x, z, from);
  }

  /** Nobody can walk out of the park, into a lake, or down beside a train in a cutting. */
  isBarred(x: number, z: number, height: number): boolean {
    const { ground, paths, plots } = this.#layout;
    // The bounds are a rectangle, and the park can be any shape inside it.
    const isOutside = [-AVATAR_RADIUS, AVATAR_RADIUS].some((dx) =>
      [-AVATAR_RADIUS, AVATAR_RADIUS].some((dz) => !owns(plots, tileAt(x + dx, z + dz))),
    );
    if (isOutside) return true;
    const path = pathHeight(paths, x, z);
    if (path !== undefined && Math.abs(path - height) < 1) return false;
    const key = tileKey(tileAt(x, z));
    return ground.isCutting(key) || ground.isWet(key);
  }

  isSafe(place: GroundPosition): boolean {
    return isFree(place, this);
  }

  /** The nearest place on a path from the gate, which is always safe to stand on. */
  safePlace({ x, z }: GroundPosition): GroundPosition {
    const middle = this.#layout.middleOf(this.#layout.nearestPath(x, z));
    return { x: middle.x, z: middle.z };
  }
}
