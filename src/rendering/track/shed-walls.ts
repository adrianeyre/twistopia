import type { Ground } from '../../simulation/building/ground.ts';
import type { Shed } from '../../simulation/coaster/shed.ts';
import { TILE, tileAt, tileKey } from '../../simulation/grid.ts';
import type { Vector } from '../../simulation/vector.ts';
import type { Timbers } from './timbers.ts';

/** The long straight walls of the building over an indoor Coaster, ready to be decorated. */

interface Flat {
  readonly x: number;
  readonly z: number;
}

/** One side of a tile where the building ends, or where a higher part of it begins. */
export interface Side {
  readonly from: Flat;
  readonly to: Flat;
  readonly out: Flat;
  readonly top: number;
  /** Where it stands, if that is on a lower roof and not on the ground. */
  readonly bottom?: number;
  readonly rails?: number | undefined;
}

/** What a corner does to anything that runs along the wall: at an outside corner, it goes further. */
type Corner = 'outside' | 'inside' | 'straight';

/** A straight piece of wall, as long as it can be. */
export interface Run {
  readonly long: number;
  readonly bottom: number;
  readonly top: number;
  /** The highest ground along its foot. */
  readonly ground: number;
  /** True for a wall that stands on a lower part of the roof. */
  readonly isHigh: boolean;
  readonly corners: readonly [Corner, Corner];
  /** Points out of the building. */
  readonly out: Vector;
  /** A place on it: metres along, a height, and metres out from its face. */
  at(along: number, y: number, away?: number): Vector;
}

/** Everything that the building is made of. Each collects shapes with one surface. */
export interface Stuff {
  /** Paint, plaster and stone. */
  readonly walls: Timbers;
  /** Shiny trim. */
  readonly trims: Timbers;
  readonly columns: Timbers;
  readonly balls: Timbers;
  readonly ice: Timbers;
  readonly glows: Timbers;
  readonly globes: Timbers;
  /** Round plates that shine, for the tops of windows. */
  readonly discs: Timbers;
  readonly sparks: Timbers;
  readonly spikes: Timbers;
  readonly bulbs: Timbers;
}

const THICK = 0.24;

/** Joins the sides of tiles into straight runs. A gap for the train is always a run by itself. */
export function runsOf(sides: readonly Side[], ground: Ground, { tops }: Shed): Run[] {
  const ends = new Map<string, Side>();
  const name = ({ x, z }: Flat, { out, top, bottom, rails }: Side) =>
    [x, z, out.x, out.z, top, bottom ?? '', rails ?? ''].map(String).join();
  for (const side of sides) ends.set(name(side.from, side), side);
  const isLed = new Set(
    sides.filter(({ rails }) => rails === undefined).map((side) => name(side.to, side)),
  );
  const heightAt = (x: number, z: number) => tops.get(tileKey(tileAt(x, z))) ?? -Infinity;
  return sides.flatMap((first): Run[] => {
    if (first.rails !== undefined || isLed.has(name(first.from, first))) return [];
    let last = first;
    const points = [first.from, first.to];
    for (;;) {
      const next = ends.get(name(last.to, last));
      if (!next) break;
      last = next;
      points.push(next.to);
    }
    const { from, out, top, bottom } = first;
    const { to } = last;
    const long = Math.hypot(to.x - from.x, to.z - from.z);
    const [ux, uz] = [(to.x - from.x) / long, (to.z - from.z) / long];
    // A corner is an outside one if there is no roof as high as this one round it.
    const corner = (end: Flat, way: number): Corner => {
      const beyond = { x: end.x + ux * way, z: end.z + uz * way };
      if (heightAt(beyond.x + out.x, beyond.z + out.z) > top - 0.01) return 'inside';
      return heightAt(beyond.x - out.x, beyond.z - out.z) > top - 0.01 ? 'straight' : 'outside';
    };
    const heights = points.map(({ x, z }) => ground.heightAt(x, z));
    const at = (along: number, y: number, away = 0): Vector => ({
      x: from.x + ux * along + out.x * away,
      y,
      z: from.z + uz * along + out.z * away,
    });
    return [
      {
        long,
        top,
        bottom: bottom ?? Math.min(...heights) - 0.4,
        ground: bottom ?? Math.max(...heights),
        isHigh: bottom !== undefined,
        corners: [corner(from, -1), corner(to, 1)],
        out: { x: out.x, y: 0, z: out.z },
        at,
      },
    ];
  });
}

/** Lays something all the way along a wall, so that it meets the next one neatly at each corner. */
export function edging(
  timbers: Timbers,
  { long, corners, at, out }: Run,
  y: number,
  away: number,
  wide: number,
  high: number,
  colour: string,
): void {
  const reach = (corner: Corner) =>
    corner === 'outside' ? away + wide / 2 : corner === 'inside' ? -(away - wide / 2) : 0;
  timbers.bar(
    at(-reach(corners[0]), y, away),
    at(long + reach(corners[1]), y, away),
    high,
    wide,
    colour,
    out,
  );
}

/** The wall itself. */
export function sheathe({ walls }: Stuff, run: Run, colour: string): void {
  const { long, bottom, top, at, out } = run;
  const middle = (bottom + top) / 2;
  walls.bar(
    at(0, middle, -THICK / 2),
    at(long, middle, -THICK / 2),
    top - bottom,
    THICK,
    colour,
    out,
  );
}

/** Splits a wall into equal parts about as wide as asked, and says where the middle of each is. */
export function baysOf({ long }: Run, wanted = TILE * 2): { middle: number; wide: number }[] {
  const count = Math.max(1, Math.round(long / wanted));
  const wide = long / count;
  return Array.from({ length: count }, (_, index) => ({ middle: (index + 0.5) * wide, wide }));
}

/** An upright bar against a wall. */
export function upright(
  timbers: Timbers,
  { at, out }: Run,
  along: number,
  [low, high]: readonly [number, number],
  away: number,
  wide: number,
  deep: number,
  colour: string,
): void {
  if (high - low < 0.02) return;
  timbers.bar(at(along, low, away), at(along, high, away), wide, deep, colour, out);
}
