import { trackOf } from '../building/objects.ts';
import type { PlacedCoaster } from '../building/objects.ts';
import { landRange } from '../building/ground.ts';
import type { Volume } from '../building/ground.ts';
import type { Land } from '../building/land.ts';
import {
  LEVEL_HEIGHT,
  TILE,
  isInPark,
  rotateFlat,
  tileAt,
  tileKey,
  tileMiddle,
  tileOf,
} from '../grid.ts';
import type { Rotation, Tile } from '../grid.ts';
import { styleOf } from './styles.ts';

/**
 * The building over an indoor Coaster. It follows from the track, like the supports, so it is never
 * saved, and it grows by itself as the Player adds pieces. It is made of blocks two tiles wide, so
 * that its walls are long and straight however much the track wanders, and it is taller where the
 * track is.
 */
export interface Shed {
  /** The keys of the tiles that it covers. */
  readonly tiles: ReadonlySet<number>;
  /** The underside of its highest ceiling, in metres from the level of a new park. */
  readonly top: number;
  /** The underside of the ceiling over each tile. */
  readonly tops: ReadonlyMap<number, number>;
}

/** From the highest rails up to the ceiling, in metres. */
const HEADROOM = 3.6;
/** Track within this far of the station is outside, in a courtyard that shows the way in. */
const PORCH = 5;
/** From the track to the walls. */
const REACH = 1.9;
/** From the track to a wall that cuts into the courtyard, which is as near as a train can pass. */
const SQUEEZE = 1.4;
const FOUNDATIONS = 0.35;
/** Tiles along each side of a block. */
const BLOCK = 2;
/** Each part of the roof is this much higher than the next, or twice or three times as much. */
const STEP = 3.5;
const LOWEST = 6.5;
/** Room over the ceiling for the shape of the roof. */
const ROOFING = 2;

const sheds = new WeakMap<PlacedCoaster, Shed | null>();

/** The building over a Coaster, or undefined if it has none, or no track outside its station. */
export function shedOf(coaster: PlacedCoaster): Shed | undefined {
  if (!styleOf(coaster.style).shed) return undefined;
  let shed = sheds.get(coaster);
  if (shed === undefined) {
    shed = build(coaster);
    sheds.set(coaster, shed);
  }
  return shed ?? undefined;
}

/** A place in the building's own grid, measured in tiles or blocks from the start of the station. */
interface Cell {
  readonly right: number;
  readonly ahead: number;
}
const cellKey = ({ right, ahead }: Cell): string => `${right},${ahead}`;

/** The corners of the courtyard are at the corners of blocks. */
const blockAt = ({ right, ahead }: Cell): Cell => ({
  right: Math.floor((right - COURT.left) / BLOCK),
  ahead: Math.floor((ahead - COURT.back) / BLOCK),
});
/** The open space round the station, in tiles. */
const COURT = { left: -1, right: 2, back: -1, front: 6 } as const;

interface Block extends Cell {
  /** The highest rails in it, or undefined where it only fills a gap. */
  readonly rails: number | undefined;
}

function build(coaster: PlacedCoaster): Shed | null {
  const { frames, distances, pieces, length, closed } = trackOf(coaster);
  const station = coaster.pieces[0]?.kind === 'station' ? (pieces[0]?.to ?? 0) : 0;
  const last = closed ? length - PORCH : Infinity;
  const blocks = new Map<string, Block>();
  /** Tiles that the train itself goes over, which have to be covered even in the courtyard. */
  const needed = new Set<number>();
  frames.forEach(({ position: { x, y, z } }, index) => {
    const distance = distances[index] ?? 0;
    if (index % 6 !== 0 || distance < station + PORCH || distance > last) return;
    for (const dx of [-1, 0, 1]) {
      for (const dz of [-1, 0, 1]) {
        const tile = tileAt(x + dx * REACH, z + dz * REACH);
        const block = blockAt(cellOf(coaster, tile.x, tile.z));
        const known = blocks.get(cellKey(block))?.rails ?? -Infinity;
        blocks.set(cellKey(block), { ...block, rails: Math.max(known, y) });
        needed.add(tileKey(tileAt(x + dx * SQUEEZE, z + dz * SQUEEZE)));
      }
    }
  });
  if (blocks.size === 0) return null;
  fill(blocks);
  const heights = ceilings([...blocks.values()], coaster.level * LEVEL_HEIGHT);
  const tops = new Map<number, number>();
  for (const block of blocks.values()) {
    for (let index = 0; index < BLOCK * BLOCK; index++) {
      const cell = {
        right: block.right * BLOCK + COURT.left + (index % BLOCK),
        ahead: block.ahead * BLOCK + COURT.back + Math.floor(index / BLOCK),
      };
      const tile = tileFor(coaster, cell);
      const key = tileKey(tile);
      if (!isInPark(tile) || isPlatform(cell) || (isInCourt(cell) && !needed.has(key))) continue;
      tops.set(key, heights.get(cellKey(block)) as number);
    }
  }
  if (tops.size === 0) return null;
  return { tiles: new Set(tops.keys()), top: Math.max(...tops.values()), tops };
}

/** Covers the ground that the track goes round, so that the building has no holes in it. */
function fill(blocks: Map<string, Block>): void {
  const all = [...blocks.values()];
  const rows = new Map<number, number[]>();
  const columns = new Map<number, number[]>();
  for (const { right, ahead } of all) {
    rows.set(ahead, [...(rows.get(ahead) ?? []), right]);
    columns.set(right, [...(columns.get(right) ?? []), ahead]);
  }
  const isBetween = (value: number, places: readonly number[] = []) =>
    value > Math.min(...places) && value < Math.max(...places);
  for (const right of columns.keys()) {
    for (const ahead of rows.keys()) {
      const cell = { right, ahead };
      if (blocks.has(cellKey(cell))) continue;
      if (isBetween(right, rows.get(ahead)) && isBetween(ahead, columns.get(right))) {
        blocks.set(cellKey(cell), { ...cell, rails: undefined });
      }
    }
  }
  // A notch with walls on three sides would look like a mistake.
  for (const right of columns.keys()) {
    for (const ahead of rows.keys()) {
      const cell = { right, ahead };
      const walls = around(cell).filter((beside) => blocks.has(cellKey(beside)));
      if (!blocks.has(cellKey(cell)) && walls.length > 2) {
        blocks.set(cellKey(cell), { ...cell, rails: undefined });
      }
    }
  }
}

const around = ({ right, ahead }: Cell): Cell[] => [
  { right: right + 1, ahead },
  { right: right - 1, ahead },
  { right, ahead: ahead + 1 },
  { right, ahead: ahead - 1 },
];

/** The height of the ceiling over each block. The building goes up in a few broad steps. */
function ceilings(blocks: readonly Block[], ground: number): Map<string, number> {
  const known = new Map(blocks.map((block) => [cellKey(block), block]));
  const top = Math.max(...blocks.map(({ rails }) => rails ?? ground)) + HEADROOM;
  const heights = new Map(
    blocks.map(({ right, ahead }) => {
      // Looking at the blocks round about makes each step at least three blocks wide.
      let rails = -Infinity;
      for (const dr of [-1, 0, 1]) {
        for (const da of [-1, 0, 1]) {
          const beside = known.get(cellKey({ right: right + dr, ahead: ahead + da }));
          rails = Math.max(rails, beside?.rails ?? -Infinity);
        }
      }
      const least = Math.max(rails + HEADROOM, ground + LOWEST);
      const steps = Math.max(0, Math.floor((top - least) / STEP));
      return [cellKey({ right, ahead }), top - steps * STEP];
    }),
  );
  // Nor is there ever a pit in the roof, with something higher on three sides or more.
  for (const block of blocks) {
    const third = around(block)
      .map((beside) => heights.get(cellKey(beside)) ?? -Infinity)
      .sort((a, b) => b - a)[2] as number;
    if (third > (heights.get(cellKey(block)) as number)) heights.set(cellKey(block), third);
  }
  return heights;
}

function cellOf(coaster: PlacedCoaster, x: number, z: number): Cell {
  const back = ((4 - coaster.rotation) % 4) as Rotation;
  const { x: right, z: behind } = rotateFlat(x - coaster.x, z - coaster.z, back);
  return { right, ahead: -behind };
}

function tileFor(coaster: PlacedCoaster, { right, ahead }: Cell): Tile {
  const { x, z } = rotateFlat(right, -ahead, coaster.rotation);
  return { x: coaster.x + x, z: coaster.z + z };
}

/** The station, with the ways in and out of it, stays in the open whatever happens. */
const isPlatform = ({ right, ahead }: Cell): boolean =>
  right >= 0 && right <= 2 && ahead >= 0 && ahead <= 5;

const isInCourt = ({ right, ahead }: Cell): boolean =>
  right >= COURT.left && right <= COURT.right && ahead >= COURT.back && ahead <= COURT.front;

/** The space that the building takes up. Nothing else can be built there. */
export function shedVolumes(coaster: PlacedCoaster, land: Land): Volume[] {
  return [...(shedOf(coaster)?.tops ?? [])].map(([key, top]) => ({
    key,
    bottom: landRange(land, key).low - FOUNDATIONS,
    top: top + ROOFING,
  }));
}

/** One side of a tile where the building ends. */
export interface Wall {
  readonly from: { readonly x: number; readonly z: number };
  readonly to: { readonly x: number; readonly z: number };
  /** Flat unit vector that points out of the building. */
  readonly out: { readonly x: number; readonly z: number };
  /** Height of the rails where the train goes through this wall. */
  readonly rails: number | undefined;
  /** The ceiling behind it. */
  readonly top: number;
}

/** A wall that stands on the roof of a lower part of the building, and holds up a higher one. */
export interface Rise extends Omit<Wall, 'rails'> {
  readonly bottom: number;
}

const SIDES = [
  { x: 0, z: -1 },
  { x: 1, z: 0 },
  { x: 0, z: 1 },
  { x: -1, z: 0 },
] as const;

/** The outside walls, one for each side of a tile, with the places where the train goes through. */
export function wallsOf(coaster: PlacedCoaster): Wall[] {
  const shed = shedOf(coaster);
  if (!shed) return [];
  const { frames } = trackOf(coaster);
  const crossings = new Map<string, number>();
  frames.forEach(({ position }, index) => {
    const next = frames[index + 1]?.position;
    if (!next) return;
    const [here, there] = [tileAt(position.x, position.z), tileAt(next.x, next.z)];
    const [a, b] = [tileKey(here), tileKey(there)];
    if (a === b || shed.tiles.has(a) === shed.tiles.has(b)) return;
    crossings.set([a, b].sort((c, d) => c - d).join(), position.y);
  });
  return edgesOf(shed).flatMap(({ key, other, isOutside, edge }) =>
    isOutside ? [{ ...edge, rails: crossings.get([key, other].sort((c, d) => c - d).join()) }] : [],
  );
}

/** The walls between one height of roof and the next. */
export function risesOf(coaster: PlacedCoaster): Rise[] {
  const shed = shedOf(coaster);
  if (!shed) return [];
  return edgesOf(shed).flatMap(({ other, isOutside, edge }) => {
    const bottom = shed.tops.get(other) ?? Infinity;
    return !isOutside && bottom < edge.top - 0.01 ? [{ ...edge, bottom }] : [];
  });
}

/** Every side of every tile that it covers, seen from inside that tile. */
function edgesOf({ tops }: Shed) {
  return [...tops].flatMap(([key, top]) => {
    const { x, z } = tileOf(key);
    const middle = tileMiddle({ x, z });
    return SIDES.map((out) => {
      const beyond = { x: x + out.x, z: z + out.z };
      const other = tileKey(beyond);
      const [mx, mz] = [middle.x + (out.x * TILE) / 2, middle.z + (out.z * TILE) / 2];
      const [ax, az] = [-out.z, out.x];
      const half = TILE / 2;
      return {
        key,
        other,
        isOutside: !isInPark(beyond) || !tops.has(other),
        edge: {
          from: { x: mx - ax * half, z: mz - az * half },
          to: { x: mx + ax * half, z: mz + az * half },
          out,
          top,
        },
      };
    });
  });
}
