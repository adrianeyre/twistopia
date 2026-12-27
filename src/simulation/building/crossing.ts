import { MAX_LEVEL, beside, directionTo, tileKey, tileOf } from '../grid.ts';
import { NOT_YOURS, landLevelOf } from './land.ts';
import { owns } from './plots.ts';
import type { Plots } from './plots.ts';
import type { Occupancy } from './occupancy.ts';
import { DEEPEST_PATH, checkPathTile } from './placement.ts';

/**
 * Bridges and underpasses, which take a path from one side of a track to the other. The Player only
 * draws a line across, and this works out how high or deep it has to go, and where it slopes.
 */

export type CrossingKind = 'bridge' | 'underpass';

/** How many levels a crossing goes up or down at least: enough for a train, or for solid ground. */
const LEAST = 4;

/** The level of each tile of a crossing, in order from one end to the other. */
export type Crossing = ReadonlyMap<number, number>;

/** The tiles that carry a line straight on past one of its ends, until the edge of the park. */
function onwards(plots: Plots, end: number, before: number | undefined, most: number): number[] {
  const direction = before === undefined ? undefined : directionTo(tileOf(before), tileOf(end));
  const tiles: number[] = [];
  if (direction === undefined) return tiles;
  for (let tile = beside(tileOf(end), direction); tiles.length < most;) {
    if (!owns(plots, tile)) break;
    tiles.push(tileKey(tile));
    tile = beside(tile, direction);
  }
  return tiles;
}

/**
 * Finds the shortest crossing along a line of tiles. Each slope climbs one level for each tile, so
 * a line that is too short grows at its ends, except where an end is on a path already. Returns a
 * reason if there is none.
 */
export function planCrossing(
  kind: CrossingKind,
  drawn: readonly number[],
  occupancy: Occupancy,
): Crossing | string {
  const { paths, land, plots } = occupancy.built;
  const [first, last] = [drawn[0], drawn.at(-1)];
  if (first === undefined || last === undefined || first === last) {
    return `Drag from one side of the track to the other to build ${kind === 'bridge' ? 'a bridge' : 'an underpass'}.`;
  }
  if (drawn.some((key) => !owns(plots, tileOf(key)))) return NOT_YOURS;
  const up = kind === 'bridge' ? 1 : -1;
  const most = kind === 'bridge' ? MAX_LEVEL : DEEPEST_PATH;
  const before = paths[first] ? [] : onwards(plots, first, drawn[1], most);
  const after = paths[last] ? [] : onwards(plots, last, drawn.at(-2), most);
  const levelOf = (key: number) => paths[key]?.level ?? landLevelOf(land, key);

  const checked = new Map<string, string | undefined>();
  const problemAt = (key: number, level: number): string | undefined => {
    const path = paths[key];
    // Only one path can go over each tile, so a crossing can join another path but not cross it.
    if (path)
      return path.kind === 'path' && path.level === level ? undefined : 'A path is in the way.';
    const name = `${key} ${level}`;
    if (!checked.has(name)) checked.set(name, checkPathTile(tileOf(key), level, occupancy));
    return checked.get(name);
  };

  let reason: string | undefined;
  for (let extra = 0; extra <= before.length + after.length; extra++) {
    // Even slopes come first, so that the middle of the crossing stays near what was drawn.
    const shares = Array.from({ length: extra + 1 }, (_, ahead) => ahead).sort(
      (a, b) => Math.abs(a * 2 - extra) - Math.abs(b * 2 - extra),
    );
    for (const ahead of shares) {
      const behind = extra - ahead;
      if (behind > before.length || ahead > after.length) continue;
      const tiles = [...before.slice(0, behind).reverse(), ...drawn, ...after.slice(0, ahead)];
      const [from, to] = [levelOf(tiles[0] as number), levelOf(tiles.at(-1) as number)];
      const start = up > 0 ? Math.max(from, to) : Math.min(from, to);
      for (let height = LEAST; height <= most; height++) {
        const crest = start + height * up;
        const levels = tiles.map((_, index) =>
          up > 0
            ? Math.min(crest, from + index, to + tiles.length - 1 - index)
            : Math.max(crest, from - index, to - (tiles.length - 1 - index)),
        );
        // The slopes meet before they get there, and any more height would need a longer line.
        if (!levels.includes(crest)) break;
        const problem = tiles
          .map((key, index) => problemAt(key, levels[index] as number))
          .find((each) => each !== undefined);
        if (!problem) return new Map(tiles.map((key, index) => [key, levels[index] as number]));
        reason ??= problem;
      }
    }
  }
  return reason
    ? `${reason} Try somewhere with more room on both sides.`
    : 'There is no room for the slopes. Start and end further from the track.';
}
