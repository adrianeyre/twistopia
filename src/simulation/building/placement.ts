import { GATE, LEVEL_HEIGHT, MAX_LEVEL, tileAt, tileKey, tileOf } from '../grid.ts';
import { routeProblem } from '../rides/transport.ts';
import { isOnGround, wayOf, wayTiles } from '../rides/way.ts';
import type { Tile } from '../grid.ts';
import { sceneTiles } from '../coaster/scenes.ts';
import { shedOf } from '../coaster/shed.ts';
import { spaceOf } from '../coaster/styles.ts';
import { LIMITS } from '../coaster/limits.ts';
import { sceneryDefinition } from '../content/catalogue.ts';
import { fenceAcrossDoor, fenceProblem, isQueueDecoration } from './edges.ts';
import { COVER, groundProblem, landRange } from './ground.ts';
import {
  LAKE_DEPTH,
  NOT_YOURS,
  around,
  isWet,
  landLevel,
  landLevelOf,
  withChanges,
} from './land.ts';
import type { Land, LandChanges } from './land.ts';
import { doorwaysOf, groundTiles, isAttraction, nameOf, trackOf } from './objects.ts';
import type { PlacedCoaster, PlacedObject } from './objects.ts';
import { pathVolumes, volumesOf } from './occupancy.ts';
import type { Occupancy } from './occupancy.ts';
import type { PathTile, Paths } from './paths.ts';
import { owns } from './plots.ts';
import type { Plots } from './plots.ts';

/**
 * The rules for where things can go. The page uses them for its preview, and the Worker uses them
 * again before it changes the park. Each returns a reason to refuse, or undefined if all is well.
 */
export type Refusal = string | undefined;

/** How far below the ground a path can go, in levels. */
export const DEEPEST_PATH = 6;

/** Room to leave under whatever hangs from a cable or straddles a beam, in metres. */
const OVER_LAND = 0.15;

/** True if everything within `reach` metres of a point is on land that the park owns. */
const isOwned = (plots: Plots, { x, z }: { x: number; z: number }, reach: number): boolean =>
  [-reach, reach].every((dx) => [-reach, reach].every((dz) => owns(plots, tileAt(x + dx, z + dz))));
const isGate = ({ x, z }: Tile) => x === GATE.x && z === GATE.z;
/** Heights are chosen from the ground up, so that things follow the shape of the land. */
const heightProblem = (above: number, least: number): Refusal =>
  Number.isInteger(above) && above >= -least && above <= MAX_LEVEL
    ? undefined
    : `Choose a height from ${least === 0 ? 0 : `${least} below the ground`} to ${MAX_LEVEL}.`;

/** Checks that a Coaster's track stays inside the park, out of lakes and within its limits. */
export function checkTrackBounds(coaster: PlacedCoaster, land: Land, plots: Plots): Refusal {
  for (const frame of trackOf(coaster).frames) {
    if (!isOwned(plots, frame.position, LIMITS.trainHalfWidth)) {
      return 'The track would leave the park.';
    }
    const refusal = groundProblem(land, frame, spaceOf(coaster.style));
    if (refusal) return refusal;
  }
  for (const key of sceneTiles(coaster)) {
    if (!owns(plots, tileOf(key))) return 'The scenery beside the track would leave the park.';
    if (isWet(land, key)) return 'The scenery beside the track would be in a lake.';
  }
  for (const key of shedOf(coaster)?.tiles ?? []) {
    if (key === tileKey(GATE)) return 'The park gate must stay clear.';
    if (!owns(plots, tileOf(key))) return 'The building over the track would leave the park.';
    if (isWet(land, key)) return 'The building over the track would be in a lake.';
  }
  return undefined;
}

/** Checks that a Ride's route is allowed, stays inside the park and suits the land. */
export function checkRoute(ride: PlacedObject, land: Land, plots: Plots): Refusal {
  const way = wayOf(ride);
  if (!way) return undefined;
  const refusal = routeProblem(way.definition);
  if (refusal) return refusal;
  const reach = way.definition.motion.track.halfWidth + 0.1;
  if (way.frames.some(({ position }) => !isOwned(plots, position, reach))) {
    return 'The route would leave the park.';
  }
  const tiles = wayTiles(way);
  const doors = isAttraction(ride) ? Object.values(doorwaysOf(ride) ?? {}) : [];
  if (isOnGround(way)) {
    if (doors.some(({ tile }: { tile: Tile }) => tiles.has(tileKey(tile)))) {
      return 'The route would block the way in or out.';
    }
    if (tiles.has(tileKey(GATE))) return 'The park gate must stay clear.';
    for (const key of tiles.keys()) {
      if (isWet(land, key)) return 'The route would go into a lake.';
      const { low, high } = landRange(land, key);
      if (low !== high || landLevelOf(land, key) !== ride.level) {
        return 'The ground is not flat all along the route. Flatten the land first.';
      }
    }
    return undefined;
  }
  for (const [key, { low }] of tiles) {
    if (landRange(land, key).high + OVER_LAND > low)
      return 'The route would be too near the ground.';
  }
  return undefined;
}

const inTheWay = (object: PlacedObject | undefined) =>
  object ? `${nameOf(object)} is in the way.` : 'A path is in the way.';

/** Checks the ground that an object would stand on. */
function groundRefusal(tiles: readonly Tile[], level: number, land: Land): Refusal {
  const first = tiles[0];
  if (!first) return undefined;
  if (tiles.some((tile) => isWet(land, tileKey(tile)))) return 'There is a lake here.';
  const ground = landLevel(land, first);
  if (tiles.some((tile) => landLevel(land, tile) !== ground)) {
    return 'The ground is not flat here. Flatten the land first.';
  }
  return heightProblem(level - ground, 0);
}

/** A queue decoration stands over a queue line, and there is one for each tile at most. */
function decorationRefusal(object: PlacedObject, { built }: Occupancy): Refusal {
  const key = tileKey(object);
  if (built.paths[key]?.kind !== 'queue') return 'This goes over a queue line.';
  const other = built.objects.find(
    (each) => each.id !== object.id && isQueueDecoration(each) && tileKey(each) === key,
  );
  return other ? inTheWay(other) : undefined;
}

/** `occupancy` must leave out the object itself, so that it can be moved a short way. */
export function checkPlacement(object: PlacedObject, occupancy: Occupancy): Refusal {
  const { land, objects, paths, plots } = occupancy.built;
  if (!owns(plots, object)) return NOT_YOURS;
  if (object.kind === 'scenery') {
    const { placing } = sceneryDefinition(object.definition);
    if (placing === 'edge') {
      return isWet(land, tileKey(object))
        ? 'There is a lake here.'
        : fenceProblem(object, objects, paths);
    }
    if (placing === 'queue') return decorationRefusal(object, occupancy);
  }
  const tiles = groundTiles(object);
  for (const tile of tiles) {
    if (!owns(plots, tile)) return NOT_YOURS;
    if (isGate(tile)) return 'The park gate must stay clear.';
  }
  const refusal =
    groundRefusal(tiles, object.level, land) ??
    (object.kind === 'coaster'
      ? checkTrackBounds(object, land, plots)
      : checkRoute(object, land, plots));
  if (refusal) return refusal;
  for (const volume of volumesOf(object, land)) {
    const blocker = occupancy.blocker(volume);
    if (blocker) return inTheWay(blocker.object);
  }
  const fence = fenceAcrossDoor(
    object,
    objects.filter(({ id }) => id !== object.id),
  );
  return fence && inTheWay(fence);
}

export function checkPathTile(tile: Tile, level: number, occupancy: Occupancy): Refusal {
  const { land, plots } = occupancy.built;
  if (!owns(plots, tile)) return NOT_YOURS;
  const key = tileKey(tile);
  const ground = landLevelOf(land, key);
  const refusal = heightProblem(level - ground, DEEPEST_PATH);
  if (refusal) return refusal;
  const draft: PathTile = { kind: 'path', level, links: 0 };
  const volumes = pathVolumes({ [key]: draft }, land, key);
  if (isWet(land, key)) {
    const isUnder = volumes[0].top + COVER <= (ground - LAKE_DEPTH) * LEVEL_HEIGHT;
    if (level <= ground && !isUnder) return 'There is a lake here. Raise the path to cross it.';
  }
  const blocker = occupancy.pathBlocker(volumes);
  return blocker && inTheWay(blocker.object);
}

/** Checks that new land does not disturb anything that stands on it, or runs just under it. */
export function checkLand(changes: LandChanges, occupancy: Occupancy): Refusal {
  const { land, paths, objects } = occupancy.built;
  const next = withChanges(land, changes);
  const fences = new Map(
    objects.flatMap((object) => (object.kind === 'scenery' ? [[tileKey(object), object]] : [])),
  );
  for (const [key, { level, water }] of changes) {
    const tile = tileOf(key);
    const before = landLevelOf(land, key);
    if (level !== before) {
      if (isWet(land, key) || around(tile).some((near) => isWet(land, tileKey(near)))) {
        return 'A lake is in the way. Remove it first.';
      }
    }
    const path = paths[key];
    if (path && path.level >= Math.min(before, level) && !(water && path.level > level)) {
      return inTheWay(undefined);
    }
    const standing = fences.get(key);
    if (standing) return inTheWay(standing);
    for (const { object, bottom, top } of occupancy.on(key)) {
      if (!object) {
        if (water && path && path.level < level && top + COVER > level - LAKE_DEPTH) {
          return inTheWay(undefined);
        }
        continue;
      }
      // Track is free to pass over the land, or through it, but not through a lake.
      const isTrack =
        object.kind === 'coaster' && !groundTiles(object).some((each) => tileKey(each) === key);
      if (isOverhead(object, key)) {
        if (landRange(next, key).high + OVER_LAND > bottom) return inTheWay(object);
        continue;
      }
      if (!isTrack) return inTheWay(object);
      if (water && bottom < level && top + COVER > level - LAKE_DEPTH) return inTheWay(object);
    }
  }
  return pathsStillClear(next, paths, changes, occupancy);
}

/** True for a tile that a beam or a cable passes over. */
function isOverhead(object: PlacedObject, key: number): boolean {
  const way = wayOf(object);
  if (!way || isOnGround(way)) return false;
  return !groundTiles(object).some((tile) => tileKey(tile) === key);
}

/** Raising or lowering land can close a tunnel or open one, which changes the room it needs. */
function pathsStillClear(
  land: Land,
  paths: Paths,
  changes: LandChanges,
  occupancy: Occupancy,
): Refusal {
  for (const key of changes.keys()) {
    if (!paths[key]) continue;
    const blocker = occupancy.pathBlocker(pathVolumes(paths, land, key));
    if (blocker) return inTheWay(blocker.object);
  }
  return undefined;
}
