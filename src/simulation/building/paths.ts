import {
  DIRECTIONS,
  GATE,
  LEVEL_HEIGHT,
  TILE,
  beside,
  directionTo,
  isInPark,
  tileAt,
  tileKey,
  tileMiddle,
  tileOf,
} from '../grid.ts';

export interface PathTile {
  readonly kind: 'path' | 'queue';
  readonly level: number;
  /**
   * For a queue line only: which neighbours it joins, as bits numbered like `DIRECTIONS`. Storing
   * them lets a queue line fold back beside itself without getting mixed up.
   */
  readonly links: number;
}

export type Paths = Readonly<Record<number, PathTile>>;

export const GATE_KEY = tileKey(GATE);

const joinsLevel = (a: PathTile, b: PathTile) => Math.abs(a.level - b.level) <= 1;
const opposite = (direction: number) => (direction + 2) & 3;
const linkCount = ({ links }: PathTile) =>
  DIRECTIONS.reduce((count, _, direction) => count + ((links >> direction) & 1), 0);

export function neighbourKey(key: number, direction: number): number | undefined {
  const tile = beside(tileOf(key), direction);
  return isInPark(tile) ? tileKey(tile) : undefined;
}

/** The ordinary path tiles that can be walked to from another. */
export function pathNeighbours(paths: Paths, key: number): number[] {
  const here = paths[key];
  if (!here) return [];
  return DIRECTIONS.flatMap((_, direction) => {
    const next = neighbourKey(key, direction);
    const there = next === undefined ? undefined : paths[next];
    return next !== undefined && there?.kind === 'path' && joinsLevel(here, there) ? [next] : [];
  });
}

/** True if people walk from one tile to the next in this direction. */
export function joinsPath(paths: Paths, key: number, direction: number): boolean {
  const next = neighbourKey(key, direction);
  const [here, there] = [paths[key], next === undefined ? undefined : paths[next]];
  if (!here || !there || !joinsLevel(here, there)) return false;
  if (here.kind === there.kind) {
    return here.kind === 'path' || ((here.links >> direction) & 1) === 1;
  }
  // Only the loose end of a queue line meets the path.
  return linkCount(here.kind === 'queue' ? here : there) < 2;
}

/** Adds tiles along a drag. Existing tiles are left alone. Returns only the tiles that change. */
export function layPath(
  paths: Paths,
  kind: PathTile['kind'],
  keys: readonly number[],
  /** One level for all of them, or a way to find the level of each. */
  level: number | ((key: number) => number),
): Map<number, PathTile> {
  const changed = new Map<number, PathTile>();
  const get = (key: number) => changed.get(key) ?? paths[key];
  for (const key of keys) {
    if (get(key)) continue;
    changed.set(key, { kind, level: typeof level === 'number' ? level : level(key), links: 0 });
  }
  if (kind === 'path') return changed;

  const link = (a: number, b: number) => {
    const direction = directionTo(tileOf(a), tileOf(b));
    const [from, to] = [get(a), get(b)];
    if (direction === undefined || from?.kind !== 'queue' || to?.kind !== 'queue') return;
    if (!joinsLevel(from, to) || linkCount(from) > 1 || linkCount(to) > 1) return;
    changed.set(a, { ...from, links: from.links | (1 << direction) });
    changed.set(b, { ...to, links: to.links | (1 << opposite(direction)) });
  };
  keys.forEach((key, index) => {
    const next = keys[index + 1];
    if (next !== undefined && (changed.has(key) || changed.has(next))) link(key, next);
  });
  // Join each end of the new line to the loose end of a line that is already there.
  const added = keys.filter((key) => !paths[key]);
  for (const end of new Set([added[0], added.at(-1)])) {
    if (end === undefined) continue;
    for (let direction = 0; direction < 4; direction++) {
      const next = neighbourKey(end, direction);
      if (next !== undefined && paths[next]?.kind === 'queue' && linkCount(paths[next]) < 2) {
        link(end, next);
      }
    }
  }
  return changed;
}

/** Works out every tile that changes when some are removed. `undefined` means it is gone. */
export function removePath(
  paths: Paths,
  keys: readonly number[],
): Map<number, PathTile | undefined> {
  const changed = new Map<number, PathTile | undefined>();
  for (const key of keys) {
    if (paths[key] && key !== GATE_KEY) changed.set(key, undefined);
  }
  for (const key of [...changed.keys()]) {
    for (let direction = 0; direction < 4; direction++) {
      const next = neighbourKey(key, direction);
      if (next === undefined) continue;
      const tile = changed.has(next) ? changed.get(next) : paths[next];
      const bit = 1 << opposite(direction);
      if (tile && tile.links & bit) changed.set(next, { ...tile, links: tile.links & ~bit });
    }
  }
  return changed;
}

/** Follows a queue line from the Ride's entrance to its far end. */
export function queueLine(paths: Paths, first: number): number[] {
  if (paths[first]?.kind !== 'queue') return [];
  const line = [first];
  const seen = new Set(line);
  for (let key: number | undefined = first; key !== undefined;) {
    const { links } = paths[key] as PathTile;
    const from: number = key;
    key = undefined;
    for (let direction = 0; direction < 4 && key === undefined; direction++) {
      const next = neighbourKey(from, direction);
      if (next === undefined || !((links >> direction) & 1)) continue;
      if (paths[next]?.kind === 'queue' && !seen.has(next)) key = next;
    }
    if (key !== undefined) {
      line.push(key);
      seen.add(key);
    }
  }
  return line;
}

/** Which way each side of a tile slopes: -1, 0 or 1 level, or undefined if nothing joins there. */
export function edgeSteps(paths: Paths, key: number): (number | undefined)[] {
  const here = paths[key];
  return DIRECTIONS.map((_, direction) => {
    const next = neighbourKey(key, direction);
    const there = next === undefined ? undefined : paths[next];
    return here && there && joinsLevel(here, there) ? there.level - here.level : undefined;
  });
}

/**
 * The height of the path at a point, or undefined where there is none. Each tile is level in its
 * middle and slopes to meet its neighbours halfway, so a walk from tile to tile is even.
 */
export function pathHeight(paths: Paths, x: number, z: number): number | undefined {
  const tile = tileAt(x, z);
  if (!isInPark(tile)) return undefined;
  const key = tileKey(tile);
  const here = paths[key];
  if (!here) return undefined;
  const middle = tileMiddle(tile);
  const across = ((x - middle.x) / TILE) * 2;
  const along = ((z - middle.z) / TILE) * 2;
  const [north = 0, east = 0, south = 0, west = 0] = edgeSteps(paths, key).map((step) => step ?? 0);
  const slopeX = (across > 0 ? east : west) * Math.abs(across);
  const slopeZ = (along > 0 ? south : north) * Math.abs(along);
  const onlyX = north === 0 && south === 0;
  const onlyZ = east === 0 && west === 0;
  const slope = onlyX
    ? slopeX
    : onlyZ
      ? slopeZ
      : Math.abs(across) > Math.abs(along)
        ? slopeX
        : slopeZ;
  return (here.level + slope / 2) * LEVEL_HEIGHT;
}
