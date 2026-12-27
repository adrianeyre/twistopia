import { facing } from '../simulation/building/ground.ts';
import { landLevel } from '../simulation/building/land.ts';
import type { Land } from '../simulation/building/land.ts';
import { doorwaysOf, isAttraction } from '../simulation/building/objects.ts';
import type { PlacedObject } from '../simulation/building/objects.ts';
import { joinsPath, queueLine } from '../simulation/building/paths.ts';
import type { Paths } from '../simulation/building/paths.ts';
import {
  DIRECTIONS,
  TILE,
  beside,
  directionTo,
  tileKey,
  tileMiddle,
  tileOf,
} from '../simulation/grid.ts';
import type { Rotation, Spot, Tile } from '../simulation/grid.ts';

/** Works out where scenery goes when it belongs to a path, so that the Player only has to point. */

export interface Surroundings {
  readonly land: Land;
  readonly paths: Paths;
  readonly objects: readonly PlacedObject[];
}

interface Point {
  readonly x: number;
  readonly z: number;
}

/** The turn that makes the north side of an object face a direction. */
export const rotationFacing = (direction: number): Rotation =>
  ([0, 1, 2, 3] as const).find((rotation) => facing(rotation) === (direction & 3)) ?? 0;

/** An edge beside a path wins over one that is this much nearer, in metres. */
const PATH_PULL = 1.2;

/** True for the side of a path that nobody walks across. */
function bordersPath({ paths }: Surroundings, tile: Tile, direction: number): boolean {
  const isPath = [tile, beside(tile, direction)].map((each) => paths[tileKey(each)] !== undefined);
  return isPath.includes(true) && !joinsPath(paths, tileKey(tile), direction);
}

/** A fence on one side of a tile, at the height of the path or the ground there. */
export function fenceSpot({ land, paths }: Surroundings, tile: Tile, direction: number): Spot {
  const here = paths[tileKey(tile)] ?? paths[tileKey(beside(tile, direction))];
  return {
    x: tile.x,
    z: tile.z,
    level: here?.level ?? landLevel(land, tile),
    rotation: rotationFacing(direction),
  };
}

/** Finds the side of a tile nearest to a point, with a pull towards the edges of paths. */
export function snapFence(park: Surroundings, tile: Tile, point: Point): Spot {
  const middle = tileMiddle(tile);
  let best = 0;
  let least = Infinity;
  DIRECTIONS.forEach(({ x, z }, direction) => {
    const [dx, dz] = [middle.x + (x * TILE) / 2 - point.x, middle.z + (z * TILE) / 2 - point.z];
    const away = x === 0 ? Math.abs(dz) : Math.abs(dx);
    const score = away - (bordersPath(park, tile, direction) ? PATH_PULL : 0);
    if (score < least) [best, least] = [direction, score];
  });
  return fenceSpot(park, tile, best);
}

/**
 * Fences along a drag. They keep to one hand of the drag, right round its corner, so that a drag
 * along a path puts a fence down one side of it. `first` is where the first fence would go.
 */
export function fencesAlong(park: Surroundings, tiles: readonly Tile[], first: Spot): Spot[] {
  const steps = tiles.map((tile, index) => {
    const next = tiles[index + 1];
    const before = tiles[index - 1];
    return (next ? directionTo(tile, next) : before && directionTo(before, tile)) ?? 0;
  });
  const start = tiles[0];
  const way = steps[0];
  if (!start || way === undefined || tiles.length < 2) return [first];
  const [right, left] = [(way + 1) & 3, (way + 3) & 3];
  const wanted = facing(first.rotation);
  const isLeft =
    wanted === left ||
    (wanted !== right && !bordersPath(park, start, right) && bordersPath(park, start, left));
  const hand = isLeft ? 3 : 1;
  return tiles.flatMap((tile, index) => {
    const step = steps[index] as number;
    const before = tiles[index - 1];
    const came = before ? (directionTo(before, tile) ?? step) : step;
    const side = (step + hand) & 3;
    if (came === step) return [fenceSpot(park, tile, side)];
    // On the inside of a corner there is nothing to fence. On the outside there are two sides.
    const isInside = step === ((came + hand) & 3);
    return isInside ? [] : [(came + hand) & 3, side].map((each) => fenceSpot(park, tile, each));
  });
}

/** Which way people come from as they reach a tile of a queue line. */
function backOfQueue({ paths, objects }: Surroundings, key: number): number | undefined {
  for (const object of objects) {
    const first = isAttraction(object) ? doorwaysOf(object)?.entrance.tile : undefined;
    if (!first) continue;
    const line = queueLine(paths, tileKey(first));
    const index = line.indexOf(key);
    if (index < 0) continue;
    const [here, behind, ahead] = [line[index], line[index + 1], line[index - 1]].map((each) =>
      each === undefined ? undefined : tileOf(each),
    );
    if (!here) return undefined;
    if (behind) return directionTo(here, behind);
    return ahead && ((directionTo(here, ahead) ?? 0) + 2) & 3;
  }
  const links = paths[key]?.links ?? 0;
  return [0, 1, 2, 3].find((direction) => (links >> direction) & 1);
}

/** Turns a queue decoration to face the people who walk towards it. */
export function snapDecoration(park: Surroundings, tile: Tile, usual: Rotation): Spot {
  const key = tileKey(tile);
  const back = backOfQueue(park, key);
  return {
    x: tile.x,
    z: tile.z,
    level: park.paths[key]?.level ?? landLevel(park.land, tile),
    // The front of a decoration is its south side.
    rotation: back === undefined ? usual : rotationFacing(back + 2),
  };
}

/** Turns something with a front, such as a bench, to face a path beside it. */
export function facePath({ paths }: Surroundings, tile: Tile, usual: Rotation): Rotation {
  const isPath = (direction: number) => paths[tileKey(beside(tile, direction))]?.kind === 'path';
  const front = (facing(usual) + 2) & 3;
  if (isPath(front)) return usual;
  const direction = [0, 1, 2, 3].find(isPath);
  return direction === undefined ? usual : rotationFacing(direction + 2);
}
