import type { Subject } from '../../pictures.ts';
import type { Land } from '../../simulation/building/land.ts';
import {
  createObject,
  definitionOf,
  groundTiles,
  trackOf,
} from '../../simulation/building/objects.ts';
import type { Buildable, PlacedCoaster, PlacedObject } from '../../simulation/building/objects.ts';
import type { Paths, PathTile } from '../../simulation/building/paths.ts';
import type { Zones } from '../../simulation/building/zones.ts';
import { THEMES, blueprint } from '../../simulation/content/catalogue.ts';
import { ACT_IDS } from '../../simulation/staff/acts.ts';
import { PARK_TILES, TILE, tileKey } from '../../simulation/grid.ts';
import type { Rotation, Tile } from '../../simulation/grid.ts';
import type { Dig } from './earth.ts';
import type { Person } from '../people/people.ts';

/** A corner of an empty park, with one thing in it to photograph. */
export interface StudioSet {
  readonly land: Land;
  readonly paths: Paths;
  readonly zones: Zones;
  readonly objects: readonly PlacedObject[];
  /** The one that the camera frames. Left out, it frames the middle of the set. */
  readonly star?: PlacedObject;
  readonly people?: readonly Person[];
  /** A block of ground to frame instead of the park. */
  readonly earth?: Dig;
  /** Where the camera stands, in degrees round from the front, and up from level. */
  readonly camera: {
    readonly turn: number;
    readonly tilt: number;
    /** Other places to stand. The one that shows the star the largest is used. */
    readonly or?: readonly number[];
  };
  /** Half the width of what the camera frames, in metres, when there is no star. */
  readonly reach?: number;
}

const MIDDLE = PARK_TILES / 2;
const EMPTY = { land: {}, paths: {}, zones: {}, objects: [] } as const;

const rectangle = (from: Tile, to: Tile): number[] => {
  const keys: number[] = [];
  for (let z = from.z; z <= to.z; z++) {
    for (let x = from.x; x <= to.x; x++) keys.push(tileKey({ x, z }));
  }
  return keys;
};
const square = (reach: number, middle = MIDDLE) =>
  rectangle({ x: middle - reach, z: middle - reach }, { x: middle + reach, z: middle + reach });

const paved = (keys: readonly number[], tile: PathTile): Paths =>
  Object.fromEntries(keys.map((key) => [key, tile]));
const PATH: PathTile = { kind: 'path', level: 0, links: 0 };
/** A queue line that runs from west to east. */
const QUEUE: PathTile = { kind: 'queue', level: 0, links: 0b1010 };

function zoneSet(theme: string | null): StudioSet {
  const across = rectangle({ x: MIDDLE - 4, z: MIDDLE }, { x: MIDDLE + 4, z: MIDDLE + 1 });
  const paths = paved(across, PATH);
  const camera = { turn: 28, tilt: 24 };
  const found = THEMES.find(({ id }) => id === theme);
  if (!found) return { ...EMPTY, paths, camera, reach: 6.5 };
  const thing = (id: number, definition: string, x: number, z: number, rotation: Rotation = 0) =>
    createObject(
      id,
      { kind: 'scenery', definition },
      { x: MIDDLE + x, z: MIDDLE + z, level: 0, rotation },
    );
  const wide = (definition: string) => definitionOf({ kind: 'scenery', definition }).size.width > 1;
  // The largest piece stands in the middle, with smaller ones to each side of it.
  const large = found.scenery.find(wide) ?? found.scenery[0] ?? found.lamp;
  const small = found.scenery.filter((definition) => !wide(definition));
  return {
    ...EMPTY,
    paths,
    zones: Object.fromEntries(square(6).map((key) => [key, found.id])),
    objects: [
      thing(1, large, 0, -2),
      thing(2, small[0] ?? found.lamp, -2, -1),
      thing(3, small[1] ?? found.lamp, 3, -2),
      thing(4, found.lamp, -1, -1),
      thing(5, found.lamp, 2, -1),
      ...[-3, -2, -1, 0, 1, 2, 3].map((x, index) => thing(10 + index, found.fence, x, 1, 2)),
    ],
    camera,
    reach: 6.2,
  };
}

function staffSet({ role, act }: Extract<Subject, { kind: 'staff' }>): StudioSet {
  return {
    ...EMPTY,
    paths: paved(square(3), PATH),
    // The lines between tiles make a dull middle, so nobody stands on one.
    people: [
      {
        // Each has a face of their own.
        id: act ? 3 + ACT_IDS.indexOf(act) : 1,
        position: { x: 1.5, y: 0.03, z: 1.5 },
        heading: Math.PI + 0.12,
        stance: 'stand',
        walked: 0,
        role,
        act,
      },
    ],
    camera: { turn: 10, tilt: 7 },
  };
}

/** Its whole track in the middle of the park, because ground can only be dug away inside it. */
function centred(coaster: PlacedCoaster): PlacedCoaster {
  const { frames } = trackOf(coaster);
  const shift = (way: 'x' | 'z') => {
    const all = frames.map(({ position }) => position[way] / TILE);
    // Zero is the middle of the park.
    return Math.round(-(Math.min(...all) + Math.max(...all)) / 2);
  };
  return { ...coaster, x: coaster.x + shift('x'), z: coaster.z + shift('z') };
}

function itemSet(item: Buildable): StudioSet {
  const at = { x: MIDDLE, z: MIDDLE, level: 0, rotation: 0 } as const;
  const made = createObject(1, item, at);
  const star = made.kind === 'coaster' ? centred(made) : made;
  if (star.kind === 'coaster') {
    const isNew = item.kind === 'new-coaster';
    return {
      ...EMPTY,
      objects: [star],
      star,
      camera: isNew
        ? { turn: 118, tilt: 20 }
        : { turn: 128, tilt: 25, or: [40, 65, 100, 115, 145, 160, 215, 240, 300, 320] },
    };
  }
  const { size } = definitionOf(star);
  if (star.kind === 'scenery') {
    const isOnQueue = groundTiles(star).length === 0 && /^queue/.test(star.definition);
    const isFence = groundTiles(star).length === 0 && !isOnQueue;
    // One panel of a fence shows little, so it gets a neighbour on each side.
    const others = isFence
      ? [-1, 1].map((x) => createObject(2 + x, item, { ...at, x: MIDDLE + x }))
      : [];
    return {
      ...EMPTY,
      paths: isOnQueue
        ? paved(rectangle({ x: MIDDLE - 2, z: MIDDLE }, { x: MIDDLE + 2, z: MIDDLE }), QUEUE)
        : {},
      objects: [star, ...others],
      star,
      camera: { turn: isFence ? 200 : 30, tilt: 16 },
    };
  }
  const front = rectangle(
    { x: MIDDLE - 1, z: MIDDLE + size.depth },
    { x: MIDDLE + size.width, z: MIDDLE + size.depth },
  );
  return {
    ...EMPTY,
    paths: paved(front, PATH),
    objects: [star],
    star,
    camera: { turn: 32, tilt: star.kind === 'ride' ? 22 : 15 },
  };
}

/** A station with a train in it, and no more track than that. */
function stationSet(id: string): StudioSet {
  const { style } = blueprint(id);
  const set = itemSet({ kind: 'new-coaster', style });
  const star: PlacedObject = { ...(set.star as PlacedCoaster), theme: id };
  return { ...set, objects: [star], star };
}

/** Sets the stage for one picture. */
export function setFor(subject: Subject): StudioSet {
  switch (subject.kind) {
    case 'land':
      return { ...EMPTY, earth: subject.action, camera: { turn: 32, tilt: 27 } };
    case 'station':
      return stationSet(subject.station);
    case 'zone':
      return zoneSet(subject.theme);
    case 'staff':
      return staffSet(subject);
    case 'place':
      return itemSet(subject.item);
  }
}
