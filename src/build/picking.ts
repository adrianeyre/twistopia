import {
  definitionOf,
  groundTiles,
  STATION_HEIGHT,
  trackOf,
} from '../simulation/building/objects.ts';
import type { PlacedCoaster, PlacedObject } from '../simulation/building/objects.ts';
import { isFence, isQueueDecoration } from '../simulation/building/edges.ts';
import { facing } from '../simulation/building/ground.ts';
import {
  HIGHEST_LAND,
  LOWEST_LAND,
  isWet,
  landHeight,
  landLevelOf,
  waterHeight,
} from '../simulation/building/land.ts';
import type { Land } from '../simulation/building/land.ts';
import type { Paths } from '../simulation/building/paths.ts';
import { DEEPEST_PATH } from '../simulation/building/placement.ts';
import {
  DIRECTIONS,
  LEVEL_HEIGHT,
  MAX_LEVEL,
  TILE,
  isInPark,
  tileAt,
  tileKey,
  tileMiddle,
} from '../simulation/grid.ts';
import type { Tile } from '../simulation/grid.ts';
import { wayOf } from '../simulation/rides/way.ts';
import type { Vector } from '../simulation/vector.ts';
import type { Ray } from './camera.ts';

const pointAlong = ({ from, along }: Ray, distance: number): Vector => ({
  x: from.x + along.x * distance,
  y: from.y + along.y * distance,
  z: from.z + along.z * distance,
});

/** Where the mouse meets a level surface at the given height. */
export function pointOnLevel(ray: Ray, height: number): Vector | undefined {
  const { from, along } = ray;
  if (along.y > -1e-4 || from.y <= height) return undefined;
  return pointAlong(ray, (height - from.y) / along.y);
}

const NO_LAND: Land = {};
/** Metres between checks of a line against hilly ground. */
const LAND_STEP = 0.75;

const surfaceAt = (land: Land, { x, z }: Vector): number => {
  const key = tileKey(tileAt(x, z));
  return isInPark(tileAt(x, z)) && isWet(land, key)
    ? waterHeight(land, key)
    : landHeight(land, x, z);
};

/** Where the mouse meets the ground, or a surface that is `above` metres over all of it. */
export function pointOnLand(ray: Ray, land: Land, above = 0): Vector | undefined {
  if (Object.keys(land).length === 0) return pointOnLevel(ray, above);
  const { from, along } = ray;
  const top = HIGHEST_LAND * LEVEL_HEIGHT + above;
  const bottom = LOWEST_LAND * LEVEL_HEIGHT + above - 2;
  if (along.y > -1e-4 && from.y > top) return undefined;
  const start = from.y > top ? (top - from.y) / along.y : 0;
  const end = along.y < -1e-4 ? (bottom - from.y) / along.y : start + 400;
  const isUnder = (distance: number) => {
    const point = pointAlong(ray, distance);
    return point.y <= surfaceAt(land, point) + above;
  };
  for (let distance = start; distance < end + LAND_STEP; distance += LAND_STEP) {
    if (!isUnder(distance)) continue;
    let [clear, blocked] = [Math.max(start, distance - LAND_STEP), distance];
    for (let turn = 0; turn < 10; turn++) {
      const middle = (clear + blocked) / 2;
      if (isUnder(middle)) blocked = middle;
      else clear = middle;
    }
    return pointAlong(ray, blocked);
  }
  return undefined;
}

/** The park tile that a point is on. */
export function tileOfPoint(point: Vector | undefined): Tile | undefined {
  const tile = point && tileAt(point.x, point.z);
  return tile && isInPark(tile) ? tile : undefined;
}

/** The tile under the mouse, on a level surface at the given height. */
export const tileUnder = (ray: Ray, height: number): Tile | undefined =>
  tileOfPoint(pointOnLevel(ray, height));

/** The path tile under the mouse, highest first, because high paths hide low ones. */
export function pathUnder(ray: Ray, paths: Paths): number | undefined {
  for (let level = HIGHEST_LAND + MAX_LEVEL; level >= LOWEST_LAND - DEEPEST_PATH; level--) {
    const tile = tileUnder(ray, level * LEVEL_HEIGHT);
    if (tile && paths[tileKey(tile)]?.level === level) return tileKey(tile);
  }
  return undefined;
}

interface Box {
  readonly min: Vector;
  readonly max: Vector;
}

/** Distance along the ray to a box, or undefined if it misses. */
function hitBox({ from, along }: Ray, { min, max }: Box): number | undefined {
  let [enter, leave] = [0, Infinity];
  for (const axis of ['x', 'y', 'z'] as const) {
    const [start, change, low, high] = [from[axis], along[axis], min[axis], max[axis]];
    if (Math.abs(change) < 1e-9) {
      if (start < low || start > high) return undefined;
      continue;
    }
    const [a, b] = [(low - start) / change, (high - start) / change];
    enter = Math.max(enter, Math.min(a, b));
    leave = Math.min(leave, Math.max(a, b));
  }
  return enter <= leave ? enter : undefined;
}

const HALF = TILE / 2;
/** Fences are thin, so they can be picked from a little to either side. */
const FENCE_REACH = 0.3;

/** The boxes that stand in for an object when the Player clicks on it. */
function boxesOf(object: PlacedObject, land: Land): Box[] {
  const base = object.level * LEVEL_HEIGHT;
  const height = object.kind === 'coaster' ? STATION_HEIGHT : definitionOf(object).height;
  const middle = tileMiddle(object);
  if (isFence(object)) {
    const side = DIRECTIONS[facing(object.rotation)] as Tile;
    const [x, z] = [middle.x + side.x * HALF, middle.z + side.z * HALF];
    const [wide, deep] = side.x === 0 ? [HALF, FENCE_REACH] : [FENCE_REACH, HALF];
    return [
      {
        min: { x: x - wide, y: base - 0.3, z: z - deep },
        max: { x: x + wide, y: base + height, z: z + deep },
      },
    ];
  }
  const tiles = isQueueDecoration(object) ? [object] : groundTiles(object);
  return tiles.map((tile) => {
    const { x, z } = tileMiddle(tile);
    // Only the top of a decoration counts, so that the queue line under it can be picked too.
    const bottom = isQueueDecoration(object)
      ? base + Math.min(2.2, height * 0.7)
      : Math.min(base, landLevelOf(land, tileKey(tile)) * LEVEL_HEIGHT);
    return {
      min: { x: x - HALF, y: bottom, z: z - HALF },
      max: { x: x + HALF, y: base + height, z: z + HALF },
    };
  });
}

/** How close to the middle of the track counts as pointing at it, in metres. */
const TRACK_REACH = 1.5;
/** Things this far behind the face of a hill are hidden by it. */
const BEHIND_HILL = 4;

export interface Hit {
  readonly id: number;
  /** Metres from the camera. */
  readonly distance: number;
}

export function objectHit(
  ray: Ray,
  objects: readonly PlacedObject[],
  land: Land = NO_LAND,
): Hit | undefined {
  const { from } = ray;
  const ground = pointOnLand(ray, land);
  let nearest = ground
    ? Math.hypot(ground.x - from.x, ground.y - from.y, ground.z - from.z) + BEHIND_HILL
    : Infinity;
  let found: number | undefined;
  const offer = (id: number, distance: number | undefined) => {
    if (distance === undefined || distance >= nearest) return;
    nearest = distance;
    found = id;
  };
  for (const object of objects) {
    for (const box of boxesOf(object, land)) offer(object.id, hitBox(ray, box));
    const way = wayOf(object);
    if (object.kind !== 'coaster' && !way) continue;
    const { frames } = way ?? trackOf(object as PlacedCoaster);
    frames.forEach(({ position }, index) => {
      if (index % (way ? 2 : 8) !== 0) return;
      const distance = missedBy(ray, position);
      if (distance && distance.miss < TRACK_REACH) offer(object.id, distance.along);
    });
  }
  return found === undefined ? undefined : { id: found, distance: nearest };
}

export const objectUnder = (
  ray: Ray,
  objects: readonly PlacedObject[],
  land: Land = NO_LAND,
): number | undefined => objectHit(ray, objects, land)?.id;

/** How far along the ray a point is, and how far to the side of it. Undefined if it is behind. */
function missedBy({ from, along }: Ray, { x, y, z }: Vector) {
  const [dx, dy, dz] = [x - from.x, y - from.y, z - from.z];
  const distance = dx * along.x + dy * along.y + dz * along.z;
  if (distance < 0) return undefined;
  const miss = Math.hypot(
    dx - along.x * distance,
    dy - along.y * distance,
    dz - along.z * distance,
  );
  return { along: distance, miss };
}

/** Finds the person under the mouse. They are easier to hit from far away, where they are tiny. */
export function personHit(
  ray: Ray,
  people: Iterable<{ readonly id: number; readonly at: Vector }>,
): Hit | undefined {
  let best: Hit | undefined;
  for (const { id, at } of people) {
    const hit = missedBy(ray, { ...at, y: at.y + 0.9 });
    if (!hit || hit.miss > Math.max(0.6, hit.along * 0.012)) continue;
    if (!best || hit.along < best.distance) best = { id, distance: hit.along };
  }
  return best;
}

/** Every tile along a drag: straight along the longer side first, then round one corner. */
export function dragLine(from: Tile, to: Tile): Tile[] {
  const tiles = [from];
  let { x, z } = from;
  const alongX = Math.abs(to.x - from.x) >= Math.abs(to.z - from.z);
  const walk = (axis: 'x' | 'z') => {
    while (axis === 'x' ? x !== to.x : z !== to.z) {
      if (axis === 'x') x += Math.sign(to.x - x);
      else z += Math.sign(to.z - z);
      tiles.push({ x, z });
    }
  };
  walk(alongX ? 'x' : 'z');
  walk(alongX ? 'z' : 'x');
  return tiles;
}

/** Every tile in the rectangle between two corners, beginning with the first corner. */
export function dragArea(from: Tile, to: Tile): Tile[] {
  const [stepX, stepZ] = [to.x < from.x ? -1 : 1, to.z < from.z ? -1 : 1];
  const [wide, deep] = [Math.abs(to.x - from.x) + 1, Math.abs(to.z - from.z) + 1];
  return Array.from({ length: wide * deep }, (_, index) => ({
    x: from.x + (index % wide) * stepX,
    z: from.z + Math.floor(index / wide) * stepZ,
  }));
}
