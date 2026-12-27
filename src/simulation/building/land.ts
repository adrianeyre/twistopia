import {
  DIRECTIONS,
  LEVEL_HEIGHT,
  TILE,
  TILE_KEYS,
  beside,
  isInPark,
  tileAt,
  tileKey,
  tileMiddle,
  tileOf,
} from '../grid.ts';
import type { Tile } from '../grid.ts';
import { owns } from './plots.ts';
import type { Plots } from './plots.ts';

/**
 * The shape of the ground. Each tile has a whole level, which is the height of its middle, and the
 * ground slopes evenly from the middle of one tile to the middle of the next. A path laid on the
 * ground slopes in just the same way, so it follows every hill.
 */
export interface LandTile {
  readonly level: number;
  readonly water: boolean;
}
/** Tiles that are missing are dry and at level 0. A change makes a new object, never alters one. */
export type Land = Readonly<Record<number, LandTile>>;

export const LOWEST_LAND = -4;
export const HIGHEST_LAND = 8;
/** Neighbouring tiles differ by this much at most, so a path can climb any hill. */
const STEEPEST = 1;
/** The bed of a lake, and its surface, below the level of its banks. In metres. */
export const LAKE_DEPTH = 1.5;
export const WATER_BELOW_BANK = 0.3;

const PLAIN: LandTile = { level: 0, water: false };

export const landTile = (land: Land, tile: Tile): LandTile =>
  isInPark(tile) ? (land[tileKey(tile)] ?? PLAIN) : PLAIN;
export const landLevel = (land: Land, tile: Tile): number => landTile(land, tile).level;
export const landLevelOf = (land: Land, key: number): number => land[key]?.level ?? 0;
export const isWet = (land: Land, key: number): boolean => land[key]?.water ?? false;

/** The height where several tiles meet. A lake is deep only where all of them are wet. */
function meeting(land: Land, tiles: readonly Tile[]): number {
  let sum = 0;
  let isDeep = true;
  for (const tile of tiles) {
    const { level, water } = landTile(land, tile);
    sum += level;
    isDeep &&= water;
  }
  return (sum / tiles.length) * LEVEL_HEIGHT - (isDeep ? LAKE_DEPTH : 0);
}

const middleHeight = (land: Land, tile: Tile) => meeting(land, [tile]);
const edgeHeight = (land: Land, tile: Tile, direction: number) =>
  meeting(land, [tile, beside(tile, direction)]);
/** `right` and `down` are each -1 or 1. */
const cornerHeight = (land: Land, { x, z }: Tile, right: number, down: number) =>
  meeting(land, [
    { x, z },
    { x: x + right, z },
    { x, z: z + down },
    { x: x + right, z: z + down },
  ]);

/** The heights along one side of a tile: a corner, the middle, and the other corner. */
export type Profile = readonly [number, number, number];

/** Runs from low to high X or Z, so the two tiles that share an edge list it the same way. */
export function edgeProfile(land: Land, tile: Tile, direction: number): Profile {
  const { x, z } = DIRECTIONS[direction] as Tile;
  const at = (along: number) =>
    x === 0 ? cornerHeight(land, tile, along, z) : cornerHeight(land, tile, x, along);
  return [at(-1), edgeHeight(land, tile, direction), at(1)];
}

/** The height of the bare ground at a point, or of the bed where there is a lake. */
export function landHeight(land: Land, x: number, z: number): number {
  const tile = tileAt(x, z);
  if (!isInPark(tile)) return 0;
  const centre = tileMiddle(tile);
  const across = ((x - centre.x) / TILE) * 2;
  const along = ((z - centre.z) / TILE) * 2;
  const [wide, deep] = [Math.abs(across), Math.abs(along)];
  const [right, down] = [across < 0 ? -1 : 1, along < 0 ? -1 : 1];
  const middle = middleHeight(land, tile);
  const edge = edgeHeight(land, tile, wide > deep ? (right > 0 ? 1 : 3) : down > 0 ? 2 : 0);
  const corner = cornerHeight(land, tile, right, down);
  const near = Math.min(wide, deep);
  return middle + (Math.max(wide, deep) - near) * (edge - middle) + near * (corner - middle);
}

/** The lowest point of the ground on a tile. */
export function lowestOn(land: Land, tile: Tile): number {
  let lowest = middleHeight(land, tile);
  for (let direction = 0; direction < 4; direction++) {
    lowest = Math.min(lowest, ...edgeProfile(land, tile, direction));
  }
  return lowest;
}

export const waterHeight = (land: Land, key: number): number =>
  landLevelOf(land, key) * LEVEL_HEIGHT - WATER_BELOW_BANK;

/** The eight tiles round a tile, whether or not they are in the park. */
export const around = ({ x, z }: Tile): Tile[] =>
  [-1, 0, 1].flatMap((dx) =>
    [-1, 0, 1].flatMap((dz) => (dx === 0 && dz === 0 ? [] : [{ x: x + dx, z: z + dz }])),
  );

/** The answer to anything that the Player tries to do on somebody else's land. */
export const NOT_YOURS = 'That is outside the park. Choose Buy land to make it larger.';

export type LandAction = 'raise' | 'lower' | 'flatten';
/** Only the tiles that change. */
export type LandChanges = ReadonlyMap<number, LandTile>;

/**
 * Raises, lowers or flattens some tiles, and pulls the ground round them along so that no slope is
 * too steep. Flattening brings every tile to the level of the first. Returns a reason if it cannot.
 */
export function shapeLand(
  land: Land,
  plots: Plots,
  action: LandAction,
  keys: readonly number[],
): LandChanges | string {
  const first = keys[0];
  if (first === undefined) return 'Choose some ground first.';
  if (keys.some((key) => !owns(plots, tileOf(key)))) return NOT_YOURS;
  const levels = new Map<number, number>();
  const levelOf = (key: number) => levels.get(key) ?? landLevelOf(land, key);
  for (const key of keys) {
    const step = action === 'raise' ? 1 : -1;
    levels.set(
      key,
      action === 'flatten' ? landLevelOf(land, first) : landLevelOf(land, key) + step,
    );
  }
  // A Map can grow while it is read, so this spreads outwards from the chosen tiles.
  const settled = new Set(keys);
  for (const key of settled) {
    const level = levelOf(key);
    if (level > HIGHEST_LAND) return 'The land cannot be any higher.';
    if (level < LOWEST_LAND) return 'The land cannot be any lower.';
    for (let direction = 0; direction < DIRECTIONS.length; direction++) {
      const tile = beside(tileOf(key), direction);
      const wanted = (now: number) => Math.min(level + STEEPEST, Math.max(level - STEEPEST, now));
      if (!owns(plots, tile)) {
        if (wanted(0) !== 0) return 'The land has to be lower or higher further from the fence.';
        continue;
      }
      const next = tileKey(tile);
      const now = levelOf(next);
      if (wanted(now) === now) continue;
      levels.set(next, wanted(now));
      settled.delete(next);
      settled.add(next);
    }
    if (settled.size > TILE_KEYS) break;
  }
  const changes = new Map<number, LandTile>();
  for (const [key, level] of levels) {
    if (level !== landLevelOf(land, key)) changes.set(key, { level, water: isWet(land, key) });
  }
  if (changes.size === 0) return 'The ground is like that already.';
  return changes;
}

export function withChanges(land: Land, changes: LandChanges): Land {
  const next: Record<number, LandTile> = { ...land };
  for (const [key, tile] of changes) {
    if (tile.level === 0 && !tile.water) Reflect.deleteProperty(next, key);
    else next[key] = tile;
  }
  return next;
}

/** Checks that a lake can go on some tiles, or be filled in, and returns the tiles that change. */
export function setWater(
  land: Land,
  plots: Plots,
  water: boolean,
  keys: readonly number[],
): LandChanges | string {
  if (keys.some((key) => !owns(plots, tileOf(key)))) return NOT_YOURS;
  const changes = new Map<number, LandTile>();
  for (const key of keys) {
    const tile = tileOf(key);
    const { level, water: before } = landTile(land, tile);
    if (before === water) continue;
    if (
      water &&
      around(tile).some((next) => owns(plots, next) && landLevel(land, next) !== level)
    ) {
      return 'A lake needs flat ground all round it. Flatten the land first.';
    }
    changes.set(key, { level, water });
  }
  if (changes.size > 0) return changes;
  return water ? 'There is a lake here already.' : 'There is no lake here.';
}
