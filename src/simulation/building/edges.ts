import { sceneryDefinition } from '../content/catalogue.ts';
import { DIRECTIONS, PARK_TILES, beside, directionTo, tileAt, tileKey, tileOf } from '../grid.ts';
import type { Spot, Tile } from '../grid.ts';
import { facing } from './ground.ts';
import { counterOf, doorwaysOf, groundTiles, isAttraction } from './objects.ts';
import type { PlacedObject, PlacedScenery } from './objects.ts';
import { isOnGround, wayOf } from '../rides/way.ts';
import { joinsPath } from './paths.ts';
import type { Paths } from './paths.ts';

/** Fences stand on the edge between two tiles, so they take up no room on either. */

export const placingOf = (object: PlacedScenery) => sceneryDefinition(object.definition).placing;
export const isFence = (object: PlacedObject): object is PlacedScenery =>
  object.kind === 'scenery' && placingOf(object) === 'edge';
export const isQueueDecoration = (object: PlacedObject): object is PlacedScenery =>
  object.kind === 'scenery' && placingOf(object) === 'queue';

/** One number for each edge. Both of the tiles that share an edge give the same one. */
export function edgeKey({ x, z }: Tile, direction: number): number {
  const across = PARK_TILES + 1;
  if (direction === 0) return (z * across + x) * 2;
  if (direction === 2) return ((z + 1) * across + x) * 2;
  return (z * across + x + (direction === 1 ? 1 : 0)) * 2 + 1;
}

/** Fences stand on the north side of their tile before they are turned. */
export const edgeOf = (spot: Spot): number => edgeKey(spot, facing(spot.rotation));

/** The edges that people walk across to reach a building. */
function doorEdges(object: PlacedObject): number[] {
  const doors =
    object.kind === 'stall' || object.kind === 'facility'
      ? [counterOf(object).tile]
      : isAttraction(object)
        ? Object.values(doorwaysOf(object) ?? {}).map(({ tile }: { tile: Tile }) => tile)
        : [];
  const inside = new Set(groundTiles(object).map(tileKey));
  return doors.flatMap((tile) =>
    DIRECTIONS.flatMap((_, direction) =>
      inside.has(tileKey(beside(tile, direction))) ? [edgeKey(tile, direction)] : [],
    ),
  );
}

/** The edges that a railway runs across. Tracks overhead leave room for a fence. */
function railEdges(object: PlacedObject): Set<number> {
  const edges = new Set<number>();
  const way = wayOf(object);
  if (!way || !isOnGround(way)) return edges;
  const { halfWidth } = way.definition.motion.track;
  for (const side of [-halfWidth, 0, halfWidth]) {
    const tiles = way.frames.map(({ position, right }) =>
      tileAt(position.x + right.x * side, position.z + right.z * side),
    );
    tiles.forEach((tile, index) => {
      const direction = directionTo(tile, tiles[(index + 1) % tiles.length] as Tile);
      if (direction !== undefined) edges.add(edgeKey(tile, direction));
    });
  }
  return edges;
}

/** Says why a fence cannot stand where it is, or undefined if it can. */
export function fenceProblem(
  fence: PlacedScenery,
  objects: readonly PlacedObject[],
  paths: Paths,
): string | undefined {
  const edge = edgeOf(fence);
  const direction = facing(fence.rotation);
  if (joinsPath(paths, tileKey(fence), direction)) return 'People need to walk through here.';
  const far = tileKey(beside(fence, direction));
  for (const object of objects) {
    if (object.id === fence.id) continue;
    if (object.kind === 'scenery') {
      if (isFence(object) && edgeOf(object) === edge) return 'There is already a fence here.';
      continue;
    }
    const tiles = new Set(groundTiles(object).map(tileKey));
    if (tiles.has(tileKey(fence)) && tiles.has(far)) return 'A building is in the way.';
    if (doorEdges(object).includes(edge)) return 'People need to walk through here.';
    if (railEdges(object).has(edge)) return 'Trains need to pass through here.';
  }
  return undefined;
}

/** Finds a fence across the doors of a new building, or across its railway. */
export function fenceAcrossDoor(
  object: PlacedObject,
  objects: readonly PlacedObject[],
): PlacedScenery | undefined {
  const open = new Set([...doorEdges(object), ...railEdges(object)]);
  return objects.find((other): other is PlacedScenery => isFence(other) && open.has(edgeOf(other)));
}

/** Finds a fence that stands where some path tiles would join. */
export function fenceAcrossPath(
  objects: readonly PlacedObject[],
  paths: Paths,
  changed: Iterable<number>,
): PlacedScenery | undefined {
  const crossed = new Set<number>();
  for (const key of changed) {
    for (let direction = 0; direction < 4; direction++) {
      if (joinsPath(paths, key, direction)) crossed.add(edgeKey(tileOf(key), direction));
    }
  }
  return objects.find(
    (object): object is PlacedScenery => isFence(object) && crossed.has(edgeOf(object)),
  );
}
