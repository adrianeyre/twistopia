import type { Vector } from './vector.ts';

/** The width of one grid square, in metres. */
export const TILE = 3;
/** A new park is a square of this many tiles on each side. */
export const PARK_TILES = 64;
/** The edge of a new park, measured from its middle, in metres. */
export const PARK_EDGE = (PARK_TILES * TILE) / 2;
/** The height of one step up, in metres. */
export const LEVEL_HEIGHT = 1;
export const MAX_LEVEL = 8;

export interface Tile {
  readonly x: number;
  readonly z: number;
}

/** Quarter turns to the left, seen from above. */
export type Rotation = 0 | 1 | 2 | 3;

/** The one path tile that is always there, where Visitors come in and go home. */
export const GATE: Tile = { x: PARK_TILES / 2, z: PARK_TILES - 1 };

/**
 * All the land there is, whether or not the park owns it yet. The gate stays on its southern edge,
 * so a park grows to the west, the north and the east. `plots.ts` says which parts are owned.
 */
export const WORLD = { x: -PARK_TILES / 2, z: -PARK_TILES, tiles: PARK_TILES * 2 } as const;

/** True for a tile that a park could ever reach. */
export const isInPark = ({ x, z }: Tile): boolean =>
  Number.isInteger(x) &&
  Number.isInteger(z) &&
  x >= WORLD.x &&
  z >= WORLD.z &&
  x < WORLD.x + WORLD.tiles &&
  z < WORLD.z + WORLD.tiles;

const FIRST_TILES = PARK_TILES * PARK_TILES;
/** The key of every tile that is not in the world. */
export const NO_TILE = -1;
const NOWHERE: Tile = { x: -1e6, z: -1e6 };

/**
 * One number for each tile, which is how tiles are named in park state. The tiles of a new park
 * have the lowest numbers, as they did before a park could grow.
 */
export const tileKey = (tile: Tile): number => {
  const { x, z } = tile;
  if (x >= 0 && z >= 0 && x < PARK_TILES && z < PARK_TILES) return z * PARK_TILES + x;
  if (!isInPark(tile)) return NO_TILE;
  return FIRST_TILES + (z - WORLD.z) * WORLD.tiles + (x - WORLD.x);
};
export const tileOf = (key: number): Tile => {
  if (key < 0) return NOWHERE;
  if (key < FIRST_TILES) return { x: key % PARK_TILES, z: Math.floor(key / PARK_TILES) };
  const place = key - FIRST_TILES;
  return {
    x: WORLD.x + (place % WORLD.tiles),
    z: WORLD.z + Math.floor(place / WORLD.tiles),
  };
};
/** One more than the highest key. */
export const TILE_KEYS = FIRST_TILES + WORLD.tiles * WORLD.tiles;

export const tileMiddle = ({ x, z }: Tile) => ({
  x: (x + 0.5) * TILE - PARK_EDGE,
  z: (z + 0.5) * TILE - PARK_EDGE,
});
export const tileAt = (x: number, z: number): Tile => ({
  x: Math.floor((x + PARK_EDGE) / TILE),
  z: Math.floor((z + PARK_EDGE) / TILE),
});

/** North, east, south and west. North is -Z. */
export const DIRECTIONS: readonly Tile[] = [
  { x: 0, z: -1 },
  { x: 1, z: 0 },
  { x: 0, z: 1 },
  { x: -1, z: 0 },
];
export const beside = ({ x, z }: Tile, direction: number): Tile => {
  const step = DIRECTIONS[direction & 3] as Tile;
  return { x: x + step.x, z: z + step.z };
};
/** The direction from one tile to a neighbour, or undefined if they do not touch. */
export function directionTo(from: Tile, to: Tile): number | undefined {
  const index = DIRECTIONS.findIndex(({ x, z }) => from.x + x === to.x && from.z + z === to.z);
  return index < 0 ? undefined : index;
}

export const turned = (rotation: Rotation, by: number): Rotation =>
  ((((rotation + by) % 4) + 4) % 4) as Rotation;
export const rotationAngle = (rotation: Rotation): number => (rotation * Math.PI) / 2;

const COS = [1, 0, -1, 0] as const;
const SIN = [0, 1, 0, -1] as const;

/** Turns a direction about the vertical axis by whole quarter turns, without rounding errors. */
export function rotateFlat(x: number, z: number, rotation: Rotation) {
  const cos = COS[rotation];
  const sin = SIN[rotation];
  return { x: x * cos + z * sin, z: z * cos - x * sin };
}

export interface Size {
  readonly width: number;
  readonly depth: number;
}

/** Where a rectangular object stands. `x` and `z` name its corner tile with the lowest numbers. */
export interface Spot extends Tile {
  readonly level: number;
  readonly rotation: Rotation;
}

/** The size on the ground once the object is turned. */
export const turnedSize = ({ width, depth }: Size, rotation: Rotation): Size =>
  rotation % 2 === 0 ? { width, depth } : { width: depth, depth: width };

export function footprint(spot: Spot, size: Size): Tile[] {
  const { width, depth } = turnedSize(size, spot.rotation);
  return Array.from({ length: width * depth }, (_, index) => ({
    x: spot.x + (index % width),
    z: spot.z + Math.floor(index / width),
  }));
}

/** The middle of an object on the ground, in metres. Its models and motion are built round this. */
export function spotMiddle(spot: Spot, size: Size): Vector {
  const { width, depth } = turnedSize(size, spot.rotation);
  return {
    x: (spot.x + width / 2) * TILE - PARK_EDGE,
    y: spot.level * LEVEL_HEIGHT,
    z: (spot.z + depth / 2) * TILE - PARK_EDGE,
  };
}

/** Turns a point measured from an object's middle into a point in the park. */
export function toPark(spot: Spot, size: Size, point: Vector): Vector {
  const middle = spotMiddle(spot, size);
  const { x, z } = rotateFlat(point.x, point.z, spot.rotation);
  return { x: middle.x + x, y: middle.y + point.y, z: middle.z + z };
}

/** The other way round from `localTile`: names a park tile as if the object were not turned. */
export function tileWithin(spot: Spot, size: Size, tile: Tile): Tile {
  const [at, middle] = [tileMiddle(tile), spotMiddle(spot, size)];
  const { x, z } = rotateFlat(at.x - middle.x, at.z - middle.z, turned(0, -spot.rotation));
  return {
    x: Math.round(x / TILE + size.width / 2 - 0.5),
    z: Math.round(z / TILE + size.depth / 2 - 0.5),
  };
}

/** Finds the park tile for a tile named within an unturned object, which may be just outside it. */
export function localTile(spot: Spot, size: Size, tile: Tile): Tile {
  const point = toPark(spot, size, {
    x: (tile.x + 0.5 - size.width / 2) * TILE,
    y: 0,
    z: (tile.z + 0.5 - size.depth / 2) * TILE,
  });
  return tileAt(point.x, point.z);
}
