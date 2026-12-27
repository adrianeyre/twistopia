import { DEEPEST_TRACK, HIGHEST_TRACK, LOWEST_TRACK } from '../coaster/pieces.ts';
import { LIMITS } from '../coaster/limits.ts';
import { spaceOf } from '../coaster/styles.ts';
import type { TrainSpace } from '../coaster/styles.ts';
import type { TrackFrame } from '../coaster/track.ts';
import {
  DIRECTIONS,
  LEVEL_HEIGHT,
  TILE,
  isInPark,
  rotateFlat,
  tileAt,
  tileKey,
  tileMiddle,
  tileOf,
} from '../grid.ts';
import type { Tile } from '../grid.ts';
import type { Vector } from '../vector.ts';
import {
  LAKE_DEPTH,
  edgeProfile,
  isWet,
  landHeight,
  landLevel,
  landLevelOf,
  waterHeight,
} from './land.ts';
import type { Land, Profile } from './land.ts';
import { groundTiles, stationTiles, trackOf } from './objects.ts';
import type { PlacedObject } from './objects.ts';
import { edgeSteps, pathHeight } from './paths.ts';
import type { PathTile, Paths } from './paths.ts';

/** Room for people to walk on a path. */
export const HEADROOM = 2.6;
/** From the middle of a raised path down to its underside, where it slopes to the next tile. */
export const DECK = 0.75;
/** Ground left above a tunnel. With any less, the ground is dug away and it is open to the sky. */
export const COVER = 0.6;

/** Ground that has been dug out of one tile. */
export interface Dig {
  readonly floor: number;
  /** Undefined where it is open to the sky. */
  readonly ceiling: number | undefined;
}

/** The lowest and highest points of the bare ground on a tile. */
export function landRange(land: Land, key: number): { low: number; high: number } {
  const tile = tileOf(key);
  const middle = landLevel(land, tile) * LEVEL_HEIGHT;
  let [low, high] = [Infinity, middle];
  for (let direction = 0; direction < 4; direction++) {
    const profile = edgeProfile(land, tile, direction);
    low = Math.min(low, ...profile);
    high = Math.max(high, ...profile);
  }
  // The middle of a lake is as deep as its bed.
  low = Math.min(low, isWet(land, key) ? middle - LAKE_DEPTH : middle);
  return { low, high };
}

/** Part of the air above one tile, in metres from the level of a new park. */
export interface Volume {
  readonly key: number;
  readonly bottom: number;
  readonly top: number;
  /** Set for the way of a train, which can run between the legs of a raised path. */
  readonly isTrack?: boolean;
  /** Set for the space under a raised path. Only its legs are there, and they make way for track. */
  readonly isLegs?: boolean;
}

const USUAL_SPACE: TrainSpace = { above: LIMITS.trainAbove, below: LIMITS.trainBelow };

/** The space that a train needs as it passes one point of the track. */
export function volumesAt(
  { position, up, calm }: TrackFrame,
  { above, below }: TrainSpace = USUAL_SPACE,
): Volume[] {
  const { x, y, z } = position;
  const { trainHalfWidth: reach } = LIMITS;
  // Upside down, the riders are on the other side of the track, and on its side they stick out.
  const lean = calm ? (above > below ? above : -below) : 0;
  const keys = new Set(
    [-reach, 0, reach].flatMap((dx) =>
      [-reach, 0, reach].flatMap((dz) =>
        (calm ? [0, 1] : [0]).map((share) =>
          tileKey(tileAt(x + dx + up.x * lean * share, z + dz + up.z * lean * share)),
        ),
      ),
    ),
  );
  const [bottom, top] = calm
    ? [Math.min(up.y * above, -up.y * below) - 0.3, Math.max(up.y * above, -up.y * below) + 0.3]
    : [-below, above];
  return [...keys].map((key) => ({ key, bottom: y + bottom, top: y + top, isTrack: true }));
}

/** Track is checked once for every metre. */
export const TRACK_CHECK_EVERY = 8;
/** From the rails down to the lowest part of a train. */
const RAIL_CLEARANCE = LIMITS.trainBelow - LOWEST_TRACK;

const isOpen = (top: number, low: number) => top + COVER > low;

/** The space under the ground that a path needs, or undefined for a path on or above the ground. */
export function pathDig(paths: Paths, land: Land, key: number): Dig | undefined {
  const path = paths[key];
  if (!path || path.level >= landLevelOf(land, key)) return undefined;
  const steps = edgeSteps(paths, key).map((step) => (step ?? 0) / 2);
  const top = (path.level + Math.max(0, ...steps)) * LEVEL_HEIGHT + HEADROOM;
  return {
    floor: (path.level + Math.min(0, ...steps)) * LEVEL_HEIGHT - 0.3,
    ceiling: isOpen(top, landRange(land, key).low) ? undefined : top + 0.2,
  };
}

/** Works out where the ground is dug away for paths and track. */
export function digsOf(
  land: Land,
  objects: readonly PlacedObject[],
  paths: Paths,
): Map<number, Dig> {
  const digs = new Map<number, Dig>();
  const dig = (key: number, { floor, ceiling }: Dig) => {
    const before = digs.get(key);
    const isCovered = ceiling !== undefined && (!before || before.ceiling !== undefined);
    digs.set(key, {
      floor: Math.min(floor, before?.floor ?? floor),
      ceiling: isCovered ? Math.max(ceiling, before?.ceiling ?? ceiling) : undefined,
    });
  };
  for (const key of Object.keys(paths).map(Number)) {
    const found = pathDig(paths, land, key);
    if (found) dig(key, found);
  }
  for (const object of objects) {
    if (object.kind !== 'coaster') continue;
    const own = new Set(stationTiles(object).map(tileKey));
    const space = spaceOf(object.style);
    trackOf(object).frames.forEach((frame, index) => {
      if (index % (TRACK_CHECK_EVERY / 2) !== 0 || frame.position.y > 12) return;
      for (const { key, bottom, top } of volumesAt(frame, space)) {
        if (own.has(key)) continue;
        const { low, high } = landRange(land, key);
        if (bottom + RAIL_CLEARANCE >= high - 0.01) continue;
        dig(key, { floor: bottom, ceiling: isOpen(top, low) ? undefined : top + 0.2 });
      }
    });
  }
  return digs;
}

/** Says why track cannot pass through the ground at one point, or undefined if it can. */
export function groundProblem(
  land: Land,
  { position }: TrackFrame,
  { above, below }: TrainSpace = USUAL_SPACE,
): string | undefined {
  const { x, y, z } = position;
  if (y > HIGHEST_TRACK) return `The track would be over ${HIGHEST_TRACK} m high.`;
  if (y < DEEPEST_TRACK) return 'The track would be too deep underground.';
  const key = tileKey(tileAt(x, z));
  if (!isWet(land, key)) return undefined;
  const bank = landLevelOf(land, key) * LEVEL_HEIGHT;
  const isUnder = y + above + COVER <= bank - LAKE_DEPTH;
  return y - below + RAIL_CLEARANCE < bank && !isUnder
    ? 'The track would go into a lake.'
    : undefined;
}

/** The top of the ground on one tile, as it is once everything has been built. */
export interface TileShape {
  readonly middle: number;
  /** The height along each side, in the order of `DIRECTIONS`. */
  readonly edges: readonly Profile[];
}

const flat = (height: number): TileShape => ({
  middle: height,
  edges: DIRECTIONS.map(() => [height, height, height]),
});

/** Rows of the point on each side of a tile, as shares of half a tile from its middle. */
const sidePoints = (direction: number) => {
  const { x, z } = DIRECTIONS[direction] as Tile;
  return [-1, 0, 1].map((along) => (x === 0 ? { x: along, z } : { x, z: along }));
};

/**
 * The ground as people find it: the land, less what has been dug away, and levelled under
 * buildings. Like `ParkLayout`, it follows from park state, so it is never saved.
 */
export class Ground {
  readonly land: Land;
  readonly digs: ReadonlyMap<number, Dig>;
  readonly #paths: Paths;
  readonly #pads = new Set<number>();
  /** Path tiles that are level all over, with their heights. Others are `undefined`. */
  readonly #level = new Map<number, number | undefined>();

  constructor(land: Land, objects: readonly PlacedObject[], paths: Paths) {
    this.land = land;
    this.#paths = paths;
    this.digs = digsOf(land, objects, paths);
    for (const object of objects) {
      if (object.kind === 'scenery') continue;
      for (const tile of groundTiles(object)) this.#pads.add(tileKey(tile));
    }
  }

  isWet(key: number): boolean {
    return isWet(this.land, key);
  }

  /** True where the ground above a path or track has been dug right away. */
  isCutting(key: number): boolean {
    const dig = this.digs.get(key);
    return dig !== undefined && dig.ceiling === undefined;
  }

  shape(key: number): TileShape {
    const dig = this.digs.get(key);
    if (dig && dig.ceiling === undefined) return flat(dig.floor);
    if (this.#pads.has(key)) return flat(landLevelOf(this.land, key) * LEVEL_HEIGHT);
    const tile = tileOf(key);
    const middle = landHeight(this.land, tileMiddle(tile).x, tileMiddle(tile).z);
    const edges = DIRECTIONS.map((_, direction) => edgeProfile(this.land, tile, direction));
    const path = this.#paths[key];
    if (!path || dig || path.level !== landLevelOf(this.land, key)) return { middle, edges };
    // The ground beside a path is cut back level with it.
    return {
      middle,
      edges: edges.map((profile, direction) => {
        const points = sidePoints(direction);
        return profile.map((height, index) =>
          Math.min(height, this.#pathAt(tile, path, points[index] as Tile)),
        ) as unknown as Profile;
      }),
    };
  }

  /**
   * The height that people walk at. Where there is a path under the ground, `from` says which of
   * the two they are nearer to. Without it, they are on the path.
   */
  heightAt(x: number, z: number, from?: number): number {
    const tile = tileAt(x, z);
    if (!isInPark(tile)) return 0;
    const key = tileKey(tile);
    const level = this.#levelPath(key);
    if (level !== undefined) return level;
    const path = pathHeight(this.#paths, x, z);
    const isCutting = this.isCutting(key);
    if (path !== undefined) {
      if (from === undefined || isCutting) return path;
      const land = this.#surfaceAt(key, x, z);
      return path < land - 1 && Math.abs(land - from) < Math.abs(path - from) ? land : path;
    }
    return isCutting ? (this.digs.get(key)?.floor ?? 0) : this.#surfaceAt(key, x, z);
  }

  /** True where a point is inside a hill or under water, and not in a tunnel or a cutting. */
  isBuried({ x, y, z }: Vector, margin = 0): boolean {
    const tile = tileAt(x, z);
    if (!isInPark(tile)) return y < margin;
    const key = tileKey(tile);
    const dig = this.digs.get(key);
    if (dig) {
      const isAbove = y >= dig.floor + margin;
      if (dig.ceiling === undefined) return !isAbove;
      if (isAbove && y <= dig.ceiling - margin) return false;
    }
    const surface = this.isWet(key) ? waterHeight(this.land, key) : this.#surfaceAt(key, x, z);
    return y < surface + margin;
  }

  /**
   * Most paths are level and lie on the ground. Thousands of Visitors ask about them on every
   * step, so the answer is kept. It is always the same one that the longer way would give.
   */
  #levelPath(key: number): number | undefined {
    if (this.#level.has(key)) return this.#level.get(key);
    const path = this.#paths[key];
    let level: number | undefined;
    if (path && edgeSteps(this.#paths, key).every((step) => !step)) {
      const height = path.level * LEVEL_HEIGHT;
      const { x, z } = tileMiddle(tileOf(key));
      const reach = TILE * 0.4999;
      const corners = [-reach, reach].flatMap((dx) =>
        [-reach, reach].map((dz) => this.#surfaceAt(key, x + dx, z + dz)),
      );
      const highest = Math.max(this.#surfaceAt(key, x, z), ...corners);
      if (this.isCutting(key) || height >= highest - 0.9) level = height;
    }
    this.#level.set(key, level);
    return level;
  }

  #surfaceAt(key: number, x: number, z: number): number {
    return this.#pads.has(key)
      ? landLevelOf(this.land, key) * LEVEL_HEIGHT
      : landHeight(this.land, x, z);
  }

  #pathAt(tile: Tile, path: PathTile, share: Tile): number {
    const middle = tileMiddle(tile);
    const inside = 0.499 * TILE;
    return (
      pathHeight(this.#paths, middle.x + share.x * inside, middle.z + share.z * inside) ??
      path.level * LEVEL_HEIGHT
    );
  }
}

/** The direction that the front of a turned object faces, if it faces north unturned. */
export function facing(rotation: 0 | 1 | 2 | 3): number {
  const { x, z } = rotateFlat(0, -1, rotation);
  return DIRECTIONS.findIndex((step) => step.x === x && step.z === z);
}
