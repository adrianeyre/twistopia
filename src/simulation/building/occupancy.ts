import { sceneVolumes } from '../coaster/scenes.ts';
import { shedVolumes } from '../coaster/shed.ts';
import { spaceOf } from '../coaster/styles.ts';
import type { TrainSpace } from '../coaster/styles.ts';
import { LEVEL_HEIGHT, tileKey } from '../grid.ts';
import { DECK, HEADROOM, TRACK_CHECK_EVERY, landRange, pathDig, volumesAt } from './ground.ts';
import type { Volume } from './ground.ts';
import { isOnGround, wayOf, wayTiles } from '../rides/way.ts';
import type { Land } from './land.ts';
import { STATION_HEIGHT, definitionOf, groundTiles, stationTiles, trackOf } from './objects.ts';
import type { PlacedObject } from './objects.ts';
import type { Paths } from './paths.ts';
import type { Plots } from './plots.ts';

export type { Volume } from './ground.ts';

/** How far foundations go below the lowest point of the ground. */
const FOUNDATIONS = 0.35;

/** The parts of the park that take up room. */
export interface Built {
  readonly objects: readonly PlacedObject[];
  readonly paths: Paths;
  readonly land: Land;
  readonly plots: Plots;
}

/** Track that is not deep enough for a tunnel needs all the ground above it dug away. */
export function trackVolumes(
  land: Land,
  frame: Parameters<typeof volumesAt>[0],
  space: TrainSpace,
): Volume[] {
  return volumesAt(frame, space).map((volume) => {
    const { low, high } = landRange(land, volume.key);
    const isOpen = volume.bottom < low && volume.top > low - FOUNDATIONS;
    return isOpen ? { ...volume, top: Math.max(volume.top, high) } : volume;
  });
}

const known = new WeakMap<PlacedObject, { land: Land; volumes: readonly Volume[] }>();

/** All the space that an object takes up. */
export function volumesOf(object: PlacedObject, land: Land): readonly Volume[] {
  const before = known.get(object);
  if (before?.land === land) return before.volumes;
  const base = object.level * LEVEL_HEIGHT;
  const standing = (tiles: readonly { x: number; z: number }[], height: number): Volume[] =>
    tiles.map((tile) => {
      const key = tileKey(tile);
      return { key, bottom: landRange(land, key).low - FOUNDATIONS, top: base + height };
    });
  const volumes =
    object.kind === 'coaster'
      ? [
          ...standing(stationTiles(object), STATION_HEIGHT),
          ...sceneVolumes(object),
          ...shedVolumes(object, land),
          ...trackOf(object)
            .frames.filter((_, index) => index % TRACK_CHECK_EVERY === 0)
            .flatMap((frame) => trackVolumes(land, frame, spaceOf(object.style))),
        ]
      : [
          ...standing(groundTiles(object), definitionOf(object).height),
          ...wayVolumes(object, land),
        ];
  known.set(object, { land, volumes });
  return volumes;
}

/** The space that a railway, or whatever hangs overhead, needs outside its station. */
function wayVolumes(object: PlacedObject, land: Land): Volume[] {
  const way = wayOf(object);
  if (!way) return [];
  return [...wayTiles(way)].map(([key, { low, high }]) => ({
    key,
    bottom: isOnGround(way) ? landRange(land, key).low - FOUNDATIONS : low,
    top: high,
    isTrack: true,
  }));
}

/**
 * The space that a path takes up, with room for people to walk on it. A raised path has a second
 * part, for its legs.
 */
export function pathVolumes(paths: Paths, land: Land, key: number): [Volume, ...Volume[]] {
  const level = (paths[key]?.level ?? 0) * LEVEL_HEIGHT;
  const dig = pathDig(paths, land, key);
  const { low, high } = landRange(land, key);
  if (dig) {
    return [{ key, bottom: dig.floor, top: dig.ceiling ?? Math.max(high, level + HEADROOM) }];
  }
  const top = level + HEADROOM;
  const foot = Math.min(low, level) - FOUNDATIONS;
  const underside = level - DECK;
  if (underside <= high) return [{ key, bottom: foot, top }];
  return [
    { key, bottom: underside, top },
    { key, bottom: foot, top: underside, isLegs: true },
  ];
}

/** The raised path tiles that a train goes under, where there can be no legs. */
export function tilesOverTrack({ objects, paths, land }: Built): Set<number> {
  const over = new Set<number>();
  for (const object of objects) {
    for (const { key, bottom, isTrack } of volumesOf(object, land)) {
      const path = paths[key];
      if (isTrack && path && bottom < path.level * LEVEL_HEIGHT - DECK && path.level > 0) {
        over.add(key);
      }
    }
  }
  return over;
}

interface Taken extends Volume {
  /** The object there, or undefined for a path. */
  readonly object: PlacedObject | undefined;
}

/** True if two things cannot both be there. */
export const overlaps = (a: Volume, b: Volume): boolean =>
  a.bottom < b.top && b.bottom < a.top && !(a.isLegs && b.isTrack) && !(b.isLegs && a.isTrack);

/** Looks up what is on each tile. */
export class Occupancy {
  readonly built: Built;
  readonly #taken = new Map<number, Taken[]>();

  constructor(built: Built, except?: number) {
    this.built = built;
    for (const object of built.objects) {
      if (object.id === except) continue;
      for (const volume of volumesOf(object, built.land)) this.#add({ ...volume, object });
    }
    for (const key of Object.keys(built.paths).map(Number)) {
      for (const volume of pathVolumes(built.paths, built.land, key)) {
        this.#add({ ...volume, object: undefined });
      }
    }
  }

  /** Returns whatever is in the way of a volume, if anything is. */
  blocker(volume: Volume): Taken | undefined {
    return this.#taken.get(volume.key)?.find((taken) => overlaps(taken, volume));
  }

  /** Everything over, on and under one tile. */
  on(key: number): readonly Taken[] {
    return this.#taken.get(key) ?? [];
  }

  /** Returns the object that is in the way of a path, if there is one. */
  pathBlocker(volumes: readonly Volume[]): Taken | undefined {
    return volumes
      .flatMap((volume) =>
        this.on(volume.key).filter((taken) => taken.object && overlaps(taken, volume)),
      )
      .at(0);
  }

  #add(taken: Taken): void {
    const list = this.#taken.get(taken.key);
    if (list) list.push(taken);
    else this.#taken.set(taken.key, [taken]);
  }
}
